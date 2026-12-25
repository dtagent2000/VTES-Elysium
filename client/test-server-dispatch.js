#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium - server dispatch test suite (Phase 1)
   Loads the real server in Node (http/fs stubbed so it does NOT
   bind a port or touch disk), then exercises handle() + the new
   GAME_HANDLERS map. Guards the dispatch refactor.

   Run:  node test-server-dispatch.js [path/to/elysium-server.js]
   (the stub loader lives in elysium-test-harness.js)
   ============================================================ */
const path = require('path');
const { loadServer, makeClock } = require('./elysium-test-harness');

const SRV = process.argv[2] || path.resolve(__dirname, 'elysium-server.js');
let S;
try { S = loadServer(SRV); }
catch (e) { console.error('FATAL: could not load the server under the harness:\n' + (e.stack || e.message)); process.exit(2); }

/* ---------- tiny test framework ---------- */
let pass = 0, fail = 0; const failed = [];
function test(name, fn){ try { fn(); pass++; console.log('  \u2713 ' + name); }
  catch (e){ fail++; failed.push(name); console.log('  \u2717 ' + name + '\n       ' + (e.message || e)); } }
function assert(c, msg){ if (!c) throw new Error(msg || 'assertion failed'); }
function eq(a, b, msg){ if (a !== b) throw new Error((msg || 'not equal') + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function fakeSock(){ return { destroyed: false, writable: true, write(){ return true; }, end(){}, destroy(){}, on(){}, once(){} }; }
function recSock(){                                     // recording socket: decodes server->client WS text frames so routing verbs can be asserted end-to-end (review Finding 5)
  const msgs = [];
  const sock = { destroyed:false, writable:true, msgs,
    write(buf){ try{
      const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
      let i = 0;
      while (i < b.length){                             // frames may be coalesced in one write
        const len7 = b[i+1] & 0x7f; let off = i+2, len = len7;
        if (len7 === 126){ len = b.readUInt16BE(i+2); off = i+4; }
        else if (len7 === 127){ len = Number(b.readBigUInt64BE(i+2)); off = i+10; }
        const txt = b.slice(off, off+len).toString('utf8');
        try{ msgs.push(JSON.parse(txt)); }catch(_e){}
        i = off + len;
      }
    }catch(_e){} return true; },
    end(){}, destroy(){}, on(){}, once(){} };
  return sock;
}

console.log('\nElysium - server dispatch tests\n');

/* === 1. the extracted map is well-formed === */
test('GAME_HANDLERS is a complete table of function handlers, one per in-game verb', () => {
  if (!S.GAME_HANDLERS) throw new Error('GAME_HANDLERS not exposed (unpatched server?)');
  const keys = Object.keys(S.GAME_HANDLERS);
  eq(keys.length, 55, 'expected 55 in-game handlers');   // 51 -> 52 at server v2.6.11: +tally (shared Block/Vote/Combat resolver counters); 52 -> 53 at srv-2.6.36: +closeRoom; 53 -> 54 at srv-2.6.43: +botcfg (the table's bot tempo); 54 -> 55 at srv-2.7.3: +again (the table plays once more)
  assert(keys.every(k => typeof S.GAME_HANDLERS[k] === 'function'), 'every handler must be a function');
  for (const t of ['log','chat','deck','draw','pass','start','give','bounty','edgePass','edgeTake','board','loadMatch','leave','recall','recalled','ctrl','tally','botcfg'])
    assert(keys.includes(t), 'missing handler: ' + t);
});

/* === 1b. tally (server v2.6.11): clamp, whole-state room store, null-clear, started-gate === */
test('tally clamps + stores whole-state on the room, clears on null-mode, and is started-gated', () => {
  const p1 = { name: 'A', sock: fakeSock() }, p2 = { name: 'B', sock: fakeSock() };
  const room = { started: true, players: [p1, p2], watchers: [] };
  const conn = { sock: p1.sock };
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: 120, b: -5, ph: 99, rd: 500, res: 1 });
  assert(room.tally && room.tally.mode === 'block', 'mode stored on the room');
  eq(room.tally.a, 99, 'a clamped to 99');
  eq(room.tally.b, -5, 'srv-2.6.48 (Johan, 17 Oct): a negative intercept is KEPT in block mode -- the rulebook lets stealth and intercept go below 0 (srv-2.6.47 clamped it to 0)');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: -120 });
  eq(room.tally.a, -99, 'block a floors at -99');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'vote', a: -3, b: -1 });
  eq(room.tally.a, 0, 'votes never go below 0'); eq(room.tally.b, 0, 'votes never go below 0');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: 120, b: -5, ph: 99, rd: 500 });
  eq(room.tally.ph, 6, 'phase clamped to the last rulebook step (0-6)');   // v2.6.12
  eq(room.tally.rd, 99, 'round counter clamped to 99');   // v2.6.13
  assert(!('res' in room.tally), 'the resolve flag is transient -- relayed, never stored');   // v2.6.12
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 1, b: 2 });
  eq(room.tally.rd, 1, 'absent round counter defaults to 1');   // v2.6.13
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'nonsense', a: 3, b: 1 });
  eq(room.tally, null, 'unknown / cleared mode nulls the room tally');
  const cold = { started: false, players: [p1], watchers: [] };
  S.GAME_HANDLERS.tally(conn, cold, p1, { t: 'tally', mode: 'vote', a: 1, b: 0 });
  assert(cold.tally === undefined, 'lobby rooms ignore tally (started-gate)');
});

/* === 1c. tally (server v2.6.17): absent-field PRESERVE (same mode), fresh on mode change, +'free' === */
test('tally v2.6.17: absent fields preserve while the mode is unchanged; a mode change starts fresh; free is a real mode', () => {
  const p1 = { name: 'A', sock: fakeSock() }, p2 = { name: 'B', sock: fakeSock() };
  const room = { started: true, players: [p1, p2], watchers: [] };
  const conn = { sock: p1.sock };
  /* the race this fixes (fas A+ ladder audit): the attacker's stealth write --
     carrying its last-OBSERVED copy of b under whole-state last-write-wins --
     clobbered the defender's just-written intercept ("Intercept 0" against a
     played +1). Field-owning writers now send partials; absent = preserve. */
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: 5, b: 7 });
  eq(room.tally.a, 5, 'full-state write stores a');
  S.GAME_HANDLERS.tally(conn, room, p2, { t: 'tally', mode: 'block', b: 2 });
  eq(room.tally.a, 5, "the defender's b-only write PRESERVES the attacker's a -- the race is gone");
  eq(room.tally.b, 2, 'and lands its own b');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: 9 });
  eq(room.tally.b, 2, "the attacker's a-only write preserves the defender's b symmetrically");
  eq(room.tally.a, 9, 'and lands its own a');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'vote' });
  eq(room.tally.a, 0, 'a MODE CHANGE starts fresh -- stale counters never leak into a new referendum');
  eq(room.tally.b, 0, 'both sides');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'free', a: 3, b: 1 });
  assert(room.tally && room.tally.mode === 'free', "'free' is a real stored mode -- the client shipped it in v2.6.37 but the validator was nulling it (client<->server drift, found in this audit)");
});

/* === 1d. combat state (srv-2.6.39): the round's shared fields ride the combat tally === */
test('srv-2.6.39 combat tally: rng/rl/nx/pr/sp/ce/sa/sb/xa/xb/pa/pb stored + broadcast, absent preserves, a changed rd starts a fresh round (nx carries in, set), a mode change starts fresh, other modes carry none', () => {
  const p1 = { name: 'A', sock: recSock() }, p2 = { name: 'B', sock: fakeSock() };
  const room = { started: true, players: [p1, p2], watchers: [] };
  const conn = { sock: p1.sock };
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 0, b: 0, ph: 1, rd: 1, rng: 'long' });
  eq(room.tally.rng, 'long'); eq(room.tally.pr, null, 'defaults for the fields not sent'); eq(room.tally.sp, 1);
  S.GAME_HANDLERS.tally(conn, room, p2, { t: 'tally', mode: 'combat', pr: 'continue', sb: 'Hand 1', xb: 2, pb: 1, nx: 'close' });
  eq(room.tally.rng, 'long', "B's partial write preserved A's range"); eq(room.tally.pr, 'continue'); eq(room.tally.sb, 'Hand 1'); eq(room.tally.xb, 2); eq(room.tally.pb, 1);
  const out = p1.sock.msgs[p1.sock.msgs.length - 1];
  eq(out.rng, 'long', 'the broadcast carries the whole combat state'); eq(out.pr, 'continue'); eq(out.nx, 'close'); eq(out.sb, 'Hand 1');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 0, b: 0, ph: 0, rd: 2 });
  eq(room.tally.pr, null, 'a new round clears the press'); eq(room.tally.sb, ''); eq(room.tally.xb, 0); eq(room.tally.pb, 0);
  eq(room.tally.rng, 'close', 'the next-round range carried in'); eq(room.tally.rl, 1, '...set for the round'); eq(room.tally.nx, '');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', rng: 'far', pr: 'x', sp: 50, xa: -1, pa: 300, sa: '<i>'.repeat(30) });
  eq(room.tally.rng, 'close'); eq(room.tally.pr, null); eq(room.tally.sp, 9); eq(room.tally.xa, 0); eq(room.tally.pa, 99); assert(room.tally.sa.length <= 40 && !/[<>]/.test(room.tally.sa), 'label hygiene');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: 1 });
  assert(!('rng' in room.tally), 'a block tally stores no combat fields'); const ob = p1.sock.msgs[p1.sock.msgs.length - 1]; assert(!('pr' in ob), '...and broadcasts none');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat' }); eq(room.tally.rng, 'close', 'a mode change starts fresh'); eq(room.tally.rl, 0);
});

test('srv-2.6.40 a new combat round zeroes an ABSENT a/b (per-round damage; the bot writes rd:2 alone); a write that carries them wins; the same round keeps them', () => {
  const p1 = { name: 'A', sock: fakeSock() }; const room = { started: true, players: [p1], watchers: [] }; const conn = { sock: p1.sock };
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 3, b: 2, rd: 1 });
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', ph: 4 }); eq(room.tally.a, 3, 'same round: kept'); eq(room.tally.b, 2);
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', rd: 2 }); eq(room.tally.a, 0, 'new round: a zeroed'); eq(room.tally.b, 0, '...b zeroed');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', rd: 3, a: 4 }); eq(room.tally.a, 4, 'carried a wins'); eq(room.tally.b, 0);
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', a: 1 }); S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block', rd: 2 }); eq(room.tally.a, 1, 'other modes: rd never zeroes');
});

test('srv-2.6.41 combat tally: ga/gb (aggravated this round) are cleared by a new round, ea/eb (every-round environmental damage) SURVIVE it; a mode change clears both; broadcast carries them', () => {
  const p1 = { name: 'A', sock: recSock() }; const room = { started: true, players: [p1], watchers: [] }; const conn = { sock: p1.sock };
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', rd: 1, ga: 2, ea: 1, eb: 150 });
  eq(room.tally.ga, 2); eq(room.tally.ea, 1); eq(room.tally.eb, 99, 'clamped');
  const out = p1.sock.msgs[p1.sock.msgs.length - 1]; eq(out.ga, 2); eq(out.ea, 1);
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', rd: 2 }); eq(room.tally.ga, 0, 'aggravated: per round'); eq(room.tally.ea, 1, 'every-round damage survives the new round'); eq(room.tally.eb, 99);
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'block' }); S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat' }); eq(room.tally.ea, 0, 'a mode change clears it');
});

test('srv-2.6.42 nothing outlives a turn: a pass clears room.tally and broadcasts the close BEFORE the turn (so a turn that goes to a bot starts clean too)', () => {
  const p1 = { name: 'A', sock: recSock() }, p2 = { name: 'B', sock: recSock() };
  const room = { started: true, players: [p1, p2], watchers: [], turnSeat: 1 };
  S.GAME_HANDLERS.tally({ sock: p1.sock }, room, p1, { t: 'tally', mode: 'combat', a: 2, rd: 1, pr: 'continue' });
  assert(room.tally && room.tally.mode === 'combat');
  const n0 = p2.sock.msgs.length; S.GAME_HANDLERS.pass({ sock: p1.sock }, room, p1, { t: 'pass' });
  eq(room.tally, null, 'the resolver is cleared on the server');
  const after = p2.sock.msgs.slice(n0).map(m => m.t + (m.t === 'tally' ? ':' + m.mode : ''));
  const it = after.indexOf('tally:null'), iu = after.indexOf('turn'); assert(it >= 0 && iu > it, 'tally close broadcast before the turn: ' + after.join(','));
  const n1 = p2.sock.msgs.length; S.GAME_HANDLERS.pass({ sock: p2.sock }, room, p2, { t: 'pass' });
  eq(p2.sock.msgs.slice(n1).filter(m => m.t === 'tally').length, 0, 'no tally open -> no extra broadcast');
});

/* === 1c. duel map (server v2.6.14): per-seat merge, leave, survives counter pushes, drops on mode exit === */
test('duel combatants merge per seat, survive counter pushes, leave on null, drop when combat ends', () => {
  const p1 = { name: 'A', sock: fakeSock() }, p2 = { name: 'B', sock: fakeSock() };
  const room = { started: true, players: [p1, p2], watchers: [] };
  const conn = { sock: p1.sock };
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 0, b: 0, duelCid: 'c1'.repeat(20), duelName: 'Dominique' });
  assert(room.tally.duel && room.tally.duel[1], 'seat 1 announced');
  eq(room.tally.duel[1].cid.length, 16, 'cid length-capped');
  S.GAME_HANDLERS.tally({ sock: p2.sock }, room, p2, { t: 'tally', mode: 'combat', a: 0, b: 0, duelCid: 'c2', duelName: 'Ayelech' });
  assert(room.tally.duel[1] && room.tally.duel[2], 'both seats merged -- B\'s announce kept A\'s');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 3, b: 1 });
  assert(room.tally.duel[1] && room.tally.duel[2], 'a plain counter push preserves the map');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'combat', a: 3, b: 1, duelCid: null });
  assert(!room.tally.duel[1] && room.tally.duel[2], 'duelCid:null leaves; the other seat stays');
  S.GAME_HANDLERS.tally(conn, room, p1, { t: 'tally', mode: 'vote', a: 1, b: 0 });
  assert(!('duel' in room.tally), 'leaving combat drops the duel map');
});

/* === 2. handle() still routes the staged pre-dispatch (create) end-to-end === */
test('handle() routes the pre-dispatch "create" verb (a room is registered and the conn is seated)', () => {
  if (!S.handle || !S.rooms) throw new Error('handle/rooms not exposed');
  S.rooms.clear();
  const conn = { ip: '127.0.0.1', sock: fakeSock() };
  S.handle(conn, JSON.stringify({ t: 'create', room: 'TestRoom', name: 'Alice' }));
  eq(S.rooms.size, 1, 'create did not register a room');
  const room = [...S.rooms.values()][0];
  eq(room.players.length, 1, 'create did not seat exactly one player');
  assert(conn.room === room && conn.player === room.players[0], 'conn was not bound to the new room/seat');
});

/* === 3. a seated connection ignores unknown / malformed verbs without throwing === */
test('seated handle() ignores an unknown verb and malformed input (dispatch miss)', () => {
  S.rooms.clear();
  const conn = { ip: '127.0.0.1', sock: fakeSock() };
  S.handle(conn, JSON.stringify({ t: 'create', room: 'R2', name: 'Bob' }));   // seats conn
  const before = S.rooms.size;
  S.handle(conn, JSON.stringify({ t: '__no_such_verb__' }));   // dispatch miss -> no-op
  eq(S.rooms.size, before, 'unknown verb mutated rooms');
  S.handle(conn, 'not json');                                  // parse failure -> swallowed, no throw
});

/* === 4. tunnel (loopback) password-fails are throttled PER ROOM, not per shared IP === */
test('failed loopback joins throttle per-room, so one room cannot lock out another over a tunnel', () => {
  if (!S.ipFails) throw new Error('ipFails not exposed by harness (unpatched?)');
  S.rooms.clear(); S.ipFails.clear();
  const FAIL_MAX = S.FAIL_MAX || 5;
  // two password-protected rooms, both created over loopback (as every tunnel player appears)
  S.handle({ ip:'127.0.0.1', sock: fakeSock() }, JSON.stringify({ t:'create', room:'RoomA', name:'HostA', pass:'secretA' }));
  S.handle({ ip:'127.0.0.1', sock: fakeSock() }, JSON.stringify({ t:'create', room:'RoomB', name:'HostB', pass:'secretB' }));
  // a loopback connection hammers RoomA with wrong passwords up to the cap
  const bad = { ip:'127.0.0.1', sock: fakeSock() };
  for (let i = 0; i < FAIL_MAX; i++) S.handle(bad, JSON.stringify({ t:'join', room:'RoomA', name:'X', pass:'nope' }));
  eq((S.ipFails.get('room:RoomA') || []).length, FAIL_MAX, 'RoomA strikes were not counted under its own room key');
  // the shared loopback IP must NOT be a key (that is exactly what would cross-lock every tunnel room)...
  assert(!S.ipFails.has('127.0.0.1'), 'loopback IP was used as a key — would lock out all tunnel rooms at once');
  // ...and a different room is wholly untouched
  assert(!S.ipFails.has('room:RoomB'), 'RoomB must be unaffected by RoomA brute-force');
});

/* === 5. real-IP password-fails are still throttled PER IP (internet protection intact) === */
test('failed joins from a real address still throttle per-IP, preserving brute-force protection', () => {
  S.rooms.clear(); S.ipFails.clear();
  S.handle({ ip:'127.0.0.1', sock: fakeSock() }, JSON.stringify({ t:'create', room:'RoomC', name:'HostC', pass:'secretC' }));
  const bad = { ip:'203.0.113.7', sock: fakeSock() };   // a real, routable (non-loopback) address
  S.handle(bad, JSON.stringify({ t:'join', room:'RoomC', name:'Y', pass:'wrong' }));
  eq((S.ipFails.get('203.0.113.7') || []).length, 1, 'a real IP must be keyed by its own address');
  assert(!S.ipFails.has('room:RoomC'), 'real-IP fails must not fall under the room key');
});

/* ---------- summary ---------- */

/* === 6. give -> recall LOOPBACK (review Finding 5): the cross-board family's behaviour, end-to-end === */
test('give->recall loopback: gid preserved to the holder, recall routed back, err echoes cid (v2.5.56)', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'LB', name:'Alice' }));
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'LB', pass:'', name:'Bob' }));
  const room = [...S.rooms.values()][0];
  eq(room.players.length, 2, 'both seats filled');
  cA.sock.msgs.length = 0; cB.sock.msgs.length = 0;
  // A gives a card to seat 2 with a giver-assigned gid
  S.handle(cA, JSON.stringify({ t:'give', seat:2, gid:'gLB1', rx:0.5, ry:0.5, card:{ name:'Ghoul Retainer', kind:'lib' } }));
  const given = cB.sock.msgs.find(x => x.t === 'given');
  assert(given, 'holder never received the given message');
  eq(given.gid, 'gLB1', 'giver-assigned gid must reach the holder verbatim');
  assert(cA.sock.msgs.some(x => x.t === 'gave'), 'giver never received the gave ack');
  // A recalls it: the holder must be told which cid
  cB.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'recall', seat:2, cid:'gLB1' }));
  const rc = cB.sock.msgs.find(x => x.t === 'recall');
  assert(rc, 'holder never received the recall');
  eq(rc.cid, 'gLB1', 'recall must carry the same shared cid');
  eq(rc.fromSeat, 1, 'recall must name the owner seat (server-derived)');
  // B confirms: the owner gets the recalled reply
  cA.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'recalled', seat:1, cid:'gLB1', ok:true, name:'Ghoul Retainer', kind:'lib' }));
  const rd = cA.sock.msgs.find(x => x.t === 'recalled');
  assert(rd && rd.ok === true && rd.cid === 'gLB1', 'owner never received the ok confirmation with the shared cid');
  // v2.5.56: a bounce (offline holder) must echo the cid so the owner clears only that guard entry
  room.players[1].off = true;
  cA.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'recall', seat:2, cid:'gLB2' }));
  const er = cA.sock.msgs.find(x => x.t === 'err');
  assert(er, 'offline bounce never produced an err');
  eq(er.cid, 'gLB2', 'the err must echo WHICH recall failed (v2.5.56 targeted guard clear)');
});

/* === 7. v2.5.64 referee kit: the pass sender-guard + hostPass, end-to-end === */
test('pass is guarded (only the turn seat may fire it) and hostPass advances a stuck seat', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'RK', name:'Alice' }));
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'RK', pass:'', name:'Bob' }));
  const room = [...S.rooms.values()][0];
  room.started = true; room.turnSeat = 1;                       // simulate a started game, Alice's turn
  // Bob (seat 2) tries to pass -> guarded err, turn untouched
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'pass' }));
  assert(cB.sock.msgs.some(x => x.t === 'err'), 'off-turn pass must err');
  eq(room.turnSeat, 1, 'off-turn pass must not move the turn');
  // Alice passes legitimately -> turn advances to 2
  S.handle(cA, JSON.stringify({ t:'pass' }));
  eq(room.turnSeat, 2, 'the turn seat itself must still be able to pass');
  // Bob (non-host) tries hostPass -> host-gated err
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'hostPass', seat:2 }));
  assert(cB.sock.msgs.some(x => x.t === 'err'), 'non-host hostPass must err');
  eq(room.turnSeat, 2, 'non-host hostPass must not move the turn');
  // Host aims hostPass at the WRONG seat (not the turn holder) -> err
  cA.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'hostPass', seat:1 }));
  assert(cA.sock.msgs.some(x => x.t === 'err'), 'hostPass at a non-turn seat must err (unstick tool, not a turn-setter)');
  eq(room.turnSeat, 2, 'wrong-seat hostPass must not move the turn');
  // Host unsticks the actual turn seat -> advances, turn broadcast lands on the other client
  cB.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'hostPass', seat:2 }));
  eq(room.turnSeat, 1, 'hostPass must advance from the stuck seat via nextLiveSeat');
  assert(cB.sock.msgs.some(x => x.t === 'turn' && x.seat === 1), 'hostPass must broadcast the new turn');
});

/* === 8. v2.5.64 tournament lock: deck/vp err after start; host verbs unaffected === */
test('tournLock blocks mid-match deck swaps and vp self-adjust, but not the bounty path', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TL', name:'Alice', lobby:true, tournLock:true }));   // lobby:true — otherwise create starts the room immediately (started = !m.lobby) and the lock would bite the "pre-start" upload below
  const room = [...S.rooms.values()][0];
  assert(room.tournLock === true, 'create must store tournLock');
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'TL', pass:'', name:'Bob' }));
  const bob = room.players[1];
  // pre-start deck upload must still work (the lock bites only after start)
  S.handle(cB, JSON.stringify({ t:'deck', library:[{name:'Govern the Unaligned',qty:30},{name:'Deflection',qty:30}], crypt:[{name:'Gratiano',qty:12}], name:'D' }));   // expandDeck expects {name,qty} objects (the client's wire shape), not bare strings. Legal-sized since v2.6.25's amend: tournLock rooms now ALSO enforce 12+/60-90 on upload, so the old 1/1 fixture would be refused for size, not for the lock
  assert(bob.game && bob.game.deckLib.length === 60, 'pre-start deck upload must pass under the lock (legal size)');
  room.started = true; room.turnSeat = 1;
  // mid-match deck swap -> err, stored deck untouched
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'deck', library:[{name:'Bum Rush',qty:1}], crypt:[{name:'Gratiano',qty:1}], name:'Swap' }));
  assert(cB.sock.msgs.some(x => x.t === 'err'), 'mid-match deck under tournLock must err');
  eq(bob.game.deckName, 'D', 'the stored deck must be untouched by a locked swap attempt');
  // vp self-adjust -> err, value untouched
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'vp', d: 2 }));
  assert(cB.sock.msgs.some(x => x.t === 'err'), 'vp self-adjust under tournLock must err');
  eq(bob.vp || 0, 0, 'vp must be unchanged');
  // the legitimate scoring path (bounty) still works: Bob ousts, Alice (predator) gets +1 VP
  S.handle(cB, JSON.stringify({ t:'bounty' }));
  eq(room.players[0].vp, 2, 'bounty must still award the predator +1 VP under the lock, and the last one remaining 1 more (srv-2.6.55)');
  assert(bob.out === true, 'bounty must still mark the seat out');
  // self-unoust -> err under the lock; the seat stays out
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'unoust' }));
  assert(cB.sock.msgs.some(x => x.t === 'err'), 'self-unoust under tournLock must err');
  assert(bob.out === true, 'the seat must stay out');
});

/* === 9. v2.5.64: tool:seating is lobby-only (unconditional, no flag needed) === */
test('tool:seating errs after start and leaves seats/vp/out untouched', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'SG', name:'Alice' }));
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'SG', pass:'', name:'Bob' }));
  const room = [...S.rooms.values()][0];
  room.started = true; room.turnSeat = 2;
  room.players[0].vp = 1.5; room.players[1].out = true;         // a mid-game standings snapshot
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'tool', kind:'seating' }));
  assert(cB.sock.msgs.some(x => x.t === 'err'), 'mid-match seating must err');
  eq(room.players[0].name, 'Alice', 'seat order must be untouched');
  eq(room.players[0].vp, 1.5, 'vp must survive a blocked seating attempt');
  assert(room.players[1].out === true, 'out flags must survive');
  eq(room.turnSeat, 2, 'turnSeat must be untouched');
});

/* === 10. v2.5.65 resource ledger: board-push diffs are recorded server-side and served via ledgerGet === */
test('the ledger records pool/card/lock/blood deltas from board pushes, skips the baseline and lobby, and ledgerGet serves them', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'LG', name:'Alice', lobby:true }));
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'LG', pass:'', name:'Bob' }));
  const room = [...S.rooms.values()][0];
  // a LOBBY push must not generate rows (setup noise)
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[] } }));
  eq((room.ledger || []).length, 0, 'lobby pushes must not reach the ledger');
  room.started = true; room.turnSeat = 1;
  // first started push = baseline for the diff that follows (p.pub was set in the lobby, so this one DOES diff pool 30->30 = nothing)
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[{ id:'c1', name:'Gratiano', kind:'crypt', zone:'ready', x:10, y:10 }] } }));
  const afterFirst = (room.ledger || []).length;
  assert(afterFirst >= 1, 'a new card entering play must be recorded');
  // second push: pool down 3, the card locks and gains blood
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:27, cards:[{ id:'c1', name:'Gratiano', kind:'crypt', zone:'ready', x:10, y:10, locked:true, blood:2 }] } }));
  const lines = (room.ledger || []).map(r => r.line);
  assert(lines.some(l => /pool 30 \u2192 27 \(-3\)/.test(l)), 'the pool delta must be recorded (got: ' + lines.join(' | ') + ')');
  assert(lines.some(l => /locked Gratiano/.test(l)), 'the lock must be recorded');
  assert(lines.some(l => /Gratiano: blood 0 \u2192 2/.test(l)), 'the blood delta must be recorded');
  assert(room.ledger.every(r => r.seat === 2 && r.name === 'Bob'), 'rows must be attributed to the pushing seat');
  // ledgerGet: the requester (Alice) receives rows + total
  cA.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'ledgerGet' }));
  const rep = cA.sock.msgs.find(x => x.t === 'ledger');
  assert(rep, 'ledgerGet never answered');
  eq(rep.total, room.ledger.length, 'total must match the ring size');
  assert(Array.isArray(rep.rows) && rep.rows.length === room.ledger.length, 'all rows expected under the 300 cap');
});

/* === 11. v2.5.66: ledger rows stream live to everyone EXCEPT the pusher === */
test('board-push ledger rows broadcast as ledgerLive to the other seats only', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'LL', name:'Alice', lobby:true }));
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'LL', pass:'', name:'Bob' }));
  const room = [...S.rooms.values()][0];
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[] } }));      // lobby baseline
  room.started = true; room.turnSeat = 1;
  cA.sock.msgs.length = 0; cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:27, cards:[] } }));      // Bob pays 3 pool
  const toA = cA.sock.msgs.find(x => x.t === 'ledgerLive');
  assert(toA, 'the OTHER seat must receive ledgerLive');
  eq(toA.seat, 2, 'the batch must carry the acting seat');
  eq(toA.name, 'Bob', 'the batch must carry the acting name');
  assert(Array.isArray(toA.rows) && toA.rows.some(l => /pool 30 \u2192 27/.test(l)), 'the rows must carry the delta (got: ' + JSON.stringify(toA.rows) + ')');
  assert(!cB.sock.msgs.some(x => x.t === 'ledgerLive'), 'the PUSHER must not receive their own ledgerLive');
  // vp self-adjust streams too
  cA.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'vp', d: 1 }));
  const vpLive = cA.sock.msgs.find(x => x.t === 'ledgerLive');
  assert(vpLive && vpLive.rows.some(l => /adjusted own VP/.test(l)), 'the vp row must stream live');
});

/* === 12. v2.5.67: an undo-flagged push prefixes its rows in BOTH the ring and the stream === */
test('board push with undo:true marks the batch; an unflagged push stays unmarked', () => {
  S.rooms.clear();
  const cA = { ip:'127.0.0.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'UM', name:'Alice', lobby:true }));
  const cB = { ip:'127.0.0.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'UM', pass:'', name:'Bob' }));
  const room = [...S.rooms.values()][0];
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[] } }));          // lobby baseline
  room.started = true; room.turnSeat = 1;
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:27, cards:[] } }));          // normal action: pay 3
  cA.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[] }, undo:true }));   // undo it
  const live = cA.sock.msgs.find(x => x.t === 'ledgerLive');
  assert(live && live.rows.length, 'the undo push must still stream');
  assert(live.rows.every(l => l.startsWith('\u21a9 undo: ')), 'streamed rows must carry the undo prefix (got: ' + JSON.stringify(live.rows) + ')');
  assert(room.ledger.some(r => r.line.startsWith('\u21a9 undo: ') && /pool 27 \u2192 30/.test(r.line)), 'the RING must hold the same prefixed line');
  const unmarked = room.ledger.find(r => /pool 30 \u2192 27/.test(r.line));
  assert(unmarked && !unmarked.line.startsWith('\u21a9'), 'the earlier normal push must be unmarked');
});

/* === 13. v2.5.68 L1: the server door === */
test('the door: locked server rejects create/join without srvPass, hello unlocks the connection', () => {
  S.rooms.clear(); S.ipFails.clear();
  S.CFG.srvPassHash = null;
  const sha = require('crypto').createHash('sha256').update('hemligt', 'utf8').digest('hex');
  S.CFG.srvPassHash = sha;
  const c = { ip:'10.0.0.5', sock: recSock() };
  S.handle(c, JSON.stringify({ t:'create', room:'D1', name:'Alice' }));
  assert(c.sock.msgs.some(x => x.t === 'err' && /password/i.test(x.msg)), 'doored create must err');
  eq(S.rooms.size, 0, 'no room may exist behind a locked door');
  c.sock.msgs.length = 0;
  S.handle(c, JSON.stringify({ t:'hello', srvPass:'fel' }));
  assert(c.sock.msgs.some(x => x.t === 'err'), 'wrong srvPass in hello must err');
  c.sock.msgs.length = 0;
  S.handle(c, JSON.stringify({ t:'hello', srvPass:'hemligt' }));
  const rl = c.sock.msgs.find(x => x.t === 'roomList');
  assert(rl && rl.ok === true && rl.door === true, 'right srvPass must answer an unlocked roomList');
  S.handle(c, JSON.stringify({ t:'create', room:'D1', name:'Alice', lobby:true }));
  eq(S.rooms.size, 1, 'the authed connection may now create');
  // deep-link path: a FRESH connection with srvPass directly on join
  const c2 = { ip:'10.0.0.6', sock: recSock() };
  S.handle(c2, JSON.stringify({ t:'join', room:'D1', pass:'', name:'Bob', srvPass:'hemligt' }));
  assert([...S.rooms.values()][0].players.length === 2, 'join carrying srvPass must pass the door without hello');
  S.CFG.srvPassHash = null;
});

/* === 14. v2.5.68 L1: admin — create policy + inheriting a host gate === */
test('create-policy admin gates creation; hello-granted admin inherits host verbs', () => {
  S.rooms.clear(); S.ipFails.clear();
  const sha = require('crypto').createHash('sha256').update('nyckel', 'utf8').digest('hex');
  S.CFG.adminPassHash = sha; S.CFG.createPolicy = 'admin';
  const c = { ip:'10.0.0.7', sock: recSock() };
  S.handle(c, JSON.stringify({ t:'create', room:'A1', name:'Alice', lobby:true }));
  assert(c.sock.msgs.some(x => x.t === 'err' && /admin/i.test(x.msg)), 'anyone-create must err under admin policy');
  S.handle(c, JSON.stringify({ t:'hello', admin:'nyckel' }));
  S.handle(c, JSON.stringify({ t:'create', room:'A1', name:'Alice', lobby:true }));
  eq(S.rooms.size, 1, 'admin may create');
  // a NON-host admin runs a host verb: Bob joins as plain player in a second conn, admin kicks via hostSetClock gate path
  const room = [...S.rooms.values()][0];
  const cB = { ip:'10.0.0.8', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'A1', pass:'', name:'Bob' }));
  S.handle(cB, JSON.stringify({ t:'hello', admin:'nyckel' }));            // Bob presents the keys too
  room.started = true; room.turnSeat = 1;
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'hostPass', seat:1 }));                 // Bob is NOT hostToken -- admin inheritance must open the gate
  assert(!cB.sock.msgs.some(x => x.t === 'err' && /host/i.test(x.msg)), 'admin must inherit the host gate');
  eq(room.turnSeat, 2, 'the admin-driven hostPass must advance the turn');
  S.CFG.adminPassHash = null; S.CFG.createPolicy = 'anyone';
});

/* === srv-2.6.36: CLOSE TABLE — the verb, the human census, the bot grace === */
test('srv-2.6.36: closeRoom is host-gated, tells everyone why, deletes the room and closes every socket', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.1.0.1', sock: recSock() };
  const cB = { ip:'10.1.0.2', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'C1', name:'Alice', lobby:true }));
  S.handle(cB, JSON.stringify({ t:'join', room:'C1', pass:'', name:'Bob' }));
  eq(S.rooms.size, 1, 'room up with two players');
  cB.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'closeRoom' }));                       // Bob is not the host
  assert(cB.sock.msgs.some(x => x.t === 'err' && /host/i.test(x.msg)), 'a non-host is refused');
  eq(S.rooms.size, 1, 'and the room survives the attempt');
  cA.sock.msgs.length = 0; cB.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'closeRoom' }));
  const bye = cB.sock.msgs.find(x => x.t === 'closed');
  assert(bye, 'every client hears `closed` -- they must know why, and must not rejoin a room that is gone');
  assert(/Alice/.test(bye.msg) && /closed the table/i.test(bye.msg), 'named and explained: ' + JSON.stringify(bye.msg));
  assert(cA.sock.msgs.some(x => x.t === 'closed'), 'the host hears it too');
  eq(S.rooms.size, 0, 'the room is gone as an INTENT, not by emptying');
});
test('srv-2.6.36: humansLeft counts roster seats, not sockets -- and the last human LEAVING closes a bot table', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.1.0.3', sock: recSock() };
  const cBot = { ip:'10.1.0.4', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'C2', name:'Alice', lobby:true }));
  S.handle(cBot, JSON.stringify({ t:'join', room:'C2', pass:'', name:'B1', bot:true }));
  const room = [...S.rooms.values()][0];
  eq(room.players.length, 2, 'a human and a bot');
  eq(S.humansLeft(room), 1, 'the bot does not count as a human');
  // a DISCONNECT is not a leave: the seat stays, the room stays, the reconnect window holds
  S.drop(cA);
  eq(S.rooms.size, 1, 'a dropped connection keeps its room -- that is what the reconnect window is for');
  eq(S.humansLeft([...S.rooms.values()][0]), 1, 'the disconnected human is still a roster seat');
  // a real leave takes the seat with it
  const cA2 = { ip:'10.1.0.3', sock: recSock() };
  S.handle(cA2, JSON.stringify({ t:'join', room:'C2', pass:'', name:'Alice' }));
  S.handle(cA2, JSON.stringify({ t:'leave' }));
  eq(S.rooms.size, 0, 'the last human left and only bots were seated -- the room closes now, not in an hour');
  assert(cBot.sock.msgs.some(x => x.t === 'closed'), 'the bots are told, then disconnected');
});
test('srv-2.6.36: a room of humans is untouched by the bot rules', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.1.0.5', sock: recSock() };
  const cB = { ip:'10.1.0.6', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'C3', name:'Alice', lobby:true }));
  S.handle(cB, JSON.stringify({ t:'join', room:'C3', pass:'', name:'Bob' }));
  S.handle(cA, JSON.stringify({ t:'leave' }));
  eq(S.rooms.size, 1, 'Bob is a human: his room lives on exactly as before');
  eq(S.humansLeft([...S.rooms.values()][0]), 1);
  S.handle(cB, JSON.stringify({ t:'leave' }));
  eq(S.rooms.size, 0, 'and the ordinary empty rule still closes it');
});

/* === 15. v2.5.68 L2: roomList content — lock icon, counts, anon names === */
test('buildRoomList reports lock/started/counts and honours anon', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.0.0.9', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'R1', name:'Alice', pass:'pw', lobby:true, anon:true }));
  const cB = { ip:'10.0.0.10', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'join', room:'R1', pass:'pw', name:'Bob' }));
  const list = S.buildRoomList();
  eq(list.length, 1, 'one room listed');
  const r = list[0];
  assert(r.locked === true, 'a password room must carry locked');
  eq(r.players, 2, 'seat count');
  assert(r.lobby === true && r.started === false, 'lobby state');
  assert(r.names.length === 1 && r.names[0] === 'Bob', 'anon creator must be omitted from names (got: ' + JSON.stringify(r.names) + ')');
});

/* === srv-2.6.33: the room list carries the table shape === */
test('srv-2.6.33: roomList entries carry board + helpers, derived from the room as created', () => {
  S.rooms.clear(); S.ipFails.clear();
  const mk = (room, extra) => { const c = { ip:'10.0.0.20', sock: recSock() }; S.handle(c, JSON.stringify(Object.assign({ t:'create', room, name:'Host', lobby:true }, extra))); };
  mk('Classic-T', { boardMode:'classic', helperPolicy:{ settings:{}, allowLocal:false, tournament:true } });
  mk('Struct-All', { boardMode:'structured', helperPolicy:{ settings:{}, allowLocal:false, tournament:false } });
  mk('Classic-Local', { boardMode:'classic', helperPolicy:{ settings:{}, allowLocal:true, tournament:false } });
  mk('Default', {});
  const by = {}; for (const r of S.buildRoomList()) by[r.room] = r;
  eq(by['Classic-T'].board, 'classic'); eq(by['Classic-T'].helpers, 'tournament');
  eq(by['Struct-All'].board, 'structured'); eq(by['Struct-All'].helpers, 'all');
  eq(by['Classic-Local'].board, 'classic'); eq(by['Classic-Local'].helpers, 'local');
  eq(by['Default'].board, 'structured', 'no boardMode = structured (the pre-existing default)'); eq(by['Default'].helpers, 'local', 'no policy = local (cleanHelperPolicy default)');
  eq(S.helperMode(null), 'local'); eq(S.helperMode({ tournament:true, allowLocal:false }), 'tournament'); eq(S.helperMode({ allowLocal:false }), 'all');
});

/* === srv-2.6.35: the per-room referee === */
test('srv-2.6.35: a room created with refPass carries ref in the list; a spectator joining with the key becomes the referee (watches, never plays) and reaches the host verbs; wrong or absent keys err with a strike', () => {
  S.rooms.clear(); S.ipFails.clear(); S.CFG.srvPassHash = null; S.CFG.adminPassHash = null;
  const host = { ip:'10.0.0.40', sock: recSock() };
  S.handle(host, JSON.stringify({ t:'create', room:'Cup', name:'Alice', lobby:true, refPass:'whistle' }));
  const plain = { ip:'10.0.0.41', sock: recSock() };
  S.handle(plain, JSON.stringify({ t:'create', room:'Casual', name:'Zed', lobby:true }));
  const by = {}; for (const r of S.buildRoomList()) by[r.room] = r;
  eq(by['Cup'].ref, true, 'the room has a referee password'); eq(by['Casual'].ref, undefined, 'no key, no flag');
  // wrong key: err + a strike on the room-password key; no key on a room without one: a plain err
  const bad = { ip:'10.0.0.42', sock: recSock() };
  S.handle(bad, JSON.stringify({ t:'join', room:'Cup', pass:'', name:'Mallory', refPass:'nope' }));
  assert(bad.sock.msgs.some(x => x.t === 'err' && /referee password/i.test(x.msg)), 'wrong referee key errs');
  eq(S.strikes(S.ipFails, '10.0.0.42', 600000) >= 1, true, 'and strikes the IP');
  const noref = { ip:'10.0.0.43', sock: recSock() };
  S.handle(noref, JSON.stringify({ t:'join', room:'Casual', pass:'', name:'Judge', refPass:'anything' }));
  assert(noref.sock.msgs.some(x => x.t === 'err' && /no referee password/i.test(x.msg)), 'a room without a key refuses referees');
  // the real referee
  const ref = { ip:'10.0.0.44', sock: recSock() };
  S.handle(ref, JSON.stringify({ t:'join', room:'Cup', pass:'', name:'Judy', refPass:'whistle' }));
  const jd = ref.sock.msgs.find(x => x.t === 'joined');
  assert(jd && jd.spect === true && jd.ref === true, 'joined as a spectator AND a referee (got ' + JSON.stringify(jd && {spect: jd.spect, ref: jd.ref}) + ')');
  const cup = S.rooms.get('Cup');
  eq(cup.players.filter(p => !p.vacant).length, 1, 'the referee took no seat');
  assert(cup.watchers.some(w => w.name === 'Judy' && w.ref === true), 'listed among the watchers with the ref mark');
  // host verbs reach the handlers through the watcher dispatch: mute the host's player
  const guest = { ip:'10.0.0.45', sock: recSock() };
  S.handle(guest, JSON.stringify({ t:'join', room:'Cup', pass:'', name:'Bob' }));
  ref.sock.msgs.length = 0;
  S.handle(ref, JSON.stringify({ t:'mute', name:'Bob', on:true }));
  assert(!ref.sock.msgs.some(x => x.t === 'err'), 'a referee may mute (no "Spectators can only chat" and no "Only the host")');
  eq(cup.players.find(p => p.name === 'Bob').muted, true, 'Bob is muted by the referee');
  // a plain spectator still cannot
  const spec = { ip:'10.0.0.46', sock: recSock() };
  S.handle(spec, JSON.stringify({ t:'join', room:'Cup', pass:'', name:'Eve', spect:true }));
  spec.sock.msgs.length = 0;
  S.handle(spec, JSON.stringify({ t:'mute', name:'Bob', on:false }));
  assert(spec.sock.msgs.some(x => x.t === 'err' && /only chat/i.test(x.msg)), 'a plain spectator is still chat-only');
  eq(cup.players.find(p => p.name === 'Bob').muted, true);
  // a referee's game verbs (not in REF_VERBS) are refused like any spectator's
  ref.sock.msgs.length = 0;
  S.handle(ref, JSON.stringify({ t:'draw' }));
  assert(ref.sock.msgs.some(x => x.t === 'err' && /only chat/i.test(x.msg)), 'a referee never plays');
  eq(S.hostOrRef({ admin:true }, cup, null), true, 'the server operator key still passes every gate');
  eq(S.hostOrRef({}, cup, { token:'x' }), false);
  eq(S.hostOrRef({ ref:true, room:cup }, cup, { token:null, ref:true }), true);
  eq(S.hostOrRef({ ref:true, room:S.rooms.get('Casual') }, cup, null), false, 'referee powers are scoped to the room joined');
});

/* === 16. v2.5.68 L1: deriveIp — spoof-safe proxy trust === */
test('deriveIp believes forwarding headers only from loopback and only under the flag', () => {
  const D = S.deriveIp;
  S.CFG.trustProxy = false;
  eq(D('127.0.0.1', { 'cf-connecting-ip':'1.2.3.4' }), '127.0.0.1', 'flag off => transport peer');
  S.CFG.trustProxy = true;
  eq(D('127.0.0.1', { 'cf-connecting-ip':'1.2.3.4' }), '1.2.3.4', 'loopback + flag => CF header');
  eq(D('127.0.0.1', { 'x-forwarded-for':'5.6.7.8, 9.9.9.9' }), '9.9.9.9', 'srv-2.6.49: XFF as fallback -- the RIGHTMOST entry, the one the local proxy appended (srv-2.6.48 took the first, which the client writes)');
  eq(D('127.0.0.1', { 'x-forwarded-for':'203.0.113.9' }), '203.0.113.9', 'a single entry is that entry');
  eq(D('127.0.0.1', { 'x-forwarded-for':'10.9.9.9, 198.51.100.4' }), '198.51.100.4', 'a forged first entry behind an appending proxy (nginx) is not believed');
  eq(D('127.0.0.1', { 'x-forwarded-for':' , ' }), '127.0.0.1', 'an empty header falls back to the peer');
  eq(D('203.0.113.7', { 'cf-connecting-ip':'1.2.3.4' }), '203.0.113.7', 'NON-loopback peer with a forged header must be ignored');
  eq(D('127.0.0.1', { 'x-forwarded-for':'5.6.7.8, 9.9.9.9:443' }), '9.9.9.9', 'srv-2.6.49: an IPv4 entry written with a port is that address');
  eq(D('127.0.0.1', { 'x-forwarded-for':'[2001:db8::7]:51234' }), '2001:db8:0:0::/64', 'so is a bracketed IPv6 entry with a port (srv-2.6.60: it counts as its network)');
  eq(D('127.0.0.1', { 'cf-connecting-ip':'1.2.3.4', 'x-forwarded-for':'198.51.100.4' }), '1.2.3.4', 'plain --trust-proxy: CF-Connecting-IP first (behind Cloudflare a client cannot write it)');
  S.CFG.trustProxy = 'xff';
  eq(D('127.0.0.1', { 'cf-connecting-ip':'10.66.0.1', 'x-forwarded-for':'198.51.100.4' }), '198.51.100.4', 'srv-2.6.49 --trust-proxy xff: a CF-Connecting-IP written by the client (nginx and Caddy pass it on) is ignored -- five such connections from one address were keyed as five');
  eq(D('127.0.0.1', { 'cf-connecting-ip':'10.66.0.1' }), '127.0.0.1', '...even when no X-Forwarded-For came with it');
  eq(D('203.0.113.7', { 'x-forwarded-for':'1.2.3.4' }), '203.0.113.7', 'xff mode still believes nothing from a non-loopback peer');
  S.CFG.trustProxy = false;
});

/* === 17. srv-2.6.18 hosting hardening (plan H1): spectator cap, saves group cap + TTL, --bind === */
test('a room admits at most MAX_WATCHERS spectators; the next join gets a clear err', () => {
  if (!S.MAX_WATCHERS) throw new Error('MAX_WATCHERS not exposed (unpatched server/harness?)');
  S.handle({ ip:'127.0.0.1', sock: fakeSock() }, JSON.stringify({ t:'create', room:'SpecRoom', name:'SpecHost', pass:'sp' }));
  for (let i = 1; i <= S.MAX_WATCHERS; i++)
    S.handle({ ip:'127.0.0.1', sock: fakeSock() }, JSON.stringify({ t:'join', room:'SpecRoom', name:'W' + i, pass:'sp', spect: true }));
  const room = S.rooms.get('SpecRoom');
  eq((room.watchers || []).length, S.MAX_WATCHERS, 'cap fills exactly');
  const late = { ip:'127.0.0.1', sock: recSock() };
  S.handle(late, JSON.stringify({ t:'join', room:'SpecRoom', name:'Wlate', pass:'sp', spect: true }));
  eq((room.watchers || []).length, S.MAX_WATCHERS, 'the late spectator must not be admitted');
  assert(late.sock.msgs.some(m => m.t === 'err' && /Spectator limit/.test(m.msg || '')), 'the late spectator must get the limit err');
});

test('named saves cap at SAVES_PER_GROUP per password group; overwrite never counts; another group is unaffected', () => {
  if (!S.saves || !S.GAME_HANDLERS_saveMatch) throw new Error('saves/saveMatch not exposed');
  S.saves.clear();
  const mkRoom = ph => ({ name:'SaveRoom' + ph, passHash: ph, hasPass: true, hostToken:'tok' + ph, started: true, players: [{ name:'H' + ph }] });   // srv-2.6.52: a room without a password cannot save
  const rA = mkRoom('HA'), pA = { token:'tokHA', name:'HHA' };
  const sock = recSock(), connA = { sock };
  for (let i = 1; i <= S.SAVES_PER_GROUP; i++)
    S.GAME_HANDLERS_saveMatch(connA, rA, pA, { name: 'save' + i });
  eq(S.saves.size, S.SAVES_PER_GROUP, 'group A fills to the cap');
  S.GAME_HANDLERS_saveMatch(connA, rA, pA, { name: 'save-toomany' });
  eq(S.saves.size, S.SAVES_PER_GROUP, 'a 4th NEW save in the same group must be refused');
  assert(sock.msgs.some(m => m.t === 'err' && /room and password/.test(m.msg || '')), 'the refusal must name the group cap');
  S.GAME_HANDLERS_saveMatch(connA, rA, pA, { name: 'save1', overwrite: true });      // overwrite an existing name (srv-2.6.52: said out loud)
  eq(S.saves.size, S.SAVES_PER_GROUP, 'overwriting an existing save never counts against the cap');
  const rB = mkRoom('HB'), pB = { token:'tokHB', name:'HHB' };
  S.GAME_HANDLERS_saveMatch({ sock: recSock() }, rB, pB, { name: 'other-group' });
  eq(S.saves.size, S.SAVES_PER_GROUP + 1, 'a different password group has its own quota');
  assert(typeof S.saves.get('other-group').touchedAt === 'number', 'buildSave must stamp touchedAt (the TTL clock)');
  S.saves.clear();
});

test('sweepSaves expires only saves untouched past SAVE_TTL_MS', () => {
  if (!S.sweepSaves) throw new Error('sweepSaves not exposed');
  S.saves.clear();
  const now = Date.now();
  S.saves.set('ancient', { name:'ancient', passHash:'X', savedAt: 1, touchedAt: 1 });
  S.saves.set('legacy-no-touch', { name:'legacy-no-touch', passHash:'X', savedAt: 1 });                    // pre-2.6.18 shape: savedAt is the fallback clock
  S.saves.set('fresh', { name:'fresh', passHash:'X', savedAt: now, touchedAt: now });
  const n = S.sweepSaves(now);
  eq(n, 2, 'exactly the two stale saves expire');
  assert(!S.saves.has('ancient') && !S.saves.has('legacy-no-touch') && S.saves.has('fresh'), 'fresh survives, stale are gone');
  S.saves.clear();
});

test('CFG carries the --bind flag (default null = all interfaces) and the global ceiling exists', () => {
  assert(S.CFG && ('bind' in S.CFG), 'CFG.bind missing');
  eq(S.CFG.bind, null, 'default bind must be null (all interfaces -- LAN hosting unchanged)');
  assert(typeof S.MAX_CONN_TOTAL === 'number' && S.MAX_CONN_TOTAL >= 300, 'MAX_CONN_TOTAL must exist and exceed full legitimate load');
});

/* === 18. v2.6.19 uncertainty round: same-name overwrite from another password group must bounce === */
test('a save name owned by one password group cannot be overwritten (clobbered) from another', () => {
  S.saves.clear();
  const rA = { name:'ClA', passHash:'GH-A', hasPass:true, hostToken:'ta', started:true, players:[{ name:'A' }] };
  const rB = { name:'ClB', passHash:'GH-B', hasPass:true, hostToken:'tb', started:true, players:[{ name:'B' }] };
  S.GAME_HANDLERS_saveMatch({ sock: recSock() }, rA, { token:'ta', name:'A' }, { name: 'friday-game' });
  const spy = recSock();
  S.GAME_HANDLERS_saveMatch({ sock: spy }, rB, { token:'tb', name:'B' }, { name: 'friday-game' });
  assert(spy.msgs.some(m => m.t === 'err' && /another table/.test(m.msg || '')), 'the cross-group overwrite must be refused with the taken-name err');
  eq(S.saves.get('friday-game').passHash, 'GH-A', 'the original group keeps its save untouched');
  eq(S.saves.size, 1, 'no second save sneaks in under the same name');
  S.GAME_HANDLERS_saveMatch({ sock: recSock() }, rA, { token:'ta', name:'A' }, { name: 'friday-game', overwrite: true });
  eq(S.saves.get('friday-game').passHash, 'GH-A', 'the OWNING group may still overwrite its own save');
  S.saves.clear();
});

/* === 19. v2.6.20: --data-dir flag exists with an unchanged default === */
test('CFG carries dataDir (default null = beside the server file, the pre-2.6.20 behavior)', () => {
  assert(S.CFG && ('dataDir' in S.CFG), 'CFG.dataDir missing');
  eq(S.CFG.dataDir, null, 'default must be null so every existing local/LAN deployment is byte-identical in behavior');
});

/* === 20. v2.6.21: WS Origin allowlist -- default open, flag-gated, null and absent semantics === */
test('originOk: default accepts everything; with an allowlist only listed origins + absent headers pass', () => {
  if (!S.originOk) throw new Error('originOk not exposed');
  eq(S.originOk('https://evil.example'), true, 'flag unset (default) must accept all -- pre-2.6.21 behavior');
  S.CFG.origin = new Set(['https://elysium.cards', 'null']);
  eq(S.originOk('https://elysium.cards'), true, 'the deployed origin passes');
  eq(S.originOk('null'), true, "the literal 'null' (file:// downloaded client) passes when listed");
  eq(S.originOk(undefined), true, 'absent Origin (bots/non-browser tools) always passes');
  eq(S.originOk('https://evil.example'), false, 'an unlisted browser origin is rejected');
  S.CFG.origin = null;
  eq(S.originOk('https://evil.example'), true, 'restored default accepts again (CFG is live-flippable)');
});

/* === 21. v2.6.22: reserved-populated slots defend the room list against an empty-shell flood === */
test('a created room is populated at once (creator is seated); reservation is exposed and sane', () => {
  assert(typeof S.RESERVED_POPULATED === 'number' && S.RESERVED_POPULATED > 0, 'RESERVED_POPULATED must exist');
  assert(S.RESERVED_POPULATED < S.MAX_ROOMS, 'reservation must be a fraction of MAX_ROOMS, not all of it');
  S.rooms.clear();
  S.handle({ ip:'9.9.9.9', sock: fakeSock() }, JSON.stringify({ t:'create', room:'RealRoom', name:'Host', pass:'x' }));
  const r = S.rooms.get('RealRoom');
  assert(r && r.everPop === true, 'the creator seating themselves must mark the room everPop=true immediately');
  S.rooms.clear();
});

test('once MAX_ROOMS - RESERVED_POPULATED empty shells exist, a further empty-shell create is refused, protecting real-game slots', () => {
  S.rooms.clear();
  const cap = S.MAX_ROOMS - S.RESERVED_POPULATED;
  // forge empty shells directly (everPop=false, no seated players) to simulate an abandoned-room flood without socket plumbing
  for (let i = 0; i < cap; i++) S.rooms.set('shell' + i, { name:'shell' + i, passHash:'', players:[], watchers:[], everPop:false, created: Date.now() });
  eq(S.rooms.size, cap, 'preconditions: exactly the non-reserved capacity is filled with shells');
  const spy = recSock();
  S.handle({ ip:'8.8.8.8', sock: spy }, JSON.stringify({ t:'create', room:'OneMoreShellAttempt', name:'Troll', pass:'x' }));
  assert(!S.rooms.has('OneMoreShellAttempt'), 'the create must be refused while only reserved slots remain');
  assert(spy.msgs.some(m => m.t === 'err' && /idle rooms/.test(m.msg || '')), 'the refusal must explain idle-room pressure');
  eq(S.rooms.size, cap, 'no room was added');
  S.rooms.clear();
});

/* === 21. v2.6.23: the tournament admin bypasses the per-IP create throttle === */
test('an admin connection can create more than CREATE_MAX rooms; a plain connection still cannot', () => {
  const adm = { ip:'10.9.9.9', admin: true, sock: recSock() };
  for (let i = 1; i <= 6; i++)
    S.handle(adm, JSON.stringify({ t:'create', room:'Tourn' + i, name:'TO', pass:'t' }));
  let mine = 0; S.rooms.forEach((r, n) => { if (/^Tourn/.test(n)) mine++; });
  eq(mine, 6, 'the tournament organizer seats 6 tables from one IP without tripping the throttle');
  const pleb = { ip:'10.8.8.8', sock: recSock() };
  for (let i = 1; i <= 5; i++)
    S.handle(pleb, JSON.stringify({ t:'create', room:'Pleb' + i, name:'P', pass:'p' }));
  assert(pleb.sock.msgs.some(m => m.t === 'err' && /creation limit/.test(m.msg || '')), 'a non-admin still hits the 4/hour throttle');
  ['Tourn1','Tourn2','Tourn3','Tourn4','Tourn5','Tourn6','Pleb1','Pleb2','Pleb3','Pleb4'].forEach(n => S.rooms.delete(n));
});

/* === srv-2.6.25: B-54 client-error intake === */
test('errScrub strips control characters and caps length', () => {
  eq(S.errScrub('a\u0000b\u001fc\u007fd', 100), 'a b c d');
  eq(S.errScrub('x'.repeat(50), 10).length, 10);
  eq(S.errScrub(null, 10), '');
});

test('errRecord whitelists fields, coerces kind, caps the ring at ERR_RING_MAX=200 and keeps BOTH ring shapes (B-63)', () => {
  eq(S.errRecord(null), null);
  eq(S.errRecord('nope'), null);
  eq(S.ERR_RING_MAX, 200, 'the ring depth is a named 200, lockstep with the client\'s RING_MAX');
  const ring = []; for (let i = 0; i < 230; i++) ring.push({ t: 1723100000000 + i, m: 'line' + i + '\u0000x' });
  ring.push('bare old-client line\u0000!');
  const r = S.errRecord({ kind:'weird', ver:'2.6.60', msg:'m', evil:'dropped', ring,
    summary:{ mode:'online', libN:'53', cryptN:8, hand:7, cards:99, deckName:'C5\u0000!', extra:'dropped' } });
  eq(r.kind, 'crash', 'unknown kind coerces to crash');
  eq(r.evil, undefined, 'unknown top-level keys never reach the log');
  eq(r.ring.length, 200, 'ring capped at the last ERR_RING_MAX');
  eq(r.ring[199], 'bare old-client line !', 'a bare string stays a scrubbed string -- <=2.6.58 clients keep working');
  const obj = r.ring[198];
  eq(obj.m, 'line229 x', 'an {t,m} element keeps its scrubbed m');
  eq(obj.t, 1723100000229, '...and its FULL ms-epoch timestamp -- dInt, never |0 (int32 would wreck it)');
  eq(r.summary.libN, 53, 'numeric coercion');
  eq(r.summary.deckName, 'C5 !');
  eq(r.summary.extra, undefined, 'summary is a pick, not a passthrough');
  const rep = S.errRecord({ kind:'report', note:'n'.repeat(600) });
  eq(rep.kind, 'report'); eq(rep.note.length, 500, 'note capped');
  eq(S.errRecord({ kind:'report', summary:{ ver:'2.6.55' } }).ver, '2.6.55', 'ver falls back to summary.ver -- the digest histogram must never show ? for reports');
  eq(S.errRecord({ kind:'report', summary:{ mode:'online' } }).mode, 'online', 'mode gets the same two-shape fallback');
});

test('dumpRecord: whitelist at EVERY level -- unknown keys dropped, caps enforced, dInt coercion (B-63)', () => {
  eq(S.dumpRecord(null), null); eq(S.dumpRecord('x'), null); eq(S.dumpRecord({}), null, 'an empty dump is dropped, not stored');
  const board = []; for (let i = 0; i < 650; i++) board.push({ id:'c'+i, z:'ready', s:1, x:1.9, y:2, n:'Name'+i, evil:'x' });
  const hand = []; for (let i = 0; i < 130; i++) hand.push('H' + i);
  const d = S.dumpRecord({
    game:{ turn:'3', phase:2, activeSeat:1, mySeat:null, deckName:'D\u0000!', libN:'53', cryptN:9, handN:7,
      seats:[{ s:1, name:'A\u0000', pool:11, evil:1 }, { s:2, name:'B', pool:null, out:true }], hand, board, evil:'drop' },
    env:{ ua:'UA', screen:'1280x800', dpr:2.625, lang:'sv-SE', uptimeMs:3600000000,
      ws:{ connected:1, status:'in', reconnects:'2', lastMsgAgoMs:150, evil:9 },
      db:{ loaded:true, cards:4159, source:'KRCG' },
      storage:{ usedKB:1200, quotaKB:50000 },
      decks:[{ name:'Poison', crypt:0, library:7, warn:1, evil:'x' }, { name:'OK', crypt:12, library:60, warn:0, era:'v5' }],
      settings:{ autoLock:true, animSpeed:1.2564, defaultView:'normal', note:'N\u0000!', sfxIndiv:{ unlock:150 }, tutDone:[1,2],
                 'bad key!':1, ['k'.repeat(30)]:1, inf:Infinity, evil:1 }, evil:'drop' },
    evil:'drop' });
  eq(d.evil, undefined); eq(d.game.evil, undefined); eq(d.env.evil, undefined, 'unknown keys never reach disk at any level');
  eq(d.game.turn, 3, 'string numerics coerce'); eq(d.game.mySeat, null, 'a null mySeat (spectator) survives AS null');
  eq(d.game.board.length, 600, 'board capped at 600'); eq(d.game.hand.length, 120, 'hand capped at 120');
  eq(d.game.board[0].evil, undefined, 'board entries are picked field-by-field'); eq(d.game.board[0].x, 1, 'coords floor to ints');
  eq(d.game.seats[0].evil, undefined); eq(d.game.seats[0].name, 'A ', 'seat names scrubbed');
  eq(d.game.seats[1].out, 1); eq(d.game.seats[1].pool, null, 'an unknown opponent pool stays null');
  eq(d.game.deckName, 'D !');
  eq(d.env.uptimeMs, 3600000000, 'a multi-day uptime survives whole -- dInt, never |0');
  eq(d.env.ws.evil, undefined); eq(d.env.ws.reconnects, 2); eq(d.env.ws.lastMsgAgoMs, 150);
  eq(d.env.dpr, 2.63, 'dpr rounded to two decimals');
  eq(d.env.decks.length, 2); eq(d.env.decks[0].evil, undefined); eq(d.env.decks[0].warn, 1); eq(d.env.decks[1].era, 'v5');
  const sg = d.env.settings;
  eq(sg.autoLock, true, 'settings: booleans pass natively (srv-2.6.30 shape gate)');
  eq(sg.animSpeed, 1.256, 'settings: finite numbers pass, 3-dp rounded');
  eq(sg.defaultView, 'normal', 'settings: strings pass'); eq(sg.note, 'N !', '...errScrub applied');
  eq(sg.sfxIndiv, undefined, 'settings: object values dropped'); eq(sg.tutDone, undefined, 'settings: array values dropped');
  eq(sg['bad key!'], undefined, 'settings: pattern-violating keys dropped');
  eq(sg['k'.repeat(30)], undefined, 'settings: over-long keys dropped');
  eq(sg.inf, undefined, 'settings: non-finite numbers dropped');
  eq(sg.evil, 1, 'settings: the shape IS the whitelist -- a well-shaped unknown key passes by design (the field set is client-defined)');
  const wide = {}; for (let i = 0; i < 80; i++) wide['k' + i] = true;
  eq(Object.keys(S.dumpRecord({ env:{ settings: wide } }).env.settings).length, 64, 'settings capped at 64 entries (srv-2.7.2; 48 before)');
  eq(S.dumpRecord({ env:{ settings:{ f:function(){} } } }).env.settings, undefined, 'a settings bag with nothing shaped right contributes no settings key');
});

test('dumpRecord: a face-down stub without n stays nameless -- the server never invents the field (B-63/T4 note: the filter itself is client-side)', () => {
  const d = S.dumpRecord({ game:{ board:[{ id:'r2', z:'ready', s:2, x:1, y:1, fd:1 }] } });
  const e = d.game.board[0];
  eq(e.fd, 1); eq(e.n, undefined, 'no n in, no n out');
  eq(e.s, 2); eq(e.z, 'ready');
});

test('errRecord passes the dump through dumpRecord and keeps the degrade-ladder flags (B-63)', () => {
  const r = S.errRecord({ kind:'report', ver:'2.6.60', dump:{ game:{ turn:1 }, junk:1 }, dumpErr:1 });
  assert(r.dump && r.dump.game && r.dump.game.turn === 1, 'the dump rides the record');
  eq(r.dump.junk, undefined, '...whitelisted on the way');
  eq(r.dumpErr, 1, 'dumpErr survives -- the report that arrived despite a client-side dump throw');
  eq(S.errRecord({ kind:'report', dumpTrunc:1 }).dumpTrunc, 1, 'dumpTrunc survives -- the ladder dropped the dump to fit');
  eq(S.errRecord({ kind:'report', dump:'nope' }).dump, undefined, 'a non-object dump is dropped');
  eq(S.errRecord({ kind:'crash', msg:'x' }).dump, undefined, 'a plain crash carries no dump field');
});

test('handleClientError: a valid post answers 204 and records one strike for the derived ip', () => {
  const { EventEmitter } = require('events');
  S.ipErrs.clear();
  const req = new EventEmitter();
  req.socket = { remoteAddress: '203.0.113.7' }; req.headers = {}; req.destroy = () => {};
  const res = { code: 0, writeHead(c){ this.code = c; }, end(){ this.ended = true; } };
  S.handleClientError(req, res);
  req.emit('data', Buffer.from(JSON.stringify({ kind:'crash', ver:'2.6.55', msg:'boom' })));
  req.emit('end');
  eq(res.code, 204);
  const ip = S.deriveIp('203.0.113.7', {});
  eq((S.ipErrs.get(ip) || []).length, 1, 'exactly one strike recorded');
});

test('handleClientError: the 11th post inside the window is swallowed -- 204, no new strike', () => {
  const { EventEmitter } = require('events');
  S.ipErrs.clear();
  const ip = S.deriveIp('203.0.113.8', {});
  let last = null;
  for (let i = 0; i < 12; i++) {
    const req = new EventEmitter();
    req.socket = { remoteAddress: '203.0.113.8' }; req.headers = {}; req.destroy = () => {};
    last = { code: 0, writeHead(c){ this.code = c; }, end(){} };
    S.handleClientError(req, last);
    req.emit('data', Buffer.from(JSON.stringify({ kind:'crash', msg:'flood ' + i })));
    req.emit('end');
  }
  eq(last.code, 204, 'no probing feedback: the limited post still gets 204');
  eq((S.ipErrs.get(ip) || []).length, S.ERR_MAX, 'strikes freeze at ERR_MAX -- posts beyond it are dropped, not recorded');
});

test('handleClientError: an oversized body is destroyed without a response or a strike', () => {
  const { EventEmitter } = require('events');
  S.ipErrs.clear();
  const req = new EventEmitter();
  let destroyed = false;
  req.socket = { remoteAddress: '203.0.113.9' }; req.headers = {}; req.destroy = () => { destroyed = true; };
  const res = { code: 0, writeHead(c){ this.code = c; }, end(){} };
  S.handleClientError(req, res);
  req.emit('data', Buffer.alloc(S.ERR_BODY_MAX + 1));
  req.emit('end');
  assert(destroyed, 'the request is destroyed at the cap');
  eq(res.code, 0, 'no response is handed to an oversized post');
  const ip = S.deriveIp('203.0.113.9', {});
  eq((S.ipErrs.get(ip) || []).length, 0, 'no strike either -- the body never reached parsing');
});

test('deck: a tournament-locked room refuses illegal sizes; casual rooms accept intro decks', () => {
  const p = { name:'T', sock: fakeSock() };
  const room = { started:false, tournLock:true, players:[p], watchers:[] };
  const conn = { sock: p.sock };
  S.GAME_HANDLERS.deck(conn, room, p, { t:'deck', name:'FB', crypt:[{name:'V',qty:6}], library:[{name:'C',qty:30},{name:'D',qty:19}] });
  assert(!p.game, 'the First Blood shape (6/49) is not stored in a tournLock room');
  S.GAME_HANDLERS.deck(conn, room, p, { t:'deck', name:'OK', crypt:[{name:'V',qty:12}], library:[{name:'C',qty:30},{name:'D',qty:30}] });
  assert(p.game && p.game.deckCrypt.length===12 && p.game.deckLib.length===60, 'a legal 12/60 deck loads');
  const p2 = { name:'U', sock: fakeSock() }; room.players.push(p2);
  S.GAME_HANDLERS.deck({sock:p2.sock}, room, p2, { t:'deck', name:'Big', crypt:[{name:'V',qty:12}], library:[{name:'C',qty:30},{name:'D',qty:30},{name:'E',qty:30},{name:'F',qty:1}] });
  assert(!p2.game, '91 library is refused in a tournLock room');
  const room2 = { started:false, players:[], watchers:[] };
  const p3 = { name:'W', sock: fakeSock() };
  S.GAME_HANDLERS.deck({sock:p3.sock}, room2, p3, { t:'deck', name:'FB', crypt:[{name:'V',qty:6}], library:[{name:'C',qty:30},{name:'D',qty:19}] });
  assert(p3.game && p3.game.deckLib.length===49, 'a casual room accepts the intro-product shape');
});

test('expandDeck lockstep: a single qty:90 entry expands fully and the meme deck loads in a tournLock room', () => {
  const p = { name:'M', sock: fakeSock() };
  const room = { started:false, tournLock:true, players:[p], watchers:[] };
  S.GAME_HANDLERS.deck({sock:p.sock}, room, p, { t:'deck', name:'Meme', crypt:[{name:'Tupdog',qty:12}], library:[{name:'Computer Hacking',qty:90}] });
  assert(p.game && p.game.deckCrypt.length===12 && p.game.deckLib.length===90, '12/90 loads under the lock (the old 30-cap made this 12/30 and refusable)');
});

test('serverErrRecord: the server reports on itself with the same caps and shape family', () => {
  const r = S.serverErrRecord('uncaught', new Error('boom\u0000!'));
  eq(r.kind, 'server'); eq(r.src, 'uncaught');
  eq(r.msg, 'boom !', 'control chars scrubbed');
  assert(r.ver && r.stack && r.ts, 'version, stack and timestamp ride along');
  eq(S.serverErrRecord('unhandled', 'plain string').msg, 'plain string', 'non-Error reasons survive');
  assert(!(() => { S.errAppend(r); return false; })(), 'errAppend is a safe no-throw under the harness fs stub');
});

test('handleLogFetch: 404-uniform without a key, on a wrong key, and under lockout; 200 with the right key', () => {
  function fReq(url, ipAddr){ return { url, socket:{ remoteAddress: ipAddr }, headers:{} }; }
  function fRes(){ return { code:0, hdr:null, body:'', writeHead(c,h){ this.code=c; this.hdr=h||{}; }, end(b){ this.body=String(b||''); } }; }
  const saved = S.CFG.adminPassHash;
  S.CFG.adminPassHash = null; S.ipLogAuth.clear();
  let r = fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=whatever', '198.51.100.1'), r);
  eq(r.code, 404, 'no --admin-pass => the route does not exist');
  S.CFG.adminPassHash = S.passHash('s3cr3t');
  r = fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=wrong', '198.51.100.1'), r);
  eq(r.code, 404, 'wrong key is indistinguishable from no route');
  const ip = S.deriveIp('198.51.100.1', {});
  eq((S.ipLogAuth.get(ip)||[]).length, 1, 'the failure recorded a strike');
  r = fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=s3cr3t', '198.51.100.1'), r);
  eq(r.code, 200, 'the right key reads the log');
  assert(/text\/plain/.test(r.hdr['Content-Type']), 'served as plain text');
  assert(!r.hdr['Content-Disposition'], 'inline by default (select-and-copy)');
  r = fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=s3cr3t&dl=1', '198.51.100.1'), r);
  assert(/attachment/.test(r.hdr['Content-Disposition']||''), 'dl=1 downloads as .txt');
  for (let i = 0; i < 12; i++){ const x=fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=bad'+i, '198.51.100.2'), x); }
  r = fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=s3cr3t', '198.51.100.2'), r);
  eq(r.code, 404, 'lockout holds even against the CORRECT key -- brute force buys nothing');
  S.CFG.adminPassHash = saved; S.ipLogAuth.clear();
});

test('maintenance: auto-expiry reopens, the notice composes, and the HTTP control arms/broadcasts/clears', () => {
  const saved = S.CFG.adminPassHash;
  S.CFG.adminPassHash = S.passHash('s3cr3t'); S.ipLogAuth.clear();
  S._maint = { until: Date.now() - 1000, msg: 'old' };
  eq(S.maintActive(), false, 'a past window expires itself');
  eq(S._maint, null, '...and clears the state');
  S._maint = { until: Date.now() + 2 * 3600000, msg: 'Update tonight 21:00.' };
  assert(/Update tonight 21:00\./.test(S.maintNotice()) && /2 hour/.test(S.maintNotice()), 'custom message + rounded time ride the notice');
  const rsock = recSock();
  const room = { name:'Rmaint', started:true, players:[{ name:'A', sock: rsock }], watchers:[] };
  S.rooms.set('Rmaint', room);
  function fReq(url){ return { url, socket:{ remoteAddress:'198.51.100.9' }, headers:{} }; }
  function fRes(){ return { code:0, body:'', writeHead(c){ this.code=c; }, end(b){ this.body=String(b||''); } }; }
  let r = fRes(); S.handleMaintenance(fReq('/admin/maintenance?key=wrong&on=1'), r);
  eq(r.code, 404, 'wrong key: 404-uniform, nothing armed by it');
  r = fRes(); S.handleMaintenance(fReq('/admin/maintenance?key=s3cr3t&on=1&hours=1&msg=Drain%20test'), r);
  eq(r.code, 200, 'arming answers 200');
  assert(S.maintActive() && /Drain test/.test(S.maintNotice()), 'the window is armed with the message');
  assert(rsock.msgs.some(m => m.t === 'sys' && /Drain test/.test(m.msg)), 'every room got the sys broadcast at arming');
  r = fRes(); S.handleMaintenance(fReq('/admin/maintenance?key=s3cr3t'), r);
  assert(/"active":true/.test(r.body), 'status reads back armed');
  r = fRes(); S.handleMaintenance(fReq('/admin/maintenance?key=s3cr3t&off=1'), r);
  assert(/"active":false/.test(r.body) && !S.maintActive(), 'off clears the window');
  S.rooms.delete('Rmaint'); S.CFG.adminPassHash = saved; S.ipLogAuth.clear(); S._maint = null;
});


/* === srv-2.6.38: an oust pays the LIVE predator and hands the turn on (bot-project spec, 21 Sep 2026) === */
function oustTable(n){
  S.rooms.clear(); const cs = [];
  for (let k = 0; k < n; k++){ const c = { ip:'127.0.0.' + (k + 1), sock: recSock() }; cs.push(c);
    S.handle(c, JSON.stringify(k ? { t:'join', room:'OU', pass:'', name:'P' + (k + 1) } : { t:'create', room:'OU', name:'P1', lobby:true })); }
  const room = [...S.rooms.values()][0]; room.started = true; room.turnSeat = 1; cs.forEach(c => { c.sock.msgs.length = 0; });
  return { room, cs };
}
const later = (room, ms) => room.players.forEach(p => { if (p.outAt) p.outAt -= (ms || 60000); });   // srv-2.6.57: what fell before fell a while ago (two ousts within one event have a rule of their own)
test('srv-2.6.38 bounty: the ring predecessor is skipped when it is already OUT -- VP and the bounty verb go to the live predator, never to a dead seat', () => {
  const { room, cs } = oustTable(4);
  S.handle(cs[1], JSON.stringify({ t:'bounty' }));                  // P2 falls: predator P1
  eq(room.players[0].vp, 1); assert(cs[0].sock.msgs.some(x => x.t === 'bounty' && x.from === 'P2'));
  cs.forEach(c => { c.sock.msgs.length = 0; }); later(room);
  S.handle(cs[2], JSON.stringify({ t:'bounty' }));                  // P3 falls: its ring predecessor P2 is OUT
  eq(room.players[1].vp || 0, 0, 'the dead seat gets nothing'); eq(room.players[0].vp, 2, 'the live predator does');
  assert(cs[0].sock.msgs.some(x => x.t === 'bounty' && x.from === 'P3'), 'and receives the verb'); assert(!cs[1].sock.msgs.some(x => x.t === 'bounty'));
  assert(cs[3].sock.msgs.some(x => x.t === 'sys' && /go to P1\./.test(x.msg)), 'the table is told the right name');
});
test('srv-2.6.38 hostOust: same rule; a VACANT predecessor is still in the game and stays the predator; the last seat standing pays nobody', () => {
  const { room, cs } = oustTable(3);
  room.players[1].out = true;
  S.handle(cs[0], JSON.stringify({ t:'hostOust', seat: 3 }));
  eq(room.players[0].vp, 2, 'P3\'s live predator is P1 (P2 is out), and P1 is the last one remaining (srv-2.6.55: one more VP)'); eq(room.players[1].vp || 0, 0);
  const t2 = oustTable(3); t2.room.players[1].vacant = true;
  S.handle(t2.cs[2], JSON.stringify({ t:'bounty' })); eq(t2.room.players[1].vp, 1, 'vacant is not out -- unchanged behaviour');
  const t3 = oustTable(2); t3.room.players[0].out = true;
  S.handle(t3.cs[1], JSON.stringify({ t:'bounty' })); eq(t3.room.players[0].vp || 0, 0, 'nobody left: no VP to a dead seat');
  assert(t3.cs[1].sock.msgs.some(x => x.t === 'sys' && /^P2 was ousted\.$/.test(x.msg)));
});
test('srv-2.6.38 turn: an oust of the seat that HOLDS the turn hands it to the next live seat, after the roster; the ousted seat\'s late pass is refused; an oust of any other seat leaves the turn alone', () => {
  const { room, cs } = oustTable(4);
  room.players[1].out = true;                                        // P2 already gone -> P1's successor is P3
  S.handle(cs[0], JSON.stringify({ t:'bounty' }));                  // P1 falls on its OWN turn
  eq(room.turnSeat, 3, 'nextLiveSeat, as hostPass would');
  const seq = cs[2].sock.msgs.filter(x => x.t === 'roster' || x.t === 'turn').map(x => x.t).join('>'); eq(seq, 'roster>turn', 'clients learn why before they learn what');
  const tm = cs[2].sock.msgs.find(x => x.t === 'turn'); eq(tm.seat, 3); eq(tm.who, 'P3');
  cs[0].sock.msgs.length = 0; S.handle(cs[0], JSON.stringify({ t:'pass' }));   // the bot passes by itself since v0.6.140
  eq(cs[0].sock.msgs.filter(x => x.t === 'err').length, 0, 'an ousted seat\'s late pass is expected: SILENT (live: it was an err in every bot trace)'); eq(room.turnSeat, 3, 'and the turn is never advanced twice');
  cs[3].sock.msgs.length = 0; S.handle(cs[3], JSON.stringify({ t:'pass' })); assert(cs[3].sock.msgs.some(x => x.t === 'err'), 'a LIVE seat passing out of turn is still refused out loud (v2.5.64)');
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[3], JSON.stringify({ t:'bounty' })); eq(room.turnSeat, 3, 'P4 did not hold the turn'); assert(!cs[2].sock.msgs.some(x => x.t === 'turn'));
  const h = oustTable(3); h.room.turnSeat = 2; S.handle(h.cs[0], JSON.stringify({ t:'hostOust', seat: 2 })); eq(h.room.turnSeat, 3, 'the host\'s oust of the turn holder does the same');
  const last = oustTable(2); last.room.players[1].out = true; S.handle(last.cs[0], JSON.stringify({ t:'bounty' })); eq(last.room.turnSeat, 1, 'nobody to hand it to: the marker stays');
});

/* === srv-2.6.43: THE BOT TEMPO (spec-bot-tempo-2026-09-27) + the knowledge statics + the snapshot it exposed === */
test('srv-2.6.43 botcfg: any seated HUMAN sets the table tempo (lobby or game), validated and merged (absent keeps, none yet = Standard / 3 s), stored whole, broadcast whole to everyone incl. the sender; a bot is ignored; nothing valid = nothing sent', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.4.0.1', sock: recSock() }, cB = { ip:'10.4.0.2', sock: recSock() }, cBot = { ip:'10.4.0.3', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'T1', name:'Alice', lobby:true }));
  S.handle(cB, JSON.stringify({ t:'join', room:'T1', pass:'', name:'Bob' }));
  S.handle(cBot, JSON.stringify({ t:'join', room:'T1', pass:'', name:'B1', bot:true }));
  const room = [...S.rooms.values()][0]; eq(room.started, false, 'still the lobby'); eq(room.botcfg, undefined, 'a fresh room has no tempo stored');
  const last = c => c.sock.msgs.filter(x => x.t === 'botcfg').slice(-1)[0];
  S.handle(cB, JSON.stringify({ t:'botcfg', tempo:'adaptive' }));                    // a NON-host human, in the lobby, a partial write
  eq(JSON.stringify(room.botcfg), JSON.stringify({ tempo:'adaptive', waitSecs:3, who:'Bob' }), 'merged onto Standard / 3 s, the setter named');
  for (const c of [cA, cB, cBot]) eq(JSON.stringify(last(c)), JSON.stringify({ t:'botcfg', tempo:'adaptive', waitSecs:3, who:'Bob' }), 'everyone gets the WHOLE state -- the sender too (an idempotent echo)');
  S.handle(cA, JSON.stringify({ t:'botcfg', waitSecs: 12.7 })); eq(room.botcfg.waitSecs, 8, 'clamped to 8'); eq(room.botcfg.tempo, 'adaptive', 'the absent tempo kept'); eq(room.botcfg.who, 'Alice');
  S.handle(cA, JSON.stringify({ t:'botcfg', waitSecs: 2.46 })); eq(room.botcfg.waitSecs, 2.5, 'tenths of a second');
  S.handle(cA, JSON.stringify({ t:'botcfg', waitSecs: '0.2' })); eq(room.botcfg.waitSecs, 1, 'a numeric string is a number; clamped to 1');
  const n0 = cB.sock.msgs.length;
  for (const bad of [{ tempo:'fast' }, { tempo:'TURN' }, { tempo:'__proto__' }, { waitSecs:'x' }, { waitSecs:' ' }, { waitSecs:null }, { waitSecs:true }, {}])
    S.handle(cA, JSON.stringify(Object.assign({ t:'botcfg' }, bad)));
  eq(cB.sock.msgs.length, n0, 'nothing valid -> nothing stored, nothing broadcast'); eq(room.botcfg.tempo, 'adaptive'); eq(room.botcfg.waitSecs, 1);
  S.handle(cA, JSON.stringify({ t:'botcfg', tempo:'fast', waitSecs: 4 })); eq(room.botcfg.tempo, 'adaptive', 'an invalid field is ignored...'); eq(room.botcfg.waitSecs, 4, '...the valid one lands');
  S.handle(cBot, JSON.stringify({ t:'botcfg', tempo:'turn' })); eq(room.botcfg.tempo, 'adaptive', 'a BOT never sets the table tempo');
  S.handle(cA, JSON.stringify({ t:'botcfg', tempo:'turn' })); eq(room.botcfg.tempo, 'turn'); eq(room.botcfg.waitSecs, 4, 'turn keeps the wait for when the table leaves it');
  const w = { ip:'10.4.0.9', sock: recSock() }; S.handle(w, JSON.stringify({ t:'join', room:'T1', pass:'', name:'Watcher', spect:true }));
  w.sock.msgs.length = 0; S.handle(w, JSON.stringify({ t:'botcfg', tempo:'standard' }));
  assert(w.sock.msgs.some(x => x.t === 'err' && /only chat/.test(x.msg)), 'a spectator is refused'); eq(room.botcfg.tempo, 'turn');
});
test('srv-2.6.43 botcfg reaches a LATE JOINER right after `joined` -- in the lobby (bots are added there) and mid-game; a room without one sends none', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.4.1.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'T2', name:'Alice', lobby:true }));
  const cB = { ip:'10.4.1.2', sock: recSock() }; S.handle(cB, JSON.stringify({ t:'join', room:'T2', pass:'', name:'B1', bot:true }));
  eq(cB.sock.msgs.filter(x => x.t === 'botcfg').length, 0, 'nothing stored -> nothing replayed (a bot without botcfg keeps its own clocks)');
  S.handle(cA, JSON.stringify({ t:'botcfg', tempo:'standard', waitSecs:5 }));
  const cC = { ip:'10.4.1.3', sock: recSock() }; S.handle(cC, JSON.stringify({ t:'join', room:'T2', pass:'', name:'B2', bot:true }));
  const seq = cC.sock.msgs.map(x => x.t); const ij = seq.indexOf('joined'), ib = seq.indexOf('botcfg'), il = seq.indexOf('lobby');
  assert(ij >= 0 && ib > ij && il > ib, 'joined > botcfg > lobby: ' + seq.join(','));
  eq(cC.sock.msgs[ib].waitSecs, 5); eq(cC.sock.msgs[ib].who, 'Alice', 'the stored setter rides along');
  const room = [...S.rooms.values()][0]; room.started = true;
  const cD = { ip:'10.4.1.4', sock: recSock() }; S.joinReply(cD.sock, room, room.players[1]);
  assert(cD.sock.msgs.some(x => x.t === 'botcfg' && x.tempo === 'standard' && x.waitSecs === 5), 'mid-game too');
});
test('srv-2.6.43 the twin rule, server side: botcfgMerge -- partial writes, clamps, tenths, the Standard / 3 s base', () => {
  const M = S.botcfgMerge;
  eq(JSON.stringify(M('turn', undefined, null)), JSON.stringify({ tempo:'turn', waitSecs:3 }));
  eq(JSON.stringify(M(undefined, 7.04, { tempo:'adaptive', waitSecs:2 })), JSON.stringify({ tempo:'adaptive', waitSecs:7 }));
  eq(M(undefined, undefined, null), null); eq(M('nope', 'nope', null), null);
  eq(M(undefined, -3, null).waitSecs, 1); eq(M(undefined, Infinity, null), null, 'not finite = not a value');
});
test('srv-2.6.43 GET statics: the knowledge layer\'s two files ride the SAME exact-match set as the bot and cardfx; nothing near them does', () => {
  const B = S.BOT_STATICS; assert(B instanceof Set, 'BOT_STATICS exposed');
  for (const u of ['/elysium-bot.js', '/elysium-cardfx.json', '/elysium-twd-profile.json', '/elysium-twd-archetypes.json', '/elysium-cards.json', '/elysium-cards.js']) assert(B.has(u), u);   // srv-2.7.4: and the shared card file, both of its twins
  for (const u of ['/elysium-twd-profile.json.bak', '/elysium-twd-profile.js', '/elysium-twd-profile.json%2F..', '/ELYSIUM-TWD-PROFILE.JSON', '/elysium-twd-profile.json?x=1', '/elysium-cards.json.bak', '/vtes.json', '/elysium-rules.js']) assert(!B.has(u), u + ' is not served');
  eq(B.size, 6);
});
test('srv-2.6.43 the room snapshot round-trips what it used to drop: boardMode, refHash, matchMins, everPop, botcfg and the bot flag; a legacy record with players counts as populated', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.4.2.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'T3', name:'Alice', lobby:true, boardMode:'classic', refPass:'ref!', minutes: 90 }));
  const cB = { ip:'10.4.2.2', sock: recSock() }; S.handle(cB, JSON.stringify({ t:'join', room:'T3', pass:'', name:'B1', bot:true }));
  S.handle(cA, JSON.stringify({ t:'botcfg', tempo:'adaptive', waitSecs: 2.5 }));
  const room = [...S.rooms.values()][0];
  eq(room.boardMode, 'classic'); assert(room.refHash, 'a referee password'); assert(room.everPop, 'populated');
  const back = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room))));   // through JSON, exactly as the disk sees it
  eq(back.boardMode, 'classic', 'a restored Classic table stays Classic (joinReply defaulted it to structured)');
  eq(back.refHash, room.refHash, 'the referee password survives');
  eq(back.matchMins, room.matchMins, 'the match length survives'); assert(back.matchMins >= 5, 'the create path stored it: ' + room.matchMins);
  eq(back.everPop, true, 'a restored table is not a never-seated shell -- the 10-minute squatter sweep left it alone only if someone rejoined in time');
  eq(JSON.stringify(back.botcfg), JSON.stringify({ tempo:'adaptive', waitSecs:2.5, who:'Alice' }), 'the tempo survives');
  eq(back.players[1].bot, true, 'the bot is still a bot'); eq(back.players[0].bot, undefined, 'the human is still a human');
  eq(S.humansLeft(back), 1, 'so the census holds across a restart');
  const legacy = JSON.parse(JSON.stringify(S.roomSnap(room))); delete legacy.everPop; delete legacy.boardMode; delete legacy.botcfg; legacy.players.forEach(p => delete p.bot);
  const lb = S.roomUnsnap(legacy);
  eq(lb.everPop, true, 'a pre-2.6.43 record with players WAS populated'); eq(lb.boardMode, 'structured', 'unknown mode falls back as the create path would'); eq(lb.botcfg, null);
  eq(S.roomUnsnap(Object.assign({}, legacy, { players: [] })).everPop, false, 'an empty legacy shell stays sweepable');
  eq(S.roomUnsnap(Object.assign({}, legacy, { botcfg: { tempo:'warp', waitSecs:'x' } })).botcfg, null, 'a garbled stored tempo is dropped, not trusted');
  eq(S.roomUnsnap(Object.assign({}, legacy, { matchMins: 9999 })).matchMins, 0, 'matchMins validated like the create path');
});
test('srv-2.6.43 a reconnecting bot keeps its flag -- by token and by name; a name-reclaim marks the room populated', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.4.3.1', sock: recSock() }; S.handle(cA, JSON.stringify({ t:'create', room:'T4', name:'Alice', lobby:true }));
  const cB = { ip:'10.4.3.2', sock: recSock() }; S.handle(cB, JSON.stringify({ t:'join', room:'T4', pass:'', name:'B1', bot:true }));
  const room = [...S.rooms.values()][0]; const p = room.players[1]; const tok = p.token;
  delete p.bot; S.drop(cB);                                                     // exactly the state a pre-2.6.43 restart restored
  const cB2 = { ip:'10.4.3.2', sock: recSock() }; S.handle(cB2, JSON.stringify({ t:'join', room:'T4', pass:'', name:'B1', bot:true, token: tok }));
  eq(p.bot, true, 'the token path re-reads the self-declaration');
  delete p.bot; S.drop(cB2); room.everPop = false;
  const cB3 = { ip:'10.4.3.2', sock: recSock() }; S.handle(cB3, JSON.stringify({ t:'join', room:'T4', pass:'', name:'B1', bot:true }));
  eq(p.bot, true, 'the name-reclaim path too'); eq(room.everPop, true, 'and a reclaimed seat marks the room real');
  const cH = { ip:'10.4.3.5', sock: recSock() }; S.handle(cH, JSON.stringify({ t:'join', room:'T4', pass:'', name:'Hugo' }));
  eq(room.players[2].bot, undefined, 'a human never becomes a bot by omission');
});

/* ---------- srv-2.6.44: THE TABLE IS SET (the room option tableSetup) ---------- */
const DECK44 = { t:'deck', library:[{ name:'Govern the Unaligned', qty:30 }, { name:'Deflection', qty:30 }], crypt:[{ name:'Gratiano', qty:12 }], name:'D' };
test('srv-2.6.44 tableSetup: a Classic room created with it stores it and tells every client -- the creator, a late joiner, a spectator, and everyone again at start; the Classic deal itself is untouched', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.5.1.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TS1', name:'Alice', lobby:true, boardMode:'classic', tableSetup:true }));
  const room = S.rooms.get('TS1');
  eq(room.tableSetup, true, 'create stores the option');
  eq(cA.sock.msgs.find(m => m.t === 'joined').tableSetup, true, 'the creator hears it in joined');
  const cB = { ip:'10.5.1.2', sock: recSock() }; S.handle(cB, JSON.stringify({ t:'join', room:'TS1', pass:'', name:'Bob' }));
  eq(cB.sock.msgs.find(m => m.t === 'joined').tableSetup, true, 'a later joiner hears it');
  const cW = { ip:'10.5.1.3', sock: recSock() }; S.handle(cW, JSON.stringify({ t:'join', room:'TS1', pass:'', name:'Wanda', spect:true }));
  const jw = cW.sock.msgs.find(m => m.t === 'joined'); eq(jw.spect, true); eq(jw.tableSetup, true, 'a spectator hears it');
  S.handle(cA, JSON.stringify(DECK44)); S.handle(cB, JSON.stringify(DECK44));
  S.handle(cA, JSON.stringify({ t:'seat', seat:1 })); S.handle(cB, JSON.stringify({ t:'seat', seat:2 }));
  cA.sock.msgs.length = 0; cB.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'start' }));
  eq(room.started, true, 'the game started');
  for (const c of [cA, cB]) {
    const st = c.sock.msgs.find(m => m.t === 'started'); assert(st, 'started arrived'); eq(st.tableSetup, true, 'started carries it'); eq(st.boardMode, 'classic');
    const d = c.sock.msgs.find(m => m.t === 'dealt'); assert(d, 'dealt arrived');
    eq(d.hand.length, 7, 'seven cards'); eq(d.unc.length, 0, 'and NO uncontrolled: the Classic deal is exactly what it was -- the four setup cards are the client\'s own drawCrypt verbs');
    eq(d.crypt, 12, 'the whole crypt is still on the server');
  }
  // the four setup draws are the ordinary verb: private, one card each, nothing broadcast
  cA.sock.msgs.length = 0; cB.sock.msgs.length = 0;
  for (let i = 0; i < 4; i++) S.handle(cA, JSON.stringify({ t:'drawCrypt' }));
  const drews = cA.sock.msgs.filter(m => m.t === 'drew');
  eq(drews.length, 4); assert(drews.every(m => m.zone === 'uncontrolled' && m.kind === 'crypt'), 'four uncontrolled crypt cards'); eq(drews[3].crypt, 8, 'pile count follows');
  eq(cB.sock.msgs.length, 0, 'the other seat hears nothing about them (they see the cards through the board push, as with a hand-made setup)');
});
test('srv-2.6.44 tableSetup is Classic-only and strict: a Structured room, a room created without it, and a non-boolean value never carry it -- an old client\'s create is unchanged', () => {
  S.rooms.clear(); S.ipFails.clear();
  const mk = (name, extra) => { const c = { ip:'10.5.2.' + (S.rooms.size + 1), sock: recSock() }; S.handle(c, JSON.stringify(Object.assign({ t:'create', room:name, name:'H' + name, lobby:true }, extra))); return c; };
  const cases = [['Struct', { boardMode:'structured', tableSetup:true }], ['Plain', { boardMode:'classic' }], ['Str', { boardMode:'classic', tableSetup:'yes' }], ['One', { boardMode:'classic', tableSetup:1 }], ['Legacy', {}]];
  for (const [name, extra] of cases) {
    const c = mk(name, extra), room = S.rooms.get(name), j = c.sock.msgs.find(m => m.t === 'joined');
    eq(room.tableSetup, false, name + ': not stored'); eq('tableSetup' in j, false, name + ': joined does not mention it');
  }
});
test('srv-2.6.44 the snapshot round-trips tableSetup, re-validated: a legacy record has none, and a Structured record can never carry one', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.5.3.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TS3', name:'Alice', lobby:true, boardMode:'classic', tableSetup:true }));
  const room = S.rooms.get('TS3');
  const disk = JSON.parse(JSON.stringify(S.roomSnap(room)));
  eq(disk.tableSetup, true, 'written');
  eq(S.roomUnsnap(disk).tableSetup, true, 'and read back -- a restarted server keeps telling rejoining clients');
  const legacy = Object.assign({}, disk); delete legacy.tableSetup;
  eq(S.roomUnsnap(legacy).tableSetup, false, 'a pre-2.6.44 record: off');
  eq(S.roomUnsnap(Object.assign({}, disk, { boardMode:'structured' })).tableSetup, false, 'a Structured record never carries it');
  eq(S.roomUnsnap(Object.assign({}, disk, { tableSetup:'true' })).tableSetup, false, 'a garbled value is dropped');
});
test('srv-2.6.44 both `took` messages carry the room\'s boardMode and tableSetup -- loadMatch\'s never carried boardMode, so the host of a Classic room was told nothing and its client fell back to Structured', () => {
  if (!S.saves) throw new Error('saves not exposed');
  S.rooms.clear(); S.ipFails.clear(); S.saves.clear();
  const cA = { ip:'10.5.4.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TS4', name:'Alice', lobby:true, boardMode:'classic', tableSetup:true }));
  const room = S.rooms.get('TS4');
  S.saves.set('sv44', { name:'sv44', passHash: room.passHash, players:[{ name:'Alice', game:null }, { name:'Bob', game:null }], turnSeat:1, reactSecs:5, touchedAt: Date.now() });
  cA.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'loadMatch', name:'sv44' }));
  const tk = cA.sock.msgs.find(m => m.t === 'took'); assert(tk, 'loadMatch answered with took: ' + JSON.stringify(cA.sock.msgs.map(m => m.t + (m.msg ? ':' + m.msg : ''))));
  eq(tk.loaded, 'sv44'); eq(tk.boardMode, 'classic', 'the host is told the board style'); eq(tk.tableSetup, true, 'and the option');
  S.saves.clear();
  const src = require('fs').readFileSync(SRV, 'utf8');
  const sites = [...src.matchAll(/t:'took'/g)].map(m => m.index);
  eq(sites.length, 2, 'two took sites (takeover / promote, and loadMatch)');
  for (const at of sites) assert(src.slice(at, at + 1100).indexOf('boardMode: room.boardMode || undefined, tableSetup: room.tableSetup || undefined,') > 0, 'the took at ' + at + ' carries the pair');
});

test('srv-2.6.45 a pub keeps the Turn/Round count (tn / rn) -- positive integers capped at 9999, anything else dropped -- so a client that reloads or reconnects mid-game can take it from the boards (cli-2.6.149)', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.6.0.1', sock: recSock() }, cB = { ip:'10.6.0.2', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TN', name:'Alice', lobby:true }));
  S.handle(cB, JSON.stringify({ t:'join', room:'TN', pass:'', name:'Bob' }));
  const room = S.rooms.get('TN'); room.started = true; room.turnSeat = 1;
  cA.sock.msgs.length = 0;
  S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[], tn:7, rn:4 } }));
  const b = cA.sock.msgs.find(m => m.t === 'board'); assert(b, 'relayed');
  eq(b.pub.tn, 7); eq(b.pub.rn, 4, 'the count rides the relay (srv-2.6.44 dropped it: the pub is a whitelist)');
  eq(room.players[1].pubOwn.tn, 7, 'and the stored copy the owner is handed back on a reload');
  for (const [tn, rn] of [[0, 0], [-3, 2.5], ['x', null], [12, 'y']]) {
    cA.sock.msgs.length = 0; S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[], tn, rn } }));
    const m = cA.sock.msgs.find(x => x.t === 'board');
    eq(m.pub.tn, tn === 12 ? 12 : undefined, 'tn ' + JSON.stringify(tn)); eq(m.pub.rn, rn === 2.5 ? 2 : undefined, 'rn ' + JSON.stringify(rn));
  }
  cA.sock.msgs.length = 0; S.handle(cB, JSON.stringify({ t:'board', pub:{ pool:30, cards:[], tn:123456, rn:99999 } }));
  const big = cA.sock.msgs.find(x => x.t === 'board'); eq(big.pub.tn, 9999); eq(big.pub.rn, 9999, 'capped');
});

/* ---------- srv-2.6.46: THE TABLE LAYOUT (the room option tableLayout) ---------- */
test('srv-2.6.46 tableLayout: a Classic room created with "large" stores it and tells every client -- the creator, a later joiner, a spectator and everyone at start -- beside tableSetup, independent of it', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.6.1.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TL1', name:'Alice', lobby:true, boardMode:'classic', tableLayout:'large' }));
  const room = S.rooms.get('TL1');
  eq(room.tableLayout, 'large', 'create stores it'); eq(room.tableSetup, false, 'and tableSetup stays its own option');
  eq(cA.sock.msgs.find(m => m.t === 'joined').tableLayout, 'large', 'the creator hears it in joined');
  const cB = { ip:'10.6.1.2', sock: recSock() }; S.handle(cB, JSON.stringify({ t:'join', room:'TL1', pass:'', name:'Bob' }));
  eq(cB.sock.msgs.find(m => m.t === 'joined').tableLayout, 'large', 'a later joiner hears it');
  const cW = { ip:'10.6.1.3', sock: recSock() }; S.handle(cW, JSON.stringify({ t:'join', room:'TL1', pass:'', name:'Wanda', spect:true }));
  const jw = cW.sock.msgs.find(m => m.t === 'joined'); eq(jw.spect, true); eq(jw.tableLayout, 'large', 'a spectator hears it');
  S.handle(cA, JSON.stringify(DECK44)); S.handle(cB, JSON.stringify(DECK44));
  S.handle(cA, JSON.stringify({ t:'seat', seat:1 })); S.handle(cB, JSON.stringify({ t:'seat', seat:2 }));
  cA.sock.msgs.length = 0; cB.sock.msgs.length = 0;
  S.handle(cA, JSON.stringify({ t:'start' }));
  for (const c of [cA, cB]) { const st = c.sock.msgs.find(m => m.t === 'started'); assert(st, 'started arrived'); eq(st.tableLayout, 'large', 'started carries it'); eq('tableSetup' in st, false, 'tableSetup off, so absent'); }
});
test('srv-2.6.46 tableLayout is Classic-only and strict: a Structured room, an absent value, "standard", a boolean or any other string never carry it -- an old client\'s create is unchanged', () => {
  S.rooms.clear(); S.ipFails.clear();
  const mk = (name, extra) => { const c = { ip:'10.6.2.' + (S.rooms.size + 1), sock: recSock() }; S.handle(c, JSON.stringify(Object.assign({ t:'create', room:name, name:'H' + name, lobby:true }, extra))); return c; };
  const cases = [['Struct', { boardMode:'structured', tableLayout:'large' }], ['Plain', { boardMode:'classic' }], ['Std', { boardMode:'classic', tableLayout:'standard' }], ['Bool', { boardMode:'classic', tableLayout:true }], ['Caps', { boardMode:'classic', tableLayout:'LARGE' }], ['Legacy', {}]];
  for (const [name, extra] of cases) {
    const c = mk(name, extra), room = S.rooms.get(name), j = c.sock.msgs.find(m => m.t === 'joined');
    eq(room.tableLayout, null, name + ': not stored'); eq('tableLayout' in j, false, name + ': joined does not mention it');
  }
});
test('srv-2.6.46 the snapshot round-trips tableLayout, re-validated: a legacy record has none, a Structured record can never carry one, a garbled value is dropped', () => {
  S.rooms.clear(); S.ipFails.clear();
  const cA = { ip:'10.6.3.1', sock: recSock() };
  S.handle(cA, JSON.stringify({ t:'create', room:'TL3', name:'Alice', lobby:true, boardMode:'classic', tableLayout:'large', tableSetup:true }));
  const disk = JSON.parse(JSON.stringify(S.roomSnap(S.rooms.get('TL3'))));
  eq(disk.tableLayout, 'large', 'written'); eq(disk.tableSetup, true);
  eq(S.roomUnsnap(disk).tableLayout, 'large', 'and read back');
  const legacy = Object.assign({}, disk); delete legacy.tableLayout;
  eq(S.roomUnsnap(legacy).tableLayout, null, 'a pre-2.6.46 record: standard');
  eq(S.roomUnsnap(Object.assign({}, disk, { boardMode:'structured' })).tableLayout, null, 'a Structured record never carries it');
  eq(S.roomUnsnap(Object.assign({}, disk, { tableLayout:'huge' })).tableLayout, null, 'a garbled value is dropped');
});

/* === srv-2.6.47 (the 16 Oct code review, group A, on the owner's go): names, clans and ids; the WebSocket limits; the admin lockout === */
function wsPeer(cbOver){                                 // wsAttach on a fake socket: feed client bytes, read what the server wrote back
  const handlers = {}, out = [], got = { msgs: [], ctrl: 0, alive: 0, close: 0 };
  const sock = { destroyed:false, writable:true, write(b){ out.push(Buffer.from(b)); return true; }, end(){}, destroy(){ this.destroyed = true; }, on(ev, fn){ handlers[ev] = fn; }, once(){} };
  const cb = Object.assign({ msg: t => { got.msgs.push(t); }, ctrl: () => { got.ctrl++; return true; }, alive: () => { got.alive++; }, close: () => { got.close++; } }, cbOver || {});
  S.wsAttach(sock, cb);
  return { feed: b => handlers.data(b), got, closed: () => out.some(b => b[0] === 0x88), pongs: () => out.filter(b => b[0] === 0x8A).length };
}
function cframe(op, payload, o){                         // a CLIENT frame, masked unless o.mask === false (RFC 6455 §5.2)
  o = o || {};
  const p = Buffer.from(payload || ''), b0 = (o.fin === false ? 0 : 0x80) | (o.rsv || 0) | op, mk = o.mask === false ? 0 : 0x80;
  let head;
  if (p.length < 126) head = Buffer.from([b0, mk | p.length]);
  else if (p.length < 65536) { head = Buffer.alloc(4); head[0] = b0; head[1] = mk | 126; head.writeUInt16BE(p.length, 2); }
  else { head = Buffer.alloc(10); head[0] = b0; head[1] = mk | 127; head.writeUInt32BE(0, 2); head.writeUInt32BE(p.length, 6); }
  if (!mk) return Buffer.concat([head, p]);
  const mask = Buffer.from([0x11, 0x22, 0x33, 0x44]), body = Buffer.from(p);
  for (let i = 0; i < body.length; i++) body[i] ^= mask[i & 3];
  return Buffer.concat([head, mask, body]);
}
function quiet(fn){ const l = console.log; console.log = () => {}; try { return fn(); } finally { console.log = l; } }

test('srv-2.6.47 frames: ordinary traffic still flows -- a text message, the same message in three fragments, a ping (through the rate bucket) and its pong, an unmasked frame (accepted)', () => {
  if (!S.wsAttach) throw new Error('wsAttach not exposed by the harness');
  const w = wsPeer();
  quiet(() => {
    w.feed(cframe(0x1, '{"t":"x"}'));
    w.feed(Buffer.concat([cframe(0x1, '{"t":', { fin: false }), cframe(0x0, '"y"', { fin: false }), cframe(0x0, '}')]));
    w.feed(cframe(0x9, 'hi'));
    w.feed(cframe(0x1, '{"t":"z"}', { mask: false }));
  });
  eq(JSON.stringify(w.got.msgs), JSON.stringify(['{"t":"x"}', '{"t":"y"}', '{"t":"z"}']), 'three messages, the fragmented one whole');
  eq(w.pongs(), 1, 'the ping got its pong');
  eq(w.got.ctrl, 1, 'the ping went through cb.ctrl -- the rate bucket (srv-2.6.46 answered every ping uncounted)');
  assert(!w.closed(), 'nothing was closed');
});

test('srv-2.6.47 frames: a stream of empty continuation frames ends the connection at MAX_FRAGS, and nothing is read after (srv-2.6.46 kept them all and re-summed each time -- /healthz stopped answering)', () => {
  const w = wsPeer();
  const parts = [cframe(0x1, '', { fin: false })];
  for (let i = 0; i < 200; i++) parts.push(cframe(0x0, '', { fin: false }));
  w.feed(Buffer.concat(parts));
  assert(w.closed(), 'the connection was ended');
  w.feed(cframe(0x1, '{"t":"after"}'));
  eq(w.got.msgs.length, 0, 'nothing is read after the end');
  eq(S.MAX_FRAGS, 64, 'MAX_FRAGS');
});

test('srv-2.6.47 frames: every RFC 6455 violation ends the connection -- oversized or fragmented control frames, reserved opcodes, an RSV bit, binary, a stray continuation, a message inside a message, a message over MAX_MSG', () => {
  const cases = {
    'a ping over 125 bytes': cframe(0x9, 'x'.repeat(126)),
    'a fragmented ping': cframe(0x9, 'x', { fin: false }),
    'a reserved data opcode': cframe(0x3, '{}'),
    'a reserved control opcode': cframe(0xB, ''),
    'an RSV bit': cframe(0x1, '{}', { rsv: 0x40 }),
    'a binary frame': cframe(0x2, '{}'),
    'a continuation with no message open': cframe(0x0, '{}'),
    'a new message inside an open one': Buffer.concat([cframe(0x1, '{', { fin: false }), cframe(0x1, '{}')]),
    'fragments over MAX_MSG': Buffer.concat([cframe(0x1, 'a'.repeat(200000), { fin: false }), cframe(0x0, 'a'.repeat(200000))])
  };
  for (const [nm, b] of Object.entries(cases)){
    const w = wsPeer(); w.feed(b);
    assert(w.closed(), nm + ' ends the connection');
    eq(w.pongs(), 0, nm + ': no pong'); eq(w.got.msgs.length, 0, nm + ': no message');
  }
  eq(S.MAX_CTRL, 125, 'MAX_CTRL (RFC 6455 §5.5)');
});

test('srv-2.6.47 the rate bucket counts control frames: connRateOk passes RATE_N in the window and refuses the next; a false from cb.ctrl ends the reading', () => {
  if (!S.connRateOk) throw new Error('connRateOk not exposed by the harness');
  eq(S.RATE_N, 80, 'RATE_N');
  const conn = { sock: fakeSock(), rate: [], ip: '203.0.113.7' };
  let ok = 0; quiet(() => { for (let i = 0; i < S.RATE_N; i++) if (S.connRateOk(conn)) ok++; });
  eq(ok, S.RATE_N, 'RATE_N pass');
  eq(quiet(() => S.connRateOk(conn)), false, 'the next is refused');
  let n = 0; const w = wsPeer({ ctrl: () => (++n < 3) });
  w.feed(Buffer.concat([cframe(0x9, ''), cframe(0x9, ''), cframe(0x9, ''), cframe(0x9, ''), cframe(0x1, '{}')]));
  eq(w.pongs(), 2, 'two pongs, then the bucket said no');
  eq(w.got.msgs.length, 0, 'and nothing after it was read');
});

test('srv-2.6.47 names and card fields: a name loses its double quote, a card field its "=", a clan or path both quotes, every id is id-shaped -- and the Imbued keep their quotes', () => {
  eq(S.cleanName('Ann" onmouseover="x'), 'Ann onmouseover=x');
  eq(S.cleanCard('Felix "Fix" Hessian'), 'Felix "Fix" Hessian', 'a card name keeps its quotes');
  eq(S.cleanCard('x" onmouseover="alert(1)'), 'x" onmouseover"alert(1)', 'no "=": a quote can never open an attribute value');
  const out = S.sanitizePub({ pool: 30, clan: 'x" onerror="y', target: { seat: 2, cid: 'c4"' },
    cards: [ { id: 'c1" x="1', name: 'Felix "Fix" Hessian', zone: 'ready', owner: 'O"wn', controller: 'C"tl', host: 'c2"', attached: ['c3"'], path: 'Path" of', counters: ['a=b'] } ] }, false);
  eq(out.clan, 'x onerrory', 'the clan (the probe\'s vector: the pool globe\'s alt and title)');
  const c = out.cards[0];
  eq(c.id, 'c1x1'); eq(c.host, 'c2'); eq(c.attached[0], 'c3'); eq(out.target.cid, 'c4');
  eq(c.name, 'Felix "Fix" Hessian'); eq(c.owner, 'Own'); eq(c.controller, 'Ctl'); eq(c.path, 'Path of'); eq(c.counters[0], 'ab');
  S.rooms.clear();
  const conn = { ip: '127.0.0.1', sock: fakeSock() };
  S.handle(conn, JSON.stringify({ t: 'create', room: 'q"room', name: 'Ann" x="1' }));
  const room = S.rooms.get('qroom');
  assert(room, 'the room name lost its quote too');
  eq(room.players[0].name, 'Ann x=1', 'the seated name');
});

test('srv-2.7.4 born: what a library card has become travels on a board and with a card that is given, cleaned key by key; never on a face-down card of a public board, and nothing that is no vampire or ally', () => {
  const born = { kind: 'vampire', cap: 1.2, clan: 'Ven"tr=ue', sect: 'Cama<rilla', disc: ['dom', 'x y', 7, 'for'], name: 'Secret', x: 1 }, pub = (b, o, keep) => S.sanitizePub({ pool: 30, cards: [Object.assign({ id: 'c1', name: 'The Embrace', kind: 'crypt', zone: 'ready', born: b }, o)] }, !!keep).cards[0].born;
  eq(JSON.stringify(pub(born)), JSON.stringify({ kind: 'vampire', cap: 1, clan: 'Ventrue', sect: 'Camarilla', disc: ['dom', 'for'] })); eq(pub({ kind: 'dragon', cap: 3 }), undefined); eq(pub('vampire'), undefined); eq(pub([born]), undefined); eq(JSON.stringify(pub({ kind: 'ally', cap: null })), '{"kind":"ally"}');
  eq(pub(born, { faceDown: true }), undefined, 'face down: nobody is told what it is'); eq((pub(born, { faceDown: true }, true) || {}).cap, 1, 'but its own player\'s copy keeps it');
  S.rooms.clear(); const a = { ip: '10.9.1.1', sock: recSock() }, b = { ip: '10.9.1.2', sock: recSock() }; S.handle(a, JSON.stringify({ t: 'create', room: 'BORN', name: 'Alice' })); S.handle(b, JSON.stringify({ t: 'join', room: 'BORN', name: 'Bob' }));
  S.handle(a, JSON.stringify({ t: 'give', seat: 2, gid: 'g1', card: { name: 'The Embrace', kind: 'crypt', blood: 1, born } })); const g = b.sock.msgs.find(m => m.t === 'given'); assert(g, 'the card arrives'); eq(JSON.stringify(g.born), JSON.stringify({ kind: 'vampire', cap: 1, clan: 'Ventrue', sect: 'Camarilla', disc: ['dom', 'for'] }));
});

test('srv-2.6.47 hello{admin} shares the admin routes\' lockout: ERR_MAX wrong keys, then even the right key waits the window out -- and the server door\'s bucket is untouched', () => {
  const saved = S.CFG.adminPassHash; S.CFG.adminPassHash = S.passHash('right-key');
  try {
    const ip = '192.0.2.77'; S.ipLogAuth.delete(ip);
    const sock = recSock(), conn = { ip, sock };
    for (let i = 0; i < S.ERR_MAX; i++) S.handle(conn, JSON.stringify({ t: 'hello', admin: 'guess' + i }));
    eq(sock.msgs.filter(m => m.t === 'err' && /Wrong admin password/.test(m.msg)).length, S.ERR_MAX, 'each wrong key is told');
    S.handle(conn, JSON.stringify({ t: 'hello', admin: 'right-key' }));
    assert(!conn.admin, 'the right key waits the window out (srv-2.6.46 granted it: unlimited guesses)');
    assert(sock.msgs.some(m => m.t === 'err' && /Too many wrong admin passwords/.test(m.msg)), 'and the client is told why');
    assert(![...S.ipFails.keys()].some(k => k.includes(ip)), 'the server door\'s bucket is untouched (srv-2.6.46 struck it)');
    function fReq(url){ return { url, socket:{ remoteAddress: ip }, headers:{} }; }
    function fRes(){ return { code:0, writeHead(c){ this.code = c; }, end(){} }; }
    const r = fRes(); S.handleLogFetch(fReq('/client-errors.txt?key=right-key'), r);
    eq(r.code, 404, 'the HTTP admin routes read the same bucket');
    S.ipLogAuth.delete(ip);
    S.handle(conn, JSON.stringify({ t: 'hello', admin: 'right-key' }));
    assert(conn.admin === true, 'after the window the right key works');
  } finally { S.CFG.adminPassHash = saved; }
});

test('srv-2.6.47 frames: MAX_FRAGS is the boundary -- a message of 64 frames arrives whole, one of 65 ends the connection', () => {
  const mk = n => { const parts = [cframe(0x1, '{"t":"', { fin: false })]; for (let i = 1; i < n - 1; i++) parts.push(cframe(0x0, '', { fin: false })); parts.push(cframe(0x0, 'x"}')); return Buffer.concat(parts); };
  const ok = wsPeer(); ok.feed(mk(64));
  eq(JSON.stringify(ok.got.msgs), JSON.stringify(['{"t":"x"}']), '64 frames: delivered'); assert(!ok.closed(), '64 frames: still open');
  const over = wsPeer(); over.feed(mk(65));
  eq(over.got.msgs.length, 0, '65 frames: nothing delivered'); assert(over.closed(), '65 frames: closed');
});

test('srv-2.6.47 what was stored under the old rules is cleaned as it loads: a restored room and its players (join looks up the cleaned name), a saved match\'s players and boards, and the fx relay\'s names and verb', () => {
  const r = S.roomUnsnap({ name: 'The "Club"', players: [{ name: 'Ann "A"', token: 't1' }] });
  eq(r.name, 'The Club', 'the room name'); eq(r.players[0].name, 'Ann A', 'a player name');
  const sv = S.saveUnsnap({ name: 'sv', players: [{ name: 'Bo "B"', pub: { pool: 20, clan: 'x" onerror="y', cards: [{ id: 'c1"', name: 'Felix "Fix" Hessian', zone: 'ready' }] }, pubOwn: { pool: 20, deckName: 'Deck=1', cards: [] } }] });
  const sp = sv.players[0];
  eq(sp.name, 'Bo B'); eq(sp.pub.clan, 'x onerrory'); eq(sp.pub.cards[0].id, 'c1'); eq(sp.pub.cards[0].name, 'Felix "Fix" Hessian'); eq(sp.pubOwn.deckName, 'Deck1');
  const f = S.fxCard({ name: 'Bad <b>"x"</b> =1', kind: 'lib' });
  eq(f.name, 'Bad b"x"/b 1', 'an fx name is cleaned like a card field');
  eq(S.fxCard({ name: 'Secret', faceDown: true }).name, '', 'face-down still carries no name');
});

test('srv-2.6.47 the admin lockout keeps the server door\'s loopback tolerance: an all-loopback server (a tunnel without --trust-proxy) allows 4 x ERR_MAX wrong keys, a real address ERR_MAX -- for the socket and the HTTP routes alike', () => {
  const saved = S.CFG.adminPassHash; S.CFG.adminPassHash = S.passHash('right-key');
  try {
    S.ipLogAuth.delete('127.0.0.1');
    const sock = recSock(), conn = { ip: '127.0.0.1', sock };
    for (let i = 0; i < S.ERR_MAX; i++) S.handle(conn, JSON.stringify({ t: 'hello', admin: 'guess' + i }));
    assert(!S.adminLocked('127.0.0.1'), 'ERR_MAX wrong keys from loopback do not lock yet');
    S.handle(conn, JSON.stringify({ t: 'hello', admin: 'right-key' }));
    assert(conn.admin === true, 'so the host who mistyped still gets in');
    const c2 = { ip: '127.0.0.1', sock: recSock() };
    for (let i = 0; i < 3 * S.ERR_MAX; i++) S.handle(c2, JSON.stringify({ t: 'hello', admin: 'more' + i }));
    assert(S.adminLocked('127.0.0.1'), '4 x ERR_MAX locks loopback');
    const r = { code: 0, writeHead(c){ this.code = c; }, end(){} };
    S.handleLogFetch({ url: '/client-errors.txt?key=right-key', socket: { remoteAddress: '127.0.0.1' }, headers: {} }, r);
    eq(r.code, 404, 'and the HTTP route reads the same rule');
  } finally { S.ipLogAuth.delete('127.0.0.1'); S.CFG.adminPassHash = saved; }
});

/* === srv-2.6.48: THE TABLE KEEPS ITS SEATS (the 16 Oct code review, group B) === */
let _stN = 0;
function seatTable(names, opts){                    // names: 'P1', 'B2*' (a bot); the first creates the room and hosts
  S.rooms.clear(); S.ipFails.clear(); const cs = [], net = ++_stN;   // a fresh address block per table: the per-IP create limit is not under test
  names.forEach((nm, k) => { const bot = /\*$/.test(nm), name = nm.replace(/\*$/, ''); const c = { ip:'127.1.' + net + '.' + (k + 1), sock: recSock() }; cs.push(c);
    S.handle(c, JSON.stringify(k ? { t:'join', room:'ST', pass:'', name, bot: bot || undefined } : { t:'create', room:'ST', name, lobby:true })); });
  const room = S.rooms.get('ST');
  if (!(opts && opts.lobby)){ room.started = true; room.turnSeat = 1; }
  cs.forEach(c => { c.sock.msgs.length = 0; });
  return { room, cs };
}
test('srv-2.6.48 a LEAVE mid-game vacates the seat: nobody after the leaver changes seat, the turn stays with its holder and their own pass works (srv-2.6.47 spliced the list -- the turn passed silently and the holder\'s pass was refused)', () => {
  const { room, cs } = seatTable(['P1', 'P2', 'P3', 'P4']);
  room.turnSeat = 3;
  S.handle(cs[1], JSON.stringify({ t:'leave' }));                   // P2 leaves on P3's turn
  eq(room.players.length, 4, 'four seats still');
  assert(room.players[1].vacant === true, 'seat 2 is open'); eq(room.players[2].name, 'P3', 'P3 is still seat 3');
  eq(room.turnSeat, 3, 'the turn did not move');
  assert(!cs[2].sock.msgs.some(x => x.t === 'turn'), 'and nobody was told it did');
  assert(cs[3].sock.msgs.some(x => x.t === 'sys' && /^P2 left the table — the seat is open: the host can promote a spectator to take it over\./.test(x.msg)), 'the table is told the seat is open');
  const ro = cs[3].sock.msgs.filter(x => x.t === 'roster').pop();
  assert(ro && ro.players.length === 4 && ro.players[1].vacant === true, 'the roster shows the open seat: ' + JSON.stringify(ro && ro.players));
  assert(!cs[1].sock.msgs.some(x => x.t === 'err' || x.t === 'closed'), 'the leaver is neither told off nor disconnected');
  eq(cs[1].room, null, 'and is out of the room');
  eq(S.humansLeft(room), 3, 'humansLeft counts no open seat');
  cs[2].sock.msgs.length = 0;
  S.handle(cs[2], JSON.stringify({ t:'pass' }));
  eq(cs[2].sock.msgs.filter(x => x.t === 'err').length, 0, 'P3 passes its own turn'); eq(room.turnSeat, 4);
  S.handle(cs[3], JSON.stringify({ t:'pass' })); eq(room.turnSeat, 1);
  S.handle(cs[0], JSON.stringify({ t:'pass' })); eq(room.turnSeat, 3, 'the rotation steps over the open seat');
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[2], JSON.stringify({ t:'leave' }));                   // the turn HOLDER leaves
  eq(room.turnSeat, 4, 'the turn goes on to the next live seat');
  const tm = cs[0].sock.msgs.find(x => x.t === 'turn'); assert(tm && tm.seat === 4 && tm.who === 'P4', 'and the table is told: ' + JSON.stringify(tm));
});
test('srv-2.6.48 leaving: the host\'s crown goes to the first seat still held by a human; the last human leaving a bot table closes it; the last of the humans closes a human table; a lobby leave still frees the place', () => {
  let { room, cs } = seatTable(['P1', 'B2*', 'P3']);
  S.handle(cs[0], JSON.stringify({ t:'leave' }));
  eq(room.hostToken, (room.players.find(q => q.name === 'P3') || {}).token, 'P3 hosts now -- not the bot in seat 2');
  S.handle(cs[2], JSON.stringify({ t:'leave' }));
  eq(S.rooms.size, 0, 'the last human left: the bot table closes (srv-2.6.36), the open seats do not keep it');
  assert(cs[1].sock.msgs.some(x => x.t === 'closed'), 'the bot is told');
  ({ room, cs } = seatTable(['P1', 'P2']));
  const cW = { ip:'127.0.3.9', sock: recSock() }; S.handle(cW, JSON.stringify({ t:'join', room:'ST', pass:'', name:'Wat', spect:true }));
  assert(room.watchers.length === 1, 'a spectator watches');
  S.handle(cs[0], JSON.stringify({ t:'leave' })); eq(S.rooms.size, 1, 'P2 still plays');
  S.handle(cs[1], JSON.stringify({ t:'leave' })); eq(S.rooms.size, 0, 'every seat open: the room is gone');
  assert(cW.sock.msgs.some(x => x.t === 'closed'), 'and the spectator is told (srv-2.6.47 deleted the room under it without a word)');
  ({ room, cs } = seatTable(['P1', 'P2', 'P3'], { lobby: true }));
  S.handle(cs[1], JSON.stringify({ t:'leave' }));
  eq(room.players.map(q => q.name).join(','), 'P1,P3', 'in the lobby the place is freed, as before');
  assert(cs[0].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P2 left the lobby.'));
});
test('srv-2.6.48 bounty award:false -- the seat leaves the rotation and the table settles by hand; under the tournament lock the VP is still paid (VP comes only from ousts) and the pool stays manual; no field = the full bounty, as before', () => {
  let { room, cs } = seatTable(['P1', 'P2', 'P3']);
  room.turnSeat = 2;
  S.handle(cs[1], JSON.stringify({ t:'bounty', award:false }));
  assert(room.players[1].out === true, 'out'); eq(room.players[0].vp || 0, 0, 'no VP');
  assert(!cs[0].sock.msgs.some(x => x.t === 'bounty'), 'the predator is not told to add 6 pool');
  assert(cs[2].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P2 was ousted — the bounty is settled by hand.'), JSON.stringify(cs[2].sock.msgs.filter(x => x.t === 'sys')));
  eq(room.turnSeat, 3, 'the turn moves on (cli-2.6.163 sent nothing at all: the seat stayed in the rotation)');
  ({ room, cs } = seatTable(['P1', 'P2', 'P3'])); room.tournLock = true;
  S.handle(cs[1], JSON.stringify({ t:'bounty', award:false }));
  eq(room.players[0].vp, 1, 'tournament lock: the VP is paid -- nobody can add it by hand there');
  assert(!cs[0].sock.msgs.some(x => x.t === 'bounty'), 'the 6 pool stays manual');
  assert(cs[2].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P2 was ousted — 1 VP goes to P1 (tournament lock); the 6 pool is settled by hand.'));
  ({ room, cs } = seatTable(['P1', 'P2', 'P3']));
  S.handle(cs[1], JSON.stringify({ t:'bounty' }));
  eq(room.players[0].vp, 1); assert(cs[0].sock.msgs.some(x => x.t === 'bounty' && x.from === 'P2'), 'an older client\'s bounty is the full award');
  assert(cs[2].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P2 was ousted — the 6 pool bounty and 1 VP go to P1.'), 'the line is unchanged');
});
test('srv-2.6.48 VP once per oust: a second bounty from a seat already out pays nothing; an unoust takes back exactly what its oust paid -- once, never below 0, nothing when nothing was paid; the host\'s pair does the same and a restart keeps the memory', () => {
  let { room, cs } = seatTable(['P1', 'P2', 'P3']);
  S.handle(cs[1], JSON.stringify({ t:'bounty' }));
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[1], JSON.stringify({ t:'bounty' }));
  eq(room.players[0].vp, 1, 'one VP (srv-2.6.47 paid one per message)');
  assert(!cs[0].sock.msgs.length, 'and the second message moved nothing: ' + JSON.stringify(cs[0].sock.msgs));
  eq(room.players[1].vpSeat, 1, 'the oust remembers the seat it paid');
  S.handle(cs[1], JSON.stringify({ t:'unoust' }));
  assert(!room.players[1].out); eq(room.players[0].vp, 0, 'the unoust takes the VP back');
  assert(cs[2].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P2 returns to the game. The 1 VP goes back from P1.'), JSON.stringify(cs[2].sock.msgs.filter(x => x.t === 'sys')));
  S.handle(cs[1], JSON.stringify({ t:'unoust' })); eq(room.players[0].vp, 0, 'not out: nothing happens');
  S.handle(cs[1], JSON.stringify({ t:'bounty' })); eq(room.players[0].vp, 1, 'ousted again: paid again');
  room.players[0].vp = 0;                                            // corrected by hand in between
  S.handle(cs[1], JSON.stringify({ t:'unoust' })); eq(room.players[0].vp, 0, 'never below 0');
  S.handle(cs[1], JSON.stringify({ t:'bounty', award:false })); room.players[0].vp = 3;
  S.handle(cs[1], JSON.stringify({ t:'unoust' })); eq(room.players[0].vp, 3, 'an oust that paid nothing takes nothing back');
  ({ room, cs } = seatTable(['P1', 'P2', 'P3'])); room.tournLock = true;
  S.handle(cs[2], JSON.stringify({ t:'bounty' })); eq(room.players[1].vp, 1, 'P3 falls, P2 is paid');
  S.handle(cs[0], JSON.stringify({ t:'hostUnoust', seat: 3 })); eq(room.players[1].vp, 0, 'the host\'s unoust takes it back');
  assert(cs[0].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P3 was returned to the game by the host. The 1 VP goes back from P2.'));
  S.handle(cs[0], JSON.stringify({ t:'hostOust', seat: 3 })); eq(room.players[1].vp, 1); eq(room.players[2].vpSeat, 2, 'the host\'s oust is remembered too');
  const back = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room))));
  eq(back.players[2].vpSeat, 2, 'the snapshot keeps it across a restart');
});
test('srv-2.6.48 a named save keeps an open seat (marked) and the board style; loadMatch restores both -- the saved turn points at the right seat, an open seat is nobody\'s to load as, a legacy save\'s turn is pulled back onto the table', () => {
  if (!S.saves) throw new Error('saves not exposed');
  S.saves.clear();
  let { room, cs } = seatTable(['P1', 'P2', 'P3']);
  room.boardMode = 'classic'; room.tableSetup = true; room.tableLayout = 'large'; room.turnSeat = 3;
  room.hasPass = true;                                   // srv-2.6.52: a room without a password cannot save
  S.handle(cs[1], JSON.stringify({ t:'leave' }));
  S.handle(cs[0], JSON.stringify({ t:'saveMatch', name:'sv48' }));
  const sv = S.saves.get('sv48'); assert(sv, 'saved: ' + JSON.stringify(cs[0].sock.msgs.filter(x => x.t === 'err')));
  eq(sv.players.length, 3, 'three seats (srv-2.6.47 dropped the open one, and turnSeat 3 pointed past a two-seat table)');
  eq(sv.players[1].vacant, true); eq(sv.turnSeat, 3);
  eq(sv.boardMode, 'classic'); eq(sv.tableSetup, true); eq(sv.tableLayout, 'large');
  const ms = cs[0].sock.msgs.find(x => x.t === 'matchSaved'); eq(ms.saves[0].players.join(','), 'P1,P3', 'the save list names the players, not the open seat');
  S.rooms.clear();
  const cC = { ip:'127.0.2.3', sock: recSock() };
  S.handle(cC, JSON.stringify({ t:'create', room:'LD48', name:'P3', lobby:true }));
  const lr = S.rooms.get('LD48'); eq(lr.boardMode, 'structured', 'a Structured lobby');
  sv.passHash = lr.passHash; sv.roomName = lr.name;      // srv-2.6.52: a save loads into a room with its name and password
  S.handle(cC, JSON.stringify({ t:'loadMatch', name:'sv48' }));
  const tk = cC.sock.msgs.find(x => x.t === 'took'); assert(tk, 'loaded: ' + JSON.stringify(cC.sock.msgs.filter(x => x.t === 'err')));
  eq(lr.players.length, 3); eq(lr.players[1].vacant, true, 'the open seat is still open'); eq(lr.players[1].off, 0, 'with no offline clock');
  eq(lr.players[2].sock, cC.sock, 'P3 sits in seat 3'); eq(tk.seat, 3); eq(lr.turnSeat, 3, 'and holds the turn, as saved');
  eq(lr.boardMode, 'classic', 'the save\'s board style wins over the lobby\'s'); eq(lr.tableSetup, true); eq(lr.tableLayout, 'large'); eq(tk.boardMode, 'classic');
  S.rooms.clear();
  const cB = { ip:'127.0.2.2', sock: recSock() };
  S.handle(cB, JSON.stringify({ t:'create', room:'LB48', name:'P2', lobby:true }));
  sv.passHash = S.rooms.get('LB48').passHash; sv.roomName = 'LB48';
  S.handle(cB, JSON.stringify({ t:'loadMatch', name:'sv48' }));
  const er = cB.sock.msgs.find(x => x.t === 'err'); assert(er && /one of: P1, P3 —/.test(er.msg), 'the open seat\'s old name cannot load it: ' + JSON.stringify(er));
  S.rooms.clear();
  const cL = { ip:'127.0.2.4', sock: recSock() };
  S.handle(cL, JSON.stringify({ t:'create', room:'LL48', name:'P1', lobby:true, boardMode:'classic' }));
  const ll = S.rooms.get('LL48');
  S.saves.set('legacy48', { name:'legacy48', passHash: ll.passHash, players:[{ name:'P1', game:null }, { name:'P3', game:null }], turnSeat:3, reactSecs:5, touchedAt: Date.now() });
  S.handle(cL, JSON.stringify({ t:'loadMatch', name:'legacy48' }));
  eq(ll.turnSeat, 1, 'a srv-2.6.47 save with turnSeat 3 on two seats: the turn goes to the next live seat instead of nobody');
  eq(ll.boardMode, 'classic', 'a save without a board style keeps the room\'s');
  S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.48 the reaper\'s bot grace still sees an OPEN human seat (humansLeft no longer counts it); a bot-only room keeps the hour', () => {
  const _si = global.setInterval, cbs = [];
  global.setInterval = (fn, ms) => { cbs.push({ fn, ms }); return { unref(){}, ref(){} }; };
  let S2; try { S2 = loadServer(SRV); } finally { global.setInterval = _si; }
  const reap = cbs.find(c => /expired \(everyone offline/.test(String(c.fn)));
  assert(reap, 'the housekeeping tick was captured');
  const now = Date.now(), old = now - S2.BOT_ROOM_GRACE_MS - 5000;
  const mk = (name, players) => S2.rooms.set(name, { name, created: now - 7200e3, everPop: true, watchers: [], players });
  mk('open', [{ name:'Ann', vacant:true, sock:null, off:0 }, { name:'B2', bot:true, sock:null, off: old }]);
  mk('held', [{ name:'Ann', sock:null, off: old }, { name:'B2', bot:true, sock:null, off: old }]);
  mk('bots', [{ name:'B1', bot:true, sock:null, off: old }, { name:'B2', bot:true, sock:null, off: old }]);
  reap.fn();
  assert(!S2.rooms.has('open'), 'a bot table whose human seat is open expires on the bot grace (as srv-2.6.47)');
  assert(!S2.rooms.has('held'), 'so does one whose human is offline');
  assert(S2.rooms.has('bots'), 'a room of bots alone keeps the hour');
});

test('srv-2.6.48 (the review) a restart keeps an open seat open, a muted player muted, a lobby seat pick and the anon flag -- srv-2.6.47 put a comment in front of the four fields and restored none of them', () => {
  const { room, cs } = seatTable(['P1', 'P2', 'P3', 'P4']);
  room.turnSeat = 1;
  S.handle(cs[1], JSON.stringify({ t:'leave' }));                    // seat 2 open
  room.players[2].muted = true; room.players[3].anon = true;
  const back = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room))));
  eq(back.players[1].vacant, true, 'the open seat stays open');
  eq(back.players[2].muted, true, 'the muted player stays muted');
  eq(back.players[3].anon, true, 'anon survives');
  const lob = seatTable(['L1', 'L2'], { lobby: true }); lob.room.players[1].seatPick = 2;
  eq(S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(lob.room)))).players[1].seatPick, 2, 'a lobby seat pick survives');
  S.rooms.clear(); const r2 = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set(r2.name, r2);
  const c = { ip:'127.0.4.2', sock: recSock() };
  S.handle(c, JSON.stringify({ t:'join', room: r2.name, pass:'', name:'P2' }));
  assert(r2.players[1].vacant === true && r2.players[1].sock !== c.sock, 'after a restart the leaver cannot reclaim the open seat by name (srv-2.6.47 handed it back through the offline-seat reclaim)');
  eq(S.humansLeft(r2), 3, 'and humansLeft still counts three');
});
test('srv-2.6.48 (the review) a mid-game join under an open seat\'s name is refused -- it added a second seat with the same name, and every client landed on the empty one; as a spectator the leaver can watch and be promoted back', () => {
  const { room, cs } = seatTable(['P1', 'P2', 'P3']);
  S.handle(cs[1], JSON.stringify({ t:'leave' }));
  const c = { ip:'127.0.4.7', sock: recSock() };
  S.handle(c, JSON.stringify({ t:'join', room:'ST', pass:'', name:'p2' }));
  const er = c.sock.msgs.find(x => x.t === 'err');
  assert(er && /open seat/.test(er.msg), 'refused with a reason: ' + JSON.stringify(c.sock.msgs.map(x => x.t + ':' + (x.msg || ''))));
  eq(room.players.length, 3, 'no fourth seat');
  const w = { ip:'127.0.4.8', sock: recSock() };
  S.handle(w, JSON.stringify({ t:'join', room:'ST', pass:'', name:'P2', spect:true }));
  eq(room.watchers.length, 1, 'as a spectator they may watch');
  S.handle(cs[0], JSON.stringify({ t:'mute', name:'P2', on:true }));
  assert(room.watchers[0].muted === true && !room.players[1].muted, 'mute by name finds the spectator, not the open seat');
  S.handle(cs[0], JSON.stringify({ t:'promote', name:'P2', seat: 2 }));
  assert(!room.players[1].vacant && room.players[1].sock === w.sock, 'the host promotes them back into their seat');
  const fresh = { ip:'127.0.4.9', sock: recSock() };
  S.handle(fresh, JSON.stringify({ t:'join', room:'ST', pass:'', name:'Newcomer' }));
  eq(room.players.length, 4, 'a new name still joins mid-game as before');
});
test('srv-2.6.48 (the review) vpSeat says what THIS oust paid: a fresh deal, a new match and a new seating forget it, so an oust that paid nothing takes nothing back', () => {
  const { room, cs } = seatTable(['P1', 'P2', 'P3']);
  S.handle(cs[1], JSON.stringify({ t:'bounty' })); eq(room.players[0].vp, 1); eq(room.players[1].vpSeat, 1);
  S.handle(cs[1], JSON.stringify({ t:'deck', name:'D', crypt:[{ name:'V', qty:6 }], library:[{ name:'C', qty:49 }] }));
  eq(room.players[1].out, false, 'a fresh deal puts P2 back'); eq(room.players[1].vpSeat || 0, 0, 'and forgets the paid seat');
  room.players[1].vpSeat = 3;                                        // whatever a seat carried before (any stale state)
  S.handle(cs[1], JSON.stringify({ t:'bounty', award:false })); eq(room.players[1].vpSeat || 0, 0, 'an oust that paid nothing remembers nothing -- whatever was there before');
  S.handle(cs[1], JSON.stringify({ t:'unoust' }));
  eq(room.players[0].vp, 1, 'so the un-oust takes nothing back (the first build took the stale VP)');
  const t3 = seatTable(['S1', 'S2'], { lobby: true }); t3.room.players.forEach(q => { q.vpSeat = 2; });
  S.handle(t3.cs[0], JSON.stringify({ t:'tool', kind:'seating' }));
  assert(t3.room.players.every(q => !q.vpSeat), 'a new seating forgets it');
  const t2 = seatTable(['A1', 'A2'], { lobby: true });
  t2.cs.forEach((c, k) => { S.handle(c, JSON.stringify({ t:'deck', name:'D', crypt:[{ name:'V', qty:6 }], library:[{ name:'C', qty:49 }] })); S.handle(c, JSON.stringify({ t:'seat', seat: k + 1 })); });
  t2.room.players[1].vpSeat = 1;                                      // carried over from an earlier match in this room
  S.handle(t2.cs[0], JSON.stringify({ t:'start' }));
  assert(t2.room.started, 'started'); eq(t2.room.players[1].vpSeat || 0, 0, 'a new match forgets it');
});
test('srv-2.6.48 (the review) the crown goes to a human who is here: an online human before an offline one, a human before a bot', () => {
  const { room, cs } = seatTable(['P1', 'B2*', 'P3', 'P4']);
  S.drop(cs[2]);                                                     // P3 disconnects (keeps the seat, offline)
  S.handle(cs[0], JSON.stringify({ t:'leave' }));
  eq(room.hostToken, room.players[3].token, 'P4, online, hosts -- not offline P3, not the bot');
  const t2 = seatTable(['Q1', 'B2*', 'Q3']); S.drop(t2.cs[2]);
  S.handle(t2.cs[0], JSON.stringify({ t:'leave' }));
  eq(t2.room.hostToken, t2.room.players[2].token, 'with no human online, the offline human still beats the bot');
});

test('srv-2.6.49 frames: a large frame dripped in one byte at a time arrives whole, in linear time, and keeps no object per chunk (srv-2.6.48 re-copied the buffer on every chunk -- quadratic; the first srv-2.6.49 build kept every chunk alive until the frame was whole)', () => {
  const w = wsPeer();
  const body = JSON.stringify({ t:'chat', msg: 'x'.repeat(150000) });
  const fr = cframe(0x1, body);
  const realConcat = Buffer.concat; let concats = 0;
  Buffer.concat = function(){ concats++; return realConcat.apply(Buffer, arguments); };
  try { quiet(() => { for (let i = 0; i < fr.length; i++) w.feed(fr.subarray(i, i + 1)); }); }
  finally { Buffer.concat = realConcat; }
  eq(w.got.msgs.length, 1, 'one message'); eq(w.got.msgs[0], body, 'intact');
  assert(concats < 20, 'a handful of copies for ' + fr.length + ' one-byte chunks, not one per chunk: ' + concats);
  const w2 = wsPeer();
  const two = Buffer.concat([cframe(0x1, '{"t":"a"}'), cframe(0x1, '{"t":"b"}')]);
  quiet(() => { w2.feed(two.subarray(0, 3)); w2.feed(two.subarray(3, 13)); w2.feed(two.subarray(13)); });
  eq(JSON.stringify(w2.got.msgs), JSON.stringify(['{"t":"a"}', '{"t":"b"}']), 'frames split across chunks at odd places still parse, in order');
  // what stays alive while a big frame is incomplete: one-byte chunks with their own backing store, as socket reads get
  require('v8').setFlagsFromString('--expose-gc'); const gc = require('vm').runInNewContext('gc');
  const w3 = wsPeer(), L = 200000, head = Buffer.alloc(14);
  head[0] = 0x81; head[1] = 0x80 | 127; head.writeUInt32BE(0, 2); head.writeUInt32BE(L, 6);   // masked, with a zero key
  w3.feed(head);
  gc(); const h0 = process.memoryUsage().heapUsed;
  for (let i = 0; i < 150000; i++){ const b = Buffer.allocUnsafeSlow(1); b[0] = 0x61; w3.feed(b); }
  gc(); const grew = process.memoryUsage().heapUsed - h0;
  assert(grew < 8 * 1048576, 'bounded while the frame is incomplete (the chunk queue kept ~31 MB here): ' + (grew / 1048576).toFixed(1) + ' MB');
  for (let i = 0; i < L - 150000; i++){ const b = Buffer.allocUnsafeSlow(1); b[0] = 0x61; w3.feed(b); }
  eq(w3.got.msgs.length, 1, 'and the frame still arrives whole'); eq(w3.got.msgs[0].length, L);
});

/* === srv-2.6.50 THE WATCHED DOOR: the bot project's security handoff (11 Nov 2026), its server half === */
const _c50 = require('crypto');
const sha50 = t => _c50.createHash('sha256').update(String(t), 'utf8').digest('hex');
test('srv-2.6.50 passwords: a stored hash is s1 -- scrypt over the SHA-256, one salt per server -- never the bare SHA-256 srv-2.6.49 kept; the same password makes the same hash (the save groups); right, wrong and empty compare as before', () => {
  assert(S.PASS_RE && S.passUpgrade && S.passMatch, 'no s1 password hash (srv-2.6.49 stores sha256hex(pass))');
  const h = S.passHash('hemligt');
  const m = S.PASS_RE.exec(h);
  assert(m, 'the s1 shape: ' + h);
  assert(h.indexOf(sha50('hemligt')) < 0, 'the fast hash of the password appears nowhere in what is stored');
  eq(m[2], _c50.scryptSync(sha50('hemligt'), Buffer.from(m[1], 'hex'), 32, { N: 16384, r: 8, p: 1, maxmem: 64 * 1048576 }).toString('hex'),
     'the key is scrypt(sha256hex(pass), salt, N 2^14, r 8, p 1) -- pinned, or every stored hash stops opening');
  eq(S.passHash('hemligt'), h, 'deterministic: a save made in one room is found from another room with the same password (D4)');
  assert(S.passHash('annat') !== h, 'another password, another hash');
  eq(m[1], S._passSalt, 'the salt inside is the server salt');
  assert(S.passMatch(h, 'hemligt') && !S.passMatch(h, 'fel') && !S.passMatch(h, ''), 'right opens, wrong and empty do not');
  const e = S.passHash('');
  assert(S.passMatch(e, '') && S.passMatch(e, undefined) && S.passMatch(e, null) && !S.passMatch(e, 'x'), 'an open room: the empty password, with the old coercion (undefined, null -> empty)');
  assert(!S.passMatch('X', 'X') && !S.passMatch(null, '') && !S.passMatch('s1$zz$zz', ''), 'a malformed stored value never opens');
  assert(S.passMatch(sha50('nyckel'), 'nyckel') && !S.passMatch(sha50('nyckel'), 'fel'), 'srv-2.6.49\'s bare SHA-256 still compares (only a value set in memory can be one: every stored one is wrapped as it loads)');
  // end to end through the verbs: create with a password, a wrong and a right join
  S.rooms.clear(); S.ipFails.clear();
  const host = { ip:'10.50.0.1', sock: recSock() };
  S.handle(host, JSON.stringify({ t:'create', room:'PW50', name:'Ann', pass:'hemligt', lobby:true }));
  const room = S.rooms.get('PW50');
  assert(room && S.PASS_RE.test(room.passHash) && room.passHash === h, 'the room stores the s1 hash');
  const g = { ip:'10.50.0.2', sock: recSock() };
  S.handle(g, JSON.stringify({ t:'join', room:'PW50', name:'Bob', pass:'fel' }));
  assert(g.sock.msgs.some(x => x.t === 'err' && /Wrong password/.test(x.msg)), 'a wrong password is refused');
  S.handle(g, JSON.stringify({ t:'join', room:'PW50', name:'Bob', pass:'hemligt' }));
  assert(g.sock.msgs.some(x => x.t === 'joined'), 'the right one seats');
  S.rooms.clear(); S.ipFails.clear();
});
test('srv-2.6.50 passwords: an old SHA-256 hash is WRAPPED as the files load -- the room, its referee key and a save of the same group open with the same passwords, and the save stays in the room\'s group', () => {
  assert(S.passUpgrade, 'no passUpgrade (srv-2.6.49)');
  const rec = S.roomSnap({ name:'Old50', passHash: sha50('fredag'), refHash: sha50('domare'), hostToken:'t', created: Date.now(), started: true, players: [{ name:'Ann', token:'a' }] });
  const back = S.roomUnsnap(rec);
  assert(S.PASS_RE.test(back.passHash) && S.PASS_RE.test(back.refHash), 'both stored hashes come back as s1');
  assert(S.passMatch(back.passHash, 'fredag') && !S.passMatch(back.passHash, 'fel'), 'the room opens with its old password, only with it');
  assert(S.passMatch(back.refHash, 'domare') && !S.passMatch(back.refHash, 'fredag'), 'the referee key too');
  eq(back.passHash, S.passHash('fredag'), 'the wrap IS the new hash of the same password (the SHA-256 the old server kept is what scrypt is fed)');
  const sv = S.saveUnsnap({ name:'fri50', passHash: sha50('fredag'), players: [] });
  eq(sv.passHash, back.passHash, 'a save of the same group lands on the same hash: the save list still finds it');
  eq(S.passUpgrade(back.passHash), back.passHash, 'an s1 hash is left alone (no double wrap on the next start)');
  eq(S.passUpgrade('X'), 'X'); eq(S.passUpgrade(null), null); eq(S.passUpgrade(''), '');
  const wasLog = console.log; let said = ''; console.log = t => { said += t + '\n'; };
  try { S.passBootDone(); } finally { console.log = wasLog; }
  assert(/moved from SHA-256 to scrypt/.test(said), 'the boot says how many it moved, and that a rollback needs the old data directory');
  said = ''; console.log = t => { said += t + '\n'; };
  try { S.passBootDone(); } finally { console.log = wasLog; }
  eq(said, '', 'and counts from zero again');
});
test('srv-2.6.50 passwords: the salt is ADOPTED from what is stored (saves first), so a restart keeps every hash comparable and nothing beside the two data files has to be kept', () => {
  assert(S.passSaltIn, 'no passSaltIn (srv-2.6.49)');
  const salt = 'a'.repeat(32), key = 'b'.repeat(64);
  eq(S.passSaltIn('[{"name":"x","passHash":"s1$' + salt + '$' + key + '"}]'), salt, 'found inside a file');
  eq(S.passSaltIn('{}'), null); eq(S.passSaltIn('[{"passHash":"' + sha50('x') + '"}]'), null, 'an old hash carries no salt');
  eq(S.passSaltIn('"s1$' + salt + '$' + key.slice(1) + '"'), null, 'only a whole s1 hash counts');
});
test('srv-2.6.50 passwords: only a SUCCESS is remembered -- a wrong guess pays the full hash every time, the right password once, and the memory stays bounded', () => {
  assert(S.PASS_OK, 'no PASS_OK (srv-2.6.49)');
  const h = S.passHash('kod50'), e = S.passHash('');
  S.passMatch(e, '');
  const real = _c50.scryptSync; let n = 0;
  _c50.scryptSync = function(){ n++; return real.apply(_c50, arguments); };
  try {
    S.PASS_OK.clear();
    S.passMatch(h, 'fel'); S.passMatch(h, 'fel'); S.passMatch(h, 'fel');
    eq(n, 3, 'three wrong guesses, three hashes');
    S.passMatch(h, 'kod50'); eq(n, 4, 'the first right one hashes');
    S.passMatch(h, 'kod50'); S.passMatch(h, 'kod50'); eq(n, 4, 'then it is remembered');
    S.passMatch(h, 'fel'); eq(n, 5, 'and a wrong guess still pays');
    S.passMatch(e, ''); S.passMatch(e, 'nope'.slice(4)); eq(n, 5, 'the empty password (an open room) is made once per salt');
    S.PASS_OK.clear();
    for (let i = 0; i < S.PASS_OK_MAX; i++) S.PASS_OK.set('filler' + i, true);   // full
    S.passMatch(h, 'kod50');
    eq(S.PASS_OK.size, S.PASS_OK_MAX, 'bounded: the oldest goes'); assert(!S.PASS_OK.has('filler0') && S.PASS_OK.has('filler1'), 'oldest first');
  } finally { _c50.scryptSync = real; S.PASS_OK.clear(); }
});
test('srv-2.6.50 the page: a report-only Content-Security-Policy whose script hashes are made from the bytes being sent -- every script element, CR LF read as the browser reads it, comments skipped', () => {
  assert(S.cspScriptHashes && S.pageHeaders, 'no page policy (srv-2.6.49)');
  const b64 = t => "'sha256-" + _c50.createHash('sha256').update(t, 'utf8').digest('base64') + "'";
  const html = '<head><!-- <script>not()</script> --><script id="a">A();\r\nB();\rC();</script></head><body><p>x</p>'
             + '<script type="text/plain" id="t">nav()</script><SCRIPT>low()</SCRIPT><script>A();\nB();\nC();</script></body>';
  eq(JSON.stringify(S.cspScriptHashes(html)), JSON.stringify([b64('A();\nB();\nC();'), b64('nav()'), b64('low()')]),
     'three distinct scripts: the comment skipped, CR LF and CR as LF, the upper-case tag, the duplicate once');
  const fs50 = require('fs'), cli = fs50.readFileSync(require('path').join(__dirname, 'elysium-vtes-bord.html'), 'utf8');
  const mine = [];
  cli.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (all, t) => { const h = b64(t); if (mine.indexOf(h) < 0) mine.push(h); return all; });
  eq(JSON.stringify(S.cspScriptHashes(cli)), JSON.stringify(mine), 'the real client: the same hashes as a plain split of its script elements (' + mine.length + ')');
  assert(mine.length >= 2, 'the guard and the main script at least');
  const hd = S.pageHeaders(cli, 'elysium.cards'), pol = hd['Content-Security-Policy-Report-Only'] || '';
  assert(mine.every(x => pol.indexOf(x) >= 0), 'every hash is in the header');
  assert(/script-src 'self' 'sha256-/.test(pol) && !/'unsafe-inline'[^;]*;?\s*$/.test(pol.split('script-src')[1].split(';')[0]), 'scripts: the page itself and its own hashes, no unsafe-inline');
  assert(/connect-src 'self' ws:\/\/elysium\.cards wss:\/\/elysium\.cards https:\/\/static\.krcg\.org/.test(pol), 'sockets to its own host spelled out, and KRCG');
  assert(/object-src 'none'/.test(pol) && /base-uri 'none'/.test(pol) && /form-action 'none'/.test(pol), 'no plugins, no base, no forms');
  assert(/img-src 'self' data: blob: https:\/\/static\.krcg\.org/.test(pol) && /fonts\.googleapis\.com/.test(pol) && /fonts\.gstatic\.com/.test(pol), 'images, KRCG and the two font hosts');
  assert(hd['Content-Security-Policy'] === undefined, 'REPORT-ONLY in this release: nothing is blocked');
  eq(hd['X-Frame-Options'], 'DENY'); eq(hd['X-Content-Type-Options'], 'nosniff'); eq(hd['Referrer-Policy'], 'no-referrer'); eq(hd['Cache-Control'], 'no-store');
  const evil = S.pageHeaders(cli, "evil.example; script-src *")['Content-Security-Policy-Report-Only'];
  assert(!/script-src \*/.test(evil) && !/evil/.test(evil), 'a Host header is spelled into the policy only when it is a host');
  assert(/ws:\/\/\[::1\]:8123/.test(S.cspPolicy([], '[::1]:8123')) && /ws:\/\/192\.168\.1\.42:8123/.test(S.cspPolicy([], '192.168.1.42:8123')), 'a LAN address and an IPv6 one are hosts');
  assert(/sandbox/.test(S.IMG_CSP) && /default-src 'none'/.test(S.IMG_CSP), '/images/: a sandbox, nothing runs');
});

test('srv-2.6.50 /client-error keeps a policy report as kind csp (the digest counts it apart), and anything else unknown is still a crash', () => {
  const r = S.errRecord({ kind: 'csp', ver: '2.6.173', msg: 'CSP would block script-src-elem: inline', src: 'https://elysium.cards/', line: 7, col: 3, evil: 'x' });
  eq(r.kind, 'csp', 'kept'); eq(r.msg, 'CSP would block script-src-elem: inline'); eq(r.evil, undefined, 'the whitelist holds');
  eq(S.errRecord({ kind: 'whatever' }).kind, 'crash'); eq(S.errRecord({ kind: 'report' }).kind, 'report'); eq(S.errRecord({}).kind, 'crash');
});

test('srv-2.6.51 (bot v0.6.221\'s ask) the game is over when every OTHER seat is ousted: the last live seat\'s pass is ignored -- no turn comes back, the marker stays, nothing is said; an unoust brings the game back; a vacant seat beside it or a table of one still gets the turn back', () => {
  const mk = names => names.map(nm => ({ name: nm, sock: recSock() }));
  const turns = p => p.sock.msgs.filter(m => m.t === 'turn');
  let ps = mk(['A', 'B', 'C']); ps[1].out = true; ps[2].out = true;
  let room = { started: true, players: ps, watchers: [], turnSeat: 1 };
  S.GAME_HANDLERS.pass({ sock: ps[0].sock }, room, ps[0], { t: 'pass' });
  eq(room.turnSeat, 1, 'the marker stays'); eq(turns(ps[0]).length, 0, 'no turn comes back (srv-2.6.50: the winner\'s own turn again, and a bot played it)');
  eq(ps[0].sock.msgs.filter(m => m.t === 'err').length, 0, 'silent, like the ousted seat\'s late pass');
  ps[1].out = false; S.GAME_HANDLERS.pass({ sock: ps[0].sock }, room, ps[0], { t: 'pass' });
  eq(room.turnSeat, 2, 'after an unoust the held turn moves on to the seat that came back'); eq(turns(ps[1]).length, 1);
  ps = mk(['A', 'B', 'C']); ps[1].out = true; ps[2].vacant = true;
  room = { started: true, players: ps, watchers: [], turnSeat: 1 };
  S.GAME_HANDLERS.pass({ sock: ps[0].sock }, room, ps[0], { t: 'pass' });
  eq(turns(ps[0]).length, 1, 'a vacant seat is still in the game: the turn comes back, as before'); eq(room.turnSeat, 1);
  ps = mk(['A']); room = { started: true, players: ps, watchers: [], turnSeat: 1 };
  S.GAME_HANDLERS.pass({ sock: ps[0].sock }, room, ps[0], { t: 'pass' });
  eq(turns(ps[0]).length, 1, 'a table of one passes to itself (a solo game is not over)');
  ps = mk(['A', 'B', 'C']); ps[2].out = true; room = { started: true, players: ps, watchers: [], turnSeat: 1 };
  S.GAME_HANDLERS.pass({ sock: ps[0].sock }, room, ps[0], { t: 'pass' });
  eq(room.turnSeat, 2, 'one opponent left: the prey takes the turn');
});

/* === srv-2.6.52 THE SAVES HOLD (a player's questions, passed on by the owner, 24 Nov 2026) === */
test('srv-2.6.52 every message that can change what the snapshot stores schedules a write -- 250 ms after a pile, seat, turn, score or roster change, 2 s after a board or hand escrow, the sooner one wins; relays, reads and a socket at no table schedule nothing', () => {
  if (!S.snapAfter || !S._snapCancel) throw new Error('the snapshot scheduler is not exposed (srv-2.6.51 has none)');
  eq(S.SNAP_FAST_MS, 250); eq(S.SNAP_SLOW_MS, 2000);
  const { room, cs } = seatTable(['P1', 'P2']);
  room.players.forEach(q => { q.game = { deckName:'D', deckLib:['a','b','c'], deckCrypt:['v'], lib:['a','b','c'], crypt:['v'] }; });
  const due = () => S._snapPending ? S._snapAt - Date.now() : null;
  S._snapCancel(); S.handle(cs[0], JSON.stringify({ t:'draw' }));
  assert(due() !== null && due() <= 250, 'a draw: a write within 250 ms (' + due() + ')');
  S._snapCancel(); S.handle(cs[0], JSON.stringify({ t:'board', pub:{ pool:30, cards:[] } }));
  assert(due() !== null && due() > 1500 && due() <= 2000, 'a board push: within 2 s (' + due() + ')');
  S._snapCancel(); room.started = true; S.handle(cs[0], JSON.stringify({ t:'tally', mode:'combat', ph:1 })); assert(room.tally && due() > 1500, 'srv-2.6.57: a counter that moves: within 2 s (' + due() + ')'); S.handle(cs[0], JSON.stringify({ t:'tally', mode:null })); assert(!room.tally && due() <= 250, 'and that the combat is over at once (' + due() + ')');
  S.handle(cs[0], JSON.stringify({ t:'drawCrypt' }));
  assert(due() <= 250, 'a draw after it brings the write forward (' + due() + ')');
  S.handle(cs[1], JSON.stringify({ t:'board', pub:{ pool:30, cards:[] } }));
  assert(due() <= 250, 'a board after a draw rides the sooner write');
  for (const t of ['chat', 'say', 'fx', 'log', 'tool', 'roll', 'browse', 'ledgerGet', 'listSaves']){
    S._snapCancel(); S.handle(cs[0], JSON.stringify({ t, msg:'x', i: 1, kind:'coin', pile:'library' }));
    eq(S._snapPending, false, t + ' schedules nothing');
  }
  S._snapCancel(); S.handle(cs[0], JSON.stringify({ t:'tally', mode:'block', a:1, b:0 })); assert(due() > 1500 && due() <= 2000, 'the shared counters: like a board (srv-2.6.57 stores them)');
  S._snapCancel(); S.handle({ ip:'10.9.9.9', sock: recSock() }, JSON.stringify({ t:'draw' }));
  eq(S._snapPending, false, 'a socket at no table schedules nothing (its draw is refused)');
  S._snapCancel(); S.handle({ ip:'10.9.9.8', sock: recSock() }, JSON.stringify({ t:'create', room:'Fresh52', name:'Ny', lobby:true }));
  assert(S._snapPending && due() <= 250, 'a new room is on disk within moments (srv-2.6.51 lost a room younger than a minute on kill -9)');
  const lob = seatTable(['L1', 'L2'], { lobby: true });
  S._snapCancel(); S.handle(lob.cs[1], JSON.stringify({ t:'leave' }));
  assert(S._snapPending, 'a leave takes the room off the connection and still schedules a write');
  const persisted = ['deck', 'redeal', 'draw', 'drawCrypt', 'pileTop', 'pileReturn', 'shufPile', 'pileTake', 'reveal', 'pileBulk', 'pass', 'seat', 'start',
                     'botcfg', 'bounty', 'vp', 'unoust', 'hostSetPool', 'hostOust', 'hostUnoust', 'hostPass', 'hostSetClock', 'setHelperPolicy',
                     'kick', 'closeRoom', 'demote', 'promote', 'mute', 'saveMatch', 'delSave', 'loadMatch', 'leave', 'board', 'handEscrow', 'tally', 'again'];
  for (const t of persisted) assert(!S.SNAP_SKIP.has(t), t + ' changes what the snapshot stores');
  const all = Object.keys(S.GAME_HANDLERS);
  eq(all.filter(t => !S.SNAP_SKIP.has(t) && persisted.indexOf(t) < 0).join(','), '', 'every in-game verb is classified (a new one: put it in SNAP_SKIP only if it changes nothing roomSnap stores)');
  S._snapCancel(); S.rooms.clear();
});
test('srv-2.6.52 the snapshot keeps each seat\'s own board: the owner gets it back with its hidden names, the others the public board made from it (srv-2.6.51 kept the decks and lost the boards)', () => {
  if (!S.seatBoards) throw new Error('seatBoards is not exposed (srv-2.6.51)');
  const { room, cs } = seatTable(['P1', 'P2']);
  const own = { deckName:'Secret Deck', pool: 27, cards:[{ id:'c1', name:'Open Card', kind:'lib', zone:'ready', x:5, y:6 }, { id:'c2', name:'Secret Vamp', kind:'crypt', zone:'uncontrolled', faceDown:true, x:9, y:9, blood:2 }] };
  S.handle(cs[0], JSON.stringify({ t:'board', pub: own }));
  const disk = JSON.parse(JSON.stringify(S.roomSnap(room)));
  assert(disk.players[0].pubOwn && disk.players[0].pubOwn.cards.length === 2, 'written: ' + JSON.stringify(disk.players[0].pubOwn));
  eq(disk.players[0].pubOwn.cards[1].name, 'Secret Vamp', 'the own board keeps the face-down name (like a named save\'s pubOwn)');
  const back = S.roomUnsnap(disk);
  eq(back.players[0].pubOwn.cards[1].name, 'Secret Vamp', 'read back for the owner');
  eq(back.players[0].pub.cards[1].name, undefined, 'the public board made from it hides the face-down name');
  eq(back.players[0].pub.deckName, '', 'and the deck name');
  eq(back.players[0].pub.pool, 27);
  eq(back.players[1].pubOwn, undefined, 'a seat that never pushed a board has none'); eq(back.players[1].pub, undefined);
  S.rooms.clear(); S.rooms.set(back.name, back);
  const me = recSock(), them = recSock();
  back.players[0].sock = me; back.players[1].sock = them;
  S.joinReply(me, back, back.players[0]); S.joinReply(them, back, back.players[1]);
  const j = me.msgs.find(m => m.t === 'joined');
  eq(j.myPub.cards[1].name, 'Secret Vamp', 'the owner rejoining after a restart is offered its board, hidden names and all');
  const bd = them.msgs.find(m => m.t === 'board' && m.seat === 1);
  assert(bd && bd.pub.cards.length === 2 && bd.pub.cards[1].name === undefined, 'another seat sees the board, not the hidden name: ' + JSON.stringify(bd && bd.pub.cards));
  const legacy = JSON.parse(JSON.stringify(disk)); delete legacy.players[0].pubOwn;
  eq(S.roomUnsnap(legacy).players[0].pubOwn, undefined, 'a srv-2.6.51 record: no board, as before');
  const junk = JSON.parse(JSON.stringify(disk)); junk.players[0].pubOwn = 'oops';
  eq(S.roomUnsnap(junk).players[0].pubOwn, undefined, 'a garbled board is dropped');
  S.rooms.clear();
});
test('srv-2.6.52 a named save belongs to the room\'s name AND password: another room with the same password neither sees, deletes, overwrites nor loads it; the name is compared case-blind; a save without roomName keeps the password-only rule', () => {
  if (!S.saveGroupOk) throw new Error('saveGroupOk is not exposed (srv-2.6.51)');
  const room = { name:'Fredag', passHash:'PH' }, sv = { name:'s', passHash:'PH', roomName:'Fredag' };
  eq(S.saveGroupOk(sv, room), true);
  eq(S.saveGroupOk(sv, { name:'  fredag ', passHash:'PH' }), true, 'case and spaces do not split a group');
  eq(S.saveGroupOk(sv, { name:'Lördag', passHash:'PH' }), false, 'same password, another room name');
  eq(S.saveGroupOk(sv, { name:'Fredag', passHash:'XX' }), false, 'same name, another password');
  eq(S.saveGroupOk({ name:'old', passHash:'PH' }, { name:'Anything', passHash:'PH' }), true, 'no roomName: the password alone, as before');
  S.saves.clear(); S.rooms.clear();
  const mk = (name, ip) => { const c = { ip, sock: recSock() }; S.handle(c, JSON.stringify({ t:'create', room:name, name:'Host', pass:'vtes', lobby:true })); const r = S.rooms.get(name); r.started = true; c.sock.msgs.length = 0; return { c, r }; };
  const A = mk('Fredag', '10.52.0.1'), B = mk('Strangers', '10.52.0.2');
  eq(A.r.passHash, B.r.passHash, 'set up: two groups that happen to share a password');
  S.handle(A.c, JSON.stringify({ t:'saveMatch', name:'Friday game' }));
  assert(S.saves.has('Friday game'), 'group A saved: ' + JSON.stringify(A.c.sock.msgs.filter(m => m.t === 'err')));
  S.handle(B.c, JSON.stringify({ t:'listSaves' }));
  eq(B.c.sock.msgs.find(m => m.t === 'saveList').saves.length, 0, 'the strangers do not see it (srv-2.6.51 listed it, players and all)');
  S.handle(B.c, JSON.stringify({ t:'delSave', name:'Friday game' }));
  assert(S.saves.has('Friday game'), 'nor delete it');
  S.handle(B.c, JSON.stringify({ t:'saveMatch', name:'Friday game', overwrite:true }));
  assert(B.c.sock.msgs.some(m => m.t === 'err' && /another table/.test(m.msg || '')), 'nor overwrite it');
  eq(S.saves.get('Friday game').roomName, 'Fredag');
  B.r.started = false; B.c.sock.msgs.length = 0;
  S.handle(B.c, JSON.stringify({ t:'loadMatch', name:'Friday game' }));
  assert(B.c.sock.msgs.some(m => m.t === 'err' && /another name or password/.test(m.msg || '')), 'nor load it: ' + JSON.stringify(B.c.sock.msgs));
  S.handle(A.c, JSON.stringify({ t:'listSaves' }));
  const al = A.c.sock.msgs.filter(m => m.t === 'saveList').pop();
  eq(al.saves.length, 1, 'the group itself sees its save'); eq(al.needPass, undefined, 'and may save');
  S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.52 a room without a password cannot save (every one of them hashed the same empty password: one shared list of three); listSaves says so before the host tries', () => {
  S.saves.clear(); S.rooms.clear();
  const c = { ip:'10.52.1.1', sock: recSock() };
  S.handle(c, JSON.stringify({ t:'create', room:'Open', name:'Host', lobby:true }));
  const r = S.rooms.get('Open'); r.started = true; c.sock.msgs.length = 0;
  S.handle(c, JSON.stringify({ t:'saveMatch', name:'x' }));
  const er = c.sock.msgs.find(m => m.t === 'err');
  assert(er && er.code === 'saveNeedsPass' && /password/.test(er.msg), 'refused with a code and a sentence: ' + JSON.stringify(er));
  eq(S.saves.size, 0, 'nothing stored');
  S.handle(c, JSON.stringify({ t:'listSaves' }));
  eq(c.sock.msgs.find(m => m.t === 'saveList').needPass, true, 'the list says the room cannot save');
  S.rooms.clear();
});
test('srv-2.6.52 an existing save of the group is replaced only with overwrite:true -- without it the answer is err code saveExists with the name and when it was saved (srv-2.6.51 replaced it silently); an empty name carries the time', () => {
  S.saves.clear(); S.rooms.clear();
  const c = { ip:'10.52.2.1', sock: recSock() };
  S.handle(c, JSON.stringify({ t:'create', room:'Weekly', name:'Host', pass:'pw', lobby:true }));
  S.rooms.get('Weekly').started = true;
  S.handle(c, JSON.stringify({ t:'saveMatch', name:'Friday game' }));
  const first = S.saves.get('Friday game'); assert(first, 'saved');
  first.savedAt -= 60000; const was = first.savedAt;
  c.sock.msgs.length = 0;
  S.handle(c, JSON.stringify({ t:'saveMatch', name:'Friday game' }));
  const er = c.sock.msgs.find(m => m.t === 'err');
  assert(er && er.code === 'saveExists' && er.name === 'Friday game' && er.savedAt === was, 'asked, not replaced: ' + JSON.stringify(er));
  assert(/already exists/.test(er.msg), 'with a sentence an older client can show');
  eq(S.saves.get('Friday game').savedAt, was, 'the save is untouched');
  S.handle(c, JSON.stringify({ t:'saveMatch', name:'Friday game', overwrite:true }));
  assert(S.saves.get('Friday game').savedAt > was, 'overwrite:true replaces it');
  assert(c.sock.msgs.some(m => m.t === 'matchSaved'), 'and says so');
  c.sock.msgs.length = 0;
  S.handle(c, JSON.stringify({ t:'saveMatch', name:'' }));
  const ms = c.sock.msgs.find(m => m.t === 'matchSaved');
  assert(ms && /^Weekly \d{4}-\d\d-\d\d \d\d:\d\d UTC$/.test(ms.name), 'an empty name: the room and the time: ' + JSON.stringify(ms && ms.name));
  S.saves.clear();
  const long = 'L'.repeat(32);
  S.rooms.clear(); const c2 = { ip:'10.52.2.2', sock: recSock() };
  S.handle(c2, JSON.stringify({ t:'create', room: long, name:'Host', pass:'pw', lobby:true }));
  const r2 = [...S.rooms.values()][0]; r2.started = true;
  S.handle(c2, JSON.stringify({ t:'saveMatch', name:'' }));
  const nm = [...S.saves.keys()][0] || '';
  assert(nm.length <= 40 && / UTC$/.test(nm), 'a long room name is cut, never the time: ' + JSON.stringify(nm));
  S.saves.clear(); S.rooms.clear();
});

/* === srv-2.6.53 THE SEARCH IS TOLD (item G, on the owner's go, 24 Nov 2026) === */
test('srv-2.6.53 a search lists the pile by NAME, never in its order, and the server tells the table -- srv-2.6.52 sent it top-first and left the line to the client, so a modified client could read its own library order in silence', () => {
  const { room, cs } = seatTable(['P1', 'P2']);
  const order = ['Zeta', 'Alpha', 'Mid', 'Alpha', 'Beta'];                   // index 4 is the top
  room.players[0].game = { deckName:'D', deckLib: order.slice(), deckCrypt:['Vc', 'Va'], lib: order.slice(), crypt:['Vc', 'Va'] };
  S.handle(cs[0], JSON.stringify({ t:'browse', pile:'library' }));
  const pl = cs[0].sock.msgs.find(m => m.t === 'pileList');
  eq(JSON.stringify(pl && pl.names), JSON.stringify(['Alpha', 'Alpha', 'Beta', 'Mid', 'Zeta']), 'sorted by name (srv-2.6.52 sent Beta, Alpha, Mid, Alpha, Zeta -- the order)');
  assert(!cs[1].sock.msgs.some(m => m.t === 'pileList'), 'the list goes to its owner alone');
  for (const c of cs) assert(c.sock.msgs.some(m => m.t === 'sys' && m.msg === 'P1 searches their library.'), 'every seat hears it from the server');
  eq(JSON.stringify(room.players[0].game.lib), JSON.stringify(order), 'a search moves nothing');
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[0], JSON.stringify({ t:'browse', pile:'crypt' }));
  eq(JSON.stringify(cs[0].sock.msgs.find(m => m.t === 'pileList').names), '["Va","Vc"]', 'the crypt too');
  assert(cs[1].sock.msgs.some(m => m.t === 'sys' && m.msg === 'P1 searches their crypt.'));
  S.rooms.clear();
});
test('srv-2.6.53 a fetch from the search takes the card by name -- the copy nearest the top, whatever index the sorted list gave it -- and is told without naming it; a name not in the pile is refused', () => {
  const { room, cs } = seatTable(['P1', 'P2']);
  room.players[0].game = { deckName:'D', deckLib:[], deckCrypt:[], lib:['Alpha', 'Beta', 'Alpha', 'Zeta'], crypt:['Vb', 'Va'] };
  S.handle(cs[0], JSON.stringify({ t:'pileTake', pile:'library', name:'Alpha', i: 3 }));   // i 3 pointed at the bottom Alpha under srv-2.6.52's top-first index
  const dr = cs[0].sock.msgs.find(m => m.t === 'drew');
  assert(dr && dr.name === 'Alpha' && dr.took === true && dr.zone === 'hand', 'taken: ' + JSON.stringify(dr));
  eq(JSON.stringify(room.players[0].game.lib), '["Alpha","Beta","Zeta"]', 'the copy nearest the top went (index 2), not the one the list index pointed at (srv-2.6.52 took index 0: Beta, Alpha, Zeta)');
  for (const c of cs) assert(c.sock.msgs.some(m => m.t === 'sys' && m.msg === 'P1 fetches a card from their library.'), 'told to every seat');
  assert(!cs[1].sock.msgs.some(m => m.t === 'sys' && /Alpha/.test(m.msg)), 'no card named');
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[0], JSON.stringify({ t:'pileTake', pile:'crypt', name:'Va' }));
  assert(cs[0].sock.msgs.some(m => m.t === 'drew' && m.zone === 'uncontrolled' && m.name === 'Va'));
  assert(cs[1].sock.msgs.some(m => m.t === 'sys' && m.msg === 'P1 fetches a card from their crypt to their uncontrolled region.'));
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[0], JSON.stringify({ t:'pileTake', pile:'library', name:'Nothere' }));
  assert(cs[0].sock.msgs.some(m => m.t === 'err' && /no longer there/.test(m.msg)), 'refused');
  assert(!cs[1].sock.msgs.some(m => m.t === 'sys'), 'and nothing told');
  S.rooms.clear();
});
test('srv-2.6.53 a park from the top is told by the server (the owner sees those cards): the count, the pile, no names; a lobby hears nothing', () => {
  const { room, cs } = seatTable(['P1', 'P2']);
  room.players[0].game = { deckName:'D', deckLib:[], deckCrypt:[], lib:['A', 'B', 'C', 'D'], crypt:['V1', 'V2'] };
  S.handle(cs[0], JSON.stringify({ t:'reveal', n: 3 }));
  eq(JSON.stringify(cs[0].sock.msgs.find(m => m.t === 'revealed').names), '["D","C","B"]', 'the owner gets the top three, in order');
  assert(cs[1].sock.msgs.some(m => m.t === 'sys' && m.msg === 'P1 parks the top 3 cards of their library face down.'), 'told: ' + JSON.stringify(cs[1].sock.msgs));
  cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[0], JSON.stringify({ t:'reveal', kind:'crypt', n: 1 }));
  assert(cs[1].sock.msgs.some(m => m.t === 'sys' && m.msg === 'P1 parks the top card of their crypt face down.'));
  const lob = seatTable(['L1', 'L2'], { lobby: true });
  const msgs = [];
  S.pileAnnounce(lob.room, { name:'L1' }, 'x'); lob.cs.forEach(c => msgs.push(...c.sock.msgs));
  eq(msgs.filter(m => m.t === 'sys').length, 0, 'not at a table that has not started');
  S.rooms.clear();
});
test('srv-2.6.55 the last Methuselah remaining gets one more VP (rulebook, Ending the Game): paid by the oust that leaves one seat in the game, told to the table, taken back by an un-oust, kept over a restart; never while two are left or a seat is vacant, and never when the table settles by hand', () => {
  let { room, cs } = seatTable(['P1', 'P2', 'P3']); const vp = () => room.players.map(p => p.vp || 0).join(), says = re => cs[0].sock.msgs.filter(x => x.t === 'sys' && re.test(x.msg)).length;
  S.handle(cs[1], JSON.stringify({ t:'bounty' })); eq(vp(), '1,0,0', 'two are left'); eq(says(/last Methuselah/), 0); later(room);
  S.handle(cs[2], JSON.stringify({ t:'bounty' })); eq(vp(), '3,0,0', 'the second prey, and the last one remaining'); assert(cs[0].sock.msgs.some(x => x.t === 'sys' && x.msg === 'P1 is the last Methuselah remaining: 1 more VP.')); eq(cs[0].sock.msgs.filter(x => x.t === 'roster').pop().players[0].vp, 3, 'in the roster everybody gets');
  eq(S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))).players[2].vpLast, 1, 'a restart remembers it');
  S.handle(cs[2], JSON.stringify({ t:'unoust' })); eq(vp(), '1,0,0', 'both go back'); assert(says(/P3 returns to the game\. The 1 VP goes back from P1\. P1 is no longer the last one remaining: 1 VP less\./)); S.handle(cs[2], JSON.stringify({ t:'unoust' })); eq(vp(), '1,0,0', 'once'); later(room);
  S.handle(cs[0], JSON.stringify({ t:'bounty' })); eq(vp(), '1,0,2', 'the last one need not be a predator before: P3 takes P1\'s VP and the last one'); 
  ({ room, cs } = seatTable(['P1', 'P2', 'P3'])); room.players[2].vacant = true; S.handle(cs[1], JSON.stringify({ t:'bounty' })); eq(vp(), '1,0,0', 'a vacant seat waits for somebody: the game goes on');
  ({ room, cs } = seatTable(['P1', 'P2'])); S.handle(cs[1], JSON.stringify({ t:'bounty', award:false })); eq(vp(), '0,0', 'a table that settles by hand settles this too'); ({ room, cs } = seatTable(['P1', 'P2'])); room.tournLock = true; S.handle(cs[1], JSON.stringify({ t:'bounty', award:false })); eq(vp(), '2,0', 'under the tournament lock VP comes only from here');
  ({ room, cs } = seatTable(['P1', 'P2'])); S.handle(cs[0], JSON.stringify({ t:'hostOust', seat: 2 })); eq(vp(), '2,0', 'the host\'s oust is the same'); S.handle(cs[0], JSON.stringify({ t:'hostUnoust', seat: 2 })); eq(vp(), '0,0');
  S.rooms.clear();
});
test('srv-2.6.55 ousted at the same moment as their prey, a Methuselah gets the VP but no 6 pool (rulebook, Ending the Game, the exception): no bounty message to a predator whose own pool is 0, and the table is told why', () => {
  const { room, cs } = seatTable(['P1', 'P2', 'P3']), got = i => cs[i].sock.msgs.filter(x => x.t === 'bounty').length, last = () => cs[0].sock.msgs.filter(x => x.t === 'sys' && /was ousted/.test(x.msg)).pop().msg; room.players.forEach((p, i) => { p.pub = Object.assign(p.pub || {}, { pool: [20, 0, 0][i] }); });
  S.handle(cs[2], JSON.stringify({ t:'bounty' })); eq(room.players[1].vp, 1, 'P2 has the VP for P3'); eq(got(1), 0, 'and no pool'); assert(/P3 was ousted — 1 VP goes to P2, who is out of pool at the same moment: no 6 pool\./.test(last()), last());
  S.handle(cs[1], JSON.stringify({ t:'bounty' })); eq(room.players[0].vp, 2, 'P1: the VP for P2, and the last one remaining'); eq(got(0), 1, 'and the 6 pool'); assert(/the 6 pool bounty and 1 VP go to P1/.test(last()), last()); S.rooms.clear();
});

test('srv-2.6.55 a spectator hears the table\'s helper policy and the counts of what is going on, as a seated player does: before this their client fell back on its own Tournament mode setting and showed no action, block, vote or combat', () => {
  const { room, cs } = seatTable(['P1', 'P2']); S.handle(cs[0], JSON.stringify({ t:'setHelperPolicy', policy:{ settings:{ on:true, resCombat:true }, allowLocal:false, tournament:false } })); S.handle(cs[0], JSON.stringify({ t:'tally', mode:'vote', a:3, b:1 }));
  const w = { ip:'10.4.0.19', sock: recSock() }; S.handle(w, JSON.stringify({ t:'join', room: room.name, pass:'', name:'Wanda', spect:true })); const j = w.sock.msgs.find(m => m.t === 'joined'), t = w.sock.msgs.filter(m => m.t === 'tally');
  eq(j.spect, true); eq(j.helperPolicy.settings.resCombat, true, 'the host\'s settings'); eq(j.helperPolicy.allowLocal, false); eq(t.length, 1, 'the live counts, once'); eq([t[0].mode, t[0].a, t[0].b].join(), 'vote,3,1');
  assert(w.sock.msgs.findIndex(m => m.t === 'tally') > w.sock.msgs.findIndex(m => m.t === 'joined'), 'after the welcome'); S.rooms.clear();
  const n = seatTable(['P1', 'P2']), v = { ip:'10.4.0.20', sock: recSock() }; S.handle(v, JSON.stringify({ t:'join', room: n.room.name, pass:'', name:'Wanda', spect:true })); eq(v.sock.msgs.find(m => m.t === 'joined').helperPolicy.allowLocal, true, 'no policy set: everyone\'s own settings'); eq(v.sock.msgs.filter(m => m.t === 'tally').length, 0, 'nothing is going on'); S.rooms.clear();
});

/* === srv-2.6.57: THE SEAT COMES BACK (#123) === */
const VERB = (c, o) => S.handle(c, JSON.stringify(o)), LAST = (c, t) => c.sock.msgs.filter(m => m.t === t).pop(), TEXT = (c, t) => c.sock.msgs.filter(m => m.t === t).map(m => m.msg).join(' | ');
const WRONG = () => [...S.ipFails.values()].reduce((n, l) => n + l.length, 0);   // the wrong passwords counted (a key with an empty list is only somebody who was asked)
const conn57 = ip => { const c = { ip, sock: recSock() }; if (S.conns) S.conns.add(c); return c; };
const PUB57 = (pool, lib, crypt, more) => Object.assign({ pool, counts: { hand: 7, library: lib, crypt }, cards: [] }, more);
const DEAL57 = cs => { cs.forEach((c, i) => { VERB(c, { t:'deck', name:'D', library: Array.from({ length: 60 }, (_, k) => ({ name: 'L' + k, qty: 1 })), crypt: Array.from({ length: 12 }, (_, k) => ({ name: 'C' + k, qty: 1 })) }); VERB(c, { t:'seat', seat: i + 1 }); }); VERB(cs[0], { t:'start' }); if (!cs[0].room.started) throw new Error('not started: ' + TEXT(cs[0], 'err')); }, DRAW = (c, n) => { for (let i = 0; i < n; i++) VERB(c, { t:'draw' }); };
const room57 = (names, pass, room) => { S.rooms.clear(); S.ipFails.clear(); const net = ++_stN, cs = names.map((n, k) => { const c = conn57('10.57.' + net + '.' + (k + 1)); VERB(c, k ? { t:'join', room: room || 'R57', pass, name:n, v:'2.6.197' } : { t:'create', room: room || 'R57', name:n, pass, lobby:true, v:'2.6.197' }); return c; }); return { cs, room: S.rooms.get(room || 'R57') }; };
test('srv-2.6.57 a save is a copy: what happens at the table after it does not reach it, and a room that plays on from it does not either (srv-2.6.56 held the live piles: every later draw left the save too)', () => {
  S.saves.clear(); const { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); VERB(cs[0], { t:'board', pub: PUB57(30, 53, 8) }); VERB(cs[0], { t:'saveMatch', name:'copy' });
  const sv = S.saves.get('copy'), was = JSON.stringify(sv.players), libN = sv.players[0].game.lib.length; DRAW(cs[0], 3); room.players[0].pub.pool = 1; eq(JSON.stringify(sv.players), was, 'the draw did not reach it'); assert(room.players[0].game.lib.length < libN, 'and there was one');
  const L = conn57('10.57.9.1'); S.rooms.clear(); VERB(L, { t:'create', room:'R57', name:'Ann', pass:'pw', lobby:true }); VERB(L, { t:'loadMatch', name:'copy' }); assert(LAST(L, 'took'), TEXT(L, 'err')); DRAW(L, 5); eq(S.rooms.get('R57').players[0].game.lib.length, libN - 5); eq(JSON.stringify(S.saves.get('copy').players), was, 'nor does one in the room that was loaded from it'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 a save names the seats it caught in mid-move: those whose board tells of other piles than the server\'s -- never a bot, an open or an ousted seat, or one that has sent no board', () => {
  S.saves.clear(); const { cs, room } = room57(['Ann', 'Bob', 'Cleo', 'Dan', 'Eve'], 'pw'); DEAL57(cs); const n = i => [room.players[i].game.lib.length, room.players[i].game.crypt.length]; cs.slice(0, 4).forEach((c, i) => VERB(c, { t:'board', pub: PUB57(30, ...n(i)) }));
  const mid = () => { VERB(cs[0], { t:'saveMatch', name:'mid', overwrite:true }); return LAST(cs[0], 'matchSaved').midMove; }; eq(mid(), undefined, 'everybody is up to date'); DRAW(cs[1], 1); eq(JSON.stringify(mid()), '["Bob"]', 'Bob\'s card has left the library and his board has not said so yet'); VERB(cs[1], { t:'board', pub: PUB57(30, ...n(1)) }); eq(mid(), undefined, 'now it has');
  cs.slice(1, 4).forEach(c => DRAW(c, 1)); room.players[2].bot = true; room.players[3].out = true; eq(JSON.stringify(mid()), '["Bob"]', 'a bot keeps its own hand, an ousted seat has none to lose'); room.players[1].vacant = true; eq(mid(), undefined); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 a card from the crypt catches a seat in mid-move as one from the library does; and whoever comes to watch a lobby is shown the lobby', () => {
  S.saves.clear(); const { cs, room } = room57(['Ann', 'Bob'], 'pw'), W = conn57('10.57.9.40'); VERB(W, { t:'join', room:'R57', name:'Wim', pass:'pw', spect:true, v:'2.6.197' }); assert(LAST(W, 'lobby') && LAST(W, 'lobby').players.length === 2, 'the watcher has the lobby'); DEAL57(cs); const n = i => [room.players[i].game.lib.length, room.players[i].game.crypt.length]; cs.forEach((c, i) => VERB(c, { t:'board', pub: PUB57(30, ...n(i)) }));
  VERB(cs[1], { t:'drawCrypt' }); VERB(cs[0], { t:'saveMatch', name:'c' }); eq(JSON.stringify(LAST(cs[0], 'matchSaved').midMove), '["Bob"]'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 the version a page has said belongs to its seat: a page older than v2.6.197 whose line is down when the match is loaded does not come back into it by itself (it would send an empty board), also after a restart of the server; one that says it only at its first join does', () => {
  S.saves.clear(); let ip = 0; for (const [v, restart, want] of [['2.6.196', false, false], ['2.6.196', true, false], ['2.6.197', false, true], ['2.6.197', true, true], [undefined, false, false]]) {
    let { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); cs.forEach((c, i) => { VERB(c, { t:'board', pub: PUB57(20 + i, 53, 8) }); VERB(c, { t:'handEscrow', blob:'AAAA' + i }); }); VERB(cs[0], { t:'saveMatch', name:'v', overwrite:true }); S.rooms.clear();
    const A = conn57('10.57.8.' + ++ip), B = conn57('10.57.8.' + ++ip); VERB(A, { t:'create', room:'R57', name:'Ann', pass:'pw', lobby:true, v:'2.6.197' }); VERB(B, { t:'join', room:'R57', name:'Bob', pass:'pw', v }); room = S.rooms.get('R57'); const tok = room.players[1].token; S.drop(B); B.closed = true; const B2 = conn57('10.57.8.' + ++ip); VERB(B2, { t:'join', room:'R57', token: tok }); eq(room.players[1].v, v, 'a way back that does not say it keeps it');
    S.drop(B2); B2.closed = true; if (restart) { const r2 = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); r2.players[0].sock = A.sock; S.rooms.set('R57', r2); A.room = r2; A.player = r2.players[0]; room = r2; } VERB(A, { t:'loadMatch', name:'v' }); const B3 = conn57('10.57.8.' + ++ip); VERB(B3, { t:'join', room:'R57', token: tok }); eq(!!LAST(B3, 'joined'), want, v + (restart ? ', restarted' : '')); S.rooms.clear();
  } S.saves.clear();
});
test('srv-2.6.57 a bot process does not take up a seat in a game that has begun, neither a loaded match nor one it has left; with its token it is back, and a person may take the seat by name', () => {
  S.saves.clear(); let { cs, room } = room57(['Ann', 'Igor'], 'pw'); room.players[1].bot = true; DEAL57(cs); VERB(cs[1], { t:'board', pub: PUB57(24, 53, 8) }); VERB(cs[0], { t:'saveMatch', name:'b' }); const tok = room.players[1].token; S.drop(cs[1]); cs[1].closed = true; const by = (o, k) => { const c = conn57('10.57.7.' + k); VERB(c, Object.assign({ t:'join', room:'R57', name:'Igor', pass:'pw' }, o)); return c; };
  let c = by({ bot: true }, 1); eq(LAST(c, 'joined'), undefined); assert(/A bot cannot take up a seat in a game that has begun/.test(TEXT(c, 'err')), TEXT(c, 'err')); eq(room.players[1].pub.pool, 24, 'the seat stands'); c = by({ bot: true, token: tok }, 2); assert(LAST(c, 'joined'), 'its own line comes back'); S.drop(c); c.closed = true;
  ({ cs, room } = room57(['Ann', 'Igor'], 'pw')); S.drop(cs[1]); cs[1].closed = true; c = by({ bot: true }, 3); assert(LAST(c, 'joined'), 'in a lobby it may'); S.drop(c); c.closed = true; VERB(cs[0], { t:'loadMatch', name:'b' }); room = S.rooms.get('R57'); c = by({ bot: true }, 4); eq(LAST(c, 'joined'), undefined, 'a loaded match'); c = by({ v:'2.6.197' }, 5); eq(LAST(c, 'joined').seat, 2, 'a person'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 a page that comes back with the token of a seat which somebody has taken by name since is told so, also in a room without a password (it read "Player name is required"); nobody is counted as guessing', () => {
  for (const pass of ['pw', '']) { const { cs, room } = room57(['Ann', 'Bob'], pass); DEAL57(cs); const tok = room.players[1].token; S.drop(cs[1]); cs[1].closed = true; const by = (k, o) => { const c = conn57('10.57.5.' + k); VERB(c, Object.assign({ t:'join', room:'R57' }, o)); return c; }; assert(LAST(by(1, { name:'Bob', pass, v:'2.6.197' }), 'joined'), 'another device, by name');
    const e = LAST(by(2, { token: tok }), 'err'); eq(e.code, 'seatGone', JSON.stringify(pass)); assert(pass ? /with your name and the room’s password\.$/.test(e.msg) : /with your name\.$/.test(e.msg), e.msg); eq(WRONG(), 0); } S.rooms.clear();
});
test('srv-2.6.57 every line of a seat has a number, greater than the ones before it, over a restart too; and a returning page is told by which line the server\'s copy came (joined.line, joined.myPubLine, took.line)', () => {
  const { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); const p = room.players[1], one = p.line; assert(one > 0); eq(LAST(cs[1], 'joined').line, one); eq(LAST(cs[1], 'joined').myPubLine, undefined, 'nothing has come yet'); VERB(cs[1], { t:'board', pub: PUB57(24, 53, 8) });
  const back = (k, r) => { const c = conn57('10.57.6.' + k); VERB(c, { t:'join', room:'R57', token: p.token }); return c; }; S.drop(cs[1]); cs[1].closed = true; let c = back(1), j = LAST(c, 'joined'); assert(j.line > one, 'a new line, a greater number'); eq(j.myPubLine, one, 'the copy came by the old one'); VERB(c, { t:'handEscrow', blob:'AAAA' }); S.drop(c); c.closed = true; let d = back(2), k = LAST(d, 'joined'); eq(k.myPubLine, j.line, 'a hand alone counts as well');
  p.pubLine = Date.now() + 5e6; const r3 = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set('R57', r3); const f = conn57('10.57.6.5'); VERB(f, { t:'join', room:'R57', token: r3.players[1].token }); assert(LAST(f, 'joined').line > p.pubLine, 'also when the machine\'s clock has gone back'); S.drop(f); f.closed = true; p.pubLine = j.line; S.rooms.set('R57', room);
  const r2 = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set('R57', r2); const e = conn57('10.57.6.3'); VERB(e, { t:'join', room:'R57', token: r2.players[1].token }); const m = LAST(e, 'joined'); eq(m.myPubLine, j.line, 'over a restart'); assert(m.line > k.line);
  const w = conn57('10.57.6.4'); VERB(w, { t:'join', room:'R57', name:'Wim', pass:'pw', spect:true }); eq(LAST(w, 'joined').line, undefined, 'a watcher has no seat'); S.rooms.clear();
});
test('srv-2.6.57 whoever comes back is told of the counters also when there are none: they may have been closed while the line was down, and the page would go on showing them', () => {
  const { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); const tok = room.players[1].token; VERB(cs[0], { t:'tally', mode:'combat', a:0, b:0, ph:0, rd:1 }); S.drop(cs[1]); cs[1].closed = true; const back = k => { const c = conn57('10.57.6.' + k); VERB(c, { t:'join', room:'R57', token: tok }); return c; }; let c = back(11); eq(LAST(c, 'tally').mode, 'combat'); eq(LAST(c, 'tally').who, ''); S.drop(c); c.closed = true; VERB(cs[0], { t:'tally', mode:null, a:0, b:0, ph:0, rd:1 }); c = back(12); eq(LAST(c, 'tally').mode, null); S.drop(c); c.closed = true; room.players[1].bot = true; c = back(13); eq(LAST(c, 'tally'), undefined, 'a bot hears nothing, as before'); S.drop(c); c.closed = true;
  room.players[1].bot = undefined; const again = f => { VERB(cs[0], f); const snap = JSON.parse(JSON.stringify(S.roomSnap(room))); return o => { const r2 = S.roomUnsnap(Object.assign(snap, o)); S.rooms.set('R57', r2); const n = conn57('10.57.6.' + (20 + (++ip57))); VERB(n, { t:'join', room:'R57', token: tok }); return LAST(n, 'tally'); }; }; let ip57 = 0;
  let r = again({ t:'tally', mode:'combat', a:2, b:1, ph:3, rd:2 }); let y = r({}); eq([y.mode, y.a, y.ph, y.rd].join(), 'combat,2,3,2', 'a restart in the middle of a combat: it goes on'); y = r({ tally: undefined }); eq(y, undefined, 'a snapshot of an older server knows nothing of them, and then nothing is said: the pages keep what they show'); y = r({ tally: { mode: 'nonsense' } }); eq(y, undefined);
  S.rooms.set('R57', room); r = again({ t:'tally', mode:null, a:0, b:0, ph:0, rd:1 }); eq(r({}).mode, null, 'closed is closed'); S.rooms.clear();
});
test('srv-2.6.57 a save names the seats whose hand it does not hold: the board counts one and no sealed copy of it has come', () => {
  S.saves.clear(); const { cs, room } = room57(['Ann', 'Bob', 'Cleo', 'Dan'], 'pw'); DEAL57(cs); const n = i => [room.players[i].game.lib.length, room.players[i].game.crypt.length], pub = (i, h) => { const p = PUB57(30, ...n(i)); p.counts.hand = h; return p; }; cs.forEach((c, i) => { VERB(c, { t:'handEscrow', blob:'AAAA' + i }); VERB(c, { t:'board', pub: pub(i, 7) }); });
  const no = () => { VERB(cs[0], { t:'saveMatch', name:'no', overwrite:true }); const m = LAST(cs[0], 'matchSaved'); eq(m.midMove, undefined); return m.noHand; }; eq(no(), undefined, 'everybody\'s is there'); room.players.slice(1).forEach(p => { p.handBlob = undefined; }); room.players[2].bot = true; VERB(cs[3], { t:'board', pub: pub(3, 0) }); eq(JSON.stringify(no()), '["Bob"]', 'a bot keeps its own, and an empty hand is no hand');
  VERB(cs[1], { t:'handEscrow', blob:'BBBB' }); VERB(cs[1], { t:'board', pub: pub(1, 7) }); eq(no(), undefined, 'it has come'); VERB(cs[1], { t:'board', pub: pub(1, 9) }); eq(JSON.stringify(no()), '["Bob"]', 'two more cards in the hand, and the copy is the old one'); VERB(cs[1], { t:'handEscrow', blob:'CCCC' }); VERB(cs[1], { t:'board', pub: pub(1, 9) }); eq(no(), undefined);
  VERB(cs[1], { t:'board', pub: pub(1, 6) }); VERB(cs[1], { t:'handEscrow', blob:'DDDD' }); eq(no(), undefined, 'an older page: the hand comes after its board'); room.players[1].handNew -= 1500; VERB(cs[1], { t:'board', pub: pub(1, 8) }); eq(JSON.stringify(no()), '["Bob"]', '... and at a busy table not at all: what the next board counts, a while later, is another hand'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 when everybody was out, the one who is returned is the last one remaining, though the board still says the 0 it went with', () => {
  const { room, cs } = seatTable(['P1', 'P2']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(0, 50, 8) })); VERB(cs[0], { t:'bounty' }); VERB(cs[1], { t:'bounty' }); eq(room.players.map(p => p.vp || 0).join(), '1,1'); room.players.forEach(p => { p.outAt -= 60000; });
  VERB(cs[1], { t:'unoust' }); eq(room.players.map(p => p.vp || 0).join(), '0,2', 'P1 stays out: its point is P2\'s, and so is the one for being the last'); S.rooms.clear();
});
test('srv-2.6.57 a loaded match keeps everybody in the room on their line: whoever has a seat in it sits there at once, a player or a watcher; the others watch; a bot is sent away; the table hears who is missing (srv-2.6.56 closed every line but the host\'s)', () => {
  if (!S.conns) throw new Error('conns is not exposed'); S.saves.clear(); let { cs, room } = room57(['Ann', 'Bob', 'Cleo', 'Dan'], 'pw'); DEAL57(cs); cs.forEach((c, i) => { VERB(c, { t:'board', pub: PUB57(20 + i, 53, 8) }); VERB(c, { t:'handEscrow', blob:'AAAA' + i }); }); room.players[1].muted = true; VERB(cs[0], { t:'saveMatch', name:'all' }); const seats = room.players.map(p => p.name);
  const T = room57(['Ann', 'Bob', 'Zed', 'Dan'], 'pw'), W = conn57('10.57.9.2'), R = conn57('10.57.9.3'), B = conn57('10.57.9.4'); room = T.room; cs = T.cs; VERB(W, { t:'join', room:'R57', name:'cleo', pass:'pw', spect:true, v:'2.6.197' }); room.refHash = room.passHash; VERB(R, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'pw' }); room.players[3].bot = true; VERB(B, { t:'join', room:'R57', name:'Newbot', pass:'pw', bot:true }); const all = [...cs, W, R, B], closed = new Set(); all.forEach(c => { c.sock.msgs.length = 0; const w = c.sock.write; c.sock.write = b => { if ((b[0] & 15) === 8) closed.add(c); return w(b); }; });   // 8: a close frame
 
  const tokB = room.players[1].token; VERB(cs[0], { t:'loadMatch', name:'all' }); assert(LAST(cs[0], 'took'), TEXT(cs[0], 'err')); eq(room.players.map(p => p.name).join(), seats.join(), 'the seats are the match\'s'); eq(room.players.map(p => !!p.sock).join(), 'true,true,true,false', 'Ann, Bob and Cleo sit; Dan\'s was a bot');
  const j = LAST(cs[1], 'joined'); eq([j.seat, j.spect, j.lobby, j.hasPass, j.token === tokB, j.handBlob, j.myPub.pool].join(), '2,,false,true,true,AAAA1,21', 'Bob: his seat, the token he had, his hand and his board'); eq(room.players[1].muted, true, 'and what the match knew of him'); eq(cs[1].player, room.players[1], 'his line is the seat\'s'); eq(room.players[1].off, 0);
  const w = LAST(W, 'joined'); eq([w.seat, w.spect, w.you, !!w.token].join(), '3,,Cleo,true', 'a watcher with a seat in it sits down'); eq([W.watch, W.player === room.players[2]].join(), 'false,true');
  const z = LAST(cs[2], 'joined'); eq([z.spect, z.you, z.seat].join(), 'true,Zed,', 'one without a seat watches'); eq([cs[2].watch, cs[2].player, cs[2].wname].join(), 'true,,Zed'); eq(z.players.length, 4); eq(cs[2].sock.msgs.filter(m => m.t === 'board').length, 4, 'and sees the boards'); const r = LAST(R, 'joined'); eq([r.spect, r.ref].join(), 'true,true', 'a referee stays one'); eq(R.ref, true);
  eq(room.watchers.map(x => x.name).join(), 'Judge,Zed'); for (const c of [cs[3], B]) { assert(/rejoin with your name/.test(TEXT(c, 'err')), 'a bot is told'); eq(c.room, null); } eq([...closed].length, 2, 'and only the bots\' lines are closed'); assert(/loaded the saved match “all”. 💾 Not here yet: Dan. Join with that name and the room’s password to take the seat\. Dan and Newbot left: a bot cannot take up a saved game\./.test(TEXT(cs[1], 'sys')), TEXT(cs[1], 'sys')); eq(WRONG(), 0, 'nobody guessed a password');
  DRAW(cs[1], 1); assert(LAST(cs[1], 'drew') || LAST(cs[1], 'drawn') || room.players[1].game.lib.length === 52, 'and Bob plays on'); VERB(cs[2], { t:'pass' }); assert(/Spectators can only chat/.test(TEXT(cs[2], 'err')), 'Zed only watches'); all.forEach(c => S.conns.delete(c)); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 the token of a seat that is no more is no wrong password: the page is told so and nothing is counted, however often; a wrong password still is; and in a room without one the name takes the seat, as before', () => {
  const { cs, room } = room57(['Ann', 'Bob'], 'pw'); const L = conn57('10.57.9.5'); for (let i = 0; i < 8; i++) VERB(L, { t:'join', room:'R57', name:'Bob', token:'gone' }); assert(/no longer kept/.test(TEXT(L, 'err')) && !/Wrong|Too many/.test(TEXT(L, 'err')), TEXT(L, 'err')); eq(WRONG(), 0, 'eight times, and none is counted'); L.sock.msgs.length = 0; VERB(L, { t:'join', room:'R57', name:'Cleo', pass:'pw' }); assert(LAST(L, 'joined'), 'the right password is not refused');
  const M = conn57('10.57.9.6'); VERB(M, { t:'join', room:'R57', name:'Bob', token:'gone', pass:'no' }); assert(/Wrong password/.test(TEXT(M, 'err')) && WRONG() === 1, 'a guess is a guess, whatever token goes with it'); for (let i = 0; i < 5; i++) VERB(M, { t:'join', room:'R57', name:'Bob', pass:'no' }); assert(/Too many/.test(TEXT(M, 'err')));
  const O = room57(['Ann', 'Bob'], ''); O.room.started = true; O.room.players[1].sock = null; O.room.players[1].off = 1; const N = conn57('10.57.9.7'); VERB(N, { t:'join', room:'R57', name:'Bob', token:'gone' }); eq(LAST(N, 'joined').seat, 2, 'no password: by the name'); S.rooms.clear(); S.ipFails.clear();
});
test('srv-2.6.57 one connection, one place: who creates or joins another room gives up the first -- a lobby seat goes, a seat in a running game stays theirs to come back to, a watcher is gone from the list -- and coming back to one\'s own seat gives up nothing', () => {
  let { cs, room } = room57(['Ann', 'Bob', 'Cleo'], 'pw'); const names = r => r.players.map(p => p.name + (p.sock ? '' : '-')).join(); VERB(cs[1], { t:'create', room:'Other', name:'Bob', pass:'', lobby:true }); eq(names(room), 'Ann,Cleo', 'the lobby seat is free'); eq(names(S.rooms.get('Other')), 'Bob'); VERB(cs[1], { t:'join', room:'R57', name:'Bob', pass:'pw' }); eq(S.rooms.has('Other'), false, 'and a room with nobody left closes'); eq(names(room), 'Ann,Cleo,Bob');
  VERB(cs[2], { t:'join', room:'R57', name:'Second', pass:'pw' }); eq(names(room), 'Ann,Bob,Second', 'not two seats in one room either'); room.started = true; const tok = room.players[1].token; VERB(cs[1], { t:'create', room:'Third', name:'Bob', pass:'', lobby:true }); eq(names(room), 'Ann,Bob-,Second', 'in a running game the seat is kept'); assert(room.players[1].off > 0); const back = conn57('10.57.9.8'); VERB(back, { t:'join', room:'R57', token: tok }); eq(LAST(back, 'joined').seat, 2, '... for the player to come back to'); back.sock.msgs.length = 0; VERB(back, { t:'join', room:'R57', token: tok }); eq(LAST(back, 'joined').seat, 2, 'its own seat again'); eq(names(room), 'Ann,Bob,Second'); assert(!/disconnected/.test(TEXT(back, 'sys')), 'nobody was gone');
  const w = conn57('10.57.9.9'); VERB(w, { t:'join', room:'R57', name:'Will', pass:'pw', spect:true }); VERB(w, { t:'join', room:'R57', name:'Bill', pass:'pw', spect:true }); eq(room.watchers.map(x => x.name).join(), 'Bill'); VERB(w, { t:'create', room:'Fourth', name:'Will', pass:'', lobby:true }); eq(room.watchers.length, 0); eq([w.watch, w.room.name, w.player.name].join(), 'false,Fourth,Will', 'and is a player there');
  w.sock.msgs.length = 0; VERB(w, { t:'join', room:'Fourth', name:'Eye', pass:'', spect:true }); eq(S.rooms.has('Fourth'), false, 'the last one there: the room closed with the seat'); assert(/No such room/.test(TEXT(w, 'err')) && !LAST(w, 'joined'), 'and nobody sits in one that is no more'); eq(w.room, null); S.rooms.clear();
});
test('srv-2.6.57 a watcher whose line is gone is off the list: the count, the name and the place under the cap are free again (srv-2.6.56 kept them for as long as the room lived); a seat is still kept for its player; and a line that a newer one has replaced takes nobody along', () => {
  if (!S.connClosed) throw new Error('connClosed is not exposed (srv-2.6.56)'); const { cs, room } = room57(['Ann', 'Bob'], 'pw'); room.started = true; const w = conn57('10.57.9.30'); VERB(w, { t:'join', room:'R57', name:'Will', pass:'pw', spect:true }); cs[0].sock.msgs.length = 0; S.connClosed(w); eq(room.watchers.length, 0); eq(LAST(cs[0], 'roster').watchers, 0, 'the table is told'); assert(/Will stopped watching/.test(TEXT(cs[0], 'sys'))); S.connClosed(w); eq(cs[0].sock.msgs.filter(m => m.t === 'sys').length, 1, 'once');
  for (let i = 0; i < S.MAX_WATCHERS * 2; i++) { const v = conn57('10.57.9.' + (31 + i)); VERB(v, { t:'join', room:'R57', name:'Will', pass:'pw', spect:true }); assert(LAST(v, 'joined'), 'visit ' + i + ': ' + TEXT(v, 'err')); S.connClosed(v); } eq(room.watchers.length, 0);
  S.connClosed(cs[1]); eq(room.players.length, 2, 'a seat stays'); eq(room.players[1].sock, null); const b2 = conn57('10.57.9.99'); VERB(b2, { t:'join', room:'R57', token: room.players[1].token }); const b3 = conn57('10.57.9.98'); VERB(b3, { t:'join', room:'R57', token: room.players[1].token }); S.connClosed(b2); eq(room.players[1].sock, b3.sock, 'the replaced line takes nothing with it'); S.rooms.clear();
});
test('srv-2.6.57 what a returning page is told: whether the room has a password (a hand is kept only there), and how long ago its board came in -- kept over a restart, counted from the load in a loaded match, absent before the first board', () => {
  const { cs, room } = room57(['Ann', 'Bob'], 'pw'); eq(LAST(cs[1], 'joined').hasPass, true); eq(LAST(cs[1], 'joined').myPubAge, undefined, 'no board yet'); room.started = true; VERB(cs[1], { t:'board', pub: PUB57(30, 53, 8) }); room.players[1].pubAt -= 7000; const back = r => { const c = conn57('10.57.9.' + (20 + Math.floor(Math.random() * 200))); r.players[1].sock = null; r.players[1].off = 1; VERB(c, { t:'join', room: r.name, name:'Bob', pass:'pw' }); return LAST(c, 'joined'); };
  let j = back(room); assert(j.myPubAge >= 7000 && j.myPubAge < 9000, 'seven seconds: ' + j.myPubAge); const kept = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set('R57', kept); j = back(kept); assert(j.myPubAge >= 7000 && j.myPubAge < 9000, 'a restart does not make it younger: ' + j.myPubAge); const old = JSON.parse(JSON.stringify(S.roomSnap(room))); old.players[1].pubAt = 'x'; eq(S.roomUnsnap(old).players[1].pubAt, undefined);
  const O = room57(['Ann'], ''); eq(LAST(O.cs[0], 'joined').hasPass, false); const w = conn57('10.57.9.240'); VERB(w, { t:'join', room:'R57', name:'Will', spect:true }); eq(LAST(w, 'joined').hasPass, false, 'a watcher is told too (a seat can be handed to one)'); S.rooms.clear();
});
test('srv-2.6.57 two Methuselahs ousted by one event (the rulebook, Ending the Game, the exception): each one\'s own predator gets the victory point, whichever is told first, and the one that fell too gets no pool; a new action, a pass or a while between them, and the second one\'s point goes to the live predator with its 6 pool', () => {
  const go = (order, between, pools) => { const { room, cs } = seatTable(['P1', 'P2', 'P3', 'P4', 'P5']); room.players.forEach((p, i) => VERB(cs[i], { t:'board', pub: PUB57((pools || [20, 0, 0, 20, 20])[i], 50, 8) })); cs.forEach(c => { c.sock.msgs.length = 0; }); order.forEach((k, i) => { if (i) between(room, cs); VERB(cs[k], { t:'bounty' }); }); return { vp: room.players.map(p => p.vp || 0).join(), paid: cs.map(c => c.sock.msgs.filter(m => m.t === 'bounty').length).join(), says: TEXT(cs[0], 'sys'), room }; };
  const no = () => {}; let r = go([1, 2], no); eq(r.vp, '1,1,0,0,0', 'P2 first: P3\'s point is still P2\'s (srv-2.6.56: P1 had both, and 12 pool)'); eq(r.paid, '1,0,0,0,0', 'P1 has the 6 pool for P2, P2 none'); assert(/P3 was ousted — 1 VP goes to P2, who was ousted by the same event: no 6 pool\./.test(r.says), r.says); r = go([2, 1], no); eq(r.vp, '1,1,0,0,0', 'P3 first: the same'); eq(r.paid, '1,0,0,0,0');
  r = go([1, 3, 2], no, [20, 0, 0, 0, 20]); eq(r.vp, '1,1,1,0,0', 'three in a row, in any order'); eq(r.paid, '1,0,0,0,0'); r = go([1, 2], (room, cs) => { room.players[1].outAt -= 4000; }); eq(r.vp, '1,1,0,0,0', 'the second one is a little slower with the button'); 
  r = go([1, 2], (room, cs) => { room.players[1].outAt -= 30000; room.players[2].zeroAt -= 30000; }); eq(r.vp, '1,1,0,0,0', 'or much slower: its pool ran out at the same time'); const alive = [20, 0, 9, 20, 20];
  r = go([1, 2], room => { room.players[1].outAt -= 6000; }, alive); eq(r.vp, '2,0,0,0,0', 'six seconds later, and it had pool left when P2 fell'); eq(r.paid, '2,0,0,0,0'); for (const [why, f] of [['a block counter is opened', (room, cs) => VERB(cs[0], { t:'tally', mode:'block', a:1, b:0 })], ['a vote is called', (room, cs) => VERB(cs[0], { t:'tally', mode:'vote', a:1, b:0 })], ['the turn is passed', (room, cs) => VERB(cs[0], { t:'pass' })]]) { r = go([1, 2], (room, cs) => { room.players[1].outAt -= 50; room.players[2].zeroAt = 0; f(room, cs); }, alive); eq(r.vp, '2,0,0,0,0', why + ': another event'); eq(r.paid, '2,0,0,0,0'); }
  r = go([1, 2], (room, cs) => { room.players[1].outAt -= 50; VERB(cs[1], { t:'unoust' }); }, alive); eq(r.vp, '0,1,0,0,0', 'P2 came back: an ordinary predator'); assert(!r.room.players[1].outAt); S.rooms.clear();
});
test('srv-2.6.57 a page older than v2.6.197 with a seat in the match that is loaded is sent away and comes back by name, as before (it answers a seat it has not asked for by sending the server an empty one); without a seat it stays and watches; one that does not say its version counts as old', () => {
  S.saves.clear(); let { cs, room } = room57(['Ann', 'Bob', 'Cleo', 'Dan'], 'pw'); DEAL57(cs); cs.forEach((c, i) => { VERB(c, { t:'board', pub: PUB57(20 + i, 53, 8) }); VERB(c, { t:'handEscrow', blob:'AAAA' + i }); }); VERB(cs[0], { t:'saveMatch', name:'old' }); ({ cs, room } = room57(['Ann'], 'pw'));
  const come = (ip, name, more) => { const c = conn57(ip); VERB(c, Object.assign({ t:'join', room:'R57', name, pass:'pw' }, more)); return c; }, bob = come('10.57.9.141', 'Bob', { v:'2.6.196' }), cleo = come('10.57.9.142', 'Cleo', { spect:true, v:'2.5.99' }), dan = come('10.57.9.143', 'Dan'), zed = come('10.57.9.144', 'Zed', { v:'2.6.100' }); [bob, cleo, dan, zed].forEach(c => { c.sock.msgs.length = 0; });
  VERB(cs[0], { t:'loadMatch', name:'old' }); eq(room.players.map(p => p.name + ':' + !!p.sock).join(), 'Ann:true,Bob:false,Cleo:false,Dan:false'); for (const c of [bob, cleo, dan]) { assert(/rejoin with your name/.test(TEXT(c, 'err'))); eq(LAST(c, 'joined'), undefined, 'no seat it has not asked for'); eq(c.room, null); } eq(LAST(zed, 'joined').spect, true); eq(room.watchers.map(w => w.name).join(), 'Zed'); assert(/Not here yet: Bob, Cleo, Dan\./.test(TEXT(cs[0], 'sys'))); assert(!/ left: a bot/.test(TEXT(cs[0], 'sys')));
  const b2 = come('10.57.9.145', 'Bob', { v:'2.6.196' }); eq([LAST(b2, 'joined').seat, LAST(b2, 'joined').handBlob, LAST(b2, 'joined').myPub.pool].join(), '2,AAAA1,21', 'and by name and password the seat is there'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 a player whose line is down for the moment in which the host loads the match has the seat by the token they had; and the list of saves says whose turn each one stands at', () => {
  S.saves.clear(); let { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); cs.forEach((c, i) => { VERB(c, { t:'board', pub: PUB57(20 + i, 53, 8) }); VERB(c, { t:'handEscrow', blob:'AAAA' + i }); }); VERB(cs[0], { t:'pass' }); eq(room.turnSeat, 2); VERB(cs[0], { t:'saveMatch', name:'down' });
  ({ cs, room } = room57(['Ann', 'Bob'], 'pw')); VERB(cs[0], { t:'listSaves' }); eq(LAST(cs[0], 'saveList').saves.map(s => s.turn + ' ' + s.turnOf).join(), '2 Bob'); const tok = room.players[1].token; S.drop(cs[1]); cs[1].closed = true; VERB(cs[0], { t:'loadMatch', name:'down' }); assert(/Not here yet: Bob\./.test(TEXT(cs[0], 'sys')));
  const b = conn57('10.57.9.150'); VERB(b, { t:'join', room:'R57', token: tok }); eq([LAST(b, 'joined').seat, LAST(b, 'joined').handBlob].join(), '2,AAAA1', 'no password, no name: the line that dropped comes back by itself'); eq(WRONG(), 0); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.57 two that the host puts out by hand, one after the other and with pool left, went by no common event: the second one\'s predator is the live one, with point and pool -- also when the first try is taken back; two whose pool had run out went together', () => {
  const table = pools => { const t = seatTable(['P1', 'P2', 'P3', 'P4']); t.cs.forEach((c, i) => VERB(c, { t:'board', pub: PUB57(pools[i], 50, 8) })); t.vp = () => t.room.players.map(p => p.vp || 0).join(); t.paid = () => t.cs.map(c => c.sock.msgs.filter(m => m.t === 'bounty').length).join(); return t; };
  let t = table([20, 20, 20, 20]); VERB(t.cs[0], { t:'hostOust', seat:2 }); VERB(t.cs[0], { t:'hostOust', seat:3 }); eq(t.vp(), '2,0,0,0'); eq(t.paid(), '2,0,0,0', 'and the pool of both');
  VERB(t.cs[2], { t:'board', pub: PUB57(0, 50, 8) }); VERB(t.cs[0], { t:'hostUnoust', seat:3 }); eq(t.vp(), '1,0,0,0'); t.room.players[1].outAt -= 60000; VERB(t.cs[0], { t:'hostOust', seat:3 }); eq(t.vp(), '2,0,0,0', 'taken back and done again: the pool that the first oust emptied says nothing of this one');
  t = table([20, 0, 0, 20]); VERB(t.cs[0], { t:'hostOust', seat:2 }); VERB(t.cs[0], { t:'hostOust', seat:3 }); eq(t.vp(), '1,1,0,0', 'both out of pool'); eq(t.paid(), '1,0,0,0'); t = table([20, 9, 9, 20]); VERB(t.cs[1], { t:'bounty' }); VERB(t.cs[2], { t:'bounty' }); eq(t.vp(), '1,1,0,0', 'told by themselves, a moment apart: the board may not have caught up'); S.rooms.clear();
});
test('srv-2.6.57 the point for being the last one goes back when anybody returns, not only the one whose oust paid it; and when everybody was out, the one who returns is the last one', () => {
  const { room, cs } = seatTable(['P1', 'P2', 'P3']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(9, 50, 8) })); const vp = () => room.players.map(p => p.vp || 0).join(); VERB(cs[0], { t:'hostOust', seat:2 }); later(room); VERB(cs[0], { t:'hostOust', seat:3 }); eq(vp(), '3,0,0', 'two ousts and the last one');
  VERB(cs[0], { t:'hostUnoust', seat:2 }); eq(vp(), '1,0,0', 'P2 is back: neither its own point nor the last one\'s (srv-2.6.56 left that)'); later(room); VERB(cs[0], { t:'hostOust', seat:2 }); eq(vp(), '3,0,0', 'and again'); later(room); VERB(cs[0], { t:'bounty' }); eq(vp(), '3,0,0', 'P1 goes too, later, with nobody left to be its predator');
  VERB(cs[0], { t:'unoust' }); eq(vp(), '3,0,0', 'P1 returns: the last one again'); S.rooms.clear();
  const o = seatTable(['P1', 'P2']); VERB(o.cs[0], { t:'board', pub: { counts: {}, cards: [] } }); eq(o.room.players[0].zeroAt || 0, 0, 'a board that does not speak of its pool says nothing of when it ran out'); S.rooms.clear();
});
test('srv-2.6.57 everybody who is left goes by one event: each one\'s predator gets the point, and nobody gets the one for being the last Methuselah remaining -- in any order of telling, with their pools known to be out or not, and with two, three or four at the table', () => {
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map(r => [x].concat(r)));
  for (const n of [2, 3, 4]) for (const known of [true, false]) for (const order of perms([...Array(n).keys()])) {
    const { room, cs } = seatTable([...Array(n).keys()].map(i => 'P' + (i + 1))); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(known ? 0 : 3, 50, 8) })); order.forEach(k => { room.players[k].zeroAt = known ? room.players[k].zeroAt : 0; VERB(cs[k], { t:'bounty' }); });
    eq(room.players.map(p => p.vp || 0).join(), Array(n).fill(1).join(), n + ' left, pools ' + (known ? 'known' : 'not known') + ' to be out, told in the order ' + order.map(k => 'P' + (k + 1)).join()); eq(room.players.map(p => p.vpLast | 0).join(), Array(n).fill(0).join());
  }
  const two = seatTable(['P1', 'P2']); two.cs.forEach((c, i) => VERB(c, { t:'board', pub: PUB57(i ? 4 : 0, 50, 8) })); VERB(two.cs[0], { t:'bounty' }); eq(two.room.players.map(p => p.vp || 0).join(), '0,2', 'the one who stands gets both points, as ever'); assert(/P2 is the last Methuselah remaining: 1 more VP\./.test(TEXT(two.cs[0], 'sys')));
  VERB(two.cs[1], { t:'board', pub: PUB57(0, 50, 8) }); VERB(two.cs[1], { t:'bounty' }); eq(two.room.players.map(p => p.vp || 0).join(), '1,1', 'and gives the one back when it turns out to have gone by the same event'); assert(/P2 was not the last one remaining: the same event ousted them both\. 1 VP less\./.test(TEXT(two.cs[0], 'sys')), TEXT(two.cs[0], 'sys'));
  VERB(two.cs[1], { t:'unoust' }); VERB(two.cs[0], { t:'unoust' }); eq(two.room.players.map(p => p.vp || 0).join(), '0,0', 'both taken back: nothing is left of it'); S.rooms.clear();
});
test('srv-2.6.57 who goes alone shares no event with anybody, in either order: two who give up one after the other with pool left (bounty.pool), one whom the host puts out while it has pool, and somebody who falls right after them; two who were out of pool do', () => {
  const play = (pools, steps) => { const { room, cs } = seatTable(['A', 'B', 'C', 'D']); cs.forEach((c, i) => VERB(c, { t:'board', pub: PUB57(pools[i], 50, 8) })); steps.forEach(([k, m]) => VERB(cs[k], m)); const vp = room.players.map(p => p.vp || 0).join(), paid = cs[0].sock.msgs.filter(m => m.t === 'bounty').length; S.rooms.clear(); return vp + '|' + paid; }, up = n => ({ t:'bounty', pool: n });
  eq(play([30, 20, 9, 30], [[1, up(20)], [2, up(9)]]), '2,0,0,0|2', 'both give up: A was the predator of both when each of them went'); eq(play([30, 20, 9, 30], [[1, up(20)], [2, { t:'bounty' }]]), '2,0,0,0|2', 'one gives up, the next one falls to something of its own'); eq(play([30, 20, 9, 30], [[2, up(0)], [1, up(20)]]), '1,1,0,0|1', 'the prey first: B was still in'); eq(play([30, 0, 9, 30], [[1, up(0)], [2, up(9)]]), '2,0,0,0|2', 'one falls, and right after it the next one gives up');
  eq(play([30, 20, 0, 30], [[0, { t:'hostOust', seat: 2 }], [2, up(0)]]), '2,0,0,0|2', 'the host puts out one who has gone home, and the next one falls'); eq(play([30, 0, 0, 30], [[1, up(0)], [2, up(0)]]), '1,1,0,0|1', 'out of pool, both of them: one event'); eq(play([30, 0, 0, 30], [[1, { t:'bounty' }], [2, { t:'bounty' }]]), '1,1,0,0|1', 'a page that does not say'); eq(play([30, 5, 5, 30], [[1, up(0)], [2, up(0)]]), '1,1,0,0|1', 'whose boards have not told of it yet');
  const { room, cs } = seatTable(['A', 'B', 'C']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(20, 50, 8) })); VERB(cs[1], up(20)); VERB(cs[1], { t:'unoust' }); eq(room.players[1].outAlone, false, 'an un-oust forgets it'); S.rooms.clear();
});
test('srv-2.6.57 the host who comes back by name and password holds the table again, in a lobby and in a game (the role stayed with the token that was dead); another player who comes back does not, and a lobby\'s list says at once who is there', () => {
  const back = (cs, k, name) => { S.drop(cs[k]); cs[k].closed = true; const c = conn57('10.57.9.' + (100 + k)); VERB(c, { t:'join', room:'R57', name, pass:'pw' }); assert(LAST(c, 'joined'), TEXT(c, 'err')); return c; }, hosts = c => LAST(c, 'roster').players.filter(p => p.host).map(p => p.name).join();
  let { cs, room } = room57(['Ann', 'Bob'], 'pw'); cs[1].sock.msgs.length = 0; let a = back(cs, 0, 'Ann'); eq(hosts(cs[1]), 'Ann', 'in a lobby'); eq(LAST(cs[1], 'lobby').players.map(p => p.name + (p.host ? '*' : '') + (p.online ? '' : ' off')).join(), 'Ann*,Bob', 'Bob\'s lobby shows it'); let b = back(cs, 1, 'Bob'); eq(hosts(b), 'Ann', 'Bob came back as he was');
  DEAL57([a, b]); a = back([a], 0, 'Ann'); eq(hosts(b), 'Ann', 'in a game'); VERB(a, { t:'board', pub: PUB57(30, 53, 8) }); VERB(a, { t:'saveMatch', name:'x' }); assert(LAST(a, 'matchSaved'), 'she can save: ' + TEXT(a, 'err')); b = back([a, b], 1, 'Bob'); VERB(b, { t:'saveMatch', name:'y' }); assert(/Only the host/.test(TEXT(b, 'err')), 'Bob cannot'); S.saves.clear();
  const t = room.players[1].token; S.drop(b); b.closed = true; a.sock.msgs.length = 0; const c = conn57('10.57.9.120'); VERB(c, { t:'join', room:'R57', name:'Bob', token: t }); assert(LAST(c, 'joined')); eq(LAST(a, 'lobby'), undefined, 'a running game has no lobby to tell'); S.rooms.clear();
});
test('srv-2.6.57 the copy of a seat is as old as the later of its two halves, and a hand message that is none changes nothing; who asked not to be named in the room list is not named after a load either', () => {
  let { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); const p = room.players[1]; VERB(cs[1], { t:'board', pub: PUB57(30, 53, 8) }); p.pubAt -= 50000; const old = p.pubAt; VERB(cs[1], { t:'handEscrow', blob: 7 }); eq(p.pubAt, old, 'no hand'); VERB(cs[1], { t:'handEscrow', blob: 'abc' }); assert(p.pubAt > old + 40000, 'a hand of its own'); eq(p.handBlob, 'abc');
  p.pubAt -= 50000; VERB(cs[1], { t:'handEscrow', blob: null }); assert(p.pubAt > old + 40000, 'an empty one too'); eq(p.handBlob, undefined);
  VERB(cs[0], { t:'board', pub: PUB57(30, 53, 8) }); VERB(cs[0], { t:'saveMatch', name:'n' }); ({ cs, room } = room57(['Ann', 'Cy'], 'pw')); const b = conn57('10.57.9.130'); VERB(b, { t:'join', room:'R57', name:'Bob', pass:'pw', anon: true, v:'2.7.0' }); room.players[0].anon = true; VERB(cs[0], { t:'loadMatch', name:'n' }); eq(S.rooms.get('R57').players.map(q => q.name + ' ' + !!q.anon).join(), 'Ann true,Bob true'); S.saves.clear(); S.rooms.clear();
});
test('v2.7.2 hostOust: the host can end an open seat\'s part in the game (it was refused: "No such player."): its predator gets the point and the 6 pool, once, an un-oust takes the point back, and nobody else can do it', () => {
  const t = oustTable(4), { room, cs } = t, P = room.players, vp = () => P.map(p => p.vp || 0).join(), errs = c => c.sock.msgs.filter(x => x.t === 'err').map(x => x.msg).join('|'); S.handle(cs[1], JSON.stringify({ t:'leave' })); eq([!!P[1].vacant, !!P[1].out].join(), 'true,false', 'P2 has left: an open seat, and in the game'); cs.forEach(c => { c.sock.msgs.length = 0; });
  S.handle(cs[2], JSON.stringify({ t:'hostOust', seat: 2 })); assert(/Only the host/.test(errs(cs[2]))); eq(!!P[1].out, false); S.handle(cs[2], JSON.stringify({ t:'bounty' })); eq(vp(), '0,1,0,0', 'P3 falls: the point is the open seat\'s, as it was'); later(room);
  S.handle(cs[0], JSON.stringify({ t:'hostOust', seat: 2 })); eq(errs(cs[0]), ''); eq([!!P[1].out, vp()].join(), 'true,1,1,0,0', 'P1 is its predator'); eq(cs[0].sock.msgs.filter(x => x.t === 'bounty').map(x => x.from).join(), 'P2', 'and is told of the 6 pool'); assert(cs[3].sock.msgs.some(x => x.t === 'roster' && x.players[1].out && x.players[1].vacant), 'everybody sees it');
  S.handle(cs[0], JSON.stringify({ t:'hostOust', seat: 2 })); assert(/already ousted/.test(errs(cs[0]))); eq(vp(), '1,1,0,0', 'once'); S.handle(cs[0], JSON.stringify({ t:'hostUnoust', seat: 2 })); eq([!!P[1].out, vp()].join(), 'false,0,1,0,0', 'taken back'); S.handle(cs[0], JSON.stringify({ t:'hostOust', seat: 9 })); assert(/No such player/.test(errs(cs[0])), 'a seat that is none'); S.rooms.clear();
});

/* ---------- srv-2.7.0: the relay is the core's (test-core.js holds every message of it), and the play event goes through ---------- */
test('srv-2.7.0 `joined` says which relay the server has and that a play event gets through, to a seat and to who watches; a seat says the last step it reads, the roster carries the number, and it follows the page: through a dropped line, a loaded match and a seat somebody else takes over', () => {
  if (!S.CORE) throw new Error('CORE not exposed'); S.saves.clear(); S.rooms.clear(); S.ipFails.clear(); const come = (ip, m) => { const c = conn57('10.70.1.' + ip); VERB(c, Object.assign({ room:'R57', pass:'pw' }, m)); assert(LAST(c, 'joined'), TEXT(c, 'err')); return c; }, steps = c => LAST(c, 'roster').players.map(p => p.name + ':' + (p.play || '-')).join();
  const a = come(1, { t:'create', name:'Ann', lobby:true, v:'2.7.0', play: 6 }), j = LAST(a, 'joined'); eq(j.core, S.CORE.VERSION); eq(j.play, true); eq(j.players[0].play, 6, 'her own number stands in the first list too');
  const b = come(2, { t:'join', name:'Bot', bot:true, v:'2.6.0', play: 2 }), c = come(3, { t:'join', name:'Cy', v:'2.6.198', play: '4' }), w = come(4, { t:'join', name:'Wim', spect:true, v:'2.7.0', play: 5 }); eq(steps(a), 'Ann:6,Bot:2,Cy:-', 'a step that comes as text is none, as for a page of 2.6, which says nothing'); eq(LAST(w, 'joined').core, S.CORE.VERSION); eq(LAST(w, 'joined').play, true);
  assert(!/Version mismatch/.test(TEXT(b, 'sys')), 'a bot\'s `v` names the wire it was written for'); assert(/Version mismatch/.test(TEXT(c, 'sys')), 'a page of 2.6 hears that it is older');
  const tok = LAST(b, 'joined').token; S.drop(b); b.closed = true; eq(steps(a), 'Ann:6,Bot:2,Cy:-', 'a line that is down for a moment'); const b2 = conn57('10.70.1.5'); VERB(b2, { t:'join', room:'R57', token: tok, bot:true, play: 3 }); eq(steps(a), 'Ann:6,Bot:3,Cy:-', 'and what comes back says for itself');
  VERB(c, { t:'leave' }); eq(steps(a), 'Ann:6,Bot:3'); const d = come(6, { t:'join', name:'Dan', v:'2.7.0', play: 4 }); DEAL57([a, b2, d]); [a, b2, d].forEach(x => { VERB(x, { t:'board', pub: PUB57(30, 53, 8) }); VERB(x, { t:'handEscrow', blob:'AAAA' }); }); VERB(a, { t:'saveMatch', name:'s' }); VERB(d, { t:'leave' }); VERB(a, { t:'pass' }); eq(steps(a), 'Ann:6,Bot:3,Dan:-', 'an open seat reads nothing');
  VERB(a, { t:'promote', name:'Wim', seat: 3 }); eq(steps(a).split(',')[2], 'Wim:5', 'who takes it over brings their own page'); S.rooms.clear(); const e = come(7, { t:'create', name:'Ann', lobby:true, v:'2.7.0', play: 6 }), f = come(8, { t:'join', name:'Dan', v:'2.7.0', play: 1 }); VERB(e, { t:'loadMatch', name:'s' }); eq(LAST(e, 'roster').players.filter(p => p.online).map(p => p.name + ':' + p.play).join(), 'Ann:6,Dan:1', 'a loaded match'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.7.0 a line and its event reach everybody but the one who wrote them, a phrase and its event the one who said it too; those who watch get the same; and the name of a card that lies face down on the board the room knows goes to nobody, whatever the sender wrote', () => {
  const { cs, room } = room57(['Ann', 'Bob'], 'pw'), W = conn57('10.70.2.1'); VERB(W, { t:'join', room:'R57', name:'Wim', pass:'pw', spect:true, v:'2.7.0' }); DEAL57(cs); const all = cs.concat(W), clear = () => all.forEach(c => { c.sock.msgs.length = 0; });
  VERB(cs[0], { t:'board', pub: { pool: 20, counts: {}, cards: [{ id:'c1', name:'Theo Bell', kind:'crypt', zone:'ready' }, { id:'c2', name:'The Secret', kind:'lib', zone:'ready', faceDown: true }, { id:'c3', name:'Lucita', kind:'crypt', zone:'uncontrolled', faceDown: true }] } }); clear();
  VERB(cs[0], { t:'log', html:'<b>Theo Bell</b> uses something.', play: { id:'1-3-1', p:'use', by: { cid:'c1', name:'Theo Bell' }, card: { cid:'c2', name:'The Secret' }, tg: [{ k:'minion', seat: 1, cid:'c3', name:'Lucita' }] } }); eq(LAST(cs[0], 'log'), undefined, 'the writer has it already');
  for (const c of [cs[1], W]) { const p = LAST(c, 'log').play; eq(JSON.stringify(p), JSON.stringify({ v:1, id:'1-3-1', seat:1, p:'use', by:{ cid:'c1', name:'Theo Bell' }, card:{ cid:'c2' }, tg:[{ k:'minion', seat:1, cid:'c3' }] })); }
  clear(); VERB(cs[1], { t:'say', i: 1, play: { id:'2-3-1', on:'1-3-1', p:'no', kind:'block' } }); for (const c of all) { eq(LAST(c, 'say').play.kind, 'block'); eq(LAST(c, 'say').play.seat, 2); } clear(); VERB(cs[1], { t:'log', html:'x', play: { p:'no id' } }); eq(LAST(W, 'log').play, undefined); eq(LAST(W, 'log').html, 'x', 'the line goes on without a field that is none');
  assert(!JSON.stringify([cs[1].sock.msgs, W.sock.msgs]).includes('Secret')); all.forEach(c => S.conns.delete(c)); S.rooms.clear();
});
test('srv-2.7.0 how a card on the table was played (`as`) goes with it, in a board and in a give: cleaned as an event is, key by key; a card that lies face down has none, a target that does not show its name keeps it to itself, and who comes later or loads the match is told the same', () => {
  const { cs, room } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); const as = { at: ['DOM', '<b>', 7], m: 2, o: 12, x: 3, tg: [{ k:'minion', seat: 1, cid:'c1', name:'Theo Bell' }, { k:'slot', seat: 1, cid:'c4', name:'Lucita' }, { k:'seat', seat: 9 }], evil: 1 }, want = JSON.stringify({ at:['DOM'], m: 2, tg: [{ k:'minion', seat: 1, cid:'c1', name:'Theo Bell' }, { k:'slot', seat: 1, cid:'c4' }], x: 3 });
  const pub = { pool: 20, counts: {}, cards: [{ id:'c1', name:'Theo Bell', kind:'crypt', zone:'ready' }, { id:'c2', name:'Priority Contract', kind:'lib', zone:'ready', as }, { id:'c3', name:'The Secret', kind:'lib', zone:'ready', faceDown: true, as }, { id:'c4', name:'Lucita', kind:'crypt', zone:'uncontrolled', faceDown: true }, { id:'c6', name:'Plain', kind:'lib', zone:'ready', as: 'x' }] };
  const of = c => { const L = LAST(c, 'board').pub.cards; return ['c2', 'c3', 'c6'].map(id => JSON.stringify((L.find(k => k.id === id) || {}).as) || '-').join(' | '); }; VERB(cs[0], { t:'board', pub }); eq(of(cs[1]), want + ' | - | -'); assert(!/Lucita|Secret/.test(JSON.stringify(cs[1].sock.msgs)), 'no hidden name');
  VERB(cs[0], { t:'give', seat: 2, gid:'gA1', card: { name:'Fame', kind:'lib', as } }); eq(JSON.stringify(LAST(cs[1], 'given').as), want); VERB(cs[0], { t:'give', seat: 2, gid:'gA2', card: { name:'Fame', kind:'lib', faceDown: true, as } }); eq(LAST(cs[1], 'given').as, undefined); VERB(cs[0], { t:'give', seat: 2, gid:'gA3', card: { name:'Fame', kind:'lib' } }); eq('as' in LAST(cs[1], 'given') && LAST(cs[1], 'given').as !== undefined, false);
  const w = conn57('10.70.3.1'); VERB(w, { t:'join', room:'R57', name:'Wim', pass:'pw', spect:true, v:'2.7.0' }); eq(of(w), want + ' | - | -', 'who comes later'); cs.concat(w).forEach(c => S.conns.delete(c)); S.rooms.clear();
});

/* ==================== package "sec" (srv-2.6.60): what the fuzz of every verb (test-fuzz-verbs.js) found ==================== */
const table60 = (names, o) => {   // a room with a referee: the host, the players, the referee last
  S.rooms.clear(); S.ipFails.clear(); const net = ++_stN, cs = names.map((n, k) => { const c = conn57('10.60.' + net + '.' + (k + 1)); VERB(c, Object.assign({ t: k ? 'join' : 'create', room:'R60', name:n, pass:'pw', refPass: k ? undefined : 'ref', lobby:true, v:'2.6.200' }, o && o[n])); return c; });
  const ref = conn57('10.60.' + net + '.99'); VERB(ref, { t:'join', room:'R60', name:'Rex', pass:'pw', refPass:'ref', v:'2.6.200' }); return { cs, ref, room: S.rooms.get('R60') };
}, HOSTS60 = c => LAST(c, 'roster').players.filter(p => p.host).map(p => p.name).join();
test('srv-2.6.60 somebody always holds the table: a host whom the referee moves to the watchers or removes hands it on, in a lobby and in a game, to an online human before a bot; and a seat given in a lobby that nobody held has it', () => {
  for (const verb of ['demote', 'kick']) { let { cs, ref, room } = table60(['Ann', 'Bot', 'Bob'], { Bot: { bot: true } }); eq(HOSTS60(cs[2]), 'Ann'); VERB(ref, { t: verb, name:'Ann' }); eq(HOSTS60(cs[2]), 'Bob', verb + ' in a lobby (srv-2.6.58: nobody)'); VERB(cs[2], { t:'setHelperPolicy', policy: { tournament: true } }); assert(LAST(cs[2], 'helperPolicy').policy.tournament, 'and he has the host\'s verbs: ' + TEXT(cs[2], 'err'));
    ({ cs, ref, room } = table60(['Ann', 'Bob', 'Cleo'])); DEAL57(cs); S.drop(cs[1]); cs[1].closed = true; VERB(ref, { t: verb, name:'Ann' }); eq(HOSTS60(cs[2]), 'Cleo', verb + ' in a game: the one who is there, not the one whose line is down'); VERB(cs[2], { t:'board', pub: PUB57(30, 53, 8) }); VERB(cs[2], { t:'saveMatch', name:'h60' }); assert(LAST(cs[2], 'matchSaved'), 'she can save it: ' + TEXT(cs[2], 'err')); S.saves.clear(); eq(room.players.length, 3); }
  const { cs, ref, room } = table60(['Ann']); VERB(ref, { t:'demote', name:'Ann' }); eq(room.players.length, 0); VERB(ref, { t:'start' }); eq(room.started, false, 'nobody sits there: nothing to start'); eq(TEXT(ref, 'err'), 'Nobody sits at the table yet.'); VERB(ref, { t:'promote', name:'Ann' }); eq(HOSTS60(cs[0]), 'Ann', 'the only one there, moved out and in again'); VERB(cs[0], { t:'listSaves' }); assert(LAST(cs[0], 'saveList'), TEXT(cs[0], 'err')); S.rooms.clear();
});
test('srv-2.6.60 a turn is passed in a game: in a lobby the verb is refused and nobody is told of a turn (it moved one that nobody had, and past the last seat when somebody left)', () => {
  const { cs, room } = table60(['Ann', 'Bob', 'Cleo']); cs.forEach(c => { c.sock.msgs.length = 0; }); VERB(cs[1], { t:'pass' }); eq(LAST(cs[0], 'turn'), undefined); eq(TEXT(cs[1], 'err'), 'The game has not started yet.'); assert(!room.turnSeat); DEAL57(cs); VERB(cs[0], { t:'pass' }); eq(LAST(cs[2], 'turn').seat, 2, 'in the game it does what it did'); S.rooms.clear();
});
test('srv-2.6.60 whoever plays again after nobody was left has the turn: it had stayed at a seat that was out or open, and only the seat that has the turn may pass it; while others play, an oust that is taken back moves no turn', () => {
  const at = c => LAST(c, 'turn').seat; let { cs, ref, room } = table60(['Ann', 'Bob', 'Cleo']); DEAL57(cs); VERB(ref, { t:'hostOust', seat: 2 }); VERB(ref, { t:'hostUnoust', seat: 2 }); eq([room.turnSeat, at(cs[2])].join(), '1,1', 'Ann has it still');
  for (const seat of [2, 3, 1]) VERB(ref, { t:'hostOust', seat }); eq(room.turnSeat, 1); VERB(cs[2], { t:'unoust' }); eq([room.turnSeat, at(cs[0]), LAST(cs[0], 'turn').who].join(), '3,3,Cleo', 'she is the only one in the game'); VERB(ref, { t:'hostUnoust', seat: 2 }); eq(room.turnSeat, 3); VERB(cs[2], { t:'pass' }); eq(room.turnSeat, 2, 'and passes it on: ' + TEXT(cs[2], 'err'));
  ({ cs, ref, room } = table60(['Ann', 'Bob', 'Cleo'])); DEAL57(cs); for (const seat of [2, 3]) VERB(ref, { t:'hostOust', seat }); VERB(cs[0], { t:'leave' }); assert(room.players[0].vacant); eq(room.turnSeat, 1); VERB(cs[1], { t:'deck', name:'d', library: [{ name:'L', qty: 60 }], crypt: [{ name:'C', qty: 12 }] }); eq([room.turnSeat, at(cs[1])].join(), '2,2', 'a new deck puts Bob back in the game');
  ({ cs, ref, room } = table60(['Ann', 'Bob', 'Cleo'])); DEAL57(cs); VERB(cs[0], { t:'leave' }); VERB(cs[1], { t:'leave' }); VERB(ref, { t:'hostOust', seat: 3 }); eq(room.turnSeat, 3); const w = conn57('10.60.9.9'); VERB(w, { t:'join', room:'R60', name:'Wim', pass:'pw', spect:true }); VERB(ref, { t:'promote', name:'Wim', seat: 1 }); assert(LAST(w, 'took'), TEXT(ref, 'err') + TEXT(w, 'err')); eq([room.turnSeat, at(w)].join(), '1,1', 'so does the one who takes over an open seat');
  const a = conn57('10.60.9.10'), b = conn57('10.60.9.11'); VERB(a, { t:'create', room:'Open60', name:'Ann', v:'2.6.200' }); VERB(a, { t:'pass' }); VERB(a, { t:'bounty' }); VERB(b, { t:'join', room:'Open60', name:'Bob', v:'2.6.200' }); eq([S.rooms.get('Open60').turnSeat, at(b)].join(), '2,2', 'and whoever sits down at a table that has begun'); S.rooms.clear();
});
test('srv-2.6.60 a name that is cut at a blank is one name: a room is joined under the name the list shows, a player is found by the name on the roster, a card by the name in the list of its pile, and a restart changes none of them', () => {
  for (const [f, n] of [['cleanName', 24], ['cleanCard', 64]]) { const x = S[f]('a'.repeat(n - 1) + ' bcd'); eq(x, 'a'.repeat(n - 1), f); eq(S[f](x), x); } eq(S.cleanSym('"  Banu Haqim'), 'Banu Haqim', 'and a clan behind a quote'); eq(S.cleanSym('\' x\''), 'x');
  const wide = 'c'.repeat(39) + ' dd', pb = S.sanitizePub({ clan: wide, cards: [{ id:'c1', name:'A', kind:'crypt', zone:'ready', path: wide }] }); eq([pb.clan, pb.cards[0].path].join(), ['c'.repeat(39), 'c'.repeat(39)].join(), 'a clan and a path are cut shorter still'); eq(JSON.stringify(S.sanitizePub(JSON.parse(JSON.stringify(pb)))), JSON.stringify(pb), 'and are the same when the disk gives them back');
  S.rooms.clear(); const long = 'The Friday Night Fights Of Uppsala', a = conn57('10.60.200.1'), b = conn57('10.60.200.2'), name = 'Bartholomew Jonathan Kay Lee'; VERB(a, { t:'create', room: long, name:'Ann', lobby:true, v:'2.6.200' }); const shown = S.buildRoomList()[0].room; eq(shown, 'The Friday Night Fights'); VERB(b, { t:'join', room: shown, name, v:'2.6.200' }); assert(LAST(b, 'joined'), 'joined as the list has it (srv-2.6.58: No such room.): ' + TEXT(b, 'err'));
  const on = LAST(a, 'roster').players[1].name; eq(on, 'Bartholomew Jonathan Kay'); VERB(a, { t:'mute', name: on }); assert(LAST(b, 'muted').on, TEXT(a, 'err')); const r = S.rooms.get(shown), back = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(r)))); eq(back.players[1].name, on); eq(back.name, shown);
  const card = 'x'.repeat(63) + ' y'; VERB(b, { t:'deck', name:'D', library: [{ name: card, qty: 1 }], crypt: [{ name:'C', qty: 1 }] }); r.started = true; r.players[1].game.lib = r.players[1].game.deckLib.slice(); VERB(b, { t:'browse', pile:'library' }); VERB(b, { t:'pileTake', pile:'library', name: LAST(b, 'pileList').names[0] }); assert(LAST(b, 'drew'), 'fetched by the name it has in the list: ' + TEXT(b, 'err')); S.rooms.clear();
});
test('srv-2.6.60 a `board` without a board changes nothing: the seat\'s own copy stays, with the names of its face-down cards (it was erased, and the player who came back found cards without names)', () => {
  const { cs, room } = table60(['Ann', 'Bob']); DEAL57(cs); VERB(cs[1], { t:'board', pub: PUB57(30, 53, 8, { cards: [{ id:'c1', name:'Anson', kind:'crypt', zone:'uncontrolled', faceDown:true, x:1, y:2 }] }) }); const was = JSON.stringify(S.roomSnap(room)); for (const m of [{ t:'board' }, { t:'board', pub: null }, { t:'board', pub:'x' }, { t:'board', pub: 0 }]) VERB(cs[1], m); eq(JSON.stringify(S.roomSnap(room)), was);
  S.drop(cs[1]); cs[1].closed = true; const b = conn57('10.60.201.1'); VERB(b, { t:'join', room:'R60', token: room.players[1].token, v:'2.6.200' }); eq(LAST(b, 'joined').myPub.cards[0].name, 'Anson'); S.rooms.clear();
});
test('srv-2.6.60 what goes to another page is clean and within bounds: what a `ctrl` asks for is a word, the Edge comes from the one who gives it whatever the message says, and a place is a place on the felt, on the disk too', () => {
  const { cs, room } = table60(['Ann', 'Bob']); DEAL57(cs); for (const a of ['blood+', 'green-', 'untorpor', 'burn']) { VERB(cs[0], { t:'ctrl', seat:2, cid:'c1', act: a }); eq(LAST(cs[1], 'ctrl').act, a); } VERB(cs[0], { t:'ctrl', seat:2, cid:'c1', act:'"><img src=x>' }); eq(LAST(cs[1], 'ctrl').act, 'imgsrcx');
  VERB(cs[0], { t:'edgePass', toSeat:2, fromName:'<i>Cleo</i>', pos: { x: 12.4, y: -1e308 } }); const e = LAST(cs[1], 'edgePass'); eq(e.fromName, 'Ann', 'its sender'); eq([e.pos.x, e.pos.y].join(), '12,-20000');
  S.handle(cs[0], '{"t":"board","pub":{"pool":30,"counts":{},"cards":[{"id":"c1","name":"A","zone":"ready","x":1e999,"y":-1e999,"_avSeq":1e300},{"id":"c2","name":"B","zone":"ready","x":"12.6","y":null,"_avSeq":1798027200000}]}}'); const c = LAST(cs[1], 'board').pub.cards; eq([c[0].x, c[0].y, c[0]._avSeq, c[1].x, c[1].y, c[1]._avSeq].join(), '20000,-20000,,13,0,1798027200000', 'srv-2.6.58 sent null'); const snap = JSON.stringify(S.roomSnap(room)); eq(JSON.stringify(S.roomSnap(S.roomUnsnap(JSON.parse(snap)))), snap, 'the same after a restart'); S.rooms.clear();
});
test('srv-2.6.60 a verb is one of ours: what every object knows ("__proto__", "toString", "constructor" ...) is ignored like any other unknown one, by a player and by a referee', () => {
  const { cs, ref } = table60(['Ann', 'Bob']); cs.concat(ref).forEach(c => { c.sock.msgs.length = 0; }); for (const t of ['__proto__', 'constructor', 'toString', 'hasOwnProperty', '__defineGetter__', '__lookupGetter__', 'isPrototypeOf', 'valueOf', 'nosuchverb']) { VERB(cs[0], { t, name:'x' }); eq(JSON.stringify(cs[0].sock.msgs), '[]', t); } eq(cs[1].sock.msgs.length, 0); S.rooms.clear();
});
test('srv-2.6.60 two seats never have one name: a watcher whose name a player has taken is not promoted before they come back under another one; into the open seat they left themselves they are', () => {
  let { cs, ref, room } = table60(['Ann', 'Bob']); const w = conn57('10.60.202.1'); VERB(w, { t:'join', room:'R60', name:'Eve', pass:'pw', spect:true }); const e = conn57('10.60.202.2'); VERB(e, { t:'join', room:'R60', name:'eve', pass:'pw' }); assert(LAST(e, 'joined'), 'a watcher keeps no player out'); VERB(cs[0], { t:'promote', name:'Eve' }); eq(room.players.map(p => p.name).join(), 'Ann,Bob,eve'); assert(/already a player|a player called/.test(TEXT(cs[0], 'err')), TEXT(cs[0], 'err')); eq(room.watchers.length, 2, 'and still watches');
  ({ cs, ref, room } = table60(['Ann', 'Bob'])); DEAL57(cs); VERB(cs[1], { t:'leave' }); const b = conn57('10.60.202.3'); VERB(b, { t:'join', room:'R60', name:'Bob', pass:'pw', spect:true }); VERB(cs[0], { t:'promote', name:'Bob', seat:2 }); assert(LAST(b, 'took'), TEXT(cs[0], 'err')); S.rooms.clear();
});
test('srv-2.6.60 a page whose version is no word is seated like any other: it was let in and told that it could not be done, and nobody heard of it', () => {
  const { cs } = table60(['Ann']); const b = conn57('10.60.203.1'); S.handle(b, '{"t":"join","room":"R60","name":"Bob","pass":"pw","v":{"toString":null}}'); assert(LAST(b, 'joined')); eq(TEXT(b, 'err'), ''); eq(LAST(cs[0], 'roster').players.map(p => p.name).join(), 'Ann,Bob', 'the others see him'); S.rooms.clear();
});
test('srv-2.6.60 the seating drawn in a lobby and the time that was called are on their way to the disk at once, like every other change', () => {
  const C = makeClock(), files = {}, Z = loadServer(SRV, { clock: C, files }), c = { ip:'10.60.204.1', sock: recSock() }, disk = () => JSON.parse(files['elysium-rooms.json'])[0], says = o => Z.handle(c, JSON.stringify(o)); Z.conns.add(c);
  says({ t:'create', room:'S60', name:'Ann', lobby:true }); C.step(61000); says({ t:'tool', kind:'coin' }); eq(Z._snapPending, false, 'a coin changes nothing'); says({ t:'tool', kind:'seating' }); C.step(300); eq(disk().turnSeat, 1, 'the seating is there a moment later');
  c.room.started = true; c.room.matchEnd = C.now + 70000; C.step(68000); eq(disk().timeCalled, false); C.step(8000); eq(c.room.timeCalled, true); eq(disk().timeCalled, true, 'the time was called, and the disk knows'); C.stop();
});

/* ---------- srv-2.6.60: a flood of guesses does not stop the tables (the security plan's item 4) ----------
   A server on a clock of its own, with a slow hash that costs nothing and is counted: `row` is the most that were made at one moment, with nobody served in between. */
const flood60 = (files, argv) => {
  files = files || {}; const C = makeClock(), H = { n: 0, at: -1, row: 0, worst: 0, gap: Infinity }, real = _c50.scryptSync, was = process.argv; let Z;
  _c50.scryptSync = (a, salt, n) => { H.n++; if (H.at === C.now) H.row++; else { if (H.at > 0) H.gap = Math.min(H.gap, C.now - H.at); H.row = 1; H.at = C.now; } H.worst = Math.max(H.worst, H.row); return _c50.createHash('sha256').update(String(a)).update(salt).digest(); };
  if (argv) process.argv = ['node', 'x'].concat(argv); try { Z = loadServer(SRV, { clock: C, files }); } finally { process.argv = was; }
  const conn = ip => { const c = { ip, sock: recSock(), closed: false, room: null, player: null, rate: [] }; Z.conns.add(c); return c; }, say = (c, o) => Z.handle(c, JSON.stringify(o));
  C.step(5000); Object.assign(H, { n: 0, at: -1, row: 0, worst: 0, gap: Infinity }); return { Z, C, H, conn, say, files, done() { C.stop(); _c50.scryptSync = real; }, start() { Object.assign(H, { n: 0, at: -1, row: 0, worst: 0, gap: Infinity }); } };
};
const again60 = F => { F.C.step(3000); F.done(); const G = flood60(F.files); G.C.now = F.C.now; return G; };   // the server is started again from its own files
const err60 = c => c.sock.msgs.filter(m => m.t === 'err').map(m => m.msg).join('|');
test('srv-2.6.60 a guess at a room whose password somebody has given costs no slow hash, right or wrong; a new room costs one, with a referee\'s word two, one at a time; an open room and a room that is not there cost none', () => {
  const F = flood60(), { H, conn, say, C, Z } = F; try {
    const a = conn('10.74.0.1'); say(a, { t:'create', room:'Known', name:'Ann', pass:'night', refPass:'judge', lobby:true }); eq(H.n, 1, 'its own word'); eq(Z.rooms.size, 0, 'and nothing has happened yet'); C.step(200); eq(H.n, 2, 'then the referee\'s'); eq(H.worst, 1, 'not both at once'); assert(LAST(a, 'joined'), 'made: ' + err60(a)); eq(a.sock.msgs.filter(m => m.t === 'busy').length, 0, 'a blink is not worth a word');
    F.start(); for (let i = 0; i < 40; i++) { const g = conn('10.74.1.' + i); say(g, { t:'join', room:'Known', name:'x' + i, pass:'wrong' + i }); eq(err60(g), 'Wrong password.', 'answered at once'); } const b = conn('10.74.0.2'); say(b, { t:'join', room:'Known', name:'Bob', pass:'night' }); assert(LAST(b, 'joined')); const r = conn('10.74.0.3'); say(r, { t:'join', room:'Known', name:'Rex', pass:'night', refPass:'wrong' }); eq(err60(r), 'Wrong referee password.'); say(r, { t:'join', room:'Known', name:'Rex', pass:'night', refPass:'judge' }); eq(LAST(r, 'joined').ref, true);
    const o = conn('10.74.0.4'); say(o, { t:'create', room:'Open', name:'Olle', lobby:true }); assert(LAST(o, 'joined')); const p = conn('10.74.0.5'); say(p, { t:'join', room:'Open', name:'Per', pass:'something' }); eq(err60(p), 'Wrong password.'); say(p, { t:'join', room:'Open', name:'Per' }); assert(LAST(p, 'joined')); say(conn('10.74.0.6'), { t:'join', room:'Not there', name:'Q', pass:'x' }); eq(H.n, 0, 'not one'); eq(Z.ipFails.get('10.74.1.7').length, 1, 'a wrong guess is still counted');
  } finally { F.done(); }
});
test('srv-2.6.60 200 guesses from 200 addresses at a room that a restart has brought back: never two slow hashes in a row, the table plays on between them, the right password gets in, and from then on the rest are answered for nothing', () => {
  let F = flood60(); try {
    let a = F.conn('10.62.0.1'), b = F.conn('10.62.0.2'); F.say(a, { t:'create', room:'Table', name:'Ann', pass:'night', lobby:true, v:'2.6.200' }); F.C.step(100); F.say(b, { t:'join', room:'Table', name:'Bob', pass:'night', v:'2.6.200' }); const tok = [a, b].map(c => LAST(c, 'joined').token);
    F = again60(F); const { H, C, Z, conn, say } = F; [a, b] = [conn('10.62.0.1'), conn('10.62.0.2')]; [a, b].forEach((c, i) => { say(c, { t:'join', room:'Table', token: tok[i], v:'2.6.200' }); assert(LAST(c, 'joined'), 'back by the token'); }); eq(H.n, 0, 'a token costs nothing');
    const G = Array.from({ length: 200 }, (_, i) => conn('10.63.' + (i >> 6) + '.' + (i & 63))); G.slice(0, 120).forEach((g, i) => say(g, { t:'join', room:'Table', name:'x' + i, pass:'guess' + i })); const carl = conn('10.62.0.3'); say(carl, { t:'join', room:'Table', name:'Carl', pass:'night', v:'2.6.200' }); G.slice(120).forEach((g, i) => say(g, { t:'join', room:'Table', name:'y' + i, pass:'other' + i }));
    eq(H.n, 1, 'of all these messages one has made a hash'); eq(G.filter(g => err60(g)).length, 1, 'and one has its answer'); assert(LAST(carl, 'busy') && LAST(carl, 'busy').secs >= 2, 'he hears that he stands in line: ' + JSON.stringify(LAST(carl, 'busy'))); eq(err60(carl), '');
    let heard = 0, n = 0; while (!LAST(carl, 'joined') && n < 2000) { C.step(10); n++; say(a, { t:'chat', msg:'turn ' + n }); if (LAST(b, 'chat') && LAST(b, 'chat').msg === 'turn ' + n) heard++; } assert(LAST(carl, 'joined'), 'the right password got in'); eq(heard, n, 'every line of the table went through at once'); eq(H.worst, 1, 'never two in a row'); assert(H.gap >= Z.HASH.min, 'and a pause after each: ' + H.gap);
    eq(H.n, 121, 'first come, first served: the 120 before him and his own'); const spent = H.n; C.step(50); eq(H.n, spent, 'the word is known: no more hashes'); eq(G.map(err60).join(), Array(200).fill('Wrong password.').join(), 'and everybody has an answer'); eq(Z.HASH_LINE.length, 0); eq([...Z.ipFails.values()].filter(l => l.length === 1).length, 200, 'each wrong guess is counted once, however long it waited');
  } finally { F.done(); }
});
test('srv-2.6.60 the line: who has gone is passed over, who asks again keeps the place with the last question, who has sat down elsewhere is left there, and an address that has guessed too often is refused without a hash', () => {
  let F = flood60(); try {
    const a = F.conn('10.64.0.1'); F.say(a, { t:'create', room:'Table', name:'Ann', pass:'night', lobby:true }); F.C.step(100); F.say(a, { t:'create', room:'Other', name:'Ann', lobby:true }); const z = F.conn('10.64.0.8'); F.say(z, { t:'create', room:'Table', name:'Zed', pass:'night', lobby:true }); F.C.step(100);
    F = again60(F); const { H, C, Z, conn, say } = F, bad = (ip, i) => { const g = conn(ip); say(g, { t:'join', room:'Table', name:'x' + i, pass:'wrong' + i }); return g; }; bad('10.64.9.9', 0);
    const gone = conn('10.64.0.2'), twice = conn('10.64.0.3'), away = conn('10.64.0.4'); say(gone, { t:'join', room:'Table', name:'Gus', pass:'wrong' }); say(twice, { t:'join', room:'Table', name:'Eve', pass:'typo' }); say(away, { t:'join', room:'Table', name:'Dan', pass:'night' }); const last = bad('10.64.0.5', 1); say(twice, { t:'join', room:'Table', name:'Eve', pass:'night' }); eq(Z.HASH_LINE.length, 4, 'one place each');
    gone.closed = true; Z.conns.delete(gone); say(away, { t:'join', room:'Other', name:'Dan' }); eq(LAST(away, 'joined').room, 'Other'); const n = H.n; C.step(Z.HASH.min + 1); eq(LAST(twice, 'joined').room, 'Table', 'the last question, in the first one\'s place'); C.step(Z.HASH.min + 1); eq(H.n, n + 1, 'nothing was spent on the one who had gone'); eq(gone.sock.msgs.length, 0); eq(away.room.name, 'Other', 'he is where he went'); eq(err60(last), 'Wrong password.', 'the word was known by then'); eq(Z.HASH_LINE.length, 0);
    F = again60(F); const Y = F, many = Array.from({ length: 9 }, (_, i) => { const g = Y.conn('10.64.7.7'); Y.say(g, { t:'join', room:'Table', name:'z' + i, pass:'wrong' + i }); return g; }); Y.C.step(2000); eq(many.filter(g => /Too many failed/.test(err60(g))).length, 4, 'five guesses, then the address is locked out'); eq(Y.H.n, 5, 'and what it still had in the line cost nothing');
  } finally { F.done(); }
});
test('srv-2.6.60 many new rooms at once are made one after another, each address\'s own limit counts what was made and not what waited; a message too long to keep is told to try again and is no wrong password; a clock that is set back makes nobody wait', () => {
  let F = flood60(); try {
    const { H, C, Z, conn, say } = F, cs = Array.from({ length: 12 }, (_, i) => { const c = conn('10.65.0.' + i); say(c, { t:'create', room:'R' + i, name:'N' + i, pass:'p' + i, lobby:true }); if (i) say(c, { t:'create', room:'R' + i, name:'N' + i, pass:'p' + i, lobby:true }); return c; }); eq(Z.rooms.size, 1); C.step(1000); eq(Z.rooms.size, 12); eq(H.worst, 1); eq(cs.map(c => c.sock.msgs.filter(m => m.t === 'joined').length).join(), Array(12).fill(1).join(), 'pressing twice made one room'); eq(cs.map(err60).join(''), '', 'and nobody was refused anything');
    F = again60(F); const Y = F, g = Y.conn('10.65.1.1'), h = Y.conn('10.65.1.2'); Y.say(g, { t:'join', room:'R1', name:'x', pass:'wrong' }); Y.say(h, { t:'join', room:'R1', name:'y', pass:'wrong', junk:'j'.repeat(20000) }); eq(LAST(h, 'err').code, 'busy'); eq(Y.Z.ipFails.has('10.65.1.2') ? Y.Z.ipFails.get('10.65.1.2').length : 0, 0); eq(Y.Z.HASH_LINE.length, 0);
    Y.C.step(500); Y.say(g, { t:'join', room:'R2', name:'x', pass:'wrong' }); Y.C.setBack(3600000); const k = Y.conn('10.65.1.3'); Y.say(k, { t:'join', room:'R3', name:'K', pass:'p3' }); Y.C.step(5); assert(LAST(k, 'joined'), 'an hour back, and he is in');
  } finally { F.done(); }
});
test('srv-2.6.60 the line keeps to the last question: one that is answered at once takes the earlier one back, one that has to wait is told again how long that is, and leaving the room one sits in loses nothing', () => {
  const hr = process.hrtime; process.hrtime = Object.assign(t => t ? [0, 20e6] : hr(), hr); let F = flood60(); try {   // a slow hash takes 20 ms by the server's own watch, however busy this machine is
    const a = F.conn('10.66.0.1'), b = F.conn('10.66.0.2'); F.say(a, { t:'create', room:'Table', name:'Ann', pass:'night', lobby:true }); F.say(b, { t:'create', room:'Open', name:'Bob', lobby:true }); F.C.step(200); const r0 = F.conn('10.66.0.9'); F.say(r0, { t:'join', room:'Open', name:'Olle' }); F = again60(F); const { C, Z, conn, say } = F, secs = c => c.sock.msgs.filter(m => m.t === 'busy').map(m => m.secs), P = { t:'join', room:'Table', pass:'night' };
    for (let i = 0; i < 60; i++) say(conn('10.66.9.' + i), { t:'join', room:'Table', name:'x' + i, pass:'wrong' + i }); const p = conn('10.66.0.3'), q = conn('10.66.0.4'), r = conn('10.66.0.5'); say(p, Object.assign({ name:'Per' }, P)); say(q, Object.assign({ name:'Quo' }, P)); say(q, { t:'join', room:'Nowhere', name:'Quo' }); eq(err60(q), 'No such room.');
    say(r, { t:'join', room:'Open', name:'Rut' }); say(r, Object.assign({ name:'Rut' }, P)); say(r, { t:'leave' }); eq(Z.HASH_LINE.length, 61, '59 guesses, Per and Rut: Quo has taken his question back'); C.step(1200); say(p, Object.assign({ name:'Per' }, P)); const S1 = secs(p); eq(S1.length, 2, 'he presses again and is told again'); assert(S1[1] < S1[0] && S1[1] >= 1, 'and it is less by now: ' + S1.join()); C.step(4000);
    eq(LAST(p, 'joined').room, 'Table'); eq(p.sock.msgs.filter(m => m.t === 'joined').length, 1); eq(LAST(r, 'joined').room, 'Table', 'she had asked for it before she left the other one'); eq(q.sock.msgs.filter(m => m.t === 'joined').length, 0, 'he is not put into a room he had given up'); eq(Z.HASH_LINE.length, 0);
  } finally { process.hrtime = hr; F.done(); }
});
test('srv-2.6.60 two files that come from two servers have two salts: an empty password costs one slow hash for each of them and no more', () => {
  let F = flood60(); try { const a = F.conn('10.66.1.1'); F.say(a, { t:'create', room:'Table', name:'Ann', pass:'night', lobby:true }); F.C.step(3000); const k = Object.keys(F.files).find(f => /rooms/.test(f)), old = 's1$' + 'ab'.repeat(16) + '$' + 'cd'.repeat(32); F.files[k.replace('rooms', 'saves')] = JSON.stringify([{ name:'old', roomName:'Q', passHash: old, savedAt: F.C.now, touchedAt: F.C.now, players: [] }]);
    F = again60(F); for (let i = 0; i < 20; i++) { const g = F.conn('10.66.2.' + i); F.say(g, { t:'join', room:'Table', name:'x' + i }); eq(err60(g), 'Wrong password.'); } assert(F.H.n <= 2, F.H.n + ' slow hashes for twenty joins without a password');
  } finally { F.done(); }
});
test('srv-2.6.60 a full server has a place for whoever opens a table while one of its rooms is deserted: the one that has been empty longest gives way; never one with somebody in it, never a game, and none before two minutes (lobbies that somebody had left kept everybody else out)', () => {
  S.rooms.clear(); const now = Date.now(), min = 60000, mk = (name, ago, o) => S.rooms.set(name, Object.assign({ name, passHash:'', created: now - 90 * min, everPop: true, started: false, watchers: [], players: [{ name:'P', token:'t' + name, sock: ago === null ? recSock() : null, off: ago === null ? 0 : now - ago }] }, o));
  for (let i = 0; i < S.MAX_ROOMS - 6; i++) mk('live' + i, null); mk('watched', 30 * min, { watchers: [{ name:'W', sock: recSock() }] }); mk('game', 55 * min, { started: true, players: [1, 2].map(k => ({ name:'G' + k, token:'g' + k, sock: null, off: now - 55 * min, game: { lib: [], crypt: [] } })) }); mk('fresh', min); mk('old', 10 * min); mk('older', 20 * min); mk('alone', 15 * min, { started: true, players: [{ name:'A', token:'a', sock: null, off: now - 15 * min, game: { lib: [], crypt: [] } }] });
  let n = 0; const make = () => { const c = conn57('10.60.212.' + (++n)); VERB(c, { t:'create', room:'New' + n, name:'N' + n, lobby:true, v:'2.6.200' }); return c; }; eq(S.rooms.size, S.MAX_ROOMS);
  for (const gone of ['older', 'alone', 'old']) { const c = make(); assert(LAST(c, 'joined'), TEXT(c, 'err')); assert(!S.rooms.has(gone), gone + ' gives way'); eq(S.rooms.size, S.MAX_ROOMS); } const c = make(); eq(TEXT(c, 'err'), 'The server is full (too many rooms).'); for (const x of ['watched', 'game', 'fresh', 'live0', 'New1']) assert(S.rooms.has(x), x + ' stays'); eq(S.rooms.size, S.MAX_ROOMS); S.rooms.clear();
});
test('srv-2.6.60 a bot has the table only for want of a person: whoever comes back, or sits down, gets it from the bot, after a restart too; a bot that made the room keeps it. And the one who gets it is neither the first seat nor the last, but the first person who is there', () => {
  let { cs, ref, room } = table60(['Ann', 'Robo'], { Robo: { bot: true } }); VERB(ref, { t:'demote', name:'Ann' }); eq(HOSTS60(ref), 'Robo', 'nobody else is there'); const back = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); eq(back.hostLent, true, 'a restart remembers that it is lent'); VERB(ref, { t:'promote', name:'Ann' }); eq(HOSTS60(ref), 'Ann', 'she has it again'); VERB(ref, { t:'leave' }); VERB(cs[0], { t:'setHelperPolicy', policy: { tournament: true } }); assert(LAST(cs[0], 'helperPolicy').policy.tournament, 'and can use it: ' + TEXT(cs[0], 'err')); eq(!!room.hostLent, false);
  S.rooms.clear(); const bot = conn57('10.60.213.1'), eve = conn57('10.60.213.2'); VERB(bot, { t:'create', room:'Bots', name:'Robo', lobby:true, bot:true, v:'2.6.200' }); VERB(eve, { t:'join', room:'Bots', name:'Eve', v:'2.6.200' }); eq(HOSTS60(eve), 'Robo', 'its own room'); eq(!!S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(S.rooms.get('Bots'))))).hostLent, false);
  ({ cs, ref, room } = table60(['Ann', 'Robo', 'Cleo', 'Bob', 'Dan', 'Eve'], { Robo: { bot: true } })); S.drop(cs[2]); cs[2].closed = true; S.drop(cs[5]); cs[5].closed = true; VERB(ref, { t:'demote', name:'Ann' }); eq(HOSTS60(ref), 'Bob', 'not the bot, not Cleo or Eve, whose lines are down, and not Dan, who sits behind him'); S.rooms.clear();
});
test('srv-2.6.60 a bot that sits down in the seat of whoever has the table gets the table on loan only: a person who has a seat gets it at once, or the first who sits down, and the table is told; the bot that made the room keeps it whichever way it comes back', () => {
  const V = { room:'R60', pass:'pw', v:'2.6.200' }, gone = c => { S.drop(c); c.closed = true; }, come = (n, o) => { const c = conn57('10.60.214.' + n); VERB(c, Object.assign({ t:'join' }, V, o)); return c; }, says = c => c.sock.msgs.filter(m => m.t === 'sys' && /is the host now/.test(m.msg)).map(m => m.msg).join(); let n = 0;
  let { cs, ref, room } = table60(['Ann', 'Bob', 'Cleo']); gone(cs[1]); gone(cs[2]); VERB(cs[0], Object.assign({ t:'join', name:'Bob', bot: true }, V)); assert(room.players.find(p => p.name === 'Bob').bot, 'set up: the line that hosted is a bot now, in the seat of one who was away'); const cleo = come(++n, { name:'Cleo' }); eq(HOSTS60(cleo), 'Cleo'); VERB(cleo, { t:'setHelperPolicy', policy: { tournament: true } }); assert(LAST(cleo, 'helperPolicy').policy.tournament, 'and she can use it: ' + TEXT(cleo, 'err'));
  ({ cs, ref, room } = table60(['Ann', 'Bob'])); gone(cs[1]); VERB(cs[0], Object.assign({ t:'join', name:'Bob', bot: true }, V)); eq(HOSTS60(ref), 'Bob', 'nobody else has a seat'); eq(S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))).hostLent, true, 'on loan, after a restart too'); const dan = come(++n, { name:'Dan' }); eq(HOSTS60(dan), 'Dan'); eq(says(ref), 'Bob is the host now.,Dan is the host now.', 'and the table is told each time');
  ({ cs, ref, room } = table60(['Ann', 'Cleo'])); gone(cs[0]); come(++n, { name:'Ann', bot: true }); eq(HOSTS60(cs[1]), 'Cleo', 'a bot in the seat of a host whose line is down'); eq(says(cs[1]), 'Cleo is the host now.'); ({ cs, ref, room } = table60(['Ann', 'Cleo'])); come(++n, { token: LAST(cs[0], 'joined').token, name: undefined, bot: true }); eq(HOSTS60(cs[1]), 'Cleo', 'or by the seat\'s token');
  S.rooms.clear(); let bot = conn57('10.60.215.1'); const eve = conn57('10.60.215.2'), B = { t:'join', room:'Bots', bot: true, v:'2.6.200' }; VERB(bot, { t:'create', room:'Bots', name:'Robo', lobby: true, bot: true, v:'2.6.200' }); VERB(eve, { t:'join', room:'Bots', name:'Eve', v:'2.6.200' });
  for (const o of [{ token: LAST(bot, 'joined').token }, { name:'Robo' }]) { gone(bot); bot = conn57('10.60.215.' + (++n + 10)); VERB(bot, Object.assign({}, B, o)); assert(LAST(bot, 'joined'), TEXT(bot, 'err')); eq(HOSTS60(eve), 'Robo', 'its own room: ' + Object.keys(o)); } eq(says(eve), '');
  gone(eve); VERB(conn57('10.60.215.31'), Object.assign({}, B, { name:'Eve' })); const fia = conn57('10.60.215.32'); VERB(fia, { t:'join', room:'Bots', name:'Fia', v:'2.6.200' }); eq(HOSTS60(fia), 'Robo', 'another bot, in a seat that has not got the table, changes nothing'); eq(says(fia), '');
  ({ cs, ref } = table60(['Ann', 'Robo'], { Robo: { bot: true } })); VERB(ref, { t:'demote', name:'Ann' }); eq(HOSTS60(ref), 'Robo'); eq(says(ref), '', 'a bot is not announced: it only keeps the place'); S.rooms.clear();
});
test('srv-2.6.60 a shared counter that cannot be read changes nothing at the table: it is no new action, and nobody hears of it (the server had noted that one had begun before it read the numbers)', () => {
  const { cs, room } = table60(['Ann', 'Bob']); DEAL57(cs); room.actAt = 0; const heard = () => cs[1].sock.msgs.length, bad = { toString: 1, valueOf: 1 };
  for (const mode of ['block', 'vote']) for (const k of ['a', 'b', 'ph', 'rd']) { const n = heard(); VERB(cs[0], Object.assign({ t:'tally', mode, a: 1, b: 0, ph: 0, rd: 1 }, { [k]: bad })); eq([room.actAt, room.tally, heard() - n].join(), '0,,0', mode + ', ' + k); } VERB(cs[0], { t:'tally', mode:'block', a: 1, b: 0 }); assert(room.actAt > 0 && room.tally.a === 1, 'one that can be read is'); S.rooms.clear();
});
test('srv-2.6.60 the view that the host has settled for a table outlives a restart: whoever comes back afterwards is told of it, and what is neither view nor shape is not', () => {
  S.rooms.clear(); const a = conn57('10.60.210.1'); VERB(a, { t:'create', room:'View', name:'Ann', lobby:true, tableView:'simplified', l3shape:'circle', v:'2.6.200' }); eq([LAST(a, 'joined').tableView, LAST(a, 'joined').l3shape].join(), 'simplified,circle');
  const disk = JSON.parse(JSON.stringify(S.roomSnap(S.rooms.get('View')))), back = r => { const room = S.roomUnsnap(r), k = recSock(); S.joinReply(k, room, room.players[0]); const j = k.msgs.find(m => m.t === 'joined'); return [j.tableView, j.l3shape].join(); };
  eq(back(disk), 'simplified,circle'); eq(back(Object.assign({}, disk, { tableView:'<b>', l3shape: 7 })), ','); eq(back(Object.assign({}, disk, { tableView: undefined, l3shape: undefined })), ',', 'a room from before'); S.rooms.clear();
});
test('srv-2.6.60 two who are ousted by one event go together on either side of a restart, and two who are not do not: when each ran out of pool, when and how the first one went, and since when something new has begun outlive it (the second one\'s point went to somebody else)', () => {
  const go = (pools, first) => { const { room, cs } = seatTable(['P1', 'P2', 'P3', 'P4', 'P5']); room.players.forEach((p, i) => VERB(cs[i], { t:'board', pub: PUB57(pools[i], 50, 8) })); first(cs, room);
    const back = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))), c = conn57('10.60.211.1'); S.rooms.set(back.name, back); VERB(c, { t:'join', room: back.name, token: back.players[2].token, v:'2.6.200' }); VERB(c, { t:'bounty' }); assert(back.players[2].out, TEXT(c, 'err')); return back.players.map(p => p.vp || 0).join(); };
  const own = cs => VERB(cs[1], { t:'bounty' }), late = [20, 0, 9, 20, 20]; eq(go([20, 0, 0, 20, 20], (cs, room) => { own(cs); room.players[1].outAt -= 30000; room.players[2].zeroAt -= 30000; }), '1,1,0,0,0', 'both were out of pool at the same time, and the second one says so half a minute later'); eq(go(late, own), '1,1,0,0,0', 'or it says so at once');
  eq(go(late, (cs, room) => { own(cs); room.players[1].outAt -= 50; VERB(cs[0], { t:'pass' }); }), '2,0,0,0,0', 'a turn was passed between them'); eq(go(late, cs => VERB(cs[0], { t:'hostOust', seat: 2 })), '1,1,0,0,0', 'the host puts out one who is out of pool'); eq(go([20, 7, 9, 20, 20], cs => VERB(cs[0], { t:'hostOust', seat: 2 })), '2,0,0,0,0', 'or one who still has some: that is an event of its own');
  const { room } = seatTable(['P1', 'P2']), r = S.roomSnap(room); Object.assign(r, { actAt: '<b>' }); Object.assign(r.players[0], { outAt: 'x', outAlone: 'x', zeroAt: -5 }); const b = S.roomUnsnap(JSON.parse(JSON.stringify(r))); eq([b.actAt, b.players[0].outAt, b.players[0].outAlone, b.players[0].zeroAt].join(), '0,0,false,0', 'what is no moment is none'); S.rooms.clear();
});
test('srv-2.6.60 a deal lies in another order than the deck was written in, every time; and whoever loads a match gets the hand that was sealed for them, not the first seat\'s (two faults that a reviewer planted, and no test saw)', () => {
  const { room, cs } = room57(['Ann', 'Bob'], 'pw'); DEAL57(cs); const wrote = p => [p.game.deckLib, p.game.deckCrypt].map(L => L.join()), lies = p => [p.game.lib.concat(cs[room.players.indexOf(p)].sock.msgs.filter(m => m.t === 'dealt').pop().hand.slice().reverse()), p.game.crypt.concat(cs[room.players.indexOf(p)].sock.msgs.filter(m => m.t === 'dealt').pop().unc.slice().reverse())].map(L => L.join());
  const seen = new Set(); for (let i = 0; i < 4; i++) { room.players.forEach((p, k) => { const a = wrote(p), b = lies(p); assert(a[0] !== b[0] && a[1] !== b[1], 'shuffled'); eq(b.map(x => x.split(',').sort().join()).join('|'), a.map(x => x.split(',').sort().join()).join('|'), 'and every card is there'); b.forEach(x => { assert(!seen.has(x), 'another order each time'); seen.add(x); }); VERB(cs[k], { t:'redeal' }); }); }
  VERB(cs[0], { t:'handEscrow', blob:'ANNS' }); VERB(cs[1], { t:'handEscrow', blob:'BOBS' }); VERB(cs[0], { t:'saveMatch', name:'h60' }); const two = room57(['Bob', 'Ann'], 'pw'); two.cs.forEach(c => { c.sock.msgs.length = 0; }); VERB(two.cs[0], { t:'loadMatch', name:'h60' }); eq(LAST(two.cs[0], 'took').handBlob, 'BOBS', TEXT(two.cs[0], 'err')); eq((LAST(two.cs[1], 'took') || LAST(two.cs[1], 'joined')).handBlob, 'ANNS'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.6.60 the pause after a slow hash is as long as the hash took: a slow machine keeps as much of its time for the tables as a fast one', () => {
  const F = flood60(), quick = _c50.scryptSync; Object.assign(F.Z.HASH, { min: 25, max: 2000 }); try {   // as the server has them: the harness keeps the pause at one length
    _c50.scryptSync = (...x) => { const t = process.hrtime(); let d; do d = process.hrtime(t); while (d[0] * 1000 + d[1] / 1e6 < 70); return quick(...x); };
    const { H, C, conn, say } = F; ['10.67.0.1', '10.67.0.2'].forEach((ip, i) => say(conn(ip), { t:'create', room:'S' + i, name:'N' + i, pass:'p' + i, lobby:true })); eq(H.n, 1); C.step(60); eq(H.n, 1, 'after 60 ms the second one still waits'); C.step(3000); eq(H.n, 2);
  } finally { F.done(); }
});
test('srv-2.6.60 the server\'s own two passwords are known from its start: no guess at them costs a slow hash, on the socket or over HTTP, and the right ones open as before', () => {
  const F = flood60({}, ['--server-pass', 'door', '--admin-pass', 'key']); try {
    const { H, Z, conn, say } = F; assert(Z.CFG.srvPassHash && Z.CFG.adminPassHash); for (let i = 0; i < 30; i++) { const g = conn('10.66.0.' + i); say(g, { t:'hello', srvPass:'wrong' + i }); eq(err60(g), 'This server requires a password.'); say(g, { t:'hello', srvPass:'door', admin:'wrong' }); eq(err60(g).split('|').pop(), 'Wrong admin password.'); }
    const a = conn('10.66.1.1'); say(a, { t:'hello', srvPass:'door', admin:'key' }); eq([LAST(a, 'roomList').ok, LAST(a, 'roomList').admin].join(), 'true,true'); const web = key => { let code = 0; Z.handleLogFetch({ url:'/client-errors.txt?key=' + key, headers: {}, socket: { remoteAddress:'10.66.2.' + key.length } }, { writeHead(c) { code = c; }, end() {} }); return code; }; eq([web('wrong'), web('key')].join(), '404,200'); eq(H.n, 0, 'not one hash');
  } finally { F.done(); }
});
test('srv-2.6.60 every address of one IPv6 line counts as one, for every limit by address: a line has 2^64 of them, and each had its own five guesses, four rooms and sixteen connections; IPv4 and the addresses of a private network count as they did', () => {
  const was = S.CFG.trustProxy; try {
    S.CFG.trustProxy = true; const D = a => S.deriveIp('127.0.0.1', { 'cf-connecting-ip':a }), N = '2a02:1234:5678:9abc::/64';
    for (const a of ['2a02:1234:5678:9abc::1', '2A02:1234:5678:9ABC:ffff:1:2:3', '2a02:1234:5678:9abc:0:0:0:1', '2a02:1234:5678:9abc::']) eq(D(a), N, a); assert(D('2a02:1234:5678:9abd::1') !== N, 'the next network is somebody else');
    eq(D('2001:db8::7'), '2001:db8:0:0::/64'); eq(D('2001:0db8:0:0001::7'), '2001:db8:0:1::/64', 'leading zeros'); S.CFG.trustProxy = false; eq(S.deriveIp('2a02:1234:5678:9abc::1', {}), N, 'without a proxy too');
    for (const a of ['203.0.113.7', '::ffff:203.0.113.7', '::1', '127.0.0.1', 'fe80::1%eth0', 'fd12:3456::7', '?']) eq(S.deriveIp(a, {}), a, a + ' as it is');
  } finally { S.CFG.trustProxy = was; }
});

/* ==================== srv-2.6.60, the package "small": W33, the picture of a shared link ==================== */
const PAGE60 = require('fs').readFileSync(require('path').join(__dirname, 'elysium-vtes-bord.html')), HEAD60 = b => b.toString('utf8', 0, b.indexOf('<style')), TAG60 = (b, k) => HEAD60(b).split('\n').filter(l => /^<meta /.test(l) && l.includes('"' + k + '"')).map(l => (/content="([^"]*)"/.exec(l) || [])[1]);
test('srv-2.6.60 W33 a shared link has a title, a sentence and a picture in the page\u2019s own tags, each once; the picture is ours, a JPEG as large as the tags say, under 120 kB, and in the server itself', () => {
  for (const k of ['og:site_name', 'og:title', 'og:description', 'og:type', 'og:image', 'og:image:type', 'og:image:width', 'og:image:height', 'og:image:alt', 'twitter:card']) eq(TAG60(PAGE60, k).length, 1, k);
  eq(TAG60(PAGE60, 'twitter:card')[0], 'summary_large_image', 'the picture large, above the words'); eq(TAG60(PAGE60, 'og:image')[0], 'https://elysium.cards/share.jpg', 'a whole address: a path alone is no address to those who read it'); eq(TAG60(PAGE60, 'og:type')[0], 'website'); assert(TAG60(PAGE60, 'og:title')[0].length <= 60 && TAG60(PAGE60, 'og:description')[0].length <= 160, 'short enough to be shown whole');
  assert(PAGE60.indexOf('og:image') < 8000, 'where a reader that takes only the beginning finds them');
  const J = S.SHARE_JPG; assert(Buffer.isBuffer(J) && J[0] === 0xFF && J[1] === 0xD8 && J[2] === 0xFF && J[J.length - 2] === 0xFF && J[J.length - 1] === 0xD9, 'a whole JPEG'); assert(J.length > 20000 && J.length < 120000, J.length + ' bytes');
  let i = 2, w = 0, hgt = 0; while (i < J.length && J[i] === 0xFF){ const m = J[i + 1]; if (m >= 0xC0 && m <= 0xC3){ hgt = J.readUInt16BE(i + 5); w = J.readUInt16BE(i + 7); break; } i += 2 + J.readUInt16BE(i + 2); } eq(w + 'x' + hgt, TAG60(PAGE60, 'og:image:width')[0] + 'x' + TAG60(PAGE60, 'og:image:height')[0]); eq(w + 'x' + hgt, '1200x630'); eq(TAG60(PAGE60, 'og:image:type')[0], 'image/jpeg');
});
test('srv-2.6.60 W33 a server of one\u2019s own points at itself and not at the official one: its own address in the picture\u2019s tag, whole, by the scheme it is reached by; nothing else of the page is touched, and from elysium.cards it goes out byte for byte', () => {
  const img = (host, proto) => TAG60(S.sharePage(PAGE60, host, proto), 'og:image')[0];
  for (const h of ['elysium.cards', 'www.elysium.cards', 'ELYSIUM.cards']) assert(S.sharePage(PAGE60, h, 'https') === PAGE60, h + ': the release itself, which the watchdog compares');
  eq(img('blue-cat.trycloudflare.com', 'https'), 'https://blue-cat.trycloudflare.com/share.jpg'); eq(img('blue-cat.trycloudflare.com', 'https,http'), 'https://blue-cat.trycloudflare.com/share.jpg'); eq(img('192.168.1.42:8123'), 'http://192.168.1.42:8123/share.jpg'); eq(img('[::1]:8123', 'http'), 'http://[::1]:8123/share.jpg'); eq(img('elysium.cards.example.com', 'https'), 'https://elysium.cards.example.com/share.jpg', 'a name that only begins like ours'); eq(img('staging.elysium.cards', 'https'), 'https://staging.elysium.cards/share.jpg');
  for (const bad of ['evil"><script>x()</script>', 'a b', '', undefined, 'x'.repeat(400)]) eq(img(bad, 'https'), '/share.jpg', 'what is no host is not written into the page: ' + bad);
  const own = S.sharePage(PAGE60, 'my.example', 'https'); eq(own.toString('utf8').replace('https://my.example/share.jpg', 'https://elysium.cards/share.jpg'), PAGE60.toString('utf8'), 'one address, and nothing else'); assert(!/elysium\.cards/.test(HEAD60(own).split('\n').filter(l => /^<meta /.test(l)).join()), 'no tag of it names the official server'); eq(JSON.stringify(S.cspScriptHashes(own)), JSON.stringify(S.cspScriptHashes(PAGE60)), 'the scripts are the released ones');
  const old = Buffer.from('<html><head><title>an older page</title><style></style></head></html>'); assert(S.sharePage(old, 'my.example', 'https') === old, 'a page without the tag goes out as it is');
});
test('srv-2.6.60 W33 a link to a room tells nothing of the room: the page has no og:url and nothing that is made from the address it was asked for, and the answer is made from the host alone', () => {
  eq(TAG60(PAGE60, 'og:url').length, 0, 'it called the official front page the real address of every link'); const src = require('fs').readFileSync(require('path').join(__dirname, 'elysium-server.js'), 'utf8'), fn = src.slice(src.indexOf('function sharePage('), src.indexOf('\n}\n', src.indexOf('function sharePage('))); assert(!/\burl\b|\breq\b/.test(fn), 'the query never reaches it'); eq(src.split('sharePage(').length - 1, 2, 'one caller'); assert(/sharePage\(data, req\.headers\.host, req\.headers\['x-forwarded-proto'\]\)/.test(src));
});

/* ===== PACKAGE "first" (v2.7.3): the end of a game (BOARD Q11) ===== */
/* --- Q11: the table plays once more (`again`), and what the results are made of --- */
const KEYS61 = q => Object.keys(q).filter(k => q[k] !== undefined && q[k] !== null && q[k] !== false && q[k] !== 0).sort().join();   // what a seat holds
function played61(names, opts) {   // a table in the middle of a game, with everything a game leaves behind
  const { cs, room } = room57(names, 'pw'); DEAL57(cs); cs.forEach((c, i) => { DRAW(c, i + 1); VERB(c, { t:'board', pub: PUB57(20 - i, 52, 8, { rn: 4, tn: 12, deckName: 'Secret ' + i }) }); VERB(c, { t:'handEscrow', blob:'AAAA' + i }); });
  VERB(cs[0], { t:'tally', mode:'vote', a:2, b:1 }); VERB(cs[1], { t:'board', pub: PUB57(0, 52, 8, { rn: 4 }) }); VERB(cs[1], { t:'bounty', pool: 0 }); VERB(cs[0], { t:'vp', d: 1 }); VERB(cs[0], { t:'hostSetClock', plusMins: 60 }); if (opts && opts.over) VERB(cs[2], { t:'bounty', pool: 9 }); return { cs, room };
}
test('srv-2.7.3 again: the room is a lobby once more with the same people in the same seats, each with their deck, and not one thing of the old game is left -- neither on the room nor on a seat, whatever a seat may hold', () => {
  const { cs, room } = played61(['Ann', 'Bob', 'Cleo'], { over: true }), salt = room.escrowSalt, toks = room.players.map(p => p.token).join(), decks = JSON.stringify(room.players.map(p => [p.game.deckName, p.game.deckLib, p.game.deckCrypt])); eq(room.players.filter(p => !p.out).length, 1); assert(room.players[1].zeroAt && room.players[1].outBy === 1 && room.players[2].vpLast === 1, 'set up: a seat that has gone through it'); assert(room.endAt > 0 && room.ledger.length > 0 && room.tally && room.matchEnd);
  const w = conn57('10.57.9.60'); VERB(w, { t:'join', room:'R57', name:'Wanda', pass:'pw', spect:true }); cs.concat(w).forEach(c => { c.sock.msgs.length = 0; }); VERB(cs[0], { t:'again' });
  const fresh = room57(['Ann', 'Bob', 'Cleo'], 'pw'); fresh.cs.forEach((c, i) => { VERB(c, { t:'deck', name:'D', library: [{ name:'L', qty: 60 }], crypt: [{ name:'C', qty: 12 }] }); VERB(c, { t:'seat', seat: i + 1 }); });
  room.players.forEach((q, i) => { eq(KEYS61(q), KEYS61(fresh.room.players[i]), q.name + ' holds what a player in a lobby holds'); eq(q.game.lib.length + q.game.crypt.length, 0, 'no pile'); eq(q.seatPick, i + 1); }); eq(room.players.map(p => p.token).join(), toks); eq(JSON.stringify(room.players.map(p => [p.game.deckName, p.game.deckLib, p.game.deckCrypt])), decks);
  eq(KEYS61(room), KEYS61(Object.assign({}, fresh.room, { again: 1, watchers: 1 })), 'and the room what a lobby holds'); assert(room.escrowSalt && room.escrowSalt !== salt, 'no page and no sealed hand of the old table fits the new one'); eq(room.started, false); eq(room.watchers.map(x => x.name).join(), 'Wanda');
  for (const [i, c] of cs.entries()) { const j = LAST(c, 'joined'); eq([j.lobby, j.seat, j.turn, j.matchEnd, j.lib, j.crypt, j.handBlob, j.myPub, j.sinceStart, j.timeUp].join('/'), 'true/' + (i + 1) + '///0/0////', 'told as somebody who comes into a lobby'); eq(j.token, room.players[i].token); eq(j.again, true, 'and that this server knows the verb'); eq(j.escrowSalt, room.escrowSalt); eq(j.players.map(p => p.name + p.vp + p.out).join(), 'Ann0false,Bob0false,Cleo0false');
    const l = LAST(c, 'lobby'); eq(l.players.map(p => p.name + p.seat + p.deck).join(), 'Ann1true,Bob2true,Cleo3true'); eq(l.again.by, 'Ann'); assert(/^Ann takes the table back to the lobby for another game\./.test(TEXT(c, 'sys')), TEXT(c, 'sys')); assert(!/Secret|AAAA/.test(JSON.stringify(c.sock.msgs)), 'nothing of a hand or a board in it'); }
  eq([LAST(w, 'joined').lobby, LAST(w, 'joined').spect, LAST(w, 'joined').again].join(), 'true,true,true', 'who watches stays'); eq(LAST(w, 'lobby').again.by, 'Ann'); eq(LAST(fresh.cs[1], 'lobby').again, undefined, 'a first lobby comes after nothing'); S.rooms.clear();
});
test('srv-2.7.3 again: the host or a referee, and nobody else; a game that is under way goes only when the host has said that it may; a table in its lobby stays there; and a server that is about to close begins no new games', () => {
  let { cs, room } = played61(['Ann', 'Bob', 'Cleo']); const no = (c, o, re) => { c.sock.msgs.length = 0; VERB(c, Object.assign({ t:'again' }, o)); eq(room.started, true); assert(re.test(TEXT(c, 'err')), TEXT(c, 'err')); return LAST(c, 'err'); }; no(cs[1], { end: true }, /Only the host/);
  eq(no(cs[0], {}, /not over yet/).code, 'gameOn', 'the page asks'); no(cs[0], { end: 'yes' }, /not over yet/); S._maint = { until: Date.now() + 3600000, msg: 'Update tonight.' }; no(cs[0], { end: true }, /^Update tonight\./); S._maint = null; const w = conn57('10.57.9.61'); VERB(w, { t:'join', room:'R57', name:'Wanda', pass:'pw', spect:true }); no(w, { end: true }, /only chat/);
  VERB(cs[0], { t:'again', end: true }); eq(room.started, false); VERB(cs[0], { t:'again', end: true }); assert(/in the lobby already/.test(TEXT(cs[0], 'err')));
  const r = conn57('10.57.9.62'); VERB(r, { t:'create', room:'Ref', name:'Ann', lobby:true, refPass:'rr' }); const b = conn57('10.57.9.63'); VERB(b, { t:'join', room:'Ref', name:'Bob' }); DEAL57([r, b]); const ref = conn57('10.57.9.64'); VERB(ref, { t:'join', room:'Ref', name:'Ruth', spect:true, refPass:'rr' }); assert(LAST(ref, 'joined').ref, TEXT(ref, 'err')); VERB(ref, { t:'again', end: true });
  eq(S.rooms.get('Ref').started, false); assert(/Ruth/.test(LAST(b, 'lobby').again.by), LAST(b, 'lobby').again.by); assert(/Ruth/.test(TEXT(b, 'sys')));
  const one = room57(['Ann'], 'pw'), v = conn57('10.57.9.66'); VERB(v, { t:'join', room:'R57', name:'Vic', pass:'pw' }); VERB(v, { t:'leave' }); eq(one.room.endAt || 0, 0, 'who is alone in a lobby has not won anything'); DEAL57(one.cs); VERB(one.cs[0], { t:'again' }); eq(LAST(one.cs[0], 'err').code, 'gameOn', 'nor is a table that somebody plays alone over because of that'); eq(one.room.started, true); S.rooms.clear();
});
test('srv-2.7.3 again: who is away keeps their seat as in any lobby and comes back to it by the token or by name; an open seat goes; the bots, the watchers and every setting stay; and a match that somebody saved can still be loaded', () => {
  S.saves.clear(); const { cs, room } = room57(['Ann', 'Bob', 'Cleo', 'Dan'], 'pw'); room.players[2].bot = true; Object.assign(room, { matchMins: 90, tournLock: true, tableSetup: true, boardMode: 'classic', tableLayout: 'large', reactSecs: 9, specChat: false }); VERB(cs[0], { t:'botcfg', tempo:'adaptive', waitSecs: 4 }); VERB(cs[0], { t:'setHelperPolicy', policy:{ allowLocal:false, tournament:false, settings:{ guide:true } } }); VERB(cs[0], { t:'mute', name:'Bob', on:true });
  const set = () => JSON.stringify([room.matchMins, room.tournLock, room.tableSetup, room.boardMode, room.tableLayout, room.reactSecs, room.chat, room.specChat, room.botcfg, room.helperPolicy, room.passHash, room.hasPass, room.hostToken, room.players.map(p => [p.name, !!p.bot, !!p.muted])]); DEAL57(cs); cs.forEach((c, i) => VERB(c, { t:'board', pub: PUB57(20, 53, 12) })); VERB(cs[0], { t:'saveMatch', name:'kept' }); assert(LAST(cs[0], 'matchSaved'), TEXT(cs[0], 'err'));
  VERB(cs[3], { t:'leave' }); eq(room.players[3].vacant, true); const tok = room.players[1].token, before = set(); S.drop(cs[1]); cs[1].closed = true; VERB(cs[0], { t:'again', end:true });
  eq(room.players.map(p => p.name + p.seatPick + (p.sock ? '' : ' away')).join(), 'Ann1,Bob2 away,Cleo3', 'Dan left: that seat was only waiting for somebody'); eq(set(), before.replace(',["Dan",false,false]', ''), 'every setting'); eq(LAST(cs[0], 'lobby').players.map(p => p.name + (p.online ? '' : ' away') + (p.bot ? ' bot' : '')).join(), 'Ann,Bob away,Cleo bot'); eq(LAST(cs[2], 'botcfg').tempo, 'adaptive');
  VERB(cs[0], { t:'start' }); assert(/must be connected/.test(TEXT(cs[0], 'err')), 'the host waits, or sends them away'); const b = conn57('10.57.9.70'); VERB(b, { t:'join', room:'R57', token: tok }); eq([LAST(b, 'joined').lobby, LAST(b, 'joined').seat, LAST(b, 'joined').handBlob, LAST(b, 'joined').myPub].join('/'), 'true/2//'); eq(LAST(b, 'lobby').again.by, 'Ann');
  VERB(cs[0], { t:'start' }); eq(room.started, true, TEXT(cs[0], 'err')); assert(room.matchEnd > Date.now() + 80 * 60000, 'the new game has the whole time'); VERB(cs[0], { t:'again', end:true }); VERB(cs[0], { t:'loadMatch', name:'kept' }); eq(room.started, true, TEXT(cs[0], 'err')); eq(room.players.length, 4, 'the match as it was saved'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.7.3 again: a word of the old game that comes late does nothing in the lobby -- no board, no hand, no point, no oust -- while a deck, a seat and a chat line do; and in the next game all of them count', () => {
  const { cs, room } = played61(['Ann', 'Bob', 'Cleo'], { over: true }); VERB(cs[0], { t:'again' }); const p = room.players[1], was = KEYS61(p); cs.forEach(c => { c.sock.msgs.length = 0; });
  const late = [{ t:'board', pub: PUB57(3, 50, 8, { deckName:'Secret' }) }, { t:'handEscrow', blob:'AAAA9' }, { t:'bounty', pool: 0 }, { t:'unoust' }, { t:'vp', d: 1 }, { t:'pass' }, { t:'tally', mode:'block', a: 1 }, { t:'decide' }, { t:'fx', kind:'lock', cid:'x' }, { t:'draw' }, { t:'drawCrypt' }, { t:'redeal' }, { t:'pileReturn', name:'Secret', kind:'lib' }, { t:'pileBulk', lib:['Secret'], crypt:[] }, { t:'browse', pile:'library' }, { t:'pileTop', pile:'library' }, { t:'pileTake', pile:'library', name:'Secret' }, { t:'shufPile', pile:'library' }, { t:'reveal', pile:'library', n: 3 }, { t:'revealHand', to: 1, cards:[{ name:'Secret' }] }, { t:'give', to: 1, name:'Secret', kind:'library' }, { t:'openHand', to: 1, cards:[{ name:'Secret' }] }, { t:'edgeTake' }, { t:'edgePass', toSeat: 1 }, { t:'ctrl', seat: 1, cid:'x', act:'lock' }, { t:'recall', seat: 1, cid:'x' }, { t:'recalled', seat: 1, cid:'x', ok: true, name:'Secret' }];
  late.forEach(m => VERB(cs[1], m)); eq(KEYS61(p), was); eq(p.game.lib.length + p.game.crypt.length, 0); eq([room.turnSeat, room.tally, room.ledger.length].join('/'), '//0'); assert(cs.every(c => !c.sock.msgs.length), 'and nobody hears of it: ' + JSON.stringify(cs.map(c => c.sock.msgs)));
  VERB(cs[1], { t:'chat', msg:'Another one!' }); assert(cs.every(c => LAST(c, 'chat')), 'talk goes on'); VERB(cs[2], { t:'deck', name:'New one', library: [{ name:'N', qty: 60 }], crypt: [{ name:'M', qty: 12 }] }); eq(room.players[2].game.deckName, 'New one'); eq(LAST(cs[2], 'deckok').deckName, 'New one'); eq(LAST(cs[2], 'dealt'), undefined); VERB(cs[0], { t:'leave' }); eq(room.players.map(q => q.name).join(), 'Bob,Cleo'); eq(room.players.every(q => q.seatPick <= 2 || !q.seatPick), true);
  VERB(cs[1], { t:'seat', seat: 2 }); VERB(cs[2], { t:'seat', seat: 1 }); VERB(cs[1], { t:'start' }); eq(room.started, true, TEXT(cs[1], 'err')); eq(room.players.map(q => q.name).join(), 'Cleo,Bob', 'other seats than before'); eq(room.players.map(q => q.game.lib.length + '/' + q.game.crypt.length).join(), '53/8,53/8', 'whole decks, dealt again'); eq(LAST(cs[2], 'dealt').hand.join(), 'N,N,N,N,N,N,N'); late.slice(0, 2).forEach(m => VERB(cs[1], m)); eq(p.pub.pool, 3); eq(p.handBlob, 'AAAA9'); eq(room.turnSeat, 1);
  const first = room57(['Ann', 'Bob'], 'pw'); VERB(first.cs[0], { t:'draw' }); assert(TEXT(first.cs[0], 'err'), 'a lobby that no game has gone before answers as ever'); S.rooms.clear();
});
test('srv-2.7.3 the results: the roster says by whom and in which round somebody was ousted, and who gave up; taken back it says nothing; the page hears how long the game has gone on and since when it is over, as spans; and all of it holds over a restart and in a saved match', () => {
  S.saves.clear(); const { cs, room } = room57(['Ann', 'Bob', 'Cleo', 'Dan'], 'pw'); DEAL57(cs); const board = (rn, pools) => { room.rn = rn; cs.forEach((c, i) => VERB(c, { t:'board', pub: PUB57(pools[i], 53, 8, { rn }) })); }, says = () => LAST(cs[0], 'roster').players.map(p => p.out ? p.outBy + 'r' + p.outRn + (p.outLeft ? ' left' : '') : [p.outBy, p.outRn, p.outLeft].every(x => x === undefined) ? '-' : 'stale').join(), back = c => { const j = conn57('10.57.9.' + (80 + (++back.n))); VERB(j, { t:'join', room:'R57', token: c }); return LAST(j, 'joined'); }; back.n = 0;
  room.startedAt -= 3600000; board(3, [20, 0, 9, 20]); VERB(cs[1], { t:'bounty', pool: 0 }); eq(says(), '-,1r3,-,-'); later(room); room.rn = 5; VERB(cs[2], { t:'board', pub: PUB57(9, 53, 8, { rn: 7 }) }); VERB(cs[2], { t:'bounty', pool: 9 }); eq(says(), '-,1r3,1r5 left,-', 'gave up with nine pool; the round that the table is in, whatever a board says (srv-2.7.6)'); eq(room.endAt, 0, 'two are left'); later(room);
  VERB(cs[0], { t:'hostUnoust', seat: 2 }); eq(says(), '-,-,1r5 left,-'); VERB(cs[0], { t:'hostOust', seat: 2 }); eq(says(), '-,1r5,1r5 left,-', 'and this time in the fifth'); later(room); let j = back(room.players[3].token); eq(j.sinceEnd, undefined); assert(j.sinceStart >= 3600000 && j.sinceStart < 3660000, 'an hour: ' + j.sinceStart);
  VERB(cs[0], { t:'hostOust', seat: 4 }); assert(room.endAt, 'one is left'); room.endAt -= 60000; j = back(room.players[3].token); assert(j.sinceEnd >= 60000 && j.sinceEnd < 61000 && !j.timeUp, JSON.stringify([j.sinceEnd, j.timeUp])); const t0 = room.endAt -= 1000; VERB(cs[0], { t:'hostSetPool', seat: 1, val: 7 }); VERB(cs[0], { t:'mute', name:'Bob', on: true }); eq(room.endAt, t0, 'it ended then, whatever is corrected afterwards'); VERB(cs[0], { t:'hostUnoust', seat: 4 }); eq(room.endAt, 0, 'and it goes on when somebody returns');
  VERB(cs[0], { t:'hostSetClock', plusMins: -600 }); VERB(cs[0], { t:'hostSetClock', plusMins: 30 }); eq([room.timeCalled, room.endAt].join(), 'false,0', 'more time: it goes on'); VERB(cs[0], { t:'hostSetClock', plusMins: -600 }); assert(LAST(cs[0], 'timeup') && room.timeCalled && room.endAt, JSON.stringify([!!LAST(cs[0], 'timeup'), room.timeCalled, room.endAt])); j = back(room.players[3].token); eq(j.timeUp, true); const w = conn57('10.57.9.99'); VERB(w, { t:'join', room:'R57', name:'Wanda', pass:'pw', spect:true }); const jw = LAST(w, 'joined'); eq(jw.timeUp, true, 'who watches hears it too'); assert(jw.sinceStart >= 3600000 && jw.sinceEnd >= 0 && jw.sinceEnd < 5000); VERB(cs[0], { t:'hostSetClock', off: true }); eq([room.timeCalled, room.endAt, room.matchEnd, LAST(cs[0], 'clock').matchEnd].join('/'), 'false/0//', 'the host lets it go on'); assert(/lets the game go on/.test(TEXT(cs[0], 'sys')), TEXT(cs[0], 'sys')); eq(back(room.players[3].token).timeUp, undefined); VERB(cs[1], { t:'hostSetClock', off: true }); assert(/Only the host/.test(TEXT(cs[1], 'err')));
  VERB(cs[0], { t:'hostSetClock', plusMins: -600 }); room.endAt -= 5000; const r2 = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))), g = (r, i, k) => r.players[i][k]; eq([g(r2, 1, 'outBy'), g(r2, 1, 'outRn'), !!g(r2, 1, 'outLeft'), g(r2, 2, 'outLeft'), r2.startedAt === room.startedAt, r2.endAt === room.endAt, r2.timeCalled].join(), '1,5,false,true,true,true,true', 'over a restart');
  VERB(cs[0], { t:'saveMatch', name:'over', overwrite:true }); const kept = S.saves.get('over'), span = room.endAt - room.startedAt; eq(kept.played, span, 'a saved match knows how long it has been played'); eq(room.timeCalled, true); VERB(cs[0], { t:'again' }); eq(room.timeCalled, false, 'the time that was called was the old game\'s'); VERB(cs[0], { t:'loadMatch', name:'over' }); eq(room.started, true, TEXT(cs[0], 'err')); eq(says(), '-,1r5,1r5 left,-'); assert(Math.abs((room.endAt - room.startedAt) - span) < 50, 'and goes on counting from there'); delete S.saves.get('over').played; VERB(cs[0], { t:'again' }); VERB(cs[0], { t:'loadMatch', name:'over' }); eq(room.startedAt, 0, 'a save from an older server does not say'); eq(back(room.players[3].token).sinceStart, undefined);
  const late = room57(['Ann', 'Bob'], 'pw'); late.room.matchMins = 90; late.room.timeCalled = true; VERB(late.cs[0], { t:'mute', name:'Bob', on: true }); eq(late.room.endAt || 0, 0, 'a lobby has not ended'); DEAL57(late.cs); eq(late.room.timeCalled, false, 'a clock that ran out while the table waited in its lobby is not the game\'s: its own time is called when it is up'); assert(late.room.matchEnd > Date.now() + 80 * 60000); S.saves.clear(); S.rooms.clear();
});
test('srv-2.7.3 a lobby that comes after a game is one over a restart too: late words are still not heard, and it says by whom', () => {
  const { cs, room } = played61(['Ann', 'Bob', 'Cleo'], { over: true }); VERB(cs[0], { t:'again' }); const r = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set('R57', r); eq(r.started, false); eq(r.players.map(p => p.name + p.seatPick).join(), 'Ann1,Bob2,Cleo3'); const c = conn57('10.57.9.95'); VERB(c, { t:'join', room:'R57', token: r.players[1].token }); eq(LAST(c, 'lobby').again.by, 'Ann'); VERB(c, { t:'board', pub: PUB57(3, 50, 8) }); eq(r.players[1].pub || null, null);
  VERB(c, { t:'handEscrow', blob:'AAAA' }); eq(r.players[1].handBlob || null, null); S.rooms.clear();
});
/* --- Q11: a deal that never arrived, and a long name --- */
test('srv-2.7.3 a deal that went out on a dead line: whoever comes back to that seat is dealt anew, also where the decks are locked (every room of a current client), and the table is told; not whoever got the cards, nor a seat that has laid or sealed anything in this game', () => {
  const LOCK = 'Decks are locked for this match (tournament lock).', ask = c => { c.sock.msgs.length = 0; VERB(c, { t:'redeal' }); return LAST(c, 'dealt') ? 'dealt' : TEXT(c, 'err'); }, back = (room, i, n) => { const c = conn57('10.57.9.' + n); VERB(c, { t:'join', room:'R57', token: room.players[i].token }); assert(LAST(c, 'joined'), TEXT(c, 'err')); return c; };
  let { cs, room } = room57(['Ann', 'Bob', 'Cleo'], 'pw'); room.tournLock = true; DEAL57(cs); eq(ask(cs[1]), LOCK, 'the cards came on this very line'); const b = back(room, 1, 101); eq([LAST(b, 'joined').myPub, LAST(b, 'joined').handBlob, LAST(b, 'joined').lib].join('/'), '//53'); cs[0].sock.msgs.length = 0; eq(ask(b), 'dealt', 'nobody has ever seen those'); const d = LAST(b, 'dealt'), g = room.players[1].game;
  eq([d.hand.length, d.unc.length, d.lib, d.crypt].join(), '7,4,53,8'); eq(new Set(d.hand.concat(g.lib)).size, 60, 'the whole library, no card of it lost'); eq(new Set(d.unc.concat(g.crypt)).size, 12); eq(TEXT(cs[0], 'sys'), 'Bob is dealt a new hand: the first one never reached their page.', 'the others hear it'); eq(TEXT(b, 'sys'), TEXT(cs[0], 'sys')); assert(!cs[0].sock.msgs.some(m => m.t === 'dealt')); eq(ask(b), LOCK, 'once');
  const dan = conn57('10.57.9.115'); VERB(dan, { t:'join', room:'R57', name:'Dan', pass:'pw' }); eq(ask(dan), LOCK, 'who comes in without a deck was never dealt anything'); VERB(dan, { t:'leave' });
  VERB(cs[2], { t:'board', pub: PUB57(30, 53, 8) }); eq(ask(back(room, 2, 102)), LOCK, 'a board was laid: that hand was seen'); VERB(cs[0], { t:'handEscrow', blob:'AAAA' }); eq(ask(back(room, 0, 103)), LOCK, 'or sealed'); const h = back(room, 0, 104); VERB(h, { t:'again', end:true }); eq(room.started, false); const c2 = [1, 2].map(i => back(room, i, 105 + i)); VERB(h, { t:'start' }); eq(room.started, true, TEXT(h, 'err')); eq(ask(back(room, 2, 108)), 'dealt', 'the board of the last game does not count in the next one'); eq(ask(c2[0]), LOCK);
  const r = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set('R57', r); eq(ask(back(r, 1, 109)), 'dealt', 'the server was started again before he was back'); eq(ask(back(Object.assign(r, { tournLock: false }), 1, 110)), 'dealt'); const one = room57(['Ann', 'Bob'], 'pw'); DEAL57(one.cs); one.cs.forEach(c => { c.sock.msgs.length = 0; }); eq(ask(one.cs[1]), 'dealt', 'without the lock a new deal is anybody\u2019s own'); eq(TEXT(one.cs[0], 'sys'), '', 'and nothing was lost'); S.rooms.clear();
});
test('srv-2.7.3 again: a referee with a long name takes the table back, and the lobby says the same name after a restart', () => {
  S.rooms.clear(); const r = conn57('10.57.9.111'); VERB(r, { t:'create', room:'R57', name:'Ann', lobby:true, refPass:'rr' }); const b = conn57('10.57.9.112'); VERB(b, { t:'join', room:'R57', name:'Bob' }); DEAL57([r, b]); const ref = conn57('10.57.9.113'); VERB(ref, { t:'join', room:'R57', name:'Bartholomew-van-der-Bergh', spect:true, refPass:'rr' }); assert(LAST(ref, 'joined').ref, TEXT(ref, 'err')); VERB(ref, { t:'again', end:true }); const by = '\u2696 Bartholomew-van-der-Berg'; eq(LAST(b, 'lobby').again.by, by);
  const room = S.rooms.get('R57'), again = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); S.rooms.set('R57', again); const c = conn57('10.57.9.114'); VERB(c, { t:'join', room:'R57', token: again.players[1].token }); eq(LAST(c, 'lobby').again.by, by); S.rooms.clear();
});
test('srv-2.7.3 tally: a number that cannot be read changes nothing at the table, and nobody is told of it; the next one that can be read counts as the beginning of the action', () => {
  S.rooms.clear(); const cs = ['Ann', 'Bob'].map((name, i) => { const c = conn57('10.57.9.' + (120 + i)); VERB(c, { t: i ? 'join' : 'create', room:'R57', name, lobby:true }); return c; }); DEAL57(cs); const room = S.rooms.get('R57'); room.actAt = 0;
  for(const k of ['a', 'b', 'ph', 'rd']) for(const mode of ['block', 'vote']){ const n = cs[1].sock.msgs.length, m = { t:'tally', mode, a:1, b:0, ph:0, rd:1 }; m[k] = { toString:null }; try{ VERB(cs[0], m); }catch(e){ /* the server's own net is around handle() */ } eq([room.actAt, room.tally, cs[1].sock.msgs.length - n].join(), '0,,0', k + ' in a ' + mode); }
  VERB(cs[0], { t:'tally', mode:'block', a:1, b:0, ph:0, rd:1 }); assert(room.actAt > 0); eq(room.tally.a, 1); S.rooms.clear();
});
/* ===== /PACKAGE "first" ===== */

test('srv-2.6.59 when the host leaves, the table is told who is host now, after the line that they left; not when somebody else leaves, nor when only bots are left', () => {
  let { cs } = room57(['Ann', 'Bob', 'Cy'], 'pw'); const sys = c => c.sock.msgs.filter(m => m.t === 'sys').map(m => m.msg); cs[1].sock.msgs.length = 0; VERB(cs[2], { t:'leave' }); eq(sys(cs[1]).join(' | '), 'Cy left the lobby.'); VERB(cs[0], { t:'leave' }); eq(sys(cs[1]).slice(1).join(' | '), 'Ann left the lobby. | Bob is the host now.'); S.rooms.clear();
  ({ cs } = room57(['Ann', 'Bob', 'Cy'], 'pw')); DEAL57(cs); cs[1].sock.msgs.length = 0; VERB(cs[0], { t:'leave' }); assert(/^Ann left the table .*\| Bob is the host now\.$/.test(sys(cs[1]).join(' | ')), sys(cs[1]).join(' | ')); S.rooms.clear();
  const src = require('fs').readFileSync(SRV, 'utf8'); assert(/if\(!nh\.bot\) nowHost = nh\.name;/.test(src), 'a bot holds a table in name only');
});

/* === srv-2.7.2 (package "table", the second look): an open seat's pool === */
test('srv-2.7.2 hostSetPool: the pool of an open seat is written into the board that the table sees (it was refused: "No such player.", and nobody could take a bleed off): everybody is sent it, it is remembered for whoever takes the seat over, clamped as before, in the ledger, and the host\'s alone', () => {
  const t = oustTable(4), { room, cs } = t, q = room.players[1], errs = c => c.sock.msgs.filter(x => x.t === 'err').map(x => x.msg).join('|'), boards = c => c.sock.msgs.filter(x => x.t === 'board').map(x => [x.seat, x.who, x.pub.pool].join('/')).join(), set = (c, seat, val) => { cs.forEach(k => { k.sock.msgs.length = 0; }); VERB(c, { t:'hostSetPool', seat, val }); };
  VERB(cs[1], { t:'board', pub: PUB57(30, 70, 8, { cards: [{ id:'c1', name:'Hidden Vamp', kind:'crypt', zone:'uncontrolled', faceDown:true }] }) }); VERB(cs[1], { t:'leave' }); eq(!!q.vacant, true, 'set up: an open seat');
  set(cs[2], 2, 5); assert(/Only the host/.test(errs(cs[2]))); eq(q.pub.pool, 30); set(cs[0], 2, 29); eq(errs(cs[0]), ''); [0, 2, 3].forEach(i => eq(boards(cs[i]), '2/P2/29', 'P' + (i + 1) + ' is sent the board')); eq([q.pub.pool, q.pubOwn.pool].join(), '29,29', 'and the server remembers it'); assert(/pool to 29/.test(TEXT(cs[3], 'sys'))); assert(room.ledger.some(x => x.seat === 2 && /pool 30 . 29/.test(x.line)), 'the ledger has it');
  assert(!JSON.stringify(cs[3].sock.msgs).includes('Hidden Vamp'), 'no name of a card that lies face down'); eq(q.pub.cards.length, 1, 'the rest of the board is as it was'); set(cs[0], 2, 5000); eq(q.pub.pool, 999); set(cs[0], 2, -4); eq(q.pub.pool, 0); assert(q.zeroAt > 0, 'out of pool since now'); set(cs[0], 2, 7); eq(q.zeroAt, 0);
  const w = conn57('10.61.0.9'); VERB(w, { t:'join', room:'OU', pass:'', name:'Eve', spect:true }); VERB(cs[0], { t:'promote', name:'Eve', seat: 2 }); eq(LAST(w, 'took').pub.pool, 7, 'whoever takes the seat over has that much'); set(cs[0], 2, 6); eq([LAST(w, 'forceSetPool').val, boards(cs[3]), q.pub.pool].join('|'), '6||7', 'and from then on their own page sets it'); set(cs[0], 9, 3); assert(/No such player/.test(errs(cs[0])));
  const u = oustTable(3); VERB(u.cs[1], { t:'leave' }); VERB(u.cs[0], { t:'hostSetPool', seat: 2, val: 9 }); assert(/No such player/.test(errs(u.cs[0])), 'nothing was ever laid at that seat'); S.rooms.clear();
});

/* ==================== wire, srv-2.7.6: a message takes effect once ==================== (between real pages: test-loopback.js) */
const V59 = files => { const V = loadServer(SRV, { files }); ['SIGINT', 'SIGTERM', 'uncaughtException', 'unhandledRejection'].forEach(e => process.removeAllListeners(e)); return V; };
/* A table on a server V: pages that number, or not (plain). say(k, o): seat k asks for something, numbered as a page numbers it. */
function wired(V, names, o) {
  o = o || {}; V.rooms.clear(); if (V.HASH) V.HASH.max = 0; /* no pause between two passwords, where the server has one */ const net = ++_stN, cs = names.map((n, k) => { const c = { ip: '10.59.' + net + '.' + (k + 1), sock: recSock(), rate: [], q: 0, last: Date.now() }; if (V.conns) V.conns.add(c); return c; }), ask = (c, m) => V.handle(c, JSON.stringify(m)), last = (c, t) => c.sock.msgs.filter(m => m.t === t).pop();
  const say = (k, m) => ask(cs[k], Object.assign({}, m, { q: ++cs[k].q })), back = (k, m) => ask(cs[k], Object.assign({ t:'back', seq:'page' + k + 'x' + net }, m)); names.forEach((n, k) => { ask(cs[k], Object.assign(k ? { t:'join' } : { t:'create', lobby: true }, { room:'W', name: n, pass:'pw', num: o.plain || (o.old || []).includes(k) ? undefined : 1, v:'2.7.8', bot: (o.bots || []).includes(k) || undefined })); if (!o.plain && !(o.old || []).includes(k)) back(k); });
  if (!o.lobby) { cs.forEach((c, i) => { say(i, { t:'deck', name:'D', library: Array.from({ length: 60 }, (_, k) => ({ name:'L' + k, qty: 1 })), crypt: Array.from({ length: 12 }, (_, k) => ({ name:'C' + k, qty: 1 })) }); say(i, { t:'seat', seat: i + 1 }); }); say(0, { t:'start' }); if (!V.rooms.get('W').started) throw new Error('not started: ' + JSON.stringify(last(cs[0], 'err'))); }
  return { V, cs, ask, last, say, back, room: V.rooms.get('W'), got: (k, t) => cs[k].sock.msgs.filter(m => m.t === t) };
}
const board59 = (pool, more) => Object.assign({ pool, counts: { hand: 7, library: 53, crypt: 8 }, cards: [{ id:'a1', name:'Somebody', kind:'crypt', zone:'ready', blood: 2 }] }, more);
test('srv-2.7.6 the journal: after every request, by every verb there is, the last snapshot and the lines after it are the table as it stands', () => {
  const tidy = o => JSON.stringify(o, (k, v) => k === 'pop' || v === null || v === false || v === 0 || (Array.isArray(v) && !v.length) ? undefined : v);
  const SAY = { log: [{ html:'does something' }], chat: [{ msg:'hello' }], say: [{ i: 1 }], roll: [{ sides: 6 }], tool: [{ kind:'coin' }, { kind:'die', n: 20 }, { kind:'seating' }], tally: [{ mode:'vote', a: 2, b: 1 }, { mode: null }, { mode:'combat', a: 1, b: 1, res: 1 }], logTo: [{ toSeat: 2, html:'psst' }], pileTop: [{ action:'discard', n: 2 }], pileReturn: [{ id:'z9', name:'L99', kind:'lib', pos:'top' }], shufPile: [{ pile:'library' }], reveal: [{ pile:'library', n: 3 }],
    pileBulk: [{ lib: ['X'], crypt: ['Y'], ids: ['i1', 'i2'], shuffle: true }], pileTake: [{ pile:'library', name:'L0' }], give: [{ seat: 2, gid:'g1', cid:'a1', card: { name:'Somebody', kind:'crypt' }, name:'Somebody', kind:'crypt' }, { seat: 9, gid:'g2' }], recall: [{ seat: 2, cid:'g1', dest:'ash' }], recalled: [{ seat: 2, cid:'g1', ok: true, name:'Somebody', kind:'crypt' }, { seat: 2, cid:'g1', ok: false }], ctrl: [{ seat: 2, cid:'g1', act:'blood+' }], board: [{ pub: board59(12, { edge: true }), blob:'AAAA', heard: 5, asked: 9 }], handEscrow: [{ blob:'BBBB', heard: 6, asked: 11 }, { blob: null }],
    edgeTake: [{}], edgePass: [{ toSeat: 2 }], bounty: [{ pool: 0 }], vp: [{ seat: 1, d: 1 }], hostSetPool: [{ seat: 2, val: 9 }], hostOust: [{ seat: 2 }], hostSetClock: [{ mins: 30 }, { off: true }], mute: [{ name:'Bob', on: true }], kick: [{ name:'Bob' }], demote: [{ name:'Bob', seat: 2 }], saveMatch: [{ name:'x' }], openHand: [{ to:'all', cards: [{ name:'L1' }] }, { to: 2, revoke: true }], revealHand: [{ to:'all', cards: [{ name:'L1' }] }, { to: 2, cards: [{ name:'L1' }] }], botcfg: [{ tempo:'slow' }], setHelperPolicy: [{ policy: { allowLocal: false, settings: {} } }] };
  const files = {}, V = V59(files), T = wired(V, ['Ann', 'Bob', 'Cid']), bad = []; let n = 0; for (const verb of Object.keys(V.GAME_HANDLERS)) for (const m of (SAY[verb] || []).concat({})) {
    if (!V.rooms.get('W') || !V.rooms.get('W').started || T.cs.some(c => !c.player) || V.rooms.get('W').players.some(p => p.out || p.vacant)) Object.assign(T, wired(V, ['Ann', 'Bob', 'Cid'])); V.snapshot(true); T.say(0, { t:'draw' }); T.say(0, Object.assign({ t: verb }, m)); n++; const W = V59(Object.assign({}, files)), a = V.rooms.get('W'), b = W.rooms.get('W'), x = a ? tidy(V.roomSnap(a)) : 'no table', y = b ? tidy(W.roomSnap(b)) : 'no table'; if (x !== y) { let i = 0; while (x[i] === y[i]) i++; bad.push(verb + ' ' + JSON.stringify(m).slice(0, 60) + ': ' + x.slice(Math.max(0, i - 40), i + 60) + ' <> ' + y.slice(Math.max(0, i - 40), i + 60)); } }
  eq(bad.join('\n       '), '', n + ' requests'); assert(n > 90, 'set up: ' + n); eq(Object.keys(V.J_LIGHT).filter(v => !V.GAME_HANDLERS[v]).join(), '', 'and no verb is named there that is not one');
});
test('srv-2.7.6 the journal: a small thing that a verb changes besides is written too, whatever verb and whatever thing; and a word that is no verb writes nothing wrong', () => {
  const files = {}, V = V59(files), T = wired(V, ['Ann', 'Bob']), tidy = o => JSON.stringify(o, (k, v) => k === 'pop' || v === null || v === false || v === 0 || (Array.isArray(v) && !v.length) ? undefined : v), same = what => { const W = V59(Object.assign({}, files)); eq(tidy(W.roomSnap(W.rooms.get('W'))), tidy(V.roomSnap(V.rooms.get('W'))), what); return W.rooms.get('W'); };
  const chat = V.GAME_HANDLERS.chat, does = f => { V.GAME_HANDLERS.chat = (c, room, p, m) => { f(room, p); chat(c, room, p, m); }; T.say(0, { t:'chat', msg:'x' }); }; V.snapshot(true);
  does((room, p) => { room.matchMins = 55; room.timeCalled = true; room.players[1].vp = 2; p.muted = true; }); let R = same('a number, a yes and a no'); eq([R.matchMins, R.timeCalled, R.players[1].vp, R.players[0].muted].join(), '55,true,2,true'); does((room, p) => { room.matchMins = undefined; p.muted = false; room.players[1].vp = 0; }); R = same('and back again'); eq([R.matchMins | 0, !!R.players[0].muted, R.players[1].vp].join(), '0,false,0');
  V.GAME_HANDLERS.chat = chat; const n = Object.values(files).join('').length; for (const t of ['toString', '__proto__', 'constructor', 'hasOwnProperty', 'valueOf', 7, null, {}, []]) T.say(0, { t }); same('no verb'); eq([...new Set(Object.values(files).join('').slice(n).split('\n').filter(Boolean).map(l => Object.keys(JSON.parse(l)).join()))].join(' | '), 'r,q', 'and nothing is written for it but that it was taken'); T.say(0, { t:'chat', msg:'after them' }); same('after them');
});
test('srv-2.7.6 what the turn has used rides the board: numbers within bounds and nothing else; what the hand still waits for stays in the seat\u2019s own copy, as plain text', () => {
  const T = wired(S, ['Ann', 'Bob']), deep = { name:'<b>Card</b>', when:'unlock', raw:'x'.repeat(900), n: 5, fn: { a: { b: { c: { d: 1 } } } }, list: Array(50).fill(1), 'bad key!': 1 }; deep.__proto__x = 1;
  T.say(0, { t:'board', pub: board59(20, { use: { used: [1, -3, 500], acts: ['2', 4, 1], max: 12, trifle: 1, bonus: 77, due: { oot: 3, tri: 5, oot2: -1, ev: 2, x: 9 }, aim: 1, owed: [deep, 'junk', null], hold: true, repl: 55, secret:'x' } }) });
  eq(JSON.stringify(T.last(T.cs[1], 'board').pub.use), '{"used":[1,0,99],"acts":[2,4,1],"max":12,"trifle":true,"bonus":9,"due":{"oot":3,"tri":1,"oot2":0,"tri2":0,"ev":1},"aim":true}', 'what the others get'); const own = T.room.players[0].pubOwn.use; eq([own.hold, own.repl, own.owed.length, own.owed[0].name, own.owed[0].raw.length, own.owed[0].list.length, own.owed[0].n, JSON.stringify(own.owed[0].fn)].join('|'), 'true|20|1|bCard/b|300|20|5|{"a":{"b":{}}}', 'the seat\u2019s own copy'); assert(!('bad key!' in own.owed[0]));
  for (const use of ['x', 7, [], {}, { used: [1, 2] }, { used:'123' }, null]) { T.say(0, { t:'board', pub: board59(20, { use }) }); eq(T.last(T.cs[1], 'board').pub.use, undefined, JSON.stringify(use)); }
});
test('srv-2.7.6 the answer to `back` takes a list of requests as they come: junk, words that are none of a seat\u2019s, a repeat and a flood do no harm, and it is no way round the rate limit; without a name for its count nothing numbered is taken', () => {
  const T = wired(S, ['Ann', 'Bob']), c = T.cs[0], tok = T.room.players[0].token, again = (m, num) => { const d = { ip: c.ip, sock: recSock(), rate: [], last: Date.now(), q: 0 }; T.cs[0] = d; S.conns.add(d); T.ask(d, { t:'join', room:'W', token: tok, num: num === undefined ? 1 : num }); if (m) T.ask(d, Object.assign({ t:'back' }, m)); return d; }, lib = () => T.room.players[0].game.lib.length, L0 = lib();
  let d = again({ seq:'firstpage', list: [null, 7, 'x', {}, { t: 5 }, { t:'nonsense', q: 1 }, { t:'join', room:'W', q: 2 }, { t:'back', list: [], q: 3 }, { t:'leave', q: 4 }, { t:'ping', q: 5 }, { t:'draw', q: 6 }, { t:'draw', q: 6 }, { t:'draw', q: 5 }, { t:'draw', q: 7, s:'__proto__' }, { t:'chat', q: 8 }] }); eq(lib(), L0 - 2, 'two draws: 6, and 7 (a name that is none is this page)'); eq(T.room.players[0].sock, d.sock, 'and it still sits there'); eq(T.last(d, 'said').ack, 0);
  T.ask(d, { t:'back', seq:'firstpage', list: [{ t:'draw', q: 9 }] }); eq(lib(), L0 - 2, 'a second one is no answer to anything'); d = again({ seq:'firstpage', list: [{ t:'draw', q: 7 }, { t:'draw', q: 9 }] }); eq(T.last(d, 'said').ack, 8, 'what this page has asked for is known on its next line'); eq(lib(), L0 - 3, 'and one of these is new');
  d = again({ list: [{ t:'draw', q: 1 }] }); eq(lib(), L0 - 3, 'no name, no count'); d = again({ seq:'UPPER case', list: [{ t:'draw', q: 1 }] }); eq(lib(), L0 - 3); d = again(null); T.ask(d, { t:'draw', q: 50 }); eq(lib(), L0 - 3, 'nothing is taken before `back`'); T.ask(d, { t:'draw' }); eq(lib(), L0 - 3); T.ask(d, { t:'back', seq:'otherpage' }); T.ask(d, { t:'draw', q: 1 }); eq(lib(), L0 - 4);
  d = again({ seq:'floodpage', list: Array.from({ length: 500 }, (_, i) => ({ t:'log', html:'n' + i, q: i + 1 })) }); eq(T.got(1, 'log').filter(m => /^n\d/.test(m.html)).length, 200, 'two hundred at most'); eq(d.rate.length, 40, 'which cost as much as forty messages'); d = again({ t:'back', seq:'oldpage', list: [{ t:'draw', q: 1 }] }, null); eq(lib(), L0 - 4, 'a page that does not number has no `back`'); T.ask(d, { t:'draw' }); eq(lib(), L0 - 5, 'and is served as ever'); S.rooms.clear();
});
test('srv-2.7.6 an id that is no word and a number that is none are read before anything is done, so no request stops half-way: a card put back, a whole hand, a give, a board, a way back', () => {
  const T = wired(S, ['Ann', 'Bob']), odd = [{ toString: 1, valueOf: 1 }], me = T.room.players[0], L = me.game.lib.length, went = () => JSON.stringify(me.kept.filter(e => e.m.t === 'gone').pop().m.cards); T.say(0, { t:'pileReturn', name:'L99', kind:'lib', pos:'top', id: odd }); eq(me.game.lib.length, L + 1); eq(went(), '[{"id":"","name":"L99","kind":"lib"}]');
  T.say(0, { t:'pileBulk', lib: ['A', '', 'B'], crypt: ['C'], ids: ['i1', 'i2', odd, 'i4'] }); eq(me.game.lib.length, L + 3); eq(went(), '[{"id":"i1","name":"A","kind":"lib"},{"id":"","name":"B","kind":"lib"},{"id":"i4","name":"C","kind":"crypt"}]', 'and each id stays with its own name'); T.say(0, { t:'give', seat: 2, gid:'g1', card: { name:'Somebody', kind:'crypt' }, cid: odd }); eq([T.got(1, 'given').length, T.got(0, 'gave').length, T.last(T.cs[0], 'gave').cid].join(), '1,1,', 'whoever gives is answered');
  T.say(0, { t:'board', pub: board59(20), heard: odd, asked: odd }); eq(T.last(T.cs[1], 'board').pub.pool, 20); eq(JSON.stringify(me.copyBy), JSON.stringify([me.seq, 0])); T.ask(T.cs[0], { t:'chat', msg:'no number', q: odd }); eq(T.got(1, 'chat').length, 0, 'a request with a number that is none is taken by nobody'); T.say(0, { t:'chat', msg:'and on it goes', s: odd }); eq(T.got(1, 'chat').length, 1); eq(T.got(0, 'err').length, 0);
  const d = { ip: T.cs[0].ip, sock: recSock(), rate: [], last: Date.now() }; S.conns.add(d); T.ask(d, { t:'join', room:'W', token: me.token, num: 1 }); T.ask(d, { t:'back', seq: odd, heard: odd, was: odd, q: odd, told: odd, log: { heard: 1, was: odd, q: odd }, list: [{ t:'chat', msg:'x', q: odd, ago: odd, h: odd, s: odd }, odd] }); eq(T.last(d, 'said').t, 'said', 'and comes back'); eq(me.wait, false); eq(d.sock.msgs.filter(m => m.t === 'err').length, 0); S.rooms.clear();
});
test('srv-2.7.6 a line that the seat has left is heard no more: a board, a hand, a card that is drawn, even a leave that was still on its way there changes nothing', () => {
  const T = wired(S, ['Ann', 'Bob']), old = T.cs[0], me = T.room.players[0], d = { ip: old.ip, sock: recSock(), rate: [], last: Date.now(), q: 0 }; S.conns.add(d); T.ask(d, { t:'join', room:'W', token: me.token, num: 1 }); T.ask(d, { t:'back', seq:'nextpage' }); T.ask(d, { t:'board', pub: board59(17), blob:'TkVX', heard: 2, asked: 1 }); assert(old.player === me && me.sock === d.sock, 'set up');
  const how = () => JSON.stringify([me.pub.pool, me.handBlob, me.copyBy, me.copyN, me.game.lib.length, T.room.players.length]), was = how(), n = T.got(1, 'board').length; for (const m of [{ t:'board', pub: board59(30), blob:'T0xE', heard: 9, asked: 9 }, { t:'handEscrow', blob:'T0xE' }, { t:'draw', q: 900 }, { t:'draw' }, { t:'log', html:'late', q: 901 }, { t:'leave' }]) { T.ask(old, m); eq(how(), was, m.t); }
  eq(me.sock, d.sock); eq(T.got(1, 'board').length, n, 'and the others are told nothing of it'); eq(T.got(1, 'log').length, 0); S.rooms.clear();
});
test('srv-2.7.6 the others are shown a seat as it is, though no board has come from it since: the Edge and its token, the pool, a card that was handed back, whoever is out; its own copy stays as it came', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid']), bob = T.room.players[1], edge = { edge: true, tokens: [{ type:'edge', x: 5, y: 6 }, { type:'pool', x: 1, y: 2 }], cards: [{ id:'b1', name:'Somebody', kind:'crypt', zone:'ready' }, { id:'b2', name:'Theirs', kind:'lib', zone:'ready', owner:'Ann' }, { id:'b3', name:'Lent', kind:'crypt', zone:'ready', controller:'Cid' }, { id:'b4', name:'Handed', kind:'lib', zone:'ready', owner:'Ann' }] }, now = () => { const L = T.room.said.map(e => e.n).concat(...T.room.players.map(q => (q.kept || []).map(e => e.n))); return Math.max(...L); }, seen = (k, s) => { const m = T.got(k, 'board').filter(x => x.seat === s).pop(); return m ? m.pub : {}; }, look = s => [0, 1, 2].filter(k => k !== s - 1).map(k => { const P = seen(k, s); return [P.edge ? 'E' : '-', P.pool, (P.tokens || []).map(t => t.type + t.x).join('+'), (P.cards || []).map(c => c.id + (c.zone === 'ready' ? '' : ':' + c.zone)).join('+')].join(' '); });
  T.say(1, { t:'board', pub: board59(20, edge), heard: now(), asked: 1 }); eq([...new Set(look(2))].join(' | '), 'E 20 edge5+pool1 b1+b2+b3+b4', 'set up'); const old = now(); T.say(0, { t:'edgeTake', bySeat: 1 }); eq([...new Set(look(2))].join(' | '), '- 20 pool1 b1+b2+b3+b4', 'taken');
  T.say(1, { t:'board', pub: board59(19, edge), heard: old, asked: 1 }); eq([...new Set(look(2))].join(' | '), '- 19 pool1 b1+b2+b3+b4', 'a board that was on its way when it was taken'); eq([bob.pubOwn.edge, bob.pub.edge, bob.copyN === old].join(), 'true,true,true', 'the copy of the seat is what its page has said');
  T.say(0, { t:'edgePass', toSeat: 2, pos: { x: 40, y: 50 } }); eq([...new Set(look(2))].join(' | '), 'E 19 pool1+edge40 b1+b2+b3+b4', 'and passed to it'); T.say(1, { t:'recalled', seat: 1, cid:'b4', ok: true, name:'Handed', kind:'lib' }); S.connClosed(T.cs[1]); eq([...new Set(look(2))].join(' | '), 'E 19 pool1+edge40 b1+b2+b3', 'its page has handed a card back, and is gone before its next board'); T.say(2, { t:'edgeTake', bySeat: 3 }); T.say(0, { t:'hostSetPool', seat: 2, val: 7 }); eq(look(2)[0], '- 7 pool1 b1+b2+b3', 'while its page is away'); T.say(2, { t:'hostOust', seat: 2 }); eq(look(2)[0], '- 7 pool1 b1+b2+b3', 'a word that is none of theirs'); T.say(0, { t:'hostOust', seat: 2 }); eq(look(2)[0], '- 0 pool1 b2:ash+b3', 'out: what is Ann\u2019s goes to her ash heap, what was lent stays');
  const late = { ip:'10.59.9.9', sock: recSock(), rate: [], last: Date.now() }; S.conns.add(late); T.ask(late, { t:'join', room:'W', name:'Eve', pass:'pw', spect: true, num: 1 }); eq(late.sock.msgs.filter(m => m.t === 'board' && m.seat === 2).map(m => m.pub.pool + ' ' + m.pub.cards.length).join(), '0 2', 'whoever comes now sees the same'); T.say(0, { t:'hostUnoust', seat: 2 }); eq(look(2)[0], '- 7 pool1 b1+b2+b3', 'taken back'); assert(!bob.kept.some(e => e.m.t === 'forceOust'), 'and its page will hear nothing of it');
  const W = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(T.room)))); eq([W.players[1].pub.edge, W.players[1].pub.cards.length, W.players[1].kept.length === bob.kept.length].join(), 'true,4,true', 'on the disk stand the copy and what came after it');
  T.say(2, { t:'board', pub: board59(11), heard: now(), asked: 9 }); T.say(0, { t:'hostSetPool', seat: 3, val: 13 }); eq(seen(0, 3).pool, 11, 'a page that is there sends its own board'); S.connClosed(T.cs[2]); eq(seen(0, 3).pool, 13); T.say(0, { t:'bounty', pool: 0 }); eq(seen(0, 3).pool, 19, 'the 6 pool of somebody who is away'); S.rooms.clear();
  const U = wired(S, ['Ann', 'Bob', 'Cid']); U.say(1, { t:'board', pub: board59(20), heard: Date.now(), asked: 1 }); U.say(0, { t:'hostSetPool', seat: 2, val: 4 }); U.say(0, { t:'kick', name:'Bob', seat: 2 }); eq(U.got(2, 'board').pop().pub.pool, 4, 'and of a seat that is left open before its page has said a word'); S.rooms.clear();
});
test('srv-2.7.6 a private word goes to the one who was meant: said now without a name it goes to the seat, as ever; with a name, or out of a dead line, to nobody but that player; and every kind of event is either what has happened or what was said to people', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid']), got = (k, t) => T.got(k, t).length, H = [{ name:'L1', kind:'lib' }]; T.say(0, { t:'logTo', toSeat: 2, html:'psst' }); T.say(0, { t:'revealHand', to: 2, cards: H, pub:'shows a card' }); T.say(0, { t:'openHand', to: 2, cards: H }); eq([got(1, 'logTo'), got(1, 'revealHand'), got(1, 'openHandGrant')].join(), '1,1,1', 'as an older page and a bot say it');
  T.say(0, { t:'logTo', toSeat: 2, toName:'bob', html:'psst' }); T.say(0, { t:'revealHand', to: 2, toName:'Bob', cards: H, pub:'shows a card' }); eq([got(1, 'logTo'), got(1, 'revealHand')].join(), '2,2'); const n = got(2, 'log'); T.say(0, { t:'logTo', toSeat: 2, toName:'Eve', html:'psst' }); T.say(0, { t:'revealHand', to: 2, toName:'Eve', cards: H, pub:'shows a card' }); T.say(0, { t:'openHand', to: 2, toName:'Eve', cards: H }); eq([got(1, 'logTo'), got(1, 'revealHand'), got(1, 'openHandGrant'), got(2, 'log') - n].join(), '2,2,1,0', 'somebody else sits there'); assert(/Nobody was shown your cards: Eve does not sit there any more/.test((T.last(T.cs[0], 'err') || {}).msg), 'and the one who showed them is told');
  const d = { ip: T.cs[0].ip, sock: recSock(), rate: [], last: Date.now() }; S.conns.add(d); T.ask(d, { t:'join', room:'W', token: T.room.players[0].token, num: 1 }); T.ask(d, { t:'back', seq:'latepage', list: [{ t:'logTo', toSeat: 2, html:'late', q: 1 }, { t:'logTo', toSeat: 2, toName:'Bob', html:'late, for Bob', q: 2 }, { t:'revealHand', to: 2, cards: H, q: 3 }] }); eq(T.got(1, 'logTo').map(m => m.html).join(), 'psst,psst,late, for Bob', 'a late word that does not say for whom it is'); eq(got(1, 'revealHand'), 2);
  const people = [...S.EVENTS].filter(t => !S.FACTS.has(t)); eq([...S.FACTS].filter(t => !S.EVENTS.has(t)).join(), ''); eq(people.filter(t => ['chat', 'revealHand'].includes(t)).join(), 'chat,revealHand'); const src = require('fs').readFileSync(SRV, 'utf8'), all = new Set([...src.matchAll(/tellAll\(room, \{ ?t: ?'(\w+)'/g)].map(x => x[1])); assert(all.size > 8, 'set up: ' + [...all]); eq([...all].filter(t => !S.FACTS.has(t) && t !== 'chat').join(), '', 'whatever goes to everybody is one or the other'); S.rooms.clear();
});
test('srv-2.7.6 an older page and a bot get what they always got: no number, nothing held back at a join, and for a bot nothing is kept; a ping is answered to anybody, also before a table', () => {
  const T = wired(S, ['Ann', 'Bob', 'Rob'], { plain: true, bots: [2] }); T.cs.forEach((c, k) => { assert(!c.sock.msgs.some(m => 'ev' in m || 'ack' in m || 'num' in m || /^(said|gone|pong)$/.test(m.t)), 'seat ' + (k + 1)); }); T.ask(T.cs[0], { t:'log', html:'x' }); T.ask(T.cs[0], { t:'draw' }); eq(T.last(T.cs[0], 'drew').name.length > 0, true); eq(T.got(0, 'log').length, 0, 'whoever says a line is not told it'); eq((T.room.players[2].kept || []).length, 0, 'a bot keeps its own account'); assert((T.room.players[0].kept || []).length > 0); T.ask(T.cs[0], { t:'board', pub: board59(30) }); eq(T.room.players[0].kept.length, 0, 'its board has all that it was sent');
  S.drop(T.cs[2]); T.ask(T.cs[0], { t:'hostSetPool', seat: 3, val: 5 }); eq((T.room.players[2].kept || []).length, 0, 'nor while it is away'); T.ask(T.cs[1], { t:'ping' }); eq(T.last(T.cs[1], 'pong') && Object.keys(T.last(T.cs[1], 'pong')).join(), 't'); const x = conn57('10.59.250.1'); VERB(x, { t:'ping' }); assert(LAST(x, 'pong'), 'nobody yet'); S.rooms.clear();
});
test('srv-2.7.6 what is kept has an end: four hundred lines of a table and a hundred and fifty words for one seat, and whoever was away longer is told that some are missing; ten clicks on one counter are one', () => {
  const T = wired(S, ['Ann', 'Bob']), size = x => JSON.stringify(x || []).length, tok = T.room.players[1].token, heard = Math.max(...T.cs[1].sock.msgs.map(m => m.ev || 0)); S.drop(T.cs[1]); for (let i = 0; i < 30; i++) T.say(0, { t:'tally', mode:'vote', a: i, b: 0 }); eq(T.room.said.filter(e => e.m.t === 'tally' && e.m.mode === 'vote').length, 1); eq(T.room.said.filter(e => e.m.t === 'tally' && e.m.mode === 'vote')[0].m.a, 29, 'the last one');
  for (let i = 0; i < 600; i++) T.say(0, { t:'log', html:'line ' + i }); eq(T.room.said.length, 400); for (let i = 0; i < 300; i++) T.say(0, { t:'logTo', toSeat: 2, html:'psst ' + i }); eq(T.room.players[1].kept.length, 150); const d = T.cs[1] = { ip:'10.59.251.1', sock: recSock(), rate: [], last: Date.now(), q: 0 }; S.conns.add(d); T.ask(d, { t:'join', room:'W', token: tok, num: 1 }); T.ask(d, { t:'back', seq:'awaypage', heard }); eq(T.last(d, 'said').lost, true); const L = d.sock.msgs.filter(m => m.ev).map(m => m.ev); eq(L.length, 549, 'one of the 150 is the deal, which this page has heard and no copy of the seat has yet: a word does not push it out'); assert(L.every((n, i) => !i || n > L[i - 1]), 'in their order'); eq(T.last(d, 'log').html, 'line 599');
  for (let i = 0; i < 60; i++) T.say(0, { t:'log', html:'x'.repeat(3900) }); assert(size(T.room.said) < 110 * 1024, 'and never more than about 100 kB: ' + size(T.room.said)); S.drop(d); for (let i = 0; i < 60; i++) T.say(0, { t:'logTo', toSeat: 2, html:'y'.repeat(1900) }); assert(size(T.room.players[1].kept) < 56 * 1024, 'a seat about 50: ' + size(T.room.players[1].kept)); S.rooms.clear();
});
test('srv-2.7.6 a snapshot that cannot be written, for an evening: the journal goes on for a while and then says no more, in thirty files at most; when the disk is there again it is as if nothing had been, and the old files go', () => {
  const data = {}, files = new Proxy(data, { set(o, k, v) { if (bad && !/journal/.test(k)) throw new Error('ENOSPC'); o[k] = v; return true; } }), J = () => Object.keys(data).filter(f => /journal/.test(f)).length; let bad = false; const V = V59(files), T = wired(V, ['Ann', 'Bob']), word = i => T.say(0, { t:'log', html:'line ' + i }); V.snapshot(true); word(0); eq(J(), 1);
  bad = true; for (let i = 1; i <= 20; i++) { V.snapshot(); word(i); } assert(J() <= 21, J()); { const W = V59(Object.assign({}, data)); eq(W.rooms.get('W').said.filter(e => e.m.t === 'log').length, 21, 'killed now, it still knows every line'); } for (let i = 21; i <= 300; i++) { V.snapshot(); word(i); } assert(J() <= 32, 'files: ' + J()); { const W = V59(Object.assign({}, data)); assert(W.rooms.get('W').said.filter(e => e.m.t === 'log').length >= 29, 'and what it has written stands'); }
  bad = false; V.snapshot(); word(301); V.snapshot(); word(302); eq(J(), 1, 'the old ones are gone'); eq(V59(Object.assign({}, data)).rooms.get('W').said.filter(e => e.m.t === 'log').length, 303, 'and nothing is missing');
});
test('srv-2.7.6 a server that starts again goes on above every number it has given, also when the machine\u2019s clock has been set back; and a journal that belongs to another snapshot is not read', () => {
  const { makeClock } = require('./elysium-test-harness'), files = {}, clock = makeClock(), boot = () => { const V = loadServer(SRV, { files, clock }); ['SIGINT', 'SIGTERM', 'uncaughtException', 'unhandledRejection'].forEach(e => process.removeAllListeners(e)); return V; }, V = boot(), T = wired(V, ['Ann', 'Bob']); T.say(0, { t:'board', pub: board59(20), heard: 1, asked: 1 }); V.snapshot(true); clock.now += 5000; T.say(0, { t:'log', html:'the last word' }); const last = Math.max(...T.cs[1].sock.msgs.map(m => m.ev || 0)), tok = T.room.players[1].token;
  clock.setBack(3600000); const W = boot(), c = { ip:'10.59.252.1', sock: recSock(), rate: [], last: clock.now }, a = { ip:'10.59.252.2', sock: recSock(), rate: [], last: clock.now }; [c, a].forEach(x => W.conns.add(x)); W.handle(c, JSON.stringify({ t:'join', room:'W', token: tok, num: 1 })); W.handle(c, JSON.stringify({ t:'back', seq:'afterpage', heard: last })); W.handle(a, JSON.stringify({ t:'join', room:'W', token: T.room.players[0].token, num: 1 })); W.handle(a, JSON.stringify({ t:'back', seq:'annspage', heard: last })); W.handle(a, JSON.stringify({ t:'log', html:'an hour earlier', q: 1 }));
  const L = c.sock.msgs.filter(m => m.t === 'log'); eq(L.map(m => m.html).join(), 'an hour earlier', 'the new line comes, the old one does not come again'); assert(L[0].ev > last, 'its number is greater than all before it'); W.snapshot(true); const n = Math.max(...JSON.parse(files['elysium-rooms.json']).map(r => r.journal | 0)); files['elysium-journal-' + (n + 1) + '.jsonl'] = '{"id":"another"}\n{"r":"W","x":1}\n'; assert(boot().rooms.get('W'), 'another snapshot\u2019s journal closes no table here');
  files['elysium-journal-' + (n + 1) + '.jsonl'] = JSON.stringify({ id: JSON.parse(files['elysium-rooms.json']).find(r => r.journal).id }) + '\n{"r":"W","x":1}\n'; assert(!boot().rooms.get('W'), 'the control: its own does');
});
test('srv-2.7.6 a word that comes late says what its speaker had heard; who does not number is sent none that the table has left behind; a late pass and a late counter do not undo what others have done since', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid', 'Old'], { old: [3] }), last = k => T.cs[k].sock.msgs.filter(m => m.ev).reduce((n, m) => Math.max(n, m.ev), 0), room = T.room; let n = 0;
  const come = (k, h, list) => { const c = T.cs[k], tok = room.players[k].token, d = { ip: c.ip, sock: recSock(), rate: [], last: Date.now(), q: 0 }; S.drop ? S.drop(c) : 0; T.cs[k] = d; S.conns.add(d); T.ask(d, { t:'join', room:'W', token: tok, num: 1 }); T.ask(d, { t:'back', seq:'late' + k + 'x' + (++n), heard: last9(k), list: list.map((x, i) => Object.assign({ q: i + 1, h, ago: 60000 }, x)) }); d.q = list.length; return d; }, last9 = () => Math.max(...room.said.map(e => e.n)), got = (k, t) => T.cs[k].sock.msgs.filter(m => m.t === t);
  const h0 = Math.max(...room.said.map(e => e.n)); come(1, h0, [{ t:'say', i: 1 }]); eq(got(0, 'say').pop().since, undefined, 'nobody has said anything since: a word like any other'); eq(got(3, 'say').length, 1, 'also for an older page');
  const h1 = Math.max(...room.said.map(e => e.n)); T.say(2, { t:'say', i: 1 }); come(1, h1, [{ t:'say', i: 1 }, { t:'log', html:'Nana blocks.' }, { t:'chat', msg:'no block' }]); eq([got(0, 'say').pop().since, got(0, 'log').pop().since, got(0, 'chat').pop().since].join(), [h1, h1, h1].join(), 'somebody else has spoken since'); eq([got(3, 'say').length, got(3, 'log').length, got(3, 'chat').length].join(), '3,1,1', 'an older page gets it: no more than a word has been said');
  const h2 = Math.max(...room.said.map(e => e.n)); T.say(0, { t:'say', i: 4 }); come(1, h2, [{ t:'say', i: 1 }, { t:'log', html:'Nana blocks.' }, { t:'chat', msg:'sorry, my line' }]); eq(got(2, 'say').pop().since, h2); eq([got(3, 'say').length, got(3, 'log').length, got(3, 'chat').length].join(), '4,1,2', '"It resolves" stands between: an older page is sent the chat, and no answer'); assert(!room.said.some(e => e.m.who === 'Ann' && e.m.since !== undefined), 'and nothing that comes in time says so');
  const h3 = Math.max(...room.said.map(e => e.n)), seat = room.turnSeat; T.say(0, { t:'pass' }); eq(room.turnSeat, 2); T.say(0, { t:'hostPass', seat: 2 }); T.say(2, { t:'pass' }); T.cs[3].q = 0; T.ask(T.cs[3], { t:'pass' }); T.say(0, { t:'pass' }); eq(room.turnSeat, 2, 'set up: round again'); come(1, h3, [{ t:'pass' }]); eq(room.turnSeat, 2, 'a pass for a turn that is over'); come(0, h3, [{ t:'hostPass', seat: 2 }]); eq(room.turnSeat, 2, 'nor the host\u2019s'); come(1, Math.max(...room.said.map(e => e.n)), [{ t:'pass' }]); eq(room.turnSeat, 3, 'the control: one for this turn');
  const open = (k, a, b) => T.say(k, { t:'tally', mode:'block', a, b }), tally = () => room.tally ? room.tally.mode + ' ' + room.tally.a + '/' + room.tally.b : 'none', now = () => Math.max(...room.said.map(e => e.n)); T.say(2, { t:'tally', mode: null }); open(2, 0, 0); let h = now();
  come(1, h, [{ t:'tally', mode:'block', a: 0, b: 1 }]); eq(tally(), 'block 0/1', 'nobody has touched it since'); h = now(); T.say(2, { t:'tally', mode:'block', a: 2, b: 1 }); come(1, h, [{ t:'tally', mode:'block', a: 0, b: 3 }]); eq(tally(), 'block 2/1', 'a newer number stays'); come(1, h, [{ t:'tally', mode: null }]); eq(tally(), 'none', 'it closes the counter that it saw, whatever stands on it'); h = now(); T.say(2, { t:'say', i: 0 }); come(1, h, [{ t:'tally', mode:'block', a: 0, b: 1 }]); eq(tally(), 'none', 'none is opened when somebody has spoken since');
  h = now(); T.say(2, { t:'tally', mode:'vote', a: 1, b: 0 }); come(1, h, [{ t:'tally', mode: null }]); eq(tally(), 'vote 1/0', 'nor does it close one that it never saw');
  T.say(2, { t:'tally', mode: null }); h = now(); T.say(2, { t:'tally', mode:'vote', a: 1, b: 0, open: 1 }); come(1, h, [{ t:'tally', mode:'vote', a: 0, b: 2, open: 1 }, { t:'tally', mode:'vote', a: 0, b: 3, d: [0, 1] }]); eq(tally(), 'vote 1/3', 'the same vote, opened by two'); T.say(2, { t:'tally', mode: null }); h = now(); T.say(0, { t:'hostPass', seat: room.turnSeat }); T.say(0, { t:'tally', mode:'vote', a: 2, b: 0, open: 1 }); come(1, h, [{ t:'tally', mode:'vote', a: 3, b: 0, open: 1 }, { t:'tally', mode:'vote', a: 3, b: 1, d: [0, 1] }]); eq(tally(), 'vote 2/0', 'a vote of the last turn is no part of this one'); eq(got(0, 'sys').slice(-2).map(m => m.msg).join(' '), 'Bob\u2019s 3 votes for came after the vote was closed, and are not in the count. Bob\u2019s 1 vote against came after the vote was closed, and is not in the count.');
  T.say(0, { t:'tally', mode: null }); while (room.turnSeat !== 2) T.say(0, { t:'hostPass', seat: room.turnSeat }); h = now(); T.say(2, { t:'log', html:'looks at the clock.' }); T.say(0, { t:'chat', msg:'well?' }); come(1, h, [{ t:'tally', mode:'vote', a: 3, b: 0, open: 1 }]); eq(tally(), 'vote 3/0', 'whose turn it is may open one, whatever others have written meanwhile'); T.say(1, { t:'tally', mode: null }); h = now(); T.say(1, { t:'log', html:'Nana bleeds for 1.' }); come(2, h, [{ t:'tally', mode:'block', a: 0, b: 0, open: 1 }]); eq(tally(), 'none', 'and nobody else, when that player has gone on'); S.rooms.clear();
});

test('srv-2.7.6 the account of the Edge: one seat has it, or nobody, and the others are shown that and nothing else; a board is believed if its page knew of the last change when it made it, and a page that knows and says that it has what somebody else has is told who has it', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid'], { old: [2] }), push = (k, edge, m) => T.say(k, Object.assign({ t:'board', pub: board59(20, { edge }), heard: T.top(k), asked: ++T.cs[k].q }, m)), who = () => T.room.players.map(p => { const L = T.room.players.map((q, i) => [q, i]).filter(([q]) => q !== p).map(([, i]) => (T.got(i, 'board').filter(m => m.seat === T.room.players.indexOf(p) + 1).pop() || { pub: {} }).pub.edge); return new Set(L.map(Boolean)).size > 1 ? '?' : L[0] ? p.name : ''; }).join('');
  T.top = k => Math.max(0, ...T.cs[k].sock.msgs.map(m => m.ev || 0)); push(0, false); push(1, false); push(2, false); eq(who(), ''); T.say(0, { t:'edgeTake' }); push(0, true); eq(who(), 'Ann'); const before = T.top(1); T.say(1, { t:'edgeTake' }); push(1, true); eq(who(), 'Bob', 'whoever takes it has it');
  push(0, true, { heard: before, asked: 0 }); eq(who(), 'Bob', 'a board that was made before Ann had heard of it says nothing'); eq(T.got(0, 'edgeTake').filter(m => m.bySeat === 2).length, 1, 'and she is not told twice'); push(0, true); eq(who(), 'Bob', 'one that was made after it neither'); eq(T.got(0, 'edgeTake').filter(m => m.bySeat === 2).length, 2, 'but she is told who has it'); push(0, false); eq(who(), 'Bob');
  T.say(0, { t:'edgePass', toSeat: 3 }); eq(T.got(2, 'edgePass').length, 0, 'nobody passes on what somebody else has'); T.say(1, { t:'edgePass', toSeat: 3 }); eq(who(), 'Cid', 'passed on'); push(1, true, { asked: T.cs[1].q - 1, heard: 0 }); eq(who(), 'Cid', 'and a board from before that says nothing'); push(2, true); push(2, false); eq(who(), '', 'burned, or released'); push(2, true); eq(who(), 'Cid', 'and taken back by an Undo: nobody else has it');
  T.say(1, { t:'edgeTake' }); T.say(1, { t:'board', pub: board59(20, { edge: false }), heard: 0, asked: T.cs[1].q }); eq(who(), '', 'taken and undone before the answer was there: the board was made after the request'); T.say(1, { t:'edgeTake' }); push(1, true); T.say(0, { t:'hostOust', seat: 2 }); eq(T.room.edgeAt, 0, 'whoever is out has it no more'); T.say(1, { t:'board', pub: board59(20, { edge: true }), heard: 1, asked: 0 }); eq(T.room.edgeAt, 0, 'whatever the last board of theirs says'); T.say(0, { t:'hostUnoust', seat: 2 }); T.say(1, { t:'edgeTake' }); push(1, true); eq(who(), 'Bob'); T.room.players[1].sock = null; T.say(0, { t:'hostOust', seat: 2 }); eq(who(), '', 'and at once, if their page is away'); T.room.players[1].sock = T.cs[1].sock;
  { const B = wired(S, ['Ann', 'Bot'], { bots: [1], old: [1] }), pub = edge => ({ t:'board', pub: board59(20, { edge }) }); B.ask(B.cs[1], pub(false)); B.say(0, { t:'edgeTake' }); B.ask(B.cs[1], pub(true)); eq(B.last(B.cs[0], 'edgeTake').bySeat, 2, 'an old bot takes it by saying so on its board'); eq(S.edgeSeat(B.room).name, 'Bot'); B.say(0, { t:'edgeTake' }); B.ask(B.cs[1], pub(true)); eq(S.edgeSeat(B.room).name, 'Ann', 'but one that goes on saying so is told'); }
  Object.assign(T, wired(S, ['Ann', 'Bob', 'Cid'], { old: [2] })); const R = T.room; push(0, false); push(1, false); T.say(2, { t:'edgeTake' }); push(2, true); const files = {}, V = V59(files), U = wired(V, ['Ann', 'Bob']); U.say(1, { t:'edgeTake' }); eq(V59(Object.assign({}, files)).rooms.get('W').edgeAt, U.room.players[1].uid, 'it is in the file'); const old = JSON.parse(JSON.stringify(S.roomSnap(R))); ['edgeAt', 'edgeN', 'edgeBy', 'tn', 'rn'].forEach(k => { delete old[k]; }); old.players[0].pubOwn.edge = true; old.players[0].pubAt = 5; old.players[2].pubOwn.edge = true; const r = S.roomUnsnap(old); eq(r.edgeAt, undefined); { const o = JSON.parse(JSON.stringify(old)); o.players.forEach(p => { delete p.came; }); o.players[1].vacant = true; const q = S.roomUnsnap(o); eq(q.players.map(p => String(p.came)).join(), '0,undefined,0', 'and whoever has a seat in it was at that table, whatever it does not say'); } eq(S.edgeSeat(r).name, 'Cid', 'a file from an older server: the newest board that says so'); eq(S.edgeSeat(r).name, 'Cid'); S.rooms.clear();
});
test('srv-2.7.6 the count of rounds and turns goes with every `turn`: a game begins with 1.1, a round ends at the first seat that is still in the game, and a turn that is told again has the same number; a room and a save that know none take it from the boards, and one where nobody has any is told none', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid']), R = T.room, last = () => { const m = T.got(1, 'turn').pop(); return [m.rn, m.tn].join('.'); }, pass = () => T.say(0, { t:'hostPass', seat: R.turnSeat }); eq(last(), '1.1'); pass(); pass(); eq(last(), '1.3'); pass(); eq(last(), '2.4'); T.say(0, { t:'hostOust', seat: 1 }); eq(last(), '3.5', 'Ann is out in her own turn, and it is Bob\u2019s: he is the first now'); pass(); eq(last(), '3.6'); pass(); eq(last(), '4.7');
  T.say(0, { t:'saveMatch', name:'n' }); const sv = S.saves.get('n'); eq([sv.tn, sv.rn, sv.edge].join(), '7,4,0'); const old = JSON.parse(JSON.stringify(S.roomSnap(R))); delete old.tn; delete old.rn; old.players[1].pubOwn = board59(9, { tn: 12, rn: 5 }); old.players[2].pubOwn = board59(9, { tn: 11, rn: 9 }); let r = S.roomUnsnap(old); eq(JSON.stringify(S.turnsOf(r)), '{"tn":12,"rn":5}', 'a file from an older server'); old.players[1].pubOwn = old.players[2].pubOwn = board59(9); r = S.roomUnsnap(old); eq(S.turnsOf(r), null, 'and nobody knows');
  delete R.tn; delete R.rn; R.players.forEach(p => { p.pub = p.pubOwn = null; }); pass(); eq(last(), '.', 'then every page counts by itself'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.7.6 what comes with a seat when it changes hands or is saved: the Edge if it has it, and not if it has gone on, whoever has it by now; an oust that its page has carried out is not told as one to be carried out, and what a page has answered to anything else stays answered in the match that is loaded', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid']), R = T.room, push = (k, edge) => T.say(k, { t:'board', pub: board59(20, { edge }), heard: Math.max(0, ...T.cs[k].sock.msgs.map(m => m.ev || 0)), asked: ++T.cs[k].q }), goods = k => S.goodsOf(R, R.players[k]).map(e => e.m.t + (e.m.edge ? ' edge' : '') + (e.m.out ? ' out' : '')).join(); [0, 1, 2].forEach(k => push(k, false));
  T.say(1, { t:'edgeTake' }); eq(goods(1), 'edgeTake', 'taken, and the board does not say so yet'); T.say(1, { t:'edgePass', toSeat: 3 }); eq(goods(1), 'gone edge', 'and passed on'); eq(goods(2), 'edgePass'); T.say(0, { t:'edgeTake' }); eq(goods(2), 'edgePass,gone edge', 'and taken by somebody else'); push(0, true); push(2, false); T.say(1, { t:'edgeTake' }); eq(goods(0), 'gone edge', 'her board says that she has it'); push(0, false); eq(goods(0), '');
  T.say(0, { t:'hostOust', seat: 3 }); eq(goods(2), 'forceOust'); const n = T.last(T.cs[2], 'forceOust').ev; T.say(2, { t:'pileBulk', lib: ['L1'], crypt: ['C1'], ids: ['a', 'b'], shuffle: true, re: n + '.0' }); eq(goods(2), 'gone out,gone');
  T.say(2, { t:'draw' }); const m = T.last(T.cs[2], 'drew'), back = e => ({ t:'pileReturn', id:'z', name: m.name, kind:'lib', pos:'shuffle', re: e + '.0' }), lib = () => T.room.players[2].game.lib.length, L0 = lib(); T.say(2, back(m.ev)); eq(lib(), L0 + 1, 'set up: a card that came after the oust has gone back'); T.say(0, { t:'saveMatch', name:'n' }); for (const m of [{ t:'again', end: true }, { t:'loadMatch', name:'n' }]) { T.say(0, m); [0, 1, 2].forEach(k => T.back(k)); } T.room = S.rooms.get('W'); const c = T.room.players[2], e = c.kept.find(x => x.m.t === 'drew'); assert(e && e.n > m.ev && c.name === 'Cid', 'set up: in the loaded match it comes again, under another number'); eq(lib(), L0 + 1); T.say(2, back(e.n)); eq(lib(), L0 + 1, 'and is not put back a second time'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.7.6 a page\u2019s count is its own: made-up names push out none that somebody at the table goes by, and whoever sits down in a seat is not told by what name its last page was counted', () => {
  const T = wired(S, ['Ann', 'Bob', 'Cid']), R = T.room, lib = () => R.players[1].game.lib.length, L0 = lib(), name = R.players[1].seq, last = R.players[2].seq; T.say(1, { t:'draw' }); T.say(1, { t:'draw' }); eq(lib(), L0 - 2); assert(name && last, 'set up'); T.say(2, { t:'board', pub: board59(20), heard: Date.now() * 2, asked: 1 });
  for (let i = 0; i < 300; i++) { T.cs[0].rate = []; T.ask(T.cs[0], { t:'chat', msg:'x', q: 1, s:'madeup' + i }); } assert(R.seqs.size <= 82, 'and it does not grow: ' + R.seqs.size); T.ask(T.cs[1], { t:'draw', q: T.cs[1].q - 1 }); T.ask(T.cs[1], { t:'draw', q: T.cs[1].q }); eq(lib(), L0 - 2, 'what has been taken is still known'); T.say(1, { t:'draw' }); eq(lib(), L0 - 3, 'the control: a new one');
  const w = { ip:'10.59.249.1', sock: recSock(), rate: [], last: Date.now() }; S.conns.add(w); T.ask(w, { t:'join', room:'W', name:'Eve', pass:'pw', spect: true, num: 1 }); T.ask(w, { t:'back', seq:'evespage' }); T.say(0, { t:'demote', name:'Cid', seat: 3 }); T.ask(T.cs[2], { t:'back', seq: last, was: last, q: T.cs[2].q }); T.say(0, { t:'promote', name:'Eve', seat: 3 }); const took = T.last(w, 'took'); assert(took && w.player === R.players[2], 'set up: she sits there'); T.ask(w, { t:'back', seq:'evespage', heard: took.heard });
  assert(!JSON.stringify(w.sock.msgs).includes(last), 'nothing that she is sent says it: ' + JSON.stringify(took.myPubBy)); T.say(2, { t:'chat', msg:'still here' }); eq(T.last(T.cs[0], 'chat').msg, 'still here', 'and whoever sat there is heard'); S.rooms.clear();
});
test('srv-2.7.6 what is not taken is not written down as if it were: a hand that is refused changes nothing in the journal either; and since when a watcher\u2019s line is gone stands there too', () => {
  const files = {}, V = V59(files), T = wired(V, ['Ann', 'Bob']), after = () => V59(Object.assign({}, files)).rooms.get('W'), me = T.room.players[0], w = { ip:'10.59.248.1', sock: recSock(), rate: [], last: Date.now() }; T.say(0, { t:'board', pub: board59(20), blob:'QUFB', heard: me.kept[me.kept.length - 1].n, asked: 1 }); V.conns.add(w); T.ask(w, { t:'join', room:'W', name:'Eve', pass:'pw', spect: true, num: 1 }); T.ask(w, { t:'back', seq:'evespage' }); V.snapshot(true); T.say(0, { t:'draw' }); T.say(0, { t:'pileReturn', name:'L99', kind:'lib', pos:'top', id:'z9' }); const kept = r => r.players[0].kept.map(e => e.m.t).join(), was = kept(T.room); eq(was, 'drew,gone', 'set up: a card that her copy does not have, and one that it has still');
  for (const blob of [7, {}, 'x'.repeat(200001), undefined]) { T.say(0, { t:'handEscrow', blob, heard: Date.now() * 2, asked: 9 }); eq([kept(T.room), kept(after()), after().players[0].handBlob, after().players[0].copyN === me.copyN].join('|'), was + '|' + was + '|QUFB|true', typeof blob); } T.say(0, { t:'handEscrow', blob:'QkJC', heard: Date.now() * 2, asked: 9 }); eq([kept(after()), after().players[0].handBlob].join('|'), '|QkJC', 'the control: one that is taken'); T.say(1, { t:'edgeTake' }); T.say(0, { t:'board', pub: board59(20, { edge: true }), blob:'QUFB', heard: Date.now() * 2, asked: 99 }); eq([kept(T.room), kept(after())].join('|'), 'edgeTake|edgeTake', 'and what a board is answered with comes after the copy, hand and all');
  eq(after().eyes.get('evespage')[2], 0); V.drop(w); assert(T.room.eyes.get('evespage')[2] > 0, 'set up'); eq(after().eyes.get('evespage')[2], T.room.eyes.get('evespage')[2]);
});
test('srv-2.7.6 a counter is what each page says that it has added: in any order, within bounds, on the counter that it means and on no other; two who open it have opened one; whoever does not say what their own move is writes both numbers, as ever, and the others are told so', () => {
  const T = wired(S, ['Ann', 'Bob', 'Old'], { old: [2] }), R = T.room, t = () => R.tally ? R.tally.mode + ' ' + R.tally.a + '/' + R.tally.b + (R.tally.mode === 'combat' ? ' ' + R.tally.ph + '.' + R.tally.rd : '') : 'none', o = () => R.tally.o, tl = (k, m) => T.say(k, Object.assign({ t:'tally' }, m)), said = () => (T.last(T.cs[0], 'sys') || {}).msg, seen = k => T.last(T.cs[k], 'tally');
  tl(0, { mode:'vote', a: 3, b: 0, open: 1 }); eq(t(), 'vote 3/0'); const one = o(); assert(one > 0); eq([seen(1).o === one, seen(1).abs].join(), 'true,'); tl(1, { mode:'vote', a: 3, b: 4, d: [0, 4], o: one }); tl(0, { mode:'vote', a: 5, b: 0, d: [2, 0], o: one }); eq(t(), 'vote 5/4', 'neither knew of the other'); eq(o(), one, 'the same counter'); eq([seen(0).a, seen(0).b, seen(1).a, seen(1).b].join(), '5,4,5,4', 'and both are told'); tl(1, { mode:'vote', a: 9, b: 9, open: 1 }); eq(t(), 'vote 14/13', 'opened once more: the votes of both count');
  for (const d of [['x', {}], [null], [], [NaN, 1.9]]) tl(0, { mode:'vote', a: 50, b: 50, d, o: one }); eq(t(), 'vote 14/14', 'junk adds nothing'); tl(0, { mode:'vote', a: 0, b: 0, d: [1e6, -1e6], o: one }); eq(t(), 'vote 99/0', 'within its bounds'); const n = T.got(0, 'sys').length; for (const x of [one + 1, 'x', null, {}, 0]) tl(1, { mode:'vote', a: 1, b: 2, d: [1, 2], o: x }); eq(t(), 'vote 99/0', 'another counter'); eq(T.got(0, 'sys').length, n + 5); eq(said(), 'Bob\u2019s 1 vote for and 2 votes against came after the vote was closed, and are not in the count.');
  T.ask(T.cs[2], { t:'tally', mode:'vote', a: 1, b: 1 }); eq(t(), 'vote 1/1', 'an older page'); eq([seen(0).abs, seen(0).o === one].join(), '1,true'); T.ask(T.cs[2], { t:'tally', mode:'vote', a: 7, b: 7, d: [1, 1], o: one }); eq(t(), 'vote 7/7', 'what it cannot mean is not read'); tl(0, { mode: null }); eq(t(), 'none'); tl(1, { mode:'vote', a: 7, b: 8, d: [0, 1], o: one }); eq(t(), 'none', 'closed is closed'); eq(said(), 'Bob\u2019s 1 vote against came after the vote was closed, and is not in the count.'); tl(1, { mode:'vote', a: 7, b: 7, d: [0, 0], o: one }); eq(T.got(0, 'sys').length, n + 6, 'nothing added, nothing said');
  tl(0, { mode:'block', a: 1, b: 0, open: 1 }); tl(1, { mode:'block', a: 1, b: 2, open: 1 }); eq(t(), 'block 1/2', 'stealth is one number that both have worked out'); tl(1, { mode:'block', a: 1, b: -1, d: [0, -3], o: o() }); eq(t(), 'block 1/-1', 'below 0, as the rules have it'); const two = o(); tl(0, { mode: null }); tl(1, { mode:'block', a: 1, b: 0, d: [0, 1], o: two }); eq(said(), 'Bob\u2019s +1 intercept came after the counter was closed, and is not in the count.'); tl(0, { mode:'block', a: 0, b: 0, open: 1 }); tl(1, { mode:'block', a: -1, b: 0, d: [-1, 0], o: two }); eq([t(), said()].join(' | '), 'block 0/0 | Bob\u2019s \u22121 stealth came after the counter was closed, and is not in the count.');
  tl(0, { mode:'combat', a: 0, b: 0, ph: 0, rd: 1, open: 1 }); const c = o(); tl(0, { mode:'combat', ph: 4, rd: 1 }); tl(1, { mode:'combat', a: 0, b: 2, ph: 0, rd: 1, d: [0, 2], o: c }); eq(t(), 'combat 0/2 4.1', 'damage is added, and no step goes back'); tl(1, { mode:'combat', a: 0, b: 0, ph: 0, rd: 1, open: 1 }); eq(t(), 'combat 0/2 4.1', 'opened twice'); tl(0, { mode:'combat', a: 0, b: 0, ph: 0, rd: 2 }); tl(1, { mode:'combat', a: 0, b: 3, ph: 4, rd: 1, d: [0, 1], o: c }); eq(t(), 'combat 0/0 0.2', 'the damage of the last round is none of this one'); eq(T.got(0, 'err').length, 0); S.rooms.clear();
});
test('srv-2.7.6 a card that waits for a player who is away is not pushed out by words, however many are said to that seat, nor after a kill; and the player is told that some are missing', () => {
  const files = {}, V = V59(files), T = wired(V, ['Ann', 'Bob']), p = T.room.players[1]; V.snapshot(true); T.say(1, { t:'draw' }); const card = T.last(T.cs[1], 'drew').name; p.sock = null; for (let i = 0; i < 400; i++) { T.cs[0].rate = []; T.say(0, { t:'logTo', toSeat: 2, toName:'Bob', html:'psst ' + i }); } const kept = r => r.players[1].kept.map(e => e.m.t === 'drew' ? e.m.name : e.m.t);
  eq(kept(T.room).filter(x => x === card).length, 1); eq(kept(T.room).length, 150, 'and the list is no longer for it'); const W = V59(Object.assign({}, files)); eq(kept(W.rooms.get('W')).join(), kept(T.room).join(), 'after a kill'); const c = { ip:'10.59.200.1', sock: recSock(), rate: [], last: Date.now() }; V.conns.add(c); T.ask(c, { t:'join', room:'W', token: p.token, num: 1 }); T.ask(c, { t:'back', seq:'nextpage', heard: p.copyN || 1 }); eq(c.sock.msgs.filter(m => m.t === 'drew').map(m => m.name).join(), card); eq(T.last(c, 'said').lost, true);
});
test('srv-2.7.6 the host\u2019s role and the journal: a server that is killed right after the role has gone on, or right after its owner is back, comes up with the host that the table was told of; and a page that finds its dead line itself was gone since it was last heard', () => {
  const files = {}, V = V59(files), T = wired(V, ['Ann', 'Bob', 'Cid']), R = T.room, tok = R.players[0].token, host = r => (r.players.find(p => p.token === r.hostToken) || {}).name + (r.hostFrom ? ' lent' : ''), kill = () => host(V59(Object.assign({}, files)).rooms.get('W')); V.snapshot(true); eq(host(R), 'Ann', 'set up');
  R.players.forEach(p => { p.here = Date.now() - 3600000; }); V.drop(T.cs[0]); V.hostWatch(R, R.players[0].off + V.HOST_AWAY_MS); eq(host(R), 'Bob lent'); eq(kill(), 'Bob lent', 'killed a moment later');
  const d = { ip: T.cs[0].ip, sock: recSock(), rate: [], last: Date.now() }; V.conns.add(d); T.ask(d, { t:'join', room:'W', token: tok, num: 1 }); eq(host(R), 'Ann'); eq(kill(), 'Ann');
  const at = Date.now() - 60000, e = { ip: d.ip, sock: recSock(), rate: [], last: Date.now() }; R.players[0].here = at - 3600000; R.players[0].gone = 0; d.last = at; V.conns.add(e); T.ask(e, { t:'join', room:'W', token: tok, num: 1 }); eq([R.players[0].gone === at, Date.now() - R.players[0].here < 1000].join(), 'true,true');
});
test('srv-2.7.6 what cards in play have been used for goes with the seat\u2019s own copy, as plain data, and to nobody else', () => {
  const T = wired(S, ['Ann', 'Bob']), use = { uses: [{ cid:'c1', at: 1, name:'Radio', key:'k1', seat: 1, turn: 3, words: ['a <b>word</b>'], also: [{ seat: 2, cid:'c9' }] }, 'junk', null].concat(Array(90).fill({ cid:'c2', key:'k' })) }; T.say(0, { t:'board', pub: board59(20, { use }) });
  eq(T.last(T.cs[1], 'board').pub.use, undefined, 'the others'); const own = T.room.players[0].pubOwn || T.room.players[0].pub, L = own.use.uses; assert(L.length <= 60 && L.every(x => x && typeof x === 'object'), JSON.stringify(L).slice(0, 200)); S.rooms.clear();
});
test('srv-2.7.6 what a host decided for others on a dead line is not done when it comes late: the table stays open, nobody loses a seat or pool, the host is told, and asking again does it; within ten seconds it is done; what the action under way was taken with comes back whole', () => {
  for (const [t, m] of [['closeRoom', {}], ['again', { end: true }], ['kick', { name:'Bob' }], ['demote', { name:'Bob' }], ['hostOust', { seat: 2 }], ['hostSetPool', { seat: 2, val: 3 }]]) for (const ago of [25000, 4000]) {
    const T = wired(S, ['Ann', 'Bob', 'Cid']), R = T.room, how = () => [S.rooms.has('W'), R.started, R.players[1].name, !!R.players[1].vacant, !!R.players[1].out, R.players[1].kept.filter(e => e.m.t === 'forceSetPool').length].join(), was = how(), tok = R.players[0].token, d = { ip: T.cs[0].ip, sock: recSock(), rate: [], last: Date.now() }; S.drop(T.cs[0]); S.conns.add(d); T.ask(d, { t:'join', room:'W', token: tok, num: 1 }); T.ask(d, { t:'back', seq:'hostpage', heard: Date.now() * 2, list: [Object.assign({ t, q: 1, ago }, m)] });
    eq(how() === was, ago > 10000, t + ' after ' + ago); eq(d.sock.msgs.some(x => x.t === 'err' && /^Not done: .* It came 25 seconds late, and the table has gone on\.$/.test(x.msg)), ago > 10000, t); if (ago > 10000) { T.ask(d, Object.assign({ t, q: 1 }, m)); eq(how(), was, 'the same request again is not done either'); T.ask(d, Object.assign({ t, q: 2 }, m)); assert(how() !== was, t + ': asked for now, it is done'); }
  }
  const T = wired(S, ['Ann', 'Bob']), d = { name:'Ring', use: { u: { l: { fx: [{ do:'blood', n: 2, to: { kind:'vampire', in: { zone:'torpor', of: ['a', 'b'] } } }] } }, p: { aim: { seat: 2 } } } }; T.say(0, { t:'board', pub: board59(20, { use: { way: { d } } }) }); eq(JSON.stringify(T.room.players[0].pubOwn.use.way.d), JSON.stringify(d));
  const big = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['k' + i, Object.fromEntries(Array.from({ length: 20 }, (_, j) => ['j' + j, 'x'.repeat(200)]))])); T.say(0, { t:'board', pub: board59(20, { use: { way: { u: [['a1']], d: big } } }) }); eq(JSON.stringify(T.room.players[0].pubOwn.use.way), '{"u":[["a1"]]}', 'and it has an end'); T.say(0, { t:'board', pub: board59(20, { use: { way: { d, s: big, n: 2 } } }) }); eq(Object.keys(T.room.players[0].pubOwn.use.way).join(), 'd,n', 'what is too big goes, and not what stands beside it'); S.rooms.clear();
});
test('srv-2.7.6 a start that was asked for in a lobby more than ten seconds ago begins no game: somebody else may have been the host since; the host is told, and a new press does it', () => {
  for (const ago of [25000, 4000]) { const T = wired(S, ['Ann', 'Bob'], { lobby: true }), R = T.room; T.cs.forEach((c, i) => { T.say(i, { t:'deck', name:'D', library: Array.from({ length: 60 }, (_, j) => ({ name:'L' + j, qty: 1 })), crypt: Array.from({ length: 12 }, (_, j) => ({ name:'C' + j, qty: 1 })) }); T.say(i, { t:'seat', seat: i + 1 }); });
    assert(R.players.every(p => p.game) && !R.started, 'set up: ' + TEXT(T.cs[0], 'err')); const tok = R.players[0].token, d = { ip: T.cs[0].ip, sock: recSock(), rate: [], last: Date.now() }; S.drop(T.cs[0]); S.conns.add(d); T.ask(d, { t:'join', room:'W', token: tok, num: 1 }); T.ask(d, { t:'back', seq:'hostpage', heard: Date.now() * 2, list: [{ t:'start', q: 1, ago }] }); eq(R.started, ago < 10000, 'after ' + ago + ': ' + TEXT(d, 'err'));
    if (ago > 10000) { eq(TEXT(d, 'err'), 'Not done: starting the game. It came 25 seconds late, and the table has gone on.'); T.ask(d, { t:'start', q: 2 }); eq(R.started, true, 'asked for now, it is done: ' + TEXT(d, 'err')); } S.rooms.clear(); }
});
test('srv-2.7.6 a board of which its page says that only what is the seat\u2019s own has changed is kept and passed on to nobody, when it is so; any other goes to all. A card that its player has made a vampire keeps that, for its own seat also face down', () => {
  const T = wired(S, ['Ann', 'Bob']), n = () => T.cs[1].sock.msgs.filter(m => m.t === 'board').length, send = (way, pool, cards, own) => T.say(0, { t:'board', own, pub: board59(pool, { use: { way }, cards: cards || [] }) }); send({ n: 1 }, 20); const a = n(); assert(a > 0, 'set up'); send({ n: 1, s: { bounce: { n: 1, card:'Some Bounce' } } }, 20, [], true); eq(n(), a, 'nobody hears of a choice'); eq(JSON.stringify(T.room.players[0].pubOwn.use.way.s), '{"bounce":{"n":1,"card":"Some Bounce"}}', 'and the seat has it'); send({ n: 1 }, 19, [], true); eq(n(), a + 1, 'a pool is everybody\u2019s, whatever the page says of it'); send({ n: 1 }, 19); eq(n(), a + 2, 'and a board that does not say it goes out as ever');
  const c = (id, o) => Object.assign({ id, name:'Some Card', kind:'crypt', zone:'ready', x: 1, y: 1, converted: true }, o); send({}, 19, [c('c1'), c('c2', { faceDown: true, born: { kind:'vampire', cap: 1 } }), c('c3', { converted: undefined })]); const own = T.room.players[0].pubOwn.cards, all = T.last(T.cs[1], 'board').pub.cards; eq(own.map(x => x.converted + '/' + !!x.born).join(), 'true/false,true/true,undefined/false'); eq(all.map(x => x.converted + '/' + !!x.born).join(), 'true/false,undefined/false,undefined/false', 'of a card that lies face down nobody else hears it');
  const long = 'x'.repeat(1200); send({ s: { left: { txt: long, card: '<b>A</b>' }, ...Object.fromEntries(Array.from({ length: 35 }, (_, i) => ['k' + i, 1])) } }, 19); const W = T.room.players[0].pubOwn.use.way.s; eq([W.left.txt.length, W.left.card, Object.keys(W).length].join(), '900,bA/b,36', 'a whole card text, and every name'); S.rooms.clear();
});
test('srv-2.7.6 whoever comes back is told nothing that has been done on their own table already: what this page has asked for since it took its copy up, and what it has brought of what its earlier life had asked for. A page without a memory of the turn reads it, marked; one whose copy is from before is told it as news', () => {
  const T = wired(S, ['Ann', 'Bob']), p = T.room.players[0], lines = c => c.sock.msgs.filter(m => m.t === 'log' && m.ev).map(m => m.html + (m.had ? '!' + m.had : '')).join(); T.say(0, { t:'log', html:'one' }); T.say(0, { t:'board', pub: board59(20), heard: T.got(1, 'log').pop().ev, asked: T.cs[0].q }); const by = p.copyBy.slice(), heard = p.copyN; assert(by[0] && by[1] > 0, 'set up');
  const life = m => { const c = { ip:'10.59.200.' + (++_stN % 250), sock: recSock(), rate: [], last: Date.now() }; if (S.conns) S.conns.add(c); T.ask(c, { t:'join', room:'W', name:'Ann', num: 1, token: p.token, v:'2.7.8' }); const j = T.last(c, 'joined'); assert(j && j.num === 1, 'set up: ' + JSON.stringify(T.last(c, 'err'))); T.ask(c, Object.assign({ t:'back', heard, was: by[0], q: by[1] }, m)); return c; };
  const two = life({ seq:'secondlife', told: 1, list: [{ t:'log', html:'two', q: T.cs[0].q + 1, s: by[0], ago: 10 }] }); T.ask(two, { t:'log', html:'three', q: 1 }); eq(T.got(1, 'log').slice(-2).map(m => m.html).join(), 'two,three', 'set up: the table has heard both'); const now = T.got(1, 'log').pop().ev;
  eq(lines(life({ seq:'secondlife', was:'secondlife', q: 1 })), '', 'the same page, and only its line had broken'); eq(lines(life({ seq:'secondlife', told: 1 })), 'two!1,three!1', 'the same page, whose line had broken before it was told'); eq(lines(life({ seq:'secondlife', told: 1, log: { heard, was: by[0], q: by[1] } })), 'two!1,three!1', 'and its log has them');
  const c = life({ seq:'secondlife', was:'secondlife', q: 1 }); T.ask(c, { t:'board', pub: board59(20), heard, asked: 2 }); eq(p.copyBy.join(), 'secondlife,2', 'set up: its copy'); eq(lines(life({ seq:'thirdlife', was:'secondlife', q: 2 })), '', 'a later page that has this one\u2019s copy'); eq(lines(life({ seq:'thirdlife', was:'secondlife', q: 2, told: 1 })), 'two!1,three!1', 'and no memory'); eq(lines(life({ seq:'fourthlife' })), 'two,three', 'one with the copy from before is told both'); eq(lines(life({ seq:'fourthlife', heard: now })), '', 'what it has heard it has heard'); S.rooms.clear();
});
/* ---------- srv-2.7.5: THE ROLE GOES ON (BOARD Q27, the owner's decision of 23 December) ---------- */
const HOSTS74 = c => LAST(c, 'roster').players.filter(p => p.host).map(p => p.name).join(), SYS74 = c => c.sock.msgs.filter(m => m.t === 'sys').map(m => m.msg).join(' | '), GONE74 = c => { S.drop(c); c.closed = true; };
const AT74 = (room, ms) => { if (!S.hostWatch) throw new Error('hostWatch is not exposed (before srv-2.7.5)'); S.hostWatch(room, room.players.find(p => p.token === room.hostToken).off + ms); };   // the look, so long after the host's line went
const SINCE74 = (room, k, ms) => { const p = room.players[k]; p.off -= ms; p.gone -= ms; }, STAYED74 = (room, k) => { room.players[k].here -= 40000; };   // gone for longer; back for a while
const BACK74 = (name, o) => { const c = conn57('10.74.9.' + (++_stN)); VERB(c, Object.assign({ t:'join', room:'R57', name, pass:'pw', v:'2.7.7' }, o)); assert(LAST(c, 'joined'), TEXT(c, 'err')); return c; };
const TABLE74 = (names, deal) => { const r = room57(names, 'pw'); if (deal !== false) DEAL57(r.cs); r.cs.forEach((c, k) => { c.sock.msgs.length = 0; STAYED74(r.room, k); }); return r; };   // they have been there for a while
test('srv-2.7.5 a host without a line for five minutes holds nobody up: the table is told after one minute, once, and after five the role goes to somebody who is there, who can then pass for the seat that has stopped; not a moment before', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy']), M = 60000; eq(room.turnSeat, 1, 'set up: it is her turn'); GONE74(cs[0]); eq(SYS74(cs[1]), 'Ann disconnected.'); eq([S.HOST_NOTE_MS, S.HOST_AWAY_MS].join(), '60000,300000');
  AT74(room, M - 1); eq(SYS74(cs[1]), 'Ann disconnected.', 'most lines are back within seconds: nothing is said'); AT74(room, M); AT74(room, M + 5000); AT74(room, 4 * M); eq(SYS74(cs[1]), 'Ann disconnected. | Ann is the host and has no connection. In 4 minutes somebody else becomes the host, until Ann is back.', 'once'); VERB(cs[1], { t:'hostPass', seat: 1 }); assert(/Only the host can pass/.test(TEXT(cs[1], 'err'))); eq(room.turnSeat, 1);
  AT74(room, 5 * M - 1); eq(HOSTS74(cs[1]), 'Ann'); AT74(room, 5 * M); eq(HOSTS74(cs[1]), 'Bob'); eq(HOSTS74(cs[2]), 'Bob', 'everybody is told'); assert(/\| Ann has had no connection for 5 minutes\. Bob is the host now, until Ann is back\.$/.test(SYS74(cs[2])), SYS74(cs[2]));
  VERB(cs[2], { t:'hostPass', seat: 1 }); eq(room.turnSeat, 1, 'Cy is no host'); VERB(cs[1], { t:'hostPass', seat: 1 }); eq(room.turnSeat, 2, 'the table goes on'); const n = SYS74(cs[1]); S.hostWatch(room, Date.now() + 60 * M); eq(SYS74(cs[1]), n, 'and there it stays while he is there'); S.rooms.clear();
});
test('srv-2.7.5 the role is lent: whoever had it has it again when they are back, by token or by name and password, before they read who the host is; and who has lent it loses it', () => {
  for (const way of ['token', 'name']) {
    const { cs, room } = TABLE74(['Ann', 'Bob']), t = room.players[0].token; GONE74(cs[0]); AT74(room, 60000); AT74(room, 300000); eq(HOSTS74(cs[1]), 'Bob', way); const a = way === 'token' ? BACK74('Ann', { token: t, pass: undefined }) : BACK74('Ann');
    eq(LAST(a, 'joined').players.filter(p => p.host).map(p => p.name).join(), 'Ann', way + ': the answer to her join says it'); eq(HOSTS74(cs[1]), 'Ann', way); assert(/\| Ann reconnected\. Ann is the host again\.$/.test(SYS74(cs[1])), SYS74(cs[1])); VERB(cs[1], { t:'hostPass', seat: 1 }); eq(room.turnSeat, 1, way + ': not his any more'); VERB(a, { t:'hostSetClock', plusMins: 5 }); eq(TEXT(a, 'err'), '', way + ': hers');
    STAYED74(room, 0); GONE74(a); SINCE74(room, 0, 7); AT74(room, 60000); assert(/In 4 minutes/.test(SYS74(cs[1]).split('host again.').pop()), way + ': gone once more, the table is told once more'); AT74(room, 299999); eq(HOSTS74(cs[1]), 'Ann'); AT74(room, 300000); eq(HOSTS74(cs[1]), 'Bob', way + ': and it goes on once more'); S.rooms.clear();
  }
  { const { cs, room } = TABLE74(['Ann', 'Bob']); GONE74(cs[0]); GONE74(cs[1]); const b = BACK74('Bob'); STAYED74(room, 1); AT74(room, 255000); assert(/In 1 minute somebody else becomes the host/.test(SYS74(b)), 'who comes late reads how long it is from there: ' + SYS74(b)); S.rooms.clear(); }
  const { cs, room } = TABLE74(['Ann', 'Bob']); GONE74(cs[0]); AT74(room, 30000); const a = BACK74('Ann'); eq(HOSTS74(cs[1]), 'Ann', 'back in time'); assert(/\| Ann reconnected\.$/.test(SYS74(cs[1])), 'and no word of it: ' + SYS74(cs[1])); GONE74(cs[1]); const b = BACK74('Bob'); eq(HOSTS74(b), 'Ann', 'another player who comes back gets nothing'); S.rooms.clear();
});
test('srv-2.7.5 who takes it: a player who is there, before one who is out of the game, before one whom the host has muted; never a bot, an open seat or one that is away; with nobody there it waits for the first who comes back', () => {
  const who = f => { const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy', 'Di']); f(room.players, cs); GONE74(cs[0]); AT74(room, 300000); const h = room.players.find(p => p.token === room.hostToken).name; S.rooms.clear(); return h; };
  eq(who(() => {}), 'Bob'); eq(who(p => { p[1].out = true; }), 'Cy'); eq(who(p => { p[1].muted = true; }), 'Cy'); eq(who(p => { p[1].muted = true; p[2].out = p[3].out = true; }), 'Cy', 'out before muted'); eq(who(p => { p[1].muted = p[2].muted = p[3].muted = true; }), 'Bob', 'a muted one before nobody'); eq(who(p => { p[1].bot = p[2].bot = true; }), 'Di'); eq(who((p, cs) => { GONE74(cs[1]); GONE74(cs[2]); }), 'Di'); eq(who(p => { p[1].bot = p[2].bot = p[3].bot = true; }), 'Ann', 'bots alone take nothing');
  { const { cs, room } = TABLE74(['Ann', 'Bob']); room.players[1].bot = true; GONE74(cs[0]); const n = SYS74(cs[1]); AT74(room, 60000); AT74(room, 300000); AT74(room, 305000); eq(SYS74(cs[1]), n, 'nor are they told of it'); S.rooms.clear(); }
  const { cs, room } = TABLE74(['Ann', 'Bob']); GONE74(cs[1]); GONE74(cs[0]); AT74(room, 900000); eq(room.players[0].token, room.hostToken, 'nobody is there'); const b = BACK74('Bob'), at = room.players[1].here; SINCE74(room, 0, 900000); eq(HOSTS74(b), 'Ann'); S.hostWatch(room, at + 29999); eq(HOSTS74(b), 'Ann', 'after a break everybody comes back within half a minute, the host too'); S.hostWatch(room, at + 30000); eq(HOSTS74(b), 'Bob'); S.rooms.clear();
  { const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy']); GONE74(cs[0]); GONE74(cs[1]); const b = BACK74('Bob'); SINCE74(room, 0, 400000); S.hostWatch(room, Date.now()); eq(HOSTS74(b), 'Cy', 'one who has been there all along comes before one who has just come back'); VERB(cs[2], { t:'leave' }); eq(HOSTS74(b), 'Bob', 'when the host leaves nobody waits'); S.rooms.clear(); }
  { const { cs, room } = TABLE74(['Ann', 'Bob'], false); GONE74(cs[0]); GONE74(cs[1]); SINCE74(room, 0, 1200000); const b = BACK74('Bob'), m = BACK74('Mia'), at = Math.max(room.players[1].here, room.players[2].here || Infinity); S.hostWatch(room, at + 6000); eq(HOSTS74(m), 'Ann', 'nor does one who sits down for the first time get ahead of Bob'); S.hostWatch(room, at + 30000); eq(HOSTS74(m), 'Bob'); S.rooms.clear(); }
});
test('srv-2.7.5 one who has it on loan and goes as well: the next one has it, still until the first is back; the one in between gets nothing back; and a leave hands it on in the same way', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy', 'Di']), t = room.players.map(p => p.token); GONE74(cs[0]); AT74(room, 300000); GONE74(cs[1]); AT74(room, 60000); assert(/Bob is the host and has no connection\. In 4 minutes somebody else becomes the host, until Ann is back\.$/.test(SYS74(cs[2])), SYS74(cs[2])); AT74(room, 300000); eq(HOSTS74(cs[2]), 'Cy'); assert(/Bob has had no connection for 5 minutes\. Cy is the host now, until Ann is back\.$/.test(SYS74(cs[2])));
  const b = BACK74('Bob', { token: t[1], pass: undefined }); eq(HOSTS74(b), 'Cy', 'Bob had it on loan'); VERB(cs[2], { t:'leave' }); eq(HOSTS74(b), 'Bob', 'Cy leaves: the first who is there'); assert(/\| Bob is the host now, until Ann is back\.$/.test(SYS74(b)), SYS74(b)); const a = BACK74('Ann', { token: t[0], pass: undefined }); eq(HOSTS74(b), 'Ann', 'and Ann has it again'); eq(room.hostFrom, null); VERB(a, { t:'leave' }); eq(HOSTS74(b), 'Bob'); eq(room.hostFrom, null, 'who leaves has lent nothing'); S.rooms.clear();
  { const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy']), t = room.players[1].token; GONE74(cs[0]); AT74(room, 300000); GONE74(cs[1]); const b = BACK74('Bob'); assert(room.players[1].token !== t, 'set up: back by name'); eq(HOSTS74(b), 'Bob', 'a line that was gone for a moment costs him nothing'); BACK74('Ann'); eq(HOSTS74(b), 'Ann', 'nor her'); S.rooms.clear(); }
});
test('srv-2.7.5 the one it was lent from has no seat any more, put out or gone for good: whoever has the role keeps it, and nobody waits for them', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy']); GONE74(cs[0]); SINCE74(room, 0, 400000); S.hostWatch(room, Date.now()); eq(HOSTS74(cs[1]), 'Bob'); VERB(cs[1], { t:'kick', seat: 1 }); eq(room.players[0].vacant, true, TEXT(cs[1], 'err')); GONE74(cs[1]); AT74(room, 60000); assert(/In 4 minutes somebody else becomes the host, until Bob is back\.$/.test(SYS74(cs[2])), SYS74(cs[2])); AT74(room, 300000); eq(HOSTS74(cs[2]), 'Cy'); const b = BACK74('Bob'); eq(HOSTS74(b), 'Bob', 'it was his'); S.rooms.clear();
  { const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy']); GONE74(cs[0]); AT74(room, 300000); room.players[0].off = 1; VERB(cs[1], { t:'kick', seat: 1 }); const w = conn57('10.74.8.1'); VERB(w, { t:'join', room:'R57', name:'Eve', pass:'pw', spect: true }); VERB(cs[1], { t:'promote', name:'Eve', seat: 1 }); eq(room.players[0].name, 'Eve'); eq(HOSTS74(w), 'Bob', 'who takes over the seat takes over no role'); room.players[0].here = Date.now(); GONE74(w); eq(room.players[0].gone, room.players[0].off, 'nor for how long the one before has been gone'); S.rooms.clear(); }
});
test('srv-2.7.5 a host whose line comes back for moments, as a computer does that sleeps with its lid closed: a moment is no return, and the five minutes run on; half a minute is one; and it is said as it is', () => {
  const t0 = 1e12, now = Date.now, at = s => { Date.now = () => t0 + s * 1000; return t0 + s * 1000; }, look = (room, s) => S.hostWatch(room, at(s));
  try { at(0); const { cs, room } = TABLE74(['Ann', 'Bob']), tok = () => ({ token: room.players[0].token, pass: undefined }); at(100); GONE74(cs[0]); look(room, 165); at(340); let a = BACK74('Ann', tok()); at(342); GONE74(a); look(room, 345); eq(HOSTS74(cs[1]), 'Ann', 'four minutes'); const n = SYS74(cs[1]).split('In 4 minutes').length; look(room, 398); eq(HOSTS74(cs[1]), 'Ann'); eq(SYS74(cs[1]).split('In 4 minutes').length, n, 'the note stands once'); look(room, 400); eq(HOSTS74(cs[1]), 'Bob', 'five since the line went'); assert(/\| Ann is gone again\. Bob is the host now, until Ann is back\.$/.test(SYS74(cs[1])), SYS74(cs[1]));
    at(500); a = BACK74('Ann', tok()); eq(HOSTS74(cs[1]), 'Ann', 'she is here'); at(529); GONE74(a); look(room, 530); eq(HOSTS74(cs[1]), 'Bob', 'and gone again'); at(600); a = BACK74('Ann'); at(630); GONE74(a); look(room, 929); eq(HOSTS74(cs[1]), 'Ann', 'half a minute is a return, by name as well: it counts from here'); look(room, 930); eq(HOSTS74(cs[1]), 'Bob'); assert(/\| Ann has had no connection for 5 minutes\. Bob is/.test(SYS74(cs[1])));
    at(1000); a = BACK74('Ann', tok()); at(9000); const two = BACK74('Ann', tok()); eq(room.players[0].sock, two.sock, 'set up: the seat in another tab, hours later'); at(9010); GONE74(two); look(room, 9012); eq(HOSTS74(cs[1]), 'Ann', 'another tab is no return'); look(room, 9310); eq(HOSTS74(cs[1]), 'Bob'); S.rooms.clear(); } finally { Date.now = now; }
});
test('srv-2.7.5 a line that falls silent, as it does when a computer goes to sleep, is closed long after: what counts is when it was last heard. So a moment awake is no return there either, and the table reads how long it has really been', () => {
  const t0 = 1e12, now = Date.now, at = s => { Date.now = () => t0 + s * 1000; return t0 + s * 1000; }, look = (room, s) => S.hostWatch(room, at(s)), QUIET = (c, last, closed) => { c.last = t0 + last * 1000; at(closed); GONE74(c); };
  try { at(0); const { cs, room } = TABLE74(['Ann', 'Bob']), tok = () => ({ token: room.players[0].token, pass: undefined }); QUIET(cs[0], 100, 190); eq(room.players[0].gone, t0 + 100000); eq(room.players[0].off, t0 + 190000, 'the seat itself is kept from here'); look(room, 191); assert(/ In 3 minutes somebody else becomes the host/.test(SYS74(cs[1])), SYS74(cs[1])); look(room, 399); eq(HOSTS74(cs[1]), 'Ann'); look(room, 400); eq(HOSTS74(cs[1]), 'Bob'); assert(/\| Ann has had no connection for 5 minutes\. Bob is/.test(SYS74(cs[1])), 'gone once, not again: ' + SYS74(cs[1]));
    at(640); let a = BACK74('Ann', tok()); eq(HOSTS74(cs[1]), 'Ann'); QUIET(a, 642, 730); look(room, 731); eq(HOSTS74(cs[1]), 'Bob', 'awake for two seconds'); assert(/\| Ann is gone again\. Bob is/.test(SYS74(cs[1])), SYS74(cs[1]));
    at(800); a = BACK74('Ann', tok()); QUIET(a, 830, 920); look(room, 1129); eq(HOSTS74(cs[1]), 'Ann', 'half a minute is a return: it counts from when she was last heard'); look(room, 1130); eq(HOSTS74(cs[1]), 'Bob');
    at(1200); a = BACK74('Ann', tok()); QUIET(a, 1210, 1250); eq(room.players[0].gone, t0 + 1250000, 'a line that lives is heard every half minute: closed within forty seconds it was there until then'); S.rooms.clear(); } finally { Date.now = now; }
});
test('srv-2.7.5 a watcher whose line is gone is given a seat: they are gone from it since then, and the table does not read of thirty million minutes', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy'], false); GONE74(cs[2]); room.players[2].off = 1; VERB(cs[0], { t:'demote', name:'Cy' }); assert(room.watchers.some(q => q.name === 'Cy' && !q.sock), 'set up: he is moved out in the lobby, and is not there: ' + TEXT(cs[0], 'err')); DEAL57([cs[0], cs[1]]); eq(room.started, true);
  const w = conn57('10.74.5.1'); VERB(w, { t:'join', room:'R57', name:'Eve', pass:'pw', spect: true }); VERB(cs[1], { t:'leave' }); room.players[1].here = 7; VERB(cs[0], { t:'promote', name:'Eve', seat: 2 }); eq(['name', 'off', 'gone', 'here'].map(k => room.players[1][k]).join(), 'Eve,0,0,0', 'who is there is there ' + TEXT(cs[0], 'err')); VERB(w, { t:'leave' });
  const t = Date.now(); VERB(cs[0], { t:'promote', name:'Cy', seat: 2 }); const c = room.players[1]; eq(c.name, 'Cy', TEXT(cs[0], 'err')); assert(c.off >= t && c.gone === c.off, [c.off, c.gone].join()); VERB(cs[0], { t:'leave' }); eq(room.hostToken, c.token, 'set up: there is nobody else'); const d = BACK74('Dan'); AT74(room, 300000); assert(/\| Cy has had no connection for 5 minutes\. Dan is the host now, until Cy is back\.$/.test(SYS74(d)), SYS74(d)); S.rooms.clear();
});
test('srv-2.7.5 the table reads how long it has been, also when nobody was there to take the role for a long time', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob']); GONE74(cs[0]); GONE74(cs[1]); SINCE74(room, 0, 40 * 60000); const b = BACK74('Bob'); STAYED74(room, 1); S.hostWatch(room, Date.now()); assert(/\| Ann has had no connection for 40 minutes\. Bob is the host now, until Ann is back\.$/.test(SYS74(b)), SYS74(b)); S.rooms.clear();
});
test('srv-2.7.5 a saved match that is loaded while the role is on loan: whoever has lent it has it again at their seat in the match, with a page of any age; and one who has no seat there has lent nothing', () => {
  for (const v of ['2.6.192', '2.7.7']) for (const way of ['token', 'name']) {
    let { cs, room } = TABLE74(['Ann', 'Bob']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(30, 53, 8) })); VERB(cs[0], { t:'saveMatch', name:'n' }); ({ cs, room } = room57(['Ann', 'Bob'], 'pw')); room.players[0].v = v; const t = room.players[0].token; GONE74(cs[0]); AT74(room, 300000); VERB(cs[1], { t:'loadMatch', name:'n' }); room = S.rooms.get('R57'); eq(room.started, true, TEXT(cs[1], 'err')); eq(room.hostFrom, room.players[0].token, v); eq(room.players[0].token === t, v === '2.7.7', v + ': set up'); const a = BACK74('Ann', way === 'token' ? { token: room.players[0].token, pass: undefined } : {}); eq(HOSTS74(a), 'Ann', v + ' by ' + way); S.saves.clear(); S.rooms.clear();
  }
  { let { cs, room } = TABLE74(['Ann', 'Bob']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(30, 53, 8) })); VERB(cs[0], { t:'saveMatch', name:'n' }); VERB(cs[0], { t:'leave' }); VERB(cs[1], { t:'saveMatch', name:'open' }); assert(S.saves.get('open'), TEXT(cs[1], 'err'));
    ({ cs, room } = room57(['ANN', 'Bob'], 'pw')); GONE74(cs[0]); AT74(room, 300000); VERB(cs[1], { t:'loadMatch', name:'n' }); room = S.rooms.get('R57'); eq(room.players[0].name, 'Ann', TEXT(cs[1], 'err')); eq(room.hostFrom, room.players[0].token, 'however the name was written in the lobby');
    ({ cs, room } = room57(['Ann', 'Bob'], 'pw')); GONE74(cs[0]); AT74(room, 300000); VERB(cs[1], { t:'loadMatch', name:'open' }); room = S.rooms.get('R57'); eq(room.players[0].vacant, true, TEXT(cs[1], 'err')); eq(room.hostFrom, null, 'she has left that match: the seat is open, and nobody waits for her'); S.saves.clear(); S.rooms.clear(); }
  let { cs, room } = TABLE74(['Bob', 'Cy']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(30, 53, 8) })); VERB(cs[0], { t:'saveMatch', name:'n' }); ({ cs, room } = room57(['Ann', 'Bob'], 'pw')); GONE74(cs[0]); AT74(room, 300000); VERB(cs[1], { t:'loadMatch', name:'n' }); room = S.rooms.get('R57'); eq(room.started, true, TEXT(cs[1], 'err')); eq(room.hostFrom, null); eq(HOSTS74(cs[1]), 'Bob'); S.saves.clear(); S.rooms.clear();
});
test('srv-2.7.5 an ordinary watcher at the table is no referee: the role goes on', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob']), w = conn57('10.74.6.1'); VERB(w, { t:'join', room:'R57', name:'Eve', pass:'pw', spect: true }); assert(LAST(w, 'joined'), TEXT(w, 'err')); GONE74(cs[0]); AT74(room, 300000); eq(HOSTS74(w), 'Bob'); S.rooms.clear();
});
test('srv-2.7.5 a referee at the table can do all that a host can, so the role stays where it is; when the referee has put the host out and is gone, it goes to somebody at once', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy']); room.refHash = S.passHash('ref'); const r = conn57('10.74.7.1'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); assert(LAST(r, 'joined').ref, TEXT(r, 'err')); GONE74(cs[0]); const n = SYS74(cs[1]); AT74(room, 60000); AT74(room, 900000); eq(HOSTS74(cs[1]), 'Ann'); eq(SYS74(cs[1]), n, 'and nothing is said of it');
  room.players[0].off = 1; VERB(r, { t:'kick', seat: 1 }); eq(room.players[0].vacant, true, TEXT(r, 'err')); eq(HOSTS74(cs[1]), 'Bob', 'at once, with the referee there'); assert(/\| Bob is the host now\.$/.test(SYS74(cs[1])), SYS74(cs[1])); eq(room.hostFrom, null, 'lent from nobody'); S.rooms.clear();
  /* no seat has it: the same people in the same order as when it goes on by itself, and before anybody else who is away the one it was lent from */
  { const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy', 'Di']); room.refHash = S.passHash('ref'); const r = conn57('10.74.7.3'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); room.players[1].muted = true; room.players[2].out = true; VERB(r, { t:'kick', seat: 1 }); eq(HOSTS74(cs[3]), 'Di', TEXT(r, 'err')); S.rooms.clear(); }
  { const { cs, room } = TABLE74(['Ann', 'Bob', 'Cy'], false); room.refHash = S.passHash('ref'); GONE74(cs[0]); AT74(room, 300000); eq(HOSTS74(cs[2]), 'Bob'); const r = conn57('10.74.7.5'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); VERB(r, { t:'kick', name:'Bob' }); eq(HOSTS74(cs[2]), 'Cy', TEXT(r, 'err')); assert(/\| Cy is the host now, until Ann is back\.$/.test(SYS74(cs[2])), 'still lent from her: ' + SYS74(cs[2])); const a = BACK74('Ann'); eq(HOSTS74(a), 'Ann'); S.rooms.clear(); }
  { const { cs, room } = TABLE74(['Cy', 'Ann', 'Bob'], false); room.refHash = S.passHash('ref'); room.hostToken = room.players[1].token; GONE74(cs[0]); GONE74(cs[1]); AT74(room, 300000); eq(HOSTS74(cs[2]), 'Bob'); const r = conn57('10.74.7.4'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); VERB(r, { t:'kick', name:'Bob' }); eq(HOSTS74(r), 'Ann', 'nobody is there: hers, and not the first one\u2019s who is away ' + TEXT(r, 'err')); eq(room.hostFrom, null); assert(/\| Ann is the host now\.$/.test(SYS74(r)), SYS74(r)); S.rooms.clear(); }
  { const { cs, room } = TABLE74(['Ann', 'Bob'], false); room.refHash = S.passHash('ref'); const r = conn57('10.74.7.2'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); assert(LAST(r, 'joined').ref, TEXT(r, 'err')); GONE74(cs[0]); AT74(room, 300000); eq(HOSTS74(cs[1]), 'Bob', 'in a lobby the role goes on: a saved match is loaded by somebody who sat in it, and a referee did not'); SINCE74(room, 0, 60000); VERB(r, { t:'kick', name:'Bob' }); eq(room.players.length, 1, TEXT(r, 'err')); S.hostWatch(room, Date.now()); const a = BACK74('Ann'); eq(HOSTS74(a), 'Ann'); S.rooms.clear(); }
});
test('srv-2.7.5 in a lobby too: the list says it, whoever has the role can take away the one who is gone and start; and it is the lender\'s again when they come back in time', () => {
  let { cs, room } = TABLE74(['Ann', 'Bob', 'Cy'], false); GONE74(cs[0]); AT74(room, 300000); const star = c => LAST(c, 'lobby').players.filter(p => p.host).map(p => p.name).join(); eq(star(cs[2]), 'Bob'); const a = BACK74('Ann'); eq(star(cs[2]), 'Ann'); eq(HOSTS74(a), 'Ann'); STAYED74(room, 0); GONE74(a); AT74(room, 300000); room.players[0].off = 1; VERB(cs[1], { t:'kick', name:'Ann' }); eq(room.players.map(p => p.name).join(), 'Bob,Cy', TEXT(cs[1], 'err')); DEAL57([cs[1], cs[2]]); eq(room.started, true); S.hostWatch(room, Date.now()); eq(room.hostFrom, null); eq(HOSTS74(cs[2]), 'Bob'); S.rooms.clear();
});
test('srv-2.7.5 beside the other loan, a bot that has the role for want of a person: a bot that sits down in the seat it was lent from gets nothing back; and a bot that has made the room has it again when it is back, and keeps it', () => {
  { const { cs, room } = TABLE74(['Ann', 'Bob'], false); GONE74(cs[0]); AT74(room, 300000); eq(HOSTS74(cs[1]), 'Bob'); room.players[0].off = 1; const c = conn57('10.74.4.1'); VERB(c, { t:'join', room:'R57', name:'Ann', pass:'pw', bot: true, v:'bot' }); assert(LAST(c, 'joined'), TEXT(c, 'err')); eq([room.players[0].bot, room.hostFrom, HOSTS74(cs[1])].join(), 'true,,Bob', 'the bot sits in her seat'); assert(!/host again/.test(SYS74(cs[1])), SYS74(cs[1])); S.rooms.clear(); }
  { S.rooms.clear(); const x = conn57('10.74.4.2'); VERB(x, { t:'create', room:'R57', name:'Robo', pass:'pw', lobby: true, bot: true, v:'bot' }); const room = S.rooms.get('R57'), t = room.players[0].token, b = conn57('10.74.4.3'); VERB(b, { t:'join', room:'R57', name:'Bob', pass:'pw', v:'2.7.7' }); eq(HOSTS74(b), 'Robo', 'set up: one that made the room keeps it'); STAYED74(room, 1); GONE74(x); AT74(room, 300000); eq(HOSTS74(b), 'Bob'); const y = conn57('10.74.4.4'); VERB(y, { t:'join', room:'R57', name:'Robo', token: t, bot: true, v:'bot' }); eq(HOSTS74(b), 'Robo', TEXT(y, 'err')); eq([room.hostLent, room.hostFrom].join(), 'false,', 'in its own right'); STAYED74(room, 0); room.players[0].gone = 0; GONE74(y); AT74(room, 300000); eq(HOSTS74(b), 'Bob', 'lent once more'); room.refHash = S.passHash('ref'); const r = conn57('10.74.4.6'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); VERB(r, { t:'kick', name:'Bob' }); eq([HOSTS74(r), room.hostLent, room.hostFrom].join(), 'Robo,false,', 'whoever had it on loan is put out, and there is nobody else: ' + TEXT(r, 'err')); const d = BACK74('Di'); eq(HOSTS74(d), 'Robo', 'the next one who sits down does not take it from the bot that made the room'); VERB(d, { t:'leave' }); eq(room.hostToken, t); S.rooms.clear(); }
  { const { cs, room } = TABLE74(['Ann', 'Robo', 'Rita'], false); room.players[1].bot = room.players[2].bot = true; room.refHash = S.passHash('ref'); const r = conn57('10.74.4.5'); VERB(r, { t:'join', room:'R57', name:'Judge', pass:'pw', refPass:'ref' }); VERB(r, { t:'kick', name:'Ann' }); eq([room.players.map(p => p.name).join(), HOSTS74(r), room.hostLent].join(), 'Robo,Rita,Robo,true', 'no person has a seat ' + TEXT(r, 'err')); room.hostToken = room.players[1].token; VERB(r, { t:'mute', name:'Robo' }); eq(HOSTS74(r), 'Rita', 'and from bot to bot it does not wander'); S.rooms.clear(); }
});
test('srv-2.7.5 a bot that has been put out dials again with its dead token, name and password, as its host\'s computer wakes: it does not sit down in the next game as somebody new; one that is added has no token and sits down', () => {
  const { cs, room } = TABLE74(['Ann', 'Bob', 'Robo'], false); room.players[2].bot = true; const t = room.players[2].token; GONE74(cs[2]); room.players[2].off = 1; VERB(cs[0], { t:'kick', name:'Robo' }); eq(room.players.length, 2, TEXT(cs[0], 'err'));
  const c = conn57('10.74.8.1'); VERB(c, { t:'join', room:'R57', name:'Robo', pass:'pw', token: t, bot: true, v:'bot' }); eq(LAST(c, 'err').code, 'seatGone'); eq(room.players.length, 2); VERB(c, { t:'join', room:'R57', name:'Robo', pass:'pw', bot: true, v:'bot' }); eq(room.players.length, 3, 'added'); const d = conn57('10.74.8.2'); VERB(d, { t:'join', room:'R57', name:'Dora', pass:'pw', token:'dead', v:'x' }); eq(room.players.length, 4, 'a person does, as before'); S.rooms.clear();
});
test('srv-2.7.5 what is lent stays lent over a restart, and over a match that is loaded while the lender is away', () => {
  { const { cs, room } = TABLE74(['Ann', 'Bob']), t = room.players[0].token; GONE74(cs[0]); AT74(room, 300000); const r = S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(room)))); eq(r.hostFrom, t); eq(r.hostToken, room.players[1].token); assert(r.players[0].gone > 0 && r.players[0].gone === r.players[0].off, 'everybody is gone since the restart'); S.rooms.clear(); S.rooms.set('R57', r); const b = BACK74('Bob'); eq(HOSTS74(b), 'Bob'); const a = BACK74('Ann', { token: t, pass: undefined }); eq(HOSTS74(a), 'Ann'); eq(S.roomUnsnap(JSON.parse(JSON.stringify(S.roomSnap(r)))).hostFrom, null); eq(S.roomUnsnap({ name:'x', players: [], hostFrom: 7 }).hostFrom, null, 'what is no token is nothing'); S.rooms.clear(); }
  { let { cs, room } = TABLE74(['Ann', 'Bob']); cs.forEach(c => VERB(c, { t:'board', pub: PUB57(30, 53, 8) })); VERB(cs[0], { t:'saveMatch', name:'n' }); assert(LAST(cs[0], 'matchSaved'), TEXT(cs[0], 'err')); ({ cs, room } = room57(['Ann', 'Bob'], 'pw')); const t = room.players[0].token; GONE74(cs[0]); AT74(room, 300000); eq(HOSTS74(cs[1]), 'Bob', 'set up'); VERB(cs[1], { t:'loadMatch', name:'n' }); eq(S.rooms.get('R57').started, true, TEXT(cs[1], 'err')); eq(HOSTS74(cs[1]), 'Bob', 'he has loaded it, and is the host'); const a = BACK74('Ann', { token: t, pass: undefined }); eq(HOSTS74(a), 'Ann'); S.saves.clear(); S.rooms.clear(); }
});

console.log('\n' + pass + ' passed, ' + fail + ' failed' + (fail ? '  - ' + failed.join(', ') : ''));
process.exit(fail ? 1 : 0);
