"""คำนวณท่าทั้งหมด:  python 16_muay_motion.py [ชื่อท่า ...] [-j 4]
ผลเก็บไว้ใน $MUAY_CLIPS (คำนวณใหม่เฉพาะท่าที่แก้) แล้วรวมเป็น ../muay/data/clips.bin เมื่อไม่ระบุชื่อ
"""
import hashlib, multiprocessing as mp, os, pickle, sys, time
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false'); os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, 'muay')); OUT = os.environ.get('MUAY_CLIPS', os.path.join(HERE, 'clips'))


def key(a):
    import act
    src = ''.join(l for l in open(act.__file__) if not l.startswith('STANCE[')).split('# --- รายงาน')[0]; w = lambda x: {k: v for k, v in vars(x).items() if k not in ('a', 'st', 'st1', 'lift')} | dict(st=repr({k: v for k, v in vars(x.st).items() if k != 'pose'}), st1=repr({k: v for k, v in vars(x.st1).items() if k != 'pose'}))
    d = {k: v for k, v in vars(a).items() if k not in ('A', 'V', 'who', 'pos', 'aims', 'oris', 'res')}; return hashlib.sha1((repr(d) + ''.join(repr(sorted((k, repr(v)) for k, v in w(x).items())) for x in a.who) + repr([(x[0].b, *x[1:]) for x in a.pos + a.aims + a.oris]) + open(act.S.__file__).read() + src).encode()).hexdigest()[:16]


def one(name):
    import act, moves
    try:
        fn, meta = moves.all()[name]; a = fn(); f = os.path.join(OUT, name + '.pkl'); h = key(a)
        if os.path.exists(f) and pickle.load(open(f, 'rb'))['hash'] == h: return name, ''
        act.ready(*{x.name for w in a.who for x in (w.st, w.st1)}); a = fn(); import io, contextlib; b = io.StringIO()
        with contextlib.redirect_stdout(b): act.solve(a)
        r = a.res; pickle.dump(dict(hash=h, name=name, meta=meta, marks=a.mark, T=a.T, root=r['root'], L=r['L'], p=r['p'], W=r['W'], E=r['E'], n=r['n'], two=a.V is not None, state=r['state'], end=[w.end for w in a.who], at=[(*w.at[[0, 2]], w.yaw) for w in a.who], st=[(w.st.name, w.st1.name) for w in a.who], log=b.getvalue()), open(f, 'wb')); return name, b.getvalue()
    except Exception as e: import traceback; return name, 'ผิดพลาด ' + name + ' ' + traceback.format_exc()[-700:]


if __name__ == '__main__':
    A = sys.argv[1:]; j = int(A[A.index('-j') + 1]) if '-j' in A else 4; A = [x for i, x in enumerate(A) if x != '-j' and (i == 0 or A[i - 1] != '-j')]; os.makedirs(OUT, exist_ok=True); import moves, act
    names = [n for n in moves.all() if not A or any(n == x or (x.endswith('*') and n.startswith(x[:-1])) for x in A)]; act.ready(); t = time.time()
    with mp.get_context('spawn').Pool(min(j, len(names))) as P:
        for n, s in P.imap_unordered(one, names): s and print(s.strip(), flush=True)
    print(len(names), 'ท่า', round(time.time() - t), 'วิ')
    if not A: import bake; bake.run(OUT)
