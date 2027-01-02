// The button at the foot of the screen that takes one into a building and out again, and the veil that falls meanwhile.
export interface Offer { in: boolean; house: string; room?: string }

const coarse = () => matchMedia('(pointer: coarse)').matches;
/** ms that the veil takes to fall and to lift. */
const FALLS = 200;
const inText = (name: string) => name.replace(/^(The|A|An) /, (the) => the.toLowerCase());

export class Door {
  private readonly box = document.createElement('div');
  private readonly where = document.createElement('span');
  private readonly button = document.createElement('button');
  private readonly veil = document.createElement('div');
  private shown = '';

  constructor(ui: HTMLElement, go: () => void, signal: AbortSignal) {
    const { box, where, button, veil } = this, key = document.createElement('kbd');
    box.className = 'flight-door gone';
    where.setAttribute('role', 'status');
    button.type = 'button';
    button.append(document.createElement('span'), key);
    key.textContent = 'Enter';
    key.hidden = coarse();
    button.onclick = () => { button.blur(); go(); };
    box.append(where, button);
    veil.className = 'flight-veil';
    veil.setAttribute('aria-hidden', 'true');
    ui.prepend(veil);
    ui.append(box);
    addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !this.shown || box.classList.contains('off')) return;
      if (e.target instanceof Element && e.target.closest('button, a, summary, input, textarea, select, [contenteditable], [role], [tabindex]')) return;
      e.preventDefault();
      go();
    }, { signal });
  }
  set enabled(on: boolean) { this.box.classList.toggle('off', !on); }
  update(offer: Offer | null) {
    const now = offer ? `${offer.in}|${offer.house}|${offer.room ?? ''}` : '';
    if (now === this.shown) return;
    this.shown = now;
    this.box.classList.toggle('gone', !offer);
    this.button.disabled = !offer;
    if (!offer) return;
    this.where.textContent = offer.in ? offer.room ?? offer.house : offer.house;
    this.button.firstElementChild!.textContent = offer.in ? 'Go outside' : 'Go inside';
    this.button.setAttribute('aria-label', offer.in ? `Go outside, out of ${inText(offer.house)}` : `Go inside ${inText(offer.house)}`);
  }
  /** Does something behind a veil, as when one is set down somewhere else. */
  async through(then: () => void): Promise<void> {
    const { veil } = this, rest = (ms: number) => new Promise((r) => { setTimeout(r, ms); });
    veil.classList.add('down');
    await rest(FALLS);
    then();
    await rest(60);
    veil.classList.remove('down');
  }
  dispose() { this.box.remove(); this.veil.remove(); }
}
