"""ขั้นที่ 13: แนวดอยสุเทพ-ปุยและที่ราบรอบเมือง เป็นฉากหลังของเกม

ใช้งาน:  python 13_game_hills.py            (ต้องทำขั้นที่ 1 มาก่อน)
ผลลัพธ์: game/data/hills.json  แถวแรก = มุมทิศ (องศา), แถวถัดไป = [รัศมี ม., ความสูงเหนือเมือง ม., สี]
ความสูงจาก Copernicus DEM GLO-30, สีพื้นจาก Copernicus Sentinel-2 (0-9 = ความเขียว ×10 + ความสว่าง)
"""
import json

import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.transform import from_origin
from rasterio.warp import reproject
from scipy import ndimage as ndi

import config as C

OUT = C.HERE / "game" / "data" / "hills.json"
STEP, EXT = 60, 30000                                   # ม./จุด, ระยะไกลสุด
AZ = np.r_[np.arange(0, 192, 4.0), np.arange(192, 352, 0.8), np.arange(352, 360, 4.0)]
RAD = np.r_[1150, 1600, 2200, 2800, np.arange(3300, 13400, 420), 14500, 16500, 19000, 23000, 29000]


def main():
    n = 2 * EXT // STEP
    T = from_origin(C.ORIGIN_E - EXT, C.ORIGIN_N + EXT, STEP, STEP)
    dem = np.full((n, n), np.nan, "f4")
    for p in sorted((C.DATA / "dem").glob("dem_*.tif")):
        with rasterio.open(p) as s:
            t = np.full((n, n), np.nan, "f4")
            reproject(rasterio.band(s, 1), t, dst_transform=T, dst_crs=C.CRS_LOCAL, resampling=Resampling.average, dst_nodata=np.nan)
            dem = np.where(np.isnan(dem), t, dem)
    band = {}
    for b in ("B02", "B03", "B04", "B08"):
        with rasterio.open(C.DATA / "s2" / f"{b}.tif") as s:
            t = np.zeros((n, n), "f4")
            reproject(rasterio.band(s, 1), t, dst_transform=T, dst_crs=C.CRS_LOCAL, resampling=Resampling.average)
            band[b] = t
    print("DEM ไม่มีข้อมูล %.1f%%" % (100 * np.isnan(dem).mean()))
    dem = np.where(np.isnan(dem), C.BASE_ELEV, dem) - C.BASE_ELEV
    dem = ndi.gaussian_filter(dem, 0.8)
    ok = band["B08"] > 0
    ndvi = np.where(ok, (band["B08"] - band["B04"]) / np.maximum(band["B08"] + band["B04"], 1), .55)
    lum = np.where(ok, (band["B02"] + band["B03"] + band["B04"]) / 3, 700)
    ndvi, lum = ndi.gaussian_filter(ndvi, 1.2), ndi.gaussian_filter(lum, 1.2)
    a = np.radians(AZ)
    rows = [["az", [round(float(v), 1) for v in AZ]]]
    for r in RAD:
        col, row = (r * np.sin(a) + EXT) / STEP - .5, (EXT - r * np.cos(a)) / STEP - .5
        at = lambda g: ndi.map_coordinates(g, [row, col], order=1, mode="nearest")
        h = at(dem)
        h = np.where(r < 3000, np.minimum(h, 14) * (r - 1150) / 1850 - 3, h)            # ใกล้เมือง: กดให้ราบ ไม่โผล่ทับตึก
        g = np.clip(np.round((at(ndvi) - .15) / .65 * 9), 0, 9)
        b = np.clip(np.round((at(lum) - 250) / 1500 * 9), 0, 9)
        rows.append([int(r), [int(round(v)) for v in h], [int(v) for v in g * 10 + b]])
    top = max((max(q[1]), q[0]) for q in rows[1:])
    OUT.write_text("[\n" + ",\n".join(json.dumps(q, separators=(",", ":")) for q in rows) + "\n]\n", encoding="utf-8")
    print("ยอดสูงสุดเหนือเมือง %d ม. ที่ระยะ %d ม." % top, len(AZ), "x", len(RAD), "จุด %.0f KB" % (OUT.stat().st_size / 1000))


if __name__ == "__main__":
    main()
