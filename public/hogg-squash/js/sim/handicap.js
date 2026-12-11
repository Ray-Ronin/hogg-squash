// @ts-check
// Handicaps (S27; docs/plan-v4.md, L6, S27): in a 2-player match a better player can make the game harder on
// themselves, so friends of different skill have a fair game. Each player chooses separately:
//  - lower my stats: 0 to 3 steps, each one point off speed, reach and power (never below 1);
//  - head start: the other player starts the game 0 to 3 points up.
// Practice Mode's difficulties (Normal, Harder, Hardest) are the same "lower my stats" steps on the player.
// Handicaps are off by default; tournaments and 1P matches don't use them. Stats stay whole numbers (plan rule 3).
// Pure sim code: no DOM.
import { STAT_MIN } from './stats.js';

/** The most steps of either handicap. */
export const HANDICAP_MAX = 3;

/** One player's handicap: stat steps off (0–3) and the head start they give the other player (0–3). @typedef {{ lower: number, head: number }} Handicap */

/** No handicap. */
export const NO_HANDICAP = /** @type {Readonly<Handicap>} */ (Object.freeze({ lower: 0, head: 0 }));

/** A handicap value kept a whole number from 0 to HANDICAP_MAX. @param {unknown} v */
export const keepStep = v => (Number.isInteger(v) ? Math.max(0, Math.min(HANDICAP_MAX, /** @type {number} */ (v))) : 0);

/**
 * Stats lowered by `steps`: one point off each of speed, reach and power per step, never below 1.
 * @param {import('./stats.js').Stats} st @param {number} steps
 * @returns {import('./stats.js').Stats}
 */
export function lowerStats(st, steps) {
  const n = keepStep(steps), off = (/** @type {number} */ v) => Math.max(STAT_MIN, v - n);
  return { speed: off(st.speed), reach: off(st.reach), power: off(st.power) };
}

/**
 * The score a 2P match starts from: each side starts with the head start the other player gave them.
 * @param {readonly Handicap[]} h  P1's and P2's
 * @returns {[number, number]}
 */
export function headStartScores(h) {
  return [keepStep(h[1]?.head), keepStep(h[0]?.head)];
}

/** Whether any handicap is on. @param {readonly Handicap[]} h */
export const anyHandicap = h => h.some(x => keepStep(x?.lower) > 0 || keepStep(x?.head) > 0);

/**
 * A handicapped player's mark for the score panel, a line each (none: no handicap): "STATS –2", "GAVE 2 PTS".
 * @param {Handicap | undefined} h
 * @returns {string[]}
 */
export function handicapMarks(h) {
  const lower = keepStep(h?.lower), head = keepStep(h?.head), out = [];
  if (lower) out.push(`STATS –${lower}`);
  if (head) out.push(`GAVE ${head} PT${head > 1 ? 'S' : ''}`);
  return out;
}

/**
 * Practice Mode's difficulties (S27): your stats lowered by that many steps, as a 2P "lower my stats" handicap. Decided
 * here: HARDER is two steps (one step, 5% off each stat, is hard to feel) and HARDEST the 2P handicap's most, three.
 */
export const PRACTICE_DIFFICULTIES = /** @type {const} */ ([
  { name: 'NORMAL', lower: 0 }, { name: 'HARDER', lower: 2 }, { name: 'HARDEST', lower: 3 }]);
