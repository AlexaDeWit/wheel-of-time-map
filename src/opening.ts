// The bar that fills while the map opens. index.html draws it and fills its first half while the code comes in. From there on
// each part is measured too: the world's data by the letter, and the ground and the sky by what the first view still lacks.

/** Where each part ends on the bar. Roughly the share of the time that each takes on a first visit. */
export const PARTS = { code: 0.5, world: 0.65, ground: 0.9, sky: 1 } as const;
const WORDS: Record<keyof typeof PARTS, string> = { code: 'Fetching the map…', world: 'Unrolling the map…', ground: 'Laying out the land…', sky: 'Hanging the Wheel in the sky…' };
const order = Object.keys(PARTS) as (keyof typeof PARTS)[];
/** Longest that the map stays hidden once it draws, in ms. A slow line shows a coarse world sooner than nothing. */
const PATIENCE = 12_000;

declare global {
  /** From the script in index.html. */
  interface Window { __opening?: { show(words: string, share: number): void; /** The code runs, and speaks for itself. */ taken?: boolean }; __world?: Promise<Response> }
}

/** Says how much of a part is done, 0 to 1. The bar never goes back. */
export function opened(part: keyof typeof PARTS, share: number) {
  const from = PARTS[order[order.indexOf(part) - 1]] ?? 0;
  window.__opening?.show(WORDS[part], from + (PARTS[part] - from) * Math.min(1, Math.max(0, share)));
}
/** Takes the bar away: the map is there, or never will be. */
export function endOpening() {
  const box = document.getElementById('opening');
  if (!box || box.classList.contains('over')) return;
  box.classList.add('over');
  setTimeout(() => box.remove(), 700);
}

/** Watches the first view come together, frame by frame, and shows it once it is whole. Gives true when it is over. */
export class FirstView {
  private begun = 0; private most = 0; private still = 0;
  /** `missing` pieces of ground in view, and `waiting` shaders of the first view. */
  step(now: number, missing: number, waiting: number): boolean {
    this.begun ||= now;
    this.most = Math.max(this.most, missing);
    if (missing || !this.most) opened('ground', this.most ? 1 - missing / (this.most + 1) : 0);
    else opened('sky', waiting ? 0.3 : 1);
    this.still = this.most && !missing && !waiting ? this.still + 1 : 0;
    if (this.still < 3 && now - this.begun < PATIENCE) return false;
    endOpening();
    return true;
  }
}
