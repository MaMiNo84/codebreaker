// Two phones in the Christmas style: Bram throws a snowball at Anna, Anna makes it snow on Bram,
// and a second snow shower straight after is refused until the clouds gather again.
// Needs: peerjs --port 9000 --host 127.0.0.1 --path /myapp, and dist/ served on 127.0.0.1:8080.
// Optional: an output folder for screenshots (node test/snowball-fight.cjs /tmp/shots).
const { chromium } = require('playwright');
const OUT = process.argv[2];
const BASE = 'http://127.0.0.1:8080/codebreaker/index.html?peerhost=127.0.0.1&peerport=9000&peerpath=/myapp';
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
  const shot = async (p, name) => { if (OUT) await p.screenshot({ path: `${OUT}/${name}.png` }); };
  const tap = async (p, sel) => { await sleep(50); await p.locator(sel).first().click(); };
  const scr = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  const wait = async (p, pre) => { for (let i = 0; i < 150; i++) { const k = await scr(p); if (k && k.startsWith(pre)) return; await sleep(100); } throw new Error('wait ' + pre + ' got ' + (await scr(p))); };
  const seen = async (p, sel, ms) => { for (let i = 0; i < (ms || 3000) / 50; i++) { if (await p.locator(sel).count()) return true; await sleep(50); } return false; };
  const toast = (p) => p.locator('.toast').innerText().catch(() => '');

  await A.goto(BASE); await A.click('#splash'); await tap(A, '[data-a="host"]'); await wait(A, 'hostwait');
  const url = (await A.locator('.urlbox').innerText()).trim();
  await B.goto(url); await B.click('#splash'); await tap(B, '[data-a="join"]'); await wait(B, 'lobby');
  await A.fill('#name-in', 'Anna'); await B.fill('#name-in', 'Bram'); await sleep(400);
  for (const p of all) await tap(p, '[data-a="ready"]');
  await sleep(300); await tap(A, '[data-a="toSides"]'); for (const p of all) await wait(p, 'sides');
  await tap(A, '[data-a="rule"][data-k="style"][data-v="xmas"]'); await sleep(400);
  assert(await B.evaluate(() => document.documentElement.getAttribute('data-theme')) === 'xmas', 'Bram follows the Christmas style');
  await tap(B, '[data-a="agree"][data-on="1"]');
  await sleep(300); await tap(A, '[data-a="start"]');
  for (const p of all) { await wait(p, 'intro'); await tap(p, '[data-a="introDone"]'); }
  await wait(A, 'makerset'); await wait(B, 'bwait');

  // Bram throws a snowball at Anna
  assert(await B.locator('[data-a="fxMenu"]').count() === 1, 'Bram has a snowball button');
  await shot(B, '1-bram-header');
  await tap(B, '[data-a="fxMenu"]');
  const sheet = await B.locator('.fxsheet').innerText();
  console.log('Bram\'s sheet:', sheet.replace(/\n+/g, ' | '));
  assert(/Throw a snowball at Anna/.test(sheet) && /Let it snow on Anna/.test(sheet), 'the sheet names Anna');
  await sleep(600); await shot(B, '2-bram-sheet');
  await tap(B, '[data-a="fxSend"][data-k="ball"]');
  assert(await seen(B, '.xf-ball', 600), 'Bram sees his snowball fly off');
  console.log('Bram:', await toast(B));
  assert(await seen(A, '.xf-splat', 4000), 'the snowball splats on Anna\'s screen');
  const tag = await A.locator('.xf-tag').innerText();
  console.log('Anna:', await toast(A), '/ tag:', tag);
  assert(/from Bram/.test(tag) && /Bram threw a snowball at you/.test(await toast(A)), 'Anna knows who threw it');
  assert(await A.locator('.snowbtn.hit').count() === 1, 'Anna\'s snowball button wiggles');
  await sleep(200); await shot(A, '3-anna-splat');

  // Anna throws one back: she makes it snow on Bram
  await tap(A, '[data-a="fxMenu"]');
  const back = await A.locator('.fxsheet').innerText();
  assert(/Throw one back/.test(back), 'Anna is offered to throw one back');
  await tap(A, '[data-a="fxSend"][data-k="snow"]');
  assert(await seen(B, '.xf-snow', 4000) && await seen(B, '.xf-drift', 500), 'it snows on Bram\'s screen');
  console.log('Bram:', await toast(B));
  assert(/Anna made it snow on you/.test(await toast(B)), 'Bram knows who did it');
  await sleep(3500); await shot(B, '4-bram-snow');

  // a second snow shower straight away is refused
  await tap(A, '[data-a="fxMenu"]'); await tap(A, '[data-a="fxSend"][data-k="snow"]');
  console.log('Anna again:', await toast(A));
  assert(/still gathering/.test(await toast(A)), 'the snow clouds need time');

  // the game itself is untouched
  for (const c of ['jade', 'cobalt', 'amber', 'ruby']) await tap(A, `[data-a="secret"][data-c="${c}"]`);
  await tap(A, '[data-a="lock"]'); await wait(B, 'bguess');
  console.log('errors:', errs.length ? errs : 'none');
  assert(!errs.length, 'no page errors');
  await browser.close();
  console.log('PASS');
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
