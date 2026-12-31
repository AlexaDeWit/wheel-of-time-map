# Publishing the map

One release at a time, from `main`. The live map's address, latest manifest and staged files are in the project's shared folder, `/mnt/project-files/release/`: `live.json` holds `slug`, `url` and `release`, and `N/` holds release N.

1. **Stage.** On a clean `main` with green CI:
   `npm run release -- --release N --live /mnt/project-files/release/<N-1>/manifest.json`
   It builds, joins tiles into packs, flies over the exact files on a phone and a desktop screen under the published page's rules, and writes `out/release/call-1.json` and so on. Look at the screenshots in `out/flight`.
2. **Publish.** Send each `call-*.json` in order as `files` of `publish_files`, with `slug` and the `base_version` that the previous answer gave. Add `remove.json` as `remove` in the last call. Only the first release leaves out `slug`.
3. **Compare.** Save the answer of `list_files` to a file and run `node tools/release/verify.mjs <file>`. It must report no difference.
4. **Record.** Copy `out/release/manifest.json` and `site/` to `/mnt/project-files/release/N/`, update `live.json`, and tag the commit `release-N`.

**Roll back.** Republish the last good release from its folder, as a new publish of its files. `planPublish(<live files>, <good files>)` in `tools/release/stage.mjs` lists what to send and remove. Then revert the commit on `main`.

**The published page** can load only its own files: no other host, no `eval`, and workers only from its own files or blobs. `tools/flight/run.mjs --published` enforces this and the 8 MB first view.
