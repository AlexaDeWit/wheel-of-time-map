// What goes on the roads, as shapes: a merchant's wagon with its team, a farmer's ox-cart and a rider. Bow to +x, the road at
// y = 0, in feet. The books tell of tall wagons under canvas behind six or eight horses, of high-wheeled ox-carts with the
// driver walking beside them, of mounted guards, of peddlers' great wagons hung with pots, and of small flocks. The driver is one of src/people: see afoot.ts. The rest is ours. Plain numbers only, for a worker.
import { Biome } from '../../contracts';
import { still } from '../../kits/beasts/still';
import { manyHorses } from '../../kits/travelers/beasts';
import { WHEELS, houseWagon, wheels } from '../../kits/travelers/wagon';
import { ball, limb, skin } from '../../kits/travelers/shapes';
import { alike, setApart } from '../../kits/flicker';
import { Model, type V } from '../../kits/model';
import { facing, type Cut } from './cut';
import { BEARERS, CART, HOMES, LAMP, RIDERS, WHEEL, type Team } from './rigs';
import { INK, INKS } from './inks';
import { seated, type Dress, type Seat } from './seated';
import type { Dye } from '../../people/dyes';
import type { Tailor } from '../../people/tailor';
import { crook } from './crook';

/** How a corner moves: [0] still; [1, height of the hip, side] a leg, in step with those of the same side, and for 2 twice as quick; [2, x, y of its hub] on a wheel; [3, x, y] gives so many feet with each step, as a rider's back does. */
type Move = readonly [number, number, number];
const STILL: Move = [0, 0, 0];

type Ink = Dye;

/** One form of one team, as it is put together. */
class Put {
  at: number[] = []; shade: number[] = []; dye: number[] = []; move: number[] = [];
  constructor(readonly rich: boolean) {}
  add(dye: Biome | Ink, draw: (m: Model) => void, [x, y, z]: V = [0, 0, 0], move: Move | ((p: V) => Move) = STILL, tone = 1) {
    const m = new Model();
    draw(m);
    for (let i = 0; i < m.pos.length; i += 3) {
      const p: V = [m.pos[i], m.pos[i + 1], m.pos[i + 2]];
      this.at.push(p[0] + x, p[1] + y, p[2] + z); this.shade.push(m.shade[i / 3] * tone); this.dye.push(typeof dye === 'string' ? INK + INKS.indexOf(dye) : dye);
      this.move.push(...(typeof move === 'function' ? move(p) : move));
    }
    return this;
  }
  cut(): Cut & { move: Float32Array<ArrayBuffer> } { setApart(this.at, alike(this.shade, this.dye)); return { at: new Float32Array(this.at), normal: facing(this.at), shade: new Float32Array(this.shade), dye: new Uint8Array(this.dye), sweep: new Float32Array(0), move: new Float32Array(this.move) }; }
}

const HIP = 4.3;
/** Legs across from each other move together, as in a walk made simple. */
const legs = ([x, y, z]: V): Move => (y < HIP - 0.4 && Math.abs(z) > 0.05 && x > -2.5 && x < 2.4 ? [1, HIP, x * z > 0 ? 1 : -1] : STILL);
const COATS = [Biome.City, Biome.Hills, Biome.BlastedLands, Biome.Steppe, Biome.City, Biome.Rock];
const horse = (p: Put, at: V, n: number) => p.add(COATS[n % COATS.length], (m) => (p.rich ? manyHorses['beast-horse'].fine(m) : (manyHorses['beast-horse'].plain as (m: Model) => void)(m)), at, legs, 0.95 + 0.1 * ((n * 0.37) % 1));

const draught = still('ox', [6.9, 4.7, 3.8], { k: 0.9 });
/** One of a yoke, out of the kit of beasts: horns to the sides, a heavy neck with its skin hanging, and cloven hooves. */
function ox(p: Put, at: V, dye: Biome) {
  const whole = new Model();
  if (p.rich) draught.fine(whole); else (draught.plain as (m: Model) => void)(whole);
  // The kit dyes a beast in one colour. Here the horns are of horn, and the hooves, the muzzle and the tuft of the tail dark.
  const of = ([x, y, z]: V): Biome => (x > 2.1 && y > 4.05 && Math.abs(z) > 0.3 ? Biome.Beach : y < 0.3 || (x > 3.35 && y < 3.35) || (x < -2.4 && y < 2.1 && Math.abs(z) < 0.15) ? Biome.City : dye);
  const some = (one: Biome, tone: number) => p.add(one, (m) => {
    for (let i = 0; i < whole.pos.length; i += 9) {
      const mid = [0, 1, 2].map((k) => (whole.pos[i + k] + whole.pos[i + 3 + k] + whole.pos[i + 6 + k]) / 3) as unknown as V;
      if (of(mid) === one) { m.pos.push(...whole.pos.slice(i, i + 9)); m.shade.push(...whole.shade.slice(i / 3, i / 3 + 3)); }
    }
  }, at, ([x, y, z]) => (y < 2.9 && Math.abs(z) > 0.16 && x < 2.2 ? [1, 3.1, x * z > 0 ? 1 : -1] : STILL), tone);
  some(dye, 1); some(Biome.Beach, 0.8); some(Biome.City, 0.75);
  // The fold of skin from the throat to between the legs.
  p.add(dye, (m) => limb(m, [[2.55, 3.05, 0, 0.1, 0.25], [2, 2.5, 0, 0.12, 0.42], [1.35, 2.1, 0, 0.1, 0.34]], p.rich ? 6 : 3, 0.88), at);
}
/** Somebody in the seat. Reins go from their hands, or from `one` of them, to `bits`, by way of `over` where the horse's neck is between. */
function person(p: Put, dress: Dress, seat: Seat, bits: readonly V[], over?: V, one?: V) {
  const { at, shade, dye, sway } = seated(dress, seat, p.rich ? 0 : 2);
  sway.forEach(([x, y], i) => { p.at.push(at[i * 3], at[i * 3 + 1], at[i * 3 + 2]); p.shade.push(shade[i]); p.dye.push(INK + INKS.indexOf(dye[i])); p.move.push(3, x, y); });
  if (p.rich) p.add('darkleather', (m) => { for (const b of bits) { const s = Math.sign(b[2]) || 1, hand = one ?? seat.hands[s > 0 ? 0 : 1], from: V = [hand[0] + 0.24, hand[1] - 0.1, hand[2]], line = over ? [from, [over[0], over[1], s * over[2]] as V, b] : [from, b]; for (let i = 1; i < line.length; i++) m.at(0.8).beam(line[i - 1], line[i], 0.05, 0.05, false); } });
}
const coat = (t: Tailor, hat?: 'brim' | 'slouch') => { t.flesh({ fists: true }).shirt('b').breeches('c', { to: 0.62 }).boots('darkleather').coat({ hem: 0.47, open: 8, belt: 'leather' }).hair('short'); return hat ? t.hat(hat, 'e') : t; };
/** Riders, guards among them. The books only say that merchants have guards, so the clothes are ours. */
const DRESSED: Record<(typeof RIDERS)[number], Dress> = {
  rider: { build: { frame: 'man' }, dyes: { skin: 'skin2', hair: 'hairbrown', a: 'russet', c: 'darkbrown', d: 'blue' }, wear: (t) => coat(t).cloak('d', { hem: 0.4, open: 40 }) },
  'rider-b': { build: { frame: 'man', girth: 1.1 }, dyes: { skin: 'skin3', hair: 'hairdark', a: 'graybrown', c: 'charcoal', d: 'darkgreen', e: 'brown' }, wear: (t) => coat(t, 'brim').beard('full').cloak('d', { hem: 0.4, open: 40, hood: 'none' }) },
  'rider-c': { build: { frame: 'woman' }, dyes: { skin: 'skin2', hair: 'hairred', a: 'plum', c: 'graybrown', d: 'gray' }, wear: (t) => coat(t).hair('back').braid({ over: false }).cloak('d', { hem: 0.4, open: 40 }) },
  'rider-d': { build: { frame: 'man' }, dyes: { skin: 'skin4', hair: 'hairblack', a: 'olive', c: 'darkbrown', d: 'graybrown' }, wear: (t) => coat(t).cloak('d', { hem: 0.4, open: 40, hood: 'up' }) },
};
const driver = (a: Dye, e: Dye, c: Dye, woman = false): Dress => ({ build: { frame: woman ? 'woman' : 'man', girth: 1.06 }, dyes: { skin: 'skin3', hair: woman ? 'hairdark' : 'hairbrown', a, c, e }, wear: (t) => (woman ? coat(t).hair('back').bun() : coat(t, 'brim')) });
/** On a bench whose top is at a height, with the feet on a board before it. */
const bench = (x: number, y: number, z: number, out = 1.45): Seat => ({ hips: [x, y + 0.34, z], feet: [[x + out, y - 1.3, z + 0.3], [x + out + 0.15, y - 1.3, z - 0.3]], hands: [[x + 1.05, y + 0.85, z + 0.2], [x + 1.05, y + 0.85, z - 0.2]], astride: false });
/** The board for a driver's feet. */
const footboard = (p: Put, x: number, y: number, z0: number, z1: number) => p.add(Biome.Hills, (m) => { m.at(0.8).box(x + 0.55, y - 1.68, z0, x + 2.05, y - 1.56, z1); for (const z of [z0 + 0.2, z1 - 0.2]) m.at(0.65).beam([x + 1.8, y - 1.66, z], [x + 0.1, y - 2, z], 0.16); });
function wheel(p: Put, x: number, z: number, r: number, spokes: number) {
  p.add(Biome.City, (m) => {
    const n = p.rich ? 20 : 8, w = 0.16, at = (i: number, rr: number, s: number): V => [Math.cos((i / n) * 2 * Math.PI) * rr, Math.sin((i / n) * 2 * Math.PI) * rr, s * w];
    for (let i = 0; i < n; i++) { const a = r - 0.32; m.at(0.9); m.quad(at(i, a, 1), at(i, r, 1), at(i + 1, r, 1), at(i + 1, a, 1)); m.quad(at(i + 1, a, -1), at(i + 1, r, -1), at(i, r, -1), at(i, a, -1)); m.at(0.7).quad(at(i, r, 1), at(i, r, -1), at(i + 1, r, -1), at(i + 1, r, 1)); if (p.rich) m.quad(at(i + 1, a, 1), at(i + 1, a, -1), at(i, a, -1), at(i, a, 1)); }
    for (let i = 0; i < spokes; i++) { const a = (i / spokes) * 2 * Math.PI; m.at(1).beam([0, 0, 0], [Math.cos(a) * (r - 0.2), Math.sin(a) * (r - 0.2), 0], 0.2, 0.16, false); }
    if (p.rich) m.at(0.8).beam([0, 0, -0.45], [0, 0, 0.45], 0.7);
  }, [x, r, z], [2, x, r]);
}

function wagon(p: Put) {
  const r = p.rich, X = -14, half = 7.2, floor = 3.2, rail = 5.6, n = r ? 18 : 3, k = r ? 10 : 4;
  for (const x of [X - 4.7, X + 4.7]) for (const s of [-1, 1]) wheel(p, x, s * 3.3, WHEEL, r ? 10 : 4);
  p.add(Biome.Hills, (m) => {
    m.at(0.9).box(X - half, floor, -2.7, X + half, floor + 0.3, 2.7);
    for (const s of [-1, 1]) { const rows = r ? 3 : 1, high = (rail - floor) / rows; for (let i = 0; i < rows; i++) m.at(0.92 + 0.1 * ((i * 0.6) % 1)).box(X - half, floor + i * high + (r ? 0.03 : 0), s > 0 ? 2.55 : -2.75, X + half, floor + (i + 1) * high, s > 0 ? 2.75 : -2.55); }
    for (const s of [-1, 1]) m.at(0.88).box(X + s * half - 0.1, floor, -2.7, X + s * half + 0.1, rail, 2.7);
    if (r) for (const x of [X - 4.7, X + 4.7]) m.at(0.6).beam([x, WHEEL, -3.3], [x, WHEEL, 3.3], 0.35).beam([x, WHEEL, -1.6], [x, floor, -1.6], 0.4).beam([x, WHEEL, 1.6], [x, floor, 1.6], 0.4);
    m.at(0.85).box(X + half - 1.6, rail - 0.1, -2.4, X + half + 0.9, rail + 0.2, 2.4); // the driver's seat
    m.at(0.75).beam([X + half - 1, 2.6, 0], [19, 3.1, 0], 0.3);
  });
  p.add(Biome.Snow, (m) => {
    const hoop = (u: number, v: number): V => { // the canvas, over hoops, drawn in between them and leaning out at both ends
      const a = (v - 0.5) * Math.PI, sag = 1 - 0.035 * Math.sin(u * Math.PI * 5) ** 2, lean = Math.cos(a), x = X - 0.9 + (u - 0.5) * (2 * half - 1.4 + lean * 2.4);
      return [x, rail - 0.2 + lean * 5.3 * sag, Math.sin(a) * 2.95 * sag];
    };
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const q = [hoop(i / n, j / k), hoop((i + 1) / n, j / k), hoop((i + 1) / n, (j + 1) / k), hoop(i / n, (j + 1) / k)] as const;
      m.at(1.12 - 0.1 * Math.sin(((i + 0.5) / n) * Math.PI * 5) ** 2).quad(q[3], q[2], q[1], q[0]); m.at(0.6).quad(q[0], q[1], q[2], q[3].map((v, d) => (d === 1 ? v - 0.02 : v)) as unknown as V);
    }
  });
  if (r) p.add(Biome.Rock, (m) => { m.at(0.5).box(X - half + 0.6, floor + 0.3, -2.2, X + half - 2.2, rail + 1.6, 2.2); m.at(0.7); for (let i = 0; i < 4; i++) ball(m, [X - 5.6 + i * 0.2, rail + 1.2 + (i % 2) * 0.9, -1.4 + i * 0.95], [0.9, 0.7, 0.75], 7, 5, 0.8); });
  p.add(Biome.City, (m) => { // traces and collars
    for (const s of [-1, 1]) m.at(0.5).beam([X + half, 2.9, s * 0.9], [20, 4.2, s * 0.9], 0.12, 0.12, false);
    for (const x of [-0.3, 9, 18.3]) { m.at(0.6).beam([x - 2.8, 3.1, -2.6], [x - 2.8, 3.1, 2.6], 0.25); if (r) for (const s of [-1, 1]) limb(m, [[x + 1.5, 5.2, s * 1.9, 0.62, 1.15], [x + 1.9, 5.3, s * 1.9, 0.62, 1.15]], 8, 0.55); }
  });
  [-0.3, 9, 18.3].forEach((x, i) => { for (const s of [0, 1]) horse(p, [x, 0, s ? 1.9 : -1.9], i * 2 + s); });
  footboard(p, X + half, rail + 0.2, -2.3, 2.3);
  person(p, driver('darkgreen', 'straw', 'darkbrown'), bench(X + half, rail + 0.2, 0.6), [[-1.6, 5.9, 1.3], [-1.6, 5.9, -1.3]]);
  p.add(Biome.City, (m) => crook(m, [X + half + 0.7, rail, -2.1], [X + half + 1, 12.3, -1.1], LAMP.wagon!, 0.14, r));
}
function cart(p: Put) {
  const r = p.rich, X = -4.5;
  for (const s of [-1, 1]) wheel(p, X, s * 2.9, CART, r ? 12 : 4);
  p.add(Biome.Hills, (m) => {
    m.at(0.9).box(X - 4.2, CART, -2.3, X + 4, CART + 0.3, 2.3).at(0.6).beam([X, CART, -2.9], [X, CART, 2.9], 0.35);
    for (const s of [-1, 1]) { m.at(0.9).beam([X - 4.2, CART + 2.4, s * 2.5], [X + 4, CART + 2.4, s * 2.5], 0.22); for (let i = 0; i < (r ? 7 : 2); i++) { const x = X - 4 + (i * 7.8) / (r ? 6 : 1); m.at(0.85).beam([x, CART, s * 2.2], [x, CART + 2.4, s * 2.5], 0.2); } }
    crook(m, [X + 3.9, CART, 0], [-0.1, 8.5, 0], LAMP.cart!, 0.14, r);
    m.at(0.8).beam([X + 3.8, CART, 0], [8.5, 4.62, 0], 0.32).beam([7.75, 4.8, -2.75], [7.75, 4.8, 2.75], 0.34, 0.42); // the pole, and the yoke across both necks
    if (r) for (const s of [-1.95, 1.95]) { for (const o of [-0.62, 0.62]) m.at(0.7).beam([7.75, 4.9, s + o], [7.75, 3, s + o * 0.75], 0.14); m.at(0.7).beam([7.75, 3, s - 0.5], [7.75, 3, s + 0.5], 0.14); } // and a bow round each
  });
  p.add(Biome.Farmland, (m) => skin(m, r ? 10 : 5, r ? 6 : 3, (u, v) => { const a = u * 2 * Math.PI, b = v * Math.PI * 0.5; return [X + 3.9 * Math.cos(a) * Math.cos(b) ** 0.6, CART + 0.3 + 3.4 * Math.sin(b), 2.2 * Math.sin(a) * Math.cos(b) ** 0.6]; }, (u, v) => 0.85 + 0.2 * v + 0.08 * Math.sin(u * 40)));
  ox(p, [6, 0, -1.95], Biome.Hills); ox(p, [6, 0, 1.95], Biome.Steppe);
}
/** The ankles of a rider, and the lantern's pole: from the stirrup, through the right hand, to its top. */
const STIRRUP: V = [0.25, 3.8, 1.16], BUTT: V = [0.85, 3.5, 1.42], POLE: V = [1.45, 9.5, 0.86];
const rider = (kind: (typeof RIDERS)[number]) => (p: Put) => {
  const n = RIDERS.indexOf(kind), lit = n < BEARERS, held = (7.25 - BUTT[1]) / (POLE[1] - BUTT[1]), on = (t: number) => [0, 1, 2].map((k) => BUTT[k] + (POLE[k] - BUTT[k]) * t) as unknown as V;
  horse(p, [0, 0, 0], [1, 3, 0, 2][n]);
  p.add('leather', (m) => { // a seat between a low bow and a back, flaps, and the stirrups on their straps
    const r = p.rich ? 10 : 4;
    limb(m, [[-0.95, 5.95, 0, 0.36, 0.08], [-0.75, 5.8, 0, 0.5, 0.16], [-0.2, 5.68, 0, 0.5, 0.2], [0.45, 5.76, 0, 0.36, 0.2], [0.72, 6.02, 0, 0.2, 0.16]], r, (u) => 0.8 + 0.25 * u);
    for (const s of [-1, 1]) {
      limb(m, [[0.1, 5.6, s * 0.62, 0.1, 0.62], [0.15, 4.7, s * 0.98, 0.07, 0.62], [0.2, 4.1, s * 0.99, 0.05, 0.4]].map(([x, y, z, w, l]) => [x, y, z, l, w] as [number, number, number, number, number]), p.rich ? 8 : 4, 0.75);
      if (!p.rich) continue;
      const [x, y, z] = STIRRUP; m.at(0.55).beam([0.2, 4.9, s * 1.08], [x + 0.4, y + 0.3, s * (z + 0.06)], 0.1, 0.05);
      for (const e of [-0.2, 0.24]) m.at(0.5).beam([x + 0.4, y + 0.32, s * (z + 0.06)], [x + 0.42, y - 0.27, s * (z + 0.06 + e)], 0.05, 0.12);
      m.at(0.5).beam([x + 0.42, y - 0.29, s * (z - 0.16)], [x + 0.42, y - 0.29, s * (z + 0.32)], 0.06, 0.3);
    }
  });
  if (p.rich) p.add('darkleather', (m) => m.at(0.8).beam([4.32, 5.95, -0.27], [4.32, 5.95, 0.27], 0.09).beam([4.32, 5.95, -0.24], [3.2, 7.3, -0.27], 0.06).beam([4.32, 5.95, 0.24], [3.2, 7.3, 0.27], 0.06));
  if (lit) p.add('wood', (m) => crook(m, BUTT, POLE, LAMP[kind]!, 0.12, p.rich));
  const rein: V = [1.25, 6.85, 0.16], hand = on(held);
  // The left hand alone holds both reins when the right has the pole.
  const bits: V[] = [[4.3, 5.95, 0.27], [4.3, 5.95, -0.27]], left: V = [rein[0], rein[1], lit ? -0.1 : -rein[2]];
  person(p, DRESSED[kind], { hips: [-0.15, 6.12, 0], feet: [STIRRUP, [STIRRUP[0], STIRRUP[1], -STIRRUP[2]]], hands: [lit ? [hand[0] - 0.22, hand[1] - 0.05, hand[2] + 0.05] : rein, left], astride: true }, bits, [2.5, 6.3, 0.46], lit ? left : undefined);
};
const few = (i: number, seed: number) => { const v = Math.sin(i * 12.9898 + seed * 78.233) * 43758.5453; return v - Math.floor(v) - 0.5; };
/** A small flock that fits the lane of a cart. Short legs step more often: `quick` times as a horse's do. */
const flock = (beast: string, rows: number, [long, wide]: readonly [number, number], hip: number, quick: number, coats: readonly Biome[]) => (p: Put) => {
  const one = still(beast, [1, 1, 1]);
  for (let i = 0; i < rows * 3 - 1; i++) {
    const x = ((rows - 1) / 2 - Math.floor(i / 3)) * long + few(i, 1) * long * 0.25 + ((i % 3) - 1) * long * 0.16, z = ((i % 3) - 1) * wide + few(i, 2) * wide * 0.25;
    p.add(coats[i % coats.length], (m) => (p.rich ? one.fine(m) : (one.plain as (m: Model) => void)(m)), [x, 0, z], ([a, y, b]) => (y < hip * 0.85 && Math.abs(b) > 0.03 ? [1, hip, (a * b * (i % 2 ? 1 : -1) > 0 ? 1 : -1) * quick] : STILL), 0.9 + 0.2 * (few(i, 3) + 0.5));
  }
};
/** A peddler's great wagon: wheels taller than a man, canvas over hoops, and pots hung along its sides. */
function peddler(p: Put) {
  const r = p.rich, X = -7.5, half = 6, floor = 4, rail = 6.2, n = r ? 14 : 3, k = r ? 10 : 4;
  for (const x of [X - 3.6, X + 3.6]) for (const s of [-1, 1]) wheel(p, x, s * 3, CART, r ? 12 : 4);
  p.add(Biome.Hills, (m) => {
    m.at(0.9).box(X - half, floor, -2.4, X + half, floor + 0.3, 2.4);
    for (const s of [-1, 1]) { m.at(0.95).box(X - half, floor, s > 0 ? 2.3 : -2.5, X + half, rail, s > 0 ? 2.5 : -2.3); m.at(0.88).box(X + s * half - 0.1, floor, -2.4, X + s * half + 0.1, rail, 2.4); }
    if (r) for (const x of [X - 3.6, X + 3.6]) m.at(0.6).beam([x, CART, -3.1], [x, CART, 3.1], 0.35);
    m.at(0.85).box(X + half - 1.4, rail - 0.1, -2.1, X + half + 0.9, rail + 0.2, 2.1).at(0.75).beam([X + half - 1, 3.2, 0], [17.4, 3.2, 0], 0.3);
  });
  p.add(Biome.Beach, (m) => {
    const hoop = (u: number, v: number): V => { const a = (v - 0.5) * Math.PI, lean = Math.cos(a), sag = 1 - 0.035 * Math.sin(u * Math.PI * 4) ** 2; return [X - 0.8 + (u - 0.5) * (2 * half - 1.4 + lean * 1.8), rail - 0.2 + lean * 4.6 * sag, Math.sin(a) * 2.6 * sag]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const q = [hoop(i / n, j / k), hoop((i + 1) / n, j / k), hoop((i + 1) / n, (j + 1) / k), hoop(i / n, (j + 1) / k)] as const;
      m.at(1.1 - 0.1 * Math.sin(((i + 0.5) / n) * Math.PI * 4) ** 2).quad(q[3], q[2], q[1], q[0]); m.at(0.6).quad(q[0], q[1], q[2], q[3].map((v, d) => (d === 1 ? v - 0.02 : v)) as unknown as V);
    }
  });
  // Above the wheels, so that nothing knocks against them.
  for (const s of [-1, 1]) for (let i = 0; i < (r ? 9 : 3); i++) { const x = X - 5.2 + (i * 10.4) / (r ? 8 : 2), big = 0.34 + 0.12 * (i % 3); p.add(i % 3 === 1 ? Biome.Steppe : Biome.Ice, (m) => { ball(m, [x, 7 - big * 0.6, s * 2.95], [big, big * 0.9, big], r ? 8 : 4, r ? 5 : 3, 0.8); if (r) m.at(0.5).beam([x, 7, s * 2.9], [x, 7.9, s * 2.55], 0.07); }); }
  p.add(Biome.City, (m) => {
    for (const s of [-1, 1]) m.at(0.5).beam([X + half, 3.2, s * 0.9], [17.8, 4.2, s * 0.9], 0.12, 0.12, false);
    for (const x of [6.6, 15.9]) { m.at(0.6).beam([x - 2.8, 3.1, -2.5], [x - 2.8, 3.1, 2.5], 0.25); if (r) for (const s of [-1, 1]) limb(m, [[x + 1.5, 5.2, s * 1.8, 0.62, 1.15], [x + 1.9, 5.3, s * 1.8, 0.62, 1.15]], 8, 0.55); }
    crook(m, [X + half + 0.6, rail, -1.9], [X + half + 0.9, 10.9, -1], LAMP.peddler!, 0.14, r);
  });
  [6.6, 15.9].forEach((x, i) => { for (const s of [0, 1]) horse(p, [x, 0, s ? 1.8 : -1.8], i * 2 + s + 1); });
  footboard(p, X + half, rail + 0.2, -2, 2);
  person(p, driver('mustard', 'brown', 'graybrown'), bench(X + half, rail + 0.2, 0.4), [[5.3, 5.9, 1.2], [5.3, 5.9, -1.2]]);
}
/** Box, trim, roof, rims, spokes and every second spoke. The first is like the one that Mat meets (KoD 8), the second Raen's
 *  (EotW 25, TSR 41). The others are ours. */
const COATS_OF: Record<(typeof HOMES)[number], readonly [Ink, Ink, Ink, Ink, Ink, Ink]> = {
  'home-a': ['red', 'yellow', 'red', 'green', 'yellow', 'green'], 'home-b': ['yellow', 'red', 'yellow', 'red', 'red', 'yellow'],
  'home-c': ['blue', 'rust', 'green', 'yellow', 'rose', 'yellow'], 'home-d': ['green', 'purple', 'sky', 'rust', 'sky', 'rust'], 'home-e': ['purple', 'yellow', 'rust', 'teal', 'yellow', 'teal'],
  'home-f': ['teal', 'rose', 'yellow', 'red', 'sky', 'red'], 'home-g': ['rust', 'sky', 'purple', 'green', 'yellow', 'green'],
};
const mastiff = still('mastiff', [4.6, 3.4, 1.4]);
/** A house on wheels, as the kit of the Tuatha'an has it, behind a pair. */
// Its wheels roll as if a hair larger or smaller than they are, so that their turns fit into `turn` of wayfarers.ts.
const home = (kind: (typeof HOMES)[number]) => (p: Put) => {
  const X = -4.9, [box, trim, roof, rims, spokes, other] = COATS_OF[kind], n = HOMES.indexOf(kind), all = { ...houseWagon, ...wheels };
  const rolls = ([x, y, z]: V): Move => { const [at, r] = WHEELS.find(([at, r]) => Math.hypot(x - at, y - r) < r + 0.1)!; return Math.abs(z) > 3.4 ? [2, at + X, r > WHEEL ? WHEEL * 1.2 : WHEEL] : STILL; };
  const lay = (part: keyof typeof all, dye: Biome | Ink, tone = 1, move: (p: V) => Move = () => STILL) => { const f = all[part]; p.add(dye, (m) => { if (p.rich) f.fine(m); else if (f.plain !== 'bare') f.plain(m); }, [X, 0, 0], move, tone); };
  lay('wagon-box', box); lay('wagon-trim', trim); lay('wagon-roof', roof, 1.05); lay('wagon-gear', Biome.Hills, 0.8);
  lay('wagon-rims', rims, 1, rolls); lay('wagon-spokes', spokes, 1, rolls); lay('wagon-spokes-b', other, 1, rolls);
  if (p.rich) { lay('wagon-door', trim); lay('wagon-curtains', 'rose', 1.1); lay('wagon-stove', Biome.Ice, 0.7); }
  p.add(Biome.City, (m) => { m.at(0.8).beam([X + 7.2, 2.6, 0], [13.6, 3.3, 0], 0.28); m.at(0.6).beam([X + 9.6, 3, -2.4], [X + 9.6, 3, 2.4], 0.25); if (p.rich) for (const s of [-1, 1]) limb(m, [[11.3, 5.2, s * 1.8, 0.62, 1.15], [11.7, 5.3, s * 1.8, 0.62, 1.15]], 8, 0.6); });
  for (const s of [0, 1]) horse(p, [9.9, 0, s ? 1.8 : -1.8], n * 2 + s);
  // Two sit in front, in whatever colours they like best.
  const reins: V[] = [[8.6, 5.9, 1.2], [8.6, 5.9, -1.2]];
  person(p, driver(other === box ? trim : other, 'straw', INKS[(n * 3 + 2) % 7]), bench(X + 7.4, 5.35, 0.95, 1.05), reins); person(p, driver(INKS[(n * 3 + 1) % 7], 'straw', INKS[(n * 3 + 4) % 7], true), bench(X + 7.4, 5.35, -0.95, 1.05), []);
  p.add(Biome.City, (m) => crook(m, [X + 6.95, 9.3, 0], [X + 7.5, 10.1, 0], LAMP[kind]!, 0.14, p.rich));
  if (n % 2 === 0) p.add(Biome.City, (m) => (p.rich ? mastiff.fine(m) : (mastiff.plain as (m: Model) => void)(m)), [1.5, 0, -5.1], ([x, y, z]) => (y < 1.1 && Math.abs(z) > 0.05 ? [1, 1.5, x * z > 0 ? 1 : -1] : STILL), 0.9);
};
const DRAW: Record<Team, (p: Put) => void> = { wagon, cart, peddler, ...(Object.fromEntries(RIDERS.map((r) => [r, rider(r)])) as Record<(typeof RIDERS)[number], (p: Put) => void>), sheep: flock('sheep', 4, [5.2, 2], 1.6, 3, [Biome.Snow]), geese: flock('goose', 5, [2.9, 1.5], 0.66, 6, [Biome.Snow, Biome.Ice, Biome.Snow, Biome.Snow, Biome.Ice]), ...(Object.fromEntries(HOMES.map((h) => [h, home(h)])) as Record<(typeof HOMES)[number], (p: Put) => void>) };
export const teamsOf = (kind: Team) => [true, false].map((rich) => { const p = new Put(rich); DRAW[kind](p); return p.cut(); }) as [ReturnType<Put['cut']>, ReturnType<Put['cut']>];
