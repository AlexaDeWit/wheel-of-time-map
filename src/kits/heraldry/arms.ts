// Who flies what: the banners of the nations and of the people in the story, each with what the books say of it and when it flew. The novels
// win where the Companion differs. All drawings are ours.
import type { Dye, Source } from '../../contracts';
import type { Say } from '../format';
import { BEE, BOAR, BULL, FISH, FOX, HORSE, LEOPARD, LION } from './beasts';
import { CRANE, EAGLE, HAWK, HAWK_LIGHTNING, STOOP } from './birds';
import { box, moved, ring, type Drawing, type P, type Shape } from './draw';
import { ANCHOR_AND_SWORD, DRAGON_GOLD_OVER, DRAGON_GOLD_UNDER, DRAGON_RED, FANG, HAND, KEY, KEYSTONE, MOON, RISING, ROSE, SUNBURST, SWORD, SWORD_AND_HAND, THISTLE, TREE, WINGED_HAMMER, WINGED_HAND, WOLF, star } from './things';

/** What is sewn on, one over the other. The first covers the whole cloth. */
export type Layer = readonly [dye: Dye, shapes: readonly Shape[]];
export interface Arms {
  name: string;
  /** Its charge alone, for a relief over a gate. */
  charge: Drawing;
  /** The banner at its real proportions: feet, its staff at x = 0. One hung on a wall is narrow and high. */
  layers(w: number, h: number): readonly Layer[];
  size?: readonly [w: number, h: number];
  /** Many of these hang on one building, so they get fewer triangles. */
  light?: boolean;
  what: Say;
  /** Where and when the books show it flying, for a map that can show other times. */
  flies: readonly { where: string; from?: Source; until?: Source }[];
}
const book = (...src: [string, number | string][]): Source[] => src.map(([b, ch]) => ({ book: b, ch }));
const from = (b: string, ch: number | string): Source => ({ book: b, ch });
const cloth = (w: number, h: number, tone = 1): Shape[] => [{ at: box(0, 0, w, h), tone }];
/** The drawing as large as the room it gets, which is `room` of the cloth, its middle at (x, y) in shares of it. `wide` and `high` are the drawing's own size. */
const on = (d: Drawing, w: number, h: number, { x = 0.5, y = 0.5, room = 0.86, wide = 10, high = 10 } = {}): Shape[] => { const k = Math.min(w / wide, h / high) * room; return moved(d, k, w * x - (k * wide) / 2, h * y - (k * high) / 2); };
/** Every second stripe of `n`, from the second on. */
const bars = (w: number, h: number, n: number): Shape[] => Array.from({ length: Math.floor(n / 2) }, (_, i) => ({ at: box(0, h * ((2 * i + 1) / n), w, h * ((2 * i + 2) / n)), tone: 1 }));
const pales = (w: number, h: number, n: number): Shape[] => Array.from({ length: Math.floor(n / 2) }, (_, i) => ({ at: box(w * ((2 * i + 1) / n), 0, w * ((2 * i + 2) / n), h), tone: 1 }));
const edge = (w: number, h: number, e: number): Shape[] => [box(0, 0, w, e), box(0, h - e, w, h), box(0, e, e, h - e), box(w - e, e, w, h - e)].map((at) => ({ at, tone: 1 }));
/** Threads of gold along the three free edges. */
const fringe = (w: number, h: number, e: number): Shape[] => { const n = Math.round(w / e / 1.4), m = Math.round(h / e / 1.4); return [...Array.from({ length: n }, (_, i) => [0, h - e].map((y) => box((w * (i + 0.2)) / n, y, (w * (i + 0.75)) / n, y + e))).flat(), ...Array.from({ length: m }, (_, i) => box(w - e, (h * (i + 0.2)) / m, w, (h * (i + 0.75)) / m))].map((at) => ({ at, tone: 1.1, small: true })); };
/** One charge in the middle of a plain cloth. */
const simple = (field: Dye, dye: Dye, charge: Drawing, opts: Parameters<typeof on>[3] = {}): Pick<Arms, 'charge' | 'layers'> => ({ charge, layers: (w, h) => [[field, cloth(w, h)], [dye, on(charge, w, h, opts)]] });
const says = (what: string, src: Source[]): Say => ({ what, basis: 'book', src });

const STAR6 = star(6, 0.5), STARS: Drawing = [...moved(STAR6, 0.46, 2.7, 5.2), ...moved(STAR6, 0.46, 0, 0.4), ...moved(STAR6, 0.46, 5.4, 0.4)];
const STAR5 = star(5, 0.42), BRYNE: Drawing = [...moved(STAR5, 0.46, 2.7, 5), ...moved(STAR5, 0.46, 0, 0.6), ...moved(STAR5, 0.46, 5.4, 0.6)];
const BEES: Drawing = [1, 2, 3, 2, 1].flatMap((n, row) => Array.from({ length: n }, (_, i) => moved(BEE, 0.28, 5 + (i - (n - 1) / 2) * 3.2 - 1.4, 8.75 - row * 1.88 - 1.4)).flat());
const FISHES: Drawing = [0, 1, 2].flatMap((i) => moved(FISH, 0.72, 1.4, 6.8 - i * 3.35));
const LEOPARDS: Drawing = [0, 1].flatMap((i) => moved(LEOPARD, 0.84, 0.8, 5.2 - i * 5));
const MOONS = (w: number, h: number): Shape[] => { const k = Math.min(w, h) * 0.05, e = 5.3 * k; return [0, 0.5, 1].flatMap((t) => moved(MOON, k, e + (w - 2 * e) * (0.08 + 0.84 * t) - 5 * k, h - e - (h - 2 * e) * t - 5 * k)); };
const FOUR_MOONS: Drawing = [[0, 5.2], [5.2, 5.2], [0, 0], [5.2, 0]].flatMap(([x, y]) => moved(MOON, 0.46, x, y));
const FIVE_STARS: Drawing = [[0, 6.4], [6.4, 6.4], [3.2, 3.2], [0, 0], [6.4, 0]].flatMap(([x, y]) => moved(STAR5, 0.36, x, y));
const BOARS: Drawing = [0, 1].flatMap((i) => moved(BOAR, 0.95, 0.2 + i * 10.1, 0.9));
const KEYS: Drawing = [0, 1, 2].flatMap((i) => moved(KEY, 0.96, -1.5 + i * 4.3, 0.2));
const THREE_ROSES: readonly P[] = [[0.27, 0.7], [0.73, 0.7], [0.5, 0.29]];
const roses = (x: number, y: number, w: number, h: number): Shape[] => THREE_ROSES.flatMap(([u, v]) => { const k = Math.min(w, h * 0.95) * 0.043; return moved(ROSE, k, x + u * w - 5 * k, y + v * h - 5 * k); });
const half = (w: number, h: number): Shape[] => [{ at: box(w / 2, 0, w, h / 2), tone: 1 }, { at: box(0, h / 2, w / 2, h), tone: 1 }];

export const ARMS = {
  andor: { name: 'Andor', ...simple('red', 'white', LION, { room: 0.9 }), what: says('The White Lion, reared up, on red.', book(['EotW', 'glossary'], ['KoD', 32])), flies: [{ where: 'Caemlyn and every other town of Andor' }, { where: 'Aringill, on the bank of the Erinin', from: from('TDR', 40) }] },
  cairhien: { name: 'Cairhien', charge: RISING, layers: (w, h) => [['sky', cloth(w, h)], ['gold', on(RISING, w, h, { room: 0.96, wide: 20, y: 0 }).map((f) => ({ ...f, at: f.at.map(([x, y]): P => [x, y + Math.min(w / 20, h / 10) * 4.8]) }))]], what: says('A golden sun of many rays that rises from the lower edge of sky blue.', book(['EotW', 'glossary'], ['LoC', 4])), flies: [{ where: 'the city of Cairhien, beside the Dragon on its highest tower', from: from('TFoH', 46) }] },
  tear: { name: 'Tear', charge: MOON, layers: (w, h) => [['red', cloth(w, h)], ['gold', [{ at: [[0, 0], [w, 0], [0, h]], tone: 1 }]], ['white', MOONS(w, h)]], what: says('Three white crescent moons down a slant between red and gold.', book(['TDR', 48], ['KoD', 21])), flies: [{ where: 'the Stone of Tear', until: from('TDR', 56) }, { where: 'the Stone of Tear', from: from('KoD', 21) }] },
  illian: { name: 'Illian', ...simple('green', 'gold', BEES, { room: 0.97 }), what: says('Nine golden bees on green.', book(['ACoS', 'glossary'], ['LoC', 9])), flies: [{ where: 'Illian, its palaces and its ships' }] },
  mayene: { name: 'Mayene', ...simple('blue', 'gold', HAWK), what: says('A golden hawk in flight on blue.', book(['TSR', 'glossary'], ['CoT', 25])), flies: [{ where: 'the city of Mayene' }] },
  'mayene-first': { name: 'The First of Mayene', charge: HAWK, layers: (w, h) => { const e = Math.min(w, h) * 0.055; return [['gold', [...cloth(w, h, 0.72), ...fringe(w, h, e)]], ['blue', [{ at: box(0, e, w - e, h - e), tone: 1 }]], ['gold', on(HAWK, w, h)]]; }, what: says('The golden hawk of Mayene with a fringe of gold, which means that the First is present.', book(['TSR', 'glossary'], ['Companion', 'Mayene'])), flies: [{ where: 'over the First of Mayene, wherever she is' }] },
  altara: { name: 'Altara', charge: LEOPARD, layers: (w, h) => [['red', cloth(w, h)], ['blue', Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)]).filter(([i, j]) => (i + j) % 2 === 0).map(([i, j]) => ({ at: box((w * i) / 4, (h * j) / 4, (w * (i + 1)) / 4, (h * (j + 1)) / 4), tone: 1 }))], ['gold', on(LEOPARDS, w, h, { room: 0.98 })]], what: says('Two golden leopards, one over the other, on squares of red and blue, four by four.', book(['ACoS', 'glossary'], ['TPoD', 1])), flies: [{ where: 'the Tarasin Palace in Ebou Dar', until: from('TPoD', 1) }] },
  mitsobar: { name: 'House Mitsobar', ...simple('white', 'green', ANCHOR_AND_SWORD), what: says('The Sword and Anchor of the house that rules Altara, green on white.', book(['TPoD', 1])), flies: [{ where: 'the Tarasin Palace in Ebou Dar' }] },
  amadicia: { name: 'Amadicia', charge: THISTLE, layers: (w, h) => [['blue', cloth(w, h)], ['red', on(THISTLE, w, h, { room: 0.92 })], ['silver', on(STAR6, w, h, { room: 0.56 })]], what: says('A silver star of six points over a red thistle, on blue. The Companion lays the thistle over the star, on stripes of blue and gold.', book(['TFoH', 'glossary'], ['Companion', 'Amadicia'])), flies: [{ where: 'Amadicia', until: from('ACoS', 26) }] },
  'arad-doman': { name: 'Arad Doman', charge: SWORD_AND_HAND, layers: (w, h) => [['green', cloth(w, h)], ['blue', bars(w, h, 7)], ['silver', on(SWORD_AND_HAND, w, h, { room: 0.94, wide: 11.6 })]], what: says('A silver hand that holds a silver sword by the blade, point down, on four green stripes and three blue.', book(['TPoD', 12], ['Companion', 'Arad Doman'])), flies: [{ where: 'Arad Doman and its ships' }] },
  tarabon: { name: 'Tarabon', charge: TREE, layers: (w, h) => [['red', cloth(w, h)], ['white', pales(w, h, 7)], ['gold', on(TREE, w, h, { room: 0.94 })]], what: says('A golden tree, its roots as wide as its branches, on four red stripes and three white.', book(['Companion', 'Tarabon'])), flies: [{ where: 'Tarabon' }] },
  ghealdan: { name: 'Ghealdan', ...simple('red', 'silver', STARS, { room: 0.84 }), what: says('Three silver stars of six points on red.', book(['CoT', 25], ['KoD', 29])), flies: [{ where: 'Ghealdan and the camp of its queen' }] },
  murandy: { name: 'Murandy', charge: BULL, layers: (w, h) => [['blue', cloth(w, h)], ['white', pales(w, h, 5)], ['red', on(BULL, w, h, { room: 0.9, high: 7.4 })]], what: says('A red bull on three blue stripes and two white.', book(['AMoL', 5], ['Companion', 'Murandy'])), flies: [{ where: 'Murandy' }] },
  shienar: { name: 'Shienar', charge: STOOP, layers: (w, h) => [['blue', cloth(w, h)], ['white', bars(w, h, 5)], ['black', on(STOOP, w, h, { room: 0.96 })]], what: says('A stooping black hawk on three blue stripes and two white. Another entry of the Companion puts it on gold.', book(['EotW', 46], ['Companion', 'Shienar'])), flies: [{ where: 'Shienar and its fortresses' }] },
  arafel: { name: 'Arafel', charge: ROSE, light: true, layers: (w, h) => [['red', [...cloth(w, h)]], ['white', [...half(w, h).map((f, i) => ({ ...f, at: i ? box(0, h / 2, w / 2, h) : box(w / 2, 0, w, h / 2) })), ...roses(w / 2, h / 2, w / 2, h / 2), ...roses(0, 0, w / 2, h / 2)]], ['red', [...roses(0, h / 2, w / 2, h / 2), ...roses(w / 2, 0, w / 2, h / 2)]]], what: says('Three white roses on red, quartered with three red roses on white.', book(['EotW', 'glossary'])), flies: [{ where: 'Arafel' }] },
  kandor: { name: 'Kandor', ...simple('pale', 'red', HORSE, { room: 0.92 }), what: says('A red horse, reared up, on pale green.', book(['EotW', 'glossary'], ['NS', 22])), flies: [{ where: 'Kandor, over the largest dome in Chachin' }] },
  saldaea: { name: 'Saldaea', ...simple('navy', 'silver', FISHES, { room: 0.96 }), what: says('Three silver fish, one over the other, on dark blue.', book(['EotW', 'glossary'], ['Companion', 'Saldaea'])), flies: [{ where: 'Saldaea' }] },
  malkier: { name: 'Malkier', ...simple('white', 'gold', CRANE, { room: 0.94 }), what: says('The Golden Crane on white, as on the flag that Lan is shown. The Companion gives it a blue field.', book(['ToM', 23], ['Companion', 'Golden Crane'])), flies: [{ where: 'the Seven Towers, before Malkier fell', from: from('TGH', 23) }, { where: 'Tarwin’s Gap and the Last Battle', from: from('AMoL', 6) }] },
  // Houses of Andor, in the winter when nobody had the throne.
  trakand: { name: 'House Trakand', ...simple('blue', 'silver', KEYSTONE, { room: 0.84 }), what: says('The silver Keystone of Elayne’s House, on blue.', book(['WH', 7], ['KoD', 35])), flies: [{ where: 'the towers of Caemlyn’s outer wall, beside the White Lion', from: from('WH', 7) }] },
  marne: { name: 'House Marne', ...simple('navy', 'silver', FOUR_MOONS, { room: 0.84 }), what: says('Four silver moons on the blue of twilight.', book(['CoT', 'prologue'])), flies: [{ where: 'the camps round Caemlyn', from: from('CoT', 'prologue'), until: from('KoD', 33) }] },
  arawn: { name: 'House Arawn', ...simple('blue', 'silver', KEYS, { room: 0.86, wide: 16 }), what: { ...says('Three silver keys.', book(['LoC', 1], ['CoT', 15])), why: 'The color of the cloth is ours.' }, flies: [{ where: 'the camps round Caemlyn', from: from('CoT', 'prologue'), until: from('KoD', 33) }] },
  sarand: { name: 'House Sarand', ...simple('red', 'gold', BOARS, { room: 0.92, wide: 20 }), what: { ...says('Two golden boars.', book(['LoC', 1], ['CoT', 15])), why: 'The color of the cloth is ours, from a red coat that bears the sign.' }, flies: [{ where: 'the camps round Caemlyn', from: from('CoT', 'prologue'), until: from('KoD', 33) }] },
  anshar: { name: 'House Anshar', ...simple('white', 'red', FOX, { room: 0.9 }), what: { ...says('A red fox that runs.', book(['CoT', 15], ['KoD', 17])), why: 'The color of the cloth is ours.' }, flies: [{ where: 'the camps round Caemlyn', from: from('CoT', 15), until: from('KoD', 33) }] },
  baryn: { name: 'House Baryn', ...simple('green', 'silver', WINGED_HAMMER, { room: 0.88 }), what: { ...says('A hammer with wings.', book(['CoT', 15])), why: 'The books don’t tell its colors. Both are ours.' }, flies: [{ where: 'the camps round Caemlyn', from: from('CoT', 15), until: from('KoD', 33) }] },
  talkend: { name: 'Eram Talkend', ...simple('blue', 'gold', WINGED_HAND, { room: 0.9 }), what: { ...says('A golden hand with wings.', book(['CoT', 'prologue'])), why: 'The color of the cloth is ours.' }, flies: [{ where: 'the camp on the road to Tar Valon', from: from('CoT', 'prologue'), until: from('KoD', 33) }] },
  raened: { name: 'Daerilla Raened', ...simple('green', 'silver', FIVE_STARS, { room: 0.84 }), what: { ...says('Five silver stars.', book(['CoT', 'prologue'])), why: 'The color of the cloth and the order of the stars are ours.' }, flies: [{ where: 'the camp on the road to Tar Valon', from: from('CoT', 'prologue'), until: from('KoD', 33) }] },
  bryne: { name: 'Gareth Bryne', ...simple('blue', 'gold', BRYNE, { room: 0.84 }), what: { ...says('Three golden stars, each with five rays.', book(['LoC', 'glossary'])), why: 'The color of the cloth and the order of the stars are ours.' }, flies: [{ where: 'the officers’ stockade in the camp before Tar Valon', from: from('TGS', 24), until: from('TGS', 46) }] },
  children: { name: 'The Children of the Light', ...simple('white', 'gold', SUNBURST, { room: 0.94 }), what: says('A golden sun with flaring rays on white.', book(['EotW', 'glossary'], ['TGH', 46])), flies: [{ where: 'the Fortress of the Light in Amador', until: from('ACoS', 26) }] },
  seanchan: { name: 'The Seanchan Empire', charge: HAWK_LIGHTNING, layers: (w, h) => [['white', cloth(w, h)], ['blue', edge(w, h, Math.min(w, h) * 0.085)], ['gold', on(HAWK_LIGHTNING, w, h, { room: 0.78 })]], what: says('A golden hawk with its wings spread and three bolts of lightning in its claws, on white with a blue border.', book(['KoD', 34], ['TGH', 45])), flies: [{ where: 'Falme', from: from('TGH', 29), until: from('TGH', 47) }, { where: 'Ebou Dar, Amador and Tanchico', from: from('WH', 1) }] },
  'far-madding': { name: 'Far Madding', charge: HAND, layers: (w, h) => [['blue', cloth(w, h)], ['red', [{ at: ring(w / 2, h / 2, w * 0.085, 20, (h * 0.5) / (w * 0.085)), tone: 1 }]], ['gold', [...on(HAND, w, h, { x: 0.225, room: w > h ? 0.62 : 0.4 * (h / w) }), ...on(SWORD, w, h, { x: 0.785, room: w > h ? 0.78 : 0.4 * (h / w) })]]], what: says('A golden hand with its fingers up beside the staff, a golden sword beyond it, and a long red oval between, on blue.', book(['Companion', 'Far Madding'])), flies: [{ where: 'Far Madding' }] },
  dragon: { name: 'The Dragon', charge: [...DRAGON_GOLD_UNDER, ...DRAGON_RED, ...DRAGON_GOLD_OVER], size: [28, 11], layers: (w, h) => { const o = { wide: 26, high: 10.6, room: 0.88 }; return [['white', cloth(w, h)], ['gold', on(DRAGON_GOLD_UNDER, w, h, o)], ['red', on(DRAGON_RED, w, h, o)], ['gold', on(DRAGON_GOLD_OVER, w, h, o)]]; }, what: says('The banner of Lews Therin: a serpent with four legs, scaled in scarlet and gold, with a golden mane and five golden claws on each foot, along a white cloth.', book(['EotW', 52], ['TDR', 56])), flies: [{ where: 'the Stone of Tear', from: from('TDR', 56) }, { where: 'the highest tower of Cairhien', from: from('TFoH', 46) }, { where: 'the Royal Palace in Caemlyn', from: from('LoC', 1), until: from('WH', 'prologue') }] },
  light: { name: 'The Banner of Light', charge: FANG, layers: (w, h) => { const r = Math.min(w, h) * 0.39, at = (d: Drawing) => moved(d, r / 5, w / 2 - r, h / 2 - r); return [['red', cloth(w, h)], ['white', [{ at: ring(w / 2, h / 2, r, 28), tone: 1 }]], ['black', at(FANG)]]; }, what: says('The ancient sign of the Aes Sedai, black beside white, on red. It is Rand’s own.', book(['TFoH', 42], ['LoC', 1])), flies: [{ where: 'the Royal Palace in Caemlyn', from: from('LoC', 1), until: from('WH', 'prologue') }] },
  manetheren: { name: 'Manetheren', ...simple('blue', 'red', EAGLE, { room: 0.94 }), what: says('A red eagle in flight, on blue.', book(['EotW', 9], ['Companion', 'Red Eagle of Manetheren'])), flies: [{ where: 'Manetheren, before it fell' }, { where: 'the camp of Perrin, in Ghealdan', from: from('CoT', 25) }] },
  wolfhead: { name: 'Perrin of the Two Rivers', charge: WOLF, layers: (w, h) => [['white', cloth(w, h)], ['red', [...edge(w, h, Math.min(w, h) * 0.07), ...on(WOLF, w, h, { room: 0.78 })]]], what: says('A red wolf’s head on white, with a red border.', book(['TSR', 44], ['Companion', 'Red Wolfhead'])), flies: [{ where: 'the Green of Emond’s Field', from: from('TSR', 44) }] },
} satisfies Record<string, Arms>;
export type Bearer = keyof typeof ARMS;
export const armsOf = (id: Bearer): Arms => ARMS[id];
