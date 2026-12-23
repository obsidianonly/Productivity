// เครื่องเกม: ประกอบเมือง ตัวละคร กล้อง และวาดทุกเฟรม (ไม่ยุ่งกับปุ่มและข้อความบนจอ)
import * as T from '../lib/three.min.js';
import { U } from './light.js';
import { tileArray, mapTexture, noiseTexture } from './load.js';
import { City } from './city.js';
import { Props } from './props.js';
import { Temples } from './temples.js';
import { Trees } from './trees.js';
import { NearShadow } from './shadow.js';
import { Stream } from './stream.js';
import { People } from './people.js';
import { Vehicles } from './vehicles.js';
import { World } from './world.js';
import { Roads, Guide } from './roads.js';
import { Life, KINGS, SHRINE } from './life.js';
import { Birds } from './birds.js';
import { Player, WALK, RUN } from './player.js';
import { makeSky } from './sky.js';
import { makeHills } from './hills.js';

const { sin, cos, hypot, min, max, PI } = Math;
export const LEVEL = {
  high: { px: 2, tex: 512, aniso: 8, shadow: [2048, 64], trees: [55, 65], range: { base: 1600, temple: 620, far: 300, near: 105 }, park: 210, haze: .00062, board: 900, people: 20, life: { walk: 44, car: 24, hall: 4, reach: 125, far: 235 } },
  mid: { px: 1.5, tex: 384, aniso: 4, shadow: [1536, 48], trees: [36, 44], range: { base: 1300, temple: 420, far: 210, near: 75 }, park: 150, haze: .0008, board: 620, people: 14, life: { walk: 26, car: 15, hall: 3, reach: 100, far: 205 } },
  low: { px: 1, tex: 256, aniso: 2, shadow: null, trees: [18, 24], range: { base: 800, temple: 280, far: 140, near: 52 }, park: 90, haze: .0017, board: 420, people: 9, life: { walk: 13, car: 8, hall: 1, reach: 72, far: 170 } },
};
export const LOOKS = {
  player: { name: 'นักเดิน', model: 'player', look: { 2: [0x2f8f8b, 0], 3: [0xc9b48a, 0], 8: [0xd9822b, 0], 5: [0xe9dfc6, 0], 4: [0xf2efe8, 0] } },
  sin: { name: 'สาวซิ่นลายเมือง', model: 'woman', look: { 0: [0xd9a680, -1], 1: [0x231a16, 0], 2: [0xf4ead8, 0], 3: [0x7a2440, .5], 9: [0xc9962f, 0] } },
  mohom: { name: 'หนุ่มเสื้อหม้อ\u2060ห้อม', model: 'man', look: { 0: [0xc98f68, -1], 1: [0x1d1613, 0], 2: [0x27406b, 0], 3: [0x27406b, 0] } },
  guest: { name: 'นักท่องเที่ยว', model: 'guest', look: { 0: [0xeac0a0, -1], 1: [0x7a4a2a, 0], 2: [0xf0c94a, .3], 3: [0x6b8fb0, 0] } },
};
const START = [815.6, -76.4, 271];

export class Game {
  constructor(D, canvas, level, look) {
    const q = LEVEL[level] || LEVEL.high; this.D = D; this.canvas = canvas; this.level = level; this.scale = 1; this.time = 0; this.mode = 'title'; this.guide = null; this.fly = null; this.shift = [0, 0, 1, 1]; this.turn = null; this.events = {}; this.slow = [];
    const R = this.R = new T.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.info.autoReset = false;
    const d = n => D[`data/${n}.json`], info = D['tex/tiles.json'], sheet = k => [0, 1, 2, 3].map(i => D[`tex/${k}${i}.webp`]);
    U.uNoise.value = noiseTexture(); U.uShade.value = mapTexture(D['tex/shade.jpg']); U.uAO.value = mapTexture(D['tex/sky.jpg']);
    this.tex = tileArray(info, sheet('tiles'), sheet('mask'), q.tex, min(q.aniso, R.capabilities.getMaxAnisotropy()));
    this.data = Object.fromEntries(['buildings', 'ground', 'signs', 'wats', 'props', 'net', 'temples', 'trees', 'area', 'carts'].map(n => [n, d(n)]));
    this.city = new City(this.data, info.names, this.tex); this.props = new Props(this.city, this.data); this.halls = new Temples(this.city, this.props, this.data.temples);
    const box = (x, y, w, l, h) => [[x - w, y - l, x + w, y - l], [x + w, y - l, x + w, y + l], [x + w, y + l, x - w, y + l], [x - w, y + l, x - w, y - l]].map(s => [...s, .06, h]);
    this.world = new World({ info: this.city.info, ...this.data, solids: [...box(KINGS.x, KINGS.y, 3.8, 5.2, .5), ...box(KINGS.x, KINGS.y, 1.2, 2.9, 3.4), ...box(SHRINE.x, SHRINE.y, 1.7, 1.7, 3.4), ...this.data.carts.map(([x, y, a]) => [x - cos(a) * .55, y - sin(a) * .55, x + cos(a) * .55, y + sin(a) * .55, .42, 1.2])] });
    this.roads = new Roads(this.data.net); this.look = LOOKS[look] ? look : 'player';
    this.people = new People(d('people')); this.P = new Player({ world: this.world, people: this.people, look: LOOKS[this.look], at: START });
    this.trees = new Trees(this.data.trees, D['tex/leaf.webp'], R); this.cars = new Vehicles(d('vehicles'), this.data.props, (x, y) => this.world.height(x, y)); this.birds = new Birds(this.world, level === 'low' ? .4 : 1); this.life = new Life({ world: this.world, roads: this.roads, people: this.people, temples: this.data.temples, carts: this.data.carts, count: q.life });
    this.stream = new Stream(this.city, this.props, this.city.group); this.cam = new T.PerspectiveCamera(62, 1, .2, 3200);
    const S = (...a) => { const s = new T.Scene(); s.matrixWorldAutoUpdate = false; for (const o of a) s.add(o); return s; }, { hills, disc } = makeHills(d('hills'));
    this.sCity = S(this.city.group); this.sShade = S(this.people.shadow, this.cars.shadow, this.birds.shadow); this.sLive = S(this.people.group, this.cars.moving, this.birds.group); this.sPark = S(this.cars.parked); this.sTree = S(this.trees.group); this.sFar = S(hills, disc, makeSky());
    this.near = null; this.shadowAt = 0; this.quality(level, true); this.C = { x: START[0], y: START[1], fx: -1, fy: 0 };
  }
  /** สร้างรูปทรงทั้งเมืองทีละนิด ไม่ให้หน้าเว็บค้าง */
  async build(progress) {
    const L = [...this.city.tiles.values()], rest = () => new Promise(r => setTimeout(r)); let t = performance.now(), n = 0;
    for (const o of L) { this.city.build(o); n++; if (performance.now() - t > 40) { progress(n / L.length * .8); await rest(); t = performance.now(); } }
    this.city.waterMesh(); progress(.85); await rest(); this.stream.update(this.P.x, this.P.y, 1e9); progress(.95); await rest();
  }
  quality(level, first = false) {
    const q = this.q = LEVEL[level]; this.level = level; U.uHaze.value = q.haze; Object.assign(this.stream.range, q.range); this.trees.fade.value.set(...q.trees); this.trees.far.value = q.board; this.cars.far = q.park; this.life.count = q.life; this.scale = 1;
    if (this.near) { this.near.dispose(); this.near = null; } if (q.shadow) this.near = new NearShadow(this.R, ...q.shadow);
    this.trees.last = this.cars.last = [1e9, 1e9]; this.dirty = true; if (!first) { this.stream.update(this.P.x, this.P.y, 60); this.resize(); }
  }
  resize() { const w = this.canvas.clientWidth || 1, h = this.canvas.clientHeight || 1; this.w = w; this.h = h; this.R.setPixelRatio(min(devicePixelRatio || 1, this.q.px) * this.scale); this.R.setSize(w, h, false); this.cam.aspect = w / h; this.lens = min(78, max(58, 2 * Math.atan(Math.tan(24 * PI / 180) / this.cam.aspect) * 180 / PI)); }
  dress(k) { if (LOOKS[k]) { this.look = k; this.P.dress(LOOKS[k]); } }
  emit(k, ...a) { this.events[k]?.(...a); }

  // ---------------------------------------------------------------- เดินเอง และวาร์ป
  autoTo(x, y) { const a = [this.P.x, this.P.y], r = this.roads.route(a, [x, y]); this.guide = r ? new Guide(this.world, this.roads.walkway(r, a, [x, y])) : null; return !!this.guide; }
  stopAuto() { this.guide = null; }
  /** ค่อย ๆ หันไปหาจุดที่กำหนด (หยุดเองถ้าผู้เล่นหันหรือเดิน) */
  face(x, y) { this.turn = { a: Math.atan2(x - this.P.x, y - this.P.y), t: 1.6 }; }
  warp(x, y, az) { this.guide = this.turn = null; this.P.put(x, y, az * PI / 180); this.life.clear(); this.stream.update(x, y, 1e9); this.dirty = true; this.trees.last = this.cars.last = [1e9, 1e9]; }
  /** จากหน้าแรกเข้าเกม: กล้องบินลงมาหลังผู้เล่น */
  enter(quick) { this.mode = 'play'; this.fly = quick ? null : { t: 0, T: 2.4, a: { ...this.shot } }; }

  // ---------------------------------------------------------------- หนึ่งก้าวเวลา
  tick(dt, input) {
    const { P, world, life } = this; this.time += dt; U.uTime.value = this.time; let ax = { x: 0, y: 0, m: 0, run: false }, L = { dx: 0, dy: 0, zoom: 0 }, want = { x: 0, y: 0, v: 0 };
    if (input) { input.idle += dt; L = input.take(); if (this.mode === 'play') ax = input.axis(); }
    if (ax.m > 0) { if (this.guide) { this.guide = null; this.emit('auto', false); } const s = sin(P.yaw), c = cos(P.yaw), sp = ax.run ? RUN : WALK; want = { x: s * ax.y + c * ax.x, y: c * ax.y - s * ax.x, v: sp * (ax.run ? max(.6, ax.m) : max(.45, ax.m)) }; }
    else if (this.guide) { const v = input?.run || input?.keys.has('Shift') ? RUN : WALK * 1.25, q = this.guide.step(P.x, P.y, dt, v); if (q) { want = { x: q[0], y: q[1], v }; ax = { x: 0, y: 1, m: 1 }; } else { const ok = !this.guide.fail; this.guide = null; this.emit('auto', false, ok); } }
    if (this.turn) { const q = this.turn; if (want.v || L.dx || L.dy || (q.t -= dt) < 0) this.turn = null; else { const e = min(1, dt * 3.4), w = b => Math.atan2(sin(q.a - b), cos(q.a - b)) * e; P.yaw += w(P.yaw); P.az += w(P.az); } }
    P.walk(dt, want, (x, y) => life.push(x, y)); if (P.hit && want.v) this.emit('border');
    const E = P.camera(dt, L, ax, input?.idle ?? 9, this.follow !== false); let fov = this.lens; const cam = this.cam; let x = E.x, y = E.y, h = E.h, yaw = P.yaw, pitch = P.pitch, k = 1;
    if (this.mode === 'title') {                                                   // ประตูท่าแพกับดอยสุเทพ จัดภาพให้พอดีพื้นที่ที่แผงแดงไม่บัง
      const t = this.still ? .5 : .5 + .5 * sin(this.time * .05), [, , fw, fh] = this.shift, a = fw * this.w / (fh * this.h), s = this.shot = { x: 838 + 3 * t, y: -90 + 22 * t, h: 5.4, yaw: 0, pitch: -.012, fov: min(100, 2 * Math.atan(Math.tan(17.5 * PI / 180) * max(1, .95 / a) / fh) * 180 / PI) };
      s.yaw = Math.atan2(786 - s.x, -76.5 - s.y); if (s.yaw < 0) s.yaw += 2 * PI; k = 0; ({ x, y, h, yaw, pitch, fov } = s);
    }
    else if (this.fly) { const f = this.fly; f.t += dt; k = min(1, f.t / f.T); k = k * k * (3 - 2 * k); const m = (a, b) => a + (b - a) * k; x = m(f.a.x, x); y = m(f.a.y, y); h = m(f.a.h, h); yaw = f.a.yaw + Math.atan2(sin(yaw - f.a.yaw), cos(yaw - f.a.yaw)) * k; pitch = m(f.a.pitch, pitch); fov = m(f.a.fov, fov); if (f.t >= f.T) this.fly = null; }
    const c = cos(pitch), fx = sin(yaw) * c, fy = cos(yaw) * c, fz = sin(pitch);
    cam.position.set(x, h, -y); cam.lookAt(x + fx, h + fz, -(y + fy)); cam.updateMatrixWorld(); if (cam.fov !== fov || cam.asp !== cam.aspect || cam.sh !== k) { cam.fov = fov; cam.asp = cam.aspect; cam.sh = k; const [sx, sy] = this.shift; if (k < 1 && (sx || sy)) cam.setViewOffset(this.w, this.h, -sx * this.w * (1 - k), -sy * this.h * (1 - k), this.w, this.h); else cam.clearViewOffset(); cam.updateProjectionMatrix(); }
    U.uCam.value.copy(cam.position); if (k > .9 && !P.p.hide) U.uHead.value.set(P.x, P.h + 1.2, -P.y); else U.uHead.value.set(0, -99, 0);
    const C = this.C; C.x = x; C.y = y; C.fx = sin(yaw); C.fy = cos(yaw); C.yaw = yaw;
    if (this.mode === 'title' && !this.still && (this.coo = (this.coo ?? 5) - dt) < 0) { this.coo = 9 + Math.random() * 6; const B = this.birds.b, o = B[Math.floor(Math.random() * B.length)]; for (const b of B) if (o && hypot(b.x - o.x, b.y - o.y) < 5) this.birds.scare(b, P, Math.random() * .6); } // หน้าแรก: นกบินขึ้นเป็นระยะ
    life.update(dt, P, C); this.birds.update(dt, P, C); const m = this.stream.made; this.busy = this.stream.update(P.x, P.y, 3); if (this.stream.made !== m) this.dirty = true;
    this.trees.update(x, y); this.cars.update(x, y);
    this.people.draw([P.p, ...life.list], cam.position, dt, this.q.people); this.cars.draw(life.carList, x, y);
  }
  render() {
    const { R, cam, near, C, P } = this; R.info.reset();
    if (near) {
      const r = near.r * .44, cx = P.x + C.fx * r, cz = -(P.y + C.fy * r), title = this.mode === 'title'; this.shadowAt -= 1;
      if (this.shadowAt <= 0 || this.dirty) { const b = this.trees.board; b.visible = false; if (near.update(title ? C.x + C.fx * r : cx, title ? -(C.y + C.fy * r) : cz, [[this.sCity, near.solid], [this.sTree, this.trees.depthMaterial(near)], [this.sPark, this.cars.depthMaterial(near)]], this.dirty)) { this.shadowAt = 6; this.dirty = false; } b.visible = true; }
    }
    R.autoClear = false; R.clear(); R.render(this.sCity, cam); R.render(this.sShade, cam); R.render(this.sLive, cam); R.render(this.sPark, cam); R.render(this.sTree, cam); R.render(this.sFar, cam);
  }
  /** ปรับความละเอียดเองเมื่อเครื่องวาดไม่ทัน; คืน true ถ้าเปลี่ยน */
  adapt(ms) {
    const S = this.slow; S.push(ms); if (S.length < 80) return false; const m = [...S].sort((a, b) => a - b)[56]; S.length = 0;
    if (m > 25 && this.scale > .72) { this.scale *= .85; this.resize(); return true; } if (m > 28 && this.level !== 'low') { this.quality(this.level === 'high' ? 'mid' : 'low'); return true; }
    if (m > 30 && this.scale > .5) { this.scale *= .85; this.resize(); return true; } return false;
  }
  /** พิกัดแผนที่ -> ตำแหน่งบนจอ (0-1) และอยู่หน้ากล้องไหม */
  project(x, y, h) { const v = this.v ||= new T.Vector3(); v.set(x, h, -y).applyMatrix4(this.cam.matrixWorldInverse); const front = v.z < -.1; v.applyMatrix4(this.cam.projectionMatrix); return [v.x * .5 + .5, .5 - v.y * .5, front]; }
  /** สภาพรอบตัว ใช้เลือกเสียง */
  around() {
    const { P, trees, roads, life } = this; let n = 0; const ci = Math.floor(P.x / 32), cj = Math.floor(P.y / 32); for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += (trees.cell.get((ci + i) + ',' + (cj + j)) || []).length;
    let road = 0; for (const e of roads.around(P.x, P.y)) if (e.main) for (const p of e.p) road = max(road, 1 - hypot(p[0] - P.x, p[1] - P.y) / 70);
    let temple = 99, stall = 99; for (const o of life.temples) temple = min(temple, hypot(o.t.x - P.x, o.t.y - P.y)); for (const o of life.carts) stall = min(stall, hypot(o.x - P.x, o.y - P.y));
    return { green: min(1, n / 90), road, temple, stall };
  }
}
