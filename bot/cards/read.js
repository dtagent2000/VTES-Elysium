#!/usr/bin/env node
'use strict';
/* cards/read.js -- A CARD HELD AGAINST ITS TEXT by somebody who wrote none of the readings (planning/SPEC-E-joint-pass.md, sections 2 and 5). It writes the sheets a reader reads and takes the answers in.

   node cards/read.js --sheet --out DIR [--wave N | --only N] [--part library|crypt] [--what all|open|sample|moved|unread] [--lots K] [--max N] [--seed S] [--ids FILE]
        DIR/lot-01.md    the cards: the text with its sentences numbered as `s` counts them, KRCG's rulings, and the entry as the witnesses make it. `{"?": [...]}` is a fact on which they differ; who said which is not told. After `~` stand the facts that only one of them has
        DIR/lot-01.json  the same lines for --take
        `all`: every card; `open`: those with a `?`, a line of one witness alone or a sentence in no line; `sample`: --max cards drawn with --seed out of those without a `?`; `moved`: read before, and
        something in the entry is not as the reader left it; `unread`: not read by anybody yet
   node cards/read.js --take DIR/lot-01 ANSWERS.jsonl --by NAME --on DATE [--dry]
        an answer a line:   {"card":ID,"n":2,"set":{"if":[...],"early":null},"why":"sentence 3"}     these fields of line 2 are so (null: the line has none)
                            {"card":ID,"n":2,"is":{...},"why":"..."}    the whole line                {"card":ID,"n":2,"is":null,"why":"..."}    there is no such line
                            {"card":ID,"add":{...},"why":"..."}         a line that is missing         {"card":ID,"head":{"words":[...]},"why":"..."}   the card itself
                            {"card":ID,"n":2,"ask":"what cannot be settled"}    left open               {"card":ID,"ok":true}    read whole: whatever was not named is right
        Every card of a lot needs its `ok`. Whatever does not fit the schema, or leaves a `?` standing without an `ask`, is named and not taken. The rest goes into cards/verdicts.json, and the mark of
        each entry as the reader left it into cards/read.json.
   node cards/read.js --self-test */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lines.js'), B = require('./build.js');
const { J, isObj, schemaCheck } = L;
const VERDICTS = path.join(__dirname, 'verdicts.json');

const hasAlt = v => isObj(v) ? !!v['?'] || Object.values(v).some(hasAlt) : Array.isArray(v) ? v.some(hasAlt) : false;
const lone = x => (x.ones || []).filter(f => !(x.line.on === 'play' && f === 'when') && !(f === 'dir' && !x.line.dir));      // the moment of a play and "no Ⓓ" have one witness by the way the readers are built: no reason to look twice
function show(card, V, raw, wave, R){
  const tags = [].concat((V.disciplines || []).map(d => '[' + d + ']'), V.clans || [], V.path ? ['Path: ' + V.path] : []), cost = [['blood_cost', 'blood'], ['pool_cost', 'pool'], ['conviction_cost', 'conviction'], ['capacity', 'capacity']].filter(([k]) => V[k] !== undefined && V[k] !== null && V[k] !== '').map(([k, w]) => w + ' ' + V[k]);
  const S = raw.sentences || String(card.text).split('\n'), out = ['## ' + card.id + ' ' + card.name + ' · ' + card.types.join('/') + (tags.length ? ' · ' + tags.join(' ') : '') + (cost.length ? ' · ' + cost.join(', ') : '') + ' · wave ' + wave];
  S.forEach((s, i) => out.push(i + '  ' + s.replace(/\n/g, ' / '))); if ((card.rulings || []).length) out.push('rulings', ...card.rulings.map(r => '- ' + r.text.replace(/\s+/g, ' ')));
  if (Object.keys(raw.head).length) out.push('head ' + JSON.stringify(raw.head)); raw.lines.forEach((x, i) => out.push('#' + i + ' ' + JSON.stringify(x.line) + (x.solo ? '   ~ the whole line' : lone(x).length ? '   ~ ' + lone(x).join(', ') : ''))); if (!raw.lines.length) out.push('(no line)'); return out.join('\n') + '\n';
}
function rng(seed){ let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t = (t + Math.imul(t ^ (t >>> 7), t | 61)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function sheets(o){
  const b = B.buildAll(Object.assign({ loose: true }, o)), V = new Map(require('../vtes.json').map(c => [c.id, c])), read = new Set(b.V.filter(v => v.on).map(v => v.card)), ids = o.ids ? new Set(JSON.parse(fs.readFileSync(o.ids, 'utf8'))) : null;
  let list = b.all.map(c => ({ c, raw: b.raws.get(c.card.id) })).filter(x => x.raw && (!ids || ids.has(x.c.card.id)) && (!o.only || x.c.wave === o.only) && String(x.c.card.text || '').trim()), loose = x => hasAlt(x.raw.head) || x.raw.lines.some(l => l.solo || hasAlt(l.line)) || (x.raw.sentences || []).some((_, i) => !x.raw.lines.some(l => (l.line.s || []).includes(i)));
  if (o.what === 'open') list = list.filter(loose); if (o.what === 'moved') list = list.filter(x => b.sum.moved.includes(x.c.card.id)); if (o.what === 'unread') list = list.filter(x => !b.READ[x.c.card.id]); if (o.what === 'sample'){ const r = rng(o.seed || 1); list = list.filter(x => !hasAlt(x.raw.head) && !x.raw.lines.some(l => hasAlt(l.line))).map(x => [r(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]); } else list.sort((x, y) => x.c.wave - y.c.wave || x.c.card.id - y.c.card.id);
  if (o.max) list = list.slice(0, o.max); const parts = list.map(x => ({ x, md: show(x.c.card, V.get(x.c.card.id), x.raw, x.c.wave) })), all = parts.reduce((s, p) => s + p.md.length, 0), K = o.lots || 1, lots = Array.from({ length: K }, () => []); let at = 0, sum = 0; for (const p of parts){ if (at < K - 1 && sum >= all * (at + 1) / K) at++; lots[at].push(p); sum += p.md.length; }
  fs.mkdirSync(o.out, { recursive: true }); lots.forEach((lot, i) => { const n = String(i + 1).padStart(2, '0'); fs.writeFileSync(path.join(o.out, 'lot-' + n + '.md'), lot.map(p => p.md).join('\n')); fs.writeFileSync(path.join(o.out, 'lot-' + n + '.json'), JSON.stringify(Object.fromEntries(lot.map(p => [p.x.c.card.id, { name: p.x.c.card.name, head: p.x.raw.head, lines: p.x.raw.lines.map(l => l.line) }])))); });
  return { cards: list.length, chars: all, lots: lots.map(l => l.length), read: list.filter(x => read.has(x.c.card.id)).length };
}
/* the answers of one lot -> verdicts, and what is wrong with them */
function take(lot, answers, by, on){
  const chk = schemaCheck(), out = [], bad = [], ok = new Set(), asks = [], per = new Map(), say = (a, m) => bad.push((a.card || '?') + ' ' + ((lot[a.card] || {}).name || '') + (a.n !== undefined ? ' #' + a.n : '') + ': ' + m);
  const fits = (a, l) => { const e = chk({ name: 'x', t: ['master'], lines: [l] }); if (e.length) say(a, 'does not fit the format: ' + e.slice(0, 3).join(' | ')); return !e.length; };
  for (const a of answers){ const c = lot[a.card]; if (!c){ say(a, 'is not on this sheet'); continue; } if (a.ok){ ok.add(String(a.card)); continue; } if (a.ask){ asks.push(a); per.set(a.card + '#' + a.n, 'ask'); if (!('set' in a) && !('is' in a)) continue; }
    if (!a.why){ say(a, 'has no why'); continue; }
    if (a.head){ const is = Object.assign({}, c.head); for (const k of Object.keys(a.head)) if (a.head[k] === null) delete is[k]; else is[k] = a.head[k]; if (hasAlt(is)){ say(a, 'the head still holds a difference'); continue; } out.push({ card: +a.card, head: true, was: c.head, is, why: a.why, by, on }); continue; }
    if (a.add){ const l = B.ordered(a.add); if (fits(a, l)) out.push({ card: +a.card, was: null, is: l, why: a.why, by, on }); continue; }
    const was = c.lines[a.n]; if (!was){ say(a, 'no such line on the sheet'); continue; } if (per.has(a.card + '#' + a.n) && per.get(a.card + '#' + a.n) !== 'ask'){ say(a, 'two answers for one line'); continue; } per.set(a.card + '#' + a.n, 'done');
    if ('is' in a && a.is === null){ out.push({ card: +a.card, was, is: null, why: a.why, by, on }); continue; }
    const is = a.is ? B.ordered(a.is) : Object.assign({}, was); if (a.set) for (const k of Object.keys(a.set)) if (a.set[k] === null) delete is[k]; else is[k] = a.set[k];
    if (hasAlt(is)){ say(a, 'still holds a difference that nobody has settled: ' + Object.keys(is).filter(k => hasAlt(is[k])).join(', ')); continue; } const l = B.ordered(is); if (!fits(a, l)) continue; if (J(l) === J(was)) continue; out.push({ card: +a.card, was, is: l, why: a.why, by, on }); }
  for (const id of Object.keys(lot)){ if (!ok.has(id)) bad.push(id + ' ' + lot[id].name + ': not said to be read whole'); lot[id].lines.forEach((l, n) => { if (hasAlt(l) && !per.has(id + '#' + n)) bad.push(id + ' ' + lot[id].name + ' #' + n + ': a difference without an answer'); }); if (hasAlt(lot[id].head) && !out.some(v => v.card === +id && v.head) && !asks.some(a => +a.card === +id)) bad.push(id + ' ' + lot[id].name + ': the head holds a difference without an answer'); }
  return { verdicts: out, bad, asks, read: ok.size, ok };
}
function lay(old, fresh){   // new verdicts beside the old: one that was given on the same line takes its place
  const key = v => v.card + ' ' + (v.head ? 'head' : v.was ? J(v.was) : 'new ' + J(v.is)), M = new Map(old.map(v => [key(v), v])); for (const v of fresh) M.set(key(v), v); return [...M.values()].sort((a, b) => a.card - b.card || (a.head ? -1 : b.head ? 1 : 0) || (key(a) < key(b) ? -1 : 1));
}
const text = V => '[\n' + V.map(v => JSON.stringify(v)).join(',\n') + '\n]\n';
function selfTest(){
  let n = 0, f = 0; const ok = (c, m) => { n++; if (!c){ f++; console.log('FAIL ' + m); } };
  const lot = { 1: { name: 'X', head: { words: { '?': [['gun'], ['weapon']] } }, lines: [{ on: 'use', who: { is: 'you' }, price: { '?': [{ lock: true }, { blood: 1 }] }, when: 'any' }, { on: 'holds', fx: [{ do: 'strength', n: 1, to: 'bearer' }] }] } }, go = A => take(lot, A, 'r', 'd'), fine = [{ card: 1, n: 0, set: { price: { lock: true } }, why: 's0' }, { card: 1, head: { words: ['gun', 'weapon'] }, why: 's0' }, { card: 1, ok: true }];
  let t = go(fine); ok(!t.bad.length && t.verdicts.length === 2 && J(t.verdicts[0].is.price) === J({ lock: true }) && t.verdicts[1].head, 'two answers taken: ' + t.bad.join('; ')); t = go(fine.slice(0, 2)); ok(t.bad.length === 1, 'a card without its ok is named'); t = go(fine.slice(1)); ok(t.bad.some(b => /without an answer/.test(b)), 'a difference without an answer is named');
  t = go([{ card: 1, n: 0, set: { when: 'unlock' }, why: 'x' }].concat(fine.slice(1))); ok(t.bad.some(b => /nobody has settled/.test(b)), 'an answer that leaves the difference standing is not taken'); t = go([{ card: 1, n: 0, set: { price: { gold: 1 } }, why: 'x' }].concat(fine.slice(1))); ok(t.bad.some(b => /format/.test(b)), 'nor one outside the format');
  t = go([{ card: 1, n: 0, ask: 'who pays?' }].concat(fine.slice(1))); ok(!t.bad.length && t.asks.length === 1 && t.verdicts.length === 1, 'what cannot be settled stays open'); t = go(fine.concat({ card: 1, n: 1, is: null, why: 'y' }, { card: 1, add: { on: 'then', when: 'enter' }, why: 'z' })); ok(t.verdicts.length === 4 && t.verdicts[2].is === null && t.verdicts[3].was === null, 'a line taken out, a line put in');
  ok(lay([{ card: 1, was: { on: 'use' }, is: null, by: 'a' }], [{ card: 1, was: { on: 'use' }, is: { on: 'use', when: 'any' }, by: 'b' }]).length === 1, 'a later verdict on the same line takes the place of the earlier'); console.log('cards/read --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { sheets, take, lay, hasAlt };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  if (a.includes('--self-test')) process.exit(selfTest() ? 0 : 1);
  if (a.includes('--sheet')){ if (!opt('--out')){ console.error('--out DIR'); process.exit(2); } const r = sheets({ out: path.resolve(opt('--out')), zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', 'elysium-rules.js')), wave: +opt('--wave', 5), only: +opt('--only', 0), part: opt('--part'), what: opt('--what', 'all'), lots: +opt('--lots', 1), max: +opt('--max', 0), seed: +opt('--seed', 1), ids: opt('--ids') }); console.log(r.cards + ' cards, ' + (r.chars / 1024).toFixed(0) + ' kB, in lots of ' + r.lots.join(', ') + (r.read ? ' · ' + r.read + ' have a verdict already' : '')); process.exit(0); }
  if (a.includes('--take')){ const i = a.indexOf('--take'), lot = JSON.parse(fs.readFileSync(a[i + 1].replace(/\.(json|md)$/, '') + '.json', 'utf8')), lines = fs.readFileSync(a[i + 2], 'utf8').split('\n').map(s => s.trim()).filter(Boolean), answers = []; lines.forEach((s, n) => { try { answers.push(JSON.parse(s)); } catch (e){ console.log('line ' + (n + 1) + ' is no JSON: ' + s.slice(0, 80)); } });
    const by = opt('--by'), on = opt('--on'); if (!by || !on){ console.error('--by NAME --on DATE'); process.exit(2); } const t = take(lot, answers, by, on); t.bad.forEach(b => console.log('! ' + b)); t.asks.forEach(q => console.log('? ' + q.card + ' ' + lot[q.card].name + ' #' + q.n + ': ' + q.ask));
    const old = fs.existsSync(VERDICTS) ? JSON.parse(fs.readFileSync(VERDICTS, 'utf8')) : [], all = lay(old, t.verdicts); if (!a.includes('--dry')){ fs.writeFileSync(VERDICTS, text(all)); const F = path.join(__dirname, 'read.json'), M = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {}, b = B.buildAll({ loose: true, zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', 'elysium-rules.js')) }), by2 = new Map(b.cards.map(c => [String(c.id), c])); for (const id of t.ok) if (by2.has(id)) M[id] = { e: B.mark(by2.get(id)), by, on }; fs.writeFileSync(F, '{\n' + Object.keys(M).sort((x, y) => x - y).map(id => JSON.stringify(id) + ':' + JSON.stringify(M[id])).join(',\n') + '\n}\n'); const s = b.stops.filter(s => t.ok.has(String(s.c.card.id))); if (s.length){ console.log('verdicts that find no line: ' + s.length); s.slice(0, 5).forEach(x => console.log(B.tell(x))); } } console.log(Object.keys(lot).length + ' cards, ' + t.read + ' read whole · ' + t.verdicts.length + ' verdicts, ' + t.asks.length + ' left open, ' + t.bad.length + ' not taken · ' + all.length + ' in the list' + (a.includes('--dry') ? ' (nothing written)' : '')); process.exit(t.bad.length ? 1 : 0); }
  console.error('usage: node cards/read.js --sheet --out DIR [...] | --take DIR/lot-01 ANSWERS.jsonl --by NAME --on DATE [--dry] | --self-test'); process.exit(2);
}
