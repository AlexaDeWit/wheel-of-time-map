// "What's new since your last visit", from the notes that each release brings.
import type { World, XY } from '../../contracts';
import { lapDelta } from './feature';

export interface Target { name: string; placeId?: string; pos: XY; reach: number }
export interface News { release: number; note: string; targets: Target[] }

/** Newest first. Areas that share a note in one release share an entry. A note with no targets is about the whole map. */
export function newsOf(world: World): News[] {
  const { meta, places } = world, lap = meta.xMax - meta.xMin, all = new Map<string, News>();
  const add = (improved: { release: number; note: string }[], target: Target) => {
    for (const { release, note } of improved) {
      const key = `${release}|${note}`, seen = all.get(key);
      if (seen) seen.targets.push(target); else all.set(key, { release, note, targets: [target] });
    }
  };
  for (const s of meta.spots) {
    const p = places.find((q) => q.id === s.placeId);
    if (p) add(s.improved, { name: p.name, placeId: p.id, pos: p.pos, reach: s.radiusMiles });
  }
  const areas = new Map<string, Target>();
  for (const a of meta.areas) {
    // The middle of its places, as a ring may be mostly sea.
    const pts = places.filter((p) => p.area === a.id).map((p) => p.pos), from = pts.length ? pts : a.ring;
    if (!from.length) continue;
    const dx = from.map((p) => lapDelta(from[0][0], p[0], lap)), ys = from.map((p) => p[1]);
    const mid = (v: number[]) => (Math.min(...v) + Math.max(...v)) / 2, half = (v: number[]) => (Math.max(...v) - Math.min(...v)) / 2;
    const target: Target = { name: a.name, pos: [from[0][0] + mid(dx), mid(ys)], reach: Math.min(1200, Math.max(30, half(dx), half(ys))) };
    areas.set(a.id, target);
    add(a.improved, target);
  }
  for (const { release, note, at } of meta.news ?? []) {
    const targets = at.flatMap((id) => {
      const p = places.find((q) => q.id === id);
      return p ? { name: p.name, placeId: p.id, pos: p.pos, reach: 3 } : areas.get(id) ?? [];
    });
    all.set(`${release}|${note}|news`, { release, note, targets });
  }
  return [...all.values()].sort((a, b) => b.release - a.release);
}

const KEY = 'wot-map:seen-release';
/** Storage can be blocked, for example in a private window. Then every visit counts as the first. */
export function lastSeen(): number | null {
  try { const v = localStorage.getItem(KEY); return v === null || !Number.isFinite(Number(v)) ? null : Number(v); } catch { return null; }
}
export function markSeen(release: number) { try { localStorage.setItem(KEY, String(release)); } catch { /* blocked */ } }

/** The release to compare with. A rolled-back map must not hide the releases that follow. */
export const compareWith = (seen: number | null, release: number) => Math.min(seen ?? release, release);

export function names(targets: Target[], most = 3): string {
  const n = targets.map((t) => t.name);
  if (n.length > most) return `${n.slice(0, most - 1).join(', ')} and ${n.length - most + 1} more`;
  return n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0] ?? '';
}
