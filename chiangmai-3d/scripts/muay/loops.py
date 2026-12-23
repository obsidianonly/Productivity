"""ท่าเดินและวิ่งวนต่อเนื่อง จากการเคลื่อนไหวของคนจริง (CMU): หาจังหวะก้าวหนึ่งรอบ ปิดรอยต่อ ทำซ้ายขวาให้สมดุล"""
import os, pickle
import numpy as np
import rig as R, mocap as M, pack as Q
I = R.I if hasattr(R, 'I') else {n: i for i, n in enumerate(R.BONES)}
FLIP = np.array([0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17]); MIR = np.diag([-1., 1, 1])
# ชื่อ: (คลิป, ช่วงเวลา, วงศอก, ลดการแกว่ง, รอบที่เลือก)
LOOPS = dict(walk=('035_01', 0, None), stroll=('035_10', 0, None), brisk=('008_03', 0, None), jog=('002_03', 0, None), trot=('016_36', 0, None), run=('016_46', 0, None), sprint=('009_06', 0, None))


def expm(v): return np.array([R.exp(x) for x in v.reshape(-1, 3)]).reshape(*v.shape[:-1], 3, 3)
def logm(m): return np.array([R.log(x) for x in m.reshape(-1, 3, 3)]).reshape(*m.shape[:-2], 3)


def strikes(p):
    """เฟรมที่เท้าซ้ายไปไกลสุดข้างหน้า (เริ่มรอบก้าว)"""
    f = p[-1, 0] - p[0, 0]; f[1] = 0; f /= np.linalg.norm(f); s = (p[:, I['footL']] - p[:, 0]) @ f; s = np.convolve(np.pad(s, 3, 'edge'), np.ones(7) / 7, 'valid'); return [i for i in range(8, len(s) - 8) if s[i] == s[i - 8:i + 9].max() and s[i] > .55 * s.max()], f


def cycle(rig, name, a, b, sym=1.):
    root, L = M.clip(name, a, b, rig, 60); p, W = M.fk(rig, root, L); st, f = strikes(p); best = None; q = Q.quat(L)
    for i, j in zip(st, st[1:]):
        d = 1 - np.abs((q[i] * q[j]).sum(-1)); d2 = 1 - np.abs((q[min(i + 4, len(q) - 1)] * q[min(j + 4, len(q) - 1)]).sum(-1)); e = d.sum() + d2.sum() + abs(root[i, 1] - root[j, 1]) * 2
        if best is None or e < best[0]: best = (e, i, j)
    if best is None: return None
    e, i, j = best; n = j - i; u = np.arange(n + 1) / n; x = root[i:j + 1].copy(); l = L[i:j + 1].copy()
    # หันตามทางเดิน
    d = x[-1] - x[0]; y = np.arctan2(d[0], d[2]); Y = R.exp((0, -y, 0)); l[:, 0] = Y @ l[:, 0]; x = (x - x[0] * [1, 0, 1]) @ Y.T; v = x[-1, 2] / n * 60
    # ปิดรอยต่อ
    dl = logm(l[-1] @ np.swapaxes(l[0], -1, -2)); l = expm(dl[None] * (.5 - u)[:, None, None]) @ l; dx = x[-1] - x[0]; dx[2] = 0; x = x + dx * (.5 - u)[:, None]; x[:, 2] -= u * v * n / 60; x[:, [0, 2]] -= x[:-1, [0, 2]].mean(0)
    if sym:                                                         # เฉลี่ยกับภาพสะท้อนที่เลื่อนไปครึ่งรอบ
        h = np.interp((np.arange(n + 1) + n / 2) % n, np.arange(n + 1), np.arange(n + 1)); k = np.floor(h).astype(int); g = (h - k)[:, None]; k1 = np.minimum(k + 1, n); xm = (x[k] * (1 - g) + x[k1] * g) * [-1, 1, 1]; qk = Q.quat(l); s = np.sign((qk[k] * qk[k1]).sum(-1, keepdims=True)); qm = qk[k] * (1 - g[..., None]) + qk[k1] * s * g[..., None]; lm = MIR @ Q.matrix(qm)[:, FLIP] @ MIR
        x = x * (1 - sym / 2) + xm * sym / 2; qa, qb = Q.quat(l), Q.quat(lm); s = np.sign((qa * qb).sum(-1, keepdims=True)); l = Q.matrix(qa * (1 - sym / 2) + qb * s * sym / 2)
    return dict(root=x, L=l, n=n + 1, v=v, err=e, T=n / 60)


def mirror(x, L): return x * [-1, 1, 1], MIR @ L[..., FLIP, :, :] @ MIR


def half(rig, name, a=0., b=None):
    """รอบก้าวจากครึ่งรอบเดียว (ซ้ายไปขวา) ต่อกับภาพสะท้อนของตัวเอง ใช้กับคลิปวิ่งที่สั้น"""
    root, L = M.clip(name, a, b, rig, 60); p, W = M.fk(rig, root, L); f = root[-1] - root[0]; f[1] = 0; f /= np.linalg.norm(f); y = np.arctan2(f[0], f[2]); Y = R.exp((0, -y, 0)); L = L.copy(); L[:, 0] = Y @ L[:, 0]; root = root @ Y.T; p = p @ Y.T; dz = (p[:, I['footL']] - p[:, I['footR']])[:, 2]; T = len(dz)
    st = [(i, 1) for i in range(3, T - 3) if dz[i] == dz[max(0, i - 8):i + 9].max() and dz[i] > .2] + [(i, -1) for i in range(3, T - 3) if dz[i] == dz[max(0, i - 8):i + 9].min() and dz[i] < -.2]; st.sort(); best = None
    for (i, s0), (j, s1) in zip(st, st[1:]):
        if s0 == s1 or j - i < 12 or j - i > 60: continue
        xm, lm = mirror(root[j:j + 1], L[j:j + 1]); q0, q1 = Q.quat(L[i]), Q.quat(lm[0]); e = (1 - np.abs((q0 * q1).sum(-1))).sum() + abs(root[i, 1] - root[j, 1]) * 2 + abs(np.gradient(root[:, 1])[i] - np.gradient(root[:, 1])[j]) * 8
        if best is None or e < best[0]: best = (e, i, j, s0)
    if best is None: return None
    e, i, j, s0 = best; n = j - i; u = np.arange(n + 1) / n; x, l = root[i:j + 1].copy(), L[i:j + 1].copy()
    if s0 < 0: x, l = mirror(x, l)
    v = (x[-1, 2] - x[0, 2]) / n * 60; x[:, 2] -= x[0, 2] + u * v * n / 60; x[:, 0] -= (x[0, 0] + x[-1, 0]) / 2
    xm, lm = mirror(x[:1], l[:1]); dl = logm(l[-1] @ np.swapaxes(lm[0], -1, -2)); l = expm(dl[None] * -(u - .5).clip(0)[:, None, None] * 1.0) @ l; a_ = mirror(l[-1:], l[-1:]) if 0 else None
    dl2 = logm(mirror(x[-1:], l[-1:])[1][0] @ np.swapaxes(l[0], -1, -2)); l = expm(dl2[None] * (.5 - u).clip(0)[:, None, None] * 2) @ l; dx = xm[0] - x[-1]; dx[2] = 0; x = x + dx * (u - .5).clip(0)[:, None]; dx = mirror(x[-1:], l[-1:])[0][0] - x[0]; dx[2] = 0; x = x + dx * (.5 - u).clip(0)[:, None] * 2
    x2, l2 = mirror(x, l); X, Lo = np.concatenate([x, x2[1:]]), np.concatenate([l, l2[1:]]); X[:, 0] -= (X[:-1, 0]).mean(); X[:, 2] -= X[:-1, 2].mean()
    # เกลี่ยรอยต่อ
    k = np.array([1, 3, 4, 3, 1.]) / 12; N = len(X) - 1; ix = (np.arange(N)[:, None] + np.arange(-2, 3)) % N; q = Q.quat(Lo[:N]); r = q[ix[:, 2]][:, None]; g = q[ix]; s = np.sign((g * r).sum(-1, keepdims=True)); q = (g * s * k[None, :, None, None]).sum(1); X[:N] = (X[:N][ix] * k[None, :, None]).sum(1); X[N] = X[0]; Lo[:N] = Q.matrix(q); Lo[N] = Lo[0]
    return dict(root=X, L=Lo, n=N + 1, v=v, err=e, T=N / 60)


def planted(rig, c):
    """เท้าแตะพื้น: เท้าเคลื่อนถอยหลังเร็วใกล้เคียงความเร็วเดิน และอยู่ต่ำ"""
    p, W = M.fk(rig, c['root'], c['L']); n = c['n'] - 1; out = np.zeros((n + 1, 2)); lo = []
    for k, q in enumerate('LR'):
        t = p[:, I['toe' + q]].copy(); t[:, 2] += np.arange(n + 1) / 60 * c['v']; vz = np.gradient(t[:, 2]) * 60; h = t[:, 1] - t[:, 1].min(); out[:, k] = (np.abs(vz) < max(.45, .22 * c['v'])) & (h < .05); lo.append(t[:, 1].min())
    return out, lo


def build(rig, out, names=None):
    """เขียนท่าวนลงโฟลเดอร์เดียวกับท่าที่คำนวณ"""
    for k, (n, a, b) in LOOPS.items():
        if names and k not in names: continue
        c = half(rig, n, a, b); f, lo = planted(rig, c); c['root'][:, 1] -= np.mean(lo) - rig.ball; p, W = M.fk(rig, c['root'], c['L'])
        pickle.dump(dict(hash=n, name=k, meta=dict(loop=1, speed=c['v']), marks=[], T=c['T'], root=c['root'][None], L=c['L'][None], p=p[None], W=W[None], E={}, n=c['n'], two=False, state=None, end=[(0, c['v'] * c['T'], 0)], at=[(0, 0, 0)], st=[('stand', 'stand')], plant=f[None], log=''), open(os.path.join(out, k + '.pkl'), 'wb')); print(f"{k}: {c['v']:.2f} ม./วิ รอบ {c['T']:.2f} วิ คลาด {c['err']:.2f}")


if __name__ == '__main__':
    import act; build(act.man(), os.environ['MUAY_CLIPS'])
