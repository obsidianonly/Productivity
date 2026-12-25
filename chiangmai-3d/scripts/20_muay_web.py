"""จัดชุดไฟล์ของเกมมวยสำหรับขึ้นเว็บ: เก็บเฉพาะไฟล์ที่หน้าเกมใช้จริง

วิธีใช้: python scripts/20_muay_web.py โฟลเดอร์ปลายทาง
- หน้าเกมชื่อ index.html ส่วนเมืองอยู่ใน game/ และของเกมมวยอยู่ใน muay/
- ข้อมูลตัวละครและท่า (.bin) เขียนใหม่เป็นข้อความ (.bin.json) เพราะระบบเว็บบางแห่งไม่รับไฟล์บีบอัด เนื้อหาเหมือนเดิมทุกตัวเลข
"""
import base64, gzip, json, re, shutil, struct, sys
from pathlib import Path
R = Path(__file__).resolve().parent.parent; O = Path(sys.argv[1]).resolve()
if O.exists() and any(O.iterdir()): sys.exit(f'{O} มีไฟล์อยู่แล้ว ใช้โฟลเดอร์ว่าง')

html = (R / 'muay.html').read_text(); need = {m for m in re.findall(r'(?:src|href)="([^"]+)"', html) if not m.startswith(('http', '#', 'data:'))}
todo, seen = [p for p in need if p.endswith('.js')], set()
while todo:                                                     # ไล่ตาม import ทุกชั้น
    p = todo.pop()
    if p in seen: continue
    seen.add(p); need.add(p); s = (R / p).read_text()
    todo += [str(((R / p).parent / m).resolve().relative_to(R)) for m in re.findall(r"(?:from|import|new URL)\s*\(?\s*['\"](\.{1,2}/[^'\"]+)['\"]", s)]

def put(p, data): q = O / p; q.parent.mkdir(parents=True, exist_ok=True); q.write_bytes(data); return len(data)
rows = []
for p, more in re.findall(r"path: '([^']+)', bytes: \d+(.*?) \},", (R / 'muay/js/files.js').read_text()):
    b = (R / p).read_bytes()
    if p.endswith('.bin'):
        raw = gzip.decompress(b); n = struct.unpack('<I', raw[4:8])[0]; assert raw[:4] == b'MUY1', p
        b = json.dumps({'head': json.loads(raw[8:8 + n]), 'data': base64.b64encode(raw[8 + n:]).decode()}, ensure_ascii=False, separators=(',', ':')).encode(); p += '.json'
    rows.append((p, put(p, b), more))
for p in need - {'muay/js/files.js'}: put(p, (R / p).read_bytes())
put('index.html', html.encode()); put('game/lib/three.LICENSE.txt', (R / 'game/lib/three.LICENSE.txt').read_bytes())
put('muay/js/files.js', '\n'.join(['// สร้างโดย scripts/20_muay_web.py', 'export const FILES = [', *[f"  {{ path: '{p}', bytes: {n}{m} }}," for p, n, m in rows], '];', '']).encode())
L = [p for p in O.rglob('*') if p.is_file()]; print(len(L), 'ไฟล์', round(sum(p.stat().st_size for p in L) / 1e6, 1), 'MB')
