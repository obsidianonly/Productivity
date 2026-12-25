"""ลายผนังเฉพาะเมืองสงขลา 16 แบบ (ปั้นใน Blender ด้วยเครื่องมือชุดเดียวกับ 22_muay_fronts.py)

ใช้งาน:  python 30_songkhla_fronts.py [ชื่อแผ่น ...]     ไม่ใส่ชื่อ = ทำทุกแผ่น แล้วรวมเป็น muay/sk/tex/fronts-sk.webp กับ fronts-sk-mask.webp
แผ่นละ 4.0 x 3.3 ม. ออกแบบเองตามลักษณะของอาคารจริง ไม่ได้ใช้ภาพถ่าย
"""
import importlib.util
import json
import math
import sys

import config as C

spec = importlib.util.spec_from_file_location("fronts22", C.HERE / "scripts" / "22_muay_fronts.py")
F = importlib.util.module_from_spec(spec)
spec.loader.exec_module(F)
B, W, H, NONE, T = F.B, F.W, F.H, F.NONE, {}


def tile(fn):
    T[fn.__name__] = fn
    return fn


def arch(s, mat, cx, r, zc, y0, y1, w=.07, n=18, point=0.0):
    """ขอบซุ้มโค้ง (point > 0 = โค้งแหลมแบบอิสลาม)"""
    P = []
    for k in range(n + 1):
        a = math.pi * k / n
        P.append((-math.cos(a), math.sin(a) + point * (1 - abs(math.cos(a))) ** 2))
    for (a, b), (c, d) in zip(P, P[1:]):
        q = 1 + w / r
        s.poly(mat, [(cx + a * r, zc + b * r), (cx + c * r, zc + d * r), (cx + c * r * q, zc + d * r * q), (cx + a * r * q, zc + b * r * q)], y0, y1)


def bigarch(s, mat, cx, r, zc, y, n=18, point=0.0):
    """แผ่นทึบรูปซุ้มโค้ง"""
    s.poly(mat, [(cx - math.cos(math.pi * k / n) * r, zc + (math.sin(math.pi * k / n) + point * (1 - abs(math.cos(math.pi * k / n))) ** 2) * r) for k in range(n + 1)][::-1], y, y + .02)


@tile
def c_breeze(s):
    """ศาล: แผงบล็อกช่องลมสีขาวสลับหน้าต่างคู่"""
    s.wall([(.12, 1.92, .30, 3.0), (2.24, 3.84, .95, 2.75)])
    s.box(s.dark, .12, 1.92, .26, .30, .30, 3.0)
    for i in range(6):
        for j in range(12):
            x, z = .12 + i * .30, .30 + j * .225
            s.box(s.white, x + .04, x + .26, -.012, .14, z, z + .05)            # ช่องลมรีแนวนอน ขอบมน
            s.box(s.white, x + .04, x + .26, -.012, .14, z + .175, z + .225)
            s.box(s.white, x, x + .04, -.020, .14, z, z + .225)
            s.box(s.white, x + .26, x + .30, -.020, .14, z, z + .225)
    s.room(2.24, 3.84, .95, 2.75, 1.2, (.30, .30, .28))
    s.frame(s.white, 2.24, 3.84, .95, 2.75, .06, .02, .10, [3.04], [2.30])
    s.glass(2.28, 3.80, .99, 2.71)
    s.slab(2.10, 3.98, .88, .12, .07)


@tile
def c_band(s):
    """ศาลชั้นบนสุด: แถบกระจกเข้มยาวต่อเนื่อง"""
    s.wall([(-.6, W + .6, .75, 2.70)])
    s.room(-.6, W + .6, .75, 2.70, 1.4, (.22, .22, .21))
    for x in (0, 1, 2, 3, 4):
        s.box(s.white, x - .035, x + .035, .0, .10, .75, 2.70)
    s.box(s.white, -.6, W + .6, -.01, .09, 2.18, 2.24)
    s.box(s.white, -.6, W + .6, -.05, .10, .68, .78)
    s.glass(-.6, W + .6, .78, 2.70)


@tile
def c_wing(s):
    """ปีกศาล: หน้าต่างบานใหญ่ ใต้กันสาดปูน"""
    s.wall([(.35, 3.65, .62, 2.62)])
    s.room(.35, 3.65, .62, 2.62, 1.4, (.28, .28, .27))
    s.frame(s.white, .35, 3.65, .62, 2.62, .06, .02, .10, [1.17, 2.0, 2.83], [2.05])
    s.glass(.40, 3.60, .66, 2.58)
    s.slab(.12, 3.88, 2.72, .60, .12)
    s.box(s.paint, .25, 3.75, -.08, .02, .52, .62)


@tile
def s_louvre(s):
    """อัฒจันทร์ข้าง: ครีบตั้งขาวสลับเงา"""
    s.box(s.dark, -.6, W + .6, .30, .34, -.6, H + .6)
    for k in range(-2, 18):
        x = k * .25
        s.box(s.white, x + .02, x + .15, -.10, .28, -.6, H + .6)
    s.box(s.white, -.6, W + .6, -.12, .30, 3.10, 3.30)


@tile
def s_glass(s):
    """สนามกีฬา: กระจกเขียวอมฟ้าเส้นบาง"""
    s.box(s.m.get("teal", (.10, .30, .32), NONE, noise=.06), -.6, W + .6, .20, .24, -.6, H + .6)
    for x in (0, .8, 1.6, 2.4, 3.2, 4.0):
        s.box(s.alu, x - .02, x + .02, .0, .10, -.6, H + .6)
    for z in (0, 1.1, 2.2, 3.3):
        s.box(s.alu, -.6, W + .6, -.01, .09, z - .02, z + .02)
    s.glass(-.6, W + .6, -.6, H + .6, tint=(.62, .86, .86))


@tile
def s_red(s):
    """สนามกีฬา: แผ่นโลหะบุผนัง (ย้อมสีทีหลัง) มีรอยต่อ"""
    s.box(s.paint, -.6, W + .6, .0, .06, -.6, H + .6)
    for x in (0, 1.333, 2.667, 4.0):
        s.box(s.dark, x - .008, x + .008, -.004, .01, -.6, H + .6)
    for z in (0, .825, 1.65, 2.475, 3.3):
        s.box(s.dark, -.6, W + .6, -.004, .01, z - .008, z + .008)


def pilaster(s, xs, w=.17):
    for x in xs:
        s.box(s.paint, x - w, x + w, -.09, .1, -.6, H + .6)
        s.box(s.paint, x - w - .04, x + w + .04, -.12, .1, H - .46, H - .34)
        s.box(s.paint, x - w - .04, x + w + .04, -.12, .1, .0, .18)


@tile
def p_sino_a(s):
    """ชั้นบนชิโน-โปรตุกีส: หน้าต่างโค้งสามช่อง บานเกล็ดเขียว ลายปูนปั้น"""
    g, r = s.m.get("shutg", (.16, .33, .27), NONE, noise=.12, scale=4), .38
    s.wall([(cx - r, cx + r, .48, 2.20) for cx in (.80, 2.0, 3.20)])
    for cx in (.80, 2.0, 3.20):
        s.room(cx - r, cx + r, .48, 2.20, .9, (.16, .13, .10))
        for a in (cx - r + .02, cx + .01):
            B.shutter(s, a, a + r - .03, .50, 2.18, g, .02)
        bigarch(s, s.col((.45, .36, .16)), cx, r, 2.22, -.02)
        for a in (.25, .5, .75):
            c, q = math.cos(math.pi * a), math.sin(math.pi * a)
            s.poly(s.white, [(cx - .015, 2.22), (cx + .015, 2.22), (cx + c * r + .015, 2.22 + q * r), (cx + c * r - .015, 2.22 + q * r)], -.04, -.02)
        arch(s, s.white, cx, r, 2.22, -.09, .0, .09)
        s.box(s.white, cx - .06, cx + .06, -.12, .0, 2.58, 2.78)
        s.box(s.white, cx - r - .12, cx + r + .12, -.12, .0, .38, .47)
        for k in range(-2, 3):
            s.box(s.white, cx + k * .15 - .03, cx + k * .15 + .03, -.06, .0, .16, .34)
    pilaster(s, (0, W))
    pilaster(s, (1.4, 2.6), .07)
    F.cornice(s, H - .24, .16, .12)


@tile
def p_sino_b(s):
    """ชั้นบนชิโน-โปรตุกีส: หน้าต่างคู่บานเกล็ดฟ้า ช่องแสงกระจกสี"""
    g = s.m.get("shutb", (.20, .40, .46), NONE, noise=.14, scale=4)
    P = ((.38, 1.68), (2.32, 3.62))
    s.wall([(a, b, .45, 2.58) for a, b in P])
    for a, b in P:
        m = (a + b) / 2
        s.room(a, b, .45, 2.58, .9, (.16, .13, .10))
        s.frame(s.white, a, b, .45, 2.58, .05, .0, .10, [m], [2.08])
        for x in (a + .05, m + .025):
            B.shutter(s, x, x + (b - a) / 2 - .08, .50, 2.04, g, .02)
        for k in range(4):
            x = a + .07 + k * (b - a - .1) / 4
            s.box(s.col(((.55, .12, .08), (.10, .32, .20), (.62, .48, .10), (.12, .22, .46))[k]), x, x + (b - a) / 4 - .05, .03, .05, 2.14, 2.52)
        s.box(s.paint, a - .10, b + .10, -.12, .0, 2.62, 2.72)
        s.poly(s.paint, [(a - .02, 2.72), (b + .02, 2.72), (m, 2.96)], -.08, .0)
        s.box(s.paint, a - .10, b + .10, -.12, .0, .34, .44)
    pilaster(s, (0, W))
    F.cornice(s, H - .22, .14, .10)


@tile
def p_china(s):
    """ชั้นบนตึกจีน: ผนังปูนเก่า บานไม้แคบเรียงแถว ลูกกรงฉลุ"""
    s.wall([(.45, 3.55, .55, 2.45)])
    s.room(.45, 3.55, .55, 2.45, .9, (.14, .11, .08))
    s.frame(s.teakd, .45, 3.55, .55, 2.45, .07, -.03, .08, [1.23, 2.0, 2.77], [1.95])
    for k in range(4):
        x = .53 + k * .77
        if k in (0, 3):
            B.shutter(s, x, x + .66, .62, 1.90, s.teakd, .0)
        else:
            for i in range(7):
                s.box(s.teak, x + i * .098, x + i * .098 + .022, .0, .04, .62, 1.90)
        for i in range(4):
            s.poly(s.teak, [(x + .08 + i * .165, 2.02), (x + .15 + i * .165, 2.20), (x + .08 + i * .165, 2.38), (x + .01 + i * .165, 2.20)], .0, .03)
    s.box(s.teakd, .30, 3.70, -.10, .02, .44, .54)
    s.box(s.paint, -.6, W + .6, -.07, .1, 2.92, 3.04)
    s.box(s.m.get("stain", (.36, .33, .28), NONE, noise=.3, streak=.6), -.6, W + .6, -.003, .002, 2.70, 2.92)
    s.box(s.paint, -.6, W + .6, -.05, .1, .0, .16)


def walkway(s, col, wall=True):
    """ทางเดินใต้ตึก (หงอคาขี่): เสาหน้า พื้นกระเบื้อง ผนังร้านร่นเข้าไป"""
    for x in (0, W):
        s.box(s.paint, x - .24, x + .24, -.04, .40, -.6, 2.72)
        s.box(s.paint, x - .29, x + .29, -.09, .45, 2.42, 2.54)
        s.box(s.paint, x - .29, x + .29, -.09, .45, -.1, .22)
    s.box(s.paint, -.6, W + .6, -.04, .40, 2.72, H + .6)
    F.cornice(s, H - .22, .14, .10)
    if wall:
        s.box(s.m.get("wk" + str(col), col, NONE, noise=.10, streak=.3), -.6, W + .6, 1.7, 1.9, -.2, H + .6)
    s.box(s.m.get("tilef", (.40, .20, .13), NONE, noise=.12), -.6, W + .6, .0, 1.7, -.1, .0)
    s.box(s.conc, -.6, W + .6, -.12, .0, -.6, .12)


@tile
def q_five(s):
    """ชั้นล่างตึกแถวเมืองเก่า: ทางเดินใต้ตึก ประตูไม้พับ ป้ายไม้ โคมแดง"""
    walkway(s, (.44, .42, .36))
    s.box(s.teakd, .70, 3.30, 1.62, 1.70, .0, 2.15)
    for k in range(6):
        B.shutter(s, .75 + k * .42, .75 + k * .42 + .39, .06, 2.05, s.teak, 1.60)
    s.box(s.col((.36, .05, .04)), 1.05, 2.95, 1.54, 1.62, 2.22, 2.62)
    s.box(s.col((.62, .46, .12)), 1.10, 2.90, 1.525, 1.54, 2.26, 2.58)
    s.box(s.col((.36, .05, .04)), 1.14, 2.86, 1.515, 1.53, 2.30, 2.54)
    for k in range(3):
        s.box(s.col((.66, .50, .14)), 1.40 + k * .48, 1.64 + k * .48, 1.50, 1.52, 2.34, 2.50)
    for x in (.98, 3.02):
        s.cyl(s.dark, (x, .8, 2.72), (x, .8, 2.50), .01, 5)
        s.blob(s.col((.62, .06, .04)), x, .8, 2.33, .17, 2, 1, .85)
        s.box(s.col((.66, .50, .14)), x - .06, x + .06, .74, .86, 2.14, 2.19)


@tile
def q_board(s):
    """ชั้นล่างตึกเก่า: ประตูแผ่นไม้ฟ้าซีด ช่องลมเหนือประตู ม้านั่ง"""
    walkway(s, (.50, .48, .42))
    c = s.m.get("fade", (.30, .44, .46), NONE, noise=.25, streak=.5)
    s.box(s.teakd, .60, 3.40, 1.64, 1.70, .0, 2.50)
    for k in range(9):
        x = .66 + k * .30
        s.box(c, x, x + .275, 1.58, 1.64, .05, 2.02)
    s.box(s.steel, .66, 3.34, 1.555, 1.58, .98, 1.02)
    for k in range(14):
        s.box(c, .68 + k * .19, .74 + k * .19, 1.58, 1.64, 2.10, 2.44)
    s.box(s.teak, .75, 1.95, .95, 1.30, .38, .44)
    for x in (.82, 1.84):
        s.box(s.teakd, x, x + .06, 1.0, 1.25, .0, .38)
    s.pot(3.12, .9, 0, .28, 1.8, s.clay)


@tile
def q_cafe(s):
    """ชั้นล่างตึกเก่าทำเป็นร้านกาแฟ: กรอบเหล็กดำ ไฟอุ่น เคาน์เตอร์"""
    walkway(s, (.16, .14, .12), False)
    s.room(.55, 3.45, .0, 2.40, 1.9, (.42, .32, .22), y=1.72)
    s.box(s.glowc, .8, 3.2, 2.4, 2.5, 2.33, 2.37)
    s.box(s.paint, -.6, .55, 1.62, 1.72, -.2, H)
    s.box(s.paint, 3.45, W + .6, 1.62, 1.72, -.2, H)
    s.box(s.paint, .5, 3.5, 1.62, 1.72, 2.40, H)
    s.box(s.teak, 1.0, 2.6, 2.6, 3.0, .0, 1.0)
    for k in range(4):
        s.blob(s.glow, .95 + k * .68, 2.2, 1.95, .07, 2)
        s.box(s.teakd, .8, 3.1, 3.3, 3.45, 1.25 + k * .28, 1.28 + k * .28)
    for k in range(16):
        s.box(s.col(s.r.choice([(.55, .42, .28), (.20, .34, .30), (.58, .56, .50), (.45, .16, .10)])), .85 + k * .14, .93 + k * .14, 3.28, 3.40, 1.28 + (k % 3) * .28, 1.46 + (k % 3) * .28)
    s.frame(s.dark, .55, 3.45, .0, 2.40, .05, 1.60, 1.68, [1.50, 2.48], [1.98])
    s.glass(.6, 3.4, .06, 2.36, y=1.65)
    for x in (.85, 1.25):
        s.cyl(s.teak, (x, 1.0, .42), (x, 1.0, .47), .16, 14)
        s.cyl(s.dark, (x, 1.0, .0), (x, 1.0, .42), .02, 6)
    s.pot(3.05, .8, 0, .30, 2.0, s.conc)


@tile
def r_china(s):
    """กระเบื้องกาบกล้วยแบบจีน: ลอนครึ่งวงกลมเรียงจากสันลงชายคา"""
    m = s.m.get("rch", (.62, .60, .57), F.B.PAINT, noise=.30, scale=5, streak=.4)
    s.box(m, -.6, W + .6, .10, .14, -.6, H + .6, .55)
    for k in range(-1, 18):
        x = k * .25 + .125
        for j in range(-1, 9):
            z = j * .4125
            s.cyl(m, (x, .09, z), (x, .06, z + .43), .075, 10, .85 + .3 * s.r.random())


@tile
def m_arch(s):
    """มัสยิด: ช่องหน้าต่างโค้งแหลม กรอบเขียว ลายฉลุเรขาคณิต"""
    g = s.m.get("isl", (.10, .36, .24), NONE, noise=.08)
    for cx in (1.0, 3.0):
        s.box(s.m.get("isd", (.10, .13, .13), NONE), cx - .52, cx + .52, -.01, .0, .55, 1.95)
        bigarch(s, s.m.get("isd", (.10, .13, .13), NONE), cx, .52, 1.95, -.02, point=.35)
        arch(s, g, cx, .52, 1.95, -.08, .0, .10, point=.35)
        for x in (cx - .62, cx + .52):
            s.box(g, x, x + .10, -.08, .0, .50, 1.95)
        s.box(g, cx - .70, cx + .70, -.12, .0, .42, .52)
        for i in range(5):
            for j in range(7):
                x, z = cx - .41 + i * .205, .72 + j * .205
                s.poly(s.white, [(x - .075, z), (x, z - .075), (x + .075, z), (x, z + .075)], -.03, -.015)
        s.box(s.white, cx - .02, cx + .02, -.04, -.01, .55, 2.45)
    s.box(g, -.6, W + .6, -.06, .0, 2.98, 3.06)
    s.box(s.white, -.6, W + .6, -.10, .0, 3.12, H + .6)
    s.box(s.paint, -.6, W + .6, .0, .1, -.6, H + .6)


@tile
def z_zinc(s):
    """โรงสีเก่า: สังกะสีลอนทาสี มีหน้าต่างไม้บานกระทุ้ง (ย้อมสีทีหลัง)"""
    p = s.paint
    for k in range(-8, 60):
        s.cyl(p, (k * .08, .02, -.6), (k * .08, .02, H + .6), .034, 8, .82 + .3 * s.r.random())
    s.box(p, -.6, W + .6, .02, .06, -.6, H + .6)
    for z in (1.08, 2.24):
        s.box(s.steel, -.6, W + .6, -.022, -.012, z, z + .02)
    s.box(s.dark, 1.45, 2.55, -.03, .0, 1.30, 2.10)
    s.frame(s.teakd, 1.38, 2.62, 1.23, 2.17, .07, -.07, -.01, [2.0])


@tile
def a_mural(s):
    """ภาพวาดผนังเมืองเก่า: เรือกอและ ทะเล เกาะ พระอาทิตย์ แมว"""
    s.box(s.paint, -.6, W + .6, .0, .06, -.6, H + .6)
    q = lambda c, P, y: s.poly(s.col(c, .10), P, -y, -y + .002)
    q((.62, .50, .30), [(0, 0), (W, 0), (W, H), (0, H)], .004)
    q((.30, .48, .54), [(0, 1.45), (W, 1.45), (W, H), (0, H)], .006)
    q((.62, .30, .12), [(2.9 + .42 * math.cos(a * .35), 2.45 + .42 * math.sin(a * .35)) for a in range(18)], .008)
    q((.16, .30, .26), [(.2, 1.45), (1.9, 1.45), (1.45, 1.72), (1.0, 1.95), (.6, 1.78)], .008)
    q((.10, .30, .36), [(0, .95), (W, .95), (W, 1.48), (0, 1.48)], .010)
    for k in range(9):
        q((.60, .62, .56), [(k * .46 + .05, 1.10 + (k % 3) * .10), (k * .46 + .33, 1.10 + (k % 3) * .10), (k * .46 + .19, 1.13 + (k % 3) * .10)], .012)
    q((.56, .10, .06), [(.75, 1.05), (3.05, 1.05), (3.55, 1.60), (3.42, 1.62), (2.95, 1.30), (.95, 1.30), (.50, 1.62), (.38, 1.60)], .014)
    q((.66, .50, .10), [(.72, 1.18), (3.10, 1.18), (3.18, 1.27), (.66, 1.27)], .016)
    q((.10, .28, .46), [(.80, 1.08), (3.02, 1.08), (3.06, 1.14), (.74, 1.14)], .016)
    for k in range(9):
        q((.70, .68, .60), [(.98 + k * .24, 1.19), (1.06 + k * .24, 1.225), (.98 + k * .24, 1.26), (.90 + k * .24, 1.225)], .018)
    q((.06, .05, .05), [(.55, .0), (1.25, .0), (1.28, .45), (1.12, .72), (1.16, 1.00), (1.06, .90), (.90, .90), (.80, 1.00), (.80, .72), (.62, .45)], .018)
    for x in (.90, 1.02):
        q((.70, .60, .10), [(x, .78), (x + .05, .78), (x + .025, .84)], .020)


NAMES = list(T)


def pack():
    import numpy as np
    from PIL import Image
    N, OUT = B.PX, C.HERE / "muay" / "sk"
    col, msk = Image.new("RGB", (4 * N, 4 * N)), Image.new("L", (2 * N, 2 * N))
    for i, n in enumerate(NAMES):
        a = np.asarray(Image.open(B.OUT / f"{n}.png"))
        x, y = i % 4, i // 4
        col.paste(Image.fromarray(a[..., :3]), (x * N, y * N))
        msk.paste(Image.fromarray(a[..., 3]).resize((N // 2, N // 2), Image.Resampling.BOX), (x * N // 2, y * N // 2))
    col.save(OUT / "tex" / "fronts-sk.webp", quality=80, method=6)
    msk.save(OUT / "tex" / "fronts-sk-mask.webp", quality=72, method=6)
    (OUT / "data" / "fronts-sk.json").write_text(json.dumps(NAMES, separators=(",", ":")))
    print("  fronts", len(NAMES), "แผ่น", (OUT / "tex" / "fronts-sk.webp").stat().st_size)


if __name__ == "__main__":
    import bpy
    B.OUT.mkdir(parents=True, exist_ok=True)
    pick = [n for n in sys.argv[1:] if n in T]
    if sys.argv[1:] == ["pack"]:
        sys.exit(pack())
    sc = B.setup(W, H)
    s = B.Set("cal")
    s.m.get("cal", (.8, .8, .8), NONE, noise=0)
    s.wall(mat=s.m.all["cal"][0])
    for m, (v, f, tone, _) in s.parts.items():
        me = bpy.data.meshes.new("c")
        me.from_pydata(v, [], f)
        at = me.color_attributes.new("tone", "FLOAT_COLOR", "CORNER")
        at.data.foreach_set("color", [1.0] * (4 * sum(len(q) for q in f)))
        me.materials.append(m)
        sc.collection.objects.link(bpy.data.objects.new("c", me))
    cal = B.OUT / f"_cal{pick[0] if pick else ''}.exr"
    gain = .8 / float(B.shoot(sc, cal).mean())
    for n in NAMES:
        if not pick or n in pick:
            B.make(n, T[n], W, H, gain)
    if not pick:
        pack()
