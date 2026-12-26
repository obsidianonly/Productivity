"""ขั้นที่ 26: ใบสนทะเล (วาดเอง) ต่อท้ายแผ่นใบไม้เดิม ให้แนวสนริมหาดสมิหลาเป็นพู่เส้นลู่ลมเหมือนต้นจริง

ผลลัพธ์: muay/sk/tex/leaf.webp (2x3 ช่อง: 4 ช่องแรกเหมือน game/tex/leaf.webp)
"""
import math
import random

from PIL import Image, ImageDraw

import config as C

HERE, PX, K = C.HERE, 512, 3


def sprig(seed):
    """กิ่งสนทะเลลู่ลม: โคนกิ่งอยู่ขวา กิ่งย่อยทอดไปทางซ้าย ใบเส้นเล็กเกาะเป็นพู่ ๆ ปัดไปทางเดียวกันและโน้มลง มีช่องฟ้าลอด"""
    R = random.Random(seed)
    n = PX * K
    im = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    twigs = []
    for i in range(4):                                        # กิ่งย่อยเรียงบนลงล่าง
        y0, x0, x1 = .26 + .17 * i + R.uniform(-.03, .03), .95 - .10 * R.random(), R.uniform(.22, .46)
        rise, drop = R.uniform(.05, .16), R.uniform(.02, .14)
        twigs.append([(n * (x0 + (x1 - x0) * t), n * (y0 - rise * math.sin(t * 2.0) + drop * t * t)) for t in (j / 16 for j in range(17))])
    for w in twigs:
        d.line(w, fill=(74, 64, 50, 255), width=int(K * 3))
    for w in twigs:
        for j in range(3, 17):
            for _ in range(R.choice((0, 1, 1, 2))):           # พู่ใบ
                px, py = w[j][0] + n * R.uniform(-.02, .02), w[j][1] + n * R.uniform(-.02, .02)
                aim, L, tone = R.uniform(.10, .70), n * R.uniform(.10, .20), R.uniform(.70, 1.15)
                for _ in range(11):
                    a, l, wd = aim + R.gauss(0, .09), L * R.uniform(.55, 1.1), R.uniform(1.2, 2.2)
                    sx, sy = px + n * R.uniform(-.012, .012), py + n * R.uniform(-.010, .010)
                    g = tone * R.uniform(.82, 1.18)
                    q = [(sx - math.cos(a) * l * t, sy + math.sin(a) * l * t + l * .16 * t * t) for t in (0, .33, .66, 1)]
                    d.line(q, fill=(int(54 * g), int(68 * g), int(45 * g), 255), width=max(1, int(K * wd)))
    m = K * 10                                                # ขอบว่างกันลายช่องข้าง ๆ เล็ดเข้ามา
    hole = Image.new("L", (n, n), 0)
    ImageDraw.Draw(hole).rectangle([m, m, n - m, n - m], fill=255)
    im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", (n, n), 0), hole))
    return im.resize((PX, PX), Image.LANCZOS)


def bleed(im):
    """เติมสีเขียวหลังขอบโปร่ง ไม่ให้ขอบใบดำเมื่อย่อภาพ"""
    base = Image.new("RGBA", im.size, (54, 68, 45, 255))
    base.alpha_composite(im)
    base.putalpha(im.getchannel("A"))
    return base


old = Image.open(HERE / "game" / "tex" / "leaf.webp").convert("RGBA")
out = Image.new("RGBA", (PX * 2, PX * 3), (54, 68, 45, 0))
out.paste(old, (0, 0))
for i in (0, 1):
    out.paste(bleed(sprig(7 + i)), (PX * i, PX * 2))
f = HERE / "muay" / "sk" / "tex" / "leaf.webp"
out.save(f, "WEBP", quality=86, method=6, exact=True)
print("leaf.webp %.0f KB" % (f.stat().st_size / 1000))
