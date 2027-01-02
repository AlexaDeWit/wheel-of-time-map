import type { House } from '../../kits/camp-siege/scenes';

/** Whose banners fly in each, the greatest first, and the heading of the city as seen from it: 0 is east, a quarter turn south. */
export const SIEGE: Readonly<Record<string, { houses: readonly House[]; city: number; seed: number }>> = {
  'siege-tar-valon-road': { houses: ['marne', 'raened', 'talkend'], city: 1.89, seed: 700 },
  'siege-erinin-road': { houses: ['sarand', 'talkend'], city: -3.11, seed: 720 },
  'siege-far-madding-road': { houses: ['marne', 'baryn'], city: -1.87, seed: 740 },
  'siege-caemlyn-road': { houses: ['arawn', 'raened'], city: 0.57, seed: 760 },
  'siege-west': { houses: ['anshar'], city: 0.03, seed: 780 },
  'siege-north': { houses: ['baryn', 'anshar'], city: 1.22, seed: 800 },
  'siege-south-east': { houses: ['arawn'], city: -2.5, seed: 820 },
  'siege-south-west': { houses: ['sarand'], city: -0.91, seed: 840 },
};
