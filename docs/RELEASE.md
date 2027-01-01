# Publishing the map

The map is at https://alexadewit.github.io/wheel-of-time-map/. The site is public and the repository is private, so only what `npm run release` stages may ever be uploaded.

`.github/workflows/publish.yml` runs every night and on demand. It publishes the newest commit on `main` whose checks passed, and does nothing if that commit is live already. It tags `release-N` last, after flying over the live map, so a tag means that release was seen working. A red run may have changed the live map: look at which step failed.

**"What's new" notes.** In `improved`, `release` can be any number: publishing gives each note the release it first appears in, by comparing with the live map. Changing a note's text makes it new again.

**Try it here.** `npm run release -- --release 1` stages in `out/release/site`. Add `--world test-world` before a real world is baked. It builds, joins tiles into packs, runs the public check and flies over the exact files on a phone and a desktop screen. Screenshots are in `out/flight`. Look at the two `street-` pictures of Tar Valon and Emond's Field before publishing something new: the flight passes even when a city floats or the camera stands inside a house.

**Publish now.** Start the `publish` workflow by hand on `main`.

**Try a branch on a real phone.** Set `NEXT` in `publish.yml` to a branch. Each publish then also serves that branch's newest checked build at `/next/`, with the map's own world and the same public check. The branch needs `main`'s `check.yml`, which keeps the build. The rule that the page loads only its own files is checked for the map, not for the preview: run the branch's flight with `--published` yourself. It can't hold the map up: if it fails, `/next/` is missing and the step shows why. Empty `NEXT` when the branch is merged.

**Time.** With the world already baked, a publish takes about six minutes to go live. `bake.yml` bakes a changed world as soon as it is on `main`, and saves it in the cache for `publish.yml`. Both files must use the same key.

**Roll back.** Revert the bad commit on `main`, so the next night doesn't bring it back. Then start `publish` by hand with `ref` set to the last good tag, such as `release-12`. A run with `ref` never skips and adds no tag.

**The public check** (`findPrivate` in `tools/release/stage.mjs`) refuses kinds of files that aren't part of the map, names, addresses and paths from the project, and quotations of 12 words or more in the world data. It can't recognise book text without quotation marks, and doesn't look for quotations in the code: `look`, `terrain` and `fills` must be in our own words. Everything in `world.json` can be read by anyone.

**The page** loads only its own files, no other host. The staged flight enforces this and the 8 MB first view.
