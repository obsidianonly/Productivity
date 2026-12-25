"""ขั้นที่ 6: เตรียมข้อมูล "ในคูเมือง" สำหรับเกมเดินสำรวจบนเว็บ (ไม่ใช้ Blender)

ใช้งาน:  python 06_game_world.py            (ต้องทำขั้นที่ 1 และ 2 มาก่อน)
ผลลัพธ์: ไฟล์ .json ใน game/data และภาพแผนที่/เงาใน game/tex

ของจริงจากข้อมูล : ผังอาคาร (OSM + เติมจาก Google), ความสูง, ถนน ซอย ทางเดิน คูน้ำ ต้นไม้ ชื่อร้าน ชื่อซอย
ของจำลอง         : หน้าตาผนัง สี ประตูหน้าต่าง รั้ว เสาไฟ รถจอด (ไม่มีข้อมูลเปิดให้ใช้)
"""
import csv
import json
import re
import sys
import time
from importlib import import_module
from multiprocessing import Pool

import numpy as np
import shapely
import shapely.affinity
import shapely.ops
from rasterio.features import rasterize
from rasterio.transform import from_origin
from scipy import ndimage as ndi

import buildings as BL
import config as C
from geo import load_osm, polygons, to_local

prep = import_module("02_prepare")
OUT, TEX = C.HERE / "game" / "data", C.HERE / "game" / "tex"
RING = 330                              # เมตร: อาคารฉากหลังนอกคูเมือง (มองเห็นได้แต่เดินไปไม่ได้)
FRAME = (-896, -896, 896, 896)          # กรอบของภาพเงา 1 เมตร = 1 พิกเซล
TILE = 128                              # แบ่งเมืองเป็นช่องละ 128 ม. (เบราว์เซอร์วาดเฉพาะช่องที่มองเห็น)
CELL = 0.4                              # ความละเอียดของตารางตรวจสอบ (เมตร)
rnd, pick = BL.rnd, BL.pick
T0 = time.time()


def say(*a):
    print("%5.1f วิ" % (time.time() - T0), *a, flush=True)


def fix(g):
    return g if g.is_valid else shapely.make_valid(g)


def big(g):
    """ชิ้นที่ใหญ่ที่สุดของเรขาคณิต"""
    p = polygons(g)
    return max(p, key=lambda q: q.area) if p else None


# ------------------------------------------------------------------ พื้นที่เล่น
WATER_ROWS = load_osm("waterways")
ROADS_ALL = load_osm("roads")
if C.CITY == "chiangmai":
    MOAT = shapely.union_all([p for r in WATER_ROWS if r["water"] == "moat" for p in polygons(fix(r["g"]))])
    HULL = MOAT.convex_hull
    PLAZA = {r["id"]: fix(r["g"]) for r in ROADS_ALL if r["highway"] == "pedestrian" and r["g"].geom_type != "LineString" and r["g"].intersects(HULL)}
    THAPHAE = "way/26766049"
    PLAY = shapely.union_all([HULL.buffer(2, join_style="mitre"), PLAZA[THAPHAE].buffer(0.5)])      # เดินได้ในคูเมือง + ลานท่าแพ
    ZONE = HULL.buffer(RING)
    ROLE = json.loads((C.HERE / "scripts" / "game_temples.json").read_text(encoding="utf-8"))     # หน้าที่ของอาคารในวัด
else:                                                   # เมืองอื่นกำหนดเองในสคริปต์ของเมืองนั้น (เช่น 23_songkhla_world.py)
    MOAT = HULL = PLAY = ZONE = shapely.Polygon()
    PLAZA, ROLE = {}, {"viharn": {}, "chedi": {}, "จุด": []}


# ------------------------------------------------------------------ อาคาร: OSM + เติมจาก Google
def osm_buildings():
    rows = []
    for r in load_osm("buildings"):
        if r["g"].geom_type == "Point" or r["building"] in ("no", "construction", "ruins"):
            continue
        for k, p in enumerate(polygons(fix(r["g"]))):
            if p.area >= 7 and ZONE.contains(p.centroid):
                p = big(fix(shapely.simplify(p, 0.15)))
                if p is not None:
                    rows.append(dict(id=r["id"] + ("" if k == 0 else f"#{k}"), g=p, tag=r["building"], lv=r["building_levels"],
                                     name=r["name"] or "", en=r["name_en"] or "", src="osm"))
    return rows


def google_fill(osm, streets):
    """อาคารที่ Google เห็นแต่ OSM ยังไม่มี: เลื่อนให้ตรงกับแนวของ OSM ก่อน แล้วเก็บเฉพาะที่ไม่ซ้ำ"""
    from scipy.spatial import cKDTree
    raw = []
    for la, lo, _, conf, wkt, code in csv.reader(open(C.DATA / "gob" / "cm_polygons.csv", encoding="utf-8")):
        g = to_local(shapely.from_wkt(wkt))
        if ZONE.intersects(g):
            raw.append((float(conf), big(fix(g)), code))
    raw.sort(key=lambda r: -r[0])                       # มั่นใจมากมาก่อน
    base = [b["g"] for b in osm]
    tree, lane = shapely.STRtree(base), shapely.STRtree(streets)
    pair = []
    for _, g, _ in raw:
        for j in tree.query(g):
            b = base[j]
            if 0.6 < g.area / b.area < 1.65 and g.intersection(b).area / g.union(b).area > 0.45:
                pair.append((g.centroid.x, g.centroid.y, b.centroid.x - g.centroid.x, b.centroid.y - g.centroid.y))
    pair = np.array(pair)
    near = cKDTree(pair[:, :2])
    n = dict(all=len(raw), low=0, dup=0, street=0, small=0)
    out, cells = [], {}
    for conf, g, code in raw:
        if conf < 0.70:                                 # เกณฑ์ที่ Google แนะนำให้แม่น 80% ในแถบนี้คือ 0.738
            n["low"] += 1
            continue
        d = np.median(pair[near.query((g.centroid.x, g.centroid.y), 9)[1], 2:], 0)
        g, a0 = shapely.transform(g, lambda c: c + d), g.area
        x, y = g.centroid.coords[0]
        around = [base[j] for j in tree.query(g.buffer(0.5))]
        around += [q for i in (-1, 0, 1) for j in (-1, 0, 1) for q in cells.get((int(x // 60) + i, int(y // 60) + j), []) if q.distance(g) < 0.5]
        solid = shapely.union_all(around)
        if g.intersection(solid).area > 0.25 * a0:
            n["dup"] += 1
            continue
        cut = g.difference(shapely.union_all([streets[j] for j in lane.query(g)]))
        if cut.area < 0.66 * a0:
            n["street"] += 1
            continue
        cut = cut.difference(solid.buffer(0.2)).buffer(-0.5, join_style="mitre").buffer(0.5, join_style="mitre")
        cut = big(fix(shapely.simplify(cut, 0.25)))
        if cut is None or cut.area < 14 or cut.area < 0.5 * a0 or not ZONE.contains(cut.centroid):
            n["small"] += 1
            continue
        cells.setdefault((int(x // 60), int(y // 60)), []).append(cut)
        out.append(dict(id="g/" + code, g=cut, tag="yes", lv=None, name="", en="", src="google", conf=conf))
    say("Google", n, "-> เติม", len(out), "หลัง (ในคูเมือง", sum(bool(HULL.contains(k["g"].centroid)) for k in out), ")")
    return out


# ------------------------------------------------------------------ ถนน ซอย ทางเดิน
W0 = dict(secondary=9.0, tertiary=8.0, residential=5.0, unclassified=5.0, living_street=4.5, service=3.4, secondary_link=5.5,
          tertiary_link=5.0, pedestrian=5.0, footway=1.9, path=1.5, track=2.6, primary=11.0, primary_link=6.0, trunk=12.0, trunk_link=6.5)
WMIN = dict(residential=2.9, unclassified=2.9, service=2.5, living_street=2.8, footway=1.2, path=1.1, pedestrian=2.0, track=2.0)
ASPH, CONC, PAVE, DIRT = 0, 1, 2, 3
SURF = {"asphalt": ASPH, "concrete": CONC, "concrete:plates": CONC, "paved": ASPH, "paving_stones": PAVE, "unpaved": DIRT, "gravel": DIRT,
        "compacted": DIRT, "dirt": DIRT, "ground": DIRT}


def is_soi(name):
    return bool(re.search(r"ซอย|ซ\.|ตรอก|\d|Soi|Lane", name or ""))


def road_table(osm):
    """ถนนทุกเส้นพร้อมความกว้างที่ไม่ทับอาคารจริง"""
    tree = shapely.STRtree([b["g"] for b in osm if b["tag"] not in ("roof", "carport")])
    rows = []
    for r in ROADS_ALL:
        h, g = r["highway"], r["g"]
        if h not in W0 or g.geom_type != "LineString" or not g.intersects(ZONE) or g.length < 0.5:
            continue
        try:
            if float(r["layer"] or 0) < 0:
                continue
        except ValueError:
            pass
        major = h in ("trunk", "primary", "secondary", "tertiary", "trunk_link", "primary_link", "secondary_link", "tertiary_link")
        main = major or (h in ("residential", "unclassified") and r["name"] and not is_soi(r["name"]))
        w = W0[h]
        if main and not major:
            w = 6.4
        try:
            n = float(r["lanes"])
            if major and 1 <= n <= 6:
                w = n * 3.1 + 0.8
        except (TypeError, ValueError):
            pass
        s = np.arange(1.0, max(g.length - 0.5, 1.1), 3.0)
        pts = shapely.line_interpolate_point(g, s)
        idx, d = tree.query_nearest(pts, return_distance=True, all_matches=False)
        clear = float(np.percentile(d, 12))
        w = max(min(w, 2 * (clear - 0.3)), WMIN.get(h, 5.0))
        rows.append(dict(id=r["id"], h=h, g=g, w=w, major=major, main=bool(main), one=r["oneway"], name=r["name"] or "", en=r["name_en"] or "",
                         surf=SURF.get(r["surface"], ASPH if main or h == "residential" else CONC), bridge=r["bridge"] not in (None, "no"), foot=h in ("footway", "path")))
    return rows


def strips(rows, extra=0.0):
    return shapely.union_all([r["g"].buffer(r["w"] / 2 + extra, cap_style="round", join_style="round", quad_segs=3) for r in rows])


def clean(g, r):
    """ตัดเศษแคบ ๆ ทิ้ง"""
    return g.buffer(-r, quad_segs=2).buffer(r, quad_segs=2)


def local_surfaces(box, rows, solid, water):
    """แบ่งผิวพื้นในช่องเดียว: ถนนใหญ่ / ซอย / ทางเท้า / ลาน / ทางเดิน / น้ำ (ไม่ซ้อนกัน)"""
    area = box.buffer(14, join_style="mitre")
    cut = lambda g: g.intersection(area)
    hard = solid.buffer(0.12, join_style="mitre")
    car = [r for r in rows if not r["foot"] and r["h"] != "pedestrian"]
    major = cut(strips([r for r in car if r["main"]])).buffer(2.4, quad_segs=3).buffer(-2.4, quad_segs=3).difference(hard)
    small = cut(strips([r for r in car if not r["main"]]))
    joined = shapely.union_all([major, small]).buffer(1.6, quad_segs=3).buffer(-1.6, quad_segs=3)      # มุมทางแยกโค้งมน
    left = joined.difference(shapely.union_all([major, hard]))
    out = {}
    for k, nm in ((DIRT, "dirt"), (PAVE, "pave"), (CONC, "conc"), (ASPH, "asph")):
        rs = [r for r in car if not r["main"] and r["surf"] == k]
        if rs:
            zone = strips(rs, 1.7)
            out[nm] = clean(left.intersection(zone), 0.12)
            left = left.difference(zone)
    street = shapely.union_all([major, *out.values()])
    dry = water.difference(street.buffer(0.6)).buffer(-0.05)
    walk = clean(major.buffer(2.0, quad_segs=3).difference(shapely.union_all([street, hard, dry.buffer(0.3)])), 0.4)
    plaza = shapely.union_all([cut(g) for g in PLAZA.values() if g.intersects(area)] + [r["g"].buffer(r["w"] / 2) for r in rows if r["h"] == "pedestrian"])
    plaza = clean(plaza.difference(shapely.union_all([street, walk, hard, dry])), 0.2)
    foot = clean(strips([r for r in rows if r["foot"]]).difference(shapely.union_all([street, walk, plaza, hard])), 0.25)
    out.update(major=major, walk=walk, plaza=plaza, foot=foot, water=dry.difference(foot.buffer(0.2)))
    res = {}
    for k, g in out.items():
        g = shapely.intersection(fix(shapely.simplify(g, 0.04)), box)
        ps = [p for p in polygons(g) if p.area > 0.15]
        if ps:
            res[k] = ps
    return res


def tiles():
    x0, y0, x1, y1 = FRAME
    n = int(np.ceil(RING / TILE))
    for i in range(-n, (x1 - x0) // TILE + n):
        for j in range(-n, (y1 - y0) // TILE + n):
            b = shapely.box(x0 + i * TILE, y0 + j * TILE, x0 + (i + 1) * TILE, y0 + (j + 1) * TILE)
            if b.intersects(ZONE):
                yield (i, j), b


def surfaces(rows, blds, water):
    """ผิวพื้นทั้งเมือง แยกเป็นช่อง -> {(i, j): {ชนิด: [โพลิกอน]}}"""
    rt, bt = shapely.STRtree([r["g"] for r in rows]), shapely.STRtree([b["g"] for b in blds])
    jobs = []
    for key, box in tiles():
        area = box.buffer(24)
        solid = shapely.union_all([blds[k]["g"] for k in bt.query(area) if blds[k]["tag"] not in ("roof", "carport")])
        jobs.append((box, [rows[k] for k in rt.query(area)], solid, water.intersection(area)))
    with Pool(4) as pool:
        return dict(zip([k for k, _ in tiles()], pool.starmap(local_surfaces, jobs, chunksize=8)))


# ------------------------------------------------------------------ ตารางตรวจสอบ (ราสเตอร์ละเอียด 0.4 ม.)
class Grid:
    def __init__(self):
        x0, y0, x1, y1 = FRAME
        self.x0, self.y1 = x0, y1
        self.w, self.h = int(round((x1 - x0) / CELL)), int(round((y1 - y0) / CELL))
        self.tr = from_origin(x0, y1, CELL, CELL)

    def burn(self, pairs, dtype="u1", touch=False):
        pairs = [(g, v) for g, v in pairs if g is not None and not g.is_empty]
        return rasterize(pairs, out_shape=(self.h, self.w), transform=self.tr, dtype=dtype, all_touched=touch) if pairs else np.zeros((self.h, self.w), dtype)

    def at(self, a, x, y, out=0):
        c, r = np.floor((np.asarray(x) - self.x0) / CELL).astype(int), np.floor((self.y1 - np.asarray(y)) / CELL).astype(int)
        ok = (c >= 0) & (c < self.w) & (r >= 0) & (r < self.h)
        v = np.full(np.shape(x), out, a.dtype)
        v[ok] = a[r[ok], c[ok]]
        return v



# ------------------------------------------------------------------ ลักษณะอาคาร (ความสูงวัดจริง หน้าตาจำลอง)
SHOP, HOUSE, WOOD, HOTEL, APART, SCHOOL, SHED, OPEN, FAR, KUTI, HALL = range(11)
FLATROOF, GABLE, HIP = 0, 1, 2
ROOF_ID = {n: i for i, n in enumerate(BL.ROOFS)}


def passages(blds, rows):
    """ถนน/ทางเดินที่แผนที่บอกว่าลอดผ่านอาคาร: เจาะช่องให้เดินผ่านได้"""
    tree = shapely.STRtree([b["g"] for b in blds])
    cut = {}
    for r in rows:
        for j in tree.query(r["g"]):
            if blds[j]["tag"] in ("roof", "carport") or blds[j].get("role"):
                continue
            if r["g"].intersection(blds[j]["g"]).length > 1.5:
                cut.setdefault(int(j), []).append(r["g"].buffer(min(1.7, max(1.2, r["w"] / 2)), cap_style="square"))
    out = []
    for i, b in enumerate(blds):
        if i not in cut:
            out.append(b)
            continue
        for k, p in enumerate(polygons(b["g"].difference(shapely.union_all(cut[i])))):
            if p.area > 9:
                out.append({**b, "g": p, "id": b["id"] + (f"~{k}" if k else "")})
    say("เจาะทางลอด", len(cut), "อาคาร")
    return out


def describe(blds, pois, wats):
    """ความสูง ชั้น แบบอาคาร หลังคา ของทุกหลัง"""
    polys = [b["g"] for b in blds]
    area = np.array([p.area for p in polys])
    gh, conf, col, ndvi, npx, _ = BL.measure(polys)
    kinds = BL.roof_colours(col, ndvi, area, [b["id"] for b in blds])
    tree = shapely.STRtree(polys)
    stay, big_shop = set(), set()
    for q in pois:
        if q["g"].geom_type == "Point":
            hit = tree.query_nearest(q["g"], max_distance=9)
            if len(hit):
                (stay if q["cat"] == "stay" else big_shop).add(int(hit[0]))
    wtree = shapely.STRtree([w["g"] for w in wats])
    schools = [fix(r["g"]) for r in load_osm("points_of_interest") if r["amenity"] in ("school", "college", "kindergarten", "university") and r["g"].geom_type != "Point" and r["g"].area > 1500]
    stree = shapely.STRtree(schools)
    for i, b in enumerate(blds):
        p, a, k = b["g"], area[i], b["id"]
        n = BL.tag_height(dict(building_levels=b["lv"]))
        g = float(gh[i])
        if a < 60:
            g = min(g, 1.5 * np.sqrt(a) + 3.0)
        seen = npx[i] >= 4 and conf[i] >= 0.18 and g >= 2.0
        H = n * 3.15 + 0.6 if n else max(3.0, g) if seen else 3.6 + 1.2 * rnd(k, 2) if a < 300 else 5.5
        c = p.centroid
        b["inside"] = bool(HULL.contains(c))
        b["wat"] = next((int(j) for j in wtree.query(c) if wats[j]["g"].contains(c)), -1)
        rects = BL.rect_cover(p)
        short = max(q[3] for q in rects) if rects else 0
        tile = BL.ROOFS[kinds[i]][2]
        fl = int(n or np.clip(round((H - 0.4) / 3.2), 1, 40))
        in_school = any(schools[j].contains(c) for j in stree.query(c))
        if b["tag"] in ("roof", "carport"):
            st = OPEN
        elif b["wat"] >= 0:
            st = KUTI
        elif a < 26 and fl == 1:
            st = SHED
        elif in_school or b["tag"] in ("school", "public", "civic", "government"):
            st = SCHOOL
        elif b["tag"] in ("hotel", "hostel") or (i in stay and a > 90):
            st = HOTEL
        elif fl >= 5 or b["tag"] == "apartments":
            st = APART
        elif a > 900 and fl <= 2:
            st = HALL
        elif b["tag"] in ("commercial", "retail", "office") or i in big_shop:
            st = SHOP
        elif fl <= 2 and a < 330:
            st = WOOD if rnd(k, 21) < (0.30 if tile else 0.10) else HOUSE
        else:
            st = SHOP
        flat_p = {SHOP: 0.50, HOUSE: 0.10, WOOD: 0.0, HOTEL: 0.35, APART: 0.75, SCHOOL: 0.10, SHED: 0.45, OPEN: 0.0, KUTI: 0.03, HALL: 0.12}[st]
        sloped = rects is not None and H <= 15 and rnd(k, 8) >= flat_p and short <= 60
        if st == OPEN and rects is None:
            sloped = False
        b.update(H=H, fl=fl, st=st, seen=bool(seen), roofc=ROOF_ID[kinds[i]], rects=[], roof=FLATROOF, tan=0.0)
        if sloped:
            nice = tile or st in (WOOD, KUTI)
            tan = (0.50 + 0.16 * rnd(k, 10)) if nice and short <= 14 else (0.18 + 0.10 * rnd(k, 10)) if short <= 17 else 0.11
            b.update(roof=HIP if nice and st != KUTI and rnd(k, 11) < 0.5 else GABLE, tan=tan, rects=rects)
            b["wall"] = max(2.7, min(H - 0.45 * tan * short / 2, fl * 3.3 + 0.3))
        else:
            b["wall"] = max(2.9, H)
        b["fl"] = max(1, min(fl, int(round(b["wall"] / 2.75))))
    return blds


# ------------------------------------------------------------------ สถานที่จาก OSM -> ป้ายร้าน
FOOD = {"restaurant", "fast_food", "food_court"}
CAFE = {"cafe", "ice_cream", "bar", "pub", "bakery", "coffee", "tea", "nightclub"}
SPA = {"massage", "beauty", "hairdresser", "cosmetics", "spa", "tattoo"}
MART = {"convenience", "supermarket", "pharmacy", "bank", "chemist", "bureau_de_change", "optician"}
STAY = {"hotel", "guest_house", "hostel", "apartment", "motel", "chalet"}


def pois_table():
    out = []
    for r in load_osm("points_of_interest"):
        if not HULL.buffer(25).contains(r["g"].centroid):
            continue
        kind = r["shop"] or r["amenity"] or r["tourism"] or ""
        if r["amenity"] in ("place_of_worship", "parking", "atm", "drinking_water", "toilets", "post_box", "parking_space", "bench", "telephone", "fountain", "waste_basket",
                            "vending_machine", "bicycle_parking", "motorcycle_parking", "charging_station") or r["tourism"] in ("artwork", "attraction", "viewpoint", "information"):
            continue
        name = (r["name_th"] or r["name"] or r["name_en"] or "").strip()
        if not name or not kind:
            continue
        cat = "stay" if r["tourism"] in STAY else "food" if kind in FOOD else "cafe" if kind in CAFE else "spa" if kind in SPA else "mart" if kind in MART else "shop"
        g = r["g"] if r["g"].geom_type == "Point" else fix(r["g"]).representative_point()
        out.append(dict(id=r["id"], g=g, name=name, cat=cat, area=0 if r["g"].geom_type == "Point" else r["g"].area))
    return out


def wat_table():
    out = []
    for r in load_osm("points_of_interest"):
        nm = f"{r['name']} {r['name_en']} {r['name_th']}"
        if r["amenity"] == "place_of_worship" and r["g"].geom_type != "Point" and HULL.contains(r["g"].centroid) and ("วัด" in nm or "Wat " in nm) and r["g"].area > 700:
            out.append(dict(id=r["id"], name=r["name_th"] or r["name"], en=r["name_en"] or "", g=fix(r["g"])))
    return out


def stage1():
    osm = osm_buildings()
    for b in osm:
        for k in ("viharn", "chedi"):
            if b["id"] in ROLE[k]:
                b["role"] = dict(k=k, **ROLE[k][b["id"]])
    say("OSM", len(osm), "หลัง, ในคูเมือง", sum(bool(HULL.contains(b["g"].centroid)) for b in osm))
    rows = road_table(osm)
    ponds = [p for r in WATER_ROWS if r["natural_class"] == "water" and r["water"] != "moat" for p in polygons(fix(r["g"])) if HULL.contains(p.centroid)]
    water = shapely.union_all([MOAT, *ponds])
    S = surfaces(rows, osm, water)
    say("ผิวพื้น", {k: round(sum(p.area for t in S.values() for p in t.get(k, []))) for k in ("major", "asph", "conc", "pave", "dirt", "walk", "plaza", "foot", "water")})
    blds = osm + google_fill(osm, [p.buffer(0.25) for t in S.values() for v in t.values() for p in v])
    blds = passages(blds, rows)
    wats, pois = wat_table(), pois_table()
    say("วัด", len(wats), "ร้าน/ที่พักมีชื่อ", len(pois))
    describe(blds, pois, wats)
    say("แบบอาคาร", np.bincount([b["st"] for b in blds if b["inside"]]))
    return blds, rows, S, wats, pois



# ------------------------------------------------------------------ ด้านไหนของอาคารติดถนน ด้านไหนติดผนังบ้านข้าง ๆ
CLS = dict(major=1, asph=2, conc=2, pave=2, dirt=2, walk=3, plaza=4, foot=5, water=7)
RANK = np.array([0, 3, 2, 3, 3, 1, 0, 0])


def rasters(G, blds, S):
    RB = G.burn([(b["g"], i + 1) for i, b in enumerate(blds)], "int32")
    RS = G.burn([(p, CLS[k]) for k in ("foot", "plaza", "walk", "dirt", "conc", "pave", "asph", "major", "water") for t in S.values() for p in t.get(k, [])])
    return RB, RS


def ring_edges(p):
    out = []
    for k, r in enumerate([p.exterior, *p.interiors]):
        c = np.asarray(r.coords)[:, :2]
        if shapely.is_ccw(r) != (k == 0):               # ขอบนอกวนทวนเข็ม ช่องเปิดวนตามเข็ม -> ด้านขวามือคือ "นอกอาคาร" เสมอ
            c = c[::-1]
        out.append(np.hstack([c[:-1], c[1:]]))
    return np.vstack(out)


def face_edges(blds, G, RB, RS):
    """ต่อขอบผนัง: 2 = หน้าร้าน/หน้าบ้านติดถนน, 1 = ด้านที่มีหน้าต่าง, 0 = ผนังทึบ และความสูงที่ถูกตึกข้าง ๆ บัง"""
    idx = [i for i, b in enumerate(blds) if b["inside"]]
    E = [ring_edges(blds[i]["g"]) for i in idx]
    own = np.repeat(idx, [len(e) for e in E])
    E = np.vstack(E)
    d = E[:, 2:] - E[:, :2]
    ln = np.maximum(np.hypot(*d.T), 1e-6)
    nrm = np.column_stack([d[:, 1], -d[:, 0]]) / ln[:, None]
    wall = np.array([0.0] + [b["wall"] if b["st"] != OPEN else 0.0 for b in blds])
    hid, hits = np.full(len(E), 99.0), np.zeros(len(E), int)
    for t in (0.15, 0.38, 0.62, 0.85):
        q = E[:, :2] + d * t + nrm * 0.62
        k = G.at(RB, q[:, 0], q[:, 1])
        touch = (k > 0) & (k != own + 1)
        hits += touch
        hid = np.where(touch, np.minimum(hid, wall[k]), hid)
    hid = np.where(hits >= 3, hid, 0.0)
    best, dist = np.zeros(len(E), int), np.full(len(E), 99.0)
    for t in (0.5, 0.25, 0.75):
        alive = np.ones(len(E), bool)
        for o in (0.7, 1.3, 2, 2.8, 3.6, 4.5, 5.5, 6.5, 8, 9.5):
            q = E[:, :2] + d * t + nrm * o
            k = G.at(RB, q[:, 0], q[:, 1])
            alive &= (k == 0) | (k == own + 1)
            r = np.where(alive, RANK[G.at(RS, q[:, 0], q[:, 1])], 0)
            better = (r > best) | ((r == best) & (r > 0) & (o < dist))
            best, dist = np.where(better, r, best), np.where(better, o, dist)
    for i in idx:
        blds[i]["edge"] = []
    top = np.zeros(len(blds), int)
    ok = (ln > 2.2) & (hid < 3) & (dist <= 7)
    np.maximum.at(top, own[ok], best[ok])
    for e in range(len(E)):
        b = blds[own[e]]
        front = ok[e] and best[e] == top[own[e]] and best[e] >= 1 and (dist[e] <= 5 or b["st"] not in (SHOP,))
        code = 2 if front else 1 if ln[e] > 1.6 and hid[e] < b["wall"] - 1 else 0
        b["edge"].append(dict(p=E[e], n=nrm[e], ln=float(ln[e]), code=code, hid=float(hid[e]), rank=int(best[e]), dist=float(dist[e])))
    say("ผนัง", len(E), "ด้าน, ติดถนน", sum(x["code"] == 2 for i in idx for x in blds[i]["edge"]), ", ติดตึกข้าง ๆ", int((hits >= 3).sum()))


def put_signs(blds, pois):
    """ชื่อร้านจริงจากแผนที่ -> ป้ายบนผนังด้านติดถนนที่ใกล้จุดนั้นที่สุด (ช่องละ 4 ม. ต่อ 1 ร้าน)"""
    segs, ref = [], []
    for i, b in enumerate(blds):
        if b["inside"] and b.get("role") is None and b["st"] not in (OPEN, SHED):
            for e, x in enumerate(b["edge"]):
                if x["code"] == 2 and x["ln"] > 2.4:
                    segs.append(shapely.LineString(x["p"].reshape(2, 2)))
                    ref.append((i, e))
    tree = shapely.STRtree(segs)
    out, used = [], set()
    order = sorted(range(len(pois)), key=lambda k: ({"stay": 1, "food": 0, "cafe": 0}.get(pois[k]["cat"], 0), pois[k]["id"]))
    for k in order:
        q = pois[k]
        cand = sorted((segs[j].distance(q["g"]), int(j)) for j in tree.query(q["g"], predicate="dwithin", distance=13))[:5]
        for dd, j in cand:
            i, e = ref[j]
            x = blds[i]["edge"][e]
            nb = max(1, int(round(x["ln"] / 4.0)))
            t0 = int(np.clip(segs[j].project(q["g"]) / x["ln"] * nb, 0, nb - 1))
            free = [t for t in (t0, t0 + 1, t0 - 1) if 0 <= t < nb and (i, e, t) not in used]
            if free:
                used.add((i, e, free[0]))
                out.append(dict(poi=k, b=i, e=e, bay=free[0], cat=q["cat"], name=q["name"]))
                blds[i].setdefault("shops", 0)
                blds[i]["shops"] += 1
                break
    say("ป้ายร้านชื่อจริง", len(out), "จาก", len(pois))
    return out


# ------------------------------------------------------------------ กำแพงเมือง กำแพงวัด รั้วบ้าน
def lines(g):
    if g.is_empty:
        return []
    if g.geom_type == "LineString":
        return [g]
    if g.geom_type == "LinearRing":
        return [shapely.LineString(g.coords)]
    return [q for x in getattr(g, "geoms", []) for q in lines(x)]


def merged(g):
    return lines(shapely.line_merge(g)) if g.geom_type == "MultiLineString" else lines(g)


def city_walls():
    out = []
    for r in load_osm("cultural_places"):
        if r["g"].geom_type == "Point" or not PLAY.buffer(30).contains(r["g"].centroid):
            continue
        nm = r["name"] or ""
        kind = ("bastion" if "แจ่ง" in nm else "thaphae" if r["historic"] == "citywalls" else "gate" if "ประตู" in nm else
                "gate" if r["historic"] == "yes" and not nm and abs(r["g"].centroid.y + 783) < 12 else None)
        if kind:
            for p in polygons(fix(r["g"])):
                out.append(dict(k=kind, name=nm, g=shapely.simplify(p, 0.12)))
    return out


def wat_walls(wats, S, blds, rows, viharn_at):
    """กำแพงรอบวัด เว้นช่องตรงที่ถนน/ทางเดินตัดผ่าน แล้วตั้งซุ้มประตูที่ช่องนั้น"""
    st = [(k, p) for t in S.values() for k, v in t.items() for p in v if k != "water"]
    tr, bt, rt = shapely.STRtree([p for _, p in st]), shapely.STRtree([b["g"] for b in blds]), shapely.STRtree([r["g"] for r in rows])
    walls, gates = [], []
    for wi, w in enumerate(wats):
        near = [st[j] for j in tr.query(w["g"].buffer(8))]
        outer = shapely.union_all([p for k, p in near if k in ("major", "walk", "plaza")])
        body = big(w["g"].difference(outer.buffer(0.3)).buffer(-0.35, join_style="mitre"))
        ring = shapely.LineString(shapely.simplify(body, 0.4).exterior.coords)
        solid = shapely.union_all([blds[j]["g"] for j in bt.query(w["g"].buffer(4))])
        cross, along, cuts = [], [], []
        for j in rt.query(ring.buffer(4)):
            r = rows[j]
            if r["main"]:
                continue
            by = r["g"].intersection(ring.buffer(r["w"] / 2 + 0.8))
            if by.length > max(9, 2.2 * r["w"]):        # ซอยที่วิ่งเลียบกำแพงวัด ไม่ใช่ทางเข้า: ขยับกำแพงเข้าด้านใน
                along.append(by.buffer(r["w"] / 2 + 0.4))
                continue
            for q in lines(ring.intersection(r["g"].buffer(0.1))) or []:
                c = q.interpolate(0.5, normalized=True)
                if w["g"].buffer(-2.5).intersection(r["g"]).length > 3:
                    cross.append((c, max(3.0, r["w"] + 0.8) if not r["foot"] else 2.6, r["foot"]))
                    cuts.append(r["g"].buffer(r["w"] / 2 + 0.2))
        spots = []
        for c, wd, foot in sorted(cross, key=lambda t: -t[1]):
            if all(c.distance(o[0]) > (wd + o[1]) / 2 + 2 for o in spots):
                spots.append((c, wd, foot))
        if not spots:                                   # ไม่มีทางเข้าในแผนที่: เปิดช่องด้านที่ใกล้หน้าวิหารและติดถนนที่สุด
            goal = viharn_at.get(wi, w["g"].centroid)
            pts = [ring.interpolate(t) for t in np.arange(0, ring.length, 2.0)]
            allst = shapely.union_all([p for _, p in near])
            deep = body.buffer(-3.5)
            pts = [q for q in pts if q.distance(allst) < 5 and q.distance(solid) > 2 and shapely.ops.nearest_points(deep, q)[0].distance(solid) > 1.5] or pts
            q = min(pts, key=lambda q: q.distance(goal) + 2 * q.distance(allst))
            spots = [(q, 4.0, False)]
        hole = shapely.union_all([c.buffer(wd / 2) for c, wd, _ in spots])
        ring2 = ring
        if along:
            b2 = big(body.difference(shapely.union_all(along)).buffer(-0.8, join_style="mitre").buffer(0.8, join_style="mitre"))
            if b2 is not None and b2.area > 0.7 * body.area:
                ring2 = shapely.LineString(shapely.simplify(b2, 0.4).exterior.coords)
        for q in merged(ring2.difference(shapely.union_all([hole, solid.buffer(0.25), *[q.buffer(0.15) for q in cuts]]))):
            if q.length > 1.4:
                walls.append(dict(w=wi, g=shapely.simplify(q, 0.15)))
        for c, wd, foot in spots:
            t = ring.project(c)
            a, b = ring.interpolate(max(0, t - 1)), ring.interpolate(min(ring.length, t + 1))
            gates.append(dict(w=wi, x=c.x, y=c.y, ang=float(np.arctan2(b.y - a.y, b.x - a.x)), wd=wd, foot=foot))
    say("กำแพงวัด", len(walls), "ช่วง ประตูวัด", len(gates))
    return walls, gates


def house_fences(blds, S, G, RB, RS, wats):
    """รั้วบ้านริมซอย: ตรงที่บ้านถอยจากขอบทาง 1.6-15 ม. และเว้นช่องประตูรั้ว"""
    parts = [p for t in S.values() for k, v in t.items() if k != "water" for p in v]
    street = shapely.union_all(shapely.buffer(parts, 0.28, quad_segs=1, join_style="mitre"))
    shapely.prepare(HULL)
    wat = G.burn([(w["g"].buffer(1.5), 1) for w in wats])
    outl = []
    for p in polygons(street):
        for r in [p.exterior, *p.interiors]:
            r = shapely.simplify(shapely.LineString(r.coords), 0.12)
            if r.length < 6:
                continue
            n = max(2, int(r.length))
            s = (np.arange(n) + 0.5) * r.length / n
            q = shapely.get_coordinates(shapely.line_interpolate_point(r, s))
            u = shapely.get_coordinates(shapely.line_interpolate_point(r, np.minimum(s + 0.3, r.length))) - shapely.get_coordinates(shapely.line_interpolate_point(r, np.maximum(s - 0.3, 0)))
            u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]
            nn = np.column_stack([u[:, 1], -u[:, 0]])
            inner = G.at(RS, *(q + nn * 0.9).T) > 0                                  # หันออกจากถนนเสมอ
            nn[inner] *= -1
            first, dist = np.zeros(n, int), np.full(n, 99.0)
            blocked = G.at(RS, *(q + nn * 0.9).T) > 0
            for o in np.arange(0.2, 15, 0.5):
                w = q + nn * o
                k, z = G.at(RB, *w.T), G.at(RS, *w.T)
                new = (first == 0) & ~blocked & (k > 0)
                first[new], dist[new] = k[new], o
                blocked |= (z > 0) & (o > 0.8)
            ok = (first > 0) & (dist > 1.6) & (G.at(wat, *q.T) == 0) & shapely.contains_xy(HULL, *q.T)
            i = 0
            while i < n:
                j = i
                while j < n and ok[j] and first[j] == first[i]:
                    j += 1
                if j - i >= 3:
                    outl.append((first[i] - 1, q[i:j], dist[i:j]))
                i = max(j, i + 1)
    out, gates = [], 0
    for b, q, d in outl:
        k = blds[b]["id"]
        st = blds[b]["st"]
        if blds[b].get("shops") or st in (SHOP, OPEN, HALL) or blds[b].get("role") or not blds[b]["inside"]:
            continue
        r = rnd(k, 31)
        if r < (0.22 if st == HOTEL else 0.12):
            continue
        r = rnd(k, 32)
        style = (0 if r < 0.42 else 1 if r < 0.66 else 2 if r < 0.74 else 3 if r < 0.90 else 4) if st != WOOD else (3 if r < 0.35 else 4 if r < 0.75 else 0)
        n, half = len(q), 2
        g = int(np.clip(np.argmin(d + 0.15 * abs(np.arange(n) - n / 2)), min(half, n // 2), max(n - half - 1, n // 2)))
        a, z = max(0, g - half + 1), min(n - 1, g + half)
        for part in (q[:a + 1], q[z:]):
            if len(part) >= 2:
                out.append(dict(b=int(b), s=style, g=shapely.simplify(shapely.LineString(part), 0.1)))
        if z > a and rnd(k, 33) < 0.8:
            gates += 1
            out.append(dict(b=int(b), s=8 + int(rnd(k, 34) * 3), g=shapely.LineString([q[a], q[z]])))
    say("รั้วบ้าน", len(out), "ช่วง ประตูรั้ว", gates, "ยาวรวม %.1f กม." % (sum(o["g"].length for o in out) / 1000))
    return out, street



# ------------------------------------------------------------------ เครือข่ายเส้นทางของรถและคนเดิน
def network(rows, G, RB, RS):
    """แตกถนนที่ทุกจุดเชื่อม -> จุดต่อและเส้นเชื่อม พร้อมระยะเยื้องที่คนเดินได้สองข้างทาง"""
    from collections import Counter
    key = lambda c: (round(c[0], 2), round(c[1], 2))
    near = HULL.buffer(45)
    use = [r for r in rows if r["g"].intersects(near)]
    cnt = Counter()
    for r in use:
        c = [key(q) for q in r["g"].coords]
        cnt.update(set(c))
        cnt.update((c[0], c[-1]))
    nodes, ids, edges = [], {}, []

    def node(k):
        if k not in ids:
            ids[k] = len(nodes)
            nodes.append(k)
        return ids[k]

    for ri, r in enumerate(use):
        c = [key(q) for q in r["g"].coords]
        i = 0
        for j in range(1, len(c)):
            if cnt[c[j]] > 1 or j == len(c) - 1:
                pts = [c[i]] + [q for a, q in zip(c[i:j], c[i + 1:j + 1]) if q != a]
                i = j
                if len(pts) < 2:
                    continue
                line = shapely.LineString(pts)
                if not near.intersects(line):
                    continue
                n = max(2, int(line.length / 1.5))
                s_ = (np.arange(n) + 0.5) * line.length / n
                q = shapely.get_coordinates(shapely.line_interpolate_point(line, s_))
                u = shapely.get_coordinates(shapely.line_interpolate_point(line, np.minimum(s_ + .4, line.length))) - shapely.get_coordinates(shapely.line_interpolate_point(line, np.maximum(s_ - .4, 0)))
                u /= np.maximum(np.hypot(*u.T), 1e-6)[:, None]
                side = []
                inside = shapely.contains_xy(PLAY, *q.T)
                for sg in (1, -1):                              # ซ้าย, ขวา ของทิศเส้น
                    nn = np.column_stack([-u[:, 1], u[:, 0]]) * sg
                    if r["foot"] or r["h"] == "pedestrian":
                        off = min(0.45, r["w"] / 4)
                        ok = np.ones(n, bool)
                    elif r["main"]:
                        off = r["w"] / 2 + 0.95
                        z = G.at(RS, *(q + nn * off).T)
                        ok = np.isin(z, (2, 3, 4, 5)) | (s_ < 6) | (s_ > line.length - 6)
                    else:
                        off = max(0.3, r["w"] / 2 - 0.55)
                        ok = np.ones(n, bool)
                    ok &= (G.at(RB, *(q + nn * off).T) == 0) & inside
                    side.append(round(off * 10) if ok.mean() > 0.93 else 0)
                veh = (r["major"] or (r["h"] in ("residential", "unclassified") and r["w"] >= 3.9)) and not r["foot"]
                one = {"yes": 1, "-1": -1}.get(r["one"], 0)
                edges.append(dict(a=node(pts[0]), b=node(pts[-1]), pts=pts, w=r["w"], main=r["main"], major=r["major"], veh=bool(veh), one=one, foot=r["foot"] or r["h"] == "pedestrian", l=side[0], r=side[1], name=r["name"]))
    say("เครือข่าย", len(nodes), "จุด", len(edges), "เส้น, รถวิ่งได้ %.1f กม." % (sum(shapely.LineString(e["pts"]).length for e in edges if e["veh"]) / 1000),
        "คนเดินได้ %.1f กม." % (sum(shapely.LineString(e["pts"]).length for e in edges if e["l"] or e["r"]) / 1000))
    return nodes, edges


# ------------------------------------------------------------------ เสาไฟ ป้ายซอย รถจอด ต้นไม้
class Spots:
    """กันของวางซ้อนกัน"""

    def __init__(self):
        self.c = {}

    def free(self, x, y, r):
        i, j = int(x // 4), int(y // 4)
        k = int(np.ceil((r + 3) / 4))
        return all((x - a) ** 2 + (y - b) ** 2 > (r + q) ** 2 for u in range(i - k, i + k + 1) for v in range(j - k, j + k + 1) for a, b, q in self.c.get((u, v), ()))

    def add(self, x, y, r):
        self.c.setdefault((int(x // 4), int(y // 4)), []).append((x, y, r))


def street_props(rows, blds, nodes, edges, G, RB, RS, fences, wg, signs):
    sp = Spots()
    clear = lambda x, y, r: all(G.at(RB, x + a * r, y + b * r) == 0 for a, b in ((0, 0), (1, 0), (-1, 0), (0, 1), (0, -1)))
    deg = np.zeros(len(nodes), int)
    for e in edges:
        if not e["foot"]:
            deg[e["a"]] += 1
            deg[e["b"]] += 1
    joint = shapely.STRtree([shapely.Point(nodes[i]) for i in np.nonzero(deg >= 3)[0]])
    far = lambda x, y, r: len(joint.query(shapely.Point(x, y), predicate="dwithin", distance=r)) == 0
    gate = shapely.STRtree([shapely.Point(g["x"], g["y"]) for g in wg] + [f["g"].centroid for f in fences if f["s"] >= 8])
    open_ = lambda x, y, r: len(gate.query(shapely.Point(x, y), predicate="dwithin", distance=r)) == 0
    door = shapely.Point(787, -75.8).buffer(9)
    poles, wires, cars, bikes, plates = [], [], [], [], []
    for r in sorted(rows, key=lambda r: (not r["major"], not r["main"], r["id"])):
        if r["foot"] or r["h"] in ("service", "pedestrian", "track") or not HULL.intersects(r["g"]):
            continue
        L = r["g"].length
        deco = "ราชดำเนิน" in r["name"] and r["main"] or "ท่าแพ" in r["name"]
        last = None
        s0 = 9 + 12 * rnd(r["id"], 1)
        side = 1 if rnd(r["name"] or r["id"], 2) < 0.5 else -1
        for t in np.arange(s0, L - 4, 33.0):
            a, b = r["g"].interpolate(t - .5), r["g"].interpolate(t + .5)
            u = np.array([b.x - a.x, b.y - a.y])
            u /= max(np.hypot(*u), 1e-6)
            got = None
            for sg in (side, -side):
                for off in (r["w"] / 2 + 0.42, r["w"] / 2 + 0.75):
                    x, y = np.array([(a.x + b.x) / 2, (a.y + b.y) / 2]) + np.array([-u[1], u[0]]) * sg * off
                    if not HULL.contains(shapely.Point(x, y)) or not clear(x, y, 0.45) or G.at(RS, x, y) in (1, 2, 7) or not sp.free(x, y, 9) or not far(x, y, 5) or not open_(x, y, 2.6) or door.contains(shapely.Point(x, y)):
                        continue
                    got = (x, y, float(np.arctan2(u[0] * sg, -u[1] * sg) + np.pi))            # แขนโคมหันเข้าถนน
                    break
                if got:
                    break
                if last is not None:
                    break
            if got is None:
                last = None
                continue
            sp.add(got[0], got[1], 0.4)
            poles.append((got[0], got[1], np.arctan2(-(-u[1]) * 0 - (got[1] - (a.y + b.y) / 2), -(got[0] - (a.x + b.x) / 2)), 1 if deco else 0))
            if last is not None and not deco:
                wires.append((last, len(poles) - 1))
            last = len(poles) - 1
    # รถจอดริมทาง
    for r in rows:
        if r["foot"] or not HULL.intersects(r["g"]) or r["w"] < 5 or r["h"] in ("service", "secondary_link") or "ท่าแพ" in r["name"]:
            continue
        dense = 0.20 if r["main"] else 0.07
        for sg in (1, -1):
            for t in np.arange(8 + 3 * rnd(r["id"], sg), r["g"].length - 6, 6.4):
                if rnd(r["id"], int(t * 10) * sg) > dense:
                    continue
                a, b = r["g"].interpolate(t - 2), r["g"].interpolate(t + 2)
                u = np.array([b.x - a.x, b.y - a.y])
                u /= max(np.hypot(*u), 1e-6)
                off = r["w"] / 2 - 1.05
                x, y = np.array([(a.x + b.x) / 2, (a.y + b.y) / 2]) + np.array([-u[1], u[0]]) * sg * off
                if not HULL.contains(shapely.Point(x, y)) or not far(x, y, 13) or not open_(x, y, 4.5) or not sp.free(x, y, 2.6) or door.contains(shapely.Point(x, y)):
                    continue
                if any(G.at(RB, x + u[0] * k - u[1] * m, y + u[1] * k + u[0] * m) for k in (-2.4, 0, 2.4) for m in (-1, 1)):
                    continue
                ang = np.arctan2(u[1], u[0]) + (np.pi if sg == -1 and r["one"] != "yes" else 0)      # ขับชิดซ้าย: ฝั่งขวาหันหัวสวนกัน
                sp.add(x, y, 2.2)
                cars.append((x, y, float(ang), int(rnd(r["id"], int(t) + 7 * sg) * 100)))
    # มอเตอร์ไซค์หน้าร้าน/หน้าบ้าน
    named = {}
    for q in signs:
        named.setdefault((q["b"], q["e"]), set()).add(q["bay"])
    for i, b in enumerate(blds):
        for k, e in enumerate(b.get("edge", ())):
            if e["code"] != 2 or e["rank"] < 2 or e["ln"] < 4 or not 1.9 <= e["dist"] <= 7 or b.get("role") or b["st"] in (OPEN, SHED):
                continue
            p_ = 0.42 if b["st"] in (SHOP, HOTEL, APART) else 0.10
            nb = int(e["ln"] // 4)
            for m in range(nb):
                if rnd(b["id"], 100 * k + m) > p_:
                    continue
                n = 1 + int(rnd(b["id"], 100 * k + m + 50) * 3.6)
                d = (e["p"][2:] - e["p"][:2]) / e["ln"]
                o = min(1.75, e["dist"] - 0.35)
                for h in range(n):
                    x, y = e["p"][:2] + d * ((m + 0.5) * e["ln"] / nb + (h - (n - 1) / 2) * 0.82) + e["n"] * o
                    if clear(x, y, 0.55) and G.at(RS, x, y) in (0, 3) and sp.free(x, y, 0.38) and open_(x, y, 1.8) and HULL.contains(shapely.Point(x, y)):
                        sp.add(x, y, 0.38)
                        bikes.append((x, y, float(np.arctan2(e["n"][1], e["n"][0]) + (rnd(b["id"], h + 9) - .5) * 0.3), int(rnd(b["id"], 7 * h + m) * 100)))
    # ป้ายชื่อซอย (ชื่อจริงจากแผนที่) ที่ปากซอย
    byname = {}
    for e in edges:
        if e["name"] and not e["foot"]:
            byname.setdefault(e["name"], []).append(e)
    at = {}
    for e in edges:
        if not e["foot"]:
            at.setdefault(e["a"], []).append(e)
            at.setdefault(e["b"], []).append(e)
    for nm, es in byname.items():
        done = []
        for e in es:
            for n, other in ((e["a"], e["b"]), (e["b"], e["a"])):
                peers = [q for q in at[n] if q["name"] != nm]
                if not peers or sum(q["name"] == nm for q in at[n]) != 1 or len(done) >= 3:
                    continue
                p0 = np.array(nodes[n])
                if any(np.hypot(*(p0 - q)) < 60 for q in done):
                    continue
                line = shapely.LineString(e["pts"] if n == e["a"] else e["pts"][::-1])
                if line.length < 12:
                    continue
                wide = max(q["w"] for q in peers)
                for t in (wide / 2 + 2.6, wide / 2 + 3.6, wide / 2 + 5, wide / 2 + 7):
                    a, b = line.interpolate(max(0, t - .5)), line.interpolate(t + .5)
                    u = np.array([b.x - a.x, b.y - a.y])
                    u /= max(np.hypot(*u), 1e-6)
                    ok = False
                    for sg in (1, -1):
                        x, y = np.array([a.x, a.y]) + np.array([-u[1], u[0]]) * sg * (e["w"] / 2 + 0.55)
                        if clear(x, y, 0.3) and G.at(RS, x, y) not in (1, 2, 7) and sp.free(x, y, 0.5) and HULL.contains(shapely.Point(x, y)) and open_(x, y, 1.6):
                            sp.add(x, y, 0.3)
                            plates.append((x, y, float(np.arctan2(u[1], u[0])), nm))
                            done.append(p0)
                            ok = True
                            break
                    if ok:
                        break
    say("เสา", len(poles), "ช่วงสาย", len(wires), "รถจอด", len(cars), "มอเตอร์ไซค์", len(bikes), "ป้ายซอย", len(plates))
    return poles, wires, cars, bikes, plates


def place_trees(G, RB, RS, wats, fences):
    d = np.load(C.BUILD / "trees.npz")
    x, y, h, r = (d[k].astype(float) for k in "xyhr")
    m = shapely.contains_xy(ZONE, x, y)
    x, y, h, r = x[m], y[m], h[m], r[m]
    bad = np.zeros(len(x), bool)
    for a, b in ((0, 0), (.6, 0), (-.6, 0), (0, .6), (0, -.6)):
        bad |= (G.at(RB, x + a, y + b) > 0) | np.isin(G.at(RS, x + a, y + b), (1, 2, 5, 7))
    bad |= shapely.union_all([shapely.Point(787, -75.8).buffer(14)]).contains(shapely.points(x, y))
    x, y, h, r = x[~bad], y[~bad], h[~bad], r[~bad]
    inside = shapely.contains_xy(HULL, x, y)
    wt = G.at(G.burn([(w["g"], 1) for w in wats]), x, y) > 0
    side = shapely.dwithin(shapely.points(x, y), MOAT, 16)
    sp = np.where(h > 9.5, 0, np.where(h > 4.6, 1, 2))
    u = np.array([rnd(f"{a:.1f},{b:.1f}", 1) for a, b in zip(x, y)])
    sp = np.where((h > 5.5) & (h < 14) & (u < 0.07) & ~side, 3, sp)
    sp = np.where(wt & (h < 6.5) & (u < 0.45), 4, sp)
    say("ต้นไม้", len(x), "ต้น ในคูเมือง", int(inside.sum()), "แยกชนิด", np.bincount(sp))
    return np.column_stack([x, y, h, r, sp]), inside


# ------------------------------------------------------------------ แผนที่เงา/แสง/ความเขียว 1 ม.ต่อพิกเซล
SUN_AZ, SUN_EL = 122.0, 43.0            # แดดสาย ส่องหน้าวิหาร (วัดล้านนาหันหน้าทิศตะวันออก) และดอยสุเทพ


def light_map(blds, trees, cw):
    from PIL import Image, ImageDraw
    x0, y0, x1, y1 = FRAME
    W, H = x1 - x0, y1 - y0
    tr = from_origin(x0, y1, 1, 1)
    top = rasterize([(b["g"], float(b["wall"] + (0.5 * b["tan"] * max(q[3] for q in b["rects"]) / 2 if b["rects"] else 0))) for b in sorted(blds, key=lambda b: b["wall"])]
                    + [(c["g"], 5.0) for c in cw], out_shape=(H, W), transform=tr, dtype="float32", all_touched=False)
    tall = []                                                       # เจดีย์: เงายอดแหลม ไล่ชั้นเล็กลงตามความสูงจริง
    for b in blds:
        if (b.get("role") or {}).get("k") == "chedi":
            c = b["g"].centroid
            tall += [(shapely.affinity.scale(b["g"], 1 - k / 9, 1 - k / 9, origin=c), b["role"]["h"] * (k + 1) / 9) for k in range(9)]
    if tall:
        top = np.maximum(top, rasterize(sorted(tall, key=lambda q: q[1]), out_shape=(H, W), transform=tr, dtype="float32"))
    im = Image.new("F", (W, H), 0)
    dr = ImageDraw.Draw(im)
    for x, y, h, r, _ in trees[np.argsort(trees[:, 2])]:
        k = 0.78 * r
        dr.ellipse([x - x0 - k, y1 - y - k, x - x0 + k, y1 - y + k], fill=float(h * 0.86))
    can = np.asarray(im)
    full = np.maximum(top, can)
    az, el = np.radians(SUN_AZ), np.radians(SUN_EL)
    sx, sy = np.sin(az), np.cos(az)                                 # ทิศไปหาดวงอาทิตย์
    sh = np.zeros((H, W), "f4")
    for t in np.arange(1.0, 46, 1.0):
        q = ndi.shift(full, (sy * t, -sx * t), order=1, mode="constant") - t * np.tan(el)
        np.maximum(sh, q, out=sh)
    half = full[::2, ::2]
    sv = np.zeros(half.shape, "f4")
    for k in range(12):
        a = 2 * np.pi * k / 12
        mx = np.zeros(half.shape, "f4")
        for t in (1.5, 3, 5, 8, 13, 21, 34):
            q = ndi.shift(half, (-np.sin(a) * t / 2, np.cos(a) * t / 2), order=1, mode="nearest") / t
            np.maximum(mx, q, out=mx)
        sv += 1 / (1 + mx ** 2)                                     # cos² ของมุมขอบฟ้า
    sv = ndi.zoom(ndi.gaussian_filter(sv / 12, 0.7), 2, order=1)[:H, :W]
    nd = np.load(C.BUILD / "ndvi_zone.npy")                         # 2 ม. กรอบ C.ZONE
    zx0, _, _, zy1 = C.ZONE
    nd = nd[(zy1 - y1) // 2:(zy1 - y1) // 2 + H // 2, (x0 - zx0) // 2:(x0 - zx0) // 2 + W // 2]
    gr = np.clip((ndi.zoom(nd, 2, order=1)[:H, :W] - 0.16) / 0.42, 0, 1)
    u8 = lambda v: np.clip(v, 0, 255).round().astype("u1")
    Image.fromarray(u8(sh * 5)).save(TEX / "shade.jpg", quality=82)                         # ความสูงของเงาที่จุดนั้น (หน่วย 0.2 ม.)
    a = u8(np.stack([sv * 255, gr * 255, sv * 0], -1))[::2, ::2]
    Image.fromarray(a).save(TEX / "sky.jpg", quality=86, subsampling=0)                     # R = เห็นท้องฟ้ากี่ส่วน, G = ความเขียวจากดาวเทียม
    say("แผนที่แสง", [(f, (TEX / f).stat().st_size // 1000) for f in ("shade.jpg", "sky.jpg")], "KB")


# ------------------------------------------------------------------ เขียนไฟล์ให้เกมอ่าน (พิกัดเป็นเซนติเมตร เก็บเป็นระยะต่างจากจุดก่อนหน้า)
def delta(c, ox=0.0, oy=0.0):
    q = np.round((np.asarray(c)[:, :2] - [ox, oy]) * 100).astype(int)
    return np.vstack([q[:1], np.diff(q, axis=0)]).ravel().tolist()


def rings(p, ox=0.0, oy=0.0):
    out = []
    for k, r in enumerate([p.exterior, *p.interiors]):
        c = np.asarray(r.coords)[:, :2]                     # ต้องเริ่มจุดเดียวกับ ring_edges เพื่อให้ลำดับขอบผนังตรงกัน
        if shapely.is_ccw(r) != (k == 0):
            c = c[::-1]
        out.append(delta(c[:-1], ox, oy))
    return out


def dump(name, rows):
    """อาร์เรย์เดียว บรรทัดละ 1 รายการ"""
    t = "[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in rows) + "\n]\n"
    (OUT / name).write_text(t, encoding="utf-8")
    say("  ", name, len(rows), "รายการ %.0f KB" % (len(t.encode()) / 1000))


def export(D):
    blds, S = D["blds"], D["S"]
    x0, y0 = FRAME[:2]
    gr = []
    for (i, j), t in S.items():
        if t:
            ox, oy = x0 + i * TILE, y0 + j * TILE
            if "water" in t:                                # ช่องที่มีน้ำ: พื้นดินต้องเว้นรูตรงน้ำ (ช่องอื่นเกมใช้สี่เหลี่ยมเต็มช่อง)
                t = dict(t, land=polygons(shapely.box(ox, oy, ox + TILE, oy + TILE).difference(shapely.union_all(t["water"]))))
            gr.append(dict(i=i, j=j, **{k: [rings(p, ox, oy) for p in ps] for k, ps in t.items()}))
    dump("ground.json", gr)
    rec, tem = [], []
    for i, b in enumerate(blds):
        seed = int(rnd(b["id"], 77) * 1000)
        if b.get("role"):
            r = b["role"]
            e = np.asarray(shapely.oriented_envelope(b["g"]).exterior.coords)
            u, v = e[1] - e[0], e[2] - e[1]
            if np.hypot(*v) > np.hypot(*u):
                u, v = v, u
            want = dict(E=(1, 0), W=(-1, 0), N=(0, 1), S=(0, -1))[r.get("e", "E")]
            ang = np.arctan2(u[1], u[0])
            if np.cos(ang) * want[0] + np.sin(ang) * want[1] < 0:           # แกนยาวชี้ไปทางประตูหน้าเสมอ
                ang += np.pi
            c = b["g"].centroid if r["k"] == "chedi" else shapely.oriented_envelope(b["g"]).centroid
            tem.append(dict(k=r["k"], t=r["t"], x=round(c.x, 2), y=round(c.y, 2), l=round(float(np.hypot(*u)), 2), w=round(float(np.hypot(*v)), 2),
                            a=round(float(ang), 4), h=r.get("h", 0), wat=b["wat"], id=b["id"]))
            rec.append(0)
            continue
        near = b["inside"]
        row = [b["st"] if near else FAR, b["roof"], b["roofc"], b["fl"], int(b["wall"] * 100), int(b["tan"] * 100), seed, rings(b["g"])]
        if near:
            row.append([e["code"] + 4 * int(e["hid"] * 10) if e["hid"] > 0.5 else e["code"] for e in b["edge"]])
        elif b["roof"]:
            row.append(0)
        if b["roof"]:
            row.append([[int(q[0] * 100), int(q[1] * 100), int(q[2] * 100), int(q[3] * 100), int(q[4] * 1000)] for q in b["rects"]])
        rec.append(row)
    for q in ROLE["จุด"]:
        w = next((k for k, w in enumerate(D["wats"]) if w["g"].contains(shapely.Point(q["x"], q["y"]))), -1)
        if not any(b["g"].contains(shapely.Point(q["x"], q["y"])) for b in blds if abs(b["g"].centroid.x - q["x"]) < 20):
            tem.append(dict(k="chedi", t=q["t"], x=q["x"], y=q["y"], l=q["s"], w=q["s"], a=0, h=q["h"], wat=w, id=""))
    dump("buildings.json", rec)
    dump("temples.json", tem)
    T = D["trees"]
    keep = D["tin"] | ((T[:, 2] > 6) & np.array([rnd(f"{a:.0f}{b:.0f}", 5) < 0.45 for a, b in T[:, :2]]))
    dump("trees.json", [[int(round(v * 10)) for v in t[:4]] + [int(t[4])] for t in T[keep]])
    f1 = lambda v: round(float(v), 2)
    P = [["pole", f1(a), f1(b), f1(c), d] for a, b, c, d in D["poles"]] + [["wire", a, b] for a, b in D["wires"]]
    P += [["car", f1(a), f1(b), f1(c), d] for a, b, c, d in D["cars"]] + [["bike", f1(a), f1(b), f1(c), d] for a, b, c, d in D["bikes"]]
    P += [["plate", f1(a), f1(b), f1(c), n] for a, b, c, n in D["plates"]]
    P += [["fence", f["s"], delta(f["g"].coords), f["b"]] for f in D["fences"]] + [["wall", f["w"], delta(f["g"].coords)] for f in D["ww"]]
    P += [["gate", g["w"], f1(g["x"]), f1(g["y"]), f1(g["ang"]), f1(g["wd"]), int(g["foot"])] for g in D["wg"]]
    P += [["city", c["k"], rings(c["g"])] for c in D["cw"]]
    dump("props.json", P)
    dump("signs.json", [[q["name"], q["b"], q["e"], q["bay"], q["cat"]] for q in D["signs"]])
    N = [["n", *(int(round(v * 10)) for v in q)] for q in D["nodes"]]
    street = sorted({e["name"] for e in D["edges"] if e["name"]})             # ชื่อถนน/ซอย: อ้างด้วยลำดับในรายการนี้
    N += [["s", n] for n in street]
    street = {n: k for k, n in enumerate(street)}
    N += [["e", e["a"], e["b"], round(e["w"] * 10), int(e["veh"]) + 2 * int(e["main"]) + 4 * int(e["foot"]) + 8 * int(e["major"]), e["one"], e["l"], e["r"],
           [int(round(v * 10)) for q in e["pts"][1:-1] for v in q], street.get(e["name"], -1)] for e in D["edges"]]
    dump("net.json", N)
    dump("wats.json", [dict(id=w["id"], name=w["name"], en=w["en"], ring=delta(np.asarray(shapely.simplify(w["g"], 0.3).exterior.coords)[:-1])) for w in D["wats"]])
    dump("area.json", [dict(hull=delta(np.asarray(shapely.simplify(HULL, 0.5).exterior.coords)[:-1]), play=delta(np.asarray(shapely.simplify(PLAY, 0.3).exterior.coords)[:-1]))])


# ------------------------------------------------------------------ ตรวจว่าเดินถึงทุกที่
def reach(D, start=(800, -76)):
    G = Grid()
    wall = [(b["g"], 1) for b in D["blds"] if b["st"] != OPEN or b.get("role")] + [(c["g"], 1) for c in D["cw"]]
    wall += [(f["g"].buffer(0.12), 1) for f in D["fences"]] + [(f["g"].buffer(0.2), 1) for f in D["ww"]] + [(p, 1) for t in D["S"].values() for p in t.get("water", [])]
    solid = G.burn(wall, touch=True) > 0
    solid = ndi.binary_dilation(solid) | ~(G.burn([(PLAY, 1)]) > 0)
    lab, _ = ndi.label(~solid)
    k = G.at(lab, *start)
    ok = lab == k
    say("เดินถึงได้ %.0f%% ของที่ว่างทั้งหมด" % (100 * ok.sum() / (lab > 0).sum()))
    street = G.burn([(p, 1) for t in D["S"].values() for q in ("major", "asph", "conc", "pave", "walk", "plaza", "foot") for p in t.get(q, [])]) > 0
    street &= ~solid
    say("เดินถึงถนน/ซอย/ทางเดินในคูเมือง %.1f%%" % (100 * (street & ok).sum() / street.sum()))
    bad = []
    for wi, w in enumerate(D["wats"]):
        m = G.burn([(w["g"].buffer(-3), 1)]) > 0
        free = m & ~solid
        share = (free & ok).sum() / max(1, free.sum())
        if share < 0.6:
            bad.append((w["name"], round(share, 2)))
    say("วัดที่เดินเข้าไม่ถึงส่วนใหญ่", bad)
    return ok, G


def stage2(blds, rows, S, wats, pois):
    for q in ROLE["จุด"]:                               # เจดีย์ที่แผนที่ให้มาเป็นจุด: ใช้ผังอาคารเล็ก ๆ ที่ทับจุดนั้นเป็นฐาน
        for b in blds:
            if b["wat"] >= 0 and not b.get("role") and b["g"].area < 200 and b["g"].contains(shapely.Point(q["x"], q["y"])):
                b["role"] = dict(k="chedi", t=q["t"], h=q["h"])
    G = Grid()
    RB, RS = rasters(G, blds, S)
    face_edges(blds, G, RB, RS)
    signs = put_signs(blds, pois)
    cw = city_walls()
    at = {}
    for b in blds:
        if (b.get("role") or {}).get("k") == "viharn" and b["wat"] >= 0:
            at.setdefault(b["wat"], b["g"].centroid)
    ww, wg = wat_walls(wats, S, blds, rows, at)
    fences, street = house_fences(blds, S, G, RB, RS, wats)
    nodes, edges = network(rows, G, RB, RS)
    props = street_props(rows, blds, nodes, edges, G, RB, RS, fences, wg, signs)
    trees, tin = place_trees(G, RB, RS, wats, fences)
    light_map(blds, trees, cw)
    return dict(blds=blds, rows=rows, S=S, wats=wats, pois=pois, signs=signs, cw=cw, ww=ww, wg=wg, fences=fences, nodes=nodes, edges=edges,
                poles=props[0], wires=props[1], cars=props[2], bikes=props[3], plates=props[4], trees=trees, tin=tin)


if __name__ == "__main__":
    import pickle
    OUT.mkdir(parents=True, exist_ok=True)
    TEX.mkdir(parents=True, exist_ok=True)
    keep = C.BUILD / "g1.pkl"
    if "--again" in sys.argv and keep.exists():         # ใช้ผลช่วงแรกที่คำนวณไว้แล้ว (ตอนปรับแต่งช่วงหลัง)
        first = pickle.load(open(keep, "rb"))
    else:
        first = stage1()
        pickle.dump(first, open(keep, "wb"))
    st = stage2(*first)
    pickle.dump(st, open(C.BUILD / "g2.pkl", "wb"))
    reach(st)
    export(st)
    say("เสร็จ")
