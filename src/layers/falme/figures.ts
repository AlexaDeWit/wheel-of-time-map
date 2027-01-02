// The two who fight in the sky over Falme, as the people below saw them (TGH 47 and 49): one with a sword, and one with a charred
// staff, whose face is a flame. They are cut and sewn like everybody in the streets (src/people), have no features, and are only
// very large. How they are dressed is ours, and so is the light of the sword. Pure, like the rest of src/people.
import { Body } from '../../people/body';
import type { Bones, Model } from '../../people/crowd';
import { inkIndex, type Dye, type Slot } from '../../people/dyes';
import { B, BONES, bonesOf, measures, pose } from '../../people/human';
import { bake, MOMENTS, type Joints, type Move } from '../../people/rig';
import { Tailor } from '../../people/tailor';
import { BLOWS, stanceOf, type Who } from './duel';

/** One row of the table for each blow, and both after one another. The last moment of a row is the first of the next: see `rowOf`. */
export function bones(): Bones {
  const skeleton = bonesOf('man'), moves = (['sword', 'staff'] as const).flatMap((who) => Array.from({ length: BLOWS }, (_, i): Move => (j: Joints, t) => pose(j, 'man', stanceOf(who, i, (t * MOMENTS) / (MOMENTS - 1)))));
  return { count: BONES, table: bake(skeleton, moves) };
}
export const DYED: Record<Who, Partial<Record<Slot, Dye>>> = {
  sword: { skin: 'cream', hair: 'hairred', a: 'crimson', b: 'white', c: 'palegray', d: 'gold' },
  staff: { skin: 'yellow', hair: 'black', a: 'black', b: 'charcoal', c: 'black', d: 'crimson' },
};
export function model(who: Who): Model {
  const one = (level: 0 | 1 | 2) => {
    const t = new Tailor({ frame: 'man', girth: 1.04 }, level), { s, T } = t, held = () => [[B.tool, 1]] as const, head = () => [[B.head, 1]] as const, n = [9, 6, 4][level];
    t.flesh({ fists: true }).breeches('c', { to: 0.75 }).boots(who === 'sword' ? 'leather' : 'black', { to: 0.3 });
    if (who === 'sword') {
      t.coat({ hem: 0.4, trim: 'd', flare: 0.24, split: 16 }).cloak('b', { hem: 0.16, hood: 'none' }).hair('short');
      // The blade, long and a little curved, and so bright that nothing of it shows but its shape.
      s.tube([[0, -0.42, 0], [0, 0.34, 0]], () => 0.05, n, { weigh: held, paint: 'darkleather' }).tube([[0, 0.34, 0], [0, 0.4, 0]], () => [0.2, 0.09], n, { weigh: held, paint: 'gold' })
        .tube([[0, 0.4, 0], [0, 1.5, 0.02], [0, 2.7, 0.1], [0, 3.5, 0.22]], (u) => [0.035, 0.085 * (1 - u ** 4)], n, { weigh: held, paint: ['white', 3.2] });
    } else {
      t.coat({ hem: 0.14, flare: 0.3, split: 12 }).cloak('b', { hem: 0.08, hood: 'none' });
      s.tube([[0, -3, 0], [0, 0, 0], [0, 4.6, 0]], () => 0.075, n, { weigh: held, paint: ['charcoal', 0.7] });
      // Tongues of fire where a face would be.
      const b = new Body({ frame: 'man', girth: 1 });
      for (let i = 0, all = [22, 14, 8][level]; i < all; i++) {
        const a = i * 2.4, v = 0.3 + 0.7 * ((i * 0.618) % 1), p = b.head(Math.min(0.97, v), a, 0.02), high = (0.1 + 0.11 * v + 0.05 * ((i * 0.37) % 1)) * T;
        s.turned(p, [[0.024 * T, -0.02 * T], [0.03 * T, 0.02 * T], [0.016 * T, high * 0.6], [0, high]], [6, 5, 3][level], { weigh: head, lean: (y) => [p[0] * 0.25 * Math.max(0, y / high), 0, (-0.3 * Math.max(0, y)) / 2], paint: (_, k) => (k < 0.4 ? ['yellow', 2.6] : k < 0.75 ? ['gold', 2.3] : ['red', 1.9]) });
      }
    }
    // No eyes and no brows. The one with the staff has fire for skin, but only in his face.
    const skin = inkIndex('skin'), blank = new Set([inkIndex('eyewhite'), inkIndex('iris')]);
    for (let i = 0; i < s.paint.length; i += 2) {
      const face = s.bones[i * 2] === B.head;
      if (blank.has(s.paint[i])) { s.paint[i] = skin; s.paint[i + 1] = 0.95; }
      if (who === 'staff' && s.paint[i] === skin) { if (face) s.paint[i + 1] = 2.4; else { s.paint[i] = inkIndex('black'); s.paint[i + 1] = 1; } }
    }
    return s.done();
  };
  return { id: `falme/${who}`, tall: measures.man.tall, levels: [one(0), one(1), one(2)] };
}
