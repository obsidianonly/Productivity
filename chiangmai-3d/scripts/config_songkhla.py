"""ค่าตั้งต้นของเมืองสงขลา (ใช้เมื่อสั่ง CM3D_CITY=songkhla) ชื่อเดียวกับใน config.py

จุดกำเนิด (0,0) = เชิงเขาน้อยด้านใต้ ใกล้ 7.2085 N 100.5930 E, Z = 0 คือระดับถนนในเมือง
"""
import os
from pathlib import Path

_HERE = Path(__file__).resolve().parent.parent
DATA = Path(os.environ.get("CM3D_DATA_SK", _HERE / "data-songkhla"))
BUILD = Path(os.environ.get("CM3D_BUILD_SK", _HERE / "build-songkhla"))

ORIGIN_E, ORIGIN_N = 675900.0, 797100.0
GRID = 32
ZONE = (-1664, -2560, 1536, 1536)                       # อาคาร ถนน ต้นไม้ (รวมฉากหลังที่เดินไปไม่ถึง)
TERRAIN = (-9000, -9000, 9000, 9000)
FRAME = (-1280, -2176, 1152, 1152)                      # กรอบภาพเงา 1 ม. = 1 พิกเซล ตรงแนวช่อง 128 ม. ของเกม

OSM_BBOX = (100.555, 7.165, 100.640, 7.250)
DEM_TILES = ((7, 100),)
HEIGHT_URL = "https://storage.googleapis.com/open-buildings-temporal-data/v1/geotiffs/{tile}.tif"
HEIGHT_TILES = {"A": "31b2c_2023_06_30/tile_BZIKNe2X16s", "B": "304d4_2023_06_30/tile_wKEhawv6bE8", "C": "304d4_2023_06_30/tile_mdg92Wqj-2M"}
CANOPY_URL = ("https://dataforgood-fb-data.s3.amazonaws.com/forests/v1/"
              "alsgedi_global_v6_float/chm/132221313.tif")
S2_SCENE = "S2C_47NPH_20260321_0_L2A"
S2_URL = ("https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
          "47/N/PH/2026/3/" + S2_SCENE + "/{band}.tif")
OVERTURE = "2026-12-16.0"                               # ผังอาคาร ร้านค้า ชายฝั่ง (Overture Maps)
OVERTURE_BOX = (100.560, 7.165, 100.640, 7.250)
