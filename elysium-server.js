#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium server — milestone 2A (rooms, shared log, tools)
   Zero dependencies: plain Node http + crypto + a hand-rolled
   WebSocket layer. Run:  node elysium-server.js [port] [client.html]
   ============================================================ */
const http   = require('http');
const crypto = require('crypto');
const fs     = require('fs');
const path   = require('path');
const os     = require('os');

const VERSION = '2.7.6';   // srv-2.7.6 (24 Dec 2026, NOTHING FALLS BETWEEN; ships with client v2.7.8): whatever passes between a seat and the rest of the world (its piles, another seat, the Edge, the table's ear) is an event with a number, kept until the seat's own copy includes it (tellAll, tell, copyIs); a page that comes back says up to where its copy is true and is told the rest in order (backFor); what a page asks for carries its own number and is taken once (takeOne), also when it asks again because the answer was lost. Nothing is sent before the request stands in the journal (elysium-journal-<n>.jsonl beside elysium-rooms.json: one line a request, a new file with every snapshot), so a killed server has forgotten nothing that it said. A saved match carries what was on its way to a seat. `ping` is answered with `pong`. It is spoken only with a page that says `num`: older pages and bots hear what they heard before.
/*@@CORE-BEGIN@@ elysium-core.js, written here by embed-core.js: edit that file and run the tool, never this copy */
const CORE=(function(){
  const VERSION='1.0.0', PLAY_V=1, PLAY_MAX=600;                                            // PLAY_MAX: a modifier with a target is about 220 characters; a field longer than this after the cleaning is dropped, and the line goes on without it

  /* ---------- What a text may hold ---------- */
  const MAX_NAME=64;                                                                        // characters of a card's name
  function cleanId(s){ return String(s || '').replace(/[^a-zA-Z0-9_-]/g,'').slice(0, 32); }                                   // a card's id, a give's id
  function cleanCard(s){ return String(s || '').replace(/[\u0000-\u001f\u007f<>=]/g,'').trim().slice(0, MAX_NAME).trim(); }         // a card's name (cut at a blank: none is left at its end). '=' too: no name has one, and without it a quote can never become an attribute's value on an old client. The quotes stay (Felix "Fix" Hessian)
  function sanHtml(s){                                                                      // a log line: <b>, <i> and the card link <b class="clog" data-cid="...">, everything else is stripped. The client cleans again as it draws (sanRemote); this protects one that forgets
    s=String(s || ''); const links=[];
    s=s.replace(/<b\s+class="clog"\s+data-cid="([^"]*)"\s*>/gi, (m, cid)=>{ links.push('<b class="clog" data-cid="'+cid.replace(/[<>"'`]/g, '')+'">'); return '\u0001'+(links.length-1)+'\u0002'; });
    s=s.replace(/<(?!\/?[bi]>)[^>]*>?/gi, '');
    return s.replace(/\u0001(\d+)\u0002/g, (m, i)=>links[+i] || '');
  }

  /* ---------- The play event, key by key (SPEC-C, sections 2 and 7) ----------
     By its shape and never by a list of kinds: a kind of play that is new needs no new server, and it is the reader that says it does not know it
     (play-unknown). A key that is unknown, of the wrong type or outside its limits is dropped and never bent to fit: a bent number would be read
     as the truth. A field whose `p` or `id` has not the shape is dropped whole. The name of a card that lies face down, or of an uncontrolled
     vampire, is taken away, whatever the sender wrote, as far as the room knows the card: by its id, on the board of the seat that is named, or on
     every board when none is; and a `by` or a `card` without an id by its name, on the sender's own copy of their board. A target without an id has no
     name. A card that lies on no board yet is the sender's to keep to themselves: a play face down has no event. */
  const shape=(v, n)=>typeof v==='string' && v.length>0 && v.length<=n && /^[A-Za-z0-9_-]+$/.test(v) ? v : undefined;
  const num=(v, lo, hi)=>typeof v==='number' && Number.isInteger(v) && v>=lo && v<=hi ? v+0 : undefined;                          // a number is a number: "7" is of the wrong type, like every other text
  const isObj=v=>!!v && typeof v==='object' && !Array.isArray(v), list=v=>Array.isArray(v) ? v : [], some=o=>Object.keys(o).length ? o : undefined;
  const disc=v=>typeof v==='string' && /^(?:[a-z]{2,12}|[A-Z]{2,12})$/.test(v) ? v : undefined;                                  // dom, DOM; flight
  const set=(o, k, v)=>{ if(v!==undefined && v!==null && v!=='') o[k]=v; return o; };
  const boards=(R, s)=>s===undefined ? (R.players || []).map((q, i)=>i+1) : [s], isHid=c=>!!c.faceDown || c.zone==='uncontrolled';
  const cards=(R, s, key)=>{ const q=(R.players || [])[s-1], P=q && q[key]; return P && Array.isArray(P.cards) ? P.cards.filter(Boolean) : []; };
  function hidden(R, seat, cid){                                                            // does the board of that seat show this card without its name? Of every seat, when none is said, and for a card that was given away (g...): it has one id at both boards. A card that is on no board the room knows hides nothing
    const on=s=>cards(R, s, 'pub').filter(c=>c.id===cid), own=on(seat); return own.length ? own.some(isHid) : /^g/.test(cid) && boards(R).some(s=>on(s).some(isHid));
  }
  function secret(R, seat, name){                                                           // a name without an id: is it that of a hidden card on the sender's own board, and of none that lies there in the open? The sender's copy (`own`) has the names. Another seat's board is never asked by name: the answer would tell the sender what lies there
    const low=x=>cleanCard(x).toLowerCase(), L=cards(R, seat, 'own').filter(c=>low(c.name)===low(name)); return L.length>0 && L.every(isHid);
  }
  function ref(R, seat, v, mine){                                                           // { cid, name } of a minion or a card; mine: one of the sender's own, which may be known by its name alone (a card from the hand has no id yet). Any other name goes with its id or not at all
    if(!isObj(v)) return undefined;
    const o={}, text=x=>typeof x==='string' ? x : '', cid=cleanId(text(v.cid)).slice(0, 16), name=cleanCard(text(v.name)); set(o, 'cid', cid);
    if(cid ? !boards(R, seat).some(s=>hidden(R, s, cid)) : mine && !secret(R, seat, name)) set(o, 'name', name);
    return some(o);
  }
  function target(R, seat, v){
    if(!isObj(v) || !shape(v.k, 12)) return undefined;
    const o={ k:v.k }; if(v.seat!==undefined){ const s=num(v.seat, 1, (R.players || []).length); if(s===undefined || R.players[s-1].spect) return undefined; o.seat=s; }
    if(v.k==='play'){ set(o, 'cid', shape(v.cid, 16)); return o.cid ? o : undefined; }                                                // the play it is at, by that play's id
    Object.assign(o, ref(R, o.seat, v)); if(v.k==='slot') delete o.name;                                                               // no seat said: looked up on every board. An uncontrolled region: never whose
    return Object.keys(o).length>1 ? o : undefined;
  }
  const levels=v=>{ const L=list(v).slice(0, 3).map(disc).filter(Boolean); return L.length ? L : undefined; };
  const targets=(R, seat, v)=>{ const L=list(v).slice(0, 4).map(x=>target(R, seat, x)).filter(Boolean); return L.length ? L : undefined; };
  function price(v){ if(!isObj(v)) return undefined; const o={}; ['b','p','c'].forEach(k=>set(o, k, num(v[k], 0, 99))); return some(o); }
  function filter(v){                                                                       // of: whom a term reaches when it names nobody, in part A's words
    if(!isObj(v)) return undefined;
    const o={}, words=(x, n)=>{ const L=list(x).slice(0, n).map(w=>typeof w==='string' ? cleanCard(w).slice(0, 24) : '').filter(Boolean); return L.length ? L : undefined; };
    set(o, 'kind', shape(v.kind, 12)); set(o, 'max', num(v.max, 0, 99)); set(o, 'noDisc', disc(v.noDisc)); set(o, 'sects', words(v.sects, 5)); set(o, 'words', words(v.words, 4)); return some(o);
  }
  function cleanPlay(R, seat, v){
    if(!isObj(v) || !shape(v.id, 16) || !shape(v.p, 12)) return null;
    const o={ v:PLAY_V, id:v.id, seat };                                                      // `v` and `seat` are the relay's own words, whatever the sender wrote
    ['on','re'].forEach(k=>set(o, k, shape(v[k], 16)));
    o.p=v.p; set(o, 'kind', shape(v.kind, 12)); set(o, 'by', ref(R, seat, v.by, true)); set(o, 'card', ref(R, seat, v.card, true));
    set(o, 'at', levels(v.at)); ['m','o'].forEach(k=>set(o, k, num(v[k], 0, 9))); set(o, 'tg', targets(R, seat, v.tg));
    ['x','n','st'].forEach(k=>set(o, k, num(v[k], -99, 99))); set(o, 'cost', price(v.cost)); set(o, 'how', shape(v.how, 12)); set(o, 'of', filter(v.of));
    set(o, 'rd', num(v.rd, 1, 99)); set(o, 'pair', num(v.pair, 0, 9)); ['free','queued'].forEach(k=>{ if(v[k]===true) o[k]=true; }); set(o, 'why', shape(v.why, 16));
    return JSON.stringify(o).length<=PLAY_MAX ? o : null;
  }
  function cleanAs(R, seat, v){                                                             // how a card on the table was played, in the event's words: on a card of `board` and of `give`
    if(!isObj(v)) return undefined;
    const o={}; set(o, 'at', levels(v.at)); ['m','o'].forEach(k=>set(o, k, num(v[k], 0, 9))); set(o, 'tg', targets(R, seat, v.tg)); set(o, 'x', num(v.x, -99, 99)); return some(o);
  }
  function cleanStep(v){ return num(v, 0, 99) || 0; }                                         // the last step of SPEC-C, section 8, that a seat reads: said at its join, 0 when it says nothing

  /* ---------- The table: one row for each message that stands here ---------- */
  const none=()=>({ out:[] }), to=(who, msg)=>({ out:[{ to:who, msg }] }), refuse=(msg, code)=>({ out:[], err:{ msg, code } });
  const withPlay=(msg, R, seat, v)=>{ const p=v===undefined ? null : cleanPlay(R, seat, v); if(p) msg.play=p; return msg; };
  const VERBS={
    log(R, seat, m, me){ return to('others', withPlay({ t:'log', who:me.name, html:sanHtml(String(m.html || '').slice(0, 4000)) }, R, seat, m.play)); },
    say(R, seat, m, me){ const i=parseInt(m.i, 10); return i>=0 && i<=15 ? to('all', withPlay({ t:'say', who:me.name, seat, i }, R, seat, m.play)) : none(); },
    chat(R, seat, m, me){
      if(R.chat===false) return refuse('Chat is disabled in this room.', 'chat');
      if(me.muted) return refuse('You are muted by the host.', 'muted');
      const msg=String(m.msg || '').trim().slice(0, 300); return msg ? to('all', { t:'chat', who:me.name, msg }) : none();
    },
    logTo(R, seat, m, me){                                                                    // one private line to one seat; no line of it for the table
      const n=m.toSeat|0, q=R.players[n-1]; if(!R.started || !q || n===seat || q.off || q.spect) return none();
      return to(n, { t:'logTo', from:me.name, html:sanHtml(String(m.html || '').slice(0, 2000)) });
    }
  };
  function relay(R, seat, m, opt){
    const f=m && Object.prototype.hasOwnProperty.call(VERBS, m.t) ? VERBS[m.t] : null; if(!f) return null;
    const me=(R.players || [])[seat-1]; return me ? f(R, seat, m, me, opt || {}) : none();
  }

  return { VERSION, VERBS, relay, cleanPlay, cleanAs, cleanStep, cleanId, cleanCard, sanHtml };
})();
/*@@CORE-END@@*/
const { sanHtml, cleanId, cleanCard } = CORE;   // what a text may hold: the board, the piles and the gives clean with the same functions as the lines
/* v2.5.68 (L1): named flags ride alongside the two positionals.
   --server-pass <p>   the door: hello/create/join require it (timing-safe, throttled)
   --referee-pass <p> (alias --admin-pass) the keys: hello {admin} grants per-connection referee/admin (inherits host gates)
   --create-policy anyone|admin   who may create rooms (default anyone)
   --trust-proxy       behind cloudflared/Caddy on LOOPBACK only: read CF-Connecting-IP /
                       X-Forwarded-For as the connection IP, restoring per-IP limits
   --trust-proxy xff   (srv-2.6.49) the same for a proxy that is NOT Cloudflare (nginx, Caddy straight to the
                       internet): CF-Connecting-IP is ignored (a client could write it and such a proxy passes it
                       on), only the rightmost X-Forwarded-For entry counts
   --bind <host>       listen address (default: all interfaces). A tunnel deployment binds
                       127.0.0.1 so the raw port is unreachable even from the LAN (plan H1-a)
   --data-dir <path>   where elysium-rooms.json / elysium-saves.json live (default: beside this
                       server file -- EXACTLY the pre-2.6.20 behavior). A hardened systemd deploy
                       points this at its ReadWritePaths dir so code can stay root-owned read-only
   --origin <list>     comma-separated WebSocket Origin allowlist (default: off = accept all,
                       the pre-2.6.21 behavior). Public deploy: --origin https://elysium.cards,null
                       ('null' keeps the downloaded file:// client working). Requests WITHOUT an
                       Origin header always pass (bots/tools -- CSWSH needs a browser, and browsers
                       always send one). Closes cross-site WS abuse-by-proxy; see PROTOCOL history
   Flags live in the mutable CFG object so the dispatch test-suite can simulate them. */
const _argv = process.argv.slice(2);
const CFG = { srvPassHash: null, adminPassHash: null, createPolicy: 'anyone', trustProxy: false, bind: null, dataDir: null, origin: null };
const _pos = [];
for(let i = 0; i < _argv.length; i++){
  const a = _argv[i];
  if(a === '--server-pass'){ CFG.srvPassHash = passHashLater(_argv[++i]); }
  else if(a === '--admin-pass' || a === '--referee-pass'){ CFG.adminPassHash = passHashLater(_argv[++i]); }   // srv-2.6.34: --referee-pass is the clearer name (a referee = spectator with host powers); the wire field stays `admin`
  else if(a === '--create-policy'){ CFG.createPolicy = _argv[++i] === 'admin' ? 'admin' : 'anyone'; }
  else if(a === '--trust-proxy'){ if(String(_argv[i + 1] || '').toLowerCase() === 'xff'){ CFG.trustProxy = 'xff'; i++; } else CFG.trustProxy = true; }   // srv-2.6.49: 'xff' = believe only X-Forwarded-For
  else if(a === '--bind'){ CFG.bind = String(_argv[++i] || '') || null; }
  else if(a === '--data-dir'){ CFG.dataDir = String(_argv[++i] || '') || null; }
  else if(a === '--origin'){ const v = String(_argv[++i] || '').trim(); CFG.origin = v ? new Set(v.split(',').map(x => x.trim()).filter(Boolean)) : null; }
  else _pos.push(a);
}
function passHashLater(v){ return { _raw: String(v || '') }; }   // crypto's passHash is declared below; resolve after definitions
const DATA_DIR = CFG.dataDir ? path.resolve(CFG.dataDir) : __dirname;   // v2.6.20: __dirname-relative was silently unwritable under ProtectSystem=strict (root-owned code dir) -- best-effort catch ate the EACCES and persistence just... didn't. Default unchanged.   (srv-2.6.50: moved up from the persistence section)
const PORT        = parseInt(_pos[0], 10) || 8123;
const CLIENT_FILE = path.resolve(__dirname, _pos[1] || 'elysium-vtes-bord.html');
const MAX_ROOMS   = 50;
const RESERVED_POPULATED = 10;      // v2.6.22: of MAX_ROOMS, at least this many slots are HELD for rooms that have ever seated a player -- an
                                    // empty-room flood (botnet resource-squatting: many IPs, 4 rooms each, sockets held open) can fill at most
                                    // MAX_ROOMS - RESERVED_POPULATED = 40 slots, so a real game can always still be created. (Johan's catch, 24 Jul.)
const NEVER_POP_GRACE_MS = 10 * 60000;   // a room that has NEVER seated anyone is reaped after this (vs the 60-min all-offline rule for real rooms)
const BOT_ROOM_GRACE_MS  = 10 * 60000;   // srv-2.6.36: a room with bots seated and no human online -- the bots live in the host's tab, so there is nothing left to come back to; the full hour is for a real table mid-match
const DESERTED_MS = 2 * 60000;      // srv-2.6.60: when all MAX_ROOMS places are taken, a room that nobody has been in for this long, and with which no game is lost, gives way to a new one (desertedRoom)
const MAX_PLAYERS = 6;
const GRACE_MS    = 30000;         // a freshly-dropped seat can't be rebound for this long (reconnect window)
const HOST_AWAY_MS = 5 * 60000;   // srv-2.7.5: a host without a line for this long holds nobody up: the role goes on (hostWatch)
const HOST_NOTE_MS = 60000;       // and for this long nothing is said of it: most lines are back within seconds
const HOST_STAY_MS = 30000;       // whoever is back for less than this has not been back: a computer that sleeps, with its lid closed, wakes for moments. Nor is the role given to them: after a break everybody comes back within half a minute, the host too
const LINE_LIVE_MS = 40000;       // a line that lives has been heard within this: it answers a ping every 30 s. So of a line that falls silent the server knows to half a minute when its player went
const MAX_SAVES   = 50;            // named match saves kept on disk (these never auto-expire)
const MAX_MSG     = 256 * 1024;        // max incoming websocket message (bytes)
const WS_GUID     = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_CONN_PER_IP = 16;          // concurrent sockets per remote IP (loopback exempt)
const MAX_CONN_PROXIED = 100;        // srv-2.6.60: ...and per address that a trusted proxy names (--trust-proxy): a whole hall may sit behind one, and nobody behind one may take the server for themselves
const CONN_FEW = 8, CONN_KEPT = 80;  // srv-2.6.60: the last CONN_KEPT places of MAX_CONN_TOTAL are for addresses that hold fewer than CONN_FEW
const MAX_CONN_TOTAL  = 400;         // absolute socket ceiling, all IPs INCLUDING loopback -- the memory guard (hosting plan H1-b; 400 > MAX_ROOMS*MAX_PLAYERS=300 so full legitimate load never trips it)
const MAX_WATCHERS    = 10;          // spectators per room (hosting plan H1-c)
const SAVES_PER_GROUP = 3;           // named saves per password group -- same passHash = same friend group, the saveList scoping rule (hosting plan H1-e / decision D4)
const SAVE_TTL_MS     = 90*24*3600000;  // a save untouched (no save/load) this long expires (D4); loadMatch refreshes touchedAt

/* Last-resort safety net: a single malformed message or a library edge case
   must never take the whole table down with it. Log and keep serving.        */
process.on('uncaughtException',  err => { console.log('[uncaught] ' + (err && err.stack || err)); try{ errAppend(serverErrRecord('uncaught', err)); }catch(e){} });   // v2.6.25 amend: the server reports on itself into the same JSONL -- survival semantics unchanged by design (rooms outlive a stray exception; snapshots + systemd are the escalation path)
process.on('unhandledRejection', err => { console.log('[unhandled] ' + (err && err.stack || err)); try{ errAppend(serverErrRecord('unhandled', err)); }catch(e){} });

/* ---------- Unbiased randomness (same rejection sampling as the client) ---------- */
function rnd(n){
  if(n <= 1) return 0;
  const lim = Math.floor(4294967296 / n) * n;
  let x;
  do { x = crypto.randomBytes(4).readUInt32BE(0); } while(x >= lim);
  return x % n;
}
function shuffle(a){ for(let i=a.length-1;i>0;i--){ const j=rnd(i+1); [a[i],a[j]]=[a[j],a[i]]; } }
function token(){ return crypto.randomBytes(12).toString('hex'); }

/* ---------- WebSocket framing ---------- */
let _hold = null;                                         // srv-2.7.6: while a request is handled, what is sent about it waits here until the journal has the request (journalAfter)
function wsSendFrame(sock, op, payload){
  if(sock.destroyed) return;
  if(_hold){ _hold.push([sock, op, payload]); return; }
  if(sock.writableLength > 2 * 1024 * 1024){              // v2.6.21: slow-reader guard -- a peer that accepts pings but never drains its
    try{ sock.destroy(); }catch(e){}                      // receive buffer would otherwise grow our send buffer without bound. 2 MB of
    return;                                               // queued frames = not a player anymore. (Harness fake socks lack the property:
  }                                                       // undefined > cap is false, so tests exercise the normal path untouched.)
  const len = payload.length;
  let head;
  if(len < 126){
    head = Buffer.from([0x80 | op, len]);
  } else if(len < 65536){
    head = Buffer.alloc(4);
    head[0] = 0x80 | op; head[1] = 126; head.writeUInt16BE(len, 2);
  } else {
    head = Buffer.alloc(10);
    head[0] = 0x80 | op; head[1] = 127;
    head.writeUInt32BE(0, 2); head.writeUInt32BE(len, 6);
  }
  try { sock.write(Buffer.concat([head, payload])); } catch(err) {}
}
function wsSend(sock, obj){
  if(_ask && obj.t === 'err' && obj.ev === undefined && sock === _ask.sock) return tell(_ask.room, _ask.p, obj);   // srv-2.7.6: a refusal is the answer to a request. It is numbered and kept like the others
  try { wsSendFrame(sock, 0x1, Buffer.from(JSON.stringify(obj))); } catch(err) {}
}
function wsClose(sock){
  wsSendFrame(sock, 0x8, Buffer.alloc(0));
  setTimeout(()=>{ try{ sock.destroy(); }catch(err){} }, 400);
}
/* Incremental frame parser: handles chunked TCP, masking, fragmentation,
   ping/pong and close. Calls cb.msg(text) / cb.ctrl() / cb.alive() / cb.close().
   srv-2.6.47 (the 16 Oct code review; a denial of service reproduced by probe first): RFC 6455's limits hold, and a
   violation ends the connection (a close frame, then the socket) -- after which nothing more is read:
   - a message has at most MAX_FRAGS frames and MAX_MSG bytes, counted as they arrive. srv-2.6.46 stored every
     fragment and re-summed them all on each frame, so a stream of EMPTY continuation frames grew without limit at
     quadratic cost: /healthz stopped answering after ~40,000 of them from one socket;
   - a control frame carries at most 125 bytes and is never fragmented (§5.5); a continuation needs an open message and
     a new message a closed one (§5.4); no RSV bit (no extension is negotiated, §5.2); no reserved opcode; and no
     binary frame -- this protocol is JSON text, and a binary message was never counted by the rate limit;
   - cb.msg and cb.ctrl may return false (the rate limit, connRateOk -- pings and pongs count there now): the
     connection is over.
   Unmasked client frames (§5.1 says to fail them) are still accepted and logged once per connection: browsers and the
   bot always mask, and this stays lenient until we know that no proxy in front of a server forwards them unmasked. */
const MAX_FRAGS = 64;    // frames per message (a browser sends one; the bot's client one)
let wsUnmaskedN = 0, wsUnmaskedAt = 0;
function wsUnmaskedNote(){                                         // counted per connection, logged at most once a minute (a busy server would otherwise log one line per connection)
  wsUnmaskedN++;
  if(Date.now() - wsUnmaskedAt < 60000) return;
  wsUnmaskedAt = Date.now();
  console.log('[ws] unmasked client frames (RFC 6455 \u00a75.1) on ' + wsUnmaskedN + ' connection(s) since start -- accepted');
}
const MAX_CTRL  = 125;   // RFC 6455 §5.5
const WS_BUF0 = 4096, WS_BUF_KEEP = 65536, WS_EMPTY = Buffer.alloc(0);
function wsAttach(sock, cb){
  // srv-2.6.49: ONE growable buffer per connection. A TCP chunk is copied in once (the buffer doubles when it is full,
  // so a frame costs O(n) however it is chunked), nothing is parsed until `need` bytes are there (the next header or the
  // whole frame), frames are read at an offset, and what was consumed is dropped by moving the rest to the front.
  // srv-2.6.48 ran Buffer.concat([buf, d]) on every chunk: one frame dripped in byte by byte cost quadratic CPU. The first
  // srv-2.6.49 build queued the chunks instead, and every tiny chunk stayed alive as its own object until the frame was
  // whole (the independent review: ~85 MB for 256 KB dripped byte by byte). A buffer that grew past WS_BUF_KEEP shrinks
  // back once it is nearly empty, so a big message does not keep its memory for the life of the connection.
  let buf = WS_EMPTY, len = 0, need = 2;
  let frags = [], fragOp = 0, fragLen = 0, dead = false, unmaskedSeen = false;
  const fail = () => { dead = true; buf = WS_EMPTY; len = 0; frags = []; wsClose(sock); };
  sock.on('data', d => {
    if(dead) return;
    if(len + d.length > buf.length){
      let cap = buf.length || WS_BUF0; while(cap < len + d.length) cap *= 2;
      cap = Math.min(cap, Math.max(len + d.length, MAX_MSG + 14));   // never past one largest frame plus its header, unless the bytes already there need more
      const nb = Buffer.allocUnsafe(cap); buf.copy(nb, 0, 0, len); buf = nb;
    }
    d.copy(buf, len); len += d.length;
    if(len < need) return;
    let pos = 0;
    while(!dead){
      need = 2;                                                     // `need` counts from the start of the frame being read (pos)
      const avail = len - pos;
      if(avail < 2) break;
      const b0 = buf[pos], b1 = buf[pos + 1];
      const fin    = (b0 & 0x80) !== 0;
      const op     =  b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      const ctrl   = (op & 0x08) !== 0;
      if((b0 & 0x70) || (ctrl ? (op > 0xA || !fin || (b1 & 0x7f) > MAX_CTRL) : op > 0x1)){ fail(); return; }
      let plen = b1 & 0x7f, off = 2;
      if(plen === 126){
        if(avail < 4){ need = 4; break; }
        plen = buf.readUInt16BE(pos + 2); off = 4;
      } else if(plen === 127){
        if(avail < 10){ need = 10; break; }
        const hi = buf.readUInt32BE(pos + 2);
        plen = buf.readUInt32BE(pos + 6); off = 10;
        if(hi !== 0 || plen > MAX_MSG){ fail(); return; }
      }
      if(plen > MAX_MSG){ fail(); return; }                         // refused at the header, before any of the payload is buffered
      let mask = null;
      if(masked){
        if(avail < off + 4){ need = off + 4; break; }
        mask = buf.subarray(pos + off, pos + off + 4); off += 4;
      }
      if(avail < off + plen){ need = off + plen; break; }
      if(!masked && !unmaskedSeen){ unmaskedSeen = true; wsUnmaskedNote(); }
      const payload = Buffer.from(buf.subarray(pos + off, pos + off + plen));   // a copy: the buffer is reused
      pos += off + plen;
      if(mask) for(let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];

      if(op === 0x8){ dead = true; cb.close(); wsClose(sock); return; }
      if(ctrl){                                                     // 0x9 ping, 0xA pong
        if(cb.ctrl && cb.ctrl() === false){ dead = true; return; }
        if(op === 0x9) wsSendFrame(sock, 0xA, payload);
        cb.alive();
        continue;
      }
      if(op === 0x0 ? !fragOp : fragOp){ fail(); return; }          // a continuation needs an open message; a new message a closed one
      if(op !== 0x0){ fragOp = op; frags = []; fragLen = 0; }
      frags.push(payload); fragLen += payload.length;
      if(frags.length > MAX_FRAGS || fragLen > MAX_MSG){ fail(); return; }
      cb.alive();
      if(fin){
        const whole = frags.length === 1 ? frags[0] : Buffer.concat(frags, fragLen);
        frags = []; fragLen = 0; fragOp = 0;
        if(cb.msg(whole.toString('utf8')) === false){ dead = true; return; }
      }
    }
    if(dead) return;
    if(pos){ if(pos < len) buf.copy(buf, 0, pos, len); len -= pos; }   // drop what was read; the frame in progress moves to the front
    if(buf.length > WS_BUF_KEEP && len <= WS_BUF0){ const nb = Buffer.allocUnsafe(WS_BUF0); buf.copy(nb, 0, 0, len); buf = nb; }
  });
  sock.on('error', ()=>cb.close());
  sock.on('close', ()=>cb.close());
  sock.on('end', ()=>{ dead = true; cb.close(); try{ sock.destroy(); }catch(err){} });   // srv-2.6.59: the other end has hung up without a close frame, as a proxy can for a browser that is gone. An HTTP server's socket stays half open then, and the table heard of it up to a minute later, when a ping had failed
}

/* ---------- Abuse protection ---------- */
const RATE_N      = 80;            // max messages per connection…
const RATE_WIN    = 10000;         // …per 10 seconds
const FAIL_MAX    = 5;             // wrong passwords per IP…
const FAIL_WIN    = 10 * 60000;    // …per 10 minutes → lockout
const CREATE_MAX  = 4;             // rooms created per IP…
const CREATE_WIN  = 60 * 60000;    // …per hour
/* srv-2.6.47: one bucket per connection for EVERYTHING the peer sends -- finished messages and control frames alike.
   srv-2.6.46 counted messages only, so a ping flood was answered pong for pong. Browsers send no pings of their own;
   they answer the server's, one every 30 s. False = over the limit: the peer is told, the connection is closed. */
function connRateOk(conn){
  conn.last = Date.now();
  conn.rate = conn.rate.filter(t => conn.last - t < RATE_WIN);
  conn.rate.push(conn.last);
  if(conn.rate.length <= RATE_N) return true;
  wsSend(conn.sock, { t:'err', msg:'Slow down — too many messages.' });
  console.log('[abuse] rate limit hit by ' + conn.ip);
  wsClose(conn.sock);
  return false;
}
const ipFails   = new Map();       // ip -> [timestamps]
const ipCreates = new Map();
const ERR_MAX      = 10;                 // B-54: client-error posts per IP...
const ERR_WIN      = 10 * 60000;         // ...per 10 minutes
const ERR_BODY_MAX = 64 * 1024;          // hard request-body cap -- the server never read bodies before this endpoint; keep it tiny and paranoid (B-63: 32 -> 64 kB, the dump budget + headroom)
const ERR_RING_MAX = 200;                // B-63: report ring depth, lockstep with the client's RING_MAX (was an inline 30)
const ERR_AGE_MS   = 60 * 24 * 3600000;  // srv-2.6.58 (#124, S2): a record in the error log lives this long, on a quiet host too (errSweep)
const ERR_LOG_MAX  = 1024 * 1024;        // rotate elysium-errors.log at 1 MB (rename to .1, clobbering the old .1)
const ERR_TOTAL_MAX= 4 * 1024 * 1024;    // .log + .1 disk guard of last resort
const ipErrs = new Map();
const ipLogAuth = new Map();   // v2.6.25 amend: failed admin-key attempts against the admin HTTP routes (log pull + maintenance; same window/max as the intake)
let maint = null;              // v2.6.26: {until: ms-epoch, msg, setAt} -- while armed, room creation pauses (admins exempt) and sys notices go out
function maintFile(){ return path.resolve(DATA_DIR, 'maintenance.json'); }
function maintActive(){
  if(maint && Date.now() >= maint.until){ maint = null; try{ fs.unlinkSync(maintFile()); }catch(e){} }   // auto-expiry: the server reopens itself
  return !!maint;
}
function maintNotice(){
  if(!maint) return '';
  const mins = Math.max(1, Math.round((maint.until - Date.now()) / 60000));
  const when = mins >= 90 ? (Math.round(mins / 60) + ' hour(s)') : (mins + ' min');
  return (maint.msg ? maint.msg + ' ' : 'Server maintenance is planned. ')
       + '(New games are paused; please finish ongoing games within ' + when + '.)';
}
function saveMaint(){ try{ fs.writeFileSync(maintFile(), JSON.stringify(maint)); }catch(e){} }
function loadMaint(){ try{ const m = JSON.parse(fs.readFileSync(maintFile(), 'utf8')); if(m && m.until > Date.now()) maint = m; else try{ fs.unlinkSync(maintFile()); }catch(e2){} }catch(e){} }   // an expired file is tidied at boot, not left lingering
function strikes(map, ip, win){
  const now = Date.now();
  const a = (map.get(ip) || []).filter(t => now - t < win);
  map.set(ip, a);
  return a.length;
}
function strike(map, ip){
  const a = map.get(ip) || [];
  a.push(Date.now());
  map.set(ip, a);
}
/* srv-2.6.50 (THE WATCHED DOOR; the bot project's security handoff of 11 Nov 2026, item 2): a stored password is a SLOW
   hash. Until srv-2.6.49 a room's, a referee's and a save's password was kept as one unsalted SHA-256, so a leaked
   elysium-rooms.json, elysium-saves.json or backup gave every weak -- and every reused -- password at dictionary speed.
   A stored hash is now
       's1$' + <the salt, 32 hex> + '$' + <scrypt(sha256hex(pass), salt), N 2^14, r 8, p 1: 64 hex>      (~40 ms each)
   - ONE salt per server, not one per room: saves are grouped by EQUAL hashes across rooms (SAVES_PER_GROUP, decision D4:
     the same password is the same friend group), and only a deterministic hash keeps that. The salt rides inside every
     hash, so nothing has to be kept beside the two data files: the first hash adopts the salt of the first s1 hash in
     elysium-saves.json or elysium-rooms.json (passSalt), and only a server that has stored none makes a new one.
   - the SHA-256 first bounds what scrypt is fed (a 256 KB password costs one SHA-256 and a scrypt of 64 bytes), and it
     makes the migration a WRAP: an old hash IS sha256hex(pass), so passUpgrade turns it into s1 as the files load and
     passBootDone writes both files at once -- no SHA-256 hash outlives the first start of this server.
   - a SUCCESS is remembered in memory, keyed by the stored hash and the fast hash (PASS_OK, at most PASS_OK_MAX): a
     reconnect, a door check or the next player into the same room costs no hash. A wrong guess always pays the full
     hash, and a quick answer can never tell a guesser that some OTHER room uses that password. The empty password (an
     open room) is no secret and is made once per salt. The process holds every plain password at its join anyway, so
     the memory holds nothing it did not have. (srv-2.6.60: a wrong guess pays only while nobody has given the right word: PASS_KNOWN below.)
   - the lockouts are read BEFORE the compare, as before (join, the door, the admin doors), so a locked-out guess hashes
     nothing. A flood of fresh guesses from many addresses still cost ~40 ms of the event loop each, until srv-2.6.60 (HASH below).
   A rollback to srv-2.6.49 cannot read an s1 hash: back the data directory up before deploying (runbook §2). */
const PASS_V = 's1$';
const PASS_RE = /^s1\$([0-9a-f]{32})\$([0-9a-f]{64})$/;
const PASS_OLD_RE = /^[0-9a-f]{64}$/;                        // srv-2.6.49's form: sha256hex(pass)
const PASS_SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const PASS_OK_MAX = 512;
const PASS_OK = new Map();                                    // stored + '|' + sha256hex(given) -> true, oldest first (a Map keeps insertion order)
const PASS_UP = new Map();                                    // the boot's memo: an old hash -> its scrypt key (most rooms share one password: the empty one)
const SHA256_EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
let passSaltHex = null, passUpgraded = 0; const passEmpty = new Map();   // a salt -> the hash of no password at all. As a rule there is one salt; two files that come from two servers have two (srv-2.6.60)
function sha256hex(s){ return crypto.createHash('sha256').update(String(s || '')).digest('hex'); }   // String(s || ''): the coercion passHash always had (undefined, null, 0 -> '')
function passSaltIn(text){ const m = /"s1\$([0-9a-f]{32})\$[0-9a-f]{64}"/.exec(String(text || '')); return m ? m[1] : null; }
function passSalt(){
  if(passSaltHex) return passSaltHex;
  for(const f of ['elysium-saves.json', 'elysium-rooms.json']){   // saves first: they outlive any table
    let t = ''; try{ t = fs.readFileSync(path.resolve(DATA_DIR, f), 'utf8'); }catch(e){}
    const salt = passSaltIn(t); if(salt){ passSaltHex = salt; return salt; }
  }
  passSaltHex = crypto.randomBytes(16).toString('hex');
  return passSaltHex;
}
/* srv-2.6.60 (the security plan's item 4): A FLOOD OF GUESSES DOES NOT STOP THE TABLES. Nobody is served while a slow hash is made, and the lockouts are per
   address: many wrong passwords at once, from many addresses, stood every table still for seconds. Now:
   1. A slow hash is made only if nothing else can answer. Whoever makes a room gives its password, and so does the first who comes in with the right one. From
      then on the right word's fast hash is remembered FOR THAT ROOM (PASS_KNOWN: in memory, in no file) and every guess is compared with it: a wrong one costs
      nothing. The server's own two passwords are known from the start. Kept by the holder and not by the stored hash, so that a quick answer still tells nobody
      that some OTHER room has that password.
   2. What is left -- a new room's password, and a room that a restart has brought back until somebody gives the right one -- takes turns: one hash, and then
      the tables have at least as long to themselves (HASH.rest, HASH.min).
   3. Whoever comes in between stands in line, HERE: the message is kept and handled when its turn comes, as if it had come then. A connection has one place, and
      what it asks last is what counts: a second `create` or `join` takes the first one's place, or takes it back if it can be answered at once. So the right password gets in
      however many others guess, nobody has to try again, and an older page or a bot needs to know nothing of it (one that waits for a second or more is told:
      `busy`). Not the thread pool's scrypt: it answers in the middle of something else (a socket that is gone, two joins at once, a room that has closed), it
      needs a limit all the same, and it shares its four threads with every file that is read or written. */
const HASH = { rest: 1, min: 25, max: 2000, line: MAX_CONN_TOTAL, raw: 16384 };   // the pause: `rest` times as long as the hash took, from `min` to `max` ms (max 0: none); line: places; raw: the longest message that is kept. An object, so that the suites can turn it
const HASH_LINE = [];                                          // { conn, raw, old }: first come, first served, one place for a connection. old: it has asked for something else since
const PASS_KNOWN = new WeakMap();                              // a room, or CFG -> { a stored hash of its: the fast hash of the right word }
let hashFree = 0, hashMs = 0, hashT = null, hashNow = null;    // from when the next one may be made; how long the last one took; the line's timer; whose turn it is
function hashLeft(){ const ms = hashFree - Date.now(); return ms > 0 && ms <= HASH.max ? ms : 0; }   // more than HASH.max: the machine's clock was set back
function hashSpent(t){ hashMs = t[0] * 1000 + t[1] / 1e6; hashFree = Date.now() + Math.min(HASH.max, Math.max(HASH.min, hashMs * HASH.rest)); hashNow = null; }
function hashTurn(conn, raw){                                  // may this message make a slow hash now? If not it is kept, and the caller returns
  if(!conn || raw === undefined || hashNow === conn || (!hashLeft() && !HASH_LINE.length)) return true;
  let at = HASH_LINE.findIndex(w => w.conn === conn);
  if(raw.length > HASH.raw || (at < 0 && HASH_LINE.length >= HASH.line)){ wsSend(conn.sock, { t:'err', code:'busy', msg:'The server is busy \u2014 try again in a moment.' }); return false; }   // no wrong password: nobody has looked at it
  if(at > -1) HASH_LINE[at] = { conn, raw }; else at = HASH_LINE.push({ conn, raw }) - 1;      // somebody who asks again keeps the place, with what was asked last
  const secs = Math.round((at + 1) * (hashMs + Math.max(HASH.min, hashMs * HASH.rest)) / 1000); if(secs > 0) wsSend(conn.sock, { t:'busy', secs });
  if(!hashT) hashT = setTimeout(hashStep, Math.max(1, hashLeft()));
  return false;
}
function hashStep(){                                           // the next in line. Who needs no hash any more goes through in the same step: the room's word is known by now, the address is locked out, the room is gone
  hashT = null;
  while(HASH_LINE.length && !hashLeft()){
    const w = HASH_LINE.shift(); if(w.conn.closed || w.conn.sock.destroyed) continue;                                 // gone
    hashNow = w.conn; try{ handle(w.conn, w.raw); } finally { hashNow = null; }
  }
  if(HASH_LINE.length && !hashT) hashT = setTimeout(hashStep, Math.max(1, hashLeft()));
}
function hashOld(conn){ const w = hashNow !== conn && HASH_LINE.find(q => q.conn === conn); if(w) w.old = true; }      // it asks for something else now: whether the earlier question keeps its place, with the new one in it, is known when the new one has been handled
function hashGone(conn){ const i = HASH_LINE.findIndex(q => q.conn === conn && q.old); if(i > -1) HASH_LINE.splice(i, 1); }
function passSame(a, b){ const x = Buffer.from(a, 'utf8'), y = Buffer.from(b, 'utf8'); return x.length === y.length && crypto.timingSafeEqual(x, y); }
function passKnow(holder, stored, fast){ let K = PASS_KNOWN.get(holder); if(!K) PASS_KNOWN.set(holder, K = new Map()); K.set(stored, fast); return stored; }
function passTry(holder, stored, given, conn, raw){            // is this the holder's word? true, false -- or null: the message stands in line, and the caller returns
  const st = String(stored || ''), fast = sha256hex(given), K = PASS_KNOWN.get(holder), right = (K && K.get(st)) || (st === passHash('') ? SHA256_EMPTY : '');
  if(right) return passSame(right, fast);
  if(PASS_RE.test(st) && fast !== SHA256_EMPTY && !PASS_OK.has(st + '|' + fast) && !hashTurn(conn, raw)) return null;
  const ok = passMatch(st, given); if(ok) passKnow(holder, st, fast); return ok;
}
function passMake(conn, word, raw){                            // the stored hash for a new room's word, or null (as above). Two words, the room's and its referee's, take two turns: the first is kept on the connection meanwhile
  const fast = sha256hex(word), made = conn.made || (conn.made = new Map()); if(fast === SHA256_EMPTY) return passHash('');
  if(!made.has(fast)){ if(!hashTurn(conn, raw)) return null; if(made.size > 3) made.clear(); made.set(fast, passHash(word)); }
  return made.get(fast);
}
function passKey(fastHex, saltHex){
  const k = () => { const t = process.hrtime(), h = crypto.scryptSync(fastHex, Buffer.from(saltHex, 'hex'), 32, PASS_SCRYPT).toString('hex'); hashSpent(process.hrtime(t)); return h; };
  if(fastHex !== SHA256_EMPTY) return k();
  if(!passEmpty.has(saltHex)) passEmpty.set(saltHex, k());
  return passEmpty.get(saltHex);
}
function passHash(s){ const salt = passSalt(); return PASS_V + salt + '$' + passKey(sha256hex(s), salt); }
function passUpgrade(stored){                                 // an old hash -> s1; anything else comes back as it was
  if(typeof stored !== 'string' || !PASS_OLD_RE.test(stored)) return stored;
  const salt = passSalt();
  let k = PASS_UP.get(stored);
  if(!k){ k = passKey(stored, salt); PASS_UP.set(stored, k); }
  passUpgraded++;
  return PASS_V + salt + '$' + k;
}
function passBootDone(){                                      // after both files have loaded: write them at once if a hash was wrapped
  if(passUpgraded){
    console.log('[boot] ' + passUpgraded + ' stored password hash(es) moved from SHA-256 to scrypt (s1) -- a rollback to srv-2.6.49 needs the data directory as it was before this start');
    snapshot(); persistSaves();
  }
  PASS_UP.clear(); passUpgraded = 0; passHash('');   // srv-2.6.60: the open rooms' empty word, made now rather than under somebody's first message
}
/* srv-2.6.47: one lockout for every admin door -- hello{admin} on the socket, the log pull and the maintenance window
   over HTTP -- read BEFORE the compare. ERR_MAX wrong keys per address per ERR_WIN; an all-loopback server (a tunnel
   without --trust-proxy: everyone is 127.0.0.1) gets the server door's 4x tolerance, so a fat-fingered guest does not
   lock the host out at once. A deliberate guest still can: --trust-proxy gives every player their own bucket. */
function adminLocked(ip){ return strikes(ipLogAuth, ip, ERR_WIN) >= (isLoopback(ip) ? ERR_MAX * 4 : ERR_MAX); }
function passMatch(stored, given){                           // srv-2.6.50: an s1 hash (above); srv-2.6.49's bare SHA-256 still compares, as only a value set in memory can be one (the suites) -- every stored one is wrapped as it loads
  const st = String(stored || ''), fast = sha256hex(given);
  let want, got, okKey = null;
  if(PASS_OLD_RE.test(st)){ want = st; got = fast; }
  else {
    const m = PASS_RE.exec(st);
    if(!m) return false;
    okKey = st + '|' + fast;
    if(PASS_OK.has(okKey)){ PASS_OK.delete(okKey); PASS_OK.set(okKey, true); return true; }   // a remembered success moves to the young end
    want = m[2]; got = passKey(fast, m[1]);
  }
  const a = Buffer.from(got, 'utf8'), b = Buffer.from(want, 'utf8');
  const ok = a.length === b.length && crypto.timingSafeEqual(a, b);
  if(ok && okKey){ PASS_OK.set(okKey, true); if(PASS_OK.size > PASS_OK_MAX) PASS_OK.delete(PASS_OK.keys().next().value); }
  return ok;
}
if(CFG.srvPassHash   && CFG.srvPassHash._raw   !== undefined) CFG.srvPassHash   = passKnow(CFG, passHash(CFG.srvPassHash._raw), sha256hex(CFG.srvPassHash._raw));     // v2.5.68: argv parsed before passHash existed. srv-2.6.60: and known, so that no guess at it costs a slow hash
if(CFG.adminPassHash && CFG.adminPassHash._raw !== undefined) CFG.adminPassHash = passKnow(CFG, passHash(CFG.adminPassHash._raw), sha256hex(CFG.adminPassHash._raw));
function isLoopback(ip){ return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'; }
function ipNet(ip){                   // srv-2.6.60: whom an address counts as. A public IPv6 address counts as its network (/64): one line gets 2^64 of them, and every limit by address was a limit on nothing. IPv4, a mapped one and the addresses of a private network stay as they are
  if(!/^[23][0-9a-f]{3}:[0-9a-f:]*$/i.test(ip)) return ip; const [a, b] = ip.toLowerCase().split('::'), A = a.split(':'), B = b ? b.split(':') : [], z = b === undefined ? 0 : 8 - A.length - B.length;
  return A.concat(Array(Math.max(0, z)).fill('0'), B).slice(0, 4).map(x => x.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}
function ipBare(v){                   // srv-2.6.49: '1.2.3.4:443' -> '1.2.3.4', '[2001:db8::7]:51234' -> '2001:db8::7' (some proxies write the port); anything else as written
  const s = String(v || '').trim();
  let m = /^\[([0-9a-fA-F:.]+)\](?::\d+)?$/.exec(s); if(m) return m[1];
  m = /^(\d{1,3}(?:\.\d{1,3}){3}):\d+$/.exec(s); if(m) return m[1];
  return s;
}
function deriveIp(remoteAddr, headers){
  // v2.5.68 (L1 --trust-proxy): ONLY when the flag is on AND the transport peer is loopback
  // (i.e. the proxy itself) do we believe forwarding headers -- a remote client sending a
  // forged CF-Connecting-IP never matches the loopback condition, so it cannot spoof.
  const ra = remoteAddr || '?';
  if(!CFG.trustProxy || !isLoopback(ra)) return ipNet(ra);
  const h = headers || {};
  const cf = CFG.trustProxy === 'xff' ? '' : ipBare(h['cf-connecting-ip']);   // srv-2.6.49: Cloudflare writes this one and a client cannot forge it through Cloudflare -- behind any other proxy it can, so `--trust-proxy xff` ignores it
  if(cf) return ipNet(cf.slice(0, 45));
  const xff = ipBare(String(h['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean).pop());   // srv-2.6.49: the RIGHTMOST entry -- the one the trusted local proxy appended. The leftmost is whatever the client sent: behind an appending proxy (nginx's $proxy_add_x_forwarded_for) every connection could claim a fresh address and walk past the per-address limits
  return xff ? ipNet(xff.slice(0, 45)) : ra;
}
/* ---------- The lobby door + room list (v2.5.68, L1+L2) ---------- */
const LOBBY_CONNS = new Set();                       // connections that said hello and are not seated -- they get roomList pushes
function doorCheck(conn, m, raw){
  // The server door. No --server-pass => open exactly as before. With it: the first
  // credentialed message (hello, or create/join carrying srvPass for deep links) unlocks
  // the CONNECTION (conn.authed). Wrong tries share one throttle bucket: per-IP when the
  // IP means something, one global bucket at 4x tolerance when everyone is loopback
  // (tunnel WITHOUT --trust-proxy) so friends aren't locked out by one fat-fingered guest.
  if(!CFG.srvPassHash || conn.authed) return true;
  const key = isLoopback(conn.ip) ? 'srv:*' : ('srv:' + conn.ip);
  const cap = isLoopback(conn.ip) ? FAIL_MAX * 4 : FAIL_MAX;
  if(strikes(ipFails, key, FAIL_WIN) >= cap){
    wsSend(conn.sock, { t:'err', msg:'Too many wrong server passwords. Wait a bit.' });
    return false;
  }
  const right = m ? passTry(CFG, CFG.srvPassHash, m.srvPass, conn, raw) : false; if(right === null) return false;   // srv-2.6.60: it stands in line
  if(right){ conn.authed = true; return true; }
  strike(ipFails, key);
  wsSend(conn.sock, { t:'err', msg:'This server requires a password.' });
  return false;
}
function helperMode(policy){          // srv-2.6.33: the create-time helper mode, read back from the stored policy (the client's helperPolicyFor() inverse)
  const p = policy || {};
  return p.tournament ? 'tournament' : (p.allowLocal === false ? 'all' : 'local');
}
function buildRoomList(){
  const out = [];
  rooms.forEach(r => {
    out.push({ room: r.name, started: !!r.started, lobby: !r.started,
               board: r.boardMode === 'classic' ? 'classic' : 'structured',   // srv-2.6.33: the table shape, so Lite can tag Full tables
               ref: !!r.refHash || undefined,                                   // srv-2.6.35: the room has a referee password
               helpers: helperMode(r.helperPolicy),
               locked: !!r.hasPass || undefined, tournLock: !!r.tournLock || undefined,
               players: r.players.filter(q => !q.vacant).length, max: MAX_PLAYERS,
               spect: (r.watchers || []).length || undefined,
               names: r.players.filter(q => !q.vacant && !q.anon).map(q => q.name) });
  });
  out.sort((a, b) => (a.started - b.started) || a.room.localeCompare(b.room));   // lobbies first
  return out;
}
function sendRoomList(conn){
  const locked = !!CFG.srvPassHash && !conn.authed;
  wsSend(conn.sock, { t:'roomList', ok: !locked, door: !!CFG.srvPassHash,
                      admin: conn.admin || undefined, srv: VERSION,
                      rooms: locked ? undefined : buildRoomList() });
}
let roomListTimer = null;
function scheduleRoomList(){
  // debounced push to every hello'd, unseated connection; dead/seated entries self-prune
  if(roomListTimer) return;
  roomListTimer = setTimeout(() => {
    roomListTimer = null;
    LOBBY_CONNS.forEach(c => {
      if(c.closed || !c.sock || c.sock.destroyed || c.room){ LOBBY_CONNS.delete(c); return; }
      sendRoomList(c);
    });
  }, 300);
}
const HELPER_KEYS = ['on','unlockPrompt','counts','passConfirm','warn','edge','hand','handReminder','pathBlood','resBlock','resVote','resCombat','modeChoice','guide','replace','auto','chatFx'];   // srv-2.6.56: +replace (client v2.6.194, every card that leaves the hand is replaced).   // srv-2.6.55: +guide, +auto (client v2.6.193, the Stage's turn guide and the seat's own bookkeeping).   // srv-2.6.37: +chatFx, the calmer chat-text animation tier (v2.6.107). THIS LIST AND THE CLIENT'S HELPER_DEFS ARE ONE CONTRACT: cleanHelperPolicy builds settings ONLY from here, so a key the client knows and this list does not is silently dropped from every host-locked policy.   // srv-2.6.24 (R1 port): +modeChoice, the pre-commit Inferior/Superior chooser   // host-lockable helpers — mirror the client's HELPER_DEFS (v2.6.15: +the three Played-tab resolvers)
function cleanHelperPolicy(raw){
  const s  = (raw && typeof raw === 'object') ? raw : {};
  const ss = (s.settings && typeof s.settings === 'object') ? s.settings : {};
  const out = { settings: {}, allowLocal: s.allowLocal !== false, tournament: !!s.tournament };
  for(const k of HELPER_KEYS) out.settings[k] = ss[k] !== false;   // default on
  return out;
}

/* ---------- Rooms ---------- */
const rooms = new Map();   // name -> { name, pass, players:[{name, token, sock, last, off}], hostToken, created }

function hostOrRef(conn, room, p){   // srv-2.6.35: the host, the server operator (hello{admin}), or this room's referee (a watcher who joined with the room's referee password)
  return !!(conn.admin || (p && p.token && p.token === room.hostToken) || (conn.ref && conn.room === room));
}
/* srv-2.7.5 (the owner's decision, 23 Dec 2026): THE ROLE GOES ON. Only the host can pass the turn or oust for a seat that has stopped, and when it was the
   host's own line that was gone, nobody could: the table stood still until the host was back or everybody had left. After HOST_AWAY_MS without a line the role goes to
   somebody who is there. It is lent: `hostFrom` is the token of the seat it came from, and when that player is back, by token or by name and password, the role is
   theirs again (`hostLent` is the other loan: a bot has it for want of a person, hostHandOn). A game with a referee at it keeps its host: there a referee can do
   all that a host can (in a lobby not: a saved match is loaded by somebody who sat in it). Looked at every five seconds, beside the match clock.
   How long: `gone` is when their line was last heard, `here` when they last came back. */
function hostNext(room, now){                                     // who takes the role: a player who is there, before one who is out of the game or whom the host has muted. now: and not one who has just come
  const there = room.players.filter(q => !q.vacant && !q.bot && q.sock && !(now && q.here && now - q.here < HOST_STAY_MS));
  return there.find(q => !q.muted && !q.out) || there.find(q => !q.muted) || there[0] || null;
}
function hostSet(room, q){ room.hostToken = q.token; room.hostLent = !!q.bot && q.token !== room.hostFrom; if(room.hostFrom === q.token) room.hostFrom = null; }   // a bot that made the room and has lent the role has it back in its own right
function hostLender(room){                                        // the player it is lent from, while they still have their seat
  const h = room.hostFrom ? room.players.find(q => q.token === room.hostFrom) : null;
  if(!h) room.hostFrom = null;
  return h || null;
}
function hostHeir(room){                                          // no seat has the role, or the one that had it gets up: a person who is there, the one it was lent from, any person, a bot
  const L = room.players.filter(q => !q.vacant && q.token); return hostNext(room) || hostLender(room) || L.find(q => !q.bot) || L[0] || null;
}
function hostUntil(room){ const h = hostLender(room); return h ? ', until ' + h.name + ' is back.' : '.'; }
function hostBack(room, p){ if(!room.hostFrom || p.token !== room.hostFrom) return false; hostSet(room, p); return true; }   // they are here again
function hostWatch(room, now){
  const h = room.players.find(q => q.token === room.hostToken), lent = hostLender(room);
  if(!h || h.sock || (room.started && (room.watchers || []).some(w => w.ref))) return;   // no seat has it: that is hostHandOn's
  const q = hostNext(room, now); if(!q) return;                    // nobody is there to take it: whoever comes back first will
  const since = h.gone || h.off || 0, away = now - since;
  if(away < HOST_AWAY_MS){
    if(away >= HOST_NOTE_MS && room.hostNoted !== since){          // once for each time they are gone
      const mins = Math.max(1, Math.round((HOST_AWAY_MS - away) / 60000)); room.hostNoted = since;
      sys(room, h.name + ' is the host and has no connection. In ' + mins + ' minute' + (mins > 1 ? 's' : '') + ' somebody else becomes the host, until ' + (lent || h).name + ' is back.');
    }
    return;
  }
  if(!lent) room.hostFrom = h.token;                               // one who has it on loan and goes as well gets nothing back: it stays lent from the first
  hostSet(room, q);
  sys(room, (h.here > since ? h.name + ' is gone again. ' : h.name + ' has had no connection for ' + Math.floor(away / 60000) + ' minutes. ') + q.name + ' is the host now' + hostUntil(room));
  console.log('[room] the host\u2019s role in "' + room.name + '" goes to ' + q.name);
  rosterUpd(room); bcastLobby(room); scheduleSnapshot(SNAP_FAST_MS);
}
/* srv-2.7.6: what a host decides for others is decided for the table as it is now. Out of a dead line it came minutes later, when somebody else might have been
   the host meanwhile: it closed a table that was playing, or took somebody out of their seat. Asked for more than ten seconds ago it is not done, and the host is told. */
const HOST_LATE_MS = 10000, HOST_NOW = new Map([['start','starting the game'],['closeRoom','closing the table'],['again','another game'],['loadMatch','loading a match'],['kick','removing a player'],['demote','moving a player to the watchers'],['promote','giving a watcher a seat'],['hostOust','ousting a player'],['hostUnoust','taking back an oust'],['hostSetPool','setting a player\u2019s pool'],['hostSetClock','setting the clock']]);
const REF_VERBS = new Set(['start','hostSetPool','hostOust','hostUnoust','setHelperPolicy','hostPass','hostSetClock','kick','closeRoom','demote','promote','mute','saveMatch','listSaves','delSave','loadMatch','again']);   // srv-2.6.35: the host-gated verbs a referee watcher may use
/* srv-2.7.3 (`again`): what a game leaves on a seat -- `test-server-dispatch.js` holds it against a seat that has never played -- and the verbs that mean nothing outside one */
const GAME_OF_SEAT = ['pub', 'pubOwn', 'pubAt', 'pubLine', 'handBlob', 'handFor', 'handNew', 'zeroAt', 'out', 'outAt', 'outAlone', 'outBy', 'outRn', 'outLeft', 'vp', 'vpSeat', 'vpLast'];
const OF_A_GAME = new Set(['board', 'handEscrow', 'bounty', 'vp', 'pass', 'decide', 'draw', 'drawCrypt', 'redeal', 'pileTop', 'pileReturn', 'shufPile', 'pileBulk', 'browse', 'pileTake', 'reveal', 'give', 'recall', 'recalled', 'ctrl']);   // the others ask for a started game themselves
function roster(room){
  return room.players.map((p, i) => ({
    seat: i + 1, name: p.name, online: !!p.sock, host: p.token === room.hostToken,
    out: !!p.out, vp: p.vp || 0, vacant: !!p.vacant, off: p.off || 0, muted: !!p.muted,
    outBy: p.out ? p.outBy || undefined : undefined, outRn: p.out ? p.outRn || undefined : undefined, outLeft: p.out && p.outLeft ? true : undefined,   // srv-2.7.3 (the results): the predator's seat, the round, and whether they gave up with pool left
    play: stepOf(p),                                 // srv-2.7.0: the last step of the play event (planning/SPEC-C-play.md, section 8) that the page or the bot in this seat reads; absent = none
    bot: p.bot || undefined                          // bot-elements exception: any player may control this seat's cards
  }));
}
function stepOf(p){ const c = p.sock ? connOf(p.sock) : null; if(c) p.play = c.play | 0; return p.vacant ? undefined : p.play || undefined; }   // it said so as it joined, and it follows the connection: through a loaded match, a promotion, a takeover. A line that is down for a moment is still the same page's
function bcast(room, obj, except){
  room.players.forEach(p => { if(p.sock && p.sock !== except) wsSend(p.sock, obj); });
  (room.watchers || []).forEach(w => { if(w.sock && w.sock !== except) wsSend(w.sock, obj); });
}
function sys(room, msg, no){ tellAll(room, { t:'sys', msg }, no); }
/* srv-2.6.36 (Johan): a room whose only remaining players are BOTS is over.
   `room.players` has never distinguished a human from a bot -- p.bot is a
   self-declaration on join (1336/1441) and only ever fed the roster's
   control-my-elements exception -- so this is the first place the server counts
   them. `humansLeft` deliberately counts seats in the ROSTER, not sockets: a
   human who drops their connection is still a player and keeps their room
   (that is what the reconnect window is for), while a human who really LEAVES
   is gone and a table of bots alone has nobody to play for. */
function humansLeft(room){ return (room.players || []).filter(q => !q.bot && !q.vacant).length; }   // srv-2.6.48: a vacant seat holds nobody (a mid-game leave vacates now)
function closeRoomNow(room, msg){
  if(!room || !rooms.has(room.name)) return false;                 // idempotent: two paths may race to close the same room
  const socks = [];
  (room.players || []).forEach(q => { if(q.sock) socks.push(q.sock); });
  (room.watchers || []).forEach(w => { if(w.sock) socks.push(w.sock); });
  bcast(room, { t:'closed', msg });                                 // say why BEFORE the door shuts -- the client tears down on this and must not try to rejoin a room that no longer exists
  rooms.delete(room.name); scheduleRoomList(); if(!_hold) journalLine({ r: room.name, x: 1 });
  socks.forEach(sk => { try{ wsClose(sk); }catch(err){} });         // each close fires drop*(), which operates on the now-detached room object: harmless, and rooms.delete is already done
  console.log('[room] "' + room.name + '" closed (' + msg + ')');
  return true;
}
/* srv-2.6.60 (a reviewer's find): lobbies that somebody had opened and left stood in everybody else's way. A room counts as one that somebody has sat
   in from the moment it is made (everPop), so the ten places that were to be kept for players never were. Now the server is full only while its rooms are: a new one gets the place of the one
   that has been empty longest -- nobody's line is up, for DESERTED_MS, and no game goes with it: a lobby, or a table where fewer than two have been dealt cards. */
function desertedRoom(){
  let best = null, since = Date.now() - DESERTED_MS; rooms.forEach(r => { const P = r.players || []; if(P.some(p => p.sock) || (r.watchers || []).some(w => w.sock) || (r.started && P.filter(p => p.game).length > 1)) return;
    const at = Math.max(r.created || 0, ...P.map(p => p.off || 0)); if(at <= since){ since = at; best = r; } }); return best;
}
function sitsAsBot(room, p){ if(!p.bot){ if(p.token === room.hostToken) room.hostLent = true; if(p.token === room.hostFrom) room.hostFrom = null; } p.bot = true; }      // a bot in a seat where a person sat: with the seat it gets the table only on loan (hostHandOn). One that comes back to its own seat was a bot before
/* srv-2.6.60 (the fuzz): somebody always holds the table. Whoever left handed the role on (dropPlayer); a host whom a referee moved to the watchers, or removed,
   took it along, and nobody could start, save or close until the referee did. The first seat still held, in the order of hostHeir. A bot that
   has it for want of a person, or because it has sat down in the seat of the one who had it (sitsAsBot), has it on loan (hostLent) and gives it to the first
   person who is there; one that made the room keeps it. The table hears who has it now, as it does when a host leaves (dropPlayer). */
function hostHandOn(room){                                     // called with every roster: whoever sits down or gets up is in one
  const at = room.players.find(q => !q.vacant && q.token && q.token === room.hostToken); if(!room.hostToken || (at && !(at.bot && room.hostLent))) return;
  const nh = hostHeir(room); if(!nh || (at && nh.bot)) return;
  hostSet(room, nh); if(!nh.bot) sys(room, nh.name + ' is the host now' + hostUntil(room));
}
function rosterUpd(room){ hostHandOn(room); endMark(room); bcast(room, { t:'roster', players: roster(room), watchers: (room.watchers || []).length, watcherList: (room.watchers || []).map(w => ({ name: w.name, muted: !!w.muted, ref: !!w.ref || undefined })) }); }
/* srv-2.7.3 (BOARD Q11): since when the game is over -- one Methuselah is left, or the time is called -- so that somebody who comes back later reads how long it
   was; and the round as the pages count it (every board says it), for when somebody was ousted. */
function endMark(room){ const over = room.started && room.players.length > 1 && (!!room.timeCalled || room.players.filter(q => !q.out).length < 2); room.endAt = over ? room.endAt || Date.now() : 0; }
function roundNow(room){ return (turnsOf(room) || { rn: 0 }).rn; }
function sinceSays(room){ return { sinceStart: room.startedAt ? Math.max(0, Date.now() - room.startedAt) : undefined, sinceEnd: room.endAt ? Math.max(0, Date.now() - room.endAt) : undefined, timeUp: room.timeCalled ? true : undefined }; }   // spans, not times: the clocks of two machines differ
/* Lobby snapshot — sent while a room waits for the host to start. Carries each
   player's claimed seat and whether they've loaded a deck, plus the spectators. */
function lobbyState(room){
  return { t:'lobby',
    seats: room.players.length,
    players: room.players.map((q, i) => ({
      idx: i + 1, name: q.name, online: !!q.sock, host: q.token === room.hostToken,
      seat: q.seatPick || null, muted: !!q.muted, bot: q.bot || undefined,
      deck: !!(q.game && q.game.deckLib && q.game.deckLib.length) })),
    watchers: (room.watchers || []).map(w => ({ name: w.name, muted: !!w.muted, ref: !!w.ref || undefined })),   // srv-2.6.35: the lobby marks referees
    again: room.again ? { by: room.again.by } : undefined };   // srv-2.7.3: this lobby comes after a game, and who has taken the table back to it
}
function bcastLobby(room){ if(!room.started) bcast(room, lobbyState(room)); }
/* Next seat in rotation, skipping ousted AND vacant (awaiting-takeover) seats. */
function nextLiveSeat(room, fromIdx){
  const n = room.players.length;
  for(let k = 1; k <= n; k++){ const c = (fromIdx + k) % n; const q = room.players[c]; if(q && !q.out && !q.vacant) return c; }
  return fromIdx;
}
/* srv-2.6.38 (bot-project spec 21 Sep, items 3 + 6): an oust needs two things the
   server did by accident or not at all. (a) THE LIVE PREDATOR: `bounty` and `hostOust`
   took the ring predecessor `(i - 1 + n) % n` without asking whether that seat was
   still in the game -- at a table where it had already been ousted, the 6 pool and
   the VP went to a dead seat and the real predator got nothing. Only `out` is skipped:
   a VACANT seat is still in the game (its deck and board wait for a replacement) and
   stays the predator, as before. Returns -1 when nobody else is left. (b) THE TURN:
   when the seat that HOLDS the turn is ousted (its own Fame, a referendum it called,
   the host's oust) the turn stayed on it, and only a hostPass could move the table.
   vacateSeat has handed the turn on in exactly this situation since it was written
   (below); an oust now does the same. The ousted seat's own late `pass` is refused by
   the v2.5.64 sender guard, so the turn can never be advanced twice. */
/* srv-2.6.48 (the 16 Oct review, B-8 + B-9): one body for both oust paths (a player's own `bounty`, the host's
   `hostOust`). The VP goes to the LIVE predator and the paying seat is remembered on the ousted one (`vpSeat`, a seat
   number -- stable now that a leave vacates), so an unoust takes back exactly what the oust gave. With the ousted
   player's automatic award off (`award` false) nothing moves and the table settles pool and VP by hand -- except under
   the tournament lock (every room the reference client creates since v2.6.116), where VP comes only from ousts: the
   VP is paid, the 6 pool stays manual. The predator's client adds the pool when it hears `bounty`. */
/* srv-2.6.57 (the rulebook, 'Ending the Game', the exception; the rules director in 1998, usenet.krcg.org/t/gc5dWGBM9Dk): Methuselahs ousted by one event go together, and each one's predator gets
   the victory point even if it goes with them -- but no pool then. The server hears of it in two messages, and with the first of them out the second one's
   point went to the seat before both, with 6 pool more. So an ousted seat stays the predator until the event is over: the next one was out of pool by then
   (its board says since when: zeroAt), or ran out within SAME_EVENT_MS, and no action has begun between the two (a block or vote counter opened, a turn
   passed: actAt). A seat whose board has not told of an empty pool counts from the moment its own oust is told; one that the host puts out by hand while it
   still has pool, or that gives up with pool left (bounty.pool), goes by no event but that (`alone`). */
const SAME_EVENT_MS = 5000;
function oustedTogether(room, x, q, now, alone){
  if(!x || !x.outAt || x.outAlone || (alone && !q.zeroAt)) return false;
  const at = q.zeroAt ? Math.min(q.zeroAt, now) : now, act = room.actAt || 0;
  return at <= x.outAt + SAME_EVENT_MS && !(act > x.outAt && at >= act);
}
function oustPredator(room, i, q, now, alone){
  const n = room.players.length;
  for(let k = 1; k < n; k++){ const c = ((i - k) % n + n) % n, x = room.players[c]; if(x && (!x.out || oustedTogether(room, x, q, now, alone))) return c; }
  return -1;
}
function ousterPays(room, i, q, award, how, left){
  const now = Date.now(), alone = !!how || !!left, pi = oustPredator(room, i, q, now, alone), pred = pi > -1 ? room.players[pi] : null;   // srv-2.6.38: the LIVE predator (q.out is already set, so q is never its own); srv-2.6.57: or the one who goes by the same event
  q.outAt = now; q.outAlone = alone && !q.zeroAt; q.outBy = pi + 1; q.outRn = roundNow(room); q.outLeft = !!left;   // srv-2.7.3: for the results
  q.vpLast = 0;                                                     // srv-2.6.55
  room.players.forEach(x => { if((x.vpLast | 0) !== i + 1 || !oustedTogether(room, x, q, now, alone)) return; x.vpLast = 0; q.vp = Math.max(0, (q.vp || 0) - 1);   // srv-2.6.57: paid as the last one, and gone by the same event
    sys(room, q.name + ' was not the last one remaining: the same event ousted them both. 1 VP less.'); });
  if(!pred){ q.vpSeat = 0; sys(room, q.name + ' was ousted' + how + '.'); return; }
  const payVp = award || !!room.tournLock;
  q.vpSeat = payVp ? pi + 1 : 0;                                    // what THIS oust paid (the review: a stale seat from an earlier oust was taken back after one that paid nothing)
  if(payVp) pred.vp = Math.min(10, (pred.vp || 0) + 1);             // rulebook: 1 VP + 6 pool to the predator
  const broke = award && (!!pred.out || (!!pred.pub && pred.pub.pool != null && (pred.pub.pool | 0) <= 0));   // srv-2.6.55 (the rulebook, 'Ending the Game', the exception): ousted at the same moment as their prey, a Methuselah gets the VP but not the 6 pool
  if(award && !broke) tell(room, pred, { t:'bounty', from: q.name });   // srv-2.7.6: kept for a predator whose line is down -- the 6 pool never came
  sys(room, q.name + ' was ousted' + how + (broke ? ' — 1 VP goes to ' + pred.name + ', who ' + (pred.out ? 'was ousted by the same event' : 'is out of pool at the same moment') + ': no 6 pool.' : award ? ' — the 6 pool bounty and 1 VP go to ' + pred.name + '.'
    : payVp ? ' — 1 VP goes to ' + pred.name + ' (tournament lock); the 6 pool is settled by hand.'
    : ' — the bounty is settled by hand.'));
  if(payVp) payLast(room, q);
}
/* srv-2.6.55: the last Methuselah remaining receives one more victory point (the rulebook, 'Ending the Game'); until now a
   table had to add it by hand. Paid by the oust that leaves one seat in the game, and remembered on it (`vpLast`), so an
   un-oust takes it back with the predator's. A vacant seat is still in the game: its deck and board wait for somebody. */
function payLast(room, q, back){              // back: the one who is left has just been returned to the game -- the pool on its board is the one it went with
  const live = room.players.filter(x => x && !x.out); if(live.length !== 1 || room.players.length < 2) return;
  if(!back && live[0].pub && live[0].pub.pool != null && (live[0].pub.pool | 0) <= 0) return;   // srv-2.6.57: out of pool at the same moment. Then nobody remains, and nobody gets the point (the rulebook, 'Ending the Game': 'if you are the last Methuselah remaining')
  live[0].vp = Math.min(10, (live[0].vp || 0) + 1); q.vpLast = room.players.indexOf(live[0]) + 1;
  sys(room, live[0].name + ' is the last Methuselah remaining: 1 more VP.');
}
function vpBack(room, q){                     // srv-2.6.48 (B-9): an unoust returns the VP its oust paid (once); the pool, client-authored, is settled by hand
  const s = q.vpSeat | 0, pr = s ? room.players[s - 1] : null; q.vpSeat = 0; q.outAt = 0; q.zeroAt = 0; q.outAlone = false; let back = '';   // srv-2.6.57: zeroAt -- what emptied the pool then is not what empties it next time
  if(pr && pr.vp > 0){ pr.vp = Math.max(0, pr.vp - 1); back = ' The 1 VP goes back from ' + pr.name + '.'; }
  room.players.forEach(x => { const la = x.vpLast ? room.players[(x.vpLast | 0) - 1] : null; x.vpLast = 0; if(!la || !(la.vp > 0)) return;   // srv-2.6.55. srv-2.6.57: whichever oust paid it -- somebody else is in the game again
    la.vp = Math.max(0, la.vp - 1); back += ' ' + la.name + ' is no longer the last one remaining: 1 VP less.'; });
  return back;
}
function outBack(room, q, says){              // an unoust, the player's own or the host's
  q.out = false; sys(room, says + vpBack(room, q));
  q.kept = (q.kept || []).filter(e => e.m.t !== 'forceOust' && !(e.m.t === 'gone' && e.m.out)); if(!q.sock) showSeat(room, q);   // srv-2.7.6: whoever has been away all the time comes back to the table they left
  const x = room.players.filter(y => y.out).sort((a, b) => (b.outAt || 0) - (a.outAt || 0))[0]; if(x && x.vpSeat) payLast(room, x, true);   // srv-2.6.57: everybody was out, and the one who returns is the only one
  rosterUpd(room); turnFromNobody(room);
}
function turnOnFromOusted(room, idx){
  if(!room.started || room.turnSeat !== idx + 1) return;
  const ni = nextLiveSeat(room, idx);
  if(ni === idx) return;                                            // nobody left to hand it to -- the game is over, leave the marker where it is
  room.turnSeat = ni + 1;
  turnTallyClear(room); tellAll(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
}
/* srv-2.6.60 (the fuzz): when nobody is left the turn stays where it was, at a seat that is out or open. If somebody plays again after that -- an oust taken back, a new deck, an open seat
   taken over, somebody new at the table -- it is theirs: only the seat that has the turn may pass it, and nobody sat there */
function turnFromNobody(room){ const q = room.started && room.players[(room.turnSeat | 0) - 1]; if(q && (q.out || q.vacant)) turnOnFromOusted(room, room.turnSeat - 1); }
/* Free a seat mid-game: the deck + public board stay (frozen) for a replacement.
   toSpectator → the controller becomes a watcher; otherwise they're disconnected. */
function vacateSeat(room, q, toSpectator){
  scheduleRoomList();                                                          // v2.5.68 L2: seat counts change
  const idx = room.players.indexOf(q);
  const sock = q.sock;
  q.kept = goodsOf(room, q).map(e => ({ n: e.n, m: e.m, live: e.live })); q.copyBy = undefined; q.seq = '';   // srv-2.7.6: what was shown or said to the one who sat here goes with them, and so does the name of their page's count: whoever sits down next could speak by it
  q.vacant = true; q.sock = null; q.off = 0;
  q.token = token();                        // orphan the seat's credential — only a takeover re-binds it
  if(shownOf(room, q) !== q.pub) showSeat(room, q);   // srv-2.7.6
  if(toSpectator && sock){
    room.watchers = room.watchers || [];
    const w = { name: q.name, sock, muted: !!q.muted, came: q.came }; room.watchers.push(w);
    const c = connOf(sock); if(c){ c.player = null; c.watch = true; c.wname = q.name; }
    wsSend(sock, lineTo(w, { t:'demoted' }, sock));
  } else if(sock){
    wsSend(sock, { t:'err', code:'kicked', msg:'You were removed from the table by the host.' });
    try{ wsClose(sock); }catch(err){}
  }
  if(room.turnSeat === idx + 1){            // the active seat was vacated — move the turn on
    const ni = nextLiveSeat(room, idx);
    room.turnSeat = ni + 1;
    turnTallyClear(room); tellAll(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
  }
  q.came = undefined;                      // srv-2.7.6: nobody has come here yet (after the watcher above has taken it along)
}
function cleanName(s){ return String(s || '').replace(/[\u0000-\u001f\u007f<>"]/g,'').trim().slice(0, 24).trim(); }   // srv-2.6.47: + the double quote -- every client draws a name inside "..." attributes (title, data-name), and one older than v2.6.163 escaped only & < > there
function cleanBy(s){ s = String(s || ''); return s.startsWith('\u2696 ') ? '\u2696 ' + cleanName(s.slice(2)) : cleanName(s); }   // srv-2.7.3: a name as the table is told it. A referee's mark stands before it and is not counted: a long name lost its end by it
function findByToken(room, tok){ return room.players.find(p => p.token === tok && !p.vacant); }
function connOf(sock){ for(const c of conns){ if(c.sock === sock) return c; } return null; }
function pageAtLeast(conn, v){                // srv-2.6.57: the version the page said at its create or join
  const n = s => String(s || '').split('.').map(x => parseInt(x, 10) || 0), a = n(conn && conn.v), b = n(v);
  for(let i = 0; i < 3; i++) if((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i];
  return true;
}
function vWarn(conn, m){
  const said = m && (typeof m.v === 'string' || typeof m.v === 'number') ? cleanName(m.v).slice(0, 12) : '';   // srv-2.6.60 (the fuzz): a version that is no word threw here, when its page had its seat already and nobody had been told
  if(conn && said) conn.v = said;
  if(conn && conn.v && conn.player) conn.player.v = conn.v;   // srv-2.6.57: and for a page whose line is down when a match is loaded (loadMatch)
  const verMM = v => String(v||'').split('.').slice(0,2).join('.');   // "2.5.31" -> "2.5": compare only major.minor so a client-only patch bump does not warn (and needs no server restart); a real major/minor drift still warns
  if(said && !(m && m.bot===true) && verMM(said) !== verMM(VERSION))   // srv-2.7.0: a bot's `v` names the wire it was written for, not a page that could be updated; the line went to the bot alone, and nobody read it
    wsSend(conn.sock, { t:'sys', msg:'⚠ Version mismatch — client v' + said + ' / server v' + VERSION + '. Update the older one.' });
}

/* ---------- A message takes effect once (srv-2.7.6; client v2.7.8) ----------
   What passes between a seat and the rest of the world -- its piles, another seat, the Edge, a word at the table -- is an EVENT. It gets a number
   (`ev`, from the counter that numbers the lines too: it follows the clock and never goes back, over a restart either) and is kept until the seat's own
   copy, its board and its sealed hand, says that it includes it (`copyN`). A copy and the events after it are the seat. A STATE (a board, the roster, the
   counters) is not kept for its own sake: a join brings the newest one. The set below decides which is which, and PROTOCOL.md says the same word.
     room.said   what everybody heard, once per room: { n, m, no }. m is the message as it went out, already cleaned; no: the seats it did not go to
     p.kept      what one seat alone was told: { n, m, own, live }. own: [seq, q], a deed of the seat's own: its page has done it already, and only a copy
                 that is older is told
     room.seqs   the last request taken (`q`) from each page at this table, by the name the page gives its own count
   Between two that know it: a page says `num` in its create or join. A bot, or an older page, is sent what it always was, without a number. */
const EVENTS = new Set(['log', 'logTo', 'chat', 'say', 'sys', 'roll', 'tool', 'turn', 'tally', 'ledgerLive', 'started', 'dealt', 'deckok', 'drew', 'revealed', 'gone', 'given', 'gave',
  'recall', 'recalled', 'ctrl', 'bounty', 'forceSetPool', 'forceOust', 'edgeTake', 'edgePass', 'revealHand', 'openHandRevoke', 'muted', 'matchSaved', 'err']);
const LINES = new Set(['turn', 'log', 'say', 'chat', 'sys', 'roll', 'tool']);   // what stands in the log as a line of its own
const TOLD = new Set(['turn', 'log', 'say', 'chat', 'tally']);           // of these the Stage makes its picture of the action under way: a page that has none is told the turn's again
const SAID_MAX = 400, SAID_BYTES = 96 * 1024, KEPT_MAX = 150, KEPT_BYTES = 48 * 1024, SEQS_MAX = 80, REDO_MAX = 200, BACK_MAX = 200;
/* Whoever sits at a page is told what was said to them, or to everybody while they were at this table, and nothing else. What has HAPPENED in the game is everybody's, whenever they come: its
   turns, its log, its counters (FACTS). What was said or shown to those who were there -- a chat line, a hand that was revealed to all -- is not told to somebody who has come since: not as an
   event, not for an empty log, not to a Stage that knows nothing, whatever the page says that it has heard. A new kind of event is of that sort until it is written down here.
     x.came   since which event the one who sits in this seat, or watches, is at this table. A player also while their line is down, for the seat is held for them; a watcher as long as their
              line is not gone for more than a minute (cameAt). It goes along when the host moves somebody (promote, demote) or loads a match, and whoever takes a seat up brings their own
     e.h      a word out of a dead line: up to which event its speaker had heard. Whoever came after that is not among those they spoke to
   What is meant for one seat goes to the person and not to the chair (earOf). Two people who come under one name with the room's password are one person here: nothing tells them apart. */
const FACTS = new Set(['turn', 'tally', 'log', 'say', 'sys', 'roll', 'tool', 'ledgerLive', 'started', 'edgeTake', 'openHandRevoke']);
function wasThere(x, e){ return FACTS.has(e.m.t) || (x.came !== undefined && (e.h === undefined ? e.n : e.h) >= x.came); }
function earOf(room, seat, name){                                         // who sits in this seat, if it is the one who was meant (name: as the speaker's page knew them). A word out of a dead line that does not say for whom it was is for nobody
  const q = room.players[(seat | 0) - 1], n = typeof name === 'string' ? cleanName(name).toLowerCase() : ''; return q && (n ? q.name.toLowerCase() === n : _since === null) ? q : null;
}
const HAD = new Set(['log', 'tally']);                                    // these a page acts on as it sends them
let _ago = null, _since = null;                                           // it was asked so many ms ago, by a page whose line was down and that had heard up to event _since
let _ask = null;                                                          // the numbered request that is being answered: { sock, room, p, by: [the page's name, q] }
function seatId(p){ return p.uid || (p.uid = newLine()); }               // a seat's own name in `no`: its place in the list moves while the lobby waits
const SIZES = new WeakMap();
function sizeOf(e){ let n = SIZES.get(e); if(!n) SIZES.set(e, n = JSON.stringify(e.m).length + 40); return n; }
function keepIn(L, e, max, bytes, stay){                                  // -> the number of the last one that had to go, 0 if none did. stay: these kinds go last, and only from a list eight times as long: a card that waits for its player is not pushed out by words
  L.push(e); let cut = 0, sum = 0; for(const x of L) sum += sizeOf(x);
  while(L.length > max || (sum > bytes && L.length > 1)){ let i = stay ? L.findIndex(x => !stay.has(x.m.t)) : 0; if(i < 0){ if(L.length <= 8 * max && sum <= 8 * bytes) break; i = 0; } const x = L.splice(i, 1)[0]; sum -= sizeOf(x); cut = Math.max(cut, x.n); }
  return cut;
}
function sayKeep(room, m, no){                                            // a word to the whole table; no: the players who are not told (whoever said it knows)
  const S = room.said = room.said || [], e = { n: newLine(), m }, last = S[S.length - 1], ids = (no || []).filter(Boolean).map(seatId); if(ids.length) e.no = ids; if(_since !== null && !FACTS.has(m.t)) e.h = _since;
  if(HAD.has(m.t) && _ask && _ask.room === room) e.by = _ask.by;              // by which request. Whoever asked has it already, unless that page died and its copy is older
  if(m.t === 'turn'){ e.was = room.turnWas || 0; room.turnWas = m.seat; }
  if(m.t === 'tally' && m.mode && m.mode !== 'combat' && last && last.m.t === 'tally' && last.m.mode === m.mode && last.m.who === m.who && last.m.ph === m.ph && !last.m.res){ S.pop(); e.pop = 1; }   // ten clicks on one counter are one step
  const cut = keepIn(S, e, SAID_MAX, SAID_BYTES); if(cut) room.saidCut = cut; note(room, 's', e); return e;
}
/* A word that comes late. What was said into a dead line reaches the table when the line is back, and by then the table can have gone on: a "No block" to the
   last action is no answer to this one. So it says up to which event its speaker had heard (`since`), when somebody else has said or done something after
   that, and every page compares it with where the table stands by its own account (wireStale in the client): written down it is in any case. Who does not
   number cannot compare, and is sent no word that the table has left behind (none ever came late there). A counter is a state: the newer one stays. */
const CONTEXT = new Set(['turn', 'tally', 'log', 'say', 'chat']), RESOLVES = 4;     // RESOLVES: the phrase "It resolves"
function meanwhile(room, who){ return _since === null ? [] : (room.said || []).filter(e => e.n > _since && CONTEXT.has(e.m.t) && (e.m.t === 'turn' || e.m.who !== who)); }
function turnSince(room){ return meanwhile(room, null).some(e => e.m.t === 'turn'); }   // the turn has gone on since: a pass was for the one that is over
function tallyLate(room, p, m){                                           // does the table have a newer counter than this one, which comes late?
  const L = meanwhile(room, p.name), T = L.filter(e => e.m.t === 'tally'), mode = m.mode || null; if(!L.length) return false; if(turnSince(room)) return true;
  if(!mode){ const e = (room.said || []).filter(x => x.m.t === 'tally' && (x.n <= _since || x.m.who === p.name)).pop(), was = e ? e.m.mode || null : null; return T.some(x => (x.m.mode || null) !== was); }   // it closes the counter that it saw, and no other
  const at = room.players[(room.turnSeat | 0) - 1], on = T.length > 0 || L.some(e => e.m.t !== 'chat' && at && at !== p && e.m.who === at.name) || L.some(e => e.m.t === 'say' && e.m.i === RESOLVES);
  return mode !== (room.tally ? room.tally.mode : null) ? on : T.length > 0;   // one is opened unless the table has gone on to something else since: another counter, 'It resolves', a word of the player whose turn it is (nobody else begins an action). A number stands only if nobody has moved it since
}
function tallyAdds(room, p, m, mode, prev){                               // srv-2.7.6: [a, b], to be added to the counter that stands; undefined: the numbers as they are; null: it comes too late, and the table has been told
  if(!p.num || !mode || !(Array.isArray(m.d) || m.open)) return undefined;
  const mv = Array.isArray(m.d) ? [intIn(m.d[0]), intIn(m.d[1])] : [intIn(m.a), intIn(m.b)], T = _since === null ? [] : meanwhile(room, p.name).filter(e => e.m.t === 'tally'), gone = !prev || turnSince(room) || T.some(e => (e.m.mode || null) !== mode);
  if(Array.isArray(m.d)){ if(prev && (m.o === undefined ? !gone : m.o === prev.o)) return mode === 'combat' && m.rd !== prev.rd ? [0, 0] : mv; }   // no o: it had opened the counter itself, and nobody had told it the number yet. Damage is this round's
  else if(prev && !gone && !(mode === 'block' && T.length)) return mode === 'vote' || mode === 'free' ? mv : mode === 'block' ? [prev.a ? 0 : mv[0], prev.b ? 0 : mv[1]] : [0, 0];   // opened twice for the same thing: the votes of both count, and stealth or intercept is one number that both have worked out
  else if(!prev && !tallyLate(room, p, m)) return undefined;
  const what = (n, side) => !n ? '' : mode === 'vote' ? (n < 0 ? '\u2212' : '') + Math.abs(n) + ' vote' + (Math.abs(n) === 1 ? '' : 's') + (side ? ' against' : ' for') : (n < 0 ? '\u2212' : '+') + Math.abs(n) + (side ? ' intercept' : ' stealth'), L = mode === 'vote' || mode === 'block' ? [what(mv[0], 0), what(mv[1], 1)].filter(Boolean) : [];
  if(L.length) sys(room, p.name + '\u2019s ' + L.join(' and ') + ' came after the ' + (mode === 'vote' ? 'vote' : 'counter') + ' was closed, and ' + (mode === 'vote' && (L.length > 1 || Math.abs(mv[0] + mv[1]) !== 1) ? 'are not in the count.' : 'is not in the count.')); return null;
}
function tallyStands(room, x, who){ if(x.sock && x.num) wsSend(x.sock, Object.assign({ t:'tally', who, ack: x.took || 0 }, room.tally || { mode: null, a: 0, b: 0, ph: 0, rd: 1 })); }   // to one page. A counter that it has asked for and that was not taken (its last life had asked for it, or it came too late) stands on that page alone until it hears this
function toPage(x, m, e){                                                 // one message to one page: a seat's, or a watcher's
  if(!e || !x.num) return wsSend(x.sock, m);
  if(!x.wait) wsSend(x.sock, Object.assign({ ev: e.n, ack: x.took || 0, had: (x.tell && !!e.by && !!_ask && _ask.p === x) ? 1 : undefined, asked: _ask && _ask.p === x && _ask.by[0] !== x.seq ? _ask.by[1] : undefined }, m));   // wait: it has just joined and has not said yet what it knows (`back`): this one is among those it is told then, in their order. asked: the number of the request that an earlier life of this page had made, and that this event is about
}
function tellAll(room, m, no){
  if(m.t === 'turn') m = Object.assign({}, m, turnNext(room, m.seat));
  const late = m.t === 'log' || m.t === 'say' || m.t === 'chat' ? meanwhile(room, m.who) : [], over = m.t !== 'chat' && late.some(e => e.m.t === 'turn' || e.m.t === 'tally' || (e.m.t === 'say' && e.m.i === RESOLVES)); if(late.length) m = Object.assign({}, m, { since: _since });
  const e = sayKeep(room, m, no), out = no || [], to = x => { if(x.sock && !out.includes(x) && (x.num || !over) && (e.h === undefined || wasThere(x, e))) toPage(x, m, e); };   // who is there now is there, but for a word out of a dead line
  room.players.forEach(to); (room.watchers || []).forEach(to); return e;
}
function tell(room, p, m, o){                                             // to one seat, and kept for it while it is away. o.own: the seat's own deed, kept and not sent (o.live: sent all the same)
  if(p.vacant && !GOODS.has(m.t)) return;                                 // an open seat: nobody is there to hear a word. Its cards and its pool wait for whoever takes it up
  if(p.bot && !p.num){ if(p.sock && !(o && o.own)) wsSend(p.sock, m); return; }   // a bot that does not number keeps its own account: nothing is kept for it
  const e = Object.assign({ n: newLine(), m }, o && o.own ? { own: o.own, live: o.live || undefined } : null), cut = keepIn(p.kept = p.kept || [], e, KEPT_MAX, KEPT_BYTES, GOODS); if(cut) p.keptCut = cut; note(room, 'k', [room.players.indexOf(p), e]);
  if(p.sock && !(e.own && !(e.live && p.num))) toPage(p, m, e); else if(!p.sock && SHOWS.has(m.t)) showSeat(room, p);   // whoever is away sends no board
}
function deed(room, p, m, live){ tell(room, p, m, { own: _ask && _ask.p === p ? _ask.by : ['', 0], live }); }   // what this seat has just done to its own table by asking for it. A copy made before that is wrong without it
function keptAfter(L, n){ return (L || []).filter(e => e.n > n && !(e.own && !e.live)); }   // what a copy that is true up to event n still lacks. The seat's own deeds it has: it was sent after them, on the same line
function copyIs(p, m){                                                    // a board or a hand has come: up to which event is it true? A page that does not say has heard what was sent to it (an older one: as it always was)
  p.copyN = p.num && Number.isFinite(m.heard) ? Math.min(m.heard, lineLast) : lineLast; p.copyBy = p.num && p.seq ? [p.seq, intIn(m.asked)] : undefined;   // copyBy: by which page, after how many requests of its own
  if(p.kept) p.kept = keptAfter(p.kept, p.copyN); _copied = p;
}
let _copied = null;                                                       // whose copy has come with the request under way (jRec): one that was refused has brought none
function turnAt(room, n){ const e = (room.said || []).find(x => x.n > n && x.m.t === 'turn'); return (e ? e.was : room.turnSeat) || null; }   // whose turn it was when event n was heard
function toldOf(room, x, n, what){                                        // the turn's words up to n, for a Stage that knows nothing (TOLD), or for an empty log (LINES)
  const S = (room.said || []).filter(e => e.n <= n && what.has(e.m.t)); let i = 0; S.forEach((e, k) => { if(e.m.t === 'turn') i = k; }); return S.slice(i).filter(e => wasThere(x, e)).map(e => Object.assign({ ev: e.n }, e.m));
}
function linesOf(room, x, L, n){                                          // the lines that a log lacks which was true up to L.heard; without one: this turn's
  if(!L || typeof L !== 'object') return undefined; if(!Number.isFinite(L.heard)) return toldOf(room, x, n, LINES);
  return (room.said || []).filter(e => e.n > L.heard && e.n <= n && LINES.has(e.m.t) && wasThere(x, e) && !(e.no && e.no.includes(x.uid) && !(e.by && e.no[0] === x.uid && !byPage(e.by, L.was, intIn(L.q))))).map(e => Object.assign({ ev: e.n }, e.m));
}
function isNum(sock){ const c = connOf(sock); return !!(c && c.num); }
function lineTo(x, msg, sock){                                            // a page takes a place: from here on it is numbered, or not. Nothing numbered goes to it before its `back`
  if(x.came === undefined) x.came = newLine();                              // somebody new at this table (wasThere)
  x.num = isNum(sock); x.took = 0; x.seq = ''; x.wait = x.num; x.from = lineLast; if(x.num){ msg.num = 1; msg.heard = x.copyN || x.from; if(x.copyN && x.copyBy) msg.myPubBy = x.copyBy; } return msg;
}
const SEQ_RE = /^[a-z0-9]{4,16}$/;
function byPage(by, page, q){ return !!by && !!by[0] && !!page && ((by[0] === page && by[1] <= q) || by[2] === page); }   // by: [the page that asked, its number, the later life of it that brought it]. Was it done on this page's table when it had asked q times? A page that brings what an earlier life had asked for began with a table on which that was done
function pageIn(v){ return typeof v === 'string' && SEQ_RE.test(v) ? v : ''; }   // the name that a page gives its own count
function tookBy(room, name, q){                                           // the last request taken from this page. q: and now this one
  const M = room.seqs = room.seqs || new Map(); if(q === undefined) return M.get(name) || 0; M.delete(name); M.set(name, q); if(M.size > SEQS_MAX){ const here = new Set(room.players.concat(room.watchers || []).map(x => x.seq)); for(const k of M.keys()){ if(M.size <= SEQS_MAX) break; if(!here.has(k)) M.delete(k); } } return q;   // never one that somebody at this table goes by: a page that makes up names would push out another one's count, and what that one asks for again would be done twice
}
function taken(room, x, m){                                               // has this request of a page that numbers been taken before? If not, it is now. m.s: it was asked by an earlier life of the page
  const q = intIn(m.q), name = pageIn(m.s) || x.seq; if(!name || q <= tookBy(room, name)) return true; tookBy(room, name, q); note(room, 'q', [name, q]); if(name === x.seq) x.took = q; return false;
}
function edgeSince(room, p, n){ const me = room.players.indexOf(p) + 1; return (room.said || []).some(e => e.n > n && e.m.t === 'edgeTake' && e.m.bySeat !== me); }   // has another seat taken the Edge since?
/* What there is one of (srv-2.7.6). There is one Edge and one count of rounds and turns, and every page kept its own account of them: a seat's board says whether
   that seat has the Edge, and every page counted the turns that it heard of. Two accounts that differ have no judge. An Undo that crossed with a pass, a board that
   was made before its answer came, and two seats had the Edge until somebody took it again; whoever was told of the same turns twice counted them twice, and the
   higher count won. So the server keeps the account of both.
     the Edge   goes to whoever takes it or is given it, and is nobody's when its holder's own board says so (burned, released, undone) or its holder is out. The others
                are shown that and nothing else (shownOf). A board is believed only if its page knew of the last change when it made it (edgeSays); a page that knows
                and says that it has what somebody else has is told who has it.
     the turns  are counted where they are told: each `turn` carries its number (tn, rn), so a page that hears it twice reads the same. */
function edgeSeat(room){                                                  // the seat that has it, or null. A room from an older server's file, or from an older save: what the newest board says
  if(room.edgeAt === undefined){ const q = room.players.filter(x => x.pub && x.pub.edge && !x.out).sort((a, b) => (b.pubAt || 0) - (a.pubAt || 0))[0]; edgeTo(room, q, q ? q.copyN : 0); }
  return room.edgeAt ? room.players.find(q => q.uid === room.edgeAt) || null : null;
}
function edgeTo(room, q, n, by){ room.edgeAt = q ? seatId(q) : 0; room.edgeN = n || 0; room.edgeBy = by ? by.join('.') : ''; }   // n: by which event, by: by which request
function edgeOff(room, p){ if(edgeSeat(room) === p) edgeTo(room, null, lineLast, _ask && _ask.p === p ? _ask.by : null); }     // its holder is out
function edgeSays(room, p, has){                                          // a board of this seat has come
  const h = edgeSeat(room), B = p.copyBy, by = (room.edgeBy || '').split('.'), knew = (room.edgeN || 0) <= (p.copyN || 0) || (!!B && byPage([by[0], by[1] | 0, by[2]], B[0], B[1]));
  if(!knew || (h === p) === has) return;                                  // what it has not heard yet is on its way to it
  if(!h || !has) edgeTo(room, has ? p : null, Math.max(room.edgeN || 0, p.copyN || 0), B);
  else if(p.bot && !p.num && !(p.pub || {}).edge) GAME_HANDLERS.edgeTake(null, room, p, {});   // a bot older than v0.6.200 takes it by saying so on its board, and by nothing else
  else tell(room, p, { t:'edgeTake', bySeat: room.players.indexOf(h) + 1 });
}
function turnsOf(room){                                                   // the count as it stands. Not known in a room from an older server's file: then the highest one on the boards. Nobody has one: every page counts by itself, as ever
  if(room.tn === undefined){ const b = room.players.map(q => q.pub || {}).filter(x => x.tn > 0 && x.rn > 0).sort((a, b) => b.tn - a.tn)[0]; if(!b) return null; room.tn = b.tn; room.rn = b.rn; }
  return { tn: room.tn, rn: room.rn };
}
function turnNext(room, seat){                                            // a turn begins: a round is over when it comes to the first seat that is still in the game
  const c = room.started ? turnsOf(room) : null; if(!c) return null; const first = room.players.findIndex(q => !q.out) + 1, many = room.players.filter(q => !q.out).length > 1;
  room.rn = !c.tn ? 1 : Math.min(9999, c.rn + (many && seat === first ? 1 : 0)); room.tn = Math.min(9999, c.tn + 1); return turnsOf(room);
}
/* What the others are shown of a seat: its board, and what has happened to the Edge, its pool and its cards since that board was made. The page hears of it all by
   the events, and its own copy stays as it came, true up to its number. But the page's next board can be an evening away, and until then the table read two
   holders of the Edge, and the pool and the cards of somebody who was out. */
function shownOf(room, q){
  const pub = q.pub; if(!pub) return pub; const n = q.copyN || 0, L = (q.kept || []).filter(e => e.n > n && SHOWS.has(e.m.t)), has = room.started ? edgeSeat(room) === q : !!pub.edge; if(!L.length && has === !!pub.edge) return pub;
  let edge = has, pool = pub.pool, cards = pub.cards, counts = pub.counts, at = null; L.sort((a, b) => a.n - b.n).forEach(e => { const m = e.m;
    if(m.t === 'edgePass') at = m.pos; else if(m.t === 'forceSetPool') pool = m.val; else if(m.t === 'bounty') pool += pool > 0 ? 6 : 0;
    else if(m.t === 'forceOust' || m.out){ edge = false; pool = 0; counts = Object.assign({}, counts, { hand: 0 }); cards = cards.filter(c => c.owner || c.controller).map(c => !c.owner || c.zone === 'ash' || c.zone === 'burned' ? c : Object.assign({}, c, { zone: c.kind === 'crypt' ? 'burned' : 'ash' })); }
    else if(m.cards) cards = cards.filter(c => !m.cards.some(k => k.id === c.id)); });
  const T = (pub.tokens || []).filter(t => t.type !== 'edge' || (edge && !at)).concat(edge && at ? { type:'edge', x: at.x, y: at.y } : []); return Object.assign({}, pub, { edge, pool, cards, counts, tokens: T.length ? T : undefined });
}
const SHOWS = new Set(['edgeTake', 'edgePass', 'gone', 'forceSetPool', 'bounty', 'forceOust']);
function showSeat(room, q){ if(room.started && q.pub) bcast(room, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: shownOf(room, q) }, q.sock); }   // nobody has sent a board, and this one is another
const GOODS = new Set(['dealt', 'drew', 'revealed', 'gone', 'given', 'gave', 'recalled', 'ctrl', 'bounty', 'forceSetPool', 'forceOust', 'edgeTake', 'edgePass']);
function unDrawn(L){                                                      // a card that was drawn after the copy and has left that table again (given away, put back, or sent home by an oust) has come and gone: neither is told. The card is known by the number of the event that brought it, and in a match that is saved that number is another one
  const id = e => 'n' + e.n.toString(36), left = new Set([].concat(...L.map(e => e.m.t === 'gave' ? [e.m.cid] : e.m.t === 'gone' && Array.isArray(e.m.cards) ? e.m.cards.map(c => c.id) : []))), both = new Set(L.filter(e => e.m.t === 'drew' && left.has(id(e))).map(id));
  return !both.size ? L : L.filter(e => !(e.m.t === 'drew' && both.has(id(e))) && !(e.m.t === 'gave' && both.has(e.m.cid))).map(e => e.m.t === 'gone' && Array.isArray(e.m.cards) ? Object.assign({}, e, { m: Object.assign({}, e.m, { cards: e.m.cards.filter(c => !both.has(c.id)) }) }) : e);
}
function goodsOf(room, p){                                                // what belongs to the seat and is not in its copy yet, whoever sits in it: its cards, its pool, the Edge. Not what was shown or said to the one who sat there
  const n = p.copyN || 0, L = unDrawn((p.kept || []).filter(e => e.n > n && GOODS.has(e.m.t) && !(e.m.t === 'edgeTake' && edgeSeat(room) !== p)).map(e => e.m.t === 'forceOust' && (p.redo || []).some(x => x.startsWith(e.n + '.') && x.endsWith(':pileBulk')) ? Object.assign({}, e, { m: { t:'gone', out: true } }) : e));   // an oust that its page has carried out: the cards are in the piles already, and are not to be sent there once more
  return edgeSeat(room) !== p && ((p.pubOwn || {}).edge || L.some(e => e.m.t === 'edgePass')) ? L.concat({ n: newLine(), m: { t:'gone', edge: true } }) : L;   // somebody else has it by now
}
function rebase(p, L, done){                                              // the copy counts from this moment (a match that is loaded: what was said that evening is gone). What had not reached it yet comes after it, under new numbers, and what its page had answered to it already (done) stays answered
  p.copyN = newLine(); p.copyBy = undefined; p.keptCut = 0; p.redo = [];
  p.kept = L.map(e => { const n = newLine(), at = e.n + '.'; (Array.isArray(done) ? done : []).forEach(x => { if(String(x).startsWith(at)) p.redo.push(n + '.' + String(x).slice(at.length)); }); return { n, m: e.m, own: e.own ? ['', 0] : undefined, live: e.live }; });
}
function takeOne(conn, m){                                                // a request of a seat. A numbered one is taken once, whichever line brings it
  const room = conn.room, p = conn.player; if(!room || !p) return;
  if(p.num && m.q !== undefined){
    if(taken(room, p, m)) return;
    if(typeof m.re === 'string' && m.re.length < 40){ const R = p.redo = p.redo || [], re = m.re + ':' + String(m.t).slice(0, 20); if(R.includes(re)){ if(m.t === 'tally') tallyStands(room, p, p.name); return; } R.push(re); if(R.length > REDO_MAX) R.shift(); note(room, 're', [room.players.indexOf(p), re]); }   // said while the page went through one event; it died, and its next life goes through the same one. With the verb: a life that finds the table changed may say something else there (its seat is out by now, and the card it is dealt goes back)
    _ask = { sock: conn.sock, room, p, by: pageIn(m.s) && pageIn(m.s) !== p.seq ? [pageIn(m.s), intIn(m.q), p.seq] : [p.seq, intIn(m.q)] };      // by: the page that asked, its number; and the one that has brought it, if that is a later life of it
  }
  try { const h = Object.prototype.hasOwnProperty.call(GAME_HANDLERS, m.t) ? GAME_HANDLERS[m.t] : null; if(h) h(conn, room, p, m); else m.t = 'none'; } finally { _ask = null; }   // unknown verbs are ignored, exactly as the old else-less chain did
}
/* The room goes back to its lobby for another game with the same people (`again`, srv-2.7.2). To be called when the last game has been taken off the room, and
   before any page is told (joinReply, watchReply). What was said, kept and shown in that game ends here, and so does what a seat was still owed: a page that
   comes back, now or in the middle of the next game, is told of nothing before `anew`. The last request taken from each page stays, for the pages count on;
   the journal needs nothing of its own: a verb it does not know writes the room down whole. */
function wireNewGame(room){
  const n = room.anew = newLine(); room.said = []; room.saidCut = 0; room.turnWas = 0; ['tn', 'rn', 'edgeAt', 'edgeN', 'edgeBy'].forEach(k => { delete room[k]; });
  room.players.forEach(p => { Object.assign(p, { kept: [], keptCut: 0, redo: undefined, asked: undefined, copyN: n, copyBy: undefined, tell: false }); });
}
const BACK_NOT = new Set(['back', 'ping', 'create', 'join', 'hello', 'leave']);
const EYES_MS = 60000, EYES_WERE = new WeakMap();                         // EYES_WERE: who was watching when the last server ended -> since when this one runs
function seated(room, w){ if(room.eyes && w.seq) room.eyes.delete(w.seq); return w; }   // a watcher gets a seat: from now on the seat knows since when they are here, and when they leave it they have left
function cameAt(room, x, was){                                            // since when has this watcher been here? A watcher has no token, so its page's name for its own count, which nobody else knows, says that it was here before. Whoever has just come is told nothing that was said before that, whatever it asks for. One whose line was gone for more than a minute (the table was told that they stopped watching) hears what has happened since, but not what was said or shown to those who were there
  const M = room.eyes = room.eyes || new Map(), o = (was && M.get(was)) || (x.seq && M.get(x.seq)) || undefined /* its own name: the server knew it already when its line broke, before it had been told */, at = o ? o[0] : x.came; const gone = o && (o[2] || EYES_WERE.get(o)); if(o && !(gone && Date.now() - gone > EYES_MS)) x.came = o[1];   // o: [the first event of its time here, x.came, since when its line is gone]
  if(was) M.delete(was); if(x.seq){ M.delete(x.seq); M.set(x.seq, [at, x.came, 0]); while(M.size > SEQS_MAX) M.delete(M.keys().next().value); } return at;
}
function backFor(conn, room, x, m){                                      // the answer to `back`: x is a seat or a watcher
  if(!x || !x.num || !x.wait) return;
  const name = pageIn(m.seq), was = pageIn(m.was), q = intIn(m.q), S = room.said || [], me = x.uid; let heard = Number.isFinite(m.heard) ? m.heard : x.from;
  x.seq = name; x.took = name ? tookBy(room, name) : 0; if(!x.token) heard = Math.max(heard, cameAt(room, x, was));
  const brought = new Map(); (Array.isArray(m.list) ? m.list : []).slice(0, BACK_MAX).forEach(x => { const s = x && typeof x === 'object' && x.t !== 'chat' ? pageIn(x.s) : ''; if(s) brought.set(s, Math.max(brought.get(s) || 0, intIn(x.q))); }); const came = by => !!by && !!by[0] && by[1] <= (brought.get(by[0]) || 0);
  const has = by => byPage(by, was, q) || byPage(by, name, Infinity) || came(by);   /* the copy that counts was made by the page that asked for this, after it had asked. Or this very page asked, since it took that copy up: its line broke before it had been told. Or (brought) the copy comes out of a browser's entry that holds requests of an earlier life: it was written after they had been asked, so all that this life had asked until then is on it. With the server's copy only chat comes along */
  const mine = e => e.no && me && e.no.includes(me) ? !(e.by && e.no[0] === me && !has(e.by)) : !!e.own && !e.live && has(e.own), G = m.log && typeof m.log === 'object' ? m.log : null, lacks = by => !!G && !came(by) && !byPage(by, name, Infinity) && !byPage(by, G.was, intIn(G.q));
  const had = e => !has(e.by) ? 0 : e.m.t === 'log' && lacks(e.by) ? 2 : m.told ? 1 : 0;   // a line or a counter of its own, and the copy has what it led to. A Stage that knows nothing reads it all the same, in its place (1), and a log that lacks the line gets it (2)
  const L = S.filter(e => e.n > heard && wasThere(x, e) && (!mine(e) || had(e))).concat((x.kept || []).filter(e => e.n > heard && !mine(e))).sort((a, b) => a.n - b.n);
  wsSend(x.sock, { t:'said', ack: x.took || 0, turn: turnAt(room, heard), now: room.turnSeat || null, ...(room.started ? { ...turnsOf(room), edge: room.players.indexOf(edgeSeat(room)) + 1 } : null), upto: L.length ? L[L.length - 1].n : 0, at: Date.now(), lost: heard < Math.max(room.saidCut || 0, x.keptCut || 0) || undefined, list: m.told ? toldOf(room, x, heard, TOLD) : undefined, lines: x.token ? linesOf(room, x, m.log, heard) : undefined });
  if((x.kept || []).some(e => e.m.t === 'dealt')) DEALT.set(x, x.sock);        // this page has the cards of the deal, or is given them now: they are not dealt anew (redeal)
  L.forEach(e => wsSend(x.sock, Object.assign({ ev: e.n, ack: x.took || 0, had: had(e) || undefined }, e.m))); x.wait = false; x.tell = !!m.told;
  const Q = (Array.isArray(m.list) ? m.list : []).slice(0, BACK_MAX); for(let i = 0; conn.rate && i < Q.length; i += 5) conn.rate.push(conn.last);   // the list is no way round the rate limit: it costs a fifth of what its requests would
  Q.forEach(q => {
    if(!q || typeof q !== 'object' || typeof q.t !== 'string' || BACK_NOT.has(q.t)) return;
    const y = conn.watch ? watcherOf(conn) : conn.player; if(!y || (q.t !== 'chat' && (y !== x || y.wait || heard < (room.anew || 0)))) return; if(!q.s) q.s = name;   // the table has changed since this was asked, or a request before it in the list has changed it (a match was loaded, the room went back to its lobby): a move belongs to the game it was made in, a word to the people
    _ago = Number.isFinite(q.ago) && q.ago > 0 ? q.ago : 0; _since = Number.isFinite(q.h) ? q.h : heard;
    if(_ago > HOST_LATE_MS && HOST_NOW.has(q.t)){ const s = Math.round(_ago / 1000); _ago = _since = null; if(!taken(room, x, q)) wsSend(x.sock, { t:'err', msg:'Not done: ' + HOST_NOW.get(q.t) + '. It came ' + (s < 90 ? s + ' seconds' : Math.round(s / 60) + ' minutes') + ' late, and the table has gone on.' }); return; }
    try { if(x.token) takeOne(conn, q); else watcherSays(conn, q); } catch(err){ console.log('[error] a request sent again threw on a "' + q.t + '": ' + (err && err.message)); } finally { _ago = _since = null; }
  }); x.tell = false;
  if((conn.watch ? watcherOf(conn) : conn.player) !== x || conn.room !== room || !room.started) return;
  if(room.tally || room.tally === null) tallyStands(room, x, '');   // the counters and the piles as they stand, last of all: what came before them moved them, and so did what this page has just said. A counter that it had closed into the dead line opened again on its own Stage, and nobody could go on
  if(x.game) wsSend(x.sock, Object.assign({ t:'pileN' }, pileCounts(x.game)));
}
function watcherOf(conn){ return ((conn.room && conn.room.watchers) || []).find(w => w.sock === conn.sock); }
function watcherSays(conn, m){                                            // spectators may only chat
  const room = conn.room, w = watcherOf(conn);
  if(w && w.num && m.q !== undefined && taken(room, w, m)) return;
  if(conn.ref && REF_VERBS.has(m.t)){                                       // srv-2.6.35: a referee is a watcher with the host's verbs -- a pseudo-p carries the name for sys lines and the q===p guards
    const rp = { name: '\u2696 ' + conn.wname, token: null, ref: true, watcher: true };
    const h = Object.prototype.hasOwnProperty.call(GAME_HANDLERS, m.t) ? GAME_HANDLERS[m.t] : null; if(h) h(conn, room, rp, m);
    return;
  }
  if(m.t === 'chat'){
    if(room.chat === false || room.specChat === false)
      return wsSend(conn.sock, { t:'err', msg:'Chat is off for spectators in this room.' });
    if(w && w.muted) return wsSend(conn.sock, { t:'err', msg:'You are muted by the host.' });
    const msg = String(m.msg || '').trim().slice(0, 300);
    if(msg) tellAll(room, { t:'chat', who: '👁 ' + conn.wname, msg });
  } else if(m.t === 'leave'){
    dropWatcher(conn, true);
  } else {
    wsSend(conn.sock, { t:'err', msg:'Spectators can only chat.' });
  }
}

let lineLast = 0;
function newLine(){ return lineLast = Math.max(lineLast + 1, Date.now()); }   // srv-2.6.57: a number for each line that a seat gets, greater than all before it, over a restart too. The copy of a seat keeps the number of the line it came by (pubLine), so a returning page can tell without any clock whether another one has played the seat since
function joinReply(sock, room, p){
  const msg = { t:'joined', room: room.name, token: p.token, you: p.name,
                seat: room.players.indexOf(p) + 1, players: roster(room) };
  if(p.game) Object.assign(msg, pileCounts(p.game));   // your deck is still alive server-side
  if(room.turnSeat) msg.turn = room.turnSeat;
  if(room.matchEnd) msg.matchEnd = room.matchEnd;
  msg.again = true; if(room.started) Object.assign(msg, sinceSays(room));   // srv-2.7.3: this server knows `again`; and how long the game has gone on
  msg.reactSecs = room.reactSecs || 5;
  if(room.tableView) msg.tableView = room.tableView;
  if(room.l3shape) msg.l3shape = room.l3shape;
  msg.boardMode = room.boardMode || 'structured';
  if(room.tableSetup) msg.tableSetup = true;           // srv-2.6.44
  if(room.tableLayout) msg.tableLayout = room.tableLayout;   // srv-2.6.46: the free board's layout ('large'); absent = standard
  if(room.tournLock) msg.tournLock = true;             // v2.5.64: the client can surface the lock (e.g. in the lobby)
  msg.chat = room.chat !== false; msg.specChat = room.specChat !== false;
  msg.srv = VERSION; msg.core = CORE.VERSION; msg.play = true;   // srv-2.7.0: the relay's version, and that the play event gets through
  msg.watchers = (room.watchers || []).length;
  msg.lobby = !room.started;
  if(room.escrowSalt) msg.escrowSalt = room.escrowSalt;
  msg.helperPolicy = room.helperPolicy || cleanHelperPolicy(null);
  if(p.handBlob) msg.handBlob = p.handBlob;     // your encrypted hand, restorable even after cleared storage
  msg.hasPass = !!room.hasPass;                 // srv-2.6.57: a room without a password keeps no hand, and the page need not ask for one
  msg.line = p.line = newLine(); if(p.pubLine) msg.myPubLine = p.pubLine;
  if(!p.copyN) p.copyN = msg.line; seatId(p); lineTo(p, msg, sock);   // srv-2.7.6: `num`, and `heard`, up to which event the copy below is true
  if(p.pubOwn || p.pub){ msg.myPub = p.pubOwn || p.pub; if(p.pubAt) msg.myPubAge = Math.max(0, Date.now() - p.pubAt); }   // srv-2.6.57: how long ago this board came in, in ms -- the page may hold a newer copy of its own, or an older one
  wsSend(sock, msg);
  if(maintActive()) wsSend(sock, { t:'sys', msg: maintNotice() });   // v2.6.26: late joiners hear about the drain too
  if(room.botcfg) wsSend(sock, Object.assign({ t:'botcfg' }, room.botcfg));   // srv-2.6.43: the table's bot tempo reaches a late joiner -- a bot seated mid-game must get it, and bots are added in the LOBBY, so this sits before the lobby return
  if(!room.started){ wsSend(sock, lobbyState(room)); return; }   // a waiting lobby — no boards to push yet
  /* Newcomers get everyone's current public boards */
  room.players.forEach(q => {
    if(q !== p && q.pub) wsSend(sock, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: shownOf(room, q) });
  });
  if(!p.num && (room.tally || (room.tally === null && !p.bot))) wsSend(sock, Object.assign({ t:'tally', who: '' }, room.tally || { mode: null, a: 0, b: 0, ph: 0, rd: 1 }));   // srv-2.7.6: a page that numbers gets them after what it has missed (backFor). v2.6.11: a live resolver survives a reconnect / late join. srv-2.6.57: and one that was closed while the line was down is closed on that page too; undefined: nobody knows, after a restart from an older snapshot (a bot keeps its own account of what it has begun, and hears what it always has)
}

/* srv-2.6.57: what somebody who watches is told -- at the join, and when a match is loaded into the lobby they were in */
function watchReply(sock, room, w){
  const msg = { t:'joined', room: room.name, spect: true, ref: w.ref || undefined, you: w.name,
                players: roster(room), watchers: (room.watchers || []).length,
                chat: room.chat !== false, specChat: room.specChat !== false, tournLock: room.tournLock || undefined, hasPass: !!room.hasPass,
                srv: VERSION, core: CORE.VERSION, play: true, reactSecs: room.reactSecs || 5, tableView: room.tableView || undefined, l3shape: room.l3shape || undefined, boardMode: room.boardMode || undefined, tableSetup: room.tableSetup || undefined, tableLayout: room.tableLayout || undefined, lobby: !room.started,
                helperPolicy: room.helperPolicy || cleanHelperPolicy(null) };   // srv-2.6.55: a spectator hears the table's helper policy like a seated player -- without it their client fell back on its own Tournament mode setting (on in a fresh browser) and showed no action, block, vote or combat at all
  if(room.escrowSalt) msg.escrowSalt = room.escrowSalt;
  if(room.turnSeat) msg.turn = room.turnSeat;
  if(room.matchEnd) msg.matchEnd = room.matchEnd;
  msg.again = true; if(room.started) Object.assign(msg, sinceSays(room));   // srv-2.7.3
  wsSend(sock, lineTo(w, msg, sock));
  if(maintActive()) wsSend(sock, { t:'sys', msg: maintNotice() });   // v2.6.26: late joiners hear about the drain too
  if(!room.started){ wsSend(sock, lobbyState(room)); return; }
  room.players.forEach(q => { if(q.pub) wsSend(sock, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: shownOf(room, q) }); });
  if(room.tally && !w.num) wsSend(sock, Object.assign({ t:'tally', who: '' }, room.tally));   // srv-2.6.55: and the counts of what is going on, as a rejoining player gets them (v2.6.11)
}

/* ---------- Server-side game state (milestone 2B.1) ----------
   The hidden piles live here. Clients never receive library/crypt
   contents except through explicit, owner-only verbs (draw, browse). */
const MAX_PILE = 250, MAX_PUB_CARDS = 400;

/* srv-2.7.6: what a page says of its own cards and counts, read before anything is changed. A thing that is no word is no id and one that is no number is 0: neither may throw when half of a request is done. */
function cidIn(v){ return typeof v === 'string' ? cleanId(v).slice(0, 16) : ''; }
function intIn(v){ return typeof v === 'number' ? v | 0 : 0; }
function cleanSym(s){ return cleanCard(String(s || '').replace(/["']/g,'')); }   // srv-2.6.47: a clan or path name never holds a quote
function cleanBorn(b){                                             // srv-2.7.4: { kind: 'vampire' | 'ally', cap, clan, sect, disc }, on a card of a board and on one that is given
  if(!b || typeof b !== 'object' || Array.isArray(b) || !/^(?:vampire|ally)$/.test(b.kind)) return undefined;
  const word = s => typeof s === 'string' ? cleanSym(s).slice(0, 40).trim() || undefined : undefined;
  return { kind: b.kind, cap: Number.isFinite(+b.cap) && b.cap !== null ? Math.max(0, Math.min(20, Math.round(+b.cap))) : undefined, clan: word(b.clan), sect: word(b.sect),
           disc: Array.isArray(b.disc) ? b.disc.slice(0, 12).filter(d => typeof d === 'string' && /^[a-z]{3,6}$/i.test(d)) : undefined };
}
function expandDeck(list){
  const out = [];
  if(Array.isArray(list)) for(const e of list){
    if(!e) continue;
    const name = cleanCard(e.name);
    const qty  = Math.max(1, Math.min(parseInt(e.qty, 10) || 1, 90));   // v2.6.25 amend: lockstep with client parseDeck -- VTES has no per-card copy limit, 90 = the library ceiling; MAX_PILE (250) stays the total backstop
    if(!name) continue;
    for(let i = 0; i < qty && out.length < MAX_PILE; i++) out.push(name);
  }
  return out;
}
function pileCounts(g){ return { lib: g.lib.length, crypt: g.crypt.length }; }
function pileSorted(pile){ return [...pile].sort((a, b) => a.localeCompare(b, 'en')); }   // srv-2.6.53: a search lists the pile by name, never in its order
function pileAnnounce(room, p, msg){ if(room && room.started) sys(room, msg); }       // srv-2.6.53: a look into a hidden pile is the server's to tell the table (in a lobby there is no table yet)
const DEALT = new WeakMap();   // srv-2.7.3: seat -> the line its cards went out on (redeal). Of this process alone, so no field of the seat
function dealNow(p, room){
  const g = p.game;
  g.lib   = [...g.deckLib];   shuffle(g.lib);
  g.crypt = [...g.deckCrypt]; shuffle(g.crypt);
  const hand = [], unc = [];
  for(let i = 0; i < 7 && g.lib.length;   i++) hand.push(g.lib.pop());
  if(!room || room.boardMode !== 'classic') for(let i = 0; i < 4 && g.crypt.length; i++) unc.push(g.crypt.pop());
  DEALT.set(p, p.sock); p.kept = [];                                                            // srv-2.7.6: a new deal: nothing that came before it is of any use
  tell(room, p, Object.assign({ t:'dealt', deckName: g.deckName, hand, unc }, pileCounts(g)));
}
function sendDrew(room, p, zone, kind, name, extra){
  tell(room, p, Object.assign({ t:'drew', zone, kind, name }, extra || {}, pileCounts(p.game)));
}
/* Defense in depth: re-filter the public board server-side so hidden
   info can never be relayed even if a client "forgets" to strip it. */
const PUB_ZONES = ['ready','torpor','uncontrolled','ash','burned'];
const AS_ROOM = { players: Array.from({ length: MAX_PLAYERS }, () => ({})) };   // a board is cleaned without its table: the seats a card may have been put at are the ones there can be
function xy(v){ return Math.max(-20000, Math.min(20000, Math.round(+v) || 0)); }   // srv-2.6.60 (the fuzz): a place on the felt (1004 x 616). A number too big for JSON (1e999) lay on every page as null, and on the disk as another place than here
/* srv-2.7.6: what the turn has used, and the numbers a player has set by hand (PROTOCOL.md section 6, `use`). own: the seat's own copy also keeps what its
   hand still waits for, which names cards, and its Stage's books (`way`); that is passed on to nobody. */
function cleanUse(u, own){
  if(!u || typeof u !== 'object') return undefined;
  const n = (v, hi) => Math.max(0, Math.min(hi, parseInt(v, 10) || 0)), three = L => Array.isArray(L) && L.length === 3 ? L.map(v => n(v, 99)) : undefined, D = u.due && typeof u.due === 'object' ? u.due : null, out = {};
  const put = (k, v) => { if(v !== undefined && v !== 0 && v !== false) out[k] = v; };
  put('used', three(u.used)); put('acts', three(u.acts)); put('max', n(u.max, 99)); put('trifle', !!u.trifle); put('bonus', n(u.bonus, 9)); put('due', D ? { oot: n(D.oot, 9), tri: n(D.tri, 1), oot2: n(D.oot2, 9), tri2: n(D.tri2, 1), ev: n(D.ev, 1) } : undefined); put('aim', !!u.aim);
  if(own){ put('owed', Array.isArray(u.owed) && u.owed.length ? u.owed.slice(0, 30).map(e => cleanNote(e, 0)).filter(e => e && typeof e === 'object') : undefined); put('hold', !!u.hold); put('repl', n(u.repl, 20)); put('way', u.way && typeof u.way === 'object' ? wayFits(cleanNote(u.way, -9)) : undefined);
    put('uses', Array.isArray(u.uses) && u.uses.length ? u.uses.slice(-60).map(e => cleanNote(e, 0)).filter(e => e && typeof e === 'object') : undefined); }
  return Object.keys(out).length ? out : undefined;
}
function wayFits(w){ const fits = o => JSON.stringify(o).length <= 24000, less = (...K) => { const o = Object.assign({}, w); K.forEach(k => delete o[k]); return o; }; return !w || fits(w) ? w : [less('d'), less('s'), less('d', 's')].find(fits); }   // the books of an action that a card in play gives are nested deep; and they have an end
function cleanNote(v, deep){                                              // a small piece of a page's own bookkeeping, as plain data
  if(typeof v === 'string') return v.replace(/[\u0000-\u001f\u007f<>]/g, '').slice(0, deep < 0 ? 900 : 300); if(typeof v === 'number') return Number.isFinite(v) ? v : 0; if(typeof v === 'boolean' || v === null) return v; if(!v || typeof v !== 'object' || deep > 3) return undefined;
  if(Array.isArray(v)) return v.slice(0, 20).map(x => cleanNote(x, deep + 1));
  const o = {}; Object.keys(v).filter(k => /^[A-Za-z0-9:_-]{1,40}$/.test(k) && k !== '__proto__').slice(0, deep < 0 ? 40 : 24).forEach(k => { const x = cleanNote(v[k], deep + 1); if(x !== undefined) o[k] = x; }); return o;
}
function sanitizePub(pub, keepHidden){
  if(!pub || typeof pub !== 'object') return null;
  const out = {
    deckName: keepHidden ? cleanCard(pub.deckName) : '',    // owner's own pubOwn keeps the name; never relay it to opponents
    pool:  Math.max(-99, Math.min(999, parseInt(pub.pool, 10) || 0)),
    edge:  !!pub.edge,
    clan:  (typeof pub.clan === 'string' && pub.clan) ? (cleanSym(pub.clan).slice(0, 40).trim() || undefined) : undefined,   // v2.5.62: majority-clan / path symbol for the opponent pool globes — sent by the client for ages, silently dropped by this whitelist (hotseat always worked; online never did). srv-2.6.47: cleanSym -- the review's probe ran script through this field on v2.6.162 (the pool globe's alt="..." title="...")
    phase: Math.max(-1, Math.min(9, parseInt(pub.phase, 10) ?? -1)),
    tn: (parseInt(pub.tn, 10) > 0) ? Math.min(9999, parseInt(pub.tn, 10)) : undefined,   // srv-2.6.45 (cli-2.6.149): the table's Turn / Round count as this client holds it -- a client that reloads or
    rn: (parseInt(pub.rn, 10) > 0) ? Math.min(9999, parseInt(pub.rn, 10)) : undefined,   // reconnects mid-game takes it from the boards (and from its own stored copy); this whitelist dropped it
    use: cleanUse(pub.use, keepHidden),                                                  // srv-2.7.6
    bw: Math.max(300, Math.min(10000, parseInt(pub.bw, 10) || 1200)),
    bh: Math.max(200, Math.min(10000, parseInt(pub.bh, 10) || 700)),
    counts: {
      hand:    Math.max(0, Math.min(99,  parseInt(pub.counts && pub.counts.hand, 10)    || 0)),
      library: Math.max(0, Math.min(999, parseInt(pub.counts && pub.counts.library, 10) || 0)),
      crypt:   Math.max(0, Math.min(999, parseInt(pub.counts && pub.counts.crypt, 10)   || 0))
    },
    cards: []
  };
  if(pub.target && typeof pub.target === 'object'){
    const ts = parseInt(pub.target.seat, 10), tc = cleanId(String(pub.target.cid || '')).slice(0, 16);   // srv-2.6.47: ids are id-shaped (cleanId)
    if(ts >= 1 && ts <= MAX_PLAYERS && tc) out.target = { seat: ts, cid: tc };   // v2.5.61 (review Finding 2): keyed to the constant so a raised seat cap can't silently stop relaying target markers for seat 7+
  }
  if(Array.isArray(pub.tokens)){                       // v2.5.62: felt tokens (the Edge) + the pool-globe position — exported by the client since the token family landed, but this whitelist predates them and dropped the field, so online opponents saw neither the Edge token nor globe moves (the default L4 globe circle is client-local). Hotseat pubs bypass the server, which is why everything "worked offline".
    const toks = [];
    for(const t of pub.tokens.slice(0, 8)){            // generous cap: today it's at most edge + pool
      if(!t || typeof t !== 'object') continue;
      const ty = String(t.type || '').toLowerCase();
      if(!/^[a-z0-9_-]{1,16}$/.test(ty)) continue;     // type is a client-side TOKEN_DEFS key ('edge', 'pool', future family members)
      toks.push({ type: ty,
                  x: Math.max(-2000, Math.min(4000, Math.round(+t.x) || 0)),
                  y: Math.max(-2000, Math.min(4000, Math.round(+t.y) || 0)) });   // canonical 1004x616 board coords, wide clamp for off-felt parking
    }
    if(toks.length) out.tokens = toks;
  }
  const cards = Array.isArray(pub.cards) ? pub.cards.slice(0, MAX_PUB_CARDS) : [];
  for(const c of cards){
    if(!c || !PUB_ZONES.includes(c.zone)) continue;     // hand/library/crypt never relay
    out.cards.push({
      id: cleanId(c.id).slice(0, 16),                                                            // srv-2.6.47: cleanId -- the client's 'c12', mintGid's 'g...', the bots' 'bot3_x1y2' all fit
      name: (c.faceDown && !keepHidden) ? undefined : cleanCard(c.name) || undefined,
      kind: c.kind === 'crypt' ? 'crypt' : 'lib',
      zone: c.zone,
      x: xy(c.x), y: xy(c.y),
      locked: !!c.locked || undefined,
      faceDown: !!c.faceDown || undefined,
      blood: Math.max(0, Math.min(99, parseInt(c.blood, 10) || 0)) || undefined,
      blue:  Math.max(0, Math.min(99, parseInt(c.blue, 10)  || 0)) || undefined,
      green: Math.max(0, Math.min(99, parseInt(c.green, 10) || 0)) || undefined,
      counters: Array.isArray(c.counters) ? c.counters.slice(0, 12).map(cleanCard).filter(Boolean) : undefined,
      owner: c.owner ? cleanName(c.owner) : undefined,                                           // srv-2.6.47: a player name, cleaned like one
      controller: c.controller ? cleanName(c.controller) : undefined,
      host: c.host ? cleanId(String(c.host)).slice(0, 16) : undefined,
      attached: Array.isArray(c.attached) ? c.attached.slice(0, 30).map(a => cleanId(String(a)).slice(0, 16)) : undefined,
      actSt: (c.actSt === 'played' || c.actSt === 'resolved') ? c.actSt : undefined,             // v2.5.62: Played-tab action batching for opponents' cards (client sent it; whitelist dropped it)
      _avSeq: (+c._avSeq > 0 && +c._avSeq < 1e15) ? Math.round(+c._avSeq) : undefined, // v2.5.62: wall-clock play order — the cross-seat Played-tab interleave was broken online without it
      path: c.path ? (cleanSym(String(c.path)).slice(0, 40).trim() || undefined) : undefined,          // v2.5.62: chosen-path badge on remote cards (crypt-only + chosen-only enforced client-side per the v2.5.72 merge decision)
      born: (c.faceDown && !keepHidden) ? undefined : cleanBorn(c.born),                         // srv-2.7.4: a library card that has become a minion (The Embrace): what it counts as
      converted: (c.converted && !(c.faceDown && !keepHidden)) ? true : undefined,               // srv-2.7.6: ... or that its player has made a vampire by hand
      sup: (typeof c.sup === 'string' && /^[a-z]{3}$/i.test(c.sup)) ? c.sup.toLowerCase() : undefined, // v2.5.62: superior-discipline trigram badge on remote library cards
      as: (c.as === undefined || (c.faceDown && !keepHidden)) ? undefined : CORE.cleanAs(AS_ROOM, 1, c.as)   // srv-2.7.0: how the card on the table was played, in the play event's words; it goes the way of the name
    });
  }
  return out;
}

/* ---------- The resource ledger (v2.5.65) ----------
   Server-AUTHORED history of the game's hard resources, derived by diffing each
   started-game `board` push against the seat's previous sanitized pub. The client
   never writes these lines -- it only requests them (ledgerGet) -- so unlike the
   free-text log they cannot be forged or omitted by a modified client. Coverage
   is exactly the pub surface: pool, the Edge, cards entering/leaving/changing
   zone, lock/unlock, face up/down, blood/blue/green and named counters. What has
   no pub footprint (hand contents, private notes) is invisible here BY DESIGN --
   see elysium-anticheat-draft.md section 5. Attribution note: a change caused by
   another player via the `ctrl` verb is applied by the OWNER's client and lands
   in the owner's next push, so the row names the owner, not the instigator. */
const LEDGER_CAP = 800;
function ledgerAdd(room, seat, name, line){
  if(!room.ledger) room.ledger = [];
  const row = { t: Date.now(), seat, name: String(name || '').slice(0, 32), line: String(line || '').slice(0, 200) }; room.ledger.push(row); note(room, 'l', row);
  if(room.ledger.length > LEDGER_CAP) room.ledger.splice(0, room.ledger.length - LEDGER_CAP);
}
function ledgerDiff(room, p, prev, next, mark){
  if(!prev || !next) return [];                                  // first push after (re)join or load = baseline, nothing to compare
  const seat = room.players.indexOf(p) + 1, rows = [];
  if(prev.pool !== next.pool)
    rows.push('pool ' + prev.pool + ' \u2192 ' + next.pool + ' (' + (next.pool > prev.pool ? '+' : '') + (next.pool - prev.pool) + ')');
  if(!!prev.edge !== !!next.edge)
    rows.push(next.edge ? 'claimed the Edge' : 'released the Edge');
  const keyed = cs => new Map((cs || []).filter(c => c && c.id).map(c => [c.id, c]));   // id-less cards cannot be tracked across pushes
  const pm = keyed(prev.cards), nm = keyed(next.cards);
  const nameOf = c => c.name || (c.kind === 'crypt' ? 'a face-down crypt card' : 'a face-down card');
  for(const [id, c] of nm){
    const o = pm.get(id);
    if(!o){ rows.push('put ' + nameOf(c) + ' in play (' + c.zone + ')'); continue; }
    if(o.zone !== c.zone)               rows.push(nameOf(c) + ': ' + o.zone + ' \u2192 ' + c.zone);
    if(!!o.locked !== !!c.locked)       rows.push((c.locked ? 'locked ' : 'unlocked ') + nameOf(c));
    if(!!o.faceDown !== !!c.faceDown)   rows.push(c.faceDown ? ('turned ' + nameOf(o) + ' face down') : ('revealed ' + nameOf(c)));
    if((o.blood || 0) !== (c.blood || 0)) rows.push(nameOf(c) + ': blood ' + (o.blood || 0) + ' \u2192 ' + (c.blood || 0));
    if((o.blue  || 0) !== (c.blue  || 0)) rows.push(nameOf(c) + ': blue counters '  + (o.blue  || 0) + ' \u2192 ' + (c.blue  || 0));
    if((o.green || 0) !== (c.green || 0)) rows.push(nameOf(c) + ': green counters ' + (o.green || 0) + ' \u2192 ' + (c.green || 0));
    const ca = (o.counters || []).join(', '), cb = (c.counters || []).join(', ');
    if(ca !== cb) rows.push(nameOf(c) + ': counters [' + (cb || '\u2014') + ']');
  }
  for(const [id, o] of pm) if(!nm.has(id)) rows.push('removed ' + nameOf(o) + ' (from ' + o.zone + ')');
  const added = rows.slice(0, 40).map(l => (mark || '') + l);   // per-push cap so one bombed pub cannot flush the whole ring; v2.5.67: the caller's mark ('↩ undo: ') lands in BOTH the ring and the stream
  for(const line of added) ledgerAdd(room, seat, p.name, line);
  return added;                                                  // v2.5.66: the caller live-streams these to the other seats
}

/* ---------- Per-connection message handling ---------- */
function fxCard(o){                                   // sanitise an FX card payload before relaying (only public fields; face-down never carries a name)
  if(!o || typeof o !== 'object') return null;
  const kind = (o.kind === 'crypt') ? 'crypt' : 'lib';
  const faceDown = !!o.faceDown;
  const name = faceDown ? '' : cleanCard(o.name);   // srv-2.6.47 (the independent review): cleaned like every card field (it went out raw, < > " = and all; the clients escape it, this is the second lock)
  return { name, kind, faceDown };
}
// In-game message dispatch. One handler per verb (signature: conn, room, p, m). Order-independent;
// add a verb by adding a key. Runs inside handle()'s try, so a throw lands in its catch.
/* srv-2.6.39 (THE COMBAT STEPS CARRY STATE): the combat round's shared state, merged field by
   field under the v2.6.17 rule -- an ABSENT field preserves the room's value while the mode stays
   combat (prev = the same-mode tally, null after a mode change -> fresh defaults). A CHANGED rd
   starts a fresh round for every absent per-round field: the rulebook resets range to close each
   round unless an effect set it for this one (nx carries into rng with rl = 1). The client's
   tallyCombatMerge and hotBridge.tallyIn run this same rule, field for field. */
/* srv-2.6.42 (NOTHING OUTLIVES A TURN): the resolver's shared state (Block / Vote / Combat / Free counters) never
   survives a turn change -- the SERVER owns the turn, so the server clears it, before the turn broadcast, on every
   path that moves the turn (pass, oust, start). Clients used to clear it themselves (v2.6.137: the new turn's
   client sent the close), which missed the case where the new turn belongs to a BOT: no human sent anything. */
function turnTallyClear(room){
  if(!room || !room.tally) return;
  room.tally = null;
  tellAll(room, { t:'tally', who:'', mode:null, a:0, b:0, ph:0, rd:1 });
}
const TALLY_CMB_KEYS = ['rng', 'rl', 'nx', 'pr', 'sp', 'ce', 'sa', 'sb', 'xa', 'xb', 'pa', 'pb', 'ga', 'gb', 'ea', 'eb'];   // srv-2.6.41: + ga/gb aggravated damage dealt by the acting / opposing side this round, ea/eb environmental damage the side inflicts EVERY round (Carrion Crows-class; it survives a new round)
const TALLY_CMB0 = { rng:'close', rl:0, nx:'', pr:null, sp:1, ce:0, sa:'', sb:'', xa:0, xb:0, pa:0, pb:0, ga:0, gb:0, ea:0, eb:0 };
function tallyCombat(m, prev){
  const P = prev || TALLY_CMB0;
  const newRound = !!(prev && ('rd' in m) && (Math.max(1, Math.min(99, (m.rd | 0) || 1)) !== (prev.rd | 0 || 1)));
  const base = newRound ? Object.assign({}, TALLY_CMB0, P.nx ? { rng: P.nx, rl: 1 } : {}, { ea: P.ea | 0, eb: P.eb | 0 }) : P;   // srv-2.6.41: environmental damage lasts the whole combat
  const n = (v, lo, hi) => Math.max(lo, Math.min(hi, v | 0));
  const lab = v => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, 40);
  const f = {
    rng: v => (v === 'long' ? 'long' : 'close'), rl: v => (v ? 1 : 0), nx: v => ((v === 'close' || v === 'long') ? v : ''),
    pr: v => ((v === 'continue' || v === 'end') ? v : null), sp: v => n(v || 1, 1, 9), ce: v => (v ? 1 : 0),
    sa: lab, sb: lab, xa: v => n(v, 0, 9), xb: v => n(v, 0, 9), pa: v => n(v, 0, 99), pb: v => n(v, 0, 99),
    ga: v => n(v, 0, 99), gb: v => n(v, 0, 99), ea: v => n(v, 0, 99), eb: v => n(v, 0, 99)
  };
  const out = {};
  for(const k of TALLY_CMB_KEYS) out[k] = (k in m) ? f[k](m[k]) : (base[k] === undefined ? TALLY_CMB0[k] : base[k]);
  return out;
}
const BOT_STATICS = new Set(['/elysium-bot.js', '/elysium-cardfx.json', '/elysium-cards.json', '/elysium-cards.js', '/elysium-twd-profile.json', '/elysium-twd-archetypes.json']);   // srv-2.6.28 + srv-2.6.43: the hosted bot files, EXACT req.url match (see the route)
/* srv-2.6.43 (the bot project's spec-bot-tempo-2026-09-27): the table's BOT TEMPO. The players' main
   complaint about bots is the wait -- every block, reaction, vote and combat step a bot asks a human runs on
   a fixed clock. The humans own that clock now: any seated human may set it, at any time, and it applies to
   every bot at the table. Stored on the room (room.botcfg) so a bot seated later gets it (joinReply), the
   same late-joiner rule as the shared tally. A partial write keeps the absent field (the v2.6.17 rule: two
   humans changing different settings at once cannot undo each other); a table with none yet merges onto
   Standard / 3 s. Nothing valid = nothing stored, nothing sent. The client's botCfgMerge and the hotseat
   bridge's botcfgIn run this same rule, field for field (a suite test drives all three with the same
   random writes). What a bot DOES with it is the bot project's part; a bot that never reads it keeps its
   own clocks, exactly as before. */
const BOTCFG_TEMPOS = ['standard', 'adaptive', 'turn'];
const BOTCFG0 = { tempo: 'standard', waitSecs: 3 };
function botcfgMerge(tempo, waitSecs, prev){
  const P = prev || BOTCFG0;
  const tOk = typeof tempo === 'string' && BOTCFG_TEMPOS.indexOf(tempo) >= 0;
  const w = (typeof waitSecs === 'number' || (typeof waitSecs === 'string' && waitSecs.trim() !== '')) ? Number(waitSecs) : NaN;
  const wOk = isFinite(w);
  if(!tOk && !wOk) return null;
  return { tempo: tOk ? tempo : P.tempo, waitSecs: wOk ? Math.round(Math.max(1, Math.min(8, w)) * 10) / 10 : P.waitSecs };
}
/* srv-2.7.0 (planning/SPEC-D-relay.md): what becomes of a message is the core's answer -- who hears it, what is cleaned out of it, what the
   sender is told -- and the hotseat's bridge asks the same function. The server sends. A verb moves here when its row stands in CORE.VERBS and
   test-core.js has held the core against the handler that stood here. */
function coreRoom(room){ return { started: !!room.started, chat: room.chat, turnSeat: room.turnSeat, players: room.players.map(q => ({ name: q.name, out: !!q.out, off: !!q.vacant || (!q.sock && !!q.bot && !q.num), muted: !!q.muted, pub: q.pub, own: q.pubOwn })) }; }   // srv-2.7.6: off is a seat where nobody will ever hear it. For whoever is only away it is kept (tell)
function relayCore(conn, room, p, m){                                     // srv-2.7.6: what the core lets through is an event like any other: numbered, kept, told again (tellAll, tell)
  const r = CORE.relay(coreRoom(room), room.players.indexOf(p) + 1, m, {});
  if(r.err) wsSend(conn.sock, Object.assign({ t:'err' }, r.err));
  for(const o of r.out){
    if(o.to === 'others'){ const e = tellAll(room, o.msg, [p]); if(p.tell) toPage(p, o.msg, e); }   // tell: said again by a page whose Stage knows nothing (`had` in backFor)
    else if(o.to === 'all') tellAll(room, o.msg);
    else if(o.to === 'sender') wsSend(conn.sock, o.msg);
    else { const q = earOf(room, o.to, m.toName); if(q) tell(room, q, o.msg); }   // the one who was meant, if they still sit there
  }
}
const GAME_HANDLERS = {
  log: relayCore, say: relayCore, chat: relayCore, logTo: relayCore,
  /* ---- game verbs (2B.1): the hidden piles live on the server ---- */
  deck(conn, room, p, m){
    if(room.started && room.tournLock)                           // v2.5.64 tournament lock: no mid-match deck swaps (which also used to self-un-oust via the p.out reset below)
      return wsSend(conn.sock, { t:'err', msg:'Decks are locked for this match (tournament lock).' });
    const lib = expandDeck(m.library), crypt = expandDeck(m.crypt);
    if(!lib.length && !crypt.length) return wsSend(conn.sock, { t:'err', msg:'The deck was empty.' });
    if(room.tournLock && (crypt.length < 12 || lib.length < 60 || lib.length > 90))   // v2.6.25 amend: tournament rooms enforce legality server-side (VEKN: 12+ crypt, 60-90 library) on the EXPANDED counts -- a modified client cannot smuggle an illegal deck past the client gate; existing err verb, zero wire change
      return wsSend(conn.sock, { t:'err', msg:'Tournament rooms require a legal deck: at least 12 crypt and 60-90 library (this one is ' + crypt.length + ' crypt / ' + lib.length + ' library).' });
    p.game = { deckName: cleanCard(m.name), deckLib: lib, deckCrypt: crypt, lib: [], crypt: [] };
    if(room.started) dealNow(p, room);
    else { tell(room, p, { t:'deckok', deckName: p.game.deckName }); bcastLobby(room); }
    if(p.out){ p.out = false; p.vpSeat = 0; p.vpLast = 0; rosterUpd(room); turnFromNobody(room); }   // a fresh deal puts you back in the game (srv-2.6.48: the predator keeps the VP; nothing is left to take back)
    console.log('[game] ' + p.name + ' loaded a deck (' + crypt.length + ' crypt / ' + lib.length + ' library) in "' + room.name + '"' + (room.started ? '' : ' (lobby)'));
  },
  redeal(conn, room, p, m){
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The game has not started yet.' });
    const lost = !!p.game && !p.pub && !p.handBlob && DEALT.get(p) !== conn.sock;   // srv-2.7.3: the cards went out on a line that was dead, and nothing has been laid or sealed from this seat in this game: nobody has seen them. Every room of a current client has the lock, so whoever's line was down at the deal sat there without a hand for the whole game
    if(room.tournLock && !lost) return wsSend(conn.sock, { t:'err', msg:'Decks are locked for this match (tournament lock).' });   // v2.5.64
    if(!p.game) return wsSend(conn.sock, { t:'err', msg:'Import a deck first.' });
    dealNow(p, room); if(lost) sys(room, p.name + ' is dealt a new hand: the first one never reached their page.');
  },
  draw(conn, room, p, m){
    if(!p.game || !p.game.lib.length) return wsSend(conn.sock, { t:'err', msg:'The library is empty.' });
    sendDrew(room, p, 'hand', 'lib', p.game.lib.pop());
  },
  drawCrypt(conn, room, p, m){
    if(!p.game || !p.game.crypt.length) return wsSend(conn.sock, { t:'err', msg:'The crypt is empty.' });
    sendDrew(room, p, 'uncontrolled', 'crypt', p.game.crypt.pop());
  },
  pileTop(conn, room, p, m){
    if(!p.game) return;
    const isCrypt = m.kind === 'crypt';
    const pile = isCrypt ? p.game.crypt : p.game.lib;
    if(!pile.length) return wsSend(conn.sock, { t:'err', msg: isCrypt ? 'The crypt is empty.' : 'The library is empty.' });
    const zone = m.action === 'burn' ? 'burned' : 'ash';
    const count = Math.min(Math.max(parseInt(m.n,10)||1, 1), pile.length);
    for(let i=0;i<count;i++){
      if(!pile.length) break;
      sendDrew(room, p, zone, isCrypt ? 'crypt' : 'lib', pile.pop());
    }
  },
  pileReturn(conn, room, p, m){
    if(!p.game) return;
    const name = cleanCard(m.name), id = cidIn(m.id);
    if(!name) return;
    const pile = m.kind === 'crypt' ? p.game.crypt : p.game.lib;
    if(pile.length >= MAX_PILE) return;
    if(m.pos === 'bottom') pile.unshift(name);
    else if(m.pos === 'shuffle'){ pile.push(name); shuffle(pile); }
    else pile.push(name);
    deed(room, p, { t:'gone', cards: [{ id, name, kind: m.kind === 'crypt' ? 'crypt' : 'lib' }] });   // srv-2.7.6: a copy of the seat that still has it is told that it went
    wsSend(conn.sock, Object.assign({ t:'pileN' }, pileCounts(p.game)));
  },
  shufPile(conn, room, p, m){
    if(!p.game) return;
    shuffle(m.pile === 'crypt' ? p.game.crypt : p.game.lib);
    wsSend(conn.sock, Object.assign({ t:'pileN' }, pileCounts(p.game)));
  },
  /* srv-2.6.53 (the owner, 24 Nov 2026 -- item G, after a player's question about data at rest): a search of your own pile is the server's to
     announce, and its list says nothing about the order. srv-2.6.52 sent the pile top-first and left the table's line
     ('The library is being browsed.') and the reshuffle to the client, so a modified client could read its own library
     order, or fetch a card, without the table knowing. Now: the list is sorted by name, the server tells the table
     about the search (`pileAnnounce`), and a fetch is found by name and told too. A reference client from v2.6.185
     writes no line of its own for these on such a server (`srvLogsPiles`). */
  browse(conn, room, p, m){
    if(!p.game) return wsSend(conn.sock, { t:'err', msg:'Import a deck first.' });
    const crypt = m.pile === 'crypt', pile = crypt ? p.game.crypt : p.game.lib;
    /* Owner-only: the list goes to this socket and nowhere else -- sorted, so it tells nothing about the order */
    wsSend(conn.sock, { t:'pileList', pile: crypt ? 'crypt' : 'library', names: pileSorted(pile) });
    pileAnnounce(room, p, p.name + ' searches their ' + (crypt ? 'crypt' : 'library') + '.');
  },
  pileTake(conn, room, p, m){
    if(!p.game) return;
    const crypt = m.pile === 'crypt';
    const pile = crypt ? p.game.crypt : p.game.lib;
    const name = cleanCard(m.name);
    const idx = pile.lastIndexOf(name);                        // srv-2.6.53: by name, the copy nearest the top -- the list is sorted, so its index (`i`) names no position
    if(idx < 0) return wsSend(conn.sock, { t:'err', msg:'That card is no longer there.' });
    pile.splice(idx, 1);
    sendDrew(room, p, crypt ? 'uncontrolled' : 'hand', crypt ? 'crypt' : 'lib', name, { took: true, pile: crypt ? 'crypt' : 'library' });
    pileAnnounce(room, p, crypt ? p.name + ' fetches a card from their crypt to their uncontrolled region.' : p.name + ' fetches a card from their library.');
  },
  reveal(conn, room, p, m){
    if(!p.game) return wsSend(conn.sock, { t:'err', msg:'Import a deck first.' });
    const isCrypt = m.kind === 'crypt';
    const pile = isCrypt ? p.game.crypt : p.game.lib;
    if(!pile.length) return wsSend(conn.sock, { t:'err', msg: isCrypt ? 'The crypt is empty.' : 'The library is empty.' });
    const n = Math.min(Math.max(1, parseInt(m.n, 10) || 1), 30, pile.length);
    const names = [];
    for(let i = 0; i < n; i++) names.push(pile.pop());
    tell(room, p, Object.assign({ t:'revealed', names, kind: isCrypt ? 'crypt' : 'lib' }, pileCounts(p.game)));
    pileAnnounce(room, p, p.name + ' parks the top ' + (n === 1 ? 'card' : n + ' cards') + ' of their ' + (isCrypt ? 'crypt' : 'library') + ' face down.');   // srv-2.6.53: the owner sees these cards -- the table hears it from the server
  },
  pileBulk(conn, room, p, m){
    if(!p.game) return;
    const ids = (Array.isArray(m.ids) ? m.ids : []).map(cidIn), n = Array.isArray(m.lib) ? m.lib.length : 0, cards = (L, at, kind) => (Array.isArray(L) ? L.slice(0, MAX_PILE).map(cleanCard) : []).map((name, i) => ({ id: ids[at + i] || '', name, kind })).filter(c => c.name);   // srv-2.7.6: ids, in the order of the names, library first
    const addL = cards(m.lib, 0, 'lib'), addC = cards(m.crypt, n, 'crypt');
    addL.forEach(c => { if(p.game.lib.length   < MAX_PILE) p.game.lib.push(c.name); });
    addC.forEach(c => { if(p.game.crypt.length < MAX_PILE) p.game.crypt.push(c.name); });
    if(m.shuffle){ shuffle(p.game.lib); shuffle(p.game.crypt); }
    deed(room, p, { t:'gone', cards: addL.concat(addC) });       // srv-2.7.6
    wsSend(conn.sock, Object.assign({ t:'pileN' }, pileCounts(p.game)));
  },
  pass(conn, room, p, m){
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The game has not started yet.' });   // srv-2.6.60 (the fuzz): in a lobby it moved a turn that nobody has, and when somebody left, to a seat that was not there
    if(turnSince(room)) return;                                  // srv-2.7.6: said into a dead line, and somebody has passed that turn since
    const n = room.players.length;
    const i = room.players.indexOf(p);
    if(p.out && room.turnSeat !== i + 1) return;                 // srv-2.6.38: an OUSTED seat's late pass is expected, not an error -- the oust itself has already handed the turn on (turnOnFromOusted), and bot v0.6.140+ still passes by itself afterwards. Measured live: without this line every such oust put an `err` into the bot's trace. Silent, and the turn is never advanced twice
    if(room.turnSeat && room.turnSeat !== i + 1)                 // v2.5.64: only the seat that HAS the turn may pass it (previously ANY seat could fire this and yank the turn to their own prey); hostPass below is the referee override for a stuck seat
      return wsSend(conn.sock, { t:'err', msg:'It is not your turn.' });
    if(i > -1 && n){
      const ni = nextLiveSeat(room, i);               // your prey is next, skipping ousted & vacant seats
      if(ni === i && n > 1 && room.players.every(q => q === p || q.out)) return;   // srv-2.6.51 (bot v0.6.221's ask): every OTHER seat is ousted -- the game is over and the turn stays where it is. It came straight back to the passer, whose bot (or client) then played a turn after the game had ended; turnOnFromOusted has left the marker alone in this case since srv-2.6.38. Silent, like the ousted seat's late pass above. A vacant seat beside the passer (still in the game) or a table of one keeps the turn coming back, as before
      room.turnSeat = ni + 1;
      room.actAt = Date.now(); turnTallyClear(room); tellAll(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
    }
  },
  /* ---- lobby: roll a die, claim a seat, start the game ---- */
  roll(conn, room, p, m){
    const sides = (m.sides >= 2 && m.sides <= 100) ? (m.sides | 0) : 6;
    tellAll(room, { t:'roll', who: p.name, n: rnd(sides) + 1, sides });
  },
  seat(conn, room, p, m){
    if(room.started) return wsSend(conn.sock, { t:'err', msg:'The game has already started.' });
    const i = m.seat | 0, N = room.players.length;
    if(i < 1 || i > N) return wsSend(conn.sock, { t:'err', msg:'No such seat.' });
    if(room.players.some(q => q !== p && q.seatPick === i))
      return wsSend(conn.sock, { t:'err', msg:'That seat is already taken.' });
    p.seatPick = i;
    bcastLobby(room);
  },
  start(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can start the game.' });
    if(room.started)               return wsSend(conn.sock, { t:'err', msg:'The game has already started.' });
    const N = room.players.length;
    if(!N) return wsSend(conn.sock, { t:'err', msg:'Nobody sits at the table yet.' });   // srv-2.6.60 (the fuzz): a referee could start a lobby whose players had all been moved out, and it broke half-way
    if(!room.players.every(q => q.sock))
      return wsSend(conn.sock, { t:'err', msg:'Everyone must be connected to start.' });
    if(!room.players.every(q => q.game && q.game.deckLib && q.game.deckLib.length))
      return wsSend(conn.sock, { t:'err', msg:'Everyone must load a deck first.' });
    const picks = room.players.map(q => q.seatPick);
    if(!(picks.every(s => s >= 1 && s <= N) && new Set(picks).size === N))
      return wsSend(conn.sock, { t:'err', msg:'Everyone must pick a seat first.' });
    room.players.sort((a, b) => a.seatPick - b.seatPick);     // claimed seats become the turn order
    room.players.forEach(q => { q.seatPick = null; q.out = false; q.vp = 0; q.vpSeat = 0; q.vpLast = 0; });
    room.started = true; room.startedAt = Date.now(); room.endAt = 0; room.timeCalled = false;   // srv-2.7.3: startedAt. And a match whose clock had run out before it began (a room that waited in its lobby) has its own
    room.turnSeat = 1; edgeTo(room, null); room.tn = room.rn = 0;                     // srv-2.7.6
    room.tally = null;                                                         // v2.6.11: a resolver never rides into a fresh match
    if(room.matchMins) room.matchEnd = Date.now() + room.matchMins * 60000;
    scheduleRoomList();                                                        // v2.5.68 L2: the lobby list shows lobby->started flips live
    tellAll(room, { t:'started', players: roster(room), turn: 1, tournLock: room.tournLock || undefined, matchEnd: room.matchEnd || undefined, tableView: room.tableView || undefined, l3shape: room.l3shape || undefined, boardMode: room.boardMode || undefined, tableSetup: room.tableSetup || undefined, tableLayout: room.tableLayout || undefined });
    turnTallyClear(room); tellAll(room, { t:'turn', seat: 1, who: room.players[0].name });
    sys(room, 'The game begins — seats are locked. 🦇'); if(diskTold) sys(room, DISK_FULL);
    room.players.forEach(q => { if(q.sock) dealNow(q, room); });
    rosterUpd(room);
    console.log('[room] "' + room.name + '" started with ' + N + ' player(s)');
  },
  /* srv-2.7.3 (BOARD Q11): the same table plays once more. The room goes back to its lobby with the same people in the same seats, their decks loaded, the bots,
     the watchers and every setting; what belongs to the game that is over is gone: piles, boards, sealed hands, ousts, victory points, the turn, the clock's end,
     the counters and the ledger. A new salt: no page's copy of the old table, and no hand sealed for it, is ever taken for the new one's. Whoever is away keeps
     their seat, as in any lobby; an open seat goes. A game that is not over ends only with `end: true` -- the host's page asks first. Saved matches are the
     group's own and stay. Every page hears it as a `joined` with a lobby, which an older one understands as well. */
  again(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can take the table back to the lobby.' });
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The table is in the lobby already.' });
    if(maintActive() && !conn.admin) return wsSend(conn.sock, { t:'err', msg: maintNotice() });                                // as for a new room: a server that is about to close lets games finish, and no new ones begin
    endMark(room);
    if(!room.endAt && m.end !== true) return wsSend(conn.sock, { t:'err', code:'gameOn', msg:'The game is not over yet.' });
    room.players = room.players.filter(q => !q.vacant);
    room.players.forEach((q, i) => { GAME_OF_SEAT.forEach(k => { delete q[k]; }); q.seatPick = i + 1; if(q.game){ q.game.lib = []; q.game.crypt = []; } });
    Object.assign(room, { started: false, turnSeat: null, tally: null, matchEnd: null, timeCalled: false, startedAt: 0, actAt: 0, ledger: [], escrowSalt: token(), again: { by: p.name } });
    wireNewGame(room);
    room.players.forEach(q => { if(q.sock) joinReply(q.sock, room, q); });
    (room.watchers || []).forEach(w => { if(w.sock) watchReply(w.sock, room, w); });
    sys(room, p.name + ' takes the table back to the lobby for another game. Seats and decks are as they were.');
    rosterUpd(room); scheduleRoomList();
    console.log('[room] "' + room.name + '" is back in its lobby for another game');
  },
  decide(conn, room, p, m){
    bcast(room, { t:'decide', who: p.name, secs: room.reactSecs || 5 });
  },
  tally(conn, room, p, m){
    // v2.6.11: shared Played-tab resolver counters (Block / Vote / Combat). Every message
    // carries the WHOLE state (mode + both numbers, absolute) -- last write wins, which is
    // self-healing under concurrent clicks -- and ANY seat may adjust (no driver/reactor
    // roles; the table referees, sandbox rule). Stored on the room so a late joiner or a
    // reconnect mid-referendum sees the live counters (joinReply); cleared on start.
    if(!room.started) return;
    const mode = (m.mode === 'block' || m.mode === 'vote' || m.mode === 'combat' || m.mode === 'free') ? m.mode : null;   // v2.6.17: +'free' -- the client shipped it in v2.6.37 ("behaves exactly like Block/Vote/Combat"), but this validator was still nulling it, so free-mode counters never actually SHARED; found during the tally-race audit
    /* v2.6.17 (bot-track tally-race audit): ABSENT fields now PRESERVE the room's
       current value while the mode is UNCHANGED -- the whole-state last-write-wins
       design (v2.6.11) was self-healing under human click speeds, but two BOTS
       writing within the same ~100 ms raced: the attacker's stealth write (carrying
       its last-OBSERVED b) clobbered the defender's just-written intercept, and a
       contested verdict read "Intercept 0" against a played +1. Same class, same
       cure as v2.6.14's duel map: a push from player A must never erase player B's
       fact. Fully backward-compatible: the human client always sends every field
       (avrPush sends the whole state), so presence-checks change nothing for it;
       only field-owning writers (the bots) send partials. A MODE CHANGE still
       starts fresh -- stale ph/rd from a previous referendum must not leak into a
       new one. */
    const prev = (room.tally && room.tally.mode === mode) ? room.tally : null;
    /* srv-2.7.6: two who count at once. A page that numbers says what of the two numbers is its own move (`d`) and on which counter (`o`), and that is added to what stands
       there: votes that were cast into a dead line, or in the same moment as somebody else's, are in the count like those of everybody else. `open`: it has opened a counter,
       and one that the others have opened meanwhile for the same thing is the same one. If the counter it speaks of is closed, or another one stands there, nothing is added,
       and the table is told whose move came too late. Whoever says no move writes both numbers as they are to be, as ever (a bot, an older page) */
    const adds = tallyAdds(room, p, m, mode, prev); if(adds === null || (!adds && tallyLate(room, p, m))) return tallyStands(room, p, p.name);
    const newRd = !!(mode === 'combat' && prev && !adds && ('rd' in m) && Math.max(1, Math.min(99, (m.rd | 0) || 1)) !== ((prev.rd | 0) || 1));   // srv-2.6.40: a/b are THIS ROUND's damage (v2.6.129) -- a new round zeroes them unless the write carries them (a bot writes rd:2 alone; round 1's damage must not become round 2's)
    const lo = (mode === 'block') ? -99 : 0;   // srv-2.6.48 (B-10, Johan 17 Oct): stealth and intercept can be decreased below 0 (the rulebook) -- a bare Christine Boscacci blocks with -1, and the 0 this clamp echoed back turned the bots' own 'fails' into 'succeeds'. Votes and damage stay >= 0
    if(adds) m = { t:'tally', a: prev.a + adds[0], b: prev.b + adds[1], ph: prev.ph, rd: prev.rd, duelCid: m.duelCid, duelName: m.duelName };
    const a  = ('a'  in m) ? Math.max(lo, Math.min(99, m.a | 0)) : ((prev && !newRd) ? prev.a : 0);
    const b  = ('b'  in m) ? Math.max(lo, Math.min(99, m.b | 0)) : ((prev && !newRd) ? prev.b : 0);
    const ph = ('ph' in m) ? Math.max(0, Math.min(6, m.ph | 0)) : (prev ? prev.ph : 0);   // v2.6.12: combat phase index (the rulebook's 7 steps per round)
    const rd = ('rd' in m) ? Math.max(1, Math.min(99, (m.rd | 0) || 1)) : (prev ? prev.rd : 1);   // v2.6.13: combat round counter (bumped client-side when the phase wraps)
    let duel;
    if(mode === 'combat'){
      // v2.6.14: the duel map is SERVER-MERGED per seat -- combatants are per-seat facts, so a
      // whole-state counter push from player A must never erase player B's announcement. The
      // map survives counter pushes while mode stays 'combat' and is dropped the moment the
      // tally leaves combat (or clears), which also covers `start` via room.tally = null.
      duel = Object.assign({}, (room.tally && room.tally.mode === 'combat' && room.tally.duel) || {});
      if(m.duelCid !== undefined){
        const seat = room.players.indexOf(p) + 1;
        if(m.duelCid){ duel[seat] = { cid: cleanId(String(m.duelCid)).slice(0, 16), name: cleanCard(String(m.duelName || '')).slice(0, 60), who: p.name }; }   // srv-2.6.47: the cid is id-shaped
        else delete duel[seat];                                         // duelCid:null = leave
      }
    }
    if(!prev && (mode === 'block' || mode === 'vote')) room.actAt = Date.now();   // srv-2.6.57: something new has begun (oustedTogether). srv-2.7.3: noted when every number has been read, for one that cannot be read throws
    room.tally = mode ? (mode === 'combat' ? Object.assign({ mode, a, b, ph, rd, duel }, tallyCombat(m, prev)) : { mode, a, b, ph, rd }) : null; if(mode) room.tally.o = prev ? prev.o : newLine();   // srv-2.7.6: o: this counter, from its opening to its end
    const out = { t:'tally', who: p.name, mode, a, b, ph, rd, o: mode ? room.tally.o : undefined, abs: prev && !adds && !newRd && ('a' in m || 'b' in m) ? 1 : undefined };   // abs: written over what stood there, by somebody who does not say what their own move was
    if(mode === 'combat'){ out.duel = duel; for(const k of TALLY_CMB_KEYS) out[k] = room.tally[k]; }   // srv-2.6.39: the round's shared combat state rides the whole-state broadcast
    if(m.res) out.res = 1;                                              // v2.6.12: transient resolve flag -- relayed, never stored (each client closes its batch + applies its OWN clear setting)
    tellAll(room, out);   // no `except`: the sender's echo is an idempotent no-op and keeps every client rendering from the SAME broadcast
  },
  botcfg(conn, room, p, m){
    /* srv-2.6.43: the table's bot tempo (see botcfgMerge) -- any seated HUMAN, in the lobby or the game; a bot
       never sets it (spectators and referees never reach this table: not a REF_VERB). Stored whole on the room,
       broadcast whole to everyone incl. the sender (an idempotent echo, as tally). The change's log line is the
       SENDER's own (one line, relayed like any other), so the server says nothing itself. */
    if(p.bot) return;
    const c = botcfgMerge(m.tempo, m.waitSecs, room.botcfg);
    if(!c) return;
    room.botcfg = { tempo: c.tempo, waitSecs: c.waitSecs, who: p.name };
    bcast(room, Object.assign({ t:'botcfg' }, room.botcfg));
  },
  fx(conn, room, p, m){
    if(!room.started) return;
    // v2.5.63: the kind enum and field list catch up with the protocol doc's own §8 contract
    // ("play/flip/rise clones", fields actor/onto/reveal/toName) -- flip and rise were silently
    // dropped and actor/onto/reveal/toName were eaten, so those clones never existed online
    // (the sanitizePub drift class: works in hotseat, dies in the relay).
    const kind = (m.kind === 'lock' || m.kind === 'unlock' || m.kind === 'play' || m.kind === 'flip' || m.kind === 'rise') ? m.kind : null;
    if(!kind) return;
    const card = fxCard(m.card);
    if(!card) return;
    if(kind === 'flip' && m.reveal === false && m.card && typeof m.card === 'object')
      card.name = cleanCard(m.card.name);   // srv-2.6.47: cleaned (see fxCard). conceal-flip: the face it flips AWAY from was public one frame earlier -- the remote clone needs the name to show face->back (fx is cosmetic; no state trusts it)
    const target = (kind === 'play') ? fxCard(m.target) : null;
    const actor  = (kind === 'play') ? fxCard(m.actor)  : null;
    const onto   = (kind === 'play' && m.onto && typeof m.onto === 'object' && (m.onto.seat|0) >= 1 && (m.onto.seat|0) <= 8)
      ? { seat: m.onto.seat|0, who: cleanName(String(m.onto.who || '')).slice(0, 40) } : null;
    const reveal = (m.reveal === true) ? true : (m.reveal === false ? false : undefined);
    bcast(room, { t:'fx', who: p.name, seat: room.players.indexOf(p) + 1, kind, card,
                  target, actor, onto, reveal, toName: cleanName(String(m.toName || '')).slice(0, 40) || undefined,
                  verb: cleanCard(m.verb).slice(0, 40) }, conn.sock);   // srv-2.6.47: cleaned too
  },
  revealHand(conn, room, p, m){
    // Hand reveal. The private card list goes ONLY to the recipient(s). A public line
    // (no card names) goes to everyone else — but NOT the recipient (they get the
    // detailed private line instead) and NOT the sender (the sender logs it locally).
    if(!room.started) return;
    const cards = (Array.isArray(m.cards) ? m.cards : []).slice(0, 30).map(c => ({
      name: cleanCard(String(c.name || '')),
      kind: c.kind === 'crypt' ? 'crypt' : 'lib'
    })).filter(c => c.name);
    if(!cards.length) return;
    const payload = { t:'revealHand', from: p.name, seat: room.players.indexOf(p) + 1, who: p.name, cards };
    const pubLine = sanHtml(String(m.pub || '').slice(0, 4000));   // v2.5.64: this line fans out as t:'log' to third parties -- same sanHtml wrap as the log verb
    if(m.to === 'all'){
      // Everyone except the sender is a recipient -> private line to all of them; no public line needed.
      tellAll(room, payload, [p]);
    } else {
      const q = earOf(room, m.to, m.toName);
      if((!q || q.vacant) && room.players[(m.to | 0) - 1]) return wsSend(conn.sock, { t:'err', msg:'Nobody was shown your cards: ' + (cleanName(m.toName) || 'the player you meant') + ' does not sit there any more.' });   // srv-2.7.6: a person is shown them, and not whoever has that chair by now
      if(q && q !== p) tell(room, q, payload);   // private list to the recipient only (srv-2.7.6: kept for them, and for nobody else, while their line is down)
      // Public line to everyone EXCEPT the sender and the recipient.
      if(pubLine) tellAll(room, { t:'log', who: p.name, html: pubLine }, [p, q]);
    }
  },
  openHand(conn, room, p, m){
    // Standing "play with open hand" grant. Routes the granter's live hand (clean card
    // list) to the chosen recipient(s), or a revoke notice. Same trust model as revealHand:
    // the card names leave the client in clear and the server can see them (a deliberate
    // exception to the escrow secrecy, scoped to the grant). The granter's own client owns
    // the grant state; the server only routes.
    if(!room.started) return;
    const seatOf = room.players.indexOf(p) + 1;
    const cards = (Array.isArray(m.cards) ? m.cards : []).slice(0, 30).map(c => ({
      name: cleanCard(String(c.name || '')),
      kind: c.kind === 'crypt' ? 'crypt' : 'lib'
    })).filter(c => c.name);
    if(m.revoke){
      const payload = { t:'openHandRevoke', from: p.name, seat: seatOf };
      if(m.to === 'all') tellAll(room, payload, [p]);
      else { const q = earOf(room, m.to, m.toName); if(q && q !== p) tell(room, q, payload); }
      return;
    }
    const payload = { t:'openHandGrant', from: p.name, seat: seatOf, who: p.name, cards };
    if(m.to === 'all'){
      bcast(room, payload, conn.sock);                 // everyone else may inspect
    } else {
      const q = earOf(room, m.to, m.toName);
      if(q && q.sock && !q.off) wsSend(q.sock, payload); // private to the one recipient
    }
  },
  give(conn, room, p, m){
    const seatNo = m.seat | 0;
    const q = room.players[seatNo - 1];
    const gid = cleanId(m.gid) || undefined, cid = cidIn(m.cid) || undefined;                       // srv-2.7.6: every answer says which give it is about
    if(!q) return wsSend(conn.sock, { t:'err', msg:'No such seat.', gid });
    if(q === p) return wsSend(conn.sock, { t:'err', msg:'That is your own board.', gid });
    if(!q.sock || q.off) return wsSend(conn.sock, { t:'err', msg: q.name + ' is offline — the card stays with you.', gid });
    const card = m.card || {};
    const ci = v => Math.max(0, Math.min(99, parseInt(v, 10) || 0));
    tell(room, q, {
      t:'given', from: p.name,
      gid: cleanId(m.gid),                                         // giver-assigned card id -> both sides reference the same card (recall / undo of the give)
      name: cleanCard(card.name), kind: card.kind === 'crypt' ? 'crypt' : 'lib',
      faceDown: !!card.faceDown, locked: !!card.locked,
      blood: ci(card.blood), blue: ci(card.blue), green: ci(card.green),
      counters: Array.isArray(card.counters) ? card.counters.slice(0, 12).map(cleanCard).filter(Boolean) : [],
      as: card.faceDown ? undefined : CORE.cleanAs(coreRoom(room), room.players.indexOf(p) + 1, card.as),   // srv-2.7.0: how it was played
      owner: cleanName(card.owner) || p.name,                       // auto-stamp the giver (srv-2.6.47: a name, cleaned like one)
      born: cleanBorn(card.born),                                   // srv-2.7.4
      converted: card.converted ? true : undefined,                 // srv-2.7.6
      attachTo: m.attachTo ? (cleanId(String(m.attachTo)) || null) : null,   // srv-2.6.47: a card id
      rx: typeof m.rx === 'number' ? Math.max(0, Math.min(1, m.rx)) : null,
      ry: typeof m.ry === 'number' ? Math.max(0, Math.min(1, m.ry)) : null
    });
    tell(room, p, { t:'gave', to: q.name, gid, cid });
  },
  recall(conn, room, p, m){                                        // owner -> holder: ask the holder (seat m.seat) to hand a card back
    const seatNo = m.seat | 0;
    const cid = cleanId(m.cid); if(!cid) return;                   // v2.5.56 (backlog 2.4.b): hoisted above the checks so every bounce can echo WHICH recall failed - the client then clears only that cid's guard entry instead of wiping the whole recall guard (two concurrent recalls, one holder offline: the other's protection survives)
    const q = room.players[seatNo - 1];
    if(!q) return wsSend(conn.sock, { t:'err', msg:'No such seat.', cid });
    if(q === p) return wsSend(conn.sock, { t:'err', msg:'That is your own board.', cid });
    if(!q.sock || q.off) return wsSend(conn.sock, { t:'err', msg: q.name + ' is offline — the card stays there.', cid });
    { const A = p.asked = p.asked || {}; A[cid] = m.dest === 'ash' ? 'ash' : 'hand'; const K = Object.keys(A); if(K.length > 40) delete A[K[0]]; note(room, 'a', [room.players.indexOf(p), A]); }   // srv-2.7.6: where the card goes when it comes, for an owner whose page is another one by then
    tell(room, q, { t:'recall', cid, from: p.name, fromSeat: room.players.indexOf(p) + 1 });
  },
  recalled(conn, room, p, m){                                      // holder -> owner: confirm/deny; just route it to the owner's seat
    const seatNo = m.seat | 0;
    const q = room.players[seatNo - 1];
    if(!q || q === p) return;
    const cid = cleanId(m.cid), kind = m.kind === 'crypt' ? 'crypt' : 'lib';
    if(m.ok) deed(room, p, { t:'gone', cards: [{ id: cid.slice(0, 16), name: cleanCard(m.name), kind }] });   // srv-2.7.6: it has left the holder's board, and is kept for an owner whose line is down
    const dest = (q.asked || {})[cid]; if(q.asked){ delete q.asked[cid]; note(room, 'a', [room.players.indexOf(q), q.asked]); }
    tell(room, q, { t:'recalled', cid, ok: !!m.ok, dest,
      name: m.ok ? cleanCard(m.name) : undefined,
      kind: m.ok ? kind : undefined });
  },
  ctrl(conn, room, p, m){                                          // owner -> holder: adjust a card the owner controls, in place on the holder's board (blood +/-)
    const seatNo = m.seat | 0;
    const q = room.players[seatNo - 1];
    if(!q || q === p) return;                                      // srv-2.7.6: a holder whose line is down is told when it is back; until then it was silently dropped
    const cid = cleanId(m.cid); if(!cid) return;
    tell(room, q, { t:'ctrl', cid, act: String(m.act || '').replace(/[^a-zA-Z0-9+_-]/g, '').slice(0, 16), from: p.name });
  },
  bounty(conn, room, p, m){
    if(p.out) return;                               // srv-2.6.48 (B-9): a seat already out pays no second bounty -- srv-2.6.47 paid one per message, so a double send was a second VP
    const i = room.players.indexOf(p), left = (parseInt(m.pool, 10) || 0) > 0;   // srv-2.6.57: given up with pool left: by no event but that. A page that does not say (a bot, an older one) goes by the clock
    if(left) p.zeroAt = 0;
    p.out = true;                                   // ousted Methuselahs leave the rotation
    deed(room, p, { t:'gone', out: true });         // srv-2.7.6: a copy of the seat that is still in the game is told that it is not
    edgeOff(room, p);
    if(room.players.length > 1 && i > -1) ousterPays(room, i, p, m.award !== false, '', left);   // srv-2.6.48 (B-8): award:false = the ousted player's automatic award is off (cli-2.6.164 sends the oust either way)
    else sys(room, p.name + ' was ousted.');
    rosterUpd(room);
    if(i > -1) turnOnFromOusted(room, i);           // srv-2.6.38: after the roster, so every client knows WHY the turn moved
  },
  hostSetPool(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can set a player’s pool.' });
    const q = room.players[(m.seat | 0) - 1];
    if(!q || (q.vacant && !q.pub)) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    const v = Math.max(0, Math.min(999, parseInt(m.val, 10) || 0));
    if(q.vacant){                                                      // srv-2.7.2: an open seat is in the game, its predator bleeds it, and nobody sits there to take the pool off: it goes into the board that everybody sees and that whoever takes the seat over is given
      const was = shownOf(room, q); q.pub = Object.assign({}, q.pub, { pool: v }); if(q.pubOwn) q.pubOwn = Object.assign({}, q.pubOwn, { pool: v });
      q.pubAt = Date.now(); q.zeroAt = v > 0 ? 0 : (q.zeroAt || q.pubAt); ledgerDiff(room, q, was, q.pub);
    }
    tell(room, q, { t:'forceSetPool', val: v });                      // pool is client-authored -> the target applies it and rebroadcasts; one whose line is down when it is back (srv-2.7.6)
    sys(room, 'The host set ' + q.name + '’s pool to ' + v + '.');
  },
  hostOust(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can oust a player.' });
    const i = (m.seat | 0) - 1, q = room.players[i];
    if(!q) return wsSend(conn.sock, { t:'err', msg:'No such player.' });   // v2.7.2: an open seat too. It is in the game (its predator is owed the point), nobody sits there to give up, and until now nobody could end that: its predator had no prey to beat
    if(q.out) return wsSend(conn.sock, { t:'err', msg:'That player is already ousted.' });
    q.out = true;                                                      // server-authoritative: works even if the target is disconnected
    if(room.players.length > 1) ousterPays(room, i, q, true, ' by the host');   // srv-2.6.48: one body with `bounty` (the VP remembered for an unoust)
    else sys(room, q.name + ' was ousted by the host.');
    tell(room, q, { t:'forceOust' }); edgeOff(room, q);                // tell the target to return its cards (srv-2.7.6: also one that comes back later)
    rosterUpd(room);
    turnOnFromOusted(room, i);                                         // srv-2.6.38
  },
  hostUnoust(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can do that.' });
    const q = room.players[(m.seat | 0) - 1];
    if(!q) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    if(q.out) outBack(room, q, q.name + ' was returned to the game by the host.');   // srv-2.6.48 (B-9): the oust's VP goes back
  },
  setHelperPolicy(conn, room, p, m){
    if(!hostOrRef(conn, room, p))
      return wsSend(conn.sock, { t:'err', msg:'Only the host can set the table helper policy.' });
    room.helperPolicy = cleanHelperPolicy(m.policy);
    bcast(room, { t:'helperPolicy', policy: room.helperPolicy });
    sys(room, 'The host set the helper policy — ' + (room.helperPolicy.tournament
      ? 'Tournament mode: all helpers off for everyone.'
      : room.helperPolicy.allowLocal
        ? 'players may use their own helper settings.'
        : 'helpers locked to the host’s settings.'));
  },
  hostPass(conn, room, p, m){
    // v2.5.64 referee kit: advance the turn PAST a stuck/AFK seat without evicting anyone
    // (the paper judge's "play on"). Pairs with the new pass sender-guard -- that guard alone
    // would have removed even the old accidental any-seat escape valve. Only the seat that
    // CURRENTLY holds the turn can be passed: this is an unstick tool, not a turn-setter.
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can pass a turn for someone.' });
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The game has not started yet.' });
    if(turnSince(room)) return;                                  // srv-2.7.6
    const seat = m.seat | 0;
    if(!room.turnSeat || seat !== room.turnSeat)
      return wsSend(conn.sock, { t:'err', msg:'That seat does not have the turn.' });
    const q = room.players[seat - 1];
    const ni = nextLiveSeat(room, seat - 1);
    room.turnSeat = ni + 1; room.actAt = Date.now();
    turnTallyClear(room); tellAll(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
    sys(room, '\u23ed The host passed the turn for ' + (q ? q.name : ('seat ' + seat)) + '.');
  },
  hostSetClock(conn, room, p, m){
    // v2.5.64 referee kit: the judge's "+5 minutes". Adjusts the match clock (or, at <= 0
    // remaining, calls time); every client re-syncs via the new 'clock' broadcast. With no
    // clock set, the host can START one mid-game (base = now).
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can adjust the match clock.' });
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The game has not started yet.' });
    if(m.off === true){ room.matchEnd = null; room.timeCalled = false; endMark(room); bcast(room, { t:'clock', matchEnd: null }); return sys(room, '\u23f1 The host lets the game go on, without a clock.'); }   // srv-2.7.3: the call of time taken back
    const d = parseInt(m.plusMins, 10);
    if(!Number.isFinite(d) || !d || Math.abs(d) > 600)
      return wsSend(conn.sock, { t:'err', msg:'Give a clock change between -600 and 600 minutes.' });
    const now = Date.now();
    let end = (room.matchEnd || now) + d * 60000;
    if(end - now > 600 * 60000) end = now + 600 * 60000;         // cap the remaining time at 10 h
    if(end <= now){
      room.matchEnd = null; room.timeCalled = true; endMark(room);
      bcast(room, { t:'clock', matchEnd: null });
      sys(room, '\u23f0 The host called time.');
      bcast(room, { t:'timeup' });
    } else {
      room.matchEnd = end; room.timeCalled = false; endMark(room);
      bcast(room, { t:'clock', matchEnd: end });
      sys(room, '\u23f1 The host adjusted the match clock: ' + (d > 0 ? '+' : '') + d + ' min.');
    }
  },
  ledgerGet(conn, room, p, m){
    // v2.5.65: hand the requester the server-authored resource history. Everything in it
    // was already broadcast as public board state, so any seated player may read it.
    const all = room.ledger || [];
    wsSend(conn.sock, { t:'ledger', rows: all.slice(-300), total: all.length });
  },
  kick(conn, room, p, m){
    if(!hostOrRef(conn, room, p))
      return wsSend(conn.sock, { t:'err', msg:'Only the host can remove players.' });
    let q = null, isWatcher = false;
    if(m.name != null){
      const nm = cleanName(m.name);
      q = room.players.find(x => x.name.toLowerCase() === nm.toLowerCase() && !x.vacant);   // v2.5.61 (Finding 1): host lookups match the join rule (case-insensitive)
      if(!q){ const w = (room.watchers || []).find(x => x.name.toLowerCase() === nm.toLowerCase()); if(w){ q = w; isWatcher = true; } }
    } else {
      q = room.players[(m.seat | 0) - 1];
    }
    if(!q || q === p) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    if(isWatcher){
      room.watchers = (room.watchers || []).filter(w => w !== q);
      if(q.sock){ wsSend(q.sock, { t:'err', code:'kicked', msg:'You were removed by the host.' }); try{ wsClose(q.sock); }catch(err){} }   // srv-2.6.57: the code, so that a page which comes back by itself stays away
    } else {
      if(q.vacant) return wsSend(conn.sock, { t:'err', msg:'That seat is already open.' });
      if(!q.sock && q.off && Date.now() - q.off < GRACE_MS)
        return wsSend(conn.sock, { t:'err', msg:'That seat is still reconnecting — give them a moment.' });
      if(room.started){
        vacateSeat(room, q, false);            // seat frozen for a takeover, controller disconnected
        sys(room, q.name + '’s seat was vacated by the host — promote a spectator to take it over.');
      } else {
        room.players.splice(room.players.indexOf(q), 1);
        room.players.forEach(x => { if(x.seatPick > room.players.length) x.seatPick = null; });
        if(q.sock){ wsSend(q.sock, { t:'err', code:'kicked', msg:'You were removed by the host.' }); try{ wsClose(q.sock); }catch(err){} }
        sys(room, q.name + ' was removed by the host.');
      }
    }
    console.log('[room] ' + q.name + ' kicked/vacated in "' + room.name + '" by ' + p.name);
    rosterUpd(room);
    if(!room.started) bcastLobby(room);
  },
  closeRoom(conn, room, p, m){
    if(!hostOrRef(conn, room, p))
      return wsSend(conn.sock, { t:'err', msg:'Only the host can close the table.' });
    closeRoomNow(room, (p && p.name ? p.name : 'The host') + ' closed the table.');
  },
  demote(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can do that.' });
    const q = room.players.find(x => x.name.toLowerCase() === cleanName(m.name).toLowerCase() && !x.vacant);   // v2.5.61 (Finding 1)
    if(!q || q === p) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    if(!q.sock && q.off && Date.now() - q.off < GRACE_MS)
      return wsSend(conn.sock, { t:'err', msg:'That seat is still reconnecting — give them a moment.' });
    if(room.started){
      vacateSeat(room, q, true);               // seat frozen for a takeover, controller → spectator
      sys(room, q.name + '’s seat is now open — promote a spectator to take it over. 👁');
    } else {
      room.players.splice(room.players.indexOf(q), 1);
      room.players.forEach(x => { if(x.seatPick > room.players.length) x.seatPick = null; });
      room.watchers = room.watchers || [];
      const w = { name: q.name, sock: q.sock, muted: !!q.muted, came: q.came }; room.watchers.push(w);
      const qc = q.sock && connOf(q.sock);
      if(qc){ qc.player = null; qc.watch = true; qc.wname = q.name; }
      if(q.sock) wsSend(q.sock, lineTo(w, { t:'demoted' }, q.sock));
      sys(room, q.name + ' was moved to spectator by the host. 👁');
    }
    rosterUpd(room); bcastLobby(room);
  },
  promote(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can do that.' });
    const wi = (room.watchers || []).findIndex(w => w.name.toLowerCase() === cleanName(m.name).toLowerCase());   // v2.5.61 (Finding 1)
    if(wi < 0) return wsSend(conn.sock, { t:'err', msg:'No such spectator.' });
    if(room.players.some(x => !x.vacant && x.name.toLowerCase() === room.watchers[wi].name.toLowerCase()))   // srv-2.6.60 (the fuzz): a player may join under the name of somebody who watches; promoted, two seats had one name, and every page finds its seat by name
      return wsSend(conn.sock, { t:'err', msg:'There is a player called “' + room.watchers[wi].name + '” at this table already — the spectator has to come back under another name first.' });
    if(room.started){
      /* takeover: a spectator inherits a vacant seat's deck + frozen board, with an empty hand */
      const target = room.players[(m.seat | 0) - 1];
      if(!target || !target.vacant) return wsSend(conn.sock, { t:'err', msg:'That seat is not open for takeover.' });
      const w = seated(room, room.watchers.splice(wi, 1)[0]);
      target.name = w.name; target.token = token(); target.sock = w.sock;
      target.vacant = false; target.off = target.gone = w.sock ? 0 : Date.now(); target.here = 0; target.came = w.came; target.muted = !!w.muted;   // srv-2.7.5: a watcher without a line is given a seat without one, from now
      const wc = w.sock && connOf(w.sock);
      if(wc){ wc.watch = false; wc.wname = null; wc.player = target; }
      const seatNo = room.players.indexOf(target) + 1;   // srv-2.7.6: the seat's copy and what came after it go to whoever sits down, as they would to the one who sat there (vacateSeat has taken away what was meant for that one alone)
      if(w.sock) wsSend(w.sock, lineTo(target, {
        t:'took', token: target.token, seat: seatNo, line: target.line = newLine(),
        deckName: target.game ? target.game.deckName : '',
        lib: target.game ? target.game.lib.length : 0,
        crypt: target.game ? target.game.crypt.length : 0,
        pub: target.pubOwn || target.pub || null,
        hand: [],                                     // legacy shape; the real hand rides in handBlob below
        escrowSalt: room.escrowSalt || undefined,
        handBlob: target.handBlob || undefined,       // the AFK player's encrypted hand — restored on takeover
        turn: room.turnSeat || null, matchEnd: room.matchEnd || undefined, reactSecs: room.reactSecs || 5, hasPass: !!room.hasPass,
        boardMode: room.boardMode || undefined, tableSetup: room.tableSetup || undefined, tableLayout: room.tableLayout || undefined,
        srv: VERSION }, w.sock));
      sys(room, w.name + ' took over seat ' + seatNo + '. 🪑');
      console.log('[room] ' + w.name + ' took over seat ' + seatNo + ' in "' + room.name + '"');
      rosterUpd(room); turnFromNobody(room);
    } else {
      if(room.players.length >= MAX_PLAYERS) return wsSend(conn.sock, { t:'err', msg:'The table is full ('+MAX_PLAYERS+' seats).' });
      const w = seated(room, room.watchers.splice(wi, 1)[0]);
      const np = { name: w.name, token: token(), sock: w.sock, last: Date.now(), off: w.sock ? 0 : Date.now(), seatPick: null, muted: !!w.muted, came: w.came };
      room.players.push(np);
      const wc = w.sock && connOf(w.sock);
      if(wc){ wc.watch = false; wc.wname = null; wc.player = np; }
      if(w.sock) joinReply(w.sock, room, np);
      sys(room, w.name + ' was promoted to a player by the host.');
      rosterUpd(room); bcastLobby(room);
    }
  },
  mute(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can mute.' });
    const nm = cleanName(m.name), on = m.on !== false;
    const q = room.players.find(x => x.name.toLowerCase() === nm.toLowerCase() && !x.vacant) || (room.watchers || []).find(x => x.name.toLowerCase() === nm.toLowerCase());   // v2.5.61 (Finding 1); srv-2.6.48: an open seat is nobody to mute -- its leaver may be watching under the same name
    if(!q || q === p) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    q.muted = on;
    if(q.token) tell(room, q, { t:'muted', on }); else if(q.sock) wsSend(q.sock, { t:'muted', on });
    sys(room, q.name + (on ? ' was muted by the host. 🔇' : ' was unmuted by the host. 🔊'));
    rosterUpd(room);
    if(!room.started) bcastLobby(room);
  },
  vp(conn, room, p, m){
    if(room.started && room.tournLock)                           // v2.5.64 tournament lock: scoring goes through ousts / the host -- VP self-adjust is a sandbox freedom
      return wsSend(conn.sock, { t:'err', msg:'VP is locked for this match (tournament lock) \u2014 scoring is via ousts.' });
    const d = parseFloat(m.d);
    if(Number.isFinite(d) && Math.abs(d) <= 3){
      const old = p.vp || 0;
      p.vp = Math.max(0, Math.min(10, Math.round((old + d) * 2) / 2));
      if(room.started && p.vp !== old){
        const line = 'adjusted own VP: ' + old + ' \u2192 ' + p.vp;
        ledgerAdd(room, room.players.indexOf(p) + 1, p.name, line);   // v2.5.65: the silent self-adjust now leaves an attributed trail
        tellAll(room, { t:'ledgerLive', seat: room.players.indexOf(p) + 1, name: p.name, rows: [line] }, [p]);   // v2.5.66: ...and the others hear it live
      }
      rosterUpd(room);
    }
  },
  unoust(conn, room, p, m){
    if(room.started && room.tournLock)                           // v2.5.64: under the lock only the host may reverse an oust (hostUnoust)
      return wsSend(conn.sock, { t:'err', msg:'Un-oust is host-only for this match (tournament lock).' });
    if(p.out) outBack(room, p, p.name + ' returns to the game.');   // srv-2.6.48 (B-9)
  },
  edgePass(conn, room, p, m){   // relay Edge handoff to the target player; sender already released it locally
    if(!room.started) return;
    const q=room.players[(m.toSeat|0)-1];
    const pos = m.pos && Number.isFinite(m.pos.x) && Number.isFinite(m.pos.y) ? { x: xy(m.pos.x), y: xy(m.pos.y) } : undefined;
    const h = edgeSeat(room); if(!q || q === p || (h && h !== p)) return;           // srv-2.7.6: somebody has taken it while this was on its way, and that page has been told so
    tell(room, q, {t:'edgePass', toSeat:m.toSeat|0, fromName:p.name, pos}); edgeTo(room, q, lineLast, _ask && _ask.by); deed(room, p, { t:'gone', edge: true }); showSeat(room, q); showSeat(room, p);   // srv-2.7.6: kept for a seat whose line is down; and the table reads one holder from this moment on
  },
  edgeTake(conn, room, p, m){   // a player took the Edge via their button → tell everyone else they lost it (Edge is unique)
    if(!room.started) return;
    if(_ago !== null && edgeSince(room, p, Date.now() - _ago)) return;   // srv-2.7.6: it was taken while this page's line was down, and somebody has taken it since. The page has been told that
    const e = {t:'edgeTake', bySeat:room.players.indexOf(p)+1, clearOnly:!!m.clearOnly}; edgeTo(room, m.clearOnly ? null : p, tellAll(room, e, [p]).n, _ask && _ask.by); deed(room, p, e, true); room.players.forEach(q => { if(q !== p && q.pub && q.pub.edge) showSeat(room, q); });   // srv-2.7.6: whoever takes it hears so too (a page that numbers): two that take it at once then agree on who was last
  },
  board(conn, room, p, m){
    const own = sanitizePub(m.pub, true), pub = sanitizePub(m.pub);
    if(!pub) return;                                // srv-2.6.60 (the fuzz): and the seat's own copy stays. A `board` without a board erased it, with the names of the face-down cards
    p.pubOwn = own;
    copyIs(p, m); if(m.blob !== undefined) GAME_HANDLERS.handEscrow(conn, room, p, m); if(room.started) edgeSays(room, p, !!pub.edge);   // srv-2.7.6: the sealed hand comes in the same message: one copy of the seat, true up to one number
    p.pubAt = Date.now(); p.pubLine = p.line; p.zeroAt = (m.pub.pool != null && pub.pool <= 0) ? (p.zeroAt || p.pubAt) : 0;   // srv-2.6.57: joinReply's myPubAge; and since when the seat is out of pool (oustedTogether)
    if(room.started){
      const rows = ledgerDiff(room, p, p.pub, pub, m.undo === true ? '↩ undo: ' : '');   // v2.5.65: server-authored resource ledger (lobby pushes are setup noise, skipped); v2.5.67: a client-claimed undo push prefixes the batch -- narrative aid, the deltas are true either way
      if(rows && rows.length)                           // v2.5.66: stream the SAME rows live to everyone else -- the opponents' running narration of your hard resources is now server-authored; the pusher keeps their own richer local lines (their client already narrated the action)
        tellAll(room, { t:'ledgerLive', seat: room.players.indexOf(p) + 1, name: p.name, rows }, [p]);
    }
    const same = m.own === true && !!p.pub && JSON.stringify(p.pub) === JSON.stringify(pub);   // srv-2.7.6: own: the page says that nothing has changed but what is its seat's alone (`use.way`), and so it is: the others have this board
    p.pub = pub; if(p.handNew && p.pubAt - p.handNew < 1000) p.handFor = pub.counts.hand; p.handNew = 0;   // srv-2.6.57: the hand came just before this board, so it is the one this board counts (seatsNoHand)
    if(!same) bcast(room, { t:'board', seat: room.players.indexOf(p) + 1, who: p.name, pub: shownOf(room, p) }, conn.sock);
  },
  handEscrow(conn, room, p, m){
    /* an opaque, client-encrypted hand blob. The server stores and routes it but
       never decrypts it: it holds no key -- though it sees the room password at every
       join, from which the key is derived, so it is trusted like a dealer (srv-2.6.52's
       note). It is never broadcast — only handed back to the seat's owner on reconnect
       or to whoever takes the seat over / loads it. */
    if(typeof m.blob === 'string' && m.blob.length <= 200000) p.handBlob = m.blob;
    else if(m.blob === null) p.handBlob = undefined;     // explicit clear (empty hand)
    else return;
    copyIs(p, m);
    if(p.pub && p.pub.counts) p.handFor = p.pub.counts.hand;             // srv-2.6.57: or just after it: a page older than v2.6.197 sends its hand when the table has been silent for a moment, and a seat that others keep busy has a copy from long ago
    p.handNew = p.pubAt = Date.now(); p.pubLine = p.line;   // srv-2.6.57: board and hand are one copy, as old as the later of the two. A play that changes the hand alone (a card into the library, another one drawn) sends no board
  },
  tool(conn, room, p, m){
    if(m.kind === 'coin'){
      tellAll(room, { t:'tool', kind:'coin', who: p.name, result: rnd(2) === 0 ? 'Heads' : 'Tails' });
    } else if(m.kind === 'die'){
      const n = [4,6,8,10,12,20].includes(m.n) ? m.n : 6;
      tellAll(room, { t:'tool', kind:'die', who: p.name, n, result: rnd(n) + 1 });
    } else if(m.kind === 'seating'){
      if(room.started) return wsSend(conn.sock, { t:'err', msg:'Seating is drawn in the lobby \u2014 the game has already started.' });   // v2.5.64: unconditional gate; mid-match this zeroed EVERYONE's vp/out and reshuffled the seats
      shuffle(room.players);
      room.players.forEach(q => { q.out = false; q.vp = 0; q.vpSeat = 0; q.vpLast = 0; });   // new seating = new game
      room.turnSeat = 1;
      tellAll(room, { t:'tool', kind:'seating', who: p.name, order: room.players.map(q => q.name) });
      turnTallyClear(room); tellAll(room, { t:'turn', seat: 1, who: room.players[0].name });
      rosterUpd(room);
    }
  },
  saveMatch(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can save the match.' });
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'Start the game before saving a match.' });
    if(!room.hasPass) return wsSend(conn.sock, { t:'err', code:'saveNeedsPass', msg: SAVE_NEEDS_PASS });   // srv-2.6.52: every room without a password hashed the same empty one -- one shared list of three for all of them
    let nm = cleanCard(m.name).slice(0, 40).trim();
    if(!nm){ const at = new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC'; nm = (room.name.slice(0, 40 - at.length - 1) + ' ' + at).trim(); }   // srv-2.6.52: with the time -- a second save the same day took the first one's name (the reference client names its own saves in local time)
    const clash = saves.get(nm);                          // v2.6.19 (uncertainty round): saveMatch never checked passHash on OVERWRITE --
    if(clash && !saveGroupOk(clash, room))                // delSave always did. Pre-existing cross-group clobber; on a public instance it is
      return wsSend(conn.sock, { t:'err', msg:'That save name is taken by another table. Pick a different name.' });   // a griefing vector (guess a name, destroy the save)
    if(clash && m.overwrite !== true)                     // srv-2.6.52: the group's own save is replaced only when the host says so (an older client gets the sentence)
      return wsSend(conn.sock, { t:'err', code:'saveExists', name: nm, savedAt: clash.savedAt || 0,
        msg:'A saved match named \u201c' + nm + '\u201d already exists (saved ' + new Date(clash.savedAt || 0).toISOString().slice(0, 16).replace('T', ' ') + ' UTC). Pick another name, or delete it first.' });
    if(!saves.has(nm) && saves.size >= MAX_SAVES)
      return wsSend(conn.sock, { t:'err', msg:'Saved-match limit reached (' + MAX_SAVES + '). Delete one first.' });
    if(!saves.has(nm)){                                   // H1-e (D4): per group cap -- overwriting an existing save never counts
      let g = 0; saves.forEach(sv => { if(saveGroupOk(sv, room)) g++; });
      if(g >= SAVES_PER_GROUP)
        return wsSend(conn.sock, { t:'err', msg:'Saved-match limit for this room and password (' + SAVES_PER_GROUP + ') is reached. Delete one first.' });
    }
    saves.set(nm, buildSave(room, nm));
    persistSaves();
    const mid = seatsMidMove(room), bare = seatsNoHand(room);
    const word = { t:'matchSaved', name: nm, at: Date.now(), saves: saveList(room), midMove: mid.length ? mid : undefined, noHand: bare.length ? bare : undefined }; if(p.token) tell(room, p, word); else wsSend(conn.sock, word);   // srv-2.6.57: midMove, noHand
    sys(room, p.name + ' saved the match as “' + nm + '”. 💾');
    console.log('[save] "' + room.name + '" saved as "' + nm + '" by ' + p.name);
  },
  listSaves(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can manage saved matches.' });
    wsSend(conn.sock, { t:'saveList', saves: saveList(room), needPass: !room.hasPass || undefined });   // srv-2.6.52: needPass -- this room cannot save (the client says why before the host tries)
  },
  delSave(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can manage saved matches.' });
    const s = saves.get(String(m.name || ''));
    if(s && saveGroupOk(s, room)){ saves.delete(s.name); persistSaves(); }
    wsSend(conn.sock, { t:'saveList', saves: saveList(room), needPass: !room.hasPass || undefined });
  },
  loadMatch(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can load a saved match.' });
    if(room.started) return wsSend(conn.sock, { t:'err', msg:'Load into a fresh lobby — finish or leave the current game first.' });
    const kept = saves.get(String(m.name || ''));
    if(!kept) return wsSend(conn.sock, { t:'err', msg:'No such saved match.' });
    const sv = deepCopy(kept);                            // srv-2.6.57: the room plays on with a copy
    if(!saveGroupOk(sv, room))                            // srv-2.6.52: the password AND the room name (a save from before srv-2.6.52 without a room name: the password alone)
      return wsSend(conn.sock, { t:'err', msg:'That match was saved in a room with another name or password. Create the room with the match\u2019s original name and password, then load.' });
    const myName = p.name.toLowerCase();
    const mine = (sv.players || []).find(sp => !sp.vacant && sp.name.toLowerCase() === myName);   // srv-2.6.48: an open seat is nobody's to load as
    if(!mine) return wsSend(conn.sock, { t:'err', msg:'Your name “' + p.name + '” wasn’t a player in this match. Rejoin the lobby as one of: ' + (sv.players || []).filter(s => !s.vacant).map(s => s.name).join(', ') + ' — then load.' });
    kept.touchedAt = Date.now(); persistSaves();          // H1-e: an active campaign never expires -- the 90-day TTL counts from the last save OR load

    /* srv-2.6.57: whoever is in this lobby stays in the room. One whose name holds a seat in the match has that seat at once, on the same line; the others
       watch. Until srv-2.6.56 every other socket was closed: the pages tried to come back with a token that meant nothing any more, each try counted as a
       wrong password, and where several players share one address the right password was refused after five of them. Two are sent away as before. A bot: it
       keeps its hand in its own process, no save holds it, and so a saved game cannot be taken up by one. And a page older than v2.6.197 with a seat in the
       match: such a page answers a seat it has not asked for by sending the server an empty one. */
    const here = room.players.filter(q => q !== p && q.sock).concat((room.watchers || []).filter(w => w.sock && !w.ref)), stay = [], away = [], now = Date.now();
    const hostTok = p.token, inMatch = q => (sv.players || []).some(sp => !sp.vacant && sp.name.toLowerCase() === q.name.toLowerCase());
    const bots = here.filter(q => q.bot).map(q => q.name), old = here.filter(q => !q.bot && inMatch(q) && !pageAtLeast(connOf(q.sock), '2.6.197'));
    const seats = (sv.players || []).map(sp => {
      const isMe = !sp.vacant && sp.name.toLowerCase() === myName;
      const k = (isMe || sp.vacant) ? null : (here.find(q => !q.bot && q.name.toLowerCase() === sp.name.toLowerCase() && !old.includes(q)) || null);
      const lost = (isMe || sp.vacant || k) ? null : (room.players.find(q => q !== p && !q.sock && !q.bot && q.token && pageAtLeast(q, '2.6.197') && q.name.toLowerCase() === sp.name.toLowerCase()) || null);   // their line is down for a moment: their token opens the seat when they are back
      const np = {
        name: sp.name, seatPick: sp.seatPick || null, vp: sp.vp || 0, out: !!sp.out, muted: !!sp.muted, vacant: !!sp.vacant, vpSeat: (sp.vpSeat | 0) || undefined, vpLast: (sp.vpLast | 0) || undefined,   // srv-2.6.48: an open seat stays open (its deck and board wait for the host's takeover)
        outBy: (sp.outBy | 0) || undefined, outRn: (sp.outRn | 0) || undefined, outLeft: sp.outLeft === true || undefined,   // srv-2.7.3
        game: sp.game || null, pub: sp.pub || null, pubOwn: sp.pubOwn || sp.pub || null,
        handBlob: sp.handBlob || undefined,
        token: isMe ? hostTok : ((k || lost) && (k || lost).token) || token(),
        sock: isMe ? conn.sock : k ? k.sock : null,
        last: now, off: (isMe || k || sp.vacant) ? 0 : now, gone: (isMe || k || sp.vacant) ? 0 : now,   // srv-2.6.48: an open seat has no clock
        anon: ((isMe ? p : k) || {}).anon || undefined,       // what somebody said when they joined holds while they stay
        v: ((k || lost) || {}).v || (k && connOf(k.sock) || {}).v || (isMe ? p.v : undefined),
        pubAt: now,                                           // srv-2.6.57: the copy counts from this moment, whatever a page has kept of a later evening
        came: ((isMe ? p : k || lost) || {}).came,            // srv-2.7.6: whoever is in the room is still here; whoever comes later comes then
        uid: newLine()
      };
      rebase(np, Array.isArray(sp.kept) ? sp.kept : [], sp.redo);      // srv-2.7.6: a card that was on its way when the match was saved
      if(k) stay.push({ was: k, np });
      return np;
    });
    const rest = here.filter(q => !stay.some(x => x.was === q)), extra = rest.filter(q => q.token && !q.bot && !old.includes(q));
    rest.forEach(q => { if(q.bot || old.includes(q)) away.push(q.sock); });
    { const l = hostLender(room), s = l && seats.find(q => !q.vacant && q.name.toLowerCase() === l.name.toLowerCase()); room.hostFrom = s ? s.token : null; }   // srv-2.7.5: who has lent the role gets it back at their seat in the match (a page older than v2.6.197 has a new token there)
    room.players = seats;
    room.watchers = (room.watchers || []).filter(w => w.sock && !stay.some(x => x.was === w) && !old.includes(w)).concat(extra.map(q => ({ name: q.name, sock: q.sock, muted: !!q.muted, came: q.came })));
    room.hostToken = hostTok;
    room.started = true; room.startedAt = sv.played >= 0 ? now - sv.played : 0; room.endAt = 0;   // srv-2.7.3: 0 -- a save from an older server does not say how long
    room.escrowSalt = sv.escrowSalt || room.escrowSalt || token();   // keep the salt the blobs were sealed under
    room.turnSeat = sv.turnSeat || 1; room.tn = sv.tn > 0 && sv.rn > 0 ? sv.tn | 0 : undefined; room.rn = sv.rn | 0; room.edgeAt = undefined; if(sv.edge >= 0) edgeTo(room, room.players[sv.edge - 1]);   // srv-2.7.6: a save from an older server does not say: then the boards do
    { const tq = room.players[room.turnSeat - 1]; if(!tq || tq.out || tq.vacant) room.turnSeat = nextLiveSeat(room, Math.max(0, Math.min(room.players.length, room.turnSeat | 0)) - 1) + 1; }   // srv-2.6.48: a save from srv-2.6.47 or older dropped its open seats, so its turnSeat can point past the table or at the wrong seat -- the turn goes to the next live seat
    room.reactSecs = sv.reactSecs || 5;
    room.helperPolicy = cleanHelperPolicy(sv.helperPolicy);
    room.chat = sv.chat !== false; room.specChat = sv.specChat !== false; room.tournLock = !!sv.tournLock;
    if(sv.boardMode === 'classic' || sv.boardMode === 'structured'){   // srv-2.6.48: the board style the boards were laid out in (a save from srv-2.6.47 or older carries none: the room keeps its own)
      room.boardMode = sv.boardMode;
      room.tableSetup = sv.boardMode === 'classic' && sv.tableSetup === true;
      room.tableLayout = (sv.boardMode === 'classic' && sv.tableLayout === 'large') ? 'large' : null;
    }
    room.ledger = Array.isArray(sv.ledger) ? sv.ledger.slice(-800) : [];   // v2.5.65: a loaded match keeps its evidence trail
    room.matchMins = sv.matchMins || 0;
    if(sv.timeCalled){ room.timeCalled = true; room.matchEnd = null; }
    else if(sv.matchRemaining != null){ room.timeCalled = false; room.matchEnd = Date.now() + sv.matchRemaining; }
    else { room.timeCalled = false; room.matchEnd = null; }

    const meP = room.players.find(q => q.token === hostTok);
    conn.player = meP; room.tally = null; room.said = []; room.saidCut = 0; room.turnWas = room.turnSeat;   // srv-2.7.6: nothing that was said in the lobby, or on the evening of the save, is told again
    stay.forEach(x => { const c = connOf(x.np.sock); if(c){ c.room = room; c.player = x.np; c.watch = false; c.wname = null; } });
    extra.forEach(q => { const c = connOf(q.sock); if(c){ c.player = null; c.watch = true; c.wname = q.name; } });

    away.forEach(sk => {
      const c = connOf(sk);
      if(c){ c.player = null; c.watch = false; c.room = null; }
      try{ wsSend(sk, { t:'err', msg:'The host loaded a saved match — rejoin with your name to take your seat.' }); }catch(e){}
      try{ wsClose(sk); }catch(e){}
    });

    const seatNo = room.players.indexOf(meP) + 1;
    wsSend(conn.sock, lineTo(meP, {
      t:'took', token: meP.token, seat: seatNo, line: meP.line = newLine(),
      deckName: meP.game ? meP.game.deckName : '',
      lib:   meP.game && meP.game.lib   ? meP.game.lib.length   : 0,
      crypt: meP.game && meP.game.crypt ? meP.game.crypt.length : 0,
      pub: meP.pubOwn || meP.pub || null,
      hand: [],
      escrowSalt: room.escrowSalt || undefined,
      handBlob: meP.handBlob || undefined,
      turn: room.turnSeat, matchEnd: room.matchEnd || undefined, reactSecs: room.reactSecs,
      hasPass: !!room.hasPass,
      boardMode: room.boardMode || undefined, tableSetup: room.tableSetup || undefined, tableLayout: room.tableLayout || undefined,   // srv-2.6.46: tableLayout rides along. srv-2.6.44: this `took` never carried boardMode -- the client's handler defaults an absent one to 'structured', so the HOST of a Classic room saw a Structured board after loading a saved match (everyone else rejoins through `joined`, which carries it)
      loaded: sv.name, srv: VERSION, ...sinceSays(room)     // srv-2.7.6: how long the match has been played: whoever loads it has only this message to know it from
    }, conn.sock));
    wsSend(conn.sock, { t:'helperPolicy', policy: room.helperPolicy });   // srv-2.6.57: the match's own, as everybody else reads it in their `joined`; the loader's page kept the lobby's
    room.players.forEach(q => { if(q !== meP && q.pub) wsSend(conn.sock, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: shownOf(room, q) }); });   // srv-2.6.57: whoever loads the match sees the seats nobody has come to, as everybody else does
    stay.forEach(x => joinReply(x.np.sock, room, x.np));
    room.watchers.forEach(w => watchReply(w.sock, room, w));
    { const miss = room.players.filter(q => !q.vacant && !q.sock).map(q => q.name);
      sys(room, p.name + ' loaded the saved match “' + sv.name + '”. 💾' + (miss.length ? ' Not here yet: ' + miss.join(', ') + '. Join with that name and the room’s password to take the seat.' : '')
        + (bots.length ? ' ' + bots.join(' and ') + ' left: a bot cannot take up a saved game.' : '')); }
    console.log('[save] "' + room.name + '" loaded match "' + sv.name + '" by ' + p.name);
    rosterUpd(room); scheduleRoomList();
    snapshot();
  },
  leave(conn, room, p, m){
    dropPlayer(conn, true);
  }
};

function handle(conn, raw){
  let m;
  try { m = JSON.parse(raw); } catch(err) { return; }
  if(!m || typeof m.t !== 'string') return;
  const hadRoom = !!conn.room, was = conn.room;   // srv-2.6.52: a leave / close takes the room off the connection -- it still changed what the snapshot holds
  const anew = m.t === 'create' || m.t === 'join'; if(anew) hashOld(conn);   // srv-2.6.60
  const held = _hold; _hold = [];                                            // held: a request that is handled inside another one (none is, today): its frames wait with the outer one's
  try {

  if(m.t === 'ping'){ const x = conn.watch ? watcherOf(conn) : conn.player; return wsSend(conn.sock, { t:'pong', ack: (x && x.num && x.took) || undefined }); }   // srv-2.7.6: is anybody there? Always answered, at a table and before one
  /* ---- create room ---- */
  if(m.t === 'hello'){
    // v2.5.68 (L1+L2): the browse/credential handshake. Unlocks the door (srvPass), grants
    // per-connection admin (adminPass -- dies with the socket, never stored), registers the
    // connection for live roomList pushes, and answers with the current list.
    if(CFG.srvPassHash && !conn.authed && m.srvPass !== undefined && !doorCheck(conn, m, raw)) return;
    if(CFG.adminPassHash && m.admin !== undefined){
      // srv-2.6.47 (the 16 Oct code review): the admin HTTP routes' lockout -- one bucket per address (ipLogAuth,
      // ERR_MAX wrong keys per ERR_WIN), read BEFORE the compare, so even the right key waits the window out.
      // srv-2.6.46 struck the server door's bucket and never read it back: unlimited guesses on the socket (350 in
      // 2.5 s in the probe), and behind a tunnel without --trust-proxy one person's wrong admin keys could lock the
      // door for everyone.
      if(adminLocked(conn.ip)) return wsSend(conn.sock, { t:'err', msg:'Too many wrong admin passwords. Wait a bit.' });
      const right = passTry(CFG, CFG.adminPassHash, m.admin, conn, raw); if(right === null) return;   // srv-2.6.60: it stands in line
      if(right){ conn.admin = true; }
      else {
        strike(ipLogAuth, conn.ip);
        return wsSend(conn.sock, { t:'err', msg:'Wrong admin password.' });
      }
    }
    if(!conn.room) LOBBY_CONNS.add(conn);
    return sendRoomList(conn);
  }
  if((m.t === 'create' || m.t === 'join') && !conn.room) conn.play = CORE.cleanStep(m.play);    // srv-2.7.0: see stepOf. A second join from a page that sits at a table changes nothing (the fuzz)
  if(m.t === 'create'){
    if(!doorCheck(conn, m, raw)) return;                                       // v2.5.68 L1: the server door
    conn.num = !!m.num;                                                        // srv-2.7.6: this page numbers what it asks for, and says what it has heard
    if(CFG.createPolicy === 'admin' && !conn.admin)
      return wsSend(conn.sock, { t:'err', msg:'Only the tournament admin can create rooms on this server.' });
    if(maintActive() && !conn.admin)                                           // v2.6.26: graceful drain -- existing games finish, new ones wait; admin connections test on
      return wsSend(conn.sock, { t:'err', msg: maintNotice() });
    const name = cleanName(m.room), pname = cleanName(m.name);
    if(!name || !pname) return wsSend(conn.sock, { t:'err', msg:'Room name and player name are required.' });
    if(rooms.has(name))  return wsSend(conn.sock, { t:'err', msg:'That room name is taken.' });
    if(rooms.size >= MAX_ROOMS && !desertedRoom()) return wsSend(conn.sock, { t:'err', msg:'The server is full (too many rooms).' });
    const loopback = conn.ip === '127.0.0.1' || conn.ip === '::1' || conn.ip === '::ffff:127.0.0.1';
    const word = m.pass || '', refWord = (m.refPass !== undefined && String(m.refPass) !== '') ? String(m.refPass).slice(0, 40) : '';
    if((!loopback && !conn.admin && strikes(ipCreates, conn.ip, CREATE_WIN) >= CREATE_MAX)) return wsSend(conn.sock, { t:'err', msg:'Room creation limit reached — try again later.' });   // srv-2.6.60: asked before the slow hash as well
    const passH = passMake(conn, word, raw), refH = passH && refWord ? passMake(conn, refWord, raw) : null; if(!passH || (refWord && !refH)) return;   // srv-2.6.60: it stands in line, and nothing has happened yet
    if(!loopback && !conn.admin){                       // v2.6.23 (Johan's tournament nuance): the ADMIN bypasses the create throttle --
      if(strikes(ipCreates, conn.ip, CREATE_WIN) >= CREATE_MAX)   // a --create-policy admin server (the tournament mode) previously throttled
        return wsSend(conn.sock, { t:'err', msg:'Room creation limit reached — try again later.' });   // its own organizer at table 5. Admin is password-authenticated; trusted by definition.
      strike(ipCreates, conn.ip);
    }
    // reservation gate: count rooms that have ever seated someone; a brand-new empty shell may not consume the last reserved slots
    { let pop = 0; rooms.forEach(r => { if(r.everPop) pop++; });
      const emptyShells = rooms.size - pop;
      if(emptyShells >= (MAX_ROOMS - RESERVED_POPULATED))
        return wsSend(conn.sock, { t:'err', msg:'The server is busy with too many idle rooms right now — try again shortly.' }); }
    const mins = parseInt(m.minutes, 10);
    const rs   = parseInt(m.react, 10);
    // v2.6.22: two-tier admission -- a NEW room may only take a reserved-populated slot if the room being created will be occupied.
    // At creation the creator always becomes a seated player (below), so a create counts as populated; the guard bites the EMPTY-shell
    // pattern where sockets linger in rooms nobody sits in. Empty rooms already self-delete on last-leave (the reap below adds the
    // never-seated short grace). The reservation is enforced here: if the only free slots are the reserved ones, a create still
    // succeeds (creator sits down = populated), but it flips everPop true so it is NOT itself squattable.
    const room = { name, passHash: passH, players: [], watchers: [], hostToken: null, created: Date.now(), everPop: false,
                   refHash: refH,   // srv-2.6.35: the room's referee password (null = no referees at this table)
                   started: !m.lobby,                          // lobby rooms wait for the host to Start
                   escrowSalt: token(),                        // public salt for client-side hand-escrow key derivation
                   anew: newLine(),                            // srv-2.7.6: where this room's game begins (wireNewGame)
                   matchEnd: (mins >= 5 && mins <= 600) ? Date.now() + mins * 60000 : null,
                   matchMins: (mins >= 5 && mins <= 600) ? mins : 0,
                   chat: m.chat !== false, specChat: m.specChat !== false,
                   helperPolicy: cleanHelperPolicy(m.helperPolicy),   // host-governed helper settings for the table
                   reactSecs: (rs >= 3 && rs <= 30) ? rs : 5,
                   tableView: (m.tableView === 'normal' || m.tableView === 'simplified') ? m.tableView : null, l3shape: (m.l3shape === 'square' || m.l3shape === 'circle') ? m.l3shape : null,
                   boardMode: m.boardMode === 'classic' ? 'classic' : 'structured',
                   tableLayout: (m.boardMode === 'classic' && m.tableLayout === 'large') ? 'large' : null,   // srv-2.6.46: 'Table layout' (Classic only) -- a room OPTION like tableSetup: the server stores it and tells every client; 'large' = cards a fifth larger and the lower seat row at the bottom edge, drawn the same on every screen. Anything else is the standard layout
                   tableSetup: m.boardMode === 'classic' && m.tableSetup === true,   // srv-2.6.44: 'Suggested table setup' (Classic only) -- a room OPTION the server stores and tells every client; the setup itself is the clients' (seat spots + four ordinary drawCrypt verbs), the deal below is untouched
                   tournLock: m.tournLock === true,            // v2.5.64 referee kit: after start, locks deck swaps + vp self-adjust + self-unoust (the host's own verbs are unaffected)
                   hasPass: !!(m.pass),                        // v2.5.68 L2: the lobby list shows a lock icon without revealing anything else
                   ledger: [] };                               // v2.5.65: server-authored resource history (see ledgerDiff)
    const p = { name: pname, token: token(), sock: conn.sock, last: Date.now(), off: 0, seatPick: null };
    connRelease(conn, room, null);
    room.hostToken = p.token;
    room.players.push(p); room.everPop = true;       // v2.6.22: the creator is a seated player -> a legit new room is 'real' at once; only ABANDONED empty shells become squatter targets
    if(rooms.size >= MAX_ROOMS){ const r = desertedRoom(); rooms.delete(r.name); scheduleRoomList(); console.log('[room] "' + r.name + '" gave way to a new one (nobody in it, and the server is full)'); }
    rooms.set(name, room); passKnow(room, passH, sha256hex(word)); if(refH) passKnow(room, refH, sha256hex(refWord)); conn.made = null;   // srv-2.6.60: from here on no guess at this room costs a slow hash
    conn.room = room; conn.player = p;
    if(m.bot === true) p.bot = true;                 // bot-elements exception (Johan, 13 July): a self-declared seat whose elements any player may control, since a headless bot cannot model every triggered ability
    if(m.anon === true) p.anon = true;               // v2.5.68 L2: opt-out from the lobby list's name column
    joinReply(conn.sock, room, p);
    vWarn(conn, m);
    console.log('[room] created "' + name + '" by ' + pname + (room.started ? '' : ' (lobby)'));
    return;
  }

  /* ---- join (also handles reconnect via token) ---- */
  if(m.t === 'join'){
    if(!doorCheck(conn, m, raw)) return;                                       // v2.5.68 L1: the server door (token reconnects also pass through -- the token proves the seat, srvPass proves the server)
    const room = rooms.get(cleanName(m.room));
    if(!room) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
    conn.num = !!m.num;                                                        // srv-2.7.6
    /* token reconnect — token is the credential, password not needed */
    if(m.token){
      const p = findByToken(room, String(m.token));
      if(p){
        if(!connRelease(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
        { const o = p.sock && p.sock !== conn.sock && connOf(p.sock), now = Date.now(); if(o && now - o.last > LINE_LIVE_MS){ if(!(p.gone && o.last - p.here < HOST_STAY_MS)) p.gone = o.last; p.here = now; } }   // srv-2.7.6: a page finds out by itself that its line is dead, before the server does: it was gone all the same, and since when (hostWatch)
        if(p.sock && p.sock !== conn.sock){ wsSend(p.sock, { t:'err', code:'moved', msg:'Your seat is open in another window now.' }); wsClose(p.sock); }   // kick the stale socket. srv-2.6.57: and say why -- a page that is alive behind it came back at once and threw this one out, and so on for ever
        if(!p.sock) p.here = Date.now();             // srv-2.7.5: back from being gone, not from another tab
        p.sock = conn.sock; p.last = Date.now(); p.off = 0; room.everPop = true;   // v2.6.22: a seated player marks the room real
        conn.room = room; conn.player = p;
        if(m.anon === true) p.anon = true;           // v2.5.68 L2
        if(m.bot === true) sitsAsBot(room, p);       // srv-2.6.43: a bot that reconnects keeps its seat's bot flag (the flag is a self-declaration at join; after a restart it is all the census has)
        const again = hostBack(room, p);             // srv-2.7.5: before the answer, whose list says who the host is
        joinReply(conn.sock, room, p);
        vWarn(conn, m);
        sys(room, p.name + ' reconnected.' + (again ? ' ' + p.name + ' is the host again.' : ''));
        rosterUpd(room); bcastLobby(room);
        return;
      }
      if((room.hasPass && !m.pass) || !m.name || m.bot === true)   // srv-2.7.5: a bot that dials again with the token of a seat it has been put out of does not sit down as somebody new (its host's computer slept, and the next game was under way). srv-2.6.57: a page that comes back by itself, with the token of a seat that is no more, or that has been taken by name since. It has guessed no password, so none is counted as wrong
        return wsSend(conn.sock, { t:'err', code:'seatGone', msg:'Your seat at this table is no longer kept — join again with your name' + (room.hasPass ? ' and the room’s password.' : '.') });
    }
    // Brute-force throttle on the room password. Behind a Cloudflare tunnel every
    // player shows up as the same loopback address, so a per-IP limit would be useless
    // there — it would either lock out ALL tunnel players at once (a shared 127.0.0.1
    // counter) or, if simply exempted, leave password-guessing completely unthrottled.
    // Instead we pick the key by context: a real address keeps the per-IP limit (an
    // internet/LAN attacker is throttled by their own IP, exactly as before), while a
    // tunnelled (loopback) join is throttled PER ROOM. That keeps the protection — five
    // wrong guesses against room X strike only room X — while a fat-fingering player in
    // one room can never lock players out of a different room. The "room:" prefix
    // namespaces the key so it can't collide with a real IP. (The 10-min cleanup sweep
    // below is key-agnostic, so these room: entries expire on their own.)
    const loopback = conn.ip === '127.0.0.1' || conn.ip === '::1' || conn.ip === '::ffff:127.0.0.1';
    const failKey  = loopback ? ('room:' + room.name) : conn.ip;
    if(strikes(ipFails, failKey, FAIL_WIN) >= FAIL_MAX)
      return wsSend(conn.sock, { t:'err', msg:'Too many failed attempts — try again in a few minutes.' });
    const right = passTry(room, room.passHash, m.pass || '', conn, raw); if(right === null) return;   // srv-2.6.60: it stands in line
    if(!right){
      strike(ipFails, failKey);
      return wsSend(conn.sock, { t:'err', msg:'Wrong password.' });
    }
    const pname = cleanName(m.name);
    if(!pname) return wsSend(conn.sock, { t:'err', msg:'Player name is required.' });
    let refJoin = false;                                                       // srv-2.6.35: Join as referee -- the key is the ROOM's, the strike key is the room password's
    if(m.refPass !== undefined && String(m.refPass) !== ''){
      if(!room.refHash) return wsSend(conn.sock, { t:'err', msg:'This room has no referee password.' });
      const key = passTry(room, room.refHash, String(m.refPass), conn, raw); if(key === null) return;
      if(!key){ strike(ipFails, failKey); return wsSend(conn.sock, { t:'err', msg:'Wrong referee password.' }); }
      refJoin = true;
    }
    if(m.spect || refJoin){
      room.watchers = room.watchers || [];
      const same = pageIn(m.seq) ? room.watchers.find(w => w.num && w.seq === m.seq && w.name === pname && w.sock !== conn.sock) : null;   // srv-2.7.6: this very page was watching, and its old line has not been found dead yet: it takes its own place. It was told that its name was taken, for over a minute
      if(same){ const c = connOf(same.sock); room.watchers = room.watchers.filter(w => w !== same); if(c){ c.room = null; c.watch = false; c.ref = false; } wsClose(same.sock); }
      if(room.watchers.length >= MAX_WATCHERS)            // H1-c: per-room spectator cap (none existed before -- hosting audit 17 July 2026)
        return wsSend(conn.sock, { t:'err', msg:'Spectator limit for this room (' + MAX_WATCHERS + ') is reached.' });
      { const lo = pname.toLowerCase();                              // v2.5.61 (review Finding 1): spectators dedup case-insensitively against BOTH seated players and other watchers, same rule the player join enforces - a watcher could previously take "alice" while "Alice" sat at the table, and case-SENSITIVE host lookups could then resolve to the wrong record
        const clash = room.players.some(x => !x.vacant && x.name.toLowerCase() === lo) ||
                      room.watchers.some(w => w.name.toLowerCase() === lo);
        if(clash) return wsSend(conn.sock, { t:'err', msg:'That name is taken at this table.' }); }
      if(!connRelease(conn, room, null)) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
      const w = { name: pname, sock: conn.sock, ref: refJoin || undefined };
      room.watchers.push(w);
      conn.room = room; conn.watch = true; conn.wname = pname; conn.ref = refJoin;
      watchReply(conn.sock, room, w);
      vWarn(conn, m);
      if(!same) sys(room, pname + ' is watching. 👁');
      rosterUpd(room);
      if(!room.started) bcastLobby(room);
      return;
    }
    const ex = room.players.find(p => p.name.toLowerCase() === pname.toLowerCase() && !p.vacant);
    if(!ex && room.started && room.players.some(q => q.vacant && q.name.toLowerCase() === pname.toLowerCase()))   // srv-2.6.48 (the review): an OPEN seat keeps its leaver's name, so this join would add a second seat with the same name -- every client then finds its seat by name and lands on the empty one
      return wsSend(conn.sock, { t:'err', msg:'That name belongs to an open seat at this table — join as a spectator, and the host can promote you into it.' });
    if(ex){
      if(ex.sock && !ex.off)
        return wsSend(conn.sock, { t:'err', msg:'That name is taken in this room. If it is you, on another device or in another window: close that page and join again.' });
      if(m.bot === true && room.started && ex.game)       // srv-2.6.57: a bot process that is not the one which sat here (that one has its token). The hand was in the other one; let in, it emptied the seat at its first turn
        return wsSend(conn.sock, { t:'err', msg:'A bot cannot take up a seat in a game that has begun: the hand was in the process that left.' });
      /* The seat's owner is back without their token (new tab, cleared storage):
         the name + the room password is enough to reclaim an offline seat.   */
      if(!connRelease(conn, room, ex)) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
      { const was = ex.token; ex.token = token(); if(room.hostToken === was) room.hostToken = ex.token; if(room.hostFrom === was) room.hostFrom = ex.token; }   // fresh credential — the old one is dead. srv-2.6.57: whoever held the table holds it again; the role stayed with the dead token, and then nobody could start, save or close
      ex.sock = conn.sock; ex.last = ex.here = Date.now(); ex.off = 0; room.everPop = true;   // srv-2.6.43: a reclaimed seat marks the room real too (the token path always did)
      conn.room = room; conn.player = ex;
      if(m.anon === true) ex.anon = true;            // v2.5.68 L2
      if(m.bot === true) sitsAsBot(room, ex);        // srv-2.6.43: see the token path
      const again = hostBack(room, ex);              // srv-2.7.5
      joinReply(conn.sock, room, ex);
      vWarn(conn, m);
      sys(room, ex.name + ' reconnected.' + (again ? ' ' + ex.name + ' is the host again.' : ''));
      rosterUpd(room); bcastLobby(room);       // srv-2.6.57: a lobby's list says at once that they are back
      return;
    }
    if(room.players.length >= MAX_PLAYERS)
      return wsSend(conn.sock, { t:'err', msg:'The room is full ('+MAX_PLAYERS+' seats).' });
    if(!connRelease(conn, room, null)) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
    const p = { name: pname, token: token(), sock: conn.sock, last: Date.now(), here: Date.now(), off: 0, seatPick: null };
    room.players.push(p);
    conn.room = room; conn.player = p;
    if(m.bot === true) p.bot = true;                 // bot-elements exception (Johan, 13 July) — see the create-path comment
    if(m.anon === true) p.anon = true;               // v2.5.68 L2
    joinReply(conn.sock, room, p);
    vWarn(conn, m);
    sys(room, pname + ' joined ' + (room.started ? 'the table (seat ' + room.players.length + ').' : 'the lobby.'));
    rosterUpd(room); turnFromNobody(room);
    if(!room.started) bcastLobby(room);
    return;
  }

  /* ---- spectators may only chat ---- */
  if(conn.room && conn.watch){
    const w = watcherOf(conn); if(m.t === 'back') return backFor(conn, conn.room, w, m);
    if(w && w.wait && m.t !== 'leave') return;                                 // srv-2.7.6: see below
    return watcherSays(conn, m);
  }

  /* ---- everything below requires being seated ---- */
  const room = conn.room, p = conn.player;
  if(!room || !p) return wsSend(conn.sock, { t:'err', msg:'Join a room first.' });
  p.last = Date.now();
  if(p.num && p.sock !== conn.sock) return;                                    // srv-2.7.6: a line that this seat has left. What it still had to say the page says again on the new one (`back`)
  if(m.t === 'back') return backFor(conn, room, p, m);
  if(p.wait && m.t !== 'leave') return;                                        // srv-2.7.6: sent before the page had heard that it sits here now (a match was loaded, a spectator took the seat up): a board of the lobby, say. What it had asked for comes again with `back`
  if(room.again && !room.started && OF_A_GAME.has(m.t)) return;   // srv-2.7.3: a word from the game that is over, still on its way when the table went back to its lobby: no board, no hand, no oust of it comes into the next one
  takeOne(conn, m);

  } catch(err){
    console.log('[error] message handler threw on a "' + (m && m.t) + '" message: ' + (err && err.message));
    try { wsSend(conn.sock, { t:'err', msg:'That action could not be processed.' }); } catch(e){}
  } finally {
    if(anew) hashGone(conn);
    try { journalAfter(conn, m, was); } catch(e){ console.log('[error] journal: ' + (e && e.message)); }   // srv-2.7.6: written first, said then
    { const L = _hold || []; _hold = held; L.forEach(f => wsSendFrame(f[0], f[1], f[2])); }
    try { snapAfter(conn, m, hadRoom); } catch(e){}   // srv-2.6.52: the table reaches the disk within moments of a change, not on the next minute's tick (a finally that threw would replace the message's own outcome)
  }
}

/* srv-2.6.57: a connection holds one place. One that creates or joins a room while it still sits somewhere gives that place up first: a lobby seat goes, a
   seat in a running game is kept as after a lost connection (its player can come back to it by name). False when that was the last one in the very room
   it is joining, which closed with it. */
function connRelease(conn, room, p){
  if(conn.room && !(p && conn.room === room && conn.player === p)) dropPlayer(conn, !conn.room.started);
  return rooms.get(room.name) === room;
}
function dropWatcher(conn, forGood){
  scheduleRoomList();                                                          // v2.5.68 L2: spectator counts change
  const room = conn.room;
  if(!room || !conn.watch) return;
  { const w = watcherOf(conn), o = w && w.seq && room.eyes && room.eyes.get(w.seq); if(o){ if(forGood) room.eyes.delete(w.seq); else { o[2] = Date.now(); note(room, 'e', [w.seq, o[2]]); } } }   // srv-2.7.6: cameAt
  room.watchers = (room.watchers || []).filter(w => w.sock !== conn.sock);
  sys(room, conn.wname + ' stopped watching.');
  rosterUpd(room);
  if(!room.started) bcastLobby(room);
  conn.room = null; conn.watch = false; conn.ref = false;
}
function dropPlayer(conn, forGood){
  if(conn.watch){ dropWatcher(conn, forGood); return; }
  const room = conn.room, p = conn.player;
  if(!room || !p) return;
  conn.room = null; conn.player = null;
  if(forGood){
    const wasHost = p.token === room.hostToken; let nowHost = null;
    if(room.started){
      /* srv-2.6.48 (the 16 Oct review, B-4): mid-game a LEAVE VACATES the seat, as the host's kick and
         demote always did. Seat = index + 1 for every verb, the turn, the tally's duel map and every
         client's boards: splicing the list renumbered everyone after the leaver -- the turn silently
         passed to the next player (no broadcast) and the real turn holder's pass was refused. The
         seat's deck and board wait for a replacement (the host's takeover); its credential is
         orphaned; the leaver's socket stays connected, so no 'removed' message and no close. */
      p.sock = null;
      vacateSeat(room, p, false);
    } else {
      const i = room.players.indexOf(p);
      if(i > -1) room.players.splice(i, 1);
    }
    if(wasHost){ const nh = hostHeir(room); if(nh){ hostSet(room, nh); if(!nh.bot) nowHost = nh.name; } }   // srv-2.6.48: the first seat still held -- an online human first, then any human (the review: an offline one was picked over one who was there)
    if(!room.started) room.players.forEach(q => { if(q.seatPick > room.players.length) q.seatPick = null; });
    sys(room, p.name + (room.started ? ' left the table — the seat is open: the host can promote a spectator to take it over. 🪑' : ' left the lobby.'));   // srv-2.6.48: mid-game the seat stays (vacant)
    if(nowHost) sys(room, nowHost + ' is the host now' + hostUntil(room));   // srv-2.6.59: nobody was told, the new one least of all
    console.log('[room] ' + p.name + ' left "' + room.name + '"');
  } else {
    p.sock = null; p.off = Date.now();
    const heard = p.off - conn.last > LINE_LIVE_MS ? conn.last : p.off;           // srv-2.7.5: a computer that falls asleep closes nothing: its line is silent, and is closed here after 75 to 105 seconds
    if(!(p.gone && heard - p.here < HOST_STAY_MS)) p.gone = heard;                // since when, for hostWatch
    if(shownOf(room, p) !== p.pub) showSeat(room, p);   // srv-2.7.6
    sys(room, p.name + ' disconnected.', [p]);
  }
  if(!room.players.some(q => !q.vacant)) closeRoomNow(room, 'The last player left — the table closed.');   // srv-2.6.48: every seat vacant = nobody left (a mid-game leave vacates now); closed out loud -- the silent delete left the spectators in a room that no longer existed
  else if(forGood && !humansLeft(room)){                            // srv-2.6.36 (Johan): the last human LEFT and only bots are seated -- close now instead of letting the hour-long all-offline rule hold an unplayable room in the list. Only on a real leave: a disconnect keeps its reconnect window (see the reaper's bot grace)
    closeRoomNow(room, 'The last player left — the table closed.');
  }
  else { rosterUpd(room); if(!room.started) bcastLobby(room); }
}

/* ---------- HTTP server (serves the client) + WS upgrade ---------- */
/* v2.6.2 (Johan: players who'd rather download card images into their own local folder
   than rely only on the browser's IndexedDB cache): serves an `images/` directory that sits
   NEXT TO the client file, mirroring the same "next to the client" folder Johan described.
   The regex requires the ENTIRE filename to be pure [a-z0-9] plus one recognised extension --
   by construction this can never contain '/' or '..', which is what the client's own
   norm(name) already produces, so a real card file always matches and nothing else can
   traverse out of IMAGES_DIR. The startsWith check afterward is defence-in-depth on top of
   that, not the primary guard. Missing folder/file -> plain 404, and the CLIENT's existing
   fallback chain (local -> cached-or-CDN) takes it from there; this route never needs its
   own "is the feature on" flag, since an absent folder is silently harmless.
   v2.6.4 widened this to ALSO cover card backs (fixed names cardbackcrypt.jpg/
   cardbacklibrary.jpg) and svg icons (path/superior-discipline/clan symbols, flattened to
   e.g. svg-path-caine.svg -- see the client's svgUrl()) -- hence '-' in the character class
   and 'svg' in the extension list; '/' and '..' remain unrepresentable either way. */
const IMAGES_DIR = path.resolve(path.dirname(CLIENT_FILE), 'images');
const IMG_FILE_RE = /^[a-z0-9-]+\.(webp|jpe?g|svg)$/i;
/* ---------- B-54: client error/report intake (design: elysium-error-telemetry-design.md) ---------- */
function errScrub(v, cap){ return String(v==null?'':v).replace(/[\u0000-\u001f\u007f]+/g,' ').slice(0, cap); }
function errRecord(m){                       // pure: parsed body -> whitelisted record (null = drop). Unit-tested in test-server-dispatch.js.
  if(!m || typeof m!=='object') return null;
  const rec={ ts:new Date().toISOString(),
    kind: m.kind==='report' ? 'report' : (m.kind==='csp' ? 'csp' : 'crash'),   // srv-2.6.50: 'csp' = a report from the page's report-only policy (client v2.6.173 cspReport), counted apart by the digest
    ver: errScrub(m.ver || (m.summary && m.summary.ver), 16),   // v2.6.27: reports carry ver only inside summary -- mirror the ua fallback below, or the digest histogram shows '?' (found by Johan's first real report)
    ua:  errScrub(m.ua || (m.summary && m.summary.ua), 120) };
  if(m.msg!==undefined)   rec.msg   = errScrub(m.msg, 300);
  if(m.src!==undefined)   rec.src   = errScrub(m.src, 200);
  if(m.line!==undefined)  rec.line  = m.line|0;
  if(m.col!==undefined)   rec.col   = m.col|0;
  if(m.stack!==undefined) rec.stack = errScrub(m.stack, 2000);
  if(m.mode!==undefined)  rec.mode  = errScrub(m.mode, 40);
  else if(m.summary && m.summary.mode!==undefined) rec.mode = errScrub(m.summary.mode, 40);   // v2.6.27: the SAME two-shape fallback as ver/ua -- field discipline, applied everywhere it fits
  if(m.note!==undefined)  rec.note  = errScrub(m.note, 500);
  if(Array.isArray(m.ring)) rec.ring = m.ring.slice(-ERR_RING_MAX).map(e =>
    (e && typeof e==='object' && e.m!==undefined) ? { t:dInt(e.t), m:errScrub(e.m, 200) }   // B-63: v2.6.60+ clients send {t,m} -- keep the timestamp (dInt, NOT |0: ms epochs overflow int32)
                                                  : errScrub(e, 200));                      // <=2.6.58 clients send bare strings -- the two-shape discipline, both shapes on disk
  if(m.summary && typeof m.summary==='object'){
    const su=m.summary;
    rec.summary = { mode:errScrub(su.mode,20), libN:su.libN|0, cryptN:su.cryptN|0,
                    hand:su.hand|0, cards:su.cards|0, deckName:errScrub(su.deckName,60) };
  }
  if(m.dump && typeof m.dump==='object'){ const dr=dumpRecord(m.dump); if(dr) rec.dump=dr; }   // B-63: the support bundle, whitelisted level by level
  if(m.dumpTrunc) rec.dumpTrunc=1;           // B-63: the client's degrade ladder dropped the dump to fit the budget
  if(m.dumpErr)   rec.dumpErr=1;             // B-63: buildDump threw client-side; the report still arrived (T7)
  return rec;                                // note: NO ip field -- the address lives only in the in-memory limiter
}
function dInt(v){ const n=Math.floor(+v); return Number.isFinite(n)?n:0; }   // B-63: safe integer coercion for ms epochs / long uptimes -- |0 would silently int32-wrap them
function dumpRecord(d){                      // B-63, pure: parsed dump -> whitelisted record (null = drop). The errRecord pattern one level down; unknown keys never reach disk at ANY depth. Unit-tested in test-server-dispatch.js.
  if(!d || typeof d!=='object') return null;
  const out={};
  if(d.game && typeof d.game==='object'){ const g=d.game; const gg={};
    gg.turn=dInt(g.turn); gg.phase=dInt(g.phase);
    gg.activeSeat=(g.activeSeat==null)?null:dInt(g.activeSeat);
    gg.mySeat=(g.mySeat==null)?null:dInt(g.mySeat);                          // null is meaningful: a spectator / unseated reporter
    if(Array.isArray(g.seats)) gg.seats=g.seats.slice(0,8).map(s=>{ if(!s||typeof s!=='object') return {};
      const r={ s:dInt(s.s), name:errScrub(s.name,40), pool:(s.pool==null)?null:dInt(s.pool) };
      if(s.out) r.out=1; if(s.vac) r.vac=1; return r; });
    gg.deckName=errScrub(g.deckName,60);
    gg.libN=dInt(g.libN); gg.cryptN=dInt(g.cryptN); gg.handN=dInt(g.handN);
    if(Array.isArray(g.hand)) gg.hand=g.hand.slice(0,120).map(n=>errScrub(n,60));
    if(Array.isArray(g.board)) gg.board=g.board.slice(0,600).map(c=>{ if(!c||typeof c!=='object') return {};
      const r={ id:errScrub(c.id,24), z:errScrub(c.z,16), s:(c.s==null)?null:dInt(c.s), x:dInt(c.x), y:dInt(c.y) };
      if(c.l) r.l=1; if(c.fd) r.fd=1;
      if(c.n!==undefined) r.n=errScrub(c.n,60);                              // ABSENT on opponents' face-down stubs -- the client filtered capture-side; a modified client could lie, the server cannot verify (manifest S6)
      if(c.k!==undefined) r.k=errScrub(c.k,2);
      if(c.b) r.b=dInt(c.b); if(c.u) r.u=dInt(c.u); if(c.g) r.g=dInt(c.g);
      if(Array.isArray(c.c)) r.c=c.c.slice(0,12).map(s=>errScrub(s,40));
      if(c.h!==undefined) r.h=errScrub(c.h,24);
      if(Array.isArray(c.att)) r.att=c.att.slice(0,12).map(s=>errScrub(s,24));
      if(c.sup!==undefined) r.sup=errScrub(c.sup,8);
      return r; });
    out.game=gg;
  }
  if(d.env && typeof d.env==='object'){ const e=d.env; const ee={};
    ee.ua=errScrub(e.ua,120); ee.screen=errScrub(e.screen,12);
    ee.dpr=Number.isFinite(+e.dpr)?Math.round(+e.dpr*100)/100:1;
    ee.lang=errScrub(e.lang,16); ee.uptimeMs=dInt(e.uptimeMs);
    if(e.ws && typeof e.ws==='object') ee.ws={ connected:!!e.ws.connected, status:errScrub(e.ws.status,8),
      reconnects:dInt(e.ws.reconnects), core:e.ws.core ? errScrub(e.ws.core,12) : undefined, lastMsgAgoMs:(e.ws.lastMsgAgoMs==null)?null:dInt(e.ws.lastMsgAgoMs) };
    if(e.db && typeof e.db==='object') ee.db={ loaded:!!e.db.loaded, cards:dInt(e.db.cards),
      source:(e.db.source==null)?null:errScrub(e.db.source,20) };
    if(e.storage && typeof e.storage==='object') ee.storage={ usedKB:(e.storage.usedKB==null)?null:dInt(e.storage.usedKB),
      quotaKB:(e.storage.quotaKB==null)?null:dInt(e.storage.quotaKB) };
    if(Array.isArray(e.decks)) ee.decks=e.decks.slice(0,30).map(x=>{ if(!x||typeof x!=='object') return {};
      const r={ name:errScrub(x.name,40), crypt:dInt(x.crypt), library:dInt(x.library), warn:x.warn?1:0 };
      if(x.era!==undefined) r.era=errScrub(x.era,8); return r; });
    if(e.settings && typeof e.settings==='object'){ const sg={}; let sn=0;   // srv-2.6.30: the whole settings surface. A SHAPE whitelist rather than a name list -- the field set is client-defined and grows, so types and sizes are the contract: keys /^[A-Za-z0-9_]{1,24}$/, values boolean | finite number (3-dp rounded) | scrubbed string <=32, at most 64 entries (srv-2.7.2: the client has 54 now; it was 48); objects, arrays, functions and everything else dropped. Nothing unvetted reaches disk, same guarantee as the name lists above.
      for(const k in e.settings){ if(sn>=64) break; if(!/^[A-Za-z0-9_]{1,24}$/.test(k)) continue;
        const v=e.settings[k];
        if(typeof v==='boolean'){ sg[k]=v; sn++; }
        else if(typeof v==='number'&&Number.isFinite(v)){ sg[k]=Math.round(v*1000)/1000; sn++; }
        else if(typeof v==='string'){ sg[k]=errScrub(v,32); sn++; } }
      if(sn) ee.settings=sg; }
    out.env=ee;
  }
  return (out.game || out.env) ? out : null;
}
function errAppend(rec){                       // shared JSONL sink: rotation + total-guard + best-effort append. Used by the client intake AND the server's own process hooks (v2.6.25 amend)
  try{
    const f=path.resolve(DATA_DIR, 'elysium-errors.log'), f1=f+'.1';
    let sz=0, sz1=0; try{ sz=fs.statSync(f).size; }catch(e){} try{ sz1=fs.statSync(f1).size; }catch(e){}
    if(sz+sz1 > ERR_TOTAL_MAX) return;         // disk guard of last resort
    if(sz > ERR_LOG_MAX){ try{ fs.renameSync(f, f1); }catch(e){} }
    fs.appendFileSync(f, JSON.stringify(rec)+'\n');   // srv-2.6.58: written before anything else happens, so the sweep never meets a record on its way, and an error that ends the process is on the disk
  }catch(e){}
}
let errSweptAt = 0;
function errSweep(now){                        // srv-2.6.58: records older than ERR_AGE_MS leave the log and its rotated half; the size limits above say nothing of age, and on a quiet host a report stayed for ever. At the start, then once a day. -> how many went
  errSweptAt = now; let gone = 0; const cut = new Date(now - ERR_AGE_MS).toISOString();
  for(const n of ['elysium-errors.log.1', 'elysium-errors.log']){
    const f = path.resolve(DATA_DIR, n); let txt, mode; try{ txt = fs.readFileSync(f, 'utf8'); mode = fs.statSync(f).mode & 0o777; }catch(e){ continue; } const rows = txt.split('\n').filter(Boolean);
    const at = l => { try{ return String(JSON.parse(l).ts || ''); }catch(e){ return ''; } };
    const keep = rows.filter(l => at(l) >= cut), old = rows.filter(l => at(l) && at(l) < cut).length;   // a line that nobody can read goes too: a server that was killed while it wrote. Left there, it would take the next record with it
    if(keep.length === rows.length && txt.endsWith('\n')) continue;
    try{ if(keep.length){ fs.writeFileSync(f + '.tmp', keep.join('\n') + '\n', { mode }); fs.renameSync(f + '.tmp', f); } else fs.unlinkSync(f); gone += old; }catch(e){}
  }
  if(gone) console.log('[errors] ' + gone + ' record(s) older than ' + Math.round(ERR_AGE_MS / 86400000) + ' days deleted');
  return gone;
}
function serverErrRecord(src, err){            // the server reporting on itself: same log, same reading tools, kind:'server'
  return { ts:new Date().toISOString(), kind:'server', ver:VERSION, src:errScrub(src,20),
           msg:errScrub(err && err.message || err, 300), stack:errScrub(err && err.stack, 2000) };
}
function notFound(res){ res.writeHead(404, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' }); res.end('Not found'); }   // srv-2.6.60: one answer for a wrong key and for a page that is not there, to the letter
function handleLogFetch(req, res){             // v2.6.25 amend (Johan): the pull half of the loop -- fetch the error log from ANY browser, admin-gated. 404-uniform on every failure (no key configured, wrong key, locked out): the route does not admit it exists
  const nope=()=>{ try{ notFound(res); }catch(e){} };
  if(!CFG.adminPassHash) return nope();        // no --admin-pass => the route is OFF
  let ip='?'; try{ ip=deriveIp(req.socket.remoteAddress, req.headers); }catch(e){}
  if(adminLocked(ip)) return nope();   // brute lockout: even a correct key waits out the window (srv-2.6.47: adminLocked, the loopback tolerance)
  let key=''; try{ key=new URL(req.url, 'http://x').searchParams.get('key') || ''; }catch(e){}
  if(!passTry(CFG, CFG.adminPassHash, key)){ strike(ipLogAuth, ip); return nope(); }
  let body='';                                  // rotated first keeps chronology; total is capped at 4 MB by construction
  try{ body += fs.readFileSync(path.resolve(DATA_DIR, 'elysium-errors.log.1'), 'utf8'); }catch(e){}
  try{ body += fs.readFileSync(path.resolve(DATA_DIR, 'elysium-errors.log'), 'utf8'); }catch(e){}
  const h={ 'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'no-store' };
  if(/[?&]dl=1\b/.test(req.url)) h['Content-Disposition']='attachment; filename="elysium-errors.txt"';
  try{ res.writeHead(200, h); res.end(body || '(log empty)\n'); }catch(e){}
}
function handleMaintenance(req, res){          // v2.6.26: GET /admin/maintenance?key=..[&on=1&hours=H&msg=..|&off=1] -- no action = status JSON. Same auth family as the log pull.
  const nope=()=>{ try{ notFound(res); }catch(e){} };
  if(!CFG.adminPassHash) return nope();
  let ip='?'; try{ ip=deriveIp(req.socket.remoteAddress, req.headers); }catch(e){}
  if(adminLocked(ip)) return nope();
  let q=null; try{ q=new URL(req.url, 'http://x').searchParams; }catch(e){ return nope(); }
  if(!passTry(CFG, CFG.adminPassHash, q.get('key') || '')){ strike(ipLogAuth, ip); return nope(); }
  if(q.get('on') === '1'){                     // strict: ?on=0 must not arm (truthy-string trap)
    const hours = Math.max(0.1, Math.min(72, parseFloat(q.get('hours')) || 4));
    maint = { until: Date.now() + hours * 3600000, msg: errScrub(q.get('msg') || '', 200), setAt: new Date().toISOString() };
    saveMaint();
    const note = maintNotice();
    rooms.forEach(room => sys(room, note));    // re-arming re-broadcasts: that IS the manual reminder button
  } else if(q.get('off') === '1'){
    maint = null; try{ fs.unlinkSync(maintFile()); }catch(e){}
  }
  const body = JSON.stringify({ active: maintActive(), until: maint ? new Date(maint.until).toISOString() : null, msg: maint ? maint.msg : null }) + '\n';
  try{ res.writeHead(200, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' }); res.end(body); }catch(e){}
}
function handleClientError(req, res){
  const done=()=>{ try{ res.writeHead(204, { 'Cache-Control':'no-store' }); res.end(); }catch(e){} };
  let ip='?'; try{ ip=deriveIp(req.socket.remoteAddress, req.headers); }catch(e){}
  let n=0, dead=false; const chunks=[];
  req.on('data', d=>{ n+=d.length; if(n>ERR_BODY_MAX){ dead=true; try{ req.destroy(); }catch(e){} return; } chunks.push(d); });
  req.on('end', ()=>{
    if(dead) return;
    if(strikes(ipErrs, ip, ERR_WIN) >= ERR_MAX) return done();     // silently dropped -- 204 always, no probing feedback
    strike(ipErrs, ip);
    let m=null; try{ m=JSON.parse(Buffer.concat(chunks).toString('utf8')); }catch(e){ return done(); }
    const rec=errRecord(m);
    if(!rec) return done();
    errAppend(rec);                             // best-effort fire-and-forget, same contract as persistence
    done();
  });
  req.on('error', ()=>{ try{ res.end(); }catch(e){} });
}
/* srv-2.6.50 (THE WATCHED DOOR; the security handoff's item 1): the client page's Content-Security-Policy, REPORT-ONLY for
   this release -- a browser reports what the policy would block and blocks nothing. Script hashes, not a nonce: a nonce
   changes the page on every request, and the bytes the server hands out must stay comparable with the release
   (client/served-check.js). The hashes are made from the very file being sent (cspScriptHashes), so the header cannot go
   stale when a new client is copied in without a restart. Every <script> element is hashed: the help tab's nav script
   lives in one that never runs on the page (#helpNavJs, type text/plain) and runs in the tab the client opens, a blob:
   document that inherits this policy. ws:// and wss:// to the page's own host are spelled out beside 'self' (older
   Safari did not let 'self' cover a socket). The client (v2.6.173+) passes each report to /client-error, so the Discord
   digest shows them; client/docs/elysium-security-plan.md says when this becomes the enforcing header and <meta>. */
const CSP_HOST_RE = /^(?:[A-Za-z0-9.-]{1,253}|\[[0-9A-Fa-f:.]{2,45}\])(?::\d{1,5})?$/;
const IMG_CSP = "default-src 'none'; img-src data:; style-src 'unsafe-inline'; sandbox";   // srv-2.6.50: an image (an SVG above all) opened on its own runs nothing
function cspScriptHashes(html){
  const s = String(html), out = [];
  const tagRe = /<!--|<script\b[^>]*>/ig;
  let m;
  while((m = tagRe.exec(s))){
    if(m[0] === '<!--'){ const e = s.indexOf('-->', m.index + 4); if(e < 0) break; tagRe.lastIndex = e + 3; continue; }   // a comment holds no script, whatever it says
    const start = m.index + m[0].length;
    const endRe = /<\/script/ig; endRe.lastIndex = start;
    const e = endRe.exec(s); if(!e) break;
    const text = s.slice(start, e.index).replace(/\r\n?/g, '\n');   // the HTML parser turns CR LF and a lone CR into LF before the hash is taken
    const h = "'sha256-" + crypto.createHash('sha256').update(text, 'utf8').digest('base64') + "'";
    if(out.indexOf(h) < 0) out.push(h);
    tagRe.lastIndex = e.index + 8;
  }
  return out;
}
function cspPolicy(hashes, host){
  const own = (typeof host === 'string' && CSP_HOST_RE.test(host)) ? (' ws://' + host + ' wss://' + host) : '';
  return "default-src 'self'; script-src 'self' " + hashes.join(' ')
       + "; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com"
       + "; img-src 'self' data: blob: https://static.krcg.org https://images.ctfassets.net"
       + "; connect-src 'self'" + own + " https://static.krcg.org"
       + "; object-src 'none'; base-uri 'none'; form-action 'none'";
}
function pageHeaders(html, host){
  const h = { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store',   // v2.6.21: standard hardening headers -- DENY framing (no legit embed case),
              'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer' };   // nosniff, and no referrer leakage from the app
  try{ h['Content-Security-Policy-Report-Only'] = cspPolicy(cspScriptHashes(html), host); }catch(e){}
  return h;
}
/* srv-2.6.60: THE PICTURE OF A SHARED LINK. Discord, Facebook or a forum reads the page's og: tags, and og:image has to be a whole address. The page names the official server's. Any other server hands the
   page out with its own there (this file carries the picture, SHARE_JPG at its end): somebody's own server does not point at ours. From elysium.cards the page goes out byte for byte as it was released,
   which is what served-check.js looks at. That one address is all that is ever changed: the host is written only when it looks like one, and nothing of the query (a room's name) at all. The forwarded
   scheme is anybody's word, and decides no more than an s in a tag that the same one reads. */
const SHARE_PATH = '/share.jpg', SHARE_AT = 'content="https://elysium.cards' + SHARE_PATH + '"';
function sharePage(data, host, proto){
  const h = String(host || ''), i = /^(?:www\.)?elysium\.cards$/i.test(h) ? -1 : data.subarray(0, 16384).indexOf(SHARE_AT); if(i < 0) return data;
  const own = CSP_HOST_RE.test(h) ? (/^https\b/i.test(String(proto || '')) ? 'https://' : 'http://') + h : '';
  return Buffer.concat([data.subarray(0, i), Buffer.from('content="' + own + SHARE_PATH + '"'), data.subarray(i + SHARE_AT.length)]);
}
const srv = http.createServer((req, res) => {
  if(req.method === 'POST' && req.url === '/client-error'){ handleClientError(req, res); return; }   // B-54: the ONLY body-reading route
  if(req.method === 'GET' && req.url.startsWith('/client-errors.txt')){ handleLogFetch(req, res); return; }   // v2.6.25 amend: admin-gated log pull (?key=<admin-pass>, ?dl=1 for attachment)
  if(req.method === 'GET' && req.url.startsWith('/admin/maintenance')){ handleMaintenance(req, res); return; }   // v2.6.26: graceful-drain control, same auth family
  if(req.method === 'GET' && req.url.startsWith('/images/')){
    let file; try{ file = decodeURIComponent(req.url.slice('/images/'.length)); }catch(e){ file = ''; }
    // v2.6.10 (Johan: the card DATABASE should be local-folder-able too, not just the images):
    // vtes.json is allowed as an EXPLICIT exact-name whitelist branch -- the regex below is NOT
    // widened to .json generally (exact-match is a tighter guarantee than another extension class).
    if(file === 'vtes.json'){
      fs.readFile(path.join(IMAGES_DIR, 'vtes.json'), (err, data) => {
        if(err){ res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': IMG_CSP });
        res.end(data);
      });
      return;
    }
    if(!IMG_FILE_RE.test(file)){ res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    const full = path.join(IMAGES_DIR, file);
    if(full !== IMAGES_DIR && !full.startsWith(IMAGES_DIR + path.sep)){ res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    const send = (err, data) => {
      if(err){ res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
      const ct = /\.svg$/i.test(file) ? 'image/svg+xml' : (/\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg');
      res.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': IMG_CSP });
      res.end(data);
    };
    fs.readFile(full, (err, data) => { if(err) fs.readFile(path.join(IMAGES_DIR, 'card', file), send); else send(null, data); });   // srv-2.6.60: ... or in images/card/, where KRCG's archive of all cards lays its pictures when it is unpacked into images/. The name is the same one, and still cannot hold a '/'
    return;
  }
  if(req.method === 'GET' && BOT_STATICS.has(req.url)){
    /* srv-2.6.28 (HB2c packaging): the hotseat-bot loader (client v2.6.60, hotLoadBotRes) fetches
       BOTH files from the serving host at start. EXACT req.url match -- no decoding, no user-shaped
       path ever touches the filesystem, so traversal is structurally impossible (the same
       tighter-than-regex guarantee the vtes.json whitelist chose). Served from __dirname: deploy
       artifacts versioned with the code (read-only is fine under the hardened unit -- the
       srv-2.6.20 EACCES class was WRITES). Cache 300 s, not vtes's 86400: the bot iterates fast,
       and the deploy ritual purges these two URLs at the edge (runbook).                        */
    /* srv-2.6.43: + the knowledge layer's data (bot v0.6.187 / v0.6.192): elysium-twd-profile.json and
       elysium-twd-archetypes.json. In node the bot reads them beside itself; in a browser the client fetches
       them from here and hands them to the bot (twdProfile / twdArchetypes). Still an exact Set.has(req.url) --
       nothing decoded, nothing pattern-matched -- and still purged at the edge on deploy (four URLs now).
       srv-2.7.4: + the shared card file, elysium-cards.json (what every card does, line by line, from the bot
       project's release): the page asks for it when cards lie on a table, bots or no bots, and works without it.
       Its .js twin is what a page opened from disk reads. */
    const nm = req.url.slice(1);
    fs.readFile(path.join(__dirname, nm), (err, data) => {
      if(err){ res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
      res.writeHead(200, { 'Content-Type': nm.endsWith('.js') ? 'application/javascript; charset=utf-8' : 'application/json; charset=utf-8',
                           'Cache-Control': 'public, max-age=300', 'X-Content-Type-Options': 'nosniff' });
      res.end(data);
    });
    return;
  }
  if((req.method === 'GET' || req.method === 'HEAD') && req.url === SHARE_PATH){   // srv-2.6.60
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': SHARE_JPG.length, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
    res.end(SHARE_JPG); return;
  }
  if((req.method === 'GET' || req.method === 'HEAD') && /^\/(?:index\.html)?(?:\?|$)/.test(req.url)){   // srv-2.6.60: HEAD too (a forum asks first whether a link is alive, and heard 404). srv-2.6.57: with or without a query -- PROTOCOL §9's links (/?server=&room=&name=) and every link that something had added to answered 404
    fs.readFile(CLIENT_FILE, (err, data) => {
      if(err){
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Elysium server is running, but the client file was not found:\n' + CLIENT_FILE +
                '\nPlace elysium-vtes-bord.html next to elysium-server.js (or pass its path as the 2nd argument).');
        return;
      }
      data = sharePage(data, req.headers.host, req.headers['x-forwarded-proto']);
      res.writeHead(200, pageHeaders(data, req.headers.host));   // v2.6.21's hardening headers + srv-2.6.50's report-only policy, its hashes made from these bytes
      res.end(data);
    });
    return;
  }
  if(req.method === 'GET' && req.url === '/healthz'){     // H1-f: uptime probe -- counts only, never names; no-store so the edge can't cache it
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size, conns: conns.size, v: VERSION }));
    return;
  }
  if(req.url === '/favicon.ico'){ res.writeHead(204); res.end(); return; }
  notFound(res);
});
srv.on('clientError', (err, sock) => { try{ sock.destroy(); }catch(e){} });
srv.on('error', err => {                                  // v2.6.19: a listen failure (typo'd --bind, port already in use) previously fell into
  console.log('[fatal] server error: ' + (err && err.message || err));   // the uncaughtException net and left a ZOMBIE -- running, logging, serving
  process.exit(1);                                        // nothing. Exit loudly instead, so systemd Restart=on-failure (or the operator) reacts.
});
srv.keepAliveTimeout = 65000;                             // v2.6.19 (H1-g revisited): a reusing proxy (cloudflared keeps origin connections
srv.headersTimeout   = 66000;                             // warm) racing Node's 5s default keep-alive close is the classic sporadic-502 class;
srv.requestTimeout   = 120000;                            // keep-alive sits ABOVE typical reuse windows, and the documented ordering holds:
                                                          // keepAlive < headers < request. WS connections detach from all three at upgrade.

function originOk(hdr){                                   // v2.6.21: CSWSH belt-and-braces. No cookies/session auth exists here, so the
  if(!CFG.origin) return true;                            // classic hijack is already defanged (tokens live in localStorage, unreachable
  if(!hdr) return true;                                   // cross-origin) -- what an allowlist closes is ABUSE-BY-PROXY: a malicious page
  return CFG.origin.has(String(hdr));                     // spending its visitors' per-IP budgets against us. Absent header = non-browser
}                                                         // client (bots/tools) = allowed; browsers always send Origin on WS.
srv.on('upgrade', (req, sock) => {
  const key = req.headers['sec-websocket-key'];
  if(!key || String(req.headers.upgrade || '').toLowerCase() !== 'websocket'){ sock.destroy(); return; }
  // Per-IP connection cap. IMPORTANT for tunnel play: when players reach us through a
  // Cloudflare quick tunnel (or any reverse proxy on this same machine), cloudflared
  // connects to localhost, so EVERY remote player shows up here as the loopback
  // address. We therefore exempt loopback from the per-IP cap -- otherwise the 2nd,
  // 3rd, ... tunnel player would be rejected as "too many connections from one IP" and
  // could never join. Direct LAN players still arrive with their own real addresses and
  // are capped normally. (The global per-connection message rate limit below still
  // applies to everyone, tunnelled or not.)
  // srv-2.6.60: that holds for a proxy that names nobody. With --trust-proxy the address is the player's own (deriveIp), and is counted: behind the
  // tunnel one person could open all MAX_CONN_TOTAL connections, and then nobody else got in.
  const ip = deriveIp(req.socket.remoteAddress, req.headers), loopback = isLoopback(ip), most = isLoopback(req.socket.remoteAddress) ? MAX_CONN_PROXIED : MAX_CONN_PER_IP;
  if(!originOk(req.headers.origin)){                      // v2.6.21: reject before any resource is spent
    console.log('[abuse] WS origin rejected (' + String(req.headers.origin) + ') from ' + ip);
    try{ sock.end('HTTP/1.1 403 Forbidden\r\n\r\n'); }catch(e){}
    return;
  }
  if(conns.size >= MAX_CONN_TOTAL){                       // H1-b: absolute ceiling, deliberately NOT loopback-exempt -- behind a tunnel
    console.log('[abuse] global connection ceiling (' + MAX_CONN_TOTAL + ') hit; refusing ' + ip);   // everyone is loopback, and this is the last-line memory guard
    sock.destroy(); return;
  }
  if(!loopback){
    let n = 0; conns.forEach(c => { if(c.ip === ip) n++; });
    if(n >= most || (n >= CONN_FEW && conns.size >= MAX_CONN_TOTAL - CONN_KEPT)){ console.log('[abuse] connection cap hit by ' + ip); sock.destroy(); return; }
  }
  const accept = crypto.createHash('sha1').update(key + WS_GUID).digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\n' +
             'Upgrade: websocket\r\nConnection: Upgrade\r\n' +
             'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  sock.setNoDelay(true);

  const conn = { sock, room: null, player: null, last: Date.now(), closed: false,
                 ip: deriveIp(req.socket.remoteAddress, req.headers), rate: [] };   // v2.5.68: --trust-proxy aware (spoof-safe: headers only believed from loopback)
  wsAttach(sock, {
    msg: raw => {
      if(!connRateOk(conn)) return false;
      handle(conn, raw);
    },
    ctrl: () => connRateOk(conn),                                   // srv-2.6.47: pings and pongs count too
    alive: ()  => { conn.last = Date.now(); if(conn.player) conn.player.last = conn.last; },
    close: ()  => connClosed(conn)
  });
  conns.add(conn);
  sock.on('close', () => conns.delete(conn));
});

/* The line is gone, by the browser's word or because it fell silent (below). A seat is kept for its player; srv-2.6.57: whoever watched is taken off the list.
   Until srv-2.6.56 they stayed on it for as long as the room lived: the count was wrong, their place under the cap was taken, and so was their name when
   they came back. */
function connClosed(conn){
  if(conn.closed) return;
  conn.closed = true;
  LOBBY_CONNS.delete(conn);   // v2.6.8: the debounced roomList push only self-prunes when a ROOM event schedules it — on a quiet server, hello'd-then-closed browsers otherwise accumulate forever (each holding a socket reference). Deleting here makes close the primary cleanup; the prune in scheduleRoomList stays as belt-and-braces for any path that misses this.
  if(conn.watch || (conn.player && conn.player.sock === conn.sock)) dropPlayer(conn, false);
}

/* ---------- Keepalive & cleanup ----------
   Every 30s we (a) reap any socket we haven't heard from in 75s and (b) send a
   WebSocket ping to the rest. The ping matters most for TUNNEL play: a Cloudflare
   quick tunnel drops a WebSocket after ~100s of silence, so a heartbeat well inside
   that window keeps an idle game from being cut off. The 75s reap is deliberately
   longer than two ping intervals, so a peer must miss two heartbeats before we let it
   go (one lost ping is forgiven). Browsers answer pings at the protocol level, so no
   client code is needed. */
const conns = new Set();
setInterval(() => {
  const now = Date.now();
  conns.forEach(c => {
    if(c.sock.destroyed){ conns.delete(c); return; }
    if(now - c.last > 75000){ try{ c.sock.destroy(); }catch(err){} conns.delete(c); return; }   // silent for 75s (2+ missed pings) -> reap
    wsSendFrame(c.sock, 0x9, Buffer.alloc(0));   // 0x9 = WS ping opcode; keeps the tunnel from idling us out
  });
}, 30000);
setInterval(() => {
  const now = Date.now();
  ipFails.forEach((a, ip) => { if(!a.some(t => now - t < FAIL_WIN)) ipFails.delete(ip); });
  ipCreates.forEach((a, ip) => { if(!a.some(t => now - t < CREATE_WIN)) ipCreates.delete(ip); });
  ipErrs.forEach((a, ip) => { if(!a.some(t => now - t < ERR_WIN)) ipErrs.delete(ip); });   // B-54
  ipLogAuth.forEach((a, ip) => { if(!a.some(t => now - t < ERR_WIN)) ipLogAuth.delete(ip); });
  rooms.forEach((room, name) => {
    if(!room.everPop && now - room.created > NEVER_POP_GRACE_MS){   // v2.6.22: never-seated shell -> short grace, then vac it (squatter sweep)
      rooms.delete(name); scheduleRoomList();
      console.log('[room] "' + name + '" reaped (never seated anyone in ' + Math.round(NEVER_POP_GRACE_MS/60000) + ' min)');
      return;
    }
    if(!room.players.length && !(room.watchers || []).some(w => w.sock)){   // srv-2.6.57: a lobby whose last player was moved out of it, and nobody else is there
      rooms.delete(name); scheduleRoomList();
      console.log('[room] "' + name + '" closed (nobody in it)');
      return;
    }
    const allOff = room.players.every(p => !p.sock);
    const oldest = Math.max(0, ...room.players.map(p => p.off || 0));
    /* srv-2.6.36: the hour is for a real table mid-match, where somebody is coming back.
       A room holding bots has a shorter honest life: the bots live in the host's tab, so
       once no human is online they are gone too and nothing in there can play. This also
       bounds the one case v2.6.104 could not reach -- a host who closes the TAB sends no
       helper-policy restore, so the locked policy dies with the room instead of outliving
       the session by an hour. */
    const botGrace = room.players.some(p => p.bot) && room.players.some(p => !p.bot);   // srv-2.6.48: a human SEAT, held or open -- humansLeft no longer counts an open seat, and a bot table whose humans were all moved out keeps the short grace it had
    const ttl = botGrace ? BOT_ROOM_GRACE_MS : 60 * 60000;
    if(allOff && room.players.length && now - oldest > ttl){
      rooms.delete(name); scheduleRoomList();
      console.log('[room] "' + name + '" expired (everyone offline > ' + Math.round(ttl / 60000) + ' min' + (botGrace ? ', bot table' : '') + ')');
    }
  });
  sweepSaves(now);                                        // H1-e (D4): the named-save TTL rides the same housekeeping tick
  if(Math.abs(now - errSweptAt) >= 86400000) errSweep(now);   // srv-2.6.58. abs: the machine's clock may have been set back
}, 10 * 60000);

/* ---------- Persistence: the table survives a server restart ---------- */
// DATA_DIR is defined beside the argv parse since srv-2.6.50 (the password salt is read from it at the first hash, see passSalt).
const STORE = path.resolve(DATA_DIR, 'elysium-rooms.json');
function makeAsyncFileWriter(finalPath){                  // H1-d: non-blocking persistence with in-flight coalescing -- at most one
  let busy = false, next = null;                          // write chain runs; the newest queued JSON wins. .tmp-then-rename keeps
  return function write(json){                            // the on-disk file atomic exactly like the old sync path did.
    if(busy){ next = json; return; }
    busy = true;
    fs.writeFile(finalPath + '.tmp', json, err => {
      const done = () => { busy = false; if(next !== null){ const j = next; next = null; write(j); } };
      if(err){ done(); return; }                          // best-effort, same contract as before
      fs.rename(finalPath + '.tmp', finalPath, () => done());
    });
  };
}
/* ---------- The journal (srv-2.7.6) ----------
   Between two snapshots every request is written down BEFORE anything is sent about it: one line, with what it changed at the table. A server that is killed
   has then forgotten nothing that it has said -- a page that comes back is told what it missed, and no request is taken twice. The snapshot and the lines
   after it are the table (journalPut is the reader). The small things of a room and its seats (every number, word and yes or no that a snapshot has) are
   compared with the last line, whatever the request was; what is bigger is said by J_LIGHT for the common verbs, and any other verb writes its room down whole.
   Each snapshot begins a file of its own (elysium-journal-<n>.jsonl) and says from which one on they come after it; it removes the older ones when it is on
   the disk. A line that was cut short by the crash is the last one, and is left out. The files belong to the snapshot they name (id): without it they are
   nothing, so deleting elysium-rooms.json empties the server, as it always has. */
const jFile = g => path.resolve(DATA_DIR, 'elysium-journal-' + g + '.jsonl');
const J_NONE = new Set(['none', 'hello', 'ping', 'fx', 'decide', 'ledgerGet', 'listSaves']);   // none: a word that is no verb (takeOne)
const J_LIGHT = { log:'', chat:'', say:'', roll:'', tool:'', logTo:'', revealHand:'', openHand:'', give:'', recall:'', recalled:'', ctrl:'', edgePass:'', edgeTake:'', browse:'', tally:'t', draw:'g', drawCrypt:'g', pileTop:'g',
  pileReturn:'g', pileTake:'g', shufPile:'g', reveal:'g', pileBulk:'g', board:'c', handEscrow:'c' };   // t: the counters, g: the seat's two piles, c: its copy. What is said, kept and taken is noted where it happens (note)
let jId = '', jGen = 0, jLow = 0, jFresh = true, jOff = false, jTold = false;   // jLow: no file below this one is left
const J_ROOM = new WeakMap();
function jOf(room){ let o = J_ROOM.get(room); if(!o) J_ROOM.set(room, o = { j: null, was: [] }); return o; }   // j: what the request under way has noted; was: the small things as they were last written. Not on the room: whoever looks at a room or writes it down finds nothing twice
function note(room, k, x){ const o = jOf(room), J = o.j = o.j || {}; (J[k] = J[k] || []).push(x); if(!_hold) journalLine(jRec(room, null, '')); }   // outside a request (a line that fell, the match clock): at once
let jKeys = [[], []];
function jSmall(room){                                    // -> [the room, seat, seat ...]: the small things that a snapshot has of them. BIG: there is one, and it is not small
  if(!jKeys[1].length){ const s = roomSnap(room); jKeys = [Object.keys(s), Object.keys((s.players || [])[0] || {}).filter(k => k !== 'handBlob')]; }
  const of = (o, K) => { const x = {}; K.forEach(k => { const v = o[k]; if(v !== undefined) x[k] = v !== null && typeof v === 'object' ? BIG : v; }); return x; };
  return [of(room, jKeys[0])].concat(room.players.map(q => of(q, jKeys[1])));
}
const BIG = Symbol('big');
function jDiff(x, was){ const d = {}; for(const k in x) if(x[k] !== was[k] && x[k] !== BIG) d[k] = x[k]; for(const k in was) if(!(k in x)) d[k] = null; return Object.keys(d).length ? d : null; }
function jRec(room, p, parts){
  const o = jOf(room), J = o.j || {}, i = p ? room.players.indexOf(p) : -1, d = Object.assign({ r: room.name }, J), c = parts.includes('c') && _copied === p, g = parts.includes('g'); o.j = null; _copied = null;
  if(parts.includes('t')) d.t = room.tally === undefined ? null : room.tally;
  if(i > -1 && (c || g)) d.p = [i, Object.assign({}, g && p.game ? { lib: p.game.lib, crypt: p.game.crypt } : null, c ? { copyN: p.copyN, copyBy: p.copyBy, pubOwn: p.pubOwn || null, pubAt: p.pubAt, pubLine: p.pubLine, handBlob: p.handBlob || null, handFor: p.handFor } : null)];
  const S = jSmall(room), W = o.was; o.was = S; S.forEach((x, k) => { const y = jDiff(x, W[k] || {}); if(!y) return; if(k) (d.n = d.n || []).push([k - 1, y]); else d.h = y; });
  return Object.keys(d).length > 1 ? d : null;
}
let diskBad = 0, diskTold = false;                        // when the disk last took no more (0: it takes everything), and whether the tables know
const DISK_FULL = 'The server cannot write to its disk: this table would not come back as it is after a restart.';
function diskTell(){                                      // a table is told when what happens at it is not written down any more, and when it is again (after a minute without a fault)
  const bad = diskBad > 0 && (jOff || snapBad > 0 || Date.now() - diskBad < 60000); if(bad === diskTold) return; diskTold = bad; if(!bad) diskBad = 0;
  rooms.forEach(r => { if(r.started) sys(r, bad ? DISK_FULL : 'The server can write to its disk again.'); });
}
{ const t = setInterval(diskTell, 5000); if(t && t.unref) t.unref(); }
function journalLine(d){
  if(!d || jOff) return;
  try{
    if(!jId){ snapshot(true); return; }                   // the first change of all: there is no snapshot yet that the lines could follow
    if(jFresh){ fs.writeFileSync(jFile(jGen), JSON.stringify({ id: jId }) + '\n'); jFresh = false; }
    fs.appendFileSync(jFile(jGen), JSON.stringify(d) + '\n'); jTold = false;
  }catch(err){ jOff = true; diskBad = Date.now(); if(!jTold) console.log('[store] the journal cannot be written (' + err.message + '): a server that is killed loses what it was told since its last snapshot'); jTold = true; }   // tried again after the next snapshot, and said once
}
function journalAfter(conn, m, was){                      // a request has been handled. was: the room the connection was in before it
  if(!m) return; const light = m.t === 'tool' && m.kind === 'seating' ? undefined : Object.prototype.hasOwnProperty.call(J_LIGHT, m.t) ? J_LIGHT[m.t] : undefined;
  [was, conn.room].forEach((r, i) => {
    if(!r || (i && r === was)) return;
    if(rooms.get(r.name) !== r){ jOf(r).j = null; if(!rooms.has(r.name)) journalLine({ r: r.name, x: 1 }); return; }   // it has closed
    if(J_NONE.has(m.t)) return journalLine(jRec(r, null, ''));
    if(light !== undefined && was === conn.room) return journalLine(jRec(r, conn.player, light));
    Object.assign(jOf(r), { j: null, was: jSmall(r) }); journalLine({ r: r.name, w: roomSnap(r) });
  });
}
function journalPut(data, d){                             // one line -> the stored rooms as they were after it
  const i = data.findIndex(r => r && r.name === d.r), R = data[i], end = (L, x, n) => (L || []).concat(x).slice(-n);
  if(d.x){ if(i > -1) data.splice(i, 1); return; }
  if(d.w){ if(i > -1) data[i] = d.w; else data.push(d.w); return; }
  if(!R) return; const P = R.players || [], seat = (L, f) => (L || []).forEach(x => { if(P[x[0]]) f(P[x[0]], x[1]); });
  if(d.p) seat([d.p], (p, x) => {
    if(x.lib) p.game = Object.assign({}, p.game, { lib: x.lib, crypt: x.crypt });
    if('copyN' in x){ ['copyN', 'copyBy', 'pubOwn', 'pubAt', 'pubLine', 'handBlob', 'handFor'].forEach(k => { p[k] = x[k]; }); p.kept = keptAfter(p.kept, x.copyN); }
  });
  (d.s || []).forEach(e => { const S = R.said = R.said || []; if(e.pop) S.pop(); const cut = keepIn(S, e, SAID_MAX, SAID_BYTES); if(cut) R.saidCut = cut; if(e.m.t === 'turn') R.turnWas = e.m.seat; });
  seat(d.k, (p, e) => { const cut = keepIn(p.kept = p.kept || [], e, KEPT_MAX, KEPT_BYTES, GOODS); if(cut) p.keptCut = cut; }); seat(d.re, (p, x) => { p.redo = end(p.redo, [x], REDO_MAX); }); seat(d.a, (p, x) => { p.asked = x; });
  (d.q || []).forEach(x => { R.seqs = end((R.seqs || []).filter(y => y[0] !== x[0]), [x], SEQS_MAX); }); (d.e || []).forEach(x => (R.eyes || []).forEach(y => { if(y[0] === x[0]) y[3] = x[1]; })); if(d.l) R.ledger = end(R.ledger, d.l, 800); if('t' in d) R.tally = d.t;
  if(d.h) Object.assign(R, d.h); seat(d.n, (p, x) => Object.assign(p, x));
}
function journalRead(data){                               // the stored rooms, and the lines that came after them
  const mark = data.find(r => r && r.journal && !r.name); if(!mark) return; jId = String(mark.id || ''); jGen = mark.journal | 0;
  let last = jGen, n = 0;
  for(let g = jGen; jId && g < jGen + 40; g++){
    let L; try{ if(!fs.existsSync(jFile(g))) continue; L = fs.readFileSync(jFile(g), 'utf8').split('\n'); }catch(e){ continue; }
    try{ if(JSON.parse(L[0]).id !== jId) continue; for(const x of L.slice(1)){ if(!x) continue; journalPut(data, JSON.parse(x)); n++; } }catch(e){}   // the line that the crash cut short
    last = g;
  }
  jGen = last + 1; if(n) console.log('[boot] ' + n + ' line(s) of the journal after the last snapshot');
}
function journalDrop(g){ for(let k = Math.max(1, Math.min(jLow || g, g - 45)); k < g; k++) try{ if(fs.existsSync(jFile(k))) fs.unlinkSync(jFile(k)); }catch(e){} jLow = g; }   // the snapshot that begins file g is on the disk: what came before is in it
/* srv-2.6.43: one room <-> its snapshot record, as two pure functions (the dispatch suite round-trips them).
   Found while adding botcfg here -- the snapshot had never carried:
     boardMode  a restored Classic table told every rejoining client it was Structured (joinReply defaults it);
     refHash    a restored room lost its referee password ('This room has no referee password.');
     matchMins  a new match in a restored room started without its clock;
     everPop    srv-2.6.22's squatter flag: a restored room read as a NEVER-SEATED shell, and the first
                10-minute sweep after a restart deleted every table whose players had not come back yet --
                'the table survives a restart' held only for tables someone rejoined within minutes;
     p.bot      the srv-2.6.36 census (humansLeft) counted a restored bot as a human.
   A legacy record (no everPop) that holds players WAS populated. Unknown / bad values fall back exactly as
   the create path would build them. */
function roomSnap(r){
  return {
    name: r.name, passHash: r.passHash, hostToken: r.hostToken, hostFrom: r.hostFrom || undefined, created: r.created,
    chat: r.chat !== false, specChat: r.specChat !== false, started: r.started !== false,
    turnSeat: r.turnSeat || null, matchEnd: r.matchEnd || null, tn: r.tn, rn: r.rn, edgeAt: r.edgeAt, edgeN: r.edgeN, edgeBy: r.edgeBy,   // srv-2.7.6: tn, rn, edge
    reactSecs: r.reactSecs || 5, timeCalled: !!r.timeCalled, escrowSalt: r.escrowSalt || null, tournLock: !!r.tournLock, hasPass: !!r.hasPass, ledger: (r.ledger || []).slice(-800),
    helperPolicy: r.helperPolicy || null,
    boardMode: r.boardMode === 'classic' ? 'classic' : 'structured', refHash: r.refHash || null, matchMins: r.matchMins || 0, everPop: !!r.everPop,
    tableSetup: !!r.tableSetup,
    tableLayout: r.tableLayout || null,   // srv-2.6.46
    tableView: r.tableView || undefined, l3shape: r.l3shape || undefined,   // srv-2.6.60 (the fuzz): the view the host has settled for the table. After a restart nobody was told of it any more
    hostLent: r.hostLent || undefined, actAt: r.actAt || undefined,          // srv-2.6.60 (the fuzz): with outAt, outAlone and zeroAt of a seat it tells which ousts go by one event (oustedTogether), also when the server is started again between them
    botcfg: r.botcfg || null,
    startedAt: r.startedAt || undefined, endAt: r.endAt || undefined, again: r.again || undefined,   // srv-2.7.3
    said: r.said || [], saidCut: r.saidCut || undefined, anew: r.anew || undefined, turnWas: r.turnWas, seqs: [...(r.seqs || [])], eyes: r.eyes && r.eyes.size ? [...r.eyes].map(x => [x[0], ...x[1]]) : undefined,   // srv-2.7.6: a server that starts again tells a page what it missed, and takes no request twice
    tally: r.tally,                       // srv-2.6.57: the counters of a block, a vote or a combat. The server had none after a restart, and the first strike threw the table back to the range, with one combatant
    players: r.players.map(p => ({ name: p.name, token: p.token, seatPick: p.seatPick || null, muted: !!p.muted, vacant: !!p.vacant, anon: !!p.anon || undefined,
      bot: p.bot ? true : undefined,
      vp: p.vp || 0, out: !!p.out, vpSeat: p.vpSeat || undefined, vpLast: p.vpLast || undefined, outAt: p.outAt || undefined, outAlone: p.outAlone || undefined, zeroAt: p.zeroAt || undefined, game: p.game || null, handBlob: p.handBlob || null,   // srv-2.6.48: + vpSeat
      outBy: p.outBy || undefined, outRn: p.outRn || undefined, outLeft: p.outLeft || undefined,   // srv-2.7.3
      pubAt: p.pubAt || undefined, pubLine: p.pubLine || undefined, v: p.v || undefined, play: p.play || undefined, handFor: p.handFor,   // srv-2.6.57; srv-2.7.0: play, what the seat's page reads of an event (stepOf)
      uid: p.uid, came: p.came, copyN: p.copyN, copyBy: p.copyBy, kept: p.kept, keptCut: p.keptCut || undefined, redo: p.redo, asked: p.asked,   // srv-2.7.6: what the seat is owed
      pubOwn: p.pubOwn || null }))   // srv-2.6.52: the seat's own board (hidden names kept, like a named save's pubOwn) -- a restart kept the decks and lost the boards, so a player back on another device, or after clearing the browser, had nothing to restore
  };
}
function when(v){ return Number.isFinite(v) && v > 0 ? v : 0; }      // srv-2.6.60: a moment read from the disk
function seatBoards(own){                                  // srv-2.6.52: a stored own board -> { pubOwn, pub }, both through the whitelist again
  const pubOwn = (own && typeof own === 'object') ? sanitizePub(own, true) : null;
  return pubOwn ? { pubOwn, pub: sanitizePub(pubOwn, false) } : {};
}
function eventsBack(L){                                    // srv-2.7.6: a stored list of events. The counter goes on above them
  const out = (Array.isArray(L) ? L : []).filter(e => e && Number.isFinite(e.n) && e.m && EVENTS.has(e.m.t)); out.forEach(e => { lineLast = Math.max(lineLast, e.n); }); return out;
}
function namesBack(L){ return new Map((Array.isArray(L) ? L : []).filter(x => Array.isArray(x) && SEQ_RE.test(String(x[0])) && Number.isFinite(x[1])).slice(-SEQS_MAX)); }   // pages by the name of their count
function eyesBack(L){                                       // who was watching, by their pages: every line is down now
  return new Map((Array.isArray(L) ? L : []).filter(x => Array.isArray(x) && SEQ_RE.test(String(x[0])) && Number.isFinite(x[1]) && Number.isFinite(x[2])).slice(-SEQS_MAX).map(x => { lineLast = Math.max(lineLast, x[1], x[2]); const o = [x[1], x[2], x[3] > 0 ? x[3] : 0]; EYES_WERE.set(o, Date.now()); return [x[0], o]; }));
}
function keptBack(p){
  [p.copyN, p.uid, p.came].forEach(n => { if(Number.isFinite(n)) lineLast = Math.max(lineLast, n); });
  /* came: a server that did not write it down says nothing of when somebody came, and whoever has a seat in its file was at that table */
  return { uid: Number.isFinite(p.uid) ? p.uid : undefined, came: Number.isFinite(p.came) ? p.came : p.vacant ? undefined : 0, copyN: Number.isFinite(p.copyN) ? p.copyN : undefined, copyBy: Array.isArray(p.copyBy) ? p.copyBy : undefined, kept: eventsBack(p.kept), keptCut: Number.isFinite(p.keptCut) ? p.keptCut : undefined, asked: p.asked && typeof p.asked === 'object' ? Object.assign({}, p.asked) : undefined, redo: Array.isArray(p.redo) ? p.redo.filter(x => typeof x === 'string').slice(-REDO_MAX) : undefined };
}
function roomUnsnap(r){
  const players = (r.players || []).map(p => ({ name: cleanName(p.name), token: p.token, seatPick: p.seatPick || null, muted: !!p.muted, vacant: !!p.vacant, anon: !!p.anon,   // srv-2.6.47: cleanName -- a name stored by srv-2.6.46 may carry a quote, and every lookup now cleans what it is given. srv-2.6.48: that comment had been put IN FRONT of seatPick / muted / vacant / anon, so srv-2.6.47 restored none of them (an open seat came back as an offline seat its old name could reclaim; a muted player came back unmuted)
    sock: null, last: Date.now(), off: Date.now(), gone: Date.now(), bot: p.bot === true ? true : undefined,
    vp: p.vp || 0, out: !!p.out, vpSeat: (p.vpSeat | 0) || undefined, vpLast: (p.vpLast | 0) || undefined, outAt: when(p.outAt), outAlone: p.outAlone === true, zeroAt: when(p.zeroAt), game: p.game || null, handBlob: p.handBlob || null,   // srv-2.6.48: + vpSeat
    outBy: (p.outBy | 0) || undefined, outRn: (p.outRn | 0) || undefined, outLeft: p.outLeft === true || undefined,   // srv-2.7.3
    pubAt: Number.isFinite(p.pubAt) && p.pubAt > 0 ? p.pubAt : undefined, pubLine: Number.isFinite(p.pubLine) && p.pubLine > 0 ? (lineLast = Math.max(lineLast, p.pubLine), p.pubLine) : undefined, v: typeof p.v === 'string' ? cleanName(p.v).slice(0, 12) : undefined, play: CORE.cleanStep(p.play) || undefined, handFor: Number.isFinite(p.handFor) ? p.handFor : undefined,
    ...keptBack(p), ...seatBoards(p.pubOwn) }));   // srv-2.6.52: the own board back, and the public one others are sent (joinReply) made from it
  const bc = (r.botcfg && typeof r.botcfg === 'object') ? botcfgMerge(r.botcfg.tempo, r.botcfg.waitSecs, null) : null;
  const mm = r.matchMins | 0;
  return {
    name: cleanName(r.name), passHash: passUpgrade(r.passHash) || (r.pass != null ? passHash(r.pass) : passHash('')), hostToken: r.hostToken || null, hostFrom: typeof r.hostFrom === 'string' ? r.hostFrom : null,   // srv-2.6.50: an old hash is wrapped (passUpgrade)
    created: r.created || Date.now(), turnSeat: r.turnSeat || null, tn: Number.isFinite(r.tn) ? r.tn : undefined, rn: Number.isFinite(r.rn) ? r.rn : undefined,
    edgeAt: Number.isFinite(r.edgeAt) ? r.edgeAt : undefined, edgeN: Number.isFinite(r.edgeN) ? r.edgeN : undefined, edgeBy: typeof r.edgeBy === 'string' ? r.edgeBy : undefined,
    matchEnd: r.matchEnd || null, reactSecs: r.reactSecs || 5, escrowSalt: r.escrowSalt || token(),
    helperPolicy: cleanHelperPolicy(r.helperPolicy),
    chat: r.chat !== false, specChat: r.specChat !== false, started: r.started !== false, tournLock: !!r.tournLock, hasPass: !!r.hasPass, ledger: Array.isArray(r.ledger) ? r.ledger.slice(-800) : [],
    said: eventsBack(r.said), saidCut: Number.isFinite(r.saidCut) ? r.saidCut : 0, anew: Number.isFinite(r.anew) ? r.anew : 0, turnWas: (r.turnWas === undefined ? r.turnSeat : r.turnWas) | 0, seqs: namesBack(r.seqs), eyes: eyesBack(r.eyes),   // srv-2.7.6
    timeCalled: !!r.timeCalled, watchers: [], tally: r.tally === null ? null : r.tally && typeof r.tally === 'object' && ['block', 'vote', 'combat', 'free'].includes(r.tally.mode) ? r.tally : undefined,
    boardMode: r.boardMode === 'classic' ? 'classic' : 'structured', refHash: (typeof r.refHash === 'string' && r.refHash) ? passUpgrade(r.refHash) : null,
    tableSetup: r.boardMode === 'classic' && r.tableSetup === true,   // srv-2.6.44: re-validated as the create path stores it
    tableLayout: (r.boardMode === 'classic' && r.tableLayout === 'large') ? 'large' : null,   // srv-2.6.46: re-validated the same way
    hostLent: r.hostLent === true, actAt: when(r.actAt), tableView: ['normal', 'simplified'].includes(r.tableView) ? r.tableView : null, l3shape: ['square', 'circle'].includes(r.l3shape) ? r.l3shape : null,
    matchMins: (mm >= 5 && mm <= 600) ? mm : 0,
    everPop: r.everPop === true || players.length > 0,
    startedAt: Number.isFinite(r.startedAt) && r.startedAt > 0 ? r.startedAt : 0, endAt: Number.isFinite(r.endAt) && r.endAt > 0 ? r.endAt : 0, again: r.again && typeof r.again === 'object' ? { by: cleanBy(r.again.by) } : null,   // srv-2.7.3
    botcfg: bc ? { tempo: bc.tempo, waitSecs: bc.waitSecs, who: String(r.botcfg.who || '').slice(0, 64) } : null,
    players
  };
}
let snapBusy = false, snapNext = false, snapBad = 0;          // snapBad: so many in a row could not be written. The lines after the last good one stand, file by file; after thirty no new one is begun, or a disk that is full for an evening has a thousand of them
function snapshot(sync){
  try{
    sync = sync === true; if(snapBusy && !sync){ snapNext = true; return; }   // one write at a time: when it is done the newest state is taken
    if(!jId) jId = token(); const g = ++jGen; jFresh = true; jOff = snapBad >= 30;     // srv-2.7.6: what changes from here on goes into a file of its own
    const data = [...rooms.values()].map(roomSnap).concat({ journal: g, id: jId });   // srv-2.6.43: one pure function per direction (the dispatch suite round-trips them)
    const json = JSON.stringify(data);
    if(sync){ fs.writeFileSync(STORE + '.tmp', json); fs.renameSync(STORE + '.tmp', STORE); snapBad = 0; journalDrop(g); return; }   // the exit path: the process is leaving, sync is CORRECT here (async would race process.exit)
    snapBusy = true; const done = bad => { snapBusy = false; if(bad) snapBad++; else { snapBad = 0; journalDrop(g); } if(snapNext){ snapNext = false; snapshot(); } };            // H1-d: the 60s tick no longer blocks the event loop
    fs.writeFile(STORE + '.tmp', json, err => { if(err) return done(true); fs.rename(STORE + '.tmp', STORE, e => done(!!e)); });
  }catch(err){ snapBusy = false; snapBad++; /* persistence is best-effort */ }
}
/* srv-2.6.52 (the owner, 24 Nov 2026 -- after a player's question whether a game can be lost): the snapshot went to disk on the 60 s tick and on a
   clean stop only. Measured on srv-2.6.51 with a real process: kill -9 a minute after the deal brought the table back with
   its library as it was at the tick, so the card drawn since was drawn AGAIN (it was already in the hand); kill -9 inside
   the first minute lost the room ('No such room.'); SIGTERM kept everything. Now every message that can change what
   roomSnap stores schedules a write: 250 ms after a deck, seat, turn, score or roster change (a burst rides one write),
   2 s after a board push or a hand escrow (the client pushes its board every second or so). The tick and the exit
   flush stay. A message that changes nothing persisted (chat, a phrase, a resolver count, a relay, a read) and anything
   from a socket that is not at a table schedules nothing. What is left: a hard crash inside those 250 ms (or 2 s for a
   board) -- the draw has reached the player by then. */
const SNAP_FAST_MS = 250, SNAP_SLOW_MS = 2000;
const SNAP_SKIP = new Set(['hello', 'log', 'chat', 'say', 'decide', 'fx', 'revealHand', 'logTo', 'openHand', 'tool', 'roll',
                           'ping', 'ledgerGet', 'listSaves', 'browse', 'edgePass', 'edgeTake', 'give', 'recall', 'recalled', 'ctrl']);
const SNAP_SLOW = new Set(['board', 'handEscrow', 'tally']);
let snapT = null, snapAt = 0, snapN = 0;
function scheduleSnapshot(ms){
  const at = Date.now() + ms;
  if(snapT && snapAt <= at) return;                       // a write is already due sooner -- this change rides along
  if(snapT) clearTimeout(snapT);
  snapAt = at;
  snapT = setTimeout(() => { snapT = null; snapAt = 0; snapN++; snapshot(); }, ms);
  if(snapT && snapT.unref) snapT.unref();
}
function snapAfter(conn, m, hadRoom){
  if(!m || (SNAP_SKIP.has(m.t) && !(m.t === 'tool' && m.kind === 'seating'))) return;   // srv-2.6.60 (the fuzz): the seating drawn in a lobby is the room's
  if(!(hadRoom || (conn && conn.room))) return;           // a socket that is not at a table changed no table
  scheduleSnapshot(SNAP_SLOW.has(m.t) && !(m.t === 'tally' && conn.room && !conn.room.tally) ? SNAP_SLOW_MS : SNAP_FAST_MS);   // srv-2.6.57: that a combat is over is written at once, or a server that is killed just then begins it again on every page
}
function restore(){
  try{
    if(!fs.existsSync(STORE)) return;
    if(Date.now() - fs.statSync(STORE).mtimeMs > 24 * 3600000) return;   // stale
    const data = JSON.parse(fs.readFileSync(STORE, 'utf8')); journalRead(data);
    let n = 0;
    for(const r of data){
      const room = (r && r.name) ? roomUnsnap(r) : null;   // srv-2.6.47: keyed by the CLEANED name -- join looks up rooms.get(cleanName(m.room)); a room stored as 'The "Club"' answered 'No such room.' after the restart
      if(!room || !room.name || rooms.has(room.name)) continue;
      rooms.set(room.name, room);   // srv-2.6.43: see roomSnap / roomUnsnap
      n++;
    }
    if(n) console.log('[boot] restored ' + n + ' room(s) from disk — token rejoin works as usual');
  }catch(err){ console.log('[boot] could not restore rooms: ' + err.message); }
}
restore();
loadMaint();   // v2.6.26: a crash-restart during the window must not silently reopen creation
setInterval(snapshot, 60000);
const _sleep = () => { snapshot(true); persistSaves(true); console.log('\n  Rooms saved. The table sleeps.'); process.exit(0); };   // H1-d: the EXIT flush stays synchronous by design
process.on('SIGINT',  _sleep);
process.on('SIGTERM', _sleep);   // v2.6.9: SIGTERM is what systemd stop / docker stop / plain kill actually send — the exact signals an always-on named-tunnel/VPS deployment uses. Without this, those paths died un-flushed (losing up to 60s of room state, per the setInterval(snapshot, 60000) cadence); Ctrl+C (SIGINT) was the only graceful exit.

/* ---------- Named match saves: a host can store a game under a name and
   load it back later. Unlike the room snapshot above, these do not expire with
   the room: they live until the host deletes them, or 90 days after their last
   save or load (H1-e). A save holds every seat's deck, boards and escrowed hand
   blob; the blob comes back to whoever rejoins with the room's password (the
   server holds no key, but it sees that password at every join and deals the
   cards -- it is trusted like a dealer, srv-2.6.52's correction of this note). */
const SAVES = path.resolve(DATA_DIR, 'elysium-saves.json');
const saves = new Map();
const writeSaves = makeAsyncFileWriter(SAVES);
function persistSaves(sync){
  try{
    const json = JSON.stringify([...saves.values()]);
    if(sync){ fs.writeFileSync(SAVES + '.tmp', json); fs.renameSync(SAVES + '.tmp', SAVES); }   // exit path only (see snapshot)
    else writeSaves(json);                                // H1-d
  }catch(err){ /* best-effort */ }
}
function sweepSaves(now){                                 // H1-e: extracted so the dispatch suite can drive the TTL directly
  let n = 0;
  saves.forEach((s, name) => { if(now - (s.touchedAt || s.savedAt || 0) > SAVE_TTL_MS){ saves.delete(name); n++; } });
  if(n){ persistSaves(); console.log('[save] expired ' + n + ' saved match(es) untouched > 90 days'); }
  return n;
}
function loadSaves(){
  try{
    if(!fs.existsSync(SAVES)) return;
    const data = JSON.parse(fs.readFileSync(SAVES, 'utf8'));
    if(Array.isArray(data)) for(const s of data){ if(s && s.name){ if(!s.touchedAt) s.touchedAt = s.savedAt || Date.now(); saves.set(s.name, saveUnsnap(s)); } }   // H1-e: legacy saves (pre-2.6.18) get their TTL clock backfilled from savedAt
    if(saves.size) console.log('[boot] loaded ' + saves.size + ' saved match(es)');
  }catch(err){ console.log('[boot] could not load saved matches: ' + err.message); }
}
loadSaves();
passBootDone();   // srv-2.6.50: both files are in -- write them now if an old hash was wrapped
errSweep(Date.now());   // srv-2.6.58: and what the error log has held too long goes at the start, not first after a day
/* srv-2.6.47 (the independent review): a save written under older rules is cleaned as it loads -- player names as
   cleanName (loadMatch matches them against the cleaned name of whoever loads, so 'Ann "A"' could no longer reclaim
   her seat), and each board through sanitizePub again (the clans and ids of a srv-2.6.46 save kept their quotes). */
function saveUnsnap(s){
  s.passHash = passUpgrade(s.passHash);                   // srv-2.6.50: an old hash is wrapped, the same as the room's (the group rule needs the two equal)
  if(Array.isArray(s.players)) s.players.forEach(sp => {
    if(!sp) return;
    sp.name = cleanName(sp.name);
    if(sp.pub) sp.pub = sanitizePub(sp.pub, false);
    if(sp.pubOwn) sp.pubOwn = sanitizePub(sp.pubOwn, true);
  });
  return s;
}
/* a self-contained snapshot of a started game, including every seat's public board. srv-2.6.57: a copy through and through -- a save held the live piles
   themselves, so every card drawn after it left it too, on disk at the next write, and a room loaded from it went on taking from it */
const deepCopy = o => o === undefined ? undefined : JSON.parse(JSON.stringify(o));
function buildSave(room, name){
  return deepCopy({
    name, savedAt: Date.now(), touchedAt: Date.now(), roomName: room.name, passHash: room.passHash,   // H1-e: touchedAt drives the 90-day TTL; save AND load refresh it
    started: true, turnSeat: room.turnSeat || 1, edge: room.players.indexOf(edgeSeat(room)) + 1, ...turnsOf(room),   // srv-2.7.6: edge: 0 nobody
    escrowSalt: room.escrowSalt || null,
    matchMins: room.matchMins || 0,
    matchRemaining: room.matchEnd ? Math.max(0, room.matchEnd - Date.now()) : null,
    timeCalled: !!room.timeCalled,
    played: room.startedAt ? Math.max(0, (room.endAt || Date.now()) - room.startedAt) : undefined,   // srv-2.7.3: how long the match has been played, evening upon evening
    reactSecs: room.reactSecs || 5,
    helperPolicy: room.helperPolicy || null,
    chat: room.chat !== false, specChat: room.specChat !== false, tournLock: !!room.tournLock,
    ledger: (room.ledger || []).slice(-800),
    boardMode: room.boardMode === 'classic' ? 'classic' : 'structured', tableSetup: !!room.tableSetup || undefined, tableLayout: room.tableLayout || undefined,   // srv-2.6.48: the board style the boards were laid out in (a Classic save loaded into a Structured lobby drew on the wrong board)
    players: room.players.map(q => ({   // srv-2.6.48: vacant seats kept (marked) -- dropping them renumbered the seats and the saved turnSeat could point past the table
      name: q.name, seatPick: q.seatPick || null, vp: q.vp || 0, out: !!q.out, muted: !!q.muted,
      vacant: !!q.vacant || undefined, vpSeat: q.vpSeat || undefined, vpLast: q.vpLast || undefined,   // srv-2.6.48
      outBy: q.outBy || undefined, outRn: q.outRn || undefined, outLeft: q.outLeft || undefined,   // srv-2.7.3
      game: q.game || null, pub: q.pub || null, pubOwn: q.pubOwn || q.pub || null,
      handBlob: q.handBlob || null, kept: goodsOf(room, q), redo: q.redo   // srv-2.7.6: and what is on its way to the seat (a card just drawn), or the piles in the save lack a card that no board has; with what its page has answered to it
    }))
  });
}
/* srv-2.6.57: whom the save caught in the middle of a move. The piles are the server's and change at once; the board and the hand that belong to them come
   from the page about a second later. Every board says how many cards its page believes are in its two piles, so a seat whose numbers are not the piles' is
   on its way: a card may be missing from its hand in the save. Not a page's that numbers (srv-2.7.6, copyBy): the save has what its copy lacks. Not a bot's (it keeps its hand itself), nor an open or an ousted seat's. */
function seatsMidMove(room){
  return room.players.filter(q => !q.vacant && !q.out && !q.bot && !q.copyBy && q.game && q.game.lib && q.game.crypt && q.pub && q.pub.counts
    && (q.pub.counts.library !== q.game.lib.length || q.pub.counts.crypt !== q.game.crypt.length)).map(q => q.name);
}
/* srv-2.6.57: whose hand the save does not hold as it is now: the board says that there is one, and no sealed copy of it has come, or one that came with a
   board that counted another number (handFor) (a page older than v2.6.197 that came back once
   sends it only when it changes; a player who goes on without a copy; another client that keeps none). */
function seatsNoHand(room){
  return room.players.filter(q => !q.vacant && !q.out && !q.bot && q.pub && q.pub.counts && q.pub.counts.hand > 0 && (!q.handBlob || (q.handFor !== undefined && q.handFor !== q.pub.counts.hand))).map(q => q.name);
}
/* srv-2.6.52 (the hosting plan's D4 said 'per room'; the code counted per password): a save belongs to the room NAME and
   the password it was saved under. Two groups that happen to share a password ('vtes') saw, overwrote and deleted each
   other's saves, and every room without a password shared one list of three. A save written before srv-2.6.52 always
   carries roomName (buildSave has stored it from the start); one without it keeps the password-only rule. The name is
   compared case-blind, trimmed. */
const SAVE_NEEDS_PASS = 'Saving needs a room password \u2014 the room\u2019s name and password keep your saves to your group. Create the room with a password to save matches.';
function saveRoomKey(n){ return cleanName(String(n || '')).trim().toLowerCase(); }
function saveGroupOk(s, room){
  if(!s || !room || s.passHash !== room.passHash) return false;
  return !s.roomName || saveRoomKey(s.roomName) === saveRoomKey(room.name);
}
/* the host only sees saves of their own group: this room's name and password */
function saveList(room){
  return [...saves.values()]
    .filter(s => saveGroupOk(s, room))
    .sort((a, b) => b.savedAt - a.savedAt)
    .map(s => ({ name: s.name, savedAt: s.savedAt, roomName: s.roomName,
                 turn: s.turnSeat || 1, turnOf: ((s.players || [])[(s.turnSeat || 1) - 1] || {}).name || undefined, players: (s.players || []).filter(q => !q.vacant).map(q => q.name) }));   // srv-2.6.48: an open seat is nobody's
}

/* Match clocks: call time once when a room's clock runs out */
setInterval(() => {
  const now = Date.now();
  rooms.forEach(room => {
    if(room.matchEnd && !room.timeCalled && now >= room.matchEnd){
      room.timeCalled = true; endMark(room); scheduleSnapshot(SNAP_FAST_MS);   // srv-2.6.60 (the fuzz): on the disk at once, or a server that falls within the next minute calls it again
      sys(room, '⏰ Time is called — the match clock has run out.');
      bcast(room, { t:'timeup' });
    }
    hostWatch(room, now);                                           // srv-2.7.5
  });
}, 5000);

/* ---------- Boot ---------- */
srv.listen(PORT, CFG.bind || undefined, () => {         // H1-a: --bind 127.0.0.1 behind a tunnel = the raw port is unreachable even on-LAN
  console.log('');
  console.log('  ELYSIUM server v' + VERSION + ' — the table is open');
  console.log('  ----------------------------------------');
  console.log('  Local:    http://localhost:' + PORT);
  console.log('  Images:   ' + IMAGES_DIR + '  (optional -- served at /images/<file> when present; see Settings \u2192 "Check a local images folder")');
  if(CFG.srvPassHash)   console.log('  Door:     --server-pass is ON (hello/create/join require it)');
  if(CFG.adminPassHash) console.log('  Admin:    --admin-pass is ON' + (CFG.createPolicy === 'admin' ? ' (room creation is admin-only)' : ''));
  if(CFG.trustProxy)    console.log('  Proxy:    --trust-proxy' + (CFG.trustProxy === 'xff' ? ' xff is ON (the rightmost X-Forwarded-For believed from loopback; CF-Connecting-IP ignored)' : ' is ON (CF-Connecting-IP, else the rightmost X-Forwarded-For, believed from loopback)'));
  if(CFG.bind) console.log('  Bind:     --bind ' + CFG.bind + (CFG.bind === '127.0.0.1' || CFG.bind === '::1' ? '  (loopback only -- LAN addresses below are NOT served)' : ''));
  const ifs = os.networkInterfaces();
  if(!CFG.bind || CFG.bind === '0.0.0.0' || CFG.bind === '::') Object.keys(ifs).forEach(k => (ifs[k] || []).forEach(a => {
    if(a.family === 'IPv4' && !a.internal)
      console.log('  Network:  http://' + a.address + ':' + PORT + '   (share this with friends on your LAN/VPN)');
  }));
  console.log('  Client:   ' + CLIENT_FILE + (fs.existsSync(CLIENT_FILE) ? '' : '   (NOT FOUND!)'));
  console.log('  Data:     ' + DATA_DIR);   // v2.6.20: make the persistence location visible at boot -- the silent-EACCES class dies in daylight
  console.log('  Stop with Ctrl+C. No dependencies, no install — just Node.');
  console.log('');
});

/* ---------- srv-2.6.60: the picture of a shared link (GET /share.jpg, see sharePage), 1200 x 630 ----------
   Our own drawing (tools/share-card.html in the repository): a felt table, an ankh and the name. Here, and not in a file of its own, so that a deploy copies no more than before and every server
   has it. Written by tools/share-card.js: change the drawing and run it, never edit the lines below. */
/* @@SHARE-BEGIN@@ */
const SHARE_JPG = Buffer.from(`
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
4+052vPS7turxyGXqGHGbh2Zm/WlGNi7MJJNuqSQkkJJCSQkkJJCel5sxy9ujy8zXnJmPjng5tleNyLPNrxvrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608
mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrTyYetPJh608mHrV+bYXYWbZ
lPNmemUryPPw8sPS82TZhJJljJISSEkhJISSEkhJISSEkhJIS2SW1pJZJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQkkJJCSQk
kJJCSQkkIshVVJZJJZJISSEkhJISSEkh/8QAOBAAAAUCBAQEBAQHAQEBAAAAAAECAwQFEQYQEhUTFBYyIDAxRCEzNVAiI0BgJCU0NkJDcEFRRv/aAAgBAQABCAHzSIzOxJhylehU6T/7tjw2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtj
o2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6Ns
dG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NsdG2OjbHRtjo2x0bY6NteB06T/4qHKT6mRkdj/TobW4rShFN
X/tRFioBK0lZNzP983MgatRWUuLFWF01f+pba21aV/okIW4okoap6E/F4jJKdKMkNuOHZDVCqrnxJGFqgfd0o/8A5dLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcdLjpcd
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
L5XyuLi4uLi4uLi4uLi4uLi4uLi4uLi4uL5XF8ri/guL5XFxfwXzv+psYJAIiIJSpRkSWKalCeLKlVI1FwmA20pw/g88nTwmvLZf0loccZsWtAZkOsKu2U2HKIkyXqUu2thbbjZ2WNJDQQ0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQ
NA0DQNA0DQNA0DQNA0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jSNI0jQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQNA0DQQ0lkhtxw7IZpS7a3zmw4
pGmM9IdfVqcDbN061vP6i0N+a08tpV0lwXuxaFIOyg1IeZO7aKsZlpftSHhtCV/FpVJll6bbNG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0w
bdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0w
bdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbdMG3TBt0wbZNCaTLP12hKPi7akMhdWMi0sOvvPHdwIQpZ2SfBZ7nXluqur9AiSsk6Vklhz5a2nG+7IjMvRMqSn05+
YNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3G
YNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3GYNxmDcZg3G
YNxmDcZg3GYNxmDcZg3GYNxmDcZg5+YFSpKvUzM/XJDTjnbpYb+YuSs06UfpG33m+3mGVfM0xldvKrPtOLIIcF0hoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoW
NCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoWNCxoW
NCxoWNCxoWNCxoWNCwTLpgosgxyqy7tMZPdzDKfluPvOd36olrL047w5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOY
kDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOY
kDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDmJA5iQOYkDjvA1rP18//xABMEAABAgIDCgwCCAUDBAIDAAABAAIDEQQSkRAhMUFRUpKx0eETICIwMkJTYXGBocEjogVQVGBicHKyFDNAgvBD
0vE0k8LDJHNEo7P/2gAIAQEACT8B50TUF3ne1qoPFyiQ7VFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFh
WnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYo
sK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07
FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FFhWnYosK07FEh2qofBygu8r6Ev6hpJ7k8N7sJUOt3uQDR3C
X37AcO8TUOr3tTw7uwFNIPf/AEbSSnTOa33KaGjILrHOOQCaoxH6iG61EhN8yVSoY8lT2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T
2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9
U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mj
vVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9mjvVPZo71T2aO9U9lm9UqGfJRITvMhUYn9JDtSY5pyESutDhkKdI5r
vYppB/oOSzLjPgm1R6m4JlfBZ+LDYn/xEQYulqvKiQ4be/YFSS39N5R4jvFxP33jxG+DiFSS79V9USHEb3bCon8PEOLo67y+Mz8OGxCRuNrD1C5TMuMePPC/iZtu/ChZzsfgoPCxMcQ7VFNXMF5txyZagAneif6BP9An+gT/AECf6BP9An+g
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
2BRjYFGNgUY2BRjYFGNgUY2BRjYFGNgUY2BRjYFGNgUY+ijOUZ9vEaSn1jmt2oBjcg9/6V5lkxKD5svKMW9zhsTmO8HKE5Q3WJpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE
02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmm
xNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYmmxNNiabE02JpsTTYobrFCcnMb4uUYu7mjaoPm++nmWTF/VuIUV9qjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SK
jP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/
SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9Iq
M/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqM/SKjP0ioz9IqK+1OJ/oP//EACsQAQACAQIEBgIDAQEBAAAAAAEAERAhMSBBUfAwYXGBsfGRoUDB0eFgUP/aAAgBAQABPxDxTyk7AWz49oO/RD+rh/1f+f8AtUCBAgQI
ECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECBAgQIECB/7v/Ib9EP7qfHt/SPlI3Ep/kFErkLm98nf1zZU+rf6KI/kIF8I7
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
JJJJJJJJJJJJJJJJJJJJJJJJJJJJJFd/yYbXryv8D//EADARAAICAQMCBQMEAgMBAQAAAAECAAMSBBEUEBMgITIzNCIxQAUjMFBBQiRSYBVR/9oACAECAQEIAPC9iJ6m1Y/1Oqt/xybpybpybpybpybpybpybpybpybpybpybpybpybpybpy
bpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpybpyboNVb/ldWP8AZLEf0/wO6oN2s1Dt5Kzovm3dZvRteZhbMLZh
bMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbMLZhbNrxO6y+tXRvNa9Q6+TI6uN18Ntq1ruXdnOTZu52
rq0+58k0n/YUVCduuduuduuduuduuduuduuduuduuYVzCuYVzCuYVzCuYVzCuY1zGuY1zGuY1zGuY1zGubJNkmyTaubVzaubJNkmyTFJjXMa5jXMa5jXMa5jXMK5hXMK5hXMK5hXMK5hXO3XO3XO3XO3XO3XO3XO3XO3XO3XDRUY+k/626fY
+ebJ5WI7IclqtWxdx1dwili7liWbzuMp024BYAKNh/HvN5vN5vN5vN5vN5vN5vMplMplMplM5nM5lMplMplMpvN5vN5vN5vN5vN5vN5v/IQGGxu02wJXzpMRypDKjh1DDpqHyfEPvY/bGnpB8z+XvN4TCYWmUymUDQGAzebzeb/laikDzCb1
v2zp7MXxMsfBGaO4RGY6ao7KCAAAB+bvCYWhtP8AjuNBb/8AoO43AM3m/wCaQCCDqajsQEYOisK3zRWmqPkiy76nqSaVfU35xhMJlree0qrBGTbJLKwBktL+ePQGD87VL6WlP0vak0p8nWajztg89S0pG1S+HU6wqxrqIZ/OxaVHoTU20kC7
8Uwwyw/W0Vv21mULfQ0qP7iwwQeEfgbgDc26yy0kU9tW9a1svnXp9UxcVXeC4b1ND5alZpztbL/daV+/fK/bTwau400O4SvBNpi0QGbAgg6JivcoP4hhhl42feUvupWGWPsMZphu+8MEH4uvcnt0jH/ACkRZbX3EImkuN1COetntvLPfolHu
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
`, 'base64');
/* @@SHARE-END@@ */
