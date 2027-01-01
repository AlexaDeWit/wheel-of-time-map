/** Same id, same town, on every device and every visit. */
export function hashText(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
export type Rng = () => number;
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** 0 to 1 from where something stands, in feet: the number a part goes by if it has none of its own. */
export const seedAt = (p: { x: number; z: number; seed?: number }) => p.seed ?? hashText(`${p.x.toFixed(1)},${p.z.toFixed(1)}`) / 4294967296;
