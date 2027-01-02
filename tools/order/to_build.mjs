// Recounts research/to-build.json against the kits and the map, and makes it a page to read. See docs/STRUCTURES.md.
//   node tools/order/to_build.mjs               recounts the list, and writes out/to-build.html
//   node tools/order/to_build.mjs --site <dir>  writes <dir>/to-build.html only, as the release build does
// The page is not kept in git: its totals change with every finished job. docs/TO-BUILD.md only links to it.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const LIST = 'research/to-build.json';
const site = process.argv[2] === '--site' ? process.argv[3] : null;
const text = (path) => readFileSync(join(root, path), 'utf8');
const json = (path) => JSON.parse(text(path));
const files = (dir, wanted) => readdirSync(join(root, dir), { recursive: true }).filter((f) => wanted.test(f)).sort().map((f) => `${dir}/${f}`);

/** The same test as in plan.ts: a ruin's layout names its own models, and its catalogue isn't drawn. */
const ruined = (p) => p.type === 'ruin' || ['ruined', 'destroyed'].includes(p.status);

/** Every model of the kits, and which of them the map draws. */
async function models(list) {
  const server = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', optimizeDeps: { noDiscovery: true }, logLevel: 'error' });
  try {
    const [{ allKits }, towns, { LONE }, { isTown }] = await Promise.all(['kits/found', 'layers/settlements/addresses', 'layers/settlements/lone-places', 'layers/settlements/size'].map((m) => server.ssrLoadModule(`/src/${m}.ts`)));
    const places = new Map(json('world/skeleton/places.json').map((p) => [p.id, p]));
    const buildings = allKits.flatMap((k) => k.buildings);
    const stands = new Set(Object.values(LONE).flatMap((l) => l.stands.map(([id]) => id)));
    for (const place of new Set(buildings.map((b) => b.place))) {
      const p = places.get(place);
      if (p && isTown(p) && !ruined(p)) for (const a of towns.addressed(p)) stands.add(a.id);
    }
    for (const sides of Object.values(towns.GATES)) for (const g of Object.values(sides).flat()) stands.add(g.id);
    const left = new Set();
    for (const [why, ids] of Object.entries(towns.LEFT_OUT)) for (const id of ids) /drawn by the town|is part of|laid out with the harbour/.test(why) ? stands.add(id) : left.add(id);
    // Layers that lay out one place by hand name their models themselves.
    const layers = files('src/layers', /(?<!\.test)\.ts$/).filter((f) => !f.endsWith('/addresses.ts')).map(text).join('\n');
    for (const b of buildings) if (!left.has(b.id) && (!places.has(b.place) || isTown(places.get(b.place))) && new RegExp(`['"]${b.id}['"]`).test(layers)) stands.add(b.id);
    // Some kits reach the map another way, unless a job says that a model of theirs doesn't.
    const waiting = new Set([...left, ...list.jobs.flatMap((j) => j.items.flatMap((i) => i.builds ?? []))]);
    for (const k of allKits) if (k.id in list.elsewhere) for (const b of k.buildings) if (!waiting.has(b.id)) stands.add(b.id);
    return { buildings: new Set(buildings.map((b) => b.id)), stands, unseen: new Set(allKits.filter((k) => k.id in list.elsewhere).flatMap((k) => k.buildings.map((b) => b.id))), houses: allKits.filter((k) => k.houses?.length).map((k) => [k.name, k.houses.length]) };
  } finally {
    await server.close();
  }
}

/** How much story happens at each location, and inside each building. */
function story() {
  const told = new Map(), add = (id, n) => told.set(id, (told.get(id) ?? 0) + n);
  for (const f of files('research/scenes', /\.json$/)) for (const s of json(f).scenes) add(s.at, s.weight);
  const own = new Map(told);
  for (const l of json('research/locations.json').locations) if (l.in && l.in !== l.id) add(l.in, own.get(l.id) ?? 0);
  return told;
}

/** An item whose models all stand is on the map. Everything else about a state is written by hand. */
function recount(item, { buildings, stands, unseen }) {
  if (!item.builds) return item;
  const wrong = item.builds.filter((b) => !buildings.has(b));
  if (wrong.length) throw new Error(`${item.id} builds ${wrong.join(', ')}, which no kit has`);
  // We can't see whether the kits under `elsewhere` are drawn, so there a state set by hand counts.
  if (item.state === 'map' && item.builds.every((b) => stands.has(b) || unseen.has(b))) return item;
  const state = item.builds.every((b) => stands.has(b)) ? 'map' : 'gallery';
  return { ...item, state, level: state === 'map' ? Math.max(item.level, 2) : Math.min(item.level, 1) };
}

/** One item to a line, so that two threads that tick off two items don't touch the same one. */
function write({ about, levels, elsewhere, jobs }) {
  const lines = (rows, pad) => rows.map((r) => pad + JSON.stringify(r)).join(',\n');
  const job = ({ items, ...head }) => `  ${JSON.stringify(head).slice(0, -1)},"items":[\n${lines(items, '   ')}\n  ]}`;
  return `{\n "about": ${JSON.stringify(about)},\n "levels": [\n${lines(levels, '  ')}\n ],\n "elsewhere": ${JSON.stringify(elsewhere)},\n "jobs": [\n${jobs.map(job).join(',\n')}\n ]\n}\n`;
}

const SIZES = { S: 'small', M: 'middling', L: 'large' };
const left = (job) => job.items.filter((i) => i.state !== 'map' || i.next);

/** The first jobs, from the top, that share no folder and wait for nothing. */
function together(jobs, most) {
  const taken = new Set(), out = [], open = new Set(jobs.map((j) => j.id));
  for (const j of jobs) {
    if (out.length === most || j.after?.some((a) => open.has(a)) || j.touches.some((t) => [...taken].some((x) => x.startsWith(t) || t.startsWith(x)))) continue;
    out.push(j);
    j.touches.forEach((t) => taken.add(t));
  }
  return out;
}

function page({ levels, jobs }, { buildings, stands, houses }, told) {
  const worth = (i) => [...new Set(i.from ?? [])].reduce((n, f) => n + (told.get(f) ?? 0), 0);
  const items = jobs.flatMap((j) => j.items), open = jobs.filter((j) => left(j).length);
  const many = (state) => items.filter((i) => i.state === state).length, listed = new Set(items.flatMap((i) => i.builds ?? []));
  const rows = open.map((j) => `| ${jobs.indexOf(j) + 1} | **${j.name}** \`${j.id}\` | ${left(j).length} | ${SIZES[j.size]} | ${new Set(left(j).flatMap((i) => i.from ?? [])).size ? left(j).reduce((n, i) => n + worth(i), 0) : 'ours'} | ${j.after?.length ? j.after.map((a) => `\`${a}\``).join(', ') : ''} |`);
  const loose = [...buildings].filter((b) => !stands.has(b) && !listed.has(b)).sort();
  const raise = items.filter((i) => i.state === 'map' && i.next).sort((a, b) => a.level - b.level || worth(b) - worth(a));
  const lines = [
    '# Everything left to build', '',
    `Made by \`node tools/order/to_build.mjs\` from \`research/to-build.json\`, which has the details: what, where, when, and the chapters to read. Don't edit this page.`, '',
    'This list names things from every book, so it spoils the story for anyone still reading.', '',
    `${jobs.length} jobs hold ${items.length} things: ${many('missing')} to make, ${many('gallery')} that stand only in the gallery, and ${many('map')} that stand on the map, ${raise.length} of them with a next step written down. Of ${buildings.size} finished models, ${[...buildings].filter((b) => stands.has(b)).length} are on the map.`, '',
    '## Levels', '', ...levels.map((l, i) => `- **${i}** ${l}`), '',
    'Once everything on the list stands, the work goes in rounds. Each round takes what has the lowest level and raises it by one, the best loved and most seen first.', '',
    '## Jobs, best first', '',
    '“Story” adds up the weight of the scenes that happen there. “Ours” means that the books tell of no such thing, and the place needs it all the same. The order also counts how many visitors will see it, so it is a judgement.', '',
    '| | Job | Things | Size | Story | After |', '| --- | --- | --- | --- | --- | --- |', ...rows, '',
    '## These can run side by side', '', 'They share no folder and wait for nothing. All of them may add a line to `addresses.ts`, `lone-places.ts` or `changes.ts`, so merge main before you finish.', '',
    ...together(open, 12).map((j) => `- ${j.name} \`${j.id}\``), '',
    '## Standing, with a next step', '', ...raise.map((i) => `- ${i.what} (level ${i.level}). ${i.next}`), '',
    '## House shapes per people', '', 'Fewer shapes mean streets that repeat sooner.', '', houses.sort((a, b) => a[1] - b[1]).map(([n, k]) => `${n} ${k}`).join(', ') + '.', '',
    '## Models on no list', '', loose.length ? `They are in the gallery, not on the map, and no job has them: ${loose.map((b) => `\`${b}\``).join(', ')}.` : 'None. Every model is on the map or in a job.', '',
  ];
  return lines.join('\n');
}

/** The few kinds of Markdown that `page` writes, as a page a browser shows. */
function html(md) {
  const inline = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  const cells = (l) => l.split('|').slice(1, -1).map((c) => c.trim());
  const body = md.trim().split(/\n\n+/).map((block) => {
    const lines = block.split('\n'), head = /^(#+) (.*)/.exec(lines[0]);
    if (head) return `<h${head[1].length}>${inline(head[2])}</h${head[1].length}>`;
    if (lines[0].startsWith('- ')) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
    if (!lines[0].startsWith('|')) return `<p>${inline(block)}</p>`;
    const row = (l, tag) => `<tr>${cells(l).map((c) => `<${tag}>${inline(c)}</${tag}>`).join('')}</tr>`;
    return `<table>${row(lines[0], 'th')}${lines.slice(2).map((l) => row(l, 'td')).join('')}</table>`;
  }).join('\n');
  return `<!doctype html>\n<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Everything left to build</title>
<style>body{font:16px/1.5 system-ui,sans-serif;max-width:52rem;margin:2rem auto;padding:0 1rem}table{border-collapse:collapse;display:block;overflow-x:auto}td,th{border:1px solid #8886;padding:.25rem .5rem;text-align:left}:root{color-scheme:light dark}</style>
${body}\n</html>\n`;
}

const list = json(LIST), have = await models(list);
for (const j of list.jobs) j.items = j.items.map((i) => recount(i, have));
if (!site) writeFileSync(join(root, LIST), write(list));
const to = resolve(root, site ?? 'out', 'to-build.html');
mkdirSync(dirname(to), { recursive: true });
writeFileSync(to, html(page(list, have, story())));
console.log(site ? `Wrote ${to}.` : `${LIST} is up to date, and the page is in ${to}.`);
