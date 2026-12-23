"""ท่าจากคนจริง: แปลงคลังการเคลื่อนไหวของ CMU (mocap.cs.cmu.edu) มาใส่โครงกระดูกของเรา

ต้องมีไฟล์ cmu_2020_*.h5 (จาก dm_control); ชี้ที่อยู่ด้วยตัวแปร MUAY_CMU
"""
import os
import numpy as np
import rig as R

# ลำดับในไฟล์: ไม่มี root (อยู่ในช่อง position/quaternion) และมีช่องเกินหลัง head หนึ่งช่อง
SRC = ['lhipjoint', 'lfemur', 'ltibia', 'lfoot', 'ltoes', 'rhipjoint', 'rfemur', 'rtibia', 'rfoot', 'rtoes', 'lowerback', 'upperback', 'thorax', 'lowerneck', 'upperneck', 'head', '_', 'lclavicle', 'lhumerus', 'lradius', 'lwrist', 'lhand', 'lfingers', 'lthumb', 'rclavicle', 'rhumerus', 'rradius', 'rwrist', 'rhand', 'rfingers', 'rthumb']
K = {n: i for i, n in enumerate(SRC)}; K['root'] = 31
MAP = dict(hips='root', spine1='lowerback', spine2='upperback', chest='thorax', neck='lowerneck', head='head', claL='lclavicle', armL='lhumerus', foreL='lradius', handL='lhand', claR='rclavicle', armR='rhumerus', foreR='rradius', handR='rhand',
           thighL='lfemur', shinL='ltibia', footL='lfoot', toeL='ltoes', thighR='rfemur', shinR='rtibia', footR='rfoot', toeR='rtoes')
YUP = np.array([[1., 0, 0], [0, 0, 1], [0, -1, 0]])


def quat_wxyz(q):
    w, x, y, z = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)


_f = None
def raw(clip):
    global _f
    if _f is None: import h5py; _f = h5py.File(os.environ['MUAY_CMU'], 'r')
    g = _f['CMU_' + clip]['walkers/walker_0'] if 'walkers' in _f['CMU_' + clip] else _f['CMU_' + clip]; n = None
    p, q, r, w = (np.array(g[k]).T for k in ('body_positions', 'body_quaternions', 'position', 'quaternion')); T = len(p)
    return np.concatenate([p.reshape(T, 31, 3), r[:, None]], 1), quat_wxyz(np.concatenate([q.reshape(T, 31, 4), w[:, None]], 1))


def clip(name, a=0., b=None, rig=None, fps=60):
    """คืน root (T,3), R (T,22,3,3) มุมเทียบข้อแม่ ที่ fps; เริ่มที่จุด 0 หันหน้า +Z"""
    p, W = raw(name); dt = .03; T = len(p); i0, i1 = int(a / dt), T if b is None else min(T, int(b / dt) + 1); p, W = p[i0:i1] @ YUP.T, YUP @ W[i0:i1]; G = np.zeros((len(p), 22, 3, 3))
    for i, n in enumerate(R.BONES):
        w = W[:, K[MAP[n]]]; s = n[-1]
        if n[:-1] in ('foot', 'toe') and s in 'LR': w = w @ np.array([[1., 0, 0], [0, 0, -1], [0, 1, 0]])
        elif n[:-1] in ('arm', 'fore') and s in 'LR': w = w @ np.diag([-1., 1, -1])
        elif n[:-1] == 'hand':
            q = s.lower(); d = R.unit(np.median(np.einsum('tji,tj->ti', w, p[:, K[q + 'fingers']] - p[:, K[q + 'hand']]), 0) + np.array([0, -1e-6, 0])); t = np.median(np.einsum('tji,tj->ti', w, p[:, K[q + 'thumb']] - p[:, K[q + 'hand']]), 0); z = R.unit(t - d * (t @ d)); w = w @ np.stack([np.cross(-d, z), -d, z], 1)
        G[:, i] = w
    h = G[0, 0] @ np.array([0, 0, 1.]); y = np.arctan2(h[0], h[2]); Y = np.array([[np.cos(y), 0, -np.sin(y)], [0, 1, 0], [np.sin(y), 0, np.cos(y)]]); G = Y @ G; root = (p[:, 0] - p[0, 0] * [1, 0, 1]) @ Y.T
    leg = np.median(np.linalg.norm(p[:, K['ltibia']] - p[:, K['lfemur']], axis=1) + np.linalg.norm(p[:, K['lfoot']] - p[:, K['ltibia']], axis=1)); k = (rig.leg if rig else leg) / leg; floor = np.percentile(np.minimum(p[:, K['ltoes'], 1], p[:, K['rtoes'], 1]), 5); root[:, 1] = (p[:, 0, 1] - floor) * k; root[:, [0, 2]] *= k
    L = G.copy(); 
    for i in range(1, 22): L[:, i] = np.swapaxes(G[:, R.PARENT[i]], 1, 2) @ G[:, i]
    return resample(root, L, dt, 1 / fps)


def resample(root, L, dt, d2):
    T = len(root); t = np.arange(0, (T - 1) * dt + 1e-9, d2) / dt; i = np.minimum(t.astype(int), T - 2); f = (t - i)[:, None]; P = root; a, b, c, d = P[np.maximum(i - 1, 0)], P[i], P[i + 1], P[np.minimum(i + 2, T - 1)]; r = b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
    import pack as Q; q = Q.quat(L); s = np.sign((q[1:] * q[:-1]).sum(-1)); s[s == 0] = 1; q[1:] *= np.cumprod(s, 0)[..., None]; g = f[..., None]; A, B_, C, D = q[np.maximum(i - 1, 0)], q[i], q[i + 1], q[np.minimum(i + 2, T - 1)]; w = B_ + .5 * g * (C - A + g * (2 * A - 5 * B_ + 4 * C - D + g * (3 * (B_ - C) + D - A))); return r, Q.matrix(w)


# ---------------------------------------------------------------- ไฟล์ BVH ของคลัง CMU ฉบับเต็ม (github.com/una-dinosauria/cmu-mocap)
BMAP = dict(hips='Hips', spine1='LowerBack', spine2='Spine', chest='Spine1', neck='Neck', head='Head', claL='LeftShoulder', armL='LeftArm', foreL='LeftForeArm', handL='LeftHand', claR='RightShoulder', armR='RightArm', foreR='RightForeArm', handR='RightHand',
            thighL='LeftUpLeg', shinL='LeftLeg', footL='LeftFoot', toeL='LeftToeBase', thighR='RightUpLeg', shinR='RightLeg', footR='RightFoot', toeR='RightToeBase')


def bvh(path):
    """อ่าน BVH: ชื่อข้อ พ่อ ระยะ ข้อมูลมุม (องศา)"""
    names, par, off, st = [], [], [], []; f = open(path)
    for ln in f:
        w = ln.split()
        if not w: continue
        if w[0] in ('ROOT', 'JOINT'): names.append(w[1]); par.append(st[-1] if st else -1); off.append(None); cur = len(names) - 1
        elif w[0] == 'End': cur = -2
        elif w[0] == '{': st.append(cur)
        elif w[0] == '}': st.pop()
        elif w[0] == 'OFFSET' and st[-1] >= 0 and off[st[-1]] is None: off[st[-1]] = [float(x) for x in w[1:]]
        elif w[0] == 'Frames:': n = int(w[1])
        elif w[0] == 'Frame': dt = float(w[2]); break
    D = np.fromstring(f.read(), sep=' ').reshape(n, -1); return names, np.array(par), np.array(off), D, dt


def euler_zyx(a):
    z, y, x = np.moveaxis(np.radians(a), -1, 0); c, s = np.cos, np.sin; cz, sz, cy, sy, cx, sx = c(z), s(z), c(y), s(y), c(x), s(x)
    return np.stack([cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx], -1).reshape(*a.shape[:-1], 3, 3)


BVH = os.environ.get('MUAY_BVH', '')
_c = {}
def full(name):
    """ทั้งคลิป: มุมโลกของกระดูกเรา G (T,22,3,3), ตำแหน่งสะโพก, dt"""
    if name in _c: return _c[name]
    s = name.split('_')[0]; names, par, off, D, dt = bvh(f'{BVH}/{s.zfill(3)}/{name}.bvh'); D = D[1:]; k = {n: i for i, n in enumerate(names)}; T = len(D); L = euler_zyx(D[:, 3:].reshape(T, -1, 3)); W = np.zeros_like(L)
    for i, p in enumerate(par): W[:, i] = L[:, i] if p < 0 else W[:, p] @ L[:, i]
    G = np.zeros((T, 22, 3, 3))
    kid = dict(thigh='Leg', shin='Foot', arm='ForeArm', fore='Hand', hand='HandIndex1')
    for i, n in enumerate(R.BONES):
        b, q = n[:-1], n[-1]; w = W[:, k[BMAP[n]]]; C = np.eye(3)
        if q in 'LR' and b in kid:
            side = 'Left' if q == 'L' else 'Right'; ch = side + kid[b]; d = off[k[ch]]
            if b == 'hand': d = off[k[side + 'FingerBase']] + off[k[side + 'HandIndex1']]
            y = -R.unit(d)
            if b in ('thigh', 'shin'): x = np.array([1., 0, 0]); x = R.unit(x - y * (x @ y)); C = np.stack([x, y, np.cross(x, y)], 1)
            elif b == 'hand': t = np.array([0, 0, 1.]); z = R.unit(t - y * (t @ y)); C = np.stack([np.cross(y, z), y, z], 1)
            else:                                                       # แกนพับศอกหาจากข้อมูลจริง
                m = np.swapaxes(W[:, k[side + 'Arm']], 1, 2) @ W[:, k[side + 'ForeArm']]; v = np.stack([m[:, 2, 1] - m[:, 1, 2], m[:, 0, 2] - m[:, 2, 0], m[:, 1, 0] - m[:, 0, 1]], 1); a = v.sum(0); a = R.unit(a - y * (a @ y)); x = -a; C = np.stack([x, y, np.cross(x, y)], 1)
        G[:, i] = w @ C
    leg = np.linalg.norm(off[k['LeftLeg']]) + np.linalg.norm(off[k['LeftFoot']]); _c[name] = (G, D[:, :3], dt, leg); return _c[name]


def take(name, a=0., b=None, rig=None, fps=60, zero=True):
    """ตัดช่วงเวลา a-b จาก BVH -> root (T,3), มุมเทียบข้อแม่ (T,22,3,3)"""
    G, root, dt, leg = full(name); i0, i1 = int(a / dt), len(G) if b is None else min(len(G), int(b / dt) + 1); G, root = G[i0:i1], root[i0:i1].copy(); k = (rig.leg if rig else .80) / leg; root = root * k
    if zero: h = G[0, 0] @ np.array([0, 0, 1.]); y = np.arctan2(h[0], h[2]); Y = np.array([[np.cos(y), 0, -np.sin(y)], [0, 1, 0], [np.sin(y), 0, np.cos(y)]]); G = Y @ G; root = (root - root[0] * [1, 0, 1]) @ Y.T
    L = G.copy()
    for i in range(1, 22): L[:, i] = np.swapaxes(G[:, R.PARENT[i]], 1, 2) @ G[:, i]
    return resample(root, L, dt, 1 / fps)


def fk(rig, root, L):
    """ตำแหน่งข้อ (T,22,3) และมุมโลก (T,22,3,3)"""
    T = len(root); G = np.zeros((T, 22, 3, 3)); p = np.zeros((T, 22, 3)); G[:, 0] = L[:, 0]; p[:, 0] = root
    for i in range(1, 22): a = R.PARENT[i]; G[:, i] = G[:, a] @ L[:, i]; p[:, i] = p[:, a] + G[:, a] @ rig.o[i]
    return p, G
