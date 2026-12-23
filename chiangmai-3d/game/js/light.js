// แสงและบรรยากาศกลางที่ทุกวัสดุใช้ร่วมกัน: แดดบ่าย ฟ้า เงาตึก/ต้นไม้ หมอกแดด และการปรับโทนภาพ
import * as T from '../lib/three.min.js';

// ทิศดวงอาทิตย์ต้องตรงกับ SUN_AZ, SUN_EL ใน scripts/06_game_world.py (แผนที่เงาอบไว้ตามทิศนี้)
const AZ = 122 * Math.PI / 180, EL = 43 * Math.PI / 180;
export const SUN = new T.Vector3(Math.sin(AZ) * Math.cos(EL), Math.sin(EL), -Math.cos(AZ) * Math.cos(EL));

const one = (px, fmt = T.RGBAFormat) => { const t = new T.DataTexture(new Uint8Array(px), 1, 1, fmt); t.needsUpdate = true; return t; };

// ตัวแปรที่ส่งให้การ์ดจอ (วัสดุทุกตัวอ้างถึงวัตถุเดียวกัน แก้ครั้งเดียวเปลี่ยนทั้งเมือง)
export const U = {
  uSun: { value: SUN }, uCam: { value: new T.Vector3() }, uHead: { value: new T.Vector3(0, -99, 0) }, uTime: { value: 0 },
  uSunC: { value: new T.Vector3(3.05, 2.62, 2.02) },
  uSkyC: { value: new T.Vector3(0.60, 0.72, 0.92) },
  uGndC: { value: new T.Vector3(0.44, 0.37, 0.29) },
  uHazeC: { value: new T.Vector3(0.72, 0.80, 0.88) },
  uGlowC: { value: new T.Vector3(1.45, 1.30, 1.05) },
  uHaze: { value: 0.00062 }, uExpo: { value: 0.72 },
  uShade: { value: one([0, 0, 0, 255]) }, uAO: { value: one([255, 90, 0, 255]) }, uNoise: { value: one([128, 128, 128, 255]) },
  uNear: { value: null }, uNearM: { value: new T.Matrix4() },
};

export const HEAD = /* glsl */`
precision highp float; precision highp int; precision highp sampler2DArray; precision highp sampler2DShadow;
uniform vec3 uSun, uSunC, uSkyC, uGndC, uHazeC, uGlowC, uCam;
uniform float uHaze, uTime, uExpo;
uniform sampler2D uShade, uAO, uNoise;
#ifdef NEAR
uniform sampler2DShadow uNear;
uniform mat4 uNearM;
#endif

vec2 cityUV(vec3 p) { return (p.xz + 896.) / 1792.; }
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }

// แดดส่องถึงจุดนี้ไหม: ไกล = แผนที่ความสูงเงา 1 ม./พิกเซล, ใกล้ = เงาคมจากการ์ดจอ
float sunlight(vec3 p, vec3 n) {
  vec3 q = p + n * 1.15;
  float S = textureLod(uShade, cityUV(q), 0.).r * 51.;
  float inside = step(abs(p.x), 892.) * step(abs(p.z), 892.);
  float f = 1. - inside * smoothstep(.2, 1.1, S - q.y);
#ifdef NEAR
  vec3 c = (uNearM * vec4(p + n * .07 + uSun * .05, 1.)).xyz;
  vec2 a = abs(c.xy - .5) * 2.;
  float w = 1. - smoothstep(.80, .98, max(a.x, a.y));
  if (w > 0. && c.z < 1.) {
    float r = 0., t = NEAR;
    r += texture(uNear, c + vec3(-.42 * t, -1.12 * t, 0.));
    r += texture(uNear, c + vec3(1.12 * t, -.42 * t, 0.));
    r += texture(uNear, c + vec3(.42 * t, 1.12 * t, 0.));
    r += texture(uNear, c + vec3(-1.12 * t, .42 * t, 0.));
    f = mix(f, r * .25, w);
  }
#endif
  return f;
}
float skyOpen(vec3 p) {
  float inside = step(abs(p.x), 892.) * step(abs(p.z), 892.);
  return mix(1., mix(texture(uAO, cityUV(p)).r, 1., clamp(p.y / 13., 0., 1.)), inside);
}
// ฟ้า/แดดสะท้อนในกระจก น้ำ และผิวมัน
vec3 skyColor(vec3 d) {
  float h = clamp(d.y, 0., 1.);
  vec3 c = mix(vec3(.74, .82, .90), vec3(.24, .43, .74), pow(h, .52));
  return c + uGlowC * .30 * pow(max(dot(d, uSun), 0.), 10.);
}
vec3 lit(vec3 albedo, vec3 n, vec3 p, float ao, float sun) {
  float d = max(dot(n, uSun), 0.) * sun;
  float o = (.26 + .74 * skyOpen(p)) * ao;                  // ใต้ร่มไม้ยังได้แสงสะท้อนจากรอบข้าง
  vec3 amb = mix(uGndC * (.6 + .4 * o), uSkyC, n.y * .5 + .5) * o;
  return albedo * (uSunC * d + amb);
}
vec3 haze(vec3 c, vec3 p) {
  vec3 v = p - uCam; float d = length(v); v /= max(d, 1e-4);
  float a = 1. - exp(-d * uHaze * (1. + .35 * max(-v.y, 0.)));
  return mix(c, mix(uHazeC, uGlowC, pow(max(dot(v, uSun), 0.), 5.) * .75), a);
}
vec3 tone(vec3 c) {           // โค้งฟิล์มนุ่ม ๆ: ไฮไลต์ไม่ขาวโพลน เงาไม่จม
  c *= uExpo;
  c = mix(vec3(dot(c, vec3(.2126, .7152, .0722))), c, 1.06);
  vec3 x = max(c, 0.);
  x = (x * (2.30 * x + .08)) / (x * (2.02 * x + .72) + .16);
  return pow(clamp(x, 0., 1.), vec3(1. / 2.2));
}
`;

const all = [];
/** วัสดุหนึ่งชนิด; defs = ตัวเลือกตอนคอมไพล์, own = ตัวแปรเฉพาะของวัสดุนี้ */
export function material({ vert, frag, own = {}, defs = {}, ...opt }) {
  const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float; precision highp int; precision highp sampler2DArray;\n' + vert, fragmentShader: HEAD + frag,
    uniforms: { ...U, ...own }, defines: { ...defs }, ...opt });
  all.push(m);
  return m;
}
/** เปิด/ปิดเงาคมใกล้ตัว: ขนาด 1 พิกเซลของแผนที่เงา หรือ 0 = ปิด */
export function setNear(texel) {
  for (const m of all) {
    if (m.userData.plain) continue;
    if (texel) m.defines.NEAR = texel.toFixed(7); else delete m.defines.NEAR;
    m.needsUpdate = true;
  }
}
