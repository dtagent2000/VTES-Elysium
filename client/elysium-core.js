'use strict';
/* ============================================================================
   elysium-core.js v1.0.0 (client v2.7.0, srv-2.7.0) -- WHAT THE SERVER AND THE HOTSEAT'S BRIDGE HAVE IN COMMON
   ----------------------------------------------------------------------------
   "Somebody sends this: who hears it, what is cleaned out of it, what comes back." The server and the client's hotBridge had their own code
   for it and were meant to be equal; every difference was a fault that showed at one kind of table only. One table says it once now
   (planning/SPEC-D-relay.md), and the play event of planning/SPEC-C-play.md is cleaned here, in one place. The server sends what the core
   answers, the bridge puts it in its queue; sockets, the rate limit, saves and who may connect stay with them.

   Pure: no page, no clock, no socket, no require. Chance comes in from outside (opt.rnd). One source and two copies of it: embed-core.js
   writes the part between "const CORE" and the end marker into elysium-vtes-bord.html and into elysium-server.js, so that each side stays one
   file (CI: --check). Never edit a copy. Tests: test-core.js, against core-fixtures.json.

     CORE.relay(R, seat, m, opt)  -> null when the verb does not stand in the table, else { out: [{ to, msg }], err, sys, pile }
        R     the room as plain data: { started, chat, turnSeat, players: [{ name, out, off, muted, spect, pub, own, lib, crypt }], tally, reactSecs };
              pub: the board as the table sees it, own: as its player does, with the names of what is hidden
        seat  the sender's, from 1
        to    'others', 'all', 'sender' or a seat's number; those who watch are part of others and all
        err   { msg, code }: what the sender is told, and nobody else hears a word
     CORE.cleanPlay(R, seat, play) -> the event as it goes on, or null; CORE.cleanAs(R, seat, as): how a card on the table was played
   ============================================================================ */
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
/*@@CORE-FILE-END@@*/
if(typeof module!=='undefined' && module.exports) module.exports=CORE;
