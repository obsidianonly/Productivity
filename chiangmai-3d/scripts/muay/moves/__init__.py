"""ทะเบียนท่า: แต่ละไฟล์ในโฟลเดอร์นี้กำกับท่าหนึ่งกลุ่ม  @clip('ชื่อ') คืน Act"""
CLIPS = {}
def clip(name, **meta):
    def f(fn): CLIPS[name] = (fn, meta); return fn
    return f


def all():
    from . import basic, guard, react, street, skill1, skill2, skill3, wind  # noqa
    return CLIPS
