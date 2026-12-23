'use strict';
/* cards/hand.js -- the third witness: the library the bots run on (bot/elysium-cardfx.json: compiled from the texts, corrected by hand where a card was read), in part A's words.
   It speaks for what it holds one to one, and for nothing else: on a play line the level, the price, who may play it (clan, sect, title, capacity, Discipline as the level says), the direction, the action's
   printed stealth and the plain numbers (stealth, intercept, bleed, votes, strength), and on the card its flags (unique, trifle, out of turn, a replacement that waits). A key that mixes two things, or that
   is a judgement (`worth`, `archetype`, a note), is no witness. Silent is not "none": a field it has no key for is left out (`speaks`); an action without a printed stealth in it says nothing of stealth.

   readHand(lib) -> Map(normName -> { name, src, flags, lines })           node cards/hand.js --card NAME */
const { normName } = require('./lines.js');
const num = v => typeof v === 'number' && isFinite(v);
const levels = at => { if (!at) return { at: [] }; const any = /\|/.test(at), L = String(at).split(/[+|]/).map(s => s.trim()).filter(Boolean); return any ? { at: L, any: true } : { at: L }; };
const TITLE = t => String(t).toLowerCase().replace(/ member$/, '');
function reqOf(r){ if (!r) return undefined; const q = {}; if (r.clan) q.clans = [].concat(r.clan); if (r.sect) q.sects = [].concat(r.sect); if (r.titles) q.titles = [].concat(r.titles).map(TITLE); else if (r.title) q.titled = true; if (num(r.capMin)) q.min = r.capMin; if (num(r.capMax)) q.max = r.capMax; if (r.path) q.path = r.path; return Object.keys(q).length ? q : undefined; }
const ACTION = ['action', 'equip', 'retain', 'ally', 'political'];
function readEntry(name, e){
  const t = e.t || [], isAct = t.some(x => ACTION.includes(x)), flags = { unique: !!e.unique, trifle: !!e.trifle, outOfTurn: !!e.oot, later: !!e.noReplace }, price = {}, lines = [];
  if (e.cost){ if (num(e.cost.blood)) price.blood = e.cost.blood; if (num(e.cost.pool)) price.pool = e.cost.pool; if (num(e.cost.conv)) price.conv = e.cost.conv; }
  const inPlay = !!e.persistent && !isAct;                                           // a master or an event in play: its modes are what it does while it lies there, not the play
  for (const m of (e.modes || []).length ? e.modes : [{ at: null, fx: {} }]){ if (m.src === 'unmodelled') continue; const f = m.fx || {}, L = Object.assign({ on: 'play' }, levels(m.at)), fx = [];
    if (Object.keys(price).length) L.price = Object.assign({}, price); const q = reqOf(e.req); if (q) L.req = q;
    // on a card that stays in play the library's `dir` was compiled from the whole text, what it lets others do later included: no witness of the play
    if (isAct){ if (!e.persistent && t.every(x => /^(action|political)$/.test(x))) L.dir = !!m.dir; L.st = num(f.actStealth) ? f.actStealth : undefined; }
    const lim = e.limited || m.limited || f.limited;
    if (!inPlay && !(e.persistent && isAct && !/^(action|political)$/.test(t[0]))){                 // an equipment's or an ally's numbers are the bearer's, not the play's
      if (num(f.stealth)) fx.push({ do: 'stealth', n: f.stealth }); if (num(f.intercept)) fx.push({ do: 'intercept', n: f.intercept }); if (num(f.bleed)) fx.push(Object.assign({ do: 'bleed', n: f.bleed }, lim ? { limited: true } : {})); if (num(f.votes)) fx.push({ do: 'votes', n: f.votes }); }
    if (fx.length) L.fx = fx; if (inPlay){ delete L.at; delete L.any; } for (const k of Object.keys(L)) if (L[k] === undefined) delete L[k]; lines.push(L); if (inPlay) break; }
  return { name, src: e.src || 'auto', flags, lines, isAct };
}
function readHand(lib){ const M = new Map(); for (const n of Object.keys(lib)) if (lib[n].src !== 'file') M.set(normName(n), readEntry(n, lib[n])); return M; }      // an entry that was made out of the card file is no witness for it
const speaks = (h, k) => k === 'price' || k === 'req' || k === 'at' || k === 'any' ||  /^fx:(stealth|intercept|bleed|votes)$/.test(k);
module.exports = { readHand, readEntry, speaks };
if (require.main === module){ const a = process.argv.slice(2), i = a.indexOf('--card'), lib = require('../elysium-cardfx.json').lib; if (i < 0){ console.error('usage: node cards/hand.js --card NAME'); process.exit(2); } const h = readHand(lib).get(normName(a[i + 1])); console.log(JSON.stringify(h, null, 1)); }
