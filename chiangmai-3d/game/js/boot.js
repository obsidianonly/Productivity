// จุดเริ่ม: โหลดข้อมูลทันทีที่เปิดหน้า บอกความคืบหน้าจริง แล้วส่งต่อให้เกม
import { loadAll } from './fetch.js';
import { FILES } from './files.js';

const $ = id => document.getElementById(id), show = (text, k) => { $('load').textContent = text; $('start').querySelector('i').style.width = k * 100 + '%'; };
function oops(title, text) {
  const box = document.createElement('div'); box.id = 'oops'; box.setAttribute('role', 'alert'); const h = document.createElement('h2'), p = document.createElement('p'), b = document.createElement('button');
  h.textContent = title; p.textContent = text; b.textContent = 'ลองใหม่'; b.className = 'btn main'; b.onclick = () => location.reload(); box.append(h, p, b); document.body.append(box); $('load').textContent = title;
}
addEventListener('game-lost', () => oops('ภาพหยุดทำงาน', 'การ์ดจอของเครื่องหยุดวาดภาพชั่วคราว กดลองใหม่เพื่อเปิดเกมอีกครั้ง ตราประทับที่เก็บไว้ไม่หาย'));
if (!document.createElement('canvas').getContext('webgl2')) oops('เครื่องนี้เปิดเกมไม่ได้', 'เกมต้องใช้ WebGL 2 ลองอัปเดตเบราว์เซอร์เป็นรุ่นล่าสุด หรือเปิดด้วย Chrome, Edge, Safari หรือ Firefox');
else try {
  const main = import('./main.js'), mb = v => (v / 1e6).toFixed(1); main.catch(() => {});
  const D = await loadAll(FILES, (k, got, all) => show(`โหลดเมือง ${mb(got)} จาก ${mb(all)} MB`, k * .7));
  show('กำลังก่อตึก', .72); await (await main).boot(D, show);
} catch (e) { console.error(e); oops('เปิดเกมไม่สำเร็จ', 'โหลดข้อมูลเมืองไม่ครบ ตรวจอินเทอร์เน็ตแล้วกดลองใหม่'); }
