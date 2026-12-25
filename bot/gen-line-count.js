#!/usr/bin/env node
'use strict';
/* gen-line-count.js -- which lines of the shared card file (elysium-cards.json) the bots act on, by kind of line, and why they leave the others alone.
   A line is acted on by an entry of the library written by hand, by a finder (a key that cardfx-file.js made of the line), or word for word (the cards on the table and the plays of the hand: `the cards on the table (IP)` in elysium-bot.js), or it says
   nothing but that the card is put in play, and the bots do that. Any other line is left alone, whole or but for the effect that nobody can carry out: a word nobody here knows is never taken as so.
   What is said here is read off the same tables the engine works with (LINES, exported by elysium-bot.js; the `no` of a mode; what the translator could not say): no list of cards is kept.
   node gen-line-count.js [--crypt] [--since YEAR: weigh by the winning decks in twda.json] [--why TEXT [N]: the lines left for that reason] [--card NAME] [--json] [--v5]: V5's cards alone, library and crypt                                                                                        */
const fs = require('fs'), path = require('path'), B = __dirname, arr = x => (x === undefined || x === null ? [] : Array.isArray(x) ? x : [x]);
const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i < 0 ? undefined : argv[i + 1] === undefined || /^--/.test(argv[i + 1]) ? true : argv[i + 1]; };
const { fromFile } = require('./cardfx-file.js'), C = require('./cardfx-compile.js'), bot = require('./elysium-bot.js'), FX = JSON.parse(fs.readFileSync(path.join(B, 'elysium-cardfx.json'), 'utf8')), FILE = JSON.parse(fs.readFileSync(path.join(B, 'elysium-cards.json'), 'utf8'));
const KINDS = ['play', 'use', 'then', 'holds'];

function uses(year){       // card id -> winning decks since that year
  const out = {}, p = path.join(B, 'twda.json'); if (!year || !fs.existsSync(p)) return null; const tw = JSON.parse(fs.readFileSync(p, 'utf8'));
  (Array.isArray(tw) ? tw : tw.decks || Object.values(tw)).forEach(d => { const y = +String((d.event && d.event.date) || d.date || (d.score && d.score.date) || '').slice(0, 4); if (!(y >= +year)) return; const S = new Set(), walk = x => { if (!x || typeof x !== 'object') return; if (Array.isArray(x)) return x.forEach(walk); if (x.id !== undefined && x.count !== undefined) S.add(+x.id); else Object.values(x).forEach(walk); }; walk(d); S.forEach(i => { out[i] = (out[i] || 0) + 1; }); });
  return out;
}
function rows(crypt){      // one a line: { card, id, i, on, l, how: 'hand' | 'finder' | 'word' | 'lies' | '', why }
  const L = bot.LINES(FX, FILE), out = [], recs = new Map(C.inputs().cards.map(c => C.normalizeCard(c).rec).map(r => [String(r.id), r]));
  for (const [name, e] of Object.entries(crypt ? FX.crypt : FX.lib)){ const F = FILE.cards[e.id]; if (!F) continue; const r = L.rec(name), tr = crypt || e.src === 'hand' ? null : fromFile(F, recs.get(String(e.id)));
    F.lines.forEach((l, i) => { const w = l.on === 'play' ? L.play(name, i, tr) : L.table(r, i); out.push({ card: name, id: e.id, i, on: l.on, l, how: w.how, why: w.why || '' }); }); }
  return out;
}
const short = w => w.replace(/ [{\["].*$/, '').replace(/ @.*$/, '').trim();
if (require.main === module){
  if (opt('--v5')){      // the cards with a printing in a V5 set (vtes.json names a card's sets), and what is left of their lines
    const V = JSON.parse(fs.readFileSync(path.join(B, 'vtes.json'), 'utf8')), five = new Set((Array.isArray(V) ? V : Object.values(V)).filter(c => Object.entries(c.sets || {}).some(([k, P]) => /fifth edition|v5|new blood|echoes|companion/i.test(k) || (/shadows of/i.test(k) && arr(P).some(p => String(p.release_date || '') >= '2020-11')))).map(c => +c.id)); let all = 0, left = 0;
    for (const cr of [false, true]){ const L = rows(cr).filter(x => five.has(+x.id)), W = L.filter(x => !x.how); all += L.length; left += W.length; console.log('V5 ' + (cr ? 'crypt' : 'library') + ': ' + W.length + ' of ' + L.length + ' lines left, on ' + new Set(W.map(x => x.id)).size + ' cards'); if (opt('--list')) W.forEach(x => console.log('  ' + x.card + ' #' + x.i + ' ' + x.on + ': ' + x.why.slice(0, 160))); }
    console.log('V5: ' + left + ' of ' + all + ' lines left'); process.exit(0); }
  const R = rows(!!opt('--crypt')), U = uses(opt('--since')), n = L => L.length, w = L => L.reduce((s, x) => s + (U[x.id] || 0), 0);
  if (opt('--card')){ R.filter(x => x.card.toLowerCase().startsWith(String(opt('--card')).toLowerCase())).forEach(x => console.log(x.card + ' #' + x.i + ' ' + x.on + (arr(x.l.at).length ? ' [' + arr(x.l.at).join('+') + ']' : '') + ': ' + (x.how || 'LEFT') + (x.why ? '  ' + x.why : ''))); process.exit(0); }
  if (opt('--why')){ const i = argv.indexOf('--why'), k = argv[i + 2] && !/^--/.test(argv[i + 2]) ? +argv[i + 2] : 40; R.filter(x => !x.how && x.why.includes(String(opt('--why')))).sort((a, b) => (U ? (U[b.id] || 0) - (U[a.id] || 0) : 0)).slice(0, k).forEach(x => console.log((U ? String(U[x.id] || 0).padStart(5) + ' ' : '') + x.card + ' #' + x.i + ' ' + x.on + '  ' + x.why.slice(0, 200))); process.exit(0); }
  const out = {}; for (const k of KINDS){ const L = R.filter(x => x.on === k), left = L.filter(x => !x.how), M = new Map(); left.forEach(x => { const s = short(x.why); M.set(s, (M.get(s) || []).concat([x])); });
    out[k] = { lines: n(L), hand: n(L.filter(x => x.how === 'hand')), finder: n(L.filter(x => x.how === 'finder')), word: n(L.filter(x => x.how === 'word')), lies: n(L.filter(x => x.how === 'lies')), left: n(left), why: [...M].sort((a, b) => (U ? w(b[1]) - w(a[1]) : n(b[1]) - n(a[1]))).slice(0, 10).map(([s, X]) => Object.assign({ why: s, lines: n(X), cards: n([...new Set(X.map(x => x.card))]) }, U ? { decks: w(X) } : null)) }; if (U) out[k].decks = { all: w(L), left: w(left) }; }
  if (opt('--json')) console.log(JSON.stringify(out, null, 1)); else { console.log((opt('--crypt') ? 'crypt' : 'library') + ': the lines of the card file and the bots' + (U ? ' (decks: how often a winning deck since ' + opt('--since') + ' holds the card)' : '')); for (const k of KINDS){ const o = out[k]; console.log(k.padEnd(6) + String(o.lines).padStart(5) + ' lines: ' + (o.lines - o.left) + ' acted on (' + o.hand + ' by an entry by hand, ' + o.finder + ' by a finder, ' + o.word + ' word for word, ' + o.lies + ' only put in play), ' + o.left + ' left alone' + (o.decks ? '   [decks ' + o.decks.all + ', left ' + o.decks.left + ']' : '')); o.why.forEach(x => console.log('        ' + String(x.lines).padStart(4) + (U ? String(x.decks).padStart(6) : '') + '  ' + x.why)); } }
}
module.exports = { rows };
