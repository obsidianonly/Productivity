"""เครื่องมือปั้นผิว: ชิ้นส่วน ลดจำนวนสามเหลี่ยม แบ่งผิวละเอียด และห่อผิวใหม่"""
import numpy as np
from scipy.spatial import cKDTree

unit = lambda v: v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-12)


def tris(F):
    """สี่เหลี่ยม -> สามเหลี่ยม (จุดที่ 4 ซ้ำจุดแรก = สามเหลี่ยมอยู่แล้ว)"""
    F = np.asarray(F); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return T[(T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])]


def normals(V, T, n=None):
    c = np.cross(V[T[:, 1]] - V[T[:, 0]], V[T[:, 2]] - V[T[:, 0]]); N = np.zeros((n or len(V), 3))
    for k in range(3): np.add.at(N, T[:, k], c)
    return unit(N)


def edges(F):
    E = np.concatenate([F[:, [k, (k + 1) % F.shape[1]]] for k in range(F.shape[1])]); E = E[E[:, 0] != E[:, 1]]; return E


def smooth(V, F, k=1, lam=.5, keep=None, W=None):
    """เกลี่ยผิว (Laplacian) เฉพาะจุดที่ไม่ถูกล็อก"""
    E = np.unique(np.sort(edges(F), 1), axis=0); n = len(V); V = V.copy(); d = np.zeros(n); np.add.at(d, E[:, 0], 1); np.add.at(d, E[:, 1], 1); w = np.ones(n) if W is None else W
    for _ in range(k):
        S = np.zeros_like(V); np.add.at(S, E[:, 0], V[E[:, 1]]); np.add.at(S, E[:, 1], V[E[:, 0]]); M = S / np.maximum(d, 1)[:, None]; st = (lam * w)[:, None] * (M - V)
        if keep is not None: st[keep] = 0
        V += st
    return V


def catmull(V, F, X=()):
    """แบ่งผิวละเอียดหนึ่งชั้น (Catmull-Clark แบบง่าย); X = ค่าประจำจุดอื่น ๆ ที่แบ่งตามเชิงเส้น"""
    F = np.asarray(F); n = len(V); tri = F[:, 3] == F[:, 0]
    c = V[F].mean(1); c[tri] = V[F[tri][:, :3]].mean(1); E = np.sort(edges_quads(F), 1); U, inv, cnt = np.unique(E, axis=0, return_inverse=True, return_counts=True); inv = inv.reshape(4, -1).T
    mid = V[U].mean(1); fs = np.zeros((len(U), 3)); 
    for k in range(4): np.add.at(fs, inv[:, k], c)
    edge = cnt == 2; ep = mid.copy(); ep[edge] = (mid[edge] * 2 + fs[edge]) / 4
    # จุดเดิม
    fc = np.zeros((n, 3)); fn = np.zeros(n); 
    for k in range(4): np.add.at(fc, F[:, k], c); np.add.at(fn, F[:, k], 1)
    ec = np.zeros((n, 3)); en = np.zeros(n); np.add.at(ec, U[:, 0], mid); np.add.at(ec, U[:, 1], mid); np.add.at(en, U.ravel(), 1)
    bd = np.zeros(n, bool); bd[U[cnt == 1].ravel()] = True; bs = np.zeros((n, 3)); bn = np.zeros(n); B = U[cnt == 1]; np.add.at(bs, B[:, 0], V[B[:, 1]]); np.add.at(bs, B[:, 1], V[B[:, 0]]); np.add.at(bn, B.ravel(), 1)
    m = np.maximum(en, 1)[:, None]; NV = (fc / np.maximum(fn, 1)[:, None] + 2 * ec / m + (m - 3) * V) / m; NV[bd] = (V[bd] * 6 + bs[bd] * 2 / np.maximum(bn[bd], 1)[:, None] * 1) / 8; NV[en == 0] = V[en == 0]
    ne, nf = n, n + len(U); G = np.stack([F, ne + inv, np.repeat((nf + np.arange(len(F)))[:, None], 4, 1), ne + np.roll(inv, 1, 1)], 2).reshape(-1, 4)
    out = [np.concatenate([x, x[U].mean(1), x[F].mean(1)]) for x in X]; return (np.concatenate([NV, ep, c]), G, *out)


def edges_quads(F): return np.concatenate([F[:, [k, (k + 1) % 4]] for k in range(4)])


class Part:
    """ชิ้นส่วนผิวหนึ่งชิ้น: จุดแยกตามตำแหน่ง+uv แล้ว
    layer = แผ่นสี, nl = แผ่นนูน (255 = ไม่มี), slot = ช่องย้อมสี 0-7 (255 = ไม่ย้อม), kind = ชนิดผิว"""
    SKIN, CLOTH, SATIN, HAIR, ROPE, HARD, METAL, EYE = range(8)

    def __init__(self, V, F, UV, W, layer=0, nl=255, slot=255, kind=1, N=None, ao=None, name='', M=None):
        self.V = np.asarray(V, float); self.F = np.asarray(F, np.int64); self.UV = np.asarray(UV, float); self.W = np.asarray(W, float); n = len(self.V); f = lambda x: np.full(n, x) if np.isscalar(x) else np.asarray(x)
        self.N = normals(self.V, self.F) if N is None else np.asarray(N, float); self.layer, self.nl, self.slot, self.kind = map(f, (layer, nl, slot, kind)); self.ao = np.ones(n) if ao is None else np.asarray(ao, float); self.name = name; self.M = M; self.lock = np.zeros(n, bool)

    @staticmethod
    def split(V, F, FU, UV, N=None, **attr):
        """รวมคู่ (จุด, uv) ที่ซ้ำ -> จุดเดียว; F, FU = สามเหลี่ยม; attr = ค่าประจำจุดเดิม"""
        k = F.astype(np.int64).ravel() * (len(UV) + 1) + FU.astype(np.int64).ravel(); u, i, inv = np.unique(k, return_index=True, return_inverse=True); v = F.ravel()[i]; t = FU.ravel()[i]
        N = normals(V, F) if N is None else N; at = {a: (b[v] if isinstance(b, np.ndarray) and len(b) == len(V) else b) for a, b in attr.items()}; return Part(V[v], inv.reshape(-1, 3), UV[t], N=N[v], **at)

    def take(self, F):
        """เหลือเฉพาะสามเหลี่ยม F"""
        u, inv = np.unique(F, return_inverse=True); g = lambda a: a[u] if a is not None else None; q = Part(self.V[u], inv.reshape(-1, 3), self.UV[u], self.W[u], g(self.layer), g(self.nl), g(self.slot), g(self.kind), g(self.N), g(self.ao), self.name, g(self.M)); q.lock = self.lock[u]; return q

    def simplify(self, n, wn=.6, wu=1.2, err=.05, lock_border=True, focus=None):
        """ลดเหลือ n สามเหลี่ยม โดยคงขอบ รอยต่อลาย และทิศผิว; focus = ความสำคัญเพิ่มต่อจุด"""
        if len(self.F) <= n: return self
        return self.take(reduce_index(self, self.F, n, wn, wu, err, lock_border, focus))


def limbs(W):
    """น้ำหนักรวมตามแขนขา: รวมกระดูกช่วยและสปริงชายผ้าเข้ากับกระดูกหลัก ผ้าขาซ้ายกับขวาจึงไม่ถูกยุบเข้าหากัน"""
    from rig import S; Q = np.array(W[:, :22], float)
    for s in 'LR':
        for a, b in (('thigh', ('hip', 'thighTw', 'clF', 'clO', 'clB')), ('arm', ('shoulder', 'armTw')), ('fore', ('elbow', 'foreTw')), ('shin', ('knee',))): Q[:, S[a + s]] += W[:, [S[k + s] for k in b]].sum(1)
    return Q


def reduce_index(p, F, n, wn=.6, wu=1.2, err=.05, lock_border=True, focus=None, welded=False):
    import ctypes as c; from meshoptimizer._loader import lib
    f = lib.meshopt_simplifyWithAttributes; P = c.POINTER; f.restype = c.c_size_t; f.argtypes = [P(c.c_uint), P(c.c_uint), c.c_size_t, P(c.c_float), c.c_size_t, c.c_size_t, P(c.c_float), c.c_size_t, P(c.c_float), c.c_size_t, P(c.c_ubyte), c.c_size_t, c.c_float, c.c_uint, P(c.c_float)]
    A = np.concatenate([p.N, p.UV] + ([focus[:, None]] if focus is not None else []) + [limbs(p.W) * .5], 1)[:, :32]; A = np.ascontiguousarray(A, np.float32); aw = np.ones(A.shape[1], np.float32); aw[:3] = wn; aw[3:5] = wu
    I = np.ascontiguousarray(F, np.uint32).ravel(); V = np.ascontiguousarray(p.V, np.float32); out = np.zeros_like(I); lock = np.ascontiguousarray(p.lock, np.uint8); g = lambda a, t: a.ctypes.data_as(P(t))
    k = f(g(out, c.c_uint), g(I, c.c_uint), len(I), g(V, c.c_float), len(V), 12, g(A, c.c_float), A.shape[1] * 4, g(aw, c.c_float), len(aw), g(lock, c.c_ubyte), int(n) * 3, float(err), 1 if lock_border else 0, None)
    G = out[:k].reshape(-1, 3).astype(np.int64)
    if len(G) > n * 1.35 and not lock_border and not welded:                    # ผ้าที่ลายแยกเป็นชิ้นเล็ก: เชื่อมจุดที่ตำแหน่งเดียวกันก่อนแล้วลดใหม่
        _, first, inv = np.unique(np.round(p.V / 2e-4).astype(np.int64), axis=0, return_index=True, return_inverse=True); H = first[inv.ravel()][F]; H = H[(H[:, 0] != H[:, 1]) & (H[:, 1] != H[:, 2]) & (H[:, 0] != H[:, 2])]
        G2 = reduce_index(p, H, n, wn, wu * .1, err * 1.6, False, focus, True); G = G2 if len(G2) < len(G) else G
        soft = p.kind[F[0, 0]] in (Part.CLOTH, Part.SATIN, Part.HARD)                    # ผ้าและรองเท้าต้องคงรูป ใช้แบบหยาบเมื่อจำเป็นจริง ๆ
        if err > .2 and len(G) > n * (6 if soft else 1.6): G = sloppy(p, G, int(n * (3 if soft else 1.4)))
    return G


def far(p, F, n):
    """ผ้าระดับไกล: เชื่อมจุดซ้ำ คงขอบชายเสื้อและปลายขากางเกงไว้ ขาจึงไม่หด"""
    _, first, inv = np.unique(np.round(p.V / 2e-4).astype(np.int64), axis=0, return_index=True, return_inverse=True); H = first[inv.ravel()][F]; H = H[(H[:, 0] != H[:, 1]) & (H[:, 1] != H[:, 2]) & (H[:, 0] != H[:, 2])]
    G = reduce_index(p, H, n, .3, .02, .06, True, None, True); return G if len(G) < n * 4 else sloppy(p, H, n * 3)


def sloppy(p, F, n):
    """ลดแบบไม่สนรอยต่อ ใช้กับระดับไกลเท่านั้น"""
    import ctypes as c; from meshoptimizer._loader import lib
    f = lib.meshopt_simplifySloppy; P = c.POINTER; I = np.ascontiguousarray(F, np.uint32).ravel(); V = np.ascontiguousarray(p.V, np.float32); out = np.zeros_like(I); g = lambda a, t: a.ctypes.data_as(P(t)); e = c.c_float(0)
    k = f(g(out, c.c_uint), g(I, c.c_uint), len(I), g(V, c.c_float), len(V), 12, int(n) * 3, c.c_float(.2), c.byref(e)); G = out[:k].reshape(-1, 3).astype(np.int64); return G if 0 < len(G) < len(F) else F


def merge(parts):
    c = lambda a: np.concatenate([getattr(p, a) for p in parts]); o = np.cumsum([0] + [len(p.V) for p in parts]); q = Part(c('V'), np.concatenate([p.F + k for p, k in zip(parts, o)]), c('UV'), c('W'), c('layer'), c('nl'), c('slot'), c('kind'), c('N'), c('ao'))
    m = next((p.M.shape[1:] for p in parts if p.M is not None), None); q.M = None if m is None else np.concatenate([p.M if p.M is not None else np.zeros((len(p.V), *m)) for p in parts]); q.lock = c('lock'); return q


def near_weights(V, src, W, k=6):
    """ขอน้ำหนักกระดูกจากผิวที่ใกล้ที่สุด"""
    d, i = cKDTree(src).query(V, k=k); w = 1 / np.maximum(d, 1e-4) ** 2; w /= w.sum(1, keepdims=True); return (W[i] * w[..., None]).sum(1)


def tube(path, radius, seg=8, up=None, closed=False, uv=(0, 0, 1, 1), flat=1.):
    """ท่อตามเส้น path (n x 3); คืน V, F, UV"""
    path = np.asarray(path, float); n = len(path); r = np.broadcast_to(np.asarray(radius, float), (n,)); t = np.gradient(path, axis=0) if not closed else np.roll(path, -1, 0) - np.roll(path, 1, 0); t = unit(t)
    u = np.zeros_like(path); ref = np.array([0, 1., 0]) if up is None else np.asarray(up, float); u[0] = unit(ref - t[0] * (t[0] @ ref)) if abs(t[0] @ ref) < .98 else unit(np.cross(t[0], [1., 0, 0]))
    for i in range(1, n): u[i] = unit(u[i - 1] - t[i] * (u[i - 1] @ t[i]))
    b = np.cross(t, u); a = np.linspace(0, 2 * np.pi, seg + 1); V = (path[:, None] + r[:, None, None] * (np.cos(a)[None, :, None] * u[:, None] * flat + np.sin(a)[None, :, None] * b[:, None])); m = n + (1 if closed else 0)
    if closed: V = np.concatenate([V, V[:1]])
    A = np.linspace(uv[0], uv[2], seg + 1); L = np.linspace(uv[1], uv[3], m); UV = np.stack(np.broadcast_arrays(A[None], L[:, None]), -1); q = np.arange(m * (seg + 1)).reshape(m, seg + 1); F = np.stack([q[:-1, :-1], q[1:, :-1], q[1:, 1:], q[:-1, 1:]], -1).reshape(-1, 4)
    return V.reshape(-1, 3), tris(F), UV.reshape(-1, 2)


def grid(V, uv=(0, 0, 1, 1), wrap=False):
    """ผิวจากตารางจุด (แถว x หลัก x 3)"""
    a, b = V.shape[:2]; q = np.arange(a * b).reshape(a, b); F = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4); U = np.stack(np.broadcast_arrays(np.linspace(uv[0], uv[2], b)[None], np.linspace(uv[1], uv[3], a)[:, None]), -1); return V.reshape(-1, 3), tris(F), U.reshape(-1, 2)


def ao(V, N, occ_V, occ_F, rays=48, dist=.35, seed=1):
    """แสงฟ้าที่ถูกบังโดยตัวเอง (0 มืด - 1 โล่ง) ยิงรังสีด้วยเครื่องมือของ Blender"""
    import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
    t = BVHTree.FromPolygons([tuple(v) for v in occ_V], [tuple(map(int, f)) for f in occ_F]); g = np.random.default_rng(seed); d = unit(g.normal(size=(rays, 3))); out = np.zeros(len(V))
    for i, (v, n) in enumerate(zip(V, N)):
        o = Vector(v + n * .004); s = w = 0.
        for q in d:
            c = float(q @ n)
            if c < .05: continue
            h = t.ray_cast(o, Vector(q), dist); w += c; s += c * (1. if h[0] is None else min(1., (h[3] / dist)) ** 1.5 * .8)
        out[i] = s / max(w, 1e-6)
    return out
