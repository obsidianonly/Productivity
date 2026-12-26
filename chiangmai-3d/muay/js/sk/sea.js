// ทะเลอ่าวไทย ทะเลสาบสงขลา เกาะหนู เกาะแมว และแผ่นดินรอบเมือง
import * as T from '../../../game/lib/three.min.js';
import { material } from '../../../game/js/light.js';
import { land } from '../land.js';
import { uLand, uFrame, uGrid } from './shade.js';

const FARZ = 'float d = distance(vP, uCam); if (d > 1548.) gl_Position.z = gl_Position.w * (.99992 + .00007 * min(d / 32000., 1.));';          // ไกลเกินระยะวาดปกติ: เรียงใกล้-ไกลในช่องแคบ ๆ หลังเมือง
export const uSea = { value: -1.6 }, uBase = { value: 1600 };
const own = { uLand, uFrame, uGrid, uSea, uBase };

// ---------------------------------------------------------------- ผิวน้ำ
const SV = /* glsl */`uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uSea; in vec3 position; out vec3 vP;
void main() { vP = vec3(position.x + uCam.x, uSea + .12, position.z + uCam.z); gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); ${FARZ} }`;
const SF = /* glsl */`uniform float uSea, uBase;
in vec3 vP; out vec4 o;
void main() {
  vec2 q = vP.xz, r = abs((vec2(q.x, -q.y) - uGrid.xy) / uGrid.zw - .5); float t = uTime, g = max(r.x, r.y) < .498 ? landY(q) : -9.;
  float lake = smoothstep(-820., -1120., q.x + .35 * max(0., -q.y - 700.)), swash = (.085 * sin(t * .55 + q.x * .021) + .05 * sin(t * .83 + q.x * .043 + q.y * .031)) * (1. - lake);
  float hole = max(step(uSea + .34, g), step(q.x, uFrame.x + 10.)), depth = mix(uSea + swash - g, 4., hole); lake = max(lake, hole);                   // มองทะลุช่องเปิดของพื้น = ทะเลสาบหรือคลอง
  vec3 v = uCam - vP; float d = length(v); v /= d; bool dry = depth <= .0, town = inFrame(q) > .5 && d < uBase - 120.; if (dry && town) discard;                                                     // พ้นพื้นเมืองที่วาดอยู่: หาดที่แผ่นดินไกลหยาบเกินจะมี ระบายเป็นทราย (และใต้น้ำตื้น) ไม่ปล่อยเป็นช่องดำ
  vec3 a = texture(uNoise, q * .021 + t * vec2(.010, .007)).rgb + texture(uNoise, q.yx * .061 - t * vec2(.016, .011)).rgb - 1., b = texture(uNoise, q * .0045 + t * vec2(.0016, .0024)).rgb - .5;
  float k = mix(.30, .14, lake) / (1. + d * .006);
  vec3 n = normalize(vec3(a.r * k * 1.7 + b.r * k, 1., a.g * k * 1.7 + b.g * k)), w = reflect(-v, n);
  float sun = sunlight(vP, vec3(0., 1., 0.)), fr = .02 + .98 * pow(1. - max(dot(n, v), 0.), 5.), deep = smoothstep(.2, 3.4, depth);
  fr = mix(fr, min(fr, .62), smoothstep(200., 1500., d));                                                              // ผิวน้ำมีคลื่น ไกล ๆ จึงไม่สะท้อนฟ้าเต็มที่
  vec3 sea = mix(vec3(.23, .30, .235), mix(vec3(.050, .145, .150), vec3(.028, .098, .128), smoothstep(200., 2600., d)), deep), pond = vec3(.085, .110, .078), body = mix(sea, pond, lake) * (.86 + .5 * b.b);
  vec3 c = body * (uSunC * .62 * sun + uSkyC * 1.05); c = mix(c, skyColor(vec3(w.x, abs(w.y), w.z)), fr);
  c += uSunC * sun * (3.2 * pow(max(dot(w, uSun), 0.), 340.) + .20 * pow(max(dot(w, uSun), 0.), 26.));
  float near = 1. - smoothstep(130., 520., d), z = texture(uNoise, q * .055 + t * .006).r, u = texture(uNoise, q * .19 - t * .01).b, ph = depth * 5.2 + t * .62 + z * 2.2 + texture(uNoise, q * .006).r * 5.;
  float crest = smoothstep(.62, 1., sin(ph)) * smoothstep(1.35, .30, depth) * smoothstep(.02, .10, depth) * smoothstep(.30, .56, u + z * .25), rim = smoothstep(.085, .02, depth) * smoothstep(.22, .55, u + .15);
  float foam = clamp(crest + rim * .85, 0., 1.) * (1. - lake) * mix(.35, 1., near);
  c = mix(c, vec3(.90, .93, .94) * (uSunC * .50 * sun + uSkyC * .75), foam * .86);
  float al = dry ? 0. : max(foam, mix(smoothstep(0., .85, depth) * .90 + .06, 1., max(deep, lake)));
  if (!town) { c = mix(vec3(.46, .41, .33) * (.85 + .3 * a.r) * (uSunC * .62 * sun + uSkyC * .75), c, al); al = 1.; }
  float far = 1. - exp(-d * uHaze * .28); c = mix(c, mix(uHazeC * vec3(.80, .90, 1.0), uGlowC, pow(max(dot(-v, uSun), 0.), 5.) * .6), far);
  o = vec4(tone(c), al);
}`;
export function makeSea() {
  uSea.value = land.sea; const R = [0], S = 72, p = [], idx = []; for (let r = 6; r < 40000; r *= 1.32) R.push(r); R.push(42000);
  for (const r of R) for (let i = 0; i < S; i++) { const a = i / S * 6.283185; p.push(Math.sin(a) * r, 0, -Math.cos(a) * r); }
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S; idx.push(a, b, b + S, a, b + S, a + S); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx);
  const m = new T.Mesh(g, material({ vert: SV, frag: SF, own, side: T.DoubleSide, transparent: true, depthWrite: false })); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 1; return m;
}

// ---------------------------------------------------------------- เกาะและแผ่นดินรอบเมือง
const LV = /* glsl */`uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; in vec3 position; in vec3 normal; in float aK; out vec3 vP; out vec3 vN; flat out float vK;
void main() { vP = position; vN = normal; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); ${FARZ.replace('d > 1548.', 'true')} }`;
const LF = /* glsl */`uniform float uSea, uBase;
in vec3 vP; in vec3 vN; flat in float vK; out vec4 o;
void main() {
  vec3 v = vP - uCam; float d = length(v), z = texture(uNoise, vP.xz * .0043).r, w = texture(uNoise, vP.xz * .021).g, s = texture(uNoise, vP.xz * .071).b; v /= d;
  if (vP.y < uSea + .3 || (inFrame(vP.xz) > .5 && d < uBase - 120.)) discard;
  vec3 n = normalize(normalize(vN) + (vec3(w, .5, s) - .5) * vec3(1.3, 0., 1.3) * smoothstep(3., 16., vP.y));
  float hill = smoothstep(6., 22., vP.y + (z - .5) * 10.), shore = 1. - smoothstep(.5, 3.4, vP.y + (w - .5) * 2.4);
  vec3 tree = mix(vec3(.055, .095, .038), vec3(.11, .15, .055), w) * (.65 + .7 * s), town = mix(vec3(.30, .28, .25), vec3(.47, .43, .38), step(.56, s)) * (.7 + .5 * w);
  vec3 a = mix(mix(tree, town, smoothstep(.40, .60, z + .22 * (s - .5)) * (1. - vK)), tree, hill);
  a = mix(a, mix(vec3(.40, .36, .30), vec3(.24, .22, .19), step(.5, s)), shore * mix(.35, 1., vK));                    // โขดหินรอบเกาะ หาดรอบแผ่นดิน
  vec3 c = a * (uSunC * max(dot(n, uSun), 0.) + mix(uGndC, uSkyC, n.y * .5 + .5) * .85);
  float h = 1. - exp(-d * uHaze * mix(.30, .24, smoothstep(10., 120., vP.y))); c = mix(c, mix(uHazeC * vec3(.80, .90, 1.02), uGlowC * .8, pow(max(dot(v, uSun), 0.), 5.) * .6), h);
  o = vec4(tone(c), 1.);
}`;
/** ตารางความสูง -> ผิว (ข้ามช่องที่เป็นทะเลทั้งช่อง) */
function sheet(B, [x0, y0, x1, y1, s], a, isle) {
  const nx = Math.round((x1 - x0) / s) + 1, ny = Math.round((y1 - y0) / s) + 1, id = new Int32Array(nx * ny).fill(-1), h = (i, j) => a[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))] / 10;
  const v = (i, j) => { const k = j * nx + i; if (id[k] < 0) { id[k] = B.p.length / 3; B.p.push(x0 + i * s, h(i, j), -(y0 + j * s)); const dx = (h(i - 1, j) - h(i + 1, j)) / (2 * s), dy = (h(i, j - 1) - h(i, j + 1)) / (2 * s), m = 1 / Math.hypot(dx, 1, dy); B.n.push(dx * m, m, -dy * m); B.k.push(isle); } return id[k]; };
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) if (Math.max(h(i, j), h(i + 1, j), h(i, j + 1), h(i + 1, j + 1)) > -2) { const p = v(i, j), q = v(i + 1, j), r = v(i + 1, j + 1), t = v(i, j + 1); B.i.push(p, q, r, p, r, t); }
}
/** แบ่งเป็นแผ่นละ 3.6 กม. วาดเฉพาะแผ่นที่อยู่ในมุมกล้อง (แผ่นดินอยู่ไกลเกินระยะตัดของกล้อง จึงคัดเองโดยไม่ดูระนาบไกล) */
export function makeLand(f) {
  const B = { p: [], n: [], k: [], i: [] }; sheet(B, f.far, f.a.far, 0); sheet(B, f.isle, f.a.isle, 1);
  const at = (a, k) => new T.BufferAttribute(new Float32Array(a), k), A = { position: at(B.p, 3), normal: at(B.n, 3), aK: at(B.k, 1) }, C = new Map(), G = new T.Group(), mat = material({ vert: LV, frag: LF, own }); mat.userData.plain = true;
  for (let t = 0; t < B.i.length; t += 3) { const q = B.i[t] * 3, k = Math.floor(B.p[q] / 3600) + ',' + Math.floor(B.p[q + 2] / 3600); if (!C.has(k)) C.set(k, []); C.get(k).push(B.i[t], B.i[t + 1], B.i[t + 2]); }
  const v = new T.Vector3(), box = new T.Box3(), M = new T.Matrix4(), X = new T.Frustum();
  for (const L of C.values()) {
    const g = new T.BufferGeometry(); for (const n in A) g.setAttribute(n, A[n]); g.setIndex(new T.BufferAttribute(new Uint32Array(L), 1)); box.makeEmpty(); for (const i of L) box.expandByPoint(v.fromArray(B.p, i * 3)); g.boundingSphere = box.getBoundingSphere(new T.Sphere());
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 3; G.add(m);
  }
  G.cull = cam => { X.setFromProjectionMatrix(M.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); for (const m of G.children) { const s = m.geometry.boundingSphere; m.visible = X.planes.every((p, i) => i === 4 || p.distanceToPoint(s.center) >= -s.radius); } };
  G.matrixAutoUpdate = false; return G;
}
