// The Codebreaker game server (Cloudflare Worker). One Durable Object per game keeps the game, runs the same rules as
// the phones (rules.gen.js is built from src/app.js by build.ts) and sends every phone its own view of the game over a
// WebSocket. A game goes on while phones are closed: whoever isn't looking gets a push notification when it is their turn.
import * as R from './rules.gen.js';
import { sendPush } from './push.js';

const J = JSON.stringify;
const DAY = 864e5;
// push services browsers use; subscriptions pointing anywhere else are refused
const PUSH_HOSTS = [/(^|\.)push\.apple\.com$/, /^fcm\.googleapis\.com$/, /^android\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/];

function json(obj, status) { return new Response(J(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } }); }
function allowed(origin, env) {
  if (!origin) return false;
  if (env.DEV === '1' && /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return true;
  return String(env.ORIGINS || '').split(',').some(function (o) { return o.trim() === origin; });
}
function cors(res, req, env) {
  const o = req.headers.get('Origin');
  if (allowed(o, env)) {
    res.headers.set('Access-Control-Allow-Origin', o); res.headers.set('Vary', 'Origin');
    res.headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); res.headers.set('Access-Control-Allow-Headers', 'Content-Type');
  }
  return res;
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (req.method === 'OPTIONS') return cors(new Response(null, { status: 204 }), req, env);
    // a new game: the Durable Object of a free code is created with the host's device token
    if (url.pathname === '/new' && req.method === 'POST') {
      if (!allowed(req.headers.get('Origin'), env)) return new Response('forbidden', { status: 403 });
      let body = {};
      try { body = await req.json(); } catch (e) {}
      const token = String(body.token || '').slice(0, 64);
      if (token.length < 16) return cors(json({ error: 'token' }, 400), req, env);
      for (let i = 0; i < 12; i++) {
        const code = R.randCode();
        const res = await env.GAME.get(env.GAME.idFromName(code)).fetch('https://game/create', { method: 'POST', body: J({ code: code, token: token, prof: body.prof || {} }) });
        if (res.status === 200) return cors(json({ code: code }), req, env);
      }
      return cors(json({ error: 'busy' }, 503), req, env);
    }
    // the key phones need to subscribe to push notifications from this server
    if (url.pathname === '/vapid') return cors(json({ key: env.VAPID_PUBLIC || '' }), req, env);
    const m = /^\/g\/([A-Z0-9]{4})$/.exec(url.pathname);
    if (m && req.headers.get('Upgrade') === 'websocket') {
      if (!allowed(req.headers.get('Origin'), env)) return new Response('forbidden', { status: 403 });
      return env.GAME.get(env.GAME.idFromName(m[1])).fetch(req);
    }
    return cors(json({ name: 'codebreaker', ok: true }), req, env);
  }
};

function nameOf(G, p) { return (G.players[p] && G.players[p].name) || 'Someone'; }
// what the round came to, in a few words
function roundText(G) {
  const res = G.round && G.round.result;
  if (!res) return '';
  const ids = Object.keys(res.results), won = ids.filter(function (id) { return res.results[id].cracked; });
  if (res.firstWin) return nameOf(G, res.firstWin) + ' cracked it first';
  if (!won.length) return 'nobody cracked ' + nameOf(G, G.round.maker) + '’s code';
  if (won.length === 1) return (won[0] === 'team' ? 'the team' : nameOf(G, won[0])) + ' cracked it on guess ' + res.results[won[0]].used;
  return won.length + ' cracked it';
}
function winnerText(G) {
  const top = Math.max.apply(null, G.order.map(function (p) { return G.scores[p] || 0; }));
  const w = G.order.filter(function (p) { return (G.scores[p] || 0) === top; });
  return 'Game over: ' + (w.length > 1 ? 'it’s a tie' : nameOf(G, w[0]) + ' wins with ' + top + ' point' + (top === 1 ? '' : 's'));
}
// What a player should do now, if anything: a notification goes out when this changes
function todo(G, p) {
  const R0 = G.round;
  if (!G.players[p]) return null;
  switch (G.phase) {
    case 'lobby':
      return p === 'host' && R.lobbyReady(G) ? { key: 'start', body: 'Everyone is ready: start the game' } : null;
    case 'level':
      return R0.picker === p ? { key: 'level:' + R0.n, body: 'Round ' + R0.n + ': you pick the level' } : null;
    case 'setcode':
      return R0.maker === p ? { key: 'hide:' + R0.n, body: 'Round ' + R0.n + ': your turn to hide the code' } : null;
    case 'play': {
      if (R0.maker === p) {
        const q = Object.keys(R0.boards).filter(function (id) { return R0.boards[id].state === 'scoring'; }).sort(function (a, b) { return R0.boards[a].q - R0.boards[b].q; })[0];
        if (!q) return null;
        const b = R0.boards[q], by = q === 'team' ? R.turnPid(R0, 'team') : q;
        return { key: 'score:' + R0.n + ':' + q + ':' + b.q, body: nameOf(G, by) + ' handed you guess ' + (b.guesses.length + 1) + ' to score' };
      }
      const bid = R.boardIdFor(R0, p), b = bid && R0.boards[bid];
      if (!b || b.state !== 'guessing' || R.turnPid(R0, bid) !== p) return null;
      const k = b.guesses.length + 1;
      return { key: 'guess:' + R0.n + ':' + k, body: k === 1 ? 'The code is hidden: your turn to crack it' : (bid === 'team' ? 'Your turn: guess ' + k + ' for the team' : 'Your key pegs are in: guess ' + k + ' is yours') };
    }
    case 'reveal':
      if (R0.n >= G.makers.length) return { key: 'final', body: winnerText(G) };
      return G.nextReady[p] ? null : { key: 'next:' + R0.n, body: 'Round ' + R0.n + ': ' + roundText(G) + '. Ready for round ' + (R0.n + 1) + '?' };
  }
  return null;
}

export class Game {
  constructor(ctx, env) {
    this.ctx = ctx; this.env = env; this.G = undefined; this.sent = {}; this.fxAt = {};
    // keep-alive pings are answered without waking the game up
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('{"t":"ping"}', '{"t":"pong"}'));
  }
  async game() { if (this.G === undefined) this.G = (await this.ctx.storage.get('G')) || null; return this.G; }
  // a game is kept for two weeks after its last move
  async save() { await this.ctx.storage.put('G', this.G); await this.ctx.storage.setAlarm(Date.now() + 14 * DAY); }
  async alarm() { await this.end(); }
  async end() {
    for (const ws of this.ctx.getWebSockets()) { try { ws.send(J({ t: 'bye' })); ws.close(1000, 'ended'); } catch (e) {} }
    await this.ctx.storage.deleteAll(); this.G = null;
  }
  sockets(pid) { return this.ctx.getWebSockets().filter(function (ws) { const a = ws.deserializeAttachment(); return a && a.pid === pid; }); }
  looking(pid) { return this.sockets(pid).some(function (ws) { const a = ws.deserializeAttachment(); return a && a.vis; }); }
  send(ws, pid) { try { ws.send(J({ t: 'state', G: R.viewFor(this.G, pid), you: pid })); } catch (e) {} }

  async fetch(req) {
    const url = new URL(req.url);
    if (url.pathname === '/create') {
      if (await this.game()) return new Response('taken', { status: 409 });
      const b = await req.json();
      this.G = R.newGame(b.code, b.prof || {});
      this.G.players.host.id = String(b.token);
      await this.save();
      return new Response('ok');
    }
    const pair = new WebSocketPair();
    this.ctx.acceptWebSocket(pair[1]);
    pair[1].serializeAttachment({ pid: null, vis: true });
    return new Response(null, { status: 101, webSocket: pair[0] });
  }

  async webSocketMessage(ws, data) {
    let msg;
    try { msg = JSON.parse(data); } catch (e) { return; }
    if (!msg || typeof msg !== 'object') return;
    const G = await this.game();
    if (!G) { try { ws.send(J({ t: 'nogame' })); ws.close(1000, 'no game'); } catch (e) {} return; }
    const att = ws.deserializeAttachment() || {};
    if (msg.t === 'hello') return this.hello(ws, att, msg);
    const me = att.pid;
    if (!me || !G.players[me]) return;
    if (msg.t === 'vis') { att.vis = !!msg.v; ws.serializeAttachment(att); return; }
    if (msg.t === 'push') return this.subscribe(me, msg.sub);
    if (msg.t === 'fx') return this.fx(me, msg.k, String(msg.to || ''));
    if (msg.t === 'bye') return this.leave(ws, me);
    if (msg.t === 'act') {
      const before = JSON.parse(J(G));
      if (R.reduce(G, me, msg.a)) await this.publish(before);
      else this.send(ws, me);
    }
  }
  async webSocketClose(ws, code) { try { ws.close(code === 1005 ? 1000 : code, 'closed'); } catch (e) {} await this.gone(ws); }
  async webSocketError(ws) { await this.gone(ws); }

  async hello(ws, att, msg) {
    const G = this.G, tok = String(msg.token || '').slice(0, 64);
    let pid = null;
    G.order.forEach(function (p) { if (G.players[p].id && G.players[p].id === tok) pid = p; });
    const before = JSON.parse(J(G));
    if (!pid) {
      if (G.phase !== 'lobby' || G.order.length >= R.MAX_PLAYERS || tok.length < 16) {
        try { ws.send(J({ t: 'full', reason: G.phase !== 'lobby' ? 'started' : 'full' })); ws.close(1000, 'full'); } catch (e) {}
        return;
      }
      pid = R.addPlayer(G, tok);
    }
    att.pid = pid; att.vis = msg.vis !== false; ws.serializeAttachment(att);
    G.players[pid].connected = true;
    R.checkNextReady(G);
    await this.publish(before);
  }
  // a phone's last connection closed: the player is offline, which is normal while the app is closed
  async gone(ws) {
    const G = await this.game(), a = ws.deserializeAttachment();
    if (!G || !a || !a.pid || !G.players[a.pid]) return;
    if (this.sockets(a.pid).some(function (o) { return o !== ws && o.readyState === 1; })) return;
    const before = JSON.parse(J(G));
    G.players[a.pid].connected = false;
    R.checkNextReady(G);
    await this.publish(before);
  }
  // leaving on purpose: the host ends the game for everyone; anyone else is taken out (as the host's phone used to)
  async leave(ws, me) {
    const G = this.G;
    if (me === 'host') return this.end();
    const before = JSON.parse(J(G)), liveMaker = G.round && G.round.maker === me && (G.phase === 'setcode' || G.phase === 'play');
    G.players[me].connected = false;
    if (G.phase === 'lobby' || !liveMaker) R.removePlayer(G, me); else R.checkNextReady(G);
    await this.publish(before);
    try { ws.close(1000, 'bye'); } catch (e) {}
  }
  async publish(before) {
    const G = this.G;
    await this.save();
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a || !a.pid) continue;
      if (!G.players[a.pid]) { try { ws.send(J({ t: 'kicked' })); ws.close(1000, 'kicked'); } catch (e) {} continue; }
      this.send(ws, a.pid);
    }
    this.ctx.waitUntil(this.notify(before));
  }
  async notify(before) {
    const G = this.G, jobs = [];
    if (!G) return;
    const subs = await this.ctx.storage.list({ prefix: 'sub:' });
    for (const [k] of subs) if (!G.players[k.slice(4)]) await this.ctx.storage.delete(k);     // players who left
    G.order.forEach(function (p) {
      const was = before && before.players[p] ? todo(before, p) : null, now = todo(G, p);
      if (now && (!was || was.key !== now.key)) jobs.push([p, now]);
    });
    for (const j of jobs) await this.push(j[0], j[1]);
  }
  // one notification to a player who isn't looking at the game
  async push(p, n) {
    if (!this.env.VAPID_JWK || this.looking(p)) return;
    const now = Date.now(), k = p + '|' + n.key;
    if (now - (this.sent[k] || 0) < 5000) return;
    this.sent[k] = now;
    const sub = await this.ctx.storage.get('sub:' + p);
    if (!sub) return;
    try {
      const status = await sendPush(this.env, sub, { title: 'Codebreaker ' + this.G.code, body: n.body, tag: 'cb-' + this.G.code, url: './#t=' + this.G.code });
      if (status === 404 || status === 410) await this.ctx.storage.delete('sub:' + p);
    } catch (e) {}
  }
  async subscribe(me, sub) {
    if (!sub || typeof sub.endpoint !== 'string' || !sub.keys || !sub.keys.p256dh || !sub.keys.auth || J(sub).length > 2000) return;
    let u;
    try { u = new URL(sub.endpoint); } catch (e) { return; }
    const local = this.env.DEV === '1' && u.hostname === '127.0.0.1';      // test/push.cjs receives pushes locally
    if (!local && (u.protocol !== 'https:' || !PUSH_HOSTS.some(function (re) { return re.test(u.hostname); }))) return;
    await this.ctx.storage.put('sub:' + me, { endpoint: sub.endpoint, keys: { p256dh: String(sub.keys.p256dh), auth: String(sub.keys.auth) } });
  }
  // a snowball or a snow shower for another player: passed on, or pushed if they aren't looking
  async fx(me, k, to) {
    const G = this.G, now = Date.now();
    if ((k !== 'ball' && k !== 'snow') || to === me || !G.players[to] || G.rules.style !== 'xmas') return;
    if (now - (this.fxAt[me] || 0) < 1200) return;
    this.fxAt[me] = now;
    for (const ws of this.sockets(to)) { try { ws.send(J({ t: 'fx', k: k, from: me })); } catch (e) {} }
    await this.push(to, { key: 'fx:' + now, body: nameOf(G, me) + (k === 'ball' ? ' threw a snowball at you!' : ' made it snow on you!') });
  }
}
