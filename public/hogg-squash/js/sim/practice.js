// @ts-check
// Practice Mode (S24; docs/plan-v4.md, L6 and S24): challenges, each practising one skill with a goal, grouped in four
// practice levels (Beginner, Improver, Advanced, Expert; S24 has the first two, S25 adds the rest). A challenge is data
// (CHALLENGES): its name, what it practises, whether the white flash shows, any change to the player's stats, and
// either a bot to beat in a game (kind 'match': the normal world and CPU) or balls fed to the player with no opponent
// (kind 'feed', or 'serve' for the serve drill), with a goal to reach.
// The ball feeder: each feed is a ball launched from the front wall towards a spot on the floor (feedBall solves its
// speeds with the real physics, as the serve's aim is), as if an opponent's shot had just come off the wall: it's the
// player's ball, one bounce allowed. The player's return must reach the front wall as in a rally (no tin, no out); its
// first bounce is where it landed. A drill keeps feeding until the goal is reached (nothing is lost for a miss, though
// "in a row" goals start again). The serve drill uses the world's own serve, aimed at a target box.
// Pure sim code: no DOM. Deterministic (the feeds are a fixed list; nothing random).
// Progress (the ticks and the practice level) is saved in the browser by main.js (loadPractice / savePractice).
import { FP, makeBall, predict } from '../squash-physics.js';
import { makeWorld, setupServe, stepServe, turnOf, landingSpot } from './world.js';
import { levelParams } from './difficulty.js';
import { makeRally, rallyStrike, stepBall } from './rally.js';
import { stepPlayer, PLAYER_LIMITS } from './player.js';
import { LINES } from './court-rules.js';
import { BASE_STATS, STAT_MIN, STAT_MAX } from './stats.js';

/** The practice levels, easiest first (S24 fills the first two; S25 the others). */
export const PRACTICE_LEVELS = ['BEGINNER', 'IMPROVER', 'ADVANCED', 'EXPERT'];

/**
 * A spot the feeder aims at: the fed ball's first bounce (x across, z depth, game units) and its height speed when
 * it leaves the wall (units per frame: higher is a loftier, slower ball).
 * @typedef {{ x: number, z: number, vy: number }} FeedSpot
 */
/**
 * A challenge's goal:
 *  returns: return `count` balls (good returns: up to the front wall, above the tin), `inARow`: without a miss;
 *  hardSoft: `count` HARD returns landing deep (behind the short line) and `count` SOFT ones landing short (in front);
 *  angles: `count` returns across (landing on the other side of the centre line from where it was hit) and `count`
 *    down the wall (landing on the same side);
 *  volleys: `count` good returns hit before the ball bounced;
 *  serves: `count` serves landing in the target box;
 *  win: win the game.
 * @typedef {{ type: 'returns', count: number, inARow?: boolean } | { type: 'hardSoft' | 'angles' | 'volleys' | 'serves',
 *   count: number } | { type: 'win' }} Goal
 */
/**
 * @typedef {object} Challenge
 * @property {string} id         saved with its tick (never change one)
 * @property {number} level      its practice level (index into PRACTICE_LEVELS)
 * @property {string} name       as listed (large font)
 * @property {string[]} about    what to do, a line or two (small font)
 * @property {'feed' | 'serve' | 'match'} kind
 * @property {boolean} flash     the white flash while the ball is in clean reach
 * @property {Partial<import('./stats.js').Stats>} [stats]  changes to the player's stats (added, kept 1–10)
 * @property {number} pace       the difficulty level whose pace (and, in a match, CPU) it plays
 * @property {FeedSpot[]} [feeds]  kind 'feed': the spots, fed in turn (round and round)
 * @property {number} [target]   kind 'match': points to win
 * @property {boolean} [botBase] kind 'match': the bot plays with 5, 5, 5 whatever it looks like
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
];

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
 * was a volley; where it was hit across; where it first bounced after the wall (null if it didn't).
 * @typedef {{ returned: boolean, reason: 'missed' | 'tin' | 'out' | 'down' | null, button: 'hard' | 'soft' | null,
 *   volley: boolean, hitX: number, landing: { x: number, z: number } | null }} Outcome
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
  return { done: 0, best: 0 };
}

/**
 * A world for a feed or serve drill: P1 alone (P2 is parked behind the glass, out of the way, and not drawn), at the
 * challenge's pace, with the player's stats.
 * @param {Challenge} ch @param {{ seed?: number, stats?: import('./stats.js').Stats, humanReach?: any }} [o]
 * @returns {DrillWorld}
 */
export function makeDrillWorld(ch, { seed = 0, stats = BASE_STATS, humanReach } = {}) {
  const params = levelParams(ch.pace);
  if (humanReach !== undefined) params.humanReach = humanReach;
  const st = challengeStats(ch, stats);
  const w = makeWorld({ target: 5, seed, params, cpu: [false, true], stats: [st, BASE_STATS] });
  /** @type {DrillWorld} */
  const d = Object.assign(w, { drill: { ch, stats: st, phase: /** @type {Drill['phase']} */ ('wait'), t: 0, n: 0,
    counts: goalCounts(ch.goal), misses: 0, msg: '', good: false, msgAt: -Infinity, struck: null, returned: false,
    target: null, passed: false } });
  d.match.server = 0;
  if (ch.kind === 'serve') startServe(d);
  else {
    d.players[0].x = 0;
    d.players[0].z = 120 * FP;
    toWait(d, DRILL_TIMING.FIRST);
  }
  park(d);
  return d;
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
 * @param {DrillWorld} w @param {import('./player.js').Actions} a1
 * @returns {import('./world.js').WorldEvent[]}
 */
export function stepDrill(w, a1) {
  /** @type {import('./world.js').WorldEvent[]} */
  const events = [];
  const d = w.drill, pl = w.players[0];
  d.t++;
  if (d.phase === 'serve' && w.phase === 'serve') {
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

/** The next feed's ball, resting on the front wall where it will leave from. @param {DrillWorld} w */
function showNext(w) {
  const d = w.drill, feeds = d.ch.feeds ?? [];
  const b = feedBall(feeds[d.n % feeds.length], w.params);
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
  if (!o.returned) {
    if (g.type === 'returns' && g.inARow) c.done = 0;
    return { msg: lostWord(o), good: false };
  }
  const l = /** @type {{ x: number, z: number }} */ (o.landing);
  if (g.type === 'returns') {
    c.done++;
    c.best = Math.max(c.best, c.done);
    return { msg: 'GOOD!', good: true };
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
  if (g.type === 'returns') return [`${g.inARow ? 'IN A ROW' : 'RETURNED'} ${of(c.done, g.count)}`];
  return [];
}

// --- progress: the ticks and the practice level, saved in the browser --------------------------------------------

/**
 * @typedef {{ passed: string[], level: number }} PracticeProgress  passed: the challenges' ids with a tick; level: your
 *   practice level (the Practice Mode screen opens on it)
 */

/** Where it's kept, and its version (a save of another version is ignored). */
export const PRACTICE_KEY = 'hogg-squash.practice';
const PRACTICE_VERSION = 1;

/** No ticks yet, Beginner. @returns {PracticeProgress} */
export const newProgress = () => ({ passed: [], level: 0 });

/**
 * A challenge was passed: its tick, and when that completes your practice level's list, your level moves up one
 * (until S26's FIND YOUR LEVEL sets it too). Returns whether anything changed.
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
    return { passed: data.passed.filter((/** @type {unknown} */ id) => typeof id === 'string' && challengeById(id)), level };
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
    store.setItem(PRACTICE_KEY, JSON.stringify({ version: PRACTICE_VERSION, passed: p.passed, level: p.level }));
    return true;
  } catch {
    return false;
  }
}

