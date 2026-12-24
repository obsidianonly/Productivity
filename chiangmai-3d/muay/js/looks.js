// หน้าตาตัวละคร: สีผิว เสื้อผ้า และชุดมวยของตัวเอก (ปลดเพิ่มตามเลเวล)
import { tint } from './folk.js';
const W = '#ffffff', L = (skin, top, bot, hair, shoe = '#2a2320', hat = '#22242a', band = '#c9a24a', wrap = '#d8cbb0') => [skin, top, bot, wrap, hair, shoe, hat, band, '#c9a24a', '#101014', W, W];
/** ชุดตัวเอก: ผ้าหลัก ผ้าขลิบ เชือกพันมือ มงคล/ประเจียด ตรา ปลอกข้อเท้า */
export const OUTFITS = [
  { id: 'daeng', th: 'แดงทองเวียงพิงค์', lv: 1, c: ['#b3121b', '#f0b429', '#e6d9bd', '#c8102e', '#ffe08a', '#f4c542'] }, { id: 'kram', th: 'ครามขาว', lv: 1, c: ['#14326b', '#e9e4d8', '#e6d9bd', '#c8102e', '#ffe08a', '#f4c542'] },
  { id: 'dam', th: 'ดำขลิบแดง', lv: 4, c: ['#17181c', '#b5202a', '#d9d2c4', '#8f1620', '#e8d9b0', '#b5202a'] }, { id: 'khiao', th: 'เขียวใบตองขลิบทอง', lv: 8, c: ['#12553a', '#e0b13a', '#e6d9bd', '#1d6b48', '#ffe08a', '#e0b13a'] },
  { id: 'muang', th: 'ม่วงดอกตะแบก', lv: 12, c: ['#54307e', '#e6d6ee', '#e6d9bd', '#7c3fa0', '#f2e4a8', '#d9b84a'] }, { id: 'khao', th: 'ขาวขลิบทอง', lv: 16, c: ['#e9e6dd', '#c99a2e', '#efe6cf', '#c99a2e', '#8a1c1c', '#c99a2e'] },
  { id: 'fai', th: 'ส้มไฟขลิบดำ', lv: 21, c: ['#d0561a', '#1a1614', '#e6d9bd', '#1a1614', '#f0b429', '#d0561a'] }, { id: 'ngoen', th: 'เงินยวงขลิบน้ำเงิน', lv: 26, c: ['#aab4bf', '#1c3a78', '#dfe3e6', '#1c3a78', '#e9edf1', '#c6d0d9'] },
  { id: 'thong', th: 'ทองคำครูมวย', lv: 32, c: ['#c8952a', '#7a1016', '#efe0b4', '#7a1016', '#ffe9a8', '#ffd76a'] }, { id: 'nin', th: 'นิลเจ้าเวียง', lv: 40, c: ['#0f0f13', '#d9ad45', '#26221f', '#d9ad45', '#fff0c0', '#d9ad45'] },
];
/** ชุดของตัวการ์ตูน (แมว ช้าง) สีสดกว่า: กางเกง ขลิบ มงคล ลายกนก */
const TOON = { daeng: ['#c4121f', '#f3c465', '#c9172a', '#f3c465'], kram: ['#1d47a6', '#f6c860', '#cf2232', '#f6c860'], dam: ['#24252d', '#d8323c', '#c9172a', '#d8323c'], khiao: ['#137a4d', '#f3c465', '#1d8a55', '#f3c465'], muang: ['#6b3aa6', '#f0d9f5', '#8e49bd', '#f3dc8a'], khao: ['#f1ece0', '#d9a437', '#d9a437', '#d9a437'], fai: ['#e8651c', '#2a211d', '#2a211d', '#f7c14a'], ngoen: ['#b4bfcc', '#1f458f', '#1f458f', '#1f458f'], thong: ['#e0a92f', '#8e1420', '#8e1420', '#8e1420'], nin: ['#17171d', '#e6b84c', '#e6b84c', '#e6b84c'] };
/** สีผ้าหลักและผ้าขลิบของชุด o บนตัว who */
export const dye = (who, o) => HERO_SKIN[who] ? o.c : TOON[o.id];
export const HERO_SKIN = { heroM: ['#e0b48f', '#17120f'], heroF: ['#eec3a0', '#1b1310'] };
export const heroTint = (who, id) => { const o = OUTFITS.find(q => q.id === id) || OUTFITS[0]; if (!HERO_SKIN[who]) { const [a, b, m, e] = TOON[o.id]; return tint([W, a, b, '#fdf0de', '#000000', '#fdeee0', m, e, b, '#101014', W, W]); } const [a, b, w, m, e, k] = o.c, [skin, hair] = HERO_SKIN[who]; return tint([skin, a, b, w, hair, W, m, e, k, '#101014', W, W]); };
const FIX = {
  thugA: L('#d8b195', '#7c2f2a', '#3a4658', '#1a1512'), thugB: L('#caa185', '#30343a', '#4a4238', '#17120f'), thugC: L('#e0bca1', '#e6e2d8', '#2c3340', '#1a1512'), thugD: L('#bf967b', '#4e5a3c', '#33302c', '#17120f', '#c9c4ba', '#7c2f2a'), thugE: L('#cfa68b', '#d0c8ba', '#39465c', '#1a1512'), thief: L('#cfa68b', '#2b2f36', '#41464e', '#17120f', '#8f8a80', '#1f2226'),
  boss1: L('#e3c0a5', '#5a2230', '#2a2226', '#2a2a2c', '#1b1512'), boss2: L('#cfa68b', '#24262b', '#3a2f28', '#15110f', '#1b1512', '#8a1f1f'), boss3: L('#bf967b', '#6b4a24', '#2f3438', '#17120f', '#1f1b18', '#3a2b1c'), boss4: L('#d5ae91', '#1e4a52', '#2b2f36', '#17120f', '#1f1b18', '#b9341f'), boss5: L('#e9c7ad', '#1c1e24', '#1c1e24', '#120e0d', '#e0dcd2', '#7a2440'),
  boss6: L('#c69f83', '#4a3a28', '#33302c', '#1a1512'), boss7: L('#cfa68b', '#1c2026', '#1c2026', '#120e0d', '#14110f', '#101215'), boss8: L('#cca68a', '#d9d2c2', '#5b4a35', '#b9b4aa'), boss9: ['#bf9678', '#101014', '#8a1c1c', '#2a2422', '#120e0d', W, '#1a1a1e', '#c9a24a', '#8a1c1c', '#101014', W, W],
  cop: L('#d5b093', '#8a7a56', '#5e5138', '#17120f', '#1a1512', '#8a7a56', '#3b3226'), manA: L('#dcb99d', '#2f5f8a', '#4a4238', '#1d1613'), manB: L('#cfa68b', '#e8e4da', '#6b8fb0', '#231a16'), manC: L('#d5b093', '#27406b', '#27406b', '#c8c4bc'), womA: L('#edcdb3', '#c7563c', '#2b3442', '#231a16'), womB: L('#f1d4bd', '#2f5a44', '#2f5a44', '#1d1613'), womC: L('#e3c0a5', '#e8d8c0', '#7a2440', '#bdb8b0'), kruM: L('#cfa98b', '#efe8d8', '#27406b', '#6b665f'), kruF: L('#e7c5aa', '#7a2440', '#1d2836', '#1d1613'),
};
const TOPS = ['#7c2f2a', '#30343a', '#4e5a3c', '#2f4a6b', '#6b4a24', '#3a3a40', '#8a5a2b', '#5a2230', '#d0c8ba', '#1e4a52'], SK = ['#d8b195', '#caa185', '#bf967b', '#cfa68b', '#dcbba0'], LEG = ['#3a4658', '#4a4238', '#2c3340', '#33302c', '#39465c'], any = a => a[Math.floor(Math.random() * a.length)];
/** สีของตัวละครชื่อ n; mix = สุ่มเสื้อผ้าให้ลูกน้องไม่ซ้ำกัน; band = สีผ้าคาดของแก๊ง */
export function lookOf(n, { mix = false, band } = {}) { const c = [...(FIX[n] || FIX.manA)]; if (mix) { c[0] = any(SK); c[1] = any(TOPS); c[2] = any(LEG); } if (band) { c[6] = band; c[7] = band; } return tint(c); }
