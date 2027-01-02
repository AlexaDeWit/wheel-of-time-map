/** Does a kit bring this shape? Those are named "kit:part". */
export const isBrought = (name: string) => name.includes(':');
/** The shape in a key, which names a shape and its material. */
export const nameOf = (key: string) => key.split('/')[0];
/** The shapes from kits that these numbers use. */
export function namesIn(keys: readonly string[], numbers: readonly { uses: Iterable<number> }[]): Set<string> {
  const ks = new Set<number>(), names = new Set<string>();
  for (const { uses } of numbers) for (const k of uses) ks.add(k);
  for (const k of ks) { const name = nameOf(keys[k]); if (isBrought(name)) names.add(name); }
  return names;
}
