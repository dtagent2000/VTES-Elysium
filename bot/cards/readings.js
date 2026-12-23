#!/usr/bin/env node
'use strict';
/* cards/readings.js -- THE READINGS SIDE BY SIDE (the shared plan, step 2a; planning/SPEC-E-joint-pass.md, section 10, round 1). Three witnesses are asked the same of every
   printed line, and what they say stands in one table, a row a fact (card, line, field):
     text   KRCG's text through the client half's engine        cards/text.js
     defs   zero-vtes's definitions through our word tables      cards/defs.js
     hand   the library the bots run on                          cards/hand.js
   A row is `agree` (every witness that speaks says the same), `differ`, or `one` (a single witness speaks). A witness that cannot speak of a field is silent, and that is not a "no";
   one that can, and says nothing, says none. Verdicts (cards/verdicts.json) settle the rows that differ; a row that nobody has settled stands in the list.

   Usage (from bot/): node cards/readings.js [--wave N | --only N] [--part library|crypt] [--card NAME] [--field F] [--on play|use|then|holds] [--state differ|one|agree] [--out FILE.md] [--json FILE]
                      node cards/readings.js --self-test                 [--zero DIR] [--rules FILE] */
const fs = require('fs'), path = require('path'), os = require('os');
const L = require('./lines.js'), T = require('./text.js'), D = require('./defs.js'), H = require('./hand.js');
const { J, normName, facts, align, FIELDS, isObj } = L;

/* what a witness can speak of. On a line it has read whole, an absent value is "none"; on one it has read in part (`_more`, `more`) an absent value is silence */
const PLAY = { text: ['at', 'any', 'who', 'req', 'there', 'price', 'aim', 'goes', 'later', 'act', 'dir', 'st', 'early'], defs: ['at', 'who', 'req', 'there', 'price', 'aim', 'goes', 'later', 'act', 'st', 'early', 'when', 'if', 'lim'] };
const INPLAY = ['at', 'who', 'price', 'aim', 'act', 'st', 'when', 'whose', 'early', 'if', 'lim'];
function speaks(w, line, field){
  if (line._silent && line._silent.includes(field)) return false;
  if (line.on === 'play'){ if (w === 'hand') return false; return PLAY[w].includes(field) && !(w === 'defs' && line._more && /^(who|req|there|aim|if|price|goes|lim)$/.test(field)); }
  if (w === 'text') return !line.more && (INPLAY.includes(field) || field === 'dir'); if (w === 'defs') return !line._more && INPLAY.includes(field); return false;
}
/* fields that do not lie side by side in the two formats, taken to one before they are compared. Each rule says why */
function level(l, w, card){
  const q = Object.assign({}, l);
  if (q.on === 'play'){
    if (q.act && q.act !== 'card' && q.act !== 'bleed') delete q.if;                                            // the action's kind says it
    if (w === 'defs' && q.aim && q.aim.kind === 'seat') q._seat = true;                                       // whom a bleed is sent on to, a Methuselah chosen: the engine of the text asks for minions and cards, a seat is asked by the table
    if (w === 'defs' && /^(equip|employ)$/.test(q.act || '') && !q.goes) q.goes = { to: q.aim && q.aim.kind !== 'seat' ? 'aim' : 'self' }; if (w === 'defs' && q.early && !(q.fx || []).some(e => /^(stealth|intercept)$/.test(e.do))) delete q.early;      // their mark for any play that need not wait for a need, a block attempt too; ours is for the printed exception
    if (w === 'defs' && q.act === 'recruit' && !q.goes) q.goes = { to: 'play' };      // the action's kind says where such a card lies
    if (q.there) q.there = q.there.map(x => x.of ? Object.assign({}, x, { of: normName(x.of) === normName(card.name) ? 'card' : x.of.toLowerCase() }) : x);                      // the card's own name is the card
    if (q.price && q.price.xIs) { q.price = Object.assign({}, q.price); delete q.price.xIs; }
    if (q.later && q.later.raw) q.later = { when: q.later.when };
    if (q.aim){ q.aim = Object.assign({}, q.aim); delete q.aim.for; delete q.aim.may; }                          // for whom it is good, and whether it may be left out: the text's own judgement
    if (q.goes && q.goes.if) { q.goes = Object.assign({}, q.goes); delete q.goes.if; }                          // where a condition stands beside the place, its words differ and its fact does not
  } else { if (q.aim){ q.aim = Object.assign({}, q.aim); delete q.aim.for; delete q.aim.may; } if (q.price && q.price.late){ q.price = Object.assign({}, q.price); delete q.price.late; } }
  return q;
}
/* two values that say one thing in two ways: a condition in the card's own words (`text`) beside the same number under a condition in ours; an effect whose target one of the readers cannot
   name. The fuller one stands. -> the value both mean, or undefined */
const words = v => isObj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, (k === 'per' && !/^(counter|X|copy|point)$/.test(x)) || k === 'left' ? '*' : words(x)])) : Array.isArray(v) ? v.map(words) : v;      // `per` and `left` quote the card: two quotations of one thing are one
const same = (x, y) => J(words(x)) === J(words(y)), under = (p, q) => same(p.if, q.if) && Object.keys(p).every(k => same(p[k], q[k]));
function fuller(A, B){ const left = B.slice(), out = []; let more = 0; for (const e of A){ let i = left.findIndex(f => same(f, e)); if (i < 0){ i = left.findIndex(f => under(e, f) || under(f, e)); if (i < 0) return null; more++; } const f = left.splice(i, 1)[0]; out.push(under(e, f) ? f : e); } return more || out.length ? out : null; }      // the same effects, and one of the two says a word more of one (its range, its end, "optional"): the fuller stands, with one witness for that word
const alone = v => Object.assign([v], { alone: true });
function loose(field, x, y, on){
  if (x === y) return x; if (x === undefined || y === undefined) return /^(who|req|aim|if|lim|early|whose|there|goes|at)$/.test(field) || (field === 'price' && on !== 'play') ? alone(x === undefined ? y : x) : undefined;      // one says something and the other nothing: no contradiction, and one witness
  if (/^(who|req|aim|price|lim|goes)$/.test(field)){ const A = JSON.parse(x), B = JSON.parse(y); if (typeof A.left === 'string' && typeof B.left === 'string') A.left = B.left = A.left.length > B.left.length ? A.left : B.left;      // words that neither of them understands: the longer quotation
    if (isObj(A) && isObj(B) && !['any', 'none'].some(k => A[k] && B[k] && J(A[k]) !== J(B[k]))){ const both = Object.keys(A).filter(k => B[k] !== undefined); const extra = [...Object.keys(A), ...Object.keys(B)].filter(k => !both.includes(k)); if (both.length && both.every(k => J(A[k]) === J(B[k])) && (field !== 'price' || extra.every(k => /^(xIs|late|discardOf|ashOf)$/.test(k)))) return alone(J(Object.assign({}, A, B))); } return undefined; }
  if (field === 'if'){ const A = JSON.parse(x), B = JSON.parse(y), has = (L, c) => L.some(z => J(z) === J(c)), a = A.filter(c => !has(B, c)), b = B.filter(c => !has(A, c)); if (!a.length || !b.length) return alone(a.length ? x : y); if (a.length === 1 && b.length === 1){ if (a[0].text && !b[0].text) return y; if (b[0].text && !a[0].text) return x; if (a[0].text && b[0].text) return y; if (a[0].is && b[0].is && a[0].is.who === b[0].is.who && isObj(a[0].is.a) && isObj(b[0].is.a)){ const m = loose('req', J(a[0].is.a), J(b[0].is.a)); if (Array.isArray(m)) return alone(J(A.filter(c => has(B, c)).concat({ is: { who: a[0].is.who, a: JSON.parse(m[0]) } }).sort((p, q) => J(p) < J(q) ? -1 : 1))); } } return undefined; }
  if (field === 'there'){ const A = JSON.parse(x), B = JSON.parse(y), plain = L => J(L.map(e => isObj(e.one) && Object.keys(e.one).every(k => k === 'kind') ? Object.assign({}, e, { one: 'minion' }) : e).sort((p, q) => J(p) < J(q) ? -1 : 1)); return plain(A) === plain(B) ? x : undefined; }      // 'a vampire can have only one' beside 'a minion ...': the text's word, for the other reader has one word for both
  if (!/^fx:/.test(field)) return undefined;
  const A = [].concat(JSON.parse(x)), B = [].concat(JSON.parse(y)); if (A.length !== B.length) return undefined; if (field !== 'if'){ const f = fuller(A, B); if (f) return alone(A.length === 1 && !Array.isArray(JSON.parse(x)) ? J(f[0]) : J(f)); } const bare = e => { const q = Object.assign({}, e); if (q.if && q.if.some(c => c.text)) q.if = '*'; return q; }, out = [], left = B.slice();
  for (const e of A){ const i = left.findIndex(f => { const p = bare(e), q = bare(f); if (p.if === '*' && q.if) q.if = '*'; if (q.if === '*' && p.if) p.if = '*'; if (field === 'fx:retarget'){ delete p.to; delete q.to; } if (field === 'if' && (p.text || q.text)) return !!p.text && !!q.text; return J(p) === J(q); }); if (i < 0) return undefined; const f = left.splice(i, 1)[0]; out.push((e.if && e.if.some(c => c.text)) || (f.to && !e.to) || e.text ? f : e); }
  return out.length === 1 && !Array.isArray(JSON.parse(x)) ? J(out[0]) : J(out);
}
/* a line in play as both have it, where they say one thing in two ways. The text's own word stands where the definitions have one word for two things, and what their engine needs and no card prints is no fact */
const PHASE = /^(unlock|master|minion|influence|discard)$/, COMBAT = /^(beforeRange|range|beforeStrikes|strike|more|prevent|press|roundEnd|combatEnd|combat)$/;
function meet(x, y){   // -> [text's line, the definitions' line]
  const a = Object.assign({}, x), b = Object.assign({}, y); if (a.on === 'play') return [a, b]; for (const l of [a, b]) if (l.whose === 'mine') delete l.whose;      // whose turn: mine, when nothing is said (part A, 2.2)
  for (const l of [a, b]) if (l.who && l.who.is === 'you' && l.who.side === 'mine'){ l.who = Object.assign({}, l.who); delete l.who.side; }
  if (a.who && b.who){ b.who = Object.assign({}, b.who); if (a.who.is === 'you' && /^(card|bearer)$/.test(b.who.is)) b.who.is = 'you';      // 'you can', printed on a card their engine gives to the card itself
    if (b.who.locked === 'only' && !a.who.locked && (b.fx || []).some(e => e.do === 'unlock' && (!e.to || /^(self|card|bearer)$/.test(e.to)))) delete b.who.locked; }      // nothing to unlock: no word of the card's
  if (b.aim && (b.aim.bearer || b.aim.card)){ const to = b.aim.card ? 'card' : (a.fx || []).map(e => e.to).find(t => /^(card|bearer)$/.test(t)) || 'bearer'; delete b.aim; b.fx = (b.fx || []).map(e => e.to === 'aim' ? Object.assign({}, e, { to }) : e); }      // at the one it lies on: nobody chooses
  if (a.act === 'rush' && b.act === 'rush' && a.aim && b.aim && b.aim.side === 'others' && !a.aim.side){ b.aim = Object.assign({}, b.aim); delete b.aim.side; }      // nobody's minions fight each other [rulebook:combat]
  for (const l of [a, b]) if (l.who && /^(card|bearer)$/.test(l.who.is)) for (const k of ['acting', 'fight']) if (l.who[k]){ l.who = Object.assign({}, l.who); delete l.who[k]; if (!(l.if || []).some(c => c.is && c.is.who === l.who.is && c.is.a && c.is.a[k])) l.if = (l.if || []).concat({ is: { who: l.who.is, a: { [k]: true } } }); }
  const self = a.who && /^(card|bearer)$/.test(a.who.is) ? a.who.is : null; for (const l of [a, b]) if (l.if) l.if = l.if.map(c => c.inCombat === true && self ? { is: { who: self, a: { fight: true } } } : c).filter(c => !(COMBAT.test(l.when) && c.is && c.is.who === self && J(c.is.a) === '{"fight":true}'));      // in combat: the one who uses it is, and a moment of the combat says it
  if (a.who && a.who.is === 'card' && b.price && b.price.lockSelf){ const { lockSelf, ...r } = b.price; b.price = Object.assign(r, { lock: lockSelf }); }      // a minion that locks itself is this card (IN PLAY: price)
  if (a.price && a.price.edge && b.if) b.if = b.if.filter(c => c.edge !== 'me'); if (b.if && ((b.price && b.price.counter) || (b.fx || []).some(e => e.do === 'move' && e.from === 'card' || e.do === 'counter' && e.n < 0 && e.to === 'card')) && !(a.if || []).some(c => c.counters)) b.if = b.if.filter(c => !(c.counters && c.counters.min === 1 && c.counters.max === undefined));      // one cannot pay with what is not there
  const frame = l => PHASE.test(l.when) && (!l.lim || (l.lim.n === 1 && /^(turn|unlock)$/.test(l.lim.per) && !l.lim.by && !l.lim.of)); if (frame(a) && frame(b) && (a.lim || b.lim)) a.lim = b.lim = a.lim || b.lim;      // 'during your master phase, you can': once in it with each copy [advanced:1.2.1]
  return [a, b];
}
/* a witness's lines of one kind. What holds is cut into one effect a line: "cannot act or block" is one line with two effects for one of them and two lines for the other */
function linesOf(w, on){ const seen = new Set(), L = ((w && w.lines) || []).filter(l => { if (l.on !== on) return false; if (on === 'play') return true; const k = J(strip(Object.assign({}, l, { s: undefined, raw: undefined }))); if (seen.has(k)) return false; seen.add(k); return true; });      // their engine has a use for "votes for" and one for "votes against": the card prints one
  return on !== 'holds' ? L : [].concat(...L.map(l => (l.fx || []).length < 2 ? [l] : l.fx.map(e => Object.assign({}, l, { fx: [e] })))); }
function rowsOf(card, W){   // W: { text: {lines, card}, defs: {...}, hand: {...} } -> rows
  const out = [], add = (on, i, field, v, say) => { const who = Object.keys(v).filter(w => say[w]); let alone = false; if (!who.length) return; if (say.text && say.defs && v.text !== v.defs){ let m = loose(field, v.text, v.defs, on); if (Array.isArray(m)){ alone = true; m = m[0]; } if (m !== undefined){ v = Object.assign({}, v, { text: m, defs: m }); if (v.hand !== undefined && loose(field, v.hand, m) === undefined && say.hand && /^fx:/.test(field)){ const n = JSON.parse(m); if (Array.isArray(n) && n.some(e => J(e) === v.hand)) v.hand = m; } } }
    const vals = new Set(who.map(w => v[w] === undefined ? 'null' : v[w])); if (vals.size === 1 && vals.has('null')) return;
    out.push({ id: card.id, name: card.name, on, line: i, field, state: who.length === 1 ? 'one' : vals.size === 1 ? alone ? 'one' : 'agree' : 'differ', ...Object.fromEntries(who.map(w => [w, v[w] === undefined ? null : JSON.parse(v[w])])) }); };
  if (W.text && W.defs && W.text.card && W.defs.card) for (const k of ['unique', 'trifle', 'outOfTurn', 'burnOption', 'body', 'words', 'sect', 'title', 'serves', 'circle', 'merged']) add('card', null, k, { text: W.text.card[k] === undefined ? undefined : J(W.text.card[k]), defs: W.defs.card[k] === undefined ? undefined : J(W.defs.card[k]), ...(W.hand && /unique|trifle|outOfTurn/.test(k) ? { hand: W.hand.flags[k] ? 'true' : undefined } : {}) }, { text: true, defs: true, hand: !!W.hand && !(k === 'unique' && !W.hand.flags.unique) });
  for (const on of ['play', 'use', 'then', 'holds']){
    const A = linesOf(W.text, on).map(l => level(l, 'text', card)), B = linesOf(W.defs, on).map(l => level(l, 'defs', card)), C = on === 'play' && W.hand ? W.hand.lines : [];
    const sameTags = on === 'play' && A.length === B.length && A.every((a, i) => J((a.at || []).slice().sort()) === J((B[i].at || []).slice().sort()));
    const pairs = sameTags ? A.map((_, i) => [i, i]) : on === 'play' ? pairPlay(A, B) : align(A, B);
    (W.pairs = W.pairs || {})[on] = pairs;
    for (const [i, j] of pairs){ let a = i === null ? null : A[i], b = j === null ? null : B[j]; if (a && b) [a, b] = meet(a, b); const fa = a ? facts(a) : {}, fb = b ? facts(b) : {}, at = i !== null ? i : 'd' + j; let c = null;
      if (on === 'play' && a && C.length){ const key = J((a.at || []).slice().sort()); c = C.find(x => J((x.at || []).slice().sort()) === key) || (C.length === 1 && !C[0].at ? C[0] : null); }
      const fc = c ? facts(c) : {};
      if (!a || !b){ if (W.text && !(on !== 'play' && W.noInPlay)) out.push({ id: card.id, name: card.name, on, line: at, field: 'line', state: 'one', [a ? 'text' : 'defs']: strip(a || b) }); continue; }
      if (b._seat && fa.aim === undefined) delete fb.aim;                                                       // a Methuselah chosen: the engine of the text asks for minions and cards, a seat is asked by the table
      const keys = new Set(FIELDS.concat(Object.keys(fa), Object.keys(fb), Object.keys(fc)));
      const any = f => f === 'when' && on !== 'play' && fa.when !== undefined && fb.when !== undefined && fa.when !== fb.when ? (fa.when === '"any"' ? 'text' : fb.when === '"any"' ? 'defs' : '') : '';      // 'any': no moment is printed, and the other one knows the moment the effect has
      for (const f of keys){ const say = { text: fa[f] !== undefined || speaks('text', a, f), defs: fb[f] !== undefined || speaks('defs', b, f), hand: c ? fc[f] !== undefined || (H.speaks(W.hand, f) && !/^fx:|^(at|any|req)$/.test(f)) : false }; if (/^fx:/.test(f)) say.hand = fc[f] !== undefined; if (any(f)) say[any(f)] = false;
        const v = { text: fa[f], defs: fb[f], hand: fc[f] }; if (f === 'price' && say.hand){ const cut = x => { if (x === undefined) return x; const p = JSON.parse(x); delete p.late; delete p.x; return Object.keys(p).length ? J(p) : undefined; }; if (v.hand === card.cost || (v.hand === undefined && !card.cost)) say.hand = false; else if (cut(v.text) === cut(v.hand) || cut(v.defs) === cut(v.hand)) v.hand = cut(v.text) === cut(v.hand) ? v.text : v.defs; }
        if (/^fx:/.test(f)){ const n = x => x === undefined ? undefined : x; v.text = n(v.text); } add(on, at, f, v, say); } }
  }
  return out;
}
const strip = l => { const q = {}; for (const k of Object.keys(l)) if (k[0] !== '_') q[k] = l[k]; return q; };
function pairPlay(A, B){   // by level, in printed order; a line of theirs that no line of ours has stands alone
  const used = new Set(), out = A.map((a, i) => { const k = J((a.at || []).slice().sort()), j = B.findIndex((b, x) => !used.has(x) && J((b.at || []).slice().sort()) === k); if (j >= 0) used.add(j); return [i, j >= 0 ? j : null]; }); B.forEach((_, j) => { if (!used.has(j)) out.push([null, j]); }); return out;
}
function readAll(o){
  const V = require(o.vtes || '../vtes.json'), R = require(path.resolve(o.rules)), defs = D.readDefs(o.zero), hand = H.readHand(require('../elysium-cardfx.json').lib), w = JSON.parse(fs.readFileSync(path.join(__dirname, 'waves.json'), 'utf8')), wave = new Map(); for (const p of ['library', 'crypt']) for (const k of Object.keys(w[p])) for (const i of w[p][k]) wave.set(i, +k);
  const all = [];
  for (const c of V){ const crypt = c.types.some(t => /Vampire|Imbued/.test(t)), wv = wave.get(c.id) || 5; if (o.part && (o.part === 'crypt') !== crypt) continue; if (o.only ? wv !== o.only : wv > (o.wave || 5)) continue; if (o.card && normName(c.name) !== normName(o.card) && normName(c.printed_name) !== normName(o.card)) continue;
    const W = { text: T.readText(R, c), defs: defs.byId.get(c.id) || null, hand: crypt ? null : hand.get(normName(c.name)) || hand.get(normName(c._name)) || null, noInPlay: !R.inPlay && !o.loose }; if (W.noInPlay && W.defs) W.defs = Object.assign({}, W.defs, { lines: W.defs.lines.filter(l => l.on === 'play') });
    const printed = {}; for (const [k, w] of [['blood_cost', 'blood'], ['pool_cost', 'pool'], ['conviction_cost', 'conv']]) if (c[k] !== undefined && c[k] !== null && c[k] !== '' && String(c[k]) !== 'X' && +c[k]) printed[w] = +c[k];
    const rows = rowsOf({ id: c.id, name: c.printed_name, cost: Object.keys(printed).length ? J(printed) : undefined }, W); all.push({ card: { id: c.id, name: c.printed_name, types: c.types, text: c.card_text, rulings: c.rulings }, wave: wv, crypt, W, rows, pairs: W.pairs, unread: W.text.unread, miss: W.defs ? W.defs.miss : [] }); }
  return { all, commit: defs.commit, reader: R.VERSION };
}
function table(rows){ const m = new Map(); for (const r of rows){ const k = r.on + ' ' + r.field; const e = m.get(k) || { agree: 0, differ: 0, one: 0, alone: {} }; e[r.state]++; if (r.state === 'one'){ const w = ['text', 'defs', 'hand'].find(x => r[x] !== undefined); e.alone[w] = (e.alone[w] || 0) + 1; } m.set(k, e); } return m; }
function selfTest(o){   // a fault planted in each witness must be found, and nothing else must move
  let n = 0, f = 0; const ok = (c, m) => { n++; if (!c){ f++; console.log('FAIL ' + m); } };
  const mk = () => ({ text: { card: {}, lines: [{ on: 'play', at: ['dom'], act: 'bleed', st: 0, dir: true, price: { blood: 1, late: true }, fx: [{ do: 'bleed', n: 2 }] }, { on: 'play', at: ['DOM'], act: 'card', st: 1, dir: false, price: { blood: 1, late: true }, aim: { kind: 'vampire', younger: true, side: 'mine', where: 'uncontrolled' } }] },
    defs: { card: {}, lines: [{ on: 'play', at: ['dom'], act: 'bleed', st: 0, price: { blood: 1, late: true }, fx: [{ do: 'bleed', n: 2 }] }, { on: 'play', at: ['DOM'], act: 'card', st: 1, price: { blood: 1, late: true }, aim: { kind: 'vampire', younger: true, side: 'mine', where: 'uncontrolled' }, fx: [{ do: 'blood', n: 3, to: 'aim' }] }] },
    hand: H.readEntry('X', { t: ['action'], cost: { blood: 1 }, req: { disc: ['dom'] }, modes: [{ at: 'dom', dir: true, fx: { bleed: 2 } }, { at: 'DOM', fx: { actStealth: 1 } }] }) }), card = { id: 1, name: 'X' };
  const differ = W => rowsOf(card, W).filter(r => r.state === 'differ').map(r => r.line + ':' + r.field);
  ok(differ(mk()).length === 0, 'three readings that say the same differ nowhere: ' + differ(mk()));
  let W = mk(); W.text.lines[0].fx[0].n = 3; ok(differ(W).join() === '0:fx:bleed', 'a wrong bleed in the text\'s reading: ' + differ(W));
  W = mk(); W.defs.lines[1].aim.side = 'others'; ok(differ(W).join() === '1:aim', 'a wrong target in the definitions\': ' + differ(W));
  W = mk(); W.hand.lines[1].st = 0; ok(differ(W).join() === '1:st', 'a wrong stealth in the bots\': ' + differ(W));
  W = mk(); delete W.defs.lines[0].price; ok(differ(W).join() === '0:price', 'a price that one of them has and the other not: ' + differ(W));
  W = mk(); W.defs.lines[0]._more = true; delete W.defs.lines[0].price; ok(differ(W).length === 0, 'a line read in part is silent on what it lacks: ' + differ(W));
  const u = { on: 'use', who: { is: 'you' }, price: { lock: true }, when: 'attempt', fx: [{ do: 'intercept', n: 1, to: 'aim' }] }, v = { on: 'use', who: { is: 'minion' }, act: 'card', st: 0, fx: [{ do: 'burn', to: 'card' }] };
  W = { text: { card: {}, lines: [u, v] }, defs: { card: {}, lines: [v, Object.assign({}, u, { price: { lock: true, pool: 1 } })] } }; ok(differ(W).join() === '0:price', 'the uses of a card are paired by what they are, not by their order: ' + differ(W));
  { const say = (x, y) => rowsOf(card, { text: { card: {}, lines: [Object.assign({ on: 'use', who: { is: 'you' }, when: 'unlock' }, x)] }, defs: { card: {}, lines: [Object.assign({ on: 'use', who: { is: 'you' }, when: 'unlock' }, y)] } }).filter(r => r.state !== 'agree').map(r => r.field + ':' + r.state + ':' + J(r.text)).join();
    ok(say({ if: [{ edge: 'me' }] }, { if: [{ edge: 'me' }, { dir: true }] }) === 'if:one:[{"dir":true},{"edge":"me"}]', 'a condition that only one of them has: one witness'); ok(/^if:differ/.test(say({ if: [{ edge: 'me' }] }, { if: [{ dir: true }] })), 'two that say different things differ'); ok(/^aim:differ/.test(say({ aim: { kind: 'vampire', side: 'mine' } }, { aim: { kind: 'vampire', side: 'prey' } })) && /^aim:one/.test(say({ aim: { kind: 'vampire', side: 'mine' } }, { aim: { kind: 'vampire' } })), 'a target: a word more, and another word'); }
  ok(L.hash('') === '811c9dc5' && L.hash('Ⓓ') === L.hash('Ⓓ') && L.hash('a') === 'e40c292c', 'the check number is FNV-1a over UTF-8');
  if (o.zero && fs.existsSync(path.join(o.zero, 'data', 'defs.json')) && fs.existsSync(path.join(__dirname, '..', 'vtes.json'))){ const g = readAll(Object.assign({}, o, { card: 'Govern the Unaligned' })).all[0]; ok(g && g.rows.length > 8 && !g.rows.some(r => r.state === 'differ'), 'Govern the Unaligned: ' + (g ? g.rows.filter(r => r.state === 'differ').map(r => r.line + ':' + r.field) : 'not found')); }
  console.log('cards/readings --self-test: ' + (n - f) + ' of ' + n + ' checks passed'); return f === 0;
}
module.exports = { readAll, rowsOf, linesOf, table, level };
if (require.main === module){
  const a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
  const o = { zero: opt('--zero', path.join(os.homedir(), 'zero-vtes')), rules: opt('--rules', path.join(__dirname, '..', 'elysium-rules.js')), wave: +opt('--wave', 5), only: +opt('--only', 0), part: opt('--part'), card: opt('--card') };
  if (a.includes('--self-test')) process.exit(selfTest(o) ? 0 : 1);
  const { all, commit, reader } = readAll(o); let rows = [].concat(...all.map(c => c.rows)); if (opt('--field')) rows = rows.filter(r => r.field === opt('--field')); if (opt('--on')) rows = rows.filter(r => r.on === opt('--on')); if (opt('--state')) rows = rows.filter(r => r.state === opt('--state'));
  const show = v => v === undefined ? '·' : v === null ? 'none' : JSON.stringify(v);
  if (o.card || opt('--field') || opt('--state')) for (const r of rows.slice(0, +opt('--max', 400))) console.log(r.name + ' ' + r.on + ' ' + r.line + ' ' + r.field + '  [' + r.state + ']  text ' + show(r.text) + '  defs ' + show(r.defs) + (r.hand !== undefined ? '  hand ' + show(r.hand) : ''));
  const t = [...table(rows)].sort((x, y) => y[1].differ - x[1].differ || y[1].one - x[1].one); console.log('\n' + all.length + ' cards; the texts by elysium-rules.js ' + reader + ', the definitions at ' + commit + '\n' + 'fact'.padEnd(20) + 'agree'.padStart(8) + 'differ'.padStart(8) + 'one'.padStart(8) + '   who speaks alone');
  for (const [k, e] of t) console.log(k.padEnd(20) + String(e.agree).padStart(8) + String(e.differ).padStart(8) + String(e.one).padStart(8) + '   ' + Object.entries(e.alone).map(x => x.join(' ')).join(', ')); const s = st => rows.filter(r => r.state === st).length; console.log('all'.padEnd(20) + String(s('agree')).padStart(8) + String(s('differ')).padStart(8) + String(s('one')).padStart(8) + '   cards with a difference: ' + new Set(rows.filter(r => r.state === 'differ').map(r => r.id)).size);
  if (opt('--json')) fs.writeFileSync(opt('--json'), JSON.stringify(rows)); if (opt('--out')) fs.writeFileSync(opt('--out'), all.filter(c => c.rows.some(r => r.state === 'differ')).map(c => '## ' + c.card.name + ' (' + c.card.id + ', wave ' + c.wave + ')\n\n> ' + c.card.text.replace(/\n/g, '\n> ') + '\n\n' + c.rows.filter(r => r.state === 'differ').map(r => '- ' + r.on + ' ' + r.line + ', **' + r.field + '**: text ' + show(r.text) + ' · defs ' + show(r.defs) + (r.hand !== undefined ? ' · hand ' + show(r.hand) : '')).join('\n') + '\n').join('\n'));
}
