// The roster (S15, S15b; node:test, run by npm test): characters.json read the way the game reads it, every entry and
// sheet checked against the contract (a broken one is left out, the rest kept), the recolours on the real sheet (skin
// everywhere, hair on the head only, the white kit still swapped), a character's own kit and front view, and each
// side's name.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseRoster, sheetProblems, sideNames, nameLines, fitsTwoLines, colouring, previewTag, hasTrophy, NAME_SLOT, SHEET_CONTRACT, TROPHY_TAG } from '../public/hogg-squash/js/render/roster.js';
import { recolour, hairMask, parseSheet, KIT_SWAP } from '../public/hogg-squash/js/render/sprites.js';
import { parseFonts, measureWith, glyphFor } from '../public/hogg-squash/js/render/text.js';
import { SELECT_LAYOUT, cardName, CARD_FRAME } from '../public/hogg-squash/js/ui/select.js';
import { readPng } from './png.js';

const A = 'public/hogg-squash/assets/';
const read = (/** @type {string} */ f) => JSON.parse(fs.readFileSync(A + f, 'utf8'));
const rosterJson = read('characters.json');
const sheetJson = read('player-100.json');
const zainJson = read('zain-100.json');
// Ronin's recolour (S15), kept as a test entry since Mr. Alvarado took his place in A18: the skin and hair recolours
// stay supported for later characters, so these tests still run them on the real sheet.
const RONIN = parseRoster({ characters: [{
  id: 'ronin', name: 'Ronin', sheet: 'player-100',
  skin: [['#f7ad7c', '#fbc6a0'], ['#e88b58', '#f7ad7c'], ['#c46a40', '#e88b58'], ['#9c5232', '#c46a40'],
    ['#6b3a24', '#9c5232'], ['#3e2216', '#6b3a24']],
  hair: [['#3b261c', '#8a4a24'], ['#1e1410', '#5c2e18']],
}] }).characters[0];

test('the roster: Mr. Alvarado, Mr. Canales, Mr. Sells and Coach Zain, in that order, none left out', () => {
  const { characters, problems } = parseRoster(rosterJson);
  assert.deepEqual(problems, []);
  assert.deepEqual(characters.map(c => [c.id, c.name, c.sheet]),
    [['alvarado', 'Mr. Alvarado', 'alvarado-100'], ['canales', 'Mr. Canales', 'canales-100'], ['sells', 'Mr. Sells', 'sells-100'], ['zain', 'Coach Zain', 'zain-100']]);
  const alvarado = characters[0];
  assert.equal(alvarado.short, null, 'no short name (the owner\'s call in A18: his name goes on two lines, S19b)');
  assert.deepEqual(alvarado.kit, [['#960e1e', '#252429'], ['#d21a28', '#3a3940'], ['#f04842', '#5a5962']], 'Mr. Sells\'s swap');
  assert.deepEqual([alvarado.skin, alvarado.hair], [[], []], 'his skin and hair are drawn into his sheet');
  const sells = characters[2];
  assert.equal(sells.short, 'Sells');
  assert.deepEqual(sells.kit, [['#960e1e', '#252429'], ['#d21a28', '#3a3940'], ['#f04842', '#5a5962']], 'A13\'s swap');
  const canales = characters[1];
  assert.deepEqual([canales.short, canales.kit, canales.skin, canales.hair], [null, null, [], []],
    'the standard kit and no short name (the owner\'s calls in A15: his name goes on two lines)');
  assert.deepEqual(characters[1].hair, []);
  const zain = characters[3];
  assert.equal(zain.short, 'Zain');
  assert.deepEqual([zain.skin, zain.hair], [[], []], 'his skin and hair are drawn into his sheet');
  assert.deepEqual(zain.kit, [['#26252a', '#e6e6ea'], ['#3b3a41', '#ffffff'], ['#dcdce0', '#252429']], 'A7z\'s swap');
  assert.deepEqual([characters[1].short, characters[1].kit], [null, null], 'the recolour has neither');
});

test('every name is in the fonts it is drawn in, and the name each side shows fits the score panel\'s name slot', () => {
  const fonts = parseFonts(read('font.json'));
  const fits = (/** @type {string} */ n) => measureWith(fonts, 'large-white', n) <= NAME_SLOT;
  const small = (/** @type {any} */ f, /** @type {string} */ s) => measureWith(fonts, f, s);
  const fitsTwo = (/** @type {string} */ n) => fitsTwoLines(n, small);
  for (const c of parseRoster(rosterJson).characters) {
    for (const name of [c.name, c.short ?? c.name]) {
      for (const font of ['large-white', 'large-red', 'small', 'small-dark']) {
        for (const ch of `${name} ${name.toUpperCase()}'s point`) if (ch !== ' ') assert.ok(glyphFor(fonts[font], ch), `${font} has ${ch}`);
      }
    }
    const [shown] = sideNames([c, { name: 'Other' }], [false, true], fits, fitsTwo);
    // the name, else the short one, else (S19b) the name on two lines: never P1 for a character in the roster
    assert.equal(shown, fits(c.name) ? c.name : (c.short ?? c.name), `${c.name}: named if the name, the short one or two lines fit`);
    assert.ok(fits(shown) || fitsTwo(shown), `${shown} fits ${NAME_SLOT} px, on one line or two`);
    assert.ok(measureWith(fonts, 'large-white', `${shown.toUpperCase()} WINS 11–9`) <= 306, `${shown}'s result line`);
    assert.ok(measureWith(fonts, 'small-dark', `${shown}'s point`) <= 220, `${shown}'s note fits the front wall`);
  }
  assert.ok(!fits('Coach Zain'), 'the full name doesn\'t fit the slot: that is why he has a short one');
  const frameIn = SELECT_LAYOUT.CARD_W - 2 * CARD_FRAME;
  for (const c of parseRoster(rosterJson).characters) {
    // each line under the card inside a picked card's frame (54 px): one line, or two ("Mr." over "Alvarado")
    const label = cardName(c.name, SELECT_LAYOUT.CARD_W, small);
    for (const l of label.lines) assert.ok(small('small', l) <= frameIn, `${c.name}: "${l}" fits inside a picked card's frame`);
    // the card ends at feet + 20 and a picked card's frame is drawn inside it: the capitals (7 rows) end above it
    assert.ok(label.dy[label.dy.length - 1] + 7 <= 20 - CARD_FRAME, `${c.name}: the label ends inside a picked card's frame`);
    label.dy.slice(1).forEach((d, k) => assert.ok(d - label.dy[k] >= 8, `${c.name}: a gap between the lines`));
    assert.ok(measureWith(fonts, 'large-white', c.name) <= 2 * (SELECT_LAYOUT.SIDES[0] - SELECT_LAYOUT.x),
      `${c.name}: the big figure's name on one line inside the panel`);
  }
  // Mr. Alvarado: no short name (the owner's call in A18), so two lines on the panel and under his card (S19b)
  const alvarado = parseRoster(rosterJson).characters.find(c => c.id === 'alvarado');
  assert.ok(alvarado && !fits(alvarado.name) && fitsTwo(alvarado.name), 'too wide for one line of the slot, not for two');
  assert.deepEqual(cardName('Mr. Alvarado', SELECT_LAYOUT.CARD_W, small).lines, ['Mr.', 'Alvarado']);
  assert.deepEqual(cardName('Coach Zain', SELECT_LAYOUT.CARD_W, small), { lines: ['Coach Zain'], dy: [6], top: 6 },
    'a name that fits stays one line, where it was');
});

test('two-line names (S19b): split at the last space, and used on the panel only when one line doesn\'t fit', () => {
  assert.deepEqual(nameLines('Mr. Alvarado'), ['Mr.', 'Alvarado']);
  assert.deepEqual(nameLines('Mr. Van Dyke'), ['Mr. Van', 'Dyke'], 'at the last space');
  assert.equal(nameLines('Adam'), null, 'no space: no two lines');
  const w = (/** @type {string} */ f, /** @type {string} */ s) => s.length * 5;       // 5 px a letter
  assert.ok(fitsTwoLines('Mr. Alvarado', w));
  assert.ok(!fitsTwoLines('Bartholomew', w), 'one word');
  assert.ok(!fitsTwoLines('Mr. Bartholomewsworth', w), 'a line too wide');
  const fits = (/** @type {string} */ n) => n.length * 10 <= NAME_SLOT, two = (/** @type {string} */ n) => fitsTwoLines(n, w);
  const ch = (/** @type {string} */ name, /** @type {string} [short] */ short) => ({ name, short });
  assert.deepEqual(sideNames([ch('Mr. Alvarado'), ch('Ben')], [false, true], fits, two), ['Mr. Alvarado', 'Ben']);
  assert.deepEqual(sideNames([ch('Ben'), ch('Mr. Alvarado')], [false, false], fits, two), ['Ben', 'Mr. Alvarado'], 'as P2');
  assert.deepEqual(sideNames([ch('Mr. Alvarado', 'Al'), ch('Ben')], [false, true], fits, two), ['Al', 'Ben'],
    'a short name that fits comes first');
  assert.deepEqual(sideNames([ch('Mr. Alvarado'), ch('Mr. Alvarado')], [false, true], fits, two), ['P1', 'CPU'], 'a mirror match');
  assert.deepEqual(sideNames([ch('Mr. Alvarado'), ch('Mr. Alvarado')], [false, false], fits, two), ['P1', 'P2']);
  assert.deepEqual(sideNames([ch('Mr. Alvarado'), ch('Ben')], [false, true], fits), ['P1', 'CPU'], 'without the two-line check, as before');
});

test('a broken entry is left out with a reason, and the rest are kept', () => {
  const good = rosterJson.characters[1];
  const { characters, problems } = parseRoster({ characters: [
    good,
    { ...good },                                              // the same id again
    { id: 'Bad Id', name: 'X', sheet: 'player-100' },
    { id: 'noname', sheet: 'player-100' },
    { id: 'nosheet', name: 'N', sheet: '../x' },
    { id: 'red', name: 'R', sheet: 'player-100', hair: [['#3b261c', '#e8202a']] },   // a kit red
    { id: 'notcolour', name: 'C', sheet: 'player-100', skin: [['#f7ad7c']] },
    { id: 'ok2', name: 'Ok', sheet: 'player-100', skin: [['#f7ad7c', '#fbc6a0']] },
    { id: 'kitcolour', name: 'K', sheet: 'player-100', kit: [['#26252a', 'white']] },
    { id: 'kittwice', name: 'K', sheet: 'player-100', kit: [['#26252a', '#e6e6ea'], ['#26252a', '#ffffff']] },
    { id: 'kitempty', name: 'K', sheet: 'player-100', kit: [] },
    { id: 'kitword', name: 'K', sheet: 'player-100', kit: 'white' },
    { id: 'shortempty', name: 'K', short: ' ', sheet: 'player-100' },
    { id: 'shortnumber', name: 'K', short: 5, sheet: 'player-100' },
  ] });
  assert.deepEqual(characters.map(c => c.id), ['canales', 'ok2']);
  assert.equal(problems.length, 12);
  assert.match(problems[0], /used twice/);
  assert.match(problems[1], /lower-case/);
  assert.match(problems[2], /no name/);
  assert.match(problems[3], /sheet/);
  assert.match(problems[4], /kit red/);
  assert.match(problems[5], /pair/);
  assert.match(problems[6], /kit has .*pair/);
  assert.match(problems[7], /kit lists #26252a twice/);
  assert.match(problems[8], /kit isn't/);
  assert.match(problems[9], /kit isn't/);
  assert.match(problems[10], /short name/);
  assert.match(problems[11], /short name/);
  assert.deepEqual(parseRoster({}).characters, []);
  assert.equal(parseRoster(null).problems.length, 1);
});

test('player-100 keeps the sheet contract; a sheet that breaks it says how', () => {
  assert.deepEqual(sheetProblems(sheetJson), []);
  assert.deepEqual(Object.keys(SHEET_CONTRACT).sort(), sheetJson.meta.frameTags.map((/** @type {any} */ t) => t.name).sort());
  const broken = structuredClone(sheetJson);
  broken.meta.frameTags = broken.meta.frameTags.filter((/** @type {any} */ t) => t.name !== 'overhead');
  const fore = broken.meta.frameTags.find((/** @type {any} */ t) => t.name === 'forehand');
  fore.data = 'contact=2';
  broken.meta.slices = broken.meta.slices.filter((/** @type {any} */ s) => s.name !== 'racket dive');
  assert.deepEqual(sheetProblems(broken), ['forehand\'s contact frame is 2, not 3', 'no overhead tag', 'no "racket dive" slice']);
  const noFeet = structuredClone(sheetJson);
  noFeet.meta.slices = noFeet.meta.slices.filter((/** @type {any} */ s) => s.name !== 'feet');
  assert.match(sheetProblems(noFeet)[0], /can't be read.*feet/);
});

test('a character\'s own kit replaces the standard swap, for the P2 / CPU kit only', () => {
  const [, canales, , zain] = parseRoster(rosterJson).characters;
  const ronin = RONIN;
  assert.deepEqual(colouring(zain, 0).swap, [], 'kit 0 is his sheet as drawn');
  assert.deepEqual(colouring(zain, 1).swap, zain.kit, 'kit 1 is his own swap');
  assert.deepEqual(colouring(canales, 0).swap, []);
  assert.equal(colouring(canales, 1).swap, KIT_SWAP, 'no kit: the standard swap');
  assert.equal(colouring(ronin, 1).swap, KIT_SWAP, 'the recolours are unchanged');
  assert.deepEqual(colouring(ronin, 1).skin, ronin.skin);
  const { characters, problems } = parseRoster({ characters: [
    { id: 'reds', name: 'R', sheet: 'player-100', kit: [['#e8202a', '#1f4fa8']] },
  ] });
  assert.deepEqual(problems, [], 'unlike a recolour, a kit may take a kit red: it replaces the swap that owns them');
  assert.deepEqual(characters[0].kit, [['#e8202a', '#1f4fa8']]);
});

test('front_ready is optional; a broken one says how, and the select screen plays it when it is there', () => {
  assert.equal(previewTag(parseSheet(sheetJson)), 'ready', 'player-100 has none: `ready` from the back');
  assert.equal(previewTag(parseSheet(zainJson)), 'front_ready');
  const tagOf = (/** @type {any} */ j) => j.meta.frameTags.find((/** @type {any} */ t) => t.name === 'front_ready');
  const once = structuredClone(zainJson);
  tagOf(once).repeat = '1';
  assert.deepEqual(sheetProblems(once), ['front_ready should loop']);
  const empty = structuredClone(zainJson);
  tagOf(empty).to = tagOf(empty).from - 1;
  assert.deepEqual(sheetProblems(empty), ['front_ready has no frames']);
  const outside = structuredClone(zainJson);
  tagOf(outside).to = 999;
  assert.match(sheetProblems(outside)[0], /can't be read/);
});

test('Zain\'s sheet keeps the contract, with the same timings as player-100 and an 8-frame front view', () => {
  assert.deepEqual(sheetProblems(zainJson), []);
  const zain = parseSheet(zainJson), player = parseSheet(sheetJson);
  assert.deepEqual([zain.frameW, zain.frameH, zain.pivot], [player.frameW, player.frameH, player.pivot]);
  for (const name of Object.keys(SHEET_CONTRACT)) {
    assert.deepEqual([zain.tags[name].starts, zain.tags[name].length], [player.tags[name].starts, player.tags[name].length],
      `${name}: the contact frame shows on the sim's contact step`);
  }
  assert.equal(zain.tags.front_ready.count, 8);
});

test('Zain\'s white kit on every frame: the shirt and print are gone, and nothing but them changes', () => {
  const img = readPng(A + 'zain-100.png');
  const cells = zainJson.frames.map((/** @type {any} */ f) => ({ x: f.frame.x, y: f.frame.y }));
  const zain = parseRoster(rosterJson).characters[3];
  const rgb = (/** @type {string} */ h) => parseInt(h.slice(1), 16);
  const px = (/** @type {Uint8Array} */ d, /** @type {number} */ i) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  const swap = new Map((zain.kit ?? []).map(([f, t]) => [rgb(f), rgb(t)]));
  const white = new Uint8Array(img.data), red = new Uint8Array(img.data);
  recolour(white, img.w, cells, 150, 150, colouring(zain, 1));
  recolour(red, img.w, cells, 150, 150, colouring(zain, 0));
  assert.deepEqual(red, img.data, 'the black shirt is the sheet as drawn');
  cells.forEach((/** @type {{ x: number, y: number }} */ cell, fi) => {
    let shirt = 0;
    for (let y = 0; y < 150; y++) {
      for (let x = 0; x < 150; x++) {
        const i = ((cell.y + y) * img.w + cell.x + x) * 4;
        if (!img.data[i + 3]) continue;
        const was = px(img.data, i), now = px(white, i);
        if (swap.has(was)) shirt++;
        assert.ok(!swap.has(now), `frame ${fi}: no shirt colour left at ${x},${y}`);
        assert.equal(now, swap.get(was) ?? was, `frame ${fi}: ${x},${y} takes the swap, or stays`);
      }
    }
    assert.ok(shirt > 150, `frame ${fi} has a shirt (${shirt} px)`);
  });
});

test('every kit swap and recolour uses colours that are real: on the character\'s sheet, and in the palette', () => {
  const palette = new Set();
  for (const l of fs.readFileSync('art/palette/hogg-squash.gpl', 'utf8').split(/\r?\n/)) {
    const m = /^\s*(\d+)\s+(\d+)\s+(\d+)\s/.exec(l);
    if (m) palette.add(`#${[m[1], m[2], m[3]].map(v => Number(v).toString(16).padStart(2, '0')).join('')}`);
  }
  for (const c of parseRoster(rosterJson).characters) {
    const img = readPng(`${A}${c.sheet}.png`), seen = new Set();
    for (let i = 0; i < img.data.length; i += 4) {
      if (img.data[i + 3]) seen.add(`#${[0, 1, 2].map(k => img.data[i + k].toString(16).padStart(2, '0')).join('')}`);
    }
    for (const [what, list] of /** @type {const} */ ([['kit', c.kit ?? []], ['skin', c.skin], ['hair', c.hair]])) {
      for (const [from, to] of list) {
        assert.ok(seen.has(from), `${c.id}'s ${what}: ${from} isn't on ${c.sheet}, so the swap would do nothing`);
        assert.ok(palette.has(to), `${c.id}'s ${what}: ${to} isn't in the palette`);
      }
    }
  }
});

test('the recolours on the real sheet: skin everywhere, hair on the head only, the kit swap as before', () => {
  const img = readPng(A + 'player-100.png');
  const cells = sheetJson.frames.map((/** @type {any} */ f) => ({ x: f.frame.x, y: f.frame.y }));
  const ronin = RONIN;
  const rgb = (/** @type {string} */ h) => parseInt(h.slice(1), 16);
  const px = (/** @type {Uint8Array} */ d, /** @type {number} */ i) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  const hairFrom = new Set(ronin.hair.map(([f]) => rgb(f)));
  const skin = new Map(ronin.skin.map(([f, t]) => [rgb(f), rgb(t)]));
  const hair = new Map(ronin.hair.map(([f, t]) => [rgb(f), rgb(t)]));
  const kit = new Map(KIT_SWAP.map(([f, t]) => [rgb(f), rgb(t)]));
  const dive = sheetJson.meta.frameTags.find((/** @type {any} */ t) => t.name === 'dive');
  for (const white of [false, true]) {
    const d = new Uint8Array(img.data);
    recolour(d, img.w, cells, 150, 150, { swap: white ? KIT_SWAP : [], skin: ronin.skin, hair: ronin.hair });
    let hairPx = 0, kept = 0;
    cells.forEach((/** @type {{ x: number, y: number }} */ cell, fi) => {
      const mask = hairMask(img.data, img.w, cell, 150, 150, hairFrom);
      let n = 0, bottom = 0, sumX = 0;
      for (let y = 0; y < 150; y++) {
        for (let x = 0; x < 150; x++) {
          const i = ((cell.y + y) * img.w + cell.x + x) * 4;
          if (!img.data[i + 3]) continue;
          const was = px(img.data, i), now = px(d, i);
          if (mask[y * 150 + x]) {
            n++; bottom = Math.max(bottom, y); sumX += x;
            assert.equal(now, hair.get(was), 'the head\'s hair takes the hair colours');
          } else if (hairFrom.has(was)) {
            assert.equal(now, was, 'hair colours off the head (the shorts\' shading) stay');
            kept++;
          } else {
            assert.equal(now, skin.get(was) ?? (white ? kit.get(was) : undefined) ?? was, `frame ${fi}: skin, kit or unchanged`);
          }
        }
      }
      hairPx += n;
      assert.ok(n >= 25 && n <= 90, `frame ${fi}: the head's hair is one head's worth (${n} px)`);
      // the body stands from y 48 to the soles at 148: the hair is in its top quarter, or leads the dive to the right
      if (fi >= dive.from && fi <= dive.to) assert.ok(sumX / n > 73, `frame ${fi}: the dive's head end`);
      else assert.ok(bottom < 75, `frame ${fi}: on the head (bottom ${bottom})`);
    });
    assert.ok(hairPx > 3000 && kept > 5000, `hair recoloured ${hairPx}, shading kept ${kept}`);
  }
});

test('names: the character\'s, else its short one, or P1 / P2 / CPU without a roster, when neither fits, or in a mirror match', () => {
  const fits = (/** @type {string} */ n) => n.length <= 6;
  const ch = (/** @type {string} */ name, /** @type {string} [short] */ short) => ({ name, short });
  assert.deepEqual(sideNames([ch('Ronin'), ch('Adam')], [false, true], fits), ['Ronin', 'Adam']);
  assert.deepEqual(sideNames([ch('Ronin'), ch('Ronin')], [false, true], fits), ['P1', 'CPU'], 'a mirror match');
  assert.deepEqual(sideNames([ch('Ben'), ch('Ben')], [false, false], fits), ['P1', 'P2']);
  assert.deepEqual(sideNames([null, null], [false, false], fits), ['P1', 'P2'], 'no roster');
  assert.deepEqual(sideNames([ch('Bartholomew'), ch('Ben')], [false, true], fits), ['P1', 'CPU'], 'a name too wide');
  assert.deepEqual(sideNames([ch('Coach Zain', 'Zain'), ch('Ben')], [false, true], fits), ['Zain', 'Ben'], 'the short name');
  assert.deepEqual(sideNames([ch('Ben'), ch('Coach Zain', 'Zain')], [false, true], fits), ['Ben', 'Zain'], 'as P2 / CPU too');
  assert.deepEqual(sideNames([ch('Zain', 'Z'), ch('Ben')], [false, true], fits), ['Zain', 'Ben'], 'the full name first, if it fits');
  assert.deepEqual(sideNames([ch('Coach Zain', 'Coach Z.'), ch('Ben')], [false, true], fits), ['P1', 'CPU'], 'neither fits');
  assert.deepEqual(sideNames([ch('Coach Zain', 'Zain'), ch('Coach Zain', 'Zain')], [false, true], fits), ['P1', 'CPU'], 'a Zain mirror match');
  assert.deepEqual(sideNames([ch('Coach Zain', 'Ben'), ch('Ben')], [false, false], fits), ['P1', 'P2'], 'two characters who would read the same');
});

test('S20: trophy is optional: every roster character has it (8 looping frames, from the front), a sheet without it still plays, a broken one says how', () => {
  for (const c of parseRoster(rosterJson).characters) {
    const json = read(`${c.sheet}.json`), sheet = parseSheet(json);
    assert.deepEqual(sheetProblems(json), [], `${c.id}: the sheet passes`);
    assert.ok(hasTrophy(sheet), `${c.id} holds the trophy`);
    const t = sheet.tags[TROPHY_TAG];
    assert.deepEqual([t.from, t.count, t.once], [81, 8, false], `${c.id}: frames 81–88, looping`);
  }
  assert.equal(hasTrophy(parseSheet(sheetJson)), false, 'player-100 has none: the character stands beside the trophy');
  assert.deepEqual(sheetProblems(sheetJson), [], 'and still plays');
  const tagOf = (/** @type {any} */ j) => j.meta.frameTags.find((/** @type {any} */ t) => t.name === TROPHY_TAG);
  const once = structuredClone(zainJson);
  tagOf(once).repeat = '1';
  assert.deepEqual(sheetProblems(once), ['trophy should loop']);
  const empty = structuredClone(zainJson);
  tagOf(empty).to = tagOf(empty).from - 1;
  assert.deepEqual(sheetProblems(empty), ['trophy has no frames']);
  const still = structuredClone(zainJson);
  for (let i = tagOf(still).from; i <= tagOf(still).to; i++) still.frames[i].duration = 0;
  assert.deepEqual(sheetProblems(still), ['trophy has no frames'], 'frames with no time: nothing to show');
  const outside = structuredClone(zainJson);
  tagOf(outside).to = 999;
  assert.match(sheetProblems(outside)[0], /can't be read/);
});

test('S21: the agreed stats are in the roster (each adds up to 15), and every character reads with no warning', () => {
  const { characters, warnings } = parseRoster(rosterJson);
  assert.deepEqual(warnings, []);
  assert.deepEqual(Object.fromEntries(characters.map(c => [c.id, c.stats])), {
    alvarado: { speed: 5, reach: 3, power: 7 },
    canales: { speed: 5, reach: 5, power: 5 },
    sells: { speed: 3, reach: 7, power: 5 },
    zain: { speed: 7, reach: 5, power: 3 },
  });
  for (const c of characters) assert.equal(c.stats.speed + c.stats.reach + c.stats.power, 15, c.id);
});

test('S21: a missing stat is 5; a bad one warns and is 5, and the character still plays', () => {
  const { characters, problems, warnings } = parseRoster({ characters: [
    { id: 'a', name: 'A', sheet: 'player-100' },
    { id: 'b', name: 'B', sheet: 'player-100', stats: { speed: 9 } },
    { id: 'c', name: 'C', sheet: 'player-100', stats: { speed: 0, reach: 7.5, power: 10 } },
    { id: 'd', name: 'D', sheet: 'player-100', stats: 'fast' },
  ] });
  assert.deepEqual(problems, []);
  assert.deepEqual(characters.map(c => c.id), ['a', 'b', 'c', 'd']);
  assert.deepEqual(characters.map(c => c.stats), [
    { speed: 5, reach: 5, power: 5 }, { speed: 9, reach: 5, power: 5 }, { speed: 5, reach: 5, power: 10 },
    { speed: 5, reach: 5, power: 5 },
  ]);
  assert.equal(warnings.length, 3);
  assert.match(warnings[0], /^c: speed 0 isn't a whole number from 1 to 10, so it is 5$/);
  assert.match(warnings[1], /^c: reach 7.5 /);
  assert.match(warnings[2], /^d: stats should be/);
});
