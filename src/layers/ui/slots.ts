// Where another layer may put its own controls among search, cards and news. Only one sheet is open at a time.
import { h } from './dom';

export const slots = {
  /** Everything the page shows over the map. Sheets go straight in here. */
  root: h('div', { class: 'map-ui' }),
  /** Buttons along the top: make them with `topButton()`. */
  bar: h('div', { class: 'extra' }),
  /** A strip under the search box that stays while one flies. */
  strip: h('div', { class: 'strip' }),
  /** Along the bottom, under the cards and sheets. What stands here tells its height to the rest as `--foot`. */
  foot: h('div', { class: 'foot' }),
};

/** An icon with a word beside it, which a narrow screen leaves out. */
export function topButton(label: string, paths: string, press: () => void, name = '') {
  const b = h('button', { class: `top-button ${name}`, 'aria-label': label, title: label, onclick: press }, h('span', {}, label));
  b.insertAdjacentHTML('afterbegin', `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`);
  return b;
}

const closers = new Set<() => void>();
/** `close` must do nothing when the sheet is shut already. */
export function onOthersOpen(close: () => void) { closers.add(close); return () => { closers.delete(close); }; }
export function closeOthers(but: () => void) { for (const c of closers) if (c !== but) c(); }
