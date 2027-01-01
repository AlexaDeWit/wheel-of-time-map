// The geometry of looking at a flat world. Pure functions, no DOM and no three.js.
export const RAD = Math.PI / 180;
export const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
/** How far to move towards a target in `dt` seconds. Gives the same path at any frame rate. */
export const ease = (dt: number, tau: number) => 1 - Math.exp(-dt / tau);
export const smooth = (t: number) => { const c = clamp(t, 0, 1); return c * c * (3 - 2 * c); };

export interface Lens { tanV: number; aspect: number }
export interface Ray { east: number; north: number; up: number }

/** Direction through a screen point. sx and sy run from -1 to 1, right and up. */
export function ray(lens: Lens, headingDeg: number, pitchDeg: number, sx: number, sy: number): Ray {
  const h = headingDeg * RAD, p = pitchDeg * RAD;
  const x = sx * lens.tanV * lens.aspect, y = sy * lens.tanV, n = 1 / Math.hypot(x, y, 1);
  const right = x * n, up = (y * Math.cos(p) + Math.sin(p)) * n, ahead = (Math.cos(p) - y * Math.sin(p)) * n;
  return { east: right * Math.cos(h) + ahead * Math.sin(h), north: ahead * Math.cos(h) - right * Math.sin(h), up };
}

const GRAZE = 0.18;
/** Ray length to the ground from one mile up. Near the horizon the true length runs to infinity, so from
 *  about 10 degrees below it this carries on as a straight line: dragging there stays quick but finite. */
export const reach = (up: number) => (-up > GRAZE ? -1 / up : 1 / GRAZE + (GRAZE + up) / GRAZE ** 2);

/** A pleasant tilt for a height above ground: ahead when low, down on the map when high. */
export const comfortPitch = (clearMiles: number, round = false) => {
  const between = (lo: number, hi: number) => smooth(Math.log(Math.max(clearMiles, 1e-4) / lo) / Math.log(hi / lo));
  return -1 - 9 * between(0.0015, 0.05) - 52 * between(0.05, 2500) - (round ? 28 * between(400, 8000) : 0); // a globe from far off: in the middle
};

const RHO = 1.42;
/** The smoothest way to zoom and pan together (van Wijk and Nuij, 2003). Long trips climb, cross and
 *  come down. `span` is the width of ground in view, `length` how long the trip feels. */
export function zoomPath(dist: number, span0: number, span1: number): { length: number; at(t: number): { along: number; span: number } } {
  if (dist < span0 * 1e-4) {
    const k = Math.log(span1 / span0);
    return { length: Math.abs(k) / RHO, at: (t) => ({ along: t, span: span0 * Math.exp(k * t) }) };
  }
  const r2 = RHO * RHO, d2 = r2 * r2 * dist * dist, grow = span1 * span1 - span0 * span0;
  const r0 = Math.asinh(-(grow + d2) / (2 * span0 * r2 * dist)), r1 = Math.asinh(-(grow - d2) / (2 * span1 * r2 * dist));
  const length = (r1 - r0) / RHO, c0 = Math.cosh(r0), s0 = Math.sinh(r0);
  return {
    length,
    at(t) {
      const r = r0 + RHO * length * t;
      return { along: (span0 / r2) * (c0 * Math.tanh(r) - s0) / dist, span: (span0 * c0) / Math.cosh(r) };
    },
  };
}
