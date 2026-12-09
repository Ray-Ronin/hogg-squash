// @ts-check
// The roster (S15; docs/decisions.md, "Characters"): assets/characters.json lists the characters players can pick, each
// a name, a sheet and optional skin and hair recolours (sprites.js, Colouring; no character in the roster uses them
// since A16, but a later one may, and test/roster.test.js keeps a test entry on them). A finalized character (S15b) has
// a sheet of its own and may also have its own P2 / CPU kit swap (`kit`), a shorter name for tight places (`short`)
// and, in its sheet, a front view for the select screen (the `front_ready` tag) and a pose holding the trophy for the
// champion screen (the `trophy` tag, S20). Since S21 each character also has stats (speed, reach and power, 1–10;
// sim/stats.js): main.js hands the match's two to the sim, which sees only those numbers, never the characters. A sheet must keep player-100's contract (docs/art-style-guide.md §3: the same tags, frame counts and contact
// frames, the feet slice and the racket slices), so any character's sheet can be swapped in; a character whose entry
// or sheet breaks it is left out with a console warning, and the rest still play.
// Node can import this file: only atlasOf, previewOf and trophyOf touch a canvas, and only when called.
import { parseSheet, buildAtlas, KIT_SWAP } from './sprites.js';
import { readStats } from '../sim/stats.js';

/**
 * The sheet contract: every tag the game plays, its frame count and, for the swings, the contact frame (0-based within
 * the tag, as in the sheet's `contact=<n>`: the swings meet the ball on their fourth frame) and that it plays once with a
 * `racket <tag>` slice. From player-100 (A2, A3, S8b).
 * @type {Record<string, { count: number, contact: number | null }>}
 */
export const SHEET_CONTRACT = {
  ready: { count: 8, contact: null },
  run_side: { count: 7, contact: null },
  run_up: { count: 7, contact: null },
  run_down: { count: 7, contact: null },
  serve: { count: 6, contact: 3 },
  forehand: { count: 8, contact: 3 },
  backhand: { count: 8, contact: 3 },
  overhead: { count: 8, contact: 3 },
  dive: { count: 14, contact: 3 },
};

/** An optional tag: the character from the front, for the select screen (loops, the same feet pivot; S15b). */
const FRONT_TAG = 'front_ready';
/** An optional tag: the character from the front holding the trophy, for the champion screen (loops, the same feet
 * pivot; A19z, S20). */
export const TROPHY_TAG = 'trophy';
/** The optional tags: checked when a sheet has them (they must loop and have frames), never required. */
export const OPTIONAL_TAGS = [FRONT_TAG, TROPHY_TAG];

/**
 * One roster entry, as characters.json gives it (the colours are checked by parseRoster).
 * @typedef {object} Character
 * @property {string} id      lower-case, unique (kept in the settings: P1's and P2's picks)
 * @property {string} name    shown on the select screen, and on the score panel and the result if it fits
 * @property {string | null} short  shown on the score panel and the result when `name` doesn't fit
 * @property {string} sheet   assets/<sheet>.png + .json
 * @property {[string, string][]} skin  [from, to] colours, everywhere
 * @property {[string, string][]} hair  [from, to] colours, on the head only
 * @property {[string, string][] | null} kit  [from, to] colours of the P2 / CPU kit, in place of KIT_SWAP (null: KIT_SWAP)
 * @property {import('../sim/stats.js').Stats} stats  speed, reach and power, 1–10 (S21; a missing or bad one is 5)
 */

const HEX = /^#[0-9a-f]{6}$/;
const ID = /^[a-z0-9][a-z0-9-]*$/;
/** The kit's reds: a recolour may neither take them (the kit swap owns them) nor make them (the white kit would turn
 * that skin or hair white). */
const KIT_REDS = new Set(KIT_SWAP.map(([from]) => from));

/**
 * What's wrong with a sheet against the contract (empty: it can be played).
 * @param {any} json  the sheet's Aseprite JSON
 * @returns {string[]}
 */
export function sheetProblems(json) {
  let sheet;
  try {
    sheet = parseSheet(json);
  } catch (e) {
    return [`it can't be read (${e instanceof Error ? e.message : e})`];
  }
  const out = [];
  for (const [name, want] of Object.entries(SHEET_CONTRACT)) {
    const t = sheet.tags[name];
    if (!t) { out.push(`no ${name} tag`); continue; }
    if (t.count !== want.count) out.push(`${name} has ${t.count} frames, not ${want.count}`);
    if (want.contact === null) {
      if (t.once) out.push(`${name} should loop`);
      continue;
    }
    if (!t.once) out.push(`${name} should play once`);
    if (t.contact !== want.contact) out.push(`${name}'s contact frame is ${t.contact}, not ${want.contact}`);
    if (!t.racket) out.push(`no "racket ${name}" slice`);
  }
  for (const name of OPTIONAL_TAGS) {
    const t = sheet.tags[name];
    if (!t) continue;
    if (t.once) out.push(`${name} should loop`);
    if (t.count < 1 || t.length < 1) out.push(`${name} has no frames`);
  }
  return out;
}

/** @param {any} list @param {string} what @param {string[]} out @returns {[string, string][]} */
function colourPairs(list, what, out) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) { out.push(`${what} isn't a list`); return []; }
  /** @type {[string, string][]} */
  const pairs = [];
  for (const p of list) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(c => typeof c === 'string' && HEX.test(c))) {
      out.push(`${what} has ${JSON.stringify(p)}, not a pair of #rrggbb colours`);
    } else if (p.some(c => KIT_REDS.has(c))) {
      out.push(`${what} uses a kit red (${p.find(c => KIT_REDS.has(c))}), which the white kit would recolour`);
    } else pairs.push([p[0], p[1]]);
  }
  return pairs;
}

/**
 * A per-character kit swap. Unlike a recolour it may use the kit's reds (it replaces the swap that owns them), but a
 * colour can only go one way, and an empty swap would leave the two sides in the same kit.
 * @param {any} list @param {string[]} out @returns {[string, string][] | null}
 */
function kitPairs(list, out) {
  if (list === undefined) return null;
  if (!Array.isArray(list) || !list.length) { out.push('kit isn\'t a list of colour pairs'); return null; }
  /** @type {[string, string][]} */
  const pairs = [];
  for (const p of list) {
    if (!Array.isArray(p) || p.length !== 2 || !p.every(c => typeof c === 'string' && HEX.test(c))) {
      out.push(`kit has ${JSON.stringify(p)}, not a pair of #rrggbb colours`);
    } else if (pairs.some(([from]) => from === p[0])) out.push(`kit lists ${p[0]} twice`);
    else pairs.push([p[0], p[1]]);
  }
  return pairs;
}

/**
 * A test roster for trying the characters screen with more (or fewer) characters (S19, the page's ?roster=N and
 * ?drop=id,id): the characters named in `drop` left out, then copies of the rest in turn until there are `count`
 * (2–16; 0 keeps the length). A copy's id is "<id>-<n>" and its name "<short or name> <n>" (Ronin 2, Zain 2).
 * @template {{ id: string, name: string, short: string | null }} C
 * @param {C[]} characters @param {number} count @param {string[]} [drop] @returns {C[]}
 */
export function testRoster(characters, count, drop = []) {
  const kept = characters.filter(c => !drop.includes(c.id));
  if (!kept.length || !count) return kept;
  const n = Math.min(16, Math.max(2, Math.floor(count)));
  return Array.from({ length: n }, (_, i) => {
    const c = kept[i % kept.length], k = Math.floor(i / kept.length) + 1;
    return k === 1 ? c : { ...c, id: `${c.id}-${k}`, name: `${c.short ?? c.name} ${k}`, short: null };
  });
}

/**
 * Read characters.json: the characters that pass, a line for each one left out, and a line for each stat that isn't
 * a whole number from 1 to 10 (S21: that stat is 5 and the character still plays).
 * @param {any} json
 * @returns {{ characters: Character[], problems: string[], warnings: string[] }}
 */
export function parseRoster(json) {
  /** @type {Character[]} */
  const characters = [];
  const problems = [];
  /** @type {string[]} */
  const warnings = [];
  const list = json?.characters;
  if (!Array.isArray(list)) return { characters, problems: ['characters.json has no "characters" list'], warnings };
  list.forEach((c, i) => {
    const out = [];
    const id = c?.id;
    if (typeof id !== 'string' || !ID.test(id)) out.push('its id should be lower-case letters, digits or -');
    else if (characters.some(k => k.id === id)) out.push(`the id ${id} is used twice`);
    if (typeof c?.name !== 'string' || !c.name.trim()) out.push('it has no name');
    if (c?.short !== undefined && (typeof c.short !== 'string' || !c.short.trim())) out.push('its short name is empty');
    if (typeof c?.sheet !== 'string' || !ID.test(c.sheet)) out.push('its sheet should be a file name like player-100');
    const skin = colourPairs(c?.skin, 'skin', out), hair = colourPairs(c?.hair, 'hair', out), kit = kitPairs(c?.kit, out);
    if (out.length) problems.push(`character ${i + 1} (${typeof id === 'string' ? id : '?'}): ${out.join('; ')}`);
    else {
      const st = readStats(c.stats);
      for (const w of st.problems) warnings.push(`${id}: ${w}`);
      characters.push({ id, name: c.name, short: c.short ?? null, sheet: c.sheet, skin, hair, kit, stats: st.stats });
    }
  });
  return { characters, problems, warnings };
}

/**
 * A name on two lines, split at its last space ("Mr. Alvarado": "Mr." over "Alvarado"; S19b), or null with no space.
 * @param {string} name @returns {[string, string] | null}
 */
export function nameLines(name) {
  const i = name.trim().lastIndexOf(' ');
  return i > 0 ? [name.slice(0, i).trim(), name.slice(i + 1).trim()] : null;
}

/**
 * The name each side shows on the score panel, the wall and the result: the character's name, else its short name,
 * else the name again if it fits the slot on two lines (S19b: the panel draws it so, the wall and the result on one
 * line), or P1 / P2 / CPU when there's no roster, none of those fit the panel's name slot, or the two sides would
 * read the same (a mirror match: the names alone wouldn't say who is who).
 * @param {({ name: string, short?: string | null } | null)[]} chars  each side's character (null: none)
 * @param {boolean[]} cpu  which sides the CPU plays
 * @param {(name: string) => boolean} fits  the name fits the score panel's name slot
 * @param {(name: string) => boolean} [fitsTwo]  the name fits the slot on two lines (nameLines)
 * @returns {string[]}
 */
export function sideNames(chars, cpu, fits, fitsTwo = () => false) {
  const names = chars.map(c => (!c ? null : [c.name, c.short].find(n => n && fits(n)) ?? (fitsTwo(c.name) ? c.name : null)));
  const usable = names.every(n => n !== null) && names[0] !== names[1];
  return names.map((n, side) => (usable ? /** @type {string} */ (n) : cpu[side] ? 'CPU' : `P${side + 1}`));
}

/** The score panel's name slot (ui.json's `score panel p1 name`): the widest name, in large-white, px. */
export const NAME_SLOT = 62;

/**
 * The name fits the name slot on two lines in the small font (S19b): both of nameLines's lines are NAME_SLOT wide at
 * most. Two lines of `small` (9 px apart, 7 px capitals) are 16 px, inside the slot's 20.
 * @param {string} name @param {(font: 'small', str: string) => number} measure  text width in px
 */
export function fitsTwoLines(name, measure) {
  return nameLines(name)?.every(l => measure('small', l) <= NAME_SLOT) ?? false;
}

/**
 * A character ready to draw: its entry, its sheet and image, and its atlases (built when first needed: a full one per
 * kit for a match, a one-tag one per kit for the select screen, and one of the trophy pose per kit for the champion
 * screen). Kit 0 is P1's Hogg red, kit 1 P2 / the CPU's white. A
 * full atlas is about 7.6 MB of canvas (1232 × 1540 px; 8.3 MB with a front_ready tag, 1232 × 1694), a one-tag one
 * 0.76 MB, so only the match's two full ones are kept (keepFor).
 * @typedef {Character & { sheetOf: import('./sprites.js').Sheet, image: HTMLImageElement,
 *   atlases: (import('./sprites.js').Atlas | undefined)[], previews: (import('./sprites.js').Atlas | undefined)[],
 *   trophies: (import('./sprites.js').Atlas | undefined)[] }} Loaded
 */

/**
 * How a character is coloured in a kit: kit 0 is the sheet's own, kit 1 its own `kit` swap or the standard one.
 * @param {Character} ch @param {number} kit @returns {import('./sprites.js').Colouring}
 */
export const colouring = (ch, kit) => ({ swap: kit ? ch.kit ?? KIT_SWAP : [], skin: ch.skin, hair: ch.hair });

/**
 * The tag the select screen plays: the front view if the sheet has one, else `ready` from the back.
 * @param {import('./sprites.js').Sheet} sheet
 */
export const previewTag = sheet => (sheet.tags[FRONT_TAG] ? FRONT_TAG : 'ready');

/** A character's full atlas in a kit (built and kept on first use). @param {Loaded} ch @param {number} kit */
export function atlasOf(ch, kit) {
  return (ch.atlases[kit] ??= buildAtlas(ch.image, ch.sheetOf, colouring(ch, kit)));
}

/** A character's previewTag loop in a kit, for the select screen (built and kept on first use). @param {Loaded} ch @param {number} kit */
export function previewOf(ch, kit) {
  return (ch.previews[kit] ??= tagAtlas(ch, previewTag(ch.sheetOf), kit));
}

/** One tag's frames of a character in a kit. @param {Loaded} ch @param {string} tag @param {number} kit */
function tagAtlas(ch, tag, kit) {
  const t = ch.sheetOf.tags[tag];
  return buildAtlas(ch.image, ch.sheetOf, colouring(ch, kit), Array.from({ length: t.count }, (_, i) => t.from + i));
}

/** The sheet has the trophy pose (S20). @param {import('./sprites.js').Sheet} sheet */
export const hasTrophy = sheet => !!sheet.tags[TROPHY_TAG];

/**
 * A character's trophy pose in a kit, for the champion screen (built and kept on first use; 8 frames, about 0.76 MB),
 * or null when the sheet has none (they stand beside the trophy).
 * @param {Loaded} ch @param {number} kit
 */
export function trophyOf(ch, kit) {
  if (!hasTrophy(ch.sheetOf)) return null;
  return (ch.trophies[kit] ??= tagAtlas(ch, TROPHY_TAG, kit));
}

/**
 * Drop every full atlas but the match's: P1's character in kit 0 and P2's in kit 1.
 * @param {Loaded[]} roster @param {Loaded[]} match  P1's and P2's characters (the same one in a mirror match)
 */
export function keepFor(roster, match) {
  for (const ch of roster) {
    ch.atlases.forEach((_, kit) => { if (match[kit] !== ch) ch.atlases[kit] = undefined; });
  }
}
