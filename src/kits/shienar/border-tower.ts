// One of the towers that watch the Blight, and the post that marked the border with Malkier.
import { GROUND as YARD } from '../../layers/settlements/kits';
import { Biome } from '../../contracts';
import type { Building } from '../format';
import { flag, IRON, STEEL } from './forts';

const HIGH = 104, THICK = 60.8, UP = 50; // the shaft is 54 thick above its foot

export const tower: Building = {
  id: 'blight-border-tower', name: 'A watchtower on the Border', place: 'blight-border-towers', ground: [130, 130], sign: null,
  says: [
    { what: 'A tall, solid tower of stone rises on a hilltop, with the next towers half a mile to either side.', basis: 'book', src: [{ book: 'EotW', ch: 48 }] },
    { what: 'A broad ramp with a wall along it winds once round the tower, up to heavy gates halfway to the top.', basis: 'book', src: [{ book: 'EotW', ch: 48 }] },
    { what: 'The top is crenellated and flares outward, with kettles on it for hot oil.', basis: 'book', src: [{ book: 'EotW', ch: 48 }] },
    { what: 'A large steel mirror flashes warnings by day. Above it is an iron cup for a signal fire.', basis: 'book', src: [{ book: 'EotW', ch: 48 }] },
    { what: 'A tower can be held by few: twenty men once kept Jehaan Tower against a thousand Trollocs.', basis: 'book', src: [{ book: 'TGH', ch: 6 }] },
    { what: 'How high and how thick it is, and the slits that light the rooms above the gate.', basis: 'guess', why: 'No measure is given. A ramp that horses can use, once round, needs a thick tower. In Kandor the lowest forty feet of such a tower are a trap, and it has seven levels (ToM prologue).' },
  ],
  build(b) {
    b.put('yard', YARD, 0, 0, 0, { size: [128, 0.1, 128], seen: 0 });
    b.put('drum', 'stone', 0, 0, 0, { size: [THICK, HIGH, THICK], seen: 0 }).put('tower-ramp', 'stone', 0, 0, 0, { seen: 0 });
    b.put('drum-top', 'stone', 0, HIGH - 4.6, 0, { size: [71, 12, 71], seen: 0 });
    // The gate, on the landing. The ramp ends 324 degrees round from where it starts.
    const a = (0.9 * 0.935) * Math.PI * 2, r = THICK / 2 - 3.4;
    const wall = b.from(r * Math.sin(a), UP, r * Math.cos(a), -a);
    wall.put('archway', 'stone', 0, 0, -1, { size: [14, 19, 2.4], seen: 0 }).put('box', 'stone', 0, 0, -0.8, { size: [10, 14, 0.6], seen: 0, shade: 0.3 });
    for (const s of [-1, 1]) wall.put('gate-leaf', IRON, s * 2.1, 0, 0.2, { size: [4.2, 11.6, 0.7], shade: 1.25, seen: 5 });
    for (let i = 0; i < 9; i++) { const t = (i / 9) * Math.PI * 2 + 0.3, q = 26.9; for (const y of i % 2 ? [66, 88] : [77]) b.from(q * Math.sin(t), 0, q * Math.cos(t), -t).put('arrowslit', 'stone', 0, y, 0); }
    // Up on top.
    const f = HIGH + 0.4;
    b.from(0, f, 0, 0.5).put('mirror-frame', IRON, 0, 0, 0, { seen: 7, shade: 1.2 }).put('mirror', STEEL, 0, 2.6, -2.2, { seen: 7, shade: 1.3 });
    for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI * 2, q = 27; b.put('kettle', IRON, q * Math.sin(t), f, q * Math.cos(t), { shade: 1.15 }); }
    for (const [x, z] of [[14, -8], [15.5, -5], [-14, 9]]) b.put('barrel', 'wood', x, f, z);
    b.put('box', 'wood', -12, f, -11, { size: [7, 0.8, 7], shade: 1.1, seen: 5 }); // the trap door to the stairs
    flag(b, 17, f, 10, { tall: 24 });
  },
};

export const post: Building = {
  id: 'blight-borderpost', name: 'The borderpost', place: 'blight-border-towers', ground: [12, 12], sign: null,
  says: [
    { what: 'Within sight of the towers, a plain post of stone marks where Shienar ended and Malkier began.', basis: 'book', src: [{ book: 'EotW', ch: 48 }] },
    { what: 'After the Eye of the World was found, a climbing wildrose grew round it.', basis: 'book', src: [{ book: 'EotW', ch: 53 }] },
    { what: 'How tall it is, and that it was built up in drums.', basis: 'guess', why: 'Tall enough to find in snow.' },
  ],
  build(b) {
    b.put('borderpost', 'stone', 0, 0, 0, { seen: 0 });
    const from = b.parts.length;
    for (const [i, up] of [0, 2.6, 5.4].entries()) b.from(0, up, 0, i * 2.2).put('creeper', `leaf|${Biome.Grassland}`, 0, 0, 1.1, { size: [5.4, 5.1, undefined], seen: 0 });
    b.put('scrub', `leaf|${Biome.Grassland}`, 0, -0.2, 0, { size: [6, 2.4, 6], seen: 0 });
    for (const p of b.parts.slice(from)) p.when = 'borderpost-wildrose';
  },
};
