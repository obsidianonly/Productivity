// ไอคอนและตราประทับ วาดเป็นเส้นเองทั้งหมด (ไม่มีไฟล์ภาพ)
const line = d => `<g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const UI = {
  menu: line('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  close: line('<path d="M6 6l12 12M18 6L6 18"/>'),
  map: line('<path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500zM9 4v13.500M15 6.500V20"/>'),
  book: line('<path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500C7 18 10 18.500 12 20c2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/>'),
  gear: line('<path d="M4 7h9M19 7h1M4 12h2M12 12h8M4 17h7M17 17h3"/><circle cx="16" cy="7" r="2.500"/><circle cx="9" cy="12" r="2.500"/><circle cx="14" cy="17" r="2.500"/>'),
  help: line('<circle cx="12" cy="12" r="9"/><path d="M9.300 9.500a2.800 2.800 0 1 1 4 2.700c-.9.500-1.300 1-1.300 2M12 17.200v.1"/>'),
  data: line('<ellipse cx="12" cy="6" rx="7.500" ry="2.800"/><path d="M4.500 6v6c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800V6M4.500 12v6c0 1.500 3.400 2.800 7.500 2.800s7.500-1.300 7.500-2.800v-6"/>'),
  walk: line('<circle cx="13" cy="4.500" r="1.800"/><path d="M12.500 8.500l-1.500 6 3.500 3L16 21.500M11 14.500l-1.500 3.500L7 21.500M12.500 8.500L8.500 10.500 7.500 14M12.800 9l2.500 2.500 3 1"/>'),
  run: line('<circle cx="15.500" cy="4.500" r="1.800"/><path d="M13.500 8.500L10 13l4 3-1.500 5.500M10 13l-2 3.500H4M13.500 8.500L9 7.500 6 10.500M14 9l2.500 3H20"/>'),
  jump: line('<path d="M12 15V4M7.500 8.500L12 4l4.500 4.500M5 20c2-2.300 4.300-3.300 7-3.300s5 1 7 3.300"/>'),
  wai: line('<path d="M11.800 5.200c0-1.300-1.900-1.400-2.100-.1L8.600 12l-3.100 4.200-2.700 2.500 3.600 3.300 3.400-2.900c1.300-1.100 2-2.400 2-4zM12.200 5.200c0-1.300 1.900-1.400 2.100-.1l1.100 6.900 3.100 4.200 2.700 2.500-3.600 3.300-3.400-2.900c-1.300-1.100-2-2.400-2-4z"/>'),
  stop: '<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  arrow: '<path d="M12 2.500l7.500 17.500L12 16l-7.500 4z" fill="currentColor"/>',
  sound: line('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>'),
  mute: line('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>'),
  full: line('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  check: line('<path d="M5 12.500l4.500 4.500L19 7.500"/>'),
};
/** ไอคอนปุ่ม 24x24 */
export const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${UI[n]}</svg>`;

const king = (x, s = 1) => `<g transform="translate(${x} ${s > 1 ? 8 : 11}) scale(${s})"><path d="M0-4l1.300 4.500h-2.600z"/><circle cy="3.200" r="2.300"/><path d="M-3.600 7.500Q0 5 3.600 7.500L4.800 23h-9.600z"/></g>`;
// รูปในตรา 48x48
const ART = {
  viharn: '<path d="M24 1.500l1.200 5.500h-2.400zM24 7.500l14.500 16.500H33L24 13.800 15 24H9.500zM24 16.800l7 7.700H17zM8.500 25.500h10L13 34H1.500zM39.500 25.500h-10L35 34h11.500zM19.500 27h9v16.500h-9zM10 35.500h4v8h-4zM34 35.500h4v8h-4zM5 44.500h38V47H5z"/>',
  bell: '<path d="M24 1.500l1.500 10h-3zM21.800 12.500h4.400l1 3.500h-6.400zM20.300 17h7.400c.2 5.500 5.600 7.500 6.600 15H13.700c1-7.500 6.400-9.500 6.600-15zM11.500 33.200h25v3.300h-25zM9 37.700h30V41H9zM6 42.200h36V46H6z"/>',
  lanna: '<path d="M24 1.500l1.400 8.500h-2.800zM21.500 11h5l.9 2.800h-6.800zM20 15h8c.3 3 2 4 2.500 6.500h-13C18 19 19.700 18 20 15zM16.500 22.700h15v2.800h-15zM18.500 26.700h11V33h-11zM15 34.200h18V37H15zM12 38.200h24V41H12zM8.500 42.200h31V46h-31z"/>',
  luang: '<path fill-rule="evenodd" d="M18 12l2-4.500 2.500 2 2-3.500 2.500 3 2.500-1.500L31 12l1 5H16.500zM14.500 18.500h19.500l1.500 6.500H13zM11.500 26.500h25.500L39 34H9.500zM7.500 35.500h33.500l1.500 10.500H6zM21.500 46v-5.500a2.700 2.700 0 0 1 5.400 0V46zM22 32.500V30a2.200 2.200 0 0 1 4.400 0v2.500z"/>',
  gate: '<path d="M3 44V18.500h3.500V14H11v4.500h3V14h4.500v4.500H20V44zM28 44V18.500h1.500V14H34v4.500h3V14h4.500v4.500H45V44z"/><path d="M20 23l3.300 1.800V44H20zM28 23l-3.300 1.800V44H28z" opacity=".6"/>',
  corner: '<path d="M3 21l3.500-1.400v3.500l3.800-1.500v-3.500l4-1.600v3.500l3.800-1.500V15l5.400-2.200V44L3 36.500z"/><path d="M45 21l-3.500-1.400v3.500l-3.800-1.500v-3.500l-4-1.600v3.500l-3.800-1.500V15l-5.400-2.200V44L45 36.500z" opacity=".6"/>',
  kings: king(11) + king(37) + king(24, 1.12) + '<path d="M4 36.500h40V41H4zM1.500 42.200h45V46h-45z"/>',
  hall: '<path d="M24 6l19 11v3H5v-3zM7.500 22H13v16H7.500zM16.500 22H22v16h-5.500zM26 22h5.500v16H26zM35 22h5.500v16H35zM4 39.500h40V44H4z"/>',
  house: '<path fill-rule="evenodd" d="M24 4l20 13.500h-4V31h2v3h-3v11h-3.500V34h-23v11H9V34H6v-3h2V17.500H4zM13 20.500V30h6v-9.500zM22 20.500V30h5v-9.500zM30 20.500V30h5.500v-9.500z"/>',
  shrine: '<path d="M24 2l1.600 9.500L33 18h-3.500l6.500 7.500H12L18.500 18H15l7.400-6.500zM14 27h3.500v12H14zM30.500 27H34v12h-3.500zM21.500 29h5v10h-5zM10 40h28v5.500H10z"/>',
  market: '<path d="M24 4c10 0 18 5.500 20 13.500H4C6 9.500 14 4 24 4z"/><path d="M22.800 18.500h2.400V28h-2.400zM8 28.500h32l-2.500 10h-27z"/><circle cx="16" cy="42" r="3.500"/><circle cx="32" cy="42" r="3.500"/>',
  park: '<path d="M24 3c6 0 9.500 3.800 9.500 8 4 .6 6.500 3.500 6.500 7.200 0 4.500-3.800 7.800-9 7.800h-4.500v12h-5V26H17c-5.200 0-9-3.300-9-7.800 0-3.700 2.500-6.600 6.500-7.200C14.500 6.800 18 3 24 3z"/><path d="M5 40c4-2.500 7-2.500 10 0s6 2.500 9 0 6-2.500 9 0 6 2.500 10 0v4c-4 2.500-7 2.500-10 0s-6-2.500-9 0-6 2.500-9 0-6-2.500-10 0z"/>',
};
const PICK = { threekings: 'kings', artcentre: 'hall', folklife: 'house', burirat: 'house', mangrai: 'shrine', inthakhin: 'shrine', market: 'market', buakhat: 'park', chediluang: 'luang', chiangman: 'lanna', phrasingh: 'viharn', phantao: 'viharn', sadue: 'viharn' };
const seed = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const art = p => ART[PICK[p.key] || (p.cat === 'wat' ? ['bell', 'lanna', 'viharn'][seed(p.key) % 3] : p.cat)];
/** ตรายางหมึกแดง: วงแหวนขาด ๆ แบบหมึกไม่ทั่ว เอียงไม่เท่ากันทุกดวง */
export function stamp(p, done) {
  const h = seed(p.key), t = done ? (h % 23) - 11 : 0, d = k => done ? `stroke-dasharray="${20 + (h >> k) % 17} ${.6 + ((h >> k + 3) % 9) / 9} ${31 + (h >> k + 2) % 23} ${.4 + ((h >> k + 5) % 7) / 8}"` : 'stroke-dasharray="3 4"';
  return `<svg class="stamp${done ? ' done' : ''}" viewBox="0 0 80 80" aria-hidden="true"><g transform="rotate(${t} 40 40)"><g fill="none" stroke="currentColor"><circle cx="40" cy="40" r="37" stroke-width="${done ? 3 : 1.5}" ${d(1)}/>${done ? `<circle cx="40" cy="40" r="32" stroke-width="1.300" ${d(4)}/>` : ''}</g><g fill="currentColor" transform="translate(${p.cat === 'wat' ? '16 13' : '16 15'})">${art(p)}</g></g></svg>`;
}
