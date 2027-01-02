// The Tarasin Palace with the square before it, and the small palace near the Three Towers Gate.
import { GROUND as YARD, PAVING } from '../../layers/settlements/kits';
import type { Building, Raise } from '../format';
import type { Mat } from '../../layers/settlements/kits';
import { paved } from './houses';
import { GREEN, PLASTER, TILE, WATER } from './stuffs';
import { fly } from '../heraldry/banner';
import { bay, DANCING, tarasinRooms, THREES } from './tarasin-rooms';

const ALL = ['front', 'back', 'left', 'right'] as const, FLOOR = 15.5;
/** A wing of the palace: its walls, the moulding at each floor, and a walled terrace on top. `crest` may say where along a side there is no wall, as
 *  another wing hides it: `x` runs along that side, from its middle. */
export function wing(b: Raise, w: number, d: number, floors: number, crest: boolean | ((side: (typeof ALL)[number], x: number) => boolean) = true) {
  const h = floors * FLOOR, s = b.walls(w, d);
  b.put('block', PLASTER, 0, 0, 0, { size: [w, h, d], seen: 0 });
  paved(b, PLASTER, w - 1, d - 1, h, 0.9);
  for (const k of ALL) { const wide = k === 'front' || k === 'back' ? w : d; if (crest) for (let i = 0, n = Math.ceil(wide / 12); i < n; i++) { const x = ((i + 0.5) / n - 0.5) * wide; if (crest === true || crest(k, x)) s[k].put('parapet', PLASTER, x, h, -1.1, { size: [wide / n, 4.4, undefined], seen: 0 }); } s[k].put('box', PLASTER, 0, h - 1.5, 0.1, { size: [wide + 1.6, 1.4, 1.6], shade: 1.05 }); }
  return s;
}
/** A dome on its drum, with coloured rings. */
export function domed(b: Raise, x: number, y: number, z: number, wide: number, ringed: Mat, pear = false) {
  const k = pear ? 'dome-pear' : 'dome', by = wide / b.sizeOf(k)[0], drum = wide * 0.64, tall = wide * 0.33;
  b.put('cupola-drum', PLASTER, x, y, z, { size: [drum, tall, drum], seen: 0 });
  const size = b.sizeOf(k).map((v) => v * by) as [number, number, number], up = y + tall;
  b.put(k, PLASTER, x, up, z, { size, seen: 0 }).put(`${k}-rings`, ringed, x, up, z, { size, seen: 0, shade: 1.1 });
}
/** A spire from the ground up, with its balconies. */
export function spired(b: Raise, x: number, z: number, high: number, wide: number, ringed?: Mat) {
  const by = high / 100;
  b.put('spire', PLASTER, x, 0, z, { size: [wide, high, wide], seen: 0 });
  if (ringed) b.put('spire-rings', ringed, x, 0, z, { size: [wide, high, wide], seen: 0, shade: 1.1 });
  for (const y of [38, 66]) b.put('ring', PLASTER, x, y * by - 4, z, { size: [wide * (y < 50 ? 1.24 : 1.1), 7.5, wide * (y < 50 ? 1.24 : 1.1)], seen: 0 });
}

export const tarasin: Building = {
  id: 'tarasin-palace', name: 'The Tarasin Palace', place: 'ebou-dar', ground: [560, 450], sign: null, inside: tarasinRooms,
  says: [
    { what: 'It takes up a whole side of the Mol Hara, all white plaster and polished marble. Its domes and spires rise over walks between columns, some of them four floors up.', basis: 'book', src: [{ book: 'LoC', ch: 47 }, { book: 'ACoS', ch: 16 }] },
    { what: 'Balconies are screened with white-painted wrought iron, so tight that nobody below can see who stands there.', basis: 'book', src: [{ book: 'ACoS', ch: 16 }, { book: 'ACoS', ch: 17 }] },
    { what: 'The city’s domes are shaped like turnips and like pears, white and banded with colour, and every one of them runs up to a sharp point.', basis: 'book', src: [{ book: 'LoC', ch: 47 }, { book: 'ACoS', ch: 14 }] },
    { what: 'Bands of red and green tile ring its pointed domes and its spires, and balconies wind about the spires.', basis: 'book', src: [{ book: 'ACoS', ch: 16 }] },
    { what: 'White steps sixty feet across lead up from the square to tall gilded doors with a carved pattern of coils.', basis: 'book', src: [{ book: 'ACoS', ch: 16 }] },
    { what: 'Sharp-pointed gates lead to several courts, and more of them pierce the high wall that hides the gardens. Gravel walks run between the flowers.', basis: 'book', src: [{ book: 'ACoS', ch: 16 }, { book: 'ACoS', ch: 17 }] },
    { what: 'The largest stableyard is paved with pale stone, with white stables on three sides behind paired doors.', basis: 'book', src: [{ book: 'TPoD', ch: 1 }] },
    { what: 'Two banners fly above it, the golden leopards of Altara, and a green Anchor and Sword on white for the queen’s own house.', basis: 'book', src: [{ book: 'TPoD', ch: 1 }] },
    { what: 'Behind the doors is a hall with five rings of balconies under a painted dome.', basis: 'book', src: [{ book: 'ACoS', ch: 16 }] },
    { what: 'The greatest dome stands over the entry hall.', basis: 'inferred', src: [{ book: 'ACoS', ch: 16 }], why: 'The hall’s ceiling is a dome, and it is called grand.' },
    { what: 'The walled gardens at both ends.', basis: 'guess', why: 'They fill the side of the square, which is wider than the wings we gave it.' },
    { what: 'How many wings, domes and spires there are, where the courts and gardens lie, and every size but the width of the steps.', basis: 'guess', why: 'No plan is given.' },
  ],
  build(all) {
    const b = all.from(0, 0, 51), F = 92, H = 4 * FLOOR; // the front range faces the square; courts lie behind it
    paved(b, PLASTER, 556, 58, 0, 0.78, 0, 139);
    b.put('yard', YARD, 0, 0, -20, { size: [554, 0.1, 380], seen: 0 });
    // The middle, with the steps, the golden doors and the great dome.
    const mid = b.from(0, 0, F), m = wing(mid, 104, 92, 4);
    mid.put('block', PLASTER, 0, H, -4, { size: [84, 15, 84], seen: 0 });
    domed(mid, 0, H + 15, -4, 84, TILE);
    m.front.put('flight', PLASTER, 0, 0, 0, { size: [64, 12, 27], seen: 0 }).put('gold-door', 'metal', 0, 12, 0.3, { size: [17, 27, undefined], seen: 0, shade: 1.2 }).put('portal', PLASTER, 0, 12, 0.1, { size: [24.3, 31.9, 3], seen: 0 });
    for (const s of [-1, 1]) {
      for (const f of [1, 2, 3]) { m.front.put('triple', PLASTER, s * 33, f * FLOOR + 1.3, 0.1).put('balcony', PLASTER, s * 33, f * FLOOR - 1.6, 0.05, { size: [15, 11.4, 4.6] }); }
      m.front.put('triple', PLASTER, s * 41.5, 2, 0.1, { size: [11, 11, undefined] });
    }
    m.front.put('triple', PLASTER, 0, 3 * FLOOR + 1.3, 0.1).put('balcony', PLASTER, 0, 3 * FLOOR - 1.6, 0.05, { size: [15, 11.4, 4.6] });

    let east = m.front;
    for (const s of [-1, 1]) {
      // The long front, with its columned walks on the upper floors: the better rooms are high, for the breeze.
      const long = b.from(s * 126, 0, F - 10), l = wing(long, 148, 56, 4, (k) => k !== (s > 0 ? 'left' : 'right')), n = 11, one = 148 / n;
      for (const f of [2, 3]) for (let i = 0; i < n; i++) if (s > 0 || f < 3 || !THREES.includes(i as 1)) l.front.put('arcade', PLASTER, ((i + 0.5) / n - 0.5) * 148, f * FLOOR, 0, { size: [one, FLOOR, undefined], seen: 0 });
      for (const x of [-56, -28, 0, 28, 56]) { l.front.put('triple', PLASTER, x, FLOOR + 1.3, 0.1); if (x % 56 === 0) l.front.put('balcony', PLASTER, x, FLOOR - 1.6, 0.05, { size: [15, 11.4, 4.6] }); l.front.put('window', PLASTER, x - 7, 3, 0.1).put('window', PLASTER, x + 7, 3, 0.1); }
      for (const x of [-60, -40, -20, 0, 20, 40, 60]) for (const f of s < 0 ? [3] : [1, 2, 3]) l.back.put('window', PLASTER, x, f * FLOOR + 2, 0.1, { size: [5.4, 10.6, undefined] });
      if (s < 0) { // the queen's rooms and her best guest's look down on the square through screens
        for (const i of THREES) l.front.put('triple', PLASTER, bay(i) + 126, 47.8, 0.1, { size: [11, 10.7, undefined] });
        for (const i of THREES) l.front.put('balcony', PLASTER, bay(i) + 126, 3 * FLOOR - 1.6, 0.05, { size: [one, 11.4, 4.6] }); // side by side, so they make long ones
        // The dancing floor reaches back from it, with tall windows.
        const [X0, X1] = [-174, DANCING.x[1] + 2], Z0 = DANCING.z[0] - 2, back = b.from((X0 + X1) / 2, 0, (Z0 + 105) / 2 - 51), d = wing(back, X1 - X0, 105 - Z0, 3, (k) => k === 'back' || k === 'right');
        for (const x of DANCING.back) d.back.put('triple', PLASTER, (X0 + X1) / 2 - x, 16, 0.1, { size: [16, 17.6, undefined] });
        d.right.put('triple', PLASTER, (Z0 + 105) / 2 - DANCING.side, 16, 0.1, { size: [16, 17.6, undefined] });
      }
      domed(long, s * 42, H, 0, 44, GREEN);
      domed(long, -s * 30, H, 0, 30, s > 0 ? TILE : GREEN, true);

      // A wing back from each end, with a gate through it, and the spires where the ranges meet.
      const w = b.from(s * 178, 0, -34), v = wing(w, 48, 196, 3, (k, x) => k === 'back' || (k !== 'front' && (k === 'left' ? x : -x) < -4));
      const outer = s > 0 ? v.right : v.left, inner = s > 0 ? v.left : v.right;
      if (s > 0) east = inner;
      for (const x of [-80, -48, 48, 80]) for (const f of [1, 2]) outer.put('triple', PLASTER, x, f * FLOOR + 1.3, 0.1);
      for (const x of [-84, -66, -48, -30, 30, 48, 66, 84]) { for (const f of [1, 2]) if (s > 0 || x > -40) inner.put('window', PLASTER, x, f * FLOOR + 2, 0.1, { size: [5.4, 10.6, undefined] }); outer.put('window', PLASTER, x, 3, 0.1); }
      for (const side of [outer, inner]) side.put('opening', PLASTER, 0, 0, 0.1, { size: [14, 12.4, undefined], seen: 0 }).put('portal', PLASTER, 0, 0, 0.1, { size: [17, 18, undefined], seen: 0 });
      outer.put('balcony', PLASTER, 0, 2 * FLOOR - 1.6, 0.05, { size: [15, 11.4, 4.6] }).put('triple', PLASTER, 0, 2 * FLOOR + 1.3, 0.1);
      // An attic without a window, over the half of it next to the front.
      const loft = w.from(0, 3 * FLOOR, 43); loft.put('block', PLASTER, 0, 0, 0, { size: [47, 16.5, 92], seen: 0, shade: 0.97 }); paved(loft, PLASTER, 46, 91, 16.5, 0.88); for (const k of ALL) loft.walls(47, 92)[k].put('box', PLASTER, 0, 15.6, 0.1, { size: [(k === 'front' || k === 'back' ? 47 : 92) + 1.4, 1.2, 1.4], shade: 1.05 });
      domed(w, 0, 3 * FLOOR, -70, 34, s > 0 ? GREEN : TILE);
      spired(b, s * 60, F - 46, 168, 17, GREEN); spired(b, s * 201, F - 44, 136, 15, TILE); spired(b, s * 150, -128, 112, 13, s > 0 ? TILE : GREEN);
    }
    // The range across the back of the courts, and one between them.
    const rear = b.from(0, 0, -106), r = wing(rear, 308, 44, 3, (k) => k === 'front' || k === 'back');
    for (let i = 0; i < 12; i++) for (const f of [1, 2]) { const x = -132 + i * 24; r.back.put('triple', PLASTER, x, f * FLOOR + 1.3, 0.1); r.front.put('window', PLASTER, x, f * FLOOR + 2, 0.1, { size: [5.4, 10.6, undefined] }); }
    for (const x of [-96, 0, 96]) r.back.put('balcony', PLASTER, x, 2 * FLOOR - 1.6, 0.05, { size: [15, 11.4, 4.6] });
    domed(rear, 0, 3 * FLOOR, 0, 38, TILE, true);
    const cross = b.from(0, 0, -19), c = wing(cross, 40, 130, 4, false);
    for (const side of [c.left, c.right]) for (const x of [-50, -25, 0, 25, 50]) for (const f of [1, 2, 3]) side.put('window', PLASTER, x, f * FLOOR + 2, 0.1, { size: [5.4, 10.6, undefined] });

    // The stableyard, in the eastern court: paired doors on three sides.
    paved(b, PLASTER, 126, 126, 0.02, 0.8, 87, -20);
    const stable = (side: Raise, x: number) => { side.put('opening', PLASTER, x, 0, 0.1, { size: [13, 11.6, undefined], seen: 0 }); for (const e of [-1, 1]) side.put('box', 'wood', x + e * 6.7, 0.2, 3.2, { size: [0.4, 9.4, 6], shade: 1.1 }); };
    for (const x of [-44, -16, 16, 44]) stable(r.front, 88 + x);
    for (const x of [-46, -22, 22, 46]) stable(c.right, x);
    for (const x of [-36, 24, 46, 68]) stable(east, x);
    for (const z of [-60, 30]) b.put('trough', 'stone', 92, 0, z, { size: [9, undefined, undefined] }).put('hitchrail', 'wood', 110, 0, z);
    // The western court has trees and a basin.
    b.put('basin', PLASTER, -87, 0, -20, { size: [26, 3, 26], seen: 0 }).put('water', WATER, -87, 2, -20, { size: [22.4, undefined, 22.4] });
    for (const [x, z] of [[-122, -52], [-54, -50], [-132, -14], [-52, 12]]) b.tree(x, z, 25);

    // The gardens behind, hidden by their wall.
    const G = b.from(0, 0, -198), g = G.walls(400, 136);
    for (const k of ['back', 'left', 'right'] as const) { const wide = k === 'back' ? 400 : 136, n = Math.round(wide / 13.6); for (let i = 0; i < n; i++) { const x = ((i + 0.5) / n - 0.5) * wide; if (k === 'back' && Math.abs(x) < 8) continue; g[k].put('garden-wall', PLASTER, x, 0, 0, { size: [wide / n, 16, undefined], seen: 0 }); } }
    g.back.put('portal', PLASTER, 0, 0, -1, { size: [20, 21, 3], seen: 0 }).put('door', 'wood', 0, 0, -0.6, { size: [7, 12, 0.7], shade: 1.3 });
    G.put('strip', PAVING, 0, 0, 0, { size: [380, 0.14, 9], seen: 0 }); for (const x of [-120, 0, 120]) G.put('strip', PAVING, x, 0, 0, { size: [9, 0.16, 120], seen: 0 });
    G.put('basin', PLASTER, 0, 0, 0, { seen: 0 }).put('water', WATER, 0, 2, 0);
    for (let i = 0; i < 16; i++) { const x = -178 + (i % 8) * 51, z = (i < 8 ? -1 : 1) * 32, t = b.between(16, 27); if (Math.abs(x) < 20) continue; G.tree(x, z, t, { shade: b.between(0.85, 1.1) }); }

    // And a garden at each end, so that it fills the whole side of the square.
    for (const s of [-1, 1]) {
      const wall = (x: number, z: number, turn: number, long: number) => { const at = b.from(x, 0, z, turn), n = Math.ceil(long / 14); for (let i = 0; i < n; i++) at.put('garden-wall', PLASTER, ((i + 0.5) / n - 0.5) * long, 0, 0, { size: [long / n, 16, undefined], seen: 0 }); };
      wall(s * 243, 104, 0, 68); wall(s * 276, -14, s > 0 ? -Math.PI / 2 : Math.PI / 2, 236); wall(s * 239, -132, Math.PI, 74);
      for (const [x, z, t] of [[240, 70, 27], [252, 8, 22], [236, -52, 25], [254, -102, 21]] as const) b.tree(s * x, z, t);
    }
    for (const s of [-1, 1]) fly(mid, s < 0 ? 'altara' : 'mitsobar', s * 36 - 7, H + 15, 34, 12, { staff: 34, of: 'metal' });
  },
};

export const chelsaine: Building = {
  id: 'chelsaine-palace', name: 'The Chelsaine Palace', place: 'ebou-dar', ground: [120, 150], sign: null,
  says: [
    { what: 'A lesser palace by the Three Towers Gate. It has one dome, shaped like a pear and ringed in red, and no more than two spires, both thin.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }, { book: 'ACoS', ch: 17 }] },
    { what: 'Wide stairs climb behind tall fluted columns to carved doors.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Servants and kitchens have the ground floor. The best rooms lie further up, where the air moves.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'Screens of carved stone fill all its windows, and there are stables behind it.', basis: 'inferred', src: [{ book: 'ACoS', ch: 15 }], why: 'One window is told to have such a screen, and a visitor comes in by way of the stables.' },
    { what: 'Three storeys, six columns, and all sizes.', basis: 'guess', why: 'No number is given for any of them.' },
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, -6, { size: [116, 0.1, 138], seen: 0 });
    paved(b, PLASTER, 118, 34, 0, 0.78, 0, 57);
    const s = wing(b, 86, 56, 3), H = 3 * FLOOR;
    s.front.put('flight', PLASTER, 0, 0, 13, { size: [56, 9, 16], seen: 0 }).put('terrace', PLASTER, 0, 0, 6.6, { size: [64, 9, 13.2], seen: 0 });
    for (const x of [-27, -16.2, -5.4, 5.4, 16.2, 27]) s.front.put('column', PLASTER, x, 9, 10.4, { size: [3.6, 23, 3.6], seen: 0 });
    s.front.put('box', PLASTER, 0, 32, 6.6, { size: [63, 3.2, 13.6], seen: 0, shade: 1.03 }).bays('parapet', PLASTER, 63, 35.2, { z: 12.2, size: [undefined, 3, undefined], seen: 0 });
    s.front.put('door', 'wood', 0, 9, 0.1, { size: [7, 12, 0.8], shade: 1.35, seen: 0 });
    for (const x of [-22, -11, 11, 22]) s.front.put('screen', PLASTER, x, 11, 0.1, { size: [7.4, 11, undefined] });
    for (const x of [-37, 37]) for (const f of [0, 1, 2]) s.front.put('screen', PLASTER, x, f * FLOOR + 2.4, 0.1, { size: [7.6, 11, undefined] });
    for (const x of [-22, 0, 22]) s.front.put('screen', PLASTER, x, 2 * FLOOR + 5.4, 0.1, { size: [7, 8.6, undefined] });
    for (const k of ['left', 'right', 'back'] as const) for (const x of k === 'back' ? [-32, -16, 0, 16, 32] : [-18, 0, 18]) { for (const f of [1, 2]) s[k].put('screen', PLASTER, x, f * FLOOR + 2.4, 0.1, { size: [7, 10.6, undefined] }); s[k].put('window', PLASTER, x, 3, 0.1); }
    for (const k of ['left', 'right'] as const) s[k].put('balcony', PLASTER, 0, 2 * FLOOR - 1.6, 0.05, { size: [12, 11.4, undefined] });
    b.put('block', PLASTER, 0, H, -2, { size: [38, 7, 38], seen: 0 });
    domed(b, 0, H + 7, -2, 36, TILE, true);
    for (const x of [-1, 1]) spired(b, x * 35, -20, 104, 11.5);
    const stable = b.from(0, 0, -62), t = stable.walls(70, 20);
    stable.put('block', PLASTER, 0, 0, 0, { size: [70, 14, 20], seen: 0 }); paved(stable, PLASTER, 69, 19, 14, 0.9);
    for (const x of [-20, 0, 20]) t.front.put('opening', PLASTER, x, 0, 0.1, { size: [11, 10.6, undefined] });
    for (const k of ALL) t[k].bays('parapet', PLASTER, k === 'front' || k === 'back' ? 70 : 20, 14, { z: -1.1, size: [undefined, 2.5, undefined], seen: 0 });
  },
};
