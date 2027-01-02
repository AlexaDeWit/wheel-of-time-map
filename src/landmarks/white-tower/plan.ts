// The ground plan of Tar Valon in book miles from the White Tower: x east, z south.
//
// The island is "nearly ten miles long" in New Spring and "three or four miles across" in the 1997 guide. The
// guide's city plan shows how things lie: the island narrow in the north and widest in the south-east, where the
// Ogier Grove meets the wall, the harbours as rings at both tips, and which bridge leads where. The curves here
// are our own and only follow those facts. The plan's compass doesn't fit the novels, which put the bridge to
// Alindaer in the south-west and Dragonmount west of the river, so its top is taken as north.
import { mix, random } from '../numbers';

type Curve = readonly (readonly [z: number, x: number])[];
const along = (c: Curve, z: number) => {
  const i = Math.max(1, Math.min(c.length - 1, c.findIndex(([at]) => at >= z) >>> 0));
  const [[z0, x0], [z1, x1]] = [c[i - 1], c[i]];
  return mix(x0, x1, Math.min(1, Math.max(0, (z - z0) / (z1 - z0))));
};
/** Rounds off the corners between the points. */
const soft = (c: Curve) => (z: number) => {
  let sum = 0;
  for (let k = -3; k <= 3; k++) sum += along(c, z + k * 0.16) * (4 - Math.abs(k));
  return sum / 16;
};

/** A point on a closed outline made of an eastern and a western curve. Turn 0 is the north end. The higher `blunt`, the squarer the ends. */
export function rim(e: (z: number) => number, w: (z: number) => number, z0: number, z1: number, turn: number, blunt = 6): [number, number] {
  const a = turn * 2 * Math.PI, s = Math.sin(a), z = mix(z0, z1, (1 - Math.cos(a)) / 2), mid = (e(z) + w(z)) / 2;
  return [mix(mid, s >= 0 ? e(z) : w(z), Math.min(1, Math.abs(s) * blunt)), z];
}
/** Feet from the river up to the quays. */
export const QUAY_FT = 22;

export const NORTH = -4.6, SOUTH = 3.6;
/** Shores of the island. */
export const west = soft([[-4.6, -0.36], [-3, -0.95], [-1.6, -1.2], [0, -1.24], [1.6, -1.05], [2.7, -0.65], [3.6, 0]]);
export const east = soft([[-4.6, 0.4], [-3, 0.55], [-1.7, 0.75], [-0.2, 1.4], [1, 2.02], [1.6, 1.95], [2.5, 1.3], [3.6, 0.62]]);
/** Far banks of the river's two arms, the Alindrelle Erinin and the Osendrelle Erinin. */
export const LAKE_NORTH = -7, LAKE_SOUTH = 6.2;
export const farWest = soft([[-7, -0.55], [-5.5, -0.95], [-3.8, -1.6], [-2.4, -2.1], [0, -2.45], [2.8, -2], [4.5, -1.2], [6.2, -0.2]]);
export const farEast = soft([[-7, 1.1], [-5.5, 1.25], [-2.9, 1.6], [-0.8, 2.55], [1.7, 3.05], [3.2, 2.55], [5, 1.95], [6.2, 1.6]]);

/** The rings of wall round the two harbours, which the city's ends wrap about: `r` is to the middle of the wall. `out` is
 *  the way the mouth looks. Their models are src/kits/tar-valon/harbors.ts. */
export const HARBOURS = [
  { x: 0, z: -4.75, r: 2722 / 6000, out: -1 }, // Northharbor, "near a mile across"
  { x: 0.3, z: 3.75, r: 2522 / 6000, out: 1 }, // Southharbor
];
/** How broad the wharf is round the inside of each ring, in feet: WHARF in src/kits/tar-valon/harbor-parts.ts. */
export const WHARF_FT = 64;
/** Is this inside a harbour's ring, or within so many miles of the middle of its wall? */
export const inHarbour = (x: number, z: number, more = 0) => HARBOURS.some((h) => Math.hypot(x - h.x, z - h.z) < h.r + more);
/** The island's outline, or a line so many miles within it. */
function outline(turn: number, within: number): [number, number] {
  const [x, z] = rim(east, west, NORTH, SOUTH, turn, 60), side = Math.sin(turn * 2 * Math.PI) >= 0 ? east : west, lean = (side(z + 0.01) - side(z - 0.01)) / 0.02;
  return [x + (side === east ? -1 : 1) * within * Math.hypot(1, lean), z];
}
/** The middle of the city's wall, behind that line. */
const MID = 18 / 6000;
/** Each bridge's gate in the wall, its far end, and the town there. */
export const BRIDGES = [
  { town: 'luagde', gate: [east(-1.75), -1.75], end: [1.75, -2.85] },
  { town: 'daghain', gate: [east(-0.2), -0.2], end: [2.7, -0.75] },
  { town: 'osenrein', gate: [east(1), 1], end: [3.15, 1.7] },
  { town: 'alindaer', gate: [west(1.6), 1.6], end: [-2.15, 2.8] },
  { town: 'darein', gate: [west(0), 0], end: [-2.6, 0.08] },
  { town: 'jualdhe', gate: [west(-1.6), -1.6], end: [-2.2, -2.45] },
] as const;

/** In feet. The books have the walls higher than the bridges, and those more than fifty paces over the river (TDR 11). Heights
 *  are from the streets, and the walls stand in the water. */
export const WALL = { high: 170, thick: 44, /** Half the stretch of wall that a gate brings along. */ gate: 205, /** How far behind a gate's face the middle of that wall lies. */ behind: 25 };
/** Each bridge as it stands: from `foot`, in the face of its gate, `long` feet along `dir` to its end. It is built of bays of fifty
 *  feet, as many on either side of its middle. */
export const SPANS = BRIDGES.map(({ town, gate, end }) => {
  const far = Math.hypot(end[0] - gate[0], end[1] - gate[1]), dir = [(end[0] - gate[0]) / far, (end[1] - gate[1]) / far] as const, long = Math.round((far * 6000) / 100) * 100;
  return { town, end, dir, long, foot: [end[0] - (dir[0] * long) / 6000, end[1] - (dir[1] * long) / 6000] as const };
});
/** Where the wall that a gate brings along ends on one side, or a little further out towards the river. */
const wing = ([x, z]: readonly number[], [dx, dz]: readonly number[], s: number, out = 0): [number, number] => {
  const off = (s * WALL.gate) / 6000, back = (WALL.behind - out) / 6000;
  return [x + dz * off - dx * back, z - dx * off - dz * back];
};
/** The middle of the city's wall in miles, from harbour to gate to gate to harbour, with the city on its right. */
export function wallRuns(): [number, number][][] {
  const N = 2400, runs: [number, number][][] = [], off = WALL.gate / 6000;
  for (const side of [0, 1]) {
    const line: [number, number][] = [];
    for (let i = 1; i < N / 2; i++) {
      const at = outline(side / 2 + i / N, MID), before = line.at(-1);
      if (!inHarbour(...at)) { if (!before || Math.hypot(at[0] - before[0], at[1] - before[1]) > 0.01) line.push(at); }
    }
    for (const end of [0, line.length - 1]) { // on to the harbour's own wall
      const [x, z] = line[end], h = HARBOURS.reduce((a, b) => (Math.abs(a.z - z) < Math.abs(b.z - z) ? a : b)), far = Math.hypot(x - h.x, z - h.z), on: [number, number] = [h.x + ((x - h.x) / far) * h.r, h.z + ((z - h.z) / far) * h.r];
      if (end) line.push(on); else line.unshift(on);
    }
    let run: [number, number][] = [], from = 0;
    for (const { foot, dir } of SPANS.filter((s) => (s.dir[0] < 0) === !!side).sort((a, b) => (a.foot[1] - b.foot[1]) * (side ? -1 : 1))) {
      const near = line.map(([x, z], i) => [Math.hypot(x - foot[0], z - foot[1]), i]).filter(([d]) => d < off * 1.7).map(([, i]) => i);
      run.push(...line.slice(from, near[0]), wing(foot, dir, 1)); runs.push(run); run = [wing(foot, dir, -1)]; from = near.at(-1)! + 1;
    }
    run.push(...line.slice(from)); runs.push(run);
  }
  return runs;
}

const turnOf = (z: number, side: number) => { const a = Math.acos(1 - (2 * (z - NORTH)) / (SOUTH - NORTH)) / (2 * Math.PI); return side ? 1 - a : a; };
/** Where the city's wall runs into the harbours' rings, in turns of the outline: two at the north, then two at the south. */
const RUNS = wallRuns(), MEETS = (() => { const ends = [RUNS[0][0], RUNS[7].at(-1)!, RUNS[3].at(-1)!, RUNS[4][0]]; return ends.map(([x, z], i) => ({ turn: turnOf(z, i % 2), at: Math.atan2(x - HARBOURS[i >> 1].x, z - HARBOURS[i >> 1].z) })); })();
const WINGS = SPANS.flatMap(({ foot, dir }) => [1, -1].map((s) => ({ turn: turnOf(wing(foot, dir, s)[1], dir[0] < 0 ? 1 : 0), foot, dir, s })));
/** The wall bends a little way from each gate too. */
const BENDS = RUNS.flatMap((run, i) => [1, -2].filter((k) => (k > 0 ? i % 4 > 0 : i % 4 < 3)).map((k) => turnOf(run.at(k)![1], i >> 2)));
/** Turns from 0 to 1 in `n` steps, moved a little so that one falls on every corner of the island's shore. */
export function shoreTurns(n: number): number[] {
  const out = Array.from({ length: n + 1 }, (_, i) => i / n);
  let last = 0;
  for (const t of [...BENDS, ...[...MEETS, ...WINGS].map((m) => m.turn)].sort((a, b) => a - b)) out[(last = Math.max(last + 1, Math.round(t * n)))] = t;
  return out;
}
/** The island's shore: under the wall, and at both ends under a harbour's ring. At the height of the streets, or down at the water. */
export function shore(turn: number, low = false): [number, number] {
  const gate = WINGS.find((w) => w.turn === turn), [n0, n1, s0, s1] = MEETS, out = low ? 10 : -12;
  if (gate) return wing(gate.foot, gate.dir, gate.s, out);
  const ring = (h: (typeof HARBOURS)[number], a: number): [number, number] => { const r = h.r - out / 6000; return [h.x + r * Math.sin(a), h.z + r * Math.cos(a)]; };
  if (turn <= n0.turn || turn >= n1.turn) return ring(HARBOURS[0], mix(n0.at, n1.at, (turn >= n1.turn ? turn - n1.turn : turn + 1 - n1.turn) / (n0.turn + 1 - n1.turn) * -1 + 1));
  if (turn >= s0.turn && turn <= s1.turn) return ring(HARBOURS[1], mix(s0.at, s1.at + 2 * Math.PI, (turn - s0.turn) / (s1.turn - s0.turn)));
  return outline(turn, MID - out / 6000);
}

export const GROUNDS = { x: 0, z: -0.12, half: 0.36 };
/** The Tower looks south-east, so that the Great Square lies east of it and between its wings, and the wings are east and west
 *  too (TGS 46). This turns what is built facing south. */
export const TOWER_TURN = -Math.PI / 4;
export const inGrounds = (x: number, z: number, more = 0) =>
  Math.max(Math.abs(x - GROUNDS.x), Math.abs(z - GROUNDS.z)) < GROUNDS.half + more;
export const GROVE = { x: 1.42, z: 1.32, rx: 0.6, rz: 0.68 };
export const inGrove = (x: number, z: number, more = 1) => ((x - GROVE.x) / (GROVE.rx * more)) ** 2 + ((z - GROVE.z) / (GROVE.rz * more)) ** 2 < 1;
export const groveAt = (angle: number, far: number) => [GROVE.x + GROVE.rx * far * Math.cos(angle), GROVE.z + GROVE.rz * far * Math.sin(angle)];

/** Main streets. The plan shows avenues that fan out from the harbours and run from the Tower to the gates. */
const FORK = [0.12, 1.5], GATE_N = HARBOURS[0].z + HARBOURS[0].r, GATE_S = HARBOURS[1].z - HARBOURS[1].r;
export const STREETS = [
  [0, GATE_N, 0, -0.4], [0, GATE_N, -0.8, -0.9], [0, GATE_N, 0.55, -0.9], [0, 0.2, ...FORK], [-0.75, 0.55, ...FORK], [0.9, 0.5, ...FORK],
  [...FORK, 0.3, GATE_S], ...BRIDGES.map(({ gate: [x, z] }) => [x, z, Math.sign(x) * 0.3, Math.max(-0.4, Math.min(0.2, z))]),
];
export function onStreet(x: number, z: number, half: number): boolean {
  return STREETS.some(([ax, az, bx, bz]) => {
    const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - ax - dx * t, z - az - dz * t) < half;
  });
}

/** Miles in from the nearer shore. */
export const inland = (x: number, z: number) => (z < NORTH || z > SOUTH ? -1 : Math.min(east(z) - x, x - west(z)));

/** The tall towers, in clusters: place in miles, half their width and their height in feet, and number in the cluster. */
export const TOWERS: { x: number; z: number; w: number; h: number; i: number }[] = [];
/** Buildings like shells and breaking waves. */
export const SHELLS: { x: number; z: number; turn: number }[] = [];
{
  const rnd = random(4_242);
  for (const [cx, cz] of [[0.15, -1.1], [-0.7, -0.6], [0.75, -0.5], [-0.7, 0.5], [0.5, 0.75], [-0.4, -2.1], [0.25, -2.5], [-0.3, 2.1], [0.6, 2.4], [-0.1, -3.6]]) for (let i = 0; i < 7; i++) {
    const x = cx + (rnd() - 0.5) * 0.34, z = cz + (rnd() - 0.5) * 0.4, h = mix(190, 430, rnd() * rnd() + 0.15) * (1 - 0.06 * Math.abs(z)), w = mix(32, 58, rnd());
    if (inland(x, z) > 0.07 && !inGrounds(x, z, 0.03) && !inGrove(x, z) && !onStreet(x, z, 0.022)) TOWERS.push({ x, z, w, h, i });
  }
  for (let i = 0; i < 34; i++) {
    const z = mix(NORTH + 0.5, SOUTH - 0.4, rnd()), x = mix(west(z), east(z), mix(0.12, 0.88, rnd())), turn = rnd() * 7;
    if (!inGrounds(x, z, 0.05) && !inGrove(x, z, 1.1) && !inHarbour(x, z, 0.12) && !onStreet(x, z, 0.04) && TOWERS.every((t) => Math.hypot(t.x - x, t.z - z) > 0.055)) SHELLS.push({ x, z, turn });
  }
}

/** Squares along the avenues, each with a fountain or a monument: wherever one would fit that is clear of everything else. In miles. */
export const SQUARES: { x: number; z: number }[] = [];
for (const [ax, az, bx, bz] of [[...FORK, ...FORK], ...STREETS]) {
  const long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 0.55));
  for (let i = 0; i <= n; i++) {
    const x = mix(ax, bx, i / n), z = mix(az, bz, i / n);
    if (inland(x, z) > 0.12 && !inGrounds(x, z, 0.13) && !inGrove(x, z, 1.1) && !inHarbour(x, z, 0.12) && SQUARES.every((s) => Math.hypot(s.x - x, s.z - z) > 0.42) && TOWERS.every((t) => Math.hypot(t.x - x, t.z - z) > 0.045) && SHELLS.every((t) => Math.hypot(t.x - x, t.z - z) > 0.065)) SQUARES.push({ x, z });
  }
}
/** Half the width of a square, in feet. */
export const SQUARE_FT = 125;
