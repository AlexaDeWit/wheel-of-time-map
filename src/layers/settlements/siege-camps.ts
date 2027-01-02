// The eight camps that Arymilla Marne laid round Caemlyn in the winter when Andor had no queen. Feet from the middle of each, x east and z south.
//
// One of them is seen from a rise (Crossroads of Twilight prologue): about five thousand soldiers and as many who live off them, among scattered trees
// a couple of miles from the city, in clumps, as every noble keeps those who came along close by. Chapter 15 rides through one that it doesn't name,
// past horse lines, carts and men of Baryn and Anshar. Others lie behind a ridge on the Erinin Road (Knife of Dreams 32). Which of the Houses lies in
// which, and where the rest of them stand, is ours.
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import { cart } from '../../kits/camp-perrin/scenes';
import kit from '../../kits/camp-siege';
import { claimant, standard, type House } from '../../kits/camp-siege/scenes';
import { campfire, facing, shelter, smithy, tent, wagon, type Tent } from '../../kits/camp-sisters/scenes';
import { Raise } from '../../kits/format';
import { fire, horseLine, lay, washing } from '../../kits/travelers/build';
import { BLUE, CANVAS, OAK, RED, TAN, WHITE, YELLOW, settle, type Paint } from '../../kits/travelers/stuffs';
import { stateOf } from '../../story/changes';
import type { P2 } from './basics';
import type { Found } from './lone';
import { off, type Builder, type Street } from './plan';
import { SIEGE } from './siege';

const TAU = Math.PI * 2;
const raise = (seed: number) => Raise.from(kit.id, kit.parts, common, seed);
const put = (b: Builder, r: Raise) => { settle(r.parts); b.build(r.parts, 0, 0, 0); };
const at = (a: number, r: number, [x, z]: P2 = [0, 0]): P2 => [x + r * Math.cos(a), z + r * Math.sin(a)];
/** The road that the camp lies across stays open. */
const onRoad = (b: Builder, [x, z]: P2, room: number) => (b.set.arms ?? []).some(({ pts }) => pts.some((p, i) => i > 0 && off(x, z, pts[i - 1], p) < room));
const trodden = (b: Builder, [x, z]: P2, r: number, t = 0, long = 4) => b.lane([[x - long * Math.cos(t), z - long * Math.sin(t)], [x + long * Math.cos(t), z + long * Math.sin(t)]], r * 2, Way.Trodden);
/** Ground that hundreds of feet have worn, with an edge that nobody drew. */
const worn = (b: Builder, r: Raise, mid: P2, far: number) => { trodden(b, mid, far * 0.66); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + r.between(-0.35, 0.35); trodden(b, at(a, far * r.between(0.5, 0.86), mid), far * r.between(0.2, 0.42), a + r.between(-0.6, 0.6), far * r.between(0.05, 0.4)); } };

/** How far out the soldiers' clumps reach, and those who live off them. */
export const SOLDIERS = 1560, FRINGE = 2080;
/** From the middle of one lord's ground to the next. */
const APART = 300;

/** What lies where: the first clump is the highest lord's. */
export function grounds(seed: number, road: (p: P2, room: number) => boolean = () => false): { lords: P2[]; lines: [P2, number][] } {
  const r = raise(seed), lords: P2[] = [], lines: [P2, number][] = [];
  for (let i = 0; i < 400 && !lords.length; i++) { const p = at(r.between(0, TAU), i * 1.5); if (!road(p, 185)) lords.push(p); }
  const free = (p: P2, room: number) => lords.every(([x, z]) => Math.hypot(x - p[0], z - p[1]) > room) && lines.every(([[x, z]]) => Math.hypot(x - p[0], z - p[1]) > (room + 210) / 2);
  for (let i = 0; i < 4000 && lords.length < 46; i++) { const p = at(r.between(0, TAU), 230 + (SOLDIERS - 230) * Math.sqrt(r.rng())); if (!free(p, APART) || road(p, 150)) continue; if (lords.length % 4 === 3 && lines.length * 3 < lords.length) lines.push([p, r.between(-0.5, 0.5)]); else lords.push(p); }
  for (let i = 0; i < 2000 && lines.length < 17; i++) { const p = at(r.between(0, TAU), SOLDIERS * Math.sqrt(r.between(0.2, 1.15))); if (free(p, 250) && !road(p, 135)) lines.push([p, r.between(-0.5, 0.5)]); }
  return { lords, lines };
}
const KINDS: readonly (readonly [Tent, number])[] = [['small', 0.62], ['walled', 0.82], ['round', 0.985], ['store', 1]];
/** One lord's men: a tent for the lord, a banner if it has one that the books name, and round them whatever the rest could find, close together and every way. */
function clump(b: Raise, mid: P2, much: number, lived: boolean, top?: House, other?: House, claims = false) {
  const own = top ? 0 : b.between(0, TAU), taken: [number, number, number][] = top ? [[...mid, 46], [mid[0], mid[1] + 62, 26]] : [[...mid, 27]], dyes: readonly Paint[] = [RED, BLUE, YELLOW, WHITE];
  const room = ([x, z]: P2, q: number) => { if (taken.some(([u, v, o]) => Math.hypot(u - x, v - z) < q + o)) return false; taken.push([x, z, q]); return true; };
  const head = b.apart(...mid, own);
  if (top && claims) claimant(head, top, BLUE); else if (top) { tent(head, 'command', b.pick(dyes), { mend: false, k: 0.85 }); standard(head.from(26, 0, 27), top, WHITE, 1.35); } else { tent(head, 'walled', b.rng() < 0.4 ? b.pick(dyes) : undefined, { k: 1.25 }); standard(head.from(11, 0, 14), other, b.pick(dyes)); }
  for (let i = 0, fires = top ? 5 : 3; i < 60 && fires; i++) { const p = at(b.between(0, TAU), 55 + 65 * b.rng(), mid); if (!room(p, 15)) continue; fires--; if (b.rng() < 0.4) fire(b.apart(...p), { lit: lived }); else campfire(b.apart(...p)); }
  for (let i = 0, n = 0; i < 260 && n < much; i++) {
    const a = b.between(0, TAU), p = at(a, (top ? 150 : 124) * Math.sqrt(b.rng()), mid), q = b.rng(); if (!room(p, q < 0.3 ? 8.5 : 11)) continue; n++;
    const s = b.apart(...p, facing(a + Math.PI + b.between(-0.9, 0.9)));
    if (q < 0.3) shelter(s); else { const t = b.rng(); tent(s, KINDS.find(([, k]) => t < k)![0]); }
  }
}

export function* siegeCamp(b: Builder, place: string): Generator<void, Found> {
  const { houses, seed, city } = SIEGE[place], lived = stateOf(place, b.set.now) !== 'stripped', { lords, lines } = grounds(seed, (p, room) => onRoad(b, p, room)), streets: Street[] = [];
  let r = raise(seed + 1);
  for (const [i, p] of lords.entries()) {
    clump(r, p, i ? 15 + Math.floor(r.rng() * 9) : 24, lived, i ? undefined : houses[0], i % 4 === 2 ? houses[(i / 4 | 0) % houses.length] : undefined, place === 'siege-tar-valon-road'); worn(b, r, p, i ? 142 : 168);
    if (i % 8 === 7) { put(b, r); yield; r = raise(seed + 1 + i); }
  }
  put(b, r); yield;
  // The horse lines stand well apart. On the day of the attack nearly all the horses are before the gate.
  r = raise(seed + 9);
  for (const [[x, z], turn] of lines) {
    const c = Math.cos(turn), s = Math.sin(turn); trodden(b, [x, z], 66, turn, 84); for (let i = 0; i < 4; i++) trodden(b, at(turn + i * 1.57 + r.between(0.2, 1.3), r.between(70, 110), [x, z]), r.between(26, 48), turn + r.between(-0.4, 0.4), 30);
    for (const v of [-38, 38]) horseLine(r.apart(x - v * s, z + v * c, turn), 190, 7.2, [1, -1], lived ? 0.62 : 0.05);
    for (const u of [-60, 50]) lay(r.apart(x + u * c, z + u * s, turn), 'hay', TAN, 0, 0, 0, { seen: 3 });
    if (r.rng() < 0.4) smithy(r.apart(x + 128 * c, z + 128 * s, turn));
  }
  put(b, r); yield;
  // Those who came after the army, all round its edge, with their carts, their washing and the stores that the army hauls with it.
  r = raise(seed + 10); const spots: P2[] = [], near = (p: P2, room: number) => onRoad(b, p, room) || spots.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < room) || lords.some(([x, z]) => Math.hypot(x - p[0], z - p[1]) < 155) || lines.some(([[x, z]]) => Math.hypot(x - p[0], z - p[1]) < 145);
  for (let i = 0; i < 2600 && spots.length < 210; i++) {
    const a = r.between(0, TAU), p = at(a, SOLDIERS + 20 + (FRINGE - SOLDIERS - 20) * r.rng() ** 1.3); if (near(p, 34)) continue; spots.push(p);
    const n = spots.length, s = r.apart(...p, facing(r.between(0, TAU))), q = r.rng();
    if (q < 0.34) shelter(s); else if (q < 0.74) tent(s, r.pick(['small', 'small', 'walled', 'round'])); else if (q < 0.88) wagon(s, { covered: true }); else cart(s);
    if (n % 5 === 0) fire(r.apart(p[0] + 17, p[1] + 4), { lit: true }); if (n % 9 === 0) washing(r.apart(p[0] - 17, p[1], r.between(-0.5, 0.5)), WHITE, CANVAS);
    if (n % 2 === 0) trodden(b, p, r.between(26, 62), r.between(0, TAU), r.between(4, 60));
  }
  for (let i = 0, n = 0; i < 400 && n < 7; i++) { const p = at(r.between(0, TAU), SOLDIERS * Math.sqrt(r.rng())); if (near(p, 110)) continue; n++; spots.push(p); const turn = r.between(-0.5, 0.5); for (let k = 0; k < 5; k++) { const w = r.apart(p[0] + (k - 2) * 21, p[1], turn + Math.PI / 2); if (k % 2) cart(w); else wagon(w, { covered: true }); } lay(r.apart(p[0], p[1] + 30), n % 2 ? 'casks' : 'sacks', n % 2 ? OAK : TAN, 0, 0, 0, { seen: 3 }); b.lane([[p[0] - 50, p[1]], [p[0] + 50, p[1]]], 70, Way.Trodden); }
  put(b, r); yield;
  // The trees that they have left standing, thinner toward the middle.
  r = raise(seed + 11); for (let i = 0, n = 0; i < 900 && n < 120; i++) { const p = at(r.between(0, TAU), 300 + (FRINGE - 190) * Math.sqrt(r.rng())); if (near(p, 30)) continue; n++; spots.push(p); r.apart(...p).tree(0, 0, r.between(28, 60), { kind: r.pick(['oak', 'oak', 'pine']) }); }
  // Trenches beyond the last tents, on the side away from the city.
  put(b, r); for (const u of [-0.24, -0.08, 0.08, 0.24]) { const [x, z] = at(city + Math.PI + u, FRINGE + 60), t = city + Math.PI / 2; b.lane([[x - 45 * Math.cos(t), z - 45 * Math.sin(t)], [x + 45 * Math.cos(t), z + 45 * Math.sin(t)]], 4, Way.Dirt); }
  // Paths that feet have made, from each lord's ground to the nearest nearer the middle.
  for (const [i, p] of lords.entries()) if (i) {
    const to = lords.slice(0, i).concat(lords.slice(i + 1)).filter((q) => Math.hypot(...q) < Math.hypot(...p)).reduce((m, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(m[0] - p[0], m[1] - p[1]) ? q : m), [0, 0] as P2);
    const d = Math.hypot(to[0] - p[0], to[1] - p[1]), ux = (to[0] - p[0]) / d, uz = (to[1] - p[1]) / d, pts: P2[] = [[p[0] + ux * 128, p[1] + uz * 128], [(p[0] + to[0]) / 2 - uz * 12, (p[1] + to[1]) / 2 + ux * 12], [to[0] - ux * 128, to[1] - uz * 128]];
    b.lane(pts, 9, Way.Trodden); if (d > 270) streets.push({ pts, width: 10, canal: false, way: Way.Trodden });
  }
  const out: P2[] = [at(city, 175), at(city + 0.05, 900), at(city, FRINGE + 300)]; b.lane(out, 14, Way.Dirt);
  return { stand: [lords[0][0], lords[0][1] + 66], streets, clear: [{ x: 0, z: 0, r: FRINGE + 90, grassy: true }] };
}
