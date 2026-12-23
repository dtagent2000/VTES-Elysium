#!/usr/bin/env node
'use strict';
/* cards/build.js -- THE GENERATOR of the shared card file (planning/SPEC-A-cards.md, sections 6 and 7): `elysium-cards.json` and its twin for a page opened from disk, `elysium-cards.js`.
   It asks the three witnesses (cards/readings.js) and makes of what they say one RAW LINE for each printed line: a fact on which every witness that speaks agrees, or of which only one speaks, stands there as it
   is; a fact on which they differ stands as `{ "?": [every value, once] }`, without a word of who said which. Then:
     1. a verdict (cards/verdicts.json) given on that raw line     the line is the verdict's
     2. a raw line without a "?"                                   it is written as it stands, and the report counts the facts with one witness
     3. a "?" that is listed as open (cards/open.json)              the fact is left out, and the card's `ask` names it
     4. a "?" that nobody has settled or listed                    THE BUILD STOPS and prints the card's text, the values and its rulings
   A verdict is `{ card, was, is, why, by, on }`: the raw line as it was read, and the line as it has to be (`is: null`: no such line; `was: null`: a line that no witness had). A witness may move afterwards. As
   long as every fact of the line is what it was, or what the verdict says, the verdict holds; when all of them are what it says it is fulfilled; when one says a third thing it is VOID, and the build stops until
   somebody has read the card again. What the words do not carry is no fact: the line's `rest` holds the places of its sentences, so that a helper shows them and a bot asks.
   A card whose text KRCG has changed since the file was made keeps its entry as it is, and is named; `--texts` reads it anew.

   Usage (from bot/): node cards/build.js                write both files
                      node cards/build.js --check        make them again in memory and compare: the same bytes, or exit 1
                      node cards/build.js --open         list what differs and has no verdict as open (cards/open.json)
                      node cards/build.js --loose --out DIR     a scratch copy in DIR: whatever differs is left out and named in `ask`, settled or not
                      node cards/build.js --todo [--wave N] [--max N]     the lines that stop the build, with the card's text and rulings
                      node cards/build.js --card NAME    the entry as it would be written, and the raw lines behind it
                      node cards/build.js --self-test                          [--zero DIR] [--rules FILE] [--texts] */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lines.js'), RD = require('./readings.js'), T = require('./text.js');
const { J, canon, hash, isObj, FIELDS, WORDS } = L;
const HERE = f => path.join(__dirname, f), OUT = path.join(__dirname, '..', 'elysium-cards.json'), OUTJS = path.join(__dirname, '..', 'elysium-cards.js');
const VERSION = 1, ORDER = ['on', 'at', 'any', 'merged', 's', 'as', 'who', 'req', 'there', 'price', 'aim', 'goes', 'later', 'act', 'st', 'dir', 'when', 'whose', 'if', 'early', 'lim', 'body', 'terms', 'fx', 'or', 'rest'];
const KINDS = ['play', 'use', 'then', 'holds'], HEAD = ['words', 'unique', 'trifle', 'outOfTurn', 'burnOption', 'body'], WHO = ['sect', 'title', 'serves', 'circle', 'merged'];      // WHO: a crypt card's own
const TYPE = { 'Master': 'master', 'Event': 'event', 'Action': 'action', 'Political Action': 'political', 'Equipment': 'equip', 'Retainer': 'retain', 'Ally': 'ally', 'Action Modifier': 'mod', 'Reaction': 'react', 'Combat': 'combat', 'Power': 'power', 'Conviction': 'conviction', 'Vampire': 'vampire', 'Imbued': 'imbued' };
const LICENCE = 'Card facts of Elysium. Read from the card texts of KRCG (Vampire: The Eternal Struggle, Dark Pack) and checked against the card definitions of zero-vtes (https://github.com/lionel-panhaleux/zero-vtes), Copyright (c) Lionel Panhaleux, MIT License: Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';

const load = (f, d) => { try { return JSON.parse(fs.readFileSync(HERE(f), 'utf8')); } catch (e){ if (e.code === 'ENOENT') return d; throw new Error('cards/' + f + ': ' + e.message); } };
const strip = l => { const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_' && k !== 'raw' && k !== 'more') q[k] = l[k]; return q; };
const ordered = l => { const q = {}; for (const k of ORDER) if (l[k] !== undefined && l[k] !== null && !(k === 'at' && l.on !== 'play' && !l.at.length)) q[k] = l[k]; return q; };

/* ---- what the witnesses say, as raw lines: [{ line, solo, ones: [fields with one witness] }] and the card's head ---- */
const said = r => { const m = new Map(); for (const w of ['text', 'defs', 'hand']) if (r[w] !== undefined) m.set(J(r[w]), r[w]); return [...m].sort((a, b) => a[0] < b[0] ? -1 : 1).map(x => x[1]); };
const placed = (list, sent) => [...new Set([].concat(list || []).map(u => typeof u === 'number' ? u : sent.indexOf(u && u.txt !== undefined ? u.txt : u)).filter(i => i >= 0))];
function rawOf(c, R){
  const { card, W } = c, head = {}, lines = [], ones = [], sent = R.sentences ? R.sentences(card.text) : null;
  for (const r of c.rows) if (r.on === 'card'){ const v = said(r); if (v.length > 1) head[r.field] = { '?': v }; else if (v[0] !== null){ head[r.field] = v[0]; if (r.state === 'one') ones.push(r.field); } }
  for (const on of KINDS){ const a = RD.linesOf(W.text, on), b = RD.linesOf(W.defs, on), by = new Map(); for (const r of c.rows) if (r.on === on) by.set(r.line, (by.get(r.line) || []).concat(r));
    for (const [n, rows] of by){ const solo = rows.find(r => r.field === 'line'); let line, part, more, one = [];
      if (solo){ const src = solo.text !== undefined ? a[+n] : b[+String(n).slice(1)]; line = Object.assign({ on }, strip(solo.text !== undefined ? solo.text : solo.defs)); more = !!(src && (src._more || src.more)); part = src && src._part; }
      else { const pair = c.pairs && c.pairs[on] && c.pairs[on].find(p => p[0] === n), ta = a[n], tb = pair && pair[1] !== null ? b[pair[1]] : null, fx = []; line = { on };
        for (const r of rows){ const v = said(r), f = r.field; if (r.state === 'one') one.push(f);
          if (/^fx:/.test(f)){ const w = f.slice(3); if (v.length > 1) fx.push({ do: w, '?': v }); else if (v[0] !== null) for (const e of [].concat(v[0])) fx.push(Object.assign({ do: w }, e)); continue; }
          if (v.length > 1){ line[f] = { '?': v }; continue; } if (v[0] === null) continue; const own = r.text !== undefined ? ta : r.defs !== undefined ? tb : null; let x = own && isObj(own[f]) ? Object.assign({}, own[f]) : v[0];
          if (f === 'aim' && ta && ta.aim && isObj(x)) for (const k of ['for', 'may', 'raw']) if (ta.aim[k] !== undefined && x[k] === undefined) x = Object.assign({}, x, { [k]: ta.aim[k] }); if ((f === 'who' || f === 'req') && ta && ta[f] && ta[f].raw && isObj(x) && !x.raw) x = Object.assign({ raw: ta[f].raw }, x); line[f] = x; }
        const order = ((tb && tb.fx) || (ta && ta.fx) || []).map(e => e.do), at = e => { const p = order.indexOf(e.do); return p < 0 ? 99 + WORDS.indexOf(e.do) : p; }; fx.sort((x, y) => at(x) - at(y)); if (fx.length) line.fx = fx;
        if ((ta && ta.or) || (tb && tb.or)){ line.or = (tb && tb.or) || ta.or; if (ta && tb && ta.or && tb.or && J(canon({ on, or: ta.or }).or) !== J(canon({ on, or: tb.or }).or)) line.or = { '?': [ta.or, tb.or].sort((x, y) => J(x) < J(y) ? -1 : 1) }; delete line.fx; } for (const k of ['body', 'terms']) if (tb && tb[k]) line[k] = tb[k];
        if ((ta && ta.merged) || (tb && tb.merged)) line.merged = true; if (ta && ta.s) line.s = ta.s; part = ta && ta._part; more = !tb ? !!(ta && ta.more) : !!tb._more && !(ta && ta.s && !ta.more); }
      if (part && card.types.length > 1 && /^(modifier|reaction|combat|action|master)$/.test(part)) line.as = part; if (sent && on === 'play' && !line.s){ const s = T.placesOf(R, card, Object.assign({ _part: part }, line), sent); if (s.length) line.s = s; } if (more) line.rest = line.s || [];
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
/* does the verdict still speak of this line? 'as' it was, 'done' (all it says has come true), 'part' (some of it), or null */
function holds(raw, v){
  if (raw.on !== v.was.on) return null; const now = rawFacts(raw), was = rawFacts(v.was), is = v.is ? rawFacts(v.is) : null; let old = 0, fresh = 0;
  for (const k of new Set([...Object.keys(now), ...Object.keys(was), ...Object.keys(is || {})])){ const n = now[k], w = was[k], i = is ? is[k] : undefined; if (n === w && n === i) continue; if (n === w) old++; else if (is && n === i) fresh++; else return null; } return !fresh ? 'as' : old ? 'part' : 'done';
}
/* the raw lines of a card with its verdicts laid on: { lines, stops, count } */
function settle(raw, verdicts){
  const lines = raw.lines.map(x => Object.assign({}, x)), stops = [], count = { verdict: 0, fulfilled: 0 }, free = new Set(lines.keys());
  for (const v of verdicts.filter(v => v.was)){ let at = -1; for (const want of ['as', 'done', 'part']){ at = [...free].find(i => holds(lines[i].line, v) === want); if (at === undefined) at = -1; if (at >= 0) break; }
    if (at < 0){ if (!v.is){ count.fulfilled++; continue; } if (lines.some((x, i) => free.has(i) && J(rawFacts(x.line)) === J(rawFacts(v.is)))){ count.fulfilled++; continue; } stops.push({ why: 'the verdict of ' + v.on + ' finds no line it was given on', v }); continue; }
    free.delete(at); count.verdict++; if (v.is && J(rawFacts(lines[at].line)) === J(rawFacts(v.is))) count.fulfilled++; lines[at] = v.is ? { line: ordered(v.is), read: true } : null; }
  for (const v of verdicts.filter(v => !v.was)){ const at = [...free].find(i => J(rawFacts(lines[i].line)) === J(rawFacts(v.is))); if (at !== undefined){ free.delete(at); count.fulfilled++; } else lines.push({ line: ordered(v.is), read: true }); count.verdict++; }
  return { lines: lines.filter(Boolean), stops, count };
}
const openKey = (card, x, f) => card.id + ' ' + (x ? x.on + ' ' + (x.at || []).join('+') + ' ' : 'card ') + f;
function assemble(c, all, OPEN, R){   // one card -> { entry, stops, ask, stats }
  const { card, crypt } = c, raw = rawOf(c, R), mine = all.filter(v => v.card === card.id), H = mine.find(v => v.head), st = { lines: 0, one: 0, solo: 0, verdict: 0, fulfilled: 0, open: 0, rest: 0 }, stops = [], ask = [];
  const entry = { id: card.id, name: card.name, h: hash(card.text), t: card.types.map(t => TYPE[t]).filter(Boolean) }, head = H ? H.is : raw.head; if (H){ st.verdict++; const a = J(raw.head); if (a === J(H.is)) st.fulfilled++; else if (a !== J(H.was)) stops.push({ why: 'the verdict of ' + H.on + ' on the card itself was given on something else', v: H }); }
  const open = (x, f, val) => { if (OPEN && !OPEN.has(openKey(card, x, f))){ stops.push({ why: 'nobody has read this difference', x, f, val }); return; } st.open++; ask.push((x ? x.on + (x.at && x.at.length ? ' ' + x.at.join('+') : '') + ': ' : '') + f); };
  for (const k of HEAD.concat(WHO)){ if (isObj(head[k]) && head[k]['?']) open(null, k, head[k]['?']); else if (head[k] !== undefined) entry[k] = head[k]; }
  const S = settle(raw, mine.filter(v => !v.head)); st.verdict += S.count.verdict; st.fulfilled += S.count.fulfilled; stops.push(...S.stops); const done = [];
  for (const x of S.lines){ const l = {}; for (const k of Object.keys(x.line)){ const v = x.line[k]; if (isObj(v) && v['?']){ open(x.line, k, v['?']); continue; } if (k === 'fx'){ const fx = v.filter(e => { if (e['?']) open(x.line, 'fx:' + e.do, e['?']); return !e['?']; }); if (fx.length) l.fx = fx; continue; } l[k] = v; } if (!x.read){ if (x.solo) st.solo++; else st.one += x.ones.length; } st.lines++; if (l.rest) st.rest++; done.push(l); }
  const play = done.filter(l => l.on === 'play'), place = (l, i) => l.s && l.s.length ? l.s[0] : 1e3 + i, rest = done.filter(l => l.on !== 'play').map((l, i) => [l, place(l, i)]).sort((x, y) => x[1] - y[1]).map(x => x[0]); entry.lines = play.concat(rest); if (ask.length) entry.ask = [...new Set(ask)];
  const taken = new Set([].concat(...entry.lines.map(l => (l.s || []).concat(Array.isArray(l.rest) ? l.rest : [])))), forgotten = raw.sentences ? raw.sentences.map((_, i) => i).filter(i => !taken.has(i)) : []; return { entry, stops: stops.map(s => Object.assign(s, { c })), stats: st, forgotten, raw };
}
const mark = e => hash(J([/vampire|imbued/.test(e.t) ? {} : Object.fromEntries(HEAD.map(k => [k, e[k]])), e.lines.map(l => rawFacts(l)), e.lines.map(l => [l.s, l.rest])]));      // an entry as a reader left it: cards/read.json keeps the mark, and whatever has moved since is read again. A crypt card's own facts are left out: two witnesses have each of them, and they are compared as a table
function buildAll(o){
  const { all, commit, reader } = RD.readAll(o), V = o.verdicts || load('verdicts.json', []), OPEN = o.loose ? null : new Set(load('open.json', [])), R = require(path.resolve(o.rules)), by = new Map(), cards = [], stops = [], raws = new Map(), READ = load('read.json', {}), sum = { lines: 0, one: 0, solo: 0, verdict: 0, fulfilled: 0, open: 0, rest: 0, forgotten: [], none: [], kept: [], read: 0, moved: [] };
  for (const v of V) by.set(v.card, (by.get(v.card) || []).concat(v)); const was = !o.texts && !o.loose && fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')).cards : {};
  for (const c of all){ const old = was[c.card.id]; if (old && old.h !== hash(c.card.text)){ sum.kept.push(c.card.name); cards.push(old); continue; }
    const x = assemble(c, by.get(c.card.id) || [], OPEN, R); cards.push(x.entry); stops.push(...x.stops); raws.set(c.card.id, x.raw); { const m = READ[c.card.id]; if (m){ if (m.e === mark(x.entry)) sum.read++; else sum.moved.push(c.card.id); } } for (const k of ['lines', 'one', 'solo', 'verdict', 'fulfilled', 'open', 'rest']) sum[k] += x.stats[k]; if (x.forgotten.length) sum.forgotten.push([c.card.id, x.forgotten]); if (!x.entry.lines.length && !c.crypt) sum.none.push(c.card.name); }
  if (!o.card && !o.part && (o.wave || 5) >= 5) for (const id of Object.keys(was)) if (!all.some(c => String(c.card.id) === id)) cards.push(was[id]);      // a card KRCG no longer lists keeps its entry
  return { all, cards, stops, sum, commit, reader, raws, V, READ };
}
function fileText(b){ const head = { v: VERSION, made: { defs: 'zero-vtes ' + b.commit, reader: 'elysium-rules ' + b.reader, cards: b.cards.length }, licence: LICENCE }; return JSON.stringify(head).slice(0, -1) + ',"cards":{\n' + b.cards.slice().sort((x, y) => x.id - y.id).map(c => JSON.stringify(String(c.id)) + ':' + JSON.stringify(c)).join(',\n') + '\n}}\n'; }
function tell(s){ const c = s.c.card; return c.name + ' (' + c.id + ')' + (s.x ? ' ' + s.x.on + ' ' + (s.x.at || []).join('+') : '') + (s.f ? ' ' + s.f : '') + ' -- ' + s.why + '\n    ' + c.text.replace(/\n/g, '\n    ') + (s.val ? '\n    ' + s.val.map(v => v === null ? 'none' : JSON.stringify(v)).join('   or   ') : '') + (s.v ? '\n    was ' + JSON.stringify(s.v.was) + '\n    is  ' + JSON.stringify(s.v.is) + '  (' + s.v.why + ')' : '') + ((c.rulings || []).length ? '\n    rulings: ' + c.rulings.map(x => x.text).join(' | ').slice(0, 900) : ''); }

function selfTest(){   // the way of a line through the generator, on lines of our own
  let n = 0, f = 0; const ok = (c, m) => { n++; if (!c){ f++; console.log('FAIL ' + m); } };
  const raw = { on: 'use', who: { is: 'you' }, price: { '?': [{ lock: true }, { lock: true, pool: 1 }] }, when: 'attempt', fx: [{ do: 'intercept', n: 1, to: 'aim' }] }, is = { on: 'use', who: { is: 'you' }, price: { lock: true, pool: 1 }, when: 'attempt', fx: [{ do: 'intercept', n: 1, to: 'aim' }] }, v = { card: 1, was: raw, is, why: 's2', by: 'reader', on: '2026-12-23' };
  const go = (lines, V) => settle({ lines: lines.map(line => ({ line, ones: [] })) }, V), line = (o, p) => Object.assign({}, o, p);
  let s = go([raw], [v]); ok(J(s.lines[0].line) === J(is) && !s.stops.length && s.count.verdict === 1 && s.count.fulfilled === 0, 'a verdict settles the line it was given on');
  s = go([is], [v]); ok(!s.stops.length && s.count.fulfilled === 1 && J(s.lines[0].line) === J(is), 'a witness has come round to it: fulfilled');
  s = go([line(raw, { price: { '?': [{ lock: true }, { blood: 1 }] } })], [v]); ok(s.stops.length === 1, 'a third thing: void, and the build stops');
  s = go([line(raw, { when: 'any' })], [v]); ok(s.stops.length === 1, 'another fact of the line has moved: void as well');
  s = go([raw, line(raw, { price: { lock: true }, when: 'action' })], [v]); ok(!s.stops.length && s.lines.length === 2 && J(s.lines[1].line.price) === J({ lock: true }), 'the line beside it is left alone');
  s = go([raw], [{ card: 1, was: raw, is: null, why: 'x', on: 'd' }]); ok(s.lines.length === 0 && !s.stops.length, 'a line that is none is taken out'); s = go([], [{ card: 1, was: raw, is: null, why: 'x', on: 'd' }]); ok(!s.stops.length && s.count.fulfilled === 1, 'and stays out when no witness has it any more');
  s = go([raw], [{ card: 1, was: null, is, why: 'x', on: 'd' }]); ok(s.lines.length === 2, 'a line that no witness had is put in'); s = go([is], [{ card: 1, was: null, is, why: 'x', on: 'd' }]); ok(s.lines.length === 1 && s.count.fulfilled === 1, 'once, when a witness has found it since');
  const c = { card: { id: 1, name: 'X', text: 'A. B.', types: ['Master'], rulings: [] }, W: { text: { lines: [raw] }, defs: { lines: [] } }, rows: [{ on: 'use', line: 0, field: 'price', state: 'differ', text: { lock: true }, defs: { lock: true, pool: 1 } }, { on: 'use', line: 0, field: 'when', state: 'one', text: 'attempt' }], pairs: { use: [[0, null]] } };
  let e = assemble(c, [], new Set(), {}); ok(e.stops.length === 1 && e.stops[0].f === 'price', 'a difference nobody has read stops the build'); e = assemble(c, [], new Set(['1 use  price']), {}); ok(!e.stops.length && e.entry.ask && e.entry.lines[0].price === undefined, 'one that is listed as open is left out and asked for'); e = assemble(c, [], null, {}); ok(!e.stops.length && e.entry.ask.length === 1, 'and so is every one in a loose copy');
  console.log('cards/build --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { mark, buildAll, assemble, rawOf, rawFacts, holds, settle, openKey, ordered, fileText, tell, load, HEAD, KINDS, ORDER, VERSION };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, o = { zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', 'elysium-rules.js')), wave: +opt('--wave', 5), part: opt('--part'), card: opt('--card'), loose: a.includes('--loose'), texts: a.includes('--texts') };
  if (a.includes('--self-test')) process.exit(selfTest() ? 0 : 1);
  const b = buildAll(o);
  if (o.card){ const c = b.cards[0]; if (!c){ console.error('no such card'); process.exit(1); } console.log(b.all[0].card.text + '\n'); const { lines, ...h } = c; console.log(JSON.stringify(h)); lines.forEach((l, i) => console.log(i + ' ' + JSON.stringify(l))); const r = b.raws.get(c.id); if (r){ console.log('\nraw'); r.lines.forEach((x, i) => console.log(i + (x.solo ? ' (one witness) ' : ' ') + JSON.stringify(x.line))); } b.stops.forEach(s => console.log('! ' + (s.x ? s.x.on + ' ' : '') + (s.f || '') + ': ' + s.why)); process.exit(0); }
  if (a.includes('--open')){ const k = [...new Set(b.stops.filter(s => s.f).map(s => openKey(s.c.card, s.x, s.f)).concat(load('open.json', []).filter(k => b.cards.some(c => k.startsWith(c.id + ' ') && (c.ask || []).length))))].sort(); fs.writeFileSync(HERE('open.json'), JSON.stringify(k).replace(/","/g, '",\n"') + '\n'); console.log(k.length + ' differences listed as open'); process.exit(0); }
  if (a.includes('--todo')){ b.stops.slice(0, +opt('--max', 30)).forEach(s => console.log(tell(s) + '\n')); console.log(b.stops.length + ' to read'); process.exit(0); }
  const s = b.sum, line = b.cards.length + ' cards, ' + s.lines + ' lines · ' + s.verdict + ' verdicts (' + s.fulfilled + ' fulfilled) · ' + s.solo + ' lines and ' + s.one + ' facts with one witness · ' + s.open + ' facts open · ' + s.rest + ' lines with words left in rest · ' + s.forgotten.length + ' cards with a sentence in no line · ' + s.none.length + ' library cards without a line · ' + s.read + ' cards read whole' + (s.moved.length ? ', ' + s.moved.length + ' more have moved since (read.js --sheet --what moved)' : '') + (s.kept.length ? ' · kept as they were, their text has changed: ' + s.kept.join(', ') : '');
  if (b.stops.length){ b.stops.slice(0, +opt('--max', 12)).forEach(x => console.log(tell(x) + '\n')); console.log('THE BUILD STOPS: ' + b.stops.length + ' differences nobody has settled or listed.\n' + line); process.exit(1); }
  const txt = fileText(b), js = 'globalThis.ELYSIUM_CARDS = ' + txt.trimEnd() + ';\n';
  if (a.includes('--check')){ const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt && fs.readFileSync(OUTJS, 'utf8') === js; console.log((same ? 'PASS' : 'FAIL') + ' cards/build --check: ' + line); process.exit(same ? 0 : 1); }
  const dir = opt('--out'); fs.writeFileSync(dir ? path.join(dir, 'elysium-cards.json') : OUT, txt); fs.writeFileSync(dir ? path.join(dir, 'elysium-cards.js') : OUTJS, js); console.log('written: ' + (txt.length / 1024).toFixed(0) + ' kB, ' + (require('zlib').gzipSync(txt).length / 1024).toFixed(0) + ' kB packed\n' + line);
}
