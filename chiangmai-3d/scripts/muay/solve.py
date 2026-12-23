"""ตัวคำนวณการเคลื่อนไหว: หามุมข้อต่อทั้งตัวทุกเฟรมที่ทำตามท่าที่กำหนด และยังถูกกฎร่างกายคน

สิ่งที่ปรับพร้อมกัน: มือ เท้า เข่า ศอก ไปถึงจุดที่กำหนดตามเวลา, เท้าที่ยืนไม่ไถล, จุดศูนย์แรงอยู่บนเท้าที่รับน้ำหนัก, ตอนลอยตัวตกตามแรงโน้มถ่วง,
ข้อต่อไม่เกินช่วงของคน, ท่าใกล้เคียงกับท่าที่เคยจับจากคนจริง, ร่างกายไม่ทะลุกัน และเปลี่ยนความเร็วอย่างนุ่มนวล
"""
import os, pickle
import numpy as np
import jax, jax.numpy as jnp
import rig as R
jax.config.update('jax_enable_x64', True)
if os.environ.get('MUAY_JAX'): jax.config.update('jax_compilation_cache_dir', os.environ['MUAY_JAX']); jax.config.update('jax_persistent_cache_min_compile_time_secs', .5)
I, NB, PAR = R.I, R.NB, R.PARENT; FPS = 60; G_ = 9.81; H0 = 1.72


# ---------------------------------------------------------------- ร่างมาตรฐานสูง 1.72 ม. และจุดบนผิวกาย
class Man:
    def __init__(s, rig, P):
        k = s.k = H0 / rig.height; s.o = rig.o * k; s.stand, s.sole, s.ball, s.leg = rig.stand * k, rig.sole * k, rig.ball * k, rig.leg * k; V = P[:13380]; W = R.skin_weights(rig, P)[:13380]; s.pt = {}
        def surf(n, frm, d, near=.022, lim=None):
            """จุดบนผิวจากกระดูก n ออกไปทางทิศ d เริ่มที่ frm (หน่วยร่างจริง)"""
            i = I[n]; q = (V - rig.J[i]) @ rig.B[i]; d = R.unit(np.array(d, float)); e = q - np.array(frm, float); a = e @ d; r = np.linalg.norm(e - a[:, None] * d, axis=1); m = (r < near) & (a > 0) & (a < (lim or .30)); return (np.array(frm) + d * a[m].max()) if m.any() else np.array(frm, float)
        add = lambda nm, b, v: s.pt.__setitem__(nm, (I[b], np.asarray(v, float) * k))
        top = rig.tip['head'][1]
        for nm, b, f, d in (('face', 'head', (0, .055, 0), (0, 0, 1)), ('chin', 'head', (0, -.005, 0), (0, -.35, 1)), ('crown', 'head', (0, .1, 0), (0, 1, 0)), ('nape', 'head', (0, .02, 0), (0, 0, -1)), ('stern', 'chest', (0, .04, 0), (0, 0, 1)), ('backU', 'chest', (0, .02, 0), (0, 0, -1)),
                            ('solar', 'spine2', (0, .02, 0), (0, 0, 1)), ('belly', 'spine1', (0, 0, 0), (0, 0, 1)), ('backL', 'spine2', (0, 0, 0), (0, 0, -1)), ('butt', 'hips', (0, -.05, 0), (0, 0, -1))): add(nm, b, surf(b, f, d))
        for q, g in (('L', 1), ('R', -1)):
            for nm, b, f, d in (('jaw', 'head', (0, .01, .035), (g, 0, .55)), ('tem', 'head', (0, .085, .03), (g, 0, .1)), ('neck', 'neck', (0, .03, 0), (g, 0, 0)), ('rib', 'spine2', (0, .03, .03), (g, 0, .25)), ('flank', 'spine1', (0, .0, .02), (g, 0, .2)), ('hip', 'hips', (0, 0, 0), (g, 0, 0)),
                                ('pec', 'chest', (g * .09, .03, 0), (0, 0, 1))): add(nm + q, b, surf(b, f, d))
            L = lambda b: np.linalg.norm(rig.o[I[b + q]]); ua, fa, th, sh = L('fore'), L('hand'), L('shin'), L('foot')
            add('sho' + q, 'arm' + q, surf('arm' + q, (0, 0, 0), (g * .8, .7, 0), .03)); add('bic' + q, 'arm' + q, surf('arm' + q, (0, -ua * .55, 0), (0, 0, 1))); add('tri' + q, 'arm' + q, surf('arm' + q, (0, -ua * .55, 0), (0, 0, -1)))
            add('elb' + q, 'fore' + q, (0, .030, -.030)); add('foreO' + q, 'fore' + q, (g * .02, -fa * .5, -.035)); add('foreI' + q, 'fore' + q, (0, -fa * .5, .035)); add('wri' + q, 'hand' + q, (0, 0, 0)); kn = rig.tip['hand' + q]; add('fist' + q, 'hand' + q, (kn[0], kn[1] - .018, kn[2])); add('palm' + q, 'hand' + q, (-g * .028, kn[1] * .75, 0))
            for nm, x, z in (('thiO', g, 0), ('thiI', -g, 0), ('thiF', 0, 1), ('thiB', 0, -1)): add(nm + q, 'thigh' + q, surf('thigh' + q, (0, -th * .62, 0), (x, 0, z)))
            add('knee' + q, 'shin' + q, surf('shin' + q, (0, .015, 0), (0, .15, 1))); add('kneeB' + q, 'shin' + q, surf('shin' + q, (0, 0, 0), (0, 0, -1))); add('shin' + q, 'shin' + q, surf('shin' + q, (0, -sh * .55, 0), (0, 0, 1))); add('shinU' + q, 'shin' + q, surf('shin' + q, (0, -sh * .28, 0), (0, 0, 1))); add('calf' + q, 'shin' + q, surf('shin' + q, (0, -sh * .35, 0), (0, 0, -1)))
            t = rig.o[I['toe' + q]]; add('ank' + q, 'foot' + q, (0, 0, 0)); add('heel' + q, 'foot' + q, (0, -rig.sole + .004, -.045)); add('inst' + q, 'foot' + q, surf('foot' + q, (0, t[1] * .6, t[2] * .55), (0, 1, .1))); add('sol' + q, 'foot' + q, (0, -rig.sole + .004, t[2] * .5)); add('ball' + q, 'toe' + q, (0, -rig.ball + .004, 0)); add('toe' + q, 'toe' + q, (0, -rig.ball + .008, .055))
        s.names = list(s.pt); s.pb = np.array([s.pt[n][0] for n in s.names]); s.po = np.array([s.pt[n][1] for n in s.names]); s.pi = {n: i for i, n in enumerate(s.names)}
        # จุดมวล
        b, o, m = [], [], []; tot = sum(R.MASS.values())
        for n, w in R.MASS.items():
            q = n[-1]; c = n[:-1]; w = w / tot
            if n in ('hips', 'spine1', 'spine2', 'chest'): h = {'hips': -.03, 'spine1': .04, 'spine2': .06, 'chest': .07}[n]; r = {'hips': .10, 'spine1': .085, 'spine2': .09, 'chest': .105}[n]; P4 = [(r, h, 0), (-r, h, 0), (0, h, r * .8), (0, h, -r * .8)]
            elif n == 'head': P4 = [(0, .03, .03), (0, .15, 0)]
            elif n == 'neck': P4 = [(0, .04, 0)]
            elif c == 'cla': P4 = [(0, 0, 0)]
            elif c in ('hand', 'toe'): P4 = [tuple(rig.tip[n] * .6)]
            elif c == 'foot': P4 = [(0, -.04, .03)]
            else: L = np.linalg.norm(rig.o[i]) if (i := {'arm': I.get('fore' + q), 'fore': I.get('hand' + q), 'thigh': I.get('shin' + q), 'shin': I.get('foot' + q)}[c]) else 0; P4 = [(0, -L * .15, 0), (0, -L * .72, 0)]
            for p in P4: b.append(I[n]); o.append(np.array(p) * k); m.append(w / len(P4))
        s.mb, s.mo, s.mm = np.array(b), np.array(o), np.array(m)
        # ทรงกลมสำหรับกันร่างกายทะลุกัน
        S = [('head', (0, .09, .02), .098), ('neck', (0, .03, 0), .058), ('chest', (.075, .02, .01), .098), ('chest', (-.075, .02, .01), .098), ('spine2', (.055, .02, .015), .105), ('spine2', (-.055, .02, .015), .105), ('spine1', (.05, 0, .01), .10), ('spine1', (-.05, 0, .01), .10), ('hips', (.07, -.02, 0), .108), ('hips', (-.07, -.02, 0), .108)]
        for q in 'LR':
            L = lambda b: np.linalg.norm(rig.o[I[b + q]]); ua, fa, th, sh = L('fore'), L('hand'), L('shin'), L('foot')
            S += [('arm' + q, (0, -ua * .3, 0), .052), ('arm' + q, (0, -ua * .8, 0), .044), ('fore' + q, (0, -fa * .25, 0), .043), ('fore' + q, (0, -fa * .75, 0), .032), ('hand' + q, tuple(rig.tip['hand' + q] * .7), .042), ('thigh' + q, (0, -th * .25, 0), .086), ('thigh' + q, (0, -th * .55, 0), .076), ('thigh' + q, (0, -th * .88, 0), .062), ('shin' + q, (0, -sh * .22, -.008), .056), ('shin' + q, (0, -sh * .5, -.008), .050), ('shin' + q, (0, -sh * .82, 0), .038), ('foot' + q, (0, -.045, 0), .04), ('foot' + q, (0, -.055, .085), .034)]
        s.sb = np.array([I[a] for a, _, _ in S]); s.so = np.array([o for _, o, _ in S]) * k; s.sr = np.array([r for *_, r in S]) * k
        grp = lambda b: 0 if b < 4 else 1 if b < 6 else 2 if b < 10 else 3 if b < 14 else 4 if b < 18 else 5; g = np.array([grp(b) for b in s.sb]); pr = []
        for i in range(len(S)):
            for j in range(i + 1, len(S)):
                a, b = s.sb[i], s.sb[j]
                if g[i] == g[j]: continue
                if {g[i], g[j]} == {0, 1}: continue
                n1, n2 = R.BONES[a], R.BONES[b]
                if any(x.startswith('arm') for x in (n1, n2)) and {g[i], g[j]} & {0, 1}: continue
                if any(x.startswith('thigh') for x in (n1, n2)) and 0 in (g[i], g[j]): continue
                if n1.startswith('thigh') and n2.startswith('thigh') and i % 13 != j % 13 and False: continue
                pr.append((i, j))
        s.pairs = np.array(pr)


def load(path):
    z = np.load(path); return dict(mu=jnp.array(z['mu']), P=jnp.array(z['P']), c=jnp.array(z['c']))
PJ = np.array([1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 14, 15, 16, 18, 19, 20])


# ---------------------------------------------------------------- ฟังก์ชันมุมหมุน
def jexp(v):
    a2 = jnp.sum(v * v, -1); a = jnp.sqrt(a2 + 1e-12); s = jnp.where(a2 < 1e-8, 1 - a2 / 6, jnp.sin(a) / a); c = jnp.where(a2 < 1e-8, .5 - a2 / 24, (1 - jnp.cos(a)) / jnp.maximum(a2, 1e-12)); x, y, z = v[..., 0], v[..., 1], v[..., 2]
    return jnp.stack([1 - c * (y * y + z * z), c * x * y - s * z, c * x * z + s * y, c * x * y + s * z, 1 - c * (x * x + z * z), c * y * z - s * x, c * x * z - s * y, c * y * z + s * x, 1 - c * (x * x + y * y)], -1).reshape(v.shape[:-1] + (3, 3))


def jlog(M):
    v = jnp.stack([M[..., 2, 1] - M[..., 1, 2], M[..., 0, 2] - M[..., 2, 0], M[..., 1, 0] - M[..., 0, 1]], -1) * .5; c = (M[..., 0, 0] + M[..., 1, 1] + M[..., 2, 2] - 1) * .5; s = jnp.sqrt(jnp.sum(v * v, -1) + 1e-12); a = jnp.arctan2(s, c); return v * (a / s)[..., None]


def euler(e):
    """(หันซ้าย, ก้ม, เอียงซ้ายลง) องศา -> มุมหมุน  Ry(yaw) Rx(pitch) Rz(roll)  ก้มหน้า = บวก, เอียงไปทางขวาของตัว = บวก"""
    y, p, r = np.moveaxis(np.radians(np.asarray(e, float)), -1, 0); cy, sy, cp, sp, cr, sr = np.cos(y), np.sin(y), np.cos(p), np.sin(p), np.cos(r), np.sin(r); O, E_ = np.zeros_like(y), np.ones_like(y); M = lambda *a: np.stack(a, -1).reshape(y.shape + (3, 3))
    return M(cy, O, sy, O, E_, O, -sy, O, cy) @ M(E_, O, O, O, cp, -sp, O, sp, cp) @ M(cr, -sr, O, sr, cr, O, O, O, E_)


# ---------------------------------------------------------------- ขีดจำกัดข้อต่อ: (กระดูก, แกน, ต่ำสุด, สูงสุด) องศา
LIM = []
for q, g in (('L', 1), ('R', -1)):
    m = lambda lo, hi: (lo, hi) if g > 0 else (-hi, -lo)
    LIM += [('fore' + q, 0, -148, 2), ('fore' + q, 1, *m(-12, 12)), ('fore' + q, 2, *m(-9, 9)), ('hand' + q, 0, -28, 28), ('hand' + q, 1, -88, 88), ('hand' + q, 2, -42, 42), ('shin' + q, 0, 0, 146), ('shin' + q, 1, -14, 14), ('shin' + q, 2, -6, 6),
            ('foot' + q, 0, -28, 52), ('foot' + q, 1, -22, 22), ('foot' + q, 2, -22, 22), ('toe' + q, 0, -58, 18), ('toe' + q, 1, -4, 4), ('toe' + q, 2, -4, 4), ('cla' + q, 0, -14, 14), ('cla' + q, 1, *m(-32, 22)), ('cla' + q, 2, *m(-8, 34))]
for b, a in (('spine1', (24, 14, 14)), ('spine2', (22, 16, 14)), ('chest', (18, 18, 12)), ('neck', (28, 34, 20)), ('head', (30, 42, 22))): LIM += [(b, i, -a[i], a[i]) for i in range(3)]
LB = np.array([I[l[0]] for l in LIM]); LA = np.array([l[1] for l in LIM]); L0 = np.radians([l[2] for l in LIM]); L1 = np.radians([l[3] for l in LIM])
WS = np.ones(NB) * .5                                         # น้ำหนักความนุ่มของแต่ละข้อ (ข้อหนักเปลี่ยนความเร็วยากกว่า)
for n, w in dict(hips=3.2, spine1=2.4, spine2=2.4, chest=2.2, neck=1.3, head=1.3, cla=1.5, arm=.75, fore=.42, hand=.55, thigh=1.2, shin=.62, foot=.5, toe=.4).items():
    for i, b in enumerate(R.BONES):
        if b == n or b[:-1] == n: WS[i] = w
NC, NK, NA, NG = 44, 150, 18, 24                                # จำนวนสูงสุดของช่องเป้า จุดอ้างอิง ทิศเล็ง ทิศทดสอบฐาน
FR = ['L', 'root', 'm', 'cw', 'phi', 'kw', 'ad', 'aw', 'oR', 'ow', 'wr', 'Lr', 'wp', 'wc', 'wb', 'gp']  # ข้อมูลที่เปลี่ยนตามเฟรม (แกนเวลาอยู่หน้าสุด)
FX = ['cb', 'cn', 'co', 'cx', 'kb', 'kn', 'ko', 'ab', 'an', 'aa', 'at', 'on']


def make(man, pri):
    """คืนฟังก์ชัน (ค่าใช้จ่าย+ความชัน, ชิ้นส่วนเมทริกซ์ความโค้ง, รายละเอียด) คอมไพล์ครั้งเดียวต่อขนาด"""
    o = jnp.array(man.o); mb, mo, mm = map(jnp.array, (man.mb, man.mo, man.mm)); sb, so, sr = map(jnp.array, (man.sb, man.so, man.sr)); pa, pb = man.pairs.T; ang = np.arange(NG) * 2 * np.pi / NG; U = jnp.array(np.stack([np.cos(ang), np.sin(ang)], 1)); rs = sr[pa] + sr[pb]; TW = jnp.array([I['armL'], I['armR'], I['thighL'], I['thighR']]); TM = jnp.array([1.5, 1.5, .85, .85]); rt = jnp.sqrt; hg = lambda x, s: s * jax.nn.softplus(x / s)                    # ขอบนุ่ม: เริ่มออกแรงก่อนถึงขีดจำกัดเล็กน้อย

    LK = jnp.einsum('kij,kil->kjl', pri['P'], pri['P']).astype(jnp.float32)

    def fk(root, L):                                              # (B,3), (B,22,3,3)
        W = [L[:, 0]]; p = [root]
        for i in range(1, NB): a = PAR[i]; W.append(W[a] @ L[:, i]); p.append(p[a] + W[a] @ o[i])
        return jnp.stack(p, 1), jnp.stack(W, 1)

    def state(x, f): return f['root'] + x[:, :3] * .12, f['L'] @ jexp(x[:, 3:].reshape(-1, NB, 3))
    def points(p, W): return p[:, mb] + jnp.einsum('bsij,sj->bsi', W[:, mb], mo)

    def frame(x, f, d):
        """ส่วนที่คิดเฟรมต่อเฟรม -> (เวกเตอร์คลาดเคลื่อน, จุดมวล, ค่าความเป็นธรรมชาติ)"""
        root, L = state(x, f); p, W = fk(root, L); B = p.shape[0]; at = lambda b, n, off: p[b, n] + jnp.einsum('kij,kj->ki', W[b, n], off); R_ = {}
        ref = jnp.where(d['kn'][:, None] >= 0, at(d['kb'], jnp.maximum(d['kn'], 0), d['ko']), 0.) + f['kw']; P = at(d['cb'], d['cn'], d['co']); tgt = f['phi'] @ ref; R_['pos'] = (P - tgt) * d['cx'] * rt(f['cw'] * 1e4)[:, None]
        X = W[d['ab'], d['an']]; ax = jnp.einsum('aij,aj->ai', X, d['aa']); q = tgt[d['at']] - p[d['ab'], d['an']]; dirn = jnp.where(d['at'][:, None] >= 0, q / rt(jnp.sum(q * q, -1, keepdims=True) + 1e-6), f['ad']); R_['aim'] = (ax - dirn) * rt(f['aw'] * 330)[:, None]
        R_['ori'] = (W[:, d['on']] - f['oR']) * rt(f['ow'] * 165)[..., None, None]
        v = jlog(L); l = v[:, LB, LA]; ex = hg(l - L1, .012) - hg(L0 - l, .012); R_['lim'] = ex * rt(f['m'] * 900)[:, None]; tw = v[:, TW, 1]; R_['twist'] = (hg(tw - TM, .03) - hg(-tw - TM, .03)) * rt(f['m'] * 300)[:, None]
        c = p[:, sb] + jnp.einsum('bsij,sj->bsi', W[:, sb], so); R_['floor'] = hg(sr * .92 - .014 - c[..., 1], .003) * rt(f['m'] * 4e4)[:, None]; q = c[:, pa] - c[:, pb]; R_['self'] = rt(jnp.stack([jax.ops.segment_sum(hg(rs - .015 - rt(jnp.sum(q[b] * q[b], -1) + 1e-9), .004) ** 2, pa, len(man.sb)) for b in range(B)]) + 1e-12) * rt(f['wc'] * 6e3)[:, None]
        if B == 2: q = c[0, :, None] - c[1]; h2 = hg((sr[:, None] + sr) - f['gp'] - rt(jnp.sum(q * q, -1) + 1e-9), .004) ** 2; big = h2 >= .999 * jnp.max(h2, 0); R_['body'] = rt(jnp.concatenate([jnp.sum(jnp.where(big, h2, 0), 0), jnp.sum(jnp.where(big, 0, h2), 1)]) + 1e-12) * rt(f['wb'] * 6e3)
        R_['ref'] = (L - f['Lr']) * rt(f['wr'] * 60)[:, None, None, None]
        hd = v[:, jnp.array([I['handL'], I['handR']])]; R_['wrist'] = hd[..., jnp.array([0, 2])] * rt(f['m'] * 30)[:, None, None]; te = v[:, jnp.array([I['toeL'], I['toeR']]), 0]; R_['toes'] = te * rt(f['m'] * 6)[:, None]
        u = v[:, PJ].reshape(B, -1); h = jnp.einsum('kij,bkj->bki', pri['P'], u[:, None] - pri['mu']); q = (-.5 * jnp.sum(h * h, -1) + pri['c']) * .25; lg = -4 * jax.nn.logsumexp(q, -1) * f['wp']; sm = jax.lax.stop_gradient(jax.nn.softmax(q, -1)) * f['wp'][:, None] * .5
        return R_, points(p, W), lg, (p, W, L, root, P, tgt, ex, u, sm)

    def balance(r0, r1, r2, g, m, bend=False):
        """แรงที่พื้นต้องออกให้ (จุดมวล 3 เฟรมติดกัน) -> คลาดเคลื่อนจากกฎสมดุล"""
        a = (r2 - 2 * r1 + r0) * FPS ** 2; F = m @ a; Fy = F[1] + G_; den = jnp.maximum(Fy, 2.5); T1 = lambda k: m @ (r1[:, k] * (a[:, 1] + G_) - r1[:, 1] * a[:, k]); cop = jnp.stack([T1(0), T1(2)]) / den
        hull = jnp.max(g['sp'] @ U.T - (1 - g['ss'])[:, None] * 3., 0); out = jnp.max(U @ cop - hull); ft = rt(F[0] ** 2 + F[2] ** 2 + 1e-6); ty = m @ ((r1[:, 2] - cop[1]) * a[:, 0] - (r1[:, 0] - cop[0]) * a[:, 2]); w, gr = g['wf'], g['gr']
        if bend: k = rt(w * gr); return jnp.stack([cop[0] * k * 30 * .8, cop[1] * k * 30 * .8, F[0] * rt(w * (1 - gr) * .1), Fy * rt(w * (1 - gr) * .1), F[2] * rt(w * (1 - gr) * .1), Fy * rt(g['m'] * .1) * jnp.where((Fy < 1) | (Fy > g['fm'] - 1), 1., .15), ft * k * .3 * jnp.where(ft > .8 * den, 1., .1), ty * k * 1.26 * jnp.where(jnp.abs(ty) > g['sy'] - .1, 1., .3)])   # ความโค้งขอบบน ใช้หาก้าวเดินเท่านั้น
        return jnp.stack([hg(out - .02, .008) * rt(w * gr * 900), F[0] * rt(w * (1 - gr) * .1), Fy * rt(w * (1 - gr) * .1), F[2] * rt(w * (1 - gr) * .1), hg(-Fy, .8) * rt(g['m'] * .1), hg(Fy - g['fm'], .8) * rt(g['m'] * .1), hg(ft - .85 * den, .6) * rt(w * gr * .1), (hg(ty - g['sy'], .08) - hg(-ty - g['sy'], .08)) * rt(w * gr * 1.6)]), jnp.stack([out, Fy, ty, *cop])
    PH = ['sp', 'ss', 'wf', 'gr', 'sy', 'm', 'fm']; w2 = jnp.concatenate([jnp.full(3, 2e-3 * .12 ** 2 * FPS ** 4), jnp.repeat(jnp.array(WS) ** 2, 3) * 2.2e-5 * FPS ** 4]); w3 = jnp.concatenate([jnp.full(3, 2.5e-3 * .12 ** 2 * FPS ** 4), jnp.repeat(jnp.array(WS) ** 2, 3) * 1.2e-5 * FPS ** 4])
    fax = ({k: 0 for k in FR}, None); vf = jax.vmap(frame, (0, *fax))
    bal = jax.vmap(jax.vmap(balance, (0, 0, 0, 0, None)), (0, 0, 0, 0, None)); mm2 = jnp.concatenate([mm, mm]) * .5

    def split(d): return {k: d[k] for k in FR}, {k: d[k] for k in FX}
    def smooth(root, L, ws):
        w = jlog(jnp.swapaxes(L[:-1], -1, -2) @ L[1:]) * FPS; al = (w[1:] - w[:-1]) * FPS; jk = al[1:] - al[:-1]; s = ws[1:-1]; ra = (root[2:] - 2 * root[1:-1] + root[:-2]) * FPS ** 2; W2 = jnp.array(WS) ** 2
        return {'acc': jnp.sum(s[..., None] * jnp.sum(al * al, -1) * W2) * 2.2e-5, 'jerk': jnp.sum(s[1:, :, None] * jnp.sum(jk * jk, -1) * W2) * 1.2e-5, 'racc': jnp.sum(s[..., None] * ra * ra) * 2e-3 + jnp.sum(s[1:, :, None] * (ra[1:] - ra[:-1]) ** 2) * 2.5e-3}

    def total(x, d, full=False):
        f, k = split(d); R_, r, lg, X = vf(x, f, k); E = {n: jnp.sum(v * v) for n, v in R_.items()}; E['prior'] = jnp.sum(lg); E.update(smooth(X[3], X[2], d['ws'])); g = {n: d['ph'][n] for n in PH}; b, bi = bal(r[:-2], r[1:-1], r[2:], g, mm); lk = d['lk'][:, None, None]; b = b * rt(1 - lk)
        for i, n in enumerate(['cop', 'air', 'air', 'air', 'push', 'push', 'fric', 'spin']): E[n] = E.get(n, 0) + jnp.sum(b[..., i] ** 2)
        if x.shape[1] == 2: c = lambda q: q.reshape(q.shape[0], 1, -1, 3); b2, _ = bal(c(r[:-2]), c(r[1:-1]), c(r[2:]), {n: d['pj'][n] for n in PH}, mm2); E['pair'] = jnp.sum((b2 * rt(lk)) ** 2)
        return (E, X, bi) if full else sum(E.values())

    ANC = np.zeros((NB, NB), 'f')
    for b in range(NB):
        k = b
        while k >= 0: ANC[b, k] = 1; k = PAR[k]
    ANC = jnp.array(ANC); F4 = jnp.float32; NS_ = len(man.sb); sig = jax.nn.sigmoid; oh = lambda b, B: jax.nn.one_hot(b, B, dtype=F4)

    def jrinv(v):                                                 # อนุพันธ์ของมุมหมุนเทียบการหมุนเพิ่มทางขวา
        t2 = jnp.sum(v * v, -1); t = rt(t2 + 1e-9); k = jnp.where(t2 < 1e-3, 1 / 12., 1 / t2 - (1 + jnp.cos(t)) / (2 * t * jnp.sin(t) + 1e-9)); x, y, z = v[..., 0], v[..., 1], v[..., 2]; O = jnp.zeros_like(x); K = jnp.stack([O, -z, y, z, O, -x, -y, x, O], -1).reshape(v.shape[:-1] + (3, 3)); return jnp.eye(3) + .5 * K + k[..., None, None] * (K @ K)

    def slope(f, d):
        """ความชันของทุกส่วนเทียบมุมข้อต่อ (สูตรตรง ไม่ต้องไล่อนุพันธ์) ของหนึ่งเฟรม"""
        root, L = f['root'], f['L']; B = root.shape[0]; n = B * 69; p, W = fk(root, L); p, W = p.astype(F4), W.astype(F4); f = {k: v.astype(F4) for k, v in f.items()}; A = jnp.swapaxes(W, -1, -2)              # A[b,j,k] = แกน k ของข้อ j ในโลก
        def JP(P, pj, Aj, an): r = jnp.cross(Aj, (P[..., None, :] - pj)[..., None, :]) * an[..., None, None]; r = r.reshape(P.shape[:-1] + (66, 3)); return jnp.concatenate([jnp.broadcast_to(jnp.eye(3, dtype=F4) * .12, P.shape[:-1] + (3, 3)), r], -2)          # (...,69,3)
        def JV(V, Aj, an): r = jnp.cross(Aj, V[..., None, None, :]) * an[..., None, None]; r = r.reshape(V.shape[:-1] + (66, 3)); return jnp.concatenate([jnp.zeros(V.shape[:-1] + (3, 3), F4), r], -2)
        full = lambda J, b: (J[:, None] * oh(b, B)[:, :, None, None]).reshape(J.shape[0], n, 3)                                                             # แถวของคน b -> ทั้งฉาก
        at = lambda b, n_, off: p[b, n_] + jnp.einsum('kij,kj->ki', W[b, n_], off); JA = lambda b, n_, P: full(JP(P, p[b], A[b], ANC[n_]), b); R_ = []
        kn = jnp.maximum(d['kn'], 0); isr = (d['kn'] >= 0)[:, None]; r0 = at(d['kb'], kn, d['ko']); ref = jnp.where(isr, r0, 0.) + f['kw']; Jr = JA(d['kb'], kn, r0) * isr[..., None]; P = at(d['cb'], d['cn'], d['co']); tgt = f['phi'] @ ref; Jt = jnp.einsum('ck,kax->cax', f['phi'], Jr); Jp = (JA(d['cb'], d['cn'], P) - Jt) * d['cx'].astype(F4)[:, None] * rt(f['cw'] * 1e4)[:, None, None]; R_.append(jnp.swapaxes(Jp, 1, 2).reshape(-1, n))
        ab, an = d['ab'], d['an']; v = jnp.einsum('aij,aj->ai', W[ab, an], d['aa'].astype(F4)); org = p[ab, an]; q = tgt[d['at']] - org; l = rt(jnp.sum(q * q, -1, keepdims=True) + 1e-6); e = q / l; Jq = Jt[d['at']] - JA(ab, an, org); Jd = (Jq - jnp.einsum('aix,ax->ai', Jq, e)[..., None] * e[:, None]) / l[..., None] * (d['at'] >= 0)[:, None, None]; R_.append(jnp.swapaxes((full(JV(v, A[ab], ANC[an]), ab) - Jd) * rt(f['aw'] * 330)[:, None, None], 1, 2).reshape(-1, n))
        Jw = (A[:, None] * ANC[None, :, :, None, None]).reshape(B, NB, 66, 3) * rt(f['ow'] * 330)[..., None, None]; Jw = jnp.concatenate([jnp.zeros((B, NB, 3, 3), F4), Jw], 2)                                       # ทิศกระดูก: |dW|^2 = 2|w|^2
        pad = lambda J: (J[:, :, None] * jnp.eye(B, dtype=F4)[:, None, :, None]).reshape(-1, n)                                                              # (B,R,69) -> (B*R,n)
        R_.append(pad(jnp.swapaxes(Jw, 2, 3).reshape(B, -1, 69)))
        lv = jlog(L).astype(F4); Ji = jrinv(lv); ej = jax.nn.one_hot(jnp.arange(NB), NB, dtype=F4); row = lambda b, a: jnp.concatenate([jnp.zeros((B, len(b), 3), F4), (Ji[:, b, a][:, :, None] * ej[b][None, :, :, None]).reshape(B, len(b), 66)], -1)
        l = lv[:, LB, LA]; s = sig((l - L1) / .012) + sig((L0 - l) / .012); R_.append(pad(row(LB, LA) * (s * rt(f['m'] * 900)[:, None])[..., None])); tw = lv[:, TW, 1]; s = sig((tw - TM) / .03) + sig((-tw - TM) / .03); R_.append(pad(row(TW, jnp.ones(4, int)) * (s * rt(f['m'] * 300)[:, None])[..., None]))
        hb = jnp.array([I['handL'], I['handL'], I['handR'], I['handR'], I['toeL'], I['toeR']]); ha = jnp.array([0, 2, 0, 2, 0, 0]); R_.append(pad(row(hb, ha) * (rt(jnp.array([30, 30, 30, 30, 6, 6.])) * rt(f['m'])[:, None])[..., None]))
        c = p[:, sb] + jnp.einsum('bsij,sj->bsi', W[:, sb], so.astype(F4)); Jc = JP(c, p[:, None], A[:, None], ANC[sb][None]); srf = sr.astype(F4); R_.append(pad(Jc[..., 1] * (sig((srf * .92 - .014 - c[..., 1]) / .003) * rt(f['m'] * 4e4)[:, None])[..., None]))
        q = c[:, pa] - c[:, pb]; l = rt(jnp.sum(q * q, -1) + 1e-9); g = rs - .015 - l; h = hg(g, .004); G = rt(jax.vmap(lambda y: jax.ops.segment_sum(y, pa, NS_))(h * h) + 1e-12); cf = -(h * sig(g / .004) / G[:, pa] / l)[..., None] * q; M = jnp.zeros((B, NS_, NS_, 3), F4).at[:, pa, pa].add(cf.astype(F4)).at[:, pa, pb].add(-cf.astype(F4)); R_.append(pad(jnp.einsum('bgsx,bsax->bga', M, Jc) * rt(f['wc'] * 6e3)[:, None, None]))
        if B == 2:
            q = c[0, :, None] - c[1]; l = rt(jnp.sum(q * q, -1) + 1e-9); g = (srf[:, None] + srf) - f['gp'] - l; h = hg(g, .004); h2 = h * h; big = h2 >= .999 * jnp.max(h2, 0); g1 = rt(jnp.sum(jnp.where(big, h2, 0), 0) + 1e-12); g2 = rt(jnp.sum(jnp.where(big, 0, h2), 1) + 1e-12); cf = -(h * sig(g / .004) / l)[..., None] * q; c1 = jnp.where(big[..., None], cf, 0) / g1[None, :, None]; c2 = jnp.where(big[..., None], 0, cf) / g2[:, None, None]
            j1 = jnp.concatenate([jnp.einsum('ijx,iax->ja', c1, Jc[0]), -jnp.einsum('jx,jax->ja', c1.sum(0), Jc[1])], 1); j2 = jnp.concatenate([jnp.einsum('ix,iax->ia', c2.sum(1), Jc[0]), -jnp.einsum('ijx,jax->ia', c2, Jc[1])], 1); R_.append(jnp.concatenate([j1, j2]) * rt(f['wb'] * 6e3))
        r = p[:, mb] + jnp.einsum('bsij,sj->bsi', W[:, mb], mo.astype(F4)); Jm = JP(r, p[:, None], A[:, None], ANC[mb][None]); Jm = jnp.swapaxes((Jm[:, :, None] * jnp.eye(B, dtype=F4)[:, None, :, None, None]).reshape(B, len(man.mb), n, 3), 2, 3)     # (B,S,3,n)
        Ju = jnp.concatenate([jnp.zeros((B, 51, 3), F4), (Ji[:, PJ][:, :, :, None] * ej[PJ][None, :, None, :, None]).reshape(B, 51, 66)], -1); Ju = (Ju[:, :, None] * jnp.eye(B, dtype=F4)[:, None, :, None]).reshape(B, 51, n)
        dg = jnp.concatenate([jnp.zeros((B, 3), F4), jnp.broadcast_to((f['wr'] * 120)[:, None], (B, 66))], -1).reshape(n)
        return jnp.concatenate(R_), Jm, Ju, dg

    def curve(x, d):
        """ความโค้งโดยประมาณ (Gauss-Newton): บล็อกเฟรมเดียวกัน ห่าง 1 และห่าง 2 เฟรม (x ต้องเป็นศูนย์)"""
        f, k = split(d); T, B = x.shape[:2]; n = B * 69; J, Jr, Ju, dg = jax.vmap(lambda f: slope(f, k), ({q: 0 for q in FR},))(f)
        H0 = jnp.matmul(jnp.swapaxes(J, 1, 2), J) + jax.vmap(jnp.diag)(dg); _, r, _, X = vf(x, f, k); M = jnp.einsum('tbk,kij->tbij', X[8].astype(F4), LK); H0 = H0 + jnp.sum(jnp.matmul(jnp.swapaxes(Ju, 2, 3), jnp.matmul(M, Ju)), 1)
        def phys(r, Jr, g, m, lk):                                 # r (T,S,3), Jr (T,S,3,n)
            A = jax.vmap(jax.jacrev(lambda a, b, c, g: balance(a, b, c, g, m, True), argnums=(0, 1, 2)))(r[:-2], r[1:-1], r[2:], g); A = [q.astype(F4) for q in A]; S_ = r.shape[1] * 3; q = Jr.reshape(T, S_, n); return [jnp.matmul(a.reshape(T - 2, 8, S_), z) * rt(lk).astype(F4)[:, None, None] for a, z in zip(A, (q[:-2], q[1:-1], q[2:]))]
        Q = [phys(r[:, b], Jr[:, b], {n_: d['ph'][n_][:, b] for n_ in PH}, mm, 1 - d['lk']) for b in range(B)]
        if B == 2: Q.append(phys(r.reshape(T, -1, 3), Jr.reshape(T, -1, 3, n), {n_: d['pj'][n_][:, 0] for n_ in PH}, mm2, d['lk']))
        H1, H2 = jnp.zeros((T - 1, n, n), F4), jnp.zeros((T - 2, n, n), F4); e = lambda a, b: jnp.matmul(jnp.swapaxes(a, 1, 2), b)
        for a, b, c in Q: H0 = H0.at[:-2].add(e(a, a)).at[1:-1].add(e(b, b)).at[2:].add(e(c, c)); H1 = H1.at[:-1].add(e(a, b)).at[1:].add(e(b, c)); H2 = H2 + e(a, c)
        return H0, H1, H2
    vg = jax.jit(jax.value_and_grad(total)); return vg, jax.jit(curve), jax.jit(lambda x, d: total(x, d, True)), jax.jit(total), np.asarray(w2), np.asarray(w3), jax.jit(jexp)


def band(H, w2, w3, ws, lam):
    """รวมเป็นเมทริกซ์แถบ (ครึ่งล่าง) แล้วแยกตัวประกอบ"""
    from scipy.linalg import cholesky_banded
    H0, H1, H2 = H; T, n = H0.shape[:2]; N = T * n; ab = np.zeros((3 * n + 1, N)); i, j = np.tril_indices(n); base = np.arange(T) * n
    ab[(i - j)[None].repeat(T, 0), (base[:, None] + j)] = H0[:, i, j]; I2, J2 = np.meshgrid(np.arange(n), np.arange(n), indexing='ij'); I2, J2 = I2.ravel(), J2.ravel()
    for s, M in ((1, H1), (2, H2)): t = len(M); ab[(s * n + J2 - I2)[None].repeat(t, 0), base[:t, None] + I2] += M.reshape(t, -1)
    B = n // 69; W2, W3 = np.tile(w2, B), np.tile(w3, B); s2 = ws[1:-1].repeat(69, 1); s3 = ws[2:-1].repeat(69, 1)                                             # (T-2, n)
    for c, S_, W in (((1, -2, 1), s2, W2), ((-1, 3, -3, 1), s3, W3)):
        K = len(c); m = T - K + 1
        for a in range(K):
            for b in range(a, K): v = np.zeros((T, n)); v[a:a + m] = S_[:m] * W * c[a] * c[b]; ab[(b - a) * n] += v.ravel()
    dg = ab[0].copy(); ab[0] += lam * dg + 1e-3 + lam; return cholesky_banded(ab, lower=True, overwrite_ab=True, check_finite=False)
