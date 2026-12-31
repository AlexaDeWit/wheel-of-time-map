// Occlusion culling for a world where everything stands on the ground.
//
// Seen from the camera, each compass direction has a skyline. Anything farther away whose top is below that
// skyline is hidden. Ground, city blocks and walls are all solid from their top down, so one table serves
// them all: for each direction and distance, the steepest slope blocked by things no farther than that.
// Every shortcut below errs towards "not blocked".

/** Directions round the full circle. */
export const BINS = 1024;
const RINGS = 72, SUBSTEPS = 2;
/** Skylines are lowered by this slope, about 3 pixels, since the ground drawn far away is simplified. */
const GROUND_SLACK = 0.004;
/** Directions between two looks at the ground. Its cells are coarser than a bin. */
const RAY = 4;
const TAU = Math.PI * 2;
const SIN = Float64Array.from({ length: BINS + 1 }, (_, i) => Math.sin((i / BINS) * TAU));
const COS = Float64Array.from({ length: BINS + 1 }, (_, i) => Math.cos((i / BINS) * TAU));

export interface Ground {
  /** Heights asked for next lie at this distance. False if nothing is known that far out. */
  at(distance: number): boolean;
  /** A height known to be at or below what is drawn there, or -Infinity. */
  low(x: number, z: number): number;
}

/** Everything here is in miles from the camera: x east, z south, y up from the camera's own height. */
export class Horizon {
  /** [ring * BINS + bin] = slope blocked by distance dist[ring]. */
  private readonly slope = new Float32Array(RINGS * BINS);
  private readonly dist = new Float64Array(RINGS);
  private firstLog = 0;
  private perLog = 1;
  /** Bins in view: `bins` of them from `from`, going round past the end. */
  private from = 0;
  private bins = BINS;

  begin(near: number, far: number, fromBin: number, bins: number, ground: Ground) {
    const { slope, dist } = this, ratio = (far / near) ** (1 / (RINGS - 1));
    this.firstLog = Math.log(near);
    this.perLog = 1 / Math.log(ratio);
    this.from = ((fromBin % BINS) + BINS) % BINS;
    this.bins = Math.min(BINS, bins);
    slope.fill(-Infinity);
    for (let r = 0; r < RINGS; r++) dist[r] = near * ratio ** r;
    const firstRay = Math.floor(this.from / RAY), rays = Math.ceil((this.from + this.bins) / RAY) - firstRay;
    for (let r = 1; r < RINGS; r++) for (let s = 1; s <= SUBSTEPS; s++) {
      const d = dist[r - 1] * ratio ** (s / SUBSTEPS);
      if (!ground.at(d)) continue;
      let before = -Infinity;
      for (let k = 0; k <= rays; k++) {
        const a = ((firstRay + k) * RAY) % BINS, here = ground.low(SIN[a] * d, -COS[a] * d) / d;
        // The directions between two rays are blocked only if the ground is high enough on both.
        const v = Math.min(before, here) - GROUND_SLACK;
        if (v > -Infinity) {
          const start = r * BINS + (a + BINS - RAY) % BINS;
          for (let i = start; i < start + RAY; i++) if (v > slope[i]) slope[i] = v;
        }
        before = here;
      }
    }
  }

  /** A solid upright box: centre, half sizes, turn about y, and the height of its top. */
  box(x: number, z: number, halfW: number, halfD: number, turn: number, top: number) {
    const c = Math.cos(turn), s = Math.sin(turn);
    // The box's own frame: u along its width, v along its depth, with the camera at (cu, cv).
    const cu = -(x * c - z * s), cv = -(x * s + z * c);
    // Too close: the near plane may be cutting into it.
    if (Math.hypot(Math.max(0, Math.abs(cu) - halfW), Math.max(0, Math.abs(cv) - halfD)) < this.dist[0]) return;
    const middle = Math.atan2(x, -z);
    let lo = 0, hi = 0;
    for (const su of [-1, 1]) for (const sv of [-1, 1]) {
      const u = su * halfW, v = sv * halfD, px = x + u * c + v * s, pz = z - u * s + v * c;
      let d = Math.atan2(px, -pz) - middle;
      if (d > Math.PI) d -= TAU; else if (d < -Math.PI) d += TAU;
      lo = Math.min(lo, d); hi = Math.max(hi, d);
    }
    const first = Math.ceil(((middle + lo) / TAU) * BINS), last = Math.floor(((middle + hi) / TAU) * BINS);
    let inBefore = 0, outBefore = 0;
    for (let k = first; k <= last; k++) {
      const a = ((k % BINS) + BINS) % BINS, dx = SIN[a], dz = -COS[a];
      const du = dx * c - dz * s, dv = dx * s + dz * c;
      let tIn = 0, tOut = Infinity;
      if (Math.abs(du) > 1e-9) { const p = (-halfW - cu) / du, q = (halfW - cu) / du; tIn = Math.max(tIn, Math.min(p, q)); tOut = Math.min(tOut, Math.max(p, q)); }
      if (Math.abs(dv) > 1e-9) { const p = (-halfD - cv) / dv, q = (halfD - cv) / dv; tIn = Math.max(tIn, Math.min(p, q)); tOut = Math.min(tOut, Math.max(p, q)); }
      if (k > first && tIn < tOut && inBefore < outBefore) {
        // From below, the near edge of the top sets the skyline. From above, the far edge does.
        const d = top >= 0 ? Math.max(tIn, inBefore) : Math.min(tOut, outBefore);
        const r = Math.ceil((Math.log(d) - this.firstLog) * this.perLog - 1e-9);
        if (r >= 0 && r < RINGS) {
          const i = r * BINS + (a + BINS - 1) % BINS, v = top / d;
          if (v > this.slope[i]) this.slope[i] = v;
        }
      }
      inBefore = tIn; outBefore = tOut;
    }
  }

  /** After the last box: whatever blocks at one distance blocks everything beyond it. */
  finish() {
    const { slope } = this;
    for (let i = BINS; i < slope.length; i++) if (slope[i - BINS] > slope[i]) slope[i] = slope[i - BINS];
  }

  /** True only if nothing of an upright cylinder can be seen. `top` is its height above the camera. */
  hides(x: number, z: number, radius: number, top: number): boolean {
    const away = Math.hypot(x, z), near = away - radius;
    if (near <= this.dist[0]) return false;
    const r = Math.min(RINGS - 1, Math.floor((Math.log(near) - this.firstLog) * this.perLog));
    const steepest = top >= 0 ? top / near : top / (away + radius);
    const middle = Math.atan2(x, -z), half = Math.asin(Math.min(1, radius / away));
    const first = Math.floor(((middle - half) / TAU) * BINS), last = Math.floor(((middle + half) / TAU) * BINS);
    let inView = 0;
    for (let k = first; k <= last; k++) {
      const a = ((k % BINS) + BINS) % BINS;
      if ((a - this.from + BINS) % BINS >= this.bins) continue; // that part is off screen
      inView++;
      if (this.slope[r * BINS + a] <= steepest) return false;
    }
    return inView > 0;
  }
}
