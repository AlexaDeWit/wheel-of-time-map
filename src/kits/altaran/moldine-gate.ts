// The Moldine Gate, on the south side of Ebou Dar: a tunnel under a white wall sixty feet thick.
import { GROUND as YARD, PAVING } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { paved } from './houses';
import { FACE, RISE, SPRING, WAY } from './outdoors';
import { BRICK, PLASTER } from './stuffs';
import { white } from './white';

const LONG = 330, THICK = 60, H = 52;
export const gate: Building = {
  id: 'moldine-gate', name: 'The Moldine Gate', place: 'ebou-dar', ground: [340, 230], sign: null,
  says: [
    { what: 'A broad pointed arch opens in a tall wall plastered white. The way through it is ten spans, or sixty feet, of dim tunnel.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'The race course lies a hundred paces down the road outside.', basis: 'book', src: [{ book: 'ACoS', ch: 14 }] },
    { what: 'A lit guardhouse is built into the side of the passage, with slits for bowmen, and guards wait near the outer end.', basis: 'inferred', src: [{ book: 'CoT', ch: 1 }], why: 'Told of one of the city’s gates, and all of them pass through the same wall.' },
    { what: 'Streets, squares and canals, all crowded, begin right behind it.', basis: 'inferred', src: [{ book: 'ACoS', ch: 14 }], why: 'The book tells of them as Mat walks on from the gate.' },
    { what: 'How high the wall and the arch are, the battlements, the two leaves that stand open inside, and the houses.', basis: 'guess', why: 'No more is told than that the wall is tall and the arch broad.' },
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 72, { size: [330, 0.1, 80], seen: 0 }).put('strip', PAVING, 0, 0, 0, { size: [28, 0.2, 226], seen: 0 });
    paved(b, PLASTER, 300, 78, 0, 0.72, 0, -70);
    const half = (LONG - WAY) / 2;
    for (const s of [-1, 1]) b.put('block', PLASTER, s * (WAY / 2 + half / 2), 0, 0, { size: [half, H, THICK], seen: 0 });
    b.put('box', PLASTER, 0, SPRING + RISE, 0, { size: [WAY, H - SPRING - RISE, THICK], seen: 0 });
    paved(b, PLASTER, LONG - 1, THICK - 1, H, 0.82);
    for (let i = 0; i < 5; i++) b.put('great-vault-arch', PLASTER, 0, 0, (i - 2) * 12, { seen: 0 });
    const s = b.walls(LONG, THICK);
    for (const k of ['front', 'back'] as const) {
      s[k].put('great-pointed-arch', PLASTER, 0, 0, 0, { size: [FACE[0], FACE[1], undefined], seen: 0 });
      s[k].bays('battlement', PLASTER, LONG, H, { z: -1.2, seen: 0 });
      for (const e of [-1, 1]) { s[k].put('box', PLASTER, e * (LONG / 4 + 8.5), 0, 0.4, { size: [LONG / 2 - 17, 3, 0.9], seen: 2, shade: 0.97 }); s[k].bays('course', PLASTER, LONG, H - 2.4, e < 0 ? { seen: 1.4, size: [undefined, 1.2, 1] } : { seen: 1.4, z: 0, size: [undefined, 0.7, 0.5] }); }
    }
    for (const [x, y] of [[-136, -1]]) s.front.put('peel', BRICK, x, y, 0.03, { size: [18, 15, undefined], shade: 0.92 });
    for (const e of [-1, 1]) s.back.put('great-leaf', 'wood', e * 20.5, 0, 2.3, { turn: e > 0 ? 0 : Math.PI, seen: 0, shade: 1.05 });
    // The guardhouse: a door and slits in the side of the passage, near its outer end.
    const g = b.from(-WAY / 2 + 0.3, 0, 16, -Math.PI / 2);
    g.put('door', 'wood', 0, 0, 0.1, { size: [4.6, 8, undefined], shade: 1.1 });
    for (const x of [-7, 7, 11]) g.put('gap', PLASTER, x, 4.2, 0.1, { size: [2.6, 4.6, undefined], shade: 0.9 }).put('lamplight', 'glow', x, 5.4, 0.3, { size: [0.6, 1.1, 0.3], seen: 1.4 });
    for (const x of [-3.9, 3.9]) g.put('lantern', 'metal', x, 7, 0.2, { shade: 0.5 }).put('lamplight', 'glow', x, 7.15, 1.2, { seen: 1.2 });
    g.put('bench', 'wood', -11.5, 0, 1.3, { size: [5, undefined, undefined] });
    for (const x of [-9, 9]) s.front.put('lantern', 'metal', x * 2.05, 11, 0.2, { size: [0.9, 2.4, 1.9], shade: 0.5 }).put('lamplight', 'glow', x * 2.05, 11.2, 1.45, { seen: 1.6 });
    // The first houses inside, and a wagon on its way out.
    for (const [x, w, f, e] of [[-1, 44, 3, 0], [1, 40, 4, 0], [-1, 36, 2, 1], [1, 46, 3, 1]] as const) white(b.from(x * (48 + 56 * e), 0, -84, Math.PI), { w: w + 4, d: 32, floors: f, front: e ? 'window' : 'opening', door: x * 8, balconies: e ? [] : [[1, -x * 8]], courses: false });
    const w = b.from(-4, 0.2, 76, -Math.PI / 2 + 0.06); w.put('wagon', 'wood', 0, 0, 0, { seen: 6 }).put('wagon-canvas', 'sail', 0, 7, 0, { seen: 6, shade: 0.9 });
    for (const z of [-1.9, 1.9]) w.put('beast-horse', 'wood', 15, 0, z, { shade: b.between(0.7, 1.2) });
  },
};
