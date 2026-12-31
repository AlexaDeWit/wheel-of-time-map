// STUB, owned by the Names piece. Names of the most important places, with no overlap handling.
import { Vector3 } from 'three';
import type { Ctx, Layer, Place } from '../../contracts';
import './labels.css';

let ctx: Ctx;
let items: { place: Place; el: HTMLButtonElement }[] = [];
const at = new Vector3();

const labels: Layer = {
  name: 'labels',
  init(c) {
    ctx = c;
    items = c.world.places.filter((p) => p.importance <= 2).map((place) => {
      const el = document.createElement('button');
      el.className = 'map-label';
      el.textContent = place.name;
      el.onclick = () => ctx.bus.emit('select', { placeId: place.id });
      ctx.ui.append(el);
      return { place, el };
    });
  },
  update() {
    const w = ctx.ui.clientWidth, h = ctx.ui.clientHeight, reach = 60 + ctx.flight.altitudeMiles * 8;
    for (const { place, el } of items) {
      ctx.space.toScene(place.pos, place.elevFt, at);
      const near = at.distanceTo(ctx.camera.position) < reach * (place.importance === 1 ? 2 : 1);
      at.project(ctx.camera);
      const show = near && at.z < 1 && Math.abs(at.x) < 1 && Math.abs(at.y) < 1;
      el.style.display = show ? '' : 'none';
      if (show) el.style.transform = `translate(${((at.x + 1) / 2) * w}px, ${((1 - at.y) / 2) * h}px) translate(-50%, -100%)`;
    }
  },
  restyle() {},
  dispose() { for (const { el } of items) el.remove(); items = []; },
};
export default labels;
