// Emond's Field at work: Master Luhhan's forge, Master Thane's mill, and the bridges over the Winespring Water.
// Laid out to fit layers/settlements/emonds-field.ts.
import { DARK, GROUND as YARD, THATCH, WATER } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';
import { BROWN as LEATHER } from '../travelers/stuffs';
import { book, chimney, doorway, lamp, lights, raise, SIZES, spread, unsigned, type Frame } from './build';

/** Boards on a foot of stone, and open towards the road. */
function smithy(b: Raise) {
  const W = 34, D = 28, H = 11, rise = 20, T = 1.6, s = b.walls(W, D), roof = { w: W, deep: D, rise, up: H }, in2 = b.walls(W - 2 * T, D - 2 * T);
  for (const [x, z, w, d] of [[0, -D / 2 + T / 2, W, T], [-W / 2 + T / 2, T / 2, T, D - T], [W / 2 - T / 2, T / 2, T, D - T]]) b.put('block', 'wood', x, 0, z, { size: [w, H, d], seen: 0, shade: 0.95 });
  for (const k of ['back', 'left', 'right'] as const) { const wide = k === 'back' ? W : D; s[k].bays('boards', 'wood', wide, 1.2, { size: [undefined, H - 1.2], seen: 0 }); s[k].bays('footing', 'stone', wide + 0.5, 0, { size: [undefined, 1.8], seen: 0 }); }
  for (const e of [-1, 1]) s.front.put('block', 'wood', e * (W / 2 - 1), 0, -0.4, { size: [2, H, 1.4], seen: 0 });
  b.roof('thatch', THATCH, roof).gables('wood', roof);
  for (const x of [-5.6, 5.6]) s.front.put('post-braced', 'wood', x, 0, -0.7, { size: [undefined, 9.3, undefined], seen: 0 });
  s.front.put('box', 'wood', 0, 9.1, -0.7, { size: [W, 1, 1], seen: 0, shade: 0.9 });
  for (const e of [s.left, s.right]) e.put('window-small', 'wood', 0, H + 5, 0.1);
  s.left.put('window', 'wood', 3, 3.6, 0.3); s.back.put('window', 'wood', -12.5, 3.6, 0.3); s.right.put('barn-door', 'wood', -6, 0, 0.3, { size: [7.8, 7.8, undefined], shade: 0.95 });

  // Inside: the fire at the back, the bellows at its side, and the anvil a step away from it.
  b.put('yard', YARD, 0, 0.05, 1, { size: [36, 0.12, 30], seen: 0, shade: 0.75 });
  const back = b.from(0, 0, -D / 2 + T);
  back.put('forge-hearth', 'stone', -4, 0, 0, { seen: 3, shade: 0.8 }).put('embers', 'glow', -4, 2.8, 2.7, { seen: 1 });
  b.put('bellows', LEATHER[0], -11.6, 0, -8.4, { size: [undefined, 7, undefined], turn: -Math.PI / 2, seen: 3, shade: LEATHER[1] });
  b.put('stump', 'wood', -3, 0, 0.6).put('anvil', DARK, -3, 2, 0.6, { turn: 0.25, shade: 1.3, seen: 2 }).put('stump', 'wood', 5, 0, 2).put('anvil', DARK, 5, 2, 2, { turn: -0.5, size: [2.9, 1.15, 0.95], shade: 1.3, seen: 2 });
  b.put('barrel', 'wood', 1.8, 0, -7.6, { size: [2.6, 2.4, 2.6], shade: 0.8 }).put('barrel', 'wood', 4.7, 0, -8, { size: [2.6, 2.4, 2.6], shade: 0.9 }); // to quench in
  for (const [side, x] of [[in2.back, -7], [in2.left, -3]] as const) side.from(0, 0, 0, Math.PI).put('smith-tools', 'wood', x, 4, 0.05, { seen: 2 }); // on the inner faces
  b.put('table', 'wood', 11.4, 0, -9.4, { size: [7.6, 2.8, 2.8], shade: 0.8 });
  b.put('grindstone', 'stone', 11, 0, 3, { turn: 0.4 });
  chimney(b, { w: W, deep: D, h: H, rise }, -4, -7, 4.5, 5);
  return s;
}

export const forge: Building = {
  id: 'luhhans-forge', name: 'Luhhan’s forge and house', place: 'emonds-field', ground: [116, 92],
  sign: unsigned('A horseshoe over an anvil.'),
  says: [
    { what: 'Haral Luhhan, the blacksmith, has his forge and his house in the village. On Winternight the Trollocs went for both before anything else, and burned them.', basis: 'book', src: book('EotW', 8, ['EotW', 10]) },
    { what: 'The two stand side by side, near the edge of the village.', basis: 'inferred', src: book('EotW', 3, ['EotW', 8]), why: 'They burned together, and a rider who watched the smithy stood at the edge of the village.' },
    { what: 'Alsbet Luhhan lets no smith’s work into the house. Her husband has to sharpen her knives outside.', basis: 'book', src: book('EotW', 27) },
    { what: 'He works at more than one anvil, with great leather bellows that have long handles.', basis: 'book', src: book('TSR', 45) },
    { what: 'Built again after Winternight, then burned by the Whitecloaks. For a time he works under an open shed near the Green.', basis: 'book', src: book('TSR', 29, ['TSR', 45]) },
    { what: 'The smithy has wooden walls with windows, and barrels beside the hearth to quench in.', basis: 'inferred', src: book('ToM', 'prologue'), why: 'Perrin works in such a room in a dream, and the same dream then shows it as Master Luhhan’s smithy.' },
    { what: 'A stone foot, thatch, and a front that opens towards the road. The house is white, like its neighbours.', basis: 'guess', why: 'None of this is told. The inn has the only tiles in the village.' },
    { what: 'Iron bars against the wall, charcoal under a lean-to, a grindstone, a trough and a cart that waits for mending.', basis: 'guess', why: 'What a country smith needs about him.' },
    SIZES,
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 20, { size: [100, 0.1, 42], seen: 0 });
    const f = b.apart(-24, 0), s = smithy(f);
    signs(s.front, 15.4, 6.3, [['emblem-anvil', DARK, 0.7], ['emblem-shoe', 'metal', 0.9]]);
    s.left.put('iron-bars', DARK, -8, 0, 0.5, { shade: 1.2 }).put('cart-wheel', 'wood', 9.6, 0, 0.5);
    // Charcoal, kept dry.
    s.back.from(-4, 0, 0).put('rubble', DARK, 0, 0, 4, { size: [8, 2.4, 4.6], shade: 0.35, seen: 3 }); for (const x of [-9, 1]) s.back.put('post-braced', 'wood', x, 0, 7, { size: [4.7, 7, undefined], seen: 2 });
    s.back.put('lean-roof', THATCH, -4, 6.4, 0, { size: [12.6, undefined, undefined], seen: 0 });
    f.put('trough', 'stone', 0, 0, 19.6); b.apart(-36, 24).put('hitchrail', 'wood', 0, 0, 0); b.apart(-2, 27).put('cart', 'wood', 0, 0, 0, { turn: 0.35 });

    const H: Frame = { w: 36, deep: 24, h: 17.4, rise: 19.5, floors: 2 }, at = b.apart(27, -4), h = raise(at, H);
    for (const y of [2.9, 11]) { lights(h.front, y < 9 ? [-12, 12] : [-12, 0, 12], y); lights(h.back, y < 9 ? [-12, 1] : [-12, 0, 12], y); for (const k of ['left', 'right'] as const) lights(h[k], [0], y, 4.8, 5.6); }
    doorway(h.front, 0); doorway(h.back, 12); lamp(h.front, -3.6);
    for (const k of ['left', 'right'] as const) h[k].put('window-small', 'wood', 0, 22.5, 0.1);
    chimney(at, H, -11, 0, 5); chimney(at, H, 12.6, 2, 4.4, 4);
    h.front.put('bench', 'wood', 8.4, 0, 1.5, { size: [5, undefined, undefined] }); h.back.put('firewood', 'wood', -7, 0, 0.5, { size: [8, 4.6, undefined] }).put('barrel', 'wood', 16, 0, 1.8);
    for (const [x, z, turn, long] of [[27, -41, 0, 50], [1.6, -29, Math.PI / 2, 24], [52, -22, Math.PI / 2, 38]]) b.apart(x, z, turn).bays('fence', 'wood', long, 0); // the kitchen garden
    for (let i = 0; i < 4; i++) b.apart(16 + i * 8, -31).put('strip', i % 2 ? 'leaf' : 'leaf|4', 0, 0.02, 0, { size: [5, 0.5, 15], seen: 0, shade: 0.9 + 0.1 * (i % 2) });
  },
};

export const mill: Building = {
  id: 'thanes-mill', name: 'Thane’s mill', place: 'emonds-field', ground: [150, 116],
  sign: null,
  says: [
    { what: 'Jon Thane’s mill stands on the Winespring Water, east of the village, with willows here and there along the banks.', basis: 'book', src: book('EotW', 1, ['TSR', 30]) },
    { what: 'He has men working under him there, and likes a thing done right the first time.', basis: 'book', src: book('TGH', 7) },
    { what: 'It burns before the last battle for the village. Jon Thane, in the line of defenders, has seen the smoke of it.', basis: 'book', src: book('TSR', 56) },
    { what: 'It is a watermill and grinds grain.', basis: 'inferred', src: book('EotW', 1, ['EotW', 2]), why: 'It is named together with the stream, and Jon Thane is called the miller. No wheel is mentioned.' },
    { what: 'Two floors, river stone below and a white frame above, under thatch.', basis: 'guess', why: 'The mill is never described. This is how the inn is built, and thatch is on every other roof.' },
    { what: 'A wheel that the stream pushes from below, in a race of stone with a gate to close it. Sacks go up by a chain into the loft, so that the grain runs down through the stones by its own weight.', basis: 'guess', why: 'The land there falls gently, and the stream is swift. Country mills of many lands worked so.' },
    SIZES,
  ],
  build(b) {
    const M: Frame = { w: 58, deep: 36, low: 11, h: 23, rise: 24 }, s = raise(b, M), r = 23.4;
    b.put('yard', YARD, 12, 0, 32, { size: [84, 0.1, 30], seen: 0 }).put('yard', YARD, 42, 0, 6, { size: [30, 0.1, 50], seen: 0 });
    // The race along the back wall, and the wheel in it.
    b.put('strip', WATER, 0, 0, -r, { size: [146, 2.1, 7.2], seen: 0, shade: 1.1 });
    for (const [x, z, w] of [[0, -r - 4.4, 146], [-51, -r + 4.4, 42], [51, -r + 4.4, 42]]) { b.put('block', 'stone', x, 0, z, { size: [w, 3, 1.8], seen: 0, shade: 0.9 }); b.from(x, 0, z + 0.9).bays('footing', 'stone', w, 1.2, { size: [undefined, 1.9, undefined] }); b.from(x, 0, z - 0.9, Math.PI).bays('footing', 'stone', w, 0.9, { size: [undefined, 2.2, undefined] }); }
    b.put('block', 'stone', 0, 0, -18.3, { size: [60, 3, 1.6], seen: 0, shade: 0.9 });
    b.from(-4, 0.4, -r, Math.PI).put('mill-wheel', 'wood', 0, 0, 0, { seen: 0, shade: 0.85 });
    b.put('sluice', 'wood', -42, 1, -r, { size: [9.4, undefined, undefined], turn: Math.PI / 2, seen: 2 });
    for (const x of [-1.6, 1.6]) b.put('box', 'wood', x + 26, 2.6, -r, { size: [1.5, 0.5, 11.5], seen: 2 }); // planks to step across

    lights(s.front, [-21, -10, 21], 3.4); lights(s.front, spread(5, 54), 14.5); lights(s.back, [-22, 12, 23], 14.5); lights(s.left, [-10, 10], 3.6); lights(s.left, [-9, 9], 14.5); lights(s.right, [-11], 3.6); lights(s.right, [-11, 11], 14.5);
    s.front.put('barn-door', 'wood', 6, 0, 0.45, { size: [8.4, 9, undefined], shade: 1.1 }); doorway(s.back, -16); lamp(s.front, 12.4);
    // Where sacks go up and come down, at the end away from the village.
    s.right.put('barn-door', 'wood', 3, 0, 0.45, { size: [8, 8.6, undefined], shade: 1.1 }).put('lucam', 'wood', 0, 26.6, 0, { seen: 0, shade: 1.1 }); s.left.put('window-small', 'wood', 0, 28.5, 0.1, { size: [3, 3, undefined] });
    chimney(b, M, -20, 3.4, 4.5);
    for (const [x, z, t] of [[17.5, 21.4, 0], [34.5, 10, 1.4]]) b.put('sacks', 'sail', x, 0, z, { turn: t, shade: 0.92 });
    s.front.put('millstone', 'stone', -15.5, 0, 0.5, { shade: 1.05 }).put('millstone', 'stone', -4, 0, 0.5, { size: [3.7, 3.7, undefined], shade: 0.9 }).put('barrel', 'wood', -26.5, 0, 2);
    b.apart(40, 27).put('cart', 'wood', 0, 0, 0, { turn: 2.7 }); b.apart(-2, 38).put('hitchrail', 'wood', 0, 0, 0);
  },
};

export const wagonBridge: Building = {
  id: 'wagon-bridge', name: 'The Wagon Bridge', place: 'emonds-field', ground: [24, 56],
  sign: null,
  says: [
    { what: 'It crosses the Winespring Water by the inn, at the east end of the Green. It is wider than the two footbridges, and strong enough to carry a wagon.', basis: 'book', src: book('EotW', 1) },
    { what: 'It is wood: heavy timbers and thick planks, which rumble under a wagon.', basis: 'book', src: book('EotW', 3, ['TSR', 29], ['TSR', 45]) },
    { what: 'The North Road begins here.', basis: 'book', src: book('EotW', 1, ['TSR', 45]) },
    { what: 'It is low.', basis: 'book', src: book('TFoH', 25) },
    { what: 'Eward Congar once fell off it and had to walk home soaked. Mat still laughs about that.', basis: 'book', src: book('EotW', 15) },
    { what: 'How long it is, its rails, and the piles it stands on.', basis: 'guess', why: 'The books give neither measures nor a drawing of it.' },
  ],
  build(b) {
    const at = b.from(0, 0, 0, Math.PI / 2);
    at.put('wagon-deck', 'wood', 0, 0, 0, { seen: 0, shade: 0.95 });
    for (const e of [-1, 1]) { const end = at.from(e * 20, 0, 0, e * (Math.PI / 2)); end.put('block', 'stone', 0, -2, 0, { size: [20, 2.9, 5], seen: 0, shade: 0.9 }).bays('footing', 'stone', 20, -1.1, { size: [undefined, 1.9, undefined], z: -2.5 }); }
  },
};
export const footbridge: Building = {
  id: 'green-footbridges', name: 'A footbridge on the Green', place: 'emonds-field', ground: [10, 38],
  sign: null,
  says: [
    { what: 'Two of them cross the stream at the Green. They are low and have rails.', basis: 'book', src: book('EotW', 1) },
    { what: 'They are of planks, and the stream under them is narrow and swift.', basis: 'book', src: book('TSR', 39) },
    { what: 'How long and how wide they are.', basis: 'guess', why: 'The books only call them less wide than the Wagon Bridge.' },
  ],
  build(b) { b.put('foot-deck', 'wood', 0, 0, 0, { turn: Math.PI / 2, seen: 0, shade: 1.02 }); for (const e of [-1, 1]) b.put('stone-wall', 'stone', 0, -2.6, e * 13.6, { size: [7, 3.3, 2.6], seen: 3 }); },
};
export const stoneBridge: Building = {
  id: 'wagon-bridge-stone', name: 'The new stone bridge', place: 'emonds-field', ground: [30, 84],
  sign: null,
  says: [
    { what: 'When Emond’s Field has grown into a town, a wide bridge of stone arches over the stream by the Green.', basis: 'book', src: book('WH', 26) },
    { what: 'It takes the place of the wooden Wagon Bridge.', basis: 'inferred', src: book('WH', 26), why: 'It crosses the same stream by the Green, and the wooden one is not mentioned again.' },
    { what: 'One arch, a wall on each side, and all its measures.', basis: 'guess', why: 'Only its width, its stone and its arch are told.' },
  ],
  build(b) { b.put('green-arch', 'stone', 0, 0, 0, { turn: Math.PI / 2, seen: 0 }); },
};
