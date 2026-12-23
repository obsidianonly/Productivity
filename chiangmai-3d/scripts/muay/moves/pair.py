"""ส่วนที่ใช้ร่วมกันของท่าคู่: ผู้ร้ายออกอาวุธเข้ามา และการล้มแบบต่าง ๆ (พิกัดเป็นของคนนั้นเอง: z = ข้างหน้าเขา)"""
from act import Act


def duel(name, T, D=1.12, end=(0, 0, 0), lie='supine', fall=(0, -.6, 0), st='brawl', me='guard', me_end='guard'):
    return Act(name, T, me, end=end, st_end=me_end, vs=st, vs_at=(0, D, 180), vs_end=fall, vs_st_end=lie)


def jab(v, t=.20, hold=.12, go=.22, D=1.12, y=1.50, x=.02, rel=None):
    """ชกซ้ายตรงเข้าหน้า แล้วค้างแขนไว้ (จังหวะที่โดนหลบหรือปัด)"""
    v.pel((.07, 0, -.08, .02, -24, 10, 0), (t, .02, -.09, go, -44, 13, 0), (t + hold, .02, -.09, go + .03, -46, 14, 0)).ch((.07, -14, 13, 0), (t, -58, 16, -4), (t + hold, -60, 17, -4))
    v.foot('L', (0, .02), (t - .04, t + hold + .02, .15, .24 + go, 4)).hand('L', (.06, 'g', (0, .03, -.04)), (t, 'w', (x, y, D - .10)), (t + hold, 'w', (x, y - .02, D - .10))).hand('R', (.06, 'g', (0, 0, 0)), (t, 'g', (.02, .06, -.04)), (t + hold, 'g', (.02, .06, -.04))).palm('L', (.04, (-1, -.35, -.1)), (t - .02, (-.1, -1, 0)), (t + hold, (-.1, -1, 0)))
    v.foot('R', (0, rel or t + hold + .06, -.17, -.20, -34, -18, .02, .10)); return (.02, go + .03, -46)


def kick(v, t=.34, h=1.02, D=1.12, x=.02, tgt=None, through=True, z=None, lean=-10):
    """เตะเหวี่ยงขวา; tgt = จุดบนตัวคู่ต่อสู้ที่แข้งไปถึง (ไม่ใส่ = ลอยผ่านที่ความสูง h)"""
    s = t / .335; z = z or D - .30; hp = (h - 1.0) * .04
    v.pel((.12 * s, .05, -.06, .06, -20, 8, 0), (.24 * s, .08, hp, .12, 24, lean * .2, 6), (t, .08, hp + .01, .13, 78, lean, 14)).ch((.12 * s, -18, 11, 0), (.24 * s, -2, 4, 6), (t, 40, lean * .5 + 4, 16))
    v.foot('R', (0, .13 * s)); v.free['R'].append((.13 * s, 99)); v.hand('R', (.12 * s, 'g', (0, 0, 0)), (t, 'c', (-.42, -.22, -.05))).hand('L', (.12 * s, 'g', (0, 0, 0)), (t, 'g', (-.02, .10, -.12)))
    ks = [(.22 * s, 'w', (-.28, .30 + .24 * h, .18)), (t, *(tgt or ('w', (x, h, z))))]
    if through: ks.append((t + .09, 'w', (x + .34, h + .02, z - .08)))
    v.pt('shinR', *ks, w=1.1).aim('footR', (0, -.2, 1), (.30 * s, (.75, -.05, .65)), (t + (.09 if through else 0), (1, -.1, .1)), w=.1); v.fk = ks


def back(v, t0, x, z, yaw, hard=1., dt=.74, up=.0, tilt=0, hands=True, fold=0):
    """หงายหลังล้ม: เริ่มโดนที่ t0 ตรงจุด (x,z,yaw) แล้วไปนอนหงายที่ v.end"""
    ex, ez, ey = v.end; k = dt / .74; mx = lambda a, b, u: a + (b - a) * u; T = lambda s: t0 + s * k
    v.pel((T(.10), mx(x, ex, .10), -.03 + up, mx(z, ez, .14), mx(yaw, ey, .15), -14 * hard, tilt), (T(.26), mx(x, ex, .38), -.13 + up, mx(z, ez, .42), mx(yaw, ey, .40), -34 * hard, tilt), (T(.44), mx(x, ex, .70), -.46 + up * .5, mx(z, ez, .72), mx(yaw, ey, .70), -62, tilt * .6), (T(.58), mx(x, ex, .92), -.77, mx(z, ez, .92), mx(yaw, ey, .92), -80, 0), (T(.70), ex, -.825, ez, ey, -86, 0))
    v.ch((T(.08), mx(yaw, ey, .10), -22 * hard, tilt), (T(.26), mx(yaw, ey, .4), -42 * hard, tilt), (T(.44), mx(yaw, ey, .7), -56, tilt * .6), (T(.58), mx(yaw, ey, .92), -70, 0), (T(.70), ey + 3, -80, 2))
    if fold:                                                        # โดนลำตัว: งอตัวก่อนแล้วจึงหงาย
        v.pel((T(.10), mx(x, ex, .10), -.03 + up, mx(z, ez, .16), mx(yaw, ey, .15), 8, tilt), (T(.26), mx(x, ex, .38), -.12 + up, mx(z, ez, .44), mx(yaw, ey, .40), -12, tilt), (T(.44), mx(x, ex, .70), -.42 + up * .5, mx(z, ez, .74), mx(yaw, ey, .70), -40, tilt * .6)).ch((T(.08), mx(yaw, ey, .10), fold, tilt), (T(.26), mx(yaw, ey, .4), fold * .55, tilt), (T(.44), mx(yaw, ey, .7), -22, 0))
        v.hand('L', (T(.12), 'c', (.22, -.12, .48)), (T(.32), 'c', (.36, .0, .40)), (T(.54), 'c', (.46, -.04, .02))).hand('R', (T(.12), 'c', (-.22, -.12, .48)), (T(.32), 'c', (-.36, .0, .40)), (T(.54), 'c', (-.46, -.06, .0))); hands = False
    if hands: v.hand('L', (T(.12), 'c', (.44, .10, .26)), (T(.32), 'c', (.50, .16, .20)), (T(.52), 'c', (.48, .02, -.08))).hand('R', (T(.12), 'c', (-.42, .06, .28)), (T(.32), 'c', (-.50, .14, .16)), (T(.52), 'c', (-.46, -.06, -.08)))
    v.look((0, 'o.face', (0, 0, 0)), (t0, 'o.face', (0, 0, 0)), (T(.10), 'w', (x, .7 if fold else 2.7, z + .5)), (T(.40), 'w', (ex, 1.2 if fold else 2.4, z)), (T(.62), 'w', (ex, 2.2, ez - .1)), (v.a.T, 'e', (.55, 1.2, -.75))); v.loose((t0 + .02, v.a.T)); v.free['L'].append((t0 + .08, 99)); v.free['R'].append((t0 + .08, 99)); land(v, T(.60))


def front(v, t0, x, z, yaw, dt=.80, bend=14, knees=True, hands=True):
    """เข่าทรุดแล้วล้มคว่ำไปนอนที่ v.end"""
    ex, ez, ey = v.end; k = dt / .80; mx = lambda a, b, u: a + (b - a) * u; T = lambda s: t0 + s * k
    v.pel((T(.12), mx(x, ex, .10), -.12, mx(z, ez, .08), mx(yaw, ey, .15), bend, 0), (T(.30), mx(x, ex, .32), -.36, mx(z, ez, .24), mx(yaw, ey, .45), 16, 0), (T(.46), mx(x, ex, .60), -.52, mx(z, ez, .52), mx(yaw, ey, .78), 38, 0), (T(.62), mx(x, ex, .88), -.74, mx(z, ez, .84), mx(yaw, ey, .95), 70, 0), (T(.74), ex, -.815, ez, ey, 85, 0))
    v.ch((T(.12), mx(yaw, ey, .12), bend + 22, 0), (T(.30), mx(yaw, ey, .45), 34, 0), (T(.46), mx(yaw, ey, .78), 52, 0), (T(.62), mx(yaw, ey, .95), 78, 0), (T(.74), ey - 4, 84, 0))
    if knees:
        import numpy as np; y = np.radians(mx(yaw, ey, .5)); f = np.array([np.sin(y), np.cos(y)]); l = np.array([np.cos(y), -np.sin(y)]); c = np.array([mx(x, ex, .34), mx(z, ez, .28)]) + f * .20
        for q, g in (('L', .13), ('R', -.13)): e = c + l * g; v.pt('knee' + q, (T(.28), 'w', (e[0], .055, e[1])), (T(.48), 'w', (e[0], .055, e[1])), w=.9)
    if hands: v.hand('L', (T(.16), 'c', (.22, -.16, .28)), (T(.36), 'c', (.30, .02, .40)), (T(.56), 'e', (.30, .06, .72))).hand('R', (T(.16), 'c', (-.20, -.18, .26)), (T(.36), 'c', (-.30, .0, .38)), (T(.56), 'e', (-.36, .06, .62)))
    v.look((0, 'o.face', (0, 0, 0)), (t0, 'o.face', (0, 0, 0)), (T(.30), 'e', (0, .5, .9)), (T(.60), 'e', (.5, .1, .9)), (v.a.T, 'e', (1., .10, .72))); v.loose((t0 + .04, v.a.T)); v.free['L'].append((t0 + .16, 99)); v.free['R'].append((t0 + .16, 99)); land(v, T(.66), 1)


def land(v, t, prone=0):
    """หลังถึงพื้น เท้าและมือวางตามท่านอน"""
    P = dict(ankL=(.14, .08, -.82), ankR=(-.17, .08, -.80)) if prone else dict(ankL=(.17, .07, .80), ankR=(-.20, .07, .74))
    for k, p in P.items(): v.pt(k, (min(t + .10, v.a.T - .05), 'e', p), (v.a.T, 'e', p), w=.5, ramp=.10)


def feet(v, L=None, R=None):
    if L: v.foot('L', *L)
    if R: v.foot('R', *R)


def step(p, q, *k):
    """เท้า: รายการช่วงที่วางพื้น"""
    p.foot(q, *k)
