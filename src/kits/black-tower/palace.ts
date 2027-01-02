// Mazrim Taim's palace, with the Stone in front of it. The front looks south, over the ground where his men gather.
// Two sources tell of it. Pevara walks in (KoD epilogue), and the Companion gives the plan. They agree if the lower storey is
// blind and the stairs climb to doors on the upper one. Where they differ, the novel wins.
import type { Building, Raise } from '../format';
import { CEILING, COLUMNS, SIDES, WALL } from './palace-parts';
import { BLACK, book, CANVAS, DARK, GOLD, GROUND, INK, JET, MARBLE, OAK, RED, SOOT } from './stuffs';

const W = 100, LOW = 18, HIGH = 22, ROOF = LOW + HIGH, /** How far back the upper walls stand, behind the walk. */ BACK = 10, IN = W - BACK * 2, T = 3, Z = -95;
const ALL = ['front', 'back', 'left', 'right'] as const;
const COMPANION = [{ book: 'Companion' as const, note: 'Black Tower' }];
/** The middle of the throne room, behind the middle of the house. */
const ROOM = -5;

function domed(b: Raise, x: number, y: number, z: number, wide: number, drum: number, high = wide * 1.1) {
  b.put('dome-collar', MARBLE, x, y, z, { size: [wide * 0.965, drum, wide * 0.965], seen: 0 }).put('pointed-dome', MARBLE, x, y + drum, z, { size: [wide, high, wide], seen: 0, shade: 0.97 }).put('finial', GOLD, x, y + drum + high * 0.975, z, { size: [Math.max(1.1, wide * 0.07), Math.max(5, wide * 0.27), Math.max(1.1, wide * 0.07)], seen: 3 });
}
function throneRoom(b: Raise) {
  const r = b.from(0, LOW + 0.5, ROOM);
  for (let i = 0; i < SIDES; i++) if (i) { const a = (i / SIDES) * Math.PI * 2; r.from(WALL * Math.sin(a), 0, WALL * Math.cos(a), Math.PI - a).put('rotunda-bay', MARBLE, 0, 0, 0, { seen: 5, shade: 0.95 }); }
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 2; r.put('twist-column', BLACK, COLUMNS * Math.sin(a), 0.1, COLUMNS * Math.cos(a), { seen: 4, shade: INK * 1.6 }); }
  r.put('rotunda-ceiling', MARBLE, 0, 17.1, 0, { seen: 12, shade: 0.95 }).put('gilt-dome', GOLD, 0, CEILING, 0, { seen: 12 });
  // Lamps enough to half fill the dome, each on its chain.
  for (const [n, R, y] of [[14, 15.5, 17.5], [9, 10, 20.5], [5, 4.6, 24]] as const) for (let i = 0; i < n; i++) { const a = ((i + 0.3) / n) * Math.PI * 2, x = R * Math.cos(a), z = R * Math.sin(a), top = CEILING + 25 * Math.sqrt(1 - (R / 22) ** 2) - 0.6; r.put('gilt-lamp', GOLD, x, y, z, { seen: 2 }).put('lamplight', 'glow', x, y + 1.7, z, { seen: 1.5 }).put('lamp-chain', GOLD, x, y + 2, z, { size: [0.2, top - y - 2, 0.2], seen: 2 }); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = s * (0.6 + i * 0.46), at = r.from(27 * Math.sin(a), 0.1, 27 * Math.cos(a), Math.PI - a); at.put('stand-lamp', GOLD, 0, 0, 0, { seen: 3 }).put('lamplight', 'glow', 0, 6, 0.1, { size: [0.5, 1, 0.5], seen: 1.5 }); }
  const seat = r.from(0, 0.1, -23.5); seat.put('steps-dais', MARBLE, 0, 0, 1, { seen: 4 }).put('throne', GOLD, 0, 3, -1.4, { seen: 3 }).put('box', RED, 0, 5, -1, { size: [3, 0.35, 2.4], seen: 2 }).put('box', RED, 0, 6, -2.5, { size: [3.2, 4.6, 0.3], seen: 2 });
}

export const palace: Building = {
  id: 'taims-palace', name: 'Taim’s palace', place: 'black-tower', ground: [340, 420], sign: null,
  says: [
    { what: 'Taim was born in Saldaea, and the palace follows its style: two storeys of white marble, under spires and pointed domes.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'For a palace it is not large, about a hundred feet square, with thick granite behind the marble.', basis: 'book', src: COMPANION },
    { what: 'The lower storey has neither windows nor doors. A walk with columns and a waist-high wall goes round the upper one, and the roof has battlements.', basis: 'book', src: COMPANION },
    { what: 'Broad stairs climb to a wide landing and a pair of tall doors. On each a mailed fist, carved and gilded, holds three bolts of lightning.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'In the throne room a ring of black columns, cut in spirals, carries the largest dome. It is gilded within and half full of gilded lamps on chains, and tall lamps with mirrors stand along the curved wall.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'Taim sat on a massive gilded chair, raised on a dais of white marble.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'Floors of red and black tile, and hangings that show battles.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'The Stone is a black block polished like a mirror, with two steps cut in its back. Rand named his men Asha’man from it while it stood at the farm, and later it was moved here.', basis: 'book', src: [...book('LoC', 42), ...COMPANION] },
    { what: 'It stands on a white platform with steps up one side, between the palace and a wide space of bare, hard ground.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'Beside it is a wooden board in a shallow niche of stone, where the names of deserters are posted.', basis: 'book', src: [...COMPANION, ...book('WH', 'prologue')] },
    { what: 'It was in use by the first winter, when the village already spoke of the palace.', basis: 'book', src: book('WH', 'prologue') },
    { what: 'The doors open on the upper storey.', basis: 'inferred', src: [...COMPANION, ...book('KoD', 'epilogue')], why: 'The guidebook gives the lower storey no door, and has the stairs come down from the walk above.' },
    { what: 'White domes with gilded tips, four small ones round the great one, and four spires.', basis: 'guess', why: 'The novel speaks of domes and spires, and counts neither. No colour is told for them.' },
    { what: 'The hall behind the doors, the number of columns and lamps, and the sizes of the rooms.', basis: 'guess', why: 'The novel gives no measures. About a hundred men stood along the sides of the throne room.' },
  ],
  build(b) {
    const at = b.from(0, 0, Z), low = at.walls(W, W), up = at.from(0, LOW, 0), F = W / 2;
    // The lower storey, and the walk on top of it.
    at.put('block', MARBLE, 0, 0, 0, { size: [W, LOW, W], seen: 0, shade: 0.97 }); for (const k of ALL) low[k].bays('marble-bay', MARBLE, W, 0, { seen: 0 });
    at.put('box', MARBLE, 0, LOW, 0, { size: [W + 2.6, 0.5, W + 2.6], seen: 0, shade: 1.05 });
    // The upper one. Its walls are hollow, for there is a room inside.
    const inner = up.walls(IN, IN), door = 7;
    for (const k of ['back', 'left', 'right'] as const) inner[k].put('box', MARBLE, 0, 0.5, -T / 2, { size: [k === 'back' ? IN : IN - T * 2, HIGH - 0.5, T], seen: 0, shade: 0.96 });
    for (const s of [-1, 1]) inner.front.put('box', MARBLE, s * (door + (IN / 2 - door) / 2), 0.5, -T / 2, { size: [IN / 2 - door, HIGH - 0.5, T], seen: 0, shade: 0.96 }); inner.front.put('box', MARBLE, 0, 15.5, -T / 2, { size: [door * 2, HIGH - 15.5, T], seen: 0, shade: 0.96 });
    for (const k of ALL) { for (const x of k === 'front' ? [-32, -21, 21, 32] : [-30, -15, 0, 15, 30]) inner[k].put('window-pointed', MARBLE, x, 3.4, 0.1, { seen: 5, shade: 1.05 }); inner[k].bays('band', MARBLE, IN, 18, { seen: 4, shade: 1.06 }); }
    // Columns, the wall between them, and what they carry.
    const walk = up.walls(W - 3, W - 3), n = 9, gap = (W - 3) / n;
    for (const k of ALL) {
      for (let i = 0; i < n; i++) walk[k].put('walk-column', MARBLE, k === 'front' && (i === 4 || i === 5) ? (i - 4.5) * 19 : -(W - 3) / 2 + i * gap, 0.5, 0, { seen: 4 });
      if (k === 'front') for (const s of [-1, 1]) walk[k].put('box', MARBLE, s * (gap * 3), 0.5, 0, { size: [gap * 3, 3.3, 1], seen: 3, shade: 1.03 }); else walk[k].put('box', MARBLE, 0, 0.5, 0, { size: [W - 3, 3.3, 1], seen: 3, shade: 1.03 });
      walk[k].put('box', MARBLE, 0, 17.5, 0, { size: [W - (k === 'left' || k === 'right' ? 3.2 : 0), 3, 2.6], seen: 0, shade: 1.02 }); walk[k].bays('cornice', MARBLE, W, 18.6, { z: 1.2, seen: 4, shade: 1.06 });
      for (let i = 0; i < 3; i++) walk[k].put('battlement', MARBLE, ((i + 0.5) / 3 - 0.5) * W, HIGH + 0.5, -0.4, { size: [W / 3, 6, undefined], seen: 5 });
    }
    // The roof, with a hole under the great dome.
    const hole = 23; for (const s of [-1, 1]) { at.put('box', MARBLE, 0, ROOF - 1.6, s > 0 ? (F + hole + ROOM) / 2 : (-F - hole + ROOM) / 2, { size: [W, 2.1, s > 0 ? F - hole - ROOM : F - hole + ROOM], seen: 0, shade: 0.97 }); at.put('box', MARBLE, s * (F + hole) / 2, ROOF - 1.6, ROOM, { size: [F - hole, 2.1, hole * 2], seen: 0, shade: 0.97 }); }
    domed(at, 0, ROOF + 0.4, ROOM, 56, 9, 56); for (const x of [-1, 1]) for (const z of [-1, 1]) { domed(at, x * 38, ROOF + 0.4, z * 38, 17, 6, 20); at.put('drum', MARBLE, x * 22, ROOF, ROOM + z * 31.5, { size: [18, 20, 18], seen: 0 }).put('needle', MARBLE, x * 22, ROOF + 20, ROOM + z * 31.5, { size: [14, 40, 14], seen: 0 }).put('finial', GOLD, x * 22, ROOF + 59, ROOM + z * 31.5, { size: [1.1, 5, 1.1], seen: 3 }); }
    // Floors, the hall behind the doors, and the throne room.
    const room = up.from(0, 0.5, 0), mid = IN / 2 - T; room.put('box', RED, 0, -0.1, 0, { size: [mid * 2, 0.16, mid * 2], seen: 0, shade: 1.3 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (Math.hypot(i - 2.5, j - 2.5) < 3.3) room.put('dark-tiles', SOOT, (i - 2.5) * 12, 0.06, (j - 2.5) * 12 - 1, { seen: 8, shade: JET });
    const hall = room.from(0, 0, (mid + WALL + ROOM) / 2), deep = mid - WALL - ROOM + 1.4; for (const s of [-1, 1]) { hall.put('box', MARBLE, s * 14, 0, 0, { size: [1.4, CEILING, deep], seen: 5, shade: 0.95 }); hall.put('box', MARBLE, s * 9, 0, -deep / 2 + 0.3, { size: [10.2, CEILING, 1], seen: 5, shade: 0.95 }); const side = hall.from(s * 13.3, 0, 0.6, s * (Math.PI / 2)); side.put('battle-cloth', `sail|${s > 0 ? 9 : 2}`, 0, 3.4, 0.05, { seen: 4, shade: 0.9 }).put('battle-hosts', CANVAS, 0, 3.6, 0.32, { seen: 3 }); hall.put('stand-lamp', GOLD, s * 11.5, 0.1, -4.6, { seen: 3 }).put('lamplight', 'glow', s * 11.5, 6.1, -4.5, { size: [0.5, 1, 0.5], seen: 1.5 }); }
    hall.put('box', MARBLE, 0, CEILING - 1, 0, { size: [28, 1, deep], seen: 8, shade: 0.9 });
    throneRoom(at);
    // The doors, the landing and the stairs.
    const f = inner.front; for (const s of [-1, 1]) { f.put('fist-door', OAK, s * 3.05, 0.6, -0.5, { seen: 5, shade: 0.5 }).put('fist-lightning', GOLD, s * 3.05, 3, -0.05, { seen: 3 }).put('box', MARBLE, s * 6.6, 0.5, 0.2, { size: [1.2, 15.4, 1.2], seen: 4, shade: 1.08 }).put('lantern', DARK, s * 9.4, 7.2, 0.1, { size: [0.9, 2.4, undefined] }).put('lamplight', 'glow', s * 9.4, 7.5, 1.1, { seen: 1 }); } f.put('box', MARBLE, 0, 15.2, 0.2, { size: [15.4, 1.5, 1.6], seen: 4, shade: 1.1 });
    at.put('block', MARBLE, 0, 0, F + 7, { size: [50, LOW + 0.5, 14], seen: 0 }).put('flight', MARBLE, 0, 0, F + 29, { size: [44, LOW + 0.5, undefined], seen: 0 }); for (const s of [-1, 1]) { at.put('flight-wall', MARBLE, s * 23.4, 0, F + 29, { seen: 0 }).put('box', MARBLE, s * 24, LOW + 0.5, F + 6.5, { size: [2, 3.3, 15], seen: 3, shade: 1.05 }); }
    // The platform with the Stone, the board, and the ground beaten hard.
    const P = b.from(0, 0, 22); P.put('block', MARBLE, 0, 0, 0, { size: [64, 4.6, 24], seen: 0, shade: 0.96 }).put('box', MARBLE, 0, 4, 0, { size: [65.4, 0.7, 25.4], seen: 3, shade: 1.07 }); for (let i = 0; i < 5; i++) P.put('block', MARBLE, 0, 0, -12 - (i + 0.5) * 1.3, { size: [16, 3.8 - i * 0.76, 1.3], seen: 2, shade: 1.02 });
    P.put('pedestal-stone', BLACK, 0, 4.7, 3, { seen: 0, shade: INK * 0.8 }).put('stone-sheen', BLACK, 0, 4.7, 6.03, { seen: 2, shade: INK * 3 }).put('stone-sheen', BLACK, 4.03, 4.7, 2.6, { turn: -Math.PI / 2, size: [6.3, undefined, undefined], seen: 2, shade: INK * 3 });
    const post = b.from(52, 0, 24); post.put('pedestal-niche', MARBLE, 0, 0, 0, { seen: 4, shade: 0.9 }).put('box', OAK, 0, 1.9, -0.5, { size: [8.3, 5.4, 0.24], seen: 3 }).put('posted-names', CANVAS, 0, 1.6, -0.34, { seen: 2 });
    b.put('yard', GROUND, 0, 0, 105, { size: [310, 0.14, 200], seen: 0 }).put('yard', GROUND, 0, 0, -40, { size: [170, 0.1, 250], seen: 0 });
  },
};
