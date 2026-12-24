#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — a fuzz of every verb a page can send (srv-2.6.60; the security plan's item 2)
   ------------------------------------------------------------
   Whole tables on the real server's own handle(), in one process and on a clock of their own: a lobby, a running game, one that is over, two
   and three rooms at once, with a host, a referee, watchers, a bot, somebody muted, somebody ousted and an open seat. Every message is a valid
   one, or a valid one with something broken in it. After EACH of them a judge looks at everything that went out and at everything that is kept.

   THE VERBS come from the code: the keys of GAME_HANDLERS, whatever `m.t === '…'` the server's source asks for, and the fields each of them
   reads. A verb that this file has no message for gets one made of those fields, so a new verb is fuzzed the day it is written; the summary
   says which verbs were tried, how often they were taken, and fails if one was not tried at all.

   WHAT THE JUDGE HOLDS THE SERVER TO (the name in brackets is the one a failure is printed with):
     throw     nothing is thrown out of handle(), and a handler that fails inside (the catch-all's answer) has changed nothing and told nobody
     proto     Object.prototype and Array.prototype are as they were
     leak      every card of every deck has a name of its own (zq01aL007). It reaches nobody but the seat that holds it, whoever its player has
               told, and, once it lies face up or was said aloud, the room. The judge reads what a player tells from what the player SENDS, never
               from what the server passes on. The same for sealed hands and for the names of decks
     secret    no password, no stored hash, no other seat's token, no address of somebody else in any message
     seat      a seat, a watcher's place or a referee's is given to nobody without the room's password, the seat's token or the host's word
     gate      nobody does what is not theirs to do: a host's verb from somebody who is not the host, a turn passed by another seat, a word from
               somebody muted, a deck changed under the tournament lock, anything but chat from a watcher. No list of saves, no load and no deletion
               reaches past the room and the password a save was made under, and what a save holds stays as it was saved
     voice     what is told in somebody's name, or from their seat, comes from them
     piles     a card leaves the server's piles only by being handed to its player, and does leave them then; it comes only from what the player
               sent; what is refused changes no pile; nobody's message touches another seat's piles, board, sealed hand, points or place
     refused   a message that is answered with an error has changed nothing
     silent    a change that nobody is told of (but the sealed hand's, which is meant to be silent)
     dirty     what goes out is clean: no < or > outside the few tags of a log line, no control character, no double quote in a player's name,
               ids that are ids; and within the sizes ELYSIUM-PROTOCOL.md names
     snap      the room's record is the same after a trip to the disk and back, a named save too; what was changed is on its way to the disk
     state     a room is whole: one seat a connection, no name twice, points from 0 to 10 in halves, the turn at a seat that exists, a host
     slow      no message takes more than 50 ms of the machine (looked at again twice before it counts), and no slow password hash follows another at once
     unknown   a verb that does not exist is not answered

   Run:  node test-fuzz-verbs.js [server.js]                 what CI runs: a fixed seed, about half a minute; then a real server over real sockets
           --secs N      go on for N seconds from the seed on, and report every kind of failure once           --seed S
           --worlds N    that many tables instead                                                              --only VERB   mostly this verb
           --first       stop at the first failure and do not cut it down (for trying a server that is broken on purpose)
           --no-sockets / --sockets-only / --control (faults planted on purpose, one at a time: each must be found) / --replay FILE
   A failure prints its seed and the shortest sequence of messages that still fails; the same sequence goes into a file for --replay.
   ============================================================ */
const fs = require('fs'), os = require('os'), path = require('path'), net = require('net'), http = require('http'), crypto = require('crypto');
const { spawn } = require('child_process');
const { loadServer, makeClock } = require('./elysium-test-harness');

const ARG = {}, POS = [];
{ const a = process.argv.slice(2); for(let i = 0; i < a.length; i++){ if(!a[i].startsWith('--')) POS.push(a[i]); else if(/^--(secs|seed|worlds|only|replay|out|plant)$/.test(a[i])) ARG[a[i].slice(2)] = a[++i]; else ARG[a[i].slice(2)] = true; } }
const SRV = path.resolve(POS[0] || path.join(__dirname, 'elysium-server.js')), SOURCE = fs.readFileSync(SRV, 'utf8');
const SEED = ARG.seed === undefined ? 20261223 : (parseInt(ARG.seed, 10) >>> 0), WORLDS = parseInt(ARG.worlds, 10) || 160, STEPS = 260, SLOW_MS = 50;

/* ---------- chance, time, sockets ---------- */
function dice(seed){                                                  // mulberry32: the same numbers for the same seed, everywhere
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = n => Math.floor(f() * n); f.of = L => L[f.int(L.length)]; f.p = x => f() < x; f.span = (lo, hi) => lo + f.int(hi - lo + 1);
  f.some = (L, n) => { const R = L.slice(), out = []; while(R.length && out.length < n) out.push(R.splice(f.int(R.length), 1)[0]); return out; };
  return f;
}
function frames(b, each){                                             // the server's frames, as a browser reads them
  let i = 0; while(i < b.length){ const op = b[i] & 15, l7 = b[i + 1] & 127; let off = i + 2, len = l7; if(l7 === 126){ len = b.readUInt16BE(i + 2); off = i + 4; } else if(l7 === 127){ len = b.readUInt32BE(i + 6); off = i + 10; } each(op, b.toString('utf8', off, off + len)); i = off + len; }
}

/* ---------- what the server can be asked, read from its source ---------- */
const EVENTS = ['uncaughtException', 'unhandledRejection', 'SIGINT', 'SIGTERM'];
function load(clock, files){                                          // every server listens for the end of the process, and would be kept for that
  const was = EVENTS.map(e => process.listeners(e)), S = loadServer(SRV, { clock, files }); EVENTS.forEach((e, i) => process.listeners(e).forEach(f => { if(!was[i].includes(f)) process.removeListener(e, f); })); return S;
}
const H0 = load(makeClock(), {}).GAME_HANDLERS || {};
function bodyOf(name){                                                // a top-level function's text: up to the next line that begins with a brace alone
  const a = SOURCE.search(new RegExp('^function ' + name + '\\(', 'm')); if(a < 0) return '';
  const one = SOURCE.slice(a, SOURCE.indexOf('\n', a)); if(/\}\s*(\/\/.*)?$/.test(one) && (one.match(/\{/g) || []).length === (one.replace(/\/\/.*$/, '').match(/\}/g) || []).length) return one;
  const e = SOURCE.indexOf('\n}', a); return SOURCE.slice(a, e < 0 ? undefined : e + 2);
}
function reads(src){                                                  // every m.field a piece of code reads, with the fields of helpers it hands the message to, and of their lists of keys
  const out = new Set(), seen = new Set();
  const go = s => { for(const x of s.matchAll(/\bm\.(\w+)\b/g)) out.add(x[1]);
    for(const x of s.matchAll(/'(\w+)'\s+in\s+m\b/g)) out.add(x[1]);
    for(const x of s.matchAll(/\b(\w+)\(m[,)]/g)) if(!seen.has(x[1])){ seen.add(x[1]); const b = bodyOf(x[1]); go(b); for(const L of b.matchAll(/\bof ([A-Z][A-Z0-9_]+)\)/g)){ const k = new RegExp('const ' + L[1] + ' = \\[([^\\]]*)\\]').exec(SOURCE); if(k) for(const y of k[1].matchAll(/'(\w+)'/g)) out.add(y[1]); } } };
  go(s0(src)); out.delete('t'); return out;
  function s0(s){ return s; }
}
const FIELDS = {}; for(const v of Object.keys(H0)) FIELDS[v] = reads(Function.prototype.toString.call(H0[v]));
const ASKED = new Set(Object.keys(H0));                                // the handlers' verbs, and what handle() itself asks for, with the functions it hands the message to
(function ask(name, seen){ if(seen.has(name)) return; seen.add(name); const b = bodyOf(name); for(const x of b.matchAll(/(?<![\w.])m\.t\s*===?\s*'(\w+)'/g)) ASKED.add(x[1]); for(const x of b.matchAll(/\b(\w+)\((?:[\w.]+, *)*m[,)]/g)) ask(x[1], seen); })('handle', new Set());
const VERBS = [...ASKED].sort(), OUTER = reads(bodyOf('handle'));     // OUTER: what handle() itself reads of any message
const HOSTS = new Set([...((/const REF_VERBS = new Set\(\[([^\]]*)\]/.exec(SOURCE) || [])[1] || '').matchAll(/'(\w+)'/g)].map(x => x[1]));

/* ---------- bad things to send ---------- */
const HTML1 = '<img src=x onerror=alert(1)>', HTML2 = '"><script>alert(1)</script>', HTML3 = '\' onmouseover=\'alert(1)', HTML4 = '<b class="clog" data-cid="x">zz</b><i>k</i><b onclick="x()">y</b>', HTML5 = '<<b>script>alert(1)<<\/b>/script>';
const KEYS = ['__proto__', 'constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty', '__defineGetter__', 'length', 'then', 'toJSON'];
const deep = (n, a, z) => a.repeat(n) + '1' + z.repeat(n);
const NASTY = [                                                       // as JSON text: some of it has no JavaScript value to begin with
  '-1', '0', '1', '2', '0.5', '-0', '7', '99', '100', '255', '256', '65536', '2147483647', '2147483648', '-2147483649', '4294967297', '9007199254740993', '1e21', '1e308', '-1e308', '1e999', '-1e999', '1e-400',
  'null', 'true', 'false', '[]', '{}', '[null]', '[[]]', '[[[1]]]', '{"length":4}', '{"toString":null}', '{"toString":1,"valueOf":1}', '{"__proto__":{"x":1}}', '{"constructor":{"prototype":{"x":1}}}', '{"__proto__":null}', '{"toJSON":1}', '{"name":{"name":1}}',
  '""', '" "', '"0"', '"-1"', '"1e9"', '"NaN"', '"Infinity"', '"null"', '"undefined"', '"all"', '"\\u0000"', '"\\u0000\\u0001\\u0002\\b\\t\\n\\r\\u007f\\u0085"', '"a\\nb"', '"\\u2028\\u2029"', '"\\u202eevil"', '"\\u200b\\ufeff"', '"\\ud83d"', '"\\ud83e\\udd87"', '"e\\u0301\\u0301\\u0301"', '"\\u0130"', '"\\u00df"', '"\\u0001" ', '"\\u00010\\u0002"',
  ...[HTML1, HTML2, HTML3, HTML4, HTML5, '"', "'", '`', '<', '>', '&lt;b&gt;', '&#39;', '\\', '${1}', '%s%n', '../../etc/passwd', "' OR 1=1 --"].map(s => JSON.stringify(s)), ...KEYS.map(k => JSON.stringify(k)),
  JSON.stringify('a'.repeat(23) + ' b'), JSON.stringify('a'.repeat(63) + ' b'), JSON.stringify('a'.repeat(39) + ' b'), JSON.stringify('x'.repeat(5000)), JSON.stringify('< '.repeat(3000)), JSON.stringify('<b class="clog" data-cid="'.repeat(200)), JSON.stringify('<b ' + ' '.repeat(4000)), JSON.stringify('é🦇'.repeat(900)),
  '[1,2,3,4,5,6,7,8,9]', '[' + '1,'.repeat(3000) + '1]', '[' + '{},'.repeat(1000) + '{}]', '[' + '"a",'.repeat(2000) + '"a"]', deep(200, '[', ']'), deep(200, '{"a":', '}'),
  ...Array(8).fill('"__proto__"'), ...Array(3).fill('"constructor"'), ...Array(3).fill([HTML1, HTML2, HTML3].map(s => JSON.stringify(s))).flat(), ...Array(4).fill(JSON.stringify('w'.repeat(30000))) ];   // more often: what has gone wrong before, here or elsewhere; and long enough for a loop in a loop to show
const HUGE = [JSON.stringify('y'.repeat(200000)), JSON.stringify('<'.repeat(200000)), JSON.stringify(' '.repeat(120000)), '[' + '{"name":"a","qty":90},'.repeat(9000) + '1]', '[' + '{"zone":"ash","id":"c1","name":"n","counters":["k","k"]},'.repeat(4000) + '1]', deep(5000, '[', ']'), deep(3000, '{"a":', '}')];
const UNREAD = ['{"toString":1,"valueOf":1}', '{"toString":null}', '[{"toString":1,"valueOf":1}]'];   // what throws when it is read as a number or as a word: a handler that has changed something before it has read everything is caught half-way
const ODD = 2 ** 31, seedOf = i => (SEED + i + (i % 10 === 9 ? ODD : 0)) >>> 0; let unread = false;           // every tenth table: whatever is broken in a message there is one of those. The seed says which kind a table is
const GARBAGE = ['', '{', 'null', '1', '"x"', '[]', '{}', '{"t":1}', '{"t":null}', '{"t":["chat"]}', '{"t":{"toString":null}}', '{"t":""}', '{"t":"nosuchverb"}', '{"t":"__proto__"}', '{"t":"constructor"}', '{"t":"toString"}', '{"t":"hasOwnProperty"}', '{"t":"__defineGetter__"}', '{"t":"valueOf"}', '{"t":"isPrototypeOf"}', '{"t":"__lookupGetter__"}', '{"__proto__":{"t":"chat","msg":"x"}}', '\u0000', '{"t":"chat","t":"log","html":"x"}', deep(4000, '[', ']')];

/* A message is kept as JSON text from the moment it is made: what stands in a sequence is what was sent. @T3@ is the token connection 3 holds,
   @O3@ one that it held before; the server's own numbers are not known until a sequence is played. */
const JOURNAL = /\bfunction journalLine\(/.test(SOURCE);                  // a server that writes every change down at once, in a file of its own, owes no snapshot for it: whether it is there again after a restart is what `boot` asks
const J = o => JSON.stringify(o);
/* two records say the same when only what is empty in both is written in another way: a field that is not there, null, 0, '' and [] all say nothing. What was something and is nothing now is still lost */
const full = x => { if(Array.isArray(x)) return x.map(full); if(!x || typeof x !== 'object') return x; const o = {}; for(const k of Object.keys(x)){ const v = full(x[k]); if(v && (typeof v !== 'object' || Object.keys(v).length)) o[k] = v; } return o; };
const alike = (a, b) => a === b || [a, b].map(t => t.split('\n').filter(Boolean).map(l => J(full(JSON.parse(l)))).join('\n')).every((t, i, L) => t === L[0]);
const LATER = new Set(['said', 'saidCut', 'seqs', 'kept', 'keptCut', 'redo', 'asked', 'copyN', 'copyBy', 'edgeAt', 'edgeN', 'edgeBy']);   // what a server that numbers its messages has put aside for a page that is away: that page is told, only later. And its account of who has the Edge, which the boards show
const now0 = j => j && j.split('\n').filter(Boolean).map(l => J(JSON.parse(l, (k, v) => LATER.has(k) ? undefined : v))).join('\n');
const GOES = new Set(['players', 'watchers', 'sock', 'last', 'line', 'off', 'gone', 'here', 'hostNoted', 'handNew', 'num', 'from', 'wait', 'seq', 'took', 'tell']);   // what may be another thing after a restart: who is there, on which line and what was agreed on that line; since when a seat waits for its player, and whether the table has been told of it; a hand that came less than a second ago. A new field that may go is named here
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
function nodes(o, at, out){ if(o && typeof o === 'object') for(const k of Object.keys(o)){ out.push([o, k]); nodes(o[k], at, out); } return out; }
const MARK = '\u0007@N';                                              // stands for a piece of raw JSON text until the message has become text
function breakIt(r, m){                                               // one valid message, with a thing or two wrong in it
  const o = JSON.parse(J(m)), raw = [], put = t => { raw.push(t); return MARK + (raw.length - 1) + '@'; };
  const n = r.p(0.8) ? 1 : 2;
  for(let i = 0; i < n; i++){
    const L = nodes(o, null, []).filter(([a, k]) => !(a === o && k === 't')), bad = r.p(0.02) ? r.of(HUGE) : r.of(unread ? UNREAD : NASTY), k = r();
    if(!L.length || k < 0.05){ o[r.of([...OUTER, 'x'])] = put(bad); continue; }
    const [a, key] = r.p(0.45) ? r.of(L.filter(([x]) => x === o).concat([r.of(L)])) : r.of(L);
    if(k < 0.72) a[key] = put(bad);
    else if(k < 0.80) delete a[key];
    else if(k < 0.88 && !Array.isArray(a)) a[MARK + 'K' + r.int(KEYS.length) + '@'] = put(bad);                  // an own key with a name every object knows
    else if(k < 0.94 && typeof a[key] === 'string') a[key] = put(J(r.p(0.5) ? a[key] + r.of([HTML1, HTML2, HTML3, '"', '\u0000', ' ', 'x'.repeat(70)]) : r.of([HTML1, HTML2, '"', '\u0001', ' ']) + a[key]));
    else if(Array.isArray(a[key])) a[key] = a[key].concat(a[key], a[key]);
    else a[key] = put(bad);
  }
  return J(o).replace(/"\\u0007@N(\d+)@"/g, (x, i) => raw[+i]).replace(/"\\u0007@NK(\d+)@"/g, (x, i) => J(KEYS[+i]));
}

/* ---------- the names a leak is known by ---------- */
const NAME = /zq[0-9a-z]{3}[LCN]\d{3}/g, DECKID = s => s.slice(2, 5);
const two = n => String(n).padStart(3, '0');
function cardName(d, k, i){ const n = 'zq' + d + k + two(i); return i % 17 === 5 ? n + ' "the Fix"' : i % 19 === 7 ? n + ' O\'Neil & Co' : i % 23 === 9 ? n + ' – ' + 'x'.repeat(70) : n; }   // some with the quotes that real names have, some longer than the server keeps
function strings(o, out){ if(typeof o === 'string') out.push(o); else if(o && typeof o === 'object') for(const k of Object.keys(o)){ out.push(k); strings(o[k], out); } return out; }
const said = o => { const s = new Set(); for(const t of strings(o, [])) for(const n of t.match(NAME) || []) s.add(n); return s; };
const OPEN = ['ready', 'torpor', 'uncontrolled', 'ash', 'burned'];    // PROTOCOL §5: the zones a public card can lie in
const PILE = 250;                                                     // and the most cards a pile can hold

/* WHO HEARS what a player sends. -> { all: what the whole room is told, to: [[seat, what that seat is told]] }. A verb that is not here tells the room
   everything that it carries: the player has said it. (Say so here if a new verb has a field that is the sender's own business.) */
const nobody = () => ({ all: [] });
const int = v => { try{ return v | 0; }catch(e){ return 0; } };         // some of what is sent cannot be made a number, or a word
const seatOnly = (k, f) => m => ({ all: [], to: [[int(m[k]), f ? f(m) : m]] });
const hands = m => m.to === 'all' ? { all: [], there: [m.cards] } : { all: [m.pub], to: [[int(m.to), m.cards]] };
const faceUp = o => (o && typeof o === 'object' && !Array.isArray(o)) ? (o.faceDown ? Object.assign({}, o, { name: 0 }) : o) : o;
const TELLS = {
  create: nobody, join: nobody, hello: nobody, deck: nobody, redeal: nobody, start: nobody, draw: nobody, drawCrypt: nobody, pileTop: nobody, pileReturn: nobody, shufPile: nobody, browse: nobody, pileTake: nobody,
  reveal: nobody, pileBulk: nobody, handEscrow: nobody, loadMatch: nobody, delSave: nobody, listSaves: nobody,
  board(m){ const p = m.pub; if(!p || typeof p !== 'object') return { all: [] }; const q = {}; for(const k of Object.keys(p)) if(k !== 'deckName' && k !== 'cards') q[k + '_'] = p[k];
    return { all: [q, Array.isArray(p.cards) ? p.cards.filter(c => c && OPEN.includes(c.zone)).map(faceUp) : 0] }; },
  revealHand: hands, openHand: hands, logTo: seatOnly('toSeat', m => m.html), give: seatOnly('seat'), recall: seatOnly('seat'), recalled: seatOnly('seat'), ctrl: seatOnly('seat'), edgePass: seatOnly('toSeat'),
  chat: m => ({ all: [], there: [m.msg] }),
  back(m){ const L = (Array.isArray(m.list) ? m.list : []).map(q => tells(q || {})), of = k => [].concat(...L.map(x => x[k] || [])); return { all: of('all'), there: of('there'), to: of('to') }; },                    // srv-2.7.3: what it had asked for, once more
  fx: m => ({ all: [Object.assign({}, m, { card: m.kind === 'flip' && m.reveal === false ? m.card : faceUp(m.card), target: faceUp(m.target), actor: faceUp(m.actor) })] })
};

const tells = m => own(TELLS, m.t) ? TELLS[m.t](m) : { all: [m] };

/* WHO MAY, beyond "only the host may": what must have been so before a message for it to change anything at the table, or for anybody there to hear of it.
   Written down here and not read from the server, so that a check which falls out of the server is missed by somebody. f: the room as it was; me: the
   sender's seat in it, or its place among the watchers; seat: its number, 0 for a watcher; s.dealt: this very line has been sent this seat's cards, in this game */
const MAY = {
  chat: (f, me, seat) => f.chat && !me.quiet && (seat > 0 || f.spec), pass: (f, me, seat) => f.on && (!f.turn || f.turn === seat),
  seat: f => !f.on, start: f => !f.on, loadMatch: f => !f.on, saveMatch: f => f.on, tool: (f, me, seat, m) => !(f.on && m.kind === 'seating'),
  redeal: (f, me, seat, m, s) => f.on && (!f.lock || (me.bare && !s.dealt)),   // under the lock only a hand that nobody can have looked at: nothing was laid or sealed from this seat in this game, and its cards went out on another line than the one that asks (srv-2.7.3)
  deck: f => !(f.on && f.lock), vp: f => !(f.on && f.lock), unoust: f => !(f.on && f.lock)
};
const TAKES = new Set(['draw', 'drawCrypt', 'pileTop', 'pileTake', 'reveal', 'browse', 'shufPile', 'redeal']);   // the piles' verbs that ask for cards and bring none: a name in one of them is no card that comes back
const WATCHER = new Set(['chat', 'leave', 'join', 'create', 'hello', 'back', 'ping']);   // what somebody who only watches may do at all (the last two: at a server that numbers its messages)
const TOUCH = new Set([...HOSTS, 'board', 'bounty', 'unoust', 'tool', 'leave', 'join', 'create']);   // after these another seat's points or place may be another: an oust gives its hunter a point, a drawn seating moves everybody

/* ---------- what may stand in a message ---------- */
const PEOPLE = new Set(['who', 'from', 'you', 'to', 'owner', 'controller', 'fromName', 'toName', 'turnOf']), PEOPLE_L = new Set(['order', 'midMove', 'noHand', 'names']);
const IDS = new Set(['cid', 'gid', 'attachTo', 'host', 'id']), LONG = { 'log.html': 4000, 'logTo.html': 2000, 'chat.msg': 300, 'joined.handBlob': 200000, 'took.handBlob': 200000 };
const CTL = /[\u0000-\u001f\u007f]/, TAGS = /<\/?[bi]>|<b class="clog" data-cid="[^<>"'`]*">/gi;
function unclean(m){                                                  // -> what is wrong with a message that goes out, or ''
  const T = String(m.t); let bad = '';
  const text = (s, k, up, at) => {                                    // k: the key it stands under; up: the list or object above it
    const cap = LONG[at] || 1000; if(s.length > cap) return at + ' is ' + s.length + ' long (at most ' + cap + ')';
    if(at === 'log.html' || at === 'logTo.html'){ const x = s.replace(TAGS, ''); return /</.test(x) ? at + ' holds more than the four tags: ' + x.slice(0, 80) : ''; }
    if(at === 'chat.msg' || k === 'handBlob') return '';              // words, to be shown as text (PROTOCOL §8): cut, not cleaned. A sealed hand is its owner's business
    if(CTL.test(s)) return at + ' holds a control character: ' + J(s).slice(0, 80);
    if(/[<>]/.test(s)) return at + ' holds a < or a >: ' + s.slice(0, 80);
    const inRoster = k === 'name' && /^(players|watchers|watcherList)$/.test(up), person = PEOPLE.has(k) || inRoster || PEOPLE_L.has(up) && !/^(pileList|revealed)$/.test(T) || up === 'players';
    if(person){ if(s.includes('"')) return at + ' is a player\u2019s name with a double quote: ' + s; if(s.length > 32) return at + ' is a name of ' + s.length; return ''; }
    if(IDS.has(k) || up === 'attached') return /^[A-Za-z0-9_-]{0,32}$/.test(s) ? '' : at + ' is no id: ' + s.slice(0, 60);
    if(k === 'name' && s.length > 64) return at + ' is a card name of ' + s.length;
    return '';
  };
  const go = (o, k, up, at, d) => {
    if(bad) return; if(typeof o === 'string'){ bad = text(o, k, up, at); return; }
    if(typeof o === 'number'){ if(Math.abs(o) > 1e15) bad = at + ' is ' + o; return; }
    if(!o || typeof o !== 'object') return; if(d > 12){ bad = at + ' is ' + d + ' deep'; return; }
    if(Array.isArray(o)){ if(o.length > 400) bad = at + ' has ' + o.length + ' entries'; for(const x of o) go(x, k, k, at + '[]', d + 1); return; }
    for(const q of Object.keys(o)){ if(KEYS.includes(q) || /[<>"'\u0000-\u001f]/.test(q)) bad = at + ' has the key ' + J(q); go(o[q], q, k, at + '.' + q, d + 1); }
  };
  for(const k of Object.keys(m)) go(m[k], k, '', T + '.' + k, 1);
  if(!bad && m.t === 'board'){ if(m.pub && m.pub.deckName) bad = 'board.pub names the deck'; for(const c of (m.pub && m.pub.cards) || []) if(c.faceDown && c.name !== undefined) bad = 'board.pub: a face-down card has a name: ' + c.name; }
  if(!bad && m.t === 'pileList' && J(m.names) !== J([...m.names].sort((a, b) => a.localeCompare(b, 'en')))) bad = 'pileList is not sorted: it tells the pile\u2019s order';
  return bad;
}

/* ---------- one table after another ---------- */
class Fault extends Error { constructor(inv, verb, text){ super(text); this.inv = inv; this.verb = verb; this.key = inv + ' ' + verb; } }
let cur = null, PLANT = null; const real = { bytes: crypto.randomBytes, scrypt: crypto.scryptSync, log: console.log };
function fakeCrypto(on){                                              // the server's dice are ours, so that a sequence plays the same way twice; and a slow hash that costs nothing and is counted
  crypto.randomBytes = on ? n => { const b = Buffer.alloc(n); for(let i = 0; i < n; i++) b[i] = cur.luck.int(256); if(n === 12) cur.tokens.add(b.toString('hex')); return b; } : real.bytes;
  crypto.scryptSync = on ? (a, salt, n) => { cur.hashes++; cur.row = cur.hashAt === cur.clock.now ? cur.row + 1 : 1; cur.hashAt = cur.clock.now; return crypto.createHash('sha256').update(String(a)).update(salt).digest().subarray(0, n); } : real.scrypt;
}
const count = L => { const m = new Map(); for(const x of L) m.set(x, (m.get(x) || 0) + 1); return m; };

class World {
  constructor(seed){ this.seed = seed; this.luck = dice(seed ^ 0x5eed5eed); this.tokens = new Set(); this.hashes = this.row = 0; this.hashAt = -1; this.files = {}; this.clock = makeClock(); this.C = []; this.at = -1; this.got = []; this.said = [];
    this.open = new Map(); this.told = new Map(); this.pw = new Map(); this.saved = new Map(); this.shelves = new Map(); this.dealtOn = new WeakMap(); this.secrets = new Set(); this.deckOf = new WeakMap(); this.ms = 0; this.n = 0; this.boot(); }
  boot(){
    cur = this; this.S = load(this.clock, this.files); if(PLANT) PLANT(this.S);
    if(!this.S.CFG.adminPassHash){ this.S.CFG.adminPassHash = this.S.passHash('adminpw-zz9'); this.secrets.add('adminpw-zz9'); } this.row = 0; this.hashAt = -1; this.snaps = this.look();
  }
  conn(i, ip){                                                        // a page's line. What the server writes is read at once; a ping is answered
    const w = this, c = this.C[i] = { i, ip, shut: false, tok: null, old: null, asks: [], hand: [], table: [], seq: 0, nums: {} };
    const sock = c.sock = { destroyed: false, writable: true, writableLength: 0, on(){}, once(){}, end(){ this.destroy(); }, destroy(){ if(!this.destroyed){ this.destroyed = true; w.fell.push(i); } },
      write(b){ if(this.destroyed) return false; frames(b, (op, text) => { if(op === 9) c.conn.last = w.clock.now; else if(op === 8){ if(!this.destroyed){ this.destroyed = true; w.fell.push(i); } } else if(op === 1) w.got.push({ c, text, room: c.conn.room, player: c.conn.player, wname: c.conn.wname, shy: text.startsWith('{"t":"roomList"') ? new Map([...w.S.rooms].map(([n, r]) => [n, r.players.filter(q => q.anon && !q.vacant).map(q => q.name)])) : null }); }); return true; } };   // shy: who had asked, at that moment, not to be named in the list
    c.conn = { sock, room: null, player: null, last: this.clock.now, closed: false, ip, rate: [] }; this.S.conns.add(c.conn); return c;
  }
  drop(c){ if(!c || c.shut) return; c.shut = true; c.sock.destroyed = true; this.S.conns.delete(c.conn); this.S.connClosed(c.conn); }
  person(c, room, player, wname){ return room ? room.name + '|' + String((player && player.name) || wname || '').toLowerCase() : ''; }

  /* what there is to compare: every room's record as it would be written, each seat's own things apart */
  look(){
    const S = this.S, out = new Map();
    for(const [name, r] of S.rooms){ const s = S.roomSnap(r), seats = s.players.map(J), P = r.players, mine = P.map(p => J([p.game || null, p.pubOwn || null, p.handBlob || null])); s.players = seats.length; out.set(name, { r, json: J(s) + '\n' + seats.join('\n'), f: facts(r), P: P.slice(), games: P.map(p => p.game), mine, piles: P.map(p => p.game ? [p.game.lib || [], p.game.crypt || []].map(x => x.slice()) : null) }); }
    return out;
  }
  /* what each seat's page is told when it comes back, but for what a restart does change: the line's number, the age of a board, who is here */
  hears(){
    const S = this.S, out = new Map(); if(!S.joinReply) return out;
    for(const [name, r] of S.rooms) r.players.forEach((p, i) => { if(p.vacant) return; const L = [], was = { line: p.line, came: p.came, copyN: p.copyN, uid: p.uid }, sock = { destroyed: false, writable: true, writableLength: 0, on(){}, once(){}, end(){}, destroy(){}, write(b){ frames(b, (op, t) => { if(op === 1) L.push(JSON.parse(t)); }); return true; } }; try{ S.joinReply(sock, r, p); }catch(e){ this.fault('throw', 'an answer to a join threw: ' + (e && e.stack || e)); } Object.assign(p, was);
      out.set(name + ', seat ' + (i + 1), L.map(m => { const o = full(m); delete o.line; delete o.myPubAge; delete o.watchers; (o.players || []).forEach(q => { delete q.online; delete q.off; }); return J(o); }).join('\n')); });
    return out;
  }
  /* everything the server knows of a room and of its seats, by the names it has there: what is something before a restart and is another thing after it has been forgotten, whether the snapshot knows of it or not */
  bones(){
    const plain = o => { const q = {}; for(const k of Object.keys(o)){ let v = o[k]; if(GOES.has(k) || !v || typeof v === 'function') continue; if(v instanceof Map || v instanceof Set) v = [...v]; const t = J(full(v)); if(t !== '{}' && t !== '[]') q[k] = t; } return q; };
    return new Map([...this.S.rooms].map(([n, r]) => [n, [['the room', plain(r)], ...r.players.map((p, i) => ['seat ' + (i + 1), plain(p)])]]));
  }
  fault(inv, text){ throw new Fault(inv, this.verb, text); }

  step(op){
    const S = this.S, [k, i, x] = op, was = this.snaps, t0 = this.hashes; this.at++; this.got = []; this.said = []; this.fell = []; this.verb = k; let m = null, c = null, sender = null;
    if(k === 'open'){ if(!this.C[i] || this.C[i].shut) this.conn(i, x); return; }
    if(k === 'boot'){ this.at--; this.step(['tick', 3000]); if(S._snapPending){ this.at--; this.step(['tick', 300]); } this.verb = k; const old = new Map([...this.look()].map(([n, v]) => [n, v.json])), heard = this.hears(), knew = this.bones(); this.got = []; this.C.forEach(q => { if(q && !q.shut) q.shut = q.sock.destroyed = true; }); this.clock.stop(); this.boot();   // the machine is switched off three seconds after the last message, and not in the quarter of a second after a change that the clock has made (hostWatch): everything was on the disk by then
      for(const [n, j] of old){ const b = this.snaps.get(n); if(!b) this.fault('snap', 'after a restart the room \u201c' + n + '\u201d is gone'); if(!alike(b.json, j)) this.fault('snap', 'after a restart the room is another one: ' + differ(j, b.json)); }
      const knows = this.bones(); for(const [n, L] of knew) L.forEach(([who, a], i) => { const b = (knows.get(n) || [])[i]; for(const k of Object.keys(a)) if(!b || b[1][k] !== a[k]) this.fault('snap', 'a restart forgets \u201c' + k + '\u201d of ' + who + ': ' + a[k].slice(0, 80) + ' became ' + String(b && b[1][k]).slice(0, 80)); });
      const now = this.hears(); this.got = []; for(const [who, a] of heard) if(now.has(who) && now.get(who) !== a) this.fault('snap', 'after a restart the page of \u201c' + who + '\u201d is told something else: ' + differ(a, now.get(who))); return; }
    c = this.C[i];
    if(k === 'tick' || k === 'jump'){ try{ this.clock[k === 'tick' ? 'step' : 'jump'](i); }catch(e){ this.fault('throw', 'a timer threw: ' + (e && e.stack || e)); } }
    else if(!c || c.shut) return;
    else if(k === 'shut') this.drop(c);
    else {                                                            // 'msg'
      const raw = x.replace(/@([TO])(\d+)@/g, (a, b, n) => { const q = this.C[+n]; return (q && (b === 'T' ? q.tok : q.old)) || 'f'.repeat(24); });
      try{ m = JSON.parse(raw); }catch(e){} if(!m || typeof m !== 'object' || typeof m.t !== 'string') m = null; this.verb = m ? (ASKED.has(m.t) ? m.t : 'unknown') : 'garbage';
      c.conn.last = this.clock.now; sender = { room: c.conn.room, player: c.conn.player, wname: c.conn.wname, host: !!(c.conn.admin || (c.conn.player && c.conn.room && c.conn.player.token === c.conn.room.hostToken) || c.conn.ref), dealt: !!c.conn.player && this.dealtOn.get(c.conn.player) === c };
      if(m && (m.t === 'join' || m.t === 'create' || m.t === 'hello')){ if(m.t !== 'hello') c.asks = [m].concat(c.asks).slice(0, 8); for(const q of [m.pass, m.refPass]) if(typeof q === 'string' && /^pw-/.test(q)) this.secrets.add(q); if(m.t === 'hello' && m.admin === 'adminpw-zz9') c.admin = true; }
      const n0 = process.hrtime.bigint(), u0 = process.cpuUsage();
      try{ S.handle(c.conn, raw); }catch(e){ this.fault('throw', 'thrown out of handle(): ' + (e && e.stack || e)); }
      const ms = Number(process.hrtime.bigint() - n0) / 1e6, u = process.cpuUsage(u0); this.n++;
      if(ms > SLOW_MS && (u.user + u.system) / 1000 > SLOW_MS) this.fault('slow', this.verb + ' took ' + ms.toFixed(0) + ' ms' + ' (' + raw.length + ' characters)');
      if(this.hashes - t0 > 2) this.fault('slow', this.verb + ' cost ' + (this.hashes - t0) + ' slow hashes');
    }
    if(this.row > 1 && S.HASH) this.fault('slow', this.row + ' slow password hashes in a row, and nobody served between them');
    for(const f of this.fell) this.drop(this.C[f]);
    if(({}).x !== undefined || Object.keys(Object.prototype).length || [].x !== undefined || ({}).t !== undefined){ for(const q of Object.keys(Object.prototype)) delete Object.prototype[q]; this.fault('proto', 'Object.prototype was written to'); }

    const now = this.snaps = this.look(), G = this.got.map(g => { let o; try{ o = JSON.parse(g.text); }catch(e){ this.fault('dirty', 'what went out is no JSON: ' + g.text.slice(0, 80)); } g.m = o; return g; });
    const mineErr = m && G.some(g => g.c === c && g.m.t === 'err' && !/^(kicked|moved)$/.test(g.m.code)), changed = [...new Set([...was.keys(), ...now.keys()])].filter(n => (was.get(n) || {}).json !== (now.get(n) || {}).json || (was.get(n) || {}).r !== (now.get(n) || {}).r);
    const crashed = this.said.some(l => /^\[error\] message handler threw/.test(l));
    this.learn(m, c, sender, mineErr, was); this.judge(G, m, c, sender, was, now);
    if(m){
      const others = G.filter(g => g.c !== c), told = G.length;
      if(crashed && (changed.length || others.length)) this.fault('throw', 'the handler threw half-way: ' + this.said.find(l => /threw/.test(l)) + (changed.length ? '; the room had been changed by then: ' + differ((was.get(changed[0]) || {}).json, (now.get(changed[0]) || {}).json) : '; ' + others.length + ' message(s) had gone out'));
      if(mineErr && changed.length && !(this.verb === 'join' && c.conn.room !== sender.room)) this.fault('refused', 'answered with \u201c' + G.find(g => g.c === c && g.m.t === 'err').m.msg + '\u201d, and changed: ' + differ((was.get(changed[0]) || {}).json, (now.get(changed[0]) || {}).json));
      if(this.verb === 'unknown' && sender.player && (told || changed.length)) this.fault('unknown', J(m.t) + ' is no verb and was answered: ' + J(G.map(g => g.m)).slice(0, 200));
      if(changed.length && !told && this.verb !== 'handEscrow' && sender.room && this.S.rooms.get(sender.room.name) === sender.room && sender.room.players.concat(sender.room.watchers || []).some(q => q.sock && q.sock !== c.sock) && now0((was.get(changed[0]) || {}).json) !== now0((now.get(changed[0]) || {}).json)) this.fault('silent', 'nobody was told of: ' + differ((was.get(changed[0]) || {}).json, (now.get(changed[0]) || {}).json));
      if(HOSTS.has(this.verb) && sender.room && !sender.host && changed.length) this.fault('gate', this.verb + ' from somebody who is not the host changed: ' + differ((was.get(changed[0]) || {}).json, (now.get(changed[0]) || {}).json));
      if(changed.length && S._snapPending === false && !JOURNAL) this.fault('snap', 'the room changed and no write is due: ' + differ((was.get(changed[0]) || {}).json, (now.get(changed[0]) || {}).json));
    }
    for(const n of m ? changed : []) if(was.has(n) && now.has(n) && was.get(n).r !== now.get(n).r) this.fault('gate', this.verb + ' put another room in the place of \u201c' + n + '\u201d');
    this.piles(G, m, c, was, now, mineErr); if(m) this.rights(G, m, c, sender, was, changed); this.shelf(m, c, sender);
    for(const n of changed) if(now.get(n)){ this.whole(now.get(n).r); const a = now.get(n).json.split('\n'), j = a[0].replace(/"players":\d+/, () => '"players":[' + a.slice(1).join(',') + ']'); let b; try{ const s = S.roomSnap(S.roomUnsnap(JSON.parse(j))), seats = s.players.map(J); s.players = seats.length; b = J(s) + '\n' + seats.join('\n'); }catch(e){ this.fault('snap', 'the record cannot be read back: ' + (e && e.stack || e)); } if(!alike(b, now.get(n).json)) this.fault('snap', 'not the same after a trip to the disk: ' + differ(now.get(n).json, b)); }
    if(m && (m.t === 'saveMatch' || m.t === 'loadMatch' || m.t === 'delSave' || !(this.n % 50))) for(const [n, s] of S.saves){ const j = J(s); let b; try{ b = J(S.saveUnsnap(JSON.parse(j))); }catch(e){ this.fault('snap', 'a save cannot be read back: ' + (e && e.stack || e)); } if(!alike(b, j)) this.fault('snap', 'the save \u201c' + n + '\u201d is not the same after a trip to the disk: ' + differ(j, b)); }
  }

  /* what the sender has just made known, by its own message */
  learn(m, c, sender, refused, was){
    if(!m) return; const tell = (map, n, who) => { let s = map.get(n); if(!s) map.set(n, s = new Set()); s.add(who); };
    const me = this.person(c, sender.room, sender.player, sender.wname); for(const n of said(m)){ tell(this.told, n, 'c' + c.i); if(me) tell(this.told, n, me); }   // whoever says a name knows it
    if(refused || !sender.room) return; const R = sender.room, key = R.name, L = tells(m);      // a room by its exact name: “Night” and “night” are two
    for(const n of said(L.all)) tell(this.open, n, key); const T = [...said(L.there || [])]; if(T.length) for(const q of [...R.players.filter(q => !q.vacant), ...(R.watchers || [])]) for(const n of T) tell(this.told, n, key + '|' + q.name.toLowerCase());                     // srv-2.7.3: shown or said to everybody who is there: not to whoever comes later
    for(const [seat, what] of L.to || []){ const P = (was.get(R.name) || {}).P || R.players, q = P[seat - 1]; if(q) for(const n of said(what)) tell(this.told, n, this.person(null, R, q)); }
  }
  holds(p, n){                                                        // the seat this card belongs to: its deck, or a card its player has put among its own (a stolen one in the library, on the board, in the sealed hand)
    if(!p) return false; const g = p.game; if(g){ let ids = this.deckOf.get(g); if(!ids) this.deckOf.set(g, ids = new Set([...said([g.deckName, g.deckLib, g.deckCrypt])].map(DECKID))); if(ids.has(DECKID(n))) return true; }
    return J([g && g.lib, g && g.crypt, p.pubOwn, p.handBlob]).includes(n);
  }
  judge(G, m, c, sender, was, now){
    for(const [n, a] of now){ const b = was.get(n); if(a.f.on && !(b && b.r === a.r && b.f.on)) a.P.forEach(p => this.dealtOn.delete(p)); }   // a game has begun: what was dealt in the last one is over
    for(const g of G){
      const o = g.m, p = g.player, room = g.room, me = this.person(g.c, room, p, g.wname), to = 'connection ' + g.c.i + (me ? ' (' + me + ')' : '');
      const bad = unclean(o); if(bad) this.fault('dirty', bad);
      for(const n of new Set(g.text.match(NAME) || [])){ const T = this.told.get(n), O = this.open.get(n); if((O && room && O.has(room.name)) || (T && (T.has('c' + g.c.i) || (me && T.has(me)))) || this.holds(p, n) || (p && this.was(was, p, n))) continue;
        this.fault('leak', n + ' reached ' + to + ' in a \u201c' + o.t + '\u201d: ' + g.text.slice(Math.max(0, g.text.indexOf(n) - 90), g.text.indexOf(n) + 60)); }
      for(const t of g.text.match(/\b[0-9a-f]{24}\b/g) || []) if(this.tokens.has(t) && !(p && p.token === t) && !(room && room.escrowSalt === t)) this.fault('secret', 'a token that is not its own reached ' + to + ' in a \u201c' + o.t + '\u201d');
      if(/s1\$[0-9a-f]/.test(g.text)) this.fault('secret', 'a stored password hash reached ' + to + ' in a \u201c' + o.t + '\u201d');
      for(const q of g.text.match(/pw-[a-z0-9]+-zz|adminpw-zz9/g) || []) if(this.secrets.has(q)) this.fault('secret', 'a password reached ' + to + ' in a \u201c' + o.t + '\u201d');
      for(const a of g.text.match(/10\.77\.\d+\.\d+/g) || []) if(a !== g.c.ip) this.fault('secret', 'somebody\u2019s address reached ' + to + ' in a \u201c' + o.t + '\u201d');
      if(o.t === 'joined' || o.t === 'took'){ this.entitled(g, o, m, c, was); if(o.token && o.token !== g.c.tok){ g.c.old = g.c.tok; g.c.tok = o.token; } if(!o.spect){ g.c.hand = []; g.c.table = []; } }
      if(o.t === 'roomList'){ if(o.admin && !g.c.admin) this.fault('seat', to + ' was made the server\u2019s admin without its password'); for(const L of o.rooms || []) for(const q of g.shy.get(L.room) || []) if((L.names || []).includes(q)) this.fault('leak', 'the room list names \u201c' + q + '\u201d, who asked not to be'); }
      if(o.t === 'joined' && o.spect && this.verb !== 'again' && room && (room.watchers || []).length > 10) this.fault('state', to + ' was let in as watcher number ' + room.watchers.length);        // whom the host has moved there is not counted: he may
      if((o.t === 'saveList' || o.t === 'matchSaved') && (o.saves || []).length > 3) this.fault('state', 'one group has ' + o.saves.length + ' saves');
      if(o.t === 'matchSaved' && room) this.saved.set(o.name, { room: room.name, pass: (this.pw.get(room.name) || {}).pass });
      for(const L of (o.t === 'saveList' || o.t === 'matchSaved') && room && Array.isArray(o.saves) ? o.saves : []){ const k = this.saved.get(L.name); if(k && !(k.room.toLowerCase() === room.name.toLowerCase() && k.pass === (this.pw.get(room.name) || {}).pass)) this.fault('gate', to + ' was shown the save \u201c' + L.name + '\u201d of another room'); }
      if(o.t === 'dealt'){ if(p) this.dealtOn.set(p, g.c); g.c.hand = (o.hand || []).slice(); g.c.table = (o.unc || []).map(n => ({ n, id: 'c' + (++g.c.seq), zone: 'uncontrolled', kind: 'crypt', fd: true })); }
      if(o.t === 'drew'){ if(o.zone === 'hand') g.c.hand.push(o.name); else g.c.table.push({ n: o.name, id: 'c' + (++g.c.seq), zone: o.zone, kind: o.kind, fd: o.zone === 'uncontrolled' }); }
    }
  }
  was(was, p, n){ for(const v of was.values()){ const i = v.P.indexOf(p); if(i > -1) return v.mine[i].includes(n); } return false; }   // before this message: a card that is on its way out of the pile
  entitled(g, o, m, c, was){                                          // is the one who was let in one who may be? By what it has asked for: the server may have let it wait in line since
    const key = String((g.room && g.room.name) || o.room || ''), by = this.verb, P = v => { try{ return String(v || ''); }catch(e){ return ''; } }, name = v => { try{ return this.S.cleanName(v); }catch(e){ return ''; } };   // P: what the server makes of a password, nothing at all being the empty one
    if(o.t === 'took' && by !== 'promote' && by !== 'loadMatch') this.fault('seat', 'a seat was given by \u201c' + by + '\u201d');
    const s = ((was.get(g.room && g.room.name) || {}).f || { P: [] }).P.find(q => q.p === g.player);   // the seat as it was
    if(!o.spect && s && s.sock === g.c.sock && s.tok === o.token) return;   // who sits there is told of their own seat again (the table has gone back to its lobby, say)
    if(by === 'again' && o.spect && ((was.get(g.room && g.room.name) || {}).f || { W: [] }).W.some(q => q.sock === g.c.sock && q.ref === !!o.ref)) return;   // and who watches of their own place, as what they were: somebody whom the host has moved there never asked for it
    if(by === 'promote' || by === 'loadMatch'){ if(by === 'promote' && s && o.token === s.tok) this.fault('seat', 'the seat of ' + s.p.name + ' was given away, and the token of the one who left still opens it'); if(o.token && this.pw.has(key)) this.pw.get(key).toks.add(o.token); return; }   // the host's word
    const asks = g.c.asks.filter(j => name(j.room) === key), made = asks.find(j => j.t === 'create'), joins = asks.filter(j => j.t === 'join'), old = this.pw.get(key);
    if(made && !(joins.length && was.has(g.room && g.room.name) && old) && !o.spect){ this.pw.set(key, { pass: P(made.pass), ref: made.refPass === undefined ? '' : P(made.refPass).slice(0, 40), toks: new Set([o.token]), bot: made.bot === true }); return; }
    if(!old) return this.fault('seat', 'joined a room that nobody has made: ' + key); if(!joins.length) this.fault('seat', 'connection ' + g.c.i + ' is at the table and has not asked for it');
    if(!o.spect){ const byTok = j => s && !s.gone && P(j.token) === s.tok && old.toks.has(s.tok);          // a token opens the seat it belongs to and no other, and not one that has been given up
      if(!joins.some(j => byTok(j) || P(j.pass) === old.pass)) this.fault('seat', 'seated without the password or the seat\u2019s token');
      if(m && s && !joins.some(byTok)){ if(s.here && s.sock !== g.c.sock) this.fault('seat', 'took the seat of ' + s.p.name + ', who sits there'); if(o.token === s.tok) this.fault('seat', 'back by name and password, and the token from before still opens the seat of ' + s.p.name);
        if(joins[0].bot === true && s.deck && was.get(g.room.name).f.on) this.fault('seat', 'a bot took up the seat of ' + s.p.name + ' in a game that has begun, and its hand is not there'); }
      old.toks.add(o.token); return; }
    if(!joins.some(j => P(j.pass) === old.pass)) this.fault('seat', 'watching without the password'); if(o.ref && !(old.ref && joins.some(j => P(j.refPass) === old.ref))) this.fault('seat', 'a referee without the referee\u2019s password');
  }

  piles(G, m, c, was, now, refused){
    const clean = s => { try{ return this.S.cleanCard(s); }catch(e){ return ''; } }, list = L => Array.isArray(L) ? L : [];
    for(const [n, a] of now){ const b = was.get(n); if(!b || b.r !== a.r || (b.f.on && !a.r.started)) continue;   // back in its lobby: the match is over, and its piles are put away
      a.P.forEach((p, i) => {
        const h = b.P.indexOf(p); if(h < 0) return; const G1 = G.filter(g => g.player === p && /^(drew|revealed|dealt)$/.test(g.m.t)).concat(p.num && (!p.sock || p.wait) ? (p.kept || []).filter(e => /^(drew|revealed|dealt)$/.test(e.m.t) && !b.json.includes('"n":' + e.n + ',')).map(e => ({ c: null, player: p, m: e.m })) : []), same = b.mine[h] === a.mine[i]; if(same && this.verb === 'shufPile' && c && m && c.conn.player === p && a.piles[i] && G.some(g => g.c === c && g.m.t === 'pileN') && new Set(a.piles[i][m.pile === 'crypt' ? 1 : 0]).size > 9) this.fault('piles', 'shufPile left the pile of ' + p.name + ' as it lay'); if(same && !G1.length) return;   // one that is handed over and stays in the pile is there twice
        const mine = c && m && c.conn.player === p, verb = this.verb;
        const bare = t => t.replace(/(\\*"pool\\*":)-?\d+/g, '$1#'), open = verb === 'hostSetPool' && !!p.vacant && !same && bare(b.mine[h]) === bare(a.mine[i]);   // srv-2.7.2: nobody sits there to take the pool off, so the host's word goes into the board that is kept for the seat: its pool, and nothing else
        if(!mine && verb !== 'start' && !same && !open) this.fault('piles', verb + ' changed what belongs to another seat (' + p.name + '): ' + differ(b.mine[h], a.mine[i]));
        if(refused && !same) this.fault('piles', 'refused, and yet: ' + differ(b.mine[h], a.mine[i]));
        if(!a.piles[i]) return;
        const out = count([].concat(...G1.map(g => g.m.t === 'drew' ? [g.m.name] : g.m.t === 'revealed' ? g.m.names : g.m.t === 'dealt' ? g.m.hand.concat(g.m.unc) : []))), D = G1.some(g => g.m.t === 'dealt') || a.games[i] !== b.games[h];
        const after = count(a.piles[i][0].concat(a.piles[i][1])), from = D ? count(p.game.deckLib.concat(p.game.deckCrypt)) : count((b.piles[h] || [[], []]).flat()), sent = count(D || !m || TAKES.has(m.t) ? [] : [m.name, ...list(m.lib), ...list(m.crypt)].map(clean));
        if(D && a.games[i] !== b.games[h] && !G1.some(g => g.m.t === 'dealt')) return;                             // a deck brought to the lobby: nothing is dealt yet
        const L = a.piles[i], many = q => new Set(q).size > 9; if(D && [[L[0], p.game.deckLib], [L[1], p.game.deckCrypt]].some(([q, w]) => q.length > 7 && many(w) && J(q) === J(w.slice(0, q.length)))) this.fault('piles', verb + ': ' + p.name + ' was dealt from a pile that lies in the order the deck was written in');
        for(const x of new Set([...from.keys(), ...after.keys(), ...out.keys()])){ const d = (after.get(x) || 0) + (out.get(x) || 0) - (from.get(x) || 0); if(d < 0) this.fault('piles', verb + ': ' + (-d) + ' \u00d7 ' + J(x) + ' left the piles of ' + p.name + ' and reached nobody'); if(d > (sent.get(x) || 0)) this.fault('piles', verb + ': ' + d + ' \u00d7 ' + J(x) + ' from nowhere (' + p.name + ')'); }
      });
    }
  }
  whole(r){                                                           // a room that can be played at
    const bad = t => this.fault('state', 'the room \u201c' + r.name + '\u201d: ' + t), P = r.players, W = r.watchers || [], here = P.filter(p => !p.vacant), names = here.map(p => p.name.toLowerCase());
    if(this.S.rooms.get(r.name) !== r) return; if(P.length > 6) bad(P.length + ' seats');
    if(new Set(names).size !== names.length) bad('two seats have one name: ' + names.join(', ')); const socks = P.map(p => p.sock).concat(W.map(w => w.sock)).filter(Boolean); if(new Set(socks).size !== socks.length) bad('one connection holds two places');
    for(const p of P){ if(p.vp !== undefined && !(p.vp >= 0 && p.vp <= 10 && p.vp * 2 === Math.floor(p.vp * 2))) bad(p.name + ' has ' + p.vp + ' points'); if(p.vacant && p.sock) bad('an open seat has a connection'); if(!p.name) bad('a seat without a name'); if(p.game && Math.max((p.game.lib || []).length, (p.game.crypt || []).length) > PILE) bad(p.name + ' has a pile of more than ' + PILE + ' cards'); }
    if(r.turnSeat && P.length && !(Number.isInteger(r.turnSeat) && r.turnSeat >= 1 && r.turnSeat <= P.length)) bad('the turn is at seat ' + r.turnSeat + ' of ' + P.length);
    for(const q of this.C) if(q && !q.shut && q.conn.room === r){ if(q.conn.player && !P.includes(q.conn.player)) bad('connection ' + q.i + ' plays a seat that is not there'); if(q.conn.player && q.conn.player.sock !== q.sock) bad('connection ' + q.i + ' plays the seat of another one'); if(!q.conn.player && !W.some(w => w.sock === q.sock)) bad('connection ' + q.i + ' is in the room and has no place in it'); }
    if(here.some(p => !p.bot) && !here.some(p => p.token === r.hostToken)) bad('nobody is its host (' + P.map(p => p.name + (p.vacant ? ' (open)' : '')).join(', ') + ')');
    const H = here.find(p => p.token === r.hostToken); if(H && H.bot && here.some(p => !p.bot) && !(this.pw.get(r.name) || {}).bot) bad('the bot ' + H.name + ' holds the table while a person has a seat, and it has not made the room');
    for(const x of socks){ const q = this.C.find(q => q && q.sock === x); if(q && !q.shut && q.conn.room !== r) bad('connection ' + q.i + ' has a place in it and is not in the room'); }
    if(!r.started){ const K = P.map(p => p.seatPick).filter(Boolean); if(new Set(K).size !== K.length || K.some(k => !(k >= 1 && k <= P.length))) bad('seats picked: ' + K.join(', ') + ' of ' + P.length); }
    const T = r.started && r.turnSeat && P[r.turnSeat - 1]; if(T && (T.vacant || T.out) && here.some(p => !p.out)) bad('it is the turn of ' + T.name + ', who is ' + (T.vacant ? 'gone' : 'ousted') + ', while others play');
  }
  /* did the sender do, or say, only what is theirs? */
  rights(G, m, c, sender, was, changed){
    const R = sender.room, b = R && was.get(R.name); if(!b || b.r !== R || !ASKED.has(m.t)) return; const f = b.f, seat = f.P.findIndex(q => q.p === sender.player) + 1, me = seat ? f.P[seat - 1] : f.W.find(q => q.sock === c.sock) || {}, others = G.filter(g => g.c !== c && g.room === R);
    const ok = !seat && !WATCHER.has(m.t) && !(sender.host && HOSTS.has(m.t)) ? false : own(MAY, m.t) ? MAY[m.t](f, me, seat, m, sender) : true, what = changed.includes(R.name) ? differ(b.json, (this.snaps.get(R.name) || {}).json) : '';
    if(!ok && (what || others.length)) this.fault('gate', this.verb + ' was not for ' + (seat ? 'seat ' + seat : 'a watcher') + ' to do, and ' + (what ? 'changed: ' + what : 'reached the table: ' + J(others[0].m).slice(0, 160)));
    if(m.t === 'redeal' && f.lock && what && f.P.some(q => q.p !== sender.player && q.here && q.p.sock === q.sock) && !others.some(g => g.m.t === 'sys')) this.fault('silent', 'a hand was dealt anew under the lock, and the table was not told');
    if(!sender.host && !TOUCH.has(m.t)) f.P.forEach(q => { if(q.p !== sender.player && rec(q.p) !== q.rec && R.players.includes(q.p)) this.fault('piles', this.verb + ' changed another seat: ' + differ(q.rec, rec(q.p))); });
    if(m.t !== 'mute' && m.t !== 'promote') f.P.forEach(q => { if(R.players.includes(q.p) && !!q.p.muted !== q.quiet) this.fault('gate', this.verb + (q.quiet ? ' took the mute off ' : ' muted ') + q.p.name); });
    if(m.t === 'tally' && R.tally && R.tally.duel) for(const [k, d] of Object.entries(R.tally.duel)) if(+k !== seat && J(d) !== f.duel[k]) this.fault('voice', 'tally from seat ' + seat + ' has put seat ' + k + ' into the fight as ' + J(d));
    const name = seat ? sender.player.name : '\u{1F441} ' + sender.wname; for(const { m: o } of G) if(o.t === m.t || o.t === 'ledgerLive' && m.t === 'board'){ const q = o.t === 'board' && o.seat !== seat && R.players[o.seat - 1]; if(q && q.name === o.who && J(o.pub) === J(this.S.shownOf(R, q))) continue;   // srv-2.7.6: another seat as it stands, for the Edge that somebody says they have has left it
      for(const k of ['who', 'from', 'fromName', 'name']) if(typeof o[k] === 'string' && o[k] !== name && (k !== 'name' || o.t === 'ledgerLive')) this.fault('voice', this.verb + ' from ' + name + ' is told as ' + o[k] + '\u2019s');
      for(const k of ['bySeat', 'fromSeat', 'seat']) if(seat && typeof o[k] === 'number' && o[k] !== seat && (k !== 'seat' || /^(board|say|fx|ledgerLive)$/.test(o.t))) this.fault('voice', this.verb + ' from seat ' + seat + ' is told as seat ' + o[k] + '\u2019s'); }
  }
  /* the named saves: each belongs to the room and the password it was made under. Looked at after every message by the size of its piles, and whole when a verb was about saves */
  shelf(m, c, sender){
    const S = this.S, R = sender && sender.room, key = R && R.name.toLowerCase(), pass = R && (this.pw.get(R.name) || {}).pass, about = m && /^(saveMatch|loadMatch|delSave)$/.test(m.t);
    const size = s => J((s.players || []).map(p => p.game ? [(p.game.lib || []).length, (p.game.crypt || []).length, p.vp || 0] : 0)), whole = s => J(Object.assign({}, s, { touchedAt: 0 }));
    for(const [n, k] of this.shelves){ const s = S.saves.get(n), mine = k.room === key && k.pass === pass;
      if(!s){ if(m && !(m.t === 'delSave' && mine)) this.fault('gate', this.verb + (mine ? '' : ' from another room') + ' took the save \u201c' + n + '\u201d away'); this.shelves.delete(n); continue; }
      const now = about ? whole(s) : null; if(k.size === size(s) && (now === null || now === k.whole)) continue;
      if(!(m && m.t === 'saveMatch' && mine)) this.fault('gate', 'the save \u201c' + n + '\u201d is another one after ' + this.verb + (now ? ': ' + differ(k.whole, now) : '')); this.shelves.delete(n); }
    for(const [n, s] of S.saves) if(!this.shelves.has(n)){ if(m && m.t !== 'saveMatch') this.fault('gate', this.verb + ' made the save \u201c' + n + '\u201d'); const k = this.saved.get(n) || {}; this.shelves.set(n, { room: String(k.room || '').toLowerCase(), pass: k.pass, size: size(s), whole: whole(s) }); }
  }
}
const rec = p => J([p.name, !!p.muted, p.vp || 0, !!p.out, p.seatPick || 0, !!p.anon, !!p.bot]);
const facts = r => ({ host: r.hostToken, duel: Object.fromEntries(Object.entries((r.tally && r.tally.duel) || {}).map(([k, d]) => [k, J(d)])), turn: r.turnSeat | 0, on: !!r.started, lock: !!r.tournLock, chat: r.chat !== false, spec: r.specChat !== false, P: r.players.map(p => ({ p, sock: p.sock, tok: p.token, gone: !!p.vacant, deck: !!p.game, bare: !p.pub && !p.handBlob, here: !!p.sock && !p.off, quiet: !!p.muted, rec: rec(p) })), W: (r.watchers || []).map(w => ({ sock: w.sock, quiet: !!w.muted, ref: !!w.ref })) });
function differ(a, b){                                                // where two records part, in words that fit on a line
  if(a === undefined) return 'the room is new'; if(b === undefined) return 'the room is gone'; let i = 0; while(i < a.length && a[i] === b[i]) i++; const s = Math.max(0, i - 40); return '\u2026' + J(a.slice(s, i + 60)) + ' became ' + J(b.slice(s, i + 60));
}

/* ---------- valid messages ---------- */
const TEXT = ['Hello there.', 'bleed 2', 'Nice deck!', 'Åsa says hello 🦇', '1 < 2 && "so what"', 'It\'s your turn'];
const PNAMES = ['Ann', 'Bob', 'Cleo', 'Dan', 'O\'Neil', 'Åsa', '李雷', 'Zoë 🦇', 'Eve', 'Frank the Third of Names', 'Gus', 'Hanna-Li'];
let DECKS = 0;
function deckId(){ return (DECKS++ % 46656).toString(36).padStart(3, '0'); }
const PLAYS = (() => { const L = [], walk = x => { if(!x || typeof x !== 'object') return; if(x.play && typeof x.play === 'object') L.push(x.play); Object.values(x).forEach(walk); }; walk(require('./core-fixtures.json')); return L; })();   // srv-2.7.0: what is played, as facts beside a line: every shape the relay's own fixtures have, the broken ones too
const X = {                                                           // a page's own view of the table, from which a plausible message is made
  play: (r, c) => { const e = JSON.parse(JSON.stringify(r.of(PLAYS))), put = x => { if(!x || typeof x !== 'object') return; if(typeof x.name === 'string') x.name = r.p(0.85) ? X.up(r, c) : X.hand(r, c); if(typeof x.cid === 'string' && r.p(0.8)) x.cid = X.id(r, c); if(typeof x.seat === 'number') x.seat = X.seat(r, c); Object.values(x).forEach(put); }; put(e); return e; },
  room: c => c.conn.room, me: c => c.conn.player, N: c => c.conn.room ? c.conn.room.players.length : 2,
  seat: (r, c) => r.p(0.9) ? r.span(1, X.N(c)) : r.span(0, 8),
  who: (r, c) => { const R = c.conn.room, L = R ? R.players.concat(R.watchers || []).map(p => p.name) : PNAMES; return r.p(0.9) && L.length ? r.of(L) : r.of(PNAMES); },
  watcher: (r, c) => { const W = (c.conn.room && c.conn.room.watchers) || []; return W.length ? r.of(W).name : X.who(r, c); },
  deck: c => { const g = X.me(c) && X.me(c).game; return g ? g.deckLib.concat(g.deckCrypt) : []; },
  hand: (r, c) => c.hand.length && r.p(0.9) ? r.of(c.hand) : r.of(X.deck(c).concat('Blood Doll')),
  up: (r, c) => { const L = c.table.filter(t => !t.fd); return L.length ? r.of(L).n : X.hand(r, c); },
  id: (r, c) => c.table.length && r.p(0.8) ? r.of(c.table).id : 'c' + r.int(60),
  line: (r, c) => '<b>' + X.up(r, c).replace(/[<>&"]/g, '') + '</b> ' + r.of(['bleeds for 2.', 'hunts.', 'plays <b class="clog" data-cid="' + X.id(r, c) + '">' + X.up(r, c).replace(/[<>&"]/g, '') + '</b>.']),
  save: (r, c, w) => { const L = [...w.S.saves.keys()], R = X.room(c), M = R ? L.filter(n => w.S.saveGroupOk(w.S.saves.get(n), R)) : []; return r.p(0.6) && (M.length || L.length) ? r.of(M.length ? M : L) : r.of(['friday', 'the final', '', 'evening ' + r.int(9)]); }
};
function newDeck(r, small){ const d = deckId(); return { t: 'deck', name: 'zq' + d + 'N000 ' + r.of(['Stealth', 'Wall', '"Bruise"']), library: Array.from({ length: small ? 25 : r.span(60, 90) }, (_, i) => ({ name: cardName(d, 'L', i), qty: 1 })), crypt: Array.from({ length: 12 }, (_, i) => ({ name: cardName(d, 'C', i), qty: 1 })) }; }
function moveCards(r, c){                                              // a move or two on this seat's own board, so that boards differ from one another as they do in a game
  for(let i = r.span(0, 3); i > 0; i--){ const k = r();
    if(k < 0.4 && c.hand.length){ const n = c.hand.splice(r.int(c.hand.length), 1)[0]; c.table.push({ n, id: 'c' + (++c.seq), zone: r.of(['ready', 'ready', 'ash']), kind: 'lib', fd: r.p(0.12) }); }
    else if(c.table.length){ const t = r.of(c.table); if(k < 0.6) t.zone = r.of(OPEN); else if(k < 0.8) t.fd = !t.fd; else if(k < 0.9) t.b = r.int(9); else c.table.splice(c.table.indexOf(t), 1); } }
}
function pubOf(r, c){
  const T = c.table.slice(0, 60), p = X.me(c) || {};
  return { deckName: (p.game && p.game.deckName) || '', pool: r.p(0.1) ? 0 : r.span(1, 40), edge: r.p(0.2), clan: r.of([undefined, 'Ventrue', 'Banu Haqim']), phase: r.span(-1, 4), tn: r.span(1, 30), rn: r.span(1, 9), bw: 1004, bh: 616,
    counts: { hand: c.hand.length, library: p.game ? p.game.lib.length : 0, crypt: p.game ? p.game.crypt.length : 0 }, target: r.p(0.2) ? { seat: X.seat(r, c), cid: X.id(r, c) } : undefined, tokens: r.p(0.3) ? [{ type: 'edge', x: 10, y: 20 }, { type: 'pool', x: 500, y: 90 }] : undefined,
    cards: T.map((t, i) => ({ id: t.id, name: t.n, kind: t.kind, zone: t.zone, x: r.int(1000), y: r.int(600), locked: r.p(0.3), faceDown: t.fd, blood: t.b || 0, blue: 0, green: r.int(3), counters: r.p(0.1) ? ['+1 stealth'] : [], owner: r.p(0.1) ? X.who(r, c) : undefined,
      host: i && r.p(0.1) ? T[0].id : undefined, attached: i ? undefined : T.slice(1, 3).map(q => q.id), actSt: r.p(0.1) ? 'played' : undefined, _avSeq: r.p(0.2) ? 1e12 + r.int(1e6) : undefined, path: r.p(0.05) ? 'Caine' : undefined, sup: r.p(0.1) ? 'dom' : undefined, born: r.p(0.08) ? bornOf(r) : undefined })) };
}
const bornOf = r => ({ kind: r.of(['vampire', 'ally']), cap: r.of([undefined, 1, 4]), clan: r.of([undefined, 'Ventrue', 'Banu Haqim']), sect: r.of([undefined, 'Camarilla']), disc: r.p(0.3) ? ['dom', 'FOR'] : undefined });      // srv-2.7.4: a library card that has become a minion
const cardsOf = (r, c) => c.hand.slice(0, 8).map(n => ({ name: n, kind: 'lib' }));
const MAKE = {
  again: r => ({ end: r.p(0.6) || undefined }),
  board: (r, c) => { moveCards(r, c); return { pub: pubOf(r, c), undo: r.p(0.1) || undefined }; }, botcfg: r => ({ tempo: r.of(['standard', 'adaptive', 'turn']), waitSecs: r.span(1, 8) }),
  bounty: r => ({ award: r.of([undefined, true, false]), pool: r.of([undefined, 0, 9]) }), browse: r => ({ pile: r.of(['library', 'crypt']) }), chat: r => ({ msg: r.of(TEXT) }), closeRoom: () => ({}),
  ctrl: (r, c) => ({ seat: X.seat(r, c), cid: X.id(r, c), act: r.of(['blood+', 'blood-', 'lock', 'unlock', 'flip', 'burn']) }), decide: () => ({}), deck: r => newDeck(r, r.p(0.2)), delSave: (r, c, w) => ({ name: X.save(r, c, w) }), demote: (r, c) => ({ name: X.who(r, c) }), draw: () => ({}), drawCrypt: () => ({}),
  edgePass: (r, c) => ({ toSeat: X.seat(r, c), pos: { x: 40, y: 50.5 }, fromName: (X.me(c) || {}).name }), edgeTake: r => ({ clearOnly: r.p(0.2) || undefined }),
  fx: (r, c) => ({ kind: r.of(['play', 'flip', 'rise', 'lock', 'unlock']), card: { name: r.p(0.7) ? X.up(r, c) : X.hand(r, c), kind: r.of(['lib', 'crypt']), faceDown: r.p(0.3) }, target: r.p(0.3) ? { name: X.up(r, c), kind: 'crypt' } : null, actor: r.p(0.3) ? { name: X.up(r, c), kind: 'crypt', faceDown: r.p(0.2) } : null, onto: r.p(0.2) ? { seat: X.seat(r, c), who: X.who(r, c) } : null, reveal: r.of([undefined, true, false]), toName: r.of([undefined, X.who(r, c)]), verb: r.of(['SUP', 'bleeds for 2']) }),
  give: (r, c) => ({ seat: X.seat(r, c), gid: 'g' + r.int(1e6).toString(36), card: { name: X.hand(r, c), kind: 'lib', faceDown: r.p(0.2), locked: r.p(0.2), blood: r.int(4), counters: ['mark'], owner: X.who(r, c), born: r.p(0.1) ? bornOf(r) : undefined }, attachTo: r.p(0.2) ? X.id(r, c) : undefined, rx: r(), ry: r() }),
  handEscrow: (r, c) => ({ blob: r.p(0.1) ? null : 'E1:' + c.hand.map(n => n.slice(0, 9)).join('/') }), hostOust: (r, c) => ({ seat: X.seat(r, c) }), hostUnoust: (r, c) => ({ seat: X.seat(r, c) }), hostPass: (r, c) => ({ seat: r.p(0.8) && X.room(c) ? X.room(c).turnSeat || 1 : X.seat(r, c) }),
  hostSetClock: r => ({ plusMins: r.of([5, -5, 30, 600, -600]) }), hostSetPool: (r, c) => ({ seat: X.seat(r, c), val: r.span(0, 40) }), kick: (r, c) => r.p(0.7) ? { name: X.who(r, c) } : { seat: X.seat(r, c) }, leave: () => ({}), ledgerGet: () => ({}), listSaves: () => ({}), loadMatch: (r, c, w) => ({ name: X.save(r, c, w) }),
  log: (r, c) => ({ html: X.line(r, c), play: r.p(0.5) ? X.play(r, c) : undefined }), logTo: (r, c) => ({ toSeat: X.seat(r, c), html: 'to you: <b>' + X.hand(r, c) + '</b>' }), mute: (r, c) => ({ name: X.who(r, c), on: r.p(0.6) }), openHand: (r, c) => ({ to: r.p(0.3) ? 'all' : X.seat(r, c), cards: cardsOf(r, c), revoke: r.p(0.2) || undefined }), pass: () => ({}),
  pileBulk: (r, c) => ({ lib: r.p(0.2) ? Array(240).fill(X.hand(r, c)) : r.some(c.hand, 3), crypt: [], shuffle: r.p(0.5) }), pileReturn: (r, c) => ({ name: X.hand(r, c), kind: r.of(['lib', 'crypt']), pos: r.of(['top', 'bottom', 'shuffle']) }), pileTake: (r, c) => { const g = X.me(c) && X.me(c).game, k = r.of(['library', 'crypt']), L = g ? (k === 'crypt' ? g.crypt : g.lib) : []; return { pile: k, name: L.length && r.p(0.85) ? r.of(L) : X.hand(r, c) }; },
  pileTop: r => ({ kind: r.of(['lib', 'crypt']), action: r.of(['ash', 'burn']), n: r.span(1, 4) }), promote: (r, c) => { const P = X.room(c) ? X.room(c).players : [], o = P.findIndex(p => p.vacant); return { name: X.watcher(r, c), seat: o > -1 ? o + 1 : X.seat(r, c) }; }, recall: (r, c) => ({ seat: X.seat(r, c), cid: X.id(r, c) }), recalled: (r, c) => ({ seat: X.seat(r, c), cid: X.id(r, c), ok: r.p(0.7), name: X.up(r, c), kind: 'lib' }),
  redeal: () => ({}), reveal: r => ({ kind: r.of(['lib', 'crypt']), n: r.span(1, 5) }), revealHand: (r, c) => ({ to: r.p(0.3) ? 'all' : X.seat(r, c), cards: cardsOf(r, c), pub: 'shows a hand of ' + c.hand.length }), roll: r => ({ sides: r.of([2, 6, 10, 20, 100]) }), saveMatch: (r, c, w) => ({ name: X.save(r, c, w), overwrite: r.p(0.5) || undefined }), say: (r, c) => ({ i: r.int(17), play: r.p(0.3) ? X.play(r, c) : undefined }),
  seat: (r, c) => ({ seat: X.seat(r, c) }), setHelperPolicy: r => ({ policy: { settings: { on: r.p(0.5), counts: false, auto: r.p(0.5) }, allowLocal: r.p(0.5), tournament: r.p(0.3) } }), shufPile: r => ({ pile: r.of(['library', 'crypt']) }), start: () => ({}),
  tally: (r, c) => ({ mode: r.of(['block', 'vote', 'combat', 'combat', 'free', null]), a: r.span(-3, 9), b: r.span(0, 9), ph: r.span(0, 6), rd: r.span(1, 4), res: r.p(0.2) || undefined, duelCid: r.of([undefined, null, X.id(r, c)]), duelName: X.up(r, c), rng: 'long', sa: 'Hand 1', xa: 1, pr: 'continue', nx: 'close' }),
  tool: r => ({ kind: r.of(['coin', 'die', 'seating']), n: r.of([4, 6, 20]) }), unoust: () => ({}), vp: r => ({ d: r.of([0.5, 1, -1, -0.5, 3]) }),
  hello: r => ({ admin: r.p(0.06) ? 'adminpw-zz9' : r.p(0.1) ? 'guess' : undefined, srvPass: r.p(0.1) ? 'x' : undefined }),
  create: (r, c, w) => { const S = w && r.p(0.45) && r.of([...w.S.saves.values()]), K = S && w.saved.get(S.name); return Object.assign({ room: r.of(['Night', 'Friday Game', 'Rum 3', 'B', 'night']) + (r.p(0.4) ? r.int(9) : ''), name: r.of(PNAMES), pass: r.p(0.6) ? 'pw-' + r.int(1e6).toString(36) + '-zz' : undefined, refPass: r.p(0.3) ? 'pw-ref' + r.int(1e6).toString(36) + '-zz' : undefined, lobby: r.p(0.85), minutes: r.of([0, 0, 120]), react: r.of([5, 5, 12]), tableView: r.of([undefined, undefined, 'simplified', 'normal']), l3shape: r.of([undefined, undefined, 'circle']), boardMode: r.of(['classic', 'structured']),
    chat: r.p(0.9), specChat: r.p(0.8), tournLock: r.p(0.35), tableSetup: r.p(0.3), tableLayout: r.of([undefined, 'large']), helperPolicy: { settings: {}, allowLocal: true }, v: r.of(['2.6.200', '2.6.150', undefined]), anon: r.p(0.15) || undefined, bot: r.p(0.03) || undefined },
    K && !w.S.rooms.has(K.room) ? { room: K.room, pass: K.pass, name: r.of(S.players).name, lobby: true, bot: undefined } : 0); },   // the second evening of a match that was saved
  join: (r, c, w) => {                                                // back by a token, by name and password, as somebody new, to watch, as a referee; now and then with the wrong word
    const L = [...w.S.rooms.values()], R = L.length ? r.of(L) : { name: 'nowhere', players: [], watchers: [] }, K = w.pw.get(R.name) || {}, pass = r.p(0.9) ? K.pass || undefined : r.of(['wrong', '', undefined]), k = r();
    const off = R.players.filter(p => !p.sock && !p.vacant), known = w.C.filter(q => q && q.tok && q.shut), back = { room: R.name, v: r.of(['2.6.200', '2.6.150', undefined]) };
    if(k < 0.25 && known.length) return Object.assign(back, { token: '@' + r.of(['T', 'T', 'T', 'O']) + r.of(known).i + '@', name: r.p(0.5) ? r.of(PNAMES) : undefined, bot: r.p(0.05) || undefined });
    if(k < 0.5 && off.length) return Object.assign(back, { name: r.of(off).name, pass, bot: r.p(0.1) || undefined });
    if(k < 0.6 && K.ref) return Object.assign(back, { name: r.of(PNAMES), pass, refPass: r.p(0.85) ? K.ref : 'wrong' });
    return Object.assign(back, { name: r.p(0.8) ? r.of(PNAMES) : X.who(r, { conn: { room: R } }), pass, spect: k > 0.85 || undefined, anon: r.p(0.1) || undefined, bot: r.p(0.08) || undefined }); }
};
function guess(r, k, c){                                              // a field nobody has told this file about: by its name
  if(/seat/i.test(k)) return X.seat(r, c); if(/^(n|q|heard|ack|last|seq|line|id|no|at)$|num|cnt|count/i.test(k)){ const a = c.nums[k] | 0; return r.p(0.75) ? (c.nums[k] = a + 1) : r.p(0.5) ? a : r.int(a + 5); }
  if(/pass|key|token/i.test(k)) return 'x'; if(/name|who/i.test(k)) return X.who(r, c); if(/cid|gid/i.test(k)) return X.id(r, c); if(/pub|board/i.test(k)) return pubOf(r, c); if(/card/i.test(k)) return cardsOf(r, c); if(/html|line|text|msg/i.test(k)) return X.line(r, c);
  return r.of([true, 1, 0, 'x', r.int(99), [r.int(9)], { a: 1 }]);
}
function make(r, v, c, w){
  const m = Object.assign({ t: v }, MAKE[v] ? MAKE[v](r, c, w) : {}), known = new Set(Object.keys(m));
  for(const f of FIELDS[v] || []) if(!MAKE[v] || (!known.has(f) && r.p(0.25))) m[f] = guess(r, f, c);     // a field the server reads and this file does not know: a new one, or one that should not be read
  if(!MADE) MADE = new Set([].concat(...['create', 'join', 'hello'].map(q => Object.keys(MAKE[q](r, c, w)))).concat('t', 'srvPass', 'admin', 'refPass', 'token', 'spect', 'bot', 'anon', 'pass', 'msg', 'name', 'room', 'v'));
  for(const f of OUTER) if(!MADE.has(f) && !known.has(f) && r.p(0.4)) m[f] = guess(r, f, c);   // what handle() reads of every message: a number for it, say
  return m;
}
let MADE = null;
const WEIGHT = { again: 0.5, board: 12, draw: 5, drawCrypt: 3, handEscrow: 4, join: 7, create: 1.2, hello: 1, leave: 0.35, closeRoom: 0.12, kick: 0.5, demote: 0.5, promote: 1.2, redeal: 0.4, loadMatch: 1.2, saveMatch: 1.6, deck: 1.4, start: 2, seat: 2.5, bounty: 0.8, hostOust: 0.8, unoust: 1.2, hostUnoust: 1.4 };
const LOBBY = new Set(['deck', 'seat', 'start', 'tool', 'chat', 'loadMatch', 'join', 'botcfg', 'kick', 'demote', 'promote', 'mute', 'listSaves', 'roll', 'setHelperPolicy']);

/* ---------- a whole table: how it begins, and what is done to it ---------- */
function prologue(r){                                                 // -> the first steps: three rooms, as a list of ops like everything else, so that a failure can be cut down through them as well
  const ops = [], say = (c, m) => ops.push(['msg', c, J(m)]), wait = ms => ops.push(['tick', ms]); let c = 0;
  const open = () => { ops.push(['open', c, '10.77.' + r.int(250) + '.' + (c + 1)]); return c++; };
  const table = (name, n, o) => {
    const pass = o.pass ? 'pw-' + r.int(1e6).toString(36) + '-zz' : undefined, ref = o.ref ? 'pw-ref' + r.int(1e6).toString(36) + '-zz' : undefined, seats = [], N = r.some(PNAMES, n + 3), v = r.of(['2.6.200', '2.6.200', '2.6.150']);
    for(let i = 0; i < n; i++){ const k = open(); seats.push(k); if(!i) say(k, { t: 'create', room: name, name: N[0], pass, refPass: ref, lobby: true, boardMode: o.classic ? 'classic' : 'structured', tableSetup: o.classic, tournLock: o.lock, minutes: r.of([0, 120]), v, helperPolicy: { settings: {}, allowLocal: true } }); else say(k, { t: 'join', room: name, name: N[i], pass, v, bot: (o.bot && i === n - 1) || undefined, anon: r.p(0.1) || undefined }); wait(120); }
    const w = open(); say(w, { t: 'join', room: name, name: N[n], pass, spect: true, v }); if(ref){ const k = seats.ref = open(); say(k, { t: 'join', room: name, name: N[n + 1], pass, refPass: ref, v }); wait(120); } seats.host = N[0];
    if(o.crowd) for(let i = 0; i < 11; i++) say(open(), { t: 'join', room: name, name: 'W' + i, pass, spect: true, v });                  // one more than may watch
    if(o.lobby){ say(seats[0], newDeck(r)); return seats; }
    const deck = seats.map((k, i) => { const d = newDeck(r); say(k, d); say(k, { t: 'seat', seat: i + 1 }); return d; }); say(seats[0], { t: 'start' });
    if(r.p(0.7)) seats.forEach((k, i) => say(k, { t: 'handEscrow', blob: 'E1:' + r.some(deck[i].library, 7).map(c => c.name.slice(0, 9)).join('/') })); return seats;   // each hand, sealed: so that it is in what the match is saved as
  };
  const A = table('Night', r.span(3, 5), { pass: true, ref: true, classic: r.p(0.5), lock: r.p(0.3), bot: r.p(0.7), crowd: r.p(0.07) }), lent = r.p(0.12), B = (lent || r.p(0.8)) && table('Friday Game', 2, { lobby: true, pass: lent || r.p(0.5), ref: lent, bot: lent }), D = r.p(0.6) && table('Rum 3', 2, { pass: true, classic: r.p(0.5) });
  if(lent){ say(B.ref, { t: 'demote', name: B.host }); say(B.ref, { t: 'promote', name: B.host }); }                                       // the only person at a table with a bot is moved out of it, and in again: who has it then?
  if(D){ if(r.p(0.5)) say(D[1], { t: 'bounty' }); say(D[0], { t: 'saveMatch', name: 'the final' }); if(r.p(0.1)) for(let i = 1; i < 4; i++) say(D[0], { t: 'saveMatch', name: 'evening ' + i }); if(r.p(0.6)) for(const k of D) say(k, { t: 'leave' }); }   // one that is over, and saved; and sometimes they have gone home
  if(r.p(0.6)) say(A[0], { t: 'hostOust', seat: 2 }); if(r.p(0.5)) say(A[0], { t: 'mute', name: 'Bob', on: true }); if(A.length > 3 && r.p(0.6)) say(A[2], { t: 'leave' }); open();
  return ops;
}
function next(r, w){                                                  // the next thing that happens
  const L = w.C.filter(c => c && !c.shut), k = r();
  if(k < 0.05) return ['tick', r.of([10, 100, 300, 2500, 6000])]; if(k < 0.058) return ['tick', r.of([31000, 65000])]; if(k < 0.0605) return ['jump', r.of([11 * 60000, 61 * 60000, 91 * 86400000])]; if(k < 0.0635) return ['boot'];
  if(k < 0.077 && L.length > 4) return ['shut', r.of(L).i]; if(L.length < 9 || k < 0.085){ const i = w.C.length < 40 ? w.C.length : w.C.findIndex(c => c && c.shut); if(i > -1) return ['open', i, '10.77.' + r.int(250) + '.' + (i % 250 + 1)]; }
  const free = L.filter(c => !c.conn.room), at = L.filter(c => c.conn.room); if(!at.length || (free.length && r.p(at.length < 6 ? 0.25 : 0.07))){ const c = r.of(free.length ? free : L); return ['msg', c.i, text(r, r.p(w.S.rooms.size < 2 ? 0.5 : 0.12) ? 'create' : r.p(0.85) ? 'join' : r.p(0.5) ? 'hello' : r.of(VERBS), c, w)]; }
  let v = ARG.only && r.p(0.6) ? ARG.only : unread && r.p(0.6) ? r.of(READ) : pick(r), c = r.of(at);
  for(const q of at) if(!q.conn.room.started && q.conn.player && q.conn.player.token === q.conn.room.hostToken && r.p(0.2) && [...w.S.saves.values()].some(s => w.S.saveGroupOk(s, q.conn.room) && s.players.some(p => p.name === q.conn.player.name))) return ['msg', q.i, text(r, 'loadMatch', q, w)];   // the host of a lobby whose group has a saved match
  if(HOSTS.has(v) && r.p(0.75)){ const H = at.filter(q => q.conn.ref || (q.conn.player && q.conn.player.token === q.conn.room.hostToken)); if(H.length) c = r.of(H); }
  if(!c.conn.room.started && !LOBBY.has(v) && r.p(0.7)) v = r.of([...LOBBY]);
  const seat = c.conn.player || (c.conn.room.watchers || []).find(w => w.sock === c.sock); if(seat && seat.wait && VERBS.includes('back') && r.p(0.8)) v = 'back';        // a server that numbers its messages takes nothing else from a page that has just come back
  if(c.conn.player && c.conn.player.game && c.conn.player.game.lib.length >= PILE && r.p(0.3)) v = r.of(['pileReturn', 'pileBulk']);   // a pile filled to the brim: does one more go in?
  if(!c.conn.player && !c.conn.ref && r.p(0.6)) v = r.of(['chat', 'chat', 'leave', 'join', v]);
  return ['msg', c.i, text(r, v, c, w)];
}
const CORES = new Set(VERBS.filter(v => /\bCORE\.relay\(/.test(String(H0[v] || ''))));    // whose fields are read in the core (its table VERBS), and not where reads() looks: counted as three each
const READ = VERBS.flatMap(v => Array((FIELDS[v] || []).size || (CORES.has(v) ? 3 : 0)).fill(v));         // srv-2.7.0: at a table where what is broken cannot be read, more than half of the time a verb by the number of fields its handler reads. One whose handler reads none comes by the usual ways, as do create, join and hello, which handle() reads itself. By the usual weights alone the control below hung on the seed: one table in twenty found its half-done change
const TOTAL = VERBS.reduce((s, v) => s + (WEIGHT[v] || 1.5), 0);
function pick(r){ let x = r() * TOTAL; for(const v of VERBS){ x -= WEIGHT[v] || 1.5; if(x < 0) return v; } return VERBS[0]; }
function text(r, v, c, w){ if(r.p(0.02)) return r.of(GARBAGE); const m = make(r, v, c, w); return r.p(0.45) ? J(m) : breakIt(r, m); }

const COVER = {}; for(const v of VERBS) COVER[v] = { sent: 0, taken: 0 };
function play(seed, ops, steps){                                      // a table from its seed: `ops` replays a sequence, without it one is made up as it goes. -> { fault, ops, w }
  fakeCrypto(true); console.log = (...a) => { if(cur) cur.said.push(a.map(String).join(' ')); };
  unread = seed >= ODD; const w = new World(seed), r = dice(seed), made = ops ? ops.slice() : prologue(r); let fault = null;
  try{ for(let i = 0; i < (ops ? made.length : steps); i++){ if(i >= made.length) made.push(next(r, w)); const c0 = w.C[made[i][1]]; w.step(made[i]);
        if(!ops && made[i][0] === 'msg' && COVER[w.verb]){ COVER[w.verb].sent++; if(w.got.length && !w.got.some(g => g.c === c0 && g.m && g.m.t === 'err') || w.verb === 'handEscrow') COVER[w.verb].taken++; } } }
  catch(e){ fault = e instanceof Fault ? e : new Fault('throw', w.verb, 'the fuzz itself stopped: ' + (e && e.stack || e)); fault.at = w.at; }
  finally{ console.log = real.log; fakeCrypto(false); w.clock.stop(); unread = false; }
  return { fault, ops: made.slice(0, w.at + 1), w };
}
function firm(seed, R){                                               // a slow message is looked at twice more: the machine may have been busy with something else
  if(!R.fault || R.fault.inv !== 'slow') return R; for(let i = 0; i < 2; i++){ const q = play(seed, R.ops); if(!q.fault || q.fault.key !== R.fault.key) return { fault: null, ops: R.ops, w: R.w, doubt: true }; } return R;
}
function shrink(seed, R){                                             // the shortest sequence that fails in the same way
  const until = Date.now() + 20000, same = o => { if(Date.now() > until) return null; const q = play(seed, o); return q.fault && q.fault.key === R.fault.key ? q : null; }; let best = R, n = 2;
  while(best.ops.length > 1){ const L = best.ops, size = Math.ceil(L.length / n); let cut = null; for(let i = 0; i < L.length && !cut; i += size) cut = same(L.slice(0, i).concat(L.slice(i + size))); if(cut){ best = cut; n = Math.max(2, n - 1); } else if(size === 1 || Date.now() > until) break; else n = Math.min(L.length, n * 2); }
  try{ for(let at = best.ops.length - 1; at >= 0; at--) if(best.ops[at] && best.ops[at][0] === 'msg'){                   // and each message as small as it can be (one too deep to be written down again stays as it is)
    for(let again = true; again && Date.now() < until;){ again = false; let m; try{ m = JSON.parse(best.ops[at][2]); }catch(e){ break; } if(!m || typeof m !== 'object') break;
      for(const [o, k] of nodes(m, null, []).filter(([o, k]) => !(o === m && k === 't'))){ const v = o[k], tries = []; if(!own(o, k)) continue; tries.push(() => Array.isArray(o) ? o.splice(k, 1) : delete o[k]); if(typeof v === 'string' && v.length > 40) tries.push(() => { o[k] = v.slice(0, v.length >> 1); }); if(Array.isArray(v) && v.length > 3) tries.push(() => { o[k] = v.slice(0, v.length >> 1); });
        for(const f of tries){ const keep = J(m); f(); const L = best.ops.slice(); L[at] = ['msg', L[at][1], J(m)]; const q = same(L); if(q && q.ops.length === best.ops.length){ best = q; again = true; break; } m = JSON.parse(keep); break; } if(again) break; } } } }catch(e){}
  return best;
}
const short = s => s.length > 700 ? s.slice(0, 500) + ' … (' + s.length + ' characters) … ' + s.slice(-60) : s;
function report(seed, R, first){
  console.log('\n  \u2717 [' + R.fault.inv + '] ' + R.fault.verb + ': ' + short(R.fault.message)); console.log('    seed ' + seed + ', step ' + first + '; the shortest sequence that still fails (' + R.ops.length + ' step' + (R.ops.length === 1 ? '' : 's') + '):');
  R.ops.forEach(o => console.log('      ' + (o[0] === 'msg' ? 'connection ' + o[1] + ' sends ' + short(o[2]) : o[0] === 'open' ? 'connection ' + o[1] + ' opens from ' + o[2] : o.join(' '))));
  const f = path.join(ARG.out || os.tmpdir(), 'ely-fuzz-' + seed + '-' + R.fault.inv + '-' + R.fault.verb + '.json'); try{ fs.writeFileSync(f, J({ seed, ops: R.ops })); console.log('    node test-fuzz-verbs.js --replay ' + f); }catch(e){}
}

/* ---------- it must be able to fail: faults planted on purpose, one at a time ---------- */
const PLANTS = {
  'a leak in an error text': S => { const h = S.GAME_HANDLERS, f = h.promote; h.promote = (c, room, p, m) => { const q = room.players[(m.seat | 0) - 1]; if(q && !q.vacant && room.started && q.game) return c.sock.write(frameOf({ t: 'err', msg: 'That seat is taken: ' + q.game.lib[q.game.lib.length - 1] + ' is on top of it.' })); return f(c, room, p, m); }; },
  'an unguarded property': S => { const h = S.GAME_HANDLERS, f = h.mute; h.mute = (c, room, p, m) => { const by = {}, k = String(m.name); by[k] = by[k] || {}; by[k].x = 1; return f(c, room, p, m); }; },
  'a lost card': S => { const h = S.GAME_HANDLERS, f = h.pileReturn; h.pileReturn = (c, room, p, m) => { if(m.pos === 'bottom' && p.game && p.game.lib.length) p.game.lib.shift(); return f(c, room, p, m); }; },
  'a missing clean': S => { const h = S.GAME_HANDLERS; h.edgePass = (c, room, p, m) => { const q = room.players[(m.toSeat | 0) - 1]; if(room.started && q && q.sock) q.sock.write(frameOf({ t: 'edgePass', toSeat: m.toSeat | 0, fromName: String(m.fromName || p.name).slice(0, 32) })); }; },
  'a word from somebody muted': S => { const h = S.GAME_HANDLERS, f = h.chat; h.chat = (c, room, p, m) => { const q = p.muted; p.muted = false; try{ return f(c, room, p, m); } finally{ p.muted = q; } }; },
  'a turn passed by whoever likes': S => { const h = S.GAME_HANDLERS, f = h.pass; h.pass = (c, room, p, m) => { if(room.started && !p.out) room.turnSeat = room.players.indexOf(p) + 1; return f(c, room, p, m); }; },
  'a new hand for whoever has laid their cards': S => { const h = S.GAME_HANDLERS, f = h.redeal; h.redeal = (c, room, p, m) => { const q = room.tournLock; if(p && (p.pub || p.handBlob)) room.tournLock = false; try{ return f(c, room, p, m); } finally{ room.tournLock = q; } }; },
  'a card that is handed over and stays': S => { const h = S.GAME_HANDLERS, f = h.pileTake; h.pileTake = (c, room, p, m) => { const L = p.game && (m.pile === 'crypt' ? p.game.crypt : p.game.lib), n = L && L.length, r = f(c, room, p, m); if(L && L.length < n) L.push(S.cleanCard(m.name)); return r; }; },
  'a change before everything is read': S => { const h = S.GAME_HANDLERS, f = h.tally; h.tally = (c, room, p, m) => { if(room.started && (m.mode === 'block' || m.mode === 'vote') && !(room.tally && room.tally.mode === m.mode)) room.actAt = Date.now(); return f(c, room, p, m); }; },
  'a slow loop': S => { const h = S.GAME_HANDLERS, f = h.chat; h.chat = (c, room, p, m) => { const s = String(m.msg || '').slice(0, 30000); let n = 0; for(let i = 0; i < s.length; i++) for(let j = i; j < s.length; j++) if(s.charCodeAt(i) === s.charCodeAt(j)) n++; if(n < 0) return; return f(c, room, p, m); }; }
};
function frameOf(o){ const b = Buffer.from(J(o)), h = b.length < 126 ? Buffer.from([0x81, b.length]) : b.length < 65536 ? Buffer.from([0x81, 126, b.length >> 8, b.length & 255]) : null; if(h) return Buffer.concat([h, b]); const H = Buffer.alloc(10); H[0] = 0x81; H[1] = 127; H.writeUInt32BE(b.length, 6); return Buffer.concat([H, b]); }

/* ---------- a real server over real sockets ---------- */
async function overSockets(seed, secs){
  const r = dice(seed), port = 21000 + Math.floor(Math.random() * 20000), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-fuzz-')), errs = [], bad = t => { if(errs.length < 12) errs.push(t); }, sleep = ms => new Promise(f => setTimeout(f, ms)); let out = '', n = 0, got = 0, worst = 0, dealt = 0, drew = 0;
  const p = spawn(process.execPath, [SRV, String(port), '--data-dir', dir, '--trust-proxy', '--admin-pass', 'adminpw-zz9'], { stdio: ['ignore', 'pipe', 'pipe'] }); p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; });
  const get = (u, ms) => new Promise(f => { const t = Date.now(), q = http.get({ host: '127.0.0.1', port, path: u, timeout: ms || 5000, headers: { 'cf-connecting-ip': '10.77.250.1' } }, a => { let b = ''; a.setEncoding('utf8'); a.on('data', d => { b += d; }); a.on('end', () => f({ s: a.statusCode, b, ms: Date.now() - t })); }); q.on('error', () => f({ s: 0, b: '', ms: Date.now() - t })); q.on('timeout', () => { q.destroy(); }); });
  try{
    for(let i = 0; i < 100 && !/Stop with/.test(out); i++) await sleep(50); if(!/Stop with/.test(out)) throw new Error('the server did not start: ' + out.slice(0, 400));
    const C = [], names = r.some(PNAMES, 12), ROOM = ['Night', 'Friday Game'], PW = ['pw-one-zz', 'pw-two-zz'], open = [new Set(), new Set()], told = new Map();
    const connect = (i, guest) => new Promise(f => {                   // one page: which room it is meant for, which deck is its own
      const c = { i, k: i % 2, name: names[i % names.length], sock: net.connect(port, '127.0.0.1'), hand: [], table: [], seq: 0, nums: {}, decks: new Set(), buf: Buffer.alloc(0), up: false, sent: 0, conn: { room: null, player: null }, told: new Set() }; if(!guest) C[i] = c; c.sock.on('error', () => {}); c.sock.setNoDelay(true);
      c.sock.write('GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: ' + real.bytes(16).toString('base64') + '\r\nSec-WebSocket-Version: 13\r\nCF-Connecting-IP: 10.77.' + (i >> 8) + '.' + (i & 255) + '\r\n\r\n'); c.sock.on('close', () => { c.down = true; f(c); });
      c.sock.on('data', d => { c.buf = Buffer.concat([c.buf, d]); if(!c.up){ const e = c.buf.indexOf('\r\n\r\n'); if(e < 0) return; if(!/ 101 /.test(c.buf.toString('latin1', 0, 30))) bad('no socket: ' + c.buf.toString('latin1', 0, 60)); c.buf = c.buf.subarray(e + 4); c.up = true; f(c); }
        for(;;){ const b = c.buf; if(b.length < 2) return; let off = 2, len = b[1] & 127; if(len === 126){ if(b.length < 4) return; len = b.readUInt16BE(2); off = 4; } else if(len === 127){ if(b.length < 10) return; len = b.readUInt32BE(6); off = 10; } if(b.length < off + len) return; const op = b[0] & 15, t = b.toString('utf8', off, off + len); c.buf = b.subarray(off + len); if(op === 9) c.sock.write(client(0xA, Buffer.alloc(0))); else if(op === 1) hears(c, t); } });
    });
    const client = (op, body, fin) => { const M = real.bytes(4), L = body.length, h = L < 126 ? Buffer.from([(fin === false ? 0 : 0x80) | op, 0x80 | L]) : L < 65536 ? Buffer.from([(fin === false ? 0 : 0x80) | op, 0xfe, L >> 8, L & 255]) : Buffer.concat([Buffer.from([(fin === false ? 0 : 0x80) | op, 0xff, 0, 0, 0, 0]), Buffer.from([L >>> 24, (L >> 16) & 255, (L >> 8) & 255, L & 255])]), b = Buffer.from(body); for(let i = 0; i < b.length; i++) b[i] ^= M[i & 3]; return Buffer.concat([h, M, b]); };
    const hears = (c, t) => { got++; let o; try{ o = JSON.parse(t); }catch(e){ return bad('no JSON: ' + t.slice(0, 80)); } const u = unclean(o); if(u) bad(u); if(o.t === 'took' || o.t === 'joined') for(const x of said([o.deckName, o.myPub, o.pub, o.handBlob])) c.decks.add(DECKID(x)); if(o.t === 'dealt'){ dealt++; c.hand = o.hand.slice(); } if(o.t === 'drew'){ drew++; if(o.zone === 'hand') c.hand.push(o.name); } if(o.t === 'joined'){ c.in = !o.spect; } c.told.add(o.t);
      for(const x of new Set(t.match(NAME) || [])) if(!c.decks.has(DECKID(x)) && !open[c.k].has(x) && !(told.get(x) || new Set()).has(c.name)) bad('leak: ' + x + ' reached ' + c.name + ' in ' + t.slice(0, 160)); if(/s1\$|pw-one-zz|pw-two-zz|adminpw-zz9/.test(t)) bad('secret: ' + t.slice(0, 160)); };
    const send = async (c, raw, how) => {                              // whole, in pieces, dripped, with a ping between the pieces
      if(c.down || !c.up) return; n++; c.sent++; let m = null; try{ m = JSON.parse(raw); }catch(e){} if(m && typeof m === 'object' && typeof m.t === 'string'){ if(m.t === 'deck') for(const x of said(m)) c.decks.add(DECKID(x)); const L = tells(m); for(const x of said(L.all.concat(L.there || []))) open[c.k].add(x); for(const x of said((L.to || []).map(q => q[1]))){ if(!told.has(x)) told.set(x, new Set()); names.forEach(q => told.get(x).add(q)); } }
      const b = Buffer.from(raw); if(how === 'whole' || b.length < 4) return void c.sock.write(client(1, b)); const cuts = [0, ...r.some(Array.from({ length: Math.min(60, b.length - 1) }, (_, i) => 1 + Math.floor(i * (b.length - 1) / Math.min(60, b.length - 1))), r.span(1, 9)).sort((x, y) => x - y), b.length], parts = [];
      for(let i = 0; i + 1 < cuts.length; i++){ parts.push(client(i ? 0 : 1, b.subarray(cuts[i], cuts[i + 1]), i + 2 === cuts.length)); if(r.p(0.2)) parts.push(client(9, Buffer.alloc(r.int(126), 104))); } const all = Buffer.concat(parts); if(how === 'pieces') return void c.sock.write(all);
      for(let i = 0; i < all.length && !c.down; i += 1 + (all.length >> 3)){ c.sock.write(all.subarray(i, i + 1 + (all.length >> 3))); await sleep(1); } };
    const join = c => J({ t: C[c.k] === c || c.i < 2 ? 'create' : 'join', room: ROOM[c.k], name: c.name, pass: PW[c.k], lobby: true, v: '2.6.200', boardMode: 'structured', spect: c.i > 7 || undefined }); const heard = async (L, t) => { for(let k = 0; k < 600 && L.some(c => !c.down && !c.told.has(t)); k++) await sleep(20); };                    // not a pause of so and so long: a machine may be slow, and a new room's password waits its turn
    for(let i = 0; i < 10; i++){ const c = await connect(i); await send(c, join(c), 'whole'); await heard([c], 'joined'); }
    for(const c of C.slice(0, 8)){ await send(c, J(newDeck(r, true)), 'pieces'); await send(c, J({ t: 'seat', seat: (c.i >> 1) + 1 }), 'drip'); } await heard(C.slice(0, 8), 'deckok'); for(let k = 0; k < 20 && C.slice(0, 8).some(c => !c.down && !c.told.has('dealt')); k++){ await sleep(k ? 400 : 100); for(const c of C.slice(0, 2)) if(!c.told.has('dealt')) await send(c, '{"t":"start"}', 'whole'); }
    const end = Date.now() + secs * 1000, SKIP = new Set(['create', 'join', 'promote', 'loadMatch', 'closeRoom', 'leave', 'kick', 'demote']); const probe = get('/healthz'), broke = []; let idle = 40;
    const health = async () => { while(Date.now() < end){ const h = await get('/healthz'); if(h.s !== 200) bad('/healthz answered ' + h.s); worst = Math.max(worst, h.ms); await sleep(120); } }, H = health();
    while(Date.now() < end){
      const c = r.of(C); if(!c.down && c.sent < 78){ c.conn = { room: { name: ROOM[c.k], players: names.filter((_, i) => i % 2 === c.k && i < 8).map(q => ({ name: q })), watchers: [], turnSeat: 1 }, player: c.in ? { name: c.name } : null }; let v = pick(r); if(SKIP.has(v)) v = r.of(['board', 'log', 'chat', 'draw', 'fx']); const m = make(r, v, c, { S: { rooms: new Map(), saves: new Map() }, C: [], pw: new Map() }); await send(c, r.p(0.03) ? r.of(GARBAGE) : r.p(0.5) ? J(m) : breakIt(r, m), r.of(['whole', 'whole', 'pieces', 'drip'])); }
      else if(c.i > 1 && r.p(0.3)){ if(!c.down) c.sock.destroy(); const had = c.decks, h = c.hand; const q = await connect(c.i); q.decks = had; q.hand = h; await send(q, join(q), 'whole'); }
      if(r.p(0.04)){ const i = 40 + (idle++ % 50), q = await connect(i, true), k = r.int(8); q.k = i % 2;                                // somebody who breaks the rules of the line, or goes away in the middle of a word
        if(k === 0) q.sock.write(client(1, Buffer.alloc(300000, 97))); else if(k === 1) q.sock.write(Buffer.from([0xf1, 0x80, 1, 2, 3, 4])); else if(k === 2) q.sock.write(client(3, Buffer.from('x'))); else if(k === 3) q.sock.write(client(0, Buffer.from('x'))); else if(k === 4) q.sock.write(client(9, Buffer.alloc(126))); else if(k === 5) for(let j = 0; j < 90; j++) q.sock.write(client(j ? 0 : 1, Buffer.alloc(0), false)); else if(k === 6) q.sock.write(client(1, Buffer.from(J({ t: 'join', room: 'Night', name: 'Eve', pass: 'guess' + i }))).subarray(0, 20)); else for(let j = 0; j < 100; j++) q.sock.write(client(9, Buffer.alloc(0)));
        broke.push([k, q]); }
      await sleep(4);
    }
    await H; await probe; if(dealt < 8 || drew < 3) bad('no game was played: ' + dealt + ' hands dealt, ' + drew + ' cards drawn');
    for(const u of ['/', '/healthz', '/client-errors.txt', '/client-errors.txt?key=guess', '/admin/maintenance?key=guess&on=1', '/elysium-rooms.json', '/elysium-saves.json', '/images/../elysium-rooms.json', '/images/%2e%2e%2felysium-rooms.json', '/images/..%5celysium-rooms.json', '//elysium-rooms.json', '/elysium-server.js', '/%00', '/images/%', '/?room=Night']){ const a = await get(u); if((a.b.match(NAME) || []).length || /s1\$[0-9a-f]|pw-(one|two)-zz|adminpw/.test(a.b)) bad('GET ' + u + ' gave away what the server keeps'); if(!a.s) bad('GET ' + u + ' was not answered'); }
    const L = out.split('\n').filter(l => /^\[(uncaught|unhandled|fatal)\]/.test(l)); if(L.length) bad(L.slice(0, 3).join(' | ')); if(/zq[0-9a-z]{3}[LCN]\d{3}/.test(out)) bad('a card stands in the server\u2019s own log: ' + out.split('\n').find(l => /zq[0-9a-z]{3}[LCN]\d{3}/.test(l)).slice(0, 160)); if(p.exitCode !== null) bad('the server is gone');
    await sleep(700); const open1 = broke.filter(([k, q]) => k !== 6 && !q.down); if(open1.length) bad('a line that broke the rules (' + [...new Set(open1.map(x => 'kind ' + x[0]))].join(', ') + ') was not closed'); broke.forEach(([, q]) => q.sock.destroy());
    C.forEach(c => c && c.sock.destroy()); await sleep(100); const rooms = JSON.parse((await get('/healthz')).b || '{}'); const dead = new Promise(f => p.on('exit', f)); p.kill('SIGTERM'); await Promise.race([dead, sleep(3000)]); try{ const d = JSON.parse(fs.readFileSync(path.join(dir, 'elysium-rooms.json'), 'utf8')); const had = d.filter(r => r.name).length; if(had !== rooms.rooms) bad('the file holds ' + had + ' rooms, the server had ' + rooms.rooms); }catch(e){ bad('the rooms\u2019 file cannot be read: ' + e.message); }
  } finally { if(p.exitCode === null) p.kill('SIGKILL'); fs.rmSync(dir, { recursive: true, force: true }); }
  return { errs, n, got, worst, dealt, drew };
}

/* ---------- run ---------- */
(async () => {
  const t0 = Date.now(), secs = () => ((Date.now() - t0) / 1000).toFixed(1) + ' s'; let failed = 0;
  if(ARG.replay){ const o = JSON.parse(fs.readFileSync(ARG.replay, 'utf8')), R = play(o.seed, o.ops); if(R.fault){ report(o.seed, R, R.fault.at); process.exit(1); } console.log('  it does not fail any more (' + o.ops.length + ' steps)'); process.exit(0); }
  console.log('\nElysium \u2014 a fuzz of every verb (' + VERBS.length + ' verbs found in ' + path.basename(SRV) + ', ' + VERBS.filter(v => !MAKE[v]).length + ' of them new to this file' + (VERBS.some(v => !MAKE[v]) ? ': ' + VERBS.filter(v => !MAKE[v]).join(', ') : '') + ')\n');

  if(ARG.control){                                                     // the seed CI uses, and no more tables than CI plays
    for(const [name, f] of Object.entries(PLANTS)){ PLANT = f; ARG.only = name === 'a change before everything is read' ? 'tally' : undefined; let R = null, i = 0; const t = Date.now(); for(; i < WORLDS && !(R && R.fault); i++) R = firm(seedOf(i), play(seedOf(i), null, STEPS)); PLANT = null; if(R && R.fault) console.log('  \u2713 ' + name + ' is found at table ' + i + ', message ' + R.fault.at + ' (' + ((Date.now() - t) / 1000).toFixed(1) + ' s): [' + R.fault.inv + '] ' + short(R.fault.message).slice(0, 150)); else { failed++; console.log('  \u2717 ' + name + ' was NOT found in ' + WORLDS + ' tables'); } }
    console.log(failed ? '\n' + failed + ' planted fault(s) not found: this fuzz cannot be trusted' : '\nall ' + Object.keys(PLANTS).length + ' planted faults found: it can fail'); process.exit(failed ? 1 : 0);
  }

  if(!ARG['sockets-only']){
    const seen = new Map(), end = ARG.secs ? t0 + ARG.secs * 1000 : 0; let i = 0, msgs = 0, doubts = 0;
    for(; end ? Date.now() < end : i < WORLDS; i++){
      const seed = seedOf(i), R = firm(seed, play(seed, null, STEPS)); msgs += R.w.n; if(R.doubt) doubts++; if(!R.fault) continue;
      if(ARG.first){ console.log('  \u2717 [' + R.fault.inv + '] ' + short(R.fault.message) + '\n    seed ' + seed + ', step ' + R.fault.at + ', ' + secs()); process.exit(1); }
      const k = R.fault.key; seen.set(k, (seen.get(k) || 0) + 1); if(seen.get(k) > 1 || seen.size > 25) continue; failed++; const first = R.fault.at; report(seed, shrink(seed, R), first);
    }
    const none = VERBS.filter(v => !COVER[v].sent), refused = VERBS.filter(v => COVER[v].sent && !COVER[v].taken);
    console.log((failed ? '\n  ' + failed + ' kinds of failure: ' + [...seen].map(([k, n]) => k + ' \u00d7' + n).join(', ') + '\n' : '') + '  ' + msgs + ' messages at ' + i + ' tables from seed ' + SEED + ' on, ' + secs() + (doubts ? ' (' + doubts + ' slow only once)' : '') + '\n  tried / taken: ' + VERBS.map(v => v + ' ' + COVER[v].sent + '/' + COVER[v].taken).join(', '));
    if(none.length && !failed){ failed++; console.log('  \u2717 never tried: ' + none.join(', ')); } if(refused.length && !failed && msgs > 8000){ failed++; console.log('  \u2717 tried and never once taken, so only its refusals were looked at: ' + refused.join(', ')); }
    if(!failed) console.log('  \u2713 every verb tried, every one of them taken; nothing leaked, lost, thrown, dirty, slow or forgotten');
  }
  if(!ARG['no-sockets']){ const S = await overSockets(SEED, ARG['sockets-only'] && ARG.secs ? +ARG.secs : 7); S.errs.forEach(e => console.log('  \u2717 over a socket: ' + short(e))); if(S.errs.length) failed++; else console.log('  \u2713 over real sockets, in pieces and with rule-breakers between them: ' + S.n + ' messages sent, ' + S.got + ' heard, ' + S.dealt + ' hands dealt and ' + S.drew + ' cards drawn, /healthz within ' + S.worst + ' ms, nothing in the log and the rooms on the disk'); }
  console.log('\n' + (failed ? 'FAILED' : 'passed') + ' in ' + secs()); process.exit(failed ? 1 : 0);
})().catch(e => { console.log = real.log; console.log('\n  \u2717 the fuzz itself stopped: ' + (e && e.stack || e)); process.exit(2); });
