import { describe, it, expect } from 'vitest';
import path from 'node:path';
import os from 'node:os';
import { resolveInside } from '../../src/lib/safePath.js';

const base = path.join(os.tmpdir(), 'pholani-test');

describe('resolveInside', () => {
  it('resolves a safe filename within base', () => {
    const result = resolveInside(base, 'hello.pas');
    expect(result.startsWith(path.resolve(base))).toBe(true);
  });

  it('rejects a path that escapes the base directory', () => {
    expect(() => resolveInside(base, '../../etc/passwd')).toThrow(/escapes/);
  });

  it('rejects an absolute path that lands outside the base', () => {
    expect(() => resolveInside(base, '/etc/passwd')).toThrow(/escapes/);
  });
});
