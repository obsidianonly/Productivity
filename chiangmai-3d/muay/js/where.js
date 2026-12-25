// เมืองที่กำลังเล่น: อ่านจากเซฟก่อนโหลดไฟล์เมือง (ย้ายเมือง = บันทึกแล้วเปิดหน้าใหม่ จึงโหลดเฉพาะเมืองที่ใช้)
export const KEY = 'muay-1';
export const CITIES = { cm: { th: 'เชียงใหม่', full: 'เวียงเชียงใหม่', load: 'โหลดเวียงและนักมวย', sub: 'ในคูเมืองทั้งหมด' }, sk: { th: 'สงขลา', full: 'เมืองสงขลา', load: 'โหลดเมืองสงขลาและนักมวย', sub: 'หาดสมิหลา เขาตังกวน เมืองเก่า' } };
let at = 'cm';
try {
  const ask = new URLSearchParams(globalThis.location?.search || '').get('city'), kept = JSON.parse(globalThis.localStorage?.getItem(KEY) || 'null')?.city;
  at = [ask, kept].find(c => Object.hasOwn(CITIES, c || '')) || at;
} catch { /* เบราว์เซอร์ไม่ให้เก็บข้อมูล: เริ่มที่เชียงใหม่ */ }
export const CITY = at, SK = at === 'sk';
