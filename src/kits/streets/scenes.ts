// Streets to look at in the gallery: a stretch for each people, or a square. None of them stands for one place on the map.
import { GRASS, GROUND } from '../../layers/settlements/kits';
import type { Building, Raise, Say } from '../format';
import { field, pave, rim, type P2 } from './lay';
import { KINDS, type Paving } from './paving';
import { READ, WAYS, type People } from './people';
import { at, street } from './street';
import * as S from './stuffs';
import { lay, sedan } from './things';

const wheel = ([x, z]: P2, [u, v]: P2) => Math.atan2(v - z, u - x);
/** The dirt road that the stones stand in. In the gallery there is only a meadow. On the map this is the land's own road. */
function dirt(b: Raise, line: readonly P2[], width: number) {
  for (let i = 1; i < line.length; i++) {
    const [a, c] = [line[i - 1], line[i]], turn = wheel(a, c), long = Math.hypot(c[0] - a[0], c[1] - a[1]), more = (i > 1 ? width * 0.22 : 0) + (i < line.length - 1 ? width * 0.22 : 0), to = ((i < line.length - 1 ? width * 0.22 : 0) - (i > 1 ? width * 0.22 : 0)) / 2;
    b.put('strip', S.EARTH[0], (a[0] + c[0]) / 2 + Math.cos(turn) * to, -0.02 + 0.008 * i, (a[1] + c[1]) / 2 + Math.sin(turn) * to, { size: [long + more, 0.05, width], turn, seen: 0, shade: S.EARTH[1] });
  }
}
const ground = (b: Raise, x: number, z: number, w: number, d: number) => b.put('strip', S.EARTH[0], x, -0.02, z, { size: [w, 0.05, d], seen: 0, shade: S.EARTH[1] });
/** A plain front of houses, where a street needs walls to be itself. */
function row(b: Raise, x: number, z: number, long: number, turn: number, high: number, [mat, shade]: S.Dye) {
  const r = b.from(x, 0, z, turn), n = Math.max(1, Math.round(long / 24)), one = long / n;
  for (let i = 0; i < n; i++) {
    const h = high * r.between(0.85, 1.15), u = (i + 0.5) * one - long / 2, t = shade * r.between(0.94, 1.04);
    r.put('box', mat, u, 0, -5, { size: [one - 0.15, h, 10], seen: 0, shade: t }).put('box', mat, u, h, -5, { size: [one + 0.3, 0.7, 10.8], seen: 0, shade: t * 1.06 });
    lay(r, 'door', S.OAK, u - one * 0.25, 0, 0, { seen: 3 });
    for (let y = 11; y < h - 6; y += 10) for (const k of [-0.25, 0.25]) lay(r, 'window-small', S.OAK, u + k * one, y, 0, { seen: 2 });
  }
}
const ours = (what: string, why: string): Say => ({ what, basis: 'guess', why });
const SPOT = ours('This stretch of street, its bends and where each thing stands.', 'It is a sample to show how the pieces go together. The books map no street so closely.');
const says = (people: People, ...more: Say[]) => [...WAYS[people].says, ...more, SPOT];
const scene = (id: string, name: string, size: readonly [number, number], about: readonly Say[], build: (b: Raise) => void): Building => ({ id: `street-${id}`, name, place: null, ground: size, sign: null, says: about, build });
/** An ordinary stretch, x from end to end. */
const flat = (x: number): readonly P2[] => [[-x, 0], [x, 0]];

/** A fountain with eight sides, its bowl, and its water. */
function fountain(b: Raise, x: number, z: number, stone: S.Dye, k = 1, bowl = true) {
  const f = b.from(x, 0, z), one = k * 18;
  lay(f, 'basin', stone, 0, 0.1, 0, { size: [one, undefined, one], seen: 0 }); lay(f, 'basin-water', S.WATER, 0, 1.8, 0, { size: [15.8 * k, undefined, 15.8 * k], seen: 5 });
  if (bowl) { lay(f, 'bowl-stem', stone, 0, 1, 0); lay(f, 'bowl-water', S.WATER, 0, 1.9, 0, { size: [undefined, 4.6, undefined], shade: 1.25 }); }
  return f;
}

const tarValon = scene('tar-valon', 'A crossing in Tar Valon', [150, 110], says('tar-valon'), (b) => {
  ground(b, 0, 0, 148, 38); for (const z of [-1, 1]) { ground(b, 0, z * 22, 49.5, 6); ground(b, 0, z * 39.5, 28, 29); }
  const d = 48, main = WAYS['tar-valon'].paved.inner, art = WAYS['tar-valon'].paved.city;
  field(b, 0, 0, d, d, art, (x, z) => Math.abs(x) < 7 && Math.abs(z) < 5);
  rim(b, 0, 0, d + 0.4, d + 0.2, S.WHITE[0], S.WHITE[1]);
  for (const s of [-1, 1]) pave(b, s < 0 ? [[-73, 0], [-d / 2 - 1.2, 0]] : [[d / 2 + 1.2, 0], [73, 0]], 38, main);
  for (const s of [-1, 1]) pave(b, s < 0 ? [[0, -54], [0, -d / 2 - 1.2]] : [[0, d / 2 + 1.2], [0, 54]], 30, main);
  fountain(b, 0, 0, S.WHITE, 1.25, false); lay(b, 'pillar', S.WHITE, 0, 0.6, 0, { size: [6.4, 46, 6.4], seen: 0 }); lay(b, 'figure-guard', S.WHITE, 0, 46.6, 0, { seen: 8 }); lay(b, 'figure-sword', S.BRONZE, 0, 46.7, 2, { seen: 3 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) { at(b, 'tall-lamp', 'tar-valon', x * 21.5, z * 21.5, 0, 0.14); at(b, 'stone-bench', 'tar-valon', x * 34, z * 17.5, z > 0 ? Math.PI : 0, 0.16); at(b, 'tub', 'tar-valon', x * 42, z * 17, 0, 0.16); }
  at(b, 'pies', 'tar-valon', -16, 14, 0.4, 0.14); at(b, 'sedan', 'tar-valon', 44, -7, 0.08, 0.16); at(b, 'barrow', 'tar-valon', -52, 10, 2.9, 0.16);
});
const caemlyn = scene('caemlyn', 'A boulevard in the New City of Caemlyn', [170, 92], says('andoran', { what: 'There are stone benches under the trees.', basis: 'guess', why: 'The book gives the trees. Benches are ours.' }), (b) => {
  dirt(b, flat(84), 90);
  pave(b, flat(84), 88, { ...WAYS.andoran.paved.inner, open: 20 });
  for (let i = 0; i < 5; i++) b.tree(-68 + i * 34, 0, b.between(26, 34), { kind: 'oak' });
  for (let i = 0; i < 4; i++) { at(b, 'stone-bench', 'andoran', -51 + i * 34, i % 2 ? 5 : -5, i % 2 ? 0 : Math.PI, 0); at(b, 'lamp', 'andoran', -51 + i * 34, i % 2 ? -7.4 : 7.4, 0, 0); }
  street(b, { people: 'andoran', quarter: 'inner', line: flat(84), width: 88, stones: null, life: 'trade', busy: 0.7 });
});
const market = scene('caemlyn-market', 'A farmers’ market outside the gates of Caemlyn', [150, 84], [
  { what: 'Farmers sell from stalls along the road outside the gates, with calves, pigs, sheep, goats and fowl in pens and cages.', basis: 'book', src: [{ book: 'EotW', ch: 35 }, { book: 'TDR', ch: 45 }, { book: 'LoC', ch: 45 }] },
  { what: 'The ground is bare earth.', basis: 'inferred', src: [{ book: 'KoD', ch: 13 }], why: 'The streets of Low Caemlyn, all round, are dirt.' },
  { what: 'Hurdles make the pens, and there are a board for notices and a pump.', basis: 'history', why: 'The books speak of pens and cages and not of how they are made. Woven hurdles penned sheep at real markets. The board and the pump are ours.', read: [READ.shops] }, SPOT], (b) => {
  ground(b, 0, 0, 148, 82);
  street(b, { people: 'andoran', quarter: 'outer', line: flat(72), width: 50, stones: null, life: 'trade', busy: 0.92 });
  for (const [x, z] of [[-48, 33], [-30, 33], [30, -33]] as const) { for (const s of [-1, 1]) { for (const k of [-4, 4]) lay(b, 'hurdle', S.ASH, x + k, 0, z + s * 5); lay(b, 'hurdle', S.ASH, x + s * 8, 0, z, { size: [9.6, undefined, undefined], turn: Math.PI / 2 }); } b.put('yard', GROUND, x, 0.02, z, { size: [15, 0.1, 9], seen: 0 }); }
  for (const [x, z] of [[4, 32], [12, 33], [-62, -33]] as const) at(b, 'coop', 'andoran', x, z, 0.1);
  for (const [x, z, t] of [[-20, -33, 0.1], [52, 33, 0.2], [56, -33, 2.9]] as const) at(b, 'cart', 'andoran', x, z, t);
  at(b, 'hay', 'andoran', -3, -33, 0); at(b, 'pump', 'andoran', 28, 31, Math.PI); at(b, 'notices', 'andoran', -66, 30, Math.PI); at(b, 'horse', 'andoran', -46, -33, 0.2); at(b, 'horse', 'andoran', 68, 31, 2.9);
});
const cairhien = scene('cairhien', 'A street in Cairhien', [150, 74], says('cairhienin'), (b) => {
  dirt(b, flat(74), 72); pave(b, flat(74), 70, WAYS.cairhienin.paved.city);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const x = -56 + i * 37.3; at(b, 'tall-lamp', 'cairhienin', x, s * 31.5, 0, 0.16); at(b, 'bollard', 'cairhienin', x + 18.6, s * 32.6, 0, 0.16); }
  for (const [x, z, d] of [[-36, 14, S.BLUE], [-18, 14, S.SOOT], [30, -12, S.GREEN]] as const) { const c = b.apart(x, z, Math.PI / 2); sedan(c.from(0, 0.17, 0), d, S.OAK); lay(c, 'house-pennant', d, 1.2, 6.1, -1.3); }
  at(b, 'stone-bench', 'cairhienin', 0, -32, 0, 0.16); at(b, 'stone-bench', 'cairhienin', 0, 32, Math.PI, 0.16); at(b, 'porter', 'cairhienin', 52, 13, 0.1, 0.16);
});
const tear = scene('tear', 'Where the paving begins in Tear', [150, 60], says('tairen'), (b) => {
  dirt(b, flat(74), 52); street(b, { people: 'tairen', quarter: 'inner', line: [[3, 0], [74, 0]], width: 50, life: 'trade', busy: 0.45 });
  b.put('yard', S.MUD[0], -40, 0.02, 4, { size: [64, 0.1, 30], seen: 0, shade: S.MUD[1] });
  for (const [x, z, t] of [[-20, 3, 0.1], [-24.5, 3.6, 0.06], [-52, -6, 1.5]] as const) lay(b, 'planks', S.OLD, x, 0.05, z, { turn: t });
  at(b, 'cart', 'tairen', -36, -14, 0.15); at(b, 'fish', 'tairen', -56, 20, Math.PI); at(b, 'barrels', 'tairen', -36, 21, Math.PI); at(b, 'sacks', 'tairen', -12, -20, 0); at(b, 'rail', 'tairen', -64, -21, 0);
  for (const z of [-22, 22]) { at(b, 'sentry', 'tairen', 8, z, z > 0 ? Math.PI : 0, 0.15); at(b, 'poles', 'tairen', 17, z, z > 0 ? Math.PI : 0, 0.15); }
});
const illian = scene('illian', 'A street in Illian', [120, 46], says('illianer'), (b) => { dirt(b, flat(59), 42); street(b, { people: 'illianer', quarter: 'city', line: flat(59), width: 40, life: 'trade', busy: 0.35, only: 1 }); street(b, { people: 'illianer', quarter: 'city', line: flat(59), width: 40, stones: null, life: 'home', busy: 0.6, only: -1 }); });
const falme = scene('falme', 'A lane in Falme', [130, 74], says('toman-head'), (b) => { const line: P2[] = [[-60, 20], [-18, 14], [12, -12], [60, -20]]; dirt(b, line, 21); street(b, { people: 'toman-head', quarter: 'city', line, width: 20, life: 'home', busy: 0.3 }); const q = b.apart(-6, 4, 0.4); q.from(0, 0.2, 0); at(b, 'grinder', 'toman-head', 0, -3, -0.7, 0.2); });
const tanchico = scene('tanchico', 'A winding street in Tanchico', [120, 90], says('taraboner'), (b) => {
  const line: P2[] = [[-56, 24], [-22, 26], [6, 2], [56, -12]]; dirt(b, line, 24); street(b, { people: 'taraboner', quarter: 'city', line, width: 23, life: 'home', busy: 0.25, but: (s, side) => side < 0 && s < 42 });
  row(b, -38, 12.4, 34, 0.06, 14, [S.WHITE[0], 0.92]); const f = b.from(-36, 0, 12.6, 0.06); lay(f, 'wall-fountain', S.PALE, 0, 0, 0); lay(f, 'bronze-fish', S.BRONZE, 0, 3.6, 0.1); lay(f, 'spout', S.WATER, 0, 1.75, 1.95, { size: [undefined, undefined, 0.86], shade: 1.15 }); f.put('box', S.WATER[0], 0, 1.5, 1.7, { size: [5.6, 0.12, 2.6], seen: 2, shade: 1 }); lay(f, 'pots', S.BRICK, 6.6, 0.2, 2.6, { size: [6.4, 2.2, 2.5] });
});
const bandarEban = scene('bandar-eban', 'A street in Bandar Eban', [140, 72], says('domani'), (b) => {
  dirt(b, flat(69), 70); b.put('yard', S.MUD[0], 0, 0.02, 0, { size: [134, 0.1, 30], seen: 0, shade: S.MUD[1] });
  for (const s of [-1, 1]) for (let i = 0; i < 13; i++) { if (s > 0 && i === 6) continue; lay(b.apart(-60 + i * 10, s * 23, s > 0 ? Math.PI : 0), 'boardwalk', S.OAK, 0, 0, 0, { seen: 4, shade: b.between(0.95, 1.05) }); }
  for (const x of [-2, 2]) lay(b, 'planks', S.OLD, x, 0.06, 13.5); for (const x of [-2, 2]) lay(b, 'planks', S.OLD, x, 0.06, 0);
  for (const [n, x, z] of [['cloth', -45, 31], ['fish', -25, 31], ['stall', 24, 31], ['pots', 44, 31], ['cloth', -36, -31], ['stall', 10, -31], ['bench', -12, -29], ['tub', -20, -29], ['barrels', 38, -30]] as const) at(b, n, 'domani', x, z, z > 0 ? Math.PI : 0); at(b, 'cart', 'domani', 38, 2, 0.1);
});
const ebouDar = scene('ebou-dar', 'A square in Ebou Dar', [110, 110], says('altaran', { what: 'In the Mol Hara a queen of old stands over a fountain and points to the sea. Here another does the same.', basis: 'inferred', src: [{ book: 'ACoS', ch: 14 }, { book: 'ACoS', ch: 17 }, { book: 'ACoS', ch: 39 }], why: 'Every square has a fountain or a statue. Which queen this is, and that she copies the one in the Mol Hara, is ours.' }), (b) => {
  ground(b, 0, 0, 108, 108); field(b, 0, 0, 104, 104, WAYS.altaran.paved.inner, (x, z) => Math.hypot(x, z) < 11);
  const f = fountain(b, 0, 0, S.WHITE, 1.5, false); lay(f, 'plinth', S.WHITE, 0, 0.7, 0, { seen: 5 }); lay(f, 'figure-hand', S.WHITE, 0, 7.2, 0, { size: [7, 15, 7], seen: 0, shade: 1.05 });
  for (const [n, x, z, t] of [['fruit', -40, -45, 0], ['cloth', -24, -45, 0], ['stall', 26, -45, 0], ['sedan', 33, 20, 0.3], ['sedan', 31, 27, 0.35], ['porter', -22, 24, 2.4], ['barrow', -42, 12, 1.3], ['stone-bench', -12, 47, Math.PI], ['stone-bench', 12, 47, Math.PI], ['lamp', -48, -48, 0], ['lamp', 48, -48, 0], ['lamp', -48, 48, 0], ['lamp', 48, 48, 0], ['tub', -2, 47, Math.PI], ['tub', 22, 47, Math.PI]] as const) at(b, n, 'altaran', x, z, t, 0.16);
});
const rahad = scene('rahad', 'An alley in the Rahad', [110, 50], says('altaran'), (b) => {
  const plaster: S.Dye = ['wall', 0.92]; dirt(b, flat(50), 19); pave(b, flat(50), 17, { kind: 'fist', mat: S.GRAY[0], shade: S.GRAY[1], wear: 1, weeds: 0.12 });
  for (const s of [-1, 1]) row(b, 0, s * 9.6, 100, s > 0 ? Math.PI : 0, 46, plaster);
  for (const [x, y, c, d] of [[-34, 20, S.LINEN, S.BLUE], [-6, 31, S.SAND, S.RED], [20, 18, S.LINEN, S.SAND], [37, 29, S.OCHRE, S.LINEN]] as const) { const l = b.from(x, y, 0, Math.PI / 2); const size = [19.2, undefined, undefined] as const; lay(l, 'street-line', S.HEMP, 0, 3, 0, { size }); lay(l, 'street-wash', c, 0, 0, 0, { size, shade: 0.8 }); lay(l, 'street-wash-b', d, 0, 0, 0, { size, shade: 0.8 }); }
  for (const [n, x, z] of [['barrel', -20, -7.5], ['rain', 12, 7.5], ['barrel', 28, -7.6]] as const) at(b, n, 'altaran', x, z, 0, 0.1);
});
const falDara = scene('fal-dara', 'A street in Fal Dara', [120, 40], says('shienaran'), (b) => { dirt(b, flat(59), 31); street(b, { people: 'shienaran', quarter: 'outer', line: flat(59), width: 30, life: 'home', busy: 0.5, only: -1 }); street(b, { people: 'shienaran', quarter: 'outer', line: flat(59), width: 30, stones: null, life: 'trade', busy: 0.55, only: 1, but: (s) => s % 30 > 22 }); });
const farMadding = scene('far-madding', 'The Amhara Market in Far Madding', [110, 90], [...WAYS['far-madding'].says, { what: 'Savion Amhara, two spans tall in marble on a round pedestal, has one hand on her sword and points to a gate of the city with the other.', basis: 'book', src: [{ book: 'WH', ch: 22 }] }, SPOT], (b) => {
  ground(b, 0, 0, 108, 88); field(b, 0, 0, 56, 48, WAYS['far-madding'].paved.city, (x, z) => Math.hypot(x, z) < 5);
  lay(b, 'pedestal-round', S.WHITE, 0, 0, 0, { seen: 0 }); lay(b, 'figure-point', S.WHITE, 0, 5.4, 0, { size: [5.6, 12, 5.6], seen: 0 }); lay(b, 'figure-sword', S.WHITE, 0, 5.5, 1.8, { size: [1.6, 7.3, undefined], seen: 3 });
  at(b, 'sedan', 'far-madding', -20, 12, 0.1, 0.14); at(b, 'sedan', 'far-madding', 18, -14, 3, 0.14); at(b, 'pies', 'far-madding', 24, 16, 0.5, 0.14); for (const x of [-26, 26]) for (const z of [-22, 22]) at(b, 'lamp', 'far-madding', x, z, 0, 0.1);
});
const PAST: Say = { what: 'Some old roads keep much of their paving, broken and uneven. Of others only edges of stone stand out of the packed dirt. At least one is older than the nations it ran through.', basis: 'book', src: [{ book: 'TFoH', ch: 23 }, { book: 'TGS', ch: 20 }, { book: 'LoC', ch: 47 }, { book: 'CoT', ch: 1 }, { book: 'KoD', ch: 'Prologue' }] };
const silkPath = scene('silk-path', 'The old road from the Jangai Pass', [190, 160], [
  { what: 'Broad white stones pave a road fifty paces wide. Many have tipped, one corner in the air, or sunk at one end.', basis: 'book', src: [{ book: 'TFoH', ch: 23 }] }, PAST, SPOT], (b) => { ground(b, 0, 0, 188, 156); pave(b, flat(92), 150, { kind: 'broad', mat: S.WHITE[0], shade: 0.9, wear: 0.95, weeds: 0.1 }); });
const pines = scene('pine-road', 'An ancient road among the pines', [170, 110], [
  { what: 'Its stones are shattered, whole stretches are gone, and young pines grow up between them.', basis: 'book', src: [{ book: 'TGS', ch: 20 }, { book: 'TGS', ch: 27 }] }, PAST, ours('Further on only corners of stones show in the earth.', 'The books say this of other roads, such as the one to Lugard. This sample shows both states on one road.'), SPOT], (b) => {
  const line: P2[] = [[-82, 14], [-10, 6], [82, -18]]; dirt(b, line, 34);
  pave(b, [[-82, 14], [-10, 6], [18, -1.3]], 32, { kind: 'broad', mat: S.GRAY[0], shade: 0.5, wear: 1.5, weeds: 0.8 });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) if (b.rng() < 0.8) lay(b.apart(30 + i * 14.4, -4.4 - i * 3.76 + s * 7.6, -0.25), 'relic', S.GRAY, 0, 0, 0, { seen: 1.1 });
  for (const [x, z, h] of [[-50, 12, 9], [-31, 3, 14], [-8, 11, 7], [14, -4, 11], [44, -2, 13], [66, -19, 8]] as const) b.tree(x, z, h, { kind: 'pine' });
  for (let i = 0; i < 16; i++) { const x = -78 + (i % 8) * 22 + b.between(-4, 4), s = i < 8 ? -1 : 1; b.tree(x, -3 - x * 0.19 + s * b.between(30, 38), b.between(48, 70), { kind: 'pine' }); }
});
/** All kinds side by side, each from new to broken. */
const board = scene('paving', 'Nine kinds of paving, from new to broken', [150, 74], [
  { what: 'Rounded stones from a river, blocks of two fists, cut stones in rows and with a lattice of darker ones, bricks, flagstones, great blocks, and the broad slabs of old roads.', basis: 'history', why: 'The books name cobbles, flagstones, blocks and slabs without saying how they are laid. Brick is ours, from northern towns.', read: [READ.paving, READ.britain] }, SPOT], (b) => {
  const dyes: Record<Paving, S.Dye> = { cobble: S.GRAY, pebble: S.YELLOW, fist: S.DARK, sett: S.GRANITE, lattice: S.PALE, brick: S.BRICK, flag: S.GRAY, block: S.WHITE, broad: S.WHITE };
  ground(b, 0, 0, 148, 72);
  (Object.keys(KINDS) as Paving[]).forEach((kind, i) => ['a', 'b', 'worn', 'worn-b', 'broken'].forEach((state, j) => { const k = KINDS[kind], x = -65 + i * 16.2; lay(b, `${kind}-${state}`, dyes[kind], x, 0, 30 - j * 15 + (j ? 0 : 0), { size: [Math.min(k.w * 1.35, 15), undefined, Math.min(k.d * 1.4, 13.4)], seen: 1.1 }); }));
});
const wells = scene('water', 'Three wells and a washing place', [110, 40], [
  { what: 'People carry water home from wells, in hamlets and in cities alike.', basis: 'book', src: [{ book: 'TGH', ch: 29 }, { book: 'TGH', ch: 30 }, { book: 'TFoH', ch: 30 }, { book: 'CoT', ch: 16 }] },
  { what: 'A bucket comes up on a roller under a small roof, or on a long pole with a weight at its butt.', basis: 'history', why: 'The books speak of copings and buckets, and not of how a bucket was raised. Both ways are old.', read: [READ.wells, READ.sweep] },
  { what: 'In the south it hangs from a bow of iron with a wheel in it, and poles stand mostly in villages.', basis: 'guess', why: 'No book says who raises water in which way. We shared them out so that lands differ.' },
  { what: 'Clothes are washed in a long tank of stone under a roof.', basis: 'history', why: 'The books are full of laundresses and hardly say where a town washed. French towns built such places.', read: [READ.washing] }, SPOT], (b) => {
  ground(b, 0, 0, 108, 38);
  at(b, 'well', 'andoran', -42, 0, 0.1); at(b, 'bow-well', 'altaran', -20, 0, 0); at(b, 'sweep-well', 'murandian', 3, 0, 0); at(b, 'washing', 'andoran', 36, 0, 0);
});
const graves = scene('graves', 'Three graveyards', [260, 62], [
  { what: 'Carved wooden boards stand at the old graves of the Two Rivers. They have cracked, and the dates on them are hard to read.', basis: 'book', src: [{ book: 'TSR', ch: 40 }] },
  { what: 'Shienarans lie in bare earth, with no coffin and no shroud. Nothing is set up over them here.', basis: 'inferred', src: [{ book: 'TGH', ch: 10 }], why: 'The book tells how they are buried and mentions no stones.' },
  { what: 'Towns further south have gravestones and a wall round them.', basis: 'guess', why: 'Ebou Dar has graveyards (CoT 1), and nobody describes one. The fence, the wall and the shape of the boards are ours too.' }, SPOT], (b) => {
  b.put('strip', GRASS, 0, -0.02, 0, { size: [258, 0.05, 60], seen: 0 });
  at(b, 'graves', 'two-rivers', -86, 0, 0); at(b, 'stone-graves', 'altaran', 0, 0, 0); at(b, 'bare-graves', 'shienaran', 86, 0, 0);
});
export const scenes: Building[] = [board, graves, wells, tarValon, caemlyn, market, cairhien, tear, illian, falme, tanchico, bandarEban, ebouDar, rahad, falDara, farMadding, silkPath, pines];
