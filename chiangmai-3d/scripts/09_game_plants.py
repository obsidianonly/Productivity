"""ขั้นที่ 9: ทำภาพกิ่งใบไม้ 4 แบบด้วย Blender (ใบใหญ่ ใบเล็ก ทางปาล์ม ลีลาวดี) ให้เกมเอาไปประกอบเป็นต้นไม้

ใช้งาน:  python 09_game_plants.py
ผลลัพธ์: game/tex/leaf.webp (2x2 ช่อง พื้นหลังโปร่งใส)
"""
import math
import random

import bpy
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import config as C

OUT, PX = C.HERE / "game" / "tex" / "leaf.webp", 512
R = random.Random(5)


def scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    sc.cycles.samples = 32
    sc.cycles.max_bounces = 4
    sc.render.film_transparent = True
    sc.view_settings.view_transform = "Raw"
    sc.render.resolution_x = sc.render.resolution_y = PX
    sc.render.image_settings.file_format = "OPEN_EXR"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "32"
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    cam.data.type, cam.data.ortho_scale = "ORTHO", 2.0
    cam.location = (0, -6, 0)
    cam.rotation_euler = (math.pi / 2, 0, 0)
    sc.collection.objects.link(cam)
    sc.camera = cam
    w = bpy.data.worlds.new("w")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (1, 1, 1, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = .75
    s = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN"))
    s.data.energy, s.data.angle = 1.1, .8
    s.rotation_euler = (math.radians(35), math.radians(-25), 0)
    sc.collection.objects.link(s)
    return sc


class Mesh:
    def __init__(self):
        self.v, self.f, self.c = [], [], []

    def leaf(self, o, d, n, length, width, col, bend=.25, segs=4, shape=lambda t: math.sin(math.pi * t ** .8) ** .8):
        d, n = np.array(d, float), np.array(n, float)
        d /= np.linalg.norm(d)
        n -= d * (n @ d)
        n /= np.linalg.norm(n) or 1
        s = np.cross(d, n)
        i0 = len(self.v)
        for k in range(segs + 1):
            t = k / segs
            p = np.array(o) + d * length * t - n * bend * length * t * t
            w = width * max(.04, shape(t)) / 2
            self.v += [tuple(p - s * w + n * w * .35), tuple(p), tuple(p + s * w + n * w * .35)]
        for k in range(segs):
            a = i0 + k * 3
            for q in ((a, a + 1, a + 4, a + 3), (a + 1, a + 2, a + 5, a + 4)):
                self.f.append(q)
                self.c.append(col)

    def stick(self, a, b, r, col):
        a, b = np.array(a, float), np.array(b, float)
        d = b - a
        u = np.cross(d, (0, 1, 0))
        u = u / (np.linalg.norm(u) or 1) * r
        w = np.cross(d, u)
        w = w / (np.linalg.norm(w) or 1) * r
        i = len(self.v)
        self.v += [tuple(q) for p in (a, b) for q in (p + u, p + w, p - u, p - w)]
        for k in range(4):
            self.f.append((i + k, i + (k + 1) % 4, i + 4 + (k + 1) % 4, i + 4 + k))
            self.c.append(col)

    def build(self, sc):
        me = bpy.data.meshes.new("m")
        me.from_pydata(self.v, [], self.f)
        at = me.color_attributes.new("col", "FLOAT_COLOR", "CORNER")
        at.data.foreach_set("color", np.repeat(np.column_stack([np.array(self.c, "f4"), np.ones(len(self.c), "f4")]), [len(q) for q in self.f], 0).ravel())
        me.polygons.foreach_set("use_smooth", [True] * len(self.f))
        m = bpy.data.materials.new("m")
        m.use_nodes = True
        N, L = m.node_tree.nodes, m.node_tree.links
        N.clear()
        a = N.new("ShaderNodeAttribute")
        a.attribute_name = "col"
        d, t, x = N.new("ShaderNodeBsdfDiffuse"), N.new("ShaderNodeBsdfTranslucent"), N.new("ShaderNodeMixShader")
        x.inputs[0].default_value = .3
        L.new(a.outputs["Color"], d.inputs[0])
        L.new(a.outputs["Color"], t.inputs[0])
        L.new(d.outputs[0], x.inputs[1])
        L.new(t.outputs[0], x.inputs[2])
        L.new(x.outputs[0], N.new("ShaderNodeOutputMaterial").inputs[0])
        me.materials.append(m)
        sc.collection.objects.link(bpy.data.objects.new("m", me))


def tone(c, lo=.65, hi=1.4, warm=.12):
    k, w = R.uniform(lo, hi), R.uniform(-warm, warm * 1.6)
    return (c[0] * k * (1 + w), c[1] * k, c[2] * k * (1 - w * .5))


def tips(n, rmax, jit=.05, sq=1.0):
    """ปลายกิ่งกระจายทั่วพุ่มแบบเกลียวดอกทานตะวัน"""
    for k in range(n):
        r, a = rmax * math.sqrt((k + .5) / n), k * 2.39996
        yield a, np.array((r * math.cos(a) + R.gauss(0, jit), R.uniform(-.35, .3), r * math.sin(a) * sq + R.gauss(0, jit)))


def broad(m):
    """พุ่มใบใหญ่ (มะม่วง/ขนุน/โพธิ์)"""
    bark, leaf = (.10, .07, .045), (.090, .170, .038)
    for a, tip in tips(44, .73):
        m.stick(tuple(tip * .55 + np.array((0, .1, -.05))), tuple(tip), .008, bark)
        for _ in range(12):
            b = R.uniform(0, 6.28)
            o = (tip[0] + R.gauss(0, .055), tip[1] + R.gauss(0, .05), tip[2] + R.gauss(0, .055))
            d = (math.cos(b) + .5 * math.cos(a), R.uniform(-.7, .3), math.sin(b) + .5 * math.sin(a) - .35)
            m.leaf(o, d, (R.gauss(0, .5), -1, .7 + R.gauss(0, .3)), R.uniform(.17, .27), R.uniform(.055, .085), tone(leaf), .3)


def fine(m):
    """พุ่มใบเล็กโปร่ง (ฉำฉา/มะขาม/หางนกยูง)"""
    bark, leaf = (.10, .075, .05), (.105, .185, .045)
    for a, tip in tips(40, .68):
        m.stick(tuple(tip * .6 + np.array((0, .1, -.04))), tuple(tip), .007, bark)
        for _ in range(6):
            b = a + R.gauss(0, 1.1)
            d = np.array((math.cos(b), R.uniform(-.4, .2), math.sin(b) - .15))
            L = R.uniform(.22, .36)
            m.stick(tuple(tip), tuple(tip + d * L), .003, leaf)
            c = tone(leaf)
            for k in range(10):
                q = tip + d * L * (k + 1) / 10
                s = np.cross(d, (0, -1, 0))
                for g in (-1, 1):
                    m.leaf(tuple(q), tuple(s * g + d * .45), (R.gauss(0, .3), -1, .5), .062 * (1.15 - abs(k / 9 - .45)), .032, c, .1, 2)


def palm(m):
    """ทางมะพร้าว/หมาก 1 ทาง: โคนอยู่ล่าง ปลายอยู่บน"""
    c0 = (.095, .175, .040)
    n = 54
    for k in range(n):
        t = .10 + .88 * k / n
        z = -.98 + 1.94 * t
        L = .46 * math.sin(math.pi * min(1, t * .95 + .12)) ** .7 + .04
        for g in (-1, 1):
            c = tone(c0, .7, 1.3)
            m.leaf((0, 0, z), (g * 1.0, R.uniform(-.15, .15), .62 + .5 * t + R.gauss(0, .05)), (0, -1, .15 * g), L * R.uniform(.9, 1.08), .034, c, .05 + R.uniform(0, .12), 3, lambda u: (1 - u) ** .6)
    m.stick((0, -.01, -1), (0, -.01, .95), .011, (.21, .20, .07))


def frangi(m):
    """ช่อใบและดอกลีลาวดี"""
    bark, leaf = (.20, .175, .14), (.080, .165, .040)
    for a, tip in tips(13, .60, .04):
        m.stick(tuple(tip * .35 - np.array((0, -.1, .12))), tuple(tip), .024, bark)
        for k in range(11):
            b = k * 2.4 + R.uniform(0, .5)
            m.leaf(tuple(tip), (math.cos(b), -.35 + R.uniform(-.2, .2), math.sin(b) * .9 + .1), (0, -1, .6), R.uniform(.26, .38), .10, tone(leaf, .75, 1.3), .28)
        if R.random() < .6:
            for _ in range(5):
                o = tip + np.array((R.gauss(0, .055), -.16 + R.gauss(0, .02), R.gauss(0, .055) + .03))
                for k in range(5):
                    b = k * 2 * math.pi / 5 + R.random()
                    m.leaf(tuple(o), (math.cos(b), -.35, math.sin(b)), (0, -1, 0), .062, .046, (.80, .78, .70), .1, 3)
                    m.leaf(tuple(o + np.array((0, -.006, 0))), (math.cos(b), -.35, math.sin(b)), (0, -1, 0), .024, .024, (.78, .52, .08), .1, 2)


if __name__ == "__main__":
    sheet = np.zeros((PX * 2, PX * 2, 4), "f4")
    for k, fn in enumerate((broad, fine, palm, frangi)):
        sc = scene()
        m = Mesh()
        fn(m)
        m.build(sc)
        path = C.BUILD / "leaf.exr"
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(str(path))
        a = np.empty(len(im.pixels), "f4")
        im.pixels.foreach_get(a)
        a = a.reshape(PX, PX, 4)[::-1].copy()
        path.unlink()
        al = a[..., 3:]
        rgb = np.where(al > .02, a[..., :3] / np.maximum(al, .02), 0)
        idx = ndi.distance_transform_edt(al[..., 0] < .5, return_distances=False, return_indices=True)       # เติมสีออกนอกขอบใบ กันขอบดำ
        rgb = rgb[idx[0], idx[1]]
        rgb = np.clip(rgb, 0, 1)
        s = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - .055)
        y, x = divmod(k, 2)
        sheet[y * PX:(y + 1) * PX, x * PX:(x + 1) * PX] = np.concatenate([s, al], -1)
        print("  %-7s ปิดทึบ %.0f%%" % (fn.__name__, 100 * (al > .5).mean()), flush=True)
    Image.fromarray((np.clip(sheet, 0, 1) * 255 + .5).astype("u1"), "RGBA").save(OUT, quality=82, method=6, exact=True)
    print("  leaf.webp %.0f KB" % (OUT.stat().st_size / 1000))
