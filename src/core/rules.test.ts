// Rules from docs/BUILD.md that a reader would otherwise have to police.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Biome, type Landmark, type StylePack } from '../contracts';
import { buildNow } from '../landmarks/kit';

const CSS_KEYS = ['--ui-bg', '--ui-text', '--ui-muted', '--ui-accent', '--ui-border', '--ui-font', '--label-text', '--label-halo'];
const packs = import.meta.glob<{ default: StylePack }>('../styles/*/index.ts', { eager: true });
const landmarks = import.meta.glob<{ default: Landmark }>('../landmarks/*/index.ts', { eager: true });
const folder = (path: string) => path.split('/').at(-2);

describe('style lives only in src/styles', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' })
    .filter((f) => /\.(ts|css|glsl)$/.test(f) && !f.startsWith('styles') && !f.endsWith('.test.ts'));
  const colour = /['"\s:(]#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})\b(?!-)|\b0x[0-9a-f]{6}\b|\b(?:rgba?|hsla?|oklch|oklab)\(\s*\d/i;
  it.each(files)('%s has no colour', (f) => {
    const bad = readFileSync(`src/${f}`, 'utf8').split('\n').flatMap((l, i) => (colour.test(l) ? [`${i + 1}: ${l.trim()}`] : []));
    expect(bad).toEqual([]);
  });
});

describe('style packs', () => {
  it.each(Object.entries(packs))('%s is complete', (path, { default: p }) => {
    expect(p.id).toBe(folder(path));
    expect(Object.keys(p.css)).toEqual(expect.arrayContaining(CSS_KEYS));
    expect(Object.keys(p.biomeColor)).toHaveLength(Object.keys(Biome).length / 2);
  });
});

describe('landmarks', () => {
  it.each(Object.entries(landmarks))('%s matches its folder and builds every level', (path, { default: l }) => {
    expect(l.id).toBe(folder(path));
    const style = Object.values(packs)[0].default;
    for (const level of [0, 1, 2] as const) expect(buildNow(l, level, style)).toBeTruthy();
  });
});

// three.js gives one text of such a function to every material, and elsewhere its uniforms may have other names.
describe("a style's shader functions", () => {
  const files = readdirSync('src/styles', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
  it.each(files)('%s reads no uniforms inside typed()', (f) => {
    const typed = readFileSync(`src/styles/${f}`, 'utf8').split('= typed(').slice(1).map((t) => t.slice(0, t.search(/\}, \{ \w+: '/)));
    expect(typed.filter((t) => /\bu[A-Z]\w*|niforms\.|farmland\.|texture\w*\(/.test(t))).toEqual([]);
  });
});

// The copy to download is one file a page, and a page opened from disk may not start a worker from another file.
it('builds every worker into the page', () => {
  const files = readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'));
  expect(files.filter((f) => /(?:from |import\()'[^']*\?worker(?!&inline)/.test(readFileSync(`src/${f}`, 'utf8')))).toEqual([]);
});
