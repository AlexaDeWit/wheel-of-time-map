// Says that somebody will be set down as soon as the place below is there, and lets them think better of it.

/** Seconds that one waits before anything is said: most towns are there by then. */
const QUIET = 0.5;

export class Notice {
  private readonly box = document.createElement('div');
  private readonly words = document.createElement('span');
  private readonly button = document.createElement('button');
  private waited = 0;
  private shown = '';
  constructor(ui: HTMLElement, stay: () => void) {
    const { box, words, button } = this;
    box.className = 'flight-door flight-notice gone';
    words.setAttribute('role', 'status');
    button.type = 'button';
    button.textContent = 'Stay up here';
    button.onclick = () => { button.blur(); stay(); };
    box.append(words, button);
    ui.append(box);
  }
  /** `name` is the place that one waits for, if any. Once a frame. */
  update(dt: number, name?: string) {
    this.waited = name ? this.waited + dt : 0;
    const now = name && this.waited > QUIET ? name : '';
    if (now === this.shown) return;
    this.shown = now;
    this.box.classList.toggle('gone', !now);
    this.button.disabled = !now;
    if (now) this.words.textContent = `${now} is still being built. You\u2019ll land as soon as it stands.`;
  }
  dispose() { this.box.remove(); }
}
