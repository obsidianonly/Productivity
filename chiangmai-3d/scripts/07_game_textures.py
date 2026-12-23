"""ขั้นที่ 7: ทำผิวอาคาร/หลังคา/พื้นสำหรับเกม ด้วยการสร้างหุ่นจำลอง 3 มิติใน Blender แล้วถ่ายภาพตรงหน้า

ใช้งาน:  python 07_game_textures.py [ชื่อแผ่น ...]     (ไม่ใส่ชื่อ = ทำทุกแผ่น ราว 5 นาที)
ผลลัพธ์: build/tiles/*.png (สี + ช่องความโปร่งที่ใช้บอกว่าตรงไหนย้อมสีผนังได้ / ตรงไหนเป็นกระจก)

แผ่นผนัง 1 แผ่น = กว้าง 4.0 ม. สูง 3.3 ม. (1 ช่องตึก x 1 ชั้น) ออกแบบเองทั้งหมด ไม่ได้ใช้ภาพถ่ายของใคร
"""
import math
import random
import sys
import time

import bpy                                                  # ต้องโหลดก่อน bmesh
import bmesh
import numpy as np

import config as C

OUT = C.BUILD / "tiles"
W, H = 4.0, 3.3
PX = 512
PAINT, NONE, GLASS = 1.0, 0.5, 0.0


# ------------------------------------------------------------------ วัสดุ
class Mats:
    def __init__(self):
        self.all = {}

    def get(self, name, col, kind=NONE, noise=0.10, scale=3.0, grain=0.0, bump=0.0, emit=0.0, rough=0.8, streak=0.0, clear=False):
        if name in self.all:
            return self.all[name][0]
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        N, L = m.node_tree.nodes, m.node_tree.links
        N.clear()
        out = N.new("ShaderNodeOutputMaterial")
        if emit:
            e = N.new("ShaderNodeEmission")
            e.inputs[0].default_value = (*col, 1)
            e.inputs[1].default_value = emit
            L.new(e.outputs[0], out.inputs[0])
        elif clear:
            t = N.new("ShaderNodeBsdfTransparent")
            t.inputs[0].default_value = (*col, 1)
            L.new(t.outputs[0], out.inputs[0])
        else:
            d = N.new("ShaderNodeBsdfDiffuse")
            L.new(d.outputs[0], out.inputs[0])
            co = N.new("ShaderNodeNewGeometry")
            mp = N.new("ShaderNodeMapping")
            L.new(co.outputs["Position"], mp.inputs[0])
            mp.inputs["Scale"].default_value = (scale, scale, scale) if not grain else (scale * (0.12 if grain == 2 else 1), scale, scale * (1 if grain == 2 else 0.12))
            n = N.new("ShaderNodeTexNoise")
            n.inputs["Scale"].default_value = 4.0
            n.inputs["Detail"].default_value = 3.0
            n.inputs["Roughness"].default_value = 0.65
            L.new(mp.outputs[0], n.inputs["Vector"])
            r = N.new("ShaderNodeMapRange")
            r.inputs[1].default_value, r.inputs[2].default_value = 0.3, 0.7
            r.inputs[3].default_value, r.inputs[4].default_value = 1 - noise, 1 + noise
            L.new(n.outputs[0], r.inputs[0])
            val = r.outputs[0]
            if streak:                                      # คราบน้ำฝนไหลลงผนัง
                mp2 = N.new("ShaderNodeMapping")
                L.new(co.outputs["Position"], mp2.inputs[0])
                mp2.inputs["Scale"].default_value = (5.0, 1, 0.35)
                n2 = N.new("ShaderNodeTexNoise")
                n2.inputs["Scale"].default_value = 2.0
                n2.inputs["Detail"].default_value = 2.0
                L.new(mp2.outputs[0], n2.inputs["Vector"])
                r2 = N.new("ShaderNodeMapRange")
                r2.inputs[1].default_value, r2.inputs[2].default_value = 0.52, 0.75
                r2.inputs[3].default_value, r2.inputs[4].default_value = 1.0, 1 - streak
                L.new(n2.outputs[0], r2.inputs[0])
                mu = N.new("ShaderNodeMath")
                mu.operation = "MULTIPLY"
                L.new(val, mu.inputs[0])
                L.new(r2.outputs[0], mu.inputs[1])
                val = mu.outputs[0]
            at = N.new("ShaderNodeAttribute")               # สีต่อชิ้น (เช่น กระเบื้องแต่ละแผ่นเข้มอ่อนต่างกัน)
            at.attribute_name = "tone"
            mul = N.new("ShaderNodeVectorMath")
            mul.operation = "MULTIPLY"
            L.new(at.outputs["Color"], mul.inputs[0])
            mul.inputs[1].default_value = col
            sc = N.new("ShaderNodeVectorMath")
            sc.operation = "SCALE"
            L.new(mul.outputs[0], sc.inputs[0])
            L.new(val, sc.inputs["Scale"])
            L.new(sc.outputs[0], d.inputs["Color"])
            if bump:
                b = N.new("ShaderNodeBump")
                b.inputs["Strength"].default_value = bump
                b.inputs["Distance"].default_value = 0.02
                L.new(n.outputs[0], b.inputs["Height"])
                L.new(b.outputs[0], d.inputs["Normal"])
        self.all[name] = (m, kind)
        return m

    def mask(self):
        """โหมดหน้ากาก: ขาว = ย้อมสีผนังได้, เทา = สีคงที่, ดำ = กระจก"""
        for m, kind in self.all.values():
            N, L = m.node_tree.nodes, m.node_tree.links
            N.clear()
            e = N.new("ShaderNodeEmission")
            e.inputs[0].default_value = (kind, kind, kind, 1)
            L.new(e.outputs[0], N.new("ShaderNodeOutputMaterial").inputs[0])


class Set:
    """ฉากของแผ่นเดียว: เก็บกล่อง/ท่อแยกตามวัสดุ แล้วสร้างวัตถุทีเดียว"""

    def __init__(self, seed):
        self.m = Mats()
        self.parts = {}
        self.r = random.Random(seed)
        self.hide = []

    def add(self, mat, verts, faces, tone=(1, 1, 1), smooth=False):
        v, f, t, s = self.parts.setdefault(mat, ([], [], [], []))
        n = len(v)
        v += verts
        f += [tuple(i + n for i in q) for q in faces]
        t += [tone] * len(faces)
        s += [smooth] * len(faces)

    def box(self, mat, x0, x1, y0, y1, z0, z1, tone=1.0):
        t = (tone,) * 3 if not isinstance(tone, tuple) else tone
        v = [(x, y, z) for z in (z0, z1) for y in (y0, y1) for x in (x0, x1)]
        self.add(mat, v, [(0, 1, 5, 4), (1, 3, 7, 5), (3, 2, 6, 7), (2, 0, 4, 6), (4, 5, 7, 6), (2, 3, 1, 0)], t)

    def cyl(self, mat, a, b, r, n=10, tone=1.0):
        a, b = np.array(a, float), np.array(b, float)
        d = (b - a) / np.linalg.norm(b - a)
        u = np.cross(d, (0, 0, 1) if abs(d[2]) < 0.9 else (1, 0, 0))
        u /= np.linalg.norm(u)
        w = np.cross(d, u)
        v = [tuple(p + r * (math.cos(2 * math.pi * k / n) * u + math.sin(2 * math.pi * k / n) * w)) for p in (a, b) for k in range(n)]
        self.add(mat, v, [(k, (k + 1) % n, n + (k + 1) % n, n + k) for k in range(n)] + [tuple(range(n))[::-1], tuple(range(n, 2 * n))], (tone,) * 3, True)

    def poly(self, mat, pts, y0, y1, tone=1.0):
        """แผ่นรูปหลายเหลี่ยมบนระนาบหน้าผนัง หนาจาก y0 ถึง y1"""
        n = len(pts)
        v = [(x, y0, z) for x, z in pts] + [(x, y1, z) for x, z in pts]
        self.add(mat, v, [tuple(range(n))] + [((k + 1) % n, k, n + k, n + (k + 1) % n) for k in range(n)], (tone,) * 3)

    def blob(self, mat, x, y, z, r, n=1, tone=1.0, sq=1.0):
        me = bmesh.new()
        bmesh.ops.create_icosphere(me, subdivisions=n, radius=r)
        v = [(x + q.co.x, y + q.co.y, z + q.co.z * sq) for q in me.verts]
        me.verts.index_update()
        self.add(mat, v, [tuple(q.index for q in f.verts) for f in me.faces], (tone,) * 3, True)
        me.free()

    # --- วัสดุที่ใช้บ่อย
    def wall(self, holes=(), mat=None, y=0.0, t=0.22, x0=-0.6, x1=W + 0.6, z0=-0.6, z1=H + 0.6):
        """ผนังมีช่องเปิด: ตัดเป็นกล่องรอบช่อง"""
        mat = mat or self.paint
        xs = sorted({x0, x1, *[h[0] for h in holes], *[h[1] for h in holes]})
        zs = sorted({z0, z1, *[h[2] for h in holes], *[h[3] for h in holes]})
        for a, b in zip(xs, xs[1:]):
            run = None
            for c, d in zip(zs, zs[1:]):
                cx, cz = (a + b) / 2, (c + d) / 2
                if any(h[0] < cx < h[1] and h[2] < cz < h[3] for h in holes):
                    if run:
                        self.box(mat, a, b, y, y + t, *run)
                    run = None
                else:
                    run = (run[0], d) if run else (c, d)
            if run:
                self.box(mat, a, b, y, y + t, *run)

    @property
    def paint(self):
        return self.m.get("paint", (0.80, 0.80, 0.80), PAINT, noise=0.055, scale=1.2, bump=0.05, streak=0.16)

    @property
    def conc(self):
        return self.m.get("conc", (0.46, 0.44, 0.41), NONE, noise=0.16, scale=2.0, streak=0.25)

    @property
    def alu(self):
        return self.m.get("alu", (0.62, 0.62, 0.60), NONE, noise=0.03)

    @property
    def white(self):
        return self.m.get("white", (0.80, 0.80, 0.77), NONE, noise=0.04)

    @property
    def dark(self):
        return self.m.get("dark", (0.045, 0.043, 0.04), NONE, noise=0.1)

    @property
    def steel(self):
        return self.m.get("steel", (0.36, 0.37, 0.38), NONE, noise=0.1, scale=2, streak=0.3)

    @property
    def teak(self):
        return self.m.get("teak", (0.235, 0.118, 0.055), NONE, noise=0.32, scale=5, grain=1, bump=0.15)

    @property
    def teakh(self):
        return self.m.get("teakh", (0.235, 0.118, 0.055), NONE, noise=0.32, scale=5, grain=2, bump=0.15)

    @property
    def teakd(self):
        return self.m.get("teakd", (0.115, 0.058, 0.030), NONE, noise=0.25, scale=5, grain=1)

    @property
    def leaf(self):
        return self.m.get("leaf", (0.085, 0.17, 0.035), NONE, noise=0.5, scale=8)

    @property
    def clay(self):
        return self.m.get("clay", (0.40, 0.17, 0.09), NONE, noise=0.15)

    @property
    def glow(self):
        return self.m.get("glow", (1.0, 0.82, 0.55), NONE, emit=5.0)

    @property
    def glowc(self):
        return self.m.get("glowc", (0.95, 0.98, 1.0), NONE, emit=5.0)

    def col(self, c, noise=0.05):
        return self.m.get("c%02x%02x%02x" % tuple(int(v * 255) for v in c), c, NONE, noise=noise)

    def glass(self, x0, x1, z0, z1, y=0.10, tint=(0.80, 0.86, 0.86)):
        self.box(self.m.get("glass", tint, GLASS, clear=True), x0, x1, y, y + 0.004, z0, z1)

    def room(self, x0, x1, z0, z1, depth=1.6, col=(0.42, 0.38, 0.33), y=0.22):
        """ห้องด้านในหลังช่องเปิด"""
        m = self.m.get("room%d" % int(col[0] * 99), col, NONE, noise=0.06)
        e = 0.03
        self.box(m, x0 - e, x1 + e, y + depth, y + depth + e, z0 - e, z1 + e)
        self.box(m, x0 - 2 * e, x0 - e, y, y + depth, z0 - e, z1 + e)
        self.box(m, x1 + e, x1 + 2 * e, y, y + depth, z0 - e, z1 + e)
        self.box(m, x0 - e, x1 + e, y, y + depth, z1 + e, z1 + 2 * e)
        self.box(self.m.get("floor", (0.36, 0.33, 0.29), NONE), x0 - e, x1 + e, y, y + depth, z0 - 2 * e, z0 - e)

    def frame(self, mat, x0, x1, z0, z1, t=0.05, y0=0.06, y1=0.14, mull=(), trans=()):
        for a, b in ((x0, x0 + t), (x1 - t, x1)):
            self.box(mat, a, b, y0, y1, z0, z1)
        for a, b in ((z0, z0 + t), (z1 - t, z1)):           # แนวนอนไม่ให้หน้าซ้อนระนาบเดียวกับแนวตั้ง (จะขึ้นเป็นจุดดำ)
            self.box(mat, x0 + t, x1 - t, y0 + .002, y1, a, b)
        for q in mull:
            self.box(mat, q - t / 2, q + t / 2, y0 + .001, y1, z0 + t, z1 - t)
        for q in trans:
            self.box(mat, x0 + t, x1 - t, y0 + .003, y1, q - t / 2, q + t / 2)

    def curtain(self, x0, x1, z0, z1, col=(0.55, 0.50, 0.42), y=0.26):
        m = self.m.get("cur%d%d" % (int(col[0] * 99), int(col[2] * 99)), col, NONE, noise=0.08)
        n = max(3, int((x1 - x0) / 0.07))
        v, f = [], []
        for k in range(n + 1):
            x = x0 + (x1 - x0) * k / n
            d = 0.035 * math.sin(k * 2.1 + x0 * 9)
            v += [(x, y + d, z0), (x, y + d * 0.8, z1)]
        self.add(m, v, [(2 * k, 2 * k + 2, 2 * k + 3, 2 * k + 1) for k in range(n)], smooth=True)

    def window(self, x0, x1, z0, z1, kind="slide", mat=None, cur=None, room=True, n=2):
        mat = mat or self.alu
        if room:
            self.room(x0, x1, z0, z1, 1.2, (0.22, 0.20, 0.17))
        mu = [x0 + (x1 - x0) * k / n for k in range(1, n)]
        self.frame(mat, x0, x1, z0, z1, 0.05, 0.05, 0.13, mu, [z0 + (z1 - z0) * 0.72] if kind == "trans" else [])
        self.glass(x0 + .04, x1 - .04, z0 + .04, z1 - .04)
        if cur:
            w = x1 - x0
            for a, b in cur:
                self.curtain(x0 + a * w, x0 + b * w, z0, z1)
        self.box(self.paint, x0 - .06, x1 + .06, -0.05, 0.02, z0 - .07, z0)          # ธรณีหน้าต่าง

    def bars(self, x0, x1, z0, z1, mat=None, dx=0.13, y=-0.03, r=0.007, rows=3):
        mat = mat or self.steel
        n = int((x1 - x0) / dx)
        for k in range(n + 1):
            x = x0 + (x1 - x0) * k / n
            self.cyl(mat, (x, y, z0), (x, y, z1), r, 5)
        for k in range(rows):
            z = z0 + (z1 - z0) * k / max(1, rows - 1)
            self.box(mat, x0, x1, y - .008, y + .008, z - .010, z + .010)

    def slab(self, x0, x1, z, d=0.5, t=0.08, mat=None):
        self.box(mat or self.paint, x0, x1, -d, 0.0, z, z + t)

    def aircon(self, x, z, w=0.82, h=0.56):
        y = -0.36
        self.box(self.white, x, x + w, y, y + 0.30, z, z + h)
        cx, cz, r = x + w * 0.40, z + h / 2, h * 0.40
        self.cyl(self.dark, (cx, y - .004, cz), (cx, y + .02, cz), r, 28)
        for k in range(5):
            q = r * (k + 1) / 5.2
            for a in range(28):
                t0, t1 = 2 * math.pi * a / 28, 2 * math.pi * (a + 1) / 28
                self.cyl(self.white, (cx + q * math.cos(t0), y - .014, cz + q * math.sin(t0)), (cx + q * math.cos(t1), y - .014, cz + q * math.sin(t1)), .0045, 4)
        for a in range(8):
            t0 = 2 * math.pi * a / 8
            self.cyl(self.white, (cx, y - .014, cz), (cx + r * math.cos(t0), y - .014, cz + r * math.sin(t0)), .005, 4)
        for q in (x + .08, x + w - .08):
            self.box(self.steel, q, q + .03, -0.42, 0, z - .04, z)
        self.cyl(self.white, (x + w - .06, -.05, z + .1), (x + w + .10, -.05, z + .1), .03, 8)
        self.cyl(self.white, (x + w + .10, -.05, z + .1), (x + w + .10, -.05, z + 1.5), .03, 8)

    def pot(self, x, y, z, s=0.3, tall=1.0, mat=None):
        self.cyl(mat or self.clay, (x, y, z), (x, y, z + s * .8), s * .42, 12)
        for _ in range(int(16 * tall) + 8):
            a = self.r.uniform(0, 6.28)
            q = self.r.uniform(0, .62) * s
            self.blob(self.leaf, x + q * math.cos(a), y + q * math.sin(a), z + s * (.9 + self.r.random() * 1.3 * tall), s * self.r.uniform(.14, .26), 1, self.r.uniform(.6, 1.35), .7)


# ------------------------------------------------------------------ แผ่นผนังแต่ละแบบ
T = {}


def tile(fn):
    T[fn.__name__] = fn
    return fn


def slide(s, x0, x1, z0, z1, **k):
    s.wall([(x0, x1, z0, z1)])
    s.window(x0, x1, z0, z1, **k)


@tile
def u_slide_a(s):
    slide(s, 0.85, 3.15, 0.95, 2.35, cur=[(0, .34), (.70, 1)])
    s.slab(0.65, 3.35, 2.52, .42)


@tile
def u_slide_b(s):
    slide(s, 0.55, 2.55, 0.95, 2.35, cur=[(0, .5)])
    s.slab(0.4, 2.7, 2.5, .42)
    s.aircon(2.85, 0.75)


@tile
def u_slide_c(s):
    slide(s, 0.40, 3.60, 0.90, 2.45, n=4, kind="trans", cur=[(0, .22), (.52, .74)])
    s.bars(0.42, 3.58, 0.92, 2.43, dx=.16, rows=4)
    s.slab(0.2, 3.8, 2.6, .5)


def rail(s, z=1.0, x0=-.1, x1=W + .1, y=-0.85, mat=None, dx=0.12):
    m = mat or s.steel
    s.box(m, x0, x1, y - .025, y + .025, z, z + .05)
    s.box(m, x0, x1, y - .015, y + .015, .12, .15)
    n = int((x1 - x0) / dx)
    for k in range(n):
        x = x0 + (x1 - x0) * (k + .5) / n
        s.box(m, x - .009, x + .009, y - .009, y + .009, .12, z)


def balcony(s, d=0.95):
    s.box(s.paint, -.6, W + .6, -d, 0, -.14, 0.0)
    s.box(s.paint, -.6, W + .6, -d, 0, H - .14, H + .02)


@tile
def u_balc_a(s):
    s.wall([(0.55, 1.45, 0.02, 2.25), (1.85, 3.45, 0.95, 2.25)])
    s.room(0.55, 1.45, 0.02, 2.25, 1.2, (0.24, 0.21, 0.17))
    s.frame(s.white, 0.55, 1.45, 0.02, 2.25, .06, trans=[1.0])
    s.glass(0.6, 1.4, 1.03, 2.2)
    s.box(s.white, 0.6, 1.4, .08, .11, 0.07, 1.0)
    s.window(1.85, 3.45, 0.95, 2.25, cur=[(0, .4)])
    balcony(s)
    rail(s)
    s.pot(3.45, -.6, 0, .30, 1.2)
    s.pot(.25, -.6, 0, .26, .9)


@tile
def u_balc_b(s):
    s.wall([(0.4, 1.3, 0.02, 2.2), (1.7, 3.5, 0.95, 2.2)])
    s.room(0.4, 1.3, 0.02, 2.2, 1.2, (0.2, 0.17, 0.14))
    s.frame(s.teakd, 0.4, 1.3, 0.02, 2.2, .06)
    s.box(s.teak, .46, 1.24, .08, .11, .06, 2.15)
    s.window(1.7, 3.5, 0.95, 2.2, n=3, cur=[(.6, 1)])
    balcony(s)
    s.box(s.paint, -.6, W + .6, -.95, -.83, 0, .92)
    s.box(s.white, -.6, W + .6, -.99, -.79, .92, .99)
    s.cyl(s.steel, (1.5, -.5, 2.05), (3.7, -.5, 2.05), .014, 6)
    for k, c in enumerate(((.62, .62, .66), (.16, .25, .42), (.60, .22, .18), (.70, .62, .40), (.30, .42, .34))):
        x = 1.62 + k * .42
        s.box(s.col(c), x, x + .33, -.52, -.49, 1.30 - .12 * (k % 3), 2.03)
    s.aircon(0.05, 1.25, .7, .5)


@tile
def u_vent(s):
    s.wall([(0.45, 3.55, 1.0, 2.2), (0.45, 3.55, 2.45, 2.95)])
    s.room(0.45, 3.55, 1.0, 2.95, .9, (0.18, 0.16, 0.13))
    n = 9
    for a in range(3):                                      # บานเกล็ดกระจกฝ้า
        x0 = .45 + a * 3.1 / 3
        s.frame(s.white, x0, x0 + 3.1 / 3, 1.0, 2.2, .055)
        for k in range(n):
            z = 1.08 + k * .122
            s.add(s.m.get("frost", (0.50, 0.55, 0.53), NONE), [(x0 + .06, .06, z), (x0 + .97, .06, z), (x0 + .97, .13, z + .11), (x0 + .06, .13, z + .11)], [(0, 1, 2, 3)])
    for a in range(12):                                     # อิฐช่องลม
        x = .45 + a * 3.1 / 12
        for b in range(2):
            z = 2.45 + b * .25
            c, q = x + 3.1 / 24, 3.1 / 12
            s.frame(s.conc, x, x + q, z, z + .25, .03, -.01, .13)
            s.poly(s.conc, [(c, z + .02), (x + q - .03, z + .125), (c, z + .23), (x + .03, z + .125)], .01, .10)
    s.slab(0.2, 3.8, 3.05, .45)


def planks(s, z0=-.6, z1=H + .6, holes=(), dz=0.20, tone=(.72, 1.25), mat=None, horiz=True):
    mat = mat or s.teakh
    n = int((z1 - z0) / dz)
    s.wall(holes, s.dark, .035, .1, z0=z0, z1=z1)
    for k in range(n):
        a, b = z0 + k * dz, z0 + (k + 1) * dz - .008
        spans = [(-.6, W + .6)]
        for h in holes:
            if a < h[3] and b > h[2]:
                spans = [q for x0, x1 in spans for q in ((x0, min(x1, h[0])), (max(x0, h[1]), x1)) if q[1] - q[0] > .01]
        for x0, x1 in spans:
            t = s.r.uniform(*tone)
            y0, y1 = 0.022, 0.0
            v = [(x0, y1, a), (x1, y1, a), (x1, y0, b), (x0, y0, b), (x0, .06, a), (x1, .06, a), (x1, .06, b), (x0, .06, b)]
            s.add(mat, v, [(0, 1, 2, 3), (4, 5, 1, 0), (3, 2, 6, 7)], (t, t * .98, t * .95))


def shutter(s, x0, x1, z0, z1, mat, y=-.02, open_=None):
    """บานหน้าต่างไม้เกล็ด; open_ = -1/1 เปิดพับแนบผนังซ้าย/ขวา"""
    w = x1 - x0
    s.box(mat, x0, x0 + .07, y, y + .04, z0, z1)
    s.box(mat, x1 - .07, x1, y, y + .04, z0, z1)
    for z in (z0, z0 + (z1 - z0) * .48, z1 - .08):
        s.box(mat, x0 + .07, x1 - .07, y + .001, y + .04, z, z + .08)
    s.box(s.dark, x0 - .03, x1 + .03, max(y + .045, .10), max(y + .05, .11), z0 - .03, z1 + .03)      # กันแสงลอดหลังบาน
    n = int((z1 - z0) / .062)
    for k in range(n):
        z = z0 + .04 + k * (z1 - z0 - .08) / n
        s.add(mat, [(x0 + .07, y + .004, z), (x1 - .07, y + .004, z), (x1 - .07, y + .036, z + .06), (x0 + .07, y + .036, z + .06)], [(0, 1, 2, 3)], (.86,) * 3)


@tile
def u_wood_a(s):
    holes = [(0.75, 3.25, 0.85, 2.35)]
    planks(s, holes=holes)
    s.frame(s.teakd, .70, 3.30, .80, 2.40, .07, -.04, .06, [1.583, 2.417])
    for k in range(3):
        a = .78 + k * .833
        for q in (0, 1):
            shutter(s, a + q * .39, a + q * .39 + .385, .88, 2.33, s.teak)
    s.box(s.teakd, .6, 3.4, -.10, 0, .72, .80)


@tile
def u_wood_b(s):
    holes = [(1.0, 3.0, 0.85, 2.35)]
    planks(s, holes=holes)
    s.room(1, 3, .85, 2.35, 1.4, (.24, .17, .11))
    s.frame(s.teakd, .95, 3.05, .80, 2.40, .07, -.04, .06, [2.0])
    shutter(s, .06, .92, .84, 2.36, s.teak, -.06)
    shutter(s, 3.08, 3.94, .84, 2.36, s.teak, -.06)
    s.curtain(1.05, 1.55, .85, 2.35, (.60, .50, .36), .2)
    s.curtain(2.6, 2.95, .85, 2.35, (.60, .50, .36), .2)
    s.box(s.teakd, .9, 3.1, -.30, 0, .70, .76)
    for x in (1.2, 1.62, 2.05, 2.5, 2.85):
        s.pot(x, -.17, .76, .17, .8)
    s.bars(1.02, 2.98, .87, 1.35, s.teakd, .11, -.0, .012, 2)


@tile
def u_wood_c(s):
    holes = [(1.45, 2.55, 1.15, 2.2)]
    planks(s, holes=holes)
    s.frame(s.teakd, 1.40, 2.60, 1.10, 2.25, .06, -.03, .06, [2.0])
    shutter(s, 1.47, 1.99, 1.16, 2.19, s.teak)
    shutter(s, 2.01, 2.53, 1.16, 2.19, s.teak)
    for x in (.02, 3.98):
        s.box(s.teakd, x - .06, x + .06, -.04, .03, -.6, H + .6)


@tile
def u_house_a(s):
    s.wall([(0.8, 3.2, 0.95, 2.25)])
    s.window(0.8, 3.2, 0.95, 2.25, "trans", s.teakd, n=3, cur=[(0, .3), (.7, 1)])
    s.bars(0.86, 3.14, 1.0, 1.84, dx=.12, rows=2, y=.02)
    s.frame(s.white, .70, 3.30, .85, 2.35, .10, -.035, .01)
    s.box(s.white, .62, 3.38, -.07, .02, .78, .86)


@tile
def u_house_b(s):
    s.wall([(0.35, 1.45, 1.0, 2.2), (2.45, 3.55, 1.0, 2.2)])
    s.window(0.35, 1.45, 1.0, 2.2, "trans", s.white, cur=[(0, 1)])
    s.window(2.45, 3.55, 1.0, 2.2, "trans", s.white, cur=[(0, .4)])
    for x in (.25, 2.35):
        s.slab(x, x + 1.3, 2.36, .38, .07)
    s.aircon(1.56, .85, .74, .52)


@tile
def u_hotel_a(s):
    s.wall([(0.9, 3.1, 0.02, 2.45)])
    s.room(0.9, 3.1, 0.02, 2.45, 1.6, (.44, .36, .26))
    s.box(s.glow, 1.7, 2.3, 1.2, 1.3, 2.2, 2.26)
    s.frame(s.dark, 0.9, 3.1, 0.02, 2.45, .05, .05, .12, [2.0])
    s.glass(.95, 3.05, .07, 2.4)
    s.curtain(.95, 1.35, .02, 2.45, (.66, .62, .55))
    s.curtain(2.65, 3.05, .02, 2.45, (.66, .62, .55))
    for k in range(7):                                      # ระแนงไม้ข้างหน้าต่าง
        for x in (.10 + k * .105, 3.22 + k * .105):
            s.box(s.teak, x, x + .05, -.07, 0, -.6, H + .6, s.r.uniform(.8, 1.25))
    s.box(s.dark, .85, 3.15, -.26, -.22, .98, 1.03)
    for k in range(19):
        x = .88 + k * 2.24 / 18
        s.box(s.dark, x - .008, x + .008, -.25, -.23, .02, 1.0)
    s.slab(-.6, W + .6, -.16, .30, .16)


@tile
def u_hotel_b(s):
    s.wall([(0.5, 3.5, 0.02, 2.5)])
    s.room(0.5, 3.5, 0.02, 2.5, 1.5, (.48, .38, .26))
    for k in range(4):
        a = .5 + k * .75
        s.frame(s.teak, a, a + .75, .02, 2.5, .07, .04, .12, [], [.75, 2.0])
        s.box(s.teak, a + .07, a + .68, .07, .10, .09, .72)
    s.glass(.5, 3.5, .79, 2.46)
    s.curtain(.6, 1.2, .75, 2.5, (.62, .55, .42))
    balcony(s, 1.0)
    for x in (-.02, 4.02):
        s.box(s.teakd, x - .09, x + .09, -1.01, -.82, -.6, H + .6)
    m = s.teak
    s.box(m, -.1, W + .1, -.95, -.87, 1.0, 1.08)
    s.box(m, -.1, W + .1, -.94, -.88, .14, .20)
    for k in range(20):
        x = .1 + k * .2
        s.box(m, x - .022, x + .022, -.93, -.89, .2, 1.0)
        s.poly(m, [(x + .1, .48), (x + .16, .60), (x + .1, .72), (x + .04, .60)], -.925, -.895)
    s.pot(3.3, -.5, 0, .34, 1.4)


@tile
def u_apart(s):
    s.wall([(0.3, 1.15, 0.02, 2.15), (1.4, 2.6, 0.9, 2.15)])
    s.room(.3, 1.15, .02, 2.15, 1, (.2, .18, .15))
    s.frame(s.white, .3, 1.15, .02, 2.15, .06, trans=[.95])
    s.glass(.36, 1.09, .98, 2.1)
    s.box(s.white, .36, 1.09, .08, .1, .06, .94)
    s.window(1.4, 2.6, .9, 2.15, cur=[(0, .6)])
    balcony(s, 1.0)
    s.box(s.paint, -.6, W + .6, -1.0, -.9, 0, .55)
    rail(s, 1.02, y=-.95)
    s.box(s.paint, -.12, .05, -1.01, .1, -.6, H + .6)
    s.box(s.paint, 3.95, 4.12, -1.01, .1, -.6, H + .6)
    s.aircon(2.85, .02, .8, .56)
    s.box(s.col((.22, .34, .50)), 2.9, 3.4, -.6, -.57, 1.1, 1.9)


@tile
def u_school(s):
    s.wall([(0.15, 1.1, 0.02, 2.2), (1.35, 3.85, 1.0, 2.2)], y=1.6)
    s.room(.15, 3.85, .02, 2.2, .8, (.2, .19, .17), 1.8)
    g = s.col((.16, .30, .26))
    s.box(g, .15, 1.1, 1.62, 1.68, .02, 2.2)
    for k in range(6):
        a = 1.35 + k * .4167
        s.frame(g, a, a + .4167, 1.0, 2.2, .045, 1.6, 1.68, [], [1.6])
    s.glass(1.35, 3.85, 1.0, 2.2, 1.66)
    s.box(s.paint, -.6, W + .6, -.05, 1.6, -.2, 0)
    s.box(s.paint, -.6, W + .6, -.05, 1.6, H - .55, H - .1)
    s.box(s.paint, -.6, W + .6, -.05, .07, 0, .42)
    for x in (.0, 4.0):
        s.box(s.paint, x - .14, x + .14, -.1, .18, -.6, H + .6)
    for z in (.66, .88):
        s.cyl(s.steel, (-.6, 0, z), (W + .6, 0, z), .026, 8)


@tile
def u_glass(s):
    s.room(-.1, 4.1, -.1, 3.4, 2.2, (.26, .27, .28))
    s.box(s.glowc, .6, 1.8, 1.2, 1.4, 2.9, 2.93)
    s.box(s.glowc, 2.5, 3.7, 1.2, 1.4, 2.9, 2.93)
    s.box(s.dark, -.1, 4.1, .1, 2.3, 2.95, 3.4)
    s.frame(s.alu, -.03, 4.03, -.03, 3.33, .06, 0, .12, [1.333, 2.667], [.9, 2.7])
    s.glass(0, 4, 0, .87, .06, (.16, .20, .22))
    s.glass(0, 4, .93, 2.67, .06, (.62, .70, .72))
    s.glass(0, 4, 2.73, 3.3, .06, (.16, .20, .22))
    s.curtain(.05, 1.3, .9, 2.7, (.60, .60, .58), .3)


# --- ผนังด้านข้าง
@tile
def w_plain_a(s):
    s.wall()
    s.cyl(s.white, (3.55, -.06, -.6), (3.55, -.06, H + .6), .045, 12)
    for z in (.6, 2.2):
        s.box(s.steel, 3.49, 3.61, -.11, 0, z, z + .025)


@tile
def w_plain_b(s):
    s.wall([(1.5, 2.3, 1.75, 2.35)])
    s.window(1.5, 2.3, 1.75, 2.35, "slide", s.white)
    s.slab(1.35, 2.45, 2.5, .3, .06)
    for x, r in ((.75, .055), (.95, .035)):
        s.cyl(s.white, (x, -.07, -.6), (x, -.07, H + .6), r, 12)
    s.box(s.conc, -.6, W + .6, -.012, 0, 0, .10)


@tile
def w_block(s):
    m = s.m.get("block", (0.40, 0.385, 0.355), NONE, noise=.18, scale=3)
    s.box(s.m.get("mort", (0.50, 0.48, 0.45), NONE), -.6, W + .6, .012, .1, -.6, H + .6)
    dz, dx = .1941, .40
    for k in range(-2, 20):
        for j in range(-2, 13):
            x = j * dx + (dx / 2 if k % 2 else 0)
            s.box(m, x + .007, x + dx - .007, 0, .05, k * dz + .007, (k + 1) * dz - .007, s.r.uniform(.82, 1.14))
    s.box(s.conc, -.6, W + .6, -.03, .05, H - .22, H)


@tile
def w_wood(s):
    planks(s)
    for x in (.02, 4.02):
        s.box(s.teakd, x - .07, x + .07, -.05, .03, -.6, H + .6)


# --- ชั้นล่าง
def head(s, z=2.75, d=0.05):
    s.box(s.paint, -.6, W + .6, -d, .2, z, H + .6)


def pillars(s, w=.18, z=2.75, y=-.05):
    for x in (0.0, W):
        s.box(s.paint, x - w, x + w, y, .25, -.6, z)


@tile
def g_shut_a(s):
    """ประตูเหล็กยืดแบบตึกแถวเก่า"""
    head(s)
    pillars(s)
    s.box(s.dark, 0, W, .30, .34, 0, 2.8)
    m = s.m.get("fold", (0.40, 0.46, 0.44), NONE, noise=.10, scale=2, streak=.35)
    n = 30
    for k in range(n):
        x = .18 + k * 3.64 / n
        s.add(m, [(x, .10, .02), (x + .061, .045, .02), (x + .1213, .10, .02), (x, .10, 2.72), (x + .061, .045, 2.72), (x + .1213, .10, 2.72)],
              [(0, 1, 4, 3), (1, 2, 5, 4)], (s.r.uniform(.92, 1.08),) * 3)
    for z in (.25, .95, 1.65, 2.35):
        s.box(m, .18, 3.82, .035, .055, z, z + .035)
    s.box(s.steel, 1.95, 2.05, .02, .06, 1.0, 1.12)
    s.box(s.steel, .18, 3.82, .02, .14, 0, .03)


@tile
def g_shut_b(s):
    """ประตูม้วนปิด"""
    head(s, 2.7)
    pillars(s, .16, 2.7)
    m = s.m.get("roll", (0.52, 0.53, 0.53), NONE, noise=.08, scale=2, streak=.30)
    for k in range(27):
        z = .06 + k * .0982
        s.add(m, [(.16, .10, z), (3.84, .10, z), (3.84, .062, z + .049), (.16, .062, z + .049), (.16, .10, z + .098), (3.84, .10, z + .098)], [(0, 1, 2, 3), (3, 2, 5, 4)], (s.r.uniform(.96, 1.04),) * 3)
    s.box(s.steel, .16, 3.84, .03, .12, 0, .07)
    for x in (1.2, 2.8):
        s.box(s.dark, x, x + .12, .045, .06, .12, .16)


def shelf(s, x0, x1, y, z0, z1, rows=4, dense=.12, cols=None):
    s.box(s.white, x0, x1, y + .30, y + .32, z0, z1)
    for k in range(rows + 1):
        z = z0 + (z1 - z0) * k / rows
        s.box(s.white, x0, x1, y, y + .3, z - .015, z)
        if k < rows:
            x = x0 + .02
            while x < x1 - .05:                             # สินค้าชนิดเดียวกันวางเรียงกันเป็นกลุ่ม
                w = s.r.uniform(.05, dense)
                h = min((z1 - z0) / rows * s.r.uniform(.45, .85), .34)
                c = s.r.choice(cols or [(.62, .14, .10), (.70, .52, .10), (.12, .30, .50), (.16, .40, .20), (.70, .68, .62), (.62, .32, .12), (.45, .16, .32), (.10, .10, .12)])
                lab = s.r.choice([(.74, .72, .66), (.70, .56, .14), (.60, .12, .10), (.14, .14, .16)])
                kind = s.r.random()
                for _ in range(s.r.randint(3, 7)):
                    if x > x1 - .05:
                        break
                    if kind < .45:                          # ขวด/กระป๋อง มีฉลาก
                        s.cyl(s.col(c), (x + w / 2, y + .1, z), (x + w / 2, y + .1, z + h), w * .42, 10)
                        s.cyl(s.col(lab), (x + w / 2, y + .1, z + h * .25), (x + w / 2, y + .1, z + h * .6), w * .435, 10)
                    else:
                        s.box(s.col(c), x, min(x + w, x1) - .006, y + .03, y + .24, z, z + h)
                        s.box(s.col(lab), x + w * .15, min(x + w * .85, x1) - .006, y + .025, y + .03, z + h * .35, z + h * .75)
                    x += w


@tile
def g_open_a(s):
    """ร้านโชห่วยเปิดหน้าร้าน"""
    head(s)
    pillars(s)
    s.room(.18, 3.82, 0, 2.75, 3.0, (.50, .47, .41))
    s.box(s.glowc, .8, 1.9, 1.0, 1.08, 2.66, 2.70)
    s.box(s.glowc, 2.2, 3.3, 1.9, 1.98, 2.66, 2.70)
    shelf(s, .25, 1.55, 2.6, .1, 2.2, 5)
    shelf(s, 1.6, 2.6, 2.7, .1, 2.2, 5)
    shelf(s, 2.75, 3.75, 1.5, .1, 1.9, 4)
    s.box(s.col((.12, .28, .48)), .3, 1.1, .7, 1.3, 0, .92)                      # ตู้แช่
    s.box(s.white, .28, 1.12, .68, 1.32, .92, 1.0)
    s.box(s.teak, 1.5, 2.6, .8, 1.3, 0, .8)
    for k in range(9):
        s.box(s.col(s.r.choice([(.7, .2, .12), (.72, .58, .12), (.2, .42, .2), (.7, .66, .6)])), 1.55 + k * .115, 1.64 + k * .115, .85, 1.0, .8, .8 + s.r.uniform(.08, .22))
    s.box(s.steel, .18, 3.82, .05, .16, 2.58, 2.76)
    for k in range(10):                                     # ของแขวนหน้าร้าน
        x = .4 + k * .34
        s.box(s.col(s.r.choice([(.7, .2, .12), (.74, .60, .14), (.18, .36, .56), (.72, .70, .66)])), x, x + .16, .1, .14, 2.0 + .1 * (k % 3), 2.55)


@tile
def g_open_b(s):
    """ร้านอาหารตามสั่ง เปิดโล่ง"""
    head(s)
    pillars(s)
    s.room(.18, 3.82, 0, 2.75, 3.2, (.56, .52, .44))
    s.box(s.col((.30, .46, .44)), .16, 3.84, 3.38, 3.40, 0, 1.2)
    s.box(s.glowc, .9, 2.0, 1.2, 1.28, 2.66, 2.70)
    s.box(s.glow, 2.6, 2.8, 1.0, 1.2, 2.2, 2.35)
    s.cyl(s.dark, (2.7, 1.1, 2.35), (2.7, 1.1, 2.75), .008, 5)
    for x, y in ((.55, .9), (1.75, 1.3), (2.9, .8), (1.0, 2.3), (2.5, 2.4)):
        s.box(s.col((.58, .60, .60)), x, x + .75, y, y + .6, .70, .74)
        for a, b in ((.04, .04), (.68, .04), (.04, .54), (.68, .54)):
            s.cyl(s.steel, (x + a, y + b, 0), (x + a, y + b, .7), .014, 6)
        for a in (.10, .46):
            c = s.r.choice([(.62, .10, .08), (.10, .26, .52), (.12, .40, .22)])
            s.cyl(s.col(c), (x + a + .09, y - .18, 0), (x + a + .09, y - .18, .44), .13, 10)
        s.cyl(s.col((.66, .2, .1)), (x + .3, y + .3, .74), (x + .3, y + .3, .90), .03, 8)
    s.box(s.alu, 3.1, 3.75, 1.7, 2.3, 0, .9)
    s.box(s.alu, 3.1, 3.75, 1.7, 2.3, 1.35, 1.40)
    for k in range(3):
        s.box(s.col(((.72, .66, .50), (.60, .28, .14), (.68, .62, .56))[k]), .5 + k * .75, 1.0 + k * .75, 3.36, 3.38, 1.5, 2.1)
    s.box(s.teakd, .18, 3.82, .04, .12, 2.55, 2.76)


@tile
def g_glass_a(s):
    head(s, 2.65)
    pillars(s, .14, 2.65)
    s.room(.14, 3.86, 0, 2.65, 2.4, (.58, .56, .52))
    s.box(s.glowc, .8, 3.2, 1.0, 1.06, 2.58, 2.61)
    s.box(s.teak, .5, 1.7, 1.6, 2.1, 0, 1.0)
    s.box(s.col((.30, .32, .36)), 2.4, 3.4, 1.8, 2.3, 0, .75)
    shelf(s, .3, 1.8, 2.25, 1.1, 2.3, 3, .2)
    s.frame(s.alu, .14, 3.86, 0, 2.65, .06, .04, .13, [1.35, 2.25], [2.1])
    s.glass(.18, 3.82, .05, 2.6)
    s.box(s.alu, 2.12, 2.15, .0, .035, .85, 1.25)
    s.box(s.col((.66, .12, .10)), .35, 1.15, .03, .045, 1.55, 1.95)
    s.box(s.col((.74, .72, .66)), 2.5, 3.0, .03, .045, 1.0, 1.7)
    s.box(s.col((.12, .30, .54)), 3.1, 3.6, .03, .045, 1.1, 1.6)
    s.box(s.white, .14, 3.86, .034, .12, 0, .28)


@tile
def g_glass_b(s):
    """ร้านเสื้อผ้า/ของที่ระลึก"""
    head(s, 2.7)
    pillars(s, .16, 2.7)
    s.wall([(.35, 2.55, .45, 2.45), (2.75, 3.65, 0.02, 2.45)], y=.02)
    s.room(.35, 3.65, 0.02, 2.45, 2.2, (.60, .55, .46))
    s.box(s.glow, .9, 1.1, .7, .9, 2.35, 2.42)
    s.box(s.glow, 1.8, 2.0, .7, .9, 2.35, 2.42)
    s.box(s.teak, .35, 2.55, .25, 1.1, .3, .47)
    for x, c in ((.75, (.60, .16, .14)), (1.35, (.16, .30, .46)), (1.95, (.68, .56, .22))):          # หุ่นโชว์เสื้อพื้นเมือง
        s.cyl(s.white, (x, .7, 1.78), (x, .7, 1.90), .045, 8)
        s.blob(s.white, x, .7, 1.99, .10, 2, 1, 1.2)
        s.poly(s.col(c), [(x - .22, 1.12), (x + .22, 1.12), (x + .24, 1.72), (x + .10, 1.80), (x - .10, 1.80), (x - .24, 1.72)], .58, .82)
        s.poly(s.col(tuple(v * .55 for v in c)), [(x - .24, .50), (x + .24, .50), (x + .2, 1.12), (x - .2, 1.12)], .58, .82)
    shelf(s, .4, 2.5, 2.2, .5, 2.2, 4, .25)
    s.frame(s.teak, .35, 2.55, .45, 2.45, .07, -.0, .1, [1.45])
    s.glass(.4, 2.5, .5, 2.4)
    s.frame(s.teak, 2.75, 3.65, .02, 2.45, .08, .0, .1, [], [2.05])
    s.glass(2.8, 3.6, .1, 2.4)
    s.box(s.col((.70, .60, .30)), 3.45, 3.49, -.03, .0, .9, 1.3)


@tile
def g_cafe_a(s):
    s.wall([(.25, 2.45, .75, 2.55), (2.7, 3.7, .02, 2.55)])
    s.room(.25, 3.7, .02, 2.55, 2.6, (.50, .42, .32))
    s.box(s.white, .25, 3.7, 2.78, 2.82, 1.3, 2.5)
    s.box(s.teak, .4, 2.3, 1.9, 2.4, 0, 1.1)
    for x in (.7, 1.35, 2.0, 3.2):                          # โคมห้อย
        s.cyl(s.dark, (x, 1.2, 2.05), (x, 1.2, 2.6), .007, 5)
        s.blob(s.glow, x, 1.2, 1.98, .075, 2)
    s.frame(s.dark, .25, 2.45, .75, 2.55, .05, .02, .1, [.98, 1.72], [2.1])
    s.glass(.3, 2.4, .8, 2.5)
    s.frame(s.teak, 2.7, 3.7, .02, 2.55, .09, .0, .1, [3.2], [2.1])
    s.glass(2.8, 3.6, .1, 2.46)
    s.box(s.teak, .2, 2.5, -.32, .02, .62, .70)
    s.box(s.dark, 2.9, 3.0, -.02, 0, 1.0, 1.35)
    s.box(s.dark, .05, .20, -.05, 0, 1.2, 1.9)
    m = s.white
    for k in range(6):
        s.box(m, .07, .18, -.055, -.05, 1.28 + k * .09, 1.30 + k * .09)
    for x in (.45, .95, 1.5, 2.15):
        s.pot(x, -.15, .70, .16, .9)
    s.pot(2.55, -.35, 0, .34, 2.0, s.conc)
    s.pot(3.85, -.35, 0, .30, 1.6, s.conc)
    s.box(s.teakd, .45, 2.2, -.55, -.2, .38, .44)
    for x in (.55, 2.1):
        s.box(s.teakd, x - .03, x + .03, -.52, -.24, 0, .4)


@tile
def g_cafe_b(s):
    """บาร์/คาเฟ่เปิดโล่ง มีเคาน์เตอร์"""
    head(s, 2.7)
    pillars(s, .14, 2.7)
    s.room(.14, 3.86, 0, 2.7, 2.8, (.30, .24, .19))
    s.box(s.teak, .3, 2.75, .45, .95, 0, 1.05)
    for k in range(18):
        s.box(s.teakh, .3, 2.75, .43, .45, .03 + k * .056, .075 + k * .056, s.r.uniform(.7, 1.3))
    s.box(s.dark, .22, 2.83, .36, 1.02, 1.05, 1.11)
    for x in (.6, 1.2, 1.8, 2.4):
        s.cyl(s.dark, (x, .1, 0), (x, .1, .72), .02, 8)
        s.cyl(s.teak, (x, .1, .72), (x, .1, .77), .17, 14)
        s.cyl(s.dark, (x, .1, 0), (x, .1, .02), .18, 14)
    shelf(s, .4, 2.6, 2.4, 1.2, 2.4, 3, .09, [(.30, .16, .06), (.10, .22, .10), (.60, .48, .20), (.50, .12, .10), (.62, .60, .55)])
    for x in (.55, 1.15, 1.75, 2.35, 3.3):
        s.cyl(s.dark, (x, .7, 2.0), (x, .7, 2.7), .007, 5)
        s.blob(s.glow, x, .7, 1.95, .07, 2)
    s.box(s.col((.62, .46, .24)), 3.0, 3.7, 1.6, 2.2, .70, .75)
    s.pot(3.55, .1, 0, .34, 2.0, s.conc)
    s.box(s.teakd, .14, 3.86, .0, .12, 2.52, 2.72)


@tile
def g_spa(s):
    """ร้านนวด"""
    head(s, 2.65)
    pillars(s, .15, 2.65)
    s.room(.15, 3.85, 0, 2.65, 2.4, (.58, .48, .34))
    s.box(s.glow, 1.0, 1.2, 1.0, 1.2, 2.55, 2.6)
    s.box(s.glow, 2.9, 3.1, 1.0, 1.2, 2.55, 2.6)
    g = s.col((.16, .30, .20))
    for x in (.4, 1.25, 2.95):                              # เก้าอี้นวดเท้า
        s.box(g, x, x + .62, 1.2, 1.7, .32, .50)
        s.add(g, [(x, 1.7, .4), (x + .62, 1.7, .4), (x + .62, 2.0, 1.25), (x, 2.0, 1.25)], [(0, 1, 2, 3)])
        s.box(g, x + .1, x + .52, .75, 1.0, 0, .30)
        s.box(s.white, x + .08, x + .54, 1.86, 1.9, .95, 1.12)
    s.frame(s.teak, .15, 3.85, 0, 2.65, .08, .02, .12, [2.05, 2.95], [2.15])
    s.glass(.2, 3.8, .05, 2.6)
    s.curtain(.2, .55, .05, 2.15, (.62, .50, .30), .2)
    s.curtain(3.45, 3.8, .05, 2.15, (.62, .50, .30), .2)
    s.box(s.col((.72, .66, .52)), .75, 1.65, .0, .02, 1.25, 1.95)
    for k in range(6):
        s.box(s.col((.22, .12, .08)), .85, 1.55 - .1 * (k % 2), -.01, .0, 1.33 + k * .095, 1.355 + k * .095)
    s.pot(2.0, -.25, 0, .28, 1.5)
    s.pot(3.02, -.25, 0, .28, 1.5)


def fold(s, x0, x1, z0, z1, mat, y=0.03):
    """บานเฟี้ยมไม้"""
    s.box(mat, x0, x1, y + .012, y + .04, z0, z1, s.r.uniform(.85, 1.15))
    for a, b in ((x0, x0 + .065), (x1 - .065, x1)):
        s.box(mat, a, b, y, y + .03, z0, z1)
    for z in (z0, z0 + .85, z0 + 1.55, z1 - .08):
        s.box(mat, x0 + .065, x1 - .065, y + .002, y + .03, z, z + .08)
    s.box(s.dark, x0 - .03, x1 + .03, .12, .13, z0 - .06, z1 + .06)


@tile
def g_wood_a(s):
    head_ = s.teakd
    s.box(head_, -.6, W + .6, -.04, .2, 2.5, 2.68)
    planks(s, 2.68, H + .6)
    for x in (0, W):
        s.box(s.teakd, x - .11, x + .11, -.05, .2, -.6, 2.5)
    for k in range(8):
        a = .11 + k * 3.78 / 8
        fold(s, a + .006, a + 3.78 / 8 - .006, .05, 2.5, s.teak)
    s.box(s.conc, -.6, W + .6, -.02, .2, -.6, .05)
    s.box(s.steel, 1.96, 2.04, .0, .03, 1.15, 1.25)


@tile
def g_wood_b(s):
    s.box(s.teakd, -.6, W + .6, -.04, .2, 2.5, 2.68)
    planks(s, 2.68, H + .6)
    for x in (0, W):
        s.box(s.teakd, x - .11, x + .11, -.05, .2, -.6, 2.5)
    s.room(.11, 3.89, 0, 2.5, 2.8, (.34, .24, .15))
    for a in (.13, 3.45):
        fold(s, a, a + .42, .05, 2.48, s.teak, -.0)
    s.box(s.glow, 1.9, 2.1, 1.2, 1.4, 2.35, 2.42)
    shelf(s, .7, 1.9, 2.6, .3, 2.1, 4, .22, [(.62, .46, .22), (.36, .18, .08), (.16, .26, .36), (.60, .20, .12), (.66, .62, .52)])
    shelf(s, 2.1, 3.3, 2.6, .3, 2.1, 4, .22, [(.62, .46, .22), (.36, .18, .08), (.16, .26, .36), (.60, .20, .12), (.66, .62, .52)])
    s.box(s.teak, .8, 2.0, .9, 1.4, .0, .72)
    for k in range(7):
        s.cyl(s.col(s.r.choice([(.60, .30, .12), (.20, .34, .44), (.66, .58, .40)])), (.9 + k * .16, 1.1, .72), (.9 + k * .16, 1.1, .72 + s.r.uniform(.12, .34)), .055, 10)
    for k in range(5):                                      # ร่ม/โคมล้านนาห้อย
        x = 2.25 + k * .24
        s.blob(s.col(((.70, .16, .10), (.72, .52, .12), (.16, .36, .46), (.66, .30, .42), (.70, .66, .54))[k]), x, .6, 2.15 - .08 * (k % 2), .10, 2, 1, 1.25)
        s.cyl(s.dark, (x, .6, 2.2), (x, .6, 2.5), .005, 4)
    s.box(s.conc, -.6, W + .6, -.02, .2, -.6, .05)


@tile
def g_house_door(s):
    s.wall([(.5, 1.5, .02, 2.15), (2.0, 3.5, .95, 2.15)])
    s.frame(s.teakd, .5, 1.5, .02, 2.15, .08, .02, .12)
    for a in (.58, 1.0):
        s.box(s.teak, a, a + .41, .06, .09, .05, 2.08)
        for z in (.2, .85, 1.5):
            s.box(s.teakd, a + .07, a + .34, .05, .07, z, z + .5, 1.3)
    s.window(2.0, 3.5, .95, 2.15, "trans", s.teakd, n=2, cur=[(0, .5)])
    s.bars(2.04, 3.46, 1.0, 2.1, dx=.12, rows=3)
    s.slab(.3, 1.7, 2.32, .55, .07)
    s.box(s.conc, .4, 1.6, -.45, 0, -.02, .13)
    s.pot(1.78, -.2, 0, .24, 1.4)
    s.pot(.22, -.2, 0, .22, 1.2)
    s.box(s.white, 1.62, 1.78, -.03, 0, 1.45, 1.6)


@tile
def g_house_win(s):
    s.wall([(.7, 2.5, .9, 2.15)])
    s.window(.7, 2.5, .9, 2.15, "trans", s.white, n=3, cur=[(0, .35), (.65, 1)])
    s.bars(.74, 2.46, .94, 2.11, dx=.13, rows=3)
    s.slab(.5, 2.7, 2.32, .4, .07)
    s.aircon(2.9, .55, .78, .54)
    for x, t in ((.35, 1.5), (.95, .8), (1.5, 1.1), (2.1, .8), (2.6, 1.6)):
        s.pot(x, -.25, 0, .24, t, s.r.choice([None, s.conc]))


@tile
def g_garage(s):
    s.wall([(.35, 3.65, .02, 2.5)])
    m = s.r.choice([s.teak, s.col((.30, .33, .34))])
    for k in range(22):
        x = .37 + k * .149
        s.box(s.teak, x, x + .125, .05, .08, .06, 2.47, s.r.uniform(.75, 1.25))
    for z in (.3, 1.25, 2.15):
        s.box(s.teakd, .35, 3.65, .03, .06, z, z + .08)
    s.box(s.steel, .35, 3.65, .0, .1, 2.44, 2.52)
    s.slab(.1, 3.9, 2.68, .6, .08)


@tile
def g_hotel(s):
    s.wall([(.7, 3.3, .02, 2.55)])
    s.room(.7, 3.3, .02, 2.55, 3.0, (.56, .44, .28))
    s.box(s.teak, 1.2, 2.8, 2.4, 2.8, 0, 1.05)
    s.box(s.glow, 1.4, 1.6, 1.3, 1.5, 2.46, 2.52)
    s.box(s.glow, 2.4, 2.6, 1.3, 1.5, 2.46, 2.52)
    s.box(s.col((.62, .42, .14)), 1.5, 2.5, 3.18, 3.2, 1.4, 2.1)
    s.frame(s.teak, .7, 3.3, .02, 2.55, .10, .0, .12, [1.35, 2.0, 2.65], [2.12])
    s.glass(.8, 3.2, .1, 2.46)
    for x in (1.93, 2.07):
        s.box(s.col((.60, .44, .16)), x - .015, x + .015, -.05, -.02, .8, 1.35)
    for k in range(5):
        for x in (.08 + k * .115, 3.40 + k * .115):
            s.box(s.teak, x, x + .06, -.06, 0, -.6, H + .6, s.r.uniform(.8, 1.25))
    s.pot(.45, -.4, 0, .38, 2.2, s.conc)
    s.pot(3.55, -.4, 0, .38, 2.2, s.conc)


@tile
def g_mart(s):
    head(s, 2.6)
    pillars(s, .10, 2.6)
    s.room(.1, 3.9, 0, 2.6, 3.0, (.72, .72, .70))
    for y in (.8, 1.6, 2.4):
        s.box(s.glowc, .4, 3.6, y, y + .10, 2.54, 2.57)
    for y in (1.0, 1.9, 2.8):
        shelf(s, .3, 2.2, y, .05, 1.35, 4, .1)
    s.box(s.white, 2.6, 3.7, 1.0, 1.5, 0, 1.0)
    shelf(s, 2.6, 3.7, 2.6, 1.1, 2.2, 3, .09)
    s.frame(s.alu, .1, 3.9, 0, 2.6, .05, .03, .11, [1.05, 2.0, 2.95], [2.15])
    s.glass(.15, 3.85, .05, 2.55)
    for x, c in ((.2, (.70, .20, .12)), (.65, (.74, .60, .16)), (3.1, (.14, .42, .28)), (3.5, (.70, .68, .62))):
        s.box(s.col(c), x, x + .36, .01, .025, 1.1, 1.62)
    s.box(s.col((.74, .74, .72)), .1, 3.9, .02, .04, 2.2, 2.55)
    s.box(s.white, .1, 3.9, .02, .1, 0, .16)


@tile
def g_school(s):
    s.wall([(.3, 1.3, .02, 2.2), (1.6, 3.7, .95, 2.2)])
    g = s.col((.18, .32, .40))
    s.box(g, .3, 1.3, .05, .09, .02, 2.2)
    s.box(s.col((.12, .22, .28)), .78, .82, .03, .05, .02, 2.2)
    s.room(1.6, 3.7, .95, 2.2, 1.4, (.34, .33, .30))
    for k in range(5):
        a = 1.6 + k * .42
        s.frame(g, a, a + .42, .95, 2.2, .045, .03, .1, [], [1.75])
    s.glass(1.6, 3.7, .95, 2.2)
    s.box(s.col((.30, .42, .50)), -.6, W + .6, -.012, .0, -.6, .85)
    s.slab(-.6, W + .6, 2.75, .5, .1)


# --- วัด
GOLD = (0.62, 0.40, 0.11)
RED = (0.32, 0.035, 0.025)


def gold(s):
    return s.m.get("gold", GOLD, NONE, noise=.16, scale=6, bump=.1)


def arch(x, w, z, h, n=9):
    """ซุ้มยอดแหลมแบบล้านนา"""
    p = [(x - w / 2, z)]
    for k in range(n + 1):
        t = k / n
        p.append((x - w / 2 * (1 - t) ** 1.0 * (1 + .22 * math.sin(math.pi * t)), z + h * (t ** 1.55)))
    for k in range(n - 1, -1, -1):
        t = k / n
        p.append((x + w / 2 * (1 - t) * (1 + .22 * math.sin(math.pi * t)), z + h * (t ** 1.55)))
    return p + [(x + w / 2, z)]


@tile
def g_wat(s):
    """กุฏิ/ศาลาในวัด"""
    s.wall([(1.35, 2.65, .85, 2.15)])
    s.room(1.35, 2.65, .85, 2.15, 1, (.2, .15, .1))
    s.frame(s.teakd, 1.35, 2.65, .85, 2.15, .08, .0, .1, [2.0])
    for a in (1.43, 2.04):
        shutter(s, a, a + .53, .93, 2.07, s.teak, .02)
    s.poly(gold(s), arch(2.0, 1.75, 2.18, .62), -.05, .02)
    s.poly(s.m.get("red", RED, NONE), arch(2.0, 1.3, 2.22, .42), -.06, -.04)
    s.box(gold(s), 1.15, 2.85, -.06, .02, .72, .84)
    for x in (0, W):
        s.box(s.paint, x - .16, x + .16, -.09, .05, -.6, H + .6)
        s.box(gold(s), x - .19, x + .19, -.11, .05, 2.75, 2.9)
    s.box(s.conc, -.6, W + .6, -.05, .05, -.6, .35)


@tile
def t_win(s):
    """ผนังวิหาร: หน้าต่างแดงกรอบปูนปั้นทอง"""
    s.wall([(1.4, 2.6, .85, 2.35)])
    red = s.m.get("red", RED, NONE, noise=.08)
    g = gold(s)
    for a in (1.42, 2.01):
        s.box(red, a, a + .57, .05, .09, .86, 2.34)
        s.frame(g, a + .05, a + .52, .92, 2.28, .025, .04, .06)
        for z in (1.1, 1.45, 1.8, 2.12):
            c = a + .285
            s.poly(g, [(c, z - .10), (c + .09, z), (c, z + .10), (c - .09, z)], .042, .055)
    s.frame(g, 1.28, 2.72, .75, 2.45, .13, -.05, .05)
    s.poly(g, arch(2.0, 1.75, 2.45, .72), -.06, .03)
    s.poly(s.white, arch(2.0, 1.32, 2.50, .48), -.07, -.05)
    s.poly(g, arch(2.0, .80, 2.55, .30), -.08, -.06)
    s.box(g, 1.12, 2.88, -.09, .02, .62, .75)
    s.box(s.white, -.6, W + .6, -.10, .02, -.6, .30)
    s.box(s.white, -.6, W + .6, -.06, .02, .30, .42)
    for x in (0, W):
        s.box(s.paint, x - .20, x + .20, -.106, .05, -.6, H + .6)
        for z in (.45, 2.95):
            s.box(g, x - .23, x + .23, -.13, .05, z, z + .14)
        for k in range(5):
            s.poly(g, [(x - .20 + k * .08, 2.95), (x - .12 + k * .08, 2.95), (x - .16 + k * .08, 2.78)], -.125, -.10)


@tile
def t_door(s):
    """ประตูวิหารบานใหญ่ ลายทองบนพื้นแดง"""
    s.wall([(1.05, 2.95, .02, 2.55)])
    red = s.m.get("red", RED, NONE, noise=.08)
    g = gold(s)
    for a in (1.07, 2.01):
        s.box(red, a, a + .92, .05, .10, .02, 2.55)
        s.frame(g, a + .06, a + .86, .10, 2.48, .035, .035, .06)
        for i in range(4):
            for j in range(11):
                x, z = a + .16 + i * .20, .22 + j * .21
                s.poly(g, [(x, z - .075), (x + .055, z), (x, z + .075), (x - .055, z)], .04, .055)
                s.poly(g, [(x + .10, z + .06), (x + .125, z + .105), (x + .10, z + .15), (x + .075, z + .105)], .042, .055)
    s.frame(g, .85, 3.15, -.05, 2.72, .20, -.10, .05)
    s.poly(g, arch(2.0, 2.7, 2.70, .95), -.12, .03)
    s.poly(red, arch(2.0, 2.0, 2.76, .62), -.13, -.11)
    s.poly(g, arch(2.0, 1.2, 2.80, .40), -.14, -.12)
    s.box(s.white, -.6, .75, -.10, .02, -.6, .30)
    s.box(s.white, 3.25, W + .6, -.10, .02, -.6, .30)


def scroll(s, mat, x, z, r, turns=1.6, flip=1, y0=-.03, y1=0.0, rot=0.0, w=.03):
    """ลายกระหนก/ลายเครือล้านนา: ก้านขด"""
    n = int(18 * turns)
    pts = []
    for k in range(n + 1):
        t = k / n
        a = rot + flip * t * turns * 2 * math.pi
        q = r * (1 - .82 * t)
        pts.append((x + q * math.cos(a), z + q * math.sin(a)))
    for (ax, az), (bx, bz) in zip(pts, pts[1:]):
        s.cyl(mat, (ax, y0, az), (bx, y0, bz), w * .5, 6)
    for k in range(0, n, 5):
        ax, az = pts[k]
        a = rot + flip * k / n * turns * 2 * math.pi
        q = r * .34 * (1 - .6 * k / n)
        c, d = math.cos(a), math.sin(a)
        s.poly(mat, [(ax, az), (ax + q * c + .4 * q * d, az + q * d - .4 * q * c), (ax + 1.35 * q * c, az + 1.35 * q * d), (ax + q * c - .4 * q * d, az + q * d + .4 * q * c)], y0 - .012, y1)


def ornament(s, base, g, dense=1.0):
    s.box(base, -.6, W + .6, .0, .05, -.6, H + .6)
    nx, nz = 5, 4
    for i in range(nx):
        for j in range(nz):
            x, z = (i + .5) * W / nx, (j + .5) * H / nz
            f = 1 if (i + j) % 2 else -1
            scroll(s, g, x, z, .33, 1.5, f, rot=math.pi / 2 * ((i + 2 * j) % 4))
            s.blob(g, x, -.01, z, .05, 1)
    for i in range(nx):
        for j in range(nz):
            x, z = i * W / nx, j * H / nz
            for k in range(6):
                a = k * math.pi / 3
                s.poly(g, [(x, z), (x + .09 * math.cos(a - .35), z + .09 * math.sin(a - .35)), (x + .15 * math.cos(a), z + .15 * math.sin(a)), (x + .09 * math.cos(a + .35), z + .09 * math.sin(a + .35))], -.03, 0)


@tile
def t_gable(s):
    ornament(s, s.m.get("redg", (.30, .04, .03), NONE, noise=.1), gold(s))


@tile
def t_lai(s):
    ornament(s, s.m.get("black", (.030, .018, .014), NONE, noise=.1), gold(s))


@tile
def t_teak(s):
    """ลายไม้แกะบนฝาไม้สัก (วิหารไม้)"""
    planks(s, dz=.3)
    for i in range(3):
        a = .08 + i * 1.333
        s.frame(s.teakd, a, a + 1.18, .12, 3.18, .09, -.06, .02, [], [.95, 2.45])
        s.box(s.teak, a + .09, a + 1.09, -.015, .02, 1.0, 2.40)
        for z in (1.35, 2.05):
            scroll(s, s.teakd, a + .59, z, .30, 1.4, 1 if z < 1.5 else -1, -.04, 0)


@tile
def t_brick(s):
    """อิฐโบราณก่อสอดินแบบล้านนา ใช้กับกำแพงเมือง แจ่ง และเจดีย์เก่า"""
    m = s.m.get("obrick", (0.335, 0.155, 0.095), NONE, noise=.28, scale=4, bump=.2, streak=.35)
    s.box(s.m.get("omort", (0.30, 0.235, 0.175), NONE, noise=.2), -.6, W + .6, .022, .1, -.6, H + .6)
    dz, dx = H / 44, W / 13
    for k in range(-3, 47):
        for j in range(-2, 15):
            x = j * dx + (dx / 2 if k % 2 else 0)
            y = s.r.uniform(-.006, .008) if s.r.random() < .92 else .015
            t = s.r.uniform(.70, 1.25)
            s.box(m, x + .005, x + dx - .005, y, .05, k * dz + .005, (k + 1) * dz - .005, (t, t * s.r.uniform(.9, 1.08), t * s.r.uniform(.85, 1.1)))


# ------------------------------------------------------------------ หลังคา (แกนตั้ง = ตามลาด, แผ่นละ 2x2 ม.)
R_ = {}


def roof(fn):
    R_[fn.__name__] = fn
    return fn


def course(s, mat, n, cols, w, l, jit, tone, wave=None):
    """แถวกระเบื้องซ้อนเหลื่อม"""
    for k in range(-1, n + 2):
        for j in range(-1, cols + 2):
            x = j * w + (w / 2 if k % 2 and wave is None else 0)
            z = k * l
            t = s.r.uniform(*tone)
            c = (t, t * (1 + jit * (q := s.r.uniform(-1, 1))), t * (1 + 1.5 * jit * q))
            if wave is None:
                y0, y1 = -.018 + s.r.uniform(-.003, .003), .006
                s.add(mat, [(x + .002, y0, z), (x + w - .002, y0, z), (x + w - .002, y1, z + l * 1.25), (x + .002, y1, z + l * 1.25), (x + .002, y0 + .013, z), (x + w - .002, y0 + .013, z)],
                      [(0, 1, 2, 3), (4, 5, 1, 0)], c)
            else:
                m = 8
                v = []
                for i in range(m + 1):
                    u = i / m
                    h = wave(u)
                    v += [(x + u * w, -.022 - h, z), (x + u * w, .004 - h, z + l * 1.08), (x + u * w, -.008 - h, z)]
                s.add(mat, v, [f for i in range(m) for f in ((3 * i, 3 * i + 3, 3 * i + 4, 3 * i + 1), (3 * i + 2, 3 * i + 5, 3 * i + 3, 3 * i))], c, True)


@roof
def r_lanna(s):
    course(s, s.m.get("rt", (0.55, 0.55, 0.55), PAINT, noise=.22, scale=5), 14, 14, 2 / 14, 2 / 14, .05, (.62, 1.30))


@roof
def r_tile(s):
    course(s, s.m.get("rt", (0.55, 0.55, 0.55), PAINT, noise=.14, scale=3), 6, 6, 2 / 6, 2 / 6, .02, (.86, 1.10), lambda u: .045 * max(0, math.sin(u * 2 * math.pi)) ** .8 if u < .5 else .0)


@roof
def r_wave(s):
    course(s, s.m.get("rt", (0.58, 0.58, 0.58), PAINT, noise=.22, scale=1.6, streak=.35), 2, 4, .5, 1.0, .015, (.88, 1.08), lambda u: .030 * (1 + math.cos(u * 4 * math.pi)) / 2)


@roof
def r_metal(s):
    m = s.m.get("rt", (0.62, 0.62, 0.62), PAINT, noise=.05, scale=1.0, streak=.12)
    p = 2 / 8
    for j in range(-1, 10):
        x = j * p
        for a, b, c, d in ((0, 0, .015, .035), (.015, .035, .045, .035), (.045, .035, .06, 0), (.06, 0, .15, 0), (.15, 0, .155, .006), (.155, .006, .165, .006), (.165, .006, .17, 0), (.17, 0, p, 0)):
            s.add(m, [(x + a, -b, -.3), (x + c, -d, -.3), (x + c, -d, 2.3), (x + a, -b, 2.3)], [(0, 1, 2, 3)])
        for z in (.33, 1.33):
            s.blob(s.steel, x + .03, -.036, z, .008, 1)


@roof
def r_deck(s):
    m = s.m.get("deck", (0.60, 0.585, 0.55), PAINT, noise=.28, scale=.8, bump=.1)
    s.box(m, -.3, 2.3, 0, .1, -.3, 2.3)
    s.box(s.m.get("joint", (.25, .24, .22), NONE), .99, 1.01, -.001, .02, -.3, 2.3)


# ------------------------------------------------------------------ พื้น (มองจากบน, แผ่นละ 2x2 ม. ยกเว้นที่ระบุ)
@roof
def f_paver(s):
    """ทางเท้าอิฐตัวหนอน/บล็อกคอนกรีต"""
    m = s.m.get("pv", (0.46, 0.435, 0.40), PAINT, noise=.16, scale=5)
    s.box(s.m.get("sand", (.26, .235, .20), NONE), -.3, 2.3, .012, .1, -.3, 2.3)
    a, b = .2, .1
    for i in range(-2, 12):
        for j in range(-2, 22):
            x = i * a + (a / 2 if j % 2 else 0)
            s.box(m, x + .003, x + a - .003, s.r.uniform(-.002, .003), .05, j * b + .003, (j + 1) * b - .003, s.r.uniform(.80, 1.16))


@roof
def f_brick(s):
    """อิฐแดงลายก้างปลา ในวัดและซอยปูอิฐ"""
    m = s.m.get("fb", (0.40, 0.205, 0.135), NONE, noise=.2, scale=5)
    s.box(s.m.get("sand", (.25, .21, .165), NONE), -.3, 2.3, .012, .1, -.3, 2.3)
    q = 2 / 16
    for i in range(-20, 20):
        for j in range(-20, 20):
            t = s.r.uniform(.72, 1.22)
            if (i - j) % 4 == 0:
                s.box(m, i * q + .004, (i + 2) * q - .004, s.r.uniform(-.002, .003), .05, j * q + .004, (j + 1) * q - .004, (t, t * s.r.uniform(.92, 1.08), t))
            elif (i - j) % 4 == 2:
                s.box(m, i * q + .004, (i + 1) * q - .004, s.r.uniform(-.002, .003), .05, (j - 1) * q + .004, (j + 1) * q - .004, (t, t * s.r.uniform(.92, 1.08), t))


@roof
def f_stone(s):
    """แผ่นหินทราย/แกรนิต ลานวัดและลานท่าแพ"""
    m = s.m.get("fs", (0.56, 0.53, 0.475), PAINT, noise=.16, scale=2.2)
    s.box(s.m.get("sand", (.30, .27, .23), NONE), -.3, 2.3, .010, .1, -.3, 2.3)
    for i in range(-1, 6):
        for j in range(-1, 6):
            t = s.r.uniform(.86, 1.10)
            s.box(m, i * .4 + .003, (i + 1) * .4 - .003, 0, .05, j * .4 + .003, (j + 1) * .4 - .003, (t, t * s.r.uniform(.98, 1.02), t * s.r.uniform(.96, 1.03)))


# ------------------------------------------------------------------ เรนเดอร์
def setup(w, h):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.device = "CPU"
    sc.cycles.samples = 20
    sc.cycles.adaptive_threshold = 0.04
    sc.cycles.use_denoising = True
    sc.cycles.max_bounces = 3
    sc.cycles.transparent_max_bounces = 8
    sc.render.threads_mode = "AUTO"
    sc.view_settings.view_transform = "Raw"
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_depth = "32"
    sc.render.resolution_x = 640
    sc.render.resolution_y = round(640 * h / w)
    cam = bpy.data.objects.new("cam", bpy.data.cameras.new("cam"))
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = max(w, h)
    cam.location = (w / 2, -8, h / 2)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    wd = bpy.data.worlds.new("w")
    sc.world = wd
    wd.use_nodes = True
    N, L = wd.node_tree.nodes, wd.node_tree.links
    N.clear()
    g = N.new("ShaderNodeNewGeometry")                      # ฟ้าสว่างจากด้านบน พื้นสะท้อนน้อยจากด้านล่าง
    sp = N.new("ShaderNodeSeparateXYZ")
    L.new(g.outputs["Incoming"], sp.inputs[0])
    r = N.new("ShaderNodeMapRange")
    r.inputs[1].default_value, r.inputs[2].default_value, r.inputs[3].default_value, r.inputs[4].default_value = .6, -.9, .45, 1.55
    L.new(sp.outputs[2], r.inputs[0])
    b = N.new("ShaderNodeBackground")
    L.new(r.outputs[0], b.inputs[1])
    L.new(b.outputs[0], N.new("ShaderNodeOutputWorld").inputs[0])
    return sc


def shoot(sc, path):
    import rasterio
    sc.render.filepath = str(path)
    bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(str(path))
    a = np.empty(len(im.pixels), "f4")
    im.pixels.foreach_get(a)
    a = a.reshape(im.size[1], im.size[0], -1)[::-1, :, :3].copy()
    bpy.data.images.remove(im)
    path.unlink()
    return a


def shrink(a, n=PX):
    from PIL import Image
    return np.stack([np.asarray(Image.fromarray(a[..., k], "F").resize((n, n), Image.Resampling.BOX if a.shape[0] >= n * 2 else Image.Resampling.LANCZOS)) for k in range(a.shape[2])], -1)


def sidelight(sc):
    """แดดเฉียงสำหรับหลังคา/พื้น: ทำให้เห็นลอนและรอยต่อกระเบื้อง"""
    d = bpy.data.lights.new("s", "SUN")
    d.energy, d.angle = 1.9, .35
    ob = bpy.data.objects.new("s", d)
    ob.rotation_euler = (math.radians(38), math.radians(-52), 0)
    sc.collection.objects.link(ob)


def make(name, fn, w, h, gain):
    from PIL import Image
    t = time.time()
    sc = setup(w, h)
    s = Set(name)
    fn(s)
    if fn.__name__ in R_:
        sidelight(sc)
        gain *= .62
    for m, (v, f, tone, sm) in s.parts.items():
        me = bpy.data.meshes.new(m.name)
        me.from_pydata(v, [], f)
        at = me.color_attributes.new("tone", "FLOAT_COLOR", "CORNER")
        cnt = [len(q) for q in f]
        at.data.foreach_set("color", np.repeat(np.column_stack([np.array(tone, "f4"), np.ones(len(tone), "f4")]), cnt, 0).ravel())
        me.polygons.foreach_set("use_smooth", sm)
        me.materials.append(m)
        ob = bpy.data.objects.new(m.name, me)
        sc.collection.objects.link(ob)
    col = shoot(sc, OUT / "_c.exr") * gain
    s.m.mask()
    sc.cycles.samples = 12
    sc.cycles.use_denoising = False
    sc.world.node_tree.nodes.clear()
    msk = shoot(sc, OUT / "_m.exr")[..., :1]
    col, msk = np.clip(shrink(col), 0, 1), np.clip(shrink(msk), 0, 1)
    srgb = np.where(col <= .0031308, col * 12.92, 1.055 * col ** (1 / 2.4) - .055)
    Image.fromarray((np.concatenate([srgb, msk], -1) * 255 + .5).astype("u1")).save(OUT / f"{name}.png")
    print("  %-14s %.1f วิ สว่างเฉลี่ย %.2f" % (name, time.time() - t, float(col.mean())), flush=True)
    return col


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    pick = sys.argv[1:]
    sc = setup(W, H)                                        # สอบเทียบ: ผนังเรียบสีขาว 0.8 ต้องออกมา 0.8
    s = Set("cal")
    s.m.get("cal", (.8, .8, .8), NONE, noise=0)
    s.wall(mat=s.m.all["cal"][0])
    for m, (v, f, tone, _) in s.parts.items():
        me = bpy.data.meshes.new("c")
        me.from_pydata(v, [], f)
        at = me.color_attributes.new("tone", "FLOAT_COLOR", "CORNER")
        at.data.foreach_set("color", [1.0] * (4 * sum(len(q) for q in f)))
        me.materials.append(m)
        sc.collection.objects.link(bpy.data.objects.new("c", me))
    gain = .8 / float(shoot(sc, OUT / "_cal.exr").mean())
    print("  ค่าสอบเทียบ %.3f" % gain)
    for n, fn in T.items():
        if not pick or n in pick:
            make(n, fn, W, H, gain)
    for n, fn in R_.items():
        if not pick or n in pick:
            make(n, fn, 2.0, 2.0, gain)
