#!/usr/bin/env node
/* test-play-event.js v1.0.0 -- THE PLAY EVENT AT THE BOTS (planning/SPEC-C-play.md; PROTOCOL section 12.3; docs/ARCHITECTURE.md, "The play event")
   A person plays, and a line comes with `play` beside it: what the bot under test then does is asked of the real bot, its real handlers and the relay's own cleaning (CORE, out of
   the read-only copy of the client: a field that the relay would cut is cut here too). Hanna and Viktor are people unless a case says otherwise; Claude is the bot at seat 1.
     node test-play-event.js [--bot FILE] [--only WORDS] [--verbose]
   --bot runs the cases on another bot: every case of the register is red on the bytes before the event was read, which is how it earned its place. */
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

async function main(){
  let ok = 0, bad = 0; const only = arg('--only');
  for(const c of CASES){ if(only && !(c.reg + ' ' + c.what).includes(only)) continue; let got; try { got = await Promise.race([Promise.resolve(c.run()), sleep(20000).then(() => 'no answer in 20 s')]); } catch(e){ got = 'threw: ' + (e && e.message) + (argv.includes('--verbose') ? '\n' + e.stack : ''); }
    const g = typeof got === 'string' ? got : JSON.stringify(got), w = typeof c.want === 'string' ? c.want : JSON.stringify(c.want), y = g === w; y ? ok++ : bad++; console.log((y ? '  \u2713 ' : '  \u2717 ') + (c.reg ? c.reg + ' ' : '') + c.what + (y ? '' : '\n      got  ' + g + '\n      want ' + w)); }
  console.log('\nplay event: ' + ok + '/' + (ok + bad)); process.exit(bad ? 1 : 0); }
if(require.main === module) main().catch(e => { console.error(e); process.exit(2); });
