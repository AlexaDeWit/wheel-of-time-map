// Where the White Bridge stands and how long it is, for the bake, which keeps ships away from it.
export const HALF = 2_100, /** How far its ends run on over the banks, down to the ground. */ RAMP = 300;
export const whiteBridge = { id: 'white-bridge', placeId: 'whitebridge', sizeFt: 2 * (HALF + RAMP), river: 'span', spanFt: 3_400 } as const;
