"""ประกอบตัวละคร: ร่าง + ผิว + เสื้อผ้า + ผม + เครื่องมวย -> ชิ้นเดียว 3 ระดับความละเอียด"""
import numpy as np
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
import human as H, rig as R, mesh as M, gear as G, tex as X
from mesh import Part, unit

S, I = R.S, R.I
MORPH = {                                                                          # สีหน้า: ออกแรง เจ็บ หลับตา ยิ้ม
    'shout': {'mouth-open': .85, 'mouth-part-later': .4, 'mouth-retraction': .5, 'eyebrows-left-down': .9, 'eyebrows-right-down': .9, 'nose-left-elevation': .6, 'nose-right-elevation': .6, 'eye-left-slit': .35, 'eye-right-slit': .35},
    'pain': {'mouth-retraction': .9, 'mouth-part-later': .9, 'mouth-open': .18, 'eye-left-closure': .85, 'eye-right-closure': .85, 'eyebrows-left-inner-up': .5, 'eyebrows-right-inner-up': .5, 'eyebrows-left-down': .6, 'eyebrows-right-down': .6, 'nose-compression': .7},
    'blink': {'eye-left-closure': 1., 'eye-right-closure': 1.},
    'smile': {'mouth-corner-puller': 1., 'mouth-elevation': .35, 'eye-left-slit': .4, 'eye-right-slit': .4}}


def islands(FU, n):
    a = np.concatenate([FU[:, [0, 1]], FU[:, [1, 2]], FU[:, [2, 3]]]); return connected_components(coo_matrix((np.ones(len(a)), (a[:, 0], a[:, 1])), (n, n)), False)[1]


class Person:
    def __init__(self, name, body, seed=1, **o):
        self.name = name; self.P = P = H.body(**body); self.rig = R.Rig(P); self.W = R.skin_weights(self.rig, P); F, FU, UV = H.faces(); self.F, self.FU, self.UV = F, FU, UV; self.sk = G.Skin(P, F, self.W, self.rig); self.parts = []; self.gone = set(); self.o = o; self.tail = None; self.band = None
        self.PM = []
        for m in MORPH.values(): self.PM.append(H.body(**{**body, 'extra': {**dict(body.get('extra', {})), **{'expression/units/asian/' + k: v for k, v in m.items()}}}))
        lift = [q[13000:13380].mean(0) * 0 for q in self.PM]; self.lift = lift

    def fit(self, p):
        V = p.fit(self.P); return V, np.stack([p.fit(q) - V for q in self.PM], 1)

    def skin(self, body, head=None, mesh=None, under=True, hide=None, slot=0, cloth=False):
        """ผิวร่าง; body/head = ชั้นลาย (head=None ใช้ภาพเดียวทั้งตัว)"""
        if mesh: p = H.Proxy(mesh); V, D = self.fit(p); W = p.skin(self.W); F, FU = p.polys(); UV = p.uv; g = np.array([int(r[np.argmax(w)]) in self.gone for r, w in zip(p.refs, p.w)])
        else: V = self.P[:13380]; D = np.stack([q[:13380] - V for q in self.PM], 1); W = self.W[:13380]; F, FU, UV = self.F, self.FU, self.UV; g = np.zeros(13380, bool); g[[v for v in self.gone if v < 13380]] = True
        if hasattr(hide, 'tuck'): V, W = hide.tuck(V, W, M.tris(np.asarray(F)))
        keep = ~g[F].all(1)
        if hide is not None: keep &= ~hide(V[F], W[F])
        if cloth:
            n0 = M.normals(V, M.tris(np.asarray(F))); c = self.covered(V, n0) & (W[:, [S['head'], S['neck']]].sum(1) < .5); V = V - n0 * (c * .009)[:, None]; edge = np.zeros(len(V), bool); edge[F[~c[F].all(1)].ravel()] = True; keep &= ~(c[F].all(1) & ~edge[F].any(1))
        isl = islands(FU, len(UV)); nose = V[F].mean(1); hd = W[F][:, :, S['head']].mean(1) > .9; face = isl[FU[:, 0]]; front = np.argmax(np.where(hd, nose[:, 2], -9)); headisl = face[front]; bodyisl = np.bincount(face).argsort()[::-1]; u = UV[FU].mean(1)
        F, FU, face, u = F[keep], FU[keep], face[keep], u[keep]; T, TU = M.tris(F), M.tris(FU); k = len(F); fi = np.concatenate([np.arange(k)] * 2)[self._ok(F)]; ishead = face[fi] == headisl; inner = np.isin(face[fi], [f for f in np.unique(face) if f != headisl and u[face == f][:, 0].mean() > .7 and u[face == f][:, 1].mean() < .16]); out = []
        N = M.normals(V, M.tris(np.asarray(H.Proxy(mesh).polys()[0] if mesh else self.F)))
        for m, l, box in ((~ishead & ~inner, body, X.BODY if head is not None else None), (ishead, body if head is None else head, X.HEAD if head is not None else None)):
            q = Part.split(V, T[m], TU[m], UV, N=N, W=W, layer=X.LAYER[l], slot=slot, kind=Part.SKIN, M=D, name='body' if l == body and box != X.HEAD else 'head')
            if box: x0, y0, x1, y1 = box; q.UV = np.stack([(q.UV[:, 0] - x0) / (x1 - x0), 1 - ((1 - q.UV[:, 1]) - y0) / (y1 - y0)], 1)
            out.append(q)
        l, uv = X.swatch('mouth'); q = Part.split(V, T[inner], TU[inner], UV, N=N, W=W, layer=l, slot=255, kind=Part.HARD, M=D, name='mouth'); q.UV[:] = uv; out.append(q); self.parts += out; return out

    @staticmethod
    def _ok(F): T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]); return (T[:, 0] != T[:, 1]) & (T[:, 1] != T[:, 2]) & (T[:, 0] != T[:, 2])

    def wear(self, name, slots=(1, 2), kind=Part.CLOTH, tris=None, drop=None, grow=0., hide=True, group=None, slot2=255, name2=None, calm=0):
        """เสื้อผ้า/ผม/รองเท้าสำเร็จรูป; slots = (สีชิ้นบน, สีชิ้นล่าง); drop = ฟังก์ชันตัดชิ้นที่ไม่ใช้; calm = เกลี่ยน้ำหนักผ้ากี่รอบ (กันผ้าฉีกใต้รักแร้)"""
        p = H.Proxy(name); V, D = self.fit(p); W = p.skin(self.W); W = np.maximum(W, 0); W /= np.maximum(W.sum(1, keepdims=True), 1e-9); F, FU = p.polys(); F, FU = np.asarray(F), np.asarray(FU); l, put = X.place(name); lab = islands(F, p.n); low = np.array([W[lab == c][:, [S[n + s] for n in ('thigh', 'shin', 'thighTw', 'knee', 'hip') for s in 'LR']].sum(1).mean() for c in range(lab.max() + 1)]); bot = low[lab] > .30; keep = np.ones(len(F), bool)
        if drop: keep = ~np.array([drop(V[lab == c].mean(0), bool(low[c] > .30), c) for c in range(lab.max() + 1)])[lab[F[:, 0]]]
        if hide: self.gone |= {int(v) for v in p.gone if hide is True or hide(self.P[int(v)])}
        T = M.tris(F); N = M.normals(V, T); V = V + N * grow
        if calm: W = G.relax(V, T, W, calm); D = G.relax(V, T, D.reshape(len(D), -1), calm).reshape(D.shape) if D is not None else None
        if kind == Part.CLOTH and (bot[F[:, 0]] & keep).any() and (~bot[F[:, 0]] & keep).any(): V, keep = self.tuck(V, N, F, bot, keep)
        ok = self._ok(F[keep]); both = lambda f: np.concatenate([f[:, [0, 1, 2]], f[:, [0, 2, 3]]])[ok]; T, TU = both(F[keep]), both(FU[keep]); q = Part.split(V, T, TU, p.uv, N=N, W=W, layer=l, slot=np.where(bot, slots[1], slots[0]), kind=kind, M=D, nl=slot2, name=name2 or name); q.UV = put(q.UV)
        if tris: q = q.simplify(tris, lock_border=True)
        self.parts.append(q); return q

    def tuck(self, V, N, F, bot, keep, gap=.006, deep=.035):
        """สอดขอบกางเกงไว้ใต้ชายเสื้อ: ส่วนที่เสื้อคลุมลึกแล้วตัดทิ้ง ส่วนใกล้ชายเสื้อหุบเข้าให้ไม่ทะลุ"""
        import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
        top = ~bot[F[:, 0]] & keep; t = BVHTree.FromPolygons([tuple(v) for v in V], [tuple(map(int, f)) for f in M.tris(F[top])]); V = V.copy(); low = np.zeros(len(V), bool); down = np.array([0, deep, 0])
        def cover(v, n): h = t.ray_cast(Vector(v - n * .018), Vector(n), .065); return None if h[0] is None else h[3] - .018
        for i in np.unique(F[bot[F[:, 0]] & keep]):
            n = N[i] * [1, .2, 1]; n = n / max(np.linalg.norm(n), 1e-9); g = cover(V[i], n)
            if g is None: continue
            low[i] = cover(V[i] - down, n) is not None
            if g < gap: V[i] -= n * (gap - g)
        return V, keep & ~(bot[F[:, 0]] & low[F].all(1))

    def eyes(self, lashes=1, brow=1, tb=None):
        q = self.wear('eyes_low-poly', (255, 255), Part.EYE, hide=False)
        if brow: b = self.wear(f'eyebrows_eyebrow{brow:03d}', (4, 4), Part.HAIR, hide=False, grow=.0006)
        if lashes: self.wear(f'eyelashes_eyelashes{lashes:02d}', (255, 255), Part.HAIR, hide=False)

    def teeth(self, n=260):
        p = H.Proxy('teeth_teeth_shape04') if False else H.Proxy('teeth_teeth_base'); V, D = self.fit(p); W = p.skin(self.W); F, FU = p.polys(); l, uv = X.swatch('teeth'); q = Part.split(V, M.tris(np.asarray(F)), M.tris(np.asarray(FU)), p.uv, W=W, layer=l, slot=255, kind=Part.HARD, M=D, name='teeth'); q.UV[:] = uv; q = q.simplify(n, err=.2, lock_border=False, wu=0); self.parts.append(q)

    def boxer(self, wraps=True, shorts=True, mongkol=True, bands=True, ankles=True, length=.47, ropes=.55):
        """เครื่องมวยครบชุด"""
        sk, r = self.sk, self.rig; J = r.J; X_, Y_, Z_ = np.eye(3); gear = X.LAYER['gear']; W = sk.W
        if shorts: q = G.shorts(sk, gear, X.GEAR['shorts'], slot=1, length=length); q.nl[:] = 2; q.name = 'shorts'; self.parts.append(q)
        for s, sg in (('L', 1), ('R', -1)):
            fo, ha, kn = J[I['fore' + s]], J[I['hand' + s]], getattr(r, 'knuckle' + s)
            if wraps:                                                                # คาดเชือก: ปลายแขนถึงสันหมัด เว้นนิ้วและนิ้วโป้ง
                d = unit(kn - fo); L = np.linalg.norm(kn - fo); pick, t = self.wrapped(sk.P, W, s, ropes); off = .0060 - .0026 * np.clip((t - .93) / .1, 0, 1); q = G.shell(sk, None, None, pick, off, gear, X.GEAR['rope'], (fo + d * L * (1 - ropes - .02), kn + d * .03), 3, Part.ROPE, 'wrap' + s, seam=r.B[I['hand' + s]][:, 0] * sg); q.nl[:] = 2; self.parts.append(q)
                B = r.B[I['hand' + s]]; w = np.zeros(R.NS); w[S['hand' + s]] = .55; w[S['f1' + s]] = .45; h = B[:, 0] * sg                         # ก้นหอยเชือกบนสันหมัด
                for k in range(4):
                    kj = H.joints(self.P)[f'finger{k + 2}-1.{s}____head']; o, n = sk.ray(kj - B[:, 1] * .003, h, .1); b = G.ball(o + n * .0035 - B[:, 1] * .004, .0098, w, gear, (.25, .25), 3, Part.ROPE, (1, .62, 1), np.stack([np.cross(n, B[:, 2]), n, B[:, 2]], 1), 10, 6, 'knot'); a = np.arctan2(((b.V - o) @ B[:, 2]), ((b.V - o) @ B[:, 1])); rr = np.linalg.norm((b.V - o) - np.outer((b.V - o) @ n, n), axis=1); b.UV = np.stack([.1 + a / 6.28 * .1, .1 + (rr / .0098) * .036 + a / 6.28 * .0165], 1); b.nl[:] = 2; self.parts.append(b)
            if bands:                                                                # ประเจียดรัดต้นแขน
                A, E = J[I['arm' + s]], J[I['fore' + s]]; d = unit(E - A); c = A + (E - A) * .47; x = r.B[I['arm' + s]][:, 0]; z = r.B[I['arm' + s]][:, 2]; wb = {'arm' + s: .72, 'armTw' + s: .28}
                for k in (-.0075, .0075): q, _ = G.ring(sk, wb, c + d * k, x, z, .0035, .0078, gear, (X.GEAR['braid'][0], X.GEAR['braid'][1], X.GEAR['braid'][2], X.GEAR['braid'][1] + .45), 6, Part.ROPE, 44, 6, name='band', far=.085); q.nl[:] = 8; self.parts.append(q)
                o, n = sk.ray(c, x * sg * .92 + z * .1, .085); o = o + n * .012; self.band = {**(self.band or {}), s: o}; P0 = [o + d * q * .115 + n * (.004 + .006 * np.sin(q * 2.2)) + z * (.012 * q) for q in np.linspace(0, 1, 7)]; P1 = [o + d * q * .095 + n * (.004 + .008 * np.sin(q * 2.)) - z * (.016 * q) for q in np.linspace(0, 1, 7)]; bx = (X.GEAR['cloth'][0], X.GEAR['cloth'][1], X.GEAR['cloth'][2], X.GEAR['cloth'][3])
                for P in (P0, P1): q = G.tail(P, np.linspace(.0075, .0095, 7), [('arm' + s, 0.), ('band' + s, .18), ('band' + s, 1.)], gear, bx, 6, Part.ROPE, 'bandtail', 6, .35); q.nl[:] = 8; self.parts.append(q)
                q = G.ball(o, .0125, np.eye(R.NS)[S['arm' + s]], gear, (.80, .1), 6, Part.ROPE, name='bandknot'); q.nl[:] = 8; self.parts.append(q)
            if ankles:
                self.parts.append(self.ankle(s))
        if mongkol:
            h = J[I['head']]; top = self.P[:13380, 1].max(); eye = H.joints(self.P)['eye.L____head']; c = np.array([0, eye[1] + .062, eye[2] - .078]); tilt = lambda t: .012 * np.cos(t) - .004; bx = X.GEAR['braid']; q, P = G.ring(sk, {'head': 1.}, c, X_, Z_, .0045 + self.o.get('puff', 0), .0095, gear, bx, 6, Part.ROPE, 60, 8, tilt, 'mongkol'); q.nl[:] = 8; self.parts.append(q)
            b = P[30] + np.array([0, -.002, -.012]); self.tail = [b, b + np.array([0, -.075, -.028]), b + np.array([0, -.165, -.040])]; q = G.ball(b, .016, np.eye(R.NS)[S['head']], gear, (.6, .2), 6, Part.ROPE, name='mknot'); q.nl[:] = 8; self.parts.append(q)
            for dx, L in ((-.018, 1.), (.004, 1.12), (.022, .92)):
                P = [b + np.array([dx * (q ** .7), -.255 * L * q, -.052 * np.sin(q * 1.9)]) for q in np.linspace(0, 1, 11)]; q = G.tail(P, np.r_[np.linspace(.0062, .0058, 9), .009, .0085], [('head', 0.), ('tail1', .10), ('tail2', .45), ('tail3', .95)], gear, bx, 6, Part.ROPE, 'mtail', 6); q.nl[:] = 8; self.parts.append(q)

    def paint_under(self):
        """ซับในสีเดียวกับกางเกงมวย: พองผิวช่วงสะโพกเล็กน้อยแล้วใช้สีผ้า ตอนยกขาสูงถ้าผ้านอกตึงแนบตัวจะไม่เห็นรอยต่อ"""
        r = self.rig; J = r.J; sk = self.sk; y1 = J[I['hips']][1] + .06; pick = np.zeros(len(sk.P), bool); legs = sk.W[:, [S[n + s] for n in ('thigh', 'thighTw', 'hip') for s in 'LR']].sum(1) + sk.W[:, 0] + sk.W[:, 1]
        for s in 'LR': A, K = J[I['thigh' + s]], J[I['shin' + s]]; t = (sk.P - A) @ unit(K - A) / np.linalg.norm(K - A); pick |= (legs > .5) & (t < .34) & (sk.P[:, 1] < y1) & (sk.P[:, 0] * (1 if s == 'L' else -1) > -1e-3)
        q = G.shell(sk, None, None, pick, .0022, X.LAYER['gear'], X.GEAR['cloth'], (J[0], J[0] + np.array([0, .2, 0])), 9, Part.SATIN, 'under'); q.slot[:] = 1; self.parts.append(q)

    # ------------------------------------------------------------ ของแต่งตัวคนเมือง
    @property
    def eye(self): return H.joints(self.P)['eye.L____head']

    def cap(self, police=False, back=False, slot=6, puff=.018):
        l, uv = X.swatch('white'); ps, (c, x, y, z, a, r, top) = G.cap(self.sk, self.eye, l, uv, slot, puff=puff, police=police, back=back)
        for q in self.parts:                                                          # ตัดผมส่วนที่อยู่ในหมวก
            if not q.name.startswith('hair'): continue
            m = q.V[q.F].mean(1) - c; hgt = m @ y; ang = np.arctan2(m @ x, m @ z) % (2 * np.pi); rad = np.hypot(m @ x, m @ z); q.F = q.F[~((hgt > -.004) | ((hgt > -.02) & (m @ z > .05)))]
        self.parts += ps

    def mask(self, slot=6): q = G.mask(self.sk, self.eye, X.LAYER['gear'], X.GEAR['cloth'], slot); self.parts.append(q)

    def belt(self, buckle='steel', slot=5, off=.016):
        l, uv = X.swatch('white'); q, c, W = G.belt(self.sk, l, uv, slot, off=off); self.parts.append(q); l, uv = X.swatch(buckle); self.parts.append(G.ball(c, .021, W, l, uv, 255, Part.METAL, (1, .8, .28), name='buckle'))

    def chain(self, metal='gold', r=.0042, drop=.085):
        from mathutils.bvhtree import BVHTree; q = [p for p in self.parts if p.kind[0] == Part.CLOTH]; m = M.merge(q) if q else None; t = BVHTree.FromPolygons([tuple(v) for v in m.V], [tuple(map(int, f)) for f in m.F]) if q else None; l, uv = X.swatch(metal); self.parts.append(G.chain(self.sk, l, uv, 255, r, drop, t))

    def far_hair(self):
        h = [q for q in self.parts if q.name.startswith('hair') and len(q.F)]
        if h: q = G.scalp(self.sk, h[0], self.eye); l, uv = X.swatch('gray'); q.layer[:] = l; q.UV[:] = uv; self.parts.append(q)

    def wrapped(self, V, W, s, ropes=.55, m=0.):
        J = self.rig.J; fo = J[I['fore' + s]]; kn = getattr(self.rig, 'knuckle' + s); d = unit(kn - fo); L = np.linalg.norm(kn - fo); t = (V - fo) @ d / L; g = lambda *n: W[..., [S[k + s] for k in n]].sum(-1); return (g('fore', 'foreTw', 'hand', 'f1', 'f2', 'f3', 't1', 't2') > .75) & (t > 1 - ropes + m) & (g('f1', 'f2', 'f3') < .62 - m * 10) & (g('t1', 't2') < .55 - m * 10), t

    def ankle(self, s):
        """แองเกิลรัดข้อเท้า เว้นส้น"""
        J = self.rig.J; K, A = J[I['shin' + s]], J[I['foot' + s]]; q = G.shell(self.sk, None, None, self.ankled(self.sk.P, self.sk.W, s), .0030, X.LAYER['gear'], X.GEAR['knit'], (A - unit(K - A) * .08, A + unit(K - A) * .09), 8, Part.ROPE, 'ankle' + s, seam=(0, 0, -1), rim=14); q.nl[:] = 2; return q

    def ankled(self, V, W, s, m=0.):
        r = self.rig; K, A = r.J[I['shin' + s]], r.J[I['foot' + s]]; t = (V - A) @ unit(K - A); tz = (V - A) @ r.B[I['foot' + s]][:, 2]; low = W[..., [S[n + s] for n in ('shin', 'foot', 'toe')]].sum(-1) > .9; return low & (t < .085 - m) & (tz < .075 - m) & ~((tz < -.018) & (t < -.022))

    def cuff(self, s):
        """แองเกิลข้าง s -> ฟังก์ชัน V: (ลึกเข้าใต้ผ้าจากขอบ ลบ = พ้นขอบ, สูงเหนือผ้า, แนวตั้งฉากผ้า, น้ำหนักข้อต่อของผ้าตรงนั้น)"""
        from mathutils.bvhtree import BVHTree; from mathutils import Vector; from scipy.spatial import cKDTree
        q = self.ankle(s); t = BVHTree.FromPolygons([tuple(v) for v in q.V], [tuple(map(int, f)) for f in q.F]); e = cKDTree(G.rim(q.V, q.F, 40)); A = self.rig.J[I['foot' + s]]
        def f(V):
            d = np.full(len(V), -1.); h = np.full(len(V), -1.); N = np.zeros((len(V), 3)); W = np.zeros((len(V), q.W.shape[1]))
            for i in np.nonzero(np.linalg.norm(V - A, axis=1) < .18)[0]:
                c, n, j, r = t.find_nearest(Vector(V[i]), .03)
                if c is None: continue
                c = np.array(c); k = e.query(c)[0]; d[i] = k if k > 5e-4 else -max(0, r - .003); N[i] = n; h[i] = (V[i] - c) @ N[i]; a = 1 / np.maximum(np.linalg.norm(q.V[q.F[j]] - c, axis=1), 1e-5); W[i] = a / a.sum() @ q.W[q.F[j]]
            return d, h, N, W
        return f

    def covered(self, V, N, far=.05):
        """จุดผิวที่อยู่ใต้เสื้อผ้า (ยิงรังสีออกไปเจอผ้า หรือโผล่พ้นผ้าเล็กน้อย)"""
        import bpy; from mathutils.bvhtree import BVHTree; from mathutils import Vector
        q = [p for p in self.parts if p.kind[0] in (Part.CLOTH, Part.HARD) and not p.name.startswith(('hair', 'eye'))]; m = M.merge(q); t = BVHTree.FromPolygons([tuple(v) for v in m.V], [tuple(map(int, f)) for f in m.F]); out = np.zeros(len(V), bool)
        for i, (v, n) in enumerate(zip(V, N)): out[i] = t.ray_cast(Vector(v - n * .003), Vector(n), far)[0] is not None or t.ray_cast(Vector(v), Vector(-n), .012)[0] is not None
        return out

    def under_gear(self, wraps=True, ankles=True, shorts=True):
        """ซ่อนผิวที่อยู่ใต้กางเกงมวย เชือก และแองเกิล กันผิวทะลุ"""
        J = self.rig.J; y0 = J[I['thighL']][1] - .045; y1 = J[I['spine1']][1] + .012; bones = [S[n] for n in ('hips', 'spine1', 'hipL', 'hipR', 'thighTwL', 'thighTwR', 'thighL', 'thighR')]
        cuff = {s: self.cuff(s) for s in 'LR'} if ankles else {}
        def f(V, W):
            h = np.zeros(len(V), bool)
            if shorts:
                m = (V[:, :, 1].max(1) < y1) & (W[:, :, bones].sum(2).min(1) > .6); h |= (V[:, :, 1].min(1) > y0) & m
                for s, sg in (('L', 1), ('R', -1)): A = J[I['thigh' + s]]; d = J[I['shin' + s]] - A; h |= (((V - A) @ d / (d @ d) < .255) & (V[:, :, 0] * sg > -.006)).all(1) & m      # ซับในคลุมถึง .34 จึงซ่อนผิวได้ถึง .255
            for s in 'LR':
                if wraps: h |= self.wrapped(V, W, s, m=.02)[0].all(1)
                if ankles: h |= (cuff[s](V.reshape(-1, 3))[0].reshape(V.shape[:2]) > .014).all(1)
            return h
        def tuck(V, W, T):
            """ผิวรอบแองเกิลขยับตามผ้าทุกท่า และอยู่ใต้ผ้าเสมอทั้งหน้า (ขอบลึก 2.5 มม. กลางลึก 6 มม.)"""
            K = np.array([(i / 4, j / 4, 1 - i / 4 - j / 4) for i in range(5) for j in range(5 - i)]); V = V.copy()
            for c in cuff.values():
                for _ in range(3): d, h, N, Q = c(V); b = np.clip((d + .010) / .007, 0, 1)[:, None]; W = W * (1 - b) + Q * b; V = V - N * (np.maximum(0, h + .0025 + .0035 * np.clip(d / .005, 0, 1)) * np.clip(1 + d / .006, 0, 1))[:, None]
                t = T[(d[T] > -.010).any(1)]; m = np.clip(1 + d / .012, .1, 1)
                for _ in range(4):      # หน้าผิวใหญ่กว่าส่วนเว้าของผ้า: กดทั้งหน้าลงจนพ้นผ้า
                    X = np.tensordot(K, V[t].transpose(1, 0, 2), 1); e, h, N, _ = (a.reshape(*X.shape[:2], *a.shape[1:]) for a in c(X.reshape(-1, 3))); g = np.where(e > 0, np.maximum(h + .0018, 0), 0); r = np.arange(len(t)); k = g.argmax(0); g, N, w = g[k, r], N[k, r], K[k]; w = w * m[t] / np.maximum((w * w * m[t]).sum(1), 1e-3)[:, None]; mv = np.zeros((len(V), 3)); big = np.zeros(len(V))
                    for q in range(3): u = g * w[:, q]; o = np.argsort(u); o = o[u[o] > big[t[o, q]]]; big[t[o, q]] = u[o]; mv[t[o, q]] = N[o] * np.minimum(u[o], .012)[:, None]
                    V = V - mv
            return V, W
        f.tuck = tuck
        return f

    # ------------------------------------------------------------ รวมชิ้นและทำระดับความละเอียด
    def build(self, budget=(None, 7000, 1500), ao=True, keep1=()):
        """budget = จำนวนสามเหลี่ยมรวมโดยประมาณของแต่ละระดับ (None = เต็ม)"""
        self.far_hair(); p = M.merge(self.parts); names = np.concatenate([np.full(len(q.F), i) for i, q in enumerate(self.parts)]); 
        if ao:
            step = p; u, inv = np.unique(np.round(p.V / .0012).astype(int), axis=0, return_index=False, return_inverse=True); first = np.full(len(u), -1); inv = inv.ravel(); first[inv[::-1]] = np.arange(len(p.V))[::-1]; big = np.isin(p.kind, [Part.SKIN, Part.CLOTH, Part.SATIN, Part.HARD, Part.ROPE]); occ = p.F[~np.isin(p.kind[p.F[:, 0]], [Part.HAIR, Part.EYE])]; a = M.ao(p.V[first], p.N[first], p.V, occ, 40, .30); p.ao = np.clip(.12 + .95 * a[inv] ** .85, 0, 1); p.ao[p.kind == Part.EYE] = 1; sk = p.kind == Part.SKIN; p.ao[sk] = np.maximum(p.ao[sk], .60); hr = p.kind == Part.HAIR; p.ao[hr] = np.clip(p.ao[hr] * 1.15 + .1, 0, 1)
            at = np.cumsum([0] + [len(q.V) for q in self.parts]); of = {q.name: slice(at[i], at[i + 1]) for i, q in enumerate(self.parts)}
            if 'under' in of and 'shorts' in of: from scipy.spatial import cKDTree; p.ao[of['under']] = p.ao[of['shorts']][cKDTree(p.V[of['shorts']]).query(p.V[of['under']])[1]]   # ซับในเงาเท่าผ้านอกที่ทับอยู่
        full = len(p.F); L = []; w = {'body': 1., 'head': 2.6, 'mouth': .1, 'teeth': .5, 'eyes_low-poly': 3}
        for lv, b in enumerate(budget):
            if b is None: L.append(p.F[names != [i for i, q in enumerate(self.parts) if q.name == 'scalp'][0]] if any(q.name == 'scalp' for q in self.parts) else p.F); continue
            fixed = sum(len(q.F) for q in self.parts if q.name.startswith('hair')) * .72 if lv == 0 else 0; size = np.array([0 if (q.name == 'scalp' and lv == 0) or (q.name.startswith('hair') and lv == 0) else len(q.F) * (w.get(q.name, 1. if not q.name.startswith('hair') else .5)) for q in self.parts], float); scale = max(b - fixed, b * .5) / size.sum(); out = []
            for i, q in enumerate(self.parts):
                if q.name == 'scalp':
                    if lv: f = p.F[names == i]; out.append(M.reduce_index(p, f, min(len(f), 260 if b > 2500 else 120), err=.2, wu=.05, wn=.2, lock_border=False))
                    continue
                if q.name.startswith('hair') and lv == 0: f = p.F[names == i]; out.append(M.reduce_index(p, f, int(len(f) * .72), err=.03, wu=.8, wn=.2, lock_border=False)); continue
                if q.name.startswith('hair') and b < 2500 and not q.name.startswith(('hair_pony', 'hair_braid', 'hair_long', 'hair_bob', 'hair_rehman')): continue
                if b < 4000 and (q.name.startswith(('eyelashes', 'mouth', 'teeth', 'under', 'band', 'mknot', 'knot')) ): continue
                if b < 9000 and q.name.startswith(('teeth', 'knot', 'mouth')): continue
                f = p.F[names == i]; n = int(size[i] * scale); lo = 40 if b < 4000 else 90; n = max(n, min(lo, len(f)))
                if b < 4000 and q.kind[0] == Part.CLOTH and len(f) > 900: out.append(M.far(p, f, 420)); continue
                out.append(f if len(f) <= n * 1.1 else M.reduce_index(p, f, n, err=.25 if b < 4000 else .08, wu=.35 if b < 4000 else .8, wn=.25 if b < 4000 else .45, lock_border=False if q.name.startswith(('hair', 'body', 'head')) is False else False))
            L.append(np.concatenate(out))
        use = np.unique(np.concatenate([f.ravel() for f in L])); k = np.full(len(p.V), -1); k[use] = np.arange(len(use)); L = [k[f] for f in L]
        for a in ('V', 'UV', 'W', 'N', 'layer', 'nl', 'slot', 'kind', 'ao', 'M', 'lock'):
            x = getattr(p, a, None)
            if x is not None: setattr(p, a, x[use])
        J, B = R.bind(self.rig, self.tail, self.band); return p, L, J, B
