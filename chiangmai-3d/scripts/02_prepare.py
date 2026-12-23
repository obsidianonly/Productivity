"""ขั้นที่ 2: แปลงข้อมูลแผนที่ดิบเป็นรูปทรง 3 มิติ (ยังไม่ใช้ Blender)

ใช้งาน:  python 02_prepare.py [terrain] [water] [roads] [buildings] [trees]
ไม่ใส่ชื่อ = ทำทุกขั้น
"""
import sys
import time

import numpy as np
import rasterio
import shapely
from PIL import Image
from rasterio.merge import merge
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy import ndimage as ndi

import config as C
from geo import Ground, MeshBuf, load_osm, polygons, tile_clip, triangulate

ZX0, ZY0, ZX1, ZY1 = C.ZONE
ZONE = shapely.box(*C.ZONE)


def smoothstep(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- ภูมิประเทศ
def dem_grid(bounds, step, tiles):
    x0, y0, x1, y1 = bounds
    nx, ny = int(round((x1 - x0) / step)) + 1, int(round((y1 - y0) / step)) + 1
    tr = from_origin(C.ORIGIN_E + x0 - step / 2, C.ORIGIN_N + y1 + step / 2, step, step)
    out = np.full((ny, nx), np.nan, "f4")
    src = [rasterio.open(C.DATA / "dem" / f"dem_N{a:02d}E{b:03d}.tif") for a, b in tiles]
    m, mt = merge(src)
    reproject(m[0], out, src_transform=mt, src_crs="EPSG:4326", dst_transform=tr, dst_crs=C.CRS_LOCAL,
              resampling=Resampling.average if step > 60 else Resampling.cubic, src_nodata=0 if step > 60 else None,
              dst_nodata=np.nan)
    return out


def build_terrain():
    x0, y0, x1, y1 = C.TERRAIN
    g = C.GRID
    raw = dem_grid(C.TERRAIN, g, [(18, 98), (18, 99)])
    raw = np.where(np.isfinite(raw), raw, np.nanmin(raw))
    # DEM นี้เป็นแบบ "ผิวบนสุด" (รวมหลังคา/ต้นไม้) บนที่ราบจึงกรองให้เหลือระดับดิน ส่วนภูเขาใช้ค่าจริงเต็ม ๆ
    low = ndi.percentile_filter(raw, 25, size=9)
    plain = ndi.gaussian_filter(low, 240 / g)
    mountain = smoothstep(345, 400, ndi.gaussian_filter(raw, 150 / g))
    z = plain * (1 - mountain) + raw * mountain - C.BASE_ELEV
    np.savez_compressed(C.BUILD / "ground.npz", z=z.astype("f4"), x0=x0, y1=y1, step=g, raw=raw.astype("f4"))

    far = dem_grid(C.FAR, C.FAR_GRID, C.DEM_TILES)
    far = np.where(np.isfinite(far), far, np.nan)
    idx = ndi.distance_transform_edt(~np.isfinite(far), return_distances=False, return_indices=True)
    far = far[tuple(idx)] - C.BASE_ELEV
    np.savez_compressed(C.BUILD / "far.npz", z=far.astype("f4"), x0=C.FAR[0], y1=C.FAR[3], step=C.FAR_GRID)

    terrain_colour(z, raw, mountain)
    print("  ภูมิประเทศ", raw.shape, "ยอดสูงสุด %.0f ม." % raw.max())


def s2_band(name, bounds, res, how=Resampling.cubic):
    x0, y0, x1, y1 = bounds
    nx, ny = int(round((x1 - x0) / res)), int(round((y1 - y0) / res))
    out = np.zeros((ny, nx), "f4")
    with rasterio.open(C.DATA / "s2" / f"{name}.tif") as s:
        reproject(s.read(1).astype("f4"), out, src_transform=s.transform, src_crs=s.crs,
                  dst_transform=from_origin(C.ORIGIN_E + x0, C.ORIGIN_N + y1, res, res),
                  dst_crs=C.CRS_LOCAL, resampling=how)
    return out / 10000.0


def srgb8(a):
    a = np.clip(a, 0, 1)
    return (np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055) * 255 + 0.5).astype("u1")


def save_jpg(rgb, name):
    Image.fromarray(srgb8(rgb)).save(C.BUILD / name, quality=95, subsampling=0)     # JPG ช่วยให้ไฟล์ .blend เล็กลง


def terrain_colour(z, raw, mountain):
    """สีพื้นจากดาวเทียม Sentinel-2 (ค่าสะท้อนแสงจริง) + ลบเงาแดดเดิมบนภูเขาออก"""
    res = 10
    rgb = np.stack([s2_band(b, C.TERRAIN, res) for b in ("B04", "B03", "B02")], -1)
    H, W = rgb.shape[:2]
    # แก้เงาแดดของภาพถ่าย (C-correction) เพื่อให้แสงในฉากเป็นตัวกำหนดเงาเอง
    dem = ndi.zoom(ndi.gaussian_filter(raw, 0.8), (H / raw.shape[0], W / raw.shape[1]), order=1)
    gy, gx = np.gradient(dem, res)
    az, el = np.radians(155.27), np.radians(44.6)
    sx, sy, sz = np.sin(az) * np.cos(el), np.cos(az) * np.cos(el), np.sin(el)
    nrm = np.sqrt(gx ** 2 + gy ** 2 + 1)
    cosi = np.clip((-gx * sx + gy * sy + sz) / nrm, 0.05, 1)
    corr = np.clip((sz + 0.35) / (cosi + 0.35), 0.6, 1.7)
    m = np.clip(ndi.zoom(mountain, (H / raw.shape[0], W / raw.shape[1]), order=1), 0, 1)
    rgb = rgb * (1 + (corr - 1) * m)[..., None]
    lum = rgb.mean(-1, keepdims=True)
    rgb = np.clip(lum + (rgb - lum) * 1.18, 0.004, 0.75)
    save_jpg(rgb, "terrain_color.jpg")

    # พื้นในเขตละเอียด: แยก "หญ้า/สวน" กับ "ปูน/ดิน" ด้วยดัชนีพืช NDVI จากภาพเดียวกัน
    r2 = 2
    red, nir = s2_band("B04", C.ZONE, r2), s2_band("B08", C.ZONE, r2)
    ndvi = (nir - red) / np.maximum(nir + red, 1e-3)
    s2 = np.stack([s2_band(b, C.ZONE, r2) for b in ("B04", "B03", "B02")], -1)
    soft = np.stack([ndi.gaussian_filter(s2[..., i], 4) for i in range(3)], -1)
    np.save(C.BUILD / "ndvi_zone.npy", ndvi.astype("f4"))
    grass = smoothstep(0.20, 0.52, ndvi)[..., None]
    rng = np.random.default_rng(7)
    noise = ndi.gaussian_filter(rng.standard_normal(ndvi.shape), 3)
    noise = (noise / noise.std())[..., None]
    paved = np.clip(0.45 * soft * 1.05 + 0.55 * np.array([0.150, 0.136, 0.115]), 0.03, 0.34) * (1 + 0.05 * noise)
    green = np.array([0.062, 0.084, 0.030]) * np.clip(1 + 0.18 * noise, 0.6, 1.5)
    save_jpg(paved * (1 - grass) + green * grass, "zone_color.jpg")


def ground():
    d = np.load(C.BUILD / "ground.npz")
    return Ground(d["z"], float(d["x0"]), float(d["y1"]), float(d["step"]))


# ---------------------------------------------------------------- น้ำ
def water_shapes():
    rows = load_osm("waterways")
    moat, river, other = [], [], []
    for r in rows:
        g = r["g"]
        if r["natural_class"] == "water" or r["water"] in ("pond", "moat"):
            for p in polygons(shapely.make_valid(g)):
                (moat if r["water"] == "moat" else river if r["water"] == "river" else other).append(p)
        elif r["waterway"] in ("river", "canal", "stream") and g.geom_type == "LineString":
            if r["covered"] in (None, "no") and r["tunnel"] in (None, "no"):
                w = {"river": 12, "canal": 6, "stream": 4}[r["waterway"]]
                if g.intersects(ZONE):
                    other += polygons(g.buffer(w / 2, cap_style="flat").intersection(ZONE))
    river_u = shapely.union_all(river)
    return shapely.union_all(moat), river_u, shapely.union_all(other).difference(river_u)


def build_water():
    G = ground()
    moat, river, other = water_shapes()
    surf, bank = MeshBuf(), MeshBuf()
    soft = Ground(ndi.gaussian_filter(G.z, 500 / G.step), G.x0, G.y1, G.step)   # ระดับน้ำลาดเรียบ ๆ
    cut = []

    def level(p, depth, flat):
        xy = np.asarray(p.exterior.coords)[:, :2]
        if flat:
            z = float(np.min(G(xy[:, 0], xy[:, 1]))) - depth
            return lambda x, y: np.full(np.shape(x), z)
        return lambda x, y: np.minimum(soft(x, y), G(x, y)) - depth

    def put(geom, depth, flat, mat, inside):
        for p in polygons(geom.intersection(ZONE) if inside else geom):
            if p.area < 25:
                continue
            p = shapely.simplify(p, 0.3)
            if not p.is_valid or p.is_empty:
                continue
            lv = level(p, depth, flat)
            parts = [p] if flat else tile_clip(p, tuple(np.floor(np.array(p.bounds) / 120) * 120 + [0, 0, 120, 120]), 120)
            for q in parts:
                xy, tri = triangulate(q)
                if len(tri):
                    surf.add_tris(np.column_stack([xy, lv(xy[:, 0], xy[:, 1])]), tri, mat)
            if inside:
                cut.append(p)
                for ring in [p.exterior, *p.interiors]:
                    c = np.asarray(ring.coords)[:, :2]
                    top, bot = G(c[:, 0], c[:, 1]) + 0.02, lv(c[:, 0], c[:, 1]) - 0.6
                    n = len(c)
                    v = np.concatenate([np.column_stack([c, top]), np.column_stack([c, bot])])
                    bank.add(v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat)

    put(moat, 1.6, True, 0, True)
    put(river, 3.2, False, 1, True)
    put(other.difference(moat), 1.4, False, 2, True)
    # นอกเขตละเอียด: วางผิวน้ำทาบไว้เฉย ๆ ให้แม่น้ำไม่ขาดกลางภาพ
    ter = shapely.box(*C.TERRAIN).buffer(-60)
    out = MeshBuf()
    for g, mat in ((river, 1), (other, 2)):
        for p in polygons(g.difference(ZONE).intersection(ter)):
            if p.area < 2500:
                continue
            for q in tile_clip(shapely.simplify(p, 1.0), tuple(np.floor(np.array(p.bounds) / 90) * 90 + [0, 0, 90, 90]), 90):
                xy, tri = triangulate(q)
                if len(tri):
                    out.add_tris(np.column_stack([xy, G(xy[:, 0], xy[:, 1]) + 0.5]), tri, mat)
    surf.save(C.BUILD / "water.npz"); bank.save(C.BUILD / "banks.npz"); out.save(C.BUILD / "water_far.npz")
    water = shapely.union_all(cut)
    (C.BUILD / "water.wkb").write_bytes(shapely.to_wkb(water))
    (C.BUILD / "moat.wkb").write_bytes(shapely.to_wkb(moat))

    # พื้นดินในเขตละเอียด = ตาราง 30 ม. ที่เจาะช่องน้ำออก
    gm = MeshBuf()
    for q in tile_clip(ZONE.difference(water), C.ZONE, C.GRID):
        xy, tri = triangulate(q)
        if len(tri):
            gm.add_tris(np.column_stack([xy, G(xy[:, 0], xy[:, 1])]), tri)
    n = gm.save(C.BUILD / "zone_ground.npz")
    print("  น้ำ: คูเมือง %.0f ตร.ม., แม่น้ำปิงในเขต %.0f ตร.ม., พื้นดิน %d หน้า"
          % (moat.area, river.intersection(ZONE).area, n))


# ---------------------------------------------------------------- ถนน
WIDTH = dict(motorway=11, trunk=10.5, primary=10, secondary=9, tertiary=7.5, residential=5, unclassified=5,
             living_street=4.5, service=3.6, pedestrian=5, trunk_link=6, primary_link=6, secondary_link=6,
             tertiary_link=6, road=5)
MAJOR = {"motorway", "trunk", "primary", "secondary", "tertiary",
         "trunk_link", "primary_link", "secondary_link", "tertiary_link"}


def road_width(r):
    w = WIDTH[r["highway"]]
    try:
        n = float(r["lanes"])
        if r["highway"] in MAJOR and 1 <= n <= 8:
            w = n * 3.1 + 0.8
    except (TypeError, ValueError):
        pass
    try:
        if 2 <= float(r["width"]) <= 30:
            w = float(r["width"])
    except (TypeError, ValueError):
        pass
    return w


def build_roads():
    G = ground()
    water = shapely.from_wkb((C.BUILD / "water.wkb").read_bytes())
    pad = ZONE.buffer(40)
    major, minor, deck, n = [], [], [], 0
    for r in load_osm("roads"):
        h, g = r["highway"], r["g"]
        if h in ("footway", "path") and r["bridge"] and g.geom_type == "LineString" and g.length > 70 and g.intersects(water):
            deck.append(g.buffer(1.7, cap_style="flat"))        # สะพานคนเดินข้ามแม่น้ำ เช่น ขัวแขก
            continue
        if h not in WIDTH or not g.intersects(pad):
            continue
        try:
            if float(r["layer"] or 0) < 0:
                continue
        except ValueError:
            pass
        n += 1
        if g.geom_type == "Polygon":
            minor.append(g)
            continue
        strip = g.buffer(road_width(r) / 2, cap_style="round", join_style="round", quad_segs=3)
        if r["bridge"] and r["bridge"] != "no" and g.intersects(water):
            deck.append(g.buffer(road_width(r) / 2 + 0.8, cap_style="flat"))
        else:
            (major if h in MAJOR else minor).append(strip)
    major, minor = shapely.union_all(major), shapely.union_all(minor)
    decks = shapely.union_all(deck)
    dry = water.buffer(0.4)
    major = major.difference(dry).intersection(ZONE)
    minor = minor.difference(shapely.union_all([dry, major])).intersection(ZONE)
    walk = major.buffer(1.9, quad_segs=2).difference(shapely.union_all([major, minor, dry])).intersection(ZONE)
    buf = MeshBuf()
    for geom, mat, dz in ((walk, 2, 0.16), (minor, 1, 0.20), (major, 0, 0.26)):
        for q in tile_clip(shapely.simplify(geom, 0.12), C.ZONE, C.GRID):
            xy, tri = triangulate(q)
            if len(tri):
                buf.add_tris(np.column_stack([xy, G(xy[:, 0], xy[:, 1]) + dz]), tri, mat)
    # สะพาน: แผ่นพื้นหนา 1.2 ม. ยกพ้นตลิ่ง
    for p in polygons(decks.intersection(ZONE)):
        z = float(np.max(G(*np.asarray(p.exterior.coords)[:, :2].T))) + 0.9
        slab(buf, p, z - 1.2, z, 3)
    k = buf.save(C.BUILD / "roads.npz")
    (C.BUILD / "roads.wkb").write_bytes(shapely.to_wkb(shapely.union_all([major, minor, decks])))
    print("  ถนน %d เส้น -> %d หน้า, สะพาน %d ช่วง" % (n, k, len(polygons(decks.intersection(ZONE)))))


def slab(buf, p, z0, z1, mat, col=(1, 1, 1), bottom=False):
    xy, tri = triangulate(p)
    if not len(tri):
        return
    buf.add(np.column_stack([xy, np.full(len(xy), z1)]), tri, mat, col)
    if bottom:
        buf.add(np.column_stack([xy, np.full(len(xy), z0)]), tri[:, ::-1], mat, col)
    for ring in [p.exterior, *p.interiors]:
        c = np.asarray(ring.coords)[:, :2]
        n = len(c)
        v = np.concatenate([np.column_stack([c, np.full(n, z0)]), np.column_stack([c, np.full(n, z1)])])
        ccw = shapely.is_ccw(ring) == (ring is p.exterior)
        buf.add(v, [(i, i + 1, n + i + 1, n + i) if ccw else (i + 1, i, n + i, n + i + 1) for i in range(n - 1)], mat, col)


if __name__ == "__main__":
    C.BUILD.mkdir(parents=True, exist_ok=True)
    from buildings import build_buildings
    from trees import build_trees
    jobs = dict(terrain=build_terrain, water=build_water, roads=build_roads,
                buildings=build_buildings, trees=build_trees)
    for name in sys.argv[1:] or jobs:
        t = time.time()
        jobs[name]()
        print("%s เสร็จใน %.1f วินาที" % (name, time.time() - t))
