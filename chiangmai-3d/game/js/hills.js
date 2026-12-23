// ฉากหลังไกล: ดอยสุเทพ-ปุยจากข้อมูลความสูงจริง และพื้นราบใต้หมอกรอบเมือง
import * as T from '../lib/three.min.js';
import { material } from './light.js';

const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam;
in vec3 position; in vec3 normal; in vec2 aK; out vec3 vP; out vec3 vN; out vec2 vK;
void main() {
  vP = position; vN = normal; vK = aK; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.);
#ifdef FAR
  float d = min(distance(position, uCam) / 32000., 1.);       // ไกลเกินระยะวาดปกติ: เรียงใกล้-ไกลในช่องแคบ ๆ หลังเมือง
  gl_Position.z = gl_Position.w * (.99992 + .00007 * d);
#endif
}`;
const FRAG = /* glsl */`
in vec3 vP; in vec3 vN; in vec2 vK; out vec4 o;
void main() {
  vec3 n = normalize(vN); float w = texture(uNoise, vP.xz * .0021).r, q = texture(uNoise, vP.xz * .0007).g;
#ifdef FAR
  n = normalize(n + (vec3(w, .5, texture(uNoise, vP.zx * .0024).b) - .5) * vec3(.9, 0., .9) * smoothstep(20., 200., vP.y));
  vec3 a = mix(vec3(.30, .28, .24), mix(vec3(.17, .19, .075), vec3(.050, .088, .036), smoothstep(.55, .95, vK.x)), smoothstep(.12, .5, vK.x)) * (.62 + .7 * vK.y + .35 * (w - .5));
  float cl = smoothstep(.42, .70, texture(uNoise, vP.xz * .00012 + uTime * .0004).r) * .45;        // เงาเมฆเคลื่อนบนดอย
  vec3 c = a * (uSunC * max(dot(n, uSun), 0.) * (1. - cl) + mix(uGndC, uSkyC, n.y * .5 + .5) * .8);
  vec3 v = vP - uCam; float d = length(v); v /= d;
  float h = 1. - exp(-d * .000105 * (1. - .30 * smoothstep(100., 1300., vP.y)));
  c = mix(c, mix(uHazeC * vec3(.80, .90, 1.02), uGlowC * .8, pow(max(dot(v, uSun), 0.), 5.) * .6), h);
  float low = exp(-max(vP.y - 6., 0.) * .012);               // หมอกแดดคลุมที่ราบ
  c = mix(c, uHazeC * 1.02, low * (1. - exp(-d * .00045)));
#else
  vec3 a = mix(vec3(.30, .28, .23), vec3(.15, .17, .08), smoothstep(.35, .65, q)) * (.75 + .5 * w);
  vec3 c = haze(a * (uSunC * uSun.y * .72 + uSkyC * .8), vP);
#endif
  o = vec4(tone(c), 1.);
}`;

export function makeHills(rows) {
  const az = rows[0][1].map(v => v * Math.PI / 180), R = rows.slice(1), A = az.length, N = R.length, p = new Float32Array(A * N * 3), k = new Float32Array(A * N * 2), idx = [];
  R.forEach(([r, h, c], j) => az.forEach((a, i) => { const q = j * A + i; p[q * 3] = Math.sin(a) * r; p[q * 3 + 1] = h[i]; p[q * 3 + 2] = -Math.cos(a) * r; k[q * 2] = Math.floor(c[i] / 10) / 9; k[q * 2 + 1] = c[i] % 10 / 9; }));
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < A; i++) { const a = j * A + i, b = j * A + (i + 1) % A, c = a + A, d = b + A; idx.push(a, b, d, a, d, c); }
  const g = new T.BufferGeometry(), n = new Float32Array(A * N * 3), at = (i, a) => p[i * 3 + a];
  for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [idx[t], idx[t + 1], idx[t + 2]], u = [0, 1, 2].map(q => at(b, q) - at(a, q)), v = [0, 1, 2].map(q => at(c, q) - at(a, q)); let N3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; if (N3[1] < 0) N3 = N3.map(q => -q); const m = 1 / (Math.hypot(...N3) || 1); for (const q of [a, b, c]) for (let s = 0; s < 3; s++) n[q * 3 + s] += N3[s] * m; }
  g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('aK', new T.BufferAttribute(k, 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(idx), 1));
  const mat = material({ vert: VERT, frag: FRAG, defs: { FAR: 1 }, side: T.DoubleSide }); mat.userData.plain = true;
  const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.renderOrder = 5;
  // พื้นราบใต้เมือง (เห็นเฉพาะตรงที่ช่องเมืองถูกซ่อนเพราะไกลเกินระยะวาด)
  const D = new T.BufferGeometry(), q = [], e = [], S = 48; for (const r of [0, 60, 200, 500, 1000, 1700]) for (let i = 0; i < S; i++) { const a = i / S * 6.28319; q.push(Math.sin(a) * r, -.35 - r * .0012, -Math.cos(a) * r); }
  for (let j = 0; j < 5; j++) for (let i = 0; i < S; i++) { const a = j * S + i, b = j * S + (i + 1) % S; e.push(a, b, b + S, a, b + S, a + S); }
  const c = q.length / 3; D.setAttribute('position', new T.BufferAttribute(new Float32Array(q), 3)); D.setAttribute('normal', new T.BufferAttribute(new Float32Array(c * 3), 3)); D.setAttribute('aK', new T.BufferAttribute(new Float32Array(c * 2), 2)); D.setIndex(e);
  const dm = material({ vert: VERT, frag: FRAG, side: T.DoubleSide }); dm.userData.plain = true; const disc = new T.Mesh(D, dm); disc.matrixAutoUpdate = false; disc.frustumCulled = false; disc.renderOrder = 9;
  return { hills: m, disc };
}
