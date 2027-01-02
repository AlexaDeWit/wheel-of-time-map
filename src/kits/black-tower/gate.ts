// The gate of the Black Tower and the wall on either side, twice: as Pevara's party finds it, and as it stood when it was done.
// The road from Caemlyn comes from the north, which is in front.
import type { Building, Raise, Say } from '../format';
import { parapet, roundTower, steps } from '../shienar/forts';
import { GATE } from './stone-parts';
import { BLACK, blackened, book, DARK, EARTH, GRASS, INK, LANE, OAK, WORN } from './stuffs';

/** The two great towers: where they stand, how thick, and the floor behind their battlements. Their tops come to a hundred feet. */
const AT = 51, THICK = 48, FLOOR = 91, HALF = 400;
const MID = -GATE.deep / 2;

/** The double arch between its towers, with battlements over it. The outer face is at z = 0. */
function gate(b: Raise) {
  blackened(b, () => {
    b.put('double-arch', 'stone', 0, 0, MID, { seen: 0 });
    const top = b.from(0, 0, 0); parapet(top, 64, GATE.walk); parapet(b.from(0, 0, -GATE.deep, Math.PI), 64, GATE.walk);
    for (const s of [-1, 1]) roundTower(b, s * AT, MID, THICK, FLOOR, { slits: 3 });
  });
}
const PLAN: Say = { what: 'The plan was a square two miles on a side, its wall fifty feet high and thirty thick, with a hundred-foot tower at each corner and a pair at each gate. Between them come towers of seventy feet every hundred paces, with a half-round bastion between each two.', basis: 'book', src: [{ book: 'Companion', note: 'Black Tower' }] };
const GUESS: Say = { what: 'How thick the towers are, the slits, and how the stones are laid.', basis: 'guess', why: 'The books give heights and the width of the gate, and call the towers thick.' };
const MADE: Say = { what: 'The wall was made with the One Power. In the first winter it was less than three months old.', basis: 'book', src: book('WH', 'prologue') };

export const unfinished: Building = {
  id: 'black-tower-gate', name: 'The gate of the Black Tower, unfinished', place: 'black-tower', ground: [820, 300], sign: null,
  says: [
    { what: 'This is how it stood when Pevara and five more Red sisters came.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'Two black arches, close to fifty feet high and sixty wide, make up the gate, with battlements above. Between the arches a spike of stone hangs down, with nothing under it.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'A thick black tower with battlements stands on each side, at least ninety feet high.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'It had no gates yet, and men stood guard in the opening.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'The wall ran on east and west, nowhere more than four or five paces high, with the footings of towers and bastions along it. Weeds grew on its uneven top.', basis: 'book', src: book('KoD', 'epilogue') },
    { what: 'In the first winter one could have climbed over it in places, by heaps of black stone.', basis: 'book', src: book('WH', 'prologue') },
    { what: 'A dirt track, well worn, leads down to it from Caemlyn.', basis: 'book', src: book('KoD', 'epilogue') },
    MADE, { ...PLAN, what: `${PLAN.what} The footings stand where it puts them.` }, GUESS,
  ],
  build(b) {
    gate(b); b.put('strip', LANE, 0, 0, 0, { size: [30, 0.16, 296], seen: 0 }).put('yard', LANE, 0, 0, 18, { size: [86, 0.14, 60], seen: 0 });
    for (const s of [-1, 1]) {
      const from = AT + 20, n = 11, one = (HALF - from) / n;
      for (let i = 0; i < n; i++) {
        const x = s * (from + (i + 0.5) * one); b.put(i % 2 ? 'rising-wall' : 'rising-b-wall', BLACK, x, 0, MID, { size: [one, b.between(0.84, 1.15) * 12.5, undefined], turn: b.rng() < 0.5 ? Math.PI : 0, seen: 0, shade: INK });
        for (let k = 0; k < 2; k++) b.put('weeds', WORN, x + b.between(-12, 12), b.between(9.4, 10), MID + b.between(-11, 11), { turn: b.rng() * 6, seen: 3, shade: b.between(0.8, 1.1) });
        b.put('weeds', GRASS, x + b.between(-12, 12), 0, 3 + b.between(0, 5), { turn: b.rng() * 6, seen: 3, shade: b.between(0.8, 1.1) });
      }
      b.put('basin-bastion', BLACK, s * 201, 0, 0, { seen: 0, shade: INK }).put('basin-tower', BLACK, s * 351, 0, -3, { size: [52, 9, 52], seen: 0, shade: INK });
    }
    for (const [x, z, t] of [[-120, -62, 0.4], [-142, -50, 2], [134, 24, 1], [262, -64, 2.6], [-290, 30, 0.8], [285, -52, 0.2]] as const) b.put('block-heap', BLACK, x, 0, z, { turn: t, seen: 0, shade: INK });
  },
};

export const finished: Building = {
  id: 'black-tower-gate-finished', name: 'The gate of the Black Tower, finished', place: 'black-tower', ground: [820, 300], sign: null,
  says: [
    { what: 'By the Last Battle the wall was done and the gates were hung, before the tower itself was begun above ground.', basis: 'book', src: book('AMoL', 21) },
    { what: 'From outside, the walls were as tall as those of a great city.', basis: 'book', src: book('AMoL', 14) },
    { what: 'Guard posts were set out every fifty feet, with two Asha’man on each.', basis: 'book', src: book('ToM', 53) },
    { what: 'The posts on top of the wall had roofs.', basis: 'book', src: book('AMoL', 14) },
    { what: 'The guidebook says that the wall was never completed. In the last novel an Aes Sedai who rides in takes the walls for finished, and the novels come first here.', basis: 'inferred', src: [...book('AMoL', 21), { book: 'Companion', note: 'Black Tower' }], why: 'The two sources disagree. Only part of the circuit is ever seen.' },
    PLAN,
    { what: 'Its faces were to be polished till they shone in the sun, and its top was to be wide enough to use as a road.', basis: 'book', src: [{ book: 'Companion', note: 'Black Tower' }] },
    { what: 'A grating closes the heads of the arches over the gates.', basis: 'guess', why: 'The gates have to shut under the hanging spike, which leaves the arches open above them.' },
    GUESS,
  ],
  build(b) {
    gate(b); b.put('strip', LANE, 0, 0, 0, { size: [30, 0.16, 296], seen: 0 }).put('yard', LANE, 0, 0, 20, { size: [80, 0.14, 50], seen: 0 });
    b.put('arch-grate', DARK, 0, GATE.tip, MID + 8, { seen: 5, shade: 0.8 });
    for (const s of [-1, 1]) b.from(s * 25.8, 0, MID - 0.5, (s * Math.PI) / 2).put('black-leaf', OAK, 0, 0, 0, { seen: 5, shade: 0.55 });
    const from = AT + 20, long = HALF - from;
    for (const s of [-1, 1]) {
      const c = s * (from + long / 2);
      blackened(b, () => {
        b.put('block', 'stone', c, 0, MID, { size: [long, GATE.walk, GATE.deep], seen: 0 }); parapet(b.from(c, 0, 0), long, GATE.walk); parapet(b.from(c, 0, -GATE.deep, Math.PI), long, GATE.walk);
        b.from(c, 0, 0.05).bays('polish', 'stone', long, 0, { size: [undefined, GATE.walk], seen: 12, shade: 1.1 }); b.from(c, 0, -GATE.deep - 0.05, Math.PI).bays('polish', 'stone', long, 0, { size: [undefined, GATE.walk], seen: 12, shade: 1.1 });
        // A bastion no higher than the wall, and a tower of seventy feet.
        roundTower(b, s * 201, 0, 40, GATE.walk - 0.2); roundTower(b, s * 351, MID, 44, 62, { slits: 2 });
        steps(b.from(s * 120, 0, -GATE.deep - 0.1, Math.PI), -20, 0, GATE.walk);
      });
      for (let x = 84; x < 400; x += 50) if (Math.abs(x - 351) > 30) b.put('guard-post', OAK, s * x, GATE.walk, MID, { seen: 5, shade: 0.8 });
    }
    for (let i = 0; i < 12; i++) b.put('weeds', i % 2 ? GRASS : EARTH, b.between(80, 390) * (i % 3 ? 1 : -1), 0, b.between(6, 40), { turn: i, seen: 3 });
  },
};
