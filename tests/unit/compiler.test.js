import { beforeAll, beforeEach, describe, it, expect } from "vitest";
import path from "node:path";
import os from "node:os";
import fs from "node:fs/promises";

let compiler;
let cacheMod;

beforeAll(async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "pholani-unit-"));
  process.env.PHOLANI_TEMP_DIR = dir;
  process.env.PHOLANI_FPC_BIN = path.resolve("tests/fixtures/fake-fpc.sh");
  process.env.PHOLANI_RUN_TIMEOUT_MS = "3000";
  compiler = await import("../../src/services/compiler.js");
  cacheMod = await import("../../src/services/cache.js");
});

beforeEach(() => cacheMod.resetAllCaches());

describe("compileAndRun", () => {
  it("caches on second identical call", async () => {
    const args = {
      code: "program C; begin writeln('cached'); end.",
      filename: "c.pas",
      stdin: "",
    };
    const first = await compiler.compileAndRun(args);
    const second = await compiler.compileAndRun(args);
    expect(first.cached).toBe(false);
    expect(second.cached).toBe(true);
    expect(second.output).toContain("cached");
  });

  it("reports timeout when the program loops", async () => {
    const res = await compiler.compileAndRun({
      code: "program L; { LOOP_FOREVER } begin writeln('first'); end.",
      filename: "loop.pas",
      stdin: "",
    });
    expect(res.error).toMatch(/timed out/);
  });
});

describe("checkFpc", () => {
  it("returns installed:true with fake-fpc", async () => {
    const res = await compiler.checkFpc();
    expect(res.installed).toBe(true);
  });

  it("returns cached result on second call", async () => {
    await compiler.checkFpc();
    const second = await compiler.checkFpc();
    expect(second.installed).toBe(true);
  });
});
