"""ขั้นที่ 12: การ์ดสถานที่ จุดวาร์ป และรถเข็นขายของ สำหรับเกม

ใช้งาน:  python 12_game_places.py            (ต้องทำขั้นที่ 6 มาก่อน และมี Node.js)
ผลลัพธ์: game/data/places.json, game/data/carts.json และแถว "x" ใน net.json (ช่วงถนนที่เดินทะลุไม่ได้)
เนื้อเรื่องและแหล่งอ้างอิงเขียนไว้ใน game_places.json ส่วนตำแหน่งคำนวณจากแผนที่จริง
"""
import json
import math
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
GAME = HERE.parent / "game"
rd = lambda p: json.loads(Path(p).read_text(encoding="utf-8"))

# รถเข็น: [x, y, จำนวน, ระยะค้นหา]
CARTS = [[822, -52, 2, 18], [822, -98, 2, 18], [300, -728, 4, 26], [345, -742, 3, 24], [100, 738, 3, 26], [-762, 50, 2, 24], [205, 214, 2, 22],
         [-352, 6, 2, 22], [226, -150, 2, 20], [-672, -690, 2, 24], [420, 585, 1, 24], [560, -72, 2, 24], [30, -60, 2, 24], [-430, -735, 1, 24]]


def streets():
    net = rd(GAME / "data" / "net.json")
    names = [r[1] for r in net if r[0] == "s"]
    pts = [(r[1] / 10, r[2] / 10) for r in net if r[0] == "n"]
    seg = []
    for r in net:
        if r[0] == "e" and r[9] >= 0:
            q = [pts[r[1]]] + [(r[8][i] / 10, r[8][i + 1] / 10) for i in range(0, len(r[8]), 2)] + [pts[r[2]]]
            seg += [(names[r[9]], r[3] / 10, a, b) for a, b in zip(q, q[1:])]
    return seg


def near(seg, x, y):
    """ถนนหรือซอยที่ใกล้จุดนี้ที่สุด (ถนนใหญ่ได้เปรียบเล็กน้อย)"""
    best = (1e9, "")
    for n, w, a, b in seg:
        dx, dy = b[0] - a[0], b[1] - a[1]
        m = dx * dx + dy * dy
        t = max(0, min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / m)) if m else 0
        d = math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) + (14 if "ซอย" in n else 0)
        best = min(best, (d, n))
    return best[1] if best[0] < 110 else ""


def main():
    src, wats, tem = rd(HERE / "game_places.json"), rd(GAME / "data" / "wats.json"), rd(GAME / "data" / "temples.json")
    index = {w["id"]: k for k, w in enumerate(wats)}
    seg, want = streets(), []
    for p in src:
        k = index.get(p.get("wat"), -1)
        if p["cat"] == "wat":
            mine = [t for t in tem if (t["id"] == p["hall"] if "hall" in p else t["wat"] == k)]
            hall = next((t for t in mine if t["t"] == p.get("hallType")), None) or max(mine, key=lambda t: (t["k"] == "viharn", t["l"] * t["w"]))
            r = hall["l"] / 2 + 10
            p["size"] = hall["l"] / 2 + 2
            p["look"] = [hall["x"], hall["y"]]
            p["pin"] = "at" in p                                                     # กำหนดจุดยืนเองใน game_places.json
            p.setdefault("at", [hall["x"] + math.cos(hall["a"]) * r, hall["y"] + math.sin(hall["a"]) * r])
        p["ring"] = k
        want.append(p["at"] + p["look"] + [p.get("size", 4), p.get("gap", 11), int(p.get("pin", False))])
    res = json.loads(subprocess.run(["node", str(HERE / "game_warp.mjs"), str(GAME)], input=json.dumps(dict(warp=want, cart=CARTS)), capture_output=True, text=True, check=True).stdout)
    rows = []
    for p, (x, y, off) in zip(src, res["warp"]):
        lx, ly = p["look"]
        az = round(math.degrees(math.atan2(lx - x, ly - y))) % 360
        rows.append([p["key"], p["cat"], p["name"], p["en"], p["text"], x, y, az, round(lx, 1), round(ly, 1), p["ring"], near(seg, x, y), p["src"]])
        if off > 12:
            print("  จุดยืนห่างจากที่ตั้งใจ %.0f ม." % off, p["name"])
    for name, data in (("places.json", rows), ("carts.json", res["cart"])):
        (GAME / "data" / name).write_text("[\n" + ",\n".join(json.dumps(r, ensure_ascii=False, separators=(",", ":")) for r in data) + "\n]\n", encoding="utf-8")
    net = GAME / "data" / "net.json"
    lines = [v for v in net.read_text(encoding="utf-8").splitlines()[1:-1] if not v.startswith('["x"')]
    lines[-1] = lines[-1].rstrip(",") + ","
    net.write_text("\n".join(["["] + lines + [json.dumps(["x", res["shut"]], separators=(",", ":")), "]"]) + "\n", encoding="utf-8")
    print(len(rows), "สถานที่", len(res["cart"]), "รถเข็น", len(res["shut"]), "ช่วงถนนที่เดินทะลุไม่ได้")
    return rows


if __name__ == "__main__":
    for r in main():
        print(r[0], r[2], r[5:12])
