// Waits until the site serves the staged release. Pages can take a minute to show new files.
//   node tools/release/live.mjs <url>
import { readFileSync } from 'node:fs';

const url = process.argv[2], wanted = ['index.html', 'world/world.json'];
for (let left = 24; ; left--) {
  const same = await Promise.all(wanted.map(async (p) => {
    try {
      const res = await fetch(new URL(p === 'index.html' ? '' : p, url), { cache: 'no-store' });
      return res.ok && Buffer.from(await res.arrayBuffer()).equals(readFileSync(`out/release/site/${p}`));
    } catch { return false; }
  }));
  if (same.every(Boolean)) break;
  if (!left) { console.error(`${url} does not serve this release after 4 minutes: ${wanted.filter((_, i) => !same[i])}`); process.exit(1); }
  await new Promise((r) => setTimeout(r, 10_000));
}
console.log(`${url} serves this release.`);
