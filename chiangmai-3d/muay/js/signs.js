// ป้ายร้านของเกมมวย: ชื่อร้านจริงชุดใหม่ สีตามแบรนด์ คำบอกประเภทร้าน ป้ายไฟ ป้ายไม้ และป้ายตั้งพื้น (ต่อยอดจากของริมทางในเกมเดิน)
import * as T from '../../game/lib/three.min.js';
import { Props } from '../../game/js/props.js';
import { Buf, rnd, hex, cross } from '../../game/js/buf.js';
import { material } from '../../game/js/light.js';
import { NAMES, WATS, MARKS, ENTRY, extras } from './marks.js';

const CW = 384, CH = 80, { min, max, ceil, floor, sqrt } = Math;
// พื้นป้าย, ตัวหนังสือ, แบบ (w = ไม้, n = ป้ายไฟกลางคืน)
const LOOK = {
  food: [['#a3201a', '#fff1cf'], ['#f5e6b8', '#8a1c14'], ['#1f4a34', '#f6e7b8'], ['#eab42a', '#3a1a0c'], ['#5b3a24', '#f4dfb4', 'w'], ['#fbf7ea', '#1d3c6e'], ['#c8461f', '#fff8e4']],
  cafe: [['#2b2926', '#f2e6d2'], ['#ece2cf', '#3a2d22'], ['#4b5d4f', '#f5efe2'], ['#f6f3ec', '#1f2a2e'], ['#8a6242', '#fff5e0', 'w'], ['#23424a', '#f7e9c9']],
  bar: [['#17131c', '#ff5f9a', 'n'], ['#14161f', '#59c7ff', 'n'], ['#1b140f', '#ffb347', 'n'], ['#2a1a12', '#f2d9a4', 'w'], ['#1a1a1a', '#f2f2f2']],
  stay: [['#3b2a1e', '#e9c987'], ['#f2ede1', '#5a3a22'], ['#22343f', '#f0dfb8'], ['#7a5434', '#fdf0d4', 'w'], ['#e6ddc8', '#2f4a3a'], ['#36454a', '#ffffff']],
  spa: [['#3d5a3a', '#f3e8c6'], ['#efe2c4', '#4a5f2f'], ['#6d3f2e', '#f6e4c0'], ['#f6d9dc', '#8a2f4a'], ['#7b4a2a', '#ffe9c2', 'w']],
  beauty: [['#1c1c1e', '#f4ddc2'], ['#f7dfe4', '#a02a55'], ['#ffffff', '#222222'], ['#5a2a4c', '#ffe6f2'], ['#20304a', '#f4f4f4']],
  clinic: [['#ffffff', '#0d6b4a'], ['#e9f4f1', '#14506a'], ['#0f6a7a', '#ffffff']], drug: [['#0e7a45', '#ffffff'], ['#ffffff', '#0e7a45'], ['#1c5fa8', '#ffffff']],
  bank: [['#1d3f77', '#ffffff'], ['#f3c21d', '#1d2a3f'], ['#0d5f3f', '#ffffff']], tour: [['#0f5fa3', '#ffffff'], ['#f6b21b', '#152a4a'], ['#ffffff', '#c5281c'], ['#1b7a63', '#fff6d8']],
  moto: [['#c9271c', '#ffffff'], ['#ffd21f', '#1c1c1c'], ['#16407f', '#ffffff'], ['#ffffff', '#b5201a']], wash: [['#1f8fc9', '#ffffff'], ['#ffffff', '#1a6fae'], ['#e8f5fb', '#0f5c86']],
  learn: [['#f5efdd', '#21406e'], ['#21406e', '#ffe9a8'], ['#7b2f2a', '#fff3da']], gym: [['#1a1a1a', '#ffcf2e'], ['#a81d1a', '#ffffff'], ['#f3f1ea', '#23504a']],
  pet: [['#f6b73c', '#4a2a10'], ['#2f7f79', '#ffffff']], art: [['#f7f5f0', '#1c1c1c'], ['#22252b', '#f0e6d2'], ['#8a6242', '#fff5e0', 'w']], mart: [['#1d6b4a', '#ffffff'], ['#c8321f', '#ffffff'], ['#f0f0ea', '#c33a1e']],
  shop: [['#f4f0e6', '#2b3a55'], ['#24426b', '#ffffff'], ['#b5532c', '#fff4de'], ['#efe6d0', '#8b2f1c'], ['#335c55', '#f7efda'], ['#7a5434', '#fdf0d4', 'w'], ['#ffffff', '#c5281c']],
  gate: [['#7a1f18', '#ffe9b0']], ring: [['#11151f', '#ffcf2e']], school: [['#f6f1e2', '#1d3c6e']], police: [['#5a1420', '#f6e3b4']], post: [['#d8232a', '#ffffff']], fire: [['#b3201a', '#ffffff']], cross: [['#ffffff', '#c5161d']], baac: [['#0f6b3a', '#f6d24a']], toyota: [['#ffffff', '#c5161d']],
  soi: [['#1f4e8c', '#ffffff']], wat: [['#7d1f18', '#f3cf6e']], gov: [['#f4efe2', '#4a2a14']], brass: [['#33261a', '#e7c878']],
};
// ยี่ห้อที่คนจำสีได้: [คำในชื่อ, พื้น, ตัวหนังสือ, แถบสีบน-ล่าง]
const BRAND = [[/7-?eleven|เซเว่น/i, '#ffffff', '#0b7a43', ['#f07f1a', '#0b7a43', '#d8232a']], [/lotus/i, '#00a39a', '#ffffff', ['#ffe14a']], [/kbank|kasikorn|กสิกร/i, '#0f8a3c', '#ffffff', ['#c9232b']], [/\bscb\b|ไทยพาณิชย์|siam commercial/i, '#4b2a86', '#ffffff'], [/krungsri|กรุงศรี|ayudh/i, '#f7c325', '#4a3424'],
  [/krung ?thai|กรุงไทย|\bktb\b/i, '#12a5e0', '#ffffff'], [/bangkok bank|ธนาคารกรุงเทพ/i, '#1e3f8f', '#ffffff'], [/ออมสิน|government savings|\bgsb\b/i, '#e4218b', '#ffffff'], [/ธ\.?ก\.?ส|เพื่อการเกษตร|baac/i, '#0f6b3a', '#f6d24a'], [/ทหารไทย|\bttb\b|tmb/i, '#0f4da2', '#ffffff', ['#f58220']],
  [/ไปรษณีย์|thailand post/i, '#d8232a', '#ffffff', ['#ffffff']], [/amazon/i, '#12492f', '#ffffff', ['#c9232b']], [/starbucks/i, '#0b6b47', '#ffffff'], [/dairy queen/i, '#ffffff', '#d8232a', ['#1c5fa8']], [/subway/i, '#0b7a43', '#ffd21f'], [/mcdonald/i, '#c4161c', '#ffc72c'], [/burger king/i, '#d62300', '#fff3dc'], [/kfc/i, '#c8102e', '#ffffff'],
  [/western union/i, '#ffd400', '#1a1a1a'], [/\bdhl\b/i, '#ffcc00', '#d40511'], [/\bups\b/i, '#4a2c17', '#ffb500'], [/wawee|วาวี/i, '#3a1e12', '#f2d9a4'], [/black canyon/i, '#1a1a1a', '#f2b632'], [/watsons/i, '#00a0af', '#ffffff'], [/\bboots\b/i, '#ffffff', '#0b2f74'], [/super ?rich/i, '#0f7a3c', '#ffd84a'], [/การบินไทย|thai airways/i, '#4b2a86', '#f6c945'], [/green ?bus/i, '#0f7a3c', '#ffffff']];
// คำบอกประเภท ใส่เมื่อชื่อร้านยังไม่บอกเอง
const SUB = {
  spa: ['นวดแผนไทย · THAI MASSAGE', /massage|นวด|spa|สปา/i], food: ['ร้านอาหาร · RESTAURANT', /restaurant|อาหาร|ครัว|ข้าว|ก๋วย|ส้มตำ|kitchen|food|bistro|pizza|noodle|grill|burger|steak|sushi|eat|ขนม|หมู|ไก่/i], cafe: ['กาแฟ · COFFEE', /coffee|cafe|café|คาเฟ่|กาแฟ|bakery|tea|ชา|juice|roast|brew|bagel|espresso/i],
  bar: ['BAR', /bar|บาร์|pub|ผับ|beer|wine|cocktail/i], stay: ['ที่พัก · ROOMS', /hotel|hostel|house|โรงแรม|โฮเต|โฮส|เกสต์|resort|รีสอร์|inn|lodge|place|villa|residence|room|home|บ้าน|mansion|b&b|bed|suite|apart|court/i], beauty: ['เสริมสวย · SALON', /hair|salon|ผม|tattoo|nail|barber|เสริมสวย|lash|บาร์เบอร์|สัก|beauty|cut/i],
  clinic: ['คลินิก · CLINIC', /clinic|คล[ิี]น|dental|ทันต|optic|ศูนย์/i], drug: ['ร้านขายยา · PHARMACY', /pharm|ยา|เภสัช|drug|ฟาร์มา/i], tour: ['ทัวร์ · TOUR & TICKET', /tour|travel|ทัวร์|ticket|trip|trek|การบิน/i], moto: ['รถเช่า · BIKE RENTAL', /rent|เช่า|bike|motor|car|มอเตอร์|กลึง|การาจ|service|บริการ|mechanic/i], wash: ['ซักอบรีด · LAUNDRY', /laundry|ซัก|wash/i], art: ['GALLERY', /gallery|studio|แกลเลอ|สตูดิโอ|art/i], bank: ['แลกเงิน · EXCHANGE', /bank|ธนาคาร|exchange|แลก|union/i],
};
const PLAIN = ['soi', 'wat', 'gov', 'brass', 'gate', 'ring', 'school', 'police', 'post', 'fire', 'cross', 'baac', 'toyota'];
const FACE = ['Prompt', 'Kanit', 'Mitr'], TAIL = ', "Prompt", "Noto Sans Thai", "Leelawadee UI", "Thonburi", sans-serif';
const VERT = /* glsl */`uniform mat4 viewMatrix, projectionMatrix; in vec3 position; in vec3 normal; in vec2 uv; in float glow; out vec3 vP; out vec3 vN; out vec2 vT; out float vG;
void main() { vP = position; vN = normal; vT = uv; vG = glow; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const FRAG = /* glsl */`uniform sampler2D uTex; in vec3 vP; in vec3 vN; in vec2 vT; in float vG; out vec4 o;
void main() { vec4 s = texture(uTex, vT); if (vG < -.5 && s.a < .42) discard; vec3 n = normalize(vN), a = pow(s.rgb, vec3(2.2)); o = vec4(tone(haze(lit(a, n, vP, 1., sunlight(vP, n)) + a * max(vG, 0.), vP)), 1.); }`;
let mat = null;

/** แผ่นรวมตัวหนังสือของป้ายทุกใบในช่องเมืองหนึ่งช่อง */
export class Board {
  constructor(n) { this.k = 0; this.map = new Map(); this.p = []; this.u = []; this.nn = []; this.gl = []; this.i = []; if (n) { this.cols = max(1, min(5, ceil(sqrt(n * CH / CW)))); this.rows = ceil(n / this.cols); const c = this.c = document.createElement('canvas'); c.width = this.cols * CW; c.height = this.rows * CH; this.g = c.getContext('2d'); } }
  slot(text, cat, seed) {
    const id = cat + '|' + text; let r = this.map.get(id); if (r) return r;
    const k = this.k++, x = k % this.cols * CW, y = floor(k / this.cols) * CH, g = this.g, set = LOOK[cat] || LOOK.shop, own = PLAIN.includes(cat), br = !own && BRAND.find(b => b[0].test(text)), [bg, fg, how] = br ? [br[1], br[2]] : set[floor(rnd(seed, 2) * set.length)];
    g.save(); g.beginPath(); g.rect(x, y, CW, CH); g.clip(); g.fillStyle = bg; g.fillRect(x, y, CW, CH);
    if (how === 'w') for (let i = 0; i < 26; i++) { g.globalAlpha = .05 + .12 * rnd(seed, i + 40); g.fillStyle = i % 3 ? '#1c0d04' : '#f1cf9c'; g.fillRect(x, y + rnd(seed, i + 70) * CH, CW, 1 + 2 * rnd(seed, i + 90)); }
    g.globalAlpha = 1; let top = 0, bot = 0;
    if (br?.[3]) { const h = br[3].length > 1 ? 7 : 8; br[3].forEach((c, i) => { g.fillStyle = c; g.fillRect(x, y + i * h, CW, h); if (br[3].length > 1) g.fillRect(x, y + CH - (br[3].length - i) * h, CW, h); }); top = br[3].length * h; bot = br[3].length > 1 ? top : 0; }
    else if (own && cat !== 'soi') { g.strokeStyle = fg; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, CW - 12, CH - 12); g.lineWidth = 1; g.strokeRect(x + 11, y + 11, CW - 22, CH - 22); }
    else if (!own && how !== 'n' && rnd(seed, 3) < .3) { g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, CW - 12, CH - 12); g.globalAlpha = 1; }
    const plain = own, s = SUB[cat], sub = !plain && !br && s && !s[1].test(text) ? s[0] : '', fam = plain ? '600 ' : ['600 ', '700 ', '500 '][seed % 3], face = `"${plain ? 'Prompt' : FACE[seed % 3]}"`, mid = y + top + (CH - top - bot) / 2;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
    const put = (t, px, cy, w, f = fam) => { g.font = `${f}${px}px ${face}${TAIL}`; const m = g.measureText(t).width; if (m > w) { px = max(14, px * w / m); g.font = `${f}${px}px ${face}${TAIL}`; } g.fillText(t, x + CW / 2, cy + px * .06, w + 8); };
    if (how === 'n') { g.shadowColor = fg; g.shadowBlur = 12; }
    const cut = sub ? null : split(text);
    if (sub) { put(text, 38, y + 31, CW - 32); g.globalAlpha = .85; put(sub, 17, y + 64, CW - 40, '500 '); }
    else if (cut) { put(cut[0], 34, mid - (own ? 12 : 15), CW - 36); put(cut[1], own ? 18 : 25, mid + (own ? 22 : 18), CW - 36, '500 '); }
    else put(text, top + bot > 20 ? 34 : 45, mid, CW - (plain ? 44 : 32));
    g.restore();
    r = [x / this.c.width, 1 - (y + CH) / this.c.height, (x + CW) / this.c.width, 1 - y / this.c.height]; r.glow = how === 'n' ? .9 : br && cat !== 'shop' ? .12 : 0; this.map.set(id, r); return r;
  }
  quad(a, b, c, d, uv) { const [u0, v0, u1, v1] = uv, n = cross(a, b, d), k = this.p.length / 3, q = uv.glow || 0; this.p.push(...a, ...b, ...c, ...d); this.nn.push(...n, ...n, ...n, ...n); this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.gl.push(q, q, q, q); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  mesh() {
    if (!this.i.length) return null;
    const g = new T.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), s)); at('position', this.p, 3); at('normal', this.nn, 3); at('uv', this.u, 2); at('glow', this.gl, 1); g.setIndex(this.i); g.computeBoundingSphere();
    const t = new T.CanvasTexture(this.c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    mat ||= material({ vert: VERT, frag: FRAG, own: { uTex: { value: null } } });
    const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.userData.tex = t; m.onBeforeRender = () => { mat.uniforms.uTex.value = t; mat.uniformsNeedUpdate = true; }; return m;
  }
}
/** ชื่อสองภาษาหรือชื่อยาว: แบ่งสองบรรทัด */
export function split(t) {
  let m = t.match(/^(.+?)\s*\n\s*(.+)$/); if (m) return [m[1], m[2]];
  m = t.match(/^(.*?[฀-๿][^A-Za-z]*?)\s+([A-Za-z].{2,})$/) || t.match(/^([A-Za-z][^฀-๿]{2,}?)\s+([฀-๿].*)$/); if (m && m[1].length > 2) return [m[1].trim(), m[2].trim()];
  if (t.length < 23) return null;
  let b = -1; for (let i = 1; i < t.length; i++) if (t[i] === ' ' && Math.abs(i - t.length / 2) < Math.abs(b - t.length / 2)) b = i;
  return b > 3 && b < t.length - 3 ? [t.slice(0, b), t.slice(b + 1)] : null;
}

export class Street extends Props {
  constructor(city, data) {
    super(city, data);
    for (const [x, y, fn] of extras(this)) this.add(x, y, fn, 'temple');
    for (const [k, e, th, en, cat, w, z] of NAMES) {        // ป้ายสถานที่ราชการ โรงเรียน ตลาด
      const b = city.info[k], q = b && this.edgeOf(b, e); if (!q) continue; const x = (q.x + q.p) / 2, y = (q.y + q.q) / 2, t = th + '\n' + en;
      this.add(x, y, (B, S) => { const ux = (q.p - q.x) / q.d, uy = (q.q - q.y) / q.d; this.name(B, S, t, cat, x, y, ux, uy, Math.min(w, q.d * .92), z, .16); if (ENTRY.has(cat) && MARKS[k]?.skin?.[0] !== 'g_arcade' && b.wall / b.fl > 2.6 && b.fl > 1 && !b.rings[1]) this.entry(B, x, y, ux, uy); }, false).text.push(t);
    }
    const seen = new Set(), gates = [...this.d.gate].sort((a, b) => (a[6] || a[5] <= 2.8 ? 1 : 0) - (b[6] || b[5] <= 2.8 ? 1 : 0));
    for (const [, k, x, y, ang, wd, foot] of gates) {       // ชื่อวัดบนซุ้มประตู (วัดที่มีแต่ประตูเล็ก ติดคานเหนือประตู)
      const w = this.wats[k], big = !foot && wd > 2.8; if (!big && seen.has(k)) continue; seen.add(k); const t = (WATS[k] || w.name) + (w.en ? '\n' + w.en : ''), c = Math.cos(ang), s = Math.sin(ang), ww = big ? Math.min(3.5, wd * .88) : 2.5;
      this.add(x, y, (B, S) => { for (const f of [1, -1]) this.name(B, S, t, 'wat', x, y, c * f, s * f, ww, big ? 3.5 - .30 : 2.62, big ? .36 : .06, !big || f < 0); }, false).text.push(t);
    }
  }
  /** ทางเข้าอาคารราชการ/โรงเรียน: ประตูกระจก หลังคายื่น เสาคู่ ชานพัก */
  entry(B, x, y, ux, uy) {
    const L = this.L, w = hex(0xf2eee4), P0 = L('plain'), P = (u, v, z) => [x + ux * u + uy * v, z, -(y + uy * u - ux * v)], box = (u, v, z, a, h, d, l, c, f = 63) => { const q = P(u, v, 0); B.box(q[0], z, q[2], a, h, d, ux, -uy, l, c, 2, f); };
    B.quad(P(-2, .04, 0), P(2, .04, 0), P(2, .04, 2.62), P(-2, .04, 2.62), [0, 0, 1, .80], L('u_glass'), w); box(0, 1.1, 2.62, 5, .16, 2.2, P0, w); for (const e of [-2.2, 2.2]) box(e, 1.95, 0, .24, 2.62, .24, P0, w, 15); box(0, 1.05, -.02, 5, .14, 2.1, L('f_stone'), hex(0xd8d0c2), 31);
  }
  /** ป้ายชื่อหนึ่งใบบนระนาบที่กำหนด */
  name(B, S, t, cat, x, y, ux, uy, w, z, out, bare = false) {
    const uv = S.slot(t, cat, 1), h = w * CH / CW, P = (u, v, zz) => [x + ux * u + uy * v, zz, -(y + uy * u - ux * v)], q = P(0, out / 2, 0);
    if (!bare) B.box(q[0], z - .05, q[2], w + .1, h + .1, out, ux, -uy, this.L('plain'), hex(0x5b4632), 2, 63);
    S.quad(P(-w / 2, out + .015, z), P(w / 2, out + .015, z), P(w / 2, out + .015, z + h), P(-w / 2, out + .015, z + h), uv);
  }
  shop(B, S, s, k, b, x, y, bw, ux, uy) {
    const L = this.L, P0 = L('plain'), kind = s[4], uv = S.slot(s[0], kind, k), fh = b.wall / b.fl, one = b.fl === 1, big = /7-?eleven|lotus|ธนาคาร|bank/i.test(s[0]) && kind !== 'tour', h = min(one ? b.wall - .1 : fh + .15, 3.9), w = big ? bw * .98 : min(bw * .86, 3.6), hh = w * CH / CW * .86;
    const P = (u, v, z) => [x + ux * u + uy * v, z, -(y + uy * u - ux * v)], col = hex(kind === 'bar' ? 0x1d1a1f : 0x55524c), z0 = one ? h - hh - .02 : max(2.99, h - hh - .02), r = rnd(k, 5);          // อยู่เหนือกันสาด
    const face = (u, o, z, ww, hg) => S.quad(P(u - ww / 2, o, z), P(u + ww / 2, o, z), P(u + ww / 2, o, z + hg), P(u - ww / 2, o, z + hg), uv), box = (u, v, z, ww, hg, dp, c) => { const q = P(u, v, 0); B.box(q[0], z, q[2], ww, hg, dp, ux, -uy, P0, c, 2, 63); };
    box(0, .09, z0 - .03, w + .06, hh + .06, .14, col); face(0, .175, z0, w, hh);
    if (r < .62) {                                          // ป้ายยื่นออกถนน อ่านได้ตอนเดินตามทางเท้า
      const u = (rnd(k, 6) < .5 ? -1 : 1) * (bw / 2 - .25), ww = 1.5, h2 = ww * CH / CW, z = one ? 2.25 : 2.55 + .5 * rnd(k, 7), q = P(u, .28 + ww / 2, 0);
      B.box(q[0], z - .02, q[2], ww + .04, h2 + .04, .07, uy, ux, P0, col, 2, 63);
      for (const f of [1, -1]) { const E = (v, zz) => P(u + f * .042, .28 + (f > 0 ? ww - v : v), zz); S.quad(E(0, z), E(ww, z), E(ww, z + h2), E(0, z + h2), uv); }
      const m = P(u, .16, 0); B.box(m[0], z + h2 * .5, m[2], .3, .03, .03, uy, ux, P0, col, 2, 15);
    }
    if (rnd(k, 8) < ({ spa: .75, food: .5, cafe: .5, tour: .7, moto: .6, wash: .5, bar: .4 }[kind] || 0)) this.easel(B, S, uv, kind, k, P, (rnd(k, 9) < .5 ? -1 : 1) * bw * .33, ux, uy);
  }
  awnings(B, b, e, w) { if (!MARKS[b.k] && (b.fl > 1 || !this.city.named.get(b.k * 64 + e))) super.awnings(B, b, e, w); }          // ตึกชั้นเดียว กันสาดจะบังป้าย
  /** ป้ายตั้งพื้นหน้าร้าน: ชื่อร้านกับรายการราคา */
  easel(B, S, uv, kind, k, P, u, ux, uy) {
    const l = this.L('plain'), wood = hex(0x7a5a3c), black = hex(kind === 'spa' || kind === 'tour' || kind === 'moto' ? 0xf2ead6 : 0x23282a), ink = hex(kind === 'spa' || kind === 'tour' || kind === 'moto' ? 0x6a3a28 : 0xe6e2d4), o = .62, w = .56, f = z => o - (z - .1) * .16;
    const Q = (a, b, z0, z1, d, c, lay = l) => { const A = P(u + a, f(z0) + d, z0), D = P(u + b, f(z0) + d, z0), E = P(u + b, f(z1) + d, z1), F = P(u + a, f(z1) + d, z1); B.quad(A, D, E, F, [0, 0, .2, .2], lay, c); B.quad(D, A, F, E, [0, 0, .2, .2], lay, c); };
    Q(-w / 2, w / 2, .10, 1.02, 0, wood); Q(-w / 2 + .03, w / 2 - .03, .16, .98, .012, black);
    for (let i = 0; i < 6; i++) { const a = .09 + .16 * rnd(k, i + 20), z = .70 - i * .085; Q(-w / 2 + .06, -w / 2 + .10 + a, z, z + .028, .02, ink); Q(w / 2 - .16, w / 2 - .07, z, z + .028, .02, ink); }
    const h = (w - .08) * CH / CW, z = .95 - h; S.quad(P(u - w / 2 + .04, f(z) + .024, z), P(u + w / 2 - .04, f(z) + .024, z), P(u + w / 2 - .04, f(z + h) + .024, z + h), P(u - w / 2 + .04, f(z + h) + .024, z + h), uv);
    for (const e of [-1, 1]) { const q = P(u + e * (w / 2 - .03), .36, 0); B.box(q[0], 0, q[2], .03, .9, .03, ux, -uy, l, wood, 2, 15); }
  }
  detail(k, extra) {
    const t = this.byTile.get(k), B = new Buf(2048), S = new Board(t ? t.text.length : 0), g = new T.Group(); if (t) for (const fn of t.near) fn(B, S); extra?.(B);
    if (B.m) { const m = new T.Mesh(B.geometry(), this.city.mat); m.matrixAutoUpdate = false; g.add(m); }
    const m = S.mesh(); if (m) g.add(m); g.matrixAutoUpdate = false; return g;
  }
}
