// Lord Tellaen's log manor in the pine hills, and how log walls go up.
import { GROUND, WORN } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import { DARK } from '../../layers/settlements/kits';
import { book, lamp } from './build';

/** Logs on all four walls of a box, and their crossed ends at its corners. */
export function logs(b: Raise, w: number, d: number, h: number, shade = 1.15) {
  const s = b.walls(w, d), rows = Math.max(1, Math.round(h / 10)), one = h / rows;
  for (let k = 0; k < rows; k++) {
    for (const [side, wide] of [[s.front, w], [s.back, w], [s.left, d], [s.right, d]] as const) side.bays('logs', 'wood', wide, k * one, { size: [undefined, one], seen: 0, shade });
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.put('log-crossing', 'wood', (x * w) / 2, k * one, (z * d) / 2, { size: [undefined, one, undefined], seen: 4, shade });
  }
  return s;
}
/** A log house with its ridge along the front. */
function house(b: Raise, w: number, deep: number, h: number, rise: number) {
  const r = { w, deep, rise, up: h }, lip = (2 * rise) / deep; // the gable reaches out over the logs, or light shows at its foot
  b.put('body', 'wood', 0, 0, 0, { size: [w, h, deep], seen: 0, shade: 1.1 }).roof('shakes', 'wood', { ...r, shade: 1.4 }).gables('wood', { ...r, deep: deep + 2, rise: rise + lip, up: h - lip, shade: 1.1 });
  return logs(b, w, deep, h);
}
const light = (side: Raise, x: number, y: number, tall = 6, wide = 6) => side.put('window', 'wood', x, y, 0.7, { size: [wide, tall, undefined], shade: 1.4 });
function trees(b: Raise, x: number, z: number, i: number) {
  b.tree(x, z, b.between(38, 66), { kind: (i * 7) % 3 === 0 ? 'pine' : 'fir' });
}

export const tellaen: Building = {
  id: 'tellaens-manor', name: 'Lord Tellaen’s log manor', place: 'tellaens-manor', ground: [330, 400],
  sign: null,
  says: [
    { what: 'The log house is alone among pine-forested hills in the east of Arad Doman.', basis: 'book', src: book(['TGS', 1]) },
    { what: 'Thick logs of pine and cedar make the outer walls and pine planks the inner ones. It is large and lavish, and made to seem a simple home in the woods, as rich Domani like it.', basis: 'book', src: book(['TGS', 1]) },
    { what: 'It has two floors, and from an upper window one looks down on the green.', basis: 'book', src: book(['TGS', 1]) },
    { what: 'The green before it is wide, and more brown than green this spring, with rows of fir and pine along its edges.', basis: 'book', src: book(['TGS', 1]) },
    { what: 'It stands on a low hill. A small stream runs past below, to the left of the green. That is for the land to show, and is not built here.', basis: 'book', src: book(['TGS', 1], ['TGS', 11]) },
    { what: 'Later a fire opens a hole fifteen feet wide where the front door was.', basis: 'book', src: book(['TGS', 11], ['TGS', 22]) },
    { what: 'Two wings that stand forward, a porch between them, shingles, and hearths of river stone.', basis: 'guess', why: 'The plan is never told. A fireplace is mentioned in one room.' },
    { what: 'The stable and the woodshed.', basis: 'guess', why: 'A lord’s retreat far from any town needs both.' },
  ],
  build(b) {
    b.put('yard', WORN, 0, 0.05, 60, { size: [215, 0.3, 270], seen: 0, shade: 0.95 }).put('yard', GROUND, 0, 0.3, -38, { size: [110, 0.3, 46], seen: 0 }).put('strip', GROUND, 0, 0.3, 82, { size: [11, 0.3, 226], seen: 0 });
    const at = b.from(0, 0, -96), W = 74, D = 42, H = 21.5, main = house(at, W, D, H, 18);
    for (const s of [-1, 1]) {
      const wing = at.from(s * 46, 0, 8, Math.PI / 2), walls = house(wing, 70, 34, H, 17); // its ridge runs away from the green
      const [gable, back, out] = [walls.left, walls.right, s > 0 ? walls.back : walls.front];
      for (const x of [-9, 9]) { light(gable, x, 3, 6.4); light(back, x, 3, 6); light(back, x, 13.2, 6); }
      gable.put('window-door', 'wood', 0, 13, 0.7, { size: [6.4, 7.8, undefined], shade: 1.35 }).put('balcony', 'wood', 0, 10.8, 0.6, { size: [18, undefined, undefined], shade: 1.35 });
      for (const side of [gable, back]) side.put('window-small', 'wood', 0, H + 5.5, 0.1, { size: [3, 3, undefined], shade: 1.3 });
      for (let i = 0; i < 5; i++) for (const y of [3, 13]) if (i !== 2) light(out, (i - 2) * 12.4, y, 6);
      // A stack of river stone up the outer wall.
      out.put('block', 'stone', 0, 0, 1.9, { size: [8, H + 2, 4.4], seen: 0 }).put('chimney', 'stone', 0, H + 1.5, 1.4, { size: [5.4, 21, 5], seen: 0 });
    }
    // Between the wings: the porch, and a walk above it.
    const f = main.front, wide = 56, out = 11;
    f.put('block', 'stone', 0, 0, out / 2, { size: [wide, 1.3, out], seen: 0 }).put('steps', 'stone', 0, -0.2, out, { size: [6.7, 1.4, 2.8] });
    f.put('door', 'wood', 0, 1.3, 0.7, { size: [7.2, 9, undefined], shade: 1.5 }).parts.at(-1)!.when = 'tellaens-door';
    // What the fire leaves of the front: a hole fifteen feet wide, burned ends round it, and soot up the wall.
    const from = b.parts.length;
    f.put('box', DARK, 0, 1.3, 0.35, { size: [15, 12.5, 1.6], seen: 0, shade: 0.3 }).put('box', DARK, 0, 13.6, 0.3, { size: [22, 7.6, 1.3], seen: 0, shade: 0.5 });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) f.put('box', DARK, s * (8.2 + 1.6 * ((i * 5) % 3)), 1.3 + i * 2.1, 0.5, { size: [3.4, 1.9, 1.7], seen: 2, shade: 0.42 });
    for (const [i, x] of [-9, -4, 3, 8].entries()) f.put('box', DARK, x, 1.2, 4 + 2 * (i % 2), { size: [7, 0.9, 0.9], turn: i * 1.1, seen: 2, shade: 0.5 });
    for (const q of b.parts.slice(from)) q.when = 'tellaens-burn';
    for (const x of [-20, -11, 11, 20]) light(f, x, 3.2, 6.2);
    for (const x of [-20, -10, 0, 10, 20]) light(f, x, 14, 5.8);
    f.bays('porch-roof', 'wood', wide, 9.6, { seen: 0, shade: 1.4, size: [undefined, 3.6, 12.4] });
    for (let i = 0; i < 6; i++) f.put('log-post', 'wood', (i / 5 - 0.5) * (wide - 6), 1.3, out - 0.9, { size: [undefined, 8.6, undefined], seen: 2, shade: 1.3 });
    for (const s of [-1, 1]) for (const k of [1, 2]) f.put('log-rail', 'wood', s * k * 10 + s * 5, 1.3, out - 0.9, { size: [9, undefined, undefined], shade: 1.3 });
    for (const s of [-1, 1]) { lamp(f, s * 5.4, 6, 0.8); f.put('bench', 'wood', s * 16, 1.3, 2, { shade: 1.3 }); }
    for (let i = 0; i < 5; i++) { if (i !== 1) light(main.back, (i - 2) * 11, 3, 6); light(main.back, (i - 2) * 11, 13.2, 6); }
    main.back.put('door', 'wood', -11, 0.6, 0.7, { size: [5, 7.6, undefined], shade: 1.3 }).put('steps', 'stone', -11, -0.6, 0.7).put('firewood', 'wood', 4, 0, 0.8, { size: [12, 5.4, undefined], shade: 1.1 }).put('barrel', 'wood', 14, 0, 2.4);
    at.put('chimney', 'stone', -12, H + 11, 0, { size: [5.2, 16, 4.8], seen: 0 }).put('well', 'stone', 20, 0, -40);

    const barn = b.from(112, 0, -152, -0.5), walls = house(barn, 52, 26, 12.5, 14); // it turns its doors to the house
    for (const x of [-13, 13]) walls.front.put('barn-door', 'wood', x, 0, 0.8, { size: [10, 10, undefined], shade: 1.25 });
    walls.front.put('window-small', 'wood', 0, 5, 0.7, { shade: 1.3 }).put('hitchrail', 'wood', 0, 0, 9).put('trough', 'stone', 22, 0, 6); walls.left.put('barn-door', 'wood', 0, 12, 0.1, { size: [8, 7.6, undefined], shade: 1.1 });
    b.put('yard', GROUND, 102, 0.1, -128, { size: [62, 0.25, 36], turn: -0.5, seen: 0 });
    const shed = b.from(-112, 0, -128, 0.4); shed.put('block', 'wood', 0, 0, -3, { size: [26, 10.8, 1], seen: 0, shade: 0.9 }); shed.from(0, 0, -2.5).bays('porch-roof', 'wood', 28, 8, { size: [undefined, 3.4, 11], seen: 0, shade: 1.3 });
    for (const x of [-12.5, 0, 12.5]) shed.put('log-post', 'wood', x, 0, 7, { size: [undefined, 8.4, undefined], seen: 2 }); for (const x of [-7, 6]) shed.put('firewood', 'wood', x, 0, -2.4, { size: [11.5, 6.5, undefined], shade: 1.1 });

    for (const s of [-1, 1]) for (const row of [0, 1]) for (let i = 0; i < 10 - row; i++) trees(b, s * (122 + row * 24 + b.between(-3, 3)), -56 + row * 12 + i * 25 + b.between(-4, 4), i + row * 3);
    for (const [x, z] of [[-92, -176], [-58, -182], [-22, -178], [14, -184], [48, -177], [78, -186], [-142, -165], [-148, -92], [146, -100], [150, -182]]) trees(b, x, z, Math.round(x));
  },
};
