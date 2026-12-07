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

const dramatic = [
  {
    word: 'dramatic',
    phonetic: '/drəˈmætɪk/',
    phonetics: [{ text: '/drəˈmætɪk/', audio: '' }],
    meanings: [
      {
        partOfSpeech: 'adjective',
        definitions: [{ definition: 'Sudden, large and easy to notice.', example: 'A dramatic change.' }],
        synonyms: ['striking'],
      },
    ],
  },
];

test('tap a word in the current line opens the dictionary, pausing then resuming', async ({ page }) => {
  let calls = 0;
  await page.route('https://api.dictionaryapi.dev/**', (route) => {
    calls++;
    return route.fulfill({ json: dramatic });
  });
  await openLyrics(page);
  // Q9: first tap plays the line, second tap (on a word) looks it up.
  await line(page, 0).click();
  await expect(line(page, 0)).toHaveAttribute('aria-current', 'true');
  await line(page, 0).getByRole('button', { name: 'dramatic.' }).click();

  const sheet = page.getByRole('dialog');
  await expect(sheet.getByRole('heading', { name: 'dramatic' })).toBeVisible();
  await expect(sheet.getByText('/drəˈmætɪk/')).toBeVisible();
  await expect(sheet.getByText('Sudden, large and easy to notice.')).toBeVisible();
  await expect(sheet.getByText('Đồng nghĩa:')).toBeVisible();
  await expect(sheet.locator('.in-podcast .pw.on')).toHaveText('dramatic.');
  await expect(page.getByRole('button', { name: 'Phát', exact: true })).toBeAttached(); // paused (Q2)

  await sheet.getByRole('button', { name: 'Xong' }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible(); // resumed

  // Offline: the cached word still shows.
  await page.unroute('https://api.dictionaryapi.dev/**');
  await page.route('https://api.dictionaryapi.dev/**', (route) => route.abort('internetdisconnected'));
  await page.getByRole('button', { name: 'Tạm dừng' }).click(); // paused, line 1 stays current
  await line(page, 0).getByRole('button', { name: 'dramatic.' }).click();
  await expect(sheet.getByText('Sudden, large and easy to notice.')).toBeVisible();
  expect(calls).toBe(1);

  // A word never looked up, offline → hint to use iOS "Tra cứu".
  await sheet.getByRole('button', { name: 'Xong' }).click();
  await line(page, 0).getByRole('button', { name: 'think' }).click();
  await expect(sheet.getByText(/Không có mạng/)).toBeVisible();
});

test('dictionary has English / Vietnamese tabs and always opens on English', async ({ page }) => {
  await page.route('https://api.dictionaryapi.dev/**', (route) => route.fulfill({ json: dramatic }));
  await openLyrics(page);
  await line(page, 0).click();
  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  const word = line(page, 0).getByRole('button', { name: 'dramatic.' });
  const sheet = page.getByRole('dialog');
  await word.click();
  await expect(sheet.getByRole('tab', { name: 'Tiếng Anh' })).toHaveAttribute('aria-selected', 'true');
  await expect(sheet.getByText('Sudden, large and easy to notice.')).toBeVisible();

  await sheet.getByRole('tab', { name: 'Tiếng Việt' }).click();
  await expect(sheet.getByText('Tính từ')).toBeVisible();
  await expect(sheet.getByText(/^Kịch, như kịch/)).toBeVisible();
  await expect(sheet.getByText('Sudden, large and easy to notice.')).toBeHidden();
  await expect(sheet.locator('.in-podcast .pw.on')).toHaveText('dramatic.'); // shared part stays

  // Reopening always starts on English.
  await sheet.getByRole('button', { name: 'Xong' }).click();
  await word.click();
  await expect(sheet.getByRole('tab', { name: 'Tiếng Anh' })).toHaveAttribute('aria-selected', 'true'); // Q10

  // Offline before the data was cached → clear message.
  await sheet.getByRole('button', { name: 'Xong' }).click();
  await page.route('**/dict-vi/**', (route) => route.abort('internetdisconnected'));
  await line(page, 0).getByRole('button', { name: 'think' }).click();
  await sheet.getByRole('tab', { name: 'Tiếng Việt' }).click();
  await expect(sheet.getByText(/Chưa tải xong từ điển tiếng Việt/)).toBeVisible();
});

test('the speaker button reads the word with an English voice', async ({ page }) => {
  await page.addInitScript(() => {
    const spoken: { text: string; lang: string }[] = [];
    (window as any).__spoken = spoken;
    const fake = {
      speaking: false,
      pending: false,
      cancel() {},
      getVoices: () => [
        { lang: 'vi-VN', localService: true, default: true, name: 'Linh' },
        { lang: 'en-US', localService: true, default: false, name: 'Samantha' },
      ],
      speak(u: SpeechSynthesisUtterance) {
        spoken.push({ text: u.text, lang: u.lang });
      },
    };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
    (window as any).SpeechSynthesisUtterance = class {
      text: string; lang = ''; rate = 1; voice: unknown = null;
      constructor(t: string) { this.text = t; }
    };
  });
  await page.route('https://api.dictionaryapi.dev/**', (route) => route.abort('internetdisconnected')); // works offline too
  await openLyrics(page);
  await line(page, 0).click();
  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await line(page, 0).getByRole('button', { name: 'dramatic.' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Nghe phát âm' }).click();
  expect(await page.evaluate(() => (window as any).__spoken)).toEqual([{ text: 'dramatic', lang: 'en-US' }]);
});

test('a word the dictionary does not know shows a clear message', async ({ page }) => {
  await page.route('https://api.dictionaryapi.dev/**', (route) =>
    route.fulfill({ status: 404, json: { title: 'No Definitions Found' } }),
  );
  await openLyrics(page);
  await line(page, 0).click();
  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await line(page, 0).getByRole('button', { name: 'Most' }).click();
  await expect(page.getByRole('dialog').getByText(/Từ điển không có từ “most”/)).toBeVisible();
});

test('previous / next episode buttons switch episodes and keep playing', async ({ page }) => {
  await page.goto('./');
  await page.locator('input[type=file]').setInputFiles([
    { name: 'Lesson 1a.wav', mimeType: 'audio/wav', buffer: silentWav(40) },
    { name: 'Lesson 1b.wav', mimeType: 'audio/wav', buffer: silentWav(40) },
    { name: 'Lesson 1a.json', mimeType: 'application/json', buffer: transcript },
  ]);
  await page.locator('a.ep', { hasText: 'Lesson 1a' }).click();
  const prev = page.getByRole('button', { name: 'Tập trước' });
  const next = page.getByRole('button', { name: 'Tập sau' });
  await expect(page.locator('.np-title')).toHaveText('Lesson 1a');
  await expect(prev).toBeDisabled();

  await page.getByRole('button', { name: 'Phát', exact: true }).click();
  await next.click();
  await expect(page.locator('.np-title')).toHaveText('Lesson 1b');
  await expect(page).toHaveURL(/id=lesson%201b/);
  await expect(next).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible();

  // Same buttons on the lyrics screen.
  await prev.click();
  await expect(page.locator('.np-title')).toHaveText('Lesson 1a');
  await page.getByText('Mở toàn màn hình').click();
  await expect(page.locator('.lines .line')).toHaveCount(5);
  await page.getByRole('button', { name: 'Tập sau' }).click();
  await expect(page.locator('.lyrics-heading h1')).toHaveText('Lesson 1b');
  await expect(page.getByText(/chưa có phụ đề/)).toBeVisible();
});

test('previous restarts the episode first; previous / next start episodes from the beginning', async ({ page }) => {
  await page.goto('./');
  await page.locator('input[type=file]').setInputFiles([
    { name: 'Lesson 1a.wav', mimeType: 'audio/wav', buffer: silentWav(40) },
    { name: 'Lesson 1b.wav', mimeType: 'audio/wav', buffer: silentWav(40) },
  ]);
  await page.locator('a.ep', { hasText: 'Lesson 1a' }).click();
  const prev = page.getByRole('button', { name: 'Tập trước' });
  const next = page.getByRole('button', { name: 'Tập sau' });
  const elapsed = page.locator('.seek-times span').first();
  const fwd = page.getByRole('button', { name: 'Tới 15 giây' });

  await page.getByRole('button', { name: 'Phát', exact: true }).click();
  await fwd.click(); // 1a is now at ~0:15 and that position is saved
  await expect(prev).toBeEnabled(); // first episode: previous restarts it
  await next.click();
  await expect(page.locator('.np-title')).toHaveText('Lesson 1b');
  await expect(elapsed).toHaveText(/^0:0[0-2]$/); // next starts from the beginning

  await fwd.click();
  await expect(elapsed).toHaveText(/^0:1/);
  await prev.click(); // past the first seconds: restart this episode
  await expect(page.locator('.np-title')).toHaveText('Lesson 1b');
  await expect(elapsed).toHaveText(/^0:0[0-2]$/);
  await prev.click(); // near the start: previous episode, from its beginning (not 0:15)
  await expect(page.locator('.np-title')).toHaveText('Lesson 1a');
  await expect(elapsed).toHaveText(/^0:0[0-2]$/);
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible();
});

test('save words, find them and delete', async ({ page }) => {
  await page.route('https://api.dictionaryapi.dev/**', (route) => route.fulfill({ json: dramatic }));
  await openLyrics(page);
  const sheet = page.getByRole('dialog');
  for (const [i, w] of [[0, 'dramatic.'], [1, 'imagine']] as const) {
    await line(page, i).click();
    await page.getByRole('button', { name: 'Tạm dừng' }).click();
    await line(page, i).getByRole('button', { name: w }).click();
    await expect(sheet.getByText('Sudden, large and easy to notice.')).toBeVisible();
    await sheet.getByRole('button', { name: 'Lưu từ' }).click();
    await expect(sheet.getByRole('button', { name: 'Bỏ lưu từ' })).toHaveAttribute('aria-pressed', 'true');
    await sheet.getByRole('button', { name: 'Xong' }).click();
  }

  await page.goto('./#/saved');
  await expect(page.getByText('2 từ')).toBeVisible();
  const items = page.locator('.saved-item');
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText('imagine'); // newest first
  await expect(items.last()).toContainText('Most of us think change has to be dramatic.');

  await page.getByPlaceholder('Tìm từ').fill('DRAM');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('/drəˈmætɪk/');

  // no "replay the sentence" button: it breaks once the episode is deleted
  await expect(page.getByRole('button', { name: /Nghe lại câu/ })).toHaveCount(0);

  // tapping the word reopens the dictionary with the saved sentence
  await items.first().locator('.saved-main').click();
  await expect(sheet.getByRole('heading', { name: 'dramatic' })).toBeVisible();
  await expect(sheet.locator('.in-podcast .pw.on')).toHaveText('dramatic.');
  await sheet.getByRole('button', { name: 'Xong' }).click();

  await page.getByPlaceholder('Tìm từ').fill('');
  await page.getByRole('button', { name: 'Sửa' }).click();
  await page.getByRole('button', { name: 'Xoá imagine' }).click();
  await expect(items).toHaveCount(1);
  await expect(page.getByText('1 từ')).toBeVisible();
});

test('choose a phrase, write its meaning, find it in saved words', async ({ page }) => {
  await page.route('https://api.dictionaryapi.dev/**', (route) =>
    route.request().url().includes('%20')
      ? route.fulfill({ status: 404, json: { title: 'No Definitions Found' } })
      : route.fulfill({ json: dramatic }),
  );
  await openLyrics(page);
  await line(page, 0).click();
  await page.getByRole('button', { name: 'Tạm dừng' }).click();
  await line(page, 0).getByRole('button', { name: 'dramatic.' }).click();
  const sheet = page.getByRole('dialog');
  const pick = sheet.locator('.in-podcast');

  // grow to "to be dramatic", then shrink back to "be dramatic" and grow again
  await pick.getByRole('button', { name: 'be', exact: true }).click();
  await pick.getByRole('button', { name: 'to', exact: true }).click();
  await expect(pick.locator('.pw.on')).toHaveText(['to', 'be', 'dramatic.']);
  await expect(sheet.getByRole('heading', { name: 'to be dramatic' })).toBeVisible();
  await expect(sheet.getByText('Từ điển không có từ “to be dramatic”')).toBeVisible();

  // writing a meaning saves the phrase
  await sheet.getByPlaceholder('Tự ghi nghĩa').fill('phải thật lớn lao');
  await expect(sheet.getByRole('button', { name: 'Bỏ lưu từ' })).toBeVisible();
  await sheet.getByRole('button', { name: 'Xong' }).click();

  await page.goto('./#/saved');
  const item = page.locator('.saved-item');
  await expect(item).toHaveCount(1);
  await expect(item).toContainText('to be dramatic');
  await expect(item.locator('.saved-tag')).toHaveText('Cụm');
  await expect(item.locator('.saved-note')).toHaveText('phải thật lớn lao');
  await expect(item.locator('mark')).toHaveText(['to', 'be', 'dramatic.']);
  await page.getByPlaceholder('Tìm từ').fill('lon lao'); // search the meaning, accents optional
  await expect(item).toHaveCount(1);

  // reopening shows the phrase and its meaning; edits are kept
  await item.locator('.saved-main').click();
  await expect(pick.locator('.pw.on')).toHaveText(['to', 'be', 'dramatic.']);
  await expect(sheet.getByPlaceholder('Tự ghi nghĩa')).toHaveValue('phải thật lớn lao');
  await sheet.getByPlaceholder('Tự ghi nghĩa').fill('cần thay đổi lớn');
  await sheet.getByRole('button', { name: 'Xong' }).click();
  await page.getByPlaceholder('Tìm từ').fill('');
  await expect(item.locator('.saved-note')).toHaveText('cần thay đổi lớn');
});

test('full flow: import, listen, look up, save, settings, delete', async ({ page }) => {
  await page.route('https://api.dictionaryapi.dev/**', (route) => route.fulfill({ json: dramatic }));
  await openLyrics(page);

  // listen: tap a line, it plays; pause
  await line(page, 0).click();
  await expect(page.getByRole('button', { name: 'Tạm dừng' })).toBeVisible();
  await page.getByRole('button', { name: 'Tạm dừng' }).click();

  // look up and save; the Done button stays visible without scrolling
  await line(page, 0).getByRole('button', { name: 'dramatic.' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByRole('button', { name: 'Lưu từ' }).click();
  await expect(sheet.getByRole('button', { name: 'Xong' })).toBeInViewport();

  // swipe the sheet down to close it
  await sheet.locator('.sheet-grip').evaluate((el) => {
    // WebKit on desktop has no Touch constructor: a plain event carrying `touches` is enough here.
    const fire = (type: string, y: number) => {
      const e = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperty(e, 'touches', { value: type === 'touchend' ? [] : [{ clientX: 180, clientY: y }] });
      el.dispatchEvent(e);
    };
    fire('touchstart', 150);
    fire('touchmove', 250);
    fire('touchmove', 400);
    fire('touchend', 400);
  });
  await expect(sheet).toBeHidden();

  // library → settings shows the counts
  await page.goto('./#/');
  await expect(page.getByRole('link', { name: /Từ đã lưu/ })).toContainText('1 từ');
  await page.getByRole('link', { name: 'Cài đặt' }).click();
  await expect(page.getByRole('heading', { name: 'Cài đặt' })).toBeVisible();
  await expect(page.locator('.settings-row', { hasText: 'Audio (1 tập)' })).toBeVisible();
  await expect(page.locator('.settings-row', { hasText: 'Từ đã lưu' }).locator('.value')).toHaveText('1');
  await expect(page.locator('.settings-row', { hasText: 'Từ đã tra' }).locator('.value')).toHaveText('1');

  // delete the episode: the saved word and its sentence stay
  await page.getByRole('link', { name: 'Thư viện' }).click();
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /Xoá tập/ }).click({ force: true });
  await expect(page.locator('a.ep')).toHaveCount(0);
  await page.getByRole('link', { name: /Từ đã lưu/ }).click();
  await expect(page.locator('.saved-item')).toContainText('Most of us think change has to be dramatic.');
});
