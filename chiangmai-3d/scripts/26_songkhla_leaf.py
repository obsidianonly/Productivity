"""ขั้นที่ 26: ใบสนทะเล (วาดเอง) ต่อท้ายแผ่นใบไม้เดิม ให้แนวสนริมหาดสมิหลาเป็นพุ่มเส้นห้อย ไม่ใช่ใบกลม

ผลลัพธ์: muay/sk/tex/leaf.webp (2x3 ช่อง: 4 ช่องแรกเหมือน game/tex/leaf.webp)
"""
import math
import random

from PIL import Image, ImageDraw

import config as C

HERE, PX, K = C.HERE, 512, 3


def sprig(seed):
    """กิ่งหนึ่งกิ่งโน้มลง มีเส้นใบเรียวห้อยเป็นพู่"""
    R = random.Random(seed)
    n = PX * K
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for _ in range(11):                                       # กิ่งย่อยแผ่จากกลางบน
        x, y, a = n * (.5 + R.uniform(-.10, .10)), n * R.uniform(.10, .30), R.uniform(-1.15, 1.15)
        L, pts = n * R.uniform(.26, .44), []
        for i in range(15):
            t = i / 14
            pts.append((x + math.sin(a) * L * t, y + L * (.10 * t + .42 * t * t) * (1.1 - abs(a) * .35)))
        d.line(pts, fill=(104, 90, 70, 255), width=int(K * 3.2))
        for px, py in pts[1:]:
            for _ in range(13):                               # ใบเส้นเล็กยาวห้อยลง
                l, b, w = n * R.uniform(.13, .30), R.uniform(-.55, .55) + a * .35, R.uniform(1.5, 2.6)
                g = R.uniform(.72, 1.22)
                col = (int(96 * g), int(122 * g), int(74 * g), 255)
                q = [(px + math.sin(b) * l * t, py + l * (t * .55 + .45 * t * t)) for t in (0, .33, .66, 1)]
                d.line(q, fill=col, width=int(K * w))
    m = K * 14                                                # ขอบว่างกันลายช่องข้าง ๆ เล็ดเข้ามา
    hole = Image.new("L", (n, n), 0)
    ImageDraw.Draw(hole).rectangle([m, m, n - m, n - m], fill=255)
    im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", (n, n), 0), hole))
    return im.resize((PX, PX), Image.LANCZOS)


def bleed(im):
    """เติมสีเขียวหลังขอบโปร่ง ไม่ให้ขอบใบดำเมื่อย่อภาพ"""
    base = Image.new("RGBA", im.size, (98, 122, 78, 255))
    base.alpha_composite(im)
    base.putalpha(im.getchannel("A"))
    return base


old = Image.open(HERE / "game" / "tex" / "leaf.webp").convert("RGBA")
out = Image.new("RGBA", (PX * 2, PX * 3), (98, 122, 78, 0))
out.paste(old, (0, 0))
for i in (0, 1):
    out.paste(bleed(sprig(7 + i)), (PX * i, PX * 2))
f = HERE / "muay" / "sk" / "tex" / "leaf.webp"
out.save(f, "WEBP", quality=86, method=6, exact=True)
print("leaf.webp %.0f KB" % (f.stat().st_size / 1000))
