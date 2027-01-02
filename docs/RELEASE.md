# Publishing the map

The map lives at https://alexadewit.github.io/wheel-of-time-map/. Both the site and this repository are public, and only what `npm run release` stages may go on the site.

## How a version goes out

It takes two steps, and they are kept apart so that a broken `main` never holds up what was merged before it.

First comes `.github/workflows/check.yml`, which runs on `main` after every merge. It runs every test, bakes the world if anything it is made from has changed, stages the site, and sees that it opens and draws. If that comes out green, this version can go out, and its site is kept for 30 days. When versions are merged faster than the check can run, only the newest waits its turn. Pull requests get a shorter set of checks: see "What GitHub checks" in `BUILD.md`.

Then comes `.github/workflows/publish.yml`, every night and whenever somebody starts it. It takes the newest version that has passed, writes the release number and the numbers of the notes into its `world.json`, runs the public check on that file again and sends the site out. Nothing is built or baked a second time. If no version has passed since the last release, it does nothing. If newer commits haven't passed, its log says how many, and they can't go out until `check` is mended.

The tag `release-N` is made last, after the live map has been opened, so a tag means that the release was seen working. A red run may already have changed the live map, so look at which step failed.

A version is ready some 8 minutes after its merge, or some 12 if part of the world has to be baked. Only a change to the code that bakes it takes 20. A publish then goes live in under a minute, and needs about 3 minutes in all to open the live map, make the download and tag it.

Keep to one publish a night. Never queue one behind another: gather what is merged and send it out together. If something is worth seeing that same day, look at it on your own machine first, then start the `publish` workflow by hand on `main`.

## "What's new" notes

Every change that a visitor can see brings a small file in `news/`, and the README there says how to write one. Publishing adds them to `world.json`. Areas and spots can carry notes too, in `improved`. Their `release` can be any number, because publishing compares them with the live map and gives each note the release it first appears in. Changing a note's text makes it new again.

## Trying it here first

`npm run release -- --release 1` stages the site in `out/release/site`. Add `--world test-world` if you haven't baked a real world yet. It builds, joins tiles into packs, runs the public check and flies over the exact files on a desktop screen.

GitHub's machines have no graphics card, so over there the real map only has to open and draw without an error, and the whole flight is for your own machine. A phone holds nothing up and flies only when asked: `node tools/flight/run.mjs --published --screen phone`.

Screenshots land in `out/flight`. Before you publish something new, look at the two `street-` pictures of Tar Valon and Emond's Field. The flight passes even when a city floats or the camera is inside a house.

## Trying a branch on a real phone

Set `NEXT` in `publish.yml` to a branch. Each publish then also serves that branch's newest build at `/next/`, with the map's own world and the same public check. The build has to come from a `check` run started by hand on the branch, and the branch needs `main`'s `check.yml`, which keeps the build.

The rule that the page loads only its own files is checked for the map but not for the preview, so run the branch's flight with `--published` yourself. The preview can't hold the map up: if it fails, `/next/` is missing and the step shows why. Empty `NEXT` once the branch is merged.

## Rolling back

Revert the bad commit on `main`, so that the next night doesn't bring it back. Then start `publish` by hand with `ref` set to the last good tag, such as `release-12`.

A run with `ref` never skips and adds no tag. It sends out the files that passed back then. If they are no longer kept it builds the release again, which takes about half an hour. It refuses a commit that neither passed nor was released.

## The public check

`findPrivate` in `tools/release/stage.mjs` refuses kinds of files that aren't part of the map, names, addresses and paths from the project, and quotations of 12 words or more in the world data.

It can't recognise book text without quotation marks, and it doesn't look for quotations in the code. So `look`, `terrain` and `fills` must be in our own words, and it is up to whoever writes them to see to that: `VOICE.md` says how. Anybody can read everything in `world.json`.

The page may load only its own files, from no other host. `check` enforces this, and keeps the first view under 8 MB.

## What a browser keeps

GitHub Pages lets a browser hold on to a file for ten minutes, and gives us no say in that. So the page brings a service worker, `public/sw.js`, which answers for the map's files and follows our own rules:

- A file with a hash in its name never changes, so it is kept for good. That is all the code and all the ground.
- The page itself and `world.json`, which names every other file, are asked for anew on each visit. So a new release reaches everybody at once, and only what changed is downloaded.
- Once the map has opened, `src/core/kept.ts` throws out what the new release no longer names.
- After that, and only while nothing else is loading, it fetches ahead: first the ground round a place whose card is open, then the rest of the code and the ground round the best known places, 16 MB a visit at the most for those. Phones are spared this, and so is anybody whose browser says that the line is slow or that they want to save data. GitHub asks a site to stay near 100 GB a month, which is why it stops there.

A new kind of file with a hash in its name has to match `LASTING` in `sw.js`, and `kept.ts` has to know it belongs to the release, or it is thrown out on the next visit. Where a browser refuses service workers, the map works as it did before there was one.

The bar that fills while the map opens is drawn by `index.html` itself, before any code has come. `tools/opening.mjs` writes into the page which files are on their way and how large they are, and the style's colours. The bar's parts are in `src/opening.ts`, and each one is measured.

## The download

Each publish also makes a [GitHub Release](https://github.com/AlexaDeWit/wheel-of-time-map/releases) with `wheel-of-time-map.zip`, a copy of the map that opens from disk: unzip it and open `index.html`. A browser won't let a page on disk load modules or fetch files, so `tools/release/download.mjs` puts the code inside each page and the data into scripts beside it, then opens the unzipped copy to see that it works. You can run it here after `npm run release`.

If it fails, the map still goes out, but the `download` job is red and no release is made. Releases can't be changed once they are out, so a fix comes with the next one.

## The shared link

`index.html` holds the title, text and picture that social sites show for a link to the map. The picture is `public/social-card.jpg`, a real view that `tools/card/make.mjs` draws from the baked world. Draw it again when the map looks better, and keep its `og:image:alt` true to it. Social sites hold on to an old card for a while.

Without WebGPU the page shows `public/still.jpg`, a view from orbit drawn by the same tool, with a few words on which browsers can fly the map. Those words are in `src/main.ts`, and should stay true to the [WebGPU status page](https://github.com/gpuweb/gpuweb/wiki/Implementation-Status).

## What is kept between runs

GitHub's cache holds the baked world, under a hash of everything it is made from. It also holds the pieces that the last world was put together from, in `out/kept`: tiles, mountains, roads and harbours. When the world changes, `main` makes only the pieces that come out differently. How it can tell is in `WORLD.md`, "What one bake leaves for the next".

Pull requests read what `main` saved, so one that doesn't change the land never bakes it. One that changes the code in `tools/bake` saves its own pieces for its next push, and GitHub never lets `main` or another branch read those. `publish` takes no site except from a run started by a push to `main`.

If the bake starts to use a new file, add it to the key in `check.yml`. A test notices code that is missing there, but not data.

## Who may write

In `publish.yml` the jobs that run our code can only read. `deploy` may write to Pages and `release` may make releases, each in an environment that only `main` can use. Actions are pinned to full commits, and to update one you take the commit that the new version's tag names. The zip carries a signed proof of the run that built it: `gh attestation verify wheel-of-time-map.zip -R AlexaDeWit/wheel-of-time-map`.
