// The button at the foot of the screen that takes one into a building and out again, and the veil that falls meanwhile.
export interface Offer { in: boolean; house: string; room?: string; /** What the buttons say, if not the usual. */ words?: { in: string; out: string; list: string } }
/** A room that one can be taken to. */
export interface Goal { id: string; name: string }

const coarse = () => matchMedia('(pointer: coarse)').matches;
/** ms that the veil takes to fall and to lift. */
const FALLS = 200;
const inText = (name: string) => name.replace(/^(The|A|An) /, (the) => the.toLowerCase());

export class Door {
  private readonly box = document.createElement('div');
  private readonly where = document.createElement('span');
  private readonly button = document.createElement('button');
  private readonly veil = document.createElement('div');
  /** The rooms of a large house, and the button that opens their list. */
  private readonly more = document.createElement('button');
  private readonly list = document.createElement('ul');
  private shown = '';
  private listed = '';

  constructor(ui: HTMLElement, go: () => void, private readonly goTo: (id: string) => void, signal: AbortSignal) {
    const { box, where, button, veil, more, list } = this, key = document.createElement('kbd');
    box.className = 'flight-door gone';
    where.setAttribute('role', 'status');
    button.type = 'button';
    button.append(document.createElement('span'), key);
    key.textContent = 'Enter';
    key.hidden = coarse();
    button.onclick = () => { button.blur(); go(); };
    more.type = 'button';
    more.className = 'more';
    more.textContent = 'Rooms';
    more.setAttribute('aria-expanded', 'false');
    more.onclick = () => this.unfold(Boolean(list.hidden));
    list.hidden = more.hidden = true;
    list.id = 'flight-rooms';
    more.setAttribute('aria-controls', list.id);
    box.append(where, more, button, list);
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && !list.hidden) { this.unfold(false); more.focus(); } }, { signal });
    addEventListener('pointerdown', (e) => { if (!list.hidden && e.target instanceof Node && !box.contains(e.target)) this.unfold(false); }, { signal });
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
  private unfold(open: boolean) { this.list.hidden = !open; this.more.setAttribute('aria-expanded', String(open)); }
  /** What can be picked from the list. */
  private offers(goals: readonly Goal[], here?: string) {
    this.more.hidden = goals.length < 3;
    if (this.more.hidden) this.unfold(false);
    const now = goals.map((g) => g.id).join(); // the same buttons stay, so that somebody among them with the Tab key keeps their place
    if (now !== this.listed) this.fill(goals);
    this.listed = now;
    goals.forEach(({ name }, i) => { const b = this.list.children[i].firstElementChild!; if (name === here) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  private fill(goals: readonly Goal[]) {
    this.list.replaceChildren(...goals.map(({ id, name }) => {
      const li = document.createElement('li'), b = document.createElement('button');
      b.type = 'button';
      b.textContent = name;
      b.onclick = () => { this.unfold(false); b.blur(); this.goTo(id); };
      li.append(b);
      return li;
    }));
  }
  set enabled(on: boolean) { this.box.classList.toggle('off', !on); }
  update(offer: Offer | null, goals: () => readonly Goal[] = () => []) {
    const now = offer ? `${offer.in}|${offer.house}|${offer.room ?? ''}` : '';
    if (now === this.shown) return;
    this.shown = now;
    this.box.classList.toggle('gone', !offer);
    this.button.disabled = !offer;
    if (!offer) { this.unfold(false); return; }
    this.offers(goals(), offer.room);
    this.where.textContent = offer.in ? offer.room ?? offer.house : offer.house;
    this.button.firstElementChild!.textContent = offer.in ? offer.words?.out ?? 'Go outside' : offer.words?.in ?? 'Go inside';
    this.more.textContent = offer.words?.list ?? 'Rooms';
    if (offer.words) this.button.removeAttribute('aria-label');
    else this.button.setAttribute('aria-label', offer.in ? `Go outside, out of ${inText(offer.house)}` : `Go inside ${inText(offer.house)}`);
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
