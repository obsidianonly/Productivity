// บันทึกเกมในเครื่องผู้เล่น (คีย์ muay-1 แยกจากเกมเดินชมเมือง)
import { HEROES } from './heroes.js';
import { KEY, CITY, CITIES, stored } from './where.js';
const num = (v, a, b, d) => Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d;
export const STATS = ['punch', 'kick', 'close', 'body', 'breath', 'wit', 'will'];
export const fresh = () => ({ v: 1, who: 'heroM', fit: 'daeng', lv: 1, xp: 0, sp: 0, kp: 0, money: 50, fame: 0, tired: 0, hp: 1, stats: Object.fromEntries(STATS.map(k => [k, 0])), drill: Object.fromEntries(STATS.map(k => [k, 0])), skills: { hanuman: { n: 0, r: 0 } }, zone: {}, met: {}, seen: {}, best: {}, won: { ko: 0, help: 0, skill: 0, caught: 0, lost: 0, fine: 0, fix: 0 }, at: null, city: 'cm', where: {}, started: false, set: { q: 'auto', sound: true, vol: .8, music: true, speed: 1, hard: 'mid', follow: true, shake: true, slow: true, beat: true } });
/** รับข้อมูลที่เคยบันทึกมาแบบตรวจทุกช่อง ค่าพังหรือค่าแปลกไม่ทำให้เกมล้ม */
export function clean(o, ids, zones, fits) {
  const s = fresh(); if (!o || typeof o !== 'object' || Array.isArray(o)) return s; if (Object.hasOwn(HEROES, o.who)) s.who = o.who; if (fits.includes(o.fit)) s.fit = o.fit;
  s.lv = Math.round(num(o.lv, 1, 40, 1)); s.xp = num(o.xp, 0, 1e6, 0); s.sp = Math.round(num(o.sp, 0, 200, 0)); s.kp = Math.round(num(o.kp, 0, 99, 0)); s.money = Math.round(num(o.money, 0, 1e7, 50)); s.fame = Math.round(num(o.fame, -100, 1000, 0)); s.tired = num(o.tired, 0, 100, 0); s.hp = num(o.hp, .05, 1, 1); s.started = !!o.started;
  for (const k of STATS) { s.stats[k] = Math.round(num(o.stats?.[k], 0, 30, 0)); s.drill[k] = num(o.drill?.[k], 0, 10, 0); } for (const id of ids) { const q = o.skills?.[id]; if (q && typeof q === 'object') s.skills[id] = { n: Math.round(num(q.n, 0, 1e6, 0)), r: Math.round(num(q.r, 0, 2, 0)) }; }
  for (const z of zones) { const q = o.zone?.[z]; if (q && typeof q === 'object') s.zone[z] = { p: num(q.p, 0, 100, 100), done: q.done === true, met: q.met === true }; } for (const k of ['met', 'seen']) if (o[k] && typeof o[k] === 'object') for (const [a, b] of Object.entries(o[k]).slice(0, 200)) if (b === true || b === 1) s[k][String(a).slice(0, 24)] = true; if (o.best && typeof o.best === 'object') for (const [a, b] of Object.entries(o.best).slice(0, 40)) if (Number.isFinite(b)) s.best[String(a).slice(0, 24)] = b;
  for (const k in s.won) s.won[k] = Math.round(num(o.won?.[k], 0, 1e6, 0)); if (Array.isArray(o.at) && o.at.length === 3 && o.at.every(Number.isFinite)) s.at = o.at.map(Number); if (Object.hasOwn(CITIES, o.city)) s.city = o.city; for (const c in CITIES) { const q = o.where?.[c]; if (Array.isArray(q) && q.length === 3 && q.every(Number.isFinite)) s.where[c] = q.map(Number); } const t = o.set || {}; if (['auto', 'high', 'mid', 'low'].includes(t.q)) s.set.q = t.q; for (const k of ['sound', 'music', 'follow', 'shake', 'slow', 'beat']) if (typeof t[k] === 'boolean') s.set[k] = t[k]; s.set.vol = num(t.vol, 0, 1, .8); s.set.speed = num(t.speed, .3, 2.5, 1); if (['easy', 'mid', 'hard'].includes(t.hard)) s.set.hard = t.hard; return s;
}
export class Save {
  constructor(ids, zones, fits) { this.a = [ids, zones, fits]; this.s = clean(null, ...this.a); this.ok = true; }
  load() { try { const t = stored(); if (t) this.s = clean(JSON.parse(t), ...this.a); } catch { this.ok = false; } this.move(CITY); return this.s; }
  /** ย้ายเมือง: จำจุดที่ยืนของแต่ละเมืองแยกกัน */
  move(to) { const s = this.s; if (s.city === to) return; if (s.at) s.where[s.city] = s.at; s.at = s.where[to] || null; s.city = to; }
  put() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); this.ok = true; } catch { this.ok = false; try { globalThis.name = KEY + JSON.stringify(this.s); } catch { /* ไม่ให้เก็บ */ } } }
  /** รับสถานะจากหน้าเดิมตอนหน้าอัปเดต */
  take(o) { this.s = clean(o, ...this.a); this.move(CITY); }
  /** เริ่มใหม่ทั้งหมด (คงการตั้งค่า) */
  wipe() { const set = this.s.set; this.s = fresh(); this.s.set = set; this.s.city = CITY; this.put(); return this.s; }
}
