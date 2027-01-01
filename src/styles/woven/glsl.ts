// The weave. Colours are mixed as they look on screen and turned linear at the end by wvLin().
import { Biome } from '../../contracts';

/** The dyes and the weave, for anything made of cloth. */
export const cloth = /* glsl */ `
precision highp float;
uniform vec3 uWvSun, uWvGold, uWvLinen, uWvHaze, uWvShade, uWvFoam, uWvStar, uWvEmber;
uniform vec3 uWvLight[20], uWvDark[20], uWvSky[6], uWvPlum[2], uWvQuilt[4], uWvSmoke[2];
uniform vec3 uWheelDir;
uniform float uWvHazeMiles, uWvHeight;

float gWvThread = 0.86; // brightness of the thread last drawn, so haze keeps the cloth
float gWvDye = 0.5;     // the same thread's own random number

vec3 wvLin(vec3 c) { return c * (c * (c * 0.305306 + 0.682171) + 0.012523); }
float wvHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
/** Smooth noise that repeats after \`period\` cells. */
float wvNoise(vec2 i, vec2 f, float period) { // cell, place within it
  f = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, period), b = mod(i + 1.0, period);
  return mix(mix(wvHash(a), wvHash(vec2(b.x, a.y)), f.x), mix(wvHash(vec2(a.x, b.y)), wvHash(b), f.x), f.y);
}
/** 2 to a whole power. exp2() may be a hair off on phones, and wvGrid() needs it exact. */
float wvPower(float n) { return uintBitsToFloat(uint(int(n) + 127) << 23); }
/** Cells of a grid on the ground, in miles a power of two. whole + part is the place. Splitting it keeps threads an
 *  inch wide exact 1,000 miles out. Returns the cell, counted round 1,024 miles or 4,096 cells; within is 0..1 in it. */
vec2 wvGrid(vec2 whole, vec2 part, float size, out vec2 within) {
  float round = clamp(1024.0 / size, 1.0, 4096.0);
  vec2 a = mod(whole / size, round), b = fract(a) + part / size;
  within = fract(b);
  return mod(floor(a) + floor(b), round);
}
/** One crossing of warp and weft, and the place within it. Returns brightness. */
float wvCross(vec2 id, vec2 within) {
  vec2 f = within * 2.0 - 1.0;
  float over = mod(id.x + id.y, 2.0);
  vec2 g = over < 0.5 ? f : f.yx;
  float round = (1.0 - g.x * g.x * 0.75) * (1.0 - g.y * g.y * 0.35);
  return (0.55 + 0.55 * round) * (over < 0.5 ? 1.04 : 0.93);
}
/** The same, where c counts threads. id is the crossing. */
float wvCloth(vec2 c, out vec2 id) { id = floor(c); return wvCross(id, c - id); }

/** Smoke and cloud. inside: threads in from the billow's own edge. tier alternates its dyes. warm: light from below. */
vec3 wvBillow(float inside, float tier, float warm) {
  if (inside < 1.2) return mix(uWvGold, uWvEmber, 0.5 * warm);
  return mix(mod(tier, 2.0) < 0.5 ? uWvSmoke[0] : uWvSmoke[1], uWvEmber, 0.6 * warm);
}
/** Light falls in four steps, as if dyed in. */
vec3 wvLit(vec3 c, float sun) {
  float step4 = floor(clamp(sun * 1.05 + 0.28, 0.0, 0.99) * 4.0) / 3.0;
  return c * mix(uWvShade, vec3(1.10, 1.05, 0.96), step4);
}
`;

/** What only the map's own layers can draw: it needs worldAt() from core/shader.ts. */
export const common = /* glsl */ `${cloth}
/** Cloth laid on the ground, its threads anchored to the world. Threads double in size with distance. */
struct WvCell {
  float size;    // miles across a thread
  float ideal;   // the width they would have without steps
  float next;    // 0..1 on the way to threads twice as big
  float light;   // brightness
  float dye;     // random number of this thread
  float row;     // random number of its row, for hatched borders
  vec2 whole, at; // its middle: whole + at, in miles
  vec2 id;
  vec2 px;       // screen step from this pixel to the middle
  vec2 inv0, inv1; // world to screen steps, for gradients
};
WvCell wvGround(vec2 world, float miles) {
  WvCell w;
  w.ideal = max(miles, 1e-3) * 0.0065;
  float ld = log2(w.ideal), l0 = floor(ld);
  w.size = wvPower(l0); w.next = smoothstep(0.3, 1.0, ld - l0);
  bool split = worldPart.x > -1e8; // else the caller made its own place up
  vec2 part = split ? worldPart : world, in1, in2;
  w.whole = split ? uOrigin : vec2(0.0);
  w.id = wvGrid(w.whole, part, w.size, in1);
  vec2 far = wvGrid(w.whole, part, w.size * 2.0, in2);
  float near = wvCross(w.id, in1), wide = wvCross(far, in2);
  vec2 id = mod(w.id, 512.0);
  w.dye = wvHash(id + 3.0); w.row = wvHash(vec2(id.y, 7.0));
  vec2 d = (0.5 - in1) * w.size; // from here to the middle
  w.at = part + d;
  vec2 dx = dFdx(part), dy = dFdy(part);
  float pixel = max(abs(dx.x) + abs(dy.x), abs(dx.y) + abs(dy.y)) / w.size; // threads to a pixel
  float ok = 1.0 - smoothstep(0.45, 1.1, pixel), okWide = 1.0 - smoothstep(0.45, 1.1, pixel * 0.5);
  // Each size of thread fades out by its own width, so the cloth at the end of one size is the start of the next.
  w.light = mix(mix(0.86, near * (0.93 + 0.14 * w.dye), ok), mix(0.86, wide * (0.93 + 0.14 * wvHash(mod(far, 512.0) + 3.0)), okWide), w.next);
  float det = dx.x * dy.y - dx.y * dy.x;
  det = abs(det) < 1e-20 ? 1e-20 : det;
  w.inv0 = vec2(dy.y, -dy.x) / det; w.inv1 = vec2(-dx.y, dx.x) / det;
  w.px = ok > 0.3 ? clamp(vec2(dot(w.inv0, d), dot(w.inv1, d)), -24.0, 24.0) : vec2(0.0);
  gWvThread = w.light; gWvDye = w.dye;
  return w;
}
/** What a smoothly varying value is at the middle of the thread, so each thread has one colour. */
float wvAt(WvCell w, float v) { return v + dFdx(v) * w.px.x + dFdy(v) * w.px.y; }
vec3 wvAt(WvCell w, vec3 v) { return v + dFdx(v) * w.px.x + dFdy(v) * w.px.y; }
/** How fast v changes, per mile. */
float wvSteep(WvCell w, float v) { return length(dFdx(v) * w.inv0 + dFdy(v) * w.inv1); }
/** Smooth noise on the ground, in cells of this many miles. */
float wvNoise(WvCell w, float size) {
  vec2 within, id = wvGrid(w.whole, w.at, size, within);
  return wvNoise(id, within, clamp(1024.0 / size, 1.0, 4096.0));
}
/** Slow noise whose swells stay about as many threads wide at any height. It morphs with distance, never jumps. */
float wvSwell(WvCell w, float threads) {
  float a = w.size * threads, n = wvNoise(w, a);
  return mix(n * 0.68 + wvNoise(w, a * 0.5) * 0.32, wvNoise(w, a * 2.0) * 0.68 + n * 0.32, w.next);
}
`;

const B = (b: Biome) => `${b}`;

export const terrain = /* glsl */ `
/** Sheets of cloth laid over each other along the land's height, 1,000 ft tall times a power of two. x: which, y: 0..1 up it. */
vec2 wvSheets(float elev, float level, float swell, float sway) {
  float f = elev / (1000.0 * exp2(level)) + sway * swell + 64.0;
  return vec2(floor(f), fract(f));
}
/** Farmland: a quilt that nests in one fixed grid, each level four times finer. A field has its own crop or takes its
 *  parent's, so coming closer only divides fields and never moves them. level: of the fields, whose side is 4^level miles. */
vec3 wvFields(WvCell w, vec2 p, float level) { // p counts from w.whole
  float size = wvPower(2.0 * level), side = size;
  vec2 in1, seed = mod(wvGrid(w.whole, p, size, in1), 512.0), edge = min(in1, 1.0 - in1) * size;
  for (int i = 0; i < 6; i++) { // whose crop grows here
    if (side > 100.0 || wvHash(seed + 31.0) > (side < 0.5 ? 0.25 : 0.5)) break;
    side *= 4.0;
    seed = mod(wvGrid(w.whole, p, side, in1), 512.0);
  }
  float turn = wvHash(seed + 9.0), first = wvHash(seed + 5.0);
  int a = first < 0.4 ? 0 : first < 0.75 ? 1 : first < 0.92 ? 3 : 2;
  vec3 c = uWvQuilt[a]; // two crops in turn, in long strips one way or the other
  if (mod(floor((turn > 0.5 ? in1.x : in1.y) * 4.0), 2.0) > 0.5) c = mix(c, uWvQuilt[a == 1 ? 3 : 1], 0.45);
  float hedge = min(edge.x, edge.y) < 0.55 * w.size ? 0.6 * (1.0 - smoothstep(0.035, 0.08, w.ideal / size)) : 0.0;
  return mix(c, uWvDark[${B(Biome.Forest)}], hedge);
}
bool wvWooded(int b) { return b == ${B(Biome.Forest)} || b == ${B(Biome.Conifer)} || b == ${B(Biome.Jungle)}; }
/** A wood: rows of overlapping crowns, eight threads wide. */
vec3 wvWood(vec3 light, vec3 dark, WvCell w, float sheet) {
  vec2 id = mod(w.id, 512.0);
  float row = floor(id.y / 4.0);
  vec2 c = vec2(mod(id.x + 4.0 * mod(row, 2.0), 8.0) - 3.5, mod(id.y, 4.0));
  float top = 4.0 * sqrt(max(0.0, 1.0 - c.x * c.x / 15.0)); // the crown's edge above this thread's column
  vec3 leaf = mix(dark, light, mod(sheet, 2.0) < 0.5 ? 0.25 : 0.7);
  if (c.y > top - 0.4) return dark * 0.86;             // the shade of the row behind
  return c.y > top - 1.5 ? leaf * 1.22 : leaf;          // its lit rim
}
vec3 wvLayer(int b, WvCell w, float elev, float level, float swell) {
  vec3 light = uWvLight[b], dark = uWvDark[b];
  bool high = b == ${B(Biome.Rock)} || b == ${B(Biome.Hills)} || b == ${B(Biome.Snow)};
  vec2 sheet = wvSheets(elev, level, swell, high ? 0.5 : 2.6);
  // The sheet above throws a shadow on the one below, as in the sky.
  float fall = 1.0 - 0.2 * smoothstep(0.80, 1.0, sheet.y);
  if (wvWooded(b)) return wvWood(light, dark, w, sheet.x) * fall;
  if (b == ${B(Biome.Farmland)}) return vec3(fall);
  if (b == ${B(Biome.Rock)} && elev + 1500.0 * (swell - 0.5) > 9000.0) { light = uWvPlum[0]; dark = uWvPlum[1]; }
  if (b == ${B(Biome.Blight)} && mod(sheet.x, 3.0) < 0.5 && sheet.y < 0.09) return uWvEmber * 0.75; // a vein of rot-light between sheets
  float step3 = mod(sheet.x, 3.0); // three tones by turns, so sheets read apart without shouting
  return mix(light, dark, high ? mod(sheet.x, 2.0) : step3 < 0.5 ? 0.0 : step3 < 1.5 ? 0.9 : 0.45) * fall;
}
/** One ground's colour. Patterns that change size with distance fade from one size to the next, so no ring shows. */
vec3 wvYarn(int b, WvCell w, float elev, vec3 base, float miles, float swell) {
  if (b == ${B(Biome.Beach)}) return pow(max(base, 0.0), vec3(0.4545)); // sand; roads come this way too
  float l = clamp(log2(max(miles, 1.0) / 14.0) / 1.7 + 1.0, 0.0, 3.0), k = floor(l), t = smoothstep(0.5, 1.0, l - k);
  vec3 c = wvLayer(b, w, elev, k, swell);
  if (t > 0.0) c = mix(c, wvLayer(b, w, elev, k + 1.0, swell), t);
  if (b == ${B(Biome.Farmland)}) {
    l = clamp(log2(max(miles, 0.01) / 20.0) / 2.0 + 1.0, -2.0, 3.0); k = floor(l); t = smoothstep(0.4, 1.0, l - k);
    // No hedge runs straight for long. The waves repeat within 1,024 miles, as the pattern space does.
    vec2 slow = fract(w.whole / 128.0).yx + w.at.yx / 128.0, quick = fract(w.whole / 16.0).yx + w.at.yx / 16.0; // small angles keep phones exact
    vec2 p = w.at + 7.0 * sin(6.2831853 * fract(slow)) + 0.9 * sin(6.2831853 * fract(quick));
    vec3 quilt = wvFields(w, p, k);
    if (t > 0.0) quilt = mix(quilt, wvFields(w, p, k + 1.0), t);
    c *= quilt;
  }
  return c;
}
vec4 styleTerrain(Surface s) {
  WvCell w = wvGround(s.world, s.viewMiles);
  float elev = wvAt(w, s.elevFt), mixB = clamp(wvAt(w, s.biomeMix), 0.0, 1.0), trees = wvAt(w, s.trees), shore = wvAt(w, s.shore);
  vec3 n = normalize(wvAt(w, s.normal));
  float steep = wvSteep(w, s.shore);
  float swell = wvSwell(w, 32.0), ruffle = wvSwell(w, 8.0) - 0.5 + 0.10 * (w.row - 0.5);
  // Two grounds meet along one soft, stepped edge. The rule looks the same from either side of it.
  bool ordered = s.biomeA < s.biomeB;
  int low = ordered ? s.biomeA : s.biomeB, high = ordered ? s.biomeB : s.biomeA;
  float share = ordered ? 1.0 - mixB : mixB;
  int b = share > 0.5 + 0.55 * ruffle ? low : high, rest = b == low ? high : low;
  // From very high up only real forests are worth a shape of their own, and small fields sink into the grass.
  float far = smoothstep(120.0, 700.0, s.viewMiles), cover = trees - 0.35 - 0.25 * ruffle - 0.25 * far;
  if (cover < 0.6 * (far - 1.0) && wvWooded(b)) b = wvWooded(rest) || rest <= ${B(Biome.Beach)} ? ${B(Biome.Grassland)} : rest;
  bool wooded = wvWooded(b);
  vec3 c = wvYarn(b, w, elev, s.baseColor, s.viewMiles, swell);
  if (b == ${B(Biome.Farmland)}) c = mix(c, uWvLight[${B(Biome.Grassland)}], 0.5 * far);
  // Woods on other ground: closed copses with a dark hem.
  if (!wooded && b != ${B(Biome.Beach)} && trees > 0.12 && cover > 0.0)
    c = cover < 0.03 ? uWvDark[${B(Biome.Forest)}] * 0.8 : b == ${B(Biome.Blight)} ? uWvPlum[1] * 0.8 : wvWood(uWvLight[${B(Biome.Forest)}], uWvDark[${B(Biome.Forest)}], w, floor(swell * 5.0));
  // Every eighth row stays undyed linen where the map is a guess.
  if (mod(w.id.y, 8.0) < 0.5) c = mix(c, uWvLinen, s.guess * (0.03 + 0.17 * dot(c, vec3(0.3, 0.6, 0.1))));
  // A gold thread is couched along every coast.
  if (abs(s.shore) < 7.4 && steep > 0.0 && abs(shore) / steep < 1.3 * w.size && b != ${B(Biome.Beach)}) c = uWvGold;
  c = wvLit(c, max(dot(n, uWvSun), 0.0));
  return vec4(wvLin(c * w.light * 1.05), 1.0);
}`;

export const water = /* glsl */ `
vec3 wvCurrent(vec3 light, vec3 dark, float r) { return r < 0.45 ? dark : r < 0.88 ? light : mix(light, uWvFoam, 0.6); }
vec4 styleWater(Surface s, float depthFt, float flow) {
  WvCell w = wvGround(s.world, s.viewMiles);
  float wide = w.size * 4.0 * (w.next > 0.5 ? 2.0 : 1.0); // stripes stay a few threads across
  float off = max(0.0, -wvAt(w, s.shore)), r;
  float run = wvAt(w, flow), steep = wvSteep(w, s.shore); // derivatives must stay outside the branches below
  // World-sized views would show the pattern space repeating, so there the open sea lies calm.
  float swirl = 1.0 - smoothstep(250.0, 1100.0, s.viewMiles);
  if (flow > 0.0) r = off / wide + 0.3 * sin(run / wide * 1.1 - uTime * 0.9);
  else {
    vec2 within, id = wvGrid(w.whole, w.at, wide * 4.0, within);
    within += vec2(uTime * 0.012, uTime * 0.007);
    r = off / wide * 0.6 + 3.6 * swirl * wvNoise(id + floor(within), fract(within), clamp(256.0 / wide, 1.0, 4096.0));
  }
  vec3 light = uWvLight[s.biomeA], dark = uWvDark[s.biomeA];
  float deep = clamp(depthFt / 9000.0, 0.0, 1.0);
  vec3 c = flow <= 0.0 && (off / wide > 5.0 || steep < 0.2) && swirl < 0.35
    ? (mod(w.id.y, 8.0) < 1.0 ? light : mix(dark, light, 0.25 * w.row))
    : wvCurrent(light, dark, fract(r));
  c *= (1.0 - 0.22 * deep);
  if (flow <= 0.0 && off < 1.1 * w.size && steep > 0.2) c = uWvFoam;
  return vec4(wvLin(c * w.light * 1.08), 1.0);
}`;

export const haze = /* glsl */ `
vec3 styleHaze(vec3 color, float miles, vec3 dir) {
  float f = smoothstep(0.12, 1.0, miles / uWvHazeMiles) * 0.82 + 0.18 * smoothstep(1.0, 2.2, miles / uWvHazeMiles);
  f = mix(f, floor(f * 7.0 + 0.5) / 7.0, 0.7); // it thickens sheet by sheet
  return mix(color, wvLin(uWvHaze * gWvThread), f);
}`;

export const sky = /* glsl */ `
vec3 styleSky(vec3 dir) {
  const float S = 0.0085; // radians across a thread
  float el = asin(clamp(dir.y, -1.0, 1.0)), az = atan(dir.x, -dir.z), row = floor(el / S);
  // Each row holds a whole number of threads, so the cloth closes on itself and doesn't pinch overhead.
  float n = max(6.0, 2.0 * floor(3.14159265 * cos((row + 0.5) * S) / S)), across = 6.2831853 / n;
  vec2 id;
  float light = wvCloth(vec2(az / across, el / S), id);
  vec2 r = (id + 0.5) * vec2(across, S);
  float dye = wvHash(mod(id, 512.0) + 3.0);
  light *= 0.93 + 0.14 * dye;
  if (r.y < 0.0) return wvLin(uWvHaze * light);

  // Hills of cloud, one sheet of cloth over the next. From high up they sink towards the horizon.
  float drift = uTime * 0.004;
  float b = r.y * (1.0 + 1.6 * uWvHeight) + 0.035 * sin(r.x * 9.0 + drift) + 0.02 * sin(r.x * 23.0 - 2.0 * drift) + 0.012 * sin(r.x * 5.0 + 2.0);
  vec3 c = uWvSky[0]; float edge = -1.0;
  if (b > 0.035) { c = uWvSky[1]; edge = 0.035; }
  if (b > 0.10) { c = uWvSky[2]; edge = 0.10; }
  if (b > 0.21) { c = uWvSky[3]; edge = 0.21; }
  if (b > 0.36) { c = uWvSky[4]; edge = 0.36; }
  if (b > 0.62) { c = uWvSky[5]; edge = 0.62; }
  if (edge > 0.0) c *= mix(0.72, 1.0, smoothstep(0.0, 0.035, b - edge)); // the shadow of the sheet in front
  if (wvHash(mod(id, 512.0) + 11.0) > 0.9975 && b > 0.38) c = uWvStar * (0.8 + 0.2 * sin(uTime + dye * 40.0));

  // The Wheel: seven spokes, turning.
  float we = asin(clamp(uWheelDir.y, -1.0, 1.0)), da = r.x - atan(uWheelDir.x, -uWheelDir.z);
  da -= 6.2831853 * floor(da / 6.2831853 + 0.5);
  vec2 v = vec2(da * cos(r.y), r.y - we);
  float R = length(v);
  if (R < 0.2) {
    float a = atan(v.y, v.x) + uTime * 0.012, spoke = abs(fract(a * 7.0 / 6.2831853) - 0.5) * 6.2831853 / 7.0 * R;
    bool rim = abs(R - 0.135) < 0.0125, hub = R < 0.026, spokes = R < 0.13 && spoke < 0.0068, ring = abs(R - 0.17) < 0.0045;
    if (rim || hub || spokes || ring) c = uWvGold * (hub && R < 0.011 ? 0.6 : 1.0);
    else c *= 0.86;
  }
  return wvLin(c * light);
}`;

/** A whole plume, p in vent radii across the view from the vent. Alpha is 0 or 1. uPuffs holds x, y and radius,
 *  youngest first. It is one shape, cut from one piece of cloth: every thread is the same size. */
export const smoke = /* glsl */ `
uniform vec3 uPuffs[18];
uniform vec3 uPuffAge; // age of the youngest puff, how much older each next one is, and the youngest's number
uniform float uVentMiles;
vec4 styleSmoke(vec2 p, float miles) {
  float S = exp2(floor(log2(miles * 0.0045 / uVentMiles)));
  vec2 id;
  float light = wvCloth(p / S, id);
  vec2 g = (id + 0.5) * S;
  float rim = -1.0, any = -1.0, tier = 0.0, warm = 0.0;
  for (int i = 0; i < 18; i++) {
    vec3 puff = uPuffs[i];
    float seed = puff.z > 0.0 ? uPuffAge.z - float(i) : 0.0; // each puff keeps its own shape as it ages
    vec2 d = g - puff.xy;
    float in1 = (puff.z * (1.0 + 0.13 * sin(atan(d.y, d.x) * 5.0 + seed * 1.7)) - length(d)) / S;
    any = max(any, in1);
    // Too few threads for every edge: then only each third puff is drawn, so that shapes stay clear.
    bool drawn = puff.z > 12.0 * S || (puff.z > 4.0 * S && mod(seed, 3.0) < 0.5);
    if (drawn && rim < 0.0 && in1 > 0.0) { // the youngest puff here lies on top
      rim = in1;
      tier = seed;
      warm = 1.0 - smoothstep(0.0, 0.2, uPuffAge.x + float(i) * uPuffAge.y);
    }
  }
  if (any <= 0.0) return vec4(0.0);
  gWvThread = light * (0.93 + 0.14 * wvHash(mod(id, 512.0) + 3.0));
  return vec4(wvLin(wvBillow(rim < 0.0 ? any : min(rim, any), tier, warm) * gWvThread), 1.0);
}`;

/** One billow of a cloud bank. All billows of a bank share one plane and one thread size, so they make one cloth. */
export const cloud = /* glsl */ `
vec4 styleCloud(vec2 at, vec2 middle, float radius, float seed, float miles) {
  float S = exp2(floor(log2(max(miles, 1e-3) * 0.0055)));
  vec2 id;
  float light = wvCloth(at / S, id);
  vec2 d = (id + 0.5) * S - middle;
  float inside = (radius * (1.0 + 0.1 * sin(atan(d.y, d.x) * 5.0 + seed * 1.7)) - length(d)) / S;
  if (inside <= 0.0) return vec4(0.0);
  gWvThread = light * (0.93 + 0.14 * wvHash(mod(id, 512.0) + 3.0));
  vec3 c = wvBillow(inside, seed, 0.0);
  if (inside >= 1.2) c = mix(c, uWvLight[${B(Biome.Ice)}], 0.72);
  return vec4(wvLin(c * gWvThread), 1.0);
}`;
