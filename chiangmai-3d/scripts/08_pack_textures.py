"""ขั้นที่ 8: ทำผิวพื้น (ยางมะตอย ปูน ดิน หญ้า ทราย ขอบทาง) ด้วยคณิตศาสตร์ แล้วรวมผิวทั้งหมดเป็นภาพแผ่นใหญ่ให้เกมโหลด

ใช้งาน:  python 08_pack_textures.py          (หลังทำขั้นที่ 7)
ผลลัพธ์: game/tex/tiles0-3.webp (สี), mask0-3.webp (ที่ย้อมสีได้/กระจก), tiles.json (ลำดับชื่อแผ่น)
"""
import json

import numpy as np
from PIL import Image, ImageDraw

import config as C

SRC, OUT = C.BUILD / "tiles", C.HERE / "game" / "tex"
N, COLS = 512, 4
# แผ่นที่อยู่ติดกันใช้เป็นชุดเดียวกันได้ (เกมสุ่มเลือกในชุด) ห้ามสลับลำดับโดยไม่ดู js/city.js
ORDER = """u_slide_a u_slide_b u_slide_c u_balc_a u_balc_b u_vent u_wood_a u_wood_b u_wood_c u_house_a u_house_b u_hotel_a u_hotel_b u_apart u_school u_glass
w_plain_a w_plain_b w_block w_wood g_shut_a g_shut_b g_open_a g_open_b g_glass_a g_glass_b g_cafe_a g_cafe_b g_spa g_wood_a g_wood_b g_house_door
g_house_win g_garage g_hotel g_mart g_school g_wat t_win t_door t_gable t_lai t_teak t_brick r_lanna r_tile r_wave r_metal
r_deck f_paver f_brick f_stone f_asph f_conc f_dirt f_grass f_sand k_red k_yel plain""".split()
R = np.random.default_rng(7)


def noise(beta, lo=1, hi=999, ax=1.0, ay=1.0, seed=None):
    """สัญญาณรบกวนที่ต่อขอบกันสนิท (ทำในโดเมนความถี่) ค่าเฉลี่ย 0 ส่วนเบี่ยงเบน 1"""
    r = np.random.default_rng(seed) if seed is not None else R
    f = np.fft.fft2(r.standard_normal((N, N)))
    k = np.fft.fftfreq(N) * N
    q = np.hypot(k[None] * ax, k[:, None] * ay)
    w = np.where((q >= lo) & (q <= hi), 1 / np.maximum(q, 1) ** beta, 0)
    a = np.fft.ifft2(f * w).real
    return ((a - a.mean()) / a.std()).astype("f4")


def cracks(seed, width):
    a = np.abs(noise(1.7, 1, 60, seed=seed))
    keep = noise(1.8, 1, 6, seed=seed + 1) > 0.7
    return np.clip(1 - a / width, 0, 1) * keep


def rgb(col, val):
    return np.clip(np.array(col, "f4")[None, None] * val[..., None], 0, 1)


def ground():
    g = {}
    big, mid, fine, grain = noise(1.6, 1, 8), noise(1.0, 6, 60), noise(.3, 40, 256), noise(0, 90, 256)
    v = 1 + .10 * big + .07 * mid + .10 * fine + .17 * grain
    v += .55 * (grain > 2.1) - .20 * (grain < -2.0)
    v *= 1 - .45 * cracks(11, .035)
    g["f_asph"] = (rgb((.215, .208, .200), v), 1.0)
    v = 1 + .085 * noise(1.7, 1, 12) + .05 * noise(.9, 8, 80) + .035 * noise(0, 60, 256)
    v *= 1 - .40 * cracks(23, .02)
    x = np.minimum(np.arange(N), N - 1 - np.arange(N)) / N * 4                      # รอยต่อแผ่นปูนทุก 4 ม. และเซาะร่องกลาง
    j = np.minimum(np.clip(x / .018, 0, 1), 1)
    m = np.clip(np.abs(np.arange(N) - N / 2) / N * 4 / .012, .55, 1)
    v = v * (.35 + .65 * j[None]) * (.35 + .65 * j[:, None]) * m[None]
    g["f_conc"] = (rgb((.455, .430, .390), v), .5)
    a, b = noise(1.4, 1, 20), noise(.2, 50, 256)
    v = 1 + .13 * a + .12 * b + .5 * (noise(.1, 60, 200) > 2.6)
    c = rgb((.315, .225, .145), v)
    lv = noise(.5, 30, 160) > 1.9                                                   # ใบไม้แห้งประปราย
    c[lv] = c[lv] * .5 + np.array((.24, .14, .05)) * .5
    g["f_dirt"] = (c, .5)
    im = Image.new("RGB", (N, N), (66, 74, 36))
    d = ImageDraw.Draw(im)
    for _ in range(26000):
        x, y, a, l = R.uniform(0, N), R.uniform(0, N), R.normal(-np.pi / 2, .75), R.uniform(4, 13)
        t = R.uniform(.62, 1.5)
        col = (int(86 * t * R.uniform(.8, 1.4)), int(100 * t), int(46 * t))
        for ox in (0, -N, N):
            for oy in (0, -N, N):
                if -20 < x + ox < N + 20 and -20 < y + oy < N + 20:
                    d.line([x + ox, y + oy, x + ox + l * np.cos(a), y + oy + l * np.sin(a)], fill=tuple(min(255, q) for q in col), width=1)
    s = np.asarray(im).astype("f4") / 255
    lin = np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
    g["f_grass"] = (np.clip(lin * (1 + .16 * noise(1.5, 1, 10))[..., None], 0, 1), .5)
    v = 1 + .07 * noise(1.4, 1, 16) + .06 * noise(.3, 30, 256) + .05 * noise(0, 80, 256)
    g["f_sand"] = (rgb((.52, .455, .365), v), .75)
    for k, col in (("k_red", (.52, .055, .040)), ("k_yel", (.66, .43, .045))):
        c = np.empty((N, N, 3), "f4")
        c[:, :N // 2], c[:, N // 2:] = col, (.66, .65, .61)
        w = np.clip(.5 + .33 * noise(.9, 4, 90), 0, 1)                              # สีลอกเห็นปูน
        t = (w > .965)[..., None]
        c = np.where(t, (.38, .36, .33), c) * (1 + .10 * noise(1.2, 2, 60))[..., None]
        g[k] = (np.clip(c, 0, 1), .5)
    g["plain"] = (rgb((.8, .8, .8), 1 + .03 * noise(1.3, 1, 60)), 1.0)
    return g


if __name__ == "__main__":
    extra = ground()
    T = []
    for n in ORDER:
        if n in extra:
            c, m = extra[n]
            s = np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
            a = np.concatenate([s, np.full((N, N, 1), m)], -1)
            T.append((a * 255 + .5).astype("u1"))
        else:
            T.append(np.asarray(Image.open(SRC / f"{n}.png")))
    sheets = -(-len(T) // (COLS * COLS))
    size = 0
    for k in range(sheets):
        col, msk = Image.new("RGB", (COLS * N, COLS * N)), Image.new("L", (COLS * N // 2, COLS * N // 2))
        for i, a in enumerate(T[k * COLS * COLS:(k + 1) * COLS * COLS]):
            x, y = i % COLS, i // COLS
            col.paste(Image.fromarray(a[..., :3]), (x * N, y * N))
            msk.paste(Image.fromarray(a[..., 3]).resize((N // 2, N // 2), Image.Resampling.BOX), (x * N // 2, y * N // 2))
        col.save(OUT / f"tiles{k}.webp", quality=80, method=6)
        msk.save(OUT / f"mask{k}.webp", quality=72, method=6)
        size += (OUT / f"tiles{k}.webp").stat().st_size + (OUT / f"mask{k}.webp").stat().st_size
    (OUT / "tiles.json").write_text(json.dumps(dict(size=N, cols=COLS, sheets=sheets, names=ORDER), separators=(",", ":")), encoding="utf-8")
    print("  แผ่นผิว", len(T), "แผ่น", sheets, "ไฟล์ รวม %.2f MB" % (size / 1e6))
