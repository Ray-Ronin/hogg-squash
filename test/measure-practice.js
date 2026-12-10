// Practice Mode's drills played by a CPU in the player's place (S24): how many feeds each takes to pass, how often a
// feed is returned, where the fed balls land and the returns' landings, at a few CPU levels (the CPU's skill columns
// of that level, at the challenge's own pace). `node test/measure-practice.js [feeds] [levels]`, e.g. 200 3,7,11.
// The serve drill is measured by serving from every spot in the box with each button.
import * as SP from '../public/hogg-squash/js/squash-physics.js';
const { FP } = SP;
import { CHALLENGES, makeDrillWorld, stepDrill, feedBall } from '../public/hogg-squash/js/sim/practice.js';
import { makeCpu, cpuActions } from '../public/hogg-squash/js/sim/cpu.js';
import { levelParams } from '../public/hogg-squash/js/sim/difficulty.js';
import { BASE_STATS } from '../public/hogg-squash/js/sim/stats.js';

const FEEDS = Number(process.argv[2]) || 120;
const LEVELS = (process.argv[3] ?? '3,7,11').split(',').map(Number);
const CPU_KEYS = ['cpuReaction', 'cpuErrorStep', 'cpuSense', 'cpuTiming', 'cpuAimJitter', 'cpuSoftScale', 'cpuVolley'];

/** The CPU plays side 0 with `level`'s skill; `button` forces its button (or null: its own choice). */
function play(ch, level, feeds, button = null, stats = BASE_STATS) {
  const w = makeDrillWorld(ch, { seed: 7, stats });
  const skill = levelParams(level);
  for (const k of CPU_KEYS) w.params[k] = skill[k];
  const cpu = makeCpu(w, 0);
  const res = { feeds: 0, returned: 0, passedAt: null, lands: [], reasons: {} };
  let guard = 0;
  while (res.feeds < feeds && guard++ < feeds * 1200) {
    let a = cpuActions(cpu, w);
    if (button && (a.hard || a.soft)) a = { ...a, hard: button === 'hard', soft: button === 'soft' };
    const before = w.drill.n;
    stepDrill(w, a);
    if (w.drill.n > before) {
      res.feeds++;
      if (w.drill.msg && !['TIN', 'OUT', 'DOWN', 'MISSED'].includes(w.drill.msg)) res.returned++;
      res.reasons[w.drill.msg] = (res.reasons[w.drill.msg] ?? 0) + 1;
      if (w.drill.passed && res.passedAt === null) res.passedAt = res.feeds;
      if (w.drill.phase === 'done') {          // keep counting: start a fresh copy
        const c = w.drill.counts; for (const k of Object.keys(c)) c[k] = 0;
        w.drill.passed = false; w.drill.phase = 'wait'; w.drill.t = -10; w.phase = 'point';
      }
    }
  }
  return res;
}

for (const ch of CHALLENGES.filter(c => c.kind === 'feed')) {
  const p = levelParams(ch.pace);
  const lands = ch.feeds.map(s => {
    const b = feedBall(s, p);
    // where it really lands: step it
    const g = { ...b }; let at = null;
    for (let i = 0; i < 400 && !at; i++) {
      const prev = { x: g.x, z: g.z };
      const { step } = SP;
      const ev = step(g, p);
      if (ev === 'floor') at = prev;
    }
    return `(${s.x},${s.z})→${at ? `${(at.x / FP).toFixed(0)},${(at.z / FP).toFixed(0)}` : 'none'} vz ${(b.vz / FP).toFixed(2)}`;
  });
  console.log(`\n${ch.name} (pace ${ch.pace}): feeds ${lands.join('  ')}`);
  for (const lv of LEVELS) {
    const buttons = ch.goal.type === 'hardSoft' ? ['hard', 'soft'] : [null];
    for (const b of buttons) {
      const r = play(ch, lv, FEEDS, b);
      const top = Object.entries(r.reasons).sort((a, b2) => b2[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
      console.log(`  CPU level ${lv}${b ? ` ${b}` : ''}: returned ${(100 * r.returned / r.feeds).toFixed(0)}%, ` +
        `passed after ${r.passedAt ?? '—'} feeds; ${top}`);
    }
  }
}
