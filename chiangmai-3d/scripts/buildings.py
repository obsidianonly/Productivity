"""สร้างอาคาร วัด เจดีย์ และกำแพงเมือง จากผังอาคารใน OpenStreetMap

ตำแหน่ง/รูปผัง  : OSM ทั้งหมด
ความสูง          : จำนวนชั้นที่ OSM ระบุ -> ถ้าไม่มีใช้ Google Open Buildings 2.5D -> ถ้าไม่มีอีกจึงประมาณ
ทรงหลังคา/สี     : ประมาณจากขนาดผังและสีในภาพดาวเทียม (OSM แทบไม่มีข้อมูลส่วนนี้)
"""
import json
import zlib

import numpy as np
import rasterio
import shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin

import config as C
from geo import MeshBuf, load_osm, polygons, triangulate

WALL, ROOF, FLAT, PLAIN = 0, 1, 2, 3          # ช่องวัสดุใน Blender
ZONE = shapely.box(*C.ZONE)

ROOFS = {   # สีหลังคา (ค่าสะท้อนแสงเชิงเส้น), น้ำหนักตั้งต้น, เป็นกระเบื้องหรือไม่
    "ดินเผาใหม่":  ((0.360, 0.150, 0.080), 0.80, True),
    "ดินเผาเก่า":  ((0.285, 0.155, 0.098), 1.30, True),
    "น้ำตาล":      ((0.190, 0.112, 0.076), 1.10, True),
    "ปูนเก่า":     ((0.255, 0.226, 0.190), 1.20, False),
    "เทาอ่อน":     ((0.420, 0.398, 0.360), 0.80, False),
    "ขาว":         ((0.620, 0.605, 0.570), 0.40, False),
    "เทาเข้ม":     ((0.130, 0.124, 0.118), 0.55, False),
    "เขียว":       ((0.085, 0.160, 0.105), 0.16, True),
    "น้ำเงิน":     ((0.090, 0.165, 0.290), 0.25, False),
}
WALLS = [((0.64, 0.62, 0.57), 30), ((0.60, 0.53, 0.41), 20), ((0.46, 0.45, 0.42), 14), ((0.55, 0.42, 0.30), 9),
         ((0.52, 0.47, 0.40), 10), ((0.60, 0.50, 0.28), 5), ((0.20, 0.115, 0.065), 8), ((0.38, 0.45, 0.46), 4)]
TEMPLE_ROOFS = [(0.40, 0.150, 0.050), (0.27, 0.095, 0.050), (0.20, 0.100, 0.060), (0.33, 0.125, 0.060)]
BRICK = (0.215, 0.105, 0.066)


def split_tower(p, HR, rects):
    """อาคารใหญ่ที่มีฐานเตี้ย + ตัวตึกสูง: แยกจากแผนที่ความสูง คืน (สูงฐาน, [(ผังตึก, สูงตึก)]) หรือ None"""
    from rasterio.features import shapes
    from scipy import ndimage as ndi
    x0, y0, x1, y1 = C.ZONE
    r = shapely.oriented_envelope(p)
    c = np.asarray(r.exterior.coords)[:4]
    e = c[1] - c[0]
    a = np.arctan2(e[1], e[0]) if rects is None else rects[0][4]
    ca, sa = np.cos(a), np.sin(a)
    o = np.array(p.centroid.coords[0])
    q = shapely.transform(p, lambda t: (t - o) @ np.array([[ca, -sa], [sa, ca]]))
    bx = np.floor(q.bounds[0]), np.floor(q.bounds[1]), np.ceil(q.bounds[2]), np.ceil(q.bounds[3])
    gx, gy = np.meshgrid(np.arange(bx[0] + .5, bx[2]), np.arange(bx[1] + .5, bx[3]))
    ins = shapely.contains_xy(q, gx, gy)
    X, Y = o[0] + gx * ca - gy * sa, o[1] + gx * sa + gy * ca
    h = ndi.map_coordinates(HR, [y1 - Y - .5, X - x0 - .5], order=1, mode="nearest")
    v = h[ins]
    lo, hi = np.percentile(v, [25, 92])
    if hi - lo < max(7.0, 0.35 * hi):
        return None
    m = (h > (lo + hi) / 2) & ins
    m = ndi.binary_closing(ndi.binary_opening(m, np.ones((7, 7))), np.ones((9, 9))) & ins
    lab, k = ndi.label(m)
    out = []
    for i in range(1, k + 1):
        w = lab == i
        if w.sum() < 110:
            continue
        g = shapely.union_all([shapely.geometry.shape(s_) for s_, val in shapes(w.astype("u1"), mask=w) if val == 1])
        g = shapely.transform(g, lambda t: t + [bx[0], bx[1]])
        g = g.buffer(2.5, join_style="mitre").buffer(-5, join_style="mitre").buffer(2.5, join_style="mitre")
        g = shapely.simplify(g, 1.8).intersection(q.buffer(-0.3))
        for t in polygons(g):
            if t.area > 90:
                t = shapely.transform(shapely.Polygon(t.exterior), lambda z: z @ np.array([[ca, sa], [-sa, ca]]) + o)
                out.append((t, float(np.percentile(h[w], 75))))
    if not out:
        return None
    rest = v[~m[ins]]
    return (float(np.clip(np.median(rest), 4.0, 0.8 * hi)) if len(rest) > 30 else 6.0), out


def rnd(key, k=0):
    """เลขสุ่มคงที่ต่ออาคาร (สร้างใหม่กี่ครั้งก็ได้ผลเดิม)"""
    return (zlib.crc32(f"{key}/{k}".encode()) & 0xFFFFFFFF) / 4294967296.0


def pick(weighted, r):
    t = r * sum(w for _, w in weighted)
    for v, w in weighted:
        t -= w
        if t <= 0:
            return v
    return weighted[-1][0]


# ---------------------------------------------------------------- วัดค่าจากภาพถ่ายดาวเทียม/ราสเตอร์
def measure(polys):
    """คืนค่าต่ออาคาร: ความสูง (เปอร์เซ็นไทล์ 80), ความมั่นใจ, สีเฉลี่ย"""
    x0, y0, x1, y1 = C.ZONE
    w, h = x1 - x0, y1 - y0
    tr = from_origin(C.ORIGIN_E + x0, C.ORIGIN_N + y1, 1, 1)
    lab = rasterize([(shapely.transform(p, lambda c: c + [C.ORIGIN_E, C.ORIGIN_N]), i + 1) for i, p in enumerate(polys)],
                    out_shape=(h, w), transform=tr, dtype="int32")
    H, P = np.zeros((h, w), "f4"), np.zeros((h, w), "f4")
    from rasterio.warp import Resampling, reproject
    for k in C.HEIGHT_TILES:
        with rasterio.open(C.DATA / "gob" / f"h_{k}.tif") as s:
            for b, dst in ((1, H), (2, P)):
                t = np.full((h, w), -99, "f4")
                reproject(s.read(b), t, src_transform=s.transform, src_crs=s.crs, dst_transform=tr,
                          dst_crs=C.CRS_LOCAL, resampling=Resampling.bilinear, src_nodata=-99, dst_nodata=-99)
                dst[t > -50] = t[t > -50]
    n = len(polys) + 1
    flat = lab.ravel()
    order = np.argsort(flat, kind="stable")
    cnt = np.bincount(flat, minlength=n)
    ends = np.cumsum(cnt)
    Hs = H.ravel()[order]
    hgt = np.zeros(n)
    for i in range(1, n):
        if cnt[i]:
            hgt[i] = np.percentile(Hs[ends[i] - cnt[i]:ends[i]], 80)
    pres = np.bincount(flat, P.ravel(), n) / np.maximum(cnt, 1)
    from importlib import import_module
    band = import_module("02_prepare").s2_band
    red, nir = band("B04", C.ZONE, 1), band("B08", C.ZONE, 1)
    per = lambda a: np.bincount(flat, a.ravel(), n) / np.maximum(cnt, 1)
    col = np.stack([per(red), per(band("B03", C.ZONE, 1)), per(band("B02", C.ZONE, 1))], 1)
    ndvi = per((nir - red) / np.maximum(nir + red, 1e-3))
    return hgt[1:], pres[1:], col[1:], ndvi[1:], cnt[1:], H


def roof_colours(col, ndvi, area, ids):
    """จับคู่สีจากดาวเทียม (10 ม./พิกเซล) กับวัสดุหลังคาที่ใกล้ที่สุด"""
    veg = np.array([0.035, 0.056, 0.028])
    f = np.clip((ndvi - 0.10) / 0.62, 0, 0.6)[:, None]
    pure = np.clip((col - f * veg) / (1 - f), 0.02, 0.9)                 # หักสีต้นไม้ที่ปนในพิกเซลออก
    lum = pure.mean(1, keepdims=True)
    k = np.interp(area, [80, 300, 1200, 3000], [1.75, 1.5, 1.15, 1.0])[:, None]
    base = np.median(pure / lum, 0)
    c = lum * base * (pure / lum / base) ** k * np.interp(area, [80, 1500], [1.45, 1.15])[:, None]   # ชดเชยเงาข้างอาคาร
    names = list(ROOFS)
    pal = np.array([ROOFS[n][0] for n in names])
    pri = np.log([ROOFS[n][1] for n in names])
    feat = lambda a: np.stack([0.70 * np.log(a.mean(-1)), 1.8 * np.log(a[..., 0] / a[..., 1]), 1.4 * np.log(a[..., 2] / a[..., 1])], -1)
    d2 = ((feat(c)[:, None] - feat(pal)[None]) ** 2).sum(-1)
    p = np.exp(pri[None] - d2 / (2 * 0.30 ** 2))
    p = np.cumsum(p / p.sum(1, keepdims=True), 1)
    r = np.array([rnd(i, 1) for i in ids])
    out = [names[j] for j in (p < r[:, None]).sum(1).clip(0, len(names) - 1)]
    print("  สีหลังคา", {n: "%.1f%%" % (100 * out.count(n) / len(out)) for n in names})
    return out


# ---------------------------------------------------------------- แยกผังเป็นสี่เหลี่ยมเพื่อทำหลังคาจั่ว/ปั้นหยา
def rect_cover(p):
    """คืนรายการสี่เหลี่ยม (cx, cy, ยาว, กว้าง, มุม) ที่คลุมผัง หรือ None ถ้าผังไม่เป็นมุมฉาก"""
    c = np.asarray(p.exterior.coords)[:, :2]
    e = np.diff(c, axis=0)
    ln = np.hypot(*e.T)
    keep = ln > 0.3
    if keep.sum() < 3:
        return None
    a4 = np.angle(np.sum(ln[keep] * np.exp(4j * np.arctan2(e[keep, 1], e[keep, 0])))) / 4
    dev = np.abs((np.degrees(np.arctan2(e[keep, 1], e[keep, 0]) - a4) + 45) % 90 - 45)
    if (ln[keep] * (dev < 9)).sum() / ln[keep].sum() < 0.9:
        return None
    ca, sa = np.cos(a4), np.sin(a4)
    o = c.mean(0)
    q = (c - o) @ np.array([[ca, -sa], [sa, ca]])
    qp = shapely.Polygon(q)
    bx = qp.bounds

    def back(x0, y0, x1, y1):
        w, h = x1 - x0, y1 - y0
        m = np.array([(x0 + x1) / 2, (y0 + y1) / 2]) @ np.array([[ca, sa], [-sa, ca]]) + o
        return (m[0], m[1], w, h, a4) if w >= h else (m[0], m[1], h, w, a4 + np.pi / 2)

    if p.area / max(1e-6, (bx[2] - bx[0]) * (bx[3] - bx[1])) > 0.87:
        return [back(*bx)]

    def merge(v):
        v = np.sort(v)
        out = [v[0]]
        for t in v[1:]:
            if t - out[-1] > 0.9:
                out.append(t)
        return np.array(out)

    xs, ys = merge(q[:, 0]), merge(q[:, 1])
    if len(xs) < 2 or len(ys) < 2 or len(xs) > 14 or len(ys) > 14:
        return None
    mx, my = np.meshgrid((xs[:-1] + xs[1:]) / 2, (ys[:-1] + ys[1:]) / 2)
    ins = shapely.contains_xy(qp, mx, my)
    cell = np.outer(np.diff(ys), np.diff(xs))
    left, total, out = ins.copy(), (cell * ins).sum(), []
    if total <= 0:
        return None
    for _ in range(5):
        best = (0, None)
        for i0 in range(len(ys) - 1):
            for i1 in range(i0 + 1, len(ys)):
                for j0 in range(len(xs) - 1):
                    for j1 in range(j0 + 1, len(xs)):
                        if not ins[i0:i1, j0:j1].all():
                            break
                        if min(xs[j1] - xs[j0], ys[i1] - ys[i0]) < 2.4:
                            continue
                        gain = (cell[i0:i1, j0:j1] * left[i0:i1, j0:j1]).sum() + 1e-3 * cell[i0:i1, j0:j1].sum()
                        if gain > best[0]:
                            best = (gain, (i0, i1, j0, j1))
        if best[1] is None or best[0] < 0.04 * total:
            break
        i0, i1, j0, j1 = best[1]
        left[i0:i1, j0:j1] = False
        out.append(back(xs[j0], ys[i0], xs[j1], ys[i1]))
    if not out or (cell * left).sum() > 0.12 * total:
        return None
    return out


def frame(cx, cy, ang):
    ca, sa = np.cos(ang), np.sin(ang)
    return lambda P: np.column_stack([cx + P[:, 0] * ca - P[:, 1] * sa, cy + P[:, 0] * sa + P[:, 1] * ca, P[:, 2]])


def pitched(buf, rect, z, tan, col, gable_col, hip, over=0.6):
    """หลังคาจั่วหรือปั้นหยา 1 ชุด (z = ระดับหัวผนัง)"""
    cx, cy, L, W, ang = rect
    f = frame(cx, cy, ang)
    a, b = L / 2 + over, W / 2 + over
    ze, zr = z - tan * over, z + tan * W / 2
    r = max(a - b, 0.0) if hip else a
    v = f(np.array([[-a, -b, ze], [a, -b, ze], [a, b, ze], [-a, b, ze], [-r, 0, zr], [r, 0, zr]]))
    if hip:
        buf.add(v, [(0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4)], ROOF, col)
    else:
        buf.add(v, [(0, 1, 5, 4), (2, 3, 4, 5)], ROOF, col)
        g = f(np.array([[L / 2, -W / 2, z], [L / 2, W / 2, z], [L / 2, 0, zr], [-L / 2, W / 2, z], [-L / 2, -W / 2, z], [-L / 2, 0, zr]]))
        buf.add(g, [(0, 1, 2), (3, 4, 5)], PLAIN, gable_col)


def viharn(buf, rect, z0, H, col):
    """วิหาร/อุโบสถทรงล้านนา: หลังคาซ้อนตามยาว 3 ตอน ลาดชันสองจังหวะ"""
    cx, cy, L, W, ang = rect
    f = frame(cx, cy, ang)
    ze = z0 + max(2.8, 0.34 * H)
    gable = (0.30, 0.17, 0.07)
    for u0, u1, drop in ((-0.5, -0.27, 0.13), (-0.27, 0.27, 0.0), (0.27, 0.5, 0.13)):
        x0, x1 = u0 * L - (1.0 if u0 == -0.5 else 0.5), u1 * L + (1.0 if u1 == 0.5 else 0.5)
        top = z0 + H * (1 - drop)
        e = ze - 0.35 * drop * H
        prof = [(-(W / 2 + 0.9), e), (-0.33 * W, e + 0.30 * (top - e)), (-0.31 * W, e + 0.40 * (top - e)), (0, top),
                (0.31 * W, e + 0.40 * (top - e)), (0.33 * W, e + 0.30 * (top - e)), (W / 2 + 0.9, e)]
        n = len(prof)
        v = f(np.array([[x, y, z] for x in (x0, x1) for y, z in prof]))
        buf.add(v, [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)], ROOF, col)
        inner = 0.6
        g = f(np.array([[x, y * 0.97, z - 0.15] for x in (x0 + inner, x1 - inner) for y, z in prof]))
        buf.add(g, [tuple(range(n - 1, -1, -1)), tuple(range(n, 2 * n))], PLAIN, gable)


def stack(buf, cx, cy, ang, layers, col):
    """ทรงซ้อนชั้น: layers = [(จำนวนเหลี่ยม, รัศมี/ครึ่งด้าน, z)] ต่อกันจากล่างขึ้นบน"""
    f = frame(cx, cy, ang)
    prev = None
    N = 16
    for sides, r, z in layers:
        t = np.arange(N) / N * 2 * np.pi + np.pi / N
        if sides == 4:
            k = 1 / np.maximum(np.abs(np.cos(t)), np.abs(np.sin(t)))
            t4 = np.arange(N) / N * 2 * np.pi
            k = 1 / np.maximum(np.abs(np.cos(t4 + np.pi / 4 * 0)), np.abs(np.sin(t4)))
            ring = np.column_stack([r * k * np.cos(t4), r * k * np.sin(t4), np.full(N, z)])
        elif sides == 8:
            t8 = np.arange(N) / N * 2 * np.pi
            k = np.cos(np.pi / 8) / np.cos((t8 + np.pi / 8) % (np.pi / 4) - np.pi / 8)
            ring = np.column_stack([r * k * np.cos(t8), r * k * np.sin(t8), np.full(N, z)])
        else:
            t0 = np.arange(N) / N * 2 * np.pi
            ring = np.column_stack([r * np.cos(t0), r * np.sin(t0), np.full(N, z)])
        if prev is not None:
            v = f(np.concatenate([prev, ring]))
            buf.add(v, [(i, (i + 1) % N, N + (i + 1) % N, N + i) for i in range(N)], PLAIN, col)
        prev = ring
    buf.add(f(prev), [tuple(range(N))], PLAIN, col)


def chedi(buf, p, z0, H, col):
    r = shapely.oriented_envelope(p)
    c = np.asarray(r.exterior.coords)
    e = c[1] - c[0]
    s = np.sqrt(p.area) / 2
    m = p.centroid
    z = lambda t: z0 + t * H
    stack(buf, m.x, m.y, np.arctan2(e[1], e[0]),
          [(4, s, z(-0.05)), (4, s, z(0.10)), (4, 0.86 * s, z(0.10)), (4, 0.86 * s, z(0.19)), (4, 0.72 * s, z(0.19)),
           (4, 0.70 * s, z(0.31)), (8, 0.62 * s, z(0.31)), (8, 0.58 * s, z(0.40)), (8, 0.50 * s, z(0.40)), (8, 0.47 * s, z(0.47)),
           (0, 0.46 * s, z(0.47)), (0, 0.43 * s, z(0.54)), (0, 0.33 * s, z(0.61)), (0, 0.20 * s, z(0.66)), (0, 0.20 * s, z(0.69)),
           (0, 0.15 * s, z(0.69)), (0, 0.09 * s, z(0.82)), (0, 0.02 * s, z(1.0))], col)


def chedi_luang(buf, p, z0):
    """เจดีย์หลวง: ฐานเหลี่ยมซ้อนชั้น ยอดหักจากแผ่นดินไหว สูงราว 60 ม. (ประมาณจากเอกสารท่องเที่ยว/ข่าว)"""
    r = shapely.oriented_envelope(p)
    c = np.asarray(r.exterior.coords)
    e = c[1] - c[0]
    s = np.sqrt(p.area) / 2
    m = p.centroid
    a = np.arctan2(e[1], e[0])
    L = [(4, 1.00, -1), (4, 1.00, 3), (4, .92, 3), (4, .88, 13), (4, .80, 13), (4, .78, 17), (4, .62, 17), (4, .59, 21), (4, .55, 21),
         (4, .52, 37), (4, .56, 38.5), (4, .50, 40), (4, .46, 40), (4, .44, 44), (4, .38, 44), (4, .36, 48), (8, .30, 48), (8, .28, 52),
         (8, .23, 52), (8, .20, 57), (8, .13, 60)]
    stack(buf, m.x, m.y, a, [(n, q * s, z0 + z) for n, q, z in L], BRICK)
    f = frame(m.x, m.y, a)
    for k in range(4):     # บันไดนาค 4 ด้าน
        t = k * np.pi / 2
        R = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
        q = np.array([[.80, -.12, 13], [.80, .12, 13], [1.04, .12, 0], [1.04, -.12, 0], [.80, -.12, 0], [.80, .12, 0]])
        q[:, :2] = q[:, :2] @ R.T * s
        q[:, 2] += z0
        buf.add(f(q), [(3, 2, 1, 0), (4, 3, 0), (2, 5, 1)], PLAIN, tuple(np.array(BRICK) * 1.15))


def walls(buf, p, zb, z0, z1, floors, col, mat):
    """ผนังรอบผัง พร้อม UV: u = จำนวนช่องหน้าต่าง, v = ชั้น"""
    per = (z1 - z0) / floors
    for ring in [p.exterior, *p.interiors]:
        c = np.asarray(ring.coords)[:, :2]
        if shapely.is_ccw(ring) != (ring is p.exterior):
            c = c[::-1]
        n = len(c)
        v = np.concatenate([np.column_stack([c, np.full(n, zb)]), np.column_stack([c, np.full(n, z1)])])
        ln = np.hypot(*np.diff(c, axis=0).T)
        bays = np.round(ln / 3.3)
        vb, vt = (zb - z0) / per, (z1 - z0) / per
        buf.add(v, [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)], mat, col,
                [((0, vb), (b, vb), (b, vt), (0, vt)) for b in bays])


def cap(buf, p, z, mat, col):
    if not p.interiors and len(p.exterior.coords) == 5:
        c = np.asarray((p if p.exterior.is_ccw else p.reverse()).exterior.coords)[:-1, :2]
        buf.add(np.column_stack([c, np.full(len(c), z)]), [tuple(range(len(c)))], mat, col)
        return
    xy, tri = triangulate(p)
    if len(tri):
        buf.add(np.column_stack([xy, np.full(len(xy), z)]), tri, mat, col)


# ---------------------------------------------------------------- ประกอบทั้งหมด
TEMPLE_WORDS = ("วิหาร", "อุโบสถ", "โบสถ์", "Wihan", "Viharn", "Vihan", "Ubosot", "หอไตร", "หอมณเฑียร", "วัด", "Wat ")
CHEDI_WORDS = ("เจดีย์", "พระธาตุ", "Chedi", "Stupa", "Phra That")
CHRISTIAN = ("Church", "Chapel", "Christ", "อาสน", "Cathedral", "Mosque", "มัสยิด", "Hall", "Prayer")


def tag_height(r):
    try:
        n = float(r["building_levels"])
    except (TypeError, ValueError):
        return None
    return n if 1 <= n <= 45 else None


def build_buildings():
    from importlib import import_module
    prep = import_module("02_prepare")
    G = prep.ground()
    rows = []
    for r in load_osm("buildings"):
        if r["building"] in ("no", "construction", "ruins"):
            continue
        for k, p in enumerate(polygons(r["g"])):
            if p.area >= 9 and ZONE.contains(p.centroid) and ZONE.contains(p):
                p = shapely.simplify(shapely.make_valid(p), 0.12)
                if p.geom_type == "Polygon" and not p.is_empty:
                    rows.append((f"{r['id']}#{k}", p, r))
    polys = [p for _, p, _ in rows]
    ids = [i for i, _, _ in rows]
    area = np.array([p.area for p in polys])
    gh, conf, col, ndvi, npx, HR = measure(polys)
    kinds = roof_colours(col, ndvi, area, ids)

    # เขตวัดพุทธ (ใช้บอกว่าอาคารไหนน่าจะเป็นวิหาร)
    wat = [r["g"] for r in load_osm("points_of_interest")
           if r["amenity"] == "place_of_worship" and r["g"].geom_type != "Point" and r["g"].area > 1500
           and any(w in f"{r['name']} {r['name_en']} {r['name_th']}" for w in ("วัด", "Wat "))]
    tree = shapely.STRtree(wat) if wat else None

    out = {k: MeshBuf() for k in ("general", "tall", "temple", "chedi", "wall")}
    st = dict(total=len(rows), levels=0, google=0, guess=0, temple=0, chedi=0, pitched=0, flat=0, tall=0, conflict=0, split=0)
    info = []
    for i, (bid, p, r) in enumerate(rows):
        name = " ".join(str(r[k]) for k in ("name", "name_en", "name_th") if r[k])
        n = tag_height(r)
        g = float(gh[i])
        if area[i] < 60:                                        # ผังเล็กมาก: ความสูงมักล้นมาจากตึกข้าง ๆ
            g = min(g, 1.5 * np.sqrt(area[i]) + 3.0)
        seen = npx[i] >= 4 and conf[i] >= 0.18 and g >= 2.0
        if n and n >= 8 and seen and g < 0.40 * n * 3.1:        # จำนวนชั้นใน OSM ขัดกับที่วัดได้มาก
            n = None
            st["conflict"] += 1
        if n:
            H = n * 3.15 + 0.6; src = "levels"
        elif seen:
            H = max(3.0, g); src = "google"
        else:
            H = 3.6 + 1.2 * rnd(bid, 2) if area[i] < 300 else 5.5; src = "guess"
        st[src] += 1
        xy = np.asarray(p.exterior.coords)[:, :2]
        zz = G(xy[:, 0], xy[:, 1])
        z0, zb = float(zz.mean()), float(zz.min()) - 2.5

        in_wat = tree is not None and any(wat[j].contains(p.centroid) for j in tree.query(p.centroid))
        rects = rect_cover(p)
        R0 = rects[0] if rects and len(rects) == 1 else None
        asp = R0[2] / max(R0[3], 0.1) if R0 else 0
        is_chedi = r["building"] in ("stupa", "pagoda") or (any(w in name for w in CHEDI_WORDS) and "วิหาร" not in name
                                                            and "Watana" not in name and area[i] > 25)
        nv = len(p.exterior.coords) - 1
        if in_wat and not is_chedi and nv >= 8 and 40 < area[i] < 900:
            is_chedi = 4 * np.pi * area[i] / p.length ** 2 > 0.93       # ผังกลม/แปดเหลี่ยมในเขตวัด
        named_temple = any(w in name for w in TEMPLE_WORDS) and not any(w in name for w in CHRISTIAN)
        is_temple = (r["building"] in ("temple", "shrine", "monastery") or (named_temple and (in_wat or r["building"] == "yes"))
                     or (in_wat and R0 is not None and 1.35 <= asp <= 4.2 and 110 <= area[i] <= 1700 and rnd(bid, 9) < 0.72))
        jit = 0.88 + 0.24 * rnd(bid, 3)

        if is_chedi:
            st["chedi"] += 1
            if "หลวง" in name and area[i] > 2500:
                chedi_luang(out["chedi"], p, z0); H = 60.0
            else:
                H = max(g * 1.3 if seen else 0, 1.75 * np.sqrt(area[i]), 9)
                gold = "พระสิงห์" in name or "Phra Sing" in name
                chedi(out["chedi"], p, z0, H, (0.62, 0.40, 0.10) if gold else pick([((0.58, 0.55, 0.48), 6), ((0.55, 0.36, 0.10), 3), (BRICK, 2)], rnd(bid, 4)))
        elif is_temple and R0 is not None and area[i] >= 45:
            st["temple"] += 1
            H = float(np.clip(max(g * 1.35 if seen else 0, 0.95 * R0[3] + 3.0), 6.5, 23))
            c0 = np.array(pick([(c, 1) for c in TEMPLE_ROOFS], rnd(bid, 5))) * jit
            walls(out["temple"], p, zb, z0, z0 + max(2.8, 0.34 * H), 1, (0.58, 0.53, 0.44), PLAIN)
            viharn(out["temple"], R0, z0, H, tuple(c0))
        else:
            big = H >= 20
            st["tall"] += int(big)
            buf = out["tall" if big else "general"]
            base, _, tile = ROOFS[kinds[i]]
            rc = tuple(np.array(base) * jit)
            wc = tuple(np.array(pick(WALLS, rnd(bid, 6))) * (0.92 + 0.16 * rnd(bid, 7)))
            if big and max(wc) < 0.4:
                wc = (0.60, 0.57, 0.50)
            if r["building"] in ("roof", "carport"):
                cap(buf, p, z0 + max(3.2, H), ROOF, rc)
                continue
            part = split_tower(p, HR, rects) if area[i] > 700 and H > 13 and seen else None
            if part:
                st["split"] += 1
                deck = tuple(np.array((0.30, 0.285, 0.255)) * jit)
                low, towers = part
                walls(buf, p, zb, z0, z0 + low, max(1, round(low / 3.6)), wc, WALL)
                cap(buf, p, z0 + low - 0.6, FLAT, deck)
                top = max(t[1] for t in towers)
                for t, ht in towers:
                    ht = (n * 3.15 + 0.6) * ht / top if n else ht
                    H = max(H if n else 0, ht)
                    walls(buf, t, z0 + low - 1, z0, z0 + ht, max(1, round(ht / 3.15)), wc, WALL)
                    cap(buf, t, z0 + ht - 0.8, FLAT, deck)
                info.append(dict(id=bid.split("#")[0], name=r["name_en"] or r["name"], x=round(p.centroid.x, 1), y=round(p.centroid.y, 1),
                                 h=round(float(H), 1), src=src, area=round(float(area[i])), split=len(towers)))
                continue
            short = max(q[3] for q in rects) if rects else 0
            sloped = rects is not None and H <= 14.5 and (
                (short <= 17 and rnd(bid, 8) < (0.90 if area[i] < 420 else 0.72)) or (17 < short <= 70 and rnd(bid, 8) < 0.6))
            if sloped:
                st["pitched"] += 1
                tan = (0.52 + 0.14 * rnd(bid, 10)) if tile and short <= 17 else (0.20 + 0.12 * rnd(bid, 10)) if short <= 17 else 0.10
                rise = tan * short / 2
                zw = z0 + max(2.6, H - 0.55 * rise)
                walls(buf, p, zb, z0, zw, max(1, round((zw - z0) / 3.1)), wc, WALL)
                hip = tile and rnd(bid, 11) < 0.55
                for k, q in enumerate(rects):
                    pitched(buf, q, zw + 0.02 * k, tan, rc, wc, hip, 0.65 if short <= 17 else 0.3)
            else:
                st["flat"] += 1
                zt = z0 + H
                walls(buf, p, zb, z0, zt, max(1, round(n or H / 3.1)), wc, WALL)
                deck = rc if (H < 14 and rnd(bid, 12) < 0.45) else tuple(np.array((0.30, 0.285, 0.255)) * jit)
                cap(buf, p, zt - (0.8 if H > 5 else 0.05), FLAT, deck)
        info.append(dict(id=bid.split("#")[0], name=r["name_en"] or r["name"], x=round(p.centroid.x, 1), y=round(p.centroid.y, 1),
                         h=round(float(H), 1), src=src, area=round(float(area[i]))))

    # กำแพงเมือง ประตู และแจ่งทั้งสี่มุม
    names = []
    for r in load_osm("cultural_places"):
        nm = f"{r['name']} {r['name_en']}"
        if r["g"].geom_type == "Point" or not ZONE.contains(r["g"].centroid):
            continue
        corner = "แจ่ง" in nm
        gate = r["historic"] == "citywalls" or "ประตู" in nm or "Gate" in nm
        plain = r["historic"] == "yes" and not r["name"] and abs(r["g"].centroid.y + 783) < 12     # แนวกำแพงประตูเชียงใหม่
        if not (corner or gate or plain):
            continue
        for p in polygons(r["g"]):
            p = shapely.simplify(p, 0.2)
            xy = np.asarray(p.exterior.coords)[:, :2]
            z0 = float(G(xy[:, 0], xy[:, 1]).mean())
            top = z0 + (4.6 if corner else 6.2)
            col_ = tuple(np.array(BRICK) * (1.25 if gate and "ท่าแพ" in nm else 1.1))
            walls(out["wall"], p, z0 - 1.5, z0, top, 1, col_, PLAIN)
            cap(out["wall"], p, top, PLAIN, tuple(np.array(col_) * 1.15))
            names.append((r["name"] or r["historic"], [round(v) for v in p.centroid.coords[0]]))
    for k, b in out.items():
        b.save(C.BUILD / f"b_{k}.npz")
    (C.BUILD / "buildings.json").write_text(json.dumps(dict(stats={k: int(v) for k, v in st.items()}, walls=names, items=info), ensure_ascii=False))
    (C.BUILD / "footprints.wkb").write_bytes(shapely.to_wkb(shapely.union_all(polys)))
    print("  อาคาร", st)
    print("  กำแพง/แจ่ง", names)
