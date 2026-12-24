// วาดตัวละคร: ผิวหุ้มกระดูก 58 ชิ้น สีหน้า ผิวชื้นเหงื่อ ผ้าซาติน เชือก ผม พร้อมเงาบนตัวและบนพื้น
import * as T from '../../game/lib/three.min.js';
import { U, SUN, material, HEAD } from '../../game/js/light.js';
import { Rig, NS } from './pose.js';

const COLS = NS * 3 + 14;                                         // 174 ช่องเมทริกซ์ + 2 สีหน้า/สถานะ + 12 สี
const SKIN = /* glsl */`
uniform highp sampler2D uPose; in vec4 position; in vec4 aN; in vec2 aUV; in vec4 aK, aB, aW, aM0, aM1, aM2, aM3; in float iRow;
vec4 px(int x) { return texelFetch(uPose, ivec2(x, int(iRow + .5)), 0); }
void pose(out vec3 P, out vec3 N) {
  vec4 m = px(174); vec3 p = position.xyz * SCALE + (aM0.xyz * m.x + aM1.xyz * m.y + aM2.xyz * m.z + aM3.xyz * m.w) * .025; vec4 a = vec4(0.), b = a, c = a;
  for (int i = 0; i < 4; i++) { float w = aW[i]; if (w <= 0.) continue; int x = int(aB[i] + .5) * 3; a += w * px(x); b += w * px(x + 1); c += w * px(x + 2); }
  vec4 q = vec4(p, 1.); P = vec3(dot(a, q), dot(b, q), dot(c, q)); N = normalize(vec3(dot(a.xyz, aN.xyz), dot(b.xyz, aN.xyz), dot(c.xyz, aN.xyz)));
}
`;
const VERT = SKIN + /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; out vec3 vP, vN, vO; out vec2 vUV; out float vAO; flat out vec4 vF; flat out vec2 vK; flat out vec3 vA, vB, vC; flat out vec4 vS;
void main() {
  pose(vP, vN); vUV = aUV; vO = position.xyz * SCALE; vF = px(174); vAO = aN.w; vK = vec2(aK.x, aK.w); int a = int(aK.z + .5), b = int(aK.y + .5);
  vA = a < 12 ? px(176 + a).rgb : vec3(1.); vB = b < 12 ? px(176 + b).rgb : vA; if (aK.w > 9.5) vB = vec3(aK.y > .5 ? -1. : 1.); vC = px(183).rgb; vS = px(175);          // vS = เหงื่อ, แดงช้ำ, ความทึบ, สว่างวาบ
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const FRAG = /* glsl */`
uniform sampler2DArray uSkin; in vec3 vP, vN, vO; in vec2 vUV; in float vAO; flat in vec4 vF; flat in vec2 vK; flat in vec3 vA, vB, vC; flat in vec4 vS; out vec4 o; uniform vec3 uHead;
#ifdef BODY
uniform highp sampler2DShadow uBody; uniform mat4 uBodyM;
float self(vec3 p, vec3 n) {
  vec3 c = (uBodyM * vec4(p + n * .012 + uSun * .010, 1.)).xyz; if (any(lessThan(c, vec3(.01))) || any(greaterThan(c, vec3(.99)))) return 1.;
  float a = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) * 6.283, s = 0., t = BODY; vec2 d = vec2(cos(a), sin(a));
  for (int i = 0; i < 9; i++) { float r = sqrt((float(i) + .5) / 9.) * 2.6; s += texture(uBody, vec3(c.xy + d * r * t, c.z)); d = vec2(d.x * -.737 - d.y * .676, d.x * .676 + d.y * -.737); } return s / 9.;
}
#else
float self(vec3 p, vec3 n) { return 1.; }
#endif
// ตัวการ์ตูน: พื้นสีสองระดับแบบภาพวาด เส้นหมึกจากช่อง A ของแผ่นลาย สีหน้าสลับช่องตา/ปาก
vec2 mood(vec2 e, vec2 r, vec2 at, vec2 size) { vec2 q = (vec2(vO.x, vO.y) - e) / r; if (max(abs(q.x), abs(q.y)) > .985 || vO.z < .05) return vUV; return vec2(at.x + (q.x * .5 + .5) * size.x, 1024. - at.y - (.5 - q.y * .5) * size.y) / 1024.; }
vec3 comic(int k, vec4 t, vec3 n) {
  vec3 c = t.rgb; if (k == 9) c = mix(mix(vA, vB, t.g), vC, t.b) * pow(t.r, .55) * 1.16; else c *= vA;
  float nl = dot(n, uSun), e = max(fwidth(nl), .012), s = smoothstep(.04 - e, .04 + e, nl), b = self(vP, n); s *= smoothstep(.30, .70, b); float day = sunlight(vP, n), l = dot(c, vec3(.2126, .7152, .0722));
  vec3 dim = mix(vec3(.46, .41, .50), vec3(.83, .73, .66), smoothstep(.30, .80, l)), sun = mix(dim, vec3(1.), s), veil = mix(vec3(.66, .72, .86), vec3(.80, .86, .97), s);
  return c * mix(veil * mix(.80, 1., skyOpen(vP)), sun, day);
}
float ggx(vec3 n, vec3 h, float r) { float a = r * r, d = max(dot(n, h), 0.); d = d * d * (a * a - 1.) + 1.; return a * a / (3.1416 * d * d); }
vec3 bump(vec3 P, vec3 N, float h0, float k) {
  vec2 dx = dFdx(vUV), dy = dFdy(vUV); float hx = textureGrad(uSkin, vec3(vUV + dx, vK.x), dx, dy).a - h0, hy = textureGrad(uSkin, vec3(vUV + dy, vK.x), dx, dy).a - h0; vec3 sx = dFdx(P), sy = dFdy(P), r1 = cross(sy, N), r2 = cross(N, sx); float d = dot(sx, r1);
  return normalize(abs(d) * N - sign(d) * k * (hx * r1 + hy * r2));
}
void main() {
  // คนที่ยืนบังหน้ากล้อง: ค่อย ๆ โปร่งเมื่ออยู่ใกล้กล้องเกินไป (ตัวผู้เล่นเริ่มโปร่งช้ากว่าคนอื่น)
  { float n = distance(vP, uCam), m = distance(vP.xz, uHead.xz) < .6 ? .95 : 1.75; if (n < m && n < mix(m * .45, m, fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))))) discard; }
  int k = int(vK.y + .5); vec4 t;
  if (k >= 8) {
    vec2 u = vUV, dx = dFdx(vUV), dy = dFdy(vUV);
    if (k == 10) { bool ele = vB.x < 0.; vec2 E = ele ? vec2(.205, 1.470) : vec2(.190, 1.400); E.x *= vO.x < 0. ? -1. : 1.; vec2 R = vec2(vO.x < 0. ? -.130 : .130, .110); float m = vF.z > .5 ? 604. : vF.y > .45 ? 742. : vF.w > .5 ? 880. : 0.; if (m > 0.) u = mood(E, R, vec2(m, 748.), vec2(130., 110.)); m = vF.x > .5 ? 604. : vF.y > .45 ? 742. : vF.w > .5 ? 880. : 0.; if (m > 0. && !ele && u == vUV) u = mood(vec2(0., 1.243), vec2(.130, .062), vec2(m, 868.), vec2(130., 62.)); }
    t = textureGrad(uSkin, vec3(u, vK.x), dx, dy); vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float w = clamp(fwidth(t.a) * .75, .012, .5), ink = 1. - smoothstep(.5 - w, .5 + w, t.a);
    vec3 c = mix(comic(k, t, n), vec3(.012, .008, .010), ink); vec3 v = vP - uCam; float d = length(v), a = 1. - exp(-d * uHaze); c = mix(c, uHazeC * .8, a); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); o = vec4(mix(c, vec3(1., .97, .9), vS.w), vS.z); return;
  }
  t = texture(uSkin, vec3(vUV, vK.x)); vec3 n = normalize(vN), g = n, v = normalize(uCam - vP); if (!gl_FrontFacing) { n = -n; g = n; } float a = 1.; vec3 c;
  if (k == 3) { a = clamp((t.a - .42) / max(fwidth(t.a), .02) + .5, 0., 1.); if (a < .02) discard; c = t.rgb * vA; }
  else if (k == 2 || k == 4) { c = mix(mix(vA, vB, t.g), vC, t.b) * (k == 4 ? .30 + .95 * t.r : t.r * 1.12); }
  else c = t.rgb * vA;
  if (k != 3 && k != 7) n = bump(vP, n, t.a, k == 0 ? .0015 : k == 2 ? .011 : k == 4 ? .012 : .0055);
  float ao = vAO, nl = dot(n, uSun), gl = dot(g, uSun), sun = sunlight(vP, g) * mix(1., self(vP, g), k == 3 ? 1. : smoothstep(0., .14, gl)); vec3 h = normalize(uSun + v), L = vec3(0.), s = vec3(0.); float nv = max(dot(n, v), 0.), f = pow(1. - max(dot(h, v), 0.), 5.), fr = pow(1. - nv, 5.);
  float o_ = (.50 + .50 * skyOpen(vP)) * ao; vec3 amb = mix(uGndC * (.65 + .35 * o_), uSkyC, n.y * .5 + .5) * o_ * (1. + .30 * (1. - sun * clamp(nl * 2.2 + .12, 0., 1.))), R = reflect(-v, n); vec3 env = mix(uGndC * .7, skyColor(R), smoothstep(-.25, .3, R.y)) * o_;
  if (k == 0) {                                                                                         // ผิวคน: แสงซึมใต้ผิวที่ขอบเงา มันเหงื่อ
    float w = vS.x, r = mix(.50, .30, w) + (t.a - .5) * .25; c = mix(vec3(dot(c, vec3(.3, .59, .11))), c, .86); c = mix(c, c * vec3(1.12, .58, .52), vS.y * .55); vec3 q = vec3(.24, .13, .08), z = max(vec3(nl) + q, 0.), dif = mix(z * z / (4. * q), vec3(nl), step(q, vec3(nl))) * mix(vec3(sun), sqrt(vec3(sun)), vec3(.16, .06, .03));
    L = c * (uSunC * dif + amb * vec3(1.16, 1.05, .96)); float vis = .25 / mix(1., max(nv, .2), .5); s = uSunC * (ggx(n, h, r) * .75 + ggx(n, h, r * 1.9) * .4) * (.028 + .97 * f) * vis * max(nl, 0.) * sun * (1. + w * .9); s += env * vec3(1., .94, .84) * (.026 + .42 * fr) * (.35 + .75 * w);
  } else if (k == 2) {                                                                                  // ซาติน: ประกายยาวตามรอยผ้า
    float wr = clamp((nl + .15) / 1.15, 0., 1.); L = c * (uSunC * wr * sun * .72 + amb * .95); vec3 F = c * .55 + .05; s = uSunC * F * (ggx(n, h, .34) * .55 + ggx(n, h, .62) * .55) * .32 * max(nl, 0.) * sun + env * F * (.28 + .9 * fr);
  } else if (k == 3) {                                                                                  // เส้นผม
    vec3 q = normalize(n + v * .25); float d = clamp((dot(q, uSun) + .35) / 1.35, 0., 1.) * sun; L = c * (uSunC * d * .85 + amb * .9); s = uSunC * (ggx(q, h, .36) * .030 + ggx(q, h, .6) * .05) * (c * 2. + .12) * d * (.4 + t.r); s += env * .03 * (.4 + 2. * fr);
  } else if (k == 7) {                                                                                  // ตา
    L = c * (uSunC * max(nl, 0.) * sun * .75 + amb * .9) * .92; s = uSunC * ggx(n, h, .12) * .035 * sun * max(nl, 0.) + env * (.03 + .4 * fr) * .45;
  } else if (k == 6) { s = uSunC * c * ggx(n, h, .28) * .30 * max(nl, 0.) * sun + env * c * (.75 + .25 * fr); L = c * amb * .25; }
  else { float wr = clamp((nl + .08) / 1.08, 0., 1.), z = k == 5 ? 1. : .25; L = c * (uSunC * wr * sun + amb); L += c * amb * pow(1. - nv, 3.) * .35 * (1. - z); s = uSunC * ggx(n, h, k == 5 ? .32 : .62) * .04 * z * max(nl, 0.) * sun * 1.2 + env * .04 * z * (1. + 6. * fr); }
  vec3 col = tone(haze(L + s, vP)); o = vec4(mix(col, vec3(1., .97, .9), vS.w), a * vS.z);
}`;
// เส้นขอบดำของตัวการ์ตูน: พองผิวออกตามความหนาประจำจุด (ช่อง w ของทิศผิว) แล้ววาดเฉพาะด้านหลัง
const LINE = SKIN + /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform float uFine; out vec3 vP; flat out vec4 vS;
void main() { vec3 N; pose(vP, N); vS = px(175); float d = distance(vP, uCam), w = aN.w * clamp(.0165, uFine * d, .05); vP += N * w; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }`;
const LINEF = /* glsl */`in vec3 vP; flat in vec4 vS; out vec4 o; uniform vec3 uHead;
void main() { float n = distance(vP, uCam), m = distance(vP.xz, uHead.xz) < .6 ? .95 : 1.75; if (n < m && n < mix(m * .45, m, fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))))) discard; vec3 c = mix(vec3(.012, .008, .010), uHazeC * .8, 1. - exp(-n * uHaze)); o = vec4(mix(pow(c, vec3(1. / 2.2)), vec3(1., .97, .9), vS.w), vS.z); }`;
// เงาทาบพื้น: กดทุกจุดลงระนาบพื้นตามแนวแดด
const FLAT = SKIN + /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uSun, uCam; out float vD; out vec3 vQ;
void main() { vec3 P, N; pose(P, N); float g = px(175 + 0).z; vec4 f = px(187); float y = f.x + .015; vec3 q = P - uSun * (max(P.y - y, 0.) / uSun.y); q.y = y; vQ = q; vD = f.y; gl_Position = projectionMatrix * viewMatrix * vec4(q, 1.); gl_Position.z -= 4e-5 * gl_Position.w; }`;
const FLATF = /* glsl */`in float vD; in vec3 vQ; out vec4 o; void main() { float s = sunlight(vQ, vec3(0., 1., 0.)) * vD * (1. - smoothstep(48., 74., distance(vQ, uCam))); o = vec4(mix(vec3(1.), vec3(.47, .52, .61), s), 1.); }`;

export class Model {
  /** หนึ่งแบบตัวละคร: ผิว 3 ระดับความละเอียด และตารางตัวที่จะวาดในเฟรมนี้ */
  constructor(d, cap = 24) {
    this.name = d.name; this.rig = new Rig(d); this.d = d; const a = d.a, base = { position: [a.pos, 4, true], aN: [a.nrm, 4, true], aUV: [a.uv, 2, true], aK: [a.key, 4, false], aB: [a.bone, 4, false], aW: [a.wgt, 4, true] };
    const at = {}; for (const k in base) at[k] = new T.BufferAttribute(base[k][0], base[k][1], base[k][2]); const ib = new T.BufferAttribute(a.idx, 1);
    for (let i = 0; i < 4; i++) { const m = new Int8Array(d.n * 4); for (let v = 0; v < d.n; v++) for (let j = 0; j < 4; j++) m[v * 4 + j] = a.mor[v * 16 + i * 4 + j]; at['aM' + i] = new T.BufferAttribute(m, 4, true); }
    const geo = ([o, n]) => { const g = new T.InstancedBufferGeometry(); for (const k in at) g.setAttribute(k, at[k]); g.setIndex(ib); g.setDrawRange(o, n); const r = new T.InstancedBufferAttribute(new Float32Array(cap), 1); r.setUsage(T.DynamicDrawUsage); g.setAttribute('iRow', r); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); return g; };
    this.lod = d.lod.map(geo); this.low = d.lod.slice(-2).map(geo); this.n = [0, 0, 0]; this.s = [0, 0]; this.cap = cap;          // low = ร่างหยาบสำหรับเงาบนพื้น
  }
}

export class Cast {
  constructor(tex, { rows = 72, body = 1024 } = {}) {
    this.rows = rows; this.data = new Float32Array(COLS * 4 * rows); const t = this.tex = new T.DataTexture(this.data, COLS, rows, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.needsUpdate = true;
    const own = this.own = { uHead: U.uHead, uPose: { value: t }, uSkin: { value: tex }, uBody: { value: null }, uBodyM: { value: new T.Matrix4() }, uFine: { value: .0016 } }, defs = { SCALE: '2.5' };
    this.mat = material({ vert: VERT, frag: FRAG, own, defs, side: T.DoubleSide }); this.mat.alphaToCoverage = true; this.flat = material({ vert: FLAT, frag: FLATF, own, defs, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, stencilWrite: true, stencilFunc: T.EqualStencilFunc, stencilRef: 0, stencilZPass: T.IncrementStencilOp });
    this.ink = material({ vert: LINE, frag: LINEF, own, defs, side: T.BackSide }); this.ink.alphaToCoverage = true; this.scene = new T.Scene(); this.floor = new T.Scene(); this.scene.matrixWorldAutoUpdate = this.floor.matrixWorldAutoUpdate = false; this.models = {}; this.light = null; if (body) this.shade(body);
  }
  add(d, cap) {
    const m = this.models[d.name] = new Model(d, cap); m.mesh = m.lod.map(g => { const a = new T.Mesh(g, this.mat); a.frustumCulled = false; a.matrixAutoUpdate = false; a.visible = false; this.scene.add(a); return a; }); if (d.toon) m.line = m.lod.map(g => { const a = new T.Mesh(g, this.ink); a.frustumCulled = false; a.matrixAutoUpdate = false; a.visible = false; this.scene.add(a); return a; }); m.flat = m.low.map(g => { const a = new T.Mesh(g, this.flat); a.frustumCulled = false; a.matrixAutoUpdate = false; a.visible = false; this.floor.add(a); return a; }); return m;
  }
  /** แผนที่เงาเฉพาะตัวละคร: แขนบังลำตัว คนบังคน */
  shade(size) {
    const d = new T.DepthTexture(size, size, T.UnsignedIntType); d.format = T.DepthFormat; d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter; const rt = new T.WebGLRenderTarget(size, size, { depthTexture: d, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), cam = new T.OrthographicCamera(-1, 1, 1, -1, .1, 60); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false;
    const z = SUN.clone(), x = new T.Vector3(0, 1, 0).cross(z).normalize(), y = z.clone().cross(x), mat = new T.RawShaderMaterial({ glslVersion: T.GLSL3, side: T.DoubleSide, uniforms: this.own, defines: { SCALE: '2.5' }, polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, vertexShader: 'precision highp float; precision highp int;\n' + SKIN + 'uniform mat4 viewMatrix, projectionMatrix; void main() { vec3 P, N; pose(P, N); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); }', fragmentShader: 'precision mediump float; out vec4 o; void main() { o = vec4(1.); }' });
    this.light = { rt, cam, x, y, z, mat, size }; this.own.uBody.value = d; this.mat.defines.BODY = (1.6 / size).toFixed(7); this.mat.needsUpdate = true;
  }
  begin() { this.row = 0; for (const k in this.models) { this.models[k].n.fill(0); this.models[k].s.fill(0); } }
  /** a = { model, body, face:[4], sweat, hurt, alpha, flash, tint: Float32Array(36), floor, shadow }, lod 0-2 */
  push(a, lod) {
    const m = a.model, L = Math.min(lod, m.lod.length - 1); if (this.row >= this.rows || m.n[L] >= m.cap) return false; const r = this.row++, o = r * COLS * 4, D = this.data; a.body.extra(); a.body.write(D, o); let q = o + 696; const f = a.face; D[q] = f[0]; D[q + 1] = f[1]; D[q + 2] = f[2]; D[q + 3] = f[3]; D[q + 4] = a.sweat; D[q + 5] = a.hurt; D[q + 6] = a.alpha ?? 1; D[q + 7] = a.flash || 0; q += 8; for (let i = 0; i < 11; i++, q += 4) { D[q] = a.tint[i * 3]; D[q + 1] = a.tint[i * 3 + 1]; D[q + 2] = a.tint[i * 3 + 2]; } D[q] = a.floor || 0; D[q + 1] = a.shadow ?? 1;
    m.lod[L].attributes.iRow.array[m.n[L]++] = r; const w = L < 2 ? 0 : 1; if ((a.shadow ?? 1) > 0 && m.s[w] < m.cap) m.low[w].attributes.iRow.array[m.s[w]++] = r; return true;
  }
  end() { if (this.row) this.tex.needsUpdate = true; for (const k in this.models) { const m = this.models[k]; m.lod.forEach((g, i) => { const n = m.n[i]; g.instanceCount = n; m.mesh[i].visible = n > 0; if (m.line) m.line[i].visible = n > 0; if (n) g.attributes.iRow.needsUpdate = true; }); m.low.forEach((g, i) => { const n = m.s[i]; g.instanceCount = n; m.flat[i].visible = n > 0; if (n) g.attributes.iRow.needsUpdate = true; }); } }
  /** วาดแผนที่เงารอบจุด (x,y,z) รัศมี r เมตร */
  cast(R, x, y, z, r) {
    const L = this.light; if (!L) return; const { cam, rt } = L, px = 2 * r / L.size, p = new T.Vector3(x, y, z), a = Math.round(p.dot(L.x) / px) * px, b = Math.round(p.dot(L.y) / px) * px, o = new T.Vector3().addScaledVector(L.x, a).addScaledVector(L.y, b).addScaledVector(L.z, p.dot(L.z) + 28);
    cam.left = cam.bottom = -r; cam.right = cam.top = r; cam.matrix.makeBasis(L.x, L.y, L.z).setPosition(o); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); cam.updateProjectionMatrix(); this.own.uBodyM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const auto = R.autoClear; R.autoClear = false; R.setRenderTarget(rt); R.clear(); const lines = Object.values(this.models).flatMap(m => m.line || []).filter(a => a.visible); for (const a of lines) a.visible = false; this.scene.overrideMaterial = L.mat; R.render(this.scene, cam); this.scene.overrideMaterial = null; for (const a of lines) a.visible = true; R.setRenderTarget(null); R.autoClear = auto;
  }
}

/** รวมแผ่นลายเป็นชั้นเดียวกัน (size = 1024 หรือ 512) */
export function skinArray(images, size, aniso) {
  const n = images.length, data = new Uint8Array(size * size * 4 * n), c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d', { willReadFrequently: true });
  images.forEach((im, k) => {
    // ภาพมีช่อง A เป็นความนูน: อ่านผ่าน WebGL เพื่อไม่ให้เบราว์เซอร์คูณ A เข้ากับสี
    const px = readPixels(im, size); data.set(px, k * size * size * 4); im.close?.();
  });
  const t = new T.DataArrayTexture(data, size, size, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; return t;
}
let GL = null;
function readPixels(im, size) {
  if (!GL) { const c = document.createElement('canvas'), g = c.getContext('webgl2', { premultipliedAlpha: false, antialias: false }); const sh = (t, s) => { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); return q; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nout vec2 u; void main() { vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; u = p; gl_Position = vec4(p * 2. - 1., 0., 1.); }')); g.attachShader(p, sh(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D t; in vec2 u; out vec4 o; void main() { o = texture(t, vec2(u.x, 1. - u.y)); }')); g.linkProgram(p); g.useProgram(p); GL = { g, f: g.createFramebuffer() }; }
  const { g, f } = GL, tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tx); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.pixelStorei(g.UNPACK_COLORSPACE_CONVERSION_WEBGL, g.NONE); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  const o = g.createTexture(); g.bindTexture(g.TEXTURE_2D, o); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, size, size, 0, g.RGBA, g.UNSIGNED_BYTE, null); g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, o, 0); g.bindTexture(g.TEXTURE_2D, tx); g.viewport(0, 0, size, size); g.disable(g.BLEND); g.drawArrays(g.TRIANGLES, 0, 3); const d = new Uint8Array(size * size * 4); g.readPixels(0, 0, size, size, g.RGBA, g.UNSIGNED_BYTE, d); g.deleteTexture(tx); g.deleteTexture(o); return d;
}
export function freeReader() { if (GL) { GL.g.getExtension('WEBGL_lose_context')?.loseContext(); GL = null; } }
