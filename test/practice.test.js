// Practice Mode (S24, S25; node:test, run by npm test): the challenges as data, the ball feeder (each feed lands on its
// spot, at its pace), the drills' counting and verdicts (S25's length, drops, sets and rallies too), a drill played to
// its end by the CPU in the player's place, S25's bot drills (return of serve, long rally) and Comeback's start,
// the white flash (on exactly when a press would be a clean hit), the saved ticks and practice level, and the menus:
// title → 1 PLAYER → PRACTICE MODE → a challenge → characters → controllers → play → result, and the pause menu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FP, predict } from '../public/hogg-squash/js/squash-physics.js';
import { CHALLENGES, PRACTICE_LEVELS, challengesOf, challengeById, challengeStats, feedBall, serveTargetBox,
  makeDrillWorld, stepDrill, judge, goalCounts, goalMet, progressLines, newProgress, recordPass, loadPractice,
  savePractice, PRACTICE_KEY, DRILL_TIMING, hasBot, isDrillKind, applyStart, FIND_LEVEL, isFind, makeLossLog, logLosses,
  lossKind, placeLevel, suggestChallenge, recordFound, FIND_SUGGEST, FIND_PLACES, paceStep, fasterParams, PACE_STEP
} from '../public/hogg-squash/js/sim/practice.js';
import { levelParams } from '../public/hogg-squash/js/sim/difficulty.js';
import { BASE_STATS } from '../public/hogg-squash/js/sim/stats.js';
import { makeCpu, cpuActions } from '../public/hogg-squash/js/sim/cpu.js';
import { inCleanReach, pressContact, STRETCH_FLAG, PLAYER_LIMITS } from '../public/hogg-squash/js/sim/player.js';
import { turnOf, makeWorld, stepWorld } from '../public/hogg-squash/js/sim/world.js';
import { makeRef, refActions } from './reference-player.js';
import { LINES } from '../public/hogg-squash/js/sim/court-rules.js';
import { makeUi, navigate, matchOver, setRoster, setPractice, tap, pauseLabels, resultItems, isDrill, practiceList,
  nextChallenge, PRACTICE_TAB, PRACTICE_FIND, PRACTICE_RESULT, PAUSE_PRACTICE, MODE_ITEMS, TITLE_ITEMS, flashCard, showsMatch,
  autoPause } from '../public/hogg-squash/js/ui/screens.js';
import { FLASH_TEXT, FLASH_LAYOUT } from '../public/hogg-squash/js/ui/flash.js';
import { PRACTICE_TEXT, PRACTICE_LAYOUT, challengeLine } from '../public/hogg-squash/js/ui/practice.js';
import { MODES_HINT, MODES_TOUCH_HINT } from '../public/hogg-squash/js/ui/modes.js';
import { PRACTICE_RESULT_TEXT, practiceLines, FIND_WHY } from '../public/hogg-squash/js/ui/result.js';
import { DRILL_TEXT, drillIntro, fasterLine } from '../public/hogg-squash/js/render/hud.js';
import { selectLine } from '../public/hogg-squash/js/ui/select.js';
import { parseFonts, glyphFor, measureWith } from '../public/hogg-squash/js/render/text.js';

/** @param {any} ui @param {string[]} navs */
const run = (ui, navs) => navs.map(n => navigate(ui, /** @type {any} */ (n)));
const STILL = { up: false, down: false, left: false, right: false, hard: false, soft: false };

test('the challenges: unique ids, every kind complete, each practice level as the plan lists it', () => {
  const ids = CHALLENGES.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length, 'ids are unique (they are saved with the ticks)');
  assert.deepEqual(PRACTICE_LEVELS, ['BEGINNER', 'IMPROVER', 'ADVANCED', 'EXPERT']);
  assert.deepEqual(challengesOf(0).map(c => c.name),
    ['RUN AND HIT', 'HARD AND SOFT', 'SERVE', 'ANGLES', 'FIRST RALLY', 'SHORTER REACH']);
  assert.deepEqual(challengesOf(1).map(c => c.name), ['NO FLASH', 'CORNERS', 'VOLLEYS', 'FULL GAME']);
  assert.deepEqual(challengesOf(2).map(c => c.name),
    ['BACK CORNERS', 'DROP CHASE', 'LENGTH', 'TIGHT DROPS', 'RETURN OF SERVE', 'LONG RALLY'], 'Advanced (S25)');
  assert.deepEqual(challengesOf(3).map(c => c.name), ['PRESSURE', 'LEVEL 10', 'LEVEL 11', 'COMEBACK'], 'Expert (S25)');
  for (const c of CHALLENGES) {
    assert.equal(challengeById(c.id), c);
    assert.ok(c.level >= 0 && c.level < PRACTICE_LEVELS.length, c.id);
    assert.ok(c.about.length >= 1 && c.about.length <= 2 && c.pass, c.id);
    assert.ok(c.pace >= 1 && c.pace <= 11, c.id);
    if (c.kind === 'feed') assert.ok(c.feeds?.length && c.goal.type !== 'win', c.id);
    if (c.kind === 'match') assert.ok(c.target && c.goal.type === 'win', c.id);
    if (c.kind === 'serve') assert.equal(c.goal.type, 'serves');
    if (c.kind === 'receive') assert.equal(c.goal.type, 'returns', c.id);
    if (c.kind === 'rally') assert.equal(c.goal.type, 'rally', c.id);
    if (c.start) assert.ok(c.kind === 'match' && c.start.every(n => Number.isInteger(n) && n >= 0 && n < /** @type {number} */ (c.target) - 1), c.id);
    if (c.goal.type === 'returns' && c.goal.outOf) assert.ok(c.goal.outOf > c.goal.count, c.id);
    assert.equal(hasBot(c), ['match', 'receive', 'rally'].includes(c.kind), c.id);
    assert.equal(isDrillKind(c), c.kind !== 'match', c.id);
  }
  // Advanced and Expert (S25): no flash; their bots play with 5s; level 9 for the bot drills, 10 and 11 as named
  assert.ok([...challengesOf(2), ...challengesOf(3)].every(c => !c.flash && (!hasBot(c) || c.botBase)));
  assert.deepEqual(['return-serve', 'long-rally', 'level-10', 'level-11', 'comeback'].map(id => {
    const c = /** @type {any} */ (challengeById(id)); return [c.kind, c.pace, c.target ?? null, c.start ?? null]; }),
  [['receive', 9, null, null], ['rally', 9, null, null], ['match', 10, 11, null], ['match', 11, 11, null],
    ['match', 9, 11, [0, 7]]]);
  assert.deepEqual(['back-corners', 'drop-chase', 'length', 'tight-drops', 'return-serve', 'long-rally', 'pressure']
    .map(id => /** @type {any} */ (challengeById(id)).goal),
  [{ type: 'returns', count: 10, inARow: true }, { type: 'returns', count: 8, outOf: 10 }, { type: 'length', count: 10 },
    { type: 'drops', count: 8 }, { type: 'returns', count: 10, inARow: true }, { type: 'rally', count: 20 },
    { type: 'returns', count: 15, inARow: true }]);
  // the flash: Beginner's only; the bots: level 1 (First rally), 3 (No flash), 5 with 5s (Full game)
  assert.ok(challengesOf(0).every(c => c.flash) && challengesOf(1).every(c => !c.flash));
  assert.deepEqual(['first-rally', 'no-flash', 'full-game'].map(id => { const c = /** @type {any} */ (challengeById(id));
    return [c.pace, c.target, !!c.botBase]; }), [[1, 5, false], [3, 5, false], [5, 11, true]]);
  assert.equal(challengeById('corners')?.goal.type === 'returns' && challengeById('corners')?.goal.inARow, true);
});

test('a challenge\'s stat changes are added to the player\'s and kept 1–10', () => {
  const sr = /** @type {any} */ (challengeById('shorter-reach'));
  assert.deepEqual(challengeStats(sr, BASE_STATS), { speed: 5, reach: 2, power: 5 });
  assert.deepEqual(challengeStats(sr, { speed: 7, reach: 3, power: 3 }), { speed: 7, reach: 1, power: 3 }, 'never under 1');
  assert.deepEqual(challengeStats(/** @type {any} */ (challengeById('run-and-hit')), BASE_STATS), BASE_STATS);
});

test('the ball feeder: every feed leaves the front wall and first lands on its spot, at its challenge\'s pace', () => {
  for (const c of CHALLENGES.filter(ch => ch.kind === 'feed')) {
    const p = levelParams(c.pace);
    for (const spot of c.feeds ?? []) {
      const b = feedBall(spot, p);
      assert.ok(b.z / FP < 5 && b.vz > 0, 'from the front wall, coming back');
      const path = predict(b, p);
      const k = path.findIndex(s => s.ev === 'floor' || s.ev === 'backGlass');
      assert.ok(k > 0 && path[k].ev === 'floor', `${c.id} (${spot.x}, ${spot.z}): lands before the glass`);
      const at = path[k - 1];
      assert.ok(Math.abs(at.x / FP - spot.x) <= 2 && Math.abs(at.z / FP - spot.z) <= 2,
        `${c.id}: (${spot.x}, ${spot.z}) landed at (${(at.x / FP).toFixed(1)}, ${(at.z / FP).toFixed(1)})`);
      if (c.id === 'back-corners') {                       // then it comes off the back glass, before a second bounce
        const after = path.slice(k + 1), g = after.findIndex(s => s.ev === 'backGlass'), f = after.findIndex(s => s.ev === 'floor');
        assert.ok(g >= 0 && (f < 0 || g < f), `${c.id}: off the glass`);
      }
    }
  }
});

test('serve targets: right box then left, across the court, in the back quarter', () => {
  for (let n = 0; n < 8; n++) {
    const t = serveTargetBox(n);
    assert.equal(t.box, n % 2 ? 'left' : 'right');
    assert.ok(t.box === 'right' ? t.xMax < 0 : t.xMin > 0, 'it lands on the far side');
    assert.ok(t.zMin >= LINES.SHORT_Z && t.zMax <= 183 && t.xMin < t.xMax);
  }
});

test('the verdicts: each goal counts its own kind of return, and "in a row" starts again after a miss', () => {
  const drill = (/** @type {string} */ id) => {
    const ch = /** @type {any} */ (challengeById(id));
    return /** @type {any} */ ({ ch, counts: goalCounts(ch.goal), target: null });
  };
  const o = (/** @type {any} */ x) => ({ returned: true, reason: null, button: 'hard', volley: false, hitX: -40,
    landing: { x: 40, z: 150 }, ...x });
  const hs = drill('hard-and-soft');
  assert.deepEqual(judge(hs, o({})), { msg: 'HARD AND DEEP!', good: true });
  assert.deepEqual(judge(hs, o({ button: 'soft', landing: { x: 0, z: 80 } })), { msg: 'SOFT AND SHORT!', good: true });
  assert.equal(judge(hs, o({ landing: { x: 0, z: 80 } })).msg, 'HARD, BUT SHORT');
  assert.equal(judge(hs, o({ button: 'soft' })).msg, 'SOFT, BUT DEEP');
  assert.deepEqual(hs.counts, { hard: 1, soft: 1 });
  assert.deepEqual(progressLines(hs.ch.goal, hs.counts), ['HARD DEEP 1/4', 'SOFT SHORT 1/4']);
  const an = drill('angles');
  assert.equal(judge(an, o({})).msg, 'ACROSS!', 'hit on the left, landed on the right');
  assert.equal(judge(an, o({ hitX: 40 })).msg, 'DOWN THE WALL!');
  assert.deepEqual(an.counts, { across: 1, wall: 1 });
  const vo = drill('volleys');
  assert.equal(judge(vo, o({ volley: true })).msg, 'VOLLEY!');
  assert.equal(judge(vo, o({})).msg, 'IT BOUNCED FIRST');
  assert.equal(vo.counts.done, 1);
  const co = drill('corners');
  for (let i = 0; i < 9; i++) judge(co, o({}));
  assert.deepEqual([co.counts.done, goalMet(co.ch.goal, co.counts)], [9, false]);
  assert.equal(judge(co, o({ returned: false, reason: 'tin', landing: null })).msg, 'TIN');
  assert.deepEqual([co.counts.done, co.counts.best], [0, 9], 'the streak starts again');
  assert.deepEqual(progressLines(co.ch.goal, co.counts), ['IN A ROW 0/10']);
  const sv = drill('serve');
  sv.target = serveTargetBox(0);
  assert.equal(judge(sv, o({ landing: { x: -50, z: 165 } })).msg, 'ON TARGET!');
  assert.equal(judge(sv, o({ landing: { x: 50, z: 165 } })).msg, 'MISSED THE BOX');
  assert.equal(sv.counts.done, 1);
  assert.equal(goalMet({ type: 'win' }, {}), false, 'a game is passed by winning it, not by counts');
});

test('S25\'s verdicts: length in a row, tight drops (a tin starts again), sets of 10, a rally\'s shots', () => {
  const drill = (/** @type {string} */ id) => {
    const ch = /** @type {any} */ (challengeById(id));
    return /** @type {any} */ ({ ch, counts: goalCounts(ch.goal), target: null });
  };
  const o = (/** @type {any} */ x) => ({ returned: true, reason: null, button: 'hard', volley: false, hitX: -40,
    landing: { x: 40, z: 150 }, ...x });
  const le = drill('length');
  assert.deepEqual(judge(le, o({})), { msg: 'GOOD LENGTH!', good: true });
  judge(le, o({ landing: { x: 0, z: LINES.SHORT_Z + 1 } }));
  assert.equal(le.counts.done, 2, 'just behind the short line is deep');
  assert.equal(judge(le, o({ landing: { x: 0, z: 90 } })).msg, 'TOO SHORT');
  assert.equal(le.counts.done, 0, 'a short one starts again');
  judge(le, o({}));
  assert.equal(judge(le, o({ button: 'soft' })).msg, 'THAT WAS SOFT');
  judge(le, o({}));
  assert.equal(judge(le, o({ returned: false, reason: 'out', landing: null })).msg, 'OUT');
  assert.deepEqual([le.counts.done, le.counts.best], [0, 2]);
  assert.deepEqual(progressLines(le.ch.goal, le.counts), ['IN A ROW 0/10']);
  const dr = drill('tight-drops');
  const drop = (/** @type {number} */ x, /** @type {number} */ z) => o({ button: 'soft', landing: { x, z } });
  assert.deepEqual(judge(dr, drop(-100, 60)), { msg: 'TIGHT DROP!', good: true });
  assert.equal(judge(dr, drop(-30, 60)).msg, 'NOT TIGHT', 'too near the middle');
  assert.equal(judge(dr, drop(100, 120)).msg, 'TOO DEEP');
  assert.equal(judge(dr, o({ landing: { x: 100, z: 60 } })).msg, 'THAT WAS HARD');
  judge(dr, drop(120, 40));
  assert.equal(dr.counts.done, 2, 'a drop that isn\'t tight doesn\'t start again');
  assert.equal(judge(dr, o({ button: 'soft', returned: false, reason: 'down', landing: null })).msg, 'DOWN');
  assert.equal(dr.counts.done, 2, 'nor does a ball not got back');
  assert.equal(judge(dr, o({ button: 'soft', returned: false, reason: 'tin', landing: null })).msg, 'TIN');
  assert.equal(dr.counts.done, 0, 'a tin does');
  assert.deepEqual(progressLines(dr.ch.goal, dr.counts), ['TIGHT DROPS 0/8']);
  const dc = drill('drop-chase'), miss = o({ returned: false, reason: 'missed', landing: null });
  assert.deepEqual(dc.counts, { done: 0, best: 0, set: 0 });
  for (let i = 0; i < 7; i++) judge(dc, o({}));
  judge(dc, miss);
  judge(dc, miss);
  assert.deepEqual(progressLines(dc.ch.goal, dc.counts), ['RETURNED 7/8', 'THIS SET 9/10']);
  assert.equal(judge(dc, miss).msg, 'NEW SET OF 10', '7 of 10: a new set');
  assert.deepEqual([dc.counts.done, dc.counts.set, goalMet(dc.ch.goal, dc.counts)], [0, 0, false]);
  for (let i = 0; i < 8; i++) judge(dc, i === 3 ? miss : o({}));
  assert.equal(goalMet(dc.ch.goal, dc.counts), false, '7 of 8');
  judge(dc, o({}));
  assert.equal(goalMet(dc.ch.goal, dc.counts), true, '8 of 9: passed inside the set');
  const lr = drill('long-rally');
  assert.deepEqual(judge(lr, o({ returned: false, reason: 'missed', shots: 12 })), { msg: 'RALLY OF 12', good: false });
  assert.deepEqual([lr.counts.best, goalMet(lr.ch.goal, lr.counts)], [12, false]);
  assert.deepEqual(judge(lr, o({ shots: 20 })), { msg: '20 SHOTS!', good: true });
  assert.equal(goalMet(lr.ch.goal, lr.counts), true);
  assert.deepEqual(progressLines(lr.ch.goal, { done: 5, best: 12 }), ['THIS RALLY 5', 'BEST 12/20']);
});

/**
 * Play a drill with the CPU in the player's place (level 7's skill at the challenge's pace).
 * @param {string} id @param {(w: any) => void} [each]  called before every step
 */
function cpuPlays(id, each = () => {}) {
  const w = /** @type {any} */ (makeDrillWorld(/** @type {any} */ (challengeById(id)), { seed: 7 }));
  const skill = levelParams(7);
  for (const k of ['cpuReaction', 'cpuErrorStep', 'cpuSense', 'cpuTiming', 'cpuAimJitter', 'cpuSoftScale', 'cpuVolley']) {
    w.params[k] = skill[k];
  }
  const cpu = makeCpu(w, 0);
  /** @type {any[]} */
  const events = [];
  for (let i = 0; i < 40000 && w.phase !== 'over'; i++) {
    each(w);
    events.push(...stepDrill(w, cpuActions(cpu, w)));
  }
  return { w, events };
}

test('a drill played to the end: balls fed in turn, each judged, PASSED and the match-over event', () => {
  const { w, events } = cpuPlays('run-and-hit');
  const d = w.drill;
  assert.equal(w.phase, 'over', 'it ends');
  assert.ok(d.passed && d.counts.done >= 10, `passed: ${d.counts.done} returned of ${d.n}`);
  assert.ok(d.n <= 14, `in ${d.n} feeds`);
  assert.equal(d.n - d.misses, d.counts.done);
  assert.equal(events.filter(e => e.type === 'match').length, 1);
  assert.ok(events.some(e => e.type === 'hit' && e.side === 0), 'P1 hits the balls');
  assert.deepEqual([w.players[1].x, w.players[1].z], [PLAYER_LIMITS.xMax * FP, PLAYER_LIMITS.zMax * FP], 'P2 stays parked');
});

test('the white flash is on exactly when a press would be a clean hit (no stretch, dive, cramp or miss)', () => {
  let on = 0, frames = 0;
  cpuPlays('run-and-hit', w => {
    if (w.phase !== 'rally') return;
    frames++;
    const pl = w.players[0], turn = turnOf(w, 0), flash = inCleanReach(pl, w.ball, w.params, turn, w.drill.stats);
    if (flash) on++;
    if (pl.swing) { assert.equal(flash, false, 'not mid-swing'); return; }
    const { c, reach, kind, cramped } = pressContact(pl, w.ball, w.params, turn, w.drill.stats);
    assert.equal(flash, reach && kind === 'swing' && !cramped && !(c.flags & STRETCH_FLAG));
    if (flash && on % 7 === 1) {                           // and a press there really is a clean hit
      const copy = structuredClone(w);
      const ev = stepDrill(copy, { ...STILL, hard: true }).find(e => e.type === 'swing');
      assert.ok(ev && ev.type === 'swing' && ev.reach && ev.kind === 'swing' && !ev.cramped && !(ev.flags & STRETCH_FLAG));
    }
  });
  assert.ok(on > 20 && on < frames / 2, `on for ${on} of ${frames} rally frames`);
  const w = /** @type {any} */ (makeDrillWorld(/** @type {any} */ (challengeById('run-and-hit'))));
  assert.equal(inCleanReach(w.players[0], w.ball, w.params, { isP1: true, turnIsP1: false, mayStrike: false }), false,
    'never when it isn\'t your ball');
});

test('the serve drill: a serve from the box, the target box moving on after each', () => {
  const w = /** @type {any} */ (makeDrillWorld(/** @type {any} */ (challengeById('serve'))));
  assert.equal(w.phase, 'serve');
  assert.deepEqual(w.drill.target, serveTargetBox(0));
  let i = 0;
  while (w.drill.n === 0 && i++ < 3000) stepDrill(w, i === 60 ? { ...STILL, hard: true } : STILL);
  assert.equal(w.drill.n, 1, 'one serve, judged');
  while (w.drill.phase === 'wait' && i++ < 3000) stepDrill(w, STILL);
  assert.deepEqual(w.drill.target, serveTargetBox(1), 'the next serve, the next box');
  assert.equal(w.match.box, 'left');
});

test('the ticks and practice level: recorded once, the level moves up when its list is done, saved and loaded', () => {
  const p = newProgress();
  assert.deepEqual(p, { passed: [], level: 0, found: false });
  const beg = challengesOf(0);
  assert.equal(recordPass(p, beg[0]), true);
  assert.equal(recordPass(p, beg[0]), false, 'a second pass changes nothing');
  assert.equal(recordPass(p, challengesOf(1)[0]), true, 'any challenge can be played and ticked');
  assert.equal(p.level, 0);
  for (const c of beg) recordPass(p, c);
  assert.equal(p.level, 1, 'Beginner done: Improver');
  for (const c of challengesOf(1)) recordPass(p, c);
  assert.equal(p.level, 2, 'Improver done: Advanced (S25)');
  for (const c of challengesOf(2)) recordPass(p, c);
  assert.equal(p.level, 3, 'Advanced done: Expert');
  for (const c of challengesOf(3)) recordPass(p, c);
  assert.equal(p.level, 3, 'Expert is the top');
  /** @type {Record<string, string>} */
  const kept = {};
  const store = { getItem: (/** @type {string} */ k) => kept[k] ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => { kept[k] = v; } };
  assert.equal(savePractice(store, p), true);
  assert.deepEqual(loadPractice(store), p);
  assert.equal(savePractice(null, p), false, 'storage blocked');
  kept[PRACTICE_KEY] = JSON.stringify({ version: 1, passed: ['serve', 'gone', 3], level: 1 });
  assert.deepEqual(loadPractice(store), { passed: ['serve'], level: 1, found: false }, 'unknown ids dropped; a save from before S26');
  for (const bad of ['{', '{"version":2,"passed":[]}', '{"version":1,"passed":[],"level":9}']) {
    kept[PRACTICE_KEY] = bad;
    const l = loadPractice(store);
    assert.ok(l.level === 0 && (bad.includes('"level":9') || l.passed.length === 0), bad);
  }
  assert.deepEqual(loadPractice(null), newProgress());
});

/**
 * A ui with a roster, on the Practice Mode screen. Without a progress, one that has played FIND YOUR LEVEL (so the
 * screen opens on the list, as S24's did). @param {any} [progress]
 */
function onPractice(progress = { passed: [], level: 0, found: true }) {
  const ui = makeUi();
  setRoster(ui, ['alvarado', 'canales', 'sells', 'zain']);
  ui.rand = () => 0.6;
  setPractice(ui, progress);
  run(ui, ['ok', 'down', 'ok']);                           // 1 PLAYER, PRACTICE MODE
  assert.equal(ui.screen, 'practice');
  return ui;
}

test('the menus: 1 PLAYER holds MATCH and PRACTICE MODE; Practice opens on your level and its first challenge left', () => {
  assert.deepEqual(TITLE_ITEMS, ['1 PLAYER', '2 PLAYERS', 'OPTIONS', 'FEEDBACK', 'GO TO HOME']);
  assert.deepEqual(MODE_ITEMS[0], ['MATCH', 'PRACTICE MODE']);
  const ui = onPractice();
  assert.deepEqual([ui.practice.tab, ui.sel], [0, 0], 'Beginner, RUN AND HIT');
  run(ui, ['right']);
  assert.deepEqual([ui.practice.tab, ui.sel], [1, 0], 'Improver');
  run(ui, ['right', 'right', 'right']);
  assert.equal(ui.practice.tab, 3, 'stops at Expert');
  assert.deepEqual(practiceList(ui).map(c => c.id), ['pressure', 'level-10', 'level-11', 'comeback']);
  run(ui, ['down', 'down', 'down']);
  assert.equal(practiceList(ui)[ui.sel].id, 'comeback');
  run(ui, ['left']);
  assert.deepEqual([ui.practice.tab, ui.sel], [2, 0], 'Advanced, BACK CORNERS');
  run(ui, ['back']);
  assert.deepEqual([ui.screen, ui.sel], ['modes', 1], 'back on PRACTICE MODE');
  run(ui, ['back']);
  assert.deepEqual([ui.screen, ui.sel], ['title', 0]);
  // a saved level and ticks: opens on Improver, on its first challenge without a tick
  const p = { passed: ['run-and-hit', 'no-flash'], level: 1 };
  const again = onPractice(p);
  assert.deepEqual([again.practice.tab, again.sel], [1, 1], 'Improver, CORNERS');
  // taps: a tab, then a row
  assert.equal(tap(again, PRACTICE_TAB + 0), null);
  assert.equal(again.practice.tab, 0);
  assert.equal(tap(again, 2), null);
  assert.equal(again.screen, 'select', 'a tapped row is played');
  assert.equal(again.practice.ch?.id, 'serve');
});

test('a drill: characters (P1 only) → controllers → play; pause says START AGAIN and QUIT TO PRACTICE', () => {
  const ui = onPractice();
  run(ui, ['down']);
  assert.deepEqual(run(ui, ['ok']), [null]);
  assert.equal(ui.screen, 'select');
  assert.equal(ui.practice.ch?.id, 'hard-and-soft');
  assert.ok(isDrill(ui));
  assert.equal(selectLine(ui), 'PRACTICE MODE: HARD AND SOFT');
  const at = ui.pick.at[1];
  run(ui, ['down']);
  assert.equal(ui.pick.at[1], at, 'no CPU to roll in a drill');
  assert.deepEqual(run(ui, ['ok']), ['prepare']);
  assert.equal(ui.settings.players, 1);
  assert.deepEqual(run(ui, ['ok']), ['start']);
  run(ui, ['back']);
  assert.equal(ui.screen, 'pause');
  assert.deepEqual(pauseLabels(ui).filter(l => l.startsWith('START') || l.startsWith('QUIT')),
    [PAUSE_PRACTICE.restart, PAUSE_PRACTICE.quit]);
  ui.sel = pauseLabels(ui).indexOf(PAUSE_PRACTICE.quit);
  assert.deepEqual(run(ui, ['ok']), ['quit']);
  assert.deepEqual([ui.screen, ui.practice.tab, ui.sel, ui.practice.ch], ['practice', 0, 1, null], 'back on HARD AND SOFT');
});

test('the result: passed (ticked, saved once), NEXT CHALLENGE, TRY AGAIN, BACK TO PRACTICE; a lost game is NOT YET', () => {
  const ui = onPractice();
  run(ui, ['ok', 'ok', 'ok']);                             // RUN AND HIT, the character, the controllers
  assert.equal(ui.screen, 'flash', 'the flash card first (S28b)');
  run(ui, ['ok']);
  assert.equal(ui.screen, 'match');
  assert.equal(matchOver(ui, { winner: 0, scores: [0, 0], passed: true }), 'psave', 'the first pass is saved');
  assert.deepEqual(ui.practice.progress.passed, ['run-and-hit']);
  assert.deepEqual(resultItems(ui), [PRACTICE_RESULT.next, PRACTICE_RESULT.again, PRACTICE_RESULT.back]);
  assert.deepEqual(practiceLines(/** @type {any} */ (ui.practice.last), /** @type {any} */ ({ match: { winner: 0 } }), []),
    { head: 'PASSED! RUN AND HIT', lines: ['You can run and hit!', PRACTICE_RESULT_TEXT.ticked] });
  ui.sel = 1;
  assert.deepEqual(run(ui, ['ok']), ['rematch'], 'TRY AGAIN');
  assert.equal(ui.screen, 'flash', 'TRY AGAIN shows the flash card again');
  run(ui, ['ok']);
  assert.equal(matchOver(ui, { winner: 0, scores: [0, 0], passed: true }), null, 'passed again: nothing new to save');
  ui.sel = 0;
  assert.deepEqual(run(ui, ['ok']), ['prepare'], 'NEXT CHALLENGE: straight to the controllers');
  assert.equal(ui.practice.ch?.id, 'hard-and-soft');
  assert.equal(nextChallenge(/** @type {any} */ (challengeById('shorter-reach')))?.id, 'no-flash', 'on into Improver');
  assert.equal(nextChallenge(CHALLENGES[CHALLENGES.length - 1]), null);
  // a match challenge lost
  const m = onPractice();
  run(m, ['down', 'down', 'down', 'down', 'ok']);           // FIRST RALLY
  assert.equal(m.practice.ch?.kind, 'match');
  assert.ok(!isDrill(m));
  run(m, ['ok', 'ok', 'ok']);                                 // the character, the controllers, the flash card
  assert.equal(matchOver(m, { winner: 1, scores: [3, 5] }), null);
  assert.deepEqual(resultItems(m), [PRACTICE_RESULT.again, PRACTICE_RESULT.back]);
  assert.equal(practiceLines(/** @type {any} */ (m.practice.last), /** @type {any} */ ({ match: { winner: 1, scores: [3, 5] } }),
    ['Mr. Sells', 'Coach Zain']).head, 'NOT YET: FIRST RALLY');
  m.sel = 1;
  assert.deepEqual(run(m, ['ok']), ['quit']);
  assert.deepEqual([m.screen, m.sel], ['practice', 4]);
  assert.deepEqual(m.practice.progress.passed, []);
  // the last Beginner challenge passed moves your level up, and the result says so
  const u = onPractice({ passed: challengesOf(0).slice(0, 5).map(c => c.id), level: 0 });
  run(u, ['ok', 'ok', 'ok', 'ok']);                         // with the flash card
  assert.equal(u.practice.ch?.id, 'shorter-reach', 'opens on the one without a tick');
  matchOver(u, { winner: 0, scores: [0, 0], passed: true });
  assert.equal(u.practice.progress.level, 1);
  assert.equal(practiceLines(/** @type {any} */ (u.practice.last), /** @type {any} */ ({ match: {} }), []).lines[1],
    PRACTICE_RESULT_TEXT.up + 'IMPROVER');
});

test('S28b: the flash card before each flash challenge (from the controllers, TRY AGAIN and START AGAIN), not the others', () => {
  const ui = onPractice();
  run(ui, ['ok', 'ok']);                                   // RUN AND HIT, the character: the controllers
  assert.ok(flashCard(ui));
  assert.deepEqual(run(ui, ['ok']), ['start']);
  assert.equal(ui.screen, 'flash');
  assert.ok(showsMatch(ui), 'the court is drawn behind it');
  assert.equal(autoPause(ui), false, 'nothing is playing yet');
  assert.deepEqual(run(ui, ['back']), [null]);
  assert.equal(ui.screen, 'pause', 'back: the pause menu');
  ui.sel = pauseLabels(ui).indexOf(PAUSE_PRACTICE.restart);
  assert.deepEqual(run(ui, ['ok']), ['restart']);
  assert.equal(ui.screen, 'flash', 'START AGAIN: the card again');
  assert.deepEqual(tap(ui, null), null);
  assert.equal(ui.screen, 'match', 'a tap plays');
  run(ui, ['back']);
  ui.sel = 0;
  run(ui, ['ok']);
  assert.equal(ui.screen, 'match', 'resuming skips it');
  // Start (Enter, a pad's Start) plays too
  run(ui, ['back']);
  ui.sel = pauseLabels(ui).indexOf(PAUSE_PRACTICE.restart);
  run(ui, ['ok', 'start']);
  assert.equal(ui.screen, 'match');
  // every flash challenge has it, no other one does, and FIND YOUR LEVEL doesn't
  for (const c of [...CHALLENGES, FIND_LEVEL]) {
    const u = onPractice();
    u.practice.ch = c;
    assert.equal(flashCard(u), c.flash, c.id);
  }
  const n = onPractice();
  run(n, ['right', 'ok', 'ok', 'ok']);                     // Improver: NO FLASH, straight in
  assert.equal(n.practice.ch?.id, 'no-flash');
  assert.equal(n.screen, 'match');
});

test('S28b: Pressure speeds up every 3 in a row, to 4 steps past level 9\'s pace; a miss starts it at the start pace', () => {
  const ch = /** @type {any} */ (challengeById('pressure'));
  assert.deepEqual(ch.speedUp, { every: 3, steps: 4 });
  assert.ok(CHALLENGES.every(c => c === ch || !c.speedUp), 'only Pressure');
  const w = makeDrillWorld(ch), base = levelParams(9);
  const steps = [0, 1, 2, 3, 5, 6, 8, 9, 12, 14, 40].map(done => { w.drill.counts.done = done; return paceStep(w.drill); });
  assert.deepEqual(steps, [0, 0, 0, 1, 1, 2, 2, 3, 4, 4, 4]);
  assert.equal(fasterParams(base, 2).speed, levelParams(11).speed, 'two steps: level 11\'s pace');
  assert.equal(fasterParams(base, 2).gravity, levelParams(11).gravity);
  assert.equal(fasterParams(base, 4).speed, base.speed + 4 * PACE_STEP.speed);
  assert.equal(fasterParams(base, 0), base);
  assert.equal(base.speed, levelParams(9).speed, 'the base is kept');
  w.drill.counts.done = 0;
  const toFeed = () => { for (let i = 0; i < 2000 && w.drill.phase !== 'feed'; i++) stepDrill(w, STILL); };
  const toEnd = () => { const n = w.drill.n; for (let i = 0; i < 2000 && w.drill.n === n; i++) stepDrill(w, STILL); };
  toFeed();
  assert.equal(w.params.speed, base.speed, 'the first feed: level 9\'s pace');
  toEnd();                                                 // missed
  w.drill.counts.done = 7;                                 // as if 7 in a row
  toFeed();
  assert.equal(w.params.speed, base.speed + 2 * PACE_STEP.speed);
  const spot = ch.feeds[w.drill.n % ch.feeds.length], l = /** @type {any} */ (w.landing);
  assert.ok(Math.abs(l.x - spot.x) <= 2 && Math.abs(l.z - spot.z) <= 2, `the faster feed still lands on its spot (${l.x}, ${l.z})`);
  toEnd();
  assert.equal(w.drill.counts.done, 0, 'the miss starts the run again');
  toFeed();
  assert.equal(w.params.speed, base.speed, 'and the pace');
  assert.equal(levelParams(9).speed, base.speed);
  const other = makeDrillWorld(/** @type {any} */ (challengeById('back-corners')));
  other.drill.counts.done = 9;
  assert.equal(paceStep(other.drill), 0, 'other drills keep their pace');
});

test('Practice Mode\'s words are in the font and fit', () => {
  const fonts = parseFonts(JSON.parse(fs.readFileSync('public/hogg-squash/assets/font.json', 'utf8')));
  /** @param {string} font @param {string} line @param {number} max */
  const fits = (font, line, max) => {
    for (const ch of line) if (ch !== ' ') assert.ok(glyphFor(fonts[font], ch), `${font} has ${ch} (${line})`);
    assert.ok(measureWith(fonts, font, line) <= max, `${font} "${line}" fits in ${max} px`);
  };
  const L = PRACTICE_LAYOUT;
  fits('large-red', PRACTICE_TEXT.heading, L.w);
  fits('large-white', PRACTICE_TEXT.find, L.w);
  for (const t of [PRACTICE_TEXT.findNote, ...PRACTICE_TEXT.coming]) fits('small-grey', t, L.w - 24);
  fits('small', PRACTICE_TEXT.hint, L.w - 16);
  fits('small-grey', PRACTICE_TEXT.found, L.w - 24);
  for (const a of FIND_LEVEL.about) fits('small', a, L.w - 24);
  fits('small-grey', challengeLine(FIND_LEVEL), L.w - 24);
  fits('large-white', PRACTICE_RESULT_TEXT.yours + 'IMPROVER', 400);
  for (const t of [...Object.values(FIND_WHY), PRACTICE_RESULT_TEXT.none, PRACTICE_RESULT_TEXT.won + '11–10',
    ...CHALLENGES.map(c => PRACTICE_RESULT_TEXT.tryFirst + c.name)]) fits('small-grey', t, 400);
  for (const c of CHALLENGES) fits('large-white', PRACTICE_RESULT.tryIt + c.name, 400);   // the result's first item
  fits('large-white', PRACTICE_RESULT.replay, 400);
  fits('large-red', FLASH_TEXT.heading, 600);                // S28b: the flash card, over the court
  for (const l of [...FLASH_TEXT.lines, FLASH_TEXT.hint]) fits('small', l, 600 - 2 * FLASH_LAYOUT.PAD);
  fits('small-grey', FLASH_TEXT.touchHint, 600);
  for (let n = 1; n <= 4; n++) fits('small-red', fasterLine(n), 72);
  fits('small', PRACTICE_TEXT.touch, L.w - 16);
  fits('large-white', PRACTICE_LEVELS.join(' '.repeat(5)), L.w - 60);
  for (const c of CHALLENGES) {
    fits('large-white', c.name, L.x + L.w - L.NAME_X - 20);
    for (const a of c.about) fits('small', a, L.w - 24);
    fits('small-grey', challengeLine(c), L.w - 24);
    fits('small-red', c.pass, 200);                            // the drill's wall note (220 px wide)
    fits('small', c.pass, 400);
    fits('small-grey', `PRACTICE MODE: ${c.name}`, 580);
    for (const l of progressLines(c.goal, goalCounts(c.goal))) {
      const cut = l.lastIndexOf(' ');
      fits('small-grey', l.slice(0, cut), 72);
      fits('large-white', l.slice(cut + 1).replace(/\d+\//, '10/'), 72);
    }
  }
  const longest = Math.max(...PRACTICE_LEVELS.map((_, i) => challengesOf(i).length));
  assert.ok(longest * L.ROW + L.LIST_Y <= L.ABOUT_Y - 4, 'the longest list stays above the notes');
  for (const m of ['ON TARGET!', 'MISSED THE BOX', 'GOOD!', 'VOLLEY!', 'IT BOUNCED FIRST', 'HARD AND DEEP!', 'SOFT AND SHORT!',
    'HARD, BUT SHORT', 'SOFT, BUT DEEP', 'ACROSS!', 'DOWN THE WALL!', 'MISSED', 'GOOD LENGTH!', 'TOO SHORT', 'THAT WAS SOFT',
    'TIGHT DROP!', 'NOT TIGHT', 'TOO DEEP', 'THAT WAS HARD', 'NEW SET OF 10', 'RALLY OF 19', '20 SHOTS!']) fits('large-white', m, 220);
  fits('huge-red', DRILL_TEXT.passed, 220);
  for (const t of [DRILL_TEXT.ready, DRILL_TEXT.serve, DRILL_TEXT.receive, DRILL_TEXT.rally]) fits('small', t, 220);
  for (const t of [DRILL_TEXT.feeder, 'level 11 pace', DRILL_TEXT.bot, 'level 11', DRILL_TEXT.practice, ...PRACTICE_LEVELS,
    `${DRILL_TEXT.rallies} 99`, `${DRILL_TEXT.misses} 99`]) fits('small', t, 72);   // a side margin
  for (const t of [...MODE_ITEMS.flat(), 'PRACTICE MODE']) fits('large-white', t, 306);
  fits('small', MODES_HINT, 600);
  fits('small', MODES_TOUCH_HINT, 600);
  for (const t of [PRACTICE_RESULT_TEXT.ticked, PRACTICE_RESULT_TEXT.up + 'IMPROVER', ...Object.values(PAUSE_PRACTICE),
    ...Object.values(PRACTICE_RESULT)]) fits(t === t.toUpperCase() ? 'large-white' : 'small', t, 400);
  assert.equal(DRILL_TIMING.MESSAGE < DRILL_TIMING.GAP, true, 'a verdict is gone before the next ball');
});

/**
 * Play a bot drill (S25) with a strong CPU in the player's place (level 11's skill) against the drill's bot.
 * @param {any} ch @param {number} [steps]
 */
function cpuPlaysBot(ch, steps = 120000) {
  const w = /** @type {any} */ (makeDrillWorld(ch, { seed: 5, botStats: { speed: 9, reach: 9, power: 9 } }));
  const skill = levelParams(11), own = { ...w.params };
  for (const k of ['cpuReaction', 'cpuErrorStep', 'cpuSense', 'cpuTiming', 'cpuAimJitter', 'cpuSoftScale', 'cpuVolley']) {
    own[k] = skill[k];
  }
  const me = makeCpu({ ...w, params: own }, 0), bot = makeCpu(w, 1);
  /** @type {any[]} */
  const events = [], serves = [];
  for (let i = 0; i < steps && w.phase !== 'over'; i++) {
    const keep = w.params;
    w.params = own;                                        // P1's CPU plans with level 11's skill
    const a1 = cpuActions(me, w);
    w.params = keep;
    const ev = stepDrill(w, a1, cpuActions(bot, w));
    for (const e of ev) if (e.type === 'serve') serves.push({ side: e.side, box: w.match.box });
    events.push(...ev);
  }
  return { w, events, serves };
}

test('return of serve (S25): the bot serves every point, right box then left; a return to the wall counts', () => {
  const ch = /** @type {any} */ (challengeById('return-serve'));
  const fresh = /** @type {any} */ (makeDrillWorld(ch, { botStats: { speed: 9, reach: 9, power: 9 } }));
  assert.deepEqual(fresh.stats[1], BASE_STATS, 'the bot plays with 5s, whoever it looks like');
  assert.deepEqual([fresh.match.server, fresh.drill.phase, fresh.phase], [1, 'wait', 'point'], 'the bot serves, after a pause');
  assert.notDeepEqual([fresh.players[1].x, fresh.players[1].z], [PLAYER_LIMITS.xMax * FP, PLAYER_LIMITS.zMax * FP], 'not parked');
  const { w, events, serves } = cpuPlaysBot(ch);
  const d = w.drill;
  assert.equal(w.phase, 'over', 'it ends, passed');
  assert.ok(d.passed && d.counts.done >= 10, `${d.counts.done} in a row of ${d.n}`);
  assert.ok(serves.length === d.n && serves.every(s => s.side === 1), 'one serve a point, all the bot\'s');
  assert.deepEqual(serves.slice(0, 4).map(s => s.box), ['right', 'left', 'right', 'left']);
  assert.ok(events.filter(e => e.type === 'hit' && e.side === 0).length >= 10, 'P1 returns them');
  assert.equal(events.filter(e => e.type === 'match').length, 1);
  assert.deepEqual(w.match.scores, [0, 0], 'no score is kept');
});

test('long rally (S25): every shot to the wall counts, the serve too; it passes the moment a rally reaches the goal', () => {
  const base = /** @type {any} */ (challengeById('long-rally'));
  const ch = { ...base, goal: { type: 'rally', count: 6 } };     // a shorter goal, so the test is quick
  const { w, events } = cpuPlaysBot(ch);
  const d = w.drill;
  assert.equal(w.phase, 'over');
  assert.ok(d.passed && d.counts.best >= 6 && d.shots === 6, `best ${d.counts.best}, last rally ${d.shots}`);
  assert.equal(d.msg, '6 SHOTS!');
  // the last rally's front-wall touches by a strike: the serve and five returns
  const lastServe = events.map(e => e.type).lastIndexOf('serve');
  const hits = events.slice(lastServe).filter(e => e.type === 'hit').length;
  assert.equal(hits, 5, 'the serve and five hits');
  assert.ok(events.some(e => e.type === 'hit' && e.side === 1), 'the bot plays its shots');
});

test('Comeback (S25): the game starts 0–7 down, the human serving; a win passes it', () => {
  const ch = /** @type {any} */ (challengeById('comeback'));
  const w = makeWorld({ target: ch.target, params: levelParams(ch.pace), cpu: [false, true] });
  applyStart(w, ch);
  assert.deepEqual([w.match.scores, w.match.server], [[0, 7], 0]);
  const other = makeWorld({ target: 11, cpu: [false, true] });
  applyStart(other, /** @type {any} */ (challengeById('level-11')));
  assert.deepEqual(other.match.scores, [0, 0], 'only a challenge with a start');
  const ui = onPractice();
  run(ui, ['right', 'right', 'right', 'down', 'down', 'down', 'ok']);
  assert.equal(ui.practice.ch?.id, 'comeback');
  assert.ok(!isDrill(ui));
  run(ui, ['ok', 'ok']);
  assert.equal(matchOver(ui, { winner: 0, scores: [11, 9] }), 'psave');
  assert.deepEqual(ui.practice.progress.passed, ['comeback']);
});

test('a bot drill is set up as a game is: both sides on the characters screen, the CPU can be rolled', () => {
  const ui = onPractice();
  run(ui, ['right', 'right', 'down', 'down', 'down', 'down', 'ok']);   // Advanced, RETURN OF SERVE
  assert.equal(ui.practice.ch?.id, 'return-serve');
  assert.ok(!isDrill(ui), 'it has an opponent');
  const at = ui.pick.at[1];
  run(ui, ['down']);
  assert.notEqual(ui.pick.at[1], at, 'another CPU character');
  assert.deepEqual(run(ui, ['ok']), ['prepare']);
});

test('S25\'s setup lines and wall intros', () => {
  const line = (/** @type {string} */ id) => challengeLine(/** @type {any} */ (challengeById(id)));
  assert.equal(line('return-serve'), 'A level-9 bot with 5 in every stat serving, no flash');
  assert.equal(line('long-rally'), 'Rallying with a level-9 bot with 5 in every stat, no flash');
  assert.equal(line('comeback'), 'A level-9 bot with 5 in every stat, first to 11, from 0–7, no flash');
  assert.equal(line('back-corners'), 'Balls fed to you, at level-9 pace, no flash');
  assert.deepEqual(['run-and-hit', 'serve', 'return-serve', 'long-rally'].map(id => drillIntro(/** @type {any} */ (challengeById(id)))),
    [DRILL_TEXT.ready, DRILL_TEXT.serve, DRILL_TEXT.receive, DRILL_TEXT.rally]);
});

test('FIND YOUR LEVEL (S26): a game to 11 against a level-5 bot on 5s, no flash; not on any list', () => {
  assert.deepEqual([FIND_LEVEL.kind, FIND_LEVEL.pace, FIND_LEVEL.target, FIND_LEVEL.botBase, FIND_LEVEL.flash], ['match', 5, 11, true, false]);
  assert.ok(isFind(FIND_LEVEL) && !CHALLENGES.includes(FIND_LEVEL) && !CHALLENGES.some(isFind));
  assert.equal(challengeLine(FIND_LEVEL), 'A level-5 bot with 5 in every stat, first to 11, no flash');
});

test('the lost points: your tins (and balls down), outs, and the balls you didn\'t get back, deep or short', () => {
  assert.deepEqual([lossKind('tin', 150), lossKind('down', null), lossKind('out', 40), lossKind('notUp', 150),
    lossKind('notUp', LINES.SHORT_Z), lossKind('notUp', null)], ['tin', 'tin', 'out', 'deep', 'drops', 'deep']);
  const log = makeLossLog();
  const ev = (/** @type {any[]} */ ...e) => logLosses(log, /** @type {any} */ (e));
  ev({ type: 'serve', side: 1, button: 'hard' });
  ev({ type: 'ball', ev: 'frontWall', x: 0, y: 80, z: 0 }, { type: 'ball', ev: 'floor', x: 50, y: 0, z: 160 });
  ev({ type: 'ball', ev: 'floor', x: 50, y: 0, z: 170 }, { type: 'rally', winner: 1, reason: 'notUp', scores: [0, 1] });
  ev({ type: 'hit', side: 1 }, { type: 'ball', ev: 'floor', x: 90, y: 0, z: 50 },
    { type: 'ball', ev: 'floor', x: 92, y: 0, z: 60 }, { type: 'rally', winner: 1, reason: 'notUp', scores: [0, 2] });
  ev({ type: 'hit', side: 0 }, { type: 'rally', winner: 1, reason: 'tin', scores: [0, 3] });
  ev({ type: 'hit', side: 0 }, { type: 'rally', winner: 0, reason: 'notUp', scores: [1, 3] });
  assert.deepEqual(log.lost, { deep: 1, drops: 1, tin: 1, out: 0 }, 'the first landing counts; points you won don\'t');
});

test('the placing (S28b): a lost game or the bot on 6+ is Beginner; 4–5 Improver, 2–3 Advanced, 0–1 Expert', () => {
  assert.deepEqual(FIND_PLACES, { IMPROVER: 5, ADVANCED: 3, EXPERT: 1 });
  assert.deepEqual([[5, 11], [10, 12], [11, 9], [11, 6], [11, 5], [11, 4], [11, 3], [11, 2], [11, 1], [11, 0], [13, 11]]
    .map(sc => placeLevel(/** @type {any} */ (sc))), [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 0], '11–1 is Expert (the owner, CP-M)');
});

test('the placing, played: the reference beginner lands mostly below Expert, a strong CPU on Expert', () => {
  const play = (/** @type {(w: any) => (w: any) => any} */ make, /** @type {number} */ seed) => {
    const w = makeWorld({ target: 11, seed, params: levelParams(FIND_LEVEL.pace), cpu: [false, true] });
    const me = make(w), bot = makeCpu(w, 1);
    for (let i = 0; i < 300000 && w.phase !== 'over'; i++) stepWorld(w, me(w), cpuActions(bot, w));
    return placeLevel(w.match.scores);
  };
  const ref = Array.from({ length: 12 }, (_, g) => play(w => { const r = makeRef(w, 0); return ww => refActions(r, ww); }, 500 + g));
  const strong = Array.from({ length: 12 }, (_, g) => play(w => {
    const own = { ...w.params }, sk = levelParams(11);
    for (const k of ['cpuReaction', 'cpuErrorStep', 'cpuSense', 'cpuTiming', 'cpuAimJitter', 'cpuSoftScale', 'cpuVolley']) own[k] = sk[k];
    const c = makeCpu({ ...w, params: own }, 0);
    return ww => { const keep = ww.params; ww.params = own; const a = cpuActions(c, ww); ww.params = keep; return a; };
  }, 500 + g));
  assert.ok(ref.filter(l => l <= 2).length >= ref.length * 0.7, `reference: ${ref.join(' ')}`);
  assert.ok(ref.filter(l => l === 3).length < ref.length / 3, `reference: ${ref.join(' ')}`);
  assert.ok(strong.filter(l => l === 3).length > strong.length * 0.7, `level-11 CPU: ${strong.join(' ')}`);
});

test('the suggestion: the kind of point lost most, on your new level (ties: deep, drops, tin, out); none lost: the hardest', () => {
  const lost = (/** @type {any} */ x) => ({ deep: 0, drops: 0, tin: 0, out: 0, ...x });
  assert.deepEqual([suggestChallenge(0, lost({ drops: 4, deep: 2 })).ch.id, suggestChallenge(0, lost({ drops: 4 })).kind], ['run-and-hit', 'drops']);
  assert.equal(suggestChallenge(2, lost({ drops: 3, tin: 3 })).ch.id, 'drop-chase', 'a tie goes to drops before tins');
  assert.equal(suggestChallenge(3, lost({ out: 2 })).ch.id, 'length');
  assert.deepEqual(suggestChallenge(3, lost({})), { kind: null, ch: challengesOf(3)[challengesOf(3).length - 1] });
  for (const ids of Object.values(FIND_SUGGEST)) {
    assert.equal(ids.length, PRACTICE_LEVELS.length);
    ids.forEach((id, lv) => assert.ok(challengeById(id) && /** @type {any} */ (challengeById(id)).level <= lv, id));
  }
  const p = { passed: ['serve'], level: 3, found: false };
  recordFound(p, 1);
  assert.deepEqual(p, { passed: ['serve'], level: 1, found: true }, 'it can move you down; the ticks stay');
});

test('the Practice Mode screen: a first visit opens on FIND YOUR LEVEL; up and down move through it; it plays', () => {
  const ui = onPractice({ passed: [], level: 0, found: false });
  assert.ok(ui.practice.find, 'first visit');
  assert.ok(!onPractice({ passed: ['serve'], level: 0, found: false }).practice.find, 'something passed: the list');
  run(ui, ['down']);
  assert.deepEqual([ui.practice.find, ui.sel], [false, 0]);
  run(ui, ['up']);
  assert.ok(ui.practice.find, 'up from the first challenge');
  run(ui, ['up']);
  assert.deepEqual([ui.practice.find, ui.sel], [false, challengesOf(0).length - 1], 'and on to the last');
  run(ui, ['down']);
  assert.ok(ui.practice.find, 'down from the last');
  run(ui, ['right']);
  assert.ok(ui.practice.find && ui.practice.tab === 1, 'the tabs change under it');
  assert.deepEqual(run(ui, ['ok']), [null]);
  assert.deepEqual([ui.screen, ui.practice.ch], ['select', FIND_LEVEL]);
  assert.ok(!isDrill(ui), 'a game: both sides');
  assert.equal(selectLine(ui), 'PRACTICE MODE: FIND YOUR LEVEL');
  run(ui, ['ok', 'ok']);
  assert.equal(ui.screen, 'match');
  run(ui, ['back']);                                        // pause, QUIT TO PRACTICE: back on FIND YOUR LEVEL
  ui.sel = pauseLabels(ui).indexOf(PAUSE_PRACTICE.quit);
  assert.deepEqual(run(ui, ['ok']), ['quit']);
  assert.deepEqual([ui.screen, ui.practice.find, ui.practice.tab], ['practice', true, 1]);
  assert.deepEqual(ui.practice.progress, { passed: [], level: 0, found: false }, 'unfinished: nothing saved');
  // a tap on it plays it too
  const t = onPractice();
  assert.ok(!t.practice.find);
  assert.equal(tap(t, PRACTICE_FIND), null);
  assert.deepEqual([t.screen, t.practice.ch], ['select', FIND_LEVEL]);
});

test('FIND YOUR LEVEL\'s result: placed and saved, the score, why, and TRY the suggested challenge', () => {
  const ui = onPractice({ passed: ['run-and-hit'], level: 0, found: false });
  run(ui, ['up', 'up', 'ok', 'ok', 'ok']);
  assert.equal(ui.practice.ch, FIND_LEVEL);
  assert.equal(matchOver(ui, { winner: 0, scores: [11, 3], lost: { deep: 0, drops: 1, tin: 0, out: 0 } }), 'psave');
  assert.deepEqual(ui.practice.progress, { passed: ['run-and-hit'], level: 2, found: true }, 'Advanced, saved; no tick');
  assert.deepEqual(resultItems(ui), [PRACTICE_RESULT.tryIt + 'DROP CHASE', PRACTICE_RESULT.replay, PRACTICE_RESULT.back]);
  assert.deepEqual(practiceLines(/** @type {any} */ (ui.practice.last), /** @type {any} */ ({}), []), { head: 'YOUR LEVEL: ADVANCED',
    lines: ['You won 11–3', FIND_WHY.drops, PRACTICE_RESULT_TEXT.tryFirst + 'DROP CHASE'] });
  ui.sel = 0;
  assert.deepEqual(run(ui, ['ok']), ['prepare'], 'TRY DROP CHASE: straight to the controllers');
  assert.equal(ui.practice.ch?.id, 'drop-chase');
  // lost: Beginner, PLAY AGAIN replays it, BACK TO PRACTICE opens on your level
  const b = onPractice({ passed: [], level: 3, found: true });
  run(b, ['up', 'ok', 'ok', 'ok']);
  matchOver(b, { winner: 1, scores: [4, 11], lost: { deep: 6, drops: 1, tin: 4, out: 0 } });
  assert.equal(b.practice.progress.level, 0, 'placed down to Beginner');
  assert.equal(practiceLines(/** @type {any} */ (b.practice.last), /** @type {any} */ ({}), []).lines[0], 'You lost 4–11');
  b.sel = 1;
  assert.deepEqual(run(b, ['ok']), ['rematch'], 'PLAY AGAIN');
  matchOver(b, { winner: 0, scores: [11, 4], lost: { deep: 0, drops: 0, tin: 1, out: 1 } });
  assert.equal(b.practice.progress.level, 1);
  b.sel = 2;
  assert.deepEqual(run(b, ['ok']), ['quit']);
  assert.deepEqual([b.screen, b.practice.tab, b.practice.find, b.sel], ['practice', 1, false, 0], 'on Improver\'s first');
});
