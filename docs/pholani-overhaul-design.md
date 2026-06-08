# Pholani Overhaul — Design Spec

**Date:** 2026-05-23
**Owner:** Thando Mini
**Status:** Approved by user blanket-authorization ("fix all of these in waves")

## Problem

Pholani is a web-based Pascal/Delphi IDE for Grade 12 students. It does not live up to its intent:

- It is **insecure** (command injection via shell-style child_process call, path traversal, no rate limit, no sandboxing).
- It is **functionally broken** for any program that reads input (`readln` examples hang — there is no stdin path).
- It has **no real tests** — `tests/` is markdown tutorials, `npm test` errors.
- It is **architecturally tangled** — `server.js` is one 195-line file mixing routing, compilation, and FS.
- It has **no real documentation** — 810-line marketing README, no diagrams, no demo gifs, no `CLAUDE.md`.
- It has **no caching** — every compile re-runs `fpc`, every page-load shells out to check fpc.

## Goals

1. Make Pholani safe to expose locally and on a classroom LAN.
2. Make `readln`-based examples actually run from the browser.
3. Cover the codebase with automated tests that exercise the **real running web app**, not tutorials.
4. Add in-memory caching where it materially helps (compile-result LRU, fpc-check, rate buckets).
5. Ship documentation a student or a teacher can navigate: slim README → `docs/` deep dives, rendered diagrams (SVG/PNG, not Mermaid source), VHS / Playwright GIFs.
6. Add a Dockerfile + CI so a teacher can run Pholani without installing fpc by hand.

## Non-goals

- Multi-user auth.
- Cloud deployment.
- Delphi/VCL form designer.
- Becoming a full IDE (debugger, refactor tools).

## Architecture (target)

```
PascalOrDelphiIDE/
├── src/
│   ├── server.js            # bootstrap only
│   ├── config/index.js      # env validation (Zod)
│   ├── middleware/
│   │   ├── security.js      # helmet, CORS allowlist, body limits
│   │   ├── rateLimit.js     # in-memory token bucket
│   │   └── errorHandler.js
│   ├── routes/
│   │   ├── compile.js
│   │   ├── files.js
│   │   └── health.js
│   ├── services/
│   │   ├── compiler.js      # execFile fpc, sandboxed temp dir per request
│   │   ├── fileStore.js     # safe filename + path-traversal-proof FS
│   │   └── cache.js         # LRU (compile result by code-SHA, fpc check)
│   └── lib/
│       ├── safeFilename.js  # whitelist [a-zA-Z0-9._-], no .., max 64 chars
│       └── sha.js
├── public/                  # unchanged UI shell, JS extended for stdin
├── tests/
│   ├── unit/                # Vitest
│   ├── api/                 # Supertest against in-process app
│   └── e2e/                 # Playwright vs live server
├── docs/
│   ├── architecture.md      # with rendered diagrams
│   ├── diagrams/            # *.d2 source + *.svg rendered
│   ├── demos/               # *.tape (VHS) + *.gif rendered
│   ├── security.md
│   ├── contributing.md
│   └── superpowers/specs/   # this file
├── Dockerfile               # node + fpc baked
├── .github/workflows/ci.yml
├── CLAUDE.md
└── README.md                # ~150 lines, links into docs/
```

## Waves

### Wave 1 — Security hardening (must merge first)

- Replace the shell-style `child_process` call with `execFile('fpc', [args...])` — kills shell injection.
- `safeFilename(name)`: reject anything not `^[A-Za-z0-9._-]{1,64}\.pas$`.
- All FS paths resolved with `path.resolve(BASE, name)` then re-checked `result.startsWith(BASE + path.sep)` — kills traversal.
- Per-request temp dir: `temp/<uuid>/program.pas` — isolates concurrent compilations, makes cleanup atomic.
- `helmet()`, body limit `100kb`, CORS allowlist (default `localhost` only).
- Per-IP token bucket: 30 compiles/min, 100 requests/min.
- Zod schemas for `/api/compile`, `/api/save`.

### Wave 2 — Functional fixes

- Add `stdin` field to compile request. UI gets a "Program Input" textarea; lines pre-typed are piped to `readln`.
- Pass via `execFile`'s `input` option to the running binary, 10s timeout, output capped at 64KB.
- Fix garbled `�` emoji in `index.html` and `copilot-instructions.md`.
- Split temp dirs: `temp/uploads/`, `temp/compile/<uuid>/`.

### Wave 3 — Refactor + memcache

- Split `server.js` per target layout.
- `cache.js` exports three LRUs:
  - `compileCache`: key = `sha256(code)`, value = `{output, stderr, compileLog}`, max 200, TTL 30 min. Skip recompile.
  - `fpcCheckCache`: single key `installed`, TTL 5 min.
  - `rateBuckets`: keyed by IP, TTL 1 min.
- Adds `lru-cache` dep.

### Wave 4 — TDD

- **Unit (Vitest):** `safeFilename`, `sha`, `cache`, `rateLimit` token bucket math.
- **API (Supertest):** boot Express app in-process, hit `/api/compile` with safe code, malicious filename, oversized body, repeated calls (rate limit).
- **E2E (Playwright):** spin real server on random port via `globalSetup`, launch Chromium, drive UI: load page → write `program Hello; begin writeln('hi'); end.` → click Run → assert output `hi`. Mock fpc with a fixture script if real fpc absent, controlled by `PHOLANI_TEST_FPC` env.
- Coverage gate: 80%, `vitest --coverage`.
- `npm test` runs unit + api. `npm run test:e2e` runs Playwright. CI runs both.

### Wave 5 — Docs + diagrams + GIFs

- Rendered diagrams via **D2** (`d2 file.d2 file.svg`) committed alongside source. Three diagrams:
  1. System overview (browser ↔ server ↔ fpc).
  2. Compile request sequence (with cache hit/miss branch).
  3. Module dependency graph.
- GIF demos:
  - `docs/demos/install.tape` → `install.gif` — VHS terminal recording of `docker run` install flow.
  - `docs/demos/browser-hello.gif` — Playwright video → ffmpeg gif of running Hello-World in the browser.
  - `docs/demos/browser-input.gif` — same for a readln program with stdin.
- New docs: `architecture.md`, `security.md`, `contributing.md`, `CLAUDE.md`.
- README slimmed to ~150 lines: 30s pitch, install, screenshots, links.

### Wave 6 — Tooling

- `Dockerfile`: `node:20-alpine` + `apk add fpc`, copy app, expose 3000.
- `docker-compose.yml` for one-command teacher run.
- `.github/workflows/ci.yml`: lint → unit+api → playwright (with fpc preinstalled in the runner).
- `.eslintrc`, `.prettierrc`.

## Risks

- `fpc` is not installed on dev machine — Wave 4 must support a fake-compiler fixture so tests run anywhere.
- VHS / D2 / ffmpeg may not be on dev box; generation steps must degrade gracefully (commit the rendered artifacts, document the tools, don't fail install if missing).
- Express 5 + multer 2 are very new — refactor must keep their API contracts.

## Success criteria

- `npm test` passes with ≥80% line coverage.
- `npm run test:e2e` drives a real browser against a real server and exercises Hello-World + readln program.
- `curl --data '{"code":"...","filename":"../../../etc/passwd"}' /api/compile` returns 400, not file write.
- `README.md` ≤ 200 lines, opens with a rendered demo gif, links into `docs/`.
- `docker run pholani` boots the IDE without host fpc install.
