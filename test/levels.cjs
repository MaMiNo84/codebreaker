// Two phones with "Codebreakers pick the level": Bram picks Insane (8 colours, repeats), cracks Anna's code on guess 2
// and scores (10 − 2 + 1) × 4 = 36. Anna is then behind, so she picks the next level: Normal, where a colour can't repeat.
// Needs: the game server running locally (cd server && npm run dev, after bun build.ts) and dist/ served on 127.0.0.1:8080.
// Optional: an output folder for screenshots (node test/levels.cjs /tmp/shots).
const { chromium } = require('playwright');
const OUT = process.argv[2];
const BASE = 'http://127.0.0.1:8080/codebreaker/index.html?server=http://127.0.0.1:8787';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (c, m) => { if (!c) throw new Error('ASSERT: ' + m); };
(async () => {
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = [];
  const mk = async (n) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => {
      localStorage.setItem('codebreaker.tips.v2', JSON.stringify({ off: true }));
      localStorage.setItem('codebreaker.music.v1', 'false'); localStorage.setItem('codebreaker.sound.v1', 'false');
    });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(n + ': ' + e.message)); p.on('dialog', (d) => d.accept()); return p;
  };
  const A = await mk('anna'), B = await mk('bram'), all = [A, B];
  const shot = async (p, name) => { if (OUT) { await sleep(500); await p.screenshot({ path: `${OUT}/${name}.png` }); } };
  const tap = async (p, sel) => { await sleep(50); await p.locator(sel).first().click(); };
  const scr = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  const wait = async (p, pre) => { for (let i = 0; i < 150; i++) { const k = await scr(p); if (k && k.startsWith(pre)) return; await sleep(100); } throw new Error('wait ' + pre + ' got ' + (await scr(p))); };
  // the host's settings as the settings screen shows them
  const rules = (p) => p.evaluate(() => ({
    pick: document.querySelector('[data-a="rule"][data-k="pick"]').getAttribute('aria-checked') === 'true' ? 'breaker' : 'host',
    scoring: document.querySelector('[data-a="rule"][data-k="scoring"][aria-pressed="true"]').getAttribute('data-v')
  }));
  const place = async (p, pegs) => {
    for (let i = 0; i < 4; i++) {
      if ((await p.locator(`[data-a="pick"][data-c="${pegs[i]}"]`).getAttribute('aria-pressed')) !== 'true') await tap(p, `[data-a="pick"][data-c="${pegs[i]}"]`);
      await tap(p, `[data-a="hole"][data-i="${i}"]`);
    }
    await tap(p, '[data-a="handOver"]');
  };
  const score = async (p, keys) => { for (const k of keys) await tap(p, `[data-a="key"][data-k="${k}"]`); await tap(p, '[data-a="handBack"]'); };

  await A.goto(BASE); await A.click('#splash'); await tap(A, '[data-a="host"]'); await wait(A, 'hostsetup');
  await A.fill('#name-in', 'Anna');

  // the host's settings: picking the level goes with "Codebreakers score", and back
  await tap(A, '[data-a="rule"][data-k="pick"]'); await sleep(300);
  let r = await rules(A);
  assert(r.pick === 'breaker' && r.scoring === 'breaker', 'Codebreakers pick the level, and score');
  await tap(A, '[data-a="rule"][data-k="scoring"][data-v="maker"]'); await sleep(300);
  r = await rules(A);
  assert(r.pick === 'host' && r.scoring === 'maker', '"Codemaker scores" turns the pick off');
  await tap(A, '[data-a="rule"][data-k="pick"]'); await sleep(300);
  await tap(A, '[data-a="setupDone"]'); await wait(A, 'hostwait');
  const url = (await A.locator('.urlbox').innerText()).trim();
  await B.goto(url); await B.click('#splash'); await tap(B, '[data-a="join"]'); await wait(B, 'lobby');
  await B.fill('#name-in', 'Bram'); await sleep(400);
  assert(/picks it/.test(await B.locator('.rcard').innerText()), 'Bram sees that the Codebreakers pick the level');
  await shot(B, '1-settings');
  await tap(B, '[data-a="ready"]');
  await sleep(300); await tap(A, '[data-a="start"]');
  for (const p of all) { await wait(p, 'intro'); await tap(p, '[data-a="introDone"]'); }

  // round 1: Anna makes the code, Bram picks the level
  await wait(A, 'level'); await wait(B, 'level');
  console.log('Anna sees:', (await A.locator('h1').innerText()).replace(/\n/g, ' '));
  assert(/Bram picks the level/.test(await A.locator('h1').innerText()), 'Anna waits for Bram');
  assert(await A.locator('[data-a="lvSel"]').count() === 0, 'Anna can’t pick');
  await tap(B, '[data-a="lvSel"][data-v="insane"]');
  await shot(B, '2-bram-picks');
  await tap(B, '[data-a="lvPick"]');
  await wait(A, 'makerset'); await wait(B, 'bwait');
  assert(await A.locator('[data-a="secret"]').count() === 8, 'Insane: 8 colours in Anna’s tray');
  await shot(A, '3-anna-code');
  for (const c of ['rose', 'rose', 'aqua', 'ruby']) await tap(A, `[data-a="secret"][data-c="${c}"]`);
  await tap(A, '[data-a="lock"]');
  await wait(B, 'bguess');
  assert(await B.locator('[data-a="pick"]').count() === 8, 'Insane: 8 colours in Bram’s tray');
  const stake = await B.locator('.stake').innerText();
  console.log('Bram’s stake:', stake);
  assert(/\+40/.test(stake), 'guess 1 is worth 10 × 4');
  assert(/Insane ×4/i.test(await B.locator('.lvtape').innerText()), 'the board shows the level');
  await shot(B, '4-bram-guess');
  await place(B, ['ruby', 'amber', 'jade', 'cobalt']);
  await wait(A, 'mscore'); await score(A, ['w']);
  await wait(B, 'bguess');
  await place(B, ['rose', 'rose', 'aqua', 'ruby']);
  await wait(A, 'mscore'); await score(A, ['b', 'b', 'b', 'b']);
  for (const p of all) await wait(p, 'reveal');
  await sleep(2600);
  await shot(B, '5-reveal');
  const pill = (await A.locator('.pill').first().innerText()).replace(/\s+/g, ' ');
  console.log('scores after round 1 (Anna, Bram):', pill);
  assert(/^0 36$/.test(pill.trim()), 'Bram scored 36');

  // round 2: Bram makes the code; Anna is behind, so she picks
  for (const p of all) await tap(p, '[data-a="revealDone"]');
  for (const p of all) await wait(p, 'between');
  for (const p of all) await tap(p, '[data-a="nextReady"]');
  for (const p of all) { await wait(p, 'intro'); await tap(p, '[data-a="introDone"]'); }
  await wait(A, 'level');
  assert(/You’re behind/.test(await A.locator('.sub').first().innerText()), 'Anna is told she is behind');
  await tap(A, '[data-a="lvSel"][data-v="normal"]'); await tap(A, '[data-a="lvPick"]');
  await wait(B, 'makerset');
  assert(await B.locator('[data-a="secret"]').count() === 6, 'Normal: 6 colours');
  await tap(B, '[data-a="secret"][data-c="ruby"]');
  let off = false;
  for (let i = 0; i < 40 && !off; i++) { await sleep(50); off = await B.locator('[data-a="secret"][data-c="ruby"]').isDisabled(); }
  assert(off, 'Normal: ruby can’t be used twice');

  console.log('errors:', errs.length ? errs : 'none');
  assert(!errs.length, 'no page errors');
  await browser.close();
  console.log('PASS');
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
