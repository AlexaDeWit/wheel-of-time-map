// What stands in the camps round Caemlyn. Whole camps are laid out in layers/settlements/siege-camps.ts.
import { tent } from '../camp-sisters/scenes';
import type { Building, Raise } from '../format';
import { fly } from '../heraldry/banner';
import { fire, lay } from '../travelers/build';
import { ASH, BLUE, EARTH, IRON, OAK, settle, type Paint } from '../travelers/stuffs';
import type { HOUSES } from './parts';

export type House = (typeof HOUSES)[number];
/** What a claimant to the throne sleeps in, with the White Lion on one side of her door and her own sign on the other, both far larger than anybody else's. */
export function claimant(b: Raise, who: House, paint: Paint = BLUE) {
  const d = tent(b, 'command', paint, { mend: false, k: 1 });
  for (const [x, sign] of [[-34, 'andor'], [34, who]] as const) { const p = b.from(x, 0, 30); lay(p, 'mast', ASH, 0, 0, 0, { size: [1, 44, 1], seen: 0 }); fly(p, sign, 0.4, 28, 0, 14, { turn: 0.35 }); }
  for (const x of [-7, 7]) lay(b, 'lamp-stand', IRON, x, 0, d / 2 + 5, { seen: 2 });
}
/** A pole with a lord's own sign on it, or with a strip of cloth where the books leave the lord without a name. */
export function standard(b: Raise, who: House | undefined, dye: Paint, k = 1) {
  lay(b, 'mast', ASH, 0, 0, 0, { size: [0.7 * k, 27 * k, 0.7 * k], seen: 0 });
  if (who) fly(b, who, 0.3, 18 * k, 0, 7.5 * k, { turn: 0.35 }); else lay(b, 'streamer', dye, 0.3, 22, 0, { size: [9.5, 3, undefined], turn: 0.35, seen: 0 });
}

const src = (book: string, ...chs: (number | string)[]) => chs.map((ch) => ({ book, ch }));
const arymilla: Building = {
  id: 'arymillas-tent', name: 'A tent for Arymilla Marne', place: 'siege-tar-valon-road', ground: [170, 150], sign: null,
  says: [
    { what: 'The White Lion flies over this camp beside the four silver moons of House Marne, and each of the two is at least twice the size of any other banner. Whoever hangs them side by side is claiming a throne.', basis: 'book', src: src('CoT', 'prologue') },
    { what: 'Arymilla and the High Seats who back her move from camp to camp, and nobody in Caemlyn can work out where they will turn up next.', basis: 'book', src: src('KoD', 16) },
    { what: 'That a tent is kept ready for her under her banners. In the book she dines in one that seems to be somebody else’s, with mud outside the door.', basis: 'guess', why: 'No chapter tells of a tent of her own, or which camp she likes best.', src: src('KoD', 17) },
    { what: 'That the tent is blue, and has lamps before its door.', basis: 'guess', why: 'Blue is the color of her House. The book doesn’t describe the tent from outside.' },
  ],
  build(b) {
    b.put('yard', EARTH[0], 0, 0.02, 0, { size: [166, 0.1, 146], seen: 0 }); claimant(b, 'marne');
    for (const [x, z, t] of [[-62, -34, 0.9], [-66, 10, 1.7], [64, -38, -0.8], [68, 6, -1.6]] as const) tent(b.from(x, 0, z, t), x < 0 ? 'walled' : 'small');
    fire(b.from(-34, 0, 54)); fire(b.from(30, 0, 58)); lay(b, 'table', OAK, 50, 0, 46, { seen: 3 }); settle(b.parts);
  },
};
export const buildings = [arymilla];
