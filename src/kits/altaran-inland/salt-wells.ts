// The Twelve Salt Wells in Jurador, with a narrow stable squeezed in beside it.
import { Biome } from '../../contracts';
import { GROUND, TILE, type Mat } from '../../layers/settlements/kits';
import { signs, type Building, type Raise } from '../format';

const ROWS: readonly (readonly [Mat, Mat])[] = [['roof', `roof|${Biome.Beach}`], [`roof|${Biome.Ocean}`, 'sail'], [`roof|${Biome.Forest}`, 'roof']];
/** A stone building of Jurador under a roof of reddish tile. */
function town(b: Raise, w: number, d: number, h: number, rise: number, sides: readonly ('front' | 'back' | 'left' | 'right')[] = ['front', 'back', 'left', 'right'], shade = 1) {
  const s = b.walls(w, d); b.put('body', 'stone', 0, 0, 0, { size: [w, h, d], seen: 0, shade }); b.roof('tiles', TILE, { w, deep: d, rise, up: h, shade: 1 }).gables('stone', { w, deep: d, rise, up: h, shade });
  for (const k of sides) { const wide = k === 'front' || k === 'back' ? w : d, n = Math.max(1, Math.round(h / 11)); for (let f = 0; f < n; f++) s[k].bays('ashlar', 'stone', wide, (f * h) / n, { size: [undefined, h / n], seen: 0, shade }); s[k].bays('footing', 'stone', wide, 0, { size: [undefined, 2], shade: 0.9 }); }
  return s;
}
export const saltWells: Building = {
  id: 'twelve-salt-wells', name: 'The Twelve Salt Wells', place: 'jurador', ground: [170, 130],
  sign: { what: 'Twelve wells make a ring round a heap of salt.', basis: 'guess', why: 'The books never describe this sign. The picture comes from the name.' },
  says: [
    { what: 'This is a large inn of stone, and a narrow stable has been jammed in between it and the shop of a rug maker.', basis: 'book', src: [{ book: 'KoD', ch: 6 }] },
    { what: 'The town’s inns have roofs of reddish tile.', basis: 'book', src: [{ book: 'KoD', ch: 6 }] },
    { what: 'It has two storeys, and iron screens on the lower windows.', basis: 'inferred', src: [{ book: 'CoT', ch: 29 }, { book: 'KoD', ch: 6 }], why: 'Nearly all of Jurador is so.' },
    { what: 'The yard, the rugs hung out, where doors and windows are, and all sizes.', basis: 'guess', why: 'None is told.' },
  ],
  build(b) {
    b.put('strip', 'stone', 0, 0, 30, { size: [164, 0.12, 24], seen: 0 }).put('yard', GROUND, -16, 0, -40, { size: [128, 0.1, 40], seen: 0 });
    const H = 24, inn = b.from(-36, 0, 0), s = town(inn, 88, 36, H, 14.5);
    for (const k of ['front', 'back', 'left', 'right'] as const) for (const x of k === 'front' || k === 'back' ? [-38, -28, -18, -8, 8, 18, 28, 38] : [-11, 0, 11]) {
      s[k].put('arch-window', 'whitestone', x, 14.4, 0.3, { size: [4.4, 7, undefined] });
      if (k === 'back' && x === 8) { s[k].put('arch-door', 'wood', x, 0.4, 0.3, { size: [4.6, 8, undefined] }); continue; }
      s[k].put('arch-window', 'whitestone', x, 2.8, 0.3, { size: [4.8, 7.6, undefined] }).put('grille', 'metal', x, 2.6, 0.35, { size: [5.4, 8, undefined], shade: 0.45 });
    }
    s.front.put('arch-door', 'wood', 0, 0.6, 0.3, { size: [6.6, 9.8, 0.8], shade: 1.35 }).put('steps', 'stone', 0, -0.3, 0.3, { size: [6, undefined, undefined] }); s.front.put('box', 'stone', 0, 12, 0.2, { size: [88.6, 0.9, 0.8], shade: 1.12 });
    for (const x of [-4.7, 4.7]) s.front.put('lantern', 'metal', x, 6.4, 0.3, { shade: 0.5 }).put('lamplight', 'glow', x, 6.55, 1.3, { seen: 1 });
    signs(s.front, -5.8, 11, [['emblem-wells', `metal|${Biome.Ice}`, 1], ['emblem-salt', 'whitestone', 1.05]], `roof|${Biome.Ocean}`);
    for (const x of [-30, 2, 31]) inn.put('chimney', 'stone', x, H + 8, 0, { size: [4.6, 15, 4.2], seen: 0 });
    for (const x of [-26, 20]) s.front.put('bench', 'wood', x, 0, 1.9);
    // The stable: a passage wide enough for one horse at a time.
    const st = town(b.from(16.5, 0, -1), 15, 35, 12.4, 8.2, ['front', 'back'], 0.92); st.front.put('barn-door', 'wood', 0, 0, 0.35, { size: [9, 9.6, undefined], shade: 1.1 }); st.back.put('barn-door', 'wood', 0, 0, 0.35, { size: [9, 9.6, undefined], shade: 1 });
    st.front.put('trough', 'stone', 0, 0, 7.5, { size: [6, undefined, undefined] });
    // The rug maker.
    const sh = town(b.from(44, 0, 0), 39, 34, 22, 14); const f = sh.front;
    f.put('arch-door', 'wood', -12, 0.5, 0.3, { shade: 1.2 }).put('steps', 'stone', -12, -0.5, 0.3); for (const x of [-12, 0, 12]) for (const k of ['front', 'back'] as const) sh[k].put('arch-window', 'wood', x, 13, 0.3, { size: [4.2, 6.4, undefined], shade: 1.2 });
    for (const [i, x] of [-3, 5, 13.4].entries()) { const [cloth, mark] = ROWS[i]; f.put('rug', cloth, x, 1.6, 0.4, { size: [6, 9.4, undefined] }).put('rug-figure', mark, x, 1.6, 0.4, { size: [6, 9.4, undefined], shade: 1.1 }); }
    f.put('table', 'wood', 5, 0, 5).put('chimney', 'stone', 10, 24, 0, { size: [undefined, 13, undefined], seen: 0 });
    b.put('hitchrail', 'wood', -20, 0, -34).put('trough', 'stone', -50, 0, -30); for (const x of [-70, -67.4]) b.put('barrel', 'wood', x, 0, -24.5, { shade: 1.1 }); b.from(-52, 0, -50, 0.1).put('wagon', 'wood', 0, 0, 0, { seen: 6 }).put('wagon-canvas', 'sail', 0, 7, 0, { seen: 6, shade: 0.9 });
  },
};
