// Finds jumps in a run of frames. No browser here, so it can be tested alone.
const median = (of) => [...of].sort((a, b) => a - b)[of.length >> 1] ?? 0;
/** How much more than its neighbours a block must change to count, in steps of 255. */
const LEAST = 4;

/** `diffs[i][b]`: how much block b changed from frame i to i + 1. One entry for each frame in which blocks jump. */
export function jumps(diffs, cols, around = 4) {
  const out = [];
  for (let i = 1; i < diffs.length - 1; i++) {
    const near = diffs.slice(Math.max(0, i - around), i + around + 1);
    let n = 0, by = 0;
    const box = [Infinity, Infinity, -1, -1];
    diffs[i].forEach((d, b) => {
      // Fine patterns sliding by make a block flicker, so it is measured against its busier neighbours too.
      const usual = Math.max(median(near.map((f) => f[b])), ...[-1, 1].map((k) => diffs[i + k][b]));
      if (d < usual * 1.6 + LEAST) return;
      const x = b % cols, y = Math.floor(b / cols);
      n++; by += d - usual;
      box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
    });
    if (n) out.push({ frame: i, share: n / diffs[i].length, by: by / n, box });
  }
  return out;
}
/** Percent of the picture that jumps in a second of flight, and the worst frames. */
export function summary(found, frames, most = 4) {
  return { share: (found.reduce((a, j) => a + j.share, 0) * 100) / (frames / 60), frames: found.length, worst: [...found].sort((a, b) => b.share * b.by - a.share * a.by).slice(0, most) };
}

/** A square picture made smaller: the mean colour of each cell, over `part` of its width round the middle. */
function shrink(rgba, side, cells, part) {
  const out = new Float32Array(cells * cells * 3), size = (side * part) / cells, from = (side * (1 - part)) / 2;
  for (let r = 0; r < cells; r++) for (let c = 0; c < cells; c++) {
    let n = 0;
    for (let y = Math.floor(from + r * size); y < from + (r + 1) * size; y++) for (let x = Math.floor(from + c * size); x < from + (c + 1) * size; x++, n++) for (let k = 0; k < 3; k++) out[(r * cells + c) * 3 + k] += rgba[(y * side + x) * 4 + k];
    for (let k = 0; k < 3; k++) out[(r * cells + c) * 3 + k] /= n;
  }
  return out;
}
/** Compares a view straight down with one from `times` as high. For each part of the first that holds a clear shape,
 *  looks for it in the second, where it should be and round about. share: of those that lie elsewhere. */
export function drift(low, high, side, times) {
  const cells = 64, B = 10, reach = 5, a = shrink(low, side, cells, 1), b = shrink(high, side, cells, 1 / times);
  let clear = 0, moved = 0, most = 0;
  for (let r = reach; r + B + reach <= cells; r += 5) for (let c = reach; c + B + reach <= cells; c += 5) {
    const at = (dx, dy) => { // how alike, -1 to 1
      let xy = 0, xx = 0, yy = 0;
      for (let k = 0; k < 3; k++) {
        let ma = 0, mb = 0;
        for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) { ma += a[((r + y) * cells + c + x) * 3 + k]; mb += b[((r + y + dy) * cells + c + x + dx) * 3 + k]; }
        ma /= B * B; mb /= B * B;
        for (let y = 0; y < B; y++) for (let x = 0; x < B; x++) {
          const u = a[((r + y) * cells + c + x) * 3 + k] - ma, v = b[((r + y + dy) * cells + c + x + dx) * 3 + k] - mb;
          xy += u * v; xx += u * u; yy += v * v;
        }
      }
      return [xy / Math.sqrt(xx * yy || 1), xx / (B * B * 3)];
    };
    const [here, contrast] = at(0, 0);
    if (contrast < 150) continue; // nothing to hold on to
    let best = here, off = 0;
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) { const [v] = at(dx, dy); if (v > best) { best = v; off = Math.hypot(dx, dy); } }
    if (best < 0.6) continue; // not there at all: simplified away
    clear++;
    if (off >= 2 && best > here + 0.15) { moved++; most = Math.max(most, (off * side) / cells); }
  }
  return { share: clear ? moved / clear : 0, clear, most };
}
