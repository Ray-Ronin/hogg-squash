// @ts-check
// The 1 PLAYER and 2 PLAYERS menus (S24), on the title art in its menu area: 1 PLAYER holds MATCH (against the CPU)
// and PRACTICE MODE, 2 PLAYERS holds MATCH and TOURNAMENT (the owner's call: the title keeps its four items rather
// than a sixth row or new art). While the touch controls show, 2P's MATCH is faded and the band says why. The moves
// are screens.js's; this file only draws.
import { drawText } from '../render/text.js';
import { drawList } from './menu.js';
import { MENU, drawTitleBack, drawHint } from './title.js';
import { MODE_ITEMS, MODE_TEXT, TOUCH_2P_NOTE, modeOff } from './screens.js';

export const MODES_HINT = 'Up / down: choose     Enter or A: OK     Esc or B: back';
/** …while the touch controls show (1 PLAYER; 2 PLAYERS says why its MATCH is faded). */
export const MODES_TOUCH_HINT = 'Tap one to choose it     SOFT: back';

/** @param {CanvasRenderingContext2D} ctx @param {import('./screens.js').Ui} ui */
export function drawModes(ctx, ui) {
  const cx = MENU.x + MENU.w / 2, i = ui.mode - 1;
  drawTitleBack(ctx);
  drawText(ctx, 'large-red', MODE_TEXT.heading[i], cx, MENU.y + 2, 'center');
  drawText(ctx, 'small-dark', MODE_TEXT.note[i], cx, MENU.y + 24, 'center');
  drawList(ctx, MODE_ITEMS[i], ui.sel, cx, MENU.y + 42, { center: true, off: modeOff(ui) });
  drawHint(ctx, ui.touch ? (ui.mode === 2 ? TOUCH_2P_NOTE : MODES_TOUCH_HINT) : MODES_HINT);
}
