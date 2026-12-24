// อ่านไฟล์ข้อมูลของเกมมวย: หัว (คำอธิบาย) + ตารางตัวเลขเรียงต่อกัน มีสองรูปแบบ เนื้อหาเหมือนกัน
//   .bin       ใช้ในโฟลเดอร์งาน  = gzip ของ 'MUY1' + ความยาวหัว + หัว JSON + ตัวเลข
//   .bin.json  ใช้บนเว็บ          = { head, data } ตัวเลขเขียนเป็นข้อความ base64 (สร้างด้วย scripts/20_muay_web.py)
const KIND = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, f4: Float32Array };
const table = (h, b, at) => { h.a = {}; for (const [k, [t, o, c]] of Object.entries(h.arrays)) h.a[k] = new KIND[t](b, at + o, c); return h; };
export async function unpack(blob) {
  const raw = new Uint8Array(await blob.slice(0, 2).arrayBuffer()), zip = raw[0] === 31 && raw[1] === 139;           // บางเครื่องแม่ข่ายคลาย gzip ให้แล้ว
  const b = await (zip ? new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))) : blob).arrayBuffer(), n = new DataView(b).getUint32(4, true);
  return table(JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n))), b, 8 + n);
}
export function untext({ head, data }) {
  if (Uint8Array.fromBase64) return table(head, Uint8Array.fromBase64(data).buffer, 0);
  const t = atob(data), b = new Uint8Array(t.length); for (let i = 0; i < b.length; i++) b[i] = t.charCodeAt(i); return table(head, b.buffer, 0);
}
