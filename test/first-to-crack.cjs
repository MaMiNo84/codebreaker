// 3 phones, own boards, "Round ends: First to crack". Cas cracks on guess 1 while Bram is mid-guess.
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
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(n + ': ' + e.message)); p.on('dialog', (d) => d.accept()); return p;
  };
  const A = await mk('anna'), B = await mk('bram'), C = await mk('cas'), all = [A, B, C];
  const tap = async (p, sel) => { await sleep(50); await p.locator(sel).first().click(); };
  const scr = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  const wait = async (p, pre) => { for (let i = 0; i < 150; i++) { const k = await scr(p); if (k && k.startsWith(pre)) return; await sleep(100); } throw new Error('wait ' + pre + ' got ' + (await scr(p))); };
  const pegs = async (p, list) => { for (let i = 0; i < list.length; i++) { if ((await p.locator(`[data-a="pick"][data-c="${list[i]}"]`).getAttribute('aria-pressed')) !== 'true') await tap(p, `[data-a="pick"][data-c="${list[i]}"]`); await tap(p, `[data-a="hole"][data-i="${i}"]`); } };
  await A.goto(BASE); await A.click('#splash'); await tap(A, '[data-a="host"]'); await wait(A, 'hostwait');
  const url = (await A.locator('.urlbox').innerText()).trim();
  for (const p of [B, C]) { await p.goto(url); await p.click('#splash'); await tap(p, '[data-a="join"]'); await wait(p, 'lobby'); }
  await A.fill('#name-in', 'Anna'); await B.fill('#name-in', 'Bram'); await C.fill('#name-in', 'Cas'); await sleep(400);
  for (const p of all) await tap(p, '[data-a="ready"]');
  await sleep(300); await tap(A, '[data-a="toSides"]'); for (const p of all) await wait(p, 'sides');
  await tap(A, '[data-a="rule"][data-k="finish"][data-v="first"]');
  await tap(A, '[data-a="rule"][data-k="style"][data-v="hacker"]');
  await sleep(400);
  console.log('guest theme follows host:', await B.evaluate(() => document.documentElement.getAttribute('data-theme')));
  for (const p of [B, C]) await tap(p, '[data-a="agree"][data-on="1"]');
  await sleep(300); await tap(A, '[data-a="start"]');
  for (const p of all) { await wait(p, 'intro'); await tap(p, '[data-a="introDone"]'); }
  await wait(A, 'makerset');
  for (const c of ['jade', 'cobalt', 'amber', 'ruby']) await tap(A, `[data-a="secret"][data-c="${c}"]`);
  await tap(A, '[data-a="lock"]');
  await wait(B, 'bguess'); await wait(C, 'bguess');
  await pegs(B, ['ruby', 'ruby']);                // Bram mid-guess
  await pegs(C, ['jade', 'cobalt', 'amber', 'ruby']); await tap(C, '[data-a="handOver"]');
  await wait(A, 'mscore');
  for (let i = 0; i < 4; i++) await tap(A, '[data-a="key"][data-k="b"]');
  await tap(A, '[data-a="handBack"]');
  for (const p of all) await wait(p, 'reveal');
  await sleep(2600);
  const head = (await B.locator('.disp').nth(0).innerText()).replace(/\n/g, ' ');
  const lines = (await B.locator('.card').allInnerTexts()).map((t) => t.replace(/\n/g, ' | '));
  console.log('Bram sees:', head); lines.forEach((l) => console.log('  ', l));
  assert(/CAS CRACKED IT FIRST/i.test(head), 'headline names Cas');
  assert(lines.some((l) => /Stopped after 0 guesses: Cas was first/.test(l)), 'Bram stopped');
  assert(lines.some((l) => /earns 1 point/.test(l)), 'maker earns only the winner guesses');
  console.log('pill A:', (await A.locator('.pill').first().innerText()).replace(/\s+/g, ' '));
  console.log('errors:', errs.length ? errs : 'none');
  await browser.close();
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
