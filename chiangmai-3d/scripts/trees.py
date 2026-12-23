"""ตำแหน่งต้นไม้จากแผนที่ความสูงเรือนยอด (Meta / World Resources Institute, 1 ม.)"""
import numpy as np
import rasterio
import shapely
from rasterio.features import rasterize
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject
from scipy import ndimage as ndi

import config as C


def fade_ring(prep, rng, reach=1100, res=5):
    """แนวเชื่อมรอบเขต: มีเฉพาะต้นไม้บนพื้นที่ที่ดาวเทียมเห็นว่าเขียวจริง บางลงเรื่อย ๆ จนกลืนกับพื้นหลัง (ไม่มีอาคาร)"""
    from geo import load_osm
    x0, y0, x1, y1 = C.ZONE
    b = (x0 - reach, y0 - reach, x1 + reach, y1 + reach)
    red, nir = prep.s2_band("B04", b, res), prep.s2_band("B08", b, res)
    ndvi = (nir - red) / np.maximum(nir + red, 1e-3)
    H, W = ndvi.shape
    tr = from_origin(C.ORIGIN_E + b[0], C.ORIGIN_N + b[3], res, res)
    box = shapely.box(*b)
    stop = [r["g"] for r in load_osm("buildings") if r["g"].geom_type != "Point" and r["g"].intersects(box)]
    stop += [r["g"].buffer(4) for r in load_osm("roads") if r["highway"] in prep.WIDTH and r["g"].intersects(box)]
    stop += [r["g"] for r in load_osm("waterways") if r["natural_class"] == "water" and r["g"].intersects(box)]
    move = lambda g: shapely.transform(g, lambda c: c + [C.ORIGIN_E, C.ORIGIN_N])
    block = rasterize([(move(g), 1) for g in stop], out_shape=(H, W), transform=tr, dtype="u1").astype(bool)
    yy, xx = np.mgrid[0:H, 0:W]
    px, py = b[0] + res * (xx + .5), b[3] - res * (yy + .5)
    away = np.hypot(np.maximum(np.maximum(x0 - px, px - x1), 0), np.maximum(np.maximum(y0 - py, py - y1), 0))
    fade = np.where(away > 0, np.clip(1 - away / reach, 0, 1) ** 1.3, 0)
    want = np.clip((ndvi - 0.30) / 0.40, 0, 1) * fade * ~block
    r, c = np.nonzero(rng.random((H, W)) < want * res * res / 52.0)
    t = rng.choice([4.5, 8.0, 12.0], len(r), p=[.45, .40, .15]) * rng.uniform(0.75, 1.25, len(r))
    return np.column_stack([b[0] + res * (c + rng.random(len(c))), b[3] - res * (r + rng.random(len(r))), t, 0.36 * t + 0.75])


def build_trees():
    from importlib import import_module
    prep = import_module("02_prepare")
    G = prep.ground()
    x0, y0, x1, y1 = C.ZONE
    w, h = x1 - x0, y1 - y0
    tr = from_origin(C.ORIGIN_E + x0, C.ORIGIN_N + y1, 1, 1)
    chm = np.zeros((h, w), "f4")
    with rasterio.open(C.DATA / "chm_city.tif") as s:
        reproject(s.read(1).astype("f4"), chm, src_transform=s.transform, src_crs=s.crs, dst_transform=tr,
                  dst_crs=C.CRS_LOCAL, resampling=Resampling.bilinear)
    ndvi = ndi.zoom(np.load(C.BUILD / "ndvi_zone.npy"), 2, order=1)[:h, :w]

    def mask(geom, grow=0.0):
        g = shapely.transform(geom.buffer(grow) if grow else geom, lambda c: c + [C.ORIGIN_E, C.ORIGIN_N])
        return rasterize([(g, 1)], out_shape=(h, w), transform=tr, dtype="u1").astype(bool)

    read = lambda n: shapely.from_wkb((C.BUILD / n).read_bytes())
    block = mask(read("footprints.wkb"), 0.6) | mask(read("water.wkb"), 0.5) | mask(read("roads.wkb"), -0.8)

    moat_side = mask(read("moat.wkb"), 13.0)        # ริมคูเมืองใช้เฉพาะต้นไม้ที่มีตำแหน่งจริง ไม่เติมสุ่ม

    # 1) ยอดไม้จริง: จุดสูงสุดเฉพาะที่ในแผนที่ความสูงเรือนยอด
    sm = ndi.gaussian_filter(chm, 1.1)
    peak = (sm == ndi.maximum_filter(sm, size=5)) & (sm > 3.0)
    r, c = np.nonzero(peak)
    hgt = np.maximum(chm[r, c], sm[r, c] * 1.12)
    o = np.argsort(-hgt)
    r, c, hgt = r[o], c[o], hgt[o]
    taken = np.zeros((h, w), bool)
    keep = []
    for i in range(len(r)):
        if block[r[i], c[i]] or taken[r[i], c[i]]:
            continue
        rad = np.clip(0.30 * hgt[i] + 0.9, 1.8, 7.5)
        k = int(rad * 0.75)
        taken[max(0, r[i] - k):r[i] + k + 1, max(0, c[i] - k):c[i] + k + 1] = True
        keep.append((c[i] + 0.5, r[i] + 0.5, hgt[i], rad))
    real = len(keep)

    # 2) เติมไม้เล็ก/พุ่มไม้ ให้สัดส่วนพื้นที่สีเขียวต่อช่อง 20 ม. ใกล้กับที่ดาวเทียมวัดได้ (NDVI)
    #    ตำแหน่งต้นในข้อนี้เป็นการสุ่มภายในช่องที่เขียวจริง ไม่ใช่ตำแหน่งสำรวจ
    cell = 20
    H, W = h // cell, w // cell
    pool = lambda a: a[:H * cell, :W * cell].reshape(H, cell, W, cell).mean((1, 3))
    want = np.clip((pool(ndvi) - 0.13) / 0.52, 0, 1) ** 1.15
    have = pool((sm > 2.5).astype("f4"))
    free = pool((~block).astype("f4"))
    need = np.clip(np.minimum(want - have, 0.92 * free), 0, 1)
    rng = np.random.default_rng(11)
    for i in range(H):
        for j in range(W):
            area, tries = need[i, j] * cell * cell, 0
            while area > 2 and tries < 60:
                tries += 1
                a, b = i * cell + rng.random() * cell, j * cell + rng.random() * cell
                ia, ib = int(a), int(b)
                if block[ia, ib] or taken[ia, ib] or moat_side[ia, ib]:
                    continue
                u = rng.random()        # ไม้เล็ก 50% กลาง 37% ใหญ่ 13%
                t = rng.uniform(3.2, 6) if u < 0.50 else rng.uniform(6, 10) if u < 0.87 else rng.uniform(10, 15)
                rad = (0.36 * t + 0.75) * rng.uniform(0.85, 1.15)
                m = max(1, int(rad * 0.62))
                taken[max(0, ia - m):ia + m + 1, max(0, ib - m):ib + m + 1] = True
                keep.append((b, a, t, rad))
                area -= 2.5 * rad * rad
    k = np.array(keep, "f4")
    k[:, 0], k[:, 1] = x0 + k[:, 0], y1 - k[:, 1]
    ring = fade_ring(prep, rng)
    k = np.concatenate([k, ring]).astype("f4")
    X, Y = k[:, 0], k[:, 1]
    np.savez_compressed(C.BUILD / "trees.npz", x=X, y=Y, z=G(X, Y).astype("f4"), h=k[:, 2], r=k[:, 3], real=real)
    print("  ต้นไม้ %d ต้น (จากแผนที่เรือนยอด %d, เติมตามพื้นที่เขียว %d, แนวเชื่อมนอกเขต %d)"
          % (len(k), real, len(k) - real - len(ring), len(ring)))
