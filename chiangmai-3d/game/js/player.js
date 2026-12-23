// ตัวผู้เล่นและกล้องมุมมองบุคคลที่สาม
const { sin, cos, hypot, min, max, atan2, PI } = Math, clamp = (v, a, b) => max(a, min(b, v)), RAD = PI / 180;
const wrap = a => atan2(sin(a), cos(a));
export const WALK = 2.3, RUN = 5.8;
/** ทิศเข็มทิศ (เรเดียน ตามเข็มจากเหนือ) -> มุมหันของโมเดล */
export const model = az => PI - az;

export class Player {
  constructor({ world, people, look, at }) {
    this.world = world; this.people = people; this.x = at[0]; this.y = at[1]; this.az = at[2] * RAD; this.v = 0; this.h = world.height(this.x, this.y); this.jump = 0; this.vj = 0; this.wait = 0; this.wai = 0; this.step = 0; this.far = 0; this.hit = false;
    this.dress(look);
    // กล้อง
    this.yaw = this.az; this.pitch = -.10; this.dist = 3.7; this.d = 3.7; this.eye = { x: this.x, y: this.y, h: 1.6 }; this.fov = 62; this.side = .36; this.lift = this.h;
    this.onStep = this.onLand = () => {};
  }
  dress(look) { if (this.p) this.people.remove(this.p); this.p = this.people.add({ model: look.model, look: look.look, s: look.s || 1, x: this.x, z: -this.y, y: this.h, g: this.h, a: model(this.az), v: 0 }); }
  put(x, y, az) { this.x = x; this.y = y; this.az = this.yaw = az; this.v = 0; this.h = this.lift = this.world.height(x, y); this.jump = this.vj = 0; this.pitch = -.08; this.d = this.dist; }
  leap() { if (this.jump === 0 && !(this.wai > 0)) { this.vj = 3.3; this.jump = .001; } }
  greet() { if (this.jump === 0) this.wai = 1.7; }
  /** want = {x, y ทิศบนแผนที่ (หน่วย), v ความเร็ว} */
  walk(dt, want, push) {
    const W = this.world, p = this.p; this.hit = false;
    if (this.wai > 0) { this.wai -= dt; if (want.v > .5 && this.wai < 1.1) this.wai = 0; else want = { x: 0, y: 0, v: 0 }; }
    if (want.v > 0) { const a = atan2(want.x, want.y), d = wrap(a - this.az); this.az = wrap(this.az + d * min(1, dt * (want.v > 3 ? 9 : 11))); const slow = max(.15, cos(d)); this.v += clamp(want.v * slow - this.v, -14 * dt, 9 * dt); } else this.v = max(0, this.v - 15 * dt);
    let nx = this.x, ny = this.y;
    if (this.v > .01) { const s = this.v * dt; [nx, ny] = W.move(this.x, this.y, sin(this.az) * s, cos(this.az) * s); this.hit = W.hit >= W.border || (W.hit >= 0 && !W.inPlay(this.x + sin(this.az) * 4, this.y + cos(this.az) * 4)); }
    if (push) { const [qx, qy] = push(nx, ny); if (qx !== nx || qy !== ny) [nx, ny] = W.move(nx, ny, qx - nx, qy - ny); }
    const mv = hypot(nx - this.x, ny - this.y); this.far += mv; this.x = nx; this.y = ny; const real = mv / max(dt, 1e-3); if (real < this.v * .6) this.v += (real - this.v) * min(1, dt * 8);
    const g = W.height(nx, ny); this.h += (g - this.h) * min(1, dt * 12);
    if (this.jump > 0 || this.vj > 0) { this.jump += this.vj * dt; this.vj -= 9.8 * dt; if (this.jump <= 0) { this.jump = this.vj = 0; this.onLand(); } }
    // ส่งให้ตัวละคร
    const a = p.phase; p.x = nx; p.z = -ny; p.y = this.h; p.g = g; p.a = model(this.az); p.v = this.jump > .05 ? min(this.v, 2) * .4 : this.v; p.jump = this.jump; p.wai += ((this.wai > .25 ? 1 : 0) - p.wai) * min(1, dt * 9);
    if (this.v > .4 && this.jump === 0) { if ((a < .5) !== (this.last < .5)) this.onStep(W.kind(nx, ny), this.v > 3.4); } this.last = a;
  }
  /** หันกล้องตามนิ้ว/เมาส์ แล้ววางกล้องหลังไหล่โดยไม่ทะลุกำแพง */
  camera(dt, L, ax, idle, follow = true) {
    this.yaw = wrap(this.yaw + L.dx); this.pitch = clamp(this.pitch - L.dy, -1.15, .62); this.dist = clamp(this.dist * Math.exp(L.zoom * .23), .5, 9);
    if (follow && ax.m > .2 && idle > .5) { const d = wrap(this.az - this.yaw); if (Math.abs(d) < 2.5) this.yaw = wrap(this.yaw + clamp(sin(d) * (1.5 + this.v * .12), -1.9, 1.9) * dt * min(1, (idle - .5) * 2)); if (idle > 1.4) this.pitch += (-.10 - this.pitch) * min(1, dt * .5); }
    const W = this.world, s = this.p.s; this.lift += (this.h + this.jump * .6 - this.lift) * min(1, dt * 14);
    const first = this.dist < .95, H = this.lift + (first ? 1.60 : 1.52) * s, c = cos(this.pitch), fx = sin(this.yaw) * c, fy = cos(this.yaw) * c, fz = sin(this.pitch);
    if (first) { this.d = 0; this.eye.x = this.x + sin(this.yaw) * .12; this.eye.y = this.y + cos(this.yaw) * .12; this.eye.h = H; }
    else {
      let k = this.side * clamp((this.dist - 1) / 2, 0, 1), tx = this.x + cos(this.yaw) * k, ty = this.y - sin(this.yaw) * k; if (k && (W.crosses(this.x, this.y, tx, ty) || W.blocked(tx, ty, .16))) { k = 0; tx = this.x; ty = this.y; }
      const D = this.dist, hx = tx - fx * D, hy = ty - fy * D, hh = H - fz * D; let t = W.sight(tx, ty, H, hx, hy, hh); if (t < 1) t = max(0, t - .28 / D);
      const low = W.height(hx, hy) < -.5 ? .02 : .22; if (hh < low + .1) t = min(t, max(.05, (H - low - .1) / max(.01, H - hh)));
      const w = max(.3, D * t); this.d += (w - this.d) * (w < this.d ? min(1, dt * 26) : min(1, dt * 3.2)); if (this.d > w + .6) this.d = w + .6;
      this.eye.x = tx - fx * this.d; this.eye.y = ty - fy * this.d; this.eye.h = H - fz * this.d;
    }
    this.p.hide = this.d < .75; this.eye.dx = fx; this.eye.dy = fy; this.eye.dz = fz; return this.eye;
  }
}
