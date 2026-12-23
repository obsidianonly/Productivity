// ท้องฟ้า เมฆบาง แดด และแนวดอยสุเทพ-ปุยไกล ๆ
import * as T from '../lib/three.min.js';
import { material } from './light.js';

const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam;
in vec3 position; out vec3 vD;
void main() { vD = position; vec4 q = projectionMatrix * viewMatrix * vec4(position * 900. + uCam, 1.); gl_Position = q.xyww; }`;
const FRAG = /* glsl */`
in vec3 vD; out vec4 o;
void main() {
  vec3 d = normalize(vD);
  float h = max(d.y, 0.), s = max(dot(d, uSun), 0.);
  vec3 c = mix(uHazeC * 1.02, vec3(.30, .50, .82), smoothstep(0., .34, h) * .75 + .25 * smoothstep(.2, 1., h));
  c = mix(c, vec3(.17, .35, .70), smoothstep(.3, 1., h) * .8);
  vec2 q = d.xz / (h + .16);                               // เมฆฝ้าลอยช้า ๆ
  float a = texture(uNoise, q * .10 + uTime * .0009).r * .6 + texture(uNoise, q * .27 - uTime * .0013).g * .3 + texture(uNoise, q * .8).b * .12;
  float k = smoothstep(.50, .80, a) * smoothstep(.03, .22, h);
  c = mix(c, mix(vec3(.86, .89, .94), vec3(1.42, 1.34, 1.22), smoothstep(.52, .86, a) * .6 + s * .4), k * .72);
  c = mix(c, uGlowC, pow(s, 5.) * .75 * (1. - smoothstep(0., .5, h)) + pow(s, 40.) * .35);
  c += uSunC * 6. * smoothstep(.99955, .99985, s);
  o = vec4(tone(c), 1.);
}`;

export function makeSky() {
  const g = new T.BufferGeometry(), p = [], idx = [], A = 32, B = 14;
  for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const e = -.12 + (Math.PI / 2 + .12) * (j / B), a = i / A * Math.PI * 2; p.push(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a)); }
  for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const k = j * (A + 1) + i; idx.push(k, k + 1, k + A + 2, k, k + A + 2, k + A + 1); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setIndex(idx);
  const mat = material({ vert: VERT, frag: FRAG, side: T.DoubleSide, depthWrite: false, depthFunc: T.LessEqualDepth });
  mat.userData.plain = true;
  const m = new T.Mesh(g, mat);
  m.frustumCulled = false; m.renderOrder = 10; m.matrixAutoUpdate = false;
  return m;
}
