// @ts-check
// The characters screen's layout (S19): where each card goes, in one row or two, and the moves between the rows.
// Kept apart from select.js's drawing so screens.js (no drawing) can use it for up / down.
import { WIDTH } from '../engine/screen.js';
import { nameLines } from '../render/roster.js';

/**
 * The panel, each side's big figure (centre x, feet y) and its "?" panel's size, and the cards (spacing, feet y, size;
 * one centred row up to ROW_MAX cards, the "?" card last). With more there are two rows, their tops at TOPS2 (S19):
 * the same card size, 3 px between a row's bottom and the next row's P1 / P2 labels. Since S23 a card is BARS px taller
 * for its stat bars (statbars.js), their top BARS_DY under the feet, and the one row starts 12 px higher (its bottom
 * above the big figures' names); the two rows start at 56 and 184, so the second ends above the note (NOTE_Y). Each
 * side's big bars, with their words, start STATS_DY under the big figure's feet, under its lines.
 */
export const SELECT_LAYOUT = {
  x: 16, y: 6, w: 608, h: 348,
  SIDES: [104, 536], FEET: 196, RANDOM_W: 64, RANDOM_H: 96,
  CARD_STEP: 64, CARD_W: 60, CARD_TOP: 80, CARD_FEET: 164, CARD_H: 72,
  ROW_MAX: 5, TOPS2: [56, 184], BARS: 13, BARS_DY: 18, NOTE_Y: 310, STATS_DY: 56,
};

/**
 * Where card i of `count` goes: its centre x, its box (left, top, w, h), its figure's feet y and height, and its row
 * (0 or 1). Up to ROW_MAX cards: one row, as S18b drew it. More: two rows, the first full (ROW_MAX cards; past
 * 2 × ROW_MAX, half of them rounded up, narrower so the row stays as wide) and the second centred under it.
 * @param {number} i @param {number} count
 * @returns {{ x: number, left: number, top: number, w: number, h: number, feet: number, figure: number, row: number }}
 */
export function cardRect(i, count) {
  const L = SELECT_LAYOUT, h = L.CARD_FEET + 20 + L.BARS - L.CARD_TOP;
  const cols = count <= L.ROW_MAX ? count : Math.max(L.ROW_MAX, Math.ceil(count / 2));
  const step = Math.min(L.CARD_STEP, Math.floor(L.CARD_STEP * L.ROW_MAX / cols));
  const w = step - (L.CARD_STEP - L.CARD_W), row = i < cols ? 0 : 1;
  const inRow = row ? count - cols : Math.min(cols, count), j = row ? i - cols : i;
  const x = WIDTH / 2 + (j - (inRow - 1) / 2) * step;
  const top = count <= L.ROW_MAX ? L.CARD_TOP : L.TOPS2[row], feet = top + L.CARD_FEET - L.CARD_TOP;
  return { x, left: x - w / 2, top, w, h, feet, figure: Math.round(L.CARD_H * w / L.CARD_W), row };
}

/** A picked card's frame (3 px; a chosen one's is 2). */
export const CARD_FRAME = 3;

/**
 * A card's name label under its figure (S19b): one line at feet + 6, or, when the name is wider than inside a picked
 * card's frame (w − 2 × CARD_FRAME), two lines split at its last space ("Mr." over "Alvarado") at feet + 2 and
 * feet + 10 (1 px between the 7 px capitals), so they end at feet + 16, inside a picked card's frame (the card ends
 * at feet + 20 and the frame is drawn inside it). `top` is where the first line starts, relative to the feet: in a
 * mirror match P2's inner frame stops 1 px above it.
 * @param {string} name @param {number} w  the card's width
 * @param {(font: 'small', str: string) => number} measure  text width in px
 * @returns {{ lines: string[], dy: number[], top: number }}
 */
export function cardName(name, w, measure) {
  const lines = measure('small', name) > w - 2 * CARD_FRAME ? nameLines(name) : null;
  return lines ? { lines, dy: [2, 10], top: 2 } : { lines: [name], dy: [6], top: 6 };
}

/** Card i's centre x among `count` cards. @param {number} i @param {number} count */
export const cardX = (i, count) => cardRect(i, count).x;

/**
 * Up / down from card i of `count`: the nearest card in the other row (the left one of two as near), or null when
 * there's no row that way (one row; up from the top row, down from the bottom one).
 * @param {number} i @param {number} count @param {'up' | 'down'} dir @returns {number | null}
 */
export function cardBelow(i, count, dir) {
  const row = cardRect(i, count).row + (dir === 'down' ? 1 : -1), x = cardRect(i, count).x;
  let best = null, gap = Infinity;
  for (let k = 0; k < count; k++) {
    const c = cardRect(k, count);
    if (c.row === row && Math.abs(c.x - x) < gap) [best, gap] = [k, Math.abs(c.x - x)];
  }
  return best;
}

