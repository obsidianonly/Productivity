"""ขั้นที่ 15: ปั้นตัวละครของเกมมวย (นักมวย อันธพาล หัวหน้าแก๊ง ตำรวจ ชาวบ้าน ครูมวย)

ต้องมี:  npm pack ara3d-data@1.4.0 แล้วแตกไฟล์ (โครงร่างคน MakeHuman แจกแบบ CC0)
ใช้งาน:  MUAY_ASSETS=/ที่อยู่/package/assets/ python 15_muay_people.py [tex] [ชื่อตัวละคร ...]
         ไม่ใส่ชื่อ = ทำทุกตัว (แยกทำพร้อมกันหลายหน่วยประมวลผล)
ผลลัพธ์: muay/data/cast-*.bin, muay/tex/cast-*.webp
"""
import json, os, subprocess, sys
from pathlib import Path
HERE = Path(__file__).resolve().parent; sys.path.insert(0, str(HERE / 'muay'))
OUT = Path(os.environ.get('MUAY_OUT', HERE.parent / 'muay')); SCALE = 2.5  # ต้องตรงกับ SCALE ใน muay/js/cast.js


def save(name, spec):
    import numpy as np, rig as R, pack as K, cast as C
    from mesh import Part
    q = C.make(name); p, L, J, B = q.build(spec.get('budget', (None, 7000, 1500))); toon = 'toon' in spec; b, w = R.top4(p.W); wi = np.round(w * 255).astype(int); wi[:, 0] += 255 - wi.sum(1); M = np.zeros((len(p.V), 4, 3)) if p.M is None else p.M
    mor = np.zeros((len(p.V), 4, 4), 'i1'); mor[..., :3] = np.clip(np.round(M / .025 * 127), -127, 127); r = q.rig; idx = np.concatenate([f.astype('<u2').ravel() for f in L]); o = np.cumsum([0] + [f.size for f in L]); assert len(p.V) < 65536, len(p.V)
    assert np.abs(p.V).max() < SCALE, np.abs(p.V).max()
    meta = dict(kind='cast', name=name, scale=SCALE, n=len(p.V), lod=[[int(o[i]), int(L[i].size)] for i in range(len(L))], J=np.round(J, 5).ravel().tolist(), B=np.round(K.quat(B), 5).ravel().tolist(), o=np.round(r.o, 5).ravel().tolist(), height=round(r.height, 4), stand=round(r.stand, 4), leg=round(r.leg, 4), sole=round(r.sole, 4), ball=round(r.ball, 4),
                tip={k: np.round(v, 4).tolist() for k, v in r.tip.items()}, arm=round(float(np.linalg.norm(r.o[R.I['foreL']]) + np.linalg.norm(r.o[R.I['handL']])), 4))
    if toon: meta['toon'] = q.meta(); meta['pts'] = q.points(); sheets(q)
    arr = dict(pos=np.round(np.c_[p.V, np.zeros(len(p.V))] / SCALE * 32767).astype('<i2'), nrm=np.c_[np.round(p.N * 127), np.round(p.ao * 127)].astype('i1'), uv=np.round(np.clip(p.UV, 0, 1) * 65535).astype('<u2'), key=np.stack([p.layer, p.nl, p.slot, p.kind], 1).astype('u1'), bone=b.astype('u1'), wgt=wi.astype('u1'), mor=mor, idx=idx)
    (OUT / 'data').mkdir(parents=True, exist_ok=True); s = K.write(OUT / 'data' / f'cast-{name}.bin', meta, arr); print(name, len(p.V), 'จุด', [len(f) for f in L], 'สามเหลี่ยม', '%d KB' % (s[1] / 1000), flush=True)


def sheets(q):
    """แผ่นลายของตัวการ์ตูน (สองแผ่นต่อตัว ต่อท้ายแผ่นของคน); ช่อง A = ระยะจากเส้นหมึก ต้องไม่บีบจนเพี้ยน"""
    from PIL import Image
    (OUT / 'tex').mkdir(parents=True, exist_ok=True)
    for i, a in enumerate(q.sheets()): Image.fromarray(a).save(OUT / 'tex' / f'cast-{q.LAYER + i:02d}.webp', quality=86, alpha_quality=100, method=6, exact=True)


def textures():
    import tex; from PIL import Image
    (OUT / 'tex').mkdir(parents=True, exist_ok=True); n = 0
    for k, a in tex.build().items():
        f = OUT / 'tex' / f'cast-{tex.LAYER[k]:02d}.webp'; im = Image.fromarray(a)
        if k == 'gear': im.save(f, lossless=True, method=6, exact=True)
        else: im.save(f, quality=80 if k in ('heroM', 'headM', 'heroF', 'headF') else 72, alpha_quality=80 if k in ('hairA', 'hairB', 'misc') else 55, method=6, exact=True)
        n += f.stat().st_size
    print('แผ่นลาย', len(tex.NAMES), 'แผ่น %.1f MB' % (n / 1e6))


if __name__ == '__main__':
    a = sys.argv[1:]
    if a and a[0] == '--one': import cast; save(a[1], cast.CAST[a[1]]); sys.exit()
    import cast; jobs = [x for x in (a or ['tex', *cast.CAST])]; run = []; env = {**os.environ, 'OPENBLAS_NUM_THREADS': '1', 'OMP_NUM_THREADS': '1'}
    if 'tex' in jobs: jobs.remove('tex'); textures()
    while jobs or run:
        while jobs and len(run) < 4: run.append(subprocess.Popen([sys.executable, __file__, '--one', jobs.pop(0)], env=env))
        r = run.pop(0); r.wait(); assert r.returncode == 0
