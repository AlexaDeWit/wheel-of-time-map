// The great cities whose plans are on record, drawn afresh for this map. Only facts are taken from the
// novels and from the city plans of The World of Robert Jordan's The Wheel of Time (1997): which side the
// water is on, the general form, and how gates, main streets, palaces and quarters lie to each other. The
// outlines, distances, side streets and houses are this map's own, and nothing here is traced. Sizes are smaller than told: see radius in kits.ts.
// Shares of the city's radius, x east and z south.
import { BRICK, PLASTER, type Look } from './kits';
import type { P2 } from './plan';

export interface Avenue {
  /** From the gate inwards, if it has one. */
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
  /** A quarter of no plan across the water: middle and radius, not turned with the city, and its houses. */
  across?: { at: P2; r: number; look: Look };
  /** Paved places: middle and size. */
  squares?: { at: P2; w: number; d: number }[];
  /** The way the plan above looks out over its water, in radians, and the way the city really does: the plan
   *  is turned by the difference, and a little more to fit the map's own shore. The wall stays open `open`
   *  radians to either side. */
  water?: { facing: number; really: number; open: number };
}

export const charts: Record<string, Chart> = {
  // Long from north to south: a narrow northern half, then widest where a planted boulevard runs straight
  // from the Whitebridge Gate to the Sunrise Gate. The Inner City is a walled oval on the high ground of the
  // southern half, the palace near its south side, and the other boulevards lead to it.
  caemlyn: {
    outline: [[0.08, -1], [0.34, -0.74], [0.42, -0.42], [0.63, -0.15], [0.56, 0.2], [0.5, 0.5], [0.3, 0.84], [0, 0.98], [-0.3, 0.86], [-0.54, 0.52], [-0.6, 0.18], [-0.62, -0.15], [-0.4, -0.42], [-0.28, -0.76]],
    belt: 0.1,
    avenues: [
      { pts: [[-0.62, -0.15], [0.63, -0.15]], gate: true, width: 130, planted: true }, { pts: [[0.63, -0.15], [0.4, -0.15]], gate: true, width: 130 },
      { pts: [[0.08, -1], [0.02, -0.6], [0, -0.15], [-0.05, 0.05]], gate: true, width: 120, planted: true },
      { pts: [[0, 0.98], [-0.04, 0.76], [-0.05, 0.66]], gate: true, width: 100, planted: true },
      { pts: [[-0.56, 0.42], [-0.34, 0.36]], gate: true, width: 70 },
    ],
    inner: { at: [-0.05, 0.35], rx: 0.25, rz: 0.29, gates: [-1.57, -0.35, 1.57, -2.5] },
    palace: [-0.04, 0.46], squares: [{ at: [-0.04, 0.76], w: 0.07, d: 0.07 }],
  },
  // A walled oblong on the west bank, its fourth side open to the docks. Roads come to gates in the three
  // walls. The Tarasin Palace looks over the great square of Mol Hara, a little towards the water.
  'ebou-dar': {
    outline: [[-0.9, -0.66], [-0.3, -0.68], [0.4, -0.68], [0.86, -0.62], [0.78, 0], [0.55, 0.62], [0, 0.68], [-0.9, 0.66], [-0.92, 0]],
    belt: 0.02,
    avenues: [
      { pts: [[0.16, -0.68], [0.14, -0.2]], gate: true, width: 80 }, { pts: [[-0.92, -0.08], [-0.4, -0.04], [0.06, -0.06]], gate: true, width: 80 },
      { pts: [[-0.28, 0.67], [-0.1, 0.3], [0.1, 0.02]], gate: true, width: 80 }, { pts: [[0.22, -0.06], [0.72, 0]], width: 70 }, { pts: [[0.14, 0.05], [0.16, 0.66]], width: 60 },
    ],
    // The Rahad: crumbling brick under flaking plaster, on the far bank.
    across: { at: [1.72, 0.25], r: 0.42, look: { body: [BRICK, BRICK, PLASTER], roof: [BRICK, PLASTER, 'roof'] } },
    palace: [0.14, -0.2], squares: [{ at: [0.14, -0.05], w: 0.17, d: 0.13 }], water: { facing: 0.35, really: 0.96, open: 0.85 },
  },
  // Built along the north shore of its bay, with a wall on the land side only.
  tanchico: {
    outline: [[-1, 0.1], [-0.86, -0.3], [-0.5, -0.44], [-0.1, -0.36], [0.3, -0.5], [0.7, -0.36], [1, 0], [0.9, 0.4], [0.5, 0.62], [0, 0.66], [-0.5, 0.62], [-0.9, 0.42]],
    belt: 0.03,
    avenues: [
      { pts: [[-0.12, -0.36], [-0.05, 0.1], [0, 0.5]], gate: true, width: 60 }, { pts: [[0.48, -0.44], [0.42, 0.05], [0.5, 0.45]], gate: true, width: 60 },
      { pts: [[-0.6, -0.42], [-0.52, 0], [-0.5, 0.4]], gate: true, width: 60 }, { pts: [[-0.85, 0.08], [-0.4, -0.04], [0.1, 0.04], [0.85, 0.02]], width: 60 },
    ],
    palace: [0.5, 0.2], water: { facing: Math.PI / 2, really: Math.PI / 2, open: 1.3 },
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

/** The plan turned so that its water side looks the way the shore lies. */
export function turned(c: Chart, shore: number | undefined): Chart {
  if (!c.water) return c;
  const { facing, really, open } = c.water, look = shore !== undefined && Math.cos(shore - really) > 0.6 ? shore : really, by = look - facing, cos = Math.cos(by), sin = Math.sin(by), spin = ([x, z]: P2): P2 => [x * cos - z * sin, x * sin + z * cos];
  return {
    ...c, outline: c.outline.map(spin), avenues: c.avenues.map((a) => ({ ...a, pts: a.pts.map(spin) })), palace: c.palace && spin(c.palace),
    squares: c.squares?.map((q) => ({ ...q, at: spin(q.at) })), water: { facing: look, really, open },
  };
}
