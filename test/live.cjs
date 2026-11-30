// Smoke test of the live site and the live game server: a host opens a game and a guest joins it.
const { chromium } = require('playwright');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
(async () => {
  const browser = await chromium.launch();
  const opt = { viewport: { width: 390, height: 844 } };
  const host = await (await browser.newContext(opt)).newPage();
  const guest = await (await browser.newContext(opt)).newPage();
  const errs = [];
  for (const p of [host, guest]) p.on('pageerror', (e) => errs.push(e.message));
  const screen = (p) => p.locator('#app > .scr').getAttribute('data-k').catch(() => null);
  const until = async (p, k) => { let s; for (let i = 0; i < 100 && (s = await screen(p)) !== k; i++) await sleep(200); return s; };
  await host.goto('https://mamino84.github.io/codebreaker/'); await host.click('#splash');
  await host.click('[data-a="host"]');
  console.log('host screen:', await until(host, 'hostsetup'));
  await host.fill('#name-in', 'Live'); await host.click('[data-a="setupDone"]');
  if (await until(host, 'hostwait') !== 'hostwait') { await browser.close(); return; }
  const url = (await host.locator('.urlbox').innerText()).trim();
  await guest.goto(url); await guest.click('#splash'); await guest.click('[data-a="join"]');
  console.log('guest screen via the live server:', await until(guest, 'lobby'), 'errors:', errs.length ? errs : 'none');
  await host.click('[data-a="leave"]').catch(() => {});
  await browser.close();
})();
