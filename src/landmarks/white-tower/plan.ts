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

/** A point on a closed outline made of an eastern and a western curve. Turn 0 is the north end. */
export function rim(e: (z: number) => number, w: (z: number) => number, z0: number, z1: number, turn: number): [number, number] {
  const a = turn * 2 * Math.PI, s = Math.sin(a), z = mix(z0, z1, (1 - Math.cos(a)) / 2), mid = (e(z) + w(z)) / 2;
  return [mix(mid, s >= 0 ? e(z) : w(z), Math.min(1, Math.abs(s) * 6)), z];
}
/** Feet from the river up to the quays. */
export const QUAY_FT = 22;

export const NORTH = -4.6, SOUTH = 3.6;
/** Shores of the island. */
export const west = soft([[-4.6, -0.42], [-3, -0.95], [-1.6, -1.2], [0, -1.24], [1.6, -1.05], [2.7, -0.65], [3.6, -0.1]]);
export const east = soft([[-4.6, 0.4], [-3, 0.55], [-1.7, 0.75], [-0.2, 1.4], [1, 2.02], [1.6, 1.95], [2.5, 1.3], [3.6, 0.7]]);
/** Far banks of the river's two arms, the Alindrelle Erinin and the Osendrelle Erinin. */
export const LAKE_NORTH = -7, LAKE_SOUTH = 6.2;
export const farWest = soft([[-7, -0.55], [-5.5, -0.95], [-3.8, -1.6], [-2.4, -2.1], [0, -2.45], [2.8, -2], [4.5, -1.2], [6.2, -0.2]]);
export const farEast = soft([[-7, 1.1], [-5.5, 1.25], [-2.9, 1.6], [-0.8, 2.55], [1.7, 3.05], [3.2, 2.55], [5, 1.95], [6.2, 1.6]]);

export const HARBOURS = [
  { x: 0, z: -5, r: 0.46, out: -1 }, // Northharbor, "near a mile across"
  { x: 0.3, z: 3.97, r: 0.42, out: 1 }, // Southharbor
];
/** Each bridge's gate in the wall, its far end, and the town there. */
export const BRIDGES = [
  { town: 'luagde', gate: [east(-1.75), -1.75], end: [1.75, -2.85] },
  { town: 'daghain', gate: [east(-0.2), -0.2], end: [2.7, -0.75] },
  { town: 'osenrein', gate: [east(1), 1], end: [3.15, 1.7] },
  { town: 'alindaer', gate: [west(1.6), 1.6], end: [-2.15, 2.8] },
  { town: 'darein', gate: [west(0), 0], end: [-2.6, 0.08] },
  { town: 'jualdhe', gate: [west(-1.6), -1.6], end: [-2.2, -2.45] },
] as const;

export const GROUNDS = { x: 0, z: -0.12, half: 0.36 };
export const inGrounds = (x: number, z: number, more = 0) =>
  Math.max(Math.abs(x - GROUNDS.x), Math.abs(z - GROUNDS.z)) < GROUNDS.half + more;
const GROVE = { x: 1.42, z: 1.32, rx: 0.6, rz: 0.68 };
export const inGrove = (x: number, z: number, more = 1) => ((x - GROVE.x) / (GROVE.rx * more)) ** 2 + ((z - GROVE.z) / (GROVE.rz * more)) ** 2 < 1;
export const groveAt = (angle: number, far: number) => [GROVE.x + GROVE.rx * far * Math.cos(angle), GROVE.z + GROVE.rz * far * Math.sin(angle)];

/** Main streets. The plan shows avenues that fan out from the harbours and run from the Tower to the gates. */
const FORK = [0.12, 1.5];
const STREETS = [
  [0, NORTH, 0, -0.4], [0, NORTH, -0.8, -0.9], [0, NORTH, 0.55, -0.9], [0, 0.2, ...FORK], [-0.75, 0.55, ...FORK], [0.9, 0.5, ...FORK],
  [...FORK, 0.3, SOUTH], ...BRIDGES.map(({ gate: [x, z] }) => [x, z, Math.sign(x) * 0.3, Math.max(-0.4, Math.min(0.2, z))]),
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
    if (!inGrounds(x, z, 0.05) && !inGrove(x, z, 1.1) && !onStreet(x, z, 0.04) && TOWERS.every((t) => Math.hypot(t.x - x, t.z - z) > 0.055)) SHELLS.push({ x, z, turn });
  }
}
