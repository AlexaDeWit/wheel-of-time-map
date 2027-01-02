// Parts that lean against a wall have no back, because nobody sees it. When the wall goes, as in a ruin or a fire, they need one.
import type { Form, Placed } from './format';
import { formOf, modelled } from './shapes';

/** What once stood against a wall, and so was never given a back. */
const LEANT = /(^|-)(footing|arch|wall|opening|window|door|portal|screen|bay)(-|$)/, CLIMBED = /^(flight|steps)(-|$)/;
const bare = new WeakMap<Form, { open: boolean; back: number }>();
/** Does this part show nothing to somebody behind it, and how far back does it go, as a share of its depth? */
function isBare(form: Form): { open: boolean; back: number } {
  let it = bare.get(form);
  if (it === undefined) {
    const { pos } = modelled(form.plain === 'bare' ? form.fine : form.plain); let to = 0, from = 0, back = Infinity;
    for (let i = 0; i < pos.length; i += 9) { const a = (pos[i + 3] - pos[i]) * (pos[i + 7] - pos[i + 1]) - (pos[i + 6] - pos[i]) * (pos[i + 4] - pos[i + 1]); if (a > 0) to += a; else from -= a; back = Math.min(back, pos[i + 2], pos[i + 5], pos[i + 8]); }
    bare.set(form, (it = { open: from < to * 0.6, back: back / form.size[2] }));
  }
  return it;
}
/** The wall behind it is gone, and one may walk round it now. A piece of wall gets its own shape again, turned round, and a stair gets a plain back. */
export function backOf(p: Placed): Placed[] {
  const name = p.shape.split(':')[1];
  if (!name || !(LEANT.test(name) || CLIMBED.test(name))) return [];
  const { open, back } = isBare(formOf(p.shape));
  if (!open) return [];
  if (!CLIMBED.test(name)) return [{ ...p, turn: p.turn + Math.PI }];
  const z = back * p.d;
  return [{ ...p, shape: 'block', as: undefined, x: p.x - z * Math.sin(p.turn), z: p.z + z * Math.cos(p.turn), d: 0.6, seen: 0, shade: p.shade * 0.9 }];
}
