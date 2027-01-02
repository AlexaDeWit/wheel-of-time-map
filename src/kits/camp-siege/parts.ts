// What the camps round Caemlyn are made of. Nothing here is new but the banners: an army of Andor pitches what other armies pitch.
import type { Forms } from '../format';
import { parts as sisters } from '../camp-sisters/parts';
import { banners } from '../heraldry/banner';
import { camp } from '../travelers/camp';

/** The Houses that the books name in these camps and whose signs they describe. */
export const HOUSES = ['marne', 'arawn', 'sarand', 'baryn', 'anshar', 'raened', 'talkend'] as const;

const pick = (from: Forms, names: string): Forms => Object.fromEntries(names.split(' ').map((n) => { if (!from[n]) throw new Error(`no part ${n}`); return [n, from[n]]; }));
export const parts: Forms = {
  ...pick(sisters, 'tent-small tent-walled tent-store tent-command tent-round tent-small-mended tent-walled-mended tent-store-mended tent-command-mended shelter-brush fire-ring fire-ring-broken faggots embers tripod log-seat wash-line washing washing-b horse-line mast crates casks sacks hay lances beast-horse beast-horse-grazing wagon wagon-hoops wagon-tilt water-cart field-forge lamp-stand'),
  ...pick(camp, 'streamer'),
  ...Object.fromEntries(Object.entries(banners).filter(([n]) => ['andor', ...HOUSES].some((h) => n.startsWith(`banner-${h}-`)))),
};
