// A gate in the town wall of Fal Dara, with the wall on both sides of it.
import { PAVING } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { lamp, streetLamp } from '../borderland/build';
import { curtain, flag, gateway, hawkBanner, parapet, squareTower, steps } from './forts';

const WALK = 50, THICK = 18, DEEP = 44;

export const gate: Building = {
  id: 'fal-dara-gate', name: 'A gate of Fal Dara', place: 'fal-dara', ground: [380, 170], sign: null,
  says: [
    { what: 'The wall is plain gray stone, as high as the wall of Caemlyn, built to hold and not to please.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'It is fifty feet high.', basis: 'book', src: [{ book: 'Companion' }] },
    { what: 'Many tall towers stand along it, topped with wooden hoardings, and pennants of the Black Hawk fly over those.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'The gates are tall and covered with dark iron. By day they stand open under guard.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'The book names an East Gate, a King’s Gate on the road to Fal Moran, a Malkier Gate towards the Blight, and a South Gate.', basis: 'book', src: [{ book: 'EotW', ch: 46 }, { book: 'EotW', ch: 48 }] },
    { what: 'For a mile outside nothing grows taller than cropped grass.', basis: 'book', src: [{ book: 'EotW', ch: 46 }] },
    { what: 'Square towers, two of them close beside the gate; how thick the wall is, and how far apart its towers stand.', basis: 'guess', why: 'The book gives neither. A gate is the weakest place in a wall, so this one can be shot at from both sides.' },
    { what: 'The hoardings stay up all year, under shingled roofs, and a portcullis hangs inside the arch.', basis: 'guess', why: 'The roofs keep snow off the guards. Only the keep is said to have a portcullis.' },
  ],
  build(b) {
    const w = b.from(0, 0, 20); // the wall's outer face
    const g = gateway(w, 0, DEEP - 12, 62);
    parapet(w, g.w, 62);
    for (const s of [-1, 1]) {
      const near = s * (g.w / 2 + 17);
      squareTower(w.from(0, 0, 8), near, 34, DEEP, 84, { slits: 3, rise: 33 });
      const inner = Math.abs(near) + 17, far = 148;
      curtain(w, (s * (inner + far)) / 2, far - inner, WALK, { thick: THICK });
      squareTower(w.from(0, 0, 9), s * (far + 15), 30, 34, 72, { rise: 28 });
      for (const x of [inner + 18, far - 18]) w.put('arrowslit', 'stone', s * x, 22, 0.3);
      hawkBanner(w.from(0, 0, 8), near, 24, 0.5, 1.3);
      lamp(w, s * (g.clear + 3), 9, 0.3); lamp(w.from(0, 0, -DEEP + 12, Math.PI), s * (g.clear + 3), 9, 0.3);
    }
    // Inside: steps to the walk, and what the guard needs.
    steps(w.from(0, 0, -THICK, Math.PI), -128, 0, WALK); steps(w.from(0, 0, -THICK, Math.PI), 62, 0, WALK);
    b.put('strip', PAVING, 0, 0, 0, { size: [26, 0.12, 168], seen: 0 }).put('strip', PAVING, 0, 0.02, -46, { size: [300, 0.12, 24], seen: 0 });
    for (const s of [-1, 1]) { streetLamp(b, s * 19, -66); b.put('hitchrail', 'wood', s * 40, 0, -58).put('brazier', 'stone', s * 20, 0, 40, { shade: 0.5 }); }
    b.put('trough', 'stone', -40, 0, -63).put('barrel', 'wood', 30, 0, -36).put('barrel', 'wood', 32.5, 0, -36.6);
    flag(w, 0, 62, -12, { tall: 30, turn: 0.35 });
  },
};
