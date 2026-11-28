// 3 phones, one shared board, "Scoring: Codebreakers score", 8 rows, Christmas style.
// Bram misses on guess 1, Cas cracks it on guess 2: both get 8 - 2 + 1 = 7, Anna (the Codemaker) gets 0.
const { chromium } = require('playwright');
const BASE = 'http://127.0.0.1:8080/codebreaker/index.html?peerhost=127.0.0.1&peerport=9000&peerpath=/myapp';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (c, m) => { if (!c) throw new Error('ASSERT: ' + m); };
(async () => {
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const errs = [];
  const mk = async (n) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(() => { localStorage.setItem('codebreaker.tips.v2', JSON.stringify({ off: true })); });
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(n + ': ' + e.message)); return p;
  };
  const A = await mk('anna'), B = await mk('bram'), C = await mk('cas'), all = [A, B, C];
  const tap = async (p, sel) => { await sleep(50); await p.locator(sel).first().click(); };
  const scr = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  const wait = async (p, pre) => { for (let i = 0; i < 150; i++) { const k = await scr(p); if (k && k.startsWith(pre)) return; await sleep(100); } throw new Error('wait ' + pre + ' got ' + (await scr(p))); };
  const guess = async (p, list) => { for (let i = 0; i < 4; i++) { if ((await p.locator(`[data-a="pick"][data-c="${list[i]}"]`).getAttribute('aria-pressed')) !== 'true') await tap(p, `[data-a="pick"][data-c="${list[i]}"]`); await tap(p, `[data-a="hole"][data-i="${i}"]`); } await tap(p, '[data-a="handOver"]'); };
  const score = async (keys) => { await wait(A, 'mscore'); for (const k of keys) await tap(A, `[data-a="key"][data-k="${k}"]`); await tap(A, '[data-a="handBack"]'); };
  await A.goto(BASE); await A.click('#splash'); await tap(A, '[data-a="host"]'); await wait(A, 'hostwait');
  const url = (await A.locator('.urlbox').innerText()).trim();
  for (const p of [B, C]) { await p.goto(url); await p.click('#splash'); await tap(p, '[data-a="join"]'); await wait(p, 'lobby'); }
  await A.fill('#name-in', 'Anna'); await B.fill('#name-in', 'Bram'); await C.fill('#name-in', 'Cas'); await sleep(400);
  for (const p of all) await tap(p, '[data-a="ready"]');
  await sleep(300); await tap(A, '[data-a="toSides"]'); for (const p of all) await wait(p, 'sides');
  await tap(A, '[data-a="rule"][data-k="scoring"][data-v="breaker"]');
  await tap(A, '[data-a="rule"][data-k="mode"][data-v="team"]');
  await tap(A, '[data-a="rule"][data-k="rows"][data-v="8"]');
  await tap(A, '[data-a="rule"][data-k="style"][data-v="xmas"]');
  await sleep(400);
  const setting = (await B.locator('text=Codebreakers score: the fewer guesses').count()) > 0;
  console.log('guest sees scoring setting:', setting); assert(setting, 'setting text on guest');
  const th = await C.evaluate(() => document.documentElement.getAttribute('data-theme'));
  console.log('guest style follows host:', th); assert(th === 'xmas', 'guest in Christmas style');
  for (const p of [B, C]) await tap(p, '[data-a="agree"][data-on="1"]');
  await sleep(300); await tap(A, '[data-a="start"]');
  for (const p of all) await wait(p, 'intro');
  const introLine = await B.locator('text=Codebreakers score: guess 1 is worth 8').count();
  console.log('intro says who scores:', introLine > 0); assert(introLine > 0, 'intro score line');
  for (const p of all) await tap(p, '[data-a="introDone"]');
  await wait(A, 'makerset');
  for (const c of ['jade', 'cobalt', 'amber', 'ruby']) await tap(A, `[data-a="secret"][data-c="${c}"]`);
  await tap(A, '[data-a="lock"]');
  // whoever's turn it is plays guess 1 (a miss), the other plays guess 2 (the code)
  let first = null;
  for (let i = 0; i < 100 && !first; i++) { if ((await scr(B) || '').startsWith('bguess')) first = B; else if ((await scr(C) || '').startsWith('bguess')) first = C; else await sleep(100); }
  const second = first === B ? C : B;
  const stake = (await first.locator('.stake').innerText()).trim();
  console.log('stake on guess 1:', stake); assert(stake === 'Crack it on this guess: +8 each', 'stake text');
  // guess 1 = 1 gold + 2 white. Anna places them white, gold, white: Bram/Cas must see nothing until hand-back, then gold first.
  await guess(first, ['cobalt', 'jade', 'amber', 'pearl']);
  await wait(A, 'mscore'); for (const k of ['w', 'b', 'w']) await tap(A, `[data-a="key"][data-k="${k}"]`);
  await sleep(600);
  const liveSeen = await first.locator('.keys .peg, .sealed .peg').count() + await second.locator('.keys .peg').count();
  console.log('key pegs a Codebreaker sees while Anna scores:', liveSeen); assert(liveSeen === 0, 'no live key pegs');
  await tap(A, '[data-a="handBack"]');
  await wait(second, 'bguess');
  const order = await second.locator('.row .keys').last().locator('.peg').evaluateAll((els) => els.map((e) => (e.className.match(/\bk[bp]\b/) || [''])[0]));
  console.log('row 1 key pegs after hand-back:', order.join(' ')); assert(order.join(' ') === 'kb kp kp', 'gold first after hand-back');
  await wait(second, 'bguess');
  console.log('stake on guess 2:', (await second.locator('.stake').innerText()).trim());
  await guess(second, ['jade', 'cobalt', 'amber', 'ruby']); await score(['b', 'b', 'b', 'b']);
  for (const p of all) await wait(p, 'reveal');
  await sleep(2600);
  const lines = (await B.locator('.card').allInnerTexts()).map((t) => t.replace(/\n/g, ' | '));
  lines.forEach((l) => console.log('  ', l));
  assert(lines.some((l) => /^Codebreakers score/.test(l)), 'codebreakers card');
  assert(lines.some((l) => /Cracked on guess 2 \| \+7 each/.test(l)), 'team line +7 each');
  const pill = (await A.locator('.pill').first().innerText()).replace(/\s+/g, ' ').trim();
  console.log('scores (Anna, Bram, Cas):', pill); assert(pill === '0 7 7', 'scores 0 7 7');
  await tap(B, '[data-a="revealDone"]'); await wait(B, 'between'); await sleep(2800);
  const board = (await B.locator('.card').last().innerText()).replace(/\s+/g, ' ');
  console.log('between rounds:', board); assert(/\+7/.test(board), 'between shows +7');
  console.log('errors:', errs.length ? errs : 'none'); assert(!errs.length, 'no page errors');
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
