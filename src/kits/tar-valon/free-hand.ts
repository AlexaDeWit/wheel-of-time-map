// Three buildings that New Spring shows in a sentence each: what Ogier masons made where they were given a free hand.
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { lamp } from '../andor/shell';
import { book } from './build';
import { side } from './free-parts';
import { BLUE, CAT, CREAM, DARK, PAVING, POOL, RED, REDSTONE, WHITE } from './mats';

/** Stone for fish and birds. The book gives the colours, and the stone is ours. */
export const GREEN: Mat = `stone|${Biome.Grassland}`, GILT: Mat = `stone|${Biome.Beach}`, PLAIN: Mat = 'stone', PALE: Mat = CREAM;
const free: Say = { what: 'Ogier built it, and nobody told them what to make. The city has many such buildings, several on every street.', basis: 'book', src: book('NS', 4) };
const way = (at: Raise, mat: Mat, shade = 1, wide = 9) => { at.put('portal', mat, 0, 0.6, 0, { size: [wide, 12.4, 1.4], shade }).put('door-arched', 'wood', 0, 0.6, 0.15, { size: [wide * 0.58, 10.9, undefined], shade: 1.15 }).put('steps', mat, 0, -0.4, 0.3, { size: [wide * 0.66, 1.1, 2.9], shade }); };

interface Swim { x: number; z: number; turn: number; k: number; body: Mat; tone: number; fins: Mat; finTone: number; stripe?: Mat }
function swim(b: Raise, { x, z, turn, k, body, tone, fins, finTone, stripe }: Swim) {
  const at = b.from(x, 0, z, turn), whole = (part: string, mat: Mat, shade: number, seen = 0) => at.put(part, mat, 0, 0, 0, { size: [104 * k, 42 * k, 34 * k], shade, seen });
  whole('fish-body', body, tone); whole('fish-fins', fins, finTone); whole('fish-face', fins, finTone * 1.15, 1); whole('fish-eyes', DARK, 0.7, 1); if (stripe) whole('fish-stripes', stripe, 1.05);
  for (const s of [1, -1] as const) {
    for (const u of [0.555, 0.715]) { const p = side(u, 2, s); way(at.from(p.x * k, 0, p.z * k + s * 0.9, p.turn), body, tone * 1.1, 10); }
    for (const u of [0.4, 0.475, 0.55, 0.625, 0.7]) { const p = side(u, 20, s), h = 17 * k; if (u > 0.66 && k < 1) continue; at.from(p.x * k, h, p.z * k + s * 0.1, p.turn).put('lid-window', body, 0, 0, 0, { size: [5.4, 6.8, 9], shade: tone * 1.12, seen: 4 }).put('lid-pane', 'wood', 0, 0.45, 0, { size: [3.6, 5.5, undefined], seen: 3 }); }
  }
}
export const fishMarket: Building = {
  id: 'great-fish-market', name: 'The Great Fish Market', place: 'tar-valon', ground: [400, 330],
  sign: { what: 'There is no board. The fish are their own sign.', basis: 'guess', why: 'The book mentions none.' },
  says: [
    { what: 'The city’s largest market has the look of a shoal of giant fish. Some are green, some red, some blue, and some have stripes.', basis: 'book', src: book('NS', 4) }, free,
    { what: 'There are eight halls, each a whole fish 80 to 110 feet long, all swimming the same way.', basis: 'guess', why: 'The book gives neither their number nor their size. A shoal turns together.' },
    { what: 'People go in by doors in the bellies. Tubs, tables and carts fill the lanes between.', basis: 'guess', why: 'The book does not go inside, or say what is sold there. Fish seems likely.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [396, 0.1, 326], seen: 0 });
    const blue = { body: CAT, tone: 1.35, fins: BLUE, finTone: 1.3 }, red = { body: REDSTONE, tone: 1.15, fins: RED, finTone: 1 }, green = { body: GREEN, tone: 1.1, fins: GREEN, finTone: 0.8 }, striped = { body: PALE, tone: 0.95, fins: BLUE, finTone: 1.2, stripe: BLUE };
    const shoal: Swim[] = [{ x: -98, z: 96, turn: -0.1, k: 1, ...blue }, { x: 36, z: 104, turn: 0.1, k: 1.05, ...red }, { x: -40, z: 28, turn: 0.06, k: 1.05, ...striped }, { x: 104, z: 34, turn: -0.05, k: 1, ...green }, { x: -134, z: -40, turn: 0.1, k: 0.82, ...red }, { x: 20, z: -50, turn: -0.08, k: 1.05, ...blue }, { x: 134, z: -60, turn: 0.1, k: 0.84, ...striped }, { x: -66, z: -114, turn: -0.06, k: 1, ...green }];
    for (const f of shoal) swim(b, f);
    for (const [x, z] of [[-20, 66], [90, 70], [-120, 44], [40, -8], [-60, -12], [70, -92], [-10, -96]]) { const at = b.from(x, 0, z, b.between(-0.2, 0.2)); for (let i = 0; i < 2; i++) at.put('table', 'wood', i * 7 - 3, 0, 0); for (let i = 0; i < 4; i++) at.put('barrel', 'wood', -9 + i * 5.8, 0, -4.4, { shade: b.between(0.85, 1.15) }); }
    for (const [x, z, t] of [[150, 102, 1.4], [-168, 62, 0.2], [96, -126, -1.2]]) b.put('grain-cart', 'wood', x, 0, z, { turn: t, seen: 0 });
    const f = b.from(168, 0, 138); f.put('basin', WHITE, 0, 0, 0, { size: [26, 3, 26], seen: 0 }).put('water', POOL, 0, 1.9, 0, { size: [22.4, undefined, 22.4], seen: 0 }).put('pedestal', WHITE, 0, 0, 0, { size: [5, 5.4, 5], seen: 3 }).put('stone-fish', WHITE, 0, 5.2, 0, { turn: 0.5, seen: 4, shade: 1.08 });
  },
};

export const guildHall: Building = {
  id: 'kandori-guild-hall', name: 'The Kandori merchants’ guild hall', place: 'tar-valon', ground: [210, 170], sign: null,
  says: [
    { what: 'One cannot tell if it shows horses in the breakers, or breakers on their way to becoming horses.', basis: 'book', src: book('NS', 4) }, free,
    { what: 'One long wave of pale stone is about to break, and nine white horses come out of it. Their manes end as spray.', basis: 'guess', why: 'The sentence can be read both ways, so the horses here are only half out of the water.' },
    { what: 'Kandori merchants wear silver chains across the chest, and they ride in the city’s streets.', basis: 'book', src: book('NS', 4) },
    { what: 'The doors are under the curl of the wave, and the windows of the offices in its back.', basis: 'guess', why: 'A guild needs rooms, and the book does not say where they are.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [206, 0.1, 166], seen: 0 });
    const at = b.from(0, 0, -18); at.put('terrace-wave', CREAM, 0, 0, 0, { shade: 0.72, seen: 0 }).put('surf-foam', WHITE, 0, 0, 0, { shade: 1.04, seen: 0 });
    // Those in front touch the street. Those behind are still up in the wave.
    for (const [x, y, z, k, t] of [[-58, 0, 16, 0.86, -0.16], [-36, 0, 24, 1, -0.08], [-14, 0, 20, 0.94, -0.03], [12, 0, 26, 1.06, 0.04], [36, 0, 20, 0.95, 0.06], [59, 0, 15, 0.86, 0.15], [-47, 9, 7, 0.86, -0.1], [0, 11, 9, 0.9, 0], [47, 9, 7, 0.86, 0.1]] as const) { const h = at.from(x, y, z, t); h.put('surf-horse', WHITE, 0, 0, 0, { size: [13 * k, 37 * k, 36 * k], seen: 0, shade: 1.02 }).put('surf-mane', WHITE, 0, 0, 0, { size: [10 * k, 36 * k, 30 * k], seen: 1, shade: 0.84 }); if (y === 0) at.from(x, 0, z, t).put('terrace-spray', WHITE, 0, 0, 6 * k, { size: [22 * k, 7 * k, 20 * k], seen: 1, shade: 0.98 }); }
    for (const x of [-25, 0, 24]) { const d = at.from(x, 0, 3.4); way(d, WHITE, 0.9, 10); for (const s of [-1, 1]) lamp(d.from(0, 0, 1.1), s * 4.4, 6.4); }
    const back = at.from(0, 0, 0, Math.PI); for (const [y, z, n] of [[3, 33.6, 12], [13, 29.4, 11], [23.5, 22.4, 9]] as const) for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * (y > 20 ? 88 : 108); if (y === 3 && (i === 5 || i === 6)) continue; back.put('lid-window', CREAM, x, y, z, { size: [5.6, 7, 12], shade: 0.8, seen: 4 }).put('lid-pane', 'wood', x, y + 0.45, z, { size: [3.7, 5.7, undefined], seen: 3 }); }
    way(back.from(0, 0, 35.6), WHITE, 0.95, 10);
    for (const s of [-1, 1]) b.put('bench', WHITE, s * 84, 0, 40, { turn: Math.PI / 2, size: [7, undefined, undefined] });
  },
};

export const birdBank: Building = {
  id: 'golden-birds-bank', name: 'The bank of the golden birds', place: 'tar-valon', ground: [130, 120], sign: null,
  says: [
    { what: 'A bank, three storeys high, that makes people think of birds of golden marble as they leave the ground.', basis: 'book', src: book('NS', 4) }, free,
    { what: 'The book does not name the bank. The name here is ours.', basis: 'guess', why: 'It needs something to be called by.' },
    { what: 'Each storey is set back behind the one below, and birds rise round all three, with one over the roof.', basis: 'guess', why: 'So that the whole house seems to lift.' },
    { what: 'The windows between the wings are small, and the one door is heavy. The walls are plain warm stone, so that the birds stand out.', basis: 'guess', why: 'There is money inside.' },
  ],
  build(b) {
    b.put('strip', PAVING, 0, 0, 0, { size: [128, 0.1, 118], seen: 0 }).put('terrace', WHITE, 0, 0, -6, { size: [96, 1.6, 82], seen: 0, shade: 0.9 });
    const at = b.from(0, 1.6, -6), T = 1.12, fowl = (q: Raise, x: number, y: number, z: number, k: number, t = 0) => q.from(x, y, z, t).put('marble-bird', GILT, 0, 0, 0, { size: [34 * k, 31 * k, 24 * k], seen: 0, shade: T });
    [[68, 54, 3, 2], [50, 37, 2, 1], [31, 22, 1, 1]].forEach(([w, d, front, flank], f) => {
      const y = f * 16, q = at.from(0, y, 0); q.put('block', PLAIN, 0, 0, 0, { size: [w, 16.6, d], seen: 0, shade: 1.06 }); const walls = q.walls(w, d);
      for (const k of ['front', 'back', 'left', 'right'] as const) {
        const long = k === 'front' || k === 'back' ? w : d, n = k === 'front' || k === 'back' ? front : flank, one = long / n; walls[k].bays('ashlar', PLAIN, long, 0, { size: [undefined, 16], seen: 0, shade: 1.06 }); walls[k].bays('cornice', GILT, long, 14.6, { seen: 2, shade: T * 1.08 });
        for (let i = 0; i < n; i++) { const x = (i + 0.5) * one - long / 2, k2 = Math.min(0.94, one / 25); if (!(f === 0 && k === 'front' && i === 1)) fowl(walls[k], x, f ? -1 : 0, 4, k2); }
        for (let i = 1; i < n; i++) { const x = i * one - long / 2; walls[k].put('lid-window', GILT, x, 4, 0.6, { size: [5, 6.6, 8], shade: T * 1.1, seen: 3 }).put('lid-pane', 'wood', x, 4.42, 0.6, { size: [3.3, 5.4, undefined], seen: 3 }); }
      }
      if (f === 0) { const g = walls.front.from(0, 0, 0.6); g.put('portal', WHITE, 0, 0, 0, { size: [9.4, 12.6, 1.6], shade: 0.95 }).put('door-arched', 'wood', 0, 0, 0.2, { size: [5.4, 11, undefined], shade: 0.95 }).put('steps', WHITE, 0, -1.6, 0, { size: [6.6, 1.6, 3.2], shade: 0.95, seen: 0 }); for (const s of [-1, 1]) lamp(g.from(0, 0, 1.3), s * 4.1, 6.6); }
    });
    fowl(at, 0, 47, 1, 1.15); for (const s of [-1, 1]) fowl(at, s * 9, 46, -6, 0.64, s * 0.7);
  },
};
export const freeHand = [fishMarket, guildHall, birdBank];
