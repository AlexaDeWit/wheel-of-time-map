// A share of the tests in layer.test.ts, which says why.
import { vi } from 'vitest';

vi.hoisted(() => { (globalThis as { layerShare?: number }).layerShare = 3; });
import './layer.test';
