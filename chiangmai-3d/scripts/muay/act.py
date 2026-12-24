"""ภาษากำกับท่า: บอกว่าสะโพก อก มือ เท้า อยู่ตรงไหนเวลาใด แล้วให้ solve.py หามุมข้อต่อทั้งตัว

หน่วย: วินาที เมตร องศา (ร่างสูง 1.72 ม.)   แกนของแต่ละคน: x = ซ้ายของตัว, y = ขึ้น, z = ข้างหน้า   หันซ้าย = บวก, ก้ม = บวก, เอียงไปทางขวา = บวก
จุดอ้างอิงของเป้า: 'w' = พื้นที่ตอนเริ่ม, 'g' = ตำแหน่งการ์ดปกติของมือข้างนั้น, 'c' 'p' 'h' = กรอบอก สะโพก หัว, 'o.จุด' = จุดบนตัวคู่ต่อสู้, 's.จุด' = จุดบนตัวเอง
"""
import os, pickle, time
import numpy as np
import solve as S, rig as R
from solve import I, FPS

BUCKET = [48, 72, 96, 128, 160, 200, 344]
HOME = os.path.dirname(os.path.abspath(__file__))
_man = _pri = None; _fn = {}


def man():
    global _man, _pri
    if _man is None:
        f = os.environ['MUAY_MAN']
        if not os.path.exists(f):
            import cast, human as H; b = cast.CAST['heroM']['body']; P = H.body(**b); r = R.Rig(P); m = S.Man(r, P); pickle.dump(m, open(f, 'wb'))
        _man = pickle.load(open(f, 'rb')); _pri = S.load(os.path.join(HOME, 'prior.npz'))
    return _man


def fn():
    if 'f' not in _fn: man(); _fn['f'] = S.make(_man, _pri)
    return _fn['f']


def basis(ts, t, tens):
    """น้ำหนักของแต่ละจุดหลัก ณ เวลา t (เส้นโค้งผ่านทุกจุด)"""
    ts = np.asarray(ts, float); K = len(ts); Y = np.eye(K); out = np.zeros((len(t), K))
    if K == 1: out[:] = 1; return out
    h = np.diff(ts); d = np.diff(Y, axis=0) / h[:, None]; m = np.zeros((K, K))
    for k in range(1, K - 1): m[k] = (d[k - 1] * h[k] + d[k] * h[k - 1]) / (h[k] + h[k - 1])
    m *= np.asarray(tens)[:, None]; i = np.clip(np.searchsorted(ts, t, 'right') - 1, 0, K - 2); u = np.clip((t - ts[i]) / h[i], 0, 1)[:, None]; H = h[i][:, None]
    return (2 * u ** 3 - 3 * u ** 2 + 1) * Y[i] + (u ** 3 - 2 * u ** 2 + u) * H * m[i] + (-2 * u ** 3 + 3 * u ** 2) * Y[i + 1] + (u ** 3 - u ** 2) * H * m[i + 1]


def curve(ts, Y, t):
    """เส้นโค้งผ่านทุกจุดหลักโดยไม่ล้นเกินจุด (ใช้กับสะโพกและอก)"""
    ts, Y = np.asarray(ts, float), np.asarray(Y, float); K = len(ts)
    if K == 1: return np.tile(Y[0], (len(t), 1))
    h = np.diff(ts)[:, None]; d = np.diff(Y, axis=0) / h; m = np.zeros_like(Y)
    for k in range(1, K - 1):
        a, b = d[k - 1], d[k]; c = (a * h[k] + b * h[k - 1]) / (h[k] + h[k - 1]); lo = np.minimum(np.abs(a), np.abs(b)); m[k] = np.where(a * b > 0, np.clip(c, -2.6 * lo, 2.6 * lo), .25 * np.clip(c, -2 * lo, 2 * lo))
    i = np.clip(np.searchsorted(ts, t, 'right') - 1, 0, K - 2); u = np.clip((t - ts[i]) / h[i, 0], 0, 1)[:, None]; H = h[i]
    return (2 * u ** 3 - 3 * u ** 2 + 1) * Y[i] + (u ** 3 - 2 * u ** 2 + u) * H * m[i] + (-2 * u ** 3 + 3 * u ** 2) * Y[i + 1] + (u ** 3 - u ** 2) * H * m[i + 1]


def tension(keys):
    """ความตึงอัตโนมัติ: หยุดนิ่งเมื่อจุดถัดไปเป็นที่เดิม และไม่เหวี่ยงเลยเมื่อช่วงเวลาสั้นยาวต่างกันมาก"""
    ts = [k[0] for k in keys]; out = []
    for i, k in enumerate(keys):
        if len(k) > 3 and k[3] is not None: out.append(k[3]); continue
        if i in (0, len(keys) - 1): out.append(1.); continue
        a, b = ts[i] - ts[i - 1], ts[i + 1] - ts[i]; same = any(x[1].lower() == k[1].lower() and np.abs(np.subtract(x[2], k[2])).max() < .05 for x in (keys[i - 1], keys[i + 1])); out.append(0. if same else min(1., 2. * min(a, b) / max(a, b)))
    return out


# ---------------------------------------------------------------- ท่ายืนพื้นฐาน
class Stance:
    name = ''
    def __init__(s, pel, ch, L, Rr, hL, hR, palmL=(-1, -.35, -.1), palmR=(1, -.35, -.1), look=(0, 1.50, 1.6), elb=None, lie=None): s.pel, s.ch, s.L, s.R, s.hL, s.hR, s.palmL, s.palmR, s.look, s.elb = pel, ch, L, Rr, hL, hR, palmL, palmR, look, elb or {}; s.pose = None; s.lie = lie
class Book(dict):
    def __setitem__(s, k, v): v.name = k; dict.__setitem__(s, k, v)
STANCE = Book()
#                    สะโพก (x, สูงต่างจากยืนตรง, z, หัน, ก้ม, เอียง)  อก (หัน ก้ม เอียง)  เท้าซ้าย/ขวา (x, z, หัน, ยกส้น)  หมัดซ้าย/ขวา
STANCE['guard'] = Stance((.0, -.055, .0, -34, 5, 0), (-30, 9, 0), (.10, .30, -14, 0), (-.12, -.23, -46, .035), (.115, 1.49, .40), (-.10, 1.475, .225), elb=dict(L=(.215, 1.205, .20), R=(-.225, 1.17, .045)))
STANCE['stand'] = Stance((.0, -.008, .0, 0, 0, 0), (0, 0, 0), (.095, .10, 9, 0), (-.095, .08, -9, 0), (.25, .78, .06), (-.25, .78, .06), palmL=(-1, 0, -.15), palmR=(1, 0, -.15), elb=dict(L=(.25, 1.09, -.05), R=(-.25, 1.09, -.05)))
STANCE['brawl'] = Stance((.0, -.07, .0, -22, 9, 0), (-20, 13, 0), (.15, .24, 6, 0), (-.17, -.20, -34, .02), (.20, 1.28, .36), (-.21, 1.24, .27), elb=dict(L=(.27, 1.10, .10), R=(-.29, 1.06, .02)))

# กอดคอ (คนจับ / คนถูกจับ) และมึนยืนโงนเงน
STANCE['clinch'] = Stance((.0, -.03, .0, -16, 6, 0), (-10, 10, 0), (.12, .20, -8, 0), (-.14, -.14, -30, .03), (.09, 1.42, .42), (-.07, 1.44, .42), palmL=(-1, -.3, 0), palmR=(1, -.3, 0), elb=dict(L=(.20, 1.18, .32), R=(-.19, 1.18, .28)))
STANCE['bent'] = Stance((.0, -.06, -.02, -8, 16, 0), (-4, 34, 0), (.15, .12, 6, 0), (-.17, -.18, -30, .03), (.22, 1.08, .42), (-.22, 1.08, .40), palmL=(-1, 0, 0), palmR=(1, 0, 0), look=(0, .7, 1.0), elb=dict(L=(.35, 1.08, .12), R=(-.35, 1.08, .10)))
STANCE['dizzy'] = Stance((.02, -.09, .0, -8, 10, 4), (-4, 22, 6), (.16, .16, 10, 0), (-.17, -.12, -24, 0), (.27, .92, .22), (-.27, .94, .16), palmL=(-1, 0, 0), palmR=(1, 0, 0), look=(.1, .9, 1.2), elb=dict(L=(.33, 1.10, .06), R=(-.33, 1.12, .0)))

# ยกการ์ดกันแน่น / ครูถือเป้า / ชาวบ้านก้มหลบ / ยกมือยอม
STANCE['block'] = Stance((.0, -.075, -.03, -22, 8, 0), (-14, 14, 0), (.10, .28, -10, 0), (-.13, -.22, -42, .03), (.085, 1.565, .27), (-.085, 1.56, .235), palmL=(-1, -.1, -.6), palmR=(1, -.1, -.6), elb=dict(L=(.17, 1.235, .29), R=(-.18, 1.225, .22)))
STANCE['pads'] = Stance((.0, -.06, .0, -14, 6, 0), (-10, 8, 0), (.13, .20, 0, 0), (-.16, -.18, -28, .02), (.20, 1.46, .44), (-.20, 1.46, .42), palmL=(0, 0, 1), palmR=(0, 0, 1), elb=dict(L=(.31, 1.18, .20), R=(-.32, 1.18, .16)))
STANCE['padsLow'] = Stance((.0, -.17, -.02, -14, 11, 0), (-8, 19, 0), (.16, .25, 4, 0), (-.19, -.22, -28, .03), (.155, 1.13, .44), (-.155, 1.13, .42), palmL=(0, -.35, 1), palmR=(0, -.35, 1), look=(0, 1.25, 1.6), elb=dict(L=(.27, .93, .23), R=(-.28, .93, .20)))
STANCE['cower'] = Stance((.0, -.30, -.06, 0, 26, 0), (0, 52, 0), (.13, .12, 8, 0), (-.13, -.06, -10, .05), (.10, 1.22, .42), (-.10, 1.24, .40), palmL=(-.4, .3, -1), palmR=(.4, .3, -1), look=(0, .1, .9), elb=dict(L=(.24, .95, .38), R=(-.24, .95, .36)))
STANCE['yield'] = Stance((.0, -.012, .0, 0, 0, 0), (0, -2, 0), (.10, .09, 9, 0), (-.10, .07, -9, 0), (.32, 1.58, .16), (-.32, 1.58, .16), palmL=(0, 0, 1), palmR=(0, 0, 1), elb=dict(L=(.36, 1.24, .08), R=(-.36, 1.24, .08)))

# ท่านอน: หงาย คว่ำ (จบจากการล้ม)  lie = จุดอื่นที่กำหนดเพิ่ม
STANCE['supine'] = Stance((0, -.835, 0, 0, -86, 0), (3, -82, 3), None, None, (.52, .05, -.52), (-.42, .06, -.10), palmL=(0, 1, .2), palmR=(0, 1, 0), look=(.55, 1.2, -.75), lie=dict(ankL=(.17, .07, .80), ankR=(-.20, .07, .74), kneeL=(.17, .16, .42), kneeR=(-.24, .30, .38), elbL=(.44, .05, -.28), elbR=(-.32, .05, -.34)))
STANCE['prone'] = Stance((0, -.825, 0, 0, 86, 0), (-4, 84, 0), None, None, (.30, .05, .72), (-.36, .05, .62), palmL=(0, -1, 0), palmR=(0, -1, 0), look=(1.0, .10, .72), lie=dict(ankL=(.14, .08, -.82), ankR=(-.17, .08, -.80), kneeL=(.14, .06, -.44), kneeR=(-.20, .06, -.42), elbL=(.42, .05, .44), elbR=(-.42, .05, .36)))


def rotY(a): a = np.radians(a); return np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])


class Who:
    """คนหนึ่งคนในฉาก"""
    def __init__(s, act, b, stance, at=(0, 0, 0), end=None, st_end=None):
        s.a, s.b, s.st, s.at, s.R, s.st1 = act, b, STANCE[stance], np.array([at[0], 0, at[1]], float), rotY(at[2]), STANCE[st_end or stance]; s.yaw = at[2]; s.end = end or (0, 0, 0); s.k_pel = []; s.k_ch = []; s.k_look = []; s.feet = {'L': [], 'R': []}; s.hands = {'L': [], 'R': []}; s.free = {'L': [], 'R': []}
        s.wp, s.wc, s.wpel = 1., 1., 1.; s.open = [True, True]; s.nophys = []; s.pal = {'L': None, 'R': None}; s.wguard = 1.; s.lookw = 1.; s.armdown = .035; s.lift = None
    def W(s, v): return s.R @ np.asarray(v, float) + s.at
    # --- คำสั่งกำกับ
    def pel(s, *k): s.k_pel += k; return s
    def ch(s, *k): s.k_ch += k; return s
    def look(s, *k): s.k_look += k; return s
    def foot(s, q, *k): s.feet[q] += k; return s
    def hand(s, q, *k): s.hands[q] += k; return s
    def palm(s, q, *k): s.pal[q] = k; return s
    def pt(s, point, *k, w=1., ramp=.06, xyz=(1, 1, 1)): s.a.pos.append((s, point, k, w, ramp, xyz)); return s
    def aim(s, bone, axis, *k, w=1., ramp=.06): s.a.aims.append((s, bone, axis, k, w, ramp)); return s
    def ori(s, bone, *k, w=1., ramp=.06): s.a.oris.append((s, bone, k, w, ramp)); return s
    def loose(s, *iv): s.nophys += iv; return s
    def final(s, st=None):
        """ท่ายืนตอนจบในพิกัดตอนเริ่ม"""
        st = st or s.st1; e = rotY(s.end[2]); o = np.array([s.end[0], 0, s.end[1]]); f = lambda x, y, z: e @ np.array([x, y, z]) + o; return st, f, s.end[2]


class Act:
    def __init__(s, name, T, stance='guard', at=(0, 0, 0), end=None, st_end=None, vs=None, vs_at=(0, 1.1, 180), vs_end=None, vs_st_end=None, ref=None):
        s.name, s.T = name, T; s.pos, s.aims, s.oris = [], [], []; s.A = Who(s, 0, stance, at, end, st_end); s.V = Who(s, 1, vs, vs_at, vs_end, vs_st_end) if vs else None; s.who = [s.A] + ([s.V] if vs else []); s.mark = []; s.soft = []; s.gap = .02; s.fmax = 32.; s.nobody = []; s.note = {}; s.link = []
    def hit(s, t, kind='', **k): s.mark.append(dict(t=t, k=kind, **k)); return s


def order(ks):
    """เรียงตามเวลา ถ้าเวลาเดียวกัน (ห่างไม่ถึงครึ่งเฟรม) ใช้อันที่สั่งทีหลัง"""
    out = []
    for k in sorted(ks, key=lambda k: k[0]):
        if out and k[0] - out[-1][0] < .009: out[-1] = (out[-1][0], *k[1:]) if k[0] > 0 else k
        else: out.append(k)
    return out


def ramp(t, a, b, r): return np.clip((t - a) / max(r, 1e-3) + 1, 0, 1) * np.clip((b - t) / max(r, 1e-3) + 1, 0, 1)
sm = lambda u: u * u * (3 - 2 * u)


def build(a):
    m = man(); n = int(round(a.T * FPS)) + 1; T = next(b for b in BUCKET if b >= n); B = len(a.who); t = np.minimum(np.arange(T), n - 1) / FPS; mask = (np.arange(T) < n).astype(float)
    d = dict(root=np.zeros((B, T, 3)), L=np.tile(np.eye(3), (B, T, S.NB, 1, 1)), m=np.tile(mask, (B, 1))); pos = []; K = []; aims = []; O = []   # pos: (b, จุด, [(k index, phi)], w, xyz)
    def keyref(w, spec, off):
        """จุดอ้างอิง -> (คน, กระดูก หรือ -1, ระยะในกระดูก, ระยะเพิ่มในโลก)"""
        off = np.asarray(off, float)
        if spec == 'w': return (0, -1, np.zeros(3), w.W(off))
        if spec == 'e': st, f, y = w.final(); return (0, -1, np.zeros(3), w.W(f(*off)))
        if spec[0] in 'gG': q = spec[1]; b, o = (w.st if spec[0] == 'g' else w.st1).pose['g' + q]; return (w.b, b, o + off, np.zeros(3))
        if spec in 'cph': return (w.b, {'c': 3, 'p': 0, 'h': 5}[spec], off, np.zeros(3))
        z = w if spec[0] == 's' else a.who[1 - w.b]; b, o = m.pt[spec[2:]]; return (z.b, b, o, w.R @ off)
    def chan(w, point, keys, wt, rp, xyz=(1, 1, 1), at0=False):
        """keys = [(t, ref, (x,y,z)[, ความตึง[, น้ำหนัก]])]"""
        keys = order(keys); ts = [k[0] for k in keys]; ph = basis(ts, t, tension(keys)); idx = []
        for k in keys: idx.append(len(K)); K.append(keyref(w, k[1], k[2]))
        ww = np.interp(t, ts, [k[4] if len(k) > 4 else 1. for k in keys]) * wt * ramp(t, ts[0], ts[-1], rp) * mask
        b, o = point if isinstance(point, tuple) else m.pt[point]; pos.append((w.b, b, o, idx, ph, ww, np.array(xyz, float)))
    sp = np.zeros((B, T, 8, 2)); ss = np.zeros((B, T, 8)); wf = np.zeros((B, T)); wr = np.zeros((B, T)); Lr = np.tile(np.eye(3), (B, T, S.NB, 1, 1)); flen = m.o[I['toeL']][2] + .045 * m.k; fw = .035
    for w in a.who:
        st, (st1, fe, ye), b = w.st, w.final(), w.b; e0 = st.pel; e1 = (*(lambda v: (v[0], st1.pel[1], v[2]))(fe(st1.pel[0], 0, st1.pel[2])), st1.pel[3] + ye, *st1.pel[4:])
        kp = order(([(0., *e0)] if w.open[0] and not any(k[0] <= 0 for k in w.k_pel) else []) + list(w.k_pel) + ([(a.T, *e1)] if w.open[1] and not any(k[0] >= a.T - 1e-6 for k in w.k_pel) else [])); kp = [tuple(k) + (0,) * (7 - len(k)) for k in kp]
        v = curve([k[0] for k in kp], [k[1:7] for k in kp], t); d['root'][b] = (np.stack([v[:, 0], v[:, 1] + m.stand, v[:, 2]], 1)) @ w.R.T + w.at; Rp = w.R @ S.euler(v[:, 3:6]); d['L'][b, :, 0] = Rp
        if st.pose: d['L'][b, :, 1:] = st.pose['L'][1:]
        else:
            up = st.hL[1] > 1. or (st.lie and st.hL[2] > .3)
            for q, g in (('L', 1), ('R', -1)): d['L'][b, :, I['arm' + q]] = R.exp((-.75 if up else -.05, 0, g * .22)); d['L'][b, :, I['fore' + q]] = R.exp((-1.95 if up else -.15, 0, 0))
        O.append((b, 0, Rp, .55 * w.wpel * mask)); idx = []
        pos.append((b, 0, np.zeros(3), None, d['root'][b].copy(), .45 * w.wpel * mask, np.ones(3)))
        c0, c1 = st.ch, (st1.ch[0] + ye, *st1.ch[1:]); kc = order(([(0., *c0)] if w.open[0] and not any(k[0] <= 0 for k in w.k_ch) else []) + list(w.k_ch) + ([(a.T, *c1)] if w.open[1] and not any(k[0] >= a.T - 1e-6 for k in w.k_ch) else [])); kc = [tuple(k) + (0,) * (4 - len(k)) for k in kc]
        if kc: O.append((b, 3, w.R @ S.euler(curve([k[0] for k in kc], [k[1:4] for k in kc], t)), .5 * w.wc * mask))
        # มอง
        kl = list(w.k_look) or ([(0., 'o.face', (0, 0, 0))] if a.V and a.V.st else [(0., 'w', st.look), (a.T, 'w', tuple(fe(*st1.look)))])
        if w.lookw: chan(w, (5, np.zeros(3)), kl, 0., 9.); aims.append((b, 5, np.array([0, .0, 1.]), len(pos) - 1, None, .35 * w.lookw * mask))
        # มือ
        for q in 'LR':
            kh = list(w.hands[q]); g = lambda t_, e='g': (t_, e + q, (0, 0, 0))
            if st.pose is None: kh = [(0., 'w', getattr(st, 'h' + q))]
            else:
                if w.open[0] and not any(k[0] <= 0 for k in kh): kh.append(g(0.))
                if w.open[1] and not any(k[0] >= a.T - 1e-6 for k in kh): kh.append(g(a.T, 'G'))
            kh = [(k[0], k[1] + q if k[1] == 'g' else k[1], k[2], *k[3:]) for k in kh]
            if kh: chan(w, 'fist' + q, kh, .55 * w.wguard, 1.)
            pk = w.pal[q]; ax = np.array([-1., 0, 0]) if q == 'L' else np.array([1., 0, 0])
            if pk is None and st.pose is None: pk = [(0., getattr(st, 'palm' + q))]
            if pk: pk = order(pk)
            if pk: v = basis([k[0] for k in pk], t, np.ones(len(pk))) @ np.array([R.unit(np.array(k[1], float)) for k in pk]); v = R.unit(v) @ w.R.T; aims.append((b, I['hand' + q], ax, -1, v, .10 * ramp(t, pk[0][0], pk[-1][0], .08 if len(pk) > 1 else 9) * mask))
            if w.armdown and st.pose and not (st.lie or st1.lie): g_ = 1 if q == 'L' else -1; v = np.tile(R.unit(np.array([g_ * .32, -1., .18])), (T, 1)) @ w.R.T; aims.append((b, I['arm' + q], np.array([0, -1., 0]), -1, v, w.armdown * mask))
            if st.pose is None and q in st.elb: chan(w, 'elb' + q, [(0., 'w', st.elb[q])], .6, 9.)
        if st.pose is None and st.lie:
            for nm, v in st.lie.items(): chan(w, nm, [(0., 'w', v)], .5, 9.)
        # เท้า: ช่วงที่วางพื้น
        for fi, q in enumerate('LR'):
            s0, s1 = getattr(st, q) or (0, 0, 0, 0), getattr(st1, q) or (0, 0, 0, 0); p1 = fe(s1[0], 0, s1[1]); base = (s0[0], s0[1], s0[2], s0[2], s0[3], s0[3]); last = (p1[0], p1[2], s1[2] + ye, s1[2] + ye, s1[3], s1[3]); ks = []
            raw = list(w.feet[q]) or [] if st.lie else list(w.feet[q]) or ([(0., a.T * .3)] if st1.lie else [(0., a.T)] if not any(abs(x) > 1e-6 for x in w.end) and st is st1 else [(0., a.T * .3), (a.T * .6, a.T)])
            for j, k in enumerate(raw):
                r_ = base if j == 0 and len(k) == 2 else last if len(k) == 2 and j == len(raw) - 1 else None
                if r_ is None: x, z, y0 = k[2:5]; y1 = k[5] if len(k) > 5 and k[5] is not None else y0; h0 = k[6] if len(k) > 6 else 0.; h1 = k[7] if len(k) > 7 else h0; r_ = (x, z, y0, y1, h0, h1)
                ks.append((k[0], k[1], *r_))
            BA, HE, WW, SW = np.zeros((T, 3)), np.zeros((T, 3)), np.zeros(T), np.zeros(T); con = np.zeros(T); hee = np.zeros(T)
            def pose(k, u, i=None):
                y = np.radians(k[4] + (k[5] - k[4]) * sm(u)); h = k[6] + (k[7] - k[6]) * sm(u) + (w.lift[q][i] if w.lift and i is not None else 0); l = np.sqrt(max(flen ** 2 - h * h, 1e-6)); return np.array([k[2], .004, k[3]]), np.array([k[2] - np.sin(y) * l, .004 + h, k[3] - np.cos(y) * l]), h
            for i, tt in enumerate(t):
                for k in ks:
                    if k[0] - 1e-6 <= tt <= k[1] + 1e-6: BA[i], HE[i], hee[i] = pose(k, np.clip((tt - k[0]) / max(k[1] - k[0], 1e-6), 0, 1), i); WW[i] = 1; con[i] = 1; break
                else:
                    pr = [k for k in ks if k[1] < tt]; nx = [k for k in ks if k[0] > tt]
                    if pr and nx:
                        p, x = pr[-1], nx[0]; u = (tt - p[1]) / (x[0] - p[1]); b0, h0, _ = pose(p, 1.); b1, h1, _ = pose(x, 0.); s_ = sm(u); D = np.hypot(*(b1 - b0)[[0, 2]]); up = min(.10, .035 + .10 * D) * np.sin(np.pi * u) ** 1.0; BA[i] = b0 + (b1 - b0) * s_ + [0, up, 0]; HE[i] = h0 + (h1 - h0) * s_ + [0, up * 1.6 * (1 - .5 * u), 0]; SW[i] = 1
                        for f0, f1 in w.free[q]:
                            if f0 <= tt <= f1: SW[i] = 0
            BA, HE = BA @ w.R.T + w.at, HE @ w.R.T + w.at; wt = (WW * 30 + SW * .25) * mask
            for nm, X in (('ball', BA), ('heel', HE)): b_, o_ = m.pt[nm + q]; pos.append((b, b_, o_, None, X, wt, np.ones(3)))
            f = (BA - HE)[:, [0, 2]]; f = f / np.maximum(np.linalg.norm(f, axis=1, keepdims=True), 1e-6); s_ = np.stack([-f[:, 1], f[:, 0]], 1); c = con.copy()
            kk = 4 * fi; sp[b, :, kk] = HE[:, [0, 2]]; sp[b, :, kk + 1] = BA[:, [0, 2]] + s_ * fw; sp[b, :, kk + 2] = BA[:, [0, 2]] - s_ * fw; sp[b, :, kk + 3] = BA[:, [0, 2]] + f * .05; ss[b, :, kk:kk + 4] = c[:, None]; ss[b, :, kk] *= (hee < .012)
        wf[b] = mask * w.wp * (0. if st.lie and st1.lie else 1.)
        for x in w.nophys: wf[b] *= 1 - ramp(t, x[0], x[1], .05) * (x[2] if len(x) > 2 else 1)
        # ท่าเริ่มและจบเหมือนท่ายืน
        if st.pose:
            if w.open[0]: Lr[b] = st.pose['L']; wr[b] += 1.6 * np.clip(1 - t / .05, 0, 1)
            if w.open[1]: i = t > a.T * .5; Lr[b, i] = st1.pose['L']; wr[b] += 1.6 * np.clip(1 - (a.T - t) / .05, 0, 1) * i
            Lr[b, :, 0] = np.where((t > a.T * .5)[:, None, None], w.R @ rotY(ye) @ st1.pose['L'][0], w.R @ st.pose['L'][0])
    # จุดและทิศเพิ่มเติม
    for w, point, k, wt, rp, xyz in a.pos: chan(w, point, k, wt, rp, xyz)
    for w, bone, axis, k, wt, rp in a.aims:
        k = order(k)
        if isinstance(k[0][1], str): chan(w, (I[bone], np.zeros(3)), k, 0., 9.); aims.append((w.b, I[bone], np.array(axis, float), len(pos) - 1, None, wt * ramp(t, k[0][0], k[-1][0], rp) * mask))
        else: v = R.unit(basis([x[0] for x in k], t, np.ones(len(k))) @ np.array([R.unit(np.array(x[1], float)) for x in k])) @ w.R.T; aims.append((w.b, I[bone], np.array(axis, float), -1, v, wt * ramp(t, k[0][0], k[-1][0], rp) * mask))
    for w, bone, k, wt, rp in a.oris: k = order(k); O.append((w.b, I[bone], w.R @ S.euler(curve([x[0] for x in k], [x[1:4] for x in k], t)), wt * ramp(t, k[0][0], k[-1][0], rp) * mask))
    # จัดเป็นตารางขนาดคงที่
    C, NK = S.NC, S.NK; assert len(pos) <= C and len(K) + 1 <= NK and len(aims) <= S.NA, (a.name, len(pos), len(K), len(aims))
    d.update(cb=np.zeros(C, int), cn=np.zeros(C, int), co=np.zeros((C, 3)), cw=np.zeros((C, T)), cx=np.ones((C, 3)), phi=np.zeros((C, T, NK)), kb=np.zeros(NK, int), kn=-np.ones(NK, int), ko=np.zeros((NK, 3)), kw=np.zeros((NK, T, 3)))
    for i, (b, n_, o, v) in enumerate(K): d['kb'][i], d['kn'][i], d['ko'][i], d['kw'][i] = b, n_, o, v
    nk = len(K)
    for c, (b, n_, o, idx, ph, ww, xyz) in enumerate(pos):
        d['cb'][c], d['cn'][c], d['co'][c], d['cw'][c], d['cx'][c] = b, n_, o, ww, xyz
        if idx is None: assert nk < NK, 'จุดอ้างอิงเต็ม'; d['kw'][nk] = ph; d['phi'][c, :, nk] = 1; nk += 1
        else: d['phi'][c][:, idx] = ph
    A = S.NA; d.update(ab=np.zeros(A, int), an=np.zeros(A, int), aa=np.zeros((A, 3)), at=-np.ones(A, int), ad=np.zeros((A, T, 3)), aw=np.zeros((A, T)))
    for i, (b, n_, ax, at, v, ww) in enumerate(aims): d['ab'][i], d['an'][i], d['aa'][i], d['at'][i], d['aw'][i] = b, n_, ax, at, ww; d['ad'][i] = 0 if v is None else v
    NO = S.NB; d['on'] = np.arange(NO); d['oR'] = np.tile(np.eye(3), (B, T, NO, 1, 1)); d['ow'] = np.zeros((B, T, NO))
    for b, n_, X, ww in O:
        o = d['ow'][b, :, n_]; rep = ww > 0; d['oR'][b, rep, n_] = X[rep]; d['ow'][b, :, n_] = np.where(rep, ww, o)
    gr = ss.max(-1); k3 = np.array([.25, .5, .25]); ssm = np.stack([np.apply_along_axis(lambda x: np.convolve(np.pad(x, 1, 'edge'), k3, 'valid'), 0, ss[b]) for b in range(B)]) if False else ss
    two = np.minimum(ss[..., :4].max(-1), ss[..., 4:].max(-1)); dist = np.linalg.norm(sp[:, :, 1] - sp[:, :, 5], axis=-1); sy = .45 + two * dist * 3.6
    ws = np.ones((B, T)); 
    for x in a.soft: ws *= 1 - (1 - (x[2] if len(x) > 2 else .25)) * ramp(t, x[0], x[1], .03)
    wb = np.ones(T) * mask
    for x in a.nobody: wb *= 1 - ramp(t, x[0], x[1], .05) * (x[2] if len(x) > 2 else 1)
    g0 = np.minimum(np.minimum(gr[:, 1:-1], gr[:, :-2]), gr[:, 2:]); g1 = np.maximum(np.maximum(gr[:, 1:-1], gr[:, :-2]), gr[:, 2:]); edge = 1 - .75 * (g1 - g0)
    d.update(sp=sp[:, 1:-1], ss=np.maximum(np.maximum(ss[:, 1:-1], ss[:, :-2]), ss[:, 2:]), gr=g1, sy=sy[:, 1:-1], wf=wf[:, 1:-1] * edge, wr=wr, Lr=Lr, ws=ws * (.02 + .98 * mask), wp=np.stack([mask * w.wp for w in a.who]) * .055, wc=np.tile(mask, (B, 1)), wb=wb, gap=np.array(a.gap))
    for w in a.who: d['wp'][w.b] = mask * .055 * getattr(w, 'wprior', 1.)
    # จุดเป้าเทียบพื้นโลกโดยประมาณ (จุดอ้างอิงบนตัวคนใช้ท่ายืนตอนเริ่ม)
    d['cR'] = {}
    for w in a.who:
        o_ = [X for (b, n_, X, ww) in O if b == w.b and n_ == 3]; d['cR'][w.b] = o_[0] if o_ else d['L'][w.b, :, 0]
    def where(b, n_, o):
        z = a.who[b]; st = z.st.pose
        if n_ < 0: return None
        if st is None: return np.tile(d['root'][b], 1)
        W0, R0 = st['W'][0], d['L'][b, :, 0]; pr = st['root']; return d['root'][b] + np.einsum('tij,j->ti', (d['cR'][b] @ st['W'][3].T) if 3 <= n_ <= 13 else (R0 @ W0.T), st['p'][n_] + st['W'][n_] @ o - pr)
    KW = [np.tile(v, (T, 1)) if n_ < 0 and np.ndim(v) == 1 else (v if n_ < 0 else where(b, n_, o) + v) for b, n_, o, v in K]; inv = {(b, tuple(np.round(o, 6))): k for k, (b, o) in m.pt.items()}; tg = []
    for b, n_, o, idx, ph, ww, xyz in pos:
        nm = inv.get((int(n_), tuple(np.round(o, 6))))
        if nm: tg.append((b, nm, ph if idx is None else sum(ph[:, j:j + 1] * KW[i] for j, i in enumerate(idx)), ww))
    seed(a, d, tg, T); del d['cR']
    tf = lambda k, ax: np.moveaxis(d[k], ax, 0)
    for k, ax in dict(root=1, L=1, m=1, wr=1, Lr=1, wp=1, wc=1, ws=1, oR=1, ow=1, cw=1, phi=1, kw=1, ad=1, aw=1).items(): d[k] = tf(k, ax)
    d['gp'] = d['gap'] * np.ones(T); lk = np.zeros(T); 
    for x in a.link: lk = np.maximum(lk, ramp(t, x[0], x[1], .06))
    mv = lambda x: np.moveaxis(x, 1, 0); ph = dict(sp=mv(d['sp']), ss=mv(d['ss']), wf=mv(d['wf']), gr=mv(d['gr']), sy=mv(d['sy']), m=d['m'][1:-1], fm=np.full((T - 2, B), a.fmax)); d['ph'] = ph; d['lk'] = lk[1:-1] if B == 2 else np.zeros(T - 2)
    if B == 2: q = ph; d['pj'] = dict(sp=q['sp'].reshape(T - 2, 1, 16, 2), ss=q['ss'].reshape(T - 2, 1, 16), wf=q['wf'].max(1, keepdims=True), gr=q['gr'].max(1, keepdims=True), sy=np.full((T - 2, 1), 2.), m=q['m'][:, :1], fm=q['fm'][:, :1])
    else: d['pj'] = ph
    keep = S.FR + S.FX + ['ws', 'ph', 'pj', 'lk']; return {k: d[k] for k in keep}, n


@np.errstate(invalid='ignore')
def seed(a, d, tg, T):
    """ท่าเริ่มคำนวณ: วางหลังตามอก แล้วพับแขนขาสองท่อนให้ถึงเป้าแต่ละเฟรม (กันคำตอบแปลก ๆ เช่นเข่าแอ่น)"""
    m = man(); o = m.o; root, L = d['root'], d['L']; un = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
    def cur(b, pts):                                                # เป้าที่มีน้ำหนักมากสุดของกลุ่มจุดนี้ในแต่ละเฟรม
        best = np.full((T, 3), np.nan); bw = np.full(T, .04); kind = np.array([''] * T, dtype=object)
        for nm, k in pts.items():
            for (bb, p, X, w) in tg:
                if bb == b and p == nm: i = w * k > bw; best[i] = X[i]; bw[i] = (w * k)[i]; kind[i] = nm
        return best, kind
    for w in a.who:
        b, st = w.b, w.st
        if st.pose is None: continue
        W0 = L[b, :, 0]; C = d['cR'][b]; sp = np.array([R.log(x) for x in np.swapaxes(W0, 1, 2) @ C]) / 3.; E = np.array([R.exp(x) for x in sp]); W = {0: W0}; P = {0: root[b]}
        for i in (1, 2, 3): L[b, :, i] = E; W[i] = W[i - 1] @ E; P[i] = P[i - 1] + W[i - 1] @ o[i]
        for q, g in (('L', 1), ('R', -1)):
            c, u, f, h = (I[x + q] for x in ('cla', 'arm', 'fore', 'hand')); W[c] = W[3] @ L[b, :, c]; P[c] = P[3] + W[3] @ o[c]; S0 = P[c] + W[c] @ o[u]; X, _ = cur(b, {'fist' + q: 1, 'wri' + q: 1, 'palm' + q: 1}); E_, _ = cur(b, {'elb' + q: 1}); ok = ~np.isnan(X[:, 0]); eo = ~np.isnan(E_[:, 0])
            if (ok | eo).any() and st.lie is None:
                la, lb = np.linalg.norm(o[f]), np.linalg.norm(o[h]); tip = np.linalg.norm(m.pt['fist' + q][1]); X = np.where(ok[:, None], X, E_ + (W[3] @ np.array([-g * .1, .2, .1]))); D = X - S0; X = X - un(D) * tip * .9; D = X - S0; n = np.clip(np.linalg.norm(D, axis=1), .12, (la + lb) * .995); D = un(D); pole = un(W[3] @ np.array([g * .35, -1., -.25])); pole[eo] = un(E_[eo] - S0[eo]) if eo.any() else pole[eo]
                pole = un(pole - D * (pole * D).sum(1, keepdims=True)); ca = np.clip((la * la + n * n - lb * lb) / (2 * la * n), -1, 1); K = S0 + la * (D * ca[:, None] + pole * np.sqrt(1 - ca * ca)[:, None]); lo = un(S0 + D * n[:, None] - K); up = un(K - S0); z = lo - up * (lo * up).sum(1, keepdims=True); z = un(np.where(np.linalg.norm(z, axis=1, keepdims=True) > .05, z, -pole)); y = -up; U_ = np.stack([np.cross(y, z), y, z], -1); y2 = -lo; x2 = U_[..., 0]; F_ = np.stack([x2, y2, np.cross(x2, y2)], -1); v = ok | eo; L[b, v, u] = (np.swapaxes(W[c], 1, 2) @ U_)[v]; L[b, v, f] = (np.swapaxes(U_, 1, 2) @ F_)[v]
            t_, s_, ft = I['thigh' + q], I['shin' + q], I['foot' + q]; H = P[0] + W0 @ o[t_]; lt, ls = np.linalg.norm(o[s_]), np.linalg.norm(o[ft]); A_, kd = cur(b, {'heel' + q: 1, 'ank' + q: 1.2, 'sol' + q: 1.2, 'ball' + q: .9, 'inst' + q: 1.1, 'shin' + q: 1.0}); Kt, _ = cur(b, {'knee' + q: 1}); ok, ko = ~np.isnan(A_[:, 0]), ~np.isnan(Kt[:, 0])
            if not (ok | ko).any(): continue
            fwd = un(W0 @ np.array([g * .12, .12, 1.])); A_ = np.where(ok[:, None], A_, Kt + np.array([0, -ls, 0.]) - fwd * .2); up_ = np.zeros((T, 3)); up_[:, 1] = 1
            for i in range(T):
                k = kd[i][:-1] if kd[i] else ''
                if k == 'heel': A_[i] += [0, m.sole, 0]; A_[i] += fwd[i] * .04
                elif k == 'ball': A_[i] += [0, m.sole, 0]; A_[i] -= fwd[i] * m.o[I['toe' + q]][2]
                elif k == 'sol': A_[i] -= un(A_[i] - H[i]) * m.sole
                elif k == 'shin': A_[i] += un(A_[i] - H[i]) * ls * .45
            D = A_ - H; n = np.clip(np.linalg.norm(D, axis=1), .2, (lt + ls) * .998); D = un(D); pole = fwd.copy(); pole[ko] = un(Kt[ko] - H[ko]); pole = un(pole - D * (pole * D).sum(1, keepdims=True)); ca = np.clip((lt * lt + n * n - ls * ls) / (2 * lt * n), -1, 1); K = H + lt * (D * ca[:, None] + pole * np.sqrt(1 - ca * ca)[:, None]); up = un(K - H); lo = un(H + D * n[:, None] - K); z = -(lo - up * (lo * up).sum(1, keepdims=True)); z = un(np.where(np.linalg.norm(z, axis=1, keepdims=True) > .05, z, pole)); y = -up; U_ = np.stack([np.cross(y, z), y, z], -1); y2 = -lo; x2 = U_[..., 0]; F_ = np.stack([x2, y2, np.cross(x2, y2)], -1); v = ok | ko; L[b, v, t_] = (np.swapaxes(W0, 1, 2) @ U_)[v]; L[b, v, s_] = (np.swapaxes(U_, 1, 2) @ F_)[v]
        # ทำให้ท่าเริ่มเนียนตามเวลา
        k = np.array([1, 4, 6, 4, 1.]) / 16
        for i in range(1, 22):
            q = R.log; import pack; x = pack.quat(L[b, :, i]); s = np.sign((x[1:] * x[:-1]).sum(-1)); s[s == 0] = 1; x[1:] *= np.cumprod(s)[:, None]; x = np.stack([np.convolve(np.pad(x[:, j], 2, 'edge'), k, 'valid') for j in range(4)], 1); L[b, :, i] = pack.matrix(x / np.linalg.norm(x, axis=1, keepdims=True))


def lifts(a, r, d, n):
    """ส้นเท้าที่กดลงไม่ได้ (ข้อเท้างอเกินหรือขาตึง) ต้องยกขึ้นกี่เมตรในแต่ละเฟรม"""
    from scipy.ndimage import maximum_filter1d, gaussian_filter1d
    m = man(); cw = np.asarray(d['cw']); T = len(cw); out = {}; mx = 0.; cn, cb, co = np.asarray(d['cn']), np.asarray(d['cb']), np.asarray(d['co'])
    for w in a.who:
        for q in 'LR':
            b_, o_ = m.pt['heel' + q]; c = [c for c in range(S.NC) if cn[c] == b_ and cb[c] == w.b and np.allclose(co[c], o_)][0]; on = cw[:n, c] > 20; up = np.maximum(r['P'][:, c, 1] - r['tgt'][:, c, 1], 0) * 1.5
            j = [i for i in range(len(S.LB)) if S.LB[i] == I['foot' + q] and S.LA[i] == 0]; ex = np.max([np.maximum(-r['lim'][w.b][:, i], 0) for i in j], 0) if j else np.zeros(n); h = np.where(on, np.maximum(up, .20 * np.sin(np.minimum(ex * 1.35, 1.))), 0); h[h < .006] = 0; mx = max(mx, h.max())
            g = np.zeros(T); k = np.arange(n); fade = np.clip(k / 6, 0, 1) * (1 if w.st1.lie else np.clip((n - 1 - k) / 6, 0, 1)); g[:n] = np.where(on, np.minimum(gaussian_filter1d(maximum_filter1d(h, 7), 2.2), .15), 0) * fade; out[w.b, q] = g
    return out, mx


def solve(a, it=30, polish=30, log=True, start=None):
    for k in range(3):
        a = solve1(a, it if k == 0 else 10, polish, False, start); r = a.res
        if k == 2 or a.name.startswith('stance.'): break
        g, mx = lifts(a, r, r['d'], r['n'])
        if mx < .012: break
        for w in a.who: w.lift = {q: (w.lift[q] if w.lift else 0) + g[w.b, q] for q in 'LR'}
        start = r['state']
    if log: report(a); print(f"{a.name:14s} T{r['n']:3d} รอบส้น {k} ", ' '.join(f'{k}{v:.0f}' for k, v in r['E'].items() if v > .5))
    return a


def solve1(a, it=30, polish=30, log=True, start=None):
    """ก้าวใหญ่แบบคำนวณความโค้งใหม่ทุกครั้งจนใกล้คำตอบ แล้วเก็บละเอียดด้วยก้าวเล็กบนความโค้งเดิม"""
    d, n = build(a); vg, curve, full, cost, w2, w3, ex = fn(); T, B = d['root'].shape[:2]; t0 = time.time(); x0 = np.zeros((T, B, 69)); lam = 1e-2; nt = ne = small = 0
    if start is not None: d['root'], d['L'] = start
    from scipy.linalg import cho_solve_banded
    f = lambda x: (lambda c, g: (float(c), np.asarray(g, float).ravel()))(*vg(x.reshape(T, B, 69), d)); mx = lambda x: np.abs(x.reshape(T, B, 69)[..., 3:]).max(); C = None
    def move(x): x = x.reshape(T, B, 69); d['root'] = d['root'] + x[..., :3] * .12; d['L'] = d['L'] @ np.asarray(ex(x[..., 3:].reshape(T, B, S.NB, 3)))
    c, g = f(x0)
    for nt in range(it):
        H = [np.asarray(h) for h in curve(x0, d)]; ok = False
        for _ in range(8):
            C = S.band(H, w2, w3, d['ws'], lam); x = -cho_solve_banded((C, True), g * .5, check_finite=False); x *= min(1., 1. / max(mx(x), 1e-9)); c1 = float(cost(x.reshape(T, B, 69), d))
            if np.isfinite(c1) and c1 < c: ok = True; break
            lam = max(lam, 1e-4) * 6
        if not ok: break
        move(x); gain = (c - c1) / max(abs(c1), 60); lam = max(lam * .25, 1e-6); c, g = f(x0); small = small + 1 if gain < .03 else 0
        if small >= 2: break
    x = np.zeros(T * B * 69); mem = []; hs = lambda v: cho_solve_banded((C, True), v, check_finite=False) * .5
    for k in range(polish if C is not None else 0):
        q = g.copy(); al = []
        for s_, y_, r_ in reversed(mem): a_ = r_ * (s_ @ q); al.append(a_); q -= a_ * y_
        q = hs(q)
        for (s_, y_, r_), a_ in zip(mem, reversed(al)): q += s_ * (a_ - r_ * (y_ @ q))
        p = -q; p *= min(1., .5 / max(mx(p), 1e-9)); st = 1.; gp = g @ p; ok = False
        if gp >= 0: break
        for _ in range(7):
            c1, g1 = f(x + st * p); ne += 1
            if np.isfinite(c1) and c1 < c + 1e-4 * st * gp: ok = True; break
            st *= .35
        if not ok: break
        y = g1 - g; s1 = st * p; sy = s1 @ y
        if sy > 1e-9: mem = (mem + [(s1, y, 1 / sy)])[-8:]
        x += s1; e = c - c1; c, g = c1, g1
        if e < 4e-4 * max(abs(c), 60) and k > 4: break
    move(x)
    E, (p, W, L, root, P, tgt, lim, *_), bi = full(x0, d); sw = lambda x: np.moveaxis(np.asarray(x)[:n], 1, 0); r = a.res = dict(root=sw(root), L=sw(L), p=sw(p), W=sw(W), P=np.asarray(P)[:n], tgt=np.asarray(tgt)[:n], lim=sw(lim), bal=np.asarray(bi)[:n - 2], d=d, E={k: float(v) for k, v in E.items()}, n=n, state=(d['root'], d['L']))
    if log: report(a); print(f'{a.name:14s} T{n:3d}/{T} รอบ {nt + 1:2d}/{ne:3d} {time.time() - t0:4.1f}วิ รวม {c:6.0f} ', ' '.join(f'{k}{v:.0f}' for k, v in r['E'].items() if v > .5))
    return a


# --- รายงาน
def report(a):
    """ความคลาดเคลื่อน: จุดเป้าสำคัญ (ซม.) เท้าไถล (ซม.) ข้อต่อเกิน (องศา)"""
    r, d, n = a.res, a.res['d'], a.res['n']; m = man(); out = []; nm = {(b, tuple(np.round(o, 5))): k for k, (b, o) in m.pt.items()}; cw = np.asarray(d['cw'])[:n]; e = np.linalg.norm((r['P'] - r['tgt']) * np.asarray(d['cx']), axis=2) * 100
    sl = e * (cw > 20); i, c = np.unravel_index(sl.argmax(), sl.shape); slip = float(sl[i, c]); at = f"({'AV'[int(d['cb'][c])]}.{nm.get((int(d['cn'][c]), tuple(np.round(d['co'][c], 5))), '?')}@{i / FPS:.2f})" if slip > 1 else ''
    for c in range(S.NC):
        w = cw[:, c]
        if .5 <= w.max() < 20: i = int((e[:, c] * w).argmax()); k = nm.get((int(d['cn'][c]), tuple(np.round(d['co'][c], 5))), R.BONES[int(d['cn'][c])]); (out.append(f"{'AV'[int(d['cb'][c])]}.{k}:{e[i, c]:.0f}@{i / FPS:.2f}") if e[i, c] > 3 else None)
    q = np.abs(r['lim']); b, i, l = np.unravel_index(q.argmax(), q.shape); w = f"({'AV'[b]}.{R.BONES[S.LB[l]]}{'xyz'[S.LA[l]]}@{i / FPS:.2f})" if q.max() > .07 else ''
    print(f"  {a.name}: ไถล {slip:.1f}{at} ซม. ข้อเกิน {np.degrees(q.max()):.1f}{w} ", ' '.join(out)); return a


def ready(*names):
    """หาท่ายืนพื้นฐานก่อน (เก็บไว้ใช้ซ้ำ)"""
    m = man(); cf = os.path.join(os.path.dirname(os.environ['MUAY_MAN']), 'stance.pkl'); C = pickle.load(open(cf, 'rb')) if os.path.exists(cf) else {}
    for n in names or STANCE:
        s = STANCE[n]; key = repr({k: v for k, v in vars(s).items() if k != 'pose'})
        if s.pose: continue
        if C.get(n, (0,))[0] == key: s.pose = C[n][1]; continue
        a = Act('stance.' + n, .3, n); a.A.wguard = 2.; solve(a); r = a.res; i = 9; L = r['L'][0, i]; W, p = r['W'][0, i], r['p'][0, i]; c = {}
        for q in 'LR': b, o = m.pt['fist' + q]; x = p[b] + W[b] @ o; c['g' + q] = (3, W[3].T @ (x - p[3]))
        s.pose = dict(L=L, root=r['root'][0, i], p=p, W=W, **c); C[n] = (key, s.pose); pickle.dump(C, open(cf, 'wb'))
