'use strict';
/* cards/lines.js -- what every tool of the card file shares (planning/SPEC-A-cards.md): the check number of a text, the canonical form
   of a line, the comparison of two readings field by field, and the check against planning/spec-a.schema.json. Pure: no file is read
   but the schema, and only when schemaCheck() is asked for. */
const fs = require('fs'), path = require('path');

/* ---- the check number of a card's text (part A, 2.7 and 3.9): FNV-1a, 32 bits, over its UTF-8 bytes ---- */
/* what KRCG says of a card beside its text and its rulings, in one number (`k` in cards/settled.json): an entry, or what the lint holds it against, hangs on some of it. An empty field is no field */
const MANY = 200;      // so many cards that KRCG has changed since they were read are passed by with their names; more are no corrections any more, and the check and the lint would look at too little
const PRINTED = ['types', 'blood_cost', 'pool_cost', 'conviction_cost', 'disciplines', 'clans', 'path', 'title', 'capacity', 'burn_option'];
const printed = c => hash(JSON.stringify([c.printed_name || c.name].concat(PRINTED.map(k => c[k] === undefined || c[k] === '' || c[k] === false || (Array.isArray(c[k]) && !c[k].length) ? null : c[k]))));
function hash(text){
  let h = 0x811c9dc5; for (const b of Buffer.from(String(text == null ? '' : text), 'utf8')){ h ^= b; h = Math.imul(h, 0x01000193) >>> 0; }
  return ('0000000' + h.toString(16)).slice(-8);
}

/* ---- names ---- */
function normName(s){
  let t = String(s || '').replace(/™/g, '').replace(/\(TM\)/gi, '').normalize('NFKD').replace(/[̀-ͯ]/g, '');
  const m = /^(.*), (The|An|A)$/.exec(t); if (m) t = m[2] + ' ' + m[1];
  return t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/* ---- the canonical form ---------------------------------------------------------------------------------------------------------
   Two witnesses may say one thing in two ways. canon() takes the ways that mean the same to one form, so that only a difference of
   substance is left. What it does is listed here and nowhere else:
   - `raw` is the text and no fact; an empty key, `false` for "not said", 0 stealth of an undirected ... stay as they are printed.
   - filters: lists are sorted; `kind:'minion'` beside a key that only a vampire can have (clans, sects, titled, min, max, disc, path; not notclans or notsects) is `vampire`;
     `ready` in an aim is a fact: without it a vampire in torpor will do [rulebook:target]. A fight asks for a ready one of somebody else's by itself [rulebook:combat].
     every sect but one is `notsects` with that one.
   - requirements: `ready:true` is dropped (who plays a card, or is asked for by one, is ready unless the text says torpor); a blocker is not said to be locked as well;
     `kind:'vampire'` alone is dropped where the line has a Discipline (only a vampire has one, or an ally that plays such cards as a vampire).
   - effects: `to: 'self'` is what is meant when nothing is said.
   - `there`: a Gehenna event that must lie in play is another one (`of:'others'` goes without saying: the card that asks is in the hand).
   - conditions: one object with many keys becomes many objects with one key; two on one minion that do not contradict each other are one; the list is sorted.
     `act:'bleed'` says nothing where all that holds is a bleed's amount, `inCombat` nothing beside an opposing minion. */
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const SECTS = ['Anarch', 'Camarilla', 'Independent', 'Laibon', 'Sabbat'];
const VAMP = ['clans', 'sects', 'titled', 'titles', 'min', 'max', 'path', 'younger', 'older'];      // what only a vampire can be; that somebody is NOT of a clan says nothing of his kind
function sortKeys(o){ if (Array.isArray(o)) return o.map(sortKeys); if (!isObj(o)) return o; const q = {}; Object.keys(o).sort().forEach(k => { if (o[k] !== undefined) q[k] = sortKeys(o[k]); }); return q; }
const J = v => JSON.stringify(sortKeys(v));
function canonFilter(f, o){
  if (!isObj(f)) return f; const q = {};
  for (const k of Object.keys(f)){ let v = f[k]; if (k === 'raw' || v === undefined || v === null || v === '') continue;
    if (k === 'any' || k === 'none'){ v = [].concat(v).map(x => canonFilter(x, o)).filter(x => Object.keys(x).length); if (!v.length) continue; v.sort((a, b) => J(a) < J(b) ? -1 : 1); if (k === 'any' && v.length === 1){ Object.assign(q, v[0]); continue; } }
    else if (/^(?:on|controls|bears|chosenFor|copyOf|seatOf)$/.test(k) && isObj(v)) v = canonFilter(v, o); else if (k === 'cmp') v = canonCmp(v); else if (k === 'did') v = canonDid(v); else if (k === 'contests' && isObj(v)) v = canonParts(v);
    else if (Array.isArray(v)){ v = [...new Set(v.map(x => typeof x === 'string' ? x : x))]; if (v.every(x => typeof x === 'string')) v.sort(); if (!v.length) continue; }
    q[k] = v; }
  if (q.words) q.words = q.words.map(w => typeof w === 'string' ? w.toLowerCase() : w); if (q.notwords) q.notwords = q.notwords.map(w => typeof w === 'string' ? w.toLowerCase() : w);
  if ((q.kind === 'minion' || q.kind === undefined) && (VAMP.some(k => q[k] !== undefined) || (q.words || []).some(w => /^(black hand|seraph)$/.test(w))) && !q.any && q.kind !== 'ally') q.kind = 'vampire';
  if (q.any){ if (q.kind === 'minion') delete q.kind; for (const k of ['clans', 'sects', 'titles', 'breeds']) if (q.any && q.any.length > 1 && !q[k] && q.any.every(x => x[k]) && new Set(q.any.map(({ [k]: _, ...r }) => J(r))).size === 1){ const { [k]: _, ...r } = q.any[0]; q[k] = [...new Set([].concat(...q.any.map(x => x[k])))].sort(); delete q.any; Object.assign(q, r); } }      // 'a Tremere or a Tremere antitribu' is one list
  if (q.any && !q.any.some(x => x.any || x.on)){ const beside = Object.keys(q).filter(k => !/^(any|none|left|n|named)$/.test(k)); if (beside.length && q.any.every(x => beside.every(k => x[k] === undefined || J(x[k]) === J(q[k])))){ q.any = q.any.map(x => canonFilter(Object.assign({}, x, Object.fromEntries(beside.map(k => [k, q[k]]))), o)).sort((a, b) => J(a) < J(b) ? -1 : 1); beside.forEach(k => { delete q[k]; }); } }      // what stands beside `any` goes for each of them: 'an animal ally or retainer'
  if (Array.isArray(q.disc) && q.disc.length === 1) q.disc = q.disc[0]; if (q.kind === 'other') q.kind = 'card'; if (Array.isArray(q.breeds) && q.breeds.length === 1 && q.breeds[0] === 'imbued'){ delete q.breeds; q.kind = 'imbued'; }
  if (q.gehenna){ if (q.kind === 'card') delete q.kind; if (q.where === 'play') delete q.where; }
  for (const [k, n] of [['sects', 'notsects'], ['notsects', 'sects']]) if (q[k] && q[k].length === SECTS.length - 1 && !q[n]){ const r = SECTS.filter(s => !q[k].includes(s)); if (r.length === 1 && k === 'sects'){ delete q[k]; q[n] = r; } }
  if (q.other === false) delete q.other;
  return q;
}
const canonWho = v => isObj(v) ? canonFilter(v) : v, canonParts = v => Object.fromEntries(Object.entries(v).map(([w, x]) => [w, isObj(x) ? canonFilter(x) : x]));
const canonMeasure = m => !isObj(m) ? m : m.count !== undefined ? Object.assign({}, m, { count: canonWho(m.count) }, m.among ? { among: canonWho(m.among) } : {}) : m.who === undefined ? m : Object.assign({}, m, { who: canonWho(m.who) });
const canonCmp = c => ({ a: canonMeasure(c.a), is: c.is, b: canonMeasure(c.b) }), canonDid = d => Object.assign({}, d, { if: canonIf(d.if) });
function canonIf(list){ const out = [], put = list => list.forEach(c => { if (!isObj(c)) return; Object.keys(c).forEach(k => { let v = c[k]; if (k === 'act' && Array.isArray(v)) v = v.length === 1 ? v[0] : v.slice().sort(); if (k === 'is' && isObj(v)) v = Object.assign({}, v, v.a ? { a: canonFilter(v.a) } : {}); if (/^(?:at|requires|enters|attempts|with|hunted|terms)$/.test(k) && isObj(v)) v = canonFilter(v); if (/^(?:leaves|diab|damage|changes|played|unlocks|gets|moves|fights|contests|draws|forVote)$/.test(k) && isObj(v)) v = canonParts(v); if (k === 'cmp') v = canonCmp(v); if (k === 'did') v = canonDid(v); if (k === 'not') v = canonIf(v); if (k === 'either') v = v.map(canonIf).sort((a, b) => J(a) < J(b) ? -1 : 1); if (k === 'count' && isObj(v) && isObj(v.of)) v = Object.assign({}, v, { of: canonFilter(v.of) }); if (k === 'is' && isObj(v) && isObj(v.a) && (v.a.kind === 'minion' && Object.keys(v.a).length === 1)) return; if (k === 'is' && isObj(v.a)){ const j = out.findIndex(x => x.is && x.is.who === v.who && isObj(x.is.a) && Object.keys(x.is.a).every(z => v.a[z] === undefined || J(v.a[z]) === J(x.is.a[z]))); if (j >= 0){ out[j] = { is: { who: v.who, a: sortKeys(Object.assign({}, out[j].is.a, v.a)) } }; return; } }      // two conditions on one minion that do not contradict each other are one
    out.push({ [k]: v }); }); });      // 'the acting minion is a minion' says nothing
  put([].concat(list || []));
  const seen = new Set(); return out.filter(c => { const s = J(c); if (seen.has(s)) return false; seen.add(s); return true; }).sort((a, b) => J(a) < J(b) ? -1 : 1); }
/* ---- one form for one meaning, on a line that is written (canon() uses it too, and drops besides what is no fact): a maneuver, a press, an additional strike and a strike are the player's to take or leave, so
   `opt` says nothing on them; what the terms of a referendum choose is its `aim` (3.6) ---- */
const FREE = /^(?:maneuver|press|strikes|strike)$/;
/* what an effect is said of, where a reading had words for it: a word of its closed list, or filters (SPEC-A 2.6). [what stands instead, keys that go with it] */
const MELEE = { words: ['melee', 'weapon'] }, OTHER = { 'this strike': ['this'], 'this damage': ['this'], 'this hand strike': ['this'], strikes: ['strike'], 'the opposing minion\'s strike': ['strike'], 'each strike of the opposing minion': ['strike'], 'the initial strike': ['strike', { initial: true }], 'the opposing minion\'s initial strike': ['strike', { initial: true }], 'hand strikes': ['hand'], 'the opposing minion\'s next hand strike this round (including any currently-resolving hand strike)': ['hand', { next: true }], 'the opposing minion\'s next hand or melee weapon strike this round': [['hand', MELEE], { next: true }],
  'the next hand or melee weapon strike': [['hand', MELEE], { next: true }], 'hand and melee weapon strikes': [['hand', MELEE]], 'a melee weapon': [MELEE], 'melee weapons': [MELEE], 'melee weapon strike': [MELEE], 'a ranged weapon': [{ ranged: true, words: ['weapon'] }], weapons: [{ words: ['weapon'] }], guns: [{ words: ['gun'] }], 'gun strikes': [{ words: ['gun'] }], 'ranged strikes': [{ ranged: true }], 'each strike or damaging effect': ['any'], 'a strike or damaging effect': ['any'], 'damage from a retainer': [{ kind: 'retainer' }], 'strikes with the chosen weapon': ['aim'], 'this gun': ['card'],
  'the melee weapon this card is on': ['bearer'], 'the weapon this card is on': ['bearer'], 'the equipment this card is on': ['bearer'], 'the action card that was played': ['played'], 'the action card used for this action': ['played'], 'the political action card that was played': ['played'], 'the political action card that called it': ['played'], 'that card': ['it'], 'those cards': ['it'], 'that copy': ['it'], 'that vampire': ['it'], 'that equipment': ['it'], 'that retainer': ['it'], 'that effect': ['it'], 'the card on this card': [{ kind: 'card', on: 'card' }], 'the cards on this card': [{ kind: 'card', on: 'card' }], 'the vampire on this card': [{ kind: 'vampire', on: 'card' }],
  'blood hunt': ['bloodhunt'], diablerie: ['diab'], 'the diablerie': ['diab'], 'the block resolution': ['block'], 'this vampire\'s strike': ['strike'], 'strike cards': [{ kind: 'card', words: ['strike'] }], 'the next reaction card': [{ kind: 'card', words: ['reaction'] }, { next: true }], 'a card of your choice': [undefined, { by: 'me' }], 'in favor': ['favor'], 'burning the Edge': ['edge'] };
const DISCS = /^strikes that require [A-Z][\w ]+ \[(\w{3})\]$/;
function tidyFx(e, keep){ if (!isObj(e) || e['?']) return e; let q = e; const set = (k, v) => { if (q === e) q = Object.assign({}, e); if (v === undefined) delete q[k]; else q[k] = v; };
  if (e.opt && FREE.test(e.do) && !keep) set('opt'); if (e.of === 'the Edge') set('of', 'edge'); if (e.do === 'put' && e.of === 'card' && e.n !== undefined && /^(?:library|crypt)$/.test(e.from || '')) set('of', { kind: e.from }); if (typeof e.of === 'string' && !/^(?:cannot|must|counter|move|level)$/.test(e.do)){ const m = DISCS.exec(e.of), w = m ? [{ disc: m[1] }] : OTHER[e.of]; if (w){ set('of', w[0]); for (const k of Object.keys(w[1] || {})) if (e[k] === undefined) set(k, w[1][k]); } } if (e.do === 'cannot' && e.of === 'target' && isObj(e.from) && !e.via && e.from.kind !== 'minion' && (e.from.kind === 'card' || e.from.disc || e.from.words || e.from.named)){ set('via', e.from); set('from'); } if ((e.do === 'cannot' || e.do === 'must') && typeof e.of === 'string'){ if (DEEDS[e.of]) set('of', DEEDS[e.of]); else if (/^lock for blocking\b/.test(e.of)){ set('of', 'lock'); set('when', 'blocked'); } } return q; }
/* printed labels are written in small letters everywhere: `words` and `notwords` are lists of labels wherever they stand in a line */
const low = v => { if (Array.isArray(v)){ let q = v; v.forEach((x, i) => { const y = low(x); if (y !== x){ if (q === v) q = v.slice(); q[i] = y; } }); return q; } if (!isObj(v)) return v; let q = v; for (const k of Object.keys(v)){ const x = v[k], y = (k === 'words' || k === 'notwords') && Array.isArray(x) ? (x.some(w => typeof w === 'string' && w !== w.toLowerCase()) ? x.map(w => typeof w === 'string' ? w.toLowerCase() : w) : x) : low(x); if (y !== x){ if (q === v) q = Object.assign({}, v); q[k] = y; } } return q; };
/* a list of acts that is "every action but ..." has leaving torpor among them, which is an action like the others [rulebook:leave-torpor]; two words for one condition are one */
const tidyIf = list => list.map(c => { if (!isObj(c)) return c; if (Array.isArray(c.act) && c.act.length > 7 && !c.act.includes('leave') && !(c.act.includes('hunt') && c.act.includes('bleed') && c.act.length > 11)) return { act: c.act.concat('leave').sort() }; if (typeof c.text === 'string' && /^no block (?:attempt )?is being attempted/.test(c.text)) return { blocking: false };
  if (Array.isArray(c.not)) return { not: tidyIf(c.not) }; if (Array.isArray(c.either)) return { either: c.either.map(tidyIf) }; return c; });
function tidy(l0){
  let l = low(l0); if (Array.isArray(l.if)) l = Object.assign({}, l, { if: tidyIf(l.if).filter((c, i, L) => !isObj(c) || c.blocking === undefined || L.findIndex(x => isObj(x) && x.blocking !== undefined) === i) });
  if (l.on === 'use' && isObj(l.who) && (l.who.torpor === 'too' || l.who.locked === 'too')){ const { torpor, locked, ...r } = l.who; l = Object.assign({}, l, { who: Object.assign(r, torpor && torpor !== 'too' ? { torpor } : {}, locked && locked !== 'too' ? { locked } : {}) }); }      // what a card in play lets its minion do can be done locked and in torpor, unless the text asks for more [advanced:1.5.2] [advanced:5.3.2]
  if (l.on === 'use' && l.act !== undefined && isObj(l.lim) && l.lim.per === 'turn' && l.lim.by === 'minion' && l.lim.of !== 'word' && (l.lim.n === undefined || l.lim.n === 1)){ const { lim: _l, ...r } = l; l = r; }      // a minion takes each action of a card in play once a turn: the rulebook's own limit, on no line [rulebook:allies]
  const q = Object.assign({}, l), T = e => tidyFx(e, l.on === 'then'); if (Array.isArray(l.fx)) q.fx = l.fx.map(T); if (Array.isArray(l.or)) q.or = l.or.map(o => Object.assign({}, o, { fx: (o.fx || []).map(T) }));
  if (isObj(l.terms) && l.terms.choose){ const c = [].concat(l.terms.choose), { choose: _c, ...r } = l.terms; if (!l.aim || c.length < 3){ if (!l.aim){ q.aim = c[0]; if (c[1] && !l.aim2) q.aim2 = c[1]; } if (Object.keys(r).length) q.terms = r; else delete q.terms; } }
  return q;
}
/* what `cannot` and `must` are said of: a closed list (SPEC-A 2.6), and the ways the readings say the same */
const DEEDS = { 'the same action': 'again', 'the same action again': 'again', 'the same political action': 'again', 'be burned': 'burn', 'go to torpor': 'torpor', 'be moved or stolen': 'move', 'be contested': 'contest', 'gain the Edge': 'gain edge', 'gain a title': 'gain title', 'call a blood hunt': 'bloodhunt', 'use this weapon again': 'again' };
function canonFx(fx){ return [].concat(fx || []).map(e => { const q = Object.assign({}, tidyFx(e, false)); if (q.to === 'self') delete q.to; if (isObj(q.to)) q.to = canonFilter(q.to); if (isObj(q.from)) q.from = canonFilter(q.from); if (q.if) q.if = canonIf(q.if); for (const k of ['of', 'a', 'as']) if (isObj(q[k])) q[k] = canonFilter(q[k]); return q; }); }
function canon(line0){
  const line = tidy(line0), l = {}; for (const k of Object.keys(line)){ const v = line[k]; if (v === undefined || v === null) continue; if (k === 'raw' || k[0] === '_') continue; l[k] = v; }
  if (l.at && !l.at.length) delete l.at; if (l.at) l.at = l.at.slice().sort();
  if (l.who){ l.who = canonFilter(l.who); if (!Object.keys(l.who).length) delete l.who; }
  if (l.who && l.who.blocker === 'only' && l.who.locked === 'too') delete l.who.locked;
  if (l.req){ l.req = canonFilter(l.req); if (l.req.ready === true){ delete l.req.ready; if (l.who && l.who.torpor === 'too'){ delete l.who.torpor; if (!Object.keys(l.who).length) delete l.who; } } if (l.at && l.req.kind === 'vampire' && Object.keys(l.req).length === 1) delete l.req; else if (!Object.keys(l.req).length) delete l.req; }
  if (l.aim2){ const { for: f, ...r } = l.aim2; l.aim2 = canonFilter(r); if (f) l.aim2.for = true; if (!Object.keys(l.aim2).length) delete l.aim2; }
  if (l.aim){ const { for: f, may, ...r } = l.aim; l.aim = canonFilter(r); if (l.act === 'rush' || [].concat(l.fx || [], ...(Array.isArray(l.or) ? l.or.map(x => x.fx || []) : [])).some(e => e.do === 'fight' && (e.to === 'aim' || !e.to))){ if (l.aim.ready === true) delete l.aim.ready; if (l.aim.side === 'others') delete l.aim.side; } if (f) l.aim.for = true; if (may) l.aim.may = true; if (!Object.keys(l.aim).length) delete l.aim; }
  if (l.if){ l.if = canonIf(l.if); if (!l.if.length) delete l.if; }
  if (l.fx) l.fx = canonFx(l.fx);
  if (l.if && l.on === 'holds' && (l.fx || []).length && l.fx.every(e => e.do === 'bleed')) l.if = l.if.filter(c => c.act !== 'bleed'); if (l.if && l.if.some(c => c.is && c.is.who === 'foe')) l.if = l.if.filter(c => c.inCombat !== true); if (l.if && !l.if.length) delete l.if;
  if (l.or) l.or = l.or.map(x => ({ fx: canonFx(x.fx) }));
  if (l.when && Array.isArray(l.when)) l.when = l.when.length === 1 ? l.when[0] : l.when.slice().sort();
  if (l.there) l.there = l.there.map(x => { const q = Object.assign({}, x); if (q.gehenna && q.of === 'others') delete q.of; return sortKeys(q); }).sort((a, b) => J(a) < J(b) ? -1 : 1);
  if (l.goes && l.goes.if) l.goes = Object.assign({}, l.goes, { if: canonIf(l.goes.if) });
  return l;
}

/* ---- the fields a line is compared by, in the order the shared plan gives (part E, section 10) ---- */
const FIELDS = ['at', 'any', 'who', 'req', 'there', 'price', 'aim', 'aim2', 'pick', 'goes', 'later', 'act', 'dir', 'st', 'when', 'whose', 'early', 'if', 'lim', 'uses', 'times', 'xIs', 'body', 'terms'];
const WORDS = ['stealth', 'intercept', 'bleed', 'strength', 'votes', 'hand', 'capacity', 'level', 'cost', 'blood', 'life', 'pool', 'counter', 'move', 'unlock', 'lock', 'wake', 'torpor', 'burn', 'control', 'rescue', 'put', 'draw', 'discard', 'show',
  'fight', 'retarget', 'cannot', 'cancel', 'goesOn', 'attempt', 'pass', 'abstain', 'strike', 'ends', 'maneuver', 'press', 'strikes', 'prevent', 'damage', 'is', 'play', 'must', 'mpa', 'dpa', 'transfers', 'range', 'hunt', 'diab', 'vp', 'own'];
function facts(line){   // { field: canonical JSON } ; an effect's facts under `fx:<word>`
  const l = canon(line), o = {};
  for (const k of FIELDS) if (l[k] !== undefined) o[k] = J(l[k]);
  const all = [].concat(l.fx || [], ...(l.or || []).map(x => x.fx)); for (const e of all){ const k = 'fx:' + e.do, { do: _d, ...r } = e; (o[k] = o[k] || []).push(J(r)); }
  for (const k of Object.keys(o)) if (Array.isArray(o[k])) o[k] = o[k].length === 1 ? o[k][0] : '[' + o[k].sort().join(',') + ']';
  return o;
}

/* ---- what the rulebook's own templates and the printed signs add to a line -------------------------------------------------------
   The same for every card, read or not, and never against what a line says already:
   - "During X, do Y" is done once per X with each card [rulebook:during-x-do-y] [advanced:1.2.1]: `lim`, on a use that is no action. A phase comes once a turn. An ability at the polling step is used once per referendum, printed so or not [ANK 20220705].
   - "During your turn" is `whose: 'mine'`. - What makes an action fail cannot be used while a block is being attempted, or once one has succeeded [advanced:3.5.3]: `blocking: false`. - A card with the flight icon asks for it. - A ban on cards says whether it is on playing, using or having them. */
const LABEL = /^\s*(?:\[[^\]]+\]\s*(?:or\s+)?)*(?:As (?:\[[^\]]+\] )*above,? and,? )?(?:Advanced, )?(?:[A-Z0-9][^:.]{1,70}: )?(?:As (?:\[[^\]]+\] )*above,? and,? )?/, COND = /^(?:If [^.]*?, |While [^.]*?, )/, ART = '(?:an?|any|each|every)(?: other)?', CAN = '\\b(?:can|may)\\b(?! only| not)';
const WHOSE = '(?:each of )?(?:your|' + ART + '(?: Methuselah)?.s|another(?: Methuselah.s)?|their|(?:his or her|its|their|his|her|your prey.s|your predator.s|this (?:card|location|vampire|minion|ally|retainer|equipment).s)(?: controller.s)?)';
const EVENTS = [['referendum', '(?:' + ART + ' |the )?(?:polling step of [^.,]*|referendum[^.,]*|[\\w-]+ referendum[^.,]*)'], ['action', ART + ' (?:[\\w-]+ ){0,3}?(?:action|bleed)\\b[^.,]*?'], ['turn', '(?:' + ART + ' of )?(?:your|' + ART + '(?: Methuselah.s)?) turns?\\b[^.,]*?'], ['combat', '(?:the first round of )?(?:' + ART + ' )?(?!(?:that|this|the|resulting|current) )(?:[\\w-]+ )?combat\\b[^.,]*?'], ['turn', WHOSE + ' (?:unlock|master|influence|discard|minion) phases?\\b[^.,]*?']];
/* the third form: 'If X is ready during your unlock phase, you can Y' [LSJ 20011205] -- a state, in a phase or a turn, and what may then be done */
const ONCE = EVENTS.map(([per, x]) => [per, new RegExp('^[Dd]uring ' + x + ', .*?' + CAN), new RegExp(CAN + '[^.;]* during ' + x + '(?= |[.,;]|$)'), per === 'turn' ? new RegExp('^(?:If|While) [^.,;]*?\\b(?:is|are|has|have|control)\\b[^.,;]*? during ' + x + ', [^.;]*?' + CAN) : null]);
const SECT = { prince: 'Camarilla', justicar: 'Camarilla', primogen: 'Camarilla', 'inner circle': 'Camarilla', imperator: 'Camarilla', archbishop: 'Sabbat', bishop: 'Sabbat', cardinal: 'Sabbat', regent: 'Sabbat', priscus: 'Sabbat', baron: 'Anarch', magaji: 'Laibon', kholo: 'Laibon' };
const sectOf = titles => { const S = new Set([].concat(titles || []).map(t => SECT[String(t).toLowerCase()])); return S.size === 1 && !S.has(undefined) ? [...S][0] : null; };      // the one sect of these titles
function once(t){ const w = String(t || '').replace(LABEL, ''), r = w.replace(COND, ''); for (const [per, a, b, c] of ONCE) if (a.test(r) || (b.test(r) && !/\bonce\b|\bexcept during\b/i.test(r)) || (c && c.test(w))) return per; return null; }
function ruled(l, T, v){   // T: the sentences of this line; v: KRCG's record
  let q = l; const set = (k, x) => { if (q === l) q = Object.assign({}, l); q[k] = x; }, F = [].concat(l.fx || [], ...(Array.isArray(l.or) ? l.or.map(o => o.fx || []) : [])).filter(e => isObj(e) && !e['?']);
  if (l.on === 'use' && l.act === undefined && l.lim === undefined && !F.some(e => e.lim)){ const per = T.map(once).find(Boolean) || (l.when === 'polling' ? 'referendum' : null); if (per) set('lim', { n: 1, per }); }
  if (l.on !== 'play' && !l.whose && (l.when === 'any' || l.when === undefined || !/^(?:unlock|master|influence|discard|minion)$/.test(l.when)) && T.some(t => /\b[Dd]uring (?:each of )?your turns?\b/.test(t))) set('whose', 'mine');
  if (!(isObj(l.if) && l.if['?']) && (l.when === 'action' || (l.on === 'use' && l.when === 'any')) && F.some(e => e.do === 'cancel' && e.of === 'action' && e.how === 'failed') && !(l.if || []).some(c => isObj(c) && (c.blocking !== undefined || c.blocked !== undefined))) set('if', (l.if || []).concat({ blocking: false }));
  if (l.on === 'play' && v && (v.disciplines || []).includes('flight') && !(isObj(l.req) && l.req['?']) && !(l.at || []).some(a => /flight/i.test(a)) && !(l.req && [].concat(l.req.words || []).includes('flight'))) set('req', Object.assign({}, l.req || { raw: 'flight' }, { words: [].concat((l.req || {}).words || [], 'flight') }));
  const way = e => { if (!isObj(e) || e.do !== 'cannot' || !isObj(e.of) || e.how) return e; const t = T.join(' '), m = /\b(?:cannot|can't|can not|may not|unable to) (?:\w+ ){0,3}?(play|use|have)\b/.exec(t); return m ? Object.assign({}, e, { how: m[1] }) : e; }; if (Array.isArray(l.fx) && l.fx.some(e => way(e) !== e)) set('fx', l.fx.map(way));
  /* "search ... for a location, reveal it, and move it to your hand": what is moved out of a hidden place is shown to everybody (`shown` on the put); no effect of its own says so */
  if (T.some(t => /\breveals? (?:it|them|him or her|that card)\b|\b[Ss]how (?:it|them) to (?:all|each|the other)\b/.test(t))){ const hidden = e => isObj(e) && e.do === 'put' && /^(?:library|crypt|hand|uncontrolled)$/.test(e.from || '') && e.of !== 'card', told = e => isObj(e) && e.do === 'show' && typeof e.of === 'string' && /\b(?:card|it|them|found|crypt)\b/.test(e.of) && !/^(?:library|crypt|hand)$/.test(e.of) && (e.to === 'each' || e.to === undefined);
    const see = L => L.some(hidden) ? L.filter(e => !told(e)).map(e => hidden(e) && !e.shown ? Object.assign({}, e, { shown: true }) : e) : L; if (Array.isArray(q.fx) && q.fx.some(hidden)) set('fx', see(q.fx)); if (Array.isArray(q.or) && q.or.some(o => (o.fx || []).some(hidden))) set('or', q.or.map(o => Object.assign({}, o, { fx: see(o.fx || []) }))); }
  if (T.some(t => /\bnext unlock\b/.test(t)) && l.on !== 'holds' && Array.isArray(q.fx) && q.fx.some(e => isObj(e) && e.do === 'cannot' && e.of === 'unlock' && e.normal && !e.for)) set('fx', q.fx.map(e => isObj(e) && e.do === 'cannot' && e.of === 'unlock' && e.normal && !e.for ? Object.assign({}, e, { for: 'unlock' }) : e));
  const d = directed(l); if (d !== l.dir) set('dir', d);
  /* a referendum that passes by itself has no polling step, and nothing "during a referendum" can be played or used in it [advanced:3.7.5.4] [PIB 20150105] */
  const said = (list, k) => Array.isArray(list) && list.some(c => isObj(c) && c[k] !== undefined), IF = Array.isArray(l.if) ? l.if : [], W = [].concat(l.when || []), words = isObj(l.if) && l.if['?'], plus = c => { if (!words) set('if', (q.if || []).concat(c)); };
  if (/^(?:play|use)$/.test(l.on) && l.act === undefined && ((W.length && W.every(w => w === 'polling')) || IF.some(c => isObj(c) && c.inReferendum === true)) && !said(IF, 'auto')) plus({ auto: false });
  /* one combat can be queued at a time, so nothing that begins another can be used while one is [RTR 20020501] [advanced:4.9.3]; what a card that ends combat does after it is lost when the combat goes on or another begins, unlocking apart [advanced:4.9.2]; a press that a card gives is for the round it is played in [TOM 19960521] [advanced:4.8] */
  const LATE = /^(?:after|combatEnd|roundEnd)$/, own = e => isObj(e) && !e['?'], begins = e => own(e) && e.do === 'fight', stops = L => L.some(e => own(e) && ((e.do === 'strike' && e.kind === 'ends') || e.do === 'ends')), CB = /^(?:beforeRange|range|beforeStrikes|strike|more|prevent|press|roundEnd|combatEnd|combat)$/;
  if (/^(?:play|use)$/.test(l.on) && l.act === undefined && F.some(e => begins(e) && !e.when) && W.length && W.every(w => LATE.test(w)) && !said(IF, 'again') && !IF.some(c => isObj(c) && said(c.not, 'again'))) plus({ again: false });
  const lost = L => { const S = stops(L) && W.some(w => CB.test(w)); return L.map(e => own(e) && ((e.when && LATE.test(e.when) && ((S && e.do !== 'unlock' && e.when !== 'roundEnd') || (begins(e) && l.act === undefined))) && !said(e.if, 'again') && !said(q.if, 'again')) ? Object.assign({}, e, { if: (e.if || []).concat({ again: false }) }) : l.on === 'play' && own(e) && e.do === 'press' && !e.for && !(W.length === 1 && W[0] === 'press') && (e.when || '') !== 'press' ? Object.assign({}, e, { for: 'round' }) : e); };
  if (Array.isArray(q.fx)){ const x = lost(q.fx); if (x.some((e, i) => e !== q.fx[i])) set('fx', x); } if (Array.isArray(q.or)){ const x = q.or.map(o => { const y = lost(o.fx || []); return y.some((e, i) => e !== o.fx[i]) ? Object.assign({}, o, { fx: y }) : o; }); if (x.some((o, i) => o !== q.or[i])) set('or', x); }
  /* what somebody becomes, and a level that he gains, is for good where nothing is said and the card does not go on saying it (a `holds` line) [advanced:5.9.1] */
  const good = e => own(e) && (e.do === 'is' || e.do === 'level') && !e.for ? Object.assign({}, e, { for: 'game' }) : e; if (l.on !== 'holds'){ if (Array.isArray(q.fx) && q.fx.some(e => good(e) !== e)) set('fx', q.fx.map(good)); if (Array.isArray(q.or) && q.or.some(o => (o.fx || []).some(e => good(e) !== e))) set('or', q.or.map(o => Object.assign({}, o, { fx: (o.fx || []).map(good) }))); }
  /* who plays cards "as a vampire" has the inferior level of the Discipline named [ANK 20180111], and an ally who does counts as Independent [LSJ 20020503] */
  const ally = e => (v && (v.types || []).includes('Ally') && (e.to === undefined || e.to === 'card' || e.to === 'self')) || T.some(t => /\bthis ally\b/i.test(t)), poses = e => { if (!own(e) || e.do !== 'play' || !isObj(e.as) || e.as.kind !== 'vampire' || !isObj(e.of)) return e; const D = [].concat(e.of.disc || []), x = Object.assign({}, e); if (!e.level && D.length && D.every(d => d === String(d).toLowerCase() && d !== 'any')) x.level = 'inferior'; if (!['sects', 'clans', 'titles', 'like'].some(k => e.as[k]) && ally(e)) x.as = Object.assign({}, e.as, { sects: ['Independent'] }); return J(x) === J(e) ? e : x; };
  if (Array.isArray(q.fx) && q.fx.some(e => poses(e) !== e)) set('fx', q.fx.map(poses));
  /* the action of a card in play requires the clan, sect, capacity and title (and the Black Hand's membership) that it asks of the one who takes it, of whom the line speaks in `who` or, for its bearer or the one chosen, in a condition [LSJ 20080604] */
  if (l.on === 'use' && l.act && isObj(l.who) && !(isObj(q.req) && q.req['?'])){ const w = l.who, r = {}, take = x => { for (const k of ['clans', 'sects', 'titles', 'titled', 'min']) if (x[k] !== undefined && x[k] !== false && r[k] === undefined) r[k] = x[k]; const B = [].concat(x.words || []).filter(y => /^(?:black hand|seraph)$/.test(y)); if (B.length && !r.words) r.words = B; if (Object.keys(r).length && x.kind && !r.kind) r.kind = x.kind; };
    take(w); if (Array.isArray(w.any) && w.any.every(x => x.clans || x.sects || x.titles)) r.any = w.any; if (Array.isArray(q.if)) for (const c of q.if) if (isObj(c) && isObj(c.is) && isObj(c.is.a) && (c.is.who === w.is || c.is.who === 'self') && /^(?:bearer|chosen)$/.test(w.is)) take(c.is.a);
    if (Object.keys(r).length && !(Object.keys(r).length === 1 && r.kind)){ if (w.kind) r.kind = w.kind; const x = Object.assign(r, q.req); if (J(x) !== J(q.req)) set('req', x); } }
  /* a title belongs to a sect: what requires a primogen requires a Camarilla vampire [ANK 20261103 vekn-83276], what requires a baron an Anarch [LSJ 20080603] [LSJ 20050128]; and who plays cards "as a prince" does it as one of that sect */
  if (isObj(q.req) && !q.req['?'] && !q.req.sects && sectOf(q.req.titles)) set('req', Object.assign({}, q.req, { sects: [sectOf(q.req.titles)] }));
  const seated = e => own(e) && e.do === 'play' && isObj(e.as) && !e.as.sects && sectOf(e.as.titles) ? Object.assign({}, e, { as: Object.assign({}, e.as, { sects: [sectOf(e.as.titles)] }) }) : e; if (Array.isArray(q.fx) && q.fx.some(e => seated(e) !== e)) set('fx', q.fx.map(seated));
  /* "only one": asked when the card comes to lie there and not when it is played, where that hangs on what the play brings ("if this vampire does not block"); a dodge or another combat is no such thing, and neither is a referendum that passes [ANK 20260805 vekn-83144] [LSJ 20040730-2] */
  if (l.on === 'play' && isObj(q.goes) && Array.isArray(q.goes.if) && Array.isArray(l.there) && q.goes.if.some(c => isObj(c) && !['dodged', 'again', 'passed'].some(k => c[k] !== undefined)) && !q.goes.if.some(c => isObj(c) && c.passed !== undefined) && l.there.some(x => x.one && !x.late)) set('there', l.there.map(x => x.one && !x.late ? Object.assign({}, x, { late: true }) : x));
  /* the part of a price that the text asks for, beside the printed cost: nothing that reduces the cost touches it [ANK 20210226] */
  if (l.on === 'play' && isObj(l.price) && !l.price['?'] && v && 'blood_cost' in v){ const P = l.price, print = k => { const x = v[k + '_cost']; return x === undefined || x === null || x === '' ? 0 : /^\d+$/.test(x) ? +x : x; }; let f; for (const k of ['blood', 'pool']) if (typeof P[k] === 'number' && typeof print(k) === 'number' && P[k] > print(k)) f = (f || 0) + P[k] - print(k); if (P.x && !['blood', 'pool', 'conviction'].some(k => print(k) === 'X')) f = 'X'; if (f !== undefined && P.fixed === undefined) set('price', Object.assign({}, P, { fixed: f })); }
  /* what an action costs is paid as it resolves, whatever it is paid in; only what is locked to take it is locked at once [rulebook:3-resolve-the-action] [advanced:1.7.1] */
  if (l.act && isObj(q.price) && !q.price['?'] && !q.price.late && Object.keys(q.price).some(k => !/^(?:lock|lockSelf|lockOf|fixed|raw)$/.test(k))) set('price', Object.assign({}, q.price, { late: true }));
  /* a card that a strike puts on the opposing minion is part of the strike: a dodge keeps it off [LSJ 19990106-2] [RTR 20041202] */
  if (l.on === 'play' && isObj(q.goes) && q.goes.to === 'foe' && F.some(e => own(e) && e.do === 'strike') && !F.some(e => e.sure) && !said(q.goes.if, 'dodged') && !(isObj(q.goes.if) && q.goes.if['?'])) set('goes', Object.assign({}, q.goes, { if: [{ dodged: false }].concat(q.goes.if || []) }));
  /* the sign printed before a power of an imbued says as what it is used: a [REACTION] only when a reaction could be played [advanced:1.5.1] */
  if (l.on === 'use' && l.as === undefined && l.act === undefined){ const m = T.map(t => /^\s*\[(REACTION|ACTION MODIFIER|COMBAT)\]/.exec(t)).find(Boolean); if (m) set('as', { REACTION: 'reaction', 'ACTION MODIFIER': 'modifier', COMBAT: 'combat' }[m[1]]); }
  /* an equipment card that represents a location is one while it is in play */
  if (l.on === 'holds' && Array.isArray(q.fx) && q.fx.some(e => own(e) && e.do === 'is' && e.to === 'card' && isObj(e.a) && !e.a.kind && Array.isArray(e.a.none) && e.a.none.some(x => x.kind === 'equipment')) && v && (v.types || []).includes('Equipment')) set('fx', q.fx.map(e => e.do === 'is' && e.to === 'card' ? Object.assign({}, e, { a: Object.assign({ kind: 'location' }, e.a) }) : e));
  return q;
}
/* what a rule gives a card in play and no sentence of it says: an equipment that is a location stays with it when the controller changes -- on any minion of the new one, or burned when there is none [RTR 19960112]; an ally who plays cards as a vampire
   can commit no diablerie with them [RTR 19970630] [LSJ 20080717]. -> lines to add at the end */
function given(lines){
  const out = [], pose = lines.find(x => (x.on === 'holds' || x.on === 'use') && (x.fx || []).some(e => e.do === 'play' && isObj(e.as) && e.as.kind === 'vampire' && [].concat(e.as.sects || []).join() === 'Independent'));
  if (pose && !lines.some(x => (x.fx || []).some(e => e.do === 'cannot' && e.of === 'diab'))){ const e = pose.fx.find(y => y.do === 'play'), add = { on: 'holds', s: pose.s, fx: [{ do: 'cannot', of: 'diab', to: e.to || 'card' }] }; if (pose.at) add.at = pose.at; out.push(add); }
  const l = lines.find(x => x.on === 'holds' && (x.fx || []).some(e => e.do === 'is' && e.to === 'card' && isObj(e.a) && e.a.kind === 'location')), any = { kind: 'minion', side: 'mine' };
  return out.concat(l ? [{ on: 'then', s: l.s, when: 'any', if: [{ changes: { who: 'card', what: 'controller' } }], fx: [{ do: 'put', of: 'card', to: any, if: [{ count: { of: any, min: 1 } }] }, { do: 'burn', to: 'card', if: [{ count: { of: any, max: 0 } }] }] }] : []);
}
/* An action is directed when it targets another Methuselah or what another Methuselah controls, whatever the card prints: the \u24b9 is a reminder [rulebook:who-may-attempt-to-block] [rulebook:directed-action]. So `dir` of an action whose target may be anybody's
   is 'aim' (as the one it is aimed at, or the card that gives the action, is somebody else's or one's own); a hand, a library and the uncontrolled region count, an ash heap never does [advanced:3.1.5]. A political action is never directed. What is only chosen for later while something is equipped,
   employed or recruited (Baleful Doll) is no target of the action, and 'never' is printed ("this action is undirected, no matter who controls the event"). */
const OWN = { mine: 1 }, OTHERS = { others: 1, prey: 1, predator: 1, beside: 1, target: 1 };
function whoseAim(a){   // 'own' | 'others' | 'open' | 'nobody'
  if (!isObj(a) || a['?']) return 'nobody'; if (a.any && !a.side && !a.where && !a.on){ const W = [...new Set([].concat(a.any).map(whoseAim).filter(x => x !== 'nobody'))]; return !W.length ? 'nobody' : W.length === 1 ? W[0] : 'open'; }
  if (a.where === 'ash') return 'nobody'; if (a.on === 'self' || a.on === 'bearer' || a.on === 'card') return 'own'; if (OWN[a.side]) return 'own'; if (OTHERS[a.side]) return 'others'; if (a.kind === 'seat' && a.other) return 'others'; if (isObj(a.on) && a.side === undefined) return 'open'; return 'open';
}
function directed(l){
  if (!l.act || typeof l.dir !== 'boolean' || l.act === 'political') return l.dir; if (l.act === 'rush' || l.act === 'bleed') return true;       // one enters combat with another Methuselah's minion, and bleeds another Methuselah [rulebook:bleed]
  const F = [].concat(l.fx || [], ...(Array.isArray(l.or) ? l.or.map(o => o.fx || []) : [])), reached = k => (l.goes && l.goes.to === k) || JSON.stringify(F).includes('"' + k + '"') || !/^(?:equip|employ|recruit)$/.test(l.act), W = ['aim', 'aim2'].filter(k => isObj(l[k]) && reached(k)).map(k => whoseAim(l[k]));
  if (W.includes('others')) return true; if (W.includes('open')) return 'aim';
  if (l.on === 'use' && !W.length && F.some(e => (e.to === 'card' || e.of === 'card') && !/^(?:stealth|intercept|bleed|strength|cannot|must|is|votes)$/.test(e.do))){      // aimed at the card that gives it ('Minions can burn this card'): directed at whoever controls that card, and undirected when it is one's own [LSJ 19990812] [LSJ 20010328]; then 'aim' speaks of the card
    const w = l.who || {}; if (w.side === 'others') return true; if (!/^(?:card|you|seat)$/.test(w.is || '') && w.side !== 'mine') return 'aim'; }
  if (l.on === 'play' && !W.length && !isObj(l.aim) && !isObj(l.aim2)){ const R = F.map(takesIn); if (R.includes('others')) return true; if (R.includes('open')) return 'aim'; }
  if (l.dir && ['aim', 'aim2'].some(k => isObj(l[k]) && l[k].where === 'ash' && !l[k].side)) return 'aim';      // the printed \u24b9 of a card that goes to whoever's ash heap it was (Lifeless Tongues): one's own is nobody else
  return l.dir;
}
/* An action for which nobody is chosen is aimed at all that it takes in, and is directed at every other Methuselah who controls some of it: 'Lock all allies', 'Each other Methuselah locks ..' [LSJ 20080809-1] [RTR 20080808] [advanced:3.1.5]; so 'Each ready unlocked Ravnos gains
   1 blood' as well. Then 'aim' speaks of what the effects take in. Whom something is shown to is no target, neither is anybody by an effect that the action only sets for the rest of the turn (`for`: Pulse of the Canaille [aus]) [ANK 20261028 vekn-83270#m3], nor by what merely follows (`when`) [ANK 20260209 vekn-82798#m4 #m6]. -> 'others' | 'open' | 'nobody' */
function takesIn(e){
  if (e.for || e.when) return 'nobody'; const W = ['from', 'of'].concat(e.do === 'show' ? [] : 'to').map(k => { const v = e[k]; if (v === 'each') return 'others'; if (!isObj(v) || v.n !== 'all' && !(Array.isArray(v.any) && v.any.some(x => x.n === 'all'))) return 'nobody';
    const w = whoseAim(v); return w === 'open' && v.kind === 'seat' && !v.controls && !v.left ? 'others' : w; });
  return W.includes('others') ? 'others' : W.includes('open') ? 'open' : 'nobody';
}
/* ---- what is still said in words ------------------------------------------------------------------------------------------------
   A reader of the file can only ask about it: a condition as `text`, a filter's `left`, an amount or the thing an effect is said of that is no word of the closed lists (SPEC-A 2.5, 2.6). -> [{ k, w }] */
const REF = 'self|bearer|card|actor|blocker|foe|aim|aim2|target|me|prey|predator|owner|each|bearerSeat|whose|chosen|player|diablerist|caster|it', ACT = 'act|bleed|hunt|equip|employ|recruit|political|leave|rescue|diab|anarch|rush|theft';
const CLOSED = { strike: 'this|strike|hand|any|' + REF, strikes: REF, damage: 'this|strike|hand|any|aggravated|' + REF, prevent: 'this|strike|hand|any|' + REF, strength: 'strike|hand', cost: ACT + '|attempt|vote|unlock|strike|press|maneuver|contest|discard|transfer|heal|' + REF, cancel: 'action|attempt|combat|referendum|diab|bloodhunt|block|strike|votes|control|maneuver|played|' + REF, put: 'played|' + REF, play: 'played|' + REF, discard: 'played|' + REF, burn: REF, show: 'hand|library|crypt|uncontrolled|' + REF, control: 'edge|votes|' + REF, votes: 'against|favor|ballots|edge|title', goesOn: 'combat|action', retarget: 'strike',
  level: 'picked|flight|[a-z]{3}', cannot: 'act|block|react|unlock|lock|vote|bloodhunt|strike|strikes|dodge|end|prevent|maneuver|press|recruit|employ|equip|hunt|bleed|political|rush|rescue|diab|transfer|replace|combat|target|contest|yield|burn|torpor|move|again|gain (?:blood|life|pool|title|edge)|text|it' };
CLOSED.must = CLOSED.cannot; const SHUT = Object.fromEntries(Object.entries(CLOSED).map(([k, v]) => [k, new RegExp('^(?:' + v + ')$')])), PER = /^(?:counter|point|X|bleed|seats|margin)$/;
function inWords(l){ const out = [], put = (k, w) => out.push({ k, w });
  const see = v => { if (Array.isArray(v)) return v.forEach(see); if (!isObj(v)) return; for (const k of Object.keys(v)){ const x = v[k]; if (k === 'text' && typeof x === 'string') put('text', x); else if (k === 'left') [].concat(x).forEach(w => put('left', w)); else if (k === 'per' && typeof x === 'string' && v.by === undefined && !/^(?:strike|round|combat|action|turn|unlock|play|game|referendum)$/.test(x) && !PER.test(x)) put('per', x); else if (k === 'xIs' && typeof x === 'string' && !PER.test(x)) put('xIs', x); else if (k === 'among' && typeof x === 'string') put('among', x); else see(x); }
    if (v.do && typeof v.of === 'string' && SHUT[v.do] && !SHUT[v.do].test(v.of)) put('of', v.do + ' ' + v.of); }; see(l); return out; }
/* ---- does it do its target good? (SPEC-A 3.6, `for`) --------------------------------------------------------------------------
   Worked out from what the card does to the one it is aimed at, and no judgement of a reading's own: every effect that reaches it is to its good -> true; one of them harms it -> false; nothing says -> undefined
   (then the word of the text's reader stands). A card that is put on its target does what its lines in play do to the bearer. */
const PLUS = /^(?:blood|life|pool|stealth|intercept|bleed|strength|votes|capacity|hand|hunt|mpa|dpa|transfers|counter)$/, GIFT = /^(?:unlock|rescue|wake|level|prevent|maneuver|press|strikes|strike|play|attempt|retarget)$/, HARM = /^(?:lock|torpor|burn|damage|must|fight|diab|control|abstain)$/;
const sign = n => typeof n === 'number' ? Math.sign(n) : isObj(n) ? sign(typeof n.n === 'number' ? n.n : typeof n.upTo === 'number' ? n.upTo : 1) : 1;
function does(e, ref){   // 1 good for `ref`, -1 bad, 0 nothing that tells
  if (ref === 'bearer' && isObj(e.to) && e.to.side === 'bearer' && HARM.test(e.do)) return -1;                                   // what the card does to the others of the bearer's Methuselah (Mind of a Killer)
  if (e.do === 'move') return e.to === ref ? 1 : e.from === ref ? -1 : 0; if (e.of === ref) return e.do === 'put' ? (/^(?:ready|play)$/.test(e.to) ? 1 : -1) : e.do === 'control' ? -1 : 0; if (e.to !== ref) return 0;
  if (PLUS.test(e.do)) return e.n === undefined ? 0 : e.do === 'counter' && !/^(?:blood|life)$/.test(e.of || '') ? 0 : sign(e.n); if (GIFT.test(e.do)) return 1; if (HARM.test(e.do)) return -1; if (e.do === 'cannot') return e.of === 'target' || e.of === 'burn' ? 1 : -1;
  if (e.do === 'is' && isObj(e.a)) return e.a.titled === false ? -1 : e.a.titled || e.a.titles ? 1 : 0; return 0;
}
const acts = x => (x.if || []).some && (x.if || []).some(c => isObj(c) && isObj(c.is) && c.is.who === 'bearer' && isObj(c.is.a) && c.is.a.acting === true);
const turned = x => (x.if || []).some && (x.if || []).some(c => isObj(c) && isObj(c.is) && c.is.who === 'card' && isObj(c.is.a) && !!c.is.a.kind);      // the card has become something else, on somebody else (Shell Break: a retainer with whoever brought it): no word on the one it was put on
function helps(lines, l, k){
  const all = x => [].concat(x.fx || [], ...(Array.isArray(x.or) ? x.or.map(o => o.fx || []) : [])).filter(e => !e['?']); let good = 0, bad = 0; const see = v => { if (v > 0) good++; else if (v < 0) bad++; };
  all(l).forEach(e => see(does(e, k))); if (k === 'aim' && l.goes && l.goes.to === 'aim') for (const x of lines) if (x.on !== 'play' && !turned(x) && (!x.at || !l.at || J(x.at) === J(l.at))){ const E = all(x), rid = E.some(e => e.do === 'burn' && e.to === 'card') && E.every(e => e.do === 'burn' && e.to === 'card' || e.do === 'unlock' && !e.to); if (x.on === 'use' && x.who && x.who.is === 'bearer'){ if (rid && (x.act || x.price)) bad++; else if (!rid) good++; }
    if (acts(x) && E.some(e => e.do === 'intercept' && e.to !== 'bearer' && sign(e.n) > 0)) bad++; E.forEach(e => see(does(e, 'bearer'))); }   // what the bearer may pay to be rid of is no gift, not either when the action it costs unlocks him again (Burden the Mind), nor what helps those who block him (Soul Painting)
  return bad ? false : good ? true : undefined;
}
/* ---- two lists of lines set beside each other: the pairing that agrees most ---- */
function score(a, b){
  if (a.on !== b.on) return -100; let s = 0; const A = facts(a), B = facts(b);
  const w = { at: 6, act: 5, price: 4, when: 4, whose: 3, who: 3, aim: 3, if: 1, lim: 1, st: 2, dir: 1 };
  if (!Object.keys(A).length && !Object.keys(B).length) return 1;                       // two that say nothing yet: a sentence no key can say, on both sides
  for (const k of new Set(Object.keys(A).concat(Object.keys(B)))){ const g = w[k] || (/^fx:/.test(k) ? 4 : 1); if (A[k] !== undefined && B[k] !== undefined) s += A[k] === B[k] ? g : /^fx:/.test(k) ? g / 2 : -g / 3; else s -= g / 6; }
  return s;
}
function align(A, B){   // -> [[i|null, j|null]]: greedy over the best scores, then what is left alone
  const S = []; A.forEach((a, i) => B.forEach((b, j) => { const s = score(a, b); if (s > -50) S.push([s, i, j]); })); S.sort((x, y) => y[0] - x[0] || x[1] - y[1] || x[2] - y[2]);
  const ia = new Set(), jb = new Set(), out = []; for (const [s, i, j] of S){ if (ia.has(i) || jb.has(j) || s <= 0.5) continue; ia.add(i); jb.add(j); out.push([i, j]); }
  A.forEach((_, i) => { if (!ia.has(i)) out.push([i, null]); }); B.forEach((_, j) => { if (!jb.has(j)) out.push([null, j]); });
  return out.sort((x, y) => (x[0] === null ? 1e6 + x[1] : x[0]) - (y[0] === null ? 1e6 + y[1] : y[0]));
}

/* ---- the schema (planning/spec-a.schema.json), as far as it is used there: type, enum, const, oneOf, properties, required, items, $ref, pattern, minimum ---- */
function schemaCheck(){
  const S = JSON.parse(fs.readFileSync(path.join(__dirname, '..', '..', 'planning', 'spec-a.schema.json'), 'utf8'));
  const T = { object: isObj, array: Array.isArray, string: v => typeof v === 'string', boolean: v => typeof v === 'boolean', integer: v => Number.isInteger(v), number: v => typeof v === 'number', null: v => v === null };
  const ref = r => r.split('/').slice(1).reduce((o, k) => o[k], S);
  function chk(v, s, at, out){
    if (s.$ref) return chk(v, ref(s.$ref), at, out);
    if (s.oneOf){ const hits = s.oneOf.map(x => { const e = []; chk(v, x, at, e); return e; }); if (hits.filter(e => !e.length).length < 1) out.push(at + ': fits none of ' + s.oneOf.length + ' shapes (' + (hits.sort((a, b) => a.length - b.length)[0][0] || '') + ')'); return; }
    if (s.const !== undefined && J(v) !== J(s.const)){ out.push(at + ': ' + J(v) + ' is not ' + J(s.const)); return; }
    if (s.enum && !s.enum.some(x => x === v)){ out.push(at + ': ' + J(v) + ' is not in the list'); return; }
    if (s.type){ const ok = [].concat(s.type).some(t => T[t](v)); if (!ok){ out.push(at + ': ' + J(v).slice(0, 60) + ' is no ' + [].concat(s.type).join('/')); return; } }
    if (s.pattern && typeof v === 'string' && !new RegExp(s.pattern).test(v)) out.push(at + ': ' + v + ' does not match ' + s.pattern);
    if (isObj(v)){ for (const r of s.required || []) if (v[r] === undefined) out.push(at + ': ' + r + ' is missing');
      if (s.minProperties && Object.keys(v).length < s.minProperties) out.push(at + ': too few keys'); if (s.maxProperties && Object.keys(v).length > s.maxProperties) out.push(at + ': too many keys');
      for (const k of Object.keys(v)){ const p = (s.properties || {})[k]; if (p) chk(v[k], p, at + '.' + k, out); else if (s.additionalProperties === false) out.push(at + '.' + k + ': no such key'); } }
    if (Array.isArray(v)){ if (s.minItems && v.length < s.minItems) out.push(at + ': too few'); if (s.items) v.forEach((x, i) => chk(x, s.items, at + '[' + i + ']', out)); }
  }
  return card => { const out = []; chk(card, S, card && card.name || '?', out); return out; };
}

module.exports = { hash, printed, MANY, normName, sortKeys, J, tidy, ruled, given, once, directed, whoseAim, inWords, canon, canonFilter, canonIf, canonFx, facts, align, score, helps, schemaCheck, FIELDS, WORDS, isObj };
