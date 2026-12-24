// ทำงานเบื้องหลัง: คำนวณท่าของแมวกับช้างล่วงหน้า เกมจึงไม่สะดุดตอนใช้ท่าครั้งแรก (Fit.ahead เป็นคนเรียก)
import './pose.js';
import { Clips } from './clips.js';
import { Fit } from './toon.js';
onmessage = ({ data: { clips, rig, list } }) => {
  const lib = new Clips(clips), fit = new Fit(lib, rig);
  for (const [n, b] of list) { const o = fit.build(lib.get(n), b); postMessage([n + b, o], [o.q.buffer, o.r.buffer, ...(o.d ? [o.d.buffer] : [])]); }
  postMessage(null);
};
