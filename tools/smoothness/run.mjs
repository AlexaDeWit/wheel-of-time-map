// The smoothness check: flies fixed routes over dist/ and reports the worst frames and what caused them.
//   npm run smoothness -- [--world test-world] [--flight city-low] [--screen phone] [--save] [--dir dist]
// See docs/SMOOTHNESS.md.
import { execSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { launch } from '../browser.mjs';
import { compare, overMemory, poseAt, summarise } from './report.mjs';
import { serve } from './serve.mjs';

const here = fileURLToPath(new URL('.', import.meta.url)), HISTORY = join(here, 'history.jsonl');
const { values: args } = parseArgs({ options: {
  world: { type: 'string' }, flight: { type: 'string' }, screen: { type: 'string' }, dir: { type: 'string', default: 'dist' }, save: { type: 'boolean', default: false },
} });
const SCREENS = [
  // A phone's processor is taken as four times slower than this one.
  { name: 'phone', tier: 'low', slow: 4, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true },
  { name: 'desktop', tier: 'high', slow: 1, viewport: { width: 1280, height: 720 } },
];

if (args.save && (args.flight || args.screen)) throw new Error('--save keeps whole runs only, so leave out --flight and --screen');
if (!existsSync(join(args.dir, 'index.html'))) throw new Error(`Nothing in ${args.dir}. Run npm run build first.`);
args.world ??= existsSync(join(args.dir, 'world/world.json')) ? '' : 'test-world';
const flights = JSON.parse(readFileSync(join(here, 'flights.json'), 'utf8')).filter((f) => !args.flight || f.id === args.flight);
if (!flights.length) throw new Error(`No flight called ${args.flight}`);

const server = await serve(args.dir);
const browser = await launch({ args: ['--enable-precise-memory-info'] });

/** How fast this machine is, so that times from different machines can be compared. */
async function machineMs() {
  const page = await browser.newPage();
  const ms = await page.evaluate(() => {
    const run = () => { const t = performance.now(), a = new Float64Array(4096); for (let i = 0; i < 8e6; i++) a[i & 4095] += Math.sqrt(i) * 0.5; return performance.now() - t; };
    return Math.min(...Array.from({ length: 5 }, run));
  });
  await page.close();
  return ms;
}

async function fly(flight, { name, tier, slow, ...screen }) {
  const context = await browser.newContext(screen), page = await context.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith('/world.json')) errors.push(m.text()); }); // a broken layer would look fast
  await page.addInitScript({ path: join(here, 'probe.js') });
  const url = new URL(server.url);
  url.searchParams.set('tier', tier);
  if (args.world) url.searchParams.set('world', args.world);
  await page.goto(url.href);
  await page.waitForFunction(() => window.__map, null, { timeout: 60_000 });
  await page.evaluate(() => window.__map.ready);
  const at = args.world === 'test-world' ? flight.testAt ?? flight.at : flight.at;
  const base = typeof at === 'string' ? await page.evaluate((id) => window.__map.ctx.world.places.find((p) => p.id === id)?.pos, at) : at;
  if (!base) throw new Error(`Flight ${flight.id}: this world has no place called ${at}`);
  if (slow > 1) await (await context.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: slow });
  const total = Math.round(flight.seconds * 60), poses = Array.from({ length: total + 1 }, (_, i) => poseAt(flight.keys, i / total));
  const raw = await page.evaluate(async ([base, poses]) => {
    const probe = window.__probe, put = (i) => { const [e, n, up, h, p] = poses[i]; window.__map.flight.place([base[0] + e, base[1] + n], up, h, p); };
    put(0);
    await new Promise((r) => setTimeout(r, 4000)); // let the start of the route load
    let i = 0;
    await new Promise((done) => {
      probe.frames.length = probe.long.length = 0;
      probe.on = true;
      probe.step = () => { if (i < poses.length) put(i++); else { probe.on = false; probe.step = null; done(); } };
    });
    return { frames: probe.frames, long: probe.long };
  }, [base, poses]);
  // At rest, with everything round the camera loaded and nothing left to clean up.
  await page.waitForTimeout(4000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('HeapProfiler.collectGarbage');
  raw.memory = await page.evaluate(() => ({ gpuMB: window.__probe.gpuMB(), pageMB: performance.memory.usedJSHeapSize / 1048576, unknown: [...window.__probe.unknown] }));
  if (raw.memory.unknown.length) throw new Error(`probe.js doesn't know the size of texture formats ${raw.memory.unknown}`);
  await context.close();
  if (errors.length) throw new Error(`${flight.id} on ${name}: ${errors[0]}`);
  mkdirSync('out/smoothness', { recursive: true });
  writeFileSync(`out/smoothness/${flight.id}-${name}.json`, JSON.stringify(raw));
  return summarise(raw, total);
}

const run = { at: new Date().toISOString(), commit: execSync('git rev-parse --short HEAD').toString().trim(), world: args.world || 'world', machineMs: await machineMs(), flights: {} };
for (const flight of flights) for (const screen of SCREENS.filter((s) => !args.screen || s.name === args.screen)) {
  const key = `${flight.id}/${screen.name}`, r = (run.flights[key] = await fly(flight, screen));
  console.log(`\n${key}: ${r.lateFrames} late of ${r.frames} frames, script ${r.ms.p50} ms median, ${r.ms.p99} ms at the 99th percentile`);
  console.log(`  most in a frame: ${r.most.drawCalls} draw calls, ${r.most.triangles} triangles, ${r.most.uploadKB} KB uploaded; ${r.shaders} shaders made in flight, ${r.stalls} of them not in the background; ${r.heapDrops} memory clean-ups; ${r.missing} frames waited for finer ground`);
  console.log(`  memory at the end: ${r.memory.gpuMB} MB on the graphics card, ${r.memory.pageMB} MB in the page`);
  for (const w of r.worst) console.log(`  ${w.ms} ms at ${w.second} s: ${w.causes.join('; ')}`);
}
await browser.close();
server.close();

const past = existsSync(HISTORY) ? readFileSync(HISTORY, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const last = past.findLast((p) => p.world === run.world);
const worse = last ? compare(last, run) : [], over = overMemory(run);
console.log(last ? `\nAgainst ${last.at.slice(0, 10)} (${last.commit}): ${worse.length ? `${worse.length} worse` : 'nothing worse'}` : '\nNo earlier run of this world to compare with.');
for (const w of worse) console.log(`  WORSE ${w}`);
for (const o of over) console.log(`  OVER THE MEMORY LIMIT ${o}`);
if (args.save) {
  appendFileSync(HISTORY, `${JSON.stringify(run)}\n`);
  console.log(`Saved to ${HISTORY}`);
}
process.exit(worse.length || over.length ? 1 : 0);
