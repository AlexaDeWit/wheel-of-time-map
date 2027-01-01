// The vessels as shapes, whole, out of the parts of src/kits/ships. Plain numbers only, so that a worker can make them:
// making them takes long enough for the page to stop for a moment. Only the vessels are imported, not every kit.
import { Biome } from '../../contracts';
import { Raise, type Forms } from '../../kits/format';
import { Model } from '../../kits/model';
import { BROWN, CANVAS, GRAY, OAK, PAINT, PINE, TARRED, SEA, afloat, type Look } from '../../kits/ships/afloat';
import { gear } from '../../kits/ships/parts';
import { SHIPS, vessels } from '../../kits/ships/vessels';
import { SIZE, type Kind } from './kinds';

/** What one vessel is drawn from: its wood and paint, and its cloth, which has two sides. */
export interface Cut {
  at: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; shade: Float32Array<ArrayBuffer>;
  /** The biome whose colour dyes each corner. */
  dye: Uint8Array<ArrayBuffer>;
  /** Feet out from the rail for what is part of a sweep, else 0. */
  sweep: Float32Array<ArrayBuffer>;
  /** For cloth: the height of its yard or stay straight above, in feet, to which it is hauled up at anchor. */
  yard?: Float32Array<ArrayBuffer>;
}
export interface Cuts { kind: Kind; /** Rich and simple. */ hull: [Cut, Cut]; sails: [Cut, Cut] | null }

/** No book tells the colour of a hull, so these are ours, as in the gallery. */
const LOOKS: Record<Kind, Look> = {
  runner: { wood: TARRED, shade: 1.5, band: PAINT.red, sails: 'set', cloth: CANVAS, spars: PINE },
  spray: { wood: OAK, band: PAINT.blue, sails: 'set', cloth: CANVAS, spars: PINE },
  tub: { wood: BROWN, band: PAINT.green, sails: 'set', cloth: CANVAS, spars: PINE },
  barge: { wood: GRAY, shade: 1.1, oars: true },
  fisher: { wood: BROWN, shade: 1.05 },
  raker: { wood: TARRED, shade: 1.7, band: PAINT.white, sails: 'set' },
  skimmer: { wood: TARRED, shade: 1.5, band: PAINT.teal, sails: 'set' },
  soarer: { wood: OAK, band: PAINT.red, sails: 'set' },
  darter: { wood: OAK, band: PAINT.teal, sails: 'set' },
  squat: { wood: BROWN, band: PAINT.green, sails: 'set' },
};
/** Feet under the water at which a hull ends. What lies deeper is never seen, and would show through the water from afar. */
const KEEL = -1.2;

const POLE = 5.5; // feet
const FORMS: Forms = {
  ...vessels, 'poles-out': gear['poles-out'], 'net-out': gear['net-out'],
  /** What the lantern stands on. */
  pole: { size: [0.3, POLE, 0.3], stretch: 1, fine: (m) => m.beam([0, 0, 0], [0, POLE - 1, 0], 0.25, 0.25), plain: 'bare' },
};

/** For each corner of some sails, the top edge of its own sail above it. */
export function yardsOf(at: readonly number[]): Float32Array<ArrayBuffer> {
  const n = at.length / 3, root = Array.from({ length: n }, (_, i) => i), seen = new Map<string, number>(), out = new Float32Array(n);
  const find = (i: number): number => { while (root[i] !== i) i = root[i] = root[root[i]]; return i; };
  for (let i = 0; i < n; i++) {
    const key = [0, 1, 2].map((k) => Math.round(at[i * 3 + k] * 20)).join(), o = seen.get(key);
    if (o === undefined) seen.set(key, i); else root[find(i)] = find(o);
    if (i % 3) root[find(i)] = find(i - 1);
  }
  const sails = new Map<number, number[]>();
  for (let i = 0; i < n; i++) { const r = find(i); if (sails.has(r)) sails.get(r)!.push(i); else sails.set(r, [i]); }
  for (const sail of sails.values()) {
    const span = (k: number) => { let a = Infinity, b = -Infinity; for (const i of sail) { a = Math.min(a, at[i * 3 + k]); b = Math.max(b, at[i * 3 + k]); } return b - a; }, k = span(0) > span(2) ? 0 : 2, mid = sail.reduce((m, i) => m + at[i * 3 + k], 0) / sail.length; // along its foot
    for (const i of sail) {
      const u = mid + (at[i * 3 + k] - mid) * 0.84; // the foot is wider than the head, and its ends come up too
      let top = at[i * 3 + 1];
      for (const j of sail) { const e = j % 3 === 2 ? j - 2 : j + 1, a = at[j * 3 + k], b = at[e * 3 + k]; if (Math.min(a, b) <= u && u <= Math.max(a, b)) top = Math.max(top, a === b ? Math.max(at[j * 3 + 1], at[e * 3 + 1]) : at[j * 3 + 1] + ((at[e * 3 + 1] - at[j * 3 + 1]) * (u - a)) / (b - a)); }
      out[i] = top;
    }
  }
  return out;
}

export function cutsOf(kind: Kind): Cuts {
  const b = Raise.from('ships', FORMS, {}, 1), rail = SHIPS[kind].hull.beam / 2;
  const at = afloat(b, kind, 0, 0, 0, LOOKS[kind]);
  if (kind === 'fisher') at.put('poles-out', PINE, 1.5, 0.7, 0).put('net-out', `wall|${Biome.Steppe}`, 1.5, 0.2, 0, { shade: 1.1 });
  const [x, y] = SIZE[kind].lamp;
  at.put('pole', PINE, x, y - POLE, 0);
  const cut = (cloth: boolean, rich: boolean): Cut => {
    const at: number[] = [], shade: number[] = [], dye: number[] = [], sweep: number[] = [];
    for (const p of b.parts) {
      const [role, biome] = p.mat.split('|');
      if ((role === 'sail') !== cloth) continue;
      const form = FORMS[p.shape.slice('ships:'.length)], m = new Model();
      if (rich) form.fine(m); else if (form.plain !== 'bare') form.plain(m);
      for (let i = 0; i < m.pos.length; i += 3) {
        at.push(m.pos[i], Math.max(KEEL, m.pos[i + 1] + p.up - SEA), m.pos[i + 2]);
        shade.push(m.shade[i / 3] * p.shade); dye.push(biome === undefined ? Biome.Hills : Number(biome));
        sweep.push(p.shape.endsWith('-oars') ? Math.abs(m.pos[i + 2]) - rail : 0);
      }
    }
    const normal = new Float32Array(at.length);
    for (let i = 0; i < at.length; i += 9) {
      const [ux, uy, uz, vx, vy, vz] = [3, 4, 5, 6, 7, 8].map((k) => at[i + k] - at[i + (k % 3)]);
      const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, n = Math.hypot(x, y, z) || 1;
      for (let k = 0; k < 9; k += 3) { normal[i + k] = x / n; normal[i + k + 1] = y / n; normal[i + k + 2] = z / n; }
    }
    return { at: new Float32Array(at), normal, shade: new Float32Array(shade), dye: new Uint8Array(dye), sweep: new Float32Array(sweep), ...(cloth && { yard: yardsOf(at) }) };
  };
  return { kind, hull: [cut(false, true), cut(false, false)], sails: LOOKS[kind].sails ? [cut(true, true), cut(true, false)] : null };
}
