// The touch controls: a stick to fly with one thumb, climb and drop buttons, and a compass.
import './flight.css';
import { soften } from './steering';

const coarse = () => matchMedia('(pointer: coarse)').matches;
const KEYS = [
  ['Right mouse', 'hold to look around'], ['W / S', 'fly where you look, and back'], ['A / D', 'fly sideways'], ['Space / C', 'up and down, also E and Q'],
  ['Shift', 'hold to go faster'], ['Right mouse + wheel', 'set the speed'], ['Wheel', 'zoom'], ['Left mouse', 'drag the map'], ['Double click', 'go there'], ['Arrows', 'cruise at a steady height'], ['Enter', 'go in at a door, and out again'],
];
/** Someone standing, and an arrow that leaves the ground. */
const DOWN = '<circle cx="12" cy="5" r="2"/><path d="M12 8v7M8 11l4-2 4 2M12 15l-3 6M12 15l3 6"/>', RISE = '<path d="M5 20h14M12 16V4M7 9l5-5 5 5"/>';
const svg = (path: string) => `<svg viewBox="0 0 24 24" aria-hidden="true">${path}</svg>`;

export class Controls {
  /** What the thumb asks for now. */
  readonly touch = { ahead: 0, turn: 0, climb: 0 };
  private readonly box = document.createElement('div');
  private readonly knob = document.createElement('div');
  private readonly needle: HTMLElement;
  private readonly walk: HTMLButtonElement;
  private afoot = false;
  private indoors = false;
  private readonly hint = document.createElement('div');
  private readonly speed = document.createElement('p');
  private speedTimer = 0;
  private hintTimer = 0;
  private readonly seen = coarse() ? 'wot-map:flight-hint-3' : 'wot-map:flight-hint-mouse';
  private stickId: number | null = null;
  private shownHeading = NaN;
  private readonly drops: (() => void)[] = [];

  constructor(ui: HTMLElement, private readonly touched: () => void, faceNorth: () => void, landOrRise: () => void) {
    const { box, knob, touch } = this;
    box.className = 'flight-controls';
    const compass = this.button('Face north', svg('<path d="M12 3l4 9H8z" fill="currentColor"/><path d="M12 21l4-9H8z" fill="none" stroke="currentColor"/>'));
    compass.classList.add('flight-compass');
    compass.onclick = () => { touched(); faceNorth(); };
    this.needle = compass.firstElementChild as HTMLElement;
    const up = this.button('Climb', svg('<path d="M5 15l7-7 7 7"/>')), down = this.button('Descend', svg('<path d="M5 9l7 7 7-7"/>'));
    this.whileHeld(up, 1);
    this.whileHeld(down, -1);

    const stick = document.createElement('div');
    stick.className = 'flight-stick';
    stick.setAttribute('aria-hidden', 'true'); // keys do the same
    knob.className = 'flight-knob';
    stick.append(knob);
    const move = (e: PointerEvent) => {
      if (e.pointerId !== this.stickId) return;
      const r = stick.getBoundingClientRect(), most = r.width * 0.36;
      let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      const k = Math.min(1, most / Math.max(1, Math.hypot(x, y)));
      x *= k;
      y *= k;
      knob.style.transform = `translate(${x}px, ${y}px)`;
      touch.turn = soften(x / most, 0.15);
      touch.ahead = soften(-y / most);
    };
    const drop = () => { this.stickId = null; touch.ahead = touch.turn = 0; knob.style.transform = ''; };
    stick.onpointerdown = (e) => {
      if (this.stickId !== null) return;
      touched();
      this.stickId = e.pointerId;
      stick.setPointerCapture(e.pointerId);
      move(e);
    };
    stick.onpointermove = move;
    stick.onpointerup = stick.onpointercancel = stick.onlostpointercapture = (e) => { if (e.pointerId === this.stickId) drop(); };
    this.drops.push(drop);

    const column = document.createElement('div');
    column.className = 'flight-column';
    this.walk = this.button('Stand on the ground here', svg(DOWN));
    this.walk.classList.add('flight-walk');
    this.walk.onclick = () => { touched(); landOrRise(); };
    const help = this.button('Show the controls', '<span aria-hidden="true">?</span>');
    help.classList.add('flight-help');
    help.onclick = () => { if (this.hint.isConnected && this.hint.className === 'flight-hint keys') this.hint.remove(); else this.showHint(ui, true); };
    column.append(help, compass, up, down, this.walk);
    this.speed.className = 'flight-speed gone';
    this.speed.setAttribute('role', 'status');
    ui.append(this.speed);
    box.append(column, stick);
    ui.append(box);
    this.offerHint(ui);
  }

  private button(label: string, icon: string) {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.innerHTML = icon;
    b.addEventListener('click', (e) => { if (e.detail) b.blur(); }); // or Space would press it again instead of climbing
    b.oncontextmenu = (e) => e.preventDefault(); // a long press is a long climb
    return b;
  }
  private whileHeld(b: HTMLButtonElement, sign: number) {
    const drop = () => { if (this.touch.climb === sign) this.touch.climb = 0; };
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); this.touched(); this.touch.climb = sign; };
    b.onpointerup = b.onpointercancel = b.onlostpointercapture = drop;
    b.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.touch.climb = sign; } };
    b.onkeyup = b.onblur = drop;
    this.drops.push(drop);
  }

  private offerHint(ui: HTMLElement) {
    try { if (localStorage.getItem(this.seen)) return; } catch { /* storage is off: show it every time */ }
    this.showHint(ui);
  }
  /** One sentence to start with, so that the first view stays clear, or the list of every key. */
  private showHint(ui: HTMLElement, all = false) {
    const { hint } = this;
    clearTimeout(this.hintTimer);
    this.hintTimer = 0;
    hint.className = `flight-hint ${coarse() ? '' : all ? 'keys' : 'line'}`.trim();
    if (coarse()) hint.textContent = 'Drag with one finger to look around, and use the stick to fly. Two fingers slide the map, and a pinch zooms. The walking figure sets you down in the streets.';
    else if (!all) hint.textContent = 'Hold the right mouse button to look around, and press W to fly there. The ? button lists every key.';
    else {
      const list = document.createElement('dl');
      for (const [keys, what] of KEYS) {
        const dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = keys;
        dd.textContent = what;
        list.append(dt, dd);
      }
      hint.replaceChildren(list);
    }
    ui.append(hint);
  }
  /** Says for a moment how fast one flies now. */
  showSpeed(gear: number) {
    this.speed.textContent = `Speed × ${gear < 1 ? gear.toFixed(2) : gear.toFixed(1)}`;
    this.speed.classList.remove('gone');
    clearTimeout(this.speedTimer);
    this.speedTimer = window.setTimeout(() => this.speed.classList.add('gone'), 1200);
  }
  /** The first move shows that the hint has done its job. */
  dismissHint() {
    if (!this.hint.isConnected || this.hintTimer) return;
    // With a mouse the first move is often an accident, and the keys take a while to read.
    this.hintTimer = window.setTimeout(() => {
      this.hint.classList.add('gone');
      this.hintTimer = window.setTimeout(() => this.hint.remove(), 1500);
    }, coarse() ? 0 : 7000);
    try { localStorage.setItem(this.seen, '1'); } catch { /* storage is off */ }
  }

  drop() { for (const d of this.drops) d(); }
  set enabled(on: boolean) { this.box.classList.toggle('off', !on); if (!on) this.drop(); }
  update(headingDeg: number, afoot: boolean, indoors = false) {
    if (afoot !== this.afoot || indoors !== this.indoors) {
      this.afoot = afoot;
      this.indoors = indoors;
      this.walk.innerHTML = svg(afoot ? RISE : DOWN);
      this.walk.setAttribute('aria-label', indoors ? 'Go outside and rise into the air' : afoot ? 'Rise into the air' : 'Stand on the ground here');
    }
    const h = Math.round(headingDeg);
    if (h === this.shownHeading) return;
    this.shownHeading = h;
    this.needle.style.transform = `rotate(${-h}deg)`;
  }
  dispose() { this.box.remove(); this.hint.remove(); this.speed.remove(); }
}
