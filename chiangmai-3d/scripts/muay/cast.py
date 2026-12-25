"""รายชื่อตัวละครและรูปร่างหน้าตา"""
from people import Person
from mesh import Part

LEG = lambda k: {'armslegs/*-upperleg-muscle-incr': k, 'armslegs/*-lowerleg-muscle-incr': .8, 'armslegs/*-upperleg-scale-horiz-incr': .3 * k, 'armslegs/*-upperleg-scale-depth-incr': .3 * k, 'hip/hip-scale-horiz-incr': .3 * k, 'buttocks/buttocks-volume-incr': .3 * k}      # ต้นขา สะโพก น่อง ให้หนาสมกับลำตัว
CUT = {'torso/torso-vshape-incr': .05, 'torso/torso-scale-horiz-decr': .25, 'torso/torso-muscle-pectoral-incr': .25, 'torso/torso-muscle-dorsi-incr': .2, 'stomach/stomach-tone-incr': 1., 'armslegs/*-upperarm-shoulder-muscle-incr': .1, 'armslegs/*-upperarm-muscle-incr': .3, 'armslegs/*-lowerarm-muscle-incr': .5, 'neck/neck-scale-horiz-incr': .35, **LEG(.6)}
LONG = {'armslegs/upperlegs-height-incr': .45}                                                    # หญิง: ต้นขายาวเท่าหน้าแข้ง
FACE_M = {'head/head-square': .35, 'chin/chin-jaw-drop-incr': .15, 'chin/chin-width-incr': .25, 'nose/nose-scale-horiz-incr': .15, 'eyes/*-eye-scale-incr': .35, 'cheek/*-cheek-bones-incr': .35}
FACE_F = {'head/head-oval': .5, 'eyes/*-eye-scale-incr': .55, 'mouth/mouth-upperlip-volume-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .3, 'chin/chin-width-decr': .25}


def heroM(q):
    q.wear('hair_short04', (4, 4), Part.HAIR); q.eyes(0, 9); q.teeth(); q.skin('heroM', 'headM', 'body_male_muscle_13290', hide=q.under_gear()); q.boxer(length=.47); q.paint_under()


def heroF(q):
    q.wear('hair_ponytail01', (4, 4), Part.HAIR); q.wear('outfit_female_sportsuit01', (1, 2), drop=lambda c, low, i: low, hide=lambda v: v[1] > 1.05, calm=8); q.eyes(2, 6); q.teeth(); q.skin('heroF', 'headF', 'body_female_muscle_13442', hide=q.under_gear(), cloth=True); q.boxer(length=.44); q.paint_under()


GEN = 'body_male_generic'; GENF = 'body_female_generic'


def street(q, outfit, hair='hair_short01', skin=('heroM', 'headM'), shoes='shoes_shoes01', brow=6, lashes=0, cap=None, mask=False, belt=None, chain=None, mesh=GEN, top=True, bottom=True, slots=(1, 2), bandana=False, wraps=False, off=.016):
    """คนเมือง: เสื้อผ้าสำเร็จรูป + ผม + หมวก + ของตกแต่ง"""
    if hair: q.wear(hair, (4, 4), Part.HAIR)
    if outfit: q.wear(outfit, slots, drop=(lambda c, low, i: low and not bottom or (not low) and not top), hide=True if top else (lambda v: v[1] < q.rig.J[1][1] - .01))
    if shoes: q.wear(shoes, (5, 5), Part.HARD)
    q.eyes(lashes, brow); q.teeth(); q.skin(skin[0], skin[1], mesh, cloth=bool(outfit))
    if cap: q.cap(**cap)
    if mask: q.mask()
    if belt: q.belt(belt, off=off)
    if chain: q.chain(**chain)
    if wraps or bandana: q.boxer(shorts=False, wraps=wraps, mongkol=bandana, bands=False, ankles=False)


m = lambda sex=1, **k: dict(sex=sex, race='asian', **{**dict(muscle=.55, weight=.5, height=.5, prop=.6), **k}); f = lambda extra={}, **k: m(0, **{**dict(muscle=.45, weight=.45, height=.5, prop=.7, cup=.42, firm=.6), **k}, extra={**LONG, **extra})
SOFT = (9500, 3800, 1200); BIG = (13000, 4600, 1300)
X = lambda **k: {**{'eyes/*-eye-scale-incr': .3}, **k}
FAT = {'stomach/stomach-pregnant-incr': .35, 'head/head-fat-incr': .7, 'neck/neck-scale-horiz-incr': .6}; JAW = {'chin/chin-width-incr': .6, 'chin/chin-jaw-drop-incr': .4, 'head/head-square': .7, 'nose/nose-scale-horiz-incr': .4}; THIN = {'head/head-rectangular': .5, 'cheek/*-cheek-bones-incr': .7}

CAST = dict(
    heroM=dict(make=heroM, body=dict(sex=1, muscle=.84, weight=.40, height=.68, prop=.85, extra={**CUT, **FACE_M}), budget=(None, 7000, 1500)),
    heroF=dict(make=heroF, body=dict(sex=0, muscle=.74, weight=.40, height=.62, prop=.9, cup=.34, firm=.85, extra={'stomach/stomach-tone-incr': .8, 'armslegs/*-lowerarm-muscle-incr': .25, 'armslegs/*-upperleg-muscle-incr': .8, 'armslegs/*-lowerleg-muscle-incr': .6, **LONG, **FACE_F}), budget=(None, 7000, 1500)),
    # ---- อันธพาลและโจร
    thugA=dict(make=lambda q: street(q, 'outfit_male_casualsuit04', 'hair_short01', brow=8), body=m(muscle=.66, weight=.45, height=.55, extra=X(**THIN)), budget=SOFT),
    thugB=dict(make=lambda q: street(q, 'outfit_male_casualsuit05', 'hair_short02', shoes='shoes_shoes02', brow=5), body=m(muscle=.6, weight=.38, height=.62, extra=X(**{'nose/nose-hump-incr': .5})), budget=SOFT),
    thugC=dict(make=lambda q: street(q, 'outfit_male_casualsuit06', 'hair_short03', shoes='shoes_shoes03', brow=10, chain=dict(r=.0035, drop=.06), skin=('mid', None)), body=m(muscle=.72, weight=.86, height=.62, age=.62, extra={**FAT, **JAW}), budget=SOFT),
    thugD=dict(make=lambda q: street(q, 'outfit_male_casualsuit02', 'hair_short01', shoes='shoes_shoes04', brow=9, cap=dict(back=True)), body=m(muscle=.58, weight=.36, height=.48, extra=X(**{'head/head-triangular': .5})), budget=SOFT),
    thugE=dict(make=lambda q: street(q, 'outfit_male_casualsuit04', 'hair_short02', brow=11, top=False, belt='steel', off=.010, skin=('tattoo', 'headM'), mesh='body_male_muscle_13290'), body=m(muscle=.82, weight=.42, height=.58, prop=.8, extra={**CUT, **THIN}), budget=BIG),
    thief=dict(make=lambda q: street(q, 'outfit_male_casualsuit02', 'hair_short03', shoes='shoes_shoes05', brow=7, cap=dict(), mask=True), body=m(muscle=.6, weight=.33, height=.46), budget=SOFT),
    # ---- หัวหน้าแก๊งเก้าย่าน
    boss1=dict(make=lambda q: street(q, 'outfit_toigo_male_double-breasted_suit', 'hair_short04', shoes='shoes_shoes06', brow=12, chain=dict(r=.0055, drop=.075), cap=None, skin=('mid', None)), body=m(muscle=.62, weight=.92, height=.58, age=.68, extra={**FAT, 'stomach/stomach-pregnant-incr': .55}), budget=BIG),
    boss2=dict(make=lambda q: street(q, 'outfit_male_casualsuit04', 'hair_long01', top=False, belt='steel', off=.010, skin=('tattoo', 'headM'), brow=10, wraps=True, mesh='body_male_muscle_13290'), body=m(muscle=.92, weight=.48, height=.66, prop=.8, extra={**CUT, **JAW}), budget=BIG),
    boss3=dict(make=lambda q: street(q, 'outfit_male_casualsuit05', 'hair_short02', shoes='shoes_shoes02', brow=11, cap=dict(back=True, slot=6), chain=dict(metal='steel', r=.003, drop=.07)), body=m(muscle=.7, weight=.42, height=.74, extra=X(**THIN)), budget=BIG),
    boss4=dict(make=lambda q: street(q, 'outfit_male_casualsuit06', 'hair_short01', shoes='shoes_shoes03', brow=5, bandana=True, wraps=True), body=m(muscle=.74, weight=.40, height=.52, extra=X(**{'head/head-diamond': .6})), budget=BIG),
    boss5=dict(make=lambda q: (q.wear('hair_braid01', (4, 4), Part.HAIR), q.wear('outfit_female_sportsuit01', (1, 2)), q.wear('shoes_shoes02', (5, 5), Part.HARD), q.eyes(2, 3), q.teeth(), q.skin('heroF', 'headF', 'body_female_muscle_13442'), q.boxer(shorts=False, mongkol=False, ankles=False)), body=f(muscle=.72, weight=.42, height=.72, prop=.9, cup=.4, firm=.8, extra={**FACE_F, 'cheek/*-cheek-bones-incr': .5}), budget=BIG),
    boss6=dict(make=lambda q: street(q, 'outfit_male_worksuit01', 'hair_short03', shoes='shoes_shoes05', brow=10, top=False, skin=('mid', None), mesh='body_male_muscle_13290'), body=m(muscle=.95, weight=.80, height=.95, age=.58, extra={**JAW, 'stomach/stomach-pregnant-incr': .2, 'neck/neck-scale-horiz-incr': .8}), budget=BIG),
    boss7=dict(make=lambda q: street(q, 'outfit_male_casualsuit02', 'hair_bob02', shoes='shoes_shoes04', brow=9, mask=True), body=m(muscle=.62, weight=.32, height=.56, extra=X(**THIN)), budget=BIG),
    boss8=dict(make=lambda q: (street(q, 'outfit_male_casualsuit03', 'hair_short04', shoes=None, brow=12, skin=('old', None), wraps=True, bandana=True)), body=m(muscle=.74, weight=.42, height=.5, age=.86, extra={**THIN, 'chin/chin-jaw-drop-incr': .3}), budget=BIG),
    boss9=dict(make=lambda q: (q.wear('hair_short02', (4, 4), Part.HAIR), q.eyes(0, 11), q.teeth(), q.skin('tattoo', 'headM', 'body_male_muscle_13290', hide=q.under_gear()), q.boxer(length=.48), q.paint_under(), q.chain(r=.004, drop=.07)), body=m(muscle=.97, weight=.46, height=.80, prop=.9, extra={**CUT, **JAW, 'torso/torso-vshape-incr': .3, 'torso/torso-scale-horiz-decr': .1}), budget=(17000, 6000, 1500)),
    # ---- ตำรวจ ชาวบ้าน ครู
    cop=dict(make=lambda q: street(q, 'outfit_male_casualsuit01', 'hair_short03', shoes='shoes_shoes06', brow=8, cap=dict(police=True, puff=.014), belt='gold'), body=m(muscle=.62, weight=.52, height=.62, extra=X(**{'head/head-square': .4})), budget=SOFT),
    manA=dict(make=lambda q: street(q, 'outfit_male_casualsuit03', 'hair_short01', shoes='shoes_shoes01', brow=6), body=m(muscle=.48, weight=.46, height=.52, extra=X()), budget=SOFT),
    manB=dict(make=lambda q: street(q, 'outfit_male_worksuit01', 'hair_short04', shoes='shoes_shoes05', brow=8, skin=('mid', None)), body=m(muscle=.52, weight=.62, height=.46, age=.7), budget=SOFT),
    manC=dict(make=lambda q: street(q, 'outfit_male_casualsuit01', 'hair_short03', shoes='shoes_shoes06', brow=12, skin=('old', None)), body=m(muscle=.36, weight=.46, height=.36, age=.95), budget=SOFT),
    womA=dict(make=lambda q: street(q, 'outfit_female_casualsuit01', 'hair_ponytail01', skin=('heroF', 'headF'), shoes='shoes_shoes02', brow=2, lashes=2, mesh=GENF), body=f(height=.5, extra=FACE_F), budget=SOFT),
    womB=dict(make=lambda q: street(q, 'outfit_toigo_dress_with_tiered_skirt', 'hair_long01', skin=('heroF', 'headF'), shoes='shoes_shoes04', brow=3, lashes=1, mesh=GENF), body=f(weight=.52, height=.46, extra=FACE_F), budget=SOFT),
    womC=dict(make=lambda q: street(q, 'outfit_female_elegantsuit01', 'hair_rehmanpolanski_hair_bun_brown', skin=('oldF', None), shoes='shoes_shoes06', brow=4, lashes=0, mesh=GENF), body=f(muscle=.36, weight=.6, height=.32, age=.93), budget=SOFT),
    kruM=dict(make=lambda q: (street(q, None, 'hair_short04', shoes=None, brow=12, skin=('old', None)), q.boxer(length=.49, wraps=False, bands=True, ankles=True), q.paint_under()), body=m(muscle=.74, weight=.44, height=.52, age=.84, prop=.8, extra={'torso/torso-vshape-incr': .2, 'stomach/stomach-tone-incr': .4}), budget=BIG),
    kruF=dict(make=lambda q: (q.wear('hair_rehmanpolanski_hair_bun_brown', (4, 4), Part.HAIR), q.wear('outfit_female_sportsuit01', (1, 2), drop=lambda c, low, i: low, hide=lambda v: v[1] > 1.05, calm=8), q.eyes(1, 2), q.teeth(), q.skin('heroF', 'headF', 'body_female_muscle_13442', hide=q.under_gear(), cloth=True), q.boxer(length=.48, mongkol=False), q.paint_under()), body=f(muscle=.6, weight=.42, height=.56, age=.6, extra=FACE_F), budget=BIG),
    # ---- ภาคสงขลา: หัวหน้าแก๊งแปดย่าน และครูมวยสายใต้ (โหลดเฉพาะตอนเล่นเมืองสงขลา)
    skA=dict(make=lambda q: street(q, 'outfit_male_casualsuit03', 'hair_short02', shoes=None, brow=4, wraps=True, chain=dict(metal='steel', r=.003, drop=.06)), body=m(muscle=.72, weight=.36, height=.66, prop=.85, extra=X(**{**THIN, 'nose/nose-hump-incr': .3})), budget=BIG),
    skB=dict(make=lambda q: street(q, 'outfit_male_casualsuit06', 'hair_short03', shoes='shoes_shoes02', brow=11, cap=dict(slot=6)), body=m(muscle=.70, weight=.60, height=.60, extra=X(**{'head/head-square': .6, 'chin/chin-width-incr': .5})), budget=BIG),
    skC=dict(make=lambda q: (q.wear('hair_bob01', (4, 4), Part.HAIR), q.wear('outfit_female_casualsuit02', (1, 2)), q.wear('shoes_shoes06', (5, 5), Part.HARD), q.eyes(2, 5), q.teeth(), q.skin('heroF', 'headF', GENF, cloth=True), q.chain(r=.0035, drop=.07)), body=f(muscle=.62, weight=.50, height=.70, prop=.85, age=.62, extra={**FACE_F, 'cheek/*-cheek-bones-incr': .6, 'chin/chin-width-incr': .1}), budget=BIG),
    skD=dict(make=lambda q: street(q, 'outfit_male_casualsuit05', 'hair_short01', shoes='shoes_shoes01', brow=7, bandana=True), body=m(muscle=.66, weight=.30, height=.44, prop=.7, extra=X(**{'head/head-triangular': .6, 'cheek/*-cheek-bones-incr': .5})), budget=BIG),
    skE=dict(make=lambda q: street(q, 'outfit_male_worksuit01', 'hair_short01', shoes='shoes_shoes05', brow=12, top=False, skin=('mid', None), wraps=True, mesh='body_male_muscle_13290'), body=m(muscle=.93, weight=.88, height=.98, age=.6, extra={**JAW, 'stomach/stomach-pregnant-incr': .22, 'neck/neck-scale-horiz-incr': .9}), budget=BIG),
    skF=dict(make=lambda q: street(q, 'outfit_male_casualsuit02', 'hair_short04', shoes='shoes_shoes03', brow=10, skin=('mid', None)), body=m(muscle=.80, weight=.55, height=.72, age=.62, extra={**JAW, 'nose/nose-scale-horiz-incr': .5}), budget=BIG),
    skG=dict(make=lambda q: street(q, 'outfit_male_casualsuit01', 'hair_long01', shoes='shoes_shoes04', brow=3, chain=dict(r=.003, drop=.08)), body=m(muscle=.60, weight=.32, height=.70, extra=X(**{'head/head-oval': .7, 'cheek/*-cheek-bones-incr': .8, 'chin/chin-width-decr': .3})), budget=BIG),
    skH=dict(make=lambda q: (q.wear('hair_short04', (4, 4), Part.HAIR), q.eyes(0, 12), q.teeth(), q.skin('tattoo', None, 'body_male_muscle_13290', hide=q.under_gear()), q.boxer(length=.50), q.paint_under(), q.chain(metal='steel', r=.004, drop=.065)), body=m(muscle=.98, weight=.52, height=.86, prop=.85, age=.62, extra={**CUT, **JAW, 'torso/torso-vshape-incr': .35, 'neck/neck-scale-horiz-incr': .6}), budget=(17000, 6000, 1500)),
    kruS=dict(make=lambda q: (street(q, None, 'hair_short03', shoes=None, brow=12, skin=('old', None)), q.boxer(length=.52, wraps=True, bands=True, ankles=False), q.paint_under()), body=m(muscle=.80, weight=.50, height=.46, age=.78, prop=.75, extra={'torso/torso-vshape-incr': .3, 'stomach/stomach-tone-incr': .5, 'head/head-square': .5}), budget=BIG),
)


TOON = dict(heroC='Cat', heroE='Ele')                                                                  # ตัวการ์ตูน: ปั้นและวาดเองทั้งตัวใน toon.py
for k in TOON: CAST[k] = dict(toon=TOON[k], budget=None)


def make(name):
    c = CAST[name]
    if 'toon' in c: import toon; return getattr(toon, c['toon'])()
    q = Person(name, c['body'], **c.get('opt', {})); c['make'](q); return q
