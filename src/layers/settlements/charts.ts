// The great cities whose plans are on record, drawn afresh for this map. Only facts are taken from the
// novels and from the city plans of The World of Robert Jordan's The Wheel of Time (1997): which side the
// water is on, the general form, and how gates, main streets, palaces and quarters lie to each other. The
// outlines, distances, side streets and houses are this map's own, and nothing here is traced. For sizes see world/cities.json.
// Shares of the city's radius, x east and z south.
import cities from '../../../world/cities.json';
import { rounded } from '../../core/ways';
import { BRICK, PLASTER, type Look } from './kits';
import type { P2 } from './plan';
import type { Park } from './quilt';

export interface Avenue {
  /** From the gate inwards, if it has one. A gate moves to where a road of the map arrives nearby, and its
   *  avenue then runs on along that road to the middle, where the map's roads meet. */
  pts: P2[]; gate?: boolean; /** Feet. */ width: number;
  /** Trees and grass down the middle. */
  planted?: boolean;
}
export interface Chart {
  /** Corners of the wall, going round. Each must be in sight of the centre. */
  outline: P2[];
  avenues: Avenue[];
  /** Open ground with trees between the last houses and the wall. */
  belt: number;
  /** All its great streets lead to the wall of its inner city, and its side streets run every which way: see quilt.ts. */
  quilt?: boolean;
  /** A city of islands. Its great streets keep the course they are given: see ebou-dar.ts. */
  canals?: boolean;
  /** Its great streets keep their own bends even where a road of the map takes over a gate. */
  bends?: boolean;
  /** Parks within the inner city, in feet. */
  parks?: Park[];
  /** What was laid out to be seen: from `eye`, `up` feet above the town's middle, one looks over everything to the line `over`. Nothing stands in the way. */
  views?: { eye: P2; up: number; over: P2[] }[]; // in feet
  /** An inner city within its own wall: its middle, half its width and length, and its gates in radians. */
  inner?: { at: P2; rx: number; rz: number; gates: number[] };
  palace?: P2;
  /** A quarter across the water, as rahad.ts has it: a spot on the far bank in true bearings, and its houses. */
  across?: { at: P2; look: Look };
  /** Paved places: middle and size. */
  squares?: { at: P2; w: number; d: number }[];
  /** Open-air circles: middle and radius. */
  circles?: { at: P2; r: number }[];
  /** Radians by which the whole plan is turned, for one that is easier to write down square. */
  turn?: number;
  /** The harbour side, before turning. The wall stays open `open` radians to either side of it. */
  water?: { facing: number; open: number };
}

/** Caemlyn's radius in world/cities.json, for what is easier to write down in feet. */
const CAEMLYN = cities.caemlyn.radiusFt, feet = (pts: P2[]): P2[] => pts.map(([x, z]) => [x / CAEMLYN, z / CAEMLYN]);
const EBOU_DAR = cities['ebou-dar'].radiusFt, ebou = (pts: P2[]): P2[] => pts.map(([x, z]) => [(x * 100) / EBOU_DAR, (z * 100) / EBOU_DAR]);
/** An oval street round the middle. */
const round = (rx: number, rz: number): P2[] => Array.from({ length: 49 }, (_, i) => [rx * Math.cos((i / 48) * 2 * Math.PI), rz * Math.sin((i / 48) * 2 * Math.PI)]);

export const charts: Record<string, Chart> = {
  // All of it is ours, since no book describes Fal Moran, but that men built it after the Trolloc Wars and not Ogier (LoC 20). So
  // it grew as castle towns did: the wall follows the edge of its hill, and no street leads straight from a gate to the palace.
  // Each comes into a market square where a crowd from the country can shelter, turns a corner there, and turns again below the
  // inner wall, so that whoever breaks in has to fight round every bend with the walls looking on.
  'fal-moran': {
    outline: [[0.2, -0.93], [0.52, -0.84], [0.8, -0.6], [0.96, -0.27], [0.9, 0.08], [0.97, 0.38], [0.74, 0.68], [0.4, 0.84], [0.08, 0.95], [-0.3, 0.92], [-0.62, 0.72], [-0.82, 0.42], [-0.98, 0.14], [-0.9, -0.2], [-0.72, -0.5], [-0.5, -0.78], [-0.16, -0.97]],
    belt: 0.02, bends: true,
    avenues: [
      { pts: [[0.24, 0.9], [0.22, 0.64], [-0.1, 0.56], [-0.06, 0.34], [0.02, 0.27]], gate: true, width: 46 },
      { pts: [[-0.95, 0.02], [-0.64, 0.06], [-0.58, -0.22], [-0.36, -0.2], [-0.27, -0.06]], gate: true, width: 42 },
      { pts: [[0.1, -0.95], [0.14, -0.66], [0.44, -0.58], [0.38, -0.34], [0.2, -0.24]], gate: true, width: 42 },
      { pts: [[0.93, 0.12], [0.64, 0.1], [0.6, 0.36], [0.36, 0.3], [0.27, 0.1]], gate: true, width: 42 },
    ],
    inner: { at: [0, 0], rx: 0.22, rz: 0.2, gates: [Math.PI / 2, -Math.PI / 2] }, palace: [0, 0],
    squares: [{ at: [0.06, 0.6], w: 0.09, d: 0.07 }, { at: [-0.61, -0.08], w: 0.06, d: 0.08 }, { at: [0.29, -0.62], w: 0.08, d: 0.06 }, { at: [0.62, 0.23], w: 0.06, d: 0.08 }],
  },

  // A great circle of wall with five gates, and in its middle, on the hills, the Inner City (EotW 35, LoC 1, AMoL prologue).
  // The boulevards all lead there (TDR 45). Inside, the streets curve with the hills and wind in on the Palace (EotW 39).
  // The widest comes up from the gate in the northwest, goes round by the north and east, and passes below the garden wall on its way into the
  // Queen's Plaza: there Rand sat and saw Logain brought in round the last curve. Its course is ours. The plan of 1997
  // has the Inner City south of the middle, where the novels do not.
  caemlyn: {
    outline: Array.from({ length: 40 }, (_, i): P2 => { const a = (i / 40) * 2 * Math.PI, r = 0.985 + 0.014 * Math.sin(3 * a + 1) + 0.009 * Math.sin(5 * a + 4); return [0.945 * r * Math.cos(a), 0.99 * r * Math.sin(a)]; }),
    belt: 0.09, quilt: true,
    avenues: [
      { pts: [[-0.77, -0.55], [-0.5, -0.4], [-0.23, -0.222]], gate: true, width: 130, planted: true }, { pts: [[0.95, 0.06], [0.6, 0.01], [0.325, 0.033]], gate: true, width: 130, planted: true },
      { pts: [[0.27, -0.95], [0.2, -0.6], [0.09, -0.301]], gate: true, width: 120, planted: true }, { pts: [[-0.02, 0.97], [0.03, 0.62], [0.01, 0.313]], gate: true, width: 120, planted: true },
      { pts: [[-0.95, -0.09], [-0.6, -0.02], [-0.325, -0.02]], gate: true, width: 100, planted: true },
      // Round the wall of the Inner City.
      { pts: round(0.325, 0.313), width: 110, planted: true },
      // Up to the Palace.
      { pts: feet([[-6020, -5815], [-5500, -5480], [-4300, -5250], [-2400, -5650], [-300, -5500], [1700, -4750], [3200, -3500], [3700, -2200], [3100, -1250], [2250, -620], [1600, -310], [1200, -400], [960, -760], [580, -1010], [260, -820], [0, -640]]), width: 90 },
      { pts: feet([[8490, 850], [7900, 810], [6200, 1500], [4700, 1000], [4000, -300], [3700, -1300], [3500, -1700]]), width: 60 },
      { pts: feet([[250, 8200], [200, 7600], [-1400, 6000], [-3100, 4300], [-3600, 2000], [-3100, 0], [-2300, -1300], [-1200, -1350], [-500, -950], [-200, -720]]), width: 60 },
    ],
    inner: { at: [0, 0], rx: 0.313, rz: 0.301, gates: [-2.36, 0.1, 1.542] },
    palace: [0, 0],
    parks: ([
      [[-5600, 1900], [-4300, 2700], 620], [[4200, 3900], [5400, 3200], 600], [[700, 5600], [2300, 5200], 620], [[-1100, -3900], [500, -3500], 620], [[-5700, -1700], [-5000, -3100], 560],
      [[5900, -2600], [4900, -4300], 560], [[-1700, 3000], [0, 3500], 560], [[1900, 1900], [2900, 700], 430], [[-2300, 900], [-2000, 2000], 330], [[-4700, 4900], [-4100, 5500], 380], [[3600, 6000], [4300, 5500], 330],
    ] as [P2, P2, number][]).map(([a, b, r]) => ({ a, b, r })),
    views: [{ eye: [470, -330], up: 37, over: [[1600, -310], [1200, -400], [1050, -560], [960, -760], [780, -930], [580, -1010], [260, -820], [0, -640], [20, -420]] }],
  },
  // A walled oblong on the west bank, its fourth side open to the docks. Roads come to gates in the three
  // walls: the Dal Eira to the north, the Three Towers to the west, and to the south the Moldine. In the middle is the square of the
  // Mol Hara, with the Tarasin Palace along its whole side towards the water. All between is canals and islands: see ebou-dar.ts.
  'ebou-dar': {
    turn: 0.61, canals: true,
    outline: [[-0.94, -0.6], [-0.3, -0.64], [0.4, -0.64], [1.02, -0.6], [1.03, 0], [0.86, 0.64], [0, 0.66], [-0.9, 0.64], [-0.96, 0]],
    belt: 0.02,
    avenues: [
      { pts: ebou([[8, -86], [5, -58], [2, -24], [-0.3, -2.8]]), gate: true, width: 60 }, { pts: ebou([[-128, 8], [-100, 7], [-60, 4], [-25, -1], [-9, -3], [-2.1, -2.45]]), gate: true, width: 56 },
      // Over the bridge of shops, and then the right one of two streets.
      { pts: ebou([[-48, 87], [-42.5, 62], [-41, 55], [-39, 48], [-30, 36], [-17, 17], [-6, 7], [-1.6, 2.8]]), gate: true, width: 56 },
      // The left one goes by the Chelsaine Palace to the street from the Three Towers Gate.
      { pts: ebou([[-39, 48], [-52, 36], [-72, 22], [-86, 12], [-94, 6.8]]), width: 46 },
      // Round the palace to the river, and down to the southern docks.
      { pts: ebou([[1.7, -2.8], [4, -4.8], [10, -5.6], [30, -4], [60, 0], [104, 4], [127, 5]]), width: 56 }, { pts: ebou([[1.7, 2.8], [4, 12], [6, 40], [14, 82]]), width: 46 },
    ],
    // The Rahad: crumbling brick under flaking plaster, on the far bank.
    across: { at: [1.7, 0.22], look: { body: [BRICK, BRICK, PLASTER], roof: [BRICK, PLASTER, 'roof'] } },
    palace: [435 / EBOU_DAR, 0], squares: [{ at: [0, 0], w: 420 / EBOU_DAR, d: 560 / EBOU_DAR }], water: { facing: 0.05, open: 0.62 },
  },
  // Built along the north shore of its bay, with a wall on the land side only. West to east stand the Great
  // Circle, which is the smallest, the King's Circle, which is the largest, and the Panarch's, near her palace.
  // Its gates are invented.
  tanchico: {
    outline: [[-1, 0.1], [-0.86, -0.3], [-0.5, -0.44], [-0.1, -0.36], [0.3, -0.5], [0.7, -0.36], [1, 0], [0.9, 0.4], [0.5, 0.62], [0, 0.66], [-0.5, 0.62], [-0.9, 0.42]],
    belt: 0.03,
    avenues: [
      { pts: [[-0.12, -0.36], [-0.04, 0], [0, 0.26]], gate: true, width: 60 }, { pts: [[0.48, -0.44], [0.42, 0], [0.46, 0.14]], gate: true, width: 60 },
      { pts: [[-0.6, -0.42], [-0.55, 0], [-0.5, 0.2]], gate: true, width: 60 }, { pts: [[-0.85, 0.06], [-0.4, -0.04], [0.1, 0.03], [0.86, -0.02]], width: 60 },
    ],
    circles: [{ at: [-0.5, 0.32], r: 0.05 }, { at: [0, 0.42], r: 0.08 }, { at: [0.48, 0.28], r: 0.065 }],
    palace: [0.68, 0.18], water: { facing: Math.PI / 2, open: 1.3 },
  },
};

/** The wall's distance from the centre in any direction. */
export function rim(pts: P2[]): (a: number) => number {
  const sides = pts.map(([ax, az], i) => { const [bx, bz] = pts[(i + 1) % pts.length], dx = bx - ax, dz = bz - az; return { ax, az, dx, dz, turn: ax * dz - az * dx }; });
  return (a) => {
    const c = Math.cos(a), s = Math.sin(a);
    let best = 0;
    for (const { ax, az, dx, dz, turn } of sides) {
      const det = c * dz - s * dx;
      if (Math.abs(det) < 1e-9) continue;
      const far = turn / det, along = (ax * s - az * c) / det;
      if (far > best && along >= -1e-6 && along <= 1 + 1e-6) best = far;
    }
    return best || 0.5;
  };
}

const apart = (a: number, b: number) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

/** Roads that arrive side by side come in by one gate: the heading of the first of them. */
export const sharedGate = (roads: readonly number[], road: number) => roads.find((r) => apart(r, road) < 0.12) ?? road;
/** The plan as it stands on the map: turned, with its gates where the map's roads arrive. */
export function laid(c: Chart, all: number[]): Chart {
  const roads = all.filter((r) => sharedGate(all, r) === r);
  const by = c.turn ?? 0, cos = Math.cos(by), sin = Math.sin(by), spin = ([x, z]: P2): P2 => [x * cos - z * sin, x * sin + z * cos];
  const outline = c.outline.map(spin), edge = rim(outline), avenues = c.avenues.map((a) => ({ ...a, pts: a.pts.map(spin) }));
  const free = new Set(avenues.filter((a) => a.gate)), bearing = (a: Avenue) => Math.atan2(a.pts[0][1], a.pts[0][0]);
  const gateAt = (road: number): P2 => [edge(road) * Math.cos(road), edge(road) * Math.sin(road)], pairs = [...free].flatMap((a) => roads.map((road) => ({ a, road, off: apart(bearing(a), road) })));
  const met = new Set<number>();
  for (const { a, road, off } of pairs.sort((p, q) => p.off - q.off)) {
    if (off > 0.7 || met.has(road) || !free.delete(a)) continue;
    met.add(road);
    a.pts = [gateAt(road), ...(c.quilt || c.canals || c.bends ? a.pts.slice(1) : [[0, 0] as P2])];
  }
  for (const road of roads) if (!met.has(road)) avenues.push({ pts: [gateAt(road), (c.quilt || c.bends) && c.inner ? [c.inner.rx * 1.04 * Math.cos(road), c.inner.rz * 1.04 * Math.sin(road)] : [0, 0]], gate: true, width: 60 });
  if (c.quilt || c.canals || c.bends) for (const a of avenues) a.pts = rounded(a.pts, 0.004) as P2[];
  return {
    ...c, outline, avenues, palace: c.palace && spin(c.palace), squares: c.squares?.map((q) => ({ ...q, at: spin(q.at) })),
    circles: c.circles?.map((q) => ({ ...q, at: spin(q.at) })), water: c.water && { ...c.water, facing: c.water.facing + by },
  };
}
