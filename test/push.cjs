// Push notifications, end to end against the local game server: two phones play while "away" (app closed or in the
// background); a local receiver stands in for the push service and decrypts every notification it is sent.
// Needs: the game server running locally (cd server && npm run dev, after bun build.ts; .dev.vars sets DEV=1 and a key).
const http = require('http');
const crypto = require('crypto');
const WebSocket = require('../server/node_modules/ws');
const ece = require('../server/node_modules/http_ece');
const SERVER = 'http://127.0.0.1:8787', ORIGIN = 'http://127.0.0.1:8080', RECV = 8799;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const assert = (c, m) => { if (!c) throw new Error('ASSERT: ' + m); };

// the stand-in push service: one "device" per path, each with its own keys
const inbox = {}, keys = {};
function device(name) {
  const ecdh = crypto.createECDH('prime256v1'); ecdh.generateKeys();
  const auth = crypto.randomBytes(16);
  keys[name] = { ecdh, auth }; inbox[name] = [];
  return { endpoint: 'http://127.0.0.1:' + RECV + '/' + name, keys: { p256dh: ecdh.getPublicKey().toString('base64url'), auth: auth.toString('base64url') } };
}
const recv = http.createServer((req, res) => {
  const name = req.url.slice(1), chunks = [];
  req.on('data', (c) => chunks.push(c));
  req.on('end', () => {
    const k = keys[name];
    assert(/^vapid t=[^,]+, k=/.test(req.headers.authorization || ''), 'signed with VAPID');
    const text = ece.decrypt(Buffer.concat(chunks), { version: 'aes128gcm', privateKey: k.ecdh, authSecret: k.auth }).toString();
    inbox[name].push(JSON.parse(text));
    res.writeHead(201); res.end();
  });
});
function phone(code, token) {
  const ws = new WebSocket(SERVER.replace('http', 'ws') + '/g/' + code, { headers: { Origin: ORIGIN } });
  const P = { ws, last: null };
  ws.on('message', (d) => { const m = JSON.parse(d); if (m.t === 'state') P.last = m; });
  P.ready = new Promise((r) => ws.on('open', () => { ws.send(JSON.stringify({ t: 'hello', token, v: 5, vis: true })); setTimeout(r, 300); }));
  P.send = (o) => ws.send(JSON.stringify(o));
  P.act = (a) => P.send({ t: 'act', a });
  return P;
}
const bodies = (n) => inbox[n].map((x) => x.body);

(async () => {
  await new Promise((r) => recv.listen(RECV, '127.0.0.1', r));
  const r = await fetch(SERVER + '/new', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'anna-token-0123456789', prof: { name: 'Anna', style: 'xmas' } }) });
  const { code } = await r.json();
  const A = phone(code, 'anna-token-0123456789'); await A.ready;
  const B = phone(code, 'bram-token-0123456789'); await B.ready;
  A.send({ t: 'push', sub: device('anna') }); B.send({ t: 'push', sub: device('bram') });
  // Anna puts the game in the background; Bram gets ready: Anna is told to start
  A.send({ t: 'vis', v: false }); await sleep(100);
  B.act({ type: 'profile', name: 'Bram' }); B.act({ type: 'ready', on: true }); await sleep(600);
  console.log('Anna:', bodies('anna'));
  assert(bodies('anna').includes('Everyone is ready: start the game'), 'host told to start');
  // Anna starts (looking again); Bram has closed the app: Anna hides the code, Bram is told to crack it
  A.send({ t: 'vis', v: true }); A.act({ type: 'start' }); await sleep(300);
  B.ws.close(); await sleep(300);
  for (const c of ['jade', 'cobalt', 'amber', 'ruby']) A.act({ type: 'secret', i: ['jade', 'cobalt', 'amber', 'ruby'].indexOf(c), c });
  A.act({ type: 'lock' }); await sleep(600);
  console.log('Bram:', bodies('bram'));
  assert(bodies('bram').includes('The code is hidden: your turn to crack it'), 'breaker told to crack');
  // Bram comes back, guesses and closes again; Anna (in the background) is told to score it; Bram gets his key pegs
  const B2 = phone(code, 'bram-token-0123456789'); await B2.ready;
  ['ruby', 'amber', 'jade', 'plum'].forEach((c, i) => B2.act({ type: 'peg', i, c }));
  A.send({ t: 'vis', v: false });
  B2.act({ type: 'handOver' }); await sleep(600);
  console.log('Anna:', bodies('anna'));
  assert(bodies('anna').includes('Bram handed you guess 1 to score'), 'maker told to score');
  B2.send({ t: 'vis', v: false });
  A.act({ type: 'key', k: 'w', b: B2.last.you }); A.act({ type: 'key', k: 'w', b: B2.last.you }); A.act({ type: 'key', k: 'w', b: B2.last.you });
  A.act({ type: 'handBack', b: B2.last.you }); await sleep(600);
  console.log('Bram:', bodies('bram'));
  assert(bodies('bram').includes('Your key pegs are in: guess 2 is yours'), 'breaker told the key pegs are in');
  // a snowball for Bram while he isn't looking
  A.send({ t: 'fx', k: 'ball', to: B2.last.you }); await sleep(600);
  assert(bodies('bram').includes('Anna threw a snowball at you!'), 'snowball pushed');
  // nobody is pushed while looking: Bram looks again and Anna throws a snow shower
  B2.send({ t: 'vis', v: true }); await sleep(100);
  const n = inbox.bram.length;
  await sleep(1300); A.send({ t: 'fx', k: 'snow', to: B2.last.you }); await sleep(600);
  assert(inbox.bram.length === n, 'no push while looking');
  const all = inbox.anna.concat(inbox.bram);
  assert(all.every((x) => x.title === 'Codebreaker ' + code && x.url === './#t=' + code), 'title and link name the game');
  console.log('notifications:', all.length, 'all decrypted; titles and links name game', code);
  for (const p of [A, B2]) p.ws.close();
  recv.close();
  console.log('PASS');
  process.exit(0);
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
