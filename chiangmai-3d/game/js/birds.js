// นกพิราบ: เดินจิกพื้นเป็นฝูง พอคนเข้าใกล้หรือวิ่งใส่ก็บินหนีแล้ววนกลับมาลงใหม่
import * as T from '../lib/three.min.js';
import { material, SUN } from './light.js';
import { SHADOW_FRAG, SHADOW_OPT } from './people.js';

const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix;
in vec3 position; in vec3 normal; in vec2 aK; in vec4 iP; in vec4 iS;       // iP = x,y,z,ทิศ  iS = กางปีก, จังหวะกระพือ, ก้มหัว, สี
out vec3 vP; out vec3 vN; out vec3 vL; flat out float vK; flat out float vC;
vec3 rx(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(p.x, c * p.y - s * p.z, s * p.y + c * p.z); }
void main() {
  vec3 p = position, n = normal; int k = int(aK.x + .5);
  if (k == 1) {                                             // ปีก: พับแนบตัวตอนอยู่บนพื้น กระพือตอนบิน
    float s = sign(p.x), a = sin(iS.y) * .95 * iS.x + .10, r = abs(p.x) - .035;
    float bend = a * (1. + r * 2.6);
    vec3 fly = vec3(s * (.035 + r * cos(bend)), .012 + r * sin(bend), p.z);
    vec3 fold = vec3(s * (.040 + r * .055), .020 - r * .02, p.z * .72 - r * .46 + .02);
    p = mix(fold, fly, iS.x); n = normalize(mix(vec3(s, .35, 0.), vec3(-s * sin(bend), cos(bend), 0.), iS.x));
  }
  if (k == 2) { p = rx(p - vec3(0., .02, .055), iS.z) + vec3(0., .02, .055); n = rx(n, iS.z); }
  if (k == 4) p.y = mix(p.y, max(p.y, -.02), iS.x);
  p = rx(p, -.35 * (1. - iS.x) + .15 * iS.x); n = rx(n, -.35 * (1. - iS.x));
  float c = cos(iP.w), s = sin(iP.w); mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vL = position; vP = R * (p * 1.12) + iP.xyz + vec3(0., .105, 0.); vN = R * n; vK = aK.x; vC = iS.w;
#ifdef SHADOW
  vP -= uSunV * ((vP.y - .02) / uSunV.y); vP.y = .035;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
#ifdef SHADOW
  gl_Position.z -= 3.5e-5 * gl_Position.w;
#endif
}`;
const FRAG = /* glsl */`
in vec3 vP; in vec3 vN; in vec3 vL; flat in float vK; flat in float vC; out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uCam - vP); if (dot(n, v) < 0.) n = -n; int k = int(vK + .5);
  vec3 g = mix(vec3(.17, .20, .24), vec3(.30, .32, .34), fract(vC * 7.)); if (vC > .9) g = vec3(.62, .60, .56); else if (vC > .8) g = vec3(.22, .13, .09);
  vec3 a = g;
  if (k == 1) a = mix(g * 1.15, vec3(.035), smoothstep(.02, .0, abs(vL.z + .05)) * .9 + smoothstep(.02, .0, abs(vL.z + .10)) * .8);
  if (k == 2) { float f = pow(1. - max(dot(n, v), 0.), 1.5); a = mix(vec3(.06, .10, .09), mix(vec3(.05, .30, .20), vec3(.32, .10, .34), f), .8); if (vL.y > .075) a = g * .8; }
  if (k == 3) a = vec3(.10); if (k == 4) a = vec3(.45, .12, .10); if (k == 5) a = mix(g, vec3(.05), step(vL.z, -.18));
  o = vec4(tone(haze(lit(a, n, vP, .9, sunlight(vP, n)), vP)), 1.);
}`;

function shape() {
  const p = [], n = [], k = [], idx = [];
  const ball = (c, r, part, a = 8, b = 6) => { const o = p.length / 3; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const e = (j / b - .5) * Math.PI, t = i / a * 6.2832, N = [Math.cos(e) * Math.sin(t), Math.sin(e), Math.cos(e) * Math.cos(t)]; p.push(c[0] + N[0] * r[0], c[1] + N[1] * r[1], c[2] + N[2] * r[2]); const m = Math.hypot(N[0] / r[0], N[1] / r[1], N[2] / r[2]); n.push(N[0] / r[0] / m, N[1] / r[1] / m, N[2] / r[2] / m); k.push(part, 0); } for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) { const q = o + j * (a + 1) + i; idx.push(q, q + 1, q + a + 2, q, q + a + 2, q + a + 1); } };
  const quad = (q, part, N) => { const o = p.length / 3; for (const v of q) { p.push(...v); n.push(...N); k.push(part, 0); } idx.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  ball([0, 0, -.01], [.050, .048, .092], 0);
  ball([0, .050, .078], [.026, .052, .030], 2, 7, 5); ball([0, .096, .092], [.021, .021, .025], 2, 7, 5);
  quad([[-.006, .094, .112], [.006, .094, .112], [.002, .088, .138], [-.002, .088, .138]], 3, [0, 1, 0]);
  quad([[-.030, .008, -.080], [.030, .008, -.080], [.044, .004, -.200], [-.044, .004, -.200]], 5, [0, 1, 0]);
  for (const s of [1, -1]) {                                                  // ปีก 3 ช่วงให้งอได้
    const C = [[.035, .062, -.080], [.12, .070, -.085], [.21, .045, -.085], [.29, -.030, -.075]];
    for (let i = 0; i < 3; i++) quad([[s * C[i][0], 0, C[i][1]], [s * C[i + 1][0], 0, C[i + 1][1]], [s * C[i + 1][0], 0, C[i + 1][2]], [s * C[i][0], 0, C[i][2]]], 1, [0, 1, 0]);
    quad([[s * .018 - .004, -.03, .012], [s * .018 + .004, -.03, .012], [s * .018 + .004, -.105, .022], [s * .018 - .004, -.105, .022]], 4, [0, 0, 1]);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n), 3)); g.setAttribute('aK', new T.BufferAttribute(new Float32Array(k), 2)); g.setIndex(idx); return g;
}

const FLOCK = [[811, -84, 11, 46], [811, -62, 7, 18], [193, 190, 8, 26], [128, -176, 7, 16], [231, -168, 5, 10], [-362, 14, 7, 16], [340, -745, 6, 14], [-690, -690, 7, 14]];
const rand = (a, b) => a + Math.random() * (b - a);

export class Birds {
  constructor(world, share = 1) {
    this.world = world; this.b = []; this.group = new T.Group(); this.shadow = new T.Group(); this.flap = () => {};
    FLOCK.forEach(([x, y, r, n], f) => { for (let i = 0; i < n * share; i++) { const q = this.spot(f); if (q) this.b.push({ f, x: q[0], y: q[1], h: 0, a: rand(0, 6.28), t: rand(0, 5), mode: 'peck', open: 0, ph: rand(0, 6), peck: 0, c: Math.random(), vx: 0, vy: 0, vh: 0, tx: 0, ty: 0 }); } });
    const n = this.b.length, src = shape(), P = this.P = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), S = this.S = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); P.setUsage(T.DynamicDrawUsage); S.setUsage(T.DynamicDrawUsage);
    this.m = [material({ vert: VERT, frag: FRAG, side: T.DoubleSide }), material({ vert: 'uniform vec3 uSunV;\n' + VERT, frag: SHADOW_FRAG, own: { uSunV: { value: SUN } }, defs: { SHADOW: 1 }, side: T.DoubleSide, ...SHADOW_OPT })].map(mat => { const g = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aK']) g.setAttribute(k, src.getAttribute(k)); g.setIndex(src.index); g.setAttribute('iP', P); g.setAttribute('iS', S); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 3000); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; return m; });
    this.group.add(this.m[0]); this.shadow.add(this.m[1]);
  }
  /** ที่ว่างบนลานในฝูง f ที่ห่างจากผู้เล่น */
  spot(f, P, far = 0) { const [x, y, r] = FLOCK[f]; for (let k = 0; k < 24; k++) { const a = rand(0, 6.283), d = Math.sqrt(Math.random()) * (r + k * .25), u = x + Math.cos(a) * d, v = y + Math.sin(a) * d; if (P && Math.hypot(u - P.x, v - P.y) < far) continue; if (this.world.inPlay(u, v) && !this.world.blocked(u, v, .3) && this.world.kind(u, v) !== 1) return [u, v]; } return P ? this.spot(f) : null; }
  scare(b, P, delay = 0) { if (b.mode !== 'peck' && b.mode !== 'walk') return; b.mode = 'startle'; b.t = delay; }
  update(dt, P, C) {
    let n = 0, up = 0; const A = this.P.array, S = this.S.array;
    for (const b of this.b) {
      const F = FLOCK[b.f]; if (Math.hypot(F[0] - P.x, F[1] - P.y) > 150) continue;
      const dx = b.x - P.x, dy = b.y - P.y, d = Math.hypot(dx, dy) || 1; b.t -= dt; b.ph += dt * (b.mode === 'land' ? 26 : 34) * b.open;
      if ((b.mode === 'peck' || b.mode === 'walk') && d < 1.7 + P.v * .75) { this.scare(b); for (const o of this.b) if (o.f === b.f && Math.random() < .6 && Math.hypot(o.x - b.x, o.y - b.y) < 3.2) this.scare(o, P, rand(.05, .5)); }
      switch (b.mode) {
        case 'peck': b.peck += ((Math.sin(b.ph + b.t * 9) > .1 ? 1.0 : .1) - b.peck) * Math.min(1, dt * 14); if (b.t < 0) { b.mode = 'walk'; b.t = rand(.6, 2.6); b.a += rand(-1.6, 1.6); } break;
        case 'walk': { const v = .32, x = b.x + Math.sin(b.a) * v * dt, y = b.y - Math.cos(b.a) * v * dt; b.peck += (Math.sin(b.t * 16) * .16 - b.peck) * Math.min(1, dt * 14); if (this.world.blocked(x, y, .15) || Math.hypot(x - F[0], y - F[1]) > F[2] + 3) b.a += 2.4; else { b.x = x; b.y = y; } if (b.t < 0) { b.mode = 'peck'; b.t = rand(1, 5); } break; }
        case 'startle': if (b.t < 0) { b.mode = 'fly'; b.t = rand(5, 9); b.rise = rand(5, 11); b.spin = Math.random() < .5 ? 1 : -1; b.vx = dx / d * 3 + rand(-1, 1); b.vy = dy / d * 3 + rand(-1, 1); b.vh = rand(2.4, 3.6); up++; } break;
        case 'fly': { const ox = b.x - F[0], oy = b.y - F[1], r = Math.hypot(ox, oy) || 1, R = F[2] + 9, k = (R - r) * .5, wx = (ox * k - oy * 6.5 * b.spin) / r, wy = (oy * k + ox * 6.5 * b.spin) / r; b.vx += (wx - b.vx) * dt * 1.3; b.vy += (wy - b.vy) * dt * 1.3; b.vh += ((b.rise - b.h) * .7 - b.vh) * dt * 2.2; if (b.t < 0) { const q = this.spot(b.f, P, 9); if (q) { [b.tx, b.ty] = q; b.mode = 'land'; } else b.t = 2; } break; }
        case 'land': { const ex = b.tx - b.x, ey = b.ty - b.y, e = Math.hypot(ex, ey) || 1, v = Math.min(6, 1 + e * .9); b.vx += (ex / e * v - b.vx) * dt * 3.2; b.vy += (ey / e * v - b.vy) * dt * 3.2; b.vh += ((Math.min(b.rise, e * .55) - b.h) * 1.6 - b.vh) * dt * 4; if (e < .45 && b.h < .25) { b.mode = 'peck'; b.t = rand(1, 4); b.h = 0; b.vh = 0; } else if (Math.hypot(P.x - b.tx, P.y - b.ty) < 4) { b.mode = 'fly'; b.t = 2.5; } break; }
      }
      const air = b.mode === 'fly' || b.mode === 'land'; b.open += ((air ? 1 : 0) - b.open) * Math.min(1, dt * 9);
      if (air) { b.x += b.vx * dt; b.y += b.vy * dt; b.h = Math.max(0, b.h + b.vh * dt); b.a = Math.atan2(b.vx, -b.vy); b.peck *= 1 - Math.min(1, dt * 6); }
      if ((b.x - C.x) * C.fx + (b.y - C.y) * C.fy < -2 || Math.hypot(b.x - C.x, b.y - C.y) > 110) continue;
      const i = n++ * 4; A[i] = b.x; A[i + 1] = b.h + (air ? 0 : .02); A[i + 2] = -b.y; A[i + 3] = b.a; S[i] = b.open; S[i + 1] = b.ph; S[i + 2] = b.peck; S[i + 3] = b.c;
    }
    if (up > 2) this.flap(up);
    for (const m of this.m) { m.geometry.instanceCount = n; m.visible = n > 0; } if (n) this.P.needsUpdate = this.S.needsUpdate = true;
  }
}
