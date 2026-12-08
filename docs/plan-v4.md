# Hogg Squash: plan v4, character stats (then abilities)

## Status

v3 is released (CP-K, 2.20.0, 2026-12-08). This plan gives each of the four characters (Mr. Alvarado, Mr. Canales, Mr. Sells, Coach Zain) **their own stats**, so each one plays differently. **Special abilities come after**, as a second phase planned once the stats have been play-tested.

**Stats**
- [ ] **L4** Agree each character's stats *(you, planning only)*
- [ ] **S21** Per-character stats in the game, for humans and the CPU
- [ ] **S22** Stat bars on the characters screens
- [ ] **CP-L** Play-test 8 and go-live *(you)*: the stats, version 2.22.0 (or a fix after it)

**Abilities** *(phase 2: written at CP-L)*
- [ ] **L5** Agree each character's ability *(you, planning only)*

---

## Rules for every session

1. plan-v3's and plan-v2's rules still apply (one session per line, the Session log, tests and typecheck pass, ask before pushing).
2. **Versions: `2.<session>.<fix>`, carrying on.** S21 is 2.21.0, S22 2.22.0, a fix after either bumps the last number. Planning lines (L4, L5) don't change the version.
3. **The sim stays deterministic.** Stats are whole numbers (percentages of today's values) read from `assets/characters.json`; no floats creep into `js/sim/`.
4. **Today's values are the baseline.** A character at 100 on every stat plays exactly as everyone does in 2.20.0; a test proves it.

**Suggested effort**

| Effort | Lines |
|---|---|
| `low` | L4, L5, CP-L planning: interviews and plan edits |
| `medium` | S22: one screen, small drawing code |
| `high` | S21: touches the sim's speed, reach, power and dive, and the CPU's use of them |

## Decisions made while writing this plan (2026-12-08, the owner's calls)

- **Stats first, abilities later.** Stats use the tunables the game already has; abilities need new rules and probably art, so they wait until the stats feel right.
- **Noticeable differences:** about ±15–20% per stat, so each character plays clearly differently.
- **The CPU uses them too:** a bot playing Mr. Sells has Mr. Sells's stats, on top of its difficulty level (stats multiply the level's values).
- **Stat bars** under each card on the characters screens (single match and tournament).

---

## L4: Agree each character's stats *(you, planning only)*

**Goal:** a number for each stat for each character, written into S21's "Agreed with the owner".

**The stats** (each a percentage of today's value, 100 = as now):
- **Speed:** run speed across and in depth (`PLAYER.RUN_SPEED`).
- **Reach:** the size of the hit zones in every direction (scales `HUMAN_REACH`'s shares; the CPU's `cpuReach` still applies on top).
- **Power:** how hard and far shots go (`powerMult` / `latMult`).
- **Dive:** the dive's extra width and how fast they get up (`HUMAN_REACH.dive`, `DIVE.RECOVERY`).

**Draft to react to** (each character's four stats sum to 400, so no one is simply best; the owner changes any of it):

| | Speed | Reach | Power | Dive | Idea |
|---|---|---|---|---|---|
| Mr. Alvarado | 95 | 95 | 120 | 90 | Football coach: hits hardest, heavier on his feet |
| Mr. Canales | 120 | 85 | 90 | 105 | Smallest: quickest, shortest reach |
| Mr. Sells | 85 | 120 | 100 | 95 | Trombone: longest reach, slowest |
| Coach Zain | 100 | 100 | 90 | 110 | The coach: all-round, best diver |

**Also settle:** the stat bars' look (4 bars, 5 pips each, or a number); whether the draft's sum-to-400 rule holds; whether `?stats=` should let the owner try values in the browser before they're fixed.

**Starter prompt** (planning-only session)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md and CLAUDE.md's status line.
Read docs/plan-v4.md (rules, decisions, L4). Interview me about each character's stats, starting from L4's draft, and the stat bars' look. Write the agreed numbers into S21 and S22, tick L4 and commit. Ask me before pushing.
```

---

## S21: Per-character stats in the game

**Goal:** each character's speed, reach, power and dive come from their roster entry, for humans and the CPU, in single matches and tournaments.

**Agreed with the owner:** *(filled in by L4)*

**In scope**
- A `stats` object per character in `assets/characters.json` (`speed`, `reach`, `power`, `dive`, whole percentages; missing = 100), parsed and checked in `js/render/roster.js` (out of range 50–150 → warn and use 100).
- The match passes each player's stats into the sim; `js/sim/player.js`, `difficulty.js` and `cpu.js` apply them (the CPU's planning uses its own character's speed and reach, so it doesn't chase balls it can't reach).
- A `?stats=<id>:s,r,p,d` dev hook to try values (if L4 wants it).
- Tests: all 100 = 2.20.0's behaviour (same rally results on a fixed seed); each stat moves what it should and nothing else; the CPU with a slow character still plays sensibly; bad `stats` values warn.

**Not in scope:** the stat bars (S22), new art, abilities.

**Main files:** `assets/characters.json`, `js/render/roster.js`, `js/sim/player.js`, `js/sim/difficulty.js`, `js/sim/cpu.js`, `js/main.js`, `test/`, `docs/decisions.md`, `CLAUDE.md`.

**Done when…** the agreed stats are in; `npm test` and `npm run typecheck` pass; in the browser each character plays visibly differently (a run across the court, a far stretch, a hard drive, a dive) as a human and as a bot; no console messages; 2.21.0 in the corner.

**Starter prompt** (suggested effort: high, it touches the sim and the CPU)
```text
Read CLAUDE.md, docs/decisions.md and docs/plan-v4.md (rules, decisions, S21). Build S21 as written, version 2.21.0. Update the Session log, decisions.md and CLAUDE.md's status line, tick S21 and commit. Ask me before pushing.
```

---

## S22: Stat bars on the characters screens

**Goal:** each card on the characters screens (single match and tournament) shows the character's four stats, so a player can choose by them.

**Agreed with the owner:** *(the bars' look, filled in by L4)*

**In scope**
- Bars (or pips) under each card's name, in the small font, labelled SPD / REACH / PWR / DIVE (or as L4 agrees); read from the roster's `stats`.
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
5. Phase 2: write L5 and the ability sessions (or stop at stats).

**Starter prompt** (planning-only session; suggested effort: low)
```text
Planning only: change no files except docs/plan-v4.md, docs/decisions.md, the version (js/version.js, package.json) and CLAUDE.md's status line.
Read docs/plan-v4.md and its Session log. My CP-L feedback: <notes>.
If there's something to fix, add a fix-up session and don't tick CP-L. If not, tick CP-L, write phase 2's sessions if I asked for them, and commit. Ask me before pushing.
```

---

## L5: Agree each character's ability *(phase 2, written at CP-L)*

Ideas to start from: Mr. Alvarado's "hail mary" lob, Mr. Canales's keyboard "shortcut" (a sudden drop shot), Mr. Sells's trombone "slide" (a long lunge), Coach Zain's "timeout" (a brief slow-down). How it's triggered (a meter filled by rallies, or once a game), and what art or sounds each needs, is settled here.

---

## Session log

- 2026-12-08, plan written after CP-K (v3 released as 2.20.0). The owner's calls: stats first and abilities later, noticeable differences (±15–20%), the CPU uses them, stat bars on the characters screens.
  - **Next:** L4 (agree each character's stats).
