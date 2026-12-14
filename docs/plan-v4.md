# Hogg Squash: plan v4, character stats (then newcomers, then abilities)

## Status

v3 is released (CP-K, 2.20.0, 2026-12-08), the stats are released as 2.23.0 (CP-L, 2026-12-10), and the newcomers phase and the feedback box as 2.29.0 (CP-M, 2026-12-12). This plan gives each of the four characters (Mr. Alvarado, Mr. Canales, Mr. Sells, Coach Zain) **their own stats**, so each one plays differently. Next, **the game gets easier for newcomers** (the owner's call, 2026-12-09), and **special abilities come after that**; each phase is planned once the one before has been play-tested.

**Stats**
- [x] **L4** Agree each character's stats *(you, planning only)* *(2026-12-08: the numbers; the bars and `?stats=` at their defaults)*
- [x] **S21** Per-character stats in the game, for humans and the CPU *(2.21.0, 2026-12-08)*
- [x] **S21b** More power hits the ball a little lower, so fewer shots fly out over the back glass *(2.21.1, 2026-12-09, the owner's request; tuned in 2.21.2 and 2.21.3)*
- [x] **S22** Easier bots at levels 1–9, with today's hardest kept as levels 10 and 11 *(moved ahead of the stat bars, the owner's call, 2026-12-10)* *(2.22.0, 2026-12-10)*
- [x] **S23** Stat bars on the characters screens *(2.23.0, 2026-12-10)*
- [x] **CP-L** Play-test 8 and go-live *(you)*: the stats and the bot levels, version 2.23.0 (or a fix after it) *(2026-12-10, nothing to fix)*

**Newcomers** *(phase 2: the owner's call, 2026-12-09)*
- [x] **L6** Agree how the game gets easier for newcomers *(you, planning only)* *(2026-12-10)*
- [x] **S24** PRACTICE MODE on the title: a ball feeder, the white flash, and the Beginner and Improver challenges *(2.24.0, 2026-12-10; in its fallback place, inside 1 PLAYER, with TOURNAMENT inside 2 PLAYERS, the owner's call)*
- [x] **S25** Harder practice challenges (Advanced and Expert), up to today's level-9 bot, for players who are already decent *(2.25.0, 2026-12-10)*
- [x] **S26** FIND YOUR LEVEL: a game to 11 against a level-5 bot that places you on a practice level and suggests what to practise (2.26.0, 2026-12-10)
- [x] **S27** Handicaps for 2 players (lower your stats, give a head start), also Practice Mode's difficulties *(2.27.0, 2026-12-10)*
**Feedback** *(the owner's request, 2026-12-11)*
- [x] **S28** FEEDBACK on the title (first built on the options screen): players pick a category and type a message in the game; it is saved on the site's Cloudflare Worker (D1), and Claude can list it *(2.28.0, 2026-12-11; moved to the title under OPTIONS in 2.28.1, the owner's call)*

- [x] **S28b** CP-M fixes: a flash explainer, Pressure speeding up, FIND YOUR LEVEL's placing, a bigger head start *(2.29.0, 2026-12-11)*

- [x] **CP-M** Play-test 9 and go-live *(you)*: the newcomers phase and the feedback box, version 2.29.0 (or a fix after it) *(2026-12-12, replayed: nothing to fix)*

**Abilities** *(phase 3: written after the newcomers phase)*
- [x] **L5** Agree each character's ability *(you, planning only)* *(2026-12-12)*
- [x] **A20** Ability mockups: the meter, the effects, the screens, pose sketches *(art)* *(2026-12-13: the thin bar, every effect as drawn)*
- [ ] **S29** The ability framework (key, meter, ON / OFF, the characters screens) and Mr. Canales's level-ups *(2.30.0)*
- [ ] **S30** Mr. Alvarado's throw, Mr. Sells's encore, Coach Zain's timeout, with effects drawn in code *(2.31.0)*
- [ ] **S31** Bots use abilities, by level *(2.32.0)*
- [ ] **A21** The four ability poses on the sheets *(art, SpriteCook)*
- [ ] **S32** Practice Mode's four ability challenges and the new poses in play *(2.33.0)*
- [ ] **CP-N** Play-test 10 and go-live *(you)*: the abilities, version 2.33.0 (or a fix after it)

---

## Rules for every session

1. plan-v3's and plan-v2's rules still apply (one session per line, the Session log, tests and typecheck pass, ask before pushing).
2. **Versions: `2.<session>.<fix>`, carrying on.** S21 is 2.21.0, S22 (easier bots) 2.22.0, S23 (stat bars) 2.23.0, a fix after any bumps the last number; the newcomers sessions carry on: S24 2.24.0 to S27 2.27.0, S28 (feedback) is 2.28.0, and S28b (CP-M's fixes) 2.29.0; the abilities sessions carry on: S29 2.30.0, S30 2.31.0, S31 2.32.0, S32 2.33.0 (art lines A20 and A21 don't change it). Planning lines (L4, L5, L6) don't change the version.
3. **The sim stays deterministic.** Stats are whole numbers from 1 to 10 read from `assets/characters.json`; each point is a fixed whole-number percentage of today's value (see L4), so no floats creep into `js/sim/`.
4. **5 is today's value.** A character with 5 in every stat plays exactly as everyone does in 2.20.0; a test proves it.

**Suggested effort**

| Effort | Lines |
|---|---|
| `low` | L4, L5, L6, CP-L, CP-M, CP-N planning: interviews and plan edits |
| `medium` | S28: a screen, an HTML box and a small Worker script; S23: one screen, small drawing code; S25: challenges on S24's framework; S26, S27: a match type, setup rows and a panel mark; A20, A21: mockups and poses; S32: challenges and frame hooks |
| `high` | S21: touches the sim's speed, reach and power, and the CPU's use of them; S22: retuning nine levels and adding two; S24: a new mode with a ball feeder; S29, S30, S31: the ability framework, three new rules in the sim, the CPU's use of them |

## Decisions made while writing this plan (2026-12-08, the owner's calls)

- **Stats first, abilities later.** Stats use the tunables the game already has; abilities need new rules and probably art, so they wait until the stats feel right.
- **Three stats, each from 1 to 10** (the owner's call, 2026-12-08, after the first draft): speed, reach and power. No dive stat; the dive stays as it is for everyone.
- **Noticeable differences:** 1 to 10 spans 80% to 125% of today's value, so each character plays clearly differently.
- **The CPU uses them too:** a bot playing Mr. Sells has Mr. Sells's stats, on top of its difficulty level (stats multiply the level's values).
- **Stat bars** under each card on the characters screens (single match and tournament).
- **Newcomers next (2026-12-09):** after the stats are released (CP-L), the game gets easier for newcomers (L6 plans it), before abilities.

---

## L4: Agree each character's stats *(you, planning only)*

**Goal:** a number for each stat for each character, written into S21's "Agreed with the owner".

**The stats** (each from 1 to 10; 5 = as now, and each point is 5% of today's value: 1 = 80%, 5 = 100%, 10 = 125%; the owner's call, 2026-12-08):
- **Speed:** run speed across and in depth (`PLAYER.RUN_SPEED`).
- **Reach:** the size of the hit zones in every direction (scales `HUMAN_REACH`'s shares; the CPU's `cpuReach` still applies on top).
- **Power:** how hard and far shots go (`powerMult` / `latMult`).

**Agreed with the owner (2026-12-08):** each character's three stats add up to 15, so no one is simply best.

| | Speed | Reach | Power | Idea |
|---|---|---|---|---|
| Mr. Alvarado | 5 | 3 | 7 | Football coach: hits hardest, short reach |
| Mr. Canales | 5 | 5 | 5 | All-round: plays as everyone does today |
| Mr. Sells | 3 | 7 | 5 | Trombone: long reach, slowest |
| Coach Zain | 7 | 5 | 3 | The coach: quickest, softest hitter |

**Also settle:** the stat bars' look (3 bars of 10 pips, or the number); whether the add-up-to-15 rule holds; whether `?stats=` should let the owner try values in the browser before they're fixed.

**Settled (2026-12-08, the owner's call: the defaults):** **three stat bars of 10 pips** (S22), and **the `?stats=` dev hook is in** (S21). The add-up-to-15 rule holds for the four characters.

**Starter prompt** (planning-only session)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md and CLAUDE.md's status line.
Read docs/plan-v4.md (rules, decisions, L4). Interview me about each character's stats, starting from L4's draft, and the stat bars' look. Write the agreed numbers into S21 and S22, tick L4 and commit. Ask me before pushing.
```

---

## S21: Per-character stats in the game

**Goal:** each character's speed, reach and power come from their roster entry, for humans and the CPU, in single matches and tournaments.

**Agreed with the owner (2026-12-08, before L4):** Mr. Alvarado speed 5, reach 3, power 7; Coach Zain 7, 5, 3; Mr. Sells 3, 7, 5; Mr. Canales 5, 5, 5 (each adds up to 15; 5 = today, 5% a point: 3 = 90%, 7 = 110%). L4 (the defaults): the `?stats=` dev hook is in.

**In scope**
- A `stats` object per character in `assets/characters.json` (`speed`, `reach`, `power`, whole numbers 1–10; missing = 5), parsed and checked in `js/render/roster.js` (out of range or not whole → warn and use 5).
- The match passes each player's stats into the sim; `js/sim/player.js`, `difficulty.js` and `cpu.js` apply them as percentages (5 → 100%, 5% a point) (the CPU's planning uses its own character's speed and reach, so it doesn't chase balls it can't reach).
- A `?stats=<id>:s,r,p` dev hook to try values (if L4 wants it).
- Tests: all 5 = 2.20.0's behaviour (same rally results on a fixed seed); each stat moves what it should and nothing else; the CPU with a slow character still plays sensibly; bad `stats` values warn.

**Not in scope:** the stat bars (S22), new art, abilities.

**Main files:** `assets/characters.json`, `js/render/roster.js`, `js/sim/player.js`, `js/sim/difficulty.js`, `js/sim/cpu.js`, `js/main.js`, `test/`, `docs/decisions.md`, `CLAUDE.md`.

**Done when…** the agreed stats are in; `npm test` and `npm run typecheck` pass; in the browser each character plays visibly differently (a run across the court, a far stretch, a hard drive) as a human and as a bot; no console messages; 2.21.0 in the corner.

**Starter prompt** (suggested effort: high, it touches the sim and the CPU)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, S21). Build S21 as written, version 2.21.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S21 and commit. Ask me before pushing.
```

---

## S22: Easier bots, with the hard levels kept on top

*(Moved ahead of the stat bars, the owner's call, 2026-12-10; planned in L6 as S23.)*

**Goal:** levels 1–9 get easier so newcomers win plenty, and today's hardest bots stay as extra challenges above them (the owner: "I just want more that are challenging and keeping the simpler ones").

**In scope**
- **Levels 1–9 easier:** retune `LEVEL_TABLE` in `js/sim/difficulty.js` (reaction, timing, aim jitter, SOFT scale, volleys, `cpuReach`, ...), each level about two of today's levels easier. Measured with `node test/measure-levels.js` (the reference beginner, 1000 rallies a level): today 84, 77, 70, 57, 42, 22, 11, 7, 4% at levels 1–9; aim for about **90+, 86, 84, 77, 70, 57, 42, 22, 11%** (new level *n* ≈ today's *n − 2*; levels 1–2 go below today's level 1). Steps between levels stay about even.
- **Harder levels on top:** **level 10** plays as today's level 8 and **level 11** as today's level 9 (their rows copied exactly). Practice Mode's Expert challenges use them too (S25). *(A FINAL CHALLENGE with the human on 1 in every stat was planned and dropped the same day: the owner found it too hard.)*
- **Wherever a level is chosen** (the 1P level screen, the tournament setup's bot level, `?level=`): levels 1–11. The level screen fits 11 choices (two rows or a smaller step if needed). The default stays level 5, which is now easier than before, which suits newcomers. A saved level keeps its number.
- **2P versus** plays at `DEFAULT_LEVEL`'s pace (`world.js`, `paramsFor`): keep 2P exactly as today (today's level 5 row, now level 7), so 2P doesn't change. A test proves it.
- Update decisions.md's difficulty section (levels 1–11, the new measured numbers) and the difficulty, screens and tournament tests.

**Not in scope:** the physics file, the stats themselves, Practice Mode (S24).

**Done when…** levels 1–9 measure near the targets, 10 and 11 play exactly as today's 8 and 9, 2P plays as before; tests and typecheck pass; 2.22.0 in the corner.

**Starter prompt** (suggested effort: high, retuning nine levels and adding two)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L6, S22). Build S22 as written, version 2.22.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S22 and commit. Ask me before pushing.
```

---

## S23: Stat bars on the characters screens

**Goal:** each card on the characters screens (single match and tournament) shows the character's three stats, so a player can choose by them.

**Agreed with the owner (L4, 2026-12-08, the default):** three bars of 10 pips (filled up to the stat), labelled SPEED / REACH / POWER. S21 already puts each character's stats in `ui.stats` (by id) and on each roster entry's `stats`, with `?stats=` applied.

**In scope**
- Bars (or pips) under each card's name, in the small font, labelled SPEED / REACH / POWER (or as L4 agrees); read from the roster's `stats`.
- They fit both layouts (one row up to four characters, two rows past four; try `?roster=6`) and a phone screen; the "?" card shows none.
- Tests in `test/screens.test.js` for the values drawn and the "?" card.

**Not in scope:** changing the stats (S21), abilities.

**Done when…** the bars show correctly on both characters screens, one and two rows, computer and phone sizes; tests and typecheck pass; 2.23.0 in the corner.

**Starter prompt** (suggested effort: medium, one screen's drawing)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, S23). Build S23 as written, version 2.23.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S23 and commit. Ask me before pushing.
```

---

## CP-L: Play-test 8 and go-live *(you)*

1. Play each character, 1P and 2P, computer and phone. Does each feel different? Is any one clearly best or worst?
2. Play bots of each character at a few levels: do slow or short-reach bots still give a fair game? Are levels 1–9 easier as wanted, and are 10 and 11 still hard enough?
3. The stat bars: readable, and do they match how each one plays?
4. Anything to fix becomes a small fix-up session (S23b …) and this is replayed. When nothing is left: approve the push and check https://roninray.com/hogg-squash/ in a private window.
5. Then phase 2, the newcomers phase: S24 (agreed in L6).

**Starter prompt** (planning-only session; suggested effort: low)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md, the version (js/version.js, package.json) and CLAUDE.md's status line.
Read docs/plan-v4.md and its Session log. My CP-L feedback: <notes>.
If there's something to fix, add a fix-up session and don't tick CP-L. If not, tick CP-L and commit. Ask me before pushing.
```

---

## L6: Agree how the game gets easier for newcomers *(you, planning only; phase 2)* *(done 2026-12-10)*

**Goal:** someone who has never played can pick up the game, understand what to do and win some points in their first few minutes.

**Agreed with the owner (2026-12-10):**
- **Easier bots** (S22, moved ahead of the stat bars): every level gets easier by about the same amount (the owner's call: "I am even struggling to beat the higher level bots and I would be one of the best at this game"). Level 9 ends up about where today's level 7 is; level 1 is easier than today's level 1. **Today's hardest stay on top** (the owner, 2026-12-10): levels 10 and 11 play as today's 8 and 9, and today's level 9 is also an Expert challenge in Practice Mode. (A final challenge with you on 1 in every stat was dropped: too hard.)
- **Practice Mode:** a new item on the title, labelled **PRACTICE MODE**, with practice levels (each practises one skill) and **FIND YOUR LEVEL**. Make room on the title for a sixth item (tighter rows or a smaller font, or move the HOGG SQUASH lettering up). If it really doesn't fit, PRACTICE MODE goes inside 1 PLAYER, and TOURNAMENT moves inside 2 PLAYERS.
- **The white flash, in Practice Mode only:** your character flashes white the whole time the ball is close enough to hit cleanly, so you learn where to stand and when to press.
- **Practice levels** are different challenges for different skills: balls fed to you, the flash, a shorter reach, and so on. **Many challenges, for every standard** (the owner, 2026-12-10: there's a lot for beginners, but decent players "dont have a great way to practice the things they are bad at"): four practice levels, Beginner and Improver (S24), Advanced and Expert (S25), with drills for the hard parts (back corners, drops, length, tight drops, returns, long rallies) up to today's level-9 bot. The draft lists are under S24 and S25.
- **FIND YOUR LEVEL** is a normal game to 11 against a level-5 bot with all-5 stats. How well you do puts you on a practice level, and it suggests a challenge for what you lost most points on (S26).
- **No assists for humans in normal play:** a player who learns on an easier character would struggle when they switch to another one. Instead, **2 players get handicaps** to make it harder on *themselves*, chosen separately: lower your own stats, give the other player a head start, or both. Practice Mode uses the same handicaps as its difficulties.
- **Not wanted:** a first-visit prompt (Practice Mode on the title is enough) and tips after a match (FIND YOUR LEVEL does that job).

---

## S24: Practice Mode, the ball feeder, the white flash and the first challenges

**Goal:** PRACTICE MODE on the title opens a set of challenges, each practising one skill with a goal to reach, grouped into four practice levels: **Beginner, Improver, Advanced, Expert**. Practice Mode is for everyone: beginners learn the basics, and decent players practise the things they're bad at (the owner, 2026-12-10). S24 builds the mode and the Beginner and Improver challenges; S25 adds Advanced and Expert.

**In scope**
- **The title:** add PRACTICE MODE as a sixth item. First try six rows in the menu area (96 px: 16 px rows, a smaller font if needed). If that doesn't read well, move the HOGG SQUASH lettering up in `art/ui/title.aseprite` and re-export `assets/title.png` (show the owner a mockup first). If neither works: PRACTICE MODE inside 1 PLAYER and TOURNAMENT inside 2 PLAYERS (the owner's fallback).
- **The Practice Mode screen:** FIND YOUR LEVEL (S26) at the top, then the four practice levels, each listing its challenges; your character is picked as for 1 PLAYER. Every challenge can be played at any time; a passed one gets a tick, saved in the browser, and your practice level is saved too.
- **The white flash** (Practice Mode only, and only in challenges that use it): the player's sprite is drawn white (or flashes white) while the ball is in their clean reach. Drawing only, no change to the sim.
- **A ball feeder:** challenges with no opponent, where balls are fed to you (a CPU that only feeds, or a ball launched from the front wall), aimed where the challenge needs (gently, to the corners, deep, short, fast).
- **A challenge is data** (its name, opponent or feeder, flash on or off, any stat change, goal, and pass message), so S25 can add more without new screens.
- **Beginner** (draft; the owner reviews at CP-M):
  1. *Run and hit*: balls fed gently, flash on; return 10.
  2. *HARD and SOFT*: fed balls; land HARD shots deep and SOFT shots short.
  3. *Serve*: serve into the box 5 times.
  4. *Angles*: hit early or late to send it across or down the wall.
  5. *First rally*: a level-1 bot, flash on; win a game to 5.
  6. *Shorter reach*: fed balls with your reach lowered; return 10.
- **Improver** (draft):
  1. *No flash*: a level-3 bot with the flash off; win a game to 5.
  2. *Corners*: balls fed to all four corners; return 10 in a row.
  3. *Volleys*: hit 8 balls before they bounce.
  4. *Full game*: a level-5 bot with all-5 stats; win a game to 11.
- A pass shows a short message; a pause menu item quits back to the Practice Mode screen.
- Tests for the menu, the saved ticks and level, the feeder and the flash's in-reach test.

**Not in scope:** the Advanced and Expert challenges (S25), FIND YOUR LEVEL's game (S26), handicaps (S27).

**Done when…** PRACTICE MODE is on the title (or in its fallback place), each Beginner and Improver challenge plays with its goal, the flash shows only where it should, progress is saved; tests and typecheck pass; 2.24.0 in the corner.

**Starter prompt** (suggested effort: high, a new mode with several screens and a ball feeder)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L6, S24). Build S24 as written, version 2.24.0. If the title needs its art changed, show me a mockup first. Update the Session log, decisions.md and CLAUDE.md's status line, tick S24 and commit. Ask me before pushing.
```

---

## S25: Harder practice challenges (Advanced and Expert)

**Goal:** players who are already decent get challenges that drill the hard parts of the game, up to today's hardest bots (the owner: people decent at the game "dont have a great way to practice the things they are bad at").

**In scope**
- **Advanced** (draft; the owner reviews at CP-M):
  1. *Back-corner digs*: balls fed deep into the back corners, off the back glass; return 10.
  2. *Drop chase*: a short ball fed after each deep one; reach 8 of 10.
  3. *Length*: 10 HARD shots in a row landing deep, none out.
  4. *Tight drops*: 8 SOFT drops into the front corners, none in the tin.
  5. *Return of serve*: return 10 serves from a level-9 bot.
  6. *Long rally*: keep a 20-shot rally going against a level-9 bot.
- **Expert** (draft):
  1. *Pressure*: fast feeds, front and back in turn, no flash; return 15.
  2. *Level 10*: beat today's level-8 bot in a game to 11.
  3. *Level 11*: beat today's level-9 bot in a game to 11 (the owner: the old level 9 as a harder challenge).
  4. *Comeback*: start 0–7 down against a level-9 bot and win to 11.
- Each one measured with a strong CPU in the player's place: passable, but not easy. Adjust goals (counts, feed speed) to fit.
- Tests that each challenge's data is valid and its goal counts correctly.

**Done when…** the Advanced and Expert challenges play with their goals; tests and typecheck pass; 2.25.0 in the corner.

**Starter prompt** (suggested effort: medium, new challenges on S24's framework)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L6, S24, S25). Build S25 as written, version 2.25.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S25 and commit. Ask me before pushing.
```

---

## S26: FIND YOUR LEVEL

**Goal:** a quick test game that tells a player which practice level to start on, and what to practise first.

**In scope**
- FIND YOUR LEVEL on the Practice Mode screen: a normal game to 11 against a level-5 bot with all-5 stats, with no flash.
- Afterwards a screen says which practice level suits you (Beginner, Improver, Advanced or Expert) from the points you won, and saves it. Set the thresholds so the reference beginner lands on Beginner and a strong player on Advanced or Expert; check them with the reference player and a strong CPU.
- It also names the challenge to try first, from how you lost most points (missed deep balls, missed drops, tins, outs).
- Tests for the placing and the suggestion.

**Done when…** the test game plays and the placing and suggestion are shown and saved; tests and typecheck pass; 2.26.0 in the corner.

**Starter prompt** (suggested effort: medium, one match type and a placing screen)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L6, S26). Build S26 as written, version 2.26.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S26 and commit. Ask me before pushing.
```

---

## S27: Handicaps for 2 players (and Practice Mode's difficulties)

**Goal:** in 2 PLAYERS, a better player can make the game harder on themselves, so friends of different skill have a fair game.

**In scope**
- On the 2P setup, each player chooses separately: **lower my stats** (0 to 3 steps, each step one point off speed, reach and power, never below 1) and **head start** (the other player starts each game 0 to 3 points up).
- The score panel shows a handicapped player's handicap (a small mark or "−2").
- Practice Mode's difficulties: any challenge can also be played with your stats lowered (Normal, Harder, Hardest), using the same code.
- Stats stay whole numbers (rule 3); handicaps are off by default; tournaments don't use them.
- Tests for the lowered stats, the head start's score and the panel.

**Done when…** both handicaps work in 2P and as Practice Mode's difficulties, shown on the score panel; tests and typecheck pass; 2.27.0 in the corner.

**Starter prompt** (suggested effort: medium, setup rows, a score start and a panel mark)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L6, S27). Build S27 as written, version 2.27.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S27 and commit. Ask me before pushing.
```

---

## S28: SEND FEEDBACK *(the owner's request, 2026-12-11)*

**Goal:** anyone playing can tell the owner what they think, from inside the game, and Claude can list it on request.

**Agreed with the owner (2026-12-11):** a **SEND FEEDBACK** row on the options screen (the title is full; not the pause menu or the result screen); the player **picks a category, then types** in the game (not a Google Form, `mailto:` or GitHub issue); categories **for everything**; messages up to **500 characters**; entries are stored on the **Cloudflare Worker that already serves `public/`, in a D1 database**, read in the Cloudflare dashboard or by asking Claude ("list the feedback": `npx wrangler d1 execute hogg-squash-feedback --remote --command "SELECT ..."`).

**In scope**
- **The categories** (one list, `js/feedback.js`, shared by the game and the Worker): BUG, IDEA, TOO HARD, TOO EASY, CHARACTERS, CONTROLS, PRACTICE MODE, TOURNAMENT, SOUND, HOW IT LOOKS, I LIKE IT!, OTHER.
- **The game:** SEND FEEDBACK above BACK on the options screen (the buttons a little closer together to fit). OK opens an HTML box over the canvas (so typing and phone keyboards work; the bitmap font is not used): the categories as buttons, a text box with a 500-character counter, "Please don't write your name or email.", SEND and CANCEL. While it is open the game ignores keys typed into it; Esc or a pad's B closes it. Sent: "Thanks!" and back to the options. A failed send keeps the text and says so.
- **The Worker** (`src/worker.js`): only `POST /hogg-squash/feedback` runs it (`run_worker_first`); every other path is served from `public/` as before. It checks the JSON (a known category, 1–500 characters after trimming, the version), rejects other sites' pages (Origin), limits each visitor to 3 a minute (Cloudflare's rate-limit binding; the address is not stored) and the whole site to 500 a day, and saves the time, category, version and message. Nothing else is stored.
- **D1:** a database `hogg-squash-feedback` with one table, `feedback` (`migrations/0001_feedback.sql`).
- **Tests:** the shared checks, the Worker with a fake database (saved, bad input, wrong method, other origin, rate limited, daily cap), the options row and the screen flow, keys typed in a text box ignored by the game, the words in the font.

**Not in scope:** a page to read feedback on the site (it would need a login), replies, email alerts.

**Main files:** `js/feedback.js`, `js/ui/feedback.js`, `js/ui/screens.js`, `js/ui/options.js`, `js/input/keyboard.js`, `js/main.js`, `index.html`, `src/worker.js`, `migrations/`, `wrangler.jsonc`, `tsconfig.json`, `test/`.

**Done when…** a message sent from the local game (`npm run dev`) is in the local D1; the remote database and table exist; `npm test` and `npm run typecheck` pass; no console messages; 2.28.0 in the corner. The push deploys the Worker, so check one real send on https://roninray.com/hogg-squash/ afterwards.

**Starter prompt** (suggested effort: medium, a screen, an HTML box and a small Worker script)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, S28). Build S28 as written, version 2.28.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S28 and commit. Ask me before pushing.
```

---

## S28b: CP-M fixes *(the owner's play-test 9 notes, 2026-12-11)*

**Goal:** the four things CP-M's play-test found.

**In scope**
1. **Explain the flash:** before a challenge with the flash starts, a short text says what it means, e.g. "When you flash white, the ball is in reach: hit it now!" (on the wall intro or a card before the first feed; OK or a tap moves on). Shown each time a flash challenge starts; words in the font.
2. **Pressure gets faster as it goes:** the Expert *Pressure* feeds speed up as the run goes on (e.g. a step faster every few balls, from level 9's pace up to about level 11's or a little beyond, capped so a ball can still be reached), back to the start pace when the run resets. Measure with the CPU in the player's place (`test/measure-practice.js`): passable, no longer easy. Only Pressure is asked for.
3. **FIND YOUR LEVEL's placing:** 11–1 should be **Expert**, not Advanced. New scale (a game you win, by the bot's points): **0–1 Expert, 2–3 Advanced, 4–5 Improver**; lost, or 6+, Beginner. Re-run `node test/measure-find.js`, note the new shares in the Session log, move the tests.
4. **A bigger head start:** 2P HEAD START goes up to **5** points (was 3); LOWER MY STATS stays 0–3. The panel strip and words still fit.
- Tests for each (the intro for flash challenges only, the feed speed rising and resetting, the placing table, the head start up to 5).

**Done when…** all four play as written; tests and typecheck pass; no console messages; 2.29.0 in the corner. Then CP-M is replayed.

**Starter prompt** (suggested effort: medium, four small changes, one needing measuring)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, S25, S26, S27, S28b). Build S28b as written, version 2.29.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S28b and commit. Ask me before pushing.
```

---

## CP-M: Play-test 9 and go-live *(you)*

1. Give the game to someone who has never played: FIND YOUR LEVEL, then Practice Mode. Do they understand what to do? Does the flash help? Is level 1 easy for them?
2. Play through the challenges yourself: are the order, goals and practice levels right? Do the Advanced and Expert ones help you practise what you're bad at? Any to add or drop?
3. Does FIND YOUR LEVEL put you and a newcomer in the right place?
4. 2P with handicaps: does a handicap make it fair?
5. Send a message from the title's FEEDBACK on a computer and a phone; ask Claude to list the feedback.
6. Anything to fix becomes a small fix-up session (S28b …) and this is replayed. When nothing is left: approve the push and check https://roninray.com/hogg-squash/ in a private window. Then L5 (abilities).

**Starter prompt** (planning-only session; suggested effort: low)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md, the version (js/version.js, package.json) and CLAUDE.md's status line.
Read docs/plan-v4.md and its Session log. My CP-M feedback: <notes>.
If there's something to fix, add a fix-up session and don't tick CP-M. If not, tick CP-M and commit. Ask me before pushing.
```

---

## L5: Agree each character's ability *(phase 3, written at CP-M)* *(done 2026-12-12)*

**Goal:** one ability per character, agreed well enough to write the build sessions (S29 on, versions 2.30.0 on) and any art (A…) or sound lines they need.

**Agreed with the owner (2026-12-12):**
- **Called "ABILITY" everywhere:** no names of their own. On the characters screens, by the stat bars: ABILITY and one line saying what it does.
- **Mr. Alvarado (5 / 3 / 7): the throw** (makes up for his reach of 3). With his meter full, he presses the ability key **at the moment** a ball is passing out of his reach (not armed beforehand): he throws it back with a normal-power return, and the meter empties. Pressed when no ball is out of reach, nothing happens and the meter stays full. Line: "Press it as a ball gets past you: he throws it back."
- **Mr. Canales (5 / 5 / 5): levels up when he loses a point** *(passive, no meter, no key).* In a game to 9 or 11, each point he loses adds 1 to one random stat. In a game to 5 or 7, each point he loses adds 2: either +1 to two different stats or +2 to one (random). A stat stops at 10 (a full stat isn't picked; with all three at 10 nothing changes). **Back to 5 / 5 / 5 at the start of each game.** The random picks come from the match's seeded random numbers, so replays and tests stay deterministic. Line: "Every point he loses makes him stronger."
- **Mr. Sells (3 / 7 / 5): encore.** With his meter full, the ability key gives his **next 3 shots** extra speed, each faster than the one before (default +10%, +20%, +30% of the shot's power), and each ricochets **off one extra wall** before it can be played (an extra side-wall bounce on its way back). The extra bounce is done in the sim around the physics core, never in `squash-physics.js`; S30 settles exactly how and measures it. Line: "His next 3 shots speed up and bounce off an extra wall."
- **Coach Zain (7 / 5 / 3): timeout.** With his meter full, the ability key slows **the ball to half speed for 2 seconds**; the players move as normal, so his speed of 7 gets him there. Done with a whole-number frame step for the ball (it moves every other frame, or half its step), so nothing turns into floats. Line: "Slows the ball down for 2 seconds."
- **The meter** (Alvarado, Sells, Zain): a bar under the score panel, **20 pips, one for each hit you make** (about 3 long rallies to fill), kept between points, empties on use, **reset to empty at the start of each game**. It flashes when full. Mr. Canales has no meter; his panel shows his current stats instead (three small pips bars).
- **The ability key:** **P1 `H`** (beside F and G), **P2 Numpad Enter** (the "Laptop keys for P2" button puts it on `;`), **pads Y / Triangle**, **touch: a third round button above HARD and SOFT** (shown only for a character with an active ability). Remappable on the options screen; the key test shows it. Input gains a seventh action, `ability`.
- **Bots use them, by level:** never at levels 1–2; sometimes at 3–7 (a chance each time it would help); at 8–11 as soon as it helps (Alvarado: a ball it can't reach; Sells: a point it's attacking; Zain: a ball it's late for).
- **ABILITIES ON / OFF:** a row on the 1P and 2P match setup and the tournament setup (default **ON**), and on Practice Mode's screen (default **OFF** in the challenges); always OFF in FIND YOUR LEVEL. Saved with the other settings. OFF plays exactly as 2.29.0; a test proves it.
- **Practice Mode gets four ability challenges**, one per character (that character picked for you, abilities on): e.g. Alvarado: save 3 balls with the throw; Canales: come back from 0–5 down in a game to 7; Sells: win 3 points with encore; Zain: reach 3 drops with the timeout. They go on the Improver level (S32 settles the goals and measures them).
- **Art: effects drawn in code** (Zain's slow-mo tint and a clock, Sells's ball trail and a note symbol, Canales's "+1 SPEED" pop-up, Alvarado's throw arc), **plus new sheet frames from SpriteCook** (Alvarado's throw pose; Sells's trombone blast; Zain's "T" timeout sign; Canales's arms-up level-up), and **mockups first** (A20) before the frames are made (A21).
- **Sound:** nothing new for now (the owner didn't pick it); the effects use the existing sounds. A sound line can be added after CP-N.
- **Balance** is judged in play at CP-N; S31 measures each character against the others with abilities on (CPU against CPU, as S21 did) and notes the shares.

**A20's picks (2026-12-13, the owner's calls; `art/mockups/a20/index.html`, served from the repo root):**
- **The meter is option B: one thin bar** in a dark strip under the score panel (66 × 22, where the handicap strip goes; the FIRST TO panel moves down under it), ABILITY above the bar; when full, **READY! (H)** (the side's key) flashing red and white. Option A (20 pips in two rows) was not picked.
- **Mr. Canales** has a strip instead: ABILITY over three small bars (SPD, RCH, PWR), white up to 5 and red for this game's gains; **"+1 SPEED"** (the stat gained, in the large red font) rises over his head when he loses a point.
- **Coach Zain's timeout:** a light blue-grey tint over the court, a clock over the front wall counting the 2 seconds down, **TIMEOUT** on the wall, and the ball trailing faded copies of itself.
- **Mr. Sells's encore:** notes float up from his trombone when he uses it; a red trail behind each encore shot; his strip says **ENCORE n/3** with three notes, the used ones grey.
- **Mr. Alvarado's throw:** a red dotted arc from the ball to the front wall, with **no words on the wall** (THROW! was dropped, the owner's call, 2026-12-13).
- **The characters screens:** ABILITY in red under the big stat bars, its line under it in grey, two rows. **Touch:** a round ABILITY button above HARD and SOFT, red when the meter is full (dark red otherwise), hidden for Mr. Canales.
- **A21's poses as planned:** Mr. Alvarado's throw, Mr. Sells's trombone blast, Coach Zain's "T" sign, Mr. Canales's arms-up.
- (The words on the wall are the effects' only names; the characters screens still say just ABILITY.)

**Lines:** A20 (mockups), S29 (the framework and Mr. Canales), S30 (the three active abilities, effects in code), S31 (bots), A21 (sheet frames), S32 (practice challenges and the frames in the game), CP-N.

**Starter prompt** (planning-only session; suggested effort: low, an interview and plan edits)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md and CLAUDE.md's status line.
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L4, L5). Interview me about each character's ability, starting from L5's ideas and its list of things to settle. Write what's agreed into L5, add the build sessions (S29 on, versions 2.30.0 on), any art or sound lines and a CP-N checkpoint, each with a starter prompt, update the Session log, decisions.md and CLAUDE.md's status line, tick L5 and commit. Ask me before pushing.
```

---

## A20: Ability mockups *(art, no version change)* *(done 2026-12-13; picks in L5)*

**Goal:** the owner sees how the abilities look before any code or frames.

**In scope:** mockups (PNG, 640×360, in the game's style, not committed to `public/`) of: the score panel with the meter (empty, part-full, full and flashing) and Mr. Canales's stat pips instead; the characters screen with ABILITY and its line under the big stat bars; each effect on the court (Zain's slow-mo tint and clock, Sells's trail and note, Canales's "+1 SPEED" pop-up, Alvarado's throw arc); the touch ability button. Rough sketches of the four new poses for A21. The owner picks; what's picked goes into L5 and decisions.md.

**Starter prompt** (suggested effort: medium, mockups and the owner's picks)
```text
Read CLAUDE.md, docs/decisions.md, docs/art-style-guide.md and docs/plan-v4.md (L5, A20). Make A20's mockups and show them to me; write what I pick into L5 and decisions.md, update the Session log, tick A20 and commit. Ask me before pushing.
```

---

## S29: The ability framework and Mr. Canales *(2.30.0)*

**Goal:** everything abilities share, with the one passive ability working.

**In scope**
1. `ability` in `assets/characters.json` for each character (kind, the line for the characters screen) and `js/sim/abilities.js`.
2. The seventh input action, `ability`: P1 `H`, P2 Numpad Enter (laptop keys `;`), pads Y / Triangle, touch button (only for an active ability); remappable, in the key test; `docs/controls.md` updated.
3. The meter in the sim (20 pips, a pip a hit, kept between points, reset each game, empties on use) and under the score panel (flashing when full); Mr. Canales's stat pips instead of a meter.
4. **Mr. Canales's ability** as L5 says, with seeded random picks.
5. ABILITIES ON / OFF on the 1P and 2P match setup, the tournament setup and Practice Mode (defaults as L5), saved; FIND YOUR LEVEL always off. Pressing the key with the active abilities not built yet does nothing.
6. ABILITY and its line on the characters screens.
- Tests: OFF and every bot-free match without the key play exactly as 2.29.0; the meter's fill, keep, reset; Canales's gains (to 9/11 and to 5/7, the cap, the reset, deterministic); the key mapping and remap; the words in the font.

**Done when…** as above; tests and typecheck pass; no console messages; 2.30.0 in the corner.

**Starter prompt** (suggested effort: high, a new input action, a sim module and several screens)
```text
Read CLAUDE.md, docs/decisions.md, docs/controls.md and docs/plan-v4.md (rules, L5, A20, S29). Build S29 as written, version 2.30.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S29 and commit. Ask me before pushing.
```

---

## S30: The three active abilities *(2.31.0)*

**Goal:** Mr. Alvarado's throw, Mr. Sells's encore and Coach Zain's timeout, for human players, with their effects drawn in code (as A20 picked).

**In scope**
1. **Throw:** pressed with a full meter while a ball is passing out of his reach (the window: from leaving his hit zone until it would be his lost point); a normal-power return from where the ball is; otherwise nothing and the meter stays full.
2. **Encore:** the next 3 shots +10% / +20% / +30% power (whole-number percentages) and one extra wall bounce each, done around the physics core (`squash-physics.js` untouched; its tests pass); measure how often encore shots are returned (CPU at levels 5 and 9) and note it.
3. **Timeout:** the ball at half speed for 2 seconds (about 115 frames), whole numbers only; the opponent's ball too if it's in play.
4. The effects (A20's picks), using existing sounds.
- Tests: each ability does what L5 says and only then; the meter empties; determinism (a replay with abilities matches); OFF unchanged.

**Done when…** all three play as written; tests and typecheck pass; no console messages; 2.31.0 in the corner.

**Starter prompt** (suggested effort: high, three new rules in the sim, one needing measuring)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, L5, A20, S29, S30). Build S30 as written, version 2.31.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S30 and commit. Ask me before pushing.
```

---

## S31: Bots use abilities *(2.32.0)*

**Goal:** bots use their character's ability as L5 says, by level.

**In scope:** never at 1–2, a chance when it helps at 3–7, as soon as it helps at 8–11 (seeded, deterministic); in single matches, tournaments (a skipped match plays them too) and bot drills. **Measure** (CPU against CPU, levels 1, 5 and 9, abilities on): each character against each other and against the same character with abilities off; note the shares in the Session log for CP-N.
- Tests: no use at 1–2; use at 8–11 when it helps; skip = watch with abilities.

**Done when…** as above; tests and typecheck pass; 2.32.0 in the corner.

**Starter prompt** (suggested effort: high, CPU decisions and measuring)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, L5, S29, S30, S31). Build S31 as written, version 2.32.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S31 and commit. Ask me before pushing.
```

---

## A21: Ability poses on the sheets *(art, SpriteCook, no version change)*

**Goal:** the four new poses from A20's sketches: Mr. Alvarado's throw, Mr. Sells's trombone blast, Coach Zain's "T" timeout sign, Mr. Canales's arms-up level-up; on each character's sheet, in the same size, palette and pipeline as A14–A19 (SpriteCook, then cleaned up), with their frame names in `assets/characters.json`. The owner approves each.

**Starter prompt** (suggested effort: medium, generation and clean-up of four poses)
```text
Read CLAUDE.md, docs/decisions.md, docs/art-style-guide.md, art/spritecook-manifest.md and docs/plan-v4.md (L5, A20, A21). Make A21's four poses, show me each, add them to the sheets and the manifest, update the Session log, tick A21 and commit. Ask me before pushing.
```

---

## S32: Ability challenges and the new poses *(2.33.0)*

**Goal:** Practice Mode's four ability challenges, and A21's poses in play.

**In scope:** the four challenges on the Improver level, as L5 lists (goals settled and measured with `test/measure-practice.js`), with that character picked and abilities on; each pose shown when its ability fires (a character without the frame keeps its normal one).
- Tests: the challenges' goals; the poses picked at the right moment; a missing frame falls back.

**Done when…** as above; tests and typecheck pass; no console messages; 2.33.0 in the corner.

**Starter prompt** (suggested effort: medium, challenges on S24's framework and frame hooks)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, L5, A21, S32). Build S32 as written, version 2.33.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S32 and commit. Ask me before pushing.
```

---

## CP-N: Play-test 10 and go-live *(you)*

1. Play each character with abilities on, 1P and 2P, computer and phone: is the key easy to reach, the meter clear, each ability fun? Is any character now clearly best or worst?
2. Play bots at low and high levels: do they use abilities fairly?
3. Abilities OFF: does it play as before? The four practice challenges: do they teach each ability?
4. Do you want a sound for each ability (an ElevenLabs line)?
5. Anything to fix becomes a small fix-up session (S32b …) and this is replayed. When nothing is left: approve the push and check https://roninray.com/hogg-squash/ in a private window.

**Starter prompt** (planning-only session; suggested effort: low)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md, the version (js/version.js, package.json) and CLAUDE.md's status line.
Read docs/plan-v4.md and its Session log. My CP-N feedback: <notes>.
If there's something to fix, add a fix-up session and don't tick CP-N. If not, tick CP-N and commit. Ask me before pushing.
```

---

## Session log

- 2026-12-08, plan written after CP-K (v3 released as 2.20.0). The owner's calls: stats first and abilities later, three stats (speed, reach, power) from 1 to 10 with noticeable differences, the CPU uses them, stat bars on the characters screens.
  - **Next:** L4 (agree each character's stats).
- 2026-12-08, the owner gave each character's stats (before L4): Mr. Alvarado 5 / 3 / 7, Coach Zain 7 / 5 / 3, Mr. Sells 3 / 7 / 5, Mr. Canales 5 / 5 / 5 (speed / reach / power). Written into L4's table and S21.
  - **Next:** L4 for what's left (the stat bars' look, `?stats=`), or fold those into S21 / S22 with their defaults.
- 2026-12-08, **L4 ticked** with its defaults (the owner's call): three stat bars of 10 pips for S22, and the `?stats=` dev hook in S21.
- 2026-12-08, **S21 built (2.21.0).** Each character's speed, reach and power come from `assets/characters.json` (`stats`; the agreed numbers), for humans and bots, in single matches and tournaments (a skipped match plays with them too, so it ends as a watched one would).
  - **How each stat works** (`js/sim/stats.js`: a stat is a whole-number percentage, 5 → 100, 5% a point): **speed** scales the run speed (a 16.16 whole number at every stat; 3 runs 2.25 units a frame across, 7 runs 2.75); **reach** scales every hit zone's shares (front, behind, forehand, backhand and the dive's extra width; the CPU's `cpuReach` on top; the 2.4 m top limit stays); **power** scales the shot entry's depth power, sideways speed and lift together (whole numbers, rounded, as a cramped shot does), which is what a bigger `powerMult` and `latMult` would do (the height speed stays). The physics file is untouched.
  - **Decided here:** a front-court SOFT drop is the same capped drop for everyone (the arcade's row is capped whatever the power), so power doesn't push drops past the short line; the serve is aimed as before for everyone.
  - **The CPU** plays with its character's stats on top of its level and plans with them: it times its runs at its own speed (`runFrames`, `moveToward`) and stands `SIDE_OFFSET` × its reach from the contact.
  - **`?stats=<id>:s,r,p`** (several joined by `;`) tries values in the browser, never saved; a bad part warns and is left out. A bad `stats` in the roster warns and that stat is 5.
  - **Measured** (CPU against CPU, level 5, a few thousand rallies): 2 points of one stat (others at 5) wins about 42% (3) or 55–57% (7) of rallies against all 5s, with no more tins or outs from power. The four characters against each other: 46–56% at level 5, 48–57% at level 1; at level 9 Mr. Sells (the slowest) is the weakest, 40–43% against the others. For CP-L to judge in play.
  - **Tests:** `test/stats.test.js` (all 5 = 2.20.0's matches hit for hit, recorded before the change; each stat moves only what it should; the slow CPU still rallies; skip = watch with stats) and two in `test/roster.test.js`. Checked in the browser: the stats reach the match from the characters screen (Mr. Sells ran 2.25 a frame, a Coach Zain bot 2.75), `?stats=` and its warning, 2.21.0 in the corner, no other console messages.
  - **Next:** S22 (the stat bars).
- 2026-12-09, **S21b (2.21.1), the owner's request** after asking how often a high-power player hits it over the back glass. Measured first (CPU against CPU, about 2,500 points each): never at levels 1–5 for power 7, but at level 9 a power-7 bot lost 2.4% of its points over the back glass and a power-10 one 9.7% (power 5: 0.3%). Every one was a HARD shot from the front court (overheads #8 and the high drives #1 and #3) flying back off the front wall over the glass on the full. The beginner-like reference player never did it.
  - **The change:** above 5, a shot keeps only half of power's extra lift (`liftPct` in `js/sim/player.js`: 105% of the lift at power 7, 112.5% at 10, against 110% and 125% of the depth power), so the harder hitter's ball leaves lower: its height speed is 95% of 5's at power 7 and 90% at 10. Power 5 and below are unchanged (all 5s still replay 2.20.0 exactly).
  - **Tried and measured:** keeping the lift at the arcade's for high power (no glass outs at all, but tins rose from 5.2% to 8.0% of points for a level-9 power-7 bot and power got too strong: 59–63% of rallies won at power 7); lowering it more (tins 12–24%); and lowering low power's shots too, which sent their slower, higher shots out (power 3 lost 18% of points out at level 5). Half the extra was the best balance.
  - **Now:** a level-9 power-7 bot loses 0.6% of its points over the glass (was 2.4%) and power 10 1.1% (was 9.7%); at level 5, none. Tins rose a little (level 9, power 7: 5.2% → 7.2% of points; level 5: 1.7% → 1.9%), and power is a little stronger: a power-7 bot wins 57% of rallies against all 5s at level 5 (was 54%), 61% at level 9 (was 58%). The four characters against each other: 47–54% at level 5; at level 9 Mr. Alvarado now edges Coach Zain (53%, was 44%) and Mr. Sells is still the weakest (40–43%). For CP-L to judge in play.
  - **Tests:** the power test in `test/stats.test.js` now checks the lower height speed above 5 and the same one below it. Tests, typecheck and the page (2.21.1, no console messages) checked.
  - **Next:** S22 (the stat bars).
- 2026-12-09, **S21b tuned (2.21.2), the owner's request:** "barely more than the last percent lost over the glass", a little more even. The share of power's extra lift kept above 5 went from a half to **0.65** (`LIFT_SHARE` 13/20 in `js/sim/player.js`; measured 0.5, 0.6, 0.65, 0.7 and 0.75): a power-7 shot's height speed is now 97% of 5's (power 10: 93%).
  - **Now** (CPU against CPU, about 2,500 points each): a level-9 power-7 bot loses **1.0%** of its points over the back glass (2.21.1: 0.6%; before S21b: 2.4%), and power 10 2.8% (9.7% before S21b); none at level 5. Tins: 6.7% at level 9 (2.21.1: 7.2%), 1.8% at level 5. A power-7 bot wins 58.7% of rallies against all 5s at level 9 (2.21.1: 60.9%; before S21b: 58.1%). The four characters against each other: 46–53% at level 5; at level 9 Mr. Alvarado and Coach Zain are about even (52% / 49%), and Mr. Sells is still the weakest (40–43%).
  - Tests, typecheck and the page (2.21.2, no console messages) checked.
  - **Next:** S22 (the stat bars).
- 2026-12-09, **S21b tuned again (2.21.3), the owner's request:** "just more than before the change" (2.21.1's 0.6%; 1.0% was too much more). Measured again over 800 matches each (level 9, power 7) to tell small differences apart: share 0.5 (2.21.1) 0.63% of points lost over the back glass, 0.55 0.70%, 0.6 0.96%, 0.62 1.13%, 0.65 0.89%, 1 (before S21b) 2.74%. **`LIFT_SHARE` is now 11/20 = 0.55:** a power-7 shot's height speed is 96% of 5's (power 10: 91%).
  - **Now:** level 9, power 7: 0.70% over the glass, tins 7.1%, 59.1% of rallies won against all 5s; power 10: 1.7%; level 5, power 7: 0.03%. The four characters against each other: 47–53% at level 5; at level 9 Mr. Alvarado 54–58%, Mr. Sells 41–43%.
  - **Which shots:** the lowering applies to every shot a player with power above 5 plays, HARD and SOFT (the capped front-court drops apart). Every back-glass out measured was a HARD shot (none SOFT).
  - Tests, typecheck and the page (2.21.3, no console messages) checked.
  - **Next:** S22 (the stat bars).
- 2026-12-09, the owner: **2.21.1 was the right reference** for S21b's tuning, so 2.21.3 stays. **The game should get easier for newcomers** (the owner's call): added as phase 2, after the stats are released (CP-L) and before abilities (now phase 3), with L6 (an interview, starting from six ideas: practice, a hitting hint, assists for humans, an easier start for bots, a first-visit prompt, tips after a match) to write its sessions from S23.
  - **Next:** S22 (the stat bars), then CP-L, then L6.
- 2026-12-10, **L6 (the owner's answers):** newcomers get **PRACTICE MODE** on the title (room made for a sixth item; if it can't fit, inside 1 PLAYER with TOURNAMENT moved inside 2 PLAYERS), with practice levels for different skills (balls fed, the flash, a shorter reach, ...), your character **flashing white while the ball is in clean reach** (Practice Mode only), and **FIND YOUR LEVEL** (a game to 11 against a level-5 bot with all-5 stats that places you on a practice level). **Every bot level gets easier** by about the same amount ("I am even struggling to beat the higher level bots"). No assists for humans in normal play (switching characters would be hard after an easier one); instead **2-player handicaps**, chosen separately (lower your own stats, give a head start), also used as Practice Mode's difficulties. Not wanted: a first-visit prompt, tips after a match. Sessions S23 (easier bots), S24 (Practice Mode), S25 (FIND YOUR LEVEL), S26 (handicaps) and CP-M written; L6 ticked.
  - **Next:** S22 (the stat bars), then CP-L, then S23.
- 2026-12-10, the owner: **the easier bots go first**, before the stat bars, and **keep today's hardest levels** as harder difficulties ("I just want more that are challenging and keeping the simpler ones"), with a final challenge. Renumbered so versions keep going up: **S22** is now the easier bots (levels 1–9 about two levels easier; levels 10 and 11 as today's 8 and 9; FINAL CHALLENGE, today's level 9 with you on 1 in every stat; 2P unchanged), **S23** the stat bars, and CP-L (2.23.0) play-tests both. The newcomers phase is S24–S26 and CP-M.
  - **Next:** S22 (easier bots), then S23 (the stat bars), then CP-L.
- 2026-12-10, the owner: **no FINAL CHALLENGE** with the human on 1 in every stat (too hard); today's level 9 is meant as a harder challenge **in Practice Mode**, and can stay in the game too (levels 10 and 11 stay). **Practice Mode needs many challenges for decent players** to practise what they're bad at, not just beginners. So: four practice levels (Beginner, Improver, Advanced, Expert); S24 builds the mode with the Beginner and Improver challenges, a new **S25** adds Advanced and Expert (back-corner digs, drop chase, length, tight drops, return of serve, long rally, pressure feeds, beat levels 10 and 11, comeback); FIND YOUR LEVEL is now S26 (it also suggests a challenge), handicaps S27, CP-M 2.27.0.
  - **Next:** S22 (easier bots), then S23 (the stat bars), then CP-L.
- 2026-12-10, **S22 built (2.22.0): easier bots, the hard ones kept on top.** Every row of `LEVEL_TABLE` (`js/sim/difficulty.js`) moved two levels up, copied exactly: **levels 3–11 are 2.21's levels 1–9**, so 10 and 11 play as today's 8 and 9, and today's level 5 (the CP-B pace) is now level 7. **Levels 1 and 2 are new rows** below today's level 1: a slower game (speed 244 and 250, gravity 0x1ce0 and 0x1d50, carrying on down in the same steps; power 15 and bounce +1 kept from today's level 1, since a lower power and a livelier bounce measured *harder*: the CPU reached the slower balls) and a slower, clumsier CPU (reaction 44 and 38 frames, error step 28 and 26, timing ±5 and ±4, SOFT scale 0.2 and 0.25, reach 94% and 94.5%; no shot sense, aim jitter or volleys).
  - **Measured** (`node test/measure-levels.js`, the reference beginner, 1000 rallies a level): **93, 88, 84, 78, 68, 54, 39, 23, 11, 8, 5%** at levels 1–11 (targets 90+, 86, 84, 77, 70, 57, 42, 22, 11 at 1–9; before S22, measured at the start of this session: 84, 78, 68, 54, 39, 23, 11, 8, 5 at 1–9). Levels 3–11 are today's numbers by construction; tried for the new rows: speed alone (no change, 84.7%), a weaker CPU at speed 250 (87.5–91.4%), and power 14 with bounce +2 (89.2%, harder than power 15).
  - **2P is unchanged:** `paramsFor` plays `VERSUS_LEVEL` (7, the row 2P played as level 5), and so do a world with no params (`defaultParams`) and a tournament match between two humans. The default level stays **5** (now today's level 3, easier); the tournament's bot level default too. A saved tournament keeps its level number.
  - **Where a level is chosen:** the 1P level screen fits 1–11 in one row by drawing the numbers 10 px apart (14 before; 292 px with the cursors, of the menu area's 306). Its notes: 1 the slowest and gentlest, 2–6 slower and easier, 7 "the normal pace" (2P's), 8–9 faster and sharper, 10 "an extra challenge: fast, with a sharp CPU", 11 the fastest and toughest. The tournament setup's BOT LEVEL and `?level=` take 1–11.
  - **Tests:** `test/difficulty.test.js` (11 levels, levels 3–11 equal to 2.21's table column by column, 2P at the CP-B pace at every chosen level, the reference player's shares at 1, 5, 7, 9 and 11, rallies longer in groups 1–2 < 3–5 < 6–8 < 9–11); `test/stats.test.js`'s 2.20.0 matches replay hit for hit at their new numbers (1, 5, 9, 7 → 3, 7, 11, 9); `test/cpu.test.js` and `test/tournament.test.js` moved to the same rows' new numbers; `test/screens.test.js` checks the row's width and the notes. Tests and typecheck pass; checked in the browser: the level screen (1–11, the notes for 10 and 11), `?level=11` ("CPU level 11" in the margin), the tournament's BOT LEVEL up to 11, 2.22.0 in the corner, no console messages.
  - **Next:** S23 (the stat bars), then CP-L.
- 2026-12-10, **S23 built (2.23.0): the stat bars.** Three bars of 10 pips, filled up to each stat (speed, reach, power), drawn by the new `js/ui/statbars.js` (`statPips` works out the pips apart from the drawing, for the tests).
  - **On every card** of the characters screen, small, under the name. **Decided here:** they have no words on the cards, since a 60 px card has no room for SPEED / REACH / POWER beside 10 pips (the small font's words are 29 px each); instead **each side's choice shows the big bars with the words** under its figure (P1's in red, P2's or the CPU's in white), and the note at the bottom, which still said "Everyone plays the same: you only choose how you look", now says "Each player has their own SPEED, REACH and POWER". The "?" card has none, and neither has a side while "?" is chosen.
  - **Layout:** each card is 13 px taller; the one row (up to four characters) starts 12 px higher (top 80, was 92) so it ends above the big figures' names, and the two rows (five or more characters) start at 56 and 184 (were 60 and 178), with the note moved down to fit under them. Past ten cards the pips get narrower to stay inside the card.
  - **The tournament's characters screen** (a list, not cards) shows the selected slot's character's big bars between its slot label and its figure (a human's in red, a bot's in white); under the figure, RANDOM BOTS and START leave no room.
  - **Tests** (`test/screens.test.js`): the pips filled for every stat from 1 to 10 and inside the room given (narrow cards too); every card's bars with the right values in one row and two (4, 6 and 9 characters), the "?" card none; each side's big bars and none for "?"; the tournament screen's bars for a human and a bot; the words fit; the S19 layout tests moved to the new card size. Tests and typecheck pass. Checked in the browser: both characters screens, one row and two (`?roster=9`), a phone held sideways (812 × 375), 2.23.0 in the corner, no console messages.
  - **Next:** CP-L (play-test 8: the stats, the bot levels and the bars).
- 2026-12-10, CP-L: **play-test 8 found nothing to fix; the stats, the easier bot levels and the stat bars are released as 2.23.0.** CP-L is ticked; the push and the check at https://roninray.com/hogg-squash/ wait for the owner's go-ahead.
  - **Next:** S24 (PRACTICE MODE), the newcomers phase.
- 2026-12-10, **S24 built (2.24.0): Practice Mode, the ball feeder, the white flash and the Beginner and Improver challenges.**
  - **The title (the owner's call):** six rows at 16 px were tried and read cramped; a mockup of the HOGG SQUASH lettering moved up 8 px (and one of the 16 px rows) was shown and turned down, so **the fallback**: the title has four items (1 PLAYER, 2 PLAYERS, OPTIONS, GO TO HOME, 24 px apart again), 1 PLAYER opens **MATCH / PRACTICE MODE** and 2 PLAYERS **MATCH / TOURNAMENT** (`js/ui/modes.js`, drawn in the title's menu area under a heading and a note). The title art is unchanged. With touch, 2 PLAYERS opens with its MATCH faded and TOURNAMENT ready. Back from the setup or the bracket returns to the 2 PLAYERS menu on TOURNAMENT.
  - **The Practice Mode screen** (`js/ui/practice.js`): FIND YOUR LEVEL faded at the top ("Coming soon"), the four practice levels as tabs, the challenges with tick boxes (a white tick on red, drawn: the font has no tick), what the selected one asks, and its setup line. Opens on your level's first challenge without a tick. Taps work on the tabs and the rows.
  - **The challenges** are data (`js/sim/practice.js`): Beginner: Run and hit (10 gentle feeds), HARD and SOFT (4 HARD deep and 4 SOFT short), Serve (5 into a target box), Angles (3 across and 3 down the wall), First rally (beat a level-1 bot to 5), Shorter reach (reach −3, return 10); all with the flash, the drills at level 3's pace. Improver, no flash: No flash (a level-3 bot to 5), Corners (all four corners, 10 in a row, level 5's pace), Volleys (8 before the bounce), Full game (a level-5 bot on 5s, to 11).
  - **The ball feeder:** a drill is its own world (`makeDrillWorld`, `stepDrill` in place of `stepWorld`): balls leave the front wall towards each spot, their speeds solved with the physics (`feedBall`: depth by search, across by bisection, never off the back glass), and play out under the rally rules; each is judged (`judge`), counted towards the goal, and its verdict shown on the wall. **Decided here:** the serve drill uses **target boxes** (a serve can't fault in this game, so "into the box" alone would always pass); `world.js`'s `setupServe`, `stepServe` and `turnOf` are exported for it.
  - **The white flash:** `inCleanReach` (`js/sim/player.js`; the press's reach test moved into `pressContact` so both use the same code, behaviour unchanged, the golden tests agree) and a white silhouette of the sprite (`whiteAtlas`), flickering, only in challenges with the flash.
  - **The HUD** for drills (`drawDrillHud`): the challenge and its count in the left margin, PRACTICE and the level in the right, BALL FEEDER and its pace at the foot, each verdict on the wall for 1.2 s, PASSED! at the end, the serve target on the floor.
  - **Saved:** the ticks and your practice level (`hogg-squash.practice`) when a challenge is first passed; your level moves up when its list is complete.
  - **Measured** (`node test/measure-practice.js`, the CPU in the player's place at levels 3, 7, 11): every feed lands within about a unit of its spot; Run and hit and Shorter reach pass in 10; Corners in 10–15 (85–100% returned); HARD and SOFT's two kinds both work for levels 3 and 7; Angles mostly down the wall for the CPU; Volleys only for the volleying CPU. Every serve target can be reached from the box.
  - **Tests:** the new `test/practice.test.js` (the challenge data, stat changes, every feed landing on its spot, the serve targets, every verdict and the "in a row" reset, a drill played to PASSED by the CPU, the flash on exactly when a press is clean and a press there really is clean, the serve drill, the ticks and level saved and loaded, the menus, the drill and pause flow, the result's items and messages, the words in the font); `test/screens.test.js`, `test/touch.test.js` and `test/audio.test.js` moved to the four-item title. Tests and typecheck pass. Checked in the browser: the 1 PLAYER and 2 PLAYERS menus, the Practice Mode screen, a feed drill (the feed, a verdict, the flash, PASSED!, the result and its tick saved), the serve drill's target, the pause menu, First rally (level 1, to 5), touch's 2 PLAYERS menu, 2.24.0 in the corner, no console messages.
  - **Next:** S25 (the Advanced and Expert challenges).
- 2026-12-10, **S25 built (2.25.0): the Advanced and Expert challenges**, on S24's framework (`js/sim/practice.js`), so every practice level now has its list and your level moves up through all four.
  - **Advanced** (no flash): *Back corners* (balls deep into the back corners at level-9 pace, coming off the back glass; 10 in a row), *Drop chase* (deep, short, deep, short at level-9 pace; 8 of 10, a new set of 10 when a set ends short), *Length* (10 HARD shots in a row landing behind the short line, at level 7's pace; a short, SOFT or lost one starts again), *Tight drops* (8 SOFT drops landing in front of the short line and outside the service boxes' inner line, at level 7's pace; a tin starts again), *Return of serve* (a level-9 bot on 5s serves every point, right box then left; return 10 in a row) and *Long rally* (a level-9 bot on 5s serves; one rally of 20 shots, both players' and the serve, counted as each reaches the front wall; it passes the moment one does). **Expert:** *Pressure* (fast, low feeds front and back in turn at level-9 pace; 15 in a row), *Level 10* and *Level 11* (beat that bot on 5s to 11) and *Comeback* (a level-9 bot on 5s, to 11, starting 0–7 down, you serving).
  - **New in the framework:** goals `length`, `drops`, `rally` and `returns` with `outOf` (sets); a match challenge's `start` score (`applyStart`); and **bot drills**, kinds `receive` and `rally`: a drill world with the bot on court (its CPU made by `main.js` for slot 1, both players drawn, "CPU level 9" where the feeder's line goes, both sides on the characters screen), serving each point with the world's own serve and playing the rally under the rally rules, with no score kept.
  - **Decided here (measured):** *Length* counts a landing **behind the short line**, not behind the service boxes as first tried: a shot's depth comes from where you stand and your timing, and behind the boxes even a steady CPU with square aim (level 11, no jitter) landed 0% of HARD returns from the feeds tried (120–133 at best); behind the short line it lands 100%, a jittery level-7 CPU about 60%. Back corners, Return of serve and Pressure became **"in a row"** (the plan said "return 10 / 15"), and Back corners and Drop chase went up to level 9's pace, because the CPU in the player's place, a perfect mover, returned 97–100% of those balls. Tight drops' feeds come from the middle (±40, 115), so the drop has to go out to the side wall (a level-7 or 11 CPU lands 60–66% tight).
  - **Measured** (`node test/measure-practice.js 100 7,9,11 20`, the CPU in the player's place at levels 7, 9, 11): Back corners 89–100% returned, passed after 10–19; Drop chase 97–100%, 8; Length (HARD) 73% / 53% / 10% deep at 7 / 9 / 11 (the level-11 CPU aims wide), passed at 7; Tight drops (SOFT) 59–66% tight, 12–13; Pressure 93–99%, 15–26; Return of serve 98–100%; Long rally: 15%, 32%, 35% of rallies reached 20; Level 10 won 0, 1, 20 of 20; Level 11 0, 0, 11 of 20; Comeback 0, 0, 16 of 20. The CPU never misjudges a ball's path, so the drills that are about movement read easier for it than for a person: for CP-M to judge in play.
  - **Tests** (`test/practice.test.js`): the Advanced and Expert lists, kinds and goals; Back corners' feeds coming off the glass; the new verdicts (length in a row, tight drops and the tin, sets of 10, a rally's shots) and their margin lines; the level moving up to Advanced and Expert; Return of serve played to PASSED by a strong CPU (the bot's serves, right then left, no score) and Long rally (a shorter goal: passes on the shot that reaches it); Comeback's 0–7 and a win ticking it; a bot drill's characters screen (both sides, the CPU rolls); the setup lines and wall intros; the new words in the font. Tests (250) and typecheck pass. Checked in the browser: the Advanced and Expert tabs and their notes, Level 11's characters screen (the bot on 5s), Comeback's 0–7 with P1 serving against "CPU level 9", Long rally's and Return of serve's HUD, the bot serving from the right box then the left and a miss counted, 2.25.0 in the corner, no console messages.
  - **Next:** S26 (FIND YOUR LEVEL).
- 2026-12-10, **S26 done (2.26.0):** FIND YOUR LEVEL is played from the top of the Practice Mode screen (up from the first challenge, or down from the last; a tap works too): a normal game to 11 against a level-5 bot with 5 in every stat, no flash. A first visit (FIND YOUR LEVEL never played and nothing passed) opens on it; once played, its note says so. Afterwards the result says YOUR LEVEL and the practice level, the score, the kind of point you lost most, and the challenge to try first; the level is saved (it can move you down as well as up; ticks stay). Items: TRY <the challenge> (straight to the controllers), PLAY AGAIN, BACK TO PRACTICE (on your new level). Quitting it from pause saves nothing.
  - **The placing** (measured, `node test/measure-find.js`, 100 games each): a lost game, or the bot on 3 or more, is Beginner; a win with the bot on 2 is Improver, on 1 Advanced, 11–0 Expert. The bot's points place you because nearly everyone who can play wins the game: the reference beginner won 97 of 100 (median 11–4) and placed Beginner 75%, Improver 10%, Advanced 12%, Expert 3%; the CPU at level 7's skill in your place won all 100 and placed Beginner 81%; at level 9's skill Beginner 9%, Improver 13%, Advanced 39%, Expert 39%; at level 11's skill Advanced 28%, Expert 62%. The CPU at levels 3 and 5 lost most games (it plays the arcade CPU's style, worse than the reference here).
  - **The suggestion:** each point you lose is put down to a deep ball you didn't get back (it first landed behind the short line), a drop (in front of it), your shot in the tin (or down), or out. The most common kind (ties: deep, drops, tin, out) picks a challenge on your new level: deep → Run and hit / Corners / Back corners / Pressure, drops → Run and hit / Corners / Drop chase / Pressure, tin → Hard and soft / Hard and soft / Tight drops / Tight drops, out → Hard and soft / Hard and soft / Length / Length; no points lost → that level's last challenge.
  - Tests: the lost-points log, the placing (by score, and played: the reference beginner mostly Beginner, a level-11 CPU mostly Advanced or Expert), the suggestion table, the screen's navigation, the result and the save. Typecheck and all tests pass. Browser: a first visit opens on FIND YOUR LEVEL; a lost game showed YOUR LEVEL: BEGINNER, "You lost 3–11", drops, TRY RUN AND HIT, and saved; the note then says it was played; no console messages.
  - **Next:** S27 (handicaps).
- 2026-12-10, **S27 built (2.27.0): handicaps for 2 players, and Practice Mode's difficulties** (`js/sim/handicap.js`).
  - **The 2P HANDICAPS screen** (`js/ui/handicap.js`): a 2P match now goes match length → HANDICAPS → characters. Four rows, P1 LOWER MY STATS, P1 HEAD START, P2 LOWER MY STATS, P2 HEAD START (OFF, or 1 to 3 each), then NEXT; the screen opens on NEXT with everything OFF, so one OK passes it. Under the rows, each player's choice in words. Left / right change a row; a tap steps it on (wrapping). **Decided here:** one cursor that both players use (any keys), rather than a column each; the choices are kept between matches (a rematch keeps them; the screen shows them every time) but never saved in the browser. Back from the characters (nothing picked) goes to HANDICAPS, and back from there to the length.
  - **Lower my stats:** each step takes a point off speed, reach and power, never below 1 (`lowerStats`; whole numbers, rule 3). **Head start:** the other player starts the game that many points up (`headStartScores`; both can give one), set when the match is built, so a restart and a rematch start from it too. Win by 2 as always.
  - **The score panel:** a handicapped player gets a dark strip under their panel, "STATS –2" and/or "GAVE 2 PTS" (P1's in red); the FIRST TO panel and the logo move down under the strips. The characters screen's big bars show the lowered stats, and its line says ", WITH HANDICAPS".
  - **Practice Mode's difficulties:** a DIFFICULTY row under the challenges (round and round: FIND YOUR LEVEL, the challenges, DIFFICULTY): NORMAL, HARDER, HARDEST, changed with left / right (OK or a tap steps on). **Decided here:** HARDER lowers your stats two steps (one step, 5% off each stat, is hard to feel) and HARDEST three (the 2P most); it applies to every challenge, drills and games, after the challenge's own changes, never to the bot; **FIND YOUR LEVEL always plays NORMAL** (it places you); not saved (NORMAL each time the page loads); a pass at any difficulty ticks the challenge. The setup line adds ", HARDER: your stats –2", the characters screen's line the difficulty, a game's panel "STATS –2", and a drill's right-hand panel the difficulty in red.
  - **Not used:** in 1P matches and tournaments (`matchHandicaps` gives none there).
  - **Tests:** the new `test/handicap.test.js` (lowered stats never below 1 and whole; the head start's score and a win from it; the panel marks; the screen's moves, taps and back; kept for a rematch; none in 1P or a tournament; the DIFFICULTY row's moves; the difficulty's stats in a drill and a game, not the bot's, FIND YOUR LEVEL at NORMAL; the words in the font and the layouts) and the 2P flows in `test/screens.test.js` moved to the new step. Caught by the font test: the small font has no ";". Tests (266) and typecheck pass. Checked in the browser: the HANDICAPS screen, a 2P match starting 1–1 with Mr. Alvarado at 3 / 1 / 5 and both panels' marks, the DIFFICULTY row, Shorter reach at HARDEST (speed 2, reach 1, power 4; HARDEST in the right panel), 2.27.0 in the corner, no console messages.
  - **Next:** CP-M (play-test 9: the newcomers phase).
- 2026-12-11, **S28 written and built (2.28.0): SEND FEEDBACK** (the owner's request; asked first: where the button goes and where feedback ends up).
  - **The owner's calls:** a row on the options screen (the title is full); players type in the game, not a Google Form, `mailto:` or GitHub issue; categories for everything; 500 characters; stored on the site's Cloudflare Worker in D1, so Claude can list it on request (the Google Form was the first pick, until the owner asked to type in the game and to have Claude read the messages).
  - **The game:** SEND FEEDBACK between EFFECTS and BACK (the buttons now 20 px apart, not 24, so six fit above the note line); its note says "Tell us what you think: pick a topic and type a message". OK (or a tap) opens an HTML box over the canvas (`js/ui/feedback.js`, styles in `index.html`): 12 topic buttons (BUG, IDEA, TOO HARD, TOO EASY, CHARACTERS, CONTROLS, PRACTICE MODE, TOURNAMENT, SOUND, HOW IT LOOKS, I LIKE IT!, OTHER; `js/feedback.js`, shared with the Worker), a text box with a counter (characters, so an emoji is one), "Please don't write your name or email.", CANCEL and SEND. SEND without a topic or text says so; a sent message shows "Thanks!" and the box closes after 1.4 s, back on SEND FEEDBACK; a failure keeps the text. Esc, CANCEL, the backdrop, or a pad's B / touch's SOFT (through the screens' new 'feedback' screen) closes it. The box takes the focus on the first topic, not the text box, so a phone's keyboard doesn't pop up at once.
  - **Keys:** the game's keyboard now leaves any key aimed at a form field alone (`typing` in `js/input/keyboard.js`), so WASD, Space and Enter type and press the box's buttons, and nothing typed there moves a menu.
  - **The Worker:** `src/worker.js` (only a default export: the runtime refused named ones) runs for `/hogg-squash/feedback` alone (`run_worker_first`), and every other path is served from `public/` as before. `src/feedback.js` checks it: POST only (else 405), same origin (else 403), at most 4 KB (413), the shared check (400), 3 a minute per visitor (Cloudflare's rate-limit binding, keyed on the address, which isn't stored; 429), 500 a day for the whole site (503); then it saves the time, category, version and message (201).
  - **D1:** the database `hogg-squash-feedback` created on the owner's account (`d3901565-…`, region WNAM), with the `feedback` table (`migrations/0001_feedback.sql`) applied remotely and locally. To list it: `npx wrangler d1 execute hogg-squash-feedback --remote --command "SELECT created, category, version, message FROM feedback ORDER BY created DESC"` (wrangler logged in on this computer since 2026-12-11), or the Cloudflare dashboard (Storage & Databases → D1).
  - **Tests:** the new `test/feedback.test.js` (the check, the Worker with a fake D1 and rate limiter: saved, every refusal, only its path; the box's sending and messages; the options row and the screen flow; the keyboard and form fields; the six buttons fitting above the note, in the font); the options tests in `screens`, `touch` and `audio` moved to six buttons. `tsconfig.json` now checks `src/` too. Tests (274) and typecheck pass. Checked in the browser with `npm run dev` (the Worker and a local D1): the options' six rows, the box, "Pick a topic first.", a message with WASD and spaces typed and saved exactly in the local D1, back to the options, Esc closing it, the 4th send in a minute refused (429), a GET refused (405), the page still served, 2.28.0 in the corner, no console messages.
  - **After the push** (it deploys the Worker): send one real message on https://roninray.com/hogg-squash/ and list it.
  - **Next:** CP-M (play-test 9: the newcomers phase and the feedback box).
- 2026-12-11, **2.28.1: FEEDBACK moved to the title, under OPTIONS** (the owner's call, before the push). The title has five items again, 1 PLAYER, 2 PLAYERS, OPTIONS, FEEDBACK, GO TO HOME, 19 px apart as in S17–S23 (the first row 1 px higher so GO TO HOME stays in the menu area); labelled FEEDBACK, not SEND FEEDBACK, so its bar ends before the How to play card. The options screen is back to S27's five buttons, 24 px apart. The box closes back onto the title's FEEDBACK. Tests moved (`feedback`, `screens`, `touch`, `practice`, `audio`); a new one checks the five items fit and clear the card. Tests (274) and typecheck pass; checked in the browser: the title's five rows, the box over the title, Esc back on FEEDBACK, 2.28.1 in the corner.
  - **Pushed and live** (2026-12-11): 2.28.1 deployed about 4 minutes after the push (the first deploy with the Worker script; S27's took 90 s); the page and its files load, the feedback path refuses a GET (405) and another site's POST (403).
- 2026-12-11, **2.28.2: an optional name** (the owner's call: "make write your name"; asked: an optional name box, not a required one or only a note). The box has a "Your name (optional)" field above the message (up to 40 characters, trimmed; blank is fine), and the note now says "Please don't write your email." The name is checked with the rest (`FEEDBACK_NAME_MAX` in `js/feedback.js`) and saved in a new `name` column (`migrations/0002_feedback_name.sql`, default '', applied remotely and locally before the push, so the old Worker kept working). Also: the title behind the box now keeps FEEDBACK lit (it showed 1 PLAYER). Tests (the name checked, saved, too long; the selection behind the box) and typecheck pass; checked in the browser: the name field, a named message saved with its name in the local D1. To list: add `name` to the SELECT.
  - **Next:** CP-M (play-test 9: the newcomers phase and the feedback box).
- 2026-12-11, **CP-M (play-test 9): four things to fix**, so CP-M stays open and **S28b** (2.29.0) is written: (1) a text before the flash challenges explaining that the flash means hit the ball now; (2) Expert *Pressure* was too easy: its feeds speed up as the run goes on; (3) an 11–1 win placed the owner on Advanced but should be Expert: FIND YOUR LEVEL becomes 0–1 Expert, 2–3 Advanced, 4–5 Improver, else Beginner; (4) handicaps make 2P fair, but HEAD START should go up to 5 points.
  - **Next:** S28b, then CP-M replayed.
- 2026-12-11, **S28b built (2.29.0): CP-M's four fixes.**
  - **The flash card:** each time a challenge with the white flash starts (from the controllers, TRY AGAIN, or the pause menu's START AGAIN; resuming doesn't), a new screen, `'flash'`, draws a dark card over the still court (`js/ui/flash.js`): THE WHITE FLASH, "When you flash white, the ball is in reach: hit it now!", "No flash: it is too far, too close, or not your ball yet." OK, Start, a pad's A or a tap plays; back (Esc, B) opens the pause menu. **Decided here:** a card that waits for OK (the plan's second choice), not the wall intro, so it reads before anything moves and covers the match challenge (First rally) too. Only flash challenges (every Beginner one); none for the others or FIND YOUR LEVEL.
  - **Pressure speeds up:** a challenge's new `speedUp` (`{ every: 3, steps: 4 }` on Pressure, the only one): every 3 balls of the run, the next feeds come a step faster, a step being one difficulty level's game speed and gravity (+6, +0x70, `PACE_STEP`): level 9's pace for the first 3, level 10's after 3, level 11's after 6, and two steps beyond it after 9 and 12 (speed 316, capped). A miss starts the run, and the pace, again. Each feed's speeds are still solved with the physics, so it lands on its spot at any step. The drill's right margin adds FASTER +n in red under the feeder's pace while it's sped up; its note now says "faster every 3 you return". (`paceStep`, `fasterParams` in `js/sim/practice.js`; the drill keeps its base params, and `launchFeed` sets the world's from them.)
  - **Measured** (`ONLY=pressure node test/measure-practice.js 300 7,9,11`, which now splits Pressure's feeds by speed): the CPU in the player's place returns 91% / 91% / 99% at levels 7 / 9 / 11 (S25: 93–99%) and passes after 28 / 15 / 15 (S25: 15–26); by speed, a level-7 CPU returned 98% at 292, 89% at 298, 81% at 304, 86% at 310, 100% at 316 (few runs get there). The beginner-like reference player (which runs straight to the landing marker) returned every ball even 6 steps up (speed 328), so every capped speed can still be reached. Neither stand-in misjudges a ball, so whether it's no longer easy is for the CP-M replay.
  - **FIND YOUR LEVEL's placing** (`FIND_PLACES` { IMPROVER: 5, ADVANCED: 3, EXPERT: 1 }): a won game with the bot on 0–1 is Expert, 2–3 Advanced, 4–5 Improver; lost, or the bot on 6+, Beginner. Re-measured (`node test/measure-find.js 100 7,9,11`): the reference beginner (won 97, the bot's median 4) places **Beginner 34%, Improver 31%, Advanced 20%, Expert 15%** (S26's scale: 75 / 10 / 12 / 3); the CPU at level 7's skill 25 / 39 / 25 / 11; at level 9's 0 / 3 / 19 / 78; at level 11's 0 / 0 / 10 / 90.
  - **Head start up to 5** (`HEAD_START_MAX`; LOWER MY STATS stays at 3, `HANDICAP_MAX`). **Decided here (found by a test):** a head start is at most one below the match length, so **4 in a game to 5** (5 in a game to 7, 9 or 11): from 0–5 in a game to 5, the first point played ends the game, whoever wins it (5 points and 2 ahead). The HANDICAPS screen stops there (a tap wraps there), a 5 chosen for a longer game becomes 4 when first to 5 is chosen, and the match is built with the same cap (`headMax`, `keepHead`). "GAVE 5 PTS" and "5 POINTS" fit as before.
  - **Tests:** the flash card's flow (controllers, TRY AGAIN, START AGAIN, back to pause, a tap, Start, resuming skips it; every flash challenge and no other); Pressure's steps (every 3, capped at 4, only Pressure), the faster feed still landing on its spot, a miss going back to level 9's pace; the placing table and the played placing (the reference mostly below Expert, a level-11 CPU mostly Expert); the head start up to 5, the cap in a game to 5, the screen's stops and taps; the new words in the font. Tests (277) and typecheck pass. Checked in the browser: the flash card over RUN AND HIT and play after OK; the HANDICAPS screen stopping at 4 POINTS in a game to 5 and 5 POINTS in a game to 7; a 2P match starting 5–0 with "STATS –3 / GAVE 5 PTS" under P2's panel; 2.29.0 in the corner; no console messages. Not seen in the browser: FASTER +n (it needs 3 Pressure returns in a row; its value and fit are tested).
  - **Next:** CP-M replayed (play-test 9).
- 2026-12-12, CP-M (replayed): **play-test 9 found nothing more to fix; the newcomers phase (Practice Mode, FIND YOUR LEVEL, the handicaps) and the feedback box are released as 2.29.0.** CP-M is ticked; the push and the check at https://roninray.com/hogg-squash/ wait for the owner's go-ahead.
  - **Next:** L5 (agree each character's ability; phase 3).
- 2026-12-12, **L5 ticked: the abilities agreed with the owner.** Called ABILITY everywhere (no names of their own). Mr. Alvarado throws back a ball out of his reach (key pressed at the moment, full meter); Mr. Canales gains stats each point he loses (+1 random in a game to 9 or 11, +2 split or together in a game to 5 or 7; cap 10; reset each game; passive); Mr. Sells's next 3 shots get faster and faster and each bounces off an extra wall (full meter; first a push away, then changed, the owner's call); Coach Zain slows the ball to half speed for 2 seconds (full meter). A meter of 20 pips, a pip a hit, reset each game. Key: P1 H (the owner's call), P2 Numpad Enter, pads Y, a touch button. Bots by level (never 1–2, sometimes 3–7, when it helps 8–11). ABILITIES ON / OFF in matches, tournaments and Practice Mode; four ability challenges. Effects drawn in code plus four new poses (SpriteCook), mockups first; no new sounds for now.
  - **Next:** A20 (mockups), then S29.
- 2026-12-13, **A20 ticked: the ability mockups.** `art/mockups/a20/index.html` draws seven mockups with the game's own court, sheets, panels and font (served from the repo root: the `a20-mock` preview, `npx http-server` on port 8095): two meters, Mr. Canales's strip and pop-up, the timeout, the encore, the throw, the characters screen and the touch button. The owner picked **the thin bar** (option B) and **every effect as drawn**, the characters screen and touch button as shown, and A21's four poses as planned; written into L5's picks and decisions.md. Rough pose sketches were left to A21 (SpriteCook makes the poses there).
  - **Next:** S29 (the ability framework and Mr. Canales, 2.30.0).
- 2026-12-13, the owner's change to A20: **no THROW! on the wall** for Mr. Alvarado's throw; the red dotted arc stays. L5, decisions.md and the mockup updated.
