// @ts-check
// The characters screen (S15), on a dark panel over the title art: the roster in a row of cards in the middle, and each
// side's choice big beside it, P1 on the left in the Hogg red kit and P2 / the CPU on the right in white (the kits they
// will wear), playing the `ready` loop. A red frame marks P1's choice on the cards and a white one P2's; a pick shows
// as PICKED. In 1P the CPU's choice is random, and up / down (or a tap on it) rolls another. Since S21 characters differ in speed, reach and power.
// A character whose sheet has a front view plays it here (S15b, roster.js's previewTag); the others show `ready` from
// the back. The row ends with a "?" card (S18b): picking it picks a random character; while it's chosen, the side's big
// figure is a "?" panel. Up to five cards (four characters and "?") make one row; with six or more there are two
// rows (S19: cardRect), the first full, the second centred, "?" last. The moves are screens.js's (up / down between
// the rows: cardBelow); this file only draws (and records the cards and the CPU's panel for taps). Since S23 each card
// shows its character's stat bars under the name, and each side's choice its bars with their words under its figure
// (statbars.js; none for "?").
// For a Practice Mode challenge (S24) the line under the title names it; a drill has no CPU side (only P1 is drawn and
// framed), and the big bars show the stats it plays with (a changed reach, a bot with 5s; S27: a handicap or the
// practice difficulty lowers them too).
import { WIDTH } from '../engine/screen.js';
import { SELECT_LAYOUT, cardRect, cardName, CARD_FRAME } from './cards.js';
export { SELECT_LAYOUT, cardRect, cardX, cardBelow, cardName, CARD_FRAME } from './cards.js';
import { drawText, textWidth } from '../render/text.js';
import { drawPanel } from '../render/ui.js';
import { createAnimator, drawSprite, ART_HEIGHT } from '../render/sprites.js';
import { previewTag } from '../render/roster.js';
import { hits } from './menu.js';
import { drawTitleBack } from './title.js';
import { SELECT_REROLL, isDrill, sideStats, matchHandicaps } from './screens.js';
import { anyHandicap, PRACTICE_DIFFICULTIES } from '../sim/handicap.js';
import { modeLine } from './setup.js';
import { drawStatBars } from './statbars.js';

/**
 * What the screen draws of each character: its name and its preview loop (previewTag) in a kit (0 red, 1 white), and
 * (for the champion screen, S20) its trophy pose in a kit, or null when its sheet has none; and its stats (S23's bars;
 * none drawn without them).
 * @typedef {{ name: string, sheet: import('../render/sprites.js').Sheet,
 *   preview: (kit: number) => import('../render/sprites.js').Atlas,
 *   trophy?: (kit: number) => import('../render/sprites.js').Atlas | null,
 *   stats?: import('../sim/stats.js').Stats }} SelectCharacter
 */

export const SELECT_TEXT = {
  title: ['CHOOSE YOUR PLAYER', 'CHOOSE YOUR PLAYERS'],
  stats: 'Each player has their own SPEED, REACH and POWER',
  picked: 'PICKED',
  random: 'Random',
  choose: '< choose >',
  cpu: ['random', 'Up / down: another'],
  cpuRows: ['random', 'Up at the top: another'],
  cpuTouch: ['random', 'Tap for another'],
  hint1: 'Left / right: choose     Enter or A: pick     Esc or B: back',
  hint2: 'Each player: left / right to choose, HARD to pick, SOFT to undo     Esc: back',
  touchHint: 'Tap a player to pick them     SOFT: back',
  practice: 'PRACTICE MODE',
  handicaps: ', WITH HANDICAPS',
};

/**
 * The line under the title: the match's settings, or the practice challenge.
 * @param {import('./screens.js').Ui} ui
 */
export function selectLine(ui) {
  const s = ui.settings, ch = ui.practice.ch;
  const h = matchHandicaps(ui);
  if (ch) return `${SELECT_TEXT.practice}: ${ch.name}${h[0].lower ? `, ${PRACTICE_DIFFICULTIES[ui.practice.diff].name}` : ''}`;
  return `${modeLine(s)}${s.players === 1 ? `, LEVEL ${s.level}` : ''}, FIRST TO ${s.target}${anyHandicap(h) ? SELECT_TEXT.handicaps : ''}`;
}

/**
 * The "?" (random) panel: a dark box framed in red, w × h, its bottom centre at x, feet, with a big red "?".
 * @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} feet @param {number} w @param {number} h
 */
export function drawRandomPanel(ctx, x, feet, w, h) {
  const left = Math.round(x - w / 2), top = feet - h;
  ctx.fillStyle = '#252429';
  ctx.fillRect(left, top, w, h);
  frame(ctx, left, top, w, h, '#7a0a14', 1);
  drawText(ctx, w >= 50 && h >= 60 ? 'huge-red' : 'large-red', '?', left + w / 2, top + Math.round(h / 2) - (h >= 60 ? 20 : 10), 'center');
}

/**
 * The frame round a card: 2 px in the side's colour, 3 once picked. When both choose the same, P2's is inset 3 px and
 * stops above the name, or it would cut through a long one ("Coach Zain" leaves 3 px each side of a 60 px card).
 */
const FRAME = ['#c8102e', '#f4f4f0'];

/**
 * @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} w @param {number} h
 * @param {string} colour @param {number} width
 */
function frame(ctx, x, y, w, h, colour, width) {
  ctx.fillStyle = colour;
  ctx.fillRect(x, y, w, width);
  ctx.fillRect(x, y + h - width, w, width);
  ctx.fillRect(x, y, width, h);
  ctx.fillRect(x + w - width, y, width, h);
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {import('./screens.js').Ui} ui
 * @param {{ chars: SelectCharacter[], t: number }} view  t: steps so far (the preview loop's clock)
 */
export function drawSelect(ctx, ui, view) {
  const L = SELECT_LAYOUT, s = ui.settings, p = ui.pick, one = s.players === 1, cx = WIDTH / 2;
  const anim = (/** @type {SelectCharacter} */ ch) => ({ ...createAnimator(), tag: previewTag(ch.sheet), t: view.t });
  drawTitleBack(ctx);
  drawPanel(ctx, 'panel dark', L.x, L.y, L.w, L.h);
  drawText(ctx, 'large-red', SELECT_TEXT.title[one ? 0 : 1], cx, L.y + 8, 'center');
  drawText(ctx, 'small-grey', selectLine(ui), cx, L.y + 30, 'center');
  const drill = isDrill(ui), sides = drill ? [0] : [0, 1];

  // the cards, then the "?" card (index view.chars.length)
  const count = view.chars.length + 1;
  for (let i = 0; i < count; i++) {
    const ch = view.chars[i], c = cardRect(i, count), { x, left, top, w, h } = c;
    ctx.fillStyle = '#25242966';
    ctx.fillRect(left, top, w, h);
    if (ch) drawSprite(ctx, ch.sheet, ch.preview(0), anim(ch), x, c.feet, c.figure);
    else drawRandomPanel(ctx, x, c.feet, 40, 56);
    const label = cardName(ch ? ch.name : SELECT_TEXT.random, w, textWidth);
    label.lines.forEach((l, k) => drawText(ctx, 'small', l, x, c.feet + label.dy[k], 'center'));
    if (ch?.stats) drawStatBars(ctx, ch.stats, x, c.feet + L.BARS_DY, 'small', { maxW: w - 2 * CARD_FRAME - 2 });
    sides.forEach(side => {
      if (p.at[side] !== i) return;
      const inset = side === 1 && p.at[0] === i ? CARD_FRAME : 0;
      frame(ctx, left + inset, top + inset, w - 2 * inset, inset ? c.feet + label.top - 1 - top - inset : h,
        FRAME[side], p.locked[side] ? CARD_FRAME : 2);
      drawText(ctx, side === 0 ? 'small-red' : 'small', side === 0 ? 'P1' : one ? 'CPU' : 'P2',
        side === 0 ? left : left + w, top - 11, side === 0 ? 'left' : 'right');
    });
    hits.push({ x: left, y: top, w, h, sel: i });
  }

  // each side's choice, big, in its kit (the "?" panel while "?" is chosen)
  sides.forEach(side => {
    const ch = view.chars[p.at[side]], x = L.SIDES[side];
    if (!ch && p.at[side] !== view.chars.length) return;
    const cpu = one && side === 1;
    drawText(ctx, side === 0 ? 'small-red' : 'small', side === 0 ? 'P1' : cpu ? 'CPU' : 'P2', x, L.y + 48, 'center');
    if (ch) drawSprite(ctx, ch.sheet, ch.preview(side), anim(ch), x, L.FEET, ART_HEIGHT);
    else drawRandomPanel(ctx, x, L.FEET, L.RANDOM_W, L.RANDOM_H);
    drawText(ctx, 'large-white', ch ? ch.name : SELECT_TEXT.random, x, L.FEET + 6, 'center');
    const lines = cpu ? (ui.touch ? SELECT_TEXT.cpuTouch : count > L.ROW_MAX ? SELECT_TEXT.cpuRows : SELECT_TEXT.cpu)
      : [p.locked[side] ? SELECT_TEXT.picked : SELECT_TEXT.choose];
    // with touch the SOFT button sits over the lines under the CPU, so they go above its figure, and only the figure
    // is tapped to roll another
    const top = cpu && ui.touch ? L.y + 58 : L.FEET + 30;
    lines.forEach((l, i) => drawText(ctx, p.locked[side] && !cpu ? 'small-red' : 'small-grey', l, x, top + i * 11, 'center'));
    const st = ch?.stats && sideStats(ui, /** @type {0 | 1} */ (side), ch.stats);   // as played: changes, handicaps (S27)
    if (st) drawStatBars(ctx, st, x, L.FEET + L.STATS_DY, 'big', { red: side === 0 });
    if (cpu) hits.push({ x: x - 60, y: L.y + 44, w: 120, h: L.FEET + 4 - L.y - 44, sel: SELECT_REROLL });
  });

  drawText(ctx, 'small-grey', SELECT_TEXT.stats, cx, L.NOTE_Y, 'center');
  drawText(ctx, 'small', ui.touch ? SELECT_TEXT.touchHint : one ? SELECT_TEXT.hint1 : SELECT_TEXT.hint2, cx,
    L.y + L.h - 22, 'center');
}
