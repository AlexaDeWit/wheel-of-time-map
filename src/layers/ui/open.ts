// Opening a card. Places go through the bus, so every layer hears of them. Regions and lines have no
// event of their own, so the names layer hands them to the card here.
import type { Ctx } from '../../contracts';
import type { Feature } from './feature';

let listener: ((f: Feature) => void) | null = null;
export function onOpenOther(cb: ((f: Feature) => void) | null) { listener = cb; }

export function openFeature(ctx: Ctx, f: Feature) {
  ctx.bus.emit('select', { placeId: f.kind === 'place' ? f.data.id : null });
  if (f.kind !== 'place') listener?.(f);
}
