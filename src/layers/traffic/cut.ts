// A shape as the traffic layers draw it: plain numbers, which a worker can make and hand over.
/** What one vessel or team is drawn from: its wood and paint, or its cloth. */
export interface Cut {
  at: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; shade: Float32Array<ArrayBuffer>;
  /** The biome whose colour dyes each corner. */
  dye: Uint8Array<ArrayBuffer>;
  /** Feet out from the rail for what is part of a sweep, else 0. */
  sweep: Float32Array<ArrayBuffer>;
  /** For cloth: the height of its yard or stay straight above, in feet, to which it is hauled up at anchor. */
  yard?: Float32Array<ArrayBuffer>;
}
/** Which way each triangle faces. */
export function facing(at: readonly number[]): Float32Array<ArrayBuffer> {
  const normal = new Float32Array(at.length);
  for (let i = 0; i < at.length; i += 9) {
    const [ux, uy, uz, vx, vy, vz] = [3, 4, 5, 6, 7, 8].map((k) => at[i + k] - at[i + (k % 3)]);
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, n = Math.hypot(x, y, z) || 1;
    for (let k = 0; k < 9; k += 3) { normal[i + k] = x / n; normal[i + k + 1] = y / n; normal[i + k + 2] = z / n; }
  }
  return normal;
}
