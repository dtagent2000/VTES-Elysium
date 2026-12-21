#!/usr/bin/env node
'use strict';
/* test-v5-cards.js v1.0.0 (22 Dec 2026) -- THE V5 CARD BENCH: each card of the V5 library round (RULINGS D-150,
   docs/specs/spec-v5-complete-2026-12-22.md) played by the bots' real code on the abstract table, and what the table then shows.

   test-card-scenarios.js proves a NUMBER from the exactness record; this bench proves a card's own SENTENCE: the state that calls for
   the card, the lines the table hears, what the other seats' bots do with them, and the counters, zones and pools afterwards. A case is
   { card, what, spec, want, not, check }: `want` [[seat, /line/]] each heard at least once, in any order; `not` never heard; `check(r)`
   returns true or what is wrong. A card with no case here is listed (--missing): the round is done when the list is empty.

   Usage: node test-v5-cards.js [--card NAME] [--verbose] [--missing] [--bot FILE]   (exit 1 on a failure)                              */
const T = require('./elysium-bot-abstract.js');           // first: it installs the virtual clock before the bot is required
const path = require('path');
const argv = process.argv.slice(2), arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
if(arg('--bot')) T.useBot(arg('--bot'));
const FX = T.fxData();
const CASES = [];
const add = (card, what, spec, want, o) => CASES.push(Object.assign({ card, what, spec, want: want || [] }, o || {}));
const pv = w => { const n = T.pickVampire(Object.assign({ noText: true }, w)); if(!n) throw new Error('no vampire for ' + JSON.stringify(w)); return n; };
const IDLE = { name: 'Lisa', pool: 30, hand: [], ready: [] };
const seat = (name, pool, hand, ready, o) => Object.assign({ name, pool, hand, ready }, o || {});
const on = (r, st, name) => r.seats[st - 1].board.filter(c => c.name === name);
const card1 = (r, st, name) => on(r, st, name)[0] || null;
const everOn = (r, st, name, pred) => r.wire.some(x => x.seat === st && x.m.t === 'board' && x.m.pub && (x.m.pub.cards || []).some(c => c && c.name === name && pred(c)));   // did that seat's board ever show the card so
const bloodOf = (r, st, name) => { const c = card1(r, st, name); return c ? (c.blood | 0) : null; };
module.exports = { T, FX, add, pv, IDLE, seat, on, card1, bloodOf, everOn, CASES };

for(const f of ['v5-cases-terms']) require(path.join(__dirname, 'tests', f + '.js'));

async function main(){
  const only = arg('--card'), verbose = argv.includes('--verbose'); let ok = 0, bad = 0;
  for(const c of CASES){
    if(only && c.card !== only) continue;
    let r = null, why = null;
    try {
      r = await T.runWindow(c.spec);
      if(!r.passed) why = 'the turn never ended';
      for(const [st, re] of c.want) if(!why && !T.linesOf(r, st, re).length) why = 'not heard: ' + re;
      for(const [st, re] of (c.not || [])) if(!why && T.linesOf(r, st, re).length) why = 'heard: ' + T.linesOf(r, st, re)[0].txt;
      if(!why && c.check){ const x = c.check(r); if(x !== true) why = String(x); }
    } catch(e){ why = 'threw: ' + (e && e.stack || e); }
    if(why) bad++; else ok++;
    if(why || verbose) console.log((why ? '✗ ' : '✓ ') + c.card + ' — ' + c.what + (why ? '\n    ' + why : ''));
    if(r && (why || argv.includes('--lines'))) r.lines.forEach(l => { if(l.tier !== 'log' || !/^⚙/.test(l.txt) || argv.includes('--weights')) console.log('      ' + l.seat + ' ' + l.tier + ': ' + l.txt); });
  }
  if(argv.includes('--missing')){ const have = new Set(CASES.map(c => c.card)); console.log('cards with a case: ' + have.size); }
  console.log('V5 card bench: ' + ok + '/' + (ok + bad) + ' (' + new Set(CASES.map(c => c.card)).size + ' cards)');
  process.exit(bad ? 1 : 0);
}
if(require.main === module) main().catch(e => { console.error(e); process.exit(2); });
