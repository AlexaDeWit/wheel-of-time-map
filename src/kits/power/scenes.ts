// The small things of the One Power, each by itself on a bit of the floor where the books have it.
// Whoever builds the room or the square where one belongs can put the part there with one line.
import type { Building, Raise, Say } from '../format';
import { src } from '../old-stones/build';
import { BLUE, CLOUDED, CRYSTAL, FLOOR, GILT, GOLD, GRAY, IVORY, LEATHER, LINEN, RED_CRYSTAL, REDSTONE, SCARLET, SKY, WHITE, YELLOW } from './stuffs';

const floor = (b: Raise, wide = 26, shade = 1) => b.put('round-floor', FLOOR, 0, 0, 0, { size: [wide, 0.5, wide], seen: 0, shade });
const SWORD: readonly Say[] = [
  { what: 'Blade, guard and hilt are all as clear as glass, the blade has a slight curve, and light breaks in it into glitters. Yet it feels like steel in the hand.', basis: 'book', src: src(['TDR', 55], ['TSR', 2], ['WH', 35]) },
  { what: 'It measures a little over four feet from end to end.', basis: 'guess', why: 'No book measures it. The hilt is called long, so there is room on it for both hands.' },
];
const columns = (b: Raise) => { for (const [x, z] of [[-17, 5], [-11, -14], [11, -14], [17, 5]] as const) b.put('great-column', REDSTONE, x, 0, z, { seen: 0, shade: 1.15 }); };
export const hanging: Building = {
  id: 'callandor', name: 'Callandor in the Heart of the Stone', place: 'tear-city', ground: [46, 46], sign: null,
  says: [
    { what: 'Deep in Tear’s great fortress a crystal sword hangs in the air under a dome with its hilt down, and nothing holds it there. It turns slowly where it hangs.', basis: 'book', src: src(['TDR', 4], ['TDR', 55]) }, ...SWORD,
    { what: 'The hilt is at the height of a tall man’s chest.', basis: 'inferred', src: src(['TDR', 55]), why: 'A man standing on the floor can take hold of it.' },
    { what: 'Only four of the polished redstone columns are here, and nothing of the dome.', basis: 'guess', why: 'They show how big the sword is. The hall itself belongs inside the Stone.' },
  ],
  build(b) { floor(b, 46); columns(b); b.put('callandor', CRYSTAL, 0, 4.9, 0, { turn: 0.5, seen: 0, shade: 1.15 }); },
};
export const sunk: Building = {
  id: 'callandor-in-the-floor', name: 'Callandor driven into the floor', place: 'tear-city', ground: [46, 46], sign: null,
  says: [
    { what: 'Rand has driven the sword halfway into the floor under the dome, and there it stays when he leaves Tear.', basis: 'book', src: src(['TSR', 21]) }, ...SWORD,
    { what: 'Small cracks run through the floorstones round the blade.', basis: 'guess', why: 'The stones may just as well have closed on it without a mark.' },
  ],
  build(b) { floor(b, 46); columns(b); b.put('callandor-sunk', CRYSTAL, 0, 0.5, 0, { turn: 0.3, seen: 0, shade: 1.05 }).put('floor-cracks', FLOOR, 0, 0.5, 0, { seen: 0.5, shade: 0.5 }); },
};
export const laid: Building = {
  id: 'callandor-on-its-stand', name: 'Callandor on a stand from the High Lords', place: 'tear-city', ground: [14, 14], sign: null,
  says: [
    { what: 'While Rand sleeps in the Stone the sword lies in his rooms, on a stand that is a man’s height and just as broad, all carving and gilt and set with gems.', basis: 'book', src: src(['TSR', 2]) }, ...SWORD,
    { what: 'The scrolls and the rising sun are ours.', basis: 'guess', why: 'The carving is told, and what it shows isn’t.' },
  ],
  build(b) { floor(b, 14); b.put('sword-stand', GILT, 0, 0.5, 0, { seen: 0 }).put('stand-gems', SCARLET, 0, 0.5, 0, { seen: 1 }).put('stand-gems-b', BLUE, 0, 0.5, 0, { seen: 1 }).put('callandor-laid', CRYSTAL, 0, 3.95, 0.5, { seen: 0, shade: 1.1 }); },
};
export const doorway: Building = {
  id: 'redstone-doorway', name: 'The twisted redstone doorway', place: 'rhuidean', ground: [12, 6], sign: null,
  says: [
    { what: 'A tall doorframe of polished redstone stands on two corners, and no push will tip it over. Something is wrong with the way its sides meet, and the eye slides off whoever tries to follow them round.', basis: 'book', src: src(['TSR', 6], ['TSR', 15], ['TSR', 24]) },
    { what: 'There are two of them, one in the Stone of Tear and one in Rhuidean.', basis: 'book', src: src(['TSR', 15], ['TSR', 24], ['TFoH', 7]) },
    { what: 'Each side is a straight bar that makes a quarter turn on its way, and the two posts lean opposite ways.', basis: 'guess', why: 'The twist is told, and how it goes isn’t. This one makes the corners hard to believe from every side.' },
  ],
  build(b) { b.put('redstone-doorway', REDSTONE, 0, 0, 0, { seen: 0, shade: 1.35 }); },
};
export const chair: Building = {
  id: 'red-crystal-chair', name: 'A chair of red crystal', place: 'rhuidean', ground: [8, 8], sign: null,
  says: [
    { what: 'It is a plain chair, such as might sit by any hearth, except that somebody made it out of red crystal and left it on the pavement in Rhuidean.', basis: 'book', src: src(['TSR', 58], ['TFoH', 2]) },
    { what: 'Its shape, cut from a few thick slabs.', basis: 'guess', why: 'That it is a chair and plainly carved is all that is told.' },
  ],
  build(b) { b.put('crystal-chair', RED_CRYSTAL, 0, 0, 0, { seen: 0, shade: 1.3 }); },
};
export const rings: Building = {
  id: 'gray-rings', name: 'Three joined gray rings', place: 'rhuidean', ground: [20, 20], sign: null,
  says: [
    { what: 'Three rings of dull gray metal stand on edge, joined in the middle, and each is over two paces wide. A leather rope is strung round them, because nobody may go in without leave from the Wise Ones.', basis: 'book', src: src(['TFoH', 7]) },
    { what: 'They meet at one point of each ring, like the leaves of a clover seen from above.', basis: 'inferred', src: src(['TFoH', 7]), why: 'It is the plainest way for three to stand on edge and be joined in the middle.' },
  ],
  build(b) {
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; b.from(3.72 * Math.cos(a), 0, 3.72 * Math.sin(a), a).put('joined-ring', GRAY, 0, 0, 0, { seen: 0, shade: 1.1 }); }
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, c = ((i + 0.5) / 6) * Math.PI * 2; b.put('box', LEATHER, 9 * Math.cos(a), 0, 9 * Math.sin(a), { size: [0.25, 3, 0.25], turn: a, seen: 0, shade: 0.7 }); b.from(9 * Math.cos(Math.PI / 6) * Math.cos(c), 0, 9 * Math.cos(Math.PI / 6) * Math.sin(c), c + Math.PI / 2).put('box', LEATHER, 0, 2.6, 0, { size: [9, 0.1, 0.1], seen: 0, shade: 0.9 }); }
  },
};
/** A key stands on its own: figure, face and ball. */
export const key = (b: Raise, who: 'man' | 'woman', shade = 1.1) => b.put(`sage-${who}`, IVORY, 0, 0, 0, { seen: 0.5, shade: 1.06 }).put(`sage-head-${who}`, IVORY, 0, 0, 0, { seen: 0.5, shade: 1.06 }).put('sage-ball', CRYSTAL, 0, 0, 0, { seen: 0.5, shade });
export const keys: Building = {
  id: 'access-keys', name: 'The two figurines with crystal balls', place: 'rhuidean', ground: [4, 4], sign: null,
  says: [
    { what: 'They are a foot tall and made of shiny white stone, a bearded man and a woman, both in loose robes, with wise and quiet faces. Each of them lifts one hand with a ball of clear crystal in it.', basis: 'book', src: src(['TSR', 24], ['TSR', 58]) },
    { what: 'Each is the key to a statue as big as a hill. His lies near Tremonsien in Cairhien, and hers on Tremalking, far out in the Sea Folk’s isles.', basis: 'book', src: src(['TSR', 58], ['WH', 35]) },
    { what: 'They stand side by side on a stone here so that one can look at both.', basis: 'guess', why: 'In Rhuidean they lie among many other things.' },
  ],
  build(b) { b.put('box', FLOOR, 0, 0, 0, { size: [2.6, 1.9, 1.5], seen: 0, shade: 0.72 }); key(b.from(-0.55, 1.9, 0, 0.12), 'man'); key(b.from(0.5, 1.9, 0, -0.12), 'woman'); },
};
const bowlSays: readonly Say[] = [
  { what: 'The crystal is thick, clear and heavy, a shallow dish over two feet wide, and its whole inside is carved with clouds.', basis: 'book', src: src(['LoC', 13], ['TPoD', 5]) },
  { what: 'The wrappings are spread out under it like a sheet.', basis: 'inferred', src: src(['TPoD', 5]), why: 'It came up the hill in white cloth, and was used lying on the ground.' },
];
export const bowl: Building = {
  id: 'bowl-of-the-winds', name: 'The Bowl of the Winds', place: 'kins-farm', ground: [8, 8], sign: null,
  says: [...bowlSays, { what: 'While the circle of women draws on it the crystal turns the blue of a pale sky, and the clouds in it begin to drift.', basis: 'book', src: src(['TPoD', 5]) }],
  build(b) { b.put('wrapping', WHITE, 0, 0, 0, { seen: 0 }).put('bowl-clouds', SKY, 0, 0.1, 0, { seen: 0, shade: 2.4 }); },
};
export const bowlAfter: Building = {
  id: 'bowl-of-the-winds-after', name: 'The Bowl of the Winds after it was used', place: 'kins-farm', ground: [8, 8], sign: null,
  says: [...bowlSays, { what: 'When it is over the crystal is clear again, yet what was carved in it has changed from clouds to high waves.', basis: 'book', src: src(['TPoD', 5]) }],
  build(b) { b.put('wrapping', LINEN, 0, 0, 0, { seen: 0 }).put('bowl-waves', CRYSTAL, 0, 0.1, 0, { seen: 0, shade: 1.1 }); },
};
export const guardian: Building = {
  id: 'far-madding-guardian', name: 'The floor of the Guardian', place: 'far-madding', ground: [110, 110], sign: null,
  says: [
    { what: 'Under the dome of the Hall of the Counsels the floor is a maze of blue and white tiles, polished smooth, with a red oval in the middle that comes to a point at both ends and has a yellow edge.', basis: 'book', src: src(['WH', 24]) },
    { what: 'Three women in white sit on stools by the wall, spread evenly round it. Beside each of them a disc of clouded crystal is let into the floor, a span wide, and in the disc a slender needle of clearer crystal points at the middle as long as nobody in the city channels.', basis: 'book', src: src(['WH', 24]) },
    { what: 'A metal collar with marks like a compass goes round each disc, and so the women can tell where the channeler is.', basis: 'book', src: src(['WH', 24]) },
    { what: 'The course of the maze is ours, and so is the width of the floor.', basis: 'guess', why: 'Nobody in the book walks it. The dome above is a hundred feet high.' },
  ],
  build(b) {
    b.put('maze-blue', BLUE, 0, 0, 0, { seen: 0 }).put('maze-white', WHITE, 0, 0, 0, { seen: 0, shade: 0.95 }).put('maze-middle', WHITE, 0, 0, 0, { seen: 0, shade: 0.95 }).put('maze-oval-rim', YELLOW, 0, 0, 0, { seen: 0 }).put('maze-oval', SCARLET, 0, 0, 0, { seen: 0 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.52, at = b.from(44 * Math.cos(a), 0, 44 * Math.sin(a), a - Math.PI / 2); at.put('clouded-disc', CLOUDED, 0, 0, 0, { seen: 0, shade: 1.1 }).put('disc-collar', GRAY, 0, 0, 0, { seen: 0, shade: 1.5 }).put('disc-wedge', CRYSTAL, 0, 0.02, 0, { seen: 0, shade: 1.1 }).put('stool', GOLD, 4.9, 0.12, 2.2, { seen: 0, shade: 0.9 }); }
  },
};
