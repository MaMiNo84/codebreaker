(function () {
  'use strict';

  // ---------- constants ----------
  var COLORS = ['ruby', 'amber', 'jade', 'cobalt', 'plum', 'pearl'];
  var CN = { ruby: 'Ruby', amber: 'Amber', jade: 'Jade', cobalt: 'Cobalt', plum: 'Plum', pearl: 'Pearl', rose: 'Rose', aqua: 'Aqua' };
  // Levels: how many colours the code uses, whether a colour may repeat, and what a round's points are multiplied by.
  // Expert and Insane add two colours; players' own token colours stay the first six.
  var EXTRA = ['rose', 'aqua'];
  var LEVELS = ['normal', 'hard', 'expert', 'insane'];
  var LV = {
    normal: { name: 'Normal', n: 6, repeats: false, x: 1 },
    hard: { name: 'Hard', n: 6, repeats: true, x: 2 },
    expert: { name: 'Expert', n: 8, repeats: false, x: 3 },
    insane: { name: 'Insane', n: 8, repeats: true, x: 4 }
  };
  var ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var PREFIX = 'codebreaker-v4-', OLD_PREFIX = 'codebreaker-v3-';
  var MAX_PLAYERS = 6;
  var STYLE_NAMES = { noir: 'Noir', hacker: 'Hacker', xmas: 'Christmas' };
  // Santa's sleigh and reindeer as one silhouette (the Christmas style flies it across the sky)
  var SLEIGH = "<svg viewBox='0 0 240 62' width='100%' fill='currentColor' aria-hidden='true'><path d='M52 24 L113 31 M52 24 L158 28 M52 24 L203 25' stroke='currentColor' stroke-width='1' fill='none'/><path d='M4 55 Q0 47 9 47 L60 47 Q69 47 73 37 L77 37 Q74 52 61 53 L13 53 Q9 53 11 57 Z'/><path d='M15 47 L18 31 Q19 27 24 27 L57 27 Q65 27 63 35 L61 47 Z'/><circle cx='25' cy='22' r='9'/><path d='M37 28 Q37 17 46 16 Q54 17 54 28 Z'/><circle cx='47' cy='12' r='5'/><path d='M42 10 L53 9 L59 2 Z'/><circle cx='59.5' cy='2.5' r='2'/><ellipse cx='105' cy='34' rx='13' ry='5.5'/><path d='M113 31 L119 23 L125 23 L127 26 L121 27 L117 35 Z'/><path d='M119 23 L116 15 M117 19 L113 17 M122 23 L123 14 M123 19 L127 16' stroke='currentColor' stroke-width='1.4' stroke-linecap='round' fill='none'/><path d='M112 37 L121 41 L126 39 M110 38 L117 44 M98 37 L89 40 L84 38 M100 38 L92 44' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' fill='none'/><circle cx='92' cy='32' r='1.8'/><ellipse cx='150' cy='31' rx='13' ry='5.5'/><path d='M158 28 L164 20 L170 20 L172 23 L166 24 L162 32 Z'/><path d='M164 20 L161 12 M162 16 L158 14 M167 20 L168 11 M168 16 L172 13' stroke='currentColor' stroke-width='1.4' stroke-linecap='round' fill='none'/><path d='M157 34 L166 38 L171 36 M155 35 L162 41 M143 34 L134 37 L129 35 M145 35 L137 41' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' fill='none'/><circle cx='137' cy='29' r='1.8'/><ellipse cx='195' cy='28' rx='13' ry='5.5'/><path d='M203 25 L209 17 L215 17 L217 20 L211 21 L207 29 Z'/><path d='M209 17 L206 9 M207 13 L203 11 M212 17 L213 8 M213 13 L217 10' stroke='currentColor' stroke-width='1.4' stroke-linecap='round' fill='none'/><path d='M202 31 L211 35 L216 33 M200 32 L207 38 M188 31 L179 34 L174 32 M190 32 L182 38' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' fill='none'/><circle cx='182' cy='26' r='1.8'/><circle class='rudolph' cx='218' cy='20' r='2.3' fill='#FF3B3B'/></svg>";
  var LS = { host: 'codebreaker.host.v3', guest: 'codebreaker.guest.v3', profile: 'codebreaker.profile.v1', tips: 'codebreaker.tips.v2', style: 'codebreaker.style.v1', sound: 'codebreaker.sound.v1', music: 'codebreaker.music.v1', tilt: 'codebreaker.tilt.v1' };
  var app = document.getElementById('app');

  var store = {
    get: function (k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function randInt(n) { var a = new Uint32Array(1); crypto.getRandomValues(a); return a[0] % n; }
  function randCode() { var s = ''; for (var i = 0; i < 4; i++) s += ALPH[randInt(ALPH.length)]; return s; }
  function randToken() { var a = new Uint8Array(12); crypto.getRandomValues(a); return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function cleanCode(s) { return String(s || '').toUpperCase().split('').filter(function (ch) { return ALPH.indexOf(ch) >= 0; }).join('').slice(0, 4); }
  function cleanName(s) { return String(s || '').replace(/[\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 14); }
  function okColor(c) { return COLORS.indexOf(c) >= 0; }
  function palette(lv) { return LV[lv] && LV[lv].n === 8 ? COLORS.concat(EXTRA) : COLORS; }
  function lvText(lv) { var l = LV[lv]; return l.n + ' colours, ' + (l.repeats ? 'repeats allowed' : 'each colour once'); }
  function okIdx(i) { return typeof i === 'number' && i >= 0 && i < 4 && Math.floor(i) === i; }
  function count(arr, v) { return arr.filter(function (x) { return x === v; }).length; }
  function fmt(n) { n = n || 0; return n < 0 ? '−' + (-n) : String(n); }
  function pts(n) { return n + ' point' + (n === 1 ? '' : 's'); }
  function peerOpts() {
    var q = new URLSearchParams(location.search), o = { debug: 0 };
    if (q.get('peerhost')) { o.host = q.get('peerhost'); o.port = +(q.get('peerport') || 9000); o.path = q.get('peerpath') || '/'; o.secure = q.get('peersecure') === '1'; }
    return o;
  }
  function localStyle() { var v = store.get(LS.style); return STYLE_NAMES[v] ? v : (xmasSeason() ? 'xmas' : 'noir'); }
  // 15 November to 6 January: a phone that never picked a style starts in Christmas
  function xmasSeason() { var d = new Date(), m = d.getMonth(), day = d.getDate(); return (m === 10 && day >= 15) || m === 11 || (m === 0 && day <= 6); }
  function joinUrl(code) { return location.origin + location.pathname + location.search + '#t=' + code; }

  // ---------- shared round helpers (host rules and every phone's screens) ----------
  function boardIdFor(R, pid) {
    if (!R) return null;
    if (R.mode === 'team') return R.crackers.indexOf(pid) >= 0 ? 'team' : null;
    return R.boards[pid] ? pid : null;
  }
  // the game's level (a save from before levels had a repeat-colours switch instead), and the round's
  function gameLevel(G) { return LV[G.rules.level] ? G.rules.level : (G.rules.repeats === false ? 'normal' : 'hard'); }
  function roundLevel(G) { var R = G.round; return R && LV[R.level] ? R.level : gameLevel(G); }
  function turnPid(R, bid) {
    if (bid !== 'team') return bid;
    var b = R.boards.team;
    return R.crackers.length ? R.crackers[b.turn % R.crackers.length] : null;
  }

  // ---------- game rules (run on the host phone only) ----------
  function newGame(code, prof) {
    var tok = okColor(prof && prof.token) ? prof.token : 'jade';
    return {
      v: 3, code: code, game: 0, seq: 0, tick: 0, phase: 'lobby',
      players: { host: { name: cleanName(prof && prof.name), token: tok, ready: false, connected: true, id: null } },
      order: ['host'],
      rules: { turns: 2, scoring: 'maker', mode: 'own', finish: 'all', rows: 10, level: 'normal', pick: 'host', check: 'each', penalty: 1, hints: 2, hintCost: 1, style: localStyle() },
      firstMaker: 'host', scores: {}, history: [], makers: [], round: null, nextReady: {},
      hintLog: {}, notices: []
    };
  }
  function freeToken(G) {
    for (var i = 0; i < COLORS.length; i++) {
      var c = COLORS[i];
      if (!G.order.some(function (p) { return G.players[p].token === c; })) return c;
    }
    return COLORS[0];
  }
  function addPlayer(G, id) {
    var pid = 'g' + (++G.seq);
    G.players[pid] = { name: '', token: freeToken(G), ready: false, connected: true, id: id };
    G.order.push(pid);
    return pid;
  }
  function notice(G, text) { G.notices.push({ id: ++G.tick, text: text }); G.notices = G.notices.slice(-6); }
  function removePlayer(G, pid) {
    if (pid === 'host' || !G.players[pid]) return false;
    var R = G.round;
    delete G.players[pid];
    G.order = G.order.filter(function (p) { return p !== pid; });
    delete G.nextReady[pid]; delete G.scores[pid];
    if (G.firstMaker === pid) G.firstMaker = 'host';
    if (R) {
      var n = R.n;
      G.makers = G.makers.filter(function (m, i) { return i < n || m !== pid; });
      var ci = R.crackers.indexOf(pid);
      if (ci >= 0) {
        if (R.mode === 'team') {
          var b = R.boards.team, cur = b.turn % R.crackers.length;
          R.crackers.splice(ci, 1);
          b.turn = ci < cur ? cur - 1 : cur;
          if (!R.crackers.length && G.phase === 'play') { b.state = 'done'; b.cracked = false; }
          else if (b.state === 'guessing' && ci === cur) { b.cur = [null, null, null, null]; b.log = []; }
          if (R.crackers.length) b.turn = b.turn % R.crackers.length;
        } else {
          R.crackers.splice(ci, 1);
          delete R.boards[pid];
        }
      }
    }
    if (R && G.phase === 'level' && R.picker === pid) {
      R.picker = pickerOf(G);
      if (!R.picker) { R.level = gameLevel(G); G.phase = 'setcode'; }
    }
    checkRoundEnd(G);
    checkNextReady(G);
    return true;
  }
  // The host sets the game up; it can start once the host has a name and every other player is in and ready.
  function lobbyReady(G) { return G.order.length >= 2 && !!G.players.host.name && G.order.every(function (p) { var x = G.players[p]; return p === 'host' || (x.connected && x.ready && x.name); }); }
  function unready(G) { G.order.forEach(function (p) { if (p !== 'host') G.players[p].ready = false; }); }
  function emptyBoard() { return { guesses: [], cur: [null, null, null, null], keys: [], state: 'guessing', log: [], check: 0, q: 0, cracked: false, turn: 0 }; }
  function startGame(G) {
    var len = G.order.length, idx = Math.max(0, G.order.indexOf(G.firstMaker));
    G.makers = [];
    for (var t = 0; t < G.rules.turns; t++) for (var k = 0; k < len; k++) G.makers.push(G.order[(idx + k) % len]);
    G.scores = {}; G.order.forEach(function (p) { G.scores[p] = 0; });
    G.history = []; G.hintLog = {}; G.notices = []; G.game = (G.game || 0) + 1;
    startRound(G, 1);
  }
  function startRound(G, n) {
    var maker = G.makers[n - 1], mi = G.order.indexOf(maker), crackers = [];
    for (var k = 1; k < G.order.length; k++) crackers.push(G.order[(mi + k) % G.order.length]);
    var mode = crackers.length > 1 && G.rules.mode === 'team' ? 'team' : 'own', boards = {};
    if (mode === 'team') boards.team = emptyBoard();
    else crackers.forEach(function (p) { boards[p] = emptyBoard(); });
    G.round = { n: n, maker: maker, crackers: crackers, mode: mode, secret: [null, null, null, null], boards: boards, result: null, penalty: 0, level: null, picker: null };
    G.nextReady = {};
    if (G.rules.pick === 'breaker') { G.round.picker = pickerOf(G); G.phase = 'level'; }
    if (!G.round.picker) { G.round.level = gameLevel(G); G.phase = 'setcode'; }
  }
  // The Codebreaker who is furthest behind picks the level (on a tie, the first after the Codemaker). Someone offline
  // only picks when nobody else can.
  function pickerOf(G) {
    var R = G.round, on = R.crackers.filter(function (p) { return G.players[p] && G.players[p].connected; });
    var pool = on.length ? on : R.crackers.filter(function (p) { return G.players[p]; });
    return pool.reduce(function (best, p) { return best === null || (G.scores[p] || 0) < (G.scores[best] || 0) ? p : best; }, null);
  }
  function feedback(secret, guess) {
    var b = 0, w = 0, sc = {}, gc = {}, i;
    for (i = 0; i < 4; i++) {
      if (secret[i] === guess[i]) b++;
      else { sc[secret[i]] = (sc[secret[i]] || 0) + 1; gc[guess[i]] = (gc[guess[i]] || 0) + 1; }
    }
    for (var c in gc) w += Math.min(gc[c], sc[c] || 0);
    return { b: b, w: w };
  }
  function checkRoundEnd(G) {
    var R = G.round;
    if (!R || G.phase !== 'play') return;
    var ids = Object.keys(R.boards);
    if (ids.every(function (id) { return R.boards[id].state === 'done'; })) finishRound(G);
  }
  // Two ways to score, picked by the host:
  //  'maker'   (the original board game) the Codemaker gets 1 point per guess used on every board, +1 per board that never cracks it.
  //  'breaker' a Codebreaker who cracks the code gets (rows - guesses used + 1): guess 1 is worth the most, the last row 1, not cracked 0.
  //            On a shared board every Codebreaker on the team gets the team's points. The Codemaker scores nothing.
  // Either way the round's level multiplies those points (Normal x1, Hard x2, Expert x3, Insane x4).
  // Hints cost the asker and corrected scores cost the Codemaker, at any level.
  function scoringOf(G) { return G.rules.scoring === 'breaker' ? 'breaker' : 'maker'; }
  function finishRound(G) {
    var R = G.round, results = {}, makerPts = 0, scoring = scoringOf(G), lv = roundLevel(G), x = LV[lv].x;
    Object.keys(R.boards).forEach(function (id) {
      var b = R.boards[id], used = b.guesses.length, wrong = [], p;
      if (scoring === 'breaker') {
        p = b.cracked ? (G.rules.rows - used + 1) * x : 0;
        (id === 'team' ? R.crackers : [id]).forEach(function (q) { if (G.scores[q] !== undefined) G.scores[q] += p; });
      } else {
        p = (R.firstWin ? (id === R.firstWin ? used : 0) : used + (b.cracked ? 0 : 1)) * x;
        makerPts += p;
      }
      b.guesses.forEach(function (g, i) {
        var f = feedback(R.secret, g.pegs);
        if (f.b !== count(g.keys, 'b') || f.w !== count(g.keys, 'w')) wrong.push(i + 1);
      });
      results[id] = { name: id === 'team' ? 'Team' : (G.players[id] ? G.players[id].name : ''), cracked: b.cracked, stopped: !!(R.firstWin && id !== R.firstWin), used: used, pts: p, wrong: wrong, fixed: b.guesses.filter(function (g) { return g.fixed; }).length };
    });
    if (G.scores[R.maker] !== undefined) G.scores[R.maker] += makerPts;
    R.result = { results: results, makerPts: makerPts, penalty: R.penalty, firstWin: R.firstWin || null, scoring: scoring, level: lv };
    G.history.push({ n: R.n, maker: R.maker, makerName: G.players[R.maker] ? G.players[R.maker].name : '', makerPts: makerPts, penalty: R.penalty, mode: R.mode, results: results, scoring: scoring, level: lv });
    G.phase = 'reveal'; G.nextReady = {};
  }
  function checkNextReady(G) {
    if (G.phase !== 'reveal' || !G.round || G.round.n >= G.makers.length) return;
    var need = G.order.filter(function (p) { return G.players[p].connected; });
    if (need.length && need.every(function (p) { return G.nextReady[p]; })) startRound(G, G.round.n + 1);
  }
  function logLine(b, s) { b.log.unshift(s.charAt(0).toUpperCase() + s.slice(1)); b.log = b.log.slice(0, 2); }
  function hintsCharged(G, pid) { return (G.hintLog[pid] || []).filter(function (h) { return h.kind !== 'nothing'; }).length; }
  // A hint only explains key pegs the player already has: which guessed peg was right, or which colour is elsewhere.
  function makeHint(G, pid, bid) {
    var R = G.round, b = R.boards[bid], mine = (G.hintLog[pid] || []).filter(function (h) { return h.n === R.n; });
    var knownPos = mine.filter(function (h) { return h.kind === 'right'; }).map(function (h) { return h.i; });
    var knownCol = mine.filter(function (h) { return h.kind === 'elsewhere'; }).map(function (h) { return h.c; });
    var r, i, g, c;
    for (r = b.guesses.length - 1; r >= 0; r--) {
      g = b.guesses[r];
      for (i = 0; i < 4; i++) if (g.pegs[i] === R.secret[i] && knownPos.indexOf(i) < 0) return { n: R.n, r: r, i: i, c: g.pegs[i], kind: 'right' };
    }
    for (r = b.guesses.length - 1; r >= 0; r--) {
      g = b.guesses[r];
      for (i = 0; i < 4; i++) {
        c = g.pegs[i];
        if (c === R.secret[i] || R.secret.indexOf(c) < 0 || knownCol.indexOf(c) >= 0) continue;
        // skip a colour whose only copies in the code are already confirmed as right positions
        var open = R.secret.some(function (s, j) { return s === c && knownPos.indexOf(j) < 0; });
        if (open) return { n: R.n, r: r, i: i, c: c, kind: 'elsewhere' };
      }
    }
    return { n: R.n, kind: 'nothing' };
  }

  function reduce(G, who, a) {
    if (!a || typeof a.type !== 'string') return false;
    var R = G.round, P = G.players[who], isHost = who === 'host';
    if (!P) return false;
    var maker = !!R && R.maker === who, bid = boardIdFor(R, who), b = bid ? R.boards[bid] : null, t, c;
    var myTurn = !!b && turnPid(R, bid) === who;
    switch (a.type) {
      case 'profile':
        if (G.phase !== 'lobby') return false;
        if (typeof a.name === 'string') P.name = cleanName(a.name);
        if (okColor(a.token) && !G.order.some(function (p) { return p !== who && G.players[p].token === a.token; })) P.token = a.token;
        return true;
      case 'ready':
        if (G.phase !== 'lobby' || (a.on && !P.name)) return false;
        P.ready = !!a.on; return true;
      case 'firstMaker':
        if (!isHost || G.phase !== 'lobby' || !G.players[a.p]) return false;
        G.firstMaker = a.p; return true;
      case 'rules':
        // only the host sets the game up; a change sends everyone who was ready back to look at it again
        if (!isHost || G.phase !== 'lobby') return false;
        if ([1, 2, 3].indexOf(a.turns) >= 0) G.rules.turns = a.turns;
        if (a.mode === 'own' || a.mode === 'team') G.rules.mode = a.mode;
        if (a.finish === 'all' || a.finish === 'first') G.rules.finish = a.finish;
        if (a.scoring === 'maker' || a.scoring === 'breaker') G.rules.scoring = a.scoring;
        // Codebreakers pick the level to earn more for cracking it, so that only goes with "Codebreakers score"
        if (LV[a.level]) { G.rules.level = a.level; delete G.rules.repeats; }
        if (a.pick === 'host' || a.pick === 'breaker') G.rules.pick = a.pick;
        if (a.pick === 'breaker') G.rules.scoring = 'breaker';
        if (a.scoring === 'maker') G.rules.pick = 'host';
        if (STYLE_NAMES[a.style]) G.rules.style = a.style;
        if ([8, 10, 12].indexOf(a.rows) >= 0) G.rules.rows = a.rows;
        if (['off', 'reveal', 'each'].indexOf(a.check) >= 0) G.rules.check = a.check;
        if ([1, 2, 3].indexOf(a.penalty) >= 0) G.rules.penalty = a.penalty;
        if ([0, 1, 2, 3, 5].indexOf(a.hints) >= 0) G.rules.hints = a.hints;
        if ([1, 2, 3].indexOf(a.hintCost) >= 0) G.rules.hintCost = a.hintCost;
        unready(G); return true;
      case 'start':
        if (!isHost || G.phase !== 'lobby' || !lobbyReady(G)) return false;
        if (!G.players[G.firstMaker]) G.firstMaker = 'host';
        startGame(G); return true;
      case 'level':
        // the picker chooses; the host can choose for a picker whose phone is offline
        if (G.phase !== 'level' || !LV[a.lv] || !(who === R.picker || (isHost && G.players[R.picker] && !G.players[R.picker].connected))) return false;
        R.level = a.lv; G.phase = 'setcode'; return true;
      case 'secret':
        if (G.phase !== 'setcode' || !maker || !okIdx(a.i)) return false;
        c = a.c == null ? null : a.c;
        if (c !== null && palette(roundLevel(G)).indexOf(c) < 0) return false;
        if (c && !LV[roundLevel(G)].repeats && R.secret.some(function (x, j) { return x === c && j !== a.i; })) return false;
        R.secret[a.i] = c; return true;
      case 'secretAll':
        if (G.phase !== 'setcode' || !maker || !Array.isArray(a.code) || a.code.length !== 4) return false;
        if (!a.code.every(function (x) { return palette(roundLevel(G)).indexOf(x) >= 0; })) return false;
        if (!LV[roundLevel(G)].repeats && new Set(a.code).size !== 4) return false;
        R.secret = a.code.slice(); return true;
      case 'lock':
        if (G.phase !== 'setcode' || !maker || R.secret.some(function (x) { return !x; })) return false;
        G.phase = 'play'; checkRoundEnd(G); return true;
      case 'peg':
        if (G.phase !== 'play' || !b || !myTurn || b.state !== 'guessing' || !okIdx(a.i)) return false;
        c = a.c == null ? null : a.c;
        if (c !== null && palette(roundLevel(G)).indexOf(c) < 0) return false;
        var prev = b.cur[a.i];
        if (prev === c) return false;
        b.cur[a.i] = c;
        logLine(b, (R.mode === 'team' ? P.name + ' ' : '') + (c ? 'placed ' + CN[c] + ' in position ' + (a.i + 1) : 'took ' + CN[prev] + ' out of position ' + (a.i + 1)));
        return true;
      case 'clearRow':
        if (G.phase !== 'play' || !b || !myTurn || b.state !== 'guessing') return false;
        b.cur = [null, null, null, null]; logLine(b, 'Cleared the row'); return true;
      case 'handOver':
        if (G.phase !== 'play' || !b || !myTurn || b.state !== 'guessing' || b.cur.some(function (x) { return !x; })) return false;
        b.state = 'scoring'; b.keys = []; b.check = 0; b.q = ++G.tick; return true;
      case 'hint':
        if (G.phase !== 'play' || !b || !b.guesses.length || b.state === 'done') return false;
        if (hintsCharged(G, who) >= G.rules.hints) return false;
        var h = makeHint(G, who, bid);
        G.hintLog[who] = (G.hintLog[who] || []).concat([h]);
        if (h.kind !== 'nothing') {
          G.scores[who] = (G.scores[who] || 0) - G.rules.hintCost;
          logLine(b, P.name + ' used a hint (' + fmt(-G.rules.hintCost) + ')');
        }
        return true;
      case 'key':
        if (G.phase !== 'play' || !maker) return false;
        t = R.boards[a.b];
        if (!t || t.state !== 'scoring' || (a.k !== 'b' && a.k !== 'w') || t.keys.length >= 4) return false;
        t.keys.push(a.k); return true;
      case 'unkey':
        if (G.phase !== 'play' || !maker) return false;
        t = R.boards[a.b];
        if (!t || t.state !== 'scoring' || typeof a.i !== 'number' || a.i < 0 || a.i >= t.keys.length) return false;
        t.keys.splice(a.i, 1); return true;
      case 'clearKeys':
        if (G.phase !== 'play' || !maker) return false;
        t = R.boards[a.b];
        if (!t || t.state !== 'scoring') return false;
        t.keys = []; return true;
      case 'handBack':
        if (G.phase !== 'play' || !maker) return false;
        t = R.boards[a.b];
        if (!t || t.state !== 'scoring') return false;
        var keys = t.keys.slice().sort();
        if (G.rules.check === 'each') {
          var f = feedback(R.secret, t.cur);
          if (count(keys, 'b') !== f.b || count(keys, 'w') !== f.w) { t.check++; return true; }
        }
        var placer = turnPid(R, a.b), k = t.guesses.length + 1;
        t.guesses.push({ pegs: t.cur.slice(), keys: keys, by: placer, fixed: t.check });
        if (t.check) {
          var pen = t.check * G.rules.penalty;
          G.scores[R.maker] = (G.scores[R.maker] || 0) - pen;
          R.penalty += pen;
          notice(G, (G.players[R.maker].name || 'The Codemaker') + ' scored ' + (G.players[placer] ? G.players[placer].name + '’s ' : 'the ') + 'guess ' + k + ' wrong, then corrected it (' + fmt(-pen) + ')');
        }
        t.cur = [null, null, null, null]; t.keys = []; t.log = []; t.check = 0;
        if (keys.length === 4 && keys.every(function (x) { return x === 'b'; })) {
          t.state = 'done'; t.cracked = true;
          if (R.mode === 'own' && G.rules.finish === 'first' && Object.keys(R.boards).length > 1 && !R.firstWin) {
            R.firstWin = a.b;
            Object.keys(R.boards).forEach(function (id) {
              var o = R.boards[id];
              if (id !== a.b && o.state !== 'done') { o.state = 'done'; o.stopped = true; o.cur = [null, null, null, null]; o.keys = []; }
            });
          }
        }
        else if (t.guesses.length >= G.rules.rows) t.state = 'done';
        else { t.state = 'guessing'; if (a.b === 'team') t.turn = (t.turn + 1) % R.crackers.length; }
        checkRoundEnd(G); return true;
      case 'nextReady':
        if (G.phase !== 'reveal' || R.n >= G.makers.length) return false;
        G.nextReady[who] = true; checkNextReady(G); return true;
      case 'rematch':
        if (!isHost || G.phase !== 'reveal' || R.n < G.makers.length) return false;
        G.order.slice().forEach(function (p) { if (!G.players[p].connected) removePlayer(G, p); });
        G.round = null; G.makers = []; G.phase = 'lobby'; return true;
      case 'kick':
        if (!isHost || a.p === 'host' || !G.players[a.p] || G.players[a.p].connected) return false;
        if (R && R.maker === a.p && (G.phase === 'setcode' || G.phase === 'play')) return false;
        return removePlayer(G, a.p);
    }
    return false;
  }
  // What one phone may see: a Codebreaker never receives the secret, never another player's hints,
  // and with "own boards" never another Codebreaker's pegs while the round is on.
  function viewFor(G, pid) {
    var V = JSON.parse(JSON.stringify(G));
    V.order.forEach(function (p) { delete V.players[p].id; });
    V.hintCount = {}; V.order.forEach(function (p) { V.hintCount[p] = hintsCharged(G, p); });
    var own = V.hintLog[pid] || []; V.hintLog = {}; V.hintLog[pid] = own;
    var R = V.round;
    if (R && (V.phase === 'setcode' || V.phase === 'play') && R.maker !== pid) {
      R.secret = R.secret.map(function (c) { return c ? 'x' : null; });
      // Key pegs still being placed stay on the Codemaker's phone: the order (and the moment) each one goes in
      // would tell a Codebreaker which position it is about. They arrive all at once, gold first, on hand-back.
      Object.keys(R.boards).forEach(function (id) { if (R.boards[id].keys) R.boards[id].keys = []; });
      if (R.mode !== 'team') {
        Object.keys(R.boards).forEach(function (id) {
          if (id === pid) return;
          var b = R.boards[id];
          R.boards[id] = { summary: true, state: b.state, used: b.guesses.length, cracked: b.cracked, stopped: !!b.stopped, q: b.q };
        });
      }
    }
    return V;
  }

  // ---------- sound: everything is synthesised with Web Audio, no files ----------
  var SFX = (function () {
    var ctx = null, master = null, fxBus = null, mBus = null, rev = null, dly = null, revSend = null, dlySend = null, fxRev = null, fxDly = null, noiseBuf = null, last = {}, roomFor = '';
    function on() { return store.get(LS.sound) !== false; }
    function musicOn() { return store.get(LS.music) !== false; }
    function theme() { var t = document.documentElement.getAttribute('data-theme'); return t === 'hacker' || t === 'xmas' ? t : 'noir'; }
    function hacker() { return theme() === 'hacker'; }
    function build() {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      // a brick-wall limiter: transparent below -2 dB, so stacked sounds never clip a phone speaker
      var comp = ctx.createDynamicsCompressor(); comp.threshold.value = -2; comp.knee.value = 0; comp.ratio.value = 20; comp.attack.value = 0.001; comp.release.value = 0.1; comp.connect(ctx.destination);
      master = ctx.createGain(); master.gain.value = 1.8; master.connect(comp);
      fxBus = ctx.createGain(); fxBus.gain.value = 0.35; fxBus.connect(master);
      mBus = ctx.createGain(); mBus.gain.value = 0.0001; mBus.connect(master);
      // noir plays in a smoky room, hacker through a dotted-eighth echo
      rev = ctx.createConvolver();
      var len = Math.floor(ctx.sampleRate * 2.2), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c); for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
      rev.buffer = ir; rev.connect(master);
      dly = ctx.createDelay(1);
      var fb = ctx.createGain(), dlf = ctx.createBiquadFilter(); dlf.type = 'lowpass'; dlf.frequency.value = 2600; fb.gain.value = 0.36;
      dly.connect(dlf); dlf.connect(fb); fb.connect(dly); dlf.connect(master);
      revSend = ctx.createGain(); dlySend = ctx.createGain(); fxRev = ctx.createGain(); fxDly = ctx.createGain();
      [revSend, dlySend, fxRev, fxDly].forEach(function (g) { g.gain.value = 0; });
      mBus.connect(revSend); revSend.connect(rev); mBus.connect(dlySend); dlySend.connect(dly);
      fxBus.connect(fxRev); fxRev.connect(rev); fxBus.connect(fxDly); fxDly.connect(dly);
      var n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
      var nd = noiseBuf.getChannelData(0); for (var j = 0; j < n; j++) nd[j] = Math.random() * 2 - 1;
      return true;
    }
    function room() {
      var th = theme().charAt(0);
      if (!ctx || th === roomFor) return;
      roomFor = th;
      var h = th === 'h', x = th === 'x', t = ctx.currentTime;
      revSend.gain.setTargetAtTime(h ? 0.04 : (x ? 0.3 : 0.5), t, 0.2); dlySend.gain.setTargetAtTime(h ? 0.26 : 0, t, 0.2);
      fxRev.gain.setTargetAtTime(h ? 0 : (x ? 0.3 : 0.22), t, 0.2); fxDly.gain.setTargetAtTime(h ? 0.12 : 0, t, 0.2);
      dly.delayTime.setValueAtTime(h ? (60 / 112) * 0.75 : 0.3, t);
    }
    function unlock() {
      if (!on() && !musicOn()) return;
      try {
        if (!ctx && !build()) return;
        if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume();
        room(); load();
        if (musicOn()) start();
      } catch (e) {}
    }
    function ready() { return on() && ctx && ctx.state === 'running'; }
    function tone(type, f0, f1, dur, vol, delay) {
      var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
      if (type === 'square') vol *= 3.6; // hacker blips are square waves: lift them to sit with noir's level
      o.type = type; o.frequency.setValueAtTime(f0, t);
      if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + dur + 0.03);
    }
    function noise(dur, vol, delay, ftype, freq, q) {
      var t = ctx.currentTime + (delay || 0), n = Math.max(1, Math.floor(ctx.sampleRate * dur)), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
      var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = buf; f.type = ftype || 'bandpass'; f.frequency.value = freq || 2000; f.Q.value = q || 1; g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(fxBus); src.start(t);
    }
    // a filtered noise swell that glides from one pitch to another: whooshes and risers
    function sweep(dur, vol, f0, f1, delay, q) {
      var t = ctx.currentTime + (delay || 0), src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf; src.loop = true; f.type = 'bandpass'; f.Q.value = q || 1.2;
      f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(f); f.connect(g); g.connect(fxBus); src.start(t); src.stop(t + dur + 0.05);
    }
    // a detuned chord through a closing filter: brass stabs and synth hits
    function stab(freqs, dur, vol, c0, c1, delay, type) {
      var t = ctx.currentTime + (delay || 0), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'lowpass'; f.Q.value = 1.5; f.frequency.setValueAtTime(c0, t); f.frequency.exponentialRampToValueAtTime(c1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      f.connect(g); g.connect(fxBus);
      freqs.forEach(function (fr) { [-7, 7].forEach(function (dt) { var o = ctx.createOscillator(); o.type = type || 'sawtooth'; o.frequency.value = fr; o.detune.value = dt; o.connect(f); o.start(t); o.stop(t + dur + 0.05); }); });
    }
    var lib = {
      peg: function () { if (hacker()) tone('square', 1250, 950, 0.05, 0.06); else { noise(0.03, 0.5, 0, 'bandpass', 2600, 2); tone('sine', 190, 90, 0.08, 0.22); } },
      key: function () { if (hacker()) tone('square', 1900, null, 0.04, 0.05); else { noise(0.02, 0.35, 0, 'highpass', 4200, 1); tone('sine', 950, 620, 0.05, 0.07); } },
      tick: function () { if (hacker()) tone('square', 880, null, 0.07, 0.06); else { noise(0.025, 0.45, 0, 'bandpass', 3600, 5); tone('sine', 1300, null, 0.03, 0.05); } },
      go: function () { if (hacker()) { tone('square', 660, null, 0.08, 0.06); tone('square', 1320, null, 0.22, 0.06, 0.09); } else { tone('sine', 98, 49, 0.4, 0.4); noise(0.12, 0.5, 0, 'lowpass', 500, 1); } },
      lock: function () { if (hacker()) { tone('square', 440, null, 0.06, 0.06); tone('square', 660, null, 0.06, 0.06, 0.07); tone('square', 990, null, 0.1, 0.06, 0.14); } else { tone('sine', 90, 45, 0.25, 0.45); noise(0.08, 0.6, 0, 'lowpass', 600, 1); noise(0.03, 0.45, 0.12, 'bandpass', 3000, 3); } },
      shield: function () { if (hacker()) { for (var i = 0; i < 10; i++) tone('square', 300 + Math.random() * 1600, null, 0.03, 0.045, i * 0.045); } else { noise(0.55, 0.35, 0, 'bandpass', 700, 0.7); tone('sine', 72, 40, 0.3, 0.42, 0.5); noise(0.04, 0.55, 0.5, 'bandpass', 2600, 3); } },
      cracked: function () { if (hacker()) { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone('square', f, null, 0.12, 0.06, i * 0.09); }); } else { for (var i = 0; i < 4; i++) { tone('triangle', 640, 960, 0.38, 0.3, i * 0.42); tone('triangle', 960, 640, 0.38, 0.3, i * 0.42 + 0.2); } } },
      denied: function () { if (hacker()) { tone('square', 220, null, 0.2, 0.08); tone('square', 156, null, 0.4, 0.08, 0.22); } else { tone('sine', 110, 70, 0.7, 0.35); noise(0.35, 0.25, 0, 'lowpass', 280, 1); } },
      stamp: function () { tone('sine', 130, 50, 0.2, 0.5); noise(0.07, 0.6, 0, 'lowpass', 900, 1); },
      flash: function () { if (hacker()) { for (var i = 0; i < 6; i++) tone('square', 2000 + Math.random() * 1500, null, 0.02, 0.03, i * 0.025); } else { noise(0.05, 0.4, 0, 'highpass', 3000, 0.7); noise(0.18, 0.18, 0.06, 'bandpass', 1800, 0.8); } },
      alert: function () { if (hacker()) { tone('square', 300, null, 0.1, 0.06); tone('square', 300, null, 0.1, 0.06, 0.15); } else tone('triangle', 440, 300, 0.35, 0.15); },
      hohoho: function () {}, toss: function () {}, splat: function () {}, parade: function () {}, march: function () {}, gust: function () {}, dash: function () {},
      pop: function () {}, peek: function () {}, brr: function () {}, snowfall: function () {},
      tap: function () { if (hacker()) tone('square', 2400, null, 0.022, 0.025); else { noise(0.016, 0.22, 0, 'bandpass', 1700, 3); tone('sine', 380, 240, 0.045, 0.06); } },
      pick: function () { if (hacker()) tone('square', 900, 1600, 0.05, 0.04); else { noise(0.02, 0.35, 0, 'bandpass', 3300, 4); tone('sine', 520, 820, 0.06, 0.08); } },
      lift: function () { if (hacker()) tone('square', 1300, 520, 0.07, 0.04); else { tone('sine', 300, 560, 0.08, 0.1); noise(0.02, 0.28, 0, 'bandpass', 2400, 3); } },
      whoosh: function () { if (hacker()) { sweep(0.32, 0.4, 5000, 500, 0, 2); tone('square', 1400, 220, 0.25, 0.025); } else sweep(0.5, 0.55, 260, 2600, 0, 1.1); },
      shuffle: function () { for (var i = 0; i < 6; i++) { if (hacker()) tone('square', 700 + Math.random() * 1400, null, 0.025, 0.035, i * 0.05); else noise(0.025, 0.4, i * 0.06, 'bandpass', 1800 + Math.random() * 1600, 3); } },
      turn: function () { if (hacker()) { tone('square', 880, null, 0.07, 0.05); tone('square', 1760, null, 0.14, 0.05, 0.08); } else { tone('sine', 587, null, 0.9, 0.13); tone('sine', 880, null, 1.1, 0.11, 0.13); tone('sine', 2348, null, 0.3, 0.02, 0.13); } },
      hint: function () { if (hacker()) { for (var i = 0; i < 8; i++) tone('square', 600 + Math.random() * 1800, null, 0.03, 0.03, i * 0.04); tone('square', 1568, null, 0.18, 0.05, 0.36); } else [1319, 1047, 880, 698].forEach(function (f, i) { tone('sine', f, null, 0.8, 0.08, i * 0.13); }); },
      join: function () { if (hacker()) { tone('square', 523, null, 0.06, 0.05); tone('square', 784, null, 0.06, 0.05, 0.08); tone('square', 1047, null, 0.12, 0.05, 0.16); } else { for (var i = 0; i < 2; i++) { noise(0.06, 0.7, i * 0.16, 'lowpass', 420, 1); tone('sine', 150, 90, 0.1, 0.35, i * 0.16); } } },
      sting: function () {
        if (hacker()) { sweep(0.9, 0.35, 300, 7000, 0, 3); tone('sawtooth', 70, 1800, 0.85, 0.05); tone('sine', 150, 38, 0.9, 0.6, 0.9); stab([220, 330, 440], 1.4, 0.07, 3200, 300, 0.9, 'square'); for (var i = 0; i < 8; i++) tone('square', 1500 + Math.random() * 2500, null, 0.02, 0.03, 0.9 + i * 0.03); }
        else { sweep(1.1, 0.25, 6000, 9000, 0, 0.5); tone('sine', 82, 36, 1.4, 0.6, 0.95); noise(0.5, 0.5, 0.95, 'lowpass', 300, 1); stab([146.8, 220, 311.1, 349.2], 1.9, 0.09, 2600, 380, 0.95); noise(1.6, 0.18, 1, 'highpass', 6500, 0.7); }
      },
      fanfare: function () {
        if (hacker()) [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach(function (f, i) { tone('square', f, null, 0.14, 0.05, i * 0.1); });
        else { stab([293.7, 370, 440, 554.4], 0.5, 0.08, 3000, 900, 0); stab([293.7, 370, 440, 659.3], 2.2, 0.09, 3400, 500, 0.55); tone('sine', 73.4, null, 1.6, 0.4, 0.55); }
      }
    };
    // a struck bell: a few inharmonic partials that die away at different speeds
    function bell(f, dur, vol, delay) {
      var t = ctx.currentTime + (delay || 0);
      [[1, 1, 1], [2.76, 0.32, 0.45], [5.4, 0.12, 0.22], [0.5, 0.15, 0.7]].forEach(function (p) {
        var o = ctx.createOscillator(), g = ctx.createGain(), d = dur * p[2];
        o.type = 'sine'; o.frequency.value = f * p[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol * p[1], t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
        o.connect(g); g.connect(fxBus); o.start(t); o.stop(t + d + 0.05);
      });
    }
    // sleigh bells: a handful of tiny metal hits
    function jingle(n, vol, delay) {
      for (var i = 0; i < n; i++) {
        var d = (delay || 0) + i * 0.032 + Math.random() * 0.012;
        noise(0.045, vol, d, 'bandpass', 6500 + Math.random() * 3500, 7);
        tone('sine', 3800 + Math.random() * 2600, null, 0.07, vol * 0.1, d);
      }
    }
    // Christmas versions of every sound: bells, sleigh bells and wrapping paper
    var xlib = {
      tap: function () { tone('sine', 1320, 990, 0.06, 0.07); },
      hohoho: function () { jingle(18, 0.35); [523, 659, 784].forEach(function (f, i) { bell(f, 1.4, 0.08, 0.05 + i * 0.12); }); },
      toss: function () { sweep(0.35, 0.4, 2200, 500, 0, 1.4); },
      splat: function () { noise(0.2, 0.6, 0, 'lowpass', 900, 0.8); noise(0.28, 0.42, 0.01, 'bandpass', 2600, 0.6); tone('sine', 130, 50, 0.16, 0.45); },
      parade: function () { for (var k = 0; k < 8; k++) jingle(6, 0.26, k * 0.42); bell(1568, 0.8, 0.07, 0.2); bell(2093, 0.8, 0.06, 1.6); },
      march: function () { for (var k = 0; k < 9; k++) { noise(0.04, 0.4, k * 0.36, 'lowpass', 500, 1); jingle(2, 0.2, k * 0.36 + 0.18); } },
      gust: function () { sweep(2.4, 0.45, 300, 1400, 0, 0.8); sweep(2.0, 0.25, 900, 2600, 0.3, 1.2); jingle(6, 0.18, 1.2); },
      dash: function () { jingle(8, 0.3); sweep(0.6, 0.25, 700, 2400, 0, 1.2); },
      // an elf pops up; Rudolph's nose lights up; the snowman shivers; snow starts falling
      pop: function () { [1319, 1760, 2349].forEach(function (f, i) { bell(f, 0.5, 0.07, i * 0.06); }); jingle(4, 0.22, 0.05); },
      peek: function () { bell(2093, 1.2, 0.1); bell(2637, 1.2, 0.08, 0.18); jingle(6, 0.25, 0.1); },
      brr: function () { sweep(1.1, 0.3, 400, 1600, 0, 0.9); bell(784, 0.8, 0.07, 0.25); bell(659, 0.8, 0.07, 0.43); },
      snowfall: function () { for (var i = 0; i < 9; i++) bell(2093 + Math.random() * 2000, 1.4, 0.05, i * 0.22); sweep(2.6, 0.25, 500, 1500, 0, 0.8); },
      pick: function () { bell(2093, 0.35, 0.08); },
      peg: function () { bell(1760, 0.45, 0.11); noise(0.012, 0.25, 0, 'highpass', 7000, 1); },
      lift: function () { tone('sine', 1400, 2300, 0.08, 0.08); },
      key: function () { bell(2637, 0.6, 0.1); },
      tick: function () { jingle(3, 0.35); },
      go: function () { [1047, 1319, 1568].forEach(function (f) { bell(f, 1.2, 0.09); }); jingle(8, 0.35); },
      lock: function () { for (var i = 0; i < 6; i++) noise(0.03, 0.32, i * 0.045, 'bandpass', 2400 + Math.random() * 2200, 2); bell(1047, 0.9, 0.11, 0.3); bell(1568, 0.9, 0.09, 0.38); },
      shield: function () { for (var i = 0; i < 9; i++) noise(0.035, 0.34, i * 0.05, 'bandpass', 2000 + i * 300, 2); sweep(0.5, 0.25, 900, 5200, 0.1, 2); jingle(10, 0.3, 0.45); },
      cracked: function () { [1047, 1319, 1568, 2093, 2637, 3136].forEach(function (f, i) { bell(f, 1.1, 0.1, i * 0.09); }); jingle(14, 0.35, 0.1); },
      denied: function () { bell(784, 0.9, 0.11); bell(659, 0.9, 0.11, 0.28); bell(523, 1.4, 0.13, 0.56); },
      stamp: function () { tone('sine', 150, 60, 0.2, 0.45); jingle(5, 0.3); },
      flash: function () { for (var i = 0; i < 8; i++) tone('sine', 2500 + Math.random() * 3000, null, 0.09, 0.04, i * 0.03); },
      alert: function () { bell(1319, 0.7, 0.11); bell(1047, 0.9, 0.11, 0.2); },
      whoosh: function () { sweep(0.55, 0.4, 500, 3200, 0, 1.1); jingle(6, 0.24, 0.12); },
      shuffle: function () { jingle(10, 0.38); },
      turn: function () { bell(1319, 0.8, 0.13); bell(1047, 1, 0.13, 0.22); },
      hint: function () { [1568, 1976, 2349, 3136].forEach(function (f, i) { bell(f, 0.8, 0.08, i * 0.08); }); for (var i = 0; i < 6; i++) tone('sine', 3000 + Math.random() * 2500, null, 0.08, 0.03, 0.35 + i * 0.04); },
      join: function () { jingle(8, 0.4); bell(1568, 0.7, 0.09, 0.12); },
      sting: function () {
        sweep(0.95, 0.3, 600, 9000, 0, 2); jingle(10, 0.25, 0.3);
        [523, 659, 784, 1047, 1319].forEach(function (f) { bell(f, 2.2, 0.08, 0.95); });
        tone('sine', 98, 49, 1.2, 0.5, 0.95); noise(1.6, 0.16, 1, 'highpass', 6500, 0.7); jingle(18, 0.38, 0.95);
      },
      fanfare: function () {
        // the opening of Jingle Bells (James Lord Pierpont, 1857: public domain), on bells
        [[1319, 0], [1319, 1], [1319, 2], [1319, 4], [1319, 5], [1319, 6], [1319, 8], [1568, 9], [1047, 10], [1175, 11.5], [1319, 12]].forEach(function (x) { bell(x[0], x[1] >= 12 ? 1.6 : 0.6, 0.11, x[1] * 0.17); });
        jingle(14, 0.3, 0.05); jingle(14, 0.3, 2.0);
      }
    };
    function sfx(name) { return theme() === 'xmas' && xlib[name] ? xlib[name] : lib[name]; }
    function play(name, delay) {
      if (!lib[name]) return;
      if (delay) { setTimeout(function () { if (ready()) sfx(name)(); }, delay * 1000); return; }
      if (!on() || !ctx) return;
      if (ctx.state !== 'running') {
        // a context created in this very tap can still be starting up: play once it runs
        if (ctx.state !== 'closed' && document.visibilityState === 'visible') ctx.resume().then(function () { if (ready()) { room(); sfx(name)(); } }, function () {});
        return;
      }
      room();
      var now = Date.now();
      if (last[name] && now - last[name] < 60) return;
      last[name] = now; sfx(name)();
    }

    // ---------- recorded sounds (src/sounds.js): real instrument notes for the music, and Santa's voice ----------
    var SM = {}, VO = {}, IB = {}, loaded = false;
    var PAN = { mbox: 0.2, clar: -0.25, bass: 0, pizz: -0.18, str: 0.12, jingle: 0.32, piano: -0.22, vibes: 0.3, brush: 0.1, swirl: 0.1, ride: 0.3 };
    function decode(b64, done) {
      try {
        var bin = atob(b64), u = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        ctx.decodeAudioData(u.buffer, function (b) {
          // an MP3 opens with a few milliseconds of silence: start every sound where it really begins
          var d = b.getChannelData(0), pk = 0, j;
          for (j = 0; j < d.length; j++) if (Math.abs(d[j]) > pk) pk = Math.abs(d[j]);
          for (j = 0; j < d.length && Math.abs(d[j]) < pk * 0.02; j++);
          done({ buf: b, off: Math.max(0, j - 16) / b.sampleRate });
        }, function () {});
      } catch (e) {}
    }
    function load() {
      if (loaded || !ctx || !window.SOUNDS) return;
      loaded = true;
      var S = window.SOUNDS;
      Object.keys(S.inst).forEach(function (k) {
        var o = SM[k] = { roots: S.inst[k].roots, bufs: [] };
        S.inst[k].data.forEach(function (b64, i) { decode(b64, function (r) { o.bufs[i] = r; }); });
      });
      Object.keys(S.voice).forEach(function (line) { decode(S.voice[line], function (r) { VO[line] = r; }); });
    }
    function ibus(name) {
      if (IB[name]) return IB[name];
      var g = ctx.createGain(), p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      if (p) { p.pan.value = PAN[name] || 0; g.connect(p); p.connect(mBus); } else g.connect(mBus);
      return (IB[name] = g);
    }
    // one recorded note: the nearest recorded pitch, retuned. Returns false until that instrument has loaded (callers then synthesise it).
    function inst(name, t, note, vol, dur, rel) {
      var I = SM[name], k = -1, best = 99, i;
      if (!I) return false;
      for (i = 0; i < I.roots.length; i++) if (I.bufs[i] && Math.abs(note - I.roots[i]) < best) { best = Math.abs(note - I.roots[i]); k = i; }
      if (k < 0) return false;
      var r = I.bufs[k], src = ctx.createBufferSource(), g = ctx.createGain(), rate = Math.pow(2, (note - I.roots[k]) / 12);
      var end = t + (r.buf.duration - r.off) / rate;
      src.buffer = r.buf; src.playbackRate.value = rate;
      g.gain.setValueAtTime(vol, t);
      if (dur && t + dur < end) { rel = rel || 0.07; g.gain.setValueAtTime(vol, t + dur); g.gain.setTargetAtTime(0.0001, t + dur, rel); end = Math.min(end, t + dur + rel * 7); }
      src.connect(g); g.connect(ibus(name)); src.start(t, r.off); src.stop(end + 0.02);
      return true;
    }
    function hv() { return 0.86 + Math.random() * 0.26; }  // no player hits two notes exactly as hard
    // Santa's recorded voice. Returns how long the line lasts (0 when sound is off or the line has no recording).
    function voice(line, tries) {
      if (!on() || !ctx) return 0;
      var r = VO[line];
      if (!r || ctx.state !== 'running') {
        // the recordings decode right after the first tap: wait a moment for them rather than stay silent
        if (window.SOUNDS && window.SOUNDS.voice[line] && (tries || 0) < 12) { setTimeout(function () { voice(line, (tries || 0) + 1); }, 150); return 3; }
        return 0;
      }
      var src = ctx.createBufferSource(), g = ctx.createGain(), wet = ctx.createGain();
      src.buffer = r.buf; g.gain.value = 0.45; wet.gain.value = 0.12;
      src.connect(g); g.connect(master); g.connect(wet); wet.connect(rev);
      src.start(ctx.currentTime + 0.03, r.off);
      return r.buf.duration - r.off;
    }

    // ---------- music: two small bands that play for as long as the game is open, written as step patterns ----------
    var M = { timer: null, theme: '', step: 0, next: 0, scene: 'menu', duckUntil: 0 };
    function mid(n) { return 440 * Math.pow(2, (n - 69) / 12); }
    function mv(t, o) {
      var osc = ctx.createOscillator(), g = ctx.createGain(), node = osc;
      osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
      if (o.f1) osc.frequency.exponentialRampToValueAtTime(o.f1, t + (o.glide || o.dur));
      if (o.det) osc.detune.value = o.det;
      if (o.cut) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(o.cut, t); if (o.cut1) f.frequency.exponentialRampToValueAtTime(o.cut1, t + o.dur); osc.connect(f); node = f; }
      node.connect(g); g.connect(mBus);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + (o.a || 0.006)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      osc.start(t); osc.stop(t + o.dur + 0.05);
    }
    function mn(t, o) {
      var src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      src.buffer = noiseBuf; f.type = o.ft || 'highpass'; f.frequency.value = o.f || 6000; f.Q.value = o.q || 0.7;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(o.vol, t + (o.a || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, t + o.dur);
      src.connect(f); f.connect(g); g.connect(mBus); src.start(t, Math.random() * 0.4); src.stop(t + o.dur + 0.05);
    }
    // Noir: a slow minor-key jazz trio after midnight. Walking bass, brushes, ride, piano comping, vibes on every second chorus.
    var NOIR = {
      bass: [[38, 41, 45, 48], [50, 48, 45, 47], [34, 38, 41, 44], [33, 37, 40, 42], [43, 46, 50, 53], [55, 53, 50, 41], [40, 43, 46, 50], [45, 49, 46, 39]],
      chords: [[53, 57, 60, 64], [53, 57, 60, 64], [50, 53, 57, 60], [55, 58, 61, 64], [53, 57, 58, 62], [53, 57, 58, 62], [50, 55, 58, 62], [55, 58, 61, 64]],
      lead: [69, 0, 0, 65, 0, 0, 64, 0, 62, 0, 0, 0, 0, 0, 0, 0, 0, 0, 65, 0, 69, 0, 72, 0, 73, 0, 0, 0, 70, 0, 0, 0, 67, 0, 0, 70, 0, 0, 74, 0, 72, 0, 0, 0, 0, 0, 70, 69, 67, 0, 0, 0, 64, 0, 0, 0, 61, 0, 0, 64, 0, 0, 67, 0]
    };
    function noirStep(s, t, spb) {
      var bar = Math.floor(s / 8) % 8, e = s % 8, chorus = Math.floor(s / 64), beat = spb * 2, tt = t + (e % 2 ? spb * 0.34 : 0);
      if (e % 2 === 0) {
        var n = NOIR.bass[bar][e / 2] + 12;
        if (!inst('bass', t, n, 0.44 * hv(), beat * 0.95, 0.05)) {
          mv(t, { type: 'triangle', f: mid(n), dur: beat * 0.95, vol: 0.3, a: 0.008 });
          mv(t, { type: 'sawtooth', f: mid(n), dur: beat * 0.55, vol: 0.06, cut: 1500, cut1: 280 });
        }
        if (!inst('swirl', t, 40, 0.07 * hv(), beat * 0.9, 0.08)) mn(t, { ft: 'bandpass', f: 4200, q: 0.5, dur: beat * 0.9, vol: 0.016, a: beat * 0.45 });
      }
      if (e === 7 && bar % 2 === 1) { var gn = NOIR.bass[(bar + 1) % 8][0] + 13; if (!inst('bass', tt, gn, 0.2 * hv(), spb * 0.5, 0.04)) mv(tt, { type: 'triangle', f: mid(gn), dur: spb * 0.5, vol: 0.1 }); }
      if (e !== 1 && e !== 5 && !inst('ride', e % 2 ? tt : t, 51, (e % 2 ? 0.05 : 0.085) * hv())) mn(e % 2 ? tt : t, { f: 7200, dur: e % 2 ? 0.12 : 0.34, vol: e % 2 ? 0.03 : 0.055 });
      if (e === 2 || e === 6) { if (!inst('brush', t, 39, 0.16 * hv())) mn(t, { ft: 'bandpass', f: 2500, q: 0.6, dur: 0.24, vol: 0.085 }); inst('brush', t, 44, 0.08); }
      if (e === 0 || e === 3) NOIR.chords[bar].forEach(function (c, i) {
        var d = e === 0 ? beat * 1.4 : beat * 0.9;
        if (!inst('piano', (e === 3 ? tt : t) + i * 0.011, c, 0.09 * hv(), d, 0.12)) mv(e === 3 ? tt : t, { type: i % 2 ? 'triangle' : 'sine', f: mid(c), dur: d, vol: 0.04, a: 0.012 });
      });
      var ln = NOIR.lead[s % 64];
      if (ln && chorus % 2 === 1 && !inst('vibes', tt, ln, 0.17 * hv(), 1.7, 0.35)) { mv(tt, { f: mid(ln), dur: 1.7, vol: 0.085, a: 0.004 }); mv(tt, { f: mid(ln) * 4.02, dur: 0.3, vol: 0.01 }); }
    }
    // Hacker: dark synthwave. Four on the floor, rolling bass, a pad, and an arpeggio that comes and goes.
    var HACK = { roots: [45, 41, 36, 43], chords: [[69, 72, 76], [65, 69, 72], [64, 67, 72], [62, 67, 71]] };
    function hackStep(s, t, spb) {
      var bar = Math.floor(s / 16) % 4, e = s % 16, chorus = Math.floor(s / 64), root = HACK.roots[bar];
      if (e % 4 === 0) { mv(t, { f: 165, f1: 42, glide: 0.16, dur: 0.3, vol: 0.55 }); mn(t, { f: 3200, dur: 0.012, vol: 0.05 }); }
      if (e % 4 === 2) mn(t, { f: 8200, dur: 0.09, vol: 0.065 });
      else if (e % 2 === 1) mn(t, { f: 9800, dur: 0.03, vol: 0.022 });
      if ((e === 4 || e === 12) && chorus > 0) { mn(t, { ft: 'bandpass', f: 1300, q: 0.8, dur: 0.16, vol: 0.11 }); mn(t + 0.012, { ft: 'bandpass', f: 1700, q: 0.8, dur: 0.1, vol: 0.07 }); }
      if (e % 4 !== 0) { var c = 500 + 1500 * (0.5 + 0.5 * Math.sin(s / 64 * Math.PI * 2)); mv(t, { type: 'sawtooth', f: mid(root + (e % 4 === 2 ? 12 : 0)), dur: spb * 0.9, vol: 0.11, cut: c * 1.8, cut1: c * 0.4, q: 5 }); }
      if (e === 0) HACK.chords[bar].forEach(function (n) { [-9, 9].forEach(function (d) { mv(t, { type: 'sawtooth', f: mid(n - 12), det: d, dur: spb * 16, vol: 0.014, a: spb * 6, cut: 1200 }); }); });
      if (chorus % 4 !== 0) { var ch = HACK.chords[bar], idx = [0, 1, 2, 1, 0, 1, 2, 3][e % 8]; mv(t, { type: 'square', f: mid(idx === 3 ? ch[0] + 12 : ch[idx]), dur: spb * 0.8, vol: 0.032, cut: 2600 + 1600 * Math.sin(s / 32), cut1: 700 }); }
    }
    // Christmas: a music-box medley of three public-domain carols (Jingle Bells, We Wish You a Merry Christmas,
    // Deck the Halls) over an oom-pah bass, plucked chords, soft strings and sleigh bells. Written in eighth notes.
    var XM = (function () {
      var NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
      function midi(s) { var r = /^([A-G])(#|b)?(\d)$/.exec(s); return r ? 12 * (+r[3] + 1) + NOTE[r[1]] + (r[2] === '#' ? 1 : (r[2] === 'b' ? -1 : 0)) : 0; }
      var CH = {  // bass root, bass fifth, chord notes
        C: [48, 43, [60, 64, 67]], F: [53, 48, [57, 60, 65]], G: [43, 50, [55, 59, 62]], G7: [43, 50, [53, 59, 62]], D: [50, 45, [54, 57, 62]],
        D7: [50, 45, [54, 57, 60]], A7: [45, 52, [55, 61, 64]], B7: [47, 54, [57, 63, 66]], Em: [52, 47, [55, 59, 64]]
      };
      var songs = [
        { bpm: 138, bar: 8, ch: 'C C C F F G G7 C C C C F F C G7 C C C C C F C D7 G7 C C C C F C G7 C',
          mel: 'G4:2 E5:2 D5:2 C5:2|G4:6 G4:1 G4:1|G4:2 E5:2 D5:2 C5:2|A4:8|A4:2 F5:2 E5:2 D5:2|B4:8|G5:2 G5:2 F5:2 D5:2|E5:8|G4:2 E5:2 D5:2 C5:2|G4:8|G4:2 E5:2 D5:2 C5:2|A4:8|A4:2 F5:2 E5:2 D5:2|G5:2 G5:2 G5:2 G5:2|A5:2 G5:2 F5:2 D5:2|C5:8|E5:2 E5:2 E5:4|E5:2 E5:2 E5:4|E5:2 G5:2 C5:3 D5:1|E5:8|F5:2 F5:2 F5:3 F5:1|F5:2 E5:2 E5:2 E5:1 E5:1|E5:2 D5:2 D5:2 E5:2|D5:4 G5:4|E5:2 E5:2 E5:4|E5:2 E5:2 E5:4|E5:2 G5:2 C5:3 D5:1|E5:8|F5:2 F5:2 F5:3 F5:1|F5:2 E5:2 E5:2 E5:1 E5:1|G5:2 G5:2 F5:2 D5:2|C5:8' },
        { bpm: 112, bar: 6, ch: 'D G C A7 D B7 Em D7 G',
          mel: 'r:4 D5:2|G5:2 G5:1 A5:1 G5:1 F#5:1|E5:2 E5:2 E5:2|A5:2 A5:1 B5:1 A5:1 G5:1|F#5:2 D5:2 D5:2|B5:2 B5:1 C6:1 B5:1 A5:1|G5:2 E5:2 D5:1 D5:1|E5:2 A5:2 F#5:2|G5:6' },
        { bpm: 120, bar: 8, ch: 'C C G7/C G7/C C C G7/C G7/C C C F/C G7/C',
          mel: 'G5:3 F5:1 E5:2 D5:2|C5:2 D5:2 E5:2 C5:2|D5:1 E5:1 F5:1 D5:1 E5:3 D5:1|C5:2 B4:2 C5:4|G5:3 F5:1 E5:2 D5:2|C5:2 D5:2 E5:2 C5:2|D5:1 E5:1 F5:1 D5:1 E5:3 D5:1|C5:2 B4:2 C5:4|G5:3 F5:1 E5:2 D5:2|C5:2 D5:2 E5:2 C5:2|A5:1 A5:1 A5:1 A5:1 G5:3 F5:1|E5:2 D5:2 C5:4' }
      ];
      var steps = [];
      songs.forEach(function (sg) {
        var chs = sg.ch.split(' ');
        sg.mel.split('|').forEach(function (bar, bi) {
          var first = steps.length, pos = 0, c = (chs[bi] || 'C').split('/');
          for (var k = 0; k < sg.bar; k++) steps.push({ bpm: sg.bpm, bar: sg.bar, e: k, n: 0, len: 0, ch: k < sg.bar / 2 || !c[1] ? c[0] : c[1] });
          bar.trim().split(/\s+/).forEach(function (tok) {
            var p = tok.split(':'), len = +p[1] || 1;
            if (p[0] !== 'r' && first + pos < steps.length) { steps[first + pos].n = midi(p[0]); steps[first + pos].len = len; }
            pos += len;
          });
        });
      });
      return { steps: steps, CH: CH };
    })();
    function mbell(t, f, dur, vol) {  // music box: a bright tone and a quieter double octave
      [[1, 1, 1], [4, 0.22, 0.3], [2, 0.1, 0.5]].forEach(function (p) { mv(t, { f: f * p[0], dur: dur * p[2], vol: vol * p[1], a: 0.003 }); });
    }
    function sleighbells(t, vol) {
      mn(t, { ft: 'bandpass', f: 8000, q: 3, dur: 0.07, vol: vol });
      mn(t + 0.018, { ft: 'bandpass', f: 10500, q: 4, dur: 0.05, vol: vol * 0.6 });
    }
    function xmasStep(s, t) {
      var X = XM.steps[s % XM.steps.length], spb = 60 / X.bpm / 2, ch = XM.CH[X.ch] || XM.CH.C, pass = Math.floor(s / XM.steps.length), waltz = X.bar === 6;
      if (X.n) {
        if (!inst('mbox', t, X.n, 0.24 * hv())) mbell(t, mid(X.n), Math.max(0.5, X.len * spb * 1.6), 0.13);
        if (pass % 2 === 1 && !inst('clar', t, X.n - 12, 0.09 * hv(), X.len * spb * 0.95, 0.08)) mv(t, { type: 'triangle', f: mid(X.n - 12), dur: X.len * spb * 0.95, vol: 0.05, a: 0.03 });
      }
      if (X.e % 2 === 0) {
        var b = X.e / 2;
        if (waltz ? b === 0 : b % 2 === 0) {  // oom
          var root = waltz || b === 0 ? ch[0] : ch[1];
          if (!inst('bass', t, root, 0.32 * hv(), spb * 1.8, 0.06)) {
            mv(t, { type: 'triangle', f: mid(root), dur: spb * 1.8, vol: 0.28, a: 0.005 });
            mv(t, { f: mid(root - 12), dur: spb * 1.6, vol: 0.16 });
          }
        } else ch[2].forEach(function (n, i) { if (!inst('pizz', t + i * 0.009, n, 0.085 * hv())) mv(t, { type: 'triangle', f: mid(n), dur: spb * 0.7, vol: 0.05, a: 0.004 }); });  // pah
        if (!inst('jingle', t, 83, (b === 0 ? 0.1 : 0.065) * hv(), 0.16, 0.05)) sleighbells(t, b === 0 ? 0.11 : 0.07);
      } else if (!inst('jingle', t, 83, 0.035 * hv(), 0.1, 0.04)) sleighbells(t, 0.035);
      if (X.e === 0) ch[2].forEach(function (n) { if (!inst('str', t, n, 0.05, spb * X.bar * 0.95, 0.3)) mv(t, { type: 'sawtooth', f: mid(n), det: 6, dur: spb * X.bar * 0.95, vol: 0.012, a: spb * 2, cut: 1400 }); });
      return spb;
    }
    function tickMusic() {
      if (!ctx || ctx.state !== 'running' || !musicOn()) return;
      var th = theme();
      if (th !== M.theme) { M.theme = th; M.step = 0; M.next = ctx.currentTime + 0.12; room(); level(0.7); }
      var spb = th === 'hacker' ? 60 / 112 / 4 : 60 / 76 / 2;
      if (M.next < ctx.currentTime - 0.25) M.next = ctx.currentTime + 0.05;
      while (M.next < ctx.currentTime + 0.3) {
        if (th === 'xmas') spb = xmasStep(M.step, M.next);
        else (th === 'hacker' ? hackStep : noirStep)(M.step, M.next, spb);
        M.step++; M.next += spb;
      }
    }
    function target() {
      if (!musicOn()) return 0.0001;
      var base = M.theme === 'hacker' ? 0.26 : (M.theme === 'xmas' ? 0.36 : 0.32), k = M.scene === 'game' ? 0.55 : (M.scene === 'quiet' ? 0.12 : 1);
      return base * k * (Date.now() < M.duckUntil ? 0.15 : 1);
    }
    function level(tc) { if (!mBus) return; var t = ctx.currentTime; mBus.gain.cancelScheduledValues(t); mBus.gain.setValueAtTime(Math.max(0.0001, mBus.gain.value), t); mBus.gain.setTargetAtTime(target(), t, tc || 0.5); }
    function start() { if (M.timer || !ctx) return; M.theme = ''; M.timer = setInterval(tickMusic, 90); tickMusic(); }
    function stop() { if (M.timer) { clearInterval(M.timer); M.timer = null; } level(0.2); }
    function duck(sec) { M.duckUntil = Date.now() + sec * 1000; level(0.06); setTimeout(function () { level(0.9); }, sec * 1000 + 40); }
    function scene(s) { if (s === M.scene) return; M.scene = s; level(0.8); }
    document.addEventListener('visibilitychange', function () {
      if (!ctx) return;
      try { if (document.visibilityState === 'hidden') ctx.suspend(); else if (on() || musicOn()) ctx.resume(); } catch (e) {}
    });
    return {
      unlock: unlock, play: play, on: on, musicOn: musicOn, duck: duck, scene: scene, voice: voice,
      set: function (v) { store.set(LS.sound, !!v); if (v) unlock(); },
      setMusic: function (v) { store.set(LS.music, !!v); if (v) unlock(); else stop(); }
    };
  })();

  // ---------- local (per phone) state ----------
  var L = {
    role: null, me: null, screen: 'welcome', code: '', conn: 'idle', err: '', G: null,
    held: null, introSeen: '', revealDone: '', joinCode: '', nameDraft: null, watch: null,
    profileSent: false, sheet: null, toast: '', seen: new Map(), lastNotice: null, hintBase: 0
  };
  var toastTimer = null;
  function toast(msg, ms) { L.toast = msg; render(); clearTimeout(toastTimer); toastTimer = setTimeout(function () { L.toast = ''; render(); }, ms || 2400); }
  function buzz() { try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} }
  function onState() {
    var ns = (L.G && L.G.notices) || [], max = ns.reduce(function (m, n) { return Math.max(m, n.id); }, 0);
    if (L.lastNotice === null) { L.lastNotice = max; L.nPlayers = L.G ? L.G.order.length : 0; return; }
    var fresh = ns.filter(function (n) { return n.id > L.lastNotice; });
    L.lastNotice = Math.max(L.lastNotice, max);
    if (fresh.length) { toast(fresh[fresh.length - 1].text, 5000); SFX.play('alert'); }
    var np = L.G ? L.G.order.length : 0;
    if (L.nPlayers && np > L.nPlayers && L.G.phase === 'lobby') { SFX.play('join'); if (L.role === 'host') XFX.joined(); }
    L.nPlayers = np;
    var sig = L.G ? JSON.stringify(L.G.rules) : '';
    if (L.rulesSig && sig !== L.rulesSig && L.G.phase === 'lobby' && L.role === 'guest') toast(((L.G.players.host && L.G.players.host.name) || 'The host') + ' changed the settings. Have a look, then get ready again.', 4200);
    L.rulesSig = sig;
  }

  // ---------- Christmas extras (Christmas style only): snowballs, Santa, reindeer, elves, presents, more snow ----------
  var XFX = (function () {
    var lay = null, timer = null, reduced = false, lastTap = 0;
    try { reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var SPLAT = '<svg viewBox="0 0 200 200" width="100%" height="100%"><defs><radialGradient id="xsg" cx="45%" cy="40%" r="62%"><stop offset="0" stop-color="#fff"/><stop offset=".72" stop-color="#F1F6FD"/><stop offset="1" stop-color="#C6D6EC"/></radialGradient></defs><g fill="url(#xsg)"><path d="M100 30 C116 32 120 48 134 44 C152 40 158 60 148 72 C166 80 164 102 146 108 C150 126 132 140 116 130 C108 148 88 148 82 132 C64 142 46 126 54 110 C36 104 36 82 54 76 C44 58 60 40 78 48 C82 34 92 28 100 30 Z"/><circle cx="40" cy="60" r="7"/><circle cx="164" cy="56" r="6"/><circle cx="170" cy="130" r="8"/><circle cx="30" cy="140" r="6"/><circle cx="100" cy="170" r="7"/><circle cx="60" cy="30" r="4"/><circle cx="140" cy="22" r="5"/><circle cx="18" cy="96" r="4"/><circle cx="184" cy="96" r="4"/><circle cx="128" cy="160" r="4"/></g></svg>', CRYSTAL = '<svg viewBox="-12 -12 24 24" width="100%" height="100%"><g stroke="#fff" stroke-width="1.4" stroke-linecap="round" fill="none"><path d="M0-11V11M-9.5-5.5 9.5 5.5M-9.5 5.5 9.5-5.5"/><path d="M0-7-3-10M0-7 3-10M0 7-3 10M0 7 3 10M-6-3.5-9.6-2.2M-6-3.5-6.2-7.4M6 3.5 9.6 2.2M6 3.5 6.2 7.4M-6 3.5-9.6 2.2M-6 3.5-6.2 7.4M6-3.5 9.6-2.2M6-3.5 6.2-7.4"/></g></svg>';
    var LINES = ['Ho ho ho! Merry Christmas!', 'Ho ho ho!', 'Ho ho ho! Have you been good this year?', 'Merry Christmas, everyone!', 'Ho ho ho! Crack that code!'];
    function on() { return document.documentElement.getAttribute('data-theme') === 'xmas'; }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function pick(a) { return a[(Math.random() * a.length) | 0]; }
    function layer() {
      if (!lay || !lay.parentNode) { lay = document.createElement('div'); lay.id = 'xfx'; lay.setAttribute('aria-hidden', 'true'); document.body.appendChild(lay); }
      return lay;
    }
    function add(html, cls, ms, style) {
      var el = document.createElement('div');
      el.className = cls; if (style) el.setAttribute('style', style); el.innerHTML = html || '';
      layer().appendChild(el);
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, ms);
      return el;
    }
    // things thrown out of a point in an arc
    function burst(x, y, chars, n, power, ms) {
      power = power || 160; ms = ms || 1200;
      for (var i = 0; i < n; i++) {
        var a = rnd(0, Math.PI * 2), v = rnd(0.45, 1) * power, dx = Math.cos(a) * v, dy = Math.sin(a) * v - power * 0.5;
        var el = add(chars ? pick(chars) : '', chars ? 'xf-part' : 'xf-dot', ms, 'left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px' + (chars ? ';font-size:' + rnd(18, 34).toFixed(0) + 'px' : ''));
        if (el.animate) el.animate([
          { transform: 'translate(-50%,-50%) translate(0,0) rotate(0deg)', opacity: 1, easing: 'ease-out' },
          { transform: 'translate(-50%,-50%) translate(' + (dx * 0.6).toFixed(0) + 'px,' + (dy * 0.6).toFixed(0) + 'px) rotate(' + rnd(-90, 90).toFixed(0) + 'deg)', opacity: 1, offset: 0.4, easing: 'ease-in' },
          { transform: 'translate(-50%,-50%) translate(' + dx.toFixed(0) + 'px,' + (dy + power * 1.4).toFixed(0) + 'px) rotate(' + rnd(-240, 240).toFixed(0) + 'deg)', opacity: 0 }
        ], { duration: ms, fill: 'forwards' });
      }
    }
    function jolt() {
      var a = document.getElementById('app');
      a.classList.remove('xjolt'); void a.offsetWidth; a.classList.add('xjolt');
      setTimeout(function () { a.classList.remove('xjolt'); }, 450);
    }
    var ELF = ['Hello there!', 'Hee hee!', 'Merry Christmas!', 'Have fun!', 'Busy, busy, busy!'];
    var SNOWMAN = ['Brrr! Lovely weather!', 'Keep your cool!', 'Snow day!', 'Hello! Chilly, isn’t it?'];
    var DEER = ['Rudolph says hi!', 'Jingle, jingle!', 'Hello from the North Pole!'];
    var PEEK = ['Peekaboo!', 'Hee hee!', 'Don’t mind me!'];
    // the painted visitors: a character cut out of the reference paintings. The outer box travels (Web Animations,
    // transforms only, so it stays smooth on a phone); the inner one bobs, rocks or wobbles.
    function actor(kind, cls, ms, inner, style) {
      return add('<div class="xb"><div class="xc xc-' + kind + '">' + (inner || '') + '</div></div>', 'xv ' + cls, ms, style);
    }
    function move(el, frames, ms) { if (el.animate) el.animate(frames, { duration: ms, fill: 'both' }); }
    // a speech bubble that pops up next to a visitor and fades before it leaves
    function say(el, text, at, until) {
      if (!text) return;
      var b = document.createElement('div');
      b.className = 'xf-bubble sm'; b.textContent = text; b.style.animationDelay = (at / 1000).toFixed(2) + 's';
      el.appendChild(b);
      if (b.animate) b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: until, fill: 'forwards' });
    }
    function side() { return Math.random() < 0.5 ? 'l' : 'r'; }
    // the waving elf pops up in a bottom corner (the edges of the painting stay off screen)
    function elfPop(text, sd) {
      sd = sd || side();
      var T = 3900, el = actor('elf', 'xv-elf wave ' + sd + (sd === 'r' ? ' xflip' : ''), T);
      move(el, [
        { transform: 'translateY(104%)', easing: 'cubic-bezier(.2,1.3,.45,1)' },
        { transform: 'translateY(4%)', offset: 0.17 },
        { transform: 'translateY(4%)', offset: 0.84, easing: 'cubic-bezier(.55,0,.85,.4)' },
        { transform: 'translateY(105%)' }
      ], T);
      say(el, text || pick(ELF), 600, T * 0.84 - 500);
      SFX.play('pop');
    }
    // a snowball flies from (x0, y0) at the screen and splats at (x, y); "from" names who threw it
    function throwAt(x0, y0, x, y, from) {
      var h = window.innerHeight, b = add('', 'xf-ball', 720);
      move(b, [
        { transform: 'translate(' + x0.toFixed(0) + 'px,' + y0.toFixed(0) + 'px) scale(.4) rotate(0deg)', easing: 'cubic-bezier(.3,.5,.6,1)' },
        { transform: 'translate(' + ((x0 + x) / 2).toFixed(0) + 'px,' + (Math.min(y0, y) - h * 0.14).toFixed(0) + 'px) scale(.95) rotate(220deg)', offset: 0.5, easing: 'cubic-bezier(.4,0,.8,.5)' },
        { transform: 'translate(' + x.toFixed(0) + 'px,' + y.toFixed(0) + 'px) scale(1.9) rotate(420deg)' }
      ], 620);
      setTimeout(function () {
        SFX.play('splat');
        add('', 'xf-splat', 3600, 'left:' + x.toFixed(0) + 'px;top:' + y.toFixed(0) + 'px;--r:' + rnd(-50, 50).toFixed(0) + 'deg');
        burst(x, y, null, 16, 200, 900);
        jolt();
        if (from) add(esc('from ' + from), 'xf-tag', 3400, 'left:' + x.toFixed(0) + 'px;top:' + (y + 78).toFixed(0) + 'px');
      }, 600);
    }
    // the elf pops up in a bottom corner, winds up and throws a snowball at the screen
    function snowball() {
      var sd = side(), T = 2800, a = sd === 'l' ? 1 : -1, w = window.innerWidth, h = window.innerHeight;
      var el = actor('elf', 'xv-elf ' + sd + (sd === 'r' ? ' xflip' : ''), T);
      move(el, [
        { transform: 'translateY(104%)', easing: 'cubic-bezier(.2,1.25,.45,1)' },
        { transform: 'translateY(6%) rotate(0deg)', offset: 0.16 },
        { transform: 'translateY(9%) rotate(' + (-7 * a) + 'deg)', offset: 0.25, easing: 'cubic-bezier(.5,0,.3,1)' },
        { transform: 'translateY(2%) rotate(' + (6 * a) + 'deg)', offset: 0.31 },
        { transform: 'translateY(6%) rotate(0deg)', offset: 0.42 },
        { transform: 'translateY(6%) rotate(0deg)', offset: 0.8, easing: 'cubic-bezier(.55,0,.85,.4)' },
        { transform: 'translateY(105%) rotate(0deg)' }
      ], T);
      SFX.play('toss', 0.8);
      setTimeout(function () {
        var r = el.getBoundingClientRect(), hx = sd === 'l' ? r.left + r.width * 0.86 : r.right - r.width * 0.86;
        throwAt(hx, r.top + r.height * 0.4, rnd(w * 0.25, w * 0.75), rnd(h * 0.22, h * 0.55));
      }, 820);
    }
    // Santa slides in and says it out loud
    function santa(text, sd) {
      sd = sd || pick(['l', 'r', 'b']); text = text || pick(LINES);
      add('<div class="xf-face" role="img" aria-label="Santa"></div><div class="xf-bubble">' + esc(text) + '</div>', 'xf-santa ' + sd, 4300);
      var d = SFX.voice(text);
      SFX.duck(d ? d + 0.8 : 3.2); SFX.play('hohoho', 0.15);
    }
    // the snowman shuffles in from a bottom corner, wobbles and says hello
    function snowman(text, sd) {
      sd = sd || side();
      var T = 4700, dx = sd === 'l' ? '-26%' : '26%', el = actor('snowman', 'xv-snow ' + sd + (sd === 'r' ? ' xflip' : ''), T);
      move(el, [
        { transform: 'translate(' + dx + ',100%)', easing: 'cubic-bezier(.25,.9,.4,1.04)' },
        { transform: 'translate(0,3%)', offset: 0.2 },
        { transform: 'translate(0,3%)', offset: 0.82, easing: 'cubic-bezier(.55,0,.85,.45)' },
        { transform: 'translate(' + dx + ',102%)' }
      ], T);
      say(el, text || pick(SNOWMAN), 950, T * 0.82 - 600);
      SFX.play('brr');
    }
    // Rudolph walks in, stops, his nose glows, and he walks on
    function rudolph(text) {
      var ltr = Math.random() < 0.5, T = 6600, w = window.innerWidth;
      var el = actor('deer', 'xv-deer walk' + (ltr ? '' : ' xflip'), T, '<i class="xglow"></i>');
      var ew = el.offsetWidth, x0 = ltr ? -ew - 10 : w + 10, x1 = ltr ? w * 0.12 : w * 0.88 - ew, x2 = ltr ? w + 10 : -ew - 10;
      move(el, [
        { transform: 'translateX(' + x0.toFixed(0) + 'px)', easing: 'cubic-bezier(.25,.45,.45,1)' },
        { transform: 'translateX(' + x1.toFixed(0) + 'px)', offset: 0.27 },
        { transform: 'translateX(' + x1.toFixed(0) + 'px)', offset: 0.66, easing: 'cubic-bezier(.55,0,.75,.75)' },
        { transform: 'translateX(' + x2.toFixed(0) + 'px)' }
      ], T);
      setTimeout(function () { el.classList.remove('walk'); el.classList.add('glow'); SFX.play('peek'); }, T * 0.27);
      setTimeout(function () { el.classList.remove('glow'); el.classList.add('walk'); }, T * 0.66);
      say(el, text || pick(DEER), T * 0.27 + 250, T * 0.66 - 450);
    }
    // the reindeer team trots along the bottom, or flies across the sky with a trail of sparkles
    function team(sky) {
      if (sky === undefined) sky = Math.random() < 0.45;
      var T = sky ? 6000 : 7600, w = window.innerWidth;
      var el = actor('team', 'xv-team walk' + (sky ? ' sky' : ''), T), ew = el.offsetWidth;
      move(el, sky ? [
        { transform: 'translate(' + (-ew - 10) + 'px,50px) rotate(-7deg)' },
        { transform: 'translate(' + (w * 0.5 - ew * 0.5).toFixed(0) + 'px,-6px) rotate(-3deg)', offset: 0.5 },
        { transform: 'translate(' + (w + 10) + 'px,-64px) rotate(-9deg)' }
      ] : [{ transform: 'translateX(' + (-ew - 10) + 'px)' }, { transform: 'translateX(' + (w + 10) + 'px)' }], T);
      if (sky) {
        var n = 0, iv = setInterval(function () {
          if (!el.parentNode || n++ > 24) { clearInterval(iv); return; }
          var r = el.getBoundingClientRect();
          if (r.right > 0 && r.left < w) burst(r.left + r.width * 0.08, r.top + r.height * 0.62, ['✦', '✧'], 2, 40, 900);
        }, 220);
      }
      SFX.play('parade');
    }
    // the ginger elf leans in from the side of the screen
    function elfPeek(text, sd) {
      sd = sd || side();
      var T = 3700, a = sd === 'l' ? 1 : -1, el = actor('head', 'xv-head ' + sd + (sd === 'r' ? ' xflip' : ''), T, '', 'top:' + rnd(24, 50).toFixed(0) + '%');
      move(el.firstChild, [
        { transform: 'translateX(' + (-96 * a) + 'px) rotate(' + (18 * a) + 'deg)', easing: 'cubic-bezier(.25,1.25,.5,1)' },
        { transform: 'translateX(0) rotate(' + (60 * a) + 'deg)', offset: 0.2 },
        { transform: 'translateX(0) rotate(' + (52 * a) + 'deg)', offset: 0.38, easing: 'ease-in-out' },
        { transform: 'translateX(0) rotate(' + (60 * a) + 'deg)', offset: 0.56, easing: 'ease-in-out' },
        { transform: 'translateX(0) rotate(' + (57 * a) + 'deg)', offset: 0.8, easing: 'cubic-bezier(.55,0,.85,.45)' },
        { transform: 'translateX(' + (-96 * a) + 'px) rotate(' + (18 * a) + 'deg)' }
      ], T);
      say(el, text || pick(PEEK), 700, T * 0.8 - 500);
      SFX.play('pop');
    }
    function presents(n) {
      for (var i = 0; i < (n || 24); i++) {
        add(pick(['<i class="xa xa-gift"></i>', '<i class="xa xa-gift"></i>', '<i class="xa xa-gift"></i>', '<i class="xa xa-star"></i>']), 'xf-rain', 4600,
          'left:' + rnd(0, 94).toFixed(1) + '%;animation-delay:' + rnd(0, 1.6).toFixed(2) + 's;animation-duration:' + rnd(2.2, 3.4).toFixed(2) + 's;font-size:' + rnd(24, 44).toFixed(0) + 'px;--r:' + rnd(-360, 360).toFixed(0) + 'deg');
      }
    }
    function gust() { add('', 'xf-gust', 3100); SFX.play('gust'); }
    // when a guess is handed over, a present is tossed across the screen with a trail of sparkles
    function dash() {
      if (!on() || reduced) return;
      var w = window.innerWidth, h = window.innerHeight, a = Math.random() < 0.5 ? 1 : -1, y = rnd(h * 0.3, h * 0.6), T = 1250;
      var el = add('', 'xv-gift', T), x0 = a > 0 ? -70 : w + 10, x2 = a > 0 ? w + 10 : -70;
      move(el, [
        { transform: 'translate(' + x0 + 'px,' + y.toFixed(0) + 'px) rotate(' + (-35 * a) + 'deg)', easing: 'cubic-bezier(.3,.55,.6,1)' },
        { transform: 'translate(' + (w / 2 - 29).toFixed(0) + 'px,' + (y - h * 0.15).toFixed(0) + 'px) rotate(0deg)', offset: 0.5, easing: 'cubic-bezier(.4,0,.7,.45)' },
        { transform: 'translate(' + x2 + 'px,' + y.toFixed(0) + 'px) rotate(' + (35 * a) + 'deg)' }
      ], T);
      [0.25, 0.45, 0.65, 0.85].forEach(function (f) {
        setTimeout(function () { var r = el.getBoundingClientRect(); burst(r.left + r.width / 2, r.top + r.height / 2, ['✦', '✧'], 3, 50, 800); }, T * f);
      });
      SFX.play('dash');
    }
    // ---------- the scene: painted layers behind every screen, each at its own depth ----------
    // Built once and kept across screens; render() tells it which screen is up. Touch and tilt move the near layers more
    // than the far ones (CSS eases every move), so the picture has depth.
    var scene = null, near = null, aimT = 0, relax = null, tilt0 = null;
    var DEPTH = { sky: 9, orbs: 16, glow: 12, far: 18, gifts: 26, drift: 34, near: 46 };
    var ORBS = [[8, 14, 90, 'y'], [78, 9, 120, 'y'], [52, 22, 60, 'r'], [22, 38, 140, 'y'], [88, 34, 70, 'g'], [64, 48, 110, 'y'], [12, 60, 80, 'r'],
      [40, 66, 54, 'y'], [84, 64, 96, 'y'], [30, 12, 46, 'g'], [60, 6, 70, 'y'], [70, 78, 62, 'r'], [5, 82, 110, 'y'], [46, 86, 76, 'y']];
    // The paintings behind the screens (tools/art/make.py packs each sharp and soft). Every group of screens draws one at
    // random and keeps it while you stay: home, the setup, each round, between rounds, the final score. Never one of the
    // last three, so it keeps changing. The board screens show it out of focus, as if the eye is on the board.
    var SKIES = ['tree', 'village', 'snowman', 'mountains', 'forest', 'lamp', 'houses', 'pine'];
    var GROUP = { welcome: 'home', join: 'home', starting: 'home', hostsetup: 'setup', hostwait: 'setup', lobby: 'setup', final: 'final' };
    var FOCUS = { join: 'dim', hostsetup: 'dim', hostwait: 'dim', lobby: 'dim', level: 'soft', makerset: 'soft', bwait: 'soft', bguess: 'soft', tteam: 'soft',
      bscore: 'soft', bdone: 'soft', mwatch: 'soft', mscore: 'soft' };
    var skies = [], skyOn = 0, skyGroup = null, skyRecent = [], skyDrop = null;
    function buildScene() {
      var orbs = ORBS.map(function (o, i) {
        return '<i class="' + o[3] + '" style="left:' + o[0] + '%;top:' + o[1] + '%;width:' + o[2] + 'px;height:' + o[2] + 'px;--d:' + (5 + (i * 7) % 6) + 's;--dl:-' + ((i * 3) % 7) + 's;--o:' + (0.35 + (i % 4) * 0.12).toFixed(2) + ';--dx:' + ((i % 2 ? 1 : -1) * (6 + i % 5 * 3)) + 'px;--dy:' + (-(6 + i % 4 * 4)) + 'px"></i>';
      }).join('');
      var glints = '';
      for (var i = 0; i < 14; i++) glints += '<i style="left:' + rnd(8, 92).toFixed(1) + '%;top:' + rnd(18, 70).toFixed(0) + '%;--d:' + rnd(2.4, 4.6).toFixed(1) + 's;--dl:-' + rnd(0, 4).toFixed(1) + 's"></i>';
      scene = document.createElement('div'); scene.id = 'xscene'; scene.setAttribute('aria-hidden', 'true');
      scene.innerHTML = '<div class="xs xs-sky" data-d="sky"><u><i></i><s></s></u><b></b></div><div class="xs xs-sky" data-d="sky"><u><i></i><s></s></u><b></b></div>' +
        '<div class="xs xs-orbs" data-d="orbs">' + orbs + '</div><div class="xs xs-glow" data-d="glow"></div>' +
        '<div class="xs xs-far" data-d="far"></div><div class="xs xs-gifts" data-d="gifts"></div><div class="xs xs-drift" data-d="drift">' + glints + '</div>';
      document.body.insertBefore(scene, document.body.firstChild);
      skies = scene.querySelectorAll('.xs-sky'); skyOn = 0; skyGroup = null;
      near = document.createElement('div'); near.id = 'xnear'; near.setAttribute('aria-hidden', 'true'); near.className = 'xs'; near.setAttribute('data-d', 'near');
      var ns = '';
      for (var j = 0; j < 5; j++) { var sz = rnd(46, 96); ns += '<i style="left:' + rnd(0, 92).toFixed(0) + '%;width:' + sz.toFixed(0) + 'px;height:' + sz.toFixed(0) + 'px;--d:' + rnd(11, 19).toFixed(1) + 's;--dl:-' + rnd(0, 18).toFixed(1) + 's;--dx:' + rnd(-60, 60).toFixed(0) + 'px;opacity:' + rnd(0.35, 0.7).toFixed(2) + '"></i>'; }
      near.innerHTML = ns;
      document.body.appendChild(near);
    }
    function pickSky() {
      var pool = SKIES.filter(function (k) { return skyRecent.indexOf(k) < 0; }), k = pick(pool);
      skyRecent.push(k); if (skyRecent.length > 3) skyRecent.shift();
      return k;
    }
    // the other layer takes the new painting and fades in over the old one; the old one lets go of its picture after
    function showSky(k) {
      var old = skies[skyOn], nu = skies[1 - skyOn];
      nu.setAttribute('data-bg', k);
      nu.classList.add('on'); old.classList.remove('on'); skyOn = 1 - skyOn;
      clearTimeout(skyDrop); skyDrop = setTimeout(function () { if (!old.classList.contains('on')) old.removeAttribute('data-bg'); }, 1600);
    }
    function setScene(key) {
      if (!on()) return;
      if (!scene || !scene.parentNode) buildScene();
      var k = kind(key || ''), g = GROUP[k] || (k === 'between' ? 'between' : 'round') + key.slice(k.length).split(':').slice(0, 2).join(':');
      if (g !== skyGroup) { skyGroup = g; showSky(pickSky()); }
      scene.setAttribute('data-f', FOCUS[k] || 'open');
      if (WAITING[k] && !tiltOffered && !tiltT && tiltAsk() && tiltPref == null) tiltT = setTimeout(offerTilt, 3000);
    }
    function aim(x, y) {
      if (!scene || reduced) return;
      x = Math.max(-1, Math.min(1, x)); y = Math.max(-1, Math.min(1, y));
      var els = scene.querySelectorAll('[data-d]');
      for (var i = 0; i < els.length; i++) {
        var d = DEPTH[els[i].getAttribute('data-d')] || 0;
        els[i].style.transform = 'translate3d(' + (-x * d).toFixed(1) + 'px,' + (-y * d * 0.45).toFixed(1) + 'px,0)';
      }
      if (near) near.style.transform = 'translate3d(' + (-x * DEPTH.near).toFixed(1) + 'px,' + (-y * DEPTH.near * 0.45).toFixed(1) + 'px,0)';
    }
    // a touch leans the picture towards it; it settles back a moment later
    function lean(e) {
      if (!on() || !scene) return;
      var now = Date.now();
      if (now - aimT < 60) return;
      aimT = now;
      aim((e.clientX / window.innerWidth - 0.5) * 1.6, (e.clientY / window.innerHeight - 0.5) * 1.2);
      clearTimeout(relax); relax = setTimeout(function () { aim(0, 0); }, 2600);
    }
    document.addEventListener('pointermove', lean, { passive: true });
    // tilting the phone: measured from how it is held. Most phones give the tilt to any page; an iPhone only after asking,
    // and it only asks from a tap. So the Christmas style offers it once, from a sheet, while the player waits (WAITING);
    // after a yes it is asked again quietly with the first tap of a later visit (an iPhone may or may not still know).
    var WAITING = { welcome: 1, lobby: 1, bwait: 1, between: 1 };
    var tiltPref = store.get(LS.tilt), tiltSeen = false, tiltOffered = false, tiltTried = false, tiltT = 0;
    // (Chrome has the same call but gives the tilt anyway; a computer has none to give: so a touch screen with no tilt yet)
    function needsAsk() {
      return !!(window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function' && window.matchMedia && matchMedia('(pointer:coarse)').matches);
    }
    function tiltAsk() { return on() && !reduced && !tiltSeen && needsAsk(); }
    function offerTilt() {
      tiltT = 0;
      if (!tiltAsk() || tiltOffered || tiltPref != null || !WAITING[kind(L.prevKey || '')]) return;
      var busy = L.sheet || L.toast || document.getElementById('splash') || Date.now() - lastTap < 2500 ||
        (document.activeElement && /^(INPUT|TEXTAREA)$/.test(document.activeElement.tagName));
      if (busy) { tiltT = setTimeout(offerTilt, 3000); return; }
      tiltOffered = true; L.sheet = 'tilt'; render();
    }
    function tiltSet(v) { tiltPref = v; store.set(LS.tilt, v); if (v === 'no') aim(0, 0); }
    // called from a tap: on an iPhone this is what makes it ask
    function tiltAllow(quiet) {
      tiltOffered = true;
      if (!needsAsk()) { tiltSet('yes'); if (!quiet) toast('Tilt your phone: the scene moves with it'); return; }
      try {
        DeviceOrientationEvent.requestPermission().then(function (r) {
          tiltSet(r === 'granted' ? 'yes' : 'no');
          if (!quiet) toast(r === 'granted' ? 'Tilt your phone: the scene moves with it' : 'No tilt then. You can turn it on in How to play');
        }, function () { if (!quiet) toast('Your phone didn’t allow tilting'); });
      } catch (e) {}
    }
    function tiltTap() {
      if (tiltTried || tiltPref !== 'yes' || !tiltAsk()) return;
      tiltTried = true; tiltAllow(true);
    }
    window.addEventListener('deviceorientation', function (e) {
      if (!on() || !scene || e.gamma == null || e.beta == null) return;
      tiltSeen = true;
      if (tiltPref === 'no') return;
      if (!tilt0) tilt0 = { g: e.gamma, b: e.beta };
      tilt0.g += (e.gamma - tilt0.g) * 0.01; tilt0.b += (e.beta - tilt0.b) * 0.01;   // slowly forgets how it is held
      var now = Date.now();
      if (now - aimT < 90) return;
      aimT = now; clearTimeout(relax);
      aim((e.gamma - tilt0.g) / 20, (e.beta - tilt0.b) / 20);
    }, { passive: true });
    // ---------- the snowball fight between phones ----------
    // someone threw a snowball at this screen, or made it snow on it
    function hit(k, from) {
      if (!on() || reduced) return;
      var w = window.innerWidth, h = window.innerHeight;
      if (k === 'ball') {
        var l = Math.random() < 0.5;
        SFX.play('toss');
        throwAt(l ? -30 : w + 30, h * 0.92, rnd(w * 0.3, w * 0.7), rnd(h * 0.28, h * 0.5), from);
        return;
      }
      var T = 9000, s = '';
      for (var i = 0; i < 150; i++) {        // big flakes are near: they fall faster
        var sz = rnd(4, 19);
        s += '<i style="--x:' + rnd(-4, 100).toFixed(1) + '%;--s:' + sz.toFixed(1) + 'px;--o:' + (sz > 12 ? 0.95 : rnd(0.55, 0.9)).toFixed(2) + ';--d:' + (5.6 - sz * 0.17 + rnd(-0.4, 0.4)).toFixed(2) + 's;--dl:' + rnd(0, 5.2).toFixed(2) + 's;--dx:' + rnd(-50, 70).toFixed(0) + 'px"></i>';
      }
      add(s, 'xf-snow', T);
      move(add('', 'xf-frost', T), [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], T);
      move(add('', 'xf-drift', T), [
        { transform: 'translateY(100%)', easing: 'cubic-bezier(.3,.1,.6,1)' },
        { transform: 'translateY(0)', offset: 0.64 },
        { transform: 'translateY(0)', offset: 0.84, easing: 'ease-in' },
        { transform: 'translateY(104%)' }
      ], T);
      SFX.play('snowfall');
    }
    // this phone threw one: the snowball flies off up the screen, or a puff of snow drifts away
    function out(k) {
      if (!on() || reduced) return;
      var w = window.innerWidth, h = window.innerHeight;
      if (k === 'ball') {
        move(add('', 'xf-ball', 900), [
          { transform: 'translate(' + (w * 0.5).toFixed(0) + 'px,' + (h + 30).toFixed(0) + 'px) scale(1.7) rotate(0deg)', easing: 'cubic-bezier(.15,.6,.4,1)' },
          { transform: 'translate(' + rnd(w * 0.3, w * 0.7).toFixed(0) + 'px,' + (h * 0.1).toFixed(0) + 'px) scale(.22) rotate(-460deg)' }
        ], 820);
        SFX.play('toss');
      } else {
        for (var i = 0; i < 3; i++) setTimeout(function () { burst(rnd(w * 0.3, w * 0.7), h * 0.84, null, 14, 230, 1300); }, i * 170);
        SFX.play('snowfall');
      }
    }
    // big six-armed snowflakes drifting in front of everything
    function crystals() {
      if (document.getElementById('xcrys')) return;
      var c = document.createElement('div'), s = '';
      c.id = 'xcrys'; c.setAttribute('aria-hidden', 'true');
      for (var i = 0; i < 16; i++) {
        s += '<i style="left:' + rnd(0, 100).toFixed(1) + '%;width:' + rnd(12, 30).toFixed(0) + 'px;height:' + rnd(12, 30).toFixed(0) + 'px;--fd:' + rnd(9, 18).toFixed(1) + 's;--dl:-' + rnd(0, 18).toFixed(1) + 's;--sd:' + rnd(3, 6).toFixed(1) + 's;opacity:' + rnd(0.35, 0.8).toFixed(2) + '">' + CRYSTAL + '</i>';
      }
      c.innerHTML = s; document.body.appendChild(c);
    }
    // every so often something Christmassy happens, except during the big scripted moments
    var EVENTS = [[snowball, 18], [function () { santa(); }, 17], [function () { elfPop(); }, 15], [function () { snowman(); }, 13], [function () { rudolph(); }, 13],
      [function () { elfPeek(); }, 11], [function () { team(); }, 9], [gust, 4]];
    var CALM = { intro: 1, reveal: 1, final: 1, bdone: 1 };
    function schedule(ms) { clearTimeout(timer); timer = setTimeout(tick, ms || rnd(13000, 24000)); }
    function tick() {
      if (Date.now() - lastTap < 5000) { schedule(rnd(3000, 6000)); return; }    // visitors wait until nobody is busy tapping
      if (on() && !reduced && document.visibilityState === 'visible' && !L.sheet && !CALM[kind(L.prevKey || '')] && !document.getElementById('splash')) {
        crystals();
        var total = 0, r;
        EVENTS.forEach(function (e) { total += e[1]; });
        r = Math.random() * total;
        for (var i = 0; i < EVENTS.length; i++) { r -= EVENTS[i][1]; if (r <= 0) { EVENTS[i][0](); break; } }
      }
      schedule();
    }
    schedule(rnd(9000, 14000));
    // the scripted moments
    function cue(a, b, R) {
      if (!on()) return;
      crystals();
      if (reduced) return;
      var w = window.innerWidth, h = window.innerHeight;
      if (b === 'intro') setTimeout(function () { santa(pick(['Ho ho ho! Let’s play!', 'Ho ho ho! Who’s been good?']), 'r'); }, 3300);
      else if ((a === 'makerset' || a === 'bwait' || a === 'intro') && (b === 'bguess' || b === 'mwatch' || b === 'tteam')) burst(w / 2, h * 0.3, ['✦', '✧', '❅'], 12, 200, 1300);
      else if (b === 'reveal' && R && R.result) {
        var ok = Object.keys(R.result.results).some(function (id) { return R.result.results[id].cracked; });
        if (ok) {
          setTimeout(function () { presents(26); burst(w / 2, h * 0.22, ['★', '✦', '✧', '❅'], 18, 260, 1500); }, 1400);
          setTimeout(function () { santa('Ho ho ho! Unwrapped!', 'b'); }, 2600);
        } else setTimeout(snowball, 1600);
      } else if (b === 'bdone' && R) {
        var mb = R.boards[boardIdFor(R, me())];
        if (mb && mb.cracked) { presents(18); setTimeout(function () { santa('Ho ho ho! You cracked it!', pick(['l', 'r'])); }, 700); }
        else setTimeout(snowball, 500);
      } else if (b === 'final') {
        setTimeout(function () { presents(34); }, 600);
        setTimeout(function () { team(true); }, 1800);
        setTimeout(function () { santa('Ho ho ho! Merry Christmas!', 'b'); }, 2600);
      } else if (b === 'between') setTimeout(function () { elfPop(pick(['Ready for more?', 'Next round!', 'Hee hee!'])); }, 900);
    }
    document.addEventListener('pointerdown', function (e) { lastTap = Date.now(); lean(e); if (on() && !reduced) burst(e.clientX, e.clientY, null, 7, 60, 650); }, { passive: true });
    // ?xmasdemo shows each visitor on demand (window.cbXmas); ?xmasdemo=loop plays them one after another
    if (/[?&]xmasdemo/.test(location.search)) {
      window.cbXmas = { santa: santa, snowball: snowball, elfPop: elfPop, snowman: snowman, rudolph: rudolph, team: team, elfPeek: elfPeek, presents: presents, gust: gust, dash: dash, hit: hit, out: out };
      if (/[?&]xmasdemo=loop/.test(location.search)) {
        var demo = [function () { santa('Ho ho ho! Merry Christmas!', 'r'); }, snowball, function () { elfPop(); }, function () { snowman(); }, function () { rudolph(); },
          function () { elfPeek(); }, function () { team(false); }, function () { team(true); }, function () { hit('ball', 'Anna'); }, function () { hit('snow', 'Anna'); }, dash,
          function () { presents(24); }, gust], di = 0;
        setInterval(function () { if (!document.getElementById('splash') && on()) { crystals(); demo[di++ % demo.length](); } }, 5000);
      }
    }
    return { cue: cue, santa: santa, snowball: snowball, presents: presents, gust: gust, dash: dash, crystals: crystals, hit: hit, out: out, scene: setScene,
      joined: function () { if (on() && !reduced) elfPop('A new elf!'); },
      tiltAllow: tiltAllow, tiltTap: tiltTap, tiltSet: tiltSet,
      sky: function () { return (skies.length && skies[skyOn].getAttribute('data-bg')) || 'houses'; },
      tiltable: function () { return on() && !reduced && !!window.DeviceOrientationEvent && !!(window.matchMedia && matchMedia('(pointer:coarse)').matches); },
      tiltOn: function () { return tiltPref === 'yes' || (tiltPref == null && tiltSeen); } };
  })();

  // ---------- host networking ----------
  var H = { peer: null, conns: {}, seen: {}, G: null, code: '', retries: 0, resuming: false, opened: false };

  function hostStart(resume) {
    L.role = 'host'; L.me = 'host'; L.err = ''; L.conn = 'connecting'; L.G = null; L.lastNotice = null;
    var saved = resume ? store.get(LS.host) : null;
    if (saved && saved.G && saved.code) {
      H.code = saved.code; H.G = saved.G; H.resuming = true;
      H.G.order.forEach(function (p) { if (p !== 'host') H.G.players[p].connected = false; });
      if (H.G.phase === 'sides') H.G.phase = 'lobby';
      if (H.G.phase === 'lobby') H.G.order.slice().forEach(function (p) { if (p !== 'host') removePlayer(H.G, p); });
    } else {
      H.code = randCode(); H.G = newGame(H.code, store.get(LS.profile) || {}); H.resuming = false;
    }
    H.conns = {}; L.code = H.code; H.retries = 0; H.opened = false;
    L.hostView = H.resuming ? 'lobby' : 'setup';
    render();
    openHostPeer();
  }
  function openHostPeer() {
    if (L.role !== 'host') return;
    if (H.peer) { try { H.peer.destroy(); } catch (e) {} }
    var p = new Peer(PREFIX + H.code.toLowerCase(), peerOpts());
    H.peer = p;
    p.on('open', function () { if (H.peer !== p) return; H.retries = 0; H.opened = true; L.conn = 'open'; L.err = ''; hostPublish(); });
    p.on('connection', function (c) { if (H.peer === p) hostAccept(c); });
    p.on('disconnected', function () { if (H.peer === p) setTimeout(hostHeal, 1500); });
    p.on('close', function () { if (H.peer === p) setTimeout(hostHeal, 2000); });
    p.on('error', function (e) {
      if (H.peer !== p) return;
      var t = e && e.type;
      if (t === 'unavailable-id') {
        if (!H.resuming && !H.opened && H.G.order.length === 1) { H.code = randCode(); H.G.code = H.code; L.code = H.code; openHostPeer(); return; }
        L.err = 'Reopening your game…'; render();
        if (H.retries++ < 40) setTimeout(function () { if (H.peer === p) openHostPeer(); }, 3000);
        return;
      }
      if (t === 'browser-incompatible') { L.err = 'This browser can’t make direct connections. Use Safari or Chrome.'; render(); return; }
      if (t === 'peer-unavailable') return;
      if (!H.opened) { L.err = 'Can’t reach the matchmaking service. Check the internet connection.'; render(); }
      setTimeout(hostHeal, 3000);
    });
  }
  function hostHeal() {
    var p = H.peer;
    if (L.role !== 'host' || !p) return;
    if (p.destroyed) { openHostPeer(); return; }
    if (p.disconnected) { try { p.reconnect(); } catch (e) {} setTimeout(hostHeal, 4000); }
  }
  function hostGone(pid, left) {
    var G = H.G, x = G.players[pid];
    if (!x) return;
    x.connected = false;
    var liveMaker = G.round && G.round.maker === pid && (G.phase === 'setcode' || G.phase === 'play');
    if (G.phase === 'lobby' || (left && !liveMaker)) removePlayer(G, pid);
    else checkNextReady(G);
    hostPublish();
  }
  function hostAccept(c) {
    c.on('data', function (msg) {
      if (!msg || typeof msg !== 'object') return;
      var G = H.G;
      if (msg.t === 'hello') {
        var tok = String(msg.token || '').slice(0, 64), pid = null;
        G.order.forEach(function (p) { if (G.players[p].id && G.players[p].id === tok) pid = p; });
        if (!pid) {
          if (G.phase !== 'lobby' || G.order.length >= MAX_PLAYERS || !tok) {
            try { c.send({ t: 'full', reason: G.phase !== 'lobby' ? 'started' : 'full' }); } catch (e) {}
            setTimeout(function () { try { c.close(); } catch (e) {} }, 400);
            return;
          }
          pid = addPlayer(G, tok);
        }
        var old = H.conns[pid];
        if (old && old !== c) { try { old.close(); } catch (e) {} }
        c.__pid = pid; H.conns[pid] = c; H.seen[pid] = Date.now();
        G.players[pid].connected = true;
        checkNextReady(G);
        hostPublish();
        return;
      }
      var me = c.__pid;
      if (!me || H.conns[me] !== c) return;
      H.seen[me] = Date.now();
      if (msg.t === 'ping') { try { c.send({ t: 'pong' }); } catch (e) {} return; }
      if (msg.t === 'gone' || msg.t === 'bye') { delete H.conns[me]; try { c.close(); } catch (e) {} hostGone(me, msg.t === 'bye'); return; }
      if (msg.t === 'act') { if (reduce(G, me, msg.a)) hostPublish(); else hostSendState(me); }
      if (msg.t === 'fx') hostFx(me, msg.k, String(msg.to || ''));
    });
    c.on('close', function () {
      var pid = c.__pid;
      if (!pid || H.conns[pid] !== c) return;
      delete H.conns[pid];
      hostGone(pid, false);
    });
    c.on('error', function () {});
  }
  function hostSendState(pid) {
    var c = H.conns[pid];
    if (c && c.open && H.G.players[pid]) { try { c.send({ t: 'state', G: viewFor(H.G, pid), you: pid }); } catch (e) {} }
  }
  function hostPublish() {
    store.set(LS.host, { code: H.code, G: H.G, at: Date.now() });
    Object.keys(H.conns).forEach(function (pid) {
      if (!H.G.players[pid]) { var c = H.conns[pid]; delete H.conns[pid]; try { c.send({ t: 'kicked' }); } catch (e) {} setTimeout(function () { try { c.close(); } catch (e) {} }, 400); return; }
      hostSendState(pid);
    });
    L.G = viewFor(H.G, 'host');
    onState();
    render();
  }
  // a snowball (or a snow shower) for another player: the host passes it on, or catches it
  function hostFx(from, k, to) {
    var G = H.G, now = Date.now();
    if (!G || !G.rules || G.rules.style !== 'xmas' || (k !== 'ball' && k !== 'snow') || to === from || !G.players[to] || !G.players[from]) return;
    H.fxAt = H.fxAt || {};
    if (now - (H.fxAt[from] || 0) < 1200) return;      // a snowball fight, not a flood
    H.fxAt[from] = now;
    if (to === 'host') fxIn(k, from);
    else { var c = H.conns[to]; if (c && c.open) { try { c.send({ t: 'fx', k: k, from: from }); } catch (e) {} } }
  }
  function fxSend(k) {
    var ts = fxTargets(), to = fxTarget(ts), now = Date.now(), x;
    if (!to || (k !== 'ball' && k !== 'snow')) return;
    L.fxNext = L.fxNext || {};
    if (now < (L.fxNext[k] || 0)) { L.sheet = null; toast(k === 'ball' ? 'Packing another snowball…' : 'The snow clouds are still gathering…'); return; }
    L.fxNext[k] = now + (k === 'ball' ? 2500 : 8000);
    L.sheet = null; L.fxWho = to;
    if (L.role === 'host') hostFx('host', k, to);
    else if (C.conn && C.conn.open) { try { C.conn.send({ t: 'fx', k: k, to: to }); } catch (e) {} }
    XFX.out(k);
    x = (L.G.players[to] && L.G.players[to].name) || 'them';
    toast(k === 'ball' ? 'Snowball on its way to ' + x + '!' : 'Let it snow on ' + x + '!');
  }
  function fxIn(k, from) {
    if (k !== 'ball' && k !== 'snow') return;
    var x = L.G && L.G.players && L.G.players[from], name = (x && x.name) || 'Someone';
    if (x) { L.fxFrom = from; L.fxWho = from; }
    L.fxHitAt = Date.now();
    XFX.hit(k, name);
    toast(k === 'ball' ? name + ' threw a snowball at you!' : name + ' made it snow on you!', 3200);
    setTimeout(render, 4100);     // the header's snowball stops wiggling
  }
  setInterval(function () {
    if (L.role !== 'host') return;
    Object.keys(H.conns).forEach(function (pid) { if (Date.now() - (H.seen[pid] || 0) > 10000) { try { H.conns[pid].close(); } catch (e) {} } });
  }, 3000);

  // ---------- guest networking ----------
  var C = { peer: null, conn: null, code: '', token: '', ever: false, timer: null, attempt: 0, lastPong: 0 };

  function guestJoin(code) {
    C.code = code; L.role = 'guest'; L.code = code; L.err = ''; L.conn = 'connecting'; L.G = null; L.me = null; L.profileSent = false; L.lastNotice = null;
    var saved = store.get(LS.guest);
    C.token = (saved && saved.code === code && saved.token) || randToken();
    store.set(LS.guest, { code: code, token: C.token, at: Date.now() });
    C.ever = false; C.attempt = 0; C.probing = false;
    render();
    guestOpenPeer();
  }
  function guestOpenPeer() {
    if (L.role !== 'guest') return;
    if (C.peer && !C.peer.destroyed && !C.peer.disconnected && C.peer.open) { guestConnect(); return; }
    if (C.peer && !C.peer.destroyed && C.peer.disconnected) { try { C.peer.reconnect(); } catch (e) {} guestRetrySoon(); return; }
    var p = new Peer(peerOpts());
    C.peer = p;
    p.on('open', function () { if (C.peer === p) guestConnect(); });
    p.on('error', function (e) {
      if (C.peer !== p) return;
      var t = e && e.type;
      if (t === 'peer-unavailable') {
        if (C.ever) { guestRetrySoon(); return; }
        if (C.probing) { C.probing = false; guestFail(noGame()); return; }
        probeOld(p);
        return;
      }
      if (t === 'browser-incompatible') { guestFail('This browser can’t make direct connections. Use Safari or Chrome.'); return; }
      if (!C.ever) { L.err = 'Can’t reach the matchmaking service. Check the internet connection.'; render(); }
      guestRetrySoon();
    });
  }
  function noGame() { return 'No game found with code ' + C.code + '. Check the code, and keep the host’s screen open.'; }
  // No game under this code: if one is open under the previous version's name, the host's page is out of date.
  function probeOld(p) {
    C.probing = true;
    var c = null;
    var done = function (old) {
      if (!C.probing || C.peer !== p) return;
      C.probing = false; try { if (c) c.close(); } catch (e) {}
      guestFail(old ? 'That game runs an older version of Codebreaker. Ask the host to reload the page, then join again.' : noGame());
    };
    try { c = p.connect(OLD_PREFIX + C.code.toLowerCase(), { reliable: true, serialization: 'json' }); c.on('open', function () { done(true); }); c.on('error', function () {}); } catch (e) { done(false); return; }
    setTimeout(function () { done(false); }, 5000);
  }
  function guestFail(msg) { guestStop(); L.role = null; L.screen = 'join'; L.conn = 'idle'; L.G = null; L.err = msg; render(); }
  function guestConnect() {
    var p = C.peer;
    if (!p || p.destroyed) { guestOpenPeer(); return; }
    if (C.conn) { var o = C.conn; C.conn = null; try { o.close(); } catch (e) {} }
    var c = p.connect(PREFIX + C.code.toLowerCase(), { reliable: true, serialization: 'json' });
    C.conn = c;
    var t = setTimeout(function () { if (C.conn === c && !c.open) { C.conn = null; try { c.close(); } catch (e) {} guestRetrySoon(); } }, 12000);
    c.on('open', function () {
      if (C.conn !== c) return;
      clearTimeout(t); C.attempt = 0; C.lastPong = Date.now();
      c.send({ t: 'hello', token: C.token, v: 4 });
    });
    c.on('data', function (msg) {
      if (C.conn !== c || !msg) return;
      C.lastPong = Date.now();
      if (msg.t === 'state' && msg.G) {
        C.ever = true; L.conn = 'open'; L.err = ''; L.G = msg.G; L.me = msg.you;
        maybeSendProfile();
        onState();
        render();
      } else if (msg.t === 'away') {
        C.conn = null; try { c.close(); } catch (e) {} L.conn = 'lost'; render(); guestRetrySoon();
      } else if (msg.t === 'bye' || msg.t === 'kicked') {
        guestStop(); store.del(LS.guest); L.role = null; L.screen = 'welcome'; L.conn = 'idle'; L.G = null;
        toast(msg.t === 'bye' ? 'The host ended the game' : 'The host removed you from the game');
      } else if (msg.t === 'fx') {
        fxIn(msg.k, msg.from);
      } else if (msg.t === 'full') {
        guestFail(msg.reason === 'started' ? 'That game has already started. Ask the host to tap Play again so you can join the next one.' : 'That game is full (' + MAX_PLAYERS + ' players).');
      }
    });
    c.on('close', function () {
      clearTimeout(t);
      if (C.conn !== c) return;
      C.conn = null;
      if (L.role === 'guest') { L.conn = 'lost'; render(); guestRetrySoon(); }
    });
    c.on('error', function () {});
  }
  function guestRetrySoon() {
    if (L.role !== 'guest') return;
    clearTimeout(C.timer);
    var wait = Math.min(1000 * (1 + C.attempt++), 5000);
    C.timer = setTimeout(function () { if (L.role === 'guest' && !(C.conn && C.conn.open)) guestOpenPeer(); }, wait);
  }
  function guestSend(a) { if (C.conn && C.conn.open) { try { C.conn.send({ t: 'act', a: a }); } catch (e) {} } }
  function guestStop() {
    clearTimeout(C.timer);
    if (C.peer) { try { C.peer.destroy(); } catch (e) {} }
    C.peer = null; C.conn = null;
  }
  setInterval(function () {
    if (L.role !== 'guest' || !C.conn || !C.conn.open) return;
    try { C.conn.send({ t: 'ping' }); } catch (e) {}
    if (Date.now() - C.lastPong > 12000) { var c = C.conn; C.conn = null; try { c.close(); } catch (e) {} L.conn = 'lost'; render(); guestRetrySoon(); }
  }, 4000);
  function maybeSendProfile() {
    if (L.profileSent || !L.G || L.G.phase !== 'lobby' || !L.me || !L.G.players[L.me]) return;
    L.profileSent = true;
    var prof = store.get(LS.profile) || {}, me = L.G.players[L.me];
    if (!me.name && prof.name) {
      var a = { type: 'profile', name: prof.name };
      if (okColor(prof.token) && !L.G.order.some(function (p) { return p !== L.me && L.G.players[p].token === prof.token; })) a.token = prof.token;
      act(a);
    }
  }

  // ---------- actions ----------
  function act(a) {
    if (L.role === 'host') { if (H.G && reduce(H.G, 'host', a)) hostPublish(); }
    else if (L.role === 'guest') guestSend(a);
  }
  function leaveGame() {
    if (L.role && !confirm(L.role === 'host' ? 'End this game for everyone?' : 'Leave this game?')) return;
    if (L.role === 'host') {
      var hp = H.peer, cs = H.conns; H.peer = null; H.conns = {}; store.del(LS.host);
      Object.keys(cs).forEach(function (pid) { var c = cs[pid]; if (c && c.open) { try { c.send({ t: 'bye' }); } catch (e) {} } });
      setTimeout(function () { if (hp) { try { hp.destroy(); } catch (e) {} } }, 300);
    }
    if (L.role === 'guest') {
      var gc = C.conn;
      if (gc && gc.open) { try { gc.send({ t: 'bye' }); } catch (e) {} }
      var gp = C.peer; C.peer = null; C.conn = null; clearTimeout(C.timer);
      setTimeout(function () { if (gp) { try { gp.destroy(); } catch (e) {} } }, 300);
      store.del(LS.guest);
    }
    L.role = null; L.me = null; L.screen = 'welcome'; L.G = null; L.conn = 'idle'; L.err = ''; L.held = null; L.sheet = null;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    render();
  }

  // ---------- wake lock & visibility ----------
  var wl = null;
  function wake() {
    try {
      if (L.role && 'wakeLock' in navigator && !wl && document.visibilityState === 'visible') {
        navigator.wakeLock.request('screen').then(function (lock) { wl = lock; lock.addEventListener('release', function () { wl = null; }); }).catch(function () {});
      }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    wake();
    if (L.role === 'host') hostHeal();
    if (L.role === 'guest' && !(C.conn && C.conn.open)) { C.attempt = 0; guestOpenPeer(); }
  });
  window.addEventListener('pagehide', function () {
    try {
      if (L.role === 'guest' && C.conn && C.conn.open) C.conn.send({ t: 'gone' });
      if (L.role === 'host') Object.keys(H.conns).forEach(function (pid) { var c = H.conns[pid]; if (c && c.open) c.send({ t: 'away' }); });
    } catch (e) {}
  });

  // ---------- render helpers ----------
  var fresh = { peg: 0, key: 0 };
  function anim(key) {
    var t = L.seen.get(key), now = Date.now();
    if (t === undefined) { L.seen.set(key, now); if (/:k[bw]\d|:[KB][bw]\d/.test(key)) fresh.key++; else fresh.peg++; return ' drop'; }
    return now - t < 900 ? ' drop' : '';
  }
  function pegEl(c, key) { return '<div class="peg ' + c + anim(key) + '" data-k="' + key + '"></div>'; }
  var I = {
    back: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
    lock: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    eyeoff: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10 10 0 0 1 12 5c5 0 9 4.5 10 7a13 13 0 0 1-3 4.2"/><path d="M6.6 6.6C4.3 8 2.7 10.1 2 12c1 2.5 5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none;color:var(--wink)"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    check: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4ADE80" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    warn: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg>',
    arrow: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    swap: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h14l-3-3M20 16H6l3 3"/></svg>',
    share: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M16 6l-4-4-4 4"/><path d="M12 2v13"/></svg>',
    dice: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.2" fill="currentColor"/><circle cx="15" cy="15" r="1.2" fill="currentColor"/><circle cx="15" cy="9" r="1.2" fill="currentColor"/><circle cx="9" cy="15" r="1.2" fill="currentColor"/></svg>',
    bulb: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3z"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    crown: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/></svg>'
  };
  var dots = '<span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>';
  function mp(c) { return '<span class="peg ' + c + '" style="display:inline-block;width:14px;height:14px;vertical-align:-2px;margin:0 1px"></span>'; }

  function me() { return L.me; }
  function P(p) { return L.G.players[p]; }
  function nm(p) { var x = L.G && L.G.players[p]; return x && x.name ? esc(x.name) : 'Player'; }
  function nmU(p) { var x = L.G && L.G.players[p]; return esc(x && x.name ? x.name.toUpperCase() : 'PLAYER'); }
  function who(p) { return p === me() ? 'You' : nm(p); }
  function tok(p) { var x = L.G.players[p]; return x ? x.token : 'pearl'; }
  function gk() { var G = L.G; return G.game + ':' + (G.round ? G.round.n : 0); }
  function crackers() { var R = L.G.round; return R ? R.crackers.filter(function (p) { return L.G.players[p]; }) : []; }
  function boardIds() { var R = L.G.round; return R ? Object.keys(R.boards) : []; }
  function myBid() { return boardIdFor(L.G.round, me()); }
  function boardName(id) { return id === 'team' ? 'the team' : nm(id); }
  function totalRounds() { return L.G.makers.length || (L.G.order.length * L.G.rules.turns); }
  function rankOf(p) { var G = L.G, s = G.scores[p] || 0; return 1 + G.order.filter(function (q) { return (G.scores[q] || 0) > s; }).length; }
  function hintsLeft() { var G = L.G; return G.rules.hints - ((G.hintCount && G.hintCount[me()]) || 0); }
  function myHintsThisRound() { var G = L.G; return ((G.hintLog && G.hintLog[me()]) || []).filter(function (h) { return G.round && h.n === G.round.n && h.kind !== 'nothing'; }); }

  function scorePill() {
    var G = L.G;
    if (G.order.length <= 3) {
      return '<div class="pill" aria-label="Scores" style="flex:none;gap:5px;padding:7px 10px">' + G.order.map(function (p, i) { return '<span class="peg ' + tok(p) + '"' + (i ? ' style="margin-left:5px"' : '') + '></span>' + fmt(G.scores[p]); }).join('') + '</div>';
    }
    return '<div class="pill" aria-label="Your score" style="flex:none"><span class="peg ' + tok(me()) + '"></span>' + fmt(G.scores[me()]) + '<span class="dim">#' + rankOf(me()) + '</span></div>';
  }
  function lvBadge(lv) { return '<span class="lvb lv-' + lv + '">' + LV[lv].name + ' ×' + LV[lv].x + '</span>'; }
  // levels only need a mention when the game uses more than plain Normal
  function lvShown(G) { return G.rules.pick === 'breaker' || roundLevel(G) !== 'normal'; }
  function roleChip(isMaker) { return isMaker ? '<span class="chip brass"><span class="tx xa xa-santa"></span><span class="ctx">CODEMAKER</span></span>' : '<span class="chip pc"><span class="tx xa xa-elf"></span><span class="ctx">CODEBREAKER</span></span>'; }
  function helpBtn() { return '<button data-a="rules" aria-label="How to play" style="width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.08);font:700 16px Inter,sans-serif;color:var(--ink);flex:none">?</button>'; }
  // ---------- the snowball fight (Christmas style): throw a snowball at another player's screen, or make it snow there ----------
  function fxTargets() {
    var G = L.G;
    if (!G || !G.rules || G.rules.style !== 'xmas' || !G.order) return [];
    return G.order.filter(function (p) { return p !== me() && G.players[p] && G.players[p].connected !== false; });
  }
  function fxTarget(ts) { return ts.indexOf(L.fxWho) >= 0 ? L.fxWho : ts[0]; }
  function snowBtn() {
    if (!fxTargets().length) return '';
    return '<button class="snowbtn' + (Date.now() - (L.fxHitAt || 0) < 4000 ? ' hit' : '') + '" data-a="fxMenu" aria-label="Snowball fight"></button>';
  }
  function gameHdr(left) {
    var sb = snowBtn();
    return '<div class="hdr' + (sb ? ' fxon' : '') + '"><div class="hl" style="white-space:nowrap;font-size:12px;gap:6px">' + left + '</div><div style="display:flex;align-items:center;gap:8px">' + scorePill() + sb + helpBtn() + '</div></div>';
  }
  function connBanner() {
    var G = L.G;
    if (!G) return '';
    if (L.role === 'guest' && L.conn !== 'open') return '<div class="banner warn">' + I.warn + '<div class="grow">Connection lost. Reconnecting to ' + nm('host') + '…</div></div>';
    var out = '';
    if (L.role === 'host' && G.phase !== 'lobby') {
      G.order.forEach(function (p) {
        if (P(p).connected) return;
        var liveMaker = G.round && G.round.maker === p && (G.phase === 'setcode' || G.phase === 'play');
        out += '<div class="banner warn">' + I.warn + '<div class="grow">' + nm(p) + '’s phone dropped out. ' + (liveMaker ? 'Waiting for them to come back.' : 'They can open the link again.') + '</div>' +
          (liveMaker ? '' : '<button class="btn btn-g sm" style="width:auto;padding:0 12px;flex:none" data-a="kick" data-p="' + p + '">Remove</button>') + '</div>';
      });
      if (L.err && H.opened) out += '<div class="banner warn">' + I.warn + '<div class="grow">' + esc(L.err) + '</div></div>';
    }
    if (L.role === 'guest' && G.round && (G.phase === 'setcode' || G.phase === 'play') && !P(G.round.maker).connected) {
      out += '<div class="banner warn">' + I.warn + '<div class="grow">' + nm(G.round.maker) + '’s phone dropped out. Waiting for them to come back.</div></div>';
    }
    return out;
  }

  // ---------- boards (same orientation for everyone: code at the top, guess 1 at the bottom) ----------
  function rowModel(b, r) {
    var g = b.guesses[r];
    var live = !g && r === b.guesses.length && L.G.phase === 'play' && (b.state === 'guessing' || b.state === 'scoring');
    return { r: r, g: g, live: live, pegs: g ? g.pegs : (live ? b.cur : [null, null, null, null]), keys: g ? g.keys : (live && b.state === 'scoring' ? b.keys : []) };
  }
  function keysHtml(keys, rk) {
    var cnt = { b: 0, w: 0 }, out = '';
    for (var i = 0; i < 4; i++) {
      var k = keys[i];
      if (k) { var key = rk + ':k' + k + (cnt[k]++); out += '<div class="khole"><div class="peg ' + (k === 'b' ? 'kb' : 'kp') + anim(key) + '" data-k="' + key + '"></div></div>'; }
      else out += '<div class="khole"></div>';
    }
    return '<div class="keys" aria-label="' + count(keys, 'b') + ' gold, ' + count(keys, 'w') + ' white">' + out + '</div>';
  }
  function rowHtml(m, opts, rk0, marks, showBy) {
    var rk = rk0 + ':r' + m.r, i, holes = '', interactive = opts.interactive && m.live;
    for (i = 0; i < 4; i++) {
      var c = m.pegs[i], inner = c ? pegEl(c, rk + ':' + i + ':' + c) : '', mk = marks && marks[m.r + ':' + i];
      var hc = 'hole' + (mk ? (mk === 'right' ? ' hr' : ' he') : '');
      holes += interactive
        ? '<button class="hb' + (L.held && !c ? ' target' : '') + '" data-a="hole" data-i="' + i + '" aria-label="' + (c ? CN[c] + ' in position ' + (i + 1) + ', tap to lift out' : 'Position ' + (i + 1) + ', empty') + '"><div class="' + hc + '">' + inner + '</div></button>'
        : '<div class="' + hc + '"' + (mk ? ' aria-label="' + (mk === 'right' ? 'Hint: right position' : 'Hint: right colour, other position') + '"' : '') + '>' + inner + '</div>';
    }
    var cls = 'row' + (m.live ? ' live' + (opts.blue ? ' blue' : '') : '') + (!m.g && !m.live ? ' empty' : '') + (interactive ? ' act' : '');
    var fixed = m.g && m.g.fixed;
    var by = showBy && m.g && m.g.by && L.G.players[m.g.by] ? '<span class="peg ' + tok(m.g.by) + '" style="display:inline-block;width:8px;height:8px;margin-left:3px;vertical-align:1px"></span>' : '';
    return '<div class="' + cls + '"><div class="rn' + (fixed ? ' corr' : '') + '"' + (fixed ? ' title="Score was corrected" aria-label="Row ' + (m.r + 1) + ', score was corrected"' : '') + '>' + (m.r + 1) + (fixed ? '!' : '') + by + '</div><div class="pegs">' + holes + '</div>' + keysHtml(m.keys, rk) + '</div>';
  }
  function hintMarks() {
    var marks = {};
    myHintsThisRound().forEach(function (h) { marks[h.r + ':' + h.i] = h.kind; });
    return marks;
  }
  function boardHtml(b, bid, opts) {
    var G = L.G, R = G.round, out = '', r, rk = gk() + ':' + bid, isMaker = R.maker === me();
    if (isMaker) {
      out += '<div class="coderow" style="margin:0 -12px 8px">' + I.eye + '<div style="flex:1;display:flex;gap:14px;padding-left:8px">' + R.secret.map(function (c) { return '<div class="hole">' + (c ? '<div class="peg ' + c + '"></div>' : '') + '</div>'; }).join('') + '</div><div style="font:600 11px Inter,sans-serif;color:var(--wink)">Your code</div></div>';
    } else if (G.phase === 'setcode') {
      var gh = '';
      for (var i = 0; i < 4; i++) gh += '<div class="hole">' + (R.secret[i] ? '<div class="peg ghost" data-k="g' + gk() + i + '"></div>' : '') + '</div>';
      out += '<div class="ghosts" aria-label="' + R.secret.filter(Boolean).length + ' of 4 pegs placed behind the shield">' + gh + '</div>';
      out += '<div class="plate tape sheen" style="justify-content:center;padding:0 16px"><span class="tag">' + I.lock + nmU(R.maker) + ' <span class="tn">IS HIDING THE CODE</span><span class="th">IS ENCRYPTING</span><span class="tx">IS WRAPPING THE CODE</span></span></div>';
    } else {
      var lvOn = lvShown(G) && (G.phase === 'setcode' || G.phase === 'play');
      out += '<div class="plate tape"><div class="q">?</div><div class="q">?</div><div class="q">?</div><div class="q">?</div>' + (lvOn ? '<span class="lvtape">' + lvBadge(roundLevel(G)) + '</span>' : '') + '<span class="tag" style="margin-left:' + (lvOn ? '6px' : 'auto') + ';padding:6px 8px" role="img" aria-label="Code hidden behind the shield">' + I.lock + '</span></div>';
    }
    var marks = !isMaker && bid === myBid() ? hintMarks() : null;
    for (r = G.rules.rows - 1; r >= 0; r--) out += rowHtml(rowModel(b, r), opts, rk, marks, bid === 'team');
    return '<div class="board wood" style="padding-bottom:8px">' + out + '</div>';
  }
  function trayHtml(opts) {
    var out = '', cols = palette(roundLevel(L.G));
    cols.forEach(function (c) {
      var held = opts.held === c, dis = opts.disabled && opts.disabled(c);
      out += '<button class="tp' + (held ? ' held' : '') + '" ' + (opts.action ? 'data-a="' + opts.action + '" data-c="' + c + '"' : 'tabindex="-1"') + (dis ? ' disabled' : '') + ' aria-label="' + (opts.label || 'Pick up') + ' ' + CN[c] + '"' + (opts.action === 'pick' ? ' aria-pressed="' + held + '"' : '') + '><div class="peg ' + c + '"></div><span>' + CN[c] + '</span></button>';
    });
    return '<div class="traygrid tray' + (cols.length > 6 ? ' t8' : '') + (opts.dim ? ' dim' : '') + '">' + out + (opts.msg ? '<div class="tmsg">' + opts.msg + '</div>' : '') + '</div>';
  }
  function qrSvg(text) {
    try {
      var q = qrcode(0, 'M'); q.addData(text); q.make();
      var n = q.getModuleCount(), d = '';
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) d += 'M' + c + ',' + r + 'h1v1h-1z';
      return '<svg viewBox="0 0 ' + n + ' ' + n + '" width="100%" height="100%" shape-rendering="crispEdges" role="img" aria-label="QR code that opens this game"><path d="' + d + '" fill="#09090B"/></svg>';
    } catch (e) { return ''; }
  }
  function shareBlock() {
    var url = joinUrl(L.code), text = 'Join my Codebreaker game: ' + url;
    var out = '<div style="display:flex;flex-direction:column;gap:10px">';
    if (navigator.share) out += '<button class="btn btn-g sm" data-a="share">' + I.share + 'Share invite link</button>';
    out += '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">' +
      '<a class="btn btn-g sm" href="https://wa.me/?text=' + encodeURIComponent(text) + '" target="_blank" rel="noopener">WhatsApp</a>' +
      '<a class="btn btn-g sm" href="sms:?&amp;body=' + encodeURIComponent(text) + '">SMS</a>' +
      '<button class="btn btn-g sm" data-a="copy">Copy</button></div>';
    out += '<div class="urlbox">' + esc(url) + '</div>';
    if (location.protocol === 'file:') out += '<div class="banner warn">' + I.warn + '<div class="grow">This page was opened as a file, so the link only works on this phone.</div></div>';
    return out + '</div>';
  }
  function playerRow(p, right) {
    return '<div class="card" style="padding:10px 12px"><div class="peg ' + tok(p) + '" style="width:28px;height:28px"></div><div style="flex:1;min-width:0;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (P(p).name ? (p === me() ? esc(P(p).name) + ' <span style="color:var(--mut);font-weight:500">(you)</span>' : nm(p)) : '<span style="color:var(--mut);font-weight:500">' + (p === me() ? 'You' : 'Joining…') + '</span>') + '</div>' + right + '</div>';
  }
  function hintText(h) {
    if (h.kind === 'right') return 'Guess ' + (h.r + 1) + ', position ' + (h.i + 1) + ': ' + mp(h.c) + ' <b>' + CN[h.c] + '</b> is in the right position.';
    if (h.kind === 'elsewhere') return 'Guess ' + (h.r + 1) + ', position ' + (h.i + 1) + ': ' + mp(h.c) + ' <b>' + CN[h.c] + '</b> is in the code, but in another position.';
    return 'Nothing new to explain yet: your key pegs already say it all. No points taken.';
  }

  // Effects and music switch on and off on their own: each lit button is on.
  // the Christmas scene can follow the phone's tilt (an iPhone asks first)
  function tiltRow(lw) {
    var on = XFX.tiltOn();
    return '<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><span class="lab" style="flex:none' + (lw ? ';width:' + lw + 'px' : '') + '">TILT</span><div class="segs">' +
      '<button class="seg' + (on ? ' on' : '') + '" data-a="tilt" data-v="' + (on ? 'off' : 'on') + '" aria-pressed="' + on + '">Scene follows the phone</button></div></div>';
  }
  function audioRow(lw) {
    var b = function (a, label, on) { return '<button class="seg' + (on ? ' on' : '') + '" data-a="' + a + '" data-v="' + (on ? 'off' : 'on') + '" aria-pressed="' + on + '">' + label + '</button>'; };
    return '<div style="display:flex;align-items:center;gap:10px"><span class="lab" style="flex:none' + (lw ? ';width:' + lw + 'px' : '') + '">AUDIO</span><div class="segs">' + b('sound', 'Effects', SFX.on()) + b('music', 'Music', SFX.musicOn()) + '</div></div>';
  }

  // ---------- screens ----------
  function scrWelcome() {
    var savedHost = store.get(LS.host), savedGuest = store.get(LS.guest);
    var fresh = function (s) { return s && s.code && s.at && Date.now() - s.at < 12 * 3600 * 1000; };
    var resume = '';
    if (fresh(savedHost)) resume += '<button class="btn btn-g" data-a="resume">Resume game ' + esc(savedHost.code) + '</button>';
    if (fresh(savedGuest)) resume += '<button class="btn btn-g" data-a="rejoin">Rejoin game ' + esc(savedGuest.code) + '</button>';
    var logo = ['ruby', 'amber', 'jade', 'cobalt'].map(function (c, i) { return '<div class="hole" style="width:54px;height:54px"><div class="peg ' + c + ' drop" style="width:44px;height:44px;animation-delay:' + (0.15 + i * 0.2) + 's"></div></div>'; }).join('');
    return '<div class="scr" data-k="welcome"><div class="wrain" aria-hidden="true"></div><div class="grid3d" aria-hidden="true"><i></i></div>' + '<div class="xdecor" aria-hidden="true"><div class="wsleigh">' + SLEIGH + '</div><div class="xground"></div></div>' +
      '<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px;padding-top:16px">' +
      '<div class="wood logo3d" style="border-radius:26px;padding:20px 22px;display:flex;gap:14px" aria-hidden="true">' + logo + '</div>' +
      '<div style="text-align:center;animation:rise .6s ease 1s both"><h1 class="disp title-glow" style="margin:0;font-size:76px;line-height:.9">CODEBREAKER</h1>' +
      '<p class="typed"><span class="tn">Crack the code. Trust no one.</span><span class="th">&gt; breach the code</span><span class="tx">Guess what’s in the present.</span></p><p style="margin:10px 0 0;color:var(--mut);font-size:15px;line-height:1.5">A code-cracking game for 2 to 6 phones.<br>One hides the secret. The others crack it.</p></div>' +
      '<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%;animation:rise .6s ease 1.25s both">' +
      ['Hide a code of 4 pegs', 'Crack it before the rows run out', 'Take turns hiding'].map(function (s, i) {
        return '<div style="padding:14px 8px;border-radius:16px;background:rgba(255,255,255,.05);text-align:center"><div class="disp" style="font-size:22px;font-weight:800;color:var(--gold)"><span class="tnh">' + (i + 1) + '</span><span class="tx">' + ['<i class="xa xa-santa" style="font-size:40px"></i>', '<i class="xa xa-elf" style="font-size:40px"></i>', '<i class="xa xa-gift" style="font-size:32px"></i>'][i] + '</span></div><div style="margin-top:6px;font-size:13px;line-height:1.35;color:#D4D4D8">' + s + '</div></div>';
      }).join('') + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:12px;animation:rise .6s ease 1.5s both">' + resume +
      '<button class="btn btn-p" data-a="host">Host a game</button><button class="btn btn-g" data-a="gojoin">Join a game</button>' +
      '<div style="display:flex;align-items:center;gap:10px"><span class="lab" style="flex:none;width:52px">STYLE</span><div class="segs">' + ['noir', 'hacker', 'xmas'].map(function (v) { var on = localStyle() === v; return '<button class="seg' + (on ? ' on' : '') + '" data-a="localStyle" data-v="' + v + '" aria-pressed="' + on + '">' + STYLE_NAMES[v] + '</button>'; }).join('') + '</div></div>' +
      audioRow(52) +
      '<button class="linkbtn" data-a="rules">How to play</button></div></div>';
  }
  function scrJoin() {
    var code = L.joinCode, connecting = L.role === 'guest', tiles = '';
    for (var i = 0; i < 4; i++) tiles += '<div class="tile disp' + (i === code.length && !connecting ? ' cur' : '') + '">' + esc(code[i] || '') + (i === code.length && !connecting ? '<div class="caret"></div>' : '') + '</div>';
    var btn = connecting ? '<button class="btn btn-p" disabled>Connecting ' + dots + '</button>'
      : (code.length === 4 ? '<button class="btn btn-p" data-a="join">Join game ' + esc(code) + '</button>' : '<button class="btn" disabled>Enter all 4 characters</button>');
    return '<div class="scr" data-k="join" style="gap:22px">' +
      '<div class="hdr" style="justify-content:flex-start;gap:6px"><button class="back" data-a="' + (connecting ? 'cancelJoin' : 'home') + '" aria-label="Back">' + I.back + '</button><h1 class="disp" style="margin:0;font-size:22px;font-weight:700">Join a game</h1></div>' +
      '<p style="margin:0;font-size:16px;line-height:1.5;color:#D4D4D8">Enter the 4-character code on the host’s phone, or open the link they sent you.</p>' +
      '<div style="display:flex;flex-direction:column;gap:10px"><label for="code-in" class="lab">GAME CODE</label>' +
      '<div class="tiles">' + tiles + '<input id="code-in" class="codein" value="' + esc(code) + '" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false"' + (connecting ? ' disabled' : '') + '></div></div>' +
      (L.err ? '<div class="banner warn">' + I.warn + '<div class="grow">' + esc(L.err) + '</div></div>' : '') +
      (connecting ? '<div class="card"><div style="flex:1;font-size:15px;color:#D4D4D8">Finding game ' + esc(code) + '…</div>' + dots + '</div>' : '') +
      '<div style="margin-top:auto">' + btn + '</div></div>';
  }
  function scrStarting() {
    return '<div class="scr" data-k="starting" style="justify-content:center;align-items:center;text-align:center;gap:18px">' +
      '<div class="wood" style="width:120px;height:120px;border-radius:50%;display:flex;align-items:center;justify-content:center"><div style="width:84px;height:84px;border-radius:50%;border:3px dashed rgba(var(--goldrgb),.6);animation:spin 3s linear infinite"></div></div>' +
      '<div class="disp" style="font-size:24px;font-weight:800">Starting your game</div>' +
      '<div style="color:var(--mut);font-size:15px;max-width:300px;line-height:1.45">' + (L.err ? esc(L.err) : 'Setting up the connection ' + dots) + '</div>' +
      '<button class="btn btn-g sm" style="width:auto;padding:0 20px" data-a="leave">Cancel</button></div>';
  }
  // ---------- setting a game up: the host chooses everything, the others see it and get ready ----------
  function nameColourHtml(G) {
    var mine = P(me()), name = L.nameDraft !== null ? L.nameDraft : mine.name, locked = mine.ready && me() !== 'host';
    var toks = COLORS.map(function (c) {
      var owner = G.order.filter(function (p) { return p !== me() && P(p).token === c; })[0], sel = c === mine.token;
      return '<button class="tok' + (sel ? ' sel' : '') + '" data-a="token" data-c="' + c + '"' + (owner || locked ? ' disabled' : '') + ' aria-pressed="' + sel + '" aria-label="' + CN[c] + (owner ? ', taken by ' + nm(owner) : '') + '"><div class="peg ' + c + '"></div><span>' + (owner ? (P(owner).name ? nm(owner) : 'Taken') : CN[c]) + '</span></button>';
    }).join('');
    return '<div style="display:flex;flex-direction:column;gap:10px"><label for="name-in" class="lab">YOUR NAME</label><input id="name-in" class="namein" value="' + esc(name) + '" maxlength="14" autocomplete="nickname" enterkeyhint="done"' + (locked ? ' readonly' : '') + '></div>' +
      '<div style="display:flex;flex-direction:column;gap:12px"><div class="lab">YOUR COLOUR</div><div style="display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px">' + toks + '</div></div>';
  }
  // every setting, for the host to change
  function settingsCard(G) {
    var host = L.role === 'host', r = G.rules, rounds = G.order.length * r.turns;
    var seg = function (key, vals, labels) {
      return '<div class="segs">' + vals.map(function (v, i) {
        var on = (key === 'level' ? gameLevel(G) : G.rules[key]) === v;
        return '<button class="seg' + (on ? ' on' : '') + '"' + (host ? ' data-a="rule" data-k="' + key + '" data-v="' + v + '"' : ' disabled') + ' aria-pressed="' + on + '">' + (labels ? labels[i] : v) + '</button>';
      }).join('') + '</div>';
    };
    var sw = function (key, label) { var on = G.rules[key]; return '<button class="sw' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + label + '"' + (host ? ' data-a="toggle" data-k="' + key + '"' : ' disabled') + '><i></i></button>'; };
    var line = function (label, sub, ctrl) { return '<div style="display:flex;flex-direction:column;gap:8px"><div><div style="font-size:14px;color:#E4E4E7">' + label + '</div>' + (sub ? '<div style="font-size:12px;color:var(--dim);margin-top:2px;line-height:1.4">' + sub + '</div>' : '') + '</div>' + ctrl + '</div>'; };
    return '<div style="border-radius:20px;padding:16px;background:rgba(255,255,255,.04);box-shadow:inset 0 0 0 1px rgba(255,255,255,.06);display:flex;flex-direction:column;gap:16px">' +
      '<div class="lab">GAME SETTINGS</div>' +
      line('Style', 'Everyone in this game sees the same style.', seg('style', ['noir', 'hacker', 'xmas'], ['Noir', 'Hacker', 'Christmas'])) +
      line('Turns as Codemaker', 'How often each player hides the code' + (G.order.length > 1 ? ' · ' + rounds + ' rounds in total' : ''), seg('turns', [1, 2, 3])) +
      line('Scoring', r.scoring === 'breaker' ? 'Codebreakers score: the fewer guesses, the more points. With ' + r.rows + ' rows, cracking it on guess 1 is worth ' + r.rows + ', on the last row 1, not cracked 0. The Codemaker scores nothing.' : 'As in the original board game: the Codemaker gets 1 point for every guess the Codebreakers need, +1 for a code that’s never cracked. Codebreakers score nothing.', seg('scoring', ['maker', 'breaker'], ['Codemaker scores', 'Codebreakers score'])) +
      (r.pick === 'breaker' ? '' : line('Level', lvText(gameLevel(G)) + ' in the code' + (LV[gameLevel(G)].x > 1 ? ', points ×' + LV[gameLevel(G)].x : '') + '.', seg('level', LEVELS, LEVELS.map(function (l) { return LV[l].name; })))) +
      '<div style="display:flex;align-items:center;gap:12px;min-height:44px"><div style="flex:1"><div style="font-size:14px;color:#E4E4E7">Codebreakers pick the level</div><div style="font-size:12px;color:var(--dim);margin-top:2px;line-height:1.4">' +
      (r.pick === 'breaker' ? 'Every round the Codebreaker who is furthest behind picks: Normal, Hard, Expert or Insane, worth ×1, ×2, ×3 or ×4 points. A way to catch up. It comes with “Codebreakers score”.' : 'A chance to catch up: the Codebreaker who is behind picks a harder level for more points. Turning this on sets Scoring to “Codebreakers score”.') + '</div></div>' +
      '<button class="sw' + (r.pick === 'breaker' ? ' on' : '') + '" role="switch" aria-checked="' + (r.pick === 'breaker') + '" aria-label="Codebreakers pick the level"' + (host ? ' data-a="rule" data-k="pick" data-v="' + (r.pick === 'breaker' ? 'host' : 'breaker') + '"' : ' disabled') + '><i></i></button></div>' +
      line('With 3 or more players, Codebreakers play on', r.mode === 'team' ? 'One shared board: Codebreakers take turns, one row each, and crack the code together.' : 'Their own board: everyone races to crack the same code.', seg('mode', ['own', 'team'], ['Own boards', 'One shared board'])) +
      (r.mode === 'own' ? line('Round ends', r.finish === 'first' ? 'As soon as one Codebreaker cracks the code. The Codemaker scores only the winner’s guesses.' : 'When every Codebreaker has cracked the code or run out of rows.', seg('finish', ['all', 'first'], ['When all are done', 'First to crack'])) : '') +
      line('Rows to crack the code', '', seg('rows', [8, 10, 12])) +
      line('Score check', r.check === 'each' ? 'A wrong score can’t be handed back, and everyone sees it was corrected. The app only says it’s wrong, not why.' : (r.check === 'reveal' ? 'Mistakes are shown when the code is revealed.' : 'Nothing is checked: the Codemaker is trusted.'), seg('check', ['off', 'reveal', 'each'], ['Off', 'At reveal', 'Every guess'])) +
      (r.check === 'each' ? line('Penalty for a wrong score', 'Taken off the Codemaker for every wrong attempt', seg('penalty', [1, 2, 3], ['1 pt', '2 pts', '3 pts'])) : '') +
      line('Hints per player', 'For the whole game. A hint explains one of your earlier key pegs, e.g. “guess 3, position 2 was right”. It never reveals a colour you haven’t played.', seg('hints', [0, 1, 2, 3, 5], ['Off', '1', '2', '3', '5'])) +
      (r.hints ? line('Hint cost', 'Points taken off the player who asks', seg('hintCost', [1, 2, 3], ['1 pt', '2 pts', '3 pts'])) : '') + '</div>';
  }
  // the settings at a glance, for everyone in the lobby
  function rulesList(G) {
    var r = G.rules, lv = gameLevel(G), rows = [
      ['Style', STYLE_NAMES[r.style] || 'Noir'],
      ['Rounds', r.turns + ' turn' + (r.turns > 1 ? 's' : '') + ' each as Codemaker' + (G.order.length > 1 ? ' · ' + G.order.length * r.turns + ' rounds' : '')],
      ['Scoring', r.scoring === 'breaker' ? 'Codebreakers score' : 'Codemaker scores'],
      ['Level', r.pick === 'breaker' ? 'The one behind picks it, ×1 to ×4' : LV[lv].name + ' · ' + lvText(lv) + (LV[lv].x > 1 ? ' · ×' + LV[lv].x : '')],
      ['Rows', String(r.rows)],
      ['Score check', r.check === 'each' ? 'Every guess · ' + fmt(-r.penalty) + ' for a wrong score' : (r.check === 'reveal' ? 'At reveal' : 'Off')],
      ['Hints', r.hints ? r.hints + ' each · ' + fmt(-r.hintCost) + ' per hint' : 'Off']
    ];
    if (G.order.length > 2) rows.push(['Codebreakers', r.mode === 'team' ? 'One shared board' : 'Own boards' + (r.finish === 'first' ? ' · first to crack wins' : '')]);
    rows.push(['First Codemaker', P(G.firstMaker) ? who(G.firstMaker) : nm('host')]);
    return '<div class="rlist">' + rows.map(function (x) { return '<div class="rr"><span>' + x[0] + '</span><b>' + esc(x[1]) + '</b></div>'; }).join('') + '</div>';
  }
  // the host's first screen: their name and colour, and every setting, before anyone is invited
  function scrHostSetup() {
    var G = L.G, mine = P(me()), name = L.nameDraft !== null ? L.nameDraft : mine.name, ok = cleanName(name).length > 0, joined = G.order.length > 1;
    return '<div class="scr" data-k="hostsetup" style="gap:18px">' +
      '<div class="hdr" style="justify-content:flex-start;gap:6px"><button class="back" data-a="' + (joined ? 'setupDone' : 'leave') + '" aria-label="' + (joined ? 'Back to the players' : 'End game') + '">' + I.back + '</button><h1 class="disp" style="margin:0;font-size:22px;font-weight:700;flex:1">' + (joined ? 'Game settings' : 'New game') + '</h1>' + helpBtn() + '</div>' + connBanner() +
      '<p class="sub" style="margin:0">You’re the host: set the game up' + (joined ? '. Changing a setting asks everyone to get ready again.' : ', then invite the others. They see these settings and only have to get ready.') + '</p>' +
      nameColourHtml(G) + settingsCard(G) +
      '<div class="bottom" style="flex-direction:column"><button class="btn btn-p" data-a="setupDone"' + (ok ? '' : ' disabled') + '>' + (ok ? (joined ? 'Back to the players ' : 'Invite players ') + I.arrow : 'Enter your name first') + '</button></div></div>';
  }
  // who is in, who is ready, and who hides the code first (the host taps a player)
  function lobbyPlayers(G) {
    var host = L.role === 'host';
    return G.order.map(function (p) {
      var first = G.firstMaker === p, x = P(p);
      var right = (first ? '<span class="chip steel" style="font-size:10px">MAKES FIRST</span>' : '') + (p === 'host' ? '<span class="chip brass" style="font-size:10px">HOST</span>'
        : (!x.connected ? (host ? '<button class="btn btn-g sm" style="width:auto;padding:0 10px" data-a="kick" data-p="' + p + '">Remove</button>' : '<span style="font-size:12px;color:#FCD34D">offline</span>')
          : (x.ready ? I.check : '<span style="color:var(--mut);font-size:13px">' + (x.name ? 'Getting ready' : 'Choosing a name') + '</span>')));
      return '<div class="card" style="padding:4px 12px 4px 4px' + (first ? ';box-shadow:inset 0 0 0 2px var(--sel)' : '') + '"><button style="flex:1;min-width:0;display:flex;align-items:center;gap:12px;min-height:44px;padding-left:8px;text-align:left"' + (host ? ' data-a="firstMaker" data-p="' + p + '"' : ' tabindex="-1"') + ' aria-pressed="' + first + '" aria-label="' + (x.name ? nm(p) : 'Player') + ' makes the code first"><div class="peg ' + tok(p) + '" style="width:28px;height:28px"></div><div style="flex:1;min-width:0;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + (x.name ? (p === me() ? nm(p) + ' <span style="color:var(--mut);font-weight:400">(you)</span>' : nm(p)) : '<span style="color:var(--mut);font-weight:400">Joining…</span>') + '</div></button><div style="display:flex;align-items:center;gap:6px;flex:none">' + right + '</div></div>';
    }).join('');
  }
  // the host's lobby: invite, see everyone get ready, start
  function scrHostWait() {
    var G = L.G, guests = G.order.filter(function (p) { return p !== 'host'; }), ready = lobbyReady(G);
    var waiting = guests.filter(function (p) { return !P(p).ready || !P(p).connected; });
    var tiles = L.code.split('').map(function (ch) { return '<div class="disp" style="width:58px;height:68px;border-radius:14px;background:#0B0B0D;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;font-size:36px;font-weight:800;color:var(--ink)">' + esc(ch) + '</div>'; }).join('');
    var invite = guests.length ? '' : '<div class="wood" style="border-radius:24px;padding:18px;display:flex;flex-direction:column;align-items:center;gap:14px">' +
      '<div class="lab">GAME CODE</div><div style="display:flex;gap:10px">' + tiles + '</div><div class="qr">' + qrSvg(joinUrl(L.code)) + '</div>' +
      '<div style="font-size:13px;color:var(--mut);text-align:center">Scan with another phone’s camera, or send the link. Up to ' + (MAX_PLAYERS - 1) + ' players can join.</div></div>' + shareBlock();
    var btn = !guests.length ? '<button class="btn btn-g" disabled>Waiting for players to join ' + dots + '</button>'
      : (ready ? '<button class="btn btn-p" data-a="start">Start the game ' + I.arrow + '</button>'
        : '<button class="btn btn-g" disabled>Waiting for ' + waiting.map(function (p) { return P(p).name ? nm(p) : 'a new player'; }).join(', ') + ' ' + dots + '</button>');
    return '<div class="scr" data-k="hostwait" style="gap:18px">' +
      '<div class="hdr" style="justify-content:flex-start;gap:6px"><button class="back" data-a="leave" aria-label="End game">' + I.back + '</button><h1 class="disp" style="margin:0;font-size:22px;font-weight:700;flex:1">Your game ' + esc(G.code) + '</h1>' + helpBtn() + '</div>' + connBanner() + invite +
      '<div style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><div class="lab">PLAYERS</div>' +
      (guests.length && G.order.length < MAX_PLAYERS ? '<button class="linkbtn" style="min-height:32px;font-size:14px;display:flex;align-items:center;gap:4px" data-a="invite">' + I.plus + 'Invite more</button>' : '') + '</div>' + lobbyPlayers(G) +
      (guests.length ? '<div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;color:var(--dim)"><span>Tap a player to choose who hides the code first.</span><button class="linkbtn" style="min-height:32px;font-size:13px" data-a="toss">Pick at random</button></div>' : '') + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;justify-content:space-between;align-items:center"><div class="lab">GAME SETTINGS</div><button class="linkbtn" style="min-height:32px;font-size:14px" data-a="editSettings">Change</button></div>' +
      '<div class="card rcard">' + rulesList(G) + '</div></div>' +
      '<div class="bottom" style="flex-direction:column">' + btn + '</div></div>';
  }
  // everyone else: the host's settings, a name and a colour, and I'm ready
  function scrLobby() {
    var G = L.G, mine = P(me()), name = L.nameDraft !== null ? L.nameDraft : mine.name, canReady = cleanName(name).length > 0;
    var others = G.order.filter(function (p) { return p !== 'host' && p !== me(); }), slow = others.filter(function (p) { return !P(p).ready; });
    var btns = !mine.ready ? '<button class="btn btn-p" data-a="ready"' + (canReady ? '' : ' disabled') + '>' + (canReady ? 'I’m ready' : 'Enter a name first') + '</button>'
      : '<button class="btn btn-g" disabled>' + (slow.length ? 'Waiting for ' + slow.map(function (p) { return P(p).name ? nm(p) : 'a new player'; }).join(', ') : 'Waiting for ' + nm('host') + ' to start') + ' ' + dots + '</button><button class="linkbtn" data-a="unready">Change my name or colour</button>';
    return '<div class="scr" data-k="lobby" style="gap:18px">' +
      '<div class="hdr"><div class="hl" style="font-size:14px">Game ' + esc(G.code) + '</div><div style="display:flex;align-items:center;gap:8px"><div class="chip" style="background:rgba(74,222,128,.12);color:#86EFAC;letter-spacing:0;font-weight:600;font-size:12px"><span style="width:7px;height:7px;border-radius:50%;background:#4ADE80"></span>' + G.order.length + ' player' + (G.order.length === 1 ? '' : 's') + '</div>' + helpBtn() + '</div></div>' +
      connBanner() +
      '<div><h1 class="disp t" style="font-size:28px">' + (mine.ready ? 'You’re ready' : 'Join ' + (P('host').name ? nm('host') + '’s' : 'the') + ' game') + '</h1><p class="sub">' + (mine.ready ? nm('host') + ' starts the game when everyone is ready.' : nm('host') + ' set the game up. Pick a name and a colour, then tap I’m ready.') + '</p></div>' +
      nameColourHtml(G) +
      '<div style="display:flex;flex-direction:column;gap:8px"><div class="lab">GAME SETTINGS</div><div class="card rcard">' + rulesList(G) + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px"><div class="lab">PLAYERS</div>' + lobbyPlayers(G) + '</div>' +
      '<div class="bottom" style="flex-direction:column">' + btns + '</div></div>';
  }
  function scrIntro() {
    var G = L.G, R = G.round, maker = R.maker, brs = crackers(), total = totalRounds();
    var rain = '';
    for (var i = 0; i < 14; i++) {
      var size = 18 + ((i * 7) % 4) * 6;
      rain += '<div class="peg rain ' + COLORS[i % 6] + '" style="left:' + ((i * 53 + 17) % 92) + '%;width:' + size + 'px;height:' + size + 'px;animation-delay:' + (((i * 37) % 24) / 10) + 's;--r:' + ((i % 2 ? 1 : -1) * (120 + i * 25)) + 'deg"></div>';
    }
    ['🎁', '⭐', '❄️', '🦌', '⛄', '🎄', '🧝', '🔔', '🎁', '🍪'].forEach(function (ch, j) {
      rain += '<div class="rain xrain" style="left:' + ((j * 41 + 9) % 90) + '%;font-size:' + (26 + (j % 3) * 8) + 'px;animation-delay:' + (((j * 29) % 22) / 10) + 's;--r:' + ((j % 2 ? 1 : -1) * (90 + j * 30)) + 'deg">' + ch + '</div>';
    });
    var makerCard = '<div class="wood" style="border-radius:20px;padding:16px;display:flex;align-items:center;gap:14px;animation:inL .55s cubic-bezier(.2,.8,.3,1.2) 3.6s both"><div style="position:relative;flex:none"><div class="peg ' + tok(maker) + '" style="width:44px;height:44px"></div><span class="tx xbadge xa xa-santa"></span></div><div style="flex:1;min-width:0"><div style="font-size:18px;font-weight:700">' + who(maker) + '</div><div style="font-size:14px;color:var(--wink);margin-top:2px"><span class="tnh">Hide' + (maker === me() ? '' : 's') + ' the code</span><span class="tx">Wrap' + (maker === me() ? '' : 's') + ' the present</span></div></div>' + roleChip(true) + '</div>';
    var sub = R.mode === 'team' ? 'One shared board, taking turns: ' + brs.map(who).join(' → ') : G.rules.rows + ' rows' + (brs.length > 1 ? ', each on their own board' + (G.rules.finish === 'first' ? '. First to crack wins' : '') : ' to crack it');
    var brCard = '<div class="wood" style="border-radius:20px;padding:16px;display:flex;align-items:center;gap:14px;animation:inR .55s cubic-bezier(.2,.8,.3,1.2) 3.8s both"><div style="display:flex;position:relative;flex:none">' + brs.map(function (p, i) { return '<div class="peg ' + tok(p) + '" style="width:' + (brs.length > 1 ? 34 : 44) + 'px;height:' + (brs.length > 1 ? 34 : 44) + 'px;' + (i ? 'margin-left:-10px;' : '') + 'box-shadow:0 0 0 3px #141418"></div>'; }).join('') + '<span class="tx xbadge xa xa-elf"></span></div><div style="flex:1;min-width:0"><div style="font-size:18px;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + brs.map(who).join(', ') + '</div><div style="font-size:14px;color:var(--wink);margin-top:2px">' + sub + '</div></div>' + roleChip(false) + '</div>';
    var title = R.n === 1 ? 'Let the<br>cracking begin' : (R.n === total ? 'Final<br>round' : 'A fresh<br>code');
    var xtitle = R.n === 1 ? 'Let the<br>unwrapping begin' : (R.n === total ? 'The last<br>present' : 'A fresh<br>present');
    var next = G.makers[R.n];
    var scoreLine = scoringOf(G) === 'breaker' ? 'Codebreakers score: guess 1 is worth ' + G.rules.rows + ', the last row 1' : (maker === me() ? 'You score' : nm(maker) + ' scores') + ' 1 point for every guess';
    var swapLine = next ? 'Next round ' + (next === me() ? 'you make' : nm(next) + ' makes') + ' the code' : 'Last round: every point counts';
    var lvLine = R.level ? (lvShown(G) ? 'Level: ' + LV[R.level].name + ' · ' + lvText(R.level) + (LV[R.level].x > 1 ? ' · points ×' + LV[R.level].x : '') : '')
      : (R.picker ? (R.picker === me() ? 'You pick' : nm(R.picker) + ' picks') + ' the level' : '');
    var mk = esc((P(maker) && P(maker).name) || 'Player');
    var lines = ['<span class="tn">CASE FILE #' + esc(G.code) + '</span><span class="th">&gt; connect ' + esc(G.code.toLowerCase()) + ' ... ok</span><span class="tx">NORTH POLE · GIFT #' + esc(G.code) + '</span>', '<span class="tn">SUSPECT: ' + mk.toUpperCase() + '</span><span class="th">&gt; target: ' + mk.toLowerCase() + '</span><span class="tx">WRAPPED BY: ' + mk.toUpperCase() + '</span>', '<span class="tn">ROUND ' + R.n + ' OF ' + total + '</span><span class="th">&gt; payload ' + R.n + '/' + total + ' armed</span><span class="tx">ROUND ' + R.n + ' OF ' + total + ' · HO HO HO</span>'];
    var boot = '<div class="boot" aria-hidden="true">' + lines.map(function (l, i) { return '<div class="bl" style="animation-delay:' + (0.15 + i * 0.75).toFixed(2) + 's">' + l + '</div>'; }).join('') + '</div>';
    return '<div class="scr" data-k="intro' + gk() + '" style="padding-bottom:calc(24px + env(safe-area-inset-bottom))">' + boot +
      '<div style="position:absolute;inset:0;pointer-events:none;overflow:hidden" aria-hidden="true">' + rain + '</div>' +
      '<div style="position:absolute;left:0;right:0;top:28%;display:flex;justify-content:center;animation:out .45s ease 3s forwards" aria-hidden="true"><div class="wood" style="position:relative;width:220px;height:220px;border-radius:50%;display:flex;align-items:center;justify-content:center"><div class="dialring"></div><div class="dialmark"></div><div class="cdn disp" style="animation-delay:0s">3</div><div class="cdn disp" style="animation-delay:1s">2</div><div class="cdn disp" style="animation-delay:2s">1</div></div></div>' +
      '<div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:16px;position:relative;z-index:1">' +
      '<div style="text-align:center;animation:rise .5s ease 3.25s both"><div style="font:700 13px Inter,sans-serif;letter-spacing:.2em;color:var(--gold)">ROUND ' + R.n + ' OF ' + total + '</div><div class="disp" style="font-size:44px;font-weight:800;line-height:1.05;margin-top:10px"><span class="tnh">' + title + '</span><span class="tx">' + xtitle + '</span></div></div>' +
      makerCard + brCard +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:6px;font-size:14px;color:var(--mut);text-align:center;animation:rise .5s ease 4.05s both"><div style="color:#E4E4E7">' + scoreLine + '</div>' + (lvLine ? '<div style="color:var(--gold2)">' + lvLine + '</div>' : '') + '<div style="display:flex;align-items:center;gap:8px"><span style="color:var(--gold);display:flex">' + I.swap + '</span>' + swapLine + '</div></div></div>' +
      '<div style="animation:rise .5s ease 4.3s both;position:relative;z-index:1"><button class="btn btn-p" data-a="introDone">To the board</button></div></div>';
  }
  // The Codebreaker who is furthest behind picks the level; everyone else watches the choices.
  function scrLevel() {
    var G = L.G, R = G.round, pk = R.picker, mine = pk === me(), off = !!(P(pk) && !P(pk).connected);
    var canPick = mine || (L.role === 'host' && off), sel = canPick && LV[L.lvSel] ? L.lvSel : null;
    var behind = mine && G.order.some(function (p) { return (G.scores[p] || 0) > (G.scores[me()] || 0); });
    var used = Math.min(5, G.rules.rows), base = G.rules.rows - used + 1;
    var cards = LEVELS.map(function (lv) {
      var l = LV[lv], on = sel === lv;
      return '<button class="lvcard lv-' + lv + (on ? ' on' : '') + '"' + (canPick ? ' data-a="lvSel" data-v="' + lv + '" aria-pressed="' + on + '"' : ' tabindex="-1"') + '>' +
        '<span class="lvtop"><span class="disp lvname">' + l.name + '</span><span class="lvx">×' + l.x + '</span></span>' +
        '<span class="lvsub">' + lvText(lv) + '</span>' +
        '<span class="lvpegs">' + palette(lv).map(function (c) { return '<span class="peg ' + c + '"></span>'; }).join('') + '</span>' +
        '<span class="lvpts">Cracked on guess ' + used + ': ' + pts(base * l.x) + '</span></button>';
    }).join('');
    var title = mine ? 'Pick the level' : nm(pk) + ' picks the level';
    var sub = mine ? (behind ? 'You’re behind, so you choose. ' : 'You choose this round. ') + 'A harder code is worth more points when you crack it.'
      : (off ? nm(pk) + ' is offline. ' + (L.role === 'host' ? 'You can pick for them.' : nm('host') + ' can pick for them.') : 'Every round the Codebreaker who is furthest behind picks. A harder code is worth more points.');
    var bottom = canPick ? '<button class="btn btn-p" data-a="lvPick"' + (sel ? '' : ' disabled') + '>' + (sel ? 'Play ' + LV[sel].name + ' ×' + LV[sel].x : 'Choose a level') + '</button>'
      : '<div style="text-align:center;font-size:14px;color:var(--mut)">Waiting for ' + nm(pk) + ' ' + dots + '</div>';
    return '<div class="scr" data-k="level' + gk() + '">' + gameHdr('Round ' + R.n + '/' + totalRounds() + ' ' + roleChip(R.maker === me())) + connBanner() +
      '<div><h1 class="disp t">' + title + '</h1><p class="sub">' + sub + '</p></div>' +
      '<div class="lvgrid' + (canPick ? '' : ' ro') + '">' + cards + '</div>' +
      '<div class="bottom" style="flex-direction:column">' + bottom + '</div></div>';
  }
  function scrMakerSet() {
    var G = L.G, R = G.round, next = R.secret.indexOf(null), cnt = R.secret.filter(Boolean).length, brs = crackers();
    var slots = '', labels = '';
    for (var i = 0; i < 4; i++) {
      var c = R.secret[i];
      slots += '<button class="hole" data-a="unsecret" data-i="' + i + '" aria-label="' + (c ? CN[c] + ' in position ' + (i + 1) + ', tap to remove' : 'Position ' + (i + 1) + ', empty') + '" style="width:62px;height:62px' + (i === next ? ';box-shadow:inset 0 2px 4px rgba(0,0,0,.85),0 0 0 2px rgba(var(--goldrgb),.85)' : '') + '">' + (c ? pegEl(c, gk() + ':s' + i + ':' + c) : '') + '</button>';
      labels += '<div style="width:62px;text-align:center;font:600 11px Inter,sans-serif;color:var(--wink);opacity:.75">' + (i + 1) + '</div>';
    }
    var lv = roundLevel(G), used = function (c) { return !LV[lv].repeats && R.secret.indexOf(c) >= 0; };
    return '<div class="scr" data-k="makerset' + gk() + '">' + gameHdr('Round ' + R.n + '/' + totalRounds() + ' ' + roleChip(true)) + connBanner() +
      '<div><h1 class="disp t">Set your secret code</h1><p class="sub">Tap a colour to drop it into the next position. Tap a placed peg to take it back out.</p></div>' +
      '<div class="wood" style="border-radius:24px;padding:0 0 18px;overflow:hidden"><div class="tape" style="height:46px;display:flex;align-items:center;justify-content:center"><span class="tag">' + I.eyeoff + '<span class="tn">CLASSIFIED · BEHIND THE SHIELD</span><span class="th">ENCRYPTED · BEHIND THE FIREWALL</span><span class="tx">GIFT-WRAPPED · NO PEEKING</span></span></div>' +
      '<div style="display:flex;justify-content:center;gap:16px;padding:20px 0 6px">' + slots + '</div><div style="display:flex;justify-content:center;gap:16px">' + labels + '</div></div>' +
      '<div style="display:flex;flex-direction:column;gap:10px"><div style="display:flex;justify-content:space-between;align-items:baseline"><div class="lab">PEGS</div><div style="font-size:12px;color:var(--dim);display:flex;align-items:center;gap:6px">' + lvBadge(lv) + (LV[lv].repeats ? 'Repeat colours allowed' : 'Each colour once') + '</div></div>' +
      trayHtml({ action: 'secret', label: 'Drop', disabled: function (c) { return used(c) || next < 0; } }) + '</div>' +
      '<div class="card"><div style="display:flex">' + brs.map(function (p, i) { return '<div class="peg ' + tok(p) + '" style="width:24px;height:24px;' + (i ? 'margin-left:-8px;' : '') + '"></div>'; }).join('') + '</div><div style="flex:1;font-size:14px;line-height:1.4;color:#D4D4D8">' + (brs.length === 1 ? nm(brs[0]) + ' sees' : brs.length + ' Codebreakers see') + ' pegs go in behind the shield, never their colours.</div><div style="font:700 14px Inter,sans-serif;color:var(--gold)">' + cnt + '/4</div></div>' +
      '<div class="bottom"><button class="btn btn-g" data-a="randomSecret" style="width:120px;flex:none">' + I.dice + 'Random</button>' +
      '<button class="btn btn-p" data-a="lock"' + (cnt === 4 ? '' : ' disabled') + '>' + (cnt === 4 ? I.lock + 'Lock it in' : 'Fill all 4 positions') + '</button></div></div>';
  }
  function scrBreakerWaitCode() {
    var G = L.G, R = G.round, bid = myBid();
    return '<div class="scr" data-k="bwait' + gk() + '">' + gameHdr('Round ' + R.n + '/' + totalRounds() + ' ' + roleChip(false)) + connBanner() +
      boardHtml(R.boards[bid], bid, {}) + trayHtml({ dim: true, msg: (lvShown(G) ? lvBadge(roundLevel(G)) : '') + 'Waiting for the shield ' + dots }) + '</div>';
  }
  function othersStrip() {
    var G = L.G, R = G.round;
    if (R.mode === 'team') {
      var b = R.boards.team, tp = turnPid(R, 'team');
      return '<div style="display:flex;flex-wrap:wrap;gap:6px">' + crackers().map(function (p) {
        var on = p === tp && b.state === 'guessing';
        return '<div class="chip" style="letter-spacing:0;font-weight:600;font-size:12px;' + (on ? 'background:#FAFAFA;color:#09090B' : 'background:rgba(255,255,255,.06);color:var(--mut)') + '"><span class="peg ' + tok(p) + '" style="width:12px;height:12px"></span>' + who(p) + (on ? ': playing' : '') + '</div>';
      }).join('') + '</div>';
    }
    var others = crackers().filter(function (p) { return p !== me(); });
    if (!others.length) return '';
    return '<div style="display:flex;flex-wrap:wrap;gap:6px">' + others.map(function (p) {
      var x = R.boards[p];
      if (!x) return '';
      var used = x.summary ? x.used : x.guesses.length;
      var st = x.state === 'done' ? (x.cracked ? 'cracked in ' + used : (x.stopped ? 'stopped' : 'out of rows')) : (x.state === 'scoring' ? 'being scored' : 'guess ' + (used + 1));
      return '<div class="chip" style="background:rgba(255,255,255,.06);color:var(--mut);letter-spacing:0;font-weight:600;font-size:12px"><span class="peg ' + tok(p) + '" style="width:12px;height:12px"></span>' + nm(p) + ': ' + st + '</div>';
    }).join('') + '</div>';
  }
  function hintButton(b) {
    var G = L.G;
    if (!G.rules.hints) return '';
    var left = hintsLeft(), can = left > 0 && b.guesses.length > 0;
    return '<button class="btn btn-g sm" data-a="hintMenu" style="width:auto;padding:0 12px;flex:none;min-height:36px;font-size:13px"' + (can ? '' : ' disabled') + '>' + I.bulb + (left > 0 ? 'Hint · ' + left + ' left' : 'No hints left') + '</button>';
  }
  // What the next guess is worth, in the words of the game's scoring.
  function stakeText(k) {
    var G = L.G, R = G.round, x = LV[roundLevel(G)].x;
    if (scoringOf(G) === 'breaker') return 'Crack it on this guess: +' + (G.rules.rows - k + 1) * x + (R.mode === 'team' ? ' each' : '');
    return 'Every guess is +' + x + ' for ' + (R.maker === me() ? 'you' : nm(R.maker));
  }
  function scrBreakerGuess() {
    var G = L.G, R = G.round, bid = myBid(), b = R.boards[bid], full = b.cur.every(Boolean), k = b.guesses.length + 1;
    var hint = L.held ? 'Holding ' + CN[L.held] + ': tap a position in row ' + k : (R.mode === 'team' ? 'Your turn! ' : '') + 'Pick up a peg, then tap a position.';
    hint += '<div class="stake">' + stakeText(k) + '</div>';
    return '<div class="scr" data-k="bguess' + gk() + '">' + gameHdr('Guess ' + k + '/' + G.rules.rows + ' ' + roleChip(false)) + connBanner() + othersStrip() +
      boardHtml(b, bid, { interactive: true }) +
      '<div style="display:flex;align-items:center;gap:10px;min-height:36px"><div class="hint" style="flex:1;text-align:left">' + hint + '</div>' + hintButton(b) + '</div>' +
      trayHtml({ action: 'pick', held: L.held }) +
      '<div class="bottom"><button class="btn btn-g" data-a="clearRow" style="width:110px;flex:none">Clear row</button>' +
      '<button class="btn btn-p" data-a="handOver"' + (full ? '' : ' disabled') + '>' + (full ? 'Hand board to ' + nm(R.maker) + ' ' + I.arrow : 'Fill all 4 positions') + '</button></div></div>';
  }
  function scrTeamWait() {
    var G = L.G, R = G.round, b = R.boards.team, tp = turnPid(R, 'team'), k = b.guesses.length + 1;
    var log = b.log.length ? esc(b.log[0]) : nm(tp) + ' is thinking…';
    return '<div class="scr" data-k="tteam' + gk() + '">' + gameHdr('Guess ' + k + '/' + G.rules.rows + ' ' + roleChip(false)) + connBanner() + othersStrip() +
      '<div class="banner live"><span class="ldot"></span><div class="grow" style="font-size:15px;font-weight:600">' + nm(tp) + ' is placing guess ' + k + '</div><span style="font:700 11px Inter,sans-serif;letter-spacing:.1em;color:#93C5FD">LIVE</span></div>' +
      boardHtml(b, 'team', {}) +
      '<div style="display:flex;align-items:center;gap:10px;min-height:36px"><div class="hint" style="flex:1;text-align:left">' + log + '</div>' + hintButton(b) + '</div>' +
      trayHtml({ dim: true, msg: 'Your turn comes after ' + nm(tp) }) + '</div>';
  }
  function queue() {
    var R = L.G.round;
    return boardIds().filter(function (id) { return R.boards[id].state === 'scoring'; }).sort(function (a, b) { return R.boards[a].q - R.boards[b].q; });
  }
  function scrBreakerWaitScore() {
    var G = L.G, R = G.round, bid = myBid(), b = R.boards[bid], k = b.guesses.length + 1, big = '', cnt = { b: 0, w: 0 }, rk = gk() + ':' + bid + ':r' + b.guesses.length;
    for (var i = 0; i < 4; i++) {
      var kk = b.keys[i];
      big += '<div class="hole sealed" style="width:24px;height:24px;animation-delay:' + (i * 0.25) + 's">' + (kk ? '<div class="peg ' + (kk === 'b' ? 'kb' : 'kp') + anim(rk + ':B' + kk + cnt[kk]) + '" data-k="' + rk + ':B' + kk + (cnt[kk]++) + '"></div>' : '') + '</div>';
    }
    var q = queue(), ahead = q.indexOf(bid) > 0 ? q[0] : null;
    var line = ahead ? nm(R.maker) + ' is scoring ' + boardName(ahead) + '’s guess first. Yours is next.' : 'The key pegs stay hidden until ' + nm(R.maker) + ' hands the board back, so the order they go in gives nothing away.';
    var title = (R.mode === 'team' ? 'The team’s' : 'Your') + ' guess ' + k + ' is being scored';
    return '<div class="scr" data-k="bscore' + gk() + '">' + gameHdr('Guess ' + k + '/' + G.rules.rows + ' ' + roleChip(false)) + connBanner() + othersStrip() +
      boardHtml(b, bid, { blue: true }) +
      '<div class="card" style="background:rgba(96,165,250,.1);border-radius:20px;padding:14px 16px;gap:16px"><div class="tray" style="border-radius:14px;padding:6px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px" aria-hidden="true">' + big + '</div>' +
      '<div style="flex:1"><div style="display:flex;align-items:center;gap:8px;font-size:16px;font-weight:700;color:var(--ink)">' + title + ' <span style="color:#93C5FD">' + dots + '</span></div><div style="font-size:13px;line-height:1.4;color:var(--mut);margin-top:4px">' + line + '</div></div></div>' +
      trayHtml({ dim: true, msg: 'The board is with ' + nm(R.maker) }) + '</div>';
  }
  function scrBreakerDone() {
    var G = L.G, R = G.round, bid = myBid(), b = R.boards[bid];
    var others = boardIds().filter(function (id) { return id !== bid && R.boards[id].state !== 'done'; });
    var fx = b.cracked ? '<div class="fx fx-flash" style="animation-delay:.05s"></div><div class="fx fx-alarm" style="--fxd:.1s"></div><div class="fx fx-edge" style="--fxd:.1s"></div>' : '<div class="fx fx-edge deny" style="--fxd:.05s"></div>';
    return '<div class="scr' + (b.cracked ? ' shake' : '') + '" data-k="bdone' + gk() + '" style="--shk:.1s">' + fx + gameHdr('Round ' + R.n + '/' + totalRounds() + ' ' + roleChip(false)) + connBanner() +
      '<div style="text-align:center;padding:6px 0;animation:rise .5s ease both"><div class="disp" style="font-size:34px;font-weight:800;line-height:1.1">' + (b.cracked ? 'Cracked on guess ' + b.guesses.length + '!' : (b.stopped ? 'Too late!' : 'Out of rows')) + '</div>' +
      '<p class="sub" style="margin-top:8px">' + (others.length ? 'Waiting for ' + others.map(boardName).join(', ') + ' to finish ' + dots : 'Revealing the code ' + dots) + '</p></div>' +
      othersStrip() + boardHtml(b, bid, {}) + '</div>';
  }
  function scrMakerWatch() {
    var G = L.G, R = G.round, ids = boardIds();
    var active = ids.filter(function (id) { return R.boards[id].state !== 'done'; });
    var sel = L.watch && R.boards[L.watch] ? L.watch : (active[0] || ids[0]);
    var b = R.boards[sel], k = b.guesses.length + 1, placer = turnPid(R, sel);
    var tabs = ids.length > 1 ? '<div style="display:flex;gap:6px;overflow-x:auto;padding-bottom:2px">' + ids.map(function (id) {
      var x = R.boards[id], st = x.state === 'done' ? (x.cracked ? '✓ ' + x.guesses.length : '✗') : 'guess ' + (x.guesses.length + 1);
      return '<button data-a="watch" data-p="' + id + '" aria-pressed="' + (id === sel) + '" style="flex:none;display:flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;font:600 13px Inter,sans-serif;' + (id === sel ? 'background:#FAFAFA;color:#09090B' : 'background:rgba(255,255,255,.06);color:var(--ink)') + '"><span class="peg ' + tok(id) + '" style="width:14px;height:14px"></span>' + nm(id) + ' · ' + st + '</button>';
    }).join('') + '</div>' : (R.mode === 'team' ? othersStrip() : '');
    var status = b.state === 'done' ? (b.cracked ? (sel === 'team' ? 'The team' : nm(sel)) + ' cracked it on guess ' + b.guesses.length : (sel === 'team' ? 'The team' : nm(sel)) + ' ran out of rows') : nm(placer) + ' is placing guess ' + k;
    var log = b.log.length ? b.log.map(function (s, i) { return '<div style="font-size:14px;' + (i === 0 ? 'color:var(--ink);font-weight:600' : 'color:var(--mut)') + '">' + esc(s) + '</div>'; }).join('') : '<div style="font-size:14px;color:var(--mut)">Nothing placed yet</div>';
    var hintNote = (R.mode === 'team' ? R.crackers : [sel]).map(function (p) { var n = G.hintCount && G.hintCount[p]; return n ? nm(p) + ' has used ' + n + ' hint' + (n > 1 ? 's' : '') + ' this game' : ''; }).filter(Boolean).join(' · ');
    return '<div class="scr" data-k="mwatch' + gk() + '">' + gameHdr('Round ' + R.n + '/' + totalRounds() + ' ' + roleChip(true)) + connBanner() + tabs +
      '<div class="banner live"><span class="ldot"' + (b.state === 'done' ? ' style="animation:none;background:#4ADE80"' : '') + '></span><div class="grow" style="font-size:15px;font-weight:600">' + status + '</div>' + (b.state === 'done' ? '' : '<span style="font:700 11px Inter,sans-serif;letter-spacing:.1em;color:#93C5FD">LIVE</span>') + '</div>' +
      boardHtml(b, sel, {}) +
      '<div class="card" style="flex-direction:column;align-items:stretch;gap:6px"><div class="lab" style="font-size:11px">LIVE FROM ' + (R.mode === 'team' ? 'THE CODEBREAKERS' : nmU(sel)) + '</div>' + log + (hintNote ? '<div style="font-size:13px;color:#FCD34D">' + hintNote + '</div>' : '') + '</div></div>';
  }
  function scrMakerScore() {
    var G = L.G, R = G.round, q = queue(), sel = q[0], b = R.boards[sel], k = b.guesses.length + 1, placer = turnPid(R, sel), many = R.crackers.length > 1;
    var row = function (pegs) { return pegs.map(function (c) { return '<div class="hole" style="width:46px;height:46px">' + (c ? '<div class="peg ' + c + '"></div>' : '') + '</div>'; }).join(''); };
    var kh = '', rk = gk() + ':' + sel + ':r' + b.guesses.length, cnt = { b: 0, w: 0 };
    for (var i = 0; i < 4; i++) {
      var kk = b.keys[i], inner = '';
      if (kk) { var key = rk + ':K' + kk + (cnt[kk]++); inner = '<div class="peg ' + (kk === 'b' ? 'kb' : 'kp') + anim(key) + '" data-k="' + key + '" style="width:26px;height:26px"></div>'; }
      kh += '<button data-a="unkey" data-i="' + i + '" aria-label="' + (kk ? (kk === 'b' ? 'Gold' : 'White') + ' key peg, tap to remove' : 'Empty score spot') + '" style="width:52px;height:52px;display:flex;align-items:center;justify-content:center"' + (kk ? '' : ' tabindex="-1"') + '><div class="hole" style="width:32px;height:32px">' + inner + '</div></button>';
    }
    var nb = count(b.keys, 'b'), last = b.guesses.length + 1 >= G.rules.rows, full = b.keys.length >= 4;
    var label = nb === 4 ? '4 gold: code cracked' : (last ? 'Last row: hand it back' : 'Hand the board back' + (many ? '' : ' to ' + nm(placer)) + ' ' + I.arrow);
    var fail = b.check ? '<div class="banner warn" style="animation:rise .25s ease both">' + I.warn + '<div class="grow"><b>That score isn’t right.</b> Check every peg against your code again. Each wrong attempt costs you ' + pts(G.rules.penalty) + ', and everyone will see it was corrected.</div></div>' : '';
    var also = q.length > 1 ? '<div style="font-size:13px;color:var(--mut);text-align:center">Also waiting: ' + q.slice(1).map(boardName).join(', ') + '</div>' : '';
    var checkNote = G.rules.check === 'each' ? ' The app checks your score before it’s handed back.' : ' Nothing is checked for you: you’re the judge.';
    return '<div class="scr" data-k="mscore' + gk() + ':' + sel + ':' + k + '">' + gameHdr('Round ' + R.n + '/' + totalRounds() + ' ' + roleChip(true)) + connBanner() +
      '<div><h1 class="disp t">' + (many ? 'Score ' + nm(placer) + '’s guess ' + k : 'Score guess ' + k) + '</h1><p class="sub">Place one key peg for every match.' + checkNote + '</p></div>' + fail +
      '<div class="wood" style="border-radius:22px;padding:14px 16px;display:flex;flex-direction:column;gap:10px">' +
      '<div style="display:flex;align-items:center;gap:12px"><div style="width:52px;font:600 12px Inter,sans-serif;color:var(--wink);overflow:hidden;text-overflow:ellipsis">' + nm(placer) + '</div><div style="flex:1;display:flex;justify-content:space-between">' + row(b.cur) + '</div></div>' +
      '<div class="brass" style="height:4px;border-radius:2px;margin-left:64px"></div>' +
      '<div style="display:flex;align-items:center;gap:12px"><div style="width:52px;font:600 12px Inter,sans-serif;color:var(--wink)">Your code</div><div style="flex:1;display:flex;justify-content:space-between">' + row(R.secret) + '</div></div></div>' +
      '<div class="wood" style="border-radius:22px;padding:16px;display:flex;gap:16px;align-items:stretch">' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:8px"><div class="lab" style="font-size:11px">YOUR SCORE</div><div class="tray" style="border-radius:18px;padding:8px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">' + kh + '</div><button data-a="clearKeys" class="linkbtn" style="min-height:32px;height:32px;font:600 13px Inter,sans-serif">Clear all</button></div>' +
      '<div style="flex:1;display:flex;flex-direction:column;gap:8px"><div class="lab" style="font-size:11px">KEY PEGS</div>' +
      '<button class="tray" data-a="key" data-k="b"' + (full ? ' disabled' : '') + ' style="flex:1;border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:10px;text-align:left' + (full ? ';opacity:.5' : '') + '"><div class="peg kb" style="width:28px;height:28px"></div><div><div style="font:700 14px Inter,sans-serif;color:var(--gold2)">Gold</div><div style="font-size:12px;line-height:1.3;color:#D4D4D8">Right colour, right position</div></div></button>' +
      '<button class="tray" data-a="key" data-k="w"' + (full ? ' disabled' : '') + ' style="flex:1;border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:10px;text-align:left' + (full ? ';opacity:.5' : '') + '"><div class="peg kp" style="width:28px;height:28px"></div><div><div style="font:700 14px Inter,sans-serif;color:#FFFFFF">White</div><div style="font-size:12px;line-height:1.3;color:#D4D4D8">Right colour, wrong position</div></div></button></div></div>' +
      '<div style="font-size:13px;line-height:1.45;color:var(--dim);text-align:center">Key-peg order doesn’t matter. Leave a spot empty for no match. ' + (R.mode === 'team' ? 'The Codebreakers see' : nm(placer) + ' sees') + ' your key pegs only when you hand the board back, gold first.</div>' + also +
      '<div class="bottom"><button class="btn btn-p" data-a="handBack" data-b="' + sel + '">' + label + '</button></div></div>';
  }
  function focusBoard() { var R = L.G.round, mine = myBid(); return mine && R.boards[mine] ? mine : boardIds()[0] || null; }
  function resultLine(id, x) {
    var R = L.G.round, res = R.result || {}, main = x.cracked ? (res.firstWin === id ? 'Cracked it first, on guess ' + x.used : 'Cracked on guess ' + x.used) : (x.stopped ? 'Stopped after ' + x.used + ' guess' + (x.used === 1 ? '' : 'es') + ': ' + who(res.firstWin) + ' was first' : 'Not cracked');
    var fixed = x.fixed ? ' · ' + x.fixed + ' score' + (x.fixed > 1 ? 's' : '') + ' corrected' : '';
    var icon = id === 'team' ? '<div style="display:flex">' + crackers().map(function (p, i) { return '<div class="peg ' + tok(p) + '" style="width:22px;height:22px;' + (i ? 'margin-left:-8px;' : '') + '"></div>'; }).join('') + '</div>' : '<div class="peg ' + tok(id) + '" style="width:26px;height:26px"></div>';
    var name = id === 'team' ? 'Team (' + crackers().map(who).join(', ') + ')' : who(id);
    return '<div class="card" style="padding:10px 12px">' + icon + '<div style="flex:1;min-width:0"><div style="font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + name + '</div><div style="font-size:13px;color:var(--mut);margin-top:2px">' + main + fixed + '</div></div><div style="font:700 14px Inter,sans-serif;color:var(--gold2);white-space:nowrap">' + (!x.pts ? '—' : (res.scoring === 'breaker' ? '+' + x.pts + (id === 'team' ? ' each' : '') : '+' + x.pts + ' to ' + (R.maker === me() ? 'you' : nm(R.maker)))) + '</div></div>';
  }
  function scrReveal() {
    var G = L.G, R = G.round, res = R.result, maker = R.maker, total = totalRounds();
    var ids = Object.keys(res.results), single = ids.length === 1 ? res.results[ids[0]] : null;
    var code = R.secret.map(function (c, i) { return '<div class="hole" style="width:54px;height:54px;position:relative;--d:' + (1.05 + i * 0.12).toFixed(2) + 's"><span class="scramble" aria-hidden="true">##</span><div class="peg revealpeg ' + c + '" style="width:46px;height:46px"></div></div>'; }).join('');
    var fb = focusBoard(), rows = '';
    if (fb && R.boards[fb]) {
      var gs = R.boards[fb].guesses;
      for (var r = gs.length - 1; r >= Math.max(0, gs.length - 3); r--) {
        var g = gs[r];
        rows += '<div class="row" style="height:36px"><div class="rn' + (g.fixed ? ' corr' : '') + '">' + (r + 1) + (g.fixed ? '!' : '') + '</div><div class="pegs">' + g.pegs.map(function (c) { return '<div class="hole"><div class="peg ' + c + '"></div></div>'; }).join('') + '</div><div class="keys">' + [0, 1, 2, 3].map(function (i) { var k = g.keys[i]; return '<div class="khole">' + (k ? '<div class="peg ' + (k === 'b' ? 'kb' : 'kp') + '"></div>' : '') + '</div>'; }).join('') + '</div></div>';
      }
    }
    var whose = maker === me() ? 'your' : nm(maker) + '’s', head, sub;
    if (single) {
      head = single.cracked ? 'Cracked on<br>guess ' + single.used + '!' : 'Never<br>cracked!';
      sub = single.cracked ? (ids[0] === 'team' ? 'The team broke ' : who(ids[0]) + ' broke ') + whose + ' code.' : (maker === me() ? 'Your' : nm(maker) + '’s') + ' code survived all ' + G.rules.rows + ' rows.';
    } else {
      var cr = ids.filter(function (p) { return res.results[p].cracked; }).length;
      head = res.firstWin ? (res.firstWin === me() ? 'You cracked<br>it first!' : nm(res.firstWin) + '<br>cracked it first!') : (cr === ids.length ? 'Everyone<br>cracked it!' : (cr === 0 ? 'Nobody<br>cracked it!' : cr + ' of ' + ids.length + '<br>cracked it'));
      sub = res.firstWin ? 'First to crack wins: round over' : 'Round ' + R.n + ' results';
    }
    var checks = '';
    if (G.rules.check === 'reveal') {
      var wrong = ids.filter(function (p) { return res.results[p].wrong.length; });
      checks = !wrong.length
        ? '<div style="display:flex;align-items:center;gap:10px;padding:0 4px;font-size:14px;color:var(--mut)">' + I.check + 'Score check: every row was scored correctly</div>'
        : wrong.map(function (p) { var w = res.results[p].wrong; return '<div class="banner warn">' + I.warn + '<div class="grow">Score check: ' + (ids.length > 1 ? boardName(p) + '’s row' : 'row') + (w.length > 1 ? 's ' : ' ') + w.join(', ').replace(/, (\d+)$/, ' and $1') + (w.length > 1 ? ' were' : ' was') + ' scored wrong</div></div>'; }).join('');
    }
    var penLine = res.penalty ? '<div class="banner warn">' + I.warn + '<div class="grow">' + (maker === me() ? 'You' : nm(maker)) + ' corrected wrong scores this round (' + fmt(-res.penalty) + ')</div></div>' : '';
    var net = res.makerPts - (res.penalty || 0), rlv = LV[res.level] ? res.level : roundLevel(G), x = LV[rlv].x, xtag = lvShown(G) ? ' (' + LV[rlv].name + ' ×' + x + ')' : '';
    var anyCracked = ids.some(function (p) { return res.results[p].cracked; });
    var makerCard = '<div class="card" style="border-radius:18px;padding:14px 16px"><div class="peg ' + tok(maker) + '" style="width:32px;height:32px"></div><div style="flex:1"><div style="font-size:16px;font-weight:700">' + (maker === me() ? 'You earn ' : nm(maker) + ' earns ') + pts(net) + '</div><div style="font-size:13px;color:var(--mut);margin-top:2px">' + (res.firstWin ? (x > 1 ? x + ' per guess the winner needed' : 'One per guess the winner needed') : (x > 1 ? x + ' per guess used, +' + x + ' for each board that never cracked it' : 'One per guess used, +1 for each board that never cracked it')) + xtag + (res.penalty ? ', ' + fmt(-res.penalty) + ' for wrong scores' : '') + '</div></div><div class="brass disp num" style="width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:20px;font-weight:800;animation:badge .5s cubic-bezier(.3,.7,.4,1.3) 2.4s both">' + (net >= 0 ? '+' : '') + fmt(net) + '</div></div>';
    var breakerCard = '<div class="card" style="border-radius:18px;padding:14px 16px"><div class="peg ' + tok(maker) + '" style="width:32px;height:32px"></div><div style="flex:1"><div style="font-size:16px;font-weight:700">Codebreakers score</div><div style="font-size:13px;color:var(--mut);margin-top:2px">Cracked on guess 1 = ' + pts(G.rules.rows * x) + ', on the last row ' + x + ', not cracked 0' + xtag + '. ' + (maker === me() ? 'You' : nm(maker)) + ' scored nothing' + (res.penalty ? ' and lost ' + pts(res.penalty) + ' for wrong scores' : '') + '.</div></div></div>';
    var stamp = '<div class="stamp' + (anyCracked ? '' : ' gold') + '" style="position:relative;display:inline-block;margin-top:12px;font-size:26px;animation-delay:2.1s">' + (anyCracked ? '<span class="tn">Cracked</span><span class="th">Access granted</span><span class="tx">Unwrapped!</span>' : '<span class="tn">Unbroken</span><span class="th">Access denied</span><span class="tx">Still wrapped</span>') + '</div>';
    var fx = '<div class="fx fx-flash" style="animation-delay:1.3s"></div><div class="fx fx-alarm' + (anyCracked ? '' : ' deny') + '"></div><div class="fx fx-edge' + (anyCracked ? '' : ' deny') + '"></div>';
    return '<div class="scr shake" data-k="reveal' + gk() + '" style="gap:14px">' + fx +
      '<div class="hdr"><span class="hl">Round ' + R.n + '/' + total + ' · finished</span>' + scorePill() + '</div>' + connBanner() +
      '<div class="wood" style="border-radius:24px;padding:0 14px 10px;overflow:hidden;display:flex;flex-direction:column;gap:2px;--hs:28px">' +
      '<div style="position:relative;margin:0 -14px 8px;height:96px;background:rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;gap:18px">' +
      '<div style="position:absolute;left:50%;top:50%;width:120px;height:120px;margin:-60px 0 0 -60px;border-radius:50%;border:3px solid rgba(253,224,71,.7);animation:burst .9s ease-out 1.1s both"></div>' + code +
      '<div class="tape revealshield" style="position:absolute;inset:10px;border-radius:14px;display:flex;align-items:center;justify-content:center"><span class="tag">' + I.lock + '<span class="tn">CLASSIFIED</span><span class="th">ENCRYPTED</span><span class="tx">NO PEEKING</span></span></div></div>' + rows + '</div>' +
      '<div style="text-align:center;animation:rise .5s ease 1.6s both"><div class="disp" style="font-size:38px;font-weight:800;line-height:1.05">' + head + '</div><p style="margin:8px 0 0;font-size:15px;color:var(--mut)">' + sub + '</p>' + stamp + '</div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;animation:rise .5s ease 2s both">' +
      (res.scoring === 'breaker' ? breakerCard : makerCard) +
      ids.map(function (id) { return resultLine(id, res.results[id]); }).join('') + penLine + checks + '</div>' +
      '<div class="bottom" style="animation:rise .5s ease 2.6s both"><button class="btn btn-p" data-a="revealDone">' + (R.n >= total ? 'See the final score' : 'Next round') + '</button></div></div>';
  }
  function scrBetween() {
    var G = L.G, R = G.round, res = R.result, maker = R.maker, nextMaker = G.makers[R.n];
    var sorted = G.order.slice().sort(function (a, b) { return (G.scores[b] || 0) - (G.scores[a] || 0); });
    var mine = ((G.hintLog && G.hintLog[me()]) || []).filter(function (h) { return h.n === R.n && h.kind !== 'nothing'; }).length;
    var gained = function (p) {
      if (res.scoring !== 'breaker') return 0;
      var x = res.results[p] || (R.mode === 'team' && R.crackers.indexOf(p) >= 0 ? res.results.team : null);
      return x ? x.pts : 0;
    };
    var delta = function (p) { return p === maker ? res.makerPts - (res.penalty || 0) : gained(p) - (p === me() ? mine * G.rules.hintCost : 0); };
    var board = sorted.map(function (p, i) {
      var d = delta(p);
      return '<div style="display:flex;align-items:center;gap:10px;min-height:40px' + (i ? ';border-top:1px solid rgba(255,255,255,.06)' : '') + '"><div style="width:18px;font:700 13px Inter,sans-serif;color:var(--mut)">' + (i + 1) + '</div><div class="peg ' + tok(p) + '" style="width:22px;height:22px"></div><div style="flex:1;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + who(p) + '</div>' +
        (d ? '<div class="' + (d > 0 ? 'brass' : '') + '" style="padding:3px 7px;border-radius:999px;font:800 12px Inter,sans-serif;' + (d > 0 ? '' : 'background:rgba(248,113,113,.15);color:#FCA5A5;') + 'animation:badge .45s ease 2.4s both">' + (d > 0 ? '+' : '') + fmt(d) + '</div>' : '') +
        '<div class="disp num" style="font-size:22px;font-weight:800;min-width:30px;text-align:right">' + fmt(G.scores[p]) + '</div></div>';
    }).join('');
    var meReady = G.nextReady[me()], readyCount = G.order.filter(function (p) { return G.nextReady[p]; }).length;
    var btn = meReady ? '<button class="btn btn-g" disabled>Waiting for the others ' + dots + '</button>' : '<button class="btn btn-p" data-a="nextReady">I’m ready</button>';
    var face = function (p, label) { return '<div style="display:flex;align-items:center;gap:14px;height:100%;padding:0 18px"><div style="position:relative;flex:none"><div class="peg ' + tok(p) + '" style="width:52px;height:52px"></div><span class="tx xbadge xa xa-santa"></span></div><div style="flex:1;min-width:0"><div style="font:700 11px Inter,sans-serif;letter-spacing:.14em;color:var(--mut)">' + label + '</div><div class="disp" style="font-size:24px;font-weight:800;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + who(p) + '</div></div><span class="chip brass"><span class="tx xa xa-santa"></span>CODEMAKER</span></div>'; };
    return '<div class="scr" data-k="between' + gk() + '" style="gap:16px">' + connBanner() +
      '<div style="text-align:center;padding-top:10px;animation:rise .4s ease both"><div style="font:700 13px Inter,sans-serif;letter-spacing:.2em;color:var(--gold)">ROUND ' + R.n + ' COMPLETE</div><div class="disp" style="font-size:30px;font-weight:800;margin-top:8px">Roles flip</div></div>' +
      '<div class="flip"><div class="face ff wood">' + face(maker, 'ROUND ' + R.n) + '</div><div class="face fb wood" style="box-shadow:0 0 0 2px var(--gold),0 16px 36px rgba(0,0,0,.5)">' + face(nextMaker, 'ROUND ' + (R.n + 1)) + '</div></div>' +
      '<div style="text-align:center;font-size:14px;color:var(--mut);animation:rise .4s ease 1.9s both">Everyone else cracks the code' + (G.rules.mode === 'team' && G.order.length > 2 ? ' together on one board' : '') + '</div>' +
      '<div class="card" style="border-radius:18px;padding:8px 14px;flex-direction:column;align-items:stretch;gap:0;animation:rise .5s ease 2.1s both">' + board + '</div>' +
      '<div class="bottom" style="flex-direction:column;animation:rise .5s ease 2.6s both"><div style="text-align:center;font:700 12px Inter,sans-serif;letter-spacing:.2em;color:var(--gold)">UP NEXT: ROUND ' + (R.n + 1) + ' OF ' + totalRounds() + '</div>' + btn + '<div style="text-align:center;font-size:13px;color:var(--dim)">' + readyCount + ' of ' + G.order.length + ' ready</div></div></div>';
  }
  function scrFinal() {
    var G = L.G, sorted = G.order.slice().sort(function (a, b) { return (G.scores[b] || 0) - (G.scores[a] || 0); });
    var top = G.scores[sorted[0]] || 0, winners = sorted.filter(function (p) { return (G.scores[p] || 0) === top; });
    var colors = COLORS.concat(['kb']), conf = '';
    for (var i = 0; i < 16; i++) {
      var size = 12 + ((i * 5) % 4) * 5;
      conf += '<div class="peg conf ' + colors[i % 7] + '" style="left:' + ((i * 61 + 11) % 95) + '%;width:' + size + 'px;height:' + size + 'px;animation-delay:' + (((i * 29) % 34) / 10) + 's;--r:' + ((i % 2 ? 1 : -1) * (180 + i * 30)) + 'deg"></div>';
    }
    var title = winners.length > 1 ? 'It’s a tie' : (winners[0] === me() ? 'You win!' : nm(winners[0]) + ' wins');
    var ranking = sorted.map(function (p, i) {
      var win = (G.scores[p] || 0) === top;
      return '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:16px;' + (win ? 'background:rgba(var(--goldrgb),.1);box-shadow:inset 0 0 0 1.5px rgba(var(--goldrgb),.55)' : 'background:rgba(255,255,255,.05)') + '"><div class="disp num" style="width:20px;font-size:18px;font-weight:800;color:' + (win ? 'var(--gold)' : 'var(--mut)') + '">' + (i + 1) + '</div><div class="peg ' + tok(p) + '" style="width:28px;height:28px"></div><div style="flex:1;font-size:16px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + who(p) + '</div><div class="disp num" style="font-size:26px;font-weight:800">' + fmt(G.scores[p]) + '</div></div>';
    }).join('');
    var rounds = G.history.map(function (h, i) {
      var bk = h.scoring === 'breaker';
      var parts = Object.keys(h.results).map(function (id) { var x = h.results[id]; return esc(id === me() ? 'You' : x.name) + ' ' + (x.cracked ? x.used + (bk ? ' (+' + x.pts + ')' : '') : '✗'); }).join(' · ');
      var net = h.makerPts - (h.penalty || 0);
      return '<div style="display:flex;align-items:center;gap:12px;min-height:52px;' + (i < G.history.length - 1 ? 'border-bottom:1px solid rgba(255,255,255,.06)' : '') + '"><div class="disp num" style="width:22px;font-size:16px;font-weight:800;color:var(--gold2)">' + h.n + '</div><div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:600">' + (h.maker === me() ? 'You' : esc(h.makerName)) + ' hid the code' + (h.level && (h.level !== 'normal' || G.rules.pick === 'breaker') ? ' · ' + LV[h.level].name + ' ×' + LV[h.level].x : '') + '</div><div style="font-size:12px;color:var(--mut);margin-top:2px">' + parts + (h.penalty ? ' · ' + fmt(-h.penalty) + ' wrong scores' : '') + '</div></div><div style="font:700 14px Inter,sans-serif">' + (bk && !net ? '' : (net >= 0 ? '+' : '') + fmt(net)) + '</div></div>';
    }).join('');
    var hostBtns = L.role === 'host' ? '<button class="btn btn-p" data-a="rematch">Play again</button>' : '<div style="text-align:center;font-size:14px;color:var(--mut)">' + nm('host') + ' can start a new game</div>';
    return '<div class="scr" data-k="final' + G.game + '" style="gap:16px">' + '<div class="fx fx-flash" style="animation-delay:.25s"></div><div class="fx fx-flash" style="animation-delay:.9s"></div><div class="fx fx-spot"></div>' + '<div class="xdecor" aria-hidden="true"><div class="wsleigh">' + SLEIGH + '</div><div class="xground"></div></div>' +
      '<div style="position:absolute;inset:0;pointer-events:none;opacity:.85;overflow:hidden" aria-hidden="true">' + conf + '</div>' + connBanner() +
      '<div class="hdr" style="justify-content:center;position:relative"><span class="hl">Game over · ' + G.history.length + ' rounds</span></div>' +
      '<div style="display:flex;flex-direction:column;align-items:center;gap:12px;position:relative;animation:rise .5s ease .2s both"><div style="position:relative"><div class="peg ' + (winners.length === 1 ? tok(winners[0]) : 'pearl') + '" style="width:88px;height:88px"></div><div class="brass" style="position:absolute;top:-10px;right:-14px;width:42px;height:42px;border-radius:50%;display:flex;align-items:center;justify-content:center;animation:crown .5s cubic-bezier(.3,.7,.4,1.3) .7s both"><span class="tnh">' + I.crown + '</span><span class="tx xa xa-star" style="font-size:24px"></span></div></div>' +
      '<h1 class="disp" style="margin:0;font-size:56px;line-height:.95;text-align:center">' + title + '</h1><div class="stamp" style="position:relative;animation-delay:1.3s;font-size:24px"><span class="tn">Case closed</span><span class="th">Session terminated</span><span class="tx">Merry Christmas!</span></div></div>' +
      '<div style="display:flex;flex-direction:column;gap:8px;position:relative;animation:rise .5s ease .5s both">' + ranking + '</div>' +
      '<div class="wood" style="border-radius:20px;padding:4px 16px;position:relative;animation:rise .5s ease .8s both">' + rounds + '</div>' +
      '<div class="bottom" style="flex-direction:column;position:relative;animation:rise .5s ease 1.1s both">' + hostBtns + '<button class="btn btn-g" data-a="leave">Leave game</button></div></div>';
  }

  // ---------- tips, sheets ----------
  var SCORE_EXAMPLE = '<div style="margin-top:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.05);font-size:13px;line-height:1.7;color:var(--mut)">' +
    'Code ' + mp('ruby') + mp('cobalt') + mp('jade') + mp('amber') + '<br>Guess ' + mp('ruby') + mp('jade') + mp('pearl') + mp('cobalt') +
    '<br>Score: ' + mp('kb') + ' Ruby is in the right position, ' + mp('kp') + mp('kp') + ' Jade and Cobalt are in the code but in the wrong positions.</div>';
  function tipText(id) {
    var G = L.G, isHost = L.role === 'host';
    switch (id) {
      case 'hostsetup': return ['You’re the host', 'Set the game up the way you like it. The others see these settings when they join and only have to get ready. You can still change them later.'];
      case 'hostwait': return ['Invite your friends', 'Send the link by WhatsApp or SMS, or let them scan the QR code with their camera. Nobody needs to install anything. Up to ' + MAX_PLAYERS + ' players. When everyone is ready, tap Start.'];
      case 'lobby': return ['Welcome!', 'The host has set the game up: the settings are below. Type your name, pick a colour and tap I’m ready.'];
      case 'makerset': return ['You’re the Codemaker', 'Hide 4 colours behind the shield. The Codebreakers try to guess the exact colours in the exact positions. Tap Lock it in when you’re happy.'];
      case 'bwait': return ['You’re a Codebreaker', nm(G.round.maker) + ' is hiding 4 colours behind the shield. You can start as soon as the code is locked.'];
      case 'bguess': return ['Make a guess', 'Tap a colour, then tap a position. Fill all 4 positions and hand the board over. You get key pegs back: ' + mp('kb') + ' gold = right colour in the right position, ' + mp('kp') + ' white = right colour in the wrong position. They don’t say which peg is which.' + (G.rules.hints ? ' Stuck? A hint explains one of your key pegs for ' + pts(G.rules.hintCost) + '.' : '')];
      case 'tteam': return ['Team play', 'You crack this code together on one board, one row each. Watch your teammate’s row appear live. Your turn comes up automatically.'];
      case 'mwatch': return ['Watch the guesses', 'You see every peg as it’s placed, live. When a board is handed to you, you score that guess.'];
      case 'mscore': return ['How to score', 'First place a ' + mp('kb') + ' gold peg for each guess peg that matches your code in colour and position. Then a ' + mp('kp') + ' white peg for each other guess peg whose colour is in your code but in another position. Each code peg counts once. No match: leave it empty.' + SCORE_EXAMPLE];
      case 'bscore': return ['Getting your score', mp('kb') + ' gold = right colour, right position. ' + mp('kp') + ' white = right colour, wrong position. Use them to plan your next guess.'];
    }
    return null;
  }
  function tipHtml(screenKey) {
    var id = (/^[a-z]+/.exec(screenKey || '') || [''])[0], tips = store.get(LS.tips) || {};
    if (tips.off || (tips.seen && tips.seen[id]) || L.sheet) return '';
    var t = tipText(id);
    if (!t) return '';
    return '<div class="tipcard" data-k="tip' + id + '" role="dialog" aria-label="Tip: ' + esc(t[0]) + '"><div style="display:flex;align-items:center;gap:8px;margin-bottom:6px"><span class="chip brass" style="font-size:10px">FIRST TIME?</span><div style="font-size:16px;font-weight:700">' + t[0] + '</div></div>' +
      '<div style="font-size:14px;line-height:1.5;color:#D4D4D8">' + t[1] + '</div>' +
      '<div style="display:flex;gap:10px;margin-top:12px"><button class="btn btn-p sm" data-a="tipOk" data-t="' + id + '">Got it</button><button class="btn btn-g sm" style="width:auto;padding:0 14px;flex:none" data-a="tipsOff">Hide tips</button></div></div>';
  }
  function sheetHtml() {
    if (L.sheet === 'fx') {
      var ts = fxTargets(), to = fxTarget(ts);
      if (!to) return '';
      var back = L.fxFrom === to && Date.now() - (L.fxHitAt || 0) < 30000, one = ts.length === 1;
      return '<div class="sheetbg" data-a="closeSheet"><div class="sheet fxsheet" role="dialog" aria-modal="true" aria-label="Snowball fight" data-stop="1"><h2 class="disp">Snowball fight</h2>' +
        (one ? '<p>It lands on ' + nm(to) + '’s screen. Just for fun: it doesn’t change the game.</p>'
          : '<p>Who gets it? It lands on their screen. Just for fun: it doesn’t change the game.</p><div class="segs">' + ts.map(function (p) {
            return '<button class="seg' + (p === to ? ' on' : '') + '" data-a="fxWho" data-p="' + p + '" aria-pressed="' + (p === to) + '">' + nm(p) + '</button>';
          }).join('') + '</div>') +
        '<div style="display:grid;gap:14px;margin-top:4px"><button class="btn btn-p fxbtn" data-a="fxSend" data-k="ball"><i></i>' + (back ? 'Throw one back' : one ? 'Throw a snowball at ' + nm(to) : 'Throw a snowball') + '</button>' +
        '<button class="btn btn-g fxbtn" data-a="fxSend" data-k="snow"><i class="fl"></i>Let it snow' + (one ? ' on ' + nm(to) : '') + '</button></div>' +
        '<button class="linkbtn" style="width:100%;margin-top:8px" data-a="closeSheet">Not now</button></div></div>';
    }
    if (L.sheet === 'tilt') {
      return '<div class="sheetbg" data-a="closeSheet"><div class="sheet tiltsheet" role="dialog" aria-modal="true" aria-label="Tilt to look around" data-stop="1">' +
        '<div class="tiltdemo" aria-hidden="true"><i style="background-image:var(--x-' + XFX.sky() + ')"></i></div><h2 class="disp">Tilt to look around</h2>' +
        '<p>Tilt your phone and the snowy world behind the game moves with it, as if you look into it. Your phone will ask if that’s OK.</p>' +
        '<button class="btn btn-p" data-a="tiltAllow">Allow tilting</button>' +
        '<button class="linkbtn" style="width:100%;margin-top:8px" data-a="tiltNo">Not now</button></div></div>';
    }
    var G = L.G;
    if (L.sheet === 'rules') {
      return '<div class="sheetbg" data-a="closeSheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="How to play" data-stop="1"><h2 class="disp">How to play</h2><ol>' +
        '<li>Each round one player is the <b>Codemaker</b> and hides a code of 4 coloured pegs behind the shield. Everyone else is a <b>Codebreaker</b>.</li>' +
        '<li>A Codebreaker fills the 4 positions of the next row with a guess, then hands the board to the Codemaker.</li>' +
        '<li>The Codemaker places one key peg per match (the Codebreakers only see them when the board is handed back, gold first, so the order gives nothing away): <b>gold</b> = right colour in the right position, <b>white</b> = right colour in the wrong position. The order of key pegs doesn’t matter.</li>' +
        '<li>Example:' + SCORE_EXAMPLE + '</li>' +
        '<li>Four gold pegs means the code is cracked. Scoring is a setting.' + (G && G.rules && G.rules.scoring === 'breaker' ? ' <b>This game: Codebreakers score.</b>' : (G && G.rules ? ' <b>This game: the Codemaker scores.</b>' : '')) + '<br><b>Codemaker scores</b> (the original board game): 1 point per guess used on every board, plus 1 for each board that never cracks it.<br><b>Codebreakers score</b>: crack it in fewer guesses for more points. With 10 rows, guess 1 is worth 10, the last row 1, not cracked 0.</li>' +
        '<li>Levels: <b>Normal</b> (6 colours, each colour once in the code), <b>Hard</b> (6 colours, repeats allowed), <b>Expert</b> (8 colours, each once) and <b>Insane</b> (8 colours, repeats allowed). A harder level multiplies the points: ×1, ×2, ×3, ×4. If the Codebreakers pick the level, the one who is furthest behind picks it every round, before the code is made.' + (G && G.round && (G.phase === 'setcode' || G.phase === 'play') ? ' <b>This round: ' + LV[roundLevel(G)].name + '.</b>' : '') + '</li>' +
        '<li>With 3 or more players, Codebreakers either race on their own boards or share one board and take turns, one row each.</li>' +
        '<li>If the game uses hints, a Codebreaker can ask which peg one of their key pegs is about. It costs points, and it never reveals a colour you haven’t played.</li>' +
        '<li>With “Score check: every guess”, a wrong score is refused and costs the Codemaker points. Everyone sees it was corrected.</li>' +
        '<li>The Codemaker role passes to the next player every round. Most points after the last round wins.</li></ol>' +
        '<p style="font-size:14px;line-height:1.5;color:var(--mut);margin:0 0 16px">To play: one phone taps <b>Host a game</b> and sends the link (or shows the QR code). The others open that link. Keep screens on while you play.</p>' +
        '<div style="margin:0 0 14px">' + audioRow(52) + (XFX.tiltable() ? tiltRow(52) : '') + '</div>' +
        '<button class="btn btn-p" data-a="closeSheet">Got it</button><button class="linkbtn" style="width:100%;margin-top:6px" data-a="tipsOn">Show first-time tips again</button></div></div>';
    }
    if (L.sheet === 'invite') {
      return '<div class="sheetbg" data-a="closeSheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="Invite link" data-stop="1"><h2 class="disp">Game ' + esc(L.code) + '</h2>' +
        '<div style="display:flex;justify-content:center;margin-bottom:14px"><div class="qr">' + qrSvg(joinUrl(L.code)) + '</div></div>' + shareBlock() +
        '<button class="btn btn-p" style="margin-top:14px" data-a="closeSheet">Done</button></div></div>';
    }
    if ((L.sheet === 'hint' || L.sheet === 'hintResult') && G && G.round) {
      var left = hintsLeft(), cost = G.rules.hintCost, body;
      var past = myHintsThisRound().map(function (h) { return '<li style="margin:0 0 6px">' + hintText(h) + '</li>'; }).join('');
      if (L.sheet === 'hint') {
        body = '<p style="margin:0 0 12px;font-size:15px;line-height:1.5;color:#D4D4D8">A hint explains one of your earlier key pegs: which peg in one of your guesses was in the right position, or which colour is in the code but elsewhere. It never reveals a colour you haven’t played.</p>' +
          '<p style="margin:0 0 16px;font-size:15px;color:#D4D4D8">Costs <b>' + pts(cost) + '</b> · ' + left + ' of ' + G.rules.hints + ' left this game.</p>' +
          '<button class="btn btn-p" data-a="hint"' + (left > 0 ? '' : ' disabled') + '>' + I.bulb + 'Use a hint (' + fmt(-cost) + ')</button><button class="btn btn-g" style="margin-top:10px" data-a="closeSheet">Cancel</button>';
      } else {
        var mine = (G.hintLog && G.hintLog[me()]) || [], got = mine.length > L.hintBase ? mine[mine.length - 1] : null;
        body = got ? '<div style="padding:14px;border-radius:14px;background:rgba(var(--goldrgb),.08);box-shadow:inset 0 0 0 1px rgba(var(--goldrgb),.35);font-size:16px;line-height:1.5;margin-bottom:16px">' + hintText(got) + '</div>' +
          (got.kind !== 'nothing' ? '<p style="margin:0 0 16px;font-size:13px;color:var(--mut)">That peg is now ringed on your board: green = right position, yellow = right colour, other position.</p>' : '') +
          '<button class="btn btn-p" data-a="closeSheet">Got it</button>'
          : '<p style="font-size:15px;color:var(--mut)">Asking ' + dots + '</p>';
      }
      return '<div class="sheetbg" data-a="closeSheet"><div class="sheet" role="dialog" aria-modal="true" aria-label="Hint" data-stop="1"><h2 class="disp">Hint</h2>' + body +
        (past && L.sheet === 'hint' ? '<div class="lab" style="margin:18px 0 8px">YOUR HINTS THIS ROUND</div><ul style="padding-left:18px;margin:0;font-size:14px;line-height:1.5;color:#D4D4D8">' + past + '</ul>' : '') + '</div></div>';
    }
    return '';
  }

  function screenHtml() {
    if (!L.role) return L.screen === 'join' ? scrJoin() : scrWelcome();
    if (L.role === 'guest' && (!L.G || !L.me)) return scrJoin();
    if (L.role === 'host' && (!L.G || !H.opened)) return scrStarting();
    var G = L.G, R = G.round;
    if (!G.players[me()]) return scrJoin();
    switch (G.phase) {
      case 'lobby':
        if (L.role === 'host') return L.hostView === 'setup' ? scrHostSetup() : scrHostWait();
        return scrLobby();
      case 'level':
        if (L.introSeen !== gk()) return scrIntro();
        return scrLevel();
      case 'setcode':
        if (L.introSeen !== gk()) return scrIntro();
        return R.maker === me() ? scrMakerSet() : scrBreakerWaitCode();
      case 'play':
        if (L.introSeen !== gk()) return scrIntro();
        if (R.maker === me()) return queue().length ? scrMakerScore() : scrMakerWatch();
        var bid = myBid(), b = bid && R.boards[bid];
        if (!b) return scrMakerWatch();
        if (b.state === 'guessing') return turnPid(R, bid) === me() ? scrBreakerGuess() : scrTeamWait();
        return b.state === 'scoring' ? scrBreakerWaitScore() : scrBreakerDone();
      case 'reveal':
        if (L.revealDone !== gk()) return scrReveal();
        return R.n >= totalRounds() ? scrFinal() : scrBetween();
    }
    return scrWelcome();
  }

  // ---------- rendering with a small DOM morph so running animations survive updates ----------
  function morph(from, to) {
    if (from.nodeType === 1) {
      var fa = from.attributes, i;
      for (i = fa.length - 1; i >= 0; i--) { var n = fa[i].name; if (!to.hasAttribute(n)) from.removeAttribute(n); }
      var ta = to.attributes;
      for (i = 0; i < ta.length; i++) { if (from.getAttribute(ta[i].name) !== ta[i].value) from.setAttribute(ta[i].name, ta[i].value); }
      if (from.tagName === 'INPUT') {
        var v = to.getAttribute('value') || '';
        if (document.activeElement !== from && from.value !== v) from.value = v;
        from.disabled = to.hasAttribute('disabled'); from.readOnly = to.hasAttribute('readonly');
      }
      if (from.tagName === 'BUTTON') from.disabled = to.hasAttribute('disabled');
    }
    var fc = Array.prototype.slice.call(from.childNodes), tc = Array.prototype.slice.call(to.childNodes);
    for (var j = 0; j < tc.length; j++) {
      var t = tc[j], f = fc[j];
      if (!f) { from.appendChild(t.cloneNode(true)); continue; }
      var same = f.nodeType === t.nodeType && f.nodeName === t.nodeName && (f.nodeType !== 1 || f.getAttribute('data-k') === t.getAttribute('data-k'));
      if (!same) { from.replaceChild(t.cloneNode(true), f); continue; }
      if (f.nodeType === 3 || f.nodeType === 8) { if (f.nodeValue !== t.nodeValue) f.nodeValue = t.nodeValue; continue; }
      morph(f, t);
    }
    for (var k = fc.length - 1; k >= tc.length; k--) from.removeChild(fc[k]);
  }
  function sizeVars() {
    var G = L.G, rows = (G && G.rules && G.rules.rows) || 10;
    var extra = (G && G.order && G.order.length > 2 && G.phase === 'play' ? 40 : 0) + (document.documentElement.getAttribute('data-theme') === 'xmas' ? 22 : 0);
    var avail = window.innerHeight - 372 - extra;
    var rh = Math.max(24, Math.min(38, Math.floor(avail / (rows + 0.8))));
    document.documentElement.style.setProperty('--rh', rh + 'px');
    document.documentElement.style.setProperty('--hs', Math.max(18, rh - 7) + 'px');
  }
  var rendering = false;
  function render() {
    if (rendering) return;
    rendering = true;
    try {
      sizeVars();
      var st = (L.G && L.G.rules && L.G.rules.style) || localStyle();
      if (L.G && L.G.rules && L.G.rules.style && L.G.rules.style !== localStyle()) store.set(LS.style, L.G.rules.style);
      if (document.documentElement.getAttribute('data-theme') !== st) document.documentElement.setAttribute('data-theme', st);
      fresh.peg = 0; fresh.key = 0;
      var scr = screenHtml();
      var newKey = (/data-k="([^"]*)"/.exec(scr) || [])[1] || '';
      if (st === 'xmas') XFX.scene(newKey);
      var html = scr + tipHtml((/data-k="([^"]*)"/.exec(scr) || [])[1]) + sheetHtml() + (L.toast ? '<div class="toast" role="status">' + esc(L.toast) + '</div>' : '');
      var tpl = document.createElement('template');
      tpl.innerHTML = html;
      var next = tpl.content, cur = app.firstElementChild, nf = next.firstElementChild;
      if (cur && nf && cur.getAttribute('data-k') === nf.getAttribute('data-k')) {
        var wrap = document.createElement('div');
        wrap.id = 'app';
        wrap.appendChild(next);
        morph(app, wrap);
      } else {
        app.innerHTML = '';
        app.appendChild(next);
        window.scrollTo(0, 0);
      }
      cues(L.prevKey || '', newKey);
      L.prevKey = newKey;
    } finally { rendering = false; }
  }
  window.addEventListener('resize', function () { render(); });
  function kind(k) { return (/^[a-z]+/.exec(k) || [''])[0]; }
  var SCENES = { level: 'game', intro: 'quiet', reveal: 'quiet', makerset: 'game', bwait: 'game', bguess: 'game', tteam: 'game', bscore: 'game', bdone: 'game', mwatch: 'game', mscore: 'game' };
  function cues(prev, cur) {
    SFX.scene(SCENES[kind(cur)] || 'menu');
    if (prev === cur) {
      if (fresh.peg > 0 && fresh.peg <= 2) SFX.play('peg');
      if (fresh.key > 0 && fresh.key <= 2) SFX.play('key');
      return;
    }
    var a = kind(prev), b = kind(cur), R = L.G && L.G.round;
    XFX.cue(a, b, R);
    if (a === 'bscore' && b === 'bguess') { SFX.play('key', 0.05); SFX.play('key', 0.2); SFX.play('turn', 0.45); }
    if (a === 'tteam' && b === 'bguess') SFX.play('turn', 0.1);
    if (a === 'hostwait' && b === 'lobby') SFX.play('join');
    if (b === 'between') { SFX.play('whoosh', 0.1); SFX.play('whoosh', 0.75); }
    if (b === 'intro') { SFX.play('tick', 0.05); SFX.play('tick', 1); SFX.play('tick', 2); SFX.play('go', 3); }
    else if ((a === 'makerset' || a === 'bwait' || a === 'intro') && (b === 'bguess' || b === 'mwatch' || b === 'tteam')) SFX.play('lock');
    else if (b === 'reveal' && R && R.result) {
      var ids = Object.keys(R.result.results), ok = ids.some(function (id) { return R.result.results[id].cracked; });
      SFX.duck(4.4); SFX.play('shield', 0.4); SFX.play('flash', 1.3); SFX.play(ok ? 'cracked' : 'denied', 1.4); SFX.play('stamp', 2.1);
      scramble();
    } else if (b === 'bdone') {
      var mb = R && R.boards[boardIdFor(R, me())];
      SFX.duck(2.2);
      if (mb && mb.cracked) { SFX.play('flash', 0.05); SFX.play('cracked', 0.1); } else SFX.play('denied', 0.05);
    } else if (b === 'final') { SFX.duck(3.4); SFX.play('flash', 0.25); SFX.play('flash', 0.9); SFX.play('stamp', 1.3); SFX.play('fanfare', 1.5); }
    else if (b === 'mscore' && a !== 'mscore') SFX.play('turn', 0.05);
  }
  var HEX = '0123456789ABCDEF#$%&@*';
  function scramble() {
    var t0 = Date.now();
    var iv = setInterval(function () {
      var els = document.querySelectorAll('.scramble');
      if (!els.length || Date.now() - t0 > 2200) { clearInterval(iv); return; }
      for (var i = 0; i < els.length; i++) els[i].textContent = HEX[(Math.random() * HEX.length) | 0] + HEX[(Math.random() * HEX.length) | 0];
    }, 55);
  }

  // ---------- events ----------
  var nameTimer = null;
  var handlers = {
    host: function () { hostStart(false); },
    resume: function () { hostStart(true); },
    rejoin: function () { var s = store.get(LS.guest); if (s && s.code) { L.joinCode = s.code; guestJoin(s.code); } },
    gojoin: function () { L.screen = 'join'; L.err = ''; render(); focusCode(); },
    home: function () { L.screen = 'welcome'; L.err = ''; render(); },
    cancelJoin: function () { guestStop(); L.role = null; L.screen = 'join'; L.conn = 'idle'; L.err = ''; render(); },
    join: function () { if (L.joinCode.length === 4) guestJoin(L.joinCode); },
    rules: function () { L.sheet = 'rules'; render(); },
    music: function (d) { SFX.setMusic(d.v === 'on'); render(); },
    sound: function (d) { SFX.set(d.v === 'on'); render(); if (d.v === 'on') setTimeout(function () { SFX.play('peg'); }, 60); },
    localStyle: function (d) { store.set(LS.style, STYLE_NAMES[d.v] ? d.v : 'noir'); render(); },
    invite: function () { L.sheet = 'invite'; render(); },
    closeSheet: function () { L.sheet = null; render(); },
    tiltAllow: function () { XFX.tiltAllow(); L.sheet = null; render(); },
    tiltNo: function () { XFX.tiltSet('no'); L.sheet = null; render(); },
    tilt: function (d) { if (d.v === 'on') XFX.tiltAllow(); else XFX.tiltSet('no'); render(); },
    fxMenu: function () { if (fxTargets().length) { L.sheet = 'fx'; render(); } },
    fxWho: function (d) { L.fxWho = d.p; render(); },
    fxSend: function (d) { fxSend(d.k); },
    tipOk: function (d) { var t = store.get(LS.tips) || {}; t.seen = t.seen || {}; t.seen[d.t] = true; store.set(LS.tips, t); render(); },
    tipsOff: function () { var t = store.get(LS.tips) || {}; t.off = true; store.set(LS.tips, t); render(); toast('Tips hidden. Tap ? to read the rules.'); },
    tipsOn: function () { store.set(LS.tips, {}); L.sheet = null; render(); toast('Tips are back on'); },
    share: function () { navigator.share({ title: 'Codebreaker', text: 'Join my Codebreaker game ' + L.code, url: joinUrl(L.code) }).catch(function () {}); },
    copy: function () {
      var url = joinUrl(L.code);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(function () { toast('Link copied'); }, function () { toast('Copy failed: press and hold the link'); });
      else toast('Press and hold the link to copy it');
    },
    leave: function () { leaveGame(); },
    token: function (d) { act({ type: 'profile', token: d.c }); },
    ready: function () {
      var nameIn = document.getElementById('name-in'), name = cleanName(nameIn ? nameIn.value : L.nameDraft);
      if (!name) return;
      store.set(LS.profile, { name: name, token: L.G.players[me()].token });
      act({ type: 'profile', name: name }); act({ type: 'ready', on: true });
      L.nameDraft = null;
      if (nameIn) nameIn.blur();
    },
    unready: function () { act({ type: 'ready', on: false }); },
    setupDone: function () {
      var nameIn = document.getElementById('name-in'), name = cleanName(nameIn ? nameIn.value : (L.nameDraft !== null ? L.nameDraft : P(me()).name));
      if (!name) return;
      store.set(LS.profile, { name: name, token: P(me()).token });
      act({ type: 'profile', name: name }); L.nameDraft = null; L.hostView = 'lobby';
      if (nameIn) nameIn.blur();
      render(); window.scrollTo(0, 0);
    },
    editSettings: function () { L.hostView = 'setup'; render(); window.scrollTo(0, 0); },
    firstMaker: function (d) { act({ type: 'firstMaker', p: d.p }); },
    toss: function () { var o = L.G.order; act({ type: 'firstMaker', p: o[randInt(o.length)] }); toast('Picked at random'); },
    rule: function (d) { var a = { type: 'rules' }; a[d.k] = ['check', 'mode', 'finish', 'style', 'scoring', 'level', 'pick'].indexOf(d.k) >= 0 ? d.v : +d.v; act(a); },
    lvSel: function (d) { if (LV[d.v]) { L.lvSel = d.v; render(); } },
    lvPick: function () { var lv = L.lvSel; if (LV[lv]) { L.lvSel = null; act({ type: 'level', lv: lv }); } },
    toggle: function (d) { var a = { type: 'rules' }; a[d.k] = !L.G.rules[d.k]; act(a); },
    start: function () { act({ type: 'start' }); },
    kick: function (d) { if (confirm('Remove ' + (L.G.players[d.p] ? L.G.players[d.p].name || 'this player' : 'this player') + ' from the game?')) act({ type: 'kick', p: d.p }); },
    introDone: function () { L.introSeen = gk(); render(); },
    secret: function (d) { var i = L.G.round.secret.indexOf(null); if (i >= 0) { buzz(); act({ type: 'secret', i: i, c: d.c }); } },
    unsecret: function (d) { var i = +d.i; if (L.G.round.secret[i]) act({ type: 'secret', i: i, c: null }); },
    randomSecret: function () {
      var lv = roundLevel(L.G), pool = palette(lv).slice(), code = [];
      for (var i = 0; i < 4; i++) code.push(LV[lv].repeats ? pool[randInt(pool.length)] : pool.splice(randInt(pool.length), 1)[0]);
      act({ type: 'secretAll', code: code });
    },
    lock: function () { act({ type: 'lock' }); },
    pick: function (d) { L.held = L.held === d.c ? null : d.c; render(); },
    hole: function (d) {
      var i = +d.i, cur = L.G.round.boards[myBid()].cur[i];
      if (L.held) { if (cur !== L.held) { buzz(); act({ type: 'peg', i: i, c: L.held }); } }
      else if (cur) { SFX.play('lift'); act({ type: 'peg', i: i, c: null }); }
    },
    clearRow: function () { act({ type: 'clearRow' }); },
    handOver: function () { L.held = null; act({ type: 'handOver' }); },
    hintMenu: function () { L.sheet = 'hint'; render(); },
    hint: function () { SFX.play('hint', 0.3); L.hintBase = ((L.G.hintLog && L.G.hintLog[me()]) || []).length; L.sheet = 'hintResult'; act({ type: 'hint' }); render(); },
    watch: function (d) { L.watch = d.p; render(); },
    key: function (d) { buzz(); act({ type: 'key', k: d.k, b: queue()[0] }); },
    unkey: function (d) { var b = queue()[0], i = +d.i; if (b && i < L.G.round.boards[b].keys.length) act({ type: 'unkey', i: i, b: b }); },
    clearKeys: function () { act({ type: 'clearKeys', b: queue()[0] }); },
    handBack: function (d) { act({ type: 'handBack', b: d.b }); },
    revealDone: function () { L.revealDone = gk(); render(); },
    nextReady: function () { act({ type: 'nextReady' }); },
    rematch: function () { L.introSeen = ''; L.revealDone = ''; act({ type: 'rematch' }); }
  };
  // Sounds for taps; pegs, key pegs and screen changes get theirs from cues().
  var TAPS = { host: 'tap', resume: 'tap', rejoin: 'tap', gojoin: 'tap', home: 'tap', join: 'tap', cancelJoin: 'tap', rules: 'tap', invite: 'tap', closeSheet: 'tap', tipOk: 'tap', tipsOff: 'tap', tipsOn: 'tap',
    localStyle: 'tap', fxMenu: 'tap', tiltAllow: 'tap', tiltNo: 'tap', tilt: 'tap', fxWho: 'pick', lvSel: 'pick', lvPick: 'tap', token: 'pick', ready: 'tap', unready: 'tap', setupDone: 'tap', editSettings: 'tap', firstMaker: 'tap', toss: 'shuffle', rule: 'tap', toggle: 'tap', agree: 'tap', start: 'tap',
    introDone: 'tap', unsecret: 'lift', randomSecret: 'shuffle', pick: 'pick', clearRow: 'lift', handOver: 'whoosh', hintMenu: 'tap', watch: 'tap', unkey: 'lift', clearKeys: 'lift',
    handBack: 'whoosh', revealDone: 'tap', nextReady: 'tap', rematch: 'shuffle', leave: 'tap', copy: 'tap', share: 'tap' };
  function focusCode() { setTimeout(function () { var el = document.getElementById('code-in'); if (el) { try { el.focus(); } catch (e) {} } }, 50); }
  app.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]');
    if (!el) return;
    if (el.classList.contains('sheetbg') && e.target.closest('[data-stop]')) return;
    if (el.disabled) return;
    wake(); SFX.unlock(); XFX.tiltTap();
    var an = el.getAttribute('data-a');
    if (TAPS[an]) SFX.play(TAPS[an]);
    if (an === 'handOver' || an === 'handBack') XFX.dash();
    var fn = handlers[an];
    if (fn) { e.preventDefault(); fn(el.dataset, el, e); }
  });
  app.addEventListener('input', function (e) {
    var t = e.target;
    if (t.id === 'code-in') {
      var v = cleanCode(t.value);
      if (t.value !== v) t.value = v;
      L.joinCode = v; L.err = '';
      render();
    } else if (t.id === 'name-in') {
      L.nameDraft = t.value;
      clearTimeout(nameTimer);
      nameTimer = setTimeout(function () { act({ type: 'profile', name: L.nameDraft || '' }); }, 350);
      render();
    }
  });
  app.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    if (e.target.id === 'name-in') { e.preventDefault(); e.target.blur(); }
    if (e.target.id === 'code-in' && L.joinCode.length === 4 && !L.role) { e.preventDefault(); guestJoin(L.joinCode); }
  });


  // ---------- opening titles: once per launch. The tap that ends them is also what lets a phone play sound. ----------
  function splash() {
    var st = localStyle(), hk = st === 'hacker', xm = st === 'xmas', el = document.createElement('div');
    document.documentElement.setAttribute('data-theme', st);
    el.id = 'splash'; el.className = 'splash';
    el.setAttribute('role', 'button'); el.setAttribute('tabindex', '0'); el.setAttribute('aria-label', 'Codebreaker. Tap to enter');
    var word = 'CODEBREAKER'.split('').map(function (ch, i) { return '<span style="--i:' + i + '">' + ch + '</span>'; }).join('');
    var pegs = ['ruby', 'amber', 'jade', 'cobalt'].map(function (c, i) { return '<div class="hole"><div class="peg ' + c + '" style="--pd:' + (2.15 + i * 0.16).toFixed(2) + 's"></div></div>'; }).join('');
    var body;
    if (hk) {
      var cols = '';
      for (var c = 0; c < 15; c++) {
        var s = '';
        for (var k = 0; k < 26; k++) s += HEX[(Math.random() * 16) | 0] + '<br>';
        cols += '<div class="mcol" style="left:' + (c * 6.8 + 1) + '%;animation-duration:' + (2.6 + (c * 7) % 5 * 0.6).toFixed(1) + 's;animation-delay:-' + ((c * 13) % 30 / 10) + 's;opacity:' + (0.25 + (c * 5) % 6 / 10).toFixed(2) + '">' + s + '</div>';
      }
      var boot = ['&gt; bios 6.6 · memory check ... ok', '&gt; mount /dev/pegs ... ok', '&gt; cipher matrix <b class="bar"></b> 100%', '&gt; firewall ... <em>ACCESS GRANTED</em>'];
      body = '<div class="mrain" aria-hidden="true">' + cols + '</div><div class="grid3d" aria-hidden="true"><i></i></div><div class="sboot" aria-hidden="true">' + boot.map(function (l, i) { return '<div class="sbl" style="animation-delay:' + (0.1 + i * 0.42).toFixed(2) + 's">' + l + '</div>'; }).join('') + '</div>';
    } else if (xm) {
      var hill = [['🎄', 'h1'], ['🎄', 'h2'], ['🎁', 'h3'], ['🎁', 'h4'], ['🎅', 'h5'], ['🧝', 'h6'], ['🧝', 'h7'], ['⛄', 'h8'], ['🦌', 'h9'], ['🦌', 'h10'], ['🎁', 'h11'], ['⛄', 'h12'], ['🧝', 'h13'], ['🎁', 'h14']];
      body = '<div class="xstars" aria-hidden="true"></div><div class="xmoon" aria-hidden="true"></div><div class="xsleigh" aria-hidden="true">' + SLEIGH + '</div><div class="xsnow" aria-hidden="true"></div>' +
        '<div class="xhills" aria-hidden="true">' + hill.map(function (x) { return '<span class="xh ' + x[1] + '">' + x[0] + '</span>'; }).join('') + '</div>';
    } else {
      body = '<div class="srain" aria-hidden="true"></div><div class="sbeam" aria-hidden="true"></div><div class="sbeam b2" aria-hidden="true"></div><div class="sflash" aria-hidden="true"></div>';
    }
    el.innerHTML = body + '<div class="stitle"><div class="sword disp">' + word + '</div><div class="stag"><span>' + (hk ? '&gt; breach the code_' : (xm ? 'Guess what’s in the present' : 'Crack the code. Trust no one.')) + '</span></div><div class="spegs">' + pegs + '</div></div>' +
      '<div class="senter">' + (hk ? '[ tap to enter ]' : (xm ? 'Tap to unwrap' : 'Tap to enter')) + '</div>';
    document.body.appendChild(el);
    if (hk) {
      // the title decrypts itself, left to right
      var spans = el.querySelectorAll('.sword span'), t0 = Date.now() + 1700;
      var iv = setInterval(function () {
        var dt = Date.now() - t0;
        if (dt < 0) return;
        for (var i = 0; i < spans.length; i++) spans[i].textContent = dt > 120 + i * 60 ? 'CODEBREAKER'[i] : HEX[(Math.random() * HEX.length) | 0];
        if (dt > 120 + spans.length * 60) clearInterval(iv);
      }, 45);
    }
    var gone = false;
    function enter() {
      if (gone) return;
      gone = true;
      SFX.unlock(); SFX.play('sting'); SFX.duck(1.6);
      if (xm) { XFX.crystals(); setTimeout(function () { XFX.santa('Ho ho ho! Merry Christmas!', 'r'); }, 1300); }
      el.classList.add('out');
      app.innerHTML = ''; render();
      setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 950);
    }
    el.addEventListener('click', enter);
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); enter(); } });
    try { el.focus({ preventScroll: true }); } catch (e) {}
  }

  // ---------- boot ----------
  if (typeof Peer === 'undefined') {
    app.innerHTML = '<div class="scr" style="justify-content:center;text-align:center">Codebreaker could not load its connection library.</div>';
    return;
  }
  // A reload (or iOS discarding the tab) within 30 minutes drops you straight back into your seat.
  var recent = function (s) { return s && s.code && s.at && Date.now() - s.at < 30 * 60 * 1000; };
  var m = /[#&]t=([A-Za-z0-9]{4})/.exec(location.hash);
  var sg = store.get(LS.guest), sh = store.get(LS.host);
  if (m) {
    L.joinCode = cleanCode(m[1]); L.screen = 'join';
    if (recent(sg) && sg.code === L.joinCode) { guestJoin(L.joinCode); return; }
  } else if (recent(sh) && sh.G && sh.G.phase !== 'lobby') { hostStart(true); return; }
  else if (recent(sg)) { L.joinCode = sg.code; guestJoin(sg.code); return; }
  render();
  splash();
})();
