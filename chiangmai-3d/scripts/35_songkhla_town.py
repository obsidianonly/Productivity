"""แผ่นลายชุดที่สามของเมืองสงขลา (-sk3): พื้นยางและไม้ดอกของสวนสาธารณะ หน้าตึกและศาลเจ้าย่านเมืองเก่า

ลายทั้งหมดวาดด้วยโค้ดนี้ ไม่ได้ใช้ภาพถ่าย ช่องชื่อ x_ เป็นลายโปร่ง (หน้ากาก: ขาว = มีเนื้อ ดำ = มองทะลุ)
หน้ากากของลายทึบ: เทากลาง = สีตามแผ่นลาย ขาว = ย้อมสีได้ ดำ = กระจก

ใช้งาน:  python 35_songkhla_town.py [ชื่อลาย ...]    ใส่ชื่อ = วาดใหม่เฉพาะลายนั้น แล้วรวมเป็น muay/sk/tex/fronts-sk3.webp (แผ่นละ 512 จุด 4 x 4)
"""
import importlib
import json
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

import config as C

land = importlib.import_module("33_songkhla_land")
OUT, N, cloud = land.OUT, land.N, land.cloud
KEEP = C.BUILD / "town"
one = lambda v: np.repeat(np.clip(v, 0, 1)[..., None], 3, 2)


# ------------------------------------------------------------------ สวนสาธารณะ
def k_rub():
    """พื้นยางสังเคราะห์: เม็ดละเอียดหลายเฉด (ย้อมสีได้) แผ่นละ 2 ม."""
    r = np.random.default_rng(301)
    v = .80 + .10 * (cloud(6, 302, 3) - .5)
    g = r.random((N, N))
    g = np.asarray(Image.fromarray((g * 255).astype("u1")).filter(ImageFilter.GaussianBlur(1.1))) / 255
    g = (g - g.mean()) / g.std()
    return one(v + .055 * np.clip(g, -2, 2) - .10 * (g < -1.75) + .10 * (g > 1.9)), np.ones((N, N))


def k_flow():
    """แปลงไม้ดอกคลุมดินมองจากบน: พุ่มใบเขียวเข้ม แต้มดอกเล็กหลายสี แผ่นละ 2 ม."""
    r = np.random.default_rng(311)
    q = N * 2
    im = Image.new("RGB", (q, q), (34, 52, 20))
    d = ImageDraw.Draw(im)

    def blot(x, y, a, b, t, c):
        p = [(x + a * np.cos(k) * np.cos(t) - b * np.sin(k) * np.sin(t), y + a * np.cos(k) * np.sin(t) + b * np.sin(k) * np.cos(t)) for k in np.linspace(0, 2 * np.pi, 9)[:-1]]
        for ox in (-q, 0, q):
            for oy in (-q, 0, q):
                if -40 < x + ox < q + 40 and -40 < y + oy < q + 40:
                    d.polygon([(u + ox, w + oy) for u, w in p], fill=tuple(int(v) for v in c))
    for i in range(5200):
        k = i / 5200
        g = np.array([54, 84, 30]) * (.55 + .75 * k) * (.8 + .4 * r.random()) + np.array([14, 10, 0]) * r.random()
        blot(r.random() * q, r.random() * q, 9 + 6 * r.random(), 4 + 3 * r.random(), r.random() * 6.3, g)
    tone = [(226, 74, 52), (238, 176, 48), (236, 232, 222), (222, 96, 142)]
    for i in range(150):
        cx, cy, c = r.random() * q, r.random() * q, np.array(tone[int(r.random() * 4)])
        for _ in range(9):
            a, z = r.random() * 6.3, r.random() * 17
            blot(cx + np.cos(a) * z, cy + np.sin(a) * z, 5.2, 4.4, a, np.clip(c * (.82 + .3 * r.random()), 0, 255))
    return np.asarray(im.resize((N, N), 3)) / 255, np.full((N, N), .5)


def x_flow():
    """กอไม้ดอกมองจากข้าง 4 แบบในแผ่นเดียว (บนซ้าย เข็มแดง บนขวา ดาวเรือง ล่างซ้าย พุดขาว ล่างขวา เฟื่องฟ้าชมพู)"""
    q = N * 2                                             # ช่องย่อยละ 2 เท่าของจริง
    col, msk = np.zeros((N, N, 3)), np.zeros((N, N))
    for k, (petal, leaf, big) in enumerate((((206, 44, 30), (60, 92, 34), 1.0), ((240, 168, 26), (78, 112, 40), 1.25), ((240, 238, 228), (52, 88, 36), .9), ((214, 66, 132), (70, 98, 44), 1.05))):
        r = np.random.default_rng(320 + k)
        im, m = Image.new("RGB", (q, q), leaf), Image.new("L", (q, q), 0)
        d, dm = ImageDraw.Draw(im), ImageDraw.Draw(m)

        def leafy(x, y, a, L, w, c):
            tip, s = (x + np.cos(a) * L, y - np.sin(a) * L), (np.sin(a) * w, np.cos(a) * w)
            p = [(x, y), (x + np.cos(a) * L * .45 + s[0], y - np.sin(a) * L * .45 + s[1]), tip, (x + np.cos(a) * L * .45 - s[0], y - np.sin(a) * L * .45 - s[1])]
            d.polygon(p, fill=tuple(int(np.clip(v, 0, 255)) for v in c))
            dm.polygon(p, fill=255)
            d.line([(x, y), tip], fill=tuple(int(v * .72) for v in np.clip(c, 0, 255)), width=3)
        dome = lambda t: np.sqrt(max(0., 1 - t * t))
        for i in range(1150):
            t = r.uniform(-1, 1)
            x, y = q * (.5 + .40 * t), q * (.98 - .80 * dome(t) * r.random() ** .7)
            sh = .55 + .65 * (1 - y / q)
            leafy(x, y, r.uniform(.25, 2.9), q * r.uniform(.07, .12), q * r.uniform(.014, .024), np.array(leaf) * sh * r.uniform(.8, 1.25))
        for i in range(int(58 / big)):
            t = r.uniform(-.96, .96)
            x, y = q * (.5 + .41 * t), q * (.93 - .80 * dome(t) * r.random() ** .55)
            R = q * .034 * big * r.uniform(.85, 1.2)
            sh = .70 + .42 * (1 - y / q)
            for j in range(11):
                a = j * 2.4
                z = R * (j / 11) ** .5
                c = np.clip(np.array(petal) * sh * r.uniform(.84, 1.12), 0, 255).astype(int)
                e = R * .42
                b = [x + np.cos(a) * z - e, y + np.sin(a) * z * .8 - e, x + np.cos(a) * z + e, y + np.sin(a) * z * .8 + e]
                d.ellipse(b, fill=tuple(c))
                dm.ellipse(b, fill=255)
        h = N // 2
        y0, x0 = k // 2 * h, k % 2 * h
        col[y0:y0 + h, x0:x0 + h] = np.asarray(im.resize((h, h), 3)) / 255
        a = np.asarray(m.resize((h, h), 3)) / 255
        a[:3] = 0
        a[:, :3] = a[:, -3:] = 0
        msk[y0:y0 + h, x0:x0 + h] = a
    return col, msk


def x_bush():
    """พุ่มไม้ใบ 4 แบบในแผ่นเดียว (บนซ้าย ใบเขียวสด บนขวา ใบเหลืองทอง ล่างซ้าย ใบเขียวเข้มเงา ล่างขวา โกสนใบแดงเขียว)"""
    q = N * 2
    col, msk = np.zeros((N, N, 3)), np.zeros((N, N))
    for k, (leaf, alt, L, w) in enumerate((((92, 132, 46), (128, 164, 66), .085, .020), ((132, 146, 50), (182, 180, 84), .075, .024), ((44, 82, 38), (82, 122, 58), .095, .030), ((112, 52, 40), (96, 122, 44), .125, .020))):
        r = np.random.default_rng(340 + k)
        im, m = Image.new("RGB", (q, q), leaf), Image.new("L", (q, q), 0)
        d, dm = ImageDraw.Draw(im), ImageDraw.Draw(m)
        dome = lambda t: np.sqrt(max(0., 1 - abs(t) ** 2.4))
        for i in range(1500):
            f = i / 1500
            t = r.uniform(-1, 1)
            x, y = q * (.5 + .39 * t), q * (.985 - .80 * dome(t) * (r.random() ** .7) * (1 - .10 * f))
            a = np.pi / 2 + (x / q - .5) * 2.4 + r.normal(0, .62)
            ln, wd = q * L * r.uniform(.7, 1.25), q * w * r.uniform(.7, 1.2)
            c = (np.array(leaf) if r.random() < .55 else np.array(alt)) * (.50 + .62 * f) * (.62 + .52 * (1 - y / q)) * r.uniform(.85, 1.15)
            tip = (x + np.cos(a) * ln, y - np.sin(a) * ln)
            s, h = (np.sin(a) * wd, np.cos(a) * wd), .48
            mid = (x + np.cos(a) * ln * h, y - np.sin(a) * ln * h)
            p = [(x, y), (mid[0] + s[0], mid[1] + s[1]), tip, (mid[0] - s[0], mid[1] - s[1])]
            c = np.clip(c, 0, 255)
            d.polygon(p, fill=tuple(int(v) for v in c))
            dm.polygon(p, fill=255)
            d.line([(x, y), tip], fill=tuple(int(v * .74) for v in c), width=3)
        h = N // 2
        y0, x0 = k // 2 * h, k % 2 * h
        col[y0:y0 + h, x0:x0 + h] = np.asarray(im.resize((h, h), 3)) / 255
        a = np.asarray(m.resize((h, h), 3)) / 255
        a[:3] = 0
        a[:, :3] = a[:, -3:] = 0
        msk[y0:y0 + h, x0:x0 + h] = a
    return col, msk


PARKS = [k_rub, k_flow]
TOWN = []
CUT = [x_bush, x_flow]


if __name__ == "__main__":
    KEEP.mkdir(exist_ok=True, parents=True)
    want = set(sys.argv[1:])
    fs = PARKS + TOWN
    slot = [f.__name__ for f in fs] + ["-"] * (16 - len(fs) - len(CUT)) + [f.__name__ for f in CUT]
    assert len(slot) == 16, "ช่องแผ่นลายเต็ม"
    for f in fs + CUT:
        p = KEEP / f"{f.__name__}.npz"
        if want and f.__name__ not in want and p.exists():
            continue
        c, m = f()
        np.savez_compressed(p, c=np.round(np.clip(c, 0, 1) * 255).astype("u1"), m=np.round(np.clip(m, 0, 1) * 255).astype("u1"))
    col, msk = Image.new("RGB", (N * 4, N * 4), (128, 128, 128)), Image.new("L", (N * 2, N * 2), 128)
    for i, n in enumerate(slot):
        if n == "-":
            continue
        d = np.load(KEEP / f"{n}.npz")
        col.paste(Image.fromarray(d["c"]), (i % 4 * N, i // 4 * N))
        msk.paste(Image.fromarray(d["m"]).resize((N // 2, N // 2), 3), (i % 4 * N // 2, i // 4 * N // 2))
    col.save(OUT / "tex" / "fronts-sk3.webp", quality=82, method=6)
    msk.save(OUT / "tex" / "fronts-sk3-mask.webp", quality=72, method=6)
    (OUT / "data" / "fronts-sk3.json").write_text(json.dumps(slot, separators=(",", ":")))
    print("แผ่นลาย", slot, (OUT / "tex" / "fronts-sk3.webp").stat().st_size)
