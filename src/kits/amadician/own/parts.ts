// Shapes that only the houses in this folder use.
import type { Forms } from '../../format';
import { ownParts as ebou } from '../../altaran/own/parts';
import { parts as andor } from '../../andor/parts';
import { stores } from '../../borderland/stores';

export const ownParts: Forms = { hoist: andor.hoist, anvil: stores.anvil, 'cloth-lines': ebou['cloth-lines'] };
