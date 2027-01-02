// The granaries of Cairhien, over the river from the city. From the books: tall, all along the west bank, without a window in
// them. Fire gutted them, and masons put them up again very slowly. Ours: their size, the ribs, the hoists and the quay.
import { DARK, SLATE } from '../../layers/settlements/kits';
import { SOOT } from '../burnt';
import type { Raise } from '../format';

/** Feet: along the river, back from it, and up to the eaves. */
export const GRANARY = { w: 150, d: 62, h: 84 };
/** As it stands, as the fire left it, or with the masons at it. One in three is done sooner than the rest. */
export function granary(b: Raise, is: 'as-drawn' | 'burnt' | 'mending', nth = 0) {
  const { w, d, h } = GRANARY, done = is === 'as-drawn' || (is === 'mending' && nth % 3 === 0), walls = b.walls(w, d);
  b.put('box', 'stone', 0, -6, d / 2 + 15, { size: [w + 44, 7.5, 34], seen: 0, shade: 0.9 }); // the quay before it
  if (done) {
    b.put('body', DARK, 0, 0, 0, { size: [w, h, d], seen: 0, shade: 1.05 }).roof('slates', SLATE, { w, deep: d, rise: 24, up: h }).gables(DARK, { w, deep: d, rise: 24, up: h });
    for (const k of ['front', 'back', 'left', 'right'] as const) {
      const long = k === 'front' || k === 'back' ? w : d, n = long > 100 ? 7 : 4;
      for (let i = 0; i < n; i++) walls[k].put('box', 'stone', ((i + 0.5) / n - 0.5) * (long + long / n - 6), -1, 0, { size: [5, h - 3, 2.6], seen: 5, shade: 0.94 });
      walls[k].put('box', 'stone', 0, h - 3, 0, { size: [long + 4, 3.4, 3.4], seen: 3.4, shade: 1.05 }).put('box', 'stone', 0, -1, 0, { size: [long + 3, 7, 3.2], seen: 7, shade: 0.9 });
    }
    // Carts go in below and sacks go up outside: doors, no windows.
    for (const x of [-42.8, 0, 42.8]) { walls.front.put('box', 'wood', x, 0.4, 0.2, { size: [11, 13, 0.8], seen: 9, shade: 0.55 }); if (x) for (const y of [34, 60]) walls.front.put('box', 'wood', x, y, 0.2, { size: [7, 9, 0.7], seen: 7, shade: 0.5 }); walls.front.put('box', 'wood', x, h - 9, 0, { size: [1, 1.1, 11], seen: 5, shade: 0.8 }); }
    return;
  }
  // Four walls without a floor or a roof in them, broken off in steps.
  const mat = SOOT, mends = is === 'mending';
  for (const k of ['front', 'back', 'left', 'right'] as const) {
    const long = k === 'front' || k === 'back' ? w : d - 8, n = long > 100 ? 7 : 3;
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) / n - 0.5) * long, top = h * b.between(0.52, 0.97), step = top * b.between(0.72, 0.9);
      for (const [s, high] of [[-1, top], [1, step]]) {
        walls[k].put('block', mat, x + (s * long) / n / 4, -1, -2.2, { size: [long / n / 2 + 0.3, high, 4.4], seen: 0, shade: b.between(0.15, 0.24) });
        if (mends && b.rng() < 0.75) walls[k].put('block', DARK, x + (s * long) / n / 4, high - 1, -2.2, { size: [long / n / 2 + 0.3, Math.max(2, h * 0.9 - high) * b.between(0.3, 1), 4.4], seen: 0, shade: 1.1 });
      }
      if (mends && b.rng() < 0.7) for (let y = 0; y < 3; y++) walls[k].put('scaffold', 'wood', x, y * 26, 0.6, { seen: 41 });
    }
  }
  for (let i = 0; i < 9; i++) b.put('block', mat, b.between(-0.4, 0.4) * w, -0.5, b.between(-0.35, 0.35) * d, { size: [b.between(9, 26), b.between(3, 9), b.between(6, 15)], turn: b.rng() * 3, seen: 9, shade: b.between(0.08, 0.2) }); // what fell in
}
