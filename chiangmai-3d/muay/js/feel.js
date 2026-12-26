// เชื่อมเหตุการณ์ในการต่อสู้เข้ากับกล้อง เอฟเฟกต์ และเสียง ให้รู้สึกถึงแรงปะทะ
import { HEROES } from './heroes.js';
const { min, max, hypot, random } = Math;
export function feel(S, snd) {
  const { F, fx, cam } = S, where = f => { const h = F.hero, C = S.C, dx = f.x - h.x, dy = -(f.z - h.z), d = hypot(dx, dy); return [d, (dx * C.fy - dy * C.fx) / (d + 3)]; }, tone = f => f.pitch || (f.pitch = (HEROES[f.a.model.name]?.voice || (/wom|kruF|boss5/.test(f.a.model.name) ? 215 : f.giant ? 92 : 132)) * (.94 + random() * .14));
  F.on((k, a, b, c, d, e) => {
    const H = F.hero; switch (k) {
      case 'hit': { const w = min(1, d.dmg / 17 + (d.big ? .15 : 0)), q = where(a), me = b === H || a === H; fx.hit(d.P, d.x, d.z, w); snd.hit(w, /^elb/.test(c.b) ? 'elbow' : c.k === 'stick' ? 'stick' : c.k, q[0], q[1]); if (me) cam.shake(.007 + w * w * .045 + (a === H ? .012 : 0)); if (a.beast) { if (random() < .45 + w * .5) snd.ape(w > .55 && random() < .5 ? 'scream' : 'yelp', q[0], q[1], a.boss); } else if (random() < .35 + w * .6) snd.ouch(tone(a), q[0], q[1], w); if (a === H && navigator.vibrate) navigator.vibrate(18 + w * 30 | 0); break; }
      case 'block': { const q = where(a); fx.hit(d, 0, 0, .25, 'block'); snd.block(q[0], q[1]); if (a === H) cam.shake(.010); break; }
      case 'parry': fx.hit(d, 0, 0, .55, 'parry'); snd.parry(); cam.shake(.012); break;
      case 'window': snd.focus(a.fine); break;
      case 'swing': snd.whoosh({ p: .25, k: .75, n: .5, e: .4 }[c] || .4); if (random() < .4) snd.kiai(tone(a)); break;
      case 'tell': { const q = where(a); if (a.beast && random() < .5) snd.ape(a.boss ? 'grunt' : 'bark', q[0], q[1], a.boss); if (q[0] < 6) { fx.tell(a, b, d / a.a.rate); snd.tell(b); setTimeout(() => { if (a.s === 'atk') snd.whoosh(.55, q[0], q[1]); }, max(0, d - .12) * 1000 / max(.2, F.scale)); } break; }
      case 'wind': fx.tell(a, d, e); snd.wind(d); snd.kiai(tone(a)); break;
      case 'pair': if (a.foe && a.V === H) { snd.skill(); snd.kiai(tone(a.A), true); cam.skill(a, S.crowd?.length ? S.F.list.concat(S.crowd) : S.F.list); } break;
      case 'beat': snd.beat(c); if (c === 3) { cam.shake(.024); if (navigator.vibrate) navigator.vibrate(26); } break;
      case 'answer': if (d > 1) { snd.parry(); snd.answer(d); cam.shake(.03 + .015 * d); fx.dust(a.x, a.a.g, a.z, 5, 1.1, .12); } break;
      case 'skill': snd.skill(); snd.kiai(tone(H), true); cam.skill(c || { A: H, V: null }, S.crowd?.length ? S.F.list.concat(S.crowd) : S.F.list); break;
      case 'skillhit': if (d) { cam.shake(.055); fx.dust(c[0], c[1], c[2], 4, 1.4, .12); snd.crowd(S.crowd?.length || S.watchers || 0); for (const q of S.crowd || []) if (!q.back && random() < .55) { S.folk.feel(q, random() < .5 ? 'cheer' : 'clap', 1.6 + random()); q.mood.see = H; } } break;
      case 'guardbreak': { const q = where(a); snd.hit(.8, 'stick', ...q); fx.hit(c, 0, 0, .9, 'parry'); break; }
      case 'dodge': snd.scuff(); snd.whoosh(.15); fx.dust(a.x, a.a.g, a.z, 3, .7, .09); break;
      case 'slap': snd.hit(.18, 'punch'); break; case 'clinch': snd.block(0, 0); break; case 'tired': snd.bad(); break;
      case 'ko': if (a !== H && a.team === 'gang') { const left = F.list.some(f => f !== a && f.team === 'gang' && f.aware && f.alive && f.dist(H) < 14); if (!left) { F.slow(.28, .95); cam.shake(.03); } } else if (a === H) F.slow(.3, 1.3); break;
    }
  });
  const T = new Map();
  /** ทุกเฟรม: ล้มกระแทกพื้น และฝีเท้า */
  return dt => {
    for (const f of F.list) {
      let m = T.get(f); if (!m) T.set(f, m = { y: 9, on: [1, 1], t: 0 }); if (!f.vis) continue; const a = f.a, p = a.body.p, y = (p[1] - a.g) / a.sc, q = where(f); m.t -= dt;
      if (y < .30 && m.y >= .30 && m.t <= 0 && ['down', 'ko', 'pair'].includes(f.s)) { m.t = .8; const w = f.giant ? 1.35 : f.beast ? .55 : 1; fx.slam(p[0], a.g, p[2], w); snd.thud(w, q[0], q[1]); if (q[0] < 9) cam.shake(.030 * w * (1 - q[0] / 12)); } m.y = y;
      const v = hypot(f.vx, f.vz); if (a.lod < 2 && q[0] < 16) for (let i = 0; i < 2; i++) { const o = a.feet[i], on = o.on && !o.lift ? 1 : 0, toe = (i ? 21 : 17) * 3; if (on && !m.on[i] && y > .5) { const run = v > 2.8; if (v > .8 || f === F.hero) snd.foot(S.world.kind(f.x, -f.z), run ? 1 : v > .8 ? .55 : .25, q[1], q[0]); if (run) fx.dust(p[toe], a.g, p[toe + 2], 2, .5, .07, -f.vx * .1, -f.vz * .1); } m.on[i] = on; }
    }
    if (T.size > F.list.length + 12) for (const f of T.keys()) if (f.out) T.delete(f);
  };
}
