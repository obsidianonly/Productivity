"""ขั้นที่ 10: ปั้นตัวละครของเกม (นักท่องเที่ยว ชาย หญิงนุ่งซิ่น พระ แม่ค้า รูปปั้นกษัตริย์) จากรูปทรงคณิตศาสตร์

วิธี: รวมทรงรี/แคปซูลเป็นผิวเดียวแบบเนื้อเดียวกัน (signed distance) -> marching cubes -> ลดจำนวนสามเหลี่ยมด้วย Blender
      -> คำนวณว่าแต่ละจุดขยับตามกระดูกชิ้นไหน (ท่าเดินคำนวณสดในเกม)
ใช้งาน:  python 10_game_people.py [ชื่อ ...]
ผลลัพธ์: game/data/people.json
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

import config as C

OUT = C.HERE / "game" / "data" / "people.json"
# แกน: x = ซ้ายมือของตัวละคร, y = ขึ้น, z = ข้างหน้า (หน่วยเมตร ตัวสูง 1.70)
SKIN, HAIR, SHIRT, PANTS, SHOES, EXTRA, DARK, TRIM = range(8)
SH, EL, WR = (.170, 1.378, -.006), (.224, 1.115, -.012), (.254, .880, .028)
HP, KN, AN = (.088, .925, 0), (.098, .505, .012), (.102, .085, -.018)
m = lambda p: (-p[0], p[1], p[2])
RIG = [  # จุดหมุน, กระดูกแม่, ปลาย, รัศมีโดยประมาณ
    ((0, .97, 0), -1, (0, 1.04, 0), .13), ((0, 1.09, 0), 0, (0, 1.36, 0), .13), ((0, 1.455, -.005), 1, (0, 1.68, .01), .085),
    (SH, 1, EL, .046), (EL, 3, (.272, .80, .045), .034), (m(SH), 1, m(EL), .046), (m(EL), 5, (-.272, .80, .045), .034),
    (HP, 0, KN, .075), (KN, 7, AN, .046), (AN, 8, (.108, .03, .15), .04), (m(HP), 0, m(KN), .075), (m(KN), 10, m(AN), .046), (m(AN), 11, (-.108, .03, .15), .04)]
A = np.array


# ---------------------------------------------------------------- รูปทรงพื้นฐาน
def ell(p, c, r):
    q = (p - A(c)) / A(r)
    k0 = np.linalg.norm(q, axis=-1)
    k1 = np.linalg.norm(q / A(r), axis=-1)
    return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -min(r))


def cap(p, a, b, ra, rb=None, flat=1.0):
    """แคปซูลปลายรัศมีต่างกัน; flat < 1 = แบนหน้า-หลัง"""
    rb = ra if rb is None else rb
    s = A((1, 1, 1 / flat))
    p, a, b = p * s, A(a) * s, A(b) * s
    d = b - a
    t = np.clip(((p - a) @ d) / (d @ d), 0, 1)
    return (np.linalg.norm(p - a - t[..., None] * d, axis=-1) - (ra + (rb - ra) * t)) * min(1, (1 + flat) / 2)


def box(p, c, h, r, rx=0., rz=0.):
    q = p - A(c)
    if rx:
        c_, s_ = np.cos(rx), np.sin(rx)
        q = np.stack([q[..., 0], c_ * q[..., 1] - s_ * q[..., 2], s_ * q[..., 1] + c_ * q[..., 2]], -1)
    if rz:
        c_, s_ = np.cos(rz), np.sin(rz)
        q = np.stack([c_ * q[..., 0] - s_ * q[..., 1], s_ * q[..., 0] + c_ * q[..., 1], q[..., 2]], -1)
    d = np.abs(q) - (A(h) - r)
    return np.linalg.norm(np.maximum(d, 0), axis=-1) + np.minimum(d.max(-1), 0) - r


def cone(p, y0, y1, r0, r1, c=(0, 0), ex=1.0, ez=1.0):
    """กรวยตัดแนวตั้ง หน้าตัดวงรี"""
    x, z = (p[..., 0] - c[0]) / ex, (p[..., 2] - c[1]) / ez
    t = np.clip((p[..., 1] - y0) / (y1 - y0), 0, 1)
    d = (np.hypot(x, z) - (r0 + (r1 - r0) * t)) * min(ex, ez)
    return np.maximum(d, np.maximum(y0 - p[..., 1], p[..., 1] - y1))


def U(k, *d):
    o = d[0]
    for b in d[1:]:
        h = np.clip(.5 + .5 * (b - o) / k, 0, 1)
        o = b * (1 - h) + o * h - k * h * (1 - h)
    return o


def cut(k, a, b):
    return -U(k, -a, -b)


below, above = (lambda p, y: p[..., 1] - y), (lambda p, y: y - p[..., 1])
both = lambda f, p: np.minimum(f(p), f(p * A((-1, 1, 1))))
wave = lambda p, f=38, a=.004, sk=.6: a * np.sin(p[..., 0] * f + p[..., 1] * f * sk) * np.sin(p[..., 2] * f * .8 + p[..., 1] * f * .35)


# ---------------------------------------------------------------- ร่างกายและเสื้อผ้า
def head(p, k=1.06):
    c = A((0, 1.50, 0))
    q = c + (p - c) / k
    skull = ell(q, (0, 1.612, -.004), (.077, .098, .096))
    jaw = ell(q, (0, 1.553, .026), (.056, .072, .064))
    d = U(.045, skull, jaw, ell(q, (0, 1.523, .052), (.026, .020, .020)))
    d = U(.018, d, ell(q, (0, 1.573, .099), (.0115, .022, .016)), ell(q, (0, 1.562, .104), (.016, .010, .012)))         # จมูก
    d = U(.012, d, both(lambda r: ell(r, (.078, 1.580, -.006), (.012, .030, .020)), q))                                  # หู
    d = U(.016, d, ell(q, (0, 1.535, .083), (.022, .006, .010)))                                                       # ปาก
    neck = cap(p, (0, 1.40, -.014), (0, 1.53, -.004), .054, .050)
    return U(.03, d * k, neck)


def face(p, k=1.06):
    c = A((0, 1.50, 0))
    q = c + (p - c) / k
    eye = both(lambda r: ell(r, (.031, 1.596, .0835), (.0115, .0105, .010)), q)
    brow = both(lambda r: cap(r, (.017, 1.6165, .0885), (.046, 1.6185, .0755), .0042, .003), q)
    return np.minimum(eye, brow) * k


def lips(p, k=1.06):
    c = A((0, 1.50, 0))
    q = c + (p - c) / k
    return ell(q, (0, 1.536, .0895), (.019, .0052, .0065)) * k


def arm(p, a=1.0, r=1.0):
    def one(q):
        d = U(.03, cap(q, SH, EL, .046 * r, .038 * r), cap(q, EL, WR, .040 * r, .026 * r))
        palm = ell(q, (.267, .838, .040), (.020, .048, .032))
        tip = cap(q, (.270, .815, .044), (.266, .765, .058), .021, .015, 1)
        th = cap(q, (.258, .850, .062), (.246, .806, .085), .012, .0095)
        return U(.016, d, palm, tip, th)
    return both(one, p) if a else one(p)


def legs(p, r=1.0):
    def one(q):
        d = U(.04, cap(q, HP, KN, .076 * r, .050 * r), cap(q, KN, AN, .047 * r, .031 * r), ell(q, (.103, .385, -.022), (.045 * r, .10, .046 * r)))
        return U(.03, d, ell(q, (.104, .045, .03), (.036, .036, .085)))
    return both(one, p)


def torso(p, w=1.0, ch=1.0, wa=1.0, hi=1.0):
    d = U(.07, ell(p, (0, 1.285, -.004), (.150 * w, .175, .104 * ch)), ell(p, (0, 1.09, 0), (.132 * wa, .15, .094 * wa)), ell(p, (0, .965, -.008), (.152 * hi, .125, .110 * hi)))
    return U(.05, d, both(lambda q: cap(q, (.02, 1.420, -.012), SH, .060, .042 * w), p), cap(p, (0, 1.37, -.012), (0, 1.43, -.012), .085, .058))


def tee(p, sleeve=.60, hem=.885, w=1.0, ease=.013, flare=1.0, neck=1.440, tuck=False, **kw):
    e = A(SH) + (A(EL) - A(SH)) * sleeve
    body = torso(p, w, **kw) - ease
    if not tuck:
        body = U(.05, body, cone(p, hem - .05, 1.16, .180 * flare, .143 * w, (0, -.008), 1, .80))
    body = np.maximum(body, above(p, hem + .012 * np.cos(p[..., 0] * 9)))
    d = (A(EL) - A(SH)) / np.linalg.norm(A(EL) - A(SH))

    def slv(q):
        s = cap(q, SH, tuple(e + d * .06), .050 * w, .061)
        return np.maximum(s, (q - e) @ d)
    s = both(slv, p)
    o = U(.045, body, s) + wave(p, 26, .0035)
    o = np.maximum(o, -(np.linalg.norm((p - A((0, neck + .055, .030))) * A((1, 1, .9)), axis=-1) - .088))               # คอเสื้อ
    return np.maximum(o, below(p, neck + .01))


under = lambda p: .017 * np.clip((p[..., 1] - .860) / .035, 0, 1)                     # กางเกงใต้ชายเสื้อหดเข้า ไม่ให้ทะลุเสื้อ


def shorts(p, hem=.565, hi=1.0, r1=.098):
    leg = both(lambda q: np.maximum(cap(q, HP, (.106, hem - .09, .004), .092 * hi, r1), above(q, hem)), p)
    return np.maximum(U(.04, ell(p, (0, .955, -.008), (.163 * hi, .115, .120 * hi)), leg), below(p, 1.02)) + wave(p, 22, .003) + under(p)


def trousers(p, hem=.075, hi=1.0, r=.062):
    leg = both(lambda q: np.maximum(U(.05, cap(q, HP, KN, .090 * hi, .066), cap(q, KN, (.104, .02, -.014), .066, r)), above(q, hem)), p)
    return np.maximum(U(.04, ell(p, (0, .955, -.008), (.160 * hi, .115, .118 * hi)), leg), below(p, 1.02)) + wave(p, 24, .003) + under(p)


def shoe(p):
    def one(q):
        up = U(.03, ell(q, (.106, .055, .062), (.045, .042, .095)), ell(q, (.103, .072, -.022), (.041, .062, .052)))
        return np.maximum(up, above(q, .016))
    return both(one, p)


def sole(p):
    return both(lambda q: np.maximum(U(.02, ell(q, (.107, .015, .070), (.050, .05, .100)), ell(q, (.103, .015, -.026), (.045, .05, .056))), np.maximum(above(q, .0), below(q, .026))), p)


def sandal(p):
    return both(lambda q: np.minimum(np.maximum(U(.02, ell(q, (.106, .01, .068), (.047, .05, .098)), ell(q, (.103, .01, -.03), (.040, .05, .052))), np.maximum(above(q, 0), below(q, .020))),
                                     np.maximum(ell(q, (.106, .045, .075), (.046, .038, .034)), -ell(q, (.106, .043, .075), (.039, .032, .06)))), p)


def hair_short(p):
    d = U(.02, ell(p, (0, 1.640, -.016), (.089, .098, .104)), ell(p, (0, 1.60, -.05), (.080, .10, .075)))
    f = np.maximum(d, -(ell(p, (0, 1.575, .082), (.088, .088, .078))))
    return np.maximum(f, above(p, 1.555 - .35 * (p[..., 2] + .02))) + wave(p, 60, .003, .2)


def hair_long(p):
    d = U(.03, ell(p, (0, 1.636, -.014), (.093, .100, .106)), ell(p, (0, 1.50, -.062), (.088, .16, .052)), ell(p, (0, 1.36, -.095), (.080, .13, .034)))
    d = np.maximum(d, -(ell(p, (0, 1.566, .088), (.069, .100, .090))))
    return d + wave(p, 70, .003, .1)


def hair_bun(p):
    d = U(.02, ell(p, (0, 1.638, -.016), (.090, .099, .104)), ell(p, (0, 1.595, -.045), (.080, .085, .075)))
    d = np.maximum(d, -(ell(p, (0, 1.568, .088), (.076, .098, .088))))
    return U(.012, d, ell(p, (0, 1.690, -.098), (.050, .048, .044))) + wave(p, 70, .002, .2)


def bucket_hat(p):
    crown = np.maximum(U(.03, cone(p, 1.635, 1.745, .110, .092, (0, -.006), 1, 1.10), ell(p, (0, 1.740, -.006), (.090, .022, .100))), above(p, 1.635))
    q = p - A((0, 1.650, -.006))
    r = np.hypot(q[..., 0], q[..., 2] / 1.08)
    brim = np.maximum(np.abs(q[..., 1] + (r - .10) * .55) - .006, np.maximum(r - .190, .085 - r))
    return U(.012, crown, brim)


def sun_hat(p):
    q = p - A((0, 1.665, -.006))
    r = np.hypot(q[..., 0], q[..., 2])
    brim = np.maximum(np.abs(q[..., 1] + np.maximum(r - .12, 0) * .28 + .008 * np.sin(np.arctan2(q[..., 0], q[..., 2]) * 3)) - .006, r - .235)
    return U(.015, np.maximum(ell(p, (0, 1.660, -.006), (.106, .105, .114)), above(p, 1.650)), brim)


def farmer_hat(p):
    q = p - A((0, 1.655, -.004))
    r = np.hypot(q[..., 0], q[..., 2])
    return np.maximum(np.abs(q[..., 1] - (.135 - r * .60)) - .008, r - .235) * .85


def backpack(p):
    d = box(p, (0, 1.225, -.190), (.135, .195, .072), .055, .06)
    return U(.02, d, box(p, (0, 1.145, -.262), (.100, .095, .034), .030, .06)) + wave(p, 30, .002)


def straps(p):
    def one(q):
        shell = np.abs(torso(q) - .022) - .007
        return np.maximum(np.maximum(shell, np.abs(q[..., 0] - .098 - .10 * (1.36 - q[..., 1]) ** 2) - .022), np.maximum(above(q, 1.07), -q[..., 2] - .115))
    loop = cap(p, (-.028, 1.425, -.150), (.028, 1.425, -.150), .008)
    zipper = np.maximum(np.abs(box(p, (0, 1.225, -.190), (.135, .195, .072), .055, .06) - .001) - .004, np.abs(p[..., 1] - 1.315 - .12 * p[..., 2]) - .005)
    pocket = np.maximum(np.abs(box(p, (0, 1.145, -.262), (.100, .095, .034), .030, .06) - .001) - .004, np.abs(p[..., 1] - 1.205) - .004)
    return np.minimum(np.minimum(both(one, p), loop), np.minimum(zipper, pocket))


def bottle(p):
    return U(.008, cap(p, (.158, 1.10, -.195), (.158, 1.235, -.195), .032), cap(p, (.158, 1.25, -.195), (.158, 1.285, -.195), .015))


def sinh(p, y0=.14):
    """ผ้าซิ่น: ทรงกระบอกแคบยาวถึงข้อเท้า"""
    t = np.clip((1.0 - p[..., 1]) / .85, 0, 1)
    r = .152 + .012 * np.sin(t * 3.0) - .010 * t
    a = np.arctan2(p[..., 0], p[..., 2])
    d = (np.hypot(p[..., 0], (p[..., 2] + .004) / .78) - r - .0035 * np.sin(a * 9) * t) * .8
    return np.maximum(U(.05, d, ell(p, (0, .955, -.008), (.160, .11, .122))), np.maximum(above(p, y0), below(p, 1.04)))


def robe(p):
    """จีวรห่มเฉียง: คลุมไหล่ซ้าย เปิดไหล่ขวา"""
    a = np.arctan2(p[..., 0], p[..., 2])
    t = np.clip((1.1 - p[..., 1]) / .9, 0, 1)
    fold = .006 * np.sin(p[..., 1] * 44 + p[..., 0] * 46) * (1 - t) + .007 * np.sin(a * 8 + p[..., 1] * 5) * t
    low = (np.hypot(p[..., 0], (p[..., 2] + .002) / .80) - (.158 + .030 * t)) * .82
    body = U(.06, torso(p) - .024, np.maximum(low, below(p, 1.12)))
    wrap = U(.05, body, cap(p, (.150, 1.402, -.01), (.218, 1.15, .0), .074, .080), cap(p, (.218, 1.15, 0), (.220, .86, .02), .074, .058))
    d = wrap + fold
    nk = (p[..., 1] - 1.360) * .80 - (p[..., 0] - .015) * 1.05                                                       # ชายผ้าพาดเฉียงจากไหล่ซ้ายไปใต้แขนขวา
    d = np.maximum(d, nk * .62)
    d = np.maximum(d, -(np.linalg.norm((p - A((-.01, 1.52, .02))), axis=-1) - .108))
    return np.maximum(d, above(p, .175 + .02 * np.sin(a * 2)))


def satchel(p):
    bag = box(p, (-.235, .86, -.035), (.030, .115, .100), .026)
    shell = np.abs(torso(p) - .030) - .006
    st = np.maximum(shell, np.abs((p[..., 1] - 1.16) - p[..., 0] * 1.35) * .6 - .020)
    return np.minimum(bag, st)


def apron(p):
    sh = np.abs(np.minimum(torso(p, hi=1.05) - .020, cone(p, .80, 1.16, .186, .146, (0, -.008), 1, .80)) - .010) - .006
    return np.maximum(np.maximum(sh, np.abs(p[..., 0]) - .115), np.maximum(-p[..., 2] + .02, np.maximum(above(p, .80), below(p, 1.28))))


def king(p):
    """พระบรมรูปแบบสำริด (รูปทรงอย่างง่าย): ภูษาโจงยาว ชายไหวชายแครง สังวาล กรองศอ มงกุฎยอดแหลม"""
    a = np.arctan2(p[..., 0], p[..., 2])
    d = U(.03, head(p), torso(p, 1.06) - .010, legs(p, 1.05) - .012)
    d = U(.02, d, np.maximum(U(.05, cone(p, .30, 1.0, .175, .150, (0, 0), 1, .80), ell(p, (0, .955, 0), (.17, .1, .13))) + .007 * np.sin(a * 12), np.maximum(above(p, .34), below(p, 1.02))))
    d = np.minimum(d, cone(p, .985, 1.045, .166, .162, (0, 0), 1, .80))                                                   # รัดพระองค์
    d = np.minimum(d, np.maximum(box(p, (0, .72, .135), (.045, .24, .010), .008), below(p, .99)))                                # ชายไหว
    d = U(.012, d, np.maximum(torso(p, 1.06) - .028, np.maximum(above(p, 1.355), below(p, 1.46))))                              # กรองศอ
    crown = np.minimum(np.minimum(cone(p, 1.655, 1.70, .108, .110, (0, -.004), 1, 1.08), cone(p, 1.70, 1.76, .085, .070)), np.minimum(cone(p, 1.76, 1.80, .062, .050), cone(p, 1.80, 1.98, .034, .004)))
    d = U(.008, d, crown)
    return U(.02, d, shoe(p))


def king_arms(p):
    def seg(q, a, b, c):
        return U(.03, cap(q, SH, a, .056, .046), cap(q, a, b, .046, .032), ell(q, c, (.036, .046, .036)))
    left = seg(p, (.255, 1.15, .04), (.150, 1.115, .215), (.120, 1.115, .240))
    q = p * A((-1, 1, 1))
    right = seg(q, (.262, 1.15, .02), (.235, .98, .19), (.225, .955, .225))
    ban = np.minimum(both(lambda r: np.maximum(cap(r, SH, EL, .064, .060), np.abs(r[..., 1] - 1.30) - .018), p), 9)
    return np.minimum(np.minimum(left, right), ban)


# ---------------------------------------------------------------- รายการตัวละคร: (ส่วน, สี, กระดูกที่เกี่ยว, จำนวนสามเหลี่ยม, ขนาดช่องคำนวณ)
AR, LG, TR = [3, 4, 5, 6], [7, 8, 9, 10, 11, 12], [0, 1]
HEAD = lambda n=620: (head, SKIN, [2, 1], n, .0065)
FACE = [(face, DARK, [2], 90, .0032), (lips, TRIM, [2], 24, .0032)]
SHOE = [(shoe, SHOES, [9, 12], 240, .009), (sole, TRIM, [9, 12], 120, .008)]
CAST = {
    "player": [HEAD(520), *FACE, (hair_short, HAIR, [2], 200, .009), (bucket_hat, EXTRA, [2], 420, .0065), (arm, SKIN, AR, 560, .0075), (lambda p: np.maximum(legs(p, 1.02), below(p, .70)), SKIN, LG, 420, .010),
               (tee, SHIRT, [0, 1, 3, 5], 900, .0095), (shorts, PANTS, [0, 7, 10], 480, .0105), *SHOE, (backpack, 8, [1], 460, .0095), (straps, 9, [1], 420, .0065), (bottle, 10, [1], 110, .0075)],
    "man": [HEAD(), *FACE, (hair_short, HAIR, [2], 260, .008), (arm, SKIN, AR, 520, .0075), (lambda p: tee(p, .62, .90, 1.05), SHIRT, [0, 1, 3, 5], 760, .0095), (trousers, PANTS, [0, 7, 8, 10, 11], 560, .0105), *SHOE],
    "woman": [HEAD(), *FACE, (hair_bun, HAIR, [2], 300, .008), (lambda p: ell(p, (.045, 1.688, -.082), (.020, .020, .014)), 9, [2], 40, .006), (lambda p: arm(p, 1, .88), SKIN, AR, 480, .0075),
              (lambda p: tee(p, .85, .985, .92, .009, tuck=True, wa=.88), SHIRT, [0, 1, 3, 5], 760, .009), (lambda p: np.maximum(sinh(p), above(p, .27)), PANTS, [0, 7, 8, 10, 11], 420, .0105),
              (lambda p: np.maximum(sinh(p) - .001, below(p, .272)), 9, [8, 11], 160, .010), (lambda p: np.maximum(sinh(p) - .005, np.maximum(below(p, 1.036), above(p, .998))), 9, [0], 90, .0085), (lambda p: np.maximum(legs(p, .85), below(p, .22)), SKIN, [8, 9, 11, 12], 170, .0085), (sandal, SHOES, [9, 12], 220, .0065)],
    "guest": [HEAD(), *FACE, (hair_long, HAIR, [2, 1], 380, .008), (sun_hat, EXTRA, [2], 380, .0065), (lambda p: arm(p, 1, .88), SKIN, AR, 480, .0075), (lambda p: np.maximum(legs(p, .92), below(p, .72)), SKIN, LG, 380, .010),
              (lambda p: tee(p, .34, .90, .90, .010, .97, wa=.88), SHIRT, [0, 1, 3, 5], 700, .009), (lambda p: shorts(p, .60, .98, .100), PANTS, [0, 7, 10], 420, .0105), *SHOE, (satchel, 8, [0, 1], 260, .0065)],
    "monk": [HEAD(700), *FACE, (lambda p: arm(p) + .002, SKIN, AR, 520, .0075), (lambda p: torso(p, .98), SKIN, [0, 1], 360, .011), (robe, SHIRT, [0, 1, 3, 4, 7, 8, 10, 11], 1300, .010), (lambda p: np.maximum(legs(p, .95), below(p, .26)), SKIN, [8, 9, 11, 12], 170, .0085),
             (sandal, SHOES, [9, 12], 220, .0065), (satchel, 8, [0, 1], 260, .0065)],
    "vendor": [HEAD(), *FACE, (hair_short, HAIR, [2], 220, .008), (farmer_hat, EXTRA, [2], 260, .0065), (lambda p: arm(p, 1, .95), SKIN, AR, 480, .0075), (lambda p: tee(p, .95, .90, .98), SHIRT, [0, 1, 3, 5], 700, .0095),
               (apron, 8, [0, 1], 240, .0075), (trousers, PANTS, [0, 7, 8, 10, 11], 480, .0105), *SHOE],
    "king": [(king, EXTRA, [0], 3400, .0085), (king_arms, EXTRA, [0], 700, .0085)],
}
LOW = .19                                                                  # สัดส่วนสามเหลี่ยมของแบบไกล


def grad(f, p, e=.0012):
    g = np.stack([f(p + d) - f(p - d) for d in np.eye(3) * e], -1) / (2 * e)
    return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)


def mesh_part(f, res):
    from skimage import measure
    lo, hi = A((-.34, -.02, -.34)), A((.34, 2.02, .30))
    g = [np.arange(a, b + .04, .04) for a, b in zip(lo, hi)]                      # หากรอบคร่าว ๆ ก่อน
    q = np.stack(np.meshgrid(*g, indexing="ij"), -1)
    near = np.argwhere(f(q) < .045)
    a = lo + near.min(0) * .04 - .05
    b = lo + near.max(0) * .04 + .05
    ax = [np.arange(s, t, res) for s, t in zip(a, b)]
    vol = np.concatenate([f(np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing="ij"), -1)) for i in range(0, len(ax[0]), 24)], 0)
    v, t, _, _ = measure.marching_cubes(vol, 0, spacing=(res,) * 3)
    return v + a, t


def decimate(v, t, n):
    import bpy
    me = bpy.data.meshes.new("m")
    me.from_pydata(v.tolist(), [], t.tolist())
    o = bpy.data.objects.new("m", me)
    bpy.context.scene.collection.objects.link(o)
    d = o.modifiers.new("d", "DECIMATE")
    d.ratio = min(1, n / len(t))
    d.use_collapse_triangulate = True
    e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    V = np.empty(len(e.vertices) * 3)
    e.vertices.foreach_get("co", V)
    e.calc_loop_triangles()
    F = np.empty(len(e.loop_triangles) * 3, int)
    e.loop_triangles.foreach_get("vertices", F)
    bpy.data.objects.remove(o)
    return V.reshape(-1, 3), F.reshape(-1, 3)


def weights(v, bones, stay=False):
    d = np.empty((len(v), len(bones)))
    for k, b in enumerate(bones):
        a, e, r = A(RIG[b][0]), A(RIG[b][2]), RIG[b][3]
        s = e - a
        t = np.clip(((v - a) @ s) / (s @ s), 0, 1)
        d[:, k] = np.maximum(np.linalg.norm(v - a - t[:, None] * s, axis=1) - r * .8, .004)
        if stay and b in LG:                                                      # ใต้ชายเสื้อไปกับสะโพก ไม่ไปกับต้นขา
            d[:, k] += np.clip((v[:, 1] - .80) / .10, 0, 1) * .5
    w = d ** -3.2
    o = np.argsort(-w, 1)[:, :2]
    if len(bones) == 1:
        return np.full((len(v), 2), bones[0]), np.full(len(v), 1.0)
    p = np.take_along_axis(w, o, 1)
    return A(bones)[o], p[:, 0] / p.sum(1)


def make(name):
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts = CAST[name]
    everything = lambda p: np.min([q[0](p) for q in parts], 0)
    out = []
    for lod in (0, 1):
        V, N, K, B, W, T, base = [], [], [], [], [], [], 0
        for f, colour, bones, n, res in parts:
            if lod and (f in (face, lips, straps, bottle) or n < 60):
                continue
            v, t = mesh_part(f, res if not lod else max(res, .011)) if not lod or name != "king" else mesh_part(f, .012)
            v, t = decimate(v, t, n if not lod else max(24, n * LOW))
            for _ in range(2):                                                    # ดึงจุดกลับมาแนบผิวจริง
                v = v - grad(f, v) * np.clip(f(v), -.01, .01)[:, None] * .9
            nn = grad(f, v, .003 if not lod else .008)
            fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
            if (fn * nn[t].mean(1)).sum() < 0:
                t = t[:, ::-1]
            ao = np.ones(len(v))
            for h in (.02, .05, .10):
                ao *= np.clip(.42 + .58 * everything(v + nn * h) / h, .30, 1) ** .62
            b, w = weights(v, bones, f in (shorts, trousers) or colour == PANTS and name == "guest")
            V.append(v), N.append(nn), K.append(np.column_stack([np.full(len(v), colour), np.round(ao * 255)])), B.append(b), W.append(np.round(w * 255)), T.append(t + base)
            base += len(v)
        V, N, K, B, W, T = map(np.concatenate, (V, N, K, B, W, T))
        out.append([name, lod, np.round(V * 1000).astype(int).ravel().tolist(), np.round(N * 126).astype(int).ravel().tolist(), np.column_stack([K, B, W]).astype(int).ravel().tolist(), T.ravel().tolist()])
        print("  %-7s แบบ%s  %5d จุด %5d สามเหลี่ยม" % (name, "ไกล" if lod else "ใกล้", len(V), len(T)), flush=True)
    return out


if __name__ == "__main__":
    names = sys.argv[1:] or list(CAST)
    old = {}
    if OUT.exists():
        for r in json.loads(OUT.read_text(encoding="utf-8")):
            if r[0] != "rig":
                old.setdefault(r[0], []).append(r)
    with ProcessPoolExecutor(4) as ex:
        for n, r in zip(names, ex.map(make, names)):
            old[n] = r
    rows = [["rig", [[*map(lambda v: round(v, 4), a), par] for a, par, _, _ in RIG]]] + [r for n in CAST if n in old for r in old[n]]
    OUT.write_text("[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for r in rows) + "\n]\n", encoding="utf-8")
    print("  people.json %.0f KB" % (OUT.stat().st_size / 1000))
