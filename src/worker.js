// @ts-check
// The site's Worker script (S28). wrangler.jsonc sends only FEEDBACK_PATH here (run_worker_first); every other request
// is served from public/ by the static assets, as before S28 (the ASSETS fallback below is only a safety net).
// Read the messages in the Cloudflare dashboard (D1, hogg-squash-feedback) or with
//   npx wrangler d1 execute hogg-squash-feedback --remote --command "SELECT * FROM feedback ORDER BY created DESC"
// Only the default export is allowed here (the runtime refuses other exports): the endpoint is in src/feedback.js.
import { FEEDBACK_PATH } from '../public/hogg-squash/js/feedback.js';
import { handleFeedback } from './feedback.js';

export default {
  /** @param {Request} request @param {import('./feedback.js').Env} env */
  async fetch(request, env) {
    if (new URL(request.url).pathname === FEEDBACK_PATH) return handleFeedback(request, env);
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
  },
};
