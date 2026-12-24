"""รวมท่าทั้งหมดเป็น muay/data/clips.bin: มุมข้อต่อ 60 ภาพ/วิ, ทางเดินของตัว, ช่วงเท้าแตะพื้น, เหตุการณ์ (หมัดถึงเป้า ล้มถึงพื้น)"""
import os, pickle, sys
import numpy as np
from scipy.ndimage import gaussian_filter1d, binary_closing, binary_opening
import pack, mocap as M, rig as R
I = {n: i for i, n in enumerate(R.BONES)}; MM = 4000.                    # 1 หน่วย = 0.25 มม.


def feet(p, W, m, dt=1 / 60):
    """เท้าแตะพื้นนิ่งไหมในแต่ละเฟรม (ดูจากโคนนิ้วเท้า)"""
    out = np.zeros(len(p), np.uint8)
    for k, q in enumerate('LR'):
        b, o = I['toe' + q], np.array([0, -m.ball + .004, 0]); x = p[:, b] + W[:, b] @ o; v = np.linalg.norm(np.gradient(x, axis=0), axis=1) / dt if len(x) > 2 else np.zeros(len(x)); on = (v < .30) & (x[:, 1] < .035)
        if len(x) > 8: on = binary_opening(binary_closing(np.pad(on, 4, 'edge'), np.ones(5)), np.ones(3))[4:-4]
        out |= (on.astype(np.uint8) << k)
    return out


CLA = np.array([-.15, .13, -.22])                                       # ข้อมูลจับการเคลื่อนไหวยกและห่อไหปลาร้าไว้ราว 10 องศา


def rodr(v):
    """เวกเตอร์หมุน (n,3) -> (n,3,3)"""
    a = np.linalg.norm(v, axis=1); k = v / np.maximum(a, 1e-9)[:, None]; K = np.zeros((len(v), 3, 3)); K[:, 0, 1], K[:, 0, 2], K[:, 1, 0], K[:, 1, 2], K[:, 2, 0], K[:, 2, 1] = -k[:, 2], k[:, 1], k[:, 2], -k[:, 0], -k[:, 1], k[:, 0]
    return np.eye(3) + np.sin(a)[:, None, None] * K + (1 - np.cos(a))[:, None, None] * K @ K


def touch(m, me, foe, T, ev, b, loop):
    """(n,2) มือหรือศอกซ้าย/ขวากำลังโดนคู่ต่อสู้ไหม: 1 = โดนอยู่ (ไหล่ต้องอยู่ที่เดิม จุดปะทะจึงไม่เลื่อน)"""
    n = len(me[0]); out = np.zeros((n, 2)); t = np.arange(n) / 60
    for k, q in enumerate('LR'):
        if foe is not None:
            p, W = foe; C = p[:, m.sb] + np.einsum('nsij,sj->nsi', W[:, m.sb], m.so); g = np.full(n, 9.)
            for nm in ('fist', 'wri', 'foreO', 'elb'): i, o = m.pt[nm + q]; x = me[0][:, i] + me[1][:, i] @ o; g = np.minimum(g, (np.linalg.norm(C - x[:, None], axis=2) - m.sr).min(1))
            out[:, k] = np.clip((.13 - g) / .08, 0, 1)
        for e in ev:
            if e.get('w', 0) == b and str(e.get('b', ''))[-1:] == q and str(e['b'])[:3] in ('fis', 'elb', 'pal', 'for', 'wri', 'han'): out[:, k] = np.maximum(out[:, k], np.clip((.26 - np.abs(t - e['t'])) / .14, 0, 1))
        out[:, k] = np.clip(gaussian_filter1d(out[:, k], 3.5, mode='wrap' if loop else 'nearest') * 1.12, 0, 1) if n > 1 else out[:, k]
    return out


def drop(m, root, L, w):
    """ลดไหล่ลงสู่ระดับธรรมชาติ แขนทั้งท่อนเลื่อนตามโดยไม่เปลี่ยนมุม; w (n,2) = คงไหล่ไว้เท่าเดิม"""
    L = L.copy(); W = M.fk(m, root, L)[1]; T = lambda x: x.transpose(0, 2, 1)
    for k, (sg, q) in enumerate(((1, 'L'), (-1, 'R'))): c, a, ch = I['cla' + q], I['arm' + q], W[:, I['chest']]; Wc = ch @ rodr((CLA * [1, sg, sg])[None] * (1 - w[:, k:k + 1])) @ L[:, c]; L[:, c] = T(ch) @ Wc; L[:, a] = T(Wc) @ W[:, a]
    return L


def pred(x):
    """เก็บผลต่างอันดับสอง (ค่าเล็ก บีบได้ดี)"""
    x = x.astype(np.int32); y = x.copy(); y[1:] -= x[:-1]; z = y.copy(); z[2:] -= y[1:-1]; return z.astype(np.int16)


def run(src, out=None, names=None):
    import act; m = act.man(); act.ready(); out = out or os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'muay', 'data', 'clips.bin'); q, r, a, f, C, o = [], [], [], [], {}, 0
    items = [(k, None) for k in act.STANCE] + [(x[:-4], os.path.join(src, x)) for x in sorted(os.listdir(src)) if x.endswith('.pkl')]
    for nm, path in items:
        if path is None: s = act.STANCE[nm].pose; d = dict(meta=dict(loop=1), marks=[], T=1 / 60, root=s['root'][None, None], L=s['L'][None, None], p=s['p'][None, None], W=s['W'][None, None], n=1, end=[(0, 0, 0)], at=[(0, 0, 0)], st=[(nm, nm)]); key = 'st.' + nm
        else: d = pickle.load(open(path, 'rb')); key = nm
        B, n, loop = len(d['root']), d['n'], d['meta'].get('loop'); plant = d.get('plant'); K = [M.fk(m, d['root'][b], d['L'][b]) for b in range(B)]
        for b in range(B):
            x, L, (ax, az, ay), (ex, ez, ey) = d['root'][b].copy(), drop(m, d['root'][b], d['L'][b], touch(m, K[b], K[1 - b] if B == 2 else None, d['T'], d['marks'], b, loop)), d['at'][b], d['end'][b]; c, s = np.cos(np.radians(ay)), np.sin(np.radians(ay)); u = np.linspace(0, 1, n) if n > 1 else np.zeros(1)
            if loop:                                                    # ท่าวน: ตำแหน่งเทียบจุดที่เคลื่อนไปสม่ำเสมอ
                if plant is None and path: x[:, 0] -= ex * u; x[:, 2] -= ez * u
                an = np.zeros((n, 3))
            else:
                e = np.array([ax + c * ex + s * ez, az - s * ex + c * ez]); sm = np.stack([gaussian_filter1d(x[:, j], 4, mode='nearest') for j in (0, 2)], 1) if n > 1 else x[:, [0, 2]]; t = np.array([ax, az]) - sm[0], e - sm[-1]; an = np.concatenate([sm + t[0] * (1 - u)[:, None] + t[1] * u[:, None], (ay + ey * u * u * (3 - 2 * u))[:, None]], 1)
            q.append(pred(pack.tight(pack.quat(L)).reshape(n, -1)).ravel()); r.append(pred(np.round(x * MM).clip(-32767, 32767)).ravel()); a.append(pred(np.round(an * [MM, MM, 50])).ravel()); fl = (plant[b][:, 0] + 2 * plant[b][:, 1]).astype(np.uint8) if plant is not None else feet(d['p'][b], d['W'][b], m); f.append(fl)
        C[key] = dict(o=o, n=n, T=round(float(d['T']), 4), b=B, end=[[round(float(v), 4) for v in e] for e in d['end']], at=[[round(float(v), 4) for v in e] for e in d['at']], st=d['st'], **({'loop': 1} if loop else {}), **({'v': round(d['meta']['speed'], 3)} if 'speed' in d['meta'] else {}), **({'th': d['meta']['th']} if d['meta'].get('th') else {}), **({'ev': [{k: (round(v, 3) if isinstance(v, float) else v) for k, v in e.items()} for e in sorted(d['marks'], key=lambda e: e['t'])]} if d['marks'] else {})); o += n * B
    os.makedirs(os.path.dirname(out), exist_ok=True); z = pack.write(out, dict(clips=C, size=1.72, stand=float(m.stand), leg=float(m.leg), sole=float(m.sole), ball=float(m.ball), pts={k: [int(b), *[round(float(x), 4) for x in v]] for k, (b, v) in m.pt.items()}), dict(q=np.concatenate(q), r=np.concatenate(r), a=np.concatenate(a), f=np.concatenate(f))); print(f'{len(C)} ท่า {o} เฟรม {z[0] / 1e6:.2f} -> {z[1] / 1e6:.2f} MB')


if __name__ == '__main__': run(os.environ['MUAY_CLIPS'], *sys.argv[1:])
