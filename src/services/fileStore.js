import fs from 'node:fs/promises';
import path from 'node:path';
import { config } from '../config/index.js';
import { assertSafeFilename } from '../lib/safeFilename.js';
import { resolveInside } from '../lib/safePath.js';

const UPLOAD_ROOT = path.resolve(config.PHOLANI_TEMP_DIR, 'uploads');

async function ensureRoot() {
  await fs.mkdir(UPLOAD_ROOT, { recursive: true });
}

export async function saveFile({ code, filename }) {
  assertSafeFilename(filename);
  await ensureRoot();
  const filePath = resolveInside(UPLOAD_ROOT, filename);
  await fs.writeFile(filePath, code, 'utf8');
  return { filename, bytes: Buffer.byteLength(code, 'utf8') };
}

export async function loadFile(filename) {
  assertSafeFilename(filename);
  await ensureRoot();
  const filePath = resolveInside(UPLOAD_ROOT, filename);
  try {
    const code = await fs.readFile(filePath, 'utf8');
    return { filename, code };
  } catch (err) {
    if (err.code === 'ENOENT') {
      const e = new Error(`File not found: ${filename}`);
      e.statusCode = 404;
      e.code = 'NOT_FOUND';
      throw e;
    }
    throw err;
  }
}

export async function listFiles() {
  await ensureRoot();
  const entries = await fs.readdir(UPLOAD_ROOT);
  return entries.filter((e) => e.endsWith('.pas')).sort();
}
