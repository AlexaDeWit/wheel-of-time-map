// The animals in the gallery: each by itself in its poses, and some of them together.
import { named } from '../kits/beasts/beast';
import { herd, place } from '../kits/beasts/herd';
import kit from '../kits/beasts/index';
import { beasts } from '../kits/beasts/list';
import { common } from '../kits/common';
import { Raise, type Say } from '../kits/format';
import { settle } from '../kits/travelers/stuffs';

const GROUPS = { farm: 'On the farm', road: 'On the road', wild: 'In the wild', seanchan: 'Beasts of Seanchan', shadow: 'Spawn of the Shadow' } as const;
const ground = (draw: (b: Raise) => void, seed = 3) => () => { const b = Raise.from(kit.id, kit.parts, common, seed); draw(b); settle(b.parts); return b.parts; };
const ours = (what: string): Say[] => [{ what, basis: 'guess', why: 'A scene made up to show them together and at their true size.' }];
interface Shown { kit: typeof kit; id: string; name: string; group: string; says: readonly Say[]; parts: ReturnType<typeof ground>; up: number; back?: number; readonly edge?: number }
const together: [id: string, name: string, group: keyof typeof GROUPS, back: number, up: number, what: string, draw: (b: Raise) => void][] = [
  ['pasture', 'A flock at pasture', 'farm', 62, 2, 'Sheep of the Two Rivers, with a dog to mind them.', (b) => { herd(b, 'sheep', 22, [0, 0], 34, 6, ['', 'graze', 'graze', 'lie']); herd(b, 'lamb', 7, [6, 4], 24, 5, ['', 'lie']); place(b, 'ram', -30, 16, { turn: 1 }); place(b, 'sheepdog', 34, 20, { turn: -2 }); place(b, 'bela', -40, -10, { pose: 'graze', turn: 0.6, bare: ['saddle'] }); }],
  ['farmyard', 'A farmyard', 'farm', 48, 2, 'What a farm may keep.', (b) => { place(b, 'cow', -14, -12, { turn: 0.5 }); place(b, 'ox', 4, -16, { turn: 0.2, coat: 0 }); place(b, 'cow', -24, 0, { pose: 'lie', turn: 1.2, coat: 1 }); place(b, 'mule', 19, -12, { turn: -0.4 }); herd(b, 'goat', 3, [22, 4], 7, 5, ['', 'graze']); herd(b, 'pig', 3, [-10, 8], 6, 5.5, ['', 'graze']); herd(b, 'hen', 7, [7, 8], 6, 2, ['', 'peck', 'peck']); place(b, 'rooster', 2, 13, { turn: 0.7 }); herd(b, 'goose', 5, [-6, 20], 5, 3, ['']); herd(b, 'duck', 4, [12, 19], 4, 2.2, ['']); place(b, 'cat', 1, 2, { turn: 1.2 }); place(b, 'mastiff', 16, 14, { turn: -0.8 }); }],
  ['horses', 'Horses, mule and donkey', 'road', 46, 3, 'The builds side by side.', (b) => ['bela', 'horse', 'razor', 'tairen', 'warhorse', 'dhurran', 'cart-horse', 'mule', 'donkey'].forEach((id, i) => place(b, id, (i - 4) * 8.5, 0, { turn: 0.5, coat: 0 }))],
  ['wolves', 'Wolves and a stag', 'wild', 52, 4, 'A pack of wolves runs down a stag.', (b) => { place(b, 'stag', 18, 0, { pose: 'run', turn: -1.5 }); herd(b, 'wolf', 6, [-14, 2], 15, 7, ['run'], { turn: -1.5 }); herd(b, 'raven', 3, [4, -26], 9, 7, ['fly', 'glide'], { y: 18 }); }],
  ['exotics', 'A field of the Seanchan army', 'seanchan', 150, 8, 'The Empire’s beasts on one field: raken at rest and one that rises, to’raken, and the rest before them.', (b) => { place(b, 'toraken', -62, -30, { turn: 0.5 }); place(b, 'raken', -14, -26, { turn: 0.4 }); place(b, 'raken', 22, -26, { turn: 0.3, pose: 'stand' }); place(b, 'raken', 74, -50, { turn: 0.5, pose: 'run' }); place(b, 'sredit', 44, 4, { turn: 0.4 }); place(b, 'sredit-cow', 64, 8, { turn: 0.2, pose: 'walk' }); place(b, 'sredit-calf', 76, 15, { turn: 0.3 }); herd(b, 'torm', 4, [-34, 24], 15, 11, ['', 'walk'], { turn: 0.3 }); herd(b, 'grolm', 5, [-4, 24], 11, 8, ['', 'walk']); herd(b, 'corlm', 3, [18, 26], 8, 6, ['', 'sniff']); place(b, 'lopar', 34, 26, { turn: 0.4 }); place(b, 'lopar', 46, 24, { turn: -0.2, pose: 'rear' }); }],
  ['fist', 'Trollocs and their Myrddraal', 'shadow', 50, 5, 'A band of Trollocs, driven by a Myrddraal, with two Darkhounds.', (b) => { const all = ['trolloc-wolf', 'trolloc-ram', 'trolloc-goat', 'trolloc-boar', 'trolloc-eagle', 'trolloc-bear']; for (let i = 0; i < 18; i++) place(b, all[(i * 5 + (i >> 2)) % 6], ((i % 6) - 2.5) * 8 + b.between(-1.4, 1.4), -Math.floor(i / 6) * 9 + b.between(-1.6, 1.6), { pose: b.pick(['', 'walk', 'walk']), turn: b.between(-0.3, 0.3), k: b.between(0.94, 1.04) }); place(b, 'myrddraal', 2, 11, { turn: 0.2 }); place(b, 'darkhound', -16, 11, { pose: 'walk', turn: 0.2 }); place(b, 'darkhound', 19, 12, { turn: -0.3 }); }],
  ['worms', 'A pack of Worms', 'shadow', 70, 5, 'How a pack of them might look, with a Trolloc beside it for its size.', (b) => { place(b, 'worm', 0, 0, { turn: 0.5 }); place(b, 'worm', -24, -14, { turn: 0.7, pose: 'rear' }); place(b, 'worm', 26, -16, { turn: 0.3, pose: 'rear' }); place(b, 'trolloc-goat', -34, 24, { turn: 2.6, pose: 'run' }); }],
];
export const animals: Shown[] = (Object.keys(GROUPS) as (keyof typeof GROUPS)[]).flatMap((group) => [
  ...together.filter((t) => t[2] === group).map(([id, name, , back, up, what, draw]): Shown => ({ kit, id: `beasts/${id}`, name, group: GROUPS[group], says: ours(what), parts: ground(draw), back, up })),
  ...beasts.filter((q) => q.group === group).map((beast): Shown => {
    let edge = 2;
    return { kit, id: `beasts/${beast.id}`, name: beast.name, group: GROUPS[group], says: beast.says, up: beast.high * 0.55, get edge() { return edge; }, parts: ground((b) => {
      let x = 0; // one of each pose, side by side
      for (const [i, [pose]] of beast.poses.entries()) {
        const sizes = ['', ...Object.keys(beast.also ?? {})].map((p) => b.sizeOf(named(beast, pose, p))), w = Math.max(...sizes.map((q) => q[0])), lift = pose === 'fly' || pose === 'glide' ? beast.high * 1.3 : 0;
        x += w / 2; place(b, beast, x, 0, { pose, coat: i % beast.coats.length, turn: 0, y: lift }); x += w / 2 + beast.high * 0.5;
        edge = Math.max(i ? edge : 0, w * 0.25, beast.high * 0.6);
      }
    }) };
  }),
]);
