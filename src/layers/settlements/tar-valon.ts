// The streets and houses of Tar Valon. Its landmark model brings the island, the Tower and the tall buildings, and
// white-tower/plan.ts says where the avenues, the Grove and the Tower grounds lie. This file fills what is between
// them. shining-walls.ts puts the wall, the bridges and the harbors round it, and tower-grounds.ts the Tower, its grounds and the Grove inside.
// From the books: a city of white stone and slender towers, laid out by Ogier, with broad avenues and crowded
// side streets, busy with trade from the harbours. Where the streets run is ours, and so is every house: quarters that lean with the shore
// near it and turn more freely inland, as if the Ogier had drawn the avenues and the people had filled in the rest.
import { BRIDGES, east, GROUNDS, inGrounds, inGrove, inHarbour, NORTH, onStreet, SHELLS, SOUTH, SQUARES, SQUARE_FT, STREETS, TOWERS, west } from '../../landmarks/white-tower/plan';
import { Cut, paving, Rim, Way } from '../../core/ways';
import { type Kit } from './kits';
import { boxOf, toRing, type Market } from './grown';
import { quilt } from './quilt';
import { walk } from './basics';
import { hallOf, house, type Builder, type P2, type Street } from './plan';
import { addressed } from './addresses';
import { clear as cut, seatOnStreets, type Plot } from './plots';
import { Plotted, type Box } from './plotted';
import { shareOut } from './squares';
import { shiningWalls } from './shining-walls';
import { BAND, green, towerGrounds } from './tower-grounds';

const MILE = 6000;
/** Feet: how deep a terrace is with its yards, the strip along the wall, half an avenue. */
const DEEP = 88, QUAY = 300, AVENUE = 62;
/** Feet from one side street to the next: two rows of houses, and the street. */
const SPACE = 2 * DEEP + 34;

/** The shores at every thirty feet, since each house asks for them many times. */
const PER_MILE = 200, table = (edge: (z: number) => number) => { const at = Float64Array.from({ length: (SOUTH - NORTH) * PER_MILE + 3 }, (_, i) => edge(NORTH + i / PER_MILE)); return (z: number) => { const t = Math.min(at.length - 1.001, Math.max(0, (z - NORTH) * PER_MILE)), i = Math.floor(t); return at[i] + (at[i + 1] - at[i]) * (t - i); }; };
const EAST = table(east), WEST = table(west);
/** Is this inside the walls and outside the Grove and the Tower grounds? */
export function built(x: number, z: number): boolean {
  const X = x / MILE, Z = z / MILE, off = QUAY / MILE;
  return Z > NORTH + 0.06 && Z < SOUTH - 0.05 && X < EAST(Z) - off && X > WEST(Z) + off && !inGrounds(X, Z, (BAND + 72) / MILE) && !inGrove(X, Z, 1.035) && !inHarbour(X, Z, off);
}
/** The landmark's own buildings, as boxes in feet. */
const GREAT = [...TOWERS.map((t) => ({ x: t.x * MILE, z: t.z * MILE, turn: 0, w: t.w * 2.5, d: t.w * 2.5 })), ...SHELLS.map((s) => ({ x: s.x * MILE, z: s.z * MILE, turn: 0, w: 400, d: 400 }))];
/** Those within 400 feet, by where one stands. */
const NEAR = new Map<number, typeof GREAT>(), GRID = 600, cellOf = (x: number, z: number) => Math.floor(x / GRID) * 4096 + Math.floor(z / GRID);
for (const g of GREAT) for (let u = -2; u <= 2; u++) for (let v = -2; v <= 2; v++) { const k = cellOf(g.x + u * GRID, g.z + v * GRID), l = NEAR.get(k); if (l) l.push(g); else NEAR.set(k, [g]); }
const land = (x: number, z: number, more: number) => built(x, z) && (NEAR.get(cellOf(x, z)) ?? []).every((g) => Math.hypot(g.x - x, g.z - z) > g.w / 2 + more) && SQUARES.every((s) => Math.max(Math.abs(s.x * MILE - x), Math.abs(s.z * MILE - z)) > SQUARE_FT + more);
const clear = (x: number, z: number, more: number) => land(x, z, more) && !onStreet(x / MILE, z / MILE, (AVENUE + more) / MILE);

/** The great streets are laid with great paving blocks (TDR 30). That people on foot have smaller stones on both sides, up to the houses, is a guess. */
const BLOCKS = paving({ light: 0.74, kind: 'block', cut: Cut.White, rim: Rim.Kerb }), WALK = paving({ light: 0.734, kind: 'lattice', rim: Rim.Field });

/** What is tried for a row of houses, in shares of its width and its depth. */
const SIZES = [[1, 1], [1, 0.72], [0.6, 1], [0.6, 0.72], [0.34, 1], [0.34, 0.6]] as const;

export function* tarValon(b: Builder, kit: Kit, R: number, plots: Plot[]): Generator<void, { streets: Street[]; floored: typeof built; solid: typeof GREAT; markets: Market[] }> {
  // The great things first, so that no market is laid out on top of them.
  for (const g of GREAT) b.ground.take(g.x, g.z, g.w, g.d, 0);
  const avenues = STREETS.map(([ax, az, bx, bz]) => Array.from({ length: 33 }, (_, i): P2 => [(ax + ((bx - ax) * i) / 32) * MILE, (az + ((bz - az) * i) / 32) * MILE]));
  for (const pts of avenues) for (const [x, z, turn] of walk(pts, () => 60)) b.ground.take(x, z, 66, AVENUE * 2, turn);
  /** How the nearer shore runs there. */
  const shore = (x: number, z: number) => { const Z = z / MILE, side = x / MILE > (east(Z) + west(Z)) / 2 ? east : west; return Math.atan2(0.2, side(Z + 0.1) - side(Z - 0.1)); };
  const { streets, markets: fair } = yield* quilt(b, 5.2 * MILE, (x, z) => clear(x, z, -8), () => 0, {
    space: SPACE, bare: 0,
    turn: ([x, z], dice) => { const Z = z / MILE, inland = Math.min(1, Math.max(0, Math.min(east(Z) - x / MILE, x / MILE - west(Z)) / 1.1)); return shore(x, z) + (dice - 0.5) * Math.PI * (0.16 + 0.84 * inland); },
    market: (ring) => ring.every(([x, z]) => clear(x, z, 40)),
  });
  // The buildings that the books name take their ground on the streets before any terrace, clear of walls, avenues and gardens.
  const free = b.on({ ...b.set, blocked: (x, z) => !clear(x, z, 10) || fair.some((m) => toRing(m.ring, x, z) < 80) });
  yield* seatOnStreets(free, addressed({ id: 'tar-valon' }), { R, ok: (x, z) => clear(x, z, 60) }, streets, plots);
  const markets = shareOut(fair, [BRIDGES[1], BRIDGES[4]].map(({ gate: [x, z] }): P2 => [x * MILE, z * MILE]), [GROUNDS.x * MILE, GROUNDS.z * MILE]); // fish has a hall of its own here, the Great Fish Market
  for (const { ring, turn, sells } of markets) if (kit.dress && sells === 'cloth') { const q = boxOf(ring); hallOf(b, kit.dress, q.x, q.z, turn); }

  const stands = new Plotted<Box>();
  for (const g of [...GREAT, ...SQUARES.map((s) => ({ x: s.x * MILE, z: s.z * MILE, turn: 0, w: 2 * SQUARE_FT, d: 2 * SQUARE_FT }))]) stands.add(g);
  for (const pts of avenues) for (const [x, z, turn] of walk(pts, () => 200)) stands.add({ x, z, turn, w: 202, d: AVENUE * 2 });
  for (const p of plots) { stands.add(p); b.ground.take(p.x, p.z, p.w, p.d, p.turn); }
  // The streets take their ground before the first house, right to their ends.
  for (const { pts, width } of streets) {
    yield;
    for (const [x, z, turn] of walk(pts, () => 24)) b.ground.take(x, z, 30, width + 6, turn);
    for (const [[x, z], [u, v]] of [[pts[0], pts[1]], [pts[pts.length - 1], pts[pts.length - 2]]]) b.ground.take(x, z, 30, width + 6, Math.atan2(v - z, u - x));
  }
  const corners = [[-0.5, -0.5], [0, -0.5], [0.5, -0.5], [-0.5, 0], [0, 0], [0.5, 0], [-0.5, 0.5], [0, 0.5], [0.5, 0.5]] as const;
  const fits = ({ x, z, turn, w, d }: Box) => { const c = Math.cos(turn), s = Math.sin(turn); return b.ground.free(x, z, w, d * 0.96, turn) && !stands.under({ x, z, turn, w, d }).size && corners.every(([u, v]) => land(x + u * w * c - v * d * s, z + u * w * s + v * d * c, -4)); };
  // Along the avenues first, then the wider streets, and the lanes get what is left.
  const fronts = [...avenues.map((pts) => ({ width: AVENUE * 2, pts })), ...[...streets].sort((a, c) => c.width - a.width)];
  for (const { pts, width } of fronts) for (const side of [-1, 1]) {
    yield;
    const far = [0];
    for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    for (let from = 0, i = 1, w = 0; from < far[far.length - 1] - 34;) {
      w ||= b.between(120, 280);
      // Where streets bend or meet, a row is shorter or less deep. If none fits, the next begins a few steps on.
      const place = (wide: number, d: number): Box => {
        const mid = from + wide / 2;
        while (i > 1 && far[i - 1] > mid) i--;
        while (i < pts.length - 1 && far[i] < mid) i++;
        const [ax, az] = pts[i - 1], [bx, bz] = pts[i], t = (mid - far[i - 1]) / (far[i] - far[i - 1]), turn = Math.atan2(bz - az, bx - ax), off = side * (width / 2 + d / 2 + 3);
        return { x: ax + (bx - ax) * t - off * Math.sin(turn), z: az + (bz - az) * t + off * Math.cos(turn), turn: side < 0 ? turn : turn + Math.PI, w: wide, d };
      };
      let plot: Box | undefined;
      const least = place(34, DEEP / 2);
      if (b.ground.free(least.x, least.z, least.w, least.d, least.turn)) for (const [u, v] of SIZES) if (w * u >= 34 && from + w * u <= far[far.length - 1]) { const at = place(w * u, DEEP * v); if (fits(at)) { plot = at; break; } }
      if (!plot) { from += 16; continue; }
      from += plot.w + (b.rng() < 0.6 ? b.between(0, 2) : b.between(5, 12)); w = 0;
      const middle = Math.hypot(plot.x, plot.z - GROUNDS.z * MILE) / MILE, tall = Math.max(2, Math.min(4, Math.round(4.4 - middle * 0.7 + b.between(-0.9, 0.7) + (width > 60 ? 0.6 : 0))));
      stands.add(plot);
      house(b, kit, kit, plot.x, plot.z, plot.turn, plot.w, plot.d, tall);
    }
  }
  // The houses round a square stand back from it, and its stones go on to their doors.
  for (const s of SQUARES) b.lanes.push({ pts: [[s.x * MILE - SQUARE_FT - 70, s.z * MILE], [s.x * MILE + SQUARE_FT + 70, s.z * MILE]], width: 2 * SQUARE_FT + 140, way: Way.Paved, square: true, lonely: true, stone: WALK });
  // Some avenues of the plan end inside the Tower grounds. Here each stops under the paving that goes round them. Both its ends
  // have to lie on the city's ground, or nothing of it would be painted.
  for (const [ax, az, bx, bz] of STREETS) {
    const pts = Array.from({ length: 401 }, (_, i): P2 => [(ax + ((bx - ax) * i) / 400) * MILE, (az + ((bz - az) * i) / 400) * MILE]).filter(([x, z]) => built(x, z) && !inGrounds(x / MILE, z / MILE, BAND / 2 / MILE) && !inGrove(x / MILE, z / MILE));
    if (pts.length > 1) for (const [width, stone] of [[AVENUE * 2.6, WALK], [AVENUE * 1.5, BLOCKS]] as const) b.lanes.push({ pts: [pts[0], pts[pts.length - 1]], width, way: Way.Paved, stone, worn: true, ...(stone === WALK && { lonely: true }) });
  }
  yield* shiningWalls(b);
  yield* towerGrounds(b);
  return { streets: yield* cut(streets.map(({ pts, width }) => ({ pts, width, canal: false })), plots), floored: (x, z) => built(x, z) || green(x, z), solid: GREAT, markets };
}
