# Pholani — Project Memory for Claude

> A web-based Pascal IDE for Grade 12 students. Node + Express 5 backend, vanilla JS + CodeMirror frontend, Free Pascal Compiler (`fpc`) on the host.

## Layout

- `src/` — application code (ESM). See README "Architecture" section for the module graph.
- `public/` — static SPA assets served from `src/app.js`.
- `tests/{unit,api,e2e}/` — Vitest unit + Supertest API + Playwright E2E. Tests use `tests/fixtures/fake-fpc.sh` so they pass without a real `fpc`.
- `docs/diagrams/` — D2 source + rendered SVG.
- `docs/demos/` — VHS tape source + rendered gifs.
- `docs/learning-examples/` — Pascal walkthroughs for students.
- `docs/superpowers/specs/` — design specs (this overhaul's spec lives here).
- `temp/` — runtime scratch; subfolders `uploads/` and `compile/<uuid>/` are managed by the services. **Do not commit anything under `temp/`.**

## Run

| Goal | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Production-ish run | `npm start` |
| Unit + API tests | `npm test` |
| E2E in real browser | `npm run test:e2e` (after `npx playwright install chromium` once) |
| Re-record demo gifs | `PHOLANI_RECORD_DEMOS=1 npm run test:e2e -- tests/e2e/demo.spec.js` |

## House rules

1. **Never call `child_process` with a shell.** Use the file form (`execFile`) for the compiler and `spawn` for the produced binary. The async file-form's `input` option is unreliable — write to `child.stdin` directly and close it.
2. **All filenames are untrusted.** Send them through `src/lib/safeFilename.js#assertSafeFilename` and `src/lib/safePath.js#resolveInside`. Add a unit test for any new entry point that takes a filename.
3. **Every route validates its body with Zod** before calling a service. Services may assume their inputs are well-shaped.
4. **Caches live in `src/services/cache.js`.** Don't create ad-hoc maps elsewhere. The three LRUs are documented in the README.
5. **Coverage gate is 80 / 80 / 80 / 60** (lines / statements / functions / branches). Don't disable it; add tests.
6. **Architecture diagrams are D2 → SVG**, not Mermaid. After editing `docs/diagrams/*.d2`, re-render with `d2 file.d2 file.svg` and commit both.
7. **Demo gifs are rendered artifacts.** Tape file → VHS → gif for terminal demos. Playwright `video: 'on'` → ffmpeg → gif for browser demos. Both are committed alongside the source.
8. **CSP / CORS allowlist is strict.** Adding a new external script means updating `src/middleware/security.js`.

## Common pitfalls

- Forgetting to set `PHOLANI_CORS_ORIGINS` when running on a non-default port — the browser receives a `CORS origin not allowed` 500 from the error handler. See `playwright.config.js` for the canonical override.
- Compile cache returning a stale `cached: true` payload during local testing — call `resetAllCaches()` from `src/services/cache.js` in test `beforeEach`.
- Playwright not finding the IDE — `window.__pholaniIDE` is the test hook in `public/script.js`. If you refactor the bootstrap, keep the global assignment.
