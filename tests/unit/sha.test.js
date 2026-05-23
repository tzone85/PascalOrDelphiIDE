import { describe, it, expect } from 'vitest';
import { sha256 } from '../../src/lib/sha.js';

describe('sha256', () => {
  it('returns hex digest of correct length', () => {
    const hash = sha256('hello');
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is deterministic', () => {
    expect(sha256('abc')).toBe(sha256('abc'));
  });

  it('changes when input changes', () => {
    expect(sha256('abc')).not.toBe(sha256('abd'));
  });
});
