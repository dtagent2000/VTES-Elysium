#!/usr/bin/env node
'use strict';
/* cards/build.js -- THE GENERATOR of the shared card file (planning/SPEC-A-cards.md, sections 6 and 7): `elysium-cards.json` and its twin for a page opened from disk, `elysium-cards.js`.
   Two kinds of entry go into it:
     - A CARD THAT SOMEBODY HAS READ (cards/settled.json: held whole against its text by a reader who wrote none of the readings) stands as that reader left it. No witness changes it any more. When both
       witnesses have moved since and now agree on something else, `--moved` names the fact, and somebody looks again.
     - A CARD NOBODY HAS READ is made of what the three witnesses say (cards/readings.js). For each printed line there is one RAW LINE: a fact on which every witness that speaks agrees, or of which only one speaks,
       stands there as it is; a fact on which they differ stands as `{ "?": [every value, once] }`, without a word of who said which. In the file such a fact is left out, and the card's `ask` names it.
   What the words do not carry is no fact: the line's `rest` holds the places of its sentences, so that a helper shows them and a bot asks. A card whose text KRCG has changed since it was read keeps its entry and its
   check number `h` until it is read again: a page that finds another text under the card falls back on its own reader for it.

   Usage (from bot/): node cards/build.js [--out DIR]    write both files (into DIR: a scratch copy)
                      node cards/build.js --check [--read N]    make them again in memory and compare: the same bytes, or exit 1; with --read, every card of the waves 1 to N has been read, or exit 1
                      node cards/build.js --card NAME    the entry as it is written, and the raw lines behind it
                      node cards/build.js --todo [--wave N] [--max N]     the differences on cards nobody has read, with text and rulings
                      node cards/build.js --moved        what both witnesses now say otherwise about a card that has been read
                      node cards/build.js --against text|defs [--field F | --show] [--max N]     how one witness stands against the cards that have been read: the measure of a reader, field by field
                      node cards/build.js --self-test                          [--zero DIR] [--rules FILE] */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lines.js'), RD = require('./readings.js'), T = require('./text.js');
const { J, canon, hash, isObj, FIELDS, WORDS } = L;
const HERE = f => path.join(__dirname, f), OUT = path.join(__dirname, '..', 'elysium-cards.json'), OUTJS = path.join(__dirname, '..', 'elysium-cards.js');
const VERSION = 1, ORDER = ['on', 'at', 'any', 'merged', 's', 'as', 'who', 'req', 'there', 'price', 'aim', 'goes', 'later', 'act', 'st', 'dir', 'when', 'whose', 'if', 'early', 'lim', 'body', 'terms', 'fx', 'or', 'rest'];
const KINDS = ['play', 'use', 'then', 'holds'], HEAD = ['words', 'unique', 'trifle', 'outOfTurn', 'burnOption', 'body', 'sect', 'title', 'serves', 'circle', 'merged'];
const TYPE = { 'Master': 'master', 'Event': 'event', 'Action': 'action', 'Political Action': 'political', 'Equipment': 'equip', 'Retainer': 'retain', 'Ally': 'ally', 'Action Modifier': 'mod', 'Reaction': 'react', 'Combat': 'combat', 'Power': 'power', 'Conviction': 'conviction', 'Vampire': 'vampire', 'Imbued': 'imbued' };
const LICENCE = 'Card facts of Elysium. Read from the card texts of KRCG (Vampire: The Eternal Struggle, Dark Pack) and checked against the card definitions of zero-vtes (https://github.com/lionel-panhaleux/zero-vtes), Copyright (c) Lionel Panhaleux, MIT License: Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';

const load = (f, d) => { try { return JSON.parse(fs.readFileSync(HERE(f), 'utf8')); } catch (e){ if (e.code === 'ENOENT') return d; throw new Error('cards/' + f + ': ' + e.message); } };
const strip = l => { const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_' && k !== 'raw' && k !== 'more') q[k] = l[k]; return q; };
const ordered = l => { const q = {}; for (const k of ORDER) if (l[k] !== undefined && l[k] !== null && !(k === 'at' && l.on !== 'play' && !l.at.length)) q[k] = l[k]; return q; };

/* ---- what the witnesses say, as raw lines: [{ line, solo, ones: [fields with one witness] }] and the card's head ---- */
const said = r => { const m = new Map(); for (const w of ['text', 'defs', 'hand']) if (r[w] !== undefined) m.set(J(r[w]), r[w]); return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1]); };
const placed = (list, sent) => [...new Set([].concat(list || []).map(u => typeof u === 'number' ? u : sent.indexOf(u && u.txt !== undefined ? u.txt : u)).filter(i => i >= 0))];
/* a sentence that the entry says without a word: a label, what is asked for, the stealth of the action, how often the card may be played. It never stands in `rest` */
const LABELS = /^(?:unique|trifle|title|frenzy|aim|grapple|path|boon|investment|contract|archetype|discipline|trophy|haven|location|gehenna|event|equipment|retainer|ally|weapon|melee|gun|vehicle|electronic|government|watchtower|condemnation|ammo|master|out-of-turn|burn option|[,:. ]|hunting ground)+$/i;
function said1(s, line, head){ const t = String(s || '').replace(/^(?:\[[^\]]+\]\s*(?:or\s+)?)+/, '').replace(/^Ⓓ\s*/, '').trim(); return LABELS.test(t) || (/^Requires\b/.test(t) && !!(line.req || line.there)) || (/^\+\d stealth (?:political |hunt |Ⓓ )?action\.?$/.test(t) && line.st !== undefined) || (/^-?\d+ strength, -?\d+ bleed\.?$/.test(t) && !!head.body) || (/ with \d+ life\.?$/.test(t) && !!head.body) || (/^(?:A|An|Only one) [^.]*\bonly one\b|^Only one\b/i.test(t) && !!(line.there || line.lim)) || (/^Put this card in play\.?$/.test(t) && !!line.goes); }
function rawOf(c, R){
  const { card, W } = c, head = {}, lines = [], ones = [], sent = R.sentences ? R.sentences(card.text) : null;
  for (const r of c.rows) if (r.on === 'card'){ const v = said(r); if (v.length > 1) head[r.field] = { '?': v }; else if (v[0] !== null){ head[r.field] = v[0]; if (r.state === 'one') ones.push(r.field); } }
  for (const on of KINDS){ const a = RD.linesOf(W.text, on), b = RD.linesOf(W.defs, on), by = new Map(); for (const r of c.rows) if (r.on === on) by.set(r.line, (by.get(r.line) || []).concat(r));
    for (const [n, rows] of by){ const solo = rows.find(r => r.field === 'line'); let line, part, part2, more, one = [];
      if (solo){ const src = solo.text !== undefined ? a[+n] : b[+String(n).slice(1)]; line = Object.assign({ on }, strip(solo.text !== undefined ? solo.text : solo.defs)); more = !!(src && (src._more || src.more)); part = src && src._part; }
      else { const pair = c.pairs && c.pairs[on] && c.pairs[on].find(p => p[0] === n), ta = a[n], tb = pair && pair[1] !== null ? b[pair[1]] : null, fx = []; line = { on };
        for (const r of rows){ const v = said(r), f = r.field; if (r.state === 'one') one.push(f);
          if (/^fx:/.test(f)){ const w = f.slice(3); if (v.length > 1) fx.push({ do: w, '?': v }); else if (v[0] !== null) for (const e of [].concat(v[0])) fx.push(Object.assign({ do: w }, e)); continue; }
          if (v.length > 1){ line[f] = { '?': v }; continue; } if (v[0] === null) continue; const own = r.text !== undefined ? ta : r.defs !== undefined ? tb : null; let x = own && isObj(own[f]) ? Object.assign({}, own[f]) : v[0];
          if (f === 'aim' && ta && ta.aim && isObj(x)) for (const k of ['for', 'may', 'raw']) if (ta.aim[k] !== undefined && x[k] === undefined) x = Object.assign({}, x, { [k]: ta.aim[k] }); if ((f === 'who' || f === 'req') && ta && ta[f] && ta[f].raw && isObj(x) && !x.raw) x = Object.assign({ raw: ta[f].raw }, x); line[f] = x; }
        const order = ((tb && tb.fx) || (ta && ta.fx) || []).map(e => e.do), at = e => { const p = order.indexOf(e.do); return p < 0 ? 99 + WORDS.indexOf(e.do) : p; }; fx.sort((x, y) => at(x) - at(y)); if (fx.length) line.fx = fx;
        if ((ta && ta.or) || (tb && tb.or)){ line.or = (tb && tb.or) || ta.or; if (ta && tb && ta.or && tb.or && J(canon({ on, or: ta.or }).or) !== J(canon({ on, or: tb.or }).or)) line.or = { '?': [ta.or, tb.or].sort((x, y) => J(x) < J(y) ? -1 : 1) }; const o = tb && tb.or ? tb : ta; if (o.fx && o.fx.length) line.fx = strip({ fx: o.fx }).fx; else delete line.fx; }      // what stands beside the choice comes in any case (Childe of the Revolution) for (const k of ['body', 'terms']) if (tb && tb[k]) line[k] = tb[k];
        if ((ta && ta.merged) || (tb && tb.merged)) line.merged = true; if (ta && ta.s) line.s = ta.s; part = ta && ta._part; more = tb ? !!tb._more || !!(ta && ta.more && !ta._rest) : !!(ta && (ta.more || ta._rest)); part2 = ta && ta._rest; }      // a sentence that the text's reader could not read is said all the same when the definitions have the whole of it; what THEY have no word for is unsaid, and the text knows where it stands
      if (part && card.types.length > 1 && /^(modifier|reaction|combat|action|master)$/.test(part)) line.as = part; if (sent && on === 'play' && !line.s){ const s = T.placesOf(R, card, Object.assign({ _part: part }, line), sent); if (s.length) line.s = s; } if (more){ const at = part2 && part2.length ? part2 : line.s || []; line.rest = at.filter(i => !said1(sent[i], line, head)); if (line.s && at.some(i => !line.s.includes(i))) line.s = [...new Set(line.s.concat(at))].sort((x, y) => x - y); if (!line.rest.length && (line.s || []).length > 1) line.rest = line.s.slice(-1); }
      lines.push({ line: ordered(line), solo: !!solo, ones: one }); } }
  const mute = lines.filter(x => x.line.on !== 'play' && !x.line.s), free = sent && mute.length && R.inPlayUnread ? placed(R.inPlayUnread(card.text, card.types, card.name), sent) : []; if (free.length === 1) for (const x of mute){ x.line = ordered(Object.assign({}, x.line, { s: free }, Array.isArray(x.line.rest) ? { rest: free } : {})); }      // the text's reader has one sentence left, and the definitions have a line from it
  const taken = new Set([].concat(...lines.filter(x => x.line.on !== 'play').map(x => x.line.s || [])));      // a sentence of the card in play is none of its play
  for (const x of lines) if (x.line.on === 'play' && x.line.s && taken.size){ const s = x.line.s.filter(i => !taken.has(i)); if (s.length && s.length < x.line.s.length){ if (Array.isArray(x.line.rest)) x.line.rest = x.line.rest.filter(i => !taken.has(i)); x.line.s = s; } }
  return { head, headOnes: ones, lines, sentences: sent };
}

/* ---- a raw line's facts, one string a fact: what a verdict was given on, and is held against ---- */
function rawFacts(line){
  const o = {}, l = canon(Object.fromEntries(Object.entries(line).filter(([k, v]) => !(isObj(v) && v['?']) && k !== 'fx' && k !== 'or' && k !== 'rest' && k !== 's')));
  for (const k of FIELDS.concat(['as', 'body', 'terms', 'merged'])) if (l[k] !== undefined) o[k] = J(l[k]); for (const k of Object.keys(line)) if (isObj(line[k]) && line[k]['?']) o[k] = '?' + J(line[k]['?']);
  const put = (key, list) => { for (const e of list || []){ const k = key + e.do; (o[k] = o[k] || []).push(e['?'] ? '?' + J(e['?']) : J(canon({ on: line.on, fx: [e] }).fx[0])); } }; put('fx:', line.fx); if (Array.isArray(line.or)) line.or.forEach((x, i) => put('or' + i + ':', x.fx)); for (const k of Object.keys(o)) if (Array.isArray(o[k])) o[k] = o[k].sort().join(' '); return o;
}
/* the state of the witnesses on a card: what a reader had before him, and what has moved since */
const plain = l => { const q = {}; for (const k of Object.keys(l)){ if (isObj(l[k]) && l[k]['?']) continue; q[k] = k === 'fx' ? l.fx.filter(e => !e['?']) : l[k]; } return q; };      // a raw line without what they differ on
const rawMark = raw => hash(J([raw.head, raw.lines.map(x => rawFacts(x.line))]));
/* what both witnesses say now, and the reader's entry does not: [{ n (the settled line, null: none), f, is, now }]. Only facts that two witnesses have, and only when something has moved since he read it */
function movedSince(raw, s){
  if (!s || s.raw === rawMark(raw)) return []; const out = [];
  for (const on of KINDS){ const A = s.lines.map((l, n) => [l, n]).filter(x => x[0].on === on), B2 = raw.lines.filter(x => x.line.on === on && !x.solo);
    for (const [i, j] of L.align(A.map(x => x[0]), B2.map(x => plain(x.line)))){ if (j === null) continue; const x = B2[j], now = rawFacts(x.line); if (i === null){ out.push({ n: null, f: 'line', is: undefined, now: J(x.line) }); continue; } const is = rawFacts(A[i][0]);
      for (const f of new Set([...Object.keys(is), ...Object.keys(now)])){ if (is[f] === now[f] || x.ones.includes(f) || (now[f] || '')[0] === '?' || now[f] === undefined) continue; out.push({ n: A[i][1], f, is: is[f], now: now[f] }); } } }
  return out;
}
function assemble(c, s, R){   // one card -> { entry, stats, forgotten, raw }
  const { card } = c, raw = rawOf(c, R), st = { lines: 0, one: 0, solo: 0, open: 0, rest: 0 }, ask = [], h = hash(card.text), entry = { id: card.id, name: card.name, h: s ? s.h : h, t: card.types.map(t => TYPE[t]).filter(Boolean) }, head = Object.assign({}, raw.head, (s && s.head) || {});
  for (const k of HEAD){ if (isObj(head[k]) && head[k]['?']){ st.open++; ask.push(k); } else if (head[k] !== undefined && head[k] !== null) entry[k] = head[k]; }
  if (s){ entry.lines = s.lines; if (s.ask) ask.push(...s.ask); }
  else { const done = []; for (const x of raw.lines){ const l = {}, name = (x.line.on + ' ' + (x.line.at || []).join('+')).trim(); const open = f => { st.open++; ask.push(name + ': ' + f); };
      for (const k of Object.keys(x.line)){ const v = x.line[k]; if (isObj(v) && v['?']){ open(k); continue; } if (k === 'fx'){ const fx = v.filter(e => { if (e['?']) open('fx:' + e.do); return !e['?']; }); if (fx.length) l.fx = fx; continue; } l[k] = v; } if (x.solo) st.solo++; else st.one += x.ones.length; done.push(l); }
    const place = (l, i) => l.s && l.s.length ? l.s[0] : 1e3 + i, rest = done.filter(l => l.on !== 'play').map((l, i) => [l, place(l, i)]).sort((x, y) => x[1] - y[1]).map(x => x[0]); entry.lines = done.filter(l => l.on === 'play').concat(rest); }
  st.lines = entry.lines.length; st.rest = entry.lines.filter(l => l.rest).length; if (ask.length) entry.ask = [...new Set(ask)];
  const taken = new Set([].concat(...entry.lines.map(l => (l.s || []).concat(l.rest || [])))), forgotten = raw.sentences ? raw.sentences.map((_, i) => i).filter(i => !taken.has(i) && !said1(raw.sentences[i], entry.lines[0] || {}, entry)) : []; return { entry, stats: st, forgotten, raw };
}
function buildAll(o){
  const { all, commit, reader } = RD.readAll(o), S = o.settled || load('settled.json', {}), R = require(path.resolve(o.rules)), cards = [], raws = new Map(), sum = { lines: 0, one: 0, solo: 0, open: 0, rest: 0, forgotten: [], none: [], changed: [], read: 0, moved: [], unread: {} };
  for (const c of all){ const s = S[c.card.id], x = assemble(c, s, R); cards.push(x.entry); raws.set(c.card.id, x.raw); for (const k of ['lines', 'one', 'solo', 'open', 'rest']) sum[k] += x.stats[k]; if (x.forgotten.length) sum.forgotten.push([c.card.id, x.forgotten]); if (!x.entry.lines.length && !c.crypt) sum.none.push(c.card.name);
    if (!s){ if (String(c.card.text || '').trim()) sum.unread[c.wave] = (sum.unread[c.wave] || 0) + 1; continue; } sum.read++; if (s.h !== hash(c.card.text)){ sum.changed.push(c.card.name); continue; } const m = movedSince(x.raw, s); if (m.length) sum.moved.push([c.card.id, m]); }
  return { all, cards, sum, commit, reader, raws, S };
}
function fileText(b){ const head = { v: VERSION, made: { defs: 'zero-vtes ' + b.commit, reader: 'elysium-rules ' + b.reader, cards: b.cards.length, read: b.sum.read }, licence: LICENCE }; return JSON.stringify(head).slice(0, -1) + ',"cards":{\n' + b.cards.slice().sort((x, y) => x.id - y.id).map(c => JSON.stringify(String(c.id)) + ':' + JSON.stringify(c)).join(',\n') + '\n}}\n'; }
const settledText = S => '{\n' + Object.keys(S).sort((x, y) => x - y).map(id => JSON.stringify(id) + ':' + JSON.stringify(S[id])).join(',\n') + '\n}\n';
const tell = c => c.name + ' (' + c.id + ')\n    ' + c.text.replace(/\n/g, '\n    ') + ((c.rulings || []).length ? '\n    rulings: ' + c.rulings.map(x => x.text).join(' | ').slice(0, 900) : '');
/* one witness against the cards that have been read: { agree, G: { 'use fx:pool (other)': [[name, level, is, read]] }, cards } */
function against(b, who){
  const G = {}, bad = new Set(); let agree = 0; const put = (k, c, at, is, read) => { (G[k] = G[k] || []).push([c.name, at, is, read]); bad.add(c.id); };
  for (const c of b.all){ const s = b.S[c.card.id], W = c.W[who]; if (!s || !W || s.h !== hash(c.card.text)) continue;
    for (const on of KINDS){ const A = RD.linesOf({ lines: s.lines }, on), B2 = RD.linesOf(W, on).map(l => RD.level(strip(l), who, c.card));
      for (const [i, j] of L.align(A, B2)){ const x = i === null ? null : A[i], y = j === null ? null : B2[j]; if (!x){ put(on + ' line that is none', c.card, '', '', J(canon(y))); continue; } if (!y){ put(on + ' line missing', c.card, '', J(canon(x)), ''); continue; } const fx = L.facts(x), fy = L.facts(y); for (const f of [fx, fy]){ if (f.whose === '"mine"') delete f.whose; if (f.dir === 'false') delete f.dir; }
        for (const f of new Set([...Object.keys(fx), ...Object.keys(fy)])){ if (f === 'raw') continue; if (fx[f] === fy[f]){ agree++; continue; } put(on + ' ' + f + (fy[f] === undefined ? ' (silent)' : fx[f] === undefined ? ' (too much)' : ' (other)'), c.card, (x.at || []).join('+'), fx[f], fy[f]); } } } }
  return { agree, G, cards: bad.size };
}

function selfTest(){   // the way of a line through the generator, on lines of our own
  let n = 0, f = 0; const ok = (c, m) => { n++; if (!c){ f++; console.log('FAIL ' + m); } };
  const R = {}, card = { id: 1, name: 'X', text: 'A. B.', types: ['Master'], rulings: [] }, use = { on: 'use', who: { is: 'you' }, when: 'attempt', fx: [{ do: 'intercept', n: 1, to: 'aim' }] }, two = p => ({ card, wave: 1, W: { text: { lines: [use] }, defs: { lines: [use] } }, rows: [{ on: 'use', line: 0, field: 'who', state: 'agree', text: { is: 'you' }, defs: { is: 'you' } }, { on: 'use', line: 0, field: 'when', state: 'agree', text: 'attempt', defs: 'attempt' }, { on: 'use', line: 0, field: 'fx:intercept', state: 'agree', text: use.fx[0], defs: use.fx[0] }].concat(p), pairs: { use: [[0, 0]] } });
  const differ = { on: 'use', line: 0, field: 'price', state: 'differ', text: { lock: true }, defs: { lock: true, pool: 1 } }, agree = { on: 'use', line: 0, field: 'price', state: 'agree', text: { lock: true }, defs: { lock: true } };
  let e = assemble(two([differ]), null, R); ok(e.entry.ask && e.entry.ask[0] === 'use: price' && e.entry.lines[0].price === undefined && e.stats.open === 1, 'a fact on which they differ is left out and asked for'); ok(rawFacts(e.raw.lines[0].line).price[0] === '?', 'and the raw line keeps both values');
  e = assemble(two([agree]), null, R); ok(!e.entry.ask && J(e.entry.lines[0].price) === J({ lock: true }) && e.stats.one === 0, 'one on which they agree is written');
  const read = Object.assign({}, use, { price: { lock: true, pool: 1 } }), s = { h: hash(card.text), by: 'r', on: 'd', raw: rawMark(assemble(two([differ]), null, R).raw), lines: [read] };
  e = assemble(two([agree]), s, R); ok(J(e.entry.lines) === J([read]), 'a card that has been read stands as its reader left it, whatever a witness says'); ok(movedSince(assemble(two([differ]), null, R).raw, s).length === 0, 'nothing has moved: nothing to look at');
  let m = movedSince(e.raw, s); ok(m.length === 1 && m[0].f === 'price' && m[0].n === 0, 'both now say something else: named'); m = movedSince(assemble(two([Object.assign({}, agree, { state: 'one', defs: undefined })]), null, R).raw, s); ok(m.length === 0, 'one alone is no reason to look again');
  e = assemble(two([agree]), Object.assign({}, s, { h: '00000000' }), R); ok(e.entry.h === '00000000' && J(e.entry.lines) === J([read]), 'a text that has changed since: the entry stays, under the check number of the text it was read from');
  e = assemble(two([differ]), Object.assign({}, s, { head: { words: ['gun'] }, ask: ['use: when'] }), R); ok(J(e.entry.words) === '["gun"]' && J(e.entry.ask) === '["use: when"]', 'what the reader said of the card itself, and what he left open');
  const c = Object.assign(two([agree]), {}), g = against({ all: [c], S: { 1: s } }, 'text'); ok(g.cards === 1 && g.G['use price (silent)'], 'a witness held against what was read');
  console.log('cards/build --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { buildAll, assemble, rawOf, rawFacts, rawMark, movedSince, against, ordered, strip, fileText, settledText, tell, load, HEAD, KINDS, ORDER, VERSION };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, o = { zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', 'elysium-rules.js')), wave: +opt('--wave', 5), part: opt('--part'), card: opt('--card') };
  if (a.includes('--self-test')) process.exit(selfTest() ? 0 : 1); const known = /^--(check|read|card|todo|wave|max|moved|against|field|show|self-test|zero|rules|part|out|loose)$/, odd = a.find(x => x.startsWith('--') && !known.test(x)); if (odd){ console.error('cards/build.js: no such option ' + odd); process.exit(2); }
  const b = buildAll(o), max = +opt('--max', 30);
  if (o.card){ const c = b.cards[0]; if (!c){ console.error('no such card'); process.exit(1); } console.log(b.all[0].card.text + '\n'); const { lines, ...h } = c, s = b.S[c.id]; console.log(JSON.stringify(h) + (s ? '   read by ' + s.by + ', ' + s.on : '   nobody has read it')); lines.forEach((l, i) => console.log(i + ' ' + JSON.stringify(l) + (s && s.why && s.why[i] ? '   <- ' + s.why[i] : ''))); const r = b.raws.get(c.id); console.log('\nraw'); r.lines.forEach((x, i) => console.log(i + (x.solo ? ' (one witness) ' : ' ') + JSON.stringify(x.line) + (x.ones.length ? '   ~ ' + x.ones.join(', ') : ''))); process.exit(0); }
  if (a.includes('--moved')){ b.sum.moved.slice(0, max).forEach(([id, m]) => { const c = b.all.find(x => x.card.id === id).card; console.log(tell(c)); m.forEach(x => console.log('    ' + (x.n === null ? 'a line more' : '#' + x.n + ' ' + x.f) + ': ' + (x.is === undefined ? 'nothing' : x.is) + '  ->  ' + x.now)); console.log(''); }); console.log(b.sum.moved.length + ' cards that have been read, of which both witnesses now say something else'); process.exit(0); }
  if (a.includes('--against')){ const g = against(b, opt('--against')), F = opt('--field'), K = Object.keys(g.G).filter(k => !F || k.replace(/ \([a-z ]+\)$/, '').replace(/^\S+ /, '') === F || k === F).sort((x, y) => g.G[y].length - g.G[x].length); console.log(opt('--against') + ' against the ' + b.sum.read + ' cards that have been read: ' + g.agree + ' facts the same, something else on ' + g.cards + ' cards'); for (const k of K){ console.log(String(g.G[k].length).padStart(5) + '  ' + k); if (F || a.includes('--show')) g.G[k].slice(0, max).forEach(x => console.log('         ' + x[0] + (x[1] ? ' [' + x[1] + ']' : '') + '\n           is   ' + (x[2] || '-') + '\n           says ' + (x[3] || '-'))); } process.exit(0); }
  if (a.includes('--todo')){ let n = 0; for (const c of b.all){ if (b.S[c.card.id]) continue; const r = b.raws.get(c.card.id), D = r.lines.filter(x => J(x.line).includes('"?"')); if (!D.length) continue; if (n++ < max) console.log(tell(c.card) + '\n' + D.map(x => '    ' + JSON.stringify(x.line)).join('\n') + '\n'); } console.log(n + ' cards that nobody has read hold a difference'); process.exit(0); }
  const s = b.sum, un = Object.keys(s.unread).map(w => s.unread[w] + ' of wave ' + w).join(', '), line = b.cards.length + ' cards, ' + s.lines + ' lines · ' + s.read + ' cards read whole' + (un ? ' (not yet: ' + un + ')' : '') + (s.moved.length ? ', of ' + s.moved.length + ' both witnesses now say something else (--moved)' : '') + (s.changed.length ? ', the text of ' + s.changed.length + ' has changed since: ' + s.changed.slice(0, 20).join(', ') : '') + ' · on the others ' + s.solo + ' lines and ' + s.one + ' facts with one witness, ' + s.open + ' facts open · ' + s.rest + ' lines with words left in rest · ' + s.forgotten.length + ' cards with a sentence in no line' + (s.none.length ? ' · no line at all: ' + s.none.join(', ') : '');
  const txt = fileText(b), js = 'globalThis.ELYSIUM_CARDS = ' + txt.trimEnd() + ';\n';
  if (a.includes('--check')){ const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt && fs.readFileSync(OUTJS, 'utf8') === js, N = +opt('--read', 0), late = Object.keys(s.unread).filter(w => +w <= N); console.log((same && !late.length ? 'PASS' : 'FAIL') + ' cards/build --check: ' + (same ? '' : 'the file is not what its sources make · ') + (late.length ? 'cards of wave ' + late.join(', ') + ' that nobody has read · ' : '') + line); process.exit(same && !late.length ? 0 : 1); }
  const dir = opt('--out'); fs.writeFileSync(dir ? path.join(dir, 'elysium-cards.json') : OUT, txt); fs.writeFileSync(dir ? path.join(dir, 'elysium-cards.js') : OUTJS, js); console.log('written: ' + (txt.length / 1024).toFixed(0) + ' kB, ' + (require('zlib').gzipSync(txt).length / 1024).toFixed(0) + ' kB packed\n' + line);
}
