import { describe, expect, it } from 'vitest';
// The real thing, which three.js doesn't hand out: if it changes its counting, this should be looked at again.
// @ts-expect-error It has no types.
import Bindings from '../../node_modules/three/src/renderers/common/Bindings.js';
import { countRight } from './shader';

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
