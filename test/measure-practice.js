// Practice Mode's challenges played by a CPU in the player's place (S24, S25): how many feeds each drill takes to
// pass, how often a feed is returned, where the fed balls land, at a few CPU levels (the CPU's skill columns of that
// level, at the challenge's own pace; S28b: Pressure's feeds by speed as its run speeds up); the bot drills (S25: return of serve, long rally) and the Advanced and Expert
// games, as passes per try. `node test/measure-practice.js [feeds] [levels] [tries]`, e.g. 200 3,7,11 40.
import * as SP from '../public/hogg-squash/js/squash-physics.js';
const { FP } = SP;
import { CHALLENGES, makeDrillWorld, stepDrill, feedBall, applyStart } from '../public/hogg-squash/js/sim/practice.js';
import { makeCpu, cpuActions } from '../public/hogg-squash/js/sim/cpu.js';
import { levelParams } from '../public/hogg-squash/js/sim/difficulty.js';
import { BASE_STATS } from '../public/hogg-squash/js/sim/stats.js';
import { makeWorld, stepWorld } from '../public/hogg-squash/js/sim/world.js';

const FEEDS = Number(process.argv[2]) || 120;
const LEVELS = (process.argv[3] ?? '3,7,11').split(',').map(Number);
const TRIES = Number(process.argv[4]) || 30;
const CPU_KEYS = ['cpuReaction', 'cpuErrorStep', 'cpuSense', 'cpuTiming', 'cpuAimJitter', 'cpuSoftScale', 'cpuVolley'];
const LOST = ['TIN', 'OUT', 'DOWN', 'MISSED'];

/**
 * A CPU for side 0 with `level`'s skill (the world's own params for the pace; side 1's CPU, if any, keeps the
 * world's). The side-0 CPU reads its skill from a copy of the params with the level's skill columns.
 */
function playerCpu(w, level) {
  const own = { ...w.params };
  const skill = levelParams(level);
  for (const k of CPU_KEYS) own[k] = skill[k];
  const cpu = makeCpu({ ...w, params: own }, 0);
  return cpu;
}

/** Side 0's actions from its CPU, which reads `level`'s skill (each new rally re-reads the world's, so swap them in). */
function actionsWith(cpu, w, level) {
  const keep = {};
  const skill = levelParams(level);
  for (const k of CPU_KEYS) { keep[k] = w.params[k]; w.params[k] = skill[k]; }
  const a = cpuActions(cpu, w);
  for (const k of CPU_KEYS) w.params[k] = keep[k];
  return a;
}

/** The CPU plays side 0 with `level`'s skill; `button` forces its button (or null: its own choice). */
function play(ch, level, feeds, button = null, stats = BASE_STATS) {
  const w = makeDrillWorld(ch, { seed: 7, stats });
  const cpu = playerCpu(w, level), bot = ch.kind === 'feed' || ch.kind === 'serve' ? null : makeCpu(w, 1);
  const res = { feeds: 0, returned: 0, passedAt: null, lands: [], reasons: {}, bySpeed: {} };
  let guard = 0;
  while (res.feeds < feeds && guard++ < feeds * 3000) {
    let a = actionsWith(cpu, w, level);
    if (button && (a.hard || a.soft)) a = { ...a, hard: button === 'hard', soft: button === 'soft' };
    const before = w.drill.n;
    stepDrill(w, a, bot ? cpuActions(bot, w) : undefined);
    if (w.drill.n > before) {
      res.feeds++;
      if (w.drill.msg && w.drill.good) res.returned++;
      if (ch.speedUp) {                        // S28b: how a Pressure run's feeds go at each speed (the last feed's)
        const k = w.params.speed, t = res.bySpeed[k] ??= [0, 0];
        t[1]++;
        if (w.drill.good) t[0]++;
      }
      const key = w.drill.msg.replace(/\d+/, 'n');
      res.reasons[key] = (res.reasons[key] ?? 0) + 1;
      if (w.drill.passed && res.passedAt === null) res.passedAt = res.feeds;
      if (w.drill.phase === 'done') {          // keep counting: start a fresh copy
        const c = w.drill.counts; for (const k of Object.keys(c)) c[k] = 0;
        w.drill.passed = false; w.drill.phase = 'wait'; w.drill.t = -10; w.phase = 'point';
      }
    }
  }
  return res;
}

/** How a drill went: the share returned (good verdicts), when it first passed, and the verdicts. */
function report(label, r) {
  const top = Object.entries(r.reasons).sort((a, b2) => b2[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
  console.log(`  ${label}: good ${(100 * r.returned / Math.max(1, r.feeds)).toFixed(0)}%, ` +
    `passed after ${r.passedAt ?? '—'}; ${top}`);
  const sp = Object.entries(r.bySpeed);
  if (sp.length) console.log('    by speed: ' + sp.map(([k, [g, n]]) => `${k} ${(100 * g / n).toFixed(0)}% of ${n}`).join(', '));
}

const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
const wanted = (/** @type {any} */ c) => !only || only.includes(c.id);

for (const ch of CHALLENGES.filter(c => c.kind === 'feed' && wanted(c))) {
  const p = levelParams(ch.pace);
  const lands = ch.feeds.map(s => {
    const b = feedBall(s, p);
    const g = { ...b }; let at = null, glass = false;
    for (let i = 0; i < 400; i++) {
      const prev = { x: g.x, z: g.z };
      const ev = SP.step(g, p);
      if (ev === 'floor' && !at) at = prev;
      else if (ev === 'floor') break;
      if (ev === 'backGlass' && at) glass = true;
    }
    return `(${s.x},${s.z})→${at ? `${(at.x / FP).toFixed(0)},${(at.z / FP).toFixed(0)}` : 'none'}${glass ? ' glass' : ''} vz ${(b.vz / FP).toFixed(2)}`;
  });
  console.log(`\n${ch.name} (pace ${ch.pace}): feeds ${lands.join('  ')}`);
  const buttons = ch.goal.type === 'hardSoft' ? ['hard', 'soft'] : ch.goal.type === 'length' ? ['hard']
    : ch.goal.type === 'drops' ? ['soft'] : [null];
  for (const lv of LEVELS) for (const b of buttons) report(`CPU level ${lv}${b ? ` ${b}` : ''}`, play(ch, lv, FEEDS, b));
}

for (const ch of CHALLENGES.filter(c => (c.kind === 'receive' || c.kind === 'rally') && wanted(c))) {
  console.log(`\n${ch.name} (a level-${ch.pace} bot)`);
  for (const lv of LEVELS) report(`CPU level ${lv}`, play(ch, lv, ch.kind === 'rally' ? Math.ceil(FEEDS / 3) : FEEDS));
}

for (const ch of CHALLENGES.filter(c => c.kind === 'match' && c.level >= 2 && wanted(c))) {
  console.log(`\n${ch.name} (a level-${ch.pace} bot, to ${ch.target}${ch.start ? `, from ${ch.start.join('-')}` : ''})`);
  for (const lv of LEVELS) {
    let wins = 0;
    for (let t = 0; t < TRIES; t++) {
      const w = makeWorld({ target: ch.target, seed: 100 + t, params: levelParams(ch.pace), cpu: [true, true],
        stats: [BASE_STATS, BASE_STATS] });
      applyStart(w, ch);
      const me = playerCpu(w, lv), bot = makeCpu(w, 1);
      let g = 0;
      while (w.phase !== 'over' && g++ < 400000) stepWorld(w, actionsWith(me, w, lv), cpuActions(bot, w));
      if (w.match.winner === 0) wins++;
    }
    console.log(`  CPU level ${lv}: won ${wins} of ${TRIES}`);
  }
}
