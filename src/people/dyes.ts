// Names of the dyes that people wear. Their colours are the style's: src/styles/<id>/cloth.ts. At most 64, as a figure keeps six bits for each.
export const DYES = [
  'undyed', 'cream', 'white', 'black', 'charcoal', 'gray', 'palegray', 'brown', 'darkbrown', 'graybrown', 'tan', 'russet', 'red', 'crimson', 'rose', 'rust', 'gold', 'yellow', 'mustard', 'olive', 'green', 'darkgreen', 'teal', 'blue', 'sky', 'navy', 'purple', 'plum',
  'leather', 'darkleather', 'steel', 'darksteel', 'brass', 'silver', 'straw', 'wood', 'ivory',
  'eyewhite', 'iris',
  'skin1', 'skin2', 'skin3', 'skin4', 'skin5', 'skin6', 'skin7', 'skin8',
  'hairblack', 'hairdark', 'hairbrown', 'hairlight', 'hairred', 'hairsandy', 'hairgold', 'hairgray', 'hairwhite',
] as const;
export type Dye = (typeof DYES)[number];
export type Cloth = Readonly<Record<Dye, string>>;
export const dyeIndex = Object.fromEntries(DYES.map((d, i) => [d, i])) as Record<Dye, number>;
/** What is dyed afresh on each figure. The rest of its parts name a dye and keep it. */
export const SLOTS = ['skin', 'hair', 'a', 'b', 'c', 'd', 'e', 'f'] as const;
export type Slot = (typeof SLOTS)[number];
export type Ink = Slot | Dye;
const slots = new Map<string, number>(SLOTS.map((s, i) => [s, i]));
/** A slot is 0 to 7, and a dye that never changes comes after them. */
export const inkIndex = (i: Ink): number => slots.get(i) ?? SLOTS.length + dyeIndex[i as Dye];
