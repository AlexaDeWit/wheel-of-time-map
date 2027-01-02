// The gallery: what the building kits hold, at true size, whether or not it stands on the map yet. It draws through the
// towns' own pool and the map's style, so things look here, and come and go with distance, just as they will there.
//   ?item=<kit>/<building, house, lane or parts>   &tier=low|mid|high   &style=<id>   &plain   shows the simple form of every part from close by
//   An item can also be one part, as common:well, or one thing from a street, as street:cart.
import '../page.css';
import './gallery.css';
import type { Basis } from '../contracts';
import { startQuality } from '../core/quality';
import { warmth } from '../core/shader';
import { applyCss, loadStyle } from '../core/styles';
import { allKits } from '../kits/all';
import { common } from '../kits/common';
import type { CultureKit, Forms, Placed, Say } from '../kits/format';
import { Raise } from '../kits/format';
import { ruin, type Decay } from '../kits/ruin';
import { lane, plotFor, quartersOf, raiseHouse, shownBuilding } from '../kits/plots';
import { animals } from './beasts';
import { el, openStage } from './stage';
import { WOODS } from './woods';
import { facesOf } from '../kits/hollow';
import { THINGS, type ThingName } from '../kits/streets/things';
import { WAYS } from '../kits/streets/people';
import { drawable } from '../kits/geometry';
import { formOf, shaped } from '../kits/shapes';
import { bring } from '../layers/settlements/shapes';
import { Pool, stockedNow, type Stock } from '../layers/settlements/pool';
import { Names, numberSteps, ROW } from '../layers/settlements/stock';

const params = new URLSearchParams(location.search), root = document.getElementById('app')!;
interface Item { kit: CultureKit; id: string; name: string; group: string; parts(): Placed[]; says: readonly Say[]; sign?: Say | null; tags?: { text: string; x: number; z: number }[]; /** Feet to stand back, and how high to look. */ back?: number; /** Feet round the outermost feet that the picture needs. */ edge?: number; up?: number }

const rows = (kit: CultureKit, forms: Forms, id: string): Pick<Item, 'parts' | 'tags'> => {
  const tags: NonNullable<Item['tags']> = [], b = Raise.from(kit.id, kit.parts, common, 3);
  let x = 0, z = 0, deep = 0;
  for (const [name, { size }] of Object.entries(forms)) {
    const [w, , d] = size;
    if (w < 1.01 && d < 1.01 && size[1] < 1.01) continue; // plain beams and boxes
    if (x + w > 84) { x = 0; z += deep + 16; deep = 0; }
    b.put(name, WOODS(id, name), x + w / 2 - 42, 0.02, z, { seen: 0 });
    tags.push({ text: name, x: x + w / 2 - 42, z: z + d / 2 + 2 });
    x += w + 7; deep = Math.max(deep, d);
  }
  return { parts: () => b.parts, tags };
};
const LANES = { village: 'A village lane', outer: 'A street outside the walls', city: 'A street in the city', inner: 'A street in its finest part' };
const items: Item[] = allKits.filter((k) => k.id !== 'beasts').flatMap((k) => ([
  ...k.buildings.map((b) => ({ id: `${k.id}/${b.id}`, name: b.name, group: k.name, says: [...b.says, ...b.inside?.says ?? []], sign: b.sign, parts: () => shownBuilding(k, b) })),
  ...quartersOf(k).map((q) => ({ id: `${k.id}/lane${q ? `-${q}` : ''}`, name: q ? LANES[q] : 'A lane of ordinary houses', group: k.name, says: [], parts: () => lane(k, 420, 7, q), back: 150, up: 10 })),
  ...k.houses.map((h) => ({ id: `${k.id}/${h.id}`, name: h.name, group: k.name, says: h.says, parts: () => raiseHouse(k, h, plotFor(h, 5), 5) })),
  { id: `${k.id}/parts`, name: 'All its parts', group: k.name, says: [], back: 130, up: 4, ...rows(k, k.parts, k.id) },
] as Omit<Item, 'kit'>[]).map((i): Item => ({ ...i, kit: k })));
items.push({ kit: allKits[0], id: 'common/parts', name: 'Parts that all share', group: 'Shared', says: [], back: 90, up: 4, ...rows(allKits[0], common, 'common') }, ...animals);

/** One part, or one thing from a street, by itself. */
function single(id: string): Item | undefined {
  const [of, name] = id.split(':'), kit = allKits.find((k) => k.id === (of === 'street' ? 'streets' : of)) ?? allKits[0], b = Raise.from(kit.id, kit.parts, common, 3);
  if (!name) return undefined;
  if (of === 'street') { if (!(name in THINGS)) return undefined; THINGS[name as ThingName].put(b, WAYS.andoran); } else b.put(name, WOODS(of, name), 0, 0, 0, { seen: 0 });
  return { kit, id, name, group: kit.name, says: [], parts: () => b.parts, edge: 4, up: 3 };
}
const find = (id: string | null) => items.find((i) => i.id === id) ?? (id ? single(id) : undefined);
const PLAIN = params.has('plain');
if (PLAIN) bring((name) => { const form = formOf(name), { plain } = form; return drawable(shaped(plain === 'bare' ? { ...form, fine: () => {} } : { ...form, fine: plain })); });

const HEAD: Record<Basis, string> = { book: 'From the books', inferred: 'Worked out from the books', history: 'Imagined from history', guess: 'Our own guess' };

async function start() {
  const style = await loadStyle(params.get('style')), { quality } = startQuality(params.get('tier'));
  applyCss(style, document.documentElement);
  const stage = await openStage(root, style, quality);
  if (!stage) return;
  const { renderer, scene, camera, view, middle } = stage;

  // ---------- What is shown ----------
  // A pool holds only so many kinds of part, and never forgets one. So each culture gets its own.
  const fill = () => new Pool({ renderer, camera, scene, quality }, style, 256);
  let pool = fill(), filled = '';
  let stock: Stock | null = null, count = 0, now = items[0], radius = 50;
  const tags = el('div', '', root), panel = el('div', '', root), bar = el('div', '', root), list = el('nav'), about = el('div');
  panel.id = 'panel'; bar.id = 'bar';
  el('h1', 'Buildings and beasts', panel); Object.assign(el('a', 'People', el('p', 'See also: ', panel)), { href: 'people.html' }); el('p', 'Made at true size for the map. The houses of most peoples stand in their towns now. The great buildings and the animals follow.', panel);
  panel.append(list, about);
  const buttons = new Map<string, HTMLButtonElement>();
  let group = '';
  for (const item of items) {
    if (item.group !== group) el('h2', (group = item.group), list);
    const b = el('button', item.name, list);
    b.onclick = () => { history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(params), item: item.id })}`); show(item); };
    buttons.set(item.id, b);
  }
  let state: Decay | null = (params.get('ruin') as Decay | null) ?? null;
  const standing = (item: Item) => (state && !item.tags && !item.kit.borrows ? ruin(item.kit, item.parts(), state) : item.parts());
  function show(item: Item, keep = false) {
    now = item;
    if (stock) pool.drop(stock);
    const of = item.kit.id === 'beasts' ? item.group : item.kit.id; // the animals alone have more kinds of part than fit
    if (filled && filled !== of) { pool.dispose(); pool = fill(); }
    filled = of;
    const parts = standing(item), keys = new Names(), mats = new Names(), work = numberSteps(parts, keys, mats);
    let s = work.next();
    while (!s.done) s = work.next();
    stock = stockedNow(s.value, keys.list.map(pool.kind), mats.list, style);
    pool.want(stock, { houses: 1, walls: 1, fields: 1, ground: 1 });
    count = parts.length;
    const xs = parts.map((q) => q.x), zs = parts.map((q) => q.z), span = (v: number[]) => [Math.min(...v), Math.max(...v)];
    const [x0, x1] = span(xs), [z0, z1] = span(zs);
    radius = Math.max(x1 - x0, z1 - z0) / 2 + (item.edge ?? 12);
    if (!keep) middle.set((x0 + x1) / 2, item.up ?? 12, (z0 + z1) / 2);
    if (!keep) Object.assign(view, { yaw: item.tags ? 0 : 0.5, pitch: item.tags ? 0.5 : 0.22, back: item.back ?? radius * 2.1 });
    for (const [id, b] of buttons) b.setAttribute('aria-current', String(id === item.id));
    about.replaceChildren();
    const says = item.sign ? [...item.says, { ...item.sign, what: `The sign: ${item.sign.what.charAt(0).toLowerCase()}${item.sign.what.slice(1)}` }] : item.says;
    if (says.length) el('h2', item.name, about);
    for (const basis of Object.keys(HEAD) as Basis[]) {
      const mine = says.filter((q) => q.basis === basis);
      if (mine.length) el('h3', HEAD[basis], about);
      for (const q of mine) { const line = el('p', `${q.what} `, about); const from = q.src?.map((c) => `${c.book}${c.ch ? ` ${c.ch}` : ''}`).join(', '); if (from || q.why) el('small', [from, q.why].filter(Boolean).join('. '), line); }
    }
    tags.replaceChildren(...(item.tags ?? []).map((t) => { const e = el('span', t.text); e.className = 'tag'; return e; }));
  }

  // ---------- Buttons ----------
  for (const [name, go] of Object.entries({
    'At the door': () => { const front = now.parts().filter((q) => q.shape.endsWith(':door')).sort((a, b) => b.z - a.z)[0]; if (front) middle.set(front.x, 7, front.z); Object.assign(view, { yaw: 0.45, pitch: -0.03, back: 24 }); },
    'From the street': () => Object.assign(view, { pitch: 0.03, back: radius * 1.9 }),
    'From the air': () => Object.assign(view, { pitch: 0.6, back: radius * 3 }),
    'From afar': () => Object.assign(view, { pitch: 0.25, back: 2500 }),
  })) el('button', name, bar).onclick = go;
  const ages = new Map<Decay | null, HTMLButtonElement>();
  for (const [d, name] of [[null, 'Lived in'], ['empty', 'Left empty'], ['fallen', 'Fallen in'], ['buried', 'Lost in the forest']] as const) {
    const b = el('button', name, bar);
    b.onclick = () => { state = d; show(now, true); for (const [k, x] of ages) x.setAttribute('aria-pressed', String(k === d)); };
    ages.set(d, b);
    b.setAttribute('aria-pressed', String(d === state));
  }
  const out = el('output', '', bar);

  // ---------- Each frame ----------
  const row = new Float32Array(ROW), stats = { frames: 0, waiting: 0, triangles: 0, drawCalls: 0, parts: 0 };
  let counting = false;
  renderer.setAnimationLoop((t) => {
    const frustum = stage.look(t);
    row[0] = -camera.position.x; row[1] = -camera.position.z; row.fill(1, 3); row[4] = 0; // not afloat: see ROW in stock.ts
    if (stock) pool.place(stock, row);
    pool.flush(camera, frustum);
    renderer.info.reset();
    renderer.render(scene, camera);
    stage.label(now.tags ?? [], tags);
    stats.frames++; stats.waiting = warmth.waiting; stats.drawCalls = renderer.info.render.drawCalls; stats.triangles = pool.picked.triangles; stats.parts = count;
    if (!counting && stats.frames % 12 === 0) { counting = true; const mine = pool; void mine.fullness(1).catch(() => 0).then(() => { counting = false; out.value = `${Math.round(view.back)} ft away · ${count} parts · ${Math.round(pool.picked.triangles).toLocaleString('en')} triangles`; }); }
  });
  show(find(params.get('item')) ?? now);
  Object.assign(window, { __map: { ctx: { renderer }, stats }, __gallery: { items: items.map((i) => i.id), view, show: (id: string, d: Decay | null = null) => { const it = find(id); if (!it) throw new Error(`The gallery has no ${id}`); state = d; show(it); }, middle: () => middle,
    // For tools/gallery/round.mjs: the corners of all that is shown, in feet, in threes, near or from afar.
    faces: () => facesOf(standing(now).filter((q) => q.when?.[0] !== '!'), PLAIN).pos } });
}
void start();
