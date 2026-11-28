# Codebreaker

Code-breaking game for 2 to 6 phones. One HTML file, no app, no server of your own.

- `dist/codebreaker/index.html` — the whole game (PeerJS and the QR library are inlined).
- `src/app.js` — game rules, networking and screens. `src/index.template.html` — styles and page shell.
- `build.ts` — `bun install && bun build.ts` rebuilds `dist/codebreaker/index.html`.
- `test/first-to-crack.cjs` — three phones, own boards, "first to crack" ends the round.
- `test/e2e-v3.cjs` — three simulated phones play a race game with hints and the wrong-score penalty, then a shared-board rematch (needs a local PeerJS server and the dist folder served on :8080; see the top of the file).

How it connects: the host phone keeps the game state. The phones find each other through the free public PeerJS
matchmaking service (0.peerjs.com), then talk directly (WebRTC). A Codebreaker's phone never receives the secret colours (only holes it paid a hint for), nor another Codebreaker's pegs during a round.

For testing against your own PeerJS server, add `?peerhost=HOST&peerport=PORT&peerpath=/PATH` to the page URL.

Live: https://mamino84.github.io/codebreaker/ (the `gh-pages` branch of MaMiNo84/codebreaker holds the built index.html).

Deploy: `bun build.ts`, then copy `dist/codebreaker/index.html` to the `gh-pages` branch (that branch holds only the built page).

Styles: Noir (default) and Hacker. The host picks one in Settings; the welcome screen has a local switch.
