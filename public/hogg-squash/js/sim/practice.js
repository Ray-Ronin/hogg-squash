// @ts-check
// Practice Mode (S24, S25, S26; docs/plan-v4.md, L6, S24–S26): challenges, each practising one skill with a goal,
// grouped in four practice levels (Beginner, Improver, Advanced, Expert; S24 built the first two, S25 the others). A
// challenge is data (CHALLENGES): its name, what it practises, whether the white flash shows, any change to the
// player's stats, and either a bot to beat in a game (kind 'match': the normal world and CPU, from 0–0 or a set score),
// balls fed to the player with no opponent (kind 'feed', or 'serve' for the serve drill), or a bot that serves every
// point for a goal other than winning (S25's bot drills: kind 'receive', return its serves; kind 'rally', keep a long
// rally going), with a goal to reach.
// The ball feeder: each feed is a ball launched from the front wall towards a spot on the floor (feedBall solves its
// speeds with the real physics, as the serve's aim is), as if an opponent's shot had just come off the wall: it's the
// player's ball, one bounce allowed. The player's return must reach the front wall as in a rally (no tin, no out); its
// first bounce is where it landed. A drill keeps feeding until the goal is reached (nothing is lost for a miss, though
// "in a row" goals start again). The serve drill uses the world's own serve, aimed at a target box. A bot drill uses
// the world's serve and rally too, with the bot (a CPU, made by main.js) serving each point; no score is kept.
// Pure sim code: no DOM. Deterministic (the feeds are a fixed list; nothing random).
// Progress (the ticks and the practice level) is saved in the browser by main.js (loadPractice / savePractice).
// FIND YOUR LEVEL (S26, FIND_LEVEL) is a normal game against a level-5 bot; how many points the bot gets places you on
// a practice level (placeLevel), and the kind of point you lost most (logLosses) picks a challenge to try first.
import { FP, makeBall, predict } from '../squash-physics.js';
import { makeWorld, setupServe, stepServe, turnOf, landingSpot } from './world.js';
import { levelParams } from './difficulty.js';
import { makeRally, rallyStrike, stepBall } from './rally.js';
import { stepPlayer, PLAYER_LIMITS } from './player.js';
import { LINES } from './court-rules.js';
import { BASE_STATS, STAT_MIN, STAT_MAX } from './stats.js';
import { lowerStats } from './handicap.js';

/** The practice levels, easiest first (S24 filled the first two; S25 the others). */
export const PRACTICE_LEVELS = ['BEGINNER', 'IMPROVER', 'ADVANCED', 'EXPERT'];

/**
 * A spot the feeder aims at: the fed ball's first bounce (x across, z depth, game units) and its height speed when
 * it leaves the wall (units per frame: higher is a loftier, slower ball).
 * @typedef {{ x: number, z: number, vy: number }} FeedSpot
 */
/**
 * A challenge's goal:
 *  returns: return `count` balls (good returns: up to the front wall, above the tin; in a 'receive' drill, the bot's
 *    serves), `inARow`: without a miss; `outOf`: within that many balls (a set: when it ends short, a new one starts);
 *  hardSoft: `count` HARD returns landing deep (behind the short line) and `count` SOFT ones landing short (in front);
 *  angles: `count` returns across (landing on the other side of the centre line from where it was hit) and `count`
 *    down the wall (landing on the same side);
 *  volleys: `count` good returns hit before the ball bounced;
 *  serves: `count` serves landing in the target box;
 *  length (S25): `count` HARD returns in a row landing deep, behind the short line (anything else starts again);
 *  drops (S25): `count` SOFT returns landing in a front corner (in front of the short line, outside the boxes' inner
 *    line); a tin starts the count again;
 *  rally (S25): a rally of `count` shots (every strike that reaches the front wall, both players', the serve too);
 *  win: win the game.
 * @typedef {{ type: 'returns', count: number, inARow?: boolean, outOf?: number } | { type: 'hardSoft' | 'angles' |
 *   'volleys' | 'serves' | 'length' | 'drops' | 'rally', count: number } | { type: 'win' }} Goal
 */
/**
 * @typedef {object} Challenge
 * @property {string} id         saved with its tick (never change one)
 * @property {number} level      its practice level (index into PRACTICE_LEVELS)
 * @property {string} name       as listed (large font)
 * @property {string[]} about    what to do, a line or two (small font)
 * @property {'feed' | 'serve' | 'match' | 'receive' | 'rally'} kind
 * @property {boolean} flash     the white flash while the ball is in clean reach
 * @property {Partial<import('./stats.js').Stats>} [stats]  changes to the player's stats (added, kept 1–10)
 * @property {number} pace       the difficulty level whose pace (and, with a bot, CPU) it plays
 * @property {FeedSpot[]} [feeds]  kind 'feed': the spots, fed in turn (round and round)
 * @property {number} [target]   kind 'match': points to win
 * @property {[number, number]} [start]  kind 'match': the score it starts from (yours, the bot's; S25's Comeback)
 * @property {boolean} [botBase] with a bot: it plays with 5, 5, 5 whatever it looks like
 * @property {{ every: number, steps: number }} [speedUp]  kind 'feed' (S28b, Pressure): the feeds get a step faster
 *   every `every` balls of the run (the goal's count so far), at most `steps` steps; a miss starts the run, and the
 *   pace, again (PACE_STEP, paceStep)
 * @property {Goal} goal
 * @property {string} pass       the message when it's passed
 */

/** Gentle feeds to the back half, side to side (Beginner). */
const GENTLE = [{ x: -45, z: 132, vy: 4 }, { x: 45, z: 132, vy: 4 }, { x: 0, z: 120, vy: 4 },
  { x: -70, z: 145, vy: 4 }, { x: 70, z: 145, vy: 4 }];

/** @type {Challenge[]} */
export const CHALLENGES = [
  // Beginner (the owner reviews the list at CP-M)
  { id: 'run-and-hit', level: 0, name: 'RUN AND HIT', kind: 'feed', flash: true, pace: 3, feeds: GENTLE,
    about: ['Gentle balls come off the front wall. Run to the landing marker', 'and hit when you flash white.'],
    goal: { type: 'returns', count: 10 }, pass: 'You can run and hit!' },
  { id: 'hard-and-soft', level: 0, name: 'HARD AND SOFT', kind: 'feed', flash: true, pace: 3,
    feeds: [{ x: -40, z: 118, vy: 4 }, { x: 40, z: 118, vy: 4 }],
    about: ['HARD hits it fast and deep, SOFT short and gentle. Land HARD shots', 'behind the short line and SOFT shots in front of it.'],
    goal: { type: 'hardSoft', count: 4 }, pass: 'HARD for deep, SOFT for short!' },
  { id: 'serve', level: 0, name: 'SERVE', kind: 'serve', flash: true, pace: 3,
    about: ['Where you stand in the box aims it across, the button picks how deep:', 'HARD deep, SOFT shorter. Land 5 serves in the target.'],
    goal: { type: 'serves', count: 5 }, pass: 'You can aim your serve!' },
  { id: 'angles', level: 0, name: 'ANGLES', kind: 'feed', flash: true, pace: 3,
    feeds: [{ x: -75, z: 140, vy: 4 }, { x: 75, z: 140, vy: 4 }],
    about: ['Hit early (the ball in front of you) or late (beside or behind you)', 'to send it across the court or down the wall.'],
    goal: { type: 'angles', count: 3 }, pass: 'You can angle your shots!' },
  { id: 'first-rally', level: 0, name: 'FIRST RALLY', kind: 'match', flash: true, pace: 1, target: 5,
    about: ['Your first game, against the gentlest bot (level 1).', 'You still flash white when the ball is in reach. Win to 5.'],
    goal: { type: 'win' }, pass: 'Your first win!' },
  { id: 'shorter-reach', level: 0, name: 'SHORTER REACH', kind: 'feed', flash: true, pace: 3, feeds: GENTLE,
    stats: { reach: -3 },
    about: ['Your reach is 3 points lower, so you have to get closer to the ball.', 'Return 10.'],
    goal: { type: 'returns', count: 10 }, pass: 'Good footwork!' },
  // Improver
  { id: 'no-flash', level: 1, name: 'NO FLASH', kind: 'match', flash: false, pace: 3, target: 5,
    about: ['A level-3 bot, and no white flash: judge the reach yourself.', 'Win a game to 5.'],
    goal: { type: 'win' }, pass: 'You can judge your reach!' },
  { id: 'corners', level: 1, name: 'CORNERS', kind: 'feed', flash: false, pace: 5,
    feeds: [{ x: -105, z: 160, vy: 4 }, { x: 95, z: 62, vy: 3 }, { x: 105, z: 160, vy: 4 }, { x: -95, z: 62, vy: 3 }],
    about: ['Balls to all four corners, back and front.', 'Return 10 in a row: a miss starts the count again.'],
    goal: { type: 'returns', count: 10, inARow: true }, pass: 'You can reach every corner!' },
  { id: 'volleys', level: 1, name: 'VOLLEYS', kind: 'feed', flash: false, pace: 5,
    feeds: [{ x: -40, z: 172, vy: 3.5 }, { x: 40, z: 172, vy: 3.5 }],
    about: ['Step in and hit the ball before it bounces.', 'Volley 8 balls back to the front wall.'],
    goal: { type: 'volleys', count: 8 }, pass: 'You can volley!' },
  { id: 'full-game', level: 1, name: 'FULL GAME', kind: 'match', flash: false, pace: 5, target: 11, botBase: true,
    about: ['A level-5 bot with 5 in every stat, in a full game.', 'Win a game to 11.'],
    goal: { type: 'win' }, pass: 'Ready for the next level!' },
  // Advanced (S25; the owner reviews the list at CP-M): the hard parts of the game, at the normal pace (level 7) or
  // level 9's, no flash
  { id: 'back-corners', level: 2, name: 'BACK CORNERS', kind: 'feed', flash: false, pace: 9,
    feeds: [{ x: -124, z: 176, vy: 4.5 }, { x: 124, z: 176, vy: 4.5 }],
    about: ['Balls deep into the back corners, off the back glass, at level-9 pace.', 'Dig 10 out in a row: a miss starts the count again.'],
    goal: { type: 'returns', count: 10, inARow: true }, pass: 'You can dig it out of the corners!' },
  { id: 'drop-chase', level: 2, name: 'DROP CHASE', kind: 'feed', flash: false, pace: 9,
    feeds: [{ x: -100, z: 166, vy: 4 }, { x: -85, z: 62, vy: 3 }, { x: 100, z: 166, vy: 4 }, { x: 85, z: 62, vy: 3 }],
    about: ['A deep ball, then a short one, again and again.', 'Return 8 of 10: if you miss more, a new set of 10 starts.'],
    goal: { type: 'returns', count: 8, outOf: 10 }, pass: 'Back to front and back again!' },
  { id: 'length', level: 2, name: 'LENGTH', kind: 'feed', flash: false, pace: 7,
    feeds: [{ x: -80, z: 140, vy: 4 }, { x: 80, z: 140, vy: 4 }],
    about: ['HARD shots that land behind the short line, 10 in a row.', 'A short one, a SOFT one or an out starts the count again.'],
    goal: { type: 'length', count: 10 }, pass: 'Your length is good!' },
  { id: 'tight-drops', level: 2, name: 'TIGHT DROPS', kind: 'feed', flash: false, pace: 7,
    feeds: [{ x: -40, z: 115, vy: 4 }, { x: 40, z: 115, vy: 4 }],
    about: ['SOFT drops into the front corners: in front of the short line,', 'out by the side wall. A tin starts the count again. Drop 8.'],
    goal: { type: 'drops', count: 8 }, pass: 'Tight drops!' },
  { id: 'return-serve', level: 2, name: 'RETURN OF SERVE', kind: 'receive', flash: false, pace: 9, botBase: true,
    about: ['A level-9 bot serves to you, again and again. Return 10 in a row', 'to the front wall: a miss starts the count again.'],
    goal: { type: 'returns', count: 10, inARow: true }, pass: 'Nothing gets past you!' },
  { id: 'long-rally', level: 2, name: 'LONG RALLY', kind: 'rally', flash: false, pace: 9, botBase: true,
    about: ['Rally with a level-9 bot. Keep one rally going for 20 shots', '(yours and the bot\'s, the serve too). No score is kept.'],
    goal: { type: 'rally', count: 20 }, pass: 'What a rally!' },
  // Expert: up to today's hardest bots
  { id: 'pressure', level: 3, name: 'PRESSURE', kind: 'feed', flash: false, pace: 9,
    feeds: [{ x: -95, z: 64, vy: 2.5 }, { x: 105, z: 168, vy: 3.5 }, { x: 95, z: 64, vy: 2.5 }, { x: -105, z: 168, vy: 3.5 }],
    speedUp: { every: 3, steps: 4 },
    about: ['Fast, low balls, front and back in turn, faster every 3 you return.', 'Return 15 in a row: a miss starts the count and the pace again.'],
    goal: { type: 'returns', count: 15, inARow: true }, pass: 'You can take the pressure!' },
  { id: 'level-10', level: 3, name: 'LEVEL 10', kind: 'match', flash: false, pace: 10, target: 11, botBase: true,
    about: ['A level-10 bot with 5 in every stat: fast, with a sharp CPU.', 'Win a game to 11.'],
    goal: { type: 'win' }, pass: 'You beat level 10!' },
  { id: 'level-11', level: 3, name: 'LEVEL 11', kind: 'match', flash: false, pace: 11, target: 11, botBase: true,
    about: ['The toughest bot in the game, with 5 in every stat.', 'Win a game to 11.'],
    goal: { type: 'win' }, pass: 'You beat the toughest bot!' },
  { id: 'comeback', level: 3, name: 'COMEBACK', kind: 'match', flash: false, pace: 9, target: 11, botBase: true,
    start: [0, 7],
    about: ['A level-9 bot with 5 in every stat, and you start 0-7 down.', 'Come back and win the game to 11.'],
    goal: { type: 'win' }, pass: 'What a comeback!' },
];

/**
 * FIND YOUR LEVEL (S26): a normal game to 11 against a level-5 bot with 5 in every stat, no flash, played from the
 * top of the Practice Mode screen. Not in CHALLENGES (no tick, no practice level of its own: `level` is unused); how it
 * went places you on a practice level (placeLevel) and suggests a challenge (suggestChallenge).
 * @type {Challenge}
 */
export const FIND_LEVEL = { id: 'find-your-level', level: 0, name: 'FIND YOUR LEVEL', kind: 'match', flash: false,
  pace: 5, target: 11, botBase: true,
  about: ['A normal game to 11 against a level-5 bot with 5 in every stat.', 'How you do picks your practice level.'],
  goal: { type: 'win' }, pass: 'Your practice level is set.' };

/** Whether a challenge is FIND YOUR LEVEL. @param {Challenge | null | undefined} ch */
export const isFind = ch => ch?.id === FIND_LEVEL.id;

/** Whether a challenge has a bot on court (a game, or S25's bot drills), not the ball feeder. @param {Challenge} ch */
export const hasBot = ch => ch.kind === 'match' || ch.kind === 'receive' || ch.kind === 'rally';

/** Whether a challenge plays as a drill (stepDrill: counts towards a goal, no score), not a game. @param {Challenge} ch */
export const isDrillKind = ch => ch.kind !== 'match';

/**
 * A match challenge's world from its starting score (S25's Comeback: 0–7 down), if it has one. Call it on a new
 * world (and after a restart). The human still serves first, as in any game against a bot.
 * @param {import('./world.js').World} w @param {Challenge} ch
 */
export function applyStart(w, ch) {
  if (ch.kind === 'match' && ch.start) w.match.scores = [ch.start[0], ch.start[1]];
}

/** A challenge by id (undefined if there's none). @param {string} id */
export const challengeById = id => CHALLENGES.find(c => c.id === id);

/** A practice level's challenges, in order. @param {number} level */
export const challengesOf = level => CHALLENGES.filter(c => c.level === level);

/**
 * The player's stats for a challenge: their character's, with its changes added and kept 1–10 (whole numbers).
 * @param {Challenge} ch @param {import('./stats.js').Stats} base
 * @returns {import('./stats.js').Stats}
 */
export function challengeStats(ch, base) {
  const d = ch.stats ?? {}, keep = (/** @type {number} */ v) => Math.max(STAT_MIN, Math.min(STAT_MAX, v));
  return { speed: keep(base.speed + (d.speed ?? 0)), reach: keep(base.reach + (d.reach ?? 0)),
    power: keep(base.power + (d.power ?? 0)) };
}

// --- the ball feeder ---------------------------------------------------------------------------------------------

/**
 * Where and how a feed leaves the front wall: Y high (between the tin and the out-line), Z just off the wall, and
 * across, X_SHARE of the way from the middle to its spot (so it comes at a gentle angle). Depth speeds from VZ_MIN to
 * VZ_MAX are tried (units per frame); the one whose first bounce lands nearest the spot's depth is kept.
 */
export const FEED = { Y: 36, Z: 2, X_SHARE: 0.5, VZ_MIN: 0.5, VZ_MAX: 8, VZ_STEP: 1 / 32 };

/**
 * A ball's first bounce on the floor, or null if it doesn't bounce (it goes out first) or comes off the back glass
 * first (a feed lands directly, never off the glass).
 * @param {import('./world.js').Ball} ball @param {any} p
 * @returns {{ x: number, z: number, side: boolean } | null}  side: it touched a side wall first
 */
function firstBounce(ball, p) {
  const path = predict(ball, p);
  let side = false;
  for (let k = 0; k < path.length; k++) {
    const ev = path[k].ev, at = k > 0 ? path[k - 1] : ball;     // a collision happens at the position before the step
    if (ev === 'sideWall') side = true;
    else if (ev === 'backGlass' || ev === 'frontWall') return null;
    else if (ev === 'floor') return { x: at.x / FP, z: at.z / FP, side };
  }
  return null;
}

/**
 * A fed ball, leaving the front wall towards a spot, with its speeds found with the real physics (so it holds at any
 * pace): the depth speed first (with no sideways speed, which doesn't change the depth), then the sideways speed by
 * bisection, as the serve's aim does.
 * @param {FeedSpot} spot @param {any} p  physics params
 * @returns {import('./world.js').Ball}
 */
export function feedBall(spot, p) {
  const F = FEED, x0 = spot.x * F.X_SHARE;
  const ball = makeBall({ x: Math.round(x0 * FP), y: F.Y * FP, z: F.Z * FP, vy: Math.round(spot.vy * FP) });
  let best = { vz: F.VZ_MIN * FP, err: Infinity };
  const stepV = Math.round(F.VZ_STEP * FP);
  for (let vz = F.VZ_MIN * FP; vz <= F.VZ_MAX * FP; vz += stepV) {
    const f = firstBounce({ ...ball, vz }, p);
    const err = f ? Math.abs(f.z - spot.z) : Infinity;
    if (err < best.err) best = { vz, err };
  }
  ball.vz = best.vz;
  const dir = spot.x < x0 ? -1 : 1;
  if (spot.x !== x0) {
    let lo = 0, hi = 8 * FP;                        // |vx|: lo lands short of the spot across, hi past it
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1, f = firstBounce({ ...ball, vx: dir * mid }, p);
      if (f && !f.side && (f.x - spot.x) * dir < 0) lo = mid; else hi = mid;
    }
    ball.vx = dir * hi;
  }
  return ball;
}

// --- the feeds speeding up (S28b) -------------------------------------------------------------------------------

/**
 * One step faster: the game speed and gravity of one difficulty level more, as LEVEL_TABLE steps them (so a step past
 * level 11 carries on in the same steps). Pressure starts at level 9's pace, reaches level 11's after 6 in a row, and
 * at most 2 steps beyond it.
 */
export const PACE_STEP = { speed: 6, gravity: 0x70 };

/**
 * How many steps faster a drill's next feed is: one for every `every` balls of the run so far (the goal's count),
 * capped. 0 for a challenge that doesn't speed up. @param {Drill} d
 */
export function paceStep(d) {
  const up = d.ch.speedUp;
  if (!up) return 0;
  return Math.min(up.steps, Math.floor((d.counts.done ?? 0) / up.every));
}

/**
 * The params `steps` faster than `base` (a new object; the base is kept as it is).
 * @template {{ speed: number, gravity: number }} P @param {P} base @param {number} steps @returns {P}
 */
export function fasterParams(base, steps) {
  if (!steps) return base;
  return { ...base, speed: base.speed + steps * PACE_STEP.speed, gravity: base.gravity + steps * PACE_STEP.gravity };
}

/** The drill world's params for its next feed (S28b: faster as a Pressure run goes on). @param {DrillWorld} w */
const feedParams = w => fasterParams(w.drill.base, paceStep(w.drill));

// --- serve targets -----------------------------------------------------------------------------------------------

/**
 * The serve drill's target boxes, in the receiver's back quarter: near the centre line or the side wall (|x|), and
 * SOFT's depth or HARD's (z). Taken in turn, each from the right box and then the left. (A serve from anywhere in the
 * box lands there: where you stand aims it across, the button picks the depth; world.js, serveTarget.)
 */
export const SERVE_TARGETS = [
  { near: true, hard: true }, { near: false, hard: false }, { near: false, hard: true }, { near: true, hard: false },
];
/** The boxes' edges: across from the centre line, and in depth. */
export const SERVE_BOX = { NEAR: [30, 78], WIDE: [78, 126], SOFT: [126, 153], HARD: [153, 180] };

/**
 * The n-th serve's box (the server alternates boxes: right first, so it lands on the left, x < 0).
 * @param {number} n
 * @returns {{ xMin: number, xMax: number, zMin: number, zMax: number, box: 'right' | 'left' }}
 */
export function serveTargetBox(n) {
  const t = SERVE_TARGETS[Math.floor(n / 2) % SERVE_TARGETS.length], box = n % 2 ? 'left' : 'right';
  const [a, b] = t.near ? SERVE_BOX.NEAR : SERVE_BOX.WIDE, [zMin, zMax] = t.hard ? SERVE_BOX.HARD : SERVE_BOX.SOFT;
  return box === 'right' ? { xMin: -b, xMax: -a, zMin, zMax, box } : { xMin: a, xMax: b, zMin, zMax, box };
}

// --- a drill -----------------------------------------------------------------------------------------------------

/**
 * Frames between feeds: the last one's message shows and the ball rests, then the next ball sits on the front wall
 * for SHOW frames (where it will come from) and leaves. LONG before the first feed. A feed nobody plays ends after
 * TIMEOUT frames. MESSAGE: how long a feed's message stays on the wall.
 */
export const DRILL_TIMING = { GAP: 80, FIRST: 110, SHOW: 30, TIMEOUT: 600, MESSAGE: 70, DONE: 100 };

/**
 * How a feed (or serve) went: returned (to the front wall, legally), or how it was lost; the button and whether it
 * was a volley; where it was hit across; where it first bounced after the wall (null if it didn't); in a bot drill,
 * the rally's shots that reached the front wall (S25).
 * @typedef {{ returned: boolean, reason: 'missed' | 'tin' | 'out' | 'down' | null, button: 'hard' | 'soft' | null,
 *   volley: boolean, hitX: number, landing: { x: number, z: number } | null, shots?: number }} Outcome
 */

/**
 * @typedef {object} Drill
 * @property {Challenge} ch
 * @property {import('./stats.js').Stats} stats  the player's (with the challenge's changes)
 * @property {'wait' | 'feed' | 'serve' | 'done'} phase
 * @property {number} t          frames in the phase
 * @property {number} n          feeds (or serves) so far
 * @property {Record<string, number>} counts  the goal's counts (see goalCounts)
 * @property {number} misses
 * @property {string} msg        the last feed's message for the wall ('' for none)
 * @property {boolean} good      the message is good news (drawn red rather than dark)
 * @property {number} msgAt      the world frame it was set
 * @property {{ button: 'hard' | 'soft', volley: boolean, x: number } | null} struck  the player's return this feed
 * @property {boolean} returned  it has reached the front wall
 * @property {ReturnType<typeof serveTargetBox> | null} target  the serve drill's box (null otherwise)
 * @property {boolean} passed
 * @property {number} shots      a bot drill's shots this rally that reached the front wall (the serve too)
 * @property {import('./world.js').World['params']} base  the challenge's own pace; the world's params are this, made
 *   faster, while a challenge with `speedUp` runs (S28b)
 */

/** @typedef {import('./world.js').World & { drill: Drill }} DrillWorld */

/**
 * The counts a goal keeps, all starting at 0: done (returns, volleys, serves on target; the streak for "in a row"),
 * best (the longest streak), or for hardSoft / angles the two kinds.
 * @param {Goal} g
 */
export function goalCounts(g) {
  if (g.type === 'hardSoft') return { hard: 0, soft: 0 };
  if (g.type === 'angles') return { across: 0, wall: 0 };
  if (g.type === 'returns' && g.outOf) return { done: 0, best: 0, set: 0 };
  return { done: 0, best: 0 };
}

/**
 * A world for a drill, at the challenge's pace, with the player's stats. A feed or serve drill has P1 alone (P2 is
 * parked behind the glass, out of the way, and not drawn); a bot drill (S25) has the bot as P2, with its own stats
 * (5, 5, 5 if the challenge says so), played by a CPU that the caller makes for slot 1.
 * @param {Challenge} ch
 * @param {{ seed?: number, stats?: import('./stats.js').Stats, botStats?: import('./stats.js').Stats, humanReach?: any,
 *   lower?: number }} [o]  lower: Practice Mode's difficulty, steps off the player's stats after the challenge's changes (S27)
 * @returns {DrillWorld}
 */
export function makeDrillWorld(ch, { seed = 0, stats = BASE_STATS, botStats = BASE_STATS, humanReach, lower = 0 } = {}) {
  const params = levelParams(ch.pace);
  if (humanReach !== undefined) params.humanReach = humanReach;
  const st = lowerStats(challengeStats(ch, stats), lower);
  const bot = ch.botBase ? BASE_STATS : botStats;
  const w = makeWorld({ target: 5, seed, params, cpu: [false, true], stats: [st, bot] });
  /** @type {DrillWorld} */
  const d = Object.assign(w, { drill: { ch, stats: st, phase: /** @type {Drill['phase']} */ ('wait'), t: 0, n: 0,
    counts: goalCounts(ch.goal), misses: 0, msg: '', good: false, msgAt: -Infinity, struck: null, returned: false,
    target: null, passed: false, shots: 0, base: params } });
  d.match.server = 0;
  if (ch.kind === 'serve') startServe(d);
  else if (hasBot(ch)) {
    startBotServe(d);                              // the players in place for the first serve, which waits a moment
    toWait(d, DRILL_TIMING.FIRST);
  } else {
    d.players[0].x = 0;
    d.players[0].z = 120 * FP;
    toWait(d, DRILL_TIMING.FIRST);
  }
  if (!hasBot(ch)) park(d);
  return d;
}

/**
 * A bot drill's next point (S25): the bot serves, from the right box and the left in turn; P1 receives. The world's
 * matchNo is set to the point's number so the CPU's position errors and serves change from point to point (they're
 * seeded by the match and the score, and a drill keeps no score). @param {DrillWorld} w
 */
function startBotServe(w) {
  const d = w.drill;
  w.matchNo = d.n;
  w.match.server = 1;
  w.match.box = d.n % 2 ? 'left' : 'right';
  setupServe(w);
  d.phase = 'serve';
  d.t = 0;
  d.struck = null;
  d.returned = false;
  d.shots = 0;
  if (d.ch.goal.type === 'rally') d.counts.done = 0;
}

/** P2 out of the way, behind the glass corner. @param {DrillWorld} w */
function park(w) {
  w.players[1].x = PLAYER_LIMITS.xMax * FP;
  w.players[1].z = PLAYER_LIMITS.zMax * FP;
  w.players[1].swing = null;
}

/** Between feeds (the world's phase 'point', so the ball rests). @param {DrillWorld} w @param {number} [frames] */
function toWait(w, frames = DRILL_TIMING.GAP) {
  const d = w.drill;
  d.phase = 'wait';
  d.t = -frames;                                   // counts up to 0, when the next ball leaves
  w.phase = 'point';
  w.landing = null;
}

/** The serve drill's next serve: P1 in the box (alternating), the target shown. @param {DrillWorld} w */
function startServe(w) {
  const d = w.drill;
  d.target = serveTargetBox(d.n);
  w.match.server = 0;
  w.match.box = d.target.box;
  setupServe(w);
  park(w);
  d.phase = 'serve';
  d.t = 0;
  d.struck = null;
  d.returned = false;
}

/** The next feed leaves the wall: P1's ball, as if the other player's shot had just come off it. @param {DrillWorld} w */
function launchFeed(w) {
  const d = w.drill, feeds = d.ch.feeds ?? [];
  w.params = feedParams(w);                          // S28b: a Pressure run gets faster (otherwise the same pace)
  w.ball = feedBall(feeds[d.n % feeds.length], w.params);
  w.rally = { ...makeRally(1), turn: 0, striker: 1 };     // P2 "struck" it; it has reached the wall: P1's ball
  w.phase = 'rally';
  w.landing = landingSpot(w.ball, w.params, false);
  d.phase = 'feed';
  d.t = 0;
  d.struck = null;
  d.returned = false;
}

/** No movement and no buttons. */
const STILL = { up: false, down: false, left: false, right: false, hard: false, soft: false };

/**
 * One sim step of a drill (in place of stepWorld): P1 moves and swings; the feed or serve plays out under the rally
 * rules; when it ends, its outcome counts towards the goal and the next comes after a pause. Returns the same events
 * stepWorld does (for the effects, the sounds and the animation).
 * A bot drill (S25) takes the bot's actions too (a2, from its CPU) and goes to stepBotDrill.
 * @param {DrillWorld} w @param {import('./player.js').Actions} a1 @param {import('./player.js').Actions} [a2]
 * @returns {import('./world.js').WorldEvent[]}
 */
export function stepDrill(w, a1, a2 = STILL) {
  /** @type {import('./world.js').WorldEvent[]} */
  const events = [];
  const d = w.drill, pl = w.players[0];
  d.t++;
  if (hasBot(d.ch)) stepBotDrill(w, a1, a2, events);
  else if (d.phase === 'serve' && w.phase === 'serve') {
    stepServe(w, [a1, STILL], events);
    park(w);
    const sv = events.find(e => e.type === 'serve');
    if (sv && sv.type === 'serve') d.struck = { button: sv.button, volley: false, x: w.ball.x / FP };
  } else if (d.phase === 'wait' || d.phase === 'done') {
    const e = stepPlayer(pl, a1, w.ball, w.params, w.frame, { isP1: true, turnIsP1: false, mayStrike: false }, d.stats);
    if (e) events.push({ ...e, side: 0 });
    if (d.phase === 'wait' && d.ch.kind === 'feed') {
      if (d.t === -DRILL_TIMING.SHOW) showNext(w);
      if (d.t >= 0) launchFeed(w);
    } else if (d.phase === 'wait' && d.t >= 0) startServe(w);
    else if (d.phase === 'done' && d.t >= DRILL_TIMING.DONE) w.phase = 'over';
  } else {
    playOut(w, a1, events);
  }
  w.frame++;
  return events;
}

/**
 * One step of a bot drill (S25): between points the players may walk about (no swings land); then the bot serves
 * (stepServe, as in a match) and the rally plays under the rally rules, with both players' swings, until it ends.
 *  - receive: when P1's return reaches the front wall it counts and the point ends there; a serve P1 doesn't get
 *    back is a miss.
 *  - rally: every strike that reaches the front wall is a shot (the serve too); the drill passes the moment a rally
 *    reaches the goal's count, and otherwise the rally's length is shown when it ends.
 * @param {DrillWorld} w @param {import('./player.js').Actions} a1 @param {import('./player.js').Actions} a2
 * @param {import('./world.js').WorldEvent[]} events
 */
function stepBotDrill(w, a1, a2, events) {
  const d = w.drill;
  if (d.phase === 'wait' || d.phase === 'done') {
    const e = stepPlayer(w.players[0], a1, w.ball, w.params, w.frame, { isP1: true, turnIsP1: false, mayStrike: false },
      d.stats);
    if (e) events.push({ ...e, side: 0 });
    if (d.phase === 'wait' && d.t >= 0) startBotServe(w);
    else if (d.phase === 'done' && d.t >= DRILL_TIMING.DONE) w.phase = 'over';
    return;
  }
  if (w.phase === 'serve') {
    stepServe(w, [a1, a2], events);              // the serve counts as a shot when it reaches the wall, below
    return;
  }
  const r = w.rally, acts = [a1, a2];
  for (const side of /** @type {(0 | 1)[]} */ ([0, 1])) {
    const e = stepPlayer(w.players[side], acts[side], w.ball, w.params, w.frame, turnOf(w, side), w.stats[side]);
    if (!e) continue;
    events.push({ ...e, side });
    if (e.type === 'hit') {
      const volley = r.bounces === 0;
      if (rallyStrike(r, side, w.ball)) {
        if (side === 0) d.struck = { button: e.button, volley, x: (e.ball?.x ?? w.ball.x) / FP };
        w.landing = landingSpot(w.ball, w.params, true);
      }
    }
  }
  const at = { x: w.ball.x / FP, y: w.ball.y / FP, z: w.ball.z / FP };
  const needed = r.needFront;
  const { ev, result } = stepBall(r, w.ball, w.params);
  if (ev) events.push({ type: 'ball', ev, ...at });
  if (ev === 'floor') w.landing = null;
  const reached = needed && !r.needFront && !result;          // a strike just reached the front wall, legally
  /** @type {Outcome} */
  const o = { returned: false, reason: null, button: d.struck?.button ?? null, volley: !!d.struck?.volley,
    hitX: d.struck?.x ?? 0, landing: null, shots: d.shots };
  if (reached) {
    d.shots++;
    o.shots = d.shots;
    if (d.ch.kind === 'receive' && r.striker === 0) {
      o.returned = true;
      return finish(w, o, events);
    }
    if (d.ch.goal.type === 'rally') {
      d.counts.done = d.shots;
      d.counts.best = Math.max(d.counts.best, d.shots);
      if (d.shots >= d.ch.goal.count) {
        o.returned = true;
        return finish(w, o, events);
      }
    }
  }
  if (result) {
    // receive: P1's return went in the tin, out or down (or P1 never got it back); rally: it ended, however
    o.reason = d.ch.kind === 'receive' && r.striker === 0 && result.reason !== 'notUp' ? result.reason : 'missed';
    finish(w, o, events);
  }
}

/** The next feed's ball, resting on the front wall where it will leave from. @param {DrillWorld} w */
function showNext(w) {
  const d = w.drill, feeds = d.ch.feeds ?? [];
  const b = feedBall(feeds[d.n % feeds.length], feedParams(w));
  w.ball = makeBall({ x: b.x, y: b.y, z: b.z });
}

/**
 * A feed (or a serve after its launch) in play: P1's swing, then the ball under the rally rules.
 * @param {DrillWorld} w @param {import('./player.js').Actions} a1 @param {import('./world.js').WorldEvent[]} events
 */
function playOut(w, a1, events) {
  const d = w.drill, r = w.rally;
  const e = stepPlayer(w.players[0], d.phase === 'serve' ? STILL : a1, w.ball, w.params, w.frame, turnOf(w, 0), d.stats);
  if (e) {
    events.push({ ...e, side: 0 });
    if (e.type === 'hit') {
      const volley = r.bounces === 0;
      if (rallyStrike(r, 0, w.ball)) {
        d.struck = { button: e.button, volley, x: (e.ball?.x ?? w.ball.x) / FP };   // where the ball was met
        w.landing = landingSpot(w.ball, w.params, true);
      }
    }
  }
  const at = { x: w.ball.x / FP, y: w.ball.y / FP, z: w.ball.z / FP };
  const { ev, result } = stepBall(r, w.ball, w.params);
  if (ev) events.push({ type: 'ball', ev, ...at });
  if (ev === 'floor') w.landing = null;
  if (d.struck && r.striker === 0 && !r.needFront) d.returned = true;
  /** @type {Outcome} */
  const o = { returned: false, reason: null, button: d.struck?.button ?? null, volley: !!d.struck?.volley,
    hitX: d.struck?.x ?? 0, landing: null };
  if (result) {
    o.reason = !d.struck || r.striker !== 0 ? 'missed' : result.reason === 'notUp' ? 'missed' : result.reason;
    finish(w, o, events);
  } else if (ev === 'floor' && d.returned) {
    o.returned = true;
    o.landing = { x: at.x, z: at.z };
    finish(w, o, events);
  } else if (d.t > DRILL_TIMING.TIMEOUT) {
    o.reason = 'missed';
    finish(w, o, events);
  }
}

/**
 * A feed or serve is over: count it towards the goal, set the wall's message, and go on (or end, passed).
 * @param {DrillWorld} w @param {Outcome} o @param {import('./world.js').WorldEvent[]} events
 */
function finish(w, o, events) {
  const d = w.drill;
  const { msg, good } = judge(d, o);
  d.n++;
  d.msg = msg;
  d.good = good;
  d.msgAt = w.frame;
  if (!o.returned) d.misses++;
  d.passed = goalMet(d.ch.goal, d.counts);
  if (d.passed) {
    d.phase = 'done';
    d.t = 0;
    w.phase = 'point';
    w.landing = null;
    events.push({ type: 'match', winner: 0, scores: [0, 0] });
  } else toWait(w);
}

/**
 * Count one outcome towards a drill's goal, and the message for the wall.
 * @param {Drill} d @param {Outcome} o
 * @returns {{ msg: string, good: boolean }}
 */
export function judge(d, o) {
  const g = d.ch.goal, c = d.counts;
  if (d.ch.kind === 'serve') {
    const t = d.target, l = o.landing;
    const on = !!(t && l && l.x >= t.xMin && l.x <= t.xMax && l.z >= t.zMin && l.z <= t.zMax);
    if (on) c.done++;
    return on ? { msg: 'ON TARGET!', good: true } : { msg: l ? 'MISSED THE BOX' : lostWord(o), good: false };
  }
  if (g.type === 'rally') {                               // the rally's length (counted as it went, in stepBotDrill)
    const n = o.shots ?? 0;
    c.best = Math.max(c.best, n);
    if (n >= g.count) return { msg: `${n} SHOTS!`, good: true };
    c.done = 0;
    return { msg: `RALLY OF ${n}`, good: false };
  }
  if (g.type === 'returns' && g.outOf) {                  // in sets: a set that ends short starts a new one
    if (o.returned) c.done++;
    c.set++;
    c.best = Math.max(c.best, c.done);
    const word = o.returned ? 'GOOD!' : lostWord(o);
    if (c.done < g.count && c.set >= g.outOf) {
      c.done = 0;
      c.set = 0;
      return { msg: 'NEW SET OF ' + g.outOf, good: false };
    }
    return { msg: word, good: o.returned };
  }
  if (!o.returned) {
    if ((g.type === 'returns' && g.inARow) || g.type === 'length' || (g.type === 'drops' && o.reason === 'tin')) c.done = 0;
    return { msg: lostWord(o), good: false };
  }
  const l = /** @type {{ x: number, z: number }} */ (o.landing);
  if (g.type === 'returns') {
    c.done++;
    c.best = Math.max(c.best, c.done);
    return { msg: 'GOOD!', good: true };
  }
  if (g.type === 'length') {
    const deep = !!l && l.z > LINES.SHORT_Z;
    if (o.button === 'hard' && deep) {
      c.done++;
      c.best = Math.max(c.best, c.done);
      return { msg: 'GOOD LENGTH!', good: true };
    }
    c.done = 0;
    return { msg: o.button === 'hard' ? 'TOO SHORT' : 'THAT WAS SOFT', good: false };
  }
  if (g.type === 'drops') {
    const short = !!l && l.z < LINES.SHORT_Z, wide = !!l && Math.abs(l.x) >= LINES.SIDE - LINES.BOX_W;
    if (o.button === 'soft' && short && wide) {
      c.done++;
      c.best = Math.max(c.best, c.done);
      return { msg: 'TIGHT DROP!', good: true };
    }
    return { msg: o.button === 'hard' ? 'THAT WAS HARD' : !short ? 'TOO DEEP' : 'NOT TIGHT', good: false };
  }
  if (g.type === 'volleys') {
    if (o.volley) c.done++;
    return o.volley ? { msg: 'VOLLEY!', good: true } : { msg: 'IT BOUNCED FIRST', good: false };
  }
  if (g.type === 'hardSoft') {
    const deep = l.z > LINES.SHORT_Z;
    if (o.button === 'hard' && deep) { c.hard++; return { msg: 'HARD AND DEEP!', good: true }; }
    if (o.button === 'soft' && !deep) { c.soft++; return { msg: 'SOFT AND SHORT!', good: true }; }
    return { msg: o.button === 'hard' ? 'HARD, BUT SHORT' : 'SOFT, BUT DEEP', good: false };
  }
  if (g.type === 'angles') {
    const across = Math.sign(l.x) !== Math.sign(o.hitX) && Math.sign(l.x) !== 0;
    if (across) { c.across++; return { msg: 'ACROSS!', good: true }; }
    c.wall++;
    return { msg: 'DOWN THE WALL!', good: true };
  }
  return { msg: 'GOOD!', good: true };
}

/** How a ball was lost, as the wall says it. @param {Outcome} o */
const lostWord = o => (o.reason === 'tin' ? 'TIN' : o.reason === 'out' ? 'OUT' : o.reason === 'down' ? 'DOWN' : 'MISSED');

/**
 * Whether a goal is met by its counts (a 'win' goal is met by winning the game, not here).
 * @param {Goal} g @param {Record<string, number>} c
 */
export function goalMet(g, c) {
  if (g.type === 'hardSoft') return c.hard >= g.count && c.soft >= g.count;
  if (g.type === 'angles') return c.across >= g.count && c.wall >= g.count;
  if (g.type === 'win') return false;
  if (g.type === 'rally') return c.best >= g.count;
  return c.done >= g.count;
}

/**
 * The goal's progress as short lines (the drill's margin panel): "RETURNED 7/10", "IN A ROW 3/10", "HARD DEEP 2/4" …
 * @param {Goal} g @param {Record<string, number>} c
 * @returns {string[]}
 */
export function progressLines(g, c) {
  const of = (/** @type {number} */ n, /** @type {number} */ m) => `${Math.min(n, m)}/${m}`;
  if (g.type === 'hardSoft') return [`HARD DEEP ${of(c.hard, g.count)}`, `SOFT SHORT ${of(c.soft, g.count)}`];
  if (g.type === 'angles') return [`ACROSS ${of(c.across, g.count)}`, `DOWN WALL ${of(c.wall, g.count)}`];
  if (g.type === 'volleys') return [`VOLLEYS ${of(c.done, g.count)}`];
  if (g.type === 'serves') return [`ON TARGET ${of(c.done, g.count)}`];
  if (g.type === 'length') return [`IN A ROW ${of(c.done, g.count)}`];
  if (g.type === 'drops') return [`TIGHT DROPS ${of(c.done, g.count)}`];
  if (g.type === 'rally') return [`THIS RALLY ${c.done}`, `BEST ${of(c.best, g.count)}`];
  if (g.type === 'returns' && g.outOf) return [`RETURNED ${of(c.done, g.count)}`, `THIS SET ${of(c.set, g.outOf)}`];
  if (g.type === 'returns') return [`${g.inARow ? 'IN A ROW' : 'RETURNED'} ${of(c.done, g.count)}`];
  return [];
}

// --- FIND YOUR LEVEL (S26) ---------------------------------------------------------------------------------------

/**
 * How the points were lost in FIND YOUR LEVEL: a ball not got back that first landed deep (behind the short line) or
 * short (a drop), or your own shot in the tin (or onto the floor before the wall: too low), or out.
 * @typedef {{ deep: number, drops: number, tin: number, out: number }} Losses
 */
/** @typedef {keyof Losses} LossKind */

/**
 * A log of how one side's points were lost, fed with the world's events each step (logLosses). `by` and `bounce`
 * follow the ball: who struck it last, and where it first landed since.
 * @typedef {{ lost: Losses, by: 0 | 1 | null, bounce: number | null }} LossLog
 */

/** @returns {LossLog} */
export const makeLossLog = () => ({ lost: { deep: 0, drops: 0, tin: 0, out: 0 }, by: null, bounce: null });

/**
 * Feed a step's events into the log for `side` (the human): each rally `side` loses is put down to a kind.
 * @param {LossLog} log @param {import('./world.js').WorldEvent[]} events @param {0 | 1} [side]
 */
export function logLosses(log, events, side = 0) {
  for (const e of events) {
    if (e.type === 'serve' || e.type === 'hit') { log.by = e.side; log.bounce = null; }
    else if (e.type === 'ball' && e.ev === 'floor' && log.bounce === null) log.bounce = e.z;
    else if (e.type === 'rally') {
      if (e.winner !== side) log.lost[lossKind(e.reason, log.bounce)]++;
      log.by = null;
      log.bounce = null;
    }
  }
}

/**
 * A lost rally's kind: your shot in the tin or down (too low) or out; otherwise (a second bounce) the ball you didn't
 * get back, by where it first landed.
 * @param {import('./rally.js').RallyReason} reason @param {number | null} bounce  its first landing's depth (units)
 * @returns {LossKind}
 */
export function lossKind(reason, bounce) {
  if (reason === 'tin' || reason === 'down') return 'tin';
  if (reason === 'out') return 'out';
  return bounce !== null && bounce <= LINES.SHORT_Z ? 'drops' : 'deep';
}

/**
 * The placing: in a game you win, the most points the bot may get for each practice level above Beginner. S28b (the
 * owner's call at CP-M, where 11–1 placed Advanced): 0–1 Expert, 2–3 Advanced, 4–5 Improver; a lost game, or the bot
 * on 6 or more, Beginner (S26 had 0 / 1 / 2 / 3+). Measured with `node test/measure-find.js`.
 */
export const FIND_PLACES = { IMPROVER: 5, ADVANCED: 3, EXPERT: 1 };

/**
 * The practice level FIND YOUR LEVEL places you on (an index into PRACTICE_LEVELS), from the final score.
 * @param {[number, number]} scores  yours, the bot's
 * @returns {number}
 */
export function placeLevel([mine, bot]) {
  const P = FIND_PLACES;
  if (mine <= bot) return 0;
  return bot <= P.EXPERT ? 3 : bot <= P.ADVANCED ? 2 : bot <= P.IMPROVER ? 1 : 0;
}

/**
 * The challenge to try first, on each practice level, for the kind of point you lost most (the first of deep, drops,
 * tin, out on a tie). Some point a level down, where that skill is drilled.
 * @type {Record<LossKind, string[]>}
 */
export const FIND_SUGGEST = {
  deep: ['run-and-hit', 'corners', 'back-corners', 'pressure'],
  drops: ['run-and-hit', 'corners', 'drop-chase', 'pressure'],
  tin: ['hard-and-soft', 'hard-and-soft', 'tight-drops', 'tight-drops'],
  out: ['hard-and-soft', 'hard-and-soft', 'length', 'length'],
};

/**
 * What FIND YOUR LEVEL suggests: the kind of point you lost most (null if you lost none) and the challenge for it on
 * your new practice level (with none lost, that level's last, hardest challenge).
 * @param {number} level @param {Losses} lost
 * @returns {{ kind: LossKind | null, ch: Challenge }}
 */
export function suggestChallenge(level, lost) {
  /** @type {LossKind[]} */
  const kinds = ['deep', 'drops', 'tin', 'out'];
  const kind = kinds.reduce((a, k) => (lost[k] > lost[a] ? k : a), kinds[0]);
  if (lost[kind] === 0) {
    const list = challengesOf(level);
    return { kind: null, ch: list[list.length - 1] };
  }
  return { kind, ch: /** @type {Challenge} */ (challengeById(FIND_SUGGEST[kind][level])) };
}

// --- progress: the ticks and the practice level, saved in the browser --------------------------------------------

/**
 * @typedef {{ passed: string[], level: number, found: boolean }} PracticeProgress  passed: the challenges' ids with a
 *   tick; level: your practice level (the Practice Mode screen opens on it); found: FIND YOUR LEVEL has been played
 *   (S26; until then, with nothing passed, the screen opens on it)
 */

/** Where it's kept, and its version (a save of another version is ignored). */
export const PRACTICE_KEY = 'hogg-squash.practice';
const PRACTICE_VERSION = 1;

/** No ticks yet, Beginner, FIND YOUR LEVEL not played. @returns {PracticeProgress} */
export const newProgress = () => ({ passed: [], level: 0, found: false });

/**
 * FIND YOUR LEVEL placed you: your practice level is set to it (up or down), and it has been played. The ticks stay.
 * @param {PracticeProgress} p @param {number} level
 */
export function recordFound(p, level) {
  p.level = level;
  p.found = true;
}

/**
 * A challenge was passed: its tick, and when that completes your practice level's list, your level moves up one
 * (FIND YOUR LEVEL sets it too, recordFound). Returns whether anything changed.
 * @param {PracticeProgress} p @param {Challenge} ch
 */
export function recordPass(p, ch) {
  if (p.passed.includes(ch.id)) return false;
  p.passed.push(ch.id);
  const mine = challengesOf(p.level);
  if (mine.length && mine.every(c => p.passed.includes(c.id)) && challengesOf(p.level + 1).length) p.level++;
  return true;
}

/**
 * The saved progress, or a new one (none, blocked, broken or another version). Unknown ids are dropped.
 * @param {{ getItem(k: string): string | null } | null} store
 * @returns {PracticeProgress}
 */
export function loadPractice(store) {
  try {
    const raw = store?.getItem(PRACTICE_KEY);
    if (!raw) return newProgress();
    const data = JSON.parse(raw);
    if (data?.version !== PRACTICE_VERSION || !Array.isArray(data.passed)) return newProgress();
    const level = Number.isInteger(data.level) && data.level >= 0 && data.level < PRACTICE_LEVELS.length ? data.level : 0;
    return { passed: data.passed.filter((/** @type {unknown} */ id) => typeof id === 'string' && challengeById(id)), level,
      found: data.found === true };   // a save from before S26 has none: not played
  } catch {
    return newProgress();
  }
}

/**
 * Keep the progress (false if the browser blocks storage).
 * @param {{ setItem(k: string, v: string): void } | null} store @param {PracticeProgress} p
 */
export function savePractice(store, p) {
  if (!store) return false;
  try {
    store.setItem(PRACTICE_KEY, JSON.stringify({ version: PRACTICE_VERSION, passed: p.passed, level: p.level,
      found: !!p.found }));
    return true;
  } catch {
    return false;
  }
}

