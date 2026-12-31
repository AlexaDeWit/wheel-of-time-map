// The one list of layers, in start and update order. Adding work to a layer never edits this file.
import type { Layer } from '../contracts';
import labels from '../layers/labels';
import landmarks from '../layers/landmarks';
import roads from '../layers/roads';
import settlements from '../layers/settlements';
import sky from '../layers/sky';
import terrain from '../layers/terrain';
import ui from '../layers/ui';
import vegetation from '../layers/vegetation';
import water from '../layers/water';

export { terrain };
export const layers: Layer[] = [sky, terrain, water, roads, vegetation, settlements, landmarks, labels, ui];
