#!/usr/bin/env node
'use strict';
/* cards/build.js -- THE GENERATOR of the shared card file (planning/SPEC-A-cards.md, sections 6 and 7): `elysium-cards.json` and its twin for a page opened from disk, `elysium-cards.js`.
   It asks the three witnesses (cards/readings.js), and for each fact of each printed line:
     1. the witnesses that speak agree          the value is written
     2. they differ, and a verdict holds        the verdict's value (cards/verdicts.json)
     3. they differ, and the difference is open   the fact is left out, and the card's `ask` names it (cards/open.json: known, not read yet)
     4. they differ, and nobody has listed it   THE BUILD STOPS and prints the card's text, the values and the rulings that name the card
     5. only one speaks                         the value is written, and the report counts it
   A verdict was given on what the witnesses said then. When one comes round to it, it is fulfilled; when one says a third thing, it is void and the build stops until somebody has read the card again.
   What the words do not say whole is no fact: the line's `rest` holds the places of its sentences, so that a helper shows them and a bot asks.

   Usage (from bot/): node cards/build.js                write both files and the report (cards/REPORT.md)
                      node cards/build.js --check        write them again in memory and compare: the same bytes, or exit 1
                      node cards/build.js --open         list what differs and is not settled as open (cards/open.json); part of a lot, never of a release by itself
                      node cards/build.js --todo [--wave N] [--field F] [--max N]     the open differences with the card's text and rulings, for a reader
                      node cards/build.js --card NAME    the entry as it would be written, and what stands behind each fact
                      node cards/build.js --self-test                          [--zero DIR] [--rules FILE] */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lines.js'), RD = require('./readings.js'), T = require('./text.js');
const { J, facts, hash, isObj, FIELDS, WORDS } = L;
const HERE = f => path.join(__dirname, f), OUT = path.join(__dirname, '..', 'elysium-cards.json'), OUTJS = path.join(__dirname, '..', 'elysium-cards.js');
const VERSION = 1, ORDER = ['on', 'at', 'any', 'merged', 's', 'as', 'who', 'req', 'there', 'price', 'aim', 'goes', 'later', 'act', 'st', 'dir', 'when', 'whose', 'if', 'early', 'lim', 'body', 'terms', 'fx', 'or', 'rest'];
const TYPE = { 'Master': 'master', 'Event': 'event', 'Action': 'action', 'Political Action': 'political', 'Equipment': 'equip', 'Retainer': 'retain', 'Ally': 'ally', 'Action Modifier': 'mod', 'Reaction': 'react', 'Combat': 'combat', 'Power': 'power', 'Conviction': 'conviction', 'Vampire': 'vampire', 'Imbued': 'imbued' };
const AS = { modifier: 'modifier', reaction: 'reaction', combat: 'combat', action: 'action', master: 'master' };
const LICENCE = 'Card facts of Elysium. Read from the card texts of KRCG (Vampire: The Eternal Struggle, Dark Pack) and checked against the card definitions of zero-vtes (https://github.com/lionel-panhaleux/zero-vtes), Copyright (c) Lionel Panhaleux, MIT License: Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.';

const load = (f, d) => { try { return JSON.parse(fs.readFileSync(HERE(f), 'utf8')); } catch (e){ return d; } };
const keyOf = r => r.id + ' ' + r.on + ' ' + r.line + ' ' + r.field, said = r => { const o = {}; for (const w of ['text', 'defs', 'hand']) if (r[w] !== undefined) o[w] = r[w]; return o; };
/* the verdict of a row: { is } when it holds, { void } when a witness says a third thing. A witness that has gone silent changes nothing */
function judge(r, v){
  if (!v) return null; const now = said(r), was = v.said || {}, is = J(v.is === undefined ? null : v.is); let fulfilled = true;
  for (const w of Object.keys(now)){ const n = J(now[w]); if (n === is) continue; fulfilled = false; if (was[w] === undefined || n !== J(was[w])) return { void: w }; } return { is: v.is, fulfilled };
}
const strip = l => { const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_' && k !== 'raw' && k !== 'more') q[k] = l[k]; return q; };
function assemble(c, V, OPEN, R){   // one card -> { entry, stop: [], ask: [], stats }
  const { card, W, crypt } = c, st = { agree: 0, one: 0, alone: {}, verdict: 0, fulfilled: 0, open: 0, rest: 0 }, stop = [], ask = [], rows = new Map(c.rows.map(r => [r.on + ' ' + r.line + ' ' + r.field, r]));
  const settle = r => { if (r.state === 'agree'){ st.agree++; return { v: r.text !== undefined ? r.text : r.defs !== undefined ? r.defs : r.hand, by: r.text !== undefined ? 'text' : r.defs !== undefined ? 'defs' : 'hand' }; }
    const v = V.get(keyOf(r)), j = judge(r, v); if (j && j.void){ stop.push({ r, why: 'the verdict of ' + v.on + ' is void: ' + j.void + ' says a third thing' }); return null; } if (j){ st.verdict++; if (j.fulfilled) st.fulfilled++; return { v: j.is === undefined ? null : j.is, by: 'verdict' }; }
    if (r.state === 'one'){ const w = r.text !== undefined ? 'text' : r.defs !== undefined ? 'defs' : 'hand'; st.one++; st.alone[w] = (st.alone[w] || 0) + 1; return { v: r[w], by: w }; }
    if (OPEN.has(keyOf(r))){ st.open++; return { open: true }; } stop.push({ r, why: 'a new difference' }); return null; };
  const entry = { id: card.id, name: card.name, h: hash(card.text), t: card.types.map(t => TYPE[t]).filter(Boolean) };
  if (!crypt) for (const k of ['words', 'unique', 'trifle', 'outOfTurn', 'burnOption', 'body']){ const r = rows.get('card null ' + k); if (!r) continue; const x = settle(r); if (x && x.open) ask.push('card: ' + k); else if (x && x.v !== null) entry[k] = x.v; }
  const lines = [], A = (W.text && W.text.lines) || [], B = (W.defs && W.defs.lines) || [], sent = R.sentences ? R.sentences(card.text) : null;
  for (const on of ['play', 'use', 'then', 'holds']){ const a = A.filter(l => l.on === on), b = B.filter(l => l.on === on), seen = new Set();
    for (const r of c.rows.filter(r => r.on === on)){ if (seen.has(r.line)) continue; seen.add(r.line); const mine = c.rows.filter(x => x.on === on && x.line === r.line), solo = mine.find(x => x.field === 'line');
      let line; if (solo){ const x = settle(solo); if (!x || x.open || x.v === null){ if (x && x.open) ask.push(on + ' ' + r.line + ': line'); continue; } line = Object.assign({ on }, strip(x.v)); const src = solo.text !== undefined ? a[+r.line] : b[+String(r.line).slice(1)]; if (src && (src._more || src.more)) line._rest = true; if (src && src._part) line._part = src._part; }
      else { line = { on }; const i = typeof r.line === 'number' ? r.line : null, ta = i === null ? null : a[i], pair = c.pairs && c.pairs[on] && c.pairs[on].find(p => p[0] === i), tb = pair && pair[1] !== null ? b[pair[1]] : null, by = {};
        for (const x of mine){ const s = settle(x); if (!s) continue; if (s.open){ ask.push(on + ' ' + r.line + ': ' + x.field); continue; } if (s.v === null) continue; by[x.field] = s; }
        for (const f of Object.keys(by)){ const s = by[f], own = s.by === 'text' ? ta : s.by === 'defs' ? tb : null; if (/^fx:/.test(f)) continue; let v = s.v; if (own && isObj(own[f]) && s.by !== 'verdict') v = Object.assign({}, own[f]); if (f === 'aim' && ta && ta.aim && isObj(v)){ for (const k of ['for', 'may', 'raw']) if (ta.aim[k] !== undefined && v[k] === undefined) v = Object.assign({}, v, { [k]: ta.aim[k] }); } if ((f === 'who' || f === 'req') && ta && ta[f] && ta[f].raw && isObj(v) && !v.raw) v = Object.assign({ raw: ta[f].raw }, v); line[f] = v; }
        const fx = []; for (const w of WORDS.concat(Object.keys(by).filter(f => /^fx:/.test(f)).map(f => f.slice(3)).filter(w => !WORDS.includes(w)))){ const s = by['fx:' + w]; if (!s) continue; for (const e of [].concat(s.v)) fx.push(Object.assign({ do: w }, e)); }
        const order = ((tb && tb.fx) || (ta && ta.fx) || []).map(e => e.do); fx.sort((x, y) => { const p = order.indexOf(x.do), q = order.indexOf(y.do); return (p < 0 ? 99 : p) - (q < 0 ? 99 : q); }); if (fx.length) line.fx = fx;
        if (tb && tb.or && ta && ta.or && J(ta.or) === J(tb.or)) line.or = tb.or; else if ((ta && ta.or) || (tb && tb.or)) line.or = ((ta && ta.or) || tb.or); if (line.or) delete line.fx; for (const k of ['body', 'terms']) if (tb && tb[k]) line[k] = tb[k]; if ((ta && ta.merged) || (tb && tb.merged)) line.merged = true;
        if (ta && ta.s) line.s = ta.s; if (ta && ta._part) line._part = ta._part; if (!tb || tb._more || (ta && ta.more && !(tb && !tb._more))) line._rest = true; }
      if (line._part && card.types.length > 1 && AS[line._part]) line.as = AS[line._part]; if (sent && on === 'play' && !line.s){ const s = T.placesOf(R, card, line, sent); if (s.length) line.s = s; }
      if (line._rest){ st.rest++; if (line.s) line.rest = line.s; else line.rest = []; } delete line._rest; delete line._part; const q = {}; for (const k of ORDER) if (line[k] !== undefined && line[k] !== null && !(k === 'at' && on !== 'play' && !line.at.length)) q[k] = line[k]; lines.push(q); } }
  const play = lines.filter(l => l.on === 'play'), rest = lines.filter(l => l.on !== 'play').map((l, i) => [l, l.s && l.s.length ? l.s[0] : 1e3 + i]).sort((x, y) => x[1] - y[1]).map(x => x[0]); entry.lines = play.concat(rest); if (ask.length) entry.ask = ask;
  const taken = new Set([].concat(...entry.lines.map(l => l.s || []))), forgotten = sent ? sent.map((_, i) => i).filter(i => !taken.has(i)) : []; return { entry, stop, stats: st, forgotten };
}
function buildAll(o){
  const { all, commit, reader } = RD.readAll(o), V = new Map((load('verdicts.json', [])).map(v => [v.card + ' ' + v.line + ' ' + v.field, v])), OPEN = new Set(load('open.json', [])), R = require(path.resolve(o.rules)), cards = [], stops = [], sum = { agree: 0, one: 0, alone: {}, verdict: 0, fulfilled: 0, open: 0, rest: 0, lines: 0, forgotten: [], none: [] };
  for (const c of all){ const x = assemble(c, V, OPEN, R); cards.push(x.entry); stops.push(...x.stop.map(s => Object.assign(s, { c }))); for (const k of ['agree', 'one', 'verdict', 'fulfilled', 'open', 'rest']) sum[k] += x.stats[k]; for (const w of Object.keys(x.stats.alone)) sum.alone[w] = (sum.alone[w] || 0) + x.stats.alone[w]; sum.lines += x.entry.lines.length; if (x.forgotten.length) sum.forgotten.push([c.card.name, x.forgotten]); if (!x.entry.lines.length && !c.crypt) sum.none.push(c.card.name); }
  return { all, cards, stops, sum, commit, reader, V, OPEN };
}
function fileText(b){ const head = { v: VERSION, made: { defs: 'zero-vtes ' + b.commit, reader: 'elysium-rules ' + b.reader, cards: b.cards.length }, licence: LICENCE }; return JSON.stringify(head).slice(0, -1) + ',"cards":{\n' + b.cards.slice().sort((x, y) => x.id - y.id).map(c => JSON.stringify(String(c.id)) + ':' + JSON.stringify(c)).join(',\n') + '\n}}\n'; }
const show = v => v === undefined ? '(silent)' : v === null ? 'none' : JSON.stringify(v);
function tell(s){ const r = s.r, c = s.c.card; return c.name + ' (' + c.id + ') ' + r.on + ' ' + r.line + ' ' + r.field + ' -- ' + s.why + '\n    ' + c.text.replace(/\n/g, '\n    ') + '\n    text ' + show(r.text) + ' · defs ' + show(r.defs) + ' · hand ' + show(r.hand) + ((c.rulings || []).length ? '\n    rulings: ' + c.rulings.map(x => x.text).join(' | ').slice(0, 900) : ''); }

module.exports = { buildAll, assemble, judge, keyOf, fileText };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, o = { zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', '..', 'client', 'elysium-rules.js')), wave: +opt('--wave', 5), card: opt('--card') };
  const b = buildAll(o);
  if (o.card){ const c = b.cards[0]; if (!c){ console.error('no such card'); process.exit(1); } console.log(b.all[0].card.text + '\n'); const { lines, ...h } = c; console.log(JSON.stringify(h)); lines.forEach((l, i) => console.log(i + ' ' + JSON.stringify(l))); b.stops.forEach(s => console.log('! ' + s.r.on + ' ' + s.r.line + ' ' + s.r.field + ': ' + s.why + '  text ' + show(s.r.text) + ' · defs ' + show(s.r.defs) + ' · hand ' + show(s.r.hand))); process.exit(0); }
  if (a.includes('--open')){ const k = [...new Set([...b.OPEN].filter(x => b.all.some(c => c.rows.some(r => r.state === 'differ' && keyOf(r) === x))).concat(b.stops.filter(s => /new/.test(s.why)).map(s => keyOf(s.r))))].sort(); fs.writeFileSync(HERE('open.json'), JSON.stringify(k, null, 0).replace(/","/g, '",\n"') + '\n'); console.log(k.length + ' differences listed as open'); process.exit(0); }
  if (a.includes('--todo')){ const f = opt('--field'), L0 = b.stops.concat(...b.all.map(c => c.rows.filter(r => r.state === 'differ' && b.OPEN.has(keyOf(r))).map(r => ({ r, c, why: 'open' })))).filter(s => !f || s.r.field === f); L0.slice(0, +opt('--max', 30)).forEach(s => console.log(tell(s) + '\n')); console.log(L0.length + ' to read'); process.exit(0); }
  const s = b.sum, line = b.cards.length + ' cards, ' + s.lines + ' lines · facts: ' + s.agree + ' agree, ' + s.verdict + ' by a verdict (' + s.fulfilled + ' fulfilled), ' + s.one + ' on one witness (' + Object.entries(s.alone).map(x => x.join(' ')).join(', ') + '), ' + s.open + ' open · ' + s.rest + ' lines with words left in rest · ' + s.forgotten.length + ' cards with a sentence in no line · ' + s.none.length + ' without a line';
  if (b.stops.length){ b.stops.slice(0, +opt('--max', 12)).forEach(x => console.log(tell(x) + '\n')); console.log('THE BUILD STOPS: ' + b.stops.length + ' differences nobody has settled or listed.\n' + line); process.exit(1); }
  const txt = fileText(b), js = 'globalThis.ELYSIUM_CARDS = ' + txt.trimEnd() + ';\n';
  if (a.includes('--check')){ const same = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === txt && fs.readFileSync(OUTJS, 'utf8') === js; console.log((same ? 'PASS' : 'FAIL') + ' cards/build --check: ' + line); process.exit(same ? 0 : 1); }
  fs.writeFileSync(OUT, txt); fs.writeFileSync(OUTJS, js); console.log('written: ' + (txt.length / 1024).toFixed(0) + ' kB, ' + (require('zlib').gzipSync(txt).length / 1024).toFixed(0) + ' kB packed\n' + line);
}
