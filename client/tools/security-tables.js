#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — the tables of the security map that can be read out of the code (client v2.6.200)
   ------------------------------------------------------------
   docs/elysium-security-map.md is written by hand but for three tables: every verb with who may send it, what cleans it and who gets the
   answer; the limits; the places where a string becomes HTML. This writes them, from the server and the page as they are. A verb's row says
   what the handler's own code says: it calls hostOrRef(), it returns when the game has (not) started, it calls cleanName() -- not whether that
   is enough. NOTES holds the few words that no code says.

   Run:  node tools/security-tables.js              print them
         node tools/security-tables.js --write      put them into the map, between their marks
         node tools/security-tables.js --check      1 when the map holds other ones
   ============================================================ */
const fs = require('fs'), path = require('path'), G = require('../html-gate.js'), HERE = path.resolve(__dirname, '..');
const SERVER = path.join(HERE, 'elysium-server.js'), CLIENT = path.join(HERE, 'elysium-vtes-bord.html'), MAP = path.join(HERE, 'docs', 'elysium-security-map.md');
const src = fs.readFileSync(SERVER, 'utf8').replace(/^#!/, '//'), T = G.words(src).T, root = G.sentences(T);
const plain = n => T.filter(t => t.s >= n.s && t.e <= n.e && t.t !== 'eof').map(t => src.slice(t.s, t.e)).join(' ').replace(/ ?([^\w$]) ?/g, '$1');      // without its comments and blanks
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), text = n => src.slice(n.s, n.e).replace(/\s+/g, ' ');
const kids = (n, f) => { for(const k of Object.keys(n)){ if(k === 'up' || k === 'to' || k === 'scope') continue; const v = n[k]; if(Array.isArray(v)){ for(const x of v) if(x && x.type) f(x); } else if(v && v.type) f(v); } };
const every = (n, f) => { f(n); kids(n, x => every(x, f)); };
const calls = (n, name) => { const L = []; every(n, x => { if(x.type === 'Call' && x.f.type === 'Id' && x.f.name === name) L.push(x); }); return L; };

/* what a cleaning function of the server leaves of a value */
const CLEAN = { cleanName: 'name', cleanCard: 'card text', cleanId: 'id', cidIn: 'id', cleanSym: 'symbol', sanHtml: 'log HTML', sanitizePub: 'board', expandDeck: 'deck', fxCard: 'card', xy: 'place', tallyCombat: 'counters', cleanHelperPolicy: 'policy', botcfgMerge: 'tempo' };
/* what goes out: every bcast(), wsSend(), tellAll() and tell() a handler reaches, through the server's own helpers too. `me`: what a name in this function stands for, the one who sent the message or somebody else */
const DECL = new Map(root.L.filter(x => x.type === 'Fn' && x.decl).map(x => [x.name, x])), returned = f => { const L = []; every(f.body, x => { if(x.type === 'Return' && x.a) L.push(x.a); }); return L; };
const WHOLE = { joinReply: 'joined', watchReply: 'joined' };            // the answer to a join: with everything that stands on the table
const NEVER = { leave: 'err' }, GONE = new Set(['leave']);             // the leaver's line has been let go of before anybody is told: nothing is said on it, and "all" are the others
const bool = (n, me) => n.type === 'Id' ? { true: true, false: false }[own(me, n.name) ? me[n.name] : n.name] : n.type === 'Log' && n.op === '&&' ? (bool(n.a, me) === false || bool(n.b, me) === false ? false : bool(n.a, me) && bool(n.b, me) ? true : undefined) : undefined;
function walk(n, me, f){                                               // every part of a function that can be reached, when it was called with a plain true or false
  if(n.type !== 'If') return void (f(n, me), kids(n, x => walk(x, me, f))); const v = bool(n.t, me); walk(n.t, me, f); if(v !== false) walk(n.a, me, f);
  if(n.b && v !== true) walk(n.b, n.t.type === 'Log' && n.t.op === '&&' && bool(n.t.a, me) && n.t.b.type === 'Id' ? Object.assign({}, me, { [n.t.b.name]: 'false' }) : me, f);
}
function kinds(n, f){                                                  // the word a message begins with: { t:'x' }, Object.assign({ t:'x' }, ...), either arm of a ?:, a name that stands for one of these, or a function of the server that makes one
  if(!n) return []; if(n.type === 'Cond') return kinds(n.a, f).concat(kinds(n.b, f));
  if(n.type === 'Obj'){ const at = k => (n.L.find(p => p.type === 'Prop' && p.key === k && p.v && p.v.type === 'Str') || { v: {} }).v.v; return at('t') ? [at('t') + (at('code') ? ' ' + at('code') : '')] : []; }
  if(n.type === 'Call' && n.f.type === 'Id' && n.f.name === 'lineTo') return kinds(n.L[1], f);                                     // srv-2.7.3: adds which event the message is as new as
  if(n.type === 'Call') return n.f.type === 'Id' && DECL.has(n.f.name) ? [].concat(...returned(DECL.get(n.f.name)).map(x => kinds(x, DECL.get(n.f.name)))) : [].concat(...n.L.map(x => kinds(x, f)));
  if(n.type !== 'Id') return []; const L = []; every(f.body, x => { if(x.type === 'Dec' && x.l.type === 'Id' && x.l.name === n.name) L.push(...kinds(x.r, f)); }); return L;
}
function goesOut(f, me, out, way){
  if(way.includes(f)) return; const each = {}; every(f.body, n => { const q = n.type === 'Call' && n.f.type === 'Mem' && n.f.p === 'forEach' && n.L[0] && n.L[0].params && n.L[0].params[0], L = q && text(n.f.o); if(q && /room\.(players|watchers)\b/.test(L)) each[q.name] = /watchers/.test(L) ? 'the watchers' : / !== p\b/.test(text(n.L[0].body)) ? 'the others' : 'each seat'; });
  const stands = (x, you) => { const t = text(x).replace(/\.sock$/, ''); return own(you, t) ? you[t] : /^(true|false)$/.test(t) ? t : own(each, t) ? each[t] : t === 'w' ? 'one watcher' : 'one seat'; };
  walk(f.body, me, (n, you) => { if(n.type !== 'Call' || n.f.type !== 'Id') return; const name = n.f.name, g = DECL.get(name), say = (t, to) => { if(!/^err\b/.test(t) || to !== 'sender') out.add('`' + t + '` \u2192 ' + (t === 'roomList' ? 'who looks for a table' : to)); };
    if(name === 'bcast') kinds(n.L[1], f).forEach(t => say(t, n.L[2] ? 'the others' : 'all')); else if(name === 'wsSend') kinds(n.L[1], f).forEach(t => say(t, stands(n.L[0], you))); else if(own(WHOLE, name)) say(WHOLE[name], stands(n.L[0], you));
    else if(name === 'tellAll') kinds(n.L[1], f).forEach(t => say(t, n.L[2] && (n.L[2].type !== 'Id' || own(you, n.L[2].name)) ? 'the others' : 'all'));                                        // srv-2.7.3: numbered, and kept for whoever is away
    else if(name === 'tell') kinds(n.L[2], f).forEach(t => say(t, stands(n.L[1], you))); else if(name === 'deed') kinds(n.L[2], f).forEach(t => say(t, n.L[3] ? 'sender' : 'the sender\u2019s next page'));
    else if(g){ const next = {}; g.params.forEach((q, i) => { if(q.type === 'Id' && n.L[i]) next[q.name] = stands(n.L[i], you); }); goesOut(g, next, out, way.concat(f)); } });
}
const CUT = { chat: 'text, at most 300 characters, as it is: the page escapes it', handEscrow: 'a sealed text, at most 200,000 characters' };
const NOTES = {                                                        // what the code does not say in a form that can be read out of it
  pass: 'only the seat that has the turn', chat: 'not when muted, not when the room\u2019s chat is off; a watcher too', leave: 'a watcher too', botcfg: 'not a bot', board: 'the board is the page\u2019s own word (weakness 1)', handEscrow: 'given back to this seat alone, or to whoever takes it over',
  log: 'free text under the sender\u2019s name; a mute does not cover it (weakness 7)', logTo: 'as `log`, to one seat', pileReturn: 'any card name: the server does not know which cards are the deck\u2019s (weakness 1)', pileBulk: 'as `pileReturn`', draw: 'one card a message, at any time; nobody else is told (weakness 1)', drawCrypt: 'as `draw`', pileTop: 'as `draw`',
  ctrl: 'routed; the holder\u2019s page obeys only the player whose card it is', recall: 'routed; the holder\u2019s page gives a card back only to the player whose it is', recalled: 'routed', loadMatch: 'a save of this room\u2019s name and password, by one who played in it under the same name (which a referee never has)', saveMatch: 'a room with a password', delSave: 'a save of this room\u2019s name and password', kick: 'not oneself; not a seat that is reconnecting', demote: 'as `kick`',
  again: 'a game that is not over ends only with `end: true`; a new salt, so that no hand and no board of the old game counts in the new one', redeal: 'under the tournament lock only when nothing was laid or sealed from this seat in this game and its cards went out on another line; the table is told (weakness 1: that nothing was laid is the page\u2019s own word)'
};
/* srv-2.7.0: the verbs that the relay's core answers (elysium-core.js, a block of the server): `log: relayCore` in GAME_HANDLERS, and the row itself in the core's own table VERBS, where to(WHOM, MESSAGE) is what goes out */
function coreRow(name){
  let H = null; every(root, n => { if(n.type === 'Dec' && n.l.type === 'Id' && n.l.name === 'VERBS') H = n.r; }); const p = H && H.L.find(x => x.key === name && x.v && x.v.type === 'Fn'); if(!p) throw new Error('the core has no row for ' + name);
  const f = p.v, clean = new Set(), out = new Set(), to = { others: 'the others', all: 'all' };
  every(f, n => { if(n.type === 'Bin' && n.op === '|' && /\bm\./.test(text(n.a))) clean.add('number'); if(n.type !== 'Call' || n.f.type !== 'Id') return; if(own(CLEAN, n.f.name)) clean.add(CLEAN[n.f.name]); if(n.f.name === 'parseInt') clean.add('number'); if(n.f.name === 'withPlay') clean.add('what is played, key by key (PROTOCOL 12.3)');
    if(n.f.name === 'to'){ let t = ''; every(n.L[1], x => { if(!t && x.type === 'Obj') t = (kinds(x, f)[0] || ''); }); out.add('`' + t + '` \u2192 ' + (n.L[0].type === 'Str' ? to[n.L[0].v] : 'one seat')); } });
  return [name, 'any seat' + (/!R\.started/.test(text(f.body)) ? ', after the start' : ''), CUT[name] || [...clean].join(', '), [...out].join(', '), NOTES[name] || ''];
}
function verbs(){
  let H = null; every(root, n => { if(n.type === 'Dec' && n.l.type === 'Id' && n.l.name === 'GAME_HANDLERS') H = n.r; }); if(!H) throw new Error('no GAME_HANDLERS in the server');
  return H.L.filter(p => p.v && (p.v.type === 'Fn' || (p.v.type === 'Id' && p.v.name === 'relayCore'))).map(p => { if(p.v.type === 'Id') return coreRow(p.key);
    const f = p.v, body = text(f.body), who = [], clean = new Set(), out = new Set(); goesOut(f, { conn: 'sender', p: 'sender' }, out, []); for(const x of out) if(own(NEVER, p.key) && x.startsWith('`' + NEVER[p.key])) out.delete(x); if(GONE.has(p.key)) for(const x of [...out]){ out.delete(x); out.add(x.replace(/ all$/, ' the others')); }
    who.push(calls(f, 'hostOrRef').length ? 'host or referee' : 'any seat');
    f.body.L.forEach(x => { if(x.type !== 'If' || !(x.a.type === 'Return' || (x.a.type === 'Block' && x.a.L.some(y => y.type === 'Return')))) return; const t = plain(x.t); if(t === 'room.started') who.push('before the start'); if(t === '!room.started') who.push('after the start'); if(/(^|&&)room\.tournLock$/.test(t)) who.push('not under a tournament lock'); });
    every(f, n => {
      if(n.type === 'Call' && n.f.type === 'Id'){ if(own(CLEAN, n.f.name)) clean.add(CLEAN[n.f.name]); if(/^(parseInt|parseFloat)$/.test(n.f.name)) clean.add('number'); }
      if(n.type === 'Call') n.L.forEach(a => { if(a.type === 'Id' && own(CLEAN, a.name)) clean.add(CLEAN[a.name]); });                                    // .map(cleanCard)
      if(n.type === 'Bin' && n.op === '|' && /\bm\./.test(text(n.a))) clean.add('number'); if(n.type === 'Bin' && /^[!=]==?$/.test(n.op) && /^m\.\w+$/.test(text(n.a)) && /^(Str|Num)$/.test(n.b.type) && !/^(null|undefined)$/.test(n.b.v)) clean.add(/^(true|false)$/.test(n.b.v) ? 'yes or no' : 'fixed choice'); if(n.type === 'Un' && n.op === '!' && n.a.type === 'Un' && /^!!m\./.test(text(n))) clean.add('yes or no');
    });
    return [p.key, who.join(', '), CUT[p.key] || [...clean].join(', ') || '\u2014', [...out].join(', ') || '\u2014', NOTES[p.key] || ''];
  }).sort((a, b) => a[0].localeCompare(b[0], 'en'));
}
const LIMITS = [                                                       // [constant, what it holds, unit]
  ['MAX_CONN_TOTAL', 'connections, all together'], ['MAX_CONN_PER_IP', 'connections of one address (loopback excepted)'], ['MAX_CONN_PROXIED', 'connections of one address that a trusted proxy names (elysium.cards)'], ['CONN_KEPT', 'of all connections, the last ones, for addresses that hold fewer than eight'], ['MAX_MSG', 'one message', 'bytes'], ['MAX_FRAGS', 'frames of one message'], ['RATE_N', 'messages of one connection in ten seconds; the next one closes it'],
  ['MAX_ROOMS', 'rooms'], ['CREATE_MAX', 'rooms created from one address in an hour'], ['MAX_PLAYERS', 'seats of a room'], ['MAX_WATCHERS', 'watchers of a room'], ['FAIL_MAX', 'wrong room passwords in ten minutes, of one address (behind a proxy without --trust-proxy: of one room)'],
  ['MAX_PILE', 'cards of a pile'], ['MAX_PUB_CARDS', 'cards on a board'], ['MAX_NAME', 'characters of a card\u2019s name'], ['LEDGER_CAP', 'rows of a room\u2019s ledger'], ['SAID_MAX', 'lines and other public words of a room that are kept for whoever is away'], ['KEPT_MAX', 'words to one seat that are kept until its copy has them (what belongs to it, cards above all: eight times as many)'], ['BACK_MAX', 'requests that a page may ask again when its line is back; five cost as much as one message'], ['MAX_SAVES', 'saved matches'], ['SAVES_PER_GROUP', 'saved matches of a room name and password'],
  ['ERR_MAX', 'reports, and wrong admin keys, of one address in ten minutes'], ['ERR_BODY_MAX', 'one report', 'bytes'], ['ERR_TOTAL_MAX', 'the error log, both files', 'bytes'] ];
function limits(){ return LIMITS.map(([k, what, unit]) => { const m = new RegExp('const (?:\\w+ = [^,;]+, )*' + k + '\\s*= ?([^;,/]+)').exec(src); if(!m) throw new Error('no constant ' + k + ' in the server'); const v = Function('return (' + m[1] + ')')(); return [what, v.toLocaleString('en') + (unit ? ' ' + unit : ''), '`' + k + '`']; }); }
function sinks(){ const M = new Map(), R = G.gate(fs.readFileSync(CLIENT, 'utf8')); R.sinks.forEach(s => { const k = /^(href|src|location)|window\.open|^setAttribute/.test(s.what) ? 'an address (`src`, `href`, `location`, `window.open`)' : /style|cssText|background/.test(s.what) ? 'a style (`cssText`, `background`)' : /write/.test(s.what) ? '`document.write` (the help in a tab of its own)' : '`' + s.what + '`'; M.set(k, (M.get(k) || 0) + 1); }); return [...M].sort((a, b) => b[1] - a[1]).map(([k, n]) => [k, String(n)]).concat([['functions that put an argument of theirs there', String(new Set(R.derived.map(d => d.f.n)).size)], ['excused, each with its reason', String(G.EXCUSED.length)]]); }
const table = (head, rows) => ['| ' + head.join(' | ') + ' |', '|' + head.map(() => '---').join('|') + '|'].concat(rows.map(r => '| ' + r.map(c => String(c).replace(/\|/g, '\\|')).join(' | ') + ' |')).join('\n');
const TABLES = {
  verbs: () => table(['Verb', 'Who', 'What comes in is cut down to', 'What goes out', 'Worth knowing'], verbs().map(r => ['`' + r[0] + '`', ...r.slice(1)])),
  limits: () => table(['What', 'At most', 'Constant'], limits()),
  sinks: () => table(['What a string becomes', 'Places'], sinks())
};
if(require.main === module){
  const mode = process.argv[2]; if(mode !== '--write' && mode !== '--check'){ for(const k of Object.keys(TABLES)) console.log('\n' + k + '\n\n' + TABLES[k]()); process.exit(0); }
  let doc = fs.readFileSync(MAP, 'utf8'); const stale = [];
  for(const k of Object.keys(TABLES)){ const a = '<!-- table: ' + k + ' -->\n', b = '\n<!-- end -->', i = doc.indexOf(a), j = i < 0 ? -1 : doc.indexOf(b, i); if(j < 0) throw new Error('the map has no place for the table "' + k + '"'); const now = TABLES[k](); if(doc.slice(i + a.length, j) !== now){ stale.push(k); doc = doc.slice(0, i + a.length) + now + doc.slice(j); } }
  if(mode === '--write' && stale.length) fs.writeFileSync(MAP, doc); console.log(stale.length ? (mode === '--write' ? 'written: ' : 'stale: ') + stale.join(', ') + (mode === '--write' ? '' : ' (node tools/security-tables.js --write)') : 'the tables of the map are what the code says'); process.exit(mode === '--check' && stale.length ? 1 : 0);
}
