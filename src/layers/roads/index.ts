// STUB, owned by the Water and roads piece. Thin lines for roads and walls.
import type { Layer } from '../../contracts';
import { drapedLines } from '../../core/draped';

let lines: ReturnType<typeof drapedLines>;
const roads: Layer = {
  name: 'roads',
  init(ctx) { lines = drapedLines(ctx, ['road', 'wall'], ctx.style.roads.color); },
  update() { lines.update(); },
  restyle(style) { lines.color(style.roads.color); },
  dispose() { lines.dispose(); },
};
export default roads;
