// Everything that Altara builds with, gathered from its three sheets.
import type { Forms } from '../format';
import { canal } from './canal';
import { grand } from './grand';
import { walls } from './walls';

export const parts: Forms = { ...walls, ...grand, ...canal };
