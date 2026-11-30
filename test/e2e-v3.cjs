// Three simulated phones: a race game (own boards) with hints and the wrong-score penalty,
// then a rematch on one shared board where the two Codebreakers take turns.
// Needs: peerjs --port 9000 --host 127.0.0.1 --path /myapp, and dist/ served on 127.0.0.1:8080.
const { chromium } = require('playwright');
const OUT = process.argv[2] || '.';
const BASE = 'http://127.0.0.1:8080/codebreaker/index.html?peerhost=127.0.0.1&peerport=9000&peerpath=/myapp';
const log = (...a) => console.log(...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (c, m) => { if (!c) throw new Error('ASSERT: ' + m); };

(async () => {
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const phone = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
  const errs = [];
  const mk = async (name) => {
    const ctx = await browser.newContext(phone);
    // these phones have no tilt sensor: answer the Christmas style's offer to follow the tilt up front
    await ctx.addInitScript(() => { localStorage.setItem('codebreaker.tilt.v1', JSON.stringify('no')); });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errs.push(name + ' pageerror: ' + e.message));
    p.on('console', (m) => { if (m.type() === 'error') errs.push(name + ' console: ' + m.text()); });
    p.on('dialog', (d) => d.accept());
    p._n = name;
    return p;
  };
  const A = await mk('anna'), B = await mk('bram'), Cc = await mk('cas');
  const all = [A, B, Cc];
  const shot = (p, n) => p.screenshot({ path: `${OUT}/${n}.png` });
  const tap = async (p, sel) => {
    await sleep(60);
    if (await p.locator('.tipcard').count()) { await p.locator('[data-a="tipOk"]').first().click(); await sleep(80); }
    await p.locator(sel).first().click();
  };
  const screen = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  const waitScreen = async (p, prefix, ms = 15000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < ms) { const k = await screen(p); if (k && k.startsWith(prefix)) return k; await sleep(100); }
    throw new Error(p._n + ': timeout waiting for ' + prefix + ' (now ' + (await screen(p)) + ')');
  };
  const setCode = async (p, code) => { for (const c of code) await tap(p, `[data-a="secret"][data-c="${c}"]`); await tap(p, '[data-a="lock"]'); };
  const place = async (p, pegs) => {
    for (let i = 0; i < 4; i++) {
      if ((await p.locator(`[data-a="pick"][data-c="${pegs[i]}"]`).getAttribute('aria-pressed')) !== 'true') await tap(p, `[data-a="pick"][data-c="${pegs[i]}"]`);
      await tap(p, `[data-a="hole"][data-i="${i}"]`);
    }
    await tap(p, '[data-a="handOver"]');
  };
  const score = async (p, keys) => { for (const k of keys) await tap(p, `[data-a="key"][data-k="${k}"]`); await tap(p, '[data-a="handBack"]'); await sleep(400); };
  const toastText = async (p) => (await p.locator('.toast').count()) ? await p.locator('.toast').innerText() : '';

  // ---- lobby ----
  await A.goto(BASE); await A.click('#splash');
  await tap(A, '[data-a="host"]');
  await waitScreen(A, 'hostsetup');
  await A.fill('#name-in', 'Anna');

  // ---- race game, set up by the host before inviting: 1 turn each, score check every guess (penalty 2), 2 hints per game ----
  await tap(A, '[data-a="rule"][data-k="turns"][data-v="1"]');
  await tap(A, '[data-a="rule"][data-k="penalty"][data-v="2"]');
  await sleep(300);
  await shot(A, '40-settings-host');
  await tap(A, '[data-a="setupDone"]');
  await waitScreen(A, 'hostwait');
  const url = (await A.locator('.urlbox').innerText()).trim();
  for (const p of [B, Cc]) { await p.goto(url); await p.click('#splash'); await tap(p, '[data-a="join"]'); await waitScreen(p, 'lobby'); }
  await B.fill('#name-in', 'Bram'); await Cc.fill('#name-in', 'Cas');
  await sleep(500);
  for (const p of [B, Cc]) await tap(p, '[data-a="ready"]');
  await sleep(400);
  log('lobby wording:', (await A.locator('.hdr h1').first().innerText()), '|', (await A.locator('[data-a="start"]').innerText()).trim());
  await tap(A, '[data-a="start"]');
  for (const p of all) { await waitScreen(p, 'intro'); await tap(p, '[data-a="introDone"]'); }

  await waitScreen(A, 'makerset');
  await setCode(A, ['jade', 'cobalt', 'amber', 'ruby']);
  await waitScreen(B, 'bguess'); await waitScreen(Cc, 'bguess');
  log('hint disabled before any guess:', await Cc.locator('[data-a="hintMenu"]').isDisabled());
  await place(Cc, ['ruby', 'cobalt', 'pearl', 'amber']);   // vs jade cobalt amber ruby -> 1 gold (cobalt), 2 white (ruby, amber)
  await place(B, ['jade', 'jade', 'plum', 'plum']);         // -> 1 gold
  await waitScreen(A, 'mscore');
  log('first in queue:', await screen(A));
  // Anna scores Cas wrong first (1 gold only) -> refused, then correct
  await score(A, ['b']);
  log('refused:', await A.locator('text=That score isn’t right').count() > 0);
  await tap(A, '[data-a="clearKeys"]');
  await score(A, ['b', 'w', 'w']);
  await sleep(600);
  const tB = await toastText(B), tC = await toastText(Cc), tA = await toastText(A);
  log('notice on Bram:', tB);
  log('notice on Cas :', tC, '| on Anna:', tA ? 'yes' : 'no');
  assert(/wrong, then corrected/.test(tB) && /wrong, then corrected/.test(tC), 'all phones see the correction notice');
  await shot(B, '41-notice');
  log('pill after penalty (A):', (await A.locator('.pill').first().innerText()).replace(/\s+/g, ' '));
  await waitScreen(A, 'mscore');
  await score(A, ['b']);

  // Cas asks for a hint: should explain an earlier peg, not reveal anything new
  await waitScreen(Cc, 'bguess');
  await tap(Cc, '[data-a="hintMenu"]');
  await sleep(300);
  await shot(Cc, '42-hint-sheet');
  await tap(Cc, '[data-a="hint"]');
  await sleep(800);
  const hintTxt = await Cc.locator('.sheet').innerText();
  log('hint result:', hintTxt.split('\n').slice(1, 2).join(' '));
  assert(/Guess 1, position 2:\s+Cobalt is in the right position/.test(hintTxt), 'hint explains guess 1 position 2');
  await shot(Cc, '43-hint-result');
  await tap(Cc, '[data-a="closeSheet"]');
  log('ring on board (green):', await Cc.locator('.hole.hr').count(), '| Bram sees no ring:', await B.locator('.hole.hr').count());
  // second hint -> elsewhere fact about ruby/amber
  await tap(Cc, '[data-a="hintMenu"]'); await tap(Cc, '[data-a="hint"]'); await sleep(800);
  log('2nd hint:', (await Cc.locator('.sheet').innerText()).split('\n').slice(1, 2).join(' '));
  await tap(Cc, '[data-a="closeSheet"]');
  log('hint button now:', (await Cc.locator('[data-a="hintMenu"]').innerText()).trim());

  // finish: both crack it
  await place(Cc, ['jade', 'cobalt', 'amber', 'ruby']);
  await waitScreen(A, 'mscore'); await score(A, ['b', 'b', 'b', 'b']);
  await waitScreen(B, 'bguess');
  await place(B, ['jade', 'cobalt', 'amber', 'ruby']);
  await waitScreen(A, 'mscore'); await score(A, ['b', 'b', 'b', 'b']);
  for (const p of all) await waitScreen(p, 'reveal');
  await sleep(3000);
  await shot(B, '44-reveal');
  log('reveal penalty line:', await B.locator('text=corrected wrong scores').count() > 0);
  // between: role flip
  for (const p of all) await tap(p, '[data-a="revealDone"]');
  for (const p of all) await waitScreen(p, 'between');
  await sleep(1450);
  await shot(Cc, '45-between-flip-mid');
  await sleep(1500);
  await shot(Cc, '46-between');
  for (const p of all) await tap(p, '[data-a="nextReady"]');
  // rounds 2 and 3 quickly
  for (const [maker, brs] of [[B, [Cc, A]], [Cc, [A, B]]]) {
    for (const p of all) { await waitScreen(p, 'intro'); await tap(p, '[data-a="introDone"]'); }
    await waitScreen(maker, 'makerset');
    await setCode(maker, ['plum', 'pearl', 'jade', 'amber']);
    for (const p of brs) { await waitScreen(p, 'bguess'); await place(p, ['plum', 'pearl', 'jade', 'amber']); }
    for (let i = 0; i < brs.length; i++) { await waitScreen(maker, 'mscore'); await score(maker, ['b', 'b', 'b', 'b']); }
    for (const p of all) await waitScreen(p, 'reveal');
    for (const p of all) await tap(p, '[data-a="revealDone"]');
    if (maker === B) { for (const p of all) await waitScreen(p, 'between'); for (const p of all) await tap(p, '[data-a="nextReady"]'); }
  }
  for (const p of all) await waitScreen(p, 'final');
  log('final:', (await A.locator('h1').innerText()), '|', (await A.locator('[style*="border-radius:16px"]').allInnerTexts()).map((t) => t.replace(/\n/g, ' ')).slice(0, 3).join(' / '));

  // ---- rematch on one shared board ----
  await tap(A, '[data-a="rematch"]');
  await waitScreen(A, 'hostwait'); for (const p of [B, Cc]) await waitScreen(p, 'lobby');
  await tap(A, '[data-a="editSettings"]'); await waitScreen(A, 'hostsetup');
  await tap(A, '[data-a="rule"][data-k="mode"][data-v="team"]');
  await tap(A, '[data-a="rule"][data-k="level"][data-v="hard"]');      // Hard: the code below repeats a colour
  await tap(A, '[data-a="setupDone"]'); await waitScreen(A, 'hostwait');
  await sleep(300);
  assert(await A.locator('[data-a="start"]').count() === 0, 'a changed setting asks the others to get ready again');
  log('settings changed:', await toastText(B));
  for (const p of [B, Cc]) await tap(p, '[data-a="ready"]');
  await sleep(300);
  await tap(A, '[data-a="start"]');
  for (const p of all) { await waitScreen(p, 'intro'); await tap(p, '[data-a="introDone"]'); }
  await waitScreen(A, 'makerset');
  await setCode(A, ['ruby', 'ruby', 'jade', 'plum']);
  await waitScreen(B, 'bguess');
  await waitScreen(Cc, 'tteam');
  // Bram places 2 pegs; Cas sees them live on the shared board
  await tap(B, '[data-a="pick"][data-c="ruby"]'); await tap(B, '[data-a="hole"][data-i="0"]'); await tap(B, '[data-a="hole"][data-i="1"]');
  await sleep(600);
  log('Cas sees Bram pegs live:', await Cc.locator('.row.live .peg').count());
  await shot(Cc, '47-team-wait');
  await tap(B, '[data-a="pick"][data-c="pearl"]'); await tap(B, '[data-a="hole"][data-i="2"]'); await tap(B, '[data-a="hole"][data-i="3"]');
  await tap(B, '[data-a="handOver"]');
  await waitScreen(A, 'mscore'); await score(A, ['b', 'b']);
  await waitScreen(Cc, 'bguess');
  await waitScreen(B, 'tteam');
  log('turn passed to Cas');
  await place(Cc, ['ruby', 'ruby', 'jade', 'plum']);
  await waitScreen(A, 'mscore'); await score(A, ['b', 'b', 'b', 'b']);
  for (const p of all) await waitScreen(p, 'reveal');
  await sleep(2600);
  await shot(A, '48-team-reveal');
  log('team result:', (await A.locator('text=Team (').first().innerText().catch(() => 'missing')).replace(/\n/g, ' '));
  log('page errors:', errs.length ? errs : 'none');
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
