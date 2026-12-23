"""ขั้นที่ 11: ปั้นรถของเกมด้วย Blender: รถแดง (สองแถว) เก๋ง กระบะ มอเตอร์ไซค์ ตุ๊กตุ๊ก และรถเข็นขายของ

ใช้งาน:  python 11_game_vehicles.py [ชื่อ ...]
ผลลัพธ์: game/data/vehicles.json   แถวละ [ชื่อ, แบบใกล้/ไกล, จุด (มม.), ทิศผิว, [สี, ความมืดซอก], สามเหลี่ยม]
"""
import json
import math
import sys
from concurrent.futures import ProcessPoolExecutor

import numpy as np

import config as C

OUT = C.HERE / "game" / "data" / "vehicles.json"
# ในสคริปต์: x = ขวา, y = หน้ารถ, z = ขึ้น (เมตร) ตอนส่งออกแปลงเป็นแกนของเกม
PAINT, GLASS, BLACK, METAL, LAMP, TAIL, SEAT, CREAM, YELLOW, ACCENT = range(10)


class Model:
    def __init__(self):
        import bpy
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.bpy, self.parts = bpy, []

    def add(self, v, f, col, bevel=0., seg=1, cuts=(), mirror=False, sub=0, ang=30):
        """ผิวหนึ่งชิ้น: ลบมุม เจาะช่องล้อ แล้วเก็บเป็นสามเหลี่ยม"""
        bpy = self.bpy
        me = bpy.data.meshes.new("m")
        me.from_pydata([tuple(p) for p in v], [], [tuple(q) for q in f])
        me.validate()
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        ob = bpy.data.objects.new("m", me)
        bpy.context.scene.collection.objects.link(ob)
        if mirror:
            k = ob.modifiers.new("x", "MIRROR")
            k.use_clip, k.merge_threshold = True, .001
        if sub:
            k = ob.modifiers.new("s", "SUBSURF")
            k.levels = k.render_levels = sub
        if bevel:
            k = ob.modifiers.new("b", "BEVEL")
            k.width, k.segments, k.limit_method, k.angle_limit = bevel, seg, "ANGLE", math.radians(ang)
        for (cx, cy, cz, r, d) in cuts:
            cv, cf = cyl(cx, cy, cz, r, d, 14)
            cm = bpy.data.meshes.new("c")
            cm.from_pydata(cv, [], cf)
            co = bpy.data.objects.new("c", cm)
            bpy.context.scene.collection.objects.link(co)
            co.hide_render = True
            k = ob.modifiers.new("cut", "BOOLEAN")
            k.object, k.operation, k.solver = co, "DIFFERENCE", "EXACT"
        e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        e.calc_loop_triangles()
        V = np.array([q.co[:] for q in e.vertices])
        F = np.array([t.vertices[:] for t in e.loop_triangles])
        n0 = len(V)
        if cuts and len(F) == 0:
            raise RuntimeError("เจาะช่องไม่สำเร็จ")
        self.parts.append((V, F, col))
        for o in list(bpy.data.objects):
            bpy.data.objects.remove(o)
        return n0

    # ---- ทรงสำเร็จรูป
    def box(self, x0, x1, y0, y1, z0, z1, col, bevel=.0, seg=1, both=False, taper=None):
        for s in ((1, -1) if both else (1,)):
            a, b = sorted((x0 * s, x1 * s))
            v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (a, b)]
            if taper:                                                        # (ย่อด้านบน x, หน้า, หลัง)
                m = (a + b) / 2
                v = [((m + (x - m) * (taper[0] if z == z1 else 1)), y - (taper[1] if z == z1 and y == y1 else 0) + (taper[2] if z == z1 and y == y0 else 0), z) for x, y, z in v]
            self.add(v, [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)], col, bevel, seg)

    def prism(self, prof, x0, x1, col, bevel=0., seg=1, both=False, inset=None, cuts=()):
        """ยืดหน้าตัดด้านข้าง (y,z) ไปตามความกว้าง; inset = บีบขอบบนเข้าเมื่อสูงกว่า z ที่กำหนด [(z, ระยะ)]"""
        n = len(prof)
        shift = lambda z: 0 if not inset else np.interp(z, [q[0] for q in inset], [q[1] for q in inset])
        for s in ((1, -1) if both else (1,)):
            v = [(x * s - math.copysign(shift(z), x * s) if inset else x * s, y, z) for x in (x0, x1) for y, z in prof]
            f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
            self.add(v, f, col, bevel, seg, cuts)

    def tube(self, pts, r, col, n=6, both=False, r1=None):
        for s in ((1, -1) if both else (1,)):
            P = [np.array((p[0] * s, p[1], p[2]), float) for p in pts]
            v, f = [], []
            for i, p in enumerate(P):
                d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]
                d /= np.linalg.norm(d)
                u = np.cross(d, (0, 0, 1) if abs(d[2]) < .9 else (0, 1, 0))
                u /= np.linalg.norm(u)
                w = np.cross(d, u)
                q = r if r1 is None else r + (r1 - r) * i / (len(P) - 1)
                v += [tuple(p + (u * math.cos(a) + w * math.sin(a)) * q) for a in np.arange(n) * 2 * math.pi / n]
            for i in range(len(P) - 1):
                f += [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for k in range(n)]
            f += [tuple(range(n))[::-1], tuple(range((len(P) - 1) * n, len(P) * n))]
            self.add(v, f, col)

    def quad(self, a, b, c, d, col, both=False):
        """แผ่นบางสองหน้า (กระจก ป้าย)"""
        for s in ((1, -1) if both else (1,)):
            q = [np.array((p[0] * s, p[1], p[2]), float) for p in (a, b, c, d)]
            n = np.cross(q[1] - q[0], q[3] - q[0])
            n = n / np.linalg.norm(n) * .004
            self.add([tuple(p + n) for p in q] + [tuple(p - n) for p in q], [(0, 1, 2, 3), (7, 6, 5, 4), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)], col)

    def wheel(self, x, y, r, w, n=16, spokes=False):
        for s in (1, -1) if x else (1,):
            v, f = cyl(x * s, y, r, r, w, n)
            self.add(v, f, BLACK, r * .10, 1, ang=60)
            for k in (1, -1) if not x else (s,):
                v, f = cyl(x * s + k * w * .46, y, r, r * .62, w * .12, max(8, n - 4))
                self.add(v, f, METAL)
                v, f = cyl(x * s + k * w * .52, y, r, r * .16, w * .10, 6)
                self.add(v, f, BLACK)

    def lathe(self, prof, x, y, col, n=12, cols=None):
        for i in range(len(prof) - 1):
            (r0, z0), (r1, z1) = prof[i], prof[i + 1]
            for k in range(n) if cols else (None,):
                ks = range(n) if k is None else (k,)
                v, f = [], []
                for j in ks:
                    a, b = j * 2 * math.pi / n, (j + 1) * 2 * math.pi / n
                    o = len(v)
                    v += [(x + math.cos(a) * r0, y + math.sin(a) * r0, z0), (x + math.cos(b) * r0, y + math.sin(b) * r0, z0), (x + math.cos(b) * r1, y + math.sin(b) * r1, z1), (x + math.cos(a) * r1, y + math.sin(a) * r1, z1)]
                    f.append((o, o + 1, o + 2, o + 3) if r0 > 1e-4 and r1 > 1e-4 else (o, o + 1, o + 2) if r0 > 1e-4 else (o, o + 2, o + 3))
                if k is None:
                    self.add(v, f, col)
                    continue
                q = [np.array(v[t]) for t in f[0]]                                           # ผ้าร่มทีละกลีบ: แผ่นบางสองหน้า เห็นทั้งจากบนและล่าง
                w = np.cross(q[1] - q[0], q[-1] - q[0])
                w, e = w / np.linalg.norm(w) * .005, len(q)
                self.add([tuple(p + w) for p in q] + [tuple(p - w) for p in q], [tuple(range(e)), tuple(range(2 * e - 1, e - 1, -1))] + [(t, (t + 1) % e, e + (t + 1) % e, e + t) for t in range(e)], cols[k % len(cols)])


def cyl(x, y, z, r, w, n):
    a = np.arange(n) * 2 * math.pi / n
    v = [(x + s * w / 2, y + r * math.cos(t), z + r * math.sin(t)) for s in (-1, 1) for t in a]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    return v, f


# ---------------------------------------------------------------- รถแต่ละแบบ
def cab(m, w=.86, back=-.42, col=PAINT):
    """หัวกระบะ: ใช้ร่วมกันทั้งรถแดงและกระบะ"""
    arch = [(s * w, 1.52, .36, .43, .62) for s in (1, -1)]
    m.prism([(2.42, .36), (2.50, .52), (2.50, .84), (2.40, .97), (1.38, 1.08), (back, 1.08), (back, .38), (.98, .34), (2.0, .34)], -w, w, col, .055, 2, cuts=arch)
    top = [(1.36, 1.05), (.70, 1.66), (.52, 1.71), (back + .10, 1.70), (back + .01, 1.60), (back, 1.05)]
    m.prism(top, -w + .03, w - .03, col, .035, 1, inset=[(1.05, 0), (1.71, .13)])
    q = lambda y, z, o=.012: (w - .03 - np.interp(z, [1.05, 1.71], [0, .13]) + o, y, z)
    m.quad(q(1.10, 1.11), q(.36, 1.11), q(.36, 1.60), q(.66, 1.60), GLASS, True)
    m.quad(q(.28, 1.11), q(back + .12, 1.11), q(back + .14, 1.60), q(.28, 1.60), GLASS, True)
    f = lambda x, t: (x * (1 - .13 * t), 1.36 - .66 * t + .012, 1.05 + .61 * t + .014)
    m.quad(f(-.76, .08), f(.76, .08), f(.74, .93), f(-.74, .93), GLASS)
    m.box(-.70, .70, 2.485, 2.53, .60, .82, BLACK, .015)
    m.box(-w - .01, w + .01, 2.42, 2.56, .36, .52, METAL, .03)
    m.box(.56, .80, 2.46, 2.525, .66, .84, LAMP, .02, both=True)
    m.box(.80, .87, 2.36, 2.48, .67, .82, YELLOW, .015, both=True)
    m.box(-.17, .17, 2.555, 2.572, .39, .49, CREAM)
    m.box(w + .04, w + .20, 1.02, 1.10, 1.10, 1.26, BLACK, .02, both=True)
    m.tube([(w - .02, 1.04, 1.10), (w + .10, 1.06, 1.16)], .015, BLACK, 5, True)
    m.box(w - .005, w + .012, .02, .20, .90, .94, METAL, both=True)
    m.box(-w + .12, w - .12, back + .02, 2.3, .28, .40, BLACK)


def songthaew():
    m = Model()
    cab(m)
    w, y0, y1 = .88, -2.42, -.40
    arch = [(s * w, -1.42, .36, .43, .5) for s in (1, -1)]
    m.prism([(y1, .46), (y1, 1.16), (y0, 1.16), (y0, .46), (-1.9, .40), (-.9, .40)], w - .05, w, PAINT, .012, both=True, cuts=[])
    m.box(-w, w, y0, y1, .58, .64, BLACK)
    m.box(-w + .02, w - .02, y1 - .03, y1 + .02, .60, 1.98, PAINT, .01)
    m.quad((-.5, y1 - .035, 1.22), (.5, y1 - .035, 1.22), (.5, y1 - .035, 1.62), (-.5, y1 - .035, 1.62), GLASS)
    for y in (y1 - .03, -1.06, -1.74, y0 + .03):
        m.box(w - .05, w - .003, y - .035, y + .035, 1.14, 1.98, PAINT, .008, both=True)
    m.box(w - .045, w - .008, y0, y1, 1.86, 1.98, PAINT, both=True)
    m.prism([(y0 - .10, 1.97), (y0 - .10, 2.02), (y0 + .06, 2.09), (.30, 2.09), (.52, 2.03), (.56, 1.97)], -w - .02, w + .02, PAINT, .035, 2)
    m.box(-.44, .44, .16, .24, 2.08, 2.26, CREAM, .02)
    m.box(-.34, .34, .235, .246, 2.12, 2.22, PAINT)
    m.box(.40, .82, y0 + .08, y1 - .08, .98, 1.06, SEAT, .03, both=True)
    m.box(.42, .80, y0 + .10, y1 - .10, .64, .98, BLACK, both=True)
    m.box(.76, .83, y0 + .08, y1 - .08, 1.18, 1.42, SEAT, .02, both=True)
    m.box(-.62, .62, y0 - .36, y0 - .02, .42, .47, METAL, .012)
    m.tube([(.60, y0 - .02, .62), (.60, y0 - .20, .50), (.60, y0 - .20, .44)], .02, METAL, 5, True)
    m.tube([(.50, y0 - .02, .66), (.50, y0 - .10, .95), (.50, y0 - .10, 1.75), (.50, y0 - .02, 1.95)], .017, METAL, 6, True)
    m.tube([(.28, y0 + .1, 1.90), (.28, y1 - .1, 1.90)], .014, METAL, 5, True)
    m.box(.66, .86, y0 - .025, y0 + .01, .70, .98, TAIL, .012, both=True)
    m.box(-.18, .18, y0 - .37, y0 - .355, .40, .50, CREAM)
    m.wheel(.74, 1.52, .36, .22)
    m.wheel(.74, -1.42, .36, .22)
    return m


def pickup():
    m = Model()
    cab(m)
    w, y0, y1 = .87, -2.40, -.44
    m.prism([(y1, .44), (y1, 1.10), (y0, 1.10), (y0, .50), (-1.95, .40), (-.9, .38)], w - .07, w, PAINT, .02, both=True)
    m.box(-w + .02, w - .02, y0 - .02, y0 + .05, .56, 1.10, PAINT, .02)
    m.box(-w, w, y0, y1, .60, .68, BLACK)
    m.box(-w + .02, w - .02, y1 - .02, y1 + .04, .56, 1.12, PAINT, .01)
    m.box(-w, w, y0 - .16, y0 - .03, .40, .54, METAL, .03)
    m.box(.70, .87, y0 - .03, y0 + .02, .74, 1.04, TAIL, .012, both=True)
    m.box(-.17, .17, y0 - .035, y0 - .02, .74, .84, CREAM)
    m.wheel(.74, 1.52, .36, .22)
    m.wheel(.74, -1.42, .36, .22)
    return m


def sedan():
    m = Model()
    w = .85
    arch = [(s * w, y, .32, .385, .56) for s in (1, -1) for y in (1.28, -1.22)]
    m.prism([(2.02, .26), (2.10, .46), (2.06, .68), (1.88, .77), (.98, .90), (-1.36, .94), (-1.86, .92), (-1.98, .72), (-1.96, .34), (-1.80, .24)], -w, w, PAINT, .07, 2, cuts=arch)
    top = [(1.02, .87), (.30, 1.40), (-.02, 1.47), (-.86, 1.45), (-1.24, 1.32), (-1.74, .91)]
    ins = [(.90, .015), (1.47, .17)]
    m.prism(top, -w + .03, w - .03, PAINT, .05, 2, inset=ins)
    q = lambda y, z, o=.014: (w - .03 - np.interp(z, [.90, 1.47], [.015, .17]) + o, y, z)
    m.quad(q(.80, .95), q(-.30, .95), q(-.30, 1.38), q(.24, 1.36), GLASS, True)
    m.quad(q(-.37, .95), q(-1.40, .95), q(-1.10, 1.32), q(-.37, 1.38), GLASS, True)
    f = lambda x, t: (x * (1 - .16 * t), 1.02 - .72 * t + .014, .87 + .53 * t + .016)
    m.quad(f(-.76, .10), f(.76, .10), f(.74, .92), f(-.74, .92), GLASS)
    b = lambda x, t: (x * (1 - .14 * t), -1.74 + .50 * t - .012, .91 + .41 * t + .014)
    m.quad(b(-.72, .12), b(.72, .12), b(.70, .90), b(-.70, .90), GLASS)
    m.box(.50, .80, 1.94, 2.075, .56, .69, LAMP, .03, both=True)
    m.box(-.42, .42, 2.05, 2.105, .40, .54, BLACK, .015)
    m.box(.52, .82, -1.985, -1.90, .66, .82, TAIL, .03, both=True)
    m.box(-.17, .17, 2.10, 2.115, .42, .52, CREAM)
    m.box(-.17, .17, -1.995, -1.98, .56, .66, CREAM)
    m.box(w, w + .15, .66, .76, .92, 1.03, PAINT, .025, both=True)
    m.box(w - .012, w + .008, -.16, .02, .80, .83, METAL, both=True)
    m.box(w - .012, w + .008, -1.02, -.86, .81, .84, METAL, both=True)
    m.box(-w + .10, w - .10, -1.85, 1.95, .20, .30, BLACK)
    m.wheel(.745, 1.28, .32, .20)
    m.wheel(.745, -1.22, .32, .20)
    return m


def bike():
    """มอเตอร์ไซค์ทรงสกูตเตอร์/ครอบครัว"""
    m = Model()
    m.wheel(0, .64, .275, .085, 16)
    m.wheel(0, -.60, .275, .10, 16)
    m.prism([(.50, .56), (.62, .62), (.56, .98), (.46, 1.00), (.36, .62), (.30, .36), (.38, .30)], -.17, .17, PAINT, .05, 2, inset=[(.3, .04), (.7, 0), (1.0, .06)])      # บังลม
    m.box(-.15, .15, -.20, .36, .27, .33, BLACK, .02)
    m.prism([(-.12, .32), (-.10, .62), (-.30, .74), (-.86, .80), (-.98, .74), (-.86, .56), (-.52, .40), (-.42, .32)], -.145, .145, PAINT, .045, 2, inset=[(.3, .02), (.6, 0), (.8, .03)])  # ตัวถังหลัง
    m.prism([(-.06, .68), (-.10, .74), (-.42, .79), (-.92, .84), (-.94, .79), (-.40, .70)], -.13, .13, SEAT, .03, 2)
    m.prism([(.60, .54), (.86, .46), (.92, .50), (.66, .60), (.44, .58), (.42, .53)], -.065, .065, PAINT, .02)                                           # บังโคลนหน้า
    m.box(-.05, .05, -.96, -.72, .44, .50, BLACK, .01)
    m.box(-.09, .09, -1.02, -.955, .66, .75, TAIL, .015)
    m.box(-.09, .09, -1.04, -1.02, .44, .58, CREAM)
    m.tube([(.055, .64, .275), (.055, .47, .86)], .024, METAL, 6, True)
    m.tube([(-.33, .28, 1.02), (-.16, .40, 1.03), (.16, .40, 1.03), (.33, .28, 1.02)], .014, BLACK, 5)
    m.tube([(.33, .28, 1.02), (.27, .32, 1.025)], .021, BLACK, 6, True)
    m.box(-.13, .13, .36, .54, .94, 1.08, PAINT, .045, 2)
    m.box(-.085, .085, .52, .555, .96, 1.05, LAMP, .02)
    m.tube([(.20, .38, 1.04), (.24, .36, 1.22)], .007, METAL, 4, True)
    m.box(.19, .30, .345, .362, 1.20, 1.28, BLACK, .012, both=True)
    m.prism([(-.46, .26), (-.44, .34), (-1.0, .43), (-1.02, .34)], .10, .165, METAL, .02)
    m.box(-.09, .09, -.44, .06, .20, .40, BLACK, .03)
    m.tube([(-.07, -.02, .24), (-.17, -.06, .02)], .010, METAL, 4)
    return m


def tuktuk():
    m = Model()
    m.wheel(0, 1.18, .24, .12, 14)
    m.wheel(.58, -.86, .26, .15, 14)
    m.prism([(1.36, .52), (1.42, .72), (1.30, 1.02), (1.06, 1.06), (.92, .46), (1.02, .34)], -.33, .33, PAINT, .06, 2, inset=[(.34, .02), (.7, 0), (1.06, .05)])
    m.box(-.10, .10, 1.36, 1.44, .72, .88, LAMP, .03)
    m.prism([(.96, .30), (.96, .40), (-.30, .40), (-.36, .78), (-1.30, .84), (-1.36, .40), (-1.0, .30)], .60, .66, PAINT, .02, both=True)
    m.box(-.64, .64, -1.34, .98, .30, .38, BLACK)
    m.box(-.64, .64, -1.38, -1.28, .38, .92, PAINT, .03)
    m.box(-.30, .30, .16, .52, .66, .74, SEAT, .03)
    m.box(-.26, .26, .20, .48, .38, .66, BLACK)
    m.box(-.58, .58, -1.02, -.46, .62, .74, SEAT, .04)
    m.box(-.58, .58, -1.18, -1.04, .72, 1.22, SEAT, .04)
    m.box(-.56, .56, -1.0, -.48, .38, .62, BLACK)
    for y, z in ((1.02, 1.0), (-.36, .74), (-1.30, .84)):
        m.tube([(.60, y, z), (.61, y - (.10 if y > 0 else 0), 1.72)], .022, METAL, 6, True)
    m.prism([(1.10, 1.70), (1.06, 1.76), (.60, 1.84), (-1.20, 1.84), (-1.46, 1.74), (-1.46, 1.70)], -.70, .70, ACCENT, .03, 2)
    m.quad((-.52, 1.06, 1.06), (.52, 1.06, 1.06), (.54, .96, 1.60), (-.54, .96, 1.60), GLASS)
    m.tube([(-.30, .80, 1.02), (0, .92, 1.0), (.30, .80, 1.02)], .016, BLACK, 5)
    m.tube([(0, 1.18, .30), (0, 1.0, .95)], .03, METAL, 6)
    m.box(.48, .62, -1.40, -1.36, .60, .78, TAIL, .012, both=True)
    m.box(-.16, .16, -1.40, -1.38, .50, .62, CREAM)
    m.box(-.44, .44, .92, .98, 1.84, 1.98, YELLOW, .02)
    return m


def cart():
    """รถเข็นขายของ มีร่มคันใหญ่"""
    m = Model()
    m.box(-.42, .42, -.72, .72, .52, .92, METAL, .02)
    m.box(-.46, .46, -.78, .78, .92, .96, METAL, .01)
    m.box(-.43, .43, -.60, .60, .60, .84, PAINT, .005)
    m.box(-.30, .34, -.66, .10, .97, 1.30, GLASS, .01)
    m.box(-.32, .36, -.68, .12, 1.30, 1.33, METAL)
    for k, (c, y) in enumerate(((ACCENT, -.52), (YELLOW, -.34), (TAIL, -.16), (YELLOW, .02))):
        m.box(-.22, .26, y - .06, y + .06, .99, 1.06 + .04 * (k % 2), c, .02)
    m.lathe([(.17, .96), (.17, 1.14), (.15, 1.15), (0, 1.17)], .02, .42, METAL, 12)
    m.wheel(.40, -.36, .22, .05, 14)
    m.tube([(.34, .56, .52), (.34, .56, .02)], .02, BLACK, 5, True)
    m.tube([(.36, -.76, .90), (.36, -1.05, .96), (-.36, -1.05, .96), (-.36, -.76, .90)], .016, METAL, 5)
    m.tube([(-.36, .30, .5), (-.36, .30, 2.45)], .018, METAL, 6)
    m.lathe([(1.28, 2.06), (1.30, 2.10), (.75, 2.34), (.10, 2.50), (0, 2.54)], -.30, .24, PAINT, 12, (PAINT, CREAM))
    return m


KIND = {"songthaew": songthaew, "sedan": sedan, "pickup": pickup, "bike": bike, "tuktuk": tuktuk, "cart": cart}
FAR = {"songthaew": .22, "sedan": .22, "pickup": .22, "bike": .13, "tuktuk": .22, "cart": .3}


def shade(V, F, K):
    """ทิศผิวแบบเรียบเฉพาะมุมไม่คม + ความมืดในซอก แล้วรวมจุดซ้ำ"""
    from mathutils import Vector
    from mathutils.bvhtree import BVHTree
    tri = V[F]
    fn = np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0])
    ar = np.linalg.norm(fn, axis=1)
    ok = ar > 1e-9
    F, K, fn, ar = F[ok], K[ok], fn[ok], ar[ok]
    un = fn / ar[:, None]
    around = {}
    key = np.round(V * 2000).astype(int)
    ids = {}
    vid = np.array([ids.setdefault(tuple(k), len(ids)) for k in key])
    for t, f in enumerate(F):
        for c in f:
            around.setdefault((vid[c], K[t]), []).append(t)
    out, pos, nor, col, idx = {}, [], [], [], []
    for t, f in enumerate(F):
        for c in f:
            near = around[(vid[c], K[t])]
            n = sum((fn[q] for q in near if un[q] @ un[t] > .78), np.zeros(3))
            n = n / (np.linalg.norm(n) or 1)
            k = (vid[c], K[t], *np.round(n * 24).astype(int))
            if k not in out:
                out[k] = len(pos)
                pos.append(V[c]), nor.append(n), col.append(K[t])
            idx.append(out[k])
    tree = BVHTree.FromPolygons([tuple(p) for p in V], [tuple(map(int, f)) for f in F])
    g = np.arange(26) + .5
    ph, th = np.arccos(1 - 2 * g / 26), g * 2.39996
    dirs = np.column_stack([np.cos(th) * np.sin(ph), np.sin(th) * np.sin(ph), np.cos(ph)])
    ao = []
    for p, n in zip(pos, nor):
        o, hit, tot = Vector(p + n * .012), 0., 0.
        for d in dirs:
            w = d @ n
            if w <= .08:
                continue
            tot += w
            q = tree.ray_cast(o, Vector(d), .9)
            r = q[3]
            if r is not None:
                hit += w * (1 - (r / .9) ** .5 * .8)
            elif d[2] < -.05 and p[2] < .8:                                            # พื้นถนนบังแสงจากข้างล่าง
                hit += w * max(0, .55 - p[2] * .5)
        ao.append(max(.12, 1 - hit / max(tot, 1e-6)))
    return np.array(pos), np.array(nor), np.array(col), np.array(ao), np.array(idx)


def make(name):
    m = KIND[name]()
    V, F, K, b = [], [], [], 0
    for v, f, c in m.parts:
        V.append(v), F.append(f + b), K.append(np.full(len(f), c))
        b += len(v)
    V, F, K = np.concatenate(V), np.concatenate(F), np.concatenate(K)
    rows = []
    for lod in (0, 1):
        if lod:
            import bpy
            v2, f2, k2, b = [], [], [], 0
            for v, f, c in m.parts:
                size = np.ptp(v, axis=0)
                if size.max() < .22 or np.sort(size)[1] < .05:
                    continue
                me = bpy.data.meshes.new("m")
                me.from_pydata(v.tolist(), [], f.tolist())
                ob = bpy.data.objects.new("m", me)
                bpy.context.scene.collection.objects.link(ob)
                d = ob.modifiers.new("d", "DECIMATE")
                d.ratio = max(FAR[name], min(1, 12 / len(f)))
                e = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
                e.calc_loop_triangles()
                if len(e.loop_triangles):
                    v2.append(np.array([q.co[:] for q in e.vertices])), f2.append(np.array([t.vertices[:] for t in e.loop_triangles]) + b), k2.append(np.full(len(e.loop_triangles), c))
                    b += len(v2[-1])
                bpy.data.objects.remove(ob)
            V, F, K = np.concatenate(v2), np.concatenate(f2), np.concatenate(k2)
        p, n, c, a, i = shade(V, F, K)
        g = lambda q: np.column_stack([-q[:, 0], q[:, 2], q[:, 1]])                        # แกน Blender -> แกนเกม
        rows.append([name, lod, np.round(g(p) * 1000).astype(int).ravel().tolist(), np.round(g(n) * 126).astype(int).ravel().tolist(), np.column_stack([c, np.round(a * 255)]).astype(int).ravel().tolist(), i.tolist()])
        print("  %-10s แบบ%s  %5d จุด %5d สามเหลี่ยม" % (name, "ไกล" if lod else "ใกล้", len(p), len(i) // 3), flush=True)
    return rows


if __name__ == "__main__":
    names = sys.argv[1:] or list(KIND)
    old = {}
    if OUT.exists():
        for r in json.loads(OUT.read_text(encoding="utf-8")):
            old.setdefault(r[0], []).append(r)
    with ProcessPoolExecutor(4) as ex:
        for n, r in zip(names, ex.map(make, names)):
            old[n] = r
    OUT.write_text("[\n" + ",\n".join(json.dumps(r, separators=(",", ":")) for n in KIND if n in old for r in old[n]) + "\n]\n", encoding="utf-8")
    print("  vehicles.json %.0f KB" % (OUT.stat().st_size / 1000))
