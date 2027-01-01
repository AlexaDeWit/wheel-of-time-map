// Outside the city: one of the great farms that feed it, and a cheese-maker's house in Dorlan.
import type { Building, Raise } from '../format';
import { YARD, book, chimneys, fieldWall, house, line, rubbled, SIDES, type Main } from './build';
import { CHEESE, GRAY, GRAYED, SLATE, SLATED, THATCH } from './mats';

type Mat = Main['body'];
/** A house or a barn of field stone. */
function stone(b: Raise, m: Pick<Main, 'w' | 'deep' | 'h' | 'rise'> & { storeys?: number; body?: Mat; tone?: number }) {
  const body = m.body ?? 'stone', tone = m.tone ?? 1, k: Main = { storeys: 1, ...m, body, roof: SLATE, cover: 'slates', tone: SLATED }, w = house(b, k);
  if (tone !== 1) for (const p of b.parts.slice(-60)) if (p.mat === body && (p.shape === 'body' || p.shape.endsWith('gable-wall'))) p.shade = tone;
  rubbled(w, k, body, SIDES, tone);
  return { w, m: k };
}
const shutters = (wall: ReturnType<typeof stone>['w']['front'], xs: readonly number[], y: number, high = 4.6) => { for (const x of xs) wall.put('window', 'wood', x, y, 0.32, { size: [5.6, high, undefined] }); };
const door = (wall: ReturnType<typeof stone>['w']['front'], x: number) => wall.put('door', 'wood', x, 0.8, 0.35, { shade: 1.2 }).put('steps', 'stone', x, -0.3, 0.35, { size: [5.4, 1.1, undefined] });
/** A cow or horse barn, its great doors in the long side. */
function barn(b: Raise, w: number, deep: number, h: number, rise: number, more: { body?: Mat; tone?: number } = {}) {
  const at = stone(b, { w, deep, h, rise, ...more }), n = w > 70 ? [-w * 0.22, w * 0.22] : [0];
  for (const k of ['front', 'back'] as const) { for (const x of n) at.w[k].put('barn-door', 'wood', x, 0, 0.35, { size: [12.6, 12, undefined], seen: 0 }); for (let i = 0; i < 6; i++) { const x = ((i + 0.5) / 6 - 0.5) * w * 0.94; if (n.every((q) => Math.abs(q - x) > 8)) at.w[k].put('hatch', 'stone', x, h > 15 ? 10.5 : 5, 0.35, { size: [3, 4.4, undefined] }); } }
  for (const k of ['left', 'right'] as const) at.w[k].put('barn-door', 'wood', 0, h + 1, 0.12, { size: [7.8, 7.5, undefined] }).put('hatch', 'stone', -deep * 0.26, 5, 0.35).put('hatch', 'stone', deep * 0.26, 5, 0.35);
  return at;
}
function tree(b: Raise, x: number, z: number, t: number) { b.put('trunk', 'trunk', x, 0, z, { size: [t * 0.07, t * 0.5, t * 0.07], seen: 4 }).put('crown', 'leaf', x, t * 0.28, z, { size: [t * 0.9, t * 0.8, t * 0.9], turn: b.rng() * 6, seen: 0, shade: b.between(0.85, 1.1) }); }

const farm: Building = {
  id: 'tar-valon-farm', name: 'A farm near Tar Valon', place: 'tar-valon', ground: [400, 360], sign: null,
  says: [
    { what: 'The farms that feed Tar Valon cover most of the land: sprawling houses and tall barns of stone or brick among fields with stone walls.', basis: 'book', src: book('CoT', 16, ['KoD', 1]) },
    { what: 'Slate tops a house more often than thatch.', basis: 'book', src: book('CoT', 16) },
    { what: 'Small woods stand between the farms, some of them cut over and over for poles.', basis: 'book', src: book('CoT', 16) },
    { what: 'Cows, sheep and pigs.', basis: 'inferred', src: book('KoD', 1), why: 'Siuan names them as what every farmer has.' },
    { what: 'The house has grown by a wing at a time, round a yard with the barns across from it.', basis: 'guess', why: 'The books call such houses sprawling, and do not say how they came to be so.' },
    { what: 'Every size, and the plan of yard, pens and orchard.', basis: 'guess', why: 'No farm here is ever visited.' },
  ],
  build(b) {
    const main = b.from(-44, 0, 74), { w, m } = stone(main, { w: 66, deep: 27, h: 20, rise: 17.5, storeys: 2 });
    line(w, m, 'footing', 'stone', 0, ['front'], 1.6); door(w.front, 0); door(w.back, 8);
    shutters(w.front, [-26, -13, 13, 26], 3); shutters(w.front, [-26, -13, 0, 13, 26], 12.8); shutters(w.back, [-26, -12, 24], 3); shutters(w.back, [-26, -12, 4, 24], 12.8); shutters(w.left, [-5, 5], 12.8); shutters(w.left, [0], 3); w.left.put('window-small', 'wood', 0, 23.5, 0.1); w.right.put('window-small', 'wood', 0, 23.5, 0.1);
    chimneys(main, m, [-0.43, 0.43], false); chimneys(main, m, [0.06]);
    // A wing back along the yard, lower, and a second built on to its end.
    const wing = b.from(-64, 0, 37, Math.PI / 2), W = stone(wing, { w: 50, deep: 23, h: 11, rise: 14.5 }); door(W.w.back, -4); shutters(W.w.back, [-17, 9], 3.2); shutters(W.w.front, [-16, -4, 8, 18], 3.2); chimneys(wing, W.m, [-0.3], false);
    const end = b.from(-64, 0, -3, Math.PI / 2), E = stone(end, { w: 32, deep: 18, h: 8.5, rise: 11.5 }); E.w.back.put('barn-door', 'wood', -5, 0, 0.35, { size: [7.8, 7.4, undefined] }); E.w.back.put('window-small', 'wood', 8, 4, 0.35); E.w.back.put('firewood', 'wood', 12, 0, 0.5, { size: [6, 4, undefined] });
    const side = b.from(6, 0, 72), S = stone(side, { w: 34, deep: 20, h: 10.5, rise: 13 }); door(S.w.front, -8); shutters(S.w.front, [3, 11.5], 3); shutters(S.w.back, [-9, 6], 3); chimneys(side, S.m, [0.38], false);
    // The great barn across the yard, and the cowshed along its open side.
    barn(b.from(-8, 0, -62), 92, 40, 20, 27); barn(b.from(64, 0, 8, -Math.PI / 2), 62, 26, 12, 17);
    b.put('yard', YARD, 0, 0, 12, { size: [108, 0.1, 112], seen: 0 }).put('well', 'stone', -26, 0, 34).put('trough', 'stone', 42, 0, 20, { turn: Math.PI / 2 }).put('trough', 'stone', 42, 0, -6, { turn: Math.PI / 2 }).put('grain-cart', 'wood', 14, 0, -14, { turn: 2.4, seen: 0 });
    for (const [x, z, k] of [[62, -76, 1.1], [84, -62, 1], [80, -90, 0.95]]) b.put('haystack', THATCH, x, 0, z, { size: [16 * k, 14 * k, 16 * k], turn: x, seen: 0, shade: 1.15 });
    // Walls: the yard, the road in front, and the fields all round.
    fieldWall(b, [-198, 112], [-22, 112]); fieldWall(b, [-2, 112], [198, 112]); b.put('strip', YARD, 0, 0, 146, { size: [398, 0.1, 24], seen: 0 }).put('strip', YARD, -12, 0.02, 112, { size: [14, 0.1, 62], seen: 0 }); 
    fieldWall(b, [-198, 112], [-198, -178]); fieldWall(b, [198, 112], [198, -178]); fieldWall(b, [-198, -178], [198, -178]); fieldWall(b, [108, 112], [108, 0]);
    for (let i = 0; i < 12; i++) tree(b, -178 + (i % 4) * 25, 32 + Math.floor(i / 4) * 27, b.between(15, 19)); // the orchard
    for (let i = 0; i < 10; i++) tree(b, 120 + b.rng() * 68, -48 - b.rng() * 118, b.between(20, 36)); // a little wood
    for (let i = 0; i < 7; i++) b.put('mound', 'leaf', -74 + i * 7.5, 0, 101, { size: [6.4, 1.6, 8], seen: 3, shade: b.between(0.9, 1.3) });
  },
};

const dorlan: Building = {
  id: 'dorlan-house', name: 'A house in Dorlan', place: 'dorlan', ground: [150, 200], sign: null,
  says: [
    { what: 'Gray stone under slate, with a cowbarn a little way behind. Fifteen of these make the whole village.', basis: 'book', src: book('CoT', 'prologue') },
    { what: 'By custom Dorlan’s cheeses go to the White Tower, and nowhere else.', basis: 'book', src: book('CoT', 'prologue') },
    { what: 'Master Burlow, the mayor, has the largest house. It has an upper floor, shutters, a stout door with a stone step, and two rooms to spare.', basis: 'book', src: book('CoT', 'prologue') },
    { what: 'This is drawn as his.', basis: 'guess', why: 'It is the one house there that the story goes into.' },
    { what: 'The dairy beside it, with cheeses set out to dry under its eaves, and the walled field.', basis: 'guess', why: 'Cheese for the Tower must be made somewhere. The book shows only snow.' },
    { what: 'Before it runs what is left of a road to a city that has been gone for centuries.', basis: 'book', src: book('CoT', 'prologue') },
  ],
  build(b) {
    const at = b.from(-14, 0, 52), { w, m } = stone(at, { w: 52, deep: 26, h: 20, rise: 17, storeys: 2, body: GRAY, tone: GRAYED });
    door(w.front, 0); door(w.back, -6); shutters(w.front, [-20, -10, 10, 20], 3); shutters(w.front, [-20, -10, 0, 10, 20], 12.8); shutters(w.back, [-19, 8, 19], 3); shutters(w.back, [-19, -6, 8, 19], 12.8); for (const k of ['left', 'right'] as const) { shutters(w[k], [0], 12.8); w[k].put('window-small', 'wood', 0, 23.5, 0.1); }
    chimneys(at, m, [-0.42, 0.42], false); w.front.put('bench', 'wood', 15, 0, 1.7);
    const dairy = b.from(27, 0, 51), D = stone(dairy, { w: 30, deep: 20, h: 9.5, rise: 12.5, body: GRAY, tone: GRAYED }); door(D.w.front, 9); D.w.front.put('window-small', 'wood', 1, 4.4, 0.35);
    for (const x of [-8.6]) D.w.front.put('cheese-shelf', 'wood', x, 0, 0.45, { size: [9.6, 5.6, 2] }).put('cheeses', CHEESE, x, 0, 0.47, { size: [8.9, 5.4, 1.9], seen: 1.6, shade: 1.15 });
    for (const x of [-9, 8]) D.w.back.put('hatch', 'stone', x, 4.4, 0.35);
    D.w.right.put('barrel', 'wood', -4, 0, 2).put('barrel', 'wood', -1.4, 0, 2).put('trough', 'stone', 5, 0, 2);
    barn(b.from(0, 0, -46), 68, 30, 12, 19, { body: GRAY, tone: GRAYED });
    b.put('yard', YARD, 2, 0, 4, { size: [72, 0.1, 74], seen: 0 }).put('well', 'stone', -24, 0, 14).put('haystack', THATCH, 54, 0, -42, { shade: 1.15, seen: 0 }).put('trough', 'stone', 18, 0, -18).put('firewood', 'wood', -42, 0, 46, { turn: Math.PI / 2 });
    fieldWall(b, [-72, 72], [-72, -96], GRAY, GRAYED); fieldWall(b, [-72, -96], [72, -96], GRAY, GRAYED); fieldWall(b, [72, -96], [72, 72], GRAY, GRAYED); fieldWall(b, [-72, 72], [-44, 72], GRAY, GRAYED); fieldWall(b, [46, 72], [72, 72], GRAY, GRAYED);
    b.put('strip', YARD, 0, 0, 86, { size: [148, 0.1, 18], seen: 0 }); for (let i = 0; i < 9; i++) b.put('terrace', 'stone', b.between(-68, 68), 0, b.between(80, 93), { size: [b.between(3, 5.5), 0.22, b.between(2.4, 4)], turn: b.between(-0.2, 0.2), seen: 2, shade: 0.9 });
  },
};
export const country: Building[] = [farm, dorlan];
