// ข้อมูลท่าทั้งหมด: ท่าพื้นฐาน ท่าศัตรู และ 43 ท่าพิเศษ (แม่ไม้ 15 ลูกไม้ 15 ท่าเสริม 13)
// ปุ่ม: p ชก  k เตะ  n เข่า  e ศอก  b ป้องกัน  d หลบ
export const BTN = { p: 'ชก', k: 'เตะ', n: 'เข่า', e: 'ศอก', b: 'ป้องกัน', d: 'หลบ' };

// dmg ความแรง, brk แรงทำให้เสียหลัก, cost ลมหายใจ, cut ต่อท่าถัดไปได้เมื่อ (วินาที), out เดินต่อได้เมื่อ
export const BASIC = {
  jab: { th: 'หมัดแย็บ', s: 'punch', dmg: 4, brk: 5, cost: 3, cut: .23, out: .34 },
  cross: { th: 'หมัดตรง', s: 'punch', dmg: 7, brk: 8, cost: 4, cut: .29, out: .44 },
  hook: { th: 'หมัดเหวี่ยง', s: 'punch', dmg: 8, brk: 10, cost: 5, cut: .33, out: .48 },
  upper: { th: 'หมัดเสย', s: 'punch', dmg: 10, brk: 15, cost: 6, cut: .42, out: .54 },
  kickLow: { th: 'เตะล่าง', s: 'kick', dmg: 7, brk: 9, cost: 6, cut: .48, out: .66 },
  kickMid: { th: 'เตะกลาง', s: 'kick', dmg: 10, brk: 13, cost: 8, cut: .56, out: .77 },
  kickLeft: { th: 'เตะซ้าย', s: 'kick', dmg: 10, brk: 13, cost: 8, cut: .67, out: .89 },
  kickHigh: { th: 'เตะสูง', s: 'kick', dmg: 14, brk: 21, cost: 10, cut: .58, out: .83 },
  kneeR: { th: 'เข่าตรง', s: 'close', dmg: 10, brk: 14, cost: 6, cut: .48, out: .64 },
  kneeL: { th: 'เข่าเฉียง', s: 'close', dmg: 11, brk: 16, cost: 7, cut: .60, out: .74 },
  elbR: { th: 'ศอกตัด', s: 'close', dmg: 11, brk: 12, cost: 6, cut: .31, out: .48 },
  elbL: { th: 'ศอกงัด', s: 'close', dmg: 12, brk: 14, cost: 7, cut: .33, out: .50 },
  elbSpin: { th: 'ศอกหมุน', s: 'close', dmg: 16, brk: 22, cost: 10, cut: .62, out: .78 },
  teep: { th: 'ถีบ', s: 'kick', dmg: 5, brk: 18, cost: 6, cut: .55, out: .66 },
  runPunch: { th: 'หมัดพุ่ง', s: 'punch', dmg: 12, brk: 22, cost: 9, cut: .56, out: .70 },
  runKick: { th: 'ถีบพุ่ง', s: 'kick', dmg: 12, brk: 26, cost: 10, cut: .62, out: .76 },
};
/** กดปุ่มเดิมซ้ำ ท่าเปลี่ยนเอง */
export const CHAIN = { p: ['jab', 'cross', 'hook', 'upper'], k: ['kickLow', 'kickLeft', 'kickHigh'], n: ['kneeR', 'kneeL'], e: ['elbR', 'elbL', 'elbSpin'] };
/** ต่อข้ามปุ่ม: หลังท่ามือขวาเตะซ้าย ฯลฯ ให้ท่าไหลลื่น */
export const AFTER = { k: { jab: 'kickMid', hook: 'kickMid', cross: 'kickLeft', upper: 'kickLeft', elbR: 'kickLeft', elbL: 'kickMid' }, n: { cross: 'kneeL', upper: 'kneeL', elbR: 'kneeL', kickMid: 'kneeL' }, e: { cross: 'elbL', upper: 'elbL', kneeR: 'elbL' }, p: { hook: 'cross', elbL: 'cross', kneeL: 'cross', kickLeft: 'cross' } };

// อาวุธของศัตรู: tell = ชนิดสัญญาณ (p ปัด/หลบได้, k เตะ, x กันไม่อยู่ ต้องหลบ)
export const FOE = {
  ejab: { dmg: 5, brk: 6, tell: 'p' }, hay: { dmg: 11, brk: 24, tell: 'p' }, hookW: { dmg: 7, brk: 10, tell: 'p' }, onetwo: { dmg: 5, brk: 7, tell: 'p' }, shove: { dmg: 2, brk: 20, tell: 'p' },
  fkick: { dmg: 7, brk: 22, tell: 'k' }, rkick: { dmg: 9, brk: 14, tell: 'k' }, grab: { dmg: 8, brk: 40, tell: 'x' },
  stickO: { dmg: 14, brk: 28, tell: 'p' }, stickS: { dmg: 12, brk: 24, tell: 'p' }, knifeT: { dmg: 14, brk: 16, tell: 'p' }, knifeS: { dmg: 11, brk: 12, tell: 'p' },
  jab: { dmg: 5, brk: 6, tell: 'p' }, cross: { dmg: 8, brk: 9, tell: 'p' }, hook: { dmg: 8, brk: 10, tell: 'p' }, upper: { dmg: 10, brk: 16, tell: 'p' }, kickLow: { dmg: 7, brk: 9, tell: 'k' }, kickMid: { dmg: 10, brk: 14, tell: 'k' }, kickLeft: { dmg: 10, brk: 14, tell: 'k' }, kickHigh: { dmg: 14, brk: 26, tell: 'k' },
  kneeR: { dmg: 10, brk: 14, tell: 'k' }, kneeL: { dmg: 10, brk: 14, tell: 'k' }, elbR: { dmg: 11, brk: 12, tell: 'p' }, elbL: { dmg: 11, brk: 14, tell: 'p' }, elbSpin: { dmg: 15, brk: 24, tell: 'p' }, teep: { dmg: 5, brk: 22, tell: 'k' }, runPunch: { dmg: 13, brk: 30, tell: 'p' }, runKick: { dmg: 13, brk: 34, tell: 'k' },
  aslap: { dmg: 5, brk: 6, tell: 'p' }, aslap2: { dmg: 4, brk: 6, tell: 'p' }, abite: { dmg: 7, brk: 8, tell: 'p' }, aleap: { dmg: 9, brk: 18, tell: 'p' }, akick: { dmg: 8, brk: 24, tell: 'k' }, asweep: { dmg: 8, brk: 20, tell: 'k' }, aslam: { dmg: 13, brk: 26, tell: 'p' },
};

// จังหวะเปิดของท่าพิเศษ
export const TRIG = {
  dodgeP: { th: 'หลบหมัดได้', tip: 'กดหลบตอนหมัดใกล้ถึงตัว' }, dodgeK: { th: 'หลบเตะได้', tip: 'กดหลบตอนลูกเตะใกล้ถึงตัว' }, parryP: { th: 'ปัดหมัดได้', tip: 'กดป้องกันพอดีจังหวะหมัด' }, catchK: { th: 'รับเตะได้', tip: 'กดป้องกันพอดีจังหวะเตะ' },
  combo: { th: 'ต่อคอมโบ', tip: 'กดต่อเนื่องให้โดนทุกครั้ง' }, run: { th: 'กำลังวิ่ง', tip: 'วิ่งเข้าหาแล้วกด' }, clinch: { th: 'กอดคอ', tip: 'กดป้องกันค้างแล้วกดเข่าใกล้ตัว' }, stagger: { th: 'คู่ต่อสู้เซ', tip: 'ตีจนหลอดทรงตัวหมด' }, will: { th: 'ใจสู้เต็ม', tip: 'หลอดใจสู้เต็ม 100' },
};
export const SCHOOL = { korat: 'มวยโคราช', lopburi: 'มวยลพบุรี', chaiya: 'มวยไชยา', thasao: 'มวยท่าเสา', lanna: 'เจิงล้านนา' };
const M = 'แม่ไม้', L = 'ลูกไม้', X = 'ท่าเสริม';
const S = (id, th, kind, trig, seq, lv, dmg, school, text, o = {}) => ({ id, th, kind, trig, seq: [...seq], lv, dmg, school, text, will: 0, ...o });
export const SKILLS = [
  S('hanuman', 'หนุมานถวายแหวน', L, 'dodgeP', 'pp', 1, 34, 'lopburi', 'ก้มหลบหมัด สืบเท้าเข้าวงใน แล้วเสยสองหมัดเข้าปลายคาง'),
  S('dapchawala', 'ดับชวาลา', M, 'parryP', 'pp', 2, 30, 'korat', 'ปัดหมัดที่ชกมาให้พ้นทาง แล้วชกสวนตรงใบหน้า'),
  S('pakluk', 'ปักลูกทอย', M, 'catchK', 'ee', 2, 30, 'chaiya', 'รับลูกเตะด้วยศอก ปักปลายศอกลงหน้าแข้งคู่ต่อสู้'),
  S('mon', 'มอญยันหลัก', M, 'dodgeP', 'bk', 3, 28, 'thasao', 'เอนตัวหลบหมัด แล้วใช้ฝ่าเท้ายันลิ้นปี่จนกระเด็น'),
  S('kankho', 'เตะก้านคอ', X, 'combo', 'ppk', 3, 34, 'thasao', 'หลอกด้วยสองหมัด แล้วเหวี่ยงแข้งเข้าก้านคอ', { will: 15 }),
  S('thenkwat', 'เถรกวาดลาน', L, 'dodgeK', 'kk', 4, 30, 'thasao', 'ย่อตัวหลบลูกเตะ แล้วกวาดเท้าตัดขาที่ยืนอยู่'),
  S('khaoloi', 'เข่าลอย', X, 'run', 'n', 4, 36, 'korat', 'วิ่งเข้าหา กระโดดลอยตัว พุ่งเข่าเข้าปลายคาง', { will: 20 }),
  S('chawa', 'ชวาซัดหอก', M, 'dodgeP', 'de', 5, 32, 'chaiya', 'ก้าวฉากออกวงนอก แล้วกระทุ้งศอกเข้าชายโครง'),
  S('erawan', 'เอราวัณเสยงา', L, 'parryP', 'dp', 5, 34, 'korat', 'ปัดหมัด ก้าวเข้าประชิด แล้วเสยหมัดหงายเข้าคาง'),
  S('ngaung', 'หักงวงไอยรา', M, 'catchK', 'be', 6, 40, 'chaiya', 'จับขาที่เตะหนีบไว้ แล้วกระแทกศอกลงโคนขา'),
  S('jorakhe', 'จระเข้ฟาดหาง', M, 'dodgeP', 'kk', 6, 40, 'thasao', 'หลบหมัดแล้วหมุนตัว เหวี่ยงส้นเท้ากลับหลังเข้าขมับ'),
  S('plam', 'ปล้ำตีเข่า', X, 'clinch', 'nnn', 7, 44, 'chaiya', 'กอดคอโน้มลง ตีเข่าสลับสามครั้งจนทรุด', { will: 15 }),
  S('salab', 'สลับฟันปลา', M, 'dodgeP', 'be', 7, 32, 'lopburi', 'หลบออกวงนอก คว้าแขนที่ชก แล้วเหวี่ยงให้คว่ำ'),
  S('tathen', 'ตาเถรค้ำฟัก', M, 'parryP', 'bp', 8, 34, 'lopburi', 'ยกแขนค้ำหมัดขึ้น แล้วเสยหมัดอีกข้างใต้คาง'),
  S('thaye', 'ทะแยค้ำเสา', L, 'dodgeK', 'bk', 8, 30, 'thasao', 'เบี่ยงหลบลูกเตะ แล้วถีบโคนขาข้างที่ยืนอยู่'),
  S('yokhao', 'ยอเขาพระสุเมรุ', M, 'dodgeP', 'dp', 9, 38, 'korat', 'ก้มตัวให้หมัดผ่านหัว แล้วยืดตัวเสยหมัดเข้ายอดคาง'),
  S('sokklap', 'ศอกกลับ', X, 'combo', 'pee', 9, 40, 'chaiya', 'ชกนำ ตัดศอก แล้วงัดศอกอีกข้างซ้ำเข้าคาง', { will: 20 }),
  S('wiang', 'เหวี่ยงล้ม', X, 'clinch', 'dn', 10, 36, 'lopburi', 'กอดคอแล้วบิดตัว เหวี่ยงคู่ต่อสู้ลงพื้น', { will: 10 }),
  S('inao', 'อิเหนาแทงกริช', M, 'parryP', 'de', 10, 36, 'chaiya', 'ปัดหมัด ก้าวสืบเข้าใน แทงศอกเข้าลิ้นปี่'),
  S('khunyak', 'ขุนยักษ์พานาง', L, 'dodgeP', 'bn', 11, 42, 'lopburi', 'มุดเข้ากอดเอว หันสะโพกแล้วทุ่มข้ามสะโพก'),
  S('naka', 'นาคาบิดหาง', M, 'catchK', 'bn', 11, 40, 'chaiya', 'จับปลายเท้าบิด พร้อมตีเข่าเข้าน่อง'),
  S('yiap', 'พระรามเหยียบลงกา', X, 'stagger', 'dn', 12, 46, 'chaiya', 'เหยียบหน้าขาคู่ต่อสู้ ปีนขึ้น แล้วศอกลงกลางกระหม่อม', { will: 20 }),
  S('paksa', 'ปักษาแหวกรัง', M, 'parryP', 'be', 12, 36, 'chaiya', 'แหวกสองแขนคู่ต่อสู้ออก แล้วกระแทกศอกเข้าอก'),
  S('thayan', 'ถีบทะยาน', X, 'run', 'k', 13, 38, 'thasao', 'วิ่งแล้วกระโดดถีบเต็มแรงจนลอยกระเด็น', { will: 20 }),
  S('kwang', 'กวางเหลียวหลัง', L, 'combo', 'kdk', 13, 40, 'thasao', 'เตะหลอก หมุนตัวกลับหลัง แล้วถีบส้นเท้าเข้าท้อง', { will: 20 }),
  S('hakkho', 'หักคอเอราวัณ', M, 'parryP', 'bn', 14, 42, 'chaiya', 'ปัดหมัด โน้มคอลงมา แล้วตีเข่าสวนขึ้น'),
  S('batha', 'บาทาลูบพักตร์', L, 'parryP', 'bk', 14, 36, 'thasao', 'ปัดหมัด แล้วยกเท้าถีบใบหน้า'),
  S('nakmud', 'นาคมุดบาดาล', L, 'dodgeK', 'dk', 16, 40, 'lopburi', 'มุดลอดใต้ลูกเตะ แล้วเตะตัดข้อพับขาที่ยืน'),
  S('sak', 'สักพวงมาลัย', L, 'parryP', 'ne', 16, 40, 'korat', 'ปัดหมัด ก้าวแทรกเข้าใน พุ่งศอกเข้ากลางอก'),
  S('hong', 'หงส์ปีกหัก', L, 'parryP', 'pe', 17, 42, 'korat', 'กดแขนที่ชกลง กระโดดกระแทกศอกลงบ่า'),
  S('wirun', 'วิรุฬหกกลับ', M, 'catchK', 'bk', 17, 38, 'thasao', 'ใช้ส้นเท้ายันโคนขาที่เตะมา จนเสียหลักหงายหลัง'),
  S('phasutha', 'พสุธาสะท้าน', X, 'clinch', 'ee', 18, 46, 'korat', 'กดคอลงต่ำ แล้วทิ้งศอกลงกลางหลัง', { will: 20 }),
  S('hiran', 'หิรัญม้วนแผ่นดิน', L, 'combo', 'kde', 18, 44, 'lopburi', 'เตะนำ หมุนตัวกลับหลัง ตีศอกกลับเข้าขมับ', { will: 20 }),
  S('fan', 'ฝานลูกบวบ', L, 'parryP', 'ee', 20, 46, 'chaiya', 'ปัดหมัดแล้วเฉือนศอกขวา ตามด้วยศอกซ้าย'),
  S('yuan', 'ญวนทอดแห', L, 'catchK', 'kk', 20, 44, 'thasao', 'รับขาเตะไว้ แล้วเตะตัดขาอีกข้างจนล้มหงาย'),
  S('tobmaphab', 'ตบมะผาบ', X, 'will', 'bbd', 20, 0, 'lanna', 'ศิลปะเจิงล้านนา ตบตัวข่มขวัญ ศัตรูใจเสีย แรงเพิ่มชั่วคราว', { will: 100, solo: true }),
  S('phraram', 'พระรามน้าวศร', L, 'parryP', 'ep', 22, 46, 'lopburi', 'ยกแขนรับหมัดขึ้นสูง ง้างหมัดเหมือนน้าวคันศร แล้วชกเข้าคาง'),
  S('khaokhong', 'เข่าโค้งพิฆาต', X, 'combo', 'ppn', 22, 48, 'korat', 'สองหมัดเปิดทาง โน้มคอ แล้วตีเข่าสองข้างซ้อนกัน', { will: 25 }),
  S('kraison', 'ไกรสรข้ามห้วย', L, 'dodgeK', 'nk', 24, 46, 'lopburi', 'ก้มลอดลูกเตะ หมุนตัว ถีบส้นเท้าดันขาที่ยืนอยู่'),
  S('ban', 'บั่นเศียรทศกัณฐ์', X, 'stagger', 'de', 24, 52, 'korat', 'ก้าวเข้าหา กระโดดเงื้อศอก ฟันลงก้านคอ', { will: 25 }),
  S('hakdan', 'หนุมานหักด่าน', X, 'run', 'nn', 26, 54, 'lopburi', 'วิ่งเหยียบหน้าขา ปีนตัว แล้วซัดเข่าเข้าใบหน้า', { will: 30 }),
  S('chapling', 'ขุนยักษ์จับลิง', M, 'parryP', 'bb', 28, 56, 'lopburi', 'รับหมัด รับแข้ง รับศอก ต่อเนื่องสามครั้ง แล้วสวนศอก'),
  S('montho', 'มณโฑนั่งแท่น', X, 'stagger', 'dde', 30, 62, 'chaiya', 'กระโดดนั่งบนอกคู่ต่อสู้ แล้วทิ้งศอกลงกระหม่อม', { will: 30 }),
];
export const SKILL = Object.fromEntries(SKILLS.map(s => [s.id, s]));
/** ท่าแบบบุกเข้าหาเองของหัวหน้าแก๊ง (ลงท้าย B) ใช้ชื่อและความแรงของท่าเดิม */
export const baseOf = id => id.replace(/B$/, '');
/** ช่วงคลิปที่ตัวใหญ่เกินจะทุ่มหรือปีนไม่ไหว */
export const HEAVY_NO = new Set(['khunyak', 'wiang', 'salab', 'hakdan', 'montho', 'phasutha']);
