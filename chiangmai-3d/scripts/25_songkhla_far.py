"""พื้นดินและฉากไกลของเมืองสงขลา: ห่อความสูงพื้นเป็นไฟล์เดียว และทำทะเล เกาะหนู เกาะแมว เขารอบเมืองจากข้อมูลความสูงจริง

ใช้:  CM3D_CITY=songkhla python 25_songkhla_far.py       (หลัง 23_songkhla_world.py)
ผล:   muay/sk/data/land.bin
  z     ความสูงพื้นในเมืองทุก 4 ม. หน่วย 2 ซม. เก็บเป็นบล็อก 32x32 เฉพาะบล็อกที่ไม่เรียบเท่ากันหมด
  far   ความสูงแผ่นดินรอบเมืองทุก 120 ม. และ isle = เกาะหนู เกาะแมวทุก 30 ม. หน่วย 10 ซม. (ต่ำกว่าน้ำ = ทะเล)
"""
import gzip
import json
import urllib.request

import numpy as np
import pyarrow.parquet as pq
import rasterio
import shapely
from PIL import Image
from pyproj import Transformer
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy import ndimage as ndi

import config as C
from geo import to_local

assert C.CITY == "songkhla", "ต้องตั้ง CM3D_CITY=songkhla"
OUT = C.HERE / "muay" / "sk" / "data"
d = np.load(C.BUILD / "height.npz")
z, (gx, gy, step, nx, ny), sea = d["z"].astype("f4") / 50, [int(v) for v in d["at"]], float(d["sea"])
lake = shapely.from_wkb((C.BUILD / "shore.wkb").read_bytes()).geoms[1]
t = pq.read_table(C.DATA / "overture" / "water.parquet", columns=["geometry", "class"]).to_pylist()
ocean = shapely.union_all([shapely.make_valid(to_local(shapely.from_wkb(r["geometry"]))).intersection(shapely.box(-3000, 1500, 3000, 7500)) for r in t if r["class"] in ("ocean", "sea")])

# ทะเลสาบ: ในกรอบเมืองเป็นขอบเขื่อนจากแผนที่ ข้างนอกให้พื้นมุดใต้น้ำ
X, Y = np.meshgrid(gx + np.arange(nx) * step, gy + np.arange(ny) * step)
x0, y0, x1, y1 = C.FRAME
out = (X < x0 - 1) | (X > x1 + 1) | (Y < y0 - 1) | (Y > y1 + 1)
z[out & shapely.contains_xy(lake, X, Y)] = -4.6
# ผืนทะเลสาบในแผนที่ถูกตัดกลางน้ำ: ทุกจุดทางตะวันตกของรอยตัดในแถวเดียวกันก็เป็นน้ำ (ฝั่งสิงหนครอยู่ไกลกว่านั้น ใช้ความสูงหยาบ far)
wet = shapely.contains_xy(lake, X, Y)
west = wet.any(1)[:, None] & (np.arange(nx) < np.argmax(wet, 1)[:, None])
z[west] = -4.6
print("เติมน้ำฝั่งตะวันตก %.2f ตร.กม." % (west.sum() * step * step / 1e6), "ไกลสุดถึง x", float(X[west].max()))

# แนวลิฟต์ขึ้นเขาตังกวน: แผนที่วาดรางลิฟต์เป็นอาคารยาว 126 ม. ขั้นก่อนหน้าจึงปรับเขาเป็นลานราบใต้ราง ตรงนี้คืนเป็นไหล่เขาลาด
# (สถานีล่างอยู่ระดับถนน สถานีบนเสมอลานเจดีย์ ตรงกับความยาวรางจริงราว 155 ม.) เติมผิวเขาจากพื้นรอบ ๆ แบบเรียบที่สุดเท่าที่ทำได้
def ring(k):
    r = json.loads((OUT / "buildings.json").read_text())[k][7][0]
    return shapely.Polygon(np.cumsum(np.array(r).reshape(-1, 2), 0) / 100)


rail, top, low, shed = ring(1), ring(316), ring(129), ring(6696)
assert 100 < shapely.length(rail.minimum_rotated_rectangle) / 2 < 200, "ลำดับอาคารเปลี่ยน ต้องตรวจเลขอาคารของรางลิฟต์"
P = shapely.points(X, Y)
hole = shapely.distance(P, shapely.union_all([rail, top, low, shed])) < 15
fix = np.zeros(z.shape, bool)
for g, h, k in ((top, 80.2, 4), (low, 8.0, 4), (shed, 8.0, 3)):
    m = shapely.distance(P, g) < k
    z[m] = h
    fix |= m
yard = shapely.distance(P, shapely.box(-262, 244, -237, 284)) < 1.5        # ลานหน้าสถานีล่าง ลาดลงหาถนน
z[yard] = np.where(X < -251, 8.0, 8.0 - (X + 251) * 1.25 / 14)[yard]
fix |= yard
free = hole & ~fix
j0, j1, i0, i1 = np.nonzero(free.any(1))[0][0] - 2, np.nonzero(free.any(1))[0][-1] + 3, np.nonzero(free.any(0))[0][0] - 2, np.nonzero(free.any(0))[0][-1] + 3
a, m = z[j0:j1, i0:i1].copy(), free[j0:j1, i0:i1]
for _ in range(6000):
    b = (np.roll(a, 1, 0) + np.roll(a, -1, 0) + np.roll(a, 1, 1) + np.roll(a, -1, 1)) / 4
    a[m] = b[m]
z[j0:j1, i0:i1] = a
q = np.round(z * 50).astype("<i2")

K = 32                                                    # บล็อก 32 ช่อง (128 ม.) มีขอบร่วมกัน = 33 จุด
bx, by = -(-(nx - 1) // K), -(-(ny - 1) // K)
pad = np.pad(q, ((0, by * K + 1 - ny), (0, bx * K + 1 - nx)), mode="edge")
index, blocks = np.zeros(bx * by, "<i2"), []
flat = np.zeros(bx * by, "<i2")
for j in range(by):
    for i in range(bx):
        b = pad[j * K:j * K + K + 1, i * K:i * K + K + 1]
        k = j * bx + i
        if b.min() == b.max():
            index[k], flat[k] = -1, b[0, 0]
        else:
            index[k] = len(blocks)
            blocks.append(b)
blocks = np.stack(blocks)
print("บล็อกที่มีระดับต่าง", len(blocks), "จาก", bx * by)


def dem(box, s):
    x0, y0, x1, y1 = box
    a = np.zeros(((y1 - y0) // s + 1, (x1 - x0) // s + 1), "f4")
    with rasterio.open(C.DATA / "dem" / "dem_N07E100.tif") as f:
        reproject(rasterio.band(f, 1), a, dst_transform=from_origin(C.ORIGIN_E + x0 - s / 2, C.ORIGIN_N + y1 + s / 2, s, s), dst_crs=C.CRS_LOCAL, resampling=Resampling.average if s > 40 else Resampling.cubic)
    return a[::-1]


FAR, ISLE = (-14400, -14400, 14400, 14400), (-900, 2500, 900, 6400)


def islands(box, s):
    """เกาะหนูกับเกาะแมว: ข้อมูล Copernicus ปัดเกาะเล็กเป็นทะเล จึงใช้ Terrain Tiles (SRTM) ตัดด้วยขอบเกาะจากแผนที่"""
    zoom, n = 13, 2 ** 13
    lon, lat = Transformer.from_crs(C.CRS_LOCAL, 4326, always_xy=True).transform(*np.meshgrid(C.ORIGIN_E + np.arange(box[0], box[2] + 1, s), C.ORIGIN_N + np.arange(box[1], box[3] + 1, s)))
    u, v = (lon + 180) / 360 * n * 256, (1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n * 256
    keep = C.DATA / "terrarium"
    keep.mkdir(exist_ok=True)
    a = np.zeros(u.shape, "f4")
    for x in range(int(u.min()) // 256, int(u.max()) // 256 + 1):
        for y in range(int(v.min()) // 256, int(v.max()) // 256 + 1):
            f = keep / f"{zoom}_{x}_{y}.png"
            if not f.exists():
                f.write_bytes(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png", timeout=60).read())
            c = np.asarray(Image.open(f).convert("RGB")).astype("f4")
            m = (u // 256 == x) & (v // 256 == y)
            q = c[(v[m] % 256).astype(int), (u[m] % 256).astype(int)]
            a[m] = q[:, 0] * 256 + q[:, 1] + q[:, 2] / 256 - 32768
    P = shapely.points(np.stack(np.meshgrid(np.arange(box[0], box[2] + 1, s), np.arange(box[1], box[3] + 1, s)), -1).astype(float))
    shore = shapely.distance(P, ocean)                    # ระยะจากขอบเกาะเข้ามาด้านใน
    a = ndi.gaussian_filter(np.maximum(a, 0), 0.7)
    return np.where(shore > 0, np.maximum(a, np.minimum(1.5 + shore * .25, 9)), -9)


far, isle = dem(FAR, 120), islands(ISLE, 30)
print("เกาะหนู เกาะแมว สูงสุด", isle[:35].max().round(), isle[100:].max().round())


def land(a, cut, lift):
    """ต่ำกว่า cut ม. = น้ำ (มุดลงใต้ผิวน้ำ) ที่เหลือ = แผ่นดิน"""
    m = ndi.binary_opening(a > cut) | (a > 6)
    e = np.where(m, np.maximum(a - lift, -0.9), -9.0)
    return np.round(np.clip(e, -90, 3200) * 10).astype("<i2")


arr = dict(index=index, flat=flat, z=blocks.astype("<i2"), far=land(far, 0.8, 2.0), isle=np.round(isle * 10).astype("<i2"))
head, at, body = {}, 0, []
for k, a in arr.items():
    b = a.tobytes()
    b += b"\0" * (-len(b) % 4)
    head[k] = ["i2", at, a.size]
    at += len(b)
    body.append(b)
h = json.dumps(dict(x0=gx, y0=gy, step=step, k=K, bx=bx, by=by, sea=sea, frame=C.FRAME, far=[*FAR, 120], isle=[*ISLE, 30], arrays=head), separators=(",", ":")).encode()
h += b" " * (-(8 + len(h)) % 4)
raw = b"MUY1" + len(h).to_bytes(4, "little") + h + b"".join(body)
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "land.bin").write_bytes(gzip.compress(raw, 9, mtime=0))
(OUT / "height.bin").unlink(missing_ok=True)
print("land.bin %.0f KB (คลาย %.0f KB)" % ((OUT / "land.bin").stat().st_size / 1000, len(raw) / 1000), "แผ่นดินรอบเมือง %.0f%%" % (100 * (arr["far"] > -90).mean()))

# สระและบึงในเมือง (น้ำที่ไม่ต่อกับทะเลสาบ) ผิวน้ำสูงกว่าทะเล: จดลำดับรูปไว้ใน pond ของแต่ละช่อง
f = OUT / "ground.json"
ground, n = json.loads(f.read_text("utf-8")), 0
for g in ground:
    ox, oy, g["pond"] = -896 + g["i"] * 128, -896 + g["j"] * 128, []
    for k, p in enumerate(g.get("water") or []):
        r = np.cumsum(np.array(p[0], float).reshape(-1, 2), 0) / 100 + (ox, oy)
        if shapely.distance(shapely.make_valid(shapely.Polygon(r)), lake) > 2:
            g["pond"].append(k)
            n += 1
    if not g["pond"]:
        del g["pond"]
    # ผืนทะเลสาบในแผนที่ถูกตัดกลางน้ำ ฝั่งตะวันตกของรอยตัดจึงกลายเป็นแผ่นดินลอย: ช่องที่มีแต่น้ำกับดินและดินอยู่ทางตะวันตก = น้ำทั้งช่อง
    if {k for k, v in g.items() if v and k not in "ij"} == {"water", "land"}:
        x = [shapely.unary_union([shapely.make_valid(shapely.Polygon(np.cumsum(np.array(p[0], float).reshape(-1, 2), 0))) for p in g[k]]).centroid.x for k in ("water", "land")]
        if x[1] < x[0] - 1500:
            print("  เติมน้ำช่อง", g["i"], g["j"])
            g["water"] = [[[0, 0, 12800, 0, 0, 12800, -12800, 0]]]
            g["land"] = []                              # ต้องมีรายการว่าง: ถ้าไม่มีเลย เกมจะปูดินเต็มช่อง
have = {(g["i"], g["j"]) for g in ground}
for i in range((x0 + 896) // 128, 4):           # ช่องกลางทะเลสาบที่ไม่มีข้อมูลเลย เกมจะปูดินเต็มช่อง จึงบอกว่าเป็นน้ำ
    for j in range((y0 + 896) // 128, (y1 + 896) // 128):
        a, b = (-896 + i * 128 - gx) // step, (-896 + j * 128 - gy) // step
        q = z[b:b + 33, a:a + 33]
        if (i, j) not in have and ((wet | west)[b:b + 33, a:a + 33].mean() > .97 or q.size and q.max() < sea):
            ground.append({"i": i, "j": j, "water": [[[0, 0, 12800, 0, 0, 12800, -12800, 0]]], "land": []})
            print("  เพิ่มช่องน้ำ", i, j)
f.write_text(json.dumps(ground, ensure_ascii=False, separators=(",", ":")), "utf-8")
print("ผิวน้ำของสระและบึง", n, "ชิ้น")
