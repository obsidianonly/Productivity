"""ค่าตั้งต้นของฉากเชียงใหม่ 3 มิติ (แก้ไฟล์นี้ไฟล์เดียวเมื่อต้องการขยายพื้นที่)

พิกัดในฉาก: 1 หน่วย Blender = 1 เมตรจริง, แกน X = ตะวันออก, Y = เหนือ, Z = ความสูง
จุดกำเนิด (0,0) = กลางเมืองเก่า, Z = 0 คือ 310 เมตรเหนือระดับน้ำทะเล
"""
import os
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("CM3D_DATA", HERE / "data"))      # ข้อมูลดิบที่ดาวน์โหลดมา
BUILD = Path(os.environ.get("CM3D_BUILD", HERE / "build"))   # ไฟล์กลางระหว่างทำ

CRS_LOCAL = "EPSG:32647"                 # UTM zone 47N (เมตร)
ORIGIN_E, ORIGIN_N = 498500.0, 2077420.0
BASE_ELEV = 310.0

# พื้นที่ที่ทำอาคาร/ถนน/น้ำแบบ 3 มิติ (xmin, ymin, xmax, ymax) หน่วยเมตร ต้องเป็นทวีคูณของ GRID
GRID = 30
ZONE = (-1980, -2190, 2790, 2310)
# พื้นที่ภูมิประเทศละเอียด (รวมดอยสุเทพ-ปุย) และฉากหลังไกล ๆ
TERRAIN = (-19020, -7500, 4980, 17010)
FAR = (-62000, -24000, 9000, 56000)
FAR_GRID = 250

# แหล่งข้อมูล
OSM_BASE = "https://production-raw-data-api.s3.amazonaws.com/ISO3/THA/_layers/osm"
OSM_LAYERS = ("buildings", "roads", "waterways", "points_of_interest", "cultural_places")
OSM_BBOX = (98.86, 18.70, 99.06, 18.88)  # ลองจิจูด/ละติจูดของกรอบเชียงใหม่
DEM_URL = ("https://copernicus-dem-30m.s3.amazonaws.com/"
           "Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM/"
           "Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM.tif")
DEM_TILES = ((18, 98), (18, 99), (19, 98))
HEIGHT_URL = ("https://storage.googleapis.com/open-buildings-temporal-data/v1/geotiffs/"
              "30da4_2023_06_30/{tile}.tif")
HEIGHT_TILES = {"N": "tile_pE1d0LR99wQ", "S": "tile_MTFlfMc8ZWo"}
# ผังอาคาร Google Open Buildings v3 (ใช้เติมหลังที่ OpenStreetMap ยังไม่มี เฉพาะในเกม)
OUTLINE_URL = ("https://storage.googleapis.com/open-buildings-data/v3/"
               "polygons_s2_level_6_gzip_no_header/30db_buildings.csv.gz")
OUTLINE_BOX = (98.960, 18.770, 99.015, 18.805)     # ลองจิจูด/ละติจูดรอบคูเมือง
CANOPY_URL = ("https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/"
              "alsgedi_global_v6_float/chm/132201300.tif")
S2_SCENE = "S2A_47QMA_20261211_0_L2A"
S2_URL = ("https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
          "47/Q/MA/2026/12/" + S2_SCENE + "/{band}.tif")

# เมืองที่กำลังทำ: ไม่ตั้งค่า = เชียงใหม่ตามด้านบน, CM3D_CITY=songkhla = ใช้ค่าจาก config_songkhla.py ทับ
CITY = os.environ.get("CM3D_CITY", "chiangmai")
if CITY == "songkhla":
    from config_songkhla import *  # noqa: F401,F403
