// ประกอบเกมกับหน้าจอ และเดินนาฬิกาของเกม
import { Game, LEVEL } from './game.js';
import { Input } from './input.js';
import { Quest } from './quest.js';
import { CityMap } from './map.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { undelta } from './buf.js';

const $ = id => document.getElementById(id);
export const app = {};                                                         // ให้ชุดทดสอบเข้าถึงได้

/** เดาความแรงของเครื่องตอนเปิดครั้งแรก จากนั้นเกมปรับเองตามความลื่นจริง */
function guess(R) {
  const coarse = matchMedia('(pointer: coarse)').matches; let name = ''; try { const x = R.getExtension('WEBGL_debug_renderer_info'); name = R.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : R.RENDERER); } catch { /* ไม่บอกชื่อการ์ดจอ */ }
  if (/swiftshader|llvmpipe|basic render|software/i.test(name)) return 'low'; if (coarse) return (navigator.deviceMemory || 4) < 3 ? 'low' : 'mid'; return 'high';
}

export async function boot(D, show) {
  const quest = new Quest(D['data/places.json'], D['data/wats.json'], undelta); quest.load();
  const hot = window.claude?.hot; await new Promise(go => { const start = o => { quest.merge(o); go(); }; hot?.ready ? hot.ready(start) : start(hot?.data ?? {}); setTimeout(go, 1500); }); hot?.snapshot?.(() => quest.s);
  const canvas = $('view'), set = quest.s.set; let level = LEVEL[set.q] ? set.q : null;
  if (!level) { const c = document.createElement('canvas'), g = c.getContext('webgl2'); level = guess(g); g.getExtension('WEBGL_lose_context')?.loseContext(); }
  const game = app.game = new Game(D, canvas, level, set.who); game.still = matchMedia('(prefers-reduced-motion: reduce)').matches; game.follow = set.follow !== false; game.resize();
  await game.build(k => show('กำลังก่อตึก', .72 + .25 * k));
  const css = getComputedStyle(document.documentElement), ink = { red: css.getPropertyValue('--red').trim(), gold: css.getPropertyValue('--gold').trim() };
  const map = new CityMap({ ...game.data, info: game.city.info, roads: game.roads, quest, css: ink }), sound = new Sound(); sound.on = set.sound !== false; sound.vol = set.vol ?? .8;
  const ui = app.ui = new UI({ game, quest, map, sound }), input = app.input = new Input({ stage: canvas, stick: $('stick'), knob: $('stick').firstElementChild, action: a => ui.action(a) }); input.speed = set.speed ?? 1; ui.input = input; app.quest = quest; app.sound = sound;
  if (input.touch) document.documentElement.classList.add('touch');
  game.P.onStep = (k, run) => sound.step(k, run); game.P.onLand = () => sound.land(); game.birds.flap = n => sound.flap(n); game.life.honk = c => { const C = game.C, dx = c.x - C.x, dy = c.y - C.y, d = Math.hypot(dx, dy); sound.honk(d, Math.max(-.8, Math.min(.8, (dx * C.fy - dy * C.fx) / (d + 4)))); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); app.dead = true; dispatchEvent(new Event('game-lost')); });
  new ResizeObserver(() => { game.resize(); ui.layout(); }).observe($('stage'));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { quest.save(); sound.ctx?.suspend?.().catch(() => {}); } else if (sound.on) sound.ctx?.resume?.().catch(() => {}); }); addEventListener('pagehide', () => quest.save());
  ui.layout(); app.step = (dt, draw = true) => { game.tick(dt, input); if (draw) game.render(); ui.frame(dt); }; app.step(1 / 60); show('', 1); ui.ready();

  let last = performance.now(), warm = 0, ear = 0, around = null;
  const loop = now => {
    if (app.dead) return; requestAnimationFrame(loop); const ms = now - last; last = now; if (app.hold || (ui.paused && game.mode === 'play')) { warm = 0; return; }
    const dt = Math.min(.25, Math.max(.001, ms / 1000)); let t = dt; for (; t > .05; t -= .05) app.step(.05, false); app.step(t); warm++;   // เครื่องช้า: คำนวณหลายก้าวต่อหนึ่งภาพ ตัวละครจึงเดินเร็วเท่าเดิม
    if (!LEVEL[set.q] && warm > 45 && ms < 400) game.adapt(ms);
    if ((ear -= dt) < 0) { ear = .25; around = game.around(); } const C = game.C; if (around) sound.update(dt, { ...around, cars: game.life.cars, x: C.x, y: C.y, rx: C.fy, ry: -C.fx });
  };
  requestAnimationFrame(loop);
}
