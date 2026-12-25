const B = { model: 'boss1', name: 'ทดสอบ', nick: '', size: 1.7, kit: [['jab', 1]], moves: [], o: {}, say: ['', ''], lose: '', item: { th: 'x', tip: '' } };
export const ZONES = [['samila', 'หาดสมิหลา', [250, 690]], ['stadium', 'สนามติณสูลานนท์', [480, -150]], ['court', 'หน้าศาลจังหวัด', [560, -420]], ['tangkuan', 'เขาตังกวน', [-230, 270]], ['laemsai', 'แหลมทราย', [-900, 100]], ['rail', 'สถานีรถไฟเก่า', [40, -740]], ['old', 'เมืองเก่าสงขลา', [-348, -1449]], ['mermaid', 'ลานนางเงือก', [280, 750]]].map(([id, th, at], i) => ({ id, th, at, gang: 'x', band: '#444', foes: ['thugA'], text: '', last: i === 7 || undefined, boss: B }));
export const CAMP = { th: 'ค่าย', at: [150, 600], ring: [-1.4, -9.4], deck: [2.95, .9] }, STATION = { th: 'สถานีตำรวจ', at: [-984, 419] };
export const KRUS = [];
