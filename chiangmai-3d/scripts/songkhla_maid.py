"""แบบปั้นนางเงือกทองกับโขดหินดำที่หาดสมิหลา (ใช้โดย 29_songkhla_sculpt.py)

ปั้นใหม่จากรูปทรงคณิตศาสตร์ตามท่าที่เห็นในภาพถ่าย (ตำแหน่งไหล่ ศอก มือ ปอยผม เข่า หาง วัดจากภาพสองมุม) ไม่ได้สแกน
แกนตรงกับแผนที่: x ตะวันออก, y เหนือ (ทะเล), z ขึ้น หน่วยเมตร จุด 0 = ที่นั่งใต้สะโพก
"""
import numpy as np

from importlib import import_module

S = import_module("29_songkhla_sculpt")
V, cap, ell, smin, chain, spline, noise, mix, rgb = S.V, S.cap, S.ell, S.smin, S.chain, S.spline, S.noise, S.mix, S.rgb
R = np.pi / 180


def loc(p, o, face, nod=0, tilt=0):
    """พิกัดประจำตัว: x = ขวาของเธอ, y = ด้านหน้า (ทิศ face องศา), z = บน"""
    q = p - V(*o)
    c, s = np.cos(face * R), np.sin(face * R)
    x, y, z = q[..., 0] * s - q[..., 1] * c, q[..., 0] * c + q[..., 1] * s, q[..., 2]
    if nod:
        c, s = np.cos(nod * R), np.sin(nod * R)
        y, z = y * c - z * s, y * s + z * c
    if tilt:
        c, s = np.cos(tilt * R), np.sin(tilt * R)
        x, z = x * c - z * s, x * s + z * c
    return np.stack([x, y, z], -1)


def ball(fn, c, r, m=.12):
    """คำนวณ fn เฉพาะจุดใกล้ทรงกลม (c, r) จุดไกลใช้ระยะถึงทรงกลมแทน เร็วขึ้นหลายเท่า"""
    c = V(*c)

    def g(p):
        q = p.reshape(-1, 3)
        d = np.linalg.norm(q - c, axis=-1) - r
        near = d < m
        if near.any():
            d[near] = fn(q[near])
        return d.reshape(p.shape[:-1])

    return g


# ------------------------------------------------------------------ นางเงือก
THIGH_R = [(-.12, .15, .220, .188), (-.34, .06, .208, .172), (-.64, -.05, .160, .150), (-.92, -.10, .124, .140)]
THIGH_L = [(.060, -.10, .175, .180), (-.24, -.25, .148, .165), (-.55, -.355, .106, .142), (-.80, -.365, .078, .126)]
TAIL = [(-.80, -.26, .118, .150), (-.96, -.17, .108, .152), (-1.07, -.02, .102, .147), (-1.15, .17, .098, .134), (-1.20, .36, .100, .119), (-1.25, .51, .118, .100)]
LOCK = [(-.17, .01, 1.19, .062), (-.25, -.02, 1.150, .056), (-.318, -.046, 1.07, .050), (-.365, -.068, .95, .060), (-.405, -.088, .81, .082), (-.402, -.092, .67, .071), (-.386, -.090, .54, .056), (-.398, -.086, .43, .050), (-.455, -.092, .350, .040), (-.535, -.112, .312, .018)]
ARM_L = [(.112, -.090, .925, .072), (-.02, -.205, .860, .066), (-.150, -.318, .792, .058)]
FORE_L = [(-.150, -.318, .792, .058), (-.226, -.215, .900, .057), (-.292, -.100, 1.045, .039)]
ARM_R = [(-.210, .098, .920, .070), (-.262, .125, .715, .066), (-.306, .140, .520, .057)]
FORE_R = [(-.306, .140, .520, .057), (-.346, .108, .680, .052), (-.366, .062, .800, .037)]
MANE = [(-.03, .085, 1.16, .095), (.035, .095, 1.02, .080), (.105, .070, .90, .066), (.135, .070, .78, .055), (.130, .085, .68, .034), (.120, .095, .60, .010)]
HEAD, FACE = (-.087, .005, 1.185), (-80, 9, -4)
FIN_O, FIN_A, FIN_B = V(-1.235, .500, .125), V(-.954, -.034, .298), V(-.2095, -.6352, -.7433)
FIN_N = np.cross(FIN_A, FIN_B)
FIN = [(-.10, -.085), (0, -.155), (.10, -.225), (.20, -.278), (.31, -.302), (.435, -.300), (.405, -.195), (.365, -.080), (.325, .015), (.302, .085), (.345, .145), (.385, .205), (.428, .288), (.335, .302), (.225, .282), (.130, .222), (.03, .160), (-.10, .085)]


def poly2(u, v, P):
    """ระยะถึงขอบรูปหลายเหลี่ยมในระนาบ (ลบ = ข้างใน)"""
    d, c = np.full(u.shape, 1e9), np.zeros(u.shape, bool)
    for (x0, y0), (x1, y1) in zip(P, P[1:] + P[:1]):
        ex, ey, wx, wy = x1 - x0, y1 - y0, u - x0, v - y0
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, np.hypot(wx - t * ex, wy - t * ey))
        c ^= ((y0 > v) != (y1 > v)) & (u < x0 + (v - y0) * ex / (ey if ey else 1e-9))
    return np.where(c, -d, d)


FINE = [tuple(q) for q in S.spline([(*q, 0) for q in FIN], 4)[:, :2]]


def fin(p):
    q = p - FIN_O
    a, b, n = q @ FIN_A, q @ FIN_B, q @ FIN_N
    n = n + .30 * np.maximum(0, a - .10) ** 2 * np.where(b > 0, .8, 1.3)                # ปลายครีบงอนเล็กน้อย
    d = poly2(a, b, FINE)
    th = .016 + .062 * np.clip(1 - a / .24, 0, 1) ** 1.4 + .011 * np.exp(-(d + .012) ** 2 / .00022)
    e = np.maximum(d, 0)
    return np.where(d > 0, np.hypot(e, np.maximum(np.abs(n) - th, 0)), np.maximum(np.abs(n) - th, d)) - .006


def ridge(p):
    """ครีบเส้นยาวข้างหาง"""
    P = spline([(-1.292, .24, .030), (-1.262, .04, .024), (-1.185, -.15, .024), (-1.060, -.295, .036), (-.900, -.408, .054), (-.740, -.470, .074)], 6)
    d = np.full(p.shape[:-1], 1e9)
    for i, (a, b) in enumerate(zip(P, P[1:])):
        k = 1 - abs(2 * i / (len(P) - 1) - 1) ** 3
        d = np.minimum(d, cap(p, a, b, .006 + .012 * k))
    return d


BROW = [tuple(q) for q in S.spline([(*q, 0) for q in [(.094, -.02), (.086, .022), (.050, .058), (.004, .080), (-.046, .096), (-.074, .070), (-.088, .015), (-.088, -.060), (-.070, -.120), (-.030, -.165), (.030, -.165), (.072, -.120), (.092, -.060), (.094, -.02)]], 4)[:-1, :2]]


def maid_parts():
    T0, T1 = -122, -138                                 # ทิศที่อกและเอวหันไป
    chest, waist = (-.034, .006, 0), (-.040, .008, 0)

    def torso(p):
        c, w, h = loc(p, chest, T0), loc(p, waist, T1), loc(p, (-.015, .03, 0), -150)
        return smin(.09, ell(c, (0, -.016, .790), (.180, .138, .190)), ell(c, (0, -.012, .912), (.196, .096, .066)), ell(c, (0, .050, .770), (.152, .084, .105)),
                    ell(w, (0, 0, .590), (.156, .124, .120)), ell(w, (0, .016, .430), (.176, .142, .125)), ell(h, (0, -.010, .215), (.262, .212, .205)))

    legs = lambda p: smin(.075, smin(.05, chain(p, THIGH_R, 5), chain(p, THIGH_L, 5)), chain(p, TAIL, 5))
    neck = lambda p: smin(.03, cap(p, (-.052, .018, .940), (-.082, .012, 1.075), .080, .066), cap(p, (-.05, .02, .93), (.075, -.055, .945), .058, .052), cap(p, (-.05, .02, .93), (-.175, .085, .940), .058, .052))

    def face(p):
        q = loc(p, HEAD, *FACE)
        s = np.stack([np.abs(q[..., 0]), q[..., 1], q[..., 2]], -1)
        d = smin(.05, ell(q, (0, -.020, .030), (.110, .128, .138)), ell(q, (0, .022, -.048), (.090, .094, .116)))
        d = smin(.035, d, ell(q, (0, .076, -.134), (.036, .034, .028)), ell(s, (.052, .064, -.052), (.036, .036, .036)))
        d = smin(.018, d, chain(s, [(.016, .1135, .026, .007), (.045, .1085, .036, .008), (.078, .0850, .024, .006)], 4))
        d = np.maximum(d, -ell(s, (.044, .130, .000), (.030, .026, .0165))) if True else d
        d = smin(.008, d, ell(s, (.0445, .0935, -.0015), (.0255, .0175, .0150)))
        d = smin(.014, d, cap(q, (0, .108, .020), (0, .1395, -.050), .0085, .0150), ell(s, (.0135, .1240, -.0555), (.0115, .0135, .0095)))
        d = smin(.010, d, ell(q, (0, .1140, -.0870), (.0300, .0125, .0068)), ell(q, (0, .1125, -.1015), (.0250, .0130, .0082)))
        return d

    def cover(p):
        """ผมแนบศีรษะ แสกซ้าย ปัดเฉียงผ่านหน้าผาก คลุมหูลงถึงต้นคอ"""
        q = loc(p, HEAD, *FACE)
        out = smin(.035, ell(q, (.002, -.022, .040), (.138, .150, .144)), ell(q, (.040, .078, .096), (.074, .064, .044)), ell(q, (-.050, .066, .108), (.060, .058, .040)),
                   ell(q, (.106, .030, -.030), (.044, .078, .100)), ell(q, (-.104, .020, -.045), (.040, .072, .110)), ell(q, (-.080, -.050, -.110), (.075, .070, .090)))
        return np.maximum(out, -np.maximum(poly2(q[..., 0], q[..., 2], BROW), .010 - q[..., 1]) - .004)

    def lock(p):
        return smin(.03, chain(p, LOCK, 6), chain(p, [(-.386, -.090, .54, .040), (-.375, -.060, .44, .034), (-.410, -.045, .355, .024), (-.470, -.050, .322, .010)], 4), chain(p, MANE, 5))

    def hands(p):
        o = []
        k, w, t = V(-.318, -.030, 1.118), V(-.292, -.100, 1.050), V(-.342, .020, 1.150)                        # มือซ้ายกำโคนปอยผม
        o.append(smin(.02, cap(p, w, k, .037, .042), ell(p, (-.322, -.040, 1.105), (.044, .050, .046))))
        for i, h in enumerate((1.152, 1.128, 1.103, 1.080)):
            o.append(chain(p, [(-.300 - .006 * i, -.085 + .004 * i, h, .0150), (-.268, -.072, h + .004, .0150), (-.246, -.036, h + .002, .0135), (-.250, -.004, h - .004, .0115)], 3))
        k = V(-.372, .020, .862)                                                                                # มือขวาประคองจากด้านหลัง
        o.append(smin(.02, cap(p, (-.366, .062, .800), k, .035, .040), ell(p, k, (.044, .036, .050))))
        for i, h in enumerate((.900, .880, .858, .838)):
            o.append(chain(p, [(-.392, .010, h, .0145), (-.440, -.010, h + .014, .0140), (-.478, -.048, h + .016, .0125), (-.490, -.084, h + .010, .0105)], 3))
        o.append(chain(p, [(-.350, .020, .875, .016), (-.318, -.010, .905, .014), (-.312, -.046, .915, .011)], 3))
        return smin(.010, *o)

    arms = lambda p: np.minimum(smin(.03, chain(p, ARM_L, 5), chain(p, FORE_L, 5)), smin(.03, chain(p, ARM_R, 5), chain(p, FORE_R, 5)))

    def garland(p):
        """พวงมาลัยดาวเรืองคล้องคอ ห้อยลงปิดอก"""
        d = np.full(p.shape[:-1], 1e9)
        c = loc(p, chest, T0)
        for P, r in GARLAND:
            Q = spline(P, 7)
            for a, b in zip(Q, Q[1:]):
                d = np.minimum(d, cap(c, a[:3], b[:3], r))
        return d - .007 * np.abs(np.sin(p[..., 0] * 80) * np.sin(p[..., 1] * 80) * np.sin(p[..., 2] * 80))

    G = lambda p: np.minimum(ball(garland, (-.10, -.01, .78), .30)(p), 9)
    return dict(torso=ball(torso, (-.03, .02, .52), .60), legs=legs, neck=ball(neck, (-.06, .02, .97), .20), face=ball(face, HEAD, .20), hair=ball(cover, HEAD, .24), lock=ball(lock, (-.20, 0, .78), .66),
                hands=ball(hands, (-.34, -.01, .98), .24), arms=ball(arms, (-.10, -.02, .76), .44), fin=ball(fin, (-1.42, .48, .19), .44), ridge=ball(ridge, (-1.06, -.11, .04), .50), garland=G)


GARLAND = [([(.085, -.085, .985, 0), (.108, -.010, .968, 0), (.118, .070, .920, 0), (.108, .125, .850, 0), (.075, .160, .770, 0), (.030, .175, .700, 0), (0, .182, .668, 0), (-.030, .175, .700, 0), (-.075, .160, .770, 0), (-.108, .125, .850, 0), (-.118, .070, .920, 0), (-.108, -.010, .968, 0), (-.085, -.085, .985, 0), (-.03, -.112, .990, 0), (.03, -.112, .990, 0), (.085, -.085, .985, 0)], .036),
           ([(0, .182, .672, 0), (0, .180, .610, 0), (0, .172, .545, 0)], .031)]


def maid_solid():
    P = maid_parts()

    def f(p):
        body = smin(.050, P["torso"](p), P["legs"](p), P["arms"](p), P["neck"](p))
        body = smin(.022, body, P["face"](p), P["hands"](p))
        body = smin(.014, body, P["hair"](p), P["lock"](p))
        body = smin(.030, body, P["fin"](p))
        return np.minimum(smin(.012, body, P["ridge"](p)), P["garland"](p))

    return f, (-1.78, -.62, -.10, .36, .80, 1.42), P


# ------------------------------------------------------------------ สีสำริด: เกล็ด เส้นผม ริ้วครีบ รอยขัดทอง สนิมเขียว
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


class Rail:
    """พิกัดบนลำตัวที่ทอดตามเส้นแกน: ระยะตามยาว (หน่วยเกล็ด) และมุมรอบตัว"""

    def __init__(self, P, k):
        Q = spline(P, 14)
        self.c, self.r = Q[:, :3], Q[:, 3]
        d = np.linalg.norm(np.diff(self.c, axis=0), axis=1)
        self.u = np.r_[0, np.cumsum(d / (k * (self.r[1:] + self.r[:-1]) / 2))]
        t = np.gradient(self.c, axis=0)
        self.t = t / np.linalg.norm(t, axis=1)[:, None]
        e = np.stack([-self.t[:, 1], self.t[:, 0], 0 * self.t[:, 0]], -1)
        self.e = e / np.maximum(np.linalg.norm(e, axis=1), 1e-6)[:, None]

    def __call__(self, p):
        i = np.concatenate([np.linalg.norm(q[:, None] - self.c[None], axis=-1).__sub__(self.r[None] * .5).argmin(1) for q in np.array_split(p, max(1, len(p) // 60000))])
        q = p - self.c[i]
        a = (q * self.t[i]).sum(-1)
        j = np.clip(i + 1, 0, len(self.u) - 1)
        slope = (self.u[j] - self.u[np.maximum(j - 1, 0)]) / np.maximum(np.linalg.norm(self.c[j] - self.c[np.maximum(j - 1, 0)], axis=1), 1e-6)
        f = np.cross(self.t[i], self.e[i])
        return self.u[i] + a * slope, np.arctan2((q * f).sum(-1), (q * self.e[i]).sum(-1)), self.r[i]


def fish(u, th, n):
    """ลายเกล็ดปลาเหลื่อมกัน: คืน (ระยะจากขอบเกล็ด 0..1, ระยะจากเงาขอบบน 0..1)"""
    a, row = th / (2 * np.pi) * n, np.floor(u)

    def lobe(r):
        x = a - .5 * (r % 2)
        x = x - np.round(x)
        return .96 * np.sqrt(np.maximum(0, 1 - (x / .515) ** 2))

    h0, h1 = lobe(row - 1), lobe(row)
    top = u - row < h0
    return np.where(top, row + h0 - u, row + 1 + h1 - u), np.where(top, 9, u - row - h0)


def paint(p, n, ao, P):
    """สีต่อจุดบนผิว -> (sRGB 0..255, ช่องความเงา 0..1)"""
    names = ("torso", "legs", "neck", "face", "hair", "lock", "hands", "arms", "fin", "ridge", "garland")
    D = {k: P[k](p) for k in names}
    d = np.stack([D[k] for k in names], -1)
    d[:, 0] += .004
    w = d.argmin(-1)
    on = lambda *k: np.isin(w, [names.index(q) for q in k])
    N1, N2, N3 = noise(p, 2.6, 71), noise(p, 9, 72), noise(p, 31, 73)
    grime = np.clip(.5 + .45 * N1 + .35 * N2 + .25 * N3, 0, 1)
    low = np.clip(1 - ao, 0, 1)
    green = mix(rgb(0x414f44), rgb(0x67796a), grime)                               # สำริดหม่น
    green = mix(green, rgb(0x86aa98), .60 * step(.25, .75, low + .35 * N2) + .22 * step(.35, .8, N1))
    brown = mix(rgb(0x4e3a27), rgb(0x7a5a36), grime)
    gold = mix(rgb(0x8d6630), rgb(0xc49a56), np.clip(.45 + .5 * N2 + .3 * N3 + .2 * N1, 0, 1))
    up = n[:, 2]
    g = np.zeros(len(p))
    legs = on("legs")
    # ขา/หาง: ด้านบนถูกลูบจนเป็นทอง ด้านล่างเขียว
    side = step(-.12, .62, up + .30 * N1 + .18 * N2)
    g = np.where(legs, side * step(.10, -.10, p[:, 0] - .02) * (.80 + .3 * N1), g)
    g = np.where(on("torso") & (p[:, 2] < .40), side * step(.40, .26, p[:, 2]) * .8, g)
    out = step(-.35, .45, n[:, 0] * -.35 + n[:, 1] * -.80 + up * .45 + .25 * N2)
    left = D["arms"] + 0
    isleft = (p[:, 1] < -.02) | (p[:, 2] > 1.0)
    g = np.where(on("arms", "hands") & isleft, out * (.80 + .30 * N1 + .2 * N2), g)
    g = np.where(on("arms") & ~isleft, .12 + .2 * (N1 > .1), g)
    g = np.where(on("hands") & ~isleft, .35 * step(-.5, .3, up + .3 * N2 + .25), g)
    g = np.where(on("lock") & (p[:, 0] < -.2), step(.38, .70, p[:, 2]) * step(1.12, .95, p[:, 2]) * step(-.4, .6, -n[:, 0] * .6 - n[:, 1] * .7 + .3 * N2) * .72, g)
    q = p - FIN_O
    a, b = q @ FIN_A, q @ FIN_B
    e = poly2(a, b, FINE)
    g = np.where(on("fin"), np.clip(step(-.052, -.012, e) * .9 + step(.16, .24, b) * .7 + .25 * step(.2, .8, N1 + .3), 0, 1), g)
    g = np.where(on("ridge"), .92, g)
    g = np.clip(g, 0, 1)
    c = mix(green, brown, np.where(on("hair", "lock"), .62, .16 + .35 * step(.1, .7, N1)) * (1 - low))
    c = mix(c, brown, step(.08, .45, g))
    c = mix(c, gold, step(.30, .85, g + .12 * N3))
    # เกล็ด
    ur, tr, rr = RAIL_R(p)
    ul, tl, rl = RAIL_L(p)
    dr, dl = chain(p, THIGH_R + TAIL[1:], 5), chain(p, THIGH_L, 5)
    L = (dl < dr) & (p[:, 0] > -.93)
    u, th, r = np.where(L, ul, ur), np.where(L, tl, tr), np.where(L, rl, rr)
    e1, e2 = fish(u, th, 26)
    s1, s2 = 1 - step(.03, .17, e1), 1 - step(.0, .34, e2)
    area = (legs | (on("fin") & (a < .02)) | (on("torso") & (p[:, 2] < .315 + .02 * N1))) * step(.0, .05, np.where(legs, 1, .32 - p[:, 2] + .03))
    line = mix(rgb(0x95b8a4), rgb(0x3a2c18), step(.15, .55, g))
    c = mix(c, line, s1 * .72 * area)
    c = c * (1 - .26 * s2 * area)[:, None] * (1 + .10 * step(.45, .15, e1) * area * (1 - s1))[:, None]
    # ครีบ: ริ้วแผ่จากโคน
    ph = np.arctan2(b, a + .30)
    rib = np.abs(((ph + .02 * N2) * 14 / 1.0) % 1 - .5) * 2
    fan = on("fin") * step(-.02, .08, a) * step(.0, -.03, e)
    c = mix(c, mix(rgb(0x9fc3b0), rgb(0x4a3518), step(.3, .7, g)), (1 - step(.06, .20, rib)) * .70 * fan)
    # ผม: เส้นละเอียดตามแนวปอย
    uk, tk, rk = RAIL_K(p)
    h = loc(p, HEAD, *FACE)
    az = np.arctan2(h[:, 0] + .030, h[:, 1] + .035)
    st = np.where(on("lock"), np.sin(tk * 11 + 3.4 * noise(p, 6, 81) + uk * .10), np.sin(az * 23 + 3.4 * noise(p, 6, 82) + 4 * h[:, 2]))
    st2 = np.where(on("lock"), np.sin(tk * 37 + 3 * noise(p, 9, 83)), np.sin(az * 90 + 3 * noise(p, 12, 84)))
    hair = on("hair", "lock")
    c = np.where(hair[:, None], c * (.86 + .10 * st + .07 * st2)[:, None], c)
    c = np.where(hair[:, None], mix(c, rgb(0x7d9a8a), step(-.82, -1, st) * step(-.1, .5, N2 + .3 * low) * .45), c)
    # ใบหน้า
    sx, z, y = np.abs(h[:, 0]), h[:, 2], h[:, 1]
    front = on("face") & (y > .055)
    dx = sx - .0445
    lid = .0098 - 9.5 * dx ** 2                                                     # ขอบเปลือกตาบน
    eye = front & (np.abs(dx) < .027) & (z < lid) & (z > -.0085 + 7 * dx ** 2)
    c = np.where(eye[:, None], mix(c, rgb(0x8a9a8c), np.full(len(p), .42)), c)
    iris = eye & (np.hypot(dx, z - .0005) < .0082)
    c = np.where(iris[:, None], mix(c, rgb(0x232a26), np.full(len(p), .62)), c)
    ink = lambda m, k, col=0x1c231f: np.where((front & m)[:, None], mix(c, rgb(col), np.full(len(p), k)), c)
    c = ink((np.abs(dx) < .030) & (np.abs(z - lid) < .0024), .85)
    c = ink((np.abs(dx) < .026) & (np.abs(z + .0095 - 7 * dx ** 2) < .0013), .5)
    c = ink((np.abs(dx) < .028) & (np.abs(z - lid - .0085) < .0011), .45)
    brow = .0375 - 7.0 * (sx - .040) ** 2
    c = ink((sx > .012) & (sx < .083) & (np.abs(z - brow) < .0030 - .0018 * np.abs(sx - .035) / .05), .50)
    m = (np.abs(h[:, 0]) / .0315) ** 2 + ((z + .0945) / .0135) ** 2
    c = ink(m < 1, .50, 0x8a4034)
    c = ink((np.abs(h[:, 0]) < .030) & (np.abs(z + .0945 + 1.5 * h[:, 0] ** 2) < .0014), .75, 0x2a1512)
    c = ink((np.hypot(sx - .0105, z + .0645) < .0042) & (y > .1), .7)
    # ดาวเรือง
    pet = .5 + .5 * np.sin(p[:, 0] * 210) * np.sin(p[:, 1] * 210) * np.sin(p[:, 2] * 210)
    ma = mix(mix(rgb(0xd9720f), rgb(0xffb21f), pet), rgb(0xffd65a), .5 * step(.7, 1, pet))
    ma = mix(ma, rgb(0xe9ece0), np.where(p[:, 2] < .585, .8, 0) * 1.)
    c = np.where(on("garland")[:, None], ma, c)
    c = c * (.40 + .64 * ao)[:, None]
    gloss = np.where(on("garland"), .5, .40 - .17 * step(.3, .8, g) - .03 * step(-.2, .5, N2))
    return np.clip(c, 0, 255), gloss


RAIL_R, RAIL_L, RAIL_K = Rail(THIGH_R + TAIL[1:], .205), Rail(THIGH_L, .205), Rail(LOCK, .3)


# ------------------------------------------------------------------ ผิว -> คลี่แผ่นลาย -> ระบาย
def dense(f, b, s, B=8):
    """ตารางระยะแบบประหยัด: คำนวณละเอียดเฉพาะช่องที่ใกล้ผิว"""
    lo, hi = V(*b[:3]), V(*b[3:])
    n = np.ceil((hi - lo) / s / B).astype(int)
    c = np.stack(np.meshgrid(*[np.arange(k) for k in n], indexing="ij"), -1).reshape(-1, 3)
    dc = f((lo + (c * B + (B - 1) / 2) * s).astype("f4"))
    G = np.repeat(np.repeat(np.repeat(dc.reshape(n), B, 0), B, 1), B, 2).astype("f4")
    near = np.abs(dc) < s * B * .95 + .03
    o = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing="ij"), -1).reshape(-1, 3)
    cn = c[near]
    D = share(f, [(lo + (cn[i:i + 160][:, None] * B + o[None]).reshape(-1, 3) * s).astype("f4") for i in range(0, len(cn), 160)]).reshape(-1, B, B, B)
    for q, d in zip(cn, D):
        G[q[0] * B:q[0] * B + B, q[1] * B:q[1] * B + B, q[2] * B:q[2] * B + B] = d
    return G, lo


JOB = None


def _go(i):
    return JOB[0](JOB[1][i])


def share(f, L):
    """คำนวณพร้อมกันหลายแกน"""
    import multiprocessing as mp
    global JOB
    JOB = (f, L)
    with mp.get_context("fork").Pool(4) as pool:
        r = pool.map(_go, range(len(L)))
    return np.concatenate(r)


def around(f, p, size, e=.0025):
    """ทิศผิวและเงาในซอก; ดึงจุดเข้าหาผิวจริงก่อน"""
    grad = lambda q: np.stack([f(q + V(*(e if k == i else 0 for k in range(3)))) - f(q - V(*(e if k == i else 0 for k in range(3)))) for i in range(3)], -1) / (2 * e)
    g = grad(p)
    p = (p - g * (f(p) / np.maximum((g * g).sum(-1), .2))[:, None]).astype("f4")
    n = grad(p)
    n = n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-9)
    ao = np.mean([np.clip(f((p + n * h).astype("f4")) / h, 0, 1) for h in (size * .012, size * .03, size * .06)], 0)
    return p, n.astype("f4"), ao


def unwrap(p, t, part, boost=None, margin=.006):
    """คลี่ผิวเป็นแผ่นลาย กลุ่มละแผ่น: คืนพิกัดลายต่อมุมสามเหลี่ยม"""
    import bpy
    bpy.ops.wm.read_factory_settings(use_empty=True)
    uv = np.zeros((len(t), 3, 2), "f4")
    for k in range(part.max() + 1):
        T = t[part == k]
        ids, inv = np.unique(T, return_inverse=True)
        me = bpy.data.meshes.new("m")
        q = p[ids]
        me.from_pydata((boost(q) if boost else q).tolist(), [], inv.reshape(-1, 3).tolist())
        ob = bpy.data.objects.new("m", me)
        bpy.context.collection.objects.link(ob)
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=margin, area_weight=.3)
        bpy.ops.uv.select_all(action="SELECT")
        bpy.ops.uv.average_islands_scale()
        bpy.ops.uv.pack_islands(rotate=True, margin=margin)
        bpy.ops.object.mode_set(mode="OBJECT")
        o = np.empty(len(me.loops) * 2, "f4")
        me.uv_layers.active.data.foreach_get("uv", o)
        uv[part == k] = o.reshape(-1, 3, 2)
        bpy.data.objects.remove(ob)
    return uv


def bake(f, p, t, uv, part, colour, size, N=512):
    """ระบายทีละแผ่น: จุดภาพ -> ตำแหน่งบนผิว -> สี"""
    from scipy import ndimage as ndi
    out = []
    for k in range(part.max() + 1):
        pos, hit = np.zeros((N, N, 3), "f4"), np.zeros((N, N), bool)
        for T, U in zip(t[part == k], uv[part == k] * N - .5):
            x0, y0 = np.floor(U.min(0)).astype(int).clip(0, N - 1)
            x1, y1 = np.ceil(U.max(0)).astype(int).clip(0, N - 1)
            (ax, ay), (bx, by), (cx, cy) = U
            A = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
            if abs(A) < 1e-9:
                continue
            gx, gy = np.meshgrid(np.arange(x0, x1 + 1), np.arange(y0, y1 + 1))
            u = ((gx - ax) * (cy - ay) - (cx - ax) * (gy - ay)) / A
            v = ((bx - ax) * (gy - ay) - (gx - ax) * (by - ay)) / A
            ok = (u >= -.08) & (v >= -.08) & (u + v <= 1.08)
            m = ok & ~hit[gy, gx] | ok & (u >= 0) & (v >= 0) & (u + v <= 1)
            pos[gy[m], gx[m]] = p[T[0]] + (p[T[1]] - p[T[0]]) * u[m][:, None] + (p[T[2]] - p[T[0]]) * v[m][:, None]
            hit[gy[m], gx[m]] = True
        P = pos[hit]
        L = np.array_split(P, max(1, len(P) // 20000))
        r = share(lambda q: np.concatenate([(lambda z: np.c_[z[0], z[1]])(colour(*around(f, q, size)))], 0), L)
        im = np.zeros((N, N, 4), "f4")
        im[hit] = r
        i = ndi.distance_transform_edt(~hit, return_distances=False, return_indices=True)
        out.append(im[i[0], i[1]][::-1])                                            # แถวบนของภาพ = v 1
    return out


def mermaid(tris=14000, voxel=.0066):
    """คืนผิวพร้อมพิกัดลาย และแผ่นลาย 4 แผ่น (ขา หาง ลำตัว ศีรษะ)"""
    f, b, P = maid_solid()
    G, lo = dense(f, b, voxel)
    p, t, _, _ = S.marching_cubes(G, 0, spacing=(voxel,) * 3)
    p, t = S.shrink(p.astype("f4") + lo, t, tris)
    c = p[t].mean(1)
    head = (np.linalg.norm(c - V(-.13, .0, 1.17), axis=1) < .27) & (c[:, 2] > 1.00)
    part = np.where(head, 3, np.where(c[:, 2] > np.where(c[:, 0] > -.33, .345, .315), 2, np.where(c[:, 0] < -.80, 1, 0)))
    uv = unwrap(p, t, part)
    im = bake(f, p, t, uv, part, lambda q, n, ao: paint(q, n, ao, P), 1.6)
    q, n, _ = around(f, p, 1.6, .004)
    return dict(p=p, n=n, t=t, uv=uv, part=part, im=im)


# ------------------------------------------------------------------ โขดหินดำและเนินปูนใต้รูปปั้น
SEAT = 1.72                                             # ที่นั่งสูงจากพื้นทราย
CORE = spline([(.06, -.02, .07), (-.42, -.10, .03), (-.88, -.22, -.02), (-1.12, .06, -.02), (-1.22, .40, .00), (-1.30, .56, .015)], 6)
LH, FH = V(np.cos(144 * R), np.sin(144 * R)), V(np.cos(234 * R), np.sin(234 * R))      # ทางซ้ายและทางเข้าหาผู้ชมในภาพที่ถ่ายจากฝั่ง


def plan(p):
    """ระยะราบจากแนวกลางตัวรูปปั้น และระดับปูนใต้จุดนั้น"""
    d = np.full(p.shape[:-1], 1e9)
    h = np.zeros(p.shape[:-1])
    for a, b in zip(CORE, CORE[1:]):
        ab = b[:2] - a[:2]
        t = np.clip(((p[..., :2] - a[:2]) @ ab) / (ab @ ab), 0, 1)
        e = np.hypot(p[..., 0] - a[0] - t * ab[0], p[..., 1] - a[1] - t * ab[1])
        h = np.where(e < d, a[2] + (b[2] - a[2]) * t, h)
        d = np.minimum(d, e)
    return d, h


def cement(p):
    d, h = plan(p)
    top = SEAT + h - .06 * step(.06, .22, d) - 1.00 * np.maximum(0, d - .22) - 1.4 * np.maximum(0, d - .50)
    w = .030 * noise(p, 4.2, 91) + .016 * np.abs(noise(p, 11, 92)) + .010 * noise(p, 23, 93)
    return (p[..., 2] - top) * .68 + w * step(.05, .25, d)


def cells(p, size, seed=0):
    """ก้อนหินแบบเซลล์: ระยะถึงจุดใกล้สุดและใกล้รอง (หน่วยเซลล์)"""
    q = p / V(*size)
    i = np.floor(q)
    u = q - i
    f1, f2 = np.full(q.shape[:-1], 9.), np.full(q.shape[:-1], 9.)
    for a in range(27):
        k = V(a % 3 - 1, a // 3 % 3 - 1, a // 9 - 1)
        j = i + k
        h = [np.sin(j[..., 0] * A + j[..., 1] * B + j[..., 2] * D + seed) * 43758.5453 for A, B, D in ((127.1, 311.7, 74.7), (269.5, 183.3, 246.1), (113.5, 271.9, 124.6))]
        d = np.linalg.norm(k + .5 + .74 * (np.stack([x - np.floor(x) for x in h], -1) - .5) - u, axis=-1)
        f2 = np.where(d < f1, f1, np.minimum(f2, d))
        f1 = np.minimum(f1, d)
    return f1, f2


def crag(p):
    """หินดำก้อนมนอัดแน่น: สันใต้รูปปั้น โหนกใหญ่ด้านขวา แนวหินทอดไปทางซ้าย และแผ่นหินด้านหน้า (วางตามภาพ)"""
    w = p + np.stack([.20 * noise(p, .9, 1) + .07 * noise(p, 2.3, 2), .20 * noise(p, .9, 3) + .07 * noise(p, 2.3, 4), 0 * p[..., 0]], -1)
    l, f, z = w[..., :2] @ LH - .44, w[..., :2] @ FH - .32, p[..., 2]

    def bump(cl, cf, a, b, h, k=1.5, yaw=0.):
        c, s = np.cos(yaw), np.sin(yaw)
        return h * np.exp(-((((l - cl) * c + (f - cf) * s) / a) ** 2 + ((-(l - cl) * s + (f - cf) * c) / b) ** 2) ** k)

    H = np.maximum.reduce([
        bump(.12, .10, 1.95, 1.66, 1.70, 1.2), bump(-1.75, 1.15, 1.45, 1.10, 1.42, 1.9, -.10), bump(-.2, 2.2, 1.7, 1.2, .86, 1.8),
        bump(.6, 3.5, 2.3, 1.25, .66, 2.2), bump(-1.0, 4.1, 1.05, .70, .56, 2.4, .2), bump(1.7, 4.3, 1.0, .65, .44, 2.4), bump(-2.0, 4.3, .55, .45, .40, 2.4),
        bump(2.2, 1.2, 1.9, 1.05, .84, 1.8, .15), bump(4.1, 2.2, 1.35, 1.25, .62, 2.0, -.5), bump(4.7, 3.9, .95, 1.05, .46, 2.2), bump(5.6, 2.9, .7, .8, .36, 2.2),
        bump(-3.35, 1.85, .85, .55, .52, 2.2), bump(-4.35, 1.6, .65, .42, .36, 2.2), bump(-5.2, 2.0, .42, .3, .30, 2.2),
        bump(.1, -1.6, 2.1, 1.15, 1.02, 1.8), bump(-1.7, -2.0, 1.1, .95, .70, 2.0), bump(2.0, -2.3, 1.2, .8, .62, 2.0), bump(3.5, -1.2, .9, .7, .55, 2.0), bump(-3.2, -.8, .8, .6, .44, 2.2)]) - .15 + .045 * f
    q = V(1, 1, 1) * np.stack([l * .94 + f * .34, f * .94 - l * .34, z + .16 * l - .10 * f], -1) + .16 * np.stack([noise(p, 1.3, 15), noise(p, 1.3, 16), .6 * noise(p, 1.3, 17)], -1)
    f1, f2 = cells(q, (1.05, .62, .46), 3)
    e = f2 - f1
    round_ = .100 * np.exp(-(e / .16) ** 1.4) + .050 * f1 ** 2
    g1, g2 = cells(q + .1, (.46, .30, .20), 8)
    fine = .034 * np.exp(-((g2 - g1) / .14) ** 1.4)
    d = (z - H) * .66 + round_ + fine + .016 * noise(p, 7, 10) - .03
    a1 = S.box(p, (*(LH * 2.75 + FH * .15), .74), (.62, .56, .50), .24, .9, .16, .10) + .10 * noise(p, 1.9, 11) + .04 * noise(p, 5, 12) + .5 * round_ + fine
    a2 = S.box(p, (*(LH * 4.20 + FH * .85), .40), (.66, .50, .36), .13, 2.5, .04, -.08) + .05 * noise(p, 2.1, 13) + .024 * noise(p, 6, 14) + .3 * round_ + fine
    return np.minimum.reduce([d, a1, a2])


STONES = [(-1.16, -.98, 1.20, .27, .17, .085, .25), (.52, -.36, 1.38, .22, .18, .115, -.5), (-.62, -1.02, 1.16, .10, .12, .13, .7), (-.30, -.92, 1.20, .10, .07, .05, .1), (-1.70, .10, 1.10, .16, .12, .10, 1.2)]


def compact(p, t):
    """ทิ้งผิวที่จมใต้ทราย (หาดลาดลงทะเล 5.5 ซม. ต่อเมตร) และเศษหินที่โผล่ไม่ถึง 9 ซม."""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    up = p[:, 2] + .055 * p[:, 1]
    t = t[up[t].max(1) > -.06]
    n, lab = connected_components(coo_matrix((np.ones(len(t) * 3), (t.ravel(), t[:, [1, 2, 0]].ravel())), (len(p), len(p))), directed=False)
    top = np.full(n, -9.)
    np.maximum.at(top, lab, up)
    return p, t[top[lab[t[:, 0]]] > .09]


def outcrop(tris=17000, voxel=.050):
    """คืนผิว พิกัดลาย ชื่อลายต่อจุด และสีต่อจุด (หินดำ ปูน ทรายในร่อง)"""
    stones = lambda p: np.minimum.reduce([S.box(p, s[:3], s[3:6], .035, s[6], .12, .1) + .018 * noise(p, 6, 21) for s in STONES])
    f = lambda p: np.minimum(smin(.06, crag(p), cement(p)), stones(p))
    G, lo = dense(f, (-8.0, -7.2, -.75, 5.2, 5.4, 2.1), voxel)
    G[:, :, 0] = np.maximum(G[:, :, 0], .01)
    p, t, _, _ = S.marching_cubes(G, 0, spacing=(voxel,) * 3)
    p, t = compact(p.astype("f4") + lo, t)
    p, t = compact(*S.shrink(p, t, tris))
    ids, t = np.unique(t, return_inverse=True)
    p, t = p[ids], t.reshape(-1, 3)
    g = np.stack([f(p + V(*(.05 if k == i else 0 for k in range(3)))) - f(p - V(*(.05 if k == i else 0 for k in range(3)))) for i in range(3)], -1)
    n = g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)
    ao = np.mean([np.clip(f((p + n * h).astype("f4")) / h, 0, 1) for h in (.08, .2, .45)], 0)
    a, b, c = (p[t[:, i]] for i in range(3))
    N = np.cross(b - a, c - a)
    flip = (N * n[t].mean(1)).sum(-1) < 0
    t[flip], N[flip] = t[flip][:, ::-1], -N[flip]
    N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
    m = p[t].mean(1)
    rock, cem, big = crag(m), cement(m), stones(m)
    A = ao[t].mean(1)
    cemented = (cem < rock - .01) & (big > .05)
    kind = np.where(cemented, 1, 0)
    ax = np.where(N[:, 2] > .62, 2, np.where(np.abs(N @ V(*LH, 0)) > np.abs(N @ V(*FH, 0)), 0, 1))
    n1, n2 = noise(m, .7, 32), noise(m, 2.7, 33)
    black = mix(mix(rgb(0x26282d), rgb(0x3d3f44), .45 + .5 * n1 + .35 * n2), rgb(0x4c443b), .50 * step(.25, .8, n1 * .6 - n2 * .5))
    black = mix(black, rgb(0x5c5e62), .40 * step(.55, 1, N[:, 2]) * step(.6, 1, A))
    black = black * (1 - .35 * step(.35, .0, m[:, 2]) * step(0, -1.5, m[:, :2] @ FH))[:, None]
    grey = np.tile(rgb(0x968d84), (len(m), 1))
    col = np.where(kind[:, None] == 1, grey * (.86 + .16 * A)[:, None], black * (.52 + .52 * A)[:, None])
    # แยกจุดตามชนิดผิวและระนาบลาย
    key = kind * 3 + ax
    corner = np.stack([t.ravel(), np.repeat(key, 3)], 1)
    U, inv = np.unique(corner, axis=0, return_inverse=True)
    P = p[U[:, 0]]
    l, q, x = P[:, :2] @ LH, P[:, :2] @ FH, U[:, 1] % 3
    uv = np.stack([np.where(x == 0, q, l), np.where(x == 2, q, P[:, 2])], -1) / 1.7 + 8
    C_ = np.zeros((len(U), 3))
    cnt = np.zeros(len(U))
    np.add.at(C_, inv.ravel(), np.repeat(col, 3, 0))
    np.add.at(cnt, inv.ravel(), 1)
    # ผิวบนสุดเป็นตาราง 25 ซม. ให้เดินขึ้นแผ่นหินเตี้ยได้ และแนวกั้นรอบส่วนที่สูงชัน
    x0, y0, st = -8.0, -7.2, .25
    nx, ny = int(13.2 / st), int(12.6 / st)
    gx, gy = np.meshgrid(x0 + (np.arange(nx) + .5) * st, y0 + (np.arange(ny) + .5) * st)
    q = np.stack([gx.ravel(), gy.ravel(), np.full(nx * ny, 2.0)], -1).astype("f4")
    for _ in range(60):
        q[:, 2] -= np.clip(f(q) * .8, -.05, .3)
        q[:, 2] = np.maximum(q[:, 2], -.6)
    top = q[:, 2].reshape(ny, nx)
    return dict(p=P, n=n[U[:, 0]], t=inv.reshape(-1, 3), uv=uv, lay=(U[:, 1] // 3).astype("u1"), c=np.clip(C_ / cnt[:, None], 0, 255), top=top.astype("f4"), at=V(x0, y0, st, nx, ny))


if __name__ == "__main__":
    import sys
    from PIL import Image
    import config as C
    keep = C.BUILD / "sculpt"
    keep.mkdir(exist_ok=True, parents=True)
    if "rock" in sys.argv:
        d = outcrop()
        np.savez(keep / "crag.npz", **d)
        print("โขดหิน จุด", len(d["p"]), "สามเหลี่ยม", len(d["t"]), "ชนิด", np.bincount(d["lay"]), "กรอบ", d["p"].min(0).round(2), d["p"].max(0).round(2))
        from skimage.measure import approximate_polygon, find_contours
        x0, y0, st = d["at"][:3]
        for c in find_contours(np.pad(d["top"], 1, constant_values=-1), .78):
            c = approximate_polygon(c, .55)
            if len(c) > 4:
                print("แนวกั้น", [[round(float(x0 + (b - .5) * st), 2), round(float(y0 + (a - .5) * st), 2)] for a, b in c[:-1]])
        sys.exit()
    d = mermaid()
    np.savez(keep / "maid.npz", **{k: d[k] for k in ("p", "n", "t", "uv", "part")}, im=np.stack(d["im"]).astype("f4"))
    print("นางเงือก จุด", len(d["p"]), "สามเหลี่ยม", len(d["t"]), "แผ่นลาย", len(d["im"]))
