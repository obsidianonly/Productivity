// จุดเริ่ม: โหลดเมืองและตัวละคร บอกความคืบหน้าจริง แล้วส่งต่อให้เกม
import { FILES as ALL } from './files.js';
import { CITY, CITIES } from './where.js';
import { unpack, untext } from './load.js';

const FILES = ALL.filter(f => !f.city || f.city === CITY);                           // เมืองที่กำลังเล่นเท่านั้น
const $ = id => document.getElementById(id), show = (text, k) => { $('load').textContent = text; $('start').querySelector('i').style.width = k * 100 + '%'; };
{ // ชื่อเมืองบนหน้าแรก (หน้าเว็บเขียนของเชียงใหม่ไว้ก่อน)
  const c = CITIES[CITY]; if (c.title) { [...$('name').children].forEach((s, i) => { s.textContent = c.title[i]; }); $('intro').textContent = c.intro; $('view').setAttribute('aria-label', c.view); $('bigMap').setAttribute('aria-label', `แผนที่${c.full} ลากเพื่อเลื่อน แตะหมุดเพื่อเลือก`); }
}
function oops(title, text) {
  if ($('oops')) return; const box = document.createElement('div'); box.id = 'oops'; box.setAttribute('role', 'alert'); const h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button');
  h.textContent = title; p.textContent = text; b.textContent = 'ลองใหม่'; b.className = 'btn main'; b.onclick = () => location.reload(); box.append(h, p, b); document.body.append(box); $('load').textContent = title;
}
async function loadAll(files, progress) {
  const total = files.reduce((s, f) => s + f.bytes, 0), out = {}; let done = 0;
  const get = async f => {
    const r = await fetch(f.path); if (!r.ok) throw new Error(`${f.path}: ${r.status}`); let got = 0; const parts = [], rd = r.body.getReader();
    for (;;) { const { done: end, value } = await rd.read(); if (end) break; parts.push(value); got += value.length; done += value.length; progress(Math.min(1, done / total)); } done += f.bytes - got;
    const blob = new Blob(parts, { type: r.headers.get('content-type') || '' }); out[f.as || f.path.replace(/\.bin\.json$/, '.bin')] = f.path.endsWith('.bin.json') ? untext(JSON.parse(await blob.text())) : f.path.endsWith('.json') ? JSON.parse(await blob.text()) : f.path.endsWith('.bin') ? await unpack(blob) : await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  }, queue = [...files].sort((a, b) => b.bytes - a.bytes); await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) { const f = queue.shift(); try { await get(f); } catch (e) { await new Promise(k => setTimeout(k, 900)); await get(f); } } })); return out;
}
addEventListener('game-lost', () => oops('ภาพหยุดทำงาน', 'การ์ดจอของเครื่องหยุดวาดภาพชั่วคราว กดลองใหม่เพื่อเปิดเกมอีกครั้ง เลเวลและท่าที่ฝึกไว้ไม่หาย'));
if (!document.createElement('canvas').getContext('webgl2') || (FILES.some(f => f.path.endsWith('.bin')) && !('DecompressionStream' in window))) oops('เครื่องนี้เปิดเกมไม่ได้', 'เกมต้องใช้เบราว์เซอร์รุ่นใหม่ที่มี WebGL 2 ลองอัปเดตเป็นรุ่นล่าสุด หรือเปิดด้วย Chrome, Edge, Safari หรือ Firefox');
else try {
  const main = import('./main.js'); main.catch(() => {});
  const D = await loadAll(FILES, k => show(`${CITIES[CITY].load} ${Math.floor(k * 100)}%`, k * .8));
  show('กำลังก่อตึก', .82); await (await main).boot(D, show);
} catch (e) { console.error(e); oops('เปิดเกมไม่สำเร็จ', 'โหลดข้อมูลไม่ครบ ตรวจอินเทอร์เน็ตแล้วกดลองใหม่'); }
