"""แผ่นลายทั้งหมดของตัวละคร: เรียงเป็นชั้น 1024 x 1024 (RGB = สี, A = ความนูนหรือความทึบ)"""
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from scipy import ndimage as nd
import human as H, paint as Q

N = 1024
T = lambda n: H.ASSETS + 'textures/' + n
# กรอบตัดของผิวตัวเอก: ลำตัวแผ่นหนึ่ง หัวอีกแผ่นหนึ่ง (x0, y0, x1, y1 นับจากมุมบนซ้ายของภาพ)
BODY, HEAD = (0, 0, .757, 1), (.636, .145, 1, .862)
NAMES = ['heroM', 'headM', 'heroF', 'headF', 'mid', 'old', 'oldF', 'shirt', 'long', 'tee', 'jacket', 'white', 'packA', 'packB', 'shoes', 'hairA', 'hairB', 'gear', 'misc', 'packC', 'tattoo']
LAYER = {n: i for i, n in enumerate(NAMES)}
PACK = dict(outfit_male_casualsuit03=('packA', 0, 1), outfit_male_worksuit01=('packA', 1, 1), outfit_female_casualsuit01=('packA', 0, 0), outfit_female_casualsuit02=('packA', 1, 0), outfit_female_sportsuit01=('packB', 0, 1), outfit_female_elegantsuit01=('packB', 1, 1),
            outfit_toigo_dress_with_tiered_skirt=('packB', 0, 0), outfit_toigo_halter_dress_midi=('packB', 1, 0), **{'outfit_toigo_male_double-breasted_suit': ('packC', 0, 1)}, hat_fedora01=('packC', 1, 1))
SINGLE = dict(outfit_male_casualsuit01='shirt', outfit_male_casualsuit02='long', outfit_male_casualsuit04='tee', outfit_male_casualsuit05='jacket', outfit_male_casualsuit06='white')
HAIR = dict(hair_short01=('hairA', 0, 1), hair_short02=('hairA', 1, 1), hair_short03=('hairA', 0, 0), hair_short04=('hairA', 1, 0), hair_ponytail01=('hairB', 0, 1), hair_bob01=('hairB', 1, 1), hair_bob02=('hairB', 0, 0), hair_braid01=('hairB', 1, 0), hair_rehmanpolanski_hair_bun_brown=('packC', 0, 0), hair_long01=('packC', 1, 0))
SHOES = dict(shoes_shoes01=(0, 2), shoes_shoes02=(1, 2), shoes_shoes03=(2, 2), shoes_shoes04=(0, 1), shoes_shoes05=(1, 1), shoes_shoes06=(2, 1))


def place(name):
    """คืน (ชั้น, ฟังก์ชันย้าย uv) ของเสื้อผ้า ผม รองเท้า"""
    if name in SINGLE: return LAYER[SINGLE[name]], lambda q: q
    if name in PACK: l, x, y = PACK[name]; return LAYER[l], lambda q: (np.clip(q, .001, .999) + (x, y)) / 2
    if name in HAIR: l, x, y = HAIR[name]; return LAYER[l], lambda q: (np.clip(q, .001, .999) + (x, y)) / 2
    if name in SHOES: x, y = SHOES[name]; return LAYER['shoes'], lambda q: (np.clip(q, .001, .999) + (x, y)) / 3
    if name.startswith('eyebrows'): k = int(name[-3:]) - 1; return LAYER['misc'], lambda q: np.stack([(k % 4 + np.clip(q[:, 0], .002, .998)) / 4, (4 + (3 - k // 4) + np.clip(q[:, 1], .002, .998)) / 8], 1)     # ครึ่งบน 4 x 4 ช่อง
    if name.startswith('eyelashes'): k = int(name[-2:]) - 1; return LAYER['misc'], lambda q: np.stack([(k % 4 + np.clip(q[:, 0], .002, .998)) / 4, (4 + np.clip(q[:, 1], .002, .998)) / 8], 1)
    if name.startswith('eyes'): return LAYER['misc'], lambda q: np.clip(q, .002, .998) / 2 * (.5, .5)
    raise KeyError(name)


SWATCH = {}
def swatch(name): x, y = SWATCH[name]; return LAYER['misc'], np.array([x, y])


def paste(dst, src, x, y):
    dst[y:y + src.shape[0], x:x + src.shape[1]] = src


def gray(a): return a @ np.array([.3, .59, .11], np.float32)


def skin(file, box=None, size=N, tone=1.):
    im = Q.load(T(file), size, box); g = gray(im); return Q.layer(im * tone, Q.bump(g, 1.2, 9, .55) * .6 + Q.bump(g, 4, 40, .5) * .4)


def leg_tone(im, box=(0, 0, 1, 1)):
    """ผิวขาในภาพต้นฉบับเข้มและแดงกว่าอกมาก ทำให้ขาดูเป็นคนละคนกับลำตัว: เกลี่ยสีแต่ละส่วนเข้าหาสีอก โดยไล่ตามน้ำหนักข้อต่อ (เก็บเงาและรายละเอียดผิวไว้)"""
    import rig as R; P = H.body(1., .5, .7, .45, .55, .7); r = R.Rig(P); W = R.skin_weights(r, P); F, FU, uv = H.faces(); ok = (F < 13380).all(1); F, FU = F[ok], FU[ok]; C = lambda *n: W[:, [R.S[b + s] for b in n for s in 'LR']].sum(1)
    A = np.stack([C('thigh', 'thighTw') + (C('hip') if 'hipL' in R.S else 0), C('shin'), C('foot'), W[:, [R.S['chest'], R.S['spine2']]].sum(1), np.ones(len(W))], 1); a = np.zeros((len(uv), 5), np.float32); a[FU.ravel()] = A[F.ravel()]
    x0, y0, x1, y1 = box; u = np.stack([(uv[:, 0] - x0) / (x1 - x0), 1 - ((1 - uv[:, 1]) - y0) / (y1 - y0)], 1); w, h = im.shape[1], im.shape[0]; T3 = np.concatenate([FU[:, [0, 1, 2]], FU[:, [0, 2, 3]]]); p = u[T3]; T3 = T3[(p > -.02).all((1, 2)) & (p < 1.02).all((1, 2))]
    g, m = Q.raster(u, T3, a, w, h); g = Q.grow(g, m, 24); g[~m & (nd.distance_transform_edt(~m) > 24)] = 0; c = im[..., :3].astype(np.float32); mean = lambda k: c[m & (g[..., k] > .8)].mean(0); chest = mean(3); G = np.ones_like(c)
    for k, t in enumerate(LEG_TONE):
        q = (m & (g[..., k] > .4)).astype(np.float32); lo = np.stack([nd.gaussian_filter(c[..., i] * q, w * .018) for i in range(3)], 2) / (nd.gaussian_filter(q, w * .018)[..., None] + 1e-3); near = np.where(nd.gaussian_filter(q, w * .018)[..., None] > .05, lo, mean(k)); G += g[..., k:k + 1] * (chest * t / (mean(k) * .35 + near * .65) - 1)      # เกลี่ยรอยแดงเฉพาะแห่ง (เข่า ข้อเท้า) ด้วย
    o = im.copy(); o[..., :3] = np.clip(c * G, 0, 255).round().astype(np.uint8); return o


LEG_TONE = (.965, .925, .95)                                                                      # ต้นขา หน้าแข้ง เท้า เทียบกับสีอก


def dye(name, size, heal=None, src=None, contrast=1.):
    """ผ้าโทนเทา ย้อมสีได้ในเกม"""
    im = Q.load(T(name + '_dye.jpg'), size)
    if heal: im = Q.heal(im, heal, src)
    g = gray(im); g = 255 * (g / 255) ** contrast; n = T(name + '_normal.jpg'); import os
    h = Q.height(Image.open(n).resize((size, size), Image.LANCZOS)) if os.path.exists(n) else Q.bump(g, 1.5, 16); return Q.layer(np.repeat(g[..., None], 3, 2), h)


def hair(name, size):
    im = Image.open(T(name + '_dye.png')).convert('RGBA').resize((size, size), Image.LANCZOS); a = np.asarray(im, np.float32); g = gray(a[..., :3]); m = a[..., 3] > 40; g = g / max(np.percentile(g[m], 92), 1) * 235; g = np.clip(g, 0, 255); q = np.repeat(g[..., None], 3, 2); q = Q.grow(q, a[..., 3] > 24, 40); return Q.layer(q, alpha=a[..., 3])


def felt(size):
    a = gray(Q.load(T('outfit_fedora01.jpg'), size)); a = np.clip(a / np.percentile(a, 90) * 225, 0, 255); return Q.layer(np.repeat(a[..., None], 3, 2), Q.bump(a, 1.2, 12, .5))


def ink(im):
    """รอยสักลายคลื่นและเปลวไฟบนแขน อก และหลัง (ลายประดิษฐ์ ไม่ใช่ยันต์)"""
    P = H.body(sex=1, muscle=.84, weight=.4, height=.68); F, FU, UV = H.faces(); import mesh as M_; keep = (FU >= 0).all(1); x0, y0, x1, y1 = BODY; uv = np.stack([(UV[:, 0] - x0) / (x1 - x0), 1 - ((1 - UV[:, 1]) - y0) / (y1 - y0)], 1); at = np.zeros((len(UV), 3)); at[FU.ravel()] = P[F.ravel()]; pos, msk = Q.raster(uv, M_.tris(FU[keep]), at, N, N); pos = Q.grow(pos, msk, 8)
    J = H.joints(P); X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]; sh = J.get('upperarm01.L____head', np.array([.18, 1.45, 0])); d = np.abs(X); arm = np.clip((d - .145) / .02, 0, 1) * np.clip((Y - .78) / .04, 0, 1) * np.clip(((np.abs(X) - .145) * 1.0 + 0) / .01, 0, 1); ln = np.hypot(d - sh[0], Y - sh[1]); back = np.clip((-Z - .015) / .02, 0, 1) * np.clip((Y - 1.02) / .05, 0, 1) * np.clip((1.52 - Y) / .03, 0, 1) * np.clip((.165 - d) / .02, 0, 1)
    ang = np.arctan2(Z, d - sh[0] - .02); w1 = np.sin(ln * 62 + 1.7 * np.sin(ang * 2 + ln * 14)); w2 = np.sin(ang * 3 + ln * 30); pa = np.clip((w1 + .55 * w2 - .15) * 3.5, 0, 1) * np.clip((.36 - ln) / .03, 0, 1) * arm; r = np.hypot(X, (Y - 1.30)); t = np.arctan2(X, Y - 1.30); pb = np.clip((np.sin(r * 70 - 2.2 * np.cos(t * 6)) * np.cos(t * 3 + r * 9) - .05) * 4., 0, 1) * np.clip((.20 - r) / .02, 0, 1) * back; k = nd.gaussian_filter(np.clip(pa + pb, 0, 1), .8)[..., None] * .80; o = im.astype(np.float32).copy(); o[..., :3] = o[..., :3] * (1 - k) + (o[..., :3] * np.array([.16, .22, .26]) + np.array([6, 12, 16])) * k; return np.clip(o, 0, 255).astype(np.uint8)


def rope(w, h, strands, tilt=.0, twist=9, seed=0):
    """เชือกดิบพันขนานกัน: R = เงา, G B ว่าง, A = ความนูน"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); g = np.random.default_rng(seed); wob = nd.gaussian_filter1d(g.normal(size=w * 1).astype(np.float32), 30, mode='wrap') * 9; v = (y + wob[None] * .8 + x * tilt * h / w / strands) / h * strands; f = v - np.floor(v); d = np.sqrt(np.clip(1 - (2 * f - 1) ** 2, 0, 1)); tw = .5 + .5 * np.sin(2 * np.pi * (x / w * twist * 9 + f * 1.1)); fib = nd.gaussian_filter(g.normal(size=(h, w)), (.6, 1.6)) * 1.; fib /= fib.std(); z = d * (.72 + .28 * tw); sh = .50 + .42 * z + .05 * fib + .05 * (g.random(strands + 2)[np.clip(np.floor(v).astype(int), 0, strands + 1)] - .5); dirt = nd.gaussian_filter(g.normal(size=(h, w)), 38); dirt /= dirt.std(); sh -= .035 * np.clip(dirt, 0, 3)
    o = np.zeros((h, w, 4), np.float32); o[..., 0] = np.clip(sh, 0, 1) * 255; o[..., 3] = 128 + (z - .55) * 150; return np.clip(o, 0, 255).astype(np.uint8)


def braid(w, h, n=9, seed=2):
    """เชือกถักมงคล: G = เส้นสลับสี"""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); u, v = x / w, y / h; a = (u * 2 + v * n) % 1; b = (-u * 2 + v * n + .5) % 1; za, zb = np.sin(np.pi * a), np.sin(np.pi * b); over = (np.floor(u * 2 + v * n) + np.floor(-u * 2 + v * n + .5)) % 2 < 1; z = np.where(over, za, zb); z = np.maximum(z, np.where(over, zb * .7, za * .7)); g = np.random.default_rng(seed); fib = nd.gaussian_filter(g.normal(size=(h, w)), (1.2, .5)); fib /= fib.std(); o = np.zeros((h, w, 4), np.float32); o[..., 0] = np.clip(.42 + .55 * z + .04 * fib, 0, 1) * 255; k = np.where(over, np.floor(u * 2 + v * n), np.floor(-u * 2 + v * n + .5) + 1) % 3 < 1; o[..., 1] = nd.gaussian_filter(k.astype(np.float32), .8) * 255; o[..., 3] = 128 + (z - .5) * 170; return np.clip(o, 0, 255).astype(np.uint8)


def shorts(w=N, h=N // 2):
    """กางเกงมวยรอบตัว: กลางภาพ = ด้านหน้า, ขอบซ้ายขวา = กลางหลัง; R เงา, G แถบสี, B ปัก, A นูน"""
    k = 2; W, H_ = w * k, h * k; F = 'Loma-Bold.otf'; path = '/usr/share/fonts/opentype/tlwg/'; g = Image.new('L', (W, H_), 0); b = Image.new('L', (W, H_), 0); dg, db = ImageDraw.Draw(g), ImageDraw.Draw(b); band = int(H_ * .205)
    V = 1.95                                                                                # ชายขากางเกงถูกย่อแนวตั้งตอนหุ้มตัว จึงวาดลายให้สูงกว่าจริงเท่านี้
    # แถบข้างขา โค้งผ่าสองข้าง
    for s in (-1, 1):
        c = W / 2 + s * W * .245
        for t, e in ((.052, 0), (.030, 1)):
            P = [(c + s * -W * t * (.45 + .55 * q ** 1.5), band + (H_ - band) * q) for q in np.linspace(0, 1, 30)] + [(c + s * W * t * (.45 + .55 * q ** 1.5), band + (H_ - band) * q) for q in np.linspace(1, 0, 30)]; dg.polygon(P, fill=255 if e == 0 else 0)
        for q in np.linspace(.13, .84, 5): y = band + (H_ - band) * q; r = W * .0125 * (.7 + .5 * q); db.polygon([(c, y - r * V), (c + r, y), (c, y + r * V), (c - r, y)], fill=255)
    dg.rectangle([0, H_ - int(H_ * .034), W, H_], fill=255); dg.rectangle([0, H_ - int(H_ * .058), W, H_ - int(H_ * .046)], fill=255); dg.rectangle([0, band - int(H_ * .012), W, band], fill=255)
    f = ImageFont.truetype(path + F, int(band * .66)); s = 'มวยไทย'; L = db.textlength(s, font=f); db.text((W / 2 - L / 2, band * .10), s, font=f, fill=255)
    f2 = ImageFont.truetype(path + F, int(H_ * .066)); s = 'เชียงใหม่'; L = db.textlength(s, font=f2)
    im = Image.new('L', (int(L) + 40, int(H_ * .30)), 0); ImageDraw.Draw(im).text((20, 20), s, font=f2, fill=255); im = im.crop((0, 20 - 8, im.width, 20 + int(H_ * .066 * 1.45))); im = im.resize((im.width, int(im.height * V)), Image.LANCZOS)
    b.paste(255, (int(W * .622 - im.width / 2), int(H_ * .66 - im.height / 2)), im)
    # ลายประจำยามฝั่งขาอีกข้าง
    cx, cy, r = W * .368, H_ * .64, W * .034; at = lambda a, u: (cx + np.cos(a) * u, cy + np.sin(a) * u * V); disc = lambda u, c: db.ellipse([cx - u, cy - u * V, cx + u, cy + u * V], fill=c)
    for a in range(8): t = a * np.pi / 4; u = r * (1 if a % 2 == 0 else .72); db.polygon([(cx, cy), at(t - .28, u * .55), at(t, u), at(t + .28, u * .55)], fill=255)
    disc(r * .24, 0); disc(r * .13, 255)
    g, b = (np.asarray(q.resize((w, h), Image.LANCZOS), np.float32) / 255 for q in (g, b)); y, x = np.mgrid[0:h, 0:w].astype(np.float32); rn = np.random.default_rng(5); bd = h * .205; n1 = nd.gaussian_filter1d(rn.normal(size=w), 3, mode='wrap'); n2 = nd.gaussian_filter1d(rn.normal(size=w), 9, mode='wrap'); n1 /= n1.std(); n2 /= n2.std(); t = np.clip((y - bd) / (h - bd), 0, 1); el = np.sin(x * 2 * np.pi / 7.1) * .5 + n1[None] * .35; z = np.where(y < bd, np.sin(y * 2 * np.pi / (bd / 4)) * .45 + el * .35, (n1[None] * np.exp(-t * 3.2) * .55 + n2[None] * (.25 + .5 * t)) * np.clip(t * 9, 0, 1)); z += b * .30 + nd.gaussian_filter(b, 1) * .2; stitch = ((np.abs(y - (h * .944)) < 1.2) & (x % 7 < 4)); z[stitch] -= .4
    o = np.zeros((h, w, 4), np.float32); o[..., 0] = np.clip(.90 + .045 * z - .20 * np.exp(-((y - bd) / 4.5) ** 2) - .10 * np.exp(-((y - h * .966) / 2.) ** 2), 0, 1) * 255; o[..., 1] = g * 255; o[..., 2] = b * 255; o[..., 3] = 128 + np.clip(z, -1.6, 1.6) * 55; return np.clip(o, 0, 255).astype(np.uint8)


def knit(w, h, rib=8, trim=True):
    y, x = np.mgrid[0:h, 0:w].astype(np.float32); z = np.sin(x * 2 * np.pi / rib) * .6 + np.sin(y * 2 * np.pi / 5) * .3; o = np.zeros((h, w, 4), np.float32); o[..., 0] = (.86 + .10 * z) * 255
    if trim: e = (np.abs(y / h - .12) < .045) | (np.abs(y / h - .88) < .045); o[..., 1] = e * 255.
    o[..., 3] = 128 + z * 16; return np.clip(o, 0, 255).astype(np.uint8)


def build():
    L = {}; B = lambda f, tone=1.: (skin(f, BODY, tone=tone), skin(f, HEAD, tone=tone))
    L['heroM'], L['headM'] = B('skin_young_asian_male.jpg'); L['heroF'], L['headF'] = B('skin_young_asian_female.jpg')
    L['mid'], L['old'], L['oldF'] = skin('skin_middleage_asian_male.jpg'), skin('skin_old_asian_male.jpg'), skin('skin_old_asian_female.jpg')
    for n in ('heroM', 'heroF', 'mid', 'old', 'oldF'): L[n] = leg_tone(L[n], BODY if n[:4] == 'hero' else (0, 0, 1, 1))
    L['shirt'] = dye('outfit_male_casualsuit01', N); L['long'] = dye('outfit_male_casualsuit02', N, [(.555, .165, .062, .062)], [(-.38, .10)]); L['tee'] = dye('outfit_male_casualsuit04', N, [(.555, .165, .062, .062)], [(-.38, .10)]); L['jacket'] = dye('outfit_male_casualsuit05', N); L['white'] = dye('outfit_male_casualsuit06', N, [(.24, .135, .05, .03), (.555, .16, .10, .045)], [(0, .12), (0, .12)])
    for l in ('packA', 'packB', 'packC'): L[l] = np.zeros((N, N, 4), np.uint8); L[l][..., 3] = 128
    fix = dict(outfit_female_casualsuit01=([(.78, .23, .075, .09)], [(-.55, .0)]), outfit_female_casualsuit02=([(.78, .23, .075, .09)], [(-.55, .0)]))
    for n, (l, x, y) in PACK.items(): h, s = fix.get(n, (None, None)); paste(L[l], dye(n, N // 2, h, s) if not n.startswith('hat') else felt(N // 2), x * N // 2, (1 - y) * N // 2)
    for l in ('hairA', 'hairB'): L[l] = np.zeros((N, N, 4), np.uint8)
    for n, (l, x, y) in HAIR.items(): paste(L[l], hair(n, N // 2), x * N // 2, (1 - y) * N // 2)
    s = N // 3; L['shoes'] = np.full((N, N, 4), 128, np.uint8)
    for n, (x, y) in SHOES.items(): im = Q.load(T('outfit_' + n.split('_')[1] + '.jpg'), s + (1 if x == 2 else 0)); paste(L['shoes'], Q.layer(im, Q.bump(gray(im), 1.2, 12, .7)), x * s, (2 - y) * s)
    G = np.zeros((N, N, 4), np.uint8); G[..., 3] = 128; G[:N // 2] = shorts(); paste(G, rope(N // 2, N // 2, 30, 1.), 0, N // 2); paste(G, braid(N // 4, N // 2, 14), N // 2, N // 2); paste(G, knit(N // 4, N // 4), N * 3 // 4, N // 2); paste(G, knit(N // 4, N // 4, 3, False), N * 3 // 4, N * 3 // 4); L['gear'] = G
    M = np.zeros((N, N, 4), np.uint8); q = N // 8
    for k in range(12): im = Image.open(T(f'eyebrows_eyebrow{k + 1:03d}.png')).convert('RGBA').resize((N // 4, q), Image.LANCZOS); a = np.asarray(im, np.float32); paste(M, Q.layer(Q.grow(np.repeat(np.clip(gray(a[..., :3]) * 1.6 + 60, 0, 255)[..., None], 3, 2), a[..., 3] > 20, 60), alpha=np.clip(a[..., 3] * 1.25, 0, 255)), k % 4 * N // 4, k // 4 * q)
    for k in range(4): im = Image.open(T(f'eyelashes_eyelashes{k + 1:02d}.png')).convert('RGBA').resize((N // 4, q), Image.LANCZOS); a = np.asarray(im, np.float32); paste(M, Q.layer(np.zeros_like(a[..., :3]) + 14, alpha=np.clip(a[..., 3] * 1.3, 0, 255)), k * N // 4, 3 * q)
    e = np.asarray(Image.open(T('eyes_darkbrown.png')).convert('RGB').resize((N // 4, N // 4), Image.LANCZOS), np.float32); paste(M, Q.layer(e * (1.0, .97, .94)), 0, N * 3 // 4)
    S = dict(mouth=(96, 24, 26), teeth=(226, 220, 206), black=(14, 14, 16), white=(236, 234, 228), gold=(214, 164, 60), steel=(168, 172, 178), brown=(84, 54, 34), red=(168, 28, 30), wood=(150, 104, 62), gum=(150, 60, 62), gray=(128, 128, 128), blue=(32, 56, 110))
    for i, (n, c) in enumerate(S.items()): x, y = N // 2 + (i % 8) * 64, N * 3 // 4 + (i // 8) * 64; M[y:y + 64, x:x + 64] = (*c, 128); SWATCH[n] = ((x + 32) / N, 1 - (y + 32) / N)
    L['misc'] = M; L['tattoo'] = ink(L['heroM']); return L


# ตำแหน่งสีล้วนใช้ได้แม้ยังไม่ได้วาดแผ่น
for i, n in enumerate(['mouth', 'teeth', 'black', 'white', 'gold', 'steel', 'brown', 'red', 'wood', 'gum', 'gray', 'blue']): SWATCH[n] = ((N // 2 + (i % 8) * 64 + 32) / N, 1 - (N * 3 // 4 + (i // 8) * 64 + 32) / N)
GEAR = dict(shorts=(0, .5, 1, 1), rope=(.002, .004, .498, .496), braid=(.503, .003, .747, .497), knit=(.753, .253, .997, .497), cloth=(.753, .003, .997, .247))
