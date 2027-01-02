// A market hall: one big room up on posts, with the trade going on underneath out of the rain. It is a house of the
// people's own, lifted off the ground, so it looks like the town it stands in. Towns all over Europe built them so.
import type { Mat } from '../../layers/settlements/kits';
import { EAVES } from '../../layers/settlements/basics';
import { common } from '../common';
import { Raise, type Forms, type Placed, type Plot } from '../format';
import * as S from '../streets/stuffs';

/** Feet from the ground to the floor of the room. */
export const LIFT = 11;
/** What only makes sense on the ground. */
const GROUND = /door|steps|stall|awning|sign|bench|firewood|creeper|barrel|footing|skirt|plinth|talus|hitch|porch|kettle|rack|lantern|lamplight/;
/** Lifts a finished house with its front towards +z onto posts, and gives it a bell. */
export function onPosts(yards: Forms, parts: readonly Placed[], plot: Plot, seed: number): Placed[] {
  const b = Raise.from('yards', yards, common, seed), { w, deep, h, rise } = plot, stone = /stone|wall/.test(plot.body), mat: Mat = stone ? plot.body : S.OAK[0], tone = stone ? 0.94 : S.OAK[1], thick = stone ? 2 : 1.1;
  const up = parts.filter((p) => p.as || !GROUND.test(p.shape)).map((p) => ({ ...p, up: p.up + LIFT, ...(p.as === 'walls' && { shape: 'common:box' as const }) }));
  const n = Math.max(3, Math.round(w / 11)), at = (i: number) => (i / (n - 1) - 0.5) * (w - thick), rows = [-deep / 2 + thick / 2, 0, deep / 2 - thick / 2];
  for (let i = 0; i < n; i++) for (const z of rows) {
    b.put('block', mat, at(i), 0, z, { size: [thick, LIFT, thick], shade: tone, seen: 4 });
    if (!stone && i < n - 1) for (const s of [0, 1]) b.from(at(i) + (s ? (w - thick) / (n - 1) : 0), LIFT - 3.4, z, s ? Math.PI : 0).put('hall-brace', mat, 1.7, 0, 0, { shade: tone * 0.95 });
  }
  for (const z of rows) b.put('box', stone ? plot.body : S.OLD[0], 0, LIFT - 1, z, { size: [w + 0.2, 1, thick + 0.3], shade: tone * 0.9, seen: 3 });
  // What is for sale on a wet day.
  for (let i = 0; i < n - 1; i++) if (b.rng() < 0.75) { const x = (at(i) + at(i + 1)) / 2, z = (b.rng() < 0.5 ? -1 : 1) * deep * 0.25; if (b.rng() < 0.5) b.put('sacks', S.SAND[0], x, 0, z, { shade: S.SAND[1] * b.between(0.8, 1) }); else b.put('casks', S.OAK[0], x, 0, z, { shade: S.OAK[1] }); }
  // The bell that opens the market, over the middle of the roof.
  const flat = !parts.some((p) => p.as === 'roof'), top = LIFT + h + (flat ? 0 : rise - 1.6);
  for (const x of [-1.9, 1.9]) for (const z of [-1.9, 1.9]) b.put('box', S.OAK[0], x, top, z, { size: [0.5, 6.4, 0.5], shade: S.OAK[1], seen: 5 });
  b.put('box', plot.body, 0, top, 0, { size: [4.6, 2.2, 4.6], seen: 5 }).put('hip', flat ? 'roof' : plot.roof, 0, top + 6.4, 0, { size: [5.6 * EAVES, 3.4, 5.6], seen: 5 }).put('box', S.OAK[0], 0, top + 6.1, 0, { size: [5.4, 0.35, 5.4], shade: S.OAK[1] * 0.8, seen: 5 }).put('bell', S.BRONZE[0], 0, top + 3.1, 0, { shade: S.BRONZE[1] });
  return [...up, ...b.parts];
}
