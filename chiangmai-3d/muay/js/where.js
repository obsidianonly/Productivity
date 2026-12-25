// เมืองที่กำลังเล่น: อ่านจากเซฟก่อนโหลดไฟล์เมือง (ย้ายเมือง = บันทึกแล้วเปิดหน้าใหม่ จึงโหลดเฉพาะเมืองที่ใช้)
export const KEY = 'muay-1';
export const CITIES = { cm: { th: 'เชียงใหม่', full: 'เวียงเชียงใหม่', load: 'โหลดเวียงและนักมวย', sub: 'ในคูเมืองทั้งหมด', text: 'เมืองเก่าในคูเมือง 9 ย่าน 9 หัวหน้าแก๊ง กับครูมวยห้าสาย' }, sk: { th: 'สงขลา', full: 'เมืองสงขลา', load: 'โหลดเมืองสงขลาและนักมวย', sub: 'หาดสมิหลา เขาตังกวน เมืองเก่า', text: 'หาดสมิหลากับนางเงือก เขาตังกวน สนามติณสูลานนท์ แยกหน้าศาล และเมืองเก่าริมทะเลสาบ 8 ย่าน 8 หัวหน้าแก๊งหน้าใหม่ คู่ต่อสู้ที่นี่เก่งกว่าเชียงใหม่ ชนะแล้วได้ชุดใหม่', title: ['มวยเมือง', 'สงขลา'], intro: 'ภาคสงขลา เดินหาดสมิหลา เขาตังกวน และเมืองเก่าตามแผนที่จริง ช่วยชาวบ้าน ปราบแก๊งทีละย่าน ฝึกแม่ไม้มวยไทยให้ครบ 43 ท่า', view: 'ฉากเมืองสงขลาสามมิติ' } };
/** เซฟที่เก็บไว้: ปกติอยู่ใน localStorage ถ้าเบราว์เซอร์ไม่ให้เก็บ ฝากไว้กับหน้าต่างนี้ (หายเมื่อปิดหน้า แต่ย้ายเมืองได้) */
export const stored = () => { try { const t = globalThis.localStorage?.getItem(KEY); if (t) return t; } catch { /* ไม่ให้เก็บ */ } const n = globalThis.name; return typeof n === 'string' && n.startsWith(KEY + '{') ? n.slice(KEY.length) : null; };
let at = 'cm';
try {
  const ask = new URLSearchParams(globalThis.location?.search || '').get('city'), kept = JSON.parse(stored() || 'null')?.city;
  at = [ask, kept].find(c => Object.hasOwn(CITIES, c || '')) || at;
} catch { /* เบราว์เซอร์ไม่ให้เก็บข้อมูล: เริ่มที่เชียงใหม่ */ }
export const CITY = at, SK = at === 'sk';
