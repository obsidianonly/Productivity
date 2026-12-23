// สร้างเมืองจากข้อมูลแผนที่: พื้น ถนน ทางเท้า คูน้ำ อาคาร และหลังคา รวมเป็นช่องละ 128 ม. x 128 ม.
import * as T from '../lib/three.min.js';
import { Buf, undelta, rnd, hex, cross } from './buf.js';
import { material, U } from './light.js';

export const TILE = 128, X0 = -896, Y0 = -896;
const [SHOP, HOUSE, WOOD, HOTEL, APART, SCHOOL, SHED, OPEN, FAR, KUTI, HALL] = Array(11).keys();

// ---------------------------------------------------------------- วัสดุหลักของเมือง
const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix;
in vec3 position; in vec4 aN; in vec2 aUV; in vec4 aL; in vec4 aC;
out vec3 vP; out vec3 vN; out vec2 vT; flat out vec4 vL; flat out vec4 vC;
void main() {
  vP = position; vN = aN.xyz; vT = aUV; vL = aL; vC = vec4(pow(aC.rgb, vec3(2.2)), aC.a);
  gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
  gl_Position.z -= aN.w * 127. * 1.2e-6 * gl_Position.w;     // ผิวที่ซ้อนกันบาง ๆ (เส้นจราจร ถนน ลาน) เรียงลำดับไม่ให้กะพริบ
}`;
const FRAG = /* glsl */`
uniform sampler2DArray uTex;
in vec3 vP; in vec3 vN; in vec2 vT; flat in vec4 vL; flat in vec4 vC;
out vec4 o;
void main() {
  vec2 cell = floor(vT), f = vT - cell, gx = dFdx(vT), gy = dFdy(vT);
  float seed = vC.a * 255.;
  bool low = vT.y < 1.;
  vec2 pick = low ? vL.xy : vL.zw;
  float layer = pick.x;
  vec3 n = normalize(vN), v = normalize(uCam - vP);
  float macro = texture(uNoise, vP.xz * .011 + vP.y * .013).r, big = texture(uNoise, vP.xz * .0031).g;
  vec4 t;
  if (layer == YARD) {                                      // ที่ว่างในรั้ว: หญ้า/ดิน/ลานปูน ตามความเขียวจากดาวเทียม
    float g = texture(uAO, cityUV(vP)).g + (macro - .5) * .55;
    vec4 a = textureGrad(uTex, vec3(f, F_DIRT), gx, gy), b = textureGrad(uTex, vec3(f, F_GRASS), gx, gy), c = textureGrad(uTex, vec3(f, F_CONC), gx, gy);
    float far = step(894., max(abs(vP.x), abs(vP.z)));
    t = mix(mix(c * .80, a, smoothstep(.04, .24, g + (big - .5) * .4)), b, smoothstep(.30, .55, max(g, far * .7)));
    t.a = .5;
  } else {
    if (pick.y > 1.) layer += floor(hash(vec2(cell.x * 1.7 + seed * 3.1, (low ? 7. : cell.y * 2.3) + seed)) * pick.y * .9999);
    t = textureGrad(uTex, vec3(f, layer), gx, gy);
  }
  bool gold = layer == 251.;                                // ปิดทอง: สะท้อนฟ้าเป็นสีทอง
  if (gold) t = vec4(vec3(.62), 1.);
  vec3 albedo = t.rgb * mix(vec3(1.), vC.rgb * 1.25, smoothstep(.55, .95, t.a));
  albedo *= mix(1., .80 + .40 * macro, .75);
  float up = step(.7, n.y);
  float ao = up > .5 ? 1. : mix(.62, 1., smoothstep(-.1, 1.5, vP.y));          // โคนผนังมืดกว่าเล็กน้อย
  float sun = sunlight(vP, n);
  vec3 c = lit(albedo, n, vP, ao, sun);
  float glass = 1. - smoothstep(.05, .42, t.a);
  if (glass > 0.) {
    vec3 r = reflect(-v, n);
    float fr = .10 + .75 * pow(1. - max(dot(n, v), 0.), 4.);
    vec3 env = mix(uGndC * .55, skyColor(vec3(r.x, abs(r.y), r.z)), smoothstep(.02, .30, r.y + (macro - .5) * .12)) * mix(.45, 1., skyOpen(vP));
    c = mix(c, env, fr * glass) + uSunC * 2.2 * sun * glass * pow(max(dot(r, uSun), 0.), 180.);
  }
  if (gold) {
    vec3 r = reflect(-v, normalize(n + (vec3(macro, big, texture(uNoise, vP.xy * .35).b) - .5) * .35));
    c = c * .55 + vC.rgb * (skyColor(vec3(r.x, abs(r.y), r.z)) * smoothstep(-.35, .35, r.y) * .85 * skyOpen(vP) + uSunC * sun * (.55 * pow(max(dot(r, uSun), 0.), 12.) + 1.4 * pow(max(dot(r, uSun), 0.), 90.)));
  }
  o = vec4(tone(haze(c, vP)), 1.);
}`;

const WVERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix;
in vec3 position; out vec3 vP;
void main() { vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const WFRAG = /* glsl */`
in vec3 vP; out vec4 o;
void main() {
  vec2 q = vP.xz;
  vec3 a = texture(uNoise, q * .031 + uTime * vec2(.011, .006)).rgb + texture(uNoise, q.yx * .073 - uTime * vec2(.013, .009)).rgb - 1.;
  vec3 v = uCam - vP; float d = length(v); v /= d;
  float k = .10 / (1. + d * .012);
  vec3 n = normalize(vec3((a.r) * k * 2.2, 1., (a.g) * k * 2.2));
  vec3 r = reflect(-v, n);
  float open_ = skyOpen(vP), fr = .03 + .97 * pow(1. - max(dot(n, v), 0.), 5.), sun = sunlight(vP, vec3(0., 1., 0.));
  vec3 deep = mix(vec3(.040, .066, .046), vec3(.075, .098, .058), texture(uNoise, q * .006).b);
  vec3 c = deep * (uSunC * .62 * sun + uSkyC * open_ * 1.1);
  float hide = smoothstep(.0, .34, r.y);                     // สะท้อนต่ำ ๆ เห็นตลิ่ง/ต้นไม้ แทนท้องฟ้า
  vec3 env = mix(vec3(.10, .15, .075) * (.5 + open_), skyColor(vec3(r.x, abs(r.y), r.z)), hide);
  c = mix(c, env, fr);
  c += uSunC * sun * 5. * pow(max(dot(r, uSun), 0.), 420.);
  o = vec4(tone(haze(c, vP)), 1.);
}`;

// ---------------------------------------------------------------- สีผนัง/หลังคา (ค่าสีแบบ sRGB)
const PAINTS = [0xf1ece0, 0xf1ece0, 0xece3cf, 0xe7d9b8, 0xe9e7e1, 0xdcd6c8, 0xd9c9a4, 0xe8d9c5, 0xcfd6d2, 0xe6cdb4, 0xe2c25f, 0xc9d8c4, 0xd9b6a0, 0xb9c4cc, 0xefe6d8, 0xd8d3ca, 0xc98f63, 0x9fb7a8];
const WATPAINT = [0xf2eee4, 0xf2eee4, 0xeadfc6, 0xe6d3a6];
const HOTELS = [0xf0ebe0, 0xe8dcc4, 0xd8cbb2, 0xefeae2, 0xc9a884, 0xe9e2d2];
// สีหลังคาเรียงตาม buildings.py: ดินเผาใหม่ ดินเผาเก่า น้ำตาล ปูนเก่า เทาอ่อน ขาว เทาเข้ม เขียว น้ำเงิน
const ROOFC = [0xb0694c, 0x95604a, 0x785948, 0x8f8a80, 0xb0aca2, 0xcfccc4, 0x62605d, 0x587360, 0x567191];
const WHITE = [204, 204, 204, 0];

export function layerTable(names) {
  const id = Object.fromEntries(names.map((n, i) => [n, i]));
  return (n, k = 1, n2 = null, k2 = 1) => [id[n], k, n2 === null ? id[n] : id[n2], n2 === null ? k : k2];
}

/** เลือกหน้าตาผนังของอาคารหนึ่งหลัง: [แผ่นลายด้านถนน, ด้านข้างมีหน้าต่าง, ผนังทึบ, สี] */
function dress(L, st, seed, fl, wood) {
  const r = rnd(seed, 1), q = rnd(seed, 2), pick = a => a[Math.floor(r * a.length)];
  const P = (g, gn, u, un) => L(g, gn, u, un);
  let front, side, blank = P('w_plain_a', 2, 'w_plain_a', 2), paint = PAINTS[Math.floor(q * PAINTS.length)];
  switch (st) {
    case SHOP: { const u = pick([['u_slide_a', 2], ['u_slide_c', 1], ['u_balc_a', 1], ['u_balc_b', 1], ['u_vent', 1], ['u_slide_a', 2], ['u_house_b', 1], ['u_balc_a', 2]]);
      front = P('g_shut_a', 6, ...u); side = P('w_plain_a', 2, ...(r < .5 ? ['w_plain_a', 2] : ['u_slide_a', 1])); if (q < .12) blank = P('w_block', 1); break; }
    case HOUSE: { const u = pick([['u_house_a', 1], ['u_house_b', 1], ['u_slide_a', 2], ['u_house_a', 1], ['u_wood_c', 1]]);
      front = P('g_house_door', 3, ...u); side = P('g_house_win', 1, ...u); break; }
    case WOOD: { const u = pick([['u_wood_a', 1], ['u_wood_b', 1], ['u_wood_c', 1], ['u_wood_a', 3]]);
      front = fl > 1 ? P(q < .5 ? 'g_wood_a' : 'g_house_door', q < .5 ? 2 : 2, ...u) : P('g_wood_a', 2); side = P(fl > 1 ? 'g_house_win' : 'u_wood_c', 1, ...u); blank = P('w_wood', 1); break; }
    case HOTEL: { const u = pick([['u_hotel_a', 1], ['u_hotel_b', 1], ['u_balc_a', 1], ['u_hotel_b', 1]]);
      front = P('g_hotel', 1, ...u); side = P('w_plain_b', 1, ...u); paint = HOTELS[Math.floor(q * HOTELS.length)]; break; }
    case APART: { const u = pick([['u_apart', 1], ['u_balc_b', 1], ['u_glass', 1], ['u_apart', 1], ['u_balc_a', 1]]);
      front = P(r < .5 ? 'g_glass_a' : 'g_mart', 1, ...u); side = P('w_plain_a', 2, ...u); break; }
    case SCHOOL: front = P('g_school', 1, 'u_school', 1); side = P('g_school', 1, 'u_school', 1); paint = [0xf0e6c8, 0xf1ece0, 0xe8d8b0][Math.floor(q * 3)]; break;
    case SHED: front = side = P(r < .5 ? 'g_garage' : 'g_shut_b', 1); blank = P(r < .4 ? 'w_block' : r < .7 ? 'w_wood' : 'w_plain_b', 1); break;
    case KUTI: front = side = P('g_wat', 1, r < .35 ? 'u_wood_a' : 'u_house_a', 1); paint = WATPAINT[Math.floor(q * 4)]; break;
    case HALL: front = P('g_shut_b', 1, 'u_vent', 1); side = P('w_plain_a', 2, 'u_vent', 1); break;
    default: { const u = pick([['u_slide_a', 2], ['u_balc_a', 2], ['u_vent', 1], ['u_house_b', 1], ['u_apart', 1]]);
      front = side = P('g_shut_a', 6, ...u); if (fl > 6) front = side = P('g_glass_a', 1, r < .4 ? 'u_glass' : 'u_apart', 1); }
  }
  return { front, side, blank, paint: hex(paint, seed & 255) };
}

const SIGNBAY = { cafe: ['g_cafe_a', 2], food: ['g_open_b', 1], spa: ['g_spa', 1], mart: ['g_mart', 1], shop: ['g_glass_b', 1], stay: ['g_hotel', 1] };

export class City {
  constructor(data, names, tex) {
    this.L = layerTable(names); this.names = names; this.data = data;
    const at = n => names.indexOf(n) + '.';
    this.mat = material({ vert: VERT, frag: FRAG, own: { uTex: { value: tex } }, defs: { YARD: '250.', F_DIRT: at('f_dirt'), F_GRASS: at('f_grass'), F_CONC: at('f_conc') } });
    this.water = material({ vert: WVERT, frag: WFRAG });
    this.tiles = new Map();
    this.group = new T.Group();
    this.wbuf = [[], []];
    this.prepare();
  }
  key(x, y) { return Math.floor((x - X0) / TILE) + ',' + Math.floor((y - Y0) / TILE); }
  tile(i, j) { const k = i + ',' + j; let t = this.tiles.get(k); if (!t) this.tiles.set(k, t = { i, j, k, b: [], buf: new Buf(6000), g: null, wats: [] }); return t; }

  /** จัดอาคารเข้าช่อง และจับคู่ป้ายร้านกับผนัง */
  prepare() {
    const { buildings, ground, signs, wats } = this.data;
    for (let i = -3; i < 17; i++) for (let j = -3; j < 17; j++) this.tile(i, j);
    for (const g of ground) this.tile(g.i, g.j).g = g;
    this.named = new Map();
    signs.forEach((s, k) => { const id = s[1] * 64 + s[2]; if (!this.named.has(id)) this.named.set(id, []); this.named.get(id).push([s[3], s[4], k]); });
    this.info = new Array(buildings.length).fill(null);
    buildings.forEach((r, k) => {
      if (!r) return;
      const rings = r[7].map(d => undelta(d)), q = rings[0];
      let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; }
      x /= q.length / 2; y /= q.length / 2;
      const seed = Math.floor(rnd(k, r[6]) * 1e6);
      const b = { k, st: r[0], roof: r[1], rc: r[2], fl: r[3], wall: r[4] / 100, tan: r[5] / 100, seed, rings, edge: r[8] || null, rects: r[9] || [], x, y };
      b.skin = dress(this.L, b.st, seed, b.fl);
      this.info[k] = b;
      this.tile(Math.floor((x - X0) / TILE), Math.floor((y - Y0) / TILE)).b.push(b);
    });
    wats.forEach((w, k) => { w.pts = undelta(w.ring); let x = 0, y = 0; for (let i = 0; i < w.pts.length; i += 2) { x += w.pts[i]; y += w.pts[i + 1]; } w.x = x / w.pts.length * 2; w.y = y / w.pts.length * 2; this.tile(...this.key(w.x, w.y).split(',').map(Number)).wats.push(w); });
  }

  /** สร้างผิวของช่องหนึ่ง แล้วคืนจำนวนสามเหลี่ยม */
  build(t) {
    const B = t.buf, L = this.L;
    this.ground(t, B, L);
    for (const b of t.b) this.building(B, b);
    if (!B.m) return 0;
    const m = t.mesh = new T.Mesh(B.geometry(), this.mat);
    m.matrixAutoUpdate = false; t.buf = null;
    this.group.add(m);
    return B.m / 3;
  }

  poly(B, rings, y, l, c, bias, k = 2) {
    const pts = rings.map(r => { const a = []; for (let i = 0; i < r.length; i += 2) a.push(new T.Vector2(r[i], r[i + 1])); return a; });
    const tri = T.ShapeUtils.triangulateShape(pts[0], pts.slice(1)), all = pts.flat(), n = B.n;
    B.need(all.length, tri.length * 3);
    for (const p of all) B.v(p.x, y, -p.y, 0, 1, 0, p.x / k, p.y / k, l, c, bias);
    for (const [a, b, c2] of tri) B.tri(n + a, n + b, n + c2);
  }

  ground(t, B, L) {
    const ox = X0 + t.i * TILE, oy = Y0 + t.j * TILE, g = t.g || {};
    const each = (k, fn) => (g[k] || []).forEach((p, n) => fn(p.map(d => undelta(d, .01, ox, oy)), n));
    const yard = [250, 1, 250, 1];
    if (g.land) each('land', r => this.poly(B, r, -.06, yard, WHITE, -8));
    else this.poly(B, [[ox, oy, ox + TILE, oy, ox + TILE, oy + TILE, ox, oy + TILE]], -.06, yard, WHITE, -8);
    for (const w of t.wats) this.poly(B, [w.pts], -.035, L(rnd(w.pts.length, 3) < .5 ? 'f_sand' : 'f_stone'), hex(0xd9cdb6), -4);
    each('major', r => this.poly(B, r, 0, L('f_asph'), hex(0xb7b5b2), 2, 4));
    each('asph', r => this.poly(B, r, 0, L('f_asph'), hex(0xd2cdc6), 2, 4));
    each('conc', r => this.poly(B, r, 0, L('f_conc'), WHITE, 2, 4));
    each('pave', r => this.poly(B, r, 0, L('f_brick'), WHITE, 2));
    each('dirt', r => this.poly(B, r, 0, L('f_dirt'), WHITE, 2, 4));
    each('plaza', r => this.poly(B, r, .02, L(t.i >= 13 ? 'f_stone' : 'f_brick'), hex(0xd8cfc0), 4));
    each('foot', r => this.poly(B, r, .02, L('f_paver'), hex(0xd6cab4), 4));
    const edge = v => { const a = (v % TILE + TILE) % TILE; return Math.min(a, TILE - a) < .015; };
    each('walk', (rings, n) => {
      this.poly(B, rings, .14, L('f_paver'), hex(0xd2cdc4), 0);
      const s = rnd(t.i * 31 + t.j, n), l = L(s < .30 ? 'k_red' : s < .55 ? 'k_yel' : 'f_conc');
      for (const r of rings) {
        let u = 0;
        for (let a = 0, m = r.length; a < m; a += 2) {
          const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], d = Math.hypot(p - x, q - y);
          if (!((edge(x - X0) && Math.abs(p - x) < .02) || (edge(y - Y0) && Math.abs(q - y) < .02)))
            B.quad([x, -.02, -y], [p, -.02, -q], [p, .14, -q], [x, .14, -y], [u / 2, 0, (u + d) / 2, .5], l, WHITE);
          u += d;
        }
      }
    });
    each('water', rings => {
      this.wbuf[0].push(rings);
      const bk = L('t_brick'), cp = L('f_conc');
      for (const r of rings) {
        let u = 0;
        for (let a = 0, m = r.length; a < m; a += 2) {
          const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], d = Math.hypot(p - x, q - y);
          if (d > .01 && !((edge(x - X0) && Math.abs(p - x) < .02) || (edge(y - Y0) && Math.abs(q - y) < .02))) {
            const nx = (q - y) / d * .32, ny = -(p - x) / d * .32;          // ออกจากน้ำ
            B.quad([p, -1.9, -q], [x, -1.9, -y], [x, .16, -y], [p, .16, -q], [u / 4, 0, (u + d) / 4, .62], bk, WHITE);
            B.quad([p, .16, -q], [x, .16, -y], [x + nx, .16, -y - ny], [p + nx, .16, -q - ny], [u / 2, 0, (u + d) / 2, .16], cp, WHITE);
            B.quad([x + nx, -.08, -y - ny], [p + nx, -.08, -q - ny], [p + nx, .16, -q - ny], [x + nx, .16, -y - ny], [u / 2, 0, (u + d) / 2, .12], cp, WHITE);
          }
          u += d;
        }
      }
    });
  }

  building(B, b) {
    const L = this.L, S = b.skin, near = b.st !== FAR, flat = b.roof === 0, H = b.wall, fh = H / b.fl;
    const paint = S.paint, blank = S.blank;
    let e = -1;
    if (b.st !== OPEN) for (const r of b.rings) {
      for (let a = 0, m = r.length; a < m; a += 2) {
        e++;
        const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], d = Math.hypot(p - x, q - y);
        if (d < .02) continue;
        const code = b.edge ? b.edge[e] & 3 : 2, hid = b.edge ? (b.edge[e] >> 2) / 10 : 0;
        if (hid >= H - .05) continue;
        const nb = Math.max(1, Math.round(d / 4)), small = d < 2.1;
        const n = [(q - y) / d, 0, (p - x) / d];
        const wall = (h0, h1, l, u0 = 0, u1 = nb) => {
          const k0 = u0 / nb, k1 = u1 / nb, ax = x + (p - x) * k0, ay = y + (q - y) * k0, bx = x + (p - x) * k1, by = y + (q - y) * k1;
          B.quad([ax, h0, -ay], [bx, h0, -by], [bx, h1, -by], [ax, h1, -ay], [u0, Math.max(0, h0) / fh, u1, Math.min(h1 / fh, b.fl - .0005)], l, paint, 0, n);
        };
        let l = small || code === 0 || hid > .5 ? blank : code === 2 ? S.front : S.side;
        const g = !small && code === 2 && this.named.get(b.k * 64 + e);
        if (g && b.st !== FAR) {                           // ช่องที่มีร้านจริง: ใช้หน้าร้านตามประเภท
          const top = Math.min(H, fh);
          for (let c = 0; c < nb; c++) {
            const s = g.find(v => v[0] === c);
            wall(hid || -.12, top, s ? (b.st === WOOD && s[1] !== 'cafe' && s[1] !== 'spa' ? L('g_wood_b') : L(...(SIGNBAY[s[1]] || SIGNBAY.shop))) : l, c, c + 1);
          }
          if (b.fl > 1) wall(top, H, l);
        } else if (small) {                                // ผนังแคบ: ไม่ใส่หน้าต่าง
          B.quad([x, hid || -.12, -y], [p, hid || -.12, -q], [p, H, -q], [x, H, -y], [0, 0, d / 4, H / 3.3], blank, paint, 0, n);
        } else wall(hid || -.12, H, l);
        if (flat && near) B.quad([p, H - .5, -q], [x, H - .5, -y], [x, H, -y], [p, H, -q], [0, 0, d / 4, .15], blank, paint, 0, [-n[0], 0, -n[2]]);
      }
    }
    if (flat) this.poly(B, b.rings, near ? H - .5 : H, L('r_deck'), hex(ROOFC[b.rc], 0).map((v, i) => i < 3 ? Math.min(255, v * .55 + 95) : v), 0);
    else for (const q of b.rects) this.pitched(B, b, q[0] / 100, q[1] / 100, q[2] / 100, q[3] / 100, q[4] / 1000);
  }

  /** หลังคาจั่ว/ปั้นหยา พร้อมชายคา ฝ้าใต้ชายคา และหน้าจั่ว */
  pitched(B, b, cx, cy, Ln, W, ang) {
    const L = this.L, near = b.st !== FAR, wood = b.st === WOOD || b.st === KUTI, hip = b.roof === 2 && Ln > 1.02 * W * .7;
    const ca = Math.cos(ang), sa = Math.sin(ang), P = (u, v, y) => [cx + ca * u - sa * v, y, -(cy + sa * u + ca * v)];
    const tan = b.tan, over = near ? Math.min(.95, .35 + W * .045) : .25, hw = W / 2 + over, hl = Ln / 2 + over * (hip ? 1 : .8), H = b.wall + .04;
    const ye = H - tan * over, yr = H + tan * W / 2, k = Math.hypot(1, tan), ridge = hip ? Math.max(0, hl - hw) : hl;
    const tile = b.rc < 3 || b.rc === 7;
    const lay = L(tile ? (wood || b.rc === 1 && b.seed % 3 ? 'r_lanna' : b.rc === 2 ? 'r_lanna' : 'r_tile') : b.rc === 3 || b.rc === 4 && b.seed % 2 ? 'r_wave' : 'r_metal');
    const col = hex(ROOFC[b.rc], b.seed & 255), sof = L(wood ? 'w_wood' : 'w_plain_b'), sc = hex(wood ? 0xb89a80 : 0xb5aea2);
    const face = (a, bb, c, d, uv, up, l = lay, cc = col) => { const n = cross(a, bb, d); if (n[1] * up >= 0) B.quad(a, bb, c, d, uv, l, cc, 0, n); else B.quad(bb, a, d, c, [uv[2], uv[1], uv[0], uv[3]], l, cc, 0, [-n[0], -n[1], -n[2]]); };
    const th = near ? .14 : 0;
    for (const s of [1, -1]) {
      const a = P(-hl, s * hw, ye), c = P(hl, s * hw, ye), d = P(ridge, 0, yr), e = P(-ridge, 0, yr), len = hw * k / 2;
      face(a, c, d, e, [-hl / 2, 0, hl / 2, len], 1);
      if (hip) this.fixUV(B, 4, [[-hl / 2, 0], [hl / 2, 0], [ridge / 2, len], [-ridge / 2, len]], a, c, d, e);
      if (hip) { const q = P(s * hl, -hw, ye), r = P(s * hl, hw, ye), z = P(s * ridge, 0, yr); face(q, r, z, z, [-hw / 2, 0, hw / 2, len], 1); this.fixUV(B, 4, [[-hw / 2, 0], [hw / 2, 0], [0, len], [0, len]], q, r, z, z); }
      if (near) {
        const dn = q => [q[0], q[1] - th, q[2]];
        face(dn(a), dn(c), dn(d), dn(e), [0, 0, hl / 2, hw / 4], -1, sof, sc);
        const side = (m, n2, o) => { const nn = cross(m, n2, dn(m)); const f = nn[0] * o[0] + nn[2] * o[2] < 0; const [A, D] = f ? [m, n2] : [n2, m]; B.quad(dn(A), dn(D), D, A, [0, 0, hl / 2, .05], sof, sc); };
        const o = P(0, s, 0), oo = [o[0] - cx, 0, o[2] + cy];
        this.strip(B, a, c, th, oo, sof, sc);
        if (!hip) for (const g of [1, -1]) { const ou = P(g, 0, 0), og = [ou[0] - cx, 0, ou[2] + cy]; this.strip(B, P(g * hl, s * hw, ye), P(g * hl, 0, yr), th * 1.7, og, sof, wood ? hex(0x8a6a52) : sc); }
        else { const ou = P(s, 0, 0); this.strip(B, P(s * hl, -hw, ye), P(s * hl, hw, ye), th, [ou[0] - cx, 0, ou[2] + cy], sof, sc); }
      }
    }
    if (!hip && b.st !== OPEN) for (const g of [1, -1]) {                       // หน้าจั่ว
      const u = g * (Ln / 2 - .02), a = P(u, -W / 2, H - .1), c = P(u, W / 2, H - .1), z = P(u, 0, yr), o = P(g, 0, 0), n = [o[0] - cx, 0, o[2] + cy];
      const l = wood ? L('w_wood') : b.skin.blank, A = g > 0 ? a : c, C = g > 0 ? c : a;
      B.need(3, 3); const i = B.n, h = (yr - H) / 3.3;
      B.v(A[0], A[1], A[2], n[0], 0, n[2], 0, 0, l, b.skin.paint); B.v(C[0], C[1], C[2], n[0], 0, n[2], W / 4, 0, l, b.skin.paint); B.v(z[0], z[1], z[2], n[0], 0, n[2], W / 8, h, l, b.skin.paint);
      B.tri(i, i + 1, i + 2);
      if (b.st === WOOD && near) this.kalae(B, P, g * hl, yr, g, L, tan);
    }
    if (b.st === OPEN) for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const q = P(u * (Ln / 2 - .2), v * (W / 2 - .2), 0); B.box(q[0], -.1, q[2], .13, H + .1, .13, ca, -sa, L('plain'), hex(0x9b9c98), 2, 15); }
  }
  /** แก้พิกัดลายของมุมที่ 3-4 ให้เป็นรูปสี่เหลี่ยมคางหมู (หลังคาปั้นหยา) */
  fixUV(B, n, uv, ...pts) {
    for (let i = B.n - n; i < B.n; i++) for (let k = 0; k < 4; k++) {
      const q = pts[k];
      if (Math.abs(B.p[i * 3] - q[0]) + Math.abs(B.p[i * 3 + 1] - q[1]) + Math.abs(B.p[i * 3 + 2] - q[2]) < 1e-3) { B.t[i * 2] = uv[k][0]; B.t[i * 2 + 1] = uv[k][1]; break; }
    }
  }
  strip(B, a, c, h, out, l, col) {                                             // แผ่นปิดชายคาแนวตั้ง
    const dn = q => [q[0], q[1] - h, q[2]], n = cross(dn(a), dn(c), a), k = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) / 4;
    if (n[0] * out[0] + n[2] * out[2] >= 0) B.quad(dn(a), dn(c), c, a, [0, 0, k, .05], l, col, 0, n);
    else B.quad(dn(c), dn(a), a, c, [0, 0, k, .05], l, col, 0, [-n[0], -n[1], -n[2]]);
  }
  /** กาแล: ไม้ไขว้ยอดจั่วแบบเรือนล้านนา */
  kalae(B, P, u, y, g, L, tan) {
    const l = L('w_wood'), c = hex(0x9a7a60);
    for (const s of [1, -1]) {
      const q = (v, h) => P(u + g * .03, v, y + h), a = q(-s * .10, -.12), b = q(s * .55, .82), w = .075;
      const A = [a[0], a[1] - w, a[2]], D = [a[0], a[1] + w, a[2]], F = [b[0], b[1] - w * .4, b[2]], E = [b[0], b[1] + w * .4, b[2]];
      B.quad(A, F, E, D, [0, 0, .3, .04], l, c); B.quad(F, A, D, E, [0, 0, .3, .04], l, c);
    }
  }

  /** ผิวน้ำทั้งหมดรวมเป็นชิ้นเดียว */
  waterMesh() {
    const B = new Buf(2000);
    for (const r of this.wbuf[0]) this.poly(B, r, -.95, [0, 1, 0, 1], WHITE, 0);
    const m = new T.Mesh(B.geometry(), this.water);
    m.matrixAutoUpdate = false; this.group.add(m);
    return m;
  }
}
