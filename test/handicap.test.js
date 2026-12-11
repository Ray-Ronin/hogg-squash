// Handicaps (S27; node:test, run by npm test): the lowered stats (whole numbers, never below 1), the head start's
// score, the score panel's marks, the 2P HANDICAPS screen (title → 2 PLAYERS → MATCH → length → HANDICAPS → characters),
// that 1P matches and tournaments have none, and Practice Mode's DIFFICULTY row (NORMAL, HARDER, HARDEST) lowering the
// player's stats in drills and games alike (FIND YOUR LEVEL always NORMAL).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { HANDICAP_MAX, NO_HANDICAP, PRACTICE_DIFFICULTIES, lowerStats, headStartScores, handicapMarks, anyHandicap,
  keepStep } from '../public/hogg-squash/js/sim/handicap.js';
import { BASE_STATS, isStat } from '../public/hogg-squash/js/sim/stats.js';
import { makeMatch, scoreRally } from '../public/hogg-squash/js/sim/match.js';
import { challengeById, makeDrillWorld, FIND_LEVEL } from '../public/hogg-squash/js/sim/practice.js';
import { makeUi, navigate, tap, setRoster, matchOver, matchHandicaps, sideStats, practiceSteps, changeHandicap,
  handicapLabel, handicapNote, HCAP_ROWS, HCAP_NEXT, PRACTICE_DIFF, practiceList } from '../public/hogg-squash/js/ui/screens.js';
import { HANDICAP_TEXT, HANDICAP_LAYOUT, rowY } from '../public/hogg-squash/js/ui/handicap.js';
import { PRACTICE_TEXT, PRACTICE_LAYOUT, difficultyLine, challengeLine } from '../public/hogg-squash/js/ui/practice.js';
import { selectLine } from '../public/hogg-squash/js/ui/select.js';
import { parseFonts, glyphFor, measureWith } from '../public/hogg-squash/js/render/text.js';

/** @param {any} ui @param {string[]} navs */
const run = (ui, navs) => navs.map(n => navigate(ui, /** @type {any} */ (n)));

/** A ui on the 2P HANDICAPS screen (first to 9), with a roster of four. */
function onHandicaps() {
  const ui = makeUi();
  setRoster(ui, ['alvarado', 'canales', 'sells', 'zain']);
  run(ui, ['down', 'ok', 'ok', 'ok']);                     // 2 PLAYERS → MATCH → first to 9
  assert.equal(ui.screen, 'handicap');
  return ui;
}

test('lowered stats: one point off each stat a step, never below 1, always whole numbers', () => {
  assert.deepEqual(lowerStats(BASE_STATS, 0), BASE_STATS);
  assert.deepEqual(lowerStats(BASE_STATS, 2), { speed: 3, reach: 3, power: 3 });
  assert.deepEqual(lowerStats({ speed: 7, reach: 5, power: 3 }, 3), { speed: 4, reach: 2, power: 1 }, 'Coach Zain at −3');
  assert.deepEqual(lowerStats({ speed: 1, reach: 2, power: 10 }, 3), { speed: 1, reach: 1, power: 7 }, 'never below 1');
  assert.deepEqual(lowerStats(BASE_STATS, 9), lowerStats(BASE_STATS, HANDICAP_MAX), 'at most 3 steps');
  for (let s = 1; s <= 10; s++) for (let n = 0; n <= 3; n++) {
    for (const v of Object.values(lowerStats({ speed: s, reach: s, power: s }, n))) assert.ok(isStat(v));
  }
  assert.equal(keepStep(-1), 0);
  assert.equal(keepStep(1.5), 0);
});

test('the head start: each side starts with the points the other gave; the game is still won by 2', () => {
  assert.deepEqual(headStartScores([NO_HANDICAP, NO_HANDICAP]), [0, 0]);
  assert.deepEqual(headStartScores([{ lower: 0, head: 3 }, NO_HANDICAP]), [0, 3], 'P1 gives 3: P2 starts 3 up');
  assert.deepEqual(headStartScores([{ lower: 1, head: 1 }, { lower: 0, head: 2 }]), [2, 1]);
  const m = makeMatch({ target: 5, server: 0 });
  m.scores = headStartScores([{ lower: 0, head: 3 }, NO_HANDICAP]);
  scoreRally(m, 1);
  assert.equal(m.winner, null, '4–0 to P2 in a game to 5');
  scoreRally(m, 1);
  assert.equal(m.winner, 1, 'P2 wins 5–0');
});

test('the score panel\'s marks', () => {
  assert.deepEqual(handicapMarks(NO_HANDICAP), []);
  assert.deepEqual(handicapMarks({ lower: 2, head: 0 }), ['STATS –2']);
  assert.deepEqual(handicapMarks({ lower: 0, head: 1 }), ['GAVE 1 PT']);
  assert.deepEqual(handicapMarks({ lower: 3, head: 3 }), ['STATS –3', 'GAVE 3 PTS']);
  assert.equal(anyHandicap([NO_HANDICAP, NO_HANDICAP]), false);
  assert.equal(anyHandicap([NO_HANDICAP, { lower: 0, head: 1 }]), true);
});

test('the 2P HANDICAPS screen: opens on NEXT with everything off; each player chooses; kept for a rematch', () => {
  const ui = onHandicaps();
  assert.equal(ui.sel, HCAP_NEXT);
  assert.deepEqual(matchHandicaps(ui), [NO_HANDICAP, NO_HANDICAP], 'off by default');
  run(ui, ['down', 'right', 'right', 'down', 'right']);   // P1: stats −2, head start 1
  run(ui, ['down', 'down', 'right', 'right', 'right', 'right']);   // P2: head start 3 (stops at 3)
  assert.deepEqual(matchHandicaps(ui), [{ lower: 2, head: 1 }, { lower: 0, head: 3 }]);
  run(ui, ['left', 'left', 'left', 'left']);
  assert.equal(ui.settings.handicaps[1].head, 0, 'stops at OFF');
  assert.deepEqual(run(ui, ['down', 'ok']), [null, null], 'NEXT: the characters');
  assert.equal(ui.screen, 'select');
  assert.match(selectLine(ui), /WITH HANDICAPS/);
  assert.deepEqual(sideStats(ui, 0, { speed: 7, reach: 5, power: 3 }), { speed: 5, reach: 3, power: 1 });
  assert.deepEqual(sideStats(ui, 1, { speed: 7, reach: 5, power: 3 }), { speed: 7, reach: 5, power: 3 });
  navigate(ui, 'ok', 0);
  assert.equal(navigate(ui, 'ok', 1), 'prepare');
  run(ui, ['ok']);
  matchOver(ui, { winner: 0, scores: [9, 3] });
  assert.deepEqual(run(ui, ['ok']), ['rematch']);
  assert.deepEqual(matchHandicaps(ui), [{ lower: 2, head: 1 }, NO_HANDICAP], 'the rematch keeps them');
  ui.screen = 'select';
  ui.pick.locked = [false, false];
  run(ui, ['back']);
  assert.equal(ui.screen, 'handicap', 'back from the characters');
  assert.equal(ui.sel, HCAP_NEXT);
  run(ui, ['back']);
  assert.equal(ui.screen, 'length');
});

test('the HANDICAPS screen with taps: a row steps on and wraps; NEXT goes on', () => {
  const ui = onHandicaps();
  for (let i = 0; i < 4; i++) tap(ui, 0);
  assert.equal(ui.settings.handicaps[0].lower, 0, '1, 2, 3, then OFF again');
  tap(ui, 3);
  assert.equal(ui.settings.handicaps[1].head, 1);
  tap(ui, HCAP_NEXT);
  assert.equal(ui.screen, 'select');
  changeHandicap(ui, 99, 1);                               // not a row: nothing
  assert.deepEqual(ui.settings.handicaps[1], { lower: 0, head: 1 });
});

test('1P matches and tournaments have no handicaps, whatever 2P chose', () => {
  const ui = onHandicaps();
  run(ui, ['up', 'right']);                                // P2's head start 1
  ui.settings.players = 1;
  assert.deepEqual(matchHandicaps(ui), [NO_HANDICAP, NO_HANDICAP], '1P');
  ui.settings.players = 2;
  ui.tour.match = /** @type {any} */ ({ sides: [0, 1], cpu: [false, false] });
  assert.deepEqual(matchHandicaps(ui), [NO_HANDICAP, NO_HANDICAP], 'a tournament match');
});

test('Practice Mode\'s DIFFICULTY row: round and round with the challenges; left / right and OK change it', () => {
  const ui = makeUi();
  ui.practice.progress.found = true;
  run(ui, ['ok', 'down', 'ok']);                           // 1 PLAYER → PRACTICE MODE
  assert.equal(ui.screen, 'practice');
  const n = practiceList(ui).length;
  run(ui, Array(n - 1 - ui.sel).fill('down'));
  run(ui, ['down']);
  assert.equal(ui.practice.onDiff, true, 'down from the last challenge');
  assert.equal(practiceSteps(ui), 0, 'NORMAL');
  run(ui, ['right']);
  assert.equal(PRACTICE_DIFFICULTIES[ui.practice.diff].name, 'HARDER');
  assert.equal(ui.practice.tab, 0, 'left / right change the difficulty, not the tab');
  run(ui, ['right', 'right']);
  assert.equal(PRACTICE_DIFFICULTIES[ui.practice.diff].name, 'HARDEST', 'stops at HARDEST');
  run(ui, ['ok']);
  assert.equal(ui.practice.diff, 0, 'OK wraps to NORMAL');
  assert.equal(ui.screen, 'practice', 'OK on it plays nothing');
  run(ui, ['down']);
  assert.equal(ui.practice.find, true, 'down from DIFFICULTY: FIND YOUR LEVEL');
  run(ui, ['up']);
  assert.equal(ui.practice.onDiff, true, 'up from FIND YOUR LEVEL: DIFFICULTY');
  run(ui, ['up']);
  assert.equal(ui.sel, n - 1, 'up from DIFFICULTY: the last challenge');
  tap(ui, PRACTICE_DIFF);
  assert.equal(ui.practice.diff, 1, 'a tap steps it on');
});

test('the difficulty lowers your stats in drills and games (not the bot\'s); FIND YOUR LEVEL stays NORMAL', () => {
  const ui = makeUi();
  ui.practice.diff = 2;                                    // HARDEST: −3
  const short = /** @type {any} */ (challengeById('shorter-reach'));
  ui.practice.ch = short;
  assert.equal(matchHandicaps(ui)[0].lower, 3);
  const base = { speed: 5, reach: 5, power: 7 }, changed = sideStats(ui, 0, base);
  assert.deepEqual(changed, { speed: 2, reach: 1, power: 4 }, 'the challenge\'s reach −3, then −3 on everything');
  const d = makeDrillWorld(short, { stats: base, lower: matchHandicaps(ui)[0].lower });
  assert.deepEqual(d.stats[0], changed, 'the drill plays with the same stats');
  const game = /** @type {any} */ (challengeById('full-game'));
  ui.practice.ch = game;
  assert.deepEqual(sideStats(ui, 1, { speed: 7, reach: 5, power: 3 }), BASE_STATS, 'the bot keeps its 5s');
  ui.practice.ch = FIND_LEVEL;
  assert.equal(matchHandicaps(ui)[0].lower, 0, 'FIND YOUR LEVEL: NORMAL');
  assert.match(difficultyLine(ui, true), /NORMAL/);
  ui.practice.ch = game;
  assert.equal(difficultyLine(ui, false), ', HARDEST: your stats –3');
  assert.match(selectLine(ui), /HARDEST$/);
  ui.practice.diff = 0;
  assert.equal(difficultyLine(ui, false), '');
});

test('S27\'s words are in the font and fit', () => {
  const fonts = parseFonts(JSON.parse(fs.readFileSync('public/hogg-squash/assets/font.json', 'utf8')));
  const fits = (/** @type {any} */ font, /** @type {string} */ line, /** @type {number} */ max) => {
    for (const ch of line) if (ch !== ' ') assert.ok(glyphFor(fonts[font], ch), `${font} has ${ch} (${line})`);
    assert.ok(measureWith(fonts, font, line) <= max, `${font} "${line}" fits in ${max} px`);
  };
  const L = HANDICAP_LAYOUT;
  fits('large-red', HANDICAP_TEXT.heading, L.w);
  for (const l of HANDICAP_TEXT.note) fits('small-grey', l, L.w - 16);
  fits('small', HANDICAP_TEXT.hint, L.w - 16);
  for (const r of HCAP_ROWS) fits('large-white', r, L.VALUE_X - 60 - L.LABEL_X);
  for (let v = 0; v <= HANDICAP_MAX; v++) for (const k of /** @type {const} */ (['lower', 'head'])) fits('large-white', handicapLabel(k, v), 140);
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) fits('small', handicapNote({ lower: a, head: b }, 1), L.w - 16);
  for (let a = 0; a <= 3; a++) for (let b = 0; b <= 3; b++) for (const m of handicapMarks({ lower: a, head: b })) fits('small', m, 62);
  assert.ok(rowY(3) + 24 <= rowY(HCAP_NEXT) && rowY(HCAP_NEXT) + 24 <= L.NOTES_Y, 'the rows, NEXT and the notes keep apart');
  const P = PRACTICE_LAYOUT;
  fits('small', `${PRACTICE_TEXT.difficulty}     ${PRACTICE_DIFFICULTIES.map(d => d.name).join('    ')}`, P.w - 120);
  fits('small', PRACTICE_TEXT.diffHint, P.w - 16);
  const ui = makeUi();
  ui.practice.diff = 2;
  for (const c of [...practiceList(ui), /** @type {any} */ (challengeById('comeback'))]) {
    fits('small-grey', challengeLine(c) + difficultyLine(ui, false), P.w - 24);
  }
  fits('small-grey', challengeLine(FIND_LEVEL) + difficultyLine(ui, true), P.w - 24);
  for (const d of PRACTICE_DIFFICULTIES) fits('small-red', d.name, 70);
  assert.ok(P.LINE_Y + 11 + 9 <= P.DIFF_Y - 2 && P.DIFF_Y + 21 <= P.HINT_Y, 'PASSED, DIFFICULTY and the hint keep apart');
});
