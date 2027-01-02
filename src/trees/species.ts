// The trees by species, in feet at the size of a grown one. What the books say of a species is beside it; the rest of
// its looks follows the real tree it is named for. Which grow where is in world/trees.json.
import { add, chance, Cloth, cross, mid, TAU, unit, type Form, type Level, type Packed, type V } from './sheets';

/** In this order on the graphics card. */
export const SPECIES = ['oak', 'leatherleaf', 'pine', 'fir', 'ash', 'paperbark', 'sourgum', 'willow', 'olive', 'cypress', 'fruit', 'jungle', 'scrub', 'blighted', 'clawing', 'ancient-oak'] as const;
export type Species = (typeof SPECIES)[number];

/** One bough's worth of cloth. Round ones are domes with a hem; skirts hang in points, as needles do; curtains hang long. */
interface Bough { at: V; r: number; h: number; kind?: 'round' | 'skirt' | 'curtain'; /** Brightness. */ tone: number; /** How far the hem hangs, in feet. */ hang?: number }
interface Plan {
  size: readonly [wide: number, tall: number];
  trunk: { r: number; top: number; /** How much wider at the foot, and how deep its ridges are. */ flare: number; ridge: number; lean?: V; roots?: number; /** Feet from the middle to where its roots go under, if they run on over the ground. */ runs?: number };
  boughs: Bough[];
  /** Strips round a bough from afar, pleats in its hem, and how deep they are. */
  sides: number; pleat: number;
  /** Leaves on a bough under one's eyes: how many to a hundred square feet, how long in feet, and how wide for that. */
  leaf: { thick: number; long: number; wide: number; /** The share that is black with disease. */ sick?: number };
  /** Limbs leave the trunk from here up. */
  fork?: number; limb?: number;
  /** Each limb ends in bare fingers this many feet long. */
  claw?: number;
  /** How far the trunk winds from side to side, for its thickness. */
  twist?: number;
  /** Splits in the bark that ooze sap, in the dye of its leaves. */
  sap?: number;
}

/** Cloth over one bough. */
function drape({ at: [x, y, z], r, h, kind = 'round', tone, hang = 0 }: Bough, { sides, pleat }: Plan, n: number, mass: V): Form {
  const spin = chance(n, 3) * TAU, lop = 0.06 + 0.06 * chance(n, 4);
  const shape = (v: number): [out: number, up: number] => {
    if (kind === 'skirt') return [(1 - v) ** 0.85, v - (hang / h) * (1 - v) ** 3];
    if (kind === 'curtain') return v < 0.5 ? [0.9 + 0.1 * Math.sin(v * Math.PI), (-hang / h) * (1 - 2 * v)] : [Math.cos((v - 0.5) * Math.PI), Math.sin((v - 0.5) * Math.PI)];
    const a = -0.5 + (0.5 + Math.PI / 2) * v;
    return [Math.cos(a), (Math.sin(a) + 0.48) / 1.48 - (hang / h) * (1 - v) ** 4];
  };
  const deep = kind === 'skirt' ? 1.7 : kind === 'curtain' ? 0.7 : 1; // points reach further than folds
  return {
    at(u, v, level) {
      const a = u * TAU + spin, [out, up] = shape(v), low = (1 - v) ** 0.7;
      // Folds: one to a strip in the middle distance, two under one's eyes, and the hem dips where they stand out.
      const one = level > 0 ? -Math.cos(u * sides * TAU) : 0, two = level > 1 ? -Math.cos(u * sides * 2 * TAU) : 0, fold = (one * 0.6 + two * 0.55) * pleat * low * deep;
      const wide = r * out * (1 + lop * Math.sin(2 * a + n) + fold), sag = kind === 'round' ? 0.5 : 0.9;
      return [x + wide * Math.cos(a), y + h * up - fold * r * sag * (1 - v) ** 2, z + wide * Math.sin(a)];
    },
    out(u, v) {
      const a = u * TAU + spin, [o, up] = shape(v), own: V = unit([o * Math.cos(a), kind === 'skirt' ? 0.55 : Math.max(0.1, (up - 0.25) * 1.3), o * Math.sin(a)]);
      return unit(add(own, unit([x + r * o * Math.cos(a) - mass[0], y + h * up - mass[1], z + r * o * Math.sin(a) - mass[2]]), 0.55)); // and a part of the whole crown
    },
    tone(u, v, level) {
      const fold = level > 1 ? 0.07 * Math.cos(u * sides * 2 * TAU + 1) : level > 0 ? 0.05 * Math.cos(u * sides * TAU + 1) : 0;
      return tone * (0.76 + 0.4 * v - fold);
    },
  };
}
/** The dark side of a bough, seen from under the tree. */
const lining = (form: Form, { at: [x, y, z], h, tone }: Bough): Form => ({
  at: (u, v, level) => { const p = form.at(u, 0, level); return mid(p, [x, y + h * 0.16, z], v); },
  out: (u, v) => { const o = form.out(u, 0); return unit([o[0] * (1 - v), -0.5, o[2] * (1 - v)]); },
  tone: (u, v) => tone * (0.5 + 0.06 * Math.cos(u * 40) - 0.1 * v),
});
/** A round limb along a bent line from a to b. */
function limb(a: V, b: V, from: number, to: number, bend: number, seed: number): Form & { line(v: number): V } {
  const way = unit(add(b, a, -1)), side = unit(cross(way, Math.abs(way[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), up = cross(side, way), knee = 0.35 + 0.3 * chance(seed, 8), off = (chance(seed, 9) - 0.5) * bend;
  const line = (v: number): V => { const arc = Math.sin(Math.min(1, v / knee) * Math.PI * 0.5) * Math.sin(Math.PI * v), p = mid(a, b, v); return add(add(p, [0, -1, 0], bend * 0.5 * arc), side, off * arc); };
  const ring = (u: number): V => add(add([0, 0, 0], side, Math.cos(u * TAU)), up, -Math.sin(u * TAU));
  return {
    line,
    at: (u, v, level) => add(line(v), ring(u), (from + (to - from) * v) * (level > 1 ? 1 + 0.12 * Math.cos(u * 3 * TAU + v * 9) : 1)),
    out: (u) => ring(u),
    tone: (u, v, level) => 0.95 - 0.25 * v + (level > 1 ? 0.14 * Math.cos(u * 3 * TAU) : 0),
  };
}
/** The trunk: ridged bark, and a foot that spreads into roots. */
function bole({ r, top, flare, ridge, lean = [0, 0, 0], roots = 5, runs }: Plan['trunk'], seed: number, twist = 0): Form {
  return {
    at(u, v, level) {
      const a = u * TAU, y = -2 + (top + 2) * v, foot = Math.exp(-Math.max(0, y) / (runs ? 5 : r * 1.3)), rough = level > 1 ? ridge * (Math.cos(u * 9 * TAU) * 0.6 + 0.4 * Math.sin(u * 4 * TAU + y * 0.35)) : 0;
      const wide = r * (1 - 0.55 * v) * (1 + rough) + flare * foot * (level ? 0.55 + 0.75 * Math.max(0, Math.cos(u * roots * TAU + seed)) : 0.7);
      const s = Math.sin(v * Math.PI * 1.1) * r * 0.5, w = twist * r * v;
      return [wide * Math.cos(a) + lean[0] * v * v + s + w * Math.sin(v * 9), y + lean[1] * v, wide * Math.sin(a) + lean[2] * v * v - s * 0.6 + w * Math.cos(v * 7.5)];
    },
    out: (u) => [Math.cos(u * TAU), 0.1, Math.sin(u * TAU)],
    tone: (u, v, level) => (level > 1 ? 0.94 + 0.17 * Math.cos(u * 9 * TAU) + 0.06 * Math.sin(v * 60 + u * 25) : 0.95),
  };
}

/** Leaves over a bough, laid like shingles from the hem up, each a tongue of cloth folded along its middle. */
function leaves(c: Cloth, form: Form, b: Bough, n: number, { leaf: { thick, long, wide, sick = 0 } }: Plan, lush: number) {
  thick *= lush; long /= Math.sqrt(lush);
  const kind = b.kind ?? 'round', tall = kind === 'curtain' ? b.h + (b.hang ?? 0) : b.h, area = TAU * b.r * (kind === 'skirt' ? Math.hypot(b.r, b.h) * 0.5 : tall), rows = Math.max(3, Math.round(tall / (long * (kind === 'skirt' ? 0.75 : 0.62)))), all = (area / 100) * thick;
  for (let k = 0; k < rows; k++) {
    const v = ((k + 0.3) / rows) * 0.93, ring = Math.max(0.12, Math.hypot(...add(form.at(0, v, 1), form.at(0.5, v, 1), -1)) / 2 / b.r), count = Math.max(4, Math.round((all / rows) * ring * 1.35));
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5 * (k % 2) + 0.35 * (chance(i, k + n * 31) - 0.5)) / count, at = form.at(u, v, 2), up = form.at(u, Math.min(1, v + 0.05), 2), side = form.at(u + 0.02, v, 2);
      const down = unit(add(at, up, -1)), across = unit(add(side, at, -1)), face = unit(cross(across, down)), out = form.out(u, v);
      const l = long * (0.75 + 0.5 * chance(i + 50, k + n * 17)), w = l * wide, lift = l * (kind === 'skirt' ? 0.1 : 0.16);
      const back = add(add(at, down, -l * 0.35), face, 0.08 * l), tip = add(add(at, down, l * 0.72), face, lift + 0.12 * l), mids = add(add(at, down, l * 0.12), face, lift + 0.1 * l);
      const left = add(add(add(at, down, l * 0.08), across, -w), face, lift * 0.25), right = add(add(add(at, down, l * 0.08), across, w), face, lift * 0.25);
      const tone = form.tone(u, v, 1) * (0.86 + 0.5 * chance(i, k + n * 13) ** 1.5) * (chance(i + 90, k + n * 7) < sick ? 0.24 : 1);
      c.leaf(back, left, mids, out, tone * 0.88, at).leaf(left, tip, mids, out, tone * 0.88, at).leaf(back, mids, right, out, tone * 1.1, at).leaf(mids, tip, right, out, tone * 1.1, at);
      if (v < 0.2 || kind === 'skirt') { const below: V = [out[0], -0.4, out[2]]; c.leaf(left, right, tip, below, tone * 0.55, at); } // what hangs over the hem shows its back
    }
  }
}

function build(plan: Plan, level: Level, lush: number): Cloth {
  const c = new Cloth(level), { trunk, boughs, sides, fork = trunk.top * 0.45, limb: thick = trunk.r * 0.4 } = plan;
  const mass = boughs.reduce<V>((m, b) => add(m, [b.at[0], b.at[1] + b.h * 0.3, b.at[2]], 1 / boughs.length), [0, 0, 0]);
  const stem = bole(trunk, 1, plan.twist), axis = (y: number): V => { const v = Math.min(1, Math.max(0, (y + 2) / (trunk.top + 2))); return mid(stem.at(0, v, 0), stem.at(0.5, v, 0), 0.5); };
  if (trunk.runs) {
    const { r, flare, roots = 5, runs } = trunk, foot = r + flare * 0.9;
    c.lay(stem, 9, [0, 0.045, 0.1, 0.2, 1], { bark: true, fine: [2, 3] });
    for (let i = 0; i < roots; i++) { // each on from a ridge of the foot, its own way, and under
      const a = (i * TAU - 1) / roots, b = a + 0.5 * (chance(i, 31) - 0.5), far = runs * (0.75 + 0.35 * chance(i, 32)), from: V = [foot * 0.72 * Math.cos(a), 0.3, foot * 0.72 * Math.sin(a)];
      c.lay(limb(from, [far * Math.cos(b), -1.6, far * Math.sin(b)], flare * 0.34, 0.5, -runs * 0.12, i + 60), 3, [0, 0.35, 0.7, 1], { bark: true, born: 1, home: from, fine: [1, 2] });
    }
  } else if (trunk.r) c.lay(stem, 4, plan.twist ? [0, 0.14, 0.4, 0.7, 1] : [0, 0.14, 1], { bark: true, fine: [2, 3] });
  for (let k = 0; k < (plan.sap ?? 0); k++) { // it runs down from a split like pus from a sore
    const u0 = chance(k, 61), v0 = 0.2 + 0.5 * chance(k, 62), long = 0.1 + 0.12 * chance(k, 63), at = (u: number, v: number): V => add(stem.at(u0 + (u - 0.5) * 0.11 * (0.3 + 0.7 * Math.sin(Math.PI * (0.12 + 0.8 * v))), v0 - long * (1 - v), 1), stem.out(u0 + (u - 0.5) * 0.11, 0), 0.16 * trunk.r);
    c.lay({ at, out: () => stem.out(u0, 0), tone: () => 1.15 }, 2, [0, 0.5, 1], { born: 1, home: stem.at(u0, v0, 0) });
  }
  boughs.forEach((b, n) => {
    const form = drape(b, plan, n, mass), rows = b.kind === 'skirt' ? [0, 1] : b.kind === 'curtain' ? [0, 0.5, 1] : [0, 0.5, 1];
    c.lay(form, sides, rows, { fine: [2, 2] });
    c.lay(lining(form, b), sides * 2, [0, 1], { under: true, born: 1, home: form.at(0, 0.3, 0), fine: [1, 2] });
    const reach = Math.hypot(b.at[0], b.at[2]);
    if (trunk.r && b.kind !== 'skirt' && reach > trunk.r * 2) {
      const from = axis(Math.max(fork, b.at[1] - reach * 0.75)), to: V = [b.at[0], b.at[1] + b.h * 0.3, b.at[2]];
      const arm = limb(from, to, thick, thick * 0.06, reach * 0.35, n);
      c.lay(arm, 3, [0, 0.35, 0.7, 1], { bark: true, born: 1, home: from, fine: [1, 2] });
      if (level === 2) for (const s of [-1, 1]) { // and two branches off it
        const o = arm.line(0.45 + 0.1 * s), e: V = [b.at[0] + s * b.r * 0.5 * (b.at[2] / (reach || 1)), b.at[1] + b.h * 0.35, b.at[2] - s * b.r * 0.5 * (b.at[0] / (reach || 1))];
        c.lay(limb(o, e, thick * 0.5, 0.02, reach * 0.2, n + 20 * s + 40), 4, [0, 0.5, 1], { bark: true, born: 2, home: o });
      }
    }
    if (plan.claw) for (let k = 0; k < 4; k++) { // fingers that hook back at the tip
      const a = Math.atan2(b.at[2], b.at[0]) + (k - 1.5) * 0.75, from: V = [b.at[0], b.at[1] + b.h * 0.3, b.at[2]], far = plan.claw * (0.7 + 0.5 * chance(k, n + 50));
      c.lay(limb(from, add(from, unit([Math.cos(a), 0.75 - 0.6 * chance(k, n + 51), Math.sin(a)]), far), thick * 0.3, 0.03, -far * 1.1, n * 5 + k), 3, [0, 0.35, 0.7, 1], { bark: true, born: 1, home: from, fine: [1, 2] });
    }
    if (level === 2) leaves(c, form, b, n, plan, lush);
  });
  return c;
}

/** Boughs in a ring round the trunk, each a little different. */
const ring = (n: number, far: number, y: number, r: number, h: number, tone: number, turn = 0, more: Partial<Bough> = {}): Bough[] => Array.from({ length: n }, (_, i) => {
  const a = ((i + turn + 0.45 * (chance(i + 5, n + Math.round(y)) - 0.5)) / n) * TAU, k = 0.8 + 0.34 * chance(i, n + Math.round(y)), d = far * (0.82 + 0.3 * chance(i + 9, n + Math.round(y)));
  return { at: [d * Math.cos(a), y + h * 0.75 * (chance(i + 3, n + Math.round(y)) - 0.5), d * Math.sin(a)], r: r * k, h: h * k, tone: tone * (0.94 + 0.12 * chance(i, 77)), ...more };
});
/** Skirts one over the other, narrowing to the top. */
const tiers = (n: number, from: number, to: number, r: number, hang: number, slim = 0.85): Bough[] => Array.from({ length: n }, (_, i) => {
  const t = i / n, step = (to - from) / n;
  return { at: [0, from + step * i, 0], r: r * (1 - t) ** slim, h: step * (i === n - 1 ? 1 : 1.75), kind: 'skirt', tone: 0.72 + 0.62 * t, hang: hang * (1 - t * 0.6) };
});
const middle = (x: number, y: number, z: number, r: number, h: number, tone: number, more: Partial<Bough> = {}): Bough => ({ at: [x, y, z], r, h, tone, ...more });

const plans: Record<Species, Plan> = {
  // Evergreen in the books (TPoD 23), and so large that nothing grows beneath: limbs as thick as trees, arched down to the ground (KoD 8).
  oak: {
    size: [84, 72], trunk: { r: 3.2, top: 46, flare: 3.4, ridge: 0.1 }, sides: 4, pleat: 0.11, leaf: { thick: 9, long: 4.2, wide: 0.34 }, fork: 13, limb: 1.5,
    boughs: [...ring(5, 25, 20, 16, 20, 0.78), ...ring(3, 13, 38, 16, 20, 1, 0.4), middle(2, 52, -1, 14, 18, 1.24)],
  },
  // Tall, with fissured bark and broad, tough, dark leaves all winter (EotW 13, TGH 49, KoD 4). No such tree is known to us.
  leatherleaf: {
    size: [56, 96], trunk: { r: 2.4, top: 78, flare: 1.9, ridge: 0.13 }, sides: 4, pleat: 0.1, leaf: { thick: 5.4, long: 5.6, wide: 0.4 }, fork: 24, limb: 0.9,
    boughs: [...ring(4, 14, 28, 13.5, 20, 0.74), ...ring(3, 11, 46, 13, 20, 0.94, 0.5), ...ring(2, 5.5, 62, 11.5, 18, 1.12, 0.2), middle(0, 77, 0, 8.5, 18, 1.3)],
  },
  // Three needles together, forty paces tall at the most, with limbs spread wide above bare trunks (TGS 20 and 34, KoD 8).
  pine: {
    size: [50, 100], trunk: { r: 1.8, top: 92, flare: 1.1, ridge: 0.11, lean: [2, 0, 1] }, sides: 5, pleat: 0.17, leaf: { thick: 10, long: 4.4, wide: 0.17 }, fork: 40, limb: 0.6,
    boughs: [...ring(3, 14, 48, 11, 9, 0.76), ...ring(3, 11.5, 63, 11, 9, 0.96, 0.5), ...ring(2, 6, 76, 10.5, 10, 1.12, 0.2), middle(2, 87, 1, 9, 12, 1.32)],
  },
  // Towering, and dark to the ground. Hemlock, cedar and the Waterwood's cone-shaped redoil stand in this shape too.
  fir: { size: [46, 108], trunk: { r: 1.9, top: 88, flare: 1.1, ridge: 0.08 }, sides: 6, pleat: 0.15, leaf: { thick: 6.5, long: 5, wide: 0.24 }, boughs: tiers(8, 10, 108, 21, 5) },
  // Tall and round-topped (TSR 40). Elm, hickory and beech stand in this shape too.
  ash: {
    size: [54, 86], trunk: { r: 2.1, top: 62, flare: 1.6, ridge: 0.08 }, sides: 4, pleat: 0.1, leaf: { thick: 9, long: 4, wide: 0.27 }, fork: 26, limb: 0.9,
    boughs: [...ring(4, 14.5, 36, 13, 21, 0.8), ...ring(3, 9, 53, 13.5, 21, 1.02, 0.5), middle(0, 67, 0, 12, 19, 1.28)],
  },
  // A white slash in the forest (TGH 35), like a birch.
  paperbark: {
    size: [32, 68], trunk: { r: 1, top: 60, flare: 0.5, ridge: 0.03, lean: [2, 0, -1] }, sides: 4, pleat: 0.13, leaf: { thick: 13, long: 2.7, wide: 0.36 }, fork: 20, limb: 0.36,
    boughs: [...ring(3, 8.5, 26, 7, 13, 0.84, 0, { hang: 2 }), ...ring(3, 6, 40, 6.6, 12, 1.02, 0.5, { hang: 1.5 }), middle(1.5, 53, -1, 6, 15, 1.26)],
  },
  // Smaller than the oaks and pines round it (NS 21, KoD 4), in level storeys, as sourgums and sweetgums grow.
  sourgum: {
    size: [42, 56], trunk: { r: 1.5, top: 47, flare: 1.1, ridge: 0.09 }, sides: 5, pleat: 0.12, leaf: { thick: 10, long: 3.5, wide: 0.38 }, fork: 11, limb: 0.7,
    boughs: [...ring(4, 12, 16, 9.5, 9, 0.78), ...ring(3, 9.5, 28, 9, 9, 0.96, 0.5), ...ring(2, 5, 38, 8.5, 9, 1.12), middle(0, 46, 0, 6.5, 10, 1.3)],
  },
  // Hanging branches that hide a camp beneath them (TFoH 9).
  willow: {
    size: [52, 46], trunk: { r: 2.2, top: 32, flare: 1.8, ridge: 0.11, lean: [2, 0, 2] }, sides: 5, pleat: 0.13, leaf: { thick: 9, long: 5.6, wide: 0.13 }, fork: 10, limb: 1,
    boughs: [...ring(5, 15, 23, 9.5, 10, 0.84, 0, { kind: 'curtain', hang: 17 }), ...ring(3, 7, 32, 9.5, 11, 1.08, 0.4, { kind: 'curtain', hang: 13 }), middle(1, 38, 1, 7, 8, 1.28)],
  },
  // Squat and gnarled, with dark leaves, in rows (TPoD 24, KoD 11).
  olive: {
    size: [26, 20], trunk: { r: 1.5, top: 11, flare: 1.3, ridge: 0.2, lean: [1.5, 0, -1] }, sides: 4, pleat: 0.13, leaf: { thick: 22, long: 2, wide: 0.24 }, fork: 4, limb: 0.7,
    boughs: [...ring(4, 7, 7.5, 5.8, 7.5, 0.84), middle(1, 12, -0.5, 6, 8, 1.14)],
  },
  // Spidery, over gnarled roots that spread like fingers (ToM prologue).
  cypress: {
    size: [38, 78], trunk: { r: 1.8, top: 70, flare: 6.5, ridge: 0.12, roots: 7 }, sides: 4, pleat: 0.17, leaf: { thick: 10, long: 3.6, wide: 0.16 }, fork: 30, limb: 0.5,
    boughs: [...ring(3, 11, 40, 8, 5, 0.8, 0, { hang: 4 }), ...ring(3, 9.5, 52, 8.4, 5, 0.94, 0.5, { hang: 3.5 }), ...ring(2, 6, 62, 8.6, 5.5, 1.08, 0.2, { hang: 3 }), middle(0, 70, 0, 9, 8, 1.24, { hang: 3 })],
  },
  // An apple, pear or plum tree: low enough to climb.
  fruit: {
    size: [26, 22], trunk: { r: 0.75, top: 13, flare: 0.5, ridge: 0.08, lean: [0.5, 0, 0.5] }, sides: 4, pleat: 0.1, leaf: { thick: 22, long: 2, wide: 0.36 }, fork: 4, limb: 0.36,
    boughs: [...ring(4, 6.5, 7, 6, 9, 0.84), middle(0.5, 12.5, 0.5, 6.4, 9, 1.16)],
  },
  // No book shows a forest of the far south from inside. A guess: tall and bare below, spread flat above.
  jungle: {
    size: [80, 120], trunk: { r: 2.8, top: 104, flare: 6, ridge: 0.05, roots: 4 }, sides: 5, pleat: 0.1, leaf: { thick: 4.4, long: 5.8, wide: 0.44 }, fork: 66, limb: 1.1,
    boughs: [...ring(5, 23, 84, 15.5, 14, 0.8), ...ring(3, 11, 99, 14.5, 15, 1.06, 0.4), middle(0, 109, 0, 9, 11, 1.26)],
  },
  // Thorn and brush of the dry lands.
  scrub: { size: [26, 12], trunk: { r: 0, top: 1, flare: 0, ridge: 0 }, sides: 4, pleat: 0.3, leaf: { thick: 46, long: 2.9, wide: 0.11 }, boughs: [...ring(4, 7, -0.4, 4.2, 6.5, 0.84), middle(0.5, -0.4, 0, 5.2, 11, 1.1, { kind: 'skirt' })] },
  // Near the edge of the Blight leaves come in ever greater profusion, bloated as if they would burst, spotted yellow and black
  // and streaked livid red (EotW 48). How the tree stands is a guess.
  blighted: {
    size: [52, 62], trunk: { r: 1.9, top: 52, flare: 2.6, ridge: 0.2, lean: [5, 0, -3] }, sides: 4, pleat: 0.3, leaf: { thick: 7, long: 5.2, wide: 0.5, sick: 0.22 }, fork: 12, limb: 0.9, twist: 0.5,
    boughs: [...ring(4, 15, 20, 9.5, 9, 0.74, 0, { hang: 7 }), ...ring(3, 10, 35, 9.5, 9, 0.98, 0.3, { hang: 5 }), middle(5, 47, -3, 9, 12, 1.2, { hang: 3 })],
  },
  // Towards the mountains they are crippled, their twisted branches clawing at the sky, and ooze runs from split bark (EotW 49),
  // as red as blood in places (AMoL 35). What leaves are left fall wetly apart.
  clawing: {
    size: [56, 58], trunk: { r: 2.3, top: 44, flare: 4.2, ridge: 0.24, lean: [-6, 0, 4], roots: 6 }, sides: 4, pleat: 0.4, leaf: { thick: 5, long: 4.6, wide: 0.3, sick: 0.3 }, fork: 11, limb: 1.25, claw: 15, twist: 1.5, sap: 7,
    boughs: [...ring(4, 17, 30, 3.6, 3, 0.7, 0, { kind: 'curtain', hang: 7 }), ...ring(3, 11, 42, 3.4, 3, 0.9, 0.4, { kind: 'curtain', hang: 5 }), middle(-6, 47, 4, 3.6, 3, 1.05, { kind: 'curtain', hang: 4 })],
  },
  // The oak in the old foundation at Emond's Field: a bole thirty paces round, and branches as thick as a man (EotW 1).
  'ancient-oak': {
    size: [178, 108], trunk: { r: 12.4, top: 66, flare: 8, ridge: 0.05, roots: 9, runs: 40 }, sides: 6, pleat: 0.09, leaf: { thick: 4.4, long: 6, wide: 0.34 }, fork: 27, limb: 3.1,
    boughs: [...ring(6, 54, 36, 30, 27, 0.78), ...ring(4, 30, 56, 32, 28, 0.98, 0.4), middle(3, 76, -2, 28, 28, 1.24)],
  },
};
export const sizeOf = (s: Species) => plans[s].size;
/** The round boughs of its crown, in feet: the middle of each, and its half width and half height. */
export const roundsOf = (s: Species) => plans[s].boughs.map(({ at: [x, y, z], r, h }): readonly [V, number, number] => [[x, y + h * 0.32, z], r, h * 0.68]);
/** Numbers per species in Packed.dye. */
export const DYES = 2, LEVEL = 128, CORNER = 512;
/** A species at one level, one unit wide and tall. `lush` is the share of its leaves that it gets. */
export const cutTree = (s: Species, level: Level, lush = 1): Packed => build(plans[s], level, lush).pack(plans[s].size, SPECIES.indexOf(s) * DYES + level * LEVEL);

/** The outline of a crown in three steps, for a tree of a few pixels. */
function outline({ boughs, trunk }: Plan) {
  const foot = Math.min(...boughs.map((b) => b.at[1] - (b.hang ?? 0) * 0.5)), top = Math.max(...boughs.map((b) => b.at[1] + b.h)), far = (b: Bough) => Math.hypot(b.at[0], b.at[2]) + b.r * 0.9;
  const skirt = boughs[0].kind === 'skirt', wide = Math.max(...boughs.map(far)) * (skirt ? 0.85 : 0.94), belly = boughs.reduce((a, b) => (far(b) > far(a) ? b : a)), waist = skirt ? foot + (top - foot) * 0.45 : belly.at[1] + belly.h * 0.55;
  const last = boughs[boughs.length - 1], neck = skirt ? 0.2 : Math.min(0.75, far(last) / wide), crown = skirt ? 0.8 : 0.72;
  const bare = foot > top * 0.18 && trunk.r > 0; // or its boughs hide the trunk, down to the ground
  const rings: [number, number][] = [[wide * (skirt ? 1 : 0.8), bare ? foot : -1], [wide * (skirt ? 0.6 : 1), waist], [wide * neck, waist + (top - waist) * crown], [0, top]];
  return { rings, bare, foot };
}
function simple(c: Cloth, plan: Plan, sides: number, stem: boolean) {
  const { rings, bare, foot } = outline(plan), { trunk } = plan;
  const crown: Form = {
    at: (u, v) => { const [r, y] = rings[Math.round(v * 3)], a = u * TAU, w = r * (1 + 0.08 * Math.sin(a * 2 + 1)); return [w * Math.cos(a), y, w * Math.sin(a)]; },
    out: (u, v) => unit([Math.cos(u * TAU), 0.25 + v * 0.9, Math.sin(u * TAU)]),
    tone: (_, v) => 0.68 + 0.62 * v,
  };
  c.lay(crown, sides, sides > 4 ? [0, 1 / 3, 2 / 3, 1] : [0, 1 / 3, 1]);
  if (stem && bare) c.lay({ ...bole(trunk, 1), at: (u, v) => { const r = trunk.r * (1.2 - 0.3 * v); return [r * Math.cos(u * TAU), -2 + (foot + 6) * v, r * Math.sin(u * TAU)]; } }, 3, [0, 1], { bark: true });
  return c;
}
/** A species from so far off that its boughs are smaller than a pixel or two. */
export const cutPlain = (s: Species): Packed => simple(new Cloth(0), plans[s], 5, true).pack(plans[s].size, SPECIES.indexOf(s) * DYES);
/** Four crowns in one, for a wood from afar. All stand in the same place, and the dye tells by CORNER whose corner each is,
 *  1 to 4, so that the layer can move them apart as one tree comes to stand for four. */
export function cutClump(s: Species): Packed {
  const all = [1, 2, 3, 4].map((corner) => {
    const p = simple(new Cloth(0), plans[s], 4, false).pack(plans[s].size, SPECIES.indexOf(s) * DYES + corner * CORNER), tall = 0.9 + ((corner * 7) % 5) * 0.04;
    for (let i = 0; i < p.tone.length; i++) { p.at[i * 3 + 1] *= tall; p.from[i * 4 + 1] *= tall; p.tone[i] *= 0.9 + corner * 0.05; }
    return p;
  }), join = (k: keyof Packed) => { const out = new Float32Array(all.reduce((n, p) => n + p[k].length, 0)); let at = 0; for (const p of all) { out.set(p[k], at); at += p[k].length; } return out; };
  return { at: join('at'), out: join('out'), tone: join('tone'), from: join('from'), dye: join('dye') };
}
