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
