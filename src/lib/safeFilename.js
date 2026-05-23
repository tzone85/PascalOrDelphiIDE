const PASCAL_FILENAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}\.pas$/;

export function isSafeFilename(name) {
  if (typeof name !== 'string') return false;
  if (name.includes('..') || name.includes('/') || name.includes('\\')) return false;
  return PASCAL_FILENAME.test(name);
}

export function assertSafeFilename(name) {
  if (!isSafeFilename(name)) {
    const err = new Error(`Invalid filename: ${name}`);
    err.statusCode = 400;
    err.code = 'INVALID_FILENAME';
    throw err;
  }
  return name;
}
