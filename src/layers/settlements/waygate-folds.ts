// What the scenes round the Waygates and the animals that live there both have to know. Feet from the gate, before the scene is turned.
/** The sheepfold by Ebou Dar: its walls side to side, and back from the gate. */
export const FOLD = { w: 92, d: 74, turn: 2.2 };
/** Open grass in the king's park at Illian, where his deer feed: the middle and the radius of each. No tree stands there. */
export const MEADOWS = { turn: 0.3, hinds: [[-420, -260, 190], [260, -520, 150]], stags: [-60, 330, 150] } as const;
/** How each gate is turned, which way out of it being +z at 0, and how much its slab is stretched from that of the Ogier's kit, across, up and in depth. */
export const SLABS: Record<string, { turn: number; k: readonly [number, number, number]; /** How high its foot is. */ y: number }> = {
  'tear-waygate': { turn: 0.8, k: [1, 1, 1], y: -0.5 }, 'fal-dara-waygate': { turn: -0.6, k: [1.2, 1.2, 1.2], y: -0.5 }, 'manetheren-waygate': { turn: -2.36, k: [1.2, 1.2, 1.2], y: -0.5 },
  'illian-waygate': { turn: MEADOWS.turn, k: [1.2, 1.2, 1.2], y: -0.5 }, 'ebou-dar-waygate': { turn: FOLD.turn, k: [1.2, 1.2, 1.2], y: -0.5 }, 'maradon-waygate': { turn: -0.9, k: [1.2, 1.2, 1.2], y: -0.5 },
  'katar-waygate': { turn: 1.1, k: [1.2, 1.2, 1.2], y: -0.5 }, 'new-braem-waygate': { turn: 0.5, k: [1.2, 1.2, 1.2], y: -0.5 }, 'cairhien-waygate': { turn: 0, k: [8.4 / 11, 11 / 12, 2 / 2.2], y: 0 },
};
