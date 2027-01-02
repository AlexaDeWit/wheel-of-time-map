// Everything that Altara builds with, gathered from its sheets. Other kits borrow from here, so what this one borrows from them is in outdoors.ts, and joins in index.ts.
import type { Forms } from '../format';
import { bridges } from './bridges';
import { canal } from './canal';
import { emblems } from './emblems';
import { grand } from './grand';
import { palaceParts } from './palace-parts';
import { roomParts } from './room-parts';
import { walls } from './walls';

export const parts: Forms = { ...walls, ...grand, ...canal, ...bridges, ...emblems, ...roomParts, ...palaceParts };
