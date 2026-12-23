#!/usr/bin/env node
'use strict';
/* cards/read.js -- A CARD HELD AGAINST ITS TEXT by somebody who wrote none of the readings (planning/SPEC-E-joint-pass.md, sections 2 and 5). It writes the sheets a reader reads and takes the answers in.

   node cards/read.js --sheet --out DIR [--wave N | --only N] [--part library|crypt] [--what unread|open|all|sample|moved] [--lots K] [--max N] [--seed S] [--ids FILE]
        DIR/lot-01.md    the cards: the text with its sentences numbered as `s` counts them, KRCG's rulings, and the entry. `{"?": [...]}` is a fact on which the readings differ; who said which is not told. After `~` stand the facts that only ONE of them has
        DIR/lot-01.json  the same lines for --take
        `unread` (when nothing is said): every card nobody has read; `open`: those of them with a `?`, a fact or a line of one witness alone, or a sentence in no line; `sample`: --max cards drawn with --seed out of those that HAVE been read,
        shown as if they had not (for a second reader); `moved`: read before, and both witnesses now say something else about a fact: the reader's value and theirs stand as a `?`
   node cards/read.js --take DIR/lot-01 ANSWERS.jsonl --by NAME --on DATE [--dry]
        an answer a line:   {"card":ID,"n":2,"set":{"if":[...],"early":null},"why":"sentence 3"}     these fields of line 2 are so (null: the line has none)
                            {"card":ID,"n":2,"is":{...},"why":"..."}    the whole line                {"card":ID,"n":2,"is":null,"why":"..."}    there is no such line
                            {"card":ID,"add":{...},"why":"..."}         a line that is missing         {"card":ID,"head":{"words":[...]},"why":"..."}   the card itself
                            {"card":ID,"n":2,"ask":"what cannot be settled"}    left open               {"card":ID,"ok":true}    read whole: whatever was not named is right
        A card is taken when it has its `ok` and every answer on it fits the schema; it then stands in cards/settled.json as the reader left it, and the generator writes it so. What does not fit is named, and its card is not taken.
   node cards/read.js --differ DIR/lot-01 ANSWERS.jsonl       a second reader's answers on a sample: what he would change, beside what stands
   node cards/read.js --mend ANSWERS.jsonl --by NAME --on DATE [--dry]      the same answers on cards that HAVE been read (n counts the lines as they stand in settled.json, a card's `ok` goes without saying): what a match, a ruling or
        a new word showed later. Whoever read the card stays named, and beside him who mended it
   node cards/read.js --self-test */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lines.js'), B = require('./build.js');
const { J, isObj, schemaCheck, hash } = L;
const SETTLED = path.join(__dirname, 'settled.json');

const hasAlt = v => isObj(v) ? !!v['?'] || Object.values(v).some(hasAlt) : Array.isArray(v) ? v.some(hasAlt) : false;
const lone = x => (x.ones || []).filter(f => !(x.line.on === 'play' && f === 'when') && f !== 'dir');      // the moment of a play has one witness by the way the readers are built, and the Ⓓ is a printed sign: no reason to look twice
function show(card, V, raw, wave, R){
  const tags = [].concat((V.disciplines || []).map(d => '[' + d + ']'), V.clans || [], V.path ? ['Path: ' + V.path] : []), cost = [['blood_cost', 'blood'], ['pool_cost', 'pool'], ['conviction_cost', 'conviction'], ['capacity', 'capacity']].filter(([k]) => V[k] !== undefined && V[k] !== null && V[k] !== '').map(([k, w]) => w + ' ' + V[k]);
  const S = raw.sentences || String(card.text).split('\n'), out = ['## ' + card.id + ' ' + card.name + ' · ' + card.types.join('/') + (tags.length ? ' · ' + tags.join(' ') : '') + (cost.length ? ' · ' + cost.join(', ') : '') + ' · wave ' + wave];
  S.forEach((s, i) => out.push(i + '  ' + s.replace(/\n/g, ' / '))); if ((card.rulings || []).length) out.push('rulings', ...card.rulings.map(r => '- ' + r.text.replace(/\s+/g, ' ')));
  if (Object.keys(raw.head).length) out.push('head ' + JSON.stringify(raw.head)); raw.lines.forEach((x, i) => out.push('#' + i + ' ' + JSON.stringify(x.line) + (x.now ? '   both now: ' + JSON.stringify(x.now) : '') + (x.solo ? '   ~ the whole line' : lone(x).length ? '   ~ ' + lone(x).join(', ') : ''))); if (!raw.lines.length) out.push('(no line)'); return out.join('\n') + '\n';
}
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const asRaw = lines => lines.map(line => ({ line, solo: false, ones: [] }));
/* an entry that was read, with what both witnesses say now as a `?` beside the reader's own value */
function movedLines(s, m){ const L2 = s.lines.map(l => JSON.parse(JSON.stringify(l))), out = []; const val = x => { try { return JSON.parse(x); } catch (e){ return x; } };
  for (const x of m){ if (x.n === null){ out.push({ line: val(x.now), solo: true, ones: [] }); continue; } const l = L2[x.n]; if (/^fx:|^or\d:/.test(x.f) || !(x.f in l) && x.is !== undefined){ l._now = Object.assign({}, l._now, { [x.f]: x.now }); continue; } l[x.f] = { '?': [l[x.f] === undefined ? null : l[x.f], val(x.now)] }; }
  return L2.map(l => { const { _now, ...r } = l; return { line: r, solo: false, ones: [], now: _now }; }).concat(out); }
function sheets(o){
  const b = B.buildAll(o), V = new Map(require('../vtes.json').map(c => [c.id, c])), ids = o.ids ? new Set(JSON.parse(fs.readFileSync(o.ids, 'utf8'))) : null, moved = new Map(b.sum.moved), what = o.what || 'unread';
  let list = b.all.map(c => ({ c, raw: b.raws.get(c.card.id), s: b.S[c.card.id] })).filter(x => (!ids || ids.has(x.c.card.id)) && (!o.only || x.c.wave === o.only) && String(x.c.card.text || '').trim());
  const loose = x => hasAlt(x.raw.head) || x.raw.lines.some(l => l.solo || lone(l).length || hasAlt(l.line)) || b.sum.forgotten.some(f => f[0] === x.c.card.id);
  if (what === 'unread' || what === 'open') list = list.filter(x => !x.s); if (what === 'open') list = list.filter(loose); if (what === 'moved') list = list.filter(x => x.s && moved.has(x.c.card.id)); if (what === 'sample') list = list.filter(x => x.s);
  if (what === 'sample'){ const r = rng(o.seed || 1); list = list.map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); } else list.sort((x, y) => x.c.wave - y.c.wave || x.c.card.id - y.c.card.id); if (o.max) list = list.slice(0, o.max);
  for (const x of list) if (x.s && /sample|moved/.test(what)) x.raw = Object.assign({}, x.raw, { head: Object.assign({}, x.raw.head, x.s.head || {}), lines: what === 'moved' ? movedLines(x.s, moved.get(x.c.card.id)) : asRaw(x.s.lines) });
  const parts = list.map(x => ({ x, md: show(x.c.card, V.get(x.c.card.id), x.raw, x.c.wave) })), all = parts.reduce((s, p) => s + p.md.length, 0), K = o.lots || 1, lots = Array.from({ length: K }, () => []); let at = 0, sum = 0; for (const p of parts){ if (at < K - 1 && sum >= all * (at + 1) / K) at++; lots[at].push(p); sum += p.md.length; }
  fs.mkdirSync(o.out, { recursive: true }); lots.forEach((lot, i) => { const n = String(i + 1).padStart(2, '0'); fs.writeFileSync(path.join(o.out, 'lot-' + n + '.md'), lot.map(p => p.md).join('\n')); fs.writeFileSync(path.join(o.out, 'lot-' + n + '.json'), JSON.stringify(Object.fromEntries(lot.map(p => [p.x.c.card.id, { name: p.x.c.card.name, h: hash(p.x.c.card.text), raw: B.rawMark(b.raws.get(p.x.c.card.id)), head: p.x.raw.head, lines: p.x.raw.lines.map(l => l.line) }])))); });
  return { cards: list.length, chars: all, lots: lots.map(l => l.length) };
}
/* the answers of one lot -> the cards as the reader leaves them, and what is wrong with his answers */
function take(lot, answers, by, on){
  const chk = schemaCheck(), bad = [], ok = new Set(), asks = [], per = new Map(), W = {}, say = (a, m) => { bad.push((a.card || '?') + ' ' + ((lot[a.card] || {}).name || '') + (a.n !== undefined ? ' #' + a.n : '') + ': ' + m); if (W[a.card]) W[a.card].bad = true; }; let changed = 0;
  for (const id of Object.keys(lot)) W[id] = { lines: lot[id].lines.map(l => ({ l })), add: [], gone: [] };
  const fits = (a, l) => { const e = chk({ name: 'x', t: ['master'], lines: [l] }); if (e.length) say(a, 'does not fit the format: ' + e.slice(0, 3).join(' | ')); return !e.length; };
  for (const a of answers){ const c = lot[a.card], w = W[a.card]; if (!c){ say(a, 'is not on this sheet'); continue; } if (a.ok){ ok.add(String(a.card)); continue; } if (a.ask){ asks.push(a); per.set(a.card + '#' + a.n, 'ask'); (w.ask = w.ask || []).push(a); if (!('set' in a) && !('is' in a)) continue; }
    if (!a.why){ say(a, 'has no why'); continue; }
    if (a.head){ const is = Object.assign({}, c.head); for (const k of Object.keys(a.head)) if (a.head[k] === null) delete is[k]; else is[k] = a.head[k]; if (hasAlt(is)){ say(a, 'the head still holds a difference'); continue; } w.head = Object.fromEntries(Object.keys(a.head).map(k => [k, a.head[k]])); w.headWhy = a.why; changed++; continue; }
    if (a.add){ const l = B.ordered(a.add); if (fits(a, l)){ w.add.push({ l, why: a.why }); changed++; } continue; }
    const was = c.lines[a.n]; if (!was){ say(a, 'no such line on the sheet'); continue; } if (per.has(a.card + '#' + a.n) && per.get(a.card + '#' + a.n) !== 'ask'){ say(a, 'two answers for one line'); continue; } per.set(a.card + '#' + a.n, 'done');
    if ('is' in a && a.is === null){ w.lines[a.n].l = null; w.gone.push(a.why); changed++; continue; }
    const is = a.is ? B.ordered(a.is) : Object.assign({}, was); if (a.set) for (const k of Object.keys(a.set)) if (a.set[k] === null) delete is[k]; else is[k] = a.set[k];
    if (hasAlt(is)){ say(a, 'still holds a difference that nobody has settled: ' + Object.keys(is).filter(k => hasAlt(is[k])).join(', ')); continue; } const l = B.ordered(is); if (!fits(a, l)) continue; if (J(l) !== J(was)) changed++; w.lines[a.n] = { l, why: a.why }; }
  const cards = {}; for (const id of Object.keys(lot)){ const c = lot[id], w = W[id], open = []; if (!ok.has(id)){ bad.push(id + ' ' + c.name + ': not said to be read whole'); continue; }
    w.lines.forEach((x, n) => { if (!x.l || !hasAlt(x.l)) return; if (!per.has(id + '#' + n)){ bad.push(id + ' ' + c.name + ' #' + n + ': a difference without an answer'); w.bad = true; return; } const q = {}; for (const k of Object.keys(x.l)){ if (!hasAlt(x.l[k])) q[k] = x.l[k]; else if (k === 'fx'){ const f = x.l.fx.filter(e => !hasAlt(e)); if (f.length) q.fx = f; } } x.l = q; });
    if (hasAlt(c.head) && !w.head && !(w.ask || []).length){ bad.push(id + ' ' + c.name + ': the head holds a difference without an answer'); w.bad = true; } if (w.bad) continue;
    const L2 = w.lines.filter(x => x.l).concat(w.add).map((x, i) => [x, x.l.on === 'play' ? 0 : 1, x.l.s && x.l.s.length ? x.l.s[0] : 1e3, i]).sort((p, q) => p[1] - q[1] || (p[1] ? p[2] - q[2] : 0) || p[3] - q[3]).map(p => p[0]), why = {}; L2.forEach((x, i) => { if (x.why) why[i] = x.why; }); if (w.headWhy) why.head = w.headWhy; if (w.gone.length) why.gone = w.gone.join(' · ');
    for (const a of w.ask || []){ const x = w.lines[a.n], i = L2.indexOf(x); open.push((x && x.l ? (x.l.on + ' ' + (x.l.at || []).join('+')).trim() + ': ' : '') + a.ask); if (i >= 0) why[i] = (why[i] ? why[i] + ' · ' : '') + 'open: ' + a.ask; }
    cards[id] = Object.assign({ h: c.h, by, on, raw: c.raw }, w.head ? { head: w.head } : {}, { lines: L2.map(x => B.ordered(x.l)) }, Object.keys(why).length ? { why } : {}, open.length ? { ask: open } : {}); }
  return { cards, bad, asks, read: ok.size, changed };
}
/* corrections to cards that have been read -> the new entries */
function mend(S, answers, by, on, mark){
  const ids = [...new Set(answers.map(a => String(a.card)))], bad = ids.filter(id => !S[id]).map(id => id + ': nobody has read it'), lot = Object.fromEntries(ids.filter(id => S[id]).map(id => [id, { name: id, h: S[id].h, raw: mark ? mark(id) : S[id].raw, head: S[id].head || {}, lines: S[id].lines }]));
  const t = take(lot, answers.filter(a => S[a.card]).concat(Object.keys(lot).map(card => ({ card, ok: true }))), by, on), cards = {};
  for (const id of Object.keys(t.cards)){ const o = S[id], n = t.cards[id], why = Object.assign({}, n.why), was = o.why || {}; if (n.lines.length === o.lines.length) for (const k of Object.keys(was)) if (why[k] === undefined && (isNaN(k) || J(n.lines[k]) === J(o.lines[k]))) why[k] = was[k];
    const e = Object.assign({ h: o.h, by: o.by, on: o.on, mended: [by, on], raw: n.raw }, o.head || n.head ? { head: Object.assign({}, o.head, n.head) } : {}, { lines: n.lines }, Object.keys(why).length ? { why } : {}, n.ask || (o.ask && !answers.some(a => String(a.card) === id && a.asked)) ? { ask: n.ask || o.ask } : {}); cards[id] = e; }
  return { cards, bad: bad.concat(t.bad), changed: t.changed };
}
function selfTest(){
  let n = 0, f = 0; const ok = (c, m) => { n++; if (!c){ f++; console.log('FAIL ' + m); } };
  const lot = { 1: { name: 'X', h: 'h', raw: 'r', head: { words: { '?': [['gun'], ['weapon']] } }, lines: [{ on: 'use', who: { is: 'you' }, price: { '?': [{ lock: true }, { blood: 1 }] }, when: 'any' }, { on: 'holds', fx: [{ do: 'strength', n: 1, to: 'bearer' }] }] } }, go = A => take(lot, A, 'r', 'd'), fine = [{ card: 1, n: 0, set: { price: { lock: true } }, why: 's0' }, { card: 1, head: { words: ['gun', 'weapon'] }, why: 's0' }, { card: 1, ok: true }];
  let t = go(fine); ok(!t.bad.length && t.changed === 2 && J(t.cards[1].lines[0].price) === J({ lock: true }) && J(t.cards[1].head.words) === '["gun","weapon"]' && t.cards[1].why[0] === 's0' && t.cards[1].lines.length === 2, 'two answers taken: ' + t.bad.join('; ')); t = go(fine.slice(0, 2)); ok(t.bad.length === 1 && !t.cards[1], 'a card without its ok is named and not taken'); t = go(fine.slice(1)); ok(t.bad.some(b => /without an answer/.test(b)) && !t.cards[1], 'nor one with a difference left standing');
  t = go([{ card: 1, n: 0, set: { when: 'unlock' }, why: 'x' }].concat(fine.slice(1))); ok(t.bad.some(b => /nobody has settled/.test(b)), 'an answer that leaves the difference standing is not taken'); t = go([{ card: 1, n: 0, set: { price: { gold: 1 } }, why: 'x' }].concat(fine.slice(1))); ok(t.bad.some(b => /format/.test(b)) && !t.cards[1], 'nor one outside the format');
  t = go([{ card: 1, n: 0, ask: 'who pays?' }].concat(fine.slice(1))); ok(!t.bad.length && t.asks.length === 1 && t.cards[1].ask[0] === 'use: who pays?' && t.cards[1].lines[0].price === undefined, 'what cannot be settled stays open, and the fact is left out'); t = go(fine.concat({ card: 1, n: 1, is: null, why: 'y' }, { card: 1, add: { on: 'then', when: 'enter' }, why: 'z' })); ok(t.cards[1].lines.length === 2 && t.cards[1].lines[1].on === 'then' && t.cards[1].why.gone === 'y', 'a line taken out, a line put in');
  { const S = { 7: { h: 'h', by: 'r', on: 'd', raw: 'q', lines: [{ on: 'use', price: { lock: true } }, { on: 'holds', fx: [{ do: 'strength', n: 1 }] }], why: { 1: 'read' } } }, k = mend(S, [{ card: 7, n: 0, set: { price: { blood: 1 } }, why: 'a ruling' }, { card: 8, n: 0, is: null, why: 'x' }], 'lead', 'e'); ok(k.bad.length === 1 && k.cards[7].by === 'r' && k.cards[7].mended[0] === 'lead' && J(k.cards[7].lines[0].price) === '{"blood":1}' && k.cards[7].why[0] === 'a ruling' && k.cards[7].why[1] === 'read', 'a card that was read is mended, and its reader stays named'); }
  { const t2 = take({ 1: { name: 'X', h: 'h', raw: 'r', head: {}, lines: [{ on: 'play' }] } }, [{ card: 1, n: 0, set: { nonsense: 1 }, why: 'x' }, { card: 1, ok: true }], 'r', 'd'); ok(t2.bad.length > 0, 'a key that has no place is named, never dropped'); const t3 = take({ 1: { name: 'X', h: 'h', raw: 'r', head: {}, lines: [{ on: 'play' }] } }, [{ card: 1, n: 0, set: { aim: { kind: 'vampire' }, aim2: { kind: 'seat' } }, why: 'x' }, { card: 1, ok: true }], 'r', 'd'); ok(!t3.bad.length && t3.cards[1].lines[0].aim2.kind === 'seat', 'a second target is kept'); }
  const m = movedLines({ lines: [{ on: 'use', price: { lock: true } }] }, [{ n: 0, f: 'price', is: '{"lock":true}', now: '{"blood":1}' }, { n: null, f: 'line', now: '{"on":"holds"}' }]); ok(m.length === 2 && m[0].line.price['?'].length === 2 && m[1].solo, 'what has moved stands as a difference'); console.log('cards/read --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { sheets, take, mend, movedLines, hasAlt };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; }, src = { zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', 'elysium-rules.js')) };
  if (a.includes('--self-test')) process.exit(selfTest() ? 0 : 1);
  if (a.includes('--sheet')){ if (!opt('--out')){ console.error('--out DIR'); process.exit(2); } const r = sheets(Object.assign({ out: path.resolve(opt('--out')), wave: +opt('--wave', 5), only: +opt('--only', 0), part: opt('--part'), what: opt('--what'), lots: +opt('--lots', 1), max: +opt('--max', 0), seed: +opt('--seed', 1), ids: opt('--ids') }, src)); console.log(r.cards + ' cards, ' + (r.chars / 1024).toFixed(0) + ' kB, in lots of ' + r.lots.join(', ')); process.exit(0); }
  if (a.includes('--mend')){ const f = a[a.indexOf('--mend') + 1], by = opt('--by'), on = opt('--on'); if (!by || !on){ console.error('--by NAME --on DATE'); process.exit(2); } const S = JSON.parse(fs.readFileSync(SETTLED, 'utf8')), A = fs.readFileSync(f, 'utf8').split('\n').map(x => x.trim()).filter(Boolean).map(x => JSON.parse(x)), b = B.buildAll(Object.assign({ ids: new Set(A.map(x => +x.card)) }, src)), m = mend(S, A, by, on, id => b.raws.has(+id) ? B.rawMark(b.raws.get(+id)) : S[id].raw);
    m.bad.forEach(x => console.log('! ' + x)); Object.assign(S, m.cards); if (!a.includes('--dry')) fs.writeFileSync(SETTLED, B.settledText(S)); console.log(Object.keys(m.cards).length + ' cards mended, ' + m.changed + ' corrections, ' + m.bad.length + ' things wrong' + (a.includes('--dry') ? ' (nothing written)' : '')); process.exit(m.bad.length ? 1 : 0); }
  const at = a.includes('--take') ? '--take' : a.includes('--differ') ? '--differ' : null;
  if (at){ const i = a.indexOf(at), lot = JSON.parse(fs.readFileSync(a[i + 1].replace(/\.(json|md)$/, '') + '.json', 'utf8')), lines = fs.readFileSync(a[i + 2], 'utf8').split('\n').map(s => s.trim()).filter(Boolean), answers = []; lines.forEach((s, n) => { try { answers.push(JSON.parse(s)); } catch (e){ console.log('line ' + (n + 1) + ' is no JSON: ' + s.slice(0, 80)); } });
    const by = opt('--by'), on = opt('--on'); if (at === '--take' && (!by || !on)){ console.error('--by NAME --on DATE'); process.exit(2); } const t = take(lot, answers, by || '-', on || '-'); t.bad.forEach(b => console.log('! ' + b)); t.asks.forEach(q => console.log('? ' + q.card + ' ' + lot[q.card].name + ' #' + q.n + ': ' + q.ask));
    if (at === '--differ'){ for (const id of Object.keys(t.cards)){ const c = t.cards[id]; if (!c.why) continue; console.log('## ' + id + ' ' + lot[id].name); lot[id].lines.forEach((l, n) => console.log('  stands  #' + n + ' ' + JSON.stringify(l))); c.lines.forEach((l, n) => { if (c.why[n]) console.log('  second  #' + n + ' ' + JSON.stringify(l) + '   <- ' + c.why[n]); }); if (c.why.gone) console.log('  second  no such line   <- ' + c.why.gone); } console.log(Object.keys(lot).length + ' cards, ' + t.read + ' read whole; something else on ' + Object.values(t.cards).filter(c => c.why).length); process.exit(0); }
    const S = fs.existsSync(SETTLED) ? JSON.parse(fs.readFileSync(SETTLED, 'utf8')) : {}; Object.assign(S, t.cards); if (!a.includes('--dry')) fs.writeFileSync(SETTLED, B.settledText(S));
    console.log(Object.keys(lot).length + ' cards, ' + t.read + ' read whole, ' + Object.keys(t.cards).length + ' taken · ' + t.changed + ' corrections, ' + t.asks.length + ' left open, ' + t.bad.length + ' things wrong · ' + Object.keys(S).length + ' cards settled' + (a.includes('--dry') ? ' (nothing written)' : '')); process.exit(t.bad.length ? 1 : 0); }
  console.error('usage: node cards/read.js --sheet --out DIR [...] | --take DIR/lot-01 ANSWERS.jsonl --by NAME --on DATE [--dry] | --differ DIR/lot-01 ANSWERS.jsonl | --mend ANSWERS.jsonl --by NAME --on DATE [--dry] | --self-test'); process.exit(2);
}
