// แผนที่เวียงของเกมมวย: เขตอิทธิพลแก๊ง หัวหน้าแก๊ง ค่าย ครูห้าสาย และเหตุที่กำลังเกิด
import { CityMap } from '../../game/js/map.js';
import { ZONES, CAMP, STATION, KRUS, SIGHTS } from './zones.js';
import { SK } from './where.js';
import { SeaMap } from './sk/map.js';
import { undelta } from '../../game/js/buf.js';
const Base = SK ? SeaMap : CityMap, BOX = SK ? [-1290, -2190, 1170, 1170] : [-1010, -1010, 1010, 1010];
/** ตัดรูปหลายเหลี่ยมด้วยเส้น ax+by<=c */
const cut = (P, a, b, c) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], u = a * p[0] + b * p[1] - c, v = a * q[0] + b * q[1] - c; if (u <= 0) o.push(p); if (u < 0 !== v < 0 && u !== v) { const t = u / (u - v); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } } return o; };
export class FightMap extends Base {
  /** กรอบที่เลื่อนแผนที่ไปดูได้ */
  get box() { return super.box || [-950, -950, 950, 950]; }
  constructor(o, save, story) {
    const at = (key, cat, name, a, more) => ({ key, cat, name, lx: a[0], ly: a[1], ...more }), P = [...ZONES.map(z => at(z.id, 'zone', z.th, z.at, { z })), at('camp', 'camp', CAMP.th, CAMP.at), ...KRUS.map(k => at('kru-' + k.id, 'kru', k.th, k.at, { k })), at('station', 'police', STATION.th, STATION.at), ...SIGHTS.map(k => at('sight-' + k.id, 'sight', k.th, k.at, { k }))];
    super({ ...o, quest: { P, has: () => false } }); this.save = save; this.story = story;
    this.cells = ZONES.map(z => { const [a, b, c, d] = BOX; let p = [[a, b], [c, b], [c, d], [a, d]]; for (const q of ZONES) if (q !== z) { const w = k => k.at[0] ** 2 + k.at[1] ** 2 - (k.last ? 9000 : 0); p = cut(p, 2 * (q.at[0] - z.at[0]), 2 * (q.at[1] - z.at[1]), w(q) - w(z)); } return { z, p }; }); this.land = SK ? undelta(o.area[0].hull) : null;                  // สงขลา: ระบายเขตเฉพาะบนแผ่นดิน
  }
  route(g, X, Y, pts, wide) {
    const L = wide > 3 && this.land; if (L) { g.save(); g.beginPath(); for (let i = 0; i < L.length; i += 2) g[i ? 'lineTo' : 'moveTo'](X(L[i]), Y(L[i + 1])); g.closePath(); g.clip(); }
    if (wide > 3) for (const { z, p } of this.cells) { const st = this.save.s.zone[z.id], done = st?.done, k = (st?.p ?? 100) / 100; g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(q[0]), Y(q[1]))); g.closePath(); g.fillStyle = done ? 'rgba(28,63,148,.17)' : `rgba(207,24,32,${.06 + .17 * k})`; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,255,255,.85)'; g.stroke(); }
    if (L) g.restore();
    super.route(g, X, Y, pts, wide);
  }
  pin(g, x, y, p, r, state) {
    const css = this.css, st = p.z && this.save.s.zone[p.z.id], done = st?.done, shut = p.z?.last && !this.story.open, fill = p.cat === 'zone' ? done ? css.blue : shut ? '#6f6a72' : css.red : p.cat === 'camp' ? css.gold : p.cat === 'kru' ? css.gold : p.cat === 'police' ? '#5b4a35' : p.cat === 'sight' ? '#1c6f68' : css.red, k = r / 9, big = p.cat === 'kru' || p.cat === 'sight' ? .82 : 1; r *= big;
    g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fillStyle = fill; g.fill(); g.lineWidth = state === 'goal' ? 3.4 : 2; g.strokeStyle = state === 'goal' ? css.gold : '#fff'; if (state === 'goal' && fill === css.gold) g.strokeStyle = css.red; g.stroke();
    if (p.cat === 'zone' && !done && !shut && st && st.p < 100) { g.beginPath(); g.arc(x, y, r + 3 * k, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - st.p / 100)); g.lineWidth = 3 * k; g.strokeStyle = css.gold; g.stroke(); }
    const ink = fill === css.gold ? '#3a1408' : '#fff'; g.fillStyle = g.strokeStyle = ink; g.lineWidth = 1.9 * k; g.lineCap = g.lineJoin = 'round'; g.beginPath();
    if (done) { g.moveTo(x - 4 * k, y + .2 * k); g.lineTo(x - 1.1 * k, y + 3.2 * k); g.lineTo(x + 4.2 * k, y - 3 * k); g.stroke(); }
    else if (shut) { g.rect(x - 3.6 * k, y - .4 * k, 7.2 * k, 5 * k); g.fill(); g.beginPath(); g.arc(x, y - .6 * k, 2.4 * k, Math.PI, 0); g.stroke(); }
    else if (p.cat === 'zone') { g.moveTo(x - 4.4 * k, y + 1.6 * k); g.lineTo(x - 4.4 * k, y - 2.6 * k); g.quadraticCurveTo(x - 4.2 * k, y - 4.4 * k, x - 2 * k, y - 4.4 * k); g.lineTo(x + 2.8 * k, y - 4.4 * k); g.quadraticCurveTo(x + 4.6 * k, y - 4.2 * k, x + 4.6 * k, y - 1.6 * k); g.lineTo(x + 4.2 * k, y + 1.4 * k); g.closePath(); g.fill(); g.beginPath(); g.rect(x - 3.2 * k, y + 2.6 * k, 6.6 * k, 2 * k); g.fill(); }
    else if (p.cat === 'camp') { g.rect(x - 4 * k, y - 4 * k, 8 * k, 8 * k); g.stroke(); g.beginPath(); g.arc(x, y, 1.4 * k, 0, 6.3); g.fill(); }
    else if (p.cat === 'kru') { g.arc(x, y - 1.8 * k, 1.9 * k, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(x - 3.6 * k, y + 4 * k); g.quadraticCurveTo(x, y - 2 * k, x + 3.6 * k, y + 4 * k); g.fill(); }
    else if (p.cat === 'sight') { g.rect(x - 4.6 * k, y - 2.4 * k, 9.2 * k, 6 * k); g.rect(x - 1.9 * k, y - 4.2 * k, 3.8 * k, 2 * k); g.fill(); g.fillStyle = fill; g.beginPath(); g.arc(x, y + .6 * k, 1.9 * k, 0, 6.3); g.fill(); }
    else if (p.cat === 'police') { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.5708; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 5 * k, y + Math.sin(a) * 5 * k); g.lineTo(x + Math.cos(a + .628) * 2.2 * k, y + Math.sin(a + .628) * 2.2 * k); } g.fill(); }
    else { g.moveTo(x - 1.4 * k, y - 5 * k); g.lineTo(x + 1.4 * k, y - 5 * k); g.lineTo(x + .8 * k, y + 1.4 * k); g.lineTo(x - .8 * k, y + 1.4 * k); g.fill(); g.beginPath(); g.arc(x, y + 4 * k, 1.3 * k, 0, 6.3); g.fill(); }
  }
  /** จุดหมายของเกมตอนนี้ในรูปแบบหมุด */
  mark(goal) { if (!goal || goal.x === undefined) return null; const z = goal.z, hit = z && goal.kind !== 'event' && this.quest.P.find(p => p.z === z); if (hit) return hit; const m = this.m ||= { key: 'goal', cat: 'event', name: '' }; m.lx = goal.x; m.ly = goal.y; m.name = goal.th; return m; }
}
