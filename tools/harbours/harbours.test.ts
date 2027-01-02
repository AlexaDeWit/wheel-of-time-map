import { describe, expect, test } from 'vitest';
import ports from '../../world/harbours.json';
import { raisePort } from '../../src/kits/ships/port';
import { SHIPS, type Name } from '../../src/kits/ships/vessels';
import { THICK, WHARF } from '../../src/kits/tar-valon/harbor-parts';
import { WALL, WHARF_FT } from '../../src/landmarks/white-tower/plan';
import { portPlan } from '../../src/layers/settlements/port';
import { WORKS } from '../../src/layers/settlements/works';
import { kitSide } from '../../src/layers/roads/landings';
import { halves, layPort, meet, type Box, type Port, type Water } from './harbours';

/** A bay south of a straight coast with a headland in it, and a river a fifth of a mile wide that runs west. */
const ferry = { x: -2000, z: 0, out: Math.PI / 2, over: 900 }, ford = { x: -2600, z: 300, out: 0.4, wide: 93 };
const bay: Water = { ferry, ford, land: () => 20, river: false, across: 9000, roads: [], wet: (x, z) => z > 0 && Math.hypot(x - 900, z) > 300, bank: (t) => ({ x: t, z: Math.abs(t - 900) < 300 ? Math.sqrt(90_000 - (t - 900) ** 2) : 0, out: Math.PI / 2 }), off: (t, far) => ({ x: t, z: far, lie: 0.4 }) };
const river: Water = { ferry, ford, land: () => 20, river: true, across: 1200, roads: [{ type: 'road', ax: 200, az: -500, bx: 200, bz: 2000, half: 15 }], wet: (_, z) => z > 0 && z < 1200, bank: (t) => ({ x: t, z: 0, out: Math.PI / 2 }), off: (t, far) => ({ x: t, z: far, lie: 0 }) };
const told = Object.entries(ports as unknown as Record<string, Port & { src: unknown[]; basis: string; why?: string }>).filter(([id]) => id !== 'usual');

test('oblongs that cross are seen to meet, and those side by side are not', () => {
  const a: Box = { x: 0, z: 0, long: 100, wide: 10, turn: 0 };
  expect(meet(a, { ...a, z: 15, turn: Math.PI / 2 }, 0)).toBe(true);
  expect(meet(a, { ...a, z: 21 }, 0)).toBe(false);
  expect(meet(a, { ...a, z: 21 }, 2)).toBe(true);
  expect(meet(a, { ...a, x: 90, z: 90, turn: Math.PI / 4 }, 0)).toBe(false);
});

describe.each([['bay', bay], ['river', river]] as const)('in a %s', (_, water) => {
  test.each(told.filter(([, p]) => !p.ring))('%s has its ships in the water, clear of each other, of the docks and of bridges', (id, port) => {
    const { harbour, left, lost } = layPort(id, port, water), again = layPort(id, port, water);
    expect(again.harbour).toEqual(harbour);
    const boxes = harbour.ships.map(([name, x, z, turn]): Box => { const [long, wide] = halves(name as Name); return { x, z, long, wide, turn }; });
    for (const { x, z, long, wide, turn } of boxes) for (const u of [-1, 0, 1]) for (const v of [-1, 1]) expect(water.wet(x + u * long * Math.cos(turn) - v * wide * Math.sin(turn), z + u * long * Math.sin(turn) + v * wide * Math.cos(turn))).toBe(true);
    const piers = harbour.piers.map(([x, z, turn, long, wide]): Box => ({ x: x + (Math.cos(turn) * long) / 2, z: z + (Math.sin(turn) * long) / 2, long: long / 2, wide: wide / 2, turn }));
    // Ships of different dates may take the same water.
    const when = (i: number) => harbour.ships[i]?.[5];
    boxes.forEach((b, i) => { for (const [j, o] of [...boxes, ...piers].entries()) if (j > i && (!when(i) || !when(j) || when(i) === when(j))) expect(meet(b, o, 0), `${harbour.ships[i]}`).toBe(false); });
    // The docks and yards of the kits all find a place, and nothing else lies in it. Of a river this narrow they ask too much.
    if (!water.river) expect(lost).toEqual([]);
    for (const [kind, x, z, turn] of harbour.works ?? []) {
      const { half, back, front, out } = WORKS[kind], way = turn + (out ? 0 : Math.PI / 2), mid = (back + front) / 2, all: Box = { x: x + mid * Math.cos(way), z: z + mid * Math.sin(way), long: (front - back) / 2, wide: half, turn: way };
      for (const o of [...boxes, ...piers]) expect(meet(all, o, 0), kind).toBe(false);
    }
    expect(harbour.piers.length + (harbour.works?.length ?? 0) + (water.river ? lost!.length : 0)).toBeGreaterThan(0);
    if (!water.river) expect(Object.values(left).reduce((a, n) => a + n, 0)).toBeLessThanOrEqual(harbour.ships.length * 0.2);
  });
});

test('every port says where it is from, and only names ships that there are', () => {
  for (const [id, p] of told) {
    for (const many of [p.tied, p.anchor, p.sailing, p.boats, ...Object.values(p.dated ?? {}).flatMap((d) => [d.anchor, d.leaving, d.arriving, d.burning, d.wrecks])]) for (const name of Object.keys(many ?? {})) expect(name in SHIPS, `${id}: ${name}`).toBe(true);
    expect(['told', 'inferred', 'guess']).toContain(p.basis);
    if (p.basis !== 'guess') expect(p.src.length, id).toBeGreaterThan(0);
    if (p.basis !== 'told') expect(p.why, id).toBeTruthy();
  }
});

test('a ship stands on the water under her own middle, and all that makes her outline comes in as one', () => {
  const { harbour } = layPort('tear-city', ports['tear-city'] as Port, bay), { parts, details } = portPlan(harbour);
  const seen = new Map<object, Set<number | undefined>>();
  for (const p of parts) { expect(p.root).toBeDefined(); const s = seen.get(p.root!) ?? new Set(); s.add(p.seen); seen.set(p.root!, s); }
  expect(seen.size).toBe(harbour.ships.length + harbour.piers.length + harbour.works!.length);
  for (const s of seen.values()) { expect(s.size).toBe(1); expect([...s][0]).toBeGreaterThan(9); }
  for (const p of details) expect(seen.has(p.root!)).toBe(true);
  // A street's worth of kinds has to fit beside it: see KINDS in settlements/pool.ts.
  expect(new Set([...parts, ...details].map((p) => `${p.shape}/${p.mat.includes('|')}`)).size).toBeLessThan(130);
  expect(raisePort(harbour).every((p) => p.foot)).toBe(true);
});

test('every kind of ship can be drawn in a harbour, whichever way she lies there', () => {
  for (const name of Object.keys(SHIPS) as Name[]) for (const way of ['set', 'furled', 'oars'] as const) for (const place of ['a', 'b', 'c', 'd']) {
    expect(raisePort({ place, docks: 'wood', piers: [], ships: [[name, 0, 0, 0, way]] }).length, name).toBeGreaterThan(0);
  }
});

test('Tar Valon’s ships are moored at the wharf that its kit builds', () => expect([WALL.thick, WHARF_FT]).toEqual([THICK, WHARF]));

test('a landing of the kits takes the end of the ferry that its place lies by, across the seam too', () => {
  const ends = [[4940, 0], [4949.9, 0]] as [[number, number], [number, number]], lap = 21900;
  expect(kitSide({ ends }, [4941, 1], lap)).toBe(0);
  expect(kitSide({ ends }, [-16949, 0], lap)).toBe(1);
});

test('a river too wide for the bridge of the kits gets none', () => {
  const port = (ports as unknown as Record<string, Port>).carysford;
  expect(layPort('carysford', port, bay).harbour.works).toHaveLength(1);
  expect(layPort('carysford', port, { ...bay, ford: { ...ford, wide: 200 } }).lost).toEqual(['carysford-bridge']);
});

test('a fort goes to the highest level ground near its spot, and never onto a slope or into the water', () => {
  const hill = (x: number, z: number) => (z > 800 ? null : Math.hypot(x - 300, z - 200) < 260 ? 60 : Math.hypot(x + 400, z) < 300 ? 300 - Math.hypot(x + 400, z) : 20);
  const put = (land: Water['land'], spot: [number, number]) => layPort('x', { docks: 'wood', ashore: { 'tanchico-ring-fort': [spot] } }, { ...bay, land });
  const [[, x, z]] = put(hill, [0, 0]).harbour.works!;
  expect(Math.hypot(x - 300, z - 200)).toBeLessThan(75);
  expect(put(() => null, [0, 0]).lost).toEqual(['tanchico-ring-fort']);
  const [[, , south]] = put(hill, [5000, 1000]).harbour.works!;
  expect(south).toBeLessThanOrEqual(800 - 190);
});
