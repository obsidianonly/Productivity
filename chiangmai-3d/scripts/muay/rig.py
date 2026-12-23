"""โครงกระดูกของตัวละคร

ท่าศูนย์ (ทุกมุม = 0): ยืนตรง แขนห้อยข้างตัว ฝ่ามือเข้าหาขา ปลายเท้าชี้ไปข้างหน้า
แกน: X = ซ้ายของตัว, Y = ขึ้น, Z = ข้างหน้า   งอศอก = หมุนรอบ -X, งอเข่า = หมุนรอบ +X, หันซ้าย = หมุนรอบ +Y
"""
import numpy as np
import human as H

BONES = ['hips', 'spine1', 'spine2', 'chest', 'neck', 'head',
         'claL', 'armL', 'foreL', 'handL', 'claR', 'armR', 'foreR', 'handR',
         'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR']
PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20]
I = {n: i for i, n in enumerate(BONES)}; NB = len(BONES)
MIRROR = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17]
# กระดูกช่วยสำหรับผิว (คำนวณจากกระดูกหลักตอนเล่น)
HELP = ['shoulderL', 'armTwL', 'elbowL', 'foreTwL', 'hipL', 'thighTwL', 'kneeL', 'shoulderR', 'armTwR', 'elbowR', 'foreTwR', 'hipR', 'thighTwR', 'kneeR']
FING = ['f1L', 'f2L', 'f3L', 't1L', 't2L', 'f1R', 'f2R', 'f3R', 't1R', 't2R']
SPRING = ['clFL', 'clOL', 'clBL', 'clFR', 'clOR', 'clBR', 'tail1', 'tail2', 'tail3', 'bandL', 'bandR', 'extra']
SKIN = BONES + HELP + FING + SPRING; S = {n: i for i, n in enumerate(SKIN)}; NS = len(SKIN)
# มวลของแต่ละส่วน (สัดส่วนต่อน้ำหนักตัว) และจุดศูนย์ถ่วงตามแนวกระดูก (0 = ต้นกระดูก, 1 = ปลาย)
MASS = dict(hips=.142, spine1=.070, spine2=.085, chest=.196, neck=.016, head=.069, claL=.006, armL=.027, foreL=.016, handL=.006, claR=.006, armR=.027, foreR=.016, handR=.006,
            thighL=.105, shinL=.0465, footL=.011, toeL=.0035, thighR=.105, shinR=.0465, footR=.011, toeR=.0035)

unit = lambda v: v / np.linalg.norm(v, axis=-1, keepdims=True)
def cols(x, y, z): return np.stack([x, y, z], -1)


class Rig:
    """ตำแหน่งข้อและกรอบอ้างอิงของร่างหนึ่ง (P = จุดผิวทั้งหมดในท่าต้นแบบ A-pose)"""
    def __init__(self, P):
        j = H.joints(P); L = lambda n: j[n + '.L____head']; R = lambda n: j[n + '.R____head']; J = np.zeros((NB, 3)); B = np.tile(np.eye(3), (NB, 1, 1))
        for n, k in dict(hips='spine05____head', spine1='spine04____head', spine2='spine02____head', chest='spine01____head', neck='neck01____head', head='head____head').items(): J[I[n]] = j[k]
        for s, G in (('L', L), ('R', R)):
            sg = 1 if s == 'L' else -1
            J[I['cla' + s]] = G('clavicle'); J[I['arm' + s]] = G('upperarm01'); J[I['fore' + s]] = G('lowerarm01'); J[I['hand' + s]] = G('wrist')
            hip = G('upperleg01').copy(); hip[1] -= .012; hip[2] += .012; J[I['thigh' + s]] = hip; J[I['shin' + s]] = G('lowerleg01'); J[I['foot' + s]] = G('foot')
            ball = (G('toe1-1') + G('toe2-1') + G('toe5-1')) / 3; ball[1] = G('toe1-1')[1]; J[I['toe' + s]] = ball
            u = unit(J[I['fore' + s]] - J[I['arm' + s]]); f = unit(J[I['hand' + s]] - J[I['fore' + s]]); x = -unit(np.cross(u, f))     # แกนพับศอก
            B[I['arm' + s]] = cols(x, -u, np.cross(x, -u)); B[I['fore' + s]] = cols(x, -f, np.cross(x, -f))
            idx, pin, mid = G('finger2-1'), G('finger5-1'), (G('finger3-1') + G('finger4-1')) / 2; d = unit(mid - J[I['hand' + s]]); z = idx - pin; z = unit(z - d * (z @ d)); y = -d
            B[I['hand' + s]] = cols(np.cross(y, z), y, z); setattr(self, 'knuckle' + s, mid)
            t = unit(J[I['shin' + s]] - J[I['thigh' + s]]); c = unit(J[I['foot' + s]] - J[I['shin' + s]])
            for n, v in (('thigh', t), ('shin', c)): x = np.array([1., 0, 0]); x = unit(x - v * (x @ v)); B[I[n + s]] = cols(x, -v, np.cross(x, -v))
            t = ball - J[I['foot' + s]]; a = np.arctan2(t[0], t[2]); yaw = np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]]); B[I['foot' + s]] = B[I['toe' + s]] = yaw
        self.J, self.B, self.P = J, B, P
        self.o = np.array([(B[p].T @ (J[i] - J[p])) if p >= 0 else J[i] for i, p in enumerate(PARENT)])                     # ตำแหน่งข้อลูกในกรอบของข้อแม่
        self.tip = {n: B[I[n]].T @ (q - J[I[n]]) for n, q in dict(head=np.array([0, P[:13380, 1].max(), J[5][2]]), handL=self.knuckleL, handR=self.knuckleR,
                    toeL=J[I['toeL']] + B[I['toeL']] @ np.array([0, -.012, .062]), toeR=J[I['toeR']] + B[I['toeR']] @ np.array([0, -.012, .062])).items()}
        for s in 'LR': self.tip['t1' + s] = B[I['hand' + s]].T @ (j[f'finger1-2.{s}____head'] - j[f'finger1-1.{s}____head']); self.tip['t2' + s] = B[I['hand' + s]].T @ (j[f'finger1-3.{s}____tail'] - j[f'finger1-2.{s}____head'])
        self.leg = np.linalg.norm(self.o[I['shinL']]) + np.linalg.norm(self.o[I['footL']]); self.sole = J[I['footL']][1]; self.ball = J[I['toeL']][1]
        self.stand = -(self.o[I['thighL']][1] + self.o[I['shinL']][1] + self.o[I['footL']][1]) + self.sole                       # สูงสะโพกตอนยืนตรงในท่าศูนย์
        self.height = P[:13380, 1].max()

    def fk(self, R, root):
        """R = มุมหมุนในโลก (NB,3,3), root = ตำแหน่งสะโพก -> ตำแหน่งข้อ (NB,3)"""
        p = np.zeros((NB, 3)); p[0] = root
        for i in range(1, NB): p[i] = p[PARENT[i]] + R[PARENT[i]] @ self.o[i]
        return p


# ---------------------------------------------------------------- น้ำหนักผิว
def skin_weights(rig, P):
    """แปลงน้ำหนัก 163 กระดูกของ MakeHuman เป็นกระดูกของเรา (จำนวนจุด x NS)"""
    W0 = H.weights(); names = [b['name'] for b in H.bones()]; W = np.zeros((len(W0), NS)); add = lambda n, k, w: W.__setitem__((slice(None), S[k]), W[:, S[k]] + w * W0[:, n])
    parent = {b['name']: b['parent'] for b in H.bones()}
    def under(n, root):
        while n: 
            if n == root: return True
            n = parent[n]
        return False
    for i, n in enumerate(names):
        b, s = (n[:-2], n[-1]) if n[-2:] in ('.L', '.R') else (n, '')
        if n == 'root': add(i, 'hips', 1)
        elif b == 'pelvis': add(i, 'hips', .55); add(i, 'hip' + s, .45)
        elif n == 'spine05': add(i, 'hips', .62); add(i, 'spine1', .38)
        elif n == 'spine04': add(i, 'spine1', 1)
        elif n == 'spine03': add(i, 'spine1', .5); add(i, 'spine2', .5)
        elif n == 'spine02': add(i, 'spine2', 1)
        elif n == 'spine01' or b == 'breast': add(i, 'chest', 1)
        elif n in ('neck01', 'neck02'): add(i, 'neck', 1)
        elif n == 'neck03': add(i, 'neck', .5); add(i, 'head', .5)
        elif b == 'clavicle': add(i, 'cla' + s, 1)
        elif b == 'shoulder01': add(i, 'shoulder' + s, 1)
        elif b == 'upperarm01': add(i, 'armTw' + s, 1)
        elif b == 'upperarm02': add(i, 'arm' + s, 1)
        elif b == 'lowerarm01': add(i, 'fore' + s, 1)
        elif b == 'lowerarm02': add(i, 'foreTw' + s, 1)
        elif b == 'wrist' or b.startswith('metacarpal'): add(i, 'hand' + s, 1)
        elif b.startswith('finger1-'): add(i, ('t1' if b.endswith('1') else 't2') + s, 1)
        elif b.startswith('finger'): add(i, 'f' + b[-1] + s, 1)
        elif b == 'upperleg01': add(i, 'thighTw' + s, .7); add(i, 'hip' + s, .3)
        elif b == 'upperleg02': add(i, 'thigh' + s, 1)
        elif b.startswith('lowerleg'): add(i, 'shin' + s, 1)
        elif b == 'foot': add(i, 'foot' + s, 1)
        elif b.startswith('toe'): add(i, 'toe' + s, 1)
        elif under(n, 'head'): add(i, 'head', 1)
        else: raise SystemExit('ไม่รู้จักกระดูก ' + n)
    W /= W.sum(1, keepdims=True)
    # ข้อศอกและเข่า: แทรกกระดูกครึ่งมุม ผิวจึงไม่ยุบตอนพับมาก
    for a, b, h in (('arm', 'fore', 'elbow'), ('thigh', 'shin', 'knee')):
        for s in 'LR':
            A, B, K = S[a + s], S[b + s], S[h + s]; t = W[:, A] + W[:, B]; k = np.where(t > 1e-6, W[:, B] / np.maximum(t, 1e-6), 0); both = (W[:, A] > .02) & (W[:, B] > .02); m = np.minimum(k, 1 - k) * 2
            W[both, K] += (t * m)[both]; W[both, A] = (t * np.maximum(0, 1 - 2 * k))[both]; W[both, B] = (t * np.maximum(0, 2 * k - 1))[both]
    return W


def top4(W):
    i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w = w / w.sum(1, keepdims=True); w[w < 1 / 255] = 0; w /= w.sum(1, keepdims=True); return i, w


# ---------------------------------------------------------------- กระดูกช่วย (สูตรเดียวกับ muay/js/pose.js)
def turn(a, b):
    """การหมุนสั้นที่สุดจากทิศ a ไป b"""
    a, b = unit(np.asarray(a, float)), unit(np.asarray(b, float)); v = np.cross(a, b); c = a @ b; K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]]); return np.eye(3) + K + K @ K / (1 + c)


def log(R):
    c = np.clip((np.trace(R) - 1) / 2, -1, 1); a = np.arccos(c); v = np.array([R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1]]); return v * (.5 if a < 1e-6 else a / (2 * np.sin(a)))


def exp(v):
    a = np.linalg.norm(v); k = np.asarray(v) / a if a > 1e-9 else np.zeros(3); K = np.array([[0, -k[2], k[1]], [k[2], 0, -k[0]], [-k[1], k[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K


def half(A, B, t=.5): return A @ exp(log(A.T @ B) * t)


REF = {'arm': unit(np.array([.82, -.42, .38])), 'thigh': unit(np.array([.12, -.86, .5]))}


def untwist(L, kind, sg, keep):
    """แยกการบิดรอบแกนแขนขาออก แล้วเหลือไว้ตามสัดส่วน keep"""
    d0 = REF[kind] * (sg, 1, 1); C = turn((0, -1, 0), d0); S_ = turn(d0, -L[:, 1]) @ C; T = S_.T @ L; return S_ @ exp(log(T) * keep)


def helpers(B):
    """B = มุมหมุนโลกของกระดูกหลัก -> มุมหมุนของกระดูกช่วย 14 ชิ้น ตามลำดับ HELP"""
    out = []
    for s, sg in (('L', 1), ('R', -1)):
        c, a, f, h = (B[I[n + s]] for n in ('cla', 'arm', 'fore', 'hand')); l = c.T @ a; sw = c @ untwist(l, 'arm', sg, 0.); out += [half(c, sw), c @ untwist(l, 'arm', sg, .5), half(a, f)]
        t = f.T @ h; y = np.arctan2(t[0, 2] - t[2, 0], t[0, 0] + t[2, 2]); out.append(f @ exp((0, y * .5, 0)))
        p, t, k = B[0], B[I['thigh' + s]], B[I['shin' + s]]; l = p.T @ t; sw = p @ untwist(l, 'thigh', sg, 0.); out += [half(p, sw), p @ untwist(l, 'thigh', sg, .5), half(t, k)]
    return np.array(out)


def bind(rig, tail=None, band=None):
    """ตำแหน่งและกรอบของกระดูกทุกชิ้น (NS) ในท่าต้นแบบ"""
    J = np.zeros((NS, 3)); B = np.tile(np.eye(3), (NS, 1, 1)); J[:NB], B[:NB] = rig.J, rig.B; B[NB:NB + len(HELP)] = helpers(rig.B); j = H.joints(rig.P)
    for n, m in (('shoulder', 'arm'), ('armTw', 'arm'), ('elbow', 'fore'), ('foreTw', 'fore'), ('hip', 'thigh'), ('thighTw', 'thigh'), ('knee', 'shin')):
        for s in 'LR': J[S[n + s]] = rig.J[I[m + s]]
    for s in 'LR':
        h = rig.B[I['hand' + s]]
        for k in range(1, 4): J[S[f'f{k}{s}']] = np.mean([j[f'finger{q}-{k}.{s}____head'] for q in range(2, 6)], 0); B[S[f'f{k}{s}']] = h
        for k in (1, 2): J[S[f't{k}{s}']] = j[f'finger1-{k}.{s}____head']; B[S[f't{k}{s}']] = h
        for n in ('clF', 'clO', 'clB'): J[S[n + s]] = rig.J[I['thigh' + s]]; B[S[n + s]] = rig.B[I['thigh' + s]]
        J[S['band' + s]] = band[s] if band else rig.J[I['arm' + s]]; B[S['band' + s]] = rig.B[I['arm' + s]]
    for k in range(3): J[S[f'tail{k + 1}']] = tail[k] if tail is not None else rig.J[I['head']]
    J[S['extra']] = rig.J[I['head']]; return J, B
