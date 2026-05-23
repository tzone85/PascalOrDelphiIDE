# Contributing to Pholani

Pholani is a classroom tool — reliability and simplicity matter more than cleverness. Thanks for helping.

## Local setup

```bash
git clone <repo>
cd pholani
npm install
npx playwright install chromium   # only needed for E2E tests
```

Free Pascal is **not** required for development. The test suite ships with `tests/fixtures/fake-fpc.sh`, a bash script that imitates `fpc`'s CLI well enough to exercise the entire pipeline.

If you want the real compiler:

- macOS: `brew install fpc`
- Debian / Ubuntu: `sudo apt install fpc`
- Docker: `docker build -t pholani . && docker run -p 3000:3000 pholani`

## Run

```bash
npm start          # production-ish run on http://localhost:3000
npm run dev        # node --watch for hot restarts
```

## Tests

| Command | What it does |
| --- | --- |
| `npm test` | Vitest unit + API tests with v8 coverage. Fails if coverage drops below 80% lines / functions / statements. |
| `npm run test:unit` | Just `tests/unit/`. |
| `npm run test:api` | Just `tests/api/` (Supertest against an in-process Express app). |
| `npm run test:e2e` | Playwright: spins a real server on port 3456, drives Chromium, runs hello-world + readln + error scenarios. |
| `PHOLANI_RECORD_DEMOS=1 npm run test:e2e -- tests/e2e/demo.spec.js` | Re-records the browser demo gifs in `docs/demos/`. |

## Conventions

- **ESM only.** `"type": "module"` in `package.json`.
- **Small modules.** Files under ~150 lines, single responsibility. Move anything growing past that into `src/lib/` or `src/services/`.
- **Immutable patterns.** No `param.field = …` mutations on data crossing module boundaries.
- **Validate at the boundary.** Every route parses its body / params with Zod before calling a service.
- **Never spawn a child process with a shell.** The codebase intentionally uses only `execFile` and `spawn`.
- **Filenames are untrusted.** Always go through `assertSafeFilename` / `resolveInside`.

## Pull request checklist

- [ ] `npm test` passes locally.
- [ ] `npm run test:e2e` passes locally (uses the bundled fake fpc).
- [ ] New behaviour covered by at least one unit or API test.
- [ ] Architecture diagrams or README updated if module wiring or routes changed.
- [ ] No `console.log` left in production code.
- [ ] Security implications (input validation, child processes, FS paths) considered and noted in PR body.
