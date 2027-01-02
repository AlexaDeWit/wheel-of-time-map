// Where the circles of wagons stand in each camp of the Tuatha'an. Plain numbers, for the map and for those who walk there.
import type { P2 } from './basics';

/** How many caravans are there. The novels give five round Almizar (KoD 12) and call those by Ebou Dar large (TGS 49): nine is a guess. */
export const CAMPS: Record<string, number> = { 'raens-camp': 1, 'two-rivers-camp': 1, 'almizar-camps': 5, 'ebou-dar-camps': 9 };
/** Feet from the middle to that of each circle. One alone is in the middle, and others stand round an open place. */
const farOf = (many: number) => (many > 1 ? 250 / Math.sin(Math.PI / Math.max(3, many)) : 0);
export const campFt = (id: string): number => farOf(CAMPS[id]) + 260;
export interface Circle { x: number; z: number; turn: number; /** The great fire, where they dance. */ fire: P2 }
export function circlesOf(id: string): Circle[] {
  const many = CAMPS[id] ?? 0;
  return Array.from({ length: many }, (_, k) => {
    const a = (k / many) * 2 * Math.PI + 0.5, far = farOf(many), x = far * Math.cos(a), z = far * Math.sin(a), turn = many > 1 ? a + 0.3 * Math.sin(k * 2.4) : 0;
    return { x, z, turn, fire: [x - 22 * Math.cos(turn), z - 22 * Math.sin(turn)] };
  });
}
