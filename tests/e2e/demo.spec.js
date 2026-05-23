// Demo-recording specs. Not part of CI by default — run with:
//   PHOLANI_RECORD_DEMOS=1 npx playwright test tests/e2e/demo.spec.js
import { test, expect } from "@playwright/test";

test.skip(
  !process.env.PHOLANI_RECORD_DEMOS,
  "set PHOLANI_RECORD_DEMOS=1 to record",
);

test.use({ video: "on", viewport: { width: 1280, height: 800 } });

async function pause(page, ms) {
  await page.waitForTimeout(ms);
}

async function setEditor(page, code) {
  await page.waitForFunction(
    () => window.__pholaniIDE && window.__pholaniIDE.editor,
  );
  await page.evaluate((src) => window.__pholaniIDE.editor.setValue(src), code);
}

test("demo: hello world", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".status-text")).toContainText(/Ready/i);
  await pause(page, 800);
  await setEditor(
    page,
    "program Hello;\nbegin\n  writeln('Hello from Pholani!');\n  writeln('Pascal lives.');\nend.",
  );
  await pause(page, 800);
  await page.locator("#runBtn").click();
  await expect(page.locator("#programOutput")).toContainText(
    "Hello from Pholani",
    { timeout: 10_000 },
  );
  await pause(page, 1500);
});

test("demo: readln program", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".status-text")).toContainText(/Ready/i);
  await pause(page, 600);
  await setEditor(
    page,
    "program Greet;\nvar name: string;\nbegin\n  readln(name);\n  writeln('Hi ', name, '!');\nend.",
  );
  await pause(page, 600);
  await page.locator("#stdinInput").fill("Thando\n");
  await pause(page, 600);
  await page.locator("#runBtn").click();
  await expect(page.locator("#programOutput")).toContainText(/got: Thando/);
  await pause(page, 1500);
});
