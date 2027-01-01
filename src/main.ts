import './page.css';
import { NoWebGPU, startApp, type MapHandle } from './core/app';

declare global {
  /** For the scripted flight and the browser console. */
  interface Window { __map?: MapHandle }
}

const root = document.getElementById('app')!;
startApp(root).then(
  (map) => { window.__map = map; },
  (e) => {
    if (!(e instanceof NoWebGPU)) console.error(e);
    const p = document.createElement('p');
    p.className = 'fatal';
    p.textContent = e instanceof NoWebGPU
      ? 'This map needs WebGPU, which this browser does not offer. Try an up-to-date Chrome, Edge or Safari. On an older phone or computer it may not be available at all.'
      : 'The map could not start. Reload the page to try again.';
    root.append(p);
  },
);
