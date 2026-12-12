// @ts-check
// Boot: wires the loop, the keyboard and gamepads, the screens (js/ui/), the CPU, the world (all game logic is in
// js/sim/) and the renderer.
// The screens (docs/decisions.md, "Screens"): title → 1P / 2P → MATCH (S24) → match length → level (1P only) → characters (S15) →
// controllers → match → result → rematch (the same characters) or menu, and title → options (remap keys, saved in localStorage) → key test. Menus take arrows / WASD (any player's movement keys), Enter / Space or a HARD key
// for OK, Esc or a SOFT key for back, and on a pad the D-pad or stick, A (OK), B / X (back) and Start.
// In a match Esc or Start opens the pause menu (Resume / Restart match / Quit to title); so do losing focus, hiding
// the tab and leaving fullscreen. 1P: WASD + F HARD / G SOFT against the CPU, the human serving first. 2P: P1 as
// above, P2 arrows + Numpad 0 (HARD) / Numpad . (SOFT).
// Gamepads: on the controllers screen any button on a pad joins it to the next player without one (P1 first); the
// keys keep working alongside. In a match a new pad's button brings that screen up over it, and unplugging a pad that
// plays shows "Controller disconnected" and waits.
// Touch (phones and tablets, input/touch.js): on-screen stick, HARD and SOFT for P1, a pause button in a match, and
// menu items work by tapping. They show on the first touch and hide on a key press or pad use (no setting); 2P can't
// be picked while they show. A portrait phone is told to turn sideways (and pauses).
// The title's GO TO HOME goes back to the website's start page.
// The title's FEEDBACK (S28, under OPTIONS since 2.28.1) opens an HTML box over the canvas (ui/feedback.js) while the screen is 'feedback';
// it posts to the site's Worker (src/worker.js), which keeps the message in D1.
// The tournament (S17, title → 2 PLAYERS → TOURNAMENT since S24; rules in sim/tournament.js, screens in ui/screens.js and ui/tournament.js):
// a knockout bracket of 2–16 with humans and bots, saved in localStorage after every match (and when it starts), so
// the title can continue it. A tournament match is built from the bracket's next match (its sides, length, level and
// seed), and its result goes back to the bracket; Skip match on the pause menu plays the rest out at once. S18 drew
// it in A12's look (the trophy sheet, assets/tournament.png, loads with the art), with a round title card over the
// court before each played or watched match (CARD_STEPS, or OK).
// Practice Mode (S24, title → 1 PLAYER → PRACTICE MODE; challenges in sim/practice.js, screens in ui/screens.js and
// ui/practice.js): a drill plays in its own world (stepDrill in place of stepWorld: P1 alone, balls fed from the front
// wall or serves to a target, its HUD from render/hud.js's drawDrillHud); a match challenge is a normal match at its
// level and length (from its starting score, S25's Comeback). S25's bot drills (return of serve, long rally) are drills
// with the bot on court: its CPU plays slot 1 and both players are drawn. FIND YOUR LEVEL (S26) is a match challenge
// too; how P1 lost each point is logged (logLosses) and handed to the result, which places them and suggests a challenge. Challenges with the white flash light P1 up white while the ball is in clean reach (inCleanReach;
// drawing only). The ticks and practice level are saved in localStorage when a challenge is first passed.
// Sound (S13, js/audio/): silent until the first key, click or tap (the browser's rule; a gamepad-only player sees a
// note on the title). The world's events and the menu moves play sounds by name; the Effects level is on the options
// screen, Sound on/off in the pause menu and on the speaker button (both saved), and the sound stops while paused,
// blurred, hidden or turned sideways. ?sound=log logs every sound as it plays; ?sound=off starts with Sound off.
// A ball sound's volume follows the ball's speed and depth, and every sound pans a little by the ball's x (S14).
// Debug keys: ` toggles the debug overlay, ' steps the court view:
// the painted court, the code court (with the code ball and effects), and the painted court with the code's lines
// over it in cyan, for checking that they match.
// URL options (debug shortcuts): ?mode=2p, ?level=1..11 or ?to=5|7|9|11 skips the menus and starts that match at once
// (the others at their defaults: 1P, level 5, first to 9; 2P always plays at level 7's pace), ?seed=<n> seed for the
// 2P first server and the CPU's choices (default random),
// ?h=<px> character height at the back, ?curve=true|half|old the true-scale, CP-B or S3 height curve (for comparing),
// ?cam=zoom|old the S8b camera candidates the owner didn't pick, for comparison (the frozen camera is wide; old is S1's),
// ?racket=off draws the swings without the racket shift, ?racket=s8b|a with S8b's shift or S12's candidate A (for comparing),
// ?reach=0.5..1.25 sets the human players' hit zones to that share (S12b, for trying sizes; the CPU's shrink with
// them; front,behind,forehand,backhand sets one share each, S12c; oval or round4 the corners, S12d),
// ?scale=int whole-number scaling only (default: fill the window),
// ?slow=<n> slow motion (the sim runs n times slower), ?dev exposes the game as window.hogg for testing,
// ?court=code|lines starts on that court view, ?logo=on shows the logo slot (LOGO in render/hud.js) for testing.
// ?roster=<n> a test roster of n characters (copies of the real ones, S19) and ?drop=sells,zain one without those, for the
// characters screens (a pick of a copy falls back to the real roster on the next normal visit).
// ?stats=<id>:<speed>,<reach>,<power> tries a character's stats (S21; 1–10 each; several joined by ;), never saved.
// The players are the animated sprites of the characters they picked (S15: assets/characters.json, the roster; each
// character's sheet, e.g. zain-100.png + .json, loaded before the game starts, recoloured for its skin and hair if it has
// recolours (none do since A16; the support stays for a later character), P2 / the CPU in the swapped kit, the
// character's own swap if it has one, S15b; the champion screen plays its trophy pose if its sheet has one, S20).
// A roster entry or sheet that breaks the contract is left out with a warning (roster.js).
// The score panels, the wall and the result name each side by its character. The sim never sees the characters, only
// each side's stats (S21: speed, reach and power from the roster, for humans and the CPU alike; sim/stats.js).
// \ or ?boxes shows the placeholder boxes instead (debug); they're also the fallback if loading fails.
// The court, ball, effects, font, HUD pieces and title (A4, A5) load alongside; without them the code court and
// shapes are drawn, with plain canvas text.
import { startLoop, SIM_HZ } from './engine/loop.js';
import { createScreen, WIDTH, HEIGHT } from './engine/screen.js';
import { createKeyboard } from './input/keyboard.js';
import { layoutCodes, readActions, padActions, combineActions, makeSeats, seatOf, joinPad, dropPad,
  forgetLost, swapSeats } from './input/actions.js';
import { createPads, padName } from './input/gamepad.js';
import { createTouchControls, makeTouchState, touchShowing, noteTouch, noteKeyOrPad, touchActions, touchNavs }
  from './input/touch.js';
import { browserStore, loadLayouts, saveLayouts, helpLines, seatLabel, TOUCH_HELP } from './input/keymap.js';
import { makeWorld, stepWorld, turnOf } from './sim/world.js';
import { inCleanReach } from './sim/player.js';
import { makeDrillWorld, stepDrill, loadPractice, savePractice, hasBot, isDrillKind, applyStart,
  makeLossLog, logLosses } from './sim/practice.js';
import { makeCpu, cpuActions } from './sim/cpu.js';
import { paramsFor, toLevel } from './sim/difficulty.js';
import { BASE_STATS, parseStatsQuery } from './sim/stats.js';
import { MATCH_LENGTHS } from './sim/match.js';
import { loadTournament, saveTournament, clearTournament, playOut, entrantLabel } from './sim/tournament.js';
import { useCamera } from './render/projection.js';
import { drawCourt, useCourt, COURT_VIEWS } from './render/court.js';
import { drawActors, heights, shifts } from './render/actors.js';
import { loadAssets } from './engine/assets.js';
import { parseSheet, createAnimator, stepAnimator, frameAt, RACKET } from './render/sprites.js';
import { parseRoster, testRoster, sheetProblems, sideNames, fitsTwoLines, atlasOf, previewOf, trophyOf, keepFor, NAME_SLOT } from './render/roster.js';
import { createEffects } from './render/effects.js';
import { drawHud, drawDrillHud, drawServeTarget, loadLogo, LOGO } from './render/hud.js';
import { useFont, drawText, lineHeight, textWidth } from './render/text.js';
import { useUi } from './render/ui.js';
import { useFx } from './render/fx.js';
import { drawDebug, createShotLog } from './render/debug.js';
import { makeUi, navigate, captureKey, matchOver, autoPause, assignInMatch, showsMatch, setTouch, tap, toggleSound,
  setRoster, pickIndices, setTournament, setPractice, matchPicks, cardOver, DEFAULT_SETTINGS, SITE_URL, matchHandicaps,
  sideStats, closeFeedback } from './ui/screens.js';
import { createFeedbackBox } from './ui/feedback.js';
import { headStartScores, handicapMarks, PRACTICE_DIFFICULTIES } from './sim/handicap.js';
import { drawModes } from './ui/modes.js';
import { drawPractice } from './ui/practice.js';
import { drawHandicaps } from './ui/handicap.js';
import { drawTourMenu, drawTourSetup, drawTourSelect, drawBracket, drawRoundCard, drawChampion, useTournamentArt }
  from './ui/tournament.js';
import { createAudio, loadSound, saveSound } from './audio/audio.js';
import { cuesFor, menuSound, menuState } from './audio/sounds.js';
import { FP } from './squash-physics.js';
import { clearHits, hitAt } from './ui/menu.js';
import { drawTitle, useTitle } from './ui/title.js';
import { drawOptions } from './ui/options.js';
import { drawKeyTest } from './ui/keytest.js';
import { drawSetup } from './ui/setup.js';
import { drawAssign } from './ui/assign.js';
import { drawPause } from './ui/pause.js';
import { drawFlashCard } from './ui/flash.js';
import { drawResult } from './ui/result.js';
import { drawSelect } from './ui/select.js';
import { VERSION } from './version.js';

const query = new URLSearchParams(location.search);
const to = Number(query.get('to'));
const seed = query.has('seed') ? Number(query.get('seed')) | 0 : crypto.getRandomValues(new Uint32Array(1))[0] | 0;
const curve = query.get('curve');
/** @type {import('./render/actors.js').SizeOpts} */
const SIZE = { backHeight: Number(query.get('h')) || undefined,
  curve: curve === 'true' || curve === 'half' || curve === 'old' ? curve : 'fit' };
const cam = query.get('cam');
if (cam === 'wide' || cam === 'zoom' || cam === 'old') useCamera(cam);
/** The painted court fits the frozen camera only; the comparison cameras get the code court. */
const PAINTED_FITS = cam !== 'zoom' && cam !== 'old';
const SLOW = Math.max(1, Number(query.get('slow')) || 1);
const RACKET_SHIFT = query.get('racket') !== 'off';
/** Racket shifts to compare with the S12 pick (1% / 1%): [height cap, sideways cap]. s8b: S8b's; a: S12's candidate A. */
const RACKET_TRY = /** @type {Record<string, [number, number]>} */ ({ s8b: [0.12, 0], a: [0.16, 0.06] });
const racketTry = RACKET_TRY[query.get('racket') ?? ''];
if (racketTry) [RACKET.MAX, RACKET.SIDE] = racketTry;
/**
 * ?reach=0.5..1.25: the human players' hit zones as a share of the arcade's, for trying sizes (S12b; default
 * HUMAN_REACH). One number sets every direction; four (front,behind,forehand,backhand, S12c) set one each, and a
 * word `even` after them makes the backhand's stretch and dive bands as wide as the forehand's, and `oval` rounds the
 * reach's corners off (an oval through the same edges), `round4` squares them (S12d: power 4; 2 is the oval, a bigger
 * number is squarer), and `dive0.1` widens the dive band outwards by 0.1 m a side.
 */
const REACH_TRY = (() => {
  if (!query.has('reach')) return null;
  const parts = String(query.get('reach')).split(','), even = parts.includes('even');
  const round = Math.min(20, Math.max(2, Number(parts.find(s => s.startsWith('round'))?.slice(5)) || 0));
  const oval = parts.includes('oval') || (parts.some(s => s.startsWith('round')) ? round : false);
  const dive = Math.min(0.5, Math.max(0, Number(parts.find(s => s.startsWith('dive'))?.slice(4)) || 0));
  const v = parts.filter(s => /^[\d.]+$/.test(s)).map(s => Math.min(1.25, Math.max(0.5, Number(s) || 1)));
  return v.length === 4 ? { front: v[0], behind: v[1], fore: v[2], back: v[3], even, oval, dive } : v[0];
})();
/** ?stats=<id>:s,r,p (S21): stats to try in place of the roster's, by character id. */
const STATS_TRY = parseStatsQuery(query.getAll('stats'));
for (const p of STATS_TRY.problems) console.warn(`Hogg Squash: ${p}`);
/** ?mode, ?level or ?to: straight into that match, skipping the menus. */
const SHORTCUT = query.has('mode') || query.has('level') || query.has('to');
/** Steps that GAME shows on the wall before the result screen comes up (0.7 s). */
const RESULT_DELAY = 40;
/** Steps the tournament's round title card shows before the match goes on by itself (2.5 s; OK goes on sooner). */
const CARD_STEPS = Math.round(SIM_HZ * 2.5);

// --- state ---
/** Where the key layouts are kept (null if the browser blocks storage: then they last until the page closes). */
const store = browserStore();
const ui = makeUi({
  players: query.get('mode') === '2p' ? 2 : 1,
  target: MATCH_LENGTHS.includes(to) ? to : DEFAULT_SETTINGS.target,
  level: toLevel(query.get('level') ?? undefined),
}, SHORTCUT ? 'match' : 'title', loadLayouts(store), loadSound(store));
setTournament(ui, loadTournament(store));                // a broken or old save is ignored
setPractice(ui, loadPractice(store));                    // the same
if (query.get('sound') === 'off') ui.sound.on = false;    // for this visit only (saved if changed)
const audio = createAudio({ log: query.get('sound') === 'log' });
audio.setLevel(ui.sound.level);
/** The window has focus (sound stops while it hasn't). */
let focused = true;
/** A pad has been used (with sound still locked, the title says to press a key or tap). */
let padUsed = false;
/** The characters players can pick, once loaded (empty: the sprites didn't load, so boxes). @type {import('./render/roster.js').Loaded[]} */
let roster = [];
/** The match's character sprites (null: boxes). @type {import('./render/actors.js').Sprites | null} */
let sprites = null;
let showBoxes = query.has('boxes');
const shotLog = createShotLog();
/** @type {{ ev: string, frame: number } | null} */
let lastEvent = null;
/** @type {import('./render/debug.js').DebugInfo['lastContact']} */
let lastContact = null;
let showDebug = false;
/** @type {import('./render/court.js').CourtView} */
let courtView = PAINTED_FITS ? (COURT_VIEWS.find(v => v === query.get('court')) ?? 'art') : 'code';
/** The ball and effects follow the court view: the art, except on the code court. */
const artOn = () => courtView !== 'code';
/** Steps since the match was won (the result screen comes up after RESULT_DELAY). */
let overSteps = 0;
/** Steps the round title card has shown (it goes on after CARD_STEPS). */
let cardSteps = 0;

// The match: built from the settings when the controllers screen comes up, and again for a restart or rematch.
/** The seed of the match being played (a restart replays it) and of the next new one. */
let matchSeed = seed, nextSeed = seed;
/** @type {import('./sim/world.js').World} */
let world;
/** The CPU for each slot it plays (P2 in 1P), else null. @type {(import('./sim/cpu.js').Cpu | null)[]} */
let cpus = [];
/** How P1 has lost points this match (S26: FIND YOUR LEVEL's suggestion). */
let losses = makeLossLog();
let effects = createEffects();
/** Which pad plays which human (null: the CPU's slot). @type {(import('./input/actions.js').Seat | null)[]} */
let seats = makeSeats([false, true]);

/**
 * A match from 0–0 with the screens' settings, or the tournament's next match (its own seed, so a bots' match plays
 * as it would skipped). The pads that were playing keep playing (in the same order). @param {number} s  seed
 */
function newMatch(s) {
  const set = ui.settings, tm = ui.tour.match, ch = ui.practice.ch;
  /** @type {[boolean, boolean]} */
  const cpu = tm ? tm.cpu : [false, set.players === 1];
  const two = !cpu[0] && !cpu[1];
  matchSeed = tm ? tm.seed : s;
  const params = paramsFor(tm ? tm.level : ch ? ch.pace : set.level, two);
  if (REACH_TRY !== null) params.humanReach = REACH_TRY;
  if (ch && isDrillKind(ch)) {                           // a drill: P1 with the feeder, or with a bot serving (S25)
    const chars = matchCharacters();
    world = makeDrillWorld(ch, { seed: matchSeed, stats: chars[0]?.stats ?? BASE_STATS,
      botStats: chars[1]?.stats ?? BASE_STATS, humanReach: REACH_TRY ?? undefined, lower: matchHandicaps(ui)[0].lower });
  } else {
    world = makeWorld({ target: tm ? tm.length : ch?.target ?? set.target, seed: matchSeed, params, cpu, stats: matchStats() });
    if (ch) applyStart(world, ch);                       // Comeback starts 0–7 down
    else if (!tm && two) world.match.scores = headStartScores(matchHandicaps(ui), world.match.target);   // 2P head starts (S27)
  }
  // the feeder, not a CPU, plays a feed or serve drill's balls; a bot drill's bot is a CPU in slot 1
  cpus = 'drill' in world ? [null, ch && hasBot(ch) ? makeCpu(world, 1) : null]
    : world.cpu.map((on, i) => (on ? makeCpu(world, /** @type {0 | 1} */ (i)) : null));
  effects = createEffects();
  losses = makeLossLog();
  matchSprites();
  overSteps = 0;
  lastEvent = null;
  lastContact = null;
  const kept = seats.flatMap(st => (st?.pad != null ? [st.pad] : []));
  seats = makeSeats(world.cpu);
  for (const p of kept) joinPad(seats, p);
}
newMatch(nextSeed++);

/** P1's and P2's characters (the settings' picks, else the roster's first two); empty without a roster. */
function matchCharacters() {
  return roster.length ? pickIndices({ ...ui.settings, picks: matchPicks(ui) }, ui.roster).map(i => roster[i]) : [];
}

/**
 * Each side's stats (S21): its character's (with ?stats= tried on them), 5, 5, 5 without a roster.
 * @returns {[import('./sim/stats.js').Stats, import('./sim/stats.js').Stats]}
 */
function matchStats() {
  const chars = matchCharacters();
  // a practice match: the challenge's changes to P1's stats (and a bot with 5s if it says so); then each side's
  // handicap or practice difficulty (S27)
  return /** @type {[import('./sim/stats.js').Stats, import('./sim/stats.js').Stats]} */ (
    [0, 1].map(i => sideStats(ui, /** @type {0 | 1} */ (i), chars[i]?.stats ?? BASE_STATS)));
}

/** The match's sprites: each player's character in their kit (P1 red, P2 / CPU white), built now if not kept. */
function matchSprites() {
  const chars = matchCharacters();
  if (!chars.length) { sprites = null; return; }
  keepFor(roster, chars);
  sprites = { sheets: chars.map(c => c.sheetOf), atlases: chars.map((c, kit) => atlasOf(c, kit)),
    anims: [createAnimator(), createAnimator()] };
}

/** Each side's name for the HUD and the result (P1 / P2 / CPU without characters, or in a mirror match). */
function names() {
  const chars = matchCharacters(), tm = ui.tour.match, t = ui.tour.t;
  const n = sideNames([0, 1].map(i => chars[i] ?? null), world.cpu, w => textWidth('large-white', w) <= NAME_SLOT,
    w => fitsTwoLines(w, textWidth));
  // a tournament match the names can't tell apart (two bots as the same character): the bracket's labels, BOT 4 / BOT 6
  return tm && t && n[0] === n[1] ? tm.sides.map(e => entrantLabel(t.setup, e)) : n;
}

/**
 * One menu move, and what it asks of the match.
 * @param {import('./ui/screens.js').Nav} n
 * @param {0 | 1 | null} [side]  whose controls made it (the characters screen), null for the shared keys
 */
function nav(n, side = null) {
  const before = menuState(ui);
  doEffect(before, navigate(ui, n, side), n);
}

/**
 * Do what a move or a tap asks of the match, and play its menu sound.
 * @param {import('./audio/sounds.js').MenuState} before  the screens before it
 * @param {import('./ui/screens.js').Effect} effect
 * @param {import('./ui/screens.js').Nav} n  the move (a tap is an OK)
 * @param {boolean} [quiet]  no menu sound (the round title card going on by itself)
 */
function doEffect(before, effect, n, quiet = false) {
  const from = before.screen;
  if (from === 'assign' && (effect === 'start' || effect === 'resume')) forgetLost(seats);  // carry on with the keys
  if (effect === 'prepare' || effect === 'rematch') newMatch(nextSeed++);
  else if (effect === 'restart') newMatch(matchSeed);
  else if (effect === 'keys') keysChanged();
  else if (effect === 'sound') soundChanged();
  else if (effect === 'site') location.href = SITE_URL;
  else if (effect === 'tsave' && ui.tour.t) saveTournament(store, ui.tour.t);
  else if (effect === 'tclear') clearTournament(store);
  else if (effect === 'psave') savePractice(store, ui.practice.progress);
  else if (effect === 'skiprest') playOut(world, cpus);
  else if (effect === 'feedback') {
    if (ui.screen === 'feedback') feedbackBox.open(); else feedbackBox.close();
  }   // then GAME on the wall and the result, as usual
  const s = quiet ? null : menuSound(n, before, menuState(ui), effect);
  if (s) audio.play(s);
}

/** The Effects level or Sound on/off changed: keep them, and tell the sound engine and the speaker button. */
function soundChanged() {
  saveSound(store, ui.sound);
  audio.setLevel(ui.sound.level);
  touch.setSound(ui.sound.on);
  syncAudio();
}

/** Whether sound should be running now: on, and not paused, blurred, hidden or turned sideways. */
function syncAudio() {
  audio.setActive(ui.sound.on && ui.sound.level > 0 && ui.screen !== 'pause' && focused && !document.hidden && !portrait());
}

/** The options changed a key: keep the layouts and give the keyboard the new game keys. */
function keysChanged() {
  saveLayouts(store, layouts);
  kb.setCodes([...layoutCodes(layouts), ...Object.keys(MENU_KEYS)]);
}

// --- input ---
/** P1's and P2's keys: the screens' (the options change them in place), so the match and the menus read the same. */
const layouts = ui.keys;
/** Keys that work the menus whatever the layouts (the layouts' own keys do too: ACTION_NAV). */
const MENU_KEYS = /** @type {Record<string, import('./ui/screens.js').Nav>} */ (
  { Enter: 'ok', NumpadEnter: 'ok', Space: 'ok', Escape: 'back' });
/** A player's action keys in the menus: movement moves, HARD is OK, SOFT is back. */
const ACTION_NAV = /** @type {Record<string, import('./ui/screens.js').Nav>} */ (
  { up: 'up', down: 'down', left: 'left', right: 'right', hard: 'ok', soft: 'back' });
const kb = createKeyboard([...layoutCodes(layouts), ...Object.keys(MENU_KEYS)]);
const pads = createPads();
/** The browser's name for each pad seen. @type {Map<number, string>} */
const padIds = new Map();
/** The on-screen controls, and whether they show (from the start only on a phone-like screen). */
const touch = createTouchControls(document, () => { toggleSound(ui); soundChanged(); });
/** The feedback box (S28): shown while the screen is 'feedback'; closing it by itself goes back to the title. */
const feedbackBox = createFeedbackBox(document, { version: VERSION,
  onClose: () => doEffect(menuState(ui), closeFeedback(ui), 'back') });
touch.setSound(ui.sound.on);
const touchState = makeTouchState(matchMedia('(pointer: coarse) and (hover: none)').matches);
/** Taps on the canvas since the last step, in game pixels (a menu item under one is picked). @type {[number, number][]} */
const taps = [];
// any touch shows the controls; a short tap on the canvas (not a drag) is queued for the menus
document.addEventListener('touchstart', () => noteTouch(touchState), { capture: true, passive: true });
/** @type {Map<number, [number, number]>} */
const tapStarts = new Map();
const gameCanvas = /** @type {HTMLCanvasElement} */ (document.getElementById('game'));
gameCanvas.addEventListener('touchstart', e => {
  e.preventDefault();
  for (const t of e.changedTouches) tapStarts.set(t.identifier, [t.clientX, t.clientY]);
}, { passive: false });
gameCanvas.addEventListener('touchend', e => {
  e.preventDefault();
  const r = gameCanvas.getBoundingClientRect();
  for (const t of e.changedTouches) {
    const start = tapStarts.get(t.identifier);
    tapStarts.delete(t.identifier);
    if (!start || Math.hypot(t.clientX - start[0], t.clientY - start[1]) > 20) continue;
    taps.push([(t.clientX - r.left) * WIDTH / r.width, (t.clientY - r.top) * HEIGHT / r.height]);
  }
}, { passive: false });
gameCanvas.addEventListener('touchcancel', () => tapStarts.clear());
/** A portrait phone shows "turn sideways" over the game. */
const portrait = () => touchShowing(touchState) && window.innerHeight > window.innerWidth;

/** A playing pad was unplugged and nobody has carried on yet. */
const lost = () => seats.some(s => s?.lost);

/**
 * The menu move a key makes, if any, and whose it is: P1's or P2's keys, or null for the shared ones (Enter, Space, Esc).
 * @param {string} code @returns {{ n: import('./ui/screens.js').Nav, side: 0 | 1 | null } | null}
 */
function keyNav(code) {
  if (code in MENU_KEYS) return { n: MENU_KEYS[code], side: null };
  for (const [p, l] of layouts.entries()) {
    for (const [action, c] of Object.entries(l)) if (c === code) return { n: ACTION_NAV[action], side: p ? 1 : 0 };
  }
  return null;
}

/** The menu moves a pad made this poll. @param {import('./input/gamepad.js').PadInput} p */
function padNavs(p) {
  /** @type {import('./ui/screens.js').Nav[]} */
  const out = [];
  for (const d of /** @type {const} */ (['up', 'down', 'left', 'right'])) if (p.pressed[d]) out.push(d);
  if (p.pressed.hard) out.push('ok');
  if (p.pressed.soft) out.push('back');
  if (p.pressed.start) out.push('start');
  return out;
}

kb.onPress('Backquote', () => { showDebug = !showDebug; });
kb.onPress('Backslash', () => { showBoxes = !showBoxes; });
kb.onPress('Quote', () => {
  if (PAINTED_FITS) courtView = COURT_VIEWS[(COURT_VIEWS.indexOf(courtView) + 1) % COURT_VIEWS.length];
});

// pausing without a key: the window loses focus, the tab is hidden, or fullscreen is left (the browser may keep the
// Esc that leaves fullscreen to itself). F11's fullscreen isn't the Fullscreen API, so leaving it shows only as the
// window shrinking from the screen's size.
window.addEventListener('blur', () => { focused = false; autoPause(ui); touch.release(); syncAudio(); });
window.addEventListener('focus', () => { focused = true; });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { autoPause(ui); touch.release(); }
  syncAudio();
});
// a key, click or tap also means the window has focus (a blur can come without a focus to follow, in some frames)
for (const type of ['keydown', 'pointerdown', 'touchend']) {
  window.addEventListener(type, () => { focused = true; syncAudio(); }, { capture: true });   // inside the gesture
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) autoPause(ui); });
const screenSized = () => window.innerWidth >= window.screen.width && window.innerHeight >= window.screen.height;
let wasScreenSized = screenSized();
window.addEventListener('resize', () => {
  const now = screenSized();
  if ((wasScreenSized && !now) || portrait()) autoPause(ui);
  wasScreenSized = now;
});

// --- sim step (57.4 Hz, or slower with ?slow) ---
/**
 * Poll the pads (once per step, on every screen): unplugged pads, joins, and the screens' buttons.
 * @returns {(import('./input/gamepad.js').PadInput | null)[]} each slot's pad this step (for playing)
 */
function pollPads() {
  const { pads: list, gone } = pads.poll();
  for (const i of gone) { padIds.delete(i); dropPad(seats, i); }
  /** @type {(import('./input/gamepad.js').PadInput | null)[]} */
  const bySlot = [null, null];
  for (const p of list) {
    padIds.set(p.index, p.id);
    if (p.any || p.pressed.up || p.pressed.down || p.pressed.left || p.pressed.right) { noteKeyOrPad(touchState); padUsed = true; }
    let slot = seatOf(seats, p.index);
    const seating = ui.screen === 'assign' || ui.screen === 'match';
    if (seating && slot < 0) {
      // the button that joins a pad does nothing else; a pad replacing an unplugged one carries straight on
      const wasLost = lost();
      if (!p.any || joinPad(seats, p.index) < 0) continue;
      if (ui.screen === 'match' && !wasLost) assignInMatch(ui);
      else if (ui.screen === 'assign' && ui.inMatch && wasLost && !lost()) nav('ok');
      continue;
    }
    if (ui.screen === 'assign') {
      if (p.pressed.hard || p.pressed.start) nav('ok');
      else if (p.pressed.soft) nav('back');
      else if ((slot === 0 && p.pressed.right) || (slot === 1 && p.pressed.left)) {
        if (swapSeats(seats, slot)) slot = 1 - slot;
      }
    } else if (ui.screen === 'match') {
      if (p.pressed.start) nav('start');
    } else {
      // whose pad it is (the characters screen): the player it played for last, else the first pad P1's, the next P2's
      const side = slot >= 0 ? slot : Math.min(1, list.indexOf(p));
      for (const n of padNavs(p)) nav(n, side ? 1 : 0);
    }
    if (slot >= 0) bySlot[slot] = p;
  }
  if (ui.screen === 'match' && lost()) assignInMatch(ui);
  return bySlot;
}

let stepCount = 0;
/** The match is being played (no screen over it). (A function, so a check after nav() isn't narrowed away.) */
const playing = () => ui.screen === 'match';
function simStep() {
  stepCount++;
  syncAudio();
  const wasMatch = ui.screen === 'match';
  const presses = kb.takePresses();       // sampled once per step; presses on the menus don't reach the match
  if (presses.size) noteKeyOrPad(touchState);
  const padNow = pollPads();
  const touchNow = touch.take();
  const tapped = taps.splice(0);
  setTouch(ui, touchShowing(touchState));   // before the moves: the key that hides touch can pick 2P at once
  if (ui.screen === 'match' || ui.screen === 'keytest') {   // the key test tests every key, so only Esc leaves it
    if (presses.has('Escape')) nav('back');
  } else {
    for (const code of presses) {
      if (ui.listen) {                    // the options screen is waiting for a key: this one, if it can be used
        if (captureKey(ui, code) === 'keys') { keysChanged(); audio.play('menu-key'); }
        if (ui.listen) continue;
        break;
      }
      const k = keyNav(code);
      if (k) nav(k.n, k.side);
      if (playing() || ui.listen) break;  // the key that starts or resumes the match (or asks for a key) does nothing more
    }
  }
  // touch: the pause button in a match; on the menus the stick, HARD (OK), SOFT (back) and taps on the items
  if (wasMatch) {
    if (touchNow.pressed.pause && playing()) nav('start');
  } else if (!playing()) {
    for (const n of touchNavs(touchNow)) {
      nav(n, 0);                                  // touch plays P1
      if (playing()) break;
    }
    for (const [x, y] of tapped) {
      if (playing()) break;
      const before = menuState(ui);
      doEffect(before, tap(ui, hitAt(x, y)), 'ok');
    }
  }
  // the round title card goes on by itself after a while (OK sooner)
  if (ui.screen === 'tcard') {
    if (++cardSteps >= CARD_STEPS) doEffect(menuState(ui), cardOver(ui), 'ok', true);
  } else cardSteps = 0;
  touch.show(ui.touch, ui.screen === 'match', showsMatch(ui));
  kb.grab(ui.screen === 'keytest' || ui.listen);
  if (!wasMatch || !playing()) return;  // a press that closes a menu or opens one doesn't also play

  if (world.phase === 'over') {           // GAME on the wall, then the result screen
    if (++overSteps >= RESULT_DELAY) {
      const m = world.match;
      const effect = matchOver(ui, 'drill' in world ? { winner: 0, scores: [0, 0], passed: true }   // a drill ends passed
        : { winner: /** @type {0 | 1} */ (m.winner), scores: [m.scores[0], m.scores[1]], lost: losses.lost });
      if (effect === 'tsave' && ui.tour.t) saveTournament(store, ui.tour.t);
      if (effect === 'psave') savePractice(store, ui.practice.progress);
    }
    return;
  }
  const [a1, a2] = [0, 1].map(i => {
    const c = cpus[i];
    if (c) return cpuActions(c, world);
    const keys = readActions(kb, layouts[i], presses), pad = padNow[i];
    const list = [keys];
    if (pad) list.push(padActions(pad));
    if (i === 0) list.push(touchActions(touchNow));     // touch plays P1
    return combineActions(...list);
  });
  const events = 'drill' in world ? stepDrill(/** @type {import('./sim/practice.js').DrillWorld} */ (world), a1, a2)
    : stepWorld(world, a1, a2);
  logLosses(losses, events);
  for (const e of events) {
    if (e.type === 'ball') lastEvent = { ev: e.ev, frame: world.frame - 1 };
    else if (e.type === 'swing' || e.type === 'hit') lastContact = e;
  }
  if (sprites) {
    const sp = sprites;
    sp.anims.forEach((a, i) =>
      stepAnimator(a, sp.sheets[i], world.players[i],
        events.some(e => e.type === 'serveSwing' && e.side === i) ? world.ball : null));
  }
  effects.add(events, world);
  const b = world.ball;                                 // read only: how fast and where, for the sounds' shape
  for (const c of cuesFor(events, { x: b.x / FP, z: b.z / FP, speed: Math.hypot(b.vx, b.vy, b.vz) / FP })) {
    audio.play(c.name, c);
  }
  shotLog.add(events, world);
}

// --- render ---
const canvas = gameCanvas;
const screen = createScreen(canvas, { mode: query.get('scale') === 'int' ? 'int' : 'fill' });
const ctx = screen.ctx;

/** The line under the court while the touch controls show. */
const TOUCH_FOOTER = 'II (top left): pause';

/** The match as it stands: the court, the players and ball, the effects and the HUD. */
function drawMatch() {
  const art = artOn(), drill = 'drill' in world ? /** @type {import('./sim/practice.js').DrillWorld} */ (world).drill : null;
  drawCourt(ctx, courtView);
  effects.draw(ctx, world, 'wall', SIZE, art);
  if (drill?.target && drill.phase === 'serve') drawServeTarget(ctx, drill.target);
  drawActors(ctx, world.ball, drill && !hasBot(drill.ch) ? [world.players[0]] : world.players,   // a feed drill: P1 alone
    { landing: world.landing, size: SIZE, sprites: showBoxes ? null : sprites, racket: RACKET_SHIFT, art, flash: flash() });
  effects.draw(ctx, world, 'front', SIZE, art);
  const footer = ui.touch ? TOUCH_FOOTER : `Esc pause     Controllers: A hard  B/X soft  Start pause${
    seats.some(s => s?.pad === null) ? '  (any button joins)' : ''}`;
  if (drill) {
    drawDrillHud(ctx, /** @type {import('./sim/practice.js').DrillWorld} */ (world),
      { keys: ui.touch ? TOUCH_HELP : helpLines(layouts[0], 0), footer, slow: SLOW,
        difficulty: ui.practice.diff ? PRACTICE_DIFFICULTIES[ui.practice.diff].name : '' });
    return;
  }
  drawHud(ctx, world, {
    // each side's keys (or the CPU's level); touch plays P1
    help: { keys: layouts.map((l, p) => (ui.touch && p === 0 ? TOUCH_HELP : helpLines(l, p))), level: world.params.level },
    footer,
    slow: SLOW,
    names: names(),
    marks: matchHandicaps(ui).map(handicapMarks),         // S27: under each handicapped player's score panel
  });
}

/** The white flash's strength on P1 now (S24): a flicker while the ball is in clean reach, in a challenge that has it. */
function flash() {
  const ch = ui.practice.ch;
  if (!ch?.flash || world.phase !== 'rally' || ui.screen !== 'match') return 0;
  if (!inCleanReach(world.players[0], world.ball, world.params, turnOf(world, 0), world.stats[0])) return 0;
  return (stepCount >> 2) & 1 ? FLASH.HIGH : FLASH.LOW;
}
/** How white the flash is, flickering between the two every 4 steps. */
const FLASH = { HIGH: 0.85, LOW: 0.55 };

/** What the tournament's screens draw of the characters: names by id, and their previews and trophy poses once loaded. @returns {import('./ui/tournament.js').TourView} */
function tourView() {
  const byId = (/** @type {string} */ id) => roster.find(c => c.id === id);
  return {
    name: id => byId(id)?.name ?? id, short: id => byId(id)?.short ?? null, t: stepCount,
    char: id => {
      const c = byId(id);
      return c && { name: c.name, sheet: c.sheetOf, stats: c.stats, preview: (/** @type {number} */ kit) => previewOf(c, kit),
        trophy: (/** @type {number} */ kit) => trophyOf(c, kit) };
    },
  };
}

let stepsPerSec = 0, rateStart = performance.now(), rateSteps = 0;
function render() {
  const now = performance.now();
  if (now - rateStart >= 1000) {
    stepsPerSec = (stepCount - rateSteps) * 1000 / (now - rateStart);
    rateStart = now;
    rateSteps = stepCount;
  }

  clearHits();
  if (ui.screen === 'title' || ui.screen === 'feedback') drawTitle(ctx, ui, padUsed && !audio.unlocked() && ui.sound.on && ui.sound.level > 0);
  else if (ui.screen === 'length' || ui.screen === 'level') drawSetup(ctx, ui);
  else if (ui.screen === 'select') {
    drawSelect(ctx, ui, { t: stepCount, chars: roster.map(c => ({ name: c.name, sheet: c.sheetOf, stats: c.stats,
      preview: (/** @type {number} */ kit) => previewOf(c, kit) })) });
  } else if (ui.screen === 'options') drawOptions(ctx, ui);
  else if (ui.screen === 'modes') drawModes(ctx, ui);
  else if (ui.screen === 'practice') drawPractice(ctx, ui);
  else if (ui.screen === 'handicap') drawHandicaps(ctx, ui);
  else if (ui.screen === 'tmenu' || ui.screen === 'tconfirm') drawTourMenu(ctx, ui);
  else if (ui.screen === 'tsetup') drawTourSetup(ctx, ui);
  else if (ui.screen === 'tselect') drawTourSelect(ctx, ui, tourView());
  else if (ui.screen === 'bracket') drawBracket(ctx, ui, tourView());
  else if (ui.screen === 'tcard') {
    drawCourt(ctx, courtView);
    drawRoundCard(ctx, ui, tourView());
  } else if (ui.screen === 'champion') drawChampion(ctx, ui, tourView());
  else if (ui.screen === 'keytest') drawKeyTest(ctx, kb.heldKeys(), layouts, ui.touch);
  else {
    drawMatch();
    if (ui.screen === 'assign') {
      drawAssign(ctx, { seats, keys: layouts.map(seatLabel), name: i => padName(padIds.get(i) ?? ''), level: world.params.level,
        cpuLine: 'drill' in world && !hasBot(/** @type {import('./sim/practice.js').DrillWorld} */ (world).drill.ch)
          ? 'the ball feeder' : undefined,
        inMatch: ui.inMatch, touch: ui.touch });
    } else if (ui.screen === 'pause') drawPause(ctx, ui);
    else if (ui.screen === 'flash') drawFlashCard(ctx, ui);
    else if (ui.screen === 'result') drawResult(ctx, ui, world, names());
    if (showDebug) {
      drawDebug(ctx, { stepsPerSec, world, heights, lastEvent, lastContact, shots: shotLog.shots, cpus,
        anims: animNames() });
    }
  }
  // the version, small in the bottom-right corner: dark on the title's maple floor, grey on the match's margin
  drawText(ctx, showsMatch(ui) || ui.screen === 'tcard' ? 'small-grey' : 'small-dark', `v${VERSION}`, WIDTH - 4, HEIGHT - lineHeight('small') - 1,
    'right');
  screen.present();
}

// testing hook: run whole sim steps (keyboard → screens or actions → world, as the loop does) and draw, without
// waiting for frames
if (query.has('dev')) {
  Object.assign(window, { hogg: {
    kb, render, shots: shotLog.shots, ui, buffer: ctx.canvas, audio, store,
    get world() { return world; },
    get cpus() { return cpus; },
    get seats() { return seats; },
    get sprites() { return sprites; },
    get roster() { return roster; },
    get anims() { return animNames(); },
    get boxes() { return showBoxes; },
    set boxes(v) { showBoxes = v; },
    /** @param {import('./ui/screens.js').Nav} n */ nav(n) { nav(n); render(); },
    /** @param {number} n */ step(n = 1) { for (let i = 0; i < n; i++) simStep(); render(); },
    get heights() { return [...heights]; },
    get shifts() { return [...shifts]; },
    get debug() { return showDebug; },
    set debug(v) { showDebug = v; },
    get court() { return courtView; },
    /** @param {import('./render/court.js').CourtView} v */ set court(v) { courtView = v; },
  } });
}

/** Each player's animation as "tag frame/frames" (mirrored: "<"), for the debug overlay. */
function animNames() {
  const sp = sprites;
  if (!sp) return ['boxes', 'boxes'];
  return sp.anims.map((a, i) => {
    const tag = sp.sheets[i].tags[a.tag];
    return `${a.mirror ? '<' : ''}${a.tag} ${frameAt(tag, a.t)}/${tag.count}`;
  });
}

// --- loading: the sprites and the art (a loading bar meanwhile), then the game; without the sprites it plays with
// boxes, and without the art with the code court and shapes and plain text ---
const assets = loadAssets({ roster: { kind: 'json', url: 'assets/characters.json' } });
/** Each character sheet's loading (it joins the bar once the roster has said which sheets). @type {import('./engine/assets.js').LoadState[]} */
const sheetLoads = [];
const art = loadAssets({
  court: { kind: 'image', url: 'assets/court.png' },
  fx: { kind: 'image', url: 'assets/fx.png' },
  fxJson: { kind: 'json', url: 'assets/fx.json' },
  font: { kind: 'image', url: 'assets/font.png' },
  fontJson: { kind: 'json', url: 'assets/font.json' },
  ui: { kind: 'image', url: 'assets/ui.png' },
  uiJson: { kind: 'json', url: 'assets/ui.json' },
  title: { kind: 'image', url: 'assets/title.png' },
  tour: { kind: 'image', url: 'assets/tournament.png' },
  tourJson: { kind: 'json', url: 'assets/tournament.json' },
});
let loading = true;
document.getElementById('loading')?.remove();           // index.html's text, until this module had loaded
(function drawLoading() {
  if (!loading) return;
  const states = [assets.state, art.state, ...sheetLoads];
  const done = states.reduce((n, st) => n + st.done, 0), total = states.reduce((n, st) => n + st.total, 0);
  ctx.fillStyle = '#16161a';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = '#5a5962';                             // a bar, no text: the font is one of the things loading
  ctx.fillRect(WIDTH / 2 - 60, HEIGHT / 2 - 2, 120, 4);
  ctx.fillStyle = '#c8102e';
  ctx.fillRect(WIDTH / 2 - 60, HEIGHT / 2 - 2, Math.round(120 * done / total), 4);
  screen.present();
  requestAnimationFrame(drawLoading);
})();
loadLogo(LOGO.on || query.get('logo') === 'on');
audio.load('assets/sfx/sfx.json');                    // A6's files; until then (and for any missing) the placeholders
try {
  const a = await art.ready;
  useCourt(a.court);
  useFx(a.fx, a.fxJson);
  useFont(a.font, a.fontJson);
  useUi(a.ui, a.uiJson);
  useTitle(a.title);
  useTournamentArt(a.tour, a.tourJson);
} catch (e) {
  console.warn('Hogg Squash: the court and HUD art did not load, so the code court and plain text are drawn.', e);
}
try {
  // the roster, then every sheet it names (all at once); a bad entry or sheet leaves out just those characters
  const parsed = parseRoster((await assets.ready).roster), problems = parsed.problems;
  // ?roster=N, ?drop=id,id: a longer (or shorter) test roster for the characters screen (S19; never saved)
  const characters = testRoster(parsed.characters, Number(query.get('roster')) || 0,
    (query.get('drop') ?? '').split(',').filter(Boolean));
  for (const p of problems) console.warn(`Hogg Squash: left out of the roster: ${p}`);
  for (const p of parsed.warnings) console.warn(`Hogg Squash: the roster's stats: ${p}`);
  // ?stats=: tried in place of the roster's (a test roster's copies keep the stats of the one they copy)
  for (const c of characters) c.stats = STATS_TRY.stats[c.id] ?? c.stats;
  for (const id of Object.keys(STATS_TRY.stats)) {
    if (!characters.some(c => c.id === id)) console.warn(`Hogg Squash: ?stats= names ${id}, who isn't in the roster`);
  }
  const sheets = [...new Set(characters.map(c => c.sheet))].map(name => {
    const load = loadAssets({ json: { kind: 'json', url: `assets/${name}.json` }, image: { kind: 'image', url: `assets/${name}.png` } });
    sheetLoads.push(load.state);
    return load.ready.then(a => {
      const bad = sheetProblems(a.json);
      if (bad.length) throw new Error(bad.join('; '));
      return { name, sheet: parseSheet(a.json), image: a.image };
    }).catch(e => {
      console.warn(`Hogg Squash: the sheet ${name} can't be used, so its characters are left out: ${e instanceof Error ? e.message : e}`);
      return null;
    });
  });
  const ok = (await Promise.all(sheets)).filter(x => x !== null);
  roster = characters.flatMap(c => {
    const sh = ok.find(x => x?.name === c.sheet);
    return sh ? [{ ...c, sheetOf: sh.sheet, image: sh.image, atlases: [], previews: [], trophies: [] }] : [];
  });
  if (!roster.length) throw new Error('no character can be played');
  setRoster(ui, roster.map(c => c.id), Object.fromEntries(roster.map(c => [c.id, c.stats])));
  matchSprites();
  if (!('drill' in world)) world.stats = matchStats();   // a match already started (the URL shortcuts) plays with its characters' stats
} catch (e) {
  console.warn('Hogg Squash: the character sprites did not load, so the players are drawn as boxes.', e);
}
loading = false;

startLoop({ step: simStep, render, hz: SIM_HZ / SLOW });
