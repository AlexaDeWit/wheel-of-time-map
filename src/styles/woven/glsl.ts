// The weave. Colours are mixed as they look on screen and turned linear at the end by wvLin().
import { Biome } from '../../contracts';

export const common = /* glsl */ `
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
float wvNoise(vec2 p, float period) {
  vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f);
  vec2 a = mod(i, period), b = mod(i + 1.0, period);
  return mix(mix(wvHash(a), wvHash(vec2(b.x, a.y)), f.x), mix(wvHash(vec2(a.x, b.y)), wvHash(b), f.x), f.y);
}
/** One crossing of warp and weft: c counts threads. Returns brightness, id is the crossing. */
float wvCloth(vec2 c, out vec2 id) {
  id = floor(c);
  vec2 f = (c - id) * 2.0 - 1.0;
  float over = mod(id.x + id.y, 2.0);
  vec2 g = over < 0.5 ? f : f.yx;
  float round = (1.0 - g.x * g.x * 0.75) * (1.0 - g.y * g.y * 0.35);
  return (0.55 + 0.55 * round) * (over < 0.5 ? 1.04 : 0.93);
}

/** Cloth laid on the ground, its threads anchored to the world. Threads double in size with distance. */
struct WvCell {
  float size;    // miles across a thread
  float next;    // 0..1 on the way to threads twice as big
  float light;   // brightness
  float dye;     // random number of this thread
  float row;     // random number of its row, for hatched borders
  vec2 at;       // its middle, in miles
  vec2 id;
  vec2 px;       // screen step from this pixel to the middle
  vec2 inv0, inv1; // world to screen steps, for gradients
};
WvCell wvGround(vec2 world, float miles) {
  WvCell w;
  float ld = log2(max(miles, 1e-3) * 0.0065), l0 = floor(ld);
  w.size = exp2(l0); w.next = smoothstep(0.3, 1.0, ld - l0);
  vec2 far;
  float near = wvCloth(world / w.size, w.id);
  w.light = mix(near, wvCloth(world / (w.size * 2.0), far), w.next);
  vec2 id = mod(w.id, 512.0);
  w.dye = wvHash(id + 3.0); w.row = wvHash(vec2(id.y, 7.0));
  w.at = (w.id + 0.5) * w.size;
  vec2 dx = dFdx(world), dy = dFdy(world); // the pattern space jumps by 1024 where it wraps
  dx -= 1024.0 * floor(dx / 1024.0 + 0.5); dy -= 1024.0 * floor(dy / 1024.0 + 0.5);
  float ok = 1.0 - smoothstep(0.45, 1.1, max(abs(dx.x) + abs(dy.x), abs(dx.y) + abs(dy.y)) / w.size);
  w.light = mix(0.86, w.light * (0.93 + 0.14 * w.dye), ok);
  float det = dx.x * dy.y - dx.y * dy.x;
  det = abs(det) < 1e-20 ? 1e-20 : det;
  w.inv0 = vec2(dy.y, -dy.x) / det; w.inv1 = vec2(-dx.y, dx.x) / det;
  vec2 d = w.at - world;
  w.px = ok > 0.3 ? clamp(vec2(dot(w.inv0, d), dot(w.inv1, d)), -24.0, 24.0) : vec2(0.0);
  gWvThread = w.light; gWvDye = w.dye;
  return w;
}
/** What a smoothly varying value is at the middle of the thread, so each thread has one colour. */
float wvAt(WvCell w, float v) { return v + dFdx(v) * w.px.x + dFdy(v) * w.px.y; }
vec3 wvAt(WvCell w, vec3 v) { return v + dFdx(v) * w.px.x + dFdy(v) * w.px.y; }
/** How fast v changes, per mile. */
float wvSteep(WvCell w, float v) { return length(dFdx(v) * w.inv0 + dFdy(v) * w.inv1); }
/** Light falls in four steps, as if dyed in. */
vec3 wvLit(vec3 c, float sun) {
  float step4 = floor(clamp(sun * 1.15 + 0.18, 0.0, 0.99) * 4.0) / 3.0;
  return c * mix(uWvShade, vec3(1.10, 1.05, 0.96), step4);
}
`;

const B = (b: Biome) => `${b}`;

export const terrain = /* glsl */ `
vec3 wvYarn(int b, WvCell w, float elev, float slope, vec3 base, float miles) {
  vec2 id = mod(w.id, 512.0);
  if (b == ${B(Biome.Beach)}) return pow(max(base, 0.0), vec3(0.4545)) * (w.dye > 0.6 ? 0.93 : 1.0); // sand; roads come this way too
  vec3 light = uWvLight[b], dark = uWvDark[b];
  if (b == ${B(Biome.Farmland)}) { // a quilt of fields, in bigger patches from higher up
    float far = max(-1.0, floor(log2(max(miles, 1.0) / 26.0) / 2.0 + 0.15 * (w.dye - 0.5) + 1.0));
    float size = exp2(2.0 * far);
    // Furlongs: square blocks, each ploughed in long strips one way or the other.
    vec2 f = w.at / size;
    f += 0.35 * vec2(sin(f.y * 0.7854), sin(f.x * 0.7854)); // no hedge runs straight for long
    f.x += 0.37 * mod(floor(f.y), 2.0);
    vec2 block = floor(f), in1 = f - block;
    vec2 seed = mod(block, 512.0);
    float turn = wvHash(seed + 9.0), strips = 2.0 + floor(wvHash(seed + 21.0) * 3.0);
    vec2 edge = min(in1, 1.0 - in1) * size; // miles in from the hedge
    if (min(edge.x, edge.y) < 0.6 * w.size && w.size < size * 0.05) return uWvDark[${B(Biome.Forest)}];
    float pick = wvHash(seed + vec2(floor((turn > 0.5 ? in1.x : in1.y) * strips) * 7.0, 5.0));
    int dyeOf = pick < 0.34 ? 0 : pick < 0.66 ? 1 : pick < 0.86 ? 3 : 2;
    return uWvQuilt[dyeOf] * (mod(turn > 0.5 ? id.x : id.y, 2.0) > 0.5 ? 0.92 : 1.0);
  }
  // Drifts of light and dark about as wide on screen at any height.
  float near = w.size * 16.0 * (fract(w.dye * 23.0) < w.next ? 2.0 : 1.0);
  float drift = wvNoise(w.at / near, max(1.0, 1024.0 / near));
  if (b == ${B(Biome.Forest)} || b == ${B(Biome.Conifer)} || b == ${B(Biome.Jungle)}) { // crowns: a lit top, a dark foot
    vec2 crown = mod(id, 4.0), middle = (w.id - crown + 2.0) * w.size; // one tree: four threads by four
    float wood = wvNoise(middle / (w.size * 16.0), max(1.0, 64.0 / w.size));
    bool top = wvHash(id - crown) < 0.1 + 0.9 * wood;
    vec3 leaf = crown.y > 2.5 && crown.x > 0.5 ? light * 1.3 : crown.y < 0.5 ? dark * 0.9 : mix(light, dark, 0.4);
    return top ? leaf : dark * (0.92 + 0.16 * drift);
  }
  // Bands of height, as in a layered cloth. They widen with distance.
  float wide = 700.0 * exp2(clamp(floor(log2(max(miles, 1.0) / 60.0) + 0.4 * (w.dye - 0.5)), 0.0, 3.0));
  float mist = wvNoise(w.at / 16.0, 64.0);
  bool band = mod(floor(elev / wide + 0.8 * mist), 2.0) > 0.5;
  if (b == ${B(Biome.Rock)}) {
    float h = elev + 2500.0 * (mist - 0.5);
    if (h > 9000.0) { light = uWvPlum[0]; dark = uWvPlum[1]; }
  }
  if (b == ${B(Biome.Blight)} && w.dye > 0.93) return uWvEmber * 0.62; // sick flowers in the rot
  if (b == ${B(Biome.Desert)} || b == ${B(Biome.Snow)} || b == ${B(Biome.Ice)}) { // wind has combed it into ripples
    float comb = fract(drift * 3.5 + mist * 1.5 + elev / 900.0);
    if (comb < 0.14) return mix(light, dark, 1.25);
    return mix(light, dark, comb < 0.5 ? 0.6 : 0.0);
  }
  vec3 c = band ? light : dark;
  return mix(c, band ? dark : light, 0.55 * step(0.85 - 0.75 * drift, w.dye * 0.6));
}
vec4 styleTerrain(Surface s) {
  WvCell w = wvGround(s.world, s.viewMiles);
  float elev = wvAt(w, s.elevFt), mixB = wvAt(w, s.biomeMix), trees = wvAt(w, s.trees), shore = wvAt(w, s.shore);
  vec3 n = normalize(wvAt(w, s.normal));
  float steep = wvSteep(w, s.shore);
  // Two grounds meet in interlocking rows, as a weaver would join them.
  int b = mixB > mix(w.dye, w.row, 0.55) * 0.9 + 0.05 ? s.biomeB : s.biomeA;
  vec3 c = wvYarn(b, w, elev, s.slope, s.baseColor, s.viewMiles);
  if (b != ${B(Biome.Forest)} && b != ${B(Biome.Conifer)} && b != ${B(Biome.Jungle)} && b != ${B(Biome.Beach)} && w.dye < trees * 0.9 - 0.08)
    c = b == ${B(Biome.Blight)} ? uWvPlum[1] * 0.8 : mod(w.id.x, 2.0) > 0.5 ? uWvLight[${B(Biome.Forest)}] : uWvDark[${B(Biome.Forest)}];
  // Undyed linen shows where the map is a guess.
  if (fract(w.dye * 17.0) < s.guess * 0.10) c = mix(c, uWvLinen, 0.08 + 0.42 * dot(c, vec3(0.3, 0.6, 0.1))); // quieter on dark ground
  // A gold thread is couched along every coast.
  if (abs(s.shore) < 7.4 && steep > 0.0 && abs(shore) / steep < 1.3 * w.size && b != ${B(Biome.Beach)}) c = uWvGold;
  c = wvLit(c, max(dot(n, uWvSun), 0.0) + 0.06 * (w.dye - 0.5));
  return vec4(wvLin(c * w.light * 1.05), 1.0);
}`;

export const water = /* glsl */ `
vec3 wvCurrent(vec3 light, vec3 dark, float r) { return r < 0.45 ? dark : r < 0.88 ? light : mix(light, uWvFoam, 0.6); }
vec4 styleWater(Surface s, float depthFt, float flow) {
  WvCell w = wvGround(s.world, s.viewMiles);
  float wide = w.size * 4.0 * (fract(w.dye * 13.0) < w.next ? 2.0 : 1.0); // stripes stay a few threads across
  float off = max(0.0, -wvAt(w, s.shore)), r;
  float run = wvAt(w, flow), steep = wvSteep(w, s.shore); // derivatives must stay outside the branches below
  // World-sized views would show the pattern space repeating, so there the open sea lies calm.
  float swirl = 1.0 - smoothstep(250.0, 1100.0, s.viewMiles + 200.0 * (w.dye - 0.5));
  if (flow > 0.0) r = off / wide + 0.3 * sin(run / wide * 1.1 - uTime * 0.9);
  else {
    float cells = max(1.0, 256.0 / wide);
    vec2 p = w.at / (1024.0 / cells);
    r = off / wide * 0.6 + 3.6 * swirl * wvNoise(p + vec2(uTime * 0.012, uTime * 0.007), cells);
  }
  vec3 light = uWvLight[s.biomeA], dark = uWvDark[s.biomeA];
  float deep = clamp(depthFt / 9000.0, 0.0, 1.0);
  vec3 c = flow <= 0.0 && (off / wide > 5.0 || steep < 0.2) && swirl < 0.35 + 0.3 * w.dye
    ? (mod(w.id.y, 8.0) < 1.0 ? light : mix(dark, light, 0.25 * w.row))
    : wvCurrent(light, dark, fract(r));
  c *= (1.0 - 0.22 * deep);
  if (flow <= 0.0 && off < 1.1 * w.size && steep > 0.2) c = uWvFoam;
  return vec4(wvLin(c * w.light * 1.08), 1.0);
}`;

export const haze = /* glsl */ `
vec3 styleHaze(vec3 color, float miles, vec3 dir) {
  float f = smoothstep(0.12, 1.0, miles / uWvHazeMiles) * 0.82 + 0.18 * smoothstep(1.0, 2.2, miles / uWvHazeMiles);
  f = mix(f, floor(f * 6.0 + gWvDye) / 6.0, 0.6); // it thickens in folds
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

/** One puff of smoke: q runs -1..1 across it, age 0..1. Alpha is 0 or 1. */
export const smoke = /* glsl */ `
vec4 styleSmoke(vec2 q, float age, float seed) {
  vec2 id;
  vec2 px = fwidth(q);
  float S = 0.075 * exp2(max(0.0, ceil(log2(max(px.x, px.y) * 4.0 / 0.075)))); // fewer, thicker threads when far
  float light = wvCloth(q / S, id);
  vec2 g = (id + 0.5) * S;
  float R = length(g) + 0.12 * sin(atan(g.y, g.x) * 5.0 + seed);
  gWvThread = light; gWvDye = wvHash(mod(id, 512.0) + seed);
  vec3 c = R > 0.6 ? uWvGold : uWvSmoke[fract(R * 3.4) < 0.5 ? 0 : 1];
  c = mix(c, uWvEmber, (1.0 - smoothstep(0.0, 0.16, age)) * 0.7); // lit from below as it leaves the vent
  float worn = smoothstep(0.72, 0.98, age); // old puffs unravel
  return vec4(wvLin(c * light), R < 0.72 && gWvDye > worn * 1.1 ? 1.0 : 0.0);
}`;
