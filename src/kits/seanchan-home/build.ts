// Ways to put Seanchan parts together. See parts.ts.
import { EAVES } from '../../layers/settlements/plan';
import type { Mat } from '../../layers/settlements/kits';
import { EAVE, SAG, type Plot, type Raise, type Say } from '../format';
import type { HistorySource } from '../../contracts';
import { corners } from '../tear/build';
import { BLACK, GOLD, GRAY, OAK, PALE, RED, STONE, sheen, type Paint } from './stuffs';

export type Side = 'front' | 'back' | 'left' | 'right';
export type Walls = Record<Side, Raise>;
export const SIDES: readonly Side[] = ['front', 'back', 'left', 'right'];
type How = NonNullable<Parameters<Raise['put']>[5]>;
/** Puts a part in a paint. */
export const lay = (b: Raise, part: string, [mat, tone]: Paint, x: number, y: number, z: number, { shade = 1, ...how }: How = {}) => b.put(part, mat, x, y, z, { ...how, shade: tone * shade });
export const spread = (many: number, wide: number) => Array.from({ length: many }, (_, i) => ((i + 0.5) / many - 0.5) * wide);
export const along = (k: Side, w: number, deep: number) => (k === 'front' || k === 'back' ? w : deep);
/** Bays over a length, in a paint. */
export const bays = (wall: Raise, part: string, [mat, tone]: Paint, long: number, y: number, { shade = 1, ...how }: Parameters<Raise['bays']>[4] = {}) => wall.bays(part, mat, long, y, { ...how, shade: tone * shade });

export interface Top { w: number; deep: number; rise: number; up: number }
const SIZES = { plates: [40, 17, 32], 'plates-mid': [72, 20, 42], 'plates-great': [120, 34, 76], 'plates-long': [125, 17, 29], 'plates-hall': [210, 42, 96], 'plates-vast': [260, 74, 160] } as const;
/** The roof whose own size is nearest. */
const roofFor = ({ w, deep, rise }: Top) => { const off = (k: keyof typeof SIZES) => Math.max(...[w * EAVES, rise, deep].map((v, i) => Math.abs(Math.log(v / SIZES[k][i])))); return (Object.keys(SIZES) as (keyof typeof SIZES)[]).reduce((a, c) => (off(c) < off(a) ? c : a)); };
/** A hip roof of plates, its corners bent up and a plume at each end of its ridge. */
export function plated(b: Raise, t: Top, mat: Mat, { as, big = roofFor(t) }: { as?: 'roof'; big?: string } = {}) {
  b.hip(big, mat, { ...t, as, shade: sheen(mat) });
  if (t.w <= 62) corners(b, t, mat, sheen(mat)); else plumes(b, t);
}
/** Gilded plumes at the ends of a great ridge. Three stand there for the High Blood, and more only over the Empress. */
export function plumes(b: Raise, { w, rise, up }: Top, many = 1, k = Math.min(3, 1 + w / 130), paint: Paint = GOLD) {
  const x = 0.2 * EAVES * w;
  for (const s of [-1, 1]) for (let i = 0; i < many; i++) lay(b, 'finial', paint, s * (x - i * 3.4 * k), up + rise - 0.3, 0, { size: [0.9 * k, 6.4 * k, 4 * k], turn: -s * (Math.PI / 2), seen: 3 });
}
/** A pitched roof, for houses that share one. */
export function rowRoof(b: Raise, t: Top, mat: Mat, walls: Mat, { as, place = 'alone' }: { as?: 'roof'; place?: Plot['place'] } = {}) {
  const { w, deep, rise, up } = t, drop = rise * (1 + SAG), share = Math.min(0.4, 5.6 / drop), out = (deep * EAVE) / 2, shade = sheen(mat);
  b.roof('plates-row', mat, { ...t, as, place, shade }).gables(walls, { ...t, as });
  for (const s of [1, -1]) if (place === 'alone' || place === (s > 0 ? 'right' : 'left')) {
    for (const z of [1, -1]) b.put('horn', mat, s * (w / 2 + 0.1), up - SAG * rise, z * out * (1 - share), { size: [1.3, drop * share, out * share], turn: z > 0 ? 0 : Math.PI, shade });
    b.put('finial', mat, s * (w / 2 - 0.8), up + rise, 0, { turn: -s * (Math.PI / 2), shade, size: [0.9, 5, 3.2] });
  }
}
/** A low eave all round walls w by deep, its lower edge at y, `out` wide and `high` up the wall. */
export function skirt(b: Raise, w: number, deep: number, y: number, out: number, high: number, mat: Mat, { great = false, shade = sheen(mat) } = {}) {
  const name = great ? 'skirt-great' : 'skirt', s = b.walls(w, deep);
  for (const k of SIDES) s[k].bays(name, mat, along(k, w, deep), y, { size: [undefined, high, out], shade, seen: 0 });
  [[1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI], [1, -1, -Math.PI / 2]].forEach(([x, z, turn]) => b.put(`${name}-corner`, mat, (x * w) / 2, y, (z * deep) / 2, { size: [out, high, out], turn, shade, seen: 0 }));
}
/** A low roof over a walk or a wing, long along x. */
export function lowRoof(b: Raise, { w, deep, rise, up }: Top, mat: Mat, name: 'plates-low' | 'plates-wing' = 'plates-low', walls: Mat = 'whitestone') {
  b.roof(name, mat, { w, deep, rise, up, shade: sheen(mat) }).gables(walls, { w, deep, rise, up });
}
/** A walk under plates from a to b, open on both sides. Returns its frame, x along it. */
export function walk(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], roof: Mat, { high = 15, deep = 15, paint = RED as Paint } = {}) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax));
  bays(at, 'arcade', paint, long, 0, { size: [undefined, high, deep], seen: 0 }); lowRoof(at, { w: long, deep: deep + 1, rise: deep * 0.38, up: high }, roof); return at;
}
/** A wall round a court, from a to b, under its own little roof. */
export function courtWall(b: Raise, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number], high: number, roof: Mat, thick = 3) {
  const long = Math.hypot(bx - ax, bz - az), at = b.from((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(bz - az, bx - ax)), k = Math.max(1, thick / 3.4);
  lay(at, 'block', ['whitestone', 1], 0, 0, 0, { size: [long, high, thick], seen: 0 }); at.bays('wall-cap', roof, long, high - 0.1, { size: [undefined, Math.min(5, 3.4 * k), 6 * k], shade: sheen(roof), seen: 0 });
  for (const s of [0, Math.PI]) bays(at.from(0, 0, 0, s), 'plinth', GRAY, long, 0, { z: thick / 2, size: [undefined, 2, undefined], seen: 4 }); return at;
}
/** A standing screen with what is painted on it. */
export function screen(b: Raise, x: number, z: number, turn: number, paint: Paint, show: 'birds' | 'blooms', ink: Paint, k = 1) {
  const size = [16 * k, 8 * k, undefined] as const, at = b.from(x, 0, z, turn); lay(at, 'screen', paint, 0, 0, 0, { size, seen: 2 }); lay(at, `screen-${show}`, ink, 0, 0, 0, { size, seen: 1.5 });
}
/** A wall one can see through: boxes round its openings. Its outer face is at z = 0. */
export function pierced(wall: Raise, long: number, high: number, thick: number, holes: readonly { x: number; w: number; y: number; h: number }[], paint: Paint) {
  let x = -long / 2; const box = (a: number, c: number, y0: number, y1: number) => { if (c - a > 0.05 && y1 - y0 > 0.05) lay(wall, 'box', paint, (a + c) / 2, y0, -thick / 2, { size: [c - a, y1 - y0, thick], seen: 0 }); };
  for (const o of holes) { box(x, o.x - o.w / 2, 0, high); box(o.x - o.w / 2, o.x + o.w / 2, 0, o.y); box(o.x - o.w / 2, o.x + o.w / 2, o.y + o.h, high); x = o.x + o.w / 2; } box(x, long / 2, 0, high);
}
export const lamp = (b: Raise, x: number, z: number, light: Mat, k = 1, y = 0) => { lay(b, 'stone-lamp', STONE, x, y, z, { size: [3.8 * k, 8.1 * k, 3.8 * k], seen: 3 }); b.put('box', light, x, y + 4.75 * k, z, { size: [1.5 * k, 1.5 * k, 1.5 * k], seen: 1 }); };
/** Storeys of a great front: lacquered frames over paper lattices. */
export function fronts(wall: Raise, long: number, y: number, high: number, paint: Paint, lights: Paint, lattice = true) { if (lattice) bays(wall, 'great-lattice', lights, long, y, { size: [undefined, high, undefined], seen: 6 }); bays(wall, 'great-frame', paint, long, y, { size: [undefined, high, undefined], seen: 0 }); }
export { BLACK, GOLD, GRAY, OAK, PALE, RED, STONE };

export const HEIAN: HistorySource = { work: 'JAANUS, “shinden-zukuri”', url: 'https://projects.mcah.columbia.edu/jaanus/record/shindenzukuri', note: 'Read for the houses of court nobles in old Kyoto: open halls that folding screens divide afresh for each occasion, covered walks that join the halls, and a pond before them.' };
export const TOPKAPI: HistorySource = { work: 'Madain Project, “Architecture of Topkapi Palace”', url: 'https://madainproject.com/architecture_of_topkapi_palace', note: 'Read for a palace as a line of courts, each behind a gate that fewer people may pass, with the ruler’s own court innermost.' };
export const COURTYARD: HistorySource = { work: 'A Visual Sourcebook of Chinese Civilization, “House Architecture”', url: 'https://depts.washington.edu/chinaciv/home/3intrhme.htm', note: 'Read for houses that show the street a blank wall and one gate, with a screen wall inside it so that no passer-by sees in, and servants’ rooms nearest the gate.' };
export const BOOK = {
  none: { what: 'The books never describe a street or a house in Seanchan, so the whole look is ours, built out from what its people do and make.', basis: 'guess', why: 'One short passage crosses the homeland (ToM 1). It shows black fortresses, burned docks and smoldering towns, and describes no street or house.' },
  screens: { what: 'Folding screens painted with birds and flowers stand in otherwise bare rooms.', basis: 'inferred', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 34 }, { book: 'TSR', ch: 1 }], why: 'This is how nobles furnish the houses they take over abroad. We suppose they live so at home.' },
  lacquer: { what: 'Posts, rails and doors shine with lacquer.', basis: 'guess', why: 'Trays, nails and armor are lacquered (TGH 29, TPoD 23 and 24), and so is a stand in Tuon’s cabin (WH 14). Houses are not told of.' },
} satisfies Record<string, Say>;
export const FILL = {
  plates: { what: 'Roofs are laid in wide overlapping plates, and a plume stands at each end of the ridge.', basis: 'guess', why: 'They echo the army’s armor of overlapping plates and the thin plumes on its helmets.' },
  lattice: { what: 'Windows are paper behind a lattice like an insect’s wing.', basis: 'guess', why: 'Their helmets look like the heads of huge insects, so the pattern seemed theirs.' },
  rank: { what: 'How many plumes and eaves a roof has shows its owner’s rank.', basis: 'guess', why: 'In Seanchan shaved scalps and lacquered nails show rank exactly (TPoD 24, WH 14). That roofs do too is our invention.' },
  vent: { what: 'Smoke leaves by a vent on the ridge, and there are no chimneys.', basis: 'guess', why: 'The army’s command tent lets its smoke out through vents along the peak (KoD 34).' },
} satisfies Record<string, Say>;
