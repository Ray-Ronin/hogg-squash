// @ts-check
// The result screen: the match as it ended (the HUD has GAME on the front wall, and the scores in the margins), with a
// dark panel over the floor saying who won by how much ("RONIN WINS 9–5": the winner's name as the HUD shows it, in
// capitals), and Rematch (the same settings and characters) or Menu; in a tournament, Back to the bracket. After a
// Practice Mode challenge (S24): PASSED! (or NOT YET after a lost game) with the challenge's own message, a note when
// it's the first tick or moved your practice level up, and Next challenge / Try again / Back to practice. After FIND
// YOUR LEVEL (S26): YOUR LEVEL and the practice level it placed you on, the score, and the challenge to try first and
// why (practiceLines).
import { WIDTH } from '../engine/screen.js';
import { drawText, textWidth } from '../render/text.js';
import { drawPanel } from '../render/ui.js';
import { drawList, BAR } from './menu.js';
import { resultItems } from './screens.js';
import { PRACTICE_LEVELS } from '../sim/practice.js';

export const RESULT_HINT = 'Up / down: choose     Enter or A: OK';
/** …while the touch controls show. */
export const RESULT_TOUCH_HINT = 'Tap one to choose it';
/** …in a tournament (one item). */
export const RESULT_TOUR_HINT = 'Enter or A: OK';

/**
 * The panel's heading: who won and the final score, winner's first ("RONIN WINS 9–5", or "P1 WINS 9–5").
 * @param {import('../sim/world.js').World} w
 * @param {string[]} names  each side's name, as the HUD shows them (roster.js, sideNames)
 */
export function resultLine(w, names) {
  const m = w.match;
  if (m.winner === null) return '';
  return `${names[m.winner].toUpperCase()} WINS ${m.scores[m.winner]}–${m.scores[1 - m.winner]}`;
}

/** The small line under it: the match that was played. @param {import('./screens.js').Settings} s */
export const matchLine = s => (s.players === 1 ? `1 PLAYER, LEVEL ${s.level}, FIRST TO ${s.target}` : `2 PLAYERS, FIRST TO ${s.target}`);

/**
 * …in a tournament: the round and length.
 * @param {NonNullable<import('./screens.js').TourUi['last']>} last
 */
export const tourLine = last => `TOURNAMENT, ${last.info.name}, FIRST TO ${last.info.length}`;

/** The practice result's wording. */
export const PRACTICE_RESULT_TEXT = { passed: 'PASSED!', notYet: 'NOT YET', ticked: 'Ticked on the practice list',
  up: 'Your practice level is now ', yours: 'YOUR LEVEL: ', won: 'You won ', lostGame: 'You lost ',
  tryFirst: 'Try this first: ', none: 'You lost no points: try the hardest one' };

/** Why FIND YOUR LEVEL suggests its challenge: the kind of point you lost most. */
export const FIND_WHY = { deep: 'You lost most points to deep balls', drops: 'You lost most points to drop shots',
  tin: 'You hit most of your lost points into the tin', out: 'You hit most of your lost points out' };

/**
 * After a challenge: the heading, and the small lines under it.
 * @param {NonNullable<import('./screens.js').PracticeUi['last']>} last
 * @param {import('../sim/world.js').World} w @param {string[]} names
 * @returns {{ head: string, lines: string[] }}
 */
export function practiceLines(last, w, names) {
  const T = PRACTICE_RESULT_TEXT, ch = last.ch, f = last.find;
  if (f) {
    const [a, b] = f.scores;
    return { head: T.yours + PRACTICE_LEVELS[f.level], lines: [`${a > b ? T.won : T.lostGame}${a}–${b}`,
      f.kind ? FIND_WHY[f.kind] : T.none, T.tryFirst + f.suggest.name] };
  }
  if (!last.passed) return { head: `${T.notYet}: ${ch.name}`, lines: [resultLine(w, names)].filter(Boolean) };
  const lines = [ch.pass];
  if (last.up !== null) lines.push(T.up + PRACTICE_LEVELS[last.up]);
  else if (last.first) lines.push(T.ticked);
  return { head: `${T.passed} ${ch.name}`, lines };
}

/**
 * @param {CanvasRenderingContext2D} ctx @param {import('./screens.js').Ui} ui
 * @param {import('../sim/world.js').World} world
 * @param {string[]} names  each side's name
 */
export function drawResult(ctx, ui, world, names) {
  const items = resultItems(ui), last = ui.tour.match ? ui.tour.last : null, pl = ui.practice.ch ? ui.practice.last : null;
  const { head, lines } = pl ? practiceLines(pl, world, names)
    : { head: resultLine(world, names), lines: [last ? tourLine(last) : matchLine(ui.settings)] };
  const cx = WIDTH / 2, y = 168 - (lines.length - 1) * 12;
  const w = Math.max(textWidth('large-white', head), textWidth('small', RESULT_HINT),
    ...lines.map(l => textWidth('small-grey', l)), ...items.map(it => textWidth('large-white', it) + 2 * BAR.PAD)) + 48;
  const listY = y + 32 + lines.length * 12, h = listY - y + items.length * BAR.ROW + 22;
  drawPanel(ctx, 'panel dark', Math.round(cx - w / 2), y, w, h);
  drawText(ctx, pl?.passed ? 'large-red' : 'large-white', head, cx, y + 8, 'center');
  lines.forEach((l, i) => drawText(ctx, i === 0 && pl?.passed ? 'small' : 'small-grey', l, cx, y + 30 + i * 12, 'center'));
  drawList(ctx, items, ui.sel, cx, listY, { font: 'large-white', center: true });
  drawText(ctx, 'small-grey', ui.touch ? RESULT_TOUCH_HINT : last ? RESULT_TOUR_HINT : RESULT_HINT, cx, y + h - 16, 'center');
}
