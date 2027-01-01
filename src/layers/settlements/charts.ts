// The great cities whose plans are on record, drawn afresh for this map. Only facts are taken from the
// novels and from the city plans of The World of Robert Jordan's The Wheel of Time (1997): which side the
// water is on, the general form, and how gates, main streets, palaces and quarters lie to each other. The
// outlines, distances, side streets and houses are this map's own, and nothing here is traced. Sizes are smaller than told: see radius in kits.ts.
// Shares of the city's radius, x east and z south.
import { BRICK, PLASTER, type Look } from './kits';
import type { P2 } from './plan';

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
  /** An inner city within its own wall: its middle, half its width and length, and its gates in radians. */
  inner?: { at: P2; rx: number; rz: number; gates: number[] };
  palace?: P2;
  /** A quarter of no plan across the water: middle and radius, in true bearings, and its houses. */
  across?: { at: P2; r: number; look: Look };
  /** Paved places: middle and size. */
  squares?: { at: P2; w: number; d: number }[];
  /** Open-air circles: middle and radius. */
  circles?: { at: P2; r: number }[];
  /** Radians by which the whole plan is turned, for one that is easier to write down square. */
  turn?: number;
  /** The harbour side, before turning. The wall stays open `open` radians to either side of it. */
  water?: { facing: number; open: number };
}

export const charts: Record<string, Chart> = {
  // Longer from north to south. The great boulevards meet in the middle, where the planted one from the
  // Whitebridge Gate runs straight on to the Sunrise Gate. South of it the Inner City is a walled oval on the
  // high ground, with the palace towards its south side.
  caemlyn: {
    outline: [[0.1, -0.95], [0.36, -0.72], [0.46, -0.36], [0.62, -0.04], [0.6, 0.34], [0.52, 0.66], [0.28, 0.92], [-0.04, 1], [-0.34, 0.9], [-0.58, 0.62], [-0.62, 0.3], [-0.6, -0.04], [-0.44, -0.38], [-0.26, -0.74]],
    belt: 0.1,
    avenues: [
      { pts: [[-0.6, 0], [0, 0]], gate: true, width: 130, planted: true }, { pts: [[0.62, 0], [0, 0]], gate: true, width: 130, planted: true },
      { pts: [[0.1, -0.95], [0, 0]], gate: true, width: 120, planted: true }, { pts: [[0, 0], [-0.03, 0.18]], width: 120, planted: true },
      { pts: [[-0.02, 1], [-0.03, 0.88], [-0.03, 0.8]], gate: true, width: 100, planted: true },
      { pts: [[-0.6, 0.56], [-0.38, 0.5]], gate: true, width: 70 },
    ],
    inner: { at: [-0.03, 0.49], rx: 0.28, rz: 0.27, gates: [-1.57, -0.4, 1.57, 3.1] },
    palace: [0.02, 0.6], squares: [{ at: [-0.03, 0.85], w: 0.06, d: 0.06 }],
  },
  // A walled oblong on the west bank, its fourth side open to the docks. Roads come to gates in the three
  // walls. The great square of Mol Hara is in the middle, with the Tarasin Palace on its water side.
  'ebou-dar': {
    turn: 0.61,
    outline: [[-0.94, -0.6], [-0.3, -0.64], [0.4, -0.64], [0.84, -0.58], [0.8, 0], [0.6, 0.62], [0, 0.66], [-0.9, 0.64], [-0.96, 0]],
    belt: 0.02,
    avenues: [
      { pts: [[0.06, -0.64], [0, 0]], gate: true, width: 80 }, { pts: [[-0.96, 0.06], [0, 0]], gate: true, width: 80 }, { pts: [[-0.36, 0.65], [0, 0]], gate: true, width: 80 },
      { pts: [[0.28, 0], [0.74, 0.04]], width: 70 }, { pts: [[0.04, 0.05], [0.2, 0.6]], width: 60 },
    ],
    // The Rahad: crumbling brick under flaking plaster, on the far bank.
    across: { at: [1.72, 0.25], r: 0.42, look: { body: [BRICK, BRICK, PLASTER], roof: [BRICK, PLASTER, 'roof'] } },
    palace: [0.17, 0], squares: [{ at: [0, 0], w: 0.17, d: 0.13 }], water: { facing: 0.35, open: 0.85 },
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
  return (a) => {
    const c = Math.cos(a), s = Math.sin(a);
    let best = 0;
    pts.forEach(([ax, az], i) => {
      const [bx, bz] = pts[(i + 1) % pts.length], dx = bx - ax, dz = bz - az, det = c * dz - s * dx;
      if (Math.abs(det) < 1e-9) return;
      const far = (ax * dz - az * dx) / det, along = (ax * s - az * c) / det;
      if (far > 0 && along >= -1e-6 && along <= 1 + 1e-6) best = Math.max(best, far);
    });
    return best || 0.5;
  };
}

const apart = (a: number, b: number) => Math.abs(((a - b + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

/** The plan as it stands on the map: turned, with its gates where the map's roads arrive. */
export function laid(c: Chart, roads: number[]): Chart {
  const by = c.turn ?? 0, cos = Math.cos(by), sin = Math.sin(by), spin = ([x, z]: P2): P2 => [x * cos - z * sin, x * sin + z * cos];
  const outline = c.outline.map(spin), edge = rim(outline), avenues = c.avenues.map((a) => ({ ...a, pts: a.pts.map(spin) }));
  const free = new Set(avenues.filter((a) => a.gate)), bearing = (a: Avenue) => Math.atan2(a.pts[0][1], a.pts[0][0]);
  const gateAt = (road: number): P2 => [edge(road) * Math.cos(road), edge(road) * Math.sin(road)], pairs = [...free].flatMap((a) => roads.map((road) => ({ a, road, off: apart(bearing(a), road) })));
  const met = new Set<number>();
  for (const { a, road, off } of pairs.sort((p, q) => p.off - q.off)) {
    if (off > 0.7 || met.has(road) || !free.delete(a)) continue;
    met.add(road);
    a.pts = [gateAt(road), [0, 0]];
  }
  for (const road of roads) if (!met.has(road)) avenues.push({ pts: [gateAt(road), [0, 0]], gate: true, width: 60 });
  return {
    ...c, outline, avenues, palace: c.palace && spin(c.palace), squares: c.squares?.map((q) => ({ ...q, at: spin(q.at) })),
    circles: c.circles?.map((q) => ({ ...q, at: spin(q.at) })), water: c.water && { ...c.water, facing: c.water.facing + by },
  };
}
