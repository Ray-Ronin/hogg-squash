// @ts-check
// The Practice Mode screen (S24), on a dark panel over the title art: FIND YOUR LEVEL at the top (S26: chosen with up
// from the first challenge, and played like one), the four practice levels as tabs (left / right; your level is marked), the shown level's
// challenges with a tick for each one passed (up / down, OK plays it), and what the selected one asks of you. A level
// with no challenges would say more are coming (none since S25, which filled Advanced and Expert). Under them (S27) the
// DIFFICULTY row: NORMAL, HARDER or HARDEST, your stats lowered as a 2P handicap lowers them. The moves are screens.js's; this file
// only draws (and records the tabs and rows for taps).
import { WIDTH } from '../engine/screen.js';
import { drawText, textWidth } from '../render/text.js';
import { drawPanel } from '../render/ui.js';
import { drawList, drawRow, drawHighlight, drawCursor, hits, BAR } from './menu.js';
import { drawTitleBack } from './title.js';
import { PRACTICE_LEVELS, FIND_LEVEL } from '../sim/practice.js';
import { PRACTICE_DIFFICULTIES } from '../sim/handicap.js';
import { practiceList, PRACTICE_TAB, PRACTICE_FIND, PRACTICE_DIFF } from './screens.js';

export const PRACTICE_TEXT = {
  heading: 'PRACTICE MODE',
  find: 'FIND YOUR LEVEL',
  findNote: 'A quick game to 11 that finds your practice level',
  found: 'Played: it set your practice level. Play it again any time',
  yours: 'YOUR LEVEL',
  passed: 'PASSED',
  coming: ['Harder challenges are coming soon:', 'back corners, drops, length, return of serve and the toughest bots'],
  hint: 'Left / right: practice level     Up / down: challenge     Enter or A: play     Esc or B: back',
  touch: 'Tap a level, then a challenge to play it     SOFT: back',
  difficulty: 'DIFFICULTY',
  diffHint: 'Left / right: difficulty     Up / down: challenge     Esc or B: back',
  findNormal: 'Always played at NORMAL',
};

/** The layout: the panel, the rows' tops, the list's left edge (names) and step, the tick boxes' left edge. */
export const PRACTICE_LAYOUT = { x: 16, y: 6, w: 608, h: 348, FIND_Y: 36, NOTE_Y: 58, TABS_Y: 78, COUNT_Y: 103,
  LIST_Y: 120, ROW: 22, NAME_X: 196, TICK_X: 160, TICK: 11, ABOUT_Y: 256, LINE_Y: 281, DIFF_Y: 306, DIFF_GAP: 32, LABEL_GAP: 18,
  HINT_Y: 330 };

/**
 * A challenge's setup in a line: what it's played against, the flash, and any change to your stats.
 * @param {import('../sim/practice.js').Challenge} ch
 */
export function challengeLine(ch) {
  const five = ch.botBase ? ' with 5 in every stat' : '';
  const parts = [ch.kind === 'match' ? `A level-${ch.pace} bot${five}, first to ${ch.target}${
    ch.start ? `, from ${ch.start[0]}–${ch.start[1]}` : ''}`
    : ch.kind === 'receive' ? `A level-${ch.pace} bot${five} serving`
    : ch.kind === 'rally' ? `Rallying with a level-${ch.pace} bot${five}`
    : ch.kind === 'serve' ? 'Serving, at level-' + ch.pace + ' pace' : `Balls fed to you, at level-${ch.pace} pace`,
  ch.flash ? 'white flash on' : 'no flash'];
  for (const [k, v] of Object.entries(ch.stats ?? {})) if (v) parts.push(`your ${k} ${v > 0 ? '+' : '–'}${Math.abs(v)}`);
  return parts.join(', ');
}

/** A tick box: dark with a grey frame, or red with a white tick once passed. @param {CanvasRenderingContext2D} ctx @param {number} x @param {number} y @param {number} s @param {boolean} on */
export function drawTick(ctx, x, y, s, on) {
  ctx.fillStyle = on ? '#c8102e' : '#5a5962';
  ctx.fillRect(x, y, s, s);
  ctx.fillStyle = on ? '#c8102e' : '#252429';
  ctx.fillRect(x + 1, y + 1, s - 2, s - 2);
  if (!on) return;
  ctx.fillStyle = '#ffffff';                            // a tick: a short stroke down, a long one up
  for (let i = 0; i < 3; i++) ctx.fillRect(x + 2 + i, y + 5 + i, 2, 2);
  for (let i = 0; i < 5; i++) ctx.fillRect(x + 4 + i, y + 6 - i, 2, 2);
}

/** @param {CanvasRenderingContext2D} ctx @param {import('./screens.js').Ui} ui */
export function drawPractice(ctx, ui) {
  const L = PRACTICE_LAYOUT, cx = WIDTH / 2, pr = ui.practice, list = practiceList(ui);
  drawTitleBack(ctx);
  drawPanel(ctx, 'panel dark', L.x, L.y, L.w, L.h);
  drawText(ctx, 'large-red', PRACTICE_TEXT.heading, cx, L.y + 8, 'center');

  drawList(ctx, [PRACTICE_TEXT.find], pr.find ? 0 : -1, cx, L.FIND_Y,   // FIND YOUR LEVEL (S26)
    { font: 'large-white', center: true, base: PRACTICE_FIND });
  drawText(ctx, 'small-grey', pr.progress.found ? PRACTICE_TEXT.found : PRACTICE_TEXT.findNote, cx, L.NOTE_Y, 'center');

  const from = hits.length;                               // the tabs: their taps are PRACTICE_TAB + level
  drawRow(ctx, PRACTICE_LEVELS, pr.tab, cx, L.TABS_Y, { font: 'large-white', gap: 26 });
  for (let i = from; i < hits.length; i++) hits[i].sel += PRACTICE_TAB;
  const done = list.filter(c => pr.progress.passed.includes(c.id)).length;
  const count = list.length ? `${done} of ${list.length} passed` : '';
  const mine = pr.tab === pr.progress.level;
  const line = [mine ? PRACTICE_TEXT.yours : '', count].filter(Boolean).join('     ');
  if (line) {
    const w = textWidth('small', line), x0 = Math.round(cx - w / 2);
    if (mine) drawText(ctx, 'small-red', PRACTICE_TEXT.yours, x0, L.COUNT_Y);
    drawText(ctx, 'small-grey', count, x0 + w, L.COUNT_Y, 'right');
  }

  if (!list.length) {
    PRACTICE_TEXT.coming.forEach((l, i) => drawText(ctx, 'small-grey', l, cx, L.LIST_Y + 40 + i * 12, 'center'));
  } else {
    list.forEach((c, i) => drawTick(ctx, L.TICK_X, L.LIST_Y + i * L.ROW + 3, L.TICK, pr.progress.passed.includes(c.id)));
    drawList(ctx, list.map(c => c.name), pr.find || pr.onDiff ? -1 : ui.sel, L.NAME_X, L.LIST_Y, { font: 'large-white', row: L.ROW });
    const ch = pr.find ? FIND_LEVEL : list[ui.sel];
    if (ch) {
      ch.about.forEach((l, i) => drawText(ctx, 'small', l, cx, L.ABOUT_Y + i * 12, 'center'));
      const passed = !pr.find && pr.progress.passed.includes(ch.id);
      drawText(ctx, 'small-grey', challengeLine(ch) + difficultyLine(ui, pr.find), cx, L.LINE_Y, 'center');
      if (passed) drawText(ctx, 'small-red', PRACTICE_TEXT.passed, cx, L.LINE_Y + 11, 'center');
    }
  }
  drawDifficulty(ctx, ui);
  drawText(ctx, 'small', ui.touch ? PRACTICE_TEXT.touch : pr.onDiff ? PRACTICE_TEXT.diffHint : PRACTICE_TEXT.hint, cx,
    L.HINT_Y, 'center');
}

/**
 * What the difficulty adds to a challenge's setup line (S27): ", HARDER: your stats –2"; nothing at NORMAL, and FIND
 * YOUR LEVEL says it's always NORMAL.
 * @param {import('./screens.js').Ui} ui @param {boolean} find
 */
export function difficultyLine(ui, find) {
  const d = PRACTICE_DIFFICULTIES[ui.practice.diff];
  if (!d?.lower) return '';
  return find ? `. ${PRACTICE_TEXT.findNormal}` : `, ${d.name}: your stats –${d.lower}`;
}

/**
 * The DIFFICULTY row (S27): the word, then NORMAL, HARDER and HARDEST, the chosen one white (on the bar, with a cursor
 * each side, while the row is selected), the others faded. A tap on it steps it on.
 * @param {CanvasRenderingContext2D} ctx @param {import('./screens.js').Ui} ui
 */
export function drawDifficulty(ctx, ui) {
  const L = PRACTICE_LAYOUT, pr = ui.practice, names = PRACTICE_DIFFICULTIES.map(d => d.name);
  const label = PRACTICE_TEXT.difficulty, lw = textWidth('small', label) + L.LABEL_GAP;
  const widths = names.map(n => textWidth('large-white', n));
  const total = lw + widths.reduce((a, b) => a + b, 0) + L.DIFF_GAP * (names.length - 1);
  let x = Math.round(WIDTH / 2 - total / 2);
  drawText(ctx, pr.onDiff ? 'small' : 'small-grey', label, x, L.DIFF_Y + 5);
  const left = x;
  x += lw;
  names.forEach((n, i) => {
    const chosen = i === pr.diff;
    if (chosen && pr.onDiff) {
      drawHighlight(ctx, x, L.DIFF_Y, widths[i], false);
      drawCursor(ctx, x - BAR.PAD - 4, L.DIFF_Y, 1);
      drawCursor(ctx, x + widths[i] + BAR.PAD + 4, L.DIFF_Y, -1);
    }
    if (!chosen) ctx.globalAlpha = 0.35;
    drawText(ctx, chosen ? 'large-white' : 'large-red', n, x, L.DIFF_Y);
    ctx.globalAlpha = 1;
    x += widths[i] + L.DIFF_GAP;
  });
  hits.push({ x: left - BAR.PAD, y: L.DIFF_Y - 3, w: total + 2 * BAR.PAD, h: BAR.ROW, sel: PRACTICE_DIFF });
}
