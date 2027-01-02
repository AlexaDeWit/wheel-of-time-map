// A shop that is open to the street. Craftsmen worked in the front room, behind a hatch or a counter, for the daylight and so
// that customers could see what they paid for. This cuts such a front into a finished house, under the upper floor, and puts the
// work inside. It asks only what stands on that wall already, so it suits every people's houses. Pure, like the recipes.
import { THATCH } from '../../layers/settlements/kits';
import { common } from '../common';
import { Raise, type Form, type Forms, type Placed, type Plot } from '../format';
import * as S from '../streets/stuffs';
import type { Trade } from './work';

const [OAK, O] = S.OAK, [OLD, A] = S.OLD, [ASH, H] = S.ASH, [IRON, I] = S.IRON, CLAY: S.Dye = [S.RED[0], 0.8];
interface Shop {
  /** The narrowest front it can do with, and the best. */
  wide: readonly [number, number];
  /** What its customers stand at. A hatch keeps children and dogs from the tools. */
  over: 'counter' | 'hatch';
  /** What stands inside, with z = 0 on the line of the wall, the back of the shop at -deep and its ceiling at `high`. */
  fill(b: Raise, wide: number, deep: number, high: number): void;
}
/** Goods on a shelf along the back wall. */
const shelf = (b: Raise, w: number, deep: number, up: number) => b.put('box', ASH, 0, up, -deep + 0.75, { size: [w - 0.8, 0.14, 1.2], shade: H * 0.7, seen: 3 });
const cloths = [S.BLUE, S.RED, S.OCHRE, S.GREEN, S.PURPLE, S.TEAL, S.LINEN] as const;
export const SHOPS: Partial<Record<Trade, Shop>> = {
  smith: { wide: [8.4, 11], over: 'hatch', fill(b, w, deep) {
    const s = b.rng() < 0.5 ? -1 : 1, x = s * (w / 2 - 2.9), by = Math.max(-w / 2 + 1.9, s * x - 4.5); // the anvil keeps clear of the forge
    b.put('forge', 'stone', x, 0.1, -deep + 2.5, { shade: 0.5, seen: 5 }).put('box', 'glow', x, 3.1, -deep + 2.7, { size: [3, 0.34, 2], seen: 2.4 });
    b.put('anvil', IRON, s * by, 0.1, -1.9, { turn: 0.4 * s, shade: 0.9 }).put('box', OAK, -s * (w / 4), 4.6, -deep + 0.3, { size: [w / 2 - 1.2, 0.3, 0.3], shade: O * 0.8, seen: 3 });
    for (let i = 0; i < 4; i++) b.put('box', IRON, -s * (w / 4) + (i - 1.5) * 0.8, 3.1 - 0.35 * (i % 2), -deep + 0.45, { size: [0.14, 1.9 + 0.35 * (i % 2), 0.14], shade: I, seen: 1.4 });
  } },
  baker: { wide: [7, 9], over: 'counter', fill(b, w, deep) {
    const s = b.rng() < 0.5 ? -1 : 1;
    b.put('oven', 'whitestone', s * (w / 2 - 3.1), 0.1, -deep + 3.3, { size: [5.4, undefined, 6], shade: 0.45, seen: 5 });
    loaves(b, w - 1.6, 3.06, 0.35, 6);
    if (w > 8) { const by = b.from(-s * 2.9, 0, 0); shelf(by, w - 5.8, deep, 4.2); loaves(by, w - 6.4, 4.34, -deep + 0.75, 3); }
  } },
  cooper: { wide: [8, 11], over: 'hatch', fill(b, w, deep, high) {
    const s = b.rng() < 0.5 ? -1 : 1, up = Math.min(5.2, high - 2);
    for (const [x, z, k] of [[-w / 2 + 1.5, -deep + 1.5, 1], [-w / 2 + 3.9, -deep + 1.6, 1.08], [w / 2 - 1.6, -deep + 1.5, 0.95]] as const) b.put('barrel', OAK, s * x, 0.1, z, { size: [2.2 * k, 3 * k, 2.2 * k], shade: O * k });
    b.put('chopping', ASH, s * (w / 2 - 2.9), 0.1, -3, { shade: H }); shelf(b, w, deep, up);
    for (const x of [-0.3, 0.1, 0.33]) b.put('barrel', ASH, x * w, up + 0.14, -deep + 0.85, { size: [1.35, 1.7, 1.35], shade: H * 0.9, seen: 2 });
  } },
  wheelwright: { wide: [8.7, 11.5], over: 'hatch', fill(b, w, deep) {
    b.put('wheels', ASH, 0, 0.1, -deep + 1.3, { size: [Math.min(9.6, w - 0.6)], shade: H }).put('chopping', ASH, b.between(-1.5, 1.5), 0.1, -3, { shade: H });
  } },
  carpenter: { wide: [8, 11], over: 'hatch', fill(b, w, deep, high) {
    const long = w - 3.6, mid = -w / 2 + 0.7 + long / 2;
    b.put('box', ASH, mid, 2.7, -deep + 1.4, { size: [long, 0.3, 2.2], shade: H }); for (const x of [-1, 1]) b.put('box', OAK, mid + x * (long / 2 - 0.6), 0.1, -deep + 1.4, { size: [0.5, 2.6, 1.8], shade: O });
    for (let i = 0; i < 4; i++) b.put('box', ASH, w / 2 - 0.6 - i * 0.42, 0.1, -deep + 0.9 + 0.1 * i, { size: [0.3, Math.min(6.6, high - 0.3) - 0.5 * ((i * 7) % 3), 0.9], shade: H * (0.9 + 0.1 * (i % 2)), seen: 2.5 });
    for (let i = 0; i < 3; i++) b.put('box', i % 2 ? OAK : IRON, -w / 2 + 1.2 + i * 1, 4.6, -deep + 0.35, { size: [0.5, 1.2 + 0.3 * i, 0.12], shade: 0.8, seen: 1.4 });
  } },
  potter: { wide: [7.8, 10], over: 'counter', fill(b, w, deep) {
    b.put('pot-rack', CLAY[0], 0, 0.1, -deep + 1.3, { size: [Math.min(11, w - 0.5)], shade: CLAY[1] * 0.85 });
    for (let i = 0, n = Math.floor((w - 1.6) / 1.1); i < n; i++) { const k = b.between(0.7, 1.15); b.put('barrel', CLAY[0], (i + 0.5 - n / 2) * 1.1, 3.06, 0.3, { size: [0.72 * k, 1 * k, 0.72 * k], shade: CLAY[1] * b.between(0.8, 1.15), seen: 1 }); }
  } },
  weaver: { wide: [7.6, 10.5], over: 'counter', fill(b, w, deep, high) {
    const s = b.rng() < 0.5 ? -1 : 1, [mat, k] = b.pick(cloths), x = s * (w / 2 - 3.5);
    b.put('loom', ASH, x, 0.1, -deep + 2.9, { size: [undefined, Math.min(6.8, high - 0.2)], shade: H * 0.85 }).put('loom-web', mat, x, 2.9, -deep + 2.9, { shade: k * 0.9 });
    for (let i = 0, n = Math.min(5, Math.floor(w / 2)); i < n; i++) { const [dye, tone] = b.pick(cloths); b.put('box', dye, (i + 0.5 - n / 2) * 1.9, 3.06, 0.3, { size: [1.5, b.between(0.25, 0.75), 1.3], shade: tone, seen: 1.3 }); }
  } },
  chandler: { wide: [7.8, 9.5], over: 'counter', fill(b, w, deep) {
    b.put('candle-frame', ASH, 0, 0.1, -deep + 2, { size: [Math.min(9, w - 0.8)], shade: H }).put('candles', S.LINEN[0], 0, 3.85, -deep + 2, { size: [Math.min(9, w - 0.8) * 0.9], shade: S.LINEN[1] * 0.95 });
    for (let i = 0; i < 9; i++) b.put('box', S.LINEN[0], (i - 4) * (w - 2) / 9, 3.06, 0.3, { size: [0.3, b.between(0.5, 1), 0.3], shade: S.LINEN[1], seen: 0.9 });
  } },
  weigher: { wide: [7, 9.5], over: 'counter', fill(b, w, deep) {
    b.put('sacks', S.SAND[0], 0, 0.1, -deep + 2.2, { size: [Math.min(8.4, w - 0.8), undefined, 4], shade: S.SAND[1] * 0.85 });
    const [brass, k] = S.BRONZE; b.put('box', brass, 0, 3.06, 0.2, { size: [0.9, 0.16, 0.9], shade: k, seen: 1.4 }).put('box', brass, 0, 3.2, 0.2, { size: [0.14, 2.1, 0.14], shade: k, seen: 1.4 }).put('box', brass, 0, 5.1, 0.2, { size: [2.6, 0.14, 0.14], shade: k, seen: 1.4 });
    for (const s of [-1, 1]) b.put('box', brass, s * 1.2, 3.5, 0.2, { size: [0.05, 1.6, 0.05], shade: k, seen: 1 }).put('box', brass, s * 1.2, 3.42, 0.2, { size: [0.95, 0.1, 0.95], shade: k, seen: 1.4 });
  } },
};
function loaves(b: Raise, wide: number, up: number, z: number, most: number): void { const n = Math.min(most, Math.floor(wide / 1.1)); for (let i = 0; i < n; i++) b.put('barrel', THATCH, (i + 0.5 - n / 2) * 1.15, up, z, { size: [0.9, b.between(0.34, 0.5), 0.9], shade: b.between(0.85, 1.1), seen: 1.1 }); }

/** What the front may lose to the shop: its windows and the shutters, sills and boards that belong to them, and what leans there. */
const GIVES = /window|casement|sash|slit|lattice|mullion|shutter|grille?|screen|shopfront|shop\b|barn-door|opening|:gap|stall|counter|surround|sill|lintel|flower|creeper|rose|vine|bench|barrel|jar|sacks|crates|clogs|trough|firewood|rope-coil|wares|hitchrail|pelts|peel|patch|crack|brazier|anvil|heap|fish-rack|curtain/;
/** Those of them that hang together. */
const FRAMED = /window|casement|sash|slit|lattice|mullion|shutter|grille?|screen|:gap|surround|sill|lintel|curtain/;
/** What a wall is faced with, in bays from end to end. */
const FACING = /brick|ashlar|fieldstone|boards|planks|battens|log-wall|rubble|rough|lap|lath|cobble|bare-stone|stone-floor|footing|plinth|skirt/;
/** The posts beside an opening, the beam over it, and how far they stand out of the wall. */
const JAMB = 0.9, BEAM = 1, PROUD = 0.42;
/** As many parts as a house may have: see docs/KITS.md. */
const MOST = 110;

/** The same house with the shop of this trade open to the street, and where that is along the front. Nothing if it has no room for one. */
export function opened(parts: readonly Placed[], { w, deep, h, storeys, body }: Plot, trade: Trade, yards: Forms, form: (shape: string) => Form | undefined, seed: number): { parts: Placed[]; x: number; wide: number; high: number } | undefined {
  const shop = SHOPS[trade], walls = parts.find((p) => p.as === 'walls' && !p.up), tall = h / storeys;
  if (!shop || !walls || walls.w < w * 0.98 || walls.d < deep * 0.98 || Math.abs(Math.sin(walls.turn)) > 0.01 || walls.h < 9 || tall < 9 || deep < 17) return;
  const face = walls.z + walls.d / 2, room = Math.min(8, deep * 0.42);
  const head = Math.min(8.2, tall - BEAM - 0.6);
  // What is on the wall, or close before it, up to the beam.
  const turned = (p: Placed) => { const c = Math.abs(Math.cos(p.turn)), s = Math.abs(Math.sin(p.turn)); return { w: p.w * c + p.d * s, d: p.w * s + p.d * c }; };
  const here = parts.filter((p) => { const { d } = turned(p); return !p.as && p.z + d / 2 > face - 0.5 && p.z - d / 2 < face + (p.h > 4.5 ? 9 : 4.5) && p.up < head + 2 && p.up + p.h > 0; });
  const rows = new Map<string, Placed[]>();
  for (const p of here) if (FACING.test(p.shape) && Math.cos(p.turn) > 0.999 && p.d < 1.2) { const key = `${p.shape} ${p.up.toFixed(1)} ${p.z.toFixed(2)}`, r = rows.get(key); if (r) r.push(p); else rows.set(key, [p]); }
  for (const [key, r] of rows) if (r.reduce((s, p) => s + p.w, 0) < w * 0.85 || !form(r[0].shape)) rows.delete(key);
  const facing = new Set([...rows.values()].flat()), stands: { from: number; to: number; p: Placed }[] = [], keeps: [number, number][] = [], shades: Placed[] = [];
  /** Bands, balconies and beams over doors, higher than a head: a shop under one ends below it. */
  const lids: { from: number; to: number; up: number }[] = [];
  for (const p of here) if (!facing.has(p)) {
    const half = turned(p).w / 2;
    if (p.up >= 7.4) lids.push({ from: p.x - half, to: p.x + half, up: p.up - (/balcon/.test(p.shape) ? 1.2 : 0) }); // on brackets
    else if (/awning/.test(p.shape)) shades.push(p);
    else if (GIVES.test(p.shape) && (p.up + p.h < tall + 1.5 || /creeper|rose|vine/.test(p.shape))) stands.push({ from: p.x - half, to: p.x + half, p });
    else if (p.up + p.h > 1.4) keeps.push([p.x - half, p.x + half]); // what is lower is a walk before the house
  }
  /** Bays of a facing to fill a length, if they needn't be stretched or squeezed too far. Narrow bricks beside an opening trouble nobody, and broad ones do. */
  const bays = (shape: string, long: number, way: 0 | 1): number | undefined => { const { size, stretch: t = 1.35 } = form(shape)!, far = Math.max(1.5, typeof t === 'number' ? t : t[way]), n = Math.max(1, Math.round(long / size[way])), k = long / n / size[way]; return k > (/lap|boards|planks|battens|log/.test(shape) ? 0.14 : 0.42) && k < far ? n : undefined; };
  const lower = (shape: string) => { const one = shape.replace('-high', ''); return form(one) ? one : shape; };
  /** Where the facing beside the opening may end, under the post there. */
  const ends = (shape: string, long: number): number | undefined => { for (let back = 0; back <= JAMB - 0.1; back += 0.2) { const l = long - back; if (l < 0.25) return 0; if (bays(shape, l, 0)) return l; } return undefined; };
  const edge = w / 2 - 0.5, [least, best] = shop.wide;
  /** How high it may be here, and its beam, which takes up what is left below a whole bay of the facing over it. */
  const known = new Map<string, { top: number; beam: number } | null>();
  const aloft = (p: Placed, up: number) => p.up > up - 0.35;
  const highest = (from: number, to: number): { top: number; beam: number } | null => {
    const lid = lids.reduce((low, l) => (l.from < to && l.to > from ? Math.min(low, l.up) : low), tall + 0.5), key = `${lid.toFixed(2)} ${(to - from).toFixed(2)}`, had = known.get(key);
    if (had !== undefined) return had;
    let high: { top: number; beam: number } | null = null;
    for (let top = head; top > 6.7 && !high; top -= 0.1) for (let beam = 0.7; beam < 2.55 && !high && top + beam < lid + 0.05; beam += 0.1)
      if ([...rows.values()].every(([p]) => { const left = p.up + p.h - top - beam, over = lower(p.shape); return left < 0.35 || aloft(p, top + beam) || bays(over, left, 1); })) high = { top, beam };
    known.set(key, high);
    return high;
  };
  const spots: { a: number; b: number; cost: number }[] = [];
  for (let wide = Math.min(best + 2, w - 2); wide >= least; wide -= 0.5) for (let a = -edge + JAMB; a + wide + JAMB <= edge + 0.01; a += 0.25) {
    const b = a + wide, from = a - JAMB, to = b + JAMB;
    if (keeps.some(([p, q]) => p < to + 0.1 && q > from - 0.1)) continue;
    if ([...rows.values()].some(([p]) => ends(p.shape, a + w / 2) === undefined || ends(p.shape, w / 2 - b) === undefined)) continue;
    // Best where a shop or a barn door was. Each window lost costs something, and half a window as much as a whole one.
    const cost = Math.abs(wide - best) + 0.02 * Math.abs(a + b) + stands.reduce((n, s) => n + (s.from < to && s.to > from ? (/shop|barn-door|opening/.test(s.p.shape) ? -3 : /window|casement|sash|lattice/.test(s.p.shape) ? 0.6 : 0.1) : 0), 0);
    spots.push({ a, b, cost });
  }
  let found: { a: number; b: number; top: number; beam: number } | undefined;
  for (const { a, b } of spots.sort((p, q) => p.cost - q.cost)) { const high = highest(a - JAMB, b + JAMB); if (high) { found = { a, b, ...high }; break; } }
  if (!found) return;
  const { a, b, top, beam } = found, x = (a + b) / 2, wide = b - a, from = a - JAMB, to = b + JAMB, gone = new Set<Placed>([walls, ...facing]);
  // A window goes with its frame and its shutters, and with what lay on its sill.
  let hit = stands.filter((s) => s.from < to && s.to > from);
  for (let n = 0; n !== hit.length;) { n = hit.length; hit = stands.filter((s) => hit.some((h) => h === s || (FRAMED.test(h.p.shape) && FRAMED.test(s.p.shape) && h.from < s.to - 0.05 && h.to > s.from + 0.05 && Math.abs(h.p.z - s.p.z) < 1.2))); }
  for (const s of hit) gone.add(s.p);
  for (const p of shades) if (Math.abs(p.x - x) > p.w / 2 - wide / 2 + 0.5 && Math.abs(p.x - x) < (p.w + to - from) / 2) gone.add(p);
  // The facing again, round the opening.
  const out = parts.filter((p) => !gone.has(p));
  for (const r of rows.values()) {
    const [p] = r, end = p.up + p.h, up = top + beam, over = lower(p.shape);
    if (aloft(p, up)) { out.push(...r); continue; }
    const left = ends(p.shape, a + w / 2)!, right = ends(p.shape, w / 2 - b)!;
    for (const [side, l] of [[-1, left], [1, right]] as const) { if (!l) continue; const n = bays(p.shape, l, 0)!; for (let i = 0; i < n; i++) out.push({ ...p, x: side * (w / 2 - ((i + 0.5) * l) / n), w: l / n }); }
    if (end - up < 0.35) continue;
    const n = bays(over, end - up, 1)!, long = w - left - right, m = bays(over, long, 0) ?? 1, one = long / m, mid = (left - right) / 2; // between the two sides, and no further
    for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) out.push({ ...p, shape: over as Placed['shape'], x: mid + (k + 0.5 - m / 2) * one, w: one, up: up + ((end - up) * i) / n, h: (end - up) / n, d: form(over)!.size[2] });
  }
  // The house itself: what is behind the shop, both sides of it, and the floor above, which has nothing under it.
  out.push({ ...walls, d: walls.d - room, z: walls.z - room / 2 }, { ...walls, x: (a - w / 2) / 2, w: a + w / 2, d: room, z: face - room / 2 }, { ...walls, x: (b + w / 2) / 2, w: w / 2 - b, d: room, z: face - room / 2 });
  out.push({ ...walls, shape: 'common:box' as Placed['shape'], x, w: wide, up: top, h: walls.h - top, d: room, z: face - room / 2 });
  const r = Raise.from('yards', yards, common, seed), at = r.from(x, 0, face), pale = body.startsWith('wood') ? OLD : 'whitestone', lining = { seen: 5 } as const;
  at.put('box', pale, 0, 0, -room, { size: [wide, top, 0.12], shade: 0.3, ...lining }).put('box', 'stone', 0, -2, -room / 2, { size: [wide, 2.1, room], shade: 0.4, ...lining }).put('box', OLD, 0, top - 0.25, -room / 2, { size: [wide, 0.24, room - 0.1], shade: A * 0.3, ...lining });
  for (const s of [-1, 1]) at.put('box', pale, s * (wide / 2 - 0.06), 0, -room / 2, { size: [0.12, top, room - 0.1], shade: 0.33, ...lining }).put('box', OAK, s * (wide / 2 + JAMB / 2 - 0.05), -2, PROUD / 2 - 0.2, { size: [JAMB, top + 2, PROUD + 0.4], shade: O, seen: 4 });
  at.put('box', OAK, 0, top, PROUD / 2 - 0.2, { size: [wide + 2 * JAMB, beam, PROUD + 0.5], shade: O * 0.95, seen: 5 });
  if (shop.over === 'counter') at.put('box', ASH, 0, 2.9, 0.3, { size: [wide, 0.16, 2], shade: H, seen: 4 }).put('box', OAK, 0, -2, -0.1, { size: [wide, 4.9, 0.3], shade: O * 1.1, seen: 4 });
  else at.put('box', OAK, 0, -2, 0, { size: [wide, 4.3, 0.24], shade: O * 1.15, seen: 4 }).put('box', OAK, 0, 2.3, 0, { size: [wide, 0.2, 0.4], shade: O, seen: 3 });
  shop.fill(at, wide, room, top - 0.25);
  return out.length + r.parts.length > MOST ? undefined : { parts: [...out, ...r.parts], x, wide: to - from, high: top + beam };
}
