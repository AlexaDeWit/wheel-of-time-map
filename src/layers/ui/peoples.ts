// How the people of a place or nation live, from research/peoples. Loaded with the first card that needs it, so that
// the first view doesn't wait for it. Which record belongs to which place: docs/WORLD.md.
import type { Basis, HistorySource, Source } from '../../contracts';
import type { Feature } from './feature';

export interface Detail { about: string; what: string; basis: Basis; src: (Source | HistorySource)[]; why?: string }
export interface People { id: string; name: string; title?: string; regions: string[]; cultures: string[]; places: string[]; details: Detail[] }

export const peoples: People[] = Object.values(import.meta.glob<People>('../../../research/peoples/*.json', { eager: true, import: 'default' }));

/** In the order the card gives them. */
export const TOPICS: Record<string, string> = {
  homes: 'Under their roofs', town: 'In their towns', power: 'Who rules', dress: 'What they wear', work: 'Work and trade', food: 'At table', customs: 'Customs', worship: 'What they believe',
  feasts: 'Feast days', death: 'Their dead', neighbours: 'Their neighbours',
};

/** Somewhere people live. Passes, battlefields, Waygates and the like carry a `culture` too, for what was built there. */
const LIVED = new Set(['city', 'town', 'village', 'farm', 'inn', 'fortress', 'stedding', 'island']);
const GONE = new Set(['abandoned', 'ruined', 'destroyed']);
/** They stand in a nation and live by rules of their own, which no record tells yet. */
const APART = new Set(['black-tower', 'kins-farm']);

/** The records for a card. An island can have two: the Sea Folk, and the Amayar beside them. */
export function peoplesOf(f: Feature, all: People[] = peoples): People[] {
  if (f.kind === 'line') return [];
  if (f.kind === 'region') return all.filter((p) => p.regions.includes(f.data.id));
  const { id, type, status, culture, region } = f.data;
  if (!LIVED.has(type) && status !== 'inhabited' || GONE.has(status) || APART.has(id)) return [];
  const own = all.filter((p) => p.cultures.includes(culture) || p.places.includes(id));
  return own.length || culture !== 'generic' ? own : all.filter((p) => region !== null && p.regions.includes(region));
}

export const titleOf = (p: People) => p.title ?? `How ${p.name.replace(/^The /, 'the ')} live`;

/** One basis at a time, as everywhere on a card, and by topic within it. */
export const sorted = (p: People, basis: Basis) => Object.keys(TOPICS)
  .map((about) => ({ topic: TOPICS[about], details: p.details.filter((d) => d.about === about && d.basis === basis) })).filter((g) => g.details.length);
