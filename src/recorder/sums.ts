// Turns recorded frames into the few numbers on the recorder's page. No browser here, so it can be tested alone.

/** What was asked of the browser in a stretch of time. */
export interface Work { bufferKB: number; textureKB: number; shaders: number; arrived: number }
/** One frame, from the start of the one before it. Times in milliseconds. */
export interface Shot {
  /** Which leg of the flight, and seconds since recording began. */
  leg: number; at: number;
  /** Time since the frame before began, as the screen's clock has it. */
  gap: number;
  /** Time the page spent in this frame. */
  script: number;
  parts: Record<string, number>;
  /** Work in this frame, and between the end of the last one and its start. */
  inside: Work; between: Work;
  /** Memory in use as the frame began and ended. 0 where the browser won't say. */
  heapMB: number; heapEndMB: number;
  /** The longest other work, of 50 ms or more, that kept the page busy since the last frame. */
  blocked: number;
  /** Pieces of ground in view still drawn coarser than they should be, as the finer ones had not loaded. */
  missing: number;
}
/** Times of the graphics card, each with its leg. */
export interface CardTime { leg: number; ms: number }

const byNumber = (a: number, b: number) => a - b;
export function quantile(of: readonly number[], q: number): number {
  const s = [...of].sort(byNumber);
  return s[Math.min(s.length - 1, Math.floor(s.length * q))] ?? 0;
}

/** The screen's own beat: the shortest gap that comes back again and again. */
export function beatOf(gaps: readonly number[]): number {
  const quick = quantile(gaps.filter((g) => g > 3), 0.1);
  const known = [60, 72, 90, 120, 144].map((hz) => 1000 / hz), near = known.reduce((a, b) => (Math.abs(b - quick) < Math.abs(a - quick) ? b : a));
  return Math.abs(near - quick) < near * 0.12 ? near : quick || near;
}

export interface LegSum {
  name: string; frames: number; fps: number;
  /** Percent of frames that took at least half a beat longer or shorter than the one before. Even motion has few. */
  uneven: number;
  /** Percent of frames on screen for over 1.5 times the leg's usual time. */
  late: number;
  worst: number; script: [usual: number, slow: number]; card: [usual: number, slow: number] | null;
  /** Percent of frames with finer ground still loading in view. */
  missing: number;
}
export function sumLegs(names: readonly string[], shots: readonly Shot[], card: readonly CardTime[], beat: number): LegSum[] {
  const percent = (n: number, of: number) => (of ? Math.round((n / of) * 100) : 0);
  return names.map((name, leg) => {
    // The first gap belongs to getting there.
    const mine = shots.filter((s) => s.leg === leg).slice(1), gaps = mine.map((s) => s.gap), usual = quantile(gaps, 0.5), script = mine.map((s) => s.script), ms = card.filter((c) => c.leg === leg).map((c) => c.ms);
    const total = gaps.reduce((a, b) => a + b, 0);
    return {
      name, frames: mine.length, fps: total ? Math.round((mine.length * 1000) / total) : 0,
      uneven: percent(gaps.filter((g, i) => i > 0 && Math.abs(g - gaps[i - 1]) > beat / 2).length, mine.length),
      late: percent(gaps.filter((g) => g > usual * 1.5).length, mine.length),
      worst: Math.round(Math.max(0, ...gaps)), script: [quantile(script, 0.5), quantile(script, 0.95)],
      card: ms.length > 5 ? [quantile(ms, 0.5), quantile(ms, 0.95)] : null, missing: percent(mine.filter((s) => s.missing > 0).length, mine.length),
    };
  });
}

const sentKB = (w: Work) => w.bufferKB + w.textureKB;
/** What filled the time from the start of `s` to the start of `next`, most telling first. */
export function causesOf(s: Shot, next: Shot, usual: Record<string, number>, usualKB: number): string[] {
  const out: string[] = [], ms = (v: number) => `${Math.round(v)} ms`;
  const slow = Object.entries(s.parts).filter(([k, v]) => v > Math.max(2, (usual[k] ?? 0) * 2)).sort((a, b) => b[1] - a[1]).slice(0, 2);
  for (const [k, v] of slow) out.push(`${k} ${ms(v)}`);
  const shaders = s.inside.shaders + next.between.shaders;
  if (shaders) out.push(`${shaders} shader${shaders > 1 ? 's' : ''}`);
  const freed = Math.max(s.heapMB - s.heapEndMB, s.heapEndMB - next.heapMB);
  if (freed > 2) out.push(`clean-up ${Math.round(freed)} MB`);
  if (next.blocked) out.push(`other work ${ms(next.blocked)}`);
  const kb = sentKB(s.inside) + sentKB(next.between);
  if (kb > Math.max(256, usualKB * 2)) out.push(`sent ${kb > 1000 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.round(kb)} KB`}`);
  return out.length ? out : [`script only ${ms(s.script)}`];
}

export interface Hitch { leg: number; at: number; gap: number; causes: string[] }
/** The worst frames, no two within a third of a second. The work of one frame shows as the length of the next gap,
 *  so a gap is put down to the frame that it follows, and to what came between the two. */
export function hitches(shots: readonly Shot[], most: number): Hitch[] {
  const keys = [...new Set(shots.flatMap((s) => Object.keys(s.parts)))], usual = Object.fromEntries(keys.map((k) => [k, quantile(shots.map((s) => s.parts[k] ?? 0), 0.5)]));
  const usualKB = quantile(shots.map((s) => sentKB(s.inside) + sentKB(s.between)), 0.5), out: Hitch[] = [];
  const order = shots.map((s, i) => ({ s, i })).filter(({ s, i }) => i > 0 && shots[i - 1].leg === s.leg).sort((a, b) => b.s.gap - a.s.gap);
  for (const { s, i } of order) {
    if (out.length >= most) break;
    if (out.some((h) => Math.abs(h.at - s.at) < 0.33)) continue;
    out.push({ leg: s.leg, at: s.at, gap: s.gap, causes: causesOf(shots[i - 1], s, usual, usualKB) });
  }
  return out;
}

/** The whole result as a few lines of plain text, short enough for a message. */
export function asText(about: string[], sums: readonly LegSum[], worst: readonly Hitch[], parts: readonly { name: string; ms: number[] }[]): string {
  const f = (v: number) => v.toFixed(1);
  return [
    about.join(', '),
    'Leg: fps, uneven %, late %, worst ms, script ms usual/slow, card ms usual/slow, loading %',
    ...sums.filter((s) => s.frames).map((s) => `${s.name}: ${[s.fps, s.uneven, s.late, s.worst, s.script.map(f).join('/'), s.card?.map(f).join('/') ?? '-', s.missing].join(', ')}`),
    `Late frames: ${worst.length ? worst.map((w) => `${Math.round(w.gap)} ms at ${w.at.toFixed(0)} s (${w.causes.join(', ')})`).join('; ') : 'none'}`,
    `Layers, ms usual/1 in 100/worst: ${parts.slice(0, 8).map((p) => `${p.name} ${p.ms.map(f).join('/')}`).join('; ')}`,
  ].join('\n');
}

/** Usual, slow (one in a hundred) and worst script time of each layer, dearest first. */
export function sumParts(shots: readonly Shot[]): { name: string; ms: [number, number, number] }[] {
  return [...new Set(shots.flatMap((s) => Object.keys(s.parts)))].map((name) => {
    const of = shots.map((s) => s.parts[name] ?? 0);
    return { name, ms: [quantile(of, 0.5), quantile(of, 0.99), Math.max(0, ...of)] as [number, number, number] };
  }).sort((a, b) => b.ms[1] - a.ms[1]);
}
