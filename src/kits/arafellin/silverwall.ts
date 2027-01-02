// The Silverwall Keeps: two fortresses that face each other across Firchon Pass, on the border with Kandor.
// The pass runs along z and the road through it with it, so that one comes from Kandor at +z. The rock is part of the model.
import type { Building, Raise } from '../format';
import { curtain, gateway, parapet, roundTower, squareTower, steps } from '../shienar/forts';
import { streetLamp } from '../borderland/build';
import { book, cote, grayed, lamp, roseBanner, wagon } from './build';
import { GRASS, GROUND, KEEP, ROCK, ROOF, SILVER, SLATE, STONE } from './stuffs';

/** Half the road between the keeps, how far off the rock is, how high it is, and the half width and length of it all. */
const ROAD = 42, FACE = 92, HIGH = 150, X = 170, Z = 190;
/** Each keep climbs its wall of rock in three steps: [how long, its foot, its walk, how far its face is from the rock]. */
const STEPS = [[236, 0, 56, FACE - ROAD], [184, 56, 104, 32], [126, 104, 150, 15]] as const;

function rock(b: Raise, s: number) {
  const mid = (s * (FACE + X)) / 2, w = X - FACE, at = b.from(mid, 0, 0), q = at.walls(w, Z * 2 - 30);
  at.put('terrace', ROCK, 0, 0, 0, { size: [w, HIGH, Z * 2 - 30], seen: 0, shade: 0.46 }).put('strip', GRASS, 0, HIGH + 0.05, 0, { size: [w, 0.1, Z * 2 - 30], seen: 0 });
  for (const k of ['front', 'back', 'left', 'right'] as const) q[k].bays('terrace-cliff', ROCK, (k === 'front' || k === 'back' ? w : Z * 2 - 30) + 12, 0, { size: [undefined, HIGH + 0.2, 10], seen: 0, shade: 0.5 });
}
function slate(t: Raise, x: number, y: number, z: number, wide: number, high: number) { t.put('cone-roof', SLATE, x, y, z, { size: [wide, high, wide], seen: 0, shade: ROOF }); }
/** One of the two keeps, in a frame whose +z looks over the road. */
function keep(k: Raise, first: boolean) {
  for (const [i, [long, foot, walk, out]] of STEPS.entries()) {
    const w = k.from(0, foot, out);
    curtain(w, 0, long, walk - foot, { thick: out + 1, face: 'ashlar-vast' });
    // Pocked with slits, in rows over the road.
    const rows = i ? 2 : 3, n = Math.floor((long - 30) / 66); for (let r = 0; r < rows; r++) for (let j = 0; j < n; j++) w.put('arrowslit-row', 'stone', (j - (n - 1) / 2) * 70 + (r % 2 ? 9 : -9), 13 + r * 13.5, 0.4, { size: [64, undefined, undefined] });
    for (const s of [-1, 1]) {
      const thick = [40, 32, 28][i], top = [78, 62, 58][i], x = s * (long / 2), z = -thick * 0.28; roundTower(w, x, z, thick, top, { slits: 3 });
      w.put('drum', 'stone', x, top - 7, z, { size: [Math.max(18.4, thick * 0.62), 20, Math.max(18.4, thick * 0.62)], seen: 0 }); slate(w, x, top + 12.6, z, thick * 0.8, thick * 0.95);
    }
  }
  const low = k.from(0, 0, FACE - ROAD), mid = k.from(0, 56, 32), top = k.from(0, 104, 15);
  for (const x of [-62, 0, 62]) low.put('archers-balcony', 'stone', x, 40, 0.3); for (const x of [-30, 30]) mid.put('archers-balcony', 'stone', x, 32, 0.3);
  steps(low.from(0, 56, -18), -70, 0, 48); steps(mid.from(0, 48, -17), 20, 0, 46);
  // A great tower over it all, half on the rock, and a hall behind it with the alarm bell.
  const t = top.from(0, 46, 0); squareTower(t, 0, 44, 42, 46, { gallery: false }); t.put('block', 'stone', 0, 46, -21, { size: [30, 12, 28], seen: 0 }).put('spire', SLATE, 0, 58, -21, { size: [36, 34, 34], seen: 0, shade: ROOF });
  roseBanner(t, 0, 20, 0.7, 1.35); for (const s of [-1, 1]) roseBanner(low, s * 92, 26, 0.7, 1.3);
  const hall = top.from(0, 46, -66), m = { w: 92, deep: 30, rise: 24 }; hall.put('block', 'stone', 0, 0, 0, { size: [m.w, 26, m.deep], seen: 0 }).roof('slates', SLATE, { ...m, up: 26, shade: ROOF }).gables('stone', { ...m, up: 26 }); const q = hall.walls(m.w, m.deep);
  for (const side of ['front', 'back'] as const) { q[side].bays('ashlar-broad', 'stone', m.w, 0, { size: [undefined, 26], seen: 0 }); for (let i = 0; i < 6; i++) if (side === 'back' || Math.abs(i - 2.5) > 1) q[side].put('window-shuttered', 'wood', (i - 2.5) * 14.6, 14, 0.3); } q.back.put('door-strapped', 'wood', 0, 0.2, 0.3, { size: [6, 9, undefined] });
  cote(hall, 30, 50, 'stone', 1.05, 1.35);
  // The window from which Prince Kaisel saw Lan ride out: high in the last tower, towards Arafel.
  if (first) for (const y of [33, 50]) low.from(-118 - 17.7, 0, -11.2, Math.PI / 2).put('window-shuttered', 'wood', 0, y, 0, { size: [5.6, 5.6, undefined] });
}

export const silverwall: Building = {
  id: 'silverwall-keeps', name: 'The Silverwall Keeps', place: 'silverwall-keeps', ground: [372, 412], sign: null,
  says: [
    { what: 'Silverwall is two fortresses in one. Each climbs a sheer side of a narrow pass, and together they look like the two sides of a huge doorway.', basis: 'book', src: book('ToM', 42) },
    { what: 'The road runs a long way between high stone walls full of arrowslits. Lan felt a thousand archers aiming at him.', basis: 'book', src: book('ToM', 42) },
    { what: 'Gates stand between the two keeps, with a guard post where goods are looked over and a tariff is paid.', basis: 'book', src: book('ToM', 42) },
    { what: 'The keep on the left, as one looks back from Arafel, has a window over the road. From it Prince Kaisel of Kandor knew Lan by his horse.', basis: 'book', src: book('ToM', 42) },
    { what: 'The pass marks the border of Kandor and bars the way to Shol Arbela. Arafel has held out here against Trollocs more than once.', basis: 'book', src: book('ToM', 42, ['Companion', 'Firchon Pass']) },
    { what: 'Each keep climbs the rock in three steps, with a great tower at the top.', basis: 'guess', why: 'The book says built up the wall of the pass. This is one way to do it.' },
    { what: 'The stone is pale.', basis: 'guess', why: 'It goes with the name. The book gives no colour and does not explain the name.' },
    { what: 'The road is 84 feet wide, the rock 150 feet high and the keeps 236 feet long.', basis: 'guess', why: 'No measure is given. It had to be narrow, and take a while to ride through.' },
    { what: 'The two walls of rock belong to this model only. On the map they will have to come from the land.', basis: 'guess', why: 'In the gallery there is no pass to stand in.' },
    { what: 'The Roses on the walls, and an alarm bell over each hall.', basis: 'guess', why: 'The colours are those of the banner in the Companion. Bells are the mark of this country in all our kit.' },
  ],
  build(b) {
    b.put('strip', GROUND, 0, 0.02, 0, { size: [FACE * 2, 0.1, Z * 2 + 30], seen: 0, shade: 0.9 });
    for (const s of [-1, 1]) rock(b, s);
    grayed(b, () => {
      // Looking back from Arafel, at -z, the keep on the left is at +x.
      for (const s of [-1, 1]) keep(b.from(s * FACE, 0, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2), s > 0);
      for (const [z, turn] of [[100, 0], [-100, Math.PI]] as const) {
        const w = b.from(0, 0, z, turn), g = gateway(w, 0, 22, 50, { k: 1.5 }); parapet(w, g.w, 50);
        for (const s of [-1, 1]) { squareTower(w.from(0, 0, 5), s * (g.w / 2 + 11), 22, 30, 70, { gallery: false, face: 'ashlar-broad' }); w.put('block', 'stone', s * 41, 0, -10, { size: [10, 50, 20], seen: 0 }); lamp(w, s * (g.clear + 2.6), 10); }
        roseBanner(w, 0, 29, 0.7, 1.05);
      }
    }, KEEP);
    // The guard post before the gate, and a cart whose load is being looked over.
    const post = b.from(-27, 0, 134, -Math.PI / 2), m = { w: 24, deep: 14, rise: 9 }; post.put('block', STONE, 0, 0, 0, { size: [m.w, 11, m.deep], seen: 0, shade: KEEP }).roof('tiles-low', SLATE, { ...m, up: 11, shade: ROOF }).gables(STONE, { ...m, up: 11, shade: KEEP });
    const q = post.walls(m.w, m.deep); for (const k of ['front', 'back', 'left', 'right'] as const) q[k].bays('ashlar', STONE, k === 'front' || k === 'back' ? m.w : m.deep, 0, { size: [undefined, 11], seen: 0, shade: KEEP }); q.front.put('door-strapped', 'wood', 6, 0.2, 0.3, { size: [4.6, 7.6, undefined] }).put('window-shuttered', 'wood', -5, 3.6, 0.35).put('door-bell', SILVER, 1.6, 6, 0.3); q.right.put('window-shuttered', 'wood', 0, 3.6, 0.35); lamp(q.front, 10, 6.4);
    b.from(-14, 0, 142, Math.PI / 2).put('table', 'wood', 0, 0, 0); for (const s of [-1, 1]) b.put('hitchrail', 'wood', s * 30, 0, 164, { turn: Math.PI / 2 }); for (const z of [150, 196]) for (const s of [-1, 1]) streetLamp(b, s * 20, z);
    wagon(b, 9, 146, Math.PI / 2, true); wagon(b, 10, 182, Math.PI / 2 + 0.05, true); for (let i = 0; i < 4; i++) b.put('barrel', 'wood', -2 - (i % 2) * 2.6, 0, 150 + i * 1.9);
  },
};
