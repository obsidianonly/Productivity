"""ป้ายร้านจริงของเมืองสงขลาสำหรับเกมมวย (ใช้วิธีเดียวกับ 21_muay_shops.py เปลี่ยนแค่ชื่อถนนและคำที่ต้องตัดทิ้ง)

ใช้:  CM3D_CITY=songkhla python 24_songkhla_shops.py        ผล: muay/sk/data/shops.json
แหล่ง: OpenStreetMap และ Overture Maps Places (ดาวน์โหลดโดย 01_fetch_data.py)
"""
import json
import re
from importlib import import_module

import config as C

assert C.CITY == "songkhla", "ต้องตั้ง CM3D_CITY=songkhla"
M = import_module("21_muay_shops")
M.GAME, M.OUT = C.HERE / "muay" / "sk" / "data", C.HERE / "muay" / "sk" / "data" / "shops.json"
M.EDGE, M.PLACES = (-1200, -2090, 1140, 970), "place.parquet"
M.ROADS = [(r"ไทร ?บุรี|sai ?bh?uri", "ไทรบุรี"), (r"ทะเลหลวง|tha?le ?lua?ng", "ทะเลหลวง|Thaleluang"), (r"นครนอก|nakh?o?r?n ?no[kr]", "นครนอก"), (r"นครใน|nakh?o?r?n ?nai", "นครใน"),
           (r"รามวิถี|ra+m ?w?v?[iw]t", "รามวิถี"), (r"นางงาม|na+ng ?nga+m", "นางงาม|Nang N"), (r"สระเกษ|sa ?ket", "สระเกษ|Saket"), (r"ศรี ?สุดา|sri? ?suda", "Si Suda"), (r"พัทลุง|phatth?a?lung", "พัทลุง"),
           (r"ชัย(-|ถ\.| )?เพชร", "ชัย-เพชรมงคล"), (r"ชัยมงคล|chai ?mong", "ชัยมงคล"), (r"ร?า?ช? ?ดํ?ำ? ?าเนินนอก|ราชดำเนินนอก|ราชดําเนินนอก|dam ?no[oe]+n ?nok", "ราชดำเนินนอก"),
           (r"ราชดำเนิน|ราชดําเนิน|dam ?n[oe]+r?n", "ราชดำเนิน"), (r"สะเดา|sadao", "สะเดา|Sadao"), (r"ชลาทัศน์|cha?la ?th?at", "ชลาทัศน์"), (r"ปละท่า|pla ?tha", "ปละท่า"), (r"รามัญ|ramun|raman\b", "รามัญ"),
           (r"เพ็?ชรคีรี|พชรคีรี|petch?kh?iri|phetkh", "พชรคีรี"), (r"ไทรงาม|sai ?ngam", "ไทรงาม"), (r"นาสาร|nasan", "นาสาร"), (r"ไชยา|chaiya", "ไชยา"), (r"แหล่งพระราม|laeng", "แหล่งพระราม"),
           (r"ริมทางรถไฟ|rim ?tha?ng", "ริมทางรถไฟ"), (r"ชายเขา|chai ?kh?ao", "ชายเขา"), (r"หนองจิก|nong ?chik", "หนองจิก"), (r"สุขุม|sukhum(?!v)", "สุขุม"), (r"ยะลา|yala", "Yala"), (r"กำแพงเพชร|k[ah]?a?mpha?e?ng", "Kampeng"),
           (r"ลูกเสือ|luk ?suea", "ลูกเสือ"), (r"แหลมสน|laem ?son", "แหลมสน"), (r"พูนสุข", "พูนสุข")]
M.AWAY = re.compile(r"ราษ[ฎฏ]?ร?์? ?อุทิศ|ราษอุทิศ|ratt?ha?[- ]?u|กาญจน|kan[jc]h?ana|เตาหลวง|เตาอิฐ|สงขลาบุรี|ติณสูลานนท์ ?ถ|เก้าแสน|เก้าเส้ง|สามัคคีสุข|บริรักษ์|เขารูปช้าง|khao ?ru|สวนหมาก|น้ำกระจาย|พะวง|phawong|เกาะแต้ว|เกาะยอ|สิงหนคร|singha|"
                    r"หาดใหญ่|hat ?yai|khaosan|samrong|สำโรง|เพชรเกษม|วุฒิภูมิ|สามสิบเมตร|ท่าสะอ้าน|สทิงพระ|ระโนด|เทศบาล ?\d|บ่อยาง ?ซอย ?\d\d", re.I)
KEEP = r"(?!.*(โรงแรม|hotel|cafe|คาเฟ่|กาแฟ|ร้าน))"
M.BAD = re.compile(r"^(วัด|wat |ถนน|ซอย|จังหวัด|อำเภอ|ตำบล|ชุมชน|หาด|สวน|เกาะ|แหลม|เขา|นาย |นาง |songkh?la$|สงขลา$|home$|อ\.|ต\.|มัสยิด|ศาล)|น้ำตก|waterfall|สนามบิน|airport|อุทยาน|national park|เทศบาล|อบจ|อบต|"
                   r"temple|mosque|มัสยิด|cannabis|กัญชา|\bweed|ganja|420\b|thc|dispensary|\bbud(s|z)?\b|vape|บุหรี่|พอต|kush|หาดใหญ่|hat ?yai|hatyai|สิงหนคร|จะนะ|นาทวี|สะเดา|ปาดัง|เกาะยอ|ระโนด|สทิงพระ|รัตภูมิ|พัทลุง|ปัตตานี|ยะลา|เขารูปช้าง|บิ๊กซี|big ?c$|"
                   r"walking ?street|ถนนคนเดิน|ขายส่ง|รับซื้อ|รับเหมา|ราคา|บาท|ให้เช่า|บ้านเช่า|เช่าบ้าน|คอนโด|condo|ออนไลน์|online|\.com|www|http|@|#|escort|sexy|adult|shooting|ปืน|พระเครื่อง|หวย|ลอตเตอรี่|เงินด่วน|เงินกู้|"
                   r"โรงเรียน(?!สอน)|วิทยาลัย|มหาวิทยาลัย|university|college|คณะ|ภาควิชา|สาขาวิชา|สำนักงาน|สนง|ศูนย์ราชการ|สถานี|กองกำกับ|กองบัญชา|ตำรวจ|police|ทหาร|ฐานทัพ|ทัพเรือ|navy|มูลนิธิ|สมาคม|พรรค|ศาลจังหวัด|ศาลแขวง|อุทธรณ์|embassy|consulate|สถานกงสุล|"
                   r"บริจาค|โรงพยาบาล(?!สัตว์)|hospital|เรือนจำ|ด่าน|ท่าเรือ|สหกรณ์|การไฟฟ้า|การประปา|zoo|สวนสัตว์|ห้องเช่า|หอพัก.*ว่าง|fan ?club|กลุ่ม|รวมพล|ศิษย์เก่า|test\b|closed|ปิดกิจการ|ย้าย|แผนก|career at|^ตลาด|market$|นางเงือก|mermaid statue|samila beach$|"
                   r"tinsulanon|ติณสูลานนท์|old town$|เมืองเก่า$|ย่านเมืองเก่า|street ?art|^(gym|hotel|bar|restaurant|coffee|cafe|shop|ร้านค้า|ร้านอาหาร|บ้าน|ที่บ้าน|บ้านเรา|บ้านฉัน|office|รพ|มงคล|bike|วชิรา ซ.*|ห้องนอน.*|my home.*|ออฟฟิศ.*)$|ห้องนอน|บนเตียง|วชิรา|เก้าแสน|โรงบาล|จิตเวช|^บริษัท|จำกัด$|co\.?,? ?ltd", re.I)
M.GENERIC = re.compile(r"songkh?la|สงขลา|old ?(town|city)|เมืองเก่า|thailand|samila|สมิหลา|hostel|hotel|boutique|restaurant|coffee|cafe|café|คาเฟ่|กาแฟ|massage|นวด|spa|bar|and|the|ร้าน(อาหาร)?|โรงแรม|house|branch|สาขา|co\.?,? ?ltd\.?", re.I)
M.MOVE, tidy = {}, M.tidy
M.tidy = lambda s: "7-Eleven" if "เซเว่น" in (s or "") else tidy(s)


class Bays(M.Bays):
    """ชื่อถนนบางสายในแผนที่เป็นภาษาอังกฤษ: ให้หนึ่งชื่อจับได้หลายแบบ"""

    def __init__(self):
        import shapely
        names, M.ROADS = M.ROADS, []
        super().__init__()
        M.ROADS = names
        for _, n in names:
            every = [(g, s) for g, s in self.roads if any(k in s for k in n.split("|"))]
            self.named[n] = (shapely.union_all([g for g, s in every if not re.search(r"ซอย|soi|\d", s, re.I)]), shapely.union_all([g for g, _ in every]))


    def free(self, j):
        """ตึกแถวเมืองเก่ามีป้ายจากตารางร้านจริงใน 36_songkhla_rows.py แล้ว: ไม่ติดป้ายซ้ำ"""
        return j not in self.used and self.bay[j][0] not in LOTS


ROWS = json.loads((C.HERE / "muay" / "js" / "sk" / "rows.js").read_text(encoding="utf-8").split("export const ROWS = ")[1].split(";\n")[0])
LOTS, merge = {r[0] for r in ROWS}, M.merge


def outside(osm, ov):
    """ตัดร้านที่อยู่ตรงแปลงตึกแถวเมืองเก่าออก (ตารางร้านจริงมีครบแล้ว)"""
    import numpy as np
    from shapely import STRtree
    from shapely.geometry import Polygon
    g = []
    for _, x, y, deg, w, d, *_ in ROWS:
        a = np.radians(deg)
        v, u = (np.cos(a), np.sin(a)), (-np.sin(a), np.cos(a))
        g.append(Polygon([(x + u[0] * p + v[0] * q, y + u[1] * p + v[1] * q) for p, q in ((-w / 2, 0), (w / 2, 0), (w / 2, -d), (-w / 2, -d))]))
    t, n = STRtree(g), len(osm) + len(ov)
    osm, ov = ([q for q in L if not len(t.query(q["p"], predicate="dwithin", distance=8))] for L in (osm, ov))
    print("ตัดรายการที่อยู่ในแปลงตึกแถวเมืองเก่า", n - len(osm) - len(ov))
    return merge(osm, ov)


M.merge = outside
M.Bays, ROADS = Bays, M.ROADS
if __name__ == "__main__":
    b = Bays()
    M.ROADS = [(q, n) for q, n in ROADS if not b.named[n][1].is_empty]            # ถนนที่แผนที่ไม่ได้ลงชื่อ ใช้แค่พิกัดร้าน
    print("ถนนที่ไม่พบในแผนที่", [n for _, n in ROADS if b.named[n][1].is_empty])
    M.Bays = lambda: b
    M.main()
