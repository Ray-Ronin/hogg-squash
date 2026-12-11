// @ts-check
// The feedback endpoint (S28), used by the Worker script (src/worker.js): POST FEEDBACK_PATH with JSON
// { category, version, message } saves one message in the D1 database (table feedback, migrations/0001_feedback.sql).
// Nothing about the sender is stored but the name they choose to type (optional, 2.28.2); their address only keys
// the rate limit. (Its own module because a Worker's
// main module may export only handlers.)
import { checkFeedback } from '../public/hogg-squash/js/feedback.js';

/** @typedef {import('../public/hogg-squash/js/feedback.js').FeedbackEntry} FeedbackEntry */

/** The whole site may take this many messages in a day (a backstop if the per-visitor limit is got round). */
export const DAILY_CAP = 500;
/** The biggest body read, in bytes (500 characters of message, even all emoji, fit easily). */
export const MAX_BODY = 4096;

/**
 * The parts of Cloudflare's bindings used here (no workers-types package: nothing is installed).
 * @typedef {{ bind: (...values: unknown[]) => D1Statement, run: () => Promise<unknown>,
 *   first: (column?: string) => Promise<unknown> }} D1Statement
 * @typedef {object} Env
 * @property {{ prepare: (sql: string) => D1Statement }} FEEDBACK_DB
 * @property {{ limit: (o: { key: string }) => Promise<{ success: boolean }> }} [FEEDBACK_LIMIT]
 * @property {{ fetch: (request: Request) => Promise<Response> }} [ASSETS]
 */

/** @param {number} status @param {object} body */
const json = (status, body) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

/**
 * Save one message, or say why not.
 * @param {Request} request @param {Env} env @returns {Promise<Response>}
 */
export async function handleFeedback(request, env) {
  if (request.method !== 'POST') return json(405, { ok: false, error: 'POST only' });
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return json(403, { ok: false, error: 'other site' });
  const size = Number(request.headers.get('content-length') ?? 0);
  if (size > MAX_BODY) return json(413, { ok: false, error: 'too big' });

  const text = await request.text();
  if (text.length > MAX_BODY) return json(413, { ok: false, error: 'too big' });
  let body;
  try { body = JSON.parse(text); } catch { return json(400, { ok: false, error: 'not JSON' }); }
  const checked = checkFeedback(body);
  if ('error' in checked) return json(400, { ok: false, error: checked.error });

  if (env.FEEDBACK_LIMIT) {
    const key = request.headers.get('cf-connecting-ip') ?? 'unknown';
    const { success } = await env.FEEDBACK_LIMIT.limit({ key });
    if (!success) return json(429, { ok: false, error: 'too many' });
  }
  const today = Number(await env.FEEDBACK_DB
    .prepare("SELECT COUNT(*) AS n FROM feedback WHERE created > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-1 day')")
    .first('n'));
  if (today >= DAILY_CAP) return json(503, { ok: false, error: 'full for today' });

  const { category, version, message, name } = /** @type {{ entry: FeedbackEntry }} */ (checked).entry;
  await env.FEEDBACK_DB.prepare('INSERT INTO feedback (category, version, message, name) VALUES (?, ?, ?, ?)')
    .bind(category, version, message, name).run();
  return json(201, { ok: true });
}
