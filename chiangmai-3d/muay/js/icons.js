// ไอคอนหน้าจอเกมมวย วาดเป็นเส้นเองทั้งหมด (ส่วนที่ซ้ำกับเกมเดินใช้ร่วมกัน)
import { icon as base } from '../../game/js/icons.js';
const line = d => `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const MORE = {
  me: line('<circle cx="12" cy="7" r="3.500"/><path d="M5 20.500c.4-4.400 3-7 7-7s6.600 2.600 7 7M9 4.800c2-1.200 4-1.200 6 0M15.300 5.500l3 1.500"/>'),
  moves: line('<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/>'),
  lock: line('<rect x="5" y="11" width="14" height="9.500" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  star: '<path d="M12 2.300l2.900 6.300 6.800.8-5 4.700 1.300 6.800L12 17.500l-6 3.400 1.300-6.800-5-4.700 6.800-.8z" fill="currentColor"/>',
  badge: '<path d="M12 1.800l2.300 2 3-.5 1 2.900 2.800 1.200-.6 3 1.600 2.600-2.300 2 .1 3-3 .6-1.500 2.700-2.800-1.100-2.800 1.100-1.500-2.700-3-.6.100-3-2.300-2 1.600-2.600-.6-3 2.800-1.200 1-2.900 3 .5z" fill="currentColor"/>',
  play: '<path d="M7 4.500v15l12.500-7.500z" fill="currentColor"/>',
  plus: line('<path d="M12 5v14M5 12h14"/>'), car: line('<path d="M3 16.500V8.500a2 2 0 0 1 2-2h9l4 4.500h1.500a1.500 1.500 0 0 1 1.500 1.500v4M3 16.500h1.500M9.500 16.500h5M19.500 16.500H21M14 6.500V11h4"/><circle cx="7" cy="17" r="2.300"/><circle cx="17" cy="17" r="2.300"/>'),
  bang: '<path d="M10.300 3h3.400l-.7 11h-2zM12 16.500a2.100 2.100 0 1 1 0 4.200 2.100 2.100 0 0 1 0-4.200z" fill="currentColor"/>',
};
export const icon = n => MORE[n] ? `<svg viewBox="0 0 24 24" aria-hidden="true">${MORE[n]}</svg>` : base(n);
