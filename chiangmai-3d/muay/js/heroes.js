// ตัวเอกที่เลือกเล่นได้: ชื่อบนปุ่ม ความสูง (เมตร) คู่ซ้อมบนหน้าแรก เสียงร้อง และสีชุดเริ่มต้น
export const HEROES = {
  heroM: { th: 'ชาย', size: 1.74, pal: 'heroF', voice: 132 }, heroF: { th: 'หญิง', size: 1.66, pal: 'heroM', voice: 215 },
  heroC: { th: 'แมว', size: 1.80, pal: 'heroE', voice: 262, fit: 'daeng' }, heroE: { th: 'ช้าง', size: 1.90, pal: 'heroC', voice: 98, fit: 'kram' },
};
/** ชุดของตัวที่เพิ่งเลือก: แมวแดง ช้างน้ำเงิน จนกว่าจะเลือกชุดอื่นเอง */
export const fitOf = (who, fit) => HEROES[who].fit && (fit === 'daeng' || fit === 'kram') ? HEROES[who].fit : fit;
