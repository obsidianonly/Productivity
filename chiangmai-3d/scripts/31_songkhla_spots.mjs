// เมืองสงขลา: จุดยืนกว้างของแต่ละย่าน (ให้คนออกแบบเลือก) และตำแหน่งรถเข็นขายอาหารริมทางเท้า ลง muay/sk/data/carts.json
// และใน muay/sk/data/net.json: ช่วงถนนที่เดินทะลุไม่ได้ (แถว "x") กับชื่อถนนที่แผนที่มีแต่ภาษาอังกฤษ
// วิธีใช้: node scripts/31_songkhla_spots.mjs [open "x,y,รัศมีค้น" ...]   ไม่ใส่อะไร = วางรถเข็น
import fs from 'node:fs'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), M = ROOT + 'muay/', rd = n => JSON.parse(fs.readFileSync(`${M}sk/data/${n}.json`)); globalThis.document ||= { createElement: () => ({ getContext: () => ({}) }) };
const { undelta } = await import(ROOT + 'game/js/buf.js'), { City } = await import(ROOT + 'game/js/city.js'), { unpack } = await import(M + 'js/load.js'), { land } = await import(M + 'js/land.js'), { Shore } = await import(M + 'js/sk/shore.js'), { solids } = await import(M + 'js/solids.js'), { vendors } = await import(M + 'js/sk/foot.js'), { SOLIDS, prune } = await import(M + 'js/sk/marks.js'), { CAMP } = await import(M + 'js/sk/zones.js');
land.load(await unpack(new Blob([fs.readFileSync(M + 'sk/data/land.bin')])));
const D = Object.fromEntries(['buildings', 'ground', 'wats', 'props', 'net', 'temples', 'trees', 'area'].map(n => [n, rd(n)])); D.carts = []; prune(D);
const city = new City({ ...D, signs: [] }, JSON.parse(fs.readFileSync(ROOT + 'game/tex/tiles.json')).names, null), W = new Shore({ info: city.info, ...D, solids: solids({ SOLIDS, CAMP, carts: [], props: D.props }) });
const reach = await unpack(new Blob([fs.readFileSync(M + 'sk/data/reach.bin')])), ok = (x, y) => { const i = Math.floor(x - reach.x0), j = Math.floor(y - reach.y0), k = j * reach.n + i; return !!(reach.a.bits[k >> 3] >> (k & 7) & 1); };
/** รัศมีว่างรอบจุด: เดินได้ ไม่มีของขวาง พื้นไม่ลาดเกิน */
export const room = (x, y, top = 12) => { const g = W.height(x, y); for (let r = 1; r <= top; r += .5) for (let k = 0, n = Math.ceil(r * 5); k < n; k++) { const t = k / n * 6.283, a = x + Math.cos(t) * r, b = y + Math.sin(t) * r; if (!ok(a, b) || W.blocked(a, b, .3) || Math.abs(W.height(a, b) - g) > .16 * r + .1) return r - .5; } return top; };
const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
const holy = (x, y) => D.wats.find(w => inside(x, y, undelta(w.ring)))?.name;
const P = [], E = []; for (const e of D.net) if (e[0] === 'n') P.push([e[1] / 10, e[2] / 10]);
for (const e of D.net) if (e[0] === 'e') { const L = [P[e[1]]]; for (let i = 0; i < e[8].length; i += 2) L.push([e[8][i] / 10, e[8][i + 1] / 10]); L.push(P[e[2]]); for (let i = 1; i < L.length; i++) E.push([L[i - 1], L[i]]); }
/** รถเข็นขนานแนวถนนที่ใกล้ที่สุด คนขายอยู่ฝั่งตรงข้ามถนน (กติกาเดียวกับเชียงใหม่) */
const turn = (x, y) => { let b = 1e9, ang = 0, side = 1; for (const [a, c] of E) { const dx = c[0] - a[0], dy = c[1] - a[1], m = dx * dx + dy * dy; if (!m) continue; const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / m)), ex = a[0] + dx * t - x, ey = a[1] + dy * t - y, d = Math.hypot(ex, ey); if (d < b) { b = d; ang = Math.atan2(dy, dx); side = Math.sign(-dy * ex + dx * ey) || 1; } } return +(side > 0 ? ang : ang + Math.PI).toFixed(3); };
const [, , cmd, ...arg] = process.argv;
if (cmd === 'open') for (const q of arg) {
  const [x, y, R = 30] = q.split(',').map(Number), L = []; for (let a = x - R; a <= x + R; a += 2) for (let b = y - R; b <= y + R; b += 2) { if (Math.hypot(a - x, b - y) > R || !ok(a, b)) continue; const k = W.kind(a, b), r = room(a, b); L.push([r - (k === 1 ? 4 : 0) - Math.hypot(a - x, b - y) * .06, r, a, b, k]); }
  L.sort((p, s) => s[0] - p[0]); console.log(q, '→', L.slice(0, 1).concat(L.filter(p => Math.hypot(p[2] - L[0][2], p[3] - L[0][3]) > 14).slice(0, 2)).map(p => `[${p[2]}, ${p[3]}] กว้าง ${p[1]} พื้น ${p[4]} ${holy(p[2], p[3]) || ''}`).join(' | '));
} else {
  // [x, y, จำนวน, รัศมี]: ริมหาดสมิหลา หน้าสนาม ตีนเขาตังกวน แหลมทราย ตลาดรถไฟ เมืองเก่า (ถนนนางงาม นครใน นครนอก) ถนนปละท่า
  const WANT = [[210, 640, 4, 55], [40, 610, 3, 50], [560, 330, 3, 60], [470, -190, 3, 45], [590, -400, 2, 45], [-215, 250, 3, 45], [-900, 110, 3, 60], [60, -740, 4, 60], [-10, -650, 2, 50], [-300, -1330, 4, 60], [-330, -1470, 3, 60], [-390, -1250, 2, 60], [380, -470, 2, 50], [-150, -900, 2, 50]], out = [];
  for (const [cx, cy, count, R] of WANT) for (let c = 0; c < count; c++) {
    let best = null, bs = -1e9; for (let i = 0; i < 2600; i++) {
      const t = i * 2.39996, d = R * Math.sqrt((i + .5) / 2600), x = cx + Math.cos(t) * d, y = cy + Math.sin(t) * d, k = W.kind(x, y); if (k === 1 || k === 4 || !ok(x, y) || W.blocked(x, y, .95) || holy(x, y) || out.some(o => Math.hypot(o[0] - x, o[1] - y) < 5.2)) continue;
      let road = null; for (let m = 0; m < 24 && !road; m++) for (const r of [1.6, 2.2, 2.8, 3.6]) { const a = m / 24 * 6.283; if (W.kind(x + Math.cos(a) * r, y + Math.sin(a) * r) === 1) { road = [a, r]; break; } } if (!road) continue;
      const a = road[0] + Math.PI, fx = x + Math.cos(a) * 1.9, fy = y + Math.sin(a) * 1.9; if (!ok(fx, fy) || W.blocked(fx, fy, .4) || W.kind(fx, fy) === 1) continue;      // ลูกค้ายืนฝั่งทางเท้าได้
      const s = (k === 3 || k === 2 ? 3 : 0) - d * .05 - Math.abs(road[1] - 2.2); if (s > bs) { bs = s; best = [+x.toFixed(1), +y.toFixed(1), turn(x, y)]; }
    } if (best) out.push(best);
  }
  out.push(...vendors);                                   // แผงขายของที่จัดไว้เอง (ลานหน้าสถานีลิฟต์ เชิงบันไดนาค)
  fs.writeFileSync(M + 'sk/data/carts.json', '[\n' + out.map(o => JSON.stringify(o)).join(',\n') + '\n]\n'); console.log('รถเข็น', out.length, 'คัน');
  // ถนนหรือทางเดินช่วงที่เดินทะลุไม่ได้ (รั้วหรือตึกขวาง นอกเขต): เกมไม่ใช้นำทาง
  const q = .8, X0 = -1290, Y0 = -2184, nx = 3050, ny = 4170, X = i => X0 + (i + .5) * q, Y = j => Y0 + (j + .5) * q, DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]], memo = new Int8Array(nx * ny), ends = new Int32Array(nx * ny).fill(-1), shut = [];
  const free = k => { if (!memo[k]) { const i = k % nx, x = X(i), y = Y((k - i) / nx); memo[k] = ok(x, y) && W.inPlay(x, y) && !W.blocked(x, y, .24) ? 1 : 2; } return memo[k] === 1; };
  D.net.filter(e => e[0] === 'e').forEach((e, id) => {
    const L = [P[e[1]]]; for (let i = 0; i < e[8].length; i += 2) L.push([e[8][i] / 10, e[8][i + 1] / 10]); L.push(P[e[2]]);
    const pts = []; for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]), m = Math.max(1, Math.ceil(d / 2.5)); for (let k = i > 1 ? 1 : 0; k <= m; k++) pts.push([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k / m, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k / m]); }
    const near = (x, y, r) => pts.some(p => Math.hypot(p[0] - x, p[1] - y) < r), start = [], a = pts[0], b = pts.at(-1);
    for (let j = Math.floor((a[1] - 5 - Y0) / q); j <= (a[1] + 5 - Y0) / q; j++) for (let i = Math.floor((a[0] - 5 - X0) / q); i <= (a[0] + 5 - X0) / q; i++) { const k = j * nx + i; if (i >= 0 && j >= 0 && i < nx && j < ny && Math.hypot(X(i) - a[0], Y(j) - a[1]) < 5 && free(k)) { ends[k] = id; start.push(k); } }
    let good = false; while (start.length) { const k = start.pop(), i = k % nx, j = (k - i) / nx; if (Math.hypot(X(i) - b[0], Y(j) - b[1]) < 5) { good = true; break; } for (const [u, v] of DIR) { const I = i + u, J = j + v, m = J * nx + I; if (I < 0 || J < 0 || I >= nx || J >= ny || ends[m] === id || !near(X(I), Y(J), 7) || !free(m) || W.crosses(X(i), Y(j), X(I), Y(J))) continue; ends[m] = id; start.push(m); } }
    if (!good) shut.push(id);
  });
  const TH = { Yala: 'ถนนยะลา', Kampengphet: 'ถนนกำแพงเพชร', 'Si Suda': 'ถนนศรีสุดา' }, thai = n => { let m; if (n === 'Nang Ngam Soi') return 'ซอยนางงาม'; if (m = /^Nang N[gn]am Soi (\d+)$/.exec(n)) return `ซอยนางงาม ${m[1]}`; if (m = /^Thanon Thaleluang (\d+)$/.exec(n)) return `ถนนทะเลหลวง ซอย ${m[1]}`; if (m = /^Sadao Soi (\d+)$/.exec(n)) return `ซอยสะเดา ${m[1]}`; if (m = /^Saket Road Soi (\d+)$/.exec(n)) return `ซอยสระเกษ ${m[1]}`; if (m = /^Thanon (.+)$/.exec(n)) return TH[m[1]] || n; return n.replace(/^(ถนน|ซอย) /, '$1').replace(/^ทะเลหลวง ซอย/, 'ถนนทะเลหลวง ซอย'); };
  const net = D.net.filter(r => r[0] !== 'x').map(r => r[0] === 's' ? ['s', thai(r[1])] : r); net.push(['x', shut]); fs.writeFileSync(M + 'sk/data/net.json', '[\n' + net.map(r => JSON.stringify(r)).join(',\n') + '\n]\n'); console.log('ช่วงที่เดินทะลุไม่ได้', shut.length, 'จาก', net.filter(r => r[0] === 'e').length);
}
