// Opening a card. Places go through the bus, so every layer hears of them. Regions and lines have no
// event of their own, so the names layer hands them to the card here.
import type { Ctx } from '../../contracts';
import type { Scene } from '../../story/scenes';
import type { Feature } from './feature';

let listener: ((f: Feature) => void) | null = null;
export function onOpenOther(cb: ((f: Feature) => void) | null) { listener = cb; }

export function openFeature(ctx: Ctx, f: Feature) {
  ctx.bus.emit('select', { placeId: f.kind === 'place' ? f.data.id : null });
  if (f.kind !== 'place') listener?.(f);
}

let sceneListener: ((s: Scene) => void) | null = null;
export function onOpenScene(cb: ((s: Scene) => void) | null) { sceneListener = cb; }
/** The card of a scene, in place of whatever card is open. */
export function openScene(ctx: Ctx, s: Scene) {
  ctx.bus.emit('select', { placeId: null });
  sceneListener?.(s);
}
