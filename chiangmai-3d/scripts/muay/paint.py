"""วาดลายผิว: กระจายค่าประจำจุดลงแผ่นลาย เติมขอบ ถอดความสูงจากแผ่นนูน และรวมแผ่น"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd


def raster(uv, F, attr, w, h):
    """uv (n,2) 0-1 มุมล่างซ้าย, F สามเหลี่ยม, attr (n,k) -> (h,w,k), mask"""
    p = np.stack([uv[:, 0] * w - .5, (1 - uv[:, 1]) * h - .5], 1); out = np.zeros((h, w, attr.shape[1]), np.float32); msk = np.zeros((h, w), bool)
    for t in F:
        a, b, c = p[t]; lo = np.maximum(np.floor(np.minimum(np.minimum(a, b), c)).astype(int), 0); hi = np.minimum(np.ceil(np.maximum(np.maximum(a, b), c)).astype(int), (w - 1, h - 1))
        if (hi < lo).any(): continue
        d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1), np.arange(lo[1], hi[1] + 1)); u = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / d; v = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / d; k = (u >= -.02) & (v >= -.02) & (u + v <= 1.02)
        if not k.any(): continue
        x, y, u, v = x[k], y[k], u[k, None], v[k, None]; out[y, x] = attr[t[0]] * (1 - u - v) + attr[t[1]] * u + attr[t[2]] * v; msk[y, x] = True
    return out, msk


def grow(im, msk, r=24):
    """เติมสีออกนอกขอบชิ้นลาย กันรอยตะเข็บตอนย่อภาพ"""
    d, i = nd.distance_transform_edt(~msk, return_indices=True); q = im[i[0], i[1]]; far = d > r; q[far] = im[msk].mean(0); return q


def height(nrm, k=1.):
    """แผ่นนูนแบบทิศผิว -> ความสูง (อินทิเกรตด้วยฟูริเยร์) คืนค่าช่วงราว -1..1"""
    n = np.asarray(nrm.convert('RGB'), np.float32) / 127.5 - 1; gx, gy = -n[..., 0] / np.maximum(n[..., 2], .2), n[..., 1] / np.maximum(n[..., 2], .2); H, W = gx.shape; u = np.fft.fftfreq(W)[None] * 2j * np.pi; v = np.fft.fftfreq(H)[:, None] * 2j * np.pi
    q = -(u * u + v * v); q[0, 0] = 1; z = np.real(np.fft.ifft2((np.fft.fft2(gx) * -u + np.fft.fft2(gy) * -v) / np.where(q == 0, 1, q))).astype(np.float32); z -= nd.gaussian_filter(z, 24 * W / 1024); s = np.percentile(np.abs(z), 99) + 1e-6; return np.clip(z / s * k, -1, 1)


def bump(gray, s=2., wide=20, k=1.):
    """ความนูนประมาณจากความเข้มภาพ (ผิว รอยพับ รูขุมขน)"""
    g = np.asarray(gray, np.float32); z = nd.gaussian_filter(g, s * .4) - nd.gaussian_filter(g, wide); return np.clip(z / (np.percentile(np.abs(z), 98) + 1e-6) * k, -1, 1)


def load(path, size=None, box=None):
    im = Image.open(path).convert('RGB')
    if box: im = im.crop(tuple(int(round(b * s)) for b, s in zip(box, (im.width, im.height, im.width, im.height))))
    return np.asarray(im.resize((size, size) if np.isscalar(size) else size, Image.LANCZOS) if size else im, np.float32)


def layer(rgb, h=None, alpha=None):
    """รวมสีกับความสูง (หรือความทึบ) เป็นแผ่น RGBA uint8"""
    a = np.full(rgb.shape[:2], 128., np.float32) if h is None else 128 + h * 100
    if alpha is not None: a = alpha
    return np.clip(np.dstack([rgb, a]), 0, 255).round().astype(np.uint8)


def heal(im, boxes, src):
    """ลบตรา: คัดลอกผ้าสะอาดจาก src มาทับในวงรี boxes = [(cx,cy,rx,ry)] src = (dx,dy) หน่วยสัดส่วนภาพ"""
    H, W = im.shape[:2]; out = im.copy()
    for (cx, cy, rx, ry), (dx, dy) in zip(boxes, src):
        y, x = np.mgrid[0:H, 0:W]; d = np.hypot((x / W - cx) / rx, (y / H - cy) / ry); m = np.clip((1.12 - d) / .12, 0, 1)[..., None]; s = np.roll(im, (-int(dy * H), -int(dx * W)), (0, 1)); lo = nd.gaussian_filter(im, (30, 30, 0)); k = d < 1.1
        out = out * (1 - m) + s * m
    return out
