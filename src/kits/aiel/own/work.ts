// What people work at in the open: before a roof, or on a bare ledge between two.
import type { Raise } from '../../format';
import { BLUE, BROWN, CLAY, POT, ROCK, SCARLET, WOOD, tone } from '../mats';

export type Work = 'smith' | 'goats' | 'water' | 'kiln' | 'loom';
/** Sets it out round a point, over some 14 by 11 feet. The houses behind are towards -z. */
export const AT: Record<Work, (b: Raise) => void> = {
  smith(b) { b.put('coal-hearth', CLAY, 1, 0, 0, { shade: 0.9 }).put('anvil', WOOD, -4.4, 0, 0.4).put('bench', WOOD, 1, 0, -4.4, { size: [5, undefined, undefined] }); },
  goats(b) {
    const wall = { size: [9.4, 3.6, 1.7] as const, shade: tone(ROCK) };
    b.put('stone-wall', ROCK, 0, 0, 4.9, wall); for (const k of [-1, 1]) b.from(k * 4.9, 0, 0.6, Math.PI / 2).put('stone-wall', ROCK, 0, 0, 0, wall);
    for (const [u, z, turn] of [[-2, -1.4, 0.4], [1.6, 1.6, 2.3], [0.6, -2.8, 1.2]] as const) b.put('goat', b.pick(['whitestone', 'wood', 'stone'] as const), u, 0, z, { turn, shade: b.between(0.85, 1.05) });
  },
  water(b) { for (const [u, z, n] of [[-5, -4, 5], [-3.8, -1.7, 4]] as const) for (let i = 0; i < n; i++) b.put('jar', CLAY, u + i * 2.5, 0, z, { size: [undefined, b.between(4.2, 5.2), undefined], shade: b.between(0.9, 1.1) }); },
  kiln(b) { b.put('kiln', CLAY, 1.5, 0, 0, { shade: 0.9 }); for (let i = 0; i < 3; i++) b.put('jar', POT, -7 + i * 2.4, 0, -2 + (i % 2), { size: [undefined, b.between(3.2, 4.4), undefined], shade: b.between(1.05, 1.35) }); },
  loom(b) { const c = [SCARLET, BLUE, BROWN] as const; b.put('loom', WOOD, -3.5, 0, -0.5).put('web', b.pick(c), -3.5, 1.1, -0.4, { shade: 1.1 }); b.from(5.2, 0, 1, 1.2).put('carpet-line', WOOD, 0, 0, 0, { size: [12.4, undefined, undefined] }).put('carpet', b.pick(c), -2.6, 0, 0, { size: [4.8, undefined, undefined] }).put('carpet', b.pick(c), 2.8, 0, 0, { size: [4.8, undefined, undefined] }); },
};
export const WORKS = Object.keys(AT) as Work[];
