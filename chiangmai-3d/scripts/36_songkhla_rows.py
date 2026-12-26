"""เมืองเก่าสงขลา: แบ่งแปลงตึกแถวชิดถนนนางงาม นครใน นครนอก และถนนเชื่อม ตามแนวถนนจริงในแผนที่

เรียกใช้จาก 23_songkhla_world.py ; ดูผังอย่างเดียว:  CM3D_CITY=songkhla python 36_songkhla_rows.py ผัง.png
ผล:   muay/js/sk/rows.js  (แปลง ร้าน และศาลเจ้า ให้ muay/js/sk/town.js ปั้น)

ของจริงจากข้อมูล : แนวถนน ชื่อถนน ชื่อร้าน เลขที่บ้าน ฝั่งและลำดับของร้าน (OpenStreetMap, Overture, เว็บแนะนำเมืองเก่า)
ของจำลอง         : ความกว้างแต่ละคูหา บ้านที่ไม่ใช่ร้าน สี และรายละเอียดหน้าตึก
"""
import json
import pickle
import sys

import numpy as np
import shapely
from shapely import affinity
from shapely.geometry import LineString, Point, Polygon, box

import config as C
from geo import load_osm, polygons

# ------------------------------------------------------------------ ชื่อถนนที่แผนที่ไม่ได้ใส่ไว้ (ได้จากที่อยู่ของร้านที่ตั้งเรียงอยู่บนถนนเส้นนั้น)
NAMES = {"way/697398666": "ถนนนครนอก", "way/697398665": "ถนนนครนอก", "way/697398669": "ถนนนครใน", "way/154828629": "ถนนนครใน", "way/321089519": "ถนนนครใน", "way/1182543835": "ถนนนครใน",
         "way/321089521": "ถนนนางงาม", "way/151984142": "ถนนไทรบุรี", "way/321089518": "ถนนไทรบุรี", "way/321089523": "ถนนยะหริ่ง", "way/495746269": "ถนนยะหริ่ง", "way/495746265": "ถนนหนองจิก",
         "way/281997395": "ถนนปัตตานี", "way/321089510": "ถนนนาทวี", "way/321089507": "ถนนสตูล", "way/281997375": "ถนนเพชรคีรี", "way/243245641": "ถนนสงขลาบุรี"}
WIDE = 6.4                                              # ผิวถนนของย่านเมืองเก่า (ม.) สองข้างเป็นทางเท้าแล้วถึงหน้าตึกทันที
PAVE = 1.7
MAIN = dict(N=["way/321089521", "way/1534798682", "way/96326778"], I=["way/697398669", "way/154828629", "way/321089519"], O=["way/697398666"])
CROSS = dict(ya=["way/321089523", "way/495746269"], no=["way/495746265", "way/822284394"], ra=["way/1534798683"], pa=["way/281997395"], yl=["way/321089520"], ph=["way/96326779"])
ZONE = box(-560, -1772, -140, -1050)                    # กรอบย่านที่สร้างตึกแถวใหม่
CORE = Polygon([(-545, -1163), (-484, -1163), (-484, -1072), (-300, -1064), (-262, -1068), (-196, -1420), (-168, -1668), (-300, -1705), (-330, -1700), (-470, -1520), (-545, -1200)])

# ------------------------------------------------------------------ ที่ตั้งพิเศษ: (ถนน ฝั่ง y กลาง กว้าง ลึก) -> ปั้นเองใน town.js
SITE = dict(tang=("N", "E", -1190.0, 13.0, 15.0), fund=("N", "E", -1287.2, 7.8, 12.0), hok=("N", "E", -1294.4, 6.4, 12.0),
            hailam=("O", "W", -1379.0, 11.0, 15.0), pun=("no", "N", -434.0, 7.4, 9.0))
BACK = dict(kuan=[-245.1, -1270.25, 190.8, 11.7, 11.9])           # ศาลเจ้าพ่อกวนอู: อยู่ลึกเข้าไปหลังลานอิฐ ตามผังอาคารในแผนที่ [x, y, ทิศ, กว้าง, ลึก]
OPEN = dict(pillar=("N", "E", -1318.0, 30.8, 6.0), kuan=("N", "E", -1274.0, 18.0, 6.0), yard=("pa", "N", -315.0, 15.0, 15.0))      # ที่โล่งเปิดสู่ถนน: หน้าศาลหลักเมือง และลานซ้อมมวยหลังตึก (ถนน ฝั่ง ตำแหน่ง กว้าง ลึก)
LANE = ("I", "W", -1249.0, 2.7, "O", "E")               # ซอยลับข้างบ้านนครใน ทะลุไปถนนนครนอก
HOLD = [box(-522, -1160.5, -486, -1099.5), box(-540, -1090, -500, -1040), box(-262, -1770, -210, -1700)]      # โรงสีแดง ฯลฯ ที่ปั้นไว้แล้ว

# ------------------------------------------------------------------ ร้านจริง: ถนน ฝั่ง เลขที่ y โดยประมาณ จำนวนคูหา ชื่อไทย ชื่ออังกฤษ แบบตึก หน้าร้าน สี ป้าย
# แบบตึก  A จีนดั้งเดิม  B จีนผสมตะวันตก  W เรือนแถวไม้  D ตึกปูนยุคต้น  E ตึกแถวรุ่นใหม่  0-9 P ปั้นเฉพาะหลังตามภาพถ่าย ; ช่องท้าย: กว้าง ลึก ระยะร่น (ม.)
# หน้าร้าน tea sho caf med book gate fold plank house glass
SHOPS = [
    ("N", "E", "14-18", -1129, 2, "คลินิกวิทยาการแพทย์ สงขลา", "", "E", "glass", 0xe9ecec, "white"),
    ("N", "E", "20-22", -1142, 2, "ป้าแดง แป้งแดงโบราณ", "", "W", "sho", 0x8a6a4e, "wood"),
    ("N", "E", "36", -1164, 1, "กินเช้า", "KIN CHAO OLD TOWN", "D", "tea", 0xe8e2d2, "red"),
    ("N", "W", "", -1196, 1, "โชคทวี นาฬิกา", "CHOKE THAWEE", "D", "gate", 0xd6dad6, "white"),
    ("N", "W", "13", -1207, 1, "น่ำหลี", "KLUNE HOME CAFE", "A", "caf", 0xe6e2d6, "wood"),
    ("N", "E", "50", -1217, 1, "ศูนย์ช่วยเหลือนักท่องเที่ยว", "TOURIST ASSISTANCE CENTER", "D", "glass", 0xf0eee6, "blue"),
    ("N", "W", "19", -1229, 1, "คุณภัทร ข้าวซอย น้ำเงี้ยว", "", "W", "tea", 0x7d6a58, "wood"),
    ("N", "W", "17", -1237, 1, "น่ำหลี คาเฟ่", "NAMLEE CAFE", "B", "caf", 0xc6d2d6, "black"),
    ("N", "W", "23", -1246, 2, "", "MARITIME SILK ROAD HERITAGE", "B", "fold", 0xf2efe6, "wood"),
    ("N", "W", "31", -1258, 1, "ร้านแก้ว ขนมค้างคาว", "", "A", "sho", 0xdad6cc, "red"),
    ("N", "E", "84", -1261.5, 1, "เก้าห้อง โจ๊กหมู ก๋วยจั๊บ", "", "D", "tea", 0xe6dfc8, "yellow"),
    ("N", "W", "35", -1304, 1, "ซอฟเฮาส์ ไอศกรีม", "SOFT HOUSE", "D", "caf", 0xe9e6de, "white"),
    ("N", "E", "", -1300.2, 1, "ข้าวสตู เกียดฟั่ง ซาลาเปา", "", "W", "tea", 0x86705a, "red"),
    ("N", "W", "47", -1315, 2, "บ้านทิพย์", "BAAN THIP HOTEL", "E", "glass", 0xe7e4da, "wood"),
    ("N", "W", "55", -1325, 1, "ไอติมโบราณ บันหลีเฮง", "", "A", "tea", 0xdfe3e0, "red"),
    ("N", "W", "59", -1333, 1, "งี่เทียนถ่อง ร้านยาจีน", "", "A", "med", 0xe3dccb, "gold"),
    ("N", "W", "65", -1339, 1, "เจ๊เหม่า ตามสั่ง", "", "W", "tea", 0x90785e, "white"),
    ("N", "W", "67", -1344, 1, "ไอติมโอ่ง", "", "D", "tea", 0xe8d9a6, "yellow"),
    ("N", "W", "75", -1351, 1, "ปิยะแอร์ แอนด์ ไฟฟ้า", "", "E", "gate", 0xdfe2e0, "blue"),
    ("N", "W", "79", -1364, 1, "กิน-ชา-กัน", "", "A", "caf", 0xe2ddd0, "wood"),
    ("N", "W", "81", -1369, 1, "ขนมจีน 88 นางงาม", "", "D", "tea", 0xe4e7e4, "red"),
    ("N", "W", "83", -1375, 1, "ขนมไทยกุลประคอง", "", "W", "sho", 0x7f6650, "wood"),
    ("N", "W", "83/2", -1385, 1, "ทองงาม ขนมไทย", "THONG-NGAM THAI DESSERT", "B", "sho", 0xf1ecdc, "gold"),
    ("N", "W", "85", -1392, 2, "แต้เฮี้ยงอิ้ว", "TAE HIENG IEW", "D", "tea", 0xe4e2da, "red"),
    ("N", "W", "87", -1402, 1, "ต้นรักคาเฟ่ & ขนมไทย", "", "W", "caf", 0x8d7458, "wood"),
    ("N", "W", "89", -1408, 1, "บ้านต้นรัก ขนมไทย", "", "W", "sho", 0x8d7458, "wood"),
    ("N", "E", "108", -1372, 1, "ถนัดศรี", "SINCE 1969", "D", "sho", 0xece6d4, "green"),
    ("N", "E", "", -1377, 1, "ก๋วยเตี๋ยวในรู", "", "A", "tea", 0xdcd9d0, "wood"),
    ("N", "E", "", -1382, 1, "โรงน้ำชาพิสมัย", "", "A", "tea", 0xcfd6d4, "red"),
    ("N", "E", "116/1-2", -1389, 2, "สองแสน", "SONG SAN CAFE & GALLERY", "A", "sho", 0xe9e4d6, "black"),
    ("N", "E", "120", -1405, 1, "ขนมไทยแม่ฉวี", "", "D", "sho", 0xeadfc0, "yellow"),
    ("N", "E", "140-142", -1413, 2, "", "a.e.y.space", "D", "glass", 0xf6f4ee, "plain"),
    ("N", "E", "", -1419.6, 1, "", "", "W", "plank", 0xf3f1ea, "none"),
    ("N", "E", "144", -1423.0, 1, "หมูสวรรค์ป้าจิ๋ว", "HOMEMADE SWEET PORK", "W", "sho", 0xb9d8c4, "red"),
    ("N", "E", "", -1427.4, 1, "ไดมอนด์เบเกอรี่", "DIAMOND BAKERY", "W", "caf", 0xece3cd, "white"),
    ("N", "E", "", -1432.4, 1, "", "EP's CAFE PATISSERIE", "9", "caf", 0x74484a, "none", dict(w=5.6)),
    ("N", "E", "", -1446, 1, "ข้าวต้มเกาะไทย", "", "D", "tea", 0xe4e2da, "red"),
    ("N", "E", "", -1450.5, 1, "ฮับเซ่ง", "", "A", "tea", 0xe8e3d6, "black"),
    ("N", "E", "156", -1458, 1, "ชานางงาม", "NANG NGAM TEA", "B", "tea", 0xbfcfd4, "wood"),
    ("N", "E", "162", -1468, 1, "จิ่นกั้วหยวน ไอติมยิว", "", "D", "tea", 0xe9dcae, "red"),
    ("N", "W", "111", -1457, 1, "โบราณสักยันต์", "BORAN TATTOO STUDIO", "W", "glass", 0x5e5248, "black"),
    ("N", "E", "166", -1486, 2, "บ้านในนคร", "BAAN NAI NAKHON", "B", "fold", 0xf3f0e8, "gold"),
    ("N", "W", "121/1", -1500, 1, "อามอเร่", "AMORE CAFE' BISTRO", "B", "caf", 0xe8d8c8, "black"),
    ("N", "W", "125", -1509, 1, "ไอติมโคมนางงาม", "", "D", "tea", 0xdfe6e2, "red"),
    ("N", "W", "131", -1517, 1, "เฮือนสุรางค์", "HUEN SURANG", "W", "tea", 0x7a5e48, "wood"),
    ("N", "E", "", -1519, 1, "เจ้าดอย", "CHAO DOI", "B", "caf", 0xeadfca, "red"),
    ("N", "E", "180", -1527, 1, "ก๋วยเตี๋ยวหางหมู", "", "W", "tea", 0x857058, "yellow"),
    ("N", "E", "180/1", -1531.5, 1, "ไก่ทอดเทพา", "", "D", "sho", 0xe9e4d8, "red"),
    ("N", "E", "186", -1536, 1, "ก๋วยจั๊บเจ๊น้อย", "", "D", "tea", 0xe2e4e0, "yellow"),
    ("N", "E", "", -1543, 1, "บะหมี่เกี๊ยวนางงาม", "", "E", "tea", 0xe6e0d0, "red"),
    ("N", "W", "133", -1538, 1, "ครัวทับทิมทอง", "", "D", "tea", 0xe7d7b4, "green"),
    ("N", "W", "137", -1546, 1, "", "VIRUNG COFFEE & BAR", "E", "caf", 0x4c4a48, "black"),
    ("N", "W", "", -1562, 1, "ไผ่ BETONG ผัดไทยใบตอง หอยทอด", "", "D", "tea", 0xd8e0c8, "green"),
    ("N", "W", "145", -1594, 1, "แก้วโปรด กาแฟสด", "", "W", "caf", 0x8f765c, "wood"),
    ("N", "W", "147", -1600, 1, "จิวไฮเส็ง หม้อไฟจีน", "CHEW HAI SENG", "A", "tea", 0xc94a3a, "gold"),
    ("N", "W", "151", -1609, 1, "ปลื้ม", "PLUEM COFFEE", "D", "caf", 0xeeeae0, "white"),
    ("N", "W", "155", -1625, 1, "", "JOE DELICIOUS", "B", "caf", 0xd6dfe0, "black"),
    ("N", "W", "163", -1638, 1, "เซนสุเกะ", "ZENSUKE", "D", "fold", 0x6e5a48, "black"),
    ("N", "E", "202", -1611, 1, "นางงาม วินเทจ", "NANGNGAM VINTAGE", "W", "sho", 0x74808a, "wood"),
    ("N", "E", "206", -1628, 1, "มา มากัน", "MA MAKAN", "B", "tea", 0xd9e4dc, "green"),
    ("N", "E", "214", -1638, 1, "ร้านทุเรียนนางงาม", "", "D", "sho", 0xe7e6c8, "yellow"),
    ("N", "E", "220", -1652, 1, "ขนมบูตู โรตีพี่น้อย", "", "W", "tea", 0x6f8f86, "green"),
    ("I", "E", "50", -1114, 2, "", "2T EATERY & SHOP", "D", "caf", 0xe9e7df, "black"),
    ("I", "W", "61", -1104, 2, "แสงไทยวัสดุภัณฑ์", "", "E", "gate", 0xdcdfdd, "blue"),
    ("I", "E", "72", -1150, 1, "", "72 WORKSHOP", "B", "glass", 0xf0ead8, "plain"),
    ("I", "W", "91", -1181, 1, "", "91 NAKORNNAI COFFEE BAR & DRIP", "B", "caf", 0xdfe4e4, "black"),
    ("I", "E", "102", -1221, 2, "", "THE ROO CLASSIC HOMETEL", "D", "glass", 0xe7e2d4, "wood"),
    ("I", "E", "106", -1230, 1, "โกหอม ข้าวหมูแดงในชาม", "", "A", "tea", 0xe0ded4, "red"),
    ("I", "E", "106/1", -1235, 1, "", "CAFE DE ROO", "A", "caf", 0xe6e0d0, "wood"),
    ("I", "E", "110", -1240, 1, "", "THE STAND BREW BAKE", "D", "caf", 0xefece4, "black"),
    ("I", "W", "115", -1236.6, 1, "ดอท.บี ร้านหนังสือ", "dot.b", "P", "book", 0xe9d9d2, "white", dict(w=5.6)),
    ("I", "W", "117", -1243.6, 2, "บ้านนครใน", "BAN NAKHON NAI", "1", "fold", 0xf8f7f2, "none", dict(w=8.0)),
    ("I", "W", "", -1255.0, 2, "บ้านนครใน", "", "H", "fold", 0x3f3a37, "gold", dict(w=8.8, d=9.4)),
    ("I", "W", "119", -1262.2, 1, "", "", "G", "gate", 0xb9b4a6, "none", dict(w=5.2)),
    ("O", "E", "", -1250.6, 2, "", "", "1", "fold", 0xf8f7f2, "none", dict(w=8.0)),
    ("O", "E", "", -1262.4, 2, "บ้านนครใน", "", "2", "fold", 0xe9e5da, "gold", dict(w=11.0, d=9.0, set=4.6)),
    ("I", "E", "116", -1253, 2, "คลื่นงาม", "KLEUN NGAM CAFE & STAY", "7", "caf", 0xf6f5f1, "white", dict(w=8.6)),
    ("I", "E", "", -1275.4, 1, "", "", "D", "gate", 0xefe2b0, "none", dict(w=5.0, fl=1)),
    ("I", "E", "130", -1280.6, 1, "", "", "3", "house", 0xdcd7c8, "none", dict(w=5.4)),
    ("I", "E", "132", -1286.0, 1, "", "", "4", "fold", 0xf0d695, "none", dict(w=5.4)),
    ("I", "E", "136", -1292.0, 1, "", "", "5", "gate", 0xf1efe4, "none", dict(w=5.6, cut=("R", 2.3))),
    ("I", "W", "125", -1279, 1, "บ้านอ้ายเหลียน", "AI LIAN CHINA HOUSE", "0", "sho", 0xf4f0e6, "red", dict(w=6.2)),
    ("I", "E", "", -1306.0, 2, "", "", "6", "house", 0xf5f3ee, "none", dict(w=8.4, cut=("L", 2.6))),
    ("I", "E", "138", -1313, 1, "ก๋วยเตี๋ยวเนื้อนครใน", "", "W", "tea", 0x84705a, "yellow"),
    ("I", "E", "144-146", -1320, 2, "", "LYN'S THE SHANGHAI CAFE", "A", "caf", 0xb9432f, "gold"),
    ("I", "E", "148", -1327, 1, "", "DARK BAR", "B", "glass", 0x3c3b3d, "black"),
    ("I", "E", "152", -1335, 1, "", "325 THE RAMEN SPACE", "D", "caf", 0xe8e4da, "red"),
    ("I", "E", "154", -1340, 1, "", "mr.kanso", "D", "caf", 0xc23b30, "white"),
    ("I", "E", "160-162", -1353, 2, "อยู่", "YU CAFE & HOSTEL", "B", "caf", 0xeeebe2, "black"),
    ("I", "E", "168", -1362, 1, "โนราบ้าน168", "", "W", "tea", 0x7c664f, "gold"),
    ("I", "W", "135", -1311, 1, "ไอติมบ่อยาง", "", "D", "tea", 0xdbe5e4, "blue"),
    ("I", "W", "163", -1378, 3, "", "THE APOTHECARY OF SINGORA", "A", "med", 0xdedbd0, "wood"),
    ("I", "W", "171", -1392, 1, "", "TEMAN CAFE", "D", "caf", 0xe5e3da, "green"),
    ("I", "E", "178", -1390, 1, "", "KIRARA TEAHOUSE", "W", "caf", 0x6a5442, "white"),
    ("I", "E", "196-198", -1431, 2, "บ้านขุนหลวง", "COMEBACK @ BAAN KHUN LUANG", "B", "caf", 0xefe3c2, "wood"),
    ("I", "W", "189", -1432, 1, "", "KOMFICOFFEE", "D", "caf", 0xeceae4, "white"),
    ("I", "E", "206", -1459, 1, "ยินดีสงขลา", "YINDEE SONGKHLA", "B", "sho", 0xd8e2e0, "blue"),
    ("I", "W", "211", -1483, 1, "", "SMOKED CRAFT", "D", "caf", 0x57524c, "black"),
    ("I", "W", "213", -1489, 1, "", "BIANCO นครใน", "D", "glass", 0xf7f6f2, "plain"),
    ("I", "W", "", -1513, 1, "สุกี้ยากี้นครใน", "", "E", "tea", 0xe6e0d2, "red"),
    ("I", "E", "238", -1546, 1, "", "238 INSPIRATION HOUSE", "D", "fold", 0xe9e6dc, "wood"),
    ("I", "W", "237", -1556, 2, "", "NAS NAKORN-NAI ART STREET", "E", "glass", 0xe4e4e0, "black"),
    ("I", "E", "240", -1557, 1, "", "ONG ART CAFE", "B", "caf", 0xe9ddc6, "yellow"),
    ("I", "E", "246", -1564, 1, "ณ ครใน", "NA KARNNAI", "A", "caf", 0xe2ddd2, "wood"),
    ("I", "E", "254", -1592, 2, "บลูสไมล์", "BLUE SMILE CAFE", "D", "caf", 0x5f9ec0, "white"),
    ("I", "W", "259", -1603, 1, "ดาษดื่น", "DASDNN", "A", "sho", 0xd9d6cc, "plain"),
    ("I", "W", "261", -1609, 1, "นูซันตารา", "NUSANTARA", "B", "caf", 0xd3dccb, "green"),
    ("I", "W", "263", -1614, 1, "", "grandpa never drunk alone", "W", "glass", 0x5b4a3c, "black"),
    ("I", "W", "265", -1619, 1, "", "KOMO", "D", "glass", 0x47494c, "white"),
    ("I", "W", "", -1625, 1, "ปังหน้าไก่ สะบัดน้ำมัน", "", "D", "sho", 0xe9dcb4, "yellow"),
    ("I", "W", "275", -1636, 1, "ร้านสกรีนเสื้อสงขลา", "GUDANK ART", "E", "glass", 0xdfe1df, "black"),
    ("I", "E", "", -1655, 2, "ณ นครใน นวดไทย แอนด์ สปา", "THAI MASSAGE & SPA", "B", "fold", 0xe9e0c9, "wood"),
    ("I", "E", "298", -1676, 1, "", "SINGORA BARBER", "D", "glass", 0xe6e6e2, "red"),
    ("I", "E", "294", -1669, 1, "ตัดผมชายหญิง", "KUNG SALON", "E", "glass", 0xe9d5d6, "white"),
    ("O", "E", "2", -1128, 1, "", "GESSO", "D", "glass", 0xf2f0ea, "plain"),
    ("O", "E", "6", -1121, 1, "", "PRAEWA DESSERT CAFE'", "B", "caf", 0xecd9d6, "white"),
    ("O", "E", "", -1102, 1, "ร้านพงศ์บาติก", "PHONG BATIK", "D", "sho", 0xd9e2e4, "blue"),
    ("O", "W", "39", -1200, 2, "", "TITAN PROJECT SPACE", "E", "glass", 0xe5e4df, "black"),
    ("O", "W", "47", -1183, 1, "ปลาอินทรีเค็ม ศรีโพธิ์ทอง", "", "W", "sho", 0x77695a, "yellow"),
    ("O", "E", "", -1194.3, 1, "", "", "D", "gate", 0x8fc3e6, "none", dict(w=6.4)),
    ("O", "E", "10/8", -1203, 2, "ร้านหมออัมพร", "KIN & SIP CAFE", "8", "caf", 0xf8f8f6, "none", dict(w=10.0, d=10.5, cut=("R", 4.2, 1))),
    ("O", "W", "53", -1226, 2, "บ้านนครนอก", "BAAN NAKHON NOK", "B", "fold", 0xf3efe3, "gold"),
    ("O", "E", "10/2", -1219.8, 2, "ก๋วยเตี๋ยวเป็ดตุ๋นยาจีน นครนอก เจ้าเก่า", "", "C", "tea", 0xe6e4dc, "red", dict(w=8.6, d=11.6, cut=("L", 2.4))),
    ("O", "W", "55", -1237, 1, "", "STUDIO 55", "D", "caf", 0xd8dad8, "black"),
    ("O", "W", "61", -1246, 2, "มิสเตอร์ลี", "MR. LEE SEAVIEW RESTAURANT", "A", "tea", 0xe5dfd0, "red"),
    ("O", "W", "", -1256, 1, "", "CAFE DER SEE NAKORNNOK", "B", "caf", 0xd3dfe2, "wood"),
    ("O", "W", "83", -1314, 2, "คาซา เดอ ซี", "CASA DER SEE BOUTIQUE HOUSE", "B", "fold", 0xefe9da, "wood"),
    ("O", "W", "91-93", -1330, 2, "โชติภัณฑ์", "", "B", "gate", 0xe6d9b8, "red"),
    ("O", "W", "107", -1362, 1, "", "SONGKHLA LAGOON BAR", "W", "glass", 0x64574b, "black"),
    ("O", "W", "127", -1404, 2, "", "STORY OF US CAFE RESTAURANT", "B", "caf", 0xeae6dc, "white"),
    ("O", "E", "139", -1417, 1, "", "HEARTMADE CRAFT COFFEE ROASTER", "D", "caf", 0xe6e4dd, "black"),
    ("O", "E", "161", -1489, 1, "", "HONOYAKI IZAKAYA", "W", "caf", 0x4f443b, "red"),
    ("O", "E", "", -1583, 2, "ครัวสองเล นครนอก", "", "D", "tea", 0xdfe6e6, "blue"),
    ("O", "W", "213-215", -1606, 2, "ห้องสมุดยับเอี่ยนฉ่อย", "YUP EAN CHOI LIBRARY", "A", "book", 0xe9e6de, "wood"),
    ("O", "E", "", -1603, 1, "บ้านสงครามโลก", "WORLD WAR HOUSE", "A", "plank", 0xc9c4b8, "plain"),
    ("O", "E", "22", -1612, 1, "", "22 NAKHONNOK LISTENING BAR", "D", "glass", 0x53504c, "black"),
    ("O", "E", "22/2", -1624, 1, "", "THE GOOD MORNING SONGKHLA", "B", "caf", 0xf0e6c4, "white"),
    ("ph", "N", "", -205.0, 1, "ขนมบอก เจ้าเก่า", "", "W", "sho", 0x8b7259, "wood"),
    ("ya", "S", "8", -325.0, 1, "ร้านข้าวแกงนางงาม", "", "D", "tea", 0xe6e2d2, "yellow"),
    ("pa", "S", "10", -330.0, 1, "ปี๊เต๋โกปี๊เตี๊ยม", "PITEH KOPITIAM", "W", "tea", 0x5f7f78, "green"),
]
STREET = dict(N="ถนนนางงาม", I="ถนนนครใน", O="ถนนนครนอก", ya="ถนนยะหริ่ง", no="ถนนหนองจิก", ra="ถนนรามัญ", pa="ถนนปัตตานี", yl="ถนนยะลา", ph="ถนนพัทลุง")

# สีผนังของบ้านทั่วไป: ขาว เทาอมฟ้า เทา น้ำตาล เป็นหลัก แทรกเหลืองอ่อน เขียวอ่อน ฟ้า ชมพูอิฐ (สัดส่วนตามงานศึกษาชุดสีเมืองเก่าสงขลา)
TINT = [(0xf2f0ea, 20), (0xe9e6dc, 14), (0xd3dade, 12), (0xdcdedc, 11), (0xc2c6c5, 9), (0xb2b6b5, 5), (0xe8dcc0, 7), (0xe9d49a, 5), (0xcfdcc8, 5), (0xb7cdd6, 5), (0xe0bfae, 4), (0xb98f6c, 3)]
TIMBER = [(0x86705a, 24), (0x74604c, 22), (0x94806a, 16), (0x6b5a4a, 14), (0x7f8f8a, 8), (0x8fa3a0, 7), (0xa9967c, 9)]
TRIM = [(0xf4f2ec, 60), (0xe6dfcc, 22), (0xcfd3d2, 18)]
DOOR = [(0x6f4a32, 22), (0x8a6244, 16), (0x5c7f78, 11), (0x7fa3a6, 12), (0x4f6b4e, 10), (0x9db8bd, 8), (0x8c3228, 6), (0xb9b2a2, 8), (0x3f5f78, 7)]


LOCK = {27, 80, 195, 257, 302, 348, 397, 1849, 1908, 7480}      # ลำดับอาคารที่ไฟล์อื่นอ้างถึง ห้ามเอาไปใช้ซ้ำ


def opt(i):
    return SHOPS[i][11] if i is not None and len(SHOPS[i]) > 11 else {}


def h01(*k):
    """ตัวเลขสุ่มคงที่ 0-1 จากกุญแจ"""
    import hashlib
    return int.from_bytes(hashlib.md5("|".join(map(str, k)).encode()).digest()[:4], "big") / 2 ** 32


def pick(table, r):
    s = r * sum(w for _, w in table)
    for v, w in table:
        s -= w
        if s < 0:
            return v
    return table[-1][0]


def chain(rows, ids):
    """ต่อแนวถนนหลายท่อนเป็นเส้นเดียว จากเหนือลงใต้ (ถนนเชื่อม: จากตะวันออกไปตะวันตก)"""
    q = shapely.line_merge(shapely.union_all([r["g"] for r in rows if r["id"] in ids]))
    if q.geom_type != "LineString":
        q = max(shapely.get_parts(q), key=lambda g: g.length)
    return q


def ray(p, n, geoms, far):
    """ระยะจากจุด p ไปทาง n จนชนรูปแรก"""
    q = LineString([(p[0] + n[0] * .3, p[1] + n[1] * .3), (p[0] + n[0] * far, p[1] + n[1] * far)]).intersection(geoms)
    return far if q.is_empty else Point(p).distance(q)


def fronts(rows):
    """แนวหน้าตึกของทุกถนน: [(รหัส, ฝั่ง, เส้น, ทิศเข้าหาตึก)]"""
    by = {r["id"]: r for r in rows}
    lines, out = {k: chain(rows, v) for k, v in (MAIN | CROSS).items()}, []
    for k, g in lines.items():
        a, b = g.coords[0], g.coords[-1]
        if (a[1] < b[1]) if k in MAIN else (a[0] < b[0]):
            g = g.reverse()
        lines[k] = g
    void = {k: shapely.union_all([r["g"].buffer(r["w"] / 2 + (PAVE if r["main"] else 1.0), cap_style="flat") for r in rows if not r["foot"] and r["h"] != "steps" and r["id"] not in (MAIN | CROSS)[k] and r["g"].distance(lines[k]) < 12]) for k in lines}
    for k, g in lines.items():
        w = by[(MAIN | CROSS)[k][0]]["w"] / 2 + PAVE
        for side, d in ((("E", w), ("W", -w)) if k in MAIN else (("S", w), ("N", -w))):       # เดินไปทางใต้ ซ้ายมือ = ตะวันออก ; เดินไปทางตะวันตก ซ้ายมือ = ใต้
            f = shapely.offset_curve(g, d, join_style="mitre")
            if (f.coords[0][1] < f.coords[-1][1]) if k in MAIN else (f.coords[0][0] < f.coords[-1][0]):
                f = f.reverse()
            for q in shapely.get_parts(f.intersection(CORE).difference(void[k])):
                if q.length > 3:
                    if (q.coords[0][1] < q.coords[-1][1]) if k in MAIN else (q.coords[0][0] < q.coords[-1][0]):
                        q = q.reverse()
                    out.append((k, side, q))
    return lines, out


def frame(p, q, side_left):
    """จุดกลาง ความกว้าง ทิศที่หน้าตึกหันไป (องศา) ของช่วง p-q"""
    dx, dy = q[0] - p[0], q[1] - p[1]
    n = (-dy, dx) if side_left else (dy, -dx)            # ทิศเข้าหาตึก
    L = float(np.hypot(dx, dy))
    return ((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), L, (n[0] / L, n[1] / L)


def chamfer(o, side, c, arc=0):
    """ตัดมุมแปลงหัวถนนตามภาพถ่ายจริง: เฉียง หรือโค้ง (arc) รัศมี c"""
    a, s = np.radians(o["deg"]), 1 if side == "R" else -1
    v, u = np.array([np.cos(a), np.sin(a)]), np.array([-np.sin(a), np.cos(a)]) * s
    k = np.array([o["x"], o["y"]]) + u * o["w"] / 2
    m = k - u * c - v * c
    edge = [m + v * c * np.cos(t) + u * c * np.sin(t) for t in np.linspace(np.pi / 2, 0, 9)] if arc else [m + u * c, m + v * c]
    return o["g"].difference(Polygon([m + v * (c + 1), k + u + v, m + u * (c + 1), *edge]))


def plan(rows, lake, solid):
    """แบ่งแปลงทั้งหมด -> [dict(g, x, y, deg, w, d, ...)] และที่ตั้งพิเศษ"""
    lines, F = fronts(rows)
    face = {True: shapely.union_all([q for k, _, q in F if k in MAIN]), False: shapely.union_all([q for k, _, q in F if k in CROSS])}     # นับเฉพาะแถวที่ขนานกัน
    roads = shapely.union_all([r["g"].buffer(r["w"] / 2 + .8) for r in rows if not r["foot"] and ZONE.intersects(r["g"])])
    lots, sites, tree, opens, lane = [], {}, [], [], []
    hold, beside = shapely.union_all([*HOLD, *solid]), set()

    def rect(p, q, left, d0, tag, back=0.0):
        c, L, n = frame(p, q, left)
        if back:                                         # ตึกร่นจากแนวถนน: กันลานหน้าไว้ให้
            g = Polygon([p, q, (q[0] + n[0] * back, q[1] + n[1] * back), (p[0] + n[0] * back, p[1] + n[1] * back)])
            opens.append(g)
            tree.append(g.buffer(-.03))
            p, q = [(z[0] + n[0] * back, z[1] + n[1] * back) for z in (p, q)]
            c, L, n = frame(p, q, left)
        us = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]
        d = d0
        for t in (-.42, 0, .42):
            o = (c[0] + us[0] * L * t, c[1] + us[1] * L * t)
            D = ray(o, n, face[tag[:-1] in MAIN if tag not in SITE else SITE[tag][0] in MAIN], 60)
            if D < 60:
                d = min(d, D / 2 - .15 if D > 15 else D - 4)
            d = min(d, ray(o, n, lake, 60) - 1.2, ray(o, n, hold, 60) - .1)
        for _ in range(90):
            L = float(np.hypot(q[0] - p[0], q[1] - p[1]))
            g = Polygon([p, q, (q[0] + n[0] * d, q[1] + n[1] * d), (p[0] + n[0] * d, p[1] + n[1] * d)]) if d > 4.5 and L > 2.9 else None
            if g is None:
                return None
            bad = [z for z in [shapely.intersection(g, roads)] if z.area > .3] + [z for t in tree if t.distance(g) < .1 and not (id(t) in beside) for z in [shapely.intersection(g, t)] if z.area > .15]
            if not bad:
                break
            e = [(x - p[0]) * us[0] + (y - p[1]) * us[1] for z in bad for x, y in shapely.get_coordinates(z)]
            if max(e) < .45 * L:                         # ติดถนนหรือตึกอื่นแค่มุมเดียว: ขยับผนังข้างนั้น ไม่ใช่ทำให้ตึกตื้นลง
                p = (p[0] + us[0] * .2, p[1] + us[1] * .2)
            elif min(e) > .55 * L:
                q = (q[0] - us[0] * .2, q[1] - us[1] * .2)
            else:
                d -= .5
        else:
            return None
        c, L, n = frame(p, q, left)
        o = dict(tag="retail", g=shapely.make_valid(g), x=c[0], y=c[1], deg=float(np.degrees(np.arctan2(-n[1], -n[0]))), w=L, d=d, at=tag)
        tree.append(o["g"].buffer(-.03))
        beside.clear()
        beside.add(id(tree[-1]))                         # หลังถัดไปในแถวเดียวกันแบ่งผนังร่วมกับหลังนี้ (แนวถนนโค้งเล็กน้อย ด้านหลังเกยกันได้)
        return o

    used = []

    def along(k, q, mid, slack=1.0):
        """ระยะบนแนวหน้าตึก q ที่พิกัดแกนหลัก = mid (None = อยู่นอกช่วง)"""
        c = [-p[1 if k in MAIN else 0] for p in q.coords]
        return float(np.interp(-mid, c, [q.project(Point(p)) for p in q.coords])) if c[0] - slack <= -mid <= c[-1] + slack else None

    def strip(q, a, b, left, d):
        p, r = q.interpolate(a).coords[0], q.interpolate(b).coords[0]
        n = frame(p, r, left)[2]
        return Polygon([p, r, (r[0] + n[0] * d, r[1] + n[1] * d), (p[0] + n[0] * d, p[1] + n[1] * d)])
    for k, side, q in F:                                 # ที่โล่ง: ไม่สร้างตึกปิดหน้า (คาบสองท่อนได้เมื่อมีทางเข้าคั่น)
        for st, sd, mid, w, d in OPEN.values():
            if (st, sd) == (k, side):
                c = [-p[1 if k in MAIN else 0] for p in q.coords]
                lo, hi = max(c[0], -mid - w / 2), min(c[-1], -mid + w / 2)
                if hi - lo > .5:
                    a, b = along(k, q, -lo), along(k, q, -hi)
                    used.append((id(q), a, b))
                    opens.append(strip(q, a, b, side in "ES", d))
        if (k, side) == LANE[:2] and (t := along(k, q, LANE[2])) is not None:
            p = q.interpolate(t).coords[0]
            _, _, n = frame(q.interpolate(t - 1).coords[0], q.interpolate(t + 1).coords[0], side in "ES")
            far = min((g for m in F if m[:2] == LANE[4:] for g in [m[2]]), key=lambda g: g.distance(Point(p)))
            hit = LineString([p, (p[0] + n[0] * 60, p[1] + n[1] * 60)]).intersection(far)
            z = shapely.get_coordinates(hit)[0]
            lane.append((p, tuple(z)))
            g = LineString([(p[0] - n[0], p[1] - n[1]), (z[0] + n[0], z[1] + n[1])]).buffer(LANE[3] / 2, cap_style="flat")
            opens.append(g)
            tree.append(g)
            used.append((id(q), t - LANE[3] / 2, t + LANE[3] / 2))
            u = far.project(Point(z))
            used.append((id(far), u - LANE[3] / 2, u + LANE[3] / 2))
    for k, side, q in F:                                 # ที่ตั้งพิเศษ
        left = side in "ES"
        for nm, (st, sd, mid, w, d) in SITE.items():
            if (st, sd) != (k, side) or nm in sites:
                continue
            t = along(k, q, mid)
            if t is None:
                continue
            a, b = max(0, t - w / 2), min(q.length, t + w / 2)
            o = rect(q.interpolate(a).coords[0], q.interpolate(b).coords[0], left, d, nm)
            if o:
                sites[nm] = o
                used.append((id(q), a, b))
    missed = []
    for order in (MAIN, CROSS):
        for k, side, q in F:
            if k not in order:
                continue
            left, ax = side in "ES", 1 if k in MAIN else 0
            spans, at = [], 0.0
            for a, b in sorted((a, b) for i, a, b in used if i == id(q)):
                spans.append((at, a))
                at = b
            spans.append((at, q.length))
            s = [q.project(Point(p)) for p in q.coords]
            for a, b in spans:
                if b - a < 3.2:
                    continue
                mine = []
                for i, z in enumerate(SHOPS):
                    if (z[0], z[1]) == (k, side):
                        lo, hi = -q.interpolate(a).coords[0][ax], -q.interpolate(b).coords[0][ax]
                        if lo - 2 <= -z[3] <= hi + 2:
                            mine.append((float(np.interp(-z[3], [-p[ax] for p in q.coords], s)), i))
                mine.sort()
                W = [min(opt(i).get("w", 4.5 * SHOPS[i][4] + (.4 if SHOPS[i][4] == 1 else 0)), b - a) for _, i in mine]
                if sum(W) > b - a:
                    W = [w * (b - a) / sum(W) for w in W]
                C0 = [t for t, _ in mine]
                for _ in range(60):                      # ดันร้านที่ชิดกันเกินไปออกจากกัน
                    for j in range(len(C0)):
                        C0[j] = min(max(C0[j], a + W[j] / 2), b - W[j] / 2)
                    for j in range(len(C0) - 1):
                        o = (W[j] + W[j + 1]) / 2 - (C0[j + 1] - C0[j])
                        if o > 0:
                            C0[j] -= o / 2
                            C0[j + 1] += o / 2
                cut, at = [], a
                for j, (t, i) in enumerate(mine):
                    cut.append((at, C0[j] - W[j] / 2, None))
                    cut.append((C0[j] - W[j] / 2, C0[j] + W[j] / 2, i))
                    at = C0[j] + W[j] / 2
                cut.append((at, b, None))
                fine = []
                for u0, u1, i in cut:
                    if i is not None:
                        fine.append([u0, u1, i])
                    elif u1 - u0 < 2.7:                  # เศษแคบ: แบ่งให้หลังข้าง ๆ
                        if fine:
                            fine[-1][1] = u1
                        elif u1 - u0 > .02:
                            fine.append([u0, u1, -9])
                    else:
                        n = max(1, round((u1 - u0) / 4.5))
                        fine += [[u0 + (u1 - u0) * m / n, u0 + (u1 - u0) * (m + 1) / n, None] for m in range(n)]
                if len(fine) > 1 and fine[0][2] == -9:
                    fine[1][0] = fine[0][0]
                    fine.pop(0)
                beside.clear()
                for u0, u1, i in fine:
                    if i == -9 or u1 - u0 < 2.5:
                        continue
                    o = rect(q.interpolate(max(u0, 0)).coords[0], q.interpolate(u1).coords[0], left, opt(i).get("d", (15.0 if k in MAIN else 12.0) - 2.2 * h01(k, side, round(u0), "d")), k + side, opt(i).get("set", 0))
                    if o is None:
                        if i is not None:
                            missed.append(SHOPS[i][5] or SHOPS[i][6] or SHOPS[i][7])
                        beside.clear()
                        continue
                    if "cut" in opt(i):
                        o["g"] = chamfer(o, *opt(i)["cut"])
                    o.update(shop=i, s0=u0, s1=u1, line=id(q))
                    lots.append(o)
    return lines, lots, sites, missed, opens, lane


def dress(lots, before):
    """แบบตึก จำนวนชั้น ความสูง สี ของแต่ละแปลง: บ้านทั่วไปสร้างเป็นชุด 2-5 คูหาเหมือนกัน"""
    tree = shapely.STRtree([b["g"] for b in before])
    grp, last = None, None
    for n, o in enumerate(lots):
        near = [(shapely.intersection(before[j]["g"], o["g"]).area, j) for j in tree.query(o["g"])]
        b = before[max(near)[1]] if near and max(near)[0] > 6 else None
        real = (b["lv"] or (round((b["h"] - .4) / 3.3) if b["h"] else None)) if b else None
        key = f"{o['at']}{o['x']:.0f},{o['y']:.0f}"
        st = o["at"][:-1]
        joined = last is not None and last["line"] == o["line"] and abs(last["s1"] - o["s0"]) < .05
        if o["shop"] is None:
            if grp is None or grp["left"] <= 0 or not joined:
                r, big = h01(key, "st"), (real or 2) >= 3
                kind = "E" if big and r < .62 else pick([("A", 34 if st in "IO" else 26), ("B", 17), ("W", 20 if st == "N" else 15), ("D", 24), ("E", 7)], h01(key, "k"))
                fl = min(4, max(3, real or 3)) if kind == "E" and big else 1 if kind in "AW" and (real == 1 or h01(key, "f") < .10) else 2
                grp = dict(left=pick([(1, 12), (2, 26), (3, 26), (4, 20), (5, 16)], h01(key, "n")), kind=kind, fl=fl, seed=key, trim=pick(TRIM, h01(key, "t")), up=int(h01(key, "u") * 4), dh=h01(key, "h"))
                grp["col"] = pick(TIMBER if kind == "W" else TINT, h01(key, "c"))
                first = True
            else:
                first = False
            grp["left"] -= 1
            same = h01(key, "same") < .55
            col = grp["col"] if same else pick(TIMBER if grp["kind"] == "W" else TINT, h01(key, "c2"))
            r = h01(key, "door")
            door = {"A": [("fold", 38), ("house", 30), ("plank", 14), ("gate", 18)], "B": [("fold", 48), ("gate", 28), ("house", 24)], "W": [("fold", 54), ("plank", 28), ("gate", 18)], "D": [("gate", 52), ("fold", 26), ("roll", 22)], "E": [("gate", 44), ("roll", 56)]}[grp["kind"]]
            o.update(kind=grp["kind"], fl=grp["fl"], col=col, trim=grp["trim"], up=grp["up"], dh=grp["dh"], door=pick(door, r), dc=pick(DOOR, h01(key, "dc") if not same else h01(grp["seed"], "dc")), first=first)
        else:
            z = SHOPS[o["shop"]]
            grp = None
            kind = z[7]
            fl = {"1": 3, "3": 3, "6": 3, "7": 4, "9": 3, "E": 3, "H": 1, "G": 3}.get(kind, 2)
            fl = opt(o["shop"]).get("fl", fl)
            o.update(kind=kind, fl=fl, col=z[9], trim=pick(TRIM, h01(key, "t")), up=int(h01(key, "u") * 4), dh=h01(key, "h"), door=z[8], dc=pick(DOOR, h01(key, "dc")), first=True)
        base = {"A": (3.25, 2.75), "B": (3.85, 3.6), "W": (3.05, 2.7), "D": (3.7, 3.35), "E": (3.8, 3.25), "1": (4.3, 3.9), "2": (3.0, 2.6), "3": (3.9, 3.75), "4": (3.9, 4.1), "5": (3.4, 2.9), "6": (3.7, 3.5), "7": (4.0, 3.6), "8": (4.2, 3.9), "9": (3.6, 3.2), "0": (3.9, 3.7), "P": (3.9, 3.6), "H": (3.1, 0), "C": (3.5, 2.9), "G": (3.5, 2.65)}[o["kind"]]
        if o["kind"] in "0123456789PHCG":                   # ปั้นตามภาพถ่าย: ใช้ความสูงที่กำหนดพอดี
            o["dh"] = 0
        o["gh"] = base[0] + .35 * o["dh"]
        o["h"] = o["gh"] + (o["fl"] - 1) * (base[1] + .3 * o["dh"]) + (.55 if o["fl"] == 1 else 0)
        o["seed"] = int(h01(key, "seed") * 997)
        last = o
    return lots


def hole(i):
    """ลำดับที่ว่าง (ไม่มีอาคาร)"""
    return dict(id=f"void/{i}", g=box(-9000 - i, -9000, -8999 - i, -8999), tag="yes", lv=1, name="", en="", src="osm", h=None)


def rebuild(blds, rows, lake):
    """แทนอาคารเดิมตามแนวถนนด้วยแปลงตึกแถว โดยไม่ให้ลำดับของอาคารอื่นเลื่อน -> (อาคารใหม่, แปลง, ที่ตั้งพิเศษ)"""
    keep = [b["g"] for b in blds if b.get("role")]
    lines, lots, sites, missed, opens, lane = plan(rows, lake, keep)
    before = [b for b in blds if b["g"].intersects(ZONE)]
    dress(lots, before)
    area = shapely.union_all([o["g"] for o in lots] + [o["g"] for o in sites.values()] + opens)
    front = shapely.union_all([r["g"].buffer(r["w"] / 2 + PAVE + .2, cap_style="flat") for r in rows if r["id"] in sum(list(MAIN.values()) + list(CROSS.values()), []) and not r["foot"]]).intersection(CORE)
    wide, free, out, extra, n = area.buffer(.3, join_style="mitre").union(front), [], list(blds), [], dict(gone=0, cut=0)
    for i, b in enumerate(blds):
        if b.get("role") or not b["g"].intersects(wide) or any(h.contains(b["g"].centroid) for h in HOLD) or not ZONE.contains(b["g"].centroid):
            continue
        rest = [p for p in polygons(b["g"].difference(wide).buffer(-1.1, join_style="mitre").buffer(1.1, join_style="mitre")) if p.area > 24] if b["g"].intersection(wide).area > .5 else [b["g"]]
        if b["g"].intersection(wide).area <= .5:
            continue
        rest.sort(key=lambda p: -p.area)
        if not rest or rest[0].area < .22 * b["g"].area:
            out[i] = None
            free.append(i)
            n["gone"] += 1
            if i in LOCK:
                out[i] = hole(i)
                free.pop()
            continue
        out[i] = {**b, "g": rest[0]}
        extra += [{**b, "id": f"{b['id']}#r{m}", "g": p} for m, p in enumerate(rest[1:])]
        n["cut"] += 1
    new = [dict(id=f"lot/{o['at']}/{o['x']:.1f},{o['y']:.1f}", g=o["g"], tag="retail", lv=o["fl"], name="", en="", src="osm", h=None, lot=o) for o in lots]
    new += extra
    for i in free:
        out[i] = new.pop(0) if new else hole(i)
    out += new
    pickle.dump((lane, {k: {q: o[q] for q in ("x", "y", "deg", "w", "d")} for k, o in sites.items()}), open(C.BUILD / "sites.pkl", "wb"))
    print("ตึกแถวเมืองเก่า", len(lots), "แปลง ร้านจริง", sum(o["shop"] is not None for o in lots), "ที่ตั้งพิเศษ", list(sites), "อาคารเดิม", n, "วางร้านไม่ได้", missed)
    return out, lots, sites


def name_roads(rows):
    """ใส่ชื่อถนนและปรับความกว้างของถนนในย่านเมืองเก่า"""
    ids = set(sum(MAIN.values(), []))
    more = set(sum(CROSS.values(), []))
    for r in rows:
        if r["id"] in NAMES:
            r["name"], r["main"] = NAMES[r["id"]], True
        if r["id"] in ids:
            r["w"], r["major"], r["main"] = WIDE, False, True
        elif r["id"] in more:
            r["w"], r["main"] = min(max(r["w"], 5.4), 6.0), True


def write(blds):
    """muay/js/sk/rows.js: [ลำดับอาคาร, x, y, ทิศ, กว้าง, ลึก, แบบ, ชั้น, สูงชั้นล่าง, สูงชายคา, สีผนัง, สีขอบ, สีประตู, หน้าร้าน, แบบชั้นบน, สุ่ม, หัวแถว, ร้าน]"""
    f = lambda v, n=2: round(float(v), n)
    rows, shops, (lane, sites) = [], [], pickle.load(open(C.BUILD / "sites.pkl", "rb"))
    for k, b in enumerate(blds):
        o = b.get("lot")
        if not o:
            continue
        s = -1
        if o["shop"] is not None:
            z = SHOPS[o["shop"]]
            s = len(shops)
            shops.append([z[2], z[5], z[6], z[10], STREET[z[0]]])
        rows.append([k, f(o["x"]), f(o["y"]), f(o["deg"], 1), f(o["w"]), f(o["d"], 1), o["kind"], o["fl"], f(o["gh"]), f(o["h"]), o["col"], o["trim"], o["dc"], o["door"], o["up"], o["seed"], int(o["first"]), s])
    t = "// สร้างโดย scripts/36_songkhla_rows.py อย่าแก้ด้วยมือ\n// แปลงตึกแถว: [ลำดับอาคาร, x, y, ทิศ, กว้าง, ลึก, แบบ, ชั้น, สูงชั้นล่าง, สูงชายคา, สีผนัง, สีขอบ, สีประตู, หน้าร้าน, แบบชั้นบน, สุ่ม, หัวแถว, ร้าน]\n"
    t += "export const ROWS = [\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n];\n"
    t += "// ร้านจริง: [เลขที่, ชื่อไทย, ชื่ออังกฤษ, ป้าย, ถนน]\nexport const SHOPS = [\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in shops) + "\n];\n"
    t += "// ที่ตั้งศาลเจ้าและอาคารพิเศษ: [x, y, ทิศ, กว้าง, ลึก]\nexport const PLOTS = " + json.dumps({k: [f(o["x"]), f(o["y"]), f(o["deg"], 1), f(o["w"]), f(o["d"], 1)] for k, o in sites.items()} | BACK) + ";\n"
    t += "// ซอยลับ: ปากซอยฝั่งถนนนครใน -> ฝั่งถนนนครนอก (กว้าง ม.)\nexport const LANE = " + json.dumps([[f(v) for p in lane[0] for v in p], LANE[3]]) + ";\n"
    (C.HERE / "muay" / "js" / "sk" / "rows.js").write_text(t, encoding="utf-8")
    print("rows.js", len(rows), "แปลง", len(shops), "ร้าน", round(len(t.encode()) / 1000), "KB")


if __name__ == "__main__":
    from PIL import Image, ImageDraw
    first = pickle.load(open(C.BUILD / "s0.pkl", "rb"))
    blds, rows, lake = first
    name_roads(rows)
    out, lots, sites = rebuild(blds, rows, lake)
    x0, y0, x1, y1 = [float(v) for v in sys.argv[2].split(",")] if len(sys.argv) > 2 else ZONE.bounds
    k = float(sys.argv[3]) if len(sys.argv) > 3 else 2.4
    im = Image.new("RGB", (int((x1 - x0) * k), int((y1 - y0) * k)), "#f4f4ef")
    g = ImageDraw.Draw(im)
    P = lambda c: [((x - x0) * k, (y1 - y) * k) for x, y in c]
    for r in rows:
        if r["g"].intersects(ZONE) and not r["foot"]:
            for p in polygons(r["g"].buffer(r["w"] / 2)):
                g.polygon(P(p.exterior.coords), fill="#c9ccd2")
    for b in out:
        if b["g"].intersects(ZONE):
            for p in polygons(b["g"]):
                c = {"A": "#d9b48a", "B": "#a9cfe0", "W": "#8a6a4e", "D": "#d6d6c4", "E": "#b9b9c9"}.get(b["lot"]["kind"], "#f07070") if b.get("lot") else "#e9e2d8"
                g.polygon(P(p.exterior.coords), fill=c, outline="#d01020" if b.get("lot") and b["lot"]["shop"] is not None else "#8a7a6a")
    for nm, o in sites.items():
        g.polygon(P(o["g"].exterior.coords), fill="#e04030")
    im.save(sys.argv[1])
