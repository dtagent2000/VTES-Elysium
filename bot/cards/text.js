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
  if (mo.declined) return 'declined'; if (mo.announce) return 'announce'; if (mo.poll || mo.polling) return 'polling'; if (mo.attempt) return 'attempt'; if (a.out === 'blocked') return 'blocked'; if (mo.after) return 'after'; return undefined;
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
        const req = filters(R.need(t, lv)); if (req) l.req = req;
        const A = R.aim(t, lv, p, types); if (A){ l.aim = filters(A); if (!R.mustName(t, lv, p, types, A)) l.aim.may = true; if (R.helps(t, lv)) l.aim.for = true; }
        const th = [].concat((R.onlyOne(t, lv, card.printed_name || card.name) || []).map(oneOf), R.onceAGame(t) ? [{ once: 'game' }] : [], (R.musters(t, lv) || []).map(thereOf)); if (th.length) l.there = th;
        const U = R.puts(t, lv, p, types); if (U){ l.goes = { to: U.unc ? 'uncontrolled' : U.to === 'chosen' ? 'aim' : U.to }; if (U.locked) l.goes.locked = true; if (U.even) l.goes.even = true; if (R.perhaps(U)) l.goes.if = [{ text: U.when }]; }
        const la = R.replaceWhen(t); if (la) l.later = la.raw ? { when: la.when, raw: la.raw } : la;
        const mo = (m && p !== 'action' && p !== 'master' && p !== 'event' && R.moment(t, lv)) || {}, w = m ? momentOf(m, mo, p) : undefined; if (w) l.when = w;
        if (mo.kind && mo.kind.length) ifs.push({ act: mo.kind.length === 1 ? mo.kind[0] : mo.kind }); if (mo.dir === 'you') ifs.push({ atMe: true }); else if (mo.dir === true || mo.dir === 'dir') ifs.push({ dir: true }); if (m && m.range) ifs.push({ range: m.range });
        if (ifs.length) l.if = ifs; if (m && m.early) l.early = true; if (m && m.dir) l.dir = true;
        if (p === 'action'){ const s = R.said(t, lv).join(' '); l.act = ACT[types.find(x => ACT[x])] || (m && m.isBleed ? 'bleed' : (l.if || []).some(c => c.act === 'hunt') ? 'hunt' : 'card'); if (l.act !== 'card') delete l.if; l.st = m && m.ast != null ? m.ast : /\+(\d) stealth[^.]*?action/.test(s) ? +RegExp.$1 : l.act === 'card' || l.act === 'bleed' ? 0 : 1; if (l.dir === undefined) l.dir = false; }
        const fx = numbers(m, p); if (fx.length) l.fx = fx;
      } catch (e){ errs.push(p + ' ' + i + ': ' + e.message); }
      out.push(l); });
  }
  return { lines: out, errs };
}
/* the plain numbers the engine reads on a level. A number under a condition (`hangs`) is no plain number and is left out */
function numbers(m, part){
  const fx = []; if (!m) return fx; const n = (k, v) => { if (typeof v === 'number' && v) fx.push({ do: k, n: v }); };
  if (part !== 'action') n('stealth', m.st); n('intercept', m.ic); n('bleed', m.bl); n('votes', m.v); n('strength', m.str);
  for (const e of fx) if (e.do === 'bleed' && m.limited) e.limited = true;
  return fx;
}
/* The sentences of a text and the places a play line speaks for: what stands above the levels and its own (part A, 3.9). Needs sentences() of 1.3.0. */
function readText(R, card){
  const t = card.card_text || '', crypt = (card.types || []).some(x => /Vampire|Imbued/.test(x)), out = { lines: [], unread: [], errs: [] };
  if (!crypt){ const p = playLines(R, card); out.lines = p.lines; out.errs = p.errs; }
  if (R.inPlay){ try { out.lines = out.lines.concat(R.inPlay(t, card.types || [], card.printed_name || card.name).map(l => normLine(l))); if (R.inPlayUnread) out.unread = R.inPlayUnread(t, card.types || [], card.printed_name || card.name); } catch (e){ out.errs.push('inPlay: ' + e.message); } }
  return out;
}
function normLine(l){ const q = Object.assign({}, l); for (const k of ['who', 'aim', 'req']) if (q[k]) q[k] = filters(q[k]); if (q.fx) q.fx = q.fx.map(e => Object.assign({}, e, e.to && typeof e.to === 'object' ? { to: filters(e.to) } : {}, e.from && typeof e.from === 'object' ? { from: filters(e.from) } : {})); return q; }

module.exports = { readText, filters, PART };
if (require.main === module){
  const path = require('path'), a = process.argv.slice(2), opt = k => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : null; };
  const R = require(path.resolve(opt('--rules') || path.join(__dirname, '..', '..', 'client', 'elysium-rules.js'))), V = require('../vtes.json'), n = require('./lines.js').normName;
  if (!opt('--card')){ console.error('usage: node cards/text.js --card NAME [--rules FILE]'); process.exit(2); }
  const c = V.find(x => n(x.name) === n(opt('--card')) || n(x.printed_name) === n(opt('--card'))); if (!c){ console.error('no such card'); process.exit(1); }
  console.log(c.card_text + '\n'); const r = readText(R, c); r.lines.forEach(l => console.log(JSON.stringify(l))); if (r.unread.length) console.log('unread:', r.unread); if (r.errs.length) console.log('errors:', r.errs);
}
