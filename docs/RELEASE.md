# Publishing the map

One release at a time, from `main`. The project's shared folder has `/mnt/project-files/release/`: `live.json` holds `slug`, `url` and `release`, `live-manifest.json` is the manifest of what is live right now, also after a rollback, and `N/` holds the files and manifest of release N.

1. **Stage.** On a clean `main` with green CI:
   `npm run release -- --release N --live /mnt/project-files/release/live-manifest.json`
   It builds, joins tiles into packs, flies over the exact files on a phone and a desktop screen under the published page's rules, and writes `out/release/call-1.json` and so on. Look at the screenshots in `out/flight`.
2. **Publish.** Send each `call-*.json` in order as `files` of `publish_files`, with `slug` and the `base_version` that the previous answer gave. Add `remove.json` as `remove` in the last call. Only the first release leaves out `slug`.
3. **Compare.** Save the answer of `list_files` to a file and run `node tools/release/verify.mjs <file>`. It must report no difference. If it does, or a publish stopped halfway, send the missing and different files from `site/` again and put any left over in `remove`.
4. **Record.** Copy `out/release/manifest.json` and `site/` to `/mnt/project-files/release/N/`, the manifest to `live-manifest.json`, update `live.json`, and tag the commit `release-N`.

**Roll back.** Republish the last good release from its folder, as a new publish of its files. `planPublish(<live files>, <good files>)` in `tools/release/stage.mjs` lists what to send and remove. Compare, put the good manifest in `live-manifest.json`, then revert the commit on `main`. Release numbers never go back.

**The published page** can load only its own files: no other host, no `eval`, and workers only from its own files or blobs. `tools/flight/run.mjs --published` enforces this and the 8 MB first view.
