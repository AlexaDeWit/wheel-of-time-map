// Choosing the time of day, and holding it. Left alone, time passes by itself.
import { clock } from '../sky/heavens';
import { h } from './dom';
import { closeOthers } from './slots';

const NAMES: [until: number, name: string][] = [[5.5, 'Night'], [8, 'Dawn'], [11, 'Morning'], [13, 'Noon'], [16, 'Afternoon'], [18.5, 'Dusk'], [24, 'Night']];
/** What people call an hour in the Westlands, where the map tells its hours. */
export const nameOf = (hour: number) => NAMES.find(([until]) => hour < until)?.[1] ?? 'Night';

const button = h('button', { class: 'hour-button', 'aria-label': 'Time of day', 'aria-expanded': 'false', 'aria-controls': 'map-hours', onclick: () => show(!!box.hidden) });
button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/></svg>';
const slider = h('input', { type: 'range', min: '0', max: '24', step: '0.1', 'aria-label': 'Time of day over the Westlands', oninput: () => { clock.hold(Math.min(23.99, +slider.value)); tell(+slider.value); } });
const name = h('span', {}), pass = h('button', { onclick: () => { if (clock.held) clock.release(); else clock.hold(clock.hour); tell(clock.hour); } });
const box = h('div', { id: 'map-hours', class: 'hours', hidden: true, role: 'group', 'aria-label': 'Time of day' }, h('p', {}, name, h('span', { class: 'quiet' }, 'over the Westlands')), slider, pass);
slider.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); }); // arrows move the slider, not the camera
slider.addEventListener('pointerup', () => slider.blur()); // and after a drag the keys fly again

function tell(hour: number) {
  const now = nameOf(hour), does = clock.held ? 'Let time pass' : 'Stop time here';
  const minutes = Math.round(hour * 10) * 6, said = `${now}, ${Math.floor(minutes / 60) % 24}:${String(minutes % 60).padStart(2, '0')}`;
  if (name.textContent !== now) name.textContent = now;
  if (slider.getAttribute('aria-valuetext') !== said) slider.setAttribute('aria-valuetext', said);
  if (pass.textContent !== does) pass.textContent = does;
}
function follow() { slider.value = String(clock.hour); tell(clock.hour); }
function show(on: boolean) {
  if (!on && box.contains(document.activeElement)) button.focus();
  if (on) closeOthers(hours.close);
  box.hidden = !on;
  button.setAttribute('aria-expanded', String(on));
  box.closest('.map-ui')?.classList.toggle('timing', on);
  if (on) follow();
}
export const hours = {
  button, box,
  close() { if (!box.hidden) show(false); },
  /** The slider goes along with the day while nobody holds it. */
  update() {
    if (!box.hidden && !clock.held) follow();
  },
};
