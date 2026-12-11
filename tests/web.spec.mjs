// The web copy (docs/beta, what GitHub Pages serves) in a real Chromium at phone width: serve it from a
// github.io address, answer Sleeper's API from the invented fixture, sync, reload. Fails on sideways
// scrolling, page errors, or any call to a host other than Sleeper and the page's own scripts.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/sleeper_api.json'), 'utf8'));
const SITE = 'https://nmatotek.github.io/Neuron/beta/';
const SLEEPER = 'https://api.sleeper.app/v1';

test('web copy syncs Sleeper with no sign-in and keeps it after a reload (phone width)', async ({ page }, info) => {
  const errors = [], calls = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', route => {
    const url = route.request().url();
    calls.push(url);
    if (url === SITE || url === SITE + 'index.html') return route.fulfill({ contentType: 'text/html', body: readFileSync(path.join(ROOT, 'docs/beta/index.html')) });
    if (url === SITE + 'neuron_ext.js') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(path.join(ROOT, 'docs/beta/neuron_ext.js')) });
    if (url.startsWith(SLEEPER)) {
      const p = url.slice(SLEEPER.length);
      return route.fulfill({ status: p in API ? 200 : 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(p in API ? API[p] : null) });
    }
    return route.continue();
  });
  const shot = n => page.screenshot({ path: info.outputPath(`web-${n}.png`), fullPage: true });
  const fantasy = () => page.evaluate(() => goTo('fantasy', true));

  await page.goto(SITE);
  await fantasy();
  const F = page.locator('#pg-fantasy');
  await expect(F.locator('[data-fb-setup]')).toBeVisible();
  await expect(F.locator('a[href^="https://claude.ai/"]')).toHaveCount(0);
  await shot('setup');
  await F.locator('#fbUser').fill('test_user');
  await F.locator('#fbUser').press('Enter');
  await F.locator('#fbPull').click();
  await expect(F).toContainText('SLEEPER · WEEK 14', { timeout: 15000 });
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw, 'synced page is wider than the screen').toBeLessThanOrEqual(iw + 1);
  await shot('synced');

  await page.reload();
  await fantasy();
  await expect(F).toContainText('SLEEPER · WEEK 14');
  const other = calls.filter(u => !u.startsWith(SITE) && !u.startsWith(SLEEPER + '/') && !/^https:\/\/(cdnjs\.cloudflare\.com|fonts\.(googleapis|gstatic)\.com)\//.test(u));
  expect(other, 'unexpected hosts').toEqual([]);
  expect(errors, errors.join('\n')).toEqual([]);
});
