import { expect, it } from 'vitest';
import places from '../../world/skeleton/places.json';
import { isNamed } from './changes';
import { HELD_PLACES, heldOf } from './held';
import { at, endOf, START } from './when';

it('keeps a plainer word for each place until the story has been there', () => {
  for (const id of HELD_PLACES) {
    const look = places.find((p) => p.id === id)?.look;
    expect(look, id).toBeTruthy();
    expect(heldOf(id, START), id).not.toBe(look);
    expect(heldOf(id, START), id).toBeTruthy();
    expect(heldOf(id, endOf('AMoL')), id).toBeNull();
  }
  expect(heldOf('rhuidean', endOf('TDR'))).not.toMatch(/dome|palace/);
  expect(heldOf('rhuidean', endOf('TSR'))).toBeNull();
  expect(heldOf('caemlyn', START)).toBeNull();
});
it('names no stronghold of the Shadow before its book', () => {
  expect(['moridins-fortress', 'town-in-blight'].map((id) => isNamed(id, endOf('KoD')))).toEqual([false, false]);
  expect(['moridins-fortress', 'town-in-blight'].map((id) => isNamed(id, at('AMoL', 0)))).toEqual([true, true]);
});
