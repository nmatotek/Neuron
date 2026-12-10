// Layout check in a real browser (runs in CI with Playwright's Chromium): every edition at iPhone width and
// desktop width, empty and with sample data. Fails on sideways scrolling or any page error. Saves screenshots.
import { test, expect } from '@playwright/test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SIZES = { phone: { width: 390, height: 844 }, desktop: { width: 1280, height: 800 } };
const EDITIONS = { full: ['cards', 'money', 'time', 'health', 'proj', 'research', 'fantasy'], cards: ['cards', 'research'], fantasy: ['fantasy'] };

async function noSideways(page, where) {
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, `${where}: page is wider than the screen`).toBeLessThanOrEqual(iw + 1);
}
async function wizard(page, name) {
  await page.fill('#wzName', name); await page.click('[data-wz-next]'); await page.click('[data-wz-next]'); await page.click('[data-wz-done]');
}

for (const [ed, tabs] of Object.entries(EDITIONS)) for (const [size, vp] of Object.entries(SIZES)) {
  test(`${ed} at ${size} width`, async ({ page }, info) => {
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push(m.text()); });
    await page.setViewportSize(vp);
    const shot = async n => page.screenshot({ path: info.outputPath(`${ed}-${size}-${n}.png`), fullPage: true });

    // shareable page, then the preview with sample data
    await page.goto('file://' + path.join(ROOT, 'dist', `neuron-${ed}.html`));
    await expect(page.locator('[data-make-it-mine]')).toBeVisible();
    await noSideways(page, 'landing'); await shot('landing');
    await page.click('[data-preview]'); await wizard(page, 'Preview');
    for (const id of tabs) {
      await page.click(`#nav [data-go="${id}"]`);
      await expect(page.locator(`[data-page="${id}"]`)).toBeVisible();
      await noSideways(page, `${id} with sample data`); await shot(`sample-${id}`);
    }

    // a personal copy with no data (outside Claude it saves on the device)
    await page.goto('file://' + path.join(ROOT, 'dist', `neuron-${ed}-live.html`));
    await wizard(page, 'Empty');
    for (const id of tabs) {
      await page.click(`#nav [data-go="${id}"]`);
      await expect(page.locator(`[data-page="${id}"]`)).toBeVisible();
      await noSideways(page, `${id} empty`); await shot(`empty-${id}`);
    }
    expect(errors, errors.join('\n')).toEqual([]);
  });
}
