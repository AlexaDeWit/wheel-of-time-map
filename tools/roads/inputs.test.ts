import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, matchesGlob } from 'node:path';
import { expect, it } from 'vitest';

/** The code that lays the roads, by following its imports. Types leave nothing behind in the world. */
function code(file: string, seen = new Set<string>()) {
  if (seen.has(file)) return seen;
  seen.add(file);
  for (const [, from] of readFileSync(file, 'utf8').matchAll(/^(?:import|export)\s+(?!type\b)[^;]*?from '(\.[^']+)'/gm)) {
    const path = join(file, '..', from);
    const at = [path, `${path}.ts`, `${path}/index.ts`].find((p) => existsSync(p) && /\.\w+$/.test(p));
    if (at) code(at, seen);
  }
  return seen;
}

it('check.yml bakes the world again when any code it is made from changes', () => {
  const keys = [...readFileSync('.github/workflows/check.yml', 'utf8').matchAll(/key: world-.*hashFiles\((.*)\)/g)].map((m) => m[1]), key = keys[0];
  expect(keys).toEqual([key, key]);
  const named = [...key.matchAll(/'([^']+)'/g)].map((m) => m[1]);
  const counts = (f: string) => named.some((g) => g[0] !== '!' && matchesGlob(f, g)) && !named.some((g) => g[0] === '!' && matchesGlob(f, g.slice(1)));
  const run = 'tools/roads/run.mjs', loaded = [...readFileSync(run, 'utf8').matchAll(/ssrLoadModule\('\/([^']+)'\)/g)].map((m) => m[1]);
  expect(loaded).toContain('tools/roads/roads.ts');
  const made = [...loaded.flatMap((f) => [...code(f)]), run, ...readdirSync('tools/bake').filter((f) => f.endsWith('.py') && !f.startsWith('test_')).map((f) => `tools/bake/${f}`)];
  expect(made.length).toBeGreaterThan(15);
  expect(made.filter((f) => !counts(f))).toEqual([]);
});
