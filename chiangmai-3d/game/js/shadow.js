// เงาคมรอบตัวผู้เล่น: ถ่ายภาพความลึกจากทิศดวงอาทิตย์ แล้ววาดใหม่เฉพาะตอนเดินไปไกลพอ (ของนิ่ง: ตึก รั้ว ต้นไม้)
import * as T from '../lib/three.min.js';
import { SUN, U, setNear } from './light.js';

export class NearShadow {
  constructor(renderer, size, radius) {
    this.R = renderer; this.size = size; this.r = radius; this.at = new T.Vector3(1e9, 0, 0);
    const d = new T.DepthTexture(size, size, T.UnsignedIntType);
    d.format = T.DepthFormat; d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = T.LinearFilter;
    this.rt = new T.WebGLRenderTarget(size, size, { depthTexture: d, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
    this.cam = new T.OrthographicCamera(-radius, radius, radius, -radius, 1, 420);
    this.cam.matrixAutoUpdate = false;
    // แกนของแสง: z ชี้ไปหาดวงอาทิตย์
    this.z = SUN.clone(); this.x = new T.Vector3(0, 1, 0).cross(this.z).normalize(); this.y = this.z.clone().cross(this.x);
    U.uNear.value = d; setNear(1 / size);
    const raw = (vert, frag, o = {}) => new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float;\n' + vert, fragmentShader: 'precision mediump float;\n' + frag, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1.6, polygonOffsetUnits: 3, ...o });
    this.solid = raw('uniform mat4 viewMatrix, projectionMatrix; in vec3 position; void main() { gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }', 'out vec4 o; void main() { o = vec4(1.); }');
    this.make = raw;
  }
  dispose() { this.rt.dispose(); this.rt.depthTexture.dispose(); U.uNear.value = null; setNear(0); }
  /** passes = [[scene, วัสดุแทน], ...]; ศูนย์กลางเลื่อนทีละพิกเซลของแผนที่เงาเพื่อไม่ให้ขอบเงาสั่น */
  update(cx, cz, passes, force = false) {
    if (!force && Math.hypot(cx - this.at.x, cz - this.at.z) < this.r * .10) return false;
    this.at.set(cx, 0, cz);
    const { x, y, z, cam, R } = this, px = 2 * this.r / this.size, p = new T.Vector3(cx, 0, cz);
    const a = Math.round(p.dot(x) / px) * px, b = Math.round(p.dot(y) / px) * px, c = p.dot(z) + 190;
    const o = new T.Vector3().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c);
    cam.matrix.makeBasis(x, y, z).setPosition(o); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); cam.updateProjectionMatrix();
    U.uNearM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const auto = R.autoClear; R.setRenderTarget(this.rt); R.autoClear = false; R.clear();
    for (const [scene, mat] of passes) { scene.overrideMaterial = mat; const w = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; cam.matrixWorldAutoUpdate = false; R.render(scene, cam); scene.matrixWorldAutoUpdate = w; scene.overrideMaterial = null; }
    R.setRenderTarget(null); R.autoClear = auto;
    return true;
  }
}
