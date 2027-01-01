// A ship on the stocks, at any stage, for the yards of every harbour. Her bow is to the right and the ground is y = 0.
import type { Mat } from '../../layers/settlements/kits';
import type { Forms, Raise } from '../format';
import { OAK, PINE } from './afloat';
import { gear } from './parts';
import { DRAFT, vessels } from './vessels';

/** What a culture's kit needs so that its yards can build ships and its water can carry boats. */
export const yardParts: Forms = Object.fromEntries(Object.entries({ ...vessels, ...gear }).filter(([k]) => /^(stocks|stage|crooks|anchor|rope-|terrace-slip|timber-stack|sawpit|shears|try-pot|embers|windlass|wild-reeds|beast-wader|gangway|terrace-bank|terrace-bridge|weed|rope-ladder|crane$)/.test(k)));
export const boats = (...names: string[]): Forms => Object.fromEntries(Object.entries(vessels).filter(([k]) => names.includes(k.split('-')[0])));
export type Stage = 'keel' | 'ribs' | 'planks' | 'whole';
export function stocks(b: Raise, size: 'great' | 'small', stage: Stage, { wood = PINE, frame = OAK, shade = 1 }: { wood?: Mat; frame?: Mat; shade?: number } = {}) {
  const great = size === 'great', up = DRAFT[size] + 3.5, half = great ? 23 : 13;
  b.put(`stocks-${size}`, OAK, 0, 0, 0, { seen: 0, shade: 0.9 });
  const at = b.from(0, up, 0), put = (part: string, mat: Mat, k = 1) => at.put(`stocks-${size}-${part}`, mat, 0, 0, 0, { seen: 0, shade: k });
  if (stage === 'keel') put('ribs', frame, 1.1); else if (stage === 'ribs') put('ribs', frame, 1.1), put('planks-low', wood, shade); else if (stage === 'planks') put('tops', frame, 1.1), put('planks', wood, shade); else put('hull', wood, shade);
  for (const s of [1, -1]) for (const x of great ? (stage === 'whole' ? [-38, 30] : stage === 'keel' ? [0] : [-46, -14, 18]) : stage === 'whole' ? [] : [-4]) if (s > 0 || stage !== 'keel') b.from(x, 0, s * half, s > 0 ? 0 : Math.PI).put('stage', OAK, 0, 0, 0, { size: great ? undefined : [24, 15, 4], seen: 3, shade: 1.15 });
}
