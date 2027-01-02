// The signal towers of the Borderlands, as places without a name: nobody in the books names them, so the map has no label, card or
// search result for one. tools/signals has looked for their hills. Only numbers: the page reads this before any plan or kit.
import type { Place, XY } from '../../contracts';
import { at, type When } from '../../story/when';
import { hashText } from './random';
import chains from './signal-towers.json';

export type Land = 'saldaea' | 'kandor' | 'arafel' | 'shienar';
/** A tower in a line, or a fortress that the line passes through (`named`). */
export interface Post { id: string; land: Land; pos: XY; /** Radians that its mirror's frame is turned by, so that it looks along the line. */ turn: number; /** When it falls silent for good. */ falls: When; named?: string }
/** Posts in the order in which they can speak to each other. */
export interface Line { id: string; posts: Post[] }

const NEVER = Infinity, CULTURE: Record<Land, string> = { saldaea: 'saldaean', kandor: 'kandori', arafel: 'arafellin', shienar: 'shienaran' };
/** Rena and Farmay stop answering Heeth Tower (ToM prologue). Then the towers on the Blight go silent one at a time (ToM 27), and by
 *  the end of that book those on the border of Kandor have fallen (ToM epilogue). Kandor burns at AMoL 9, and Shienar is given up at AMoL 13. Which goes first, that
 *  Saldaea and Arafel have lost all of theirs by then too, and that the lines to Maradon and Shol Arbela hold out, is ours. */
function fallOf(chain: string, land: Land, id: string, named?: string): When {
  if (named === 'rena-tower' || named === 'farmay-tower') return at('ToM', 'prologue');
  if (land === 'shienar') return at('AMoL', 13);
  if (chain.startsWith('border')) return named || hashText(id) % 3 ? at('ToM', 'epilogue') : at('ToM', 27);
  return land === 'kandor' ? at('AMoL', 9) : NEVER;
}
const lines = Object.entries(chains as unknown as Record<string, { land: Land; at: [number, number, string?][] }>).map(([chain, { land, at: list }]): Line => ({
  id: chain,
  posts: list.map(([x, y, is], i) => {
    const [ax, ay] = list[Math.max(0, i - 1)], [bx, by] = list[Math.min(list.length - 1, i + 1)], d = bx < ax ? -1 : 1, id = `signal-tower/${chain}/${i}`;
    return { id, land, pos: [x, y], turn: Math.atan2(-(by - ay) * d, (bx - ax) * d), falls: fallOf(chain, land, id, is), ...(is && { named: is }) };
  }),
}));
/** The whole line along the Blight, from the west of Saldaea to the Spine, and those that go inland. */
export const LINES: readonly Line[] = [{ id: 'border', posts: lines.filter((l) => l.id.startsWith('border')).flatMap((l) => l.posts).sort((a, b) => a.pos[0] - b.pos[0]) }, ...lines.filter((l) => !l.id.startsWith('border'))];
// Where a line sets out from a tower on the Blight, or from Heeth Tower, that is one and the same.
for (const l of LINES.slice(1)) { const from = l.posts[0], same = LINES[0].posts.find((p) => p.pos[0] === from.pos[0] && p.pos[1] === from.pos[1]); if (same) from.falls = same.falls; }
/** Those that are a building of their own. */
export const TOWERS: readonly Post[] = LINES.flatMap((l) => l.posts.filter((p) => !p.named));
const known = new Map(TOWERS.map((t) => [t.id, t]));
export const isSignalTower = (id: string) => known.has(id);
export const hasFallen = (id: string, now: When | undefined) => now !== undefined && now >= (known.get(id)?.falls ?? NEVER);
/** What the towns need to lay one out. */
export const towerPlaces = (elevFt: (at: XY) => number): Place[] => TOWERS.map(({ id, land, pos }) => ({
  id, name: '', aliases: [], type: 'fortress', region: land, pos, posErr: 0, elevFt: elevFt(pos), importance: 5, status: 'inhabited', culture: CULTURE[land], look: '', terrain: '', confidence: 'low', stated: false, src: [], fills: [], area: '',
} as unknown as Place));
