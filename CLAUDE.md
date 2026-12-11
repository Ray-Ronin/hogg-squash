# Hogg Squash: notes for Claude

A browser-based squash game that plays like Gaelco's *Squash* (1992 arcade), with all-original pixel art.
Themed on Hogg Middle School (Razorbacks; red, black, white). **Local play only:** 1 player vs CPU, or 2 players on one keyboard or two gamepads. There is no online play, ever.

**Status:** v1 is released (CP-F, version 1.0.0). Work after v1 follows **`docs/plan-v2.md`**: audio first, then more characters, a crowd and a tournament. The sound engine is in (S13, 1.13.0) with A6's and A6b's ElevenLabs sound files, hooked up and mixed in S14 and fixed up after play-testing in S14b (1.14.1; free plan: credited on the build page's tools list); menu music and the new character art (A7–A10) are on hold (the owner's calls). S15 (1.15.0) added the character roster and select screen, and S15b (1.15.1) the first finalized character with his own sheet, kits and front view: Ronin, Adam and Ben are recolours of the one player sheet, Coach Zain has his own (`assets/characters.json`). The crowd (A11, S16) is on hold too (the owner's call after A11's placement mockups). S17 (1.17.0) added the tournament (a knockout bracket, humans and bots, saved in the browser) with plain screens; A12 settled its look and S18 (1.18.0) built it: 2–16 players, the whole bracket on one screen, a round title card before each played or watched match, SKIP BOT MATCHES, and a champion screen with the gold trophy. CP-J's first play-test (2026-11-16) found one fix: a human who loses to a bot is out and the tournament keeps going, with no rematch. S18b (1.18.1) made it (a bot can now win the tournament), along with a "?" random character on both characters screens, RANDOM BOTS and NEW DRAW (before the first result); CP-J's replay found nothing to fix, so **v2 is released as 2.0.0** (CP-J, 2026-11-16), with the dive's and stretch hits playing the normal hit. Work after v2 follows **`docs/plan-v3.md`** (2026-11-17): two new characters replace the placeholder recolours Ben and Adam, and Ronin gets his own sheet or is replaced too, all with full sheets as Coach Zain has, the select screen gets ready for more characters, and all four get a trophy pose (music and the crowd stay on hold). A19z gave Coach Zain his trophy pose, and S19 (2.19.0) made the characters screens ready for more characters: two rows of cards past four characters, the "?" card last, and a saved pick or tournament naming a character who has left falls back safely (`?roster=<n>` tries a longer roster). A13 gave Mr. Sells (Ben's replacement, short name "Sells") his concept, in the red and black Hogg spirit tee, and A14 his full sheet, playing with a brass trombone instead of a racket (the owner's call), and his place in the roster where Ben was. L3 replaced Ronin with Mr. Alvarado (a football coach), and A17 gave him his concept: his red Hogg football polo, a Hogg cap, glasses like Mr. Sells's, and an American football instead of a racket. A18 gave him his full sheet and his place in the roster where Ronin was (first, P1's starting pick), with no short name: the owner wants "Mr. Alvarado" on two lines, and S19b (2.19.1) drew it so on the score panel and under his card on the characters screen ("Mr." over "Alvarado", in the small font). A19 gave Mr. Alvarado and Mr. Sells their trophy poses, matching Coach Zain's (S20 shows them on the champion screen). Mr. Canales (Adam's replacement) came off hold when his photo arrived (2026-12-03), and A15 gave him his concept: short dark hair, a full dark beard, the standard red kit with CODING on the back, and a computer keyboard held up like a racket (the owner's calls), with his name on two lines like Mr. Alvarado's; A16 gave him his full sheet and trophy pose (the owner asked for him a little skinnier and shorter: 95 px, 85% width) and his place in the roster where Adam was, so the roster is Mr. Alvarado, Mr. Canales, Mr. Sells, Coach Zain. S20 (2.20.0) shows the trophy pose on the champion screen: a champion whose sheet has it holds the trophy up in the middle of the red line, in their kit (one without it would stand beside the trophy, as before); the skin and hair recolour support stays, with no character using it, tested on a test entry. CP-K's play-test (2026-12-08) found nothing to fix, so **v3 is released as 2.20.0**. Work after v3 follows **`docs/plan-v4.md`** (2026-12-08): each character gets their own stats (speed, reach and power, each 1 to 10; noticeable differences, the CPU too, stat bars on the characters screens), then newcomers, then special abilities. L4 agreed the numbers (Mr. Alvarado 5 / 3 / 7, Mr. Canales 5 / 5 / 5, Mr. Sells 3 / 7 / 5, Coach Zain 7 / 5 / 3, speed / reach / power; 5 = as before, 5% a point) and, by default, three stat bars of 10 pips and a `?stats=` dev hook; S21 (2.21.0) put the stats in the game for humans and bots, single matches and tournaments (`js/sim/stats.js`; all 5s play exactly as 2.20.0, a test proves it), and S21b (2.21.1, tuned in 2.21.2 and 2.21.3; the owner's requests) made more power hit the ball a little lower, so fewer shots fly out over the back glass. S22 (2.22.0; moved first, the owner's call, 2026-12-10) made the bots easier and kept the hard ones: levels 1–11, where 3–11 are the old levels 1–9 copied exactly (so 10 and 11 play as the old 8 and 9), 1 and 2 are new, easier rows, the default stays level 5, and 2P keeps its pace (`VERSUS_LEVEL`, 7). S23 (2.23.0) put the stat bars on the characters screens: small ones on every card, and big ones with SPEED / REACH / POWER for each side's choice and the tournament's selected slot. CP-L's play-test (2026-12-10) found nothing to fix, so **the stats are released as 2.23.0**. Next the game gets easier for newcomers (L6, 2026-12-10: PRACTICE MODE with many challenges for every standard, Beginner to Expert, and a white flash when the ball is in reach; FIND YOUR LEVEL; and 2-player handicaps; S24–S27, then CP-M), then abilities. S24 (2.24.0) built Practice Mode: the title now has 1 PLAYER (MATCH / PRACTICE MODE), 2 PLAYERS (MATCH / TOURNAMENT), OPTIONS and GO TO HOME (the owner's fallback; the title art is unchanged), and Practice Mode has the four practice levels with ticks and your level saved, a ball feeder from the front wall, serve targets, the white flash, and the Beginner and Improver challenges as data (`js/sim/practice.js`). S25 (2.25.0) added the Advanced and Expert challenges (back corners, drop chase, length, tight drops, return of serve and a long rally against a level-9 bot; pressure feeds, beat levels 10 and 11, and a comeback from 0–7), with bot drills (a bot that serves every point, no score kept) and a match's starting score. S26 (2.26.0) built FIND YOUR LEVEL: a game to 11 against a level-5 bot at the top of the Practice Mode screen, whose score places you on a practice level (saved) and whose lost points suggest a challenge to try first; S27 (2.27.0) added the handicaps: in a 2P match a HANDICAPS screen after the match length, where each player can lower their own stats (0–3 points off each) and give the other a head start (0–3 points), shown under the score panels; and Practice Mode's DIFFICULTY row (NORMAL, HARDER −2, HARDEST −3 on your stats; FIND YOUR LEVEL always NORMAL) (`js/sim/handicap.js`). Next is CP-M (play-test 9). `docs/plan.md` is the v1 plan and its history.
Read `docs/decisions.md` first, then `docs/plan-v4.md` (its rules, your session, and the Session log) and the `docs/plan-v2.md` sections it points to.

## How this repo is served
- `public/` is served as-is by the Cloudflare Worker `hogg-squash` (see `wrangler.jsonc`).
- The game lives in `public/hogg-squash/`, which is https://roninray.com/hogg-squash/.
- **Every push to `main` deploys to the live site automatically.** Ask before pushing, and never push something that breaks the page.
- **No build step (yet).** This was decided on purpose. Write plain JavaScript ES modules that run directly from `public/`. Don't add Vite, TypeScript compilation or npm runtime dependencies without asking.
- ES modules don't load from `file://`. Test locally with a static server (`npx wrangler dev`, or `python -m http.server` inside `public/`).

## Version number
- `public/hogg-squash/js/version.js` holds the version shown in the game's bottom-right corner; `package.json`'s `version` must match (a test checks).
- `0.<session>.<fix>` in v1: a session sets the middle number to its own (S11 → 0.11.0); a b session or smaller update bumps the last (0.11.1). 1.0.0 is the full release.
- After 1.0.0, `1.<session>.<fix>`: v2's sessions carry on from S13 (S13 → 1.13.0, a fix → 1.13.1); art and sound sessions don't change it; 2.0.0 is the v2 release. After 2.0.0, `2.<session>.<fix>` from S19 (`docs/plan-v3.md`). See `docs/decisions.md`, "Version numbers".

## Commit messages (the public build log)
- https://roninray.com/build/ lists every commit in this repo. Its summaries come from a `Build-log:` line in each commit message, so **every commit gets one**, not only session commits.
- Put it in the trailer block at the very end of the message, on one line, directly above `Co-Authored-By:` (no blank line between them).
- Write it for classmates, teachers and GT judges, not programmers: one or two plain sentences, past tense, about what changed for someone playing or following the game. No file names, function names, or numbers that need explaining.
- The subject line and body stay as they are (technical detail is welcome there; the build page shows the body as "Technical notes").
- Example:
  ```
  S5: CPU opponent: movement and hitting

  The page now defaults to 1 player against the CPU ...

  Build-log: Added a computer opponent that moves and hits like the arcade CPU, so you can now play alone.
  Co-Authored-By: ...
  ```
- Playable old versions on the build page are listed in the site repo (`../roninray-site/content/versions.json`), not here.

## Physics core
- A verified port of the arcade's ball physics and shot system: `public/hogg-squash/js/squash-physics.js`. Tests: `npm test` from the repo root (Node 18+) replays ~30,000 recorded arcade frames from `test/fixtures/`. **Run the tests after any change to the physics file.**
- The maths is integer 16.16 fixed-point at the arcade's frame rate (1/57.4 s per frame), checked frame by frame against the real game in MAME. **Don't "simplify" or convert it to floats.** The tests would catch the change, but the arcade feel would be lost.
- See `docs/research/physics-core.md` and `docs/research/squash-game-logic.md`.

## Architecture rules
- Plain JavaScript ES modules with `// @ts-check` and JSDoc types. No build. `npm run typecheck` checks the types of everything in `public/hogg-squash/js/` (TypeScript's checker via `npx`, pinned in `package.json`; check only, no output).
- Keep the simulation (physics, rules, CPU) separate from rendering and input. The sim runs at a fixed step; rendering just draws the latest state.
- Input is abstracted into per-player actions (`left right up down hard soft`), so keyboard and gamepad are interchangeable. See `docs/controls.md`.
- The sim is 3D (x = width, y = height, z = depth from the front wall), projected to a fixed 2D camera behind the players.

## IP rules (important)
- Never commit the ROM, MAME, extracted graphics or sounds, screenshots, or anything traced from them. Research material stays in `../Research Info/`, outside the repo.
- Hogg Middle School's name, colours and logo are approved for use by the project owner.
- Don't use the Gaelco name, the "Squash" logo, or any of the original's art or audio, not even as a reference for a generator (SpriteCook, ElevenLabs). Recreating gameplay mechanics is fine.

## Docs
- `docs/plan-v4.md`: the plan after v3 (character stats, then newcomers, then abilities).
- `docs/plan-v3.md`: the plan after v2 (more characters, built on `plan-v2.md`'s rules and finalized-character template).
- `docs/plan-v2.md`: the plan after v1 (audio, characters, crowd, tournament); `docs/plan.md`: the v1 plan and its Session log.
- `docs/decisions.md`: settled decisions (v1 scope, match rules, difficulty 1–11, controls, screens, art, repo layout, audio, characters).
- `docs/open-questions.md`: small details for the plan to settle, each with a default.
- `docs/controls.md`: keyboard and gamepad layout and the pitfalls to avoid.
- `docs/art-style-guide.md`: art direction (640×360 pixel art), sprite list, SpriteCook + Aseprite pipeline.
- `docs/theme.md`: the Hogg Middle School / Razorbacks theme and colours.
- `docs/research/canvas-vs-phaser.md`: renderer comparison (decided: plain Canvas) and the step-1 test.
- `docs/design-notes.md`: the original full design spec (predates the decisions).
- `docs/research/`: arcade research, decompiled game logic and physics core notes.
