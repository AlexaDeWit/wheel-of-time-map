import './page.css';
import { startApp, type MapHandle } from './core/app';

declare global {
  /** For the scripted flight and the browser console. */
  interface Window { __map?: MapHandle }
}

const root = document.getElementById('app')!;
startApp(root).then(
  (map) => { window.__map = map; },
  (e) => {
    console.error(e);
    const p = document.createElement('p');
    p.className = 'fatal';
    p.textContent = 'The map could not start. Reload the page to try again.';
    root.append(p);
  },
);
