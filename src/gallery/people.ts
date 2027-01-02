// The gallery of people: how each land dresses, at true size, standing, at work and in the street. docs/FIGURES.md
//   ?item=<people>/<look, all, street>, moves/<frame> or crowd/<how many>   &tier=low|mid|high   &style=<id>
import '../page.css';
import './gallery.css';
import type { Basis } from '../contracts';
import { startQuality } from '../core/quality';
import { warmth } from '../core/shader';
import { applyCss, loadStyle } from '../core/styles';
import type { Say } from '../kits/format';
import { humanBones, keyOf, modelOf, somebody, speedOf } from '../people/cast';
import { Crowd, clothOf, type Model, type Person } from '../people/crowd';
import { allFolk } from '../people/folk';
import type { Folk, Look } from '../people/format';
import { B, FRAMES, measures, type Frame } from '../people/human';
import { MOVES, placeOf, seatOf, walks, type MoveName } from '../people/moves';
import { Shape } from '../people/shape';
import { seeded } from '../layers/settlements/random';
import { el, openStage } from './stage';

const params = new URLSearchParams(location.search), root = document.getElementById('app')!;
interface Stood { folk: Folk; look: Look; x: number; z: number; yaw?: number; move?: MoveName; seed: number; /** Turns round at this far from the middle, along z. */ until?: number }
interface Item { id: string; name: string; group: string; who(): Stood[]; says: readonly Say[]; about?: string; tags?: readonly string[]; back: number; yaw?: number; pitch?: number }

/** A street of them, some walking and some standing in twos and threes at its sides. */
function street(folks: readonly Folk[], n: number, long: number, wide: number, seed = 5): Stood[] {
  const rng = seeded(seed), all = folks.flatMap((folk) => folk.looks.flatMap((look) => Array.from({ length: Math.round((look.weight ?? 1) * 4) }, () => ({ folk, look }))));
  return Array.from({ length: n }, (_, i) => {
    const one = all[Math.floor(rng() * all.length)], go = one.look.moves.filter(walks), still = one.look.moves.filter((m) => !walks(m) && m !== 'ride'), moving = (rng() < 0.62 && go.length) || !still.length, side = rng() < 0.5 ? 1 : -1;
    const list = moving && go.length ? go : still, move = list[Math.floor(rng() * list.length)];
    return { ...one, seed: i + 1, move, x: walks(move) ? (rng() - 0.5) * wide * 0.8 : side * wide * (0.36 + 0.14 * rng()), z: (rng() - 0.5) * long, yaw: walks(move) ? (side > 0 ? 0 : Math.PI) : rng() * 6.28, ...(walks(move) && { until: long / 2 }) };
  });
}
const line = (folk: Folk): Stood[] => folk.looks.map((look, i) => ({ folk, look, x: -(i - (folk.looks.length - 1) / 2) * 3.6, z: 0, seed: i + 3, move: look.moves[0] }));
const items: Item[] = allFolk.flatMap((folk): Item[] => [
  { id: `${folk.id}/all`, name: 'Side by side', group: folk.name, who: () => line(folk), tags: folk.looks.map((l) => l.name), says: folk.says, back: 4 + folk.looks.length * 3.1, yaw: 0.25, pitch: 0.08 },
  { id: `${folk.id}/street`, name: 'In the street', group: folk.name, who: () => street([folk], 70, 130, 26), says: folk.says, back: 44, yaw: 0.16, pitch: 0.16 },
  ...folk.looks.map((look): Item => ({ id: keyOf(folk, look), name: look.name, group: folk.name, who: () => [0, 1, 2].map((i) => ({ folk, look, x: (1 - i) * 4, z: i === 1 ? 0 : 1.5, seed: i + 3, move: look.moves[i % look.moves.length] })), says: look.says, back: 13, yaw: 0.3, pitch: 0.06 })),
]);
for (const frame of FRAMES) {
  const wears = allFolk.flatMap((folk) => folk.looks.filter((l) => l.build.frame === frame).map((look) => ({ folk, look })))[0];
  if (wears) items.push({ id: `moves/${frame}`, name: { man: 'A man', woman: 'A woman', elder: 'Somebody old', child: 'A child' }[frame as Frame], group: 'What they do', says: [], tags: MOVES, who: () => MOVES.map((move, i) => ({ ...wears, move, seed: 4, x: -((i % 7) - 3) * 4.4, z: Math.floor(i / 7) * 9 })), back: 27, yaw: 0, pitch: 0.34 });
}
/** Two of every land, a boy and a girl or an old man and an old woman, in rows. The first of each pair carries the land's name. */
const pairs = (frame: Frame): { names: string[]; who: Stood[] } => {
  const twos = allFolk.filter((f) => f.id !== 'perrins-camp' && f.looks.some((l) => l.weight !== 0)).map((folk) => { const all = folk.looks.filter((l) => l.build.frame === frame && l.weight !== 0); return { folk, two: [all.find((l) => !l.build.woman)!, all.find((l) => l.build.woman)!] }; });
  return { names: twos.map(({ folk }) => folk.name), who: [0, 1].flatMap((n) => twos.map(({ folk, two }, i) => ({ folk, look: two[n], x: (3 - (i % 7)) * 7.4 + (n ? -1.3 : 1.3), z: Math.floor(i / 7) * 8 - 12, seed: i * 2 + n + 3, move: 'stand' }))) };
};
for (const [frame, name, about] of [['child', 'Children', 'A boy and a girl of every land.'], ['elder', 'Old people', 'An old man and an old woman of every land.']] as const) {
  const { names, who } = pairs(frame);
  items.push({ id: `every/${frame}`, name, group: 'From every land', about, says: [], tags: names, who: () => who, back: 44, yaw: 0, pitch: 0.36 });
}
for (const n of [500, 2000, 5000]) items.push({ id: `crowd/${n}`, name: `${n.toLocaleString('en')} people`, group: 'Crowds', about: 'From every land at once, to see what a crowd costs.', says: [], who: () => street(allFolk, n, 20 + n * 0.28, 60), back: 90, yaw: 0.1, pitch: 0.2 });

/** What they sit on here: a stool, and a trestle where a horse will be. It stands still with the hips of whoever sits on it. */
const SEATED: readonly MoveName[] = ['sit', 'lean', 'ride'];
function seat(frame: Frame, move: MoveName): Model {
  const { tall: T, hip } = measures[frame], top = (hip - 0.05) * T, down = top - (seatOf(frame, move) + 0.008) * T, s = new Shape(), weigh = () => [[B.hips, 1]] as const;
  const leg = (x: number, z: number, out: number) => s.tube([[x + out, down, z * 1.15], [x, top - 0.1, z]], () => 0.06, 6, { weigh, paint: 'wood' });
  if (move !== 'ride') { s.box([-0.6, top - 0.12, -0.5], [0.6, top, 0.45], weigh, ['wood', 1.1]); for (const x of [-0.45, 0.45]) for (const z of [-0.36, 0.32]) leg(x, z, 0); }
  else { s.tube([[0, top - 0.5, -1.7], [0, top - 0.5, 1.5]], () => [0.5, 0.5], 12, { weigh, paint: (_, v) => ['wood', v > 0.3 && v < 0.6 ? 0.8 : 1.1] }); for (const x of [-0.3, 0.3]) for (const z of [-1.3, 1.1]) leg(x, z, x); }
  const skin = s.done();
  return { id: `seat/${frame}/${move}`, tall: T, levels: [skin, skin, skin] };
}

const HEAD: Record<Basis, string> = { book: 'From the books', inferred: 'Worked out from the books', history: 'Imagined from history', guess: 'Our own guess' };
async function start() {
  const style = await loadStyle(params.get('style')), { quality } = startQuality(params.get('tier')), cloth = await clothOf(style.id);
  applyCss(style, document.documentElement);
  const stage = await openStage(root, style, quality, 2.5);
  if (!stage) return;
  const { renderer, scene, camera, view, middle } = stage, crowd = new Crowd({ renderer, scene, camera, quality }, style, cloth, humanBones());

  const tags = el('div', '', root), panel = el('div', '', root), bar = el('div', '', root), list = el('nav'), about = el('div'), buttons = new Map<string, HTMLButtonElement>();
  panel.id = 'panel'; bar.id = 'bar';
  el('h1', 'People', panel); el('p', 'How each land dresses, as the novels tell it, made at true size for the map. They are nobody in particular, and you can meet them in its streets.', panel);
  Object.assign(el('a', 'Buildings', el('p', 'See also: ', panel)), { href: 'gallery.html' });
  panel.append(list, about);
  let group = '', now = items[0], walkers: { p: Person; speed: number; until: number }[] = [], spots: { x: number; z: number }[] = [];
  for (const item of items) {
    if (item.group !== group) el('h2', (group = item.group), list);
    const b = el('button', item.name, list);
    b.onclick = () => { history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(params), item: item.id })}`); show(item); };
    buttons.set(item.id, b);
  }
  function show(item: Item) {
    now = item;
    crowd.clear();
    const who = item.who();
    walkers = [];
    for (const s of who) {
      crowd.model(modelled(s.folk, s.look));
      const p = somebody(s.folk, s.look, s.seed, s.move);
      const own = crowd.add({ ...p, x: s.x, z: s.z, yaw: s.yaw ?? Math.PI });
      const on = MOVES.find((m) => SEATED.includes(m) && placeOf(s.look.build.frame, m) === p.move);
      if (on) { const model = seat(s.look.build.frame, on); crowd.model(model); crowd.add({ ...own, model: model.id, girth: 1, dyes: {} }); }
      if (s.until && s.move) walkers.push({ p: own, speed: speedOf(s.look, p, s.move), until: s.until });
    }
    spots = (item.tags ?? []).map((_, i) => ({ x: who[i].x, z: who[i].z - 1.1 }));
    tags.replaceChildren(...(item.tags ?? []).map((t) => Object.assign(el('span', t), { className: 'tag' })));
    middle.set(0, 3, who.length === MOVES.length && item.id.startsWith('moves') ? 4 : 0);
    Object.assign(view, { yaw: Math.PI + (item.yaw ?? 0.3), pitch: item.pitch ?? 0.1, back: item.back });
    for (const [id, b] of buttons) b.setAttribute('aria-current', String(id === item.id));
    about.replaceChildren();
    if (item.says.length || item.about) el('h2', item.name, about);
    if (item.about) el('p', item.about, about);
    for (const basis of Object.keys(HEAD) as Basis[]) {
      const mine = item.says.filter((q) => q.basis === basis);
      if (mine.length) el('h3', HEAD[basis], about);
      for (const q of mine) { const l = el('p', `${q.what} `, about), from = q.src?.map((c) => `${c.book}${c.ch ? ` ${c.ch}` : ''}`).join(', '); if (from || q.why) el('small', [from, q.why].filter(Boolean).join('. '), l); }
    }
  }
  const made = new Map<Look, ReturnType<typeof modelOf>>();
  const modelled = (folk: Folk, look: Look) => { let m = made.get(look); if (!m) made.set(look, (m = modelOf(folk, look))); return m; };
  for (const [name, go] of Object.entries({
    'Face to face': () => { Object.assign(view, { yaw: Math.PI + 0.3, pitch: 0.02, back: 4 }); middle.y = 4.9; },
    'From across the street': () => { Object.assign(view, { pitch: 0.06, back: 30 }); middle.y = 3; },
    'From a rooftop': () => { Object.assign(view, { pitch: 0.5, back: 70 }); middle.y = 3; },
  })) el('button', name, bar).onclick = go;
  const out = el('output', '', bar), stats = { frames: 0, waiting: 0, triangles: 0, drawCalls: 0, people: 0, script: 0 };
  let last = 0;
  renderer.setAnimationLoop((t) => {
    const dt = params.has('still') ? 0 : Math.min(0.1, (t - last) / 1000);
    last = t;
    stage.look(t, 0.6);
    const from = performance.now();
    for (const { p, speed, until } of walkers) { p.z += Math.cos(p.yaw) * speed * dt; if (Math.abs(p.z) > until) p.z = -Math.sign(p.z) * until; }
    crowd.update(camera, dt);
    stats.script += (performance.now() - from - stats.script) * 0.1;
    renderer.info.reset();
    renderer.render(scene, camera);
    stage.label(spots, tags);
    stats.frames++; stats.waiting = warmth.waiting; stats.drawCalls = renderer.info.render.drawCalls; stats.triangles = crowd.stats.triangles; stats.people = crowd.stats.people;
    if (stats.frames % 12 === 0) out.value = `${stats.people.toLocaleString('en')} people in view · ${Math.round(stats.triangles).toLocaleString('en')} triangles · ${crowd.stats.calls} draw calls`;
  });
  show(items.find((i) => i.id === params.get('item')) ?? now);
  Object.assign(window, { __map: { ctx: { renderer }, stats }, __gallery: { items: items.map((i) => i.id), view, show: (id: string) => show(items.find((i) => i.id === id)!), middle: () => middle, box: () => { const who = now.who(), xs = who.map((q) => q.x), zs = who.map((q) => q.z); return [Math.min(...xs) - 1.6, 0, Math.min(...zs) - 1.6, Math.max(...xs) + 1.6, 6.4, Math.max(...zs) + 1.6]; } } });
}
void start();
