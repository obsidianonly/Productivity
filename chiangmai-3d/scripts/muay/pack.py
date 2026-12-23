"""เขียนข้อมูลเป็นไฟล์เดียว: 'MUY1' + ความยาวหัว + JSON + ตารางตัวเลข (บีบด้วย gzip)"""
import gzip, io, json, struct
import numpy as np


def write(path, meta, arrays):
    tab, blob, o = {}, [], 0
    for k, a in arrays.items():
        a = np.ascontiguousarray(a); b = a.tobytes(); tab[k] = [a.dtype.str.lstrip('<|=') if a.dtype.itemsize > 1 else a.dtype.kind + '1', o, int(a.size)]; blob.append(b + b'\0' * (-len(b) % 4)); o += len(blob[-1])
    h = json.dumps({**meta, 'arrays': tab}, ensure_ascii=False, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); raw = b'MUY1' + struct.pack('<I', len(h)) + h + b''.join(blob); f = io.BytesIO()
    with gzip.GzipFile(fileobj=f, mode='wb', compresslevel=9, mtime=0) as g: g.write(raw)
    open(path, 'wb').write(f.getvalue()); return len(raw), len(f.getvalue())


def quat(R):
    """เมทริกซ์หมุน (...,3,3) -> ควอเทอร์เนียน (x,y,z,w)"""
    R = np.asarray(R, float); m = R.reshape(-1, 3, 3); q = np.zeros((len(m), 4)); t = np.stack([m[:, 0, 0], m[:, 1, 1], m[:, 2, 2], m.trace(axis1=1, axis2=2)], 1); k = t.argmax(1)
    for i in range(3):
        s = k == i; j, l = (i + 1) % 3, (i + 2) % 3; M = m[s]; q[s, i] = 1 + M[:, i, i] - M[:, j, j] - M[:, l, l]; q[s, j] = M[:, j, i] + M[:, i, j]; q[s, l] = M[:, l, i] + M[:, i, l]; q[s, 3] = M[:, l, j] - M[:, j, l]
    s = k == 3; M = m[s]; q[s, 0] = M[:, 2, 1] - M[:, 1, 2]; q[s, 1] = M[:, 0, 2] - M[:, 2, 0]; q[s, 2] = M[:, 1, 0] - M[:, 0, 1]; q[s, 3] = 1 + M.trace(axis1=1, axis2=2)
    q /= np.linalg.norm(q, axis=1, keepdims=True); return q.reshape(*R.shape[:-2], 4)


def matrix(q):
    q = np.asarray(q, float); x, y, z, w = np.moveaxis(q / np.linalg.norm(q, axis=-1, keepdims=True), -1, 0)
    return np.stack([1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w), 2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w), 2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)], -1).reshape(*q.shape[:-1], 3, 3)


def tight(q):
    """ควอเทอร์เนียน -> 3 เลข int16 (v / (1+w)) คลาดเคลื่อนไม่เกิน 0.01 องศา"""
    q = np.where(q[..., 3:] < 0, -q, q); return np.round(q[..., :3] / (1 + q[..., 3:]) * 32767).astype('<i2')
