// Keeps what was worked out at length, for the next time it is asked for: a stretch of road, a harbour.
//
// Whoever works something out may look only at what it is given and at the ground. The ground notes each piece that is asked
// of it, and a hash of that piece goes with the answer. The answer is used again only if it is given the same, if the
// code is the same, and if every piece of ground it looked at then is the same now. So nobody has to say what it depends on.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const hash = (...parts: (string | NodeJS.ArrayBufferView)[]) => { const h = createHash('sha256'); for (const p of parts) h.update(p).update('|'); return h.digest('hex').slice(0, 32); };

/** What notes the questions put to it while someone works. */
export interface Asked {
  /** Starts a new list, and gives it back. Without an argument it stops. */
  note(list?: Set<string>): void;
  /** The answer to a question as it stands now, hashed. */
  answer(question: string): string;
}
/** Something kept comes out otherwise when it is worked out again. */
export class Stale extends Error { override name = 'Stale'; }
interface Entry { told: string; asked: [question: string, answer: string][]; value: unknown }

/** Of what could be used again, this share is worked out all the same, to see that it comes out as it did. */
const AGAIN = 1 / 25;

export class Kept {
  private readonly used = new Set<string>();
  /** How many answers were used again, and how many were asked for. */
  again = 0; all = 0;
  /** `code` is a hash of the code that does the work. With `fresh` nothing old is used. */
  constructor(private readonly folder: string, private readonly code: string, private readonly fresh = false, private readonly chance: () => number = Math.random) {}

  of<T>(name: string, given: unknown, ground: Asked, work: () => T): T {
    const file = `${hash(name)}.json`, path = join(this.folder, file), told = hash(this.code, JSON.stringify(given));
    this.used.add(file);
    this.all++;
    let old: Entry | undefined;
    if (!this.fresh && existsSync(path)) try { old = JSON.parse(readFileSync(path, 'utf8')); } catch { /* cut short */ }
    const same = old?.told === told && old.asked.every(([q, a]) => ground.answer(q) === a);
    if (same && this.chance() >= AGAIN) { this.again++; return old!.value as T; }
    const asked = new Set<string>();
    ground.note(asked);
    let value: T;
    try { value = work(); } finally { ground.note(); }
    const text = JSON.stringify(value);
    if (same && text !== JSON.stringify(old!.value)) throw new Stale(`${name} was kept, but comes out otherwise when it is worked out again.`);
    mkdirSync(this.folder, { recursive: true });
    writeFileSync(`${path}.${process.pid}`, JSON.stringify({ told, asked: [...asked].map((q) => [q, ground.answer(q)]), value } satisfies Entry));
    renameSync(`${path}.${process.pid}`, path);
    return JSON.parse(text) as T; // the very thing that the next one will get
  }

  /** Throws out what nobody asked for. */
  tidy() { if (existsSync(this.folder)) for (const f of readdirSync(this.folder)) if (!this.used.has(f)) rmSync(join(this.folder, f)); }
}
