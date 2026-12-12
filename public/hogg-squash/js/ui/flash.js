// @ts-check
// The flash card (S28b; docs/plan-v4.md, S28b, the owner's CP-M notes): before a Practice Mode challenge with the
// white flash starts (from the controllers, TRY AGAIN or START AGAIN), a dark panel over the court says what the flash
// means. OK, Start or a tap plays; back opens the pause menu. The moves are screens.js's; this file only draws.
import { WIDTH } from '../engine/screen.js';
import { drawText, textWidth } from '../render/text.js';
import { drawPanel } from '../render/ui.js';

export const FLASH_TEXT = {
  heading: 'THE WHITE FLASH',
  lines: ['When you flash white, the ball is in reach: hit it now!',
    'No flash: it is too far, too close, or not your ball yet.'],
  hint: 'Enter or A: start     Esc or B: pause',
  touchHint: 'Tap to start',
};

/** The panel's top, and the gap around the words. */
export const FLASH_LAYOUT = { y: 40, PAD: 14 };

/** The panel's width: the widest line, with room either side. */
export const flashWidth = () => Math.max(textWidth('large-red', FLASH_TEXT.heading),
  ...FLASH_TEXT.lines.map(l => textWidth('small', l)), textWidth('small-grey', FLASH_TEXT.hint)) + 2 * FLASH_LAYOUT.PAD;

/** @param {CanvasRenderingContext2D} ctx @param {import('./screens.js').Ui} ui */
export function drawFlashCard(ctx, ui) {
  const cx = WIDTH / 2, { y } = FLASH_LAYOUT, w = flashWidth(), h = 36 + FLASH_TEXT.lines.length * 12 + 24;
  drawPanel(ctx, 'panel dark', Math.round(cx - w / 2), y, w, h);
  drawText(ctx, 'large-red', FLASH_TEXT.heading, cx, y + 8, 'center');
  FLASH_TEXT.lines.forEach((l, i) => drawText(ctx, 'small', l, cx, y + 32 + i * 12, 'center'));
  drawText(ctx, 'small-grey', ui.touch ? FLASH_TEXT.touchHint : FLASH_TEXT.hint, cx, y + h - 16, 'center');
}
