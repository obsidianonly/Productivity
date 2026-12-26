"""ลิงแสม (ลิงเจ้าถิ่นเขาตังกวน) และลิงกังหัวโจก: ปั้นผิวด้วยสมการระยะผิว (SDF) วาดขนทีละเส้น และติดแผงขนตามขอบตัว

หน่วยเมตร โดยขยายให้ยืนเหยียดตัวสูง 1.72 เท่าโครงคน (ย่อเป็นขนาดจริงตอนวางในเกม)
แกนเดียวกับ rig.py: X = ซ้ายของตัว, Y = ขึ้น, Z = ข้างหน้า
"""
import numpy as np
from scipy import ndimage as nd
from PIL import Image, ImageDraw
from mesh import Part, merge, reduce_index, unit
import rig as R
from rig import I, NB, S, NS, PARENT
from toon import rx, ry, rz, deg, A, norm, clamp, step, ell, cone, smin, smax, skin, grad, hold, chain, arm_w, leg_w, curve, rod, Chart, dome, arm_uv, leg_uv
from ink import raster

TAIL = R.SPRING[:8]; JAW = 'tail3'                              # ช่องกระดูกสปริงที่ว่าง: หาง 8 ท่อน และขากรรไกรล่าง
flip = A([-1, 1, 1.])


class Frame:
    """โครงกระดูก: o = ระยะข้อในท่าศูนย์ (ยืนตรง แขนห้อย) แล้วกางเป็นท่าต้นแบบกึ่งกลางของท่าที่ใช้จริง (แขนยื่น เข่างอ) ผิวจึงยืดน้อย"""
    def __init__(s, c):
        o = np.zeros((NB, 3)); L = np.tile(np.eye(3), (NB, 1, 1)); th, sh = c['leg']; ua, fa = c['arm']; sole = c['sole']; hip = A(c['hip'], float); st = -hip[1] + th + sh + sole; o[0] = (0, st, 0)
        for n, v in zip(('spine1', 'spine2', 'chest', 'neck', 'head'), c['spine']): o[I[n]] = v
        for q, g in (('L', 1), ('R', -1)):
            m = A([g, 1, 1.])
            for n, v in (('cla', c['cla']), ('arm', c['sho']), ('fore', (0, -ua, 0)), ('hand', (0, -fa, 0)), ('thigh', hip), ('shin', (0, -th, 0)), ('foot', (0, -sh, 0)), ('toe', c['toe'])): o[I[n + q]] = A(v, float) * m
            L[I['arm' + q]] = rz(g * deg(24)) @ rx(-deg(50)); L[I['fore' + q]] = rx(-deg(26)); L[I['thigh' + q]] = rz(g * deg(12)) @ rx(-deg(55)); L[I['shin' + q]] = rx(deg(62)); L[I['foot' + q]] = rx(-deg(7))
        J, B = np.zeros((NB, 3)), L.copy(); J[0] = o[0]
        for i in range(1, NB): p = PARENT[i]; J[i] = J[p] + B[p] @ o[i]; B[i] = B[p] @ L[i]
        s.o, s.J, s.B = o, J, B; s.leg = th + sh; s.sole = sole; s.ball = sole + c['toe'][1]; s.stand = st; s.height = c['top']
        s.tip = dict(head=A([0, c['top'] - J[5][1], 0]), handL=A([0, -.10, 0]), handR=A([0, -.10, 0]), toeL=A([0, -.012, .08]), toeR=A([0, -.012, .08]), t1L=A([-.010, -.022, .024]), t2L=A([-.012, -.024, .016]), t1R=A([.010, -.022, .024]), t2R=A([.012, -.024, .016])); s.P = None

    def j(s, n): return s.J[I[n]]
    def b(s, n): return s.B[I[n]]
    def loc(s, n, p): return (p - s.J[I[n]]) @ s.B[I[n]]
    def out(s, n, p): return s.J[I[n]] + A(p, float) @ s.B[I[n]].T


class Bit:
    """ผิวหนึ่งชิ้น: จุด V สามเหลี่ยม F ทิศ N น้ำหนักกระดูก W และชื่อช่องลายของสามเหลี่ยมแต่ละแผ่น"""
    def __init__(s, name, V, F, N, W, chart, kind=1, slot=1, M=None, keep=(1, 1, 1)): s.name, s.V, s.F, s.N, s.W, s.chart, s.kind, s.slot, s.M, s.keep = name, V, F, N, W, chart, kind, slot, M, keep


KINDS = dict(
    # ลิงแสมตัวผู้: หางยาวกว่าลำตัว หงอนชี้ แก้มฟู ขนน้ำตาลเทาอมทอง ท้องขาวนวล
    apeM=dict(leg=(.335, .320), arm=(.290, .305), sole=.075, hip=(.083, -.045, 0), spine=[(0, .11, -.004), (0, .17, 0), (0, .18, 0), (0, .172, .004), (0, .068, .028)], cla=(.035, .135, .045), sho=(.098, -.010, -.010), toe=(0, -.048, .15), top=1.72, bulk=1., head=1.12, tail=1.26, tail_r=(.030, .011), crest=1., ruff=1., muzzle=.150, sheet=25,
              back=(122, 104, 82), mantle=(122, 109, 90), belly=(172, 164, 150), limb=(114, 103, 88), fore=(110, 103, 92), crown=(110, 91, 68), cheek=(140, 132, 118), hand=(74, 64, 58), face=(146, 116, 100), snout=(120, 94, 85), lid=(178, 148, 130), tailc=(100, 89, 74), tip=(164, 144, 112)),
    # ลิงกังหัวโจก: ตัวหนา หางสั้นงอนแบบหางหมู กระหม่อมสีน้ำตาลเข้มแบน ปากยื่นยาว
    apeB=dict(leg=(.325, .310), arm=(.300, .305), sole=.075, hip=(.092, -.045, 0), spine=[(0, .11, -.004), (0, .17, 0), (0, .19, 0), (0, .176, .006), (0, .066, .034)], cla=(.040, .140, .045), sho=(.112, -.010, -.010), toe=(0, -.048, .15), top=1.72, bulk=1.17, head=1.14, tail=.40, tail_r=(.022, .009), crest=0., ruff=1.2, muzzle=.172, sheet=26,
              back=(112, 94, 68), mantle=(126, 107, 78), belly=(176, 161, 136), limb=(118, 101, 76), fore=(112, 98, 78), crown=(56, 43, 34), cheek=(142, 125, 99), hand=(70, 58, 51), face=(152, 113, 96), snout=(124, 91, 81), lid=(178, 144, 124), tailc=(80, 65, 50), tip=(172, 142, 96)),
)


class Ape:
    def __init__(s, name):
        s.name = name; s.c = c = KINDS[name]; s.b = Frame(c); s.H = s.b.j('head'); s.bits = []; s.tail_line(); s.shape()

    # ------------------------------------------------------------ รูปทรง
    def trunk(s, P):
        b = s.c['bulk']; y0 = s.b.j('hips')[1]; sh = s.b.j('armL')[1]; e = lambda c, r: ell(P, c, r)
        d = e((0, y0 + .005, -.018), (.118 * b, .125, .118 * b)); d = smin(d, e((0, y0 + .165, .020), (.128 * b, .19, .138 * b)), .08); d = smin(d, e((0, sh - .19, .008), (.142 * b, .21, .152 * b)), .09); d = smin(d, e((0, sh - .05, -.026), (.115 * b, .13, .105 * b)), .07)
        for g in (1, -1): d = smin(d, e((g * .088 * b, sh - .025, .020), (.074 * b, .078, .078 * b)), .05); d = smin(d, e((g * .062, y0 - .055, -.075), (.060, .055, .050)), .03)
        n = s.H; return smin(d, cone(P, (0, sh - .02, -.005), n + A([0, .02, -.012]), .098 * (1 + (b - 1) * 1.4), .083 * (1 + (b - 1) * .9)), .06)

    def arm(s, P, q):
        b = s.b; k = .5 + .5 * s.c['bulk']; a, e, w = b.j('arm' + q), b.j('fore' + q), b.j('hand' + q); d = cone(P, a, e, .062 * k, .049 * k); d = smin(d, ell(P, b.out('arm' + q, (0, -.05, -.005)), (.062 * k, .085, .066 * k), b.b('arm' + q)), .04); f = cone(P, e, w, .050 * k, .0285); f = smin(f, ell(P, b.out('fore' + q, (0, -.085, -.004)), (.050 * k, .11, .051 * k), b.b('fore' + q)), .03); return smin(d, f, .03)

    def leg(s, P, q):
        b = s.b; g = 1 if q == 'L' else -1; k = .5 + .5 * s.c['bulk']; a, e, w = b.j('thigh' + q), b.j('shin' + q), b.j('foot' + q); d = cone(P, b.out('thigh' + q, (0, -.01, -.006)), e, .086 * k, .053 * k); d = smin(d, ell(P, b.out('thigh' + q, (g * .006, -.115, -.014)), (.070 * k, .155, .092 * k), b.b('thigh' + q)), .05); f = cone(P, e, w, .052 * k, .031); f = smin(f, ell(P, b.out('shin' + q, (0, -.10, -.020)), (.046 * k, .11, .050 * k), b.b('shin' + q)), .03); return smin(d, f, .03)

    def body(s, P):
        d = s.trunk(P)
        for q in 'LR': d = smin(d, s.arm(P, q), .045); d = smin(d, s.leg(P, q), .055)
        return d

    EYE = A([.0315, .0855, .0950]); ER = .0180; HINGE = A([0, .040, .020])
    def q(s, P):
        """พิกัดเทียบข้อหัว ก่อนขยายขนาดหัว"""
        return (P - s.H) / s.c['head']
    def at_head(s, v): return s.H + A(v, float) * s.c['head']

    def skull(s, P):
        """หัวรวมขน ไม่มีเบ้าตาและช่องปาก (พิกัด q)"""
        c = s.c; z = c['muzzle']; x = np.abs(P[:, 0]); Q = np.c_[x, P[:, 1:]]; e = lambda o, r, M=None: ell(Q, o, r, M); w = 1 + (z - .15) * 6
        d = e((0, .114, -.006), (.094, .092 if c['crest'] else .086, .114)); d = smin(d, cone(Q, (0, .1125, .1015), (.044, .1080, .0920), .0205, .0195), .020)                                 # กะโหลก สันคิ้ว
        d = smin(d, e((.050, .052, .064), (.034, .036, .038)), .03); d = smin(d, cone(Q, (0, .040, .068), (0, .016, z - .022), .056, .0375 * w), .030)                                       # โหนกแก้ม ปากยื่น
        d = smin(d, cone(Q, (0, .092, .1050), (0, .047, z - .002), .0130, .0135), .020); d = smin(d, e((0, .0415, z + .0060), (.0160, .0105, .0120)), .012)                                   # สันจมูก ปลายจมูก
        d = smin(d, e((0, .0130, z - .0050), (.0360 * w, .0215, .0300)), .014)                                                                                                             # ริมฝีปากบน
        r = c['ruff']; d = smin(d, e((.074, .034, .008), (.030 * r, .070 * r, .052), ry(deg(18))), .035); d = smin(d, e((0, -.045, .010), (.072, .058, .066)), .05)                           # แก้มฟู คอหอย
        if c['crest']: d = smin(d, cone(Q, (0, .186, .000), (0, .209, -.038), .032, .012), .035)
        return d

    def ears(s, P):
        x = np.abs(P[:, 0]); Q = np.c_[x, P[:, 1:]]; M = ry(deg(-24)) @ rz(deg(-12)); o = A([.099, .092, -.012]); d = ell(Q, o, (.0095, .034, .027), M); d = smin(d, cone(Q, o + A([.004, .017, -.008]), o + A([.009, .037, -.015]), .012, .005), .014); return smax(d, -ell(Q, o + A([.0095, .000, .006]), (.0075, .0235, .0175), M), .006)

    def head_f(s, P):
        """หัวส่วนบนครบเบ้าตา รูจมูก และช่องปาก"""
        k = s.c['head']; Q = s.q(P); x = np.abs(Q[:, 0]); q = np.c_[x, Q[:, 1:]]; d = smin(s.skull(Q), s.ears(Q), .008); z = s.c['muzzle']; E = s.EYE; d = smax(d, -ell(q, E + A([.0005, -.0010, .018]), (.0160, .0082, .030)), .006)
        d = smax(d, -cone(q, (.0068, .0385, z + .0195), (.0118, .0320, z + .0120), .0030, .0023), .004); d = smax(d, -ell(q, (0, -.0055, z - .050), (.046, .0070, .088)), .007)              # รูจมูกรูปตัววี และร่องปาก
        b = s.c['bulk'] - 1; d = smin(d, cone(Q, (0, .02, -.012), (0, -.13, -.030), .078 * (1 + b * .9), .088 * (1 + b * 1.3)), .05); return smax(d, -.100 - Q[:, 1], .004) * k

    def jaw_f(s, P):
        Q = s.q(P); x = np.abs(Q[:, 0]); q = np.c_[x, Q[:, 1:]]; z = s.c['muzzle']; w = 1 + (z - .15) * 6; d = cone(q, (.042, .000, .045), (.015, -.0215, z - .034), .0255, .0205); d = smin(d, ell(q, (0, -.0215, z - .0270), (.0290 * w, .0215, .0300)), .02); d = smin(d, ell(q, (0, -.031, .070), (.048, .022, .055)), .03); return smax(d, Q[:, 1] - (-.0035 + .10 * clamp(.085 - Q[:, 2], 0, .1)), .006) * s.c['head']

    def hand_f(s, e):
        """มือซ้ายในกรอบมือ: ฝ่ามือหันเข้าหาตัว (-x) นิ้วชี้ลง (-y) นิ้วโป้งข้างหน้า (+z)"""
        d = ell(e, (.002, -.050, 0), (.0215, .060, .040)); d = smin(d, cone(e, (0, .012, 0), (0, -.035, 0), .0270, .0260), .02)
        for z, l, y in ((.0300, .088, -.092), (.0100, .102, -.097), (-.0100, .096, -.095), (-.0285, .076, -.088)): d = smin(d, smin(cone(e, (0, y + .012, z), (-.002, y - l * .45, z * 1.06), .0128, .0112), cone(e, (-.002, y - l * .45, z * 1.06), (-.010, y - l, z * 1.02), .0112, .0084), .004), .007)
        t = A([-.004, -.030, .034]); u = t + s.b.tip['t1L'] * 1.15; return smin(d, smin(cone(e, t, u, .0150, .0125), cone(e, u, u + s.b.tip['t2L'] * 1.1, .0125, .0090), .004), .010)

    def foot_f(s, e):
        """เท้าซ้าย: ส้นถึงโคนนิ้วแบน นิ้วโป้งแยกออกเหมือนนิ้วมือ"""
        d = smin(ell(e, (0, -.042, -.030), (.030, .032, .044)), cone(e, (0, .010, 0), (0, -.030, .010), .0300, .0300), .03); m = ell(e, (.004, -.048, .070), (.036, .0235, .098)); d = smin(d, m, .025)
        for x, l in ((-.0170, .082), (.0010, .094), (.0190, .088), (.0355, .070)): d = smin(d, smin(cone(e, (x * .9, -.050, .140), (x, -.049, .150 + l * .45), .0132, .0118), cone(e, (x, -.049, .150 + l * .45), (x, -.060, .150 + l), .0118, .0088), .004), .008)
        d = smin(d, smin(cone(e, (-.018, -.050, .040), (-.050, -.050, .085), .0165, .0140), cone(e, (-.050, -.050, .085), (-.066, -.060, .118), .0140, .0100), .004), .012); return smax(d, -(e[:, 1] + .0735), .006)

    def tail_line(s):
        """แนวหางในท่าต้นแบบ (ยืนตรง): โผล่จากก้นไปข้างหลังแล้วโค้งลง; พอก้มตัวเดินสี่ขาหางจะชูขึ้นเอง"""
        L = s.c['tail']; o = s.b.J[0] + A([0, -.005, -.112 * s.c['bulk']]); n = 60
        if L > .8: a = np.interp(np.linspace(0, 1, n), [0, .18, .5, 1], deg(A([62, 58, 24, 8.])))                       # มุมจากแนวดิ่ง: 90 = ชี้หลัง
        else: a = np.interp(np.linspace(0, 1, n), [0, .4, 1], deg(A([95, 128, 60.])))                                      # หางหมูงอนขึ้นแล้วตกปลาย
        d = np.stack([0 * a, -np.cos(a), -np.sin(a)], 1) * L / (n - 1); P = o + np.r_[np.zeros((1, 3)), np.cumsum(d[:-1], 0)]; s.tail_P = P; i = np.linspace(0, n - 1, 9).round().astype(int); s.tail_j, s.tail_e = P[i[:8]], P[-1]; s.tail_s = np.linspace(0, L, 9)[:8]

    # ------------------------------------------------------------ สร้างผิวและน้ำหนักกระดูก
    def shape(s):
        b = s.b; c = s.c; k = c['bulk']; add = lambda *a, **q: s.bits.append(Bit(*a, **q)); hx = b.j('handL')[0] + .09; J = b.J
        V, F, N = skin(s.body, (-hx, J[:, 1].min() - .10, -.24), (hx, s.H[1] + .12, max(J[:, 2]) + .11), .0085); keep = V[F].mean(1)                                                       # ตัด: ปลายแขนขาเลยข้อมือข้อเท้า และคอที่จมในหัว
        cut = np.zeros(len(F), bool)
        for q in 'LR': cut |= b.loc('hand' + q, keep)[:, 1] < -.006; cut |= (b.loc('foot' + q, keep)[:, 1] < -.004) & (norm(keep - b.j('foot' + q)) < .09)
        cut |= keep[:, 1] > s.H[1] + .000; F = F[~cut]; V, F, N = s.pack(V, F, N); W = s.body_w(V, F); m = {}; w = lambda pre: W[:, [i for i, n in enumerate(R.SKIN) if n[:-1] in pre]].sum(1)
        ar, lg = w(('shoulder', 'armTw', 'arm', 'elbow', 'fore', 'foreTw', 'hand'))[F].mean(1) > .5, w(('hip', 'thighTw', 'thigh', 'knee', 'shin', 'foot'))[F].mean(1) > .5; lt = np.c_[np.abs(V[:, 0]), V[:, 1:]]; lg &= leg_uv(b, lt)[F][..., 1].min(1) > -.020; ar &= arm_uv(b, lt)[F][..., 1].min(1) > -.060; add('body', V, F, N, W, np.where(ar, 'arm', np.where(lg, 'leg', 'trunk')), keep=(4300, 1350, 330))
        # หัว
        k = c['head']; z = c['muzzle']; at = s.at_head; V, F, N = skin(s.head_f, at((-.145, -.112, -.150)), at((.145, .250, .235)), .0046); Q = s.q(V); F = F[~(Q[F].mean(1)[:, 1] < -.095)]; V, F, N = s.pack(V, F, N); Q = s.q(V); C = Q[F].mean(1); n = N[F].mean(1)
        ear = s.ears(C) < s.skull(C) - .001; front = unit((C - A([0, .06, .03])) / A([.12, .14, .17]))[:, 2] > -.36; add('head', V, F, N, chain(Q[:, 1], ('neck', 'head'), (-.035,), (.055,)), np.where(ear, np.where(n[:, 0] * np.sign(C[:, 0]) + n[:, 2] * .8 > 0, 'earF', 'earB'), np.where(front, 'headF', 'headB')), M=s.morph(Q, N) * k, keep=(3800, 1400, 330))
        V, F, N = skin(s.jaw_f, at((-.09, -.075, -.03)), at((.09, .045, z + .05)), .0046); add('jaw', V, F, N, hold(len(V), (JAW, 1)), np.full(len(F), 'jaw'), keep=(560, 200, 50))
        V, F, N = skin(lambda P: ell(s.q(P), (0, -.004, z - .078), (.032, .022, .062)) * k, at((-.05, -.05, z - .16)), at((.05, .04, z)), .008); add('maw', V, F, N, hold(len(V), ('head', .6), (JAW, .4)), np.full(len(F), 'maw'), kind=5, slot=255, keep=(120, 60, 0))
        for g in (1, -1):
            V, F, N = s.ball(at(s.EYE * A([g, 1, 1])), s.ER * k, A([g * .10, .02, 1.])); add('eye', V, F, N, hold(len(V), ('head', 1)), np.full(len(F), 'eye'), kind=7, slot=255, keep=(150, 60, 14))
            for up, x, yy, zz, l, r in ((1, .0195, .0030, z - .0230, .0250, .0052), (0, .0165, -.0110, z - .0290, .0205, .0046)):                                                            # เขี้ยวบน/ล่าง
                p = A([g * x, yy, zz]); t = p + A([g * .001, -l if up else l, .002 if up else -.001]); P = at(np.linspace(p, t, 5)); V, F, N, _ = rod(P, A([r, r * .95, r * .72, r * .42, r * .08]) * k, 6, up=(1, 0, 0)); add('fang', V, F, N, hold(len(V), ('head' if up else JAW, 1)), np.full(len(F), 'tooth'), kind=5, slot=255, keep=(48, 24, 0))
        for up, yy, zz in ((1, .0005, z - .0050), (0, -.0085, z - .0130)):                                                                                                                 # ฟันหน้า
            a = np.linspace(-1, 1, 9); P = at(np.stack([a * (.0140 if up else .0120), 0 * a + yy, zz - .010 * a * a], 1)); V, F, N, _ = rod(P, .0048 * k, 6, up=(0, 1, 0)); add('fang', V, F, N, hold(len(V), ('head' if up else JAW, 1)), np.full(len(F), 'tooth'), kind=5, slot=255, keep=(96, 32, 0))
        a = np.linspace(0, 1, 7); V, F, N, _ = rod(at(np.stack([0 * a, -.014 + .008 * np.sin(a * 2.6), z - .10 + .070 * a], 1)), A([.016, .019, .020, .0195, .018, .015, .008]) * k, 8, up=(0, 1, 0)); y0 = at((0, -.014, 0))[1]; V[:, 1] = y0 + (V[:, 1] - y0) * .7; add('tongue', V, F, N, hold(len(V), (JAW, 1)), np.full(len(F), 'tongue'), kind=5, slot=255, keep=(90, 0, 0))
        # มือ เท้า
        for q, g in (('L', 1), ('R', -1)):
            G = A([g, 1, 1.]); jh, bh = b.j('hand' + q), b.b('hand' + q); V, F, N = s.hand0(); W = np.zeros((len(V), NS)); y = V[:, 1]; th = step(.0145, .022, s.hand_side(V)); W0 = chain(-y, ('foreTwL', 'handL', 'f1L', 'f2L', 'f3L'), (-.006, .098, .140, .170), (.014, .012, .008, .007)); T = chain((V - A([-.004, -.030, .034])) @ unit(s.b.tip['t1L']), ('handL', 't1L', 't2L'), (.004, .038), (.008, .006)); W0 = W0 * (1 - th)[:, None] + T * th[:, None]; W = W0 if g > 0 else s.swap(W0)
            nm = 'pad'; pal = (N[F].mean(1)[:, 0] < -.12); add('hand', s.H * 0 + jh + (V * G) @ bh.T, F if g > 0 else F[:, ::-1], (N * G) @ bh.T, W, np.where(pal, 'palm', 'handB'), kind=0, slot=0, keep=(620, 210, 44)); s.bits[-1].K = V
            jf, bf = b.j('foot' + q), b.b('foot' + q); V, F, N = s.foot0(); t = step(.135, .165, V[:, 2]) * step(-.040, -.025, V[:, 0]); W0 = hold(len(V), ('footL', 1 - t), ('toeL', t)); up = step(.004, .022, V[:, 1])[:, None]; W0 = W0 * (1 - up) + hold(len(V), ('shinL', 1)) * up; bot = N[F].mean(1)[:, 1] < -.35; add('foot', jf + (V * G) @ bf.T, F if g > 0 else F[:, ::-1], (N * G) @ bf.T, W0 if g > 0 else s.swap(W0), np.where(bot, 'sole', 'footT'), kind=0, slot=0, keep=(480, 170, 40)); s.bits[-1].K = V
        # หาง
        L = c['tail']; P = s.tail_P; n = 26 if L > .8 else 14; a = np.linspace(0, 1, n); P = np.stack([np.interp(a, np.linspace(0, 1, len(P)), P[:, i]) for i in range(3)], 1); r0, r1 = c['tail_r']; V, F, N, U = rod(P, r0 + (r1 - r0) * a ** .8, 9, up=(1, 0, 0), cap=3); d = np.minimum(U[:, 0] * (L + r1), L); m = L / 8; add('tail', V, F, N, s.tail_w(d), np.full(len(F), 'tail'), keep=(420, 170, 60)); s.bits[-1].K = np.c_[U[:, 1] * 2 * np.pi - np.pi, d]

    def tail_w(s, d):
        t = s.tail_s; W = np.zeros((len(d), NS)); h = t[1] - t[0]
        for i, n in enumerate(TAIL):
            up = step(t[i] - h * .28, t[i] + h * .28, d) if i else np.ones(len(d)); dn = 1 - step(t[i + 1] - h * .28, t[i + 1] + h * .28, d) if i < 7 else 1.; W[:, S[n]] = up * dn
        k = (1 - step(-.01, .05, d))[:, None]; W = W * (1 - k * .8); W[:, 0] += k[:, 0] * .8; return W / W.sum(1, keepdims=True)

    @staticmethod
    def pack(V, F, N): u, i = np.unique(F, return_inverse=True); return V[u], i.reshape(-1, 3), N[u]
    @staticmethod
    def swap(W):
        """น้ำหนักซ้าย -> ขวา"""
        j = [S[n[:-1] + ('R' if n[-1] == 'L' else 'L')] if n not in ('hips',) and n[-1] in 'LR' and n[:-1] + ('R' if n[-1] == 'L' else 'L') in S else i for i, n in enumerate(R.SKIN)]; return W[:, j]
    def hand0(s):
        if not hasattr(s, '_h'): s._h = skin(s.hand_f, (-.060, -.225, -.060), (.045, .055, .105), .0042)
        return s._h
    def foot0(s):
        if not hasattr(s, '_f'): s._f = skin(s.foot_f, (-.095, -.095, -.095), (.070, .055, .270), .0046)
        return s._f
    def hand_side(s, V): t = A([-.004, -.030, .034]); u = unit(s.b.tip['t1L']); return (V - t) @ u * .55 + (V[:, 2] - .034) * .9 - np.maximum(0, -V[:, 1] - .085) * 2
    @staticmethod
    def ball(o, r, ax, n=14, m=9):
        """ลูกตา: ครึ่งหน้าของทรงกลม ม่านตาอยู่กลางช่องลาย"""
        z = unit(A(ax, float)); x = unit(np.cross([0, 1., 0], z)); y = np.cross(z, x); a = np.linspace(0, 2 * np.pi, n + 1); t = np.linspace(0, deg(112), m); G = np.stack([np.sin(t)[:, None] * np.cos(a), np.sin(t)[:, None] * np.sin(a), np.cos(t)[:, None] * np.ones(n + 1)], -1); D = G @ np.stack([x, y, z]); V = (o + r * D).reshape(-1, 3); q = np.arange(m * (n + 1)).reshape(m, n + 1); F = np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4); F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return V, F, D.reshape(-1, 3)

    def body_w(s, V, F):
        """ลำตัวไล่ตามกระดูกสันหลัง แขนขาไล่ตามแนวกระดูก ผสมกันตามระยะผิวสองส่วน แล้วเกลี่ยให้นุ่ม"""
        b = s.b; W = chain(V[:, 1], ('hips', 'spine1', 'spine2', 'chest', 'neck', 'head'), [b.j(n)[1] for n in ('spine1', 'spine2', 'chest', 'neck', 'head')], (.055, .065, .065, .055, .04)); dt = s.trunk(V)
        D = np.stack([dt, *(s.leg(V, q) for q in 'LR'), *(s.arm(V, q) for q in 'LR')]); T = np.stack([step(-.032, .036, np.delete(D, i, 0).min(0) - D[i]) for i in range(5)]) + 1e-6; T /= T.sum(0); W = W * T[0][:, None] + sum(f(b, q, V) * T[i][:, None] for i, (f, q) in enumerate(((leg_w, 'L'), (leg_w, 'R'), (arm_w, 'L'), (arm_w, 'R')), 1))
        E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); d = np.bincount(E[:, 0], minlength=len(V))[:, None]
        for _ in range(10): Q = np.zeros_like(W); np.add.at(Q, E[:, 0], W[E[:, 1]]); W = W * .4 + Q / np.maximum(d, 1) * .6
        return W / W.sum(1, keepdims=True)

    def morph(s, Q, N):
        """สีหน้า: ขู่ (เลิกคิ้ว ถกริมฝีปาก) เจ็บ (หรี่ตา) หลับตา ทำปากจู๋"""
        M = np.zeros((len(Q), 4, 3)); x = np.abs(Q[:, 0]); E = s.EYE; u, v = (x - E[0]) / .0160, (Q[:, 1] - E[1]) / .0082; r = np.hypot(u * .8, v); fr = step(.085, .105, Q[:, 2]); z = s.c['muzzle']
        up = fr * step(1.9, .85, r) * step(-.15, .25, v); lo = fr * step(1.7, .85, r) * step(.15, -.25, v); w = clamp(1 - np.abs(u) * .55, .25, 1); M[:, 2, 1] = -up * .0125 * w + lo * .0040 * w; M[:, 2, 2] = up * .0050 * w; M[:, 1, 1] = -up * .0058 * w + lo * .0035 * w; brow = np.exp(-((Q[:, 1] - .112) / .016) ** 2) * fr; M[:, 1, 1] -= brow * .006; M[:, 0, 1] = brow * .0085
        lip = np.exp(-((Q[:, 1] - .006) / .011) ** 2) * step(z - .075, z - .02, Q[:, 2]) * (N[:, 1] < .75); M[:, 0, 1] += lip * .0085; M[:, 0, 2] -= lip * .002; M[:, 3, 2] = np.exp(-((Q[:, 1] - .010) / .016) ** 2) * step(z - .03, z + .01, Q[:, 2]) * .008; return M

    # ------------------------------------------------------------ คลี่ลาย
    def charts(s):
        b = s.b; H = s.H; lt = lambda V: np.c_[np.abs(V[:, 0]), V[:, 1:]]; ua, fa = s.c['arm']; th, sh = s.c['leg']; y0, y1 = b.j('hips')[1] - .16, s.H[1] + .02; hd = lambda ax: (lambda V, f=dome((0, .060, .030), (.12, .14, .17), ax, (0, 1, 0)): f(s.q(V))); K = 2 * np.pi
        return dict(headF=Chart(0, (4, 4, 484, 484), hd((0, 0, 1)), (-1.34, -1.34), (1.34, 1.34)), headB=Chart(0, (490, 4, 690, 204), hd((0, 0, -1)), (-.90, -.90), (.90, .90)),
                    earF=Chart(0, (696, 4, 776, 104), lambda V: s.q(V)[:, [2, 1]] * A([-1, 1]), (-.045, .040), (.050, .145)), earB=Chart(0, (782, 4, 862, 104), lambda V: s.q(V)[:, [2, 1]], (-.050, .040), (.045, .145)),
                    jaw=Chart(0, (490, 210, 650, 370), lambda V, f=dome((0, -.010, .070), (.055, .045, .080), (0, -.42, .90), (0, .9, .42)): f(s.q(V)), (-1.45, -1.45), (1.45, 1.45)),
                    trunk=Chart(0, (4, 490, 424, 900), lambda V: np.stack([np.arctan2(V[:, 0], V[:, 2]), V[:, 1]], 1), (-np.pi - .15, y0), (np.pi + .15, y1), turn=K),
                    arm=Chart(0, (430, 490, 670, 790), lambda V: arm_uv(b, lt(V)) * A([1, -1.]), (-np.pi - .15, -(ua + fa + .02)), (np.pi + .15, .09), turn=K), leg=Chart(0, (676, 490, 936, 790), lambda V: leg_uv(b, lt(V)) * A([1, -1.]), (-np.pi - .15, -(th + sh + .02)), (np.pi + .15, .10), turn=K),
                    palm=Chart(0, (656, 210, 796, 370), lambda e: e[:, [2, 1]] * A([1, 1]), (-.052, -.212), (.076, .044), True), handB=Chart(0, (802, 210, 942, 370), lambda e: e[:, [2, 1]] * A([-1, 1]), (-.076, -.212), (.052, .044), True),
                    sole=Chart(0, (868, 4, 1018, 204), lambda e: e[:, [0, 2]] * A([-1, 1]), (-.055, -.085), (.082, .258), True), footT=Chart(0, (490, 376, 660, 484), lambda e: np.stack([e[:, 2], e[:, 0] + e[:, 1] * .9], 1), (-.085, -.125), (.258, .085), True),
                    tail=Chart(0, (942, 490, 1018, 900), lambda K: K[:, :2] * A([1, -1.]), (-np.pi, -s.c['tail'] * 1.02), (np.pi, .0), True, turn=K), eye=Chart(0, (948, 210, 1018, 280), None, (0, 0), (1, 1)))

    FLAT = dict(maw=(960, 300), tooth=(985, 300), tongue=(1008, 300))

    # ------------------------------------------------------------ สีขน ทิศขน
    def coat(s, k, P, N, K):
        """ที่จุด P (ทิศผิว N, พิกัดช่วย K) ของช่องลาย k -> สีขน, สีหนังใต้ขน, ความโล้น 0-1, ความยาวขน (เมตร), ทิศที่ขนลู่ไป"""
        c = {a: A(v, np.float32) for a, v in s.c.items() if isinstance(v, tuple) and len(v) == 3 and max(v) > 9}; n = len(P); mix = lambda a, b, t: a + (b - a) * np.clip(t, 0, 1)[:, None]; full = lambda v: np.tile(A(v, np.float32), (n, 1)); one = np.ones(n); b = s.b; bare = 0 * one; ln = .050 * one; skin_ = full((112, 92, 80))
        x, y, z = P.T; sg = np.sign(x) + (x == 0); nx, ny, nz = N.T; y0, sh = b.j('hips')[1], b.j('armL')[1]; fr = step(-.05, .62, nz) * step(.150, .062, np.abs(x)) * (.35 + .65 * step(y0 - .08, y0 + .14, y))
        torso = mix(full(c['back']), c['mantle'], step(y0 + .22, sh - .06, y)); torso = mix(torso, c['belly'], fr * (.40 + .50 * step(sh + .04, sh - .26, y))); torso = mix(torso, c['back'] * .78, step(-.55, -.95, nz) * step(.05, .0, np.abs(x)) * .5)
        if k == 'trunk': col = torso; flow = np.stack([.30 * x / .14, -one, -.12 * one], 1); ln = .060 - .022 * fr; bare = step(y0 - .035, y0 - .075, y) * step(-.055, -.10, z) * step(.070, .040, np.abs(x)) * .85; skin_ = full((150, 112, 102))
        elif k in ('arm', 'leg'):
            q = (arm_uv if k == 'arm' else leg_uv)(b, np.c_[np.abs(x), P[:, 1:]]); an, e = q.T; L = sum(s.c[k]); inn = step(-.20, -.95, np.sin(an)); col = mix(full(c['limb']), c['fore'], step(L * .45, L * .75, e)); col = mix(col, c['belly'] * .92, inn * step(L * .80, L * .40, e) * .75); col = mix(col, torso, step(.20, .05, e)); col = mix(col, c['hand'] * 1.15, step(L * .88, L * 1.0, e) * .7); d = -b.b('armL' if k == 'arm' else 'thighL')[:, 1], -b.b('foreL' if k == 'arm' else 'shinL')[:, 1]; t = step(L * .42, L * .58, e)[:, None]; flow = (d[0] * (1 - t) + d[1] * t) * np.stack([sg, one, one], 1); ln = .050 - .018 * step(L * .7, L, e)
        elif k == 'tail': an, e = K[:, 0], K[:, 1]; col = mix(full(c['tailc']), c['belly'] * .82, step(.3, -.9, np.cos(an)) * .55); col = mix(col, c['tailc'] * .72, step(.7, 1., e / s.c['tail'])); i = np.clip((e / s.c['tail'] * (len(s.tail_P) - 1)).astype(int), 0, len(s.tail_P) - 2); flow = s.tail_P[i + 1] - s.tail_P[i]; ln = .040 * one
        elif k in ('palm', 'sole'): col = full(c['hand']); skin_ = mix(full(c['hand'] * 1.18), A([138, 110, 100.]), .35 * one); flow = full((0, 0, 1)); bare = one
        elif k in ('handB', 'footT'):
            e = (-K[:, 1] - .085) if k == 'handB' else (K[:, 2] - .125); col = mix(full(c['fore'] * .92), c['hand'] * 1.1, step(-.075, .0, e)); bare = step(-.012, .012, e); skin_ = full(c['hand']); bn = 'handL' if k == 'handB' else 'footL'; flow = np.tile(-b.b(bn)[:, 1] if k == 'handB' else b.b(bn)[:, 2], (n, 1)) * np.stack([sg, one, one], 1); ln = .026 * one
        else:                                                                                                        # หัว หู ขากรรไกร
            Q = s.q(P); ax = np.abs(Q[:, 0]); qy, qz = Q[:, 1], Q[:, 2]; zt = s.c['muzzle']; ear = k in ('earF', 'earB'); face = np.hypot(ax / .0635, (qy - .040) / .0715); bare = step(1.12, .94, face) * step(.040, .070, qz); top = clamp(step(.100, .150, qy) + step(.35, .75, ny) * step(.10, .125, qy))
            col = mix(full(c['cheek']), c['crown'], top); col = mix(col, c['mantle'], step(.02, -.10, qz) * .85 * (1 - top * .5)); col = mix(col, c['belly'], step(.010, -.040, qy) * step(-.02, .04, qz) * .8); col = mix(col, c['crown'] * .62, np.exp(-((face - 1.13) / .10) ** 2) * step(.085, .110, qy) * .75)
            flow = np.stack([sg * (.55 + .4 * step(.10, .02, qy)), .10 + .75 * step(.10, .19, qy) * step(-.05, .05, qz) - .9 * step(.03, -.03, qy), -one], 1); flow = np.where((face < 1.0)[:, None], np.stack([sg * ax / .066 * 1.2, (qy - .040) / .07, -.35 * one], 1), flow); ln = (.018 + .030 * step(1.05, 1.7, face)) * one
            skin_ = mix(full(c['face']), c['snout'], step(.100, .135, qz) * step(.075, .045, qy)); u, v = (ax - s.EYE[0]) / .0160, (qy - s.EYE[1]) / .0082; r = np.hypot(u * .80, v); f = step(.080, .095, qz); skin_ = mix(skin_, c['lid'], f * step(2.2, 1.35, np.hypot(u * .66, (v - .95) * .72)) * .75); skin_ = mix(skin_, A([86, 60, 52.]), f * step(1.26, 1.02, r)); skin_ = mix(skin_, c['face'] * .66, f * np.exp(-((r - 1.75) / .20) ** 2) * step(.2, -.6, v) * .40)          # หนังตาสีอ่อน ขอบตาเข้ม ถุงใต้ตา
            lip = np.exp(-((qy + .0010) / .0042) ** 2) * step(.080, .105, qz); skin_ = mix(skin_, A([82, 56, 52.]), lip * .75); nose = np.exp(-((ax - .0092) / .0046) ** 2 - ((qy - .0350) / .0046) ** 2) * step(zt + .002, zt + .012, qz); skin_ = mix(skin_, A([40, 27, 25.]), nose); skin_ = mix(skin_, c['snout'] * .82, np.exp(-((ax - .001) / .0022) ** 2) * step(.027, .020, qy) * step(zt - .006, zt + .01, qz) * .6)
            skin_ = mix(skin_, c['snout'] * .78, np.exp(-((qy - .060 + ax * .45) / .0045) ** 2) * step(.012, .022, ax) * step(.047, .037, ax) * step(.085, .10, qz) * .5); bare = bare * (1 - .22 * np.exp(-((qy - .012) / .010) ** 2) * step(.008, .018, ax) * step(zt - .06, zt - .03, qz))
            if ear: bare = (.55 if k == 'earF' else .20) * one; skin_ = full(c['face'] * .84); col = full(c['cheek'] * .90); flow = np.stack([sg * .4, one, -.6 * one], 1); ln = .020 * one
            if k == 'jaw': w = step(zt - .080, zt - .050, qz); bare = np.maximum(step(-.050, -.034, qy) * w * .96, .62 * w); skin_ = mix(full(c['snout'] * 1.02), A([92, 62, 58.]), step(-.012, -.004, qy)); col = full(c['cheek'] * 1.02); flow = np.stack([sg * .35, -.45 * one, -one], 1); ln = .020 * one
        return np.clip(col, 0, 255), np.clip(skin_, 0, 255), np.clip(bare, 0, 1), ln, flow

    def paint(s, seed=3):
        """แผ่นลาย 1024: หนังและขนชั้นล่าง แล้วปัดขนทีละเส้นตามทิศจริงบนตัว ช่อง A = ความสูงของเส้นขน (แผงขน: ความทึบ)"""
        n = 1024; C = s.charts(); att = np.zeros((n, n, 9), np.float32); key = np.zeros((n, n), np.int16); names = [k for k in C if k != 'eye']; done = set()
        for x in s.bits:
            if x.name in ('hand', 'foot') and x.name in done: continue
            done.add(x.name)
            for i, k in enumerate(names):
                m = x.chart == k
                if k in ('arm', 'leg'): m &= x.V[x.F].mean(1)[:, 0] > 0
                if not m.any(): continue
                F = x.F[m]; c = C[k]; K = getattr(x, 'K', np.zeros((len(x.V), 3))); K = np.c_[K, np.zeros((len(K), 3 - K.shape[1]))]; a, ms = raster(c.px(K if c.K else x.V, F), F, np.c_[x.V, x.N, K], n, n); x0, y0, x1, y1 = c.box; bx = np.zeros_like(ms); bx[y0:y1, x0:x1] = True; ms &= bx & (key == 0); att[ms] = a[ms]; key[ms] = i + 1
        on = key > 0; d, ij = nd.distance_transform_edt(~on, return_indices=True); near = d < 9; att = att[ij[0], ij[1]]; key = np.where(near, key[ij[0], ij[1]], 0); P, N, K = att[..., :3], unit(att[..., 3:6].astype(float)), att[..., 6:]; rng = np.random.default_rng(seed)
        col, sk, bare, ln, flow = np.zeros((n, n, 3), np.float32), np.zeros((n, n, 3), np.float32), np.zeros((n, n), np.float32), np.zeros((n, n), np.float32), np.zeros((n, n, 2), np.float32); gx, gy = np.gradient(P, axis=1), np.gradient(P, axis=0)
        for i, k in enumerate(names):
            m = key == i + 1
            if not m.any(): continue
            a, b, r, l, f = s.coat(k, P[m].astype(float), N[m], K[m].astype(float)); f = unit(f - N[m] * (f * N[m]).sum(1, keepdims=True)); X, Y = gx[m], gy[m]; a11, a12, a22 = (X * X).sum(1), (X * Y).sum(1), (Y * Y).sum(1); b1, b2 = (X * f).sum(1), (Y * f).sum(1); dt = np.maximum(a11 * a22 - a12 * a12, 1e-16); g = np.stack([(a22 * b1 - a12 * b2) / dt, (a11 * b2 - a12 * b1) / dt], 1); u = norm(g); g *= np.minimum(1, 900 / np.maximum(u, 1))[:, None]; col[m], sk[m], bare[m], ln[m], flow[m] = a, b, r, l, g      # flow = พิกเซลต่อเมตร
        noise = lambda sc: nd.gaussian_filter(rng.normal(size=(n, n)), sc) * sc * 3.5; blot = noise(9) * .6 + noise(3) * .4; fine = noise(1.1)
        z = 2; under = col * .60 * (1 - bare[..., None]) + sk * bare[..., None]; under = under * (1 + (.045 * blot + .035 * fine) * (.4 + bare))[..., None]; im = Image.fromarray(np.clip(under, 0, 255).astype(np.uint8)).resize((n * z, n * z), Image.BILINEAR); hm = Image.fromarray(np.clip(96 + 70 * bare + 16 * fine * bare, 0, 255).astype(np.uint8)).resize((n * z, n * z), Image.BILINEAR); D, H = ImageDraw.Draw(im), ImageDraw.Draw(hm); yy, xx = np.nonzero(near & (key > 0)); flat = np.isin(key, [names.index(k) + 1 for k in ('palm', 'sole')]); gold = A(s.c['tip'], np.float32)
        px_ = np.clip(norm(flow[yy, xx]) * ln[yy, xx], 5, 34)
        for lay, (dens, dim, w) in enumerate(((1.9, .80, 3), (1.5, .98, 2), (1.0, 1.13, 2))):
            j = rng.random(len(yy)) < dens / px_; r, q = yy[j], xx[j]; k = (rng.random(len(r)) > bare[r, q] * 1.08) & ~flat[r, q]; r, q = r[k], q[k]; m = len(r); f = flow[r, q]; L = ln[r, q] * rng.uniform(.55, 1.15, m) * (1 - .55 * bare[r, q]); a = rng.normal(0, .17, m); f = np.stack([f[:, 0] * np.cos(a) - f[:, 1] * np.sin(a), f[:, 0] * np.sin(a) + f[:, 1] * np.cos(a)], 1) * L[:, None]; u = norm(f); f *= np.minimum(1, 34 / np.maximum(u, 1e-6))[:, None]; bend = rng.normal(0, .14, m)[:, None] * np.stack([-f[:, 1], f[:, 0]], 1)
            p0 = np.stack([q + rng.random(m), r + rng.random(m)], 1); p1, p2, p3 = p0 + f * .36 + bend * .6, p0 + f * .70 + bend * .9, p0 + f; c = col[r, q] * (dim * rng.uniform(.80, 1.16, m))[:, None]; tip = (c * .55 + gold * (c.mean(1) / gold.mean() * .62)[:, None]); pts = np.round(np.concatenate([p0, p1, p2, p3], 1) * z, 1).tolist(); c0, c1, c2 = (np.clip(v, 0, 255).astype(int) for v in (c * .70, c, tip * 1.10)); h = np.clip(rng.uniform(100, 150, m) + 30 * lay, 0, 255).astype(int).tolist()
            for (ax, ay, bx, by, cx, cy, dx, dy), u0, u1, u2, hh in zip(pts, map(tuple, c0.tolist()), map(tuple, c1.tolist()), map(tuple, c2.tolist()), h): D.line((ax, ay, bx, by), u0, w); D.line((bx, by, cx, cy), u1, w); D.line((cx, cy, dx, dy), u2, 1 if lay else w); H.line((ax, ay, bx, by), hh - 34, w); H.line((bx, by, cx, cy), hh, w); H.line((cx, cy, dx, dy), min(255, hh + 26), 1 if lay else w)
        rgb = np.asarray(im.resize((n, n), Image.LANCZOS), np.float32); al = np.asarray(hm.resize((n, n), Image.LANCZOS), np.float32); used = near.copy(); s.eye_art(rgb, al, used); s.tufts(rgb, al, used, rng)
        for k, (cx, cy) in s.FLAT.items(): i, j = slice(cy - 10, cy + 10), slice(cx - 10, cx + 10); rgb[i, j] = dict(maw=(66, 16, 18), tooth=(236, 226, 200), tongue=(186, 92, 92))[k]; al[i, j] = 128; used[i, j] = True
        _, ij = nd.distance_transform_edt(~used, return_indices=True); rgb = rgb[ij[0], ij[1]]; al = np.where(used, al, 128); al[900:] = np.where(used[900:], al[900:], 0); return np.dstack([rgb, al]).clip(0, 255).round().astype(np.uint8)

    @staticmethod
    def eye_art(rgb, al, used):
        x0, y0, x1, y1 = 948, 210, 1018, 280; j, i = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); u, v = (j + .5 - 983) / 34, (i + .5 - 245) / 34; r = np.hypot(u, v); a = np.arctan2(v, u); f = .5 + .5 * np.sin(a * 23 + 3 * np.sin(a * 7)); iris = A([134, 80, 34.]) * (.72 + .40 * f * step(.18, .40, r))[..., None] * (1.12 - .5 * step(.36, .52, r))[..., None]; c = iris * (1 - step(.47, .54, r))[..., None] + A([58, 38, 30.]) * step(.47, .54, r)[..., None]; c = c * step(.20, .25, r)[..., None] + 4; rgb[y0:y1, x0:x1] = c; al[y0:y1, x0:x1] = 128; used[y0:y1, x0:x1] = True

    TUFT = ('back', 'mantle', 'cheek', 'belly', 'crown', 'limb', 'fore', 'tailc')
    def tufts(s, rgb, al, used, rng):
        """แผงขนโปร่ง 8 สี แถวล่างของแผ่น: โคนอยู่ล่าง ปลายสอบแหลมอยู่บน"""
        z = 4; gold = A(s.c['tip'], np.float32)
        for t, nm in enumerate(s.TUFT):
            w, h = 120, 112; x0, y0 = 4 + t * 127, 906; im = Image.new('RGB', (w * z, h * z), tuple(int(v * .85) for v in s.c[nm])); ma = Image.new('L', (w * z, h * z)); D, M = ImageDraw.Draw(im), ImageDraw.Draw(ma); base = A(s.c[nm], np.float32); lock = rng.uniform(-.75, .75, 7)
            for i in range(150):
                u = rng.uniform(-.84, .84); g = lock[np.abs(lock - u).argmin()]; ln_ = h * z * (.97 - .40 * abs(u) ** 1.5) * rng.uniform(.50, 1.0); x = (.5 + u * .5) * w * z; y = h * z * rng.uniform(.94, 1.02); q = np.linspace(0, 1, 8); X = x + ((g - u) * .30 - u * .10 + rng.normal(0, .05)) * w * z * q ** 1.4 + rng.normal(0, 4) * np.sin(q * 3); Y = y - ln_ * q; c = base * rng.uniform(.80, 1.16)
                for e in range(7): k = q[e]; cc = c * (.80 + .26 * k) * (1 - .30 * max(0, k - .55)) + gold * .30 * max(0, k - .55) * c.mean() / gold.mean(); W = max(1, int(round(5.0 - 4.2 * k))); D.line((X[e], Y[e], X[e + 1], Y[e + 1]), tuple(int(v) for v in np.clip(cc, 0, 255)), W + 2); M.line((X[e], Y[e], X[e + 1], Y[e + 1]), 255, W)
            a = np.asarray(ma.resize((w, h), Image.BOX), np.float32); c = np.asarray(im.resize((w, h), Image.BOX), np.float32); rgb[y0:y0 + h, x0:x0 + w] = c; al[y0:y0 + h, x0:x0 + w] = np.clip(a * 1.35, 0, 255); used[y0:y0 + h, x0:x0 + w] = True

    # ------------------------------------------------------------ แผงขน
    def cards(s, seed=5):
        """แผ่นขนเล็ก ๆ ปักตามผิว ชี้ตามทิศขนและกระดกออกเล็กน้อย สีใกล้กับขนตรงจุดนั้น ทำให้ขอบตัวฟู"""
        rng = np.random.default_rng(seed); out = []; b = s.b; cr = s.c['crest']; bd = next(x for x in s.bits if x.name == 'body'); hd = next(x for x in s.bits if x.name == 'head'); pal = np.stack([A(s.c[t], float) for t in s.TUFT])
        def put(x, on, n, wt, size, tilt, flow=None):
            """สุ่ม n จุดบนช่องลาย on ตามน้ำหนัก wt เว้นระยะไม่ให้กระจุก"""
            J = np.nonzero(np.isin(x.chart, on))[0]; F = x.F[J]; V = x.V[F]; ar = norm(np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0])) * wt(V.mean(1), unit(x.N[F].mean(1)))
            if ar.sum() <= 0: return
            got = np.zeros((0, 3)); ar = ar / ar.sum(); T = rng.choice(len(F), n * 12, p=ar)
            for i in T:
                if len(got) >= n: break
                u, v = rng.random(2); u, v = (1 - u, 1 - v) if u + v > 1 else (u, v); q = A([1 - u - v, u, v]); p = q @ V[i]
                if len(got) and norm(got - p).min() < size[0] * .42: continue
                got = np.vstack([got, p]); f = F[i]; N = unit(x.N[f].T @ q); W = x.W[f].T @ q; co = s.coat(x.chart[J[i]], p[None], N[None], np.zeros((1, 3))); d = co[4][0] if flow is None else A(flow, float); d = unit(d - N * (d @ N)); a = rng.normal(0, .16); d = d * np.cos(a) + np.cross(N, d) * np.sin(a); t = deg(rng.uniform(*tilt)); w, l = size[0] * rng.uniform(.85, 1.2), size[1] * rng.uniform(.8, 1.2); e = unit(np.cross(d, N)); rl = rng.normal(0, .22); e = e * np.cos(rl) + N * np.sin(rl); g = d * np.cos(t) + N * np.sin(t); o = p - N * .006 - d * l * .12
                tt = int(norm(pal - co[0][0] * rng.uniform(.92, 1.08)).argmin()); x0 = 4 + tt * 127; G = np.stack([o - e * w / 2, o + e * w / 2, o + g * l - e * w / 2, o + g * l + e * w / 2]); U = A([[x0 + 1, 1017], [x0 + 119, 1017], [x0 + 1, 907], [x0 + 119, 907.]]); U = U[[1, 0, 3, 2]] if rng.random() < .5 else U; out.append((G, U, N, W))
        yh, ys = b.j('hips')[1], b.j('armL')[1]; rf = s.c['ruff']; H = ('headF', 'headB'); q = s.q; X = lambda V: np.abs(q(V)[:, 0]); Y = lambda V: q(V)[:, 1]; Z = lambda V: q(V)[:, 2]
        put(hd, H, int(95 * rf), lambda V, N: (X(V) > .056) * (Y(V) < .110) * (Y(V) > -.060) * (Z(V) < .078) * (Z(V) > -.06) * 1., (.044, .050 * rf), (5, 17)); put(hd, H, 60, lambda V, N: (Y(V) > .120) * (.45 + (X(V) < .05)), (.040, .032 if cr else .026), (8, 22))                      # แก้ม กระหม่อม
        if cr: put(hd, H, 18, lambda V, N: (Y(V) > .172) * (X(V) < .026) * 1., (.034, .050), (22, 46), (0, .8, -.75))                                                                                                                                             # หงอน
        put(hd, H, 40, lambda V, N: (Z(V) < -.03) * (Y(V) < .13) * 1., (.050, .046), (5, 14)); put(hd, H, 24, lambda V, N: (Y(V) < .0) * (Z(V) > -.01) * 1., (.044, .040), (10, 26)); put(bd, ('trunk',), 95, lambda V, N: (V[:, 1] > ys - .24) * (N[:, 2] < .40) * 1., (.056, .056), (7, 20)); put(bd, ('trunk',), 95, lambda V, N: (V[:, 1] <= ys - .24) * (.35 + (N[:, 2] < .1) + (np.abs(N[:, 0]) > .75)), (.056, .052), (7, 18)); put(bd, ('trunk',), 26, lambda V, N: (N[:, 2] > .4) * 1., (.054, .044), (7, 18))
        put(bd, ('arm',), 120, lambda V, N: .35 + 1. * (N @ A([0, .5, -.85]) > .15) + .6 * (np.abs(N[:, 0]) > .7), (.042, .048), (8, 24)); put(bd, ('leg',), 130, lambda V, N: .35 + 1. * (N @ A([0, -.4, -.9]) > .1) + .7 * (np.abs(N[:, 0]) > .7), (.046, .048), (8, 22))
        G, U, N, W = (np.stack([o[i] for o in out]) for i in range(4)); m = len(G); f = A([[0, 1, 3], [0, 3, 2]]); F = (np.arange(m)[:, None, None] * 4 + f[None]).reshape(-1, 3); p = Part(G.reshape(-1, 3), F, s.uv(U.reshape(-1, 2)), np.repeat(W, 4, 0), N=np.repeat(N, 4, 0), layer=s.c['sheet'], nl=255, slot=1, kind=3, name='card'); p.ao = np.tile([.90, .90, 1., 1.], m); return p

    # ------------------------------------------------------------ รวมชิ้นเป็นไฟล์ตัวละคร
    @staticmethod
    def uv(px): return np.stack([px[:, 0] / 1024, 1 - px[:, 1] / 1024], 1)
    @property
    def rig(s): return s.b

    def parts(s):
        out = []; C = s.charts()
        for x in s.bits:
            for k in np.unique(x.chart):
                F = x.F[x.chart == k]; K = getattr(x, 'K', None)
                if k == 'eye': o = x.V.mean(0); z = unit(x.N[0]); ex = unit(np.cross([0, 1., 0], z)); ey = np.cross(z, ex); t = np.arccos(clamp(x.N @ z, -1, 1)) / deg(90); h = np.stack([x.N @ ex, x.N @ ey], 1); h = h / np.maximum(norm(h), 1e-6)[:, None] * t[:, None]; q = np.stack([983 + h[:, 0] * 34, 245 - h[:, 1] * 34], 1)[F]
                elif k in s.FLAT: q = np.tile(A(s.FLAT[k], float), (len(F), 3, 1))
                else: q = C[k].px(np.c_[K, np.zeros((len(K), 3 - K.shape[1]))] if C[k].K else x.V, F)
                h = np.round(q.reshape(-1, 2) * 16).astype(np.int64); _, i, inv = np.unique(h[:, 0] * (1 << 20) + h[:, 1], return_index=True, return_inverse=True); p = Part.split(x.V, F, inv.reshape(-1, 3), s.uv(q.reshape(-1, 2)[i]), N=x.N, W=x.W, layer=s.c['sheet'], nl=255, slot=x.slot, kind=x.kind, name=x.name, **({'M': x.M} if x.M is not None else {})); out.append((x, p))
        return out

    def bind(s):
        b = s.b; J = np.zeros((NS, 3)); B = np.tile(np.eye(3), (NS, 1, 1)); J[:NB], B[:NB] = b.J, b.B; B[NB:NB + len(R.HELP)] = R.helpers(b.B)
        for n, m in (('shoulder', 'arm'), ('armTw', 'arm'), ('elbow', 'fore'), ('foreTw', 'fore'), ('hip', 'thigh'), ('thighTw', 'thigh'), ('knee', 'shin')):
            for q in 'LR': J[S[n + q]] = b.j(m + q)
        for q, g in (('L', 1), ('R', -1)):
            for n, p in (('f1', (0, -.100, 0)), ('f2', (-.001, -.142, 0)), ('f3', (-.004, -.172, 0)), ('t1', (-.004, -.030, .034)), ('t2', A([-.004, -.030, .034]) + b.tip['t1L'] * 1.15)): J[S[n + q]] = b.out('hand' + q, A(p, float) * (g, 1, 1)); B[S[n + q]] = b.b('hand' + q)
        for n, p in zip(TAIL, s.tail_j): J[S[n]] = p
        for n in R.SPRING[8:]: J[S[n]] = s.H
        J[S[JAW]] = s.at_head(s.HINGE); return J, B

    def build(s, budget=None):
        P = s.parts(); card = s.cards(); L = [[], [], []]; o = 0; ps = []; groups = {}
        for x, p in P: groups.setdefault(id(x), [x, []])[1].append(p)
        for x, g in groups.values():                                                                                 # ช่องลายของผิวเดียวกันลดพร้อมกัน รอยต่อจึงไม่แยก
            p = merge(g); ps.append(p)
            for lv in range(3):
                n = x.keep[lv]
                if not n: continue
                G = p.F if len(p.F) <= n else reduce_index(p, p.F, n, wn=(.35, .22, .12)[lv], wu=(.7, .35, .12)[lv], err=(.03, .12, .35)[lv], lock_border=False)
                if len(G) > n * 1.7: G = reduce_index(p, p.F, n, wn=.08, wu=.08, err=.4, lock_border=False)
                L[lv].append(G + o)
            o += len(p.V)
        ps.append(card); c = card.F + o; L[0].append(c); q = c.reshape(-1, 2, 3); L[1].append(q[::3].reshape(-1, 3)); p = merge(ps); p.ao = np.where(p.name == '', p.ao, p.ao); L = [np.concatenate(f) for f in L]
        body = np.isin(p.kind, (1, 0)); y = p.V[:, 1]; use = np.unique(np.concatenate([f.ravel() for f in L])); k = np.full(len(p.V), -1); k[use] = np.arange(len(use)); L = [k[f] for f in L]
        for a in ('V', 'UV', 'W', 'N', 'layer', 'nl', 'slot', 'kind', 'ao', 'lock', 'M'):
            v = getattr(p, a)
            if v is not None: setattr(p, a, v[use])
        J, B = s.bind(); return p, L, J, B

    # ------------------------------------------------------------ จุดบนตัวที่ระบบต่อสู้ใช้
    def on(s, f, o, d, far=.6):
        o, d = A(o, float), unit(A(d, float)); lo, hi = 0., far
        for _ in range(28): m = (lo + hi) / 2; lo, hi = (m, hi) if f((o + d * m)[None])[0] < 0 else (lo, m)
        return o + d * lo

    def points(s):
        b = s.b; P = {}; put = lambda k, bone, p: P.__setitem__(k, [I[bone], *np.round(b.loc(bone, A(p, float)[None])[0], 4).tolist()]); hc = A([0, .08, .01]); sk = lambda d: s.at_head(s.on(s.skull, hc, d)); bd = lambda y, d, x=0: s.on(s.trunk, (x, y, 0), d); z = s.c['muzzle']; yb = {n: b.j(n)[1] for n in ('hips', 'spine1', 'spine2', 'chest', 'neck')}
        put('face', 'head', s.at_head((0, .052, .122))); put('chin', 'head', s.at_head((0, -.032, z - .02))); put('crown', 'head', sk((0, 1, -.1))); put('nape', 'head', sk((0, -.25, -1))); put('stern', 'chest', bd(yb['chest'] + .03, (0, 0, 1))); put('backU', 'chest', bd(yb['chest'] + .03, (0, 0, -1))); put('solar', 'spine2', bd(yb['spine2'] + .06, (0, 0, 1))); put('belly', 'spine1', bd(yb['spine1'] + .02, (0, 0, 1))); put('backL', 'spine2', bd(yb['spine2'], (0, 0, -1))); put('butt', 'hips', bd(yb['hips'] - .02, (0, 0, -1)))
        ua, fa = s.c['arm']; th, sh = s.c['leg']; so = s.c['sole']
        for q, g in (('L', 1), ('R', -1)):
            put('jaw' + q, 'head', sk((g, -.45, .7))); put('tem' + q, 'head', sk((g, .15, .4))); put('neck' + q, 'head', sk((g, -1.2, 0))); put('rib' + q, 'spine2', bd(yb['spine2'] + .05, (g, 0, .5))); put('flank' + q, 'spine1', bd(yb['spine1'], (g, 0, .3))); put('hip' + q, 'hips', bd(yb['hips'], (g, 0, 0))); put('pec' + q, 'chest', bd(yb['chest'] + .02, (g * .4, 0, 1)))
            w = lambda n, bone, v: P.__setitem__(n + q, [I[bone + q], *(round(float(x), 4) for x in v)])
            w('sho', 'arm', (g * .045, .035, 0)); w('bic', 'arm', (0, -ua * .5, .055)); w('tri', 'arm', (0, -ua * .5, -.055)); w('elb', 'fore', (0, .012, -.045)); w('foreO', 'fore', (g * .035, -fa * .5, -.030)); w('foreI', 'fore', (0, -fa * .5, .040)); w('wri', 'hand', (0, 0, 0)); w('fist', 'hand', (-g * .006, -.150, 0)); w('palm', 'hand', (-g * .022, -.085, 0))
            w('thiO', 'thigh', (g * .070, -th * .5, 0)); w('thiI', 'thigh', (-g * .06, -th * .5, 0)); w('thiF', 'thigh', (0, -th * .5, .075)); w('thiB', 'thigh', (0, -th * .5, -.080)); w('knee', 'shin', (0, .010, .050)); w('kneeB', 'shin', (0, 0, -.050)); w('shin', 'shin', (0, -sh * .6, .036)); w('shinU', 'shin', (0, -sh * .3, .046)); w('calf', 'shin', (0, -sh * .35, -.055)); w('ank', 'foot', (0, 0, 0)); w('heel', 'foot', (0, -so, -.05)); w('inst', 'foot', (0, -.030, .080)); w('sol', 'foot', (0, -so, .090)); w('ball', 'toe', (0, -b.ball, 0)); w('toe', 'toe', (0, -b.ball + .01, .10))
        return P

    def meta(s):
        f = lambda v: np.round(A(v, float), 4).ravel().tolist(); long = s.c['tail'] > .8
        return dict(chains=[dict(p=0, b=[S[n] for n in TAIL], tip=f(s.tail_e), **(dict(k=190, d=15, g=1.0, r=.02, lag=1, free=.93) if long else dict(k=260, d=18, g=.4, r=.02, lag=1, free=.95)))], jaw=S[JAW], eye=round(s.at_head(s.EYE)[1] / s.b.height, 4))
