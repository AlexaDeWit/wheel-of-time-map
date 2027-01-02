// Which of two parts shows where they share a plane: the smaller, and of two alike in size the one put there later.
// docs/ENGINE.md, "Depth". Pure, for a worker.

/** How often a thing 2 miles across must be halved to be as small as one of this size, in feet. */
export const halvings = (w: number, h: number, d: number) => Math.min(27, Math.max(0, Math.floor(Math.log2(12_000 / Math.cbrt(Math.max(w * h * d, 1e-9))) + 1e-6)));

/** How many kinds of parts of about one size are told apart in one building. Past that it begins again. */
const KINDS = 6;

/** For one building. Gives each part a number below 1, higher the later its kind was first put there, among those of about its size.
 *  Parts of one kind take turns by threes, as two bays of one wall may overlap. */
export function lateness(): (kind: string, w: number, h: number, d: number) => number {
  const sizes = new Map<number, Map<string, [nth: number, count: number]>>();
  return (kind, w, h, d) => {
    const size = halvings(w, h, d), kinds = sizes.get(size) ?? new Map<string, [number, number]>();
    if (!kinds.size) sizes.set(size, kinds);
    const own = kinds.get(kind) ?? [kinds.size % KINDS, 0];
    kinds.set(kind, own);
    return own[0] * 0.15 + (own[1]++ % 3) * 0.05;
  };
}
