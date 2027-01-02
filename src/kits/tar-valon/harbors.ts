// Northharbor and Southharbor: the city's wall runs out into the river and round a basin, with one gap.
import type { Building, Raise, Say } from '../format';
import { afloat, type Look } from '../ships/afloat';
import type { Name } from '../ships/vessels';
import { banner, river, riverTower } from './bridge';
import { book } from './build';
import { MOUTH, QUAY, RING, STREET, THICK, WALL, WHARF } from './harbor-parts';
import { BRONZE, BROWN, DARK, PAVING, REDSTONE, SACK, SILVER, WHITE } from './mats';

const TAU = Math.PI * 2;
export interface Basin { /** From the middle of the basin to the face of its wall, in feet. */ r: number; chain: 'up' | 'down'; /** Ways through to the city. */ ways: number; ships: number; /** On the map: the walls are so high over the water, and the city lies behind. */ top?: number }
/** The river is y = 0. The mouth is at +z, and the city behind -z. */
export function harbor(b: Raise, { r, chain, ways, ships, top }: Basin) {
  const high = top ?? WALL, more = high - WALL;
  const R = r + THICK / 2, K = 0.78, off = MOUTH + 64 * K, a0 = Math.asin(off / R), n = Math.round(((TAU - 2 * a0) * R) / RING), step = (TAU - 2 * a0) / n;
  const wide = 2 * (R + THICK / 2) * Math.tan(step / 2) + 0.4, inner = 2 * r * Math.tan(step / 2);
  /** In the frame of stretch i, +z looks to the middle of the basin, and z = 0 is the middle of the wall. */
  const at = (a: number, out = 0) => b.from((R + out) * Math.sin(a), 0, (R + out) * Math.cos(a), Math.PI - a);
  const arches = new Set(Array.from({ length: ways }, (_, k) => Math.round(n * (0.5 + (top ? 0.26 : 0.34) * (ways > 1 ? k / (ways - 1) - 0.5 : 0)))));
  for (let i = 0; i < n; i++) {
    const a = a0 + (i + 0.5) * step, q = at(a), gateSide = i < 1 || i >= n - 1;
    if (arches.has(i)) {
      q.put('box', WHITE, 0, -10, 0, { size: [wide, STREET + 10, THICK], seen: 0 }).put('ring-arch', WHITE, 0, STREET, 0, { size: [wide, undefined, undefined], seen: 0 });
      if (more) q.put('box', WHITE, 0, WALL, 0, { size: [wide, more, THICK], seen: 0 });
      for (const y of [110.4, 158.4]) q.put('box', WHITE, 0, y, 0, { size: [wide, 4.8, THICK + 4.4], seen: 4, shade: 1.02 });
      for (const s of [1, -1]) q.put('redstone-arch', REDSTONE, 0, STREET, s * (THICK / 2 + 0.6), { seen: 0, shade: 1.15 });
      for (const [turn, out] of [[0, THICK / 2], [Math.PI, THICK / 2]]) q.from(0, high, 0, turn).from(0, 0, out - 1.6).bays('battlement', WHITE, wide, 0, { seen: 0 });
      q.put('steps-harbor', WHITE, 0, QUAY, THICK / 2 + 3, { seen: 0 });
      if (!top) q.put('terrace', WHITE, 0, 0, -THICK / 2 - 42, { size: [130, STREET, 84], seen: 0, shade: 0.9 }).put('strip', PAVING, 0, STREET, -THICK / 2 - 42, { size: [60, 0.14, 84], seen: 0 });
    } else q.put('ring-wall', WHITE, 0, 0, 0, { size: [wide, high, undefined], seen: 0 });
    for (const [turn, y] of [[0, 40], [Math.PI, 30]]) q.from(0, 0, 0, turn).put('veins', SILVER, b.between(-22, 22), y + (arches.has(i) ? 62 : b.between(0, 66)), THICK / 2 + 1.1, { size: [76 * b.between(0.9, 1.3), 52, undefined], seen: 2 });
    if (i % 11 === 5 && !arches.has(i)) riverTower(b, (R + 8) * Math.sin(a), (R + 8) * Math.cos(a), 0.6, (0.92 * high) / WALL);
    if (gateSide) continue;
    // The wharf goes all the way round but for the mouth. One shed in seven is missing, and none stands over the stairs.
    const Z = THICK / 2 + WHARF / 2; q.put('terrace-quay', WHITE, 0, 0, Z, { size: [inner, undefined, undefined], seen: 0 });
    for (let k = 0; k < 4; k++) q.put('wharf-bollard', DARK, (k - 1.5) * (inner / 4), QUAY + 0.4, THICK / 2 + WHARF - 2.6, { seen: 2 });
    if (!arches.has(i) && i % 7 !== 3) q.put('wharf-shed', 'wood', 0, QUAY, Z + 2, { size: [inner, undefined, undefined], seen: 0 }).put('shed-lamps', 'glow', 0, QUAY, Z + 2, { size: [inner, undefined, undefined], seen: 1.2 });
    for (let k = 0; k < 3; k++) { const x = b.between(-60, 60), z = Z + b.between(-9, 12), turn = b.rng() * 6; if (arches.has(i) && Math.abs(x) < 30) continue; if (k === 0) q.put('grain-cart', 'wood', x, QUAY, z, { turn, seen: 3 }); else if (k === 1) q.put('sacks', SACK, x, QUAY, z, { turn, seen: 3 }); else for (const d of [0, 2.5, 5]) q.put('barrel', 'wood', x + d, QUAY, z, { shade: b.between(0.88, 1.12) }); }
  }
  for (const s of [-1, 1]) { // the two towers of the mouth, with the chain and the water gates
    const x = s * off, z = R * Math.cos(a0); riverTower(b, x, z, K, (1.1 * high) / WALL); banner(b, x, (1.1 * 204 * high) / WALL + 13, z, -0.35);
    const face = b.from(s * (off - 48), 0, z, s > 0 ? Math.PI / 2 : -Math.PI / 2); face.put('chain-port', WHITE, 0, 0, 0, { seen: 0 });
    if (chain === 'down') b.from(s * (off - 51), 0, z, s > 0 ? Math.PI : 0).put('chain-slack', DARK, 4, -2, 0, { seen: 2, shade: 1.3 }); else b.from(0, 0, z, s > 0 ? Math.PI : 0).put('harbor-chain', DARK, -(MOUTH + 6) / 2, 3.2, 0, { seen: 0, shade: 1.25 });
    const a = s * (a0 + step * 0.52), leaf = at(a); for (const k of [-0.5, 0.5]) leaf.put('water-gate', 'wood', k * 51, 0, THICK / 2 + 9, { seen: 0 }).put('water-gate-straps', BRONZE, k * 51, 0, THICK / 2 + 9, { seen: 0, shade: 0.75 });
  }
  const kinds: readonly (readonly [Name, number])[] = [['runner', 82], ['spray', 71], ['runner', 82], ['barge', 84], ['spray', 71]], bands = ['wood', BROWN] as const;
  for (let i = 0; i < ships; i++) { // moored by the stern
    const a = a0 + (TAU - 2 * a0) * (0.04 + (0.92 * (i + b.between(0.15, 0.85))) / ships), [name, long] = b.pick(kinds), look: Look = { wood: b.pick(bands), shade: b.between(0.8, 1.15), sails: 'furled' };
    afloat(at(a), name, b.between(-8, 8), THICK / 2 + WHARF + 6 + long / 2, Math.PI / 2, look);
  }
  if (ships) for (let i = 0; i < 14; i++) { const a = b.rng() * TAU, q = r * b.between(0.15, 0.82); afloat(b, 'twelve', q * Math.sin(a), q * Math.cos(a), b.rng() * TAU, { wood: b.pick(bands), oars: true }); }
}

const SHARED = 'It is told of the other harbor. Both lie inside such a ring, and serve the same river trade.';
const WHARF_ROUND = 'The ring is broken only by the mouth. One long wharf goes round the inside';
const LAMPS = 'Lamps hang from the beams over the wharf. Open boats with as many as six pairs of oars go between the ships.';
const CHAIN = 'The chain is of iron. It can be drawn a few feet over the water, and each link is a pace long and takes two men to lift.';
const BOTH: Say[] = [
  { what: 'The walls are as high as the rest of the city’s, a hundred and seventy feet.', basis: 'inferred', src: book('NS', 14, ['TDR', 11]), why: 'The city’s own walls curve out to make the ring, and those are higher than the bridges.' },
  { what: 'The mouth is two hundred feet across.', basis: 'guess', why: 'The books call it wide. Large riverships come in under sweeps, and a chain can still be drawn taut over it.' },
  { what: 'The leaves of the water gates, the towers along the ring, the number of ways in, and the cargo.', basis: 'guess', why: 'None of these is described. The gates are strapped with bronze like those at the bridges.' },
  { what: 'The water is level with the ground here, and the city behind is missing.', basis: 'guess', why: 'The gallery’s ground is flat.' },
];
export const harbors: readonly Building[] = [
  { id: 'southharbor', name: 'Southharbor', place: 'tar-valon', ground: [5800, 5900], sign: null,
    says: [
      { what: 'A huge round basin made by Ogier, inside high walls of white stone streaked with silver. The wide water gates stand open to the river.', basis: 'book', src: book('TDR', 32) },
      { what: 'An arch of polished redstone opens on broad steps down to the wharf.', basis: 'book', src: book('TDR', 32) },
      { what: 'The chain is let down, and five such arches lead in.', basis: 'guess', why: 'Ships come and go at night in TDR 32, so it can’t be up. The book tells of one arch, and one would be too few for so long a wharf.' },
      { what: `${WHARF_ROUND}, most of it under a roof. Vessels of every size lie at it, most of them by the stern.`, basis: 'book', src: book('TDR', 32) },
      { what: 'That roof is of wood.', basis: 'inferred', src: book('NS', 14), why: SHARED }, { what: LAMPS, basis: 'book', src: book('TDR', 32) },
      { what: 'An iron chain can close the mouth, between towers built and strengthened with the Power.', basis: 'book', src: book('KoD', 25) },
      { what: CHAIN, basis: 'inferred', src: book('CoT', 16), why: SHARED },
      { what: 'It is a little smaller than Northharbor.', basis: 'guess', why: 'It is called huge, and no measure is given.' }, ...BOTH,
    ],
    build(b) { river(b, 5780, 5880); harbor(b.from(0, 0, 0), { r: 2500, chain: 'down', ways: 5, ships: 64 }); } },
  { id: 'northharbor', name: 'Northharbor', place: 'tar-valon', ground: [6200, 6300], sign: null,
    says: [
      { what: 'The city’s walls curve out into the river, against the stream, and make a ring nearly a mile across.', basis: 'book', src: book('NS', 14, ['CoT', 16]) },
      { what: 'Its wall is of pale stone, and the links of its chain shine with grease.', basis: 'book', src: book('CoT', 30) },
      { what: 'The chain is up, as in the siege, before Egwene turns it to white heartstone.', basis: 'book', src: book('CoT', 16, ['CoT', 30]) },
      { what: CHAIN, basis: 'book', src: book('CoT', 16) },
      { what: `${WHARF_ROUND}, under wooden roofs, with riverships of every size moored at it.`, basis: 'book', src: book('NS', 14, ['TGH', 18]) },
      { what: 'Part of it has no roof, and most ships lie by the stern.', basis: 'inferred', src: book('TDR', 32), why: SHARED }, { what: LAMPS, basis: 'inferred', src: book('TDR', 32), why: SHARED },
      { what: 'The chain runs between two towers.', basis: 'inferred', src: book('KoD', 25), why: 'Chain towers are spoken of while both harbors are being cleared.' },
      { what: 'The same redstone arches as at Southharbor lead in from the city.', basis: 'inferred', src: book('TDR', 32), why: 'Only Southharbor’s is told of. Goods and people had to get to this wharf as well.' }, ...BOTH,
    ],
    build(b) { river(b, 6180, 6280); harbor(b, { r: 2700, chain: 'up', ways: 5, ships: 70 }); } },
];
