import { describe, expect, it } from 'vitest';
// The real thing, which three.js doesn't hand out: if it changes its counting, this should be looked at again.
// @ts-expect-error It has no types.
import Bindings from '../../node_modules/three/src/renderers/common/Bindings.js';
import { Object3D } from 'three/webgpu';
import { countRight, sideBySide, warm, warmth } from './shader';

describe('numbers that shaders share', () => {
  const start = () => {
    const thrown: unknown[] = [], group = { bindings: [{ isUniformBuffer: true, release() {} }] };
    const backend = { createUniformBuffer() {}, createBindings() {}, deleteBindGroupData() {}, destroyUniformBuffer: (b: unknown) => thrown.push(b) };
    const info = { createUniformBuffer() {}, destroyUniformBuffer() {} };
    const bindings = new (Bindings as any)(backend, {}, {}, {}, {}, info), object = () => ({ getBindings: () => [group] });
    return { bindings, object, thrown };
  };
  it('stay while an object on screen uses them, when one that is not ready is thrown away', () => {
    const { bindings, object, thrown } = start(), shown = object();
    countRight({ _bindings: bindings } as any);
    bindings.getForRender(shown);
    bindings.deleteForRender(object());
    expect(thrown).toEqual([]);
    bindings.deleteForRender(shown);
    expect(thrown).toHaveLength(1);
  });
  it('are lost without that: when this fails, three.js has mended it and countRight() can go', () => {
    const { bindings, object, thrown } = start();
    bindings.getForRender(object());
    bindings.deleteForRender(object());
    expect(thrown).toHaveLength(1);
  });
});

describe('shaders made ahead', () => {
  /** A renderer whose card finishes a shader only when told. */
  const start = () => {
    const written: string[] = [], finish = new Map<string, () => void>();
    const renderer = {
      _pipelines: { getForRender(o: { name: string }, promises: Promise<unknown>[] | null) { const pipeline = {}; promises?.push(new Promise<void>((r) => finish.set(o.name, r))); return pipeline; } },
      async compileAsync(o: Object3D) { written.push(o.name); const mine: Promise<unknown>[] = []; (this._pipelines as any).getForRender(o, mine); await Promise.all(mine); },
    };
    sideBySide(renderer as any);
    const thing = (name: string) => Object.assign(new Object3D(), { name }), ctx = { renderer } as any;
    return { written, finish, ask: (name: string, soon = false, wanted = () => true) => warm(thing(name), ctx, wanted, soon) };
  };
  const settle = () => new Promise((r) => setTimeout(r, 5));
  it('go side by side on the card, and what is wanted soon goes first', async () => {
    const { written, finish, ask } = start(), done: string[] = [];
    for (const n of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j']) void ask(n).then(() => done.push(n));
    void ask('town', true).then(() => done.push('town'));
    await settle();
    expect(written[0]).toBe('town');
    expect(written.length).toBeGreaterThan(1); // none is done yet
    expect(written.length).toBeLessThan(11); // and the card isn't swamped
    expect(done).toEqual([]);
    finish.get('a')!();
    await settle();
    expect(done).toEqual(['a']); // it doesn't wait for the one before it
    while (done.length < 11) { for (const f of finish.values()) f(); await settle(); }
    expect(warmth.waiting).toBe(0);
  });
  it('are left out when nobody wants them any more', async () => {
    const { written, ask } = start();
    await ask('gone', false, () => false);
    expect(written).toEqual([]);
  });
});
