// What the Black Tower is made of. Its own pieces, and those of the men who came to it: an Andoran farm, Taim's Saldaean domes.
import { parts as amadicia } from '../amadician/parts';
import { parts as andor } from '../andor/parts';
import { great as cairhien } from '../cairhien/great-parts';
import { palaces as works } from '../cairhien/palace-parts';
import type { Forms } from '../format';
import { parts as saldaea } from '../saldaean/parts';
import { mine as shienar } from '../shienar/parts';
import { beasts } from '../travelers/beasts';
import { camp } from '../travelers/camp';
import { tents } from '../travelers/tents';
import { parts as country } from '../two-rivers/parts';
import { villageParts as yard } from '../two-rivers/village-parts';
import { tradeParts } from '../yards/trade-parts';
import { palaceParts } from './palace-parts';
import { stone } from './stone-parts';
import { groundsParts } from './grounds-parts';
import { villageParts } from './village-parts';

const some = (from: Forms, names: readonly string[]): Forms => Object.fromEntries(names.map((n) => { if (!from[n]) throw new Error(`No part "${n}" to borrow`); return [n, from[n]]; }));
export const parts: Forms = {
  ...some(country, ['thatch', 'thatch-end', 'tiles', 'tiles-end', 'cobble', 'timber', 'boards', 'footing', 'door', 'door-to-rooms', 'barn-door', 'window', 'window-small', 'chimney', 'chimney-brick']),
  ...some(andor, ['brick', 'ashlar', 'band', 'cornice', 'haystack', 'yard-cart']),
  ...some(saldaea, ['pointed-dome', 'pointed-dome-broken', 'dome-collar', 'needle', 'finial', 'window-pointed']),
  ...some(cairhien, ['scaffold']), ...some(works, ['crane']), ...some(amadicia, ['lamp-chain']), ...some(shienar, ['fountain', 'archery-butt']), ...some(yard, ['cart', 'sacks', 'bellows', 'grindstone', 'emblem-anvil']), ...some(tradeParts, ['forge', 'anvil', 'shelter', 'staves', 'wheels', 'sawing']), 'timber-pile': tradeParts.timber,
  ...some(beasts, ['beast-horse']), ...some(camp, ['wash-line', 'washing', 'washing-b', 'crates', 'casks']), ...some(tents, ['tent-walled']),
  ...stone, ...palaceParts, ...villageParts, ...groundsParts,
};
