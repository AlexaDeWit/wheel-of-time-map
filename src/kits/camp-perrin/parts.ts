// What Perrin's camps are made of, beyond the travelers' tents and the soldiers' things: huts of logs and of boughs. The stakes, the
// carts and the Aiel's low tents are those of other kits. From The Dragon Reborn 2 and 3 and Crossroads of Twilight 5, 25 and 27. How each is
// made is ours.
import type { Form, Forms } from '../format';
import { plaza } from '../aiel/plaza';
import { parts as sisters } from '../camp-sisters/parts';
import { banners } from '../heraldry/banner';
import { Model, chance, type V } from '../model';
import { COMMAND, striped, tents } from '../travelers/tents';
import { townParts } from '../two-rivers/town-parts';

const both = (size: Form['size'], draw: (m: Model, rich: boolean) => void, more: Partial<Form> = {}): Form => ({ size, stretch: 1.4, fine: (m) => draw(m, true), plain: (m) => draw(m, false), ...more });

/** A low hut of logs with the bark on, and more logs laid side by side for a roof, which slopes to the back. Its door looks to +z. */
const LOG = { w: 8, d: 6, hi: 8.2, lo: 5.9 };
const logHut = (m: Model, rich: boolean) => {
  const { w, d, hi, lo } = LOG, roof = (z: number) => lo + ((hi - lo) * (z + d)) / (2 * d);
  if (rich) m.at(0.42).quad([-w, -1.5, d], [w, -1.5, d], [w, roof(d), d], [-w, roof(d), d]).quad([w, -1.5, -d], [-w, -1.5, -d], [-w, roof(-d), -d], [w, roof(-d), -d]); // mud between the logs
  if (rich) for (const s of [-1, 1]) { const q: V[] = [[s * w, -1.5, d], [s * w, -1.5, -d], [s * w, roof(-d), -d], [s * w, roof(d), d]]; if (s > 0) m.quad(q[0], q[1], q[2], q[3]); else m.quad(q[1], q[0], q[3], q[2]); }
  m.at(0.1).quad([-1.5, 0, d + 0.5], [1.5, 0, d + 0.5], [1.5, 5.7, d + 0.5], [-1.5, 5.7, d + 0.5]);
  if (!rich) { // the same walls seen from afar, in the tone that logs and the mud between them come to
    const k = 0.4, W = w + k, D = d + k; m.at(0.86).quad([-W, -1.5, D], [W, -1.5, D], [W, roof(d), D], [-W, roof(d), D]).quad([W, -1.5, -D], [-W, -1.5, -D], [-W, roof(-d), -D], [W, roof(-d), -D]);
    m.at(0.8).quad([W, -1.5, D], [W, -1.5, -D], [W, roof(-d), -D], [W, roof(d), D]).quad([-W, -1.5, -D], [-W, -1.5, D], [-W, roof(d), D], [-W, roof(-d), -D]);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * 4.5; m.at(0.95 + 0.1 * (i % 2)).beam([x, roof(-d - 1.4) + 0.45, -d - 1.4], [x, roof(d + 1.4) + 0.45, d + 1.4], 0.9, 4.5); }
    return;
  }
  const one = 0.95, thick = one * 0.94;
  for (let y = -1 + one / 2, i = 0; y < hi - one / 2; y += one, i++) {
    const t = 0.8 + 0.3 * chance(i, 3), over = 0.7 + 0.5 * chance(i, 5);
    for (const s of [-1, 1]) {
      if (y < roof(s * d) - 0.2) { if (s > 0 && y < 5.7) { m.at(t).beam([-w - over, y, d], [-1.5, y, d], thick, thick).beam([1.5, y, d], [w + over, y, d], thick, thick); } else m.at(t).beam([-w - over, y, s * d], [w + over, y, s * d], thick, thick); }
      const z1 = Math.min(d + over, (d * (2 * (y - lo))) / (hi - lo) - d), from = y > lo ? z1 : -d - over; if (from < d) m.at(t * 0.93).beam([s * w, y + one * 0.42, from], [s * w, y + one * 0.42, d + over], thick, thick);
    }
  }
  const n = 18; for (let i = 0; i < n; i++) { const x = -w - 1 + ((i + 0.5) * (2 * w + 2)) / n, e = 1.1 + 0.6 * chance(i, 7), wide = (2 * w + 2) / n; m.at(0.85 + 0.35 * chance(i, 9)).beam([x, roof(-d - e) + 0.45, -d - e], [x, roof(d + e) + 0.45, d + e], wide * 0.8, wide * 0.98); }
};
/** A small hut of bent poles with boughs woven through them. The needles went brown long ago. Its door looks to +z. */
const boughHut = (m: Model, rich: boolean) => {
  const R = 4.6, H = 6.3, at = (a: number, t: number, off = 0): V => { const r = (R + off) * Math.max(0, Math.cos(t * 1.57)) ** 0.7; return [r * Math.cos(a), (H + off) * Math.sin(t * 1.57), r * 1.15 * Math.sin(a)]; };
  const n = rich ? 12 : 7, k = rich ? 5 : 3;
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = (i / n) * 2 * Math.PI, b = ((i + 1) / n) * 2 * Math.PI, p = (e: number, f: number) => at(e, f / k); m.at(0.62 + 0.25 * chance(i * 7 + j, 11)).quad(p(b, j), p(a, j), p(a, j + 1), p(b, j + 1)); }
  m.at(0.1).tri([-1.4, 0, R * 1.15 + 0.35], [1.4, 0, R * 1.15 + 0.35], [0, 4.6, R * 0.95 + 0.35]);
  const tufts = rich ? 60 : 9; for (let i = 0; i < tufts; i++) { const a = i * 2.4, t = 0.06 + 0.86 * chance(i, 13); if (Math.abs(a % 6.283 - 1.571) < 0.3 && t < 0.6) continue; const p = at(a, t, 0.15), q = at(a + 0.16 * (chance(i, 15) - 0.5), Math.max(0, t - 0.26), 0.95); m.at(0.8 + 0.6 * chance(i, 17)).beam(p, q, rich ? 0.9 : 1.9, 0.3, rich); }
};

const pick = (from: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => { if (!from[n]) throw new Error(`no part ${n}`); return [n, from[n]]; }));
export const parts: Forms = {
  ...pick(sisters, 'tent-small tent-walled tent-store tent-command pavilion pavilion-stripes pavilion-poles fire-ring fire-ring-broken faggots embers tripod log-seat wash-line washing washing-b horse-line mast crates casks sacks hay lances beast-horse beast-horse-grazing wagon wagon-hoops wagon-tilt brazier field-forge tent-small-mended tent-walled-mended tent-store-mended tent-command-mended tent-round tent-four shelter-brush bedrolls water-cart stump'),
  ...pick(tents, 'tent-walled-stripes'), ...pick(plaza, 'tent-low'), ...pick(townParts, 'stake-hedge'),
  ...Object.fromEntries(Object.entries(banners).filter(([n]) => /^banner-(staff|wolfhead|manetheren|mayene|ghealdan|dragon)(-|$)/.test(n) && !/mayene-first/.test(n))),
  'tent-command-stripes': striped(COMMAND), 'log-hut': both([18.4, 9, 15.5], logHut, { stretch: 1.6 }), 'bough-hut': both([10, 7, 11.4], boughHut, { stretch: 1.5 }),
};
