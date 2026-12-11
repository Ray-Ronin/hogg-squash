// FIND YOUR LEVEL (S26): games to 11 against its bot (level 5, 5s in every stat) played by the beginner-like
// reference player and by the CPU at a few levels' skill in the player's place, with the points each side won and how
// the player lost theirs. `node test/measure-find.js [games] [levels]`, e.g. 60 1,3,5,7,9,11. Run by hand.
import { makeWorld, stepWorld } from '../public/hogg-squash/js/sim/world.js';
import { makeCpu, cpuActions } from '../public/hogg-squash/js/sim/cpu.js';
import { levelParams } from '../public/hogg-squash/js/sim/difficulty.js';
import { BASE_STATS } from '../public/hogg-squash/js/sim/stats.js';
import { FIND_LEVEL, makeLossLog, logLosses, placeLevel, PRACTICE_LEVELS } from '../public/hogg-squash/js/sim/practice.js';
import { makeRef, refActions } from './reference-player.js';

const GAMES = Number(process.argv[2]) || 60;
const LEVELS = (process.argv[3] ?? '3,5,7,9,11').split(',').map(Number);
const CPU_KEYS = ['cpuReaction', 'cpuErrorStep', 'cpuSense', 'cpuTiming', 'cpuAimJitter', 'cpuSoftScale', 'cpuVolley'];

/** One player kind's games: `make(w)` gives a function from the world to side 0's actions. */
function games(label, make) {
  const bot = [], places = [0, 0, 0, 0], lost = { deep: 0, drops: 0, tin: 0, out: 0 };
  let won = 0;
  for (let g = 0; g < GAMES; g++) {
    const w = makeWorld({ target: FIND_LEVEL.target, seed: 500 + g, params: levelParams(FIND_LEVEL.pace), cpu: [false, true],
      stats: [BASE_STATS, BASE_STATS] });
    const act = make(w), cpu = makeCpu(w, 1), log = makeLossLog();
    let n = 0;
    while (w.phase !== 'over' && n++ < 500000) logLosses(log, stepWorld(w, act(w), cpuActions(cpu, w)));
    bot.push(w.match.scores[1]);
    if (w.match.winner === 0) won++;
    for (const k of Object.keys(lost)) lost[k] += log.lost[k];
    if (placeLevel) places[placeLevel(w.match.scores)]++;
  }
  bot.sort((a, b) => a - b);
  const q = f => bot[Math.floor(f * (bot.length - 1))];
  console.log(`${label.padEnd(16)} won ${won}/${GAMES}; the bot's points: min ${bot[0]}, 25% ${q(0.25)}, median ${q(0.5)}, ` +
    `75% ${q(0.75)}, max ${bot[bot.length - 1]}; lost: ${JSON.stringify(lost)}; placed: ` +
    PRACTICE_LEVELS.map((l, i) => `${l[0]}${places[i]}`).join(' '));
}

games('reference', w => { const r = makeRef(w, 0); return ww => refActions(r, ww); });
for (const lv of LEVELS) {
  games(`CPU level ${lv}`, w => {
    const skill = levelParams(lv), own = { ...w.params };
    for (const k of CPU_KEYS) own[k] = skill[k];
    const cpu = makeCpu({ ...w, params: own }, 0);
    return ww => { const keep = ww.params; ww.params = own; const a = cpuActions(cpu, ww); ww.params = keep; return a; };
  });
}
