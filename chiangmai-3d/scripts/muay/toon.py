"""นักมวยการ์ตูน แมวกับช้าง: ปั้นผิวด้วยสมการระยะผิว (SDF) แยกชิ้น แล้ววาดสีกับเส้นหมึกลงแผ่นลายเอง

ท่าต้นแบบ: ยืนกางแขน 50 องศา หน่วยเมตร แกนเดียวกับ rig.py (X = ซ้ายของตัว, Y = ขึ้น, Z = ข้างหน้า)
"""
import numpy as np
from skimage.measure import marching_cubes
from mesh import Part, unit
import rig as R
from rig import I, NB, S, NS, PARENT

rx = lambda a: np.array([[1, 0, 0], [0, np.cos(a), -np.sin(a)], [0, np.sin(a), np.cos(a)]])
ry = lambda a: np.array([[np.cos(a), 0, np.sin(a)], [0, 1, 0], [-np.sin(a), 0, np.cos(a)]])
rz = lambda a: np.array([[np.cos(a), -np.sin(a), 0], [np.sin(a), np.cos(a), 0], [0, 0, 1]])
deg = np.radians; A = np.array; norm = lambda v: np.sqrt((v * v).sum(-1)); clamp = lambda x, a=0., b=1.: np.minimum(np.maximum(x, a), b)
def step(a, b, x): t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t)


# ---------------------------------------------------------------- รูปทรงพื้นฐาน (ค่าลบ = อยู่ข้างใน)
def ell(p, c, r, M=None):
    q = p - A(c, float); q = q if M is None else q @ M; r = A(r, float); a = norm(q / r); return a * (a - 1) / np.maximum(norm(q / (r * r)), 1e-9)


def cone(p, a, b, ra, rb):
    """แท่งปลายมนสองขนาด"""
    a, b = A(a, float), A(b, float); ba = b - a; l2 = ba @ ba; rr = ra - rb; a2 = l2 - rr * rr; il = 1 / l2; pa = p - a; y = pa @ ba; z = y - l2; x2 = ((pa * l2 - y[..., None] * ba) ** 2).sum(-1); y2 = y * y * l2; z2 = z * z * l2; k = np.sign(rr) * rr * rr * x2
    return np.where(np.sign(z) * a2 * z2 > k, np.sqrt(x2 + z2) * il - rb, np.where(np.sign(y) * a2 * y2 < k, np.sqrt(x2 + y2) * il - ra, (np.sqrt(x2 * a2 * il) + y * rr) * il - ra))


def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)


def tri2(p, a, b, c, r=0.):
    """สามเหลี่ยมในระนาบ มุมมน r"""
    P = [A(a, float), A(b, float), A(c, float)]; e = [P[(i + 1) % 3] - P[i] for i in range(3)]; v = [p - q for q in P]; s = np.sign(e[0][0] * e[2][1] - e[0][1] * e[2][0]); D, Q = None, None
    for i in range(3):
        w = v[i] - e[i] * clamp((v[i] @ e[i]) / (e[i] @ e[i]))[..., None]; d = (w * w).sum(-1); q = s * (v[i][..., 0] * e[i][1] - v[i][..., 1] * e[i][0]); D = d if D is None else np.minimum(D, d); Q = q if Q is None else np.minimum(Q, q)
    return -np.sqrt(D) * np.sign(Q) - r


def grad(f, V, e=1.5e-3):
    k = A([[1, -1, -1], [-1, -1, 1], [-1, 1, -1], [1, 1, 1.]]); return unit(sum(q * f(V + q * e)[:, None] for q in k))


def skin(f, lo, hi, h=.007):
    """ผิวของสมการ f ในกล่อง lo..hi -> จุด สามเหลี่ยม ทิศผิว"""
    lo, hi = A(lo, float), A(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; ax = [lo[i] + np.arange(n[i]) * h for i in range(3)]; D = np.empty(n, np.float32)
    for i in range(0, n[0], 24): g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); D[i:i + 24] = f(g.reshape(-1, 3)).reshape(g.shape[:3])
    assert D.min() < 0 and min(D[0].min(), D[-1].min(), D[:, 0].min(), D[:, -1].min(), D[:, :, 0].min(), D[:, :, -1].min()) > 0, 'กล่องเล็กไป'
    V, F, *_ = marching_cubes(D, 0., spacing=(h, h, h)); V = V + lo
    for _ in range(2): N = grad(f, V); V = V - N * f(V)[:, None] * .9
    N = grad(f, V); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    if (np.einsum('ij,ij->i', c, N[F].mean(1)) > 0).mean() < .5: F = F[:, [0, 2, 1]]
    a = norm(np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])); return V, F[a > 1e-9].astype(np.int64), N


# ---------------------------------------------------------------- โครงกระดูก
class Bones:
    """โครงของตัวการ์ตูน: o = ระยะข้อในท่าศูนย์ (ครึ่งซ้าย), แล้วกางเป็นท่าต้นแบบ"""
    def __init__(s, stand, spine, cla, arm, ua, fa, hip, th, sh, foot, fist, top, splay=50, bend=16, toe=9):
        o = np.zeros((NB, 3)); L = np.tile(np.eye(3), (NB, 1, 1)); o[0] = (0, stand, 0); m = A([-1, 1, 1.])
        for n, v in zip(('spine1', 'spine2', 'chest', 'neck', 'head'), spine): o[I[n]] = v
        for q, g in (('L', 1), ('R', -1)):
            for n, v in (('cla', cla), ('arm', arm), ('fore', (0, -ua, 0)), ('hand', (0, -fa, 0)), ('thigh', hip), ('shin', (0, -th, 0)), ('foot', (0, -sh, 0)), ('toe', foot)): o[I[n + q]] = A(v, float) * (m if g < 0 else 1)
            L[I['arm' + q]] = rz(g * deg(splay)); L[I['fore' + q]] = rx(-deg(bend)); L[I['thigh' + q]] = rz(g * deg(1.5)); L[I['shin' + q]] = rz(-g * deg(1.5)); L[I['foot' + q]] = ry(g * deg(toe))
        J, B = np.zeros((NB, 3)), L.copy(); J[0] = o[0]
        for i in range(1, NB): p = PARENT[i]; J[i] = J[p] + B[p] @ o[i]; B[i] = B[p] @ L[i]
        s.o, s.J, s.B = o, J, B; s.leg = th + sh; s.sole = J[I['footL']][1]; s.ball = J[I['toeL']][1]; s.stand = -(hip[1]) + th + sh + s.sole; s.height = top
        s.tip = dict(head=A([0, top - J[5][1], 0]), handL=A([0, -fist, 0]), handR=A([0, -fist, 0]), toeL=A([0, -.012, .07]), toeR=A([0, -.012, .07])); 
        for q in 'LR': s.tip['t1' + q] = A([0, -.03, .02]); s.tip['t2' + q] = A([0, -.03, .02])
        s.P = None

    def j(s, n): return s.J[I[n]]
    def b(s, n): return s.B[I[n]]
    def loc(s, n, p): return (p - s.J[I[n]]) @ s.B[I[n]]


flip = lambda p: p * A([-1, 1, 1.])


# ---------------------------------------------------------------- เส้นและแถบ (ริบบิ้น เชือก หาง)
def frames(P, up=(0, 1, 0)):
    """กรอบที่ไม่บิดตามเส้น P -> ทิศเส้น t, แกนตั้ง u, แกนขวาง b"""
    P = A(P, float); t = unit(np.gradient(P, axis=0)); u = np.zeros_like(P); r = A(up, float); u[0] = unit(r - t[0] * (t[0] @ r))
    for i in range(1, len(P)): u[i] = unit(u[i - 1] - t[i] * (u[i - 1] @ t[i]))
    return t, u, np.cross(t, u)


def curve(K, n):
    """เส้นโค้งผ่านจุด K (Catmull-Rom) แบ่งระยะเท่ากัน n จุด"""
    K = A(K, float); Q = np.concatenate([2 * K[:1] - K[1:2], K, 2 * K[-1:] - K[-2:-1]]); o = []
    for i in range(1, len(Q) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]; a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    o = np.concatenate([*o, K[-1:]]); s = np.r_[0, np.cumsum(norm(np.diff(o, axis=0)))]; return np.stack([np.interp(np.linspace(0, s[-1], n), s, o[:, k]) for k in range(o.shape[1])], 1)


def sheet(G, wrap=(False, False)):
    """ตารางจุด (แถว, หลัก, 3) -> จุด สามเหลี่ยม ทิศผิว พิกัด (แถว, หลัก) 0-1; wrap = ปิดวงตามแถว/หลัก"""
    a, b = G.shape[:2]; du = np.roll(G, -1, 0) - np.roll(G, 1, 0) if wrap[0] else np.gradient(G, axis=0); dv = np.roll(G, -1, 1) - np.roll(G, 1, 1) if wrap[1] else np.gradient(G, axis=1); N = unit(np.cross(dv, du))
    if wrap[0]: G, N = np.concatenate([G, G[:1]]), np.concatenate([N, N[:1]])
    if wrap[1]: G, N = np.concatenate([G, G[:, :1]], 1), np.concatenate([N, N[:, :1]], 1)
    a, b = G.shape[:2]; q = np.arange(a * b).reshape(a, b); F = np.stack([q[:-1, :-1], q[:-1, 1:], q[1:, 1:], q[1:, :-1]], -1).reshape(-1, 4); F = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]])
    V = G.reshape(-1, 3); N = N.reshape(-1, 3); C = V - V.mean(0); c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); k = norm(c) > 1e-10; F = F[:, ::-1] if np.einsum('ij,ij->', C[F[:, 0]], c) < 0 else F; c = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = -N if np.einsum('ij,ij->', c, N[F].sum(1)) < 0 else N; U = np.stack(np.meshgrid(np.linspace(0, 1, a), np.linspace(0, 1, b), indexing='ij'), -1).reshape(-1, 2); return V, F[k], N, U


def rod(P, r, seg=10, up=(0, 1, 0), wrap=False, cap=0):
    """ท่อตามเส้น P; r = รัศมี (n,) หรือ (n,seg) ; cap = จำนวนวงของปลายมน"""
    P = A(P, float); n = len(P); r = np.broadcast_to(A(r, float).reshape(-1, 1) if np.ndim(r) < 2 else r, (n, seg)).copy(); t, u, b = frames(P, up)
    if wrap:                                                     # วงปิด: หมุนกรอบให้บรรจบ
        t = unit(np.roll(P, -1, 0) - np.roll(P, 1, 0)); ref = A(up, float); u = unit(ref - t * (t @ ref)[:, None]); b = np.cross(t, u)
    if cap:                                                      # ปลายครึ่งทรงกลม
        q = np.sin(np.linspace(np.pi / 2, 0, cap + 1)[1:]); c = np.cos(np.linspace(np.pi / 2, 0, cap + 1)[1:]); e = r[-1].mean(); P = np.concatenate([P, P[-1] + t[-1] * (c * e)[:, None]]); r = np.concatenate([r, r[-1] * np.maximum(q, 1e-3)[:, None]]); t, u, b = (np.concatenate([x, np.repeat(x[-1:], cap, 0)]) for x in (t, u, b))
    a = np.arange(seg) * 2 * np.pi / seg; G = P[:, None] + r[..., None] * (np.cos(a)[None, :, None] * u[:, None] + np.sin(a)[None, :, None] * b[:, None]); return sheet(G, (wrap, True))


def ribbon(P, w, up, th=.005, notch=0., n=5):
    """แถบผ้าตามเส้น P กว้าง w (n,) ด้านหน้าหันตาม up; notch = รอยบากปลาย"""
    P = A(P, float); m = len(P); w = np.broadcast_to(A(w, float), (m,)); t = unit(np.gradient(P, axis=0)); u = A(up, float); u = unit((u if u.ndim > 1 else np.tile(u, (m, 1))) - t * ((u if u.ndim > 1 else np.tile(u, (m, 1))) * t).sum(1, keepdims=True)); b = np.cross(t, u); x = np.linspace(-1, 1, n); s = np.linspace(0, 1, m)
    G = P[:, None] + b[:, None] * (x[None] * w[:, None] / 2)[..., None]; k = step(.72, 1, s)[:, None] * (np.abs(x)[None] - .5) * notch * 2; G = G + t[:, None] * k[..., None]
    o = th / 2 * np.sqrt(np.maximum(1 - (x * .96) ** 2, .05)); top, bot = G + u[:, None] * o[None, :, None], G - u[:, None] * o[None, :, None]; L = np.concatenate([top, bot[:, ::-1]], 1); return sheet(L, (False, True))


# ---------------------------------------------------------------- ชิ้นส่วนร่วม
class Bit:
    """ผิวหนึ่งชิ้นก่อนวาดลาย: V จุด, F สามเหลี่ยม, N ทิศผิว, W น้ำหนักกระดูก (n,NS), P = พิกัดช่วยวาด, line = ความหนาเส้นขอบ"""
    def __init__(s, name, V, F, N, W, line=1., col=(255, 255, 255), P=None, dye=None): s.name, s.V, s.F, s.N, s.W, s.col, s.P, s.dye = name, V, F, N, W, col, P, dye; s.line = np.broadcast_to(A(line, float), (len(V),)).copy()


def hold(n, *pairs):
    """น้ำหนักคงที่หรือรายจุด: hold(n, ('head', .8), ('tail1', w))"""
    W = np.zeros((n, NS))
    for k, w in pairs: W[:, S[k] if isinstance(k, str) else k] += w
    return W / W.sum(1, keepdims=True)


def chain(x, names, at, soft):
    """ไล่น้ำหนักตามระยะ x: names[i] เปลี่ยนเป็น names[i+1] ที่ at[i] ด้วยช่วงนุ่ม soft[i]"""
    W = np.zeros((len(x), NS)); r = np.ones(len(x))
    for i, n in enumerate(names):
        t = step(at[i] - soft[i], at[i] + soft[i], x) if i < len(at) else np.zeros(len(x)); W[:, S[n]] += r * (1 - t); r = r * t
    return W


def spine(b, V):
    y = V[:, 1]; k = [b.j(n)[1] for n in ('spine1', 'spine2', 'chest', 'neck')]; return chain(y, ('hips', 'spine1', 'spine2', 'chest', 'neck'), k, (.045, .045, .05, .05))


def arm_w(b, q, V):
    u = -b.b('arm' + q)[:, 1]; f = -b.b('fore' + q)[:, 1]; s = (V - b.j('arm' + q)) @ u; e = (V - b.j('fore' + q)) @ f; ua = norm(b.o[I['fore' + q]]); fa = norm(b.o[I['hand' + q]]); m = (V - b.j('fore' + q)) @ unit(u + f)   # m = ระยะจากระนาบแบ่งครึ่งข้อศอก
    up = chain(s, ('cla' + q, 'shoulder' + q, 'armTw' + q, 'arm' + q), (-.035, .025, .11), (.04, .04, .06)); lo = chain(e, ('fore' + q, 'foreTw' + q, 'hand' + q), (fa * .55, fa * .97), (.05, .03)); t = step(-.055, .055, m)[:, None]; W = up * (1 - t) + lo * t; k = (1 - np.abs(2 * t[:, 0] - 1)) * .75; W *= (1 - k)[:, None]; W[:, S['elbow' + q]] += k; return W


def leg_w(b, q, V):
    u = -b.b('thigh' + q)[:, 1]; f = -b.b('shin' + q)[:, 1]; s = (V - b.j('thigh' + q)) @ u; e = (V - b.j('shin' + q)) @ f; m = (V - b.j('shin' + q)) @ unit(u + f); sh = norm(b.o[I['foot' + q]]); t = step(-.07, .07, m)[:, None]
    up = chain(s, ('hips', 'hip' + q, 'thighTw' + q, 'thigh' + q), (-.05, .02, .12), (.04, .05, .06)); z = b.loc('foot' + q, V)[:, 2]; lo = chain(e, ('shin' + q, 'foot' + q), (sh * .93,), (.045,)); toe = step(b.o[I['toe' + q]][2] - .03, b.o[I['toe' + q]][2] + .03, z) * step(sh * .8, sh * 1.02, e); lo = lo * (1 - toe)[:, None]; lo[:, S['toe' + q]] += toe
    W = up * (1 - t) + lo * t; k = (1 - np.abs(2 * t[:, 0] - 1)) * .75; W *= (1 - k)[:, None]; W[:, S['knee' + q]] += k; return W


class Toon:
    """ส่วนที่แมวกับช้างใช้ร่วมกัน"""
    def limb_arm(s, q, p):
        b, c = s.b, s.c; a, e, w = b.j('arm' + q), b.j('fore' + q), b.j('hand' + q); r = c['arm']; return smin(cone(p, a, e, r[0], r[1]), cone(p, e, w, r[2], r[3]), .035)

    def fist_sdf(s, e):
        """หมัดในกรอบมือ (หันเป็นมือซ้ายแล้ว, หน่วยก่อนคูณขนาด): ก้อนนิ้ว, หัวแม่มือ"""
        x, y, z = e.T; d = ell(e, (.002, -.092, -.002), (.108, .112, .126)); d = smin(d, cone(e, (0, .045, 0), (0, -.055, 0), .088, .098), .03); fr = step(.02, -.07, y) * step(.075, -.02, x)
        for c in (-.062, -.006, .050): d = d + .011 * np.exp(-((z - c) / .0105) ** 2) * fr
        return d, cone(e, (-.058, -.045, .088), (-.100, -.128, .036), .046, .041)

    def fist(s, q):
        b = s.b; g = A([1 if q == 'L' else -1, 1, 1.]); k = s.c['fist']; J, M = b.j('hand' + q), b.b('hand' + q); f = lambda P: smin(*s.fist_sdf((P - J) @ M / k * g), .012) * k; r = .27 * k; V, F, N = skin(f, J + M @ A([0, -.07, 0]) - r, J + M @ A([0, -.07, 0]) + r, .0065); e = (V - J) @ M; t = step(.035, -.02, e[:, 1]); s.put('fist' + q, V, F, N, hold(len(V), ('hand' + q, t), ('foreTw' + q, 1 - t)), col=(253, 240, 222), P=e / k * g)

    def leg(s, q):
        b = s.b; r = s.c['leg']; a, k, n = b.j('thigh' + q), b.j('shin' + q), b.j('foot' + q); ft = s.c['foot']
        def f(P):
            z = b.loc('foot' + q, P); up = smin(cone(P, a - (0, .03, 0), k, r[0], r[1]), cone(P, k, n + (0, .01, 0), r[2], r[3]), .05); up = smin(up, ell(P, k + A([0, -.10, -.022]), (r[2] * .96, .12, r[2] * .98)), .05); h = b.sole
            d = smin(ell(z, (0, -h + ft[1] * .92, -.012), (ft[0] * .90, ft[1], ft[0] * .92)), ell(z, (0, -h + ft[1] * .86, ft[2]), (ft[0], ft[1] * .92, ft[3])), .06); d = smin(up, d, .055)
            for x in (-.036, .036): d = d + .006 * np.exp(-((z[:, 0] - x) / .014) ** 2) * step(ft[2] + ft[3] * .45, ft[2] + ft[3] * .8, z[:, 2])
            return smax(d, -P[:, 1], .02)
        V, F, N = skin(f, (min(a[0], n[0]) - .24, -.03, -.23), (max(a[0], n[0]) + .24, a[1] + .16, .34), .008); s.put('leg' + q, V, F, N, leg_w(b, q, V), col=s.c['fur'])

    def shorts(s):
        """กางเกงมวย: เปลือกบางชิ้นเดียว สองขาแยกกันใต้เป้า เปิดล่าง"""
        b, c = s.b, s.c; a = b.j('thighL'); top, hem, wx, wz, rx_, rz_, fl = c['shorts']; cr = c['crotch']
        def out(P):
            x, y, z = P.T; x = np.abs(x); t = clamp((top - y) / (top - hem)); cx = a[0] + .006 * t; Rx, Rz = rx_ + fl * t ** 1.5, rz_ + fl * t ** 1.5; d = (np.sqrt(((x - cx) / Rx) ** 2 + ((z - .004) / Rz) ** 2 + 1e-9) - 1) * Rx; d = smax(d, (y - (a[1] + .10)) * .55, .10); w = (np.sqrt((x / wx) ** 2 + (z / wz) ** 2 + 1e-9) - 1) * wz; w = smax(w, cr - .02 - y, .08); return smin(d, w, .06)
        def leg(P, th):
            """รูปนอก (th = 0) หรือโพรงใน: เว้นร่องกลางตัวเฉพาะใต้เป้า"""
            y = P[:, 1]; gap = -.12 + (.128 + .006 * step(cr - .04, hem, y)) * step(cr + .035, cr - .035, y) + th; return smax(out(P) + th, gap - np.abs(P[:, 0]), .045 * step(cr + .05, cr - .09, y) + 1e-3)
        f = lambda P: smax(smax(smax(leg(P, 0.), -leg(P, .013), .006), P[:, 1] - top, .010), hem + .016 * step(.0, .16, np.abs(P[:, 2])) - .010 * step(.10, .30, np.abs(P[:, 0])) - P[:, 1], .010)
        V, F, N = skin(f, (-.42, hem - .04, -.30), (.42, top + .03, .32), .0066); d = leg(V, 0.); inner = (d < -.0065).astype(float); s.shorts_out = out; s.put('shorts', V, F, N, s.shorts_w(V), col=np.where(inner[:, None] > .5, (60, 6, 12), s.c['main']), P=inner[:, None])

    def shorts_w(s, V):
        """ผ้ากางเกง: เอวตามสะโพก ปลายขาตามต้นขาและสปริงชายผ้า เป้าเฉลี่ยสองขา"""
        c = s.c; a = s.b.j('thighL'); y, z = V[:, 1], V[:, 2]; x = np.abs(V[:, 0]); left = V[:, 0] > 0; hem = c['shorts'][1]; cr = c['crotch']; L = chain(-y, ('hips', 'hipL', 'thighTwL', 'thighL'), (-(a[1] + .055), -(a[1] - .03), -(a[1] - .13)), (.05, .05, .07)); t = step(a[1] - .10, hem, y) * .55; an = np.arctan2(z, x - a[0]); wf, wo, wb = (clamp(np.cos(an - m)) ** 1.5 for m in (np.pi / 2, 0, -np.pi / 2)); k = np.maximum(wf + wo + wb, 1e-6); t = t * clamp(wf + wo + wb)
        L *= (1 - t)[:, None]; W = np.zeros_like(L); mid = .5 * (1 - step(0, .10, x)) * step(cr - .10, cr + .01, y); W[:, S['hips']] = L[:, S['hips']]
        for n, w in (('clF', wf), ('clO', wo), ('clB', wb)): L[:, S[n + 'L']] += t * w / k
        for n in ('hip', 'thighTw', 'thigh', 'clF', 'clO', 'clB'):
            v = L[:, S[n + 'L']]; near, far = v * (1 - mid), v * mid; W[:, S[n + 'L']], W[:, S[n + 'R']] = np.where(left, near, far), np.where(left, far, near)
        return W

    def loops(s, c, knot, wing, off, tilt, dk, dl, ck, cl):
        """โบว์: ปมกลางและหูโบว์สองข้าง (dk, dl = ช่องย้อมสี)"""
        w = lambda n: hold(n, ('hips', .6), ('spine1', .4)); c = A(c, float); m = c + A([0, 0, .014]); V, F, N = skin(lambda p: ell(p, m, knot), m - .07, m + .07, .0055); s.put('bow', V, F, N, w(len(V)), col=ck, line=.7, P=np.c_[(V - m)[:, :2] / A(knot[:2]), np.zeros(len(V))], dye=dk)
        for g in (1, -1):
            o = c + A([g * off[0], off[1], off[2]]); M = rz(g * tilt); V, F, N = skin(lambda p: ell(p, o, wing, M), o - .085, o + .085, .0055); q = (V - o) @ M; s.put('bow', V, F, N, w(len(V)), col=cl, line=.7, P=np.c_[q[:, 0] * g / wing[0], q[:, 1] / wing[1], np.ones(len(V))], dye=dl)

    def ring(s, y, rx_, rz_, h, th, n=72, seg=12, dy=lambda a: 0, cz=0.):
        """แถบคาดรอบตัว หน้าตัดรี สูง h หนา th"""
        a = np.arange(n) * 2 * np.pi / n; e = np.arange(seg) * 2 * np.pi / seg; P = np.stack([np.sin(a) * rx_, np.full(n, y) + dy(a), np.cos(a) * rz_ + cz], 1); nr = unit(np.stack([np.sin(a) / rx_, 0 * a, np.cos(a) / rz_], 1)); se = lambda v, k: np.sign(v) * np.abs(v) ** k
        G = P[:, None] + nr[:, None] * (se(np.cos(e), .7) * th)[None, :, None] + A([0, 1., 0]) * (se(np.sin(e), .55) * h / 2)[None, :, None]; return sheet(G, (True, True))

    def put(s, name, V, F, N, W, **k): s.bits.append(Bit(name, V, F, N, W, **k)); return s.bits[-1]
    def bit(s, name): return next(x for x in s.bits if x.name == name)

    def on_head(s, a, y, off=0.):
        """จุดบนผิวหัวที่มุม a (0 = หน้า, บวก = ซ้ายของตัว) สูง y"""
        a, y = np.broadcast_arrays(A(a, float), A(y, float)); o = np.stack([0 * a, y, 0 * a], -1).reshape(-1, 3); d = np.stack([np.sin(a), 0 * a, np.cos(a)], -1).reshape(-1, 3); lo, hi = np.zeros(len(o)), np.full(len(o), .9)
        for _ in range(26): m = (lo + hi) / 2; k = s.skull(o + d * m[:, None]) < off; lo = np.where(k, m, lo); hi = np.where(k, hi, m)
        return (o + d * lo[:, None]).reshape(*a.shape, 3)

    def on_face(s, x, y):
        """จุดบนผิวหน้าที่มองจากด้านหน้าตรงพิกัด x, y"""
        x, y = np.broadcast_arrays(A(x, float), A(y, float)); lo, hi = np.zeros(x.size), np.full(x.size, .9); o = np.stack([x, y, 0 * x], -1).reshape(-1, 3)
        for _ in range(26): m = (lo + hi) / 2; k = s.skull(o + A([0, 0, 1.]) * m[:, None]) < 0; lo = np.where(k, m, lo); hi = np.where(k, hi, m)
        return (o + A([0, 0, 1.]) * lo[:, None]).reshape(*x.shape, 3)

    def mongkol(s, y0, dy, r, knot, pitch=.115, n=168, seg=10):
        """มงคล: เชือกควั่นสองเส้นรอบหัว ปมและหางเชือกด้านซ้ายค่อนหลัง"""
        a = np.arange(n) * 2 * np.pi / n; P = s.on_head(a, y0 + dy * np.cos(a), r * .55); L = np.r_[0, np.cumsum(norm(np.diff(np.r_[P, P[:1]], axis=0)))]; m = max(1, round(L[-1] / pitch)); th = np.arange(seg) * 2 * np.pi / seg; ph = th[None] + (L[:-1, None] / L[-1]) * m * 2 * np.pi; rr = r * (.93 + .13 * np.abs(np.cos(ph))); V, F, N, U = rod(P, rr, seg, wrap=True)
        ph = np.concatenate([np.concatenate([ph, ph[:1] + m * 2 * np.pi]), np.concatenate([ph, ph[:1] + m * 2 * np.pi])[:, :1] + 2 * np.pi], 1).ravel(); s.put('mongkol', V, F, N, hold(len(V), ('head', 1)), col=np.where((np.cos(ph) > .25)[:, None], (253, 232, 214), (205, 20, 36)), P=np.c_[ph, U]); return P[int(round(knot / (2 * np.pi) * n)) % n]


class Paint:
    """คลี่ผิวและวาดลาย (ผสมเข้ากับ Cat และ Ele)"""
    PATCH = dict(eye=(.130, .110), mouth=(.130, .062)); PX = ((604, 748), (742, 748), (880, 748)), ((604, 868), (742, 868), (880, 868)); SIZE = (130, 110), (130, 62)      # ช่องสีหน้าอื่น: หลับตา เจ็บ ยิ้ม / ตะโกน เจ็บ ยิ้ม

    def base_charts(s):
        """ช่องของตัว แขน ขา หมัด กางเกง เชือก (แผ่นที่สอง)"""
        b = s.b; H = lambda V: V * A([1, 1, 1.]); lt = lambda V: np.c_[np.abs(V[:, 0]), V[:, 1:]]; top, hem = s.c['shorts'][:2]; a = b.j('thighL'); k = s.c['fist']; ua = norm(b.o[I['foreL']]) + norm(b.o[I['handL']]); J, M = b.j('handL'), b.b('handL'); fz = b.sole; D = s.D
        def sh(V): x = np.abs(V[:, 0]) - a[0]; q = np.arctan2(x, V[:, 2] - .004); q = np.where(q < -np.pi / 2, q + 2 * np.pi, q); return np.stack([q, V[:, 1]], 1)
        C = dict(torsoF=Chart(1, (8, 8, 258, 278), lambda V: V[:, :2], (-D, .66), (D, 1.24)), torsoB=Chart(1, (266, 8, 516, 278), lambda V: V[:, :2] * A([-1, 1.]), (-D, .66), (D, 1.24)),
                 arm=Chart(1, (524, 8, 744, 278), lambda V: arm_uv(b, lt(V)), (-np.pi - .2, -.12), (np.pi + .2, ua + .03), turn=2 * np.pi), leg=Chart(1, (752, 8, 1016, 278), lambda V: leg_uv(b, lt(V)) * A([1, -1.]), (-np.pi - .2, -(.60 + .02)), (np.pi + .2, .02), turn=2 * np.pi),
                 fistF=Chart(1, (8, 286, 248, 526), dome((.0, -.085, 0), (.110, .118, .128), (-.35, -.94, 0), (0, 0, 1)), (-1.32, -1.32), (1.32, 1.32), True), fistB=Chart(1, (256, 286, 416, 446), dome((.0, -.085, 0), (.110, .118, .128), (.35, .94, 0), (0, 0, 1)), (-1.32, -1.32), (1.32, 1.32), True),
                 footT=Chart(1, (424, 286, 644, 506), lambda V: dome((0, .055 - fz, .045), (.105, .075, .165), (0, .42, .90), (0, 1, 0))(b.loc('footL', lt(V))), (-1.62, -1.62), (1.62, 1.62)), sole=Chart(1, (652, 286, 812, 506), lambda V: b.loc('footL', lt(V))[:, [0, 2]] * A([-1, 1.]), (-.135, -.125), (.135, .245)),
                 shorts=Chart(1, (8, 534, 558, 804), sh, (-np.pi / 2 - .12, hem - .03), (1.5 * np.pi + .12, top + .02), turn=2 * np.pi), rope=Chart(1, (8, 812, 1016, 860), lambda K: K[:, 1:3], (0, 0), (1, 1), True), sash=Chart(1, (8, 868, 520, 916), lambda K: K[:, :2], (0, 0), (1, 1), True),
                 cloth=Chart(1, (528, 868, 728, 916), lambda K: K[:, :2], (0, 0), (1, 1), True), tusk=Chart(1, (820, 374, 980, 446), lambda K: K[:, :2], (0, 0), (1, 1), True), brush=Chart(1, (944, 868, 1016, 916), lambda K: K[:, :2], (0, 0), (1, 1), True), cord=Chart(1, (736, 868, 936, 916), lambda K: K[:, 1:3], (0, 0), (1, 1), True), bow=Chart(1, (820, 286, 980, 366), lambda K: np.stack([K[:, 0] * .47 + np.where(K[:, 2] > .5, .5, -.5), K[:, 1] * .47], 1), (-1, -.5), (1, .5), True)); return C

    def assign(s, x):
        """ช่องของสามเหลี่ยมแต่ละแผ่นในชิ้น x -> รายการ (ชื่อช่อง, สามเหลี่ยม)"""
        V, F, N = x.V, x.F, x.N; c = V[F].mean(1); n = N[F].mean(1); o = []; pick = lambda k, m: o.append((k, F[m])) if m.any() else None; k = x.name
        if k == 'head': return s.assign_head(x, c, n)
        if k == 'body':
            w = x.W[:, [i for i, q in enumerate(R.SKIN) if q[:-1] in ('shoulder', 'armTw', 'arm', 'elbow', 'fore', 'foreTw', 'hand')]].sum(1); ar = w[F].mean(1) > .5; pick('arm', ar); pick('torsoF', ~ar & (n[:, 2] >= 0)); pick('torsoB', ~ar & (n[:, 2] < 0))
        elif k[:4] == 'fist': e = x.P[F].mean(1); d = unit((e - A([0, -.085, 0])) / A([.110, .118, .128])); m = d @ unit(A([-.35, -.94, 0])) > -.12; pick('fistF', m); pick('fistB', ~m)
        elif k[:3] == 'leg': h = c[:, 1]; low = h < s.b.sole + .012; bot = low & (n[:, 1] < -.62) & (h < .05); pick('footT', low & ~bot); pick('sole', bot); pick('leg', ~low)
        elif k == 'shorts': m = x.P[F].mean(1)[:, 0] > .5; pick('shorts', ~m); pick('dark', m)
        else: pick(s.USE[k], np.ones(len(F), bool))
        return o

    USE = dict(mongkol='rope', rope='cord', sash='sash', bow='bow', bowtail='cloth', ribbon='cloth', sashtail='cloth', tassel='cloth', knot='flat', tail='fur', whisk='white', tusk='tusk', tailE='brush')

    def paint(s, k, P, N, K):
        """สีและระยะจากเส้นหมึกของช่อง k ที่ตำแหน่ง P (ทิศ N, พิกัดช่วย K)"""
        b, n = s.b, len(P); far = np.full(n, 1.); fur = np.tile(A(s.c['fur'], np.float32), (n, 1)); cream = np.tile(A(s.CREAM, np.float32), (n, 1)); mixc = lambda a, c, t: a + (A(c, np.float32) - a) * t[:, None]
        if k in ('headF', 'headB', 'earF', 'earB', 'trunk'): return s.paint_head(k, P, N)
        if k in ('torsoF', 'torsoB'): return s.paint_torso(k, P, fur)
        if k == 'arm':
            pit = s.paint_torso(k, P, fur)[1]; q = arm_uv(b, np.c_[np.abs(P[:, 0]), P[:, 1:]]); an, e = q.T; ua = norm(b.o[I['foreL']]); fa = norm(b.o[I['handL']]); w0 = ua + fa * .50 + .010 * np.sin(an + .6); m = e > w0; col = np.where(m[:, None], cream, fur); d = band_line(e - w0, .0095)
            for y, a_, p, w in ((.040, .010, 2.2, .0055), (.070, .009, .2, .0055), (.098, .007, 1.3, .0055)): d = np.minimum(d, band_line(e - w0 - y - a_ * np.sin(an + p), w * (.75 + .25 * np.cos(an - p))))
            return col, np.minimum(d, pit)
        if k in ('fistF', 'fistB'):
            x, y, z = K.T; d = far.copy(); psi = np.arctan2(x, -(y + .085)); main, th = s.fist_sdf(K); s_ = s.c['fist']; on = th > main                 # psi: + หลังมือ, - ฝ่ามือ
            for z0, bow, lo, hi in ((-.062, .016, -1.75, .95), (-.006, .012, -1.75, 1.15), (.050, .010, -1.55, 1.0)):
                c = z0 + bow * np.cos(clamp((psi + .3) * .95, -np.pi / 2, np.pi / 2)); w = .0095 * step(hi, hi - .55, psi) * step(lo, lo + .3, psi); d = np.minimum(d, np.where(on & (psi > lo) & (psi < hi), np.abs(z - c) - w / 2, 1.))
            tip = np.abs(psi + 1.62 - .10 * np.cos(z * 55)) * .105 - .0045; d = np.minimum(d, np.where(on & (np.abs(z + .010) < .098) & (y < .0), tip, 1.)); d = np.minimum(d, np.abs(main - th) * .8 - .0045)                                                       # ปลายนิ้วพับ และขอบหัวแม่มือ
            kn = np.hypot((psi + 1.35) * .10, z - .020); an = np.arctan2((psi + 1.35) * .10, z - .020); d = np.minimum(d, kn - .0125 * (1 + .38 * np.cos(3 * an + .7)))
            for y0, a_, p, w in ((.026, .006, .4, .006), (.004, .010, 1.5, .006), (-.020, .012, 2.6, .0055)): an = np.arctan2(x, z); lim = np.where((psi > 0) | (y > -.030), 1, 0); d = np.minimum(d, np.where((lim > 0) & on, band_line(y - y0 - a_ * np.sin(an + p), w), 1.))
            for o, w in ((-.040, .0055), (.010, .0055)): d = np.minimum(d, np.where((x > .035) & (y < -.012), band_line((z * .55 + (y + .085)) * .87 - o, w), 1.))
            return cream, d * s_
        if k == 'leg':
            q = leg_uv(b, np.c_[np.abs(P[:, 0]), P[:, 1:]]); an, e = q.T; th, sh = norm(b.o[I['shinL']]), norm(b.o[I['footL']]); lo, hi = s.WRAP; y0, y1 = th + sh * lo + .010 * np.sin(an + 1), th + sh * hi + .008 * np.sin(an + 2.4); m = (e > y0) & (e < y1); col = np.where(m[:, None], cream, fur); d = np.minimum(band_line(e - y0, .0105), band_line(e - y1, .0105)); h = y1 - y0
            for t, a_, p, w in s.TURN: d = np.minimum(d, np.where(m, band_line(e - y0 - h * t - a_ * np.sin(an + p), w * (.7 + .3 * np.cos(an - p))), 1.))
            return col, d
        if k in ('footT', 'sole'): return s.paint_foot(k, P, fur)
        if k == 'shorts': return s.paint_shorts(P)
        if k in ('rope', 'cord'):
            ph, u, v = K.T; c = np.cos(ph); m = c > .38; e = np.abs(np.arccos(clamp(c, -1, 1)) - np.arccos(.38)) * .030 * .62; shade = np.where(m, .97 + .05 * c, .90 + .14 * step(-1, .38, c)); return MASK(n, 1) * A([1, 0, 0]) * shade[:, None] + m[:, None] * A([0, 255, 0.]), e - .0021
        if k in ('sash', 'cloth'):
            u, v = K[:, 0], K[:, 1]; d = far.copy(); sh = np.ones(n)
            if k == 'sash':
                t = np.abs(((v + .25) % 1) * 2 - 1)                                                                  # 0 ขอบล่าง-บน
                for c0, a_, L in ((.16, .06, 9), (.30, -.05, 7), (.42, .05, 11)): sh = sh - .10 * np.exp(-((v % 1 - c0 - a_ * np.sin(u * L * 6.283)) / .05) ** 2)
                for c0, a_, m0 in ((.22, .05, 3), (.36, .04, 5)): d = np.minimum(d, np.abs(v % 1 - c0 - a_ * np.sin(u * m0 * 6.283 + 1)) * .19 - .0020 * step(.2, .8, np.sin(u * m0 * 2 * 6.283) * .5 + .5) + .0002)
            else:
                w = np.minimum(np.abs(v - .16), np.abs(v - .30)); w = np.minimum(w, np.minimum(np.abs(v - .66), np.abs(v - .82))); sh = 1 - .16 * step(.09, .0, w) * step(1, .1, u); d = np.minimum(np.abs(v - .23) * .15 - .0026 * step(.75, .05, u), np.abs(v - .73) * .15 - .0026 * step(.75, .05, u)); d = np.where(u < .78, d, 1.)
            return MASK(n) * sh[:, None], d
        if k == 'tusk': u, v = K[:, 0], K[:, 1]; return cream + (A([222, 196, 178]) - cream) * (step(.30, .02, u) * .6)[:, None], np.where(u < .5, np.abs(u - .235 - .02 * np.sin(v * 6.283)) * .30 - .0030, 1.)
        if k == 'brush': m = K[:, 0] > .70; return np.where(m[:, None], A([104, 95, 122.]), fur), np.minimum(np.abs(K[:, 0] - .70) * .42 - .0030, np.where(m, np.abs(((K[:, 1] * 5) % 1) - .5) * .035 - .0012, 1.))
        if k == 'bow':
            u, v, t = K.T; e = np.hypot(u, v); lp = t > .5; d = (.84 - e) * .030; r = np.hypot(u + 1.05, v); an = np.arctan2(v, u + 1.05)                         # ขอบ แล้วรอยย่นแผ่จากปม
            for c, l in ((.20, 1.25), (-.26, 1.05), (.55, .7)): d = np.minimum(d, np.where(lp & (r < l), np.abs(an - c) * r * .032 - .0032 * step(l, .3, r), 1.))
            for c in (-.30, .28): d = np.minimum(d, np.where(~lp, np.abs(u - c * (1 + .3 * v * v)) * .028 - .0020 * step(.9, .1, np.abs(v - .15)), 1.))
            return MASK(n) * (1 - .16 * lp * step(.55, .15, np.abs(u - .10)) * step(.5, .2, np.abs(v)))[:, None], d
        raise KeyError(k)

    def paint_shorts(s, P):
        """กางเกง: ขอบทอง ลายกนก รอยพับ"""
        from ink import Art, path
        top, hem = s.c['shorts'][:2]; a = s.b.j('thighL'); x = np.abs(P[:, 0]) - a[0]; z = P[:, 2] - .004; r = np.hypot(x, z); an = np.arctan2(x, z); an = np.where(an < -np.pi / 2, an + 2 * np.pi, an); R0 = .172; u = an * R0; y = P[:, 1]; h = y - hem - .016 * step(.0, .16, np.abs(P[:, 2])) + .010 * step(.10, .30, np.abs(P[:, 0]))
        if not hasattr(s, 'art_s'):
            q = s.art_s = Art(-.32, hem - .02, .86, top + .02, .0008); k = s.KAN
            for g, u0 in ((1, .62), (-1, 2.62)):
                for Q, w in KANOK((u0 * R0, hem + .070), k, g): q.stroke(Q, w)
            q.done(); f = s.art_f = Art(-.32, hem - .02, .86, top + .02, .0008)
            for Q, w in (([(-.105, .150), (-.060, .110), (.000, .092)], [.010, .006, .0]), ([(-.112, .170), (-.070, .175), (-.020, .160), (.020, .165)], [.009, .008, .005, .0]), ([(-.110, .195), (-.080, .235), (-.040, .255)], [.008, .006, .0]), ([(.250, .405), (.246, .350), (.262, .300)], [.007, .006, .0]), ([(.140, .420), (.128, .380), (.136, .345)], [.007, .005, .0]), ([(-.020, .425), (-.012, .385), (-.030, .350)], [.007, .005, .0]),
                         ([(.640, .165), (.590, .120), (.540, .105)], [.010, .006, .0]), ([(.645, .190), (.600, .195), (.555, .180)], [.009, .007, .0]), ([(.42, .420), (.428, .370), (.415, .330)], [.007, .005, .0])): f.stroke(path(A(Q) + A([0, hem])), w)
            f.done()
        pat = s.art_s.at(u, y)[2]; fold = s.art_f.at(u, y)[2]; tr = h < .034; t = clamp(.5 - pat / .0016) * (h > .040); sh = 1 - .22 * step(.012, -.004, fold - .010) - .10 * step(.10, .0, np.abs(an + .75)) * step(hem + .30, hem + .05, y); sh = np.where(tr, .97 - .16 * step(.022, .034, h) - .10 * step(.010, .0, h), sh); sh = sh * (1 - .06 * t * step(.0, -.006, pat + .004)); d = np.minimum(np.minimum(band_line(h - .034, .0042), fold), np.abs(y - s.WAIST) - .046); C = MASK(len(P)); C[:, 0] *= sh; C[:, 1] = tr * 255.; C[:, 2] = t * 255. * ~tr; return C, d

    def sheets(s):
        """วาดแผ่นลายสองแผ่นของตัวนี้"""
        from ink import Sheet, raster
        out = [Sheet(), Sheet()]; C = s.charts; acc = {}
        for x in s.bits:
            if x.name[-1] == 'R' and x.name[:-1] in ('fist', 'leg'): continue
            for k, F in s.assign(x):
                if k not in C: continue
                c = C[k]; K = x.P if x.P is not None else np.zeros((len(x.V), 1)); K = K if K.ndim > 1 else K[:, None]; K = np.c_[K, np.zeros((len(K), max(0, 3 - K.shape[1])))][:, :3] if x.name != 'mongkol' and x.name != 'rope' else K; q = c.px(K if c.K else x.V, F); a, m = raster(q, F, np.c_[x.V, x.N, K], 1024, 1024); x0, y0, x1, y1 = c.box; box = np.zeros_like(m); box[max(0, y0 - 3):y1 + 3, max(0, x0 - 3):x1 + 3] = True; m &= box & ~acc.get(k, np.zeros_like(m)); acc[k] = acc.get(k, np.zeros_like(m)) | m; v = a[m]
                if len(v): rgb, d = s.paint(k, v[:, :3].astype(float), unit(v[:, 3:6].astype(float)), v[:, 6:].astype(float)); out[c.sheet].put(m, rgb, d)
        for k, (x, y) in FLAT.items():
            m = np.zeros((1024, 1024), bool); m[y - 6:y + 18, x - 6:x + 14] = True; col = dict(fur=s.c['fur'], cream=s.CREAM, gold=(204, 0, 0), dark=(46, 10, 16), white=(255, 253, 248), red=(204, 0, 0), ink=(20, 12, 14), tuft=(96, 88, 112))[k]; out[1].put(m, A(col, np.float32), np.ones(1))
        s.faces(out[0]); return [o.out() for o in out]

    def faces(s, sh):
        """สีหน้าอื่นของตาและปาก ลงช่อง PX บนแผ่นแรก (วาดตาขวาข้างเดียว ใช้พลิกซ้ายได้)"""
        cx, cy = s.EYE
        for (px, py), art in zip(s.PX[0], s.mood_eyes()): s._patch(sh, px, py, s.SIZE[0], art, cx, cy, s.PATCH['eye'])
        for (px, py), art in zip(s.PX[1], s.mood_mouths()): s._patch(sh, px, py, s.SIZE[1], art, 0., s.MOUTH, s.PATCH['mouth'])

    def _patch(s, sh, px, py, size, art, cx, cy, half):
        w, h = size; j, i = np.meshgrid(np.arange(-3, w + 3), np.arange(-3, h + 3)); x = cx + ((j + .5) / w * 2 - 1) * half[0]; y = cy - ((i + .5) / h * 2 - 1) * half[1]; m = np.zeros((sh.n, sh.n), bool); m[py - 3:py + h + 3, px - 3:px + w + 3] = True; x, y = x.ravel(), y.ravel(); c, k, d = art.at(x, y); P = s.on_face(np.clip(x, -.40, .40), y); base = s.paint_head('bare', P, None)[0]; sh.put(m, base * (1 - k[:, None]) + c * k[:, None], d)

    def parts(s):
        """ชิ้นส่วนพร้อมพิกัดลายสำหรับตัวเกม; slot/nl = ช่องย้อมสี, kind 8 = วาดมือ, 9 = ผ้าย้อมสี, 10 = หน้า (เปลี่ยนสีหน้าได้)"""
        out = []
        for x in s.bits:
            K = x.P if x.P is not None else np.zeros((len(x.V), 1)); K = K if K.ndim > 1 else K[:, None]; K = K if x.name in ('mongkol', 'rope') else np.c_[K, np.zeros((len(K), max(0, 3 - K.shape[1])))][:, :3]
            for k, F in s.assign(x):
                kind, slot, nl = s.DYE.get(x.name, (8, 255, 255)); c = s.charts.get(k)
                if c is None: q = np.tile(A(FLAT[k if k != 'flat' else 'red'], float), (len(F), 3, 1)); sheet_ = 1; kind, slot, nl = (8, 255, 255) if k in ('dark', 'fur', 'white', 'cream') else (kind, slot, nl)
                else: q = c.px(K if c.K else x.V, F); sheet_ = c.sheet
                if k in ('headF', 'trunk'): kind, nl = 10, s.FACE                             # ตาช้างกินเข้าไปถึงโคนงวง
                if x.dye: kind, slot, nl = x.dye
                z = np.round(q.reshape(-1, 2) * 16).astype(np.int64); u, i, inv = np.unique(z[:, 0] * (1 << 20) + z[:, 1], return_index=True, return_inverse=True); q = q.reshape(-1, 2)[i]; L = np.arange(len(x.V)).astype(float); p = Part.split(x.V, F, inv.reshape(-1, 3), np.stack([q[:, 0] / 1024, 1 - q[:, 1] / 1024], 1), N=x.N, W=x.W, ao=x.line, layer=s.LAYER + sheet_, nl=nl, slot=slot, kind=kind, name=x.name); out.append(p)
        return out


class Build:
    """ย่อรายละเอียด รวมชิ้น และใส่กระดูกให้ครบสำหรับไฟล์ตัวละคร"""
    SHARE = dict(head=(5600, 1700, 420), body=(3000, 900, 200), shorts=(3000, 800, 200), fistL=(1150, 330, 70), fistR=(1150, 330, 70), legL=(1500, 460, 110), legR=(1500, 460, 110), mongkol=(2000, 560, 140), rope=(300, 120, 40), sash=(520, 200, 60), bow=(230, 80, 0), bowtail=(130, 60, 0), knot=(180, 60, 20), tassel=(110, 48, 0), ribbon=(150, 70, 24), sashtail=(150, 80, 40), tail=(700, 240, 70), tailE=(260, 110, 40), whisk=(70, 40, 0), tusk=(420, 150, 40))

    @property
    def rig(s): return s.b

    def bind(s):
        """ตำแหน่งและกรอบของกระดูกทุกชิ้นในท่าต้นแบบ; กระดูกสายโซ่ (หาง หู งวง ริบบิ้น) ใช้กรอบตรง"""
        b = s.b; J = np.zeros((NS, 3)); B = np.tile(np.eye(3), (NS, 1, 1)); J[:NB], B[:NB] = b.J, b.B; B[NB:NB + len(R.HELP)] = R.helpers(b.B)
        for n, m in (('shoulder', 'arm'), ('armTw', 'arm'), ('elbow', 'fore'), ('foreTw', 'fore'), ('hip', 'thigh'), ('thighTw', 'thigh'), ('knee', 'shin')):
            for q in 'LR': J[S[n + q]] = b.j(m + q)
        for n in R.FING + R.SPRING: J[S[n]] = b.j('head')
        for q in 'LR':
            for n in ('clF', 'clO', 'clB'): J[S[n + q]] = b.j('thigh' + q); B[S[n + q]] = b.b('thigh' + q)
        for c in s.chains():
            for n, p in zip(c['bones'], c['at']): J[S[n]] = p
        return J, B

    def build(s, budget=None):
        from mesh import merge, reduce_index
        P = s.parts(); names = [p.name for p in P]; group = []
        for i, n in enumerate(names):                                                    # ช่องลายของผิวเดียวกันลดพร้อมกัน รอยต่อจึงไม่แยก
            if group and names[group[-1][0]] == n and n in ('head', 'body', 'fistL', 'fistR', 'legL', 'legR', 'shorts'): group[-1].append(i)
            else: group.append([i])
        p = merge(P); at = np.cumsum([0] + [len(q.F) for q in P]); L = []; _, first, inv = np.unique(np.round(p.V / 1e-5).astype(np.int64), axis=0, return_index=True, return_inverse=True); p.V = p.V[first][inv.ravel()]; p.N = p.N[first][inv.ravel()] if False else p.N
        focus = np.zeros(len(p.V)); hd = np.isin(p.kind, (10,)); focus[hd] = .5
        for lv in range(3):
            out = []
            for g in group:
                n = s.SHARE[names[g[0]]][lv]; F = np.concatenate([p.F[at[i]:at[i + 1]] for i in g])
                if not n: continue
                if len(F) <= n * 1.08: out.append(F); continue
                G = reduce_index(p, F, n, wn=(.35, .22, .12)[lv], wu=(.9, .5, .2)[lv], err=(.03, .10, .30)[lv], lock_border=False)
                if len(G) > n * 1.6: G = reduce_index(p, F, n, wn=.1, wu=.12, err=.3, lock_border=False)
                out.append(G)
            L.append(np.concatenate(out))
        use = np.unique(np.concatenate([f.ravel() for f in L])); k = np.full(len(p.V), -1); k[use] = np.arange(len(use)); L = [k[f] for f in L]
        for a in ('V', 'UV', 'W', 'N', 'layer', 'nl', 'slot', 'kind', 'ao', 'lock'): setattr(p, a, getattr(p, a)[use])
        p.M = None; J, B = s.bind(); return p, L, J, B


class Points:
    """จุดบนผิวสำหรับปะทะ และข้อมูลที่ตัวเกมใช้ปรับท่าให้เข้ากับหัวโตขาสั้น"""
    def on_skin(s, f, o, d, far=.9):
        """จุดที่รังสีจาก o ทิศ d พ้นผิว f"""
        o, d = A(o, float), unit(A(d, float)); lo, hi = 0., far
        for _ in range(30): m = (lo + hi) / 2; lo, hi = (m, hi) if f((o + d * m)[None])[0] < 0 else (lo, m)
        return o + d * lo

    def points(s):
        b = s.b; P = {}; hc = A(s.SKULL[0]); put = lambda k, bone, p: P.__setitem__(k, [I[bone], *np.round(b.loc(bone, A(p, float)[None])[0], 4).tolist()]); sk = lambda d: s.on_skin(s.skull, hc, d); bd = lambda y, d: s.on_skin(s.trunk_f, (0, y, 0), d)
        put('face', 'head', s.on_skin(s.skull, (0, s.NOSE, 0), (0, 0, 1))); put('chin', 'head', s.on_skin(s.skull, (0, s.NOSE - .09, 0), (0, 0, 1))); put('crown', 'head', sk((0, 1, 0))); put('nape', 'head', sk((0, -.35, -1)))
        yb = {n: b.j(n)[1] for n in ('spine1', 'spine2', 'chest', 'neck')}; put('stern', 'chest', bd(yb['chest'] + .03, (0, 0, 1))); put('backU', 'chest', bd(yb['chest'] + .02, (0, 0, -1))); put('solar', 'spine2', bd(yb['spine2'] + .02, (0, 0, 1))); put('belly', 'spine1', bd(yb['spine1'], (0, 0, 1))); put('backL', 'spine2', bd(yb['spine2'], (0, 0, -1))); put('butt', 'hips', bd(b.j('hips')[1] - .02, (0, 0, -1)))
        k = s.c['fist']; r = s.c['arm']; l = s.c['leg']; ft = s.c['foot']; h = b.sole
        for q, g in (('L', 1), ('R', -1)):
            put('jaw' + q, 'head', sk((g, -.42, .55))); put('tem' + q, 'head', sk((g, .05, .45))); put('neck' + q, 'head', sk((g * .8, -.75, .1))); put('rib' + q, 'spine2', bd(yb['spine2'] + .02, (g, 0, .5))); put('flank' + q, 'spine1', bd(yb['spine1'], (g, 0, .3))); put('hip' + q, 'hips', bd(b.j('hips')[1], (g, 0, 0))); put('pec' + q, 'chest', bd(yb['chest'] + .02, (g * .45, 0, 1)))
            L = lambda n, bone, v: P.__setitem__(n + q, [I[bone + q], *(round(float(x), 4) for x in v)]); ua, fa, th, sh = (norm(b.o[I[n + q]]) for n in ('fore', 'hand', 'shin', 'foot'))
            L('sho', 'arm', (g * r[0] * .5, r[0] * .8, 0)); L('bic', 'arm', (0, -ua * .55, r[1])); L('tri', 'arm', (0, -ua * .55, -r[1])); L('elb', 'fore', (0, .018, -r[2] * .95)); L('foreO', 'fore', (g * r[3] * .7, -fa * .5, -r[3] * .7)); L('foreI', 'fore', (0, -fa * .5, r[3])); L('wri', 'hand', (0, 0, 0)); L('fist', 'hand', (0, -.185 * k, .02 * k)); L('palm', 'hand', (-g * .10 * k, -.09 * k, 0))
            L('thiO', 'thigh', (g * l[1], -th * .62, 0)); L('thiI', 'thigh', (-g * l[1], -th * .62, 0)); L('thiF', 'thigh', (0, -th * .62, l[1])); L('thiB', 'thigh', (0, -th * .62, -l[1])); L('knee', 'shin', (0, .015, l[1] * 1.0)); L('kneeB', 'shin', (0, 0, -l[1])); L('shin', 'shin', (0, -sh * .62, l[3] * .98)); L('shinU', 'shin', (0, -sh * .32, l[2])); L('calf', 'shin', (0, -sh * .40, -l[2])); L('ank', 'foot', (0, 0, 0)); L('heel', 'foot', (0, -h, -.075)); L('inst', 'foot', (0, -h + ft[1] * 1.7, ft[2] * .8)); L('sol', 'foot', (0, -h, ft[2])); tz = b.o[I['toe' + q]][2]; L('ball', 'toe', (0, -b.ball, 0)); L('toe', 'toe', (0, -b.ball + .03, ft[2] + ft[3] - tz))
        return P

    def meta(s):
        """ข้อมูลการ์ตูน: สายโซ่ หัวรี (จุดศูนย์กลาง/รัศมีในกรอบหัว) ลำตัว จุดปะทะ และโครงคนที่ท่าทั้งหมดปั้นไว้"""
        b = s.b; f = lambda v: np.round(A(v, float), 4).ravel().tolist(); hc, hr = s.SKULL; r = s.c['arm']; l = s.c['leg']
        ch = [dict(p=I[c['p']], b=[S[n] for n in c['bones']], tip=f(c['tip']), **{k: v for k, v in c.items() if k in ('k', 'd', 'g', 'r', 'lag')}) for c in s.chains()]
        V = s.bit('head').V; brim = [f(b.loc('head', V[(V @ A(d, float)).argmax()][None])) for d in ((0, 1, 0), (.5, 1, 0), (-.5, 1, 0), (1, 1, 0), (-1, 1, 0), (1, .35, 0), (-1, .35, 0), (0, 1, .8), (0, 1, -.8))]      # ขอบนอกของหัวรวมหู ให้กล้องเก็บครบ
        return dict(chains=ch, brim=brim, head=dict(c=f(b.loc('head', A(hc)[None])), r=f(hr)), fist=round(.118 * s.c['fist'], 4), limb=dict(arm=f(r), leg=f(l), foot=f(s.c['foot'])), body=dict(y=f([b.j('spine1')[1], b.j('chest')[1]]), r=f(s.BODY)), eye=round((hc[1]) / b.height, 4))


class Cat(Points, Build, Paint, Toon):
    def __init__(s):
        s.name = 'heroC'; s.bits = []; s.c = dict(arm=(.088, .080, .082, .084), fist=1.05, leg=(.132, .108, .106, .092), foot=(.098, .066, .085, .112), fur=(255, 246, 231), main=(196, 18, 34), crotch=.575, shorts=(.900, .440, .176, .148, .140, .152, .036))
        s.b = Bones(.745, [(0, .055, 0), (0, .085, 0), (0, .085, 0), (0, .13, 0), (0, .065, 0)], (.06, .085, 0), (.115, 0, -.005), .255, .205, (.13, -.05, 0), .32, .27, (0, -.065, .10), .195, 1.80); s.shape()

    RIB = ('f2R', 'f3R'); LAYER, FACE, D, CREAM, WRAP, KAN = 21, 0, .27, (253, 239, 220), (.26, .90), 1.06; WAIST = .893; TURN = ((.30, .012, .3, .0060), (.55, .010, 2.0, .0060), (.76, .012, 4.0, .0055)); EYE = (.190, 1.400); MOUTH = 1.243
    DYE = dict(shorts=(9, 1, 2), mongkol=(9, 6, 5), rope=(9, 6, 5), knot=(9, 6, 6), tassel=(9, 6, 6), ribbon=(9, 6, 6), sash=(9, 2, 2), bow=(9, 2, 2), bowtail=(9, 2, 2))

    SKULL = (0, 1.470, .005), (.435, .315, .360); NOSE = 1.330; BODY = (.176, .150); trunk_f = property(lambda s: s.torso)
    def chains(s):
        t, c = s.tie_j, A([-.045, .885, .166])
        return [dict(p='hips', bones=['f1L', 'f2L', 'f3L', 't1L', 't2L'], at=s.tail_j, tip=s.tail_e, k=70, d=7.5, g=.6, r=.05, lag=1), dict(p='head', bones=['tail1', 'tail2', 'tail3'], at=t['rope'], tip=t['ropeE'], k=60, d=6, g=1.4, r=.03), dict(p='head', bones=list(s.RIB), at=t['rib'], tip=t['ribE'], k=40, d=5, g=1.6, r=.02), dict(p='hips', bones=['f1R'], at=[c], tip=c + A([-.02, -.19, .02]), k=55, d=6, g=1.5, r=.02)]

    @property
    def charts(s):
        if not hasattr(s, '_c'):
            f = dome((0, 1.475, 0), (.46, .31, .37), (0, 0, 1), (0, 1, 0)); g = dome((0, 1.475, 0), (.46, .31, .37), (0, 0, -1), (0, 1, 0)); e = lambda V: np.stack([np.abs(V[:, 0]), V[:, 1]], 1); s._c = s.base_charts(); s._c.update(headF=Chart(0, (12, 12, 1012, 732), f, (-1.06, -1.06), (1.06, 1.06)), headB=Chart(0, (8, 744, 308, 960), g, (-1.12, -1.12), (1.12, 1.12)), earF=Chart(0, (316, 744, 452, 964), e, (.05, 1.54), (.48, 1.95)), earB=Chart(0, (460, 744, 594, 964), e, (.05, 1.54), (.48, 1.95)))
        return s._c

    def assign_head(s, x, c, n):
        o = []; ear = (s.ears(c) < s.skull(c)) & (c[:, 1] > 1.60); th = unit((c - A([0, 1.475, 0])) / A([.46, .31, .37]))[:, 2]; fr = th > -.10
        for k, m in (('headF', ~ear & fr), ('headB', ~ear & ~fr), ('earF', ear & (n[:, 2] > .02)), ('earB', ear & (n[:, 2] <= .02))): o.append((k, x.F[m]))
        return o

    def face(s):
        """หน้าแมว: ตาดุ จมูก ปากยิ้มมุม (ลอกสัดส่วนจากภาพต้นแบบ)"""
        from ink import Art, path
        if hasattr(s, '_f'): return s._f
        a = s._f = Art(-.40, 1.18, .40, 1.62); T = lambda Q, g=1: np.stack([g * (1.082e-3 * ((A(Q, float)[:, 0] - 464) / 3.2 - 146.6) - .027), 1.475 + 1.082e-3 * (-(A(Q, float)[:, 1] - 384) / 3.2 - 62.9)], 1)
        for g in (1, -1):
            out = path([(160, 178), (144, 250), (145, 330), (162, 420), (202, 492), (262, 562), (342, 607), (430, 633), (510, 641), (590, 633), (652, 605), (700, 560), (726, 505), (737, 455), (700, 400), (600, 335), (480, 262), (360, 196), (260, 165)], closed=True); a.fill(T(out, g), (24, 14, 18), ink=True)
            scl = path([(214, 208), (200, 285), (201, 355), (216, 430), (250, 500), (300, 553), (368, 594), (452, 617), (408, 560), (380, 505), (364, 440), (358, 385), (357, 330), (366, 277), (300, 244), (250, 222)], closed=True); a.fill(T(scl, g), (253, 247, 246)); a.tint(T([(190, 195), (380, 270), (380, 300), (352, 326), (290, 318), (196, 296)], g), (236, 205, 202), .85)
            a.fill(T(path([(362 + 34, 352), (362 + 64, 384), (362 + 34, 416), (352, 414), (346, 384), (352, 354)], closed=True), g), (255, 253, 252)); a.fill(T(path([(590, 392), (606, 410), (598, 440), (580, 436), (574, 410)], closed=True), g), (255, 250, 250))
            a.stroke(T(path([(118, 132), (170, 146), (240, 163), (320, 196), (430, 252), (530, 306), (640, 372), (705, 415), (772, 450)]), g), [.004, .013, .0135, .0135, .0125, .012, .011, .009, .006]); a.stroke(T(path([(768, 448), (800, 438), (824, 402), (816, 348)]), g), [.0045, .004, .003, .0015]); a.fill(T([(118, 128), (175, 130), (235, 150), (165, 182), (150, 168)], g), 0, ink=True)
            for (x, y, u, v) in ((.306, 1.358, .345, 1.367), (.290, 1.315, .335, 1.307)): a.stroke(path([(g * x, y), (g * (x + u) / 2, (y + v) / 2 + .003), (g * u, v)]), [.002, .005, .007])
        Q = lambda P: np.stack([1.082e-3 * (A(P, float)[:, 0] - 1612) / 3.6, 1.317 - 1.082e-3 * (A(P, float)[:, 1] - 155) / 3.6], 1); a.fill(Q(path([(1532, 147), (1560, 130), (1612, 121), (1664, 130), (1692, 147), (1662, 172), (1612, 194), (1562, 172)], closed=True)), 0, ink=True)
        a.stroke(Q([(1612, 188), (1612, 234)]), .0052); a.stroke(Q(path([(1612, 230), (1570, 268), (1508, 298), (1455, 302), (1428, 287), (1422, 262)])), [.0055, .0070, .0078, .0078, .0072, .0060]); a.stroke(Q(path([(1612, 230), (1652, 257), (1702, 276), (1742, 272), (1768, 246)])), [.0055, .0070, .0078, .0074, .0056]); return a.done()

    def mood_eyes(s):
        """หลับตา เจ็บ ยิ้ม (ตาขวาของตัว: วาดฝั่ง x บวก แล้วพลิก)"""
        from ink import Art, path
        o = []
        for L in ([([(.300, 1.452), (.236, 1.452), (.160, 1.424), (.086, 1.394)], [.003, .008, .008, .003]), ([(.292, 1.398), (.240, 1.366), (.180, 1.356), (.126, 1.366), (.090, 1.384)], [.006, .014, .015, .013, .005])], [([(.292, 1.462), (.215, 1.428), (.120, 1.396)], [.007, .016, .015]), ([(.120, 1.396), (.200, 1.366), (.278, 1.322)], [.015, .016, .007])], [([(.290, 1.352), (.262, 1.408), (.205, 1.440), (.140, 1.420), (.094, 1.362)], [.006, .015, .017, .015, .006])]):
            a = Art(.03, 1.27, .35, 1.53)
            for Q, w in L: a.stroke(path(Q), w)
            o.append(a.done())
        return o

    def mood_mouths(s):
        from ink import Art, path
        o = []
        for i in range(3):
            a = Art(-.15, 1.16, .15, 1.33); red, dark, tongue, w = (150, 28, 40), (92, 14, 26), (238, 128, 128), (255, 252, 246); a.stroke([(0, 1.330), (0, 1.292)], .0052)
            if i == 0:
                P = path([(0, 1.290), (.050, 1.284), (.078, 1.262), (.066, 1.222), (.034, 1.200), (0, 1.195), (-.034, 1.200), (-.066, 1.222), (-.078, 1.262), (-.050, 1.284)], closed=True); a.fill(P, dark); a.fill(path([(0, 1.226), (.036, 1.220), (.046, 1.206), (.020, 1.196), (-.020, 1.196), (-.046, 1.206), (-.036, 1.220)], closed=True), tongue)
                for g in (1, -1): a.fill([(g * .030, 1.284), (g * .058, 1.276), (g * .046, 1.244)], w)
                a.stroke(np.r_[P, P[:2]], .0085)
            elif i == 1:
                P = path([(-.062, 1.258), (-.034, 1.272), (0, 1.264), (.034, 1.272), (.062, 1.258), (.056, 1.226), (.024, 1.232), (0, 1.226), (-.024, 1.232), (-.056, 1.226)], closed=True); a.fill(P, w)
                for x in (-.036, -.012, .012, .036): a.stroke([(x, 1.266), (x, 1.230)], .0040)
                a.stroke([(-.058, 1.246), (.058, 1.246)], .0040); a.stroke(np.r_[P, P[:2]], .0080)
            else:
                P = path([(0, 1.284), (.034, 1.268), (.074, 1.278), (.060, 1.232), (.026, 1.206), (0, 1.202), (-.026, 1.206), (-.060, 1.232), (-.074, 1.278), (-.034, 1.268)], closed=True); a.fill(P, dark); a.fill(path([(0, 1.232), (.034, 1.226), (.038, 1.214), (0, 1.203), (-.038, 1.214), (-.034, 1.226)], closed=True), tongue); a.stroke(np.r_[P, P[:2]], .0085)
            o.append(a.done())
        return o

    def paint_head(s, k, P, N):
        n = len(P); fur = np.tile(A(s.c['fur'], np.float32), (n, 1)); x, y, z = P.T; ax = np.abs(x); d = np.full(n, 1.); warm = step(1.36, 1.19, y) * .55 + step(.30, .46, ax) * .25; col = fur + (A([253, 231, 205]) - fur) * warm[:, None]
        t = np.arctan2(x, z); ring = 1.583 + .040 * np.cos(t); under = step(ring - .062, ring - .040, y) * (y < ring); col = col + (A([247, 217, 190]) - col) * (under * .8)[:, None]
        d = np.minimum(d, np.where(s.skull(P) < .02, np.abs(y - ring) - .036, 1.))
        if k == 'headF': c, m, e = s.face().at(x, y); col = col * (1 - m[:, None]) + c * m[:, None]; d = np.minimum(d, e)
        if k == 'earF':
            q = s.ear2(P, .20); h = s.skull(P); u = (ax - .10) / .052; saw = np.abs((u % 1) * 2 - 1); base = .020 + .034 * saw * step(.36, .16, ax); m = step(.002, -.002, q) * step(-.0015, .0015, h - base); peach = A([242, 164, 128]) + (A([250, 192, 158]) - A([242, 164, 128])) * step(1.66, 1.84, y)[:, None]; soft = step(-.030, .004, q) * step(.300, .345, ax); col = col * (1 - m[:, None]) + (peach + (A([253, 214, 186]) - peach) * (soft * .7)[:, None]) * m[:, None]
            side = (ax - .300) * .86 + (y - 1.74) * -.20; w = .0135 * step(.050, -.040, side); d = np.minimum(d, np.where((w > .0015) & (h > base - .012), np.abs(q) - w / 2, 1.)); w = .0070 * step(.33, .22, ax) * step(.10, .5, saw + .15); d = np.minimum(d, np.where((q < 0) & (w > .0015), np.abs(h - base) * .55 - w / 2, 1.))
        if k in ('headF', 'headB', 'earF', 'earB'): e = np.abs(s.skull(P) - s.ears(P)); w = .010 * step(1.700, 1.735, y) * step(.235, .10, ax); d = np.minimum(d, np.where(w > .001, e * .8 - w / 2, 1.))                                  # เส้นโคนหูด้านใน
        return col, d

    def paint_torso(s, k, P, fur):
        g = 1; ax = np.abs(P[:, 0]); y = P[:, 1]; b = s.b; Q = np.c_[ax, P[:, 1:]]; e = np.abs(s.torso(Q) - s.limb_arm('L', Q)); w = .0040 * step(.960, .985, y) * step(1.040, .990, y); d = np.where(w > .0015, e * .7 - w / 2, 1.)
        return fur, np.minimum(d, np.where(s.limb_arm('L', Q) > .02, np.abs(np.abs(y - .893) - .0405) - .006, 1.))

    def paint_foot(s, k, P, fur):
        q = s.b.loc('footL', np.c_[np.abs(P[:, 0]), P[:, 1:]]); x, y, z = q.T; y = y + s.b.sole; d = np.full(len(P), 1.); col = fur.copy()
        for c in (-.036, .036): w = .0125 * step(.100, .070, y) * step(.080, .120, z); d = np.minimum(d, np.where(w > .0015, np.abs(x - c * (1 + .35 * step(.03, .10, y))) - w / 2, 1.))
        a = np.arctan2(x, z - .05) * .125; q = np.minimum(np.minimum(np.abs(a), np.abs(a - .072)), np.abs(a + .072)); arch = .040 - 7. * q ** 2; fr = z > .06; pad = [((x - c) / rx_) ** 2 + ((z - cz) / rz_) ** 2 for c, cz, rx_, rz_ in ((-.060, .140, .026, .060), (0, .160, .027, .070), (.060, .140, .026, .060), (0, .040, .060, .052))]; m = np.min(pad, 0); e = (np.sqrt(m) - 1) * .030 if k == 'sole' else np.where(fr, (y - arch) * .8, 1.)
        col = np.where((e < 0)[:, None], A([247, 190, 142.]) + A([5, 20, 26.]) * step(.02, .038, y)[:, None], col); d = np.minimum(d, np.abs(e) - (.0036 if k == 'sole' else .0046))
        return col, d

    def skull(s, p):
        d = ell(p, (0, 1.485, -.005), (.435, .312, .350))
        for g in (1, -1): d = smin(d, ell(p, (g * .165, 1.400, .025), (.290, .222, .300)), .10)
        return smin(d, ell(p, (0, 1.325, .275), (.13, .070, .075)), .07)

    EAR = ((.330, 1.888), (.085, 1.700), (.440, 1.545))
    def ear2(s, p, inset=0.):
        g = np.abs(p[:, 0]); c = A(s.EAR).mean(0); T = [c + (A(v) - c) * (1 - inset) for v in s.EAR]; return tri2(np.stack([g, p[:, 1]], 1), *T, .026 * (1 - inset))

    def ears(s, p):
        z = p[:, 2] + .035 + .10 * (p[:, 1] - 1.72); t = .034 + .050 * step(1.88, 1.60, p[:, 1]); d = smax(s.ear2(p), np.abs(z) - t, .035); cup = smax(s.ear2(p, .20), -(z - t * .52), .018); return smax(d, -cup, .018)

    def head(s, p): return smin(s.skull(p), s.ears(p), .035)

    def torso(s, p):
        d = smin(ell(p, (0, 1.015, -.004), (.188, .168, .145)), ell(p, (0, .880, .004), (.164, .150, .136)), .10); d = smin(d, cone(p, (0, 1.02, 0), (0, 1.20, .01), .120, .105), .06); return smin(d, ell(p, (0, .755, -.002), (.142, .100, .112)), .08)

    def shape(s):
        b = s.b; V, F, N = skin(s.head, (-.52, 1.10, -.42), (.52, 1.96, .42), .0085); s.put('head', V, F, N, hold(len(V), ('head', 1)), col=s.c['fur'], line=1 - step(.012, -.004, s.ear2(V, .16)) * (V[:, 1] > 1.62) * (V[:, 2] > -.03))
        body = lambda p: smin(smin(s.torso(p), s.limb_arm('L', p), .055), s.limb_arm('R', p), .055); V, F, N = skin(body, (-.66, .60, -.22), (.66, 1.34, .24), .0075); t = s.torso(V); W = spine(b, V)
        for q in 'LR':
            u = -b.b('arm' + q)[:, 1]; k = (step(-.05, .075, (V - b.j('arm' + q)) @ u) * step(-.022, .030, t - s.limb_arm(q, V)) * ((V[:, 0] > 0) == (q == 'L')))[:, None]; W = W * (1 - k) + arm_w(b, q, V) * k
        s.put('body', V, F, N, W, col=s.c['fur'])
        s.shorts()
        for q in 'LR': s.fist(q); s.leg(q)
        k = s.mongkol(1.583, .040, .033, np.radians(112)); s.tie(k); s.sash(); s.tail()
        for g in (1, -1):
            for x, y, dx, dy, dz, l in ((.338, 1.366, .92, .19, -.10, .250), (.326, 1.308, .92, -.17, -.08, .235)):
                p = s.on_face(g * x, y) - A([0, 0, .006]); e = unit(A([g * dx, dy, dz])); Q = np.stack([p + e * l * u + A([0, -.020, 0]) * u * u for u in np.linspace(0, 1, 9)]); V, F, N, U = rod(Q, np.linspace(.0052, .0020, 9), 5, cap=1); s.put('whisk', V, F, N, hold(len(V), ('head', 1)), line=.32)

    def tie(s, k):
        """ปมมงคล หางเชือก พู่ และชายริบบิ้น"""
        o = unit(A([k[0], 0, k[2]])); bk = A([.35, .0, -.94]); V, F, N = skin(lambda p: ell(p, k + o * .012, (.052, .050, .046)), k - .09, k + .09, .0075); s.put('knot', V, F, N, hold(len(V), ('head', 1)), col=(205, 20, 36))
        P = curve([k + o * .02, k + o * .06 + bk * .07 + A([0, .012, 0]), k + o * .10 + bk * .17 + A([0, .045, 0]), k + o * .12 + bk * .28 + A([0, .075, 0])], 26); Pr = P; u = np.linspace(0, 1, 26); th = np.arange(8) * 2 * np.pi / 8; ph = th[None] + (u * 2.6)[:, None] * 2 * np.pi; r = (.030 - .006 * u)[:, None] * (.93 + .13 * np.abs(np.cos(ph))); V, F, N, U = rod(P, r, 8, cap=2); t = U[:, 0]
        W = hold(len(V), ('head', 1 - step(.0, .30, t)), ('tail1', step(.0, .30, t) * (1 - step(.35, .70, t))), ('tail2', step(.35, .70, t))); q = np.concatenate([ph, np.repeat(ph[-1:], 2, 0)]); q = np.c_[q, q[:, :1] + 2 * np.pi].ravel(); s.put('rope', V, F, N, W, col=np.where((np.cos(q) > .25)[:, None], (253, 232, 214), (205, 20, 36)), P=np.c_[q, U])
        e, d = P[-1], unit(P[-1] - P[-3])
        for i, (a, c) in enumerate(((.42, .05), (.12, -.12), (-.18, .10), (-.50, -.04))):
            f = unit(d + A([0, a, 0]) + o * c); Q = curve([e - d * .02, e + f * .06, e + unit(f + A([0, -.35, 0])) * .125, e + unit(f + A([0, -.75, 0])) * .175], 10); u = np.linspace(0, 1, 10); V, F, N, U = rod(Q, np.interp(u, [0, .45, .85, 1], [.013, .021, .015, .004]), 6); s.put('tassel', V, F, N, hold(len(V), ('tail2', 1 - .85 * U[:, 0]), ('tail3', .85 * U[:, 0])), col=(222, 30, 44), line=.8, P=U)
        P = curve([k + o * .02 - A([0, .02, 0]), k + o * .055 + bk * .08 - A([0, .045, 0]), k + o * .08 + bk * .19 - A([0, .060, 0]), k + o * .085 + bk * .30 - A([0, .115, 0])], 14); u = np.linspace(0, 1, 14); V, F, N, U = ribbon(P, np.interp(u, [0, .3, 1], [.022, .045, .078]), o + A([0, .25, 0]), .008, .05); h = U[:, 0]; r1, r2 = s.RIB; s.put('ribbon', V, F, N, hold(len(V), ('head', 1 - step(0, .35, h)), (r1, step(0, .35, h) * (1 - step(.4, .9, h))), (r2, step(0, .35, h) * step(.4, .9, h))), col=(222, 30, 44), line=.8, P=U); s.tie_j = dict(rope=[Pr[2], Pr[11], Pr[25]], ropeE=e + unit(d + A([0, -.5, 0])) * .16, rib=[P[1], P[6]], ribE=P[-1])

    def sash(s):
        """ผ้าคาดเอวทอง โบว์หน้า และชายผ้าสามเส้น"""
        V, F, N, U = s.ring(.893, .186, .156, .082, .013); s.put('sash', V, F, N, hold(len(V), ('hips', .45), ('spine1', .55)), col=(243, 200, 106), P=U, line=1 - .85 * step(.35, .85, np.abs(V[:, 1] - .893) / .041)); c = A([-.045, .885, .166]); w = lambda n: hold(n, ('hips', .6), ('spine1', .4))
        s.loops(c, (.027, .031, .022), (.047, .034, .020), (.058, .012, .008), .32, None, None, (243, 200, 106), (243, 200, 106))
        for i, (x, y, l, t) in enumerate(((-.150, -.105, .8, -.5), (-.020, -.185, 1, 0), (.085, -.150, .9, .4))):
            P = curve([c + A([0, -.012, .012]), c + A([x * .35, y * .35 - .01, .034]), c + A([x * .75, y * .72, .040]), c + A([x, y, .030])], 12); u = np.linspace(0, 1, 12); V, F, N, U = ribbon(P, np.interp(u, [0, .25, 1], [.020, .036, .064]), A([t * .3, 0, 1.]), .008, .05); q = 'R' if i < 2 else 'L'; h = U[:, 0]; s.put('bowtail', V, F, N, hold(len(V), ('hips', 1 - .9 * step(.05, .6, h)), ('f1R', .9 * step(.05, .6, h))), col=(243, 200, 106), line=.75, P=U)

    def tail(s):
        K = [(0, .800, -.115), (0, .690, -.215), (0, .585, -.345), (0, .560, -.500), (0, .655, -.625), (0, .800, -.665), (0, .935, -.685), (0, 1.020, -.765)]; P = curve(K, 40); u = np.linspace(0, 1, 40); V, F, N, U = rod(P, np.interp(u, [0, .15, .8, 1], [.050, .049, .044, .046]), 12, up=(1, 0, 0), cap=5); s.tail_j = curve(K, 6)[:5]; s.tail_e = A(K[-1]); t = clamp((norm(V[:, None] - P[None]).argmin(1)) / 39.) * 5
        W = np.zeros((len(V), NS)); names = ['hips', 'f1L', 'f2L', 'f3L', 't1L', 't2L']
        for i in range(6): W[:, S[names[i]]] = clamp(1 - np.abs(t - (i - .5 if i else -.5)))
        W[:, S['hips']] += t < -.5; W[:, S['t2L']] = np.maximum(W[:, S['t2L']], t > 4.5); s.put('tail', V, F, N, W / W.sum(1, keepdims=True), col=s.c['fur'])


class Ele(Points, Build, Paint, Toon):
    def __init__(s):
        s.name = 'heroE'; s.bits = []; s.c = dict(arm=(.098, .090, .092, .094), fist=1.08, leg=(.148, .124, .124, .116), foot=(.118, .075, .080, .112), fur=(184, 185, 204), main=(24, 62, 150), crotch=.590, shorts=(.925, .455, .204, .176, .158, .172, .038))
        s.b = Bones(.768, [(0, .060, 0), (0, .085, 0), (0, .088, 0), (0, .125, 0), (0, .060, 0)], (.07, .085, 0), (.135, 0, -.005), .260, .210, (.145, -.05, 0), .325, .278, (0, -.070, .10), .20, 1.90); s.shape()

    RIB = ('extra', 'extra'); LAYER, FACE, D, CREAM, WRAP, KAN = 23, 1, .29, (254, 240, 222), (.40, .92), 1.10; WAIST = .912; TURN = ((.34, .010, .5, .0060), (.62, .014, 2.4, .0055)); EYE = (.205, 1.470); MOUTH = 1.20
    DYE = dict(shorts=(9, 1, 2), mongkol=(9, 6, 5), rope=(9, 6, 5), knot=(9, 6, 6), tassel=(9, 6, 6), ribbon=(9, 6, 6), sash=(9, 1, 1), bow=(9, 1, 1), bowtail=(9, 2, 2), sashtail=(9, 2, 2)); SHOW = ['#fff', '#1d47a6', '#f6c860', '#fdf0de', '#000', '#fdeee0', '#cf2232', '#f6c860']

    SKULL = (0, 1.525, -.005), (.405, .368, .368); NOSE = 1.400; BODY = (.204, .172); trunk_f = property(lambda s: s.torso)
    def chains(s):
        t, c, k = s.tie_j, A([-.030, .902, .196]), A([-.196, .890, -.078]); ear = lambda g: [A([g * x, y, z]) for x, y, z in ((.375, 1.500, -.040), (.560, 1.530, -.095))]; tip = lambda g: A([g * .780, 1.545, -.130])
        return [dict(p='head', bones=['f1L', 'f2L', 'f3L'], at=s.trunk_j, tip=A(s.TRUNK[-1][:3]), k=95, d=8, g=.5, r=.06, lag=1), dict(p='head', bones=['t1L', 't2L'], at=ear(1), tip=tip(1), k=130, d=8, g=.3, r=0), dict(p='head', bones=['f1R', 'f2R'], at=ear(-1), tip=tip(-1), k=130, d=8, g=.3, r=0), dict(p='head', bones=['tail1', 'tail2', 'tail3'], at=t['rope'], tip=t['ropeE'], k=60, d=6, g=1.4, r=.03), dict(p='head', bones=['extra'], at=t['rib'][:1], tip=t['ribE'], k=40, d=5, g=1.6, r=.02),
                dict(p='hips', bones=['f3R', 't1R'], at=[k + A([-.02, 0, -.01]), k + A([-.15, -.03, -.10])], tip=k + A([-.21, -.16, -.17]), k=45, d=5, g=1.6, r=.02), dict(p='hips', bones=['t2R'], at=[c], tip=c + A([0, -.12, .02]), k=60, d=6, g=1.4, r=.02), dict(p='hips', bones=['bandL', 'bandR'], at=s.tail_j, tip=s.tail_e, k=45, d=5, g=1.2, r=.03, lag=1)]

    @property
    def charts(s):
        if not hasattr(s, '_c'):
            C, r = (0, 1.530, 0), (.42, .365, .39); g = lambda V: s.trunk_uv(V)
            def ear(V): e, y, n = s.earq(V); return np.stack([e, y], 1)
            s._c = s.base_charts(); s._c.update(headF=Chart(0, (12, 12, 706, 640), dome(C, r, (0, 0, 1), (0, 1, 0)), (-1.06, -1.06), (1.06, 1.06)), headB=Chart(0, (8, 650, 308, 910), dome(C, r, (0, 0, -1), (0, 1, 0)), (-1.12, -1.12), (1.12, 1.12)), trunk=Chart(0, (718, 12, 1012, 392), g, (-np.pi - .2, -.01), (np.pi + .2, 1.01), turn=2 * np.pi), earF=Chart(0, (718, 400, 1012, 740), ear, (-.06, -.36), (.50, .38)), earB=Chart(0, (316, 650, 590, 966), ear, (-.06, -.36), (.50, .38)))
        return s._c

    def trunk_uv(s, V):
        """มุมรอบงวง (0 = ด้านบน) และระยะตามงวง 0-1"""
        P = curve(A(s.TRUNK)[:, :3], 60); i = norm(V[:, None] - P[None]).argmin(1); i = np.clip(i, 1, 58); a, d = P[i - 1], P[i + 1] - P[i - 1]; t = (i - 1 + 2 * clamp(((V - a) * d).sum(1) / (d * d).sum(1))) / 59; T, U, B_ = frames(P, (0, 1, 0)); q = V - (a + d * clamp(((V - a) * d).sum(1) / (d * d).sum(1))[:, None]); return np.stack([np.arctan2((q * B_[i]).sum(1), (q * U[i]).sum(1)), clamp(t)], 1)

    def assign_head(s, x, c, n):
        o = []; k, e, t = s.skull(c), s.ears(c), s.trunk(c); tr = (t < k - .004) & (t < e) & (c[:, 2] > .25); q, y, nn = s.earq(c); ear = (e < k) & ~tr; g = grad(lambda p: s.earq(p)[2], c); fr = unit((c - A([0, 1.530, 0])) / A([.42, .365, .39]))[:, 2] > -.10; front = np.einsum('ij,ij->i', g, n) > .02
        for k, m in (('trunk', tr), ('headF', ~ear & ~tr & fr), ('headB', ~ear & ~tr & ~fr), ('earF', ear & front), ('earB', ear & ~front)): o.append((k, x.F[m]))
        return o

    def face(s):
        """หน้าช้าง: ตาดุ คิ้วม้วนปลาย รอยย่นโคนงวง"""
        from ink import Art, path
        if hasattr(s, '_f'): return s._f
        a = s._f = Art(-.42, 1.14, .42, 1.70); T = lambda Q, g=1: np.stack([g * (-.120 + 3.22e-4 * (A(Q, float)[:, 0] - 640)), 1.540 + 1.15e-3 * (-(A(Q, float)[:, 1] - 288) / 3.2 - 63.2)], 1)
        for g in (1, -1):
            a.fill(T(path([(182, 78), (158, 145), (150, 220), (165, 308), (202, 386), (262, 452), (332, 497), (410, 513), (490, 499), (552, 455), (588, 392), (604, 330), (520, 262), (400, 178), (280, 108), (225, 82)], closed=True), g), 0, ink=True)
            a.fill(T(path([(206, 98), (250, 118), (236, 152), (222, 230), (226, 312), (242, 380), (266, 436), (226, 392), (196, 322), (180, 240), (186, 160)], closed=True), g), (255, 244, 238)); a.tint(T([(190, 90), (260, 112), (238, 170), (180, 170)], g), (240, 214, 206), .8); a.fill(T(path([(498, 250), (522, 282), (498, 314), (474, 282)], closed=True), g), (255, 252, 250))
            a.stroke(T(path([(114, 14), (160, 36), (230, 66), (320, 112), (420, 174), (520, 240), (600, 296), (640, 316)]), g), [.004, .013, .0140, .0140, .0135, .0130, .012, .0085]); a.stroke(T(path([(634, 317), (668, 312), (704, 292), (724, 250), (708, 188)]), g), [.0085, .0085, .0078, .0060, .0015]); a.fill(T([(112, 8), (170, 26), (260, 78), (180, 92), (140, 44)], g), 0, ink=True)
        for y, w, l in ((1.512, .0050, .062), (1.486, .0058, .088)): x = np.linspace(-l, l, 9); a.stroke(np.stack([x + .012, y + .010 * (1 - (x / l) ** 2)], 1), w * np.sin(np.linspace(.12, np.pi - .12, 9)))
        return a.done()

    def mood_eyes(s):
        from ink import Art, path
        o = []; k = lambda P: A(P, float) + A([.015, .070])
        for L in ([([(.300, 1.482), (.236, 1.468), (.160, 1.428), (.096, 1.392)], [.003, .008, .008, .003]), ([(.292, 1.398), (.240, 1.366), (.180, 1.356), (.126, 1.366), (.090, 1.384)], [.006, .014, .015, .013, .005])], [([(.280, 1.462), (.205, 1.428), (.110, 1.396)], [.007, .016, .015]), ([(.110, 1.396), (.190, 1.366), (.268, 1.322)], [.015, .016, .007])], [([(.280, 1.352), (.252, 1.408), (.195, 1.440), (.130, 1.420), (.084, 1.362)], [.006, .015, .017, .015, .006])]):
            a = Art(.04, 1.34, .37, 1.60)
            for Q, w in L: a.stroke(path(k(Q)), w)
            o.append(a.done())
        return o

    def mood_mouths(s):
        from ink import Art
        return [Art(-.15, 1.12, .15, 1.28).done() for _ in range(3)]

    def paint_head(s, k, P, N):
        n = len(P); x, y, z = P.T; ax = np.abs(x); f0, hi, dk = A(s.c['fur'], np.float32), A([198, 199, 217]), A([152, 142, 166]); col = f0 + (hi - f0) * (step(1.62, 1.86, y) * .8)[:, None] + (A([172, 168, 192]) - f0) * (step(1.32, 1.17, y) * .55)[:, None]; d = np.full(n, 1.); sk, er = s.skull(P), s.ears(P)
        t = np.arctan2(x, z); ring = 1.705 + .045 * np.cos(t); under = step(ring - .064, ring - .042, y) * (y < ring) * (np.abs(t) < 1.9); col = col + (A([160, 156, 182]) - col) * (under * .55)[:, None]; d = np.minimum(d, np.where(sk < .012, np.abs(y - ring) - .037, 1.))
        if k in ('headF', 'trunk'): on = (z > 0) & (sk < .055); c, m, e = s.face().at(x, y); m = m * on; col = col * (1 - m[:, None]) + c * m[:, None]; d = np.minimum(d, np.where(on, e, 1.))
        if k in ('earF', 'earB'):
            e, v, nn = s.earq(P); q = s.ear2(e, v)
            if k == 'earF':
                i = q + .062; low = v + .055 - .040 * np.cos((e - .20) * 17) - .10 * (e - .2); m = step(.003, -.003, i); dark = m * step(-.004, .004, low); col = col + (dk - col) * dark[:, None]; col = col + (A([190, 190, 210]) - col) * (m * (1 - dark) * .5)[:, None]; an = np.arctan2(v - .03, e - .17); w = .0135 * step(-.95, .15, an) * step(3.1, 2.3, np.where(an < -1.6, an + 6.283, an)); d = np.minimum(d, np.where(w > .0042, np.abs(i) - w / 2, 1.))
            else: d = np.minimum(d, 1.); col = col + (A([170, 168, 190]) - col) * (step(-.02, -.12, q) * .35)[:, None]
        e = np.abs(sk - er); w = .0190 * step(1.20, 1.40, y) * step(1.90, 1.70, y); d = np.minimum(d, np.where((w > .002) & (s.trunk(P) > .05), e * .75 - w / 2, 1.))                                                                                    # เส้นโคนหู
        if k in ('trunk', 'headF'):
            u, v = s.trunk_uv(P).T; near = s.trunk(P) < .022; col = col + (A([166, 160, 186]) - col) * (near * step(1.9, 2.7, np.abs(u)) * .6)[:, None]
            for c, w, h in ((.10, .0060, 1.05), (.235, .0068, 1.00), (.365, .0068, .95), (.490, .0064, .95), (.610, .0060, .90), (.725, .0055, .90), (.830, .0050, .85)): z0 = u + .25; ww = w * np.sqrt(clamp(1 - (z0 / h) ** 2)); d = np.minimum(d, np.where(near & (ww > .0012), np.abs(v - c + .035 * (z0 / h) ** 2) * .62 - ww / 2, 1.))
        return col, d

    def paint_torso(s, k, P, fur):
        ax = np.abs(P[:, 0]); y = P[:, 1]; Q = np.c_[ax, P[:, 1:]]; e = np.abs(s.torso(Q) - s.limb_arm('L', Q)); w = .0040 * step(.975, 1.000, y) * step(1.055, 1.005, y); return fur, np.minimum(np.where(w > .0015, e * .7 - w / 2, 1.), np.where(s.limb_arm('L', Q) > .02, np.abs(np.abs(y - .912) - .0385) - .006, 1.))

    def paint_foot(s, k, P, fur):
        q = s.b.loc('footL', np.c_[np.abs(P[:, 0]), P[:, 1:]]); x, y, z = q.T; y = y + s.b.sole; d = np.full(len(P), 1.); col = fur.copy(); col = col + (A([160, 154, 178]) - col) * (step(.055, .015, y) * .7)[:, None]
        for c in (-.042, .042): w = .0110 * step(.125, .100, y) * step(.070, .110, z); d = np.minimum(d, np.where(w > .0008, np.abs(x - c * (1 + .35 * step(.03, .10, y))) - w / 2, 1.))
        a = np.arctan2(x, z - .06) * .118; 
        for c, r in ((-.076, .026), (0., .030), (.076, .026)): m = np.sqrt(((a - c) / r) ** 2 + ((y - .036) / .026) ** 2); e = (m - 1) * .026; on = (z > .05) & (np.abs(a - c) < .045) & (k == 'footT'); col = np.where((on & (e < 0))[:, None], A([240, 182, 84.]) + A([14, 40, 70.]) * step(.030, .052, y)[:, None], col); d = np.where(on, np.minimum(np.where(e < .001, 1., d), np.abs(e) - .0042), d)
        if k == 'sole': m = np.sqrt((x / .088) ** 2 + ((z - .055) / .118) ** 2); col = np.where((m < 1)[:, None], A([206, 190, 200.]), col); d = np.minimum(d, np.abs(m - 1) * .09 - .0032)
        return col, d

    def skull(s, p):
        d = ell(p, (0, 1.545, -.010), (.405, .362, .365))
        for g in (1, -1): d = smin(d, ell(p, (g * .150, 1.395, .015), (.270, .225, .300)), .11)
        return d

    TRUNK = ((0, 1.440, .235, .165), (.005, 1.375, .385, .128), (.030, 1.300, .500, .098), (.085, 1.255, .590, .074), (.165, 1.255, .655, .055), (.240, 1.300, .690, .042))
    def trunk(s, p):
        T = s.TRUNK; d = cone(p, T[0][:3], T[1][:3], T[0][3], T[1][3])
        for a, b in zip(T[1:], T[2:]): d = smin(d, cone(p, a[:3], b[:3], a[3], b[3]), .03)
        return d

    def earq(s, p):
        """พิกัดใบหู: e = ออกข้าง, y = ขึ้น, n = หน้าใบหู (โค้งเป็นถ้วย)"""
        g = np.sign(p[:, 0]) + (p[:, 0] == 0); x = np.abs(p[:, 0]) - .325; z = p[:, 2] + .030; a = deg(24); e = x * np.cos(a) - z * np.sin(a); n = x * np.sin(a) + z * np.cos(a); y = p[:, 1] - 1.535; return e, y, n - .28 * (e - .16) ** 2 * (e > .16) - .06 * e

    def ear2(s, e, y, o=0.):
        q = np.stack([e, y], 1); c = lambda x, y_, r: norm(q - A([x, y_])) - (r - o); return smin(smin(smin(c(.21, .140, .212), c(.280, -.035, .195), .10), c(.155, -.200, .130), .12), c(.03, .02, .19), .10)

    def ears(s, p): e, y, n = s.earq(p); d = s.ear2(e, y); t = .024 + .020 * step(.25, 0, e); k = smax(d, np.abs(n) - t, .045); cup = smax(s.ear2(e, y, .062), -(n - t * .25), .02); return smax(k, -cup, .02)

    def head(s, p): return smin(smin(s.skull(p), s.ears(p), .03), s.trunk(p), .085)

    def torso(s, p):
        d = smin(ell(p, (0, 1.035, -.004), (.215, .175, .172)), ell(p, (0, .885, .010), (.190, .155, .162)), .10); d = smin(d, cone(p, (0, 1.05, 0), (0, 1.21, .01), .140, .125), .06); return smin(d, ell(p, (0, .770, -.002), (.160, .100, .128)), .08)

    def shape(s):
        b = s.b; V, F, N = skin(s.head, (-.90, 1.06, -.42), (.90, 2.02, .80), .0095); T = A(s.TRUNK)[:, :3]; P = curve(T, 40); s.trunk_j = curve(T[1:], 4)[:3]; i = norm(V[:, None] - P[None]).argmin(1); t = i / 39.; far = step(.05, .0, s.trunk(V)) * step(.10, .25, t); g = V[:, 0] > 0; e, y, n = s.earq(V); ear = step(.00, .03, s.skull(V)) * step(.02, .10, e) * (s.trunk(V) > .06)
        W = np.zeros((len(V), NS)); a1, a2, a3 = (far * step(*r, t) for r in ((.10, .32), (.40, .62), (.68, .88))); W[:, S['f1L']], W[:, S['f2L']], W[:, S['f3L']] = a1 - a2, a2 - a3, a3; o1, o2 = ear * .85, ear * step(.14, .34, e) * .85
        for q, m in (('L', g), ('R', ~g)): x, z = ('t1L', 't2L') if q == 'L' else ('f1R', 'f2R'); W[:, S[x]] += (o1 - o2) * m; W[:, S[z]] += o2 * m
        W[:, S['head']] = 1 - W.sum(1); s.put('head', V, F, N, W, col=s.c['fur'])
        body = lambda p: smin(smin(s.torso(p), s.limb_arm('L', p), .055), s.limb_arm('R', p), .055); V, F, N = skin(body, (-.72, .60, -.25), (.72, 1.37, .27), .008); t = s.torso(V); W = spine(b, V)
        for q in 'LR':
            u = -b.b('arm' + q)[:, 1]; k = (step(-.05, .075, (V - b.j('arm' + q)) @ u) * step(-.022, .030, t - s.limb_arm(q, V)) * ((V[:, 0] > 0) == (q == 'L')))[:, None]; W = W * (1 - k) + arm_w(b, q, V) * k
        s.put('body', V, F, N, W, col=s.c['fur'])
        s.shorts()
        for q in 'LR': s.fist(q); s.leg(q)
        k = s.mongkol(1.705, .045, .034, np.radians(140)); s.tie(k); s.sash(); s.tail()
        for g in (1, -1):
            P = curve([(g * .085, 1.300, .235), (g * .120, 1.272, .315), (g * .175, 1.252, .388), (g * .235, 1.262, .428), (g * .278, 1.296, .432)], 22); u = np.linspace(0, 1, 22); V, F, N, U = rod(P, np.interp(u, [0, .30, .62, .85, 1], [.026, .042, .056, .055, .045]), 16, cap=6); s.put('tusk', V, F, N, hold(len(V), ('head', 1)), col=(254, 243, 223), P=U)

    tie = Cat.tie

    def sash(s):
        """ผ้าคาดเอวน้ำเงิน โบว์เล็กด้านหน้า ผ้าทองผูกข้างเอวขวา"""
        V, F, N, U = s.ring(.912, .214, .184, .078, .013); s.put('sash', V, F, N, hold(len(V), ('hips', .45), ('spine1', .55)), col=(27, 66, 158), P=U, line=1 - .85 * step(.35, .85, np.abs(V[:, 1] - .912) / .039)); c = A([-.030, .902, .196]); w = lambda n: hold(n, ('hips', .6), ('spine1', .4)); gold, blue, cream = (246, 200, 96), (27, 66, 158), (246, 226, 180)
        s.loops(c, (.025, .028, .021), (.040, .028, .018), (.050, .014, .008), .45, (9, 5, 5), (9, 1, 1), cream, blue)
        for x, y, col in ((-.028, -.115, gold), (.030, -.120, blue)):
            P = curve([c + A([0, -.010, .012]), c + A([x * .5, y * .4, .026]), c + A([x, y, .022])], 9); u = np.linspace(0, 1, 9); V, F, N, U = ribbon(P, np.interp(u, [0, 1], [.018, .034]), A([0, 0, 1.]), .008, .03); h = U[:, 0]; s.put('bowtail', V, F, N, hold(len(V), ('hips', 1 - .8 * step(.1, .7, h)), ('t2R', .8 * step(.1, .7, h))), col=col, line=.7, P=U, dye=(9, 2, 2) if col == gold else (9, 1, 1))
        k = A([-.196, .890, -.078]); o = unit(A([k[0], 0, k[2] * 1.6])); V, F, N = skin(lambda p: smin(ell(p, k + o * .014, (.030, .040, .030)), ell(p, k + o * .030 + A([.016, .006, -.030]), (.020, .034, .034)), .01), k - .11, k + .11, .0065); s.put('knot', V, F, N, w(len(V)), col=gold, line=.8, dye=(9, 2, 2))
        for i, (a, l, dy) in enumerate(((.25, .33, .030), (-.45, .30, -.055))):
            d = unit(o + A([-.10, 0, -.35 + a * .2])); P = curve([k + o * .02, k + d * l * .36 + A([0, .020 + dy, 0]), k + d * l * .72 + A([0, -.030 + dy, 0]), k + d * l * .95 + A([0, -.135 + dy, 0])], 14); u = np.linspace(0, 1, 14); up = np.stack([np.full(14, 0), 1 - .4 * u, u * 0], 1) + o * (u * .9)[:, None]; V, F, N, U = ribbon(P, np.interp(u, [0, .25, 1], [.026, .058, .092]), up, .009, .06); h = U[:, 0]; s.put('sashtail', V, F, N, hold(len(V), ('hips', 1 - step(.03, .5, h)), ('f3R', step(.03, .5, h) * (1 - .6 * step(.5, 1, h))), ('t1R', .6 * step(.5, 1, h))), col=gold, line=.8, P=U)

    def tail(s):
        P = curve([(0, .800, -.150), (0, .755, -.235), (0, .660, -.290), (0, .555, -.300), (0, .480, -.305)], 18); u = np.linspace(0, 1, 18); r = np.interp(u, [0, .5, .74, .80, .90, 1], [.026, .017, .016, .030, .032, .008]); V, F, N, U = rod(P, r, 8, up=(1, 0, 0), cap=2); s.tail_j = [P[2], P[9]]; s.tail_e = P[-1]; t = clamp(U[:, 0]); s.put('tailE', V, F, N, hold(len(V), ('hips', 1 - step(.0, .3, t)), ('bandL', step(0, .3, t) * (1 - step(.4, .8, t))), ('bandR', step(.4, .8, t))), col=np.where((t > .72)[:, None], (96, 88, 112), s.c['fur']), line=.8, P=U)


# ---------------------------------------------------------------- แผ่นลาย: คลี่ผิวเป็นช่อง แล้ววาดจากตำแหน่งจริงของแต่ละจุดสี
def dome(C, r, ax, up, cap=2.2):
    """คลี่ผิวรอบทิศ ax จากจุดศูนย์กลาง C (รัศมี r) เป็นวงกลม: กลางละเอียด ขอบไม่ยืด"""
    C, r = A(C, float), A(r, float); z = unit(A(ax, float)); x = unit(np.cross(A(up, float), z)); y = np.cross(z, x)
    def f(V): d = unit((V - C) / r); t = np.arccos(clamp(d @ z, -1, 1)); s_ = np.maximum(np.sin(t), 1e-6); q = np.where(t < np.pi / 2, .5 * np.sin(t), .5 + .3 * (t - np.pi / 2)) + .7071 * np.sin(np.minimum(t, 3.1) / 2); return np.stack([d @ x / s_ * q, d @ y / s_ * q], 1)
    return f


class Chart:
    """ช่องหนึ่งบนแผ่นลาย: box = พิกเซล (x0,y0,x1,y1), f = จุด 3 มิติ -> พิกัดในช่อง ช่วง lo..hi"""
    def __init__(s, sheet_, box, f, lo, hi, K=False, turn=0.): s.sheet, s.box, s.f, s.lo, s.hi, s.K, s.turn = sheet_, box, f, A(lo, float), A(hi, float), K, turn
    def px(s, V, F):
        """พิกัดพิกเซลของมุมสามเหลี่ยม (m,3,2); turn = คาบของมุมรอบตัว: สามเหลี่ยมที่คร่อมรอยต่อถูกคลี่ให้ต่อเนื่อง"""
        q = s.f(V)[F]
        if s.turn: u = q[..., 0]; w = np.ptp(u, axis=1) > s.turn / 2; m = u.mean(1, keepdims=True); c = (s.lo[0] + s.hi[0]) / 2; u = np.where(w[:, None] & (u < c) & (m >= c), u + s.turn, np.where(w[:, None] & (u > c) & (m < c), u - s.turn, u)); q = np.stack([u, q[..., 1]], -1)
        q = (q - s.lo) / (s.hi - s.lo); x0, y0, x1, y1 = s.box; return np.stack([x0 + q[..., 0] * (x1 - x0), y1 - q[..., 1] * (y1 - y0)], -1)


FLAT = dict(fur=(8, 1000), cream=(28, 1000), gold=(48, 1000), dark=(68, 1000), white=(88, 1000), red=(108, 1000), ink=(128, 1000), tuft=(148, 1000))       # ช่องสีเรียบบนแผ่นที่สอง
MASK = lambda n, shade=1., trim=0., pat=0.: np.tile(A([shade * 204, trim * 255, pat * 255], np.float32), (n, 1))                                                  # ผ้าย้อมสีได้: R ความสว่าง, G ขอบ, B ลายปัก


def arm_uv(b, V):
    """แขนซ้าย: มุมรอบแขน (0 = ด้านหน้า) และระยะตามแขน"""
    ua = norm(b.o[I['foreL']]); e, w = b.loc('armL', V), b.loc('foreL', V); t = step(-.02, .02, (V - b.j('foreL')) @ unit(-b.b('armL')[:, 1] - b.b('foreL')[:, 1])); q = e * (1 - t)[:, None] + w * t[:, None]; return np.stack([np.arctan2(q[:, 0], q[:, 2]), -e[:, 1] * (1 - t) + (ua - w[:, 1]) * t], 1)


def leg_uv(b, V):
    th = norm(b.o[I['shinL']]); e, w = b.loc('thighL', V), b.loc('shinL', V); t = step(-.02, .02, (V - b.j('shinL')) @ unit(-b.b('thighL')[:, 1] - b.b('shinL')[:, 1])); q = e * (1 - t)[:, None] + w * t[:, None]; return np.stack([np.arctan2(q[:, 0], q[:, 2]), -e[:, 1] * (1 - t) + (th - w[:, 1]) * t], 1)


def band_line(d, w): return np.abs(d) - w / 2


def KANOK(at, k=1., g=1):
    """ลายกนก: ก้านกลางเปลวขึ้น ขดซ้ายขวาสองชั้น; คืนรายการ (จุด, ความกว้าง)"""
    from ink import path
    T = lambda P: A(at) + A(P, float) * k * A([g, 1]); L = []
    for P, w in (([(0, 0), (-.004, .045), (.012, .095), (-.006, .150), (.020, .205)], [.012, .024, .024, .018, .002]),
                 ([(-.004, .012), (-.040, .012), (-.074, .034), (-.078, .074), (-.050, .090), (-.036, .068), (-.050, .054)], [.012, .024, .026, .022, .018, .013, .010]),
                 ([(.004, .010), (.044, .004), (.084, .022), (.098, .064), (.074, .094), (.050, .076), (.060, .054)], [.012, .026, .028, .024, .019, .014, .010]),
                 ([(.004, .080), (-.028, .108), (-.050, .142), (-.034, .170), (-.016, .154)], [.010, .020, .019, .013, .008]),
                 ([(.010, .086), (.044, .118), (.066, .152), (.050, .184), (.030, .168)], [.010, .021, .020, .014, .008]),
                 ([(-.082, .096), (-.092, .130), (-.074, .160)], [.004, .014, .002]), ([(.100, .100), (.112, .136), (.094, .168)], [.004, .015, .002]), ([(.016, .012), (.026, -.018), (.008, -.034)], [.010, .015, .003]), ([(-.012, .012), (-.024, -.014), (-.044, -.026)], [.010, .014, .003])): L.append((T(path(P)), A(w) * k))
    return L


def dump(m, path):
    """บันทึกไว้ดูด้วย toon/view.js"""
    import json; o = 0; V, N, C, F = [], [], [], []
    for x in m.bits: V.append(x.V); N.append(x.N); C.append(np.c_[np.broadcast_to(x.col, (len(x.V), 3)), x.line * 255]); F.append(x.F + o); o += len(x.V)
    V, N, C, F = map(np.concatenate, (V, N, C, F)); b = b''.join(q.tobytes() + b'\0' * (-len(q.tobytes()) % 4) for q in (V.astype('<f4'), N.astype('<f4'), np.zeros((len(V), 2), '<f4'), np.clip(C, 0, 255).astype('u1'), np.zeros((len(V), 4), 'u1'), F.astype('<u4'))); open(path + '.bin', 'wb').write(b); json.dump(dict(n=len(V), f=len(F)), open(path + '.json', 'w'))
