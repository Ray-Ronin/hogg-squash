# Hogg Squash: plan v4, character stats (then newcomers, then abilities)

## Status

v3 is released (CP-K, 2.20.0, 2026-12-08). This plan gives each of the four characters (Mr. Alvarado, Mr. Canales, Mr. Sells, Coach Zain) **their own stats**, so each one plays differently. Next, **the game gets easier for newcomers** (the owner's call, 2026-12-09), and **special abilities come after that**; each phase is planned once the one before has been play-tested.

**Stats**
- [x] **L4** Agree each character's stats *(you, planning only)* *(2026-12-08: the numbers; the bars and `?stats=` at their defaults)*
- [x] **S21** Per-character stats in the game, for humans and the CPU *(2.21.0, 2026-12-08)*
- [x] **S21b** More power hits the ball a little lower, so fewer shots fly out over the back glass *(2.21.1, 2026-12-09, the owner's request; tuned in 2.21.2 and 2.21.3)*
- [ ] **S22** Stat bars on the characters screens
- [ ] **CP-L** Play-test 8 and go-live *(you)*: the stats, version 2.22.0 (or a fix after it)

**Newcomers** *(phase 2: the owner's call, 2026-12-09)*
- [ ] **L6** Agree how the game gets easier for newcomers *(you, planning only)*: writes this phase's sessions (S23 …)

**Abilities** *(phase 3: written after the newcomers phase)*
- [ ] **L5** Agree each character's ability *(you, planning only)*

---

## Rules for every session

1. plan-v3's and plan-v2's rules still apply (one session per line, the Session log, tests and typecheck pass, ask before pushing).
2. **Versions: `2.<session>.<fix>`, carrying on.** S21 is 2.21.0, S22 2.22.0, a fix after either bumps the last number; the newcomers sessions carry on from S23 (2.23.0). Planning lines (L4, L5, L6) don't change the version.
3. **The sim stays deterministic.** Stats are whole numbers from 1 to 10 read from `assets/characters.json`; each point is a fixed whole-number percentage of today's value (see L4), so no floats creep into `js/sim/`.
4. **5 is today's value.** A character with 5 in every stat plays exactly as everyone does in 2.20.0; a test proves it.

**Suggested effort**

| Effort | Lines |
|---|---|
| `low` | L4, L5, L6, CP-L planning: interviews and plan edits |
| `medium` | S22: one screen, small drawing code |
| `high` | S21: touches the sim's speed, reach and power, and the CPU's use of them |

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

## S22: Stat bars on the characters screens

**Goal:** each card on the characters screens (single match and tournament) shows the character's three stats, so a player can choose by them.

**Agreed with the owner (L4, 2026-12-08, the default):** three bars of 10 pips (filled up to the stat), labelled SPEED / REACH / POWER. S21 already puts each character's stats in `ui.stats` (by id) and on each roster entry's `stats`, with `?stats=` applied.

**In scope**
- Bars (or pips) under each card's name, in the small font, labelled SPEED / REACH / POWER (or as L4 agrees); read from the roster's `stats`.
- They fit both layouts (one row up to four characters, two rows past four; try `?roster=6`) and a phone screen; the "?" card shows none.
- Tests in `test/screens.test.js` for the values drawn and the "?" card.

**Not in scope:** changing the stats (S21), abilities.

**Done when…** the bars show correctly on both characters screens, one and two rows, computer and phone sizes; tests and typecheck pass; 2.22.0 in the corner.

**Starter prompt** (suggested effort: medium, one screen's drawing)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, S22). Build S22 as written, version 2.22.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S22 and commit. Ask me before pushing.
```

---

## CP-L: Play-test 8 and go-live *(you)*

1. Play each character, 1P and 2P, computer and phone. Does each feel different? Is any one clearly best or worst?
2. Play bots of each character at a few levels: do slow or short-reach bots still give a fair game?
3. The stat bars: readable, and do they match how each one plays?
4. Anything to fix becomes a small fix-up session (S22b …) and this is replayed. When nothing is left: approve the push and check https://roninray.com/hogg-squash/ in a private window.
5. Then phase 2: L6, the newcomers phase (its starter prompt is under L6).

**Starter prompt** (planning-only session; suggested effort: low)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md, the version (js/version.js, package.json) and CLAUDE.md's status line.
Read docs/plan-v4.md and its Session log. My CP-L feedback: <notes>.
If there's something to fix, add a fix-up session and don't tick CP-L. If not, tick CP-L and commit. Ask me before pushing.
```

---

## L6: Agree how the game gets easier for newcomers *(you, planning only; phase 2)*

**Goal:** someone who has never played can pick up the game, understand what to do and win some points in their first few minutes, without making it easier for players who already know it. L6 agrees what to build and writes this phase's sessions (S23 …) with their scope and starter prompts.

**What a newcomer has today:** the title's How to play card (run to the landing marker, HARD for a fast deep shot, SOFT for a short drop, and the keys); the red landing marker on the floor; level 1 (the beginner-like test player wins about 84% of points there, 42% at level 5, the default); the controllers screen's key labels and the side hints during a match. There is no practice, no tutorial and no help with timing, which is the hardest part (a press 7 frames before the ball arrives).

**Ideas to start from** (L6 picks, drops or adds):
1. **Practice:** a court with no opponent where balls are fed to you, with each new thing to try shown in turn (run to the marker, HARD, SOFT, serve). The title has no room for a sixth item (S17), so it would sit inside 1 PLAYER, OPTIONS, or a first-visit prompt.
2. **A hitting hint:** a ring or flash when the ball is in your clean reach, so newcomers learn when to press. Humans only, switchable.
3. **Assist for humans:** a slightly bigger reach or a wider timing window, chosen per player (so a newcomer can play a friend in 2P on even terms), shown on the score panel.
4. **An easier start for bots:** a level below 1 ("Rookie"), or the default level for a first visit at 2 or 3 instead of 5.
5. **First visit:** the first time the page is opened, offer the How to play (or Practice) before the menu.
6. **Tips after a match:** one line on the result screen about the most common way points were lost ("Most of your misses were too early: press a little later").

**To settle:** which of these (or others); whether assists are on by default for a first visit and how they're switched off; how they show up (so a win with help is clear); what a newcomer is measured against (the test player at level 1 and 5, or a new "first-timer" reference); phone and touch too; and which sessions, in what order.

**Starter prompt** (planning-only session; suggested effort: low, an interview and plan edits)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md and CLAUDE.md's status line.
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, L6). Interview me about making the game easier for newcomers, starting from L6's ideas. Write the agreed sessions into the plan (S23 …, with scope, done-when and starter prompts with a suggested effort), tick L6 and commit. Ask me before pushing.
```

---

## L5: Agree each character's ability *(phase 3, written after the newcomers phase)*

Ideas to start from: Mr. Alvarado's "hail mary" lob, Mr. Canales's keyboard "shortcut" (a sudden drop shot), Mr. Sells's trombone "slide" (a long lunge), Coach Zain's "timeout" (a brief slow-down). How it's triggered (a meter filled by rallies, or once a game), and what art or sounds each needs, is settled here.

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
