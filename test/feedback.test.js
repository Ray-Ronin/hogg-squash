// SEND FEEDBACK (S28): the shared check, the site's Worker with a fake D1 and rate limiter, the box's sending, the
// options row and the screens' flow, the keyboard leaving form fields alone, and the options' words in the font
// (node:test, run by npm test).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { checkFeedback, feedbackLength, FEEDBACK_CATEGORIES, FEEDBACK_MAX, FEEDBACK_PATH }
  from '../public/hogg-squash/js/feedback.js';
import worker from '../src/worker.js';
import { handleFeedback, DAILY_CAP } from '../src/feedback.js';
import { sendFeedback, sendBlocker, FEEDBACK_TEXT } from '../public/hogg-squash/js/ui/feedback.js';
import { makeUi, navigate, tap, closeFeedback, OPTION_ITEMS, KEY_CELLS, FEEDBACK_SEL, optionLabels }
  from '../public/hogg-squash/js/ui/screens.js';
import { OPTIONS_LAYOUT, BUTTON_ROW, FEEDBACK_NOTE, OPTIONS_HINT } from '../public/hogg-squash/js/ui/options.js';
import { ACTIONS } from '../public/hogg-squash/js/input/keymap.js';
import { BAR } from '../public/hogg-squash/js/ui/menu.js';
import { typing, createKeyboard } from '../public/hogg-squash/js/input/keyboard.js';
import { parseFonts, glyphFor, measureWith } from '../public/hogg-squash/js/render/text.js';

const good = { category: 'BUG', version: '2.28.0', message: '  The ball went through the wall  ' };

test('the check: a known category, 1–500 characters once trimmed, a version', () => {
  const r = checkFeedback(good);
  assert.ok(r.ok);
  assert.deepEqual(/** @type {any} */ (r).entry, { category: 'BUG', version: '2.28.0', message: 'The ball went through the wall' });
  for (const c of FEEDBACK_CATEGORIES) assert.ok(checkFeedback({ ...good, category: c }).ok, c);
  assert.equal(FEEDBACK_CATEGORIES.length, 12);
  assert.equal(FEEDBACK_MAX, 500);
  const bad = [null, 'text', { ...good, category: 'bug' }, { ...good, category: 'SPAM' }, { ...good, message: '   ' },
    { ...good, message: 5 }, { ...good, message: 'x'.repeat(501) }, { ...good, version: 'v2' }, { ...good, version: undefined }];
  for (const b of bad) assert.equal(checkFeedback(b).ok, false, JSON.stringify(b));
  assert.ok(checkFeedback({ ...good, message: 'x'.repeat(500) }).ok, '500 is allowed');
  assert.ok(checkFeedback({ ...good, message: '😀'.repeat(500) }).ok, 'an emoji counts as one character');
  assert.equal(feedbackLength('  ab😀 '), 3);
});

/** A fake D1 database and rate limiter that remember what happened. */
function fakeEnv({ today = 0, allowed = true } = {}) {
  const rows = [], sql = [];
  const env = {
    FEEDBACK_DB: {
      prepare(q) {
        sql.push(q);
        const st = { values: [], bind(...v) { st.values = v; return st; },
          async run() { rows.push(st.values); return {}; }, async first() { return today; } };
        return st;
      },
    },
    FEEDBACK_LIMIT: { keys: [], async limit({ key }) { this.keys.push(key); return { success: allowed }; } },
    ASSETS: { async fetch() { return new Response('asset', { status: 200 }); } },
  };
  return { env, rows, sql };
}
const post = (body, headers = {}) => new Request(`https://roninray.com${FEEDBACK_PATH}`, { method: 'POST',
  headers: { 'content-type': 'application/json', 'cf-connecting-ip': '203.0.113.9', ...headers },
  body: typeof body === 'string' ? body : JSON.stringify(body) });

test('the Worker saves a good message: the category, version and trimmed text only', async () => {
  const { env, rows, sql } = fakeEnv();
  const res = await handleFeedback(post(good, { origin: 'https://roninray.com' }), env);
  assert.equal(res.status, 201);
  assert.deepEqual(await res.json(), { ok: true });
  assert.deepEqual(rows, [['BUG', '2.28.0', 'The ball went through the wall']]);
  assert.match(sql.at(-1), /^INSERT INTO feedback \(category, version, message\)/);
  assert.deepEqual(env.FEEDBACK_LIMIT.keys, ['203.0.113.9'], 'the address keys the limit and is not saved');
  assert.ok(!JSON.stringify(rows).includes('203.0.113.9'));
});

test('the Worker refuses bad input, other methods, other sites, too many and a full day', async () => {
  const cases = [
    [new Request(`https://roninray.com${FEEDBACK_PATH}`), fakeEnv(), 405],
    [post('not json'), fakeEnv(), 400],
    [post({ ...good, category: 'NOPE' }), fakeEnv(), 400],
    [post({ ...good, message: '' }), fakeEnv(), 400],
    [post({ ...good, message: 'x'.repeat(5000) }), fakeEnv(), 413],
    [post(good, { origin: 'https://example.com' }), fakeEnv(), 403],
    [post(good), fakeEnv({ allowed: false }), 429],
    [post(good), fakeEnv({ today: DAILY_CAP }), 503],
  ];
  for (const [req, { env, rows }, status] of cases) {
    const res = await handleFeedback(req, env);
    assert.equal(res.status, status, `${req.method} → ${status}`);
    assert.equal(rows.length, 0, 'nothing saved');
  }
});

test('the Worker only handles the feedback path; anything else goes to the static files', async () => {
  const { env, rows } = fakeEnv();
  assert.equal(await (await worker.fetch(new Request('https://roninray.com/hogg-squash/'), env)).text(), 'asset');
  assert.equal((await worker.fetch(post(good), env)).status, 201);
  assert.equal(rows.length, 1);
  const wr = JSON.parse(fs.readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  assert.deepEqual(wr.assets.run_worker_first, [FEEDBACK_PATH], 'only the feedback path runs the Worker');
  assert.equal(wr.main, 'src/worker.js');
  assert.equal(wr.d1_databases[0].binding, 'FEEDBACK_DB');
  assert.equal(wr.ratelimits[0].name, 'FEEDBACK_LIMIT');
});

test('the box sends JSON to the path and says thanks, too many, or failed (never throws)', async () => {
  /** @type {any[]} */
  const calls = [];
  const fake = status => async (url, init) => { calls.push([url, init]); return new Response('{}', { status }); };
  const entry = { category: 'IDEA', message: 'More characters', version: '2.28.0' };
  assert.deepEqual(await sendFeedback(entry, fake(201)), { ok: true, say: FEEDBACK_TEXT.thanks });
  assert.equal(calls[0][0], FEEDBACK_PATH);
  assert.equal(calls[0][1].method, 'POST');
  assert.deepEqual(JSON.parse(calls[0][1].body), entry);
  assert.deepEqual(await sendFeedback(entry, fake(429)), { ok: false, say: FEEDBACK_TEXT.tooMany });
  assert.deepEqual(await sendFeedback(entry, fake(500)), { ok: false, say: FEEDBACK_TEXT.failed });
  assert.deepEqual(await sendFeedback(entry, async () => { throw new TypeError('offline'); }),
    { ok: false, say: FEEDBACK_TEXT.failed });
  assert.equal(sendBlocker(null, 'hi'), FEEDBACK_TEXT.noTopic);
  assert.equal(sendBlocker('BUG', '   '), FEEDBACK_TEXT.empty);
  assert.equal(sendBlocker('BUG', 'hi'), '');
  assert.match(FEEDBACK_TEXT.privacy, /name or email/);
});

test('SEND FEEDBACK sits above BACK; OK opens the box, back closes it on the same row', () => {
  assert.equal(OPTION_ITEMS[FEEDBACK_SEL - KEY_CELLS], 'SEND FEEDBACK');
  assert.equal(OPTION_ITEMS.at(-1), 'BACK');
  const ui = makeUi();
  navigate(ui, 'down'); navigate(ui, 'down'); navigate(ui, 'ok');           // OPTIONS
  ui.sel = FEEDBACK_SEL - 1;
  navigate(ui, 'down');
  assert.equal(ui.sel, FEEDBACK_SEL);
  assert.equal(navigate(ui, 'ok'), 'feedback');
  assert.equal(ui.screen, 'feedback');
  for (const n of /** @type {const} */ (['up', 'down', 'left', 'right', 'ok', 'start'])) {
    assert.equal(navigate(ui, n), null, `${n} does nothing while the box is open`);
    assert.equal(ui.screen, 'feedback');
  }
  assert.equal(navigate(ui, 'back'), 'feedback', 'Esc / B / SOFT closes it');
  assert.equal(ui.screen, 'options');
  assert.equal(ui.sel, FEEDBACK_SEL, 'back on SEND FEEDBACK');
  assert.equal(closeFeedback(ui), null, 'closing again does nothing');
  navigate(ui, 'ok');
  assert.equal(closeFeedback(ui), 'feedback', 'the box closing by itself (CANCEL, sent)');
  assert.equal(ui.screen, 'options');
  assert.equal(tap(ui, FEEDBACK_SEL), 'feedback', 'a tap opens it too');
});

test('the game leaves keys typed into a form field alone', () => {
  assert.ok(typing({ target: { tagName: 'TEXTAREA' } }));
  assert.ok(typing({ target: { tagName: 'BUTTON' } }));
  assert.ok(typing({ target: { tagName: 'DIV', isContentEditable: true } }));
  assert.ok(!typing({ target: { tagName: 'BODY' } }));
  assert.ok(!typing({ target: null }));
  /** @type {Record<string, Function>} */
  const on = {};
  const kb = createKeyboard(['KeyW', 'Space'], /** @type {any} */ ({ addEventListener: (t, f) => { on[t] = f; } }));
  let prevented = 0;
  const key = (code, tagName) => on.keydown({ code, repeat: false, target: { tagName }, preventDefault: () => prevented++ });
  key('KeyW', 'TEXTAREA');
  key('Space', 'BUTTON');
  assert.equal(prevented, 0, 'typing and pressing the box\'s buttons work');
  assert.equal(kb.takePresses().size, 0, 'and the menus never see them');
  key('KeyW', 'BODY');
  assert.equal(prevented, 1);
  assert.deepEqual([...kb.takePresses()], ['KeyW']);
});

test('the options\' six buttons and the note fit on the panel, in the font', () => {
  const fonts = parseFonts(JSON.parse(fs.readFileSync('public/hogg-squash/assets/font.json', 'utf8')));
  const L = OPTIONS_LAYOUT, ui = makeUi();
  for (const it of optionLabels(ui)) {
    for (const ch of it) if (ch !== ' ') assert.ok(glyphFor(fonts['large-white'], ch), `large-white has ${ch}`);
  }
  for (const ch of FEEDBACK_NOTE) if (ch !== ' ') assert.ok(glyphFor(fonts.small, ch), `small has ${ch}`);
  assert.ok(measureWith(fonts, 'small', FEEDBACK_NOTE) <= L.w - 16, 'the note fits');
  const firstButton = L.y + 42 + ACTIONS.length * BAR.ROW + 4;
  const lastBottom = firstButton + (OPTION_ITEMS.length - 1) * BUTTON_ROW + BAR.H - 3;   // the highlight bar starts 3 px above the text
  assert.ok(lastBottom <= L.y + L.h - 32, `BACK (bottom ${lastBottom}) stays above the note line (${L.y + L.h - 32})`);
  assert.ok(OPTIONS_HINT);
});
