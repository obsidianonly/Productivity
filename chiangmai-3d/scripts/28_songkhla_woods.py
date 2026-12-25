"""เติมไม้ชั้นรองบนเขาตังกวน เขาน้อย และเขาอื่นในกรอบเมือง

แผนที่เรือนยอดเห็นเฉพาะยอดไม้ที่โผล่พ้นพุ่ม ป่าบนเขาจึงโปร่งกว่าจริง ที่นี่เติมไม้กลางกับไม้พุ่มเฉพาะจุดที่ภาพดาวเทียม
บอกว่าเขียว ห่างจากทางเดิน ถนน และอาคาร แถวที่เติมต่อท้าย trees.json และจดจำนวนเดิมไว้ใน keys.json (woods) จึงรันซ้ำได้
"""
import json
import numpy as np
import shapely
import config as C

assert C.CITY == "songkhla", "ต้องตั้ง CM3D_CITY=songkhla"

OUT = C.HERE / "muay" / "sk" / "data"
rows, keys = json.loads((OUT / "trees.json").read_text()), json.loads((OUT / "keys.json").read_text())
rows = rows[:keys.get("woods", len(rows))]
keys["woods"] = len(rows)
Z = np.load(C.BUILD / "height.npz")
z, (gx, gy, st, nx, ny) = Z["z"], [int(v) for v in Z["at"]]
ndvi = np.load(C.BUILD / "ndvi_zone.npy")
zx0, zy0, zx1, zy1 = C.ZONE


def ring(d, ox=0, oy=0):
    return np.cumsum(np.array(d, float).reshape(-1, 2), 0) / 100 + (ox, oy)


# ลานกว้างที่แผนที่จดเป็นสนามกีฬาแต่ใหญ่เกินสนามจริง (เกิน 1,300 ตร.ม.): เป็นลานปูน ไม่ทาสีสนาม
ground = json.loads((OUT / "ground.json").read_text())
court = [(g, p, shapely.make_valid(shapely.Polygon(ring(p[0], -896 + g["i"] * 128, -896 + g["j"] * 128)))) for g in ground for p in g.get("court") or []]
whole = shapely.union_all([c[2].buffer(.05) for c in court])
big = [u for u in getattr(whole, "geoms", [whole]) if u.area > 1300]
for g, p, s in court:
    if any(u.contains(s.representative_point()) for u in big):
        g["court"].remove(p)
        g.setdefault("conc", []).append(p)
(OUT / "ground.json").write_text(json.dumps(ground, ensure_ascii=False, separators=(",", ":")))
hard = []
for g in ground:
    ox, oy = -896 + g["i"] * 128, -896 + g["j"] * 128
    for k in ("major", "asph", "conc", "walk", "plaza", "foot", "court", "pitch", "track", "dirt", "sand", "water"):
        hard += [shapely.make_valid(shapely.Polygon(ring(p[0], ox, oy))) for p in g.get(k) or [] if len(p[0]) > 5]
for b in json.loads((OUT / "buildings.json").read_text()):
    if b and b[7]:
        hard.append(shapely.make_valid(shapely.Polygon(ring(b[7][0]))))
tree = shapely.STRtree(hard)
rng = np.random.default_rng(90)
x0, y0, x1, y1 = C.FRAME
X, Y = np.meshgrid(np.arange(x0 + 2, x1, 4.4), np.arange(y0 + 2, y1, 4.4))
P = np.c_[X.ravel(), Y.ravel()] + rng.uniform(-1.9, 1.9, (X.size, 2))
hi = z[np.clip(((P[:, 1] - gy) / st).astype(int), 0, z.shape[0] - 1), np.clip(((P[:, 0] - gx) / st).astype(int), 0, z.shape[1] - 1)]
hi = hi / 50 if np.issubdtype(z.dtype, np.integer) else hi
px = (zx1 - zx0) / ndvi.shape[1]
g = ndvi[np.clip(((zy1 - P[:, 1]) / px).astype(int), 0, ndvi.shape[0] - 1), np.clip(((P[:, 0] - zx0) / px).astype(int), 0, ndvi.shape[1] - 1)]
P, hi, g = [a[(hi > 5) & (g > .17)] for a in (P, hi, g)]
print("จุดเขียวบนเขา", len(P), "NDVI กลาง", round(float(np.median(g)), 2), "สูงสุด", round(float(hi.max()), 1))
at = shapely.points(P)
d = np.full(len(P), 99.)
a, b = tree.query(at, predicate="dwithin", distance=3.2)
np.minimum.at(d, a, shapely.distance(at[a], np.array(hard, object)[b]))
old = shapely.STRtree(shapely.points(np.array([[r[0] / 10, r[1] / 10] for r in rows])))
R = np.array([r[3] / 10 for r in rows])
i, j = old.query(at, predicate="dwithin", distance=9)
near = np.zeros(len(P), bool)
T = np.array([[r[0] / 10, r[1] / 10] for r in rows])
near[i[np.hypot(*(P[i] - T[j]).T) < np.maximum(1.6, R[j] * .55)]] = True
u = rng.random((len(P), 3))
ok = ~near & (d > 1.7) & (u[:, 0] < .72)
new = []
for (x, y), (_, v, w), k in zip(P[ok], u[ok], d[ok]):
    big = v < .52 and k > 3
    h, r, kind = (5.2 + 4.2 * w, 2.3 + 1.3 * w, 1) if big else (1.5 + 2.0 * w, 1.2 + .9 * w, 2)
    new.append([round(x * 10), round(y * 10), round(h * 10), round(r * 10), kind])
(OUT / "trees.json").write_text(json.dumps(rows + new, separators=(",", ":")))
(OUT / "keys.json").write_text(json.dumps(keys, ensure_ascii=False, separators=(",", ":")))
print("ไม้เดิม", len(rows), "เติม", len(new), "ต้น")
