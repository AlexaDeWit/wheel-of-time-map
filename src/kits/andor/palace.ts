// The Royal Palace of Andor, on the highest hill of Caemlyn's Inner City. The gates look north over the Queen's Plaza.
// So +z is north and +x is west: see the last of its `says`. Its gardens are in palace-garden.ts.
import type { HistorySource } from '../../contracts';
import type { Building, Raise } from '../format';
import { book } from './inns';
import { DARK, RED } from './mats';
import { DAYLIGHT, DEEP, FL, GOLD, GRASS, GRAY, LEAF, PAVING, REDSTONE, SCARLET,  SNOW, SUN, VIOLET, WHITE, banner, bench, domed, fountain, ground, pond, range, rose, run, stables, towered, tree } from './palace-build';
import { eastGarden, hallGarden, northWest, servants, southGarden, west } from './palace-garden';
import { OUTLINE, TOP, pushed, strips } from './palace-hill';
import { carve, hang } from '../heraldry/banner';

/** How far the middle of its ground lies north of the middle of the plan. */
const SHIFT = 99, FLOOR = 7;

/** The plaza, the way up, and the streets round the foot of the hill. */
function approach(b: Raise) {
  b.put('paving-rings', GRAY, 0, 0.06, 628, { size: [560, 0.1, 330], seen: 0, shade: 0.97 }).put('terrace-ramp', GRAY, 0, 0, 424, { seen: 0 });
  const n = OUTLINE.length;
  for (const e of [-1, 1]) ground(b, GRAY, e * 122, 450, 184, 92, 0.9, 0.2);
  for (let i = 1; i < n; i++) { const [a, c] = [pushed(i, 80), pushed(i + 1, 80)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); b.put('strip', PAVING, (a[0] + c[0]) / 2, 0, (a[1] + c[1]) / 2, { size: [l + 9, 0.3 + 0.03 * (i % 2), 24], turn: Math.atan2(c[1] - a[1], c[0] - a[0]), seen: 0, shade: 0.8 }); }
}
/** A stretch of the wall from one corner to the next: x along it as one faces it from outside. */
const stretch = (b: Raise, i: number): [Raise, number] => { const [ax, az] = OUTLINE[i], [cx, cz] = OUTLINE[(i + 1) % OUTLINE.length], l = Math.hypot(cx - ax, cz - az); return [b.from((ax + cx) / 2, 0, (az + cz) / 2, Math.atan2(cz - az, cx - ax)), l]; };
/** A gatehouse in the wall, with round-headed doors on both sides. */
function lesserGate(at: Raise, doors: 'wood' | typeof DARK) {
  at.put('block', WHITE, 0, 0, 0, { size: [34, 30, 24], seen: 0 }); const s = at.walls(34, 24);
  for (const k of ['front', 'back'] as const) s[k].put('coach-doors', doors, 0, 0, 0.15, { size: [11.6, 14.4, undefined], seen: 0, shade: 0.8 }).put('coach-arch', WHITE, 0, 0, 0, { size: [16.4, 16.2, undefined], seen: 0 }).put('window-tall', WHITE, -8, 20, 0.1).put('window-tall', WHITE, 8, 20, 0.1).put('lace-balcony', WHITE, 0, 18, 0);
  for (const [k, w] of [['front', 34], ['back', 34], ['left', 24], ['right', 24]] as const) s[k].bays('cornice', WHITE, w, 28.2, { seen: 0 });
  at.from(0, -TOP, 0).put('terrace-ramp', GRAY, 0, 0, 42, { size: [30, undefined, 61], seen: 0, shade: 0.95 });
  at.roof('white-tiles', WHITE, { w: 34, deep: 34, rise: 10.4, up: 30, shade: 0.94 }).gables(WHITE, { w: 34, deep: 34, rise: 10.4, up: 30 });
}
function walls(p: Raise) {
  OUTLINE.forEach(([x, z, kind], i) => {
    const [at, long] = stretch(p, i), before = OUTLINE[(i + OUTLINE.length - 1) % OUTLINE.length][2];
    if (kind === 'rough') at.bays('cliff-wall', WHITE, long + 1.5, 0, { seen: 0 });
    else if (kind === 'wall') at.bays('rampart', WHITE, long + 2, 0, { seen: 0 });
    else { const half = kind === 'gate' ? 27 : 16, one = long / 2 - half; for (const s of [-1, 1]) at.from(s * (half + one / 2), 0, 0).bays('rampart', WHITE, one, 0, { seen: 0 }); if (kind !== 'gate') lesserGate(at, kind === 'plum-gate' ? 'wood' : DARK); }
    // Towers where the wall turns. The garden's own wall has none, except where it begins and ends.
    if (kind !== 'rough' ? i > 1 && (i % 2 === 0 || before === 'rough') : before !== 'rough') towered(p, x, z, 52, 1.12, { top: i % 4 ? 'dome' : 'needle', flag: i % 4 === 0 });
  });
  const gate = p.from(0, 0, 336); gate.put('palace-archway', WHITE, 0, 0, 0, { seen: 0 });
  for (const s of [-1, 1]) {
    gate.from(s * 6.5, 0, 7, s < 0 ? 0 : Math.PI).put('gilded-leaf', GOLD, 0, 0, 0, { seen: 0 }); towered(gate, s * 41, 2, 92, 1.3, { top: 'dome' });
    const face = gate.from(0, 0, s * 15, s > 0 ? 0 : Math.PI); face.bays('balustrade', WHITE, 54, 48, { z: -1, seen: 0 }); carve(face, 'andor', GOLD, 0, 35, 0.3, 11, { seen: 0 }); for (const x of [-19, 19]) face.put('lace-balcony', WHITE, x, 27, 0).put('window-tall', WHITE, x, 32, 0.1);
  }
  gate.put('sally-port', 'wood', 7.6, 0.4, 7.9, { seen: 3, shade: 0.8 }); gate.from(0, 0, 0).put('yard', WHITE, 0, 48.02, 0, { size: [55, 0.1, 29], seen: 0 });
}

/** The great court inside the gates, and the front of the palace. */
function front(p: Raise) {
  ground(p, GRAY, 0, 236, 226, 176, 0.96); ground(p, GRAY, 0, 337, 27, 29, 0.96); for (const x of [-70, 0, 70]) ground(p, GRAY, x, 244, 3, 150, 1.14, 0.33); for (const z of [180, 235, 290]) ground(p, GRAY, 0, z, 210, 3, 1.14, 0.36);
  for (const e of [-1, 1]) {
    // A wing on each side of the court, its balconies over the court.
    range(p.from(e * 142, 0, 223, (-e * Math.PI) / 2 + Math.PI), 186, 60, 3, { front: [[-93, 93]], back: [[-93, 93]], left: true, right: true }, { balconies: ['front'] });
    for (let i = 0; i < 6; i++) p.from(e * 112, 0, 142 + i * 31, (e * Math.PI) / 2).put('lantern', DARK, 0, 9, 0.8).put('lamplight', 'glow', 0, 9.15, 1.8, { seen: 1 });
  }
  const main = p.from(0, 0, 100);
  range(main, 600, 60, 3, { front: [[-300, -172], [172, 300], [-112, -64], [64, 112]], back: [[-240, -64], [64, 240]], left: true, right: true }, { balconies: ['front', 'back'] });
  const mid = range(main, 128, 100, 4, { front: [[-64, -12], [12, 64]], back: [[-64, 64]], left: [[-50, 50]], right: [[-50, 50]] }, { balconies: ['front'], roof: false });
  mid.front.put('coach-doors', GOLD, 0, FLOOR, 0.2, { size: [13.4, 16, undefined], seen: 0, shade: 0.8 }).put('coach-arch', WHITE, 0, FLOOR, 0, { size: [18.6, 18, undefined], seen: 0 }); run(mid.front, 'bay-upper', WHITE, [-12, 12], 2 * FL); run(mid.front, 'bay-upper', WHITE, [-12, 12], 3 * FL);
  mid.front.put('lace-balcony', WHITE, 0, FL + 8.3, 0.4, { seen: 0, size: [20, 7.6, 6] }); carve(mid.front, 'andor', GOLD, 0, 2 * FL - 1, 1.7, 7, { seen: 3 });
  // Wide steps of gray stone.
  for (const x of [-42, 0, 42]) mid.front.put('flight', GRAY, x, 0, 0, { size: [42, FLOOR, 26], seen: 0 });
  domed(main, 0, 4 * FL, 0, 98); for (const e of [-1, 1]) for (const z of [-1, 1]) towered(main, e * 64, z * 50, 104, 1.05, { flag: z > 0 });
  // Corner pavilions, each under a dome.
  for (const e of [-1, 1]) for (const [z, k] of [[100, 1], [-220, 0.9]] as const) { const at = p.from(e * 270, 0, z), s = range(at, 72, 72, 4, { front: true, back: true, left: true, right: true }, { roof: false, balconies: ['front', 'back', 'left', 'right'], from: 2 }); for (const q of ['front', 'back', 'left', 'right'] as const) for (const f of [0, 1]) run(s[q], f ? 'bay-upper' : 'bay-ground', WHITE, [-36, 36], f * FL); domed(at, 0, 4 * FL, 0, 64 * k); }
  towered(p, 176, 128, 126, 1.15); towered(p, -176, 128, 134, 1.15, { flag: false }); towered(p, 312, 52, 118, 1.1, { flag: false }); towered(p, -300, 52, 108, 1, { top: 'dome' });
}

// ---------- The Grand Hall ----------
const HALL = { w: 112, z0: -190, z1: 50, wall: 66 }, LONG = HALL.z1 - HALL.z0, MID = (HALL.z0 + HALL.z1) / 2, BAYS = 9;
function grandHall(p: Raise) {
  const h = p.from(0, 0, MID), one = LONG / BAYS, in0 = HALL.w / 2 - 3;
  for (const e of [-1, 1]) {
    h.put('block', WHITE, e * (HALL.w / 2 - 1.5), 0, 0, { size: [3, HALL.wall, LONG], seen: 0 }); const out = h.from((e * HALL.w) / 2, 0, 0, (-e * Math.PI) / 2), inn = h.from(e * in0, FLOOR, 0, (e * Math.PI) / 2);
    for (let i = 0; i < BAYS; i++) { const x = (i - (BAYS - 1) / 2) * one; out.put('hall-bay', WHITE, x, 0, 0, { size: [one, undefined, undefined], seen: 0 }); inn.put('hall-light', DAYLIGHT, x, 9, 0, { seen: 0, shade: 1.3 }); if (i % 2) hang(inn, 'andor', x + one / 2, 19, 0.2, 18.5, 0); }
    // Columns of sixty feet, and over them a beam and short piers up to the ceiling.
    for (let i = 0; i <= BAYS; i++) { const z = (i - BAYS / 2) * one * 0.97; h.put('hall-column', WHITE, e * 32, FLOOR, z, { seen: 0 }).put('box', WHITE, e * 32, FLOOR + 65, z, { size: [3, 16.5, 3], seen: 0 }); }
    h.put('box', WHITE, e * 32, FLOOR + 60, 0, { size: [5, 5, LONG], seen: 0, shade: 1.03 }).from(e * 29.5, 0, 0, (e * Math.PI) / 2).bays('cornice', WHITE, LONG, FLOOR + 63, { seen: 3 });
  }
  for (const e of [-1, 1]) { h.put('block', WHITE, 0, 0, e * (LONG / 2 - 1.5), { size: [HALL.w - 6, HALL.wall, 3], seen: 0 }); h.from(0, 0, e * (LONG / 2 - 1.5), e > 0 ? 0 : Math.PI).put('vault-end', WHITE, 0, HALL.wall, 0, { seen: 0 }); }
  // Lions on the wall behind the throne, and the doors at the other end.
  const far = h.from(0, FLOOR, -LONG / 2 + 3); for (const x of [-22, 22]) { far.put('box', WHITE, x, 12, 0.2, { size: [15, 17, 0.8], seen: 0, shade: 1.06 }); carve(far, 'andor', WHITE, x, 14, 0.65, 12.4, { seen: 2, shade: 0.8 }); } hang(far, 'andor', 0, 5, 0.2, 30, 0);
  h.from(0, FLOOR, LONG / 2 - 3, Math.PI).put('coach-doors', GOLD, 0, 0, 0.2, { size: [14, 17.4, undefined], seen: 0, shade: 0.8 }).put('coach-arch', WHITE, 0, 0, 0, { size: [19.4, 19.4, undefined], seen: 0 });
  h.put('box', WHITE, 0, 0, 0, { size: [HALL.w - 6, FLOOR, LONG - 6], seen: 0 }); const nx = 9, nz = 20; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) h.put('checks', REDSTONE, (i - (nx - 1) / 2) * 11.7, FLOOR, (j - (nz - 1) / 2) * 11.7, { size: [11.7, undefined, 11.7], seen: 0, shade: 1.25 });
  // The ceiling: a Lion, a queen, a battle, a Lion again.
  const show = { lion: [[SCARLET, 'field', 1.1], [SNOW, 'lion', 1.25]], queen: [[DEEP, 'field', 1.1], [SCARLET, 'queen', 1.2], [SUN, 'gold', 1.1], [SNOW, 'pale', 1.05]], battle: [[SUN, 'field', 1], [VIOLET, 'horses', 0.9], [SCARLET, 'lances', 1.1]] } as const;
  for (let i = 0; i < BAYS; i++) {
    const at = h.from(0, HALL.wall + 27, (i - (BAYS - 1) / 2) * one), what = i % 2 === 0 ? show.lion : i % 4 === 1 ? show.queen : show.battle;
    h.put('vault-bay', WHITE, 0, HALL.wall, (i - (BAYS - 1) / 2) * one, { size: [undefined, undefined, one], seen: 0 });
    for (const [y, k] of [[1.2, 1], [-1.2, 1]]) { at.put('glass-frame', DARK, 0, y, 0, { size: [22 * k, undefined, 22], seen: 0, shade: 0.9 }); for (const [mat, part, shade] of what) at.put(`glass-${part}`, mat, 0, y, 0, { size: [22 * k, undefined, 22], seen: 0, shade }); }
  }
  // The throne, on four steps of white marble under a red carpet.
  const t = h.from(0, FLOOR, -LONG / 2 + 24); for (let i = 0; i < 4; i++) t.put('box', WHITE, 0, i * 0.75, 0, { size: [34 - i * 3.4, 0.75, 26 - i * 3.4], seen: 0, shade: 1.02 + 0.03 * (i % 2) });
  for (let i = 0; i < 4; i++) t.put('box', RED, 0, i * 0.75, 0, { size: [8, 0.83, 26.2 - i * 3.4], seen: 2, shade: 1.9 }); t.put('box', RED, 0, 0, 20, { size: [8, 0.4, 16], seen: 2, shade: 1.9 });
  t.put('lion-throne', GOLD, 0, 3.05, -2, { seen: 0 }).put('throne-rubies', SCARLET, 0, 9, -3.65, { seen: 1, shade: 1.1 }); carve(t, 'andor', SNOW, 0, 9.4, -3.5, 3.3, { seen: 0, shade: 1.3 });
  for (const e of [-1, 1]) banner(h, e * 20, HALL.wall + 29, -LONG / 2 + 6);
}

/** The ranges round the two inner courts, and the courts east of the hall. */
function inner(p: Raise) {
  for (const e of [-1, 1]) {
    range(p.from(e * 270, 0, -60, (-e * Math.PI) / 2), 260, 60, 3, { front: true, back: true }, { balconies: ['front', 'back'] });
    p.put('block', WHITE, e * 270, 3 * FL, -60, { size: [44, 18, 44], seen: 0 }); domed(p, e * 270, 3 * FL + 18, -60, 46);
  }
  // The range across the back stands open where the round court is cut into it.
  const X = 150;
  range(p.from(-97, 0, -220), 406, 60, 3, { front: [[-143, 41]], back: true }, { balconies: ['front', 'back'] }); range(p.from(247, 0, -220), 106, 60, 3, { front: [[-53, -7]], back: true }, { balconies: ['back'] });
  const court = p.from(X, 0, -250, Math.PI);
  court.put('round-court', WHITE, 0, 0, 0, { seen: 0 }).put('half-ring', WHITE, 0, 0, 0.2, { seen: 0 }).put('paving-rings', WHITE, 0, 0.05, 0, { size: [88, 0.1, 88], seen: 0, shade: 0.97 });
  for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI; court.from(43.2 * Math.cos(a), 18, 43.2 * Math.sin(a), a - Math.PI / 2).put('balustrade', WHITE, 0, 0, 0, { size: [11.3, undefined, undefined], seen: 0 }); }
  pond(court, 0, 2, 41); for (const a of [0.6, 1.57, 2.54]) bench(court, 33 * Math.cos(a), 33 * Math.sin(a), a - Math.PI / 2);
  // Over its flat top a colonnade looks down into it, under a high dome.
  const head = p.from(X, 3 * FL, -183); p.put('block', WHITE, X, 0, -182, { size: [88, 3 * FL, 50], seen: 0 }); head.put('block', WHITE, 0, 0, 0, { size: [70, FL, 48], seen: 0 });
  const r = head.walls(70, 48), low = p.from(X, 0, -182).walls(88, 50); for (let f = 0; f < 3; f++) { run(low.front, f ? 'bay-upper' : 'bay-ground', WHITE, [-44, 44], f * FL); run(low.left, f ? 'bay-upper' : 'bay-ground', WHITE, [-3, 25], f * FL); run(low.right, f ? 'bay-upper' : 'bay-ground', WHITE, [-25, 3], f * FL); }
  for (const [k, w] of [['front', 70], ['back', 70], ['left', 48], ['right', 48]] as const) run(r[k], 'bay-upper', WHITE, [-w / 2, w / 2], 0);
  head.from(0, 0, -24, Math.PI).bays('palace-walk', WHITE, 84, 0, { seen: 0 }); domed(head, 0, FL, 0, 58);

  // East of the hall: a court tiled white inside a ring of columns, and beyond a wall a small oval one.
  const c = p.from(-148, 0, 10), W = 184, D = 120; ground(c, WHITE, 0, 0, W + 24, D + 12, 0.97);
  for (const [x, z, t, long] of [[0, D / 2, Math.PI, W], [0, -D / 2, 0, W], [-W / 2, 0, -Math.PI / 2, D - 20], [W / 2, 0, Math.PI / 2, D - 20]] as const) c.from(x, 0, z, t).bays('palace-walk', WHITE, long, 0, { seen: 0 });
  c.put('block', WHITE, 0, 0, -D / 2 - 3, { size: [W, FL, 6], seen: 0 }); fountain(c, 0, 0, 34, WHITE, { lilies: true }); for (const x of [-44, 44]) { bench(c, x, 0, Math.PI / 2); for (const z of [-26, 26]) c.put('jar', WHITE, x, 0.1, z).put('bush', LEAF, x, 2.6, z, { size: [4.2, 3.6, 4.2] }); }
  const o = p.from(-148, 0, -123); ground(o, WHITE, 0, 0, W, 114, 0.95); o.put('paving-rings', GRAY, 0, 0.3, 0, { size: [90, 0.1, 66], seen: 0, shade: 1.1 }).put('oval-ring', WHITE, 0, 0, 0, { seen: 0 }); fountain(o, 0, 0, 22);
  for (const x of [-68, 68]) for (const z of [-38, 38]) { tree(o, x, z, 24, { shade: 0.95 }); rose(o, x * 0.85, z * 0.55, 6, SNOW); } for (const x of [-58, 58]) bench(o, x, 0, Math.PI / 2);
  // The tallest tower, with the gong that tolls the hours; and others where the ranges meet.
  towered(p, -74, -176, 192, 1.55, { gong: true }); towered(p, 76, -172, 168, 1.35); towered(p, -240, -190, 138, 1.1); towered(p, 312, -182, 128, 1.1); towered(p, -312, -258, 112, 1.05, { top: 'dome', flag: false }); towered(p, 240, 72, 150, 1.2, { flag: false }); towered(p, 60, -262, 140, 1.15, { flag: false });
}
/** Two stableyards: the Queen's own on the east, and the main one at the back. */
function yards(p: Raise) {
  ground(p, PAVING, -430, -222, 176, 150, 0.97);
  for (const [z, t] of [[-137, Math.PI], [-307, 0]] as const) { const s = stables(p.from(-424, 0, z, t), 160, 34, 2); for (const x of [-60, -20, 20, 60]) s.front.put('lace-balcony', WHITE, x, 17 - 2.7, 0.6, { seen: 6 }); }
  // A wing joins it to the palace, with balconies over a walk of columns.
  const q = range(p.from(-322, 0, -222, Math.PI / 2), 150, 44, 2, { front: [[-75, 75]], left: true, right: true }, { from: 1, balconies: ['front'] }); q.front.bays('palace-walk', WHITE, 150, 0, { seen: 0 });
  for (const [x, z] of [[-470, -205], [-400, -240]]) p.put('trough', 'stone', x, 0, z, { seen: 2 }); p.put('yard-cart', 'wood', -480, 0, -250, { seen: 3, turn: 0.6 });

  const m = p.from(-20, 0, -490); ground(m, PAVING, 0, 8, 262, 140, 0.97);
  const back = range(p.from(-20, 0, -412), 320, 40, 2, { front: true, back: true, left: true, right: true }, { from: 0, rise: 11 });
  // One long plain balcony of white stone, and a way in between plain columns.
  back.back.put('box', WHITE, 0, FL - 1.4, 3.2, { size: [212, 1.4, 6.4], seen: 0 }); run(back.back, 'balustrade', WHITE, [-106, 106], FL, { z: 5.8, high: 3.6 }); for (let i = 0; i < 12; i++) back.back.put('box', WHITE, (i - 5.5) * 18, 0, 5.4, { size: [1.9, FL - 1.4, 1.9], seen: 0 }); back.back.put('coach-doors', 'wood', 0, 0, 1, { size: [9.4, 12.2, undefined], seen: 0 });
  for (const e of [-1, 1]) stables(m.from(e * 128, 0, 2, (e * Math.PI) / 2), 96, 34, 1);
  for (const [part, x, z, t] of [['trough', -60, 20, 0], ['trough', 60, -20, 0], ['hitchrail', -40, -30, 0.1], ['barrel', 92, 30, 0], ['barrel', 95, 33, 0], ['yard-cart', 50, 24, 0.5], ['yard-cart', 66, 30, 0.3], ['firewood', -98, 46, 1.57]] as const) m.put(part, part === 'trough' ? 'stone' : 'wood', x, 0, z, { turn: t, seen: 2 });
}

const FLORENCE: HistorySource = { work: 'Brunelleschi, Dome of the Cathedral of Florence, Smarthistory', url: 'https://smarthistory.org/brunelleschi-dome-of-the-cathedral-of-florence', note: 'Read for the ribs, the somewhat pointed outline and the lantern on top.' };
export const palace: Building = {
  id: 'royal-palace-caemlyn', name: 'The Royal Palace of Andor', place: 'caemlyn', ground: [1300, 1590], sign: null,
  // The hill with the street round its foot, and the plaza with the way down to it. Houses may stand right beside them.
  covers: [OUTLINE.map((_, i): [number, number] => { const [x, z] = pushed(i, 93); return [x, z - SHIFT]; }), Array.from({ length: 32 }, (_, i): [number, number] => [282 * Math.cos((i / 16) * Math.PI), 628 - SHIFT + 167 * Math.sin((i / 16) * Math.PI)]), [[-216, 330 - SHIFT], [216, 330 - SHIFT], [216, 560 - SHIFT], [-216, 560 - SHIFT]]],
  says: [
    { what: 'The palace crowns the highest hill of the Inner City, all pale slender spires, golden domes and stone worked like lace, and the White Lion on red flies from nearly every height.', basis: 'book', src: book('EotW', 39, ['TDR', 45], ['LoC', 1], ['WH', 7]) },
    { what: 'Two tall gilded gates, with a small door in one of them, open on the oval Queen’s Plaza. A ramp leads up to them.', basis: 'book', src: book('EotW', 40, ['TDR', 47], ['TFoH', 54], ['LoC', 10]) },
    { what: 'Inside is a court paved in gray, with stone balconies all round it and wide gray steps up into the palace.', basis: 'book', src: book('TFoH', 54) },
    { what: 'In the Grand Hall two rows of white columns sixty feet high lead past tall windows, over floors of red and white tile. In the coloured glass of its ceiling the Lion takes turns with queens and battles.', basis: 'book', src: book('TFoH', 56, ['LoC', 49], ['WH', 10]) },
    { what: 'Four steps of white marble lead up to the Lion Throne, gilded, with the Lion in moonstones on rubies.', basis: 'book', src: book('TFoH', 56, ['WH', 10]) },
    { what: 'A window in the hall’s west wall looks on a garden, a fountain with a redstone basin, a bench and a red myrtle.', basis: 'book', src: book('TFoH', 56) },
    { what: 'This is the garden that Rand falls into, with a wall of huge rough stones fitted without a seam, a flowered bank below it and a tall tree leaning over it. Inside are slate walks, fruit trees and a white bench under a leafy arbour.', basis: 'book', src: book('EotW', 40, ['TDR', 46], ['TFoH', 54]) },
    { what: 'Roses on white frames climb the palace wall there. A small court with a fish pool lies close by.', basis: 'book', src: book('TDR', 46, ['TDR', 47]) },
    { what: 'Half of this round court is cut three storeys high into the palace. The other half is a ring of stone on pale columns that reaches out into a garden.', basis: 'book', src: book('TFoH', 55) },
    { what: 'The Queen’s Stableyard lies on the east side, the main stableyard at the back, and the Plum Gate is the way in from the southeast.', basis: 'book', src: book('CoT', 11, ['WH', 7], ['ToM', 22]) },
    { what: 'A gong on the tallest tower tolls the hours.', basis: 'book', src: book('WH', 10) },
    { what: 'The gates face north.', basis: 'inferred', src: book('WH', 7, ['TFoH', 19], ['LoC', 10]), why: 'The main stables are at the back, and elsewhere they are called the south stables.' },
    { what: 'The plan: which court lies beside which, where Elayne’s garden is, and how the ranges join.', basis: 'guess', why: 'The books tell of the rooms and courts one at a time and never how they fit together. We put the garden close to the plaza, since Rand could see the gates from its wall.' },
    { what: 'Eight ribs climb each dome to a small lantern on its crown.', basis: 'history', read: [FLORENCE], why: 'The books say golden and leave the shape to us. The ribbed, slightly pointed dome of Florence was a proud city’s answer to the same wish.' },
    { what: 'How many domes, towers and storeys there are, and all sizes but the columns, the steps of the throne and the height of the garden wall.', basis: 'guess', why: 'The books give no numbers for them.' },
  ],
  build(whole) {
    const b = whole.from(0, 0, -SHIFT), p = b.from(0, TOP, 0);
    for (const s of [...strips(), ...OUTLINE.map((_, i) => { const [ax, az] = OUTLINE[i], [cx, cz] = OUTLINE[(i + 1) % OUTLINE.length]; return { x: (ax + cx) / 2, z: (az + cz) / 2, w: Math.hypot(cx - ax, cz - az) + 4, d: 8, turn: Math.atan2(cz - az, cx - ax) }; })]) b.put('terrace', GRASS, s.x, 0, s.z, { size: [s.w, TOP - 0.8, s.d], turn: s.turn, seen: 0 });
    b.put('terrace-hill', GRASS, 0, 0, 0, { seen: 0 });
    approach(b); walls(p); front(p); grandHall(p); inner(p); yards(p);
    eastGarden(b, p); hallGarden(p); northWest(p); west(p); southGarden(p); servants(p);
  },
};
