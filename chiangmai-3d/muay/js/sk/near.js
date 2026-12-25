// เงาคมรอบตัวผู้เล่นบนพื้นที่สูงต่ำ: เหมือนของเดิม แต่จุดศูนย์กลางขึ้นลงตามพื้นดิน
import * as T from '../../../game/lib/three.min.js';
import { NearShadow } from '../../../game/js/shadow.js';
import { U } from '../../../game/js/light.js';
import { land } from '../land.js';

export class HillShadow extends NearShadow {
  update(cx, cz, passes, force = false) {
    const h = land.at(cx, -cz); if (!force && Math.hypot(cx - this.at.x, cz - this.at.z) < this.r * .10) return false; this.at.set(cx, h, cz);
    const { x, y, z, cam, R } = this, px = 2 * this.r / this.size, p = new T.Vector3(cx, h, cz), a = Math.round(p.dot(x) / px) * px, b = Math.round(p.dot(y) / px) * px, c = p.dot(z) + 190;
    cam.matrix.makeBasis(x, y, z).setPosition(new T.Vector3().addScaledVector(x, a).addScaledVector(y, b).addScaledVector(z, c)); cam.matrixWorld.copy(cam.matrix); cam.matrixWorldInverse.copy(cam.matrix).invert(); cam.updateProjectionMatrix();
    U.uNearM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    const auto = R.autoClear; R.setRenderTarget(this.rt); R.autoClear = false; R.clear();
    for (const [scene, mat] of passes) { scene.overrideMaterial = mat; const w = scene.matrixWorldAutoUpdate; scene.matrixWorldAutoUpdate = false; cam.matrixWorldAutoUpdate = false; R.render(scene, cam); scene.matrixWorldAutoUpdate = w; scene.overrideMaterial = null; }
    R.setRenderTarget(null); R.autoClear = auto; return true;
  }
}
