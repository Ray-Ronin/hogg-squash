// @ts-check
// FEEDBACK (S28): the rules both the game's box (js/ui/feedback.js) and the site's Worker (src/worker.js) use, so
// they can't disagree: the categories, the longest message, where it is sent, and the check of what is sent.
// Plain data only: no DOM here, so the Worker can import it.

/** The categories a player picks from first (the owner's call: something for everything). */
export const FEEDBACK_CATEGORIES = Object.freeze(['BUG', 'IDEA', 'TOO HARD', 'TOO EASY', 'CHARACTERS', 'CONTROLS',
  'PRACTICE MODE', 'TOURNAMENT', 'SOUND', 'HOW IT LOOKS', 'I LIKE IT!', 'OTHER']);
/** The longest message, in characters (the owner's call). */
export const FEEDBACK_MAX = 500;
/** The longest name, in characters (2.28.2: an optional name, the owner's call). */
export const FEEDBACK_NAME_MAX = 40;
/** Where the game posts it (the Worker runs only for this path). */
export const FEEDBACK_PATH = '/hogg-squash/feedback';

/** @typedef {{ category: string, version: string, message: string, name: string }} FeedbackEntry  name: '' if none */

/**
 * Check what was sent, and tidy it: a known category, a message of 1 to FEEDBACK_MAX characters once trimmed (counted
 * in characters, not UTF-16 units, so an emoji is one), a short version string, and an optional name of up to
 * FEEDBACK_NAME_MAX characters once trimmed (missing or blank: '').
 * @param {unknown} body  the parsed JSON
 * @returns {{ ok: true, entry: FeedbackEntry } | { ok: false, error: string }}
 */
export function checkFeedback(body) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'not an object' };
  const { category, version, message, name = '' } = /** @type {Record<string, unknown>} */ (body);
  if (typeof category !== 'string' || !FEEDBACK_CATEGORIES.includes(category)) return { ok: false, error: 'category' };
  if (typeof message !== 'string') return { ok: false, error: 'message' };
  const text = message.trim();
  const length = [...text].length;
  if (length < 1) return { ok: false, error: 'empty' };
  if (length > FEEDBACK_MAX) return { ok: false, error: 'too long' };
  if (typeof version !== 'string' || !/^\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(version)) return { ok: false, error: 'version' };
  if (typeof name !== 'string' || [...name.trim()].length > FEEDBACK_NAME_MAX) return { ok: false, error: 'name' };
  return { ok: true, entry: { category, version, message: text, name: name.trim() } };
}

/** How many characters a message has, as the counter and the check count them. @param {string} text */
export const feedbackLength = text => [...text.trim()].length;
