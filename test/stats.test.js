// Character stats (S21): speed, reach and power, 1–10, 5 = as before (node:test, run by npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FP, makeBall, step, PLAYER } from '../public/hogg-squash/js/squash-physics.js';
import { BASE_STATS, STAT_NAMES, statPct, isStat, readStats, parseStatsQuery } from '../public/hogg-squash/js/sim/stats.js';
import { makePlayer, stepPlayer, shotFor, runSpeed, liftPct, DROP } from '../public/hogg-squash/js/sim/player.js';
import { makeWorld, stepWorld, defaultParams } from '../public/hogg-squash/js/sim/world.js';
import { makeCpu, cpuActions, planContact, runFrames, CPU } from '../public/hogg-squash/js/sim/cpu.js';
import { paramsFor } from '../public/hogg-squash/js/sim/difficulty.js';
import { makeTournament, nextMatch, recordResult, skipMatch, matchStats, matchWorld, playOut } from '../public/hogg-squash/js/sim/tournament.js';

const P = defaultParams();
const NO_KEYS = Object.freeze({ up: false, down: false, left: false, right: false, hard: false, soft: false });
const keys = (...names) => ({ ...NO_KEYS, ...Object.fromEntries(names.map(n => [n, true])) });
const MY_TURN = { isP1: true, turnIsP1: true, mayStrike: true };
const S = (speed, reach, power) => ({ speed, reach, power });

/** A CPU-against-CPU match played out, summed up: scores, frames, hits and a hash of every hit's ball. */
function playSummary(level, seed, stats) {
  const w = makeWorld({ target: 5, seed, params: paramsFor(level, false), cpu: [true, true], stats });
  const c = [makeCpu(w, 0), makeCpu(w, 1)];
  let hash = 0, hits = 0;
  while (w.phase !== 'over') {
    for (const e of stepWorld(w, cpuActions(c[0], w), cpuActions(c[1], w))) {
      if (e.type !== 'hit') continue;
      hits++;
      hash = (Math.imul(hash ^ (w.frame * 31 + e.side * 7 + e.aim), 0x01000193) ^ e.ball.vz ^ e.ball.vx) >>> 0;
    }
  }
  return { level, seed, scores: w.match.scores, frame: w.frame, hits, hash };
}

/** Recorded with 2.20.0 (before S21) on these seeds and levels; S22 moved every level two up (2.20.0's levels 1, 5,
 * 9 and 7 are now 3, 7, 11 and 9, their rows copied exactly), so this also proves the old rows are unchanged. */
const V2_20_0 = [
  { level: 3, seed: 11, scores: [4, 6], frame: 13358, hits: 114, hash: 1155123934 },
  { level: 7, seed: 22, scores: [4, 6], frame: 14335, hits: 156, hash: 1870603580 },
  { level: 7, seed: 12345, scores: [5, 1], frame: 8214, hits: 85, hash: 2236107868 },
  { level: 11, seed: 33, scores: [5, 1], frame: 14644, hits: 262, hash: 2336854373 },
  { level: 9, seed: -987654, scores: [5, 3], frame: 10258, hits: 138, hash: 581484284 },
];

test('5 in every stat plays exactly as 2.20.0: the same matches, hit for hit, given or not', () => {
  for (const want of V2_20_0) {
    assert.deepEqual(playSummary(want.level, want.seed), want, `no stats, level ${want.level} seed ${want.seed}`);
    assert.deepEqual(playSummary(want.level, want.seed, [S(5, 5, 5), S(5, 5, 5)]), want, `5s given, level ${want.level}`);
  }
});

test('a stat is a whole-number percentage of today\'s value: 1 → 80, 5 → 100, 10 → 125, 5% a point', () => {
  assert.deepEqual(Array.from({ length: 10 }, (_, i) => statPct(i + 1)), [80, 85, 90, 95, 100, 105, 110, 115, 120, 125]);
  assert.deepEqual(STAT_NAMES, ['speed', 'reach', 'power']);
  assert.deepEqual(BASE_STATS, S(5, 5, 5));
  for (let v = 1; v <= 10; v++) assert.ok(Number.isInteger(runSpeed(statPct(v))), `run speed at ${v} is a whole 16.16 number`);
  assert.equal(runSpeed(100), PLAYER.RUN_SPEED);
  assert.ok([1, 10, 5].every(isStat) && ![0, 11, 5.5, '5', null, undefined, NaN].some(isStat));
});

test('readStats: missing is 5; a stat that isn\'t a whole number 1–10 is 5, with a line saying so', () => {
  assert.deepEqual(readStats(undefined), { stats: S(5, 5, 5), problems: [] });
  assert.deepEqual(readStats({ speed: 7 }), { stats: S(7, 5, 5), problems: [] });
  assert.deepEqual(readStats({ speed: 3, reach: 7, power: 5 }).stats, S(3, 7, 5));
  const bad = readStats({ speed: 11, reach: 2.5, power: '7', dive: 3 });
  assert.deepEqual(bad.stats, S(5, 5, 5));
  assert.equal(bad.problems.length, 4);
  assert.match(bad.problems[0], /speed 11 isn't a whole number from 1 to 10, so it is 5/);
  assert.match(bad.problems[3], /unknown "dive"/);
  const notObj = readStats([5, 5, 5]);
  assert.deepEqual(notObj.stats, S(5, 5, 5));
  assert.equal(notObj.problems.length, 1);
});

test('?stats=<id>:s,r,p tries values; several by ; or by repeating it; a bad part is left out with a line', () => {
  const q = parseStatsQuery(['sells:4,8,3;zain:10,1,4', 'alvarado:5,5,5', 'canales:0,5,5', 'nope', 'Zain:1,1,1']);
  assert.deepEqual(q.stats, { sells: S(4, 8, 3), zain: S(10, 1, 4), alvarado: S(5, 5, 5) });
  assert.equal(q.problems.length, 3);
  assert.deepEqual(parseStatsQuery([]), { stats: {}, problems: [] });
});

test('speed moves the run speed, across and in depth, and nothing else (a swing still plants the player)', () => {
  for (const [v, pct] of [[3, 90], [5, 100], [7, 110], [1, 80], [10, 125]]) {
    const pl = makePlayer(0, 100), ball = makeBall({ x: 0, y: 30 * FP, z: 20 * FP });
    for (let i = 0; i < 10; i++) stepPlayer(pl, keys('right', 'down'), ball, P, i, MY_TURN, S(v, 5, 5));
    assert.equal(pl.x, 10 * 2 * PLAYER.RUN_SPEED * pct / 100, `speed ${v} across`);
    assert.equal(pl.z, 100 * FP + 10 * PLAYER.RUN_SPEED * pct / 100, `speed ${v} in depth`);
  }
  const pl = makePlayer(0, 130), ball = makeBall({ x: 30 * FP, y: 12 * FP, z: 120 * FP, vz: 1.2 * FP });
  stepPlayer(pl, keys('hard'), ball, P, 0, MY_TURN, S(10, 5, 5));
  const x = pl.x;
  stepPlayer(pl, keys('right'), ball, P, 1, MY_TURN, S(10, 5, 5));
  assert.equal(pl.x, x, 'planted while swinging');
});

/** The furthest a ball can be to the forehand side (whole units) and still be hit, for these stats and params. */
function forehandReach(stats, params = P, flags = 0) {
  let best = 0;
  for (let dx = 20; dx <= 140; dx++) {
    const pl = makePlayer(0, 130);
    pl.flags1b = flags;
    const ball = makeBall({ x: dx * FP, y: 12 * FP, z: 120 * FP, vz: 1.2 * FP });
    if (stepPlayer(pl, keys('hard'), ball, params, 0, MY_TURN, stats)?.reach) best = dx;
  }
  return best;
}

/** The furthest in front (towards the front wall) a ball can be and still be hit. */
function frontReach(stats) {
  let best = 0;
  for (let dz = 0; dz <= 80; dz++) {
    const pl = makePlayer(-30, 130);
    const ball = makeBall({ x: 0, y: 12 * FP, z: (130 - dz) * FP, vz: 0 });
    if (stepPlayer(pl, keys('hard'), ball, P, 0, MY_TURN, stats)?.reach) best = dz;
  }
  return best;
}

test('reach scales the hit zones, across and in depth, for humans and (on top of cpuReach) the CPU', () => {
  const r = [3, 5, 7].map(v => forehandReach(S(5, v, 5)));
  assert.ok(r[0] < r[1] && r[1] < r[2], `forehand reach grows with the stat: ${r}`);
  assert.ok(Math.abs(r[0] / r[1] - 0.9) < 0.03 && Math.abs(r[2] / r[1] - 1.1) < 0.03, `about 90% and 110%: ${r}`);
  const f = [3, 5, 7].map(v => frontReach(S(5, v, 5)));
  assert.ok(f[0] < f[1] && f[1] < f[2], `in front too: ${f}`);
  const cpu = [3, 5, 7].map(v => forehandReach(S(5, v, 5), P, 0x40));
  assert.ok(cpu[0] < cpu[1] && cpu[1] < cpu[2], `the CPU's: ${cpu}`);
  assert.ok(cpu[1] <= r[1], 'the CPU\'s cpuReach still applies on top');
  // speed and power don't move it
  assert.equal(forehandReach(S(10, 5, 1)), r[1]);
});

test('power scales the shot (depth and sideways), so the ball goes harder; above 5 it also leaves lower (S21b)', () => {
  /** The hit's ball for a stretch-free forehand at power v. */
  const hit = v => {
    const pl = makePlayer(0, 130), ball = makeBall({ x: 30 * FP, y: 12 * FP, z: 120 * FP, vz: 1.2 * FP });
    let e = null;
    for (let i = 0; i < 8 && !(e?.type === 'hit'); i++) {
      e = stepPlayer(pl, i === 0 ? keys('hard') : NO_KEYS, ball, P, i, MY_TURN, S(5, 5, v));
      step(ball, P);
    }
    return /** @type {any} */ (e).ball;
  };
  const [lo, mid, hi] = [3, 5, 7].map(hit);
  assert.ok(-lo.vz < -mid.vz && -mid.vz < -hi.vz, `faster to the front wall: ${lo.vz} ${mid.vz} ${hi.vz}`);
  assert.ok(Math.abs(hi.vz / mid.vz - 1.1) < 0.03 && Math.abs(lo.vz / mid.vz - 0.9) < 0.03, 'about ±10%');
  assert.ok(Math.abs(lo.vy - mid.vy) <= 0x200, 'below 5: the same height speed');
  assert.ok(hi.vy < mid.vy && Math.abs(hi.vy / mid.vy - 0.959) < 0.015, `above 5: lower, about 96% at 7 (${hi.vy} vs ${mid.vy})`);
  assert.deepEqual([80, 90, 95, 100, 105, 110, 125].map(liftPct), [80, 90, 95, 100, 102.75, 105.5, 113.75]);
  for (const pct of [105, 110, 125]) {
    const x = shotFor('MID', 'hard', 0, pct), b = shotFor('MID', 'hard', 0);
    assert.ok(x.lift / x.power < b.lift / b.power, `a harder hitter's shot is flatter at ${pct}%`);
  }
  // the entries: whole numbers, scaled; 100 is the arcade's
  const e = shotFor('MID', 'hard', 0, 110), a = shotFor('MID', 'hard', 0);
  assert.deepEqual(e, { lift: Math.round(a.lift * 1.055), side: Math.round(a.side * 1.1), power: Math.round(a.power * 1.1) });
  const w = shotFor('MID', 'hard', 0, 90);
  assert.deepEqual(w, { lift: Math.round(a.lift * 0.9), side: Math.round(a.side * 0.9), power: Math.round(a.power * 0.9) });
  assert.ok([e.lift, e.side, e.power].every(Number.isInteger));
  // a front-court drop is the same drop for everyone (the cap comes after the power)
  for (const pct of [80, 90, 110, 125]) {
    for (let i = 0; i < 8; i++) {
      assert.deepEqual(shotFor('FRONT', 'soft', i, pct), shotFor('FRONT', 'soft', i), `drop ${i} at ${pct}%`);
      assert.ok(shotFor('FRONT', 'soft', i, pct).power <= DROP.POWER_MAX);
    }
  }
  // reach and speed don't move it
  assert.deepEqual(hit(5), mid);
});

test('the CPU plans with its own speed and reach: run times at its speed, standing SIDE_OFFSET × reach away', () => {
  assert.ok(runFrames(100, 0, 90) > runFrames(100, 0) && runFrames(100, 0, 110) < runFrames(100, 0));
  assert.equal(runFrames(100, 40, 100), runFrames(100, 40));
  for (const v of [3, 5, 7]) {
    const w = makeWorld({ seed: 4, params: paramsFor(7, false), cpu: [false, true], stats: [BASE_STATS, S(v, v, 5)] });
    w.phase = 'rally';
    w.rally.turn = 1;
    w.rally.needFront = false;
    w.ball = makeBall({ x: 0, y: 30 * FP, z: 90 * FP, vz: 2 * FP });
    const plan = planContact(w, 1);
    assert.ok(plan, `a plan at ${v}`);
    assert.ok(Math.abs(plan.ball.x - plan.stand.x - CPU.SIDE_OFFSET * statPct(v) / 100) < 1e-9, `stands by its reach at ${v}`);
  }
});

test('a slow, short, soft CPU (1, 1, 1) still plays sensibly against a normal one: rallies, and some points won', () => {
  let won = 0, pts = 0, hits = 0;
  for (let i = 0; i < 12; i++) {
    const w = makeWorld({ target: 5, seed: 100 + i, params: paramsFor(7, false), cpu: [true, true], stats: [S(1, 1, 1), BASE_STATS] });
    const c = [makeCpu(w, 0), makeCpu(w, 1)];
    while (w.phase !== 'over') {
      for (const e of stepWorld(w, cpuActions(c[0], w), cpuActions(c[1], w))) {
        if (e.type === 'hit' && e.side === 0) hits++;
        if (e.type === 'rally') { pts++; if (e.winner === 0) won++; }
      }
    }
  }
  assert.ok(won / pts > 0.1 && won / pts < 0.5, `it wins some, but fewer: ${won}/${pts}`);
  assert.ok(hits / pts > 2, `it returns the ball: ${hits} hits in ${pts} rallies`);
});

test('the tournament: a skipped match plays with its characters\' stats, exactly as a watched one does', () => {
  const stats = { alvarado: S(5, 3, 7), sells: S(3, 7, 5), zain: S(7, 5, 3), canales: S(5, 5, 5) };
  const statsOf = id => stats[id];
  const make = () => {
    const t = makeTournament({ size: 8, humans: 1, mode: 'same', length: 5, level: 7,
      chars: ['alvarado', 'sells', 'zain', 'canales', 'sells', 'zain', 'alvarado', 'canales'], seed: 77 });
    if (nextMatch(t).mustPlay) recordResult(t, 0, [5, 0]);     // the human's match first: on to a bots' one
    return t;
  };
  const t = make(), info = nextMatch(t);
  assert.ok(!info.mustPlay);
  const st = matchStats(t, info, statsOf);
  assert.deepEqual(st, info.sides.map(e => stats[t.setup.chars[e]]));
  const w = matchWorld(info, undefined, st);
  const watched = playOut(w, [makeCpu(w, 0), makeCpu(w, 1)]);
  skipMatch(t, statsOf);
  const m = t.rounds[0][info.index], up = info.sides[0] === info.players[0] ? 0 : 1;
  assert.deepEqual(m.scores, [watched.scores[up], watched.scores[1 - up]]);
  // without stats it is the 5s' match (as before S21)
  const t5 = make(), w5 = matchWorld(nextMatch(t5));
  const plain = playOut(w5, [makeCpu(w5, 0), makeCpu(w5, 1)]);
  skipMatch(t5);
  assert.deepEqual(t5.rounds[0][info.index].scores, [plain.scores[up], plain.scores[1 - up]]);
});
