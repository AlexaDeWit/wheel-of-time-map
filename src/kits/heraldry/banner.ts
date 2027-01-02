// Turns the drawings in arms.ts into parts that every kit has: a flag in the wind, a banner down a wall, and each charge alone as a relief.
import type { Dye } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import type { Form, Forms, How, Raise } from '../format';
import { Model, type V } from '../model';
import { ARMS, armsOf, type Bearer, type Layer } from './arms';
import { flats, INK, moved, side, type Drawing, type Flat, type P, type Shape } from './draw';

/** Real proportions of a flag and of a banner that hangs, in feet. */
const FLAG = [18, 12] as const, HUNG = [8, 15] as const;
/** From one sheet of cloth to the next, and from one shape of a drawing to the next. */
const SHEET = 0.05, LEVEL = 0.012;
const flagOf = (id: Bearer) => armsOf(id).size ?? FLAG;

/** A dye's shapes, each with how far it lies over the cloth. Everything of one dye in one part: then it is drawn in one go. */
function sheets(layers: readonly Layer[], dye: Dye, gap: number, rich: boolean): (Flat & { up: number })[] {
  const out: (Flat & { up: number })[] = [];
  let up = 0;
  for (const [is, shapes] of layers) {
    if (is === dye) for (const f of flats(shapes, gap, rich)) out.push({ ...f, tone: dye === 'black' && f.tone < 0.5 ? 5 : f.tone, up: up + f.level * LEVEL });
    up += SHEET + shapes.length * LEVEL;
  }
  return out;
}
const dyesOf = (layers: readonly Layer[]): Dye[] => [...new Set(layers.map(([d]) => d))];
/** Puts a drawing on cloth, its outlines within `gap` feet. */
type Draw = (m: Model, rich: boolean, gap: number) => void;
/** How cloth w wide lies in the wind: folds that grow away from the staff, and a fly that sinks a little. */
const blown = (w: number) => (x: number, y: number): V => { const t = x / w; return [x, y - 0.045 * w * t * t, 0.045 * w * Math.min(1, t * 1.6) * Math.sin(t * 7.4)]; };
function flag(layers: readonly Layer[], dye: Dye, w: number, folds = 0, lift = 1): Draw {
  return (m, rich, gap) => {
    const n = folds || (rich ? 8 : 3), at = blown(w);
    for (const f of sheets(layers, dye, gap, rich)) {
      const xs = f.corners.map((p) => p[0]), a = Math.max(0, Math.floor((Math.min(...xs) / w) * n + 1e-6)), b = Math.min(n, Math.ceil((Math.max(...xs) / w) * n - 1e-6));
      for (let i = a; i < b; i++) { // cut at the folds, so that what is sewn on bends just as the cloth does
        const p = b - a < 2 ? f.corners : side(side(f.corners, (i * w) / n, true), ((i + 1) * w) / n, false);
        const bend = ([x, y]: P, s: number): V => { const k = (x / w) * n - i, [x0, y0, z0] = at((i * w) / n, y), [x1, y1, z1] = at(((i + 1) * w) / n, y); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k + s * (0.03 + f.up) * lift]; };
        m.at(f.tone * (rich ? 1 + 0.05 * Math.sin(i * 2.1) : 1));
        for (let j = 1; j < p.length - 1; j++) m.tri(bend(p[0], 1), bend(p[j], 1), bend(p[j + 1], 1)).tri(bend(p[0], -1), bend(p[j + 1], -1), bend(p[j], -1));
      }
    }
  };
}
const flatly = (draw: (rich: boolean, gap: number) => (Flat & { up: number })[]): Draw => (m, rich, gap) => { for (const { corners: p, tone, up } of draw(rich, gap)) { m.at(tone); for (let j = 1; j < p.length - 1; j++) m.tri([...p[0], 0.05 + up], [...p[j], 0.05 + up], [...p[j + 1], 0.05 + up]); } };
/** How bright it is on the whole, by area. */
const mean = ({ pos, shade }: Model): number => { let sum = 0, all = 0; for (let i = 0; i < pos.length; i += 9) { const a = Math.abs((pos[i + 3] - pos[i]) * (pos[i + 7] - pos[i + 1]) - (pos[i + 6] - pos[i]) * (pos[i + 4] - pos[i + 1])); sum += a * shade[i / 3]; all += a; } return all ? sum / all : 1; };
const drawn = (draw: Draw, rich: boolean, gap: number, most: number): Model => { for (let g = gap; ; g *= 1.25) { const m = new Model(); draw(m, rich, g); if (m.triangles <= most || g > gap * 60) return m; } };
/** A form from a drawing. Each outline is as fine as the allowance of triangles lets it be, and from afar it keeps the brightness that its dark lines give it. */
function form(size: Form['size'], draw: Draw, [near, far]: readonly [number, number], keep: number, stretch: Form['stretch'] = 4, most = 2500): Form {
  let made: readonly [Model, Model] | undefined;
  const make = () => made ??= (() => { const fine = drawn(draw, true, near, most), plain = drawn(draw, false, far, Math.max(90, Math.floor(fine.triangles / 8))), k = mean(fine) / mean(plain); plain.shade.forEach((v, i) => { plain.shade[i] = v * k; }); return [fine, plain] as const; })();
  const lay = (m: Model, which: 0 | 1) => { const { pos, shade } = make()[which]; for (const v of pos) m.pos.push(v); for (const v of shade) m.shade.push(v); };
  return { size, stretch, keep, fine: (m) => lay(m, 0), plain: (m) => lay(m, 1) };
}
/** How wide and high a drawing is, with its lower left corner at nothing and its middle at x = 0. */
function trimmed(d: Drawing): { shapes: Shape[]; w: number; h: number } {
  const all = d.flatMap((f) => f.at), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  return { shapes: moved(d, 1, -(x0 + x1) / 2, -y0), w: x1 - x0, h: y1 - y0 };
}

const bearers = Object.keys(ARMS) as Bearer[];
// All the dyes of one banner have the same `keep`, more than any fold differs. So they all turn plain at one moment, and never cut through each other.
/** A staff with a round top. */
const staff = (m: Model, rich: boolean) => m.lathe([[0.42, 0], [0.28, 33], [0.62, 33.3], [0.5, 34]], rich ? 7 : 4, [1, 1.4, 1.5]);
/** What a banner hangs from: a pole through the top of the cloth, on two arms that go back into the wall. y = 0.3 is its middle. */
const rod = (m: Model, rich: boolean) => { const r = HUNG[0] / 2; m.at(0.9).beam([-r - 0.4, 0.3, 0.06], [r + 0.4, 0.3, 0.06], 0.24, 0.24, rich); for (const x of [-r - 0.2, r + 0.2]) { m.at(0.7).beam([x, 0.3, 0.1], [x, 0.3, -2.3], 0.18, 0.18, false); if (rich) m.at(1.2).box(x - 0.24, 0.06, -0.14, x + 0.24, 0.54, 0.26); } };
export const banners: Forms = { 'banner-staff': { size: [1.2, 34, 1.2], stretch: 3, keep: 0.4, fine: (m) => staff(m, true), plain: (m) => staff(m, false) }, 'banner-rod': { size: [HUNG[0] + 1, 0.6, 2.6], stretch: [4, 2, 2], keep: 0.4, fine: (m) => rod(m, true), plain: (m) => rod(m, false) }, ...Object.fromEntries(bearers.flatMap((id) => {
  const arms = armsOf(id), [w, h] = flagOf(id), fly = arms.layers(w, h), hang = arms.layers(...HUNG), alone = trimmed(arms.charge);
  return [
    ...dyesOf(fly).map((d) => [`banner-${id}-${d}`, form([w, h, 2], flag(fly, d, w), [0.03, 0.09], 1.5)] as const),
    ...dyesOf(hang).map((d) => [`banner-hung-${id}-${d}`, form([...HUNG, 0.6], flatly((r, g) => sheets(hang, d, g, r).map((f) => ({ ...f, corners: f.corners.map(([x, y]): P => [x - HUNG[0] / 2, y]) }))), [0.02, 0.06], 0.5, 4, arms.light ? 900 : 1600)] as const),
    [`charge-${id}`, form([alone.w, alone.h, 0.6], flatly((r, g) => flats(alone.shapes, g, r).map((f) => ({ ...f, up: f.level * LEVEL }))), [0.03, 0.08], 0.3, 6)] as const,
  ];
})) };

/** The same cut from thin board for a sign, `high` feet high, its foot at (x, y). For a part of one's own. */
export function board(d: Drawing, high: number, x = 0, y = 0): Form {
  const { shapes, h } = trimmed(d), k = high / h;
  return form([2.6, 2.2, 0.2], flatly((r, g) => flats(moved(shapes, k, x, y), g, r).map((f) => ({ ...f, up: f.level * 0.004 }))), [0.012, 0.04], 0.3, 1.2);
}
/** A drawing in feet, cast in metal: each shape stands `proud` feet out from the one below it, with sides that go back to the wall, or without them if `flat`. `size` is that of the drawing, from y = 0 and with its middle at x = 0. */
export function cast(d: Drawing, [w, h]: P, { proud = 0.05, flat = false } = {}): Form {
  const face = flatly((r, g) => flats(d, g, r).map((f) => ({ ...f, up: f.level * proud })));
  return form([w, h, 0.05 + d.length * proud], (m, rich, gap) => {
    face(m, rich, gap); if (!rich || flat) return;
    for (const { corners: [, a, b], tone, level } of flats(d, gap, true)) if (tone === INK) { const z = 0.05 + level * proud; m.at(0.6).quad([...a, 0], [...b, 0], [...b, z], [...a, z]); } // the dark line is a shape's outermost edge
  }, [0.02, 0.06], 1, 1.4);
}
/** A flag from a staff at (x, y, z), y being its foot. It streams along +x, `high` feet from edge to edge. The staff is yours to put up, unless you ask for one: then (x, y, z) is its foot, `staff` feet below its top. */
export function fly(b: Raise, who: Bearer, x: number, y: number, z: number, high = 12, { turn = 0, seen = 0, staff, of = 'wood', when }: Pick<How, 'turn' | 'seen' | 'when'> & { staff?: number; of?: Mat } = {}): void {
  const [w, h] = flagOf(who), k = high / h, thick = 0.075 * high;
  if (staff) { b.put('banner-staff', of, x, y - 0.8, z, { size: [thick, staff + 0.8, thick], seen: 0 }); y += staff * 0.97 - high; }
  for (const d of dyesOf(armsOf(who).layers(w, h))) b.put(`banner-${who}-${d}`, `sail|${d}`, x, y, z, { size: [w * k, high, 2 * k], turn, seen, when });
}
/** A banner down a wall, its foot at (x, y), `high` feet long and a little over half as wide. */
export function hang(wall: Raise, who: Bearer, x: number, y: number, z: number, high: number, seen = 4, when?: string): void {
  const k = high / HUNG[1];
  for (const d of dyesOf(armsOf(who).layers(...HUNG))) wall.put(`banner-hung-${who}-${d}`, `sail|${d}`, x, y, z + 0.25, { size: [HUNG[0] * k, high, 0.6], seen, when });
  wall.put('banner-rod', 'wood', x, y + high - 0.4, z + 0.25, { size: [(HUNG[0] + 1) * k, undefined, undefined], seen, when });
}
/** A flag as bare triangles for a model of its own, by dye: its staff at x = 0, its foot at y = 0, `high` feet from edge to edge. Made to be seen from miles off, so its sheets lie further apart. */
export function cloths(who: Bearer, high: number, near: boolean): { dye: Dye; at: Float32Array }[] {
  const [w, h] = flagOf(who), layers = armsOf(who).layers(w, h), k = high / h;
  return dyesOf(layers).map((dye) => { const m = new Model(); flag(layers, dye, w, near ? 8 : 3, 5)(m, false, near ? 0.05 : 0.3); return { dye, at: Float32Array.from(m.pos, (v) => v * k) }; });
}
/** Only what the banner shows, carved or cast, `high` feet high. Its foot is at (x, y). */
export function carve(wall: Raise, who: Bearer, mat: Mat, x: number, y: number, z: number, high: number, how: Omit<How, 'size'> = {}): void {
  const [w, h] = banners[`charge-${who}`].size;
  wall.put(`charge-${who}`, mat, x, y, z, { ...how, size: [(w * high) / h, high, 0.6] });
}
