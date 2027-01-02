// A salt merchant's house in Jurador: three storeys round a court, with a columned walk over the street.
import { GROUND, TILE } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';

const FLOOR = 11.5, H = 3 * FLOOR;
/** A range of the house under its own roof. */
function range(b: Raise, w: number, d: number) {
  const s = b.walls(w, d), rise = d * 0.4;
  b.put('body', 'stone', 0, 0, 0, { size: [w, H, d], seen: 0, shade: 1.08 });
  b.roof('tiles', TILE, { w, deep: d, rise, up: H }).gables('stone', { w, deep: d, rise, up: H, shade: 1.08 });
  for (const k of ['front', 'back', 'left', 'right'] as const) { const wide = k === 'front' || k === 'back' ? w : d; for (let f = 0; f < 3; f++) s[k].bays('ashlar', 'stone', wide, f * FLOOR, { size: [undefined, FLOOR], seen: 0, shade: 1.08 }); s[k].bays('footing', 'stone', wide, 0, { size: [undefined, 2], shade: 0.95 }); }
  return s;
}
export const saltHouse: Building = {
  id: 'jurador-salt-house', name: 'A salt merchant’s house', place: 'jurador', ground: [130, 120], sign: null,
  says: [
    { what: 'Three storeys of stone where the neighbours have two, on about eight times their ground.', basis: 'book', src: [{ book: 'CoT', ch: 29 }] },
    { what: 'A walk between columns looks over the street, with white ironwork closing the gaps.', basis: 'book', src: [{ book: 'CoT', ch: 29 }] },
    { what: 'Reddish tile covers the roof.', basis: 'book', src: [{ book: 'CoT', ch: 29 }] },
    { what: 'Iron screens guard the lower windows.', basis: 'inferred', src: [{ book: 'CoT', ch: 29 }], why: 'Most houses in the town have them.' },
    { what: 'The court behind has a well, and a wall closes it in, with a gate for wagons.', basis: 'guess', why: 'Nothing is told of the inside. So large a house needs light in its middle, and the salt has to come and go.' },
    { what: 'Which floor the walk is on, and all sizes but the share of ground.', basis: 'guess', why: 'It is only said to overlook the street.' },
  ],
  build(b) {
    b.put('strip', 'stone', 0, 0, 51, { size: [126, 0.12, 16], seen: 0 }).put('yard', GROUND, 0, 0, -14, { size: [60, 0.1, 78], seen: 0 });
    const front = b.from(0, 0, 26), f = range(front, 108, 32);
    for (let i = 0; i < 10; i++) f.front.put('walk', 'whitestone', (i - 4.5) * 10.2, FLOOR + 0.2, 0.1, { size: [10.2, FLOOR - 0.3, undefined], seen: 0 });
    for (const x of [-46, -35, -24, -13, 13, 24, 35, 46]) f.front.put('arch-window', 'whitestone', x, 3, 0.3, { size: [4.4, 7, undefined] }).put('grille', 'whitestone', x, 2.8, 0.35, { size: [5, 7.4, undefined] });
    for (const x of [-46, -35, -24, -12, 0, 12, 24, 35, 46]) f.front.put('arch-window', 'whitestone', x, 2 * FLOOR + 2.4, 0.3, { size: [4.4, 7, undefined] });
    f.front.put('arch-door', 'wood', 0, 0.6, 0.3, { size: [6.6, 9.8, 0.8], shade: 1.35 }).put('steps', 'stone', 0, -0.3, 0.3, { size: [6, undefined, undefined] });
    for (const x of [-5.6, 5.6]) f.front.put('lantern', 'metal', x, 6.6, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x, 6.75, 1.3, { seen: 1 });
    for (const x of [-20, -7, 7, 20]) for (const k of [0, 1, 2]) f.back.put('arch-window', 'wood', x, k * FLOOR + 2.8, 0.3, { size: [4, 6.6, undefined], shade: 1.2 });
    for (const side of [f.left, f.right]) for (const x of [-8, 8]) for (const k of [0, 1, 2]) side.put('arch-window', 'wood', x, k * FLOOR + 2.8, 0.3, { size: [4, 6.6, undefined], shade: 1.2 });
    for (const s of [-1, 1]) {
      const wing = b.from(s * 41, 0, -18, s * (Math.PI / 2)), w = range(wing, 56, 26);
      for (const side of [w.front, w.back]) for (const x of [-20, -7, 7, 20]) for (const k of [0, 1, 2]) side.put('arch-window', 'wood', x, k * FLOOR + 2.8, 0.3, { size: [4, 6.6, undefined], shade: 1.2 });
      wing.put('chimney', 'stone', 8, H + 6, 0, { size: [undefined, 13, undefined], seen: 0 });
      front.put('chimney', 'stone', s * 30, H + 8, -2, { size: [undefined, 14, undefined], seen: 0 });
      // The wall across the back, and the gate in it.
      b.put('box', 'stone', s * 18, 0, -45, { size: [22, 12, 2.2], seen: 0, shade: 1.05 }).put('box', 'stone', s * 18, 12, -45, { size: [22.4, 0.7, 2.8], shade: 1.15 });
      b.from(s * 6.4, 0, -42.6).put('box', 'wood', 0, 0.3, 0, { size: [0.5, 10, 6.2], shade: 1.05 });
    }
    b.put('box', 'stone', 0, 12, -45, { size: [15.6, 2.4, 2.4], seen: 0, shade: 1.08 });
    b.put('trough', 'stone', 12, 0, -30);
    for (const [x, z] of [[20, -4], [22.6, -5], [21, -7.6], [23.4, -8.4]]) b.put('barrel', 'wood', x, 0, z, { shade: b.between(1, 1.3) });
  },
};
