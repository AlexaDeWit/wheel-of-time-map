// Leads roads to the great bridges. A landmark's bridge stands where the landmark puts it, so a road to a town behind
// one has to go to the bridge's own end, straight over it, and on. See docs/WORLD.md, "Roads".
import { FEET_PER_MILE, type Line, type World, type XY } from '../../src/contracts';
import { isleBridges } from '../../src/core/isles';
import { padsOf } from '../../src/core/pads';
import type { PlacedLandmark } from '../../src/landmarks/kit';
import { standAt } from '../../src/layers/landmarks/place';

/** A bridge: its end on the land outside and the one on the side of `town`, with the place at the outer end if it has one. */
export interface Bridge { outer: XY; inner: XY; town: XY; village?: XY }
/** A point that a road goes through. `over`: it comes there straight, as over a bridge and on through the gate. */
export interface Stop { at: XY; over?: true }

const models = import.meta.glob<{ default: PlacedLandmark }>('../../src/landmarks/*/index.ts', { eager: true });

export function bridgesOf(world: World): Bridge[] {
  const out: Bridge[] = [], lap = world.meta.xMax - world.meta.xMin, rivers = world.lines.filter((l) => l.type === 'river');
  const at = (id?: string) => world.places.find((p) => p.id === id)?.pos;
  for (const pad of padsOf(world).values()) for (const { outer, inner, town, village } of pad.bridges ?? []) out.push({ outer, inner, town, village: at(village) });
  out.push(...isleBridges(world));
  for (const place of world.places) {
    const model = place.landmark && models[`../../src/landmarks/${place.landmark}/index.ts`]?.default;
    if (!model || model.river !== 'span') continue;
    const { pos, turn, grow } = standAt(model, place.pos, rivers, lap), half = ((model.levelOverFt ?? model.sizeFt / 2) * grow) / FEET_PER_MILE;
    const end = (s: number): XY => [pos[0] + s * half * Math.cos(turn), pos[1] + s * half * Math.sin(turn)];
    out.push({ outer: end(-1), inner: end(1), town: place.pos });
  }
  return out;
}

const far = (a: XY, b: XY) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** The given points of a road, with the bridges on its way put in. */
export function through(points: readonly XY[], bridges: readonly Bridge[]): Stop[] {
  const out: Stop[] = points.map((at) => ({ at }));
  for (const town of new Set(bridges.map((b) => b.town))) {
    const here = bridges.filter((b) => b.town === town), n = out.findIndex(({ at }) => far(at, town) < 0.05);
    /** The bridge that is the shorter way in from a point, if one comes from the other side of its water. */
    const from = (p?: Stop) => p && here.filter((b) => far(p.at, b.outer) < far(p.at, b.inner)).sort((a, b) => far(p.at, a.outer) - far(p.at, b.outer))[0];
    if (n >= 0) {
      const after = from(out[n + 1]), into = from(out[n - 1]);
      if (after) out.splice(n + 1, 0, ...way(after).reverse().map((at): Stop => ({ at, over: true })));
      if (into) out[n].over = true;
      if (into) out.splice(n, 0, ...way(into).map((at, i): Stop => (i ? { at, over: true } : { at })));
    } else for (const b of here) if (b.village) {
      // A road to the village at a bridge goes on to the bridge.
      if (far(out.at(-1)!.at, b.village) < 0.05) out.push({ at: before(b), over: true }, { at: b.outer, over: true }, { at: b.inner, over: true });
      else if (far(out[0].at, b.village) < 0.05) { out[0].over = true; out.unshift({ at: b.inner }, { at: b.outer, over: true }, { at: before(b), over: true }); }
    }
  }
  return out.filter((s, i) => !i || far(s.at, out[i - 1].at) > 0.02);
}
/** From the outside in. A road comes onto a bridge along the bridge's own line. */
const way = (b: Bridge): XY[] => [...(b.village ? [b.village] : []), before(b), b.outer, b.inner];
const before = ({ outer, inner }: Bridge): XY => { const long = far(outer, inner); return [outer[0] + ((outer[0] - inner[0]) / long) * 0.06, outer[1] + ((outer[1] - inner[1]) / long) * 0.06]; };
/** Is this point one that `through` adds? */
export const isOn = (b: Bridge, p: XY) => [b.outer, b.inner, before(b)].some((q) => far(p, q) < 1e-6);

/** Short roads from the villages that no road reaches to their bridges. Ours, as the books only say that the villages stand there. */
export function lanes(bridges: readonly Bridge[], roads: readonly (readonly XY[])[], places: World['places']): Line[] {
  return bridges.flatMap((b) => {
    const { village } = b, place = village && places.find((p) => p.pos === village);
    if (!village || !place || roads.some((r) => r.some((p) => far(p, village) < 0.05))) return [];
    // It begins a little way behind the village, so that the village has a street.
    const long = far(village, b.outer) || 1, back: XY = [village[0] + ((village[0] - b.outer[0]) / long) * 0.35, village[1] + ((village[1] - b.outer[1]) / long) * 0.35];
    return [{ id: `${place.id}-bridge-road`, name: '', type: 'road', importance: 5, confidence: 'low', stated: false, src: [], look: 'The road from the village to its bridge. That it runs just here is a guess.', points: [back, village].map(([x, y]) => [x, y, 0, 0.005]) } satisfies Line];
  });
}
