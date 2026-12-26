"""เขียนรายชื่อไฟล์ที่เกมมวยต้องโหลด (พร้อมขนาด) ลง muay/js/files.js และเลขอาคารสำคัญของสงขลาลง muay/js/sk/keys.js

ไฟล์ที่มี city โหลดเฉพาะตอนเล่นเมืองนั้น ส่วน as คือชื่อที่เกมใช้เรียก (สองเมืองใช้ชื่อเดียวกัน โค้ดจึงไม่ต้องแยก)
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ONLY = re.compile(r'muay/data/cast-boss\d\.bin|game/data/(area|buildings|carts|ground|hills|net|places|props|temples|trees|wats)\.json|game/tex/(shade|sky)\.jpg|game/tex/leaf\.webp|muay/data/(shops\.json|reach\.bin)')
old = re.findall(r'path: "([^"]+)", bytes', (ROOT / 'game/js/files.js').read_text())
L = ['game/' + p for p in old if p != 'data/signs.json'] + [str(p.relative_to(ROOT)) for d, e in (('data', '*.bin'), ('data', '*.json'), ('tex', '*.webp')) for p in sorted((ROOT / 'muay' / d).glob(e))]
rows = [(p, 'cm' if ONLY.fullmatch(p) else '', '') for p in L]
for p in sorted((ROOT / 'muay/sk').glob('*/*')):
    if p.name in ('keys.json', 'signs.json'):
        continue
    own = p.name in ('shops.json', 'reach.bin', 'land.bin', 'sculpt.bin', 'clips-ape.bin') or p.name.startswith(('cast-', 'fronts-sk'))
    rows.append((str(p.relative_to(ROOT)), 'sk', ('muay/' if own else 'game/') + f'{p.parent.name}/{p.name}'))
out = ['// สร้างโดย scripts/17_muay_files.py', 'export const FILES = [', *[f"  {{ path: '{p}', bytes: {(ROOT / p).stat().st_size}" + (f", city: '{c}'" if c else '') + (f", as: '{a}'" if a else '') + ' },' for p, c, a in rows], '];', '']
(ROOT / 'muay/js/files.js').write_text('\n'.join(out))
k = json.loads((ROOT / 'muay/sk/data/keys.json').read_text())
(ROOT / 'muay/js/sk/keys.js').write_text('// สร้างโดย scripts/17_muay_files.py จาก muay/sk/data/keys.json: ลำดับอาคารสำคัญ แนวน้ำ แนวบันไดขึ้นเขา และแนวทางในสวน\nexport const KEYS = ' + json.dumps(k['build'], separators=(',', ':')) + ';\nexport const COAST = ' + json.dumps(k['coast'], separators=(',', ':')) + ';\nexport const STEPS = ' + json.dumps(k['steps'], separators=(',', ':')) + ';\nexport const REST = ' + json.dumps(k['rest'], separators=(',', ':')) + ';\nexport const PARK = ' + json.dumps(k['park'], separators=(',', ':')) + ';\n')
for c in ('cm', 'sk'):
    print(c, sum(1 for r in rows if r[1] in ('', c)), 'files', round(sum((ROOT / r[0]).stat().st_size for r in rows if r[1] in ('', c)) / 1e6, 1), 'MB')
