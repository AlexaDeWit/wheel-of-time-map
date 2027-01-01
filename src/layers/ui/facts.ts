// What a card says about how sure we are. The four kinds of detail in BUILD.md are never blurred.
import type { Basis, Confidence, Place, Source } from '../../contracts';
import type { Feature } from './feature';

export const BOOKS: Record<string, string> = {
  NS: 'New Spring', EotW: 'The Eye of the World', TGH: 'The Great Hunt', TDR: 'The Dragon Reborn', TSR: 'The Shadow Rising',
  TFoH: 'The Fires of Heaven', LoC: 'Lord of Chaos', ACoS: 'A Crown of Swords', TPoD: 'The Path of Daggers', WH: "Winter's Heart",
  CoT: 'Crossroads of Twilight', KoD: 'Knife of Dreams', TGS: 'The Gathering Storm', ToM: 'Towers of Midnight', AMoL: 'A Memory of Light',
  World: "The World of Robert Jordan's The Wheel of Time", Companion: 'The Wheel of Time Companion',
  Map: 'A map printed in the books', RJ: 'Robert Jordan, in interviews and notes',
};

export const HEADINGS: Record<Basis, string> = {
  book: 'From the books', inferred: 'Inferred from the books', history: 'Imagined from history', guess: 'Our own guess',
};

/** Which heading the main description goes under. Null when nobody recorded whether the books state it or
 *  we inferred it, or when the books are said to
 *  state it but the evidence is thin: the card must not claim either. */
export function basisOf(f: Feature): Basis | null {
  if (f.data.confidence === 'low') return f.data.stated ? null : 'guess';
  if (f.data.stated === undefined) return null;
  return f.data.stated ? 'book' : 'inferred';
}

export function evidence(c: Confidence, basis: Basis | null): string {
  if (basis === null && c === 'low') return 'The evidence is thin, so treat this with care.';
  if (basis === null) return 'We have not recorded whether the books say this outright or we inferred it.';
  if (basis === 'inferred') return 'No passage we know of says this outright. We worked it out from what the books do say.';
  if (basis === 'guess') return 'We found no passage that settles this.';
  if (c === 'high') return 'The evidence is good: several passages, or one that says it outright.';
  return 'The evidence is one passage, or a loose one.';
}

export function positionNote(p: Place): string {
  if (p.posErr < 1.5) return 'Its position is worked out to within about a mile.';
  const near = `${p.posErr < 20 ? Math.round(p.posErr) : Math.round(p.posErr / 10) * 10} miles`;
  if (p.posErr > 200) return `We only know roughly where this is. It could be off by about ${near}.`;
  if (p.posErr > 60) return `Its position is an estimate, and could be off by about ${near}.`;
  return `Its position is worked out to within about ${near}.`;
}

/** Research began with reference sites and is being checked against the novels, so one card can hold both. */
export function readThrough(src: Source[]): string {
  const second = src.filter((s) => s.via).length;
  if (!second) return '';
  return second === src.length ? 'We read this through reference sites and notes, not in the books themselves.'
    : 'Some of this we read only through reference sites and notes. The sources below say which.';
}

export interface Cited { title: string; notes: string[]; links: { label: string; url: string }[]; recalled: boolean }

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return ''; } };
export const webLink = (url: string | undefined) => (url && /^https?:\/\//i.test(url) && host(url) ? url : null);

/** One line per book and chapter, with the pages it was read through. Sources that name no book go last. */
export function cite(src: Source[]): Cited[] {
  const all = new Map<string, Cited>();
  for (const s of src) {
    const book = s.book && s.book !== 'unknown' ? BOOKS[s.book] ?? s.book : '';
    const ch = s.ch == null ? '' : typeof s.ch === 'number' ? `, chapter ${s.ch}` : `, ${s.ch}`;
    const title = book ? book + ch : 'No book or chapter given';
    let c = all.get(title);
    if (!c) all.set(title, (c = { title, notes: [], links: [], recalled: false }));
    // "secondary source gives no book or chapter" only repeats the title.
    if (s.note && !(!book && /no book or chapter/i.test(s.note)) && !c.notes.includes(s.note)) c.notes.push(s.note);
    if (s.via === 'recall') c.recalled = true;
    const url = webLink(s.via);
    if (url && !c.links.some((l) => l.url === url)) c.links.push({ label: host(url), url });
  }
  const list = [...all.values()];
  return [...list.filter((c) => !c.title.startsWith('No book')), ...list.filter((c) => c.title.startsWith('No book'))];
}
