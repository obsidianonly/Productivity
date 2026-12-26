"""แผ่นลายชุดที่สองของเมืองสงขลา: ผิวรูปปั้นนางเงือก หินดำ ปูน อิฐปูลาน กระเบื้องดินเผา และลายฉลุโปร่ง

ช่องชื่อ x_ เป็นลายโปร่ง: แผ่นหน้ากากบอกเนื้อวัสดุ (ขาว = มีเนื้อ ดำ = มองทะลุ) ต้องอยู่ท้ายแผ่นติดกัน ตัววาดเมืองตัดส่วนดำทิ้ง

ใช้งาน:  python 33_songkhla_land.py     รวมเป็น muay/sk/tex/fronts-sk2.webp กับ fronts-sk2-mask.webp (แผ่นละ 512 จุด 4 x 4)
ลายหินและปูนคำนวณจากสมการ ผิวรูปปั้นมาจาก songkhla_maid.py ไม่ได้ใช้ภาพถ่าย
"""
import json
import sys

import numpy as np
from PIL import Image, ImageDraw

import config as C

OUT, N = C.HERE / "muay" / "sk", 512
RNG = np.random.default_rng(7)


def cloud(g, seed, octaves=4, gain=.55):
    """เมฆต่อขอบสนิท ค่า 0..1"""
    r = np.random.default_rng(seed)
    f, amp = np.zeros((N, N)), 1.
    gx, gy = g if isinstance(g, tuple) else (g, g)
    y, x = np.mgrid[0:N, 0:N] / N
    for _ in range(octaves):
        v = r.random((gy, gx))
        a, b = x * gx, y * gy
        i, j = a.astype(int), b.astype(int)
        u, w = a - i, b - j
        u, w = u * u * (3 - 2 * u), w * w * (3 - 2 * w)
        i1, j1 = (i + 1) % gx, (j + 1) % gy
        i, j = i % gx, j % gy
        f += amp * ((v[j, i] * (1 - u) + v[j, i1] * u) * (1 - w) + (v[j1, i] * (1 - u) + v[j1, i1] * u) * w)
        gx, gy, amp = gx * 2, gy * 2, amp * gain
    return (f - f.min()) / np.ptp(f)


def shards(n, seed, sx=1., sy=1.):
    """รอยแตกแบบเซลล์ ต่อขอบสนิท: ระยะจากรอยแตก"""
    r = np.random.default_rng(seed)
    P = r.random((n, 2))
    y, x = np.mgrid[0:N, 0:N] / N
    f1, f2 = np.full((N, N), 9.), np.full((N, N), 9.)
    wx, wy = (cloud(5, seed + 1) - .5) * .10, (cloud(5, seed + 2) - .5) * .10
    for px, py in P:
        dx, dy = np.abs(x + wx - px), np.abs(y + wy - py)
        d = np.hypot(np.minimum(dx % 1, 1 - dx % 1) * sx, np.minimum(dy % 1, 1 - dy % 1) * sy)
        f2 = np.where(d < f1, f1, np.minimum(f2, d))
        f1 = np.minimum(f1, d)
    return f2 - f1


def k_rock():
    """หินดำเป็นชั้น: เส้นชั้นโค้ง รอยแตก เส้นแร่ขาวบาง ๆ (ย้อมสีได้)"""
    y, x = np.mgrid[0:N, 0:N] / N
    warp = (cloud(3, 1) - .5) * .30 + (cloud(8, 2) - .5) * .06
    ph = (y + warp) * 13
    bed = ph - np.floor(ph)
    k = np.random.default_rng(3).random(64)[np.floor(ph).astype(int) % 13]
    v = .56 + .16 * (k - .5) + .20 * (cloud(6, 4) - .5) + .26 * (cloud((40, 10), 5, 3) - .5)
    v -= .24 * np.exp(-(np.minimum(bed, 1 - bed) / .09) ** 2) * (.4 + .9 * cloud(5, 6))
    v += .10 * np.exp(-((bed - .20) / .10) ** 2)
    e = shards(26, 9, 1, 1.5)
    v -= .30 * np.exp(-(e / .007) ** 2) - .06 * np.exp(-((e - .018) / .010) ** 2)
    vein = np.abs(((x * 2 + y * 3 + (cloud(4, 11) - .5) * 1.1) % 1) - .5)
    v += .34 * np.exp(-((.5 - vein) / .006) ** 2) * (cloud(5, 12) > .55)
    return np.repeat(np.clip(v * 1.45, .12, 1)[..., None], 3, 2), np.ones((N, N))


def k_cem():
    """ปูนปั้นหยาบ: ริ้วย่น รูพรุน คราบ (ย้อมสีได้)"""
    a, b = cloud(7, 21, 4), cloud(16, 22, 3)
    fold = np.abs(cloud((26, 11), 23, 3) - .5) * 2
    v = .80 + .26 * (a - .5) + .20 * (b - .5) - .11 * np.exp(-(fold / .10) ** 2) + .05 * np.exp(-((fold - .22) / .10) ** 2)
    e = shards(60, 24)
    v -= .13 * np.exp(-(e / .006) ** 2) * (cloud(4, 25) > .45)
    v += .10 * (RNG.random((N, N)) - .5)
    return np.stack([np.clip(v * q, 0, 1) for q in (1, .985, .965)], -1), np.ones((N, N))


def crazy(n, seed, joint, wob=.06):
    """หินแผ่นแตกปูต่อกัน: (ความสว่างของแต่ละแผ่น, เนื้อหิน 0..1 โดย 0 คือร่อง)"""
    r = np.random.default_rng(seed)
    P, S = r.random((n, 2)), r.random(n)
    y, x = np.mgrid[0:N, 0:N] / N
    x, y = x + (cloud(5, seed + 1) - .5) * wob, y + (cloud(5, seed + 2) - .5) * wob
    f1, f2, k = np.full((N, N), 9.), np.full((N, N), 9.), np.zeros((N, N), int)
    for i, (px, py) in enumerate(P):
        dx, dy = np.abs(x - px) % 1, np.abs(y - py) % 1
        d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy))
        f2 = np.where(d < f1, f1, np.minimum(f2, d))
        k = np.where(d < f1, i, k)
        f1 = np.minimum(f1, d)
    return S[k], np.clip((f2 - f1) / joint, 0, 1)


def k_slate():
    """แผ่นหินแดงปูแบบแตกลายงาที่ฐานศาลา มีคราบดำ (ย้อมสีได้)"""
    c, j = crazy(46, 31, .012)
    v = .60 + .20 * (c - .5) + .22 * (cloud(9, 33) - .5) + .12 * (cloud(40, 34, 2) - .5)
    v *= .42 + .58 * j
    v *= 1 - .55 * np.clip(cloud(4, 35, 5) * 2.4 - 1.35, 0, 1)
    warm = .5 + .5 * cloud(6, 36)
    return np.stack([np.clip(v * 1.5 * q, 0, 1) for q in (1, .90 + .10 * warm, .88 + .12 * warm)], -1), np.ones((N, N))


def bricks(rows, cols, gap, seed, shift=.5, ragged=0.):
    """อิฐ/กระเบื้องเรียงสลับแนว: (ความสว่างต่อก้อน, 0 = ร่อง, ตำแหน่งแนวตั้งในก้อน)"""
    r = np.random.default_rng(seed)
    y, x = np.mgrid[0:N, 0:N] / N
    q = y * rows
    j = np.floor(q).astype(int)
    p = x * cols + (j % 2) * shift
    i = np.floor(p).astype(int) % cols
    S = r.random((rows, cols))
    u, w = p - np.floor(p), q - j
    e = np.minimum(np.minimum(u, 1 - u) / cols, np.minimum(w, 1 - w) / rows) * N
    return S[j % rows, i], np.clip((e - gap * (1 + ragged * (cloud(30, seed + 3, 2) - .5))) / 1.6, 0, 1), w


def k_pave():
    """อิฐตัวเล็กปูเป็นแนวโค้งรอบวงกลมของลาน: แผ่นละ 1 ม. (ย้อมสีได้)"""
    c, j, _ = bricks(10, 5, 1.2, 41, ragged=1.2)
    v = .78 + .17 * (c - .5) + .12 * (cloud(5, 42) - .5) + .16 * (cloud(90, 43, 2) - .5)
    v *= .56 + .44 * j
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, 2), np.ones((N, N))


def k_tile():
    """กระเบื้องดินเผาแผ่นเรียบเรียงเกล็ด: แผ่นละ 2 ม. (ย้อมสีได้)"""
    rows, cols = 11, 13
    c, j, w = bricks(rows, cols, .4, 51)
    v = .80 + .20 * (c - .5) + .14 * (cloud(5, 52) - .5) + .10 * (cloud(60, 53, 2) - .5)
    v *= (.66 + .34 * j) * (.72 + .34 * np.clip((1 - w) * 3.2, 0, 1) - .10 * w)              # ปลายล่างของแถวบนทอดเงาลงแถวล่าง
    v += .16 * np.exp(-((w - .93) / .05) ** 2)
    return np.repeat(np.clip(v[::-1], 0, 1)[..., None], 3, 2), np.ones((N, N))


def k_wood():
    """ไม้กระดานตีชิด (ฝ้าศาลา ม้านั่ง): 9 แผ่นต่อช่อง (ย้อมสีได้)"""
    y, x = np.mgrid[0:N, 0:N] / N
    q = x * 9
    k = np.floor(q).astype(int)
    u = q - k
    S = np.random.default_rng(61).random(9)[k % 9]
    v = .70 + .20 * (S - .5) + .26 * (cloud((60, 3), 62, 3) - .5) + .10 * (cloud(5, 63) - .5)
    v *= 1 - .62 * np.exp(-(np.minimum(u, 1 - u) / .045) ** 2)
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, 2), np.ones((N, N))


def k_step():
    """อิฐเก่าขึ้นตะไคร่ของบันไดขึ้นเขา: แผ่นละ 1 ม. ใช้สีของลายเอง"""
    c, j, _ = bricks(9, 4, 1.6, 71, ragged=1.8)
    moss = np.clip(cloud(5, 72, 5) * 2.6 - 1.25, 0, 1)
    v = (.80 + .30 * (c - .5) + .24 * (cloud(12, 73) - .5) + .12 * (cloud(70, 74, 2) - .5)) * (.50 + .50 * j)
    a = v[..., None] * np.array([.62, .47, .39])
    b = (.55 + .5 * cloud(40, 75, 3))[..., None] * np.array([.30, .34, .22])
    m = (moss * (.55 + .45 * (1 - j)))[..., None]
    return np.clip(a * (1 - m) + b * m, 0, 1), np.full((N, N), .5)


def k_naga():
    """เกล็ดพญานาคซ้อนเหลื่อมกัน: รอบตัว 8 เกล็ด ตามยาว 16 แถวต่อแผ่น (ย้อมสีได้)"""
    y, x = np.mgrid[0:N, 0:N] / N * 8
    v, done = np.full((N, N), .40), np.zeros((N, N), bool)
    for k in (2, 1, 0, -1, -2):                          # แถวหน้าทับแถวหลัง
        j = np.floor(y / .5) + k
        o = (j % 2) * .5
        dx, dy = x - o - np.round(x - o), y - j * .5
        r = np.hypot(dx / .54, dy / .74)
        hit = (r < 1) & ~done
        shade = .66 + .24 * np.clip(-dy / .74, -.4, 1) + .16 * np.exp(-((r - .80) / .08) ** 2) - .46 * np.clip((r - .90) / .10, 0, 1) - .12 * np.exp(-(dx / .035) ** 2) * (dy < .1)
        v = np.where(hit, shade, v)
        done |= hit
    v = v * (.94 + .12 * cloud(5, 82)) + .04 * (cloud(60, 83, 2) - .5)
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, 2), np.ones((N, N))


def drawn(paint, wide=1, tall=1):
    """วาดลายโปร่งด้วยเส้น 4 เท่าแล้วย่อ: paint(d, s) ได้ d = ตัววาด s = จำนวนจุดต่อช่อง"""
    q = N * 4
    m = Image.new("L", (q, q), 0)
    paint(ImageDraw.Draw(m), q)
    return np.asarray(m.resize((N, N), 3)) / 255


def x_lace():
    """ลายฉลุชายคา: ขอบไม้ทึบด้านบน แถวข้าวหลามตัดมีกากบาทในช่อง ปลายหยดด้านล่าง ซ้ำ 4 ช่วงต่อแผ่น"""
    def paint(d, s):
        k = s / 4
        d.rectangle([0, 0, s, s * .27], fill=255)
        for i in range(-1, 5):
            x, y, r = (i + .5) * k, s * .50, k * .50
            d.polygon([(x - r, y), (x, y - r * 1.15), (x + r, y), (x, y + r * 1.15)], fill=255)
            h = r * .62
            d.polygon([(x - h, y), (x, y - h * 1.15), (x + h, y), (x, y + h * 1.15)], fill=0)
            t = r * .13
            d.rectangle([x - h, y - t, x + h, y + t], fill=255)
            d.rectangle([x - t, y - h * 1.15, x + t, y + h * 1.15], fill=255)
            d.ellipse([x - r * .26, y - r * .26, x + r * .26, y + r * .26], fill=255)
            d.polygon([(x - r * .36, y + r * .85), (x + r * .36, y + r * .85), (x, s * .97)], fill=255)
            c, g = x + r, r * .34
            d.ellipse([c - g, s * .27 - g, c + g, s * .27 + g], fill=255)
            d.ellipse([c - g * .45, s * .27 - g * .45, c + g * .45, s * .27 + g * .45], fill=0)
            d.rectangle([x - t, s * .2, x + t, y - r], fill=255)
            d.polygon([(c - r * .20, y), (c + r * .20, y), (c, y + r * .95)], fill=255)
    m = drawn(paint)
    v = .72 + .16 * (cloud(20, 81, 3) - .5)
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, 2), m


def x_iron():
    """รั้วเหล็กดัด: ซี่ตั้ง ราวสองเส้น วงกลมระหว่างราว ปลายหอก (แผ่นละ 1.2 ม.)"""
    def paint(d, s):
        for y, w in ((.12, .030), (.27, .022), (.93, .030)):
            d.rectangle([0, s * (y + .06), s, s * (y + .06 + w)], fill=255)
        for i in range(8):
            x = (i + .5) * s / 8
            d.rectangle([x - s * .011, s * .10, x + s * .011, s], fill=255)
            d.polygon([(x - s * .026, s * .10), (x, 0), (x + s * .026, s * .10), (x, s * .13)], fill=255)
            c, y, r = (i + 1) * s / 8, s * .265, s * .050
            d.ellipse([c - r, y - r, c + r, y + r], outline=255, width=int(s * .014))
        d.ellipse([-s * .050, s * .215, s * .050, s * .315], outline=255, width=int(s * .014))
    return np.full((N, N, 3), .62), drawn(paint)


def x_net():
    """ตาข่ายสนามกีฬา/ลวดตาข่าย: ช่องข้าวหลามตัด 8 x 8"""
    y, x = np.mgrid[0:N, 0:N] / N
    a, b = ((x + y) * 8) % 1, ((x - y) * 8) % 1
    e = np.minimum(np.minimum(a, 1 - a), np.minimum(b, 1 - b))
    return np.full((N, N, 3), .82), np.clip((.075 - e) / .03, 0, 1)


def x_tuft():
    """กอหญ้าและหญ้าทะเล: ใบเรียวโค้งจากโคนล่าง"""
    r = np.random.default_rng(91)
    q = N * 4
    m, c = Image.new("L", (q, q), 0), Image.new("L", (q, q), 90)
    dm, dc = ImageDraw.Draw(m), ImageDraw.Draw(c)
    for k in range(120):
        x, lean, h, w = .5 + r.normal(0, .17), r.normal(0, .30), .42 + .55 * r.random(), .008 + .007 * r.random()
        x = min(max(x, .06), .94)
        L, R = [], []
        for i in range(13):
            t = i / 12
            u, v = x + lean * t ** 1.8 * h, 1 - h * t * (1 - .12 * abs(lean) * t)
            g = w * (1 - t) ** .7
            L.append((u * q - g * q, v * q))
            R.append((u * q + g * q, v * q))
        tone = int(80 + 150 * r.random())
        dm.polygon(L + R[::-1], fill=255)
        dc.polygon(L + R[::-1], fill=tone)
        dc.line([((a[0] + b[0]) / 2, a[1]) for a, b in zip(L, R)], fill=max(0, tone - 45), width=6)
    v = np.asarray(c.resize((N, N), 3)) / 255
    y = np.mgrid[0:N, 0:N][0] / N
    v = v * (1.05 - .55 * y ** 3)
    return np.repeat(np.clip(v, 0, 1)[..., None], 3, 2), np.asarray(m.resize((N, N), 3)) / 255


def baked():
    d = np.load(C.BUILD / "sculpt" / "maid.npz")["im"]
    return {n: (np.clip(d[k][..., :3] / 255, 0, 1), np.clip(d[k][..., 3], 0, 1)) for k, n in enumerate(("m_leg", "m_tail", "m_body", "m_head"))}


if __name__ == "__main__":
    T = baked() | {f.__name__: f() for f in (k_rock, k_cem, k_slate, k_pave, k_tile, k_wood, k_step, k_naga)}
    keep = C.BUILD / "land"
    keep.mkdir(exist_ok=True, parents=True)
    extra = json.loads((keep / "extra.json").read_text()) if (keep / "extra.json").exists() else []
    for n in extra:
        T[n] = (np.asarray(Image.open(keep / f"{n}.png").convert("RGB").resize((N, N), 3)) / 255, np.asarray(Image.open(keep / f"{n}-m.png").convert("L").resize((N, N), 3)) / 255)
    names = list(T)
    cut = [f() for f in (x_lace, x_iron, x_net, x_tuft)]
    names += ["-"] * (12 - len(names)) + ["x_lace", "x_iron", "x_net", "x_tuft"]
    assert len(names) == 16, "ช่องแผ่นลายเต็ม"
    T |= dict(zip(names[12:], cut)) | {"-": (np.full((N, N, 3), .5), np.full((N, N), .5))}
    col, msk = Image.new("RGB", (N * 4, N * 4)), Image.new("L", (N * 2, N * 2), 128)
    for i, n in enumerate(names):
        c, m = T[n]
        col.paste(Image.fromarray(np.round(c * 255).astype("u1")), (i % 4 * N, i // 4 * N))
        msk.paste(Image.fromarray(np.round(m * 255).astype("u1")).resize((N // 2, N // 2), 3), (i % 4 * N // 2, i // 4 * N // 2))
    col.save(OUT / "tex" / "fronts-sk2.webp", quality=82, method=6)
    msk.save(OUT / "tex" / "fronts-sk2-mask.webp", quality=72, method=6)
    (OUT / "data" / "fronts-sk2.json").write_text(json.dumps(names, separators=(",", ":")))
    print("แผ่นลาย", names, (OUT / "tex" / "fronts-sk2.webp").stat().st_size)
