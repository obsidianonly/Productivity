"""ชื่อร้านและที่พักในเกมมวยให้ตรงกับปัจจุบัน

รวมสองแหล่ง: OpenStreetMap (ตำแหน่งแม่น แต่บางร้านปิดไปแล้ว) กับ Overture Maps Places (ชื่อใหม่กว่า แต่ตำแหน่งคลาดได้)
ใช้:  python 21_muay_shops.py fetch     ดึง Overture เฉพาะกรอบคูเมืองลง data/overture/places.parquet
      python 21_muay_shops.py           สร้าง muay/data/shops.json (ไม่แตะข้อมูลของเกมเดิน)
แถวป้าย: [ชื่อ, อาคาร, ผนัง, ช่อง 4 ม., หมวด]  แถวแบบอาคาร: [อาคาร, แบบใหม่]
"""
import collections
import difflib
import io
import json
import re
import sys
import unicodedata
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

import numpy as np
import shapely

import config as C
from geo import load_osm, to_local

REL, BUCKET = "2026-12-16.0", "https://overturemaps-us-west-2.s3.amazonaws.com/"
BOX = (98.972, 18.774, 99.002, 18.802)
GAME, OUT = C.HERE / "game" / "data", C.HERE / "muay" / "data" / "shops.json"
EDGE, PLACES, OLD = (-900, -860, 900, 860), "places.parquet", "signs.json"         # กรอบพื้นที่ (เมืองอื่นตั้งค่าทับได้ ดู 24_songkhla_shops.py)
SHOP, HOUSE, WOOD, HOTEL, APART, SCHOOL, SHED, OPEN, FAR, KUTI, HALL = range(11)


# ------------------------------------------------------------------ ดึงข้อมูล (อ่านเฉพาะช่วงไฟล์ที่ทับกรอบ)
def get(url, span=None):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"Range": "bytes=" + span} if span else {}), timeout=90) as r:
                return r.read(), r.headers.get("Content-Range")
        except OSError:
            if k == 3:
                raise


class Remote(io.RawIOBase):
    def __init__(self, url):
        self.url, self.pos = url, 0
        d, c = get(url, "-400000")
        self.size, self.parts = int(c.split("/")[1]), [(int(c.split()[1].split("-")[0]), d)]

    def load(self, a, b):
        self.parts.append((a, get(self.url, f"{a}-{b - 1}")[0]))

    def readable(self):
        return True

    def seekable(self):
        return True

    def tell(self):
        return self.pos

    def seek(self, o, w=0):
        self.pos = o + (0, self.pos, self.size)[w]
        return self.pos

    def readinto(self, buf):
        n = min(len(buf), self.size - self.pos)
        if n <= 0:
            return 0
        h = next((p for p in self.parts if p[0] <= self.pos and self.pos + n <= p[0] + len(p[1])), None)
        if h is None:
            self.load(self.pos, self.pos + n)
            h = self.parts[-1]
        k = self.pos - h[0]
        buf[:n] = h[1][k:k + n]
        self.pos += n
        return n


def fetch():
    import concurrent.futures as cf

    import pyarrow as pa
    import pyarrow.compute as pc
    import pyarrow.parquet as pq
    W, S, E, N = BOX
    x = ET.fromstring(get(f"{BUCKET}?list-type=2&prefix=release/{REL}/theme=places/type=place/")[0])
    ns = {"a": x.tag[1:].split("}")[0]}
    keys = [k.findtext("a:Key", "", ns) for k in x.findall("a:Contents", ns)]

    def one(key):
        f = Remote(BUCKET + urllib.parse.quote(key))
        pf = pq.ParquetFile(f)
        md = pf.metadata
        nm = [md.schema.column(i).path for i in range(md.num_columns)]
        ix, hit = [nm.index("bbox." + k) for k in ("xmin", "ymin", "xmax", "ymax")], []
        for g in range(md.num_row_groups):
            rg = md.row_group(g)
            a, b, c, d = (rg.column(i).statistics for i in ix)
            if a.min < E and c.max > W and b.min < N and d.max > S:
                hit.append(g)
                cs = [rg.column(i) for i in range(rg.num_columns)]
                p = min(q.dictionary_page_offset or q.data_page_offset for q in cs)
                f.load(p, p + sum(q.total_compressed_size for q in cs))
        if not hit:
            return None
        t = pf.read_row_groups(hit)
        b = {k: pc.struct_field(t["bbox"], k) for k in ("xmin", "ymin", "xmax", "ymax")}
        return t.filter(pc.and_(pc.and_(pc.greater(b["xmax"], W), pc.less(b["xmin"], E)), pc.and_(pc.greater(b["ymax"], S), pc.less(b["ymin"], N))))

    with cf.ThreadPoolExecutor(8) as ex:
        T = [t for t in ex.map(one, keys) if t is not None and len(t)]
    out = []
    for t in T:
        g = t["geometry"]
        if isinstance(g.type, pa.ExtensionType):
            t = t.set_column(t.schema.get_field_index("geometry"), "geometry", pa.chunked_array([c.storage for c in g.chunks]))
        out.append(t.replace_schema_metadata(None))
    (C.DATA / "overture").mkdir(parents=True, exist_ok=True)
    pq.write_table(pa.concat_tables(out, promote_options="permissive"), C.DATA / "overture" / "places.parquet")
    print("Overture", sum(map(len, out)), "แห่ง")


# ------------------------------------------------------------------ หมวดร้าน
KIND = {k: v for v, ks in dict(
    stay="hotel lodging bed_and_breakfast private_lodging inn resort",
    food="restaurant casual_eatery fast_food_restaurant food_truck_stand food_and_drink food_court food_and_beverage_store",
    cafe="coffee_shop cafe smoothie_juice_bar non_alcoholic_beverage_venue",
    bar="bar music_venue dance_club lounge nightlife_venue",
    spa="wellness_service complementary_and_alternative_medicine",
    beauty="personal_or_beauty_service personal_care_and_beauty_store",
    mart="convenience_store discount_store",
    clinic="dental_clinic medical_service health_care diagnostics_imaging_or_lab_service outpatient_care_facility surgery hospital",
    drug="pharmacy_and_drug_store",
    bank="bank_or_credit_union financial_service",
    tour="travel_service",
    moto="rental_service vehicle_service automotive_service",
    learn="specialty_school tutoring_service",
    gym="gym fitness_studio sport_or_fitness_facility",
    art="art_gallery",
    wash="laundry_service",
    pet="animal_or_pet_service animal_and_pet_store",
    shop="fashion_and_apparel_store shopping arts_crafts_and_hobby_store hardware_home_and_garden_store electronics_store second_hand_store specialty_store "
         "flowers_and_gifts_store books_music_and_video_store office_supply_store toys_and_games_store musical_instrument_and_pro_audio_store sporting_goods_store "
         "printing_service vehicle_parts_store shipping_or_delivery_service",
).items() for k in ks.split()}
# ชื่อบอกหมวดได้แม่นกว่าหมวดในฐานข้อมูล
SAYS = [(r"7.?eleven|7[-/]11|เซเว่น ?อี|familymart|lotus'?s? ?(go|express)|โลตัส|mini ?big ?c|cj ?(more|ซีเจ)|tops ", "mart"),
        (r"ธนาคาร|\bbank\b|กสิกร|ไทยพาณิชย์|กรุงไทย|กรุงศรี|ออมสิน|kbank|\bscb\b|exchange|แลกเงิน", "bank"),
        (r"cooking|cookery|สอนทำอาหาร|language|สอนภาษา|กวดวิชา|academy|ดนตรี|music school", "learn"),
        (r"motor ?(bike|cycle)|scooter|car rent|rent.a.|รถเช่า|เช่ารถ|bike rental|big ?bike|มอเตอร์ไซ|motors?\b|bicycle", "moto"),
        (r"muay ?thai|มวย|fitness|\bgym\b|ยิม|yoga|โยคะ", "gym"),
        (r"laundry|ซัก|wash ?&|otteri", "wash"),
        (r"ทันต|dental|dentist|คลินิก|คลีนิ|clinic", "clinic"),
        (r"เภสัช|pharma|drug ?store|ขายยา|boots\b|watsons", "drug"),
        (r"massage|(?<!ห)นวด|\bspa\b|สปา", "spa"),
        (r"tattoo|สัก|\bink\b|nail|salon|hair|barber|เสริมสวย|ตัดผม|เล็บ|beauty|บาร์เบอร์", "beauty"),
        (r"hostel|hotel|โรงแรม|guest ?house|เกสต์เฮาส์|เกสเฮ้าส์|โฮสเทล|โฮมสเตย์|home ?stay|\binn\b|boutique|\bvilla\b|residence|resort|retreat", "stay"),
        (r"\btour|travel|trek|ทัวร์|adventure", "tour"),
        (r"gallery|หอศิลป์|แกลเลอ|studio art|art studio", "art"),
        (r"sushi|ซูชิ|izakaya|ramen|ราเมน|ราเมง", "food"),
        (r"\bbar\b|\bpub\b|jazz|บาร์", "bar"),
        (r"coffee|cafe|café|คาเฟ่|กาแฟ|bakery|espresso|roaster|tea ?house", "cafe"),
        (r"restaurant|kitchen|ร้านอาหาร|ครัว|ก๋วยเตี๋ยว|ข้าว|ส้มตำ|ลาบ|หมู|ไก่|ชาบู|noodle|pizza|burger|vegan|food|อาหาร", "food")]
OSMK = dict(restaurant="food", fast_food="food", food_court="food", cafe="cafe", ice_cream="cafe", bakery="cafe", coffee="cafe", tea="cafe", bar="bar", pub="bar", nightclub="bar", biergarten="bar",
            massage="spa", spa="spa", beauty="beauty", hairdresser="beauty", cosmetics="beauty", tattoo="beauty", convenience="mart", supermarket="mart", pharmacy="drug", chemist="drug", bank="bank",
            bureau_de_change="bank", clinic="clinic", dentist="clinic", doctors="clinic", laundry="wash", dry_cleaning="wash", travel_agency="tour", motorcycle="moto", motorcycle_rental="moto",
            car_rental="moto", bicycle="moto", bicycle_rental="moto", motorcycle_repair="moto", car_repair="moto", gallery="art", art="art", hotel="stay", guest_house="stay", hostel="stay", apartment="stay",
            motel="stay", chalet="stay", pet="pet", veterinary="pet", language_school="learn", music_school="learn", cooking_school="learn")
SKIP = {"place_of_worship", "parking", "atm", "drinking_water", "toilets", "post_box", "parking_space", "bench", "telephone", "fountain", "waste_basket", "vending_machine", "bicycle_parking",
        "motorcycle_parking", "charging_station", "school", "college", "university", "kindergarten", "police", "townhall", "marketplace", "library", "courthouse", "public_building", "artwork",
        "attraction", "viewpoint", "information", "museum", "monastery", "shelter", "grave_yard", "vacant", "cannabis", "e-cigarette", "tobacco"}
# ตัดทิ้ง: ไม่ใช่ร้านในคูเมือง คำบรรยายสินค้า หรือไม่เหมาะกับเกม
BAD = re.compile(r"^(วัด|wat |ถนน|ซอย|จังหวัด|อำเภอ|ตำบล|ชุมชน|ประตู|แจ่ง|สวน|นาย|นาง|chiang ?mai$|เชียงใหม่$|home$|cnx$|อ\.)|ดอย|\bdoi\b|น้ำตก|waterfall|สนามบิน|airport|อุทยาน|national park|เทศบาล|"
                 r"temple|elephant|sanctuary|ปางช้าง|cannabis|กัญชา|\bweed|ganja|\b420\b|420\b|thc|dispensary|\bbud(s|z)?\b|vape|บุหรี่|kush|"
                 r"nimman|นิมมาน|เซ็นทรัล|เซ็นทัล|central (fest|air)|\bmaya\b|หางดง|สันทราย|สันกำแพง|แม่ริม|mae ?rim|ลำพูน|เชียงราย|ลำปาง|สุเทพ|night ?ba(z|s)aa?r|ไนท์บาซ|มหิดล|mahidol|มีโชค|meechoke|"
                 r"ช้างคลาน|chang ?kh?lan|วโรรส|warorot|กาดหลวง|หนองหอย|สันป่าข่อย|เจ็ดยอด|ช้างม่อย|chang ?moi|วัวลาย|wua ?lai|nawarat|นวรัฐ|santitham|สันติธรรม|huay ?kaew|ห้วยแก้ว|จอมทอง|ฝาง|สารภี|"
                 r"walking ?street|ถนนคนเดิน|sunday market|ขายส่ง|รับซื้อ|รับเหมา|ราคา|บาท|ให้เช่า|บ้านเช่า|เช่าบ้าน|คอนโด|condo|ออนไลน์|online|\.com|www|http|@|#|escort|sexy|sugar daddy|adult|shooting|ปืน|"
                 r"โรงเรียน(?!สอน)|วิทยาลัย|มหาวิทยาลัย|university|college|คณะ|ภาควิชา|สำนักงาน|ศูนย์ราชการ|สถานี|กองกำกับ|ตำรวจ|police|ทหาร|มูลนิธิ|สมาคม|พรรค|ศาล|embassy|consulate|บริจาค|donation|"
                 r"royal thai|zoo|สวนสัตว์|ห้องเช่า|หอพัก.*ว่าง|fan ?club|กลุ่ม|รวมพล|ศิษย์เก่า|test\b|closed|ปิดกิจการ|ย้าย|แผนก|bhubing|career at|^goo$|another world|^ตลาด|^กาด|market$|smoke shop|high infinity|pokemon|โตโยต้า|toyota|ฟอร์ด|\bford|chevrolet|honda|ฮอนด้า|ยามาฮ่า|ศูนย์บริการ|รถมือสอง|"
                 r"กาชาติ|โลหิต|computer dental|biers|chiangrai|palace|^printing$|^gym$|^guesthouse$|"
                 r"^(150 b/h|จากัวร์|radical|win|coach whold day|minivan stop|chiang ?mai direct|the north of thailand|cm jira|kreung jakdee|marble & karntong|kasalong.*|abby society.*|dragon flight.*)$|^บริษัท", re.I)
MOVE = {"13 amigos mexican bistro": "food", "Middletown Chiangmai": "stay", "Tuk Tuk Chiangmai": "shop", "THAI Shop สาขาเชียงใหม่บ.การบินไทย": "tour", "หม่าล่าหน้าศรีภูมิคลินิก": "food", "โรงรับจำนำ": "shop",
        "Somchai Plastics and Furniture": "shop", "ชัยยงค์การช่าง": "shop", "มังคละโอสถ": "drug", "Cat Studio": "shop"}
GENERIC = re.compile(r"chiang ?mai|เชียงใหม่|old ?(town|city)|thailand|tha ?phae( gate)?|ท่าแพ|guest ?house|hostel|hotel|boutique|restaurant|coffee|cafe|café|คาเฟ่|กาแฟ|massage|นวด|spa|bar|and|the|ร้าน(อาหาร)?|โรงแรม|house|branch|สาขา|co\.?,? ?ltd\.?", re.I)
ROADS = [(r"พระปก|ph?ra ?pok|prapok|pokk?la|pokk?rao|prapo", "พระปกเกล้า"), (r"มูล ?เมือง|mo+n ?m[uea]+ng|mun ?m[uea]+ng|mool", "มูลเมือง"), (r"ดำ? ?เนิน|ดําเนิน|dam ?n[oe]+r?n", "ราชดำเนิน"),
         (r"สาม ?ล้าน|sam ?la+r?n", "สามล้าน"), (r"ราช ?มรรค|ma[nr]+k[h]?a", "ราชมรรคา"), (r"อารักษ์|\barr?ak|\ba-?ruk|arrag", "อารักษ์"), (r"ภาคินั?ย|pha?kh?ina|pakina|ภาคิ", "ราชภาคินัย"),
         (r"ศรีภูมิ|s[ri]+ ?pho?o?m|sripoom|si poom", "ศรีภูมิ"), (r"อินท?ร?วโร|int[hr]*a? ?w[ao]ror|intrawa|inthawa", "อินทวโรรส"), (r"สิงห์?ราช|sing? ?ha?ra", "สิงหราช"),
         (r"ราชวิถี|(ra[tj]+cha?|ra[jt]+)[ -]?w?v?[iw]+th", "ราชวิถี"), (r"บำรุงบุรี|บํารุงบุรี|bumrung|bam ?rung", "บำรุงบุรี"), (r"จ่าบ้าน|jh?a ?ban|cha ?ban", "จ่าบ้าน"),
         (r"เวียงแก้ว|w[ie]+ang ?ka?e", "เวียงแก้ว"), (r"จุ[๋]?มจะ|jumnabarn", "จ่าบ้าน"), (r"ข้างเรือนจำ", "ข้างเรือนจำ"), (r"บุษราคัม|busarakham", "บุษราคัม")]
AWAY = re.compile(r"นิมมาน|nimman|ห้วยแก้ว|huay|ช้างคลาน|chang ?kh?lan|ช้างเผือก|chang ?ph?u?eak|มณีน|manee|บุญเรือง|boon|ช่างหล่อ|chang ?lor|ช้างม่อย|chang ?moi|เจริญ|charoen|ลอยเคราะห์|loi ?kr|มหิดล|mahidol|สุเทพ|suthep|"
                  r"ท่าแพ ?rd|tha ?ph?ae r|ถนนท่าแพ|ศรีดอนไชย|ทิพย์เนตร|หายยา|ha[iy]+a|วัวลาย|wua|คชสาร|kot?cha|ราชเชียงแสน|เชียงแสน|ทุ่งโฮ|อัษฎา|รัตนโกสินทร์|ซุปเปอร์|super", re.I)


def tidy(s):
    s = unicodedata.normalize("NFC", s or "").replace("\u200b", "").replace("ํา", "ำ")
    s = "".join(c for c in s if c in "&'’.-+/()|:@#, " or "ก" <= c <= "๛" or (c.isalnum() and ord(c) < 0x250))
    s = re.sub(r"\(.*?\)?$|\(.*?\)", " ", s) if len(re.sub(r"\(.*?\)", "", s).strip()) > 3 else s.strip("() ")
    s = re.sub(r"\s+", " ", re.split(r"\s+[|/:-]+\s*|\s*[|:]\s*|,\s|\s{2,}", s.strip())[0]).strip(" -.,/:|&+")
    if re.search(r"7.?eleven|7[-/]11", s, re.I):
        return "7-Eleven"
    if s.isupper() and len(s) > 14:
        s = s.title()
    return s


def key(s):
    k = re.sub(r"[^0-9a-zก-๛]", "", GENERIC.sub("", s.lower()))
    return k if len(k) > 2 else re.sub(r"[^0-9a-zก-๛]", "", s.lower())


def like(a, b):
    if not a or not b:
        return 0
    if min(len(a), len(b)) >= 5 and (a in b or b in a):
        return 0.95
    return difflib.SequenceMatcher(None, a, b).ratio()


def kind_of(name, base):
    for r, k in SAYS:
        if re.search(r, name, re.I):
            return "food" if k == "stay" and base == "food" else "bar" if k == "food" and base == "bar" else k
    return base


# ------------------------------------------------------------------ ช่องหน้าร้านทุกช่องในคูเมือง
def undelta(d):
    return np.cumsum(np.asarray(d, float).reshape(-1, 2), 0) / 100


class Bays:
    def __init__(self):
        self.rows = json.loads((GAME / "buildings.json").read_text())
        net = json.loads((GAME / "net.json").read_text())
        node, street, roads = [(r[1] / 10, r[2] / 10) for r in net if r[0] == "n"], [r[1] for r in net if r[0] == "s"], []
        for r in net:
            if r[0] == "e":
                roads.append((shapely.LineString([node[r[1]], *[(r[8][i] / 10, r[8][i + 1] / 10) for i in range(0, len(r[8]), 2)], node[r[2]]]), street[r[9]] if len(r) > 9 and r[9] >= 0 else ""))
        self.roads, self.rt = roads, shapely.STRtree([g for g, _ in roads])
        self.named = {n: (shapely.union_all([g for g, s in roads if n in s and "ซอย" not in s and not re.search(r"\d", s)]), shapely.union_all([g for g, s in roads if n in s])) for _, n in ROADS}
        self.poly, self.bay = {}, []
        for k, r in enumerate(self.rows):
            if not r or r[0] in (FAR, SHED, OPEN) or not r[8]:
                continue
            rings = [undelta(d) for d in r[7]]
            self.poly[k] = shapely.Polygon(rings[0], [q for q in rings[1:]])
            e = -1
            for q in rings:
                for a in range(len(q)):
                    e += 1
                    p, z = q[a], q[(a + 1) % len(q)]
                    d = float(np.hypot(*(z - p)))
                    if r[8][e] & 3 != 2 or d < 2.4:
                        continue
                    nb = max(1, round(d / 4))
                    for b in range(nb):
                        c = p + (z - p) * (b + .5) / nb
                        self.bay.append((k, e, b, c[0], c[1], (z - p)[1] / d, -(z - p)[0] / d))
        self.used = {}
        self.pt = shapely.STRtree([shapely.Point(b[3], b[4]) for b in self.bay])
        self.ids, self.bt = list(self.poly), shapely.STRtree(list(self.poly.values()))
        self.of = collections.defaultdict(list)
        for j, b in enumerate(self.bay):
            self.of[b[0]].append(j)

    def free(self, j):
        return j not in self.used

    def near(self, p, far, road=None):
        """ช่องว่างที่ใกล้จุดที่สุด; ถ้ารู้ชื่อถนน ต้องเป็นด้านที่ติดถนนนั้น"""
        out = []
        for j in self.pt.query(p, predicate="dwithin", distance=far):
            b = self.bay[j]
            if not self.free(int(j)):
                continue
            q = shapely.Point(b[3] + b[5] * 3, b[4] + b[6] * 3)
            d = float(np.hypot(b[3] - p.x, b[4] - p.y))
            if road is not None:
                w = road.distance(q)
                if w > 16:
                    continue
                d += w * .3
            out.append((d, int(j)))
        return min(out)[1] if out else None

    def inside(self, p, far=8):
        """จุดอยู่ในอาคารไหน (หรือชิดอาคารไหน)"""
        i = self.bt.query_nearest(p, max_distance=far)
        return self.ids[int(i[0])] if len(i) else None


def read_osm():
    out = []
    for r in load_osm("points_of_interest"):
        c = r["g"].centroid
        if not (EDGE[0] <= c.x <= EDGE[2] and EDGE[1] <= c.y <= EDGE[3]):
            continue
        kinds = [r["shop"], r["amenity"], r["tourism"]]
        if any(k in SKIP for k in kinds) or not any(kinds):
            continue
        name = tidy(r["name_th"] or r["name"] or r["name_en"])
        base = next((OSMK[k] for k in kinds if k in OSMK), "shop")
        out.append(dict(src="osm", id=r["id"], name=name, alt=[tidy(r[k]) for k in ("name", "name_en", "name_th") if r[k]], p=r["g"] if r["g"].geom_type == "Point" else r["g"].representative_point(),
                        kind=kind_of(name, base), area=r["g"].area, conf=0))
    have = shapely.STRtree([q["p"] for q in out])
    for r in load_osm("buildings"):                       # อาคารที่มีชื่อ แต่ไม่ได้ลงหมวด
        if not (r["name"] or r["name_en"]):
            continue
        c = r["g"].representative_point()
        if not (EDGE[0] <= c.x <= EDGE[2] and EDGE[1] <= c.y <= EDGE[3]) or r["building"] in ("temple", "school", "public", "civic", "government", "no"):
            continue
        name = tidy(r["name"] or r["name_en"])
        if any(like(key(name), key(out[int(j)]["name"])) > .8 for j in have.query(c, predicate="dwithin", distance=40)):
            continue
        k = kind_of(name, "stay" if r["building"] in ("hotel", "hostel", "apartments") else None)
        if k:
            out.append(dict(src="osm", id=r["id"], name=name, alt=[tidy(r[q]) for q in ("name", "name_en") if r[q]], p=c, kind=k, area=r["g"].area, conf=0))
    return [q for q in out if 2 <= len(q["name"]) <= 40 and not BAD.search(q["name"])]


def read_overture(bays):
    import pyarrow.parquet as pq
    rows, out, drop = pq.read_table(C.DATA / "overture" / PLACES).to_pylist(), [], collections.Counter()
    for r in rows:
        r["p"] = to_local(shapely.from_wkb(r["geometry"]))
    pile = collections.Counter((round(r["p"].x), round(r["p"].y)) for r in rows)
    for r in rows:
        p = r["p"]
        if not (EDGE[0] <= p.x <= EDGE[2] and EDGE[1] <= p.y <= EDGE[3]):
            continue
        n = r["names"] or {}
        common = dict(n.get("common") or [])
        name = tidy(n.get("primary"))
        if len(re.sub(r"[^A-Za-zก-๛]", "", name)) < 2:
            name = tidy(common.get("th") or common.get("en"))
        kind = kind_of(name, KIND.get(r["basic_category"]))
        why = ("ปิดแล้ว" if r["operating_status"] not in (None, "open") else "จุดกองรวม" if pile[(round(p.x), round(p.y))] >= 4 else "หมวดอื่น" if not kind or (r["basic_category"] in ("buddhist_place_of_worship", "historic_site", "college_university", "government_office", "park", "museum")) else
               "ชื่อใช้ไม่ได้" if not 2 <= len(name) <= 36 or BAD.search(name) or BAD.search(n.get("primary") or "") else None)
        if why:
            drop[why] += 1
            continue
        road, addr = None, " ".join((a.get("freeform") or "") for a in (r["addresses"] or []))
        hit = [c for q, c in ROADS if re.search(q, addr, re.I)]
        if hit:
            main, every = bays.named[hit[0]]
            if every.distance(p) > 55:
                drop["ที่อยู่ไม่ตรงจุด"] += 1
                continue
            road = every if re.search(r"soi|ซอย|ซ\.|lane|alley", addr, re.I) or main.is_empty or main.distance(p) > 45 else main
        elif AWAY.search(addr):
            drop["ที่อยู่นอกเมือง"] += 1
            continue
        out.append(dict(src="ov", id=r["id"], name=name, alt=[name, *[tidy(v) for v in common.values()]], p=p, kind=kind, conf=r["confidence"], road=road, area=0))
    print("Overture ใช้ได้", len(out), "ตัดออก", dict(drop))
    return out


def merge(osm, ov):
    """ร้านเดียวกันในสองแหล่ง: ใช้ตำแหน่งจาก OSM และถือว่ายังเปิดอยู่"""
    for L in (osm, ov):                                                       # ชื่อซ้ำในแหล่งเดียวกัน เหลือรายการที่น่าเชื่อที่สุด
        L.sort(key=lambda q: (-q["conf"], -q["area"], q["id"]))
        tree, gone = shapely.STRtree([q["p"] for q in L]), set()
        for i, q in enumerate(L):
            if i in gone:
                continue
            for j in tree.query(q["p"], predicate="dwithin", distance=45 if q["kind"] in ("mart", "bank") else 700):
                if j > i and (key(q["name"]) == key(L[j]["name"]) if q["p"].distance(L[j]["p"]) > 160 else True) and any(like(key(a), key(b)) > .84 for a in q["alt"] for b in L[j]["alt"]):
                    gone.add(int(j))
        L[:] = [q for i, q in enumerate(L) if i not in gone]
    tree, both = shapely.STRtree([q["p"] for q in ov]), 0
    for q in osm:
        best = max(((max(like(key(a), key(b)) for a in q["alt"] for b in ov[j]["alt"]) - ov[j]["p"].distance(q["p"]) / 900, int(j)) for j in tree.query(q["p"], predicate="dwithin", distance=130) if not ov[j].get("twin")), default=(0, 0))
        if best[0] > .74:
            o = ov[best[1]]
            o["twin"], q["conf"], both = True, max(.99, o["conf"]), both + 1
    print("OSM", len(osm), "ยืนยันด้วย Overture", both)
    return osm, [q for q in ov if not q.get("twin")]


def main():
    B = Bays()
    osm, ov = merge(read_osm(), read_overture(B))
    out, how = [], collections.Counter()

    def put(q, j, tag):
        B.used[j] = q
        k, e, b = B.bay[j][:3]
        q["kind"] = MOVE.get(q["name"], q["kind"])
        out.append([q["name"], k, e, b, q["kind"]])
        q["b"] = k
        how[tag] += 1

    def place(q, far, tag):
        k = B.inside(q["p"], 2) if q["src"] == "osm" else None
        if k is not None:
            c = [j for j in B.of[k] if B.free(j)]
            if c:
                return put(q, min(c, key=lambda j: np.hypot(B.bay[j][3] - q["p"].x, B.bay[j][4] - q["p"].y)), tag)
        j = B.near(q["p"], far, q.get("road"))
        if j is not None:
            return put(q, j, tag)
        how["หาช่องไม่ได้ " + tag] += 1

    for q in [q for q in osm if q["conf"]]:
        place(q, 15, "ตรงกันสองแหล่ง")
    for q in sorted((q for q in ov if q["conf"] >= (.62 if q["road"] is not None else .77)), key=lambda q: -q["conf"]):
        place(q, 26 if q["road"] is not None else 14, "Overture")
    for q in [q for q in osm if not q["conf"]]:
        place(q, 13, "OSM อย่างเดียว")
    print("ป้าย", len(out), dict(how), "จากช่องทั้งหมด", len(B.bay))
    print("หมวด", dict(collections.Counter(r[4] for r in out)))
    # แบบอาคารตามผู้ใช้จริง: ตึกที่เป็นโรงแรมทั้งหลัง และตึกที่เคยเป็นโรงแรมแต่ตอนนี้มีแต่ร้านอื่น
    by, look = collections.defaultdict(list), []
    for r in out:
        by[r[1]].append(r[4])
    sure = {q["b"] for q in B.used.values() if q["kind"] == "stay" and q["conf"] >= .85}
    for k, ks in sorted(by.items()):
        st, n = B.rows[k][0], sum(v == "stay" for v in ks)
        if k in sure and n >= len(ks) / 2 and st in (SHOP, HOUSE, HALL) and B.poly[k].area > 110:
            look.append([k, HOTEL])
        elif st == HOTEL and n == 0 and len(ks) >= 2:
            look.append([k, SHOP])
        elif st == HOUSE and n < len(ks) and len(ks) >= 2:
            look.append([k, SHOP])
    print("เปลี่ยนแบบอาคาร", collections.Counter((B.rows[k][0], s) for k, s in look))
    old = {tuple(r[1:4]): r[0] for r in json.loads((GAME / OLD).read_text())}
    print("ป้ายเดิม", len(old), "ชื่อเดิมที่ยังอยู่", len({r[0] for r in out} & set(old.values())))
    OUT.write_text(json.dumps(dict(signs=out, look=look), ensure_ascii=False, separators=(",", ":")))
    print(OUT.name, OUT.stat().st_size)


if __name__ == "__main__":
    fetch() if sys.argv[1:] == ["fetch"] else main()
