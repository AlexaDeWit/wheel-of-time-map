// The gallery: what the building kits hold, at true size, whether or not it stands on the map yet. It draws through the
// towns' own pool and the map's style, so things look here, and come and go with distance, just as they will there.
//   ?item=<kit>/<building, house, lane or parts>   &tier=low|mid|high   &style=<id>
import '../page.css';
import './gallery.css';
import { ColorManagement, Frustum, Matrix4, Mesh, PerspectiveCamera, PlaneGeometry, Scene, Vector3, WebGPURenderer, Color } from 'three/webgpu';
import { cameraProjectionMatrix, int, normalize, positionGeometry, varying, vec3, vec4 } from 'three/tsl';
import { Biome, type Basis } from '../contracts';
import { startQuality } from '../core/quality';
import { columnOf, modelAt, sceneUniforms, sight, styledMaterial, surface, toClip, unview, warmth } from '../core/shader';
import { applyCss, loadStyle } from '../core/styles';
import { allKits } from '../kits/all';
import { common } from '../kits/common';
import type { CultureKit, Forms, Placed, Say } from '../kits/format';
import { Raise } from '../kits/format';
import { ruin, type Decay } from '../kits/ruin';
import { lane, plotFor, quartersOf, raiseBuilding, raiseHouse } from '../kits/plots';
import { animals } from './beasts';
import { WOODS } from './woods';
import { Pool, stockedNow, type Stock } from '../layers/settlements/pool';
import { Names, numberSteps, ROW } from '../layers/settlements/stock';

const FT = 1 / 6000, params = new URLSearchParams(location.search), root = document.getElementById('app')!;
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
  ...k.buildings.map((b) => ({ id: `${k.id}/${b.id}`, name: b.name, group: k.name, says: b.says, sign: b.sign, parts: () => raiseBuilding(k, b) })),
  ...quartersOf(k).map((q) => ({ id: `${k.id}/lane${q ? `-${q}` : ''}`, name: q ? LANES[q] : 'A lane of ordinary houses', group: k.name, says: [], parts: () => lane(k, 420, 7, q), back: 150, up: 10 })),
  ...k.houses.map((h) => ({ id: `${k.id}/${h.id}`, name: h.name, group: k.name, says: h.says, parts: () => raiseHouse(k, h, plotFor(h, 5), 5) })),
  { id: `${k.id}/parts`, name: 'All its parts', group: k.name, says: [], back: 130, up: 4, ...rows(k, k.parts, k.id) },
] as Omit<Item, 'kit'>[]).map((i): Item => ({ ...i, kit: k })));
items.push({ kit: allKits[0], id: 'common/parts', name: 'Parts that all share', group: 'Shared', says: [], back: 90, up: 4, ...rows(allKits[0], common, 'common') }, ...animals);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', into?: HTMLElement): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.textContent = text; into?.append(e); return e; };
const HEAD: Record<Basis, string> = { book: 'From the books', inferred: 'Follows from the books', history: 'Imagined from history', guess: 'Imagined for this map' };

async function start() {
  const style = await loadStyle(params.get('style')), { quality } = startQuality(params.get('tier'));
  applyCss(style, document.documentElement);
  const card = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
  if (!card) { const p = el('p', 'This browser can’t draw the gallery. It needs WebGPU, as in a recent Chrome, Edge or Safari.', root); p.className = 'fatal'; return; }
  const renderer = new WebGPURenderer({ antialias: card.info?.architecture !== 'swiftshader', powerPreference: 'high-performance' });
  renderer.outputColorSpace = ColorManagement.workingColorSpace;
  await renderer.init();
  renderer.info.autoReset = false;
  root.append(renderer.domElement);

  const scene = new Scene(), camera = new PerspectiveCamera(55, 1, 0.5 * FT, 60);
  sceneUniforms.uExaggeration.value = 1;
  const meadow = new Mesh(new PlaneGeometry(30, 30, 80, 80).rotateX(-Math.PI / 2).translate(0, -0.1 * FT, 0)), green = new Color(style.biomeColor[Biome.Grassland]), at = modelAt(positionGeometry), here = varying(at);
  meadow.material = styledMaterial({ clip: toClip(at), color: () => { const { miles, dir } = sight(here); return vec4(style.shade.haze(style.shade.terrain(surface(here, miles, { biomeA: int(Biome.Grassland), baseColor: vec3(green.r, green.g, green.b), shore: here.x.mul(0).add(40) })).rgb, miles, dir), 1); } });
  meadow.frustumCulled = false;
  const sky = new Mesh(new PlaneGeometry(2, 2)), p = positionGeometry.xy;
  const dir = varying(unview(vec3(p.x.div(columnOf(cameraProjectionMatrix, 0).x), p.y.div(columnOf(cameraProjectionMatrix, 1).y), -1)));
  sky.material = styledMaterial({ depthWrite: false, clip: vec4(p, 1, 1), color: () => vec4(style.shade.sky(normalize(dir)), 1) });
  sky.frustumCulled = false; sky.renderOrder = 1000;
  scene.add(meadow, sky);

  // ---------- What is shown ----------
  // A pool holds only so many kinds of part, and never forgets one. So each culture gets its own.
  const fill = () => new Pool({ renderer, camera, scene, quality }, style, 256);
  let pool = fill(), filled = '';
  let stock: Stock | null = null, count = 0, now = items[0], radius = 50, middle = new Vector3();
  const tags = el('div', '', root), panel = el('div', '', root), bar = el('div', '', root), list = el('nav'), about = el('div');
  panel.id = 'panel'; bar.id = 'bar';
  el('h1', 'Buildings and beasts', panel); el('p', 'Made at true size for the map. The houses of most peoples stand in their towns now. The great buildings and the animals follow.', panel);
  panel.append(list, about);
  const buttons = new Map<string, HTMLButtonElement>();
  let group = '';
  for (const item of items) {
    if (item.group !== group) el('h2', (group = item.group), list);
    const b = el('button', item.name, list);
    b.onclick = () => { history.replaceState(null, '', `?${new URLSearchParams({ ...Object.fromEntries(params), item: item.id })}`); show(item); };
    buttons.set(item.id, b);
  }
  const view = { yaw: 0.5, pitch: 0.2, back: 120 };
  let state: Decay | null = (params.get('ruin') as Decay | null) ?? null;
  const standing = (item: Item) => (state && !item.tags ? ruin(item.kit, item.parts(), state) : item.parts());
  function show(item: Item, keep = false) {
    now = item;
    if (stock) pool.drop(stock);
    const of = item.kit.id === 'beasts' ? item.group : item.kit.id; // the animals alone have more kinds of part than fit
    if (filled && filled !== of) { pool.dispose(); pool = fill(); }
    filled = of;
    const parts = standing(item), keys = new Names(), mats = new Names(), work = numberSteps(parts, keys, mats, new Map());
    let s = work.next();
    while (!s.done) s = work.next();
    stock = stockedNow(s.value, keys.list.map(pool.kind), mats.list, style);
    pool.want(stock, { houses: 1, walls: 1, fields: 1, ground: 1 });
    count = parts.length;
    const xs = parts.map((q) => q.x), zs = parts.map((q) => q.z), span = (v: number[]) => [Math.min(...v), Math.max(...v)];
    const [x0, x1] = span(xs), [z0, z1] = span(zs);
    radius = Math.max(x1 - x0, z1 - z0) / 2 + (item.edge ?? 12);
    if (!keep) middle = new Vector3((x0 + x1) / 2, item.up ?? 12, (z0 + z1) / 2);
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

  // ---------- Looking round ----------
  const canvas = renderer.domElement, fingers = new Map<number, [number, number]>();
  let pinch = 0;
  canvas.onpointerdown = (e) => { canvas.setPointerCapture(e.pointerId); fingers.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
  canvas.onpointerup = canvas.onpointercancel = (e) => { fingers.delete(e.pointerId); pinch = 0; };
  const slide = (dx: number, dy: number) => { const k = (view.back * 1.04) / canvas.clientHeight, c = Math.cos(view.yaw), s = Math.sin(view.yaw); middle.x += (-dx * c - dy * s) * k; middle.z += (dx * s - dy * c) * k; };
  canvas.onpointermove = (e) => {
    const was = fingers.get(e.pointerId);
    if (!was) return;
    const dx = e.clientX - was[0], dy = e.clientY - was[1];
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    if (fingers.size === 2) {
      const [a, b] = [...fingers.values()], wide = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinch) zoom(pinch / wide);
      pinch = wide; slide(dx / 2, dy / 2);
    } else if (e.buttons & 2 || e.shiftKey) slide(dx, dy);
    else { view.yaw -= dx * 0.006; view.pitch = Math.min(1.5, Math.max(-0.1, view.pitch + dy * 0.005)); }
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  const zoom = (by: number) => { view.back = Math.min(20_000, Math.max(4, view.back * by)); };
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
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
  addEventListener('keydown', (e) => { const k = e.key; if (k === 'ArrowLeft') view.yaw -= 0.1; else if (k === 'ArrowRight') view.yaw += 0.1; else if (k === '+') zoom(0.9); else if (k === '-') zoom(1.1); });

  const resize = () => { renderer.setPixelRatio(quality.pixelRatio); renderer.setSize(root.clientWidth, root.clientHeight); camera.aspect = root.clientWidth / Math.max(1, root.clientHeight); };
  addEventListener('resize', resize);
  resize();

  // ---------- Each frame ----------
  const frustum = new Frustum(), m = new Matrix4(), row = new Float32Array(ROW), v = new Vector3(), stats = { frames: 0, waiting: 0, triangles: 0, drawCalls: 0, parts: 0 };
  let counting = false;
  const begun = performance.now();
  renderer.setAnimationLoop((t) => {
    const flat = Math.cos(view.pitch) * view.back, side = root.clientWidth > 640 ? 0.16 : 0;
    camera.position.set(middle.x + Math.sin(view.yaw) * flat, Math.max(1.5, middle.y + Math.sin(view.pitch) * view.back), middle.z + Math.cos(view.yaw) * flat).multiplyScalar(FT);
    camera.lookAt(v.copy(middle).multiplyScalar(FT));
    camera.near = Math.max(0.4, view.back * 0.02) * FT;
    camera.setViewOffset(root.clientWidth, root.clientHeight, -root.clientWidth * side, side ? 0 : root.clientHeight * 0.2, root.clientWidth, root.clientHeight); // the panel covers part of the page
    camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem);
    sceneUniforms.uTime.value = (t - begun) / 1000;
    style.update?.({ dt: 0.016, time: (t - begun) / 1000, altitudeMiles: camera.position.y });
    row[0] = -camera.position.x; row[1] = -camera.position.z; row.fill(1, 3);
    if (stock) pool.place(stock, row);
    pool.flush(camera, frustum);
    renderer.info.reset();
    renderer.render(scene, camera);
    (now.tags ?? []).forEach((tag, i) => { const e = tags.children[i] as HTMLElement; v.set(tag.x, 0, tag.z).multiplyScalar(FT).project(camera); e.style.left = `${(v.x + 1) * 50}%`; e.style.top = `${(1 - v.y) * 50}%`; e.hidden = v.z > 1; });
    stats.frames++; stats.waiting = warmth.waiting; stats.drawCalls = renderer.info.render.drawCalls; stats.triangles = pool.picked.triangles; stats.parts = count;
    if (!counting && stats.frames % 12 === 0) { counting = true; const mine = pool; void mine.fullness(1).catch(() => 0).then(() => { counting = false; out.value = `${Math.round(view.back)} ft away · ${count} parts · ${Math.round(pool.picked.triangles).toLocaleString('en')} triangles`; }); }
  });
  show(items.find((i) => i.id === params.get('item')) ?? now);
  Object.assign(window, { __map: { ctx: { renderer }, stats }, __gallery: { items: items.map((i) => i.id), view, show: (id: string, d: Decay | null = null) => { state = d; show(items.find((i) => i.id === id)!); }, middle: () => middle } });
}
void start();
