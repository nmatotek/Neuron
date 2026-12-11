// Smoke tests for every edition: the shareable landing page, Make it mine, the preview, first run,
// each tab's empty state, sample data, private storage, the Money PIN, refresh and connectors.
// Run after building:  python3 tools/build.py --all && python3 tools/build.py --all --live && node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { open, fakeClaude, fakeDb, editions, tick } from './harness.mjs';

const EDS = editions();
const noErrors = p => assert.deepEqual(p.errors, [], 'the page logged errors:\n' + p.errors.join('\n'));

for (const ed of EDS) {
  test(`${ed.edition}: shareable page shows the landing and a Make it mine link`, async () => {
    const p = await open(`neuron-${ed.edition}.html`);
    assert.ok(p.$('[data-page="template"]'), 'landing page shown');
    const a = p.$('[data-make-it-mine]');
    assert.ok(a, 'Make it mine link');
    assert.match(a.href, /^https:\/\/claude\.ai\/new\?q=/);
    assert.match(decodeURIComponent(a.href), /setup-guide/);
    assert.equal(p.$('#nav').style.display, 'none', 'no tabs on the landing page');
    for (const id of ed.dendrites) assert.ok(p.text().length > 0 && p.$$('.feat > div').length === ed.dendrites.length, `lists ${id}`);
    assert.ok(p.$('#setup-guide').textContent.includes('SETUP GUIDE FOR CLAUDE'));
    assert.ok(p.$('[data-disclaimer]') || /not financial advice|estimates/i.test(p.text()), 'disclaimers on the landing page');
    noErrors(p); p.close();
  });

  test(`${ed.edition}: preview runs the first-run setup with sample data and saves nothing`, async () => {
    const p = await open(`neuron-${ed.edition}.html`);
    await p.click('[data-preview]');
    assert.ok(p.$('[data-wizard]'), 'wizard shown');
    await p.wizard('Preview Person');
    assert.equal(p.$('#who').textContent, 'PREVIEW PERSON');
    assert.ok(p.$('[data-store="demo"]'), 'says nothing is saved');
    for (const id of ed.dendrites) {
      await p.go(id);
      assert.ok(p.$(`[data-page="${id}"]`), `${id} tab renders`);
      assert.ok(p.$('[data-sample-ribbon]'), `${id} shows the sample banner`);
      assert.equal(p.$('[data-empty]'), null, `${id} has sample content, not an empty state`);
    }
    assert.equal(p.w.localStorage.length, 0, 'nothing written to the device');
    noErrors(p); p.close();
  });

  test(`${ed.edition}: a new person's own copy starts empty in every tab`, async () => {
    const c = fakeClaude();
    const p = await open(`neuron-${ed.edition}-live.html`, { claude: c });
    assert.ok(p.$('[data-wizard]'), 'first run starts with setup');
    await p.wizard('Sam');
    assert.equal(p.$('#who').textContent, 'SAM');
    assert.ok(p.$('[data-store="cloud"]'), 'saved privately');
    assert.ok(c.db.store.has('data/users/u_test/setup'), 'setup saved under the person’s private path');
    for (const k of c.db.store.keys()) assert.match(k, /^data\/users\/u_test\//, 'only private paths are written');
    for (const id of ed.dendrites) {
      await p.go(id);
      const sec = p.$(`[data-page="${id}"]`);
      assert.ok(sec, `${id} renders`);
      assert.equal(p.$('[data-sample-ribbon]'), null, `${id} has no sample banner`);
      if (id === 'money') { assert.ok(p.$('[data-pin-pad]'), 'Money asks for a PIN first'); continue; }
      if (id === 'fantasy') { assert.ok(p.$('#fxUser'), 'Fantasy asks for a Sleeper username'); continue; }
      assert.ok(p.$('[data-empty]'), `${id} shows an empty state`);
      if (p.$('[data-sample-on]')) {
        await p.click('[data-sample-on]');
        assert.ok(p.$('[data-sample-ribbon]'), `${id} sample turns on`);
        await p.click('[data-sample-off]');
        assert.ok(p.$('[data-empty]'), `${id} sample turns off again`);
      }
    }
    assert.equal([...c.db.store.keys()].filter(k => !k.endsWith('/setup')).length, 0, 'opening tabs saves nothing');
    noErrors(p); p.close();
  });

  test(`${ed.edition}: works outside Claude, saving on the device only`, async () => {
    const p = await open(`neuron-${ed.edition}-live.html`);
    await p.wizard('Dee');
    assert.ok(p.$('[data-store="device"]'));
    assert.ok(p.w.localStorage.getItem(`neuron:${ed.edition}:setup`));
    noErrors(p); p.close();
  });
}

test('full: names and entries are shown as text, never run as code', async () => {
  const c = fakeClaude();
  const p = await open('neuron-full-live.html', { claude: c });
  await p.wizard('<img src=x onerror=alert(1)>');
  assert.equal(p.$('#app img[src="x"]'), null);
  await p.go('proj');
  await p.type('#pjQ', '<b id=boom>hi</b>');
  p.$('[data-pj-quick]').dispatchEvent(new p.w.Event('submit', { cancelable: true }));
  await tick(30);
  assert.equal(p.$('#boom'), null);
  assert.ok(p.text().includes('<b id=boom>hi</b>'));
  noErrors(p); p.close();
});

test('full: data persists in private storage between visits', async () => {
  const db = fakeDb();
  let p = await open('neuron-full-live.html', { claude: fakeClaude({ db }) });
  await p.wizard('Robin');
  await p.go('proj');
  await p.type('#pjQ', 'Repaint the porch');
  p.$('[data-pj-quick]').dispatchEvent(new p.w.Event('submit', { cancelable: true }));
  await tick(30);
  p.close();
  p = await open('neuron-full-live.html', { claude: fakeClaude({ db }) });
  await tick(30);
  assert.equal(p.$('[data-wizard]'), null, 'setup isn’t asked again');
  await p.go('proj');
  assert.ok(p.text().includes('Repaint the porch'));
  const other = await open('neuron-full-live.html', { claude: fakeClaude({ db, uid: 'u_other', owner: false }) });
  assert.ok(other.$('[data-wizard]'), 'another person sees their own empty Neuron');
  noErrors(p); noErrors(other); p.close(); other.close();
});

test('full: Money PIN sets, locks, rejects a wrong PIN and unlocks', async () => {
  const db = fakeDb();
  let p = await open('neuron-full-live.html', { claude: fakeClaude({ db }) });
  await p.wizard('Kai');
  await p.go('money');
  assert.match(p.text(), /Set a PIN/);
  await p.pin('1234'); await p.click('[data-pin-key="✓"]');
  assert.match(p.text(), /Type it again/);
  await p.pin('1234'); await p.click('[data-pin-key="✓"]'); await tick(30);
  assert.equal(p.$('[data-pin-pad]'), null, 'unlocked after setting');
  assert.ok(p.$('[data-empty]'), 'Money starts empty');
  const lock = JSON.parse(db.store.get('data/users/u_test/lock').v);
  assert.ok(lock.hash && !JSON.stringify(lock).includes('1234'), 'only a salted hash is stored');
  p.close();
  p = await open('neuron-full-live.html', { claude: fakeClaude({ db }) });
  await p.go('money');
  assert.match(p.text(), /Money is locked/);
  assert.equal(p.$('[data-empty]'), null, 'nothing shows while locked');
  await p.pin('9999'); await tick(30);
  assert.match(p.text(), /Money is locked/);
  assert.match(p.$('#toast').textContent, /Wrong PIN/);
  await p.pin('1234'); await tick(40);
  assert.equal(p.$('[data-pin-pad]'), null, 'right PIN unlocks');
  noErrors(p); p.close();
});

test('full: Money payoff plan works out a debt-free date', async () => {
  const db = fakeDb();
  const p = await open('neuron-full-live.html', { claude: fakeClaude({ db }) });
  await p.wizard('Lee');
  await p.go('money');
  await p.click('[data-sample-on]').catch(() => {});
  await p.pin('2468'); await p.click('[data-pin-key="✓"]'); await p.pin('2468'); await p.click('[data-pin-key="✓"]'); await tick(30);
  await p.click('[data-mn-add]');
  await p.type('#mdN', 'Card'); await p.type('#mdB', '2000'); await p.type('#mdR', '20'); await p.type('#mdM', '60');
  await p.click('[data-md-save]'); await tick(30);
  assert.match(p.text(), /Debt-free/);
  assert.ok(p.$('[data-mn-chart]'), 'forecast chart');
  assert.ok(p.$('[data-hood]'), 'under the hood');
  assert.match(p.text(), /not financial advice/i);
  noErrors(p); p.close();
});

test('full: refresh reads Google Calendar through the person’s connector', async () => {
  const day = new Date(); day.setHours(15, 0, 0, 0);
  const c = fakeClaude({ mcp: (server, tool) => server === 'Google Calendar' && tool === 'list_events' ? { events: [{ id: 'e1', summary: 'Haircut', start: { dateTime: day.toISOString() }, end: { dateTime: new Date(+day + 36e5).toISOString() } }] } : {} });
  const p = await open('neuron-full-live.html', { claude: c });
  await p.wizard('Ari');
  await p.go('time');
  await tick(40);
  assert.ok(c.calls.mcp.some(x => x.server === 'Google Calendar' && x.tool === 'list_events'), 'calendar was read');
  assert.ok(p.text().includes('Haircut'));
  const before = c.calls.mcp.length;
  await p.click('#refreshBtn'); await tick(40);
  assert.ok(c.calls.mcp.length > before, 'refresh reads again');
  noErrors(p); p.close();
});

test('fantasy: after the username, Sync with Sleeper is one tap that opens Claude with the request', async () => {
  const c = fakeClaude();
  const p = await open('neuron-fantasy-live.html', { claude: c });
  await p.wizard('Jo');
  await p.go('fantasy');
  assert.equal(p.$('[data-fx-ask]'), null, 'no Sync link before a username');
  p.$('#fxUser').value = 'jo_test';
  p.$('#fxForm').dispatchEvent(new p.w.Event('submit', { cancelable: true }));
  await tick(40);
  const a = p.$('[data-fx-ask]');
  assert.ok(a, 'Sync with Sleeper link shown');
  assert.equal(a.tagName, 'A', 'a plain link, which Claude pages allow');
  assert.match(a.href, /^https:\/\/claude\.ai\/new\?q=/);
  const q = decodeURIComponent(a.href.split('q=')[1]);
  assert.match(q, /username is jo_test/);
  assert.match(q, /sync\/fantasy/);
  noErrors(p); p.close();
});

test('fantasy: data Claude saves to sync/fantasy shows up', async () => {
  const db = fakeDb();
  const p0 = await open('neuron-fantasy-live.html', { claude: fakeClaude({ db }) });
  await p0.wizard('Jo');
  p0.close();
  const data = { week: 15, season: '2026', pulledAt: Date.now(), user: 'jo', myScore: {}, oppScore: {},
    leagues: [{ id: 'L1', name: 'Office League', short: 'Office', teams: 2, me: 1, type: 'Redraft', slots: ['QB'],
      starters: [{ id: 'a', n: 'A. Test', pos: 'QB', tm: 'KC' }], bench: [], ir: [],
      standings: [[1, 'My Team', 'jo', 3, 1, 400], [2, 'Their Team', 'pal', 2, 2, 380]],
      opp: { rid: 2, team: 'Their Team', user: 'pal' }, oppStarters: [{ id: 'b', n: 'B. Test', pos: 'QB', tm: 'BUF' }],
      matchups: [{ a: 1, b: 2, pa: 0, pb: 0 }], lineups: { 1: ['A. Test|QB|KC'], 2: ['B. Test|QB|BUF'] } }] };
  db.store.set('sync/fantasy', { k: 'fantasy', v: JSON.stringify(data), at: Date.now() });
  const p = await open('neuron-fantasy-live.html', { claude: fakeClaude({ db }) });
  await tick(30);
  await p.go('fantasy');
  assert.ok(p.text().includes('Office'), 'league shows');
  assert.ok(p.text().includes('Their Team'), 'opponent shows');
  assert.equal(p.$('[data-sample-ribbon]'), null);
  const viewer = await open('neuron-fantasy-live.html', { claude: fakeClaude({ db, uid: 'u_guest', owner: false }) });
  await viewer.wizard('Guest');
  await viewer.go('fantasy');
  assert.ok(!viewer.text().includes('Office'), 'someone who isn’t the owner doesn’t see the owner’s synced data');
  noErrors(p); noErrors(viewer); p.close(); viewer.close();
});

test('cards: CSV import adds items and shows totals', async () => {
  const c = fakeClaude();
  const p = await open('neuron-cards-live.html', { claude: c });
  await p.wizard('Pat');
  await p.go('cards');
  await p.click('[data-cd-import]');
  await p.type('#cdCsv', 'Product Name,Set,Quantity,Market Price\nBlue Dragon,Test Set,2,10.50\nStarter Box,Test Set,1,40');
  await p.click('[data-cd-go]'); await tick(30);
  assert.match(p.$('[data-total]').textContent, /\$61/);
  assert.ok(p.text().includes('Blue Dragon'));
  noErrors(p); p.close();
});
