// The Seranda Palace near Amador, which the Whitecloaks' Lord Captain Commander gives to a captive queen for a while.
import { Biome } from '../../contracts';
import { GRASS, PAVING, type Mat } from '../../layers/settlements/kits';
import type { Building } from '../format';
import { DARK, RED, TILE, YELLOW } from './mats';
import { book, CARVED, foundation, SIZES, stable, stoneFence, timber, YARD, type Paint, type Side } from './shell';

const GRAVEL: Mat = `road|${Biome.Beach}`, DEAD: Mat = `leaf|${Biome.Steppe}`, MARBLE = 'whitestone';
export const seranda: Building = {
  id: 'seranda-palace', name: 'The Seranda Palace', place: 'amador', ground: [560, 640], sign: null,
  says: [
    { what: 'The palace lies less than two miles from Amador.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'In its garden no trees grow. The bushes are cut into odd shapes, such as horses that run and bears that tumble like acrobats.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'The flower beds have been cleared and laid with cut sod, which is dying.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'A gravelled walk ends at a short marble stair, and there stand a dozen fluted columns that hold up nothing at all.', basis: 'book', src: book('LoC', 'prologue') },
    { what: 'The house is carved wood on old stone, red-tiled, with balconies.', basis: 'inferred', src: book('TFoH', 13, ['KoD', 'prologue']), why: 'The law makes lords build so. A manor near Sienda has red tiles and an old lodge of the kings a blue roof, so red is our choice. This house itself is never described.' },
    { what: 'Spires rise on its corners.', basis: 'inferred', src: book('KoD', 'prologue'), why: 'The kings’ old lodge has them.' },
    { what: 'Two long wings, and how the garden is laid out.', basis: 'guess', why: 'Only what stands in the garden is told, and that one walks there.' },
    SIZES,
  ],
  build(b) {
    const P: Paint = { body: YELLOW, pale: 1.15, trim: 'wood', rail: 'wood', roof: TILE, light: CARVED }, at = b.from(0, 0, -150), W = 330, D = 130, H = 18, base = foundation(at, W, D, H), top = at.from(0, H, 0), h = 37;
    const part = (x: number, z: number, turn: number, w: number, deep: number, out: Side[], blind: Side[], columns: Side[] = []) => timber(top.from(x, 0, z, turn), { w, deep, h, storeys: 3, rise: deep * 0.5, paint: P, out, blind, columns, every: 16, broad: true, skip: (k, f, u) => w === 130 && k === 'front' && !f && Math.abs(u) < 6 });
    const hall = part(0, -6, 0, 130, 56, ['front', 'back'], ['left', 'right'], ['front']);
    hall.front.put('door-vines', 'wood', 0, 0, 0.4, { size: [8.4, 11.4, undefined], seen: 0, shade: 1.3 });
    for (const s of [-1, 1]) {
      part(s * 97, -6, 0, 64, 42, ['front'], ['left', 'right']);
      const t = top.from(s * 143, 0, -6), high = 50; t.put('body', YELLOW, 0, 0, 0, { size: [34, high, 50], seen: 0, shade: 1.15 }).put('spire', RED, 0, high - 1, 0, { size: [39, 42, 56], seen: 0, shade: 1.2 });
      for (const [k, wall] of Object.entries(t.walls(34, 50))) { const wide = k === 'front' || k === 'back' ? 34 : 50; for (const y of [0, 25]) wall.bays('battens-high', YELLOW, wide, y, { size: [undefined, 25, undefined], seen: 0, shade: 1.15 }); wall.bays('frieze-long', 'wood', wide + 0.8, high - 2.6, { z: 0.1, seen: 0, shade: CARVED }); for (const f of [0, 1, 2, 3]) for (const x of wide > 40 ? [-15, 0, 15] : [-8, 8]) if (!((k === 'left' && s > 0) || (k === 'right' && s < 0)) || Math.abs(x) > 14 || f === 3) wall.put('window-carved', 'wood', x, f * 12.3 + (f ? 1.1 : 2), 0.25, { size: [undefined, 8.2, undefined], shade: CARVED }); }
      for (const x of [-20, 20]) top.put('chimney-stack', 'stone', s * 97 + x, h + 9, -6, { size: [undefined, 19, undefined], turn: Math.PI / 2, seen: 0 }); top.put('chimney-stack', 'stone', s * 42, h + 15, -6, { size: [undefined, 20, undefined], turn: Math.PI / 2, seen: 0 });
    }
    // The way up, as lords have it, and a stair down to the garden.
    base.front.put('ramp-long', 'stone', -50, 0, 0.5, { size: [84, H, undefined], seen: 0 }).put('block', 'stone', 0, 0, 8.4, { size: [20, H, 16.6], seen: 0 });
    for (let i = 0; i < 16; i++) base.front.put('box', MARBLE, 0, 0, 17.2 + i * 1.5, { size: [19, H * (1 - (i + 0.6) / 16.6), 1.6], seen: 2, shade: 1 - 0.03 * (i % 2) });
    stable(b.from(-120, 0, -272), 96, 30, { roof: TILE, cover: 'tiles' }, [-0.3, 0, 0.3]); stable(b.from(110, 0, -272), 74, 28, { roof: TILE, cover: 'tiles' }); b.put('yard', YARD, 0, 0, -238, { size: [380, 0.1, 40], seen: 0 });
    // The garden. The walk runs straight out from the house.
    const g = b.from(0, 0, 100), L = 270; g.put('yard', GRASS, 0, 0, 20, { size: [520, 0.1, 390], seen: 0 }); g.put('strip', GRAVEL, 0, 0.06, -10, { size: [15, 0.14, L], seen: 0 }); g.put('strip', GRAVEL, 0, 0.04, -10, { size: [400, 0.14, 12], seen: 0 });
    for (const e of [-1, 1]) { g.put('strip', GRAVEL, e * 120, 0.05, -10, { size: [11, 0.14, 220], seen: 0 });
      for (const [x, z, w, d] of [[40, -78, 44, 16], [40, -40, 44, 16], [40, 22, 44, 16], [40, 60, 44, 16], [88, -60, 16, 44], [88, 40, 16, 44]] as const) { const turned = d > w; g.from(e * x, 0, z, turned ? Math.PI / 2 : 0).put('sod', DEAD, 0, 0.1, 0, { size: [44, undefined, 16], seen: 0, shade: b.between(0.85, 1.15) }); for (const u of [-1, 1]) { g.put('box', 'stone', e * x + u * (w / 2 + 0.5), 0, z, { size: [1, 0.9, d + 2], seen: 2, shade: 1.05 }); g.put('box', 'stone', e * x, 0, z + u * (d / 2 + 0.5), { size: [w, 0.9, 1], seen: 2, shade: 1.05 }); } }
      for (let i = 0; i < 6; i++) { const z = -112 + i * 42; g.put(i % 2 ? 'clipped-bear' : 'clipped-horse', 'leaf', e * 15, 0, z, { size: i % 2 ? [6, 13, 4.8] : [13.4, 12.4, undefined], turn: i % 2 ? (e > 0 ? Math.PI : 0) + 0.3 : e * Math.PI / 2, seen: 0, shade: b.between(0.85, 1.1) }); }
      for (let i = 0; i < 5; i++) g.put(i % 2 ? 'clipped-horse' : 'clipped-bear', 'leaf', e * 142, 0, -96 + i * 44, { size: i % 2 ? [14, 12.6, undefined] : [7, 14.6, 5.4], turn: b.between(-0.5, 0.5) + (e > 0 ? Math.PI : 0), seen: 0, shade: b.between(0.85, 1.1) });
      for (const z of [-60, 40]) g.put('clipped-ball', 'leaf', e * 64, 0, z + 20, { size: [7, 7, 7], seen: 0 }).put('clipped-cube', 'leaf', e * 168, 0, z, { size: [7, 7.6, 7], seen: 0 }); }
    // The stair at the end of the walk, and the columns on it.
    const c = g.from(0, 0, 148); for (let i = 0; i < 4; i++) c.put('box', MARBLE, 0, 0, 2 + i * 0.9, { size: [70 - i * 3.6, 0.9 * (i + 1), 46 - i * 3.6], seen: 0, shade: 1 - 0.02 * (i % 2) });
    for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * Math.PI * 1.25 - Math.PI * 0.625; c.put('fluted-column', MARBLE, 25.5 * Math.sin(a), 3.6, 4 + 14 * Math.cos(a) - 1, { seen: 0 }); }
    const X = 268, N = 306, S = -306; stoneFence(b, [-X, N], [-60, N]); stoneFence(b, [60, N], [X, N]); stoneFence(b, [-60, N], [60, N]); stoneFence(b, [X, S], [-X, S]); stoneFence(b, [-X, S], [-X, -40]); stoneFence(b, [-X, -8], [-X, N]); stoneFence(b, [X, N], [X, S]);
    for (const z of [-41.6, -6.4]) b.put('block', 'stone', -X, 0, z, { size: [3.4, 13, 3.4], seen: 0, shade: 1.05 }); for (const z of [-31.6, -16.4]) b.from(-X, 0, z, Math.PI / 2).put('iron-gates', DARK, 0, 0, 0, { size: [15.4, undefined, undefined], seen: 0 });
    b.put('strip', PAVING, -180, 0.03, -50, { size: [180, 0.13, 16], turn: -0.3, seen: 0 });
  },
};
