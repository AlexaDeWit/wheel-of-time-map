// Everything that flies the camera while it is held: keys, a gamepad, and the touch controls.
import type { Steer } from './rig';
import { clamp } from './view';

const KEYS: Record<string, [axis: 'ahead' | 'side' | 'turn' | 'climb' | 'nod', sign: number]> = {
  // Free flight, as in most games: where one looks, sideways, straight up and down. Not Ctrl: with W it closes the tab.
  KeyW: ['ahead', 1], KeyS: ['ahead', -1], KeyD: ['side', 1], KeyA: ['side', -1],
  Space: ['climb', 1], KeyE: ['climb', 1], KeyC: ['climb', -1], KeyQ: ['climb', -1],
  // At a steady height over the land, like the stick on a phone. The scripted flights use these too.
  ArrowUp: ['ahead', 1], ArrowDown: ['ahead', -1], ArrowRight: ['turn', 1], ArrowLeft: ['turn', -1],
  KeyR: ['climb', 1], PageUp: ['climb', 1], KeyF: ['climb', -1], PageDown: ['climb', -1],
};
const FREE = ['KeyW', 'KeyS', 'KeyD', 'KeyA', 'Space', 'KeyE', 'KeyC', 'KeyQ'];
const FAST = 3;
const held = new Set<string>();
let padSeen = false;

/** A stick with its slack taken out and a gentle start. */
export const soften = (v: number, dead = 0.12) => {
  const t = clamp((Math.abs(v) - dead) / (1 - dead), 0, 1);
  return Math.sign(v) * t ** 1.6;
};

export function listenForKeys(ready: () => boolean, touched: () => void, faceNorth: () => void, signal: AbortSignal) {
  addEventListener('keydown', (e) => {
    const t = e.target instanceof Element ? e.target : null;
    if (!ready() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (t?.closest('input, textarea, select, [contenteditable]')) return;
    // Buttons keep Space. Other focused things, such as lists, keep every key but the letters.
    const button = t?.closest('button, a, summary');
    if (button ? e.code === 'Space' : t?.closest('[role], [tabindex]') && !/^Key/.test(e.code)) return;
    if (e.code === 'KeyN' && !e.repeat) { touched(); faceNorth(); }
    if (!(e.code in KEYS)) return;
    held.add(e.code);
    e.preventDefault();
    touched();
  }, { signal });
  addEventListener('keyup', (e) => { held.delete(e.code); }, { signal });
  addEventListener('keydown', (e) => { if (e.key === 'Shift') held.add('Shift'); }, { signal });
  addEventListener('keyup', (e) => { if (e.key === 'Shift') held.delete('Shift'); }, { signal });
  addEventListener('keyup', (e) => { if (e.key === 'Meta') held.clear(); }, { signal }); // a Mac doesn't tell of keys that rise while Cmd is down
  addEventListener('blur', () => held.clear(), { signal });
  addEventListener('gamepadconnected', () => { padSeen = true; }, { signal });
}
export const dropKeys = () => held.clear();

export function readSteering(touch: Pick<Steer, 'ahead' | 'turn' | 'climb'>): Steer {
  const s: Steer = { ahead: touch.ahead, side: 0, turn: touch.turn, climb: touch.climb, nod: 0, fast: held.has('Shift') ? FAST : 1, free: FREE.some((k) => held.has(k)) };
  for (const [code, [axis, sign]] of Object.entries(KEYS)) if (held.has(code)) s[axis] += sign;
  if (padSeen) {
    let pads: (Gamepad | null)[] = [];
    try { pads = navigator.getGamepads(); } catch { padSeen = false; } // not allowed inside some frames
    const pad = pads.find((p) => p?.connected && p.mapping === 'standard');
    if (pad) {
      s.side += soften(pad.axes[0] ?? 0);
      s.ahead -= soften(pad.axes[1] ?? 0);
      s.turn += soften(pad.axes[2] ?? 0);
      s.nod -= soften(pad.axes[3] ?? 0);
      s.climb += (pad.buttons[7]?.value ?? 0) - (pad.buttons[6]?.value ?? 0);
      if (pad.buttons[5]?.pressed || pad.buttons[10]?.pressed) s.fast = FAST;
    }
  }
  for (const k of ['ahead', 'side', 'turn', 'climb', 'nod'] as const) s[k] = clamp(s[k], -1, 1);
  return s;
}
