import { describe, it, expect, beforeEach } from 'vitest';
import { compileCache, fpcCheckCache, rateBuckets, resetAllCaches } from '../../src/services/cache.js';

describe('caches', () => {
  beforeEach(() => resetAllCaches());

  it('compileCache stores and retrieves values', () => {
    compileCache.set('key', { output: 'hi' });
    expect(compileCache.get('key')).toEqual({ output: 'hi' });
  });

  it('fpcCheckCache and rateBuckets reset cleanly', () => {
    fpcCheckCache.set('installed', { installed: true });
    rateBuckets.set('1.2.3.4', 3);
    expect(fpcCheckCache.get('installed')?.installed).toBe(true);
    expect(rateBuckets.get('1.2.3.4')).toBe(3);
    resetAllCaches();
    expect(fpcCheckCache.get('installed')).toBeUndefined();
    expect(rateBuckets.get('1.2.3.4')).toBeUndefined();
  });
});
