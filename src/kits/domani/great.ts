// The great places of Arad Doman: the king's palace, the Terhana library and the docks of Bandar Eban, and a lady's lodge in
// the forest.
import { Biome, type HistorySource } from '../../contracts';
import { GRASS, GROUND, PAVING, WATER, WORN, type Mat } from '../../layers/settlements/kits';
import type { Building, Plot, Raise, Say } from '../format';
import { DECK, pierOut } from '../ships/harbour';
import { raker, smack } from '../ships/moor';
import { BANNERS, FLAT, SQUARE, balcony, boardwalk, book, box, broadly, clear, fly, hang, lamp, shell, windows, type Cloth, type Sides } from './build';
import { shed } from './city';
import { BLACK, BLUE, DARK, GOLD, GREEN, ORANGE, PINE, ROSE, TEAL, WASH, WHITE, WOOD, YEW } from './mats';

/** What the streets look like, for a building that no scene describes. */
const SQUARE_TOO: Say = { ...SQUARE, basis: 'inferred', why: 'The city’s houses are built so. No scene describes this one.' };
const W: Mat = 'whitestone', BRASS: Mat = 'metal', SACK: Mat = `sail|${Biome.City}`;
/** A pale round tower in lengths of up to forty feet, with its dome. */
function tower(b: Raise, x: number, z: number, high: number, wide: number, dome: Mat, shade = 1) {
  const n = Math.ceil(high / 38); for (let i = 0; i < n; i++) b.put('turret', W, x, (i * high) / n, z, { size: [wide - i * 0.9, high / n + 0.8, wide - i * 0.9], seen: 0 });
  const w = Math.min(23, wide - (n - 1) * 0.9 - 0.4); b.put('dome-slender', dome, x, high - 0.2, z, { size: [w, w * 2.1, w], seen: 0, shade });
}
/** Steps as wide as `wide` at the foot, up to `high` against a wall. */
function flight(wall: Raise, x: number, wide: number, high: number, out = 0) { const n = Math.max(3, Math.round(high / 0.75)); for (let i = 0; i < n; i++) wall.put('box', W, x, 0, out + (i + 0.5) * 1.35, { size: [wide + i * 1.1, high * (1 - i / n), 1.4], seen: 2, shade: 1 - 0.03 * (i % 2) }); }
/** A landing along a wall: a floor on stone, a row of pillars, and a balcony for a roof. */
function landing(f: Raise, long: number, floor: number, deck: number, out: number, many: number) {
  f.put('block', W, 0, 0, out / 2, { size: [long, floor, out], seen: 0, shade: 0.97 });
  for (let i = 0; i < many; i++) f.put('pillar', W, (i / (many - 1) - 0.5) * (long - 4), floor, out - 1.8, { size: [2.6, deck - 1.6 - floor, 2.6], seen: 0 });
  f.put('box', W, 0, deck - 1.6, out / 2, { size: [long, 1.6, out], seen: 0, shade: 0.98 }); broadly(f, 'ridge', W, long + 2, deck - 2.2, { z: out, size: [undefined, undefined, 1.5], seen: 0 }); broadly(f, 'rim', W, long, deck, { z: out - 0.3, seen: 0 });
  for (const e of [-1, 1]) f.from((e * long) / 2, 0, out / 2, e < 0 ? Math.PI / 2 : -Math.PI / 2).bays('rim', W, out, deck, { seen: 0 });
}
/** A boarded wall round the back of the grounds, z out of it. */
function wallOf(f: Raise, long: number) { f.put('block', W, 0, 0, 0, { size: [long, 9, 1.6], seen: 0, shade: 0.96 }).put('box', W, 0, 9, 0, { size: [long + 2, 0.5, 2.6], seen: 0 }); broadly(f, 'lap', W, long, 0, { z: 0.8, seen: 0, size: [undefined, 9] }); }
const all = (s: Sides, p: Plot): [Raise, number][] => [[s.front, p.w], [s.back, p.w], [s.left, p.deep], [s.right, p.deep]];

const KING = { cloth: BLUE, ink: WHITE, mark: 'mark-sword', light: 1.3 } satisfies Cloth;
/** Green with three stripes of blue, out on the wind. */
function royal(b: Raise, x: number, y: number, z: number, tall: number, long: number) { fly(b, x, y, z, { cloth: GREEN, light: 1.25 }, { tall, long, turn: 0.45 }); const f = b.parts[b.parts.length - 1]; f.shape = 'domani:flag-field'; b.from(x, y + tall - 7.4 * (long / 14), z, 0.45).put('flag-stripes', BLUE, long / 2, 0, 0, { size: [long, long / 2, undefined], seen: 7, shade: 1.3 }); }

const DUR: HistorySource = { work: 'Imam al-Dur, MIT course 4.614', url: 'https://web.mit.edu/4.614/www/imamal-durdome.html', note: 'Read for its pointed dome, whose outside follows the tiers within.' };
export const palace: Building = {
  id: 'bandar-eban-palace', name: 'The king’s palace in Bandar Eban', place: 'bandar-eban', ground: [470, 510],
  sign: { what: 'This is the Sword and Hand of Arad Doman, a silver sword, point down, with its blade in the grip of a silver hand. Over the roof fly the country’s four green stripes and three blue.', basis: 'inferred', src: [{ book: 'CoT', ch: 'prologue' }, { book: 'Companion' }], why: 'Both are the signs of crown and country. That they hang on this house is not told.' },
  says: [
    { what: 'The king has a palace in the city, and the homes of the Council of Merchants are said to put it to shame.', basis: 'book', src: book(['TGS', 29]) },
    { what: 'Slender, pointed domes top its pale towers.', basis: 'inferred', src: book(['CoT', 'prologue']), why: 'A lady’s lodge in the forest has them, and Rodel Ituralde thinks it would suit the palaces of Bandar Eban.' },
    { what: 'Everything else is built as the city is: squares of wood, piled one on another.', basis: 'inferred', src: book(['TGS', 29]), why: 'All the city’s buildings are said to be square. No scene is set in this one.' },
    { what: 'It stands on a low platform of much older stones.', basis: 'inferred', src: book(['LoC', 20]), why: 'Bandar Eban was raised on a city that the War of the Hundred Years destroyed, and that one on ruins older still. That some show here is our idea.' },
    { what: 'The throne is no longer here. A merchant carried it home, to keep it safe from the riots, as they said.', basis: 'book', src: book(['TGS', 31]) },
    { what: 'The garden has gone over and the gates are shut.', basis: 'inferred', src: book(['TGS', 29], ['TGS', 31]), why: 'King Alsalam has vanished and the city is starving. Rand chose not to live here. The books do not say how it fared.' },
    { what: 'The domes are laid up in rows of scallops, each row narrower than the last, like a cone of sugar.', basis: 'history', read: [DUR], why: 'Slender and pointed is all the books say. The shrine of Imam al-Dur in Iraq had such a dome, its tiers showing outside as they did within.' },
    { what: 'Its plan, its size, the court with its pool, and the green of the domes.', basis: 'guess', why: 'The books describe none of it. It is large, yet lower and plainer than a king might wish, to fit what people say.' },
  ],
  build(b) {
    const base = 5, at = b.from(0, base, -70);
    b.put('terrace', 'stone', 0, 0, -62, { size: [330, base, 214], seen: 0, shade: 0.72 });
    for (const [side, long] of [['front', 330], ['left', 214], ['right', 214], ['back', 330]] as const) broadly(b.from(0, 0, -62).walls(330, 214)[side], 'old-stones', 'stone', long, 0, { seen: 0, shade: 0.8 });
    // Blocks upon blocks.
    const p = box(150, 84, 39, 3, W), s = shell(at, p, { broad: true }), one = p.h / 3;
    for (const [side, wide] of all(s, p)) if (side !== s.front) windows(p, side, wide, Math.round(wide / 15), 'wood', (k, i) => side === s.back && !k && i === 5, 1.3);
    s.back.put('door', 'wood', 7.2, 0.5, 0.2, { size: [7, 10, undefined], shade: 1.4 });
    landing(s.front, 112, 3.6, one + 1.4, 17, 10); flight(s.front, 0, 30, 3.6, 17);
    s.front.put('door', 'wood', 0, 3.6, 0.2, { size: [7.2, 8.4, undefined], shade: 1.5 });
    for (const x of [-44, -32, -20, 20, 32, 44]) s.front.put('window', 'wood', x, 5.8, 0.2, { size: [6, 6.6, undefined], shade: 1.3 });
    for (const x of [-9, 9]) lamp(s.front, x, 10, 0.3);
    for (const x of [-42, -28, -14, 0, 14, 28, 42]) s.front.put('window-door', 'wood', x, one + 1.4, 0.2, { size: [7.4, 9.6, undefined], shade: 1.3 });
    for (let i = 0; i < 9; i++) s.front.put('window', 'wood', (i - 4) * 14, one * 2 + 3.4, 0.2, { size: [6, 6.8, undefined], shade: 1.3 });
    const up = at.from(0, p.h, -6), q = box(96, 54, 25, 2, W), t = shell(up, q, { broad: true });
    for (const [side, wide] of all(t, q)) windows(q, side, wide, Math.round(wide / 14), 'wood', (_, i) => side === t.front && i === 3, 1.3);
    balcony(q, t.front, 0, 0, 14, W, 'wood', 1.15); hang(t.front, 0, 15.4, 9, { ...KING }, 6.4); for (const x of [-27, 27]) hang(t.front, x + 0.4, 2.4, 20.5, KING, 7.2);
    const top = up.from(0, q.h, 0), r = box(50, 30, 13, 1, W), u = shell(top, r, { broad: true });
    for (const [side, wide] of all(u, r)) windows(r, side, wide, Math.round(wide / 12), 'wood', undefined, 1.3);
    royal(top, 0, 13, 0, 44, 26);
    for (const e of [-1, 1]) {
      tower(at, e * 78, 44, 74, 20, GREEN, 1.5); tower(at, e * 77, -44, 60, 18, GREEN, 1.5); tower(up, e * 50, 27, 42, 13.5, GREEN, 1.5);
      const wing = at.from(e * 122, 0, 12), v = box(56, 128, 26, 2, W), w = shell(wing, v, { broad: true }), inner = e < 0 ? w.right : w.left;
      for (const [side, wide] of all(w, v)) windows(v, side, wide, Math.round(wide / 14), 'wood', (k, i) => side === inner && !k && i === 4, 1.3);
      inner.put('door', 'wood', 0, 0.6, 0.2, { size: [6, 9, undefined], shade: 1.4 }); hang(w.front, 0, 6, 18.5, KING, 7.4);
      wing.put('hut', W, e * 8, 26.2, -30, { size: [8, 9, 10], seen: 0 }); for (const z of [-44, 30]) wing.put('chimney', 'stone', e * 16, 25, z, { size: [5, 13, 4.4], seen: 0 });
    }
    for (const x of [-52, 46]) at.put('chimney', 'stone', x, 38, -28, { size: [5.4, 15, 4.8], seen: 0 });
    // The court before it, a dry pool, and what was a garden.
    const c = b.from(0, 0, 132);
    for (const e of [-1, 1]) {
      c.put('block', WORN, e * 112, 0, 0, { size: [190, 0.4, 176], seen: 0, shade: 1 });
      for (const [x, z, k] of [[70, -40, 44], [140, 20, 52], [84, 48, 40]]) c.put('yard', GRASS, e * x, 0.4, z, { size: [k, 0.25, k * 0.7], seen: 0, turn: x });
      for (let i = 0; i < 4; i++) c.put(['yew-swan', 'yew-horse', 'yew-hare'][(i + (e > 0 ? 2 : 0)) % 3], YEW, e * 46, 0.4, -58 + i * 38, { turn: e > 0 ? Math.PI : 0, seen: 5, shade: c.between(0.95, 1.2) });
      for (const z of [-50, 0, 50]) c.put('bed', 'stone', e * 120, 0.4, z, { size: [34, undefined, 8] }).put('soil', WOOD, e * 120, 0.4, z, { size: [33, undefined, 7], shade: 0.85 });
      for (let i = 0; i < 3; i++) c.tree(e * 196, -60 + i * 56, 38, { kind: 'fir' });
    }
    c.put('strip', PAVING, 0, 0.05, 0, { size: [70, 0.4, 178], seen: 0 });
    for (const x of [-11, 11]) c.put('box', W, x, 0.3, 0, { size: [1.6, 1.8, 62], seen: 3 }); for (const z of [-30.2, 30.2]) c.put('box', W, 0, 0.3, z, { size: [20.4, 1.8, 1.6], seen: 3 });
    c.put('box', WATER, 0, 0.3, 0, { size: [20.4, 0.7, 58.8], seen: 0, shade: 0.8 });
    const g = 224, x0 = 214, posts = (x: number, z: number) => b.put('gatepost', W, x, 0, z, { size: [3, 12, 3], seen: 4 });
    for (const e of [-1, 1]) {
      b.put('gatepost', W, e * 11.6, 0, g, { size: [5, 20, 5], seen: 0 }); b.from(e * 4.6, 0, g, e < 0 ? 0 : Math.PI).put('iron-gate', DARK, 0, 0, 0, { seen: 0 });
      hang(b.from(e * 11.6, 0, g + 2), 0, 4.2, 11, KING, 3.9, 0.2);
      const n = 4, a = 14, w = (x0 - a) / n; for (let i = 0; i < n; i++) { broadly(b.from(e * (a + (i + 0.5) * w), 0, g), 'iron-fence', DARK, w, 0, { seen: 5, most: 1.48 }); posts(e * (a + (i + 1) * w), g); }
      wallOf(b.from(e * x0, 0, g - 222, e * -Math.PI / 2), 444); wallOf(b.from(e * 107, 0, g - 444, Math.PI), 214);
    }
    b.put('yard', GROUND, 0, 0.05, -196, { size: [300, 0.25, 50], seen: 0 });
    const barn = shed(b.from(-96, 0, -198), 88, 30, 14, W, [-30, 0, 30]); for (const x of [-15, 15]) barn.front.put('window-small', 'wood', x, 6, 0.3, { shade: 1.2 });
  },
};

const HAEINSA: HistorySource = { work: 'Haeinsa Temple Janggyeong Panjeon, nomination file, UNESCO World Heritage Centre', url: 'https://whc.unesco.org/document/154150', note: 'Read for how four wooden halls round a court have kept printing blocks dry since the 1400s: slatted windows of two sizes, set the other way round front and back, and charcoal under the floors.' };
export const library: Building = {
  id: 'terhana-library', name: 'The Terhana library', place: 'bandar-eban', ground: [300, 280],
  sign: { what: 'An open book is on the banner.', basis: 'guess', why: 'Every building in the city has its banner. This one is ours, from what is kept here.', src: book(['TGS', 29]) },
  says: [
    { what: 'One of the great libraries of the world is here in Bandar Eban.', basis: 'book', src: book(['LoC', 46], ['TGS', 31]) },
    SQUARE_TOO, FLAT,
    { what: 'Four long halls round a court.', basis: 'history', read: [HAEINSA], why: 'The library at Haeinsa is laid out so. The books of the Wheel never say how this one looks.' },
    { what: 'Windows of upright slats, tall below and small above at the front, and the other way round behind, so that damp air is drawn out.', basis: 'history', read: [HAEINSA], why: 'That is how Haeinsa keeps its wooden blocks sound. A wooden library by the sea has the same enemy.' },
    { what: 'A floor raised on stone, and a lantern of windows along the roof to read by.', basis: 'guess', why: 'Ours. Damp and dark are what such a place has to be built against, and the streets here are mud.' },
    { what: 'The reading garden, its one old pine, and every size.', basis: 'guess', why: 'None is told.' },
  ],
  build(b) {
    const base = 4, at = b.from(0, base, -14), cloth: Cloth = { cloth: TEAL, ink: WHITE, mark: 'mark-book', light: 1.35 };
    b.put('terrace', 'stone', 0, 0, -14, { size: [240, base, 212], seen: 0, shade: 0.8 }); for (const [k, w] of [['front', 240], ['back', 240], ['left', 212], ['right', 212]] as const) broadly(b.from(0, 0, -14).walls(240, 212)[k], 'old-stones', 'stone', w, 0, { size: [undefined, base], seen: 0, shade: 0.88 });
    /** A hall whose windows are tall below on the walls named in `tall`, and tall above on the others. */
    const hall = (h: Raise, w: number, deep: number, tall: 'front' | 'back', door: number | null) => {
      const p = box(w, deep, 27, 2, PINE), s = shell(h, p, { trim: 'wood', broad: true });
      for (const k of ['front', 'back'] as const) { const n = Math.round(w / 19), big = k === tall; for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (w - 3), at = (y: number, high: number) => s[k].put('slats', 'wood', x, y, 0.25, { size: [13, high, undefined], shade: 1.15 }); if (!(big && door !== null && Math.abs(x - door) < 8)) at(big ? 2 : 4.6, big ? 9 : 4.6); at(big ? 17.6 : 15.8, big ? 4.6 : 8.6); } }
      if (door !== null) for (const k of ['left', 'right'] as const) for (const x of [-deep / 4, deep / 4]) s[k].put('slats', 'wood', x, 2.6, 0.25, { size: [7, 7.6, undefined], shade: 1.15 }).put('slats', 'wood', x, 16.4, 0.25, { size: [7, 7, undefined], shade: 1.15 });
      // The lantern: a long low box of slats on the roof.
      const l = w * 0.72, n = Math.round(l / 17), t = h.from(0, p.h, 0), u = t.walls(l, deep * 0.36); t.put('block', PINE, 0, 0, 0, { size: [l, 8, deep * 0.36], seen: 0 }); t.put('box', 'wood', 0, 8, 0, { size: [l + 4, 0.9, deep * 0.36 + 4], seen: 0, shade: 0.85 });
      for (const k of ['front', 'back'] as const) { broadly(u[k], 'ridge', 'wood', l, 6, { size: [undefined, undefined, 1.5], seen: 0 }); for (let i = 0; i < n; i++) u[k].put('slats', 'wood', ((i + 0.5) / n - 0.5) * (l - 2), 1.4, 0.1, { size: [13, 4.3, undefined], shade: 1.15 }); }
      return s;
    };
    const front = hall(at.from(0, 0, 80), 214, 42, 'front', 0), back = hall(at.from(0, 0, -80), 214, 42, 'front', 0);
    hall(at.from(-86, 0, 0, Math.PI / 2), 108, 42, 'front', null); hall(at.from(86, 0, 0, -Math.PI / 2), 108, 42, 'front', null);
    front.front.put('door-carved', 'wood', 0, 0.8, 0.2, { size: [9, 10.5, undefined], shade: 1.5 }); back.front.put('door-carved', 'wood', 0, 0.8, 0.2, { size: [9, 10.5, undefined], shade: 1.4 }); front.back.put('door', 'wood', 0, 0.8, 0.2, { size: [6.6, 9.6, undefined], shade: 1.3 });
    for (const x of [-9, 9]) lamp(front.front, x, 7.4, 0.3);
    for (const x of [-92, 92]) hang(front.front, x, 2, 23.5, cloth, 9); fly(at, 0, 36, 80, cloth, { tall: 32, long: 22 });
    const st = b.from(0, 0, 92); flight(st, 0, 26, base, 0); boardwalk(box(240, 2, 1, 1, PINE), b.from(0, 0, 98).walls(240, 2), 'wood', 14);
    // The garden in the middle.
    const c = at.from(0, 0, 0); c.put('yard', GRASS, 0, 0.1, 0, { size: [112, 0.2, 104], seen: 0 }).put('strip', PAVING, 0, 0, 0, { size: [9, 0.3, 116], seen: 0 }).put('strip', PAVING, 0, 0, 0, { size: [126, 0.28, 9], seen: 0 });
    c.tree(28, -26, 50, { kind: 'pine' });
    for (const [x, z, t] of [[-30, -24, 0], [-30, 24, 0], [30, 27, 0], [14, -26, Math.PI / 2]]) c.put('bench', 'wood', x, 0.2, z, { turn: t, size: [8.6, undefined, undefined], shade: 1.3 });
    for (const [x, z] of [[-30, -32], [-30, 32]]) c.put('bed', 'stone', x, 0.1, z, { size: [26, undefined, undefined] }).put('soil', WOOD, x, 0.1, z, { size: [25, undefined, undefined], shade: 0.85 });
    b.put('yard', GROUND, 0, 0.05, 114, { size: [286, 0.2, 48], seen: 0 });
  },
};

const CRANES: HistorySource = { work: 'Treadwheel crane, Wikipedia', url: 'https://en.wikipedia.org/wiki/Treadwheel_crane', note: 'Read for the wooden cranes with treadwheels that stood in harbours from the 1200s on.' };
/** The bay's half moon: its radius, and the rise of the quay over the water. */
const BAY = 420, QUAY = 9;
export const docks: Building = {
  id: 'bandar-eban-docks', name: 'The docks of Bandar Eban', place: 'bandar-eban', ground: [1180, 760],
  sign: { what: 'A row of pennants that spells out the name of the docks’ registrar, and triangular banners before a building close by. We hang both on a hall for the registrar.', basis: 'inferred', src: book(['TGS', 31]), why: 'The pennants and the banners are in the book. The hall is ours.' },
  says: [
    { what: 'In a half moon at the foot of the city lie some of the most impressive docks anywhere.', basis: 'book', src: book(['ToM', 25]) },
    { what: 'A long gentle slope brings the whole city down to them.', basis: 'book', src: book(['TGS', 29]) },
    { what: 'When Rand comes there are a few Sea Folk rakers with three tall masts and some fishermen’s trawlers. Later there are twice as many Sea Folk ships, some of them taken from the Seanchan.', basis: 'book', src: book(['TGS', 29], ['TGS', 31]) },
    { what: 'The Sea Folk ships lie heavy with grain for a starving city. It seems spoiled, until Rand comes back and most of it proves sound.', basis: 'book', src: book(['TGS', 31], ['ToM', 25]) },
    { what: 'Warehouses line the front.', basis: 'book', src: book(['ToM', 25]) },
    { what: 'In the worst days barricades of planks and broken furniture close the roads to the docks.', basis: 'book', src: book(['ToM', 25]) },
    { what: 'Men walk inside great wheels to turn the cranes.', basis: 'history', read: [CRANES], why: 'Harbours of this size had them in our own Middle Ages. The books name none here.' },
    SQUARE_TOO, BANNERS,
    { what: 'How many piers and warehouses there are, their size, the quay of stone, and which ship lies where.', basis: 'guess', why: 'The true half moon would be larger still: this is the middle of it.' },
  ],
  build(b) {
    const mid = b.from(0, 0, 250), N = 12, half = (70 / 180) * Math.PI, each = (2 * half) / N, spot = (i: number) => { const a = -half + (i + 0.5) * each; return { a, x: BAY * Math.sin(a), z: -BAY * Math.cos(a) }; };
    // The water, in strips that end under the land.
    for (const [z0, z1] of [[-200, -165], [-165, -110], [-110, -50], [-50, 20], [20, 100], [100, 374]]) b.put('wild-water', WATER, 0, 0, (z0 + z1) / 2, { size: [Math.min(880, 2 * Math.sqrt(Math.max(0, 475 ** 2 - (250 - z1) ** 2))), 0.1, z1 - z0], seen: 0 });
    const colors: Cloth[] = [{ cloth: ORANGE, ink: BLACK, mark: 'mark-fish' }, { cloth: BLUE, ink: WHITE, mark: 'mark-ship', light: 1.3 }, { cloth: ROSE, ink: GOLD, mark: 'mark-carpet' }, { cloth: GREEN, ink: GOLD, mark: 'mark-goblet', light: 1.3 }, { cloth: GOLD, ink: BLACK, mark: 'mark-gull' }, { cloth: TEAL, ink: WHITE, mark: 'mark-star', light: 1.3 }];
    for (let i = 0; i < N; i++) {
      const { a, x, z } = spot(i), chord = 2 * BAY * Math.tan(each / 2), land = mid.from(x, 0, z, a), deep = i === 0 || i === N - 1 ? 120 : 150, outer = 2 * (BAY + deep) * Math.tan(each / 2) + 2;
      // Land behind the quay. Neighbours overlap under the same boards, so each lies a hair higher than the last.
      land.put('terrace', 'stone', 0, 0, -deep / 2, { size: [outer, QUAY + (i % 2) * 0.06, deep], seen: 0, shade: 0.72 });
      const top = land.from(0, QUAY + 0.06, 0), face = land.from(0, 0, 0.1); face.bays('old-stones', 'stone', chord, 0, { size: [undefined, 8.3], seen: 0, shade: 0.8 });
      top.bays('walk-boards', 'wood', chord + 1, -0.3, { z: -11.4, size: [undefined, undefined, 9.4], seen: 3, shade: 1.2 }); top.put('box', 'stone', 0, 0, -0.9, { size: [chord, 0.7, 2], seen: 2, shade: 0.9 });
      for (const k of [-0.3, 0.3]) top.put('bollard', 'stone', k * chord, 0, -3.4, { seen: 3, shade: 0.8 });
      if (i === 5 || i === 6) continue;
      const w = b.between(56, 66), s = b.pick([2, 2, 3]), p = box(w, b.between(46, 56), s * 14, s, i % 3 === 1 ? WASH : i % 3 ? WOOD : PINE), h = top.from(b.between(-5, 5), 0, -26 - p.deep / 2), q = shell(h, p, { trim: 'wood', broad: true, shade: i % 2 ? 1.05 : 0.92 });
      for (const x2 of [-w / 4, w / 4]) q.front.put('barn-door', 'wood', x2, 0.3, 0.3, { size: [11, 10.4, undefined], shade: 1.2 });
      windows(p, q.front, w, 4, 'wood', (k, j) => !k || (k === s - 1 && j === 3), 1.2); windows(p, q.back, w, 4, 'wood', undefined, 1.2); for (const e of [q.left, q.right]) windows(p, e, p.deep, 3, 'wood', (k) => !k, 1.2);
      const c = colors[i % 6]; hang(q.front, ((3.5 / 4) - 0.5) * w * 0.96, (s - 1) * 14 - (s > 2 ? 11 : 1.4), s > 2 ? 23.5 : 14, c, 7.4); fly(h, -w / 4, p.h, p.deep / 2 - 4, c, { tall: 22, long: 15, turn: 0.55 - a });
      top.put(i % 2 ? 'crates' : 'sacks', i % 2 ? 'wood' : SACK, 2, 0, -24.6, { seen: 3 });
    }
    // The registrar's hall, where the half moon is deepest, under its pennants.
    const hall = mid.from(0, QUAY + 0.06, -BAY - 2), p = box(74, 46, 40, 3, WASH), at = hall.from(0, 0, -52), s = shell(at, p, { trim: 'wood', broad: true });
    s.front.put('door', 'wood', 0, 1, 0.2, { size: [7.2, 10, undefined], shade: 1.5 }); for (const x of [-7, 7]) lamp(s.front, x, 7, 0.3);
    windows(p, s.front, p.w, 6, 'wood', (k, i) => !k && (i === 2 || i === 3), 1.25); windows(p, s.back, p.w, 6, 'wood', undefined, 1.25); for (const e of [s.left, s.right]) windows(p, e, p.deep, 3, 'wood', undefined, 1.25);
    boardwalk(p, s, 'wood', 10);
    for (let i = 0; i < 12; i++) s.front.put('pennant', i % 2 ? ORANGE : BLUE, (i - 5.5) * 5.6, 18.6, 2.2, { size: [4.4, 8.4, undefined], seen: 3, shade: 1.1 }); // one for each letter
    s.front.put('box', WOOD, 0, 26.6, 2.4, { size: [68, 0.3, 0.3], seen: 2 }); for (const x of [-31, 0, 31]) s.front.put('box', WOOD, x, 26.6, 0.9, { size: [0.3, 0.3, 3.2], seen: 2 });
    for (const x of [-26, 26]) at.from(x, 40, 20, 0.5).put('mast', WOOD, 0, 0, 0, { size: [1, 30, 1], seen: 0 }).put('box', WOOD, 3.6, 28.5, 0.2, { size: [7.4, 0.4, 0.4], seen: 0 }).from(4.6, 27, 0, 0).put('pennant', x < 0 ? ORANGE : BLUE, 0, -11, 0, { turn: 0, size: [5.6, 13, undefined], seen: 0 });
    at.put('hut', WASH, 14, 40.2, -10, { size: [8, 9, 9], seen: 0 });
    // What people threw up against each other, and left.
    const wall = hall.from(-62, 0, -14, 0.5); for (let i = 0; i < 16; i++) wall.put(i % 3 === 1 ? 'table' : 'box', 'wood', b.between(-13, 13), b.between(0, 2.6), b.between(-2, 2), { size: i % 3 === 1 ? undefined : [b.between(5, 10), b.between(0.3, 0.9), b.between(0.8, 2.4)], turn: b.between(0, 3), shade: b.between(0.8, 1.35), seen: 3 });
    // Piers, and what lies at them.
    const pier = (deg: number, long: number, crane: number | null) => { const a = (deg / 180) * Math.PI, f = mid.from((BAY - 2) * Math.sin(a), 0, -(BAY - 2) * Math.cos(a), a + Math.PI / 2); pierOut(f, long, 'wood', { crane, shade: 1.1 }); f.from(0, 0, 0).put('box', 'wood', -1, DECK, 0, { size: [6, QUAY - DECK + 0.2, 20], seen: 3, shade: 1.1 }); return f; };
    const west = pier(-46, 250, 90), middle = pier(2, 280, 60), east = pier(50, 240, 120);
    raker(west, 168, 36, { turn: Math.PI, shade: 1.05 }); raker(middle, 176, -38, { shade: 0.9 }); raker(middle, 196, 38, { turn: Math.PI, shade: 1.2 }); raker(east, 160, -37, { shade: 1 });
    smack(west, 60, -21, { shade: 1.1 }); smack(west, 122, -21, { turn: Math.PI, shade: 0.85 }); smack(west, 180, -21, { shade: 0.95 }); for (const [x, t, k] of [[40, 0, 1], [96, Math.PI, 0.8], [152, 0, 1.2], [206, Math.PI, 0.95]]) smack(east, x, 21, { turn: t, shade: k });
    for (const [deg, k] of [[-24, 1], [-17, 0.85], [24, 1.15], [30, 0.9]]) { const a = (deg / 180) * Math.PI; smack(mid, (BAY - 30) * Math.sin(a), -(BAY - 30) * Math.cos(a), { turn: a + Math.PI / 2, shade: k }); }
    for (const [deg, t] of [[-32, 0.1], [-29, -0.1], [34, 0]]) { const a = (deg / 180) * Math.PI; mid.from((BAY + 20) * Math.sin(a), QUAY, -(BAY + 20) * Math.cos(a), a + t).put('fish-rack', 'wood', 0, 0, 0); }
  },
};

export const lodge: Building = {
  id: 'osanas-lodge', name: 'Lady Osana’s lodge', place: 'osanas-hunting-lodge', ground: [330, 330],
  sign: null,
  says: [
    { what: 'This hunting lodge is like a palace. Its pale towers and pointed domes, all of them slender, crowd up out of the forest.', basis: 'book', src: book(['CoT', 'prologue']) },
    { what: 'The ground is cleared all round it, and the rooms are empty. Some windows are broken.', basis: 'book', src: book(['CoT', 'prologue']) },
    { what: 'Ornate gates bound in brass stand open on a paved court.', basis: 'book', src: book(['CoT', 'prologue']) },
    { what: 'Marble balconies and wide windows look down on the court from every side.', basis: 'book', src: book(['CoT', 'prologue']) },
    { what: 'At the far end a broad marble stair leads up to tall carved doors with a gilded ring to pull them by.', basis: 'book', src: book(['CoT', 'prologue']) },
    { what: 'One of the stable doors off the court hangs ajar.', basis: 'book', src: book(['CoT', 'prologue']) },
    { what: 'How many towers there are, the height of the halls, and the colour of the domes.', basis: 'guess', why: 'The book says a mass of towers and counts none.' },
  ],
  build(b) {
    const DOME = TEAL, sh = 1.5, ground = (w: number, d: number, z: number) => b.put('yard', WORN, 0, 0.02, z, { size: [w, 0.2, d], seen: 0 }); ground(318, 318, 0);
    b.put('strip', PAVING, 0, 0.1, 32, { size: [132, 0.4, 150], seen: 0 }).put('strip', GROUND, 0, 0.05, 134, { size: [18, 0.3, 58], seen: 0 });
    const hole = (n: number) => (n * 7 + 3) % 11 < 2;
    /** Rows of wide windows, some of them out. */
    const lights = (p: Plot, side: Raise, wide: number, n: number, skip: (k: number, i: number) => boolean = () => false, salt = 0) => {
      windows(p, side, wide, n, W, (k, i) => skip(k, i) || hole(k * 5 + i + salt), 0.98);
      for (let k = 0; k < p.storeys; k++) { const { low, high } = clear(p, k); for (let i = 0; i < n; i++) if (!skip(k, i) && hole(k * 5 + i + salt)) side.put('box', DARK, ((i + 0.5) / n - 0.5) * wide * 0.96, low + (high - 6.2) * 0.5, 0.3, { size: [5, 6.2, 0.3], seen: 3, shade: 0.28 }).put('box', W, ((i + 0.5) / n - 0.5) * wide * 0.96 + 0.8, low + (high - 6.2) * 0.5, 0.5, { size: [0.3, 3.4, 0.3], turn: 0, seen: 2 }); }
    };
    // The hall at the end of the court.
    const at = b.from(0, 0, -74), p = box(128, 62, 42, 3, W), s = shell(at, p, { broad: true }), floor = 7;
    lights(p, s.front, p.w, 8, (k, i) => (k === 0 && i > 1 && i < 6) || (k === 1 && [1, 2, 5, 6].includes(i)), 1); lights(p, s.back, p.w, 8, undefined, 4); for (const e of [s.left, s.right]) lights(p, e, p.deep, 4, undefined, 2);
    for (const i of [1, 2, 5, 6]) balcony(p, s.front, ((i + 0.5) / 8 - 0.5) * p.w * 0.96, 1, 12.5, W, W);
    s.front.put('block', W, 0, 0, 8, { size: [46, floor, 16], seen: 0 }); flight(s.front, 0, 40, floor, 16);
    s.front.put('box', W, 0, 21.6, 7, { size: [30, 1.4, 14], seen: 0 }); for (const x of [-13.4, 13.4]) for (const z of [13]) s.front.put('pillar', W, x, floor, z, { size: [2.6, 14.6, 2.6], seen: 0 });
    s.front.put('box', W, 0, floor, 1, { size: [13, 14.4, 2], seen: 0 }).put('door-carved', 'wood', 0, floor, 2, { size: [9.6, 13.6, undefined], shade: 1.6 }).put('door-ring', BRASS, 1.5, floor + 4.2, 2.65, { seen: 1.4, shade: 1.3 });
    const up = at.from(0, 42, -6), q = box(64, 40, 15, 1, W), t = shell(up, q, { broad: true }); lights(q, t.front, q.w, 4, undefined, 3); lights(q, t.back, q.w, 4); for (const e of [t.left, t.right]) lights(q, e, q.deep, 3, undefined, 6);
    for (const [x, z, h, w] of [[-66, 30, 74, 20], [66, 30, 74, 20], [-66, -32, 62, 18], [66, -32, 88, 20], [0, -34, 96, 21]] as const) tower(at, x, z, h, w, DOME, sh);
    for (const e of [-1, 1]) tower(up, e * 33, 20, 28, 12, DOME, sh);
    // The ranges on both sides. The stables are on the right.
    for (const e of [-1, 1]) {
      const wing = b.from(e * 92, 0, 36), v = box(48, 156, 28, 2, W), w = shell(wing, v, { broad: true }), inner = e < 0 ? w.right : w.left, outer = e < 0 ? w.left : w.right;
      lights(v, inner, v.deep, 9, (k, i) => (!k && (e > 0 ? i > 2 : i === 4)) || (k === 1 && i % 2 === 1), e + 3); lights(v, outer, v.deep, 9, undefined, e + 7); lights(v, w.front, v.w, 3, undefined, 5);
      for (const i of [1, 3, 5, 7]) balcony(v, inner, ((i + 0.5) / 9 - 0.5) * v.deep * 0.96, 1, 13, W, W);
      if (e > 0) for (const [i, x] of [-52, -34, -16].entries()) { if (i === 1) { inner.put('box', DARK, -x, 0.3, 0.1, { size: [8.4, 9.6, 0.4], seen: 3, shade: 0.25 }); inner.from(-x + 5, 0.2, 0.3, -1.1 + Math.PI).put('barn-door', 'wood', 5, 0, 0, { shade: 1.25 }); } else inner.put('barn-door', 'wood', -x, 0.2, 0.3, { shade: 1.25 }); }
      else inner.put('door', 'wood', 0, 0.6, 0.2, { size: [6.4, 9.4, undefined], shade: 1.4 });
      tower(wing, e * -22, 80, 52, 17, DOME, sh); tower(wing, e * 24, 78, 40, 15, DOME, sh); tower(wing, e * 24, -78, 46, 15, DOME, sh); tower(wing, e * 25, 0, 58, 14, DOME, sh);
      wing.put('chimney', 'stone', e * 6, 27, 26, { size: [5, 13, 4.4], seen: 0 });
      // The gate wall, and a leaf of the gate thrown back.
      b.put('block', W, e * 40, 0, 112, { size: [46, 21, 7], seen: 0 }); for (const turn of [0, Math.PI]) { const f = b.from(e * 40, 0, 112, turn).from(0, 0, 3.5); for (const y of [0, 9.5]) f.bays('lap', W, 46, y, { size: [undefined, 9.5], seen: 0 }); f.bays('ridge', W, 46, 18.6, { seen: 0 }); }
      b.put('block', W, e * 15, 0, 112, { size: [6, 27, 9], seen: 0 }).put('gatepost', W, e * 15, 26, 112, { size: [4, 9, 4], seen: 0 });
      const leaf = b.from(e * 12, 0, 109, e > 0 ? Math.PI + 1.25 : -1.25); leaf.put('great-leaf', 'wood', 5.6, 0, 0, { seen: 0, shade: 1.2 }).put('great-leaf-brass', BRASS, 5.6, 0, 0, { seen: 2, shade: 1.1 });
      for (const [x, z] of [[150, 130], [146, -120], [60, -152]]) b.tree(e * x, z, 40, { kind: 'fir' });
    }
  },
};
