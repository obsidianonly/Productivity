"""ขั้นที่ 3: ประกอบฉากใน Blender แล้วบันทึกเป็นไฟล์ .blend

ใช้งาน:  python 03_build_scene.py [ที่บันทึก.blend]      (ต้องมีโมดูล bpy 5.2)
"""
import json
import math
import sys
import warnings
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
import config as C  # noqa: E402

warnings.filterwarnings("ignore", category=DeprecationWarning)

SUN_AZ, SUN_EL = 229.6, 27.9          # ตำแหน่งแดดจริงของเชียงใหม่ กลางเดือน ธ.ค. ราว 15:30 น. (องศา, 0 = เหนือ)
HAZE_KM = 30.0                        # ยิ่งน้อยหมอกยิ่งหนา
HAZE_NEAR, HAZE_FAR = (0.33, 0.44, 0.61), (0.60, 0.68, 0.78)   # สีหมอกระยะกลาง / ที่ขอบฟ้า
CAM = dict(loc=(2450.0, -2050.0, 1400.0), heading=313.0, pitch=-18.2, lens=28.0)

# สีบนหน้าจอทำงานของ Blender เท่านั้น (ภาพเรนเดอร์ใช้วัสดุจริง ไม่ใช้ค่าพวกนี้)
SCREEN_ROAD = [(0.52, 0.52, 0.54), (0.68, 0.67, 0.64), (0.78, 0.76, 0.72), (0.84, 0.83, 0.80)]
SCREEN_WATER = [(0.27, 0.55, 0.55), (0.40, 0.52, 0.50), (0.30, 0.50, 0.54)]
SCREEN_BANK = [(0.56, 0.47, 0.37), (0.42, 0.45, 0.30), (0.42, 0.45, 0.30)]
SCREEN_TREE = [(0.36, 0.53, 0.24), (0.42, 0.33, 0.24)]


# ---------------------------------------------------------------- ตัวช่วยสร้างโหนด
class Nodes:
    def __init__(self, tree):
        self.t = tree
        self.x = 0

    def new(self, kind, inputs=None, **props):
        n = self.t.nodes.new(kind)
        self.x += 180
        n.location = (self.x, 0)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (inputs or {}).items():
            self.put(n.inputs[k], v)
        return n

    def put(self, sock, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node):
            self.t.links.new(v.outputs[0], sock)
        elif sock.type == "RGBA" and len(v) == 3:
            sock.default_value = (*v, 1.0)
        else:
            sock.default_value = v

    def math(self, op, a, b=None, c=None, clamp=False):
        n = self.new("ShaderNodeMath", operation=op, use_clamp=clamp)
        for s, v in zip(n.inputs, (a, b, c)):
            if v is not None:
                self.put(s, v)
        return n.outputs[0]

    def mix(self, fac, a, b, blend="MIX"):
        n = self.new("ShaderNodeMix", data_type="RGBA", blend_type=blend)
        self.put(n.inputs[0], fac)
        self.put(n.inputs[6], a)
        self.put(n.inputs[7], b)
        return n.outputs[2]

    def step(self, lo, hi, v):
        n = self.new("ShaderNodeMapRange", interpolation_type="SMOOTHSTEP")
        for i, q in enumerate((v, lo, hi, 0.0, 1.0)):
            self.put(n.inputs[i], q)
        return n.outputs[0]


def haze_group():
    """หมอกแดดระยะไกล: ยิ่งไกลยิ่งกลืนกับสีฟ้า และบางลงบนที่สูง"""
    g = bpy.data.node_groups.new("หมอกระยะไกล (Haze)", "ShaderNodeTree")
    g.interface.new_socket("Shader", in_out="INPUT", socket_type="NodeSocketShader")
    for nm, val in (("ระยะหมอก (กม.)", HAZE_KM), ("ความเข้ม", 1.0)):
        s = g.interface.new_socket(nm, in_out="INPUT", socket_type="NodeSocketFloat")
        s.default_value = val
    g.interface.new_socket("Shader", in_out="OUTPUT", socket_type="NodeSocketShader")
    n = Nodes(g)
    i, o = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
    cam, geo, lp = n.new("ShaderNodeCameraData"), n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeLightPath")
    z = n.new("ShaderNodeSeparateXYZ", {0: geo.outputs["Position"]}).outputs[2]
    thin = n.math("MULTIPLY_ADD", n.step(100.0, 1500.0, z), -0.30, 1.0)
    far = n.math("MAXIMUM", n.math("SUBTRACT", cam.outputs["View Distance"], 1800.0), 0.0)    # ระยะใกล้ให้ใส
    d = n.math("DIVIDE", far, n.math("MULTIPLY", i.outputs[1], 1000.0))
    fac = n.math("SUBTRACT", 1.0, n.math("EXPONENT", n.math("MULTIPLY", n.math("MULTIPLY", d, thin), -1.0)))
    fac = n.math("MULTIPLY", n.math("MULTIPLY", fac, i.outputs[2], clamp=True), lp.outputs["Is Camera Ray"])
    tone = n.mix(n.step(0.15, 0.75, fac), HAZE_NEAR, HAZE_FAR)
    em = n.new("ShaderNodeEmission", {"Color": tone, "Strength": 1.0})
    mx = n.new("ShaderNodeMixShader", {0: fac, 1: i.outputs[0], 2: em})
    g.links.new(mx.outputs[0], o.inputs[0])
    return g


def material(name, build):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    n = Nodes(m.node_tree)
    sh = build(n)
    hz = n.new("ShaderNodeGroup")
    hz.node_tree = bpy.data.node_groups["หมอกระยะไกล (Haze)"]
    hz.inputs[1].default_value, hz.inputs[2].default_value = HAZE_KM, 1.0
    n.put(hz.inputs[0], sh)
    out = n.new("ShaderNodeOutputMaterial")
    n.put(out.inputs[0], hz)
    return m


def principled(n, col, rough=0.85, spec=0.3, **kw):
    b = n.new("ShaderNodeBsdfPrincipled", {"Base Color": col, "Roughness": rough, "Specular IOR Level": spec})
    for k, v in kw.items():
        n.put(b.inputs[k], v)
    return b.outputs[0]


def attr(n, name="col"):
    return n.new("ShaderNodeAttribute", attribute_name=name).outputs["Color"]


def noise(n, scale, detail=2.0, coord=None, rough=0.55):
    p = coord or n.new("ShaderNodeNewGeometry").outputs["Position"]
    return n.new("ShaderNodeTexNoise", {"Vector": p, "Scale": scale, "Detail": detail, "Roughness": rough}).outputs[0]


def bump(n, h, strength, dist):
    return n.new("ShaderNodeBump", {"Height": h, "Strength": strength, "Distance": dist}).outputs[0]


def ground_image(n, path, bounds):
    """ภาพพื้นดินที่ฉายลงจากด้านบนตามพิกัดจริง"""
    p = n.new("ShaderNodeSeparateXYZ", {0: n.new("ShaderNodeNewGeometry").outputs["Position"]})
    x0, y0, x1, y1 = bounds
    u = n.math("DIVIDE", n.math("SUBTRACT", p.outputs[0], x0), x1 - x0)
    v = n.math("DIVIDE", n.math("SUBTRACT", p.outputs[1], y0), y1 - y0)
    img = bpy.data.images.load(str(path), check_existing=True)
    if not img.packed_file:
        img.pack()
    t = n.new("ShaderNodeTexImage", {0: n.new("ShaderNodeCombineXYZ", {0: u, 1: v})}, image=img, extension="EXTEND", interpolation="Cubic")
    return t.outputs[0], p


def make_materials():
    haze_group()
    M = {}

    def wall(n):
        uv = n.new("ShaderNodeUVMap", uv_map="UVMap")
        s = n.new("ShaderNodeSeparateXYZ", {0: uv.outputs[0]})
        fu, fv = n.math("FRACT", s.outputs[0]), n.math("FRACT", s.outputs[1])
        inside = lambda f, a, b: n.math("MULTIPLY", n.math("GREATER_THAN", f, a), n.math("LESS_THAN", f, b))
        win = n.math("MULTIPLY", inside(fu, 0.20, 0.80), inside(fv, 0.30, 0.82))
        win = n.math("MULTIPLY", win, n.math("GREATER_THAN", s.outputs[1], 0.0))
        cell = n.new("ShaderNodeCombineXYZ", {0: n.math("FLOOR", s.outputs[0]), 1: n.math("FLOOR", s.outputs[1])})
        rand = n.new("ShaderNodeTexWhiteNoise", {0: cell}, noise_dimensions="3D").outputs[0]
        glass = n.mix(rand, (0.018, 0.024, 0.030), (0.085, 0.095, 0.100))
        dirt = n.math("MULTIPLY_ADD", noise(n, 0.25, 3), 0.35, 0.80)
        paint = n.mix(1.0, attr(n), n.new("ShaderNodeCombineXYZ", {0: dirt, 1: dirt, 2: dirt}), "MULTIPLY")
        return principled(n, n.mix(n.math("MULTIPLY", win, 0.88), paint, glass), n.math("MULTIPLY_ADD", win, -0.62, 0.85), 0.4)
    M["wall"] = material("ผนังอาคาร", wall)

    def roof(n):
        v = n.math("MULTIPLY_ADD", noise(n, 0.35, 4), 0.55, 0.72)
        return principled(n, n.mix(1.0, attr(n), n.new("ShaderNodeCombineXYZ", {0: v, 1: v, 2: v}), "MULTIPLY"), 0.62, 0.35)
    M["roof"] = material("หลังคา", roof)

    def flat(n):
        v = n.math("MULTIPLY_ADD", noise(n, 0.18, 5), 0.9, 0.52)
        return principled(n, n.mix(1.0, attr(n), n.new("ShaderNodeCombineXYZ", {0: v, 1: v, 2: v}), "MULTIPLY"), 0.9, 0.2)
    M["flat"] = material("ดาดฟ้า", flat)
    M["plain"] = material("ผนังวัด-อิฐ", lambda n: principled(n, n.mix(n.math("MULTIPLY", noise(n, 0.6, 4), 0.55), attr(n), (0.10, 0.08, 0.06)), 0.88, 0.2))

    def asphalt(n):
        v = noise(n, 0.05, 4)
        return principled(n, n.mix(v, (0.088, 0.088, 0.092), (0.142, 0.138, 0.134)), 0.8, 0.35)
    M["asphalt"] = material("ถนนใหญ่ (ยางมะตอย)", asphalt)
    M["concrete"] = material("ซอย (คอนกรีต)", lambda n: principled(n, n.mix(noise(n, 0.06, 4), (0.125, 0.120, 0.112), (0.215, 0.205, 0.188)), 0.88, 0.2))
    M["walk"] = material("ทางเท้า", lambda n: principled(n, n.mix(noise(n, 0.12, 3), (0.27, 0.25, 0.22), (0.38, 0.355, 0.32)), 0.9, 0.2))
    M["bridge"] = material("สะพาน", lambda n: principled(n, (0.33, 0.32, 0.30), 0.85, 0.2))

    def water(col, rip):
        def f(n):
            p = n.new("ShaderNodeNewGeometry").outputs["Position"]
            h = n.math("ADD", noise(n, 0.35, 3, p), n.math("MULTIPLY", noise(n, 0.05, 2, p), 1.5))
            return principled(n, col, 0.07, 0.5, IOR=1.33, Normal=bump(n, h, rip, 0.25))
        return f
    M["moat"] = material("น้ำคูเมือง", water((0.056, 0.115, 0.092), 0.08))
    M["river"] = material("น้ำแม่ปิง", water((0.075, 0.080, 0.050), 0.12))
    M["pond"] = material("น้ำคลอง-สระ", water((0.035, 0.062, 0.048), 0.08))
    M["bank_moat"] = material("ตลิ่งคูเมือง", lambda n: principled(n, n.mix(noise(n, 0.5, 3), (0.20, 0.13, 0.09), (0.30, 0.25, 0.19)), 0.9, 0.2))
    M["bank"] = material("ตลิ่งแม่น้ำ", lambda n: principled(n, n.mix(noise(n, 0.12, 4), (0.040, 0.055, 0.022), (0.105, 0.090, 0.060)), 0.95, 0.1))

    def zone(n):
        z, p = ground_image(n, C.BUILD / "zone_color.jpg", C.ZONE)
        t, _ = ground_image(n, C.BUILD / "terrain_color.jpg", C.TERRAIN)
        x0, y0, x1, y1 = C.ZONE
        e = None
        for s, a, b in ((0, x0, 1), (0, x1, -1), (1, y0, 1), (1, y1, -1)):
            d = n.math("MULTIPLY", n.math("SUBTRACT", p.outputs[s], a), b)
            e = d if e is None else n.math("MINIMUM", e, d)
        col = n.mix(n.step(0.0, 160.0, e), n.mix(1.0, t, (0.86, 0.90, 0.84), "MULTIPLY"), z)
        return principled(n, col, 0.95, 0.1, Normal=bump(n, noise(n, 0.4, 4), 0.35, 0.5))
    M["zone"] = material("พื้นดินในเมือง", zone)

    def terrain(n):
        t, p = ground_image(n, C.BUILD / "terrain_color.jpg", C.TERRAIN)
        z = p.outputs[2]
        forest = n.step(45.0, 130.0, z)
        h = n.math("ADD", noise(n, 0.055, 5, rough=0.65), n.math("MULTIPLY", noise(n, 0.011, 3), 0.8))
        tint = n.math("MULTIPLY_ADD", noise(n, 0.028, 5, rough=0.7), 0.75, 0.62)
        # ที่ราบนอกเขต: แตกพิกเซลดาวเทียม 10 ม. ให้มีผิวละเอียดขึ้น (เป็นลวดลายเท่านั้น ไม่ใช่อาคาร)
        pos = n.new("ShaderNodeNewGeometry").outputs["Position"]
        chip = n.new("ShaderNodeTexVoronoi", {"Vector": pos, "Scale": 1 / 13.0}, voronoi_dimensions="2D").outputs["Color"]
        chip = n.new("ShaderNodeSeparateColor", {0: chip}).outputs[0]
        fine = n.math("MULTIPLY_ADD", noise(n, 0.10, 4, pos, 0.7), 1.3, 0.30)
        lum = n.math("MULTIPLY", n.math("MULTIPLY_ADD", n.math("POWER", chip, 2.0), 0.95, 0.62), fine)
        plain = n.mix(1.0, n.mix(1.0, t, (0.92, 0.95, 0.88), "MULTIPLY"), n.new("ShaderNodeCombineXYZ", {0: lum, 1: lum, 2: lum}), "MULTIPLY")
        col = n.mix(forest, plain, n.mix(1.0, n.mix(1.0, t, (1.55, 1.45, 1.22), "MULTIPLY"), n.new("ShaderNodeCombineXYZ", {0: tint, 1: tint, 2: tint}), "MULTIPLY"))
        return principled(n, col, 0.95, 0.08, Normal=bump(n, h, n.math("MULTIPLY_ADD", forest, 0.75, 0.08), 9.0))
    M["terrain"] = material("ภูมิประเทศ (สีจากดาวเทียม)", terrain)
    M["far"] = material("ภูเขาไกล", lambda n: principled(n, n.mix(noise(n, 0.0012, 4), (0.035, 0.055, 0.028), (0.080, 0.090, 0.045)), 0.95, 0.05))

    def leaf(n):
        r = n.new("ShaderNodeObjectInfo").outputs["Random"]
        ramp = n.new("ShaderNodeValToRGB", {0: r})
        el = ramp.color_ramp.elements
        el[0].color, el[1].color = (0.030, 0.062, 0.018, 1), (0.098, 0.112, 0.030, 1)
        for pos, c in ((0.35, (0.044, 0.085, 0.022, 1)), (0.7, (0.068, 0.108, 0.030, 1))):
            el.new(pos).color = c
        g = n.new("ShaderNodeTexCoord").outputs["Object"]
        v = n.math("MULTIPLY_ADD", noise(n, 7.0, 3, g), 1.1, 0.45)
        col = n.mix(1.0, ramp.outputs[0], n.new("ShaderNodeCombineXYZ", {0: v, 1: v, 2: v}), "MULTIPLY")
        return principled(n, col, 0.75, 0.25, Normal=bump(n, noise(n, 12.0, 3, g), 0.8, 0.12))
    M["leaf"] = material("ใบไม้", leaf)
    M["trunk"] = material("ลำต้น", lambda n: principled(n, (0.09, 0.065, 0.045), 0.95, 0.1))
    return M


# ---------------------------------------------------------------- เมช
def collection(name, parent=None):
    c = bpy.data.collections.new(name)
    (parent or bpy.context.scene.collection).children.link(c)
    return c


def add_object(name, mesh, col):
    o = bpy.data.objects.new(name, mesh)
    col.objects.link(o)
    return o


def paint(me, rgb):
    """สีของแต่ละจุดสำหรับหน้าจอทำงาน"""
    a = me.color_attributes.new("col", "BYTE_COLOR", "POINT")
    a.data.foreach_set("color_srgb", np.column_stack([rgb, np.ones(len(rgb))]).astype("f4").ravel())


def from_photo(name, bounds, gain):
    """อ่านสีจากภาพพื้นดินตามตำแหน่ง x, y (เฉลี่ย 3 x 3 พิกเซล)"""
    img = bpy.data.images[name]
    w, h = img.size
    px = np.empty(w * h * 4, "f4")
    img.pixels.foreach_get(px)
    px = px.reshape(h, w, 4)[..., :3]
    x0, y0, x1, y1 = bounds

    def f(x, y):
        c = np.clip(((x - x0) / (x1 - x0) * w).astype(int), 1, w - 2)
        r = np.clip(((y - y0) / (y1 - y0) * h).astype(int), 1, h - 2)
        return np.clip(gain * sum(px[r + i, c + j] for i in (-1, 0, 1) for j in (-1, 0, 1)) / 9, 0, 1)
    return f


def mesh_from_npz(name, path, mats, col, colours=False, uv=False, screen=None):
    d = np.load(path)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(d["v"]))
    me.vertices.foreach_set("co", d["v"].ravel())
    me.loops.add(len(d["loop"]))
    me.loops.foreach_set("vertex_index", d["loop"])
    me.polygons.add(len(d["start"]))
    me.polygons.foreach_set("loop_start", d["start"])
    me.polygons.foreach_set("material_index", d["mat"].astype("i4"))
    for m in mats:
        me.materials.append(m)
    if uv:
        me.uv_layers.new(name="UVMap").uv.foreach_set("vector", d["uv"].ravel())
    if colours:
        a = me.color_attributes.new("col", "BYTE_COLOR", "CORNER")
        c = np.repeat(d["col"], d["count"], 0)
        a.data.foreach_set("color", np.column_stack([c, np.ones(len(c), "f4")]).astype("f4").ravel())
    elif callable(screen):
        paint(me, screen(d["v"][:, 0], d["v"][:, 1]))
    elif screen:
        c = np.empty((len(d["v"]), 3))
        c[d["loop"]] = np.repeat(np.array(screen)[d["mat"]], d["count"], 0)
        paint(me, c)
    me.update(calc_edges=True)
    bad = me.validate(verbose=False)
    o = add_object(name, me, col)
    print("  %-28s %8d หน้า%s" % (name, len(me.polygons), "  (ซ่อมเมช)" if bad else ""))
    return o


def grid_mesh(name, z, x0, y1, step, mat, col, drop=None, smooth=True, screen=None):
    ny, nx = z.shape
    x, y = np.meshgrid(x0 + step * np.arange(nx), y1 - step * np.arange(ny))
    z = z.copy()
    if drop is not None:
        z = drop(x, y, z)
    me = bpy.data.meshes.new(name)
    v = np.stack([x, y, z], -1).astype("f4").reshape(-1, 3)
    i = np.arange(nx * ny).reshape(ny, nx)
    f = np.stack([i[1:, :-1], i[1:, 1:], i[:-1, 1:], i[:-1, :-1]], -1).reshape(-1, 4)
    me.vertices.add(len(v)); me.vertices.foreach_set("co", v.ravel())
    me.loops.add(f.size); me.loops.foreach_set("vertex_index", f.ravel().astype("i4"))
    me.polygons.add(len(f)); me.polygons.foreach_set("loop_start", np.arange(0, f.size, 4, dtype="i4"))
    me.materials.append(mat)
    paint(me, screen(v[:, 0], v[:, 1]))
    me.update(calc_edges=True)
    if smooth:
        me.polygons.foreach_set("use_smooth", np.ones(len(f), bool))
    print("  %-28s %8d หน้า" % (name, len(f)))
    return add_object(name, me, col)


def tree_prototypes(M, light=False):
    """ต้นไม้ต้นแบบ 5 แบบ สูง 1 รัศมีพุ่ม 1 (ขยายตามขนาดจริงตอนวาง) light = แบบเหลี่ยมน้อยสำหรับหน้าจอทำงาน"""
    import bmesh
    from mathutils import Matrix, Vector, noise as mn
    col = bpy.data.collections.new("ต้นแบบต้นไม้ (หน้าจอ)" if light else "ต้นแบบต้นไม้ (เรนเดอร์)")
    rng = np.random.default_rng(5)
    for k in range(5):
        bm = bmesh.new()
        blobs = [((0, 0, 0.64), 0.74, 0.30)]
        for j in range(8):
            a = j / 8 * 2 * math.pi + rng.uniform(-0.3, 0.3)
            r = rng.uniform(0.40, 0.62)
            blobs.append(((r * math.cos(a), r * math.sin(a), rng.uniform(0.44, 0.72)), rng.uniform(0.34, 0.48), rng.uniform(0.15, 0.22)))
        if light:
            blobs = [((0, 0, 0.62), 0.92, 0.36)]
        for (x, y, z), rr, rz in blobs:
            res = bmesh.ops.create_icosphere(bm, subdivisions=1 if light else 2, radius=1.0)
            for v in res["verts"]:
                q = v.co.copy()
                w = 1 + 0.30 * mn.noise(q * 2.3 + Vector((k * 7.1 + x * 3, y * 3, z * 5)))
                v.co = Vector((x + q.x * rr * w, y + q.y * rr * w, z + q.z * rz * w))
        for f in bm.faces:
            f.smooth = True
        n0 = len(bm.faces)
        bmesh.ops.create_cone(bm, segments=6, radius1=0.075, radius2=0.045, depth=0.5, matrix=Matrix.Translation((0, 0, 0.24)))
        bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]:
            f.material_index = 1
        me = bpy.data.meshes.new(f"ต้นไม้แบบ {k + 1}" + (" (เบา)" if light else ""))
        bm.to_mesh(me); bm.free()
        me.materials.append(M["leaf"]); me.materials.append(M["trunk"])
        c = np.empty((len(me.vertices), 3))
        for q in me.polygons:
            c[list(q.vertices)] = SCREEN_TREE[q.material_index]
        paint(me, c)
        col.objects.link(bpy.data.objects.new(me.name, me))
    return col


def trees(M, col):
    d = np.load(C.BUILD / "trees.npz")
    n = len(d["x"])
    me = bpy.data.meshes.new("ตำแหน่งต้นไม้")
    me.vertices.add(n)
    me.vertices.foreach_set("co", np.column_stack([d["x"], d["y"], d["z"]]).astype("f4").ravel())
    rng = np.random.default_rng(3)
    s = me.attributes.new("size", "FLOAT_VECTOR", "POINT")
    s.data.foreach_set("vector", np.column_stack([d["r"], d["r"], d["h"]]).astype("f4").ravel())
    a = me.attributes.new("turn", "FLOAT", "POINT")
    a.data.foreach_set("value", rng.uniform(0, 2 * math.pi, n).astype("f4"))
    k = me.attributes.new("kind", "INT", "POINT")
    k.data.foreach_set("value", rng.integers(0, 5, n).astype("i4"))
    me.update()
    o = add_object("ต้นไม้", me, col)
    g = bpy.data.node_groups.new("วางต้นไม้ตามจุด", "GeometryNodeTree")
    g.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
    g.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
    N = Nodes(g)
    i, out = N.new("NodeGroupInput"), N.new("NodeGroupOutput")
    get = lambda nm, t: N.new("GeometryNodeInputNamedAttribute", {"Name": nm}, data_type=t).outputs[0]
    rot = N.new("FunctionNodeEulerToRotation", {0: N.new("ShaderNodeCombineXYZ", {2: get("turn", "FLOAT")})})
    view = N.new("GeometryNodeIsViewport").outputs[0]
    done = []
    for light in (False, True):
        ci = N.new("GeometryNodeCollectionInfo", {"Collection": tree_prototypes(M, light), "Separate Children": True, "Reset Children": True})
        sel = N.new("FunctionNodeCompare", {0: get("turn", "FLOAT"), 1: 1.0 if light else 99.0}, data_type="FLOAT", operation="LESS_THAN").outputs[0]
        done.append(N.new("GeometryNodeInstanceOnPoints", {
            "Points": i.outputs[0], "Selection": sel, "Instance": ci.outputs[0], "Pick Instance": True,
            "Instance Index": get("kind", "INT"), "Rotation": rot, "Scale": get("size", "FLOAT_VECTOR")}).outputs[0])
    sw = N.new("GeometryNodeSwitch", {"Switch": view, "False": done[0], "True": done[1]}, input_type="GEOMETRY")
    g.links.new(sw.outputs[0], out.inputs[0])
    o.modifiers.new("ต้นไม้", "NODES").node_group = g
    print("  %-28s %8d ต้น" % ("ต้นไม้", n))
    return o


# ---------------------------------------------------------------- แสง กล้อง การเรนเดอร์
def light_and_camera(col):
    from mathutils import Vector
    sc = bpy.context.scene
    w = bpy.data.worlds.new("ท้องฟ้า")
    sc.world = w
    w.use_nodes = True
    w.node_tree.nodes.clear()
    n = Nodes(w.node_tree)
    sky = n.new("ShaderNodeTexSky", sky_type="MULTIPLE_SCATTERING", sun_disc=False, sun_elevation=math.radians(SUN_EL),
                sun_rotation=math.radians(SUN_AZ), altitude=800.0, air_density=1.0, aerosol_density=1.3, ozone_density=1.2)
    bg = n.new("ShaderNodeBackground", {"Color": sky, "Strength": 0.032})
    up = n.new("ShaderNodeSeparateXYZ", {0: n.new("ShaderNodeTexCoord").outputs["Generated"]}).outputs[2]
    ramp = n.new("ShaderNodeValToRGB", {0: n.math("MULTIPLY", up, 2.0)})
    el = ramp.color_ramp.elements
    el[0].position, el[0].color = 0.0, (*HAZE_FAR, 1)
    el[1].position, el[1].color = 1.0, (0.10, 0.22, 0.50, 1)
    for pos, c in ((0.05, (0.52, 0.64, 0.79, 1)), (0.18, (0.31, 0.47, 0.74, 1)), (0.45, (0.20, 0.36, 0.66, 1))):
        el.new(pos).color = c
    seen = n.new("ShaderNodeBackground", {"Color": ramp.outputs[0], "Strength": 1.0})
    lp = n.new("ShaderNodeLightPath")       # กล้องและเงาสะท้อนในน้ำเห็นท้องฟ้าชุดเดียวกัน
    see = n.math("MAXIMUM", lp.outputs["Is Camera Ray"], lp.outputs["Is Glossy Ray"])
    mix = n.new("ShaderNodeMixShader", {0: see, 1: bg, 2: seen})
    out = n.new("ShaderNodeOutputWorld")
    n.put(out.inputs[0], mix)

    sun = bpy.data.lights.new("ดวงอาทิตย์", "SUN")
    sun.energy, sun.angle, sun.color = 4.8, math.radians(0.6), (1.0, 0.835, 0.623)   # สัดส่วนแดด:ฟ้า ตามแบบจำลองท้องฟ้า
    so = add_object("ดวงอาทิตย์", sun, col)
    a, e = math.radians(SUN_AZ), math.radians(SUN_EL)
    d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e)))
    so.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    so.location = (0, 0, 2500)

    cam = bpy.data.cameras.new("กล้องหลัก")
    cam.lens, cam.clip_start, cam.clip_end = CAM["lens"], 5.0, 150000.0
    co = add_object("กล้องหลัก", cam, col)
    co.location = CAM["loc"]
    co.rotation_euler = (math.radians(90 + CAM["pitch"]), 0.0, -math.radians(CAM["heading"]))
    sc.camera = co


def render_settings():
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    c = sc.cycles
    c.device, c.samples, c.use_adaptive_sampling, c.adaptive_threshold = "CPU", 96, True, 0.015
    c.use_denoising = True
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces = 6, 3, 3, 2
    c.sample_clamp_indirect = 6.0
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = 2400, 1600, 100
    sc.render.image_settings.file_format = "PNG"
    sc.view_settings.view_transform = "AgX"
    for look in ("AgX - High Contrast", "High Contrast"):
        try:
            sc.view_settings.look = look
            break
        except TypeError:
            pass
    sc.view_settings.exposure = 0.85
    sc.unit_settings.system, sc.unit_settings.length_unit = "METRIC", "METERS"


CREDIT = """เชียงใหม่ 3 มิติ - เขตรอบคูเมือง
1 หน่วย = 1 เมตร | X = ตะวันออก, Y = เหนือ | Z = 0 คือ 310 ม. เหนือระดับน้ำทะเล

เครดิตที่ต้องแสดงเมื่อเผยแพร่ภาพหรือไฟล์นี้
- Map data (c) OpenStreetMap contributors, available under the Open Database License (ODbL)
  https://www.openstreetmap.org/copyright
- Terrain: produced using Copernicus WorldDEM-30 (c) DLR e.V. 2010-2014 and (c) Airbus Defence and Space GmbH 2014-2018
  provided under COPERNICUS by the European Union and ESA; all rights reserved
- Building heights: Google Open Buildings 2.5D Temporal (CC BY 4.0)
- Tree heights: Meta & World Resources Institute (CC BY 4.0), source imagery (c) 2016 Maxar
- Contains modified Copernicus Sentinel data 2026

เมื่อแจกไฟล์ .blend ต่อ ให้คงข้อความนี้ไว้ด้วย
- ข้อมูลส่วนที่มาจาก OpenStreetMap ใช้สัญญาอนุญาต ODbL 1.0
- The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability
  for any use of the Copernicus WorldDEM-30

ดูรายละเอียดใน CREDITS.md
"""


def workspace():
    """ตั้งหน้าจอทำงานให้เปิดไฟล์แล้วเห็นฉากผ่านกล้องทันที"""
    for scr in bpy.data.screens:
        for area in scr.areas:
            for sp in area.spaces:
                if sp.type != "VIEW_3D":
                    continue
                sp.clip_start, sp.clip_end = 5.0, 150000.0
                sp.shading.type, sp.shading.color_type, sp.shading.light = "SOLID", "VERTEX", "STUDIO"
                sp.shading.background_type, sp.shading.background_color = "VIEWPORT", (0.42, 0.56, 0.72)
                if sp.region_3d:
                    sp.region_3d.view_perspective = "CAMERA"
                    sp.region_3d.view_distance = 5000.0
    bpy.data.texts.new("อ่านก่อน-เครดิต").write(CREDIT)


def main(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    M = make_materials()
    B = C.BUILD
    c_b, c_r, c_w = collection("1 อาคาร"), collection("2 ถนนและสะพาน"), collection("3 น้ำ")
    c_t, c_g, c_l = collection("4 ต้นไม้"), collection("5 พื้นดินและภูเขา"), collection("6 แสงและกล้อง")
    slots = [M["wall"], M["roof"], M["flat"], M["plain"]]
    for key, name in (("general", "อาคารทั่วไป"), ("tall", "อาคารสูง 20 ม.ขึ้นไป"), ("temple", "วิหาร-อุโบสถ"),
                      ("chedi", "เจดีย์"), ("wall", "กำแพงเมือง-ประตู-แจ่ง")):
        mesh_from_npz(name, B / f"b_{key}.npz", slots, c_b, colours=True, uv=True)
    mesh_from_npz("ถนน", B / "roads.npz", [M["asphalt"], M["concrete"], M["walk"], M["bridge"]], c_r, screen=SCREEN_ROAD)
    mesh_from_npz("ผิวน้ำ", B / "water.npz", [M["moat"], M["river"], M["pond"]], c_w, screen=SCREEN_WATER)
    mesh_from_npz("ตลิ่ง", B / "banks.npz", [M["bank_moat"], M["bank"], M["bank"]], c_w, screen=SCREEN_BANK)
    mesh_from_npz("ผิวน้ำนอกเขต", B / "water_far.npz", [M["moat"], M["river"], M["pond"]], c_w, screen=SCREEN_WATER)
    trees(M, c_t)
    mesh_from_npz("พื้นดินในเมือง", B / "zone_ground.npz", [M["zone"]], c_g, screen=from_photo("zone_color.jpg", C.ZONE, 1.45))

    x0, y0, x1, y1 = C.ZONE
    g = np.load(B / "ground.npz")

    def hole(x, y, z):      # กดภูมิประเทศใต้เขตเมืองลง ไม่ให้ชนกับพื้นดินละเอียด
        ins = (x > x0) & (x < x1) & (y > y0) & (y < y1)
        return np.where(ins, z - 25, z)
    grid_mesh("ภูมิประเทศ-ดอยสุเทพ", g["z"], float(g["x0"]), float(g["y1"]), float(g["step"]), M["terrain"], c_g, hole,
              screen=from_photo("terrain_color.jpg", C.TERRAIN, 1.9))
    f = np.load(B / "far.npz")
    tx0, ty0, tx1, ty1 = C.TERRAIN

    def under(x, y, z):
        ins = (x > tx0 + 200) & (x < tx1 - 200) & (y > ty0 + 200) & (y < ty1 - 200)
        return np.where(ins, z - 400, z - 6)
    grid_mesh("ภูเขาไกล", f["z"], float(f["x0"]), float(f["y1"]), float(f["step"]), M["far"], c_g, under,
              screen=lambda x, y: np.full((len(x), 3), (0.50, 0.58, 0.56)))
    light_and_camera(c_l)
    render_settings()
    st = json.loads((B / "buildings.json").read_text())["stats"]
    bpy.context.scene["จำนวนอาคาร"] = st["total"]
    workspace()
    path = Path(path).resolve()
    path.parent.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(path), compress=True)
    print("บันทึก %s  %.1f MB" % (path, path.stat().st_size / 1e6))


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:]
    main(args[0] if args else C.HERE / "chiangmai_moat.blend")
