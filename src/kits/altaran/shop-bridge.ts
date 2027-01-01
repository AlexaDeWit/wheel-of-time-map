// A bridge in Ebou Dar with shops along both sides, where Mat lost ground to a white-plumed hat.
import type { Building } from '../format';
import { deck, SPAN } from './canal';
import { paved } from './houses';
import { BRICK, PLASTER, TILE, WATER } from './stuffs';

export const bridge: Building = {
  id: 'ebou-dar-shop-bridge', name: 'A bridge of shops', place: 'ebou-dar', ground: [130, 150], sign: null,
  says: [
    { what: 'The city is cut up by canals, and barges crowd them. The largest bridges carry shops along both sides, which jut out above the water.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }, { book: 'LoC', ch: 47 }] },
    { what: 'The shops are of wood and open in front, each with one large shutter. Raised, it shows the shop’s sign, and lowered it closes the shop for the night.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'A golden scale and hammer marks a goldsmith’s stall.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Twin statues of pale marble stand at the end of the bridge: women, somewhat over life size, each with a hand raised to the sky.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'The canal is lined with stone.', basis: 'book', src: [{ book: 'LoC', ch: 13 }] },
    { what: 'Statues at both ends, and what the other stalls sell.', basis: 'guess', why: 'The book names two statues and the goldsmith. Another bridge has statues at either end.' },
    { what: 'All sizes, and the timbers that brace the shops from the side of the bridge.', basis: 'guess', why: 'Something has to carry what hangs over the water.' },
  ],
  build(b) {
    b.put('strip', WATER, 0, 0, 0, { size: [47, 0.3, 148], seen: 0 });
    for (const s of [-1, 1]) for (let i = 0; i < 12; i++) { const z = -69 + i * 11.6 + (i > 5 ? 10.4 : 0); if (Math.abs(z) < 16) continue; b.from(s * 25, 0, z, s * (Math.PI / 2)).put('quay', 'stone', 0, 0, 0, { size: [11.6, undefined, undefined], seen: 0 }); }
    for (const s of [-1, 1]) paved(b, PLASTER, 37, 148, 0, 0.78, s * 45);
    b.put('span', PLASTER, 0, 0, 0, { seen: 0, shade: 0.97 });
    // The shops stand where the deck is nearly level, on sills that make up the rest. The rails go on past them.
    for (const s of [-1, 1]) {
      b.put('rail', PLASTER, 0, 0, s * 14.2, { seen: 0 });
      const side = b.from(0, 0, s * 15, s > 0 ? Math.PI : 0);
      [-18.6, -9.3, 0, 9.3, 18.6].forEach((x, i) => {
        const y = Math.max(deck(x - 4.5), deck(x + 4.5)) + 0.05, at = side.from(x, y, -0.2), what = (i + (s > 0 ? 0 : 2)) % 3, mat = [BRICK, TILE, 'stone'][what] as typeof BRICK;
        at.put('stall', 'wood', 0, 0, 0, { seen: 0, shade: 1.15 + 0.12 * ((i * 2 + (s > 0 ? 1 : 0)) % 3) });
        at.put('box', 'wood', 0, -3, -1.6, { size: [9, 3, 7.8], seen: 0, shade: 0.9 });
        side.from(x, y - 5.1, -3.3, Math.PI).put('strut', 'wood', 0, 0, 0, { shade: 0.95 });
        at.put(['emblem-scales', 'emblem-fish', 'emblem-knife'][what], what === 0 ? 'metal' : mat, 0, 6.65, 6.95, { size: [2.9, 1.65, 0.2], shade: what ? 1.2 : 1.6, seen: 2 });
      });
    }
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.from(x * (SPAN + 1.5), 0, z * 15, x > 0 ? Math.PI / 2 : -Math.PI / 2).put('pedestal', PLASTER, 0, 0, 0, { size: [4.4, 4.6, 4.4], seen: 0 }).put('statue', PLASTER, 0, 4.6, 0, { size: [3.6, 7.8, 3.6], seen: 0 });
    for (const [x, z, t] of [[-9, 48, 0.03], [9, 54, -0.04], [-4, -44, 0.02], [12, 0, 0]] as const) b.from(x, 0.3, z, Math.PI / 2 + t).put('barge', 'wood', 0, 0, 0, { size: [36, undefined, 8.4], seen: 0, shade: b.between(0.95, 1.3) });
    b.from(-23.5, -0.6, 62, -Math.PI / 2).put('landing', 'stone', 0, 0, 0);
  },
};
