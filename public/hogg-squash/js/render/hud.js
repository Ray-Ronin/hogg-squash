// @ts-check
// The HUD, in the bitmap font (text.js) and A5's pieces (ui.js; docs/art-style-guide.md §3): a score panel in each
// side margin (P1 left in Hogg red, P2 / the CPU right in white) with the serve tag under the server's score, the
// match length on a dark panel under P1's, each side's controls at the foot of its margin, and on the front wall the
// rally callouts (the reason's word, the winner's point under it), the score, FIRST TO and the new finish after a
// point that raised it (win by 2, S12e), GAME at the end and the serve notice.
// The scorer's new score flashes white once when a point is won (pointFlash).
// Each side is named by its character (S15; roster.js's sideNames: P1 / P2 / CPU when there are none, a name doesn't
// fit or it's a mirror match), on the score panel and in the wall's notes. A name too wide for the panel's slot on one
// line but not on two goes on two in the small font there (S19b), and on one line in the wall's notes.
// A Practice Mode drill (S24) has a HUD of its own (drawDrillHud): the challenge and its count in the left margin, the
// practice level in the right, each ball's verdict on the wall, and the serve drill's target box on the floor. A bot
// drill (S25: return of serve, long rally) shows the bot's level where the feeder goes.
// The pause menu and the result are screens of their own (js/ui/). The optional logo slot (LOGO) is in the right margin.
import { project } from './projection.js';
import { WIDTH, HEIGHT } from '../engine/screen.js';
import { TIMING } from '../sim/world.js';
import { winningScore } from '../sim/match.js';
import { LINES } from '../sim/court-rules.js';
import { drawText, lineHeight, capsHeight, textWidth } from './text.js';
import { drawSlice, drawPanel, slice } from './ui.js';
import { nameLines } from './roster.js';
import { PRACTICE_LEVELS, DRILL_TIMING, progressLines, hasBot, paceStep } from '../sim/practice.js';

/** @typedef {import('../sim/world.js').World} World */
/** @typedef {import('./text.js').FontName} FontName */

/**
 * The school logo slot (open question 6): one image path and one switch. On since S12d (the owner's call at the CP-F
 * replay): the Hogg Razorbacks shield from the title, made at this size by art/tools/s12d-logo.lua (61×66), so it is
 * drawn 1:1. It is drawn in the right margin under P2's panel, scaled down to fit SIZE if it's bigger. The title
 * screen's shield is separate (assets/title.png, A5). The image loads only when the slot is on, and a missing file
 * just leaves the slot empty.
 */
export const LOGO = { url: 'assets/logo.png', on: true, SIZE: 66 };

/** Each rally reason's callout slice (ui.json): `notUp` is DOUBLE BOUNCE (the owner's wording; two lines, 52 px). */
export const CALLOUTS = { tin: 'callout TIN', out: 'callout OUT', down: 'callout DOWN', notUp: 'callout DOUBLE BOUNCE' };

/** Where things go, in screen px. The front wall is x 210–430, the out-line at y 52 and the service line at y 139. */
const LAYOUT = {
  PANEL_Y: 16,          // the score panels' top
  INFO_Y: 108,          // the "FIRST TO" panel (left) and the logo slot (right)
  INFO_H: 30,
  CALLOUT_Y: 88,        // the middle of a callout on the wall (DOUBLE BOUNCE 62–114, the others 72–104)
  FIRST_TO_Y: 58,       // the top of FIRST TO's first line; the finish goes one line under it
  NOTE_Y: 118,          // the line under a callout ("P1's point", "P1 to serve")
  KEYS_Y: 306,          // the first line of each margin's controls
};

/** The handicap strips under the score panels (S27): their top (just under the 84 px panels), the first line's
 * offset in the strip and the step between lines. */
const MARK_Y = LAYOUT.PANEL_Y + 86;
const MARK = { TOP: 4, ROW: 10 };

/** Sim frames the point flash lasts (S12): the winner's new score lights up white and fades, about 0.4 s. */
export const POINT_FLASH = 24;

/**
 * How bright the point flash is over a side's score: 1 on the frame the point is scored, fading to 0. 0 otherwise.
 * @param {World} w @param {number} side
 */
export function pointFlash(w, side) {
  if (w.phase !== 'point' || w.result?.winner !== side || w.timer >= POINT_FLASH) return 0;
  return 1 - w.timer / POINT_FLASH;
}

/** Each side margin's width beside the floor at the glass (100 px with the S1 camera, 78 with wide or zoom). */
const marginW = () => Math.floor(project(-LINES.SIDE, 0, LINES.BACK).sx);

/**
 * Text centred in a box, the capitals (with their outline and shadow) in its middle.
 * @param {CanvasRenderingContext2D} ctx @param {FontName} font @param {string} str
 * @param {{ x: number, y: number, w: number, h: number }} box
 */
function textIn(ctx, font, str, box) {
  drawText(ctx, font, str, box.x + box.w / 2, box.y + Math.floor((box.h - capsHeight(font)) / 2), 'center');
}

/**
 * A slice centred on a point.
 * @param {CanvasRenderingContext2D} ctx @param {string} name @param {number} cx @param {number} cy
 */
function sliceAt(ctx, name, cx, cy) {
  const s = slice(name);
  if (s) drawSlice(ctx, name, Math.round(cx - s.w / 2), Math.round(cy - s.h / 2));
}

/**
 * A side's name in its panel's header: one line in the large font, or (S19b) two in the small one, split at the last
 * space, when it's wider than the slot ("Mr." over "Alvarado"). White on P1's red header, red on P2's white one.
 * @param {CanvasRenderingContext2D} ctx @param {0 | 1} side @param {string} name
 * @param {{ x: number, y: number, w: number, h: number }} box
 */
function panelName(ctx, side, name, box) {
  const lines = textWidth('large-white', name) > box.w ? nameLines(name) : null;
  if (!lines) { textIn(ctx, side === 0 ? 'large-white' : 'large-red', name, box); return; }
  const font = side === 0 ? 'small' : 'small-red', gap = lineHeight(font);
  const top = box.y + Math.floor((box.h - gap - capsHeight(font)) / 2);
  lines.forEach((l, i) => drawText(ctx, font, l, box.x + box.w / 2, top + i * gap, 'center'));
}

/**
 * One side's score panel with its top-left at x, y: the name in the header, the score, and the serve tag if serving.
 * Without the UI sheet the text is still drawn, in the same places.
 * @param {CanvasRenderingContext2D} ctx @param {World} w @param {0 | 1} side @param {number} x @param {number} y
 * @param {string} name
 */
function scorePanel(ctx, w, side, x, y, name) {
  const key = `score panel p${side + 1}`;
  const panel = slice(key) ?? { x: 0, y: 0, w: 66, h: 84 };
  /** A sub-slice moved to the panel's place on screen. @param {string} part @param {number} dy @param {number} h */
  const part = (part, dy, h) => {
    const s = slice(`${key} ${part}`) ?? { x: panel.x + 2, y: panel.y + dy, w: panel.w - 4, h };
    return { x: x + s.x - panel.x, y: y + s.y - panel.y, w: s.w, h: s.h };
  };
  drawSlice(ctx, key, x, y);
  panelName(ctx, side, name, part('name', 2, 20));
  const score = part('score', 24, 42);
  textIn(ctx, 'huge-white', String(w.match.scores[side]), score);
  const f = pointFlash(w, side);
  if (f > 0) {                                  // one white flash over the new score, fading out (not a blink)
    ctx.fillStyle = `rgba(255, 255, 255, ${(0.8 * f).toFixed(3)})`;
    ctx.fillRect(score.x, score.y, score.w, score.h);
  }
  if (w.match.server === side && w.match.winner === null) {
    const s = part('serve', 68, 14);
    sliceAt(ctx, 'serve', s.x + s.w / 2, s.y + s.h / 2);
  }
}

/**
 * A callout slice centred on the front wall (its word if the UI sheet is missing).
 * @param {CanvasRenderingContext2D} ctx @param {string} key  e.g. 'callout POINT'
 */
function callout(ctx, key) {
  const cx = WIDTH / 2;
  if (slice(key)) sliceAt(ctx, key, cx, LAYOUT.CALLOUT_Y);
  else drawText(ctx, 'huge-red', key.replace('callout ', ''), cx, LAYOUT.CALLOUT_Y - 14, 'center');
}

/**
 * FIRST TO and the new finish, big and red like the callouts, in the bitmap font. FIRST TO 12 is 234 px in the huge
 * font, wider than the wall's 220, so the number goes on a line of its own under it.
 * @param {CanvasRenderingContext2D} ctx @param {number} finish
 */
function firstTo(ctx, finish) {
  const cx = WIDTH / 2, y = LAYOUT.FIRST_TO_Y;
  drawText(ctx, 'huge-red', 'FIRST TO', cx, y, 'center');
  drawText(ctx, 'huge-red', String(finish), cx, y + capsHeight('huge-red') + 8, 'center');
}

/** The image in the logo slot, once loaded (null: none, or not loaded). @type {HTMLImageElement | null} */
let logo = null;

/** Load the logo if the slot is on. @param {boolean} on  LOGO.on, or ?logo=on */
export function loadLogo(on) {
  if (!on) return;
  const img = new Image();
  img.onload = () => { logo = img; };
  img.onerror = () => console.warn(`Hogg Squash: the logo slot is on but ${LOGO.url} did not load.`);
  img.src = LOGO.url;
}

/**
 * Each margin's controls, at its foot: the keys for a human, the level for the CPU.
 * @typedef {{ keys: string[][], level: number }} HelpInfo  keys: each side's lines (P1 first)
 */

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {World} w
 * @param {{ help: HelpInfo, footer: string, slow: number, names: string[], marks?: string[][] }} opts
 *   footer: one line under the court (pause and controller hints); slow: the ?slow factor (1: normal speed); names:
 *   each side's name (P1 first); marks: each side's handicap lines (S27: "STATS –2", "GAVE 2 PTS"; none: no handicap),
 *   drawn on a dark strip under its score panel, with the FIRST TO panel and the logo moved down under the strips
 */
export function drawHud(ctx, w, opts) {
  const m = w.match;

  // side margins: P1 left, P2 right
  const margin = marginW(), px = Math.round(margin / 2 - 33);
  scorePanel(ctx, w, 0, px, LAYOUT.PANEL_Y, opts.names[0]);
  scorePanel(ctx, w, 1, WIDTH - px - 66, LAYOUT.PANEL_Y, opts.names[1]);
  const marks = opts.marks ?? [[], []], most = Math.max(marks[0]?.length ?? 0, marks[1]?.length ?? 0);
  const infoY = most ? MARK_Y + MARK.TOP + most * MARK.ROW + 4 : LAYOUT.INFO_Y;
  [0, 1].forEach(side => {                              // the handicaps (S27), each on a strip under its panel
    const lines = marks[side] ?? [];
    if (!lines.length) return;
    drawPanel(ctx, 'panel dark', side === 0 ? px : WIDTH - px - 66, MARK_Y, 66, MARK.TOP + lines.length * MARK.ROW);
    lines.forEach((l, i) => drawText(ctx, side === 0 ? 'small-red' : 'small', l, side === 0 ? margin / 2 : WIDTH - margin / 2,
      MARK_Y + MARK.TOP - 1 + i * MARK.ROW, 'center'));
  });
  drawPanel(ctx, 'panel dark', px, infoY, 66, LAYOUT.INFO_H);
  drawText(ctx, 'small', `FIRST TO ${m.target}`, margin / 2, infoY + 7, 'center');
  drawText(ctx, 'small-grey', 'WIN BY 2', margin / 2, infoY + 17, 'center');
  if (logo) {
    const k = Math.min(1, LOGO.SIZE / logo.width, LOGO.SIZE / logo.height);
    const lw = Math.round(logo.width * k), lh = Math.round(logo.height * k);
    ctx.imageSmoothingEnabled = k < 1;                  // a big file is shrunk smoothly; one made to size stays 1:1
    ctx.drawImage(logo, Math.round(WIDTH - margin / 2 - lw / 2), infoY, lw, lh);
    ctx.imageSmoothingEnabled = false;
  }
  for (const side of [0, 1]) {
    const cx = side === 0 ? margin / 2 : WIDTH - margin / 2;
    const lines = w.cpu[side] ? ['CPU', `level ${opts.help.level}`] : opts.help.keys[side];
    lines.forEach((l, i) => drawText(ctx, i === 0 ? 'small' : 'small-grey', l, cx, LAYOUT.KEYS_Y + i * 11, 'center'));
  }
  drawText(ctx, 'small-grey', opts.footer, WIDTH / 2, HEIGHT - lineHeight('small') - 1, 'center');
  // bottom-left: the bottom-right corner holds the version (main.js)
  if (opts.slow > 1) drawText(ctx, 'small-red', `SLOW x${opts.slow}`, 4, HEIGHT - lineHeight('small') - 1);

  // front wall
  const cx = WIDTH / 2;
  if (w.phase === 'point' && w.result) {
    if (w.timer < TIMING.CALLOUT) {
      callout(ctx, CALLOUTS[w.result.reason]);
      drawText(ctx, 'small-dark', `${opts.names[w.result.winner]}'s point`, cx, LAYOUT.NOTE_Y, 'center');
    } else if (w.timer >= TIMING.CALLOUT + TIMING.POINT) {
      firstTo(ctx, winningScore(m));
    } else {
      callout(ctx, 'callout POINT');
      drawText(ctx, 'large-red', `${m.scores[0]} – ${m.scores[1]}`, cx, LAYOUT.NOTE_Y - 4, 'center');
    }
  } else if (w.phase === 'over' && m.winner !== null) {
    callout(ctx, 'callout GAME');               // the result screen (js/ui/result.js) says who won
  } else if (w.phase === 'serve') {
    drawText(ctx, 'small-dark', `${opts.names[m.server]} to serve`, cx, LAYOUT.NOTE_Y, 'center');
  }

}

// --- Practice Mode's drills (S24) ---------------------------------------------------------------------------------

/** The serve drill's target box: a red frame and wash on the floor. */
const TARGET = { fill: 'rgba(200, 16, 46, 0.28)', line: '#c8102e' };

/**
 * The serve drill's target box on the floor (drawn before the players, so they stand on it).
 * @param {CanvasRenderingContext2D} ctx @param {{ xMin: number, xMax: number, zMin: number, zMax: number }} t
 */
export function drawServeTarget(ctx, t) {
  const pts = [[t.xMin, t.zMin], [t.xMax, t.zMin], [t.xMax, t.zMax], [t.xMin, t.zMax]].map(([x, z]) => project(x, 0, z));
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.sx, p.sy) : ctx.moveTo(p.sx, p.sy)));
  ctx.closePath();
  ctx.fillStyle = TARGET.fill;
  ctx.fill();
  ctx.strokeStyle = TARGET.line;
  ctx.lineWidth = 1;
  ctx.stroke();
}

/** The drill HUD's wording. */
export const DRILL_TEXT = { ready: 'GET READY', serve: 'Serve into the red box', passed: 'PASSED!', misses: 'MISSED',
  practice: 'PRACTICE', feeder: 'BALL FEEDER', bot: 'CPU', receive: 'Return the serve', rally: 'Keep the rally going',
  rallies: 'RALLIES' };

/** How much faster a Pressure run's feeds are now, under the feeder's pace (S28b). @param {number} n */
export const fasterLine = n => `FASTER +${n}`;

/** The line under a drill's name on the wall before it starts (S24, S25). @param {import('../sim/practice.js').Challenge} ch */
export const drillIntro = ch => (ch.kind === 'serve' ? DRILL_TEXT.serve : ch.kind === 'receive' ? DRILL_TEXT.receive
  : ch.kind === 'rally' ? DRILL_TEXT.rally : DRILL_TEXT.ready);

/**
 * A drill's HUD: the challenge's name and count (left margin, where P1's score goes in a match), the practice level
 * (right), each ball's verdict on the wall for a moment (TIN, OUT and DOWN as the match's callouts), PASSED! at the end.
 * @param {CanvasRenderingContext2D} ctx @param {import('../sim/practice.js').DrillWorld} w
 * @param {{ keys: string[], footer: string, slow: number, difficulty?: string }} opts  keys: P1's control lines;
 *   difficulty: Practice Mode's difficulty when it isn't NORMAL (S27), under the practice level
 */
export function drawDrillHud(ctx, w, opts) {
  const d = w.drill, ch = d.ch, margin = marginW(), lx = margin / 2, rx = WIDTH - margin / 2;
  const px = Math.round(lx - 36), top = LAYOUT.PANEL_Y;
  const lines = progressLines(ch.goal, d.counts);
  const name = textWidth('small', ch.name) <= 64 ? [ch.name] : nameLines(ch.name) ?? [ch.name];
  const y0 = top + 9 + name.length * 11;                  // the counts' first line
  drawPanel(ctx, 'panel dark', px, top, 72, y0 - top + lines.length * 34 + 16);
  name.forEach((l, i) => drawText(ctx, 'small-red', l, lx, top + 6 + i * 11, 'center'));
  lines.forEach((l, i) => {
    const cut = l.lastIndexOf(' '), y = y0 + i * 34;
    drawText(ctx, 'small-grey', l.slice(0, cut), lx, y, 'center');
    drawText(ctx, 'large-white', l.slice(cut + 1), lx, y + 11, 'center');
  });
  const lost = ch.goal.type === 'rally' ? DRILL_TEXT.rallies : DRILL_TEXT.misses;   // a long rally counts rallies, not misses
  drawText(ctx, 'small-grey', `${lost} ${d.misses}`, lx, y0 + lines.length * 34 + 2, 'center');

  drawPanel(ctx, 'panel dark', Math.round(rx - 36), top, 72, opts.difficulty ? 40 : 30);
  drawText(ctx, 'small', DRILL_TEXT.practice, rx, top + 7, 'center');
  drawText(ctx, 'small-grey', PRACTICE_LEVELS[ch.level], rx, top + 17, 'center');
  if (opts.difficulty) drawText(ctx, 'small-red', opts.difficulty, rx, top + 27, 'center');
  opts.keys.forEach((l, i) => drawText(ctx, i === 0 ? 'small' : 'small-grey', l, lx, LAYOUT.KEYS_Y + i * 11, 'center'));
  const bot = hasBot(ch);                                 // where the CPU's level goes: the feeder, or the bot (S25)
  drawText(ctx, 'small', bot ? DRILL_TEXT.bot : DRILL_TEXT.feeder, rx, LAYOUT.KEYS_Y, 'center');
  drawText(ctx, 'small-grey', bot ? `level ${ch.pace}` : `level ${ch.pace} pace`, rx, LAYOUT.KEYS_Y + 11, 'center');
  const faster = paceStep(d);                             // S28b: a Pressure run speeding up
  if (faster) drawText(ctx, 'small-red', fasterLine(faster), rx, LAYOUT.KEYS_Y + 22, 'center');
  drawText(ctx, 'small-grey', opts.footer, WIDTH / 2, HEIGHT - lineHeight('small') - 1, 'center');
  if (opts.slow > 1) drawText(ctx, 'small-red', `SLOW x${opts.slow}`, 4, HEIGHT - lineHeight('small') - 1);

  // the front wall
  const cx = WIDTH / 2;
  if (d.phase === 'done') {
    drawText(ctx, 'huge-red', DRILL_TEXT.passed, cx, LAYOUT.CALLOUT_Y - 14, 'center');
    drawText(ctx, 'small-dark', ch.pass, cx, LAYOUT.NOTE_Y, 'center');
    return;
  }
  if (w.frame - d.msgAt < DRILL_TIMING.MESSAGE && d.msg) {
    const key = { TIN: CALLOUTS.tin, OUT: CALLOUTS.out, DOWN: CALLOUTS.down }[d.msg];
    if (key) callout(ctx, key);
    else drawText(ctx, d.good ? 'large-red' : 'large-white', d.msg, cx, LAYOUT.CALLOUT_Y - 8, 'center');
    return;
  }
  if (d.n === 0 && (bot ? d.phase === 'wait' : d.phase !== 'feed' && !d.struck)) {
    drawText(ctx, 'large-red', ch.name, cx, LAYOUT.CALLOUT_Y - 20, 'center');
    drawText(ctx, 'small-dark', drillIntro(ch), cx, LAYOUT.CALLOUT_Y + 6, 'center');
  } else if (ch.kind === 'serve' && d.phase === 'serve' && w.phase === 'serve') {
    drawText(ctx, 'small-dark', DRILL_TEXT.serve, cx, LAYOUT.NOTE_Y, 'center');
  }
}
