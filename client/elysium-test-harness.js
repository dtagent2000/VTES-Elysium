#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — shared test harness
   The single canonical "load the client <script> in Node under
   a compact DOM stub and hand back its functions" helper. Test
   files require() this instead of each embedding their own stub.

   loadClient(htmlPath) -> { serializeGame, restoreGame, buildPub,
     baseView, makeCard, move, clearTable, pubXform, pubInv,
     state, net, conv, l2pub }   (state/net/conv/l2pub are live getters)

   Zero dependencies. If/when harness_faithful.js is folded in, this
   stays the one place the DOM stub lives.
   ============================================================ */
const fs = require('fs');

/* ---------- compact chainable DOM stub ---------- */
/* v2.6.163: an opt-in recorder of the HTML the client writes (innerHTML / outerHTML assignments, insertAdjacentHTML).
   Off by default (null), and writes stay no-ops either way: the recorder only LOOKS. A test turns it on with
   api.__htmlRec.start() and takes the list with stop() -- the XSS test reads every string a renderer built. */
let HTML_REC = null;
function makeStub() {
  const f = function () { return stub; };
  /* v2.6.51: `_t` is a TEST-ONLY seed set for reads. Writes stay no-ops on purpose — the client
     toggles classes constantly during layout(), and making those live would silently change
     behaviour under every long-settled test. Empty by default, so contains() answers false for
     everything exactly as before; a test seeds it (see loadClient's `__stubEl`) to exercise a
     view-mode branch such as l4on()'s 'l4mode'. */
  const dims = {};   /* v2.6.181: a TEST-ONLY seed for size reads (clientWidth, getBoundingClientRect, ...), like classList._t below -- empty by default, so every size still reads 0; a test seeds the shared element (__stubEl._dims) for a pan's arithmetic and clears it */
  const classList = { _t:new Set(), add(){}, remove(){}, toggle(){return false;}, contains(c){return this._t.has(c);}, item(){return null;}, get length(){ return this._t.size; }, [Symbol.iterator]: function*(){ yield* this._t; } };   // v2.6.72: iterable (startHotseat's UI chain spreads a classList) -- yields the seeded test set, empty by default
  const stub = new Proxy(f, {
    get(t, p) {
      if (p === Symbol.toPrimitive) return () => 0;
      if (p === Symbol.iterator) return function* () {};
      if (p === 'length') return 0;
      if (typeof p === 'string') {
        if (p === '_dims') return dims;
        if (Object.prototype.hasOwnProperty.call(dims, p)) return dims[p];
        if (/(width|Width|height|Height|Top|Left|Right|Bottom|^x$|^y$|scroll|client|offset|page|inner)/.test(p)) return 0;
        if (p === 'style') return makeStub();
        if (p === 'dataset') return {};
        if (p === 'classList') return classList;
        if (['value','textContent','innerHTML','innerText','id','className','src','title','tagName'].includes(p)) return '';
        if (['checked','disabled','hidden'].includes(p)) return false;
        if (p === 'nodeType') return 1;
        if (p === 'children' || p === 'childNodes') return [];
        if (['firstChild','parentNode','nextSibling','previousSibling'].includes(p)) return null;
        if (p === 'getBoundingClientRect') return () => ({ left:0, top:0, right:0, bottom:0, width:0, height:0, x:0, y:0 });
        if (['querySelectorAll','getElementsByClassName','getElementsByTagName'].includes(p)) return () => [];
        if (p === 'getContext') return () => makeStub();
        if (p === 'insertAdjacentHTML') return (pos, html) => { if (HTML_REC) HTML_REC.push(String(html)); };   // v2.6.163: the recorder
      }
      return stub;
    },
    apply() { return stub; }, set(t, p, v) { if (HTML_REC && (p === 'innerHTML' || p === 'outerHTML')) HTML_REC.push(String(v)); return true; }, has() { return true; }
  });
  return stub;
}

function makeEnv() {
  const elementStub = makeStub();
  const documentStub = {
    _ids: {},                                                           // v2.6.110: inject a named element for tests that need $() to resolve a specific id (e.g. the debug gate's dropdown)
    querySelector: (sel) => { if(sel && sel[0]==='#'){ const id=sel.slice(1); if(id in documentStub._ids) return documentStub._ids[id]; } return elementStub; },
    getElementById: (id) => (id in documentStub._ids) ? documentStub._ids[id] : elementStub,
    querySelectorAll: () => [],
    createElement: () => makeStub(), createTextNode: () => makeStub(), createElementNS: () => makeStub(),
    addEventListener: () => {}, removeEventListener: () => {},
    body: makeStub(), documentElement: makeStub(), head: makeStub(),
    fonts: { ready: Promise.resolve(), add: () => {} }, hidden: false, visibilityState: 'visible'
  };
  const localStorageStub = (() => { const s = new Map();
    return { getItem: k => (s.has(k) ? s.get(k) : null), setItem: (k,v) => s.set(k,String(v)), removeItem: k => s.delete(k), clear: () => s.clear(),
             get length(){ return s.size; }, key: i => { const ks = [...s.keys()]; return (i >= 0 && i < ks.length) ? ks[i] : null; } };   // v2.6.165: length + key(i), as the real Storage has (the quota rescue walks the keys)
  })();
  const windowStub = new Proxy({
    addEventListener: () => {}, removeEventListener: () => {},
    matchMedia: () => ({ matches:false, addListener:()=>{}, addEventListener:()=>{} }),
    requestAnimationFrame: () => 0, cancelAnimationFrame: () => {},
    devicePixelRatio: 1, innerWidth: 1280, innerHeight: 800,
    location: { href:'http://localhost/', hash:'', search:'', protocol:'http:', host:'localhost' },
    AudioContext: function(){ return makeStub(); }, webkitAudioContext: function(){ return makeStub(); },
    navigator: { userAgent:'node', platform:'node', maxTouchPoints:0 }, localStorage: localStorageStub
  }, { get(t,p){ return p in t ? t[p] : makeStub(); }, set(t,p,v){ t[p]=v; return true; } });   // v2.6.64: writes persist like a real window (was: discarded) -- the boot flag window.__elysiumBooted must be readable back
  return { documentStub, windowStub, localStorageStub };
}

/* ---------- a clock of its own (v2.6.196) ----------
   makeClock() -> { now, setTimeout, clearTimeout, setInterval, clearInterval, Date, run(ms) }. Given to loadClient and loadServer as opts.clock it stands in
   for the real timers and the time of day there, so a test can let 30 seconds pass at once and gets the same order every time. run(ms) lets each due
   timer go off in turn, and everything it promised (microtasks, setImmediate) before the next one. Timers wait for nobody: without run() nothing happens. */
function makeClock(start) {
  let seq = 0; const T = new Map(), C = { now: start || Date.UTC(2026, 11, 23, 12, 0, 0) };
  const add = (f, ms, every, a) => { const id = ++seq; T.set(id, { f, a, at: C.now + Math.max(0, +ms || 0), every, id }); const h = { id, ref() { return h; }, unref() { return h; }, hasRef() { return true; }, [Symbol.toPrimitive]: () => id }; return h; };
  C.setTimeout = (f, ms, ...a) => add(f, ms, 0, a); C.setInterval = (f, ms, ...a) => add(f, ms, Math.max(1, +ms || 1), a);
  C.clearTimeout = C.clearInterval = h => { if (h != null) T.delete(typeof h === 'object' ? h.id : +h); };
  C.Date = class extends Date { constructor(...a) { if (a.length) super(...a); else super(C.now); } static now() { return C.now; } };
  C.settle = () => new Promise(r => setImmediate(() => setImmediate(r)));
  C.setBack = ms => { C.now -= ms; T.forEach(t => { t.at -= ms; }); };          // v2.6.198: somebody sets the machine's clock back; what waits goes by a clock of its own
  C.run = async ms => {
    const end = C.now + (ms || 0); await C.settle();
    for (;;) {
      let n = null; T.forEach(t => { if (t.at <= end && (!n || t.at < n.at || (t.at === n.at && t.id < n.id))) n = t; });
      if (!n) break;
      C.now = Math.max(C.now, n.at); if (n.every) n.at = C.now + n.every; else T.delete(n.id);
      if (typeof n.f === 'function') n.f(...n.a);
      await C.settle();
    }
    C.now = end;
  };
  /* srv-2.6.60: the same without waiting, for a side that promises nothing (the server alone: test-fuzz-verbs.js, the dispatch suite). jump: the machine slept, and whatever was due goes off once. */
  C.step = ms => {
    const end = C.now + (ms || 0);
    for (;;) {
      let n = null; for (const t of T.values()) if (t.at <= end && (!n || t.at < n.at || (t.at === n.at && t.id < n.id))) n = t;
      if (!n) break;
      C.now = Math.max(C.now, n.at); if (n.every) n.at = C.now + n.every; else T.delete(n.id);
      if (typeof n.f === 'function') n.f(...n.a);
    }
    C.now = end;
  };
  C.jump = ms => { C.now += ms; for (const t of T.values()) if (t.at < C.now) t.at = C.now; C.step(0); };
  C.stop = () => T.clear();
  return C;
}
const clockGlobals = c => ({ setTimeout: c.setTimeout, clearTimeout: c.clearTimeout, setInterval: c.setInterval, clearInterval: c.clearInterval, Date: c.Date });
function makeStorage() { return makeEnv().localStorageStub; }   // v2.6.196: a storage of its own, to hand from one page to the next (a reload) as opts.local / opts.session

/* ---------- load a client HTML, return the functions under test ---------- */
function loadClient(htmlPath, opts) {   // v2.6.74: opts.storage = {key:value} seeds localStorage BEFORE the client boots (a stored pre-flag install, a 'not fresh' visit); opts.location overrides the location stub (the first-run rule reads protocol + host)
  const html = fs.readFileSync(htmlPath, 'utf8');
  const m = html.match(/<script>([\s\S]*)<\/script>\s*<\/body>/) || html.match(/<script>([\s\S]*)<\/script>/);
  if (!m) throw new Error('Could not find a <script> block in ' + htmlPath);
  const src = m[1];
  const env = makeEnv(), clock = (opts && opts.clock) || null, heard = {};
  env.windowStub.addEventListener = env.documentStub.addEventListener = (type, f) => { (heard[type] = heard[type] || []).push(f); };   // v2.6.197: kept, so that a test can let the page close (api.__fire('beforeunload'))
  if (opts && opts.local) { env.localStorageStub = opts.local; env.windowStub.localStorage = opts.local; }   // v2.6.196: the browser's own storage, kept over a reload
  if (opts && opts.storage) for (const k of Object.keys(opts.storage)) env.localStorageStub.setItem(k, opts.storage[k]);
  if (opts && opts.window) Object.assign(env.windowStub, opts.window);   // v2.6.198: what the page's first script has left behind, before the main one starts
  if (opts && opts.location) env.windowStub.location = Object.assign({}, env.windowStub.location, opts.location);
  // exposes are appended IN the script's scope, so they close over the live module state
  const expose = `
;return {
  EV: (typeof evS!=='undefined'?{ S:evS, id:evId, at:evAt, facts:evFacts, fits:evFits, plays:EV_PLAYS, newest:(typeof evNewest!=='undefined'?evNewest:undefined) }:undefined), stgBill: (typeof stgBill!=='undefined'?stgBill:undefined), stgDeedBill: (typeof stgDeedBill!=='undefined'?stgDeedBill:undefined),   // v2.7.0: the play event
  CORE: (typeof CORE!=='undefined'?CORE:undefined), PLAY_READS: (typeof PLAY_READS!=='undefined'?PLAY_READS:undefined), playReads: (typeof playReads!=='undefined'?playReads:undefined), useReady: (typeof useReady!=='undefined'?useReady:undefined), useF: (typeof _useF!=='undefined'?_useF:undefined), evDoes: (typeof evDoes!=='undefined'?evDoes:undefined), hotSays: (typeof hotSays!=='undefined'?hotSays:undefined),   // v2.7.0: the relay that the server and the bridge share
  RULES: (typeof RULES!=='undefined'?RULES:undefined),   // v2.6.193: the rules engine the client carries
  TBL: (typeof stgBandWanted!=='undefined'?{ get st(){ return tbl; }, placeAt:stgPlaceAt, view:tableView, band:stgBandWanted, bandHtml:stgBandHtml, bandSays:stgBandSays, homeBox:l4HomeBox, homeSlot:l4HomeSlot, free:l4FreeBottom, midLow:l4MidLow, men:L4_MEN, right:l4RightHalf,
         plate:plateSays, plateHtml, plateName, plateTrim, plateOn, plateCut:(typeof plateCut!=='undefined'?plateCut:undefined), plateSize, plateBox, mine:plateMine, frame:setCenterFrameA,
         rel:seatRel, relHtml:seatRelHtml, who:seatWho, head:seatHead, turn:seatHasTurn, signs:seatSigns, side:seatSide,
         one:oneHere, let:(typeof handLet!=='undefined'?handLet:undefined), reach:z=>rimSet(z), pocket:rimZoneAt, reachSoon:(x,y)=>rimHover(x,y), pinned:()=>rimPinHand, look:preview, may:c=>handMay(c, playNow()), lit:()=>handLit(true), litSome:handLit, sig:()=>handSig(playNow()), barHtml:handBarHtml, kind:handKind, note:handNoteShow, banner:on=>on ? startYourTurn() : endYourTurn(), seen:mineSeen, face:mineFace, tap:mineTap,
         arrows:()=>arrowsOf(stgAct()), arrowsOf, wanted:arrowWanted, line:arrowLine, spot:bubbleSpot, anchor:bubbleAnchor, bub:bubbleAt, tells:stgTells, say:showSay, chat:chatBubble, verdict:maybeVerdictPulse, poke:arrowPoke, came:renderAltIfOpen, load:importSettings, drop:dropCard, zoneAt:dropZone, tip:(typeof handTipText!=='undefined'?handTipText:undefined), knows:(typeof handKnows!=='undefined'?handKnows:undefined), end:arrowEnd, busy:arrowBusy, wheel:(typeof l3Wheel!=='undefined'?l3Wheel:undefined), bind:bindCard, get drag(){ return drag; }, set tour(v){ tutPanelRun=v; }, group:groupDrop, edgeY:rimEdgeY, hover:showHoverFor, waits:(typeof handWaits!=='undefined'?handWaits:undefined), noteSync:(typeof handNoteSync!=='undefined'?handNoteSync:undefined), turnW:(typeof stgTurnW!=='undefined'?stgTurnW:undefined), away:enterL0, down:handDown, set hideMenu(f){ hideMenu=f; }, arrowSvg:()=>{ arrowDraw(); return tbl.svgH||''; }, svgSrc:String(arrowDraw) }:undefined),   // v2.7.2: the table can be read
  STG: (typeof stgFeed!=='undefined'?{ act:stgAct, get st(){ return stgS(); }, get stg(){ return stg; }, feed:stgFeed, line:stgLine, say:stgSay, chat:stgChatIn, model:stgModel, ph:stgPhNow, render:stgRender, reset:stgReset, guide:stgGuide, 'do':stgDo, T:stgT, auto:stgAuto, disc:stgDisc, bleedOf:(typeof stgBleedOf!=="undefined"?stgBleedOf:undefined), strengthOf:(typeof stgStrengthOf!=="undefined"?stgStrengthOf:undefined), lifeOf:(typeof stgLifeOf!=="undefined"?stgLifeOf:undefined), cap:stgCap, perm:stgPerm, hands:(typeof stgHands!=='undefined'?stgHands:undefined), votes:stgVotes, title:stgTitle, played:stgPlayed, unlock:stgUnlock, reminders:stgReminders, rushes:(typeof stgRushes!=='undefined'?stgRushes:undefined), rushAsk:(typeof stgRushAsk!=='undefined'?stgRushAsk:undefined), rushGo:(typeof stgRushGo!=='undefined'?stgRushGo:undefined), settle:(typeof stgSettle!=='undefined'?stgSettle:undefined), sweep:(typeof stgSweep!=='undefined'?stgSweep:undefined), pay:stgPay,   /* v2.6.194; guarded, so that an older client still loads for the destructive run */ hand:stgHandFor, asks:stgAsksIt, leaveOK:stgLeaveOK, wound:stgWound, side:stgFightSide, spent:stgSpent, ended:stgEnded, conj:stgConj, under:stgUnder, hushed:stgHushed, awake:(typeof stgAwake!=='undefined'?stgAwake:undefined) }:undefined),   // v2.6.193: the Stage
  FIRST: (typeof offHelpersNote!=='undefined'?{ note:offHelpersNote, pick:offHelpersPick,
    decks:quickDecks, now:quickNow, what:quickWhat, go:quickGo, deal:quickDeal, says:quickSays, open:quickOpen, sheet:quickSheet, choose:quickPick, save:quickSave, why:quickWhy, paint:quickPaint, cards:quickCards, deckText:hotDeckText, lay:hotDeal,   /* Q9 */
    get busy(){ return _quick; }, get fail(){ return _quickFail; }, get on(){ return _quickOn; }, set on(v){ _quickOn=v; }, welcome:syncWelcome,
    sign:signWhat, look:signLook, get signNow(){ return _sign; }, seats:signSeats, noteSet:signNoteSet, get acc(){ return acc; }, set acc(v){ acc=v; }, accLines, accLook, accTurn, accTake, accHeard, accHtml, accNow, accToggle, accReset, accFind, accTool:accToolHtml, accBoards,   /* Q10 */
    over:resOver, results:resModel, resHtml, resPaint, resLook, resOpen, resSpan, get res(){ return res; }, get deal0(){ return _deal; }, againItems, again:hotAgain, mpAgain, againLobby, resTime, botAdd:netBotAdd, importSettings, youRead:(typeof youRead!=='undefined'?youRead:undefined), hubPlace:botHubPlace, bigWords:startYourTurn, bigWordsGo:endYourTurn, remHtml:stgRemHtml, ended:stgEnded, openOffline,   /* Q11 */
    tick:()=>{ stgRender(); accLook(); signLook(); resLook(); } }:undefined),   // v2.7.3 (the way in, looking away, the end of a game): guarded, so that an older client still loads for the destructive run
  vpBackHot: (typeof vpBackHot!=='undefined'?vpBackHot:undefined), keyChipLabel: (typeof keyChipLabel!=='undefined'?keyChipLabel:undefined), l4Camp: (typeof l4Camp!=='undefined'?l4Camp:undefined), l4XY: (typeof l4XY!=='undefined'?l4XY:undefined),   // v2.6.193
  TURN: (typeof phaseCount!=='undefined'?{ count:phaseCount, setPhase, tracking:resetTurnTracking, enter:(typeof stgPhase!=='undefined'?stgPhase:undefined), debt:(typeof masterDebt!=='undefined'?masterDebt:undefined), rise:(typeof stgRise!=='undefined'?stgRise:undefined) }:undefined),   // v2.6.195: the phase actions, and the price of leaving torpor (guarded, so that an older client fails on what it does, not on a missing name)
  USE: (typeof useGo!=='undefined'?{ on:useOn, lies:stgOn, fetch:useFetch, take:useTake, says:useSays, table:useTable, all:useAll, find:useFind, key:useKey, items:useItems, itemsBy:useItemsBy, btns:useBtns, due:useDue, go:useGo, 'do':useDo, fall:useFall, heard:useHeard, mark:useMarkNow, watch:useWatch, now:useByNow, level:useLevel, known:useKnown, held:useHeld, sway:stgSway, hand:handGives, get file(){ return _useF; } }:undefined),   // v2.7.5: what a card in play lets one do
  WHEN: (typeof stgCan!=='undefined'?{ why:playWhen, now:playNow, awake:stgAwake, can:stgCan, late:stgLate, more:stgMore, before:stgBefore, behind:stgBehind, blockers:stgBlockers, wakers:stgWakers, stealth0:stgStealth0 }:undefined),   // v2.6.195: when a card may be played; guarded, so that an older client still loads for the destructive run
  serializeGame, restoreGame, buildPub, baseView, makeCard, move, place, attach, clearTable, pubXform, pubInv,
  mpAtTable: (typeof mpAtTable!=='undefined'?mpAtTable:undefined), leaveLoses: (typeof leaveLoses!=='undefined'?leaveLoses:undefined), newDealAsk: (typeof newDealAsk!=='undefined'?newDealAsk:undefined), heldEnter: (typeof heldEnter!=='undefined'?heldEnter:undefined), bindHold: (typeof bindHold!=='undefined'?bindHold:undefined), renderPileGhost: (typeof renderPileGhost!=='undefined'?renderPileGhost:undefined), netDownShow: (typeof netDownShow!=='undefined'?netDownShow:undefined), deal: (typeof deal!=='undefined'?deal:undefined), undoWhole: (typeof undoWhole!=='undefined'?undoWhole:undefined), seatLead: (typeof seatLead!=='undefined'?seatLead:undefined), subSoon: (typeof subSoon!=='undefined'?subSoon:undefined), mpOfflineRefuse: (typeof mpOfflineRefuse!=='undefined'?mpOfflineRefuse:undefined), botsStay: (typeof botsStay!=='undefined'?botsStay:undefined), stgMoreMenu: (typeof stgMoreMenu!=='undefined'?stgMoreMenu:undefined), netDownSync: (typeof netDownSync!=='undefined'?netDownSync:undefined), nudgeFree: (typeof nudgeFree!=='undefined'?nudgeFree:undefined), l4FreeSpot: (typeof l4FreeSpot!=='undefined'?l4FreeSpot:undefined), playCard: (typeof playCard!=='undefined'?playCard:undefined), stgDo: (typeof stgDo!=='undefined'?stgDo:undefined), stgBlock: (typeof stgBlock!=='undefined'?stgBlock:undefined), undoDrawStep: (typeof undoDrawStep!=='undefined'?undoDrawStep:undefined),   // v2.6.199
  serializeHand: (typeof serializeHand!=='undefined'?serializeHand:undefined), get lastHandSig(){ return (typeof lastHandSig!=='undefined')?lastHandSig:undefined; }, get pubLeftOutN(){ return (typeof _pubLeftOut!=='undefined')?_pubLeftOut:undefined; }, set pubLeftOutN(v){ if(typeof _pubLeftOut!=='undefined') _pubLeftOut=v; }, cardIdNo: (typeof cardIdNo!=='undefined'?cardIdNo:undefined),   // v2.6.196: an id belongs to one card, and the board's second lock
  get dbgBuf(){ return (typeof _dbgBuf!=='undefined')?_dbgBuf:undefined; },
  get curLines(){ return curLines; },
  get tableKey(){ return (typeof tableKey!=='undefined')?tableKey:undefined; }, set tableKey(v){ if(typeof tableKey!=='undefined') tableKey=v; }, get tableWas(){ return (typeof tableWas!=='undefined')?tableWas:undefined; }, set tableWas(v){ if(typeof tableWas!=='undefined') tableWas=v; },   // v2.6.197: whose table lies on the felt
  saveKey, seatNewer: (typeof seatNewer!=='undefined'?seatNewer:undefined), seatSame: (typeof seatSame!=='undefined'?seatSame:undefined), restoreSeat: (typeof restoreSeat!=='undefined'?restoreSeat:undefined), feltTake: (typeof feltTake!=='undefined'?feltTake:undefined), logClean: (typeof logClean!=='undefined'?logClean:undefined), logSettle: (typeof logSettle!=='undefined'?logSettle:undefined),
  bumpPool: (typeof bumpPool!=='undefined'?bumpPool:undefined), updatePool: (typeof updatePool!=='undefined'?updatePool:undefined), restack: (typeof restack!=='undefined'?restack:undefined), layout: (typeof layout!=='undefined'?layout:undefined), findInspect: (typeof findInspect!=='undefined'?findInspect:undefined), clogAt: (typeof clogAt!=='undefined'?clogAt:undefined), spawnAshCard: (typeof spawnAshCard!=='undefined'?spawnAshCard:undefined), giveBack: (typeof giveBack!=='undefined'?giveBack:undefined), renderPlayed: (typeof renderPlayed!=='undefined'?renderPlayed:undefined), seenList: (typeof seenList!=='undefined'?seenList:undefined), takeBackHot: (typeof takeBackHot!=='undefined'?takeBackHot:undefined),
  uiDialogReal: uiDialog, resumeSaved: (typeof resumeSaved!=='undefined'?resumeSaved:undefined), resetTable: (typeof resetTable!=='undefined'?resetTable:undefined), exportGame: (typeof exportGame!=='undefined'?exportGame:undefined),
  openMP: (typeof openMP!=='undefined'?openMP:undefined), mpCreate: (typeof mpCreate!=='undefined'?mpCreate:undefined), mpJoin: (typeof mpJoin!=='undefined'?mpJoin:undefined), giveCard: (typeof giveCard!=='undefined'?giveCard:undefined),
  pushUndo: (typeof pushUndo!=='undefined'?pushUndo:undefined),   // v2.6.194
  dbg: (typeof dbg!=='undefined'?dbg:undefined), elysiumDbg: (typeof elysiumDbg!=='undefined'?elysiumDbg:undefined),
  mpOnMsg: (typeof mpOnMsg!=='undefined'?mpOnMsg:undefined), MP_HANDLERS: (typeof MP_HANDLERS!=='undefined'?MP_HANDLERS:undefined),
  processCardData: (typeof processCardData!=='undefined'?processCardData:undefined), norm: (typeof norm!=='undefined'?norm:undefined),
  parseDeck: (typeof parseDeck!=='undefined'?parseDeck:undefined),
  BANS: (typeof useRuled!=='undefined'?{ ruled:useRuled, way:typeof stgWay==='function' ? stgWay : null, lay:w=>{ stg.bars=[]; stgWayBack(w); stgBooksLay(); stg.books=null; }, stops:useStops, seen:useSeen, as:useAs, can:useCan, owes:useOwes, reads:useReads, words:useNot, mind:useMind, bars:playBars, rise:stgRise, noHunt:stgNoHunt, anarch:stgAnarchPrice, held:stgHeld, unlock:stgUnlock, noLock:stgNoLock, free:stgFreeAct, hands:stgHands, arms:stgArms, votes:stgVotes, ballot:stgBallot, barred:useBarred, strikes:useStrikes, holds:replHolds, cap:stgCap, disc:stgDisc, rules:stgRules, forced:stgForced, minion:rowMinion, hit:stgHit, blow:(typeof useBlow!=='undefined'?useBlow:undefined), transfer:trackTransfer, ruledBy:useStruck, strike:(typeof stgStrike!=='undefined'?stgStrike:undefined), retell:(typeof stgRetell!=='undefined'?(L, w)=>stgRetell(L, w===undefined ? JSON.parse(JSON.stringify(stgWay()||null)) : w):undefined) }:undefined),   // v2.7.10: what the cards in play forbid, cost and make somebody do
  ROWS: (typeof stgAttempts!=='undefined'?{ gain:stgVoteGain, prisci:stgPrisci, how:stgHow, contest:stgContest, minion:rowMinion, act:rowAct, table:rowT, attempts:stgAttempts, due:stgAttemptDue }:undefined),   // v2.7.6: what the page hands to the rows of the rules file, and what comes back
  TERMS: (typeof stgTermsOn!=='undefined'?{ on:stgTermsOn, say:stgTermSay, cap:stgTermCap, keepOpen:stgKeepOpen, letGo:stgKeptGo, takeBack:takeBackHot }:undefined),   // v2.6.195: what an action asks of those who answer it; the counters kept open for my question; a card taken back from a bot
  deckTotals: (typeof deckTotals!=='undefined'?deckTotals:undefined),                        // v2.6.55: B-53 import guards
  deckSanityText: (typeof deckSanityText!=='undefined'?deckSanityText:undefined),
  deckOverwriteText: (typeof deckOverwriteText!=='undefined'?deckOverwriteText:undefined),
  deckLegalText: (typeof deckLegalText!=='undefined'?deckLegalText:undefined),          // v2.6.55 amend: tournament hard gate
  deckUnknownNames: (typeof deckUnknownNames!=='undefined'?deckUnknownNames:undefined),   // v2.6.57: the unknown-name gate (RESTORED 11 Aug -- the project-snapshot harness lagged the suite; the suite's own line-717 guard caught it)
  deckUnknownText: (typeof deckUnknownText!=='undefined'?deckUnknownText:undefined),
  deckUnknownNames: (typeof deckUnknownNames!=='undefined'?deckUnknownNames:undefined),  // v2.6.57: the unknown-name gate (RESTORED 8 Aug -- the project harness snapshot missed the 2.6.57 delivery; the suite's own line-715 guard caught the drift)
  deckUnknownText: (typeof deckUnknownText!=='undefined'?deckUnknownText:undefined),      // v2.6.57: its message composer (same restoration)
  hotBridge: (typeof hotBridge!=='undefined'?hotBridge:undefined),                        // v2.6.59 (HB2b): the hotseat bot bridge core
  hotRunBotTurns: (typeof hotRunBotTurns!=='undefined'?hotRunBotTurns:undefined),        // v2.6.60 (HB2c): the \u25b6 sweep -- every bot seat's turn once, seat order
  hotNextHuman: (typeof hotNextHuman!=='undefined'?hotNextHuman:undefined),              // v2.6.72: circle-order next human
  offlineReady: (typeof offlineReady!=='undefined'?offlineReady:undefined),              // v2.6.72: the offline Start readiness gate
  startHotseat: (typeof startHotseat!=='undefined'?startHotseat:undefined),
  get offlineCfg(){ return (typeof offlineCfg!=='undefined')?offlineCfg:undefined; },
  set offlineCfg(v){ offlineCfg = v; },
  storeDeck: (typeof storeDeck!=='undefined'?storeDeck:undefined),
  phaseLeaveOK: (typeof phaseLeaveOK!=='undefined'?phaseLeaveOK:undefined),              // v2.6.70: the phase-leave gates -- the Map-method regression guard drives them
  tutDeckRank: (typeof tutDeckRank!=='undefined'?tutDeckRank:undefined),
  SMALL: { shuffle:(typeof shuffle!=='undefined'?shuffle:undefined), rnd:(typeof rnd!=='undefined'?rnd:undefined), fill:(typeof fillOfflineTable!=='undefined'?fillOfflineTable:undefined),   // v2.6.200: what the tests of the seven small points call
    tokens:(typeof tokens!=='undefined'?tokens:undefined), globeDrag:(typeof bindL4GlobeDrag!=='undefined'?bindL4GlobeDrag:undefined), edgeSpot:(typeof l4EdgeSpot!=='undefined'?l4EdgeSpot:undefined), toggleEdge:(typeof toggleEdge!=='undefined'?toggleEdge:undefined),
    remHtml:(typeof stgRemHtml!=='undefined'?stgRemHtml:undefined), tip:v=>(typeof cardTipOff!=='undefined'?cardTipOff.tip=v:v), enter:(typeof enterPresses!=='undefined'?enterPresses:undefined), enterBtn:(typeof mpEnterBtn!=='undefined'?mpEnterBtn:undefined), bind:(typeof bindCard!=='undefined'?bindCard:undefined), rcard:(typeof addRCard!=='undefined'?addRCard:undefined), fxClick:(typeof fxClick!=='undefined'?fxClick:undefined), deal:(typeof resetForDeal!=='undefined'?resetForDeal:undefined), get ps(){ return _ps; }, set ps(v){ _ps=v; }, get drag(){ return drag; }, set drag(v){ drag=v; },
    launch:(typeof tutLaunch!=='undefined'?tutLaunch:undefined), snap:(typeof tutGameSnapshot!=='undefined'?tutGameSnapshot:undefined), fits:(typeof tutFits!=='undefined'?tutFits:undefined), seatDeck:(typeof tutSeatDeck!=='undefined'?tutSeatDeck:undefined), picks:(typeof offlinePick!=='undefined'?offlinePick:undefined),   // the tour (W30)
    vamps:(typeof tutVampsOnFelt!=='undefined'?tutVampsOnFelt:undefined), tick:(typeof tutTick!=='undefined'?tutTick:undefined), globes:(typeof l4Globes!=='undefined'?l4Globes:undefined), cancel:(typeof tutCancel!=='undefined'?tutCancel:undefined), leave:(typeof leaveHotseat!=='undefined'?leaveHotseat:undefined), advance:(typeof advanceTurnCounter!=='undefined'?advanceTurnCounter:undefined),
    get precons(){ return typeof precons!=='undefined'?precons:undefined; }, set precons(v){ precons=v; }, set types(v){ cardTypes=v; }, get picking(){ return state.picking; }, seen:(typeof tutSeen!=='undefined'?tutSeen:undefined), place:(typeof tutPlaceBubble!=='undefined'?tutPlaceBubble:undefined), pos:(typeof tutPosition!=='undefined'?tutPosition:undefined), get offline(){ return offlineCfg; }, set offline(v){ offlineCfg=v; }, get lent(){ return tut._lent; } },
  tutEnd: (typeof tutEnd!=='undefined'?tutEnd:undefined),                                       // v2.6.74: the tutorial's one teardown -- the Lite lift must drop here
  uiMode: (typeof uiMode!=='undefined'?uiMode:undefined),                                       // v2.6.74: the Lite/Full interface mode family
  uiLite: (typeof uiLite!=='undefined'?uiLite:undefined),
  openTutorial: (typeof openTutorial!=='undefined'?openTutorial:undefined),                     // v2.6.75: opening the tutorial in Lite switches to Full
  uiSetMode: (typeof uiSetMode!=='undefined'?uiSetMode:undefined),
  uiProfileSwap: (typeof uiProfileSwap!=='undefined'?uiProfileSwap:undefined),
  uiProfPick: (typeof uiProfPick!=='undefined'?uiProfPick:undefined),
  uiFirstRunMode: (typeof uiFirstRunMode!=='undefined'?uiFirstRunMode:undefined),
  applyUiMode: (typeof applyUiMode!=='undefined'?applyUiMode:undefined),
  mpLiteAddr: (typeof mpLiteAddr!=='undefined'?mpLiteAddr:undefined),
  tableIdle: (typeof tableIdle!=='undefined'?tableIdle:undefined),                            // v2.6.79: the lobby chrome rule
  syncIdleUI: (typeof syncIdleUI!=='undefined'?syncIdleUI:undefined),
  roomIsLiteShaped: (typeof roomIsLiteShaped!=='undefined'?roomIsLiteShaped:undefined),        // v2.6.78: the room-list shape family
  roomTags: (typeof roomTags!=='undefined'?roomTags:undefined),
  roomFullNote: (typeof roomFullNote!=='undefined'?roomFullNote:undefined),
  roomListOrder: (typeof roomListOrder!=='undefined'?roomListOrder:undefined),
  setAdvToggle: (typeof setAdvToggle!=='undefined'?setAdvToggle:undefined),
  get ACTIONS(){ return (typeof ACTIONS!=='undefined')?ACTIONS:undefined; },                         // v2.6.88: the shortcut table                   // v2.6.86: the Settings Advanced fold
  modeHelpToggle: (typeof modeHelpToggle!=='undefined'?modeHelpToggle:undefined),               // v2.6.77: the ? explainer
  get modeHelpOpen(){ return (typeof _modeHelpOpen!=='undefined')?_modeHelpOpen:undefined; },
  vtesStale: (typeof vtesStale!=='undefined'?vtesStale:undefined),                             // v2.6.76: the weekly-freshness rule
  vtesCached: (typeof vtesCached!=='undefined'?vtesCached:undefined),
  loadCardDB: (typeof loadCardDB!=='undefined'?loadCardDB:undefined),
  get VTES_MAX_AGE_MS(){ return (typeof VTES_MAX_AGE_MS!=='undefined')?VTES_MAX_AGE_MS:undefined; },
  get cardDBLoading(){ return (typeof cardDBLoading!=='undefined')?cardDBLoading:undefined; },
  // v2.6.168: KRCG's v5 dump -- the set and starter names, the shape stamp, the loader, the From-file classifier
  krcgSetIndex: (typeof krcgSetIndex!=='undefined'?krcgSetIndex:undefined), krcgSetLabel: (typeof krcgSetLabel!=='undefined'?krcgSetLabel:undefined),
  vtesFmt: (typeof vtesFmt!=='undefined'?vtesFmt:undefined), vtesExpParse: (typeof vtesExpParse!=='undefined'?vtesExpParse:undefined), vtesFileKind: (typeof vtesFileKind!=='undefined'?vtesFileKind:undefined),
  krcgExpFetch: (typeof krcgExpFetch!=='undefined'?krcgExpFetch:undefined), fetchVtesJson: (typeof fetchVtesJson!=='undefined'?fetchVtesJson:undefined),
  preconEra: (typeof preconEra!=='undefined'?preconEra:undefined), isV5Set: (typeof isV5Set!=='undefined'?isV5Set:undefined), isV5SetCode: (typeof isV5SetCode!=='undefined'?isV5SetCode:undefined),
  parseV5Card: (typeof parseV5Card!=='undefined'?parseV5Card:undefined), buildPrecons: (typeof buildPrecons!=='undefined'?buildPrecons:undefined),
  get KRCG_SET_NAMES(){ return (typeof KRCG_SET_NAMES!=='undefined')?KRCG_SET_NAMES:undefined; }, get KRCG_DATA_URL(){ return (typeof KRCG_DATA_URL!=='undefined')?KRCG_DATA_URL:undefined; },
  get KRCG_DATA_DEFAULT_URL(){ return (typeof KRCG_DATA_DEFAULT_URL!=='undefined')?KRCG_DATA_DEFAULT_URL:undefined; }, get KRCG_EXP_URL(){ return (typeof KRCG_EXP_URL!=='undefined')?KRCG_EXP_URL:undefined; },
  get krcgSets(){ return (typeof krcgSets!=='undefined')?krcgSets:undefined; }, set krcgSets(v){ krcgSets=v; }, get krcgExpRaw(){ return (typeof krcgExpRaw!=='undefined')?krcgExpRaw:undefined; },
  // v2.6.169: the loader after the review -- the load counter, the late names, the card list, the era by card
  get cardDBGen(){ return (typeof cardDBGen!=='undefined')?cardDBGen:undefined; },
  vtesNamesThenCache: (typeof vtesNamesThenCache!=='undefined'?vtesNamesThenCache:undefined), vtesList: (typeof vtesList!=='undefined'?vtesList:undefined),
  eraFromCardNames: (typeof eraFromCardNames!=='undefined'?eraFromCardNames:undefined), updateJsonCacheUI: (typeof updateJsonCacheUI!=='undefined'?updateJsonCacheUI:undefined),
  // v2.6.170: the second review -- which saved record holds the copy in use, Refresh, the names alone from a file, Settings' line
  get cardDBRecTs(){ return (typeof cardDBRecTs!=='undefined')?cardDBRecTs:undefined; },
  vtesRefresh: (typeof vtesRefresh!=='undefined'?vtesRefresh:undefined), vtesNamesFromFile: (typeof vtesNamesFromFile!=='undefined'?vtesNamesFromFile:undefined),
  vtesCacheNote: (typeof vtesCacheNote!=='undefined'?vtesCacheNote:undefined),
  mpSetFlavor: (typeof mpSetFlavor!=='undefined'?mpSetFlavor:undefined),
  mpFold: (typeof mpFold!=='undefined'?mpFold:undefined),                                       // v2.6.80: the folds + the referee row
  mpRefSync: (typeof mpRefSync!=='undefined'?mpRefSync:undefined),
  get UI_PRESET(){ return (typeof UI_PRESET!=='undefined')?UI_PRESET:undefined; },
  settingsDefaults: (typeof settingsDefaults!=='undefined'?settingsDefaults:undefined),           // v2.6.91: the Settings header family (mode tag + Reset)
  settingsProfile: (typeof settingsProfile!=='undefined'?settingsProfile:undefined),
  settingsDiff: (typeof settingsDiff!=='undefined'?settingsDiff:undefined),
  settingsIsCustom: (typeof settingsIsCustom!=='undefined'?settingsIsCustom:undefined),
  settingsApplyProfile: (typeof settingsApplyProfile!=='undefined'?settingsApplyProfile:undefined),
  settingsResetBlocked: (typeof settingsResetBlocked!=='undefined'?settingsResetBlocked:undefined),
  settingsResetWhy: (typeof settingsResetWhy!=='undefined'?settingsResetWhy:undefined),
  settingsHeadSync: (typeof settingsHeadSync!=='undefined'?settingsHeadSync:undefined),
  get SETTINGS_CONV_KEYS(){ return (typeof SETTINGS_CONV_KEYS!=='undefined')?SETTINGS_CONV_KEYS:undefined; },
  get CONV_DEFAULTS(){ return (typeof CONV_DEFAULTS!=='undefined')?CONV_DEFAULTS:undefined; },
  get keyBinds(){ return (typeof keyBinds!=='undefined')?keyBinds:undefined; },
  keyDispatch: (typeof keyDispatch!=='undefined'?keyDispatch:undefined),                       // v2.6.118: the extracted global keymap handler -- tests drive it with a plain {key,target} event
  keyBindsReconcile: (typeof keyBindsReconcile!=='undefined'?keyBindsReconcile:undefined),     // v2.6.118: stored-binding vs newcomer-default reconciliation
  rebuildKeymap: (typeof rebuildKeymap!=='undefined'?rebuildKeymap:undefined),
  phaseNext: (typeof phaseNext!=='undefined'?phaseNext:undefined),                             // v2.6.118: the phase cycle
  chatFocus: (typeof chatFocus!=='undefined'?chatFocus:undefined),
  chatVisible: (typeof chatVisible!=='undefined'?chatVisible:undefined),
  chatFocusWanted: (typeof chatFocusWanted!=='undefined'?chatFocusWanted:undefined),           // v2.6.119: the focus-aware Enter gate
  sayTextClass: (typeof sayTextClass!=='undefined'?sayTextClass:undefined),                     // v2.6.120: the per-tier text recipe
  cycleView: (typeof cycleView!=='undefined'?cycleView:undefined),
  toggleActiveHome: (typeof toggleActiveHome!=='undefined'?toggleActiveHome:undefined),
  get MOUSE_FIXED(){ return (typeof MOUSE_FIXED!=='undefined')?MOUSE_FIXED:undefined; },
  get brightVal(){ return (typeof brightVal!=='undefined')?brightVal:undefined; },
  get uiBrightVal(){ return (typeof uiBrightVal!=='undefined')?uiBrightVal:undefined; },
  get autoSaveMode(){ return (typeof autoSaveMode!=='undefined')?autoSaveMode:undefined; }, set autoSaveMode(v){ autoSaveMode=v; },
  renderOfflineSeats: (typeof renderOfflineSeats!=='undefined'?renderOfflineSeats:undefined),       // v2.6.93: the bot lock test needs to re-render seats
  syncOffTournament: (typeof syncOffTournament!=='undefined'?syncOffTournament:undefined),
  get localTable(){ return (typeof localTable!=='undefined')?localTable:undefined; },                 // v2.6.95: settable -- the hotseat bus gates on it
  set localTable(v){ if(typeof localTable!=='undefined') localTable=v; },
  hotFanOut: (typeof hotFanOut!=='undefined'?hotFanOut:undefined),
  netBotWhy: (typeof netBotWhy!=='undefined'?netBotWhy:undefined),                                     // v2.6.99: online bots from the lobby
  netBotName: (typeof netBotName!=='undefined'?netBotName:undefined),
  netBotCount: (typeof netBotCount!=='undefined'?netBotCount:undefined),
  netBotDial: (typeof netBotDial!=='undefined'?netBotDial:undefined),
  netBotsTeardown: (typeof netBotsTeardown!=='undefined'?netBotsTeardown:undefined),
  netBotHelperLock: (typeof netBotHelperLock!=='undefined'?netBotHelperLock:undefined),           // v2.6.100
  netBotHelperUnlock: (typeof netBotHelperUnlock!=='undefined'?netBotHelperUnlock:undefined),
  mpLeave: (typeof mpLeave!=='undefined'?mpLeave:undefined),                                     // v2.6.104: the leave ordering (policy back before the door)
  mpCanCloseRoom: (typeof mpCanCloseRoom!=='undefined'?mpCanCloseRoom:undefined),                 // v2.6.105: CLOSE TABLE
  mpCloseRoom: (typeof mpCloseRoom!=='undefined'?mpCloseRoom:undefined),
  get SAY(){ return (typeof SAY!=='undefined')?SAY:undefined; },                                 // v2.6.106: the quick-phrase INDEX table (protocol SS12.1)
  isBoardChrome: (typeof isBoardChrome!=='undefined'?isBoardChrome:undefined),                   // v2.6.103: the one board-gesture exclusion rule
  get BOARD_CHROME(){ return (typeof BOARD_CHROME!=='undefined')?BOARD_CHROME:undefined; },
  helperPolicyFor: (typeof helperPolicyFor!=='undefined'?helperPolicyFor:undefined),             // v2.6.103: the bot helper lock must send THIS shape
  get netBots(){ return (typeof netBots!=='undefined')?netBots:undefined; },
  hotPushBoardNow: (typeof hotPushBoardNow!=='undefined'?hotPushBoardNow:undefined),                    // v2.6.98: the board on the bus
  hotSchedulePushBoard: (typeof hotSchedulePushBoard!=='undefined'?hotSchedulePushBoard:undefined),
  HOT: (typeof hotTake!=='undefined'?{ take:hotTake, busy:hotBusy, save:hotSave, head:hotHead, read:hotRead, saved:hotSaved, open:hotOpen, lay:hotLay, aside:hotAside, shift:hotShift, look:hotLook, moment:hotMoment, takeOver:hotTakeOver, stumbled:hotStumbled, silent:hotSilent, ours:hotOurs, tutor:hotTutor,
    ice:icePack, melt:iceMelt, index:iceIndex, lz:lzPack, unlz:lzOpen, sum:lzSum, freeze:botFreeze, thaw:botThaw, botBusy, core:botCore, tail:hotTail, get kept(){ return hotKept; }, set kept(v){ hotKept=v; }, get sweep(){ return hotSweep; }, get laid(){ return hotLaid; }, get news(){ return hotNews; }, set spawning(v){ hotSpawning=v; }, stir:hotStir, get tray(){ return avBaseline; }, get qr(){ return qrPhasePlayed; }, get allOn(){ return helperAllOn; }, end:hotEnd, leaveAsk:hotLeaveAsk, names:hotNames, storage:updateStorageUI, tut:{ start:tutStart, end:tutEnd, welcome:tutShowWelcome, cancel:tutCancel, quick:tutQuickClassic, get live(){ return tutGameLive; }, set bridge(v){ tutPanelBridge=!!v; } },
    keep:(typeof hotKeep!=='undefined'?hotKeep:undefined), get did(){ return (typeof hotDid!=='undefined'?hotDid:undefined); }, solo:(typeof soloKeep!=='undefined'?soloKeep:undefined), apart:(typeof hotApart!=='undefined'?hotApart:undefined), tutAsk:(typeof tutAsk!=='undefined'?tutAsk:undefined), seqs:(typeof botSeqs!=='undefined'?botSeqs:undefined), waits:(typeof stgBots!=='undefined'?stgBots:undefined),
    onTake(f){ const g=hotTake; hotTake=function(...a){ const E=g(...a); f(E); return E; }; } }:undefined), stgPack: (typeof stgPack!=='undefined'?stgPack:undefined), stgUnpack: (typeof stgUnpack!=='undefined'?stgUnpack:undefined), savedTables: (typeof savedTables!=='undefined'?savedTables:undefined), syncWelcome: (typeof syncWelcome!=='undefined'?syncWelcome:undefined),   // v2.6.201: a table on one screen over a reload (guarded, so that an older client still loads for the destructive run)
  hotSpawnBots: (typeof hotSpawnBots!=='undefined'?hotSpawnBots:undefined), hotBotsTeardown: (typeof hotBotsTeardown!=='undefined'?hotBotsTeardown:undefined), startOfflineFromCfg: (typeof startOfflineFromCfg!=='undefined'?startOfflineFromCfg:undefined), get cardTypes(){ return (typeof cardTypes!=='undefined')?cardTypes:undefined; }, activatePhase: (typeof activatePhase!=='undefined'?activatePhase:undefined),   // v2.6.201: a table on one screen, with real bots
  hostSetPoolHot: (typeof hostSetPoolHot!=='undefined'?hostSetPoolHot:undefined),
  hostOustHot: (typeof hostOustHot!=='undefined'?hostOustHot:undefined),                               // v2.6.97: the referee verbs on a bot seat
  hotBotSeat: (typeof hotBotSeat!=='undefined'?hotBotSeat:undefined),
  hotCtrl: (typeof hotCtrl!=='undefined'?hotCtrl:undefined),                                       // v2.6.126: bot-card controls at a hotseat (bot-project handover, 22 Sep)
  ctrlOptimistic: (typeof ctrlOptimistic!=='undefined'?ctrlOptimistic:undefined),
  openHelp: (typeof openHelp!=='undefined'?openHelp:undefined),                                     // v2.6.127: Help inside the client
  helpStandalone: (typeof helpStandalone!=='undefined'?helpStandalone:undefined),
  ESC: (typeof ESC!=='undefined'?ESC:undefined),                                                 // v2.6.173: the hand-escrow crypto, for its known-answer tests
  netPlainKind: (typeof netPlainKind!=='undefined'?netPlainKind:undefined), NET_PLAIN_TEXT: (typeof NET_PLAIN_TEXT!=='undefined'?NET_PLAIN_TEXT:undefined),   // v2.6.173: is this connection encrypted?
  mpPlainNote: (typeof mpPlainNote!=='undefined'?mpPlainNote:undefined), netPlainChip: (typeof netPlainChip!=='undefined'?netPlainChip:undefined),
  cspReport: (typeof cspReport!=='undefined'?cspReport:undefined), CSP_SENT: (typeof CSP_SENT!=='undefined'?CSP_SENT:undefined),   // v2.6.173: the report-only policy's reports
  clanImgError: (typeof clanImgError!=='undefined'?clanImgError:undefined),
  helpCurrent: ()=>(typeof _helpCur!=='undefined'?_helpCur:undefined),
  get HELP_DOCS(){ return (typeof HELP_DOCS!=='undefined')?HELP_DOCS:undefined; },
  hotForcePass: (typeof hotForcePass!=='undefined'?hotForcePass:undefined),                           // v2.6.122: THE PARITY ROUND (bot-project spec, 21 Sep)
  hotAwaitPass: (typeof hotAwaitPass!=='undefined'?hotAwaitPass:undefined),
  get hotPassWaiter(){ return (typeof hotPassWaiter!=='undefined')?hotPassWaiter:undefined; },
  hotTallySend: (typeof hotTallySend!=='undefined'?hotTallySend:undefined),
  hotRosterPush: (typeof hotRosterPush!=='undefined'?hotRosterPush:undefined),
  hotBotOusted: (typeof hotBotOusted!=='undefined'?hotBotOusted:undefined),
  awardBountyHot: (typeof awardBountyHot!=='undefined'?awardBountyHot:undefined),
  hostUnoustHot: (typeof hostUnoustHot!=='undefined'?hostUnoustHot:undefined),
  avrAdjust: (typeof avrAdjust!=='undefined'?avrAdjust:undefined),
  avrPush: (typeof avrPush!=='undefined'?avrPush:undefined),
  get avr(){ return (typeof avr!=='undefined')?avr:undefined; },
  set avr(v){ avr=v; },
  avrPhase: (typeof avrPhase!=='undefined'?avrPhase:undefined),                                   // v2.6.129: the step-driven combat helper
  avrPhaseTo: (typeof avrPhaseTo!=='undefined'?avrPhaseTo:undefined),
  avrOpen: (typeof avrOpen!=='undefined'?avrOpen:undefined),
  avrClear: (typeof avrClear!=='undefined'?avrClear:undefined),
  avrResolve: (typeof avrResolve!=='undefined'?avrResolve:undefined),
  avrFresh: (typeof avrFresh!=='undefined'?avrFresh:undefined),
  avrDuelAnnounce: (typeof avrDuelAnnounce!=='undefined'?avrDuelAnnounce:undefined),
  tallyCombatMerge: (typeof tallyCombatMerge!=='undefined'?tallyCombatMerge:undefined),
  get CMB_LINE(){ return (typeof CMB_LINE!=='undefined')?CMB_LINE:undefined; },
  get AVR_CMB0(){ return (typeof AVR_CMB0!=='undefined')?AVR_CMB0:undefined; },
  cmbDamage: (typeof cmbDamage!=='undefined'?cmbDamage:undefined),
  cmbSidesIn: (typeof cmbSidesIn!=='undefined'?cmbSidesIn:undefined),
  cmbWatch: (typeof cmbWatch!=='undefined'?cmbWatch:undefined),
  cmbSet: (typeof cmbSet!=='undefined'?cmbSet:undefined),
  cmbStrike: (typeof cmbStrike!=='undefined'?cmbStrike:undefined),
  cmbExtra: (typeof cmbExtra!=='undefined'?cmbExtra:undefined),
  cmbNextPair: (typeof cmbNextPair!=='undefined'?cmbNextPair:undefined),
  cmbManeuver: (typeof cmbManeuver!=='undefined'?cmbManeuver:undefined),
  cmbSetRange: (typeof cmbSetRange!=='undefined'?cmbSetRange:undefined),
  cmbPrevent: (typeof cmbPrevent!=='undefined'?cmbPrevent:undefined),
  cmbPress: (typeof cmbPress!=='undefined'?cmbPress:undefined),
  cmbMenu: (typeof cmbMenu!=='undefined'?cmbMenu:undefined),
  cmbParseCardN: (typeof cmbParseCardN!=='undefined'?cmbParseCardN:undefined),
  set uiDialog(v){ uiDialog=v; }, set menuIsOpen(v){ menuIsOpen=v; }, get goHome(){ return goHome; }, set goHome(v){ goHome=v; }, get masterPlayGate(){ return masterPlayGate; }, set masterPlayGate(v){ masterPlayGate=v; },
  get playedPinned(){ return (typeof playedPinned!=='undefined')?playedPinned:undefined; },          // v2.6.132: a menu-started combat pins the Played window
  set toast(v){ toast=v; }, get toast(){ return (typeof toast!=='undefined')?toast:undefined; },   // v2.6.163: + the getter (the toast-is-text test calls the real one). A data property here would replace this pair and every toast capture
  cardMenu: (typeof cardMenu!=='undefined'?cardMenu:undefined),                                    // v2.6.134: tests walk the REAL card menu (Actions > Block, Bleed)
  set showMenu(v){ showMenu=v; },                                                                   // v2.6.134: ...by capturing what it would show
  cmbPick: (typeof cmbPick!=='undefined'?cmbPick:undefined),
  cmbEnv: (typeof cmbEnv!=='undefined'?cmbEnv:undefined),                                          // v2.6.135: aggravated / wounded / every-round damage
  cmbSideDamage: (typeof cmbSideDamage!=='undefined'?cmbSideDamage:undefined),
  cmbStolen: (typeof cmbStolen!=='undefined'?cmbStolen:undefined),                              // v2.6.140: the steal read-out's rule (bot v0.6.196)
  cmbWounded: (typeof cmbWounded!=='undefined'?cmbWounded:undefined),
  get cmbHist(){ return (typeof _cmbHist!=='undefined')?_cmbHist:undefined; },
  resolvePlayedActions: (typeof resolvePlayedActions!=='undefined'?resolvePlayedActions:undefined),   // v2.6.137: nothing outlives its action / turn
  tallyStaleClose: (typeof tallyStaleClose!=='undefined'?tallyStaleClose:undefined),
  get actUndir(){ return (typeof _actUndir!=='undefined')?_actUndir:undefined; },
  hotLoadBotRes: (typeof hotLoadBotRes!=='undefined'?hotLoadBotRes:undefined),                    // v2.6.139: the knowledge layer's data reaches the bots
  botCfgMerge: (typeof botCfgMerge!=='undefined'?botCfgMerge:undefined),                          // v2.6.139: THE BOT TEMPO (spec-bot-tempo-2026-09-27)
  botCfgSet: (typeof botCfgSet!=='undefined'?botCfgSet:undefined),
  botCfgNow: (typeof botCfgNow!=='undefined'?botCfgNow:undefined),
  botCfgRaw: (typeof botCfgRaw!=='undefined'?botCfgRaw:undefined),
  botCfgWhy: (typeof botCfgWhy!=='undefined'?botCfgWhy:undefined),
  botCfgSeed: (typeof botCfgSeed!=='undefined'?botCfgSeed:undefined),
  botCfgText: (typeof botCfgText!=='undefined'?botCfgText:undefined),
  botCfgHtml: (typeof botCfgHtml!=='undefined'?botCfgHtml:undefined),
  botCfgDeafVer: (typeof botCfgDeafVer!=='undefined'?botCfgDeafVer:undefined),
  botBtnWanted: (typeof botBtnWanted!=='undefined'?botBtnWanted:undefined),
  botBtnSync: (typeof botBtnSync!=='undefined'?botBtnSync:undefined),
  botGiveWord: (typeof botGiveWord!=='undefined'?botGiveWord:undefined),
  botGiveWordWanted: (typeof botGiveWordWanted!=='undefined'?botGiveWordWanted:undefined),
  botGiveWordTargets: (typeof botGiveWordTargets!=='undefined'?botGiveWordTargets:undefined),   // v2.6.140: the play button's filter, tested on its own
  verAtLeast: (typeof verAtLeast!=='undefined'?verAtLeast:undefined),
  get BOTCFG0(){ return (typeof BOTCFG0!=='undefined')?BOTCFG0:undefined; },
  get BOTCFG_SEED(){ return (typeof BOTCFG_SEED!=='undefined')?BOTCFG_SEED:undefined; },   // v2.6.178: the tempo a table with bots starts at (Turn-based)
  set botPanelOpen(v){ _botPanelOpen=!!v; },                                                                         // v2.6.132: tests read toasts                                                                   // v2.6.129: tests answer the combat prompts
  hotBotDeckMenu: (typeof hotBotDeckMenu!=='undefined'?hotBotDeckMenu:undefined),
  hotBotDeckKey: (typeof hotBotDeckKey!=='undefined'?hotBotDeckKey:undefined),
  hotBotDeckFor: (typeof hotBotDeckFor!=='undefined'?hotBotDeckFor:undefined),
  hotBotVersionOk: (typeof hotBotVersionOk!=='undefined'?hotBotVersionOk:undefined),                     // v2.6.125
  get HOT_BOT_DECKS(){ return (typeof HOT_BOT_DECKS!=='undefined')?HOT_BOT_DECKS:undefined; },
  get HOT_BOT_PERSONA(){ return (typeof HOT_BOT_PERSONA!=='undefined')?HOT_BOT_PERSONA:undefined; },
  get HOT_BOT_PERSONAS(){ return (typeof HOT_BOT_PERSONAS!=='undefined')?HOT_BOT_PERSONAS:undefined; },
  hotHoldNote: (typeof hotHoldNote!=='undefined'?hotHoldNote:undefined),
  hotHoldMark: (typeof hotHoldMark!=='undefined'?hotHoldMark:undefined),                          // v2.6.101
  hotHoldIsBot: (typeof hotHoldIsBot!=='undefined'?hotHoldIsBot:undefined),                        // v2.6.142: the badge follows the bots' hold rule
  hotHoldPrune: (typeof hotHoldPrune!=='undefined'?hotHoldPrune:undefined),
  hotHoldAfterPanelRelease: (typeof hotHoldAfterPanelRelease!=='undefined'?hotHoldAfterPanelRelease:undefined),
  chatSendLine: (typeof chatSendLine!=='undefined'?chatSendLine:undefined),                        // v2.6.142: the chat line's Enter body
  botCfgHoldLine: (typeof botCfgHoldLine!=='undefined'?botCfgHoldLine:undefined),
  get BOTCFG_HOLD(){ return (typeof BOTCFG_HOLD!=='undefined')?BOTCFG_HOLD:undefined; },
  hotHoldTableHasBots: (typeof hotHoldTableHasBots!=='undefined'?hotHoldTableHasBots:undefined),                              // v2.6.96: the visible hold
  hotHoldRelease: (typeof hotHoldRelease!=='undefined'?hotHoldRelease:undefined),
  hotHoldSync: (typeof hotHoldSync!=='undefined'?hotHoldSync:undefined),
  get hotHoldBy(){ return (typeof hotHoldBy!=='undefined')?hotHoldBy:undefined; },
  sayBubbleMs: (typeof sayBubbleMs!=='undefined'?sayBubbleMs:undefined),
  sayLabel: (typeof sayLabel!=='undefined'?sayLabel:undefined),
  hotRelayLog: (typeof hotRelayLog!=='undefined'?hotRelayLog:undefined),
  updateRoomBar: (typeof updateRoomBar!=='undefined'?updateRoomBar:undefined),
  syncOffBotLock: (typeof syncOffBotLock!=='undefined'?syncOffBotLock:undefined),                 // v2.6.93: the bot lock for board + helpers
  hotTournSession: (typeof hotTournSession!=='undefined'?hotTournSession:undefined),               // v2.6.92: the session-scoped Tournament override
  hotTournRestore: (typeof hotTournRestore!=='undefined'?hotTournRestore:undefined),
  get hotTournBefore(){ return (typeof hotTournBefore!=='undefined')?hotTournBefore:undefined; },
  leaveHotseat: (typeof leaveHotseat!=='undefined'?leaveHotseat:undefined),
  offlineSeatSet: (typeof offlineSeatSet!=='undefined'?offlineSeatSet:undefined),                 // v2.6.91: the one seat-row edit path (Johan's 1v1 find)
  offlineSyncStart: (typeof offlineSyncStart!=='undefined'?offlineSyncStart:undefined),
  errKey: (typeof errKey!=='undefined'?errKey:undefined),                                    // v2.6.55: B-54 telemetry
  onClientError: (typeof onClientError!=='undefined'?onClientError:undefined),
  errMask: (typeof errMask!=='undefined'?errMask:undefined), errNote: (typeof errNote!=='undefined'?errNote:undefined), aboutOpen: (typeof aboutOpen!=='undefined'?aboutOpen:undefined),   // v2.6.198
  log: (typeof log!=='undefined'?log:undefined),
  get errRing(){ return (typeof errRing!=='undefined')?errRing:undefined; },
  get RING_MAX(){ return (typeof RING_MAX!=='undefined')?RING_MAX:undefined; },                 // v2.6.60: B-63 dump family
  get DUMP_BUDGET(){ return (typeof DUMP_BUDGET!=='undefined')?DUMP_BUDGET:undefined; },
  get cardDBSrc(){ return (typeof cardDBSrc!=='undefined')?cardDBSrc:undefined; },
  buildDump: (typeof buildDump!=='undefined'?buildDump:undefined),
  buildDumpBoard: (typeof buildDumpBoard!=='undefined'?buildDumpBoard:undefined),
  fitReport: (typeof fitReport!=='undefined'?fitReport:undefined),
  deckCensus: (typeof deckCensus!=='undefined'?deckCensus:undefined),
  storageEstimate: (typeof storageEstimate!=='undefined'?storageEstimate:undefined),
  loadDecks: (typeof loadDecks!=='undefined'?loadDecks:undefined),
  openErrReport: (typeof openErrReport!=='undefined'?openErrReport:undefined),
  _atPolyfill: (typeof _atPolyfill!=='undefined'?_atPolyfill:undefined),                       // v2.6.64
  get crashNoticed(){ return (typeof _crashNoticed!=='undefined')?_crashNoticed:undefined; },
  resetCrashNotice: ()=>{ if(typeof _crashNoticed!=='undefined') _crashNoticed=false; },
  crashNotice: (typeof crashNotice!=='undefined'?crashNotice:undefined),
  get booted(){ return window.__elysiumBooted===true; },
  get _errSent(){ return (typeof _errSent!=='undefined')?_errSent:undefined; },
  get pendingRevealDrop(){ return (typeof pendingRevealDrop!=='undefined')?pendingRevealDrop:undefined; },   // v2.6.51: the pile-drag handoff the online park path reads — settable so revealed() can be driven end to end
  set pendingRevealDrop(v){ pendingRevealDrop = v; },
  freeReadySpot: (typeof freeReadySpot!=='undefined'?freeReadySpot:undefined),          // v2.6.51: pile-park bounce
  occupiedFeltBoxes: (typeof occupiedFeltBoxes!=='undefined'?occupiedFeltBoxes:undefined),
  helperPolicyFor: (typeof helperPolicyFor!=='undefined'?helperPolicyFor:undefined),    // v2.6.51: the three create-time Helpers modes
  hx: (typeof hx!=='undefined'?hx:undefined),
  chatBubbleWanted: (typeof chatBubbleWanted!=='undefined'?chatBubbleWanted:undefined),           // v2.6.113: the local chat-bubble view filter
  dfxCancel: (typeof dfxCancel!=='undefined'?dfxCancel:undefined),                                // v2.6.115: the one path that stops a running Reaction window
  applyHelper: ()=>applyHelper(),
  setHelperAllOn: (v)=>{ if(typeof helperAllOn!=='undefined') helperAllOn = !!v; },   // v2.6.51: session-only hotseat flag; a setter (not the raw binding) so a test can prove it never reaches the persisted helper object
  CW: (typeof CW!=='undefined'?CW:undefined), CH: (typeof CH!=='undefined'?CH:undefined),
  get hotBots(){ return (typeof hotBots!=='undefined')?hotBots:undefined; },                       // v2.6.108: the two registries the panel reads
  get netBots(){ return (typeof netBots!=='undefined')?netBots:undefined; },
  hotBotBtnShow: (typeof hotBotBtnShow!=='undefined'?hotBotBtnShow:undefined),                    // v2.6.108: the panel's mount/unmount + render, for a DOM-level probe
  botPanelRender: (typeof botPanelRender!=='undefined'?botPanelRender:undefined),
  botPanelToggle: (typeof botPanelToggle!=='undefined'?botPanelToggle:undefined),
  /* v2.6.187: THE BOT RING -- the hub, the rings, the bot box, the bleed in flight and the minion lines they share with the menus */
  botHubState: (typeof botHubState!=='undefined'?botHubState:undefined), botHubWanted: (typeof botHubWanted!=='undefined'?botHubWanted:undefined),
  botHubClamp: (typeof botHubClamp!=='undefined'?botHubClamp:undefined), botHubAvoid: (typeof botHubAvoid!=='undefined'?botHubAvoid:undefined),
  botHubSave: (typeof botHubSave!=='undefined'?botHubSave:undefined), botHubSaved: (typeof botHubSaved!=='undefined'?botHubSaved:undefined),
  botHubPaint: (typeof botHubPaint!=='undefined'?botHubPaint:undefined), botGiveWordBtn: (typeof botGiveWordBtn!=='undefined'?botGiveWordBtn:undefined),
  botHubReset: (typeof botHubReset!=='undefined'?botHubReset:undefined), SAY: (typeof SAY!=='undefined'?SAY:undefined), saySend: (typeof saySend!=='undefined'?saySend:undefined),
  get BRING(){ return (typeof BRING!=='undefined')?BRING:undefined; }, get BRING_ROOT(){ return (typeof BRING_ROOT!=='undefined')?BRING_ROOT:undefined; },
  get BRING_R(){ return (typeof BRING_R!=='undefined')?BRING_R:undefined; }, get BRING_EDGE(){ return (typeof BRING_EDGE!=='undefined')?BRING_EDGE:undefined; },
  get BRING_HOME(){ return (typeof BRING_HOME!=='undefined')?BRING_HOME:undefined; }, get BOT_ICON(){ return (typeof BOT_ICON!=='undefined')?BOT_ICON:undefined; },
  get bring(){ return (typeof _bring!=='undefined')?_bring:undefined; },
  botRingContext: (typeof botRingContext!=='undefined'?botRingContext:undefined), botRingKids: (typeof botRingKids!=='undefined'?botRingKids:undefined),
  botRingNode: (typeof botRingNode!=='undefined'?botRingNode:undefined), botRingWhy: (typeof botRingWhy!=='undefined'?botRingWhy:undefined),
  botRingLayout: (typeof botRingLayout!=='undefined'?botRingLayout:undefined), botRingFit: (typeof botRingFit!=='undefined'?botRingFit:undefined),
  botRingSlide: (typeof botRingSlide!=='undefined'?botRingSlide:undefined), botRingOver: (typeof botRingOver!=='undefined'?botRingOver:undefined), botRingDyn: (typeof botRingDyn!=='undefined'?botRingDyn:undefined),
  get BRING_PAD(){ return (typeof BRING_PAD!=='undefined')?BRING_PAD:undefined; }, botIconPaths: (typeof botIconPaths!=='undefined'?botIconPaths:undefined), botRingSync: (typeof botRingSync!=='undefined'?botRingSync:undefined),
  botRingDo: (typeof botRingDo!=='undefined'?botRingDo:undefined), botRingActivate: (typeof botRingActivate!=='undefined'?botRingActivate:undefined),
  botRingHover: (typeof botRingHover!=='undefined'?botRingHover:undefined), botRingKey: (typeof botRingKey!=='undefined'?botRingKey:undefined),
  botRingClose: (typeof botRingClose!=='undefined'?botRingClose:undefined), botRingInitials: (typeof botRingInitials!=='undefined'?botRingInitials:undefined),
  botRingBounceTargets: (typeof botRingBounceTargets!=='undefined'?botRingBounceTargets:undefined), botRingBlockers: (typeof botRingBlockers!=='undefined'?botRingBlockers:undefined),
  botRingBleeder: (typeof botRingBleeder!=='undefined'?botRingBleeder:undefined), botRingAddMinion: (typeof botRingAddMinion!=='undefined'?botRingAddMinion:undefined),
  botLocalHuman: (typeof botLocalHuman!=='undefined'?botLocalHuman:undefined),
  rholdArmable: (typeof rholdArmable!=='undefined'?rholdArmable:undefined), rholdDown: (typeof rholdDown!=='undefined'?rholdDown:undefined), rholdMove: (typeof rholdMove!=='undefined'?rholdMove:undefined), rholdFire: (typeof rholdFire!=='undefined'?rholdFire:undefined), rholdUp: (typeof rholdUp!=='undefined'?rholdUp:undefined), rholdCM: (typeof rholdCM!=='undefined'?rholdCM:undefined), rholdReset: (typeof rholdReset!=='undefined'?rholdReset:undefined),
  get rhold(){ return (typeof rhold!=='undefined')?rhold:undefined; }, get RHOLD_MS(){ return (typeof RHOLD_MS!=='undefined')?RHOLD_MS:undefined; }, get botBoxAt(){ return (typeof _botBoxAt!=='undefined')?_botBoxAt:undefined; },
  botRingOpenAt: (typeof botRingOpenAt!=='undefined'?botRingOpenAt:undefined), botRingGear: (typeof botRingGear!=='undefined'?botRingGear:undefined), botPtrNote: (typeof botPtrNote!=='undefined'?botPtrNote:undefined), botRingAtPointerKey: (typeof botRingAtPointerKey!=='undefined'?botRingAtPointerKey:undefined), botRingAtPointerWanted: (typeof botRingAtPointerWanted!=='undefined'?botRingAtPointerWanted:undefined),
  botHubHideWhy: (typeof botHubHideWhy!=='undefined'?botHubHideWhy:undefined), botHubHideHtml: (typeof botHubHideHtml!=='undefined'?botHubHideHtml:undefined), botRingKeyBound: (typeof botRingKeyBound!=='undefined'?botRingKeyBound:undefined), tutPanelFull: (typeof tutPanelFull!=='undefined'?tutPanelFull:undefined), tutPanelFollow: (typeof tutPanelFollow!=='undefined'?tutPanelFollow:undefined), rimSync: (typeof rimSync!=='undefined'?rimSync:undefined), rimModeUI: (typeof rimModeUI!=='undefined'?rimModeUI:undefined), rimToggle: (typeof rimToggle!=='undefined'?rimToggle:undefined), tutStart: (typeof tutStart!=='undefined'?tutStart:undefined), tutFinishSection: (typeof tutFinishSection!=='undefined'?tutFinishSection:undefined), get tutPanelRun(){ return (typeof tutPanelRun!=='undefined')?tutPanelRun:undefined; }, get tutPanelBridge(){ return (typeof tutPanelBridge!=='undefined')?tutPanelBridge:undefined; },   // v2.6.188: the hub hidden by choice; the tutorial's full panel
  botRingAnswersAs: (typeof botRingAnswersAs!=='undefined'?botRingAnswersAs:undefined), botRingSeatHint: (typeof botRingSeatHint!=='undefined'?botRingSeatHint:undefined), 
  setActivePlayer: (typeof setActivePlayer!=='undefined'?setActivePlayer:undefined),
  bleedInTrack: (typeof bleedInTrack!=='undefined'?bleedInTrack:undefined), bleedOnLocal: (typeof bleedOnLocal!=='undefined'?bleedOnLocal:undefined),
  bleedBounce: (typeof bleedBounce!=='undefined'?bleedBounce:undefined), bleedPreyOf: (typeof bleedPreyOf!=='undefined'?bleedPreyOf:undefined),
  get bleedIn(){ return (typeof bleedIn!=='undefined')?bleedIn:undefined; }, set bleedIn(v){ bleedIn=v; },
  minionAct: (typeof minionAct!=='undefined'?minionAct:undefined), minionBleed: (typeof minionBleed!=='undefined'?minionBleed:undefined),
  minionBleedAdd: (typeof minionBleedAdd!=='undefined'?minionBleedAdd:undefined), minionReduce: (typeof minionReduce!=='undefined'?minionReduce:undefined),
  get _avrLastBleed(){ return (typeof _avrLastBleed!=='undefined')?_avrLastBleed:undefined; }, get _avrBleedCid(){ return (typeof _avrBleedCid!=='undefined')?_avrBleedCid:undefined; },
  botPanelSeats: (typeof botPanelSeats!=='undefined'?botPanelSeats:undefined),                    // v2.6.108: THE BOT PANEL
  botPanelRead: (typeof botPanelRead!=='undefined'?botPanelRead:undefined),
  botPanelCountdown: (typeof botPanelCountdown!=='undefined'?botPanelCountdown:undefined),
  botDebugAllowed: (typeof botDebugAllowed!=='undefined'?botDebugAllowed:undefined),
  botDebugOn: (typeof botDebugOn!=='undefined'?botDebugOn:undefined),
  get BOT_STEP_LABEL(){ return (typeof BOT_STEP_LABEL!=='undefined')?BOT_STEP_LABEL:undefined; },
  get HELPER_DEFS(){ return (typeof HELPER_DEFS!=='undefined')?HELPER_DEFS:undefined; },
  get helper(){ return (typeof helper!=='undefined')?helper:undefined; },
  cleanAddr: (typeof cleanAddr!=='undefined'?cleanAddr:undefined),                             // v2.6.54: the ws-vs-wss / :8123 rule
  dismissRoute: (typeof dismissRoute!=='undefined'?dismissRoute:undefined),                    // v2.6.56: the sticky-lobby dismissal ladder (backdrop + Escape share it)
  tutNextReady: (typeof tutNextReady!=='undefined'?tutNextReady:undefined),
  get TUT_ORDER(){ return (typeof TUT_ORDER!=='undefined')?TUT_ORDER:undefined; },
  get TUT_ADVANCED(){ return (typeof TUT_ADVANCED!=='undefined')?TUT_ADVANCED:undefined; },
  get TUT_SECTIONS(){ return (typeof TUT_SECTIONS!=='undefined')?TUT_SECTIONS:undefined; },   // v2.6.52: the chapters themselves, so a test can walk every step's target
  tutDemoLobby: (typeof tutDemoLobby!=='undefined'?tutDemoLobby:undefined),                   // v2.6.52: host vs guest demo fixture (it calls renderLobby, which sets net.isHost)
  tutDemoLobbyTeardown: (typeof tutDemoLobbyTeardown!=='undefined'?tutDemoLobbyTeardown:undefined),
  get state(){ return state; }, get net(){ return net; }, get conv(){ return conv; }, get l2pub(){ return l2pub; },
  get cardInfo(){ return (typeof cardInfo!=='undefined')?cardInfo:undefined; },
  get cardImageNames(){ return (typeof cardImageNames!=='undefined')?cardImageNames:undefined; },
  get precons(){ return (typeof precons!=='undefined')?precons:undefined; },
  get catalog(){ return (typeof catalog!=='undefined')?catalog:undefined; },
  buildCardIndex: (typeof buildCardIndex!=='undefined'?buildCardIndex:undefined), cardIsAdv: (typeof cardIsAdv!=='undefined'?cardIsAdv:undefined),   // v2.6.143: who owns a bare card name
  rollLine: (typeof rollLine!=='undefined'?rollLine:undefined), lobbyRollPush: (typeof lobbyRollPush!=='undefined'?lobbyRollPush:undefined),       // v2.6.143: the lobby's roll list
  get LOBBY_DIE(){ return (typeof LOBBY_DIE!=='undefined')?LOBBY_DIE:undefined; },
  handSeen: (typeof handSeen!=='undefined'?handSeen:undefined), setDockPin: (typeof setDockPin!=='undefined'?setDockPin:undefined), setL2Dock: (typeof setL2Dock!=='undefined'?setL2Dock:undefined),             // v2.6.143: the dock pin
  get dockPinned(){ return (typeof dockPinned!=='undefined')?dockPinned:undefined; },
  readyDropFace: (typeof readyDropFace!=='undefined'?readyDropFace:undefined),   // v2.6.144: the face a card shows when a drag lands it in ready
  zoneRefuses: (typeof zoneRefuses!=='undefined'?zoneRefuses:undefined), groupMove: (typeof groupMove!=='undefined'?groupMove:undefined),   // v2.6.145: which zones refuse which kind of card
  addSel: (typeof addSel!=='undefined'?addSel:undefined), clearSel: (typeof clearSel!=='undefined'?clearSel:undefined),
  ordinal: (typeof ordinal!=='undefined'?ordinal:undefined), tableSetupOn: (typeof tableSetupOn!=='undefined'?tableSetupOn:undefined),   // v2.6.146: the suggested table setup
  rimOn: (typeof rimOn!=='undefined'?rimOn:undefined), rimGeo: (typeof rimGeo!=='undefined'?rimGeo:undefined), tableLarge: (typeof tableLarge!=='undefined'?tableLarge:undefined), rimIsUp: (typeof rimIsUp!=='undefined'?rimIsUp:undefined), rimPinToggle: (typeof rimPinToggle!=='undefined'?rimPinToggle:undefined), tableLayoutSync: (typeof tableLayoutSync!=='undefined'?tableLayoutSync:undefined), get L4_CARD_S(){ return (typeof L4_CARD_S!=='undefined')?L4_CARD_S:undefined; }, startHotseat: (typeof startHotseat!=='undefined'?startHotseat:undefined),   // v2.6.152/153
  l4SeatSpot: (typeof l4SeatSpot!=='undefined'?l4SeatSpot:undefined), l4CryptSpots: (typeof l4CryptSpots!=='undefined'?l4CryptSpots:undefined),
  l4SetupSpots: (typeof l4SetupSpots!=='undefined'?l4SetupSpots:undefined), l4SeatGeo: (typeof l4SeatGeo!=='undefined'?l4SeatGeo:undefined),
  get L4_SEAT(){ return (typeof L4_SEAT!=='undefined')?L4_SEAT:undefined; }, pubBox: (typeof pubBox!=='undefined'?pubBox:undefined),
  get l4Globes(){ return (typeof l4Globes!=='undefined')?l4Globes:undefined; }, renderL4Globes: (typeof renderL4Globes!=='undefined'?renderL4Globes:undefined),
  mySeat: (typeof mySeat!=='undefined'?mySeat:undefined), freeBoard: (typeof freeBoard!=='undefined'?freeBoard:undefined),
  mpWatching: (typeof mpWatching!=='undefined'?mpWatching:undefined), mpLandView: (typeof mpLandView!=='undefined'?mpLandView:undefined),   // v2.6.148: arriving at a running game
  restoreFromPub: (typeof restoreFromPub!=='undefined'?restoreFromPub:undefined), schedulePush: (typeof schedulePush!=='undefined'?schedulePush:undefined),
  pushNow: (typeof pushNow!=='undefined'?pushNow:undefined), mpRelay: (typeof mpRelay!=='undefined'?mpRelay:undefined),
  freeFaceZone: (typeof freeFaceZone!=='undefined'?freeFaceZone:undefined), freeFaceSync: (typeof freeFaceSync!=='undefined'?freeFaceSync:undefined),   // v2.6.149 (K1): the face decides the zone on the free board
  freeFaceSyncAll: (typeof freeFaceSyncAll!=='undefined'?freeFaceSyncAll:undefined), freeDragKeepsZone: (typeof freeDragKeepsZone!=='undefined'?freeDragKeepsZone:undefined),
  parkWhere: (typeof parkWhere!=='undefined'?parkWhere:undefined), tap: (typeof tap!=='undefined'?tap:undefined), unlockedMinions: (typeof unlockedMinions!=='undefined'?unlockedMinions:undefined),
  readyToCanon: (typeof readyToCanon!=='undefined'?readyToCanon:undefined),
  FIGHT: (typeof stgBest!=='undefined'?{ best:stgBest, does:stgDoes, hands:stgHands, arms:stgWeapons, menu:stgFightMenu }:undefined),   // v2.6.195: what a level is for in a step of a combat, and what a combatant can strike with
  advanceTurnCounter: (typeof advanceTurnCounter!=='undefined'?advanceTurnCounter:undefined), turnLabel: (typeof turnLabel!=='undefined'?turnLabel:undefined),   // v2.6.149: the Round/Turn count
  tnAdopt: (typeof tnAdopt!=='undefined'?tnAdopt:undefined), openingXfMalus: (typeof openingXfMalus!=='undefined'?openingXfMalus:undefined),
  pinPlayed: (typeof pinPlayed!=='undefined'?pinPlayed:undefined),   // v2.6.193: pinPlayedAuto went with the old panel
  closePlayed: (typeof closePlayed!=='undefined'?closePlayed:undefined), togglePlayed: (typeof togglePlayed!=='undefined'?togglePlayed:undefined),
  avrRender: (typeof avrRender!=='undefined'?avrRender:undefined),
  pubRiders: (typeof pubRiders!=='undefined'?pubRiders:undefined), updateL4Opponents: (typeof updateL4Opponents!=='undefined'?updateL4Opponents:undefined),   // v2.6.149: riders drawn on their host
  l4GlobeEdges: (typeof l4GlobeEdges!=='undefined'?l4GlobeEdges:undefined),   // v2.6.151: the Edge on the globe
  cardFx: (typeof cardFx!=='undefined'?cardFx:undefined), imgFallbackOnce: (typeof imgFallbackOnce!=='undefined'?imgFallbackOnce:undefined),   // v2.6.158: the image fallback loop
  PLAY: (typeof playCard!=='undefined'?{ card:playCard, face:playFace, minion:playMinion, now:playNow, cands:playCands, decide:playDecide, aim:playAim, may:(typeof playOpen!=='undefined'?playOpen:undefined), best:(typeof playBest!=='undefined'?playBest:undefined), row:playRow, bill:(typeof playBill!=='undefined'?playBill:undefined), side:(typeof playSide!=='undefined'?playSide:undefined), lvlName:playLvlName, lvlText:playLvlText, says:(typeof playSays!=='undefined'?playSays:undefined), stamp:(typeof playStamp!=='undefined'?playStamp:undefined), phase:playPhase, get sheet(){ return playSheet; }, set sheet(v){ playSheet=v; }, open:()=>_ps, close:playSheetClose, pick:playSheetPick, left:handLeft, draw:replDraw, check:replCheck, soon:replSoon, seen:replSeen, give:replGive, hold:replHold, holds:replHolds, get out(){ return _replOut; } }:undefined),   // v2.6.194: one way out of the hand, and the replacement of what left it
  selectOnly: (typeof selectOnly!=='undefined'?selectOnly:undefined), activeAnchor: (typeof activeAnchor!=='undefined'?activeAnchor:undefined),   // v2.6.158: the level chooser follows the anchor
  setTarget: (typeof setTarget!=='undefined'?setTarget:undefined), setRTarget: (typeof setRTarget!=='undefined'?setRTarget:undefined), setPoolTarget: (typeof setPoolTarget!=='undefined'?setPoolTarget:undefined), playFromHand: (typeof playFromHand!=='undefined'?playFromHand:undefined), targetSuffix: (typeof targetSuffix!=='undefined'?targetSuffix:undefined), bleedTargetSuffix: (typeof bleedTargetSuffix!=='undefined'?bleedTargetSuffix:undefined), snapshot: (typeof snapshot!=='undefined'?snapshot:undefined), restoreSnap: (typeof restoreSnap!=='undefined'?restoreSnap:undefined), passNow: (typeof passNow!=='undefined'?passNow:undefined), setLocked: (typeof setLocked!=='undefined'?setLocked:undefined), activatePhase: (typeof activatePhase!=='undefined'?activatePhase:undefined),   // v2.6.175: the aim's used-flag and the game-over pass guard
  playOnActive: (typeof playOnActive!=='undefined'?playOnActive:undefined),   // v2.6.158: a master played on a vampire counts
  mateyeState: (typeof mateyeState!=='undefined'?mateyeState:undefined), mateyePaint: (typeof mateyePaint!=='undefined'?mateyePaint:undefined), mateyeSync: (typeof mateyeSync!=='undefined'?mateyeSync:undefined), mateyeSvg: (typeof mateyeSvg!=='undefined'?mateyeSvg:undefined), oppLookItems: (typeof oppLookItems!=='undefined'?oppLookItems:undefined),   // v2.6.160: the eye on another seat's mat
  hotEdgeTaken: (typeof hotEdgeTaken!=='undefined'?hotEdgeTaken:undefined), edgeTakeover: (typeof edgeTakeover!=='undefined'?edgeTakeover:undefined), edgeHandoffHotseat: (typeof edgeHandoffHotseat!=='undefined'?edgeHandoffHotseat:undefined),   // v2.6.159: the bridge relays (bot v0.6.199-201 handoffs)
  hotRevealToHuman: (typeof hotRevealToHuman!=='undefined'?hotRevealToHuman:undefined), hotLogToHuman: (typeof hotLogToHuman!=='undefined'?hotLogToHuman:undefined), mpLogTo: (typeof mpLogTo!=='undefined'?mpLogTo:undefined),
  hotRevealToBots: (typeof hotRevealToBots!=='undefined'?hotRevealToBots:undefined), hotOpenHandToBots: (typeof hotOpenHandToBots!=='undefined'?hotOpenHandToBots:undefined),
  hotFxSend: (typeof hotFxSend!=='undefined'?hotFxSend:undefined), curTargetCard: (typeof curTargetCard!=='undefined'?curTargetCard:undefined), rtTargetInfo: (typeof rtTargetInfo!=='undefined'?rtTargetInfo:undefined),   // v2.6.176: the human's card clone on the bridge; a cross-board aim's own kind
  dropCard: (typeof dropCard!=='undefined'?dropCard:undefined), playLineHtml: (typeof playLineHtml!=='undefined'?playLineHtml:undefined),   // v2.6.177: the drag path writes the menu's play line
  revealHandTo: (typeof revealHandTo!=='undefined'?revealHandTo:undefined), openHandGrant: (typeof openHandGrant!=='undefined'?openHandGrant:undefined), openHandRevoke: (typeof openHandRevoke!=='undefined'?openHandRevoke:undefined), refreshOpenHands: (typeof refreshOpenHands!=='undefined'?refreshOpenHands:undefined),
  setNameTarget: (typeof setNameTarget!=='undefined'?setNameTarget:undefined), openHandCardsFor: (typeof openHandCardsFor!=='undefined'?openHandCardsFor:undefined), canSeeOpenHand: (typeof canSeeOpenHand!=='undefined'?canSeeOpenHand:undefined), oppPoolMenuItems: (typeof oppPoolMenuItems!=='undefined'?oppPoolMenuItems:undefined),
  botDebugSync: (typeof botDebugSync!=='undefined'?botDebugSync:undefined), get BLEED_LINE(){ return (typeof BLEED_LINE!=='undefined')?BLEED_LINE:undefined; },
  setAside: (typeof setAside!=='undefined'?setAside:undefined),   // v2.6.161: the side panel's settle (a late transitionend still sends the final resize)
  switchView: (typeof switchView!=='undefined'?switchView:undefined),   // v2.6.161: a seat visit from the helicopter view stands on L2
  escapeHtml: (typeof escapeHtml!=='undefined'?escapeHtml:undefined), esc: (typeof esc!=='undefined'?esc:undefined),   // v2.6.163: the XSS test -- the escaper and every renderer that draws another player's name, clan or cards
  renderL3: (typeof renderL3!=='undefined'?renderL3:undefined), renderL2: (typeof renderL2!=='undefined'?renderL2:undefined), renderL4: (typeof renderL4!=='undefined'?renderL4:undefined),
  renderRemote: (typeof renderRemote!=='undefined'?renderRemote:undefined), renderStats: (typeof renderStats!=='undefined'?renderStats:undefined), renderLobby: (typeof renderLobby!=='undefined'?renderLobby:undefined),
  updateTurnText: (typeof updateTurnText!=='undefined'?updateTurnText:undefined), sayBubble: (typeof sayBubble!=='undefined'?sayBubble:undefined), previewRemote: (typeof previewRemote!=='undefined'?previewRemote:undefined),
  passFor: (typeof passFor!=='undefined'?passFor:undefined), hostNow: (typeof hostNow!=='undefined'?hostNow:undefined), hostPassSeat: (typeof hostPassSeat!=='undefined'?hostPassSeat:undefined), passFace: (typeof passFace!=='undefined'?passFace:undefined), phaseStripSee: (typeof phaseStripSee!=='undefined'?phaseStripSee:undefined), get toastOff(){ return toastOff; }, set toastOff(v){ toastOff=v; },   // v2.7.7
  pass: (typeof pass!=='undefined'?pass:undefined), passBlockedWhy: (typeof passBlockedWhy!=='undefined'?passBlockedWhy:undefined), setActivePlayer: (typeof setActivePlayer!=='undefined'?setActivePlayer:undefined),   // v2.6.164: group B of the review
  UX: { seen:(typeof seenList!=='undefined'?seenList:undefined), line:(typeof stgSeenLine!=='undefined'?stgSeenLine:undefined), clear:(typeof clearPlayed!=='undefined'?clearPlayed:undefined), discardMine:(typeof discardPlayedMine!=='undefined'?discardPlayedMine:undefined), discardHover:(typeof discardHover!=='undefined'?discardHover:undefined), tray:(typeof renderPlayed!=='undefined'?renderPlayed:undefined), deck:(typeof stgDeckHtml!=='undefined'?stgDeckHtml:undefined), dock:(typeof updateDockScale!=='undefined'?updateDockScale:undefined), get dockS(){ return (typeof dockS!=='undefined')?dockS:undefined; }, get pin(){ return (typeof dockPinned!=='undefined')?dockPinned:undefined; }, setPin:(typeof setDockPin!=='undefined'?setDockPin:undefined), setDock:(typeof setL2Dock!=='undefined'?setL2Dock:undefined), kbOpen:(typeof kbOpen!=='undefined'?kbOpen:undefined), kbKey:(typeof kbKey!=='undefined'?kbKey:undefined), get kb(){ return (typeof _kb!=='undefined')?_kb:undefined; }, menu:(typeof showMenu!=='undefined'?showMenu:undefined), screen:(typeof screenBox!=='undefined'?screenBox:undefined) },   // v2.6.195: the played cards of the turn, the dock on a narrow board, the keyboard's mark, where a menu stands
  collectPlayed: (typeof collectPlayed!=='undefined'?collectPlayed:undefined), snapshotPlayed: (typeof snapshotPlayed!=='undefined'?snapshotPlayed:undefined), ousted: (typeof ousted!=='undefined'?ousted:undefined),
  hotTurnTallyClear: (typeof hotTurnTallyClear!=='undefined'?hotTurnTallyClear:undefined), tallyClamp: (typeof tallyClamp!=='undefined'?tallyClamp:undefined), maybeVerdictPulse: (typeof maybeVerdictPulse!=='undefined'?maybeVerdictPulse:undefined),
  setPhase: (typeof setPhase!=='undefined'?setPhase:undefined), get _avrDirty(){ return (typeof _avrDirty!=='undefined')?_avrDirty:undefined; }, get AVR_DEFS(){ return (typeof AVR_DEFS!=='undefined')?AVR_DEFS:undefined; },
  rosterMe: (typeof rosterMe!=='undefined'?rosterMe:undefined), unoustHot: (typeof unoustHot!=='undefined'?unoustHot:undefined), hotFirstHumanTurn: (typeof hotFirstHumanTurn!=='undefined'?hotFirstHumanTurn:undefined),   // v2.6.164: the independent review's findings
  avrCanPush: (typeof avrCanPush!=='undefined'?avrCanPush:undefined), avrSendCancel: (typeof avrSendCancel!=='undefined'?avrSendCancel:undefined), get _passBusy(){ return (typeof _passBusy!=='undefined')?_passBusy:undefined; },
  mpSrvPassNow: (typeof mpSrvPassNow!=='undefined'?mpSrvPassNow:undefined), mpRejoin: (typeof mpRejoin!=='undefined'?mpRejoin:undefined), mpRetryDelay: (typeof mpRetryDelay!=='undefined'?mpRetryDelay:undefined), mpOutboxFlush: (typeof mpOutboxFlush!=='undefined'?mpOutboxFlush:undefined),   // v2.6.165: group C of the review
  drawCard: (typeof drawCard!=='undefined'?drawCard:undefined), influence: (typeof influence!=='undefined'?influence:undefined), flushSave: (typeof flushSave!=='undefined'?flushSave:undefined), saveQuotaRescue: (typeof saveQuotaRescue!=='undefined'?saveQuotaRescue:undefined),
  get saveEnabled(){ return (typeof saveEnabled!=='undefined')?saveEnabled:undefined; }, set saveEnabled(v){ saveEnabled=v; }, get saveDirty(){ return (typeof saveDirty!=='undefined')?saveDirty:undefined; }, set saveDirty(v){ saveDirty=v; },
  get _lastPubSent(){ return (typeof _lastPubSent!=='undefined')?_lastPubSent:undefined; }, set _lastPubSent(v){ _lastPubSent=v; }, get DECKS_MAX(){ return (typeof DECKS_MAX!=='undefined')?DECKS_MAX:undefined; }, mpSendBoard: (typeof mpSendBoard!=='undefined'?mpSendBoard:undefined),
  mpRetryNow: (typeof mpRetryNow!=='undefined'?mpRetryNow:undefined), mpReconnecting: (typeof mpReconnecting!=='undefined'?mpReconnecting:undefined), mpAbandonReconnect: (typeof mpAbandonReconnect!=='undefined'?mpAbandonReconnect:undefined), returnToPile: (typeof returnToPile!=='undefined'?returnToPile:undefined), shuffleZone: (typeof shuffleZone!=='undefined'?shuffleZone:undefined), burnTopLibrary: (typeof burnTopLibrary!=='undefined'?burnTopLibrary:undefined), discardTopLibrary: (typeof discardTopLibrary!=='undefined'?discardTopLibrary:undefined), flipCoin: (typeof flipCoin!=='undefined'?flipCoin:undefined), rollDie: (typeof rollDie!=='undefined'?rollDie:undefined), toggleEdge: (typeof toggleEdge!=='undefined'?toggleEdge:undefined), giveTo: (typeof giveTo!=='undefined'?giveTo:undefined), qrGiveToTarget: (typeof qrGiveToTarget!=='undefined'?qrGiveToTarget:undefined), isQuotaErr: (typeof isQuotaErr!=='undefined'?isQuotaErr:undefined), influencePaid: (typeof influencePaid!=='undefined'?influencePaid:undefined), browse: (typeof browse!=='undefined'?browse:undefined), groupShuffleIn: (typeof groupShuffleIn!=='undefined'?groupShuffleIn:undefined), openHandRosterCheck: (typeof openHandRosterCheck!=='undefined'?openHandRosterCheck:undefined),   // v2.6.165: the independent review of group C
  get pushDue(){ return (typeof pushDue!=='undefined')?pushDue:undefined; },
  ctrlOnline: (typeof ctrlOnline!=='undefined'?ctrlOnline:undefined), wireNewGame: (typeof wireNewGame!=='undefined'?wireNewGame:undefined), wireSteps: (typeof wireSteps!=='undefined'?wireSteps:undefined), wireAsk: (typeof wireAsk!=='undefined'?wireAsk:undefined), mpSend: (typeof mpSend!=='undefined'?mpSend:undefined), WIRE_Q: (typeof WIRE_Q!=='undefined'?WIRE_Q:undefined), wireTick: (typeof wireTick!=='undefined'?wireTick:undefined), wireWake: (typeof wireWake!=='undefined'?wireWake:undefined), wireBusy: (typeof wireBusy!=='undefined'?wireBusy:undefined), wireNewer: (typeof wireNewer!=='undefined'?wireNewer:undefined), pubUse: (typeof pubUse!=='undefined'?pubUse:undefined), pubUsed: (typeof pubUsed!=='undefined'?pubUsed:undefined), useFallKey: (typeof useFallKey!=='undefined'?useFallKey:undefined), stgWay: (typeof stgWay!=='undefined'?stgWay:undefined), STG_BOOKS: (typeof STG_BOOKS!=='undefined'?STG_BOOKS:undefined), STG_LISTS: (typeof STG_LISTS!=='undefined'?STG_LISTS:undefined), stgKick: (typeof stgKick!=='undefined'?stgKick:undefined), stgWayBack: (typeof stgWayBack!=='undefined'?stgWayBack:undefined), stgRetellMark: (typeof stgRetellMark!=='undefined'?stgRetellMark:undefined), get replOut(){ return typeof _replOut!=='undefined'?_replOut:undefined; }, onWay: (typeof onWay!=='undefined'?onWay:undefined), wireByHand: (typeof wireByHand!=='undefined'?wireByHand:undefined), replSoon: (typeof replSoon!=='undefined'?replSoon:undefined), phEdgeTo: (typeof phEdgeTo!=='undefined'?phEdgeTo:undefined), discardRandomHand: (typeof discardRandomHand!=='undefined'?discardRandomHand:undefined), groupShuffleIn: (typeof groupShuffleIn!=='undefined'?groupShuffleIn:undefined),   // v2.7.8: numbered messages
  recallOnline: (typeof recallOnline!=='undefined'?recallOnline:undefined), undoDraw: (typeof undoDraw!=='undefined'?undoDraw:undefined), undoCryptDraw: (typeof undoCryptDraw!=='undefined'?undoCryptDraw:undefined), undo: (typeof undo!=='undefined'?undo:undefined), hostPassSeat: (typeof hostPassSeat!=='undefined'?hostPassSeat:undefined), hostOustSeat: (typeof hostOustSeat!=='undefined'?hostOustSeat:undefined), hostSetPoolPrompt: (typeof hostSetPoolPrompt!=='undefined'?hostSetPoolPrompt:undefined), applyUndoEntry: (typeof applyUndoEntry!=='undefined'?applyUndoEntry:undefined),   // v2.6.165: the second pass of the review
  get undoStack(){ return (typeof undoStack!=='undefined')?undoStack:undefined; }, get UNDO_DRAW(){ return (typeof UNDO_DRAW!=='undefined')?UNDO_DRAW:undefined; },
  ohDiff: (typeof ohDiff!=='undefined'?ohDiff:undefined), closeOverlay: (typeof closeOverlay!=='undefined'?closeOverlay:undefined), openOverlay: (typeof openOverlay!=='undefined'?openOverlay:undefined), ohFill: (typeof ohFill!=='undefined'?ohFill:undefined), ohRefresh: (typeof ohRefresh!=='undefined'?ohRefresh:undefined), ohRevoked: (typeof ohRevoked!=='undefined'?ohRevoked:undefined), ohPin: (typeof ohPin!=='undefined'?ohPin:undefined), ohUnpin: (typeof ohUnpin!=='undefined'?ohUnpin:undefined), ohPinned: (typeof ohPinned!=='undefined'?ohPinned:undefined), ohInspectLive: (typeof ohInspectLive!=='undefined'?ohInspectLive:undefined), viewOppHand: (typeof viewOppHand!=='undefined'?viewOppHand:undefined), openHandCardsFor: (typeof openHandCardsFor!=='undefined'?openHandCardsFor:undefined), canSeeOpenHand: (typeof canSeeOpenHand!=='undefined'?canSeeOpenHand:undefined),   // v2.6.166: the live open hand
  get _ohInspect(){ return (typeof _ohInspect!=='undefined')?_ohInspect:undefined; }, get _ohPin(){ return (typeof _ohPin!=='undefined')?_ohPin:undefined; }, get browseZone(){ return (typeof browseZone!=='undefined')?browseZone:undefined; },
  adjustMaxHand: (typeof adjustMaxHand!=='undefined'?adjustMaxHand:undefined), renderHandCount: (typeof renderHandCount!=='undefined'?renderHandCount:undefined),   // v2.6.180: the hand counter's one painter
  camBlocked: (typeof camBlocked!=='undefined'?camBlocked:undefined), camWhy: (typeof camWhy!=='undefined'?camWhy:undefined), camDir: (typeof camDir!=='undefined'?camDir:undefined), camSeats: (typeof camSeats!=='undefined'?camSeats:undefined), camSeatOf: (typeof camSeatOf!=='undefined'?camSeatOf:undefined),   // v2.6.180: the camera pans
  camPan: (typeof camPan!=='undefined'?camPan:undefined), camGo: (typeof camGo!=='undefined'?camGo:undefined), jumpSeat: (typeof jumpSeat!=='undefined'?jumpSeat:undefined), stepSeat: (typeof stepSeat!=='undefined'?stepSeat:undefined), passNow: (typeof passNow!=='undefined'?passNow:undefined),
  get CAM_SWEEP_MS(){ return (typeof CAM_SWEEP_MS!=='undefined')?CAM_SWEEP_MS:undefined; }, get CAM_STEP_MS(){ return (typeof CAM_STEP_MS!=='undefined')?CAM_STEP_MS:undefined; }, get _camUpd(){ return (typeof _camUpd!=='undefined')?_camUpd:undefined; },
  updateL3Timer: (typeof updateL3Timer!=='undefined'?updateL3Timer:undefined), updateL3PanelInfo: (typeof updateL3PanelInfo!=='undefined'?updateL3PanelInfo:undefined), get l3centerOnFelt(){ return (typeof l3centerOnFelt!=='undefined')?l3centerOnFelt:undefined; },   // v2.6.181: L4's Round + clock in the Table panel
  ensureEdgeToken: (typeof ensureEdgeToken!=='undefined'?ensureEdgeToken:undefined), removeEdgeToken: (typeof removeEdgeToken!=='undefined'?removeEdgeToken:undefined), tokens: (typeof tokens!=='undefined'?tokens:undefined),
  l4EdgeSpot: (typeof l4EdgeSpot!=='undefined'?l4EdgeSpot:undefined), l4EdgeMarkHTML: (typeof l4EdgeMarkHTML!=='undefined'?l4EdgeMarkHTML:undefined), updateEdge: (typeof updateEdge!=='undefined'?updateEdge:undefined), get L4_TOKEN_S(){ return (typeof L4_TOKEN_S!=='undefined')?L4_TOKEN_S:undefined; },   // v2.6.181: the Edge mark on the globes; v2.6.182: the panel's Edge button
  updateL4GlobeHTML: (typeof updateL4GlobeHTML!=='undefined'?updateL4GlobeHTML:undefined), l4NameHTML: (typeof l4NameHTML!=='undefined'?l4NameHTML:undefined), l4GlobeTitle: (typeof l4GlobeTitle!=='undefined'?l4GlobeTitle:undefined), refreshPoolTargetMarks: (typeof refreshPoolTargetMarks!=='undefined'?refreshPoolTargetMarks:undefined),   // v2.6.183: the name's window
  TUT_SECTIONS: (typeof TUT_SECTIONS!=='undefined'?TUT_SECTIONS:undefined), toggleStats: (typeof toggleStats!=='undefined'?toggleStats:undefined), get statsOpen(){ return (typeof statsOpen!=='undefined')?statsOpen:undefined; },
  midTableBtn: (typeof midTableBtn!=='undefined'?midTableBtn:undefined), midPanStart: (typeof midPanStart!=='undefined'?midPanStart:undefined), midPanMove: (typeof midPanMove!=='undefined'?midPanMove:undefined), midPanEnd: (typeof midPanEnd!=='undefined'?midPanEnd:undefined),   // v2.6.181: the middle button pans
  get _mpan(){ return (typeof _mpan!=='undefined')?_mpan:undefined; }, get l3pan(){ return (typeof l3pan!=='undefined')?l3pan:undefined; }, set l3pan(v){ l3pan=v; }, get l3zoom(){ return (typeof l3zoom!=='undefined')?l3zoom:undefined; },
  cardWheel: (typeof cardWheel!=='undefined'?cardWheel:undefined), poolBloodMove: (typeof poolBloodMove!=='undefined'?poolBloodMove:undefined), xferWheelHeld: (typeof xferWheelHeld!=='undefined'?xferWheelHeld:undefined), xferWheelSwallow: (typeof xferWheelSwallow!=='undefined'?xferWheelSwallow:undefined), wheelStep: (typeof wheelStep!=='undefined'?wheelStep:undefined), xferWheelChip: (typeof xferWheelChip!=='undefined'?xferWheelChip:undefined), xferKey: (typeof xferKey!=='undefined'?xferKey:undefined), xferKeyTarget: (typeof xferKeyTarget!=='undefined'?xferKeyTarget:undefined),   // v2.6.191: BLOOD ON THE WHEEL
  l3ResetView: (typeof l3ResetView!=='undefined'?l3ResetView:undefined), midNow: (typeof midNow!=='undefined'?midNow:undefined), buildMouseRows: (typeof buildMouseRows!=='undefined'?buildMouseRows:undefined), bumpCounter: (typeof bumpCounter!=='undefined'?bumpCounter:undefined), singleSelectedCounter: (typeof singleSelectedCounter!=='undefined'?singleSelectedCounter:undefined),
  get XFER_LOG_MS(){ return (typeof XFER_LOG_MS!=='undefined')?XFER_LOG_MS:undefined; }, get MID_DBL_MS(){ return (typeof MID_DBL_MS!=='undefined')?MID_DBL_MS:undefined; }, get MID_DBL_PX(){ return (typeof MID_DBL_PX!=='undefined')?MID_DBL_PX:undefined; },
  get _mclick(){ return (typeof _mclick!=='undefined')?_mclick:undefined; }, set _mclick(v){ if(typeof _mclick!=='undefined') _mclick=v; },   // a test-only door: the v2.6.181 test's presses would make a double-click
  get _lastBoardHover(){ return (typeof _lastBoardHover!=='undefined')?_lastBoardHover:undefined; }, set _lastBoardHover(v){ if(typeof _lastBoardHover!=='undefined') _lastBoardHover=v; },
  set l3zoom(v){ if(typeof l3zoom!=='undefined') l3zoom=v; },
  SEC: (typeof cardRef!=='undefined'?{ cardRef, cardRefCap, renderLogArchive, mpBrowse, deal }:undefined),   // v2.6.200: what puts a card's id and a saved log on the page; the room list asked for, and a game of one's own
  tutXferKey: (typeof tutXferKey!=='undefined'?tutXferKey:undefined),   // v2.6.192: the tutorial names the move's key
  startListen: (typeof startListen!=='undefined'?startListen:undefined), captureKey: (typeof captureKey!=='undefined'?captureKey:undefined), phaseMax: (typeof phaseMax!=='undefined'?phaseMax:undefined),   // v2.6.191: a shortcut bound by hand (the steal) and the Influence helper's count
  saveMatchName: (typeof saveMatchName!=='undefined'?saveMatchName:undefined), saveMatchSend: (typeof saveMatchSend!=='undefined'?saveMatchSend:undefined), saveMatchNow: (typeof saveMatchNow!=='undefined'?saveMatchNow:undefined),   // v2.6.184: the saves dialog
  saveExistsAsk: (typeof saveExistsAsk!=='undefined'?saveExistsAsk:undefined), renderSaves: (typeof renderSaves!=='undefined'?renderSaves:undefined), openSaves: (typeof openSaves!=='undefined'?openSaves:undefined),
  srvLogsPiles: (typeof srvLogsPiles!=='undefined'?srvLogsPiles:undefined), netBrowseOpen: (typeof netBrowseOpen!=='undefined'?netBrowseOpen:undefined),   // v2.6.185: G
  get tut(){ return (typeof tut!=='undefined')?tut:undefined; }, tutVisibleInfo: (typeof tutVisibleInfo!=='undefined'?tutVisibleInfo:undefined), tutNotify: (typeof tutNotify!=='undefined'?tutNotify:undefined), tutKey: (typeof tutKey!=='undefined'?tutKey:undefined),   // v2.6.186: the tutorial catches up
  tutSeatName: (typeof tutSeatName!=='undefined'?tutSeatName:undefined), tutSeatLabel: (typeof tutSeatLabel!=='undefined'?tutSeatLabel:undefined), tutActorSeat: (typeof tutActorSeat!=='undefined'?tutActorSeat:undefined), tutReactorSeat: (typeof tutReactorSeat!=='undefined'?tutReactorSeat:undefined),
  tutStackRect: (typeof tutStackRect!=='undefined'?tutStackRect:undefined), tutDockAside: (typeof tutDockAside!=='undefined'?tutDockAside:undefined), buildDeck: (typeof buildDeck!=='undefined'?buildDeck:undefined),
  PH: (typeof phModel!=='undefined'?{ get st(){ return PHN; }, on:phoneOn, size:phoneSize, wanted:phWanted, sync:phSync, model:phModel, view:phView, board:phBoardOf, card:phCard, chip:phChip, ring:phRing, lit:()=>{ if(typeof handLit==='function') handLit(true); return phLitSet(); }, plays:phPlays, hand:phHand, idle:phIdle, phase:(typeof phPhase!=='undefined'?phPhase:typeof stgBandPhase!=='undefined'?stgBandPhase:undefined), plain:phPlain, lines:phLogLines,
         render:phRender, follow:phFollow, asked:phAsked, pick:phPickSeat, step:phStep, jump:phJump, tap:phCardTap, sheet:phSheet, close:phClose, 'do':phDo, menu:phMenu, items:phItems, label:phLabel, cardMake:phCardMake, handMake:phHandMake, stageRows:phStageRows, ownRows:phOwnRows, rc:rcItems, rim:rimOn, table:phTableSheet, turn:phTurnSheet, pool:phPoolSheet, piles:phPilesSheet, logSheet:phLogSheet, menuSheet:phMenuSheet,
         tidy:phTidy, spotsNow:phSpotsNow, camp:phCamp, spots:phRowSpots, far:phFar, edgeTo:phEdgeTo, give:phGive, attach:phAttach, say:phSay, fx:phFx, told:(typeof phTold!=='undefined'?phTold:undefined), tip:(typeof phTip!=='undefined'?phTip:undefined), news:phNews, tut:phTutAsk, big:phBig, text:phTextHtml, note:phBrowseNote, sayMenu:openSayMenu, get ps(){ return _ps; }, set ps(v){ _ps=v; },
         press:(typeof phTap!=='undefined'?phTap:undefined), twice:(typeof phTwice!=='undefined'?phTwice:undefined), stepper:phStepper, tooSoon:(typeof stgTooSoon!=='undefined'?stgTooSoon:undefined), born:(typeof stgBorn!=='undefined'?stgBorn:undefined), paint:phPaint, hid:(typeof handHid!=='undefined'?handHid:undefined), cover:handCover, logOwn:(typeof logOwn!=='undefined'?logOwn:undefined), pressAt:(typeof stgPressAt!=='undefined'?stgPressAt:undefined), lib:phLib, goBack:phGoBack, low:(typeof phLow!=='undefined'?phLow:undefined), foot:(typeof phFoot!=='undefined'?phFoot:undefined), sel:handSel, browse:phBrowseTap, over:phOver, onto:phOnto, fit:phStageFit, look:browse }:undefined)   // v2.7.4 (THE PHONE): guarded, so that an older client still loads for the destructive run
};`;
  const held = Object.assign({}, opts && opts.globals, opts && opts.session ? { sessionStorage: opts.session } : null, opts && opts.WebSocket ? { WebSocket: opts.WebSocket } : null, clock ? clockGlobals(clock) : null);   // v2.6.196: a tab's storage, a socket and a clock a test holds in its hand (test-loopback.js). Only what is given stands in front of the real one, so a test that swaps a global still reaches the client. v2.6.201: opts.globals = any other name to stand in front (a seeded Math and crypto, an ElysiumBot of its own: two pages in one process, each with its bots)
  const factory = new Function(
    'document','window','localStorage','navigator','requestAnimationFrame','cancelAnimationFrame',
    'AudioContext','webkitAudioContext','getComputedStyle','matchMedia','location','fetch','indexedDB',
    ...Object.keys(held),
    src + expose);   // v2.6.74: `fetch` is SHADOWED with a rejecting stub -- the card database is on by default now, so every boot would otherwise reach for static.krcg.org (a real 3 MB download mid-suite on a networked machine; a hang or a live-data race)
  const api = factory(
    env.documentStub, env.windowStub, env.localStorageStub, env.windowStub.navigator,
    (opts && opts.raf) || (() => 0), () => {}, env.windowStub.AudioContext, env.windowStub.webkitAudioContext,   // v2.7.2: opts.raf -- a test that counts the frames the page asks for
    e => (e && e._css) || makeStub(), env.windowStub.matchMedia, env.windowStub.location,   // v2.6.200: a test's own element may bring its computed style (_css)
    (opts && typeof opts.fetch === 'function') ? opts.fetch : (() => Promise.reject(new Error('harness: network disabled'))),   // v2.6.54: the address logic reads `location.protocol`; v2.6.74: the fetch stub; v2.6.139: opts.fetch serves chosen files (the bot loader's three JSONs)
    (opts && opts.indexedDB) || undefined,
    ...Object.values(held));   // v2.6.169: opts.indexedDB -- a fake IndexedDB, shared between two boots to test the cached copy; without it openImgDB rejects, as it always did here (no cache)
  Object.defineProperty(api, '__fire', { value: (type, e) => { (heard[type] || []).forEach(f => f(e || {})); }, enumerable: false });
  // v2.6.51: the SHARED element stub every $() lookup resolves to — including #board. Tests seed
  // api.__stubEl.classList._t to turn a view mode on (e.g. 'l4mode' for the Classic free board).
  try { Object.defineProperty(api, '__stubEl', { value: env.documentStub.getElementById(), enumerable:false }); } catch (e) {}
  try { Object.defineProperty(api, '__ls', { value: env.localStorageStub, enumerable:false }); } catch (e) {}   // v2.6.117: the localStorage stub, so a test can read what an autosave actually wrote
  try { Object.defineProperty(api, '__doc', { value: env.documentStub, enumerable:false }); } catch (e) {}
  try { Object.defineProperty(api, '__win', { value: env.windowStub, enumerable:false }); } catch (e) {}   // v2.6.161: the window stub (its writes persist), so a test can count the resize events the client dispatches   // v2.6.110: the document stub itself, so tests can inject named IDs for $()
  try { Object.defineProperty(api, '__htmlRec', { value: { start(){ HTML_REC = []; }, stop(){ const r = HTML_REC || []; HTML_REC = null; return r; } }, enumerable:false }); } catch (e) {}   // v2.6.163: the HTML recorder (see makeStub)
  return api;
}

/* ---------- load the SERVER (no port bind), return handle + room state ---------- */
function loadServer(serverPath, opts) {   // v2.6.196: opts.clock, as for loadClient; opts.files = { 'elysium-saves.json': text } is what lies in its data folder, and what it writes there comes back in the same object
  const clock = (opts && opts.clock) || null, files = (opts && opts.files) || null, base = p => String(p).split('/').pop();
  let src = fs.readFileSync(serverPath, 'utf8').replace(/^#![^\n]*\n/, '');   // strip hashbang (illegal inside new Function)
  const httpStub = { createServer: () => ({ listen(){}, on(){}, close(){} }) };
  const fsStub = {
    readFileSync: (...a) => { try { return fs.readFileSync(...a); } catch (e) { return '{}'; } },
    writeFileSync(){}, existsSync: () => false, readdirSync: () => [], mkdirSync(){}, unlinkSync(){},
    writeFile(pth, d, cb){ if (typeof cb === 'function') cb(null); },   // srv-2.6.18 H1-d: the async persistence path must succeed as a no-op under the harness
    appendFileSync() {}, appendFile(pth, d, cb){ if (typeof cb === 'function') cb(null); },   // srv-2.6.25 B-54: the error-log append, same no-op contract
    rename(a, b, cb){ if (typeof cb === 'function') cb(null); }, renameSync(){},
    statSync: () => ({ isFile: () => false, isDirectory: () => false, size: 0, mtimeMs: 0 })
  };
  if (files) Object.assign(fsStub, {
    readFileSync: p => { if (base(p) in files) return files[base(p)]; throw Object.assign(new Error('ENOENT ' + p), { code: 'ENOENT' }); }, existsSync: p => base(p) in files,
    writeFileSync: (p, d) => { files[base(p)] = String(d); }, writeFile(p, d, cb) { files[base(p)] = String(d); if (typeof cb === 'function') cb(null); },
    rename(a, b, cb) { files[base(b)] = files[base(a)]; delete files[base(a)]; if (typeof cb === 'function') cb(null); }, renameSync(a, b) { files[base(b)] = files[base(a)]; delete files[base(a)]; },
    appendFileSync: (p, d) => { files[base(p)] = (files[base(p)] || '') + d; },
    unlinkSync: p => { delete files[base(p)]; }, statSync: p => ({ mode: 0o644, isFile: () => base(p) in files, isDirectory: () => false, size: (files[base(p)] || '').length, mtimeMs: clock ? clock.now : Date.now() })
  });
  const realReq = require;
  const req = (name) => name === 'http' ? httpStub : (name === 'fs' ? fsStub : realReq(name));
  const expose = `
;return {
  handle: (typeof handle!=='undefined'?handle:undefined),
  rooms:  (typeof rooms!=='undefined'?rooms:undefined),
  GAME_HANDLERS: (typeof GAME_HANDLERS!=='undefined'?GAME_HANDLERS:undefined),
  CORE: (typeof CORE!=='undefined'?CORE:undefined), relayCore: (typeof relayCore!=='undefined'?relayCore:undefined), coreRoom: (typeof coreRoom!=='undefined'?coreRoom:undefined),   // srv-2.7.0: the relay that the bridge shares
  ipFails: (typeof ipFails!=='undefined'?ipFails:undefined),
  FAIL_MAX: (typeof FAIL_MAX!=='undefined'?FAIL_MAX:undefined),
  CFG: (typeof CFG!=='undefined'?CFG:undefined),
  deriveIp: (typeof deriveIp!=='undefined'?deriveIp:undefined),
  handleClientError: (typeof handleClientError!=='undefined'?handleClientError:undefined),   // srv-2.6.25: B-54
  errRecord: (typeof errRecord!=='undefined'?errRecord:undefined),
  errScrub: (typeof errScrub!=='undefined'?errScrub:undefined),
  errAppend: (typeof errAppend!=='undefined'?errAppend:undefined),
  handleLogFetch: (typeof handleLogFetch!=='undefined'?handleLogFetch:undefined),
  passHash: (typeof passHash!=='undefined'?passHash:undefined),
  ipLogAuth: (typeof ipLogAuth!=='undefined'?ipLogAuth:undefined),
  handleMaintenance: (typeof handleMaintenance!=='undefined'?handleMaintenance:undefined),
  maintActive: (typeof maintActive!=='undefined'?maintActive:undefined),
  maintNotice: (typeof maintNotice!=='undefined'?maintNotice:undefined),
  get _maint(){ return (typeof maint!=='undefined')?maint:undefined; },
  set _maint(v){ maint = v; },
  serverErrRecord: (typeof serverErrRecord!=='undefined'?serverErrRecord:undefined),
  ipErrs: (typeof ipErrs!=='undefined'?ipErrs:undefined),
  ERR_MAX: (typeof ERR_MAX!=='undefined'?ERR_MAX:undefined),
  ERR_BODY_MAX: (typeof ERR_BODY_MAX!=='undefined'?ERR_BODY_MAX:undefined),
  ERR_RING_MAX: (typeof ERR_RING_MAX!=='undefined'?ERR_RING_MAX:undefined),   // srv-2.6.29: B-63
  dumpRecord: (typeof dumpRecord!=='undefined'?dumpRecord:undefined),
  buildRoomList: (typeof buildRoomList!=='undefined'?buildRoomList:undefined),
  helperMode: (typeof helperMode!=='undefined'?helperMode:undefined),                          // srv-2.6.33
  hostOrRef: (typeof hostOrRef!=='undefined'?hostOrRef:undefined),                            // srv-2.6.35
  hostWatch: (typeof hostWatch!=='undefined'?hostWatch:undefined), HOST_AWAY_MS: (typeof HOST_AWAY_MS!=='undefined'?HOST_AWAY_MS:undefined), HOST_NOTE_MS: (typeof HOST_NOTE_MS!=='undefined'?HOST_NOTE_MS:undefined),   // srv-2.7.5: the role goes on
  humansLeft: (typeof humansLeft!=='undefined'?humansLeft:undefined),                         // srv-2.6.36: CLOSE TABLE -- the bot/human census and the teardown
  closeRoomNow: (typeof closeRoomNow!=='undefined'?closeRoomNow:undefined),
  conns: (typeof conns!=='undefined'?conns:undefined), LOBBY_CONNS: (typeof LOBBY_CONNS!=='undefined'?LOBBY_CONNS:undefined),   // v2.6.196: the loopback table's sockets are connections of the server's own list, or a takeover finds nobody
  connClosed: (typeof connClosed!=='undefined'?connClosed:undefined), drop: (typeof dropPlayer!=='undefined'?(c)=>dropPlayer(c, false):undefined),                // a DISCONNECT (forGood=false), as the socket-close path calls it
  BOT_ROOM_GRACE_MS: (typeof BOT_ROOM_GRACE_MS!=='undefined'?BOT_ROOM_GRACE_MS:undefined),
  strikes: (typeof strikes!=='undefined'?strikes:undefined),
  saves: (typeof saves!=='undefined'?saves:undefined), snapshot: (typeof snapshot!=='undefined'?snapshot:undefined), persistSaves: (typeof persistSaves!=='undefined'?persistSaves:undefined),   // srv-2.7.6: a clean stop, for test-loopback.js
  buildSave: (typeof buildSave!=='undefined'?buildSave:undefined),
  sweepSaves: (typeof sweepSaves!=='undefined'?sweepSaves:undefined), errSweep: (typeof errSweep!=='undefined'?errSweep:undefined),   // srv-2.6.58
  GAME_HANDLERS_saveMatch: (typeof GAME_HANDLERS!=='undefined'?GAME_HANDLERS.saveMatch:undefined),
  MAX_WATCHERS: (typeof MAX_WATCHERS!=='undefined'?MAX_WATCHERS:undefined),
  SAVES_PER_GROUP: (typeof SAVES_PER_GROUP!=='undefined'?SAVES_PER_GROUP:undefined),
  SAVE_TTL_MS: (typeof SAVE_TTL_MS!=='undefined'?SAVE_TTL_MS:undefined),
  MAX_CONN_TOTAL: (typeof MAX_CONN_TOTAL!=='undefined'?MAX_CONN_TOTAL:undefined),
  originOk: (typeof originOk!=='undefined'?originOk:undefined),
  RESERVED_POPULATED: (typeof RESERVED_POPULATED!=='undefined'?RESERVED_POPULATED:undefined),
  MAX_ROOMS: (typeof MAX_ROOMS!=='undefined'?MAX_ROOMS:undefined),
  botcfgMerge: (typeof botcfgMerge!=='undefined'?botcfgMerge:undefined),                       // srv-2.6.43: the bot tempo's merge rule (the twin test drives it beside the client's and the bridge's)
  joinReply: (typeof joinReply!=='undefined'?joinReply:undefined),                             // srv-2.6.43: the late-joiner replay
  EVENTS: (typeof EVENTS!=='undefined'?EVENTS:undefined), FACTS: (typeof FACTS!=='undefined'?FACTS:undefined), edgeSeat: (typeof edgeSeat!=='undefined'?edgeSeat:undefined), shownOf: (typeof shownOf!=='undefined'?shownOf:undefined), turnsOf: (typeof turnsOf!=='undefined'?turnsOf:undefined), goodsOf: (typeof goodsOf!=='undefined'?goodsOf:undefined), journalPut: (typeof journalPut!=='undefined'?journalPut:undefined), J_LIGHT: (typeof J_LIGHT!=='undefined'?J_LIGHT:undefined), J_NONE: (typeof J_NONE!=='undefined'?J_NONE:undefined), wireNewGame: (typeof wireNewGame!=='undefined'?wireNewGame:undefined), watchReply: (typeof watchReply!=='undefined'?watchReply:undefined),   // srv-2.7.6: what is numbered and kept, and the journal
  roomSnap: (typeof roomSnap!=='undefined'?roomSnap:undefined),                                // srv-2.6.43: the snapshot record, both directions
  roomUnsnap: (typeof roomUnsnap!=='undefined'?roomUnsnap:undefined),
  BOT_STATICS: (typeof BOT_STATICS!=='undefined'?BOT_STATICS:undefined),
  wsAttach: (typeof wsAttach!=='undefined'?wsAttach:undefined), connRateOk: (typeof connRateOk!=='undefined'?connRateOk:undefined),   // srv-2.6.47: the frame limits and the shared rate bucket
  MAX_FRAGS: (typeof MAX_FRAGS!=='undefined'?MAX_FRAGS:undefined), MAX_CTRL: (typeof MAX_CTRL!=='undefined'?MAX_CTRL:undefined), RATE_N: (typeof RATE_N!=='undefined'?RATE_N:undefined),
  cleanName: (typeof cleanName!=='undefined'?cleanName:undefined), cleanCard: (typeof cleanCard!=='undefined'?cleanCard:undefined), cleanSym: (typeof cleanSym!=='undefined'?cleanSym:undefined),
  sanitizePub: (typeof sanitizePub!=='undefined'?sanitizePub:undefined), ERR_WIN: (typeof ERR_WIN!=='undefined'?ERR_WIN:undefined),
  saveUnsnap: (typeof saveUnsnap!=='undefined'?saveUnsnap:undefined), fxCard: (typeof fxCard!=='undefined'?fxCard:undefined), adminLocked: (typeof adminLocked!=='undefined'?adminLocked:undefined),   // srv-2.6.47: the independent review's three
  passUpgrade: (typeof passUpgrade!=='undefined'?passUpgrade:undefined), passSaltIn: (typeof passSaltIn!=='undefined'?passSaltIn:undefined),   // srv-2.6.50: THE WATCHED DOOR -- the slow password hash
  passMatch: (typeof passMatch!=='undefined'?passMatch:undefined), passKey: (typeof passKey!=='undefined'?passKey:undefined), sha256hex: (typeof sha256hex!=='undefined'?sha256hex:undefined),
  PASS_RE: (typeof PASS_RE!=='undefined'?PASS_RE:undefined), PASS_OK: (typeof PASS_OK!=='undefined'?PASS_OK:undefined), PASS_OK_MAX: (typeof PASS_OK_MAX!=='undefined'?PASS_OK_MAX:undefined),
  HASH: (typeof HASH!=='undefined'?HASH:undefined), HASH_LINE: (typeof HASH_LINE!=='undefined'?HASH_LINE:undefined), PASS_KNOWN: (typeof PASS_KNOWN!=='undefined'?PASS_KNOWN:undefined),   // srv-2.6.60: the slow hash takes turns
  passTry: (typeof passTry!=='undefined'?passTry:undefined), passKnow: (typeof passKnow!=='undefined'?passKnow:undefined),
  passBootDone: (typeof passBootDone!=='undefined'?passBootDone:undefined), get _passSalt(){ return (typeof passSaltHex!=='undefined')?passSaltHex:undefined; },
  cspScriptHashes: (typeof cspScriptHashes!=='undefined'?cspScriptHashes:undefined), cspPolicy: (typeof cspPolicy!=='undefined'?cspPolicy:undefined),   // srv-2.6.50: the page's report-only policy
  sharePage: (typeof sharePage!=='undefined'?sharePage:undefined), SHARE_JPG: (typeof SHARE_JPG!=='undefined'?SHARE_JPG:undefined),   // srv-2.6.60: the picture of a shared link
  pageHeaders: (typeof pageHeaders!=='undefined'?pageHeaders:undefined), IMG_CSP: (typeof IMG_CSP!=='undefined'?IMG_CSP:undefined),
  saveGroupOk: (typeof saveGroupOk!=='undefined'?saveGroupOk:undefined), saveList: (typeof saveList!=='undefined'?saveList:undefined), SAVE_NEEDS_PASS: (typeof SAVE_NEEDS_PASS!=='undefined'?SAVE_NEEDS_PASS:undefined),   // srv-2.6.52: THE SAVES HOLD
  scheduleSnapshot: (typeof scheduleSnapshot!=='undefined'?scheduleSnapshot:undefined), snapAfter: (typeof snapAfter!=='undefined'?snapAfter:undefined), seatBoards: (typeof seatBoards!=='undefined'?seatBoards:undefined),
  SNAP_FAST_MS: (typeof SNAP_FAST_MS!=='undefined'?SNAP_FAST_MS:undefined), SNAP_SLOW_MS: (typeof SNAP_SLOW_MS!=='undefined'?SNAP_SLOW_MS:undefined), SNAP_SKIP: (typeof SNAP_SKIP!=='undefined'?SNAP_SKIP:undefined),
  pileSorted: (typeof pileSorted!=='undefined'?pileSorted:undefined), pileAnnounce: (typeof pileAnnounce!=='undefined'?pileAnnounce:undefined),   // srv-2.6.53: G
  get _snapAt(){ return (typeof snapAt!=='undefined')?snapAt:undefined; }, get _snapN(){ return (typeof snapN!=='undefined')?snapN:undefined; }, get _snapPending(){ return (typeof snapT!=='undefined')?!!snapT:undefined; },
  _snapCancel: (typeof snapT!=='undefined') ? function(){ if(snapT){ clearTimeout(snapT); snapT=null; snapAt=0; } } : undefined   // test-only: a clean start for the scheduler's next check (defined in the server's scope; the server has no such door)
};`;
  const held = clock ? clockGlobals(clock) : {}, factory = new Function('require', 'module', 'exports', '__dirname', '__filename', ...Object.keys(held), src + expose);
  const mod = { exports: {} }, api = factory(req, mod, mod.exports, '/tmp', '/tmp/elysium-server.js', ...Object.values(held));
  if (api.HASH) { if (clock) api.HASH.min = api.HASH.max = 40; else api.HASH.max = 0; }   // srv-2.6.60: without a clock of its own a test cannot let the time between two slow password hashes pass, so there is none; with one it is always the same: it is as long as the hash took, in real time, and a machine that is busy would move the clock that a test holds in its hand
  return api;
}

module.exports = { loadClient, loadServer, makeStub, makeEnv, makeClock, makeStorage };
