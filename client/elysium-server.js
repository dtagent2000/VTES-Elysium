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

const VERSION = '2.7.1';   // srv-2.7.1 (23 Dec 2026, WHAT LIES IN PLAY; ships with client v2.7.1): hands out `/elysium-cards.json` and `/elysium-cards.js`, the shared card file, beside the bots' files when they are there. A card in a pub and in a give keeps `born`, what a library card has become (kind, capacity, clan, sect, Disciplines), cleaned key by key. No new verb; a client of 2.7.0 plays on as before.
/*@@CORE-BEGIN@@ elysium-core.js, written here by embed-core.js: edit that file and run the tool, never this copy */
const CORE=(function(){
  const VERSION='1.0.0', PLAY_V=1, PLAY_MAX=600;                                            // PLAY_MAX: a modifier with a target is about 220 characters; a field longer than this after the cleaning is dropped, and the line goes on without it

  /* ---------- What a text may hold ---------- */
  function cleanId(s){ return String(s || '').replace(/[^a-zA-Z0-9_-]/g,'').slice(0, 32); }                                   // a card's id, a give's id
  function cleanCard(s){ return String(s || '').replace(/[\u0000-\u001f\u007f<>=]/g,'').trim().slice(0, 64); }                // a card's name. '=' too: no name has one, and without it a quote can never become an attribute's value on an old client. The quotes stay (Felix "Fix" Hessian)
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
const MAX_PLAYERS = 6;
const GRACE_MS    = 30000;         // a freshly-dropped seat can't be rebound for this long (reconnect window)
const MAX_SAVES   = 50;            // named match saves kept on disk (these never auto-expire)
const MAX_MSG     = 256 * 1024;        // max incoming websocket message (bytes)
const WS_GUID     = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const MAX_CONN_PER_IP = 16;          // concurrent sockets per remote IP (loopback exempt)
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
function wsSendFrame(sock, op, payload){
  if(sock.destroyed) return;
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
     the memory holds nothing it did not have.
   - the lockouts are read BEFORE the compare, as before (join, the door, the admin doors), so a locked-out guess hashes
     nothing. A flood of fresh guesses from many addresses still costs ~40 ms of the event loop each: the plan names it.
   A rollback to srv-2.6.49 cannot read an s1 hash: back the data directory up before deploying (runbook §2). */
const PASS_V = 's1$';
const PASS_RE = /^s1\$([0-9a-f]{32})\$([0-9a-f]{64})$/;
const PASS_OLD_RE = /^[0-9a-f]{64}$/;                        // srv-2.6.49's form: sha256hex(pass)
const PASS_SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const PASS_OK_MAX = 512;
const PASS_OK = new Map();                                    // stored + '|' + sha256hex(given) -> true, oldest first (a Map keeps insertion order)
const PASS_UP = new Map();                                    // the boot's memo: an old hash -> its scrypt key (most rooms share one password: the empty one)
const SHA256_EMPTY = 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
let passSaltHex = null, passEmpty = null, passUpgraded = 0;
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
function passKey(fastHex, saltHex){
  const k = () => crypto.scryptSync(fastHex, Buffer.from(saltHex, 'hex'), 32, PASS_SCRYPT).toString('hex');
  if(fastHex !== SHA256_EMPTY) return k();
  if(!passEmpty || passEmpty[0] !== saltHex) passEmpty = [saltHex, k()];
  return passEmpty[1];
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
  PASS_UP.clear(); passUpgraded = 0;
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
if(CFG.srvPassHash   && CFG.srvPassHash._raw   !== undefined) CFG.srvPassHash   = passHash(CFG.srvPassHash._raw);     // v2.5.68: argv parsed before passHash existed
if(CFG.adminPassHash && CFG.adminPassHash._raw !== undefined) CFG.adminPassHash = passHash(CFG.adminPassHash._raw);
function isLoopback(ip){ return ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1'; }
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
  if(!CFG.trustProxy || !isLoopback(ra)) return ra;
  const h = headers || {};
  const cf = CFG.trustProxy === 'xff' ? '' : ipBare(h['cf-connecting-ip']);   // srv-2.6.49: Cloudflare writes this one and a client cannot forge it through Cloudflare -- behind any other proxy it can, so `--trust-proxy xff` ignores it
  if(cf) return cf.slice(0, 45);
  const xff = ipBare(String(h['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean).pop());   // srv-2.6.49: the RIGHTMOST entry -- the one the trusted local proxy appended. The leftmost is whatever the client sent: behind an appending proxy (nginx's $proxy_add_x_forwarded_for) every connection could claim a fresh address and walk past the per-address limits
  return xff ? xff.slice(0, 45) : ra;
}
/* ---------- The lobby door + room list (v2.5.68, L1+L2) ---------- */
const LOBBY_CONNS = new Set();                       // connections that said hello and are not seated -- they get roomList pushes
function doorCheck(conn, m){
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
  if(m && passMatch(CFG.srvPassHash, m.srvPass)){ conn.authed = true; return true; }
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
const REF_VERBS = new Set(['start','hostSetPool','hostOust','hostUnoust','setHelperPolicy','hostPass','hostSetClock','kick','closeRoom','demote','promote','mute','saveMatch','listSaves','delSave','loadMatch']);   // srv-2.6.35: the host-gated verbs a referee watcher may use
function roster(room){
  return room.players.map((p, i) => ({
    seat: i + 1, name: p.name, online: !!p.sock, host: p.token === room.hostToken,
    out: !!p.out, vp: p.vp || 0, vacant: !!p.vacant, off: p.off || 0, muted: !!p.muted,
    play: stepOf(p),                                 // srv-2.7.0: the last step of the play event (planning/SPEC-C-play.md, section 8) that the page or the bot in this seat reads; absent = none
    bot: p.bot || undefined                          // bot-elements exception: any player may control this seat's cards
  }));
}
function stepOf(p){ const c = p.sock ? connOf(p.sock) : null; if(c) p.play = c.play | 0; return p.vacant ? undefined : p.play || undefined; }   // it said so as it joined, and it follows the connection: through a loaded match, a promotion, a takeover. A line that is down for a moment is still the same page's
function bcast(room, obj, except){
  room.players.forEach(p => { if(p.sock && p.sock !== except) wsSend(p.sock, obj); });
  (room.watchers || []).forEach(w => { if(w.sock && w.sock !== except) wsSend(w.sock, obj); });
}
function sys(room, msg){ bcast(room, { t:'sys', msg }); }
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
  rooms.delete(room.name); scheduleRoomList();
  socks.forEach(sk => { try{ wsClose(sk); }catch(err){} });         // each close fires drop*(), which operates on the now-detached room object: harmless, and rooms.delete is already done
  console.log('[room] "' + room.name + '" closed (' + msg + ')');
  return true;
}
function rosterUpd(room){ bcast(room, { t:'roster', players: roster(room), watchers: (room.watchers || []).length, watcherList: (room.watchers || []).map(w => ({ name: w.name, muted: !!w.muted, ref: !!w.ref || undefined })) }); }
/* Lobby snapshot — sent while a room waits for the host to start. Carries each
   player's claimed seat and whether they've loaded a deck, plus the spectators. */
function lobbyState(room){
  return { t:'lobby',
    seats: room.players.length,
    players: room.players.map((q, i) => ({
      idx: i + 1, name: q.name, online: !!q.sock, host: q.token === room.hostToken,
      seat: q.seatPick || null, muted: !!q.muted, bot: q.bot || undefined,
      deck: !!(q.game && q.game.deckLib && q.game.deckLib.length) })),
    watchers: (room.watchers || []).map(w => ({ name: w.name, muted: !!w.muted, ref: !!w.ref || undefined })) };   // srv-2.6.35: the lobby marks referees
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
  q.outAt = now; q.outAlone = alone && !q.zeroAt;
  q.vpLast = 0;                                                     // srv-2.6.55
  room.players.forEach(x => { if((x.vpLast | 0) !== i + 1 || !oustedTogether(room, x, q, now, alone)) return; x.vpLast = 0; q.vp = Math.max(0, (q.vp || 0) - 1);   // srv-2.6.57: paid as the last one, and gone by the same event
    sys(room, q.name + ' was not the last one remaining: the same event ousted them both. 1 VP less.'); });
  if(!pred){ q.vpSeat = 0; sys(room, q.name + ' was ousted' + how + '.'); return; }
  const payVp = award || !!room.tournLock;
  q.vpSeat = payVp ? pi + 1 : 0;                                    // what THIS oust paid (the review: a stale seat from an earlier oust was taken back after one that paid nothing)
  if(payVp) pred.vp = Math.min(10, (pred.vp || 0) + 1);             // rulebook: 1 VP + 6 pool to the predator
  const broke = award && (!!pred.out || (!!pred.pub && pred.pub.pool != null && (pred.pub.pool | 0) <= 0));   // srv-2.6.55 (the rulebook, 'Ending the Game', the exception): ousted at the same moment as their prey, a Methuselah gets the VP but not the 6 pool
  if(award && !broke && pred.sock) wsSend(pred.sock, { t:'bounty', from: q.name });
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
  const x = room.players.filter(y => y.out).sort((a, b) => (b.outAt || 0) - (a.outAt || 0))[0]; if(x && x.vpSeat) payLast(room, x, true);   // srv-2.6.57: everybody was out, and the one who returns is the only one
  rosterUpd(room);
}
function turnOnFromOusted(room, idx){
  if(!room.started || room.turnSeat !== idx + 1) return;
  const ni = nextLiveSeat(room, idx);
  if(ni === idx) return;                                            // nobody left to hand it to -- the game is over, leave the marker where it is
  room.turnSeat = ni + 1;
  turnTallyClear(room); bcast(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
}
/* Free a seat mid-game: the deck + public board stay (frozen) for a replacement.
   toSpectator → the controller becomes a watcher; otherwise they're disconnected. */
function vacateSeat(room, q, toSpectator){
  scheduleRoomList();                                                          // v2.5.68 L2: seat counts change
  const idx = room.players.indexOf(q);
  const sock = q.sock;
  q.vacant = true; q.sock = null; q.off = 0;
  q.token = token();                        // orphan the seat's credential — only a takeover re-binds it
  if(toSpectator && sock){
    room.watchers = room.watchers || [];
    room.watchers.push({ name: q.name, sock, muted: !!q.muted });
    const c = connOf(sock); if(c){ c.player = null; c.watch = true; c.wname = q.name; }
    wsSend(sock, { t:'demoted' });
  } else if(sock){
    wsSend(sock, { t:'err', code:'kicked', msg:'You were removed from the table by the host.' });
    try{ wsClose(sock); }catch(err){}
  }
  if(room.turnSeat === idx + 1){            // the active seat was vacated — move the turn on
    const ni = nextLiveSeat(room, idx);
    room.turnSeat = ni + 1;
    turnTallyClear(room); bcast(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
  }
}
function cleanName(s){ return String(s || '').replace(/[\u0000-\u001f\u007f<>"]/g,'').trim().slice(0, 24); }   // srv-2.6.47: + the double quote -- every client draws a name inside "..." attributes (title, data-name), and one older than v2.6.163 escaped only & < > there
function findByToken(room, tok){ return room.players.find(p => p.token === tok && !p.vacant); }
function connOf(sock){ for(const c of conns){ if(c.sock === sock) return c; } return null; }
function pageAtLeast(conn, v){                // srv-2.6.57: the version the page said at its create or join
  const n = s => String(s || '').split('.').map(x => parseInt(x, 10) || 0), a = n(conn && conn.v), b = n(v);
  for(let i = 0; i < 3; i++) if((a[i] || 0) !== b[i]) return (a[i] || 0) > b[i];
  return true;
}
function vWarn(conn, m){
  if(conn && m && m.v) conn.v = cleanName(String(m.v)).slice(0, 12);
  if(conn && conn.v && conn.player) conn.player.v = conn.v;   // srv-2.6.57: and for a page whose line is down when a match is loaded (loadMatch)
  const verMM = v => String(v||'').split('.').slice(0,2).join('.');   // "2.5.31" -> "2.5": compare only major.minor so a client-only patch bump does not warn (and needs no server restart); a real major/minor drift still warns
  if(m && m.v && m.bot !== true && verMM(m.v) !== verMM(VERSION))   // srv-2.7.0: a bot's `v` names the wire it was written for, not a page that could be updated; the line went to the bot alone, and nobody read it
    wsSend(conn.sock, { t:'sys', msg:'⚠ Version mismatch — client v' + cleanName(String(m.v)).slice(0,12) + ' / server v' + VERSION + '. Update the older one.' });
}

let lineLast = 0;
function newLine(){ return lineLast = Math.max(lineLast + 1, Date.now()); }   // srv-2.6.57: a number for each line that a seat gets, greater than all before it, over a restart too. The copy of a seat keeps the number of the line it came by (pubLine), so a returning page can tell without any clock whether another one has played the seat since
function joinReply(sock, room, p){
  const msg = { t:'joined', room: room.name, token: p.token, you: p.name,
                seat: room.players.indexOf(p) + 1, players: roster(room) };
  if(p.game) Object.assign(msg, pileCounts(p.game));   // your deck is still alive server-side
  if(room.turnSeat) msg.turn = room.turnSeat;
  if(room.matchEnd) msg.matchEnd = room.matchEnd;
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
  if(p.pubOwn || p.pub){ msg.myPub = p.pubOwn || p.pub; if(p.pubAt) msg.myPubAge = Math.max(0, Date.now() - p.pubAt); }   // srv-2.6.57: how long ago this board came in, in ms -- the page may hold a newer copy of its own, or an older one
  wsSend(sock, msg);
  if(maintActive()) wsSend(sock, { t:'sys', msg: maintNotice() });   // v2.6.26: late joiners hear about the drain too
  if(room.botcfg) wsSend(sock, Object.assign({ t:'botcfg' }, room.botcfg));   // srv-2.6.43: the table's bot tempo reaches a late joiner -- a bot seated mid-game must get it, and bots are added in the LOBBY, so this sits before the lobby return
  if(!room.started){ wsSend(sock, lobbyState(room)); return; }   // a waiting lobby — no boards to push yet
  /* Newcomers get everyone's current public boards */
  room.players.forEach(q => {
    if(q !== p && q.pub) wsSend(sock, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: q.pub });
  });
  if(room.tally || (room.tally === null && !p.bot)) wsSend(sock, Object.assign({ t:'tally', who: '' }, room.tally || { mode: null, a: 0, b: 0, ph: 0, rd: 1 }));   // v2.6.11: a live resolver survives a reconnect / late join. srv-2.6.57: and one that was closed while the line was down is closed on that page too; undefined: nobody knows, after a restart from an older snapshot (a bot keeps its own account of what it has begun, and hears what it always has)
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
  wsSend(sock, msg);
  if(maintActive()) wsSend(sock, { t:'sys', msg: maintNotice() });   // v2.6.26: late joiners hear about the drain too
  if(!room.started){ wsSend(sock, lobbyState(room)); return; }
  room.players.forEach(q => { if(q.pub) wsSend(sock, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: q.pub }); });
  if(room.tally) wsSend(sock, Object.assign({ t:'tally', who: '' }, room.tally));   // srv-2.6.55: and the counts of what is going on, as a rejoining player gets them (v2.6.11)
}

/* ---------- Server-side game state (milestone 2B.1) ----------
   The hidden piles live here. Clients never receive library/crypt
   contents except through explicit, owner-only verbs (draw, browse). */
const MAX_PILE = 250, MAX_PUB_CARDS = 400;

function cleanSym(s){ return cleanCard(s).replace(/["']/g,''); }   // srv-2.6.47: a clan or path name never holds a quote
function cleanBorn(b){                                             // srv-2.7.1: { kind: 'vampire' | 'ally', cap, clan, sect, disc }, on a card of a board and on one that is given
  if(!b || typeof b !== 'object' || Array.isArray(b) || !/^(?:vampire|ally)$/.test(b.kind)) return undefined;
  const word = s => typeof s === 'string' ? cleanSym(s).slice(0, 40) || undefined : undefined;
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
function dealNow(p, room){
  const g = p.game;
  g.lib   = [...g.deckLib];   shuffle(g.lib);
  g.crypt = [...g.deckCrypt]; shuffle(g.crypt);
  const hand = [], unc = [];
  for(let i = 0; i < 7 && g.lib.length;   i++) hand.push(g.lib.pop());
  if(!room || room.boardMode !== 'classic') for(let i = 0; i < 4 && g.crypt.length; i++) unc.push(g.crypt.pop());
  wsSend(p.sock, Object.assign({ t:'dealt', deckName: g.deckName, hand, unc }, pileCounts(g)));
}
function sendDrew(p, zone, kind, name, extra){
  wsSend(p.sock, Object.assign({ t:'drew', zone, kind, name }, extra || {}, pileCounts(p.game)));
}
/* Defense in depth: re-filter the public board server-side so hidden
   info can never be relayed even if a client "forgets" to strip it. */
const PUB_ZONES = ['ready','torpor','uncontrolled','ash','burned'];
const AS_ROOM = { players: Array.from({ length: MAX_PLAYERS }, () => ({})) };   // a board is cleaned without its table: the seats a card may have been put at are the ones there can be
function sanitizePub(pub, keepHidden){
  if(!pub || typeof pub !== 'object') return null;
  const out = {
    deckName: keepHidden ? cleanCard(pub.deckName) : '',    // owner's own pubOwn keeps the name; never relay it to opponents
    pool:  Math.max(-99, Math.min(999, parseInt(pub.pool, 10) || 0)),
    edge:  !!pub.edge,
    clan:  (typeof pub.clan === 'string' && pub.clan) ? (cleanSym(pub.clan).slice(0, 40) || undefined) : undefined,   // v2.5.62: majority-clan / path symbol for the opponent pool globes — sent by the client for ages, silently dropped by this whitelist (hotseat always worked; online never did). srv-2.6.47: cleanSym -- the review's probe ran script through this field on v2.6.162 (the pool globe's alt="..." title="...")
    phase: Math.max(-1, Math.min(9, parseInt(pub.phase, 10) ?? -1)),
    tn: (parseInt(pub.tn, 10) > 0) ? Math.min(9999, parseInt(pub.tn, 10)) : undefined,   // srv-2.6.45 (cli-2.6.149): the table's Turn / Round count as this client holds it -- a client that reloads or
    rn: (parseInt(pub.rn, 10) > 0) ? Math.min(9999, parseInt(pub.rn, 10)) : undefined,   // reconnects mid-game takes it from the boards (and from its own stored copy); this whitelist dropped it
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
      x: Math.round(+c.x) || 0, y: Math.round(+c.y) || 0,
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
      _avSeq: (Number.isFinite(+c._avSeq) && +c._avSeq > 0) ? Math.round(+c._avSeq) : undefined, // v2.5.62: wall-clock play order — the cross-seat Played-tab interleave was broken online without it
      path: c.path ? (cleanSym(String(c.path)).slice(0, 40) || undefined) : undefined,          // v2.5.62: chosen-path badge on remote cards (crypt-only + chosen-only enforced client-side per the v2.5.72 merge decision)
      born: (c.faceDown && !keepHidden) ? undefined : cleanBorn(c.born),                         // srv-2.7.1: a library card that has become a minion (The Embrace): what it counts as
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
  room.ledger.push({ t: Date.now(), seat, name: String(name || '').slice(0, 32), line: String(line || '').slice(0, 200) });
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
  bcast(room, { t:'tally', who:'', mode:null, a:0, b:0, ph:0, rd:1 });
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
function coreRoom(room){ return { started: !!room.started, chat: room.chat, turnSeat: room.turnSeat, players: room.players.map(q => ({ name: q.name, out: !!q.out, off: !!q.off || !q.sock, muted: !!q.muted, pub: q.pub, own: q.pubOwn })) }; }
function relayCore(conn, room, p, m){
  const r = CORE.relay(coreRoom(room), room.players.indexOf(p) + 1, m, {});
  if(r.err) wsSend(conn.sock, Object.assign({ t:'err' }, r.err));
  for(const o of r.out){
    if(o.to === 'others') bcast(room, o.msg, conn.sock);
    else if(o.to === 'all') bcast(room, o.msg);
    else { const q = o.to === 'sender' ? p : room.players[o.to - 1]; if(q && q.sock) wsSend(q.sock, o.msg); }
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
    else { wsSend(conn.sock, { t:'deckok', deckName: p.game.deckName }); bcastLobby(room); }
    if(p.out){ p.out = false; p.vpSeat = 0; p.vpLast = 0; rosterUpd(room); }   // a fresh deal puts you back in the game (srv-2.6.48: the predator keeps the VP; nothing is left to take back)
    console.log('[game] ' + p.name + ' loaded a deck (' + crypt.length + ' crypt / ' + lib.length + ' library) in "' + room.name + '"' + (room.started ? '' : ' (lobby)'));
  },
  redeal(conn, room, p, m){
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The game has not started yet.' });
    if(room.tournLock) return wsSend(conn.sock, { t:'err', msg:'Decks are locked for this match (tournament lock).' });   // v2.5.64
    if(!p.game) return wsSend(conn.sock, { t:'err', msg:'Import a deck first.' });
    dealNow(p, room);
  },
  draw(conn, room, p, m){
    if(!p.game || !p.game.lib.length) return wsSend(conn.sock, { t:'err', msg:'The library is empty.' });
    sendDrew(p, 'hand', 'lib', p.game.lib.pop());
  },
  drawCrypt(conn, room, p, m){
    if(!p.game || !p.game.crypt.length) return wsSend(conn.sock, { t:'err', msg:'The crypt is empty.' });
    sendDrew(p, 'uncontrolled', 'crypt', p.game.crypt.pop());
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
      sendDrew(p, zone, isCrypt ? 'crypt' : 'lib', pile.pop());
    }
  },
  pileReturn(conn, room, p, m){
    if(!p.game) return;
    const name = cleanCard(m.name);
    if(!name) return;
    const pile = m.kind === 'crypt' ? p.game.crypt : p.game.lib;
    if(pile.length >= MAX_PILE) return;
    if(m.pos === 'bottom') pile.unshift(name);
    else if(m.pos === 'shuffle'){ pile.push(name); shuffle(pile); }
    else pile.push(name);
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
    sendDrew(p, crypt ? 'uncontrolled' : 'hand', crypt ? 'crypt' : 'lib', name, { took: true, pile: crypt ? 'crypt' : 'library' });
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
    wsSend(conn.sock, Object.assign({ t:'revealed', names, kind: isCrypt ? 'crypt' : 'lib' }, pileCounts(p.game)));
    pileAnnounce(room, p, p.name + ' parks the top ' + (n === 1 ? 'card' : n + ' cards') + ' of their ' + (isCrypt ? 'crypt' : 'library') + ' face down.');   // srv-2.6.53: the owner sees these cards -- the table hears it from the server
  },
  pileBulk(conn, room, p, m){
    if(!p.game) return;
    const addL = Array.isArray(m.lib)   ? m.lib.slice(0, MAX_PILE).map(cleanCard).filter(Boolean)   : [];
    const addC = Array.isArray(m.crypt) ? m.crypt.slice(0, MAX_PILE).map(cleanCard).filter(Boolean) : [];
    addL.forEach(nm => { if(p.game.lib.length   < MAX_PILE) p.game.lib.push(nm); });
    addC.forEach(nm => { if(p.game.crypt.length < MAX_PILE) p.game.crypt.push(nm); });
    if(m.shuffle){ shuffle(p.game.lib); shuffle(p.game.crypt); }
    wsSend(conn.sock, Object.assign({ t:'pileN' }, pileCounts(p.game)));
  },
  pass(conn, room, p, m){
    const n = room.players.length;
    const i = room.players.indexOf(p);
    if(p.out && room.turnSeat !== i + 1) return;                 // srv-2.6.38: an OUSTED seat's late pass is expected, not an error -- the oust itself has already handed the turn on (turnOnFromOusted), and bot v0.6.140+ still passes by itself afterwards. Measured live: without this line every such oust put an `err` into the bot's trace. Silent, and the turn is never advanced twice
    if(room.turnSeat && room.turnSeat !== i + 1)                 // v2.5.64: only the seat that HAS the turn may pass it (previously ANY seat could fire this and yank the turn to their own prey); hostPass below is the referee override for a stuck seat
      return wsSend(conn.sock, { t:'err', msg:'It is not your turn.' });
    if(i > -1 && n){
      const ni = nextLiveSeat(room, i);               // your prey is next, skipping ousted & vacant seats
      if(ni === i && n > 1 && room.players.every(q => q === p || q.out)) return;   // srv-2.6.51 (bot v0.6.221's ask): every OTHER seat is ousted -- the game is over and the turn stays where it is. It came straight back to the passer, whose bot (or client) then played a turn after the game had ended; turnOnFromOusted has left the marker alone in this case since srv-2.6.38. Silent, like the ousted seat's late pass above. A vacant seat beside the passer (still in the game) or a table of one keeps the turn coming back, as before
      room.turnSeat = ni + 1;
      room.actAt = Date.now(); turnTallyClear(room); bcast(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
    }
  },
  /* ---- lobby: roll a die, claim a seat, start the game ---- */
  roll(conn, room, p, m){
    const sides = (m.sides >= 2 && m.sides <= 100) ? (m.sides | 0) : 6;
    bcast(room, { t:'roll', who: p.name, n: rnd(sides) + 1, sides });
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
    if(!room.players.every(q => q.sock))
      return wsSend(conn.sock, { t:'err', msg:'Everyone must be connected to start.' });
    if(!room.players.every(q => q.game && q.game.deckLib && q.game.deckLib.length))
      return wsSend(conn.sock, { t:'err', msg:'Everyone must load a deck first.' });
    const picks = room.players.map(q => q.seatPick);
    if(!(picks.every(s => s >= 1 && s <= N) && new Set(picks).size === N))
      return wsSend(conn.sock, { t:'err', msg:'Everyone must pick a seat first.' });
    room.players.sort((a, b) => a.seatPick - b.seatPick);     // claimed seats become the turn order
    room.players.forEach(q => { q.seatPick = null; q.out = false; q.vp = 0; q.vpSeat = 0; q.vpLast = 0; });
    room.started = true;
    room.turnSeat = 1;
    room.tally = null;                                                         // v2.6.11: a resolver never rides into a fresh match
    if(room.matchMins) room.matchEnd = Date.now() + room.matchMins * 60000;
    scheduleRoomList();                                                        // v2.5.68 L2: the lobby list shows lobby->started flips live
    bcast(room, { t:'started', players: roster(room), turn: 1, tournLock: room.tournLock || undefined, matchEnd: room.matchEnd || undefined, tableView: room.tableView || undefined, l3shape: room.l3shape || undefined, boardMode: room.boardMode || undefined, tableSetup: room.tableSetup || undefined, tableLayout: room.tableLayout || undefined });
    turnTallyClear(room); bcast(room, { t:'turn', seat: 1, who: room.players[0].name });
    sys(room, 'The game begins — seats are locked. 🦇');
    room.players.forEach(q => { if(q.sock) dealNow(q, room); });
    rosterUpd(room);
    console.log('[room] "' + room.name + '" started with ' + N + ' player(s)');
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
    if(!prev && (mode === 'block' || mode === 'vote')) room.actAt = Date.now();   // srv-2.6.57: something new has begun (oustedTogether)
    const newRd = !!(mode === 'combat' && prev && ('rd' in m) && Math.max(1, Math.min(99, (m.rd | 0) || 1)) !== ((prev.rd | 0) || 1));   // srv-2.6.40: a/b are THIS ROUND's damage (v2.6.129) -- a new round zeroes them unless the write carries them (a bot writes rd:2 alone; round 1's damage must not become round 2's)
    const lo = (mode === 'block') ? -99 : 0;   // srv-2.6.48 (B-10, Johan 17 Oct): stealth and intercept can be decreased below 0 (the rulebook) -- a bare Christine Boscacci blocks with -1, and the 0 this clamp echoed back turned the bots' own 'fails' into 'succeeds'. Votes and damage stay >= 0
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
    room.tally = mode ? (mode === 'combat' ? Object.assign({ mode, a, b, ph, rd, duel }, tallyCombat(m, prev)) : { mode, a, b, ph, rd }) : null;
    const out = { t:'tally', who: p.name, mode, a, b, ph, rd };
    if(mode === 'combat'){ out.duel = duel; for(const k of TALLY_CMB_KEYS) out[k] = room.tally[k]; }   // srv-2.6.39: the round's shared combat state rides the whole-state broadcast
    if(m.res) out.res = 1;                                              // v2.6.12: transient resolve flag -- relayed, never stored (each client closes its batch + applies its OWN clear setting)
    bcast(room, out);   // no `except`: the sender's echo is an idempotent no-op and keeps every client rendering from the SAME broadcast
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
      bcast(room, payload, conn.sock);
    } else {
      const seatNo = m.to | 0;
      const q = room.players[seatNo - 1];
      if(q && q.sock && !q.off) wsSend(q.sock, payload);   // private list to the recipient only
      // Public line to everyone EXCEPT the sender and the recipient.
      if(pubLine){
        room.players.forEach(x => { if(x !== p && x !== q && x.sock) wsSend(x.sock, { t:'log', who: p.name, html: pubLine }); });
        (room.watchers || []).forEach(w => { if(w.sock) wsSend(w.sock, { t:'log', who: p.name, html: pubLine }); });
      }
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
      if(m.to === 'all') bcast(room, payload, conn.sock);
      else { const q = room.players[(m.to | 0) - 1]; if(q && q.sock && !q.off) wsSend(q.sock, payload); }
      return;
    }
    const payload = { t:'openHandGrant', from: p.name, seat: seatOf, who: p.name, cards };
    if(m.to === 'all'){
      bcast(room, payload, conn.sock);                 // everyone else may inspect
    } else {
      const q = room.players[(m.to | 0) - 1];
      if(q && q.sock && !q.off) wsSend(q.sock, payload); // private to the one recipient
    }
  },
  give(conn, room, p, m){
    const seatNo = m.seat | 0;
    const q = room.players[seatNo - 1];
    if(!q) return wsSend(conn.sock, { t:'err', msg:'No such seat.' });
    if(q === p) return wsSend(conn.sock, { t:'err', msg:'That is your own board.' });
    if(!q.sock || q.off) return wsSend(conn.sock, { t:'err', msg: q.name + ' is offline — the card stays with you.' });
    const card = m.card || {};
    const ci = v => Math.max(0, Math.min(99, parseInt(v, 10) || 0));
    wsSend(q.sock, {
      t:'given', from: p.name,
      gid: cleanId(m.gid),                                         // giver-assigned card id -> both sides reference the same card (recall / undo of the give)
      name: cleanCard(card.name), kind: card.kind === 'crypt' ? 'crypt' : 'lib',
      faceDown: !!card.faceDown, locked: !!card.locked,
      blood: ci(card.blood), blue: ci(card.blue), green: ci(card.green),
      counters: Array.isArray(card.counters) ? card.counters.slice(0, 12).map(cleanCard).filter(Boolean) : [],
      as: card.faceDown ? undefined : CORE.cleanAs(coreRoom(room), room.players.indexOf(p) + 1, card.as),   // srv-2.7.0: how it was played
      owner: cleanName(card.owner) || p.name,                       // auto-stamp the giver (srv-2.6.47: a name, cleaned like one)
      born: cleanBorn(card.born),                                   // srv-2.7.1
      attachTo: m.attachTo ? (cleanId(String(m.attachTo)) || null) : null,   // srv-2.6.47: a card id
      rx: typeof m.rx === 'number' ? Math.max(0, Math.min(1, m.rx)) : null,
      ry: typeof m.ry === 'number' ? Math.max(0, Math.min(1, m.ry)) : null
    });
    wsSend(conn.sock, { t:'gave', to: q.name });
  },
  recall(conn, room, p, m){                                        // owner -> holder: ask the holder (seat m.seat) to hand a card back
    const seatNo = m.seat | 0;
    const cid = cleanId(m.cid); if(!cid) return;                   // v2.5.56 (backlog 2.4.b): hoisted above the checks so every bounce can echo WHICH recall failed - the client then clears only that cid's guard entry instead of wiping the whole recall guard (two concurrent recalls, one holder offline: the other's protection survives)
    const q = room.players[seatNo - 1];
    if(!q) return wsSend(conn.sock, { t:'err', msg:'No such seat.', cid });
    if(q === p) return wsSend(conn.sock, { t:'err', msg:'That is your own board.', cid });
    if(!q.sock || q.off) return wsSend(conn.sock, { t:'err', msg: q.name + ' is offline — the card stays there.', cid });
    wsSend(q.sock, { t:'recall', cid, from: p.name, fromSeat: room.players.indexOf(p) + 1 });
  },
  recalled(conn, room, p, m){                                      // holder -> owner: confirm/deny; just route it to the owner's seat
    const seatNo = m.seat | 0;
    const q = room.players[seatNo - 1];
    if(!q || !q.sock || q.off) return;
    wsSend(q.sock, { t:'recalled', cid: cleanId(m.cid), ok: !!m.ok,
      name: m.ok ? cleanCard(m.name) : undefined,
      kind: m.ok ? (m.kind === 'crypt' ? 'crypt' : 'lib') : undefined });
  },
  ctrl(conn, room, p, m){                                          // owner -> holder: adjust a card the owner controls, in place on the holder's board (blood +/-)
    const seatNo = m.seat | 0;
    const q = room.players[seatNo - 1];
    if(!q || !q.sock || q.off) return;                             // holder gone -> silently drop (in-place tweak, no user-facing error)
    const cid = cleanId(m.cid); if(!cid) return;
    wsSend(q.sock, { t:'ctrl', cid, act: String(m.act || '').slice(0, 16), from: p.name });
  },
  bounty(conn, room, p, m){
    if(p.out) return;                               // srv-2.6.48 (B-9): a seat already out pays no second bounty -- srv-2.6.47 paid one per message, so a double send was a second VP
    const i = room.players.indexOf(p), left = (parseInt(m.pool, 10) || 0) > 0;   // srv-2.6.57: given up with pool left: by no event but that. A page that does not say (a bot, an older one) goes by the clock
    if(left) p.zeroAt = 0;
    p.out = true;                                   // ousted Methuselahs leave the rotation
    if(room.players.length > 1 && i > -1) ousterPays(room, i, p, m.award !== false, '', left);   // srv-2.6.48 (B-8): award:false = the ousted player's automatic award is off (cli-2.6.164 sends the oust either way)
    else sys(room, p.name + ' was ousted.');
    rosterUpd(room);
    if(i > -1) turnOnFromOusted(room, i);           // srv-2.6.38: after the roster, so every client knows WHY the turn moved
  },
  hostSetPool(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can set a player’s pool.' });
    const q = room.players[(m.seat | 0) - 1];
    if(!q || q.vacant) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    const v = Math.max(0, Math.min(999, parseInt(m.val, 10) || 0));
    if(q.sock) wsSend(q.sock, { t:'forceSetPool', val: v });          // pool is client-authored -> the target applies it and rebroadcasts; a disconnected target can't (host can oust instead)
    sys(room, 'The host set ' + q.name + '’s pool to ' + v + '.');
  },
  hostOust(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can oust a player.' });
    const i = (m.seat | 0) - 1, q = room.players[i];
    if(!q || q.vacant) return wsSend(conn.sock, { t:'err', msg:'No such player.' });
    if(q.out) return wsSend(conn.sock, { t:'err', msg:'That player is already ousted.' });
    q.out = true;                                                      // server-authoritative: works even if the target is disconnected
    if(room.players.length > 1) ousterPays(room, i, q, true, ' by the host');   // srv-2.6.48: one body with `bounty` (the VP remembered for an unoust)
    else sys(room, q.name + ' was ousted by the host.');
    if(q.sock) wsSend(q.sock, { t:'forceOust' });                      // tell the (connected) target to return its cards; cosmetic, skipped if offline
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
    const seat = m.seat | 0;
    if(!room.turnSeat || seat !== room.turnSeat)
      return wsSend(conn.sock, { t:'err', msg:'That seat does not have the turn.' });
    const q = room.players[seat - 1];
    const ni = nextLiveSeat(room, seat - 1);
    room.turnSeat = ni + 1; room.actAt = Date.now();
    turnTallyClear(room); bcast(room, { t:'turn', seat: room.turnSeat, who: room.players[ni].name });
    sys(room, '\u23ed The host passed the turn for ' + (q ? q.name : ('seat ' + seat)) + '.');
  },
  hostSetClock(conn, room, p, m){
    // v2.5.64 referee kit: the judge's "+5 minutes". Adjusts the match clock (or, at <= 0
    // remaining, calls time); every client re-syncs via the new 'clock' broadcast. With no
    // clock set, the host can START one mid-game (base = now).
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can adjust the match clock.' });
    if(!room.started) return wsSend(conn.sock, { t:'err', msg:'The game has not started yet.' });
    const d = parseInt(m.plusMins, 10);
    if(!Number.isFinite(d) || !d || Math.abs(d) > 600)
      return wsSend(conn.sock, { t:'err', msg:'Give a clock change between -600 and 600 minutes.' });
    const now = Date.now();
    let end = (room.matchEnd || now) + d * 60000;
    if(end - now > 600 * 60000) end = now + 600 * 60000;         // cap the remaining time at 10 h
    if(end <= now){
      room.matchEnd = null; room.timeCalled = true;
      bcast(room, { t:'clock', matchEnd: null });
      sys(room, '\u23f0 The host called time.');
      bcast(room, { t:'timeup' });
    } else {
      room.matchEnd = end; room.timeCalled = false;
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
      room.watchers.push({ name: q.name, sock: q.sock, muted: !!q.muted });
      const qc = q.sock && connOf(q.sock);
      if(qc){ qc.player = null; qc.watch = true; qc.wname = q.name; }
      if(q.sock) wsSend(q.sock, { t:'demoted' });
      sys(room, q.name + ' was moved to spectator by the host. 👁');
    }
    rosterUpd(room); bcastLobby(room);
  },
  promote(conn, room, p, m){
    if(!hostOrRef(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'Only the host can do that.' });
    const wi = (room.watchers || []).findIndex(w => w.name.toLowerCase() === cleanName(m.name).toLowerCase());   // v2.5.61 (Finding 1)
    if(wi < 0) return wsSend(conn.sock, { t:'err', msg:'No such spectator.' });
    if(room.started){
      /* takeover: a spectator inherits a vacant seat's deck + frozen board, with an empty hand */
      const target = room.players[(m.seat | 0) - 1];
      if(!target || !target.vacant) return wsSend(conn.sock, { t:'err', msg:'That seat is not open for takeover.' });
      const w = room.watchers.splice(wi, 1)[0];
      target.name = w.name; target.token = token(); target.sock = w.sock;
      target.vacant = false; target.off = 0; target.muted = !!w.muted;
      const wc = w.sock && connOf(w.sock);
      if(wc){ wc.watch = false; wc.wname = null; wc.player = target; }
      const seatNo = room.players.indexOf(target) + 1;
      if(w.sock) wsSend(w.sock, {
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
        srv: VERSION });
      sys(room, w.name + ' took over seat ' + seatNo + '. 🪑');
      console.log('[room] ' + w.name + ' took over seat ' + seatNo + ' in "' + room.name + '"');
      rosterUpd(room);
    } else {
      if(room.players.length >= MAX_PLAYERS) return wsSend(conn.sock, { t:'err', msg:'The table is full ('+MAX_PLAYERS+' seats).' });
      const w = room.watchers.splice(wi, 1)[0];
      const np = { name: w.name, token: token(), sock: w.sock, last: Date.now(), off: w.sock ? 0 : Date.now(), seatPick: null, muted: !!w.muted };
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
    if(q.sock) wsSend(q.sock, { t:'muted', on });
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
        bcast(room, { t:'ledgerLive', seat: room.players.indexOf(p) + 1, name: p.name, rows: [line] }, conn.sock);   // v2.5.66: ...and the others hear it live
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
    const pos = m.pos && Number.isFinite(m.pos.x) && Number.isFinite(m.pos.y) ? { x: Math.round(+m.pos.x), y: Math.round(+m.pos.y) } : undefined;
    if(q&&q.sock) wsSend(q.sock, {t:'edgePass', toSeat:m.toSeat|0, fromName:String(m.fromName||p.name).slice(0,32), pos});
  },
  edgeTake(conn, room, p, m){   // a player took the Edge via their button → tell everyone else they lost it (Edge is unique)
    if(!room.started) return;
    bcast(room, {t:'edgeTake', bySeat:room.players.indexOf(p)+1, clearOnly:!!m.clearOnly}, conn.sock);
  },
  board(conn, room, p, m){
    p.pubOwn = sanitizePub(m.pub, true);
    const pub = sanitizePub(m.pub);
    if(!pub) return;
    p.pubAt = Date.now(); p.pubLine = p.line; p.zeroAt = (m.pub.pool != null && pub.pool <= 0) ? (p.zeroAt || p.pubAt) : 0;   // srv-2.6.57: joinReply's myPubAge; and since when the seat is out of pool (oustedTogether)
    if(room.started){
      const rows = ledgerDiff(room, p, p.pub, pub, m.undo === true ? '↩ undo: ' : '');   // v2.5.65: server-authored resource ledger (lobby pushes are setup noise, skipped); v2.5.67: a client-claimed undo push prefixes the batch -- narrative aid, the deltas are true either way
      if(rows && rows.length)                           // v2.5.66: stream the SAME rows live to everyone else -- the opponents' running narration of your hard resources is now server-authored; the pusher keeps their own richer local lines (their client already narrated the action)
        bcast(room, { t:'ledgerLive', seat: room.players.indexOf(p) + 1, name: p.name, rows }, conn.sock);
    }
    p.pub = pub; if(p.handNew && p.pubAt - p.handNew < 1000) p.handFor = pub.counts.hand; p.handNew = 0;   // srv-2.6.57: the hand came just before this board, so it is the one this board counts (seatsNoHand)
    bcast(room, { t:'board', seat: room.players.indexOf(p) + 1, who: p.name, pub }, conn.sock);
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
    if(p.pub && p.pub.counts) p.handFor = p.pub.counts.hand;             // srv-2.6.57: or just after it: a page older than v2.6.197 sends its hand when the table has been silent for a moment, and a seat that others keep busy has a copy from long ago
    p.handNew = p.pubAt = Date.now(); p.pubLine = p.line;   // srv-2.6.57: board and hand are one copy, as old as the later of the two. A play that changes the hand alone (a card into the library, another one drawn) sends no board
  },
  tool(conn, room, p, m){
    if(m.kind === 'coin'){
      bcast(room, { t:'tool', kind:'coin', who: p.name, result: rnd(2) === 0 ? 'Heads' : 'Tails' });
    } else if(m.kind === 'die'){
      const n = [4,6,8,10,12,20].includes(m.n) ? m.n : 6;
      bcast(room, { t:'tool', kind:'die', who: p.name, n, result: rnd(n) + 1 });
    } else if(m.kind === 'seating'){
      if(room.started) return wsSend(conn.sock, { t:'err', msg:'Seating is drawn in the lobby \u2014 the game has already started.' });   // v2.5.64: unconditional gate; mid-match this zeroed EVERYONE's vp/out and reshuffled the seats
      shuffle(room.players);
      room.players.forEach(q => { q.out = false; q.vp = 0; q.vpSeat = 0; q.vpLast = 0; });   // new seating = new game
      room.turnSeat = 1;
      bcast(room, { t:'tool', kind:'seating', who: p.name, order: room.players.map(q => q.name) });
      turnTallyClear(room); bcast(room, { t:'turn', seat: 1, who: room.players[0].name });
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
    wsSend(conn.sock, { t:'matchSaved', name: nm, at: Date.now(), saves: saveList(room), midMove: mid.length ? mid : undefined, noHand: bare.length ? bare : undefined });   // srv-2.6.57: midMove, noHand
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
        game: sp.game || null, pub: sp.pub || null, pubOwn: sp.pubOwn || sp.pub || null,
        handBlob: sp.handBlob || undefined,
        token: isMe ? hostTok : ((k || lost) && (k || lost).token) || token(),
        sock: isMe ? conn.sock : k ? k.sock : null,
        last: now, off: (isMe || k || sp.vacant) ? 0 : now,   // srv-2.6.48: an open seat has no clock
        anon: ((isMe ? p : k) || {}).anon || undefined,       // what somebody said when they joined holds while they stay
        v: ((k || lost) || {}).v || (k && connOf(k.sock) || {}).v || (isMe ? p.v : undefined),
        pubAt: now                                            // srv-2.6.57: the copy counts from this moment, whatever a page has kept of a later evening
      };
      if(k) stay.push({ was: k, np });
      return np;
    });
    const rest = here.filter(q => !stay.some(x => x.was === q)), extra = rest.filter(q => q.token && !q.bot && !old.includes(q));
    rest.forEach(q => { if(q.bot || old.includes(q)) away.push(q.sock); });
    room.players = seats;
    room.watchers = (room.watchers || []).filter(w => w.sock && !stay.some(x => x.was === w) && !old.includes(w)).concat(extra.map(q => ({ name: q.name, sock: q.sock, muted: !!q.muted })));
    room.hostToken = hostTok;
    room.started = true;
    room.escrowSalt = sv.escrowSalt || room.escrowSalt || token();   // keep the salt the blobs were sealed under
    room.turnSeat = sv.turnSeat || 1;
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
    conn.player = meP; room.tally = null;
    stay.forEach(x => { const c = connOf(x.np.sock); if(c){ c.room = room; c.player = x.np; c.watch = false; c.wname = null; } });
    extra.forEach(q => { const c = connOf(q.sock); if(c){ c.player = null; c.watch = true; c.wname = q.name; } });

    away.forEach(sk => {
      const c = connOf(sk);
      if(c){ c.player = null; c.watch = false; c.room = null; }
      try{ wsSend(sk, { t:'err', msg:'The host loaded a saved match — rejoin with your name to take your seat.' }); }catch(e){}
      try{ wsClose(sk); }catch(e){}
    });

    const seatNo = room.players.indexOf(meP) + 1;
    wsSend(conn.sock, {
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
      loaded: sv.name, srv: VERSION
    });
    wsSend(conn.sock, { t:'helperPolicy', policy: room.helperPolicy });   // srv-2.6.57: the match's own, as everybody else reads it in their `joined`; the loader's page kept the lobby's
    room.players.forEach(q => { if(q !== meP && q.pub) wsSend(conn.sock, { t:'board', seat: room.players.indexOf(q) + 1, who: q.name, pub: q.pub }); });   // srv-2.6.57: whoever loads the match sees the seats nobody has come to, as everybody else does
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
  const hadRoom = !!conn.room;   // srv-2.6.52: a leave / close takes the room off the connection -- it still changed what the snapshot holds
  try {

  /* ---- create room ---- */
  if(m.t === 'hello'){
    // v2.5.68 (L1+L2): the browse/credential handshake. Unlocks the door (srvPass), grants
    // per-connection admin (adminPass -- dies with the socket, never stored), registers the
    // connection for live roomList pushes, and answers with the current list.
    if(CFG.srvPassHash && !conn.authed && m.srvPass !== undefined && !doorCheck(conn, m)) return;
    if(CFG.adminPassHash && m.admin !== undefined){
      // srv-2.6.47 (the 16 Oct code review): the admin HTTP routes' lockout -- one bucket per address (ipLogAuth,
      // ERR_MAX wrong keys per ERR_WIN), read BEFORE the compare, so even the right key waits the window out.
      // srv-2.6.46 struck the server door's bucket and never read it back: unlimited guesses on the socket (350 in
      // 2.5 s in the probe), and behind a tunnel without --trust-proxy one person's wrong admin keys could lock the
      // door for everyone.
      if(adminLocked(conn.ip)) return wsSend(conn.sock, { t:'err', msg:'Too many wrong admin passwords. Wait a bit.' });
      if(passMatch(CFG.adminPassHash, m.admin)){ conn.admin = true; }
      else {
        strike(ipLogAuth, conn.ip);
        return wsSend(conn.sock, { t:'err', msg:'Wrong admin password.' });
      }
    }
    if(!conn.room) LOBBY_CONNS.add(conn);
    return sendRoomList(conn);
  }
  if(m.t === 'create' || m.t === 'join') conn.play = CORE.cleanStep(m.play);    // srv-2.7.0: see stepOf
  if(m.t === 'create'){
    if(!doorCheck(conn, m)) return;                                            // v2.5.68 L1: the server door
    if(CFG.createPolicy === 'admin' && !conn.admin)
      return wsSend(conn.sock, { t:'err', msg:'Only the tournament admin can create rooms on this server.' });
    if(maintActive() && !conn.admin)                                           // v2.6.26: graceful drain -- existing games finish, new ones wait; admin connections test on
      return wsSend(conn.sock, { t:'err', msg: maintNotice() });
    const name = cleanName(m.room), pname = cleanName(m.name);
    if(!name || !pname) return wsSend(conn.sock, { t:'err', msg:'Room name and player name are required.' });
    if(rooms.has(name))  return wsSend(conn.sock, { t:'err', msg:'That room name is taken.' });
    if(rooms.size >= MAX_ROOMS) return wsSend(conn.sock, { t:'err', msg:'The server is full (too many rooms).' });
    const loopback = conn.ip === '127.0.0.1' || conn.ip === '::1' || conn.ip === '::ffff:127.0.0.1';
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
    const room = { name, passHash: passHash(m.pass || ''), players: [], watchers: [], hostToken: null, created: Date.now(), everPop: false,
                   refHash: (m.refPass !== undefined && String(m.refPass) !== '') ? passHash(String(m.refPass).slice(0, 40)) : null,   // srv-2.6.35: the room's referee password (null = no referees at this table)
                   started: !m.lobby,                          // lobby rooms wait for the host to Start
                   escrowSalt: token(),                        // public salt for client-side hand-escrow key derivation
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
    rooms.set(name, room);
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
    if(!doorCheck(conn, m)) return;                                            // v2.5.68 L1: the server door (token reconnects also pass through -- the token proves the seat, srvPass proves the server)
    const room = rooms.get(cleanName(m.room));
    if(!room) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
    /* token reconnect — token is the credential, password not needed */
    if(m.token){
      const p = findByToken(room, String(m.token));
      if(p){
        if(!connRelease(conn, room, p)) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
        if(p.sock && p.sock !== conn.sock){ wsSend(p.sock, { t:'err', code:'moved', msg:'Your seat is open in another window now.' }); wsClose(p.sock); }   // kick the stale socket. srv-2.6.57: and say why -- a page that is alive behind it came back at once and threw this one out, and so on for ever
        p.sock = conn.sock; p.last = Date.now(); p.off = 0; room.everPop = true;   // v2.6.22: a seated player marks the room real
        conn.room = room; conn.player = p;
        if(m.anon === true) p.anon = true;           // v2.5.68 L2
        if(m.bot === true) p.bot = true;             // srv-2.6.43: a bot that reconnects keeps its seat's bot flag (the flag is a self-declaration at join; after a restart it is all the census has)
        joinReply(conn.sock, room, p);
        vWarn(conn, m);
        sys(room, p.name + ' reconnected.');
        rosterUpd(room); bcastLobby(room);
        return;
      }
      if((room.hasPass && !m.pass) || !m.name)   // srv-2.6.57: a page that comes back by itself, with the token of a seat that is no more, or that has been taken by name since. It has guessed no password, so none is counted as wrong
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
    if(!passMatch(room.passHash, m.pass || '')){
      strike(ipFails, failKey);
      return wsSend(conn.sock, { t:'err', msg:'Wrong password.' });
    }
    const pname = cleanName(m.name);
    if(!pname) return wsSend(conn.sock, { t:'err', msg:'Player name is required.' });
    let refJoin = false;                                                       // srv-2.6.35: Join as referee -- the key is the ROOM's, the strike key is the room password's
    if(m.refPass !== undefined && String(m.refPass) !== ''){
      if(!room.refHash) return wsSend(conn.sock, { t:'err', msg:'This room has no referee password.' });
      if(!passMatch(room.refHash, String(m.refPass))){ strike(ipFails, failKey); return wsSend(conn.sock, { t:'err', msg:'Wrong referee password.' }); }
      refJoin = true;
    }
    if(m.spect || refJoin){
      room.watchers = room.watchers || [];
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
      sys(room, pname + ' is watching. 👁');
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
      { const host = ex.token === room.hostToken; ex.token = token(); if(host) room.hostToken = ex.token; }   // fresh credential — the old one is dead. srv-2.6.57: whoever held the table holds it again; the role stayed with the dead token, and then nobody could start, save or close
      ex.sock = conn.sock; ex.last = Date.now(); ex.off = 0; room.everPop = true;   // srv-2.6.43: a reclaimed seat marks the room real too (the token path always did)
      conn.room = room; conn.player = ex;
      if(m.anon === true) ex.anon = true;            // v2.5.68 L2
      if(m.bot === true) ex.bot = true;              // srv-2.6.43: see the token path
      joinReply(conn.sock, room, ex);
      vWarn(conn, m);
      sys(room, ex.name + ' reconnected.');
      rosterUpd(room); bcastLobby(room);       // srv-2.6.57: a lobby's list says at once that they are back
      return;
    }
    if(room.players.length >= MAX_PLAYERS)
      return wsSend(conn.sock, { t:'err', msg:'The room is full ('+MAX_PLAYERS+' seats).' });
    if(!connRelease(conn, room, null)) return wsSend(conn.sock, { t:'err', msg:'No such room.' });
    const p = { name: pname, token: token(), sock: conn.sock, last: Date.now(), off: 0, seatPick: null };
    room.players.push(p);
    conn.room = room; conn.player = p;
    if(m.bot === true) p.bot = true;                 // bot-elements exception (Johan, 13 July) — see the create-path comment
    if(m.anon === true) p.anon = true;               // v2.5.68 L2
    joinReply(conn.sock, room, p);
    vWarn(conn, m);
    sys(room, pname + ' joined ' + (room.started ? 'the table (seat ' + room.players.length + ').' : 'the lobby.'));
    rosterUpd(room);
    if(!room.started) bcastLobby(room);
    return;
  }

  /* ---- spectators may only chat ---- */
  if(conn.room && conn.watch){
    if(conn.ref && REF_VERBS.has(m.t)){                                       // srv-2.6.35: a referee is a watcher with the host's verbs -- a pseudo-p carries the name for sys lines and the q===p guards
      const rp = { name: '\u2696 ' + conn.wname, token: null, ref: true, watcher: true };
      const h = GAME_HANDLERS[m.t]; if(h) h(conn, conn.room, rp, m);
      return;
    }
    if(m.t === 'chat'){
      if(conn.room.chat === false || conn.room.specChat === false)
        return wsSend(conn.sock, { t:'err', msg:'Chat is off for spectators in this room.' });
      const w = (conn.room.watchers || []).find(x => x.sock === conn.sock);
      if(w && w.muted) return wsSend(conn.sock, { t:'err', msg:'You are muted by the host.' });
      const msg = String(m.msg || '').trim().slice(0, 300);
      if(msg) bcast(conn.room, { t:'chat', who: '👁 ' + conn.wname, msg });
    } else if(m.t === 'leave'){
      dropWatcher(conn);
    } else {
      wsSend(conn.sock, { t:'err', msg:'Spectators can only chat.' });
    }
    return;
  }

  /* ---- everything below requires being seated ---- */
  const room = conn.room, p = conn.player;
  if(!room || !p) return wsSend(conn.sock, { t:'err', msg:'Join a room first.' });
  p.last = Date.now();

  const h = GAME_HANDLERS[m.t];
  if(h) h(conn, room, p, m);   // unknown verbs are ignored, exactly as the old else-less chain did

  } catch(err){
    console.log('[error] message handler threw on a "' + (m && m.t) + '" message: ' + (err && err.message));
    try { wsSend(conn.sock, { t:'err', msg:'That action could not be processed.' }); } catch(e){}
  } finally {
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
function dropWatcher(conn){
  scheduleRoomList();                                                          // v2.5.68 L2: spectator counts change
  const room = conn.room;
  if(!room || !conn.watch) return;
  room.watchers = (room.watchers || []).filter(w => w.sock !== conn.sock);
  sys(room, conn.wname + ' stopped watching.');
  rosterUpd(room);
  if(!room.started) bcastLobby(room);
  conn.room = null; conn.watch = false; conn.ref = false;
}
function dropPlayer(conn, forGood){
  if(conn.watch){ dropWatcher(conn); return; }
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
    if(wasHost){ const nh = room.players.find(q => !q.vacant && !q.bot && q.sock) || room.players.find(q => !q.vacant && !q.bot) || room.players.find(q => !q.vacant); if(nh){ room.hostToken = nh.token; if(!nh.bot) nowHost = nh.name; } }   // srv-2.6.48: the first seat still held -- an online human first, then any human (the review: an offline one was picked over one who was there)
    if(!room.started) room.players.forEach(q => { if(q.seatPick > room.players.length) q.seatPick = null; });
    sys(room, p.name + (room.started ? ' left the table — the seat is open: the host can promote a spectator to take it over. 🪑' : ' left the lobby.'));   // srv-2.6.48: mid-game the seat stays (vacant)
    if(nowHost) sys(room, nowHost + ' is the host now.');   // srv-2.6.59: nobody was told, the new one least of all
    console.log('[room] ' + p.name + ' left "' + room.name + '"');
  } else {
    p.sock = null; p.off = Date.now();
    sys(room, p.name + ' disconnected.');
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
    if(e.settings && typeof e.settings==='object'){ const sg={}; let sn=0;   // srv-2.6.30 (Johan): the whole settings surface. A SHAPE whitelist rather than a name list -- the field set is client-defined and grows, so types and sizes are the contract: keys /^[A-Za-z0-9_]{1,24}$/, values boolean | finite number (3-dp rounded) | scrubbed string <=32, at most 48 entries; objects, arrays, functions and everything else dropped. Nothing unvetted reaches disk, same guarantee as the name lists above.
      for(const k in e.settings){ if(sn>=48) break; if(!/^[A-Za-z0-9_]{1,24}$/.test(k)) continue;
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
function handleLogFetch(req, res){             // v2.6.25 amend (Johan): the pull half of the loop -- fetch the error log from ANY browser, admin-gated. 404-uniform on every failure (no key configured, wrong key, locked out): the route does not admit it exists
  const nope=()=>{ try{ res.writeHead(404, { 'Cache-Control':'no-store' }); res.end('Not found\n'); }catch(e){} };
  if(!CFG.adminPassHash) return nope();        // no --admin-pass => the route is OFF
  let ip='?'; try{ ip=deriveIp(req.socket.remoteAddress, req.headers); }catch(e){}
  if(adminLocked(ip)) return nope();   // brute lockout: even a correct key waits out the window (srv-2.6.47: adminLocked, the loopback tolerance)
  let key=''; try{ key=new URL(req.url, 'http://x').searchParams.get('key') || ''; }catch(e){}
  if(!passMatch(CFG.adminPassHash, key)){ strike(ipLogAuth, ip); return nope(); }
  let body='';                                  // rotated first keeps chronology; total is capped at 4 MB by construction
  try{ body += fs.readFileSync(path.resolve(DATA_DIR, 'elysium-errors.log.1'), 'utf8'); }catch(e){}
  try{ body += fs.readFileSync(path.resolve(DATA_DIR, 'elysium-errors.log'), 'utf8'); }catch(e){}
  const h={ 'Content-Type':'text/plain; charset=utf-8', 'Cache-Control':'no-store' };
  if(/[?&]dl=1\b/.test(req.url)) h['Content-Disposition']='attachment; filename="elysium-errors.txt"';
  try{ res.writeHead(200, h); res.end(body || '(log empty)\n'); }catch(e){}
}
function handleMaintenance(req, res){          // v2.6.26: GET /admin/maintenance?key=..[&on=1&hours=H&msg=..|&off=1] -- no action = status JSON. Same auth family as the log pull.
  const nope=()=>{ try{ res.writeHead(404, { 'Cache-Control':'no-store' }); res.end('Not found\n'); }catch(e){} };
  if(!CFG.adminPassHash) return nope();
  let ip='?'; try{ ip=deriveIp(req.socket.remoteAddress, req.headers); }catch(e){}
  if(adminLocked(ip)) return nope();
  let q=null; try{ q=new URL(req.url, 'http://x').searchParams; }catch(e){ return nope(); }
  if(!passMatch(CFG.adminPassHash, q.get('key') || '')){ strike(ipLogAuth, ip); return nope(); }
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
    fs.readFile(full, (err, data) => {
      if(err){ res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
      const ct = /\.svg$/i.test(file) ? 'image/svg+xml' : (/\.webp$/i.test(file) ? 'image/webp' : 'image/jpeg');
      res.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': IMG_CSP });
      res.end(data);
    });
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
       srv-2.7.1: + the shared card file, elysium-cards.json (what every card does, line by line, from the bot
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
  if(req.method === 'GET' && /^\/(?:index\.html)?(?:\?|$)/.test(req.url)){   // srv-2.6.57: with or without a query -- PROTOCOL §9's links (/?server=&room=&name=) and every link that something had added to answered 404
    fs.readFile(CLIENT_FILE, (err, data) => {
      if(err){
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end('Elysium server is running, but the client file was not found:\n' + CLIENT_FILE +
                '\nPlace elysium-vtes-bord.html next to elysium-server.js (or pass its path as the 2nd argument).');
        return;
      }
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
  res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found');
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
  const ip = req.socket.remoteAddress || '?';
  const loopback = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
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
    if(n >= MAX_CONN_PER_IP){ console.log('[abuse] connection cap hit by ' + ip); sock.destroy(); return; }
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
const writeStore = makeAsyncFileWriter(STORE);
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
    name: r.name, passHash: r.passHash, hostToken: r.hostToken, created: r.created,
    chat: r.chat !== false, specChat: r.specChat !== false, started: r.started !== false,
    turnSeat: r.turnSeat || null, matchEnd: r.matchEnd || null,
    reactSecs: r.reactSecs || 5, timeCalled: !!r.timeCalled, escrowSalt: r.escrowSalt || null, tournLock: !!r.tournLock, hasPass: !!r.hasPass, ledger: (r.ledger || []).slice(-800),
    helperPolicy: r.helperPolicy || null,
    boardMode: r.boardMode === 'classic' ? 'classic' : 'structured', refHash: r.refHash || null, matchMins: r.matchMins || 0, everPop: !!r.everPop,
    tableSetup: !!r.tableSetup,
    tableLayout: r.tableLayout || null,   // srv-2.6.46
    botcfg: r.botcfg || null,
    tally: r.tally,                       // srv-2.6.57: the counters of a block, a vote or a combat. The server had none after a restart, and the first strike threw the table back to the range, with one combatant
    players: r.players.map(p => ({ name: p.name, token: p.token, seatPick: p.seatPick || null, muted: !!p.muted, vacant: !!p.vacant, anon: !!p.anon || undefined,
      bot: p.bot ? true : undefined,
      vp: p.vp || 0, out: !!p.out, vpSeat: p.vpSeat || undefined, vpLast: p.vpLast || undefined, game: p.game || null, handBlob: p.handBlob || null,   // srv-2.6.48: + vpSeat
      pubAt: p.pubAt || undefined, pubLine: p.pubLine || undefined, v: p.v || undefined, handFor: p.handFor,   // srv-2.6.57
      pubOwn: p.pubOwn || null }))   // srv-2.6.52: the seat's own board (hidden names kept, like a named save's pubOwn) -- a restart kept the decks and lost the boards, so a player back on another device, or after clearing the browser, had nothing to restore
  };
}
function seatBoards(own){                                  // srv-2.6.52: a stored own board -> { pubOwn, pub }, both through the whitelist again
  const pubOwn = (own && typeof own === 'object') ? sanitizePub(own, true) : null;
  return pubOwn ? { pubOwn, pub: sanitizePub(pubOwn, false) } : {};
}
function roomUnsnap(r){
  const players = (r.players || []).map(p => ({ name: cleanName(p.name), token: p.token, seatPick: p.seatPick || null, muted: !!p.muted, vacant: !!p.vacant, anon: !!p.anon,   // srv-2.6.47: cleanName -- a name stored by srv-2.6.46 may carry a quote, and every lookup now cleans what it is given. srv-2.6.48: that comment had been put IN FRONT of seatPick / muted / vacant / anon, so srv-2.6.47 restored none of them (an open seat came back as an offline seat its old name could reclaim; a muted player came back unmuted)
    sock: null, last: Date.now(), off: Date.now(), bot: p.bot === true ? true : undefined,
    vp: p.vp || 0, out: !!p.out, vpSeat: (p.vpSeat | 0) || undefined, vpLast: (p.vpLast | 0) || undefined, game: p.game || null, handBlob: p.handBlob || null,   // srv-2.6.48: + vpSeat
    pubAt: Number.isFinite(p.pubAt) && p.pubAt > 0 ? p.pubAt : undefined, pubLine: Number.isFinite(p.pubLine) && p.pubLine > 0 ? (lineLast = Math.max(lineLast, p.pubLine), p.pubLine) : undefined, v: typeof p.v === 'string' ? cleanName(p.v).slice(0, 12) : undefined, handFor: Number.isFinite(p.handFor) ? p.handFor : undefined,
    ...seatBoards(p.pubOwn) }));   // srv-2.6.52: the own board back, and the public one others are sent (joinReply) made from it
  const bc = (r.botcfg && typeof r.botcfg === 'object') ? botcfgMerge(r.botcfg.tempo, r.botcfg.waitSecs, null) : null;
  const mm = r.matchMins | 0;
  return {
    name: cleanName(r.name), passHash: passUpgrade(r.passHash) || (r.pass != null ? passHash(r.pass) : passHash('')), hostToken: r.hostToken || null,   // srv-2.6.50: an old hash is wrapped (passUpgrade)
    created: r.created || Date.now(), turnSeat: r.turnSeat || null,
    matchEnd: r.matchEnd || null, reactSecs: r.reactSecs || 5, escrowSalt: r.escrowSalt || token(),
    helperPolicy: cleanHelperPolicy(r.helperPolicy),
    chat: r.chat !== false, specChat: r.specChat !== false, started: r.started !== false, tournLock: !!r.tournLock, hasPass: !!r.hasPass, ledger: Array.isArray(r.ledger) ? r.ledger.slice(-800) : [],
    timeCalled: !!r.timeCalled, watchers: [], tally: r.tally === null ? null : r.tally && typeof r.tally === 'object' && ['block', 'vote', 'combat', 'free'].includes(r.tally.mode) ? r.tally : undefined,
    boardMode: r.boardMode === 'classic' ? 'classic' : 'structured', refHash: (typeof r.refHash === 'string' && r.refHash) ? passUpgrade(r.refHash) : null,
    tableSetup: r.boardMode === 'classic' && r.tableSetup === true,   // srv-2.6.44: re-validated as the create path stores it
    tableLayout: (r.boardMode === 'classic' && r.tableLayout === 'large') ? 'large' : null,   // srv-2.6.46: re-validated the same way
    matchMins: (mm >= 5 && mm <= 600) ? mm : 0,
    everPop: r.everPop === true || players.length > 0,
    botcfg: bc ? { tempo: bc.tempo, waitSecs: bc.waitSecs, who: String(r.botcfg.who || '').slice(0, 64) } : null,
    players
  };
}
function snapshot(sync){
  try{
    const data = [...rooms.values()].map(roomSnap);   // srv-2.6.43: one pure function per direction (the dispatch suite round-trips them)
    const json = JSON.stringify(data);
    if(sync){ fs.writeFileSync(STORE + '.tmp', json); fs.renameSync(STORE + '.tmp', STORE); }   // exit path only: the process is leaving, sync is CORRECT here (async would race process.exit)
    else writeStore(json);                                // H1-d: the 60s tick no longer blocks the event loop
  }catch(err){ /* persistence is best-effort */ }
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
                           'ledgerGet', 'listSaves', 'browse', 'edgePass', 'edgeTake', 'give', 'recall', 'recalled', 'ctrl']);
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
  if(!m || SNAP_SKIP.has(m.t)) return;
  if(!(hadRoom || (conn && conn.room))) return;           // a socket that is not at a table changed no table
  scheduleSnapshot(SNAP_SLOW.has(m.t) && !(m.t === 'tally' && conn.room && !conn.room.tally) ? SNAP_SLOW_MS : SNAP_FAST_MS);   // srv-2.6.57: that a combat is over is written at once, or a server that is killed just then begins it again on every page
}
function restore(){
  try{
    if(!fs.existsSync(STORE)) return;
    if(Date.now() - fs.statSync(STORE).mtimeMs > 24 * 3600000) return;   // stale
    const data = JSON.parse(fs.readFileSync(STORE, 'utf8'));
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
    started: true, turnSeat: room.turnSeat || 1,
    escrowSalt: room.escrowSalt || null,
    matchMins: room.matchMins || 0,
    matchRemaining: room.matchEnd ? Math.max(0, room.matchEnd - Date.now()) : null,
    timeCalled: !!room.timeCalled,
    reactSecs: room.reactSecs || 5,
    helperPolicy: room.helperPolicy || null,
    chat: room.chat !== false, specChat: room.specChat !== false, tournLock: !!room.tournLock,
    ledger: (room.ledger || []).slice(-800),
    boardMode: room.boardMode === 'classic' ? 'classic' : 'structured', tableSetup: !!room.tableSetup || undefined, tableLayout: room.tableLayout || undefined,   // srv-2.6.48: the board style the boards were laid out in (a Classic save loaded into a Structured lobby drew on the wrong board)
    players: room.players.map(q => ({   // srv-2.6.48: vacant seats kept (marked) -- dropping them renumbered the seats and the saved turnSeat could point past the table
      name: q.name, seatPick: q.seatPick || null, vp: q.vp || 0, out: !!q.out, muted: !!q.muted,
      vacant: !!q.vacant || undefined, vpSeat: q.vpSeat || undefined, vpLast: q.vpLast || undefined,   // srv-2.6.48
      game: q.game || null, pub: q.pub || null, pubOwn: q.pubOwn || q.pub || null,
      handBlob: q.handBlob || null
    }))
  });
}
/* srv-2.6.57: whom the save caught in the middle of a move. The piles are the server's and change at once; the board and the hand that belong to them come
   from the page about a second later. Every board says how many cards its page believes are in its two piles, so a seat whose numbers are not the piles' is
   on its way: a card may be missing from its hand in the save. Not a bot's (it keeps its hand itself), nor an open or an ousted seat's. */
function seatsMidMove(room){
  return room.players.filter(q => !q.vacant && !q.out && !q.bot && q.game && q.game.lib && q.game.crypt && q.pub && q.pub.counts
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
      room.timeCalled = true;
      sys(room, '⏰ Time is called — the match clock has run out.');
      bcast(room, { t:'timeup' });
    }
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
