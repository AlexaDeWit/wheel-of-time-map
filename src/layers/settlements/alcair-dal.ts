// Alcair Dal when the clans gather, and when nobody is there. Feet from the middle of the bowl, x east and z south. The land is in
// src/core/reshape/alcair-dal.ts.
//
// From the book: two or three hundred low tents without walls lie widely spaced in the hollow before the mountains, with taller
// pavilions among them, grayish brown like the tents, where pottery, rugs and silver are laid out. Five camps lie on the heights round it, and that of the
// Shaido covers twice the ground of any other. In the bowl thousands sit in clusters on the slopes, society by society, and the sept chiefs by clan before
// the ledge, with a knot of spears for each chief. The Shaido bring two, one of them Maidens. Before the gap the Taardad have drawn up on both
// sides of the Shaido, many times their number. The Goshien and the Shaarad were the first to come (TSR 49, 57). Afterwards the Shaido are
// gone, and with those of the others who left, the crowd is smaller by about a fourth (TSR 58). Which camp is whose, every number but those,
// and where each tent is, are ours. So is the number of Taardad, for the book has more than fifteen thousand.
import { bowlFt, GAP, GORGE, HEIGHTS, HOLLOW, LIP } from '../../core/reshape/alcair-dal';
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import aiel from '../../kits/aiel';
import { farWall, LEDGE } from '../../kits/aiel/bowl';
import { BROWN, GOLD, LINEN, POT, ROCK, SCARLET } from '../../kits/aiel/mats';
import { Raise } from '../../kits/format';
import war from '../../kits/war';
import { dropped } from '../../kits/war/scenes';
import { stateOf } from '../../story/changes';
import type { When } from '../../story/when';
import type { P2 } from './basics';
import type { Found } from './lone';
import type { Builder } from './plan';
import { hashText, seeded } from './random';
import { Guard } from './acts';

const TAU = Math.PI * 2, SUBJECT = 'alcair-dal-fair';
/** Tents in each camp. The last is that of the Shaido, and the first two were there before the others. */
const TENTS = [62, 54, 50, 58, 130];
const campsOf = (is: string) => TENTS.map((n, i) => (is === 'gone' || (is === 'gathering' && i > 1) || (is === 'broken' && i === 4) ? 0 : n));
/** Where the pavilions of the fair are. The rows are ours, loose as they are. */
const PAVILIONS: readonly (readonly [number, number, number])[] = Array.from({ length: 34 }, (_, i) => { const at = seeded(900 + i), c = i % 12, row = Math.floor(i / 12); return [HOLLOW.x + (c - 5.5) * 225 + (at() - 0.5) * 70 + row * 60, HOLLOW.z - 270 + row * 260 + (at() - 0.5) * 90, (at() - 0.5) * 0.9] as const; });

export function* alcairDal(b: Builder): Generator<void, Found> {
  const is = stateOf(SUBJECT, b.set.now), raise = (what: string, kit = aiel) => Raise.from(kit.id, kit.parts, common, hashText(`alcair dal ${what}`)), put = (r: Raise) => b.build(r.parts, 0, 0, 0);
  const wall = raise('alcair-dal-ledge');
  farWall(wall);
  put(wall);
  yield;
  const path = (pts: P2[], width: number, way: Way = Way.Trodden) => { b.lane(pts, width, way); b.lanes.at(-1)!.lonely = true; };
  path([[-4, 0], [4, 0]], 380);
  path(GORGE.map(([x, z]): P2 => [x, z]), 34);
  if (is !== 'gone') {
    path([[GAP[0], GAP[1]], [-40, 2700], [HOLLOW.x + 60, 3400], [HOLLOW.x, HOLLOW.z]], 30);
    yield* fair(b, raise, is === 'gathering');
    for (const [i, many] of campsOf(is).entries()) { if (many) camp(b, raise(`camp ${i}`), i, many); yield; }
  }
  if (is === 'broken') { const r = raise('spears', war); for (let i = 0; i < 44; i++) { const a = r.between(0, TAU), d = 190 * Math.sqrt(r.rng()); if (-d * Math.cos(a) > -LEDGE.front + 8) dropped(r.apart(d * Math.sin(a), -d * Math.cos(a)), 0, 0); } for (const [x, z] of GORGE.slice(1)) dropped(r.apart(x + r.between(-20, 20), z + r.between(-40, 40)), 0, 0); put(r); }
  const clear = [{ x: 0, z: 0, r: LIP }, ...GORGE.map(([x, z]) => ({ x, z, r: 130 })), ...(is === 'gone' ? [] : [-1500, -750, 0, 750, 1500].map((x) => ({ x: HOLLOW.x + x, z: HOLLOW.z, r: 800, grassy: true })))];
  return { stand: [0, 95], clear, posts: gathered(b.set.now) };
}

function* fair(b: Builder, raise: (what: string) => Raise, early: boolean): Generator<void> {
  const r = raise('fair');
  for (const [i, [x, z, turn]] of PAVILIONS.entries()) {
    if (early && i % 3) continue;
    const t = r.apart(x, z, turn);
    t.put('tent-trader', BROWN, 0, 0, 0, { size: [r.between(34, 50), 11, r.between(24, 32)], seen: 0, shade: r.between(0.68, 0.86) });
    // Blankets with goods on them, in the shade.
    for (const u of [-11, 0, 11]) {
      t.put('yard', r.pick([LINEN, SCARLET, GOLD, BROWN]), u, 0.12, 1, { size: [8.5, undefined, 11], seen: 3, shade: r.between(0.7, 0.95) });
      for (let k = 0; k < 4; k++) if (i % 2) t.put('jar', r.pick([POT, SCARLET, GOLD]), u + r.between(-3.4, 3.4), 0.2, 1 + r.between(-4.5, 4.5), { shade: r.between(0.8, 1.2), seen: 1 }); else t.put('box', r.pick([SCARLET, GOLD, LINEN, BROWN]), u + r.between(-2.6, 2.6), 0.2, 1 + r.between(-4, 4), { size: [3, r.between(0.5, 1.3), 2], turn: r.between(0, TAU), seen: 1.4, shade: r.between(0.75, 1.05) });
    }
  }
  yield;
  const many = early ? 80 : 250, at: P2[] = [];
  for (let tries = 0; at.length < many && tries < 9000; tries++) {
    const a = r.between(0, TAU), d = Math.sqrt(r.rng()) * 0.97, x = HOLLOW.x + d * HOLLOW.long * 0.85 * Math.cos(a), z = HOLLOW.z + d * HOLLOW.wide * 0.9 * Math.sin(a);
    if (at.some(([u, v]) => Math.hypot(x - u, z - v) < 62) || PAVILIONS.some(([u, v]) => Math.hypot(x - u, z - v) < 52)) continue;
    at.push([x, z]);
    tent(r, x, z);
  }
  b.build(r.parts, 0, 0, 0);
}
function tent(r: Raise, x: number, z: number) { const k = r.between(0.85, 1.25); r.apart(x, z, r.between(0, TAU)).put('tent-open', BROWN, 0, 0, 0, { size: [18 * k, 4.9, 15 * k], seen: 0, shade: r.between(0.62, 0.88) }); }
/** Where the tents of a camp are. */
function pitched(i: number, many: number): P2[] {
  const at = seeded(1700 + i), h = HEIGHTS[i];
  return Array.from({ length: many }, (_, k) => { const a = k * 2.39996 + i, d = 24 + (i === 4 ? 36 : 35) * Math.sqrt(k) * (0.95 + 0.1 * at()); return [h.x + d * Math.cos(a) + 9 * (at() - 0.5), h.z + d * Math.sin(a) + 9 * (at() - 0.5)]; });
}
function camp(b: Builder, r: Raise, i: number, many: number) {
  const h = HEIGHTS[i], wide = 30 + 35 * Math.sqrt(many);
  for (const [k, [x, z]] of pitched(i, many).entries()) { tent(r, x, z); if (k % 9 === 4) { const f = r.apart(x + 17, z + 9); for (let n = 0; n < 6; n++) f.put('boulder', ROCK, 1.7 * Math.cos(n * 1.05), 0, 1.7 * Math.sin(n * 1.05), { size: [1.3, 0.7, 1.1], turn: n, seen: 1.5, shade: 0.6 }); } }
  b.build(r.parts, 0, 0, 0);
  // Trodden between the tents, in no neat circle.
  for (let k = 0; k < 4; k++) { const a = k * 1.7 + i, x = h.x + 0.3 * wide * Math.cos(a), z = h.z + 0.3 * wide * Math.sin(a); b.lane([[x, z], [h.x - 0.45 * wide * Math.cos(a + 0.6), h.z - 0.45 * wide * Math.sin(a + 0.6)]], wide * (0.7 + 0.25 * (k % 3)), Way.Trodden); b.lanes.at(-1)!.lonely = true; }
}

/** Too steep to sit on, as the walls of the gorge are. */
const steep = (x: number, z: number) => { const ft = bowlFt(x, z).ft; return Math.hypot(bowlFt(x + 3, z).ft - ft, bowlFt(x, z + 3).ft - ft) > 3; };

/** Who is there, as posts for those who draw the people: what each is (see Guard), x, z, and the way it looks. */
export function gathered(now?: When): Float32Array<ArrayBuffer> | undefined {
  const is = stateOf(SUBJECT, now), out: number[] = [], rng = seeded(4711), shaido = (clan: number) => is === 'broken' && clan === 5, put = (kind: number, x: number, z: number, yaw: number) => out.push(kind, x, z, yaw);
  if (is === 'gone') return undefined;
  if (is !== 'gathering') {
    const left = is === 'broken' ? 0.9 : 1, ledge = -LEDGE.front - 12;
    // Clusters on the slopes, every one of them looking at the ledge.
    for (let i = 0; i < 42; i++) {
      const a = 1.28 + ((i % 21) / 20) * 1.58 + 0.04 * (rng() - 0.5), side = i < 21 ? 1 : -1, r = 232 + 64 * ((i * 2) % 3) + 24 * rng(), many = 16 + Math.floor(13 * rng()), maids = rng() < 0.16;
      for (let k = 0; k < many; k++) {
        const ring = r + Math.floor(k / 7) * 6.2 + 1.4 * rng(), b = a + (((k % 7) - 3) * 5.2 + 1.6 * (rng() - 0.5)) / ring, x = side * ring * Math.sin(b), z = -ring * Math.cos(b), stands = rng();
        if (rng() > left || shaido(i % 6) || steep(x, z)) continue;
        put(maids ? (stands < 0.25 ? Guard.Maiden : Guard.MaidenSits) : stands < (is === 'broken' ? 0.7 : 0.25) ? Guard.Warrior : Guard.WarriorSits, x, z, Math.atan2(-x, ledge - z) + 0.3 * (rng() - 0.5));
      }
    }
    // The sept chiefs by clan, cross-legged on the floor, and nearer the ledge those who came for the honour of each clan chief.
    for (let c = 0; c < 6; c++) {
      const mid = (c - 2.5) * 0.44 + 0.07 * (rng() - 0.5), back = 7 * rng();
      for (let k = 0; k < 24; k++) { if (rng() > left || shaido(c)) continue; const d = 84 + back + Math.floor(k / 6) * 6 + 4 * rng(), a = mid + (((k % 6) - 2.5) * 4.9 + 3 * (rng() - 0.5)) / d, x = d * Math.sin(a), z = ledge + d * Math.cos(a); put(Guard.WarriorSits, x, z, Math.atan2(-x, ledge - z)); }
      if (is !== 'broken' || (c !== 1 && c !== 5)) for (let k = 0; k < (c === 5 ? 11 : 10); k++) { const d = 46 + back * 0.6 + Math.floor(k / 4) * 5.2 + 1.2 * rng(), a = mid * 0.95 + (((k % 4) - 1.5) * 4 + 1.2 * (rng() - 0.5)) / d, x = d * Math.sin(a), z = ledge + d * Math.cos(a); put(c === 1 ? Guard.Maiden : Guard.Warrior, x, z, Math.atan2(-x, ledge - z)); }
    }
    // On the ledge: the chiefs, and the roofmistress who speaks for the one the Shaido have lost.
    for (const [k, x] of [-15, -8.5, -2, 5, 12].entries()) put(Guard.Chief, x, -LEDGE.front - 13 - 2.5 * Math.sin(k * 2), (k - 2) * 0.16);
    if (is !== 'broken') put(Guard.Mistress, 19, -LEDGE.front - 11, -0.3);
  }
  // At the fair hardly anybody trades: one here and there under a pavilion, mostly alone.
  for (const [i, [x, z]] of PAVILIONS.entries()) if (is === 'gathering' ? i % 3 === 0 : i % 2 === 0) put(i % 3 ? Guard.Trader : Guard.Woman, x + 5.6, z + 6, rng() * TAU);
  for (const [i, n] of campsOf(is).entries()) { const tents = pitched(i, n); for (let k = 0; k < Math.min(26, n / 3); k++) { const d = 40 + 190 * rng(), a = rng() * TAU, x = HEIGHTS[i].x + d * Math.cos(a), z = HEIGHTS[i].z + d * Math.sin(a), turn = rng() * TAU, maid = rng() < 0.3; if (!tents.some(([u, v]) => Math.hypot(x - u, z - v) < 16)) put(maid ? Guard.Maiden : Guard.Warrior, x, z, turn); } }
  // The Shaido before the gap, drawn back to both sides of a broad way through.
  if (is === 'as-drawn') for (const side of [-1, 1]) for (let row = 0; row < 4; row++) for (let k = 0; k < 15; k++) put(Guard.Warrior, side * (17 + k * 4.4 + 0.8 * rng()), 2150 + row * 6, 0.06 * (rng() - 0.5));
  // The Taardad on both sides, a few hundred paces off and facing them.
  if (is === 'as-drawn') for (const side of [-1, 1]) for (let row = 0; row < 10; row++) for (let k = 0; k < 30; k++) { const x = side * (600 + row * 6.5 + 2 * rng()), z = 2210 + k * 5.4 + 1.5 * rng(); put(k % 9 === 4 ? Guard.Maiden : Guard.Warrior, x, z, Math.atan2(-x, 2160 - z)); }
  return new Float32Array(out);
}
