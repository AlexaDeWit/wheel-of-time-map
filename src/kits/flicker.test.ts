import { expect, it } from 'vitest';
import { alike, meet, setApart } from './flicker';
import { allKits } from './all';
import { facesOf } from './hollow';
import { halvings } from './late';
import { raiseBuilding } from './plots';
import { formOf, shaped } from './shapes';

/** Two triangles that make a flat square `wide` feet across, looking up from height y. */
const square = (x: number, z: number, wide: number, y: number) => [x, y, z, x, y, z + wide, x + wide, y, z, x + wide, y, z, x, y, z + wide, x + wide, y, z + wide];
/** The same, looking down. */
const ceiling = (x: number, z: number, wide: number, y: number) => { const s = square(x, z, wide, y), out: number[] = []; for (let i = 0; i < s.length; i += 9) out.push(...s.slice(i, i + 3), ...s.slice(i + 6, i + 9), ...s.slice(i + 3, i + 6)); return out; };
/** Square feet that lie in one plane. */
const shared = (pos: ArrayLike<number>, same = (_: number, __: number) => false) => { let n = 0; meet(pos, same, (_, __, { area }) => { n += area; }); return n; };

it('finds what lies in one plane, and how much of it', () => {
  const low = square(0, 0, 10, 5);
  expect(shared([...low, ...square(6, 7, 10, 5)])).toBeCloseTo(12, 5);
  expect(shared([...low, ...square(6, 7, 10, 5)], () => true)).toBe(0); // of one colour
  expect(shared([...low, ...square(6, 7, 10, 5.02)])).toBe(0); // far enough apart
  expect(shared([...low, ...square(10, 0, 10, 5)])).toBe(0); // side by side
  expect(shared([...low, ...ceiling(0, 0, 10, 5)])).toBe(0); // back to back
});
it('sets faces of one model apart, the later one in front', () => {
  const shade = Array.from({ length: 18 }, (_, i) => 1 - Math.floor(i / 6) * 0.2), pos = setApart([...square(0, 0, 10, 5), ...square(2, 2, 4, 5), ...square(3, 3, 1, 5)], alike(shade));
  expect([1, 19, 37].map((i) => Number(pos[i].toFixed(3)))).toEqual([5, 5.02, 5.04]);
});
it('leaves nothing to flicker in a part that is drawn', () => {
  for (const name of ['andor:palace-walk', 'seanchan-home:hewn-archway', 'illianer:colonnade', 'aridhol:husk-core']) {
    const { size } = formOf(name), { fine: { at, shade } } = shaped(formOf(name));
    expect(shared(at.map((v, i) => v * size[i % 3]), alike(shade)), name).toBe(0);
  }
});
it('knows which of two parts of a building comes first wherever they share a plane', () => {
  for (const [kit, name] of [['andor', 'baerlon-gate'], ['andor', 'culains-hound'], ['illianer', 'bridge-of-flowers']]) {
    const k = allKits.find((of) => of.id === kit)!, parts = raiseBuilding(k, k.buildings.find((b) => b.id === name)!), { pos, of } = facesOf(parts);
    const first = parts.map((p) => halvings(p.w, p.h, p.d) + (p.late ?? 0)), level: string[] = [];
    let met = 0;
    meet(pos, (s, t) => parts[of![s]].mat === parts[of![t]].mat, (s, t) => { met++; if (Math.abs(first[of![s]] - first[of![t]]) < 0.049) level.push(`${parts[of![s]].shape} and ${parts[of![t]].shape}`); });
    expect(met, name).toBeGreaterThan(0);
    expect([...new Set(level)], name).toEqual([]);
  }
});
