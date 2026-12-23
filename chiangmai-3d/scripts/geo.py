"""เครื่องมือกลาง: อ่าน OSM, แปลงพิกัด, ความสูงพื้นดิน และตัวเก็บเมช"""
import numpy as np
import shapely
from shapely import wkb
import pyarrow.parquet as pq
from pyproj import Transformer
import mapbox_earcut

import config as C

_T = Transformer.from_crs(4326, C.CRS_LOCAL, always_xy=True)


def to_local(geom):
    """ลองจิจูด/ละติจูด -> เมตร เทียบกับจุดกำเนิดของฉาก"""
    def f(c):
        e, n = _T.transform(c[:, 0], c[:, 1])
        return np.column_stack([e - C.ORIGIN_E, n - C.ORIGIN_N])
    return shapely.transform(geom, f)


def load_osm(layer):
    rows = pq.read_table(C.DATA / "osm" / f"cm_{layer}.parquet").to_pylist()
    for r in rows:
        r["g"] = to_local(shapely.force_2d(wkb.loads(r.pop("wkb"))))
    return rows


def polygons(g):
    """แตกเรขาคณิตใด ๆ ให้เหลือเฉพาะโพลิกอนเดี่ยว"""
    if g is None or g.is_empty:
        return []
    if g.geom_type == "Polygon":
        return [g]
    if hasattr(g, "geoms"):
        return [p for q in g.geoms for p in polygons(q)]
    return []


class Ground:
    """ผิวดินแบบเรียบ ใช้ร่วมกันทุกชั้น เพื่อให้ถนน น้ำ อาคาร วางบนระดับเดียวกัน"""

    def __init__(self, z, x0, y1, step):
        self.z, self.x0, self.y1, self.step = z, x0, y1, step

    def __call__(self, x, y):
        x, y = np.asarray(x, float), np.asarray(y, float)
        c = np.clip((x - self.x0) / self.step, 0, self.z.shape[1] - 1.001)
        r = np.clip((self.y1 - y) / self.step, 0, self.z.shape[0] - 1.001)
        c0, r0 = c.astype(int), r.astype(int)
        fc, fr = c - c0, r - r0
        z = self.z
        return ((z[r0, c0] * (1 - fc) + z[r0, c0 + 1] * fc) * (1 - fr)
                + (z[r0 + 1, c0] * (1 - fc) + z[r0 + 1, c0 + 1] * fc) * fr)


class MeshBuf:
    """เก็บจุด/หน้า/สี/UV แล้วบันทึกเป็น .npz ให้ Blender อ่านต่อ"""

    def __init__(self):
        self.v, self.loop, self.count = [], [], []
        self.mat, self.col, self.uv = [], [], []
        self.n = 0

    def add(self, verts, faces, mat=0, col=(1, 1, 1), uvs=None):
        """verts: (N,3), faces: รายการของดัชนีจุดในแต่ละหน้า, uvs: UV ต่อมุมของแต่ละหน้า"""
        self.v.append(np.asarray(verts, "f4").reshape(-1, 3))
        for i, f in enumerate(faces):
            self.loop.append(np.asarray(f, "i4") + self.n)
            self.count.append(len(f))
            self.mat.append(mat)
            self.col.append(col)
            self.uv.append(np.zeros((len(f), 2), "f4") if uvs is None else np.asarray(uvs[i], "f4"))
        self.n += len(self.v[-1])

    def add_tris(self, verts, tris, mat=0, col=(1, 1, 1)):
        """เพิ่มสามเหลี่ยมจำนวนมากในครั้งเดียว (ใช้กับพื้นดิน/ถนน)"""
        tris = np.asarray(tris, "i4").reshape(-1, 3)
        self.v.append(np.asarray(verts, "f4").reshape(-1, 3))
        self.loop.append(tris.ravel() + self.n)
        k = len(tris)
        self.count.extend([3] * k)
        self.mat.extend([mat] * k)
        self.col.extend([col] * k)
        self.uv.append(np.zeros((3 * k, 2), "f4"))
        self.n += len(self.v[-1])

    def save(self, path):
        cnt = np.asarray(self.count, "i4")
        np.savez_compressed(
            path, v=np.concatenate(self.v), loop=np.concatenate(self.loop),
            start=np.concatenate([[0], np.cumsum(cnt)[:-1]]).astype("i4"), count=cnt,
            mat=np.asarray(self.mat, "u1"), col=np.asarray(self.col, "f4"),
            uv=np.concatenate(self.uv))
        return len(cnt)


def triangulate(poly):
    """โพลิกอน (มีรูได้) -> จุด 2 มิติ + สามเหลี่ยม หันหน้าขึ้น"""
    rings = [np.asarray(poly.exterior.coords)[:-1, :2]] + [np.asarray(r.coords)[:-1, :2] for r in poly.interiors]
    pts = np.concatenate(rings)
    tri = mapbox_earcut.triangulate_float64(pts, np.cumsum([len(r) for r in rings]).astype("u4")).reshape(-1, 3)
    a, b, c = pts[tri[:, 0]], pts[tri[:, 1]], pts[tri[:, 2]]
    cross = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
    tri[cross < 0] = tri[cross < 0][:, ::-1]
    return pts, tri


def tile_clip(geom, bounds, cell):
    """ตัดเรขาคณิตขนาดใหญ่เป็นช่องตาราง เพื่อให้ทาบตามผิวดินได้พอดี"""
    x0, y0, x1, y1 = bounds
    out = []
    big = cell * 10
    for bx in np.arange(x0, x1, big):
        for by in np.arange(y0, y1, big):
            g = shapely.clip_by_rect(geom, bx, by, min(bx + big, x1), min(by + big, y1))
            if g.is_empty:
                continue
            for cx in np.arange(bx, min(bx + big, x1), cell):
                for cy in np.arange(by, min(by + big, y1), cell):
                    h = shapely.clip_by_rect(g, cx, cy, min(cx + cell, x1), min(cy + cell, y1))
                    for p in polygons(h):
                        if p.area > 1e-3:
                            out.append(p)
    return out
