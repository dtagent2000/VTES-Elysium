'use strict';
/* cards/text.js -- the first witness: KRCG's text, read by the client half's engine (client/elysium-rules.js). The engine answers in
   its own words; this file puts them in part A's (planning/SPEC-A-cards.md, section 10, point 1) and changes nothing else. A card is
   { name, types, card_text, ... } of bot/vtes.json (krcg-v5.js). The library: one line a level (`play`), then what the card does while it lies in play
   (`inPlay`, from the engine's 1.3.0 on). The crypt: `inPlay` alone.

   readText(R, card) -> { lines, unread, h }     R: the engine (require of elysium-rules.js) */

/* ---- the engine's filters in part A's words (section 10's table) ---- */
function filters(o){
  if (!o || typeof o !== 'object') return o; if (Array.isArray(o)) return o.map(filters);
  const q = {}; const add = (k, v) => { q[k] = [...new Set((q[k] || []).concat(v))]; };
  if (o.not && typeof o.not === 'object' && !Array.isArray(o.not)){                    // need(): what the minion must not be, as one object
    const { not, ...r } = o; Object.assign(q, filters(r)); if (not.titled || (not.titles && not.titles.length)) q.titled = false; if (not.sects && not.sects.length) q.notsects = not.sects; if (not.clans && not.clans.length) q.notclans = not.clans; if (not.words && not.words.length) q.notwords = not.words; return q; }
  for (const k of Object.keys(o)){ const v = o[k]; if (v === undefined || v === null || (Array.isArray(v) && !v.length)) continue;
    if (k === 'vampire'){ if (v) q.kind = 'vampire'; continue; }
    if (k === 'what'){ const w = String(v); if (/^(location|retainer|equipment)$/.test(w)) q.kind = w; else if (w === 'card') q.kind = q.kind || 'card'; else if (w === 'Gehenna') q.gehenna = true; else add('words', w); }
    else if (k === 'zone'){ if (v === 'torpor') q.torpor = true; else q.where = v; }
    else if (k === 'nots') q.none = [].concat(filters(v));
    else if (k === 'word' || k === 'words') add('words', v);
    else if (k === 'not' || k === 'notwords') add('notwords', v);
    else if (k === 'kind'){ if (v === 'mixed') continue; if (v === 'off'){ q.where = 'uncontrolled'; q.kind = 'vampire'; continue; } q.kind = q.kind && q.kind !== 'card' ? q.kind : v; }
    else if (k === 'side' && v === 'all') q.n = 'all';
    else if (k === 'wears') q.has = v.map(z => ({ named: z.name, n: z.n }));
    else if (k === 'imbued'){ if (v) q.kind = 'imbued'; }
    else if (k === 'nottitles' && v === true) q.titled = false;
    else if (k === 'free') continue;                                                    // a mark of the engine's own (plan 7.8, 1)
    else if (k === 'any'){ if (v !== true) q.any = filters(v); }
    else if (k === 'on') q.on = v === 'self' ? 'self' : filters(v);
    else q[k] = v && typeof v === 'object' && !Array.isArray(v) ? filters(v) : v; }
  return q;
}
const oneOf = z => { const w = String(z.on || '').toLowerCase(), of = z.what || 'card'; if (/^(methuselah|seat)$/.test(w)) return { one: 'seat', of };
  return { one: /^(vampire|minion|equipment|location)$/.test(w) ? { kind: w } : w === 'gargoyle' ? { breeds: ['gargoyle'] } : w === 'anarch' ? { sects: ['Anarch'] } : { raw: w }, of }; };
const thereOf = z => z.gehenna != null ? Object.assign({ gehenna: z.n || 1 }, z.gehenna === 'others' ? { of: 'others' } : {}) : { n: z.n, want: filters(z.want || { raw: z.raw }) };

const PART = { 'Action': 'action', 'Political Action': 'action', 'Equipment': 'action', 'Retainer': 'action', 'Ally': 'action', 'Power': 'action', 'Action Modifier': 'modifier', 'Reaction': 'reaction', 'Combat': 'combat', 'Master': 'master', 'Event': 'event', 'Conviction': 'conviction' };
const ACT = { 'Political Action': 'political', 'Equipment': 'equip', 'Retainer': 'employ', 'Ally': 'recruit' };
/* the moment a level names itself (the engine's own marks), as one of the 29; what a type implies is left out, as part A 2.2 says */
function momentOf(m, mo, part){
  const a = mo.after || {}; if (part === 'combat'){ if (m.end === 'round') return 'roundEnd'; if (m.end === 'combat') return 'combatEnd'; if (m.before === 'range') return 'beforeRange'; if (m.before === 'strikes') return 'beforeStrikes'; return undefined; }
  if (mo.fight && a.fight) return 'after'; if (mo.declined) return 'declined'; if (mo.announce) return 'announce'; if (mo.poll || mo.polling) return 'polling'; if (mo.attempt) return 'attempt'; if (mo.after) return 'after'; return undefined;
}
function playLines(R, card){
  const t = card.card_text || '', types = card.types || [], out = [], errs = [];
  for (const p of [...new Set(types.map(x => PART[x]).filter(Boolean))]){
    let ms = []; try { ms = R.usable(t, p, types); } catch (e){ errs.push('usable: ' + e.message); } if (!ms.length) ms = [null];
    ms.forEach((m, i) => { const lv = m || undefined, l = { on: 'play', at: (m && m.at) || [], _part: p, _i: m && m.i != null ? m.i : i }; if (m && m.any) l.any = true;
      try {
        const who = Object.assign({}, R.players(t, p, lv) || {});
        for (const z of Object.keys(who)){ if (who[z] === true && z !== 'open' && z !== 'blocker' && z !== 'hunt') who[z] = 'too'; if (z === 'blocker' && who[z]) who[z] = 'only'; if (!who[z]) delete who[z]; }
        const ifs = []; if (who.hunt){ delete who.hunt; ifs.push({ act: 'hunt' }); } if (Object.keys(who).length) l.who = who;
        const req = Object.assign({}, filters(R.need(t, lv)) || {}, (card.clans || []).length ? { clans: card.clans } : {}, card.path ? { path: card.path } : {}); if (Object.keys(req).length) l.req = req;      // the clan and the Path stand on the card as icons, not in its text
        const A = R.aim(t, lv, p, types); if (A){ l.aim = filters(A); if (!R.mustName(t, lv, p, types, A)) l.aim.may = true; if (R.helps(t, lv)) l.aim.for = true; } else if (/\buncontrolled region\b/.test(R.said(t, lv).join(' '))) l._silent = ['aim'];      // the engine does not ask for a slot there yet (part A, section 10, point 2)
        const th = [].concat((R.onlyOne(t, lv, card.printed_name || card.name) || []).map(oneOf), R.onceAGame(t) ? [{ once: 'game' }] : [], (R.musters(t, lv) || []).map(thereOf)); if (th.length) l.there = th;
        const U = R.puts(t, lv, p, types); if (U){ l.goes = { to: U.unc ? 'uncontrolled' : U.to === 'chosen' ? 'aim' : U.to }; if (U.locked) l.goes.locked = true; if (U.even) l.goes.even = true; if (R.perhaps(U)) l.goes.if = [{ text: U.when }]; }
        const la = R.replaceWhen(t); if (la) l.later = la.raw ? { when: la.when, raw: la.raw } : la;
        const cost = COST(card);
        const mo = (m && p !== 'action' && p !== 'master' && p !== 'event' && R.moment(t, lv)) || {}, w = m ? momentOf(m, mo, p) : undefined; if (w) l.when = w;
        if (mo.kind && mo.kind.length) ifs.push({ act: mo.kind.length === 1 ? mo.kind[0] : mo.kind }); { const a = mo.after || {}; if (a.ref === 'passed') ifs.push({ passed: true }); if (a.ref === 'failed') ifs.push({ passed: false }); if (a.out === 'success') ifs.push({ success: true }); if (a.out === 'blocked') ifs.push({ blocked: true }); }
        if (mo.dir === 'you') ifs.push({ atMe: true }); else if (mo.dir === true || mo.dir === 'dir') ifs.push({ dir: true }); if (m && p === 'combat'){ if (m.rng) ifs.push({ range: m.rng }); if (m.r1) ifs.push({ round: 1 }); if (m.r2) ifs.push({ round: 'later' }); }
        if (ifs.length) l.if = ifs; if (m && m.early && (p === 'modifier' || p === 'reaction' || p === 'combat')) l.early = true;      // on a master or an action the words speak of what the card does later, in play
        if (m && m.dir) l.dir = true;
        if (p === 'action'){ const s = R.said(t, lv).join(' '); l.act = ACT[types.find(x => ACT[x])] || (m && m.isBleed ? 'bleed' : (l.if || []).some(c => c.act === 'hunt') ? 'hunt' : /(?:^|Ⓓ |\. )[Ee]nter combat with\b/.test(s) && !/\bbleed\b[^.]*\. *(?:If|After)\b/i.test(s) ? 'rush' : 'card'); if (l.act !== 'card') delete l.if; l.st = m && m.ast != null ? m.ast : /\+(\d) stealth[^.]*?action/.test(s) ? +RegExp.$1 : l.act === 'card' || l.act === 'bleed' ? 0 : 1; if (l.dir === undefined) l.dir = false; }
        const fx = numbers(m, p); if (who.other === 'only' && p === 'modifier') for (const e of fx) if (/^(stealth|bleed)$/.test(e.do) && !e.to) e.to = 'actor';      // one who does not act adds it to the one who does
        if (m && (p === 'modifier' || p === 'reaction')) for (const h of R.hangs(t, lv)){ const k = { st: 'stealth', ic: 'intercept', bl: 'bleed', votes: 'votes' }[h.k]; if (k && typeof h.add === 'number') fx.push(Object.assign({ do: k, n: h.add }, k === 'bleed' && m.limited ? { limited: true } : {}, { if: [{ text: h.when }] })); else if (k) l._silent = (l._silent || []).concat('fx:' + k); }
        if (fx.length) l.fx = fx;
        if (mo.pays) for (const k of ['blood', 'pool', 'edge']) if (mo.pays[k]) cost[k] = k === 'edge' ? true : (typeof cost[k] === 'number' ? cost[k] : 0) + mo.pays[k]; if (Object.keys(cost).length) l.price = Object.assign(cost, p === 'action' ? { late: true } : {});
      } catch (e){ errs.push(p + ' ' + i + ': ' + e.message); }
      out.push(l); });
  }
  return { lines: out, errs };
}
/* what the engine reads of a level's effects: the plain numbers, the strike, and the few words it has a mark for. A number under a condition (`hangs`) is no plain number: the
   engine keeps it apart, and so it is left out here. On the play of a card that stays in play the numbers in its text are the card's, not the play's: they come from inPlay() */
const TILL = { round: 'round', strike: 'strike' };
function strikeOf(s){ if (s.dodge) return { kind: 'dodge' }; if (s.ends) return { kind: 'ends' }; if (s.steal) return Object.assign({ kind: 'steal', n: s.steal }, s.ranged ? { ranged: true } : {}); if (s.other || (s.n === 0 && !s.base)) return null;
  return s.base === 'strength' ? Object.assign({ kind: s.hand ? 'hand' : 'weapon' }, s.n ? { plus: s.n } : {}, s.agg ? { aggr: true } : {}, s.ranged ? { ranged: true } : {}) : Object.assign({ kind: 'damage', n: s.n }, s.ranged ? { ranged: true } : {}, s.agg ? { aggr: true } : {}); }
function numbers(m, part){
  const fx = []; if (!m) return fx; const n = (k, v, o) => { if ((typeof v === 'number' && v) || v === 'X') fx.push(Object.assign({ do: k, n: v }, o || {})); };
  if (part === 'action'){ if (m.isBleed) n('bleed', m.bl, m.limited ? { limited: true } : {}); return fx; } if (part === 'master' || part === 'event') return fx;
  n('stealth', m.st); if (!m.strike) n('intercept', m.ic); if (part !== 'combat') n('bleed', m.bl, m.limited ? { limited: true } : {}); if (part !== 'combat') n('bleed', m.red ? -m.red : 0, { to: 'actor' }); n('votes', m.votes);
  if (part === 'combat'){ if (m.strike){ const s = strikeOf(m.strike); if (s) fx.push(Object.assign({ do: 'strike' }, s)); if (m.strike.man) fx.push({ do: 'maneuver', n: 1 }); } if (m.man) fx.push(Object.assign({ do: 'maneuver', n: 1 }, typeof m.man === 'string' ? { range: m.man } : {})); if (m.press) fx.push(Object.assign({ do: 'press', n: 1 }, typeof m.press === 'string' ? { press: m.press } : {}));
    if (!m.extraX) n('strikes', m.extra, m.limited ? { limited: true } : {}); if (!m.plusX && !m.hard) n('prevent', m.prevent === 99 ? 0 : m.prevent); for (const f of m.fist || []) if (f.str) n('strength', f.str, TILL[f.till] ? { for: TILL[f.till] } : {}); }
  if (m.bounce) fx.push({ do: 'retarget' }); if (m.wake) fx.push({ do: 'wake' }); if (m.unlock && part === 'reaction') fx.push({ do: 'unlock' }); return fx;
}
/* the card itself: what it prints about itself, and its body. The labels stand in the first line ("Unique location. Hunting ground.", "Weapon: gun.", "Zombie with 3 life. 2 strength, 0 bleed.") */
const LABEL = ['location', 'hunting ground', 'haven', 'archetype', 'title', 'discipline', 'trophy', 'gehenna', 'boon', 'investment', 'contract', 'frenzy', 'grapple', 'aim', 'ammo', 'condemnation', 'watchtower', 'operation antigen', 'government', 'vehicle', 'electronic', 'weapon', 'gun', 'melee', 'animal', 'mortal', 'ghoul', 'zombie', 'wraith', 'werewolf', 'mage', 'mummy', 'changeling', 'demon', 'dhampir', 'derivative'];
function cardFacts(card){
  const o = {}, words = new Set(), text = String(card.card_text || ''), S = text.split(/\n|(?<=\.)\s+/).slice(0, 7);
  for (const s0 of S){ let s = s0.replace(/^\[[^\]]+\]\s*/, '').replace(/\.$/, '').replace(/^Master:? ?/i, '').replace(/^out-of-turn\b[:,]? ?/i, () => { o.outOfTurn = true; return ''; }).trim(), low = s.toLowerCase(); if (!low) continue;
    if (/^trifle\b/.test(low)){ o.trifle = true; low = low.replace(/^trifle[:,]? ?/, ''); if (!low) continue; }
    const m = /^(-?\d+) strength, (-?\d+) bleed$/.exec(low); if (m){ o.body = Object.assign(o.body || {}, { str: +m[1], bleed: +m[2] }); continue; }
    const uf = /^unique (trifle)$/.exec(low); if (uf){ o.unique = o.trifle = true; continue; } const u = /^unique\b[:,]? ?/.exec(low); let rest = u ? low.slice(u[0].length) : low; const b = /^(.*?) ?with (\d+) life$/.exec(rest); if (b){ if (o.body && o.body.life) continue; o.body = Object.assign(o.body || {}, { life: +b[2] }); rest = b[1]; }
    const parts = rest.split(/[ :,]+/).filter(x => x && !/^(equipment|retainer|ally|master|and|an?)$/.test(x)); let left = ' ' + parts.join(' ') + ' '; const got = [];
    for (const w of LABEL.slice().sort((x, y) => y.length - x.length)) if (left.includes(' ' + w + ' ')){ got.push(w); left = left.replace(' ' + w + ' ', ' '); }
    if (left.trim() && !(u && !rest)) continue;                                        // a sentence that says more than labels is no label line
    if (u) o.unique = true; got.forEach(w => words.add(w)); }
  if (/\brepresents an? (?:unique )?location\b|\bIn play, this is an? (?:unique )?location\b/.test(text)) words.add('location'); if (/\bthis is a unique location\b/.test(text)) o.unique = true;      // equipment that is a place while in play
  if (words.has('gun') || words.has('melee')) words.add('weapon'); if (words.size) o.words = [...words].sort(); if (card.burn_option) o.burnOption = true; return o;
}
const COST = c => { const p = {}, v = k => c[k] === undefined || c[k] === '' || c[k] === null ? null : String(c[k]) === 'X' ? 'X' : +c[k]; for (const [k, w] of [['blood_cost', 'blood'], ['pool_cost', 'pool'], ['conviction_cost', 'conv']]){ const x = v(k); if (x === 'X') p.x = w; else if (x) p[w] = x; } return p; };
/* The sentences of a text and the places a play line speaks for: what stands above the levels and its own (part A, 3.9). Needs sentences() of 1.3.0. */
function readText(R, card){
  const t = card.card_text || '', crypt = (card.types || []).some(x => /Vampire|Imbued/.test(x)), out = { lines: [], unread: [], errs: [], card: crypt ? {} : cardFacts(card) };
  if (!crypt){ const p = playLines(R, card); out.lines = p.lines; out.errs = p.errs; }
  if (R.inPlay){ try { out.lines = out.lines.concat(R.inPlay(t, card.types || [], card.printed_name || card.name).map(l => normLine(l))); if (R.inPlayUnread) out.unread = R.inPlayUnread(t, card.types || [], card.printed_name || card.name); } catch (e){ out.errs.push('inPlay: ' + e.message); } }
  return out;
}
function normLine(l){ const q = Object.assign({}, l); for (const k of ['who', 'aim', 'req']) if (q[k]) q[k] = filters(q[k]); if (q.fx) q.fx = q.fx.map(e => Object.assign({}, e, e.to && typeof e.to === 'object' ? { to: filters(e.to) } : {}, e.from && typeof e.from === 'object' ? { from: filters(e.from) } : {})); return q; }

/* the places (from 0) of the printed sentences a play line speaks for: what stands above the levels, and its own (part A, 3.9) */
function placesOf(R, card, line, sent){
  const t = card.text || card.card_text || '', bare = s => s.replace(/^(?:\[[^\]]+\]\s*(?:or\s+)?)+/, '').trim(), modes = R.usable(t, line.as || ({ modifier: 'modifier', reaction: 'reaction', combat: 'combat', master: 'master', event: 'event' })[line._part] || 'action', card.types), key = JSON.stringify((line.at || []).slice().sort());
  const lv = modes.find(m => JSON.stringify((m.at || []).slice().sort()) === key), parts = [].concat(...(lv ? R.said(t, lv) : [t]).map(x => R.sentences(x))).map(bare), out = new Set(); parts.forEach(p => { const i = sent.findIndex((s, k) => !out.has(k) && bare(s) === p); if (i >= 0) out.add(i); }); return [...out].sort((a, b) => a - b);
}
module.exports = { readText, filters, cardFacts, placesOf, PART };
if (require.main === module){
  const path = require('path'), a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const R = require(path.resolve(opt('--rules') || path.join(__dirname, '..', '..', 'client', 'elysium-rules.js'))), V = require('../vtes.json'), n = require('./lines.js').normName;
  if (!opt('--card')){ console.error('usage: node cards/text.js --card NAME [--rules FILE]'); process.exit(2); }
  const c = V.find(x => n(x.name) === n(opt('--card')) || n(x.printed_name) === n(opt('--card'))); if (!c){ console.error('no such card'); process.exit(1); }
  console.log(c.card_text + '\n'); const r = readText(R, c); r.lines.forEach(l => console.log(JSON.stringify(l))); if (r.unread.length) console.log('unread:', r.unread); if (r.errs.length) console.log('errors:', r.errs);
}
