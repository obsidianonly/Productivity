"""เมืองสงขลาสำหรับเกมมวย: ใช้วิธีเดียวกับในคูเมืองเชียงใหม่ (06_game_world.py) เพิ่มเนินเขา หาดทราย และทะเล

ใช้:  CM3D_CITY=songkhla python 01_fetch_data.py
      CM3D_CITY=songkhla python 23_songkhla_world.py [--again]
ผล:   muay/sk/data/*.json, height.bin และ muay/sk/tex/*.jpg

ของจริงจากข้อมูล : ผังและความสูงอาคาร ถนน ทางเดิน ชายฝั่ง ความสูงเขา ต้นไม้ สถานที่ ชื่อร้าน
ของจำลอง         : หน้าตาผนัง สี รั้ว เสาไฟ รถจอด ความลาดของหาด (ไม่มีข้อมูลเปิดให้ใช้)
"""
import json
import pickle
import sys
from importlib import import_module

import numpy as np
import pyarrow.parquet as pq
import rasterio
import shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy import ndimage as ndi

import config as C
from geo import load_osm, polygons, to_local

assert C.CITY == "songkhla", "ต้องตั้ง CM3D_CITY=songkhla"
W = import_module("06_game_world")
ROW = import_module("36_songkhla_rows")
say, fix, big, rnd = W.say, W.fix, W.big, W.rnd
OUT, TEX = C.HERE / "muay" / "sk" / "data", C.HERE / "muay" / "sk" / "tex"
SEA, STEP = -1.6, 4                                     # ระดับน้ำ (ม. เทียบถนน) และความละเอียดความสูงพื้น
X0, Y0, X1, Y1 = C.FRAME
OFF = ((X0 + 896) // 128, (Y0 + 896) // 128)            # เลขช่องแรกในเกม
GX0, GY0, GX1, GY1 = X0 - 384, Y0 - 384, X1 + 384, Y1 + 384      # กรอบความสูงพื้น เผื่อฉากหลัง


def over(kind):
    t = pq.read_table(C.DATA / "overture" / (kind + ".parquet"))
    g = shapely.from_wkb(t["geometry"].to_pylist())
    rows = t.drop_columns(["geometry", "bbox"]).to_pylist()
    for r, q in zip(rows, g):
        r["g"] = to_local(q)
        r["name"] = (r.get("names") or {}).get("primary") or ""
    return rows


# ------------------------------------------------------------------ พื้นที่เล่น ชายฝั่ง
WATER, LAND, USE, INFRA = over("water"), over("land"), over("land_use"), over("infrastructure")
AREA = shapely.box(-2200, -3000, 2200, 2100)
join = lambda rows: shapely.union_all([fix(r["g"]) for r in rows if "Polygon" in r["g"].geom_type]).intersection(AREA)
OCEAN = join([r for r in WATER if r["class"] in ("ocean", "sea")])
LAKE = join([r for r in WATER if r["class"] == "lake"])
PIERS = shapely.union_all([shapely.make_valid(r["g"]) for r in INFRA if r["class"] == "pier" and r["g"].geom_type == "Polygon"]
                          + [r["g"] for r in load_osm("cultural_places") if r["id"] == "way/1359806856"])
LAKE = LAKE.difference(PIERS)
PONDS = [p for r in WATER if r["class"] in ("pond", "water") for p in polygons(fix(r["g"]))]
SAND = join([r for r in LAND if r["class"] == "beach"]).difference(OCEAN)
NAVY = join([r for r in USE if r["class"] == "military"])
SHAPE = shapely.Polygon([(-1190, 610), (-1130, 660), (-1040, 960), (-400, 960), (-200, 860), (760, 860), (1130, -300), (1130, -760), (900, -760), (900, -2080), (-480, -2080), (-760, -700), (-1190, 280)])
WADE = 13.0                                             # ลุยน้ำทะเลได้กี่เมตรจากขอบน้ำ
HULL = big(SHAPE.difference(LAKE).difference(NAVY.buffer(2)).difference(OCEAN.buffer(-WADE)))
W.FRAME, W.OUT, W.TEX, W.HULL, W.PLAY, W.MOAT = C.FRAME, OUT, TEX, HULL, HULL, shapely.Polygon()
W.ZONE = HULL.buffer(W.RING).difference(OCEAN.buffer(-20))
W.PLAZA = {r["id"]: fix(r["g"]) for r in W.ROADS_ALL if r["highway"] == "pedestrian" and "Polygon" in r["g"].geom_type}
W.PLAZA |= {r["id"]: fix(r["g"]) for r in USE if r["class"] == "plaza" and "Polygon" in r["g"].geom_type}
W.W0 |= dict(steps=4.2, cycleway=3.0)
W.WMIN |= dict(steps=2.4, cycleway=2.0)

# อาคารที่เกมปั้นเอง: ชื่อ -> (x, y) ของจุดในอาคาร  (ค่า 0 ข้างหน้า = ตัดตัวตึกจากข้อมูลออก ปั้นใหม่ทั้งหลัง)
MARK = dict(court=(672, -489), court9=(476, -542), mosque=(-237, -1725), gate=(-316, -1708), hub=(-506, -1136), clock=(-147, -656), museum=(-454, -671), phatham=(-270, -692),
            station=(42, -707), lift_low=(-257, 261), lift_up=(-392, 224), chedi=(-413, 196), pavilion=(-491, 144), light=(-417, 218), buddha=(494, -402), hotel=(339, 612), theatre=(37, -768),
            police=(-984, 419), samila7=(245, 578), old_museum=(-87, -1478), tower=(114, 636), khaonoi=(40, 48), lee=(-424, -876), shrine=(-225, -1314), pool=(746, -194))
UBOSOT = {"วัดยางทอง": (-329, -1130), "วัดเลียบ": (-184, -1111), "วัดดอนแย้": (-174, -1175), "วัดมัชฌิมาวาสวรวิหาร": (-68, -1541), "วัดเพชรมงคล": (479, -1510), "วัดชัยมงคล": (402, -1083),
          "วัดสระเกษ": (334, -637), "วัดตีนเมรุศรีสุดาราม": (35, -389), "วัดแจ้ง": (-251, -365), "วัดดอนรัก": (-294, -845), "วัดไทรงาม": (-416, -207), "วัดแหลมทราย": (-778, -59)}
CHEDI = {(395, -1051): ("bell", 0)}


# ------------------------------------------------------------------ ความสูงพื้น
class Relief:
    """ตารางความสูง: จุดตารางห่าง STEP ม. ค่าในช่องคิดแบบสามเหลี่ยมคู่ เหมือนที่เกมใช้ทุกประการ"""

    def __init__(self, z):
        self.z = z

    def __call__(self, x, y):
        u, v = (np.asarray(x, float) - GX0) / STEP, (np.asarray(y, float) - GY0) / STEP
        i, j = np.clip(u.astype(int), 0, self.z.shape[1] - 2), np.clip(v.astype(int), 0, self.z.shape[0] - 2)
        a, b = np.clip(u - i, 0, 1), np.clip(v - j, 0, 1)
        z = self.z
        z00, z10, z01, z11 = z[j, i], z[j, i + 1], z[j + 1, i], z[j + 1, i + 1]
        return np.where(a >= b, z00 + a * (z10 - z00) + b * (z11 - z10), z00 + b * (z01 - z00) + a * (z11 - z01))


NX, NY = (GX1 - GX0) // STEP + 1, (GY1 - GY0) // STEP + 1
NODE = np.stack(np.meshgrid(GX0 + np.arange(NX) * STEP, GY0 + np.arange(NY) * STEP), -1).astype(float)


def raster(path, band, how=Resampling.cubic):
    with rasterio.open(path) as f:
        a = np.zeros((NY, NX), "f4")
        reproject(rasterio.band(f, band), a, dst_transform=from_origin(C.ORIGIN_E + GX0 - STEP / 2, C.ORIGIN_N + GY1 + STEP / 2, STEP, STEP), dst_crs=C.CRS_LOCAL, resampling=how)
    return a[::-1]                                      # แถวแรก = ใต้สุด


# ลานพักตามทางขึ้นเขาตังกวน (ปรับพื้นให้เรียบ): เส้น (1 = ยาวจากถนนราชดำเนินใน 0 = ช่วงท้ายขึ้นลานเจดีย์ นับจากล่างขึ้นบน), ระยะบนทาง, หน้า-หลังตามทาง, ซ้าย-ขวา
REST = [(1, 85.8, -8.0, 6.0, -6.0, 7.6), (1, 146.0, -6.5, 6.5, -7.2, 7.2), (1, 214.5, -10.5, 4.0, -7.0, 7.0), (0, 33.0, -6.0, 6.0, -6.4, 6.4), (1, 342.6, -3.6, 3.4, -2.8, 3.2)]
OPEN = [(-263, 241, -233, 286), (-403, 199, -388, 225)]  # ลานหน้าสถานีลิฟต์ และริมลานบนยอดที่ทำพื้นยกไว้ เดินได้แม้เนินเดิมชัน
CLIMB = .54                                             # ความชันสูงสุดของบันไดขึ้นเขา


def stairs(rows):
    """แถวข้อมูลของบันไดขึ้นเขาตังกวนสองเส้น (สั้นก่อนยาว)"""
    return sorted((r for r in rows if r["h"] == "steps" and r["g"].intersects(shapely.box(-800, -80, -380, 300))), key=lambda r: r["g"].length)[-2:]


# ทางวิ่ง (ยางสีเหลือง) และเลนจักรยาน (สีฟ้า) รอบสวนสาธารณะเมืองสงขลา ตามเลขเส้นทางใน OSM
RUN = {f"way/{i}" for i in (816026153, 816026154, 816026155, 816026156, 816026157, 816026158, 816026159, 979913202)}
BIKE = {f"way/{i}" for i in (1004608922, 1004608923, 1004608924, 1004608925, 1004608926)}
PARK = shapely.box(280, -40, 700, 520)


def lanes(rows):
    """ผิวทางวิ่ง เลนจักรยาน และเส้นขอบขาว"""
    run, bike = (shapely.union_all([r["g"] for r in rows if r["id"] in q]).buffer(1.95, cap_style="flat", quad_segs=4).simplify(.05) for q in (RUN, BIKE))
    run = run.difference(bike.buffer(-1.6))
    bike = bike.difference(run)
    return dict(lane=run, bike=bike, edge=shapely.union_all([run.boundary, bike.boundary]).buffer(.05, cap_style="flat").simplify(.02))


def park(rows):
    """แนวกลางทางวิ่ง เลนจักรยาน และแปลงดอกไม้ของสวน ให้เกมวางเสาไฟ ม้านั่ง สัญลักษณ์บนพื้น และต้นไม้ดอก"""
    pts = lambda c: [round(float(v), 1) for a in c for v in a[:2]]
    way = lambda q: [pts(shapely.simplify(g, .15).coords) for g in W.merged(shapely.union_all([r["g"] for r in rows if r["id"] in q])) if g.length > 20]
    patch = lambda q, k: [pts(shapely.simplify(p, .25).exterior.coords[:-1]) for r in q if r["class"] == k and r["g"].intersects(PARK) for p in polygons(fix(r["g"]).intersection(PARK)) if p.area > 12]
    walk = {r["id"] for r in rows if r["foot"] and r["g"].within(PARK)} - RUN - BIKE
    return dict(run=way(RUN), bike=way(BIKE), walk=way(walk), beds=patch(USE, "flowerbed"), shrubs=patch(LAND, "scrub"))


def climbs(rows):
    """บันไดขึ้นเขาตังกวนสองเส้น เรียงจุดจากล่างขึ้นบน: 0 = ช่วงท้าย 1 = ช่วงยาว"""
    st = [r["g"] for r in stairs(rows)]
    return [shapely.reverse(g) if g.coords[0][0] > g.coords[-1][0] else g for g in st]


def settle(z, line, fixed):
    """เกลี่ยพื้นตามแนวบันได: ไม่ชันเกิน CLIMB หน้าตัดขวางเรียบ ช่วงลานพัก (fixed) คงระดับเดิม"""
    s = np.arange(0, line.length + .5, 1.0)
    q = shapely.get_coordinates(shapely.line_interpolate_point(line, s))
    h, hold = Relief(z)(*q.T).astype(float), shapely.contains(fixed, shapely.points(q))
    for _ in range(4000):
        d = np.diff(h) - CLIMB
        if d.max() < .004:
            break
        i = np.nonzero(d > 0)[0]
        a, b = ~hold[i], ~hold[i + 1]
        w = np.where(a & b, .5, 1) * .6
        np.add.at(h, i[a], (d[i] * w)[a])
        np.add.at(h, i[b] + 1, (-d[i] * w)[b])
    x0, y0, x1, y1 = line.buffer(12).bounds
    i0, i1, j0, j1 = int((x0 - GX0) / STEP), int((x1 - GX0) / STEP) + 2, int((y0 - GY0) / STEP), int((y1 - GY0) / STEP) + 2
    P = shapely.points(NODE[j0:j1, i0:i1])
    k = np.clip(1 - (shapely.distance(P, line) - 5.0) / 5, 0, 1)
    z[j0:j1, i0:i1] = z[j0:j1, i0:i1] * (1 - k) + np.interp(shapely.line_locate_point(line, P), s, h) * k


def rests(rows):
    """กรอบลานพัก: จุดบนทาง ทิศขึ้น (องศา) และมุมทั้งสี่"""
    st, out = climbs(rows), []
    for k, s, u0, u1, v0, v1 in REST:
        (x, y), (a, b) = (st[k].interpolate(q).coords[0] for q in (s, s - .6))
        t = np.hypot(x - a, y - b)
        ux, uy = (x - a) / t, (y - b) / t
        P = lambda u, v: (x + ux * u + uy * v, y + uy * u - ux * v)
        out.append(dict(x=round(x, 2), y=round(y, 2), deg=round(float(np.degrees(np.arctan2(uy, ux))), 2), u=[u0, u1], v=[v0, v1], k=k, s=s, g=shapely.Polygon([P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)])))
    return out


def relief(rows, blds):
    """เขาตังกวน เขาน้อย (ความสูงจริง หักต้นไม้) หาดลาดลงทะเล ลานอาคารและทางขึ้นเขาปรับเรียบ"""
    dem = raster(C.DATA / "dem" / "dem_N07E100.tif", 1)
    tree = ndi.gaussian_filter(raster(C.DATA / "chm_city.tif", 1, Resampling.average), 3)
    g = ndi.gaussian_filter(dem - 0.8 * tree, 1.6) - 6.6
    hill = np.clip(g, 0, None) * np.clip((g - 1.2) / 5, 0, 1)
    P = shapely.points(NODE)
    lab, n = ndi.label(hill > 7)
    keep = np.zeros_like(hill, bool)
    for k in range(1, n + 1):
        m = lab == k
        if m.sum() * STEP * STEP > 12000 and hill[m].max() > 25:
            keep |= m
    near = ndi.distance_transform_edt(~keep) * STEP
    hill *= np.clip(1 - (near - 15) / 40, 0, 1)
    z = hill.copy()
    say("เขาสูงสุด %.1f ม. จากระดับถนน" % z.max(), "พื้นที่เนิน %.0f ไร่" % ((z > .5).sum() * STEP * STEP / 1600))
    # ทางขึ้นเขา: ระดับตามแนวทางเดิน เกลี่ยให้เรียบ แล้วปรับพื้นสองข้างให้เสมอทาง
    G, wsum, zsum = Relief(hill), np.zeros_like(z), np.zeros_like(z)
    path = []
    for r in rows:
        if r["g"].length < 4 or not r["g"].intersects(shapely.box(-800, -80, 330, 640)):
            continue
        s = np.arange(0, r["g"].length + 1, 2.0)
        q = shapely.get_coordinates(shapely.line_interpolate_point(r["g"], s))
        h = G(*q.T)
        if h.max() < 1:
            continue
        h = ndi.gaussian_filter1d(h, 5 if r["h"] != "steps" else 8, mode="nearest")
        path.append((r, q, h))
        half = r["w"] / 2 + 1.0
        for (x, y), k in zip(q, h):
            i0, i1 = int((x - half - 7 - GX0) / STEP), int((x + half + 7 - GX0) / STEP) + 2
            j0, j1 = int((y - half - 7 - GY0) / STEP), int((y + half + 7 - GY0) / STEP) + 2
            d = np.hypot(NODE[j0:j1, i0:i1, 0] - x, NODE[j0:j1, i0:i1, 1] - y)
            w = np.clip(1 - (d - half) / 7, 0, 1) ** 2 * np.exp(-(d / (half + 2)) ** 2)
            wsum[j0:j1, i0:i1] += w
            zsum[j0:j1, i0:i1] += w * k
    m = np.clip(wsum / 1.2, 0, 1)
    z = np.where(wsum > 1e-6, z * (1 - m) + m * zsum / np.maximum(wsum, 1e-6), z)
    # ลานบนยอดเขาและฐานอาคารบนเนิน
    pads = [(r["g"], 9.0) for r in load_osm("cultural_places") if r["id"] == "way/243245634"]
    G = Relief(z)
    for b in blds:
        e = b["g"].buffer(1.5)
        q = shapely.get_coordinates(shapely.segmentize(e, 3).exterior)
        h = G(*q.T)
        if h.max() - h.min() > 0.5:
            pads.append((b["g"], 5.0))
    rest = rests(rows)

    def flat(g_, edge, soft):
        x0, y0, x1, y1 = g_.buffer(soft + 6).bounds
        i0, i1, j0, j1 = int((x0 - GX0) / STEP), int((x1 - GX0) / STEP) + 2, int((y0 - GY0) / STEP), int((y1 - GY0) / STEP) + 2
        sub, d = z[j0:j1, i0:i1], shapely.distance(P[j0:j1, i0:i1], g_)
        inn = d < 0.01
        lvl = np.median(sub[inn]) if inn.sum() > 3 else float(G(*g_.centroid.coords[0]))
        k = np.clip(1 - (d - edge) / soft, 0, 1)
        z[j0:j1, i0:i1] = sub * (1 - k) + lvl * k

    for g_, soft in pads:
        flat(g_, 4.5, soft)
    for r in rest:
        flat(r["g"], 2.9, 5.0)
    for g_ in climbs(rows)[::-1]:
        settle(z, g_, shapely.union_all([r["g"] for r in rest]))
    for r in rest:
        flat(r["g"], 1.6, 3.0)
    say("ลานพักบนเขา", [(r["s"], round(float(Relief(z)(r["x"], r["y"])), 2)) for r in rest])
    # หาด: ลาดจากขอบในลงถึงขอบน้ำ แล้วลาดต่อใต้น้ำ
    beach = shapely.union_all([SAND, OCEAN])
    ds, dn = shapely.distance(P, OCEAN), shapely.distance(P, AREA.difference(beach).difference(LAKE))
    deep = shapely.distance(P, AREA.difference(OCEAN))
    inside = dn > 0
    r = ds / np.maximum(ds + dn, 1e-6)
    z = np.where(inside & (deep == 0), SEA * np.clip(1 - r, 0, 1) ** 1.25, z)
    z = np.where(deep > 0, SEA - np.minimum(3.0, 0.055 * deep), z)
    say("ลานเรียบ", len(pads), "แห่ง ทางขึ้นเขา", len(path), "เส้น")
    return z.astype("f4"), path


def steep(z, path):
    """ที่ชันเกินเดิน: ตัดออกจากพื้นที่เล่น ยกเว้นทางเดินและลานบนเขา"""
    gy, gx = np.gradient(z, STEP)
    m = ndi.binary_opening(ndi.gaussian_filter(np.hypot(gx, gy), 0.7) > 0.5, iterations=1)
    lab, n = ndi.label(m)
    size = ndi.sum(m, lab, range(1, n + 1)) * STEP * STEP
    m = np.isin(lab, 1 + np.nonzero(size > 500)[0])
    from rasterio.features import shapes
    tr = from_origin(GX0 - STEP / 2, GY1 + STEP / 2, STEP, STEP)
    cliff = shapely.union_all([shapely.geometry.shape(s) for s, v in shapes(m[::-1].astype("u1"), mask=m[::-1], transform=tr) if v])
    cliff = cliff.buffer(2).buffer(-2).simplify(2.5)
    free = [shapely.box(*b) for b in OPEN] + [r["g"].buffer(r["w"] / 2 + 1.3) for r, _, _ in path] + [r["g"].buffer(5) for r in load_osm("cultural_places") if r["id"] == "way/243245634"] + [r["g"].buffer(1.2) for r in rests([p[0] for p in path])]
    return fix(cliff.difference(shapely.union_all(free)).buffer(-1).buffer(1))


# ------------------------------------------------------------------ อาคาร: Overture (OSM + Google + Microsoft รวมไว้แล้ว)
def buildings():
    out, seen = [], []
    rows = over("building")
    rank = {"OpenStreetMap": 0, "Google Open Buildings": 1, "Microsoft ML Buildings": 2}
    rows.sort(key=lambda r: (rank.get(r["sources"][0]["dataset"], 3), r["id"]))
    for r in rows:
        src = r["sources"][0]["dataset"]
        for k, p in enumerate(polygons(fix(r["g"]))):
            c = p.centroid
            if p.area < (7 if src == "OpenStreetMap" else 14) or not W.ZONE.contains(c):
                continue
            p = big(fix(shapely.simplify(p, 0.15 if src == "OpenStreetMap" else 0.25)))
            if p is None:
                continue
            out.append(dict(id=r["id"] + ("" if k == 0 else f"#{k}"), g=p, tag=r["class"] or "yes", lv=r["num_floors"], name=r["name"], en="", src="osm" if src == "OpenStreetMap" else "ml", h=r["height"]))
    return out


def fill(osm, ml, streets):
    """อาคารจากภาพถ่ายดาวเทียม: ตัดส่วนที่ล้ำถนน และตัดหลังที่ซ้อนกัน"""
    lane, tree = shapely.STRtree(streets), shapely.STRtree([b["g"] for b in osm])
    n, out, cells = dict(all=len(ml), street=0, dup=0, small=0), [], {}
    for b in sorted(ml, key=lambda b: (-b["g"].area, b["id"])):
        g, a0 = b["g"], b["g"].area
        x, y = g.centroid.coords[0]
        cut = g.difference(shapely.union_all([streets[j] for j in lane.query(g)]))
        if cut.area < 0.55 * a0:
            n["street"] += 1
            continue
        around = [osm[j]["g"] for j in tree.query(g.buffer(0.5))]
        around += [q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in cells.get((int(x // 60) + i, int(y // 60) + j), []) if q.distance(g) < 0.5]
        solid = shapely.union_all(around)
        if g.intersection(solid).area > 0.4 * a0:
            n["dup"] += 1
            continue
        cut = cut.difference(solid.buffer(0.12)).buffer(-0.5, join_style="mitre").buffer(0.5, join_style="mitre")
        cut = big(fix(shapely.simplify(cut, 0.25)))
        if cut is None or cut.area < 14 or cut.area < 0.45 * a0 or not W.ZONE.contains(cut.centroid):
            n["small"] += 1
            continue
        for i, j in {(int(x // 60), int(y // 60))}:
            cells.setdefault((i, j), []).append(cut)
        out.append({**b, "g": cut})
    say("อาคารจากภาพดาวเทียม", n, "-> ใช้", len(out))
    return out


def wats():
    out, use = [], [r for r in USE if r["class"] == "religious" and "Polygon" in r["g"].geom_type]
    for r in load_osm("points_of_interest"):
        nm = f"{r['name']} {r['name_en']} {r['name_th']}"
        if r["amenity"] == "place_of_worship" and r["g"].geom_type != "Point" and HULL.contains(r["g"].centroid) and ("วัด" in nm or "Wat " in nm) and r["g"].area > 700:
            g = fix(r["g"])
            if "Pho Pathamawat" in nm:
                g = next((q["g"] for q in use if q["g"].distance(g) < 5 and q["g"].area > 5000), g)
            out.append(dict(id=r["id"], name=r["name_th"] or r["name"] or {"Wat Chaeng": "วัดแจ้ง", "Wat Pho Pathamawat": "วัดโพธิ์ปฐมาวาส"}.get(r["name_en"], r["name_en"]), en=(r["name_en"] or "").replace("Wat Lieb", "Wat Liap"), g=big(g)))
    return out


def extra_ground(S, more):
    """ผิวพื้นเพิ่มของเมืองชายทะเล: ทราย หญ้า ป่า สนาม ลู่วิ่ง แปลงดอกไม้"""
    pick = lambda rows, *k: shapely.union_all([fix(r["g"]) for r in rows if r["class"] in k and "Polygon" in r["g"].geom_type and r["g"].intersects(W.ZONE)])
    pitch = pick([r for r in USE if r["g"].area > 3000], "pitch")
    court = pick([r for r in USE if r["g"].area <= 3000], "pitch")
    track = pick(USE, "track").difference(pitch)
    layer = dict(sand=shapely.union_all([SAND, OCEAN.buffer(3)]), wood=pick(LAND, "forest", "wood", "scrub"), grass=pick(USE, "grass", "park", "garden"),
                 bed=pick(USE, "flowerbed"), pitch=pitch, court=court, track=track)
    layer["grass"] = layer["grass"].difference(shapely.union_all([layer["wood"], layer["sand"]]))
    layer["wood"] = layer["wood"].difference(layer["sand"])
    layer["sand"] = layer["sand"].difference(LAKE)
    layer |= more
    layer["shrub"] = pick(LAND, "scrub").intersection(PARK)              # พุ่มไม้ประดับในสวน ไม่ใช่ดินรก
    layer["wood"] = layer["wood"].difference(PARK)
    rubber = shapely.union_all([more["lane"], more["bike"]])
    for k in ("bed", "wood", "pitch", "shrub"):
        layer[k] = layer[k].difference(rubber)
    n = {}
    for (i, j), box in W.tiles():
        for k, g in layer.items():
            ps = [p for p in polygons(shapely.intersection(g, box)) if p.area > 1]
            if ps:
                S[i, j][k] = ps
                n[k] = n.get(k, 0) + sum(p.area for p in ps)
    say("ผิวพื้นเพิ่ม", {k: round(v) for k, v in n.items()})


def stage1():
    B = buildings()
    osm, ml = [b for b in B if b["src"] == "osm"], [b for b in B if b["src"] == "ml"]
    say("ผังอาคาร OSM", len(osm), "ดาวเทียม", len(ml))
    rows = W.road_table([b for b in osm if b["tag"] not in ("grandstand", "stadium")])
    body = shapely.union_all([b["g"] for b in B if b["g"].intersects(LAKE)])
    water = shapely.union_all([LAKE.difference(body.buffer(0.2)), *PONDS]).intersection(W.ZONE.buffer(60))
    own = stairs(rows) + [r for r in rows if r["id"] in RUN | BIKE]     # บันไดขึ้นเขาปั้นเองในเกม (climb.js) ทางวิ่งในสวนใช้ผิวยาง ไม่ต้องมีผิวทางเท้า
    S = W.surfaces([r for r in rows if not any(r is q for q in own)], osm, water)
    say("ผิวพื้น", {k: round(sum(p.area for t in S.values() for p in t.get(k, []))) for k in ("major", "asph", "conc", "pave", "dirt", "walk", "plaza", "foot", "water")})
    blds = osm + fill(osm, ml, [p.buffer(0.2) for t in S.values() for k, v in t.items() if k != "water" for p in v])
    blds = W.passages(blds, rows)
    pickle.dump((blds, rows, LAKE), open(C.BUILD / "s0.pkl", "wb"))    # ให้ 36_songkhla_rows.py ดูผังโดยไม่ต้องเริ่มใหม่
    ROW.name_roads(rows)                                 # เมืองเก่า: ตึกแถวชิดถนนแทนผังเดิม แล้วปูทางเท้าใหม่ให้พอดีหน้าตึก
    blds, _, sites = ROW.rebuild(blds, rows, LAKE)
    S = W.surfaces([r for r in rows if not any(r is q for q in own)], [b for b in blds if b["src"] == "osm"] + list(sites.values()), water)
    w = wats()
    say("วัด", [q["name"] for q in w])
    at = lambda xy: min((b for b in blds if b["g"].distance(shapely.Point(xy)) < 6), key=lambda b: (b["g"].distance(shapely.Point(xy)), b["g"].area), default=None)
    for q in w:
        b = at(UBOSOT[q["name"]]) if q["name"] in UBOSOT else None
        if b:
            b["role"] = dict(k="viharn", t="ubosot", e="E")
    for xy, (t, h) in CHEDI.items():
        at(xy)["role"] = dict(k="chedi", t=t, h=h)
    z, path = relief(rows, blds)
    pois = stay_points()
    W.describe(blds, pois, w)
    for b in blds:                                       # ความสูงจาก Overture ถ้ามี และเจดีย์ใช้ความสูงที่วัดได้
        if (b.get("role") or {}).get("k") == "chedi" and not b["role"]["h"]:
            b["role"]["h"] = max(14.0, b["H"])
    for b in blds:                                       # แปลงตึกแถว: ความสูงตามที่ออกแบบ ตัวเกมปั้นหน้าตาเอง (muay/js/sk/town.js)
        if b.get("lot"):
            b.update(H=b["lot"]["h"] + 1.5, fl=b["lot"]["fl"], st=W.SHOP, roof=W.FLATROOF, rects=[], tan=0.0, wall=b["lot"]["h"])
    extra_ground(S, lanes(rows))
    say("แบบอาคาร", np.bincount([b["st"] for b in blds if b["inside"]]), "ในพื้นที่เล่น", sum(b["inside"] for b in blds))
    return blds, rows, S, w, pois, z, path


def stay_points():
    """โรงแรมและร้านจากฐานข้อมูลสถานที่ ใช้เลือกแบบอาคารเท่านั้น (ชื่อร้านทำทีหลังใน 24_songkhla_shops.py)"""
    out = []
    for r in over("place"):
        if not HULL.buffer(25).contains(r["g"]) or (r["confidence"] or 0) < 0.5:
            continue
        k = r["basic_category"] or ""
        cat = "stay" if k in ("hotel", "lodging", "bed_and_breakfast", "inn", "resort") else "shop" if k.endswith("store") or "restaurant" in k or k in ("cafe", "coffee_shop", "bar", "casual_eatery") else None
        if cat:
            out.append(dict(id=r["id"], g=r["g"], name=r["name"], cat=cat, area=0))
    return out


# ------------------------------------------------------------------ ต้นไม้
def trees(blds, S):
    """ยอดไม้จริงจากแผนที่เรือนยอด + เติมไม้เล็กตามความเขียว แล้วเลือกชนิด: สนทะเลริมหาด มะพร้าว ไม้ป่าบนเขา"""
    prep = import_module("02_prepare")
    C.BUILD.mkdir(parents=True, exist_ok=True)
    red, nir = prep.s2_band("B04", C.ZONE, 2), prep.s2_band("B08", C.ZONE, 2)
    np.save(C.BUILD / "ndvi_zone.npy", ((nir - red) / np.maximum(nir + red, 1e-3)).astype("f4"))
    nx, ny = (C.TERRAIN[2] - C.TERRAIN[0]) // 1000 + 1, (C.TERRAIN[3] - C.TERRAIN[1]) // 1000 + 1
    np.savez(C.BUILD / "ground.npz", z=np.zeros((ny, nx), "f4"), x0=C.TERRAIN[0], y1=C.TERRAIN[3], step=1000)
    put = lambda n, g: (C.BUILD / n).write_bytes(shapely.to_wkb(g))
    put("footprints.wkb", shapely.union_all([b["g"] for b in blds]))
    put("roads.wkb", shapely.union_all([p for t in S.values() for k in ("major", "asph", "conc", "pave", "dirt", "pitch", "court", "track") for p in t.get(k, [])]))
    put("water.wkb", shapely.union_all([LAKE, OCEAN.buffer(4), *PONDS]))
    put("moat.wkb", shapely.union_all([LAKE, SAND]))
    import trees as TR
    TR.fade_ring = lambda prep, rng: np.zeros((0, 4))
    TR.build_trees()


def sort_trees(T):
    """ชนิดต้นไม้: 0 ใหญ่ 1 กลาง 2 พุ่ม 3 มะพร้าว 4 ลีลาวดี 5 สนทะเล"""
    x, y, h = T[:, 0], T[:, 1], T[:, 2]
    p = shapely.points(x, y)
    u = np.array([rnd(f"{a:.1f},{b:.1f}", 3) for a, b in zip(x, y)])
    shore = shapely.distance(p, SAND)
    pine = shapely.union_all([fix(r["g"]) for r in LAND if r["class"] == "forest" and "Polygon" in r["g"].geom_type and r["g"].distance(SAND) < 60])
    sp = T[:, 4].copy()
    near = (shore < 45) | (shapely.distance(p, pine) < 3)
    sp[near & (h > 4.2) & (u < .86)] = 5                 # แนวสนทะเลริมหาดและแหลมสนอ่อน
    sp[near & (h > 4.2) & (u >= .86)] = 3
    T[:, 4] = sp
    return T


# ------------------------------------------------------------------ แผงกั้นที่ถนนตัดขอบพื้นที่เล่น
def barriers(rows, play):
    out = []
    line = HULL.boundary
    for r in rows:
        if r["foot"] and r["h"] not in ("steps",):
            continue
        for q in shapely.get_parts(r["g"].intersection(line)):
            if q.is_empty:
                continue
            c = q.centroid
            if OCEAN.distance(c) < 5 or LAKE.distance(c) < 2:
                continue
            s = r["g"].project(c)
            a, b = r["g"].interpolate(max(0, s - 1)), r["g"].interpolate(min(r["g"].length, s + 1))
            t = float(np.arctan2(b.y - a.y, b.x - a.x))
            n = big(shapely.Polygon(HULL.exterior))
            inward = 1.6 if n.contains(shapely.Point(c.x + np.cos(t) * 2, c.y + np.sin(t) * 2)) else -1.6
            out.append((c.x + np.cos(t) * inward, c.y + np.sin(t) * inward, t, r["w"]))
    keep = []
    for q in out:
        if all(np.hypot(q[0] - k[0], q[1] - k[1]) > 5 for k in keep):
            keep.append(q)
    say("แผงกั้นขอบเมือง", len(keep))
    return keep


def stage2(blds, rows, S, w, pois, z, path):
    G = W.Grid()
    RB, RS = W.rasters(G, blds, S)
    W.face_edges(blds, G, RB, RS)
    at = {b["wat"]: b["g"].centroid for b in blds if (b.get("role") or {}).get("k") == "viharn" and b["wat"] >= 0}
    ww, wg = W.wat_walls(w, S, blds, rows, at)
    fences, _ = W.house_fences(blds, S, G, RB, RS, w)
    nodes, edges = W.network(rows, G, RB, RS)
    walk = [r for r in rows if r["h"] not in ("steps", "cycleway")]
    props = W.street_props(walk, blds, nodes, edges, G, RB, RS, fences, wg, [])
    if "--trees" in sys.argv or not (C.BUILD / "trees.npz").exists():
        trees(blds, S)
    T, tin = W.place_trees(G, RB, RS, w, fences)
    T = sort_trees(T)
    say("สนทะเล", int((T[:, 4] == 5).sum()), "มะพร้าว", int((T[:, 4] == 3).sum()))
    cliff = steep(z, path)
    play = big(fix(HULL.difference(cliff)))
    W.PLAY = play
    say("พื้นที่เล่น %.2f ตร.กม. ที่ชันเดินไม่ได้ %.0f ไร่" % (play.area / 1e6, cliff.area / 1600))
    W.light_map(blds, T, [])
    return dict(blds=blds, rows=rows, S=S, wats=w, pois=pois, signs=[], cw=[], ww=ww, wg=wg, fences=fences, nodes=nodes, edges=edges, poles=props[0], wires=props[1], cars=props[2], bikes=props[3], plates=props[4],
                trees=T, tin=tin, z=z, play=play, bars=barriers(rows, play), path=path)


def export(D):
    OUT.mkdir(parents=True, exist_ok=True)
    W.export(D)
    rd = lambda n: json.loads((OUT / n).read_text(encoding="utf-8"))
    g = rd("ground.json")                               # เลขช่องของเกมเริ่มที่ -896
    for t in g:
        t["i"] += OFF[0]
        t["j"] += OFF[1]
    W.dump("ground.json", g)
    p = rd("props.json") + [["bar", *(round(float(v), 2) for v in q)] for q in D["bars"]]
    W.dump("props.json", p)
    play = D["play"]
    W.dump("area.json", [dict(hull=W.delta(np.asarray(shapely.simplify(HULL, 0.5).exterior.coords)[:-1]), play=W.delta(np.asarray(shapely.simplify(play, 0.3).exterior.coords)[:-1]),
                              holes=[W.delta(np.asarray(shapely.simplify(shapely.LinearRing(r), 0.4).coords)[:-1]) for r in play.interiors if shapely.Polygon(r).area > 20])])
    q = np.round(D["z"] * 50).astype("<i2")              # หน่วย 2 ซม.
    np.savez_compressed(C.BUILD / "height.npz", z=q, at=[GX0, GY0, STEP, NX, NY], sea=SEA)      # 25_songkhla_far.py ห่อเป็น height.bin
    C.BUILD.joinpath("shore.wkb").write_bytes(shapely.to_wkb(shapely.GeometryCollection([OCEAN, LAKE])))
    blds, key = D["blds"], {}
    if any(b["id"].startswith("void/") for b in blds):   # ลำดับที่ว่างลงเพราะตึกเดิมถูกแทน
        q = rd("buildings.json")
        W.dump("buildings.json", [0 if b["id"].startswith("void/") else r for r, b in zip(q, blds)])
    ROW.write(blds)
    for k, xy in MARK.items():
        c = shapely.Point(xy)
        hit = min(((b["g"].distance(c), b["g"].area, i) for i, b in enumerate(blds) if b["g"].distance(c) < 14), default=None)
        key[k] = hit and hit[2]
    coast = [W.delta(np.asarray(shapely.simplify(q, 0.5).coords)) for q in W.merged(OCEAN.boundary.intersection(shapely.box(GX0, GY0, GX1, GY1)))]
    (OUT / "keys.json").write_text(json.dumps(dict(build=key, coast=coast, steps=[dict(w=round(r["w"], 2), p=[round(float(v), 2) for a in shapely.simplify(r["g"], 0.1).coords for v in a[:2]]) for r, _, _ in D["path"] if r["h"] == "steps"],
                                                    rest=[{k: v for k, v in r.items() if k != "g"} for r in rests([p[0] for p in D["path"]])], park=park(D["rows"])), separators=(",", ":")))
    say("อาคารที่ปั้นพิเศษ", key)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    TEX.mkdir(parents=True, exist_ok=True)
    C.BUILD.mkdir(parents=True, exist_ok=True)
    keep = C.BUILD / "s1.pkl"
    if "--again" in sys.argv and keep.exists():
        first = pickle.load(open(keep, "rb"))
    else:
        first = stage1()
        pickle.dump(first, open(keep, "wb"))
    D = stage2(*first)
    pickle.dump(D, open(C.BUILD / "s2.pkl", "wb"))
    export(D)
    W.PLAY = D["play"]
    W.reach(D, start=(250, 690))
    say("เสร็จ")
