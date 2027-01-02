// Who has a place of their own in a laid-out scene: what they do there and in which look. Only numbers and names: the layout writes an act's number
// into a place's posts (see Walk in spot.ts), and the layers of people and of animals read it back.
import type { Does } from '../townsfolk/rounds';

/** A beast on guard, or at work in the show: how it is called in kits/beasts, and what it does there. */
export const BEASTS = [
  { beast: 'grolm', habits: { stand: [1, 4, 9] } },
  { beast: 'sredit', habits: { stand: [3, 6, 14], rear: [1.2, 4, 6] } },
  { beast: 'sredit-cow', habits: { stand: [3, 6, 14], rear: [1.2, 4, 6] } },
  { beast: 'sredit-calf', habits: { stand: [1, 4, 9] } },
] as const;
/** Feet from the soles of an acrobat to those of the next one, who stands on their shoulders. All of them are of one height. */
export const SHOULDERS = 4.52;
const tower = [0, 1, 2, 3].map((k) => ({ look: 'tumbler', does: k < 3 ? 'prop' : 'balance', up: k * SHOULDERS }) as const);
export interface Act { /** One of the showfolk, or somebody from the town if there is none. */ look?: string; does: Does; /** Feet above the ground. */ up: number; /** Feet of rope to walk, half of it each way from here. */ rope?: number }
export const ACTS = [
  { does: 'listen', up: 0 }, // who came to see it
  { look: 'handler', does: 'stand', up: 0 }, { look: 'juggler', does: 'juggle', up: 0 }, { look: 'juggler', does: 'juggle', up: 4 }, ...tower, { look: 'ropewalker', does: 'teeter', up: 30.2, rope: 84 },
  { look: 'archer', does: 'draw', up: 0 }, { look: 'contortionist', does: 'balance', up: 4 }, { look: 'spangled', does: 'stand', up: 4 }, { look: 'tumbler', does: 'balance', up: 0 }, { look: 'spangled', does: 'stand', up: 0 },
] as const satisfies readonly Act[];
/** The number of an act, as posts have it. */
export const act = (look?: string, up = 0): number => { const i = (ACTS as readonly Act[]).findIndex((a) => a.look === look && Math.abs(a.up - up) < 0.01); if (i < 0) throw new Error(`no act ${look} at ${up}`); return Guard.Act + i; };
export const beast = (name: (typeof BEASTS)[number]['beast']): number => Guard.Beast + BEASTS.findIndex((b) => b.beast === name);

/** What stands at a post: a soldier or a sul'dam of those who hold the place, a beast of BEASTS, or somebody of ACTS. From 60 on, a guest at a gathering of the
 *  place's own people: see GUESTS in townsfolk/rounds.ts. */
export const Guard = { Soldier: 0, Beast: 1, Suldam: 10, Act: 20, Warrior: 60, WarriorSits: 61, Maiden: 62, MaidenSits: 63, Chief: 64, Mistress: 65, Trader: 66, Woman: 67 } as const;
