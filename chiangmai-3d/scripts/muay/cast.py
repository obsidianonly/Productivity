"""รายชื่อตัวละครและรูปร่างหน้าตา"""
from people import Person
from mesh import Part

CUT = {'torso/torso-vshape-incr': .35, 'torso/torso-muscle-pectoral-incr': .30, 'torso/torso-muscle-dorsi-incr': .45, 'stomach/stomach-tone-incr': 1., 'armslegs/*-upperarm-shoulder-muscle-incr': .45, 'armslegs/*-upperarm-muscle-incr': .35, 'armslegs/*-lowerarm-muscle-incr': .5, 'armslegs/*-upperleg-muscle-incr': .4, 'armslegs/*-lowerleg-muscle-incr': .7, 'neck/neck-scale-horiz-incr': .35}
FACE_M = {'head/head-square': .35, 'chin/chin-jaw-drop-incr': .15, 'chin/chin-width-incr': .25, 'nose/nose-scale-horiz-incr': .15, 'eyes/*-eye-scale-incr': .35, 'cheek/*-cheek-bones-incr': .35}
FACE_F = {'head/head-oval': .5, 'eyes/*-eye-scale-incr': .55, 'mouth/mouth-upperlip-volume-incr': .3, 'mouth/mouth-lowerlip-volume-incr': .3, 'chin/chin-width-decr': .25}


def heroM(q):
    q.wear('hair_short04', (4, 4), Part.HAIR); q.eyes(0, 9); q.teeth(); q.skin('heroM', 'headM', 'body_male_muscle_13290', hide=q.under_gear()); q.boxer(length=.60); q.paint_under()


def heroF(q):
    q.wear('hair_ponytail01', (4, 4), Part.HAIR); q.wear('outfit_female_sportsuit01', (1, 2), drop=lambda c, low, i: low, hide=lambda v: v[1] > 1.05); q.eyes(2, 6); q.teeth(); q.skin('heroF', 'headF', 'body_female_muscle_13442', hide=q.under_gear()); q.boxer(length=.56); q.paint_under()


CAST = dict(
    heroM=dict(make=heroM, body=dict(sex=1, muscle=.84, weight=.40, height=.68, prop=.85, extra={**CUT, **FACE_M})),
    heroF=dict(make=heroF, body=dict(sex=0, muscle=.74, weight=.40, height=.62, prop=.9, cup=.34, firm=.85, extra={'stomach/stomach-tone-incr': .8, 'armslegs/*-upperarm-shoulder-muscle-incr': .25, 'armslegs/*-lowerarm-muscle-incr': .25, 'armslegs/*-upperleg-muscle-incr': .3, 'armslegs/*-lowerleg-muscle-incr': .35, **FACE_F})),
)


def make(name):
    c = CAST[name]; q = Person(name, c['body'], **c.get('opt', {})); c['make'](q); return q
