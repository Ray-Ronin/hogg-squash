// @ts-check
// Character stats (S21; docs/plan-v4.md, L4): speed, reach and power, each a whole number from 1 to 10 in the roster
// (assets/characters.json). 5 is today's value for everyone; each point is STEP percent of it, so 1 is 80% and 10 is
// 125%. The sim works in whole-number percentages (statPct), so no new floats come in: player.js scales the run speed
// (a 16.16 integer) and the shot entry (whole numbers) by them, and the reach shares it already scales.
// Pure sim code: no DOM.

/** The three stats, in the order the roster, ?stats= and the stat bars list them. */
export const STAT_NAMES = /** @type {const} */ (['speed', 'reach', 'power']);
/** The lowest and highest stat, and today's value (5: plays exactly as 2.20.0 did). */
export const STAT_MIN = 1, STAT_MAX = 10, STAT_BASE = 5;
/** Percent of today's value a point is worth (the owner's call, 2026-12-08). */
export const STAT_STEP = 5;

/** @typedef {{ speed: number, reach: number, power: number }} Stats */

/** Everyone's stats before S21: 5, 5, 5. */
export const BASE_STATS = /** @type {Readonly<Stats>} */ (Object.freeze({ speed: STAT_BASE, reach: STAT_BASE, power: STAT_BASE }));

/**
 * A stat as a whole-number percentage of today's value: 5 → 100, 1 → 80, 10 → 125.
 * @param {number} v  1–10
 */
export const statPct = v => 100 + (v - STAT_BASE) * STAT_STEP;

/** A stat is a whole number from 1 to 10. @param {unknown} v @returns {v is number} */
export const isStat = v => Number.isInteger(v) && /** @type {number} */ (v) >= STAT_MIN && /** @type {number} */ (v) <= STAT_MAX;

/**
 * Read a character's `stats` (the roster's entry, or ?stats='s values): each stat that is missing is 5; one that isn't
 * a whole number from 1 to 10 is 5 too, with a line saying so.
 * @param {unknown} raw  an object { speed, reach, power } (all optional), or undefined
 * @returns {{ stats: Stats, problems: string[] }}
 */
export function readStats(raw) {
  /** @type {Stats} */
  const stats = { ...BASE_STATS };
  /** @type {string[]} */
  const problems = [];
  if (raw === undefined) return { stats, problems };
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { stats, problems: [`stats should be { "speed", "reach", "power" }, not ${JSON.stringify(raw)}, so all are 5`] };
  }
  const o = /** @type {Record<string, unknown>} */ (raw);
  for (const name of STAT_NAMES) {
    const v = o[name];
    if (v === undefined) continue;
    if (isStat(v)) stats[name] = v;
    else problems.push(`${name} ${JSON.stringify(v)} isn't a whole number from ${STAT_MIN} to ${STAT_MAX}, so it is ${STAT_BASE}`);
  }
  for (const k of Object.keys(o)) if (!(/** @type {readonly string[]} */ (STAT_NAMES)).includes(k)) problems.push(`stats has an unknown "${k}"`);
  return { stats, problems };
}

/**
 * The ?stats= dev hook (S21, L4's default: on): `<id>:<speed>,<reach>,<power>`, several joined by `;` (or the
 * parameter given more than once), to try values in the browser before they go into the roster. Never saved.
 * A part that can't be read is left out, with a line saying why.
 * @param {string[]} values  every ?stats= value
 * @returns {{ stats: Record<string, Stats>, problems: string[] }}
 */
export function parseStatsQuery(values) {
  /** @type {Record<string, Stats>} */
  const stats = {};
  /** @type {string[]} */
  const problems = [];
  for (const part of values.flatMap(v => v.split(';')).map(s => s.trim()).filter(Boolean)) {
    const m = /^([a-z0-9][a-z0-9-]*):(\d+),(\d+),(\d+)$/.exec(part);
    const nums = m ? [m[2], m[3], m[4]].map(Number) : [];
    if (!m || !nums.every(isStat)) {
      problems.push(`?stats=${part} should be <id>:<speed>,<reach>,<power>, each from ${STAT_MIN} to ${STAT_MAX}`);
      continue;
    }
    stats[m[1]] = { speed: nums[0], reach: nums[1], power: nums[2] };
  }
  return { stats, problems };
}
