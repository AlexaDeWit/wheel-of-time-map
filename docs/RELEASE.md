# Publishing the map

The map is at https://alexadewit.github.io/wheel-of-time-map/. The site and the repository are both public. Only what `npm run release` stages may be uploaded to the site.

`.github/workflows/publish.yml` runs every night and on demand. It takes the newest commit on `main`, runs every check on it and publishes it, and does nothing if that commit is live already. If a check fails, the live map stays as it was until `main` is mended. That should be rare: every pull request goes through all of this but the last step before it is merged (`check.yml`), and so does `main` after it. It tags `release-N` last, after flying over the live map, so a tag means that release was seen working. A red run may have changed the live map: look at which step failed.

**"What's new" notes.** Every change that a visitor can see brings a small file in `news/`: see its README. Publishing adds them to `world.json`. Areas and spots can carry notes too, in `improved`, where `release` can be any number: publishing gives each note the release it first appears in, by comparing with the live map. Changing a note's text makes it new again.

**Try it here.** `npm run release -- --release 1` stages in `out/release/site`. Add `--world test-world` before a real world is baked. It builds, joins tiles into packs, runs the public check and flies over the exact files on a desktop screen. GitHub's machines have no graphics card, so there the real map only has to open and draw without an error: the whole flight is for your own machine. A phone holds nothing up, so it flies only when asked: `node tools/flight/run.mjs --published --screen phone`. Screenshots are in `out/flight`. Look at the two `street-` pictures of Tar Valon and Emond's Field before publishing something new: the flight passes even when a city floats or the camera stands inside a house.

**Publish now.** Start the `publish` workflow by hand on `main`.

**Try a branch on a real phone.** Set `NEXT` in `publish.yml` to a branch. Each publish then also serves that branch's newest build, from a `check` run started by hand on it, at `/next/`, with the map's own world and the same public check. The branch needs `main`'s `check.yml`, which keeps the build. The rule that the page loads only its own files is checked for the map, not for the preview: run the branch's flight with `--published` yourself. It can't hold the map up: if it fails, `/next/` is missing and the step shows why. Empty `NEXT` when the branch is merged.

**Time.** A publish takes about 40 minutes, and about ten minutes more when the world has changed and is baked again. One publish a night is the rule. Never queue one behind another: gather what is merged and send it out together. Start others by hand only for something worth seeing that day, after flying it here.

**The download.** Each publish also makes a [GitHub Release](https://github.com/AlexaDeWit/wheel-of-time-map/releases) with `wheel-of-time-map.zip`, a copy of the map that opens from disk: unzip it and open `index.html`. A browser won't let a page on disk load modules or fetch files, so `tools/release/download.mjs` puts the code inside each page and the data into scripts beside it, then opens the unzipped copy as a check. After `npm run release` you can run it here. If it fails, the map still goes out and only the `release` job is red. Releases can't be changed once they are out, so a fix comes with the next one.

**Who may write.** In `publish.yml` the jobs that run our code can only read. `deploy` may write to Pages and `release` may make releases, each in an environment that only `main` can use. Actions are pinned to full commits: to update one, take the commit that the new version's tag names. The zip carries a signed proof of the run that built it: `gh attestation verify wheel-of-time-map.zip -R AlexaDeWit/wheel-of-time-map`.

**Roll back.** Revert the bad commit on `main`, so the next night doesn't bring it back. Then start `publish` by hand with `ref` set to the last good tag, such as `release-12`. A run with `ref` never skips and adds no tag. A commit that carries a release tag isn't checked again.

**The public check** (`findPrivate` in `tools/release/stage.mjs`) refuses kinds of files that aren't part of the map, names, addresses and paths from the project, and quotations of 12 words or more in the world data. It can't recognise book text without quotation marks, and doesn't look for quotations in the code: `look`, `terrain` and `fills` must be in our own words. Everything in `world.json` can be read by anyone.

**The page** loads only its own files, no other host. The staged flight enforces this and the 8 MB first view.

**The shared link.** `index.html` holds the title, text and picture that social sites show for a link to the map. The picture is `public/social-card.jpg`, a real view drawn by `tools/card/make.mjs` from the baked world. Draw it again when the map looks better, and keep its `og:image:alt` true to it. Social sites keep an old card for a while.

**Without WebGPU** the page shows `public/still.jpg`, a view from orbit drawn by the same tool, with a few words on which browsers can fly the map. Keep those words (in `src/main.ts`) true to the [WebGPU status page](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status).
