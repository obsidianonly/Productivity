"""ขั้นที่ 1: ดาวน์โหลดข้อมูลแผนที่ฟรีทั้งหมด (ไม่ต้องสมัครสมาชิก ไม่ต้องมี API key)

ใช้งาน:  python 01_fetch_data.py [osm] [dem] [height] [canopy] [satellite] [outline]
ไม่ใส่ชื่อ = ดาวน์โหลดทุกอย่าง (ราว 0.5 GB) ไฟล์ที่มีอยู่แล้วจะข้ามไป
"""
import csv
import gzip
import http.client
import io
import os
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pyarrow as pa
import pyarrow.compute as pc
import pyarrow.parquet as pq
import rasterio
from pyproj import Transformer
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.windows import from_bounds

import config as C

MARGIN = 300        # เมตร เผื่อขอบรอบพื้นที่


def get(url, span=None):
    """โหลดทั้งไฟล์ หรือเฉพาะช่วงไบต์ เช่น span="0-99" และลองใหม่เมื่อเน็ตสะดุด -> (ข้อมูล, ไบต์เริ่ม, ขนาดไฟล์เต็ม)"""
    req = urllib.request.Request(url, headers={"Range": f"bytes={span}"} if span else {})
    for wait in (2, 4, 8, None):
        try:
            with urllib.request.urlopen(req, timeout=120) as r:
                data, where = r.read(), r.headers.get("Content-Range")      # เช่น "bytes 0-99/12345"
            if where is None:
                return data, 0, len(data)
            part, size = where.split()[-1].split("/")
            return data, int(part.split("-")[0]), int(size)
        except (OSError, http.client.HTTPException) as e:
            if wait is None or getattr(e, "code", 500) in (403, 404):
                raise
            time.sleep(wait)


def write(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_name(path.name + ".part")
    part.write_bytes(data)
    part.replace(path)


class RemoteFile(io.RawIOBase):
    """ไฟล์บนเว็บที่อ่านเฉพาะช่วงที่ต้องใช้ จึงไม่ต้องโหลดข้อมูลทั้งประเทศ"""

    def __init__(self, url):
        self.url, self.pos = url, 0
        tail, start, self.size = get(url, "-2000000")       # สารบัญของไฟล์อยู่ท้ายไฟล์
        self.parts = [(start, tail)]

    def load(self, a, b):
        self.parts.append(get(self.url, f"{a}-{b - 1}")[1::-1])

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, off, whence=0):
        self.pos = off + (0, self.pos, self.size)[whence]
        return self.pos

    def readinto(self, buf):
        n = min(len(buf), self.size - self.pos)
        if n <= 0:
            return 0
        hit = next((p for p in self.parts if p[0] <= self.pos and self.pos + n <= p[0] + len(p[1])), None)
        if hit is None:
            self.load(self.pos, self.pos + n)
            hit = self.parts[-1]
        k = self.pos - hit[0]
        buf[:n] = hit[1][k:k + n]
        self.pos += n
        return n


def osm(layer):
    """OpenStreetMap ฉบับที่ทีม HOT ส่งออกไว้ทั้งประเทศ -> เลือกเฉพาะแถวในกรอบเชียงใหม่"""
    path = C.DATA / "osm" / f"cm_{layer}.parquet"
    if path.exists():
        return path
    w, s, e, n = C.OSM_BBOX
    f = RemoteFile(f"{C.OSM_BASE}/{layer}.parquet")
    pf = pq.ParquetFile(f)
    md = pf.metadata
    names = [md.schema.column(i).path for i in range(md.num_columns)]
    box = [names.index("bbox." + k) for k in ("xmin", "ymin", "xmax", "ymax")]
    hits = []
    for g in range(md.num_row_groups):
        rg = md.row_group(g)
        x0, y0, x1, y1 = (rg.column(i).statistics for i in box)
        if x0.min < e and x1.max > w and y0.min < n and y1.max > s:
            hits.append(g)
            cols = [rg.column(i) for i in range(rg.num_columns)]
            a = min(c.dictionary_page_offset or c.data_page_offset for c in cols)
            f.load(a, a + sum(c.total_compressed_size for c in cols))
    want = [c for c in pf.schema_arrow.names if not c.startswith(("adm", "addr"))]
    t = pf.read_row_groups(hits, columns=want)
    b = {k: pc.struct_field(t["bbox"], k) for k in ("xmin", "ymin", "xmax", "ymax")}
    ok = pc.and_(pc.and_(pc.greater(b["xmax"], w), pc.less(b["xmin"], e)),
                 pc.and_(pc.greater(b["ymax"], s), pc.less(b["ymin"], n)))
    geom = t["geom"]
    if isinstance(geom.type, pa.ExtensionType):
        geom = pa.chunked_array([c.storage for c in geom.chunks])
    t = t.drop_columns(["bbox", "geom"]).append_column("wkb", geom).filter(ok)
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    pq.write_table(t.replace_schema_metadata(None), part)
    part.replace(path)
    return path


def dem(lat, lon):
    """ความสูงภูมิประเทศ Copernicus DEM GLO-30 (30 ม.)"""
    path = C.DATA / "dem" / f"dem_N{lat:02d}E{lon:03d}.tif"
    if not path.exists():
        write(path, get(C.DEM_URL.format(lat=lat, lon=lon))[0])
    return path


def save_tif(path, a, transform, crs, nodata=None):
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part.tif")
    with rasterio.open(part, "w", driver="GTiff", height=a.shape[1], width=a.shape[2], count=a.shape[0],
                       dtype=a.dtype, crs=crs, transform=transform, compress="deflate", nodata=nodata) as o:
        o.write(a)
    part.replace(path)


def around(box):
    """กรอบพื้นที่ในหน่วยเมตร UTM พร้อมเผื่อขอบ"""
    return (C.ORIGIN_E + box[0] - MARGIN, C.ORIGIN_N + box[1] - MARGIN,
            C.ORIGIN_E + box[2] + MARGIN, C.ORIGIN_N + box[3] + MARGIN)


def height(k):
    """ความสูงอาคาร Google Open Buildings 2.5D Temporal (ช่อง 2 = ความสูง, ช่อง 3 = ความมั่นใจว่าเป็นอาคาร)"""
    path = C.DATA / "gob" / f"h_{k}.tif"
    if path.exists():
        return path
    x0, y0, x1, y1 = around(C.ZONE)
    with rasterio.open(C.HEIGHT_URL.format(tile=C.HEIGHT_TILES[k])) as d:
        x0, x1 = max(d.bounds.left, x0), min(d.bounds.right, x1)
        y0, y1 = max(d.bounds.bottom, y0), min(d.bounds.top, y1)
        win, shape = from_bounds(x0, y0, x1, y1, d.transform), (round(y1 - y0), round(x1 - x0))
        a = np.stack([d.read(i, window=win, out_shape=shape, resampling=Resampling.average) for i in (2, 3)])
        save_tif(path, a.astype("f4"), from_origin(x0, y1, 1, 1), d.crs, -99)
    return path


def canopy(_):
    """ความสูงเรือนยอดต้นไม้ Meta / World Resources Institute (1 ม.)"""
    path = C.DATA / "chm_city.tif"
    if path.exists():
        return path
    x0, y0, x1, y1 = around(C.ZONE)
    x, y = Transformer.from_crs(C.CRS_LOCAL, 3857, always_xy=True).transform([x0, x0, x1, x1], [y0, y1, y0, y1])
    with rasterio.open(C.CANOPY_URL) as d:
        win = from_bounds(min(x), min(y), max(x), max(y), d.transform).round_offsets().round_lengths()
        save_tif(path, d.read(1, window=win)[None], d.window_transform(win), d.crs)
    return path


def satellite(band):
    """ภาพดาวเทียม Sentinel-2 (10 ม.) ใช้ทำสีพื้นดิน สีหลังคา และความเขียว"""
    path = C.DATA / "s2" / f"{band}.tif"
    if path.exists():
        return path
    x0, y0, x1, y1 = around(C.TERRAIN)
    with rasterio.open(C.S2_URL.format(band=band)) as d:
        win = from_bounds(x0, y0, min(x1, d.bounds.right), y1, d.transform).round_offsets().round_lengths()
        save_tif(path, d.read(window=win), d.window_transform(win), d.crs)
    return path


def outline(_):
    """ผังอาคาร Google Open Buildings v3: ไล่อ่านไฟล์ทั้งแถบ (206 MB) แล้วเก็บเฉพาะรอบคูเมือง"""
    path = C.DATA / "gob" / "cm_polygons.csv"
    if path.exists():
        return path
    w, s, e, n = C.OUTLINE_BOX
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    with urllib.request.urlopen(C.OUTLINE_URL, timeout=120) as r, open(part, "w", newline="", encoding="utf-8") as o:
        out = csv.writer(o, lineterminator="\n")
        for row in csv.reader(io.TextIOWrapper(gzip.GzipFile(fileobj=r), encoding="utf-8")):      # lat, lon, พื้นที่, ความมั่นใจ, WKT, plus code
            if s < float(row[0]) < n and w < float(row[1]) < e:
                out.writerow(row)
    part.replace(path)
    return path


def overture(kind):
    """Overture Maps (ใช้กับเมืองสงขลา): อ่านเฉพาะช่วงไฟล์ที่ทับกรอบเมือง"""
    import urllib.parse
    import xml.etree.ElementTree as ET
    path = C.DATA / "overture" / (kind.split("/")[1] + ".parquet")
    if path.exists():
        return path
    base = "https://overturemaps-us-west-2.s3.amazonaws.com/"
    theme, typ = kind.split("/")
    w, s, e, n = C.OVERTURE_BOX
    keys, more = [], ""
    while more is not None:
        x = ET.fromstring(get(f"{base}?list-type=2&prefix=release/{C.OVERTURE}/theme={theme}/type={typ}/{more}")[0])
        ns = {"a": x.tag[1:].split("}")[0]}
        keys += [k.findtext("a:Key", "", ns) for k in x.findall("a:Contents", ns)]
        t = x.findtext("a:NextContinuationToken", "", ns)
        more = "&continuation-token=" + urllib.parse.quote(t, safe="") if t else None

    def one(key):
        f = RemoteFile(base + urllib.parse.quote(key))
        pf = pq.ParquetFile(f)
        md = pf.metadata
        names = [md.schema.column(i).path for i in range(md.num_columns)]
        box, hits = [names.index("bbox." + k) for k in ("xmin", "ymin", "xmax", "ymax")], []
        for g in range(md.num_row_groups):
            rg = md.row_group(g)
            x0, y0, x1, y1 = (rg.column(i).statistics for i in box)
            if x0.min < e and x1.max > w and y0.min < n and y1.max > s:
                hits.append(g)
                cols = [rg.column(i) for i in range(rg.num_columns)]
                a = min(c.dictionary_page_offset or c.data_page_offset for c in cols)
                f.load(a, a + sum(c.total_compressed_size for c in cols))
        if not hits:
            return None
        t = pf.read_row_groups(hits)
        b = {k: pc.struct_field(t["bbox"], k) for k in ("xmin", "ymin", "xmax", "ymax")}
        t = t.filter(pc.and_(pc.and_(pc.greater(b["xmax"], w), pc.less(b["xmin"], e)), pc.and_(pc.greater(b["ymax"], s), pc.less(b["ymin"], n))))
        if isinstance(t["geometry"].type, pa.ExtensionType):
            t = t.set_column(t.schema.get_field_index("geometry"), "geometry", pa.chunked_array([c.storage for c in t["geometry"].chunks]))
        return t.replace_schema_metadata(None)

    with ThreadPoolExecutor(8) as ex:
        out = [t for t in ex.map(one, keys) if t is not None and len(t)]
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    pq.write_table(pa.concat_tables(out, promote_options="permissive"), part)
    part.replace(path)
    return path


JOBS = dict(osm=(osm, [(x,) for x in C.OSM_LAYERS]), dem=(dem, C.DEM_TILES), height=(height, [(k,) for k in C.HEIGHT_TILES]),
            canopy=(canopy, [("",)]), satellite=(satellite, [(b,) for b in ("B02", "B03", "B04", "B08")]),
            outline=(outline, [("",)]))
if C.CITY == "songkhla":
    del JOBS["outline"]
    JOBS["overture"] = (overture, [(k,) for k in ("buildings/building", "base/land", "base/land_use", "base/water", "base/infrastructure", "places/place")])


def run(name, fn, args):
    t = time.time()
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR", GDAL_HTTP_MULTIRANGE="YES", GDAL_HTTP_MAX_RETRY="4",
                      GDAL_HTTP_MERGE_CONSECUTIVE_RANGES="YES", VSI_CACHE="TRUE"):
        p = fn(*args)
    print("  %-10s %-32s %6.1f MB  %5.1f วินาที" % (name, p.name, p.stat().st_size / 1e6, time.time() - t), flush=True)


if __name__ == "__main__":
    picked = sys.argv[1:] or list(JOBS)
    start = time.time()
    with ThreadPoolExecutor(int(os.environ.get("CM3D_DOWNLOADS", 5))) as pool:
        waits = [pool.submit(run, n, JOBS[n][0], a) for n in picked for a in JOBS[n][1]]
        for w in waits:
            w.result()
    print("ข้อมูลครบแล้วใน %.0f วินาที -> %s" % (time.time() - start, C.DATA))
