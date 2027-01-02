/** Does a kit bring this shape? Those are named "kit:part". */
export const isBrought = (name: string) => name.includes(':');
/** The shape in a key, which names a shape and its material. */
export const nameOf = (key: string) => key.split('/')[0];
/** The shapes from kits that these keys name. */
export const namesIn = (keys: readonly string[]): Set<string> => new Set(keys.map(nameOf).filter(isBrought));
