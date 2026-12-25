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
  ['float ao = up > .5 ? 1. : mix(.62, 1., smoothstep(-.1, 1.5, vP.y));', 'float gy = landY(vP.xz), ao = up > .5 ? 1. : mix(.62, 1., smoothstep(-.1, 1.5, vP.y - gy)); albedo *= mix(vec3(1.), vec3(.50, .47, .44), up * smoothstep(-1.02, -1.42, gy + .10 * sin(uTime * .55 + vP.x * .021) + (macro - .5) * .16));'],
  ['float o = .3 + .7 * skyOpen(vec3(p.x, max(p.y, 5.), p.z));', 'float o = .3 + .7 * skyOpen(vec3(p.x, max(p.y, landY(p.xz) + 5.), p.z));'],
];
/** เรียกครั้งเดียวก่อนสร้างวัสดุ */
export function openShade() {
  const { nx, ny, step, x0, y0, frame, z } = land, h = new Uint16Array(nx * ny); for (let i = 0; i < h.length; i++) h[i] = T.DataUtils.toHalfFloat(z[i]);
  const t = new T.DataTexture(h, nx, ny, T.RedFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; uLand.value = t;
  uFrame.value.set(frame[0], -frame[3], frame[2] - frame[0], frame[3] - frame[1]); uGrid.value.set(x0 - step / 2, y0 - step / 2, nx * step, ny * step);
  T.RawShaderMaterial.prototype.onBeforeCompile = function (p) {
    let f = p.fragmentShader; if (!f.includes('cityUV')) return; for (const [a, b] of SWAP) f = f.replaceAll(a, b);
    p.fragmentShader = f; Object.assign(p.uniforms, { uLand, uFrame, uGrid });
  };
}
