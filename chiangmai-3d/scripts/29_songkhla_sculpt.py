"""ปั้นประติมากรรมของเมืองสงขลาจากรูปทรงคณิตศาสตร์ (ระยะถึงผิว) แล้วห่อเป็นไฟล์เดียว

ปั้นใหม่ทั้งหมดตามลักษณะเด่นของของจริง ไม่ได้สแกนหรือคัดลอกจากภาพถ่าย ความสูงเป็นค่าประมาณ
ใช้:  python songkhla_maid.py; python songkhla_maid.py rock      (นางเงือกและโขดหิน ทำก่อน)
      python 29_songkhla_sculpt.py [ชื่อ ...]      ผล: muay/sk/data/sculpt.bin
แกน: x ขวา, y หน้า, z ขึ้น หน่วยเมตร   สีเก็บเป็น sRGB ต่อจุด (รวมเงาในซอกแล้ว)
"""
import json
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np
from skimage.measure import marching_cubes

import config as C

sys.path.insert(0, str(C.HERE / "scripts" / "muay"))
V = lambda *a: np.array(a, "f4")


# ------------------------------------------------------------------ รูปทรงพื้นฐาน
def cap(p, a, b, ra, rb=None):
    a, b, rb = V(*a), V(*b), ra if rb is None else rb
    ab = b - a
    t = np.clip(((p - a) @ ab) / max(1e-9, float(ab @ ab)), 0, 1)
    return np.linalg.norm(p - a - t[..., None] * ab, axis=-1) - (ra + (rb - ra) * t)


def ell(p, c, r, yaw=0, pitch=0, roll=0):
    q = turn(p - V(*c), yaw, pitch, roll)
    r = V(*r)
    k = np.linalg.norm(q / r, axis=-1)
    return k * (k - 1) / np.maximum(np.linalg.norm(q / (r * r), axis=-1), 1e-6)


def turn(q, yaw=0, pitch=0, roll=0):
    if yaw:
        c, s = np.cos(yaw), np.sin(yaw)
        q = np.stack([q[..., 0] * c + q[..., 1] * s, -q[..., 0] * s + q[..., 1] * c, q[..., 2]], -1)
    if pitch:
        c, s = np.cos(pitch), np.sin(pitch)
        q = np.stack([q[..., 0], q[..., 1] * c + q[..., 2] * s, -q[..., 1] * s + q[..., 2] * c], -1)
    if roll:
        c, s = np.cos(roll), np.sin(roll)
        q = np.stack([q[..., 0] * c + q[..., 2] * s, q[..., 1], -q[..., 0] * s + q[..., 2] * c], -1)
    return q


def box(p, c, h, r=.02, yaw=0, pitch=0, roll=0):
    q = np.abs(turn(p - V(*c), yaw, pitch, roll)) - (V(*h) - r)
    return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r


def smin(k, *d):
    o = d[0]
    for e in d[1:]:
        h = np.maximum(k - np.abs(o - e), 0) / k
        o = np.minimum(o, e) - h * h * k * .25
    return o


def spline(P, n=6):
    P = [np.array(q, float) for q in P]
    P = [2 * P[0] - P[1], *P, 2 * P[-1] - P[-2]]
    out = []
    for i in range(1, len(P) - 2):
        a, b, c, d = P[i - 1:i + 3]
        for t in np.linspace(0, 1, n, endpoint=False):
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out + [P[-2]])


def chain(p, P, n=6, k=.0):
    """ท่อโค้งตามจุด (x, y, z, รัศมี)"""
    Q = spline(P, n)
    d = [cap(p, a[:3], b[:3], a[3], b[3]) for a, b in zip(Q, Q[1:])]
    return smin(k, *d) if k else np.minimum.reduce(d)


def noise(p, f, seed=0):
    """ค่าสุ่มเนียนในสามมิติ -1..1"""
    q = p * f + seed * 17.13
    i = np.floor(q).astype("i4")
    u = q - i
    u = u * u * (3 - 2 * u)
    o = 0
    for a in range(8):
        k = np.array([a & 1, a >> 1 & 1, a >> 2])
        j = i + k
        h = np.sin(j[..., 0] * 127.1 + j[..., 1] * 311.7 + j[..., 2] * 74.7 + seed) * 43758.5453
        o = o + (h - np.floor(h)) * np.prod(np.where(k, u, 1 - u), -1)
    return o * 2 - 1


# ------------------------------------------------------------------ แบบปั้น: คืน (ฟังก์ชันระยะ, กรอบ, ขนาดช่อง, ฟังก์ชันสี, จำนวนสามเหลี่ยม)
rgb = lambda h: V(h >> 16 & 255, h >> 8 & 255, h & 255)
mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[..., None]


def bronze(p, dark=0x43382a, green=0x7b7f4a, seed=1, f=3.):
    n = noise(p, f, seed) * .6 + noise(p, f * 2.7, seed + 1) * .4
    return mix(rgb(dark), rgb(green), .45 + .75 * n)


def cat():
    """แมวนั่งตัวตรง หูแหลมใหญ่ หางพันข้าง (สูง 1 หน่วย คูณขนาดตอนวาง)"""
    parts = lambda p: smin(.055, ell(p, (0, -.10, .185), (.205, .235, .195)), ell(p, (0, .03, .43), (.150, .140, .265), 0, .10), ell(p, (0, .055, .60), (.112, .105, .13)),
                           ell(p, (-.135, .02, .13), (.080, .165, .125)), ell(p, (.135, .02, .13), (.080, .165, .125)))
    legs = lambda p: np.minimum.reduce([smin(.03, cap(p, (s * .078, .110, .42), (s * .070, .175, .05), .058, .042), ell(p, (s * .072, .205, .030), (.046, .070, .034)), ) for s in (-1, 1)] + [ell(p, (s * .150, .165, .030), (.050, .085, .034)) for s in (-1, 1)])
    head = lambda p: smin(.03, ell(p, (0, .085, .765), (.135, .122, .112)), ell(p, (-.028, .185, .728), (.040, .036, .032)), ell(p, (.028, .185, .728), (.040, .036, .032)), ell(p, (0, .175, .705), (.034, .034, .024)),
                          *[cap(p, (s * .082, .070, .835), (s * .122, .045, .985), .056, .009) for s in (-1, 1)])
    hollow = lambda p: np.minimum.reduce([cap(p, (s * .088, .118, .850), (s * .120, .082, .950), .028, .004) for s in (-1, 1)])
    tail = lambda p: chain(p, [(.03, -.30, .06, .048), (.17, -.29, .045, .044), (.255, -.14, .04, .042), (.262, .04, .04, .040), (.225, .19, .04, .036), (.150, .275, .04, .026)])
    eye = lambda p: np.minimum.reduce([ell(p, (s * .052, .186, .786), (.022, .014, .020)) for s in (-1, 1)])
    nose = lambda p: ell(p, (0, .222, .738), (.012, .008, .008))
    wh = lambda p: np.minimum.reduce([cap(p, (s * .05, .20, .728 + k), (s * .17, .19, .735 + k * 3), .0035, .002) for s in (-1, 1) for k in (-.008, .006)])

    def col(p):
        c = bronze(p, 0x35291f, 0x6b5a3a, 21, 6.)
        c = np.where((hollow(p) < .012)[..., None], c * .55, c)
        e = eye(p) < .003
        c = np.where(e[..., None], rgb(0xb8a45a), c)
        return np.where((e & (np.abs(np.abs(p[..., 0]) - .052) < .0055))[..., None], rgb(0x14100c), c)

    return lambda p: np.minimum.reduce([np.maximum(smin(.04, parts(p), legs(p), head(p), tail(p)), -hollow(p)), eye(p), nose(p), wh(p)]), (-.33, -.38, 0, .33, .34, 1.0), .0102, col, 7000


def mouse():
    """หนูยืนสองขา หูกลมใหญ่ สองมือประคองของที่ปาก (สูง 1 หน่วย)"""
    body = lambda p: smin(.06, ell(p, (0, -.02, .27), (.165, .160, .235)), ell(p, (0, .02, .52), (.105, .100, .16)), ell(p, (-.105, .06, .10), (.070, .115, .085)), ell(p, (.105, .06, .10), (.070, .115, .085)))
    head = lambda p: smin(.04, ell(p, (0, .05, .735), (.105, .115, .100)), cap(p, (0, .11, .715), (0, .235, .690), .062, .020))
    ears = lambda p: np.minimum.reduce([ell(p, (s * .125, .0, .875), (.095, .022, .100), s * -.25) for s in (-1, 1)])
    dish = lambda p: np.minimum.reduce([ell(p, (s * .128, .030, .875), (.070, .022, .076), s * -.25) for s in (-1, 1)])
    arms = lambda p: np.minimum.reduce([chain(p, [(s * .095, .03, .56, .038), (s * .135, .13, .50, .030), (s * .045, .22, .600, .022)], 4) for s in (-1, 1)] + [ell(p, (s * .11, .15, .022), (.045, .095, .026)) for s in (-1, 1)])
    gem = lambda p: ell(p, (0, .255, .625), (.042, .040, .042))
    tail = lambda p: chain(p, [(0, -.15, .10, .036), (.02, -.29, .05, .028), (.14, -.36, .035, .022), (.27, -.28, .035, .016), (.30, -.14, .04, .009)])
    eye = lambda p: np.minimum.reduce([ell(p, (s * .052, .135, .765), (.016, .014, .016)) for s in (-1, 1)])

    def col(p):
        c = bronze(p, 0x3a2d21, 0x78643f, 31, 6.)
        c = np.where((gem(p) < .004)[..., None], rgb(0xc8b06a), c)
        c = np.where((dish(p) < .008)[..., None], c * .7, c)
        return np.where((eye(p) < .003)[..., None], rgb(0x18130f), c)

    return lambda p: np.minimum.reduce([np.maximum(smin(.035, body(p), head(p), arms(p), ears(p), tail(p)), -dish(p)), gem(p), eye(p)]), (-.33, -.42, 0, .36, .33, 1.0), .0108, col, 5000


def scales(p, Q, n=46, m=16):
    """ลายเกล็ดตามลำตัวพญานาค: พิกัดตามยาวและรอบตัว"""
    d = np.linalg.norm(p[..., None, :] - Q[:, :3], axis=-1)
    i = d.argmin(-1)
    t = i / len(Q)
    a = np.arctan2(p[..., 0] - Q[i, 0], np.hypot(p[..., 1] - Q[i, 1], p[..., 2] - Q[i, 2]) * np.sign(p[..., 2] - Q[i, 2] + 1e-6))
    return np.sin(t * n * 6.283 + 0) * np.sin(a * m)


def coil():
    """ลำตัวพญานาคโค้งพ้นดิน เดินลอดได้ (สะดือพญานาค)"""
    P = [(0, -3.4, -.7, .62), (0, -2.9, .7, .64), (0, -1.75, 2.35, .66), (0, 0, 3.05, .68), (0, 1.75, 2.35, .66), (0, 2.9, .7, .64), (0, 3.4, -.7, .62)]
    Q = spline(P, 10)
    crest = lambda p: np.minimum.reduce([ell(p, (0, q[1] * 1.0 + n[0] * (q[3] + .10), q[2] + n[1] * (q[3] + .10)), (.05, .20, .30), 0, np.arctan2(n[1], n[0]) - 1.5708) for q, n in [(Q[i], nrm(Q, i)) for i in range(12, len(Q) - 12, 3)]])

    def nrm(Q, i):
        t = Q[i + 1, 1:3] - Q[i - 1, 1:3]
        t = t / np.linalg.norm(t)
        return np.array([-t[1], t[0]])

    f = lambda p: smin(.08, chain(p, P, 10), crest(p)) - .022 * np.maximum(0, scales(p, Q, 30, 7))

    def col(p):
        s = scales(p, Q, 30, 7)
        c = mix(rgb(0x2f3b2c), rgb(0x8a8648), .40 + .55 * s + .4 * noise(p, 1.5, 41))
        belly = np.hypot(p[..., 1], p[..., 2] + .35)
        return np.where((belly < 2.62)[..., None], mix(rgb(0x9a8a4a), rgb(0x6f6334), .5 + .5 * np.sin(np.arctan2(p[..., 2], p[..., 1]) * 60)), c)

    return f, (-1.0, -4.3, -.3, 1.0, 4.3, 4.2), .062, col, 7500


def flame(p, P, thin, n=5):
    """กนกแบนโค้งตามจุด (y, z, ความกว้าง) หนา thin ในแกน x"""
    Q = spline([(0, a, b, c) for a, b, c in P], n)
    k = np.array([1 / max(thin * 14, .3), 1, 1])
    q = p * V(1 / thin * .055, 1, 1)
    d = np.minimum.reduce([cap(q, a[:3], b[:3], max(a[3], .004), max(b[3], .004)) for a, b in zip(Q, Q[1:])])
    del k
    return np.where(d > 0, d * min(1, thin / .055), d * min(1, thin / .055))


def naga():
    """เศียรพญานาคเชิงบันได หันหน้าไป +y อ้าปากเห็นเขี้ยว หงอนกนกโค้งไปหลัง (คอและลำตัวเป็นท่อเกล็ดใน climb.js จุดศูนย์ = ปลายราว)"""
    P = [(0, .925, 1.30, .176), (0, .945, 1.50, .172), (0, 1.02, 1.68, .165)]
    m = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    neck = lambda p: chain(p, P, 6)
    skull = lambda q: smin(.07, ell(q, (0, 1.13, 1.80), (.175, .25, .175), 0, -.15), cap(q, (0, 1.24, 1.83), (0, 1.62, 1.80), .135, .085), cap(q, (.055, 1.50, 1.86), (.05, 1.66, 1.90), .05, .045))
    nose = lambda q: smin(.03, cap(q, (0, 1.62, 1.82), (0, 1.73, 1.92), .07, .045), cap(q, (0, 1.73, 1.92), (0, 1.68, 2.02), .042, .022))
    jaw = lambda q: smin(.05, cap(q, (0, 1.10, 1.66), (0, 1.52, 1.50), .10, .06), cap(q, (0, 1.52, 1.50), (0, 1.60, 1.545), .055, .035))
    brow = lambda q: smin(.02, cap(q, (.10, 1.40, 1.955), (.155, 1.24, 1.985), .030, .036), cap(q, (.155, 1.24, 1.985), (.175, 1.08, 2.06), .034, .012))
    eye = lambda q: np.linalg.norm(q - V(.128, 1.305, 1.905), axis=-1) - .056
    fang = lambda q: np.minimum.reduce([cap(q, (.058, 1.60, 1.745), (.060, 1.625, 1.625), .020, .004), cap(q, (.048, 1.545, 1.55), (.050, 1.56, 1.64), .015, .004), *[cap(q, (.075, y, 1.725), (.075, y, 1.685), .012, .004) for y in (1.34, 1.40, 1.46, 1.52)], *[cap(q, (.066, y, 1.60 - (y - 1.3) * .28), (.066, y, 1.645 - (y - 1.3) * .28), .010, .004) for y in (1.34, 1.40, 1.46)]])
    tongue = lambda q: np.minimum(chain(q, [(0, 1.18, 1.655, .035), (0, 1.40, 1.625, .032), (0, 1.60, 1.63, .022), (0, 1.74, 1.68, .012)], 5), 9)
    ear = lambda q: np.minimum.reduce([ell(q, (.175, .99, 1.90), (.030, .20, .085), .42, -.55), ell(q, (.165, .95, 1.76), (.028, .19, .070), .36, -.15), ell(q, (.150, .97, 1.63), (.026, .15, .058), .30, .30)])
    crest = lambda p: np.minimum.reduce([flame(p, [(1.28, 1.93, .06), (1.14, 2.12, .13), (1.00, 2.36, .12), (.96, 2.62, .075), (1.06, 2.88, .012)], .050), flame(p, [(1.06, 1.94, .07), (.90, 2.10, .10), (.80, 2.32, .06), (.84, 2.50, .010)], .046), flame(p, [(.90, 1.74, .06), (.76, 1.86, .08), (.67, 2.04, .045), (.69, 2.18, .008)], .042)])
    beard = lambda p: np.minimum.reduce([flame(p, [(1.44, 1.50, .05), (1.40, 1.36, .055), (1.46, 1.20, .010)], .034), flame(p, [(1.28, 1.56, .05), (1.24, 1.40, .055), (1.29, 1.24, .010)], .034)])
    head = lambda p: smin(.03, skull(m(p)), nose(m(p)))
    hide = lambda p: smin(.09, neck(p), np.minimum(head(p), jaw(m(p))))
    f = lambda p: np.minimum.reduce([smin(.02, hide(p), brow(m(p))), smin(.02, crest(p), ear(m(p)), beard(p)), fang(m(p)), tongue(p), eye(m(p))])
    G1, G2, GO, CR, RD, WH = (rgb(c) for c in (0x1f5a3c, 0x5fa36a, 0xdba63a, 0xeed79a, 0xb3262a, 0xfbf7ea))

    def col(p):
        q = m(p)
        c = mix(G1, G2, .46 + .9 * np.clip(p[..., 2] - 1.86, 0, .3))
        lip = (np.abs(skull(q)) < .012) & (p[..., 1] > 1.22) & (p[..., 2] < 1.785)
        inn = (p[..., 1] > 1.10) & (p[..., 1] < 1.62) & (p[..., 2] < 1.752) & (p[..., 2] > 1.50 - (p[..., 1] - 1.52) * .2) & (np.abs(p[..., 0]) < .085)
        c = np.where((lip | inn)[..., None], RD, c)
        c = np.where((np.minimum.reduce([crest(p), ear(q), beard(p), brow(q)]) < .008)[..., None], mix(rgb(0xc98c2a), GO, .5 + .5 * np.clip((p[..., 2] - 1.6) / .9, 0, 1)), c)
        c = np.where((nose(q) < .010)[..., None], GO, c)
        c = np.where((tongue(p) < .006)[..., None], rgb(0xd8413f), c)
        c = np.where((fang(q) < .005)[..., None], WH, c)
        e = np.linalg.norm(q - V(.172, 1.335, 1.912), axis=-1)
        return np.where((eye(q) < .005)[..., None], np.where((e < .030)[..., None], rgb(0x151210), WH), c)

    return f, (-.27, .56, 1.16, .27, 1.84, 2.96), .0098, col, 5600


def tuad():
    """รูปหลวงปู่ทวดนั่งสมาธิ: พระภิกษุชราห่มจีวรเฉวียงบ่า (ทำอย่างเคารพ รูปทรงเรียบ ไม่จำลององค์ใดองค์หนึ่ง) สูงประมาณ 1 หน่วย"""
    m = lambda p: np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    legs = lambda q: smin(.04, chain(q, [(.10, .02, .11, .105), (.30, .16, .10, .095), (.40, .24, .085, .080), (.22, .36, .075, .068), (.03, .38, .085, .060)], 5), ell(q, (0, .10, .10), (.30, .26, .10)))
    trunk = lambda q: smin(.06, ell(q, (0, -.02, .20), (.185, .150, .14)), ell(q, (0, -.01, .40), (.165, .122, .22)), ell(q, (.055, -.005, .545), (.135, .092, .075)))
    arm = lambda q: chain(q, [(.185, -.01, .555, .058), (.245, .00, .40, .050), (.225, .10, .265, .044), (.10, .215, .205, .034), (.02, .240, .195, .030)], 5)
    neck = lambda q: cap(q, (0, .0, .58), (0, .012, .70), .050, .048)
    skull = lambda q: smin(.03, ell(q, (0, .012, .795), (.076, .090, .098)), ell(q, (0, .048, .735), (.050, .050, .046)), ell(q, (.034, .066, .770), (.026, .022, .018)))
    face = lambda q: np.minimum.reduce([ell(q, (0, .104, .775), (.013, .018, .024)), ell(q, (.080, .005, .785), (.013, .024, .034)), cap(q, (.014, .094, .812), (.046, .082, .808), .007, .006), cap(q, (0, .094, .734), (.020, .088, .736), .006, .004)])
    fold = lambda p: .006 * np.sin((p[..., 0] * .72 + p[..., 2]) * 78) * np.clip((p[..., 2] - .16) / .06, 0, 1)
    robe = lambda p: smin(.03, trunk(m(p)) - .012 + fold(p), cap(p, (-.17, -.005, .565), (-.245, 0, .40), .066, .064), cap(p, (-.245, 0, .40), (-.225, .09, .27), .064, .055))
    sash = lambda p: np.minimum(cap(p, (-.13, .085, .60), (-.02, .135, .30), .036, .036), cap(p, (-.13, -.085, .60), (-.03, -.13, .28), .036, .036))
    skin = lambda p: np.minimum(smin(.02, neck(m(p)), skull(m(p)), face(m(p))), smin(.02, arm(m(p)), ell(p, (.10, .0, .52), (.13, .10, .10))))
    f = lambda p: np.minimum.reduce([smin(.02, legs(m(p)) + .5 * fold(p), robe(p)), sash(p), skin(p)])
    S1, S2, R1, R2 = (rgb(c) for c in (0x5a3f22, 0x8a6632, 0x8a5a1c, 0xc58a2e))

    def col(p):
        k = .5 + .3 * noise(p, 7, 5)
        body = np.minimum(robe(p), np.minimum(sash(p), legs(m(p)))) < skin(p)
        return np.where(body[..., None], mix(R1, R2, k + 60 * fold(p)), mix(S1, S2, k))

    return f, (-.52, -.24, -.02, .52, .48, .92), .0075, col, 4200


def wake():
    """หางพญานาคชูพ้นหาด ปลายเป็นครีบเปลว"""
    P = [(0, 1.7, -.6, .55), (0, 1.35, .55, .52), (0, .35, 1.55, .45), (0, -.45, 2.65, .36), (0, -.20, 3.75, .26), (0, .55, 4.45, .16), (0, 1.0, 4.95, .08)]
    Q = spline(P, 10)
    fin = lambda p: np.minimum.reduce([ell(p, c, r, 0, a) for c, r, a in [((0, 1.10, 5.25), (.07, .22, .72), -.25), ((0, .72, 5.10), (.06, .18, .55), .20), ((0, 1.48, 4.95), (.06, .17, .52), -.80), ((0, .40, 4.85), (.05, .13, .36), .65), ((0, 1.0, 4.85), (.08, .30, .24), 0)]])
    crest = lambda p: np.minimum.reduce([ell(p, c, (.045, .16, .30), 0, a) for c, a in [((0, .95, 1.75), -.8), ((0, .10, 2.85), -1.1), ((0, .02, 3.55), -1.6), ((0, .30, 4.35), .9)]])
    f = lambda p: smin(.07, chain(p, P, 10), fin(p), crest(p)) - .018 * np.maximum(0, scales(p, Q, 26, 6))

    def col(p):
        c = mix(rgb(0x2f3b2c), rgb(0x8a8648), .40 + .55 * scales(p, Q, 26, 6) + .4 * noise(p, 1.5, 43))
        return np.where((np.minimum(fin(p), crest(p)) < .03)[..., None], mix(rgb(0x7d6c2f), rgb(0xb79a4a), .5 + .5 * np.sin(p[..., 1] * 26 + p[..., 2] * 9)), c)

    return f, (-.75, -1.2, -.3, .75, 2.5, 6.2), .050, col, 6500


def prince():
    """พระรูปทรงยืนในชุดสากล พระหัตถ์ขวาวางบนแท่น พระหัตถ์ซ้ายทรงหนังสือ (สูงประมาณ 1.8 หน่วย)"""
    leg = lambda p: np.minimum.reduce([smin(.02, cap(p, (s * .092, 0, .92), (s * .105, .005, .50), .092, .072), cap(p, (s * .105, .005, .50), (s * .112, -.01, .09), .070, .058), ell(p, (s * .118, .055, .040), (.050, .135, .042), s * -.18)) for s in (-1, 1)])
    coat = lambda p: smin(.05, ell(p, (0, 0, 1.30), (.205, .128, .235)), ell(p, (0, 0, 1.06), (.180, .128, .20)), ell(p, (0, .0, .88), (.200, .140, .14)), ell(p, (0, -.005, 1.44), (.222, .100, .075)))
    arm = lambda p: np.minimum(chain(p, [(-.205, -.01, 1.42, .066), (-.285, -.02, 1.24, .056), (-.330, .02, 1.10, .048), (-.345, .10, 1.035, .038)], 4), chain(p, [(.205, -.01, 1.42, .066), (.275, -.02, 1.23, .056), (.262, .08, 1.09, .048), (.185, .165, 1.09, .038)], 4))
    hand = lambda p: np.minimum(ell(p, (-.350, .145, 1.020), (.036, .060, .024)), ell(p, (.150, .178, 1.085), (.046, .030, .036)))
    head = lambda p: smin(.025, ell(p, (0, .010, 1.690), (.078, .096, .108)), cap(p, (0, 0, 1.50), (0, .005, 1.62), .054, .052), ell(p, (0, .075, 1.625), (.036, .028, .026)), ell(p, (0, .104, 1.678), (.011, .016, .022)), ell(p, (0, .080, 1.725), (.050, .022, .012)), *[ell(p, (s * .080, .0, 1.685), (.012, .022, .030)) for s in (-1, 1)])
    hair = lambda p: np.maximum(ell(p, (0, -.008, 1.722), (.086, .100, .092)), 1.685 - p[..., 2] + 1.3 * np.maximum(0, p[..., 1] + .01))
    shirt = lambda p: np.maximum(ell(p, (0, .015, 1.33), (.190, .125, .24)), np.maximum(np.abs(p[..., 0]) - (p[..., 2] - 1.16) * .19, np.maximum(1.16 - p[..., 2], .06 - p[..., 1])))
    lapel = lambda p: np.minimum.reduce([cap(p, (s * .015, .134, 1.17), (s * .075, .100, 1.49), .014, .020) for s in (-1, 1)])
    tie = lambda p: cap(p, (0, .137, 1.20), (0, .085, 1.50), .020, .014)
    book = lambda p: box(p, (.165, .225, 1.115), (.075, .020, .105), .008, .25, .2)
    post = lambda p: np.minimum.reduce([box(p, (-.39, .16, .48), (.135, .135, .50), .02), box(p, (-.39, .16, .975), (.175, .175, .030), .012), box(p, (-.39, .16, .05), (.175, .175, .05), .012)])
    cut = lambda p: cap(p, (0, .165, .70), (0, .150, 1.12), .012, .006)

    def col(p):
        c = bronze(p, 0x2b231b, 0x57482f, 51, 4.)
        return np.where((np.minimum(shirt(p), book(p)) < .004)[..., None], c * 1.25, c)

    return lambda p: np.minimum.reduce([np.maximum(smin(.02, coat(p), arm(p), hand(p)), -cut(p)), leg(p), head(p), hair(p), lapel(p), tie(p), book(p), post(p)]), (-.62, -.24, 0, .42, .42, 1.84), .0150, col, 8000


def ape(pose):
    """ลิงแสมเชิงเขา: นั่ง หรือเดินสี่ขา (สูงราว 0.5 ม.)"""
    def sit(p):
        return smin(.03, ell(p, (0, -.02, .155), (.095, .105, .130)), ell(p, (0, .0, .285), (.072, .070, .085)), ell(p, (0, .045, .405), (.058, .062, .058)), ell(p, (0, .095, .385), (.030, .034, .026)),
                    *[ell(p, (s * .060, .03, .415), (.010, .018, .020)) for s in (-1, 1)], *[chain(p, [(s * .07, .02, .31, .024), (s * .10, .10, .22, .019), (s * .07, .15, .15, .016)], 4) for s in (-1, 1)],
                    *[chain(p, [(s * .06, .0, .09, .042), (s * .105, .12, .15, .030), (s * .075, .13, .02, .020), (s * .075, .19, .015, .014)], 4) for s in (-1, 1)], chain(p, [(0, -.11, .05, .016), (.03, -.24, .02, .013), (.13, -.33, .02, .011), (.24, -.31, .02, .008)], 4))

    def walk(p):
        return smin(.03, ell(p, (0, -.10, .285), (.070, .120, .075)), ell(p, (0, .08, .300), (.068, .115, .078)), ell(p, (0, .235, .375), (.055, .060, .055)), ell(p, (0, .285, .355), (.028, .034, .025)),
                    *[ell(p, (s * .056, .22, .385), (.010, .018, .020)) for s in (-1, 1)], *[chain(p, [(s * .05, .13, .26, .030), (s * .055, .13 + s * .05, .13, .020), (s * .05, .15 + s * .07, .018, .016)], 4) for s in (-1, 1)],
                    *[chain(p, [(s * .05, -.15, .25, .036), (s * .055, -.12 - s * .05, .13, .022), (s * .05, -.16 - s * .07, .018, .016)], 4) for s in (-1, 1)], chain(p, [(0, -.20, .31, .016), (0, -.32, .40, .013), (0, -.40, .54, .011), (.02, -.36, .66, .008)], 4))

    def col(p):
        c = mix(rgb(0x6d5c45), rgb(0x94816a), .5 + .6 * noise(p, 16, 61))
        face = (np.linalg.norm(p - V(0, .115, .40), axis=-1) < .055) if pose == "sit" else (np.linalg.norm(p - V(0, .30, .37), axis=-1) < .052)
        chest = (p[..., 1] > .045) & (p[..., 2] > .14) & (p[..., 2] < .33) if pose == "sit" else p[..., 2] < -1
        return np.where(face[..., None], rgb(0xc79c84), np.where(chest[..., None], rgb(0xb3a48e), c))

    return (sit, (-.17, -.38, 0, .28, .24, .50), .0112, col, 1500) if pose == "sit" else (walk, (-.12, -.45, 0, .12, .36, .72), .0112, col, 1500)


MODELS = {"naga": naga, "tuad": tuad, "cat": cat, "mouse": mouse, "coil": coil, "wake": wake, "prince": prince, "apeA": lambda: ape("sit"), "apeB": lambda: ape("walk")}


# ------------------------------------------------------------------ ระยะ -> ผิว -> ลดสามเหลี่ยม -> สีรวมเงาซอก
def field(f, P, n=60000):
    return np.concatenate([f(P[i:i + n]) for i in range(0, len(P), n)])


def carve(name):
    f, b, s, col, tris = MODELS[name]()
    lo, hi = V(*b[:3]), V(*b[3:])
    ax = [np.arange(lo[i] - s, hi[i] + s * 1.5, s, dtype="f4") for i in range(3)]
    G = np.stack(np.meshgrid(*ax, indexing="ij"), -1)
    d = field(f, G.reshape(-1, 3)).reshape(G.shape[:3]).astype("f4")
    p, t, _, _ = marching_cubes(d, 0, spacing=(s,) * 3)
    p = p.astype("f4") + lo - s
    p, t = shrink(p, t, tris)
    e = s * .6
    g = np.stack([field(f, p + V(*(e if k == i else 0 for k in range(3)))) - field(f, p - V(*(e if k == i else 0 for k in range(3)))) for i in range(3)], -1)
    n = g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
    size = float((hi - lo).max())
    ao = np.mean([np.clip(field(f, p + n * h) / h, 0, 1) for h in (size * .015, size * .035, size * .07)], 0)
    c = np.clip(col(p) * (.42 + .62 * ao)[:, None], 0, 255)
    print(f"{name:8} จุด {len(p):6} สามเหลี่ยม {len(t):6} กรอบ {np.round(p.min(0), 2).tolist()} {np.round(p.max(0), 2).tolist()}", flush=True)
    return name, p, n.astype("f4"), c.astype("u1"), t


def shrink(p, t, want):
    import bpy
    if len(t) <= want:
        return p, t
    me = bpy.data.meshes.new("m")
    me.from_pydata(p.tolist(), [], t.tolist())
    ob = bpy.data.objects.new("m", me)
    bpy.context.collection.objects.link(ob)
    m = ob.modifiers.new("d", "DECIMATE")
    m.ratio, m.use_collapse_triangulate = want / len(t), True
    ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    P = np.empty(len(ev.vertices) * 3, "f4")
    ev.vertices.foreach_get("co", P)
    ev.calc_loop_triangles()
    T = np.empty(len(ev.loop_triangles) * 3, "i4")
    ev.loop_triangles.foreach_get("vertices", T)
    return P.reshape(-1, 3), T.reshape(-1, 3)


def skin(meta, arr, name, layers, p, n, c, t, uv, lay):
    """ผิวที่มีแผ่นลาย: เพิ่มพิกัดลาย (u) และเลขลายต่อจุด (l)"""
    a, b, q = (p[t[:, i]] for i in range(3))
    flip = (np.cross(b - a, q - a) * n[t].mean(1)).sum(-1) < 0
    t = t.copy()
    t[flip] = t[flip][:, ::-1]
    s, k = float(np.abs(p).max()) / 32000, float(uv.max()) / 65535
    meta[name] = {"s": s, "n": len(p), "k": k, "lay": layers}
    arr |= {f"{name}.p": np.round(p / s).astype("<i2"), f"{name}.n": np.round(n * 127).astype("i1"), f"{name}.c": np.round(c).astype("u1"), f"{name}.t": t.astype("<u2"), f"{name}.u": np.round(uv / k).astype("<u2"), f"{name}.l": np.asarray(lay).astype("u1")}


if __name__ == "__main__":
    from pack import write
    names = sys.argv[1:] or list(MODELS)
    keep = C.BUILD / "sculpt"
    keep.mkdir(exist_ok=True, parents=True)
    with ProcessPoolExecutor(4) as ex:
        for name, p, n, c, t in ex.map(carve, names):
            np.savez(keep / f"{name}.npz", p=p, n=n, c=c, t=t)
    meta, arr = {}, {}
    for name in MODELS:
        d = np.load(keep / f"{name}.npz")
        s = float(np.abs(d["p"]).max()) / 32000
        T = d["t"]
        # เรียงหน้าให้หันออก
        a, b, q = (d["p"][T[:, i]] for i in range(3))
        flip = (np.cross(b - a, q - a) * d["n"][T].mean(1)).sum(-1) < 0
        T[flip] = T[flip][:, ::-1]
        meta[name] = {"s": s, "n": len(d["p"])}
        arr |= {f"{name}.p": np.round(d["p"] / s).astype("<i2"), f"{name}.n": np.round(d["n"] * 127).astype("i1"), f"{name}.c": d["c"], f"{name}.t": T.astype("<u2")}
    # นางเงือกและโขดหิน (songkhla_maid.py): มีพิกัดลาย จึงแยกจุดตามรอยต่อของแผ่นลาย
    d = np.load(keep / "maid.npz")
    q = np.c_[d["t"].ravel(), np.repeat(d["part"], 3), np.round(d["uv"].reshape(-1, 2) * 65535).astype("i8")]
    U, inv = np.unique(q, axis=0, return_inverse=True)
    skin(meta, arr, "maid", ["m_leg", "m_tail", "m_body", "m_head"], d["p"][U[:, 0]], d["n"][U[:, 0]], np.full((len(U), 3), 255), inv.reshape(-1, 3), U[:, 2:] / 65535, U[:, 1])
    d = np.load(keep / "crag.npz")
    skin(meta, arr, "crag", ["k_rock", "k_cem"], d["p"], d["n"], d["c"], d["t"], d["uv"], d["lay"])
    meta["crag"]["at"] = [round(float(v), 3) for v in d["at"]]
    arr["crag.h"] = np.round(np.clip(d["top"], -.6, 1.9) * 100).astype("<i2")
    write(C.HERE / "muay" / "sk" / "data" / "sculpt.bin", {"models": meta}, arr)
