"""เขียนรายชื่อไฟล์ที่เกมมวยต้องโหลด (พร้อมขนาด) ลง muay/js/files.js"""
import re
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
old = re.findall(r'path: "([^"]+)", bytes', (ROOT / 'game/js/files.js').read_text())
L = ['game/' + p for p in old if p != 'data/signs.json'] + [str(p.relative_to(ROOT)) for d, e in (('data', '*.bin'), ('data', '*.json'), ('tex', '*.webp')) for p in sorted((ROOT / 'muay' / d).glob(e))]
out = ['// สร้างโดย scripts/17_muay_files.py', 'export const FILES = [', *[f"  {{ path: '{p}', bytes: {(ROOT / p).stat().st_size} }}," for p in L], '];', '']
(ROOT / 'muay/js/files.js').write_text('\n'.join(out)); print(len(L), 'files', round(sum((ROOT / p).stat().st_size for p in L) / 1e6, 1), 'MB')
