import { beforeAll, afterAll, beforeEach, describe, it, expect } from 'vitest';
import request from 'supertest';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';

let app;
let tempDir;

beforeAll(async () => {
  tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pholani-api-'));
  process.env.PHOLANI_TEMP_DIR = tempDir;
  process.env.PHOLANI_FPC_BIN = path.resolve('tests/fixtures/fake-fpc.sh');
  process.env.PHOLANI_RATE_COMPILE_PER_MIN = '4';
  process.env.PHOLANI_RATE_REQUEST_PER_MIN = '1000';
  process.env.NODE_ENV = 'test';
  const mod = await import('../../src/app.js');
  app = mod.createApp();
});

afterAll(async () => {
  await fs.rm(tempDir, { recursive: true, force: true });
});

beforeEach(async () => {
  const { resetAllCaches } = await import('../../src/services/cache.js');
  resetAllCaches();
});

describe('GET /api/check-fpc', () => {
  it('reports installed when fake-fpc is on PATH', async () => {
    const res = await request(app).get('/api/check-fpc');
    expect(res.status).toBe(200);
    expect(res.body.installed).toBe(true);
    expect(res.body.version).toMatch(/fake/);
  });
});

describe('POST /api/compile — security', () => {
  it('rejects path-traversal filename', async () => {
    const res = await request(app)
      .post('/api/compile')
      .send({ code: "program X; begin writeln('x'); end.", filename: '../../etc/passwd' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects shell-meta filename', async () => {
    const res = await request(app)
      .post('/api/compile')
      .send({ code: 'program X; begin end.', filename: 'a.pas; rm -rf /' });
    expect(res.status).toBe(400);
  });

  it('rejects oversized request body (Express body-parser)', async () => {
    const huge = 'a'.repeat(200_000);
    const res = await request(app)
      .post('/api/compile')
      .send({ code: huge, filename: 'big.pas' });
    expect([400, 413]).toContain(res.status);
  });

  it('rate-limits after configured compile budget', async () => {
    for (let i = 0; i < 4; i++) {
      const ok = await request(app)
        .post('/api/compile')
        .send({ code: `program R${i}; begin writeln('${i}'); end.`, filename: `r${i}.pas` });
      expect(ok.status).toBe(200);
    }
    const blocked = await request(app)
      .post('/api/compile')
      .send({ code: "program R; begin writeln('z'); end.", filename: 'rz.pas' });
    expect(blocked.status).toBe(429);
  });
});

describe('POST /api/compile — happy path', () => {
  it('compiles and runs a hello-world program (via fake-fpc)', async () => {
    const res = await request(app)
      .post('/api/compile')
      .send({
        code: "program Hello; begin writeln('hello'); writeln('world'); end.",
        filename: 'hello.pas',
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.output).toContain('hello');
    expect(res.body.output).toContain('world');
  });

  it('returns success:false with stderr when compile fails', async () => {
    const res = await request(app)
      .post('/api/compile')
      .send({
        code: 'program X; SYNTAX_ERROR; begin end.',
        filename: 'broken.pas',
      });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(false);
    expect(res.body.error).toMatch(/Syntax error/);
  });

  it('pipes stdin to the running program (readln support)', async () => {
    const res = await request(app)
      .post('/api/compile')
      .send({
        code: "program R; var s: string; begin readln(s); writeln('echo'); end.",
        filename: 'readln.pas',
        stdin: 'Thando\n',
      });
    expect(res.status).toBe(200);
    expect(res.body.output).toContain('got: Thando');
  });
});

describe('files API', () => {
  it('saves, lists, and loads a file safely', async () => {
    const save = await request(app)
      .post('/api/save')
      .send({ code: "program S; begin writeln('saved'); end.", filename: 'mine.pas' });
    expect(save.status).toBe(200);
    expect(save.body.success).toBe(true);

    const list = await request(app).get('/api/files');
    expect(list.body.files).toContain('mine.pas');

    const load = await request(app).get('/api/load/mine.pas');
    expect(load.body.success).toBe(true);
    expect(load.body.code).toContain('saved');
  });

  it('rejects load with traversal name', async () => {
    const res = await request(app).get('/api/load/..%2F..%2Fetc%2Fpasswd');
    expect([400, 404]).toContain(res.status);
  });
});
