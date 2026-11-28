const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const opt = { viewport: { width: 390, height: 844 } };
  const host = await (await browser.newContext(opt)).newPage();
  const guest = await (await browser.newContext(opt)).newPage();
  const errs = [];
  for (const p of [host, guest]) p.on('pageerror', (e) => errs.push(e.message));
  const screen = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  await host.goto('https://mamino84.github.io/codebreaker/'); await host.click('#splash');
  await host.click('[data-a="host"]');
  let k; for (let i = 0; i < 100 && (k = await screen(host)) !== 'hostwait'; i++) await sleep(200);
  console.log('host screen:', k, '| starting text:', k === 'starting' ? await host.locator('.scr').innerText() : '');
  if (k !== 'hostwait') { await browser.close(); return; }
  const url = (await host.locator('.urlbox').innerText()).trim();
  await guest.goto(url); await guest.click('#splash'); await guest.click('[data-a="join"]');
  for (let i = 0; i < 100 && (k = await screen(guest)) !== 'lobby'; i++) await sleep(200);
  console.log('guest screen via public service:', k, 'errors:', errs.length ? errs : 'none');
  await browser.close();
})();
