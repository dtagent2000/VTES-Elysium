#!/usr/bin/env node
'use strict';
/* test-v5-cards.js v1.3.0 (25 Dec 2026) -- THE V5 CARD BENCH: each card of the V5 library round (RULINGS D-150,
   docs/specs/spec-v5-complete-2026-12-22.md) played by the bots' real code on the abstract table, and what the table then shows.

   test-card-scenarios.js proves a NUMBER from the exactness record; this bench proves a card's own SENTENCE: the state that calls for
   the card, the lines the table hears, what the other seats' bots do with them, and the counters, zones and pools afterwards. A case is
   { card, what, spec, want, not, check }: `want` [[seat, /line/]] each heard at least once, in any order; `not` never heard; `check(r)`
   returns true or what is wrong. --missing lists the V5 cards with no case here: their entries stood before the round and have their tests in
   the suite, test-cardfx.js or the scenario bench; it names those that have none anywhere. --grammar: every line shape is heard, and every
   forbidden line has the shape of one that is. --without plays each case once more with its card taken out of every hand, library and board, or a
   vampire's own text taken off it: a case that is still green proves nothing about the card, unless it says that nothing happens (a list to
   read, no failure). A case in which a bot waits out a safety net, or another bot's answer, fails whatever else it shows: two bots that do not hear each
   other; so does one that leaves the shared counter open, or whose books do not agree (an `invariant flag`: a pool or a strike that two sides count
   differently; tests/books.js: what the lines of a fight and of an action say against each other; `flag: true` where the case plants one). --key runs
   the positions of zero-vtes's tests alone (tests/answer-key.json: each test's class).

   Usage: node test-v5-cards.js [--card NAME (or its start)] [--verbose] [--missing] [--grammar] [--newgame] [--without] [--key] [--bot FILE]   (exit 1 on a failure)                              */
const T = require('./elysium-bot-abstract.js');           // first: it installs the virtual clock before the bot is required
const path = require('path'), books = require('./tests/books.js');
const argv = process.argv.slice(2), arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
if(arg('--bot')) T.useBot(arg('--bot'));
const FX = T.fxData();
const CASES = [], HEARD = {}, SAID = new Set(), FORBID = [];
const add = (card, what, spec, want, o) => CASES.push(Object.assign({ card, what, spec, want: want || [] }, o || {}));
const pv = w => { const n = T.pickVampire(Object.assign({ noText: true }, w)); if(!n) throw new Error('no vampire for ' + JSON.stringify(w)); return n; };
const DEATH = 'Death and the Soul', POWER = 'Power and the Inner Voice', CAINE = 'Caine', CATHARI = 'Cathari';
const stakes = n => bots => { bots[0]._annStakes = () => n; };   // the action is worth n: the announce modifiers' question isolated from the bleed in hand
const loves = (...names) => bots => { const b = bots[0], f = b._caScore.bind(b); b._caScore = a => f(a) + (names.includes(a.name) ? 20 : 0); };   // the acting bot takes that card's action if it is legal at all: the card's effect, not its price
const esc = s => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const crypt = f => { const n = Object.keys(FX.crypt).sort().find(k => f(Object.assign({ disc: { all: [], sup: [] } }, FX.crypt[k]), k)); if(!n) throw new Error('no such vampire'); return n; };
const IDLE = { name: 'Lisa', pool: 30, hand: [], ready: [] };
const seat = (name, pool, hand, ready, o) => Object.assign({ name, pool, hand, ready }, o || {});
const on = (r, st, name) => r.seats[st - 1].board.filter(c => c.name === name);
const card1 = (r, st, name) => on(r, st, name)[0] || null;
const everOn = (r, st, name, pred) => r.wire.some(x => x.seat === st && x.m.t === 'board' && x.m.pub && (x.m.pub.cards || []).some(c => c && c.name === name && pred(c)));   // did that seat's board ever show the card so
const bloodOf = (r, st, name) => { const c = card1(r, st, name); return c ? (c.blood | 0) : null; };
/* --newgame: the same bots sit down to the same position once more and must say the same lines; then the table deals again, in the server's order (the start, the
   first turn, the deal), and a field in which a bot differs from a fresh one is a mark of the last game (L-95: GAME_MARKS in elysium-bot.js drops those), unless it is
   the session's: the connection, the clock and the room's tempo, how fast each person answers, ids and counters that run on, and what a combat writes before it reads. A case's own mark on a bot is named t_... */
const SESSION = new Set(`o deck fx twd ark persona ws ev token caps players tempo _rt _gid _tok _tokT _seatPicked _noServer _closing _lastSendAt _lastSentT _lastActAt _beatUntil _lastTableAt _lastChatAt _lastChatObj
  _lastChatWireAt _openLine _pushQ _sq _sqT _rngS _aAt _aWho _fTallyAt _hsLastSeq _turnSerial _evTurn _evSer _mSeq _ashSeq _combatTok _combatSerial5 _fitCache _engCache _cfCross _rcT
  _inCombat _curRound _combatAt _combatMyVamp _combatOppOf _combatDmgTaken _cb _cep _cBase _cBaseRound _cSide _rnd _rndAt _xr _oppStrikeCard _rushScoreExp _stealGain
  _noStrikeRound _carrionCrows _borneEnvDmg _borneAnnounced _bundledPress _equipManeuverUsed _equipPreventUsed _v5AimHit _v5AimMine _v5Ended _v5EnvOn _v5Gone _v5Off _v5PairEnds
  _v5PreEnd _v5WantAll _phaseLast _ipDocs _ipEp _lastSay _tallyAway`.split(/\s+/));
const flat = x => { if(x == null || x === false || x === 0 || x === '' || typeof x === 'function') return ''; try { const s = JSON.stringify(x, (k, v) => v instanceof Set || v instanceof Map ? [...v] : v); return s === '{}' || s === '[]' ? '' : s; } catch(e){ return 'a ' + typeof x; } };
const FRESH = {};
function carried(bots){
  const L = [], ps = JSON.stringify(bots[0].players.map(p => ({ seat: p.seat, name: p.name, bot: p.bot, online: true })));
  const deal = b => { b.o.rig = null; b.t_said = []; b.send = m => { b.t_said.push(m.t + ' ' + String(m.html || m.msg || '').slice(0, 90)); }; b.push = () => {}; b._playTurn = async () => {};
    b._dispatch({ t: 'started', players: JSON.parse(ps) }); b._dispatch({ t: 'turn', seat: 1 }); b.t_early = b.t_said.splice(0); b._dispatch({ t: 'dealt', hand: ['Dodge'], unc: [], lib: 60, crypt: 12 }); return b; };
  bots.forEach(b => { const id = b.seat + ps + b.o.persona, f = FRESH[id] || (FRESH[id] = deal(Object.assign(new (T.bot().Bot)(Object.assign({}, b.o, { rig: null, onEvent: () => {}, log: () => {} })), { seat: b.seat }))); deal(b); b.out = true;
    new Set(Object.keys(b).concat(Object.keys(f))).forEach(k => { if(!SESSION.has(k) && k !== 'out' && !/^t_/.test(k) && flat(b[k]) !== flat(f[k])) L.push(k + ' ' + flat(b[k]).slice(0, 80)); });
    if(b.ev && flat([b.ev.shown, b.ev.discards]) !== flat([f.ev.shown, f.ev.discards])) L.push('ev.shown ' + flat(b.ev.shown).slice(0, 80)); if(b.t_early.length) L.push('it said before the deal: ' + b.t_early[0]); });
  return [...new Set(L)];
}
const heard = r => r.lines.filter(l => !/^\u2699/.test(l.txt)).map(l => l.seat + ' ' + l.tier + ' ' + l.txt);   // not the counters' own rows
async function secondGame(c, bots, r){
  bots.forEach(b => { Object.keys(b).forEach(k => { if(/^t_/.test(k) || (typeof b[k] === 'function' && k in Object.getPrototypeOf(b))) delete b[k]; }); b.deck = b.o.deck; });   // what the case hung on them
  const a = heard(r), z = heard(await T.runWindow(Object.assign({}, c.spec, { bots, tailMs: 3000, log: () => {} }))), i = a.findIndex((x, k) => x !== z[k]);
  if(a.join('\n') !== z.join('\n')) return 'the same bots play it differently in a second game: ' + (z[i < 0 ? a.length : i] || '(silence)') + ' -- first: ' + (a[i < 0 ? a.length : i] || '(silence)');
  const L = carried(bots); return L.length ? 'a second game still carries: ' + L.join('; ') : null;
}
const mute = e => !T.hasLines(e.id);   // a vampire with no text of its own, in the card file either
module.exports = { loves, esc, crypt, mute, DEATH, POWER, CAINE, CATHARI, stakes, T, FX, add, pv, IDLE, seat, on, card1, bloodOf, everOn, CASES };

for(const f of ['v5-cases-terms', 'v5-cases-allies', 'v5-cases-actions', 'v5-cases-politics', 'v5-cases-combat', 'v5-cases-bleed', 'v5-cases-gear', 'v5-cases-more', 'v5-cases-riders', 'v5-cases-crypt', 'v5-cases-crypt2', 'v5-cases-audit', 'v5-cases-review', 'v5-cases-key', 'v5-cases-table', 'v5-cases-rules', 'v5-cases-file', 'v5-cases-limits', 'v5-cases-whole', 'v5-cases-register', 'v5-cases-cancel', 'v5-cases-hand', 'v5-cases-moments']) require(path.join(__dirname, 'tests', f + '.js'));

/* a bot's console is its host's to read: outside debug no line of it names a card the bot holds, nor opens with one's name in small letters */
const named = (b, m) => b && !b._debugHand ? b.hand.find(n => m.includes(n) || new RegExp('^' + esc(n) + '\\s*[:(]', 'i').test(m.replace(/\u2019/g, "'"))) : null;
async function main(){
  const only = arg('--card'), key = argv.includes('--key'), again = argv.includes('--newgame'), verbose = argv.includes('--verbose'), mine = c => !(only && !c.card.startsWith(only)) && !(key && !c.key); let ok = 0, bad = 0;
  if(argv.includes('--without')){ const N = T.bot().FX_NORM, still = [], skipped = []; let n = 0;
    for(const c of CASES.filter(mine)){ let had = 0; const drop = L => Array.isArray(L) ? L.filter(x => { const own = N(String((x && x.name) || x || '')) === N(c.card); if(own) had++; return !own; }) : L;
      const seats = c.spec.seats.map(s => Object.assign({}, s, { hand: drop(s.hand), board: drop(s.board), lib: drop(s.lib) })), vamp = had ? null : FX.crypt[Object.keys(FX.crypt).find(k => FX.crypt[k].fx && (k === c.card || k.replace(/ \(G\d.*\)$/, '') === c.card || k.startsWith(c.card + ',')))], own = vamp && vamp.fx; if(c.file){ n++; try { const r = await T.runWindow(Object.assign({}, c.spec, { seats: c.spec.seats.map(s => Object.assign({}, s, { knobs: Object.assign({}, s.knobs || {}, { cards: false }) })), log: () => {} })); if(c.want.every(([st, re]) => T.linesOf(r, st, re).length) && !(c.not || []).some(([st, re]) => T.linesOf(r, st, re).length) && (!c.check || c.check(r) === true)) still.push(c.card + ' \u2014 ' + c.what); } catch(e){} continue; } if(!had && !own){ skipped.push(c.card + ' \u2014 ' + c.what); continue; } n++; if(own) delete vamp.fx;
      try { const r = await T.runWindow(Object.assign({}, c.spec, { seats, log: () => {} })); if(c.want.every(([st, re]) => T.linesOf(r, st, re).length) && !(c.not || []).some(([st, re]) => T.linesOf(r, st, re).length) && (!c.check || c.check(r) === true)) still.push(c.card + ' \u2014 ' + c.what); } catch(e){} if(own) vamp.fx = own; }
    still.forEach(x => console.log('  ' + x)); if(skipped.length) console.log('not played without their card, which the case sets up another way: ' + skipped.length); skipped.forEach(x => console.log('  ' + x)); console.log('without their card: ' + still.length + ' of ' + n + ' cases still green: those that say that nothing happens, and those whose mend lives in the library made from the card file (this run takes the card away, not the library)'); process.exit(0); }
  for(const c of CASES){
    if(!mine(c)) continue;
    let r = null, why = null, bots = null, told = null;
    try {
      const errs = []; r = await T.runWindow(Object.assign({}, c.spec, { tailMs: 3000, setup: (b, h) => { bots = b; if(c.spec.setup) c.spec.setup(b, h); }, log: (st, m) => { const nm = named(bots && bots[st - 1], m); if(nm && !told) told = 'seat ' + st + "'s console names " + nm + ', a card in its hand: ' + m; if(/\berror:/.test(m) || (/within the safety net|^no answer from a bot/.test(m) && !arg('--bot')) || (/^invariant flag/.test(m) && !c.flag && !arg('--bot'))) errs.push(st + ': ' + m); if(argv.includes('--log')) console.log('        ' + st + ' ' + m); } }));
      if(argv.includes('--grammar')){ const G = T.bot().V5_GRAMMAR; for(const l of r.lines) if(l.tier === 'log') for(const k in G) if(G[k].test(l.txt)) (HEARD[k] || (HEARD[k] = { n: 0, ex: l.txt })).n++; }
      if(argv.includes('--grammar')){ r.lines.forEach(l => SAID.add(l.txt)); (c.not || []).forEach(([, re]) => FORBID.push([c, re])); }
      if(errs.length) why = errs.length && 'a bot error: ' + errs[0];
      if(!why && !r.passed) why = 'the turn never ended';
      if(!why && !arg('--bot')){ const last = r.wire.filter(x => x.m.t === 'tally').pop(); if(last && last.m.mode) why = 'the table is left with the ' + last.m.mode + ' counter open (seat ' + last.seat + ')'; }
      for(const [st, re] of c.want) if(!why && !T.linesOf(r, st, re).length) why = 'not heard: ' + re;
      for(const [st, re] of (c.not || [])) if(!why && T.linesOf(r, st, re).length) why = 'heard: ' + T.linesOf(r, st, re)[0].txt;
      if(!why && c.check){ const x = c.check(r); if(x !== true) why = String(x); }
      if(!why) why = told;
      if(!why && !c.flag && !arg('--bot')){ const b = books(r)[0]; if(b) why = 'the two sides\u2019 books do not agree: ' + b; }
      if(!why && again) why = await secondGame(c, bots, r);
    } catch(e){ why = 'threw: ' + (e && e.stack || e); }
    if(why) bad++; else ok++;
    if(why || verbose) console.log((why ? '✗ ' : '✓ ') + c.card + ' — ' + c.what + (why ? '\n    ' + why : ''));
    if(r && (why || argv.includes('--lines'))){ const L = r.lines.filter(l => argv.includes('--weights') || !/^⚙|^Phase: |^Turn passed|is seated\. We answer|^With several bots|^Hold on|does not maneuver|does not press|has nothing before/.test(l.txt)); L.slice(argv.includes('--lines') ? 0 : -14).forEach(l => console.log('      ' + l.seat + ' ' + l.tier + ': ' + l.txt.slice(0, 220))); }
  }
  if(argv.includes('--grammar')){   // every line one engine bot reads from another, heard from a bot in this run: a reader with no speaker is a line that changed
    const G = T.bot().V5_GRAMMAR; let mute = 0; Object.keys(G).forEach(k => { const x = HEARD[k]; if(!x) mute++; console.log((x ? '✓ ' : '✗ ') + k + (x ? ' ×' + x.n + '  ' + x.ex : '  never heard')); }); console.log('grammar: ' + (Object.keys(G).length - mute) + '/' + Object.keys(G).length); if(mute) bad++;
    // every forbidden line, whoever's name is in it, is one some case hears: a line the bot never writes cannot be missed (egress pass 2)
    const who = Object.keys(FX.crypt).map(esc).concat('Hanna', 'Viktor', 'Lisa').sort((a, b) => b.length - a.length), said = [...SAID], any = (re, own) => { let x = re.source; who.concat(esc(own)).forEach(n => { if(x.includes(n)) x = x.split(n).join('.+?'); });   // own: a card that stays in the hand is played by its name in no case at all
      const g = new RegExp(x, re.flags); return said.some(t => g.test(t)); };
    const dumb = only ? [] : FORBID.filter(([c, re]) => !any(re, c.card)); dumb.forEach(([c, re]) => console.log('✗ ' + c.card + ' — ' + c.what + ': no case ever hears the forbidden ' + re)); console.log('forbidden lines: ' + (FORBID.length - dumb.length) + '/' + FORBID.length + ' have the shape of a line heard'); if(dumb.length) bad++; }
  if(!only){   // the answer key (tests/answer-key.json) and the cases name each other: a test classed put or wrong has its case, a case its test
    const K = require('./tests/answer-key.json').tests, keyed = new Set(CASES.map(c => c.key).filter(Boolean)), lost = Object.keys(K).filter(k => ['put', 'wrong'].includes(K[k][0]) && !keyed.has(k)).concat([...keyed].filter(k => !K[k]));
    lost.push(...Object.keys(K).filter(k => { const m = /^bench: (.+?)(?: — |$)/.exec(K[k][1]); return m && !CASES.some(c => c.card.startsWith(m[1])); }));
    lost.forEach(k => console.log('✗ the answer key and the cases disagree on ' + k)); if(lost.length) bad++; }
  if(argv.includes('--missing')){   // the V5 decks' library cards with no case here (their entries stood before the round), and which of them no other test names either
    const fs = require('fs'), N = T.bot().FX_NORM, have = new Set(CASES.map(c => N(c.card))), names = new Map();
    fs.readdirSync(__dirname).filter(f => /^deck-[a-z]+\.json$/.test(f)).forEach(f => { const d = JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')); if(/^V5 /.test(d.name)) d.library.forEach(c => names.set(N(c.name), c.name)); });
    const tmp = path.join(require('os').tmpdir(), 'v5-missing-' + process.pid + '.json'); require('child_process').execFileSync(process.execPath, ['test-card-scenarios.js', '--json', tmp], { cwd: __dirname, stdio: 'ignore' });   // the scenario bench's cards: a row of the exactness record proves nothing until a window plays it
    const played = JSON.parse(fs.readFileSync(tmp, 'utf8')).details.map(d => d.card).join('\n'); fs.unlinkSync(tmp);
    const other = ['test-bot-logic.js', 'test-cardfx.js'].map(f => fs.readFileSync(path.join(__dirname, f), 'utf8')).join('\n') + played, L = [...names].filter(([k]) => !have.has(k)).map(([, n]) => n).sort(), bare = L.filter(n => !other.includes(n) && !other.includes(n.replace(/'/g, "\\'")));
    console.log('V5 library cards: ' + names.size + ', with a case here ' + (names.size - L.length) + ', without ' + L.length + ': ' + L.join('; ')); console.log('of those, named in no other test: ' + bare.length + (bare.length ? ': ' + bare.join('; ') : '')); }
  console.log('V5 card bench: ' + ok + '/' + (ok + bad) + ' (' + new Set(CASES.map(c => c.card)).size + ' cards)');
  process.exit(bad ? 1 : 0);
}
if(require.main === module) main().catch(e => { console.error(e); process.exit(2); });
