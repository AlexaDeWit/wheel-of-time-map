// The one list of layers, in start and update order. Adding work to a layer never edits this file.
import type { Layer } from '../contracts';
import animals from '../layers/animals';
import blight from '../layers/blight';
import falme from '../layers/falme';
import farmland from '../layers/farmland';
import fog from '../layers/fog';
import journeys from '../layers/journeys';
import labels from '../layers/labels';
import landmarks from '../layers/landmarks';
import raken from '../layers/raken';
import roads from '../layers/roads';
import rooms from '../layers/rooms';
import season from '../layers/season';
import signals from '../layers/signals';
import settlements from '../layers/settlements';
import sky from '../layers/sky';
import story from '../layers/story';
import terrain from '../layers/terrain';
import townsfolk from '../layers/townsfolk';
import traffic from '../layers/traffic';
import wayfarers from '../layers/traffic/wayfarers';
import ui from '../layers/ui';
import undergrowth from '../layers/undergrowth';
import vegetation from '../layers/vegetation';
import water from '../layers/water';
import ways from '../otherworlds/ways';

export { terrain };
// Sky comes after landmarks because smoke rises from where they stand this frame.
export const layers: Layer[] = [terrain, water, roads, traffic, wayfarers, vegetation, undergrowth, farmland, blight, settlements, rooms, ways, animals, landmarks, townsfolk, falme, raken, signals, sky, fog, labels, ui, journeys, story, season];
