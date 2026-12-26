// อาคารสำคัญของเมืองที่กำลังเล่น
import { SK } from './where.js';
import * as cm from './marks-cm.js';
import * as sk from './sk/marks.js';
export const { STYLE, MARKS, NAMES, ENTRY, WATS, extras, CLEAR, SOLIDS, prune } = SK ? sk : cm;
export const DECKS = SK ? sk.DECKS : [];
