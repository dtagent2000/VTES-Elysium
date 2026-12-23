#!/usr/bin/env node
'use strict';
/* ============================================================================
   test-core.js -- THE RELAY AGAINST ITS FIXTURES (client v2.7.0, srv-2.7.0; planning/SPEC-D-relay.md)
   ----------------------------------------------------------------------------
   elysium-core.js answers "who hears this message, and what is left of it" for the server and for the hotseat's bridge. core-fixtures.json
   holds messages, careless and hostile ones among them, with the answer to each. An answer without a play event was recorded from srv-2.6.58,
   from the code that stood in the server before it asked the core; what a play event becomes is written from planning/SPEC-C-play.md. Three
   are held against it: the core itself, the server's own handler, and the client's own bridge. So a verb that somebody gives code of its own
   again on one side shows here, and so does a rule that is bent in the core.

   Usage: node test-core.js [--server FILE] [--client FILE]    another release instead of the files beside this one, for a look at how they differ
          node test-core.js --before OLD_SERVER OLD_CLIENT     a release from before the core: its answers without the event, each difference told
   The fixtures' bots part is one message of each shape that the bots' bench sends: node tools/core-shapes.js writes it again.
   ============================================================================ */
const fs = require('fs'), path = require('path'), vm = require('vm');
const { loadClient, loadServer } = require('./elysium-test-harness');
const here = f => path.resolve(__dirname, f), argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null; };
const BEFORE = argv.indexOf('--before') >= 0, SERVER = opt('--server') || (BEFORE ? argv[argv.indexOf('--before') + 1] : here('elysium-server.js')), CLIENT = opt('--client') || (BEFORE ? argv[argv.indexOf('--before') + 2] : here('elysium-vtes-bord.html'));
const CORE = require('./elysium-core.js'), FX = JSON.parse(fs.readFileSync(here('core-fixtures.json'), 'utf8')), src = fs.readFileSync(here('elysium-core.js'), 'utf8');

let pass = 0, fail = 0;
function test(name, fn){ try { fn(); pass++; console.log('  \u2713 ' + name); } catch (e){ fail++; console.log('  \u2717 ' + name + '\n       ' + String(e.message || e).slice(0, 1200)); } }
const eq = (a, b, m) => { if (a !== b) throw new Error((m || 'not equal') + '\n         got  ' + String(a).slice(0, 400) + '\n         want ' + String(b).slice(0, 400)); };
const ok = (c, m) => { if (!c) throw new Error(m || 'no'); };
const J = JSON.stringify, copy = x => JSON.parse(J(x));
const sorted = x => Array.isArray(x) ? x.map(sorted) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => { if (x[k] !== undefined) o[k] = sorted(x[k]); return o; }, {}) : x, S = x => J(sorted(x));   // the order of the keys says nothing
const drop = w => BEFORE ? { out: w.out.map(o => { const m = Object.assign({}, o.msg); delete m.play; return { to: o.to, msg: m }; }), err: w.err ? { msg: w.err.msg } : undefined } : w;
const cases = FX.cases.map(c => ({ id: c.id, R: FX.rooms[c.room], seat: c.seat, m: c.m, want: c.want }));

/* long texts are made here: the file stays readable */
const long = (n, s) => s.repeat(Math.ceil(n / s.length)).slice(0, n);
[['log/cut at 4000', { t: 'log', html: long(4100, 'abcdefghij') }, m => ({ to: 'others', msg: { t: 'log', who: 'Trainbot', html: m.html.slice(0, 4000) } })],
 ['log/cut in the middle of a tag', { t: 'log', html: long(3996, 'x') + '<b class="clog" data-cid="c1">Theo</b>' }, m => ({ to: 'others', msg: { t: 'log', who: 'Trainbot', html: long(3996, 'x') } })],
 ['chat/cut at 300', { t: 'chat', msg: long(320, 'hold on ') }, m => ({ to: 'all', msg: { t: 'chat', who: 'Trainbot', msg: m.msg.slice(0, 300) } })],
 ['logTo/cut at 2000', { t: 'logTo', toSeat: 1, html: long(2100, 'abcdefghij') }, m => ({ to: 1, msg: { t: 'logTo', from: 'Trainbot', html: m.html.slice(0, 2000) } })]
].forEach(([id, m, w]) => cases.push({ id, R: FX.rooms.table, seat: 2, m, want: { out: [w(m)] } }));

/* the three who answer. Each returns { out: [{ to, msg }], err } */
const coreSays = (C, c) => { const r = C.relay(copy(c.R), c.seat, copy(c.m), {}); return r && { out: r.out, err: r.err }; };
function reader(cb){                                       // a socket that hears: the server's frames, one or several in a write
  return { destroyed: false, writable: true, end(){}, destroy(){}, on(){}, once(){}, write(buf){ const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf); let i = 0; while (i < b.length){ const l7 = b[i + 1] & 0x7f; let off = i + 2, len = l7; if (l7 === 126){ len = b.readUInt16BE(i + 2); off = i + 4; } else if (l7 === 127){ len = Number(b.readBigUInt64BE(i + 2)); off = i + 10; } cb(JSON.parse(b.slice(off, off + len).toString('utf8'))); i = off + len; } return true; } };
}
const heardAs = (heard, seat, live) => {                    // [[who, msg]] -> the answer that says the same. live: everybody who can hear
  if (!heard.length) return { out: [] };
  const msg = heard[0][1], who = heard.map(h => String(h[0])).sort().join(' '), set = L => L.map(String).sort().join(' ');
  if (heard.length === 1 && msg.t === 'err' && heard[0][0] === seat) { const e = Object.assign({}, msg); delete e.t; return { out: [], err: e }; }
  if (!heard.every(h => S(h[1]) === S(msg))) return { out: [{ to: 'not the same to all: ' + who, msg }] };
  return { out: [{ to: who === set(live) ? 'all' : who === set(live.filter(x => x !== seat)) ? 'others' : heard.length === 1 ? heard[0][0] : 'heard by ' + who, msg }] };
};
let SRV = null, CLI = null;
function serverSays(c){
  if (!SRV){ const q = console.log; console.log = () => {}; try { SRV = loadServer(SERVER); } finally { console.log = q; } }
  const heard = [], R = copy(c.R), room = { name: 'T', started: R.started, chat: R.chat !== false, players: R.players.map((p, i) => ({ name: p.name, bot: p.bot, muted: p.muted, off: p.off ? 1 : 0, sock: p.off ? null : reader(m => heard.push([i + 1, m])), pub: p.pub, pubOwn: p.own })), watchers: [{ name: 'W', sock: reader(m => heard.push(['watcher', m])) }] };
  const p = room.players[c.seat - 1]; SRV.GAME_HANDLERS[c.m.t]({ sock: p.sock }, room, p, copy(c.m));
  return heardAs(heard, c.seat, room.players.map((q, i) => q.sock ? i + 1 : 0).filter(Boolean).concat('watcher'));
}
/* At a hotseat the page is the person's seat, and there is one of it. A bot's message: the page and the other bots. A person's: the bots, since the page has shown it as it was said */
function bridgeSays(c){
  if (!CLI) CLI = loadClient(CLIENT);
  const A = CLI, HB = A.hotBridge, R = copy(c.R), heard = [], person = !R.players[c.seat - 1].bot, H = {}; if (BEFORE){ c = Object.assign({}, c, { m: copy(c.m) }); delete c.m.play; }
  A.localTable = true; HB.reset(R.players.map(p => ({ name: p.name, bot: !!p.bot }))); A.net.roster = R.players.map((p, i) => ({ seat: i + 1, name: p.name, bot: !!p.bot })); A.net.you = R.players[0].name;
  R.players.forEach((p, i) => { if (p.pub) HB.zeroNote(i + 1, p.pub, p.own); if (p.bot && !p.off) HB.seats[i + 1] = { name: p.name, cb: { msg: j => heard.push([i + 1, JSON.parse(j)]) } }; });
  ['log', 'say', 'chat', 'logTo'].forEach(v => { H[v] = A.MP_HANDLERS[v]; A.MP_HANDLERS[v] = m => heard.push([1, copy(m)]); });
  try { if (person) HB.relay ? HB.relay(c.seat, copy(c.m), true) : A.hotFanOut(Object.assign({ who: 'Ann' }, copy(c.m)), 1); else HB._fromBot(c.seat, HB.seats[c.seat], copy(c.m)); HB.flush(); }
  finally { Object.assign(A.MP_HANDLERS, H); HB.reset([]); A.localTable = false; }
  return { heard, person, live: R.players.map((p, i) => (p.bot ? !p.off : true) ? i + 1 : 0).filter(Boolean) };
}
const atHotseat = (want, c, b) => {                         // the same answer, as the bridge can give it: nobody watches, and a person's own page has shown it already
  const o = want.out[0]; if (!o) return want.err ? { out: [], err: want.err } : { out: [] };
  if (b.person && o.to === 'all') return { out: [{ to: 'others', msg: o.msg }] };
  return want;
};
const table = (say, list) => list.map(c => { let r; try { r = say(c); } catch (e){ r = { threw: e.message }; } return { c, r }; });
const reds = (say, list, fit) => table(say, list).filter(x => S(x.r) !== S(drop((fit || (w => w))(x.c.want, x.c)))).map(x => x.c.id + '\n         got  ' + S(x.r).slice(0, 420) + '\n         want ' + S(drop((fit || (w => w))(x.c.want, x.c))).slice(0, 420));
const bridge = c => { const b = bridgeSays(c); return heardAs(b.heard, c.seat, b.live); }, seated = cases.filter(c => c.R.started && c.R.chat !== false && !c.R.players[c.seat - 1].muted);   // a hotseat has no lobby, no switch for the chat and nobody who is muted

console.log('\nElysium - the relay against its fixtures (' + cases.length + ' cases, ' + FX.bots.length + ' shapes of the bots\' own)\n');
if (BEFORE){
  const s = reds(serverSays, cases), b = reds(bridge, seated, (w, c) => atHotseat(w, c, { person: !c.R.players[c.seat - 1].bot }));
  console.log('the server of ' + path.basename(SERVER) + ': ' + (cases.length - s.length) + ' of ' + cases.length + ' the same\n' + s.map(x => '  - ' + x).join('\n')); console.log('the bridge of ' + path.basename(CLIENT) + ': ' + (seated.length - b.length) + ' of ' + seated.length + ' the same\n' + b.map(x => '  - ' + x).join('\n')); process.exit(0);
}
const none = L => { if (L.length) throw new Error(L.length + ' differ:\n       ' + L.slice(0, 4).join('\n       ')); };
test('the core answers every case as its fixture says', () => none(reds(c => coreSays(CORE, c), cases)));
test('the server\'s own handlers do: everybody at the table hears it, those who watch too, and an error is the sender\'s alone', () => none(reds(serverSays, cases)));
test('the hotseat\'s bridge does: a bot\'s message reaches the page and the bots, a person\'s the bots', () => none(reds(bridge, seated, (w, c) => atHotseat(w, c, { person: !c.R.players[c.seat - 1].bot }))));
test('what the bots\' own bench sends goes on unchanged, and to the same ears at both kinds of table', () => {
  const list = FX.bots.map((m, i) => ({ id: 'bots/' + i + ' ' + J(m).slice(0, 80), R: FX.rooms.table, seat: 2, m, want: { out: [{ to: m.t === 'log' ? 'others' : 'all', msg: Object.assign({ t: m.t, who: 'Trainbot' }, m.t === 'say' ? { seat: 2 } : {}, m.t === 'chat' ? { msg: m.msg.slice(0, 300) } : m) }] } }));
  none(reds(c => coreSays(CORE, c), list)); none(reds(serverSays, list)); none(reds(bridge, list)); ok(FX.bots.length > 100, 'the shapes are there');
});
test('a verb of the core has no second code: the server\'s handler is the one that asks the core, and the bridge has one case for all of them', () => {
  const S0 = SRV || loadServer(SERVER), html = fs.readFileSync(CLIENT, 'utf8'), verbs = Object.keys(CORE.VERBS); ok(verbs.length >= 4);
  verbs.forEach(v => eq(S0.GAME_HANDLERS[v] === S0.relayCore, true, 'server: ' + v)); const at = html.indexOf('const hotBridge = {'), lit = html.slice(at, html.indexOf('hotBridge.reset([]);', at));
  ok(new RegExp(verbs.map(v => 'case \'' + v + '\':').join(' ') + '[\\s\\S]*?B\\.relay\\(seat, m\\);').test(lit), 'one case for ' + verbs.join(', ')); verbs.forEach(v => eq(lit.split('case \'' + v + '\':').length - 1, 1, 'bridge: ' + v));
  verbs.forEach(v => ok(cases.some(c => c.m.t === v), v + ' has fixtures')); eq(CORE.relay(FX.rooms.table, 1, { t: 'draw' }, {}), null, 'a verb that does not stand here is not the core\'s to answer'); eq(CORE.relay(FX.rooms.table, 1, { t: 'constructor' }, {}), null); eq(CORE.relay(FX.rooms.table, 1, null, {}), null);
});
test('the core is pure: it changes nothing it is handed, and knows no page, clock, socket or chance of its own', () => {
  cases.forEach(c => { const R = copy(c.R), m = copy(c.m), a = J([R, m]); CORE.relay(R, c.seat, m, {}); eq(J([R, m]), a, c.id); });
  const body = src.slice(src.indexOf('const CORE='), src.indexOf('/*@@CORE-FILE-END@@*/')), ctx = vm.createContext({}); vm.runInContext(body + '\nthis.C = CORE;', ctx); eq(typeof ctx.C.relay, 'function', 'it runs where there is nothing');
  const code = body.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, ''); ['document', 'window', 'setTimeout', 'Date', 'Math.random', 'require', 'process', 'console', 'localStorage'].forEach(w => ok(!new RegExp('(^|[^\\w.])' + w.replace('.', '\\.') + '\\b').test(code), 'the core names ' + w));
});
test('a seat\'s last step: 0 to 99, and nothing for what is none', () => { [[3, 3], ['3', 0], [undefined, 0], [null, 0], [-1, 0], [100, 0], ['x', 0], [2.5, 0], [true, 0], [{}, 0]].forEach(([v, w]) => eq(CORE.cleanStep(v), w, J(v))); });
test('how a card on the table was played (`as`): the event\'s words, five keys and no other, and no name of a card that is hidden', () => {
  const R = FX.rooms.table, as = v => CORE.cleanAs(R, 1, v); eq(S(as({ at: ['DOM'], m: 1, o: 0, x: 3, tg: [{ k: 'seat', seat: 2 }], n: 4, p: 'use', id: 'x' })), S({ at: ['DOM'], m: 1, o: 0, x: 3, tg: [{ k: 'seat', seat: 2 }] }));
  eq(as({}), undefined); eq(as(null), undefined); eq(as('DOM'), undefined); eq(as({ at: 'DOM' }), undefined); eq(S(as({ tg: [{ k: 'minion', seat: 2, cid: 'b2', name: 'Guess' }] })), S({ tg: [{ k: 'minion', seat: 2, cid: 'b2' }] }));
});
test('both sides carry this file, byte for byte (re-embed: node embed-core.js)', () => { const r = require('child_process').spawnSync(process.execPath, [here('embed-core.js'), '--check', CLIENT, SERVER], { encoding: 'utf8' }); eq(r.status, 0, (r.stdout || '') + (r.stderr || '')); });

/* The other way round: a copy of the core with ONE rule bent has to turn the fixtures red. A bend that nothing notices is a rule without a fixture */
const BENDS = [
  ['a log line is cut at 400', '.slice(0, 4000)', '.slice(0, 400)'], ['a private line is cut at 4000', '.slice(0, 2000)', '.slice(0, 4000)'], ['chat is cut at 301', '.slice(0, 300)', '.slice(0, 301)'],
  ['a log line comes back to its sender', 'to(\'others\', withPlay({ t:\'log\'', 'to(\'all\', withPlay({ t:\'log\''], ['a phrase does not come back', 'to(\'all\', withPlay({ t:\'say\'', 'to(\'others\', withPlay({ t:\'say\''], ['a phrase says no seat', 'who:me.name, seat, i }', 'who:me.name, i }'],
  ['sixteen phrases', 'i>=0 && i<=15', 'i>=0 && i<=16'], ['a phrase below 0', 'i>=0 && i<=15', 'i>=-1 && i<=15'], ['the script stays', 's=s.replace(/<(?!\\/?[bi]>)[^>]*>?/gi, \'\');', ''], ['a tag without an end stays', '[^>]*>?/gi, \'\')', '[^>]*>/gi, \'\')'], ['the link keeps its quotes', 'replace(/[<>"\'`]/g, \'\')', 'replace(/[<>"]/g, \'\')'],
  ['chat where there is none', 'if(R.chat===false)', 'if(false)'], ['a muted seat chats', 'if(me.muted)', 'if(false)'], ['an empty chat line goes out', 'return msg ? to(\'all\', { t:\'chat\'', 'return true ? to(\'all\', { t:\'chat\''],
  ['a private line before the start', '!R.started || !q', '!q'], ['a private line to oneself', '|| n===seat ||', '||'], ['a private line to somebody away', '|| q.off ||', '||'],
  ['an event without an id', '!shape(v.id, 16) || ', ''], ['an event without a kind', ' || !shape(v.p, 12)', ''], ['a long id is taken', 'v.length<=n && /^[A-Za-z0-9_-]+$/', '/^[A-Za-z0-9_-]+$/'], ['the sender says who it is', 'const o={ v:PLAY_V, id:v.id, seat };', 'const o={ v:PLAY_V, id:v.id, seat:v.seat || seat };'],
  ['a number is bent to fit', 'Number.isInteger(v) && v>=lo && v<=hi ? v+0 : undefined', 'true ? Math.max(lo, Math.min(hi, v)) : undefined'], ['an id or a name may be no text', "text=x=>typeof x==='string' ? x : ''", 'text=x=>x'], ['a word may be no text', "typeof w==='string' ? cleanCard(w).slice(0, 24) : ''", 'cleanCard(w).slice(0, 24)'], ['a number may be text', 'typeof v===\'number\' && Number.isInteger(v) && v>=lo && v<=hi ? v+0 : undefined', 'Number.isInteger(+v) && v!==null && v!==\'\' && +v>=lo && +v<=hi ? +v : undefined'],
  ['a face-down name goes out', 'isHid=c=>!!c.faceDown || c.zone===\'uncontrolled\'', 'isHid=c=>c.zone===\'uncontrolled\''], ['an uncontrolled vampire\'s name goes out', 'isHid=c=>!!c.faceDown || c.zone===\'uncontrolled\'', 'isHid=c=>!!c.faceDown'], ['a slot says whose', 'if(v.k===\'slot\') delete o.name;', ''], ['the name is looked up on the sender\'s board only', 'ref(R, o.seat, v)', 'ref(R, seat, v)'], ['no seat said, and only the sender\'s board is looked at', 'ref(R, o.seat, v)', 'ref(R, o.seat || seat, v)'], ['a target has a name without an id', ': mine && !secret(R, seat, name)', ': !mine || !secret(R, seat, name)'], ['a name without an id is not looked up', ': mine && !secret(R, seat, name)', ': mine'], ['a card that lies in the open as well is taken for the hidden one', 'L.every(isHid)', 'L.some(isHid)'], ['somebody else\'s copy is asked for a name', 'L=cards(R, seat, \'own\')', 'L=boards(R).flatMap(z=>cards(R, z, \'own\'))'], ['capitals hide a name', 'low=x=>cleanCard(x).toLowerCase()', 'low=x=>cleanCard(x)'], ['a given card is not looked up', '/^g/.test(cid)', 'false'],
  ['a seat outside the table', 'num(v.seat, 1, (R.players || []).length)', 'num(v.seat, 0, 9)'], ['five targets', 'list(v).slice(0, 4)', 'list(v).slice(0, 5)'], ['four levels', 'list(v).slice(0, 3)', 'list(v).slice(0, 4)'], ['a level half in capitals', '/^(?:[a-z]{2,12}|[A-Z]{2,12})$/', '/^[A-Za-z]{2,12}$/'], ['a play by any id', 'set(o, \'cid\', shape(v.cid, 16)); return o.cid', 'set(o, \'cid\', v.cid); return o.cid'],
  ['no limit in all', 'JSON.stringify(o).length<=PLAY_MAX', 'true'], ['markup in a name', '<>=]/g,\'\').trim().slice(0, MAX_NAME)', ']/g,\'\').trim().slice(0, MAX_NAME)'], ['a name of any length', '.trim().slice(0, MAX_NAME)', '.trim()'], ['a blank at the end of a name that was cut', 'slice(0, MAX_NAME).trim()', 'slice(0, MAX_NAME)'], ['markup in an id', 'replace(/[^a-zA-Z0-9_-]/g,\'\')', 'replace(/[ ]/g,\'\')'],
  ['a 1 is as good as true', 'if(v[k]===true) o[k]=true;', 'if(v[k]) o[k]=true;'], ['the price is not asked', 'set(o, \'cost\', price(v.cost));', ''], ['how it ended is lost', 'set(o, \'how\', shape(v.how, 12));', ''], ['a filter\'s Discipline is lost', 'set(o, \'noDisc\', disc(v.noDisc));', ''], ['what it answers is lost', '[\'on\',\'re\'].forEach', '[\'on\'].forEach'], ['the why is lost', 'set(o, \'why\', shape(v.why, 16));', ''], ['a phrase carries no event', 'withPlay({ t:\'say\', who:me.name, seat, i }, R, seat, m.play)', '({ t:\'say\', who:me.name, seat, i })']
];
test('bent in one place, the fixtures turn red: ' + BENDS.length + ' rules, one at a time', () => {
  const quiet = []; BENDS.forEach(([name, a, b]) => { const n = src.split(a).length - 1; if (!n) { quiet.push(name + ' (the rule is not in the file)'); return; } const m = { exports: {} }; new Function('module', src.replace(a, () => b))(m); if (!reds(c => coreSays(m.exports, c), cases).length) quiet.push(name); }); eq(quiet.join(' | '), '', 'nothing notices');
});

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
