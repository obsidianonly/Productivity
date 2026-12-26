// ย่าน แก๊ง ค่าย และครูของเมืองที่กำลังเล่น
import { SK } from './where.js';
import * as cm from './zones-cm.js';
import * as sk from './sk/zones.js';
const Z = SK ? sk : cm;
export const { ZONES, CAMP, STATION, KRUS, WORDS, CALM } = Z;
/** สถานที่น่าเดินที่กดไปได้จากหน้าแผนที่ (go = จุดยืนและทิศที่หันหน้า) */
export const SIGHTS = Z.SIGHTS || [];
/** แผงอาหารที่ปั้นไว้ในเมือง นอกเหนือจากรถเข็น [x, y] */
export const EATS = (Z.EATS || []).map(([x, y]) => ({ x, y }));
export const ZONE = Object.fromEntries(ZONES.map(z => [z.id, z]));
/** ทุกย่านของทุกเมือง (เซฟเดียวกัน) */
export const EVERY = [...cm.ZONES, ...sk.ZONES];
/** ย่านของจุด (x, y) บนแผนที่ = ศูนย์กลางที่ใกล้ที่สุด */
export const zoneAt = (x, y) => { let b = null, d = 1e18; for (const z of ZONES) { const q = (z.at[0] - x) ** 2 + (z.at[1] - y) ** 2 - (z.last ? 9000 : 0); if (q < d) { d = q; b = z; } } return b; };
/** ทุกท่าที่คู่ต่อสู้อาจใช้ใส่เรา (คำนวณล่วงหน้าให้ตัวการ์ตูน) */
export const FOE_MOVES = [...new Set(['khunyak', ...ZONES.flatMap(z => [...z.boss.moves, ...Object.values(z.boss.back || {}).flat()])])];
