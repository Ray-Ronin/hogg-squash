// @ts-check
// The feedback box (S28): an HTML panel over the canvas, opened from the title's FEEDBACK, so typing works with a
// keyboard and a phone's on-screen keyboard (the bitmap font isn't used here). The player picks a topic, types up to
// FEEDBACK_MAX characters and presses SEND; the message goes to the site's Worker (src/worker.js), which keeps it in
// the D1 database. CANCEL, Esc, or a pad's B (via the screens) closes it. The styles are in index.html (#feedback).
// The game's keyboard leaves keys typed into it alone (input/keyboard.js, typing).
import { FEEDBACK_CATEGORIES, FEEDBACK_MAX, FEEDBACK_NAME_MAX, FEEDBACK_PATH, feedbackLength } from '../feedback.js';

/** What the box says (kept here so a test can check them). */
export const FEEDBACK_TEXT = Object.freeze({
  title: 'Send feedback',
  pick: 'What is it about?',
  name: 'Your name (optional)',
  privacy: "Please don't write your email.",
  placeholder: 'Type your message here',
  send: 'SEND',
  cancel: 'CANCEL',
  sending: 'Sending…',
  thanks: 'Thanks! Your message was sent.',
  noTopic: 'Pick a topic first.',
  empty: 'Type a message first.',
  failed: "Couldn't send it just now. Your message is still here: try again in a minute.",
  tooMany: 'That was a lot of messages! Wait a minute, then try again.',
});

/**
 * Send one message. Resolves to what the box should say (never throws: no network is a failure too).
 * @param {{ category: string, message: string, version: string, name: string }} entry
 * @param {typeof fetch} [fetchFn]
 * @returns {Promise<{ ok: boolean, say: string }>}
 */
export async function sendFeedback(entry, fetchFn = fetch) {
  try {
    const res = await fetchFn(FEEDBACK_PATH, { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify(entry) });
    if (res.ok) return { ok: true, say: FEEDBACK_TEXT.thanks };
    return { ok: false, say: res.status === 429 ? FEEDBACK_TEXT.tooMany : FEEDBACK_TEXT.failed };
  } catch {
    return { ok: false, say: FEEDBACK_TEXT.failed };
  }
}

/**
 * Why SEND can't go yet ('' if it can).
 * @param {string | null} category @param {string} message
 */
export function sendBlocker(category, message) {
  if (!category) return FEEDBACK_TEXT.noTopic;
  if (feedbackLength(message) < 1) return FEEDBACK_TEXT.empty;
  return '';
}

/**
 * @typedef {object} FeedbackBox
 * @property {() => void} open
 * @property {() => void} close  hide it (the text typed so far is forgotten)
 * @property {() => boolean} isOpen
 */

/**
 * Build the box (hidden) in the page.
 * @param {Document} doc
 * @param {{ version: string, onClose: () => void, fetchFn?: typeof fetch }} o  onClose: it closed by itself (CANCEL,
 *   Esc, or after a send), so the screens go back to the options
 * @returns {FeedbackBox}
 */
export function createFeedbackBox(doc, { version, onClose, fetchFn }) {
  const T = FEEDBACK_TEXT;
  /** @param {string} tag @param {string} [cls] @param {string} [text] */
  const el = (tag, cls, text) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const root = el('div');
  root.id = 'feedback';
  root.hidden = true;
  const panel = el('div', 'panel');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-label', T.title);
  const h = el('h2', '', T.title);
  const pick = el('p', 'pick', T.pick);
  const chips = el('div', 'chips');
  const buttons = FEEDBACK_CATEGORIES.map(c => {
    const b = /** @type {HTMLButtonElement} */ (el('button', 'chip', c));
    b.type = 'button';
    b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => choose(c));
    chips.append(b);
    return b;
  });
  const nameBox = /** @type {HTMLInputElement} */ (el('input', 'name'));
  nameBox.type = 'text';
  nameBox.maxLength = FEEDBACK_NAME_MAX;
  nameBox.placeholder = T.name;
  nameBox.autocomplete = 'off';
  nameBox.setAttribute('aria-label', T.name);
  const text = /** @type {HTMLTextAreaElement} */ (el('textarea'));
  text.maxLength = FEEDBACK_MAX * 2;          // characters are counted properly below; this only stops a huge paste
  text.rows = 4;
  text.placeholder = T.placeholder;
  text.setAttribute('aria-label', 'Your message');
  const row = el('div', 'row');
  const privacy = el('span', 'privacy', T.privacy);
  const count = el('span', 'count');
  row.append(privacy, count);
  const say = el('p', 'say');
  say.setAttribute('aria-live', 'polite');
  const actions = el('div', 'actions');
  const send = /** @type {HTMLButtonElement} */ (el('button', 'send', T.send));
  const cancel = /** @type {HTMLButtonElement} */ (el('button', 'cancel', T.cancel));
  send.type = cancel.type = 'button';
  actions.append(cancel, send);
  panel.append(h, pick, chips, nameBox, text, row, say, actions);
  root.append(panel);
  doc.body.append(root);

  /** @type {string | null} */
  let category = null;
  let busy = false;
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let closing;

  /** @param {string | null} c */
  function choose(c) {
    category = c;
    buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(FEEDBACK_CATEGORIES[i] === c)));
    if (c) say.textContent = '';
  }
  function update() {
    const n = feedbackLength(text.value);
    count.textContent = `${n} / ${FEEDBACK_MAX}`;
    count.classList.toggle('over', n > FEEDBACK_MAX);
  }
  function close() {
    clearTimeout(closing);
    root.hidden = true;
    busy = false;
    if (panel.contains(doc.activeElement)) /** @type {HTMLElement} */ (doc.activeElement).blur();
  }
  const closeBySelf = () => { if (!root.hidden) { close(); onClose(); } };

  text.addEventListener('input', update);
  cancel.addEventListener('click', closeBySelf);
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') { e.preventDefault(); closeBySelf(); }
    e.stopPropagation();                      // nothing typed in the box reaches the game
  });
  root.addEventListener('click', e => { if (e.target === root && !busy) closeBySelf(); });   // the dark backdrop
  send.addEventListener('click', async () => {
    if (busy) return;
    const why = sendBlocker(category, text.value)
      || (feedbackLength(text.value) > FEEDBACK_MAX ? `Too long: ${FEEDBACK_MAX} characters at most.` : '');
    if (why) { say.textContent = why; say.className = 'say warn'; return; }
    busy = true;
    send.disabled = true;
    say.textContent = T.sending;
    say.className = 'say';
    const r = await sendFeedback({ category: /** @type {string} */ (category), message: text.value, version,
      name: nameBox.value }, fetchFn);
    send.disabled = false;
    say.textContent = r.say;
    say.className = r.ok ? 'say ok' : 'say warn';
    if (r.ok) {
      text.value = '';
      update();
      closing = setTimeout(() => { busy = false; closeBySelf(); }, 1400);
    } else busy = false;
  });

  return {
    open() {
      clearTimeout(closing);
      choose(null);
      text.value = '';
      nameBox.value = '';
      say.textContent = '';
      say.className = 'say';
      send.disabled = false;
      busy = false;
      update();
      root.hidden = false;
      buttons[0].focus({ preventScroll: true });   // not the text box: on a phone that would pop the keyboard up at once
    },
    close,
    isOpen: () => !root.hidden,
  };
}
