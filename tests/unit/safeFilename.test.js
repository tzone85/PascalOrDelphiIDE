import { describe, it, expect } from 'vitest';
import { isSafeFilename, assertSafeFilename } from '../../src/lib/safeFilename.js';

describe('isSafeFilename', () => {
  it.each([
    ['program.pas', true],
    ['hello-world.pas', true],
    ['Calc_1.pas', true],
    ['a.pas', true],
  ])('accepts %s', (name, expected) => {
    expect(isSafeFilename(name)).toBe(expected);
  });

  it.each([
    ['../program.pas'],
    ['..\\evil.pas'],
    ['/etc/passwd'],
    ['program.exe'],
    ['program.pas; rm -rf /'],
    ['.pas'],
    [''],
    [null],
    [undefined],
    [123],
    ['a'.repeat(70) + '.pas'],
  ])('rejects %s', (name) => {
    expect(isSafeFilename(name)).toBe(false);
  });
});

describe('assertSafeFilename', () => {
  it('returns the name when safe', () => {
    expect(assertSafeFilename('hello.pas')).toBe('hello.pas');
  });

  it('throws 400-tagged error when unsafe', () => {
    try {
      assertSafeFilename('../../etc/passwd');
      throw new Error('should have thrown');
    } catch (err) {
      expect(err.statusCode).toBe(400);
      expect(err.code).toBe('INVALID_FILENAME');
    }
  });
});
