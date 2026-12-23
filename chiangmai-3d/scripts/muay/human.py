"""ร่างคน: อ่านโครงร่าง MakeHuman (CC0) จากแพ็กเกจ ara3d-data แล้วผสมรูปร่างตามเพศ วัย กล้ามเนื้อ น้ำหนัก ส่วนสูง

หน่วยที่คืน: เมตร, แกน X ขวาของภาพ (ซ้ายของตัว), Y ขึ้น, Z ไปข้างหน้า
"""
import gzip, itertools, json, os, struct
from functools import lru_cache
import numpy as np

ASSETS = os.environ.get('MUAY_ASSETS', '')
TYPES = dict(Uint32Array='<u4', Float32Array='<f4', Uint8Array='u1', Int16Array='<i2', Uint16Array='<u2', Int8Array='i1', Int32Array='<i4')


@lru_cache(None)
def pack(name):
    b = gzip.decompress(open(os.path.join(ASSETS, name), 'rb').read()); n = struct.unpack_from('<I', b, 4)[0]; h = json.loads(b[8:8 + n])
    o = 8 + n
    return h['meta'], {a['name']: np.frombuffer(b, TYPES[a['type']], a['length'], o + a['offset']) for a in h['arrays']}


class Targets:
    def __init__(self):
        m, a = pack('targets.pack'); self.t = m['targets']; self.a = a
        self.d = np.stack([(a[k + 'lo'].astype(np.uint16) | a[k + 'hi'].astype(np.uint16) << 8).astype(np.int16) for k in 'xyz'], 1)

    def add(self, P, name, w):
        if abs(w) < 1e-6: return
        s, n, k = self.t[name]                                                  # เลขจุดและระยะขยับเก็บเป็นผลต่างจากตัวก่อนหน้า
        if n: P[np.cumsum(self.a['idx'][s:s + n].astype(np.int64))] += np.cumsum(self.d[s:s + n].astype(np.int64), 0).astype(np.int16) * (k * w)


@lru_cache(None)
def base(): return pack('base.pack')


@lru_cache(None)
def targets(): return Targets()


def tri(v, lo, mid, hi):
    """0..1 -> น้ำหนักของค่าต่ำ กลาง สูง"""
    return {lo: max(0., 1 - 2 * v), mid: 1 - abs(2 * v - 1), hi: max(0., 2 * v - 1)}


def body(sex=1., age=.5, muscle=.5, weight=.5, height=.5, prop=.5, race='asian', cup=.5, firm=.5, extra=()):
    """คืนตำแหน่งจุดทั้ง 19,158 จุด (รวมจุดช่วย) หน่วยเมตร"""
    m, a = base(); T = targets(); P = a['positions'].reshape(-1, 3).astype(np.float64).copy()
    S = {'male': sex, 'female': 1 - sex}; A = {'young': 1 - max(0, 2 * age - 1) - max(0, 1 - 2 * age), 'old': max(0, 2 * age - 1), 'child': max(0, 1 - 2 * age)}
    M = tri(muscle, 'minmuscle', 'averagemuscle', 'maxmuscle'); W = tri(weight, 'minweight', 'averageweight', 'maxweight'); H = tri(height, 'minheight', '', 'maxheight'); Q = tri(prop, 'uncommonproportions', '', 'idealproportions')
    C = tri(cup, 'mincup', 'averagecup', 'maxcup'); F = tri(firm, 'minfirmness', 'averagefirmness', 'maxfirmness')
    for (s, x), (g, y) in itertools.product(S.items(), A.items()):
        w = x * y
        if w <= 0: continue
        T.add(P, f'macrodetails/{race}-{s}-{g}', w)
        for (mm, z), (ww, u) in itertools.product(M.items(), W.items()):
            k = w * z * u
            if k <= 0: continue
            T.add(P, f'macrodetails/universal-{s}-{g}-{mm}-{ww}', k)
            for h, v in H.items():
                if h and v > 0: T.add(P, f'macrodetails/height/{s}-{g}-{mm}-{ww}-{h}', k * v)
            for q, v in Q.items():
                if q and v > 0: T.add(P, f'macrodetails/proportions/{s}-{g}-{mm}-{ww}-{q}', k * v)
            if s == 'female':
                for (c, v), (f, r) in itertools.product(C.items(), F.items()):
                    n = f'breast/{s}-{g}-{mm}-{ww}-{c}-{f}'
                    if v * r > 0 and n in T.t: T.add(P, n, k * v * r)
    for n, w in (extra.items() if isinstance(extra, dict) else extra):
        both = [n] if '/' in n and not n.split('/')[1].startswith('*') else [n.replace('*', 'l'), n.replace('*', 'r')]
        for q in both: T.add(P, q, w)
    P *= .1; P[:, 1] -= P[:13380, 1].min(); return P


def joints(P):
    return {k: P[v].mean(0) for k, v in base()[0]['joints'].items()}


def bones(): return base()[0]['bones']


def weights():
    """ตารางน้ำหนักกระดูก 163 ชิ้นของทุกจุด (19158 x 163)"""
    a = base()[1]; o = a['wOff'].astype(np.int64); W = np.zeros((len(o) - 1, 163)); r = np.repeat(np.arange(len(o) - 1), np.diff(o)); W[r, a['wBone']] = a['wVal']; return W


def faces():
    a = base()[1]; return a['faceVerts'].reshape(-1, 4).astype(np.int64), a['faceUVs'].reshape(-1, 4).astype(np.int64), a['uvs'].reshape(-1, 2).astype(np.float64)


class Proxy:
    """เสื้อผ้า ผม ตา ที่ยึดกับผิวร่าง แล้วปรับตามรูปร่างเอง"""
    def __init__(self, name):
        self.m, a = pack(f'proxies/{name}.pack'); self.a = a; n = self.n = len(a['refs']) // 3
        self.refs = a['refs'].reshape(n, 3).astype(np.int64); self.w = a['weights'].reshape(n, 3).astype(np.float64); self.off = a['offsets'].reshape(n, 3).astype(np.float64)
        self.size = a['faceSizes']; self.f = a['faceVerts']; self.fu = a['faceUVs']; self.uv = a['uvs'].reshape(-1, 2).astype(np.float64); self.gone = a['deleteVerts']

    def fit(self, P):
        s = np.array([abs(P[i, k] - P[j, k]) / d for k, (i, j, d) in enumerate(self.m['scale'])]) if self.m.get('scale') else np.full(3, .1)
        return (P[self.refs] * self.w[..., None]).sum(1) + self.off * s

    def skin(self, W): return (W[self.refs] * self.w[..., None]).sum(1)

    def polys(self):
        """[(มุม, uv)] ต่อหน้า"""
        o = np.concatenate([[0], np.cumsum(self.size.astype(np.int64))]) if self.size.max() != 4 or len(self.f) != 4 * len(self.size) else None
        if o is None: return self.f.reshape(-1, 4).astype(np.int64), self.fu.reshape(-1, 4).astype(np.int64)
        return [self.f[o[i]:o[i + 1]] for i in range(len(self.size))], [self.fu[o[i]:o[i + 1]] for i in range(len(self.size))]
