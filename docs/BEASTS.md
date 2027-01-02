# Animals and creatures

`src/kits/beasts/` holds every animal and creature as a model in feet, at true size: farm and road animals, wildlife, birds, the Seanchan exotics and the Shadowspawn. People are not here. See them in the gallery (`gallery.html`, "Buildings and beasts").

## How it is built

- A beast has bones, a skin hung on them, a few gaits, and `says` that keep the books, inference and invention apart. `beast.ts` has the type. `list.ts` has them all, and `beastOf(id)` finds one.
- `four.ts` builds beasts on four legs and `two.ts` those on two, and birds. Start from the nearest relative (`horses.ts`, `wild.ts`, `shadow.ts`) and change its measures.
- Gaits are functions of a turn from 0 to 1. Feet stay where they are set. When a leg can't reach the stride that was asked for, `fitted` shortens it, so read speed from the gait (`stride / seconds`), never from the number in the source.
- Winged beasts carry both folded and open wings. A gait's `gone` names the bones to leave out, and with them the wings that don't belong to it.
- `seat` and `high` tell a rider's model where to sit, how wide to straddle, where the foot rests and how tall the beast stands.

## Two ways to use one

1. **Standing still.** `index.ts` is a building kit whose parts are poses: `beast-<id>` and `beast-<id>-<pose>`, with pieces such as a saddle or mail as parts of their own. `place` puts one into a recipe, and `herd` scatters many. Each part has a fine form and a plain one, at most an eighth of it. `beast-*` parts vanish in ruins.
   A kit that only wants "a horse" in a dye of its own takes `still('bela', size)` among its parts instead, as the towns and camps do.
2. **Alive, on the map.** `living(beast, gaits)` in `living.ts` bakes the gaits into a table, and `Crowd` (`src/people/crowd.ts`) bends the skin with it on the graphics card, one draw for each kind of animal and degree of detail. The table also holds the way from standing into each gait and back, so an animal never jumps from one pose to another. Coats become cloth of the style through `dyeOf`. `src/layers/animals` draws the herds: see "Animals" in [ENGINE.md](ENGINE.md).

## Rules

- Looks come from the novels and the Companion, never from the television series or published art. What they leave open comes from the nearest real animal and is marked with `real(what, why)`.
- No colours here: `paints.ts` names the towns' materials. Gray and white are undyed `sail`, which needs seed 0.2 to be white. `place` and `herd` set it.
- A new beast needs an entry in `list.ts`. `beasts.test.ts` then checks its bones, feet, closed skin, sizes and both forms.
