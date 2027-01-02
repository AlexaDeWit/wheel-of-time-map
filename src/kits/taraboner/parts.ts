// Everything that Tarabon builds with. What looks the same in Ebou Dar is borrowed from there.
import type { Forms } from '../format';
import { parts as altaran } from '../altaran/parts';
import { PANTILE, pitched, pitchedSize } from '../roofs';
import { circle } from './circle-parts';
import { grand } from './grand';
import { things } from './things';
import { walls } from './walls';
import { walls as forts } from '../walls';

const { rooftop, hatch, jar, peel, laundry, 'laundry-poles': poles, awning, chimney, basin, water, flight } = altaran, tile = pitched(PANTILE, pitchedSize(8, 27, 12));

export const parts: Forms = { rooftop, hatch, jar, peel, laundry, 'laundry-poles': poles, awning, chimney, basin, water, flight, 'walk-broken': altaran['arcade-broken'], 'column-broken': altaran['column-broken'], tiles: tile.bay, 'tiles-end': tile.end, ...walls, ...grand, ...things, ...circle, 'fort-drum': forts.drum };
