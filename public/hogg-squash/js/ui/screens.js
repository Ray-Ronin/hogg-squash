// @ts-check
// The screens (docs/decisions.md, "Screens") as a small state machine, with no drawing and no devices, so Node can
// test it (test/screens.test.js). The flow:
//   title (1P / 2P) → match length → level (1P only) → characters (S15) → controllers → match → result → rematch, or
//   back to the title
// and the pause menu over the match (Resume / Restart match / Sound on/off / Quit to title), and from the title the options (each
// player's six keys, remapped by pressing a key; presets; the key test; the Effects level), and GO TO HOME back to the
// website. The pause menu also turns Sound on and off (S13). main.js turns key presses, pad buttons and touch into Navs (a tap on a menu item is tap()), calls navigate, and does what the
// Effect it returns asks (build the match, start it, …). While the touch controls show, 2P can't be picked (touch is
// 1P vs CPU only; docs/decisions.md, "Mobile and touch").
// On the characters screen each player picks with their own controls (navigate's side): P1 on the left, P2 on the
// right; in 1P the CPU's pick is random and up / down rolls another. With no roster (the sprites didn't load) it's
// skipped. Characters are looks only: the picks go to the drawing and the names, never to the sim.
// The tournament (S17; docs/decisions.md, "Tournament"; its rules are js/sim/tournament.js):
//   title TOURNAMENT → (a tournament saved: Continue, or New, which asks first) → setup (players, humans, length,
//   bot level) → characters (every slot: each human picks theirs in turn, the bots start random and can be changed) →
//   the bracket → the next match: a human's goes to the controllers screen and is played; a bots' one is watched or
//   skipped (or SKIP BOT MATCHES skips them all up to the next human's, S18) → the result → back to the bracket → … →
//   the champion → the title. A played or watched match starts with its round's title card (S18, A12's look).
//   Every match is played once: a human who loses is out, and the rest goes on (to a bot champion if every human is
//   out; S18b). Until the first result the bracket offers NEW DRAW (a new seed, the same setup and characters).
// Random buttons (S18b): the characters screen's row ends with a "?" card (picking it picks a random character, shown
// at once; undo goes back to "?"); the tournament's slots cycle through "?" too (rolled on that human's OK, or at
// START), and RANDOM BOTS gives every bot a new random character.
//   In a tournament match the pause menu quits to the title (the tournament stays saved; that match starts again) and,
//   in a bots' match, has Skip match; the result screen only goes back to the bracket.
// Handicaps (S27): a 2P match goes match length → HANDICAPS (each player can lower their own stats and give the other
// a head start; all off by default, kept between matches) → characters. Practice Mode's screen has a DIFFICULTY row
// under the challenges (NORMAL, HARDER, HARDEST: your stats lowered as by the handicap). Tournaments have none.
// Each screen's drawing is in its own file in js/ui/; the menus' words are here, so the tests can check the font.
import { MATCH_LENGTHS } from '../sim/match.js';
import { LEVELS, DEFAULT_LEVEL } from '../sim/difficulty.js';
import { SETUP_SIZES, TOURNAMENT_DEFAULTS, makeTournament, nextMatch, recordResult, skipMatch, skipBotMatches, champion,
  drawFixed, newDraw } from '../sim/tournament.js';
import { ACTIONS, defaultLayouts, refusal, duplicateNote, keyLabel, resetLayouts, laptopPreset } from '../input/keymap.js';
import { defaultSound, SOUND_LEVELS } from '../audio/audio.js';
import { cardBelow } from './cards.js';
import { BASE_STATS } from '../sim/stats.js';
import { CHALLENGES, PRACTICE_LEVELS, challengesOf, newProgress, recordPass, hasBot, FIND_LEVEL, isFind, placeLevel,
  suggestChallenge, recordFound, challengeStats } from '../sim/practice.js';
import { NO_HANDICAP, PRACTICE_DIFFICULTIES, keepStep, keepHead, handicapMax, lowerStats } from '../sim/handicap.js';

/**
 * @typedef {'title' | 'length' | 'level' | 'select' | 'assign' | 'match' | 'pause' | 'result' | 'options' | 'keytest' |
 *   'tmenu' | 'tconfirm' | 'tsetup' | 'tselect' | 'bracket' | 'tcard' | 'champion' | 'modes' | 'practice' |
 *   'handicap' | 'feedback' | 'flash'} ScreenName
 */
/**
 * The tournament setup screen's choices (kept between visits).
 * @typedef {{ size: number, humans: number, mode: import('../sim/tournament.js').LengthMode, same: number, start: number,
 *   level: number }} TourDraft
 */
/**
 * @typedef {object} TourUi
 * @property {TourDraft} draft
 * @property {string[]} chars    the characters screen's picks, one per entrant (RANDOM_CHAR: "?", rolled on OK or START)
 * @property {import('../sim/tournament.js').Tournament | null} t  the tournament under way (and saved), or null
 * @property {import('../sim/tournament.js').MatchInfo | null} match  the tournament match being played, or about to
 *   be on the round title card (null: a single match)
 * @property {boolean} watch     the round title card is before a watched bots' match (else a human's, to play)
 * @property {boolean} skipping  the rest of the match is being played out (Skip match from the pause menu)
 * @property {{ info: import('../sim/tournament.js').MatchInfo } | null} last  the last tournament match played (the
 *   result screen)
 */
/**
 * @typedef {{ players: 1 | 2, target: number, level: number, picks: string[],
 *   handicaps: import('../sim/handicap.js').Handicap[] }} Settings  target: points to win; level: 1P only; picks: P1's
 *   and P2's (or the CPU's) character ids, once picked (empty: the roster's first two); handicaps: P1's and P2's for a
 *   2P match (S27; kept between matches, never saved)
 */

/**
 * One menu move. ok: Enter / Space / a HARD key / A; back: Esc / a SOFT key / B or X; start: a pad's Start (pauses
 * and resumes a match, and is OK on the menus).
 * @typedef {'up' | 'down' | 'left' | 'right' | 'ok' | 'back' | 'start'} Nav
 */

/**
 * What main.js must do after a move (null: nothing beyond drawing the new screen).
 *  prepare: build a match from the settings (the controllers screen shows it behind its panel)
 *  start: play the prepared match; resume: carry on with the match
 *  restart: the same match again from 0–0; rematch: a new match with the same settings; quit: drop the match
 *  keys: the key layouts changed (save them, and tell the keyboard); site: leave for roninray.com (SITE_URL)
 *  sound: the Effects level or Sound on/off changed (save them, and tell the sound engine)
 *  tsave: the tournament changed (save it); tclear: it's over (forget the save)
 *  skiprest: play the rest of the bots' match being watched out at once (sim/tournament.js, playOut)
 *  psave: Practice Mode's progress changed (save it)
 *  feedback: the feedback box opened or closed (S28, the title's FEEDBACK): show it while the screen is 'feedback', hide it otherwise
 * @typedef {null | 'prepare' | 'start' | 'resume' | 'restart' | 'rematch' | 'quit' | 'keys' | 'site' | 'sound' |
 *   'tsave' | 'tclear' | 'skiprest' | 'psave' | 'feedback'} Effect
 */

/**
 * @typedef {object} Ui
 * @property {ScreenName} screen
 * @property {Settings} settings  the choices so far (kept between matches)
 * @property {number} sel         the selected item on a menu screen
 * @property {boolean} inMatch    the controllers screen is over a match being played (a pad joined or was unplugged)
 * @property {import('../input/keymap.js').KeyLayout[]} keys  P1's and P2's keys (the options change them in place)
 * @property {boolean} listen     the options screen is waiting for a key for the selected action
 * @property {string} note        the options screen's message line (a prompt, a refusal, a key used twice)
 * @property {boolean} touch       the touch controls are showing (then 2P can't be picked)
 * @property {import('../audio/audio.js').SoundSettings} sound  the Effects level (the options) and Sound on/off (the
 *   pause menu; the speaker button changes it too)
 * @property {string[]} roster   the characters' ids, in the roster's order (empty until loaded, or if it failed)
 * @property {Record<string, import('../sim/stats.js').Stats>} stats  each character's stats by id (S21; one missing
 *   plays 5, 5, 5): a skipped tournament match plays with them, as a watched one does
 * @property {{ at: number[], locked: boolean[], rolled: boolean[] }} pick  the characters screen: each side's
 *   character (an index into roster; roster.length is the "?" card), whether it's picked (in 1P the CPU's side is
 *   always picked), and whether the pick was rolled from "?" (undo goes back to it)
 * @property {() => number} rand  random numbers in [0, 1) for the CPU's pick, the random picks, the bots' characters
 *   and a new tournament's seed or draw (Math.random; never the sim's)
 * @property {TourUi} tour  the tournament's screens
 * @property {1 | 2} mode   the 1 PLAYER or 2 PLAYERS menu being shown (S24)
 * @property {PracticeUi} practice  Practice Mode (S24)
 */
/**
 * Practice Mode's screens (S24, S26).
 * @typedef {object} PracticeUi
 * @property {import('../sim/practice.js').PracticeProgress} progress  the ticks and your practice level (saved)
 * @property {number} tab       the practice level shown on the Practice Mode screen
 * @property {boolean} find     FIND YOUR LEVEL is selected on that screen (S26), not a challenge in the list
 * @property {boolean} onDiff   the DIFFICULTY row is selected on that screen (S27), not a challenge in the list
 * @property {number} diff      the difficulty challenges are played at (S27; an index into PRACTICE_DIFFICULTIES;
 *   not saved: NORMAL each time the page loads)
 * @property {import('../sim/practice.js').Challenge | null} ch  the challenge being set up or played (null: none;
 *   FIND_LEVEL for FIND YOUR LEVEL)
 * @property {{ ch: import('../sim/practice.js').Challenge, passed: boolean, first: boolean, up: number | null,
 *   find?: FindResult } | null} last
 *   the challenge just played (the result screen): passed it, for the first time, and the practice level that pass
 *   moved you up to (null: none); after FIND YOUR LEVEL, how it placed you
 */
/**
 * How FIND YOUR LEVEL placed you (S26): the practice level, the kind of point you lost most (null: none) and the
 * challenge suggested for it, and the final score (yours, the bot's).
 * @typedef {{ level: number, kind: import('../sim/practice.js').LossKind | null,
 *   suggest: import('../sim/practice.js').Challenge, scores: [number, number] }} FindResult
 */

/** The defaults: 1 player, first to 9, level 5 (the plan's suggestion; the owner decides at the end of S10), and no
 * characters picked yet (P1 starts on the roster's first, Ronin; P2 on its second). */
export const DEFAULT_SETTINGS = Object.freeze({ players: /** @type {1 | 2} */ (1), target: 9, level: DEFAULT_LEVEL,
  picks: /** @type {string[]} */ ([]), handicaps: [NO_HANDICAP, NO_HANDICAP] });

/** The tap target (hit selection) that rolls the CPU's character again on the characters screen. */
export const SELECT_REROLL = 100;

export const TITLE_ITEMS = ['1 PLAYER', '2 PLAYERS', 'OPTIONS', 'FEEDBACK', 'GO TO HOME'];
/** The title's items' selections. */
const [, TWO_PLAYERS, OPTIONS, FEEDBACK, HOME] = TITLE_ITEMS.map((_, i) => i);
/** The title's FEEDBACK (S28; moved from the options in 2.28.1, the owner's call): OK opens the feedback box
 * (js/ui/feedback.js) over the title. */
export const FEEDBACK_SEL = FEEDBACK;
/**
 * The 1 PLAYER and 2 PLAYERS menus (S24, the owner's call: the title keeps four items, so PRACTICE MODE goes inside
 * 1 PLAYER and TOURNAMENT inside 2 PLAYERS). Index 0 is ui.mode 1's, index 1 ui.mode 2's.
 */
export const MODE_ITEMS = [['MATCH', 'PRACTICE MODE'], ['MATCH', 'TOURNAMENT']];
/** The menus' headings and the line under each. */
export const MODE_TEXT = { heading: ['1 PLAYER', '2 PLAYERS'],
  note: ['Play the CPU, or practise one skill at a time', 'Play each other, or a knockout tournament with bots'] };
/** The items' selections in their menus. */
const MODE_MATCH = 0, MODE_PRACTICE = 1, MODE_TOURNAMENT = 1;
/** Where the title's last item goes: the website's start page (the game, and how it was built). */
export const SITE_URL = 'https://roninray.com/';
export const PAUSE_ITEMS = ['RESUME', 'RESTART MATCH', 'SOUND ON', 'QUIT TO TITLE'];
/** The pause menu's Skip match item, in a watched bots' match of a tournament (before Quit to title). */
export const PAUSE_SKIP = 'SKIP MATCH';
export const RESULT_ITEMS = ['REMATCH', 'MENU'];
/** The result screen's one item in a tournament. */
export const RESULT_TOUR_ITEMS = ['BACK TO THE BRACKET'];

/** The tournament's screens' items (a tournament saved; starting a new one while one is saved; the setup's rows). */
export const TMENU_ITEMS = ['CONTINUE', 'NEW TOURNAMENT'];
export const TCONFIRM_ITEMS = ['KEEP IT', 'START A NEW ONE'];
export const TSETUP_ROWS = ['PLAYERS', 'HUMANS', 'LENGTH', 'FIRST TO', 'BOT LEVEL', 'START'];
const [T_SIZE, T_HUMANS, T_MODE, T_LENGTH, T_LEVEL, T_START] = TSETUP_ROWS.map((_, i) => i);
/** The setup's length modes as shown. */
export const MODE_LABELS = { same: 'SAME', rising: 'RISING' };
/** The bracket's items: a human's match is played; a bots' one watched or skipped (SKIP BOT MATCHES: every bots'
 * match up to the next human's, A12); then the champion. */
export const SKIP_BOTS = 'SKIP BOT MATCHES';
export const BRACKET_ITEMS = { play: ['PLAY', 'QUIT TO TITLE'], bots: ['WATCH', 'SKIP', SKIP_BOTS, 'QUIT TO TITLE'],
  done: ['SEE THE CHAMPION', 'QUIT TO TITLE'] };
/** NEW DRAW (S18b): on the bracket before QUIT TO TITLE, only until the first result. */
export const NEW_DRAW = 'NEW DRAW';
/** With five items the bracket shows them in two columns, this many in the first (left / right move between them). */
export const BRACKET_COL = 3;
export const CHAMPION_ITEMS = ['BACK TO THE TITLE'];
/** Taps on the tournament's characters screen beyond the slots (0 … size − 1): START, the big figure (another), and
 * RANDOM BOTS. */
export const TSELECT_START = 1000;
export const TSELECT_NEXT = 1001;
export const TSELECT_BOTS = 1002;
/** The tournament characters screen's item that gives every bot a new random character (only when there are bots). */
export const RANDOM_BOTS = 'RANDOM BOTS';
/** A tournament slot left on "?": it gets a random character on that human's OK, or at START (S18b). */
export const RANDOM_CHAR = '?';
/** The options screen's buttons, under its 6 rows × 2 players of keys (selections 0–11, P1 then P2 on each row). */
export const OPTION_ITEMS = ['LAPTOP KEYS FOR P2', 'RESET TO DEFAULTS', 'KEY TEST', 'EFFECTS', 'BACK'];
/** The first button's selection. */
export const KEY_CELLS = ACTIONS.length * 2;
const [LAPTOP, RESET, KEY_TEST, EFFECTS, OPTIONS_BACK] = OPTION_ITEMS.map((_, i) => KEY_CELLS + i);
/** The Effects item's selection: left / right change the level, OK steps it up (wrapping from 10 to Off, for taps). */
export const EFFECTS_SEL = EFFECTS;

/** The Effects level as the options show it: "EFFECTS 7", "EFFECTS OFF". @param {number} level */
export const effectsLabel = level => `EFFECTS ${level || 'OFF'}`;
/** The options' buttons as drawn (the Effects item with its level). @param {Ui} ui */
export const optionLabels = ui => OPTION_ITEMS.map((it, i) => (KEY_CELLS + i === EFFECTS ? effectsLabel(ui.sound.level) : it));
/**
 * The pause menu's items: PAUSE_ITEMS, with Skip match before Quit to title in a tournament's bots' match.
 * @param {Ui} ui
 */
export const pauseItems = ui => (ui.tour.match && !ui.tour.match.mustPlay
  ? [...PAUSE_ITEMS.slice(0, 3), PAUSE_SKIP, PAUSE_ITEMS[3]] : PAUSE_ITEMS);
/** In Practice Mode the pause menu's Restart match and Quit to title read (S24): */
export const PAUSE_PRACTICE = { restart: 'START AGAIN', quit: 'QUIT TO PRACTICE' };
/** The pause menu's items as drawn (SOUND ON or SOUND OFF; in Practice Mode START AGAIN and QUIT TO PRACTICE). @param {Ui} ui */
export const pauseLabels = ui => pauseItems(ui).map(it => (it === PAUSE_ITEMS[2] ? `SOUND ${ui.sound.on ? 'ON' : 'OFF'}`
  : ui.practice.ch && it === PAUSE_ITEMS[1] ? PAUSE_PRACTICE.restart : ui.practice.ch && it === PAUSE_ITEMS[3] ? PAUSE_PRACTICE.quit
  : it));
/** The result screen's items: in a tournament, back to the bracket; after a challenge, practiceResultItems. @param {Ui} ui */
export const resultItems = ui => (ui.tour.match ? RESULT_TOUR_ITEMS : ui.practice.ch ? practiceResultItems(ui) : RESULT_ITEMS);
/** The bracket's items. @param {Ui} ui */
export function bracketItems(ui) {
  const t = ui.tour.t;
  if (!t) return [];
  const m = nextMatch(t);
  const items = !m ? BRACKET_ITEMS.done : m.mustPlay ? BRACKET_ITEMS.play : BRACKET_ITEMS.bots;
  return m && !drawFixed(t) ? [...items.slice(0, -1), NEW_DRAW, items[items.length - 1]] : items;
}
/** The tournament characters screen's items after the slots: RANDOM BOTS (when there are bots), START. @param {Ui} ui */
export const tselectItems = ui => (ui.tour.draft.humans < ui.tour.draft.size ? [RANDOM_BOTS, 'START'] : ['START']);
/** The selection of the tournament characters screen's START. @param {Ui} ui */
export const tselectStart = ui => ui.tour.draft.size + tselectItems(ui).length - 1;
/** The most humans the setup allows: the bracket's size, or one with the touch controls (touch is 1P only). @param {Ui} ui */
export const maxHumans = ui => (ui.touch ? 1 : ui.tour.draft.size);

/** The line while the touch controls show (in place of the keys), on the 2 PLAYERS menu. */
export const TOUCH_2P_NOTE = '2 players needs a keyboard or gamepads';
/**
 * The title items that can't be picked just now: none since S24 (2 PLAYERS also holds the tournament, which touch can
 * play with one human); its MATCH is faded instead (modeOff). @param {Ui} _ui
 */
export function titleOff(_ui) {
  return [];
}
/** The 1 PLAYER / 2 PLAYERS menu's items that can't be picked just now (2P's MATCH while touch shows). @param {Ui} ui */
export function modeOff(ui) {
  return ui.touch && ui.mode === 2 ? [MODE_MATCH] : [];
}

/** The touch controls appeared or went (main.js, every step). The 2P menu's selection leaves MATCH. @param {Ui} ui @param {boolean} on */
export function setTouch(ui, on) {
  ui.touch = on;
  if (on && ui.screen === 'modes' && ui.mode === 2 && ui.sel === MODE_MATCH) ui.sel = MODE_TOURNAMENT;
  if (on) ui.tour.draft.humans = 1;                  // touch is 1P only (the setup keeps it at one human)
}

/** Practice Mode's progress was loaded from the browser (main.js, at the start): the screen opens on your level. @param {Ui} ui @param {import('../sim/practice.js').PracticeProgress} p */
export function setPractice(ui, p) {
  ui.practice.progress = p;
  ui.practice.tab = p.level;
}

/**
 * @param {Partial<Settings>} [settings]
 * @param {ScreenName} [screen]  'title', or 'match' to go straight to a match (the URL shortcuts)
 * @param {import('../input/keymap.js').KeyLayout[]} [keys]  the key layouts (the saved ones, else the defaults)
 * @param {import('../audio/audio.js').SoundSettings} [sound]  the sound settings (the saved ones, else the defaults)
 * @returns {Ui}
 */
export function makeUi(settings = {}, screen = 'title', keys = defaultLayouts(), sound = defaultSound()) {
  return { screen, settings: { ...DEFAULT_SETTINGS, picks: [], handicaps: [{ ...NO_HANDICAP }, { ...NO_HANDICAP }],
    ...settings }, sel: 0, inMatch: false, keys, listen: false,
    note: '', touch: false, sound, roster: [], stats: {}, pick: { at: [0, 0], locked: [false, false], rolled: [false, false] },
    rand: Math.random,
    tour: { draft: { ...TOURNAMENT_DEFAULTS }, chars: [], t: null, match: null, watch: false, skipping: false, last: null },
    mode: 1, practice: { progress: newProgress(), tab: 0, find: false, onDiff: false, diff: 0, ch: null,
      last: null } };
}

/** A tournament was loaded from the browser (main.js, at the start): the title offers to continue it. @param {Ui} ui @param {import('../sim/tournament.js').Tournament | null} t */
export function setTournament(ui, t) {
  ui.tour.t = t;
  replaceGone(ui);
}

/**
 * A saved tournament's entrants whose character has left the roster (S19: Ben, Adam and Ronin were replaced in
 * plan-v3) get a random one instead, chosen from the tournament's seed and the entrant, so it's the same however
 * often the page loads; it's saved with the next result. Without a roster (or a tournament) there's nothing to do.
 * @param {Ui} ui
 */
function replaceGone(ui) {
  const t = ui.tour.t, r = ui.roster;
  if (!t || !r.length) return;
  t.setup.chars = t.setup.chars.map((c, e) =>
    (r.includes(c) ? c : r[(Math.imul((t.setup.seed | 0) ^ (e + 1), 0x9e3779b1) >>> 0) % r.length]));
}

/**
 * The characters of the match being set up, P1's then P2's (or the CPU's): a tournament match's two entrants', else
 * the settings' picks (empty: not picked yet). @param {Ui} ui @returns {string[]}
 */
export function matchPicks(ui) {
  const tm = ui.tour.match, t = ui.tour.t;
  return tm && t ? tm.sides.map(e => t.setup.chars[e]) : ui.settings.picks;
}

/**
 * The roster has loaded: its characters' ids, in order, and their stats (main.js).
 * @param {Ui} ui @param {string[]} ids @param {Record<string, import('../sim/stats.js').Stats>} [stats]
 */
export function setRoster(ui, ids, stats = {}) {
  ui.roster = ids;
  ui.stats = stats;
  replaceGone(ui);
}

/** A character's stats by id (S21): the roster's, else 5, 5, 5. @param {Ui} ui @returns {(id: string) => import('../sim/stats.js').Stats} */
export const statsOf = ui => id => ui.stats[id] ?? BASE_STATS;

/**
 * Each side's character as an index into the roster: the settings' picks, else P1 the first and P2 the second.
 * @param {Settings} s @param {string[]} roster  (not empty)
 * @returns {number[]}
 */
export function pickIndices(s, roster) {
  return [0, 1].map(side => {
    const i = roster.indexOf(s.picks[side]);
    return i >= 0 ? i : Math.min(side, roster.length - 1);
  });
}

/** Sound on or off (the pause menu, the speaker button). @param {Ui} ui @returns {Effect} */
export function toggleSound(ui) {
  ui.sound.on = !ui.sound.on;
  return 'sound';
}

/** The player and action of an options key cell (null for a button). @param {number} sel */
export function keyCell(sel) {
  return sel < KEY_CELLS ? { player: sel % 2, action: ACTIONS[Math.floor(sel / 2)] } : null;
}

/** A key cell's name: "P2 HARD". @param {{ player: number, action: string }} c */
const cellName = c => `P${c.player + 1} ${c.action.toUpperCase()}`;

const isOk = (/** @type {Nav} */ nav) => nav === 'ok' || nav === 'start';

/** Move a vertical menu's selection (wrapping). @param {Ui} ui @param {Nav} nav @param {number} n */
function upDown(ui, nav, n) {
  if (nav === 'up') ui.sel = (ui.sel + n - 1) % n;
  else if (nav === 'down') ui.sel = (ui.sel + 1) % n;
}

/** Move a row of numbers' selection (stopping at the ends). @param {Ui} ui @param {Nav} nav @param {number} n */
function leftRight(ui, nav, n) {
  if (nav === 'left') ui.sel = Math.max(0, ui.sel - 1);
  else if (nav === 'right') ui.sel = Math.min(n - 1, ui.sel + 1);
}

/** @param {Ui} ui @param {ScreenName} screen @param {number} [sel] */
function go(ui, screen, sel = 0) {
  ui.screen = screen;
  ui.sel = Math.max(0, sel);
}

/**
 * Apply one move to the screens.
 * @param {Ui} ui
 * @param {Nav} nav
 * @param {0 | 1 | null} [side]  whose controls made it (the characters screen: P1's keys or pad 0, P2's 1); null for
 *   the shared keys (Enter, Space, Esc), which work the first side still choosing
 * @returns {Effect}
 */
export function navigate(ui, nav, side = null) {
  const s = ui.settings;
  switch (ui.screen) {
    case 'title':
      upDown(ui, nav, TITLE_ITEMS.length);
      if (isOk(nav) && ui.sel === HOME) return 'site';
      if (isOk(nav) && ui.sel === FEEDBACK) {
        go(ui, 'feedback', FEEDBACK);            // the title behind the box keeps FEEDBACK lit
        return 'feedback';
      }
      if (isOk(nav) && ui.sel === OPTIONS) {
        go(ui, 'options');
        ui.listen = false;
        ui.note = duplicateNote(ui.keys);
      } else if (isOk(nav)) toModes(ui, ui.sel === 0 ? 1 : 2);
      return null;
    case 'modes':
      return modes(ui, nav);
    case 'handicap':
      return handicapScreen(ui, nav);
    case 'practice':
      return practice(ui, nav);
    case 'options':
      return options(ui, nav);
    case 'keytest':
      if (nav === 'back') go(ui, 'options', KEY_TEST);
      return null;
    case 'flash':                        // the flash card (S28b): OK (or Start, or a tap) plays; back pauses
      if (isOk(nav)) go(ui, 'match');
      else if (nav === 'back') go(ui, 'pause');
      return null;
    case 'feedback':                     // the box takes the typing; only back (Esc, B, SOFT) closes it from here
      return nav === 'back' ? closeFeedback(ui) : null;
    case 'length':
      leftRight(ui, nav, MATCH_LENGTHS.length);
      if (isOk(nav)) {
        s.target = MATCH_LENGTHS[ui.sel];
        if (s.players === 1) go(ui, 'level', LEVELS.indexOf(s.level));
        else {                                             // 2P has no CPU, so no level: the handicaps (S27)
          s.handicaps = s.handicaps.map(h => ({ ...NO_HANDICAP, ...h, head: keepHead(h?.head, s.target) }));   // S28b: below the length
          go(ui, 'handicap', HCAP_NEXT);
        }
      } else if (nav === 'back') toModes(ui, s.players, MODE_MATCH);
      return null;
    case 'level':
      leftRight(ui, nav, LEVELS.length);
      if (isOk(nav)) {
        s.level = LEVELS[ui.sel];
        return toSelect(ui);
      }
      if (nav === 'back') go(ui, 'length', MATCH_LENGTHS.indexOf(s.target));
      return null;
    case 'assign':
      if (ui.inMatch) {
        if (!isOk(nav) && nav !== 'back') return null;
        ui.inMatch = false;
        go(ui, 'match');
        return 'resume';
      }
      if (isOk(nav)) {
        go(ui, startScreen(ui));                          // a flash challenge first explains the flash (S28b)
        return 'start';
      }
      if (nav === 'back' && ui.tour.match) {              // a tournament match: back to the bracket
        ui.tour.match = null;
        toBracket(ui);
      } else if (nav === 'back') {
        if (ui.roster.length) {                           // back to the characters, both choosing again
          [0, 1].forEach(side => { if (!(s.players === 1 && side === 1)) unpick(ui, side); });
          go(ui, 'select');
        } else backFromSelect(ui);
      }
      return null;
    case 'select':
      return select(ui, nav, side);
    case 'match':
      if (nav === 'back' || nav === 'start') go(ui, 'pause');
      return null;
    case 'pause': {
      const items = pauseItems(ui);
      upDown(ui, nav, items.length);
      const item = items[ui.sel];
      if (nav === 'back' || nav === 'start' || (nav === 'ok' && item === PAUSE_ITEMS[0])) {
        go(ui, 'match');
        return 'resume';
      }
      if (nav === 'ok' && item === PAUSE_ITEMS[1]) {
        go(ui, startScreen(ui));
        return 'restart';
      }
      if ((nav === 'ok' || nav === 'left' || nav === 'right') && item === PAUSE_ITEMS[2]) return toggleSound(ui);
      if (nav === 'ok' && item === PAUSE_SKIP) {          // the rest is played out at once, then GAME and the result
        ui.tour.skipping = true;
        go(ui, 'match');
        return 'skiprest';
      }
      if (nav === 'ok') {
        if (ui.tour.match) {                              // the tournament stays saved; this match starts again
          ui.tour.match = null;
          go(ui, 'title', TWO_PLAYERS);
        } else if (ui.practice.ch) toPracticeList(ui);    // QUIT TO PRACTICE
        else go(ui, 'title', s.players - 1);
        return 'quit';
      }
      return null;
    }
    case 'result':
      if (ui.tour.match) {
        if (isOk(nav)) {
          ui.tour.match = null;
          toBracket(ui);
        }
        return null;
      }
      if (ui.practice.ch) return practiceResult(ui, nav);
      upDown(ui, nav, RESULT_ITEMS.length);
      if (isOk(nav) && ui.sel === 0) {
        go(ui, 'match');
        return 'rematch';
      }
      if (isOk(nav)) {
        go(ui, 'title', s.players - 1);
        return 'quit';
      }
      return null;
    case 'tmenu':
      upDown(ui, nav, TMENU_ITEMS.length);
      if (isOk(nav) && ui.sel === 0) toBracket(ui);
      else if (isOk(nav)) go(ui, 'tconfirm');
      else if (nav === 'back') toModes(ui, 2, MODE_TOURNAMENT);
      return null;
    case 'tconfirm':
      upDown(ui, nav, TCONFIRM_ITEMS.length);
      if (isOk(nav) && ui.sel === 1) go(ui, 'tsetup');   // the saved one is replaced when the new one starts
      else if (isOk(nav) || nav === 'back') go(ui, 'tmenu', 1);
      return null;
    case 'tsetup':
      return tourSetup(ui, nav);
    case 'tselect':
      return tourSelect(ui, nav);
    case 'bracket':
      return bracket(ui, nav);
    case 'tcard':
      return roundCard(ui, nav);
    case 'champion':
      if (isOk(nav) || nav === 'back') {
        ui.tour.t = null;
        go(ui, 'title', TWO_PLAYERS);
        return 'tclear';
      }
      return null;
  }
}

/**
 * On to the 1 PLAYER or 2 PLAYERS menu (S24). @param {Ui} ui @param {number} mode  1 or 2 @param {number} [sel]
 */
function toModes(ui, mode, sel = MODE_MATCH) {
  ui.mode = mode === 2 ? 2 : 1;
  go(ui, 'modes', modeOff(ui).includes(sel) ? MODE_TOURNAMENT : sel);
}

/**
 * The 1 PLAYER / 2 PLAYERS menu: MATCH (on to the match length, as the title's items went before S24), PRACTICE MODE
 * or TOURNAMENT; back to the title. 2P's MATCH is skipped while touch shows (modeOff).
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function modes(ui, nav) {
  const items = MODE_ITEMS[ui.mode - 1], off = modeOff(ui);
  upDown(ui, nav, items.length);
  if (off.includes(ui.sel)) upDown(ui, nav, items.length);          // stepping over 2P's MATCH with touch
  if (nav === 'back') go(ui, 'title', ui.mode - 1);
  else if (isOk(nav) && off.includes(ui.sel)) return null;
  else if (isOk(nav) && ui.sel === MODE_MATCH) {
    ui.settings.players = ui.mode;
    go(ui, 'length', MATCH_LENGTHS.indexOf(ui.settings.target));
  } else if (isOk(nav) && ui.mode === 1 && ui.sel === MODE_PRACTICE) {
    const pr = ui.practice;
    pr.tab = pr.progress.level;
    pr.find = !pr.progress.found && !pr.progress.passed.length;   // a first visit opens on FIND YOUR LEVEL (S26)
    pr.onDiff = false;
    go(ui, 'practice', firstOpen(ui, pr.tab));
  } else if (isOk(nav) && ui.mode === 2 && ui.sel === MODE_TOURNAMENT) {
    if (ui.tour.t) go(ui, 'tmenu');                         // one is saved: continue it, or start a new one
    else go(ui, 'tsetup');
  }
  return null;
}

/**
 * The 2P handicaps screen (S27), between the match length and the characters in a 2P match: each player's two
 * handicaps (P1's rows, then P2's), then NEXT. Selections 0–3 are the rows (HCAP_ROW: which player and which
 * handicap), 4 is NEXT.
 */
export const HCAP_ROWS = ['P1 LOWER MY STATS', 'P1 HEAD START', 'P2 LOWER MY STATS', 'P2 HEAD START', 'NEXT'];
/** Each row's player and handicap. */
export const HCAP_ROW = /** @type {const} */ ([{ side: 0, key: 'lower' }, { side: 0, key: 'head' },
  { side: 1, key: 'lower' }, { side: 1, key: 'head' }]);
/** NEXT's selection (the screen opens on it: handicaps are off unless someone chooses one). */
export const HCAP_NEXT = HCAP_ROWS.length - 1;

/** A handicap row's value as shown: OFF, –2 (stats), 2 POINTS (head start). @param {'lower' | 'head'} key @param {number} v */
export const handicapLabel = (key, v) => (!v ? 'OFF' : key === 'lower' ? `–${v}` : `${v} POINT${v > 1 ? 'S' : ''}`);

/**
 * What a player's handicap does, in words (under the rows): "P1: speed, reach and power 2 lower, and P2 starts 1 point up".
 * @param {import('../sim/handicap.js').Handicap} h @param {0 | 1} side
 */
export function handicapNote(h, side) {
  const me = `P${side + 1}`, them = `P${2 - side}`, parts = [];
  if (h.lower) parts.push(`speed, reach and power ${h.lower} lower`);
  if (h.head) parts.push(`${them} starts ${h.head} point${h.head > 1 ? 's' : ''} up`);
  return parts.length ? `${me}: ${parts.join(', and ')}` : `${me}: no handicap`;
}

/**
 * Change a handicap row by `step` (stopping at 0 and the row's most, 3 stat steps or a 5-point head start (S28b), or
 * wrapping for a tap).
 * @param {Ui} ui @param {number} row @param {number} step @param {boolean} [wrap]
 */
export function changeHandicap(ui, row, step, wrap = false) {
  const r = HCAP_ROW[row];
  if (!r) return;
  const hs = ui.settings.handicaps, h = { ...NO_HANDICAP, ...hs[r.side] }, max = handicapMax(r.key, ui.settings.target);
  const n = max + 1;
  h[r.key] = wrap ? (keepStep(h[r.key], max) + step + n) % n : keepStep(h[r.key] + step, max);
  hs[r.side] = h;
}

/**
 * The handicaps screen: up / down through the rows and NEXT, left / right change a row, OK on a row goes down (on
 * NEXT: the characters); back to the match length.
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function handicapScreen(ui, nav) {
  if (nav === 'up' || nav === 'down') upDown(ui, nav, HCAP_ROWS.length);
  else if ((nav === 'left' || nav === 'right') && ui.sel < HCAP_NEXT) changeHandicap(ui, ui.sel, nav === 'left' ? -1 : 1);
  else if (isOk(nav) && ui.sel === HCAP_NEXT) return toSelect(ui);
  else if (isOk(nav)) upDown(ui, 'down', HCAP_ROWS.length);
  else if (nav === 'back') go(ui, 'length', MATCH_LENGTHS.indexOf(ui.settings.target));
  return null;
}

/**
 * The handicaps of the match being set up or played (S27), P1's then P2's: a 2P single match's chosen ones; in a
 * practice challenge P1's stats lowered by its difficulty (FIND YOUR LEVEL always plays NORMAL); none in a 1P match
 * or a tournament.
 * @param {Ui} ui @returns {import('../sim/handicap.js').Handicap[]}
 */
export function matchHandicaps(ui) {
  const ch = ui.practice.ch;
  if (ch) return [{ lower: isFind(ch) ? 0 : practiceSteps(ui), head: 0 }, NO_HANDICAP];
  if (ui.tour.match || ui.settings.players !== 2) return [NO_HANDICAP, NO_HANDICAP];
  return [0, 1].map(i => ({ lower: keepStep(ui.settings.handicaps[i]?.lower), head: keepHead(ui.settings.handicaps[i]?.head, ui.settings.target) }));
}

/**
 * The stats a side plays with (S27): its character's, with a practice challenge's changes (a bot with 5s if it says
 * so), then lowered by the side's handicap (or practice difficulty). main.js builds the match with it, and the
 * characters screen's big bars show it.
 * @param {Ui} ui @param {0 | 1} side @param {import('../sim/stats.js').Stats} base  the character's stats
 * @returns {import('../sim/stats.js').Stats}
 */
export function sideStats(ui, side, base) {
  const ch = ui.practice.ch;
  const st = ch ? (side === 0 ? challengeStats(ch, base) : ch.botBase ? BASE_STATS : base) : base;
  return lowerStats(st, matchHandicaps(ui)[side].lower);
}

/** The practice difficulty's stat steps (S27). @param {Ui} ui */
export const practiceSteps = ui => PRACTICE_DIFFICULTIES[ui.practice.diff]?.lower ?? 0;

/** Taps on the Practice Mode screen's tabs: this plus the practice level. */
export const PRACTICE_TAB = 200;
/** A tap on FIND YOUR LEVEL (S26). */
export const PRACTICE_FIND = 190;
/** A tap on the DIFFICULTY row (S27): it steps on. */
export const PRACTICE_DIFF = 195;

/** A practice level's first challenge without a tick (else its first). @param {Ui} ui @param {number} level */
function firstOpen(ui, level) {
  const list = challengesOf(level);
  return Math.max(0, list.findIndex(c => !ui.practice.progress.passed.includes(c.id)));
}

/** The challenges on the Practice Mode screen's tab. @param {Ui} ui */
export const practiceList = ui => challengesOf(ui.practice.tab);

/**
 * Back to the Practice Mode screen, on the challenge just played (or set up). After FIND YOUR LEVEL placed you, on
 * your new practice level's first challenge without a tick; when it was left unfinished, on FIND YOUR LEVEL.
 * @param {Ui} ui
 */
function toPracticeList(ui) {
  const pr = ui.practice, ch = pr.ch;
  pr.ch = null;
  pr.find = false;
  pr.onDiff = false;
  if (isFind(ch)) {
    if (pr.last?.find) pr.tab = pr.progress.level;
    else pr.find = true;
    go(ui, 'practice', firstOpen(ui, pr.tab));
    return;
  }
  if (ch) pr.tab = ch.level;
  go(ui, 'practice', ch ? practiceList(ui).indexOf(ch) : 0);
}

/**
 * The Practice Mode screen (S24): left / right change the practice level shown (Beginner … Expert), up / down choose a
 * challenge in it, OK plays it (your character is chosen as for 1 PLAYER, then the controllers); back to the 1 PLAYER
 * menu. FIND YOUR LEVEL (S26) sits above the list: up from the first challenge (or down from the last) selects it, and
 * OK plays it as a challenge is played.
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function practice(ui, nav) {
  const pr = ui.practice, n = practiceList(ui).length;
  if (pr.onDiff && (nav === 'left' || nav === 'right' || isOk(nav))) {   // the DIFFICULTY row (S27)
    stepDifficulty(ui, nav === 'left' ? -1 : 1, isOk(nav));
    return null;
  }
  if (nav === 'left' || nav === 'right') {
    const t = Math.min(PRACTICE_LEVELS.length - 1, Math.max(0, pr.tab + (nav === 'left' ? -1 : 1)));
    if (t !== pr.tab) {
      pr.tab = t;
      ui.sel = firstOpen(ui, t);
    }
  } else if (nav === 'up' || nav === 'down') {
    // round and round: FIND YOUR LEVEL, the challenges, DIFFICULTY (S27)
    if (pr.find) {
      pr.find = false;
      if (nav === 'down' && n) ui.sel = 0;
      else { pr.onDiff = true; ui.sel = Math.max(0, n - 1); }
    } else if (pr.onDiff) {
      pr.onDiff = false;
      if (nav === 'up' && n) ui.sel = n - 1;
      else pr.find = true;
    } else if (!n || (nav === 'up' && ui.sel === 0)) pr.find = true;
    else if (nav === 'down' && ui.sel === n - 1) pr.onDiff = true;
    else upDown(ui, nav, n);
  } else if (nav === 'back') toModes(ui, 1, MODE_PRACTICE);
  else if (isOk(nav) && (pr.find || n)) {
    ui.practice.ch = pr.find ? FIND_LEVEL : practiceList(ui)[ui.sel];
    ui.practice.last = null;
    ui.settings.players = 1;                                  // practice is one player (the CPU's side, if any, is a bot)
    return toSelect(ui);
  }
  return null;
}

/**
 * Change Practice Mode's difficulty (S27): left / right stop at NORMAL and HARDEST; OK (or a tap) steps on, wrapping.
 * @param {Ui} ui @param {number} step @param {boolean} [wrap]
 */
export function stepDifficulty(ui, step, wrap = false) {
  const n = PRACTICE_DIFFICULTIES.length, d = ui.practice.diff;
  ui.practice.diff = wrap ? (d + 1) % n : Math.max(0, Math.min(n - 1, d + step));
}

/** The challenge after this one in the lists (Beginner's, then Improver's …), or null after the last. @param {import('../sim/practice.js').Challenge} ch */
export function nextChallenge(ch) {
  const i = CHALLENGES.indexOf(ch);
  return i >= 0 && i + 1 < CHALLENGES.length ? CHALLENGES[i + 1] : null;
}

/**
 * The practice result's items: NEXT CHALLENGE (passed, with one after it), TRY AGAIN, BACK TO PRACTICE; after FIND
 * YOUR LEVEL (S26), TRY and the suggested challenge's name first, and PLAY AGAIN.
 */
export const PRACTICE_RESULT = { next: 'NEXT CHALLENGE', again: 'TRY AGAIN', back: 'BACK TO PRACTICE', tryIt: 'TRY ',
  replay: 'PLAY AGAIN' };

/** @param {Ui} ui */
export function practiceResultItems(ui) {
  const l = ui.practice.last, P = PRACTICE_RESULT;
  if (l?.find) return [P.tryIt + l.find.suggest.name, P.replay, P.back];
  return l?.passed && nextChallenge(l.ch) ? [P.next, P.again, P.back] : [P.again, P.back];
}

/**
 * The result screen after a challenge: NEXT CHALLENGE goes straight to the controllers (the same character), TRY
 * AGAIN plays it again, BACK TO PRACTICE returns to the list.
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function practiceResult(ui, nav) {
  const items = practiceResultItems(ui), P = PRACTICE_RESULT;
  upDown(ui, nav, items.length);
  if (!isOk(nav)) return null;
  const item = items[ui.sel], l = ui.practice.last;
  if (item === P.again || item === P.replay) {
    go(ui, startScreen(ui));
    return 'rematch';
  }
  if (l?.find && ui.sel === 0) {                            // TRY the suggested challenge: straight to the controllers
    ui.practice.ch = l.find.suggest;
    ui.practice.last = null;
    return toAssign(ui);
  }
  if (item === P.next && l) {
    const next = nextChallenge(l.ch);
    ui.practice.ch = next;
    ui.practice.last = null;
    return toAssign(ui);
  }
  toPracticeList(ui);
  return 'quit';
}

/** Every value a setup row can take, as numbers or modes. @param {Ui} ui @param {number} row @returns {(number | string)[]} */
export function setupValues(ui, row) {
  const d = ui.tour.draft;
  if (row === T_SIZE) return SETUP_SIZES;
  if (row === T_HUMANS) return Array.from({ length: maxHumans(ui) }, (_, i) => i + 1);
  if (row === T_MODE) return ['same', 'rising'];
  if (row === T_LENGTH) return MATCH_LENGTHS;
  if (row === T_LEVEL) return d.humans < d.size ? LEVELS : [];
  return [];
}

/** A setup row's value. @param {TourDraft} d @param {number} row @returns {number | string} */
export function setupValue(d, row) {
  return [d.size, d.humans, d.mode, d.mode === 'same' ? d.same : d.start, d.level][row] ?? '';
}

/**
 * Change a setup row's value by `step` (stopping at the ends, or wrapping for a tap). Fewer players can't have more
 * humans than players.
 * @param {Ui} ui @param {number} row @param {number} step @param {boolean} [wrap]
 */
export function changeSetup(ui, row, step, wrap = false) {
  const d = ui.tour.draft, values = setupValues(ui, row);
  if (!values.length) return;
  const at = values.indexOf(setupValue(d, row)), n = values.length;
  const i = wrap ? (at + step + n) % n : Math.min(n - 1, Math.max(0, at + step));
  const v = values[i];
  if (row === T_SIZE) d.size = Number(v);
  else if (row === T_HUMANS) d.humans = Number(v);
  else if (row === T_MODE) d.mode = v === 'rising' ? 'rising' : 'same';
  else if (row === T_LENGTH && d.mode === 'same') d.same = Number(v);
  else if (row === T_LENGTH) d.start = Number(v);
  else if (row === T_LEVEL) d.level = Number(v);
  d.humans = Math.min(d.humans, maxHumans(ui));
}

/** The setup screen: up / down through the rows, left / right change a value, OK goes down (on START: the characters). @param {Ui} ui @param {Nav} nav @returns {Effect} */
function tourSetup(ui, nav) {
  if (nav === 'up' || nav === 'down') upDown(ui, nav, TSETUP_ROWS.length);
  else if (nav === 'left' || nav === 'right') changeSetup(ui, ui.sel, nav === 'left' ? -1 : 1);
  else if (isOk(nav) && ui.sel === T_START) return toTourSelect(ui);
  else if (isOk(nav)) upDown(ui, 'down', TSETUP_ROWS.length);
  else if (nav === 'back') toModes(ui, 2, MODE_TOURNAMENT);
  return null;
}

/**
 * On to the characters: each human starts on a character in the roster's order (P1 on their last single-match pick),
 * each bot on a random one. Without a roster there's nothing to choose, so the tournament starts at once.
 * @param {Ui} ui @returns {Effect}
 */
function toTourSelect(ui) {
  const d = ui.tour.draft, n = ui.roster.length;
  if (!n) {
    ui.tour.chars = Array(d.size).fill('player');
    return startTournament(ui);
  }
  const p1 = Math.max(0, ui.roster.indexOf(ui.settings.picks[0]));
  ui.tour.chars = Array.from({ length: d.size }, (_, e) =>
    ui.roster[e < d.humans ? (p1 + e) % n : Math.min(n - 1, Math.floor(ui.rand() * n))]);
  go(ui, 'tselect');
  return null;
}

/** A random character from the roster (a mirror allowed). @param {Ui} ui */
const randomChar = ui => ui.roster[Math.min(ui.roster.length - 1, Math.floor(ui.rand() * ui.roster.length))];

/** A tournament slot on "?" gets its random character. @param {Ui} ui @param {number} e */
function rollSlot(ui, e) {
  if (ui.tour.chars[e] === RANDOM_CHAR) ui.tour.chars[e] = randomChar(ui);
}

/**
 * The characters screen: up / down move through the slots, RANDOM BOTS (if there are bots) and START; left / right
 * change the selected slot's character, through the roster and then "?"; OK on a human rolls a "?" and goes on to the
 * next human (the last one to START), on a bot to START; RANDOM BOTS gives every bot a new random character; START
 * rolls any "?" left and begins. Any player's controls work it (each human picks in turn).
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function tourSelect(ui, nav) {
  const d = ui.tour.draft, n = ui.roster.length, START = tselectStart(ui), items = tselectItems(ui);
  if (nav === 'up' || nav === 'down') upDown(ui, nav, d.size + items.length);
  else if ((nav === 'left' || nav === 'right') && ui.sel < d.size) {
    const c = ui.tour.chars, at = c[ui.sel] === RANDOM_CHAR ? n : Math.max(0, ui.roster.indexOf(c[ui.sel]));
    const i = (at + (nav === 'left' ? n : 1)) % (n + 1);           // the roster, then "?"
    c[ui.sel] = i === n ? RANDOM_CHAR : ui.roster[i];
  } else if (isOk(nav) && ui.sel === START) return startTournament(ui);
  else if (isOk(nav) && ui.sel >= d.size) {                        // RANDOM BOTS (the humans keep theirs)
    for (let e = d.humans; e < d.size; e++) ui.tour.chars[e] = randomChar(ui);
  } else if (isOk(nav)) {
    if (ui.sel < d.humans) rollSlot(ui, ui.sel);
    ui.sel = ui.sel < d.humans - 1 ? ui.sel + 1 : START;
  } else if (nav === 'back') go(ui, 'tsetup', T_START);
  return null;
}

/** Any "?" left is rolled, the draw is made from a new seed and the bracket shown (it is saved). @param {Ui} ui @returns {Effect} */
function startTournament(ui) {
  const d = ui.tour.draft;
  ui.tour.chars.forEach((_, e) => rollSlot(ui, e));
  ui.tour.t = makeTournament({ size: d.size, humans: Math.min(d.humans, d.size), mode: d.mode,
    length: d.mode === 'same' ? d.same : d.start, level: d.level, chars: [...ui.tour.chars],
    seed: Math.floor(ui.rand() * 2 ** 32) | 0 });
  toBracket(ui);
  return 'tsave';
}

/** The bracket (the whole of it, A12). @param {Ui} ui */
function toBracket(ui) {
  if (!ui.tour.t) {
    toModes(ui, 2, MODE_TOURNAMENT);
    return;
  }
  go(ui, 'bracket');
}

/**
 * The bracket: up / down the items. PLAY or WATCH: the round title card, then (PLAY) the controllers screen and the
 * match or (WATCH) the match at once; SKIP: played instantly (and saved); SKIP BOT MATCHES: every bots' match up to
 * the next human's (or the champion, with every human out), the same way; NEW DRAW (before the first result): a new
 * seed (saved); SEE THE CHAMPION; QUIT TO TITLE (it stays saved). With five items (two columns) left / right move
 * between the columns.
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function bracket(ui, nav) {
  const t = ui.tour.t;
  if (!t) return null;
  const items = bracketItems(ui), item = items[ui.sel];
  if (nav === 'up' || nav === 'down') upDown(ui, nav, items.length);
  else if ((nav === 'left' || nav === 'right') && items.length > 4)
    ui.sel = nav === 'left' ? Math.max(0, ui.sel - BRACKET_COL) : Math.min(items.length - 1, ui.sel + BRACKET_COL);
  else if (isOk(nav) && item === NEW_DRAW) {
    newDraw(t, Math.floor(ui.rand() * 2 ** 32) | 0);
    return 'tsave';                                        // still on NEW DRAW, for another
  } else if (nav === 'back') toModes(ui, 2, MODE_TOURNAMENT);         // back where it came from
  else if (isOk(nav) && item === 'QUIT TO TITLE') go(ui, 'title', TWO_PLAYERS);
  else if (isOk(nav) && item === 'SEE THE CHAMPION') go(ui, 'champion');
  else if (isOk(nav) && item === 'SKIP') {
    skipMatch(t, statsOf(ui));
    toBracket(ui);
    ui.sel = Math.max(0, bracketItems(ui).indexOf('SKIP'));   // stay on SKIP while bots' matches follow
    return 'tsave';
  } else if (isOk(nav) && item === SKIP_BOTS) {
    skipBotMatches(t, statsOf(ui));
    toBracket(ui);                                         // on PLAY (or SEE THE CHAMPION)
    return 'tsave';
  } else if (isOk(nav)) {
    ui.tour.match = nextMatch(t);
    ui.tour.watch = item === 'WATCH';
    ui.tour.skipping = false;
    go(ui, 'tcard');
  }
  return null;
}

/**
 * The round title card (A12) before a played or watched match: OK (or main.js's timer, cardOver) goes on to the
 * controllers screen or, for a watched match, the match; back returns to the bracket.
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function roundCard(ui, nav) {
  if (nav === 'back') {
    ui.tour.match = null;
    toBracket(ui);
    return null;
  }
  return isOk(nav) ? cardOver(ui) : null;
}

/** The round title card's time is up (main.js), or OK: on to the match. @param {Ui} ui @returns {Effect} */
export function cardOver(ui) {
  if (ui.screen !== 'tcard' || !ui.tour.match) return null;
  if (!ui.tour.watch) return toAssign(ui);
  go(ui, 'match');
  return 'prepare';
}

/** The tournament has a champion. @param {Ui} ui */
export const tournamentWon = ui => ui.tour.t !== null && champion(ui.tour.t) !== null;

/**
 * A move on the options screen: up / down through the rows of keys and the buttons (wrapping), left / right between
 * P1's and P2's key, OK on a key to wait for a new one (captureKey), back to the title.
 * @param {Ui} ui @param {Nav} nav @returns {Effect}
 */
function options(ui, nav) {
  if (ui.listen) {                       // only back does anything (the keys go to captureKey)
    if (nav === 'back') {
      ui.listen = false;
      ui.note = duplicateNote(ui.keys);
    }
    return null;
  }
  const cell = keyCell(ui.sel);
  if (nav === 'up') ui.sel = ui.sel === 0 ? OPTIONS_BACK : ui.sel === LAPTOP ? KEY_CELLS - 2 : ui.sel - (cell ? 2 : 1);
  else if (nav === 'down') ui.sel = ui.sel === OPTIONS_BACK ? 0 : cell ? Math.min(ui.sel + 2, LAPTOP) : ui.sel + 1;
  else if ((nav === 'left' || nav === 'right') && cell) ui.sel ^= 1;
  else if ((nav === 'left' || nav === 'right' || isOk(nav)) && ui.sel === EFFECTS) {
    const was = ui.sound.level, max = SOUND_LEVELS.MAX;
    ui.sound.level = isOk(nav) ? (was + 1) % (max + 1) : Math.min(max, Math.max(0, was + (nav === 'left' ? -1 : 1)));
    return ui.sound.level === was ? null : 'sound';
  }
  else if (nav === 'back' || (isOk(nav) && ui.sel === OPTIONS_BACK)) go(ui, 'title', OPTIONS);
  else if (isOk(nav) && cell) {
    ui.listen = true;
    ui.note = `Press a key for ${cellName(cell)}     Esc: cancel`;
  } else if (isOk(nav) && ui.sel === KEY_TEST) go(ui, 'keytest');
  else if (isOk(nav) && (ui.sel === LAPTOP || ui.sel === RESET)) {
    if (ui.sel === LAPTOP) laptopPreset(ui.keys); else resetLayouts(ui.keys);
    ui.note = duplicateNote(ui.keys)
      || (ui.sel === LAPTOP ? 'P2 now hits with . (HARD) and / (SOFT)' : 'Every key is back to its default');
    return 'keys';
  }
  return null;
}

/**
 * The feedback box closes (cancelled, sent, or back pressed): back to the title on FEEDBACK.
 * @param {Ui} ui @returns {Effect} 'feedback' if it was open
 */
export function closeFeedback(ui) {
  if (ui.screen !== 'feedback') return null;
  go(ui, 'title', FEEDBACK);
  return 'feedback';
}

/**
 * A key pressed while the options screen waits for one: it becomes the selected action's key, unless it can't be used
 * (the reason shows and the screen keeps waiting). Esc cancels. A key used twice is allowed, with a warning.
 * @param {Ui} ui @param {string} code  KeyboardEvent.code
 * @returns {Effect} 'keys' if a key changed
 */
export function captureKey(ui, code) {
  const cell = keyCell(ui.sel);
  if (ui.screen !== 'options' || !ui.listen || !cell) return null;
  if (code === 'Escape') return options(ui, 'back');
  const why = refusal(code);
  if (why) {
    ui.note = `${why}. Press another key.`;
    return null;
  }
  ui.keys[cell.player][cell.action] = code;
  ui.listen = false;
  ui.note = duplicateNote(ui.keys) || `${cellName(cell)}: ${keyLabel(code)}`;
  return 'keys';
}

/**
 * A tap on the screen (touch). On a menu item (sel: the selection it is, from the drawing): select it and OK. Off the
 * items: OK on the controllers screen, back on the key test, and cancel when the options wait for a key. On the
 * characters screen a character is P1's pick, and the CPU's panel (SELECT_REROLL) rolls another.
 * @param {Ui} ui @param {number | null} sel @returns {Effect}
 */
export function tap(ui, sel) {
  if (ui.listen) return navigate(ui, 'back');
  if (ui.screen === 'tsetup') {                // a row: select it, and step its value on (wrapping); START: OK
    if (sel === null) return null;
    ui.sel = sel;
    if (sel === T_START) return navigate(ui, 'ok');
    changeSetup(ui, sel, 1, true);
    return null;
  }
  if (ui.screen === 'tselect') {               // a slot: select it; the big figure: another character; START; RANDOM BOTS
    if (sel === TSELECT_START || sel === TSELECT_BOTS) {
      ui.sel = sel === TSELECT_START ? tselectStart(ui) : ui.tour.draft.size;
      return navigate(ui, 'ok');
    }
    if (sel === TSELECT_NEXT) return navigate(ui, 'right');
    if (sel !== null && sel < ui.tour.draft.size) ui.sel = sel;
    return null;
  }
  if (ui.screen === 'practice') {              // a tab: show that practice level; a challenge or FIND YOUR LEVEL: play it
    if (sel === null) return null;
    if (sel === PRACTICE_FIND) {
      ui.practice.find = true;
      ui.practice.onDiff = false;
      return navigate(ui, 'ok');
    }
    if (sel === PRACTICE_DIFF) {
      ui.practice.find = false;
      ui.practice.onDiff = true;
      return navigate(ui, 'ok');
    }
    if (sel >= PRACTICE_TAB) {
      const t = sel - PRACTICE_TAB;
      if (t !== ui.practice.tab && t >= 0 && t < PRACTICE_LEVELS.length) { ui.practice.tab = t; ui.sel = firstOpen(ui, t); }
      return null;
    }
    ui.sel = sel;
    ui.practice.find = false;
    ui.practice.onDiff = false;
    return navigate(ui, 'ok');
  }
  if (ui.screen === 'handicap') {              // a row: select it, and step its value on (wrapping); NEXT: OK
    if (sel === null) return null;
    ui.sel = sel;
    if (sel === HCAP_NEXT) return navigate(ui, 'ok');
    changeHandicap(ui, sel, 1, true);
    return null;
  }
  if (ui.screen === 'modes' && sel !== null && modeOff(ui).includes(sel)) return null;
  if (ui.screen === 'select') {                // touch is 1P: a character (or "?") is P1's pick; the CPU's panel rolls again
    if (sel === SELECT_REROLL) return isDrill(ui) ? null : navigate(ui, 'down', 0);
    if (sel === null || sel > ui.roster.length || ui.pick.locked[0]) return null;
    ui.pick.at[0] = sel;
    return navigate(ui, 'ok', 0);
  }
  if (sel === null) {
    if (ui.screen === 'assign' || ui.screen === 'tcard' || ui.screen === 'flash') return navigate(ui, 'ok');
    if (ui.screen === 'keytest') return navigate(ui, 'back');
    return null;
  }
  if (ui.screen === 'title' && titleOff(ui).includes(sel)) return null;
  ui.sel = sel;
  return navigate(ui, 'ok');
}

/** The screen before the characters (and before the controllers when there are none). @param {Ui} ui */
function backFromSelect(ui) {
  const s = ui.settings;
  if (ui.practice.ch) toPracticeList(ui);
  else if (s.players === 1) go(ui, 'level', LEVELS.indexOf(s.level));
  else go(ui, 'handicap', HCAP_NEXT);
}

/**
 * On to the characters screen: each side starts on its last pick (P1 the roster's first, P2 its second), and in 1P the
 * CPU's pick is random. Skipped when there's no roster. @param {Ui} ui @returns {Effect}
 */
function toSelect(ui) {
  const s = ui.settings, n = ui.roster.length;
  if (!n) return toAssign(ui);
  const at = pickIndices(s, ui.roster);
  if (s.players === 1) at[1] = Math.min(n - 1, Math.floor(ui.rand() * n));
  ui.pick = { at, locked: [false, s.players === 1], rolled: [false, false] };
  go(ui, 'select');
  return null;
}

/** Undo a side's pick; one rolled from "?" goes back to the "?" card. @param {Ui} ui @param {number} side */
function unpick(ui, side) {
  const p = ui.pick;
  p.locked[side] = false;
  if (p.rolled[side]) p.at[side] = ui.roster.length;
  p.rolled[side] = false;
}

/** The CPU picks another character, never the one it had (1P). @param {Ui} ui */
export function reroll(ui) {
  const n = ui.roster.length;
  if (n > 1) ui.pick.at[1] = (ui.pick.at[1] + 1 + Math.min(n - 2, Math.floor(ui.rand() * (n - 1)))) % n;
}

/**
 * A move on the characters screen. Left / right move that side's choice through the roster and the "?" card
 * (wrapping), OK picks it ("?" picks a random character, S18b), back undoes the pick (a rolled one goes back to "?";
 * with nothing picked, back a screen); when every side has picked, the picks are kept (a rolled character stays for a
 * rematch) and the controllers screen comes up. With two rows of cards (S19) up / down move that side to the nearest
 * card in the other row. In 1P every control is P1's, and up / down with no row that way (always, with one row) rolls
 * the CPU's pick again. A mirror match is allowed.
 * @param {Ui} ui @param {Nav} nav @param {0 | 1 | null} side @returns {Effect}
 */
function select(ui, nav, side) {
  const s = ui.settings, p = ui.pick, n = ui.roster.length, one = s.players === 1;
  /** @type {0 | 1} */
  const who = one ? 0 : side ?? (nav === 'back' ? (p.locked[1] ? 1 : 0) : (p.locked[0] ? 1 : 0));
  if (nav === 'left' || nav === 'right') {
    if (!p.locked[who]) p.at[who] = (p.at[who] + (nav === 'left' ? n : 1)) % (n + 1);
  } else if (nav === 'up' || nav === 'down') {             // to the other row (S19); in 1P with no row that way, the CPU rolls
    const to = cardBelow(p.at[who], n + 1, nav);
    if (to !== null) { if (!p.locked[who]) p.at[who] = to; } else if (one && !isDrill(ui)) reroll(ui);
  } else if (isOk(nav)) {
    if (p.locked[who]) return null;
    if (p.at[who] >= n) {                                    // the "?" card: a random character, shown as PICKED
      p.at[who] = Math.min(n - 1, Math.floor(ui.rand() * n));
      p.rolled[who] = true;
    }
    p.locked[who] = true;
    if (p.locked.every(Boolean)) {
      s.picks = p.at.map(i => ui.roster[i]);
      return toAssign(ui);
    }
  } else if (nav === 'back') {
    if (p.locked[who] && !(one && who === 1)) unpick(ui, who);
    else backFromSelect(ui);
  }
  return null;
}

/** A practice drill with no opponent is being set up or played: balls fed, or serving (S24; S25's bot drills have one). @param {Ui} ui */
export const isDrill = ui => !!ui.practice.ch && !hasBot(ui.practice.ch);

/** On to the controllers screen, with the match built behind it. @param {Ui} ui @returns {Effect} */
function toAssign(ui) {
  go(ui, 'assign');
  ui.inMatch = false;
  return 'prepare';
}

/**
 * The match has been won: show the result. In a tournament the result is recorded too (the loser is out, S18b), and
 * the tournament is to be saved.
 * @param {Ui} ui
 * @param {{ winner: 0 | 1, scores: [number, number], passed?: boolean, lost?: import('../sim/practice.js').Losses }} [end]
 *   the winning slot and the scores by slot; passed: a practice drill's goal was reached (S24; a practice game is
 *   passed by winning it); lost: how P1 lost their points (S26, FIND YOUR LEVEL's suggestion)
 * @returns {Effect}
 */
export function matchOver(ui, end) {
  if (ui.screen !== 'match') return null;
  go(ui, 'result');
  const ch = ui.practice.ch;
  if (ch && isFind(ch) && end) {                            // FIND YOUR LEVEL: placed, the level saved, a suggestion
    const level = placeLevel(end.scores);
    const s = suggestChallenge(level, end.lost ?? { deep: 0, drops: 0, tin: 0, out: 0 });
    recordFound(ui.practice.progress, level);
    ui.practice.last = { ch, passed: true, first: false, up: null,
      find: { level, kind: s.kind, suggest: s.ch, scores: [end.scores[0], end.scores[1]] } };
    return 'psave';
  }
  if (ch) {                                                 // a challenge: passed (a drill's goal, or the game won)
    const passed = !!end && (end.passed ?? end.winner === 0), before = ui.practice.progress.level;
    const first = passed && recordPass(ui.practice.progress, ch);
    const up = ui.practice.progress.level > before ? ui.practice.progress.level : null;
    ui.practice.last = { ch, passed, first, up };
    return first ? 'psave' : null;
  }
  const tm = ui.tour.match, t = ui.tour.t;
  if (!tm || !t || !end) return null;
  recordResult(t, end.winner, end.scores, ui.tour.skipping);
  ui.tour.last = { info: tm };
  ui.tour.skipping = false;
  return 'tsave';
}

/**
 * Pause without a key (the window lost focus, the tab was hidden, or fullscreen was left). Only a match being played
 * pauses; the menus wait anyway. @param {Ui} ui @returns {boolean} it paused
 */
export function autoPause(ui) {
  if (ui.screen !== 'match') return false;
  go(ui, 'pause');
  return true;
}

/** A pad joined or was unplugged during the match: show the controllers screen over it. @param {Ui} ui */
export function assignInMatch(ui) {
  if (ui.screen !== 'match') return;
  go(ui, 'assign');
  ui.inMatch = true;
}

/** The screens that draw the match (with their own panel over it, apart from 'match'). @param {Ui} ui */
export function showsMatch(ui) {
  return ui.screen === 'assign' || ui.screen === 'match' || ui.screen === 'pause' || ui.screen === 'result' ||
    ui.screen === 'flash';
}

/**
 * Whether a challenge with the white flash is being played (S28b, the owner's CP-M notes): each time one starts (from
 * the controllers, TRY AGAIN or START AGAIN) a card over the court first says what the flash means.
 * @param {Ui} ui
 */
export const flashCard = ui => !!ui.practice.ch?.flash;

/** The screen a match or challenge starts on: the flash card, or straight into play. @param {Ui} ui @returns {ScreenName} */
const startScreen = ui => (flashCard(ui) ? 'flash' : 'match');
