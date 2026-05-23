import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { config } from "../config/index.js";
import { compileCache, fpcCheckCache } from "./cache.js";
import { sha256 } from "../lib/sha.js";
import { assertSafeFilename } from "../lib/safeFilename.js";
import { resolveInside } from "../lib/safePath.js";

const execFileP = promisify(execFile);

function runWithStdin(file, args, { cwd, timeout, input = "", maxBuffer }) {
  return new Promise((resolve) => {
    const child = spawn(file, args, { cwd });
    let stdout = "";
    let stderr = "";
    let killed = false;
    let truncated = false;

    const timer = setTimeout(() => {
      killed = true;
      child.kill("SIGKILL");
    }, timeout);

    const cap = (buf, chunk) => {
      if (buf.length >= maxBuffer) {
        truncated = true;
        return buf;
      }
      const room = maxBuffer - buf.length;
      return buf + chunk.toString("utf8").slice(0, room);
    };

    child.stdout.on("data", (c) => {
      stdout = cap(stdout, c);
    });
    child.stderr.on("data", (c) => {
      stderr = cap(stderr, c);
    });

    child.on("error", (err) => {
      clearTimeout(timer);
      resolve({
        stdout,
        stderr: stderr || err.message,
        killed: false,
        error: err,
      });
    });

    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, killed, exitCode: code, truncated });
    });

    if (input) child.stdin.write(input);
    child.stdin.end();
  });
}

const COMPILE_ROOT = path.resolve(config.PHOLANI_TEMP_DIR, "compile");

async function ensureDir(dir) {
  await fs.mkdir(dir, { recursive: true });
}

export async function checkFpc() {
  const cached = fpcCheckCache.get("installed");
  if (cached) return cached;
  try {
    const { stdout } = await execFileP(config.PHOLANI_FPC_BIN, ["-h"], {
      timeout: 5000,
    });
    const result = {
      installed: true,
      message: "Free Pascal Compiler is available",
      version: stdout.split("\n")[0] ?? "",
    };
    fpcCheckCache.set("installed", result);
    return result;
  } catch {
    const result = {
      installed: false,
      message: `Free Pascal Compiler not found. Install it: brew install fpc (macOS) or apt install fpc (Linux).`,
    };
    fpcCheckCache.set("installed", result);
    return result;
  }
}

function clampOutput(s) {
  if (!s) return "";
  const limit = config.PHOLANI_RUN_OUTPUT_BYTES;
  return s.length > limit
    ? `${s.slice(0, limit)}\n…[output truncated at ${limit} bytes]`
    : s;
}

export async function compileAndRun({ code, filename, stdin = "" }) {
  assertSafeFilename(filename);

  const cacheKey = sha256(`${filename}::${code}::${stdin}`);
  const cached = compileCache.get(cacheKey);
  if (cached) return { ...cached, cached: true };

  await ensureDir(COMPILE_ROOT);
  const workDir = path.join(COMPILE_ROOT, randomUUID());
  await fs.mkdir(workDir, { recursive: true });

  const pasFile = resolveInside(workDir, filename);
  const exeFile = pasFile.replace(/\.pas$/, "");

  try {
    await fs.writeFile(pasFile, code, "utf8");

    let compileResult;
    try {
      compileResult = await execFileP(
        config.PHOLANI_FPC_BIN,
        [`-o${exeFile}`, pasFile],
        { cwd: workDir, timeout: config.PHOLANI_COMPILE_TIMEOUT_MS },
      );
    } catch (compileErr) {
      const payload = {
        success: false,
        output: "",
        error: clampOutput(
          compileErr.stdout || compileErr.stderr || compileErr.message,
        ),
        compilationOutput: clampOutput(
          compileErr.stdout || compileErr.stderr || compileErr.message,
        ),
        cached: false,
      };
      return payload;
    }

    try {
      await fs.access(exeFile);
    } catch {
      return {
        success: false,
        output: "",
        error: "Compiler reported success but produced no executable.",
        compilationOutput: clampOutput(
          compileResult.stderr || compileResult.stdout || "",
        ),
        cached: false,
      };
    }

    const runResult = await runWithStdin(exeFile, [], {
      cwd: workDir,
      timeout: config.PHOLANI_RUN_TIMEOUT_MS,
      input: stdin,
      maxBuffer: config.PHOLANI_RUN_OUTPUT_BYTES,
    });
    const errorMsg = runResult.killed
      ? `Program execution timed out (${config.PHOLANI_RUN_TIMEOUT_MS} ms). Infinite loop?`
      : clampOutput(runResult.stderr);
    const payload = {
      success: true,
      output: clampOutput(runResult.stdout),
      error: errorMsg,
      compilationOutput: clampOutput(
        compileResult.stderr || "Compilation successful!",
      ),
      cached: false,
    };
    if (!runResult.killed && !runResult.error) {
      compileCache.set(cacheKey, payload);
    }
    return payload;
  } finally {
    fs.rm(workDir, { recursive: true, force: true }).catch(() => {});
  }
}
