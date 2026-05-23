import path from 'node:path';

export function resolveInside(baseDir, name) {
  const base = path.resolve(baseDir);
  const resolved = path.resolve(base, name);
  if (resolved !== base && !resolved.startsWith(base + path.sep)) {
    const err = new Error('Path escapes base directory');
    err.statusCode = 400;
    err.code = 'PATH_TRAVERSAL';
    throw err;
  }
  return resolved;
}
