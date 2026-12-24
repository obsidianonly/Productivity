// รวมการควบคุม: คีย์บอร์ด เมาส์ จอสัมผัส ให้เหลือ "ทิศเดิน" "หันกล้อง" และปุ่มมวย 6 ปุ่ม
const MOVE = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
const HIT = { KeyJ: 'p', KeyK: 'k', KeyL: 'n', Semicolon: 'e', KeyI: 'e', ShiftLeft: 'b', ShiftRight: 'b', Space: 'd', Numpad4: 'p', Numpad5: 'k', Numpad6: 'n', Numpad8: 'e', Numpad0: 'b' };
const ACT = { KeyF: 'use', Enter: 'use', KeyQ: 'swap', KeyM: 'map', KeyB: 'book', KeyC: 'me', KeyG: 'auto', KeyH: 'help', Escape: 'menu', KeyP: 'menu' }, { hypot, min, max } = Math;

export class Input {
  constructor({ stage, stick, knob, press, release, action }) {
    Object.assign(this, { stage, stick, knob, press, release, action }); this.on = false; this.keys = new Set(); this.speed = 1; this.dx = this.dy = 0; this.zoom = 0; this.sx = this.sy = 0; this.touch = matchMedia('(pointer: coarse)').matches; this.look = new Map(); this.pad = null; this.pinch = 0; this.tap = {}; this.dash = null; this.fight = () => false; this.lock = false;
    const typing = e => /INPUT|TEXTAREA|SELECT/.test(e.target?.tagName || '') && e.target.type !== 'range';
    addEventListener('keydown', e => {
      if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; const c = e.code, a = ACT[c]; if (a && !(c === 'Enter' && (e.target?.tagName === 'BUTTON' || !this.on))) { if (!e.repeat) this.action(a, e); if (this.on) e.preventDefault(); }
      if (!this.on) return; if (MOVE[c]) { if (!e.repeat) { const now = performance.now(); if (now - (this.tap[c] || 0) < 280) this.dash = c; this.tap[c] = now; } this.keys.add(c); e.preventDefault(); } if (c === 'KeyE') this.keys.add(c); if (HIT[c]) { e.preventDefault(); if (!e.repeat) this.hit(HIT[c], c); }
    });
    addEventListener('keyup', e => { const c = e.code; this.keys.delete(c); if (this.dash === c) this.dash = null; if (HIT[c]) this.free(HIT[c], c); }); addEventListener('blur', () => this.clear()); document.addEventListener('visibilitychange', () => this.clear());
    stage.addEventListener('contextmenu', e => e.preventDefault()); document.addEventListener('pointerlockchange', () => { this.lock = document.pointerLockElement === stage; }); document.addEventListener('mousemove', e => { if (this.lock && this.on) { this.dx += e.movementX * .0026 * this.speed; this.dy += e.movementY * .0026 * this.speed; } });
    stage.addEventListener('pointerdown', e => {
      if (!this.on) return; if (e.pointerType !== 'mouse') this.finger(); else { if (!this.lock && !this.noLock) try { const r = stage.requestPointerLock?.(); r?.catch?.(() => { this.noLock = true; }); } catch { this.noLock = true; } const b = e.button === 2 ? 'k' : e.button === 1 ? 'n' : 'p'; if (this.lock || this.fight()) { this.hit(b, 'm' + e.button); if (this.lock) return; } this.click = [e.clientX, e.clientY, b, this.fight()]; }
      try { stage.setPointerCapture(e.pointerId); } catch { /* นิ้วยกไปแล้ว */ } if (e.pointerType !== 'mouse' && !this.pad && e.clientX < innerWidth * .44 && e.clientY > innerHeight * .34) { this.pad = { id: e.pointerId, x: e.clientX, y: e.clientY }; this.place(e.clientX, e.clientY); this.move(e); return; } this.look.set(e.pointerId, [e.clientX, e.clientY]); this.pinch = 0;
    });
    stage.addEventListener('pointermove', e => {
      if (this.pad?.id === e.pointerId) { this.move(e); return; } const q = this.look.get(e.pointerId); if (!q || this.lock) return; const k = (e.pointerType === 'mouse' ? .0042 : .0062) * this.speed; if (this.look.size === 1) { this.dx += (e.clientX - q[0]) * k; this.dy += (e.clientY - q[1]) * k; } q[0] = e.clientX; q[1] = e.clientY;
      if (this.look.size === 2) { const [a, b] = [...this.look.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (this.pinch) this.zoom -= (d - this.pinch) * .012; this.pinch = d; }
    });
    const up = e => { if (this.pad?.id === e.pointerId) { this.pad = null; this.sx = this.sy = 0; this.place(); } if (e.type === 'pointerup' && this.click && e.pointerType === 'mouse') { const [x, y, b, f] = this.click; this.click = null; if (!f && hypot(e.clientX - x, e.clientY - y) < 5) { this.hit(b, 'c'); this.free(b, 'c'); } } for (const n of [0, 1, 2]) this.free(n === 2 ? 'k' : n ? 'n' : 'p', 'm' + n); this.look.delete(e.pointerId); this.pinch = 0; };
    for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) stage.addEventListener(n, up); stage.addEventListener('wheel', e => { if (!this.on) return; e.preventDefault(); this.zoom += Math.sign(e.deltaY) * min(1, Math.abs(e.deltaY) / 60) * .45; }, { passive: false });
  }
  finger() { if (!this.touch || !document.documentElement.classList.contains('touch')) { this.touch = true; document.documentElement.classList.add('touch'); } }
  hit(b, src) { (this.down ||= {})[src] = b; this.press(b); } free(b, src) { if (!this.down?.[src]) return; delete this.down[src]; if (!Object.values(this.down).includes(b)) this.release(b); }
  /** ผูกปุ่มบนจอ (มือถือ) กับปุ่มมวย */
  button(el, b) { const src = 't' + b; el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); this.finger(); try { el.setPointerCapture(e.pointerId); } catch { /* ไม่รองรับ */ } el.classList.add('hot'); if (this.on) this.hit(b, src); }); const up = () => { el.classList.remove('hot'); this.free(b, src); }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(n, up); el.addEventListener('contextmenu', e => e.preventDefault()); }
  clear() { this.keys.clear(); this.look.clear(); this.pad = null; this.dash = null; this.sx = this.sy = 0; this.place(); for (const src in this.down || {}) this.free(this.down[src], src); }
  leave() { this.clear(); if (this.lock) document.exitPointerLock?.(); }
  place(x, y) { const s = this.stick.style; this.knob.style.transform = ''; if (x === undefined) { s.left = s.top = s.bottom = ''; this.stick.classList.remove('hot', 'run'); return; } const r = this.stick.offsetWidth / 2; s.left = max(8, x - r) + 'px'; s.top = min(innerHeight - r * 2 - 8, y - r) + 'px'; s.bottom = 'auto'; this.pad.x = max(8, x - r) + r; this.pad.y = min(innerHeight - r * 2 - 8, y - r) + r; this.stick.classList.add('hot'); }
  move(e) { const R = 46, x = (e.clientX - this.pad.x) / R, y = (e.clientY - this.pad.y) / R, m = hypot(x, y), k = m > 1 ? 1 / m : 1; this.sx = x * k; this.sy = -y * k; this.far = m > 1.18; this.stick.classList.toggle('run', this.far); this.knob.style.transform = `translate(${x * k * R}px, ${y * k * R}px)`; }
  /** ทิศเดิน {x ขวา, y หน้า, m แรง, run} */
  axis() { let x = this.sx, y = this.sy; for (const k of this.keys) if (MOVE[k]) { x += MOVE[k][0]; y += MOVE[k][1]; } const m = hypot(x, y); if (!this.on || m < .14) return { x: 0, y: 0, m: 0, run: false }; return { x: x / m, y: y / m, m: min(1, m), run: this.keys.has('KeyE') || !!this.dash || !!this.pad && this.far }; }
  take() { const o = { dx: this.dx, dy: this.dy, zoom: this.zoom }; this.dx = this.dy = this.zoom = 0; return o; }
}
