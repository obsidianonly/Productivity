"""สร้างลิงแสมและลิงกังหัวโจกของเขาตังกวน -> muay/sk/data/cast-ape*.bin และแผ่นลาย muay/sk/tex/cast-25/26.webp

ใช้: python scripts/34_songkhla_ape.py [apeM] [apeB] [clips]   (ไม่ใส่ชื่อ = ปั้นทั้งสองตัวพร้อมกัน แล้วทำท่าทาง clips-ape.bin)
"""
import subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path[:0] = [str(HERE / 'muay')]; OUT = HERE.parent / 'muay' / 'sk'; SCALE = 2.5


def save(name):
    import numpy as np, rig as R, pack as K, ape; from PIL import Image
    q = ape.Ape(name); p, L, J, B = q.build(); b, w = R.top4(p.W); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); M = np.zeros((len(p.V), 4, 3)) if p.M is None else p.M; mor = np.zeros((len(p.V), 4, 4), 'i1'); mor[..., :3] = np.clip(np.round(M / .025 * 127), -127, 127); r = q.rig; idx = np.concatenate([f.astype('<u2').ravel() for f in L]); o = np.cumsum([0] + [f.size for f in L]); assert len(p.V) < 65536 and np.abs(p.V).max() < SCALE, (len(p.V), np.abs(p.V).max())
    meta = dict(kind='cast', name=name, scale=SCALE, n=len(p.V), lod=[[int(o[i]), int(L[i].size)] for i in range(3)], J=np.round(J, 5).ravel().tolist(), B=np.round(K.quat(B), 5).ravel().tolist(), o=np.round(r.o, 5).ravel().tolist(), height=round(r.height, 4), stand=round(r.stand, 4), leg=round(r.leg, 4), sole=round(r.sole, 4), ball=round(r.ball, 4), tip={k: np.round(v, 4).tolist() for k, v in r.tip.items()}, arm=round(float(np.linalg.norm(r.o[R.I['foreL']]) + np.linalg.norm(r.o[R.I['handL']])), 4), ape=q.meta(), pts=q.points())
    arr = dict(pos=np.round(np.c_[p.V, np.zeros(len(p.V))] / SCALE * 32767).astype('<i2'), nrm=np.c_[np.round(p.N * 127), np.round(p.ao * 127)].astype('i1'), uv=np.round(np.clip(p.UV, 0, 1) * 65535).astype('<u2'), key=np.stack([p.layer, p.nl, p.slot, p.kind], 1).astype('u1'), bone=b.astype('u1'), wgt=wi.astype('u1'), mor=mor, idx=idx)
    s = K.write(OUT / 'data' / f'cast-{name}.bin', meta, arr); im = Image.fromarray(q.paint()); im.save(OUT / 'tex' / f'cast-{q.c["sheet"]}.webp', quality=82, alpha_quality=80, method=6, exact=True); print(name, len(p.V), 'จุด', [len(f) for f in L], 'สามเหลี่ยม', '%d KB' % (s[1] / 1000), flush=True)


if __name__ == '__main__':
    a = sys.argv[1:]
    if a == ['clips'] or a[:2] == ['clips', '-v']:
        import ape_act; rep = ape_act.run(OUT / 'data' / 'clips-ape.bin', OUT / 'data' / 'cast-apeM.bin'); print('\n'.join(rep) if a[1:] else ''); sys.exit()
    if len(a) == 1: save(a[0]); sys.exit()
    for g in ([['apeM'], ['apeB']], [['clips']]) if not a else ([[n] for n in a],):
        for r in [subprocess.Popen([sys.executable, __file__, *n]) for n in g]: assert r.wait() == 0
