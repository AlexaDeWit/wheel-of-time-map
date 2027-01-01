// Where another layer may put its own controls among search, cards and news. Only one sheet is open at a time.
import { h } from './dom';

export const slots = {
  /** Everything the page shows over the map. Sheets go straight in here. */
  root: h('div', { class: 'map-ui' }),
  /** Buttons beside the search box. */
  bar: h('div', { class: 'extra' }),
  /** A strip under the search box that stays while one flies. */
  strip: h('div', { class: 'strip' }),
};

const closers = new Set<() => void>();
/** `close` must do nothing when the sheet is shut already. */
export function onOthersOpen(close: () => void) { closers.add(close); return () => { closers.delete(close); }; }
export function closeOthers(but: () => void) { for (const c of closers) if (c !== but) c(); }
