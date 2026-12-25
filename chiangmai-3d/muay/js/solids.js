// สิ่งกีดขวางที่ไม่อยู่ในข้อมูลอาคาร: ของปั้นเพิ่ม เวทีและลานฝึกในค่าย รถเข็น อนุสาวรีย์ และเหล็กกั้นทางเท้า
const { cos, sin } = Math;
const box = (x, y, w, l, h) => [[x - w, y - l, x + w, y - l], [x + w, y - l, x + w, y + l], [x + w, y + l, x - w, y + l], [x - w, y + l, x - w, y - l]].map(s => [...s, .06, h]);
export function solids({ SOLIDS, CAMP, carts, props = [], KINGS, SHRINE }) {
  const [x, y] = CAMP.at, rx = x + CAMP.ring[0], ry = y - CAMP.ring[1], [w, h] = CAMP.deck;
  return [...SOLIDS.flatMap(a => a.length > 5 ? [a] : box(...a)), ...(KINGS ? [...box(KINGS.x, KINGS.y, 3.8, 5.2, .5), ...box(KINGS.x, KINGS.y, 1.2, 2.9, 3.4)] : []), ...(SHRINE ? box(SHRINE.x, SHRINE.y, 1.7, 1.7, 3.4) : []),
    ...box(x - 3.9, y + 1.7, .16, .16, 1.7), ...box(x - 4.9, y + 1.7, .06, .06, 2.6), ...box(x - 2.9, y + 1.7, .06, .06, 2.6), ...box(x + 3.9, y + 2.3, .10, .10, 1.7), ...box(rx, ry, w, w, h), ...box(rx + 2, ry - 3.42, .5, .45, .6), ...[-2.95, 2.55].flatMap(k => box(rx + k, ry + 3.75, .07, .07, 3.9)),
    ...carts.map(([x, y, a]) => [x - cos(a) * .55, y - sin(a) * .55, x + cos(a) * .55, y + sin(a) * .55, .42, 1.2]), ...props.filter(r => r[0] === 'bar').map(([, x, y, a, w]) => [x - cos(a) * w / 2, y - sin(a) * w / 2, x + cos(a) * w / 2, y + sin(a) * w / 2, .08, 1])];
}
