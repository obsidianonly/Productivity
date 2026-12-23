// เงานุ่มใต้ท้องรถและใต้เท้าคน: พื้นตรงนั้นรับแสงฟ้าได้น้อย จึงมืดลงแม้อยู่ในร่ม ทำให้ของดูแตะพื้น
import * as T from '../lib/three.min.js';
import { material } from './light.js';

const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam;
in vec3 position; in vec4 iP; in vec4 iS;        // iP = x, y, z, ทิศ   iS = ครึ่งกว้าง, ครึ่งยาว, ขอบฟุ้ง, ความเข้ม
out vec2 vQ; flat out vec4 vS;
void main() {
  float c = cos(iP.w), s = sin(iP.w); vec2 q = position.xz * (iS.xy + iS.z); vQ = q;
  vS = vec4(iS.xyz, iS.w * (1. - smoothstep(38., 60., distance(uCam, iP.xyz))));
  gl_Position = projectionMatrix * viewMatrix * vec4(iP.x + c * q.x + s * q.y, iP.y + .012, iP.z - s * q.x + c * q.y, 1.);
  gl_Position.z -= 3.2e-5 * gl_Position.w;
}`;
const FRAG = /* glsl */`
in vec2 vQ; flat in vec4 vS; out vec4 o;
void main() {
  float r = min(vS.x, vS.y) * .8; vec2 q = abs(vQ) - vS.xy + r;
  float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;      // ระยะจากขอบรอยเท้าหรือท้องรถ
  float a = 1. - smoothstep(-vS.z, vS.z, d);
  o = vec4(mix(vec3(1.), vec3(.10, .11, .13), a * vS.w), 1.);
}`;

export class Contact {
  constructor(cap) {
    this.cap = cap; this.n = 0; const at = () => { const a = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; };
    const g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, -1, -1, 0, 1, 1, 0, 1, 1, 0, -1]), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1));
    g.setAttribute('iP', this.P = at()); g.setAttribute('iS', this.S = at()); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 4000);
    this.mesh = new T.Mesh(g, material({ vert: VERT, frag: FRAG, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.mesh.visible = false;
  }
  reset() { this.n = 0; }
  /** x, y, z ในฉาก; w, l = ครึ่งกว้างและครึ่งยาว; soft = ขอบฟุ้ง; k = ความเข้ม 0-1 */
  push(x, y, z, a, w, l, soft, k) { if (this.n >= this.cap || k <= 0) return; const i = this.n++ * 4; this.P.array.set([x, y, z, a], i); this.S.array.set([w, l, soft, k], i); }
  flush() { this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; if (this.n) this.P.needsUpdate = this.S.needsUpdate = true; }
}
