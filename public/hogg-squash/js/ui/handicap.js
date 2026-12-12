// @ts-check
// The 2P handicaps screen (S27; docs/plan-v4.md, S27), between the match length and the characters in a 2P match, on a
// dark panel over the title art like the tournament setup: each player's LOWER MY STATS (–1 to –3: a point off speed,
// reach and power each) and HEAD START (the other player starts 1 to 5 points up; 3 before S28b), OFF by default, then NEXT. Under
// the rows, what each player's choice does. The moves are screens.js's; this file only draws (and records the rows
// for taps).
import { WIDTH } from '../engine/screen.js';
import { drawText, textWidth } from '../render/text.js';
import { drawPanel } from '../render/ui.js';
import { drawHighlight, drawCursor, hits, BAR } from './menu.js';
import { drawTitleBack } from './title.js';
import { HCAP_ROWS, HCAP_ROW, HCAP_NEXT, handicapLabel, handicapNote } from './screens.js';
import { NO_HANDICAP } from '../sim/handicap.js';

export const HANDICAP_TEXT = {
  heading: 'HANDICAPS',
  note: ['A better player can make the game harder on themselves, so friends of different skill have a fair game.',
    'Each player chooses their own. Leave them OFF for an even game.'],
  hint: 'Up / down: choose     Left / right: change     Enter or A: OK     Esc or B: back',
};

/** The layout: the panel; the rows' labels' left edge, the values' centre, the first row's top and the step; NEXT;
 * the notes. P2's rows start a little lower than P1's, to keep the players apart. */
export const HANDICAP_LAYOUT = { x: 16, y: 6, w: 608, h: 348, NOTE_Y: 36, LABEL_X: 110, VALUE_X: 460, TOP: 72,
  ROW: 24, GAP: 12, NEXT_Y: 196, NOTES_Y: 236, HINT_Y: 330 };

/** A row's top. @param {number} row */
export const rowY = row => {
  const L = HANDICAP_LAYOUT;
  return row === HCAP_NEXT ? L.NEXT_Y : L.TOP + row * L.ROW + (row >= 2 ? L.GAP : 0);
};

/** @param {CanvasRenderingContext2D} ctx @param {import('./screens.js').Ui} ui */
export function drawHandicaps(ctx, ui) {
  const L = HANDICAP_LAYOUT, cx = WIDTH / 2, hs = ui.settings.handicaps;
  drawTitleBack(ctx);
  drawPanel(ctx, 'panel dark', L.x, L.y, L.w, L.h);
  drawText(ctx, 'large-red', HANDICAP_TEXT.heading, cx, L.y + 8, 'center');
  HANDICAP_TEXT.note.forEach((l, i) => drawText(ctx, 'small-grey', l, cx, L.NOTE_Y + i * 11, 'center'));

  HCAP_ROWS.forEach((label, row) => {
    const y = rowY(row), on = ui.sel === row;
    if (row === HCAP_NEXT) {
      const w = textWidth('large-white', label);
      if (on) drawHighlight(ctx, cx - w / 2, y, w);
      drawText(ctx, 'large-white', label, cx, y, 'center');
      hits.push({ x: cx - w / 2 - BAR.PAD, y: y - 3, w: w + 2 * BAR.PAD, h: BAR.ROW, sel: row });
      return;
    }
    const r = HCAP_ROW[row], v = (hs[r.side] ?? NO_HANDICAP)[r.key];
    drawText(ctx, on ? 'large-white' : r.side === 0 ? 'large-red' : 'large-white', label, L.LABEL_X, y);
    const text = handicapLabel(r.key, v), w = textWidth('large-white', text), x = L.VALUE_X - w / 2;
    if (on) {
      drawHighlight(ctx, x, y, w, false);
      drawCursor(ctx, x - BAR.PAD - 4, y, 1);
      drawCursor(ctx, x + w + BAR.PAD + 4, y, -1);
    }
    if (!v && !on) ctx.globalAlpha = 0.5;                  // OFF, faded
    drawText(ctx, 'large-white', text, L.VALUE_X, y, 'center');
    ctx.globalAlpha = 1;
    hits.push({ x: L.LABEL_X - 20, y: y - 3, w: L.VALUE_X + 80 - L.LABEL_X, h: BAR.ROW, sel: row });
  });

  [0, 1].forEach(side => drawText(ctx, side === 0 ? 'small-red' : 'small',
    handicapNote(hs[side] ?? NO_HANDICAP, /** @type {0 | 1} */ (side)), cx, L.NOTES_Y + side * 13, 'center'));
  drawText(ctx, 'small', HANDICAP_TEXT.hint, cx, L.HINT_Y, 'center');
}
