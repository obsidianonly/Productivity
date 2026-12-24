"""กลไกการใช้ขาแบบคนจริง: เตะเหวี่ยง ถีบ เข่าตรง เข่าโค้ง ยกแข้งกัน  ทุกท่าที่ใช้ขาเรียกจากที่นี่

ตัวเลขมุมสะโพก อก และทางเดินของเข่ากับข้อเท้า ถอดจากการเคลื่อนไหวจริงของคน (CMU 135_04 135_07 86_03 86_06) แล้วปรับให้เป็นมวยไทย
หลักที่ใช้ร่วมกันทุกท่า
  - สะโพกข้างที่ออกอาวุธต้องยกขึ้นและหมุนนำไปก่อน แข้งหรือเข่าตามมาทีหลัง
  - ขายืนย่อเข่าเล็กน้อยเสมอ ยืนบนโคนนิ้วเท้า และบิดเท้าเปิดตามสะโพก  (บอกเป็น "งอเข่ากี่องศา" แล้วคำนวณความสูงสะโพกให้)
  - ลำตัวเอนถ่วงออกจากขาที่ยก แขนข้างเดียวกันเหวี่ยงลงหลัง อีกมือกันหน้า
กรอบของแต่ละท่า: จุดตั้งต้น = โคนนิ้วเท้าหลัก,  o = ออกไปทางข้างที่เตะ,  y = ขึ้น,  z = ไปทางเป้า
"""
import numpy as np
import act as _a
from solve import I, euler
import rig as R


class Side:
    def __init__(s, q, at, dir=0.): s.q, s.k = q, 'R' if q == 'L' else 'L'; s.g = 1 if q == 'L' else -1; s.at = at; s.dir = dir; r = np.radians(dir); s.c, s.s = np.cos(r), np.sin(r)
    def P(s, o, y, z): x = s.g * o; return (s.at[0] + s.c * x + s.s * z, y, s.at[1] - s.s * x + s.c * z)
    def yaw(s, a): return s.dir - s.g * a                                  # a = หมุนสะโพกข้างที่เตะนำไปข้างหน้ากี่องศา
    def tilt(s, a): return s.g * a                                         # a = ยกข้างที่เตะขึ้นกี่องศา

    def pel(s, t, o, z, yaw, pitch, hike, flex=None, heel=0., turn=0., dy=0.):
        """หนึ่งจังหวะของสะโพก; flex = งอเข่าขายืนกี่องศา (คำนวณความสูงให้), heel = ส้นขายืนยกกี่เมตร, turn = เท้าหลักบิดกี่องศา"""
        x, _, zz = s.P(o, 0, z); e = (s.yaw(yaw), pitch, s.tilt(hike)); return (t, x, dy if flex is None else s.sit(flex, x, zz, e, heel, turn), zz, *e)

    def sit(s, flex, x, z, e, heel, turn):
        m = _a.man(); k = s.k; W = euler(np.array([e], float))[0]; fb, fo = m.pt['heel' + k]; L = m.o[I['toe' + k]][2] + .045 * m.k; th = np.arcsin(np.clip(heel / L, 0, .95)); y = np.radians(s.yaw(turn)); F = euler(np.array([[s.yaw(turn), np.degrees(th), 0.]]))[0]
        l = np.sqrt(L * L - heel * heel); hp = np.array([s.at[0] - np.sin(y) * l, .004 + heel, s.at[1] - np.cos(y) * l]); an = hp - F @ fo; h = np.array([x, 0, z]) + W @ m.o[I['thigh' + k]]; a, b = np.linalg.norm(m.o[I['shin' + k]]), np.linalg.norm(m.o[I['foot' + k]]); D2 = a * a + b * b + 2 * a * b * np.cos(np.radians(flex)); r = D2 - (h[0] - an[0]) ** 2 - (h[2] - an[2]) ** 2
        return float(an[1] + np.sqrt(max(r, .04)) - h[1] - m.stand)

    def ch(s, t, yaw, pitch, hike): return (t, s.yaw(yaw), pitch, s.tilt(hike))
    def foot(s, p, *k):
        """ช่วงที่เท้าหลักวางพื้น: (t0, t1, บิดตอนต้น, บิดตอนจบ, ส้นยกตอนต้น, ส้นยกตอนจบ)"""
        for t0, t1, a, b, h0, h1 in k: p.foot(s.k, (t0, t1, *s.at, s.yaw(a), s.yaw(b), h0, h1))
        p.feet[s.k].sort(key=lambda x: x[0])
    def keys(s, *k): return [(t, 'w', s.P(*v)) for t, *v in k]
    def near(s, hit, o, y, z):
        """จุดที่อยู่ห่างจากจุดปะทะเป็นระยะคงที่ในกรอบของขา (เช่นข้อเท้าที่ตามหลังเข่า)"""
        x = s.g * o; return [(k[0], k[1], (k[2][0] + s.c * x + s.s * z, k[2][1] + y, k[2][2] - s.s * x + s.c * z)) for k in hit]


def track(p, name, keys, w, lo, hi):
    """สั่งทางเดินของข้อเฉพาะก่อน lo และหลัง hi  ช่วงปะทะปล่อยให้จุดปะทะเป็นตัวกำหนด (ไม่ลากข้อไปตามเส้นตรงระหว่างสองจังหวะ)"""
    for j in ([k for k in keys if k[0] < lo], [k for k in keys if k[0] > hi]): j and p.pt(name, *j, w=w, ramp=.025)


def arms(p, q, t, k=1., out=.24, e=None):
    """แขนข้างที่เตะเหวี่ยงลงไปข้างหลังเพื่อดึงสะโพก อีกมือยกกันคาง"""
    g = 1 if q == 'L' else -1; o = 'R' if q == 'L' else 'L'; T = lambda d: t + d * k
    p.hand(q, (T(-.20), 'g', (0, 0, 0)), (T(-.10), 'c', (g * .30, -.08, .18)), (t, 'c', (g * .34, -.40, -.04)), (T(.08), 'c', (g * .33, -.42, -.06)), (T(out), 'c', (g * .27, -.10, .18)), *([(e, 'g', (0, 0, 0))] if e else []))
    p.hand(o, (T(-.20), 'g', (0, 0, 0)), (T(-.06), 'h', (-g * .12, .0, .17)), (T(.08), 'h', (-g * .12, .0, .16)), *([(e - .06, 'g', (0, 0, 0))] if e else []))


def swing(p, q, t, at, h=1.05, dir=0., hike=40, lean=27, yaw=(82, 92), flex=16, heel=.055, hit=None, w=1.1, k=1., pre=.15, back=True, crouch=0., inside=0., hold=.05, b='shin', early=True, stay=None):
    """เตะเหวี่ยงด้วยแข้ง: สะโพกยกและพลิกคว่ำเข้าหาเป้า ลำตัวเอนออก แข้งเหวี่ยงเป็นวงจากนอกเข้าใน แล้วชักกลับทางเดิม
    h = ความสูงที่แข้งปะทะ, hike = ยกสะโพก, lean = เอนตัวออก, hit = จุดปะทะอื่นแทนอากาศ [(เวลา, จุดอ้างอิง, ระยะ)]"""
    s = Side(q, at, dir); d = h - 1.05; T = lambda x: t + x * k; y0, y1 = yaw; lo = max(0., (.85 - h) / .45); fw = 12 * lo + crouch; H = heel; end, turn = (stay if isinstance(stay, tuple) else (stay, 112)) if stay else (T(hold + .02), 103)
    if early: p.pel(s.pel(T(-.15), .08, -.24, 4, 4 + fw * .6, hike * .28, 34 + 10 * lo, H * .35, 32)).ch(s.ch(T(-.15), -10, 8 + fw, lean * .45))
    p.pel(s.pel(T(-.07), .11, -.18, y0 * .66, -4 + fw, hike * .76, 24 + 8 * lo, H, 62), s.pel(t, .12, -.13, y0, fw * .9, hike, flex, H * 1.08, 92), s.pel(T(hold), .13, -.11, y1, 3 + fw * .8, hike * 1.02, flex, H, 101))
    p.ch(s.ch(T(-.07), 14, 5 + fw, lean * .8), s.ch(t, 34 - 6 * lo, 3 + fw, lean), s.ch(T(hold), 42 - 6 * lo, 4 + fw, lean * 1.05))
    s.foot(p, (T(-pre), T(-.12), 14, 34, 0, H * .5), (T(-.01), end, 94, turn, H * 1.08, H))
    up = np.interp(h, [.45, .60, 1.05, 1.5], [.50, .60, 1.06, 1.51]); kn = np.interp(h, [.45, .60, 1.05, 1.5], [.70, .78, 1.05, 1.36]); an = np.interp(h, [.45, .60, 1.05, 1.5], [.34, .47, 1.05, 1.56]); zz = np.interp(h, [.45, .60, 1.05, 1.5], [.66, .70, .74, .66]); zk = np.interp(h, [.45, .60, 1.05, 1.5], [.34, .36, .38, .34])
    A = [(T(-.15), .36, .40 - .06 * lo, -.38), (T(-.09), .54, .62 + d * .34, .0), (T(-.04), .47, .90 * (an / 1.05) ** .7, .46 * zz / .74), (t, .24 - inside, an, zz), (T(hold), .19 - inside, an, zz + .01)]; K = [(T(-.15), .40, .60, .02), (T(-.09), .32, .60 + (kn - .60) * .75, .28 * zk / .38), (T(-.04), .11, kn * .99, zk), (t, -.02, kn, zk), (T(hold), -.06, kn, zk)]
    if back: A += [(T(.15), .46, .62 + .1 * d + (an - .62) * .25, .42), (T(.27), .42, .26, -.10)]; K += [(T(.15), .10, .70 + (kn - .7) * .55, .38), (T(.27), .22, .58, .20)]; p.pel(s.pel(T(.17), .12, -.14, 62, 5 + fw * .5, hike * .55, 24, H * .8, 92), s.pel(T(.30), .10, -.22, 6, 6, hike * .16, 30, H * .35, 42)); p.ch(s.ch(T(.17), 34, 9 + fw * .5, lean * .7), s.ch(T(.30), 0, 11, lean * .25)); s.foot(p, (T(.26), T(.34), 56, 34, .02, .01))
    if hit: lo, hi = min(x[0] for x in hit), max(x[0] for x in hit); track(p, 'ank' + q, s.keys(*A), .6, lo - .012, hi + .03); track(p, 'knee' + q, s.keys(*K), .4, lo - .012, hi + .03)
    else: p.pt('ank' + q, *s.keys(*A), w=.7).pt('knee' + q, *s.keys(*K), w=.5)
    p.pt(b + q, *(hit or s.keys((T(-.02), .22 - inside * .6, up - .01, zz - .20), (t, .12 - inside * .6, up, zz - .17), (T(hold - .01), .09 - inside * .6, up, zz - .17))), w=w, ramp=.03); v = lambda a, b, c: (s.c * s.g * a + s.s * c, b, -s.s * s.g * a + s.c * c)
    p.aim('foot' + q, (0, 0, 1), (T(-.09), v(.1, -.5, .8)), (T(-.03), v(-.25, .02, .95)), (T(hold), v(-.35, .02, .9)), (T(.14), v(-.2, -.5, .8)), w=.22); return s


def push(p, q, t, at, h=1.08, reach=.92, dir=0., flex=20, heel=.05, lean=16, tuck=-24, hit=None, w=1.1, k=1., back=True, high=1.14, hold=.05, yaw=26, w_knee=.7, pre=.13, early=True, up=0.):
    """ถีบ: งอเข่าชิดอกก่อน แล้วดันสะโพกกับฝ่าเท้าไปข้างหน้า ลำตัวเอนหลังพองาม ขายืนย่อบนโคนนิ้ว
    reach = ฝ่าเท้าไปไกลจากเท้าหลักเท่าไร, lean = เอนหลังกี่องศา, tuck = หมุนกระดูกเชิงกรานหงาย"""
    s = Side(q, at, dir); T = lambda x: t + x * k; H = heel
    if early: p.pel(s.pel(T(-.17), .06, -.17, -2, 2, 2, 30, H * .4, 8), s.pel(T(-.09), .09, -.13, 6, tuck * .55, 5, 27, H * .8, 14)).ch(s.ch(T(-.17), -4, 8, 0), s.ch(T(-.09), 0, 6 - lean * .3, 1))
    p.pel(s.pel(t, .09, -.01, yaw, tuck, 6, flex, H, 24), s.pel(T(hold), .09, .01, yaw + 2, tuck * .96, 6, flex, H, 26)).ch(s.ch(t, 10, -lean, 3), s.ch(T(hold), 11, -lean * .92, 3))
    s.foot(p, (T(-pre), T(-.10), 2, 12, 0, H * .6), (T(-.10), T(hold + .01), 12, 26, H * .6, H)); c = high
    So = [(T(-.12), .10, c - .46, .16), (T(-.07), .07, c - .26, .40), (t, .02, h, reach), (T(hold), .02, h + .005, reach + .015)]; K = [(T(-.12), .10, c - .12, .24), (T(-.07), .07, c, .28)]
    if back: So += [(T(.15), .06, c - .36, .44), (T(.26), .12, .30, .06)]; K += [(T(.15), .08, c - .08, .32), (T(.26), .12, .74, .28)]; p.pel(s.pel(T(.15), .08, -.12, 6, -8, 4, 28, H * .7, 20), s.pel(T(.27), .06, -.17, -6, 3, 1, 32, H * .3, 8)).ch(s.ch(T(.15), 0, 4, 1), s.ch(T(.27), -8, 9, 0)); s.foot(p, (T(.12), T(.28), 24, 10, H * .8, H * .2))
    if hit: So = [x for x in So if not (min(j[0] for j in hit) - .035 < x[0] < max(j[0] for j in hit) + .03)]; keys = sorted([*s.keys(*So), *hit], key=lambda x: x[0])
    else: keys = s.keys(*So)
    p.pt('sol' + q, *keys, w=w); track(p, 'knee' + q, s.keys(*K), w_knee, t - .01, T(hold)); f = lambda y: (s.s, y, s.c)
    p.aim('foot' + q, (0, -1, 0), (T(-.06), f(-.25)), (t, f(up - .02)), (T(hold), f(up)), w=.3); return s


def knee(p, q, t, at, h=1.12, z=.40, dir=0., flex=22, heel=.065, lean=12, tuck=-18, hit=None, w=1.2, k=1., back=True, hike=13, yaw=26, hold=.05, crunch=0., from_z=-.42, pre=.13):
    """เข่าตรง: ดีดสะโพกไปข้างหน้าพร้อมงัดเข่าขึ้น ปลายเท้าชี้ลงส้นชิดก้น เขย่งบนขายืนที่ย่อเล็กน้อย ลำตัวเอนหลังรับ
    crunch = โน้มตัวลงแทนการเอนหลัง (ตอนรั้งคอคู่ต่อสู้ลงมาหาเข่า)"""
    s = Side(q, at, dir); T = lambda x: t + x * k; H = heel; cp = crunch if crunch else -lean; tp = tuck if not crunch else tuck * .5
    p.pel(s.pel(T(-.16), .08, -.24, -10, 7, 0, 38, H * .15, 0), s.pel(T(-.08), .09, -.16, 6, -2, hike * .5, 34, H * .75, 6), s.pel(t, .09, -.05, yaw, tp, hike, flex, H, 14), s.pel(T(hold), .09, -.04, yaw + 1, tp, hike, flex, H, 15)).ch(s.ch(T(-.16), -8, 12 + crunch * .5, 0), s.ch(T(-.08), -2, 6 + crunch * .6, 2), s.ch(t, 6, cp, 4), s.ch(T(hold), 7, cp, 4))
    s.foot(p, (T(-pre), T(-.10), 0, 3, 0, H * .3), (T(-.10), T(hold + .02), 3, 15, H * .3, H))
    K = [(T(-.13), .15, .58, .04), (T(-.07), .13, .86 + (h - 1.12) * .5, .26), (t, .06, h, z), (T(hold), .06, h + .005, z)]; A = [(T(-.13), .17, .40, from_z + .10), (T(-.07), .15, .56, -.18), (t, .11, h - .37, z - .27), (T(hold), .11, h - .37, z - .27)]
    if back: K += [(T(.17), .12, .80, .30)]; A += [(T(.17), .15, .42, .02)]; p.pel(s.pel(T(.17), .08, -.13, 6, -2, 5, 30, H * .6, 10), s.pel(T(.30), .06, -.22, -14, 6, 0, 36, 0, 0)).ch(s.ch(T(.17), 0, 6 + crunch * .4, 1), s.ch(T(.30), -12, 11, 0)); s.foot(p, (T(.14), T(.30), 12, 0, H * .7, 0))
    if hit: lo, hi = min(j[0] for j in hit), max(j[0] for j in hit); cut = lambda X: [x for x in X if not (lo - .03 < x[0] < hi + .03)]; keys, ak = s.keys(*cut(K)) + list(hit), s.keys(*cut(A)) + s.near(hit, .05, -.37, -.27)
    else: keys, ak = s.keys(*K), s.keys(*A)
    p.pt('knee' + q, *keys, w=w).pt('ank' + q, *ak, w=.35); f = lambda y, zz: (s.s * zz, y, s.c * zz)
    p.aim('foot' + q, (0, 0, 1), (T(-.10), f(-.9, .3)), (t, f(-1, .12)), (T(hold), f(-1, .12)), w=.2); return s


def curve(p, q, t, at, h=1.10, z=.42, o=.07, dir=0., flex=20, heel=.06, lean=20, hike=26, yaw=(48, 54), hit=None, w=1.2, k=1., back=True, hold=.05, pitch=-4, chest=2, pre=.13, sh=(.31, -.17, -.36)):
    """เข่าโค้ง/เข่าเฉียง: เปิดเข่าออกข้างแล้วเหวี่ยงเฉียงเข้าชายโครง สะโพกข้างนั้นยกสูง ลำตัวเอนออก แข้งขนานพื้น"""
    s = Side(q, at, dir); T = lambda x: t + x * k; H = heel
    p.pel(s.pel(T(-.16), .08, -.22, -4, 6, 4, 38, H * .2, 10), s.pel(T(-.08), .11, -.17, 14, 0, hike * .6, 28, H * .8, 28), s.pel(t, .12, -.09, yaw[0], pitch, hike, flex, H, 50), s.pel(T(hold), .12, -.08, yaw[1], pitch, hike, flex, H, 54)).ch(s.ch(T(-.16), -6, 11, lean * .2), s.ch(T(-.08), 2, 6, lean * .7), s.ch(t, 18, chest, lean), s.ch(T(hold), 22, chest, lean))
    s.foot(p, (T(-pre), T(-.10), 10, 18, 0, H * .4), (T(-.10), T(hold + .02), 18, 54, H * .4, H))
    K = [(T(-.13), .30, .66, -.02), (T(-.07), .36, .94, .22), (t, o, h, z), (T(hold), o - .05, h + .005, z - .005)]; A = [(T(-.13), .34, .42, -.34), (T(-.07), .50, .66, -.12), (t, o + sh[0], h + sh[1], z + sh[2]), (T(hold), o + sh[0] - .03, h + sh[1] + .02, z + sh[2])]
    if back: K += [(T(.17), .20, .78, .26)]; A += [(T(.17), .34, .46, -.04)]; p.pel(s.pel(T(.17), .09, -.15, 20, 2, 9, 30, H * .6, 36), s.pel(T(.30), .06, -.22, -4, 6, 0, 36, 0, 16)).ch(s.ch(T(.17), 10, 8, lean * .3), s.ch(T(.30), -6, 11, 0)); s.foot(p, (T(.14), T(.30), 46, 18, H * .7, 0))
    if hit: lo, hi = min(j[0] for j in hit), max(j[0] for j in hit); cut = lambda X: [x for x in X if not (lo - .03 < x[0] < hi + .03)]; keys, ak = s.keys(*cut(K)) + list(hit), s.keys(*cut(A)) + s.near(hit, *sh)
    else: keys, ak = s.keys(*K), s.keys(*A)
    p.pt('knee' + q, *keys, w=w).pt('ank' + q, *ak, w=.4); return s


def check(p, q, t, at, dur=.12, dir=0., flex=20, heel=.035, h=1.04, z=-.06, hit=None, k=1., feet=True):
    """ยกแข้งกัน: ยกสะโพกงัดเข่าขึ้นชิดศอก แข้งตั้งเฉียงออกข้าง ปลายเท้ากระดก ตัวงุ้มรับแรง"""
    s = Side(q, at, dir); T = lambda x: t + x * k; e = t + dur
    p.pel(s.pel(T(-.09), .09, z + .06, -2, 4, 4, 30, heel * .5, 0), s.pel(t, .06, z, 2, -3, 12, flex, heel, 8), s.pel(e, .06, z, 2, -3, 12, flex, heel, 8)).ch(s.ch(T(-.09), -4, 11, -2), s.ch(t, 0, 13, -7), s.ch(e, 0, 13, -7)); feet and s.foot(p, (T(-.10), e + .02, 0, 8, heel * .3, heel))
    p.pt('knee' + q, *s.keys((T(-.06), .20, .84, z + .34), (t, .21, h, z + .42), (e, .21, h, z + .42)), w=.9)
    if hit: p.pt('shin' + q, *hit, w=.9)
    p.pt('ank' + q, *s.keys((T(-.06), .24, .46, z + .22), (t, .29, h - .40, z + .41), (e, .29, h - .40, z + .41)), w=.7 if not hit else .5); return s
