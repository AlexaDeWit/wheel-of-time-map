// The great things of the One Power: two states of the Eye, the hand on Tremalking and the crystal at Merrilor.
import type { Building, Raise, Say } from '../format';
import { grass, hill, mound, src } from '../old-stones/build';
import { CRYSTAL, EARTH, LEAF, ROCK, ROSE, SEA, SKY, TURF, IVORY } from './stuffs';

const EYE: readonly Say[] = [
  { what: 'Living rock makes a dome over the pool, and clumps of crystal as tall as a man or as small as a fist grow out of it. Most of them glow. Some have gone dark.', basis: 'inferred', src: src(['EotW', 50]), why: 'The dome, the glow and the dark ones are told. The sizes are ours.' },
  { what: 'The pool has the shape of an eye, and a walk about five paces wide goes round it between an edging of duller crystals and the wall.', basis: 'book', src: src(['EotW', 50]) },
  { what: 'How long the pool is, and how high the dome. The near half of the cavern is left away so that one can see in.', basis: 'guess', why: 'Neither is measured in the book.' },
];
const spot = (i: number, k: number) => { const v = Math.sin(i * 91.7 + k * 47.3) * 15731.7; return v - Math.floor(v); };
function cavern(b: Raise, glow: number) {
  b.put('eye-shelf', ROCK, 0, 0, 0, { seen: 0, shade: 0.72 }).put('eye-vault', ROCK, 0, 0, 0, { seen: 0, shade: 0.62 });
  for (let i = 0; i < 64; i++) {
    // Out of the vault. What is high up in it hangs down.
    const a = Math.PI * (1.03 + 0.94 * spot(i, 1)), e = 0.24 + 0.98 * spot(i, 2), c = 0.955 * Math.cos(e) ** 0.8, k = 0.5 + 1.3 * spot(i, 3) ** 2, up = e < 0.6, dyed = i % 5 === 1 ? ROSE : i % 5 === 3 ? SKY : null;
    b.put(up ? 'crystal-clump' : 'crystal-hung', dyed ?? CRYSTAL, 45 * c * Math.cos(a), 34 * 0.97 * Math.sin(e) - (up ? 0.6 : 3 * k - 0.95), 35.5 * c * Math.sin(a), { size: [4 * k, 3 * k, 4 * k], turn: i, seen: 0, shade: i % 6 === 4 ? 0.42 : dyed ? glow * 1.7 : glow });
  }
  for (let i = 0; i < 16; i++) { const a = Math.PI * (1 + (i + 0.5) / 16), k = 0.35 + 0.6 * spot(i, 5); b.put('crystal-clump', CRYSTAL, 38.5 * Math.cos(a), 7, 28.5 * Math.sin(a), { size: [4 * k, 3 * k, 4 * k], turn: i, seen: 0, shade: i % 4 === 2 ? 0.42 : glow }); }
}
export const eye: Building = {
  id: 'eye-chamber', name: 'The cavern of the Eye', place: 'eye-of-the-world', ground: [96, 90], sign: null,
  says: [...EYE, { what: 'What fills the pool has no ripple on it and is as clear as a spring, yet nobody can see the bottom. It is saidin, without the taint.', basis: 'book', src: src(['EotW', 50]) }],
  build(b) { cavern(b, 2.5); b.put('eye-water', CRYSTAL, 0, 6.7, 0, { seen: 0, shade: 1.15 }).put('eye-edging', ROSE, 0, 7, 0, { seen: 0, shade: 2.2 }); },
};
export const eyeAfter: Building = {
  id: 'eye-chamber-empty', name: 'The empty pool of the Eye', place: 'eye-of-the-world', ground: [96, 90], sign: null,
  says: [...EYE, { what: 'After the battle the pool is empty. A column of crystal stands in the middle of the basin, and steps go down to it.', basis: 'book', src: src(['EotW', 52]) }],
  build(b) { cavern(b, 1.9); b.put('eye-basin', ROCK, 0, 0, 0, { seen: 0, shade: 0.8 }).put('eye-edging', ROSE, 0, 7, 0, { seen: 0, shade: 1.6 }).put('eye-pillar', CRYSTAL, 0, 0, 0, { seen: 0, shade: 1.7 }).from(0, 0, 4.2).put('eye-steps', ROCK, 0, 0, 0, { turn: Math.PI, seen: 0, shade: 0.9 }); },
};
export const hand: Building = {
  id: 'tremalking-statue', name: 'The stone hand on Tremalking', place: 'tremalking', ground: [420, 400], sign: null,
  says: [
    { what: 'From the top of a hill rises a hand of stone fifty feet high, and it holds a ball of crystal as big as a house. Nobody on the isle ploughs this hill, though there are fields all round it.', basis: 'book', src: src(['EotW', 24], ['TPoD', 1]) },
    { what: 'The woman that the hand belongs to lies in the hill. She is the twin of the man at Tremonsien.', basis: 'book', src: src(['TSR', 58], ['WH', 35]) },
    { what: 'The hill is about fifty feet high, with a few stones showing.', basis: 'guess', why: 'Its height isn’t told.' },
  ],
  build(b) {
    hill(b, 400, 52, 380, TURF, 1.3); const top = mound(0, 0, 400, 52, 380), k = 50 / 13;
    b.from(0, top - 7, 0, 0.2).put('great-hand', IVORY, 0, 0, 0, { size: [14 * k * 1.1, 57, 14 * k * 1.1], seen: 0, shade: 0.8 }).put('great-ball', CRYSTAL, 0, 11.6, 0, { size: [43, 43, 43], seen: 0, shade: 1.15, when: 'tremalking-ball' }).put('great-ball', CRYSTAL, 0, 11.8, 0, { size: [42.6, 42.6, 42.6], seen: 0, shade: 3.4, when: 'tremalking-light' });
    for (const [x, z, k] of [[62, 40, 0.5], [-58, 66, 0.42], [-84, -30, 0.55], [30, -76, 0.45], [104, -18, 0.42]] as const) { const [w, h, d] = b.sizeOf('wild-giant-b'); b.put('wild-giant-b', ROCK, x, mound(x, z, 400, 52, 380) - 1.5, z, { size: [w * k, h * k, d * k], turn: x, seen: 0, shade: 0.8 }); }
    grass(b, 380, 350, 130, (x, z) => Math.hypot(x, z) > 30, TURF, (x, z) => mound(x, z, 400, 52, 380) - 0.3);
  },
};
export const merrilor: Building = {
  id: 'egwene-crystal', name: 'The crystal on the slope of Merrilor', place: 'field-of-merrilor', ground: [300, 260], sign: null,
  says: [
    { what: 'A sheet of crystal covers the broken rock of the slope, and every crack in the ground is mended and brimful, like so many little rivers. Many of the Sharans who were here are still here, inside it.', basis: 'book', src: src(['AMoL', 37]) },
    { what: 'In the middle a column of crystal rises fifty feet, as thick as an old leatherleaf, with a fluted rod frozen in the heart of it. It is where Egwene died.', basis: 'book', src: src(['AMoL', 37]) },
    { what: 'Rougher crystal of many colours marks the spot where Taim stood.', basis: 'book', src: src(['AMoL', 37]) },
    { what: 'The rod is let out to the skin of the column here.', basis: 'guess', why: 'In the middle, where it belongs, nobody would see it on this map.' },
    { what: 'How far the crystal reaches, and how many people are in it.', basis: 'guess', why: 'Nobody in the book had time to measure or to count.' },
  ],
  build(b) {
    b.put('yard', EARTH, 0, 0.1, 0, { size: [280, 0.1, 240], seen: 0, shade: 0.7 });
    for (const [x, z, k, t] of [[0, 0, 1.5, 0], [52, 14, 1.15, 1], [-50, 22, 1.2, 2.2], [-20, -50, 1.1, 3], [44, -46, 1.05, 4.1], [8, 58, 1.1, 5]] as const) b.apart(x, z, t).put('crystal-sheet', CRYSTAL, 0, 0, 0, { size: [60 * k, 1.5 * k, 60 * k], seen: 0, shade: 0.95 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 62 + 42 * b.rng(); b.apart(r * Math.cos(a), r * 0.85 * Math.sin(a), a + b.between(-0.7, 0.7)).put('crystal-crack', CRYSTAL, 0, 0, 0, { size: [b.between(28, 52), 0.5, b.between(4, 7)], seen: 0, shade: 1.1 }); }
    b.put('crystal-column', CRYSTAL, 0, 0, 0, { seen: 0, shade: 1.15 }).put('frozen-rod', IVORY, 0, 4.4, 7.62, { seen: 1, shade: 1.1 });
    for (let i = 0; i < 44; i++) { const a = i * 2.4 + 0.3, r = 20 + 62 * Math.sqrt((i + 0.5) / 44); b.apart(r * Math.cos(a), r * 0.85 * Math.sin(a), a + Math.PI / 2 + b.between(-0.6, 0.6)).put('crystal-warrior', CRYSTAL, 0, 0.3, 0, { size: [2.6, b.between(5.7, 6.5), 2.9], seen: 0, shade: b.between(0.86, 1.04) }); }
    for (let i = 0; i < 24; i++) { const a = i * 2.4, r = 26 + 64 * b.rng(), k = b.between(0.6, 1.8); b.apart(r * Math.cos(a), r * 0.85 * Math.sin(a), i).put('crystal-clump', CRYSTAL, 0, 0, 0, { size: [4 * k, 3 * k, 4 * k], seen: 0, shade: 1 }); }
    const taim = b.apart(70, 46); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 2.2 * Math.sqrt(i), k = b.between(0.7, 1.5); taim.put('crystal-clump', [ROSE, LEAF, SKY, SEA][i % 4], r * Math.cos(a), 0, r * Math.sin(a), { size: [4 * k, 3 * k, 4 * k], turn: i, seen: 0, shade: b.between(1.2, 1.9) }); }
  },
};
