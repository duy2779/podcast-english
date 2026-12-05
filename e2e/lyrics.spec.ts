import { test as base, expect, webkit, type Page } from '@playwright/test';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fakeAudio } from './fake-audio';

// Playwright's normal WebKit contexts are private, and private WebKit cannot store
// Blobs (our audio) in IndexedDB. A persistent profile behaves like Safari.
const test = base.extend<{ page: Page }>({
  page: async ({ contextOptions, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL }, use) => {
    const dir = mkdtempSync(join(tmpdir(), 'pe-e2e-'));
    const ctx = await webkit.launchPersistentContext(dir, {
      ...contextOptions, viewport, userAgent, deviceScaleFactor, isMobile, hasTouch, baseURL,
      serviceWorkers: 'block',
    });
    await ctx.addInitScript(fakeAudio, 40);
    await use(ctx.pages()[0] ?? (await ctx.newPage()));
    await ctx.close();
    rmSync(dir, { recursive: true, force: true });
  },
});

const transcript = readFileSync('samples/sample.json');

/** A silent mono WAV, long enough to cover the sample transcript (lines end at 34 s). */
function silentWav(seconds: number): Buffer {
  const rate = 8000;
  const data = rate * seconds * 2;
  const b = Buffer.alloc(44 + data);
  b.write('RIFF', 0); b.writeUInt32LE(36 + data, 4); b.write('WAVE', 8);
  b.write('fmt ', 12); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * 2, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34);
  b.write('data', 36); b.writeUInt32LE(data, 40);
  return b;
}

async function openLyrics(page: Page) {
  await page.goto('./');
  await page.locator('input[type=file]').setInputFiles([
    { name: 'E2E lesson.wav', mimeType: 'audio/wav', buffer: silentWav(40) },
    { name: 'E2E lesson.json', mimeType: 'application/json', buffer: transcript },
  ]);
  await page.locator('a.ep').first().click();
  await page.getByText('Mở toàn màn hình').click();
  await expect(page.locator('.lines .line')).toHaveCount(5);
}

const line = (page: Page, i: number) => page.locator('.lines .line').nth(i);

test('tap a line plays from it and highlights it', async ({ page }) => {
  await openLyrics(page);
  await line(page, 2).click();
  await expect(line(page, 2)).toHaveAttribute('aria-current', 'true');
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible();
  await expect(line(page, 2).locator('.w.now')).toHaveCount(1);
});

test('repeat keeps playing the same line', async ({ page }) => {
  await openLyrics(page);
  await line(page, 2).click(); // 21.6–25.4 s
  const repeat = page.getByRole('button', { name: 'Lặp lại câu hiện tại' });
  await repeat.click();
  await expect(repeat).toHaveAttribute('aria-pressed', 'true');
  // Past the end of the line (and its next line at 26 s): still on line 3.
  await page.waitForTimeout(6000);
  await expect(line(page, 2)).toHaveAttribute('aria-current', 'true');
  // Turn off: playback moves on to the next line.
  await repeat.click();
  await expect(repeat).toHaveAttribute('aria-pressed', 'false');
  await expect(line(page, 3)).toHaveAttribute('aria-current', 'true', { timeout: 8000 });
});

test('font size changes and is remembered', async ({ page }) => {
  await openLyrics(page);
  const size = () => line(page, 0).locator('.line-text').evaluate((el) => getComputedStyle(el).fontSize);
  expect(await size()).toBe('26px');
  await page.getByRole('button', { name: 'Cỡ chữ' }).click();
  await page.getByRole('button', { name: 'Chữ to hơn' }).click();
  await page.getByRole('button', { name: 'Chữ to hơn' }).click();
  expect(await size()).toBe('30px');
  await page.reload();
  await expect(page.locator('.lines .line')).toHaveCount(5);
  expect(await size()).toBe('30px');
});

test('manual scroll shows "back to current line"', async ({ page }) => {
  await openLyrics(page);
  // A finger drag (touchmove) pauses auto-scroll. Mouse wheel is not available in mobile WebKit.
  await page.evaluate(() => {
    scrollBy(0, 200);
    dispatchEvent(new Event('touchmove'));
  });
  const back = page.getByRole('button', { name: /Về đoạn đang phát/ });
  await expect(back).toBeVisible();
  await back.click();
  await expect(back).toBeHidden();
});
