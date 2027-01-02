import * as rooms from './core/rooms';
import './page.css';
import { FEET_PER_MILE } from './contracts';
import { NoWebGPU, startApp, type MapHandle } from './core/app';
import { standingFt } from './core/ground';
import { endOpening } from './opening';
import { story, type StoryDate } from './story/date';
import { keepDate } from './story/kept';

declare global {
  /** For the scripted flight and the browser console. */
  interface Window { __map?: MapHandle & { story: StoryDate; rooms: typeof rooms } }
}

if (window.__opening) window.__opening.taken = true;
const root = document.getElementById('app')!;
function tell(text: string, again = false) {
  endOpening();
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

/** For a browser without WebGPU: a picture of the map, and what can fly it. */
function showStill() {
  endOpening();
  const box = document.createElement('div');
  box.className = 'still';
  box.innerHTML = `<img src="${import.meta.env.BASE_URL}still.jpg" alt="The world seen from far above, woven in thread, with the golden Wheel rising behind it.">
    <div><h1>The world of the Wheel of Time</h1>
    <p>You are looking at a picture, because this browser can’t fly the map. An up-to-date Chrome or Edge can, and so can Safari 26, and Firefox on Windows or a newer Mac. A few devices can’t manage it in any browser.</p>
    <p>This is an unofficial fan map. <a href="https://github.com/AlexaDeWit/wheel-of-time-map">See how it’s made</a></p></div>`;
  root.append(box);
}

/** Where the camera was when the graphics card went away. */
interface Left { when: number; spot?: Parameters<MapHandle['flight']['place']> }
const KEY = 'left-at';
function takeLeft(): Left | null {
  try { const s = sessionStorage.getItem(KEY); return s ? JSON.parse(s) as Left : null; } catch { return null; }
}
const left = takeLeft();
// Later reloads are the reader's own. Only the time stays, for the check below.
if (left) try { sessionStorage.setItem(KEY, JSON.stringify({ when: left.when })); } catch { /* it was read, so this can't happen */ }

/** Starts over at the same spot, once. If it happens again within a minute, it leaves that to the reader. */
function startOver() {
  const map = window.__map;
  if (!map || (left && Date.now() - left.when < 60_000)) return tell('Your device took its graphics card back, and the map had to stop.', true);
  const { camera, space, terrain } = map.ctx, { pos, headingDeg, altitudeMiles } = map.flight;
  const above = camera.position.y - space.toScene(pos, standingFt(terrain, pos)).y;
  // No ground is loaded yet when the map comes back. So in the air, height counts from the sea. On foot the ground
  // lifts the camera as it comes in, and height counts from there.
  const clear = above < 30 / FEET_PER_MILE ? above : altitudeMiles;
  try { sessionStorage.setItem(KEY, JSON.stringify({ when: Date.now(), spot: [pos, clear, headingDeg, camera.rotation.x * 180 / Math.PI] } satisfies Left)); }
  catch { return tell('Your device took its graphics card back, and the map had to stop.', true); } // without a note it could start over for ever
  if (recorder) { recorder.loseCard(); return; } // the report says so
  const go = () => { if (!document.hidden) location.reload(); };
  document.addEventListener('visibilitychange', go);
  go();
}

// A tab left open over a publish asks for files that are gone.
addEventListener('vite:preloadError', () => tell('Part of the map didn’t arrive. There may be a newer version of it.', true));

// ?record measures how smoothly the map moves on this device. It has to listen in before the map starts.
const asked = new URLSearchParams(location.search).get('record'), recorder = asked === null ? null : await import('./recorder');
recorder?.install();
if (!recorder) keepDate(story); // recordings all start at the same date, so that they can be compared

startApp(root, startOver, { times: recorder !== null }).then(
  (map) => {
    window.__map = { ...map, story, rooms };
    if (recorder) { void recorder.start(map, asked === 'short'); return; }
    if (left?.spot && Date.now() - left.when < 3_600_000) map.flight.place(...left.spot);
  },
  (e) => {
    if (e instanceof NoWebGPU) showStill();
    else { console.error(e); tell('The map couldn’t start. Loading the page again often helps.', true); }
  },
);
