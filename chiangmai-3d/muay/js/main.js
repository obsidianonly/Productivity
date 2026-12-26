// ประกอบเมือง ตัวละคร เรื่องราว ค่ายฝึก และหน้าจอเข้าเป็นเกม แล้วเดินนาฬิกา
import { Stage, LEVEL } from './stage.js';
import { Save } from './save.js';
import { Grow } from './grow.js';
import { Nav } from './nav.js';
import { Police, FINE } from './police.js';
import { Civil } from './civil.js';
import { Story } from './story.js';
import { Camp } from './train.js';
import { Tutor } from './tutor.js';
import { Input } from './input.js';
import { Sound } from './sound.js';
import { UI } from './ui.js';
import { FightMap } from './fmap.js';
import { Demo } from './demo.js';
import { feel } from './feel.js';
import { LEVEL as LEAD } from './beat.js';
import { SKILLS, SKILL, baseOf } from './moves.js';
import { EVERY, CAMP, STATION, WORDS, EATS, zoneAt } from './zones.js';
import { CITIES } from './where.js';
import { OUTFITS, heroTint } from './looks.js';
import { HEROES, fitOf } from './heroes.js';
import { wrap } from './anim.js';

const $ = id => document.getElementById(id), { sin, cos, hypot, min, max, atan2, round, ceil, random, PI } = Math, pick = a => a[Math.floor(random() * a.length)];
export const app = {};                                                         // ให้ชุดทดสอบเข้าถึงได้
const GATE = WORDS.gate.slice(0, 2), TURN = WORDS.gate[2], FACE = PI / 2 + TURN;      // หน้าแรก: ลานหน้าประตูท่าแพหรือริมทะเลใกล้นางเงือก (x, z) และทิศที่หันหน้า
/** จุดห่างจาก GATE (a, c) เมตร หมุนตามทิศของฉากหน้าแรก */
const spot = (a, c) => [GATE[0] + a * cos(TURN) + c * sin(TURN), GATE[1] + c * cos(TURN) - a * sin(TURN)];

/** เดาความแรงของเครื่องตอนเปิดครั้งแรก จากนั้นเกมปรับเองตามความลื่นจริง */
function guess(R) {
  const coarse = matchMedia('(pointer: coarse)').matches; let name = ''; try { const x = R.getExtension('WEBGL_debug_renderer_info'); name = R.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : R.RENDERER); } catch { /* ไม่บอกชื่อการ์ดจอ */ }
  if (/swiftshader|llvmpipe|basic render|software/i.test(name)) return 'low'; if (coarse) return (navigator.deviceMemory || 4) < 3 ? 'low' : 'mid'; return 'high';
}

export class Play {
  constructor(D, canvas, level, save) {
    const S = this.S = new Stage(D, canvas, level), t = save.s.set; this.save = save; this.mode = 'title'; this.t = 0; this.hold = 0; this.useT = 0; this.holyT = 0; this.holy = false; this.saveT = 0; this.tiredT = 0; this.prayed = -999; this.reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.grow = new Grow(save, S.lib); this.snd = new Sound(); this.snd.on = t.sound; this.snd.vol = t.vol; this.snd.mvol = t.music ? .7 : 0; this.ui = new UI({ S, save, grow: this.grow, snd: this.snd }); const ui = this.ui, say = (f, x, n) => ui.say(f, x, n);
    this.nav = S.brain.nav = new Nav(S); this.police = new Police(S, this.nav, say); this.civil = new Civil(S, this.nav, S.brain, say); const o = { S, nav: this.nav, grow: this.grow, save, police: this.police, say, ui, snd: this.snd }; this.story = new Story(o); this.camp = new Camp({ ...o, story: this.story }); this.apes = S.apes; S.extra = feel(S, this.snd); this.demo = new Demo(S, this.snd);
    this.input = new Input({ stage: canvas, stick: $('stick'), knob: $('stick').firstElementChild, press: b => this.press(b), release: b => S.H?.release(b), action: a => this.action(a) }); this.input.fight = () => S.H && (S.H.near < 9 || !!this.camp.run); this.tutor = new Tutor({ S, camp: this.camp, ui, story: this.story, grow: this.grow, save, input: this.input }); this.apes?.join({ ...o, story: this.story, camp: this.camp, tutor: this.tutor });
    this.wire(); this.sets();
  }
  get s() { return this.save.s; }

  // ---------------------------------------------------------------- ต่อสายทุกระบบ
  wire() {
    const { S, ui, grow, police, civil, story, camp, tutor, snd, demo } = this, F = S.F; ui.story = story; ui.demo = demo; demo.onKey = (k, n) => ui.demoKeys(k, n); ui.action = a => this.action(a); for (const b in ui.pads) this.input.button(ui.pads[b], b);
    ui.lockMenu = () => this.mode !== 'play' || this.hold > 0 || !$('done').hidden || story.boss?.s === 'intro' || this.apes?.staged; ui.onPause = on => { this.input.on = !on && this.mode === 'play'; if (on) { this.input.leave(); ui.close(); S.H.held.clear(); snd.set(snd.on); } else { S.canvas.focus?.(); } };
    ui.onDemo = (k, id) => { const s = this.s; demo.speed = ui.slowDemo && k === 'skill' ? .4 : 1; if (k === 'fit') demo.fit(s.who, heroTint(s.who, s.fit)); else if (k === 'study') { demo.speed = ui.slowDemo ? .4 : 1; demo.study(id.clip, id.cues, s.who, heroTint(s.who, s.fit)); } else demo.show(id, s.who, heroTint(s.who, s.fit)); }; demo.onStep = k => ui.tamra.tell(k); ui.onLook = () => this.look(); ui.onStart = fresh => this.start(fresh); ui.onSet = (k, v) => this.sets(k, v);
    ui.onTalk = on => { const H = S.H, h = F.hero; this.input.on = !on && this.mode === 'play'; this.input.leave(); if (on) { S.guide = null; H.free = false; H.dir.m = 0; h.arm(false); const q = camp.near(); if (q) { const a = atan2(h.x - q.f.x, h.z - q.f.z), s = a + 1.15, mx = (h.x + q.f.x) / 2, mz = (h.z + q.f.z) / 2, g = h.a.g; const b = a + .42, side = S.h < 520 ? 1.25 : 0; S.cam.shot = S.w > S.h && !side ? { x: mx + sin(s) * 2.9, y: g + 1.5, z: mz + cos(s) * 2.9, tx: mx, ty: g + 1.08, tz: mz, fov: 44, in: .6 } : { x: q.f.x + sin(b) * 2.35 + cos(b) * side, y: g + 1.42, z: q.f.z + cos(b) * 2.35 - sin(b) * side, tx: q.f.x + cos(b) * side, ty: g + (side ? 1.22 : .92), tz: q.f.z - sin(b) * side, fov: 50, in: .6 }; } } else if (!camp.run) { H.free = true; S.cam.shot = null; } };
    ui.onHold = on => { this.input.on = !on && this.mode === 'play'; if (on) this.input.leave(); this.S.H.free = !on && !camp.run; }; ui.onQuit = () => { if (camp.run && !camp.run.les) camp.stop(true); }; ui.onRide = (x, y, cost, go) => this.ride(x, y, cost, go); ui.onTravel = to => this.travel(to); ui.onWalk = (x, y) => this.walk(x, y); ui.canRide = () => police.stars ? 'หนีตำรวจให้พ้นก่อน' : this.apes?.busy || story.ev?.s === 'fight' || story.boss?.s === 'duel' || camp.run ? 'สู้ให้จบก่อน' : ''; ui.onWon = b => { if (b.pay.first) { const n = story.next(S.P.x, S.P.y); if (n) ui.note(`ย่านถัดไป ${n.th}`, 5); } };
    grow.on = (k, a, b) => { if (k === 'level') { snd.level(); ui.big(`เลเวล ${a}`, `แต้มพลัง +${2 * b} แต้มวิชา +${b}`, 'level'); const n = SKILLS.filter(q => q.lv <= a && q.lv > a - b).map(q => q.th); if (n.length) ui.note(`ปลดท่าใหม่ได้แล้ว: ${n.slice(0, 2).join(' ')}`, 5); } else if (k === 'learn') { const q = SKILLS.find(q => q.id === a); if (!ui.paused) ui.big(q.th, 'ได้ท่าใหม่แล้ว อ่านวิธีฝึกได้ในตำรา', 'level'); } else if (k === 'rank') ui.note(`${SKILLS.find(q => q.id === a).th} เลื่อนเป็นขั้น${['', 'ชำนาญ', 'แตกฉาน'][b]}แล้ว`, 5); };
    police.on = (k, a, b) => { if (k === 'stars') { ui.stars(a); if (a > (b || 0)) { snd.whistle(4, 0, true); ui.note(a === 1 ? 'ทำร้ายชาวบ้าน ตำรวจกำลังมา' : 'ตำรวจมาเพิ่มอีก', 4); this.s.fame = max(-100, this.s.fame - 3 * a); } } else if (k === 'clear') ui.stars(0); else if (k === 'escape') ui.note('หนีพ้นแล้ว อย่าทำอีก', 4); else if (k === 'whistle') snd.whistle(a, max(-.8, min(.8, b / (a + 3)))); };
    F.on((k, a, b, c, d) => {
      const h = F.hero, r = camp.run; if (!h) return; switch (k) {
        case 'hit': if (a === h) { ui.hurtT = min(1, .45 + d.dmg / 40); ui.comboN = 0; } else if (b === h) { ui.comboN++; ui.comboT = 1.7; if (!r) this.wrong(a, false); } break;
        case 'ko': if (a === h) { if (!r) this.defeat(); } else if (a.team === 'gang' && !r) { this.s.won.ko++; if (!a.boss) grow.gain(a.xp ?? round(7 + 3.4 * a.lv)); } else if (!r) this.wrong(a, true); break;
        case 'caught': this.caught(b); break; case 'skill': ui.call(a); break; case 'wind': ui.warn(a, c, d); break; case 'pair': if (a.foe && a.V === h) ui.call(SKILL[baseOf(a.id)], a.A); break; case 'beat': ui.mark(b, c, d); if (c === 3 && a.A === h && !r) this.s.won.fine++; break; case 'answer': ui.answer(c, d); if (!r && d > 1) this.s.won.fix++; break; case 'skillhit': { const p = a; if (d && p.skill && !p.counted && p.A === h) { p.counted = true; ui.comboN++; ui.comboT = 2.4; if (!r) grow.used(p.skill.id); } break; } case 'buff': if (!r) grow.used('tobmaphab'); ui.note('ใจมาเต็ม แรงเพิ่มชั่วคราว', 3); break;
        case 'cant': ui.note(b === 'will' ? `ใจสู้ไม่พอ ${a.th}ใช้ ${a.will}%` : b === 'heavy' ? `ตัวใหญ่เกินไป ${a.th}ใช้ไม่ได้` : b === 'beast' ? 'ลิงตัวเตี้ยและไวเกินไป ใช้หมัด เตะ เข่า ศอก' : `ยังออก${a.th}ไม่ได้`, 2.4); break; case 'tired': if (this.t - this.tiredT > 6) { this.tiredT = this.t; ui.note('ลมหายใจหมด ถอยพักหายใจก่อน', 2.4); } break;
        case 'window': if (!this.s.seen.win && !this.tutor.on) { this.s.seen.win = true; ui.note('ภาพช้าลงแล้ว กดปุ่มตามป้ายจากซ้ายไปขวา', 4); } break; case 'guardbreak': if (a === h) ui.note('การ์ดแตก ถอยก่อน', 2); break;
      }
    });
    addEventListener('keydown', e => { if (!$('talk').hidden) { const n = +e.key; if (e.code === 'Escape') { ui.close(); e.stopPropagation(); } else if (n > 0 && ui.opts[n - 1] && !ui.opts[n - 1].disabled) { e.preventDefault(); ui.opts[n - 1].click(); } } }, true);
  }
  /** ทำร้ายคนที่ไม่เกี่ยว */
  wrong(f, ko) {
    if (f.team === 'gang' || f.keep) return; const w = f.wrong = (f.wrong || 0) + 1; if (f.team === 'cop') { this.police.crime(ko ? 1 : .22); return; } if (f.civ) this.civil.onHit(f); this.police.lv = this.s.lv; this.police.crime(ko ? .5 : w === 1 ? .5 : .1); if (w === 1) { this.s.fame = max(-100, this.s.fame - 2); this.S.life.alarm(this.S.F.hero, 14); }
  }

  // ---------------------------------------------------------------- เข้าเมือง
  enter(x, z, yaw, k = 1) {
    const { S, grow } = this, s = this.s, h = S.enter({ model: S.cast.models[s.who], size: HEROES[s.who].size, tint: heroTint(s.who, s.fit), x, z, yaw, hp: 100, brk: 46, skills: { own: id => grow.own(id), rank: id => grow.rank(id) } }), H = S.H; h.a.g = h.a.floor = S.ground.height(x, z); grow.apply(h, H); h.hp = max(1, h.hpMax * k); h.sta = h.staMax; H.civil = y => { const p = this.civil.front(y); if (p) this.civil.turn(p); }; H.ban = b => { if (H.lesson) return H.lesson(b); if (this.holy) { this.ui.note(`${this.holy.th}ออกอาวุธไม่ได้`, 2); return true; } return false; }; S.cam.follow = s.set.follow; return h;
  }
  /** ภาพหน้าแรก: นักมวยสองคนหน้าประตูท่าแพ */
  title() {
    const { S, ui } = this, s = this.s, F = S.F, [x, z] = GATE; this.mode = 'title'; ui.title(true); this.input.on = false; for (const f of [...F.list]) if (f !== F.hero) F.remove(f); this.enter(x, z, FACE); S.H.free = false; S.warp(x, z, FACE); const o = HEROES[s.who].pal, p = this.pal = F.add({ team: 'folk', keep: true, model: S.cast.models[o], size: HEROES[o].size, tint: heroTint(o, this.other()), ...(([x, z]) => ({ x, z }))(spot(-1.35, -(HEROES[o].fit ? this.wide()[1] : 1.22))), yaw: FACE, hp: 99, stance: 'guard' }); p.safe = 1e9; this.shows = [[F.hero, .3], [p, 1.4]]; this.frameTitle();
  }
  /** แมวกับช้างหัวกว้าง: ถอยกล้องและแยกสองตัวให้ห่างขึ้น [ภาพที่จัดไว้, ระยะของเพื่อนไปทางขวา] */
  wide() { const { S } = this, w = S.w / S.h, V = (a, b, c, d, e, f, fov, at) => [this.from(a, b, c, d, e, f, fov), at]; return w > 1.05 && S.h < 520 ? V(4.3, 1.0, -1.9, -.3, .72, -2.0, 38, 1.30) : w > 1.05 ? V(4.5, 1.05, .56, -.3, 1.14, .66, 38, 1.74) : V(5.7, 1.3, -.30, 0, .33, -.46, 54, 1.46); }
  /** กล้องหน้าแรก: ตำแหน่ง (a, b, c) และจุดมอง (d, e, f) วัดจาก GATE */
  from(a, b, c, d, e, f, fov) { const g = this.S.F.hero.a.g, [x, z] = spot(a, c), [tx, tz] = spot(d, f); return { x, y: g + b, z, tx, ty: g + e, tz, fov, in: .01 }; }
  frameTitle() { const { S } = this, w = S.w / S.h; S.cam.shot = HEROES[this.s.who].fit ? this.wide()[0] : w > 1.05 && S.h < 520 ? this.from(4.1, 1.0, -1.9, -.3, .72, -2.0, 38) : w > 1.05 ? this.from(4.1, 1.02, .95, -.3, 1.26, 1.08, 38) : this.from(4.3, 1.3, .5, 0, .46, -.1, 54); S.cam.shot.cut = true; }
  shadow(dt) { for (const q of this.shows || []) { const f = q[0]; if ((q[1] -= dt) > 0 || f.s === 'show') continue; const c = q.last === 'x' ? pick(['ready', 'relax', 'ready']) : pick(['kickHigh', 'elbSpin', 'jab', 'hook', 'kneeR', 'kickMid', 'upper', 'stepL', 'stepR']); q.last = q.last === 'x' ? 'r' : 'x'; f.arm(true); f.act(c, 'show', { blend: .25 }); f.onEnd = e => { e.settle(.3); const at = f === this.pal ? spot(-1.5, -(f.a.fit ? this.wide()[1] : 1.55)) : GATE; f.a.slide(at[0] - f.x, at[1] - f.z, wrap(FACE - f.yaw), .5); }; q[1] = .5 + random() * 1.4; } }
  /** ชุดของเพื่อนบนหน้าแรก: ไม่ซ้ำสีกับตัวที่เลือก */
  other() { const f = this.s.fit; return f === 'daeng' ? 'kram' : f === 'kram' ? 'daeng' : HEROES[HEROES[this.s.who].pal].fit || 'kram'; }
  /** เปลี่ยนตัวหรือชุด */
  look() { const { S } = this, s = this.s, h = S.F.hero; if (this.mode === 'title') { if (h.a.model.name !== s.who) this.ui.fade(() => this.title(), 60); else { h.a.tint = heroTint(s.who, s.fit); this.pal.a.tint = heroTint(this.pal.a.model.name, this.other()); } return; } if (h.a.model.name !== s.who) { const k = h.hp / h.hpMax; this.enter(h.x, h.z, h.yaw, k); this.save.put(); } else h.a.tint = heroTint(s.who, s.fit); }
  start(fresh) {
    const { S, ui, story, police, civil, camp } = this; if (this.starting) return; this.starting = true; this.snd.start(); this.snd.set(this.snd.on); this.snd.gong(1); ui.fade(() => {
      this.starting = false; if (fresh) { const { who, fit } = this.s, f = this.save.wipe(); f.who = who; f.fit = OUTFITS.find(o => o.id === fit && !o.zone)?.lv === 1 ? fit : fitOf(who, 'daeng'); } const s = this.s, first = !s.started; ui.doneClose(); story.reset(); this.apes?.reset(); police.clear(false); civil.clear(); if (camp.run) camp.stop(false); if (this.pal) { S.F.remove(this.pal); this.pal = null; } this.shows = null; story.boss = story.ev = null; story.again = null; story.zone = null; S.guide = null; this.mode = 'play'; s.started = true; ui.title(false); const [cx, cz] = [CAMP.at[0], -CAMP.at[1]], at = !first && s.at ? S.free(s.at[0], s.at[1], .5) : null, p = at || S.free(cx + 5.5, cz + 10.5, .5) || [cx, cz + 6]; this.enter(p[0], p[1], at ? s.at[2] : atan2(cx - p[0], cz - p[1]), at ? s.hp : 1); S.warp(p[0], p[1], S.F.hero.yaw); S.cam.shot = null; S.cam.sw = 0; S.H.free = true; this.input.on = true; if (first || !s.seen.tutor) this.tutor.start(); else { this.tutor.end(true); story.stop = false; } ui.stars(0); this.save.put();
    }, 260);
  }

  // ---------------------------------------------------------------- ปุ่ม
  press(b) { const { S, ui, story } = this; if (this.mode !== 'play' || ui.busy) return; const q = story.boss; if (q?.s === 'intro') { if (q.t > 1) q.skip = true; return; } if (this.apes?.skip()) return; if (S.guide && b !== 'b' && b !== 'd' && story.ev?.s !== 'chase') S.guide = null; S.H.press(b); }
  action(a) {
    const { S, ui } = this; if (this.mode !== 'play') return; if (a === 'menu') { if (ui.paused) ui.shut(); else if ($('done').hidden && $('talk').hidden) ui.open(ui.tab === 'data' ? 'me' : ui.tab); return; } if ({ map: 1, book: 1, me: 1, help: 1 }[a]) { if (ui.paused && ui.tab === a) ui.shut(); else ui.open(a); return; } if (ui.busy) return;
    if (a === 'use') { if (this.ctx) this.ctx.act(); else this.wai(); } else if (a === 'swap') S.H.swap(); else if (a === 'auto') { if (S.guide) S.guide = null; else { const g = ui.goal; if (g?.x !== undefined) this.walk(g.x, g.y, true); } }
  }
  walk(x, y, follow = false) { const { S, ui } = this; if (this.camp.run) return; this.follow = follow; const p = S.free(x, -y, .5, 16) || [x, -y]; if (S.autoTo(p[0], -p[1])) { this.goTo = [x, y]; } else ui.note('หาทางเดินไปไม่ได้ ลองเดินเองดูก่อน'); }
  ride(x, y, cost, go) { const { S, ui, story } = this, s = this.s; if (s.money < cost || ui.canRide()) return; s.money -= cost; ui.fade(() => { if (story.ev || story.boss) story.reset(); this.apes?.reset(); this.civil.clear(); S.guide = null; const q = go && S.free(go[0], -go[1], .6, 6), p = q || S.free(x + 7, -y + 6, .6, 20) || S.free(x, -y, .6, 24) || [x, -y], a = go?.[2] * PI / 180; S.warp(p[0], p[1], q ? atan2(cos(a), -sin(a)) : atan2(x - p[0], -y - p[1])); story.wait = max(story.wait, 3); this.camp.folk(0); }, 300); this.snd.honk?.(3, 0); this.save.put(); }
  /** ย้ายไปอีกเมือง: จำที่ยืนไว้ บันทึก แล้วเปิดเกมใหม่ด้วยเมืองปลายทาง */
  travel(to) {
    const { S, ui, story, camp } = this, h = S.F.hero, s = this.s; if (this.gone || !Object.hasOwn(CITIES, to) || to === s.city || this.mode === 'play' && ui.canRide()) return; this.gone = true; if (this.mode === 'play' && h.alive && !camp.run && !this.tutor.on) { s.at = [round(h.x * 10) / 10, round(h.z * 10) / 10, round(h.yaw * 100) / 100]; s.hp = h.hp / h.hpMax; } void story;
    this.save.move(to); this.save.put(); this.input.on = false; $('veil').classList.add('on', 'trip'); $('veil').textContent = `กำลังไป${CITIES[to].full}`; setTimeout(() => { app.dead = true; const u = new URL(location.href); if (u.searchParams.has('city')) { u.searchParams.set('city', to); location.replace(u); } else location.reload(); }, 420);
  }
  /** ไหว้ทักทาย */
  wai() { const { S } = this, h = S.F.hero; if (h.s !== 'free' || S.H.near < 8) return; h.arm(false); S.H.calm = 0; h.act('wai', 'show', { blend: .25 }); h.onEnd = f => f.settle(.3); for (const p of [...S.life.near(h, 4.5)].slice(0, 3)) S.folk.feel?.(p, 'wai', 2.6, h); }

  // ---------------------------------------------------------------- สิ่งที่ทำได้ตรงนี้
  look4() {
    const { S, camp, police, story } = this, s = this.s, h = S.F.hero; if (this.mode !== 'play' || camp.run || h.s !== 'free' || !h.alive || this.tutor.on) return null; if (police.stars) { const c = police.cops.find(c => !c.off && c.alive && c.dist(h) < 4.5); return c ? { th: 'ยอมมอบตัว', sub: `ค่าปรับ ${FINE[police.stars]} บาท`, act: () => this.caught() } : null; } if (S.H.near < 9 || story.boss && story.boss.s !== 'beaten') return null; const q = camp.near(); if (q) return { th: `คุยกับ${q.k.th}`, act: () => camp.talk(q) };
    if (this.holy) return this.holy.pray && this.t - this.prayed > 90 ? { th: this.holy.pray[0], sub: this.holy.pray[1], act: () => { this.prayed = this.t; this.wai(); s.tired = max(0, s.tired - 12); h.hp = min(h.hpMax, h.hp + h.hpMax * .25); this.ui.note('ใจสงบ หายเหนื่อยขึ้น', 3); } } : null;
    for (const c of [...S.life.carts, ...EATS]) if (hypot(c.x - h.x, c.y + h.z) < 2.5) { const free = s.fame >= 60; if (h.hp > h.hpMax * .98 && s.tired < 8) return null; return { th: 'กินข้าว', sub: free ? 'แม่ค้าเลี้ยง ไม่คิดเงิน' : s.money < 30 ? '30 บาท เงินไม่พอ' : '30 บาท พลังเต็ม หายเหนื่อย', act: () => { if (!free && s.money < 30) return; if (!free) s.money -= 30; s.tired = max(0, s.tired - 40); this.ui.fade(() => { h.hp = h.hpMax; h.sta = h.staMax; }, 420); this.ui.note('อิ่มแล้ว พลังชีวิตเต็ม', 3); this.save.put(); } }; } return null;
  }

  // ---------------------------------------------------------------- แพ้ และโดนจับ
  home(x, z, yaw, k) { const { S, story, police, civil, ui } = this, h = S.F.hero; story.reset(); this.apes?.reset(); police.clear(false); civil.clear(); ui.bossBar(null); ui.stars(0); S.guide = null; S.F.peace = null; ui.staged = false; S.F.gap = null; S.F.pairs = []; S.F.later = []; S.F.beat.clear(); S.F.slowT = 0; S.F.scale = 1; S.cam.shot = null; const p = S.free(x, z, .6, 16) || [x, z]; h.onEnd = h.onUp = null; h.koLater = false; h.will = 0; h.brk = h.brkMax; h.safe = 1.5; S.H.held.clear(); S.H.cl = S.H.soon = S.H.wait = null; S.H.q = []; S.H.lock = null; h.hp = max(h.hpMax * k, 1); h.sta = h.staMax; S.warp(p[0], p[1], yaw); h.mode = 'calm'; S.H.free = true; this.camp.folk(0); }
  defeat() { if (this.hold > 0) return; const s = this.s, lost = min(100, round(s.money * .1)); this.hold = 3.1; this.S.guide = null; this.input.leave(); this.snd.play(0); s.won.lost++; this.story.fall(); const h0 = this.S.F.hero, at = [h0.x, h0.z], z = zoneAt(at[0], -at[1]), far = hypot(at[0] - CAMP.at[0], at[1] + CAMP.at[1]) > 110; this.after = () => { this.ui.lose('แพ้ยกนี้', ['ชาวบ้านช่วยหามกลับมาที่ค่าย', lost ? `เสียค่ายา ${lost} บาท` : 'ครูไม่คิดค่ายา', 'ลองอัปค่าพลัง ฝึกท่าเพิ่ม หรือปรับความยากในหน้าตั้งค่า'], () => {}, 'ลุกขึ้นที่ค่าย', far ? [`นั่ง${WORDS.ride}กลับไป${z.th}`, () => this.back(at)] : null); this.home(CAMP.at[0] + 2, -CAMP.at[1] + 5, PI, .7); this.S.H.free = false; s.money -= lost; this.save.put(); }; }
  /** กลับไปใกล้จุดที่แพ้ (ลุงรถแดงไปส่งฟรี) */
  back(at) { this.ui.fade(() => { const p = this.nav.spot(at[0], at[1], 16, 40, { r: .8 }) || at; this.home(p[0], p[1], atan2(at[0] - p[0], at[1] - p[1]), this.s.set.hard === 'hard' ? .8 : 1); this.save.put(); }, 300); }
  /** ตำรวจคว้าตัวได้: ตัวเอกยกมือไหว้ยอมแต่โดยดี */
  yield(c) {
    const { S, ui } = this, F = S.F, h = F.hero; S.H.free = false; S.H.held.clear(); S.H.dir.m = 0; F.peace = true; F.gap = null; h.want.x = h.want.z = 0; ui.staged = true; if (!c || h.s === 'pair' || h.s === 'down' || h.s === 'ko') return; const yaw = atan2(c.x - h.x, c.z - h.z), g = h.a.g, mx = (h.x + c.x) / 2, mz = (h.z + c.z) / 2; let best = null, bs = -1; for (const s of [1, -1]) for (const k of [1.25, .8, 1.7]) { const t = yaw + s * k, e = S.world.sight(mx, -mz, g + 1.3, mx + sin(t) * 3.1, -(mz + cos(t) * 3.1), g + 1.5); if (e > bs + .05) { bs = e; best = t; } }
    h.arm(false); h.act('wai', 'show', { blend: .22 }); h.a.slide(0, 0, atan2(sin(yaw - h.yaw), cos(yaw - h.yaw)), .3); h.onEnd = f => f.settle(.3); h.lookAt(c); c.lookAt(h); ui.say(c, 'ไปคุยกันที่โรงพัก', 2); S.cam.shot = { x: mx + sin(best) * 2.9, y: g + 1.42, z: mz + cos(best) * 2.9, tx: mx, ty: g + 1.18, tz: mz, fov: 40, in: .35 };
  }
  caught(c) { if (this.hold > 0 || !this.police.stars) return; const s = this.s, n = this.police.stars, fine = FINE[n], pay = min(s.money, fine); this.hold = 2.1; this.S.guide = null; this.input.leave(); this.yield(c || this.police.cops.filter(q => !q.off && q.alive).sort((a, b) => a.dist(this.S.F.hero) - b.dist(this.S.F.hero))[0]); s.won.caught++; this.after = () => { this.home(STATION.at[0], -STATION.at[1], 0, max(.4, this.S.F.hero.hp / this.S.F.hero.hpMax)); s.money -= pay; s.fame = max(-100, s.fame - 4 * n); if (pay < fine) s.tired = min(100, s.tired + 25); this.police.grace = 5; this.ui.lose('โดนตำรวจจับ', [`เสียค่าปรับ ${pay} บาท`, ...(pay < fine ? ['เงินไม่พอ กวาดลานโรงพักชดใช้จนเหนื่อย'] : []), 'ชกแต่คนที่รังแกชาวบ้าน จะได้ไม่ต้องกลับมาอีก'], () => {}, 'ออกจากโรงพัก'); this.save.put(); }; }

  // ---------------------------------------------------------------- ตั้งค่า
  sets(k, v) { const t = this.s.set, S = this.S; S.cam.calm = this.reduce ? .15 : t.shake ? 1 : 0; S.cam.follow = t.follow; S.F.noslow = !t.slow; S.F.beat.on = t.beat; S.F.beat.lv = LEAD[t.hard]; this.input.speed = t.speed; this.snd.vol = t.vol; this.snd.mvol = t.music ? .7 : 0; if (k === 'sound' || k === 'vol') { this.snd.start(); this.snd.set(t.sound); } if (k === 'hard' && S.F.hero) this.grow.apply(); if (k === 'q') { const q = v === 'auto' ? this.auto : v; if (q !== S.level) S.quality(q); } }

  // ---------------------------------------------------------------- หนึ่งก้าว
  /** เดินเอง: อ้อมรถที่ขวางอยู่ */
  round(D, len, dt) { const h = this.S.F.hero, q = this.S.life.skirt(h.x, h.z, D.x, D.z, len, this.sk ||= {}, dt); if (q) { D.x = q[0]; D.z = q[1]; } }
  steer(dt) {
    const { S, input, ui } = this, H = S.H, h = S.F.hero, a = input.axis(), D = H.dir, y = S.cam.dir ?? S.cam.yaw; if (a.m > .3 && S.guide) S.guide = null; if (S.guide && (S.H.near < 7 || this.camp.run || h.s === 'down')) { S.guide = null; if (S.H.near < 7) ui.note('เจอศัตรู หยุดเดินเอง', 2); }
    const T = this.story.ev?.s === 'chase' ? this.story.ev.thief : null; if (S.guide && this.goTo && ui.goal?.x !== undefined && hypot(ui.goal.x - this.goTo[0], ui.goal.y - this.goTo[1]) > (T ? 5 : 14) && this.follow) this.walk(ui.goal.x, ui.goal.y, true);
    if (S.guide && T?.alive && this.follow) { const q = T.dist(h); if ((this.opT = (this.opT || 0) - dt) <= 0) { this.opT = .2; this.op = q < 16 && S.world.open([h.x, -h.z], [T.x, -T.z], .28); } if (q < (T.s === 'free' ? 1.25 : 2.1)) { D.m = 0; H.run = this.dash = false; return; } if (this.op) { D.x = (T.x - h.x) / (q || 1); D.z = (T.z - h.z) / (q || 1); D.m = 1; this.round(D, q, dt); this.dash = q > 1.7 && h.sta > (this.dash ? 4 : 25); H.run = this.dash; return; } }
    if (S.guide && this.goTo && hypot(this.goTo[0] - S.P.x, this.goTo[1] - S.P.y) < 2.3) { S.guide = null; } if (S.guide) { const P = S.P, d = S.guide.step(P.x, P.y, dt, max(1.2, hypot(h.vx, h.vz))); if (!d) { if (S.guide.fail) ui.note('ไปต่อเองไม่ได้ เดินต่อด้วยตัวเองนะ', 3); S.guide = null; D.m = 0; H.run = false; } else { D.x = d[0]; D.z = -d[1]; D.m = 1; this.round(D, 3.4, dt); S.life.ease(S.guide, dt); const far = hypot(this.goTo[0] - P.x, this.goTo[1] - P.y) > (T ? 3 : 24); this.dash = far && (this.dash ? h.sta > (T ? 4 : 12) : h.sta > h.staMax * (T ? .3 : .7)); H.run = this.dash; } return; }
    D.x = sin(y) * a.y - cos(y) * a.x; D.z = cos(y) * a.y + sin(y) * a.x; D.m = a.m; H.run = a.run && a.m > .3;
  }
  step(rdt, draw = true) {
    const { S, ui, story, police, civil, camp, tutor, input } = this, s = this.s, F = S.F, h = F.hero; this.t += rdt; if (ui.paused) { const w = ui.win(); if (w) { this.demo.tick(rdt); if (draw) this.demo.render(w); } this.still = true; return; } const L = input.take(); if (this.still) { this.still = false; S.dirty = true; }
    if (this.mode === 'title') { this.shadow(rdt); S.H.dir.m = 0; if (this.reduce) L.dx = 0; S.tick(rdt, { dx: 0, dy: 0, zoom: 0 }); if (draw) S.render(); return; }
    this.steer(rdt); S.tick(rdt, L); const dt = F.dt; this.nav.tick(dt); police.update(dt); civil.update(dt); story.update(dt, rdt); camp.update(dt, rdt); tutor.update(dt); this.apes?.update(dt, rdt); const g = ui.goal = camp.goal || tutor.goal || this.apes?.goal || (police.stars ? { kind: 'run', th: 'หนีตำรวจให้พ้นสายตา', sub: police.hide > 0 ? `อีก ${ceil(max(0, police.need - police.hide))} วินาที` : 'หลบเข้าซอย' } : camp.run ? null : story.goal); if (!g && S.guide && !this.goTo) S.guide = null;
    if ((this.holyT -= dt) < 0) { this.holyT = .3; const was = this.holy; this.holy = S.holy(h.x, h.z); if (this.holy && !was && S.H.near < 14) ui.note(this.holy.th === 'ในเขตวัด' ? 'เข้าเขตวัด งดออกอาวุธ' : `${this.holy.th} งดออกอาวุธ`, 3); } S.brain.quiet = this.holy || camp.run?.id === 'spar' && camp.run.t < 0; if ((this.useT -= rdt) < 0) { this.useT = .15; this.ctx = ui.busy ? null : this.look4(); ui.prompt(this.ctx); }
    if (h.alive && S.H.near > 14 && !camp.run && !police.stars) { h.hp = min(h.hpMax, h.hp + h.hpMax * .02 * dt); } s.tired = max(0, s.tired - dt * .035); if (h.hp < h.hpMax * .28 && h.alive && (this.beat = (this.beat || 0) - rdt) < 0) { this.beat = .95; this.snd.heart(); }
    if (this.hold > 0 && (this.hold -= rdt) <= 0) { const f = this.after; this.after = null; ui.fade(f, 320); } if ((this.saveT -= rdt) < 0) { this.saveT = 6; if (h.alive && !camp.run && !this.hold && !tutor.on && !this.gone) { s.at = [round(h.x * 10) / 10, round(h.z * 10) / 10, round(h.yaw * 100) / 100]; s.hp = h.hp / h.hpMax; } this.save.put(); }
    ui.frame(rdt); if (draw) S.render();
  }
}

export async function boot(D, show) {
  const save = new Save(SKILLS.map(s => s.id), EVERY.map(z => z.id), OUTFITS.map(o => o.id)); save.load(); const hot = window.claude?.hot; await new Promise(go => { const start = o => { if (o?.v) save.take(o); go(); }; hot?.ready ? hot.ready(start) : start(hot?.data); setTimeout(go, 1500); }); hot?.snapshot?.(() => save.s);
  const canvas = $('view'), c = document.createElement('canvas'), g = c.getContext('webgl2'), best = guess(g); g.getExtension('WEBGL_lose_context')?.loseContext(); const q = save.s.set.q, play = app.play = new Play(D, canvas, LEVEL[q] ? q : best, save), { S, ui, snd } = play; play.auto = best; S.resize(); play.enter(...GATE, FACE); await S.build(k => show('กำลังก่อตึก', .84 + .14 * k));
  const css = getComputedStyle(document.documentElement), ink = Object.fromEntries(['red', 'blue', 'gold'].map(k => [k, css.getPropertyValue('--' + k).trim()])); ui.map = new FightMap({ ...S.data, info: S.city.info, roads: S.roads, css: ink }, save, play.story); if (play.input.touch) document.documentElement.classList.add('touch');
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); app.dead = true; dispatchEvent(new Event('game-lost')); }); new ResizeObserver(() => { S.resize(); if (play.ui?.d) play.ui.room(); if (play.mode === 'title') play.frameTitle(); ui.drawMap(); }).observe($('stage')); document.addEventListener('visibilitychange', () => { if (document.hidden) { save.put(); snd.ctx?.suspend?.().catch(() => {}); } else if (snd.on) snd.ctx?.resume?.().catch(() => {}); }); addEventListener('pagehide', () => save.put());
  play.title(); play.step(1 / 60); show('', 1); ui.ready(); let last = performance.now(), warm = 0, ear = 0, around = null;
  const loop = now => {
    if (app.dead) return; requestAnimationFrame(loop); const ms = now - last; last = now; if (app.hold) { warm = 0; return; } const dt = min(.25, max(.001, ms / 1000)); let t = dt; for (; t > .05; t -= .05) play.step(.05, false); play.step(t); warm++;                   // เครื่องช้า: คำนวณหลายก้าวต่อหนึ่งภาพ เวลาในเกมจึงเดินเท่าเดิม
    if (save.s.set.q === 'auto' && warm > 60 && ms < 400 && !ui.paused) S.adapt(ms); if ((ear -= dt) < 0) { ear = .25; around = S.around(); } const C = S.C; if (around) snd.update(dt, { ...around, cars: S.life.cars, x: C.x, y: C.y, rx: C.fy, ry: -C.fx });
  }; requestAnimationFrame(loop);
}
