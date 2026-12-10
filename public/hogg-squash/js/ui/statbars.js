// @ts-check
// The stat bars (S23; docs/plan-v4.md, L4's look): each character's speed, reach and power as three bars of 10 pips,
// filled up to the stat. Two sizes: small ones on every card of the characters screen (no words: a 60 px card has no
// room for them beside 10 pips), and big ones with SPEED / REACH / POWER beside them, for each side's choice on the
// characters screen and the selected slot on the tournament's. The "?" (random) choice has none.
// The pips are worked out apart from the drawing (statPips), so the tests can check the values drawn.
import { STAT_NAMES, STAT_MAX } from '../sim/stats.js';
import { drawText } from '../render/text.js';

/** The bars' words, in the order of STAT_NAMES. */
export const STAT_LABELS = ['SPEED', 'REACH', 'POWER'];

/** The pips' colours: a filled one (white, or the side's red on the big bars) and an empty one. */
export const PIP_COLOURS = { on: '#f4f4f0', red: '#e8202a', off: '#5a5962' };

/**
 * The two sizes: each pip's width and height, the gap after it, the step between the bars, and (big only) the room for
 * the words and the gap after them. Small: 10 × 4 px, 3 bars in 11 px. Big: 10 × 5 px beside the 29 px words, 82 px
 * across, a bar every 10 px (the small font is 9 px tall).
 */
export const BAR_SIZES = {
  small: { pip: 3, h: 3, gap: 1, step: 4, label: 0, labelGap: 0 },
  big: { pip: 4, h: 5, gap: 1, step: 10, label: 29, labelGap: 4 },
};

/** How tall three bars of a size are. @param {'small' | 'big'} size */
export const barsHeight = size => 2 * BAR_SIZES[size].step + (size === 'big' ? 9 : BAR_SIZES[size].h);

/**
 * Every pip of a character's three bars, centred on x with the first bar's top at y: where it goes and whether it's
 * filled (pip k of a bar is filled while k < the stat). A narrow card (past ten cards) gets narrower pips, 1 px at least.
 * @param {import('../sim/stats.js').Stats} stats @param {number} x @param {number} y @param {'small' | 'big'} size
 * @param {number} [maxW]  the most room across (small bars)
 * @returns {{ stat: number, k: number, x: number, y: number, w: number, h: number, on: boolean }[]}
 */
export function statPips(stats, x, y, size, maxW = Infinity) {
  const S = BAR_SIZES[size];
  const pip = Math.max(1, Math.min(S.pip, Math.floor((maxW - S.label - S.labelGap) / STAT_MAX) - S.gap));
  const across = S.label + S.labelGap + STAT_MAX * (pip + S.gap) - S.gap, left = Math.round(x - across / 2);
  const top = (/** @type {number} */ i) => y + i * S.step + (size === 'big' ? 2 : 0);   // the big pips sit mid-word
  return STAT_NAMES.flatMap((name, i) => Array.from({ length: STAT_MAX }, (_, k) => ({
    stat: i, k, x: left + S.label + S.labelGap + k * (pip + S.gap), y: top(i), w: pip, h: S.h, on: k < stats[name] })));
}

/**
 * Draw a character's three bars (the big ones with their words), centred on x, the first bar's top at y.
 * @param {CanvasRenderingContext2D} ctx @param {import('../sim/stats.js').Stats} stats @param {number} x @param {number} y
 * @param {'small' | 'big'} size @param {{ maxW?: number, red?: boolean }} [o]  red: the big bars' filled pips in P1's red
 */
export function drawStatBars(ctx, stats, x, y, size, o = {}) {
  const pips = statPips(stats, x, y, size, o.maxW);
  for (const p of pips) {
    ctx.fillStyle = p.on ? (o.red ? PIP_COLOURS.red : PIP_COLOURS.on) : PIP_COLOURS.off;
    ctx.fillRect(p.x, p.y, p.w, p.h);
  }
  if (size === 'big') {
    const S = BAR_SIZES.big, left = pips[0].x - S.labelGap - S.label;
    STAT_LABELS.forEach((l, i) => drawText(ctx, 'small-grey', l, left, y + i * S.step));
  }
}
