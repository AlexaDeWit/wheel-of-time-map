// STUB, owned by the Names piece. A bare card for the selected place.
import type { Ctx, Layer } from '../../contracts';
import './ui.css';

let ctx: Ctx;
let stop = () => {};
const card = document.createElement('section');
card.className = 'place-card';
card.hidden = true;

const ui: Layer = {
  name: 'ui',
  init(c) {
    ctx = c;
    const title = document.createElement('h2'), text = document.createElement('p'), go = document.createElement('button'), close = document.createElement('button');
    go.textContent = 'Fly there';
    close.textContent = 'Close';
    close.onclick = () => ctx.bus.emit('select', { placeId: null });
    card.append(title, text, go, close);
    ctx.ui.append(card);
    stop = ctx.bus.on('select', ({ placeId }) => {
      const place = ctx.world.places.find((p) => p.id === placeId);
      card.hidden = !place;
      if (!place) return;
      title.textContent = place.name;
      text.textContent = place.look;
      go.onclick = () => ctx.flight.flyTo(place.pos, { altitudeMiles: 8 });
    });
  },
  update() {},
  restyle() {},
  dispose() { stop(); card.replaceChildren(); card.remove(); },
};
export default ui;
