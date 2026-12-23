// โหลดไฟล์ข้อมูลและภาพทั้งหมด พร้อมรายงานความคืบหน้าจริงเป็นไบต์
/** โหลดหลายไฟล์พร้อมกัน; files = [{path, bytes, kind}] คืน {path: ข้อมูล} */
export async function loadAll(files, progress) {
  const total = files.reduce((s, f) => s + f.bytes, 0), out = {};
  let done = 0;
  const get = async f => {
    const r = await fetch(f.path);
    if (!r.ok) throw new Error(`${f.path}: ${r.status}`);
    let got = 0;
    const parts = [], rd = r.body.getReader();
    for (;;) {
      const { done: end, value } = await rd.read();
      if (end) break;
      parts.push(value); got += value.length; done += value.length;
      progress(Math.min(1, done / total), done, total);
    }
    const blob = new Blob(parts, { type: r.headers.get('content-type') || '' });
    done += f.bytes - got;
    out[f.path] = f.path.endsWith('.json') ? JSON.parse(await blob.text()) : await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  };
  const queue = [...files].sort((a, b) => b.bytes - a.bytes);
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await get(queue.shift()); }));
  return out;
}
