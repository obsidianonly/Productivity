// รวมการควบคุมจากคีย์บอร์ด เมาส์ และนิ้ว ให้เหลือแค่ "ทิศเดิน" กับ "การหันกล้อง"
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const ACT = { Space: 'jump', KeyE: 'act', Enter: 'act', KeyM: 'map', KeyB: 'book', KeyV: 'eye', KeyG: 'auto', KeyH: 'help', Escape: 'menu' };

export class Input {
  constructor({ stage, stick, knob, action }) {
    Object.assign(this, { stage, stick, knob, action }); this.on = false; this.keys = new Set(); this.run = false; this.speed = 1;
    this.dx = this.dy = 0; this.zoom = 0; this.sx = this.sy = 0; this.touch = matchMedia('(pointer: coarse)').matches; this.idle = 9; this.look = new Map(); this.pad = null; this.pinch = 0;
    const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') && e.target.type !== 'range';
    addEventListener('keydown', e => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (ACT[e.code] && !(e.code === 'Enter' && e.target?.tagName === 'BUTTON') && !(e.code === 'Space' && !this.on)) { if (!e.repeat) this.action(ACT[e.code], e); if (this.on && (e.code === 'Space' || e.code === 'Enter')) e.preventDefault(); }
      if (!this.on) return;
      if (MOVE[e.code]) { this.keys.add(e.code); e.preventDefault(); }
      if (e.key === 'Shift') this.keys.add('Shift');
    });
    addEventListener('keyup', e => { this.keys.delete(e.code); if (e.key === 'Shift') this.keys.delete('Shift'); });
    addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => this.clear());
    stage.addEventListener('contextmenu', e => e.preventDefault());
    stage.addEventListener('pointerdown', e => {
      if (!this.on) return; if (e.pointerType !== 'mouse') { this.touch = true; document.documentElement.classList.add('touch'); }
      try { stage.setPointerCapture(e.pointerId); } catch { /* นิ้วยกไปแล้ว */ }
      if (e.pointerType !== 'mouse' && !this.pad && e.clientX < innerWidth * .46 && e.clientY > innerHeight * .42) { this.pad = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.place(e.clientX, e.clientY); this.move(e); return; }
      this.look.set(e.pointerId, [e.clientX, e.clientY]); this.pinch = 0; stage.classList.add('drag');
    });
    stage.addEventListener('pointermove', e => {
      if (this.pad?.id === e.pointerId) { this.move(e); return; }
      const q = this.look.get(e.pointerId); if (!q) return;
      const k = (e.pointerType === 'mouse' ? .0042 : .0058) * this.speed;
      if (this.look.size === 1) { this.dx += (e.clientX - q[0]) * k; this.dy += (e.clientY - q[1]) * k; this.idle = 0; }
      q[0] = e.clientX; q[1] = e.clientY;
      if (this.look.size === 2) { const [a, b] = [...this.look.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (this.pinch) this.zoom -= (d - this.pinch) * .012; this.pinch = d; }
    });
    const up = e => { if (this.pad?.id === e.pointerId) { this.pad = null; this.sx = this.sy = 0; this.place(); } this.look.delete(e.pointerId); this.pinch = 0; if (!this.look.size) stage.classList.remove('drag'); };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, up);
    stage.addEventListener('wheel', e => { if (!this.on) return; e.preventDefault(); this.zoom += Math.sign(e.deltaY) * Math.min(1, Math.abs(e.deltaY) / 60) * .45; }, { passive: false });
  }
  clear() { this.keys.clear(); this.look.clear(); this.pad = null; this.sx = this.sy = 0; this.place(); }
  /** ย้ายฐานจอยไปใต้นิ้ว (ไม่ส่งค่า = กลับที่เดิม) */
  place(x, y) { const s = this.stick.style; this.knob.style.transform = ''; if (x === undefined) { s.left = s.top = s.bottom = ''; this.stick.classList.remove('hot'); return; } const r = this.stick.offsetWidth / 2; s.left = Math.max(8, x - r) + 'px'; s.top = Math.min(innerHeight - r * 2 - 8, y - r) + 'px'; s.bottom = 'auto'; this.pad.x = Math.max(8, x - r) + r; this.pad.y = Math.min(innerHeight - r * 2 - 8, y - r) + r; this.stick.classList.add('hot'); }
  move(e) { const R = 46, x = (e.clientX - this.pad.x) / R, y = (e.clientY - this.pad.y) / R, m = Math.hypot(x, y), k = m > 1 ? 1 / m : 1; this.sx = x * k; this.sy = -y * k; this.knob.style.transform = `translate(${x * k * R}px, ${y * k * R}px)`; }
  /** ทิศเดินตอนนี้ {x ขวา, y หน้า, m แรง 0-1, run} */
  axis() {
    let x = this.sx, y = this.sy; for (const k of this.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; }
    const m = Math.hypot(x, y); if (!this.on || m < .12) return { x: 0, y: 0, m: 0, run: false };
    const k = Math.min(1, m); return { x: x / m, y: y / m, m: k, run: this.run !== this.keys.has('Shift') };
  }
  take() { const o = { dx: this.dx, dy: this.dy, zoom: this.zoom }; this.dx = this.dy = this.zoom = 0; return o; }
}
