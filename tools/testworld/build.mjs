// Writes an invented world to public/test-world, in the exact format of the real one, for building and
// testing layers before any real data exists. Nothing in it comes from the books.
// It covers: every biome, line, place and region type; tiles from z0 to z10 of uneven depth; one rich
// spot in plain country, with invented fills; and an island on the seam where the world meets itself.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const self = fileURLToPath(import.meta.url);
const out = join(dirname(self), '../../public/test-world');
const stamp = createHash('sha256').update(readFileSync(self)).digest('hex');
if (existsSync(join(out, 'stamp')) && readFileSync(join(out, 'stamp'), 'utf8') === stamp) process.exit(0);

const LAP = 21900, X_MIN = -10950, X_MAX = 10950, ROOT = 8192, N = 259;
const [Ocean, Shallows, Lake, Beach, Farmland, Grassland, Forest, Conifer, Jungle, Swamp,
  Hills, Rock, Snow, Desert, Steppe, Blight, BlastedLands, Drowned, City, Ice] = Array(20).keys();

const wrapX = (x) => x - Math.floor((x - X_MIN) / LAP) * LAP;
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const round = (v, d = 3) => Number(v.toFixed(d));

// ---- Noise on a lattice that repeats once round the world, so the seam is invisible. Cells must divide LAP.
function hash(i, j) {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function noise(x, y, cell) {
  const n = Math.round(LAP / cell), u = x / cell, v = y / cell, i = Math.floor(u), j = Math.floor(v);
  const fu = smooth(u - i), fv = smooth(v - j), k = (a) => ((a % n) + n) % n;
  return mix(mix(hash(k(i), j), hash(k(i + 1), j), fu), mix(hash(k(i), j + 1), hash(k(i + 1), j + 1), fu), fv);
}
const fbm = (x, y) => {
  let sum = 0, amp = 0.5;
  for (let cell = 73; cell > 0.2; cell /= 2, amp /= 2) sum += amp * noise(x, y, cell);
  return sum;
};

// ---- Shape
const ISLE = [X_MAX, 500];
const PEAK = [60, 45];
const SPOT = { x: 24, y: -18, radius: 3 };
/** Rough distance to the shore in miles, positive on land. */
function shoreMiles(x, y) {
  const land = 620 + 260 * (noise(x, y, 300) - 0.5) + 60 * (noise(x, y, 75) - 0.5) + 14 * (noise(x, y, 18.75) - 0.5) - Math.hypot(x, y);
  const ix = wrapX(x - ISLE[0]), isle = 60 + 30 * (noise(wrapX(x), y, 37.5) - 0.5) - Math.hypot(ix, y - ISLE[1]);
  return Math.max(land, isle);
}
const discs = [ // biome, x, y, radius
  [Lake, 190, 150, 14], [Jungle, 260, -400, 90], [Swamp, 90, -330, 45], [Blight, 80, 470, 110],
  [BlastedLands, 80, 470, 45], [Drowned, 330, 250, 25], [Desert, 420, 0, 110], [City, 24, -18, 0.8],
  [Farmland, 20, -20, 40], [Forest, -120, -120, 80], [Conifer, -180, 280, 90], [Steppe, 240, 60, 90],
];
const disc = (id) => discs.find((d) => d[0] === id);
const inDisc = (d, x, y) => Math.hypot(x - d[1], y - d[2]) + 6 * Math.min(1, d[3] / 20) * (noise(x, y, 9.375) - 0.5) < d[3];

function heightNoRiver(x0, y) {
  const x = wrapX(x0), s = shoreMiles(x, y);
  if (s <= 0) return Math.max(-14000, -20 + s * 45 - 300 * smooth(-s / 20) * fbm(x, y));
  let h = 8 + 700 * smooth(s / 150) + 900 * smooth(s / 60) * fbm(x, y);
  const ridge = Math.exp(-(((x + 350) / 38) ** 2)) * smooth((380 - Math.abs(y)) / 90);
  h += 15000 * ridge * (0.35 + fbm(x + 500, y) * 0.8);
  const p = Math.hypot(x - PEAK[0], y - PEAK[1]);
  h += 17000 * Math.max(0, 1 - p / 14) ** 1.6;
  // The spot's own geometry: terraces that fade to nothing at its radius.
  const d = Math.hypot(x - SPOT.x, y - SPOT.y);
  if (d < SPOT.radius) h += 60 * smooth(1 - d / SPOT.radius) * (1 + Math.sin(d * 14));
  const lake = disc(Lake), l = Math.hypot(x - lake[1], y - lake[2]);
  return l < lake[3] + 8 ? mix(420, h, smooth((l - lake[3]) / 8)) : h;
}

// ---- One river, source to mouth, never rising
const river = [];
for (let i = 0, h = Infinity; i < 400; i++) {
  const t = i * 5, x = -300 + t * 0.75, y = 90 - t * 0.62 + 18 * Math.sin(t / 45);
  if (shoreMiles(x, y) <= 0) { river.push([x, y, 0, 1.2]); break; }
  h = Math.min(h - 1, heightNoRiver(x, y) - 20);
  river.push([x, y, Math.max(1, h), mix(0.05, 1.2, i / 180)]);
}
function height(x0, y) {
  const x = wrapX(x0), h = heightNoRiver(x, y);
  if (h <= 0 || x < -310 || x > 500 || y > 120 || y < -750) return h;
  let best = 64, bed = 0;
  for (let i = 1; i < river.length; i++) {
    const a = river[i - 1], b = river[i], dx = b[0] - a[0], dy = b[1] - a[1];
    const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
    const d = (x - a[0] - t * dx) ** 2 + (y - a[1] - t * dy) ** 2;
    if (d < best) { best = d; bed = mix(a[2], b[2], t); }
  }
  return best < 64 ? mix(bed, h, smooth(Math.sqrt(best) / 8)) : h;
}

function biome(x0, y, h, s) {
  const x = wrapX(x0);
  if (y < -5600 || y > 3000) return Ice;
  if (s <= 0) return s > -6 ? Shallows : Ocean;
  for (const id of [Lake, City, BlastedLands, Blight, Drowned, Swamp, Jungle, Desert]) if (inDisc(disc(id), x, y)) return id;
  if (h > 11000) return Snow;
  if (h > 5000) return Rock;
  if (s < 0.6) return Beach;
  for (const id of [Farmland, Forest, Conifer, Steppe]) if (inDisc(disc(id), x, y)) return id;
  return h > 1350 ? Hills : Grassland;
}
const TREES = { [Forest]: 230, [Conifer]: 210, [Jungle]: 250, [Swamp]: 90, [Hills]: 60, [Farmland]: 25, [Grassland]: 15 };

// ---- Tiles
function png(w, h, rgba) {
  const raw = Buffer.alloc(h * (w * 4 + 1));
  for (let r = 0; r < h; r++) { // filter 2, "up": good on heights and quick
    raw[r * (w * 4 + 1)] = 2;
    for (let c = 0; c < w * 4; c++) raw[r * (w * 4 + 1) + 1 + c] = rgba[r * w * 4 + c] - (r ? rgba[(r - 1) * w * 4 + c] : 0);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]), b = Buffer.alloc(body.length + 8);
    b.writeUInt32BE(data.length); body.copy(b, 4); b.writeUInt32BE(crc32(body), body.length + 4);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w); head.writeUInt32BE(h, 4); head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
function bake(z, tx, ty) {
  const size = ROOT / 2 ** z, step = size / 256, px = new Uint8Array(N * 2 * N * 4);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const x = tx * size + (c - 1) * step, y = (ty + 1) * size - (r - 1) * step;
    let h = height(x, y);
    const s = shoreMiles(wrapX(x), y);
    if (z <= 4) h = Math.round(h / 8) * 8;
    const v = Math.round(h) + 20000, a = (r * N * 2 + c) * 4, b = a + N * 4, bio = biome(x, y, h, s);
    px.set([v >> 8, v & 255, 0, 255], a);
    px.set([bio, TREES[bio] ?? 0, Math.min(255, Math.max(0, Math.round(128 + (16 * s) / step))), wrapX(x) > 200 ? 90 : 255], b);
  }
  return png(N * 2, N, px);
}
/** Deepest zoom wanted for a tile's box: uneven on purpose. */
function wanted(x0, y0, x1, y1) {
  const hits = (x, y, r) => x0 < x + r && x1 > x - r && y0 < y + r && y1 > y - r;
  if (hits(SPOT.x, SPOT.y, SPOT.radius)) return 10;
  if (hits(0, 0, 120)) return 6;
  if (hits(0, 0, 500)) return 4;
  if (hits(0, 0, 780) || hits(ISLE[0], ISLE[1], 80) || hits(ISLE[0] - LAP, ISLE[1], 80)) return 3;
  return 0;
}
rmSync(out, { recursive: true, force: true });
const tiles = {};
(function visit(z, list) {
  const next = [];
  for (const [tx, ty] of list) {
    const size = ROOT / 2 ** z;
    if (wanted(tx * size, ty * size, (tx + 1) * size, (ty + 1) * size) < z) continue;
    const data = bake(z, tx, ty), sum = createHash('sha256').update(data).digest('hex').slice(0, 10);
    mkdirSync(join(out, `tiles/${z}`), { recursive: true });
    writeFileSync(join(out, `tiles/${z}/${tx}_${ty}.${sum}.png`), data);
    tiles[`${z}/${tx}/${ty}`] = sum;
    for (const dx of [0, 1]) for (const dy of [0, 1]) next.push([tx * 2 + dx, ty * 2 + dy]);
  }
  if (next.length) visit(z + 1, next);
})(0, [-2, -1, 0, 1].flatMap((tx) => [[tx, -1], [tx, 0]]));

// ---- Places, lines, regions
const src = [{ book: 'none', note: 'invented for testing' }];
const areaOf = (x) => (wrapX(x) > 5000 || wrapX(x) < -5000 ? 'test-isle' : x < 0 ? 'test-west' : 'test-east');
const place = (id, name, type, x, y, more = {}) => ({
  id: `test-${id}`, name, aliases: [], type, region: 'test-land', pos: [round(x), round(y)], posErr: 5,
  elevFt: Math.round(Math.max(0, height(x, y))), area: areaOf(x), importance: 3, status: 'inhabited', culture: 'generic',
  look: `An invented ${type} for testing.`, terrain: '', confidence: 'medium', stated: true, src, fills: [], ...more,
});
const cultures = ['andoran', 'borderland', 'cairhienin', 'tairen', 'illianer', 'domani', 'altaran', 'aiel', 'seanchan', 'sharan', 'ogier', 'generic'];
const kinds = ['city', 'town', 'village', 'inn', 'fortress', 'ruin', 'stedding', 'waygate', 'portal-stone', 'pass', 'peak', 'island', 'monument', 'battlefield', 'other', 'farm'];
const places = [
  place('capital', 'Capital of Testing', 'city', SPOT.x, SPOT.y, { importance: 1, posErr: 0, culture: 'andoran', confidence: 'high', landmark: 'test-cairn', fills: [
    { what: 'Terraced fields ring the hill.', why: 'The slope is steep and the soil thin.', basis: 'history', src: [{ work: 'An invented study of terraces', author: 'A. Tester', note: 'Not a real source.' }] },
    { what: 'A weekly market fills the square.', why: 'Two roads meet here.', basis: 'guess', src: [] },
  ] }),
  place('peak', 'Lonely Peak', 'peak', ...PEAK, { importance: 1, status: 'unknown', landmark: 'dragonmount' }),
  place('tower', 'Tall Tower', 'monument', 30, 10, { importance: 1, landmark: 'white-tower' }),
  place('keep', 'Old Keep', 'fortress', 100, -60, { importance: 2, culture: 'tairen', landmark: 'stone-of-tear' }),
  place('bridge', 'River Bridge', 'monument', river[60][0], river[60][1], { importance: 2, landmark: 'white-bridge' }),
  place('dread', 'Dread Hill', 'peak', 80, 470, { importance: 1, status: 'unknown', landmark: 'shayol-ghul' }),
  place('seam', 'Seam Harbour', 'town', ISLE[0] - 4, ISLE[1], { importance: 2, culture: 'seanchan' }),
];
for (let i = 0, k = 0; k < 60; i++) { // a spiral over the continent
  const r = 45 + i * 7, x = r * Math.cos(i * 2.4), y = r * Math.sin(i * 2.4);
  if (shoreMiles(x, y) < 3) { if (r > 900) break; continue; }
  const type = kinds[k % kinds.length], guess = k % 4 === 0;
  places.push(place(`p${k}`, `${type[0].toUpperCase()}${type.slice(1)} ${k}`, type, x, y, {
    importance: 2 + (k % 4), culture: cultures[k % cultures.length], stated: !guess, confidence: guess ? 'low' : 'medium',
    posErr: guess ? 40 : 8, status: type === 'ruin' ? 'ruined' : 'inhabited',
  }));
  k++;
}
const line = (id, type, pts, width, importance = 2) => ({
  id: `test-${id}`, name: `Test ${id}`, type, importance, confidence: 'medium', // no sources, as real data may have none

  points: pts.map(([x, y]) => [round(x), round(y), Math.round(Math.max(0, height(x, y))), width]),
});
const along = (a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => [mix(a[0], b[0], i / n), mix(a[1], b[1], i / n) + 6 * Math.sin((i / n) * 9) * Math.sin((i / n) * Math.PI)]);
const ring = (cx, cy, r, n = 48) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 2 * Math.PI;
  return [round(cx + r * Math.cos(a)), round(cy + r * Math.sin(a))];
});
const coast = Array.from({ length: 721 }, (_, i) => {
  const a = (i / 720) * 2 * Math.PI;
  let r = 900;
  while (shoreMiles(r * Math.cos(a), r * Math.sin(a)) < 0) r -= 0.5;
  return [r * Math.cos(a), r * Math.sin(a)];
});
const capital = places[0].pos;
const lines = [
  { id: 'test-river', name: 'Test River', type: 'river', importance: 1, confidence: 'high', look: 'An invented river for testing.', stated: true, src, points: river.map(([x, y, h, w]) => [round(x), round(y), Math.round(h), round(w)]) },
  line('coast', 'coast', coast, 0, 1),
  line('road-east', 'road', along(capital, [330, 90]), 0.01),
  line('road-west', 'road', along([-300, 40], capital), 0.01, 3),
  line('wall', 'wall', along([-60, 300], [60, 300]), 0.02, 3),
  line('cliff', 'cliff', along([130, -80], [130, -140]), 0.02, 4),
  line('border', 'border', along([0, -450], [0, 420]), 0),
];
const region = (id, name, type, x, y, r, importance = 2) => ({
  id: `test-${id}`, name, type, importance, rings: [ring(x, y, r)], labelAt: [x, y], labelAngleDeg: 0,
  look: `An invented ${type} for testing.`, confidence: 'medium', stated: type !== 'swamp', src,
});
const regions = [
  region('land', 'The Land of Testing', 'nation', 0, 0, 430, 1), region('continent', 'Testing', 'continent', 0, 0, 640, 1),
  region('ocean', 'Sea of Tries', 'ocean', -2500, -500, 1200, 1), { ...region('lake', 'Still Lake', 'lake', 190, 150, 14), levelsFt: [420] },
  region('forest', 'Dark Wood', 'forest', -120, -120, 80), region('swamp', 'The Mire', 'swamp', 90, -330, 45),
  region('desert', 'Dry Waste', 'desert', 420, 0, 110), region('blight', 'The Rot', 'blight', 80, 470, 110),
  region('isle', 'Seam Isle', 'island-group', X_MAX, 500, 60),
];

const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const improved = [{ release: 1, note: 'First shape.' }];
const world = {
  meta: {
    format: 1, xMin: X_MIN, xMax: X_MAX, yMin: -6975, yMax: 3975, equatorY: -1500, minZoom: 0, maxZoom: 10, release: 2, tiles,
    areas: [
      { id: 'test-west', name: 'Test West', ring: box(-5000, -6975, 0, 3975), level: 0, maxZoom: 4, improved },
      { id: 'test-east', name: 'Test East', ring: box(0, -6975, 5000, 3975), level: 1, maxZoom: 6, improved },
      { id: 'test-isle', name: 'Test Isle', ring: box(5000, -6975, 16900, 3975), level: 0, maxZoom: 3, improved },
    ],
    spots: [{ placeId: 'test-capital', area: 'test-east', radiusMiles: SPOT.radius, level: 4, maxZoom: 10, improved: [{ release: 2, note: 'Terraces round the capital.' }] }],
    news: [{ release: 2, note: 'The seas are calmer.', at: [] }],
    start: { pos: [24, -110], altitudeMiles: 28, headingDeg: 10, pitchDeg: -18 },
  },
  places, lines, regions,
};
writeFileSync(join(out, 'world.json'), JSON.stringify(world));
writeFileSync(join(out, 'stamp'), stamp);
console.log(`Test world: ${Object.keys(tiles).length} tiles, ${places.length} places.`);
