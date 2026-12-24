"""วาดลายเส้นหมึก: เส้นและพื้นสีแบบเวกเตอร์ (เมตร) -> ค่าสี + ระยะห่างจากเส้นหมึก แล้วลงแผ่นลายของตัวการ์ตูน

ช่อง A ของแผ่นลาย = ระยะจากขอบเส้นหมึก (128 = ขอบพอดี ต่ำกว่า = ในเส้น) เส้นจึงคมทุกระยะกล้อง
"""
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
A = np.array; REACH = .006                                       # ระยะที่ช่อง A วิ่งครบครึ่งช่วง (เมตร)


def path(K, n=24, closed=False):
    """จุดคุม -> เส้นโค้งเนียนผ่านทุกจุด"""
    K = A(K, float); Q = np.concatenate([K[-1:], K, K[:2]]) if closed else np.concatenate([2 * K[:1] - K[1:2], K, 2 * K[-1:] - K[-2:-1]]); o = []; t = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(1, len(Q) - 2): a, b, c, d = Q[i - 1:i + 3]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.concatenate(o if closed else [*o, K[-1:]])


class Art:
    """กระดาษเวกเตอร์ในกรอบ (x0,y0,x1,y1) เมตร แกน y ขึ้น"""
    def __init__(s, x0, y0, x1, y1, res=.0006): s.o = A([x0, y1]); s.r = res; s.w, s.h = int(round((x1 - x0) / res)), int(round((y1 - y0) / res)); s.rgb = np.zeros((s.h, s.w, 3), np.float32); s.cov = np.zeros((s.h, s.w), np.float32); s.ink = np.zeros((s.h, s.w), bool)
    def px(s, P): P = A(P, float); return np.stack([(P[:, 0] - s.o[0]) / s.r, (s.o[1] - P[:, 1]) / s.r], 1)
    def _draw(s, q, fn):
        """วาดเฉพาะกรอบเล็กรอบรูป (ละเอียด 3 เท่า) -> ช่วงแถว ช่วงหลัก ความทึบ"""
        x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 2, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 3, (s.w, s.h)); k = 3; im = Image.new('L', (max(1, x1 - x0) * k, max(1, y1 - y0) * k)); fn(ImageDraw.Draw(im), lambda p: (A(p) - (x0, y0)) * k, k); return slice(y0, max(y1, y0 + 1)), slice(x0, max(x1, x0 + 1)), np.asarray(im.resize((max(1, x1 - x0), max(1, y1 - y0)), Image.BOX), np.float32) / 255
    def mask(s, P): q = s.px(P); return s._draw(q, lambda d, T, k: d.polygon([tuple(p) for p in T(q)], fill=255))
    def fill(s, P, col, ink=False):
        """ระบายพื้น; ลบเส้นหมึกที่อยู่ข้างใต้ (ใช้ทำประกายตา) หรือ ink=True = ถมหมึก"""
        i, j, m = s.mask(P)
        if ink: s.ink[i, j] |= m > .5
        else: s.rgb[i, j] = s.rgb[i, j] * (1 - m[..., None]) + A(col, np.float32) * m[..., None]; s.cov[i, j] = np.maximum(s.cov[i, j], m); s.ink[i, j] &= m <= .5
    def tint(s, P, col, k=1.):
        """ย้อมสีทับเฉพาะที่มีพื้นอยู่แล้ว"""
        i, j, m = s.mask(P); m = (m * k)[..., None]; s.rgb[i, j] = s.rgb[i, j] * (1 - m) + A(col, np.float32) * m
    def stroke(s, P, w):
        """เส้นหมึกปลายมน กว้าง w (ค่าเดียวหรือไล่ตามเส้น)"""
        P = A(P, float); w = np.interp(np.linspace(0, 1, len(P)), np.linspace(0, 1, len(np.atleast_1d(w))), np.atleast_1d(w)) / 2; q = s.px(P); r = w / s.r; t = np.gradient(q, axis=0); t /= np.maximum(np.linalg.norm(t, axis=1, keepdims=True), 1e-9); n = np.stack([-t[:, 1], t[:, 0]], 1) * r[:, None]; R = r.max()
        def fn(d, T, k):
            a, b, c = T(q + n), T(q - n), T(q)
            for i in range(len(q) - 1): d.polygon([tuple(a[i]), tuple(a[i + 1]), tuple(b[i + 1]), tuple(b[i])], fill=255)
            for p, z in zip(c, r * k): d.ellipse([p[0] - z, p[1] - z, p[0] + z, p[1] + z], fill=255)
        i, j, m = s._draw(np.concatenate([q - R, q + R]), fn); s.ink[i, j] |= m > .5
    def done(s): m = s.ink; s.d = nd.gaussian_filter((nd.distance_transform_edt(~m) - nd.distance_transform_edt(m)) * s.r, .7).astype(np.float32) if m.any() else np.full(m.shape, 1., np.float32); return s
    def at(s, x, y):
        """อ่านค่า ณ พิกัดเมตร -> สี, ความทึบ, ระยะจากเส้นหมึก"""
        c = [(s.o[1] - y) / s.r - .5, (x - s.o[0]) / s.r - .5]; f = lambda a, v: nd.map_coordinates(a, c, order=1, mode='constant', cval=v); return np.stack([f(s.rgb[..., i], 0) for i in range(3)], -1), f(s.cov, 0), f(s.d, 1.)


def raster(P, F, attr, w, h):
    """P (m,3,2) พิกัดพิกเซลของมุมสามเหลี่ยม (y ลง), F สามเหลี่ยม -> ค่าประจำพิกเซล (h,w,k), mask"""
    out = np.zeros((h, w, attr.shape[1]), np.float32); msk = np.zeros((h, w), bool); T = P - .5; lo, hi = np.floor(T.min(1)).astype(int), np.ceil(T.max(1)).astype(int); s = (hi - lo).max(1) + 1; a, b, c = T[:, 0], T[:, 1], T[:, 2]; d = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (c[:, 0] - a[:, 0]) * (b[:, 1] - a[:, 1]); prev = 0
    for k in (3, 6, 12, 24, 48, 96, 192, 1100):
        I = np.where((s > prev) & (s <= k) & (np.abs(d) > 1e-9))[0]; prev = k; g = np.stack(np.meshgrid(np.arange(k), np.arange(k), indexing='xy'), -1).reshape(-1, 2)
        for i in range(0, len(I), max(1, 2_000_000 // (k * k))):
            j = I[i:i + max(1, 2_000_000 // (k * k))]; q = lo[j][:, None] + g[None]; e = q - a[j][:, None]; x1, y1, x2, y2 = (b[j] - a[j]).T[0], (b[j] - a[j]).T[1], (c[j] - a[j]).T[0], (c[j] - a[j]).T[1]; u = (e[..., 0] * y2[:, None] - x2[:, None] * e[..., 1]) / d[j][:, None]; v = (x1[:, None] * e[..., 1] - e[..., 0] * y1[:, None]) / d[j][:, None]
            m = (u >= -.03) & (v >= -.03) & (u + v <= 1.03) & (q[..., 0] >= 0) & (q[..., 1] >= 0) & (q[..., 0] < w) & (q[..., 1] < h); r, z = np.nonzero(m)
            if len(r): U, V = u[r, z][:, None], v[r, z][:, None]; f = F[j[r]]; x, y = q[r, z].T; out[y, x] = attr[f[:, 0]] * (1 - U - V) + attr[f[:, 1]] * U + attr[f[:, 2]] * V; msk[y, x] = True
    return out, msk


class Sheet:
    """แผ่นลายหนึ่งแผ่น 1024 จุด: ลงทีละช่อง แล้วเติมขอบกันรอยตะเข็บ"""
    def __init__(s, n=1024): s.n = n; s.rgb = np.zeros((n, n, 3), np.float32); s.a = np.ones((n, n), np.float32); s.m = np.zeros((n, n), bool)
    def put(s, m, rgb, d):
        """m = ตำแหน่งที่ลง, rgb (k,3), d (k,) ระยะจากเส้นหมึกเป็นเมตร"""
        s.rgb[m] = rgb; s.a[m] = np.clip(.5 + d / (2 * REACH), 0, 1); s.m |= m
    def out(s):
        _, i = nd.distance_transform_edt(~s.m, return_indices=True); return np.clip(np.dstack([s.rgb[i[0], i[1]], s.a[i[0], i[1]] * 255]), 0, 255).round().astype(np.uint8)
