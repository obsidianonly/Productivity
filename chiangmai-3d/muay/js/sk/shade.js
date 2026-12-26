// แสงเงาของเมืองที่พื้นไม่ราบ: วัสดุทุกตัวในเกมคิดเงาจากแผนที่ของเมืองเชียงใหม่ (กรอบ 1792 ม. พื้นสูง 0)
// ที่นี่แก้ข้อความเชเดอร์ก่อนส่งให้การ์ดจอ ให้ใช้กรอบเมืองสงขลาและวัดความสูงจากพื้นดินจริง โดยไม่แตะไฟล์ร่วม
import * as T from '../../../game/lib/three.min.js';
import { land } from '../land.js';

export const uLand = { value: null }, uFrame = { value: new T.Vector4() }, uGrid = { value: new T.Vector4() };
export const LANDY = /* glsl */`
uniform highp sampler2D uLand; uniform vec4 uFrame, uGrid;                 // uFrame = มุมตะวันตกเฉียงเหนือของกรอบเงาและขนาด, uGrid = จุดแรกของตารางความสูงและขนาด
float landY(vec2 q) { return textureLod(uLand, (vec2(q.x, -q.y) - uGrid.xy) / uGrid.zw, 0.).r; }
float inFrame(vec2 q) { vec2 a = (q - uFrame.xy) / uFrame.zw; return step(.002, a.x) * step(a.x, .998) * step(.002, a.y) * step(a.y, .998); }
`;
const SWAP = [
  ['vec2 cityUV(vec3 p) { return (p.xz + 896.) / 1792.; }', LANDY + 'vec2 cityUV(vec3 p) { return (p.xz - uFrame.xy) / uFrame.zw; }'],
  ['float inside = step(abs(p.x), 892.) * step(abs(p.z), 892.);\n  float f = 1. - inside * smoothstep(.2, 1.1, S - q.y);', 'float inside = inFrame(p.xz);\n  float f = 1. - inside * smoothstep(.2, 1.1, S - q.y + landY(q.xz));'],
  ['float inside = step(abs(p.x), 892.) * step(abs(p.z), 892.);\n  return mix(1., mix(texture(uAO, cityUV(p)).r, 1., clamp(p.y / 13., 0., 1.)), inside);', 'float inside = inFrame(p.xz);\n  return mix(1., mix(texture(uAO, cityUV(p)).r, 1., clamp((p.y - landY(p.xz)) / 13., 0., 1.)), inside);'],
  ['float far = step(894., max(abs(vP.x), abs(vP.z)));', 'float far = 1. - inFrame(vP.xz);'],
  // โคนผนังมืด + ทรายเปียกใกล้น้ำ
  ['float ao = up > .5 ? 1. : mix(.62, 1., smoothstep(-.1, 1.5, vP.y));', `float ground = landY(vP.xz), ao = up > .5 ? 1. : mix(.62, 1., smoothstep(-.1, 1.5, vP.y - ground)); albedo *= mix(vec3(1.), vec3(.50, .47, .44), up * smoothstep(-1.02, -1.42, ground + .10 * sin(uTime * .55 + vP.x * .021) + (macro - .5) * .16));
  if (ground > .8 && n.y > .1 && (layer == YARD || layer == F_DIRT)) {          // พื้นป่าบนเขา: ใบไม้แห้งใกล้ตัว ไกลออกไปเห็นเป็นเรือนยอดไม้
    float leaf = texture(uNoise, vP.xz * .043).g, tuft = texture(uNoise, vP.xz * .13).b, k = max(smoothstep(4., 9., ground), smoothstep(.99, .95, n.y) * smoothstep(.8, 2., ground)), away = smoothstep(90., 420., distance(vP, uCam));
    float grain = texture(uNoise, vP.xz * .61).r, mott = texture(uNoise, vP.zx * .021).b;
    vec3 litter = albedo * mix(vec3(.17, .135, .085), vec3(.40, .31, .20), smoothstep(.25, .8, grain * .6 + tuft * .4)), herb = mix(vec3(.022, .040, .012), vec3(.056, .088, .025), grain);
    albedo = mix(albedo, mix(litter, herb, smoothstep(.42, .60, leaf * .6 + mott * .4)), k * .95);
    albedo = mix(albedo, mix(vec3(.045, .036, .026), vec3(.150, .125, .098), smoothstep(.3, .75, texture(uNoise, vec2(vP.x + vP.z, vP.y * 2.2) * .16).r)), smoothstep(.80, .62, n.y) * .8);                    // หน้าดินชัน: หินผุปนดิน
    albedo = mix(albedo, mix(vec3(.052, .092, .034), vec3(.115, .155, .055), leaf) * (.62 + .76 * tuft), k * away);
  }`],
  ['float o = .3 + .7 * skyOpen(vec3(p.x, max(p.y, 5.), p.z));', 'float o = .3 + .7 * skyOpen(vec3(p.x, max(p.y, landY(p.xz) + 5.), p.z));'],
];
SWAP.push(['t = textureGrad(uTex, vec3(f, layer), gx, gy);\n  }', `t = textureGrad(uTex, vec3(f, layer), gx, gy);
    if (layer == F_GRASS || layer == F_DIRT) { mat2 m = mat2(.31, .22, -.22, .31); vec4 w = textureGrad(uTex, vec3(fract(m * vT), layer), m * gx, m * gy); t.rgb = mix(t.rgb, w.rgb, .5) * (.86 + .28 * big); }                // ผสมลายสองขนาด สนามกว้างจึงไม่เห็นลายซ้ำ
  }`]);
const F = new Float32Array(1), I = new Uint32Array(F.buffer);
/** เลขทศนิยม 16 บิต: การ์ดจอมือถือทุกรุ่นไล่ระดับให้เนียนได้ */
const half = v => { F[0] = v; const q = I[0], e = (q >> 23 & 255) - 112; return e <= 0 ? 0 : q >> 16 & 0x8000 | e << 10 | q >> 13 & 1023; };
/** เรียกครั้งเดียวก่อนสร้างวัสดุ: names = ชื่อแผ่นลายทั้งหมด (ลายที่ขึ้นต้น x_ เป็นลายโปร่ง หน้ากากดำ = มองทะลุ) */
export function openShade(names) {
  const cut = names.map((n, i) => n.startsWith('x_') ? i : -1).filter(i => i >= 0).map(i => `layer == ${i}.`).join(' || '); if (cut) SWAP.push(['bool gold = layer == 251.;', `if (${cut}) { if (t.a < .38) discard; t.a = 1.; }\n  bool gold = layer == 251.;`]);
  const { nx, ny, step, x0, y0, frame, z } = land, h = new Uint16Array(nx * ny); for (let i = 0; i < h.length; i++) h[i] = half(z[i]);
  const t = new T.DataTexture(h, nx, ny, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; uLand.value = t;
  uFrame.value.set(frame[0], -frame[3], frame[2] - frame[0], frame[3] - frame[1]); uGrid.value.set(x0 - step / 2, y0 - step / 2, nx * step, ny * step);
  T.RawShaderMaterial.prototype.onBeforeCompile = function (p) {
    let f = p.fragmentShader; if (!f.includes('cityUV')) return; for (const [a, b] of SWAP) f = f.replaceAll(a, b);
    p.fragmentShader = f; Object.assign(p.uniforms, { uLand, uFrame, uGrid });
  };
}
