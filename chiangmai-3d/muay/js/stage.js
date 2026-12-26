// เวทีของเกม: เมืองเดิมทั้งเมือง + ตัวละครใหม่ + การต่อสู้ วาดรวมทุกเฟรม (ไม่ยุ่งกับข้อความบนจอ)
import * as T from '../../game/lib/three.min.js';
import { U } from '../../game/js/light.js';
import { tileArray, mapTexture, noiseTexture } from '../../game/js/load.js';
import { Wiang } from './wiang.js';
import { Street } from './signs.js';
import { STYLE, SOLIDS, DECKS, CLEAR, prune } from './marks.js';
import { Temples } from '../../game/js/temples.js';
import { Trees } from '../../game/js/trees.js';
import { NearShadow } from '../../game/js/shadow.js';
import { Stream } from '../../game/js/stream.js';
import { People } from '../../game/js/people.js';
import { Vehicles } from '../../game/js/vehicles.js';
import { World } from '../../game/js/world.js';
import { Roads } from '../../game/js/roads.js';
import { Way } from './nav.js';
import { KINGS, SHRINE } from '../../game/js/life.js';
import { Birds } from '../../game/js/birds.js';
import { Contact } from '../../game/js/contact.js';
import { makeSky } from '../../game/js/sky.js';
import { makeHills } from '../../game/js/hills.js';
import { undelta } from '../../game/js/buf.js';
import { Cast, skinArray, freeReader } from './cast.js';
import { Clips } from './clips.js';
import { Folk, Town, SONG } from './folk.js';
import { Fight } from './fight.js';
import { Hero } from './hero.js';
import { Brain } from './brain.js';
import { Cam } from './camera.js';
import { FX } from './fx.js';
import { Gear } from './gear.js';
import { CAMP, ZONES, FOE_MOVES, CALM } from './zones.js';
import { SK } from './where.js';
import { land } from './land.js';
import { solids } from './solids.js';
import { openShade } from './sk/shade.js';
import { Muang, Walk } from './sk/muang.js';
import { Wat } from './sk/wat.js';
import { Shore } from './sk/shore.js';
import { HillShadow } from './sk/near.js';
import { Flow } from './sk/flow.js';
import { Trees as Pines } from './sk/trees.js';
import { makeSea, makeLand, uBase } from './sk/sea.js';
import { sculpt } from './sk/kit.js';
import { Apes } from './sk/apes.js';

const { sin, cos, hypot, min, max, PI, floor, abs } = Math, DECK = [CAMP.at[0] + CAMP.ring[0], -CAMP.at[1] + CAMP.ring[1]];
export const LEVEL = {
  high: { px: 2, tex: 512, aniso: 8, skin: 1024, body: 1536, shadow: [2048, 64], trees: [55, 65], range: { base: 1600, temple: 620, far: 300, near: 105 }, park: 210, haze: .00062, board: 900, people: 20, near: 7.5, mid: 24, folk: 40, fx: 1, life: { walk: 32, car: 18, hall: 4, reach: 110, far: 220 } },
  mid: { px: 1.5, tex: 384, aniso: 4, skin: 512, body: 1024, shadow: [1536, 48], trees: [36, 44], range: { base: 1300, temple: 420, far: 210, near: 75 }, park: 150, haze: .0008, board: 620, people: 14, near: 5, mid: 17, folk: 26, fx: .8, life: { walk: 19, car: 11, hall: 3, reach: 90, far: 190 } },
  low: { px: 1, tex: 256, aniso: 2, skin: 512, body: 0, shadow: null, trees: [18, 24], range: { base: 800, temple: 280, far: 140, near: 52 }, park: 90, haze: .0017, board: 420, people: 9, near: 3, mid: 11, folk: 15, fx: .5, life: { walk: 10, car: 6, hall: 1, reach: 66, far: 150 } },
};

// กรอบของแผนที่เงา: ซ้าย บน (แกนของฉาก) และจำนวนช่องละ 4 ม.
const BOX = SK ? { x: -1280, z: -1152, w: 608, h: 832 } : { x: -896, z: -896, w: 448, h: 448 };
/** ความสูงของเงาแดดแบบย่อ ช่องละ 4 ม. (หน่วย: 0-255 = 0-51 ม.) */
function lowMap(im) { const { w, h } = BOX, c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h); const d = x.getImageData(0, 0, w, h).data, o = new Uint8Array(w * h); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; c.width = 1; return o; }
if (SK) for (const o of [KINGS, SHRINE]) o.x = o.y = 1e5;                        // อนุสาวรีย์และศาลของเชียงใหม่ไม่อยู่ในเมืองนี้

// กล้องเกมต่อสู้อยู่ใกล้ตัว: ตัดใบไม้ทั้งกรวยระหว่างกล้องกับนักมวย (ของเดิมในเกมเดินเจาะแค่ช่องแคบ)
const CONE = `if (d < 12.) { vec3 b = uHead - uCam, q = vP - uCam; float L = max(length(b), .2), s = dot(q, b) / L; if (s < L + .6 && length(q - b / L * s) < mix(.62, 1., dz) * (.85 + .62 * max(s, 0.))) discard; }`;
// กันสาด ป้ายร้าน เสา และรถที่คั่นระหว่างกล้องกับนักมวย: เจาะช่องให้มองทะลุ (แก้เฉพาะสำเนาในเกมนี้ ไฟล์เมืองร่วมไม่เปลี่ยน)
const peek = (m, only = '') => { m.uniforms.uHead = U.uHead; m.fragmentShader = m.fragmentShader.replace(/\nvoid main\(\) \{/, `\nuniform vec3 uHead;\nvoid main() {\n  if (distance(vP, uCam) < 9. && vP.y > uHead.y - .75${only}) { vec3 b = uHead - uCam, q = vP - uCam; float L = max(length(b), .2), s = dot(q, b) / L; if (s < L - .45 && length(q - b / L * s) < mix(.42, .85, hash(gl_FragCoord.xy)) + .18 * max(s, 0.)) discard; }\n`); m.needsUpdate = true; };
export class Stage {
  constructor(D, canvas, level) {
    const q = LEVEL[level] || LEVEL.high; Object.assign(this, { D, canvas, level }); this.scale = 1; this.time = 0; this.slow = [];
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.info.autoReset = false;
    const d = n => D[`game/data/${n}.json`], t = n => D[`game/tex/${n}`], base = t('tiles.json'), fronts = ['', ...(SK ? ['-sk', '-sk2', '-sk3'] : [])], info = { ...base, names: [...base.names, ...Array(64 - base.names.length).fill('-'), ...fronts.flatMap(f => D[`muay/data/fronts${f}.json`])] }, sheet = k => [...[0, 1, 2, 3].map(i => t(`${k}${i}.webp`)), ...fronts.map(f => D[`muay/tex/fronts${f}${k === 'mask' ? '-mask' : ''}.webp`])];
    if (SK) { land.load(D['muay/data/land.bin']); sculpt.load(D['muay/data/sculpt.bin']); openShade(info.names); } this.lite = lowMap(t('shade.jpg')); this.bright = 1; U.uNoise.value = noiseTexture(); U.uShade.value = mapTexture(t('shade.jpg')); U.uAO.value = mapTexture(t('sky.jpg')); this.tex = tileArray(info, sheet('tiles'), sheet('mask'), q.tex, min(q.aniso, R.capabilities.getMaxAnisotropy()));
    this.data = Object.fromEntries(['buildings', 'ground', 'signs', 'wats', 'props', 'net', 'temples', 'trees', 'area', 'carts', 'places'].map(n => [n, d(n)])); const now = D['muay/data/shops.json']; this.data.signs = now.signs; for (const [k, st] of now.look.concat(Object.entries(STYLE))) this.data.buildings[k][0] = st; this.data.trees = this.data.trees.map(t => CLEAR.some(c => t[0] > c[0] * 10 && t[0] < c[1] * 10 && t[1] > c[2] * 10 && t[1] < c[3] * 10) ? [t[0], t[1], 7, 9, 2] : t);          // ร้านและแบบตึกชุดใหม่
    prune?.(this.data); this.city = new (SK ? Muang : Wiang)(this.data, info.names, this.tex); this.props = new (SK ? Walk : Street)(this.city, this.data); this.halls = new (SK ? Wat : Temples)(this.city, this.props, this.data.temples); peek(this.city.mat, ` && (vL.x == ${this.city.L('plain')[0]}. || vL.x == ${this.city.L('r_metal')[0]}.)`);
    this.world = new (SK ? Shore : World)({ info: this.city.info, decks: DECKS, ...this.data, solids: solids({ SOLIDS, CAMP, KINGS, SHRINE, carts: this.data.carts, props: this.data.props }) });
    this.wats = [...this.data.wats.map(w => ({ p: undelta(w.ring), th: 'ในเขตวัด', pray: ['ไหว้พระ', 'สงบใจ หายเหนื่อย'] })), ...CALM.map(w => ({ ...w, p: w.p.flat() }))].map(w => { const p = w.p; let a = 1e9, b = 1e9, c = -1e9, e = -1e9; for (let i = 0; i < p.length; i += 2) { a = min(a, p[i]); c = max(c, p[i]); b = min(b, p[i + 1]); e = max(e, p[i + 1]); } return { ...w, a, b, c, e }; });
    this.roads = new Roads(this.data.net); this.people = new People(d('people'));
    // ตัวละครใหม่
    const ims = Object.keys(D).filter(k => k.startsWith('muay/tex/cast-')).sort().map(k => D[k]); this.cast = new Cast(skinArray(ims, q.skin, min(q.aniso, 4)), { rows: 84, body: q.body }); freeReader(); for (const k in D) if (k.startsWith('muay/data/cast-')) this.cast.add(D[k], /hero/.test(k) ? 4 : /boss|kru|apeB/.test(k) ? 6 : 26); this.lib = new Clips(D['muay/data/clips.bin']); this.apeLib = D['muay/data/clips-ape.bin'] ? new Clips(D['muay/data/clips-ape.bin']) : null;
    this.foot = new Contact(180); this.folk = new Folk({ lib: this.lib, models: this.cast.models, people: this.people, max: q.folk + 14 });
    const W = this.world; this.ground = { move: (x, z, dx, dz, r) => { const a = W.move(x, -z, dx, -dz, r); if (this.life) { const b = this.life.push(a[0], a[1], r); if (b[0] !== a[0] || b[1] !== a[1]) { const c = W.move(a[0], a[1], b[0] - a[0], b[1] - a[1], r); return [c[0], -c[1]]; } } return [a[0], -a[1]]; }, height: (x, z) => W.height(x, -z) + (abs(x - DECK[0]) < CAMP.deck[0] && abs(z - DECK[1]) < CAMP.deck[0] ? CAMP.deck[1] : 0), blocked: (x, z, r) => W.blocked(x, -z, r), reach: (x, z) => this.reach(x, z) };
    this.F = new Fight({ lib: this.lib, world: this.ground }); this.brain = new Brain(this.F); this.fx = new FX(); this.fx.level = q.fx; this.gear = new Gear();
    this.trees = new (SK ? Pines : Trees)(this.data.trees, t('leaf.webp'), R); this.trees.mat.fragmentShader = this.trees.mat.fragmentShader.replace(/if \(d < 12\.\) \{[^\n]*discard; \}/, CONE); this.cars = new Vehicles(d('vehicles'), this.data.props, (x, y) => W.height(x, y)); if (SONG) for (const o of this.cars.still) if (o.kind === 'songthaew') o.rgb = SONG; peek(this.cars.mat); this.birds = new Birds(W, SK ? 0 : level === 'low' ? .4 : 1); this.life = new Town({ world: W, roads: this.roads, people: this.folk, temples: this.data.temples, carts: this.data.carts, count: q.life }); this.life.men = () => this.F.list;
    this.apes = SK && this.apeLib ? new Apes(this) : null; this.stream = new (SK ? Flow : Stream)(this.city, this.props, this.city.group); this.cam3 = new T.PerspectiveCamera(58, 1, .12, 3200); this.cam = new Cam(W, this.cam3);
    const S = (...a) => { const s = new T.Scene(); s.matrixWorldAutoUpdate = false; for (const o of a) { s.add(o); if (o.cull) s.onBeforeRender = (r, q, cam) => o.cull(cam); } return s; }, far = SK ? [] : Object.values(makeHills(d('hills')));
    this.sCity = S(this.city.group); this.sShade = S(this.people.shadow, this.cars.shadow, this.birds.shadow, this.foot.mesh); this.sLive = S(this.people.group, this.cars.moving, this.birds.group); this.sPark = S(this.cars.parked); this.sTree = S(this.trees.group); this.sFar = S(...far, makeSky()); this.sSea = SK ? [S(makeSea()), S(makeLand(D['muay/data/land.bin']))] : []; this.sProp = S(this.gear.shade); this.sGear = S(this.gear.group);
    this.near = null; this.shadowAt = 0; this.C = { x: 0, y: 0, fx: 1, fy: 0, yaw: 0 }; this.P = { x: 0, y: 0, v: 0, h: 0, az: 0, yaw: 0 }; this.quality(level, true); this.drawn = [];
  }
  /** สายตาปรับแสง: ยืนในเงาตึก ภาพสว่างขึ้น */
  eyes(rdt, now) { const h = this.F.hero, L = this.lite; let s = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = floor((h.x + i * 4.5 - BOX.x) / 4), b = floor((h.z + j * 4.5 - BOX.z) / 4); s += a < 0 || b < 0 || a >= BOX.w || b >= BOX.h ? 1 : 1 - max(0, min(1, L[b * BOX.w + a] * .2 - .5)); } const want = 1 + .62 * (1 - s / 25); this.bright += (want - this.bright) * (now ? 1 : 1 - Math.exp(-rdt * 1.3)); U.uExpo.value = .72 * this.bright; }
  /** ตัวเอก */
  enter(o) { const F = this.F; if (F.hero) F.remove(F.hero); const h = F.add({ team: 'hero', name: 'ตัวเอก', stance: 'guard', ...o }); this.H = new Hero(F, h, o.skills); this.sync(); h.a.fit?.ahead(this.D['muay/data/clips.bin'], FOE_MOVES.filter(n => this.lib.c[n]?.bodies > 1)); return h; }
  sync() { const h = this.F.hero, P = this.P; P.x = h.x; P.y = -h.z; P.v = hypot(h.vx, h.vz); P.h = h.a.g; P.az = PI - h.yaw; P.yaw = this.C.yaw; }
  async build(progress) {
    const L = [...this.city.tiles.values()], rest = () => new Promise(r => setTimeout(r)); let t = performance.now(), n = 0;
    for (const o of L) { this.city.build(o); n++; if (performance.now() - t > 40) { progress(n / L.length * .85); await rest(); t = performance.now(); } } this.city.waterMesh(); progress(.9); await rest(); this.stream.update(this.P.x, this.P.y, 1e9); progress(1); await rest();
  }
  quality(level, first = false) {
    const q = this.q = LEVEL[level]; this.level = level; U.uHaze.value = q.haze; Object.assign(this.stream.range, q.range); this.trees.fade.value.set(...q.trees); this.trees.far.value = q.board; this.cars.far = q.park; this.life.count = q.life; this.scale = 1; this.fx.level = q.fx; this.folk.max = q.folk + 14;
    if (this.near) { this.near.dispose(); this.near = null; } if (q.shadow) this.near = new (SK ? HillShadow : NearShadow)(this.R, ...q.shadow); uBase.value = q.range.base; this.trees.last = this.cars.last = [1e9, 1e9]; this.dirty = true; if (!first) { this.stream.update(this.P.x, this.P.y, 60); this.resize(); }
  }
  resize() { const c = this.canvas, w = c.clientWidth || 1, h = c.clientHeight || 1; this.w = w; this.h = h; this.R.setPixelRatio(min(devicePixelRatio || 1, this.q.px) * this.scale); this.R.setSize(w, h, false); const a = this.cam3.aspect = w / h; this.cam.lens = min(74, max(54, 2 * Math.atan(Math.tan(22 * PI / 180) / a) * 180 / PI)); }
  /** อยู่ในเขตวัดไหม (งดใช้กำลัง) */
  holy(x, z) { const y = -z; for (const w of this.wats) { if (x < w.a || x > w.c || y < w.b || y > w.e) continue; const p = w.p; let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return w; } return null; }
  /** จุดว่างใกล้ (x,z) ให้คนยืนได้ */
  /** เดินมาถึงจุดนี้ได้จริงไหม (ไม่ใช่ลานที่มีรั้วล้อม) */
  reach(x, z) { const { n, m = n, x0 = -900, y0 = -900, a: { bits } } = this.D['muay/data/reach.bin'], i = floor(x - x0), j = floor(-y0 - z); if (i < 0 || j < 0 || i >= n || j >= m) return false; const k = j * n + i; return !!(bits[k >> 3] >> (k & 7) & 1); }
  free(x, z, r = .4, far = 14, road = true) { const W = this.world, ok = (a, b) => this.reach(a, b) && W.inPlay(a, -b) && !W.blocked(a, -b, r) && W.kind(a, -b) !== 4 && (road || W.kind(a, -b) !== 1); if (ok(x, z)) return [x, z]; for (let d = .6; d < far; d += .7) for (let k = 0, n = Math.ceil(d * 5); k < n; k++) { const t = k / n * 2 * PI + d, a = x + sin(t) * d, b = z + cos(t) * d; if (ok(a, b) && !W.crosses(a, -b, a + .01, -b)) return [a, b]; } return null; }
  warp(x, z, yaw) { const h = this.F.hero, a = h.a; this.guide = null; h.settle(0); h.vx = h.vz = 0; a.warpTo(x, z, yaw); a.g = a.floor = this.ground.height(x, z); this.cam.put(yaw); this.sync(); this.life.clear(); this.stream.update(x, -z, 1e9); this.dirty = true; this.trees.last = this.cars.last = [1e9, 1e9]; this.fx.clear(); this.eyes(0, true); }
  /** ทางเดินไปยังจุดหมาย */
  autoTo(x, y) { const a = [this.P.x, this.P.y], r = this.roads.route(a, [x, y]); this.guide = r ? new Way(this, this.roads.walkway(r, a, [x, y])) : null; return !!this.guide; }

  // ---------------------------------------------------------------- หนึ่งก้าวเวลา
  tick(rdt, L) {
    const toon = this.F.hero.a.fit; if (toon?.idle && toon.todo.length && (this.odd = !this.odd)) toon.next();
    const { F, H, life, P } = this, h = F.hero, eye = this.cam3.position; life.scene = h.mode === 'fight' || H.near < 10 ? { x: h.x, y: -h.z, r: 8.5 } : null;
    for (const f of F.list) { const w = f.want, v = hypot(w.x, w.z); if (f === h || f.s !== 'free' || v < .3) continue; const d = f.dist(h), at = f.ai && (w.x * (h.x - f.x) + w.z * (h.z - f.z)) / v / (d || 1) > .8, q = life.skirt(f.x, f.z, w.x / v, w.z / v, at ? d : 3.4, f.sk ||= {}, rdt); if (q) { w.x = q[0] * v; w.z = q[1] * v; } }       // เดินอ้อมรถ
    F.update(rdt); const dt = F.dt; H.update(dt, rdt); this.brain.eye = this.cam.cine && !this.cam.cine.out ? this.cam.cine.yaw : 0; this.brain.update(dt); this.time += dt; U.uTime.value = this.time; this.sync(); this.eyes(rdt);
    const C = this.C = this.cam.update(rdt, L, H, F, this); H.view = this.cam.dir; P.yaw = C.yaw; life.update(dt, P, C); this.birds.update(dt, P, C); const m = this.stream.made; this.busy = this.stream.update(P.x, P.y, 3); if (this.stream.made !== m) this.dirty = true; if (this.seen !== this.stream.made) { this.seen = this.stream.made; if (!this.signOK) this.city.group.traverse(o => { const g = o.material; if (!this.signOK && g !== this.city.mat && g?.fragmentShader?.includes('texture(uTex, vT).rgb')) { peek(g); this.signOK = true; } }); } this.trees.update(C.x, C.y); this.cars.update(C.x, C.y);
    F.pose(eye); for (const f of F.list) f.a.lod = this.lodOf(f, eye); this.drawn = this.folk.update(this.crowd?.length ? life.list.concat(this.crowd) : life.list, dt, eye, h, this.q); this.people.draw(life.list.filter(p => !p.folk), eye, dt, this.q.people); this.cars.draw(life.carList, C.x, C.y); this.fx.update(dt); this.apes?.live(dt, eye);
    this.gear.begin(); for (const f of this.flags || []) this.gear.take('flag').matrixWorld.makeRotationY(f[3]).setPosition(f[0], f[1], f[2]); const K = this.cast, N = this.foot; K.begin(); N.reset(); const put = (a, lod) => { if (!K.push(a, lod)) return; if (lod < 2) this.steps(a); }; for (const f of F.list) if (f.vis && this.sees(f.x, f.z, f.a.g)) { put(f.a, f.a.lod); if (f.weapon) this.gear.hold(f); if (f.pads) this.gear.pads(f); if (f.rope && f.a.clip.name === 'rope' && f.a.lod < 2) this.gear.rope(f); } for (const [p, lod] of this.drawn) if (this.sees(p.x, p.z, p.y)) put(p.actor, lod); if (this.apes) for (const q of this.apes.show) if (this.sees(q.a.x, q.a.z, q.a.g)) put(q.a, q.a.lod); K.end(); N.flush(); this.gear.end(); this.extra?.(dt, rdt);
  }
  lodOf(f, e) { const d = hypot(f.x - e.x, f.z - e.z); return f === this.F.hero ? (d < 18 ? 0 : 1) : d < this.q.near * 1.5 ? 0 : d < this.q.mid * 1.3 ? 1 : 2; }
  sees(x, z, y) { const C = this.C, dx = x - C.x, dy = -z - C.y, d = dx * C.fx + dy * C.fy; return d > -2.2 && dx * dx + dy * dy < 130 * 130 && (d > hypot(dx, dy) * .30 || dx * dx + dy * dy < 9); }
  /** เงานุ่มใต้ฝ่าเท้าสองข้าง (หรือใต้ตัวเมื่อล้ม) */
  steps(a) { const p = a.body.p, g = a.floor, N = this.foot; if (a.beast) { const k = a.sc, s = sin(a.yaw) * .10 * k, c = cos(a.yaw) * .10 * k; if (p[1] - g < .9 * k) N.push(p[0] + s, g, p[2] + c, a.yaw, .17 * k, .34 * k, .26 * k, .5 * (a.alpha ?? 1)); return; } if (p[1] - g < .42 * (a.fit ? a.up : a.sc)) { N.push(p[0], g, p[2], a.yaw, .28, .62, .30, .55); return; } for (const i of [16, 20]) { const y = p[i * 3 + 1] - g; if (y < .45) N.push(p[i * 3], g, p[i * 3 + 2], a.yaw, .045, .10, .09, .62 * (1 - y / .45)); } }
  render() {
    const { R, near, C, P, cast } = this, cam = this.cam3; R.info.reset();
    if (near) { const r = near.r * .44, cx = P.x + C.fx * r, cz = -(P.y + C.fy * r); this.shadowAt -= 1; if (this.shadowAt <= 0 || this.dirty) { const b = this.trees.board; b.visible = false; if (near.update(cx, cz, [[this.sCity, near.solid], [this.sTree, this.trees.depthMaterial(near)], [this.sPark, this.cars.depthMaterial(near)], [this.sProp, near.solid]], this.dirty)) { this.shadowAt = 6; this.dirty = false; } b.visible = true; } }
    const h = this.focus || this.F.hero; if (cast.light && cast.row) cast.cast(R, h.x + C.fx * .8, h.a.g + .9, h.z - C.fy * .8, this.near ? 4.6 : 3.6);
    R.autoClear = false; R.clear(); R.render(this.sCity, cam); R.render(this.sShade, cam); R.render(cast.floor, cam); R.render(this.sLive, cam); R.render(cast.scene, cam); R.render(this.sGear, cam); R.render(this.sPark, cam); R.render(this.sTree, cam); R.render(this.sFar, cam); for (const s of this.sSea) R.render(s, cam); R.render(this.fx.scene, cam);
  }
  /** ปรับความละเอียดเองเมื่อเครื่องวาดไม่ทัน */
  adapt(ms) { const S = this.slow; S.push(ms); if (S.length < 80) return false; const m = [...S].sort((a, b) => a - b)[56]; S.length = 0; if (m > 24 && this.scale > .72) { this.scale *= .85; this.resize(); return true; } if (m > 27 && this.level !== 'low') { this.quality(this.level === 'high' ? 'mid' : 'low'); return true; } if (m > 30 && this.scale > .5) { this.scale *= .85; this.resize(); return true; } return false; }
  /** จุดในโลก -> ตำแหน่งบนจอ (0-1) และอยู่หน้ากล้องไหม */
  project(x, y, z) { const v = this.v ||= new T.Vector3(); v.set(x, y, z).applyMatrix4(this.cam3.matrixWorldInverse); const front = v.z < -.1; v.applyMatrix4(this.cam3.projectionMatrix); return [v.x * .5 + .5, .5 - v.y * .5, front]; }
  around() {
    const { P, trees, roads, life } = this; let n = 0; const ci = floor(P.x / 32), cj = floor(P.y / 32); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += (trees.cell.get((ci + i) + ',' + (cj + j)) || []).length; let road = 0; for (const e of roads.around(P.x, P.y)) if (e.main) for (const p of e.p) road = max(road, 1 - hypot(p[0] - P.x, p[1] - P.y) / 70); let temple = 99, stall = 99; for (const o of life.temples) temple = min(temple, hypot(o.t.x - P.x, o.t.y - P.y)); for (const o of life.carts) stall = min(stall, hypot(o.x - P.x, o.y - P.y)); return { green: min(1, n / 90), road, temple, stall };
  }
}
