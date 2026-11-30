# Codebreaker

Code-breaking game for 2 to 6 phones. One HTML file, no app, no server of your own.

- `dist/codebreaker/index.html` — the whole game (PeerJS and the QR library are inlined).
- `src/app.js` — game rules, networking and screens. `src/index.template.html` — styles and page shell.
- `src/xmas-art.css` — the Christmas style's paintings and textures as WebP data URLs. Made by `tools/art/make.py` from the pictures in `art/xmas` (replace any picture there and run it again); do not edit by hand.
  The visitors in `art/xmas/c-*.webp` were cut out of the paintings by `tools/art/cutouts.py` (BiRefNet, MIT licence), and the snowball and snow drift are painted by `tools/art/snow.py`.
- `src/sounds.js` — the recorded instrument notes and Santa's voice, as base64 MP3. Made by `tools/sounds/make.py` (its header says what it needs); do not edit by hand.
- `build.ts` — `bun install && bun build.ts` rebuilds `dist/codebreaker/index.html`.
- `test/first-to-crack.cjs` — three phones, own boards, "first to crack" ends the round.
- `test/breaker-scoring.cjs` — three phones on one shared board with "Scoring: Codebreakers score"; checks both Codebreakers get rows − guesses + 1.
- `test/levels.cjs` — two phones with "Codebreakers pick the level": Insane with 8 colours and a repeat, ×4 points, then the player who is behind picks.
- `test/snowball-fight.cjs` — two phones in the Christmas style throw a snowball and a snow shower at each other.
- `test/e2e-v3.cjs` — three simulated phones play a race game with hints and the wrong-score penalty, then a shared-board rematch (needs a local PeerJS server and the dist folder served on :8080; see the top of the file).

Setting a game up: the host decides. "Host a game" opens the settings first (name, colour and every game setting), then the invite screen with the code, QR code and link. Players who join see the settings and only pick a name and colour and tap "I'm ready"; the host taps a player to choose who hides the code first, and taps Start once everyone is ready. If the host changes a setting after that, everyone is asked to get ready again. While a phone is in a game it keeps its screen awake (Screen Wake Lock), so it doesn't lock while waiting for a turn.

How it connects: the host phone keeps the game state. The phones find each other through the free public PeerJS
matchmaking service (0.peerjs.com), then talk directly (WebRTC). A Codebreaker's phone never receives the secret colours (only holes it paid a hint for), nor another Codebreaker's pegs during a round.

For testing against your own PeerJS server, add `?peerhost=HOST&peerport=PORT&peerpath=/PATH` to the page URL.

Live: https://mamino84.github.io/codebreaker/ (the `gh-pages` branch of MaMiNo84/codebreaker holds the built index.html).

Deploy: `bun build.ts`, then copy `dist/codebreaker/index.html` to the `gh-pages` branch (that branch holds only the built page).

Scoring (a setting): "Codemaker scores" is the original board-game rule (1 point per guess the Codebreakers need, +1 for a code that is never cracked). "Codebreakers score" gives a Codebreaker who cracks the code rows − guesses + 1 points (on a shared board, every Codebreaker on the team gets them). Either way, hints cost the asker and corrected scores cost the Codemaker.

Levels (a setting): Normal (6 colours, each colour once in the code), Hard (6 colours, repeats allowed), Expert (8 colours: the six plus Rose and Aqua, each once) and Insane (8 colours, repeats allowed). The level multiplies the round's points: ×1, ×2, ×3, ×4 (penalties and hint costs stay as they are). With "Codebreakers pick the level" on, every round starts with the Codebreaker who is furthest behind picking the level (on a tie, the first after the Codemaker; the host can pick for someone who is offline), so a player who is behind can go for more points. That option goes with "Codebreakers score". Players' own token colours stay the first six.

Version 4 of the connection: phones on this version and on the one before can't play together. A new phone that tries to join a game hosted on the old version is told to have the host reload the page.

Styles: Noir (default), Hacker and Christmas. The host picks one in Settings; the welcome screen has a local switch. Christmas has a warm painted look: gold serif lettering on a red velvet banner, a walnut board, glass baubles for pegs and gold and white stars for key pegs, warm fairy lights, falling snow, and painted pictures behind the screens and for the visitors (a lit tree, a lamplit street, Santa, elves, reindeer, a snowman, presents). Those pictures are cut from the user's own reference paintings with every brand logo, bottle and slogan left out. Behind every Christmas screen is one layered scene (`#xscene`): the screen's painting (cross-fading when the screen changes, slowly drifting), warm lights out of focus, two rows of cut-out presents and a bank of snow running edge to edge along the bottom, and big soft snowflakes close to the eye. Touching the screen (and tilting the phone, where the browser allows it without asking) moves the near layers more than the far ones, so the picture has depth. The music is a music-box medley of three public-domain carols (Jingle Bells, We Wish You a Merry Christmas, Deck the Halls). Every so often a painted visitor drops in, cut out of the paintings: an elf pops up in a corner to wave or to throw a snowball at the screen, another elf leans in from the side, the snowman shuffles in and wobbles, Rudolph walks in and his nose lights up, the reindeer team trots past or flies across the sky, or Santa slides in and says "Ho ho ho! Merry Christmas!" (a recorded voice). Visitors wait while someone is busy tapping, and never block a tap. Snowball fight: in a Christmas game the snowball button in the header throws a snowball at another player's screen (it splats there, signed with your name) or makes it snow on it (a snow shower that piles up a drift). It is only for fun and never touches the game; the host passes it on, at most one every 1.2 seconds per player. From 15 November to 6 January a phone that never picked a style starts in Christmas. Add `?xmasdemo=loop` to the address to see all the visitors one after another.

Audio plays through Web Audio: effects for every move, plus a music loop per style (a noir jazz trio, a hacker synthwave track, a Christmas carol medley). The Christmas and Noir music play real instrument notes recorded from the FluidR3 GM sound font (MIT licence): music box, clarinet, upright bass, pizzicato and slow strings and sleigh bells for Christmas; upright bass, grand piano, vibraphone and brushes for Noir. Until those recordings have loaded (a moment after the first tap) the music falls back to synthesised tones. The Hacker music and the sound effects are synthesised. Santa's lines are recordings in a deep, warm voice: spoken by Chatterbox (Resemble AI, MIT licence) in a voice made with the Kokoro-82M model (Apache-2.0); `tools/sounds/santa_voice.py` records them. Effects and Music switch on and off separately on the welcome screen and in How to play. The opening titles end on a tap, because phones only allow sound after one. On an iPhone the ring/silent switch mutes it.

The tests tap the opening titles away (`#splash`) before playing.
