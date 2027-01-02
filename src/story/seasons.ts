// The seasons of the story, as far as the map shows them. What the novels say is under "The seasons" in docs/TIME.md.
import { stateOf } from './changes';
import type { When } from './when';

/** How deep winter lies on the land, 0 to 1. */
export const winterOn = (now: When): number => (stateOf('winter', now) === 'deep' ? 1 : 0);
