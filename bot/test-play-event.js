#!/usr/bin/env node
/* test-play-event.js v1.0.0 -- THE PLAY EVENT AT THE BOTS (planning/SPEC-C-play.md; PROTOCOL section 12.3; docs/ARCHITECTURE.md, "The play event")
   A person plays, and a line comes with `play` beside it: what the bot under test then does is asked of the real bot, its real handlers and the relay's own cleaning (CORE, out of
   the read-only copy of the client: a field that the relay would cut is cut here too). Hanna and Viktor are people unless a case says otherwise; Claude is the bot at seat 1.
   Then our own lines (wire(), below): the bots play every position of the V5 card bench, and each event they write is held to the relay, to its line and to the others.
     node test-play-event.js [--bot FILE] [--only WORDS] [--no-wire] [--kinds] [--verbose]
   --bot runs the cases on another bot: every case of the register is red on the bytes before the event was read, which is how it earned its place. --kinds prints one example of each kind of event. */
const fs = require('fs'), path = require('path'), vm = require('vm');
const argv = process.argv.slice(2), arg = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const T = require('./elysium-bot-abstract.js'); if(arg('--bot')) T.useBot(arg('--bot'));
const { Bot, SAY, stripTags, FX_NORM } = T.bot(), FX = T.fxData(), html = fs.readFileSync(path.join(__dirname, 'elysium-vtes-bord.html'), 'utf8');
const CORE = vm.runInNewContext(html.slice(html.indexOf('const CORE=(function(){'), html.indexOf('/*@@CORE-END@@*/')) + '\nCORE');
const sleep = ms => new Promise(r => setTimeout(r, ms)), SI = p => SAY.indexOf(p), pv = w => { const n = T.pickVampire(Object.assign({ noText: true }, w)); if(!n) throw new Error('no vampire for ' + JSON.stringify(w)); return n; };
const NAMES = ['Claude', 'Hanna', 'Viktor', 'Mara'];
const vamp = (id, name, blood, o) => Object.assign({ id, name, kind: 'crypt', zone: 'ready', faceDown: false, locked: false, blood, cap: (FX.crypt[name] || {}).cap || 5, attached: [] }, o || {});
const card = (id, name, o) => Object.assign({ id, name, kind: 'lib', zone: 'ready', faceDown: false, locked: false }, o || {});
const V = { act: pv({ minCap: 5, disc: 'DOM' }), mine: pv({ disc: 'AUS', minCap: 5 }), third: pv({ disc: 'OBF', minCap: 5 }), small: pv({ maxCap: 3 }) };
V.fourth = T.pickVampire({ noText: true, minCap: 6, notName: [V.act, V.mine, V.third] });

/* A table: the bot at seat 1, and what the others have on it. o.seats: how many; o.bots: the names of other bots; o.turn: whose turn (Hanna's, seat 2, so that Viktor is her prey and Claude her
   predator with three seats; o.turn 3 makes Claude Viktor's prey). */
function table(o){
  o = o || {}; const said = [], rows = [], u = new Bot(Object.assign({ server: 'ws://127.0.0.1:1', room: 'x', pass: 'x', name: 'Claude', persona: 'expert', deckName: 'malkavian', paceMs: 0, askSecs: 30, phaseSecs: 0.4, twdKnow: 0, contestMs: 0, cardfxData: FX, log: (...m) => { said.push(m.join(' ')); if(argv.includes('--verbose')) console.log('      . ' + m.join(' ')); }, onEvent: (t, d) => { if(t.indexOf('bot:') === 0) rows.push([t.slice(4), d]); } }, o.knobs || {}));
  u.said = said; u.rows = rows; u.sent = []; u.seat = 1; u.started = true; u.pool = o.pool || 20; const n = o.seats || 3; u.players = NAMES.slice(0, n).map((name, i) => ({ seat: i + 1, name, bot: i === 0 || (o.bots || []).includes(name), online: true })); u.turnSeat = o.turn || 2;
  u.board = (o.board || [vamp('m1', V.mine, 5)]).map(c => c); u.hand = (o.hand || []).slice(); u.push = () => {}; u.fxClone = () => {}; const send = Bot.prototype.send; u.send = m => { if(u._evPut) try { u._evPut(m); } catch(e){ u.said.push('error: ' + e.message); } u.sent.push(m); if(o.live) return send.call(u, m); };
  for(let st = 2; st <= n; st++) u.table[st] = { pub: { pool: (o.pools || {})[st] || 20, cards: (o.cards || {})[st] || (st === 2 ? [vamp('h1', V.act, 6, { locked: true }), vamp('h2', V.fourth, 6)] : [vamp('v1', V.third, 5)]) }, seen: new Set(), seeded: true };
  if(o.setup) o.setup(u); return u; }
const room = u => ({ started: true, chat: true, turnSeat: u.turnSeat, players: u.players.map(p => ({ name: p.name, out: false, off: false, pub: p.seat === 1 ? { cards: u.board } : (u.table[p.seat] || {}).pub, own: p.seat === 1 ? { cards: u.board } : (u.table[p.seat] || {}).pub })) });
/* what a seat says, through the relay: a line (`text` is its html), or a phrase (its words) */
function hear(u, who, text, play){ const st = u.players.find(p => p.name === who).seat, i = SI(text), m = i >= 0 && !(play && play.asLine) ? { t: 'say', i, play } : { t: 'log', html: text.replace(/&/g, '&amp;'), play }, r = CORE.relay(room(u), st, m, {}); if(!r || !r.out.length) throw new Error('the relay lets nothing through: ' + text);
  if(play && !r.out[0].msg.play) throw new Error('the relay drops the event of: ' + text + ' ' + JSON.stringify(play)); u._dispatch(JSON.parse(JSON.stringify(r.out[0].msg))); }
const by = (cid, name) => ({ cid, name }), seatAt = s => [{ k: 'seat', seat: s }], at = (seat, cid, name, k) => ({ k: k || 'minion', seat, cid, name });
const lines = u => u.sent.filter(m => m && m.t === 'log').map(m => stripTags(m.html)), says = u => u.sent.filter(m => m && m.t === 'say').map(m => SAY[m.i]), chats = u => u.sent.filter(m => m && m.t === 'chat').map(m => m.msg), row = (u, k) => u.rows.filter(r => r[0] === k).map(r => r[1]);
/* an action of a person's: its card's line, and its row */
const act = (u, who, seat, v, c, a) => { const id = seat + '-9-'; if(c) hear(u, who, v.name + ' plays ' + c.name + (c.at ? ' [' + c.at.join('][') + ']' : '') + '.' + (c.aim || ''), { id: id + '1', on: id + '2', p: 'action', by: v, card: { cid: 'c9', name: c.name }, at: c.at, tg: a.tg }); hear(u, who, a.line, Object.assign({ id: id + '2', p: 'act', by: v, kind: a.kind, tg: a.tg, st: a.st | 0 }, a.n !== undefined ? { n: a.n } : {})); };
const CASES = [], add = (reg, what, want, run) => CASES.push({ reg, what, want, run });
module.exports = { table, hear, by, at, seatAt, act, add, lines, says, chats, row, vamp, card, V, FX, T, Bot, SAY, SI, sleep, CORE, stripTags, FX_NORM, html };
for(const f of ['event-cases.js']) require(path.join(__dirname, 'tests', f));

/* ---- our own lines ----
   What the relay leaves of an event is the event; a bot and the page find it beside the line it belongs to; one id is one play; what an event hangs on or answers was said (or comes from the same
   seat: a card's line names the action before the action's own does); every action has one end; no card of ours goes unsaid, and nothing is left waiting for a line. */
const HEARD = ('act:bleed act:hunt act:political act:rush act:recruit act:employ act:equip act:card act:cardU act:leave act:rescue act:rescueO block:try block:cannot block:resign no:block no:react no:maneuver no:press modifier reaction combat master event use vote:for '
  + 'vote:against term:noBlock term:toll term:malus term:nextCost term:capMax term:mill end:action end:combat over:resolved over:blocked over:ended over:cancelled over:fizzled over:failed fight refuse').split(' ');
const NUMBERS = [[/\+(\d+) bleed/, 'n', 1], [/\+(\d+) stealth/, 'st', 1], [/\+(\d+) intercept/, 'n', 1], [/reduces the bleed by (\d+)/, 'n', -1], [/ plays .+ \+(\d+) votes? (?:for|against) the referendum\.$/, 'n', 1]];   // PROTOCOL 12.3: `n` a bleed's or a block's number, below 0 what a reaction takes off the bleed; `st` stealth
const PAGE = new Set(['Shadow Sentinel']);   // 'VAMP plays CARD: NAME may block as though unlocked.': the page's reader takes all of it for the card's name (docs/handoffs)
const CUTLV = (text, f, p) => / \u2014 cancels .+ \(its cost is not paid\)\.$/.test(text) && !!f.card && !!p.card && f.card.replace(/ (?:\[[^\]]+\])+$/, '') === p.card.name;   // ... and in a cancel's line the level of the card that cancels (elysium-rules.js 1.8.0, l. 1165): handed over with v0.7.6 (docs/handoffs), counted here until a release reads it
async function wire(){
  const argv0 = process.argv; process.argv = argv0.slice(0, 2); const B = require('./test-v5-cards.js'); process.argv = argv0; const RULES = require('./elysium-rules.js'), ABOUT = /^(?:action|act|modifier|reaction|combat|master|event|use|block)$/, faults = {}, kinds = {}, ex = {}; let plays = 0, n = 0, lv = 0;
  const bad = (k, x) => { const f = faults[k] = faults[k] || { n: 0, ex: [] }; f.n++; if(f.ex.length < (argv.includes('--all') ? 99 : 6)) f.ex.push(x); }, sorted = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((z, y) => (z[y] = v[y], z), {}) : v), differ = (a, b) => !!a && !!b && FX_NORM(a) !== FX_NORM(b);
  for(const c of B.CASES){ n++; let bots = null, r; const at = ' @ ' + c.card + ' \u2014 ' + c.what, seats = c.spec.seats.map(s => Object.assign({}, s, { knobs: Object.assign({}, s.knobs, { onEvent: (t, d) => { if(/play-(?:unsaid|mismatch|unknown|twice|differs)/.test(t)) bad(t.slice(4), JSON.stringify(d) + at); if(s.knobs && s.knobs.onEvent) s.knobs.onEvent(t, d); } }) }));
    try { r = await T.runWindow(Object.assign({}, c.spec, { seats, tailMs: 3000, log: () => {}, setup: (b, h) => { bots = b; if(c.spec.setup) c.spec.setup(b, h); } })); } catch(e){ bad('threw', e.message + at); continue; }
    const R = { started: true, players: r.seats.map(x => ({ name: x.name })) }, ids = {}, all = new Set(r.wire.map(x => (x.m.play || {}).id).filter(Boolean)), acts = {};
    for(const { seat, m } of r.wire){ if(m.t === 'board' && m.pub){ R.players[seat - 1].pub = m.pub; R.players[seat - 1].own = m.own || m.pub; } const p = m.play; if(!p || (m.t !== 'log' && m.t !== 'say')) continue; plays++;
      const text = m.t === 'say' ? 'say ' + SAY[m.i] : stripTags(m.html), what = text + '  ' + JSON.stringify(p) + at, q = CORE.cleanPlay(R, seat, JSON.parse(JSON.stringify(p))), k = p.p + (p.p === 'over' ? ':' + p.how : p.kind ? ':' + p.kind : ''); kinds[k] = (kinds[k] | 0) + 1; if(!ex[k]) ex[k] = text + '\n    ' + JSON.stringify(p);
      if(q){ delete q.v; delete q.seat; } if(!q || sorted(q) !== sorted(p)) bad('the relay leaves something else of it', what);
      if(m.t === 'log' && ABOUT.test(p.p)){ if(!bots[0]._evFits(p, r.seats[seat - 1].name, text)) bad('its line is about something else (a bot)', what); const f = RULES.read(text); if(f && (differ(p.by && p.by.name, f.name) || differ(p.card && p.card.name, f.card)) && !PAGE.has(p.card && p.card.name)){ if(CUTLV(text, f, p)) lv++; else bad('its line is about something else (the page)', what); } }
      if(m.t === 'log' && (p.p === 'modifier' || p.p === 'reaction')) NUMBERS.forEach(([re, k, sign]) => { const z = re.exec(text); if(z && p[k] !== sign * +z[1]) bad('the line has a number that the event has not', what); }); if(m.t === 'log' && p.p === 'reaction' && /['\u2019]s stealth is 0\.$/.test(text) && !(p.st < 0)) bad('the stealth that it takes is not in the event', what);
      if(m.t === 'log' && /^(?:modifier|reaction|combat)$/.test(p.p) && p.card && !p.at){ const e = FX.lib[p.card.name]; if(e && (e.modes || []).length && e.modes.every(x => x.at)) bad('a card that is played at a level does not say at which', what); }
      if(m.t === 'log' && p.at && p.card){ const i = text.indexOf(p.card.name), k = i < 0 ? null : text.slice(i + p.card.name.length).match(/^ ?((?:\[[a-zA-Z]{3}\]|\[[a-zA-Z]{3}(?:\+[a-zA-Z]{3})+\])+)/); if(k && !(p.at.join('+') + '+').startsWith(k[1].replace(/^\[|\]$/g, '').split(/\]\[|\+/).join('+') + '+')) bad('the event has another level than its line', what); }
      if(ids[p.id] && ids[p.id].p !== p.p) bad('one id, two plays', what); ids[p.id] = p; ['on', 're'].forEach(x => { if(p[x] && !all.has(p[x])) bad('it hangs on nothing', what); }); if(p.on && ids[p.on] && !/^(?:act|fight|master|event)$/.test(ids[p.on].p)) bad('it hangs on no action', what);
      if(p.p === 'act') (acts[p.id] = acts[p.id] || { said: 0, over: [], seat, what }).said++; if(p.p === 'over' && acts[p.on]) acts[p.on].over.push(p.how); }
    bots.forEach(b => { (b._evDue || []).forEach(x => bad('no line names the card', x.k + ' (' + x.window + ')' + at)); (b._evRide || []).filter(f => !f.only).forEach(f => bad('still waiting for a line', b.o.name + ' ' + f + at)); });
    const L = Object.values(acts); L.forEach((a, i) => { if(!a.over.length && !L.slice(i + 1).some(z => z.seat === a.seat)) bad('an action without its end', a.what); if(a.over.length > a.said && !(a.over.length === a.said + 1 && a.over.includes('blocked'))) bad('an action ends twice', a.over.join() + ' ' + a.what); }); }
  HEARD.filter(k => !kinds[k]).forEach(k => bad('never written', k)); if(argv.includes('--kinds')) Object.keys(ex).sort().forEach(k => console.log(k + ' \u00d7' + kinds[k] + '\n    ' + ex[k]));
  Object.keys(faults).forEach(k => { console.log('  \u2717 ' + k + ' \u00d7' + faults[k].n); faults[k].ex.forEach(x => console.log('      ' + x.slice(0, 460))); }); console.log('our own lines: ' + plays + ' events of ' + Object.keys(kinds).length + ' kinds over ' + n + ' positions, ' + (Object.keys(faults).length ? 'NOT in order' : 'all in order') + (lv ? '; in ' + lv + ' the page takes a cancel\u2019s level for a part of its name (handed over)' : '')); return !Object.keys(faults).length; }

async function main(){
  let ok = 0, bad = 0; const only = arg('--only');
  for(const c of CASES){ if(only && !(c.reg + ' ' + c.what).includes(only)) continue; let got; try { got = await Promise.race([Promise.resolve(c.run()), sleep(20000).then(() => 'no answer in 20 s')]); } catch(e){ got = 'threw: ' + (e && e.message) + (argv.includes('--verbose') ? '\n' + e.stack : ''); }
    const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof c.want === 'string' ? c.want : JSON.stringify(c.want), y = g === w; y ? ok++ : bad++; console.log((y ? '  \u2713 ' : '  \u2717 ') + (c.reg ? c.reg + ' ' : '') + c.what + (y ? '' : '\n      got  ' + g + '\n      want ' + w)); }
  console.log('\nplay event: ' + ok + '/' + (ok + bad)); if(!only && !arg('--bot') && !argv.includes('--no-wire') && !(await wire())) bad++; process.exit(bad ? 1 : 0); }
if(require.main === module) main().catch(e => { console.error(e); process.exit(2); });
