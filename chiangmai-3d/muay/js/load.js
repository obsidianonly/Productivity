// อ่านไฟล์ข้อมูลของเกมมวย (.bin = gzip ของ 'MUY1' + หัว JSON + ตารางตัวเลข)
const KIND = { u1: Uint8Array, i1: Int8Array, u2: Uint16Array, i2: Int16Array, u4: Uint32Array, f4: Float32Array };
export async function unpack(blob) {
  const raw = new Uint8Array(await blob.slice(0, 2).arrayBuffer()), zip = raw[0] === 31 && raw[1] === 139;           // บางเครื่องแม่ข่ายคลาย gzip ให้แล้ว
  const b = await (zip ? new Response(blob.stream().pipeThrough(new DecompressionStream('gzip'))) : blob).arrayBuffer(), n = new DataView(b).getUint32(4, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 8, n)));
  h.a = {}; for (const [k, [t, o, c]] of Object.entries(h.arrays)) { const A = KIND[t]; h.a[k] = new A(b, 8 + n + o, c); } return h;
}
