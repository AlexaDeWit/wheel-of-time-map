// The trees that grow round a people's buildings: the kinds of their country's woods (world/trees.json), most common first.
import woods from '../../world/trees.json';
import type { Species } from '../trees/species';

/** The region whose trees a kit has, where it isn't the one its people are named for. */
const REGION: Record<string, string> = {
  aiel: 'aiel-waste', altaran: 'altara', 'altaran-inland': 'altara', amadician: 'amadicia', arafellin: 'arafel', 'black-tower': 'andor', borderland: 'shienar', domani: 'arad-doman', ghealdanin: 'ghealdan',
  illianer: 'illian', kandori: 'kandor', maerone: 'cairhien', malkieri: 'malkier', mayener: 'tear', murandian: 'murandy', saldaean: 'saldaea', seanchan: 'toman-head', 'seanchan-home': 'seanchan-south', taraboner: 'tarabon',
};
/** What nobody has in a garden, or only beside water. */
const ELSEWHERE: ReadonlySet<string> = new Set(['willow', 'cypress', 'jungle', 'scrub', 'olive', 'blighted']);
/** Each kind takes four places among those that can be drawn at once, so a building has few. */
const KINDS = 3;
const known = new Map<string, readonly Species[]>();
export function treesOf(kit: string): readonly Species[] {
  let out = known.get(kit);
  if (!out) {
    const from = (trees: Partial<Record<string, number>>) => Object.entries(trees).filter(([s]) => !ELSEWHERE.has(s)).sort((a, b) => b[1]! - a[1]!).slice(0, KINDS).map(([s]) => s as Species);
    out = from((woods.regions as Record<string, { trees: Partial<Record<string, number>> }>)[REGION[kit] ?? kit]?.trees ?? {});
    if (!out.length) out = from(woods.default.trees);
    known.set(kit, out);
  }
  return out;
}
