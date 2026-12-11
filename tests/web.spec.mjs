// The web copy (docs/beta, what GitHub Pages serves) in real browsers at phone width: Chromium, and
// WebKit set up as an iPhone (Safari's engine). The page is served from its github.io address.
// 1. Sleeper's API answered from the invented fixture: sync, reload. Fails on sideways scrolling,
//    page errors, or any call to a host other than Sleeper and the page's own scripts.
// 2. Live (CI, LIVE_SLEEPER=1): the page calls the real Sleeper from the github.io address, so the
//    browser's own cross-site check runs for real. It looks up a random name that can't exist.
import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const API = JSON.parse(readFileSync(path.join(ROOT, 'tests/fixtures/sleeper_api.json'), 'utf8'));
const SITE = 'https://nmatotek.github.io/Neuron/beta/';
const SLEEPER = 'https://api.sleeper.app/v1';
const servePage = route => {
  const url = route.request().url();
  if (url === SITE || url === SITE + 'index.html') return route.fulfill({ contentType: 'text/html', body: readFileSync(path.join(ROOT, 'docs/beta/index.html')) }), true;
  if (url === SITE + 'neuron_ext.js') return route.fulfill({ contentType: 'text/javascript', body: readFileSync(path.join(ROOT, 'docs/beta/neuron_ext.js')) }), true;
  return false;
};
const watchErrors = (page, errors) => {
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts\.g|ERR_|Failed to load resource/.test(m.text())) errors.push(m.text()); });
};

test('web copy syncs Sleeper with no sign-in and keeps it after a reload (phone width)', async ({ page }, info) => {
  const errors = [], calls = [];
  watchErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', route => {
    const url = route.request().url();
    calls.push(url);
    if (servePage(route)) return;
    if (url.startsWith(SLEEPER)) {
      const p = url.slice(SLEEPER.length);
      return route.fulfill({ status: p in API ? 200 : 404, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(p in API ? API[p] : null) });
    }
    return route.continue();
  });
  const shot = n => page.screenshot({ path: info.outputPath(`web-${info.project.name}-${n}.png`), fullPage: true });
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

test('live: the page reaches the real Sleeper from its github.io address', async ({ page }) => {
  test.skip(process.env.LIVE_SLEEPER !== '1', 'live check runs in CI');
  const errors = [];
  watchErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', route => { if (!servePage(route)) route.continue(); });
  await page.goto(SITE);
  await page.evaluate(() => goTo('fantasy', true));
  const F = page.locator('#pg-fantasy');
  const nobody = 'nrn' + Math.random().toString(36).slice(2, 12) + 'x';
  await F.locator('#fbUser').fill(nobody);
  await F.locator('#fbUser').press('Enter');
  await F.locator('#fbPull').click();
  // "No Sleeper user named …" can only appear if the browser let the page read Sleeper's answer.
  await expect(page.locator('#fbStatus')).toContainText('No Sleeper user named ' + nobody, { timeout: 20000 });
  expect(errors, errors.join('\n')).toEqual([]);
});

// 3. Real leagues in the browser (CI only, REAL_LEAGUES=1): the owner's own with the SLEEPER_USERNAME
// secret, otherwise a public account (tests/live_seed.mjs). Runs in its own CI step with its output
// kept off the uploaded results, takes no screenshots, and never passes the username or page text to
// anything Playwright logs: failures say only what broke.
test('real leagues: sync in the browser shows every league and keeps it after a reload', async ({ page }) => {
  test.skip(process.env.LIVE_SLEEPER !== '1' || process.env.REAL_LEAGUES !== '1', 'real-league check runs in its own CI step');
  const { findRealUser } = await import('./live_seed.mjs');
  const who = await findRealUser().catch(() => null);
  expect(!!who, 'could not find a Sleeper account with leagues this season').toBe(true);
  const errors = [];
  watchErrors(page, errors);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', route => { if (!servePage(route)) route.continue(); });
  await page.goto(SITE);
  await page.evaluate(() => goTo('fantasy', true));
  await page.evaluate(u => { const f = document.querySelector('#pg-fantasy #fbUser'); f.value = u; f.form.requestSubmit(); }, who.username);
  await page.locator('#pg-fantasy #fbPull').click();
  const synced = () => {
    const d = JSON.parse(localStorage.getItem('neuron-local-db') || '{}');
    const n = d.fantasy && d.fantasy.sleeper && d.fantasy.sleeper.leagues && d.fantasy.sleeper.leagues.length;
    return n > 0 && /SLEEPER · WEEK/.test(document.querySelector('#pg-fantasy').textContent) ? n : 0;
  };
  const ok = await page.waitForFunction(synced, null, { timeout: 60000 }).then(() => true, () => false);
  expect(ok, 'the leagues did not appear after Sync').toBe(true);
  const n = await page.evaluate(synced);
  const { sw, iw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
  expect(sw <= iw + 1, 'the synced page is wider than the screen').toBe(true);
  await page.reload();
  await page.evaluate(() => goTo('fantasy', true));
  expect(await page.evaluate(synced) === n, 'the leagues were gone after a reload').toBe(true);
  expect(errors.length, 'the page logged errors').toBe(0);
  console.log(`# real leagues in the browser (${who.source}): ${n} shown, kept after a reload, fits the screen`);
});
