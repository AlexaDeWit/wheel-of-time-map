// Finds a place to stand in a town's streets. Pure, like plan.ts. Feet from the town's centre.
import { Use, walk, type P2, type Town } from './plan';

const CLEAR = 15;
type Solid = { x: number; z: number; turn: number; w: number; d: number };
/** How far a point is from an upright box, seen from above. 0 inside it. */
function gap(x: number, z: number, b: Solid): number {
  const c = Math.cos(b.turn), s = Math.sin(b.turn), dx = x - b.x, dz = z - b.z;
  return Math.hypot(Math.max(0, Math.abs(dx * c + dz * s) - b.w / 2), Math.max(0, Math.abs(dz * c - dx * s) - b.d / 2));
}

/** The open point of a street nearest to (x, z), and the direction to look in: 0 east, a quarter turn south. */
export function spotIn(town: Town, x: number, z: number): { x: number; z: number; look: number } | null {
  const facing = (px: number, pz: number, turn: number) => (px * Math.cos(turn) + pz * Math.sin(turn) > 0 ? turn + Math.PI : turn);
  if (town.stand) { const [sx, sz] = town.stand; return { x: sx, z: sz, look: Math.atan2(-sz, -sx) }; }
  const open: { p: P2; turn: number; far: number }[] = [];
  for (const st of town.streets) if (!st.canal) for (const [px, pz, turn] of walk(st.pts, () => 40)) if (!town.blocked(px, pz)) open.push({ p: [px, pz], turn, far: Math.hypot(px - x, pz - z) - (st.width > 30 ? 120 : 0) }); // a main street is worth a few steps
  open.sort((a, b) => a.far - b.far);
  const solid: Solid[] = [...town.homes, ...town.parts.filter((p) => (p.use === Use.Mark || p.use === Use.Wall) && p.up < 20)];
  for (const { p: [px, pz], turn } of open.slice(0, 400)) {
    if (solid.every((b) => (Math.abs(b.x - px) > 600 && Math.abs(b.z - pz) > 600) || gap(px, pz, b) >= CLEAR)) return { x: px, z: pz, look: facing(px, pz, turn) };
  }
  return null;
}
