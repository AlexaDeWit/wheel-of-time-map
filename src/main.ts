import './page.css';
import { NoWebGPU, startApp, type MapHandle } from './core/app';

declare global {
  /** For the scripted flight and the browser console. */
  interface Window { __map?: MapHandle }
}

const root = document.getElementById('app')!;
function tell(text: string, again = false) {
  const p = document.createElement('p');
  p.className = 'fatal';
  p.textContent = text;
  if (again) {
    const b = document.createElement('button');
    b.textContent = 'Reload';
    b.onclick = () => location.reload();
    p.append(document.createElement('br'), b);
  }
  root.append(p);
}

/** Where the camera was when the graphics card went away. */
interface Left { when: number; spot: Parameters<MapHandle['flight']['place']> }
const KEY = 'left-at';
function takeLeft(): Left | null {
  try { const s = sessionStorage.getItem(KEY); return s ? JSON.parse(s) as Left : null; } catch { return null; }
}
const left = takeLeft();

/** Starts over at the same spot, once. If it happens again within a minute, it leaves that to the reader. */
function startOver() {
  const map = window.__map;
  if (!map || (left && Date.now() - left.when < 60_000)) return tell('The map lost the graphics card and stopped.', true);
  const { camera, space, terrain } = map.ctx, { pos, headingDeg } = map.flight;
  const clear = camera.position.y - space.toScene(pos, terrain.elevFt(pos)).y;
  try { sessionStorage.setItem(KEY, JSON.stringify({ when: Date.now(), spot: [pos, clear, headingDeg, camera.rotation.x * 180 / Math.PI] } satisfies Left)); }
  catch { return tell('The map lost the graphics card and stopped.', true); } // without a note it could start over for ever
  const go = () => { if (!document.hidden) location.reload(); };
  document.addEventListener('visibilitychange', go);
  go();
}

startApp(root, startOver).then(
  (map) => {
    window.__map = map;
    if (left && Date.now() - left.when < 3_600_000) map.flight.place(...left.spot);
  },
  (e) => {
    if (e instanceof NoWebGPU) tell('This map needs WebGPU, which this browser does not offer. Try an up-to-date Chrome, Edge or Safari. On an older phone or computer it may not be available at all.');
    else { console.error(e); tell('The map could not start.', true); }
  },
);
