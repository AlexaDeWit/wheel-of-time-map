// A harbour as the map has it: docks with what lies on them, ships tied up, at anchor and under sail, and the small boats
// between. tools/harbours says where each lies. Every ship and every dock has a `foot` of its own, in the water.
import type { Harbour } from '../../contracts';
import { Biome } from '../../contracts';
import type { Mat } from '../../layers/settlements/kits';
import { common } from '../common';
import { Raise, type Placed } from '../format';
import { BROWN, CANVAS, FLAX, GRAY, OAK, PAINT, PINE, TARRED, afloat, type Look } from './afloat';
import { pierOut } from './harbour';
import kit from './index';
import { bumboat, fishing } from './shore';
import { SHIPS, type Name } from './vessels';

const STONE: Mat = `stone|${Biome.Hills}`;
/** Who paints and rigs them alike: the Sea Folk, with their white sails. */
const SEA_FOLK = new Set<Name>(['raker', 'skimmer', 'soarer', 'darter']), LARGE = new Set<Name>(['raker', 'greatship', 'squat']);
/** Hulls come in few woods and few paints, as a ship's brightness tells her from the next as well. */
function look(b: Raise, name: Name): Look {
  if (name === 'greatship') return { wood: TARRED, shade: b.between(1.7, 2.1), cloth: FLAX, spars: PINE };
  const dark = LARGE.has(name) || b.rng() < 0.3;
  return { wood: dark ? TARRED : b.pick([BROWN, OAK, GRAY]), shade: dark ? b.between(1.5, 2.1) : b.between(0.82, 1.15), band: b.rng() < 0.85 && `${name}-band` in kit.parts ? b.pick([PAINT.white, PAINT.green, PAINT.blue, PAINT.teal, PAINT.red]) : undefined, bandShade: b.between(0.85, 1.1), cloth: SEA_FOLK.has(name) ? CANVAS : FLAX, spars: PINE };
}
/** Fire along her decks, highest on the towers at her two ends. */
function burn(b: Raise, long: number) {
  for (const [at, high] of [[-0.4, 1.35], [-0.24, 0.9], [-0.06, 0.6], [0.14, 0.75], [0.36, 1.1]]) {
    const k = (long / 226) * high * b.between(0.85, 1.2);
    b.put('blaze', 'glow', at * long, (high > 1 ? 21 : 9) * (long / 226), b.between(-7, 7), { size: [34 * k, 44 * k, 30 * k], turn: b.between(0, 3), seen: 0, shade: b.between(0.9, 1.15) });
  }
}
export function raisePort({ place, docks, piers, ships }: Harbour): Placed[] {
  let seed = 7;
  for (const c of place) seed = (seed * 31 + c.charCodeAt(0)) % 1_000_003;
  const b = Raise.from(kit.id, kit.parts, common, seed), stone = docks === 'stone', mat = stone ? STONE : GRAY;
  for (const [x, z, turn, long, wide] of piers) {
    // It stands at the height of the water off its far end. Its land end is buried in the bank.
    const c = Math.cos(turn), s = Math.sin(turn), end = b.apart(x + c * long * 0.9, z + s * long * 0.9, turn), at = end.from(-long * 0.9, 0, 0);
    pierOut(at, long, mat, { part: stone ? 'dock-stone' : 'pier-deck', wide, wood: GRAY, crane: long > 130 && b.rng() < 0.6 ? long * b.between(0.45, 0.75) : null, shade: stone ? 0.95 : 0.85 });
  }
  for (const [kind, x, z, turn, way] of ships) {
    const name = kind as Name, at = b.apart(x, z, turn);
    if (!(name in SHIPS)) continue;
    if (way === 'wreck') { at.put(`${name}-hull-broken`, TARRED, 0, -SHIPS[name].hull.deep * b.between(0.1, 0.35), 0, { seen: 0, shade: b.between(0.35, 0.6) }); continue; }
    if (name === 'bumboat') bumboat(at, 0, 0, 0);
    else if (name === 'fisher') fishing(at, 0, 0, 0, b.pick([BROWN, GRAY, OAK]));
    else {
      const fire = way === 'burning', ship = afloat(at, name, 0, 0, 0, { ...look(b, name), ...(fire && { shade: 0.5 }), sails: way === 'set' ? 'set' : fire ? 'down' : 'furled', oars: way === 'oars' });
      if (fire) burn(ship, SHIPS[name].hull.long);
      if (name === 'soarer') ship.put('soarer-shutters', PAINT.red, 0, 0, 0, { seen: 1.5, shade: 1.2 });
    }
  }
  return b.parts;
}
