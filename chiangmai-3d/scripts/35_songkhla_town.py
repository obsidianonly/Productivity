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


# ------------------------------------------------------------------ เมืองเก่า
def o_plas():
    """ผนังปูนเก่า 4 x 4 ม. บน = ใต้ชายคา มีคราบน้ำฝนไหล ล่าง = โคนผนัง ชื้น ปูนร่อน (ย้อมสีได้ ยกเว้นรอยร่อน)"""
    r = np.random.default_rng(401)
    y = np.linspace(0, 1, N)[:, None]
    v = .80 + .11 * (cloud(3, 402, 4) - .5) + .07 * (cloud(9, 403, 3) - .5) + .035 * (cloud(60, 404, 2) - .5)
    st = np.zeros((N, N))                                   # คราบน้ำฝน: เส้นตั้งเข้มจากขอบบน จางลงข้างล่าง ยาวไม่เท่ากัน
    for _ in range(70):
        c, w, k, L = r.integers(N), r.uniform(1.5, 11), r.uniform(.12, .85) ** 1.5, r.uniform(.05, .56) ** 1.3 + .03
        d = np.abs((np.arange(N) - c + 3 * np.sin(y * r.uniform(4, 14) + c) + N / 2) % N - N / 2)
        st += k * np.exp(-(d / (w * (.6 + .6 * y / L))) ** 2) * np.clip(1 - y / L, 0, 1) ** .9
    st = np.clip(st, 0, 1.1) * (.55 + .8 * cloud(14, 405, 3))
    st += .55 * np.clip(1 - y / (.035 + .06 * cloud(12, 406, 3)), 0, 1)
    edge = .74 + .17 * cloud(4, 407, 4) + .05 * (cloud(24, 408, 2) - .5)            # ความชื้นจากพื้น
    damp = np.clip((y - edge) / .035, 0, 1)
    rim = np.exp(-((y - edge) / .010) ** 2)
    foot = np.clip((y - .955 + .05 * (cloud(14, 409, 3) - .5)) / .04, 0, 1)
    c = one(v) * (1 - st[..., None] * np.array([.40, .39, .40])) * (1 - damp[..., None] * np.array([.10, .12, .17]) * (.6 + .8 * cloud(16, 410, 3))[..., None]) * (1 - .10 * rim[..., None]) * (1 - foot[..., None] * np.array([.34, .28, .36]))
    m = np.ones((N, N))
    bare = cloud(5, 411, 4) + .55 * np.exp(-((y - .86) / .13) ** 2) + .10 * (cloud(40, 412, 2) - .5) - .5 * (y > .965) - .4 * (y < .5)     # ปูนร่อน เห็นปูนรองพื้น
    k = np.clip((bare - 1.10) / .012, 0, 1)
    ink = k - np.roll(k, 3, 0)                              # ขอบบนมีเงา ขอบล่างรับแสง: เห็นเป็นรอยบุ๋ม
    under = one(.60 + .20 * (cloud(20, 413, 3) - .5)) * np.array([1.0, .93, .83])
    g = np.clip((bare - 1.24) / .012, 0, 1)                 # ร่อนลึกถึงอิฐ
    yy, xx = np.mgrid[0:N, 0:N]
    row = yy // 9
    bx = (xx + (row % 2) * 13) % 26
    tone = np.random.default_rng(414).random((N // 9 + 2, N // 26 + 2))[row, (xx + (row % 2) * 13) // 26 % (N // 26)]
    brick = np.where(((yy % 9 < 1.5) | (bx < 1.6))[..., None], np.array([.60, .56, .48]), np.array([.60, .335, .235]) * (.78 + .42 * tone)[..., None])
    under = under * (1 - g[..., None]) + brick * g[..., None]
    c = c * (1 - k[..., None]) + under * k[..., None]
    m = m * (1 - k) + .5 * k
    c *= (1 - .45 * np.clip(ink, 0, 1) + .12 * np.clip(-ink, 0, 1))[..., None]
    im = Image.new("L", (N * 2, N * 2), 0)                  # รอยแตกลายงา
    d = ImageDraw.Draw(im)
    for _ in range(9):
        x, q, a = r.random() * N * 2, r.random() * N * 2, r.uniform(1.0, 2.1)
        for _ in range(r.integers(20, 60)):
            a += r.normal(0, .38)
            a = np.clip(a, .5, 2.6)
            e = (x + np.cos(a) * 9, q + np.sin(a) * 9)
            for o in (-2 * N, 0, 2 * N):
                d.line([(x + o, q), (e[0] + o, e[1])], fill=150, width=2)
            x, q = e
    crack = np.asarray(im.resize((N, N), 3)) / 255
    return c * (1 - .55 * crack)[..., None], m


def o_terra():
    """ลานกระเบื้องดินเผาสีส้ม แผ่นละ 4 ม. กระเบื้อง 13 x 13"""
    r = np.random.default_rng(421)
    n, q = 13, N * 2
    e = np.round(np.linspace(0, q, n + 1)).astype(int)
    c = np.zeros((q, q, 3)) + np.array([.63, .53, .43])
    for i in range(n):
        for j in range(n):
            g = np.array([.715, .425, .270]) * r.uniform(.88, 1.08) + np.array([.03, .015, .0]) * r.normal()
            c[e[j] + 3:e[j + 1] - 3, e[i] + 3:e[i + 1] - 3] = g
            c[e[j] + 3:e[j] + 6, e[i] + 3:e[i + 1] - 3] = g * 1.08
            c[e[j + 1] - 6:e[j + 1] - 3, e[i] + 3:e[i + 1] - 3] = g * .88
    c = np.asarray(Image.fromarray((np.clip(c, 0, 1) * 255).astype("u1")).resize((N, N), 3)) / 255
    s = .86 + .28 * cloud(4, 422, 4) + .10 * (cloud(48, 423, 2) - .5)
    return c * s[..., None], np.full((N, N), .5)


class Wall:
    """ผืนผ้าใบภาพวาดผนัง 4 x 2 ม. พิกัดเป็นเมตร แกนตั้งชี้ขึ้น"""

    def __init__(self, bg):
        self.k = N                                          # 4 เท่าของลายจริง
        self.im = Image.new("RGB", (4 * self.k, 2 * self.k), tuple(int(v * 255) for v in bg))
        self.d = ImageDraw.Draw(self.im)

    def p(self, P):
        return [(x * self.k, (2 - y) * self.k) for x, y in P]

    @staticmethod
    def smooth(P, shut=True, n=9):
        """เส้นโค้งเรียบผ่านทุกจุด"""
        P = np.array(P, float)
        m, out = len(P), []
        for i in range(m if shut else m - 1):
            a, b, c, d = (P[(i + q) % m] if shut else P[min(max(i + q, 0), m - 1)] for q in (-1, 0, 1, 2))
            for t in np.linspace(0, 1, n, endpoint=False):
                out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
        return [tuple(q) for q in out] + ([] if shut else [tuple(P[-1])])

    def shape(self, P, c, line=(.20, .13, .09), w=7, soft=True):
        P = self.p(self.smooth(P) if soft else P)
        self.d.polygon(P, fill=tuple(int(v * 255) for v in c))
        if line:
            self.d.line(P + P[:2], fill=tuple(int(v * 255) for v in line), width=w, joint="curve")

    def line(self, P, c=(.20, .13, .09), w=7, soft=True):
        self.d.line(self.p(self.smooth(P, False) if soft else P), fill=tuple(int(v * 255) for v in c), width=w, joint="curve")

    def oval(self, x, y, a, b, c, line=(.20, .13, .09), w=7):
        self.shape([(x + a * np.cos(t), y + b * np.sin(t)) for t in np.linspace(0, 2 * np.pi, 25)[:-1]], c, line, w, False)

    def box(self, x0, y0, x1, y1, c, line=(.20, .13, .09), w=7):
        self.shape([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], c, line, w, False)

    def head(self, x, y, r, f=1, hair=(.80, .79, .76), skin=(.80, .58, .42), glasses=False, hat=None):
        """ศีรษะผู้สูงวัยยิ้ม หันหน้าไปทาง f"""
        S = lambda P: [(x + f * a * r, y + b * r) for a, b in P]
        self.shape(S([(-.10, -1.55), (.42, -1.45), (.40, -.75), (-.35, -.75)]), tuple(v * .88 for v in skin))
        self.shape(S([(-.80, .15), (-.62, .80), (.05, 1.02), (.62, .72), (.80, .22), (.98, -.08), (.84, -.24), (.80, -.62), (.45, -.98), (-.10, -.92), (-.60, -.50)]), skin)
        self.shape(S([(-.88, -.10), (-.98, .45), (-.55, 1.06), (.10, 1.20), (.66, .92), (.40, .74), (-.20, .72), (-.42, .30), (-.44, -.08), (-.62, -.30)]), hair)
        self.oval(x - f * .34 * r, y - .02 * r, .13 * r, .20 * r, tuple(v * .92 for v in skin), w=5)
        self.line(S([(.42, .22), (.56, .28), (.70, .20)]), w=6)
        self.line(S([(.36, .44), (.54, .54), (.74, .44)]), hair, 9)
        self.line(S([(.30, -.44), (.52, -.60), (.80, -.44)]), (.45, .16, .12), 7)
        self.line(S([(.22, -.20), (.32, -.36)]), tuple(v * .72 for v in skin), 5)
        if glasses:
            self.oval(x + f * .56 * r, y + .20 * r, .20 * r, .17 * r, tuple(v * 1.04 for v in skin), (.12, .10, .10), 6)
            self.line(S([(.36, .22), (-.28, .16)]), (.12, .10, .10), 5)
        if hat:
            self.shape(S([(-1.35, .48), (-.80, .74), (.0, .82), (.85, .72), (1.40, .42), (.60, .56), (-.55, .60)]), hat)
            self.shape(S([(-.74, .72), (-.52, 1.32), (.05, 1.46), (.60, 1.28), (.78, .70), (.0, .80)]), hat)

    def limb(self, P, w, c, hand=(.80, .58, .42)):
        """แขนขา: เส้นหนามีขอบ และมือที่ปลาย"""
        Q = self.p(self.smooth(P, False))
        for ww, cc in ((w + .026, (.20, .13, .09)), (w, c)):
            q = int(ww * self.k)
            f = tuple(int(v * 255) for v in cc)
            self.d.line(Q, fill=f, width=q, joint="curve")
            for a, b in (Q[0], Q[-1]):
                self.d.ellipse([a - q / 2, b - q / 2, a + q / 2, b + q / 2], fill=f)
        if hand:
            self.oval(P[-1][0], P[-1][1], w * .52, w * .48, hand, w=5)

    def done(self, seed):
        """ทำให้ดูเก่า: สีซีด มีคราบ ขอบเลือนไปกับผนัง"""
        a = np.asarray(self.im.filter(ImageFilter.GaussianBlur(1.6)).resize((N, N // 2), 3)) / 255
        w = np.stack([cloud(c, seed + i, 4)[:N // 2] for i, c in enumerate((3, 22, 70))])
        wall = np.array([.815, .775, .690]) * (.90 + .20 * w[0])[..., None]
        x, y = np.meshgrid(np.linspace(0, 1, N), np.linspace(0, 1, N // 2))
        rim = np.minimum(np.minimum(x, 1 - x) * 2, np.minimum(y, 1 - y)) + .10 * (w[1] - .5)
        k = np.clip(rim / .055, 0, 1) * np.clip(1.25 - 1.6 * np.clip(w[2] * .55 + w[1] * .55 - .50, 0, 1), .12, 1)
        a = a * .90 + a.mean(2, keepdims=True) * .10
        return wall * (1 - k[..., None]) + a * (.88 + .24 * w[1])[..., None] * k[..., None]


def o_mural():
    """ภาพวาดผนังสองภาพ (ออกแบบใหม่ ไม่ได้ลอกงานของศิลปินจริง): บน = รถเข็นกาแฟโบราณ ล่าง = โต๊ะน้ำชากับแมวส้ม"""
    g = Wall((.86, .77, .60))
    g.shape([(0, 0), (4, 0), (4, .34), (0, .30)], (.62, .52, .42), None, soft=False)
    for k in range(5):                                      # ตึกเก่าจาง ๆ ข้างหลัง
        x = .05 + k * .80
        g.box(x, .33, x + .78, 1.36 + .14 * (k % 2), ((.80, .66, .52), (.74, .72, .62), (.82, .70, .50))[k % 3], (.62, .50, .38), 4)
        for q in (.14, .46):
            g.box(x + q, .98, x + q + .18, 1.30, (.56, .62, .56), (.55, .46, .36), 4)
        g.box(x + .10, .33, x + .68, .82, (.60, .47, .35), (.52, .42, .32), 4)
    W_, BR = (.93, .90, .82), (.50, .29, .16)
    for x in (.94, 2.62):
        g.box(x, .9, x + .045, 1.90, (.66, .46, .28))
    for k in range(9):                                      # กันสาดลายทาง
        x = .70 + k * .245
        g.shape([(x, 1.99), (x + .245, 1.99), (x + .245, 1.80), (x + .1225, 1.745), (x, 1.80)], (.16, .44, .42) if k % 2 else W_, soft=False)
    g.shape([(1.40, .96), (1.36, 1.28), (1.44, 1.47), (1.62, 1.53), (1.80, 1.47), (1.88, 1.28), (1.84, .96)], W_)     # คนขาย
    g.line([(1.62, 1.50), (1.62, 1.02)], w=5)
    g.head(1.63, 1.665, .098, 1, hat=(.86, .70, .40))
    g.limb([(1.43, 1.42), (1.27, 1.40), (1.24, 1.56)], .085, W_)
    g.shape([(1.13, 1.56), (1.34, 1.56), (1.32, 1.69), (1.15, 1.69)], (.72, .70, .66))
    g.line([(1.33, 1.62), (1.56, 1.50), (1.84, 1.32), (1.97, 1.16)], (.38, .20, .10), 15)      # สายกาแฟ
    g.limb([(1.82, 1.42), (1.96, 1.26), (1.99, 1.16)], .085, W_)
    g.shape([(1.90, 1.06), (2.06, 1.06), (2.08, 1.19), (1.88, 1.19)], (.90, .88, .82))
    for x in (1.16, 2.44):                                  # รถเข็น
        g.oval(x, .30, .235, .235, (.24, .19, .16))
        g.oval(x, .30, .175, .175, (.72, .60, .44), w=5)
        for a in np.arange(6) * np.pi / 3 + .3:
            g.line([(x, .30), (x + .17 * np.cos(a), .30 + .17 * np.sin(a))], w=9, soft=False)
        g.oval(x, .30, .040, .040, (.24, .19, .16))
    g.box(.84, .40, 2.76, .98, BR)
    for k in range(4):
        g.box(.90 + k * .46, .47, 1.30 + k * .46, .91, (.60, .37, .21), w=5)
        g.box(.95 + k * .46, .52, 1.25 + k * .46, .86, (.54, .32, .18), w=4)
    g.box(.78, .97, 2.82, 1.045, (.68, .45, .27))
    g.box(2.12, 1.045, 2.70, 1.46, (.76, .84, .82))          # ตู้กระจกใส่ขนม
    for j in range(2):
        g.line([(2.12, 1.05 + .20 * j), (2.70, 1.05 + .20 * j)], BR, 9, False)
        for k in range(4):
            g.oval(2.20 + k * .138, 1.10 + .20 * j, .058, .044, ((.86, .62, .30), (.90, .82, .62), (.74, .44, .22))[(k + j) % 3], w=4)
    g.box(2.10, 1.45, 2.72, 1.50, BR)
    g.box(.90, 1.045, 1.20, 1.36, (.80, .60, .24))           # หม้อต้มทองเหลือง
    g.oval(1.05, 1.37, .155, .045, (.88, .70, .34))
    g.oval(1.05, 1.42, .030, .030, (.50, .29, .16), w=4)
    g.line([(.90, 1.14), (.80, 1.17), (.76, 1.24)], (.62, .44, .16), 13)
    for k in range(3):
        g.line([(.98 + k * .07, 1.46), (.95 + k * .07, 1.55), (1.00 + k * .07, 1.63), (.97 + k * .07, 1.71)], (.96, .93, .86), 6)
    for k, c in enumerate(((.72, .16, .12), (.90, .86, .74), (.18, .36, .52))):
        g.box(1.29 + k * .115, 1.045, 1.385 + k * .115, 1.19, c, w=5)
        g.line([(1.29 + k * .115, 1.12), (1.385 + k * .115, 1.12)], W_, 10, False)
    g.box(3.16, .28, 3.44, .33, (.70, .22, .16))             # ลูกค้านั่งเก้าอี้
    for x in (3.19, 3.40):
        g.line([(x, .30), (x + (x - 3.30) * .25, .04)], (.60, .18, .13), 15, False)
    g.limb([(3.32, .42), (3.04, .44), (3.00, .12)], .13, (.24, .32, .42), None)
    g.shape([(2.86, .03), (3.08, .03), (3.07, .10), (2.98, .13), (2.90, .09)], (.32, .20, .14))
    g.shape([(3.16, .36), (3.12, .74), (3.20, .98), (3.34, 1.04), (3.48, .96), (3.52, .66), (3.48, .36)], (.72, .34, .24))
    g.head(3.30, 1.17, .098, -1, hair=(.20, .16, .14))
    g.limb([(3.30, .90), (3.14, .72), (2.98, .86)], .078, (.72, .34, .24))
    g.shape([(2.89, .84), (3.00, .84), (3.02, .95), (2.87, .95)], W_)
    top = g.done(431)
    # ---------------- โต๊ะน้ำชา
    g = Wall((.78, .80, .70))
    g.shape([(0, 0), (4, 0), (4, .30), (0, .30)], (.56, .44, .36), None, soft=False)
    for k in range(9):
        g.line([(k * .5, .30), (k * .5 - .22, 0)], (.46, .35, .28), 5, False)
    g.box(0, .30, 4, .92, (.50, .62, .54), None)
    g.line([(0, .92), (4, .92)], (.40, .30, .22), 14, False)
    g.box(1.56, 1.12, 2.40, 1.90, (.42, .28, .18))           # หน้าต่างบานเกล็ด
    for x in (1.61, 2.00):
        g.box(x, 1.17, x + .35, 1.85, (.30, .48, .46), w=5)
        for k in range(10):
            g.line([(x + .03, 1.215 + k * .064), (x + .32, 1.215 + k * .064)], (.20, .34, .33), 7, False)
    g.line([(3.30, 2.0), (3.30, 1.86)], w=6)                 # กรงนก
    g.oval(3.30, 1.66, .17, .20, (.84, .80, .68))
    for k in range(-3, 4):
        g.line([(3.30 + k * .052, 1.66 - .19 * np.sqrt(1 - (k / 3.6) ** 2)), (3.30 + k * .052, 1.66 + .19 * np.sqrt(1 - (k / 3.6) ** 2))], (.46, .32, .18), 5, False)
    g.shape([(3.22, 1.60), (3.28, 1.68), (3.37, 1.67), (3.41, 1.63), (3.34, 1.57), (3.26, 1.56)], (.86, .62, .18), w=5)
    g.oval(.52, 1.56, .20, .20, (.92, .90, .82))             # นาฬิกา
    g.line([(.52, 1.56), (.52, 1.70)], w=9, soft=False)
    g.line([(.52, 1.56), (.61, 1.52)], w=9, soft=False)

    def sit(x, f, shirt, pants, hair, **k):
        """คนนั่งเก้าอี้หันไปทาง f"""
        X = lambda P: [(x + f * a, b) for a, b in P]
        for a in (-.17, .15):
            g.line(X([(a, .50), (a * 1.2, .05)]), (.40, .24, .14), 17, False)
        g.shape(X([(-.21, .50), (.20, .50), (.20, .56), (-.21, .56)]), (.56, .35, .20), soft=False)
        g.line(X([(-.19, .54), (-.25, .98)]), (.40, .24, .14), 17, False)
        g.limb(X([(-.02, .64), (.34, .63), (.37, .16)]), .150, pants, None)
        g.shape(X([(.28, .04), (.52, .04), (.50, .10), (.40, .14), (.31, .12)]), (.30, .20, .15))
        g.shape(X([(-.17, .56), (-.20, .90), (-.12, 1.16), (.02, 1.22), (.13, 1.14), (.16, .88), (.13, .56)]), shirt)
        g.head(x + f * .02, 1.36, .108, f, hair, **k)
    sit(1.02, 1, (.92, .90, .82), (.30, .36, .44), (.82, .81, .78), glasses=True)
    sit(2.96, -1, (.44, .56, .62), (.52, .40, .30), (.70, .68, .65))
    g.box(1.955, .10, 2.045, .74, (.46, .30, .20))           # โต๊ะหินอ่อน
    g.shape([(1.80, .04), (2.20, .04), (2.10, .14), (1.90, .14)], (.46, .30, .20))
    g.oval(2.0, .78, .50, .075, (.90, .89, .84))
    g.shape([(1.90, .80), (1.86, .92), (1.93, 1.00), (2.07, 1.00), (2.14, .92), (2.10, .80)], (.56, .24, .16))
    g.oval(2.0, 1.02, .030, .024, (.56, .24, .16), w=4)
    g.line([(2.13, .90), (2.24, .94), (2.27, 1.01)], (.56, .24, .16), 15)
    g.line([(1.87, .96), (1.77, .94), (1.80, .84), (1.89, .84)], (.36, .15, .10), 9)
    for x in (1.68, 2.36):
        g.shape([(x - .055, .80), (x + .055, .80), (x + .070, .88), (x - .070, .88)], (.94, .93, .88), w=5)
    g.limb([(1.06, 1.08), (1.26, .90), (1.52, .98)], .086, (.92, .90, .82))
    g.shape([(1.47, .94), (1.60, .94), (1.62, 1.04), (1.45, 1.04)], (.94, .93, .88), w=5)
    g.shape([(2.30, 1.06), (2.66, 1.02), (2.70, 1.40), (2.34, 1.44)], (.90, .88, .80), soft=False)      # หนังสือพิมพ์
    for k in range(6):
        g.line([(2.37 + .003 * k, 1.14 + k * .042), (2.63 + .004 * k, 1.11 + k * .042)], (.50, .48, .44), 5, False)
    g.box(2.40, 1.355, 2.62, 1.395, (.34, .32, .30), None)
    g.limb([(2.92, 1.08), (2.80, .94), (2.67, 1.09)], .086, (.44, .56, .62))
    c = (.86, .54, .24)                                      # แมวส้มนอนหมอบ
    g.shape([(3.40, .06), (3.36, .22), (3.46, .34), (3.66, .36), (3.82, .28), (3.86, .08)], c)
    g.line([(3.84, .10), (3.96, .16), (3.95, .30), (3.88, .38)], c, 32)
    for k in range(4):
        g.line([(3.55 + k * .075, .345 - .012 * k), (3.56 + k * .075, .24 - .01 * k)], (.66, .36, .14), 11)
    g.shape([(3.30, .30), (3.31, .40), (3.28, .52), (3.36, .46), (3.45, .46), (3.53, .52), (3.51, .39), (3.50, .29), (3.40, .24)], c)
    g.line([(3.34, .37), (3.37, .355), (3.40, .37)], w=6)
    g.line([(3.43, .37), (3.46, .355), (3.49, .37)], w=6)
    g.shape([(3.40, .335), (3.43, .335), (3.415, .315)], (.70, .30, .26), None)
    bot = g.done(441)
    return np.concatenate([top, bot]), np.full((N, N), .5)


def drawn(name):
    """ลายที่ปั้นและเรนเดอร์ใน Blender โดย 37_songkhla_oldtown.py"""
    def f():
        raise SystemExit(f"ยังไม่มีลาย {name}: เรียก 37_songkhla_oldtown.py ก่อน")
    f.__name__, f.made = name, True
    return f


PARKS = [k_rub, k_flow]
TOWN = [o_plas, o_terra, o_mural, *map(drawn, ("o_fold", "o_front", "o_rooma", "o_roomb", "o_shrine", "o_lap"))]
CUT = [*map(drawn, ("x_win", "x_bal", "x_orn")), x_bush, x_flow]


if __name__ == "__main__":
    KEEP.mkdir(exist_ok=True, parents=True)
    want = set(sys.argv[1:])
    fs = PARKS + TOWN
    slot = [f.__name__ for f in fs] + ["-"] * (16 - len(fs) - len(CUT)) + [f.__name__ for f in CUT]
    assert len(slot) == 16, "ช่องแผ่นลายเต็ม"
    for f in fs + CUT:
        p = KEEP / f"{f.__name__}.npz"
        if p.exists() and (hasattr(f, "made") or want and f.__name__ not in want):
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
