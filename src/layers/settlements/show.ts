// Valan Luca's show on the map, pitched wherever the novels find it. Feet from the middle of each place, x east and z south.
//
// In a clearing by the road near Sienda (The Fires of Heaven 13 and 17). Half a mile from Samara, where the governor lets no menagerie come
// closer, with two others for company (The Fires of Heaven 37 to 47). Then, fifty times as large, two miles north of Ebou Dar (Winter's Heart 15 to
// Crossroads of Twilight 3), by the gates of Jurador (Crossroads of Twilight 28 to Knife of Dreams 7), at Runnien Crossing for one evening
// (Knife of Dreams 8) and outside Maderin (Knife of Dreams 11). Which field it was, and how far back from the road, is ours.
import { Way } from '../../core/ways';
import { common } from '../../kits/common';
import { Raise } from '../../kits/format';
import kit from '../../kits/lucas-show';
import { SAMARA, abandoned, clearing, menagerie, rival } from '../../kits/lucas-show/early';
import { Cast, edge, grand, street, type Oval } from '../../kits/lucas-show/show';
import { settle } from '../../kits/travelers/stuffs';
import { stateOf } from '../../story/changes';
import { BEASTS, act, beast } from './acts';
import type { P2 } from './basics';
import type { Found } from './lone';
import type { Builder, Street } from './plan';
import { hashText } from './random';

interface Pitch {
  what: 'clearing' | 'menagerie' | 'grand';
  /** Feet from its middle to the middle of the road, which its way in looks to. */
  road: number;
  /** Which way the town lies, and for how many feet people wait in line along the road to it. */
  town: P2; line: number;
}
export const PITCHES: Readonly<Record<string, Pitch>> = {
  'show-sienda': { what: 'clearing', road: 250, town: [1, 0], line: 0 },
  'show-samara': { what: 'menagerie', road: 330, town: [0, 1], line: 90 },
  'show-ebou-dar': { what: 'grand', road: 580, town: [0, 1], line: 0 }, // its banner is a hundred paces from the road (CoT 2)
  'show-jurador': { what: 'grand', road: 365, town: [1, 0], line: 520 }, // the line reaches almost to the town (KoD 7)
  'show-runnien-crossing': { what: 'grand', road: 420, town: [1, -1], line: 0 },
  'show-maderin': { what: 'grand', road: 365, town: [1, -2], line: 190 }, // a hundred paces of people (KoD 11)
};
const GRAND: Oval = { a: 336, b: 262, mid: -14 };
const round = (o: Oval, k: number, n = 36): P2[] => Array.from({ length: n + 1 }, (_, i) => edge((i / n) * Math.PI * 2, k, o) as P2);

/** `near` is the point of the nearest road. Without one close by it looks south. */
export function* lucasShow(b: Builder, place: string, near?: P2): Generator<void, Found> {
  const { what, road, town, line } = PITCHES[place], by: P2 = near && Math.hypot(...near) < 1200 ? near : [0, road], far = Math.hypot(...by) || 1, [u, v] = [by[0] / far, by[1] / far];
  const x = by[0] - u * road, z = by[1] - v * road, turn = Math.atan2(-u, v), c = Math.cos(turn), s = Math.sin(turn), to = ([p, q]: P2): P2 => [x + p * c - q * s, z + p * s + q * c];
  const streets: Street[] = [], clear: NonNullable<Found['clear']> = [], cast = new Cast(), raise = (k: number) => Raise.from(kit.id, kit.parts, common, hashText(place) % 1e6 + k);
  const walk = (pts: P2[], width: number, way = what === 'grand' ? Way.Dirt : Way.Trodden) => { streets.push({ pts: pts.map(to), width, canal: false, way }); }, bare = (pts: P2[], width: number, way = Way.Trodden) => b.lane(pts.map(to), width, way);
  const open = (p: number, q: number, r: number) => { const [cx, cz] = to([p, q]); clear.push({ x: cx, z: cz, r }); }, put = (r: Raise, p = 0, q = 0) => { settle(r.parts); b.build(r.parts, ...to([p, q]), turn); };
  const all = raise(0);
  let stand: P2 = [0, road - 30];
  yield;
  if (what === 'clearing') {
    clearing(all, cast); put(all);
    bare([[-60, 20], [70, 10]], 170); bare([[0, 40], [0, road]], 26, Way.Dirt); walk([[-80, 34], [0, 52], [0, road - 40]], 20); walk([[-100, -76], [0, -66], [96, -30], [104, 20]], 14);
    if (by !== near) bare([[-540, road + 46], [-240, road + 8], [0, road], [230, road + 14], [540, road - 30]], 18, Way.Dirt); // the map has no road through Amadicia yet
    open(0, 0, 265); stand = [0, 160];
  } else if (what === 'menagerie') {
    const left = stateOf(place, b.set.now) === 'left';
    bare([[-60, 0], [60, 0]], 230); bare([[0, 100], [0, road]], 34, Way.Dirt); if (by !== near) bare([[0, road], [14, 520], [-6, 740]], 20, Way.Dirt); bare([[-110, -230], [120, -230]], 90);
    if (left) abandoned(all); else {
      menagerie(all, cast);
      walk([[0, road - 20], [0, 120], [4, 30], [60, 34]], 24); walk(round(SAMARA, 0.62), 24); walk([[-170, -214], [0, -206], [170, -214]], 16);
      if (line) cast.queue(all, [[0, SAMARA.b - 4], [0, road - 24], [line, road - 24]].map(([p, q]): P2 => [p * along(turn, town), q]).reverse());
    }
    put(all); open(0, -50, 330);
    for (const k of [0, 1]) { // two others, not far off
      yield;
      const r = raise(7 + k); rival(r, k); const p = k ? -395 : 420, q = k ? 30 : -46; put(r, p, q); open(p, q, 215); bare([[p, q + 60], [p * 0.94, road * 0.8], [p * 0.5, 430], [10, 540]], 18, Way.Dirt); bare([[p - 30, q], [p + 30, q]], 130);
    }
    stand = [0, SAMARA.b + 62];
  } else {
    grand(all, cast); yield;
    const main = Array.from({ length: 20 }, (_, i): P2 => [street(236 - i * 24), 236 - i * 24]);
    bare([[0, road], [0, 250], ...main], 84, Way.Dirt); bare(round(GRAND, 0.86), 26, Way.Dirt); for (const q of [-150, -52, 44, 142]) bare([[-262, q], [262, q + 8]], 20, Way.Dirt);
    walk([[0, road - 30], [0, 300]], 40); walk(main, 74); walk(round(GRAND, 0.86), 16); for (const q of [-150, -52, 44, 142]) for (const side of [-1, 1]) walk([[side * 262, q], [side * 110, q + 4]], 12);
    bare([[118, 192], [182, 192]], 62);
    const way = along(turn, town); if (line) cast.queue(all, [[line * way, road - 24], [0, road - 24], [0, 256]]); else cast.queue(all, [[0, 318], [0, 268]], 9);
    put(all); open(0, -14, 440); stand = [0, Math.min(road - 20, 372)];
  }
  const posts = new Float32Array(cast.posts.flatMap(({ who, up, x: p, z: q, turn: t }) => [BEASTS.some((k) => k.beast === who) ? beast(who as 'sredit') : act(who, up), ...to([p, q]), -t - turn]));
  return { stand: to(stand), streets, clear, posts };
}
/** Is the town to the right of somebody who comes out (1) or to the left (-1)? */
const along = (turn: number, [x, z]: P2): number => (x * Math.cos(turn) + z * Math.sin(turn) < 0 ? -1 : 1);
