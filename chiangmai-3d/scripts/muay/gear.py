"""เครื่องแต่งกายมวยที่ปั้นเอง: กางเกงมวย เชือกคาดหมัด มงคล ประเจียด แองเกิล หมวก เข็มขัด ผ้าคาด"""
import numpy as np
import bpy                                                                        # ทำให้เรียก mathutils ได้
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import rig as R, mesh as M
from mesh import Part, unit

I, S = R.I, R.S


class Skin:
    """ผิวร่างที่ใช้วัดขนาดเครื่องแต่งกาย"""
    def __init__(self, P, F, W, rig):
        self.P, self.F, self.W, self.rig = P[:13380], F, W[:13380], rig; self.t = BVHTree.FromPolygons([tuple(v) for v in self.P], [tuple(map(int, f)) for f in F]); from scipy.spatial import cKDTree; self.k = cKDTree(self.P)

    def ray(self, o, d, far=.6):
        """จุดผิวด้านนอกสุดตามแนว d จากแกน o (ยิงจากข้างนอกเข้ามา)"""
        d = unit(np.asarray(d, float)); s = o + d * far; h = self.t.ray_cast(Vector(s), Vector(-d), far); return (np.array(h[0]), np.array(h[1])) if h[0] is not None else (np.array(o, float), d)

    def weight(self, V, k=8): return M.near_weights(V, self.P, self.W, k)


def around(sk, o, x, z, n, a0=0., a1=2 * np.pi, far=.235):
    """รัศมีผิวรอบแกน o; มุม 0 = ทิศ z, 90 องศา = ทิศ x"""
    a = np.linspace(a0, a1, n); return a, np.array([np.linalg.norm(sk.ray(o, np.sin(t) * x + np.cos(t) * z, far)[0] - o) for t in a])


def middle(sk, y, z, k):
    """จุดกลางหน้าและกลางหลังของผ้าที่ระดับ y; k = 1 ผ้าขึงข้ามร่องระหว่างขาและก้น ไม่ยุบลงไปในร่อง"""
    out = []
    for sg, w in ((1, .92), (-1, .88)): q = [sg * (sk.ray(np.array([x, y, z]), (0, 0, sg))[0][2]) for x in np.linspace(-.15, .15, 31)]; out.append(np.array([0, y, sg * (q[15] + (max(q) - q[15]) * k * w)]))
    return out


def hull(r, a):
    """ทำให้เส้นรอบโป่งแบบผ้าขึง (ไม่เว้าเข้า)"""
    q = np.stack([r * np.sin(a), r * np.cos(a)], 1); n = len(a); out = r.copy()
    for i in range(n):
        d = np.array([np.sin(a[i]), np.cos(a[i])]); best = r[i]
        for j in range(n):
            for k in range(j + 1, n):
                w = (a[k] - a[j]); 
                if not (a[j] <= a[i] <= a[k]) or w > 1.9: continue
                e = q[k] - q[j]; den = d[0] * e[1] - d[1] * e[0]
                if abs(den) < 1e-9: continue
                t = (q[j][0] * e[1] - q[j][1] * e[0]) / den
                if t > best: best = t
        out[i] = best
    return out


BAND = .205                                                                                # สัดส่วนขอบเอวในแผ่นลายกางเกง ตรงกับ tex.shorts


def shorts(sk, layer, box=(0, .5, 1, 1), slot=1, flare=.66, length=.47, high=.0, seed=3):
    """กางเกงมวย: ขอบเอวรัด ชายบาน มีริ้วผ้า; box = พื้นที่ลายรอบตัว (หลังขวา-หน้า-หลังซ้าย)"""
    J, r = sk.rig.J, sk.rig; g = np.random.default_rng(seed); parts, hems, seam = [], [], {}; y1 = J[I['spine1']][1] + .036 + high; hip = J[I['hips']]
    low = sk.P[(np.abs(sk.P[:, 0]) < .012) & (sk.P[:, 1] < hip[1]) & (sk.P[:, 1] > hip[1] - .25)][:, 1].min() - .012; nc = 41; ni = 13; ph = g.uniform(0, 6.28, 6)
    for side in 'LR':
        sg = 1 if side == 'L' else -1; A, K = J[I['thigh' + side]], J[I['shin' + side]]; hem = A + (K - A) * length; ys = np.concatenate([np.linspace(y1, y1 - .078, 5), np.linspace(y1 - .098, low, 9), np.linspace(low - .02, hem[1], 13)]); nu = 13; rows, inner = [], []; ax = lambda y: A + (K - A) * np.clip((A[1] - y) / (A[1] - K[1]), -.6, 1)
        for i, y in enumerate(ys):
            t = np.clip((y1 - y) / (y1 - low), 0, 1); leg = np.clip((low - y) / (low - hem[1]), 0, 1); a = ax(y); c = np.array([a[0] * min(1, max(0, (t - .15) / .85)), y, a[2] * .8 - .004]); top = y > low - 1e-6
            if top:                                                                               # เหนือเป้า: ครึ่งตัว จากกลางหน้า อ้อมข้าง ไปกลางหลัง
                f, b = middle(sk, y, c[2], np.clip((t - .20) / .28, 0, 1)); a0 = np.arctan2(-c[0], max(f[2] - c[2], .03)) if c[0] * sg > 1e-4 else 0.; a1 = np.pi - np.arctan2(-c[0], max(c[2] - b[2], .03)) if c[0] * sg > 1e-4 else np.pi
                if sg < 0: a0, a1 = -abs(a0), np.pi + abs(a1 - np.pi)
                else: a0, a1 = -abs(a0), np.pi + abs(a1 - np.pi)
            else: k = min(1, leg * 3); a0 = q0 * (1 - k) + -.95 * k; a1 = q1 * (1 - k) + (np.pi + .95) * k
            if top: q0, q1 = a0, a1
            x = np.array([sg * 1., 0, 0]); z = np.array([0, 0, 1.]); an, rad = around(sk, c, x, z, nc, a0, a1); rad = np.maximum(rad, hull(rad, an)) if t > .12 else rad
            if top and c[0] * sg > 1e-4: rad = np.where(np.sin(an) < -1e-3, np.minimum(rad, abs(c[0]) / np.maximum(-np.sin(an), 1e-3)), rad)   # ไม่ล้ำไปเกาะขาอีกข้าง
            u = np.linspace(0, 1, nc); body = .5 + .5 * np.cos((an - np.pi * .5) * 1.); off = .0045 + .013 * np.clip((t - .20) / .35, 0, 1) + flare * leg ** 1.15 * (.050 + .012 * np.sin(an * 1.) ** 2); fold = (.0006 + .0042 * leg + .0016 * np.clip((t - .2) * 2, 0, 1)) * (np.sin(an * 7 + ph[0]) + .55 * np.sin(an * 12 + ph[1] + leg) + .3 * np.sin(an * 19 + ph[2]))
            if i < 5: off = np.full(nc, .0062 if 0 < i < 4 else .0045); fold = .0006 * np.sin(an * 60)
            w = np.sin(np.clip((an - a0) / (a1 - a0), 0, 1) * np.pi) ** .35 if top else 1.; V = c + ((rad + off + fold * w)[:, None]) * (np.sin(an)[:, None] * x + np.cos(an)[:, None] * z)
            if top: V[0, 0] = V[-1, 0] = 0; V[0], V[-1] = seam.setdefault(i, (V[0].copy(), V[-1].copy()))      # ตะเข็บกลางตัวซ้ายขวาเป็นจุดเดียวกันพอดี
            if not top: V[:, 1] += (.010 * np.sin(an) + .034 * np.exp(-((an - np.pi / 2) / .34) ** 2)) * leg ** 1.8   # ชายกางเกงแหวกข้างสูงแบบกางเกงมวย
            if not top: V[:, 0] = sg * np.maximum(sg * V[:, 0], .006)                              # ขากางเกงสองข้างไม่ไขว้กัน
            rows.append(V)
            if i >= nu:                                                                           # ผ้าด้านในขา
                if i == nu: e0, e1 = V[-1], V[0]; s = np.linspace(0, 1, ni)[:, None]; mid = np.array([0, y - .002, (e0[2] + e1[2]) / 2]); q = (1 - s) ** 2 * e0 + 2 * s * (1 - s) * mid + s * s * e1; q[:, 0] = 0; q = seam.setdefault('in', q); inner.append(q)
                else:
                    n0, n1 = a1, a0 + 2 * np.pi; an2, r2 = around(sk, c, x, z, ni, n0, n1); q = c + (r2 + .010 + leg * .016 + fold[-1] * (1 - np.linspace(0, 1, ni)) + fold[0] * np.linspace(0, 1, ni))[:, None] * (np.sin(an2)[:, None] * x + np.cos(an2)[:, None] * z); q[0], q[-1] = V[-1], V[0]; k = min(1, leg * 5); q[1:-1, 0] = sg * np.maximum(sg * q[1:-1, 0], .006); inner.append(q)
        G = np.array(rows); x0, v0, x1, v1 = box; mid = (x0 + x1) / 2; half = (x1 - x0) / 2; yy = np.interp(-ys, [-ys.max(), -ys[4], -ys.min()], [1, 1 - BAND, 0]); V, F, UV = M.grid(G); uu = np.tile(np.linspace(0, 1, nc), len(ys)); UV = np.stack([mid + sg * uu * half * .998, v0 + (v1 - v0) * np.repeat(yy, nc)], 1); H_ = np.array(inner); Vi, Fi, _ = M.grid(H_); n0 = len(V); ui = np.tile(np.linspace(1, .93, ni), len(H_)); UVi = np.stack([mid + sg * ui * half * .998, v0 + (v1 - v0) * np.repeat(yy[nu:], ni)], 1)
        V = np.concatenate([V, Vi]); F = np.concatenate([F, Fi + n0]); UV = np.concatenate([UV, UVi]); F = F if sg < 0 else F[:, ::-1]
        # น้ำหนัก: ตามผิวใกล้สุด แล้วแบ่งให้กระดูกสปริงที่ชาย
        W0 = sk.weight(V, 12); W = np.zeros_like(W0); up = [S[n] for n in ('spine1', 'spine2', 'chest')]; W[:, S['spine1']] = W0[:, up].sum(1); out = np.clip((np.abs(V[:, 0]) - .012) / .075, 0, 1); out = out * out * (3 - 2 * out); leg = np.clip((low + .012 - V[:, 1]) / (low - hem[1]), 0, 1); th = sum(W0[:, S[n + s]] for n in ('thigh', 'thighTw', 'shin') for s in 'LR'); hp = sum(W0[:, S['hip' + s]] for s in 'LR')
        base = 1 - np.exp(-leg * 9.); above = V[:, 1] > low; T_ = np.where(above, th * out, np.maximum(base, th * out)); P_ = np.where(above, hp * out, (1 - T_) * .55 * np.clip(out + leg * 4, 0, 1)); T_ = np.clip(T_, 0, 1); P_ = np.clip(P_, 0, 1 - T_); tw = np.where(above, .5, .5 * np.exp(-leg * 3)); W[:, S['thigh' + side]] = T_ * (1 - tw); W[:, S['thighTw' + side]] = T_ * tw; W[:, S['hip' + side]] = P_; W[:, S['spine1']] *= (1 - T_ - P_); W[:, 0] = np.clip(1 - W.sum(1), 0, 1); W /= W.sum(1, keepdims=True)
        lg = np.clip((low + .02 - V[:, 1]) / (low - hem[1]), 0, 1) ** 1.25 * .9; d = V - np.array([ax(y) for y in V[:, 1]]); ang = np.arctan2(sg * d[:, 0], d[:, 2]); wf = np.clip(np.cos(ang), 0, 1) ** 1.5; wb = np.clip(-np.cos(ang), 0, 1) ** 1.5; wo = np.clip(np.sin(ang), 0, 1) ** 1.5; s = wf + wb + wo + .15
        hems.append([(n + side, lg * w / s) for n, w in (('clF', wf), ('clB', wb), ('clO', wo))])
        parts.append(Part(V, F, UV, W, layer, slot=slot, kind=Part.SATIN, name='shorts' + side))
    q = M.merge(parts); q.V = knead(sk, q.V, q.F, low, hem[1]); q.W = relax(q.V, q.F, q.W, 16, q.V[:, 1] > y1 - .07); o = 0
    q.W = web(q.V, q.F, q.W, (q.V[:, 1] < low + .06) & (q.V[:, 1] > low - .8 * (low - hem[1])) & (np.abs(q.V[:, 0]) < .14))
    for p, hm in zip(parts, hems):                                                                # แบ่งน้ำหนักให้กระดูกสปริงหลังเกลี่ย
        n = len(p.V); q.W[o:o + n] *= (1 - sum(w for _, w in hm))[:, None]
        for b, w in hm: q.W[o:o + n, S[b]] += w
        o += n
    q.W = relax(q.V, q.F, q.W, 3, q.V[:, 1] > y1 - .07); q.N = weld_normals(q.V, q.F); return q


def graph(V, F):
    """รวมจุดที่ซ้อนกันตามตะเข็บ -> (หมายเลขจุดรวม, จำนวน, คู่ที่ติดกัน)"""
    g = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = g[np.concatenate([e, e[:, ::-1]])]; return g, g.max() + 1, np.unique(e[e[:, 0] != e[:, 1]], axis=0)


def knead(sk, V, F, low, hem, n=60, gap=.009, up=.07, dn=1.2, wd=.12):
    """รีดผ้าช่วงเป้าและหว่างขาให้เรียบ ไม่พับทับกันเอง ไม่จมผิว (รอยพับที่ซ่อนตอนยืนจะแตกเป็นแฉกตอนเตะสูง)"""
    from scipy.sparse import coo_matrix; from scipy.spatial import cKDTree
    g, m, e = graph(V, F); P = np.zeros((m, 3)); np.add.at(P, g, V); P /= np.bincount(g, minlength=m)[:, None]; h = g[np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])]; u, c = np.unique(np.sort(h, 1), axis=0, return_counts=True); u = u[c == 1]; hem_ = np.zeros(m, bool); hem_[u] = True; e = np.concatenate([e[~hem_[e[:, 0]]], u, u[:, ::-1]]); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)).tocsr(); D = np.asarray(A.sum(1)); ss = lambda x: (lambda t: t * t * (3 - 2 * t))(np.clip(x, 0, 1)); y = P[:, 1].copy()
    w = ss((low + up - y) / .03) * ss((y - (low - dn * (low - hem))) / .03) * ss((wd - np.abs(P[:, 0])) / .03); f = w > .01; mid = np.abs(P[:, 0]) < 1e-5; sg = np.sign(P[:, 0]); leg = f & (y < low - .003); w = w[f, None] * .5; N0 = M.normals(sk.P, M.tris(np.asarray(sk.F)), len(sk.P)); ok = (np.abs(sk.P[:, 0]) < .26) & (sk.P[:, 1] < low + .3) & (sk.P[:, 1] > hem - .15); P0, N0 = sk.P[ok], N0[ok]; t = cKDTree(P0)
    for _ in range(n):
        q = P[f] + w * (A @ P / D - P)[f]; d, j = t.query(q, k=4); u = 1 / np.maximum(d, 1e-4) ** 2; u /= u.sum(1, keepdims=True); s = (((q[:, None] - P0[j]) * N0[j]).sum(-1) * u).sum(1); c = (N0[j] * u[..., None]).sum(1); c /= np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-6); P[f] = q + np.maximum(gap - s, 0)[:, None] * c * .8
        P[:, 0] = np.where(mid, 0, np.where(leg, sg * np.maximum(sg * P[:, 0], .006), P[:, 0]))
    return P[g]


def web(V, F, W, free):
    """ช่วงที่ปล่อย: แผ่น้ำหนักกระดูกให้โค้งเรียบระหว่างขอบทุกด้าน ผ้าเป้าจึงตึงเป็นแผ่นเดียวตอนกางขา"""
    from scipy.sparse import coo_matrix; from scipy.sparse.linalg import spsolve
    g, m, e = graph(V, F); P, X = np.zeros((m, 3)), np.zeros((m, W.shape[1])); c = np.bincount(g, minlength=m)[:, None]; np.add.at(P, g, V); np.add.at(X, g, W); P /= c; X /= c; f = np.zeros(m, bool); f[g[free]] = True; A = coo_matrix((1 / np.maximum(np.linalg.norm(P[e[:, 0]] - P[e[:, 1]], axis=1), .003), (e[:, 0], e[:, 1])), (m, m)).tocsr(); D = np.asarray(A.sum(1)).ravel(); k = np.arange(m); L = coo_matrix((D, (k, k)), (m, m)).tocsr() - A; L = L @ coo_matrix((1 / D, (k, k)), (m, m)).tocsr() @ L
    i, k = np.where(f)[0], np.where(~f)[0]; X[i] = np.maximum(spsolve(L[i][:, i].tocsc(), -(L[i][:, k] @ X[k])), 0); X /= X.sum(1, keepdims=True); return X[g]


def relax(V, F, W, n=16, keep=None, k=.6):
    """เกลี่ยน้ำหนักกระดูกให้ต่อเนื่องทั้งผืนรวมตะเข็บที่จุดซ้อนกัน ผ้าจึงยืดเรียบ ไม่ฉีกเป็นแฉกตอนกางขา; keep = จุดที่คงค่าเดิม"""
    from scipy.sparse import coo_matrix
    g = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); m = g.max() + 1; c = np.bincount(g, minlength=m)[:, None]; X = np.zeros((m, W.shape[1])); np.add.at(X, g, W); X /= c; X0 = X.copy(); fix = np.zeros(m, bool)
    if keep is not None: fix[g[keep]] = True
    e = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); e = g[np.concatenate([e, e[:, ::-1]])]; e = np.unique(e[e[:, 0] != e[:, 1]], axis=0); A = coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (m, m)).tocsr(); D = np.maximum(np.asarray(A.sum(1)), 1)
    for _ in range(n): X = X * (1 - k) + k * (A @ X) / D; X[fix] = X0[fix]
    return X[g]


def weld_normals(V, F):
    k = np.unique(np.round(V / 2e-5).astype(np.int64), axis=0, return_inverse=True)[1].ravel(); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros((k.max() + 1, 3))
    for j in range(3): np.add.at(N, k[F[:, j]], c)
    return unit(N)[k]


def rim(V, F, n=5):
    """จุดเรียงตามขอบเปิดของชิ้น"""
    g, m, _ = graph(V, F); P = np.zeros((m, 3)); P[g] = V; e = np.sort(g[np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]])], 1); u, c = np.unique(e, axis=0, return_counts=True); u = u[c == 1]; return np.concatenate([P[u[:, 0]] * (1 - k) + P[u[:, 1]] * k for k in np.linspace(0, 1, n)])


def close(F, ok, n=2):
    """เติมหน้าผิวที่ตกหล่นเดี่ยว ๆ (ถูกล้อมตั้งแต่ 3 ด้าน) และตัดหน้าที่ยื่นโดด ๆ ออก"""
    k = F.shape[1]; e = np.sort(np.stack([F, np.roll(F, -1, 1)], 2).reshape(-1, 2), 1); inv = np.unique(e, axis=0, return_inverse=True)[1].ravel().reshape(-1, k)
    for _ in range(n): c = np.bincount(inv[ok].ravel(), minlength=inv.max() + 1); near = (c[inv] - ok[:, None]) > 0; ok = np.where(ok, near.sum(1) > 1, near.sum(1) >= 3)
    return ok


def even(sk, V, T, off, n):
    """เกลี่ยขอบเปิดของเปลือกให้โค้งเรียบ (เดิมหยักตามรูปหน้าผิว) แล้วแนบผิวเท่าระยะเดิม -> (จุดใหม่, จุดที่ขยับ)"""
    g, m, e = graph(V, T); h = {}; P = V.copy(); near = np.zeros(len(V), bool)
    for t in T:
        for k in range(3): q = (min(t[k], t[(k + 1) % 3]), max(t[k], t[(k + 1) % 3])); h[q] = h.get(q, 0) + 1
    E = np.array([q for q, c in h.items() if c == 1]); E = np.concatenate([E, E[:, ::-1]]); A = np.array([*h]); A = np.concatenate([A, A[:, ::-1]]); rim = np.unique(E); near[rim] = True; ring = np.setdiff1d(np.unique(A[near[A[:, 0]], 1]), rim); mean = lambda X, L: np.stack([np.bincount(L[:, 0], X[L[:, 1], k], len(X)) for k in range(3)], 1) / np.maximum(np.bincount(L[:, 0], minlength=len(X)), 1)[:, None]
    N = M.normals(sk.P, M.tris(np.asarray(sk.F))); off = np.broadcast_to(np.asarray(off, float), (len(V),)); mv = np.concatenate([rim, ring])
    for _ in range(n):
        Q = P.copy(); Q[rim] = P[rim] * .5 + mean(P, E)[rim] * .5; Q[ring] = P[ring] * .6 + mean(P, A)[ring] * .4
        for v in mv: c = np.array(sk.t.find_nearest(Vector(Q[v]))[0]); d, j = sk.k.query(c, k=4); w = 1 / np.maximum(d, 1e-4); Q[v] = c + unit((N[j] * w[:, None]).sum(0)) * off[v]
        P = Q
    return P, mv


def shell(sk, FU, UV0, pick, off, layer, box, axis, slot, kind, name, rep=1., seam=(0, 0, 1), rim=0):
    """เปลือกหุ้มผิว: เลือกหน้าผิวที่จุดผ่านเงื่อนไข pick แล้วพองออกตามแนวผิว; ลายพันรอบแกน axis = (ต้น, ปลาย)"""
    F = np.asarray(sk.F); ok = pick[F].all(1); ok = close(F, ok) if rim else ok; T = M.tris(F[ok]); N = M.normals(sk.P, M.tris(F)); u, inv = np.unique(T, return_inverse=True); V = sk.P[u] + N[u] * (off[u][:, None] if not np.isscalar(off) else off); T = inv.reshape(-1, 3); WT = sk.W[u].copy()
    if rim: V, mv = even(sk, V, T, off[u] if not np.isscalar(off) else off, rim); WT[mv] = sk.weight(V[mv], 4)
    a, b = map(np.asarray, axis); d = unit(b - a); L = np.linalg.norm(b - a); t = (V - a) @ d / L; e = unit(np.asarray(seam, float) - d * (np.asarray(seam) @ d)); f = np.cross(d, e); rel = V - a; ang = np.arctan2(rel @ f, rel @ e) / (2 * np.pi) + .5
    # แยกจุดตรงรอยต่อของมุม
    A = ang[T]; wrap = (A.max(1) - A.min(1)) > .5; V2, T2, an2, t2, src = [V], T.copy(), [ang], [t], [np.arange(len(V))]; n = len(V); extra = {}
    for i in np.nonzero(wrap)[0]:
        for j in range(3):
            if ang[T[i, j]] < .5:
                k = T[i, j]
                if k not in extra: extra[k] = n; n += 1; V2.append(V[k:k + 1]); an2.append(ang[k:k + 1] + 1); t2.append(t[k:k + 1]); src.append([k])
                T2[i, j] = extra[k]
    V, ang, t, src = map(np.concatenate, (V2, an2, t2, src)); x0, y0, x1, y1 = box; UV = np.stack([x0 + (x1 - x0) * np.clip(ang * .96, 0, 1), y0 + (y1 - y0) * np.clip(t, 0, 1)], 1); p = Part(V, T2, UV, WT[src], layer, slot=slot, kind=kind, name=name, N=weld_normals(V, T2)); return p


def ring(sk, bone_w, c, x, z, off, thick, layer, box, slot, kind, seg=48, tube=8, tilt=None, name='ring', wide=1., far=.3):
    """เชือกหรือผ้าคาดรอบแกน (มงคล ประเจียด): c = จุดกลาง x,z = แกนระนาบ"""
    a = np.linspace(0, 2 * np.pi, seg, endpoint=False); y = np.cross(z, x); P = []
    for t in a:
        d = np.sin(t) * x + np.cos(t) * z; o = c + (0 if tilt is None else tilt(t)) * y; q, _ = sk.ray(o, d, far); P.append(q + d * off)
    P = np.array(P); r = np.linalg.norm(P - c, axis=1); r2 = np.convolve(np.concatenate([r[-3:], r, r[:3]]), [.1, .2, .4, .2, .1], 'same')[3:-3]; P = c + (P - c) * (np.maximum(r2, r) / r)[:, None]; V, F, UV = M.tube(P, thick, tube, up=y, closed=True, uv=box, flat=wide); W = np.zeros((len(V), R.NS))
    for n, w in bone_w.items(): W[:, S[n]] = w
    p = Part(V, F, UV, W, layer, slot=slot, kind=kind, name=name); p.N = weld_normals(p.V, p.F); return p, P


def tail(path, thick, chain, layer, box, slot, kind, name='tail', seg=6, flat=1.):
    """ปลายเชือก/ผ้าที่ห้อย: chain = [(กระดูก, ระยะ 0-1)]"""
    V, F, UV = M.tube(path, thick, seg, up=(1, 0, 0), uv=box, flat=flat); n = len(path); t = np.repeat(np.linspace(0, 1, n), seg + 1); W = np.zeros((len(V), R.NS)); k = np.array([c[1] for c in chain])
    for i, (b, _) in enumerate(chain):
        e = np.zeros(len(chain)); e[i] = 1; W[:, S[b]] += np.interp(t, k, e)
    p = Part(V, F, UV, W, layer, slot=slot, kind=kind, name=name); p.N = weld_normals(p.V, p.F); return p


def ball(c, r, W, layer, uvc, slot, kind, sq=(1, 1, 1), axes=None, nu=8, nv=6, name='ball'):
    a = np.linspace(0, 2 * np.pi, nu + 1); b = np.linspace(0, np.pi, nv + 1); D = np.stack([np.outer(np.sin(b), np.cos(a)), np.outer(np.cos(b), np.ones(nu + 1)), np.outer(np.sin(b), np.sin(a))], -1) * np.asarray(sq); D = D if axes is None else D @ np.asarray(axes).T; V, F, _ = M.grid(c + D * r); UV = np.tile(uvc, (len(V), 1)); p = Part(V, F, UV, np.tile(W, (len(V), 1)), layer, slot=slot, kind=kind, name=name); p.N = weld_normals(p.V, p.F)
    if ((p.V - c) * p.N).sum() < 0: p.F = p.F[:, ::-1]; p.N = -p.N
    return p


# ---------------------------------------------------------------- ของแต่งตัวคนเมือง
def dome(sk, eye, puff=.016, lift=.030, tilt=6.):
    """ทรงหัวสำหรับหมวก: จุดกลาง แกนเอียง รัศมีรอบหัวที่ขอบหมวก และความสูงกระหม่อม"""
    c = np.array([0, eye[1] + lift, eye[2] - .078]); t = np.radians(tilt); z = np.array([0, -np.sin(t), np.cos(t)]); y = np.array([0, np.cos(t), np.sin(t)]); x = np.array([1., 0, 0]); a, r = around(sk, c, x, z, 49, 0, 2 * np.pi, .3); r = np.maximum(r, hull(np.r_[r[:-1], r[0]], a)) + puff; r = (r + r[::-1]) / 2; top = np.linalg.norm(sk.ray(c, y, .3)[0] - c) + puff; return c, x, y, z, a, r, top


def rows(P, W, layer, uvc, slot, kind, name):
    V, F, _ = M.grid(np.array(P)); p = Part(V, F, np.tile(uvc, (len(V), 1)), np.tile(W, (len(V), 1)), layer, slot=slot, kind=kind, name=name); p.N = weld_normals(p.V, p.F); c = p.V.mean(0)
    if ((p.V - c) * p.N).sum() < 0: p.F = p.F[:, ::-1]; p.N = -p.N
    return p


def cap(sk, eye, layer, uvc, slot=6, kind=5, puff=.018, police=False, back=False):
    """หมวกแก๊ป หรือหมวกตำรวจทรงหม้อตาล (ไม่มีตราจริง)"""
    c, x, y, z, a, r, top = dome(sk, eye, puff); W = np.eye(R.NS)[S['head']]; d = np.sin(a)[:, None] * x + np.cos(a)[:, None] * z; P = []; out = []
    if police:
        P = [c + d * r[:, None] + y * h for h in (0., .012, .034)]; f = .5 + .5 * np.cos(a)
        for k, e, h in ((1.06, .010, .046), (1.20, .030, .062), (1.24, .032, .070), (1.18, .026, .080), (.80, .0, .086), (.35, .0, .082), (.02, .0, .080)): P.append(c + d * (r * k + e * .2)[:, None] + y * (h + .016 * f * min(1, k))[:, None])
        out.append(rows(P[2:], W, layer, uvc, slot, 1, 'cap')); out.append(rows([p * 1. for p in P[:3]], W, layer, uvc, 7, 5, 'capband'))
    else:
        for u in np.linspace(0, 1, 10): t = u * np.pi / 2; P.append(c + d * (r * np.cos(t) ** .72)[:, None] + y * (np.sin(t) ** .95 * top))
        out.append(rows(P, W, layer, uvc, slot, 1, 'cap')); out.append(ball(c + y * (top + .001), .0065, W, layer, uvc, slot, 1, (1, .6, 1), name='capknob'))
    s = -1 if back else 1; b = np.linspace(-1.12, 1.12, 17); i0 = np.interp(b % (2 * np.pi) if not back else b + np.pi, a, r); L = .052 if police else .070; Q = []
    for u in np.linspace(0, 1, 5): e = np.sin(b)[:, None] * x * (1 if not back else 1) + np.cos(b)[:, None] * z * s; Q.append(c + e * (i0 - .002)[:, None] + z * s * (L * u * np.cos(b * 1.32) ** .8)[:, None] - y * (.004 + (.026 if police else .012) * u * np.cos(b) + .010 * u * np.sin(b) ** 2)[:, None])
    top_ = rows(Q, W, layer, uvc, 7 if police else slot, 5 if police else 1, 'visor'); bot = rows([q - y * .0025 for q in Q], W, layer, uvc, 7 if police else slot, 5 if police else 1, 'visor'); bot.F = bot.F[:, ::-1]; bot.N = -bot.N
    if (top_.N @ y).mean() < 0: top_.F = top_.F[:, ::-1]; top_.N = -top_.N; bot.F = bot.F[:, ::-1]; bot.N = -bot.N
    return out + [top_, bot], (c, x, y, z, a, r, top)


def mask(sk, eye, layer, box, slot=6):
    """ผ้าปิดปากจมูก"""
    P = sk.P; W = sk.W; hd = W[:, [S['head'], S['neck']]].sum(1) > .8; ear = eye[2] - .085; pick = hd & (P[:, 1] < eye[1] - .016 - np.clip(eye[2] + .012 - P[:, 2], 0, .1) * .25) & (P[:, 1] > eye[1] - .150) & (P[:, 2] > ear - .01); c = np.array([0, eye[1] - .08, eye[2] - .07]); off = np.full(len(P), .0045); return shell(sk, None, None, pick, off, layer, box, (c - [0, .08, 0], c + [0, .08, 0]), slot, 1, 'mask', seam=(0, 0, -1))


def belt(sk, layer, uvc, slot=5, h=.020, off=.016):
    """เข็มขัดหนังกับหัวเข็มขัด"""
    J = sk.rig.J; y0 = J[I['spine1']][1] + .004; a = np.linspace(0, 2 * np.pi, 41); x, z = np.array([1., 0, 0]), np.array([0, 0, 1.]); c = np.array([0, y0, J[I['hips']][2] + .01]); r = np.array([np.linalg.norm(sk.ray(c, np.sin(t) * x + np.cos(t) * z, .3)[0] - c) for t in a]); r = np.maximum(r, hull(np.r_[r[:-1], r[0]], a)) + off; d = np.sin(a)[:, None] * x + np.cos(a)[:, None] * z; W = np.zeros(R.NS); W[S['hips']] = .45; W[S['spine1']] = .55
    p = rows([c + d * (r - .004)[:, None] - [0, h, 0], c + d * r[:, None] - [0, h, 0], c + d * r[:, None] + [0, h, 0], c + d * (r - .004)[:, None] + [0, h, 0]], W, layer, uvc, slot, 5, 'belt'); return p, c + z * (r[0] + .003), W


def chain(sk, layer, uvc, slot=255, r=.0042, drop=.085, cloth=None):
    """สร้อยคอเส้นใหญ่ พาดโคนคอแล้วห้อยหน้าอก (วางนอกเสื้อถ้ามี)"""
    n = sk.rig.J[I['neck']]; P = []
    for t in np.linspace(0, 2 * np.pi, 48, endpoint=False):
        f = .5 + .5 * np.cos(t); o = n + np.array([.084 * np.sin(t), -.004 - drop * f ** 1.6, -.052 + .150 * f]); d = unit(np.array([.55 * np.sin(t), .75, .75 * np.cos(t)])); s = o + d * .15
        h = [x[3] for x in (b.ray_cast(Vector(s), Vector(-d), .30) for b in (sk.t, cloth) if b) if x[0] is not None]; P.append(s - d * (min(h) if h else .15) + d * r * 1.25)
    P = np.array(P)
    for _ in range(2): P = P * .5 + (np.roll(P, 1, 0) + np.roll(P, -1, 0)) * .25
    V, F, UV = M.tube(P, r, 6, up=(0, 1, 0), closed=True, uv=(0, 0, 1, 1)); W = sk.weight(V, 6); p = Part(V, F, np.tile(uvc, (len(V), 1)), W, layer, slot=slot, kind=6, name='chain'); p.N = weld_normals(p.V, p.F); return p


def scalp(sk, hair, eye):
    """แผ่นผมทึบแนบหัว ใช้แทนเส้นผมเมื่ออยู่ไกล"""
    t = BVHTree.FromPolygons([tuple(v) for v in hair.V], [tuple(map(int, f)) for f in hair.F]); N = M.normals(sk.P, M.tris(sk.F)); hd = np.nonzero((sk.W[:, S['head']] > .85) & (sk.P[:, 1] > eye[1] - .09))[0]; off = np.zeros(len(sk.P)); pick = np.zeros(len(sk.P), bool); face = (sk.P[:, 2] > eye[2] - .035) & (sk.P[:, 1] < eye[1] + .035)
    for i in hd:
        if face[i]: continue
        h = t.ray_cast(Vector(sk.P[i] + N[i] * .05), Vector(-N[i]), .055)
        if h[0] is not None: pick[i] = True; off[i] = np.clip(.05 - h[3], .003, .022)
    return shell(sk, None, None, pick, off * .8 + .001, hair.layer if np.isscalar(hair.layer) else hair.layer[0], (0, 0, 1, 1), (np.zeros(3), np.array([0, 1., 0])), 4, 1, 'scalp')
