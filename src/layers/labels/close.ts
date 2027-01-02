// Names within a village, shown only to someone who stands near by. Feet from the place's own point, x east
// and z south, as its plan has them; `up` clears the roof. Each should be a name the books use.
export interface Close { name: string; x: number; z: number; up: number; /** How many feet away it is still named. */ reach: number }

export const CLOSE: Readonly<Record<string, readonly Close[]>> = {
  'emonds-field': [
    { name: 'The Green', x: -420, z: 96, up: 12, reach: 1400 },
    { name: 'The Winespring', x: -786, z: 6, up: 14, reach: 1100 },
    { name: 'The Winespring Inn', x: 66, z: 78, up: 52, reach: 1400 },
    { name: 'The Spring Pole', x: -690, z: 62, up: 12, reach: 350 },
    { name: 'The Wagon Bridge', x: 0, z: 0, up: 12, reach: 500 },
    { name: 'Master Thane’s mill', x: 1000, z: 62, up: 50, reach: 900 },
    { name: 'Master Luhhan’s forge', x: -66, z: -560, up: 30, reach: 600 },
  ],
  'watch-hill': [{ name: 'The White Boar', x: -680, z: -6, up: 52, reach: 1500 }],
  'deven-ride': [{ name: 'The Goose and Pipe', x: -6, z: -130, up: 48, reach: 1000 }],
};
