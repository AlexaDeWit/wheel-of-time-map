import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FirstView, opened } from './opening';

describe('the bar while the map opens', () => {
  let shown: number[], over: number;
  beforeEach(() => {
    shown = []; over = 0;
    const box = { classList: { contains: () => over > 0, add: () => { over++; } }, remove() {} };
    vi.stubGlobal('window', { __opening: { show: (_: string, share: number) => shown.push(share) } });
    vi.stubGlobal('document', { getElementById: () => box });
    return () => vi.unstubAllGlobals();
  });
  it('gives each part its own stretch', () => {
    opened('code', 1); opened('world', 0); opened('world', 7); opened('sky', 1);
    expect(shown).toEqual([0.5, 0.5, 0.65, 1]);
  });
  it('goes once the ground is there and its shaders are made', () => {
    const view = new FirstView();
    expect(view.step(1, 0, 0)).toBe(false); // nothing was asked for yet, so this is no whole view
    expect(view.step(20, 9, 1)).toBe(false);
    expect(view.step(40, 0, 1)).toBe(false);
    expect([60, 80, 100].map((t) => view.step(t, 0, 0))).toEqual([false, false, true]);
    expect(over).toBe(1);
  });
  it('goes in the end even if something never comes', () => {
    const view = new FirstView();
    view.step(1, 9, 1);
    expect(view.step(11_000, 1, 0)).toBe(false);
    expect(view.step(12_001, 1, 0)).toBe(true);
  });
});
