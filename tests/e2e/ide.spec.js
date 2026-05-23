import { test, expect } from '@playwright/test';

async function setEditor(page, code) {
  await page.waitForFunction(() => window.__pholaniIDE && window.__pholaniIDE.editor);
  await page.evaluate((src) => window.__pholaniIDE.editor.setValue(src), code);
}

test.describe('Pholani IDE (real browser → real server → fake fpc)', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.header h1')).toContainText('Pholani');
    await expect(page.locator('.status-text')).toContainText(/Ready/i, { timeout: 10_000 });
  });

  test('loads, compiles, and runs hello-world', async ({ page }) => {
    await setEditor(
      page,
      "program Hello; begin writeln('hi-from-browser'); end.",
    );
    await page.locator('#runBtn').click();
    await expect(page.locator('#programOutput')).toContainText('hi-from-browser', {
      timeout: 10_000,
    });
  });

  test('readln program receives stdin', async ({ page }) => {
    await setEditor(
      page,
      "program R; var s: string; begin readln(s); writeln('done'); end.",
    );
    await page.locator('#stdinInput').fill('Pholani\n');
    await page.locator('#runBtn').click();
    await expect(page.locator('#programOutput')).toContainText('got: Pholani', {
      timeout: 10_000,
    });
  });

  test('compiler errors surface to the user', async ({ page }) => {
    await setEditor(
      page,
      'program X; SYNTAX_ERROR; begin end.',
    );
    await page.locator('#runBtn').click();
    await expect(page.locator('#errorOutput')).toContainText(/Syntax error/i, {
      timeout: 10_000,
    });
  });

  test('API rejects a path-traversal filename', async ({ request }) => {
    const res = await request.post('/api/compile', {
      data: { code: "program X; begin writeln('x'); end.", filename: '../../etc/passwd' },
    });
    expect(res.status()).toBe(400);
  });
});
