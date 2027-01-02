// One animal in one pose as a part of another kit, for recipes that only want "a horse" in a dye of their own.
import type { Form } from '../format';
import type { Model } from '../model';
import { formOf } from './beast';
import { beastOf } from './list';

/** `along` says which way it faces: most kits' animals look along +x, and the models along +z. `size` is what the recipes
 *  count with. They may ask for other sizes, and the animal then grows or shrinks with them. */
export function still(id: string, size: Form['size'], { pose = '', along = 'x', k = 1, stretch = 1.35 }: { pose?: string; along?: 'x' | 'z'; k?: number; stretch?: Form['stretch'] } = {}): Form {
  const beast = beastOf(id), [, gait, t] = beast.poses.find(([name]) => name === pose)!, form = formOf(beast, gait, t);
  const lay = (from: Form['fine']) => (m: Model): void => {
    const at = m.pos.length; from(m);
    for (let i = at; i < m.pos.length; i += 3) { const [x, y, z] = [m.pos[i] * k, m.pos[i + 1] * k, m.pos[i + 2] * k]; m.pos[i] = along === 'x' ? z : x; m.pos[i + 1] = y; m.pos[i + 2] = along === 'x' ? -x : z; }
  };
  return { size, stretch, fine: lay(form.fine), plain: lay(form.plain as Form['fine']) };
}
