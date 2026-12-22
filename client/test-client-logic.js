#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — client pure-logic test suite (Phase 0)
   Loads the REAL client functions via the shared harness and
   exercises them, so these tests guard the upcoming refactor.
   No DOM, no network, no rendering is asserted.

   Run:  node test-client-logic.js [path/to/elysium-vtes-bord.html]
   (the DOM stub + loader live in elysium-test-harness.js)
   ============================================================ */
const path = require('path');
const { loadClient } = require('./elysium-test-harness');

const CLIENT = process.argv[2] || path.resolve(__dirname, 'elysium-vtes-bord.html');
let API;
try { API = loadClient(CLIENT); }
catch (e) { console.error('FATAL: could not load the client under the harness:\n' + (e.stack || e.message)); process.exit(2); }

/* ---------- tiny test framework ---------- */
let pass = 0, fail = 0; const failed = [];
function test(name, fn){ try { fn(); pass++; console.log('  \u2713 ' + name); }
  catch (e){ fail++; failed.push(name); console.log('  \u2717 ' + name + '\n       ' + (e.message || e)); } }
function assert(c, msg){ if (!c) throw new Error(msg || 'assertion failed'); }
function eq(a, b, msg){ if (a !== b) throw new Error((msg || 'not equal') + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function approx(a, b, eps){ if (Math.abs(a - b) > (eps || 1e-9)) throw new Error('not approx (got ' + a + ', want ' + b + ')'); }
const asyncTests = []; function testA(name, fn){ asyncTests.push([name, fn]); }   // v2.6.59 (HB2b): async sections queue here and run AFTER the sync battery
const HAVE_BOT = require('fs').existsSync(require('path').join(__dirname, 'elysium-bot.js'));
let skipped = 0;
function testB(name, fn){   // 9 Sep 2026 (the project split): tests that need elysium-bot.js beside the suite. The bot is developed in the Elysium Bots project and consumed here as a RELEASE -- without the file these skip loudly instead of failing; a session that touches hotBridge uploads the released bot to run them.
  if (HAVE_BOT) return testA(name, fn);
  asyncTests.push([name, async () => { const e = new Error('SKIP -- needs elysium-bot.js beside the suite (the bot lives in the Elysium Bots project; upload the released bot to run this)'); e.skip = true; throw e; }]);
}

/* helper: build a small known board */
function buildBoard(){
  API.clearTable({});
  const s = API.state;
  s.pool = 17; s.edge = false; s.phase = -1; s.deckName = 'Test Deck';
  const v = API.makeCard('Test Vampire', 'crypt'); API.move(v, 'ready', { x: 120, y: 60, faceDown: false }); v.locked = true; v.blood = 2;
  const act = API.makeCard('Test Action', 'lib'); API.move(act, 'hand', {});
  const unc = API.makeCard('Hidden One', 'crypt'); API.move(unc, 'uncontrolled', { x: 30, y: 20, faceDown: true });
  return { v, act, unc };
}

console.log('\nElysium - client logic tests\n');

/* === 1. pubXform / pubInv are exact inverses (the L3 coordinate contract) === */
test('pubXform/pubInv round-trip to identity under a transformed l2pub', () => {
  const L = API.l2pub;
  L.on = true; L.s = 2.35; L.ox = 150; L.oy = 80; L.bx = 12; L.by = 12;
  for (const [x, y] of [[0,0],[12,12],[500,300],[-40,1004],[1003.5, 615.25]]) {
    const f = API.pubXform(x, y);
    const b = API.pubInv(f.x, f.y);
    approx(b.x, x, 1e-6); approx(b.y, y, 1e-6);
  }
});
test('pubXform is a passthrough when l2pub.on is false', () => {
  const L = API.l2pub; L.on = false;
  const f = API.pubXform(123, 456); eq(f.x, 123); eq(f.y, 456);
  const b = API.pubInv(123, 456);   eq(b.x, 123); eq(b.y, 456);
});

/* === 2. serializeGame -> restoreGame is a faithful round-trip (save = wire format) === */
test('serialize -> restore -> serialize is idempotent (excluding the timestamp)', () => {
  buildBoard();
  const blob1 = API.serializeGame();
  const ok = API.restoreGame(blob1, { silent: true });
  assert(ok !== false, 'restoreGame rejected a blob it had just produced');
  const blob2 = API.serializeGame();
  const a = JSON.parse(blob1), b = JSON.parse(blob2);
  delete a.t; delete b.t;                              // t is Date.now() - volatile by design
  eq(JSON.stringify(a), JSON.stringify(b), 'round-trip changed the board');
});
test('restore preserves pool, zones and per-card fields', () => {
  buildBoard();
  const blob = API.serializeGame();
  API.restoreGame(blob, { silent: true });
  const s = API.state;
  eq(s.pool, 17, 'pool not preserved');
  eq(s.zones.ready.length, 1, 'ready count'); eq(s.zones.hand.length, 1, 'hand count'); eq(s.zones.uncontrolled.length, 1, 'uncontrolled count');
  const v = s.cards.get(s.zones.ready[0]);
  eq(v.name, 'Test Vampire', 'card name'); eq(v.locked, true, 'locked'); eq(v.blood, 2, 'blood');
  eq(s.cards.get(s.zones.uncontrolled[0]).faceDown, true, 'face-down preserved');
});

/* === restore keepLog: a hotseat swap shares the turn-history; a fresh load adopts the blob's === */
test('restoreGame keepLog keeps the SHARED turn-history (hotseat); a normal load adopts the blob history', () => {
  buildBoard();
  API.state.turnLogs = [{ turn: 1, lines: ['seat-1 turn-1 line'] }];                 // a shared table history exists
  const seatBlob = JSON.parse(API.serializeGame()); seatBlob.turnLogs = [];           // another seat's blob carries an EMPTY history
  const otherSeatJson = JSON.stringify(seatBlob);
  API.restoreGame(otherSeatJson, { keepLog: true, silent: true });                    // hotseat swap must NOT clobber the shared history
  eq(API.state.turnLogs.length, 1, 'keepLog must keep the shared turn-history across a seat swap');
  API.restoreGame(otherSeatJson, { silent: true });                                   // a fresh (non-hotseat) load adopts the blob's history
  eq(API.state.turnLogs.length, 0, 'without keepLog the blob history loads');
});

/* === 3. buildPub never leaks the hand; exposes the public board (the secrecy contract) === */
test('buildPub omits the hand, includes public zones, reports the hand COUNT only', () => {
  buildBoard();
  const pub = API.buildPub();
  assert(Array.isArray(pub.cards), 'pub.cards missing');
  assert(pub.cards.every(c => c.zone !== 'hand'), 'a HAND card leaked into pub.cards');
  assert(pub.cards.every(c => c.zone !== 'library' && c.zone !== 'crypt'), 'a hidden pile leaked into pub.cards');
  assert(pub.cards.some(c => c.zone === 'ready' && c.name === 'Test Vampire'), 'ready card missing from pub');
  eq(pub.counts.hand, 1, 'hand count'); eq(pub.pool, 17, 'pool'); eq(pub.bw, 1004, 'canonical width'); eq(pub.bh, 616, 'canonical height');
});

/* === 4. restoreGame is defensive (validates before mutating) === */
test('restoreGame rejects garbage without throwing', () => {
  eq(API.restoreGame('{}', { silent: true }), false, 'empty object should be rejected');
  eq(API.restoreGame('not json', { silent: true }), false, 'non-JSON should be rejected');
  eq(API.restoreGame('{"cards":[],"zones":{}}', { silent: true }) !== false, true, 'a minimal valid shell should load');
});

/* === 5. baseView contract (v1.99.27: always Normal/L2) === */
test('baseView() returns the L2 home view', () => { eq(API.baseView(), 'l2'); });

/* === 6. debug ring buffer captures a tagged trace and dumps it === */
test('dbg() records a capped trace that elysiumDbg() returns', () => {
  if (!API.dbg || !API.elysiumDbg) throw new Error('dbg infrastructure missing (unpatched client?)');
  const log = console.log, warn = console.warn; console.log = console.warn = () => {};   // silence the dump
  let before, buf;
  try {
    before = API.elysiumDbg().length;
    API.dbg('unit-test', new Error('boom-42'));
    buf = API.elysiumDbg();
  } finally { console.log = log; console.warn = warn; }
  eq(buf.length, before + 1, 'ring buffer should grow by exactly one');
  const last = buf[buf.length - 1];
  eq(last.tag, 'unit-test', 'tag not recorded');
  assert(/boom-42/.test(last.msg), 'message not captured: ' + last.msg);
});

/* === 7. mpOnMsg dispatch table is complete (the Phase 1 handler-map) === */
test('MP_HANDLERS is a complete table of function handlers, one per message type', () => {
  if (!API.MP_HANDLERS) throw new Error('MP_HANDLERS not exposed (unpatched client?)');
  const keys = Object.keys(API.MP_HANDLERS);
  eq(keys.length, 49, 'expected 49 message handlers');   // 46 -> 47 at v2.6.16: +tally (shared Block/Vote/Combat resolver counters); 47 -> 48 at v2.6.105: +closed; 48 -> 49 at v2.6.139: +botcfg (the table's bot tempo)
  assert(keys.every(k => typeof API.MP_HANDLERS[k] === 'function'), 'every handler must be a function');
  for (const t of ['joined','board','roster','edgePass','edgeTake','tool','fx','turn','recalled','ctrl','tally','botcfg']) assert(keys.includes(t), 'missing handler: ' + t);
});

/* === 8. mpOnMsg routes by type and is defensive about unknown / malformed input === */
test('mpOnMsg routes a known type to its handler (muted, bounty)', () => {
  if (!API.mpOnMsg) throw new Error('mpOnMsg not exposed');
  API.net.muted = false;
  API.mpOnMsg(JSON.stringify({ t: 'muted', on: true }));
  eq(API.net.muted, true, "'muted' did not route to net.muted");
  API.state.pool = 10;
  API.mpOnMsg(JSON.stringify({ t: 'bounty', from: 'Prey' }));
  eq(API.state.pool, 16, "'bounty' did not add +6 pool");
});
test('mpOnMsg ignores unknown / malformed input without throwing (else-less chain)', () => {
  API.net.muted = false; API.state.pool = 7;
  API.mpOnMsg(JSON.stringify({ t: '__no_such_verb__' }));   // unknown -> no-op
  eq(API.net.muted, false, 'unknown type changed net.muted'); eq(API.state.pool, 7, 'unknown type changed pool');
  API.mpOnMsg('not json');                                  // parse failure -> swallowed, no throw
});

/* ============================================================
   state-contract depth (Phase 2 step 3) — the net the relocation
   pass needs: the single-zone invariant, attachment fidelity,
   id/position survival, and buildPub purity. These pin behaviours a
   function-reordering could silently break.
   ============================================================ */

/* === move keeps a card in exactly one zone (the membership invariant) === */
test('move removes a card from its old zone and adds it to the new one (single-zone invariant)', () => {
  API.clearTable({});
  const c = API.makeCard('Mover', 'crypt'); API.move(c, 'ready', { x: 10, y: 10 });
  eq(API.state.zones.ready.includes(c.id), true, 'not in ready after move'); eq(c.zone, 'ready', 'card.zone not set');
  API.move(c, 'torpor', {});
  eq(API.state.zones.ready.includes(c.id), false, 'still in ready after moving out');
  eq(API.state.zones.torpor.includes(c.id), true, 'not in torpor after move'); eq(c.zone, 'torpor', 'card.zone not torpor');
  const hits = Object.keys(API.state.zones).filter(z => API.state.zones[z].includes(c.id));
  eq(hits.length, 1, 'card present in multiple zones: ' + hits.join(','));
});

/* === an attachment (host.attached + child.host) survives serialize -> restore === */
test('attachments round-trip through serialize/restore', () => {
  if (!API.attach) throw new Error('attach not exposed (harness needs updating)');
  API.clearTable({});
  const host = API.makeCard('Host Vampire', 'crypt'); API.move(host, 'ready', { x: 50, y: 50 });
  const kid  = API.makeCard('Equipment', 'lib');      API.move(kid, 'ready', { x: 60, y: 60 });
  API.attach(kid, host);
  eq(host.attached.includes(kid.id), true, 'attach did not record the child on the host');
  eq(kid.host, host.id, 'attach did not back-reference the host on the child');
  API.restoreGame(API.serializeGame(), { silent: true });
  const rHost = API.state.cards.get(host.id), rKid = API.state.cards.get(kid.id);
  assert(rHost && rKid, 'a card was lost in the round-trip');
  eq(rHost.attached.includes(kid.id), true, 'host.attached lost in round-trip');
  eq(rKid.host, host.id, 'child.host lost in round-trip');
});

/* === card ids and x/y positions survive serialize -> restore === */
test('card ids and x/y positions survive the round-trip', () => {
  API.clearTable({});
  const c = API.makeCard('Placed', 'crypt'); API.move(c, 'ready', { x: 123, y: 77 });
  const id = c.id;
  API.restoreGame(API.serializeGame(), { silent: true });
  const r = API.state.cards.get(id);
  assert(r, 'card id ' + id + ' did not survive restore');
  eq(r.x, 123, 'x not preserved'); eq(r.y, 77, 'y not preserved');
});

/* === buildPub is pure: stable across calls and never mutates state === */
test('buildPub is stable across calls and does not mutate the board', () => {
  buildBoard();
  const zonesBefore = JSON.stringify(Object.keys(API.state.zones).map(z => API.state.zones[z].length));
  const a = JSON.stringify(API.buildPub());
  const b = JSON.stringify(API.buildPub());
  eq(a, b, 'buildPub produced different output on a second call (not pure)');
  const zonesAfter = JSON.stringify(Object.keys(API.state.zones).map(z => API.state.zones[z].length));
  eq(zonesAfter, zonesBefore, 'buildPub mutated the zones');
});

/* === KRCG v3/v5 dual-format card-data parser (v2.5.87) ===
   Self-contained fixtures trimmed from two REAL v4 API responses (GET /card/Bonding,
   GET /card/Gratiano, 4 July 2026) — not dependent on the uploaded originals, which
   won't persist. Exercises processCardData()/buildPrecons() against a v5 library
   card, a v5 crypt card (with a disambiguating suffix), and a legacy v3 card, all
   loaded together, so the format-detection branch and the v3 regression path are
   both proven in the same pass. */
if (!API.processCardData) throw new Error('processCardData not exposed (harness needs updating)');

const V5_LIB = {
  id: 100236, printed_name: 'Bonding', suffix: '', kind: 'Library',
  name_variants: [ { type: 'Lexicographical', name: 'Bonding' } ],
  prints: [
    { set: { id: 300006, code: 'SW' }, occurrences: [ { type: 'Precon', bundle: 'PL', copies: 1, date: null } ] },
    { set: { id: 300033, code: 'V5' }, occurrences: [
        { type: 'Precon', bundle: 'PM', copies: 4, date: null },
        { type: 'Precon', bundle: 'PTr', copies: 6, date: null } ] }
  ],
  types: ['Action Modifier'], text: 'Only usable during a bleed action.\n[dom] +1 bleed (limited).',
  cost: null, clan_requirement: [], path_requirement: [],
  discipline_requirement: { type: 'Mono', disciplines: ['dom'] }
};
const V5_CRYPT = {
  id: 200534, printed_name: 'Gratiano', suffix: 'G2', kind: 'Crypt',
  name_variants: [ { type: 'Lexicographical', name: 'Gratiano' }, { type: 'Lexicographical', name: 'Gratiano (G2)' } ],
  prints: [ { set: { id: 300006, code: 'SW' }, occurrences: [
      { type: 'Rarity', frequency: 'U', copies: 0, date: null },
      { type: 'Precon', bundle: 'PL', copies: 1, date: null } ] } ],
  types: ['Vampire'], text: 'Sabbat priscus: Gratiano gets +1 ballot. +1 bleed.',
  clan: 'Lasombra', path: '', capacity: 8, disciplines: ['obf', 'pot', 'DOM', 'OBT']
};
const V3_CARD = {
  id: 999001, name: 'Test Elder', _name: 'Test Elder', printed_name: 'Test Elder',
  types: ['Vampire'], card_text: 'Sabbat elder. +1 bleed.',
  capacity: 9, disciplines: ['obf', 'oblivion', 'DOM'], clans: ['Lasombra'],
  sets: { 'Fifth Edition': [ { precon: 'Lasombra', copies: 4, release_date: '2015-01-01' } ],
          'Jyhad': [ { rarity: 'Rare', release_date: '1994-08-16' } ] }
};
API.processCardData([V5_LIB, V5_CRYPT, V3_CARD], 'test-fixture');

test('v5 library card (Bonding): text/types/discipline_requirement mapped, no clan requirement, capacity null, cost degrades to blank', () => {
  const b = API.cardInfo.get(API.norm('Bonding'));
  assert(b, 'Bonding not found in cardInfo');
  eq(b.text, 'Only usable during a bleed action.\n[dom] +1 bleed (limited).', 'text');
  eq(b.types, 'Action Modifier', 'types');
  eq(b.disc, 'dom', 'discipline_requirement.disciplines not folded into disc');
  eq(b.clansArr.length, 0, 'clan_requirement:[] should give an empty clansArr');
  eq(b.cap, null, 'library card must not get a capacity');
  eq(b.pool, '', 'cost:null must not fabricate a pool cost'); eq(b.blood, '', 'cost:null must not fabricate a blood cost');
});

test('v5 crypt card (Gratiano): clan/capacity/disciplines/path mapped, sect derived by regex, found by BOTH bare and suffixed name_variant', () => {
  const g = API.cardInfo.get(API.norm('Gratiano'));
  const g2 = API.cardInfo.get(API.norm('Gratiano (G2)'));
  assert(g, 'Gratiano not found by bare printed_name'); assert(g2, 'Gratiano (G2) not found by its own name_variant');
  eq(g.clansArr.length, 1, 'clan should give a single-entry clansArr'); eq(g.clansArr[0], 'Lasombra', 'clan value');
  eq(g.cap, 8, 'capacity');
  eq(g.disc, 'obf pot DOM OBT', 'disciplines join, incl. superior trigrams');
  eq(g.path, null, 'empty-string path must normalize to null, same as v3\'s falsy case');
  eq(g.sect, 'Sabbat', 'sect must be derived from text (v5 has no sect field at all)');
});

test('v3 legacy card still parses unchanged (regression guard against the v5 branch)', () => {
  const t = API.cardInfo.get(API.norm('Test Elder'));
  assert(t, 'v3 card not found'); eq(t.text, 'Sabbat elder. +1 bleed.', 'card_text');
  eq(t.disc, 'obf oblivion DOM', 'v3 dual trigram/fullname discipline join');
  eq(t.clansArr.length, 1, 'v3 clans array'); eq(t.clansArr[0], 'Lasombra', 'v3 clan value');
});

test('image name registration: v5 suffix baked into the key (matches the real print filename), v3 uses .name, both present after one load', () => {
  assert(API.cardImageNames.has('gratianog2'), 'Gratiano (G2) image key should be "gratianog2" (matches static.krcg.org/card/set/.../gratianog2.jpg)');
  assert(API.cardImageNames.has('bonding'), 'Bonding image key should be plain "bonding"');
  assert(API.cardImageNames.has('testelder'), 'v3 Test Elder image key should come from .name');
});

test('norm spells the letters NFD cannot split the way KRCG does (v2.6.167: Przemysław, War Beast showed blank)', () => {
  const N = API.norm;
  // the image file names static.krcg.org actually serves (api.krcg.org, 19 Oct 2026)
  eq(N('Przemysław, War Beast' + 'G6'), 'przemyslawwarbeastg6', 'ł -> l');
  eq(N('Bolesław Gutowski' + 'G6'), 'boleslawgutowskig6', 'ł -> l');
  eq(N('Clara Hjortshøj' + 'G6'), 'clarahjortshojg6', 'ø -> o');
  eq(N('Sacré-Cœur Cathedral, France'), 'sacrecoeurcathedralfrance', 'œ -> oe, é still drops its accent');
  eq(N('ŁØŒÆßĐðÞı'), 'looeaessddthi', 'the capitals and the rest of the set');
  eq(N('Æternal Đaþ'), 'aeternaldath');
  eq(N('Gratiano (G2)'), 'gratianog2', 'plain names are unchanged');
  eq(N('Pentex\u2122 Subversion'), 'pentextmsubversion', 'the trademark rule still runs');
  // a v5 card with the letter: the image key and the database key, and a deck that types it in plain letters
  const ix = API.buildCardIndex([{ id: 201537, printed_name: 'Przemysław, War Beast', suffix: 'G6', kind: 'Crypt',
    name_variants: [{ type: 'Lexicographical', name: 'Przemysław, War Beast (G6)' }], types: ['Vampire'], text: 'Sabbat.', clan: 'Tzimisce', path: '', capacity: 9, disciplines: [] }]);
  assert(ix.imgNames.has('przemyslawwarbeastg6'), 'the image key is the file KRCG serves');
  assert(ix.map.has(N('Przemyslaw, War Beast (G6)')), 'a deck typed in plain letters finds the card');
  assert(ix.map.has(N('Przemysław, War Beast (G6)')), 'and so does the printed spelling');
});

test('buildPrecons: v5 prints[] and v3 sets{} both build correct precon entries + v5/legacy catalog split, in the same load (v2.6.168: the v5 codes resolve to KRCG\'s names)', () => {
  const swpl = API.precons.get('Sabbat War :: Lasombra');
  assert(swpl, 'v5 precon "Sabbat War :: Lasombra" (SW + PL) not built from Gratiano\'s Sabbat-War/PL occurrence');
  eq(swpl.crypt.get('Gratiano (G2)'), 1, 'SW::PL crypt count for Gratiano (G2)');
  assert(API.catalog.legacy.some(e => e.name === 'Gratiano (G2)'), 'SW is not a v5-era code -> should classify legacy');
  const v5pm = API.precons.get('Fifth Edition :: Malkavian');
  assert(v5pm, 'v5 precon "Fifth Edition :: Malkavian" (V5 + PM) not built from Bonding\'s Fifth-Edition/PM occurrence');
  eq(v5pm.library.get('Bonding'), 4, 'V5::PM library count for Bonding');
  assert(API.catalog.v5.some(e => e.name === 'Bonding'), 'V5 code should classify v5-era');
  const v3prec = API.precons.get('Fifth Edition :: Lasombra');
  assert(v3prec, 'v3 legacy precon path (card.sets) must still build');
  eq(v3prec.crypt.get('Test Elder'), 4, 'v3 Fifth Edition :: Lasombra crypt count');
  assert(API.catalog.v5.some(e => e.name === 'Test Elder'), 'v3 "Fifth Edition" set name should still classify v5-era via isV5Set()');
});

/* === parseDeck: 'NxName' with no space, and headerless plain-list imports (v2.5.89) ===
   Real-world trigger: a tournament software export (KRCG's 'text/jol' style) writes crypt then a
   blank line then library, no 'Crypt'/'Library' labels at all, and no space between the count and
   the 'x' ("3xAmavi"). Both were silently broken before this version -- see elysium-learnings.md
   for the exact before/after. */
if (!API.parseDeck) throw new Error('parseDeck not exposed (harness needs updating)');

test('parseDeck: "NxName" with no space after the x parses the count and name correctly', () => {
  const p = API.parseDeck('Crypt:\n3xAmavi\n1xDolie\nLibrary:\n6xAshur Tablets');
  eq(p.crypt.length, 2, 'crypt entries'); eq(p.crypt[0].name, 'Amavi', 'no stray leading x'); eq(p.crypt[0].qty, 3, 'qty');
  eq(p.library[0].name, 'Ashur Tablets', 'library name'); eq(p.library[0].qty, 6, 'qty');
});

test('parseDeck: a headerless plain list (crypt block, blank line, library block) is split positionally when no card database is loaded', () => {
  const p = API.parseDeck('3xAmavi\n1xDolie\n\n6xAshur Tablets\n3xVessel');
  eq(p.crypt.length, 2, 'crypt count'); assert(p.crypt.some(e => e.name === 'Amavi'), 'Amavi should land in crypt (before the gap)');
  eq(p.library.length, 2, 'library count'); assert(p.library.some(e => e.name === 'Ashur Tablets'), 'Ashur Tablets should land in library (after the gap)');
});

test('parseDeck: with a loaded card database, classification is by CARD TYPE, not position (even across a misleading gap)', () => {
  // deliberately put a library card BEFORE the blank line and a crypt card AFTER it -- position alone would get this backwards
  API.processCardData([
    { id: 1, name: 'Ashur Tablets', types: ['Master'], card_text: '' },
    { id: 2, name: 'Amavi', types: ['Vampire'], card_text: '', capacity: 8, disciplines: ['abo','ani','for'], clans: ['Akunanse'] }
  ], 'test-fixture-parsedeck');
  const p = API.parseDeck('1xAshur Tablets\n\n1xAmavi');
  eq(p.library.length, 1, 'Ashur Tablets classified by type, not by being first'); eq(p.library[0].name, 'Ashur Tablets');
  eq(p.crypt.length, 1, 'Amavi classified by type, not by being after the gap'); eq(p.crypt[0].name, 'Amavi');
});

test('parseDeck: Text/TWD headers still parse with no space before the parenthesis and dash underlines (tournament export variant)', () => {
  const p = API.parseDeck('Deck Name: fakir matador\n\nCrypt(7 cards, min=15, max=35, avg=6.14)\n-----------------------------------------\n3x Amavi            8  ABO ANI FOR pre pro              Akunanse:4\n\nLibrary (90 cards)\nMaster (1; 0 trifle)\n6x Ashur Tablets');
  eq(p.name, 'fakir matador', 'deck name'); eq(p.crypt.length, 1, 'crypt entry'); eq(p.crypt[0].name, 'Amavi', 'capacity/discipline/clan columns stripped');
  eq(p.library.length, 1, 'library entry'); eq(p.library[0].name, 'Ashur Tablets', 'category sub-header (Master) does not get parsed as a card');
});

test('parseDeck: Lackey format (library first with no header, then a bare "Crypt:" line, tab-separated) still parses correctly', () => {
  const p = API.parseDeck('6\tAshur Tablets\n3\tVessel\nCrypt:\n3\tAmavi\n1\tDolie');
  eq(p.library.length, 2, 'library entries before the Crypt: marker'); eq(p.library[0].name, 'Ashur Tablets');
  eq(p.crypt.length, 2, 'crypt entries after the Crypt: marker'); eq(p.crypt[0].name, 'Amavi');
});

/* === Tutorial: advanced sections are never auto-chained (v2.5.91) === */
if (!API.tutNextReady) throw new Error('tutNextReady not exposed (harness needs updating)');

test('tutNextReady: finishing the last Classic section no longer auto-suggests the advanced tier', () => {
  eq(API.tutNextReady('classic-interact'), null, 'classic-interact should not chain into structured-intro');
});

test('tutNextReady: the two advanced sections never chain into each other either', () => {
  eq(API.tutNextReady('structured-intro'), null, 'structured-intro should not chain into Structured II (advanced picks are always free)');
  eq(API.tutNextReady('structured-helpers'), null, 'Structured II should not chain into online-join');   // v2.6.25
  eq(API.tutNextReady('online-hosting'), null, 'online-hosting is the last section anyway');
});

test('tutNextReady: the basics chain itself is unaffected (regression guard)', () => {
  assert(API.TUT_ORDER && API.TUT_ORDER.length > 0, 'TUT_ORDER exposed');
  const i = API.TUT_ORDER.indexOf('classic-intro');
  assert(i > 0, 'classic-intro should exist in TUT_ORDER');
  const nx = API.tutNextReady(API.TUT_ORDER[i - 1]);
  eq(nx, 'classic-intro', 'the section right before classic-intro should still chain forward into it');
});

/* === v2.6.51: the pile-park bounce (freeReadySpot) ===
   Exercised against the REAL function, not a reimplementation.
   The scale below was MEASURED, not assumed: a first draft of this fixture guessed that the DOM
   stub reports l4mode and set l2pub.s=2 to cancel L4_CARD_S — the boxes came back at 168x236, i.e.
   the stub's classList.contains() answers false, so l4on() was off and the felt factor was 1. The
   Classic branch is now turned on explicitly instead of being assumed (classic() below), which is
   the whole point: that branch is the one that shipped the bug. */
if (!API.freeReadySpot) throw new Error('freeReadySpot not exposed (harness needs updating)');
if (!API.__stubEl) throw new Error('__stubEl not exposed (harness needs updating)');

const CLS = API.__stubEl.classList._t;
function classic(on){ if (on) CLS.add('l4mode'); else CLS.delete('l4mode'); }   // l4on() reads board.classList.contains('l4mode')
function feltFixture(l4){
  API.clearTable({});
  classic(!!l4);
  const L = API.l2pub; L.on = true; L.ox = 0; L.oy = 0; L.bx = 0; L.by = 0;
  L.s = l4 ? 2 : 1;   // felt scale = l2pub.s * (l4 ? L4_CARD_S(0.5) : 1) — pinned to 1 either way, so every box below is a plain CW x CH and the numbers read by eye
  return L;
}
const FELT = { x:0, y:0, w:1004, h:616 };

test('freeReadySpot: an empty felt returns the requested point untouched — including the LOWER half', () => {
  feltFixture(true);
  const p = API.freeReadySpot(300, 480, API.CW, API.CH, FELT, 2);
  eq(p.x, 300); eq(p.y, 480, 'y=480 is below the old zoneRect(ready) band and must survive');
});

test('freeReadySpot: the requested point is clamped INTO the region, never outside it', () => {
  feltFixture(true);
  const lo = API.freeReadySpot(-500, -500, API.CW, API.CH, FELT, 2);
  eq(lo.x, 2); eq(lo.y, 2);
  const hi = API.freeReadySpot(9000, 9000, API.CW, API.CH, FELT, 2);
  eq(hi.x, FELT.w - API.CW - 2); eq(hi.y, FELT.h - API.CH - 2);
});

test('freeReadySpot: a card dropped on top of another BOUNCES to a free spot beside it', () => {
  feltFixture(true);
  const a = API.makeCard('Sitting Vampire', 'crypt');
  API.move(a, 'ready', { x: 400, y: 300, faceDown: true });
  const p = API.freeReadySpot(400, 300, API.CW, API.CH, FELT, 2);
  assert(p.x !== 400 || p.y !== 300, 'an exact overlap must not be allowed to stand');
  const dx = Math.abs(p.x - 400), dy = Math.abs(p.y - 300);
  assert(dx >= API.CW * 0.55 || dy >= API.CH * 0.55, 'the bounced card must clear the overlap threshold');
  assert(dx <= API.CW * 1.1 && dy <= API.CH * 1.1, 'and it must land in the NEIGHBOURING slot, not across the table');
});

test('freeReadySpot: tight edge-to-edge packing is preserved (Johan\u2019s face-down rows)', () => {
  feltFixture(true);
  const a = API.makeCard('Packed One', 'crypt');
  API.move(a, 'ready', { x: 400, y: 300, faceDown: true });
  const p = API.freeReadySpot(400 + API.CW, 300, API.CW, API.CH, FELT, 2);   // exactly edge to edge
  eq(p.x, 400 + API.CW, 'a card placed flush beside another must not be pushed away');
  eq(p.y, 300);
});

test('freeReadySpot: in Classic, uncontrolled and torpor cards count as occupied felt too', () => {
  feltFixture(true);
  const u = API.makeCard('Waiting One', 'crypt');
  API.move(u, 'uncontrolled', { x: 200, y: 240, faceDown: true });
  // Coordinate asymmetry worth knowing: move() canonicalises opts.x/y for 'ready' (readyToCanon),
  // but stores them RAW for uncontrolled/torpor — they are already canonical there. The bounce
  // compares DISPLAY boxes, so the expected point is the pubXform of the canonical one.
  const d = API.pubXform(200, 240);
  const boxes = API.occupiedFeltBoxes();
  assert(boxes.some(b => Math.abs(b.x - d.x) < 1 && Math.abs(b.y - d.y) < 1),
    'an uncontrolled card sits on the open table in Classic and must be visible to the bounce');
  const p = API.freeReadySpot(d.x, d.y, API.CW, API.CH, FELT, 2);
  assert(p.x !== d.x || p.y !== d.y, 'parking straight onto your own uncontrolled vampire must bounce');
});

test('freeReadySpot: in STRUCTURED only ready is free placement, so uncontrolled is not felt', () => {
  feltFixture(false);           // the other zones have their own boxes there — laid out by layoutZone, not by the player
  const u = API.makeCard('Boxed One', 'crypt');
  API.move(u, 'uncontrolled', { x: 200, y: 240, faceDown: true });
  eq(API.occupiedFeltBoxes().length, 0, 'a Structured uncontrolled card must not block a ready-region park');
});

test('freeReadySpot: a locked card is measured rotated (wider, shorter)', () => {
  feltFixture(true);
  const a = API.makeCard('Locked One', 'crypt');
  API.move(a, 'ready', { x: 400, y: 300, faceDown: false });
  a.locked = true;
  const boxes = API.occupiedFeltBoxes();
  const b = boxes.find(q => Math.abs(q.x - 400) < 1);
  assert(b, 'the locked card is on the felt');
  eq(b.w, API.CH, 'a rotated card is CH wide');
  eq(b.h, API.CW, 'and CW tall');
});

/* === v2.6.51: the ROOT CAUSE, driven through the real online park path ===
   revealed() is where an online pile-drag lands. It used to clamp to zoneRect('ready'), which on a
   Classic table is the top 44.5 % band of the felt — so a drop in the lower half was pushed up.
   Under the stub zoneRect() reports all zeros, which makes the old behaviour especially stark: the
   card would have come to rest at y=4. */
test('revealed(): a Classic drop in the LOWER half of the felt stays where it was dropped', () => {
  feltFixture(true);
  API.pendingRevealDrop = { x: 300, y: 470 };
  API.MP_HANDLERS.revealed({ kind: 'crypt', names: ['Dropped Vampire'] });
  const c = [...API.state.cards.values()].find(x => x.name === 'Dropped Vampire');
  assert(c, 'the revealed card was created');
  eq(c.tx, 300, 'x survives the drop');
  eq(c.ty, 470, 'y survives the drop — this is the whole bug: it used to be clamped up to the ready band');
});

test('revealed(): the fan of a multi-card reveal does not stack the cards on each other', () => {
  feltFixture(true);
  API.pendingRevealDrop = null;
  API.MP_HANDLERS.revealed({ kind: 'library', names: ['Fan A', 'Fan B', 'Fan C'] });
  const cs = ['Fan A','Fan B','Fan C'].map(n => [...API.state.cards.values()].find(x => x.name === n));
  assert(cs.every(Boolean), 'all three cards were created');
  for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++)
    assert(Math.abs(cs[i].tx - cs[j].tx) >= API.CW * 0.55 || Math.abs(cs[i].ty - cs[j].ty) >= API.CH * 0.55,
      'fanned cards ' + i + ' and ' + j + ' are stacked on top of each other');
});

/* === v2.6.51: the three create-time Helpers modes === */
if (!API.helperPolicyFor) throw new Error('helperPolicyFor not exposed (harness needs updating)');

test('helperPolicyFor: the three modes map onto the policy triple hx() reads', () => {
  const t = API.helperPolicyFor('tournament');
  eq(t.tournament, true); eq(t.allowLocal, false);
  const a = API.helperPolicyFor('all');
  eq(a.tournament, false); eq(a.allowLocal, false);
  assert(API.HELPER_DEFS.length > 0, 'HELPER_DEFS exposed');
  assert(API.HELPER_DEFS.every(d => a.settings[d.key] === true), 'every registered helper is on in the all-on mode');
  const l = API.helperPolicyFor('local');
  eq(l.tournament, false); eq(l.allowLocal, true);
});

test('helperPolicyFor: an unknown/absent mode falls back to player\u2019s choice, never to a locked table', () => {
  const d = API.helperPolicyFor(undefined);
  eq(d.allowLocal, true); eq(d.tournament, false);
});

test('hx: the hotseat all-on flag never writes into the persisted helper object', () => {
  const H = API.helper, D = API.HELPER_DEFS;
  for (const d of D) H[d.key] = false;          // every helper genuinely off in the player's own settings
  API.net.helperPolicy = null; API.conv.tournament = false;
  eq(API.hx(D[0].key), false, 'baseline: the player\u2019s own setting is off');
  API.setHelperAllOn(true);
  eq(API.hx(D[0].key), true, 'the hotseat mode reports every helper on');
  assert(D.every(d => H[d.key] === false), 'the PERSISTED helper object must be untouched -- saveHelper() would write it to localStorage');
  API.setHelperAllOn(false);
  eq(API.hx(D[0].key), false, 'clearing the flag returns the player to their own settings');
});

test('hx: tournament still wins over the all-on flag', () => {
  const D = API.HELPER_DEFS;
  API.net.helperPolicy = null; API.conv.tournament = true; API.setHelperAllOn(true);
  eq(API.hx(D[0].key), false, 'tournament mode must beat all-on, whichever order they are set in');
  API.conv.tournament = false; API.setHelperAllOn(false);
});

/* === v2.6.52: the tutorial as a gated artifact ===
   Written after a live audit found oh-open pointing at #btnPlay, an id that had not existed
   in the DOM for a long time: the step rendered with no spotlight and nobody noticed, because
   nothing ever checked. The same class as the retired #offTournament references. */
if (!API.TUT_SECTIONS) throw new Error('TUT_SECTIONS not exposed (harness needs updating)');

test('tutorial: every $(\u2019#id\u2019) step target exists in the DOM', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const i = html.indexOf('const TUT_SECTIONS = {'), j = html.indexOf('function tutVis(el)');
  assert(i > 0 && j > i, 'could not locate the TUT_SECTIONS block in the client file');
  const ids = Array.from(new Set((html.slice(i, j).match(/\$\('#[A-Za-z0-9_-]+'\)/g) || [])
    .map(s => s.slice(4, -2))));
  assert(ids.length > 50, 'expected the sweep to find the tutorial targets, found ' + ids.length);
  const dead = ids.filter(id => html.indexOf('id="' + id + '"') < 0 && html.indexOf("id='" + id + "'") < 0);
  eq(dead.length, 0, 'tutorial steps point at ids that no longer exist: ' + dead.join(', '));
});

test('tutorial: every chapter in TUT_ORDER is registered and has steps', () => {
  for (const key of API.TUT_ORDER) {
    const sec = API.TUT_SECTIONS[key];
    assert(sec, 'TUT_ORDER lists "' + key + '" but TUT_SECTIONS has no such chapter');
    assert(sec.name && sec.desc, key + ' is missing its picker name/description');
    assert(sec.steps && sec.steps.length, key + ' has no steps');
    const ids = sec.steps.map(s => s.id);
    eq(new Set(ids).size, ids.length, 'duplicate step ids in ' + key);
  }
  for (const key of Object.keys(API.TUT_SECTIONS)) {
    assert(API.TUT_ORDER.indexOf(key) > -1, 'chapter "' + key + '" exists but the picker never lists it');
  }
});

test('tutorial: the three online chapters are present and independently unlockable', () => {
  for (const key of ['online-join', 'online-hosting', 'online-selfhost']) {
    assert(API.TUT_SECTIONS[key], 'missing chapter ' + key);
    assert(API.TUT_ADVANCED.has(key), key + ' must stay out of the linear basics chain');
  }
});

test('tutorial: the Join chapter shows a GUEST lobby, not the host\u2019s', () => {
  API.tutDemoLobby('guest');
  const players = API.net.lobbyData.players, me = players.find(p => p.name === API.net.you);
  assert(me, 'the demo fixture must contain the viewer');
  eq(me.host, false, 'the guest must not be the host');
  eq(API.net.isHost, false, 'renderLobby must not grant host powers in the guest fixture');
  assert(players.some(p => p.host && p.name !== API.net.you), 'somebody else has to own the room');
  assert(players.filter(p => p.seat >= 1).length >= 2, 'seats already taken, so "greyed out" is visible');
  eq(me.seat, 0, 'the guest still has a seat to claim -- the step tells them to click one');
  eq(me.deck, false, 'and a deck to load, so the status line reads what the step describes');
  API.tutDemoLobbyTeardown();
});

test('tutorial: the Host chapter still shows the host\u2019s own lobby', () => {
  API.tutDemoLobby();
  const me = API.net.lobbyData.players.find(p => p.name === API.net.you);
  eq(me.host, true, 'the host fixture is unchanged');
  eq(API.net.isHost, true, 'the moderation buttons and Start game depend on this');
  API.tutDemoLobbyTeardown();
});

/* === v2.6.54: the address rule the v2.6.53 placeholder got wrong ===
   cleanAddr() decides ws-vs-wss by PORT: a bare host on a non-https page is a direct LAN
   connection and gets :8123, while a TLS front (tunnel, reverse proxy, elysium.cards) answers
   only on 443 and must NOT carry a port. The harness page is http:, i.e. the same branch a
   downloaded file:// client takes -- which is the only context where the placeholder is ever
   read, and where "elysium.cards" without a scheme silently becomes an unreachable address. */
if (!API.cleanAddr) throw new Error('cleanAddr not exposed (harness needs updating)');

test('cleanAddr: a bare host from a non-https page is a DIRECT connection and gets :8123', () => {
  eq(API.cleanAddr('elysium.cards', false), 'elysium.cards:8123',
     'this is exactly why the field must be typed with its scheme from a downloaded client');
  eq(API.cleanAddr('192.168.1.42', false), '192.168.1.42:8123');
  eq(API.cleanAddr('192.168.1.42:8123', false), '192.168.1.42:8123', 'an explicit LAN port is left alone');
});

test('cleanAddr: a TLS target keeps port 443 \u2014 scheme stripped, :8123 never added or kept', () => {
  eq(API.cleanAddr('https://elysium.cards', true), 'elysium.cards');
  eq(API.cleanAddr('wss://elysium.cards', true), 'elysium.cards');
  eq(API.cleanAddr('https://abc-def.trycloudflare.com/', true), 'abc-def.trycloudflare.com', 'path dropped too');
  eq(API.cleanAddr('elysium.cards:8123', true), 'elysium.cards',
     'a stray LAN-style port must be stripped: the edge never exposes 8123');
});

/* === B-53 import guards + B-54 telemetry (v2.6.55) === */
test('parseDeck counts skipped lines: qty-after format yields 0/0 with every line skipped', () => {
  const p = API.parseDeck('Theo Bell x2\nArika x4\nGovern the Unaligned x4\nConditioning x5\n');
  const t = API.deckTotals(p);
  eq(t.crypt, 0); eq(t.library, 0);
  eq(p.skipped, 4, 'all four content lines rejected by the leading-digit rule');
  eq(p.skippedLines.length, 4);
});

test('parseDeck: a 7-line hand list is the poison shape -- 0 crypt / 7 library, zero skips', () => {
  const p = API.parseDeck('1x Vessel\n1x Magic of the Smith\n1x On the Qui Vive\n1x Taste of Vitae\n1x Deflection\n1x Blood Doll\n1x Conditioning\n');
  const t = API.deckTotals(p);
  eq(t.crypt, 0); eq(t.library, 7); eq(p.skipped, 0);
});

test('deckSanityText flags the poison shape and stays silent on a legal deck', () => {
  const poison = API.parseDeck('1x Vessel\n1x Blood Doll\n1x Conditioning\n1x Deflection\n1x On the Qui Vive\n1x Taste of Vitae\n1x Magic of the Smith\n');
  const warn = API.deckSanityText(poison);
  assert(warn && /0 crypt \/ 7 library/.test(warn), 'the confirm text carries the parsed counts');
  const legal = API.parseDeck('Crypt:\n12x Tupdog\nLibrary:\n30x Computer Hacking\n30x Conditioning\n');
  eq(API.deckSanityText(legal), null, '12 crypt / 60 library passes without a confirm');
});

test('deckOverwriteText fires only on a drastic same-name shrink', () => {
  const oldText = 'Deck Name: C5\nCrypt:\n12x Tupdog\nLibrary:\n30x Computer Hacking\n30x Conditioning\n';
  const poison = API.parseDeck('Deck Name: C5\n1x Vessel\n1x Blood Doll\n1x Conditioning\n1x Deflection\n1x On the Qui Vive\n1x Taste of Vitae\n1x Magic of the Smith\n');
  const warn = API.deckOverwriteText(oldText, poison, 'C5');
  assert(warn && /12 crypt \/ 60 library/.test(warn) && /0 crypt \/ 7 library/.test(warn),
    'the overwrite confirm names both sizes');
  const same = API.parseDeck(oldText);
  eq(API.deckOverwriteText(oldText, same, 'C5'), null, 'a same-size re-save passes silently');
  eq(API.deckOverwriteText('', poison, 'New'), null, 'no prior deck -> no guard');
});

test('errRing captures public log lines, strips HTML, honors noRing and private flags, caps at RING_MAX=200 (B-63)', () => {
  const ring = API.errRing;
  ring.length = 0;
  API.log('<b>Public</b> event one');
  eq(ring.length, 1);
  eq(ring[0].m, 'Public event one', 'HTML stripped before entering the ring');
  assert(typeof ring[0].t === 'number' && ring[0].t > 0, 'entries carry a wire-ready {t,m} timestamp');
  API.log('<span class="rwho">Alice:</span> <i>secret chat</i>', true, undefined, { noRing: true });
  eq(ring.length, 1, 'chat opts out via noRing -- the WRONG case is what the old design assumed was automatic');
  API.log('a private hand reveal', false, true);
  eq(ring.length, 1, 'private lines never enter the ring');
  eq(API.RING_MAX, 200, 'B-63: the cap is a named const at 200 (was an inline 40)');
  for (let i = 0; i < 230; i++) API.log('filler ' + i);
  eq(ring.length, 200, 'the ring caps at RING_MAX, oldest dropped');
  eq(ring[199].m, 'filler 229');
});

test('onClientError dedupes by message+source+line and caps the session at 5', () => {
  const sent = API._errSent;
  sent.clear();
  API.onClientError('Boom', 'app.js', 10, 2, 'stack');
  API.onClientError('Boom', 'app.js', 10, 2, 'stack');
  eq(sent.size, 1, 'the identical error records once');
  API.onClientError('E2', 'app.js', 1, 0, '');
  API.onClientError('E3', 'app.js', 2, 0, '');
  API.onClientError('E4', 'app.js', 3, 0, '');
  API.onClientError('E5', 'app.js', 4, 0, '');
  API.onClientError('E6', 'app.js', 5, 0, '');
  eq(sent.size, 5, 'the session caps at 5 distinct errors');
});

test('deckLegalText: the tournament hard verdict (12+ crypt, 60-90 library inclusive)', () => {
  const P=(c,l)=>({ crypt:c?[{qty:c,name:'V'}]:[], library:l?[{qty:l,name:'C'}]:[], skipped:0 });
  assert(API.deckLegalText(P(6,49)), 'the First Blood shape (6/49) is refused');
  eq(API.deckLegalText(P(12,77)), null, 'a V5 starter (12/77) passes');
  eq(API.deckLegalText(P(12,60)), null, 'the 60 floor is inclusive');
  eq(API.deckLegalText(P(12,90)), null, 'the 90 ceiling is inclusive');
  assert(API.deckLegalText(P(12,91)), '91 library is refused');
  assert(API.deckLegalText(P(11,60)), '11 crypt is refused');
  assert(/First Blood/.test(API.deckLegalText(P(6,49))), 'the refusal message still names the intro decks');
  assert(/Legal deck only/.test(API.deckLegalText(P(6,49))), 'v2.6.58: the hatch names the switch that causes the stop, not Tournament mode');
});

test('qty cap is 90: the legal 12x Tupdog / 90x Computer Hacking meme deck reads 12/90 and passes the gate', () => {
  const p = API.parseDeck('Deck Name: Meme\nCrypt:\n12x Tupdog\nLibrary:\n90x Computer Hacking\n');
  const t = API.deckTotals(p);
  eq(t.crypt, 12); eq(t.library, 90, 'a single 90x line survives intact (the old 30-cap shrank it)');
  eq(API.deckLegalText(p), null, 'the meme deck is tournament legal');
  const over = API.parseDeck('Crypt:\n12x Tupdog\nLibrary:\n120x Computer Hacking\n');
  eq(API.deckTotals(over).library, 90, 'the cap still bites at the library ceiling');
});

test('tutDeckRank: legal beats First Blood beats poison, so the tutorial always seats the best available', () => {
  const legal='Crypt:\n12x Tupdog\nLibrary:\n30x Computer Hacking\n30x Conditioning\n';
  const fb='Crypt:\n6x Tupdog\nLibrary:\n30x Computer Hacking\n19x Conditioning\n';
  const poison='1x Vessel\n1x Blood Doll\n1x Conditioning\n1x Deflection\n1x On the Qui Vive\n1x Taste of Vitae\n1x Magic of the Smith\n';
  const r = API.tutDeckRank([{text:poison},{text:fb},{text:legal}]);
  eq(r[0], 2, 'the legal deck seats first');
  eq(r[1], 1, 'the First Blood shape beats the poison on size');
  eq(r[2], 0, 'the poison seats only as a last resort');
  eq(API.tutDeckRank([{text:fb}])[0], 0, 'an all-intro collection still seats -- preference, never a gate');
});

/* === v2.6.56: dismissRoute — the sticky-lobby dismissal ladder (backdrop + Escape share it) === */
test('dismissRoute: duo (deck lab beside a lobby) wins every tie — the gesture closes only the lab', () => {
  eq(API.dismissRoute(true, 'deckLab', false, true), 'lab');
  eq(API.dismissRoute(true, 'lobbyModal', true, true), 'lab', 'even with a pending import-return and a live lobby, the duo rung is first');
});

test('dismissRoute: an import that displaced a lobby routes back to it; a plain import closes', () => {
  eq(API.dismissRoute(false, 'importModal', true, true), 'lobby');
  eq(API.dismissRoute(false, 'importModal', true, false), 'lobby', 'the return itself is the ticket — closeToLobby() re-checks liveness and falls through if the room died');
  eq(API.dismissRoute(false, 'importModal', false, true), 'close', 'no pending return: a plain import dismisses as before');
});

test('dismissRoute: a LIVE online lobby answers stay; a dead room closes; every other modal closes', () => {
  eq(API.dismissRoute(false, 'lobbyModal', false, true), 'stay', 'the fix itself: net.lobby + lobbyModal = dismiss-proof');
  eq(API.dismissRoute(false, 'lobbyModal', false, false), 'close', 'the room died while the window was up — it may close normally');
  for (const m of ['settingsModal', 'mpModal', 'offlineModal', 'aboutModal', 'savesModal', null])
    eq(API.dismissRoute(false, m, false, true), 'close', 'inLobby but another modal shown (' + m + '): that modal still dismisses');
});

/* === v2.6.57: B-53 follow-up -- preamble prose + the unknown-name gate (a player's Hecata file) === */
if (!API.deckUnknownNames || !API.deckUnknownText) throw new Error('deckUnknownNames/deckUnknownText not exposed (harness needs updating)');

test('parseDeck: with BOTH section headers, a qty-line before the first header is prose, not a card (the "9 times out of 10" ghost)', () => {
  const p = API.parseDeck('Deck Name: Hecata swarm\nAbout the deck:\n9 times out of 10 you want to pay the upkeep for your Servitors.\n\nCrypt (2 cards)\n2x Alek Konig  3 OBL  Hecata:6\n\nLibrary (10 cards)\nAlly (10)\n10x Spectral Servitor');
  const t = API.deckTotals(p);
  eq(t.crypt, 2, 'crypt reads true'); eq(t.library, 10, 'the 9x prose ghost no longer inflates the library');
  assert(p.skippedLines.some(l => /9 times out of 10/.test(l)), 'the prose line is visible in the receipt, not silently dropped');
});

test('parseDeck: the original B-53 battery ghost ("90 cards of pure aggro") now parses to the TRUE counts instead of a refusable 150', () => {
  const p = API.parseDeck('Deck Name: Aggro\nDescription:\n90 cards of pure aggro\n\nCrypt (12 cards)\n12x Tupdog\n\nLibrary (60 cards)\n30x Computer Hacking\n30x Conditioning');
  const t = API.deckTotals(p);
  eq(t.crypt, 12); eq(t.library, 60, 'was 150 with the ghost -- the deck is simply read correctly now');
  eq(API.deckLegalText(p), null, 'and it passes the tournament gate exactly as the player expects');
});

test('parseDeck: the preamble rule needs BOTH headers -- Lackey (Crypt: only) and headerless lists keep the old resolution', () => {
  const lk = API.parseDeck('6\tAshur Tablets\n3\tVessel\nCrypt:\n3\tAmavi');
  eq(lk.library.length, 2, 'Lackey pre-header cards still classify as cards (only one header present)');
  eq(lk.crypt.length, 1, 'and the Crypt: section still lands');
  const hl = API.parseDeck('3xAmavi\n1xDolie\n\n6xAshur Tablets');
  eq(hl.crypt.length + hl.library.length, 3, 'a headerless list is untouched');
});

test('deckUnknownNames: authoritative against a provided DB, quiet when the DB is absent or empty', () => {
  const p = { crypt:[{qty:1,name:'Amavi'}], library:[{qty:2,name:'Compter Hacking'},{qty:1,name:'Ashur Tablets'}] };
  const db = new Map([[API.norm('Amavi'), ['Vampire']], [API.norm('Ashur Tablets'), ['Master']]]);
  const u = API.deckUnknownNames(p, db);
  eq(u.length, 1, 'exactly the miss'); eq(u[0], 'Compter Hacking', 'the misspelling is named');
  eq(API.deckUnknownNames(p, new Map()).length, 0, 'empty DB stays quiet (no false alarms)');
  eq(API.deckUnknownNames(p, null).length, 0, 'absent DB stays quiet');
});

test('deckUnknownText: tournament teaches the escape hatch, casual asks consent, a 273-char prose ghost is truncated', () => {
  const hard = API.deckUnknownText(['Compter Hacking'], true);
  assert(/1 card name /.test(hard) && /Compter Hacking/.test(hard), 'names the miss');
  assert(/Legal cards only/.test(hard) && /turn it off in Settings/.test(hard), 'v2.6.58: the hatch names the switch that causes the stop, not Tournament mode');
  const soft = API.deckUnknownText(['A','B'], false);
  assert(/2 card names/.test(soft) && /Import anyway\?/.test(soft), 'casual keeps the confirm shape');
  assert(API.deckUnknownText(['x'.repeat(273)], true).length < 400, 'a prose-length name cannot blow up the dialog');
  eq(API.deckUnknownText([], true), null, 'nothing to say -> null');
});

test('end to end: a Hecata-shaped import is legal-sized AND the unknown gate has nothing left to flag -- the two layers compose', () => {
  const p = API.parseDeck('Deck Name: Mini\nAbout:\n9 times out of 10 keep bleeding.\n\nCrypt (12 cards)\n12x Amavi\n\nLibrary (60 cards)\n60x Ashur Tablets');
  eq(API.deckLegalText(p), null, 'true counts pass the size gate');
  const db = new Map([[API.norm('Amavi'), ['Vampire']], [API.norm('Ashur Tablets'), ['Master']]]);
  eq(API.deckUnknownNames(p, db).length, 0, 'no ghost ever reaches the DB check');
});

/* === v2.6.58: the deck gates become their own switches (Johan: don't mix them up with Tournament mode) === */
test('conv: the two Legal-only switches exist and default ON -- a fresh install keeps the pre-split hard-gate behavior', () => {
  const fresh = loadClient(CLIENT);   // the live API's conv is MUTATED by earlier tests (hx/policy tests flip tournament) -- defaults must be read off a fresh load
  eq(typeof fresh.conv.legalDeck, 'boolean', 'legalDeck exists');
  eq(typeof fresh.conv.legalCards, 'boolean', 'legalCards exists');
  eq(fresh.conv.legalDeck, true, 'fresh default matches the old tournament:true riding');
  eq(fresh.conv.legalCards, true);
  eq(fresh.conv.tournament, true, 'Tournament mode itself is untouched -- still the helpers master switch');
});

/* === HB2b: the hotseat bot bridge — a REAL Bot end-to-end (async) === */
testB('HB2b: a real Bot crosses the bridge -- join>deck>dealt(7/4)>turn-1>pass; the pub lands via the remote-player path', async () => {
  const BOT = require('./elysium-bot.js');
  const HB = API.hotBridge;
  assert(HB && typeof HB.dialFor === 'function', 'hotBridge exposed by the harness');
  HB.reset([{ name: 'You' }, { name: 'Bridgebot', bot: true }]);
  let passedSeat = null; HB.onPass = s => { passedSeat = s; };
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Bridgebot', paceMs: 0, askSecs: 1,
                          transport: HB.dialFor(2, 'Bridgebot'), log: () => {} });
  await b.connect();
  const t0 = Date.now();
  while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 4000) await new Promise(r => setTimeout(r, 40));
  assert(HB.seats[2] && HB.seats[2].deck && HB.seats[2].deck.library.length > 0, 'the deck upload drained through the token bucket and expanded');
  assert(HB.startFor(2) === true, 'the deal fired');
  await new Promise(r => setTimeout(r, 120));
  eq(b.hand.length, 7, 'a seven-card opening hand (the dealNow mirror)');
  eq(b.unc.length, 4, 'four uncontrolled crypt cards');
  HB.turn(2);
  const t1 = Date.now();
  while (passedSeat === null && Date.now() - t1 < 30000) await new Promise(r => setTimeout(r, 100));
  eq(passedSeat, 2, 'the bot played turn 1 and PASSED through the bridge (onPass hook)');
  assert(API.net && API.net.boards && API.net.boards[2] && API.net.boards[2].pub, 'the board pub landed in net.boards[2] -- the remote-player path');
  assert(API.net.boards[2].ts, 'the pub arrived via the HANDLER path, not the fallback (MP_HANDLERS.board stamps ts; the fallback does not)');
  assert((API.errRing || []).some(r => /\[Bridgebot\]/.test(r && r.m || '')), 'the bot\u2019s log lines routed through MP_HANDLERS.log into errRing -- who-attributed');
  const ser = API.serializeGame ? API.serializeGame() : null;
  assert(!API.serializeGame || (typeof ser === 'string' ? (ser.length > 2 && !!JSON.parse(ser)) : (ser && typeof ser === 'object')),
         'serializeGame runs clean with a bot seat present (the HB2b audit; string or object accepted, parseable required)');
  b.close();
});

/* === HB2c: hotRunBotTurns sequences TWO real bots in seat order (async) === */
testB('v2.6.72: hotRunBotTurns RANGE -- a bot at seat 1 plays in its true place: after the human at seat 2 the order is [3, 1]; the opening (0 -> first human) plays [1] alone', async () => {
  const BOT = require('./elysium-bot.js');
  const HB = API.hotBridge, RUN = API.hotRunBotTurns;
  HB.reset([{ name: 'One', bot: true }, { name: 'You' }, { name: 'Three', bot: true }]);
  API.offlineCfg = [{ name: 'One', botP: 'experienced' }, { name: 'You' }, { name: 'Three', botP: 'experienced' }];
  API.net.roster = [{ seat: 1, name: 'One' }, { seat: 2, name: 'You' }, { seat: 3, name: 'Three' }];
  const mk = (seat, nm) => new BOT.Bot({ room: 'hot', pass: '', name: nm, paceMs: 0, askSecs: 1, transport: HB.dialFor(seat, nm), log: () => {} });
  const b1 = mk(1, 'One'), b3 = mk(3, 'Three');
  await b1.connect(); await b3.connect();
  const t0 = Date.now();
  while ((!HB.seats[1] || !HB.seats[1].deck || !HB.seats[3] || !HB.seats[3].deck) && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(1) && HB.startFor(3), 'both bots dealt');
  await new Promise(r => setTimeout(r, 150));
  eq(API.hotNextHuman(2), 2, 'the only human is their own successor');
  const opening = await RUN(0, 2, { skipCounterFor: 1 });
  eq(JSON.stringify(opening), '[1]', 'the opening sweep plays exactly the leading bot');
  const round = await RUN(2, 2);
  eq(JSON.stringify(round), '[3,1]', 'after the human at seat 2, seat 3 plays, THEN seat 1 -- circle order, not ascending');
  const legacy = await RUN();
  eq(JSON.stringify(legacy), '[1,3]', 'no args = the legacy every-bot ascending sweep (HB2c contract kept)');
  b1.close(); b3.close(); API.offlineCfg = []; API.net.roster = [];
});

testB('HB2c: hotRunBotTurns runs two real bot seats in order [2,3] and restores onPass', async () => {
  const BOT = require('./elysium-bot.js');
  const HB = API.hotBridge, RUN = API.hotRunBotTurns;
  assert(typeof RUN === 'function', 'hotRunBotTurns exposed by the harness');
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }, { name: 'Three', bot: true }]);
  const sentinel = () => {}; HB.onPass = sentinel;
  const mk = (seat, nm) => new BOT.Bot({ room: 'hot', pass: '', name: nm, paceMs: 0, askSecs: 1,
                                         transport: HB.dialFor(seat, nm), log: () => {} });
  const b2 = mk(2, 'Two'), b3 = mk(3, 'Three');
  await b2.connect(); await b3.connect();
  const t0 = Date.now();
  while ((!HB.seats[2] || !HB.seats[2].deck || !HB.seats[3] || !HB.seats[3].deck) && Date.now() - t0 < 5000)
    await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2) && HB.startFor(3), 'both bots dealt');
  const order = await RUN();
  assert(Array.isArray(order) && order.length === 2 && order[0] === 2 && order[1] === 3,
         'the sweep ran seat 2 then seat 3 (got ' + JSON.stringify(order) + ')');
  assert(HB.onPass === sentinel, 'onPass restored after the sweep (the save/restore contract)');
  b2.close(); b3.close();
});

/* === v2.6.70: the phase-leave gate must survive state.cards being a MAP === */
testA('v2.6.70: phaseLeaveOK(0) on an empty table resolves true without throwing -- the Map-method regression guard', async () => {
  assert(typeof API.phaseLeaveOK === 'function', 'phaseLeaveOK exposed by the harness');
  const r = await API.phaseLeaveOK(0);
  assert(r === true, 'an empty board skips the unlock-triggered confirm (and the Array-method bug throws here by construction)');
});

/* === v2.6.60: B-63 diagnostic dump -- the support bundle riding every report === */
test('fitReport: an already-small payload passes untouched', () => {
  const small = { kind:'report', ring:[{t:1,m:'a'},{t:2,m:'b'}], summary:{}, dump:{ game:{ board:[] }, env:{} } };
  const q = API.fitReport(small);
  eq(q.ring.length, 2); assert(q.dump, 'the dump survives whole'); eq(q.dumpTrunc, undefined);
});
test('fitReport degrade ladder stage 1: a fat ring is trimmed before the dump is touched', () => {
  const ring = []; for (let i = 0; i < 200; i++) ring.push({ t: 1723100000000 + i, m: 'x'.repeat(190) });
  const board = []; for (let i = 0; i < 50; i++) board.push({ id:'c'+i, z:'ready', s:1, x:i, y:i, n:'N'+i, k:'l', b:2, c:['counter-one','counter-two'], att:['c1','c2'] });
  const p = API.fitReport({ kind:'report', ver:'t', ua:'t', note:'n', ring, summary:{}, dump:{ game:{ board }, env:{} } });
  assert(JSON.stringify(p).length <= API.DUMP_BUDGET, 'fits the budget');
  eq(p.ring.length, 120, 'ring trimmed to 120 first');
  assert(p.dump && p.dump.game.board[0].c, 'board detail untouched at this stage');
});
test('fitReport degrade ladder stage 3: board counter detail is stripped before the dump is dropped', () => {
  const ring = []; for (let i = 0; i < 200; i++) ring.push({ t: 1723100000000 + i, m: 'x'.repeat(190) });
  const board = []; for (let i = 0; i < 350; i++) board.push({ id:'c'+i, z:'ready', s:1, x:i, y:i, n:'N'+i, k:'l', b:2, c:['counter-one','counter-two'], att:['c1','c2'] });
  const p = API.fitReport({ kind:'report', ver:'t', ua:'t', note:'n', ring, summary:{}, dump:{ game:{ board }, env:{} } });
  assert(JSON.stringify(p).length <= API.DUMP_BUDGET, 'fits the budget');
  eq(p.ring.length, 80, 'ring at the 80 floor');
  assert(p.dump, 'the dump SURVIVES -- positions still tell the story');
  const e = p.dump.game.board[0];
  eq(e.n, 'N0', 'names kept'); eq(e.c, undefined, 'counter detail stripped'); eq(e.b, undefined); eq(e.att, undefined);
});
test('fitReport degrade ladder stage 4: an impossible dump is dropped with dumpTrunc:1 -- the report itself NEVER fails', () => {
  const ring = []; for (let i = 0; i < 200; i++) ring.push({ t: 1723100000000 + i, m: 'x'.repeat(190) });
  const board = []; for (let i = 0; i < 600; i++) board.push({ id:'c'+i, z:'ready', s:1, x:i, y:i, n:'NameName'+i, k:'l', b:2, c:['counter-one','counter-two'], att:['c1','c2'] });
  const p = API.fitReport({ kind:'report', ver:'t', ua:'t', note:'n', ring, summary:{}, dump:{ game:{ board }, env:{} } });
  assert(JSON.stringify(p).length <= API.DUMP_BUDGET, 'fits the budget');
  eq(p.dump, undefined, 'the dump is gone'); eq(p.dumpTrunc, 1, '...and says so');
  eq(p.kind, 'report', 'the report core is intact');
});
test('deckCensus: saved-deck shapes with the legality warn -- a poisoned save shows itself in every report (B-53 visibility)', () => {
  API.storeDeck('Census Legal', 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n');
  API.storeDeck('Census Poison', '1x Vessel\n1x Blood Doll\n1x Conditioning\n1x Deflection\n1x On the Qui Vive\n1x Taste of Vitae\n1x Magic of the Smith\n');
  const c = API.deckCensus();
  const ok = c.find(d => d.name === 'Census Legal'), bad = c.find(d => d.name === 'Census Poison');
  assert(ok && bad, 'both saves are in the census');
  eq(ok.crypt, 12); eq(ok.library, 60); eq(ok.warn, 0, 'a legal deck carries warn:0');
  eq(bad.crypt, 0); eq(bad.library, 7); eq(bad.warn, 1, 'the poisoned shape carries warn:1');
});
test('the consent text names the widened scope honestly (table AND hand, deck census) and keeps the exclusions', () => {
  const src = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/your full visible table AND your own hand/.test(src), 'consent names the table and the hand (D2)');
  assert(/saved-deck names with card counts/.test(src), 'consent names the deck census');
  assert(/your settings toggles/.test(src), 'consent names the settings (v2.6.62)');
  assert(/never chat, never your opponents/.test(src), 'consent keeps the exclusions (D3)');
});

/* === v2.6.64: compat shim, crash notice, boot flag (second telemetry harvest) === */
test('_atPolyfill matches native Array/String .at on every edge (negatives, out of range, fractions, NaN)', () => {
  const arr = ['a', 'b', 'c'], str = 'xyz';
  for (const n of [0, 1, 2, 3, -1, -3, -4, 1.7, -1.2, NaN, undefined, '1']) {
    eq(API._atPolyfill.call(arr, n), arr.at(n), 'array .at(' + String(n) + ')');
    eq(API._atPolyfill.call(str, n), str.at(n), 'string .at(' + String(n) + ')');
  }
  eq(API._atPolyfill.call([], -1), undefined, 'empty array');
});
test('crashNotice: once per session, skips cross-origin noise and Cloudflare-injected sources, then arms on the first real error', () => {
  API.resetCrashNotice();
  API.crashNotice('Script error.', '', false);
  eq(API.crashNoticed, false, '"Script error." never arms the notice');
  API.crashNotice('TypeError: t.entries.at is not a function', 'https://elysium.cards/cdn-cgi/challenge-platform/x.js', true);
  eq(API.crashNoticed, false, 'a /cdn-cgi/ source never arms it -- not our code, not actionable');
  API.crashNotice('TypeError: boom', 'https://elysium.cards/', true);
  eq(API.crashNoticed, true, 'the first real error arms it');
  API.crashNotice('TypeError: boom 2', 'https://elysium.cards/', true);
  eq(API.crashNoticed, true, '...and it stays armed (one per session)');
  API.resetCrashNotice();
});
test('the main script raises the boot flag as its last statement -- what the ES5 legacy guard waits for', () => {
  eq(API.booted, true, 'window.__elysiumBooted is true after a full load');
});

/* === telemetry-track async tests (buildDump awaits storage.estimate) -- ride the HB2b testA runner (merge, v2.6.71) === */
testA('buildDump: own cards carry names (face-up AND own face-down), an opponent face-down is a NAMELESS stub (T4), hand + seats + env ride', async () => {
  API.clearTable({});
  const s = API.state, n = API.net;
  s.deckName = 'Dump Deck'; s.pool = 11; s.turn = 3; s.phase = 2;
  const v = API.makeCard('Own Vampire', 'crypt'); API.move(v, 'ready', { x: 100, y: 50, faceDown: false }); v.locked = true; v.blood = 2; v.counters.push('corruption');
  const fdOwn = API.makeCard('My Secret', 'lib'); API.move(fdOwn, 'ready', { x: 200, y: 60, faceDown: true });
  const h1 = API.makeCard('Hand Card', 'lib'); API.move(h1, 'hand', {});
  n.you = 'Reporter';
  n.roster = [{ seat: 1, name: 'Reporter' }, { seat: 2, name: 'Rival' }];
  n.boards = { 2: { who: 'Rival', pub: { pool: 7, cards: [
    { id: 'r1', name: 'Rival Vamp', kind: 'crypt', zone: 'ready', x: 10, y: 20, locked: true },
    { id: 'r2', name: 'LEAKME', kind: 'lib', zone: 'ready', x: 30, y: 40, faceDown: true } ] } } };
  const d = await API.buildDump();
  eq(d.game.deckName, 'Dump Deck'); eq(d.game.mySeat, 1); eq(d.game.turn, 3); eq(d.game.handN, 1);
  eq(d.game.hand[0], 'Hand Card', 'the reporter\'s own hand names are included (D2)');
  const own = d.game.board.find(e => e.id === String(v.id));
  assert(own && own.n === 'Own Vampire' && own.l === 1 && own.b === 2 && own.c && own.c[0] === 'corruption', 'own face-up entry carries name + detail');
  const ownFd = d.game.board.find(e => e.id === String(fdOwn.id));
  assert(ownFd && ownFd.fd === 1 && ownFd.n === 'My Secret', 'the reporter\'s OWN face-down card keeps its name -- theirs to share');
  const rv = d.game.board.find(e => e.id === 'r1');
  assert(rv && rv.n === 'Rival Vamp' && rv.s === 2 && rv.l === 1, 'an opponent face-UP card carries its name');
  const stub = d.game.board.find(e => e.id === 'r2');
  assert(stub && stub.fd === 1 && stub.n === undefined && stub.c === undefined && stub.k === undefined, 'an opponent FACE-DOWN card is a position-only stub -- NO name field at all (T4; hotseat pubs carry names, the filter is here)');
  const seat2 = d.game.seats.find(x => x.s === 2);
  eq(seat2.pool, 7, 'an opponent pool is read from their pub');
  eq(d.game.seats.find(x => x.s === 1).pool, 11, 'own pool from state');
  eq(d.env.storage.usedKB, null, 'the harness navigator has no storage.estimate -- nulls, never a throw (T3)');
  const st = d.env.settings;
  assert(st && st.errPing === true, 'settings ride -- errPing among them (v2.6.62: the whole conv surface replaced the four-flag quartet)');
  eq(st.defaultView, 'normal', 'string settings pass (capped 32)');
  eq(st.animSpeed, 1, 'numeric settings pass');
  assert(typeof st.tutDoneN === 'number', 'tutDone rides as a COUNT');
  eq(st.tutDone, undefined, '...never as the raw array');
  eq(st.sfxIndiv, undefined, 'object-valued settings are skipped -- scalars only');
  eq(st.localImgAuto, false, 'the server-probe auto-on flag rides too (every images gate reads conv.localImg||localImgAuto)');
  assert(typeof d.env.screen === 'string' && /\dx\d/.test(d.env.screen), 'viewport string');
  eq(d.env.db.loaded, d.env.db.cards > 0, 'db.loaded mirrors a populated cardTypes (earlier suite tests feed processCardData a mini-DB, so it may be true here)');
  n.roster = []; n.boards = {}; n.you = null;   // leave the shared net clean for any later suite additions
});

testA('buildDump: a spectator (not in the roster) dumps the boards they watch with mySeat:null', async () => {
  API.clearTable({});
  const n = API.net;
  n.you = 'Watcher';
  n.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }];
  n.boards = { 1: { who: 'Alice', pub: { pool: 30, cards: [{ id: 'a1', name: 'Alpha', kind: 'crypt', zone: 'ready', x: 1, y: 2 }] } },
               2: { who: 'Bob',   pub: { pool: 28, cards: [{ id: 'b1', name: 'Beta', kind: 'lib', zone: 'ready', x: 3, y: 4, faceDown: true }] } } };
  const d = await API.buildDump();
  eq(d.game.mySeat, null, 'a spectator has no seat -- null, never a lying 0');
  assert(d.game.board.find(e => e.id === 'a1' && e.n === 'Alpha'), 'the watched face-up board is visible to them -- same rule');
  const stub = d.game.board.find(e => e.id === 'b1');
  assert(stub && stub.fd === 1 && stub.n === undefined, 'face-down stays a stub for a spectator too');
  n.roster = []; n.boards = {}; n.you = null;
});

/* === v2.6.71 (the merge): Johan's hotseat Hold on report -- the whole path, bot-side airtight + client-side hardened === */
test('hotSpawnBots gives bots a human-scale ask window (askSecs 20) and saySend relays BEFORE it paints', () => {
  const src = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/paceMs:3100, askSecs:20,/.test(src), 'askSecs 20 at the spawn site (was 2 -- the window closed before a human could react)');
  const relay = src.indexOf('MOVED ABOVE THE PAINT'), paint = src.indexOf("try{ showSay(i, net.you||state.playerName||'You'");
  assert(relay > 0 && paint > relay, 'the bridge relay precedes showSay in saySend -- a paint miss can never eat the wire');
});
testB('hotseat Hold on end to end: a HUMAN say pauses a real paced bot at the bridge, It resolves releases it and the turn completes', async () => {
  const BOT = require('./elysium-bot.js');
  const HB = API.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Holdbot', bot: true }]);
  let passedAt = null; HB.onPass = s => { if (s === 2) passedAt = Date.now(); };
  const chats = [];
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Holdbot', paceMs: 300, askSecs: 1,
                          transport: HB.dialFor(2, 'Holdbot'), log: () => {} });
  const origChat = b.chat.bind(b); b.chat = (x) => { chats.push(String(x)); return origChat(x); };
  await b.connect();
  const t0 = Date.now();
  while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 4000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2) === true, 'the deal fired');
  await new Promise(r => setTimeout(r, 120));
  const say = (i) => Object.keys(HB.seats || {}).forEach(k => HB.toBot(+k, { t: 'say', who: 'You', seat: 1, i }));
  say(0);                                                   // Hold on... from the human seat
  await new Promise(r => setTimeout(r, 60));
  assert(b._holdBy && b._holdBy.has('You'), 'the hold engaged for the human sayer');
  eq(chats.some(c => /Holding/.test(c)), false, 'v0.6.106 anti-flood: a bot that is NOT on turn and has no open ask stays silent -- with N bots seated, N simultaneous "Holding" lines would bury the table (the hold still engaged above, which is what matters)');
  HB.turn(2);
  await new Promise(r => setTimeout(r, 1500));
  eq(passedAt, null, 'a held bot does NOT play its turn (1.5 s in, no pass)');
  say(4);                                                   // It resolves
  const t1 = Date.now();
  while (passedAt === null && Date.now() - t1 < 20000) await new Promise(r => setTimeout(r, 100));
  assert(passedAt !== null, 'released, the bot played the turn and passed through the bridge');
  eq(chats.some(c => /Holding/.test(c)), true, 'CLOSED in bot v0.6.108: this pinned the v0.6.107 gap -- the ack fired only on the fresh empty->held transition, so a hold placed while no bot was relevant was never announced and the human just saw a bot stop. v0.6.108 moved the announcement into _pace\'s wait gate, so the bot that is actually BLOCKED announces. The client-side answer (the v2.6.96 hold badge) stays either way.');
  assert(chats.some(c => /Resuming/.test(c)), 'the release IS announced (the relevant bot is on turn by then)');
  eq(b._holdBy.size, 0, 'the hold set is empty after release');
  b.close();
});

/* === v2.6.108 LIVE: the panel's seam against a REAL bot, not a fake status() === */
testB('v2.6.108 LIVE: status()/step() on a real held bot -- the panel reads the hold, step() releases it, and the turn then completes', async () => {
  const BOT = require('./elysium-bot.js');
  const HB = API.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Stepbot', bot: true }]);
  let passedAt = null; HB.onPass = s => { if (s === 2) passedAt = Date.now(); };
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Stepbot', paceMs: 300, askSecs: 1,
                          transport: HB.dialFor(2, 'Stepbot'), log: () => {} });
  await b.connect();
  const t0 = Date.now();
  while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 4000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2) === true, 'the deal fired');
  await new Promise(r => setTimeout(r, 120));
  // the panel's read path against the live object, BEFORE anything is pending
  API.hotBots[2] = b;
  const idle = API.botPanelRead(b);
  eq(idle.name, 'Stepbot', 'the live status() names the bot');
  eq(idle.canStep, false, 'nothing to step while idle -- the button must be disabled, not merely inert');
  eq(API.botPanelSeats().length, 1, 'the panel sees the seat');
  // put it in a hold from the human seat, exactly as the table would
  Object.keys(HB.seats || {}).forEach(k => HB.toBot(+k, { t: 'say', who: 'You', seat: 1, i: 0 }));
  await new Promise(r => setTimeout(r, 60));
  const held = API.botPanelRead(b);
  eq(held.state, 'held', 'the live bot reports held');
  assert(/hold: You/.test(held.waitingFor), 'and says WHO in table language: ' + JSON.stringify(held.waitingFor));
  eq(held.until, null, 'a hold has no deadline by design -- the panel shows an em-dash, never a made-up number');
  eq(held.step, 'release-hold'); eq(held.canStep, true);
  eq(API.BOT_STEP_LABEL[held.step], 'Release hold', 'the button labels itself from the rung');
  eq(API.botPanelCountdown(held.until, Date.now()), '\u2014');
  HB.turn(2);
  await new Promise(r => setTimeout(r, 900));
  eq(passedAt, null, 'held: the turn does not play (0.9 s in, no pass)');
  // THE PRESS -- through the same method the panel's button calls
  const out = b.step();
  eq(out.did, 'release-hold', 'step() released the hold: ' + JSON.stringify(out));
  eq(b._holdBy.size, 0, 'and the hold set is empty');
  const t1 = Date.now();
  while (passedAt === null && Date.now() - t1 < 20000) await new Promise(r => setTimeout(r, 100));
  assert(passedAt !== null, 'released by the panel, the bot played its turn and passed -- same outcome the table\'s "It resolves" produces');
  const again = b.step();
  eq(again.did, null, 'a second press is a no-op with a reason, never a double release: ' + JSON.stringify(again.why));
  delete API.hotBots[2];
  b.close();
});

/* === v2.6.72 (Johan's two offline finds): the Start gate, and a bot at seat 1 === */
test('offlineReady: Start needs two players, one human, and a deck on every human seat -- and names what is missing', () => {
  API.storeDeck('Ready Deck', 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n');
  const decks = API.loadDecks(); const di = decks.findIndex(d => d.name === 'Ready Deck'); assert(di >= 0, 'fixture deck saved');
  API.offlineCfg = [{ name: 'You', deckIdx: -1 }];
  eq(API.offlineReady().ok, false, 'one seat is not a table');
  API.offlineCfg = [{ name: 'You', deckIdx: -1 }, { name: 'Bram', deckIdx: -1 }];
  const r1 = API.offlineReady(); eq(r1.ok, false); assert(/Pick a deck for: You, Bram/.test(r1.why), 'names every human seat without a deck');
  API.offlineCfg = [{ name: 'You', deckIdx: di }, { name: 'Bram', deckIdx: -1, botP: 'experienced' }];
  eq(API.offlineReady().ok, true, 'a human with a deck plus a bot (bots always carry a deck) is ready');
  API.offlineCfg = [{ name: 'One', deckIdx: -1, botP: 'expert' }, { name: 'Two', deckIdx: -1, botP: 'novice' }];
  const r2 = API.offlineReady(); eq(r2.ok, false); assert(/human/.test(r2.why), 'an all-bot table is refused (that is the arena)');
  API.offlineCfg = [{ name: 'Bot', deckIdx: -1, botP: 'expert' }, { name: 'You', deckIdx: di }];
  eq(API.offlineReady().ok, true, 'a bot at seat 1 with a human at seat 2 is ready');
});
test('startHotseat with a bot at seat 1 activates the first HUMAN (net.you, mySeat) while turn 1 still belongs to seat 1', () => {
  const deck = 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n';
  API.offlineCfg = [{ name: 'Bot', deckIdx: -1, botP: 'expert' }, { name: 'You', deckIdx: 0 }];
  API.startHotseat([{ name: 'Bot', bot: true, deckText: deck }, { name: 'You', deckText: deck }], 'structured');
  eq(API.net.you, 'You', 'the device holder is the first human, not seat 1');
  eq(API.net.turnSeat, 1, 'turn 1 is seat 1\'s -- the bot\'s -- the opening sweep will play it');
  assert(API.net.roster[0].bot === true && API.net.roster[1].host === true, 'roster carries the bot flag; the human is the host');
  assert(API.net.boards[1] && !API.net.boards[2], 'seat 1 has a pub (placeholder until the bot pushes); the active human seat has none');
  eq(API.hotNextHuman(2), 2, 'with one human, the next human after them is themselves (a full ring of bots between)');
  API.offlineCfg = [];
});

/* === v2.6.74: LITE MODE + the card database on by default + the alpha pill === */
test('v2.6.74: uiFirstRunMode -- a first visit on a SERVED page starts in Lite; file:// and localhost start in Full', () => {
  eq(API.uiFirstRunMode('https:', 'elysium.cards'), 'lite', 'the website');
  eq(API.uiFirstRunMode('https:', 'wild-name.trycloudflare.com'), 'lite', 'a tunnel');
  eq(API.uiFirstRunMode('http:', '192.168.1.42:8123'), 'lite', 'a LAN host');
  eq(API.uiFirstRunMode('file:', ''), 'full', 'the double-clicked download');
  eq(API.uiFirstRunMode('http:', 'localhost:8123'), 'full', 'the host on their own machine');
  eq(API.uiFirstRunMode('http:', '127.0.0.1'), 'full');
  eq(API.uiFirstRunMode(undefined, undefined), 'full', 'garbage in -> the safe default');
});
test('v2.6.74: the card database is ON for a fresh install, migrated ON once for a pre-flag install, and left OFF for an install that opted out after the flag', () => {
  const KEY = 'elysium.convenience';
  const fresh = loadClient(CLIENT);
  eq(fresh.conv.cardDB, true, 'fresh default'); eq(fresh.conv.dbDefault, true, 'the flag rides from the literal');
  const old = loadClient(CLIENT, { storage: { [KEY]: JSON.stringify({ cardDB: false, anim: 'on' }) } });   // a 2.6.73 install that never enabled the database
  eq(old.conv.cardDB, true, 'pre-flag install: migrated on once'); eq(old.conv.anim, 'on', 'the rest of the stored settings survive the migration');
  const opted = loadClient(CLIENT, { storage: { [KEY]: JSON.stringify({ cardDB: false, dbDefault: true }) } });
  eq(opted.conv.cardDB, false, 'an install that turned the database off AFTER the flag is respected');
});
test('v2.6.74: the first-visit rule reads the stored settings, not the page -- a returning visitor on the website keeps Full; a stored mode round-trips', () => {
  const KEY = 'elysium.convenience';
  const first = loadClient(CLIENT, { location: { protocol: 'https:', host: 'elysium.cards', href: 'https://elysium.cards/' } });
  eq(first.conv.uiMode, 'lite', 'nothing stored + the website = Lite');
  eq(first.uiMode(), 'lite'); eq(first.uiLite(), true);
  const back = loadClient(CLIENT, { location: { protocol: 'https:', host: 'elysium.cards' }, storage: { [KEY]: JSON.stringify({ anim: 'on' }) } });
  eq(back.conv.uiMode, 'full', 'a returning visitor (any stored settings, no uiMode) stays in Full -- existing players see no change');
  const stored = loadClient(CLIENT, { storage: { [KEY]: JSON.stringify({ uiMode: 'lite', modeHintDone: true, uiProf: { full: { anim: 'mine', pco: 'all', sfxVol: 70, junk: 1 }, lite: 'garbage' } }) } });
  eq(stored.conv.uiMode, 'lite', 'the mode you had last time'); eq(stored.conv.modeHintDone, true);
  eq(JSON.stringify(stored.conv.uiProf), JSON.stringify({ full: { anim: 'mine', pco: 'all', sfxVol: 70 } }), 'stored profiles are sanitised to the trio (unknown keys dropped, a non-object dropped)');
  const bad = loadClient(CLIENT, { storage: { [KEY]: JSON.stringify({ uiMode: 'nope' }) } });
  eq(bad.conv.uiMode, 'full', 'an illegal stored mode falls back to Full');
  eq(API.conv.uiMode, 'full', 'the harness default (http://localhost, nothing stored) boots Full');
});
test('v2.6.74: uiProfileSwap remembers the anim/pco/sfx trio PER MODE -- a switch never clobbers what you set in the other mode', () => {
  const F = loadClient(CLIENT); const c = F.conv;
  c.uiMode = 'full'; c.anim = 'on'; c.pco = 'mine'; c.sfxVol = 40;
  eq(F.uiProfileSwap('full', 'full'), false, 'same mode: a no-op'); eq(c.sfxVol, 40);
  eq(F.uiProfileSwap('full', 'lite'), true);
  eq(c.anim, 'all', 'Lite preset: animations all hidden'); eq(c.pco, 'all', 'Lite preset: player colours all hidden'); eq(c.sfxVol, 0, 'Lite preset: sound off');
  eq(JSON.stringify(c.uiProf.full), JSON.stringify({ anim: 'on', pco: 'mine', sfxVol: 40 }), 'the Full trio was remembered on the way out');
  c.sfxVol = 25;                                                   // the player turns sound on while in Lite
  F.uiProfileSwap('lite', 'full');
  eq(c.anim, 'on'); eq(c.pco, 'mine'); eq(c.sfxVol, 40, 'back in Full: exactly the values Full had');
  F.uiProfileSwap('full', 'lite');
  eq(c.sfxVol, 25, 'back in Lite: the Lite-time change was remembered, the preset did not overwrite it');
  eq(c.anim, 'all');
  const G = loadClient(CLIENT); G.conv.uiMode = 'lite'; G.conv.anim = 'all'; G.conv.pco = 'all'; G.conv.sfxVol = 0;
  G.uiProfileSwap('lite', 'full');                                 // a first-visit Lite player switching to Full for the first time
  eq(G.conv.anim, 'on'); eq(G.conv.pco, 'mine'); eq(G.conv.sfxVol, 0, 'no Full memory yet -> the literal defaults, not the Lite values');
  eq(JSON.stringify(F.UI_PRESET.lite), JSON.stringify({ anim: 'all', pco: 'all', sfxVol: 0 }));
});
test('v2.6.75: uiMode / uiSetMode -- opening the tutorial in Lite SWITCHES to Full for real (trio included, you stay), and the switch refuses inside a lobby or a room', () => {
  const F = loadClient(CLIENT);
  eq(F.uiMode(), 'full', 'harness default');
  eq(F.uiSetMode('lite'), true); eq(F.conv.uiMode, 'lite'); eq(F.uiMode(), 'lite');
  eq(F.conv.anim, 'all', 'the switch applied the Lite trio');
  F.openTutorial();                                                // from the menu, the only tutorial entry Lite has
  eq(F.conv.uiMode, 'full', 'the tutorial is a Full thing: a REAL switch'); eq(F.uiMode(), 'full');
  eq(F.conv.anim, 'on', 'the Full trio is back -- the tutorial shows what it talks about (v2.6.74\'s presentation-only lift did not)');
  F.tutEnd();
  eq(F.conv.uiMode, 'full', 'and you stay in Full afterwards (the pill takes you back)');
  eq(F.uiSetMode('lite'), true);
  F.net.lobby = true;
  eq(F.uiSetMode('full'), false, 'refused inside a lobby'); eq(F.conv.uiMode, 'lite');
  F.net.lobby = false; F.net.status = 'in';
  eq(F.uiSetMode('full'), false, 'refused inside a room'); eq(F.conv.uiMode, 'lite');
  F.net.status = 'off';
  eq(F.uiSetMode('full'), true); eq(F.conv.uiMode, 'full'); eq(F.conv.anim, 'on', 'the remembered Full trio is back');
  eq(F.uiSetMode('bogus'), true, 'an unknown mode name means Full'); eq(F.conv.uiMode, 'full');
});
test('v2.6.74: mpLiteAddr keeps a served host and falls back to elysium.cards for an address-less client (file://, no memory)', () => {
  eq(API.mpLiteAddr('elysium.cards'), 'elysium.cards', 'the https page host, as openMP filled it');
  eq(API.mpLiteAddr('https://friend.trycloudflare.com'), 'https://friend.trycloudflare.com');
  eq(API.mpLiteAddr(' 192.168.1.42:8123 '), '192.168.1.42:8123', 'trimmed, otherwise untouched');
  eq(API.mpLiteAddr(''), 'https://elysium.cards'); eq(API.mpLiteAddr('   '), 'https://elysium.cards'); eq(API.mpLiteAddr(undefined), 'https://elysium.cards');
});
test('v2.6.74/75: the welcome KRCG block and its two tutorial steps are gone; the Lite entry points, the tutorial switch and the Tournament-lock default are in the file', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  for (const dead of ['id="btnEmptyDB"', 'id="btnEmptyImg"', 'id="emptyKrcg"', "id:'intro-db'", "id:'intro-img'", "$('#btnEmptyDB')", "$('#btnEmptyImg')"])
    eq(html.indexOf(dead), -1, dead + ' should be gone (the database is on by default)');
  for (const live of ['id="modeToggle"', 'id="modeHint"', 'id="btnEmptyCreate"', 'id="btnEmptyJoin"', 'id="mpGsToggle"', 'id="offAlphaNote"', 'id="emptyPlayLine"', 'id="emptyPlayRow"', 'id="emptyToolRow"'])
    assert(html.indexOf(live) > 0, live + ' missing');
  assert(html.indexOf('body.lite #emptyToolRow, body.lite #emptyPlayLine, body.lite #btnEmptyOffline') > 0, 'v2.6.85: Lite hides the whole tool row (Settings / Deck Lab / Tutorial) -- the card is Create + Join');
  for (const live of [])
    assert(html.indexOf(live) > 0, live + ' missing');
  eq(html.indexOf('id="mpTournLock"'), -1, 'v2.6.116: the Tournament lock checkbox is gone -- the lock is always on');
  const ot = html.slice(html.indexOf('function openTutorial(){'), html.indexOf('function openTutorial(){') + 400);
  assert(/uiSetMode\('full'/.test(ot), 'openTutorial switches to Full (v2.6.75)');
  eq((html.match(/uiLift\(/g) || []).length, 0, 'the v2.6.74 presentation-only lift is gone');
  // every Lite-hidden welcome/lobby id is a tutorial target somewhere -> the switch is load-bearing, not decorative
  const i = html.indexOf('const TUT_SECTIONS = {'), j = html.indexOf('function tutVis(el)');
  const targets = html.slice(i, j);
  for (const id of ['btnEmptyDeckLab', 'btnEmptyCreate', 'btnEmptyOffline', 'lobImport'])
    assert(targets.indexOf("$('#" + id + "')") > 0, 'the tutorial still spotlights #' + id + ' -- the lift stays load-bearing');
});
test('v2.6.74/80: the Create/Join dialog -- two halves in both modes, the Game settings and Local server folds, Lite hides only .mpFull, the referee row', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const dlg = html.slice(html.indexOf('<div class="modal" id="mpModal">'), html.indexOf('<div class="modal" id="lobbyModal">'));
  for (const f of ['Server address', 'Server password'])
    assert(dlg.indexOf('<div class="mpfield mpFull mpSrv"><label>' + f + '</label>') > 0, f + ' lives in the Full-only Local server fold');
  assert(dlg.indexOf('<div class="mpfield mpFull mpSrv mpCreateOnly"><label>Server referee key</label><input id="mpAdmin"') > 0, 'the operator key (--create-policy admin) sits in the Local server fold, create side');
  assert(dlg.indexOf('<div class="mpfield mpCreateOnly mpGs mpFull"><label>Referee password</label><input id="mpRefRoom"') > 0, 'v2.6.83: the TABLE referee password is a Game settings field (Full)');
  for (const f of ['Match length', 'Reaction timer'])
    assert(dlg.indexOf('<div class="mpfield mpCreateOnly mpGs"><label>' + f + '</label>') > 0, f + ' folds under Game settings in both modes');
  for (const f of ['Board style', 'Helpers'])
    assert(dlg.indexOf('<div class="mpfield mpCreateOnly mpGs mpFull"><label>' + f + '</label>') > 0, f + ' folds under Game settings, Full only');
  assert(/tournLock:true,/.test(html) && !/#mpTournLock'\)\.checked/.test(html), 'v2.6.116: mpCreate sends tournLock:true for every room and nothing reads a checkbox');
  assert(/class="mpcheck mpCreateOnly mpGs"><input type="checkbox" id="mpChat" checked/.test(dlg) && /class="mpcheck mpCreateOnly mpGs"><input type="checkbox" id="mpSpecChat" checked/.test(dlg), 'chat folds in both modes');
  assert(/class="mpcheck mpJoinOnly"><input type="checkbox" id="mpSpect"/.test(dlg), 'spectator is join-only, both modes');
  assert(/class="mpcheck mpJoinOnly mpFull" id="mpRefRow"><input type="checkbox" id="mpRef"/.test(dlg), 'Join as referee: join-only, Full only');
  assert(/class="mpfield mpJoinOnly mpFull mpRefPass"><label>Referee password<\/label><input id="mpRefPass"/.test(dlg), 'the referee password row follows the checkbox');
  eq(dlg.indexOf('mpAnon'), -1, "'Hide my name' is parked (kodarkivering.md)");
  eq(dlg.indexOf('Admin password'), -1, 'Admin reads Referee everywhere in the dialog');
  assert(/id="mpGsToggle"/.test(dlg) && /id="mpSrvToggle"/.test(dlg), 'both fold buttons');
  assert(/class="btn primary mpJoinOnly" id="mpJoin"/.test(dlg) && /class="btn primary mpCreateOnly" id="mpCreate"/.test(dlg), 'the footer buttons follow their halves');
  assert(/id="mpRooms" class="mpJoinOnly"/.test(dlg) && /<div class="mpJoinOnly" style="margin:8px 0 4px"><button class="btn" id="mpBrowse"/.test(dlg), 'the room list is join-only');
  eq(dlg.indexOf('<p class="note mpFull">'), -1, 'the long note is gone');
  const css = html.slice(0, html.indexOf('<script'));
  for (const sel of ['body.lite #mpModal .mpFull', '#mpModal[data-mp="create"] .mpJoinOnly, #mpModal[data-mp="join"] .mpCreateOnly', '#mpModal:not(.gsOpen) .mpGs, #mpModal:not(.srvOpen) .mpSrv', '#mpModal:not(.refOn) .mpRefPass', 'body:not(.lite) .liteOnly'])
    assert(css.indexOf(sel) > 0, 'missing CSS gate: ' + sel);
  eq(html.indexOf('id="btnEmptyOnline"'), -1, 'Play online is gone from the start screen');
  assert(html.indexOf("{label:'Create game', fn:()=>openMP('create')},   // v2.6.80") > 0, 'Full menu: Create game / Join game');
});
test('v2.6.74: the new conv keys ride the B-63 dump as scalars (uiProf is an object and is skipped), within the 48-entry cap', () => {
  const F = loadClient(CLIENT); const c = F.conv;
  let n = 0; for (const k in c) { const v = c[k]; if (typeof v === 'boolean' || typeof v === 'number' || typeof v === 'string') n++; }
  n += 2;                                                          // tutDoneN + localImgAuto ride too
  assert(n <= 48, 'dump.env.settings would exceed the server cap: ' + n);
  eq(typeof c.uiMode, 'string'); eq(typeof c.dbDefault, 'boolean'); eq(typeof c.modeHintDone, 'boolean'); eq(typeof c.uiProf, 'object');
});

/* === v2.6.76: cache-first catalog (one fetch a week, not one per start) + the reconnect guard === */
test('v2.6.76: vtesStale -- a cached catalog younger than a week is fresh, older or unstamped is stale', () => {
  const W = API.VTES_MAX_AGE_MS; eq(W, 7 * 24 * 3600 * 1000, 'a week');
  const now = 1_800_000_000_000;
  eq(API.vtesStale(now - 1000, now), false, 'just cached');
  eq(API.vtesStale(now - W + 1, now), false, 'six days and change');
  eq(API.vtesStale(now - W - 1, now), true, 'a week and a moment');
  eq(API.vtesStale(undefined, now), true, 'no timestamp (a pre-ts cache record) is stale');
  eq(API.vtesStale(0, now), true); eq(API.vtesStale('yesterday', now), true);
});
testA('v2.6.76: loadCardDB is cache-first -- with no IndexedDB it resolves to the fetch chain without throwing, and the source asks the cache BEFORE any fetch', async () => {
  const c = await API.vtesCached(); eq(c, null, 'no indexedDB under the harness reads as no cache, never a rejection');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const body = html.slice(html.indexOf('function loadCardDB(){'), html.indexOf('function _loadCardDBFetch(){'));
  assert(body.indexOf('vtesCached()') > 0 && body.indexOf('fetch(') < 0, 'loadCardDB itself never fetches -- the cache decides');
  assert(/conv\.jsonSync && vtesStale\(/.test(body), 'the network is asked only when sync is on AND the copy is stale');
  eq(html.indexOf('_loadCardDBNet'), -1, 'the old sync-off-only cache branch is gone (cache-first is unconditional now)');
  const refresh = html.slice(html.indexOf("$('#jsonDlBtn').addEventListener('click'"), html.indexOf("$('#jsonDlBtn').addEventListener('click'") + 300);
  assert(/fetchVtesJson\(\)/.test(refresh) || (/vtesRefresh\(\)/.test(refresh) && /function vtesRefresh\(\)\{[^}]*fetchVtesJson\(\)/.test(html)), 'the Settings Refresh button still forces a fetch (v2.6.170: through vtesRefresh, same intent)');
});
test('v2.6.76: Join game in Lite does not auto-list rooms during a reconnect (it would replace the rejoin socket)', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const om = html.slice(html.indexOf('function openMP(flavor){'), html.indexOf("$('#mpCreate').addEventListener('click',mpCreate);"));
  assert(/_fl==='join' && net\.status!=='re'\) mpBrowse\(\)/.test(om), 'the auto-list is guarded on net.status !== re');
});

/* === v2.6.77: the ? explainer beside the pill === */
test('v2.6.77: the ? explainer toggles, opening it counts the first-visit welcome as seen, and the markup carries both bubble bodies', () => {
  const F = loadClient(CLIENT);
  eq(F.modeHelpOpen, false); eq(F.conv.modeHintDone, false, 'fresh: the welcome has not been seen');
  eq(F.modeHelpToggle(), true, 'click ? -> open'); eq(F.conv.modeHintDone, true, 'opening the explainer counts as having seen the welcome');
  eq(F.modeHelpToggle(), false, 'click ? again -> closed');
  eq(F.modeHelpToggle(true), true); eq(F.modeHelpToggle(false), false, 'explicit on/off (Got it, Esc)');
  eq(F.uiMode(), 'full', 'the explainer is not Lite-gated -- it opened in Full');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  for (const id of ['id="modeHelp"', 'id="modeHintMore"', 'id="modeHintClose"', 'class="mhShort"', 'class="mhLong"', 'id="modeCtl"']) assert(html.indexOf(id) > 0, id + ' missing');
  assert(html.indexOf('Welcome to Elysium') > 0 && html.indexOf('perfect for getting a game going right away') > 0, 'the compact first-visit wording');
  assert(html.indexOf("if(e.key==='Escape' && _modeHelpOpen)") > 0, 'Esc closes the explainer');
});

/* === v2.6.78: Full tables tagged in the room list, Lite-shaped first in Lite === */
test('v2.6.78: roomIsLiteShaped / roomTags / roomFullNote -- only a Structured board or forced-on helpers deviate; an old server (no keys) is Lite-shaped', () => {
  const A = { room:'a', board:'classic', helpers:'tournament' }, B = { room:'b', board:'structured', helpers:'tournament' };
  const C = { room:'c', board:'classic', helpers:'all' }, D = { room:'d', board:'classic', helpers:'local' }, E = { room:'e' };
  eq(API.roomIsLiteShaped(A), true); eq(API.roomIsLiteShaped(B), false); eq(API.roomIsLiteShaped(C), false);
  eq(API.roomIsLiteShaped(D), true, "a 'local' policy is Lite-shaped in effect -- the Lite player's own tournament setting applies");
  eq(API.roomIsLiteShaped(E), true, 'a pre-2.6.33 server sends no keys: never tagged, never shouted at');
  eq(JSON.stringify(API.roomTags(A)), '[]'); eq(JSON.stringify(API.roomTags(B)), '["Structured"]'); eq(JSON.stringify(API.roomTags(C)), '["Helpers on"]');
  eq(JSON.stringify(API.roomTags({ board:'structured', helpers:'all' })), '["Structured","Helpers on"]'); eq(JSON.stringify(API.roomTags(E)), '[]');
  eq(API.roomFullNote(A), ''); assert(/Joining a Full table/.test(API.roomFullNote(B)) && /structured/.test(API.roomFullNote(B)), 'the Lite join toast names the deviation');
});
test('v2.6.78: roomListOrder -- Full keeps the server order; Lite puts Lite-shaped tables first inside the lobby / playing groups, stably', () => {
  const rooms = [ { room:'L1', started:false, board:'structured', helpers:'all' }, { room:'L2', started:false, board:'classic', helpers:'tournament' },
                  { room:'L3', started:false, board:'classic', helpers:'all' }, { room:'L4', started:false, board:'classic', helpers:'local' },
                  { room:'P1', started:true, board:'structured' }, { room:'P2', started:true, board:'classic', helpers:'tournament' } ];
  const names = (l) => l.map(r => r.room).join(',');
  eq(names(API.roomListOrder(rooms, false)), 'L1,L2,L3,L4,P1,P2', 'Full: untouched');
  eq(names(API.roomListOrder(rooms, true)), 'L2,L4,L1,L3,P2,P1', 'Lite: Lite-shaped first within each group, original order otherwise');
  eq(rooms[0].room, 'L1', 'the input array is not mutated');
  eq(names(API.roomListOrder([], true)), ''); eq(names(API.roomListOrder(undefined, true)), '');
});

/* === v2.6.79: the lobby is a lobby -- in-game chrome hides on an idle table === */
test('v2.6.79: tableIdle -- empty table + no hotseat game + no room = idle; a room or a card on the table ends it; the CSS gate and both call sites exist', () => {
  const F = loadClient(CLIENT);
  eq(F.tableIdle(), true, 'fresh boot: the start-screen lobby');
  F.syncIdleUI();                                                  // must not throw under the stubs
  F.net.status = 'in'; eq(F.tableIdle(), false, 'in a room (even the lobby stage) the chrome is back'); F.net.status = 'off';
  eq(F.tableIdle(), true);
  F.state.cards.set('x1', { id:'x1', zone:'hand' }); eq(F.tableIdle(), false, 'a solo-loaded deck is a table again'); F.state.cards.delete('x1');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('body.idle aside, body.idle #playedTab, body.idle #readyTab, body.idle #statsDock, body.idle #phases, body.idle #btnTarget, body.idle #btnHoldOn, body.idle #btnDecide, body.idle #btnUndo, body.idle #deckName{display:none !important}') > 0, 'the idle CSS gate (v2.6.84: + the Table tab/dock)');
  eq(html.indexOf('body.idle #btnMenu'), -1, 'Menu is never hidden');
  const lay = html.slice(html.indexOf('function layout(){'), html.indexOf('function layout(){') + 80);
  assert(/syncIdleUI\(\)/.test(lay), 'layout() syncs the lobby chrome');
  const sw = html.slice(html.indexOf('function syncWelcome(){'), html.indexOf('function syncWelcome(){') + 1200);
  assert(/syncIdleUI\(\)/.test(sw), 'syncWelcome() syncs it too');
  // the tutorial spotlights header tools only inside chapters that run on a live table (the classic ones and the lobby chapter after Start) -- never on the idle welcome
  const intro = html.slice(html.indexOf('  introduction: {'), html.indexOf('  decklab: {'));
  for (const id of ['btnTarget', 'btnHoldOn', 'btnDecide', 'btnUndo', 'playedTab', 'readyTab', 'statsTab', 'phases', 'asideToggle']) eq(intro.indexOf("$('#" + id + "')"), -1, 'the introduction chapter must not spotlight #' + id + ' (hidden at the lobby)');
});

/* === v2.6.80: Create / Join in Full, folds, referee === */
test('v2.6.80/83: mpSetFlavor / mpFold / mpRefSync -- flavours in both modes, a referee is a spectator with the room key on the join, the list request carries no key, the client gates open for net.isRef', () => {
  const F = loadClient(CLIENT);
  eq(F.mpSetFlavor('join'), undefined); eq(F.mpFold('gs', true), true); eq(F.mpFold('gs', false), false); eq(F.mpFold('srv', true), true);   // explicit on/off (the fold state lives on the modal element; the harness classList is write-only, so toggle semantics are a browser check)
  F.mpSetFlavor('create');
  F.mpRefSync();                                                    // must not throw; the checkbox stub is written, not read
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const j = html.slice(html.indexOf('function mpJoin(){'), html.indexOf('function mpJoin(){') + 1400);
  assert(/spect:\(_ref\?true:\$\('#mpSpect'\)\.checked\)/.test(j), 'a referee joins as spectator, always');
  assert(/refPass:_ref\|\|undefined/.test(j) && j.indexOf("t:'hello'") < 0, 'v2.6.83: the room referee password rides the join itself, never a hello');
  eq(j.indexOf('anon:'), -1, 'anon is gone from join');
  const c = html.slice(html.indexOf('function mpCreate(){'), html.indexOf('function mpJoin(){'));
  eq(c.indexOf('anon:'), -1, 'anon is gone from create');
  const rl = html.slice(html.indexOf('  roomList(m){'), html.indexOf('  roomList(m){') + 1600);
  assert(/r\.ref\?' <span title="This table has a referee password">/.test(rl), 'v2.6.83: rooms with a referee password carry the scale in the list');
  eq(rl.indexOf('net.srvRef'), -1, 'the srv-2.6.34 server-level flag is gone');
  for (const gate of ["(inRoom() && (net.isHost||net.isRef))", "if(net.isHost||net.isRef){", "const _isHost = localTable || (inRoom() && (net.isHost||net.isRef))", "net.spect=!!m.spect; net.isRef=!!m.ref;"]) assert(html.indexOf(gate) > 0, 'v2.6.83 client gate missing: ' + gate);
  const b = html.slice(html.indexOf('function mpBrowse(){'), html.indexOf('function mpBrowse(){') + 900);
  assert(b.indexOf('admin:') < 0 && b.indexOf("$('#mpAdmin')") < 0 && b.indexOf("$('#mpRefPass')") < 0, 'v2.6.82/83: the list request carries NO key (a stale wrong key would strike the IP on every automatic listing)');
  assert(/refPass:\$\('#mpRefRoom'\)\.value\|\|undefined/.test(c), 'v2.6.83: create sends the table referee password');
  assert(/if\(\$\('#mpRef'\)\.checked && !_ref\)\{ toast\('Enter the referee password'\)/.test(j), 'v2.6.82: referee ticked with an empty key toasts, never a silent spectator join');
});
test('v2.6.80: the online tutorial chapters target only fields that live in the half they open, and open folds before spotlighting folded fields', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const dlg = html.slice(html.indexOf('<div class="modal" id="mpModal">'), html.indexOf('<div class="modal" id="lobbyModal">'));
  const half = (id) => { const m = dlg.match(new RegExp('<[a-z]+ class="([^"]*)"[^>]*id="' + id + '"')); if (m) return m[1]; const m2 = dlg.match(new RegExp('class="([^"]*)"><label>[^<]*</label><(?:input|select) id="' + id + '"')); return m2 ? m2[1] : ''; };
  const steps = (sec) => { const i = html.indexOf("  '" + sec + "': {"); const j = html.indexOf('\n  },\n', i); return html.slice(i, j); };
  const joinSteps = steps('online-join'), hostSteps = steps('online-hosting');
  for (const id of ['mpAddr', 'mpName', 'mpBrowse', 'mpRoom', 'mpSrvPass', 'mpSpect']) assert(joinSteps.indexOf("$('#" + id + "')") > 0, 'join chapter spotlights #' + id);
  assert(joinSteps.indexOf("mpSetFlavor('join')") > 0, 'join chapter opens the Join half');
  eq(half('mpSpect').indexOf('mpCreateOnly'), -1, 'nothing join-only is create-only');
  for (const id of ['mpAddr', 'mpSrvPass']) assert(half(id).indexOf('mpSrv') >= 0 && joinSteps.indexOf("onEnter:function(){ mpFold('srv', true); }") > 0, '#' + id + ' is in the Local server fold and the chapter opens it');
  assert(hostSteps.indexOf("mpSetFlavor('create')") > 0 && hostSteps.indexOf("mpFold('gs', true)") > 0 && hostSteps.indexOf("mpFold('srv', true)") > 0, 'host chapter opens the Create half and both folds');
  for (const id of ['mpTime', 'mpBoard', 'mpHelpers', 'mpRefRoom', 'mpChat', 'mpCreate']) assert(hostSteps.indexOf("$('#" + id + "')") > 0, 'host chapter spotlights #' + id);
  eq(hostSteps.indexOf("oh-tournlock"), -1, 'v2.6.116: no tutorial stop for a checkbox that no longer exists');
  assert(hostSteps.indexOf('Tournament lock</b> (the') > 0, 'the lock is explained in the Helpers stop instead');
  eq(hostSteps.indexOf("$('#mpAdmin')"), -1, 'v2.6.83: the operator key is not a tutorial stop any more (the table referee password is)');
  eq(hostSteps.indexOf("$('#mpBrowse')"), -1, 'the host chapter no longer spotlights the room list (join-only now)');
  assert(hostSteps.indexOf("{ id:'oh-join'") > 0 && hostSteps.slice(hostSteps.indexOf("{ id:'oh-join'")).indexOf("mpSetFlavor('join')") > 0, 'oh-join switches to the Join half before spotlighting #mpJoin');
  eq(html.indexOf("target:()=>$('#btnEmptyOnline')"), -1, 'no chapter targets the retired Play online button');
});

/* === v2.6.86: the Settings overhaul === */
test('v2.6.86: Settings -- five sections, every control id still present exactly once, an Advanced fold per section (button immediately before its box), and no description over 100 characters', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const m = html.slice(html.indexOf('<div class="modal" id="settingsModal">'), html.indexOf('<div class="modal" id="logModal">'));
  eq((m.match(/class="set-section"/g) || []).length, 6, 'six sections (v2.6.87: + Fixed controls at the bottom)');
  for (const h of ['Table', 'Play helpers', 'Files &amp; storage', 'Sound', 'Shortcuts', 'Fixed controls', 'Table policy (host)']) assert(m.indexOf('>' + h + '</div>') > 0, 'section heading ' + h);
  const ids = ['convCardDB', 'jsonCacheInfo', 'jsonDlBtn', 'jsonFileBtn', 'jsonFile', 'jsonSyncToggle', 'imgCacheToggle', 'localImgHelpBtn', 'localImgToggle', 'localImgHelp', 'imgSyncRow', 'imgSyncToggle', 'imgFmt', 'imgDlAll', 'imgDlDeck', 'imgDlGame', 'imgProgressRow', 'imgProgressText', 'imgProgressBar', 'imgCancel', 'imgCacheInfo', 'imgPersist', 'imgClear', 'imgPersistInfo', 'imgPersistText', 'storageSaveInfo', 'storageSaveClear', 'autosaveMode', 'storageDeckInfo', 'storageDeckClear', 'storageSettingsInfo', 'storageSettingsReset', 'storageTotalInfo', 'storageNuke', 'convLegalDeck', 'convLegalCards', 'helperBanner', 'convTournament', 'helperOn', 'helperUnlock', 'helperCounts', 'helperPass', 'helperWarn', 'helperEdge', 'helperHand', 'helperHandReminder', 'helperPathBlood', 'helperResBlock', 'helperResVote', 'helperResCombat', 'helperModeChoice', 'helperHostBox', 'helperTournament', 'helperAllowLocal', 'convPredator', 'convAutoLock', 'convEdgeToken', 'convCardTip', 'convErrPing', 'convHoverPreview', 'convShowWelcome', 'convL3collapse', 'convPlayedSort', 'convAvrResolveClear', 'convAnim', 'animSpeedDn', 'animSpeedVal', 'animSpeedUp', 'convDrawClick', 'convDockDrag', 'convTouchUI', 'convPco', 'convPcoNeutral', 'convPoolColor', 'brightness', 'brightVal', 'uiBrightness', 'uiBrightVal', 'sfxVol', 'sfxVolVal', 'sfxAdvGrid', 'setMouse', 'convShiftPeek', 'setBasic', 'advToggle', 'setAdv', 'keysReset', 'settingsSave', 'settingsLoad', 'settingsClose'];
  for (const id of ids) eq((m.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, 'control #' + id + ' exactly once');
  eq((m.match(/class="btn set-advbtn"/g) || []).length, 5, 'four Advanced folds + the Fixed controls fold (Shortcuts keeps its own advanced toggle)');
  assert(m.indexOf('data-label="Show fixed controls"') > 0 && m.lastIndexOf('class="set-section"') < m.indexOf('>Fixed controls</div>'), 'v2.6.87: Fixed controls is the LAST section and carries its own fold label');
  eq((m.match(/class="btn set-advbtn"[^>]*>[^<]*<\/button>\s*<div class="set-adv" hidden>/g) || []).length, 5, 'each fold button is immediately followed by its box (setAdvToggle reads nextElementSibling)');
  const sls = (m.match(/<span class="sl"[^>]*>[\s\S]*?<\/span>/g) || []).map(x => x.replace(/<[^>]+>/g, '').replace(/&[a-z]+;|&#\d+;/g, 'x').trim());
  assert(sls.length >= 50, 'the rows are there: ' + sls.length);
  const long = sls.filter(t => t.length > 100);
  eq(long.length, 0, 'every description is one short line: ' + JSON.stringify(long));
  assert(html.indexOf('.set-adv[hidden]{display:none}') > 0, 'the class-beats-[hidden] guard for the fold box');
  assert(html.indexOf("document.querySelectorAll('#settingsModal .set-advbtn').forEach(b=>b.addEventListener('click',()=>setAdvToggle(b)))") > 0, 'the fold buttons are wired');
  eq(API.setAdvToggle(null), false, 'a missing button/box is a no-op');
});

/* === v2.6.88: three basic shortcuts + the ? text === */
test('v2.6.88: Target, Lock/unlock selected and Discard hovered card are basic shortcuts (still T / L / X); the ? explainer carries the new wording', () => {
  const A = API.ACTIONS; assert(Array.isArray(A) && A.length > 20, 'ACTIONS exposed');
  const by = {}; for (const a of A) by[a.id] = a;
  for (const [id, key] of [['target', 'T'], ['lockSel', 'L'], ['ashHover', 'X']]) { eq(by[id].grp, 'basic', id + ' is basic'); eq(by[id].def, key, id + ' keeps its default key'); }
  eq(A.filter(a => a.grp === 'basic').length, 9, 'nine basic rows (5 + the 3 promoted + v2.6.193: the Stage\'s red button)'); eq(A.find(a => a.id === 'stageMain').grp, 'basic');
  eq(A.filter(a => a.id === 'target').length, 1, 'no duplicate rows after the move');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('online play on a Classic open table with imported decks') > 0 && html.indexOf('engage with the more unique aspects of the client') > 0, 'the ? explainer wording');
});

/* === v2.6.89: dialogs fit the window === */
test('v2.6.89/90: every modal body can shrink inside the 84vh flex column, the welcome card scrolls, and the ? explainer is a fixed bubble clamped to the viewport', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const css = html.slice(0, html.indexOf('<script'));
  assert(/\.modal \.mbody, #labLoadModal \.mbody\{[^}]*flex:1 1 auto; min-height:0/.test(css), 'mbody: flex + min-height:0 (a flex child defaults to min-height:auto and refuses to shrink)');
  assert(/\.modal, #labLoadModal\{\s*width:min\(680px, 92vw\); max-height:84vh; display:none; flex-direction:column;/.test(css), 'the modal cap is still 84vh in a flex column');
  assert(/#empty\{[^}]*overflow:auto/.test(css) && /#empty \.inner\{position:relative; max-height:calc\(100% - 32px\); overflow:auto/.test(css), 'the welcome card scrolls rather than bleeding');
  assert(/#modeHint\{position:fixed; width:282px; max-width:calc\(100vw - 16px\); overflow:auto;/.test(css), 'v2.6.90: the explainer is a fixed bubble clamped to the viewport');
  assert(html.indexOf("window.addEventListener('resize', modeHintPlace);") > 0 && /function modeHintPlace\(\)/.test(html), 'modeHintPlace exists and follows resizes');
  const empty = html.slice(html.indexOf('<div id="empty">'), html.indexOf('</main>'));
  assert(empty.indexOf('<div id="modeHint"') > empty.indexOf('id="emptyHide"'), 'the bubble lives in #empty AFTER the card (outside its backdrop-filter, which would pin a fixed child)');
});

/* === v2.6.91: the Settings header names the mode + Reset to the mode's defaults; the offline 1v1 find === */
test('v2.6.91: settingsDefaults -- Full IS the literal, Lite differs only in UI_PRESET\'s trio, the profile shape is complete', () => {
  const F = API.settingsDefaults('full'), L = API.settingsDefaults('lite');
  for (const k of API.SETTINGS_CONV_KEYS) eq(F.conv[k], API.CONV_DEFAULTS[k], 'Full default for conv.' + k + ' is the literal');
  eq(JSON.stringify(API.settingsDiff(F, L).sort()), JSON.stringify(['conv.anim', 'conv.pco']), 'the two modes differ in anim + pco only (sfxVol is 0 in both presets)');
  eq(L.conv.anim, API.UI_PRESET.lite.anim); eq(L.conv.pco, API.UI_PRESET.lite.pco); eq(L.conv.sfxVol, API.UI_PRESET.lite.sfxVol);
  eq(F.brightness, 100); eq(F.uiBrightness, 100); eq(F.autosave, 'minute');
  eq(Object.keys(F.helper).length, API.HELPER_DEFS.length, 'every helper flag'); eq(Object.keys(F.keys).length, API.ACTIONS.length, 'every shortcut');
  assert(Object.keys(F.sfx).length >= 8 && F.sfx.unlock === 150 && F.sfx.playCard === 100, 'the per-channel sound defaults (effective values, not the sparse literal)');
  eq(API.settingsDefaults('garbage').conv.anim, 'on', 'an unknown mode reads as Full');
});
test('v2.6.91: a fresh boot is at the Full defaults; every kind of deviation registers as exactly one dotted path; effective sound levels compare, not the sparse map', () => {
  const A = loadClient(CLIENT);
  eq(A.uiMode(), 'full', 'localhost boots in Full'); eq(A.settingsIsCustom(), false, 'a fresh install is not custom');
  eq(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full')).length, 0);
  A.conv.sfxVol = 50; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['conv.sfxVol'])); A.conv.sfxVol = 0;
  A.conv.sfxIndiv = { unlock: 150, lock: 150, logEvent: 125 }; eq(A.settingsIsCustom(), false, 'the literal sparse map IS the default profile');
  A.conv.sfxIndiv = {}; eq(A.settingsIsCustom(), false, 'an empty map too');
  A.conv.sfxIndiv = { unlock: 100 }; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['sfx.unlock'])); A.conv.sfxIndiv = {};
  A.helper.counts = false; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['helper.counts'])); A.helper.counts = true;
  const a0 = A.ACTIONS[0]; A.keyBinds[a0.id] = 'Q'; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['keys.' + a0.id])); A.keyBinds[a0.id] = a0.def;
  A.conv.animSpeed = 1.1; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['conv.animSpeed']));
  A.conv.animSpeed = 1.0000000001; eq(A.settingsIsCustom(), false, 'float noise is not a deviation'); A.conv.animSpeed = 1.0;
  A.conv.uiMode = 'lite'; eq(A.uiMode(), 'lite'); eq(A.settingsIsCustom(), true, 'the Full trio under the Lite label is custom (anim on / pco mine vs the Lite preset)');
  eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('lite')).sort()), JSON.stringify(['conv.anim', 'conv.pco']));
});
test('v2.6.91: settingsApplyProfile restores a mode\'s defaults LIVE and persists every store; Reset is refused while a lobby or table is live', () => {
  const A = loadClient(CLIENT);
  A.conv.uiMode = 'lite';
  A.conv.sfxVol = 80; A.conv.sfxIndiv = { oust: 20 }; A.helper.warn = false; A.conv.cardTip = false; A.keyBinds[A.ACTIONS[1].id] = 'F9';
  assert(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('lite')).length >= 6, 'deviations in place');
  A.settingsApplyProfile(A.settingsDefaults('lite'));
  eq(A.settingsIsCustom(), false, 'back at the Lite defaults');
  eq(A.conv.anim, 'all'); eq(A.conv.pco, 'all'); eq(A.conv.sfxVol, 0); eq(A.helper.warn, true); eq(A.conv.cardTip, true); eq(A.keyBinds[A.ACTIONS[1].id], A.ACTIONS[1].def);
  eq(JSON.stringify(A.conv.sfxIndiv), '{}', 'the per-channel map is cleared (defaults are implicit)');
  eq(A.brightVal, 100); eq(A.uiBrightVal, 100); eq(A.autoSaveMode, 'minute');
  eq(A.conv.uiMode, 'lite', 'the mode itself is untouched'); eq(A.conv.dbDefault, true, 'and so is the migration flag');
  const st = A.settingsApplyProfile.toString();
  assert(/saveConv\(\)/.test(st) && /saveHelper\(\)/.test(st) && /saveKeys\(\)/.test(st) && /BRIGHT_KEY/.test(st) && /UI_BRIGHT_KEY/.test(st) && /AUTOSAVE_KEY/.test(st), 'every store is written');
  assert(/applyPco\(\)/.test(st) && /applyTouchUI\(\)/.test(st) && /applyHelper\(\)/.test(st) && /syncHelperUI\(\)/.test(st) && /rebuildKeymap\(\)/.test(st) && /applyBrightness\(\)/.test(st) && /applyUiBrightness\(\)/.test(st) && /applyAutosaveMode\(\)/.test(st) && /animMode=conv\.anim/.test(st), 'the live apply chain runs (no reload)');
  const custom = A.settingsDefaults('lite'); custom.brightness = 130; custom.autosave = 'off';
  A.settingsApplyProfile(custom); eq(A.brightVal, 130); eq(A.autoSaveMode, 'off');
  eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('lite')).sort()), JSON.stringify(['autosave', 'brightness']));
  eq(A.settingsResetBlocked(), false, 'idle: Reset allowed'); eq(A.settingsResetWhy(), '', 'no reason when allowed');
  A.net.lobby = true; eq(A.settingsResetBlocked(), true, 'a live lobby blocks it'); eq(A.settingsResetWhy(), 'Leave the game or lobby first'); A.net.lobby = false;
  A.startHotseat([{ name: 'A', deckText: 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n' }, { name: 'B', deckText: 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n' }], 'structured');
  eq(A.settingsResetBlocked(), true, 'a live hotseat blocks it (it overrides conv.tournament for the session)');
});
test('v2.6.91: the Settings header markup + wiring -- tag and Reset in the h3, the delegated re-read, saveKeys and openSettings paint it', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const m = html.slice(html.indexOf('<div class="modal" id="settingsModal">'), html.indexOf('<div class="modal" id="logModal">'));
  assert(/<h3 class="set-h3">Settings<span id="setModeTag" class="set-modetag">[^<]*<\/span><button class="btn set-reset" id="setReset" type="button"/.test(m), 'the header: title, mode tag, Reset');
  eq((m.match(/id="setModeTag"/g) || []).length, 1); eq((m.match(/id="setReset"/g) || []).length, 1);
  assert(/\.set-h3\{display:flex; align-items:center; gap:10px\}/.test(html) && /\.set-reset\{margin-left:auto;/.test(html), 'flex header, Reset pushed right');
  assert(html.indexOf("['input','change','click'].forEach(ev=>$('#settingsModal').addEventListener(ev, settingsHeadSync));") > 0, 'the delegated re-read');
  assert(/function saveKeys\(\)\{[^\n]*settingsHeadSync\(\);/.test(html), 'a key rebinding (a document keydown) repaints the header through saveKeys');
  assert(/buildSfxAdvGrid\(\);\n  settingsHeadSync\(\);[^\n]*\n  openOverlay\('settingsModal'\);/.test(html), 'openSettings paints the header before showing the dialog');
  assert(html.indexOf("$('#setReset').addEventListener('click', settingsResetToMode);") > 0, 'Reset is wired');
  assert(/async function settingsResetToMode\(\)\{\n  \{ const why=settingsResetWhy\(\); if\(why\)\{ toast\(why\); return false; \} \}\n  stopListen\(\);/.test(html) && /await uiConfirm\('Reset every setting in this dialog to the '/.test(html), 'Reset honours the guard, drops a half-finished rebinding, then asks');
  eq(typeof API.settingsHeadSync(), 'undefined', 'settingsHeadSync runs under the stub without throwing');
});
test('v2.6.91 (Johan\'s 1v1 find): offlineSeatSet writes the field AND re-syncs Start -- a deck picked after toggling a bot enables the table; every seat-row listener routes through it', () => {
  API.storeDeck('Duel Deck', 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n');
  const di = API.loadDecks().findIndex(d => d.name === 'Duel Deck'); assert(di >= 0, 'fixture deck saved');
  API.offlineCfg = [{ name: 'You', deckIdx: -1 }, { name: 'Bram', deckIdx: -1, botP: 'experienced' }];   // bot toggled FIRST (the re-render that happens there paints 'Pick a deck for: You')
  const r0 = API.offlineReady(); eq(r0.ok, false); assert(/Pick a deck for: You/.test(r0.why));
  const r1 = API.offlineSeatSet(0, 'deckIdx', di);                                                    // then the deck -- the listener path that used to stop at the assignment
  eq(r1.ok, true, 'the readiness the button/hint were painted from'); eq(API.offlineCfg[0].deckIdx, di, 'the field is written');
  eq(API.offlineReady().ok, true, '1v1 human vs bot is ready');
  const r2 = API.offlineSeatSet(1, 'name', 'Zed'); eq(API.offlineCfg[1].name, 'Zed'); eq(r2.ok, true, 'a name edit re-syncs too (the hint names seats)');
  API.offlineSeatSet(1, 'botDeckKey', 'nosferatu'); eq(API.offlineCfg[1].botDeckKey, 'nosferatu');
  eq(API.offlineSeatSet(7, 'deckIdx', 0).ok, true, 'an out-of-range row is a no-op that still reports readiness');
  eq(API.offlineSeatSet(0, 'deckIdx', -1).ok, false, 'un-picking the deck disables Start again');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  for (const p of ["nm.addEventListener('input',()=>offlineSeatSet(i,'name',nm.value))", "sel.addEventListener('change',()=>offlineSeatSet(i,'botDeckKey',sel.value))", "sel.addEventListener('change',()=>offlineSeatSet(i,'deckIdx',+sel.value))"]) assert(html.indexOf(p) > 0, 'listener routes through offlineSeatSet: ' + p.slice(0, 40));
  assert(!/offlineCfg\[i\]\.(deckIdx|name|botDeckIdx|botDeckKey)=/.test(html), 'no seat-row listener writes offlineCfg directly any more');
  API.offlineCfg = [];
});

/* === v2.6.92: the Tournament override is a session === */
test('v2.6.92: hotTournSession snapshots the player\'s own conv.tournament, the table runs on the override, leaveHotseat restores it -- so the next saveConv cannot persist the table\'s value; a deliberate mid-table edit survives', () => {
  const A = loadClient(CLIENT);
  const deck = 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n';
  eq(A.conv.tournament, true, 'the stored default'); eq(A.hotTournBefore, null, 'no override in force');
  A.hotTournSession(false);                                   // a Structured hotseat with 'Your local settings'
  eq(A.conv.tournament, false, 'the table runs without tournament mode'); eq(A.hotTournBefore, true, 'the player\'s own value is remembered');
  A.hotTournSession(false); eq(A.hotTournBefore, true, 'a second call does not overwrite the snapshot with the override');
  A.startHotseat([{ name: 'A', deckText: deck }, { name: 'B', deckText: deck }], 'structured');
  assert(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full')).indexOf('conv.tournament') >= 0, 'during the table the v2.6.91 header would read (custom) -- and Reset is blocked there');
  A.leaveHotseat();
  eq(A.conv.tournament, true, 'restored on leave'); eq(A.hotTournBefore, null, 'and the snapshot is cleared');
  eq(A.settingsIsCustom(), false, 'the header reads plain Full mode again');
  eq(A.hotTournRestore(), false, 'restore with nothing in force is a no-op');
  A.hotTournSession(true); A.conv.tournament = false;         // the Settings checkbox flipped DURING the table (its handler mirrors the edit into the snapshot)
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("$('#convTournament').addEventListener('change',e=>{ conv.tournament=e.target.checked; if(hotTournBefore!==null) hotTournBefore=conv.tournament; saveConv();") > 0, 'the checkbox handler updates the snapshot while an override is in force');
  A.hotTournRestore();
  assert(html.indexOf("    hotTournSession(hmEl.value==='tournament');") > 0, 'startOfflineFromCfg routes through it');
  assert(html.indexOf("    hotTournSession(true);") > 0 && html.indexOf("  if((d.boardMode||'classic')==='classic') hotTournSession(true);") > 0, 'the fresh AND the resumed Classic tutorial route through it');
  assert(/helperAllOn=false; hotTournRestore\(\); syncHelperUI\(\);/.test(html), 'leaveHotseat restores');
  const bare = (html.match(/conv\.tournament\s*=/g) || []).length;
  eq(bare, 5, 'the only bare writes left: the loader, the import, the Settings checkbox, and the two inside hotTournSession/hotTournRestore');
});

/* === v2.6.93: the bot lock — bots switch All helpers on, greyed out (v2.6.193: the board style stays the player's choice; the free board seats bots too) === */
test('v2.6.93: syncOffBotLock code wiring -- renderOfflineSeats AND openOffline call it; it forces All helpers on + disables the select; the unlock path restores the pre-bot value + re-enables; the _preBotVal snapshot is idempotent; v2.6.193: the board style is never touched (it forced Structured until the free board could seat a bot)', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('syncOffBotLock();                                              // v2.6.93: every re-render checks the bot lock') > 0, 'called in renderOfflineSeats');
  assert(html.indexOf('syncOffBotLock();                                              // v2.6.93: if bots survived from last modal open, lock immediately') > 0, 'called in openOffline');
  const f = html.slice(html.indexOf('function syncOffBotLock(){'), html.indexOf('\n}\n', html.indexOf('function syncOffBotLock(){')));
  assert(f.indexOf("helpers.value='all'; helpers.disabled=true;") > 0, 'the lock: force the value + disable');
  assert(f.indexOf("helpers.disabled=false;") > 0, 'the unlock: re-enable');
  assert(/if\(!helpers\._preBotVal\) helpers\._preBotVal=helpers\.value;/.test(f), 'snapshot only ONCE (idempotent -- a second bot does not overwrite the pre-bot choice with the forced value)');
  assert(/if\(helpers\._preBotVal\)\{ helpers\.value=helpers\._preBotVal; helpers\._preBotVal=null; \}/.test(f), 'restore + clear on unlock');
  assert(/const anyBot=offlineCfg\.some\(q=>q&&q\.botP\);/.test(f), 'the guard reads the live offlineCfg');
  eq(/offBoard|structured/.test(f.replace(/\/\/[^\n]*/g, '')), false, 'the board select is left alone');
  const A = loadClient(CLIENT);
  A.offlineCfg = [{ name: 'A', deckIdx: -1 }]; A.syncOffBotLock();  // call-safety under the stub (no bots)
  A.offlineCfg = [{ name: 'A', deckIdx: -1, botP: 'novice' }]; A.syncOffBotLock();  // call-safety with a bot
  A.offlineCfg = [];
});
test('v2.6.93: the board-style change listener still goes through syncOffTournament (the board→helpers default); the #offBoard listener is NOT disabled in code (only the element)', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/\$\('#offBoard'\)\.addEventListener\('change',\s*syncOffTournament\)/.test(html), 'the listener is still wired');
  assert(!/removeEventListener.*syncOffTournament/.test(html), 'it is never removed (disabling the element is enough)');
});
test('v2.6.93: startOfflineFromCfg reads #offBoard and #offHelpers — the forced values ARE what the table starts with when bots are present (no special-case needed in the start path)', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/const boardMode=\$\('#offBoard'\)\?\$\('#offBoard'\)\.value:'structured';/.test(html), 'boardMode comes from the select (locked to structured when a bot is present)');
  assert(/const hmEl=\$\('#offHelpers'\)/.test(html), 'helpers come from the select (locked to all when a bot is present)');
});

/* === v2.6.94: say bubble clamp — text wraps and scales instead of spilling outside the board === */
test('v2.6.94 (Johan): .sayb has max-width + word-wrap instead of white-space:nowrap; .saytxt and .saywho use clamp() for responsive font size', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(!/\.sayb\{[^}]*white-space:\s*nowrap/.test(html), '.sayb must NOT have white-space:nowrap (it caused long bot chat to spill outside the board)');
  assert(/\.sayb\{[^}]*max-width:\s*min\(92vw,\s*92%\)/.test(html), '.sayb has a max-width clamp (viewport + parent)');
  assert(/\.sayb\{[^}]*overflow-wrap:\s*break-word/.test(html), '.sayb wraps long words');
  assert(/\.saytxt\{[^}]*clamp\(\s*22px,\s*4\.5vw,\s*58px\s*\)/.test(html), '.saytxt font scales via clamp(22px, 4.5vw, 58px)');
  assert(/\.saywho\{[^}]*clamp\(\s*12px,\s*1\.4vw,\s*18px\s*\)/.test(html), '.saywho font scales via clamp(12px, 1.4vw, 18px)');
});
test('v2.6.94/v2.6.107: chatBubble clamps (180 chars since the chat tier) and still delegates to sayBubble', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/raw\.length>180/.test(html), 'v2.6.107: was 120 -- a readable column fits more without stretching, and the log keeps the full line either way');
  assert(html.indexOf("try{ sayBubble(sayLabel(st, who), who, st, t, 'chat'); }catch(e){}") > 0, 'chatBubble delegates to sayBubble, now asking for the chat variant -- one mounting path, not two');
});

/* === v2.6.95: the hotseat broadcast bus === */
test('v2.6.95: hotFanOut reaches every seat EXCEPT the sender, and stays silent when there is no local table', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'B1', bot: true }, { name: 'B2', bot: true }]);
  const raw = { 2: [], 3: [] }, got = viaHB(HB, raw);
  HB.seats[2] = { cb: { msg: j => raw[2].push(JSON.parse(j)) } };
  HB.seats[3] = { cb: { msg: j => raw[3].push(JSON.parse(j)) } };
  A.localTable = false;
  A.hotFanOut({ t: 'log', who: 'You', html: 'x' }, 1);
  eq(got[2].length + got[3].length, 0, 'no local table -> the bus is dead (an online room must never see hotseat traffic)');
  A.localTable = true;
  A.hotFanOut({ t: 'log', who: 'You', html: 'Alpha bleeds for 2.' }, 1);
  eq(got[2].length, 1, 'the human line reached bot seat 2'); eq(got[3].length, 1, 'and seat 3');
  eq(got[2][0].html, 'Alpha bleeds for 2.'); eq(got[2][0].who, 'You');
  got[2].length = 0; got[3].length = 0;
  A.hotFanOut({ t: 'log', who: 'B1', html: 'Beta bleeds for 1.' }, 2);
  eq(got[2].length, 0, 'the SENDER never hears its own line back -- the echo guard');
  eq(got[3].length, 1, 'the other bot does');
  A.localTable = false; HB.reset([]);
});
test('v2.6.95: mpRelay carries the local human\'s public line onto the bus; log(localOnly) never does -- which is what makes a loop impossible', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/function mpRelay\(html\)\{[\s\S]*?hotRelayLog\(html\);/.test(html), 'mpRelay ends in the hotseat mirror');
  assert(/if\(!localOnly\) mpRelay\(msg\);/.test(html), 'log() only relays non-localOnly lines');
  assert(/log\('<span class="rwho">\['\+esc\(m\.who\)\+'\]<\/span> '\+sanRemote\(m\.html\), true\)/.test(html),
         'a line injected FROM a bot is logged localOnly=true -> it cannot reach mpRelay -> it cannot bounce back out');
  assert(/hotFanOut\(\{ t: 'log', who, html: m\.html \}, seat\);/.test(html), 'a bot log line fans out to the other bots');
  assert(/hotFanOut\(\{ t: 'chat', who, msg: m\.msg \}, seat\);/.test(html), 'chat too');
  assert(/hotFanOut\(Object\.assign\(\{\}, m, \{ t: 'fx', who, seat \}\), seat\);/.test(html), 'and fx');
});
test("v2.6.125 (was v2.6.95): a BOT's \"Hold on…\" IS relayed to the other bots now -- the server's relay exactly; the bot filters it itself, and the roster keeps the `bot` flag that filter reads", () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'B1', bot: true }, { name: 'B2', bot: true }]);
  const raw = { 2: [], 3: [] }, got = viaHB(HB, raw);
  HB.seats[2] = { name: 'B1', cb: { msg: j => raw[2].push(JSON.parse(j)) } };
  HB.seats[3] = { name: 'B2', cb: { msg: j => raw[3].push(JSON.parse(j)) } };
  A.localTable = true;
  HB._fromBot(2, HB.seats[2], { t: 'say', who: 'B1', i: 0 });          // a bot says "Hold on..."
  eq(got[3].length, 1, 'seat 3 receives it -- v2.6.95..124 withheld it because the bot could not filter it yet; it can now'); eq(got[3][0].i, 0); eq(got[3][0].who, 'B1');
  eq(got[2].length, 0, 'never back to the sender');
  HB._fromBot(2, HB.seats[2], { t: 'say', who: 'B1', i: 7 }); eq(got[3].length, 2, 'and every other phrase, as before');
  got[3].length = 0; A.hotFanOut({ t: 'say', who: 'You', seat: 1, i: 0 }, 1); eq(got[3].length, 1, "the human's Hold on… reaches every bot");
  const r = HB.rosterMsg().players; eq(r[1].bot, true); eq(r[2].bot, true); eq(r[0].bot, undefined, 'LOAD-BEARING since this release: the bot\'s ask-pause filter is `players[].bot`, and a roster push REPLACES its players -- drop the flag and the round-3 deadlock returns at the first oust');
  eq(HB.players()[1].bot, true, 'and the same flag rides `joined`');
  A.localTable = false; HB.reset([]);
});
test('v2.6.125: the bot-file version floor is real -- refused below v0.6.147 with a readable reason, checked on every load', () => {
  const A = loadClient(CLIENT); const ok = A.hotBotVersionOk;
  for (const v of ['0.6.147', '0.6.151', '0.7.0', '1.0.0', '0.6.1470']) assert(ok(v), v + ' passes');
  for (const v of ['0.6.146', '0.6.94', '0.5.999', '', undefined, 'abc', '0.6', '0.6.x']) assert(!ok(v), String(v) + ' is refused');
  const html = require('fs').readFileSync(CLIENT, 'utf8'); const L = html.slice(html.indexOf('function hotLoadBotRes'), html.indexOf('function hotBotsTeardown'));
  const at = L.indexOf('if(!hotBotVersionOk(_bv)) throw new Error('), inner = L.indexOf("if(typeof ElysiumBot==='undefined'){");
  assert(at > 0 && at > L.indexOf('exported nothing') && at < L.indexOf('let fx=null;'), 'the check sits AFTER the inject block and before the database load -- so it also runs when an old global is already defined');
  assert(inner > 0 && inner < at);
});
test('v2.6.95: the chat line exists at a local table and speaks onto the bus; the room bar stays hidden offline', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(net\.status==='off'\)\{ bar\.hidden=true; chat\.hidden=!localTable; return; \}/.test(html),
         'offline: no room bar, but a hotseat gets the chat line (the bots advertise "bleed N" / "@Name bleed N" in their opening line)');
  assert(/else if\(localTable\)\{[\s\S]*?hotFanOut\(\{ t:'chat', who:_who, msg:_msg \}, _seat\);/.test(html), 'the send path speaks onto the bus offline');
  assert(/updateRoomBar\(\);\s*\/\/ v2\.6\.95: brings the chat line up for the hotseat/.test(html), 'startHotseat raises it');
  assert(/updateRoomBar\(\);\s*\/\/ v2\.6\.95: and the chat line goes away with the table/.test(html), 'leaveHotseat drops it');
});

/* === v2.6.96: the visible hold, the bubble's lifetime, prey/predator offline === */
test('v2.6.96: hotHoldNote mirrors the bot\'s own hold grammar -- index 0 holds, 1/2/3/4/7 release, "Yes"/"No" deliberately do not', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'B1', bot: true }]);
  HB.seats[2] = { cb: { msg: () => {} } };                    // v2.6.101: a hold is only tracked when the table HAS a bot to hold
  A.localTable = true; A.net.you = 'Alice';
  eq(A.hotHoldBy.size, 0);
  A.hotHoldNote(0); eq([...A.hotHoldBy].join(), 'Alice', 'Hold on… holds');
  A.hotHoldNote(5); eq(A.hotHoldBy.size, 1, '"Yes" is not a release (the bot does not treat it as one either)');
  A.hotHoldNote(6); eq(A.hotHoldBy.size, 1, 'nor "No"');
  A.hotHoldNote(4); eq(A.hotHoldBy.size, 0, '"It resolves" releases');
  for (const i of [1, 2, 3, 7]) { A.hotHoldNote(0); A.hotHoldNote(i); eq(A.hotHoldBy.size, 0, 'index ' + i + ' releases'); }
  A.localTable = false; A.net.status = 'off'; A.hotHoldNote(0);
  eq(A.hotHoldBy.size, 0, 'no table with bots -> nothing is tracked (v2.6.101 tightened this from "no local table")');
  HB.reset([]);
});
test('v2.6.96: hotHoldRelease clears EVERY outstanding hold by name -- the fix for a hold one hotseat human cannot clear for another', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'Bob' }, { name: 'B1', bot: true }]);
  const raw = [], got = viaHB(HB, raw);
  HB.seats[3] = { cb: { msg: j => raw.push(JSON.parse(j)) } };
  A.localTable = true;
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }, { seat: 3, name: 'B1', bot: true }];
  A.net.you = 'Alice'; A.hotHoldNote(0);
  A.net.you = 'Bob';   A.hotHoldNote(0);
  eq(A.hotHoldBy.size, 2, 'both humans hold');
  got.length = 0;
  eq(A.hotHoldRelease(), true);
  eq(A.hotHoldBy.size, 0, 'the client set is cleared');
  eq(got.length, 2, 'one release relayed PER HOLDER (kept: since bot v0.6.108 the first already frees the table, and each holder\'s It resolves still closes what waits on that holder)');
  eq(got.every(m => m.t === 'say' && m.i === 4), true, "released with 'It resolves' -- the one phrase the ask window does not consume, so a release is never mistaken for a block answer");
  eq(got.map(m => m.who).sort().join(), 'Alice,Bob', 'under the HOLDERS\' names, with their seats');
  eq(got.find(m => m.who === 'Alice').seat, 1); eq(got.find(m => m.who === 'Bob').seat, 2);
  eq(A.hotHoldRelease(), false, 'nothing outstanding -> a no-op');
  A.localTable = false; HB.reset([]);
});
test('v2.6.96: sayBubbleMs -- a quick phrase keeps the original 3 s, a long bot line gets reading time, capped at 9 s', () => {
  const A = loadClient(CLIENT);
  eq(A.sayBubbleMs('Block!'), 3000, 'short phrases are unchanged');
  eq(A.sayBubbleMs(''), 3000); eq(A.sayBubbleMs('Pass'), 3000);
  eq(A.sayBubbleMs('x'.repeat(20)), 3000, 'the ramp starts past 20 chars');
  eq(A.sayBubbleMs('x'.repeat(40)), 3900);
  eq(A.sayBubbleMs('x'.repeat(120)), 7500, "a 120-char line (chatBubble's clamp) gets 7.5 s, not 3");
  eq(A.sayBubbleMs('x'.repeat(400)), 9000, 'capped');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/d\.style\.animationDuration=sayBubbleMs\(text, variant\)\+'ms';/.test(html), 'the bubble sets its own duration (v2.6.120: per tier)');
  assert(/animation:sayb 3s ease-out forwards/.test(html), 'the CSS default stays 3 s -- the inline duration overrides it per bubble');
});
test('v2.6.96: PREY/PREDATOR labels work at a hotseat (was inRoom, now tableView); heads-up still shows the name', () => {
  const A = loadClient(CLIENT);
  A.localTable = true;
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bot1', bot: true }, { seat: 3, name: 'Bot2', bot: true }];
  A.net.turnSeat = 1;
  eq(A.sayLabel(2, 'Bot1'), 'Prey', 'the seat after the turn player is Prey -- offline, where the human faces two bots');
  eq(A.sayLabel(3, 'Bot2'), 'Predator');
  eq(A.sayLabel(1, 'Alice'), 'Alice', 'the turn player keeps their name');
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bot1', bot: true }];
  eq(A.sayLabel(2, 'Bot1'), 'Bot1', 'heads-up: both prey and predator, so the name stands');
  A.localTable = false; A.net.turnSeat = null; A.net.roster = [];
  eq(A.sayLabel(2, 'Bot1'), 'Bot1', 'solo: no table, no labels');
});
test('v2.6.96: the hold badge markup and its wiring', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/<div id="holdBadge" hidden title="The bots are paused\. Click to resume them\.">/.test(html), 'the badge exists and starts hidden');
  assert(/<span id="holdWho"><\/span>/.test(html) && /<span class="hbgo">Resume<\/span>/.test(html), 'it names the holder and offers Resume');
  assert(html.indexOf("$('#holdBadge').addEventListener('click', hotHoldRelease);") > 0, 'clicking it resumes');
  assert(/hotHoldNote\(i\);\s+\/\/ v2\.6\.96/.test(html), 'saySend feeds it');
  assert(/hotHoldBy\.clear\(\); hotHoldSync\(\);\s+\/\/ v2\.6\.96: no table, no hold/.test(html), 'leaveHotseat clears it');
  assert(/const live=hotHoldBy\.size>0 && hotHoldTableHasBots\(\);/.test(html),
         'the badge only shows at a table that actually has bots (v2.6.101 widened this from localTable-only to bridge seats OR the online roster flag)');
});

/* === v2.6.97: the referee verbs reach a bot seat === */
test('v2.6.97: hotBotSeat is true only for a roster bot that is actually connected to the bridge, at a local table', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'Bot1', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bot1', bot: true }];
  A.localTable = false;
  eq(A.hotBotSeat(2), false, 'no local table -> no bot seat (online has the server for this)');
  A.localTable = true;
  eq(A.hotBotSeat(2), false, 'roster says bot but nothing is connected on the bridge -> nothing to send to');
  HB.seats[2] = { cb: { msg: () => {} } };
  eq(A.hotBotSeat(2), true);
  eq(A.hotBotSeat(1), false, 'a human seat is never one');
  eq(A.hotBotSeat(9), false, 'an unknown seat is not one');
  A.localTable = false; HB.reset([]);
});
test('v2.6.97: hostSetPoolHot sends forceSetPool to a bot seat and leaves a human seat on the old path', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'Bot1', bot: true }]);
  const raw = [], sent = viaHB(HB, raw);
  HB.seats[2] = { cb: { msg: j => raw.push(JSON.parse(j)) } };
  A.localTable = true;
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bot1', bot: true }];
  A.net.boards = { 2: { pub: { pool: 30, counts: { hand: 7, library: 60, crypt: 12 }, cards: [] } } };
  A.hostSetPoolHot(2, 5);
  eq(sent.length, 1, 'the bot is told');
  eq(sent[0].t, 'forceSetPool'); eq(sent[0].val, 5);
  eq(A.net.boards[2].pub.pool, 5, 'the local pub is written too, for instant feedback -- the bot\'s own push confirms it right after');
  sent.length = 0;
  A.net.boards[1] = { pub: { pool: 30, counts: { hand: 7, library: 60, crypt: 12 }, cards: [] } };
  A.hostSetPoolHot(1, 7);
  eq(sent.length, 0, 'a human seat sends nothing to any bot');
  eq(A.net.boards[1].pub.pool, 7, 'and still edits the stored board exactly as before');
  A.localTable = false; HB.reset([]);
});
test('v2.6.97: draining a bot to zero routes through the full oust path -- the bot is told AND the table bookkeeping runs', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'Bot1', bot: true }]);
  const raw = [], sent = viaHB(HB, raw);
  HB.seats[2] = { cb: { msg: j => raw.push(JSON.parse(j)) } };
  A.localTable = true;
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bot1', bot: true }];
  A.net.boards = { 2: { pub: { pool: 3, counts: { hand: 7, library: 60, crypt: 12 }, cards: [] } } };
  A.hostSetPoolHot(2, 0);
  eq(sent.some(m => m.t === 'forceOust'), true, "a zero pool means the bot ousts itself anyway (forceSetPool clamps and ousts) -- so send the oust and keep the predator's bounty and the roster flag, instead of half a state");
  eq(sent.some(m => m.t === 'forceSetPool'), false, 'and not both');
  eq(!!A.net.roster.find(q => q.seat === 2).out, true, 'the roster marks it out');
  A.localTable = false; HB.reset([]);
});
test('v2.6.97: hostOustHot tells a bot seat, and the quick Pool ± steps are no longer online-only', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'Bot1', bot: true }]);
  const raw = [], sent = viaHB(HB, raw);
  HB.seats[2] = { cb: { msg: j => raw.push(JSON.parse(j)) } };
  A.localTable = true;
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bot1', bot: true }];
  A.net.boards = { 2: { pub: { pool: 12, counts: { hand: 7, library: 60, crypt: 12 }, cards: [] } } };
  A.hostOustHot(2);
  eq(sent.filter(m => m.t === 'forceOust').length, 1, 'the bot is told to oust -- otherwise it keeps taking turns while the table thinks it is dead');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(inRoom\(\) \|\| hotBotSeat\(seat\)\)\{/.test(html), 'the ± steps are offered offline for a bot seat');
  assert(/if\(inRoom\(\)\) mpSend\(\{ t:'hostSetPool', seat, val:_v \}\); else hostSetPoolHot\(seat, _v\);/.test(html), 'and route locally when offline');
  assert(/const _mine=\(c\.owner\|\|null\)===\(net\.you\|\|''\), _hs=\(net\.hot && !inRoom\(\)\)/.test(html), 'the v0.4.4 card-level rule is untouched');
  A.localTable = false; HB.reset([]);
});

/* === v2.6.98: board pubs ride the bus, so the bots can see the table === */
test('v2.6.98: a bot\'s board pub fans out to the OTHER bots, never back to the sender', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'B1', bot: true }, { name: 'B2', bot: true }]);
  const raw = { 2: [], 3: [] }, got = viaHB(HB, raw);
  HB.seats[2] = { cb: { msg: j => raw[2].push(JSON.parse(j)) } };
  HB.seats[3] = { cb: { msg: j => raw[3].push(JSON.parse(j)) } };
  A.localTable = true;
  HB._fromBot(2, HB.seats[2], { t: 'board', pub: { pool: 27, cards: [] } });
  eq(got[2].length, 0, 'the sender never gets its own board back');
  eq(got[3].length, 1, 'the other bot does -- this is what fills this.table');
  eq(got[3][0].t, 'board'); eq(got[3][0].seat, 2); eq(got[3][0].pub.pool, 27);
  A.localTable = false; HB.reset([]);
});
test('v2.6.98: hotPushBoardNow sends the ACTIVE human\'s board to every bot seat, and no-ops when there is nothing to send to', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'Alice' }, { name: 'B1', bot: true }]);
  const raw = [], got = viaHB(HB, raw);
  A.localTable = false;
  A.hotPushBoardNow();
  eq(got.length, 0, 'no local table -> nothing (online the server does this)');
  A.localTable = true;
  A.hotPushBoardNow();
  eq(got.length, 0, 'no bot seats connected -> nothing');
  HB.seats[2] = { cb: { msg: j => raw.push(JSON.parse(j)) } };
  A.net.you = 'Alice';
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'B1', bot: true }];
  A.hotPushBoardNow();
  eq(got.length, 1, 'the bot seat gets the human board');
  eq(got[0].t, 'board'); eq(got[0].seat, 1, 'tagged with the human\'s seat'); eq(got[0].who, 'Alice');
  assert(got[0].pub && typeof got[0].pub === 'object', 'it carries a real pub, the same shape the server broadcasts');
  A.localTable = false; HB.reset([]);
});
test('v2.6.98: the push paths route offline, on the same debounce as online, and startHotseat seeds the bots', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(!inRoom\(\)\)\{ hotSchedulePushBoard\(\); return; \}/.test(html), 'schedulePush routes offline instead of returning empty-handed');
  assert(/if\(!inRoom\(\)\)\{ hotPushBoardNow\(\); return; \}/.test(html), 'pushNow too -- immediate, as online');
  assert(/hotPushTimer=setTimeout\(hotPushBoardNow, 600\);/.test(html), 'same 600 ms debounce as the online push -- buildPub is not free and boards mutate in bursts');
  assert(/hotPushBoardNow\(\);\s+\/\/ v2\.6\.98: seed the bots with the human's opening board/.test(html),
         'startHotseat seeds, the way the server hands a joiner every existing pub -- otherwise a bot is blind until the human first acts');
  assert(/hotFanOut\(\{ t: 'board', seat, who, pub \}, seat\);/.test(html), 'bot -> other bots (v2.6.164: the pub the server would relay, B.pubPublic)');
});

/* === v2.6.99: online bots, added from the lobby === */
test('v2.6.99: netBotWhy gates on host + lobby + Full + a free seat, in that order (v2.6.193: either board style)', () => {
  const A = loadClient(CLIENT);
  A.net.lobby = false; A.net.isHost = false;
  assert(/Only the host/.test(A.netBotWhy()), 'not in a lobby');
  A.net.lobby = true;
  assert(/Only the host/.test(A.netBotWhy()), 'in the lobby but not the host');
  A.net.isHost = true;
  A.conv.uiMode = 'lite';
  assert(/Full mode/.test(A.netBotWhy()), 'Lite has no bots');
  A.conv.uiMode = 'full';
  A.net.lobbyData = { boardMode: 'classic', players: [], seats: 5 };
  eq(A.netBotWhy(), '', 'v2.6.193: a Classic room takes bots too -- the server never minded, the client did');
  /* v2.6.102 (Johan's browser pass): the cap is the SERVER's MAX_PLAYERS, not the lobby
     snapshot's `seats` -- srv 318 sets that to room.players.length (the seat-picker's
     range), so comparing against it made a host sitting alone read "the table is full". */
  A.net.lobbyData = { boardMode: 'structured', players: [{ name: 'a' }], seats: 1 };
  eq(A.netBotWhy(), '', 'a host sitting ALONE may add a bot -- seats:1 is not a capacity');
  A.net.lobbyData = { boardMode: 'structured', players: [{ name: 'a' }, { name: 'b' }], seats: 2 };
  eq(A.netBotWhy(), '', 'two players, still room for four more');
  A.net.lobbyData = { boardMode: 'structured', players: 'abcde'.split('').map(n => ({ name: n })), seats: 5 };
  eq(A.netBotWhy(), '', 'five: the sixth seat is still free');
  A.net.lobbyData = { boardMode: 'structured', players: 'abcdef'.split('').map(n => ({ name: n })), seats: 6 };
  assert(/full \(6 seats\)/.test(A.netBotWhy()), 'six is the ceiling, and the message names it as the server does');
  A.net.lobbyData = { players: [{ name: 'a' }], seats: 1 };
  eq(A.netBotWhy(), '', 'a snapshot without boardMode is treated as Structured, as the server does');
});
test('v2.6.99: netBotName takes the next free name from the same pool the offline lobby uses, then falls back', () => {
  const A = loadClient(CLIENT);
  A.net.lobbyData = { players: [] };
  eq(A.netBotName(), 'Astrid', 'the first of DEMO_NAMES -- so an online table reads like the offline one it is compared against');
  A.net.lobbyData = { players: [{ name: 'Astrid' }, { name: 'Bram' }] };
  eq(A.netBotName(), 'Caine');
  A.net.lobbyData = { players: ['Astrid', 'Bram', 'Caine', 'Dorian', 'Esme'].map(n => ({ name: n })) };
  eq(A.netBotName(), 'Bot 2', 'pool exhausted -> a numbered fallback that still cannot collide');
});
test('v2.6.99: netBotDial builds a socket to the SAME server the human is on, and honours the secure flag', () => {
  const A = loadClient(CLIENT);
  const seen = [];
  const prevWS = global.WebSocket;
  global.WebSocket = function (url) { seen.push(url); this.send = () => {}; this.close = () => {}; };
  try {
    A.net.addr = 'example.test:8123'; A.net.sec = false;
    const t1 = A.netBotDial()('ignored', {});
    eq(seen[0], 'ws://example.test:8123', 'plain ws on a plain target; the url argument is ignored -- net.addr is the truth');
    A.net.sec = true;
    A.netBotDial()('ignored', {});
    eq(seen[1], 'wss://example.test:8123', 'wss when the target is secure, or a tunnel would refuse it');
    assert(t1 && typeof t1.send === 'function' && typeof t1.close === 'function', "wsConnect's contract: {send, close}");
  } finally { global.WebSocket = prevWS; }
});
test('v2.6.99: the lobby markup, the spawn options and the teardown paths', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/<div id="lobBotWrap" hidden>/.test(html), 'the bot row exists and starts hidden');
  assert(/id="lobBotName"/.test(html) && /id="lobBotDeck"/.test(html) && /id="lobBotPersona"/.test(html) && /id="lobBotAdd"/.test(html), 'name, deck, persona, add');
  assert(/Bots are pre-alpha and not yet stable/.test(html), 'the disclaimer is on the table, not buried in a tooltip');
  assert(/wrap\.hidden=!show;/.test(html) && /const show=net\.lobby && net\.isHost && !uiLite\(\);/.test(html), 'host-only, lobby-only, Full-only');
  assert(/room:net\.room, pass:net\.pass\|\|'', transport:netBotDial\(\)/.test(html), 'the bot joins the room the host is already in');
  assert(/reconnect:true,/.test(html), 'an injected transport is opt-in for reconnect (bot v0.6.94) -- online we want a tunnel blink to re-seat it by token, like a human');
  assert(/persona:persona\|\|HOT_BOT_PERSONA, paceMs:3100, askSecs:20,/.test(html) && /persona:pl\.botP\|\|HOT_BOT_PERSONA, paceMs:3100, askSecs:20,/.test(html), 'same pacing and ask window as the offline bots, so the comparison is like-for-like');
  assert(/netBots\[p\.name\]\.bot\.send\(\{ t:'seat', seat:v \}\)/.test(html), "the seat picker sends on the BOT's own socket, the same verb a human uses");
  assert(/if\(netBots\[name\]\) await netBotRemove\(name\); else mpSend\(\{t:'kick', name\}\);/.test(html), 'removing a bot goes through netBotRemove -- and is AWAITED since v2.6.115, because the bot leaves on its own socket and the close waits for the server to confirm');
  assert(/try\{ netBotsTeardown\(\); \}catch\(_e\)\{\}/.test(html), 'leaving the room kills them');
  assert(/if\(_netBotPolicyBefore\) return;/.test(html), 'the remembered helper policy is never overwritten by the locked one');
});
test('v2.6.99: netBotsTeardown closes every instance and forgets the remembered policy', () => {
  const A = loadClient(CLIENT);
  let closed = 0;
  A.netBots['X'] = { bot: { close: () => { closed++; } } };
  A.netBots['Y'] = { bot: { close: () => { closed++; } } };
  eq(A.netBotCount(), 2);
  A.netBotsTeardown();
  eq(closed, 2, 'both sockets closed');
  eq(A.netBotCount(), 0);
});

/* === v2.6.100: the helper-policy snapshot reads the ROOM, not the Settings checkboxes === */
test('v2.6.100: netBotHelperLock remembers net.helperPolicy (the server-sent live policy) and netBotHelperUnlock restores exactly that; the lock is idempotent', () => {
  const A = loadClient(CLIENT);
  const sent = [];
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) };
  const live = { settings: { counts: false, warn: true }, allowLocal: false, tournament: true };
  A.net.helperPolicy = live;
  A.netBotHelperLock();
  eq(sent.length, 1, 'the lock is pushed');
  eq(sent[0].t, 'setHelperPolicy'); eq(sent[0].policy.tournament, false, 'no tournament mode');
  eq(sent[0].policy.allowLocal, false, "v2.6.103: was `true` here, and that WAS the bug -- allowLocal:true is the 'local' mode, so the lock locked nothing. The v2.6.100 remember-and-restore contract this test guards is unchanged");
  eq(Object.values(sent[0].policy.settings).every(v => v === true), true, 'every helper on');
  A.net.helperPolicy = { settings: {}, allowLocal: true, tournament: false };   // the room now REPORTS the locked policy back
  A.netBotHelperLock();
  eq(sent.length, 1, 'a second lock (second bot) pushes nothing and must NOT overwrite the memory with the locked policy');
  A.netBotHelperUnlock();
  eq(sent.length, 2, 'unlock pushes once');
  eq(JSON.stringify(sent[1].policy), JSON.stringify(live), 'and restores the policy the room actually had -- from net.helperPolicy, not from the Settings checkboxes (which hold HTML defaults if the dialog was never opened)');
  A.netBotHelperUnlock();
  eq(sent.length, 2, 'nothing remembered -> a no-op');
  A.net.ws = null;
});

/* === v2.6.101: the hold badge follows the table, online included === */
test('v2.6.101: hotHoldTableHasBots reads bridge seats offline and the server roster online, and is false with no bots anywhere', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  A.localTable = false; A.net.status = 'off'; A.net.roster = [];
  eq(A.hotHoldTableHasBots(), false, 'no table at all');
  A.net.status = 'in'; A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }];
  eq(A.hotHoldTableHasBots(), false, 'an online room of humans has nothing to hold');
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'B1', bot: true }];
  eq(A.hotHoldTableHasBots(), true, "online: the SERVER's roster flag, so it is true for every player, not just the host who added them");
  A.net.status = 'off'; A.localTable = true;
  HB.reset([{ name: 'You' }, { name: 'B1', bot: true }]);
  eq(A.hotHoldTableHasBots(), false, 'offline with no bot connected on the bridge');
  HB.seats[2] = { cb: { msg: () => {} } };
  eq(A.hotHoldTableHasBots(), true);
  A.localTable = false; HB.reset([]); A.net.roster = [];
});
test('v2.6.101: online, a hold placed by ANOTHER player is tracked and shown, and this client refuses to release it', () => {
  const A = loadClient(CLIENT);
  A.localTable = false; A.net.status = 'in'; A.net.you = 'Bob';
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }, { seat: 3, name: 'B1', bot: true }];
  A.hotHoldMark('Alice', 0);
  eq([...A.hotHoldBy].join(), 'Alice', "another player's hold is visible -- a frozen online table explains itself");
  eq(A.hotHoldRelease(), false, 'and the badge offers no button for it: online the button stays the holder\'s (a choice since bot v0.6.108 made any human\'s It resolves free the table -- see v2.6.142)');
  eq([...A.hotHoldBy].join(), 'Alice', 'still held');
  A.hotHoldMark('Alice', 4);
  eq(A.hotHoldBy.size, 0, "Alice's own release clears it");
  A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.101: online, your OWN hold is released with a real say broadcast; the release phrase set is unchanged', () => {
  const A = loadClient(CLIENT);
  const sent = [];
  A.localTable = false; A.net.status = 'in'; A.net.you = 'Bob';
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) };
  A.net.roster = [{ seat: 1, name: 'Bob' }, { seat: 2, name: 'B1', bot: true }];
  A.hotHoldMark('Bob', 0);
  eq(A.hotHoldBy.size, 1);
  eq(A.hotHoldRelease(), true);
  eq(sent.some(m => m.t === 'say' && m.i === 4), true, "'It resolves' goes on the wire -- a badge that only cleared local state would leave the bots held");
  eq(A.hotHoldBy.size, 0, 'and the badge clears through saySend -> hotHoldNote');
  A.hotHoldMark('Bob', 0); A.hotHoldMark('Bob', 5);
  eq(A.hotHoldBy.size, 1, '"Yes" is still not a release, online as offline');
  A.hotHoldMark('Bob', 7);
  eq(A.hotHoldBy.size, 0, 'Pass is');
  A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.101: the wiring -- inbound says feed the badge, the Resume affordance hides for someone else\'s hold, leaving a room clears it', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/say\(m\)\{ showSay\(m\.i, m\.who\|\|'\?', m\.seat\|0\); hotHoldMark\(m\.who\|\|'\?', m\.i\|0\);/.test(html), "another player's phrase feeds the badge");
  assert(/if\(go\)\{ go\.style\.display=mine\?'':'none'; \}/.test(html), 'no dead Resume button for a hold you cannot release');
  assert(/hotHoldBy\.clear\(\); try\{ hotHoldSync\(\); \}catch\(_e\)\{\}   \/\/ v2\.6\.101: no table, no hold/.test(html), 'leaving an online room clears it, as leaveHotseat does offline');
  assert(/saySend\(4\);\s+\/\/ 'It resolves' in your own name/.test(html), 'the online release is a real broadcast');
  assert(/const live=hotHoldBy\.size>0 && hotHoldTableHasBots\(\);/.test(html), 'the badge follows the table, not localTable');
});

/* ---------- v2.6.142: THE BADGE KNOWS THE HOLD (bot v0.6.198: a Hold on stops every clock a bot runs on a human) ---------- */
test('v2.6.142: the badge follows the bots\' own hold rule -- a BOT never holds or releases (its Hold on is a thinking announce), and a release from ANY human releases the whole table', () => {
  const A = loadClient(CLIENT);
  const toasts = []; A.toast = m => toasts.push(String(m));
  A.localTable = false; A.net.status = 'in'; A.net.you = 'Carl';
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }, { seat: 3, name: 'Carl' }, { seat: 4, name: 'B1', bot: true }];
  A.hotHoldMark('B1', 0);
  eq(A.hotHoldBy.size, 0, "a bot's own 'Hold on...' holds nothing -- the bots ignore it (bot _holdHook: bots never operate the hold)");
  A.hotHoldMark('Alice', 0); A.hotHoldMark('Bob', 0);
  eq([...A.hotHoldBy].sort().join(), 'Alice,Bob');
  A.hotHoldMark('B1', 4);
  eq(A.hotHoldBy.size, 2, "a bot's release phrase frees nobody's hold");
  eq(A.hotHoldRelease(), false, "online the badge button stays the holder's");
  assert(/Alice, Bob hold the bots \u2014 ask them, or say It resolves/.test(toasts.join('|')), 'and the toast says what does work: ' + JSON.stringify(toasts));
  A.hotHoldMark('Bob', 7);
  eq(A.hotHoldBy.size, 0, "Bob's Pass releases the TABLE, Alice's hold included -- the bots' rule since v0.6.108 (v2.6.141 left 'Alice' on the badge)");
  A.hotHoldMark('Alice', 0); A.hotHoldMark('Carl', 5);
  eq(A.hotHoldBy.size, 1, '"Yes" is still not a release, from anyone');
  A.hotHoldMark('Carl', 2);
  eq(A.hotHoldBy.size, 0, 'Block! is');
  A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.142: a typed line holds and releases with the bots\' own patterns -- /^hold on\\b/i and /^(carry on|resume|it resolves)\\b/i, anchored and trimmed', () => {
  const A = loadClient(CLIENT);
  A.localTable = false; A.net.status = 'in'; A.net.you = 'Alice';
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'B1', bot: true }];
  A.hotHoldMark('Alice', -1, 'Hold on, checking a card');
  eq([...A.hotHoldBy].join(), 'Alice', '"Hold on, ..." holds (case-insensitive)');
  A.hotHoldMark('Alice', -1, 'please hold on'); eq(A.hotHoldBy.size, 1, 'anchored at the start, as in the bot -- and no release either');
  A.hotHoldMark('Alice', -1, 'it resolves'); eq(A.hotHoldBy.size, 0, '"it resolves" releases');
  for (const line of ['carry on', 'Resume please', '  It resolves.']) { A.hotHoldMark('Alice', -1, 'hold on'); A.hotHoldMark('Alice', -1, line); eq(A.hotHoldBy.size, 0, JSON.stringify(line) + ' releases'); }
  A.hotHoldMark('Alice', -1, 'hold on'); A.hotHoldMark('Alice', -1, 'holding on'); eq(A.hotHoldBy.size, 1, '"holding on" is neither a hold nor a release (the word boundary)');
  A.hotHoldMark('B1', -1, 'resume'); eq(A.hotHoldBy.size, 1, "a bot's chat never releases");
  A.hotHoldMark('B1', -1, 'hold on'); eq([...A.hotHoldBy].join(), 'Alice', "nor holds");
  A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.142: a holder who is out, vacant or offline holds nothing -- hotHoldPrune drops them as the bots do (_releaseDeparted); a holder still seated keeps the hold', () => {
  const A = loadClient(CLIENT);
  A.localTable = false; A.net.status = 'in'; A.net.you = 'Dana';
  A.net.roster = [{ seat: 1, name: 'Alice', online: true }, { seat: 2, name: 'Bob', online: true }, { seat: 3, name: 'Cleo', online: true }, { seat: 4, name: 'B1', bot: true, online: true }];
  ['Alice', 'Bob', 'Cleo'].forEach(n => A.hotHoldMark(n, 0));
  eq(A.hotHoldBy.size, 3);
  eq(A.hotHoldPrune(), false, 'everyone still at the table: nothing to drop');
  A.net.roster[0].online = false; A.net.roster[1].out = true;
  eq(A.hotHoldPrune(), true);
  eq([...A.hotHoldBy].join(), 'Cleo', 'offline Alice and ousted Bob are dropped; Cleo, still seated, holds');
  A.net.roster[2].vacant = true;
  A.hotHoldPrune();
  eq(A.hotHoldBy.size, 0, 'a vacated seat holds nothing');
  A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.142: the panel\'s Release hold frees ONE bot; the badge clears only when no bot this tab runs is still held', () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'B1', bot: true }, { name: 'B2', bot: true }]);
  HB.seats[2] = { cb: { msg: () => {} } }; HB.seats[3] = { cb: { msg: () => {} } };
  A.localTable = true; A.net.you = 'You';
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'B1', bot: true }, { seat: 3, name: 'B2', bot: true }];
  const mk = held => ({ status: () => ({ name: 'x', state: held.v ? 'held' : 'idle', waitingFor: held.v ? 'hold: You' : 'nothing pending', until: null, step: held.v ? 'release-hold' : null, canStep: !!held.v }) });
  const h2 = { v: true }, h3 = { v: true };
  A.hotBots[2] = mk(h2); A.hotBots[3] = mk(h3);
  A.hotHoldNote(0);
  eq(A.hotHoldBy.size, 1);
  h2.v = false;
  eq(A.hotHoldAfterPanelRelease(), false, 'one bot released, the other still held: the badge stays');
  eq(A.hotHoldBy.size, 1);
  h3.v = false;
  eq(A.hotHoldAfterPanelRelease(), true, 'no bot held any more: the badge clears with them');
  eq(A.hotHoldBy.size, 0);
  delete A.hotBots[2]; delete A.hotBots[3]; A.localTable = false; HB.reset([]); A.net.roster = [];
});
test('v2.6.142: Bot settings says Hold on stops every bot clock -- and leaves the line out for a loaded bot file older than v0.6.198', () => {
  const A = loadClient(CLIENT);
  try {
    delete global.ElysiumBot;
    eq(A.botCfgHoldLine(), A.BOTCFG_HOLD, 'no bot file loaded (a seated human online): the line shows');
    assert(/^\u2757 Hold on stops every bot clock that waits on you; each starts again from the beginning when the hold is released\.$/.test(A.BOTCFG_HOLD), JSON.stringify(A.BOTCFG_HOLD));
    global.ElysiumBot = { BOT_VERSION: '0.6.197', ARCHETYPES: {} };
    eq(A.botCfgHoldLine(), '', 'v0.6.197 runs its pool question and combat steps through a hold -- no overclaim');
    global.ElysiumBot = { BOT_VERSION: '0.6.198', ARCHETYPES: {} };
    eq(A.botCfgHoldLine(), A.BOTCFG_HOLD);
  } finally { delete global.ElysiumBot; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("+(botCfgHoldLine() ? '<div") > 0, 'the Bot settings block renders it');
});
test('v2.6.142: the wiring -- both chat paths and both roster paths feed the badge, the Enter handler is chatSendLine, and no text claims only the holder can resume', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("chatBubble(m.who, 0, m.msg, 'wire'); hotHoldMark(m.who||'?', -1, m.msg); },") > 0, 'an inbound chat line feeds the badge (online: the echo of your own line too)');
  assert(/e\.target\.value='';\s*chatSendLine\(v\);\s*\}\);/.test(html), 'the Enter handler is one call');
  const at = html.indexOf('function chatSendLine(v){'); assert(at > 0, 'chatSendLine exists');
  const cs = html.slice(at, html.indexOf('\n}\n', at));
  assert(/hotFanOut\(\{ t:'chat'[\s\S]*hotHoldMark\(_who, -1, _msg\);/.test(cs), 'offline the sender marks its own typed hold (no echo comes back)');
  assert(/roster\(m\)\{\s*net\.roster=m\.players\|\|\[\];\s*hotHoldPrune\(\);/.test(html), 'the roster prunes departed holders');
  assert(/function hotRosterPush\(\)\{[^\n]*\n\s*hotHoldPrune\(\);/.test(html), 'and so does an offline oust');
  assert(html.indexOf("if(out && out.did==='release-hold') hotHoldAfterPanelRelease();") > 0, "the panel's release reaches the badge");
  eq(html.indexOf('only they can resume the bots'), -1, 'the tooltip claim is gone');
  eq(html.indexOf("can resume the bots.'"), -1, 'and so is the toast');
});

/* ---------- v2.6.103: ONE RULE FOR THE FELT ---------- */
test('v2.6.103: isBoardChrome -- chrome and cards swallow the board gestures, surfaces do not', () => {
  const A = loadClient(CLIENT);
  const el = sel => ({ closest: q => (String(q).split(',').some(t => sel.includes(t.trim())) ? {} : null) });
  // chrome + cards: the wheel must never reach the zoom through these
  for (const s of ['.card', '.l4globe', '.l4pbtn', '#edge', '#poolWrap', '#dockPool', '#z-hand', '.zone.pile', '#phases', '#l2dock', '#l2dockbg', '#dockLog', '#l3zoomCtl', '#holdBadge'])
    eq(A.isBoardChrome(el([s])), true, s + ' swallows the wheel (Johan: chrome blocks, even where the scroll has no effect of its own)');
  // surfaces: these ARE the table and must keep zooming -- in L3 they are most of the screen
  for (const s of ['#board', '#z-ready', '#z-uncontrolled', '#z-torpor', '.l3mat', '#l3stage'])
    eq(A.isBoardChrome(el([s])), false, s + ' is table surface -- block it and there is nowhere left to zoom');
  eq(A.isBoardChrome(null), false, 'a null target is not chrome');
  eq(A.isBoardChrome({}), false, 'a target without closest() is tolerated, never thrown on');
});
test('v2.6.103: BOTH board handlers read the one constant, and every wheel consumer stops the wheel', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const wheelBody = html.slice(html.indexOf("board.addEventListener('wheel'"), html.indexOf("let _l4PanPrev=0;"));
  assert(/if\(isBoardChrome\(e\.target\)\) return;/.test(wheelBody), 'the zoom consults the rule -- this was the missing half, not a missing stopPropagation');
  const panStart = html.indexOf("let _l4PanPrev=0;");   // three handlers share that signature; the PAN one is the one after this marker
  assert(panStart > 0, 'found the pan handler');
  const panBody = html.slice(panStart, panStart + 1400);
  assert(/if\(isBoardChrome\(e\.target\)\) return;/.test(panBody), 'the pan reads the SAME constant -- its hand-written copy is what let the two drift apart');
  assert(html.indexOf(".closest('.card,.l4globe,.l4pbtn,#edge,#poolWrap,#phases,#l2dock,#l2dockbg')") === -1, 'the hand-written duplicate list is gone');
  // every wheel CONSUMER stops the wheel; the board's own zoom is the only listener that may let it run on
  const bodies = [];
  for (let i = html.indexOf("addEventListener('wheel'"); i > -1; i = html.indexOf("addEventListener('wheel'", i + 1))
    bodies.push({ at: i, src: html.slice(i, html.indexOf('passive:false', i)) });
  eq(bodies.length, 12, 'found every wheel listener -- a new one must declare which side of the rule it is on');   // v2.6.166: +#ohStrip, a consumer (it scrolls its own cards); v2.6.193: +#stage, a consumer (a number under the pointer changes, the board behind it never zooms)
  const bare = bodies.filter(b => !/stopPropagation\(\)/.test(b.src));
  eq(bare.length, 1, 'exactly one listener forwards the wheel: the board zoom itself (was 3 -- #pool and #dockPool leaked into it)');
  assert(html.slice(Math.max(0, bare[0].at - 6), bare[0].at).indexOf('board.') > -1, 'and that one is #board, not a consumer');
});
test('v2.6.103: the bot helper lock sends the ALL shape -- allowLocal:false, or it locks nothing', () => {
  const A = loadClient(CLIENT);
  const all = A.helperPolicyFor('all');
  eq(all.allowLocal, false, "'all' is the locked-to-the-table mode; allowLocal:true is 'local' and hx() falls through to each player's own Settings");
  eq(all.tournament, false);
  assert(Object.keys(all.settings).length > 0 && Object.values(all.settings).every(v => v === true), 'every helper on');
  const sent = [];
  A.net.status = 'in'; A.net.you = 'Host'; A.net.isHost = true;
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) };
  A.net.helperPolicy = { settings: {}, allowLocal: true, tournament: false };
  A.netBotHelperLock();
  const push = sent.find(m => m.t === 'setHelperPolicy');
  assert(push, 'the lock pushes a policy');
  eq(push.policy.allowLocal, false, 'the lock is a LOCK -- this is the bug: it used to send allowLocal:true');
  eq(push.policy.tournament, false, 'bots run without tournament mode');
  assert(Object.values(push.policy.settings).every(v => v === true), 'with every helper on');
  sent.length = 0;
  A.netBotHelperLock();
  eq(sent.length, 0, 'idempotent: a second bot never re-locks or overwrites the remembered policy');
  A.netBotHelperUnlock();
  const back = sent.find(m => m.t === 'setHelperPolicy');
  assert(back && back.policy.allowLocal === true, "the host's own policy comes back when the last bot leaves");
  A.net.ws = null; A.net.status = 'off'; A.net.isHost = false; A.net.helperPolicy = null;
});
test('v2.6.104: leaving a room hands the helper policy back BEFORE the leave verb, and quietly', () => {
  const A = loadClient(CLIENT);
  const sent = [];
  A.net.status = 'in'; A.net.you = 'Host'; A.net.isHost = true; A.net.room = 'R';
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)), close(){} };
  const mine = { settings: { counts: false }, allowLocal: true, tournament: false };
  A.net.helperPolicy = mine;
  A.netBotHelperLock();
  eq(sent.filter(m => m.t === 'setHelperPolicy').length, 1, 'locked');
  sent.length = 0;
  A.mpLeave();
  const order = sent.map(m => m.t);
  const iPol = order.indexOf('setHelperPolicy'), iLeave = order.indexOf('leave');
  assert(iPol > -1, 'the policy is handed back when the host leaves with bots still seated -- v2.6.103 made the lock real, so leaving it behind strands the remaining players');
  assert(iLeave > -1 && iPol < iLeave, 'and it rides BEFORE `leave`: the server drops the connection from the room there (srv 1261), after which every REF_VERB answers \'Join a room first\'');
  eq(JSON.stringify(sent[iPol].policy), JSON.stringify(mine), "restores the room's own policy, not the locked one");
  A.net.ws = null; A.net.status = 'off'; A.net.isHost = false; A.net.helperPolicy = null; A.net.room = null;
});
test('v2.6.104: the quiet flag is only for the teardown path -- a normal unlock still says so', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/function netBotHelperUnlock\(quiet\)/.test(html), 'the unlock takes the flag');
  assert(/if\(!quiet\) toast\('\\u21ba Helper policy restored'\)/.test(html), 'removing the last bot by hand still toasts');
  assert(/try\{ netBotHelperUnlock\(true\); \}catch\(_e\)\{\}\n  if\(net\.status==='in'\) mpSend\(\{t:'leave'\}\);/.test(html), 'the leave path is quiet, and the ordering is pinned in the source too');
  const tdAt = html.indexOf('function netBotsTeardown()');
  const td = html.slice(tdAt, html.indexOf('\n}', tdAt));   // the function body only -- the lock/unlock pair sits right after it
  const tdCode = td.replace(/\/\/[^\n]*/g, '');   // strip prose: the comment in there NAMES netBotHelperUnlock to explain why it is absent (second time this session a comment tripped a source census -- match code, not words)
  assert(!/netBotHelperUnlock/.test(tdCode), 'the restore deliberately does NOT live in the teardown -- it would bounce from there');
});

/* ---------- v2.6.105: CLOSE TABLE ---------- */
test('v2.6.105: mpCanCloseRoom -- ask only when somebody else would be left behind; bots are not somebody', () => {
  const A = loadClient(CLIENT);
  A.net.status = 'in'; A.net.you = 'Alice'; A.net.isHost = true; A.net.watchers = 0; A.net.watcherList = [];
  A.net.roster = [{ seat: 1, name: 'Alice' }];
  eq(A.mpCanCloseRoom(), false, 'a host alone: leaving already ends it, so do not ask a question with one answer');
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'B1', bot: true }];
  eq(A.mpCanCloseRoom(), false, 'alone with bots is still alone -- srv-2.6.36 closes the room when the last human leaves');
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }];
  eq(A.mpCanCloseRoom(), true, 'another human: leave and close are genuinely different outcomes');
  A.net.roster = [{ seat: 1, name: 'Alice' }]; A.net.watcherList = [{ name: 'Eve' }];
  eq(A.mpCanCloseRoom(), true, 'a spectator counts too -- closing disconnects them');
  A.net.watcherList = []; A.net.isHost = false;
  A.net.roster = [{ seat: 1, name: 'Alice' }, { seat: 2, name: 'Bob' }];
  eq(A.mpCanCloseRoom(), false, 'not the host, not your call');
  A.net.isRef = true;
  eq(A.mpCanCloseRoom(), true, 'a referee reaches every host verb (v2.6.83), this one included');
  A.net.isRef = false; A.net.status = 'off'; A.net.roster = []; A.net.you = null;
});
test('v2.6.105: mpCloseRoom sends the verb, and `closed` tears down WITHOUT a rejoin loop', () => {
  const A = loadClient(CLIENT);
  const sent = [];
  A.net.status = 'in'; A.net.you = 'Alice'; A.net.isHost = true; A.net.room = 'R';
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)), close(){} };
  A.mpCloseRoom();
  assert(sent.some(m => m.t === 'closeRoom'), 'the host asks the server to end it -- the server answers `closed` to everyone, this client included');
  sent.length = 0;
  A.MP_HANDLERS.closed({ t: 'closed', msg: 'Alice closed the table.' });
  eq(A.net.status, 'off', "status is 'off', so ws.onclose cannot start the 2.5 s rejoin against a room that no longer exists");
  eq(A.net.room, null, 'and the client is fully out');
  eq(sent.some(m => m.t === 'leave'), false, 'no `leave` is sent to a room that is already gone');
  A.net.ws = null; A.net.isHost = false;
});
test('v2.6.105: the menu wiring -- Close table is online-only, and Leave seat offers the three-way to a host with company', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(inRoom\(\)\) _hostSub\.push\('-', \{label:'Close table/.test(html), 'Close table sits in the Host menu and only online -- a hotseat has no room to close');
  assert(/if\(mpCanCloseRoom\(\)\)\{/.test(html), 'Leave seat consults the gate');
  assert(/kind:'choose'[\s\S]{0,240}okText:'Leave only', altText:'Close the table'/.test(html), 'three-way: leave only / close / cancel');
  assert(/if\(r==='alt'\) mpCloseRoom\(\); else if\(r==='ok'\) mpLeave\(\);/.test(html), "and cancel (null) does neither -- the default must be to do nothing");
});

/* ---------- v2.6.106: THE CONTRACT ROUND ---------- */
test('v2.6.106: SAY grew by APPENDING -- every pre-existing index is exactly where it was', () => {
  const A = loadClient(CLIENT);
  const was = ['Hold on\u2026', 'No block', 'Block!', 'No reaction', 'It resolves', 'Yes', 'No', 'Pass'];
  was.forEach((p, i) => eq(A.SAY[i], p, 'index ' + i + ' must not move: `say` carries an INDEX and the bot mirrors this array, so a reorder renumbers every phrase for every older peer with no error anywhere'));
  eq(A.SAY[8], 'Any blocks?', 'new: the asking side of a phrase that only existed as an answer');
  eq(A.SAY[9], 'Any reaction?');
  eq(A.SAY.length, 10);
});
test('v2.6.106: the protocol doc freezes exactly what the client emits -- no drift between §12 and the code', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const doc = require('fs').readFileSync(require('path').resolve(__dirname, 'ELYSIUM-PROTOCOL.md'), 'utf8');
  // every action verb the Actions menu can log must appear verbatim in the frozen block
  const verbs = ['blocks.', 'hunts.', 'attempts to rescue a vampire from torpor.', 'attempts to rescue their own vampire from torpor.', 'commits diablerie!', 'takes a card action.', 'takes an undirected action.', 'calls a political action.'];   // v2.6.137/138: + the undirected card action, + the own-vampire rescue
  for (const v of verbs) {
    assert(html.includes("'" + v + "'"), 'the client still emits: ' + v);
    assert(doc.includes('`NAME ' + v + '`'), '§12 freezes it: ' + v + ' -- the bot grammar had these as "unverified (main-project ask)" until now');
  }
  assert(doc.includes('`NAME casts N vote for.`') && doc.includes('`NAME casts N votes against.`'), '§12 carries both vote shapes, singular and plural');
  // §12.1 index table must agree with the live array, row for row
  const A = loadClient(CLIENT);
  const rows = [...doc.matchAll(/^\| (\d) \| `([^`]+)` \|/gm)].map(m => [ +m[1], m[2] ]);
  eq(rows.length, A.SAY.length, '§12.1 has a row per phrase');
  rows.forEach(([i, phrase]) => eq(phrase, A.SAY[i], '§12.1 row ' + i + ' matches the live SAY'));
});
test('v2.6.106: the Vote submenu -- a political action IS an action, casting votes is not', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/\{label:'Political action', fn:act\('calls a political action\.','calls a vote'(,true,true)?\)\}/.test(html),   // v2.6.137: + the undirected flag
    'Political action goes through act(): it locks, closes the play batch and carries the target suffix, so a bot block step runs on it exactly as on a bleed');
  const vote = html.slice(html.indexOf('const actVote='), html.indexOf("items.push({label:'Actions'"));
  assert(!/resolvePlayedActions\(\)/.test(vote), 'casting votes must NOT close the play batch');
  assert(!/setLocked\(/.test(vote), 'and must NOT lock: a titled minion keeps its votes while locked');
  assert(/vote'\+\(n===1\?'':'s'\)/.test(vote), 'singular at 1, plural above -- the shape §12 froze');
  assert(/Math\.max\(1, Math\.min\(99, parseInt\(v,10\)\|\|0\)\)/.test(vote), 'clamped 1..99 like Bleed X');
});

/* ---------- v2.6.107: THREE VOICES ---------- */
test('v2.6.107: the helper key lives in BOTH lists -- client HELPER_DEFS and server HELPER_KEYS are one contract', () => {
  const A = loadClient(CLIENT);
  const srv = require('fs').readFileSync(require('path').resolve(__dirname, 'elysium-server.js'), 'utf8');
  const keys = A.HELPER_DEFS.map(d => d.key);
  assert(keys.includes('chatFx'), 'the client knows the key');
  const m = srv.match(/const HELPER_KEYS = \[([^\]]*)\]/);
  assert(m, 'found the server list');
  const srvKeys = [...m[1].matchAll(/'([^']+)'/g)].map(x => x[1]);
  // the whole point: cleanHelperPolicy builds `settings` from the SERVER list alone,
  // so any key the client knows and the server does not is dropped from every host-locked policy
  const missing = keys.filter(k => !srvKeys.includes(k));
  eq(missing.length, 0, 'keys the client has and the server drops: ' + missing.join(','));
  const extra = srvKeys.filter(k => !keys.includes(k));
  eq(extra.length, 0, 'keys the server accepts and the client never sets: ' + extra.join(','));
});
test('v2.6.107: the chat tier is a VARIANT of the one bubble, overriding only what must change', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/function sayBubble\(role, who, seat, text, variant\)/.test(html), 'one recipe, parameterised -- a parallel chatBubble mount would be a second path to drift from');
  assert(/d\.className = \(\(variant==='chat'\) \? 'sayb chatb ' : 'sayb '\)\+sayTextClass\(variant\)/.test(html), "the variant only adds a class; 'sayb' stays the default for quick phrases and verdicts (v2.6.120: + the text recipe class)");
  assert(/while\(_sayFxActive\.length>=3\)/.test(html), 'and the eviction budget stays SHARED -- three bubbles is the whole screen, chat included');
  // the calmer typography: smaller than the phrase face, and a measure that wraps instead of stretching
  assert(/\.sayb\.chatb\{max-width:min\(46ch, 70vw\)\}/.test(html), 'a narrow column, not 92vw');
  assert(/\.sayb\.chatb \.saytxt\{font:700 clamp\(15px, 1\.6vw, 24px\)/.test(html), 'normal reading size (the phrase face is clamp(22px,4.5vw,58px)); v2.6.118: weight 700 for legibility -- the SIZE is what this pins');
  assert(/\.sayb\.chatb \.saycircle\{width:110px/.test(html), 'the 190px medallion would swallow a 16px line -- scaled with the text');
  assert(/\.sayb \.saytxt\{display:block; position:relative; z-index:1; font:700 clamp\(22px, 4\.5vw, 58px\)/.test(html), 'the QUICK PHRASE face is untouched: "Block!" is still a shout across the table');
});
test('v2.6.107: chat animation is gated by its own helper, and the log line never is', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const cb = html.slice(html.indexOf('function chatBubble('), html.indexOf('function chatBubble(') + 900);
  assert(/if\(!hx\('chatFx'\)\) return;/.test(cb), 'hideable locally, host-lockable, off in tournament mode like every helper');
  // the gate sits in the BUBBLE, not in the chat handler: turning the animation off must not cost you the message
  const handler = html.slice(html.indexOf('  chat(m){'), html.indexOf('  chat(m){') + 420);
  assert(/log\(/.test(handler) && !/hx\('chatFx'\)/.test(handler), 'the chat line still reaches the log with the animation off');
});

/* ---------- v2.6.108: THE BOT PANEL ---------- */
test('v2.6.108: botPanelRead never trusts the bot and never throws into the render loop', () => {
  const A = loadClient(CLIENT);
  const live = { status: () => ({ state: 'held', waitingFor: 'hold: Johan', until: null, seat: 2, name: 'Astrid', step: 'release-hold', canStep: true }) };
  const r = A.botPanelRead(live);
  eq(r.name, 'Astrid'); eq(r.state, 'held'); eq(r.waitingFor, 'hold: Johan');
  eq(r.until, null, 'a hold has NO deadline by design (bot 615) -- it ends when a human says so');
  eq(r.step, 'release-hold'); eq(r.canStep, true);
  // status() is THEIR contract; the panel repaints 4x a second and must survive every shape
  eq(A.botPanelRead({ status: () => { throw new Error('boom'); } }).canStep, false, 'a throwing status() degrades to a readable row');
  eq(A.botPanelRead({ status: () => null }).waitingFor, 'no status');
  eq(A.botPanelRead({}).canStep, false, 'a bot with no status() at all (an older release) still renders');
  eq(A.botPanelRead(null).canStep, false);
  eq(A.botPanelRead({ status: () => ({ until: -5 }) }).until, null, 'a nonsense deadline is no deadline');
  eq(A.botPanelRead({ status: () => ({ canStep: true }) }).canStep, true);
});
test('v2.6.108: the countdown reads seconds, and says nothing where there is nothing to say', () => {
  const A = loadClient(CLIENT);
  const now = 1000000;
  eq(A.botPanelCountdown(now + 7400, now), '7s');
  eq(A.botPanelCountdown(now - 3000, now), '0s', 'an expired deadline floors at 0, never counts negative');
  eq(A.botPanelCountdown(null, now), '\u2014', 'a hold gets an em-dash, not a fake number');
  // every step rung the bot can name must have a button label, or the button says "Step" and the user guesses
  ['release-hold', 'resolve-ask', 'resolve-pq', 'resolve-phase', 'resolve-vote'].forEach(k => assert(A.BOT_STEP_LABEL[k], 'labelled: ' + k));   // v2.6.140: bot v0.6.195's combat step and vote poll
});
test('v2.6.108: botPanelSeats collects this tab\'s bots in both modes and tolerates neither existing', () => {
  const A = loadClient(CLIENT);
  const b = n => ({ status: () => ({ name: n, state: 'idle', waitingFor: 'nothing pending' }) });
  A.hotBots[3] = b('Seat3'); A.hotBots[2] = b('Seat2');
  eq(A.botPanelSeats().map(r => r.key).join(','), 's2,s3', 'offline seats in seat order');
  delete A.hotBots[2]; delete A.hotBots[3];
  A.netBots['Bram'] = { bot: b('Bram') }; A.netBots['Astrid'] = { bot: b('Astrid') };
  eq(A.botPanelSeats().map(r => r.key).join(','), 'nAstrid,nBram', 'online by name -- host-only, since only the host holds the sockets');
  A.netBots['Ghost'] = {};
  eq(A.botPanelSeats().length, 2, 'a half-torn-down entry is skipped, not rendered as a broken row');
  delete A.netBots['Bram']; delete A.netBots['Astrid']; delete A.netBots['Ghost'];
  eq(A.botPanelSeats().length, 0);
});
test('v2.6.108: debug is refused under Tournament mode -- the bot cannot see the mode, so we enforce it', () => {
  const A = loadClient(CLIENT);
  A.conv.tournament = false; A.net.helperPolicy = null;
  eq(A.botDebugAllowed(), true, 'an ordinary table may run a debug bot');
  A.net.helperPolicy = { settings: {}, allowLocal: false, tournament: true };
  eq(A.botDebugAllowed(), false, 'online tournament refuses it: debug is perfect information about one seat');
  A.net.helperPolicy = null;
  // v2.6.110: THE MIRROR BUG -- conv.tournament is the player's STORED preference and must NOT override the dropdown
  A.conv.tournament = true;
  A.__doc._ids['offHelpers'] = null;                      // explicitly no dropdown: $() must return null, not the generic stub
  eq(A.botDebugAllowed(), false, 'with no dropdown present, conv.tournament is the only signal and earns the veto');
  delete A.__doc._ids['offHelpers'];
  // but the setup panel's dropdown IS the authority for offline tables
  const fakeOff = { value: 'all', disabled: false };
  A.__doc._ids['offHelpers'] = fakeOff;
  eq(A.botDebugAllowed(), true, "v2.6.110: the dropdown says Helpers on, conv.tournament says tournament -- the DROPDOWN wins, because it is the table's mode, picked deliberately. This was the mirror bug: v2.6.109 let the stored preference override the visible UI");
  fakeOff.value = 'tournament';
  eq(A.botDebugAllowed(), false, 'and when the dropdown says tournament, it is refused regardless of conv');
  delete A.__doc._ids['offHelpers'];
  A.conv.tournament = false;
  // and the spawn option can never be true while it is refused, whatever the checkbox says
  A.net.helperPolicy = { tournament: true };
  eq(A.botDebugOn(), false, 'botDebugOn goes through the gate -- a stale checked box cannot leak perfect information into a tournament');
  A.net.helperPolicy = null;
});
test('v2.6.108: the panel is BOARD_CHROME, and both spawn paths pass the debug option', () => {
  const A = loadClient(CLIENT);
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const el = { closest: q => (String(q).includes('#hotBotBtn') ? {} : null) };
  eq(A.isBoardChrome(el), true, 'the panel swallows the wheel and never starts a pan -- one line in the v2.6.103 constant, both gestures');
  eq((html.match(/debug:botDebugOn\(\)/g) || []).length, 2, 'BOTH spawn paths pass it: online netBotAdd and offline hotBotAdd');
  assert(/Run bot turns/.test(html), 'the offline sweep moved INTO the panel -- step() pulls a wait forward, it does not play a turn');
  assert(html.indexOf("el.textContent='\\ud83e\\udd16 \\u25b6'") === -1, 'and the old floating button is gone, not left competing for the same corner');
});

/* ---------- v2.6.109: the review found three wiring gaps in v2.6.108 -- pinned ---------- */
test('v2.6.109: the panel shows and hides SYMMETRICALLY on both bot paths, and the offline debug row follows the alpha note', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  // (1) online never showed it: the mount lived only on the offline path
  const add = html.slice(html.indexOf('async function netBotAdd('), html.indexOf('async function netBotAdd(') + 3200);
  assert(/netBotHelperLock\(\);\n\s*botCfgSeed\(\);[^\n]*\n\s*hotBotBtnShow\(true\);/.test(add), 'netBotAdd mounts the panel right after the helper lock (v2.6.139: and the tempo seed between them)');
  const rem = html.slice(html.indexOf('function netBotRemove('), html.indexOf('function netBotsTeardown('));
  assert(/hotBotBtnShow\(false\);/.test(rem), 'netBotRemove asks it to collapse away (it only does when the last bot is gone)');
  const td = html.slice(html.indexOf('function netBotsTeardown('), html.indexOf('function netBotsTeardown(') + 700);
  assert(/hotBotBtnShow\(false\);/.test(td), 'and so does the teardown');
  // (2) the hide is CONDITIONAL on there being no bots left -- a remove of one of three must not kill the panel
  const show = html.slice(html.indexOf('function hotBotBtnShow(on){'), html.indexOf('function hotBotBtnShow(on){') + 600);
  assert(/if\(!on && !botBtnWanted\(\)\)\{/.test(show), 'hide only when nothing wants it (v2.6.139: no bot in this tab AND not a seated human at an online bot table)');
  assert(/function botBtnWanted\(\)\{ return botPanelSeats\(\)\.length>0 \|\|/.test(html), '...and the registry is still the first reason to show it');
  // (3) offline: the debug row is the alpha note\'s sibling and must follow the same toggle
  const rs = html.slice(html.indexOf("const _an=$('#offAlphaNote');"), html.indexOf("const _an=$('#offAlphaNote');") + 400);
  assert(/botDebugSync\(\);/.test(rs), 'renderOfflineSeats re-syncs the debug row (it used to wait for a dropdown change)');
});
test('v2.6.109: the 4 Hz loop rebuilds the DOM only when the panel\'s SHAPE changes -- a plain tick never eats a click', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const r = html.slice(html.indexOf('function botPanelRender(){'), html.indexOf('function botBoxMount(){'));   // v2.6.187: the rows live in the bot box the hub's gear opens
  assert(/const sig='o\|'\+rows\.map\(/.test(r), 'a shape signature (rows, names, reasons, rungs, steppability, has-deadline, the settings) -- v2.6.187: the box exists only open, so the open state left it');
  assert(/if\(box\._botSig===sig\)\{/.test(r), 'an unchanged shape short-circuits');
  const iPaint = r.indexOf('botHubPaint(hub, hs);'), iShut = r.indexOf('if(!_botPanelOpen)');
  assert(/const hs=botHubState\(rows\);/.test(r) && iPaint > 0 && iShut > iPaint, 'v2.6.187: the hub is painted every tick, box open or not');
  const paint = html.slice(html.indexOf('function botHubPaint('), html.indexOf('function botHubMount('));
  assert(!/\bel\.innerHTML=/.test(paint) && /face\.dataset\.ic!==face2/.test(paint), 'and IN PLACE -- classes, the count, the face only when it changes -- never rebuilt under the pointer');
  assert(!/\bhub\.innerHTML\s*=/.test(r), 'the render loop never writes the hub\'s markup (it is built once, in botHubMount)');
  assert(/c\.textContent=botPanelCountdown\(r\.st\.until, now\)/.test(r), 'and only rewrites the countdown text in place');
  assert(/class="botPanelCd" data-i="'\+i\+'"/.test(r), 'the countdown span is addressable for that in-place update');
  const sigLine = r.slice(r.indexOf('const sig='), r.indexOf('\n', r.indexOf('const sig=')));
  assert(!/until\)/.test(sigLine) || /until==null\?'-':'t'/.test(sigLine), 'the DEADLINE VALUE is deliberately NOT in the signature -- only whether one exists -- or every second would rebuild the buttons');
});

/* ---------- v2.6.111: TWO NAMES FOR ONE THING ---------- */
test('v2.6.111: the helperPolicy broadcast lands -- the server calls the field `policy`, `joined` calls it `helperPolicy`', () => {
  const A = loadClient(CLIENT);
  const srv = require('fs').readFileSync(require('path').resolve(__dirname, 'elysium-server.js'), 'utf8');
  // the two server send sites really do disagree -- that is the fact this test exists to pin
  assert(/bcast\(room, \{ t:'helperPolicy', policy: room\.helperPolicy \}\)/.test(srv), "the broadcast carries `policy`");
  assert(/msg\.helperPolicy = room\.helperPolicy/.test(srv), '`joined` carries `helperPolicy`');
  const locked = { settings: { on: true, passConfirm: true }, allowLocal: false, tournament: false };
  A.net.status = 'in'; A.conv.tournament = true;        // the local setting hx() falls through to when the policy is lost
  A.MP_HANDLERS.helperPolicy({ t: 'helperPolicy', policy: locked });
  assert(A.net.helperPolicy, 'the LIVE broadcast shape lands -- reading only m.helperPolicy nulled it, and then hx() fell through to the local conv.tournament: every helper off on a table created with "All helpers on"');
  eq(A.net.helperPolicy.allowLocal, false);
  eq(A.hx('on'), true, 'and the table policy beats the local tournament setting, which is the whole point of locking it');
  A.MP_HANDLERS.helperPolicy({ t: 'helperPolicy', helperPolicy: locked });
  assert(A.net.helperPolicy, 'the joined-style name still works, so an older or newer server both land');
  A.MP_HANDLERS.helperPolicy({ t: 'helperPolicy' });
  eq(A.net.helperPolicy, null, 'and a genuinely empty push still clears it');
  A.conv.tournament = false; A.net.status = 'off'; A.net.helperPolicy = null;
});
test('v2.6.111: create sends the policy the dropdown names, and `all` really means locked-and-on', () => {
  const A = loadClient(CLIENT);
  const all = A.helperPolicyFor('all');
  eq(all.allowLocal, false); eq(all.tournament, false);
  assert(A.HELPER_DEFS.every(d => all.settings[d.key] === true), 'every helper on');
  A.net.status = 'in'; A.net.helperPolicy = all; A.conv.tournament = true;
  A.HELPER_DEFS.forEach(d => eq(A.hx(d.key), true, d.key + ' is on under an all-locked table even with local tournament set'));
  A.conv.tournament = false; A.net.status = 'off'; A.net.helperPolicy = null;
});

/* ---------- v2.6.112: ABSENT IS NOT OFF ---------- */
test('v2.6.112: a helper key the locked policy never mentions falls through to local, not to OFF', () => {
  const A = loadClient(CLIENT);
  A.net.status = 'in'; A.conv.tournament = false;
  // exactly what a srv-2.6.35 room stamps: cleanHelperPolicy rebuilds settings from ITS OWN
  // HELPER_KEYS, so a helper newer than the running server is simply not in the map
  const older = { settings: {}, allowLocal: false, tournament: false };
  A.HELPER_DEFS.filter(d => d.key !== 'chatFx').forEach(d => { older.settings[d.key] = true; });
  A.net.helperPolicy = older;
  eq('chatFx' in older.settings, false, 'the older server never heard of this key');
  eq(A.hx('on'), true, 'keys the table DOES govern still come from the table');
  eq(A.hx('chatFx'), true, "v2.6.107's chat animation was dead on every srv-2.6.35 table: absent read as off, so chatBubble returned before it ever drew");
  // and a key the table genuinely turns OFF is still off -- that is the distinction
  older.settings.chatFx = false;
  eq(A.hx('chatFx'), false, '"the table says off" and "the table has never heard of this" must not collapse into one answer');
  delete older.settings.chatFx;
  // tournament still wins over everything, known key or not
  A.net.helperPolicy = { settings: {}, allowLocal: false, tournament: true };
  eq(A.hx('chatFx'), false, 'tournament mode is absolute -- an unknown key must not become a hole in it');
  eq(A.hx('on'), false);
  A.net.helperPolicy = null; A.net.status = 'off';
});
test('v2.6.112: the bot panel sits top-right, clear of the pool globe (v2.6.187: the bot hub -- each player may drag it; one nobody has moved stands top right, under the menu bar)', () => {
  const A = loadClient(CLIENT);
  eq(A.BRING_HOME.h, 'r', 'right'); eq(A.BRING_HOME.v, 't', 'anchored to the top -- not the bottom, where a laptop viewport puts the pool globe over it');
  const c = A.botHubWanted(1280, 800);
  eq(c.x, 1280 - A.BRING_HOME.x); eq(c.y, A.BRING_HOME.y);
  assert(c.y - 28 >= 74, 'the 56 px hub stands under the menu bar (v2.6.112: top 74): its top edge at ' + (c.y - 28));
  assert(c.y >= A.BRING_EDGE && 1280 - c.x >= A.BRING_EDGE, 'and its ring opens where it stands');
});

/* ---------- v2.6.113: WHOSE BUBBLE ---------- */
test('v2.6.113: chatBubbleWanted -- three modes, and an unknown value falls back to the default', () => {
  const A = loadClient(CLIENT);
  A.net.you = 'Johan';
  A.conv.chatBubbles = 'others';
  eq(A.chatBubbleWanted('Astrid'), true, 'default: other people pop');
  eq(A.chatBubbleWanted('Johan'), false, 'default: your own line does not -- the v2.6.50 behaviour, now a CHOICE instead of a hard-coded test in the handler');
  A.conv.chatBubbles = 'all';
  eq(A.chatBubbleWanted('Johan'), true, 'Show all includes your own');
  eq(A.chatBubbleWanted('Astrid'), true);
  A.conv.chatBubbles = 'none';
  eq(A.chatBubbleWanted('Astrid'), false, 'Hide all means all');
  eq(A.chatBubbleWanted('Johan'), false);
  A.conv.chatBubbles = 'nonsense';
  eq(A.chatBubbleWanted('Johan'), false, 'a stored value from another build falls back to the default rather than showing everything');
  eq(A.chatBubbleWanted('Astrid'), true);
  A.conv.chatBubbles = 'others'; A.net.you = null;
});
test('v2.6.113: the local filter can only SUBTRACT from what the table allows', () => {
  const A = loadClient(CLIENT);
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const cb = html.slice(html.indexOf('function chatBubble(who, seat, text'), html.indexOf('function chatBubble(who, seat, text') + 900);   // v2.6.115 added a 4th parameter -- anchor on the stem
  const iTable = cb.indexOf("hx('chatFx')"), iMine = cb.indexOf('chatBubbleWanted(');
  assert(iTable > -1 && iMine > iTable, "the TABLE's gate is asked first: a local preference must never show a bubble the host has locked off, or tournament mode has a hole in it");
  // the handler no longer decides who: that is what made it unchoosable
  const h = html.slice(html.indexOf('  chat(m){'), html.indexOf('  chat(m){') + 340);
  assert(!/!==\(net\.you/.test(h), 'the "not mine" test is out of the handler');
  assert(/chatBubble\(m\.who, 0, m\.msg, 'wire'\)/.test(h), 'which now calls unconditionally and lets the filter decide -- tagged `wire` since v2.6.115 so the filter can tell an echo from a first showing');
  // and the setting persists like every other conv value
  assert(/chatBubbles:'others'/.test(html), 'a default in conv');
  assert(/s\.chatBubbles==='all'\|\|s\.chatBubbles==='others'\|\|s\.chatBubbles==='none'/.test(html), 'validated on load');
  assert(/'hoverPreview','chatBubbles'/.test(html), 'and carried by settings profiles like its neighbour');
  // quick phrases must be untouched -- they have their own animation and their own setting
  const sb = html.slice(html.indexOf('function sayBubble(role, who, seat, text, variant)'), html.indexOf('function sayBubble(role, who, seat, text, variant)') + 700);
  assert(!/chatBubbleWanted/.test(sb), 'sayBubble never consults the chat filter');
});

/* ---------- v2.6.114: the tiers never cross ---------- */
test('v2.6.114: a quick phrase NEVER reaches the chat tier, and chat never reaches the loud one', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const body = html.slice(html.indexOf('function sayBubble(role, who, seat, text, variant)'));
  // exactly one caller asks for the calm tier; the rest are the loud one
  const calls = [];
  for (let i = body.indexOf('sayBubble('); i > -1; i = body.indexOf('sayBubble(', i + 1)) {
    const line = body.slice(i, body.indexOf('\n', i));
    if (/^sayBubble\(role, who, seat, text, variant\)/.test(line)) continue;   // the definition
    calls.push(/'chat'/.test(line) ? 'chat' : 'loud');
  }
  eq(calls.filter(c => c === 'chat').length, 1, 'ONE caller asks for .chatb -- chatBubble, and nothing else');
  assert(calls.filter(c => c === 'loud').length >= 2, 'the quick phrase and the resolver verdict both stay loud');
  // showSay is the quick-phrase path: it must not know the chat tier exists
  const sy = html.slice(html.indexOf('function showSay(i, who, seat)'), html.indexOf('function restoreFromPub('));
  assert(!/chatBubble/.test(sy), "a quick phrase must not also pop a chat bubble -- Johan's ask: a phrase is meant to be seen, and seen ONCE");
  assert(!/'chat'/.test(sy), 'and never asks sayBubble for the calm variant');
  // and the chat handler is not a second route into the phrase table
  const ch = html.slice(html.indexOf('  chat(m){'), html.indexOf('  chat(m){') + 340);
  assert(!/showSay|SAY\[/.test(ch), 'the chat channel never renders a quick phrase');
});

/* ---------- v2.6.115: THE ECHO, THE STOPWATCH AND THE X ---------- */
test('v2.6.115: the wire echo of your OWN chat line never bubbles, in any mode', () => {
  const A = loadClient(CLIENT);
  A.net.you = 'Johan';
  A.conv.chatBubbles = 'all';
  eq(A.chatBubbleWanted('Johan'), true, "Show all still shows your own line -- painted by the SEND path, the moment you press Enter");
  eq(A.chatBubbleWanted('Johan', 'wire'), false, 'but the server echoing it back does NOT paint a second one -- the double bubble Johan reported');
  eq(A.chatBubbleWanted('Astrid', 'wire'), true, 'someone else arrives only over the wire, so the wire must still be allowed to bubble');
  A.conv.chatBubbles = 'others';
  eq(A.chatBubbleWanted('Johan'), false, 'Hide mine is unchanged');
  eq(A.chatBubbleWanted('Johan', 'wire'), false);
  eq(A.chatBubbleWanted('Astrid', 'wire'), true);
  A.conv.chatBubbles = 'none';
  eq(A.chatBubbleWanted('Astrid', 'wire'), false, 'Hide all still means all');
  A.conv.chatBubbles = 'others'; A.net.you = null;
});
test('v2.6.115: only the wire side is tagged -- the send path stays the one that paints', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const h = html.slice(html.indexOf('  chat(m){'), html.indexOf('  chat(m){') + 340);
  assert(/chatBubble\(m\.who, 0, m\.msg, 'wire'\)/.test(h), 'the handler marks its call as the echo');
  const _sa = html.indexOf("if(inRoom() || mpReconnecting()){ mpSend({t:'chat'"); assert(_sa > 0, 'the send path (cli-2.6.165: the reconnect outbox joined its condition)');
  const send = html.slice(_sa, _sa + 320);
  assert(/chatBubble\(_who, _seat, _msg\)/.test(send) && !/'wire'/.test(send), 'the sender-side paint is untagged: it is the one your own line keeps');
});
test('v2.6.115: dfxCancel is the ONE way a Reaction window stops early', () => {
  const A = loadClient(CLIENT);
  eq(typeof A.dfxCancel, 'function', 'exposed for the suite');
  eq(A.dfxCancel(), false, 'no window running -> nothing to cancel, and no throw');
  A.net.dfxT = setInterval(() => {}, 1000);
  eq(A.dfxCancel(), true, 'a running window is cancelled');
  eq(A.net.dfxT, null, 'and the timer handle is cleared, which is what every caller checks');
  eq(A.dfxCancel(), false, 'idempotent -- a second answer to the same window is a no-op');
});
test('v2.6.115: a quick phrase, a played card and an announced action all end the window', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const sy = html.slice(html.indexOf('function showSay(i, who, seat)'), html.indexOf('function restoreFromPub('));
  assert(/dfxCancel\(\);/.test(sy), 'the v2.6.33 behaviour, now through the shared path');
  const fx = html.slice(html.indexOf('function cardFx(c, kind, opts)'), html.indexOf('function cardFx(c, kind, opts)') + 2600);
  const iCancel = fx.indexOf('dfxCancel()'), iAnim = fx.indexOf("if(animMode==='all') return;");
  assert(iCancel > -1 && iAnim > iCancel, 'the cancel sits ABOVE the animMode early-returns -- a player who renders no animations still gets it, and a remote fx cancels exactly as my own play does');
  assert(/kind==='play' \|\| \(kind==='lock' && opts\.verb && !\/\^by \/\.test\(String\(opts\.verb\)\)\)/.test(fx), "a bare Lock carries no verb and is not an answer; an announced action's clone always does");
  const acts = html.slice(html.indexOf('function minionAct('), html.indexOf('function minionBleedAdd('));   // v2.6.187: act() and actBleed() left cardMenu -- the bot ring announces through them too
  assert((acts.match(/dfxCancel\(\)/g) || []).length >= 2, 'minionAct() and minionBleed() cancel locally too, for the autoLock-off case where no clone is emitted at all');
  assert(html.indexOf('const act=(verb,fxv,resolve=true,undir=false)=>()=>minionAct(c, verb, fxv, resolve, undir);') > 0 && html.indexOf('const actBleed=n=>()=>minionBleed(c, n);') > 0, 'and the card menu goes through them');
  // and the resolver counters deliberately do NOT: a bot writes its stealth tally at every announce
  const tally = html.slice(html.indexOf('  tally(m){'), html.indexOf('  tally(m){') + 700);
  assert(!/dfxCancel/.test(tally), 'a tally is not evidence that anybody reacted');
});
test('v2.6.115: the lobby X makes the bot LEAVE, and only closes its socket once the seat is gone', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const rem = html.slice(html.indexOf('function netBotRemove('), html.indexOf('function netBotsTeardown('));
  const iLeave = rem.indexOf("rec.bot.send({ t:'leave' })"), iWait = rem.indexOf('netBotLobbyHas(nm)'), iClose = rem.indexOf('rec.bot.close()');
  assert(iLeave > -1, "the bot departs on its OWN socket -- a bare close is a DISCONNECT and the server holds the seat for the reconnect window");
  assert(iWait > iLeave && iClose > iWait, 'the close waits for the lobby push to confirm the seat is gone');
  const iKick = rem.indexOf("t:'kick'");
  assert(iKick > iLeave && iKick < iClose, 'the host kick stays as the fallback for a bot whose socket is already dead');
  assert(/hotBotBtnShow\(false\);/.test(rem), 'netBotRemove asks the panel to collapse away (it only does when the last bot is gone)');
  assert(/async function netBotRemove/.test(html), 'and it is async, so the caller can await the confirmation');
});

/* ---------- v2.6.117: THE PERMANENT RESUME ---------- */
test('v2.6.117: a table that ends by `closed` is cleared and forgets its save -- it never becomes a solo save', () => {
  const A = loadClient(CLIENT);
  A.net.status = 'in'; A.net.room = 'R'; A.net.you = 'J'; A.net.deckUp = true;
  A.net.ws = { readyState: 1, send(){}, close(){} };
  const c = A.makeCard('Zip', 'crypt'); A.move(c, 'ready', {});
  A.__ls.setItem('elysium.game::R::J', 'the online save');
  assert(A.state.cards.size === 1, 'an online deal put a card on the felt');
  A.MP_HANDLERS.closed({ msg: 'The host closed the table.' });
  eq(A.state.cards.size, 0, 'the felt is cleared -- hadGame used to read inRoom(), which `closed` had already set to off, so the online board stayed and the minute autosave wrote it to the BARE key');
  eq(A.__ls.getItem('elysium.game::R::J'), null, "the room's own save is removed, as on an ordinary leave");
  eq(A.__ls.getItem('elysium.game'), null, 'and nothing landed on the solo key -- the permanent Resume Johan saw');
  eq(A.net.room, null); eq(A.net.deckUp, false);
});
test('v2.6.117: the failed-rejoin path clears the dead room\'s table the same way', () => {
  const A = loadClient(CLIENT);
  A.net.status = 're'; A.net.room = 'R'; A.net.you = 'J'; A.net.deckUp = true;
  const c = A.makeCard('Zip', 'crypt'); A.move(c, 'ready', {});
  A.__ls.setItem('elysium.game::R::J', 'the online save');
  A.MP_HANDLERS.err({ msg: 'No such room.' });
  eq(A.state.cards.size, 0, 'the room is gone; its cards go with it');
  eq(A.__ls.getItem('elysium.game::R::J'), null);
  eq(A.__ls.getItem('elysium.game'), null);
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/const hadGame=!!net\.deckUp;/.test(html), 'the question is whether an online deal put the cards here -- deckUp answers it without consulting net.status');
  const code = html.split('\n').filter(l => !/^const VERSION=/.test(l)).join('\n');   // the release note names the function too
  eq((code.match(/mpTableGone\(/g) || []).length, 3, 'one definition, two callers (mpLeave and the failed rejoin)');
});

/* ---------- v2.6.118: FIVE FROM THE FEEDBACK ROUND ---------- */
test('v2.6.118: four new rebindable actions with their defaults; § and Tab left the fixed list and the fixed dispatch block', () => {
  const A = loadClient(CLIENT);
  const by = {}; for (const a of A.ACTIONS) by[a.id] = a;
  for (const [id, key] of [['phaseNext', '§'], ['chatFocus', 'Enter'], ['cycleView', 'V'], ['activeHome', 'Tab']]) {
    assert(by[id], id + ' exists'); eq(by[id].grp, 'adv', id + ' is advanced'); eq(by[id].def, key, id + ' default key'); eq(typeof by[id].fn, 'function');
  }
  eq(!!by.chatFocus.nav && !!by.cycleView.nav && !!by.activeHome.nav, true, 'view/UI moves are not undo points');
  eq(!by.phaseNext.nav, true, 'the phase cycle IS an undo point, exactly like F1-F5');
  eq(typeof by.cycleView.when, 'function'); eq(typeof by.activeHome.when, 'function'); eq(typeof by.chatFocus.when, 'function'); eq(by.chatFocus.when, A.chatFocusWanted, 'v2.6.119: the gate also reads the focused control');
  eq(A.keyBinds.phaseNext, '§'); eq(A.keyBinds.activeHome, 'Tab');
  assert(!A.MOUSE_FIXED.some(m => /§/.test(m[0]) || /^Tab/.test(m[0])), 'the fixed-controls list no longer claims § or Tab');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(!/e\.key==='§'/.test(html) && !/e\.key==='Tab'\)\{ e\.preventDefault\(\); toggleActiveHome/.test(html), 'the fixed dispatch lines are gone -- the keymap owns both keys now');
  assert(/document\.addEventListener\('keydown',keyDispatch\);/.test(html), 'the global handler IS keyDispatch');
});
test('v2.6.118: keyBindsReconcile -- a newcomer whose default the player had already bound elsewhere starts unbound; the player\'s binding wins', () => {
  const A = loadClient(CLIENT);
  const draw = A.ACTIONS[0].id;
  A.keyBinds[draw] = 'V';                                   // as the loader would have applied it from storage
  const blanked = A.keyBindsReconcile({ [draw]: 'V' });
  eq(JSON.stringify(blanked), JSON.stringify(['cycleView']), 'cycleView (default V) yields to the stored binding');
  eq(A.keyBinds.cycleView, ''); eq(A.keyBinds[draw], 'V');
  A.keyBinds[draw] = 'D'; A.keyBinds.cycleView = 'V';
  eq(A.keyBindsReconcile({ [draw]: 'D' }).length, 0, 'no collision, nothing blanked');
  eq(A.keyBindsReconcile({ cycleView: 'V' }).length, 0, 'a stored key for the action itself is not a collision with itself');
});
test('v2.6.118: keyDispatch -- Enter focuses the chat line only when it is on screen; typing inside an input never dispatches; a when()-gated key is left to the browser', () => {
  const A = loadClient(CLIENT);
  let focused = 0, prevented = 0;
  A.__doc._ids['chatIn'] = { focus(){ focused++; }, hidden:false, classList:{ contains:()=>false, add(){}, remove(){}, toggle(){} } };
  A.__doc._ids['chatRow'] = { hidden:true };
  const ev = (key, extra) => Object.assign({ key, target:{ matches:()=>false }, preventDefault(){ prevented++; } }, extra || {});
  eq(A.chatVisible(), false);
  eq(A.keyDispatch(ev('Enter')), false, 'no chat line: the action does not apply -> not handled'); eq(focused, 0); eq(prevented, 0, 'and NOT prevented -- the browser keeps Enter');
  A.__doc._ids['chatRow'] = { hidden:false };
  eq(A.chatVisible(), true);
  eq(A.keyDispatch(ev('Enter')), true, 'chat line on screen: Enter is handled'); eq(focused, 1); eq(prevented, 1);
  eq(A.keyDispatch(ev('Enter', { target:{ matches:sel=>true } })), false, 'inside an input the keymap is silent (the field already has the caret)'); eq(focused, 1);
  A.__doc.activeElement = { tagName:'BUTTON' };
  eq(A.keyDispatch(ev('Enter')), false, 'v2.6.119: a FOCUSED button owns Enter -- not taken, not prevented, the control activates'); eq(focused, 1); eq(prevented, 1);
  A.__doc.activeElement = { tagName:'BODY' };
  eq(A.keyDispatch(ev('Enter')), true, 'a bare focus hands Enter to the chat line again'); eq(focused, 2); eq(prevented, 2);
  delete A.__doc.activeElement;
  eq(A.keyDispatch(ev('V')), false, 'cycleView is gated on tableView(): not in a room -> the key is not taken'); eq(prevented, 2);
  A.localTable = true;
  eq(A.keyDispatch(ev('V')), true, 'in a (hotseat) room the same key is handled'); eq(prevented, 3);
  A.localTable = false;
  delete A.__doc._ids['chatIn']; delete A.__doc._ids['chatRow'];
});
testA('v2.6.118: § cycles the phases through activatePhase -- -1 -> Unlock, Unlock -> Master, Discard wraps to Unlock', async () => {
  const A = loadClient(CLIENT);
  A.state.phase = -1;
  const ev = key => ({ key, target:{ matches:()=>false }, preventDefault(){} });
  eq(A.keyDispatch(ev('§')), true, 'the key is bound');
  await new Promise(r => setTimeout(r, 20));
  eq(A.state.phase, 0, 'before the first phase of a turn the cycle starts at Unlock');
  await A.phaseNext(); eq(A.state.phase, 1, 'Unlock -> Master (through phaseLeaveOK, which resolves on an empty board)');
  A.state.phase = 4; await A.phaseNext(); eq(A.state.phase, 0, 'Discard wraps to Unlock');
});
testA('v2.6.118: during the offline bot sweep the ACTING bot is net.turnSeat, and the human\'s seat is restored after -- what Tab (toggleActiveHome) reads', async () => {
  const A = loadClient(CLIENT);
  const HB = A.hotBridge;
  HB.reset([{ name:'You' }, { name:'Two', bot:true }]);
  HB.seats[2] = { name:'Two', deck:{}, lib:[], crypt:[] };
  A.net.roster = [{ seat:1, name:'You' }, { seat:2, name:'Two', bot:true }];
  A.net.you = 'You'; A.net.turnSeat = 1; A.localTable = true;
  const seen = [];
  HB.turn = seat => { seen.push({ seat, turnSeat: A.net.turnSeat }); setTimeout(() => HB.onPass(seat), 0); };
  const order = await A.hotRunBotTurns(1, 1);
  eq(JSON.stringify(order), '[2]');
  eq(seen.length, 1); eq(seen[0].turnSeat, 2, 'while the bot plays, IT is the active seat -- v2.6.117 kept the human here, so Tab always "went home"');
  eq(A.net.turnSeat, 1, 'the human\'s seat is back before pass() writes the next one');
  A.localTable = false; A.net.roster = []; HB.reset([]);
});
test('v2.6.118: Esc on the idle start screen skips goHome -- the felt and the pool globe stay off the welcome card (source pin: the handler is a document listener the harness cannot fire)', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(state\.picking\)\{ stopPicking\(\); return; \} if\(!tableIdle\(\)\) goHome\(\); clearSel\(\); \}/.test(html), 'the Esc rung reads the idle predicate before going home');
  const css = html.slice(0, html.indexOf('<script'));
  assert(/#sayFx \.sayb\.txt-crisp \.saytxt\{font-weight:700; color:#f4ecdc; text-shadow:0 1px 2px #000/.test(css), 'the crisp chat text (weight 700, brighter, tight dark halo) -- v2.6.120: now the .txt-crisp recipe, the chat tier\'s default via conv.chatText');
  assert(/\.sayb\.chatb \.saycircle\{width:110px; height:110px; opacity:\.32\}/.test(css) && /\.sayb\.chatb \.sayclan\{width:100px; height:100px; opacity:\.40\}/.test(css), 'the medallion and the clan mark keep their transparency');
});

/* ---------- v2.6.120: THE BUBBLE IS YOURS TO TUNE ---------- */
test('v2.6.120: sayBubbleMs -- 100% is exactly the v2.6.96 numbers; each tier reads ITS multiplier; out-of-range values fall back to 1.0', () => {
  const A = loadClient(CLIENT);
  eq(A.conv.sayDur, 1.0); eq(A.conv.chatDur, 1.0); eq(A.conv.sayText, 'normal'); eq(A.conv.chatText, 'crisp');
  eq(A.sayBubbleMs('Block!'), 3000); eq(A.sayBubbleMs('Block!', 'chat'), 3000);
  const long = 'x'.repeat(120); eq(A.sayBubbleMs(long), 7500); eq(A.sayBubbleMs(long, 'chat'), 7500);
  A.conv.sayDur = 0.5; A.conv.chatDur = 2.0;
  eq(A.sayBubbleMs('Block!'), 1500, 'quick phrases at 50%'); eq(A.sayBubbleMs('Block!', undefined), 1500, 'verdicts (no variant) share the quick-phrase tier');
  eq(A.sayBubbleMs('Block!', 'chat'), 6000, 'chat at 200%'); eq(A.sayBubbleMs(long, 'chat'), 15000, 'the 9 s cap is the base; the multiplier applies after it');
  A.conv.sayDur = 7; eq(A.sayBubbleMs('Block!'), 3000, 'an out-of-range value is ignored, not applied');
  A.conv.sayDur = 1.0; A.conv.chatDur = 1.0;
});
test('v2.6.120: sayTextClass -- per tier, unknown values fall to the tier default; the bubble element wears the class; the three CSS recipes set weight/colour/shadow only and sit after the .chatb rules', () => {
  const A = loadClient(CLIENT);
  eq(A.sayTextClass(), 'txt-normal'); eq(A.sayTextClass('chat'), 'txt-crisp');
  A.conv.sayText = 'crisp'; A.conv.chatText = 'soft'; eq(A.sayTextClass(), 'txt-crisp'); eq(A.sayTextClass('chat'), 'txt-soft');
  A.conv.sayText = 'bogus'; A.conv.chatText = 'bogus'; eq(A.sayTextClass(), 'txt-normal', 'unknown -> the quick-phrase default'); eq(A.sayTextClass('chat'), 'txt-crisp', 'unknown -> the chat default');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/d\.className = \(\(variant==='chat'\) \? 'sayb chatb ' : 'sayb '\)\+sayTextClass\(variant\);/.test(html), 'sayBubble puts the recipe class on the ONE element');
  assert(/d\.style\.animationDuration=sayBubbleMs\(text, variant\)\+'ms';/.test(html), 'and passes the tier to the timer');
  const css = html.slice(0, html.indexOf('<script'));
  for (const m of ['soft', 'normal', 'crisp']) {
    const sel = '#sayFx .sayb.txt-' + m + ' .saytxt{';
    assert(css.indexOf(sel) > 0, 'v2.6.121: recipe ' + m + ' is anchored on #sayFx -- an id outranks .sayb.chatb .saytxt wherever the rules sit (v2.6.120 relied on source order)');
    const rule = css.slice(css.indexOf(sel)); const body = rule.slice(0, rule.indexOf('}')); assert(!/font:|font-size|clamp\(/.test(body), 'recipe ' + m + ' never touches the size clamp');
  }
  assert(/const host=\$\('#sayFx'\);/.test(html), 'and #sayFx IS where every bubble mounts, so the anchor always applies');
  assert(!/\n\.sayb\.txt-/.test(css), 'no un-anchored recipe left behind');
  assert(/\.sayb\.chatb \.saycircle\{width:110px; height:110px; opacity:\.32\}/.test(css) && /\.sayb\.chatb \.sayclan\{width:100px; height:100px; opacity:\.40\}/.test(css), 'medallion + clan mark untouched');
  assert(!/\.sayb\.txt-[a-z]+ \.say(circle|clan)/.test(css), 'no recipe reaches the medallion or the clan mark');
});
test('v2.6.120: the four controls exist once under Table > Advanced, join the Lite/Full profile, the loader clamps them, and the chat-bubbles tooltip no longer claims a setting that did not exist', () => {
  const A = loadClient(CLIENT, { storage: { 'elysium.convenience': JSON.stringify({ sayDur: 0.75, chatDur: 9, sayText: 'crisp', chatText: 'weird' }) } });
  eq(A.conv.sayDur, 0.75, 'a stored in-range multiplier loads'); eq(A.conv.chatDur, 1.0, 'an out-of-range one is dropped'); eq(A.conv.sayText, 'crisp'); eq(A.conv.chatText, 'crisp', 'an unknown text mode keeps the default (v2.6.113 rule)');
  for (const k of ['sayDur', 'chatDur', 'sayText', 'chatText']) assert(A.SETTINGS_CONV_KEYS.includes(k), k + ' is in the profile (Reset restores it, (custom) sees it)');
  const d = A.settingsDefaults('full'); eq(d.conv.sayDur, 1.0); eq(d.conv.chatText, 'crisp');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const m = html.slice(html.indexOf('id="settingsModal"'), html.indexOf('id="settingsModal"') + 60000);
  for (const id of ['sayDurDn', 'sayDurVal', 'sayDurUp', 'chatDurDn', 'chatDurVal', 'chatDurUp', 'convSayText', 'convChatText']) eq((m.match(new RegExp('id="' + id + '"', 'g')) || []).length, 1, '#' + id + ' exactly once');
  const iAnim = m.indexOf('id="animSpeedUp"'), iSay = m.indexOf('id="sayDurDn"'), iFold = m.indexOf('Hide the neutral rings');
  assert(iAnim < iSay && iSay < iFold, 'the rows sit right after Animation length in the Table Advanced fold');
  assert(!/which has its own setting above/.test(html), 'the v2.6.114 misstatement is gone from the HTML');
  assert(/never touches the quick-phrase bubbles &mdash; their time and text are set under Table &rsaquo; Advanced/.test(html), 'and the tooltip names where the quick-phrase setting actually lives');
  assert(/they share the bubble/.test(html), 'the quick-phrase row says verdicts ride along (v2.6.114: the loud tier has two sources)');
});

/* === v2.6.122: THE PARITY ROUND -- online <-> hotseat parity for bots (bot-project spec, 21 Sep 2026) === */
function viaHB(HB, rec){   // v2.6.177: a fake seat's record READ through the bridge -- every queued hop is delivered first (hotBridge.flush), as a socket would have by the time anybody looks. The seat itself writes to the raw record, never through this
  return new Proxy(rec, { get(t, p){ if (typeof HB.flush === 'function') HB.flush(); return t[p]; } });   // a client before v2.6.177 delivers inside the send: nothing to flush
}
function fakeEl(){   // v2.6.187: a small element the hub and box tests read back -- classes, attributes, named children (q), the box's inline style
  const cls = new Set(), attrs = {};
  return { innerHTML: '', textContent: '', hidden: false, title: '', _botSig: null, dataset: {}, style: {}, q: {}, isConnected: true,
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle(c, on){ if (on === undefined) on = !cls.has(c); if (on) cls.add(c); else cls.delete(c); return on; } },
    setAttribute(k, v){ attrs[k] = String(v); }, getAttribute(k){ return k in attrs ? attrs[k] : null; },
    querySelector(sel){ return this.q[sel] || null; }, querySelectorAll(){ return []; }, remove(){} };
}
function fakeHubBox(A){   // v2.6.187: the hub (painted in place: the face, the count, the play button) and the box the gear opens (the rows, the sweep, the settings)
  const hub = fakeEl(), box = fakeEl();
  ['.bhFace', '.bhCnt', '#botGiveWord'].forEach(sel => { hub.q[sel] = fakeEl(); });
  A.__doc._ids.hotBotBtn = hub; A.__doc._ids.botBox = box;
  return { hub, box, done(){ delete A.__doc._ids.hotBotBtn; delete A.__doc._ids.botBox; } };
}
function parityTable(A, names){   // names: [['You'], ['B2', true], ...] -> a local table with FAKE bridge seats that record what they are sent
  const HB = A.hotBridge, got = {}, raw = {};
  HB.reset(names.map(n => ({ name: n[0], bot: !!n[1] })));
  A.net.roster = names.map((n, i) => ({ seat: i + 1, name: n[0], bot: !!n[1], vp: 0 }));
  A.net.you = names.find(n => !n[1])[0]; A.net.boards = {}; A.net.hot = { boards: {}, undo: {} };
  /* v2.6.177: the bridge delivers a task after the send (its queue, hotBridge.drain), as the server does. A fake seat READ by a test
     is read after the sender's code has returned -- reading T.got[k] runs every queued hop first (hotBridge.flush), so the record is
     what that seat would hold by then. The record itself is filled by the delivery only, never through this getter. */
  names.forEach((n, i) => { if (n[1]){ const arr = raw[i + 1] = []; Object.defineProperty(got, i + 1, { enumerable: true, get(){ if (typeof HB.flush === 'function') HB.flush(); return arr; } }); HB.seats[i + 1] = { name: n[0], cb: { msg: j => arr.push(JSON.parse(j)) } }; } else A.net.hot.boards[i + 1] = JSON.stringify({ pool: 30, cards: [], zones: {} }); });
  A.localTable = true;
  return { HB, got, raw, from: (seat, m) => HB._fromBot(seat, HB.seats[seat], m), clear: () => Object.keys(got).forEach(k => { got[k].length = 0; }) };
}
test('v2.6.122 tally: the bridge keeps ONE table tally like the server -- a bot\'s partial write reaches every bot INCLUDING the sender and the human\'s avr; absent fields are preserved, a mode change starts fresh, res is relayed and never stored', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  T.from(2, { t: 'tally', mode: 'block', a: 1 });
  T.from(3, { t: 'tally', mode: 'block', b: 2 });
  for (const k of [2, 3]){ const last = T.got[k][T.got[k].length - 1]; eq(T.got[k].length, 2, 'seat ' + k + ' got both broadcasts (no except -- the sender too)'); eq(last.t, 'tally'); eq(last.who, 'B3'); eq(last.a, 1, 'the actor\'s stealth survived the blocker\'s partial write (srv-2.6.17)'); eq(last.b, 2); }
  eq(A.avr.mode, 'block'); eq(A.avr.a, 1); eq(A.avr.b, 2, 'the human\'s Played-tab counters follow, through MP_HANDLERS.tally');
  T.from(2, { t: 'tally', mode: 'vote', a: 3 });
  eq(T.HB.tally.b, 0, 'a mode change starts fresh -- the block\'s intercept does not leak into the referendum'); eq(T.HB.tally.ph, 0); eq(T.HB.tally.rd, 1);
  T.clear(); T.from(2, { t: 'tally', mode: null, a: 0, b: 0, res: 1 });
  eq(T.got[3][0].res, 1, 'res rides the broadcast'); eq(T.HB.tally, null, '...and is never stored');
  T.from(2, { t: 'tally', mode: 'bogus', a: 5 }); eq(T.HB.tally, null, 'an unknown mode is null, as the server\'s validator has it');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.122 tally: the combat duel map is merged PER SEAT and dropped when the tally leaves combat; the human\'s own counters and announcement go the same way as who:<human>', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  T.from(2, { t: 'tally', mode: 'combat', a: 0, b: 0, duelCid: 'v7', duelName: 'Lenny' });
  A.hotTallySend({ t: 'tally', mode: 'combat', a: 2, b: 0, ph: 1, rd: 1, duelCid: 'c4', duelName: 'Mine' });
  const last = T.got[3][T.got[3].length - 1];
  eq(last.who, 'You'); eq(last.a, 2); eq(last.ph, 1);
  eq(last.duel[2].cid, 'v7', 'the human\'s whole-state push did not erase the bot\'s announcement'); eq(last.duel[1].name, 'Mine'); eq(last.duel[1].who, 'You');
  T.from(3, { t: 'tally', mode: 'combat', duelCid: null }); assert(!T.HB.tally.duel[3] && T.HB.tally.duel[2], 'duelCid:null leaves, for that seat only');
  A.hotTallySend({ t: 'tally', mode: null, a: 0, b: 0, ph: 0, rd: 1 }); eq(T.HB.tally, null);
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/function avrCanPush\(\)\{ return !\(net\.spect \|\| \(!inRoom\(\) && !hotBotsSeated\(\)\)\); \}/.test(html) && /function avrPush\(\)\{ if\(!avrCanPush\(\)\) return;/.test(html), 'avrPush no longer returns just because there is no room');   // v2.6.164: the guard lives in avrCanPush (the unsent-click memory reads it too)
  eq((html.match(/else if\(!inRoom\(\)\) hotTallySend\(\{ t:'tally', mode:null/g) || []).length, 2, 'both the Block clear and the Vote/Combat resolve have the hotseat twin');
  assert(/stgKick\(\); hotTallySend\(\{ t:'tally', mode:avr\.mode/.test(html), 'and so does the duel announcement');   // v2.6.193: the Stage repaints, the duel panel is gone
  A.localTable = false; T.HB.reset([]);
  const B = loadClient(CLIENT); B.hotBridge.reset([{ name: 'A' }, { name: 'B' }]); B.localTable = true; B.net.you = 'A';
  B.hotTallySend({ t: 'tally', mode: 'block', a: 1 }); eq(B.hotBridge.tally, null, 'a human-only hotseat is untouched: no bot seats, no table tally');
  B.localTable = false;
});
test('v2.6.122 bounty: a bot\'s oust marks it out, pays the LIVE predator (skipping ousted seats) by VERB when that is a bot and into the live pool when it is the active human, and every bot gets the server\'s roster shape', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true], ['B4', true]]);
  A.state.pool = 30;
  T.from(3, { t: 'bounty' });
  const b2 = T.got[2].filter(m => m.t === 'bounty'); eq(b2.length, 1, 'the bot predator got the verb'); eq(b2[0].from, 'B3');
  eq(T.got[4].filter(m => m.t === 'bounty').length, 0, 'nobody else did');
  for (const k of [2, 3, 4]){ const r = T.got[k].filter(m => m.t === 'roster'); eq(r.length, 1, 'seat ' + k + ' got ONE roster'); const p3 = r[0].players[2];
    eq(JSON.stringify(Object.keys(p3).sort()), JSON.stringify(['bot', 'name', 'online', 'out', 'seat', 'vacant', 'vp']), 'rosterUpd\'s player shape'); eq(p3.out, true); eq(p3.online, true); eq(p3.vacant, false); eq(r[0].players[1].vp, 1, 'the predator\'s VP rides the roster'); }
  eq(A.net.roster[2].out, true, 'the client\'s own roster agrees'); eq(A.net.roster[1].vp, 1);
  T.from(3, { t: 'bounty' }); eq(T.got[2].filter(m => m.t === 'bounty').length, 1, 'told twice = paid once');
  T.clear(); T.from(4, { t: 'bounty' });
  eq(T.got[2].filter(m => m.t === 'bounty').length, 1, 'seat 4\'s ring predecessor (3) is OUT -- the bounty goes to the live one, seat 2');
  T.clear(); T.from(2, { t: 'bounty' });
  eq(A.state.pool, 36, 'the active HUMAN predator is the live state: +6 there, not in a stale blob'); eq(A.net.roster[0].vp, 2, 'one for the prey, and one more for the last Methuselah remaining (v2.6.193, the rulebook\'s Ending the Game)');
  assert(T.got[3].some(m => m.t === 'roster' && m.players[1].out), 'an ousted bot still hears the roster');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.122 bounty: a HOST oust pays a bot predator by verb and pushes the roster BEFORE the pool-0 board; un-oust pushes it again; a stored human predator keeps the blob path', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['Ann'], ['B3', true], ['B4', true]]);
  A.hostOustHot(4);
  const seq3 = T.got[3].map(m => m.t); eq(JSON.stringify(seq3), JSON.stringify(['bounty', 'roster']), 'the bot predator: the verb, then the roster');
  eq(T.got[3][0].from, 'B4'); assert(T.got[4].some(m => m.t === 'forceOust') && T.got[4].some(m => m.t === 'roster'), 'the ousted bot is told (v2.6.97) and hears the roster');
  T.clear(); A.hostUnoustHot(4); eq(T.got[3][0].t, 'roster'); eq(T.got[3][0].players[3].out, false);
  T.clear(); A.hostOustHot(3);
  eq(JSON.parse(A.net.hot.boards[2]).pool, 36, 'a STORED human predator: the blob, as before'); eq(A.net.roster[1].vp, 1);
  const html = require('fs').readFileSync(CLIENT, 'utf8'); const o = html.slice(html.indexOf('async function ousted(opts)'), html.indexOf("$('#pool').addEventListener('contextmenu'"));
  assert(/if\(localTable\)\{ hotRosterPush\(\);/.test(o), 'the human\'s own Ousted... pushes the roster too');
  assert(/me\.out=false;\s*\n\s*log\([^\n]*returns to the game[^\n]*\n\s*hotRosterPush\(\);/.test(html), 'and so does the self un-oust');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.122 sweep: an OUSTED bot is never handed the turn (the freeze, measured 4 of 4), and a bot that never passes cannot park the table -- the idle clock ASKS, Keep waiting re-arms, Pass moves on', async () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  A.net.roster[1].out = true;
  let asks = 0; const turns = [];
  T.HB.seats[3].cb.msg = j => { const m = JSON.parse(j); if (m.t === 'turn' && m.seat === 3) turns.push(3); };
  T.HB.seats[2].cb.msg = j => { const m = JSON.parse(j); if (m.t === 'turn' && m.seat === 2) turns.push(2); };
  const order = await A.hotRunBotTurns(1, 1, { idleMs: 60, onIdle: async () => { asks++; return asks >= 2; } });
  eq(JSON.stringify(Array.from(order)), '[3]', 'seat 2 is out: skipped entirely'); assert(!turns.includes(2), 'it was never sent its own turn');
  eq(asks, 2, 'the first answer was Keep waiting -- the clock re-armed and asked again'); eq(JSON.stringify(order.forced), '[3]');
  eq(A.hotPassWaiter, null, 'no waiter left behind');
  const p = A.hotRunBotTurns(1, 1, { idleMs: 600000 }); await new Promise(r => setTimeout(r, 30));
  eq(A.hotPassWaiter.seat, 3); eq(A.hotForcePass(2), false, 'only the seat being waited on'); eq(A.hotForcePass(3), true, 'the seat-menu exit'); await p;
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/\(!inRoom\(\) && hotPassWaiter && hotPassWaiter\.seat===seat\)\)/.test(html) && /if\(!inRoom\(\)\)\{ hotForcePass\(seat\); return; \}/.test(html), 'Pass their turn... is on the seat menu offline for that bot, and routes to hotForcePass');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.122 relays: a bot\'s openHand reaches the human\'s open-hand receiver and the other bots (to:all) or one seat; give becomes the server\'s whitelisted given + gave', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  T.from(2, { t: 'openHand', to: 'all', cards: [{ name: 'Govern the Unaligned', kind: 'lib', junk: 1 }, { name: '' }] });
  eq(JSON.stringify(A.net.openHandFrom[2]), JSON.stringify([{ name: 'Govern the Unaligned', kind: 'lib' }]), 'the Debug toggle has something to show offline');
  eq(T.got[3][0].t, 'openHandGrant'); eq(T.got[3][0].seat, 2); eq(T.got[2].length, 0, 'never back to the sender');
  T.from(2, { t: 'openHand', to: 'all', revoke: true }); eq(A.net.openHandFrom[2], undefined); eq(T.got[3][1].t, 'openHandRevoke');
  T.clear(); T.from(2, { t: 'give', seat: 3, gid: 'm3', rx: 7, card: { name: 'Anarch Troublemaker', kind: 'lib', blood: 500, evil: 'x' } });
  const g = T.got[3][0]; eq(g.t, 'given'); eq(g.from, 'B2'); eq(g.gid, 'm3'); eq(g.owner, 'B2', 'owner auto-stamped'); eq(g.blood, 99); eq(g.rx, 1); eq(g.evil, undefined, 'whitelist');
  eq(T.got[2][0].t, 'gave'); eq(T.got[2][0].to, 'B3');
  T.clear(); T.from(2, { t: 'give', seat: 2, card: { name: 'X' } }); eq(T.got[2].length, 0, 'your own board is refused');
  for (const t of ['logTo', 'revealHand', 'decide', 'nonsense']) T.from(2, { t });   // tolerated silently
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(hotBotSeat\(seat\)\) return giveHotToBot\(seat, hostCid, rx, ry, c, actor\);/.test(html), 'human -> bot: giveHot hands a bot seat the verb instead of writing into its placeholder blob');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.122 decks + levels: the menu is the bot\'s registry by KEY (Ventrue included, the embedded copies gone, wall hidden), both spawn paths pass deckName, and the experience levels are Novice / Experienced / Expert with Expert the default everywhere', () => {
  const A = loadClient(CLIENT); const html = require('fs').readFileSync(CLIENT, 'utf8');
  eq(JSON.stringify(A.HOT_BOT_DECKS.map(r => r.key)), JSON.stringify(['hacking', 'sewer', 'tremere', 'nosferatu', 'malkavian', 'ventrue', 'toreador']));   // v2.6.175: toreador's label
  assert(!/Black Chantry 2020/.test(html.replace(/<template id="helpDoc[\s\S]*?<\/template>/g, '')), 'no embedded V5 deck list left to drift (v2.6.175: outside the embedded Help pages -- the bot guide\'s deck table names the deck "(Black Chantry 2020)" since v0.6.219, and that prose is theirs)');
  eq((html.match(/deck:hotBotDeckFor\(deckKey\), deckName:deckKey,/g) || []).length, 2, 'netBotAdd AND hotSpawnBots tell the bot which deck it plays');
  eq(A.hotBotDeckKey('nope'), 'hacking', 'an unknown key falls back to the first deck'); eq(A.hotBotDeckKey('ventrue'), 'ventrue');
  let err = null; try { A.hotBotDeckFor('ventrue'); } catch (e){ err = e; } assert(err && /v0\.6\.147 or newer/.test(err.message), 'without the bot file loaded the reason is readable');
  eq(A.HOT_BOT_PERSONA, 'expert'); eq(JSON.stringify(A.HOT_BOT_PERSONAS.map(q => q[0])), JSON.stringify(['expert', 'experienced', 'novice']), 'the toggle\'s first click lands on Expert');
  assert(!/grinder|shark/.test(html.replace(/<template id="helpDoc[\s\S]*?<\/template>/g, '').replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '')), 'no grinder / shark left outside comments (the embedded Help pages are the bot project\'s prose -- "a grinder keeps its home quota" is an archetype there, not a persona key -- and are excluded, v2.6.127)');
  assert(/<option value="expert" selected>Expert<\/option><option value="experienced">Experienced<\/option><option value="novice">Novice<\/option>/.test(html), 'the lobby select: values AND labels, Expert selected');
  assert(/\|\|\{\}\)\.value\|\|HOT_BOT_PERSONA\)\)/.test(html), 'the lobby read falls back to the default');
});
testB('v2.6.122 registry, with the released bot: every menu key resolves in ElysiumBot.ARCHETYPES, the bot accepts every level key, and a key the client has never heard of shows up under the deck\'s own name', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT);
  for (const r of A.HOT_BOT_DECKS) assert(BOT.ARCHETYPES[r.key] && BOT.ARCHETYPES[r.key].crypt, r.key + ' is in the registry');
  for (const q of A.HOT_BOT_PERSONAS) eq(BOT.personaKey(q[0]), q[0], q[0] + ' is a canonical level key');
  global.ElysiumBot = Object.assign({}, BOT, { ARCHETYPES: Object.assign({ brandnew: { name: 'A Deck From The Future', crypt: [], library: [] } }, BOT.ARCHETYPES) });
  try { const menu = A.hotBotDeckMenu(); const keys = menu.map(r => r.key);
    /* v2.6.175: read from the registry, not a pinned list -- bot v0.6.219 added toreador and this test,
       which pinned the extras to exactly [brandnew], went red on a deck the design says needs nothing here */
    eq(JSON.stringify(menu.find(r => r.key === 'brandnew')), JSON.stringify({ key: 'brandnew', label: 'A Deck From The Future' }), 'a key the client has never heard of shows under the deck\'s own name');
    assert(!keys.includes('wall'), 'wall stays hidden');
    for (const k of Object.keys(BOT.ARCHETYPES)) if (k !== 'wall') eq(keys.filter(x => x === k).length, 1, k + ' is offered exactly once');
    eq(JSON.stringify(keys.slice(0, A.HOT_BOT_DECKS.length)), JSON.stringify(A.HOT_BOT_DECKS.map(r => r.key)), 'the known keys first, in the client\'s order');
    assert(A.hotBotDeckFor('ventrue') === BOT.ARCHETYPES.ventrue, 'the SAME object -- the bot recognises it by identity'); }
  finally { delete global.ElysiumBot; }
});
testB('v2.6.175 Toreador in the menu: the fifth V5 starter carries the label the other four have, and a known key the LOADED bot lacks is not offered (an older bot file beside a newer client)', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT);
  const r = A.HOT_BOT_DECKS.find(x => x.key === 'toreador');
  assert(r && r.label === 'V5 Starter \u2014 Toreador', 'toreador is a known key with the client\'s label (v2.6.174: unknown, shown as the deck\'s own name)');
  assert(BOT.ARCHETYPES.toreador && BOT.ARCHETYPES.toreador.crypt, 'the released bot plays it');
  global.ElysiumBot = BOT;
  try { const m = A.hotBotDeckMenu(); eq(m.filter(x => x.key === 'toreador').length, 1, 'offered once'); eq(m.find(x => x.key === 'toreador').label, 'V5 Starter \u2014 Toreador', 'under the client\'s label, not "(Black Chantry 2020)"'); }
  finally { delete global.ElysiumBot; }
  const older = Object.assign({}, BOT.ARCHETYPES); delete older.toreador;
  global.ElysiumBot = Object.assign({}, BOT, { ARCHETYPES: older });
  try { eq(A.hotBotDeckMenu().some(x => x.key === 'toreador'), false, 'a bot file without the deck is never offered it (the spawn would throw)');
    eq(A.hotBotDeckKey('toreador'), 'hacking', 'a remembered toreador choice falls back to the first deck');
    { const M=A.hotBotDeckMenu(); eq(A.HOT_BOT_DECKS.filter(r => r.key !== 'toreador' && !M.some(x => x.key === r.key)).map(r => r.key).join(), '', 'every other known key stays (a newer bot adds keys of its own after them)'); } }
  finally { delete global.ElysiumBot; }
  eq(A.hotBotDeckMenu().some(x => x.key === 'toreador'), true, 'before the bot file loads, every known key shows, as before');
});
testB('v2.6.122 LIVE: two real bots over the bridge -- a forced oust of one completes the round, its bot predator collects exactly once, and a real bot\'s block tally reaches the other bot and avr', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }, { name: 'Three', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Two', bot: true, vp: 0 }, { seat: 3, name: 'Three', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }) }, undo: {} }; A.localTable = true;
  const mk = (seat, nm) => new BOT.Bot({ room: 'hot', pass: '', name: nm, paceMs: 0, askSecs: 1, transport: HB.dialFor(seat, nm), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  const b2 = mk(2, 'Two'), b3 = mk(3, 'Three'); await b2.connect(); await b3.connect();
  const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck || !HB.seats[3] || !HB.seats[3].deck) && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2) && HB.startFor(3), 'both dealt'); await new Promise(r => setTimeout(r, 150));
  const pool2 = b2.pool;
  b3.pool = 0; b3._oust(false);                                   // the bot's own oust path: board (pool 0), then `bounty`
  const t1 = Date.now(); while (!A.net.roster[2].out && Date.now() - t1 < 4000) await new Promise(r => setTimeout(r, 25));
  eq(A.net.roster[2].out, true, 'the bridge heard the bounty'); await new Promise(r => setTimeout(r, 200));
  eq(b2.pool, pool2 + 6, 'the predator collected ONCE (its no-server net and the real verb de-duplicate)');
  assert((b2.players[2] || {}).out === true, 'and knows from the ROSTER that seat 3 is gone');
  const order = await A.hotRunBotTurns(1, 1, { idleMs: 600000 });
  eq(JSON.stringify(Array.from(order)), '[2]', 'the sweep completes the round around the fallen seat');
  b2.send({ t: 'tally', mode: 'block', b: 2 });
  const t2 = Date.now(); while (!(A.avr && A.avr.mode === 'block' && A.avr.b === 2 && b3.tally && b3.tally.b === 2) && Date.now() - t2 < 4000) await new Promise(r => setTimeout(r, 25));   // v2.6.177: the other bot hears it a hop later, as online
  eq(A.avr.b, 2, 'avr follows a real bot\'s counter'); assert(b3.tally && b3.tally.mode === 'block' && b3.tally.b === 2 && b3.tally.who === 'Two', 'and so does the other bot');
  b2.close(); b3.close(); A.localTable = false; HB.reset([]);
});

/* === v2.6.123: self-review of THE PARITY ROUND (Johan's standing gate) === */
test('v2.6.123: gid is cleaned like the server\'s cleanId (strip + 32, not the duel cid\'s 16); a give to an OUSTED bot is refused before our copy is destroyed; the bot file preloads quietly so registry decks can reach the menus before the first spawn', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  T.from(2, { t: 'give', seat: 3, gid: 'g<abc>_0123456789-0123456789-0123456789', card: { name: 'Fame' } });
  eq(T.got[3][0].gid, 'gabc_0123456789-0123456789-01234', 'srv 429: /[^a-zA-Z0-9_-]/ stripped, 32 kept');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const g = html.slice(html.indexOf('function giveHotToBot('), html.indexOf('function startGiveDrag('));
  assert(g.indexOf(').out){ toast(') > 0 && g.indexOf(').out){ toast(') < g.indexOf('hotBridge.toBot(') && g.indexOf('hotBridge.toBot(') < g.indexOf('destroyLocal(c)'), 'out-check, THEN the verb, THEN the local destroy');
  assert(/if\(offlineCfg\[i\]&&offlineCfg\[i\]\.botP\) hotBotMenuPreload\(renderOfflineSeats\);/.test(html) && /_dk\.addEventListener\('pointerdown', _go\); _dk\.addEventListener\('focus', _go\);/.test(html), 'both lobbies preload -- on INTENT');
  const rl = html.slice(html.indexOf("const wrap=$('#lobBotWrap')"), html.indexOf("const why=netBotWhy(), btn=$('#lobBotAdd')"));
  assert(rl.length > 100 && !/hotBotMenuPreload\(/.test(rl), 'v2.6.124: NEVER from the lobby render -- that was ~700 kB + the cardfx database for every Full-mode host opening any lobby, and a 404 per lobby push where the bot file is absent');
  assert(/if\(typeof ElysiumBot!=='undefined' \|\| _hotBotPreloadTried\) return;\s*\n\s*_hotBotPreloadTried=true;/.test(html), 'and the quiet path tries once per page load');
  assert(/hotLoadBotRes\(\)\.then\(\(\)=>\{[^\n]*\}, \(\)=>\{\}\);/.test(html), 'and a failed preload is silent -- the spawn path owns the error dialog');
  A.localTable = false; T.HB.reset([]);
});
testB('v2.6.123 LIVE: a HOST oust of a bot reaches its bot predator as bounty > roster > pool-0 board -- the bot\'s no-server net never fires, so +6 is right without leaning on its de-duplication', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }, { name: 'Three', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Two', bot: true, vp: 0 }, { seat: 3, name: 'Three', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: '{}', 2: '{}', 3: '{}' }, undo: {} }; A.localTable = true;
  const ev = [];
  const mk = (seat, nm) => new BOT.Bot({ room: 'hot', pass: '', name: nm, paceMs: 0, askSecs: 1, transport: HB.dialFor(seat, nm), log: () => {},
    onEvent: (t, m) => { if (nm === 'Two' && (t === 'bounty' || t === 'roster' || t === 'bot:oust-inferred' || (t === 'board' && m.seat === 3 && m.pub && m.pub.pool <= 0))) ev.push(t); } });
  const b2 = mk(2, 'Two'), b3 = mk(3, 'Three'); await b2.connect(); await b3.connect();
  const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck || !HB.seats[3] || !HB.seats[3].deck) && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2) && HB.startFor(3), 'both dealt'); await new Promise(r => setTimeout(r, 200)); ev.length = 0;
  const pool2 = b2.pool; A.hostOustHot(3); await new Promise(r => setTimeout(r, 400));
  eq(ev.slice(0, 3).join(' > '), 'bounty > roster > board', 'the order on the wire'); assert(!ev.includes('bot:oust-inferred'), 'the net stood down');
  eq(b2.pool, pool2 + 6); eq(b3.out, true, 'and the ousted bot was told');
  b2.close(); b3.close(); A.localTable = false; HB.reset([]);
});

/* === v2.6.126: bot-card controls at a hotseat + Burn (the bot project's handover, 22 Sep 2026) === */
test('v2.6.126 hotCtrl: a card verb aimed at a BOT seat rides the bridge in the server\'s exact shape and is applied optimistically; a human seat never touches the bridge and keeps the owner check; the menu carries a Burn row for bot seats only, behind a confirm', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true], ['Four']]);   // seat 4: a second HUMAN (hotReRender re-persists the active human's own blob, so the human-seat case has to live on someone else's board -- as it does at the table)
  A.net.boards[2] = { pub: { pool: 30, counts: { library: 0, crypt: 0 }, cards: [{ id: 'v1', name: 'Anson', kind: 'crypt', zone: 'ready', blood: 4 }, { id: 'e1', name: 'Bowl', kind: 'lib', zone: 'ready', host: 'v1' }, { id: 'v2', name: 'Zoe', kind: 'crypt', zone: 'torpor', blood: 1 }] }, ts: 0 };
  A.hotCtrl(2, 'v1', 'lock');
  eq(JSON.stringify(T.got[2]), JSON.stringify([{ t: 'ctrl', cid: 'v1', act: 'lock', from: 'You' }]), 'srv 927\'s shape: {t, cid, act, from} -- the bot logs `ctrl from You: lock on Anson`, applies, pushes');
  eq(T.got[3].length, 0, 'only the holder hears it, as online');
  eq(A.net.boards[2].pub.cards[0].locked, true, 'optimistic: the mat shows the lock before the bot\'s push');
  A.hotCtrl(2, 'v1', 'blood-'); eq(A.net.boards[2].pub.cards[0].blood, 3); eq(T.got[2][1].act, 'blood-');
  A.hotCtrl(2, 'v2', 'burn'); eq(T.got[2][2].act, 'burn');
  eq(A.net.boards[2].pub.cards.map(c => c.id).join(','), 'v1,e1', 'optimistic burn removes the card');
  A.hotCtrl(2, 'v1', 'burn'); eq(A.net.boards[2].pub.cards.length, 0, '...and whatever rides on it (the bot drops attachments too)');
  A.hotCtrl(2, 'v1', 'x'.repeat(40)); eq(T.got[2][4].act, 'x'.repeat(16), 'act clamped to 16 like the server');
  // a HUMAN seat: the existing body, no bridge
  A.net.hot.boards[4] = JSON.stringify({ pool: 30, cards: [{ id: 'h1', name: 'Mine', kind: 'crypt', zone: 'ready', blood: 2, owner: 'You' }, { id: 'h2', name: 'Theirs', kind: 'crypt', zone: 'ready', blood: 2, owner: 'Other' }], zones: {} });
  A.net.boards[4] = { pub: { pool: 30, counts: { library: 0, crypt: 0 }, cards: [{ id: 'h1', blood: 2 }, { id: 'h2', blood: 2 }] } };
  A.hotCtrl(4, 'h1', 'blood-'); eq(JSON.parse(A.net.hot.boards[4]).cards[0].blood, 1, 'own card on a human board: applied in place');
  A.hotCtrl(4, 'h2', 'blood-'); eq(JSON.parse(A.net.hot.boards[4]).cards[1].blood, 2, 'someone else\'s card on a human board: refused (owner check intact)');
  eq(T.got[2].length + T.got[3].length, 5, 'no bridge traffic from the human seat');
  // the menu row, pinned in source
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const menu = html.slice(html.indexOf("const _botSeat=!!(net.roster||[]).find(q=>q.seat===ctx.seat && q.bot);"), html.indexOf("items.push({label:'Visit this board'"));
  assert(/if\(_botSeat && !_mine\) items\.push\(\{label:'\\ud83d\\udd25 Burn \(remove from game\)', noUndo:true/.test(menu), 'the Burn row: bot seats only (a human\'s own card has Burn to my ash above), noUndo -- the bot owns the state');
  assert(/uiConfirm\('Burn '\+/.test(menu) && /_do\('burn'\)/.test(menu), 'behind a confirm, sent through _do so it works in BOTH modes');
  assert(html.indexOf("if(hotBotSeat(seat)){") > 0 && html.indexOf("if(hotBotSeat(seat)){", html.indexOf('function hotCtrl(')) < html.indexOf("if(!net.hot || !net.hot.boards || net.hot.boards[seat]==null) return;", html.indexOf('function hotCtrl(')), 'hotCtrl: the bot route comes BEFORE the stored-blob guard that killed it');
  A.localTable = false; T.HB.reset([]);
});
testB('v2.6.126 LIVE: a real bot\'s card obeys the hotseat menu -- blood-, torpor, untorpor land in its next publish, and burn removes the card with the bot\'s "is burned" line', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Two', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}' }, undo: {} }; A.localTable = true;
  const pubs = [], chats = [];
  const _from = HB._fromBot.bind(HB); HB._fromBot = (seat, rec, m) => { if (m && m.t === 'board' && m.pub) pubs.push(m.pub); if (m && (m.t === 'chat' || m.t === 'log')) chats.push(String(m.text || m.msg || m.html || JSON.stringify(m))); return _from(seat, rec, m); };   // v2.6.129: + the log tier -- the bot's note() rides {t:'log'} since v0.6.114, so this test (written without the bot beside it) listened on the wrong channel
  const b2 = new BOT.Bot({ room: 'hot', pass: '', name: 'Two', paceMs: 0, askSecs: 1, transport: HB.dialFor(2, 'Two'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  await b2.connect();
  const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2), 'dealt'); await new Promise(r => setTimeout(r, 250));
  const next = async (n0) => { const t = Date.now(); while (pubs.length <= n0 && Date.now() - t < 4000) await new Promise(r => setTimeout(r, 25)); assert(pubs.length > n0, 'the bot published after the verb'); return pubs[pubs.length - 1]; };
  const first = pubs[pubs.length - 1]; const v = (first.cards || []).find(c => c.kind === 'crypt'); assert(v, 'a vampire in the bot\'s first pub');
  const blood0 = v.blood | 0; let n = pubs.length;
  A.hotCtrl(2, v.id, 'blood-'); let pub = await next(n); eq((pub.cards.find(c => c.id === v.id).blood | 0), Math.max(0, blood0 - 1), 'blood dropped by 1 in the bot\'s own publish');
  n = pubs.length; A.hotCtrl(2, v.id, 'torpor'); pub = await next(n); eq(pub.cards.find(c => c.id === v.id).zone, 'torpor');
  n = pubs.length; A.hotCtrl(2, v.id, 'untorpor'); pub = await next(n); eq(pub.cards.find(c => c.id === v.id).zone || 'ready', 'ready');
  n = pubs.length; A.hotCtrl(2, v.id, 'burn'); pub = await next(n); assert(!pub.cards.some(c => c.id === v.id), 'burned: gone from the next pub');
  const t1 = Date.now(); while (!chats.some(x => /is burned/.test(x)) && Date.now() - t1 < 3000) await new Promise(r => setTimeout(r, 25));
  assert(chats.some(x => /is burned/.test(x)), 'the bot said so ("<vamp> is burned ...")');
  HB._fromBot = _from; b2.close(); A.localTable = false; HB.reset([]);
});

testB('v2.6.133 LIVE: a scripted human (Lisa) blocks the REAL bot and fights two rounds through the combat helper -- the bot drives the steps, fills its damage, steps 4 -> 5 so Lisa\'s client writes her taken line, the rd:2 wrap zeroes a/b, and nothing waits on typed grammar', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Two', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}' }, undo: {} }; A.localTable = true; A.conv.tournament = false; A.net.helperPolicy = null;
  const botLines = []; const _from = HB._fromBot.bind(HB); HB._fromBot = (seat, rec, m) => { if (m && (m.t === 'chat' || m.t === 'log')) botLines.push(String(m.text || m.msg || m.html || '').replace(/<[^>]*>/g, '')); return _from(seat, rec, m); };
  const b2 = new BOT.Bot({ room: 'hot', pass: '', name: 'Two', paceMs: 0, askSecs: 1, phaseSecs: 1, transport: HB.dialFor(2, 'Two'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  await b2.connect(); const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 40));
  assert(HB.startFor(2), 'dealt'); await new Promise(r => setTimeout(r, 300));
  b2.hand.length = 0;   // v2.6.139: the HAND decided this test -- the Ventrue deck carries Majesty x6 (~54 % of opening hands), and a bot that ends the combat at its strike leaves no round 2 to check. Hand strikes only: the flow under test is the helper's, not the bot's card choice (the hidden-randomness class)
  const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
  const t1 = Date.now(); while (b2._seatOfVamp('Lisa') !== 1 && Date.now() - t1 < 3000) await new Promise(r => setTimeout(r, 50));
  eq(b2._seatOfVamp('Lisa'), 1, 'the bot sees Lisa on seat 1 (her board reached it)');
  const u = b2.unc.shift(); const bv = { id: u.id, name: u.name, kind: 'crypt', zone: 'ready', x: 0, y: 0, locked: false, faceDown: false, blood: 4, cap: u.cap || 5 }; b2.board.push(bv); b2.push();
  A.net.turnSeat = 2; b2._actingVamp = { v: bv, n: 1, played: new Set() }; b2._lastBlockerName = 'Lisa';   // the bot acts, Lisa blocked
  const seen = []; let done = false;
  const human = (async () => { let struck = 0, pressed = 0; while (!done){ await new Promise(r => setTimeout(r, 40));
    const k = A.avr.rd + ':' + A.avr.ph + ':' + A.avr.a + ':' + A.avr.b; if (seen[seen.length - 1] !== k) seen.push(k);
    if (A.avr.mode === 'combat' && (A.avr.ph | 0) === 3 && struck < (A.avr.rd | 0)){ struck = A.avr.rd | 0; await A.cmbStrike('hand', v); }
    if (A.avr.mode === 'combat' && (A.avr.ph | 0) === 5 && (A.avr.rd | 0) === 1 && !pressed){ pressed = 1; A.cmbPress(v, 'continue'); } } })();
  await b2._resolveCombat(bv, 'Lisa'); done = true; await human;
  const mine = A.errRing.map(e => e.m).filter(l => /^Lisa /.test(l));
  eq(mine.filter(l => / takes /.test(l)).length, 2, 'a taken line per round, written when the BOT stepped past Damage: ' + JSON.stringify(mine));
  eq(mine.find(l => / takes /.test(l)), 'Lisa takes 1 (loses 1 blood, now 2).');
  assert(mine.includes('Lisa presses to continue.'), 'Lisa\'s press'); assert(seen.some(k => /^2:/.test(k)), 'the bot honoured it: round 2 -- ' + seen.join(' '));
  assert(seen.includes('1:3:1:0') || seen.includes('1:3:1:1'), 'the bot wrote its damage into a (acting): ' + seen.join(' '));
  assert(seen.some(k => /^2:0:0:0$/.test(k)) && !seen.some(k => /^2:0:1/.test(k)), 'round 2 starts at 0 vs 0 (v2.6.133): ' + seen.join(' '));
  assert(seen.some(k => /^2:6:/.test(k)), 'the bot walked the table to End of round in round 2: ' + seen.join(' '));
  eq(A.avr.mode, null, 'v2.6.139: and then CLOSED its combat (bot v0.6.172+, main asked for it on 24 Sep) -- the mirror is clean at once; reading the final state for round 2 was the old test\'s assumption');
  assert(!botLines.some(l => /no strike line within the window/.test(l)), 'the bot never timed out on Lisa\'s strike');
  HB._fromBot = _from; b2.close(); A.localTable = false; HB.reset([]);
});

/* === the hotseat soak tool (elysium-soak-hotseat.js v1.0.0, 21 Sep 2026) === */
testB('soak tool: the NEGATIVE CONTROL trips -- a seat that never hears its turn is reported STUCK by the sweep\'s own idle clock (a soak that cannot fail proves nothing)', async () => {
  const S = require('./elysium-soak-hotseat.js'); const D = S.loadDeps(CLIENT, require('path').join(__dirname, 'elysium-bot.js')); assert(!D.err, D.err);
  const R = await S.runTable({ decks: ['hacking', 'sewer'], pool: 30, rounds: 2 }, { client: CLIENT, BOT: D.BOT, loadClient: D.loadClient, fx: D.fx, idleMs: 1500, mute: 2 });
  eq(R.stuck.length, 1, 'exactly one parked seat'); eq(R.stuck[0].seat, 2); eq(R.stuck[0].round, 1); eq(R.turns, 2, 'seat 1 played, seat 2 was passed FOR (forced), then the table ended');
  assert(Array.isArray(S.DEFAULT_BATTERY) && S.DEFAULT_BATTERY.length === 7 && S.DEFAULT_BATTERY.every(t => t.decks.every(d => D.BOT.ARCHETYPES[d])), 'every deck in the default battery is a key the released bot registers');
});

/* === v2.6.127: Help inside the client (Menu -> Help -> Rulebook / Bots / Local server / Report a problem) === */
test('v2.6.127 Help menu: one Help... submenu carries Rulebook, Bots, Local server, Report a problem in that order; the two old top-level rows are gone; both pages are embedded <template>s with prefixed ids, no script, and a marker pair embed-help.js can find', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const menu = html.slice(html.indexOf("$('#btnMenu').addEventListener('click',e=>{"), html.indexOf("showMenu(_menuItems, r.right-200, r.bottom+6);"));
  const help = /\{label:'Help\\u2026', sub:\[([\s\S]*?)\]\}\);/.exec(menu); assert(help, 'a Help... submenu on the main menu');
  const labels = [...help[1].matchAll(/label:'([^']+)'/g)].map(m => m[1]);
  eq(labels.join('|'), "Rulebook|Bots|Local server|Report a problem\\u2026", 'Johan\'s order: Rulebook, Bots, Local server, Report a problem...');
  assert(/fn:\(\)=>openHelp\('bots'\)/.test(help[1]) && /fn:\(\)=>openHelp\('server'\)/.test(help[1]) && /fn:openErrReport/.test(help[1]) && /vekn\.net\/rulebook/.test(help[1]), 'each row does what its label says');
  const outside = menu.replace(help[0], '');
  assert(!/label:'Rulebook'/.test(outside) && !/label:'Report a problem/.test(outside), 'no Rulebook / Report a problem left at the top level');
  assert(/label:'Settings'/.test(outside) && /label:'About'/.test(outside), 'Settings and About stay where they were');
  // the pages
  for (const [key, pre, mustHave] of [['bots', 'hb-', ['id="hb-controls"', 'id="hb-setup"', 'Hold on']], ['server', 'hs-', ['id="hs-setup"', 'github.com/dtagent2000/VTES-Elysium', 'Never double-click', 'Tailscale', '--referee-pass']]]) {
    const tpl = new RegExp('<template id="helpDoc' + (key === 'bots' ? 'Bots' : 'Server') + '">\\n<!-- @@HELP:' + key + ' -->\\n([\\s\\S]*?)\\n<!-- @@/HELP:' + key + ' -->\\n</template>').exec(html);
    assert(tpl, 'the ' + key + ' template with its marker pair');
    const body = tpl[1];
    assert(body.length > 20000, key + ': a real page is embedded (' + body.length + ' chars)');
    for (const s of mustHave) assert(body.indexOf(s) >= 0, key + ' page carries "' + s + '"');
    assert(!/<script/i.test(body), key + ': the page\'s own script is dropped (the modal and the tab bring their own)');
    const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); assert(ids.length > 3 && ids.every(id => id.startsWith(pre)), key + ': every id prefixed ' + pre + ' so the client\'s own ids can never collide');
    const hrefs = [...body.matchAll(/\shref="#([^"]+)"/g)].map(m => m[1]); assert(hrefs.length > 3 && hrefs.every(id => id.startsWith(pre)), key + ': every #href prefixed too');
    for (const id of hrefs) assert(ids.includes(id), key + ': #' + id + ' points at an id in the page');
    assert(/<nav class="nav"/.test(body) && /<header class="hero"/.test(body) && /<main>/.test(body) && /<footer>/.test(body), key + ': the START-HERE-BOTS shape -- nav, hero, main, footer');
  }
  // the design lives once: the #helpCss block in <head>, scoped, and read by the standalone builder
  const css = /<style id="helpCss">([\s\S]*?)<\/style>/.exec(html); assert(css, 'one <style id="helpCss"> block');
  const rules = css[1].replace(/\/\*[\s\S]*?\*\//g, '').split('}').map(r => r.split('{')[0].trim()).filter(Boolean);
  const unscoped = rules.filter(r => !r.split(',').every(sel => /^(\.helpDoc|body\.helpDoc|html\.helpPage|#helpModal|@media)/.test(sel.trim())));
  eq(unscoped.length, 0, 'every rule is scoped (.helpDoc / #helpModal / the standalone html+body classes): ' + unscoped.join(' ; '));
  assert(/\.helpDoc main\{[^}]*display:block/.test(css[1]) && /\.helpDoc h3\{[^}]*text-transform:none/.test(css[1]) && /\.helpDoc \.hero\{[^}]*display:grid/.test(css[1]), 'the client selectors that would reach the page (main{display:flex}, .modal h3, header) are re-stated');
  assert(/getElementById\('helpCss'\)/.test(html) && /<template id="helpDocBots">/.test(html) && /<template id="helpDocServer">/.test(html), 'the modal and the tab read the same block and the same templates');
  assert(/Menu \\u2192 Help \\u2192 Report a problem/.test(html), 'the crash notice points at the new home of Report a problem');
});
test('v2.6.127 helpStandalone builds ONE self-contained page from the template + the #helpCss block (title escaped, body.helpDoc, one script, the client\'s own script tag never spelled out); openHelp renders into the modal without touching location.hash', () => {
  const A = loadClient(CLIENT);
  A.__doc._ids.helpCss = { textContent: '.helpDoc{color:red}' };
  A.__doc._ids.helpDocServer = { innerHTML: '<nav class="nav"><ul><li><a href="#hs-x">X</a></li></ul></nav><main><section id="hs-x"><h2>X &amp; Y</h2></section></main>' };
  const page = A.helpStandalone('server');
  assert(page.startsWith('<!DOCTYPE html><html lang="en" class="helpPage">'), 'a full document');
  assert(page.indexOf('<style>.helpDoc{color:red}</style>') > 0, 'the #helpCss block travels with it');
  assert(page.indexOf('<body class="helpDoc"><nav class="nav">') > 0 && page.indexOf('<section id="hs-x">') > 0, 'the template markup is the body');
  assert(page.indexOf('<title>Elysium \u2014 Running your own server</title>') > 0, 'the page title');
  eq((page.match(/<script>/g) || []).length, 1, 'exactly one script (the nav/hash helper)'); assert(/<\/script><\/body><\/html>$/.test(page), '...closing the document');
  eq(A.helpStandalone('nope'), '', 'an unknown key builds nothing');
  const html = require('fs').readFileSync(CLIENT, 'utf8'); const src = html.slice(html.indexOf('function helpStandalone('), html.indexOf('function helpWire('));
  assert(!/<script>/.test(src) && !/<\/script>/.test(src), 'the builder never spells the bare tag out (the client\'s own script would end there; the harness and the splitter key on the one bare tag)');
  eq(Object.keys(A.HELP_DOCS).join(','), 'bots,server', 'the two pages');
  // openHelp: renders, opens the overlay, remembers which page for the tab button
  A.__doc._ids.helpDocBody = { innerHTML: '', scrollTop: 9, querySelectorAll: () => [], querySelector: () => null, getBoundingClientRect: () => ({ top: 0 }) };
  A.__doc._ids.helpDocTitle = { textContent: '' };
  A.openHelp('server');
  eq(A.__doc._ids.helpDocTitle.textContent, 'Running your own server', 'the header names the page');
  eq(A.__doc._ids.helpDocBody.innerHTML, A.__doc._ids.helpDocServer.innerHTML, 'the template is rendered into the modal body');
  eq(A.__doc._ids.helpDocBody.scrollTop, 0, 'scrolled to the top');
  assert(A.helpCurrent() === 'server', 'the tab button opens THIS page');
  A.openHelp('bots'); assert(A.helpCurrent() === 'bots');
  A.openHelp('nope'); assert(A.helpCurrent() === 'bots', 'an unknown key changes nothing');
  delete A.__doc._ids.helpCss; delete A.__doc._ids.helpDocServer; delete A.__doc._ids.helpDocBody; delete A.__doc._ids.helpDocTitle;
});
test('v2.6.127 embed-help drift: the embedded Local-server page equals help-local-server.html beside the suite (ours -- required), and the Bots page equals START-HERE-BOTS.html when the bot project\'s release sits beside (skips loudly otherwise)', () => {
  const fs = require('fs'), path = require('path'); const E = require('./embed-help.js'); const html = fs.readFileSync(CLIENT, 'utf8');
  const srv = path.join(__dirname, 'help-local-server.html'); assert(fs.existsSync(srv), 'help-local-server.html is this project\'s authoring source and ships beside the suite');
  eq(E.embedded(html, 'server').body, E.render('server', srv), 'server page: the client and the source agree byte for byte (re-embed: node embed-help.js server help-local-server.html)');
  const bots = path.join(__dirname, 'START-HERE-BOTS.html');
  if (fs.existsSync(bots)) eq(E.embedded(html, 'bots').body, E.render('bots', bots), 'bots page: the client and the bot project\'s file agree (re-embed: node embed-help.js bots START-HERE-BOTS.html)');
  else console.log('       (START-HERE-BOTS.html not beside the suite -- the bots-page drift check was skipped; upload the bot project\'s release to run it)');
  // the tool's own contract
  const lifted = E.prefixIds(E.liftBody('<html><body>\n<nav><a href="#a">x</a></nav><main id="a"><svg><path marker-end="url(#m)"/><marker id="m"/></svg></main><script>bad()</script>\n</body></html>'), 'hb-');
  eq(lifted, '<nav><a href="#hb-a">x</a></nav><main id="hb-a"><svg><path marker-end="url(#hb-m)"/><marker id="hb-m"/></svg></main>', 'ids, #hrefs and SVG url(#) refs prefixed, the script dropped');
  let err = null; try { E.embedded('<html></html>', 'bots'); } catch (e){ err = e; } assert(err && /markers/.test(err.message), 'a client without the marker pair is refused with a readable reason');
});

test('v2.6.127 hotfix: every id in the client\'s static HTML is unique -- $() binds to the FIRST match, so a duplicate silently wires a listener to the wrong element (the Help modal\'s Close hit the shortcut overlay\'s #helpClose)', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const markup = html.replace(/<template id="helpDoc[\s\S]*?<\/template>/g, '').replace(/<script>[\s\S]*<\/script>\s*<\/body>/, '').replace(/<script id="legacyGuard">[\s\S]*?<\/script>/, '');   // static markup only: template content is inert until rendered (and prefixed), scripts build ids at runtime
  const ids = [...markup.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]); const seen = new Set(); const dup = [];
  for (const id of ids){ if (seen.has(id)) dup.push(id); seen.add(id); }
  eq(dup.length, 0, 'duplicate ids: ' + dup.join(', '));
  assert(ids.includes('helpDocClose') && ids.includes('helpClose'), 'both closes exist, under different ids');
  assert(/\$\('#helpDocClose'\)\.addEventListener\('click', closeOverlay\)/.test(html), 'the modal\'s Close is bound to ITS button');
});

/* ---------- v2.6.129: THE COMBAT STEPS CARRY STATE (Johan's step-driven combat helper, rulebook-checked 23 Sep) ---------- */
function cmbTable(turnSeat){   // a hotseat with one FAKE bot seat (records what it is sent); the human's vampire Lisa (3 blood) in the ready region
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true]]);
  A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = turnSeat;
  A.clearTable({}); const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
  const lines = () => A.errRing.map(e => e.m);
  const answer = (...vals) => { const q = vals.slice(); A.uiDialog = () => Promise.resolve(q.length ? q.shift() : null); };
  return { A, T, v, lines, answer, bot: (m) => T.from(2, Object.assign({ t: 'tally', mode: 'combat' }, m)) };
}
test('v2.6.134 combat lines: EFFECT only, one line per choice, no card names (hand 1 / hands for N / a weapon / strike for N / steal / dodge / combat ends / extra / prevent / maneuver / set range / press / taken)', () => {
  const A = loadClient(CLIENT), L = A.CMB_LINE, N = '<b class="clog" data-cid="c1">Lisa</b>';
  eq(L.hand(N, 1), N + ' strikes (hands) for 1.'); eq(L.hand(N, 3), N + ' strikes with hands for 3.');
  eq(L.weapon(N, 2), N + ' strikes with a weapon for 2.'); eq(L.strike(N, 2), N + ' strikes for 2.');
  eq(L.steal(N, 2), N + ' strikes: steals 2 blood.'); eq(L.dodge(N), N + ' strikes: dodge \u2014 no damage either way this round.'); eq(L.ends(N), N + ' strikes: combat ends.');
  eq(L.extra(N), N + ' gets an additional strike.'); eq(L.prev(N, 1), N + ' prevents 1 damage.');
  eq(L.man(N, 'long'), N + ' maneuvers to long.'); eq(L.press(N, 'continue'), N + ' presses to continue.');
  eq(L.setr(N, 'close', false), N + ' sets range to close.'); eq(L.setr(N, 'long', true), N + ' sets range to long next round.');
  eq(L.taken(N, 2, 2, 1, false), N + ' takes 2 (loses 2 blood, now 1).'); eq(L.taken(N, 4, 3, 0, true), N + ' takes 4 (loses 3 blood, now 0) and goes to torpor.');
});
testB('v2.6.134 combat lines x the RELEASED bot: hand / hands for N / a weapon / dodge / maneuver / press / taken match its own regexes; strike-for-N, steal and combat-ends are the three NEW shapes (bot follow-up)', async () => {
  const { L12 } = require('./elysium-bot.js'); const A = loadClient(CLIENT), L = A.CMB_LINE, strip = h => h.replace(/<[^>]*>/g, ''), N = '<b class="clog">Lisa</b>';
  assert(L12.strikeH.test(strip(L.hand(N, 1))), 'strikeH'); assert(L12.strikeC.test(strip(L.hand(N, 2))), 'strikeC (hands for N)');
  const w = strip(L.weapon(N, 2)).match(L12.strikeC); assert(w && w[2] === 'a weapon' && w[3] === '2', 'a weapon strike reads as a strike for 2');
  assert(L12.strikeD.test(strip(L.dodge(N))), 'strikeD');
  const t = strip(L.taken(N, 3, 2, 0, true)).match(/(?:dealt; |^(?:\S+ combat \u2014 )?)([^;]+?) (?:takes|dodges the strike .*?takes) (\d+) \(loses (\d+) blood(?:, now (\d+))?/);
  assert(t && t[1] === 'Lisa' && t[3] === '2' && t[4] === '0', 'taken');
  assert(/^(?:\S+ combat \u2014 )?(.+?) maneuvers to (close|long)/i.test(strip(L.man(N, 'long'))), 'maneuver'); assert(/^(?:\S+ combat \u2014 )?(.+?) presses to (continue|end)/i.test(strip(L.press(N, 'end'))), 'press');
  assert(!L12.strikeD.test(strip(L.ends(N))), 'combat ends is NOT a dodge shape any more (the bot must learn "strikes: combat ends.")');
});
test('v2.6.129 tallyCombatMerge = srv-2.6.39 tallyCombat: absent preserves, a changed rd starts a fresh round (a next-round range carries in, locked), clamps and label hygiene', () => {
  const A = loadClient(CLIENT), M = A.tallyCombatMerge;
  const fresh = M({}, null); eq(fresh.rng, 'close'); eq(fresh.pr, null); eq(fresh.sp, 1); eq(fresh.nx, '');
  const r1 = Object.assign({ rd: 1 }, M({ rng: 'long', pr: 'continue', sa: 'Hand 1', xa: 1, pa: 2, nx: 'long' }, null));
  const kept = M({ sb: 'Dodge' }, r1); eq(kept.rng, 'long', 'absent rng preserved'); eq(kept.pr, 'continue'); eq(kept.sa, 'Hand 1'); eq(kept.sb, 'Dodge');
  const r2 = M({ rd: 2 }, r1); eq(r2.pr, null, 'new round: press cleared'); eq(r2.sa, ''); eq(r2.xa, 0); eq(r2.pa, 0); eq(r2.rng, 'long', 'the next-round range carried in'); eq(r2.rl, 1, '...and it is SET (maneuvers cannot move it)'); eq(r2.nx, '');
  const r3 = M({ rd: 2 }, Object.assign({}, r1, { nx: '' })); eq(r3.rng, 'close', 'no next-round effect -> close, the rulebook default'); eq(r3.rl, 0);
  const cl = M({ rng: 'far', pr: 'maybe', sp: 44, xa: -3, pb: 500, sa: '<b>x</b>'.repeat(20) }, null);
  eq(cl.rng, 'close'); eq(cl.pr, null); eq(cl.sp, 9); eq(cl.xa, 0); eq(cl.pb, 99); assert(cl.sa.length <= 40 && !/[<>]/.test(cl.sa), 'label capped + no angle brackets');
});
test('v2.6.129 twin: the client\'s tallyCombatMerge and the server\'s tallyCombat agree on 400 random writes (the rule lives in two files -- this is what keeps them one)', () => {
  const src = require('fs').readFileSync(require('path').join(__dirname, 'elysium-server.js'), 'utf8');
  const i = src.indexOf('const TALLY_CMB_KEYS'), j = src.indexOf('\nconst GAME_HANDLERS');
  assert(i > 0 && j > i, 'server anchor: TALLY_CMB_KEYS .. GAME_HANDLERS');
  const srvMerge = new Function(src.slice(i, j) + '\nreturn tallyCombat;')();
  const A = loadClient(CLIENT); let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 16) % n; };   // v2.6.133: the HIGH bits -- an LCG's low bits have a tiny period (rnd(4) repeated every 4 calls)
  const pick = arr => arr[rnd(arr.length)];
  const vals = { rng: ['close', 'long', 'far', null], rl: [0, 1, 5, 'x'], nx: ['', 'close', 'long', 'x'], pr: [null, 'continue', 'end', 'x'], sp: [0, 1, 3, 20, 'y'], ce: [0, 1, true],
                 sa: ['', 'Hand 1', '<b>x</b>', 'y'.repeat(60)], sb: ['Dodge', null], xa: [0, 2, -1, 40], xb: [1, 'z'], pa: [0, 5, 500], pb: [3, -2], rd: [1, 2, 3, 0] };
  let prevC = null, prevS = null;
  for (let n = 0; n < 400; n++){
    const m = {}; Object.keys(vals).forEach(k => { if (rnd(3) === 0) m[k] = pick(vals[k]); });
    const c = A.tallyCombatMerge(m, prevC), s = srvMerge(m, prevS);
    eq(JSON.stringify(c), JSON.stringify(s), 'write #' + n + ' ' + JSON.stringify(m));
    const rd = ('rd' in m) ? Math.max(1, Math.min(99, (m.rd | 0) || 1)) : ((prevC && prevC.rd) || 1);
    prevC = Object.assign({ rd }, c); prevS = Object.assign({ rd }, s); if (rnd(10) === 0){ prevC = null; prevS = null; }
  }
});
test('v2.6.129 hotBridge: the table tally carries the combat state to every bot seat, keeps a bot\'s partial write beside the human\'s, and MP_HANDLERS.tally hands it to avr', () => {
  const { A, T, bot } = cmbTable(2);
  A.hotTallySend({ t: 'tally', mode: 'combat', a: 0, b: 0, ph: 1, rd: 1, rng: 'long' });
  bot({ pr: 'continue', sa: 'Hand 1' });
  const last = T.got[2][T.got[2].length - 1]; eq(last.rng, 'long', 'the human\'s range survived the bot\'s partial write'); eq(last.pr, 'continue'); eq(last.sa, 'Hand 1');
  eq(A.avr.rng, 'long'); eq(A.avr.pr, 'continue'); eq(A.avr.sa, 'Hand 1', 'avr follows the table tally');
  bot({ mode: 'block', a: 1 }); eq(T.HB.tally.rng, undefined, 'a non-combat tally carries no combat fields'); eq(A.avr.rng, 'close', 'and avr falls back to the defaults');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.134 combat flow at a hotseat (human BLOCKS a bot): menu actions with menu amounts open the combat, fill the counters by range, snapshot blood on Damage, log the taken line ONCE, carry a next-round range and skip the maneuver step', async () => {
  const { A, T, v, lines, bot } = cmbTable(2);
  A.cmbManeuver(v); eq(A.avr.mode, 'combat'); eq(A.avr.duel[1].cid, v.id); eq(A.avr.rng, 'long'); eq(A.avr.ph, 1); assert(lines().includes('Lisa maneuvers to long.'));
  bot({ duelCid: 'b9', duelName: 'Bot Vamp', rng: 'close' }); eq(A.cmbSidesIn(A.avr).act, 2); eq(A.avr.rng, 'close');
  A.cmbStrike('hand', v, 1); eq(A.avr.b, 1); eq(A.avr.sb, 'Hand 1'); eq(A.avr.ph, 3);
  A.cmbManeuver(v); A.cmbStrike('hand', v, 2); eq(A.avr.b, 0, 'a hand strike does nothing at long'); assert(lines().includes('Lisa strikes with hands for 2.'));
  A.cmbStrike('weapon', v, 2); eq(A.avr.b, 2, 'a weapon at long: the player gave the number'); eq(A.avr.sb, 'Weapon 2'); assert(lines().includes('Lisa strikes with a weapon for 2.'));
  bot({ a: 3, sa: 'Hand 3' }); eq(A.avr.a, 3); eq(A.avr.sb, 'Weapon 2');
  A.cmbPrevent(v, 1); eq(A.avr.pb, 1); eq(A.avr.ph, 4); assert(lines().includes('Lisa prevents 1 damage.'));
  v.blood = 1; A.avrPhase(1); eq(A.avr.ph, 5);
  const tk = lines().filter(l => / takes /.test(l)); eq(tk.length, 1); eq(tk[0], 'Lisa takes 2 (loses 2 blood, now 1).');
  A.avrPhaseTo(4); A.avrPhaseTo(5); eq(lines().filter(l => / takes /.test(l)).length, 1);
  A.cmbSetRange('long', true, v); eq(A.avr.nx, 'long'); assert(lines().includes('Lisa sets range to long next round.'));
  A.cmbPress(v); eq(A.avr.pr, 'continue'); A.avrPhase(1); A.avrPhase(1); eq(A.avr.rd, 2); eq(A.avr.rng, 'long'); eq(A.avr.rl, 1);
  A.avrPhase(1); eq(A.avr.ph, 2, 'a set range skips Determine range');
  const n0 = lines().length; A.cmbManeuver(v); eq(lines().length, n0); eq(A.cmbMenu(v)[0].sub[0].disabled, true, 'Range > Maneuver disabled while set');
  A.cmbStrike('ends', v); eq(A.avr.ce, 1); eq(A.avr.ph, 6); assert(lines().includes('Lisa strikes: combat ends.')); eq(lines().filter(l => /combat ends|Combat ends/.test(l)).length, 1, 'ONE line for combat ends');
  A.avrPhase(1); eq(A.avr.mode, null); assert(lines().includes('Combat: 3 vs 2 damage dealt.'), 'v2.6.135: the resolve line sums the WHOLE combat (round 1: 3 vs 2, round 2 ended by combat ends)');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.134 resolve straight out of Strike logs my taken line first; a remote step past Damage logs it here; x never does; additional strikes add a pair; steal and dodge are one line each', async () => {
  let { A, T, v, lines, bot } = cmbTable(1);
  A.cmbStrike('hand', v, 1); eq(A.avr.a, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp', b: 2 });
  A.cmbExtra(v); eq(A.avr.xa, 1); assert(lines().includes('Lisa gets an additional strike.'));
  A.cmbNextPair(); eq(A.avr.sp, 2); A.cmbStrike('strike', v, 1); eq(A.avr.a, 2, 'the additional pair adds'); assert(lines().includes('Lisa strikes for 1.'));
  A.avrResolve(); const L = lines(); const it = L.indexOf('Lisa takes 2 (loses 2 blood, now 1).'); assert(it >= 0); assert(L.indexOf('Combat: 2 vs 2 damage dealt.') > it);
  ({ A, T, v, lines, bot } = cmbTable(1));
  A.cmbStrike('steal', v, 2); eq(lines().filter(l => /^Lisa strikes/.test(l)).length, 1, 'steal = one line'); assert(lines().includes('Lisa strikes: steals 2 blood.')); eq(A.avr.a, 0, 'a steal is not damage');
  bot({ duelCid: 'b9', duelName: 'Bot Vamp', b: 4 }); A.avrPhaseTo(4); bot({ ph: 5 });
  eq(lines().filter(l => / takes /.test(l))[0], 'Lisa takes 4 (loses 4 blood, now 1).', 'v2.6.193: [rulebook:steal-blood] the 2 stolen blood have moved before damage is mended -- 3 + 2 - 4 (it read torpor)');
  A.cmbStrike('dodge', v); assert(lines().includes('Lisa strikes: dodge \u2014 no damage either way this round.'));   // (v2.6.136: after the taken check -- a dodge BEFORE the bot's 4 would, correctly, make it miss)
  ({ A, T, v, lines, bot } = cmbTable(1));
  A.cmbStrike('hand', v, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp', b: 1 }); A.avrClear();
  eq(lines().filter(l => / takes /.test(l)).length, 0); A.localTable = false; T.HB.reset([]);
});
testA('v2.6.130 another seat races Damage -> Press -> End -> Round 2 inside one debounce: this screen sees ph 4 then rd 2 -- its own taken line is still written, once, from round 1\'s numbers; a spectator\'s rail never moves their view', async () => {
  const { A, T, v, lines, bot } = cmbTable(1);
  await A.cmbStrike('hand', v); bot({ duelCid: 'b9', duelName: 'Bot Vamp', b: 2 }); bot({ ph: 4 });
  bot({ ph: 0, rd: 2, a: 0, b: 0 });
  const tk = lines().filter(l => / takes /.test(l)); eq(tk.length, 1, 'the line was written although ph 5 never arrived'); eq(tk[0], 'Lisa takes 2 (loses 2 blood, now 1).');
  bot({ ph: 1 }); eq(lines().filter(l => / takes /.test(l)).length, 1, 'round 2 stepping does not repeat round 1');
  bot({ ph: 6 }); bot({ ph: 0, rd: 3 }); eq(lines().filter(l => / takes /.test(l)).length, 1, 'a normal wrap from End of round logs nothing (nothing came in during round 2)');
  A.net.spect = true; const ph0 = A.avr.ph; A.avrPhaseTo(4); eq(A.avr.ph, ph0, 'spectator: the rail does not move their view'); A.avrPhase(1); eq(A.avr.ph, ph0, '...nor Next');
  A.net.spect = false; A.localTable = false; T.HB.reset([]);
});
testA('v2.6.131/134 Classic without helpers: the Combat menu works as log lines only (no combat state), and "Damage taken" -- shown ONLY with the combat helper off -- writes the frozen taken line from a number menu without touching the board', async () => {
  const { A, T, v, lines, answer } = cmbTable(2);
  const row = () => A.cmbMenu(v).find(x => x && x.label === 'Damage taken');
  assert(!row(), 'helper ON: no row');
  A.conv.tournament = true; A.net.helperPolicy = null; assert(row(), 'helper OFF: the row is there');
  A.cmbStrike('hand', v, 1); eq(A.avr.mode === 'combat', false); assert(lines().includes('Lisa strikes (hands) for 1.'));
  A.cmbManeuver(v, 'long'); A.cmbPress(v, 'continue'); assert(lines().includes('Lisa maneuvers to long.') && lines().includes('Lisa presses to continue.'));
  const r = row().sub; eq(r.map(x => x.label).join(' '), '1 2 3 4 N\u2026', 'the Bleed-style number menu');
  r[3].fn(); assert(lines().includes('Lisa takes 4 (loses 3 blood, now 0) and goes to torpor.')); eq(v.blood, 3, 'board untouched');
  answer('1'); await r[4].fn(); assert(lines().includes('Lisa takes 1 (loses 1 blood, now 2).'), 'N... asks the amount');
  const tk = () => lines().filter(l => / takes /.test(l)).length; const n0 = tk(); answer(null); await r[4].fn(); eq(tk(), n0, 'Cancel writes nothing');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.132 / v2.6.193: a combat started from the right-click menu opens the counters and stands on the Stage; the Played tray stays as the player left it', async () => {
  const { A, T, v } = cmbTable(2);
  eq(A.playedPinned, false); A.cmbManeuver(v); eq(A.avr.mode, 'combat'); eq(A.playedPinned, false, 'the tray is the player\'s own: v2.6.193 shows the combat on the Stage'); eq(A.STG.act().step, 'fight', 'a combat nobody announced is a combat all the same');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(!/Damage numbers reset <b>manually<\/b>/.test(html));
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.133 twin (whole tally): the server\'s GAME_HANDLERS.tally and the hotseat bridge\'s tallyIn store the same combat tally over 400 random partial writes -- a/b/ph/rd, the duel map and the twelve fields, incl. srv-2.6.40\'s new-round zeroing of an absent a/b', () => {
  const { loadServer } = require('./elysium-test-harness.js');
  const S = loadServer(require('path').join(__dirname, 'elysium-server.js')); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'B2', bot: true }]); A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'B2', bot: true, vp: 0 }];
  const sock = { destroyed: false, writable: true, write(){ return true; }, end(){}, destroy(){}, on(){}, once(){} };
  const P = [{ name: 'You', sock }, { name: 'B2', sock }]; const room = { started: true, players: P, watchers: [] };
  let seed = 11; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 16) % n; };   // the HIGH bits (see the v2.6.129 twin)
  let hits = 0; const pool = { ga: [0, 2], eb: [0, 1], a: [0, 2, 5], b: [1, 3], ph: [0, 3, 4, 5, 6], rd: [1, 2, 3], rng: ['long', 'close'], pr: ['continue', null], sa: ['Hand 1'], xb: [1], pb: [1], nx: ['close', ''] };
  for (let n = 0; n < 400; n++){
    const m = { t: 'tally', mode: rnd(12) === 0 ? 'block' : 'combat' }; Object.keys(pool).forEach(k => { if (rnd(4) === 0) m[k] = pool[k][rnd(pool[k].length)]; });
    const seat = 1 + rnd(2); if (rnd(6) === 0) m.duelCid = 'c' + seat;
    const pv = room.tally; if (pv && pv.mode === 'combat' && m.mode === 'combat' && ('rd' in m) && m.rd !== pv.rd && !('a' in m) && pv.a) hits++;
    S.GAME_HANDLERS.tally({ sock }, room, P[seat - 1], m); HB.tallyIn(P[seat - 1].name, seat, m);
    const strip = t => t ? JSON.stringify(Object.assign({}, t, { duel: t.duel ? Object.keys(t.duel).sort().map(k => k + ':' + t.duel[k].cid).join(',') : undefined })) : 'null';
    eq(strip(HB.tally), strip(room.tally), 'write #' + n + ' ' + JSON.stringify(m));
  }
  assert(hits >= 10, 'the sequence must actually exercise a new round with an absent a over a live a (hits ' + hits + ')');   // a twin that never meets the case proves nothing
  HB.reset([]);
});
testA('v2.6.133 the bot\'s round wrap as v0.6.166 writes it (rd:2 alone, then ph:0): round 1\'s damage does not ride into round 2, nothing re-fires, and a human strike in round 2 survives the bot\'s per-round announce', async () => {
  const { A, T, v, lines, bot } = cmbTable(2);
  bot({ duelCid: 'b9', duelName: 'Bot Vamp' }); await A.cmbStrike('hand', v); bot({ ph: 3 }); bot({ a: 2, sa: '.44 Magnum 2' });
  bot({ ph: 4 }); bot({ ph: 5 }); eq(lines().filter(l => / takes /.test(l))[0], 'Lisa takes 2 (loses 2 blood, now 1).', 'a BOT stepping 4 -> 5 writes my taken line');
  bot({ ph: 6 }); bot({ rd: 2 }); eq(A.avr.a, 0, 'round 2 starts with a = 0'); eq(A.avr.b, 0, '...and b = 0'); eq(A.avr.sb, ''); eq(A.avr.pr, null);
  bot({ ph: 0 }); eq(A.avr.rd, 2); eq(lines().filter(l => / takes /.test(l)).length, 1, 'the 6 -> 0 drop re-fires nothing');
  bot({ duelCid: 'b9', duelName: 'Bot Vamp' }); await A.cmbStrike('hand', v); bot({ duelCid: 'b9', duelName: 'Bot Vamp' });
  eq(A.avr.b, 1, 'my round-2 strike survives the bot\'s announce'); eq(A.avr.sb, 'Hand 1');
  bot({ rd: 3, a: 4 }); eq(A.avr.a, 4, 'a write that CARRIES a/b with the new round wins'); eq(A.avr.b, 0);
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.134 participants: the minion that BLOCKED (their turn) or ACTED (yours) joins by default when a combat opens -- by a bot or by you; clicking your field lists your ready minions to change or leave; after combat ends, a bot striking anyway writes no taken line', async () => {
  let { A, T, v, lines, bot } = cmbTable(2);
  let shown = null; A.showMenu = items => { shown = items; };
  const menuRow = (card, ...path) => { A.cardMenu(card, 0, 0); let it = shown; for (const p of path){ const r = it.find(x => x && x.label === p); assert(r, 'menu row ' + p); if (r.sub) it = r.sub; else return r; } return it; };
  menuRow(v, 'Actions', 'Block').fn(); assert(lines().includes('Lisa blocks.'), 'blocked through the real Actions menu');
  bot({ duelCid: 'b9', duelName: 'Bot Vamp' }); eq(A.avr.mode, 'combat'); eq(A.avr.duel[1] && A.avr.duel[1].cid, v.id, 'the bot opened the combat: Lisa (the blocker) joined by default');
  const w = A.makeCard('Marcus', 'crypt'); A.move(w, 'ready', { x: 200, y: 60, faceDown: false }); w.blood = 2;
  A.cmbPick({ clientX: 0, clientY: 0 }); const labels = shown.filter(x => x !== '-').map(x => x.label);
  assert(labels.includes('\u2713 Lisa (3)') && labels.includes('Marcus (2)') && labels.includes('Leave the combat'), 'the list: ' + labels.join(' | '));
  shown.find(x => x.label === 'Marcus (2)').fn(); eq(A.avr.duel[1].cid, w.id, 'changed to Marcus');
  A.cmbPick({}); shown.find(x => x.label === 'Leave the combat').fn(); eq(A.avr.duel[1], undefined, 'left');
  A.localTable = false; T.HB.reset([]);
  ({ A, T, v, lines, bot } = cmbTable(1)); A.showMenu = items => { shown = items; };
  const bleed = (() => { A.cardMenu(v, 0, 0); return shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub; })();
  bleed[0].fn(); assert(lines().some(l => /^Lisa bleeds for 1\./.test(l)), 'bled through the menu');
  A.avrOpen('combat'); eq(A.avr.duel[1] && A.avr.duel[1].cid, v.id, 'your Combat button: Lisa (the actor) joined by default');
  A.cmbStrike('ends', v); eq(A.avr.ce, 1);
  bot({ duelCid: 'b9', duelName: 'Bot Vamp' }); bot({ b: 1, sb: 'Hand' }); bot({ ph: 4 }); bot({ ph: 5 });
  eq(lines().filter(l => / takes /.test(l)).length, 0, 'the bot struck after combat ends and stepped 4 -> 5: no taken line (seen vs v0.6.166)');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.135 cmbDamage follows the rulebook: normal damage mended with blood; the first unprevented aggravated point wounds, each further point costs 1 blood or the vampire is BURNED; prevention goes on aggravated first; normal is handled before aggravated', () => {
  const A = loadClient(CLIENT), D = (n, p, b, g) => { const v = A.cmbDamage(n, p, b, g); return [v.net, v.burn, v.left, v.wounded, v.burned].join(','); };
  eq(D(2, 0, 3, 0), '2,2,1,false,false', 'plain: 2 in, 2 blood burned');
  eq(D(4, 0, 3, 0), '4,3,0,true,false', 'more than the blood: wounded');
  eq(D(0, 0, 3, 1), '1,0,3,true,false', 'one aggravated: wounded, no blood burned (it cannot be mended)');
  eq(D(0, 0, 3, 3), '3,2,1,true,false', 'three aggravated: the first wounds, two more cost 2 blood');
  eq(D(0, 0, 1, 3), '3,1,0,true,true', 'three aggravated on 1 blood: burned');
  eq(D(2, 0, 1, 1), '3,1,0,true,true', 'the forum case: Crows 2 on 1 blood wounds, then 1 aggravated on a wounded vampire with no blood burns it');
  eq(D(1, 1, 3, 1), '1,1,2,false,false', 'prevention on the aggravated point first');
});
testA('v2.6.135 aggravated, wounded and every-round damage at a hotseat: the menu rows, the read-out, the burned taken line, a wounded combatant ends the combat (Press skipped), Carrion Crows damage survives a new round, the history, and the resolve line sums the whole combat', async () => {
  let { A, T, v, lines, bot } = cmbTable(1);
  const m = A.cmbMenu(v); assert(m.find(x => x.label === 'Aggravated') && m.find(x => x.label === 'Damage each round'), 'the two new rows');
  A.cmbStrike('hand', v, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp' });
  A.cmbEnv(v, 1); eq(A.avr.ea, 1); assert(lines().includes('Lisa inflicts 1 damage on the opposing minion each round.'));
  bot({ gb: 2, sb: 'Aggravated 2' }); eq(A.avr.gb, 2);
  A.avrPhaseTo(4); const d = A.cmbSideDamage(A.avr, 'a'); eq([d.inc, d.agg, d.wounded].join(','), '0,2,true', 'Lisa: 2 aggravated in -> wounded');
  A.cmbPress(v); eq(A.avr.pr, 'continue');
  A.avrPhaseTo(4); A.avrPhase(1); eq(A.avr.ph, 6, 'wounded: Press is skipped');
  eq(lines().filter(l => / takes /.test(l))[0], 'Lisa takes 2 (loses 1 blood, now 2) and goes to torpor.', 'the first aggravated point wounds, the second costs 1 blood');
  A.avrPhase(1); eq(A.avr.mode, null, 'End of round ends the combat despite the press to continue');
  assert(lines().includes('Combat: 2 vs 2 damage dealt.'), 'the resolve line: Lisa 1 hand + 1 each round, the bot 2 aggravated');
  A.localTable = false; T.HB.reset([]);
  ({ A, T, v, lines, bot } = cmbTable(1));
  A.cmbStrike('hand', v, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp', b: 1 }); A.cmbEnv(v, 1); A.cmbStrike('dodge', v);
  eq(A.avr.a, 0, 'a dodge: my strike does nothing'); eq(A.avr.b, 0, '...and theirs misses'); eq(A.avr.ea, 1, 'but every-round damage cannot be dodged');
  A.cmbPress(v); A.avrPhaseTo(6); A.avrPhase(1); eq(A.avr.rd, 2, 'round 2'); eq(A.avr.ea, 1, 'Carrion Crows damage survives the new round'); eq(A.avr.a, 0);
  eq(A.cmbHist.length, 1, 'round 1 is in the history'); eq(A.cmbHist[0].da, 1, 'round 1: Lisa dealt 1 (the every-round damage)');
  bot({ b: 2 }); A.avrPhaseTo(6); A.avrPhase(1); eq(A.avr.mode, null);
  assert(lines().includes('Combat: 2 vs 2 damage dealt.'), 'the whole combat: Lisa 1 + 1 each round, the bot 0 + 2: ' + JSON.stringify(lines().filter(l => /^Combat:/.test(l))));
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.136 Carrion Crows needs a strike resolution: a combat-ends strike in the FIRST pair cancels that round\'s every-round damage (no taken line, not in the total); in a LATER pair it already landed; a dodge never stops it', async () => {
  let { A, T, v, lines, bot } = cmbTable(1);
  A.cmbStrike('hand', v, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp', eb: 1 });   // the bot's crows on Lisa
  A.cmbStrike('ends', v); eq(A.avr.ce, 1); eq(A.cmbSideDamage(A.avr, 'a').inc, 0, 'pair 1 combat ends: the crows never land');
  eq(lines().filter(l => / takes /.test(l)).length, 0, 'no taken line'); A.avrPhase(1); eq(A.avr.mode, null);
  assert(lines().includes('Combat: 0 vs 0 damage dealt.'), 'not in the total either: ' + JSON.stringify(lines().filter(l => /^Combat:/.test(l))));
  A.localTable = false; T.HB.reset([]);
  ({ A, T, v, lines, bot } = cmbTable(1));
  A.cmbStrike('hand', v, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp', eb: 1, xb: 1 }); A.cmbExtra(v); A.cmbNextPair(); eq(A.avr.sp, 2);
  eq(lines().filter(l => / takes /.test(l))[0], 'Lisa takes 1 (loses 1 blood, now 2).', 'the crows landed with pair 1, and v2.6.193 settles a pair when it is done');
  A.cmbStrike('ends', v); eq(A.cmbSideDamage(A.avr, 'a').inc, 0, 'pair 2 combat ends: nothing more comes in'); eq(lines().filter(l => / takes /.test(l)).length, 1, 'and the crows are not paid for twice');
  A.localTable = false; T.HB.reset([]);
  ({ A, T, v, lines, bot } = cmbTable(1));
  A.cmbStrike('dodge', v); bot({ duelCid: 'b9', duelName: 'Bot Vamp', b: 2, eb: 1 }); eq(A.cmbSideDamage(A.avr, 'a').inc, 1, 'a dodge stops the strike, not the crows');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.137 nothing outlives its action or its turn: the ACTOR closes the block counter on the wire when its action resolves; a new action resolves a finished combat first; a Block opened against Hunt / Political / Undirected card action gets stealth 1 from the actor (Bleed stays 0); a turn change clears the resolver everywhere', async () => {
  let { A, T, v, lines, bot } = cmbTable(1);
  A.avr = A.avrFresh(null);   // the harness boots before the helpers are switched on -- start from a clean resolver
  let shown = null; A.showMenu = items => { shown = items; };
  const action = label => { v.locked = false; A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === label).fn(); };   // unlock between actions (autoLock locks the actor)
  const bleed1 = () => { v.locked = false; A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub[0].fn(); };
  bleed1(); eq(A.actUndir, false, 'a bleed is directed');
  bot({ mode: 'block', b: 1 }); eq(A.avr.mode, 'block', 'the BOT opened the block counter against my bleed'); eq(A.avr.a, 0, 'directed: stealth stays 0');
  bot({ mode: 'block', a: 2 }); eq(T.HB.tally.a, 2);
  A.resolvePlayedActions(); assert(A.avr.mode !== 'block'); eq(T.HB.tally, null, 'the ACTOR\'s resolve closed the table\'s block counter -- the bot no longer sees stealth 2 on the next action');
  action('Hunt'); eq(A.actUndir, true, 'Hunt is undirected');
  bot({ mode: 'block', b: 1 }); eq(A.avr.a, 1, 'the bot opened a block against my hunt: I (the actor) wrote stealth 1'); eq(T.HB.tally.a, 1, '...on the table too');
  A.resolvePlayedActions();
  v.locked = false; A.cardMenu(v, 0, 0); assert(shown.find(x => x.label === 'Actions').sub.some(x => x.label === 'Undirected card action'), 'the new row');
  action('Undirected card action'); assert(lines().includes('Lisa takes an undirected action.')); eq(A.actUndir, true);
  bot({ mode: 'block', a: 3 }); eq(A.avr.a, 3, 'a touched stealth is never overwritten'); A.resolvePlayedActions();
  action('Card action'); eq(A.actUndir, false, 'a plain card action is directed');
  A.cmbStrike('hand', v, 1); bot({ duelCid: 'b9', duelName: 'Bot Vamp' }); A.avrPhaseTo(6); eq(A.avr.mode, 'combat');
  v.locked = false; A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Vote').sub.find(x => x.label === 'Political action').fn();   // Actions > Vote > Political action
  eq(A.actUndir, true, 'a political action is undirected'); assert(A.avr.mode !== 'combat', 'the finished combat was resolved by the new action'); assert(lines().some(l => /^Combat: 1 vs 0 damage dealt\./.test(l)));
  A.cmbStrike('hand', v, 1); eq(A.avr.ph, 3); bleed1(); eq(A.avr.mode, 'combat', 'a combat mid-round is not touched');
  A.localTable = false; T.HB.reset([]);
  ({ A, T, v } = cmbTable(2)); A.cmbStrike('hand', v, 1); eq(A.avr.mode, 'combat');
  A.MP_HANDLERS.turn({ seat: 2, who: 'B2' }); assert(A.avr.mode !== 'combat', 'a turn change clears the resolver on this screen');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.138 Rescue from torpor has two directions, and the undirected flag dies with its action: My vampire (undirected) / Opponent\'s vampire (directed); a card played as the NEXT action (never through the menu) no longer inherits the +1', async () => {
  const { A, T, v, lines, bot } = cmbTable(1); A.avr = A.avrFresh(null);
  let shown = null; A.showMenu = items => { shown = items; };
  const rescue = which => { v.locked = false; A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Rescue from torpor').sub.find(x => x.label === which).fn(); };
  rescue('My vampire'); assert(lines().includes('Lisa attempts to rescue their own vampire from torpor.')); eq(A.actUndir, true, 'own vampire: undirected');
  bot({ mode: 'block', b: 1 }); eq(A.avr.a, 1, 'the block against it opens at stealth 1');
  A.resolvePlayedActions(); eq(A.actUndir, false, 'the action is over: the flag is gone');
  bot({ mode: 'block', b: 1 }); eq(A.avr.a, 0, 'a block against the NEXT action (a card played, no menu) stays at 0');
  A.resolvePlayedActions();
  rescue("Opponent's vampire"); assert(lines().includes('Lisa attempts to rescue a vampire from torpor.')); eq(A.actUndir, false, "an opponent's vampire: directed");
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.134 combat menu layout (Johan): Combat > Range (Maneuver / Set range close / long) | Hand strike / Weapon / Strike / Steal blood > 1 2 3 4 N... | Dodge | Combat ends | Additional strike | Prevent damage > ... | Press; nothing pushes an undo', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/items\.push\(\{label:'Actions', sub:\[[\s\S]*?\]\}\);\n      items\.push\(\{label:'Combat', sub:cmbMenu\(c\)\}\);/.test(html), 'Combat sits right after Actions');
  const A = loadClient(CLIENT); A.conv.tournament = false; A.net.helperPolicy = null;   // combat helper ON (with it off, Damage taken joins the menu -- the v2.6.131 test)
  const m = A.cmbMenu({ id: 'c1', name: 'Lisa' }); const lab = m.filter(x => x !== '-').map(x => x.label);
  eq(lab.join(' | '), 'Range | Hand strike | Weapon | Strike | Aggravated | Steal blood | Dodge | Combat ends | Additional strike | Prevent damage | Damage each round | Press to continue | Press to end');   // v2.6.135: + Aggravated, + Damage each round
  eq(m[0].sub.filter(x => x !== '-').map(x => x.label).join(' | '), 'Maneuver to long | Maneuver to close | Set range: close | Set range: long', 'no combat open: both maneuvers');
  ['Hand strike', 'Weapon', 'Strike', 'Aggravated', 'Steal blood', 'Prevent damage', 'Damage each round'].forEach(k => eq(m.find(x => x.label === k).sub.map(x => x.label).join(' '), '1 2 3 4 N\u2026', k + ' has the number menu'));
  const flat = []; const walk = a => a.forEach(x => { if (x === '-') return; if (x.sub) walk(x.sub); else flat.push(x); }); walk(m);
  assert(flat.every(x => x.noUndo || x.disabled), 'no combat row pushes an undo'); assert(m.every(x => x === '-' || !x.sub || x.sub.every(y => y === '-' || !y.sub)), 'never deeper than three levels (Combat > row > number)');
  assert(/const AVR_PHASES=\['Before range','Determine range','Before strikes','Strike','Damage resolution','Press','End of round'\]/.test(html));
  assert(/<span id="avrCnt">/.test(html));   // v2.6.193: the strip belongs to the bare counter alone, so nothing hides its numbers in a combat any more
});

/* ======================= v2.6.139: THE BOT TEMPO + THE KNOWLEDGE LAYER ======================= */
test('v2.6.139 bot tempo twin: the client\'s botCfgMerge, the hotseat bridge\'s botcfgIn and the server\'s GAME_HANDLERS.botcfg store the same table tempo over 400 random partial writes -- and the client lands the server\'s broadcast unchanged', () => {
  const { loadServer } = require('./elysium-test-harness.js');
  const S = loadServer(require('path').join(__dirname, 'elysium-server.js')); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'B2', bot: true }]);
  const sock = { destroyed: false, writable: true, write(){ return true; }, end(){}, destroy(){}, on(){}, once(){} };
  const P = [{ name: 'You', sock }]; const room = { started: false, players: P, watchers: [] };
  let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return (seed >>> 16) % n; };
  const T = ['standard', 'adaptive', 'turn', 'fast', 'TURN', '', null, 5, '__proto__', 'constructor'];
  const W = [1, 2.5, 3, 8, 0, -2, 9.99, 12, '3', '2.46', ' ', 'x', null, true, NaN, Infinity, 7.04, '0x10', 4.95];
  let cli = null, partial = 0, refused = 0;
  for (let n = 0; n < 400; n++){
    const m = { t: 'botcfg' }; if (rnd(3)) m.tempo = T[rnd(T.length)]; if (rnd(3)) m.waitSecs = W[rnd(W.length)];
    const before = JSON.stringify(room.botcfg || null);
    S.GAME_HANDLERS.botcfg({ sock }, room, P[0], m); HB.botcfgIn('You', m); const c = A.botCfgMerge(m.tempo, m.waitSecs, cli); if (c) cli = c;
    if (JSON.stringify(room.botcfg || null) === before) refused++; else if (!('tempo' in m) || !('waitSecs' in m)) partial++;
    const strip = x => x ? x.tempo + '/' + x.waitSecs : 'null';
    eq(strip(HB.botcfg), strip(room.botcfg), 'bridge vs server, write #' + n + ' ' + JSON.stringify(m));
    eq(strip(cli), strip(room.botcfg), 'client vs server, write #' + n + ' ' + JSON.stringify(m));
    if (room.botcfg){ A.MP_HANDLERS.botcfg(Object.assign({ t: 'botcfg' }, room.botcfg)); eq(strip(A.net.botcfg), strip(room.botcfg), 'the broadcast lands as sent'); }
  }
  assert(partial >= 40 && refused >= 40, 'the sequence must exercise partial writes AND ignored ones (partial ' + partial + ', ignored ' + refused + ')');   // a twin that never meets the case proves nothing
  HB.reset([]);
});
test('v2.6.139 the bridge keeps the table tempo like the server: botcfgIn fans the WHOLE state to every bot seat, a bot that joins later gets it right after `joined`, reset forgets it, and a bot cannot set it', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'B2', bot: true }, { name: 'B3', bot: true }]);
  const raw = { 2: [], 3: [] }, got = viaHB(HB, raw); const dial = k => HB.dialFor(k, 'B' + k)('x', { open(){}, msg: j => raw[k].push(JSON.parse(j)), close(){} });
  const t2 = dial(2);
  eq(HB.botcfgIn('', A.BOTCFG_SEED || A.BOTCFG0).waitSecs, 3, 'the seed stores its pair (v2.6.178: Turn-based with 3 s kept; before, Standard / 3 s)');
  eq(got[2].filter(m => m.t === 'botcfg').length, 1, 'a seated bot hears it at once');
  HB.botcfgIn('You', { tempo: 'turn' });
  const last = got[2].filter(m => m.t === 'botcfg').pop(); eq(JSON.stringify(last), JSON.stringify({ t: 'botcfg', tempo: 'turn', waitSecs: 3, who: 'You' }), 'the whole state, named');
  const t3 = dial(3); t3.send({ t: 'join', room: 'hotseat', name: 'B3', bot: true });
  const seq = got[3].map(m => m.t); eq(seq.join(','), 'joined,botcfg', 'a later bot: joined, then the stored tempo');
  eq(got[3][1].tempo, 'turn');
  t2.send({ t: 'botcfg', tempo: 'standard' }); eq(HB.botcfg.tempo, 'turn', 'a BOT never sets the table tempo (the default case of _fromBot)');
  eq(HB.botcfgIn('You', { tempo: 'nope', waitSecs: 'x' }), null, 'nothing valid -> nothing stored, nothing sent');
  HB.reset([]); eq(HB.botcfg, null, 'a new table starts with none');
  const html = require('fs').readFileSync(CLIENT, 'utf8'); const sp = html.slice(html.indexOf('async function hotSpawnBots('), html.indexOf('function hotNextHuman('));
  assert(/hotBridge\.reset\([^\n]*\n\s*hotBridge\.botcfgIn\('', BOTCFG_SEED\);/.test(sp), 'hotSpawnBots seeds the table\'s tempo (v2.6.178: BOTCFG_SEED, Turn-based) right after the reset -- BEFORE any bot joins, so each one is told at `joined`');
});
test('v2.6.139 botCfgSet: offline the bridge + ONE log line (none for a no-change), online a PARTIAL write + the line; refused for spectators, an older server and a table without bots; the host seeds the table\'s tempo once and quietly (v2.6.178: Turn-based; it was Standard / 3 s)', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge; const lines = () => A.errRing.map(e => e.m);
  const toasts = []; A.toast = (m) => toasts.push(String(m));
  // offline
  HB.reset([{ name: 'Lisa' }, { name: 'B2', bot: true }]); A.localTable = true; A.net.you = 'Lisa';
  eq(A.botCfgWhy(), 'No bots at this table.', 'no bot seated yet');
  HB.seats[2] = { cb: { msg(){} }, name: 'B2' };
  HB.botcfgIn('', A.BOTCFG0); eq(A.botCfgWhy(), '');
  eq(A.botCfgSet({ tempo: 'adaptive' }), true); eq(HB.botcfg.tempo, 'adaptive'); eq(HB.botcfg.who, 'Lisa');
  assert(lines().includes('Lisa set bot tempo: Adaptive, 3 s.'), 'the spec\'s line, word for word: ' + JSON.stringify(lines().slice(-2)));
  eq(A.botCfgSet({ tempo: 'adaptive' }), false, 'the same value again'); eq(lines().filter(l => /set bot tempo/.test(l)).length, 1, 'no change, no line');
  A.botCfgSet({ waitSecs: 2.5 }); assert(lines().includes('Lisa set bot tempo: Adaptive, 2.5 s.'));
  A.botCfgSet({ tempo: 'turn' }); assert(lines().includes('Lisa set bot tempo: Turn-based.'), 'Turn-based has no clock to name');
  eq(HB.botcfg.waitSecs, 2.5, 'the wait is kept for when the table leaves Turn-based');
  A.localTable = false; HB.reset([]);
  // online
  const sent = []; A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) }; A.net.status = 'in'; A.net.room = 'R'; A.net.you = 'Bob'; A.net.spect = false;
  A.net.roster = [{ seat: 1, name: 'Bob', host: true }, { seat: 2, name: 'B2', bot: true }]; A.net.isHost = true; A.net.botcfg = null;
  A.net.srvV = '2.6.42'; assert(/needs v2\.6\.43/.test(A.botCfgWhy()), 'an older server cannot relay it -- the panel says so: ' + A.botCfgWhy());
  eq(A.botCfgSeed(), false, 'and the host does not seed into a server that would drop it'); eq(sent.length, 0);
  A.net.srvV = '2.6.43'; eq(A.botCfgWhy(), '');
  const bc = () => sent.filter(m => m.t === 'botcfg');   // the wire also carries the relayed log line (mpRelay) -- read the verb itself
  eq(A.botCfgSeed(), true, 'host + bots + nothing stored: one seed'); eq(JSON.stringify(bc().pop()), JSON.stringify({ t: 'botcfg', tempo: 'turn', waitSecs: 3 }), 'Turn-based, with 3 s kept for a switch (v2.6.178; v2.6.177 seeded Standard)'); sent.length = 0;
  eq(lines().filter(l => /Bob set bot tempo/.test(l)).length, 0, 'quietly -- the table\'s default is nobody\'s change');
  eq(A.botCfgSeed(), false, 'once'); eq(bc().length, 0);
  A.net.botcfg = { tempo: 'standard', waitSecs: 3 };   // v2.6.178: the rest reads a table somebody set to Standard
  A.botCfgSet({ waitSecs: 5 }); eq(JSON.stringify(bc().pop()), JSON.stringify({ t: 'botcfg', waitSecs: 5 }), 'PARTIAL: only what the click changed (a concurrent tempo change elsewhere survives)');
  eq(sent.filter(m => m.t === 'log').length, 1, 'and ONE line rides the wire with it');
  assert(lines().includes('Bob set bot tempo: Standard, 5 s.'));
  A.MP_HANDLERS.botcfg({ t: 'botcfg', who: 'Ann', tempo: 'turn', waitSecs: 5 }); eq(A.botCfgNow().tempo, 'turn', 'another human\'s change lands');
  A.net.isHost = false; A.net.botcfg = null; eq(A.botCfgSeed(), false, 'only the host seeds');
  A.net.spect = true; assert(/Spectators/.test(A.botCfgWhy())); eq(A.botCfgSet({ tempo: 'standard' }), false); assert(toasts.some(t => /Spectators/.test(t)), 'refused out loud');
  A.net.spect = false; A.net.roster = [{ seat: 1, name: 'Bob' }]; A.net.isHost = true; eq(A.botCfgSeed(), false, 'no bots at the table, nothing to seed');
  A.net.ws = null; A.net.status = 'off'; A.net.roster = []; A.net.room = null;
});
test('v2.6.139 the badge: the bots this tab runs, or ANY seated human at an online table with bots (the gear is everyone\'s); never a spectator; the gear rides the collapsed badge, the settings block reads the table', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge;
  eq(A.botBtnWanted(), false, 'no table');
  A.net.status = 'in'; A.net.room = 'R'; A.net.spect = false; A.net.roster = [{ seat: 1, name: 'Ann' }, { seat: 2, name: 'B2', bot: true }];
  eq(A.botBtnWanted(), true, 'a non-host human at a bot table -- the bots live in the host\'s tab, but the tempo is everyone\'s');
  A.net.spect = true; eq(A.botBtnWanted(), false, 'a spectator watches');
  A.net.spect = false; A.net.roster = [{ seat: 1, name: 'Ann' }]; eq(A.botBtnWanted(), false, 'no bots, no badge');
  A.net.status = 'off'; A.net.roster = [];
  // the render (v2.6.187): the hub is painted in place, the box its gear opens holds the rows and the settings -- fake elements catch both
  const { hub, box, done } = fakeHubBox(A);
  A.localTable = true; HB.reset([{ name: 'Lisa' }, { name: 'B2', bot: true }]); HB.seats[2] = { cb: { msg(){} }, name: 'B2' }; HB.botcfgIn('', A.BOTCFG0);
  const fake = { status: () => ({ name: 'B2', state: 'asking', waitingFor: 'block decision', until: null, step: 'resolve-ask', canStep: true }), step: () => ({ did: 'resolve-ask', why: 'window closed' }), _handlers: { tally(){}, say(){} } };
  A.hotBots[2] = fake;
  A.botPanelOpen = false; A.botPanelRender();
  eq(hub.q['#botGiveWord'].hidden, true, 'Standard: no give-the-word button'); eq(hub.q['.bhCnt'].textContent, '1', 'the hub counts the bots a step can move');
  eq(box.style.display, 'none', 'the box stays shut until the gear opens it');
  const rows = A.botPanelSeats().map(r => ({ key: r.key, bot: r.bot, st: A.botPanelRead(r.bot) }));
  A.botHubPaint(hub, Object.assign({}, A.botHubState(rows), { open: true }));
  eq(hub.q['.bhFace'].dataset.ic, 'gear', 'the open ring turns the robot into the gear (spec section 1: the gear opens the settings)'); eq(hub.getAttribute('aria-expanded'), 'true');
  A.botHubPaint(hub, A.botHubState(rows)); eq(hub.q['.bhFace'].dataset.ic, 'robotFace', 'shut, the robot again');
  HB.botcfgIn('Lisa', { tempo: 'turn' }); A.botPanelRender();
  eq(hub.q['#botGiveWord'].hidden, false, 'Turn-based + a bot waiting on a window: the play button on the hub\'s rim');
  A.botHubPaint(hub, Object.assign({}, A.botHubState(rows), { open: true })); eq(hub.q['#botGiveWord'].hidden, true, 'hidden while the ring is open (the ring is the answer then)');
  A.botHubPaint(hub, A.botHubState(rows));
  let stepped = 0; fake.step = () => { stepped++; return { did: 'resolve-ask', why: 'window closed' }; };
  eq(A.botGiveWord(), 1, 'it steps the waiting bot'); eq(stepped, 1);
  fake.status = () => ({ name: 'B2', state: 'held', waitingFor: 'held by Lisa', until: null, step: 'release-hold', canStep: true });
  eq(A.botGiveWordWanted(), false, 'never a hold -- that is a human\'s pause, released by that human');
  A.botPanelOpen = true; box._botSig = null; A.botPanelRender();
  eq(box.style.display, '', 'the gear opened the box');
  assert(/BOT SETTINGS/.test(box.innerHTML), 'the settings block'); assert(/data-t="turn" aria-pressed="true"/.test(box.innerHTML), 'the current tempo is pressed');
  assert(/id="botCfgWait"[^>]*disabled/.test(box.innerHTML), 'Turn-based greys the wait slider');
  assert(/does not read the tempo yet/.test(box.innerHTML), 'a bot file with no botcfg handler (bot <= v0.6.193) is named honestly -- its own clocks stay');
  fake._handlers.botcfg = () => {}; box._botSig = null; A.botPanelRender(); assert(!/does not read the tempo yet/.test(box.innerHTML), '...and the line goes away for a bot that reads it');
  A.botPanelOpen = false; delete A.hotBots[2]; A.localTable = false; HB.reset([]); done();
  const h2 = (() => { A.net.status = 'in'; A.net.room = 'R'; A.net.srvV = '2.6.43'; A.net.roster = [{ seat: 1, name: 'Ann' }, { seat: 2, name: 'B2', bot: true }]; const x = A.botCfgHtml([]); A.net.status = 'off'; A.net.roster = []; return x; })();
  assert(!/disabled/.test(h2.replace(/id="botCfgWait"[^>]*>/, '')), 'a non-host human may press the tempo buttons');
});
test('v2.6.140 bot v0.6.195\'s two new rungs: resolve-phase (an open combat step) reads "Close step", resolve-vote (its vote poll) "Close poll" -- and the play button is a FILTER: every steppable rung but a hold, a rung a later bot names included (the bot project\'s ask: "filter, don\'t allow-list")', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge;
  eq(A.BOT_STEP_LABEL['resolve-phase'], 'Close step'); eq(A.BOT_STEP_LABEL['resolve-vote'], 'Close poll');
  const row = (key, step, canStep) => ({ key, bot: {}, st: { name: key, step, canStep } });
  const rows = [row('ask', 'resolve-ask', true), row('pq', 'resolve-pq', true), row('phase', 'resolve-phase', true), row('vote', 'resolve-vote', true),
    row('hold', 'release-hold', true), row('later', 'resolve-later', true), row('pacing', 'resolve-phase', false), row('none', null, true)];
  eq(A.botGiveWordTargets(rows).map(r => r.key).join(','), 'ask,pq,phase,vote,later', 'every steppable rung but a hold; a wait the bot will not let go of (canStep false) and a wait with no rung stay put');
  // the panel: a row's button reads its label off the rung, and in Turn-based the play button steps a bot that waits in a combat step
  const { hub, box, done } = fakeHubBox(A);   // v2.6.187: the rows are in the bot box, the play button on the hub
  A.localTable = true; HB.reset([{ name: 'Lisa' }, { name: 'B2', bot: true }]); HB.seats[2] = { cb: { msg(){} }, name: 'B2' }; HB.botcfgIn('', A.BOTCFG0); HB.botcfgIn('Lisa', { tempo: 'turn' });
  let stepped = 0;
  const fake = { status: () => ({ name: 'B2', state: 'waiting', waitingFor: 'combat step maneuvers (Lisa)', until: null, step: 'resolve-phase', canStep: true }),
    step: () => { stepped++; return { did: 'resolve-phase', why: 'closed the step' }; }, _handlers: { botcfg(){} } };
  A.hotBots[2] = fake;
  A.botPanelOpen = true; A.botPanelRender();
  assert(/Close step<\/button>/.test(box.innerHTML), 'the combat-step row says Close step');
  eq(hub.q['#botGiveWord'].hidden, false, 'Turn-based + a bot waiting in a combat step: the play button is there (an allow-list of the first two rungs would hide it)');
  eq(A.botGiveWord(), 1, 'and it steps the combat step'); eq(stepped, 1);
  fake.status = () => ({ name: 'B2', state: 'waiting', waitingFor: 'votes (Lisa)', until: null, step: 'resolve-vote', canStep: true }); box._botSig = null; A.botPanelRender();
  assert(/Close poll<\/button>/.test(box.innerHTML), 'the vote-poll row says Close poll');
  A.botPanelOpen = false; delete A.hotBots[2]; A.localTable = false; HB.reset([]); done();
});
test('v2.6.140 the Stolen read-out follows bot v0.6.196\'s steal rule: a dodge OR a first-pair combat-ends strike stops the steal (as it stops the damage), in a later pair the first pair\'s steal stood; and Bot settings says the damage step waits once, a question in combat twice', () => {
  const A = loadClient(CLIENT);
  const st = o => Object.assign({ mode: 'combat', rd: 1, ph: 4, sp: 1, sa: 'Steal 2', sb: 'Hand 1' }, o);
  eq(JSON.stringify(A.cmbStolen(st(), 'b')), '{"n":2}', 'b is stolen from -- the card\'s number (the victim moves what the vampire holds)');
  eq(A.cmbStolen(st(), 'a'), null, 'the stealer loses nothing');
  eq(A.cmbStolen(st({ sb: 'Dodge' }), 'b'), null, 'the victim dodged: nothing lands');
  eq(A.cmbStolen(st({ sb: 'Combat ends', ce: 1 }), 'b'), null, 'the victim ended the combat in the first pair: the steal never lands -- v2.6.139 still said "move it"');
  eq(A.cmbStolen(st({ ce: 1 }), 'b'), null, 'whoever ended it: combat ends before the strikes resolve, exactly as for the damage (cmbEnvOf)');
  eq(JSON.stringify(A.cmbStolen(st({ ce: 1, sp: 2 }), 'b')), '{"n":2}', 'combat ended in a LATER pair: the first pair\'s steal had already landed (the v2.6.130 rule)');
  eq(A.cmbStolen(st({ sa: 'Hand 1' }), 'b'), null, 'no steal, no read-out');
  eq(A.cmbStolen({}, 'b'), null); eq(A.cmbStolen(null, 'b'), null, 'no tally reads as nothing, never a throw in the render');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/const ls=cmbStolen\(st, side\), ts=cmbStolen\(st, o\)/.test(html) && !/const sm=\/\^Steal/.test(html), 'v2.6.193: the damage of a side reads the steal through the one rule (the panel told the player to move the blood)');
  assert(/standard:'Every wait on a human lasts the wait time \(a question in combat: twice that\)/.test(html), 'Standard: the silent damage step is 1 x since bot v0.6.196 -- only a combat question is twice');
  assert(/adaptive:'[^']*never past the wait time \(a question in combat: twice that\)/.test(html), 'Adaptive\'s ceiling likewise');
});
test('v2.6.140 the .js twins a local-file table reads (elysium-twd-profile.js / elysium-twd-archetypes.js, bot v0.6.195) carry exactly the JSONs\' data under the names the client reads -- when the bot project\'s release sits beside the suite (skips loudly otherwise)', () => {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const pairs = [['elysium-twd-profile', 'ELYSIUM_TWD_PROFILE', 'cards'], ['elysium-twd-archetypes', 'ELYSIUM_TWD_ARCHETYPES', 'archetypes'], ['elysium-cardfx', 'ELYSIUM_CARDFX', null]];
  let ran = 0;
  for (const [base, glob, key] of pairs) {
    const js = path.join(__dirname, base + '.js'), json = path.join(__dirname, base + '.json');
    if (!fs.existsSync(js) || !fs.existsSync(json)) { console.log('       (' + base + '.js / .json not both beside the suite -- the twin check for it was skipped; upload the bot project\'s release to run it)'); continue; }
    const sb = {}; sb.globalThis = sb; sb.window = sb; vm.runInNewContext(fs.readFileSync(js, 'utf8'), sb, { filename: base + '.js' });
    assert(sb[glob] && typeof sb[glob] === 'object', base + '.js sets ' + glob + ' -- the name hotLoadBotRes reads on file://');
    const a = JSON.stringify(sb[glob]), b = JSON.stringify(JSON.parse(fs.readFileSync(json, 'utf8')));   // one serialize, two writes -- the same data, byte for byte once re-serialized
    if (a !== b){ let i = 0; while (i < a.length && a[i] === b[i]) i++; throw new Error(base + ': the twin and the JSON differ (' + a.length + ' vs ' + b.length + ' chars; first difference at ' + i + ': ' + JSON.stringify(a.slice(Math.max(0, i - 40), i + 40)) + ')'); }
    if (key) assert(sb[glob][key], base + ': the shape the client checks (' + key + ')');
    ran++;
  }
  if (ran) console.log('       (' + ran + ' of 3 twin pairs checked)');
});
test('v2.6.139 the knowledge layer reaches every browser bot: both spawn paths hand over twdProfile / twdArchetypes from ONE loader; http fetches the two JSONs beside cardfx, file:// injects .js siblings; the server serves the JSONs', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  eq((html.match(/twdProfile:twd, twdArchetypes:ark,/g) || []).length, 2, 'netBotAdd AND hotSpawnBots pass both objects');
  eq((html.match(/const \{ fx, twd, ark \}=await hotLoadBotRes\(\);/g) || []).length, 2, 'from the same once-per-page loader');
  const L = html.slice(html.indexOf('function hotLoadBotRes'), html.indexOf('/* ---------- v2.6.99 (Johan): ONLINE bots'));
  for (const nm of ['elysium-twd-profile.json', 'elysium-twd-archetypes.json', 'elysium-twd-profile.js', 'elysium-twd-archetypes.js', 'ELYSIUM_TWD_PROFILE', 'ELYSIUM_TWD_ARCHETYPES']) assert(L.indexOf(nm) > 0, 'the loader knows ' + nm);
  const srv = require('fs').readFileSync(require('path').join(__dirname, 'elysium-server.js'), 'utf8');
  assert(/new Set\(\['\/elysium-bot\.js', '\/elysium-cardfx\.json', '\/elysium-twd-profile\.json', '\/elysium-twd-archetypes\.json'\]\)/.test(srv), 'srv-2.6.43 serves both JSONs on the exact-match route');
});
testA('v2.6.139 hotLoadBotRes over http: three fetches (cardfx + profile + archetypes), each shape-checked, a missing or misshapen one is null and never fatal', async () => {
  const served = { 'elysium-cardfx.json': { fxv: 1 }, 'elysium-twd-profile.json': { cards: { 'Bum\'s Rush': [0.5] }, clans: {} }, 'elysium-twd-archetypes.json': { archetypes: [{ name: 'Lawfirm' }] } };
  const asked = [];
  const mk = srv => loadClient(CLIENT, { location: { protocol: 'http:', host: 'x' }, fetch: nm => { asked.push(nm); const j = srv[nm]; return Promise.resolve(j === undefined ? { ok: false, json: () => Promise.reject(new Error('404')) } : { ok: true, json: () => Promise.resolve(j) }); } });
  global.ElysiumBot = { BOT_VERSION: '0.6.193', ARCHETYPES: {} };
  try {
    let A = mk(served); let r = await A.hotLoadBotRes();
    eq(r.fx.fxv, 1); assert(r.twd && r.twd.cards, 'the profile object'); assert(r.ark && r.ark.archetypes, 'the archetypes object');
    eq(asked.filter(n => /^elysium-/.test(n)).sort().join(','), 'elysium-cardfx.json,elysium-twd-archetypes.json,elysium-twd-profile.json', 'three bot-file fetches, nothing else (the boot\'s own card database fetch rides the same stub)');
    eq(await A.hotLoadBotRes(), r, 'ONE promise per page load -- every bot gets the same objects');
    A = mk({ 'elysium-cardfx.json': { fxv: 1 }, 'elysium-twd-archetypes.json': '<!doctype html>' }); r = await A.hotLoadBotRes();
    eq(r.twd, null, 'missing profile -> null (the bot reads no decks)'); eq(r.ark, null, 'an index page served for the path -> null, not handed to the bot'); eq(r.fx.fxv, 1, 'cardfx unaffected');
  } finally { delete global.ElysiumBot; }
});
testA('v2.6.140 hotLoadBotRes on a LOCAL FILE: three classic scripts (cardfx + the two twd twins, bot v0.6.195), each read off the global it sets; a twin that is not beside the client is null and never fatal', async () => {
  const fs = require('fs'), path = require('path'), vm = require('vm');
  const A = loadClient(CLIENT, { location: { protocol: 'file:', host: '' } });
  const injected = [];
  A.__doc.createElement = tag => ({ tag });
  A.__doc.head = { appendChild: sc => { injected.push(sc.src); const f = path.join(__dirname, sc.src);   // a classic <script>: run the file beside the suite, or fail like a missing file
    setTimeout(() => { if (fs.existsSync(f)) { vm.runInThisContext(fs.readFileSync(f, 'utf8'), { filename: sc.src }); sc.onload(); } else sc.onerror(); }, 0); } };
  global.ElysiumBot = { BOT_VERSION: '0.6.195', ARCHETYPES: {} };
  try {
    const r = await A.hotLoadBotRes();
    eq(injected.join(','), 'elysium-cardfx.js,elysium-twd-profile.js,elysium-twd-archetypes.js', 'three classic scripts, nothing fetched -- a local file cannot fetch()');
    for (const [nm, k, key] of [['elysium-twd-profile', 'twd', 'cards'], ['elysium-twd-archetypes', 'ark', 'archetypes']]) {
      const js = path.join(__dirname, nm + '.js'), json = path.join(__dirname, nm + '.json');
      if (!fs.existsSync(js)) { eq(r[k], null, nm + '.js not beside: null -- the bots read no decks, nothing breaks'); console.log('       (' + nm + '.js not beside the suite -- only the missing-file path was checked; upload the bot project\'s release to run the rest)'); continue; }
      assert(r[k] && r[k][key], nm + '.js beside the client: the bot is handed the object it sets (shape: ' + key + ')');
      if (fs.existsSync(json)) assert(JSON.stringify(r[k]) === JSON.stringify(JSON.parse(fs.readFileSync(json, 'utf8'))), nm + ': the local-file table hands the bot the same data as a served one');
    }
  } finally { delete global.ElysiumBot; delete global.ELYSIUM_CARDFX; delete global.ELYSIUM_TWD_PROFILE; delete global.ELYSIUM_TWD_ARCHETYPES; }
});
testB('v2.6.139 LIVE with the released bot: the knowledge objects are the ones the bot holds, and a bot that does not read botcfg yet takes the table tempo silently (no handler error) -- the panel names it', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }]); A.localTable = true;
  HB.botcfgIn('', A.BOTCFG0);
  const prof = { cards: {}, clans: {} }, ark = { archetypes: [], vocab: [], gate: {} }; const errs = [];
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Two', paceMs: 0, askSecs: 1, transport: HB.dialFor(2, 'Two'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert',
    twdProfile: prof, twdArchetypes: ark, log: (...a) => { const t = a.join(' '); if (/handler error/.test(t)) errs.push(t); } });
  assert(b.twd === prof && b.ark === ark, 'the bot holds exactly the objects it was handed -- in a browser nothing else would reach it');
  await b.connect(); const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 6000) await new Promise(r => setTimeout(r, 40));
  HB.botcfgIn('You', { tempo: 'adaptive', waitSecs: 2 }); await new Promise(r => setTimeout(r, 120));
  eq(errs.length, 0, 'no handler error for botcfg: ' + errs.join(' | '));
  const reads = !!(b._handlers && typeof b._handlers.botcfg === 'function');
  const rows = [{ key: 's2', bot: b, st: A.botPanelSeats ? { canStep: false } : {} }];
  eq(A.botCfgDeafVer(rows) === '', reads, reads ? 'this bot reads botcfg -- the panel stays quiet' : 'bot v' + BOT.BOT_VERSION + ' has no botcfg handler yet -- the panel says so');
  b.close(); A.localTable = false; HB.reset([]);
});
testB('v2.6.140 LIVE, the tempo meets the REAL bot through the bridge: Standard 3 s (the seed until v2.6.178) shortens its block window (spawned with askSecs 20), and in Turn-based it waits on the human with no clock until the play button gives it the word -- a bot that does not read botcfg (<= v0.6.193) skips loudly', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Two', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}' }, undo: {} }; A.localTable = true; A.conv.tournament = false;
  HB.botcfgIn('', A.BOTCFG0);   // Standard 3 s, set on purpose (the seed until v2.6.178; since then a table starts Turn-based)
  let passes = 0; HB.onPass = s => { if (s === 2) passes++; };
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Two', paceMs: 0, askSecs: 20, transport: HB.dialFor(2, 'Two'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  const waitOnHuman = async (ms, armed) => { const t = Date.now(); let st = null; while (Date.now() - t < ms){ st = A.botPanelRead(b); if (st.canStep && st.step && st.step !== 'release-hold' && (!armed || st.until != null)) return st; await sleep(50); } return st; };   // v2.6.162: armed -- bot v0.6.204 arms a wait's clock when its question is ON THE WIRE; while the question is still queued the wait is steppable with until: null (the bot project's handoff v0.6.204 section 3), so the Standard half waits for the clock itself
  const nextTurn = async (n) => { b.hand.length = 0; HB.turn(2); };   // an empty hand: a plain bleed -- the flow under test is the WAIT, not the bot's card choice (the hidden-randomness class)
  try {
    await b.connect(); const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 6000) await sleep(40);
    if (!(b._handlers && typeof b._handlers.botcfg === 'function')){ const e = new Error('SKIP -- bot v' + BOT.BOT_VERSION + ' beside the suite does not read botcfg; the tempo checks need v0.6.194+'); e.skip = true; throw e; }
    assert(HB.startFor(2), 'dealt'); await sleep(300);
    const u = b.unc.shift(); b.board.push({ id: u.id, name: u.name, kind: 'crypt', zone: 'ready', x: 0, y: 0, locked: false, faceDown: false, blood: u.cap || 5, cap: u.cap || 5 }); b.push();
    const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;   // the human could block -- so every tempo asks
    A.hotBots[2] = b; await sleep(700);
    // 1. Standard 3 s, seeded: the window closes on the table's clock, not the spawn's 20 s
    await nextTurn(); let st = await waitOnHuman(10000, true);
    assert(st && st.canStep, 'Standard: the bot waits on the human: ' + JSON.stringify(st));
    assert(st.until != null && st.until - Date.now() <= 6500, 'the seeded Standard 3 s is what the bot keeps, not askSecs 20 (left: ' + (st.until == null ? 'none' : Math.round(st.until - Date.now()) + ' ms') + ')');
    let t = Date.now(); while (passes < 1 && Date.now() - t < 20000) await sleep(100);
    eq(passes, 1, 'the turn completes on the short clock');
    // 2. Turn-based: no clock; the play button gives the word
    HB.botcfgIn('You', { tempo: 'turn' });
    await nextTurn(); st = await waitOnHuman(10000);
    assert(st && st.canStep, 'Turn-based: the bot waits on the human: ' + JSON.stringify(st));
    eq(st.until, null, 'no clock -- the panel shows an em-dash');
    await sleep(1500);
    eq(passes, 1, 'it does not go on by itself'); eq(A.botPanelRead(b).step, st.step, 'the same wait, 1.5 s later');
    assert(A.botGiveWordWanted(), 'the play button is offered');
    eq(A.botGiveWord(), 1, 'it gives the bot the word');
    t = Date.now(); while (passes < 2 && Date.now() - t < 20000) await sleep(100);
    eq(passes, 2, 'and the turn completes');
  } finally { delete A.hotBots[2]; b.close(); A.localTable = false; HB.reset([]); }
});
testB('v2.6.142 LIVE: the badge and the REAL bot agree on the hold -- the bot\'s own Hold on never shows, a typed "hold on" through the chat line holds both, a typed "it resolves" releases both, and the panel\'s Release hold clears the badge with the bot', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HB.reset([{ name: 'You' }, { name: 'Agreebot', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Agreebot', bot: true }];
  A.net.you = 'You'; A.localTable = true;
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Agreebot', paceMs: 300, askSecs: 1, transport: HB.dialFor(2, 'Agreebot'), log: () => {} });
  const seen = []; const origSay = A.MP_HANDLERS.say;
  A.MP_HANDLERS.say = m => { seen.push(m.i | 0); return origSay(m); };
  try {
    await b.connect(); const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 4000) await sleep(40);
    assert(HB.startFor(2) === true, 'the deal fired'); await sleep(150);
    A.hotBots[2] = b;
    // 1. the bot's own Hold on, once this client has received it
    b.say('Hold on\u2026');
    let t = Date.now(); while (!seen.includes(0) && Date.now() - t < 8000) await sleep(40);
    assert(seen.includes(0), "the bot's Hold on reached the client");
    eq(A.hotHoldBy.size, 0, "a bot's Hold on is not a hold: the badge stays empty (v2.6.141 read 'Bots held by Agreebot')");
    // 2. a typed hold, through the chat line's own send path
    A.chatSendLine('hold on, checking a card'); await sleep(200);
    assert(b._holdBy && b._holdBy.has('You'), 'the real bot is held by the typed line');
    eq(A.botPanelRead(b).state, 'held', 'and says so through status()');
    eq([...A.hotHoldBy].join(), 'You', 'the badge shows the same hold (v2.6.141 stayed empty)');
    // 3. a typed release
    A.chatSendLine('it resolves'); await sleep(200);
    eq(b._holdBy.size, 0, 'the real bot is released');
    eq(A.hotHoldBy.size, 0, 'and so is the badge');
    // 4. the panel's Release hold
    A.chatSendLine('hold on'); await sleep(200);
    eq(A.hotHoldBy.size, 1); eq(A.botPanelRead(b).state, 'held');
    const out = b.step();
    eq(out.did, 'release-hold', 'the panel button releases the bot: ' + JSON.stringify(out));
    eq(A.hotHoldAfterPanelRelease(), true, 'no bot is held any more, so the badge clears with it');
    eq(A.hotHoldBy.size, 0);
  } finally { A.MP_HANDLERS.say = origSay; delete A.hotBots[2]; b.close(); A.localTable = false; HB.reset([]); A.net.roster = []; }
});
/* ---------- v2.6.143: THE TABLE LISTENS (a player's first-night feedback) ---------- */
const ADV_DB = [   // KRCG's real v3 shape for the three ways cards share a bare name: a vampire + its advanced version, an old vampire + its new-group reprint, and a card alone
  { id: 1, name: 'Alan Sovereign (G3)', _name: 'Alan Sovereign', printed_name: 'Alan Sovereign', name_variants: ['Alan Sovereign'], types: ['Vampire'], card_text: 'BASE text', capacity: 6, group: '3' },
  { id: 2, name: 'Alan Sovereign (G3 ADV)', _name: 'Alan Sovereign', printed_name: 'Alan Sovereign', name_variants: ['Alan Sovereign (ADV)'], adv: true, types: ['Vampire'], card_text: 'ADVANCED text', capacity: 6, group: '3' },
  { id: 3, name: 'Theo Bell (G2)', _name: 'Theo Bell', printed_name: 'Theo Bell', name_variants: ['Theo Bell'], types: ['Vampire'], card_text: 'OLD Theo', capacity: 7, group: '2' },
  { id: 4, name: 'Theo Bell (G6)', _name: 'Theo Bell', printed_name: 'Theo Bell', types: ['Vampire'], card_text: 'NEW Theo', capacity: 8, group: '6' },
  { id: 5, name: 'Tegyrius, Vizier (G2 ADV)', _name: 'Tegyrius, Vizier', printed_name: 'Tegyrius, Vizier', name_variants: ['Tegyrius (G2 ADV)', 'Tegyrius, Vizier (ADV)', 'Tegyrius (ADV)'], adv: true, types: ['Vampire'], card_text: 'ADV Tegyrius', capacity: 9 },
  { id: 6, name: 'Blood Doll', _name: 'Blood Doll', printed_name: 'Blood Doll', types: ['Master'], card_text: 'doll' }
];
test('v2.6.143: every export spelling of an advanced vampire is a known name -- "Name (ADV)" lives only in KRCG\'s name_variants, which the v3 parser never read', () => {
  if (!API.buildCardIndex || !API.cardIsAdv) throw new Error('buildCardIndex / cardIsAdv not exposed (harness needs updating)');
  const ix = API.buildCardIndex(ADV_DB), N = API.norm;
  for (const nm of ['Alan Sovereign (ADV)', 'Alan Sovereign (G3 ADV)', 'Tegyrius (ADV)', 'Tegyrius, Vizier (ADV)', 'Tegyrius (G2 ADV)'])
    assert(ix.map.get(N(nm)), nm + ' is known');
  eq(ix.info.get(N('Alan Sovereign (ADV)')).text, 'ADVANCED text', 'and it is the advanced card');
  const deck = API.parseDeck('Crypt (12 cards)\n2x Alan Sovereign (ADV)     6 AUS DOM for pre  Ventrue:3\n2x Alan Sovereign           6 AUS DOM for      Ventrue:3\n1x Tegyrius, Vizier (ADV)\nLibrary (1)\n1x Blood Doll\n1x Not A Card\n');
  eq(API.deckUnknownNames(deck, ix.map).join('|'), 'Not A Card', 'a VDB-style list with advanced vampires passes the Legal-cards gate; a real misspelling is still caught');
  eq(API.cardIsAdv(ADV_DB[1]), true); eq(API.cardIsAdv(ADV_DB[0]), false);
  eq(API.cardIsAdv({ name: 'X (G1 ADV)' }), true, 'v3 without the flag: the name says so');
  eq(API.cardIsAdv({ printed_name: 'X', suffix: 'G1 ADV', kind: 'Crypt' }), true, 'v5: the suffix says so');
  eq(API.cardIsAdv({ name: 'Advocate' }), false, 'a name that merely contains the letters is not advanced');
});
test('v2.6.143: the bare name belongs to the card KRCG names it for -- the base vampire, the older printing -- in ANY file order (last-wins gave it to the advanced card and the reprint)', () => {
  const N = API.norm;
  for (const list of [ADV_DB, ADV_DB.slice().reverse()]) {
    const ix = API.buildCardIndex(list);
    eq(ix.info.get(N('Alan Sovereign')).text, 'BASE text', 'the bare name is the base vampire');
    eq(ix.info.get(N('Alan Sovereign (G3)')).text, 'BASE text');
    eq(ix.info.get(N('Theo Bell')).text, 'OLD Theo', 'the bare name is the printing whose name_variants claims it');
    eq(ix.info.get(N('Theo Bell (G6)')).text, 'NEW Theo', 'the reprint keeps its own full name');
    eq(ix.info.get(N('Theo Bell (G6)')).cap, 8);
    eq(ix.info.get(N('Tegyrius, Vizier')).text, 'ADV Tegyrius', 'a bare name nobody else claims still resolves (weak fill)');
    eq(ix.info.get(N('Blood Doll')).text, 'doll');
    eq(ix.imgNames.has('alansovereigng3adv'), true, 'the image names are untouched');
  }
  const two = API.buildCardIndex([{ name: 'Z (G1 ADV)', _name: 'Z', adv: true, types: ['Vampire'], card_text: 'adv' }, { name: 'Z (G1)', _name: 'Z', types: ['Vampire'], card_text: 'base' }]);
  eq(two.info.get('z').text, 'base', 'with no name_variants at all, a base card still displaces an advanced card\'s hold on the bare name');
  const rev = API.buildCardIndex([{ name: 'Z (G1)', _name: 'Z', types: ['Vampire'], card_text: 'base' }, { name: 'Z (G1 ADV)', _name: 'Z', adv: true, types: ['Vampire'], card_text: 'adv' }]);
  eq(rev.info.get('z').text, 'base', 'in either order');
});
test('v2.6.143: the v5 shape keeps its rule -- a suffixed card\'s printed_name is weak, its name_variants are strong', () => {
  const v5 = (suffix, variants, text) => ({ printed_name: 'Kemintiri', suffix, kind: 'Crypt', name_variants: variants.map(n => ({ type: 'Lexicographical', name: n })), prints: [], types: ['Vampire'], text });
  for (const list of [[v5('G2', ['Kemintiri', 'Kemintiri (G2)'], 'base'), v5('G2 ADV', ['Kemintiri (ADV)', 'Kemintiri (G2 ADV)'], 'adv')]]) for (const l of [list, list.slice().reverse()]) {
    const ix = API.buildCardIndex(l);
    eq(ix.info.get('kemintiri').text, 'base'); eq(ix.info.get('kemintiriadv').text, 'adv'); eq(ix.info.get('kemintirig2adv').text, 'adv');
  }
});
test('v2.6.143: a precon list and the catalog keep an advanced vampire as its own entry, under the name the importer reads', () => {
  const A = loadClient(CLIENT);
  const sets = { 'Test Set': [{ precon: 'Starter', copies: 1, release_date: '2001-01-01' }] };
  A.processCardData([Object.assign({}, ADV_DB[0], { sets }), Object.assign({}, ADV_DB[1], { sets })], 'test-fixture');
  const pc = A.precons.get('Test Set :: Starter'); assert(pc, 'the precon was built');
  eq(A.catalog.legacy.concat(A.catalog.v5).map(c => c.name).sort().join('|'), 'Alan Sovereign|Alan Sovereign (ADV)', 'the catalog lists both');
  const names = [...pc.crypt.keys()].sort().join('|');
  eq(names, 'Alan Sovereign|Alan Sovereign (ADV)', 'two entries (the bare _name merged them into one before)');
  for (const nm of pc.crypt.keys()) assert(A.cardInfo.get(A.norm(nm)), nm + ' resolves in the same database');
});
test('v2.6.143: the lobby die is a D20 and every roll names its die; a die from the right-click menu lands in the lobby list too', () => {
  const A = loadClient(CLIENT);
  if (!A.rollLine || !A.lobbyRollPush) throw new Error('rollLine / lobbyRollPush not exposed (harness needs updating)');
  eq(A.LOBBY_DIE, 20);
  eq(A.rollLine('Anna', 14, 20), 'Anna rolled <b>14</b> (D20)');
  eq(A.rollLine('<b>x</b>', 3, 6), '&lt;b&gt;x&lt;/b&gt; rolled <b>3</b> (D6)', 'the name is escaped');
  A.net.lobby = false; A.net.rolls = [];
  eq(A.lobbyRollPush('x'), false, 'no lobby: the caller keeps its toast'); eq(A.net.rolls.length, 0);
  A.net.lobby = true;
  A.MP_HANDLERS.roll({ who: 'Anna', n: 14, sides: 20 });
  A.MP_HANDLERS.roll({ who: 'Old', n: 4 });                       // a pre-2.6.143 client's roll carries no sides to an old server -> the server's default
  A.MP_HANDLERS.tool({ kind: 'die', who: 'Erik', n: 12, result: 7 });
  A.MP_HANDLERS.tool({ kind: 'coin', who: 'Erik', result: 'Heads' });
  eq(A.net.rolls.join(' / '), 'Anna rolled <b>14</b> (D20) / Old rolled <b>4</b> (D6) / Erik rolled <b>7</b> (D12)', 'lobby die, legacy die and menu die in one list; a coin is not a roll');
  for (let i = 0; i < 14; i++) A.MP_HANDLERS.tool({ kind: 'die', who: 'E', n: 20, result: i + 1 });
  eq(A.net.rolls.length, 10, 'the list keeps the last ten');
  A.net.lobby = false; A.net.rolls = [];
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("$('#lobRoll').addEventListener('click',()=>mpSend({t:'roll', sides:LOBBY_DIE}));") > 0, 'the button sends the die');
  eq(html.indexOf("mpSend({t:'roll'})"), -1, 'and no caller rolls without one');
  assert(/id="lobRoll"[^>]*>🎲 Roll a D20<\/button>/.test(html), 'the button says which die');
  const srv = require('fs').readFileSync(require('path').join(__dirname, 'elysium-server.js'), 'utf8');
  assert(srv.indexOf("const sides = (m.sides >= 2 && m.sides <= 100) ? (m.sides | 0) : 6;") > 0, 'the server already takes sides (no server change, no wire change)');
});
test('v2.6.143: the dock pin has ONE setter -- the visible button, the background click and every release go through setDockPin', () => {
  const A = loadClient(CLIENT);
  if (!A.setDockPin) throw new Error('setDockPin not exposed (harness needs updating)');
  eq(A.dockPinned, false);
  A.setDockPin(true); eq(A.dockPinned, true);
  A.setDockPin(false); eq(A.dockPinned, false);
  A.setDockPin(true);
  A.__stubEl.classList._t.add('l2dockopen');
  try { A.setL2Dock(false); } finally { A.__stubEl.classList._t.delete('l2dockopen'); }
  eq(A.dockPinned, false, 'a close that executes releases the pin');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/<div id="l2dockbg"[^\n]*<\/div><\/div>\n\s*<button type="button" id="l2dockPin" aria-pressed="false"/.test(html), 'the button is the PANEL\'s own, right after its background (v2.6.146: the top right corner -- in v2.6.143 it sat inside the Hand box)');
  eq(/id="z-hand">[^\n]*l2dockPin/.test(html), false, 'and it is out of the Hand box');
  assert(html.indexOf('#board.l2dockopen #l2dockPin{ display:inline-flex; }') > 0, 'and shows whenever the dock is open');
  assert(html.indexOf("_pb.addEventListener('click', e=>{ e.stopPropagation(); setDockPin(!dockPinned); });") > 0, 'a click toggles');
  eq((html.match(/dockPinned\s*=\s*(true|false|!!on)/g) || []).join(), 'dockPinned=false,dockPinned=!!on', 'the flag is assigned at its declaration and in the setter only');
  eq((html.match(/classList\.(add|remove|toggle)\('pinned'/g) || []).length, 1, 'and the glowing edge moves in the setter only');
  assert(html.indexOf("#l2dockClose,#l2dockbg,#l2dockPin,#ohStrip')) return;") > 0, 'a click on the pin never starts a marquee');   // v2.6.166: the pinned hand joined the list
});
/* ---------- v2.6.144: ONE RULE FOR ONE AND FOR MANY ---------- */
test('v2.6.144: a drag into ready shows the same face for one card and for a group -- on the free board an uncontrolled card keeps its face, on a structured board it comes into play face up', () => {
  const A = loadClient(CLIENT);
  if (!A.readyDropFace) throw new Error('readyDropFace not exposed (harness needs updating)');
  const T = A.__stubEl.classList._t; T.delete('l4mode');
  eq(A.readyDropFace({ faceDown: true }, 'uncontrolled'), false, 'structured: uncontrolled -> ready brings the vampire into play');
  eq(A.readyDropFace({ faceDown: true }, 'hand'), false, 'a hand card is played face up');
  eq(A.readyDropFace({ faceDown: true }, 'ready'), true, 'a face-down card already on the felt keeps its face');
  eq(A.readyDropFace({ faceDown: false }, 'torpor'), false); eq(A.readyDropFace({ faceDown: true }, 'torpor'), true);
  T.add('l4mode');
  try {
    eq(A.readyDropFace({ faceDown: true }, 'uncontrolled'), true, 'free board: a drag only repositions -- the card stays face down');
    eq(A.readyDropFace({ faceDown: false }, 'uncontrolled'), false, 'and a card already face up stays up');
    eq(A.readyDropFace({ faceDown: true }, 'hand'), false, 'a hand card is still played face up');
  } finally { T.delete('l4mode'); }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('const fd = readyDropFace(c, from);') > 0, 'the single drop asks the rule');
  assert(html.indexOf('const fd = readyDropFace(m.c, m.c.zone);') > 0, 'the group drop asks the SAME rule (it had its own copy, without the free-board exception)');
  eq(html.indexOf("m.c.zone==='uncontrolled' ? false : m.c.faceDown"), -1, 'the copy is gone');
  eq((html.match(/from==='uncontrolled' && !l4on\(\)/g) || []).length, 1, 'the free-board exception is written once');
});
/* ---------- v2.6.145: THE GROUP KNOWS THE ZONES ---------- */
test('v2.6.145: a zone refuses the same cards whether one is moved or many -- torpor and uncontrolled take crypt cards only, the hand takes library cards only', () => {
  const A = loadClient(CLIENT);
  if (!A.zoneRefuses || !A.groupMove) throw new Error('zoneRefuses / groupMove not exposed (harness needs updating)');
  const V = { kind: 'crypt' }, L = { kind: 'lib' };
  eq(A.zoneRefuses(V, 'hand'), true, 'a vampire never goes to the hand'); eq(A.zoneRefuses(L, 'hand'), false);
  eq(A.zoneRefuses(L, 'torpor'), true, 'a library card never goes to torpor'); eq(A.zoneRefuses(V, 'torpor'), false);
  eq(A.zoneRefuses(L, 'uncontrolled'), true); eq(A.zoneRefuses(V, 'uncontrolled'), false);
  for (const z of ['ready', 'ash', 'burned', 'library', 'crypt']) { eq(A.zoneRefuses(V, z), false, z); eq(A.zoneRefuses(L, z), false, z); }
  // the group command, on real cards
  A.clearTable({});
  const v = A.makeCard('Vamp', 'crypt'); A.move(v, 'ready', { x: 50, y: 50, faceDown: false }); v.blood = 3; v.locked = true;
  const l = A.makeCard('Ally', 'lib'); A.move(l, 'ready', { x: 150, y: 50, faceDown: false });
  A.clearSel(); A.addSel([v.id, l.id]); A.groupMove('torpor');
  eq(v.zone, 'torpor', 'the vampire goes'); eq(v.blood, 3, 'with its blood');
  eq(l.zone, 'ready', 'the library card stays where it was (it went to torpor before)');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  eq((html.match(/zoneRefuses\(c,'(hand|torpor|uncontrolled)'\)\)\{ layout\(\); return; \}/g) || []).length, 3, 'the single drag asks the rule for all three zones');
  assert(html.indexOf('if(zoneRefuses(m.c,z)) return;') > 0, 'the group drag asks the same rule (it checked torpor and uncontrolled, never the hand)');
  assert(html.indexOf('!zoneRefuses(c,zone) && move(c,zone)') > 0, 'and so does the group command');
  eq(html.indexOf("if(z==='torpor' && m.c.kind!=='crypt') return;"), -1, 'the partial copy is gone');
});
/* ---------- v2.6.146: THE TABLE IS SET (the suggested table setup; server srv-2.6.44) ---------- */
const DECK146 = (() => { let t = 'Deck Name: T\nCrypt\n'; for (let i = 1; i <= 12; i++) t += '1x Vampire ' + i + '\n'; t += 'Library\n'; for (let i = 1; i <= 60; i++) t += '1x Card ' + i + '\n'; return t; })();
const ROSTER146 = n => ['Johan', 'Anna', 'Erik', 'Maria', 'Olof', 'Sara'].slice(0, n).map((name, i) => ({ seat: i + 1, name }));
function seatBlock146(A, idx, N){                                   // a seat's footprint: its globe (name line + circle) and its four cards
  const G = A.l4SeatGeo(), g = A.l4SeatSpot(idx, N), cards = A.l4CryptSpots(g.x, g.y);
  const xs = [g.x, g.x + G.gw].concat(cards.flatMap(c => [c.x, c.x + G.cw])), ys = [g.y, g.y + G.lbl + G.gw].concat(cards.flatMap(c => [c.y, c.y + G.ch]));
  return { g, cards, left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
}
test('v2.6.146: ordinal -- 1st 2nd 3rd 4th, the teens are all th, and 21st starts over', () => {
  if (!API.ordinal) throw new Error('ordinal not exposed (harness needs updating)');
  eq([1, 2, 3, 4, 5, 6, 11, 12, 13, 21, 22, 23, 24, 101, 111, 112].map(API.ordinal).join(' '), '1st 2nd 3rd 4th 5th 6th 11th 12th 13th 21st 22nd 23rd 24th 101st 111th 112th');
});
test('v2.6.146: the seat spots -- for 1 to 6 seats every seat has its own footprint inside the shared table, the order runs clockwise from the top left (top row left to right, lower row right to left), and the lower row ends ABOVE the open hand panel', () => {
  if (!API.l4SeatSpot || !API.l4CryptSpots || !API.pubBox) throw new Error('l4SeatSpot / l4CryptSpots / pubBox not exposed (harness needs updating)');
  const T = API.pubBox(), G = API.l4SeatGeo();
  eq(API.L4_SEAT.lowBottom, 404, 'the lower row\'s cards end at canonical y 404');
  assert(API.L4_SEAT.lowBottom < 410, 'the open hand panel begins at 410-425 on every laptop window measured (14 sizes, card viewer closed; lower with it open) -- a pinned hand must not hide two seats');
  for (let N = 1; N <= 6; N++) {
    const B = [...Array(N).keys()].map(i => seatBlock146(API, i, N)), topN = Math.ceil(N / 2);
    B.forEach((b, i) => {
      assert(b.left >= T.x && b.right <= T.x + T.w + 0.5 && b.top >= T.y && b.bottom <= T.y + T.h, 'N=' + N + ' seat ' + (i + 1) + ' lies inside the table every client shows in full: ' + JSON.stringify([b.left, b.top, b.right, b.bottom]));
      eq(b.cards.length, 4); assert(b.cards.every(c => c.y === b.cards[0].y), 'four cards in one row');
      const mirror = b.g.x > T.x + T.w / 2;
      if (mirror) assert(b.cards.every(c => c.x + G.cw <= b.g.x), 'N=' + N + ' seat ' + (i + 1) + ': on the right half the globe sits on the outside, its cards toward the middle');
      else assert(b.cards.every(c => c.x >= b.g.x + G.gw), 'N=' + N + ' seat ' + (i + 1) + ': cards to the right of the globe');
      if (i >= topN) eq(b.cards[0].y + G.ch, 404, 'N=' + N + ' seat ' + (i + 1) + ': a lower-row card ends at 404');
      else eq(b.g.y, 25, 'N=' + N + ' seat ' + (i + 1) + ': the top row is at the top edge again (v2.6.150; v2.6.149 had it at y 132 under the Played tray, which no longer opens by itself)');
    });
    for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++)
      assert(B[i].right + 8 <= B[j].left || B[j].right + 8 <= B[i].left || B[i].bottom + 8 <= B[j].top || B[j].bottom + 8 <= B[i].top, 'N=' + N + ': seats ' + (i + 1) + ' and ' + (j + 1) + ' do not touch');
    for (let i = 1; i < topN; i++) assert(B[i].g.x > B[i - 1].g.x, 'N=' + N + ': the top row runs left to right');
    for (let i = topN + 1; i < N; i++) assert(B[i].g.x < B[i - 1].g.x, 'N=' + N + ': the lower row runs right to left, so the seats go clockwise');
  }
  eq(JSON.stringify([0, 1, 2, 3, 4].map(i => { const g = API.l4SeatSpot(i, 5); return [g.x, g.y]; })), '[[26,25],[385,25],[933,25],[933,341],[26,341]]', 'five seats: top left, top centre, top right, lower right, lower left -- the layout a Lackey table uses');
  eq(JSON.stringify(API.l4CryptSpots(26, 25).map(c => c.x)), '[81,127,173,219]'); eq(JSON.stringify(API.l4CryptSpots(933, 25).map(c => c.x)), '[743,789,835,881]');
  eq(JSON.stringify([0, 1, 2, 3].map(i => API.l4SeatSpot(i, 4).x)), '[26,933,933,26]', 'four seats: the corners');
  eq(JSON.stringify([0, 1].map(i => { const g = API.l4SeatSpot(i, 2); return [g.x, g.y]; })), '[[385,25],[385,341]]', 'two seats face each other');
  // a globe the player has moved: the cards follow it, on the side where they fit, and never leave the table
  const far = API.l4CryptSpots(960, 500); assert(far.every(c => c.x + G.cw <= 960 && c.x >= T.x), 'near the right edge the cards go to the left'); assert(far[0].y + G.ch <= T.y + T.h, 'and are clamped onto the table');
  const mid = API.l4CryptSpots(500, 250); assert(mid.every(c => c.x >= 500 + G.gw), 'in the middle they go to the right');
});
test('v2.6.153: the Table layout is the ROOM\'s -- Large cards (srv-2.6.46 tableLayout) draws the free board\'s cards at 0.6 and puts the lower row at y 508, the top row 8 px lower, for everyone; Standard, a Structured table and an absent value keep 0.5 and the old spots; the personal table edge (conv.handRim) changes neither', () => {
  const API = loadClient(CLIENT);
  if (!API.tableLarge || !API.tableLayoutSync || !API.rimGeo) throw new Error('tableLarge / tableLayoutSync / rimGeo not exposed (harness needs updating)');
  eq(API.conv.handRim, 'dock', 'the edge is off by default'); eq(API.L4_SEAT.largeBottom, 508); eq(API.L4_SEAT.largeTop, 8);
  API.net.boardMode = 'classic'; API.net.tableLayout = '';
  eq(API.tableLarge(), false); API.tableLayoutSync(false); eq(API.L4_CARD_S, 0.5);
  eq(API.l4SeatSpot(4, 5).y, 341, 'standard: the old lower spot'); eq(API.l4SeatSpot(0, 5).y, 25);
  API.conv.handRim = 'rim';
  eq(API.tableLarge(), false, 'the personal edge does not make a Large table'); eq(API.l4SeatSpot(4, 5).y, 341, 'and does not move the rows (v2.6.152 did)');
  API.net.tableLayout = 'large';
  eq(API.tableLarge(), true); eq(API.tableLayoutSync(false), true, 'the size changed'); eq(API.L4_CARD_S, 0.6, 'cards a fifth larger');
  const G = API.l4SeatGeo();
  eq(Math.round(API.l4SeatSpot(4, 5).y + G.dy + G.ch), 508, 'large: a lower-row card ends at 508');
  eq(API.l4SeatSpot(0, 5).y, 33, 'large: the top row at y 33'); eq(API.l4SeatSpot(0, 5).x, 7, 'v2.6.155: the corner seats 19 px further out'); eq(API.l4SeatSpot(3, 5).x, 952, 'on both sides');
  eq(Math.round(API.pubBox().w), 1010, 'the Large box is 2 x 19 wider (972 + 38)');
  eq(JSON.stringify([0, 1, 2, 3, 4].map(i => { const g = API.l4SeatSpot(i, 5); return [g.x, g.y]; })), '[[7,33],[368,33],[952,33],[952,439],[7,439]]', 'five seats at a Large table, as REPLY-to-bot-2026-10-14-table-layout.md \u00a72 states them'); eq(Math.round(API.l4SeatSpot(1, 5).x + (API.l4SeatGeo().blockW) / 2), 502, 'the centre seat stays in the middle');
  API.conv.handRim = 'dock'; eq(API.l4SeatSpot(4, 5).y + 0, API.l4SeatSpot(4, 5).y, 'the dock choice does not matter either'); eq(API.L4_CARD_S, 0.6);
  API.net.boardMode = 'structured';
  eq(API.tableLarge(), false, 'a Structured table is never Large'); API.tableLayoutSync(false); eq(API.L4_CARD_S, 0.5); eq(API.l4SeatSpot(4, 5).y, 341);
  API.net.boardMode = 'classic'; API.net.tableLayout = ''; API.tableLayoutSync(false); eq(API.L4_CARD_S, 0.5, 'back to standard');
  const g = API.rimGeo();
  assert(g.hand.w > 3 * g.pw, 'the hand pocket is the widest');
  assert(g.crypt.x < g.library.x && g.library.x + g.pw <= g.hand.x && g.hand.x + g.hand.w <= g.ash.x && g.ash.x + g.pw <= g.pool.x, 'crypt, library, hand, ash heap, pool globe from left to right');
  assert(g.pool.x + g.pool.w <= g.W - 34, 'the pool pocket stays clear of the corner buttons');
  assert(g.raised < g.crypt.tuck && g.hand.tuck < g.crypt.tuck, 'raised is higher than tucked; the hand shows a taller strip (its titles)');
});
test('v2.6.153: the Table layout on the wire -- joined, started and took set it (an absent value in took keeps the room\'s), a Structured room is never Large, the host whose server dropped the field is told; the create dialog sends it only for a Classic room', () => {
  const A = loadClient(CLIENT);
  A.MP_HANDLERS.joined({ room: 'R', token: 't', you: 'Anna', seat: 1, players: ROSTER146(2), boardMode: 'classic', tableLayout: 'large', lobby: true });
  eq(A.net.tableLayout, 'large', 'joined sets it'); eq(A.L4_CARD_S, 0.6, 'and the card size with it');
  A.MP_HANDLERS.took({ seat: 1, lib: 0, crypt: 0, loaded: 'sv' });
  eq(A.net.tableLayout, 'large', 'a took without it keeps the room\'s');
  A.MP_HANDLERS.started({ players: ROSTER146(2), turn: 1, boardMode: 'classic' });
  eq(A.net.tableLayout, '', 'started without it: standard'); eq(A.L4_CARD_S, 0.5);
  A.MP_HANDLERS.started({ players: ROSTER146(2), turn: 1, boardMode: 'classic', tableLayout: 'large' });
  eq(A.net.tableLayout, 'large'); eq(A.L4_CARD_S, 0.6);
  A.MP_HANDLERS.started({ players: ROSTER146(2), turn: 1, boardMode: 'structured', tableLayout: 'large' });
  eq(A.L4_CARD_S, 0.5, 'a Structured room is never Large');
  A.MP_HANDLERS.joined({ room: 'R', token: 't', you: 'Anna', seat: 1, players: ROSTER146(2), boardMode: 'classic', tableLayout: 'huge', lobby: true });
  eq(A.net.tableLayout, '', 'an unknown value is standard');
  const B = loadClient(CLIENT), ringB = () => { const r = (typeof B.errRing === 'function') ? B.errRing() : B.errRing; return (r || []).map(e => e.m).join('\n'); };
  B.net._createLayout = true;
  B.MP_HANDLERS.joined({ room: 'R', token: 't', you: 'Anna', seat: 1, players: ROSTER146(1), boardMode: 'classic', lobby: true });   // an older server: the field is gone
  eq(B.net.tableLayout, ''); eq(B.net._createLayout, false, 'asked once');
  assert(/does not know the table layout yet/.test(ringB()), 'the host is told: ' + ringB().slice(-200));
  eq(B.net._layoutMissed, true, 'and it is remembered for the deal');
  B.net.ws = { readyState: 1, send(){} }; B.net.status = 'in';
  B.MP_HANDLERS.dealt({ deckName: 'D', hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], unc: [], lib: 53, crypt: 12 });
  eq((ringB().match(/does not know the table layout yet/g) || []).length, 2, 'said again after the deal line (the deal clears the log)'); eq(B.net._layoutMissed, false, 'once');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("net._createLayout = ($('#mpBoard').value==='classic') && !!($('#mpLayout') && $('#mpLayout').value==='large');") > 0, 'create reads the select, for a Classic room only');
  assert(html.indexOf("tableLayout:net._createLayout?'large':undefined,") > 0, 'and sends the field only when it is Large -- an old server sees the create it always saw');
  assert(/id="mpSetupDesc">[^\n]*\n\s*<div class="mpfield mpCreateOnly mpGs mpFull" id="mpLayoutRow">/.test(html), 'the Table layout row follows the setup\'s description (the dialog pairs a row with its description)');
});
test('v2.6.154: the hand\'s pin on the table edge pins the hand only -- a second click releases it; the other pockets are untouched', () => {
  const A = loadClient(CLIENT);
  if (!A.rimIsUp || !A.rimPinToggle) throw new Error('rimIsUp / rimPinToggle not exposed (harness needs updating)');
  eq(A.rimIsUp('hand'), false); A.rimPinToggle(); eq(A.rimIsUp('hand'), true, 'pinned up');
  eq(A.rimIsUp('library'), false); eq(A.rimIsUp('pool'), false, 'only the hand');
  A.rimPinToggle(); eq(A.rimIsUp('hand'), false, 'released');
});
test('v2.6.153: Play offline hands the Table layout to the table before the deal -- a Large Classic hotseat with the setup lays every seat\'s four cards at the Large spots (0.6 apart), and its globes start on the Large rows', () => {
  const A = loadClient(CLIENT);
  if (!A.startHotseat) throw new Error('startHotseat not exposed (harness needs updating)');
  A.startHotseat([{ name: 'You', deckText: DECK146 }, { name: 'Erik', deckText: DECK146 }, { name: 'Anna', deckText: DECK146 }, { name: 'Sara', deckText: DECK146 }, { name: 'Nils', deckText: DECK146 }], 'classic', { tableSetup: true, tableLayout: 'large' });
  eq(A.net.tableLayout, 'large'); eq(A.L4_CARD_S, 0.6);
  const unc = A.state.zones.uncontrolled.map(id => A.state.cards.get(id)).sort((a, b) => a.x - b.x);
  eq(unc.length, 4, 'four setup cards for the seat in front of the screen');
  const g = A.l4SeatSpot(0, 5), spots = A.l4CryptSpots(g.x, g.y);
  eq(JSON.stringify(unc.map(c => [c.x, c.y])), JSON.stringify(spots.map(p => [p.x, p.y])), 'at the Large spots');
  eq(spots[1].x - spots[0].x, Math.round(84 * 0.6 + 4), 'a Large card plus the 4 px gap apart');
  const B = loadClient(CLIENT);
  B.startHotseat([{ name: 'You', deckText: DECK146 }, { name: 'Erik', deckText: DECK146 }], 'classic', { tableSetup: true });
  eq(B.net.tableLayout, '', 'no layout given: standard'); eq(B.L4_CARD_S, 0.5);
  const C = loadClient(CLIENT);
  C.startHotseat([{ name: 'You', deckText: DECK146 }, { name: 'Erik', deckText: DECK146 }], 'structured', { tableSetup: true, tableLayout: 'large' });
  eq(C.net.tableLayout, '', 'a Structured table ignores it'); eq(C.L4_CARD_S, 0.5);
});
test('v2.6.146: tableSetupOn -- a Classic table with the option; never a Structured one; v2.6.193: a seated bot is no obstacle (the client lays a bot at its own seat, l4Camp)', () => {
  const A = loadClient(CLIENT);
  if (!A.tableSetupOn) throw new Error('tableSetupOn not exposed (harness needs updating)');
  A.net.roster = ROSTER146(3);
  A.net.boardMode = 'classic'; A.net.tableSetup = false; eq(A.tableSetupOn(), false, 'the option is off');
  A.net.tableSetup = true; eq(A.tableSetupOn(), true, 'Classic + option');
  A.net.boardMode = 'structured'; eq(A.tableSetupOn(), false, 'a Structured table has its own zones');
  A.net.boardMode = 'classic'; A.net.roster[1].bot = true; eq(A.tableSetupOn(), true, 'a bot is seated: the humans still get their setup');
  A.net.roster[1].vacant = true; eq(A.tableSetupOn(), true, 'the bot left');
});
test('v2.6.146: online, the deal on a Classic table with the option asks for the first four crypt cards with the ORDINARY verb and lays the answers face down beside the globe; the deal line says so once, and a card drawn later is an ordinary draw', () => {
  const A = loadClient(CLIENT), sent = [];
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) }; A.net.status = 'in'; A.net.you = 'Anna';
  A.net.roster = ROSTER146(5); A.net.boardMode = 'classic'; A.net.tableSetup = true;
  A.MP_HANDLERS.dealt({ deckName: 'D', hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], unc: [], lib: 53, crypt: 12 });
  eq(JSON.stringify(sent.filter(m => m.t === 'drawCrypt')), JSON.stringify([{ t: 'drawCrypt' }, { t: 'drawCrypt' }, { t: 'drawCrypt' }, { t: 'drawCrypt' }]), 'four bare drawCrypt verbs -- exactly what four double-clicks on the crypt send');
  const line = sent.find(m => m.t === 'log' && /New deal/.test(m.html)); assert(line, 'the deal line went out');
  assert(/4 crypt cards were placed face down beside the pool\./.test(line.html), 'it announces the setup: ' + line.html);
  assert(/crypt: 8 remain/.test(line.html), 'and counts the crypt AFTER it');
  const spots = A.l4SetupSpots(2);
  eq(JSON.stringify(spots), JSON.stringify(A.l4CryptSpots(385, 25)), 'seat 2 of 5 sits top centre');
  for (let i = 0; i < 4; i++) A.MP_HANDLERS.drew({ zone: 'uncontrolled', kind: 'crypt', name: 'V' + i, lib: 53, crypt: 11 - i });
  const unc = () => A.state.zones.uncontrolled.map(id => A.state.cards.get(id));
  eq(unc().length, 4);
  unc().forEach((c, i) => { eq(c.x, spots[i].x, 'card ' + i + ' x'); eq(c.y, spots[i].y, 'card ' + i + ' y'); eq(c.faceDown, true, 'face down'); });
  eq(A.state.cryptDrawHistory.length, 4, 'they are draws -- Undo last draw takes them back, as after a hand-made setup');
  eq(sent.filter(m => m.t === 'log' && /Drew/.test(m.html)).length, 0, 'no per-card line: five players would open with twenty of them');
  A.MP_HANDLERS.drew({ zone: 'uncontrolled', kind: 'crypt', name: 'V4', lib: 53, crypt: 7 });
  const fifth = unc()[4]; assert(!spots.some(sp => sp.x === fifth.x && sp.y === fifth.y), 'the fifth card is not a setup card');
  eq(sent.filter(m => m.t === 'log' && /Drew <b>1 crypt card<\/b>/.test(m.html)).length, 1, 'and it logs like any draw');
  eq(sent.filter(m => m.t === 'drawCrypt').length, 4, 'the client asked exactly four times');
});
test('v2.6.146: no setup draws without the option or on a Structured table; v2.6.193: beside a bot they are drawn as at any table; a short crypt gives what it has; a fetched card is never mistaken for a setup card', () => {
  const run = (cfg, crypt) => { const A = loadClient(CLIENT), sent = [];
    A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) }; A.net.status = 'in'; A.net.you = 'Anna';
    A.net.roster = ROSTER146(4); Object.assign(A.net, cfg.net); if (cfg.bot) A.net.roster[2].bot = true;
    A.MP_HANDLERS.dealt({ deckName: 'D', hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], unc: cfg.unc || [], lib: 53, crypt });
    return { A, sent, draws: sent.filter(m => m.t === 'drawCrypt').length, line: (sent.find(m => m.t === 'log' && /New deal/.test(m.html)) || {}).html || '' }; };
  let r = run({ net: { boardMode: 'classic', tableSetup: false } }, 12);
  eq(r.draws, 0, 'option off: nothing asked'); assert(/draw crypt cards manually from the dock/.test(r.line), 'and the old deal line, word for word'); assert(/crypt: 12 remain/.test(r.line));
  r.A.MP_HANDLERS.drew({ zone: 'uncontrolled', kind: 'crypt', name: 'V', lib: 53, crypt: 11 });
  eq(r.sent.filter(m => m.t === 'log' && /Drew <b>1 crypt card<\/b>/.test(m.html)).length, 1, 'a hand-made draw logs as it always did');
  r = run({ net: { boardMode: 'structured', tableSetup: true }, unc: ['V1', 'V2', 'V3', 'V4'] }, 8);
  eq(r.draws, 0, 'Structured: the server dealt the four'); assert(/and 4 uncontrolled crypt cards/.test(r.line)); eq(r.A.state.zones.uncontrolled.length, 4);
  r = run({ net: { boardMode: 'classic', tableSetup: true }, bot: true }, 12);
  eq(r.draws, 4, 'a bot at the table changes nothing for the human beside it');
  r = run({ net: { boardMode: 'classic', tableSetup: true } }, 2);
  eq(r.draws, 2, 'a crypt of two gives two'); assert(/2 crypt cards were placed/.test(r.line)); assert(/crypt: 0 remain/.test(r.line));
  r = run({ net: { boardMode: 'classic', tableSetup: true } }, 12);
  r.A.MP_HANDLERS.drew({ zone: 'uncontrolled', kind: 'crypt', name: 'Fetched', took: true, pile: 'crypt', lib: 53, crypt: 11 });
  eq(r.A.net.setupSpots.length, 4, 'a card fetched by a search keeps out of the setup spots');
});
test('v2.6.146: offline, every seat of a Classic hotseat table with the option starts with four crypt cards face down beside ITS spot -- on every seat\'s own board and in what the others see; without the option none; a Structured table deals its four into the zone as before', () => {
  const start = (mode, opts, n) => { const A = loadClient(CLIENT); A.startHotseat(ROSTER146(n || 4).map(p => ({ name: p.name, deckText: DECK146 })), mode, opts); return A; };
  const uncOf = (A, seat) => (JSON.parse(A.net.hot.boards[seat]).cards || []).filter(c => c.zone === 'uncontrolled');
  let A = start('classic', { tableSetup: true });
  eq(A.net.tableSetup, true); eq(A.tableSetupOn(), true);
  for (let seat = 1; seat <= 4; seat++) {
    const g = A.l4SeatSpot(seat - 1, 4), spots = A.l4CryptSpots(g.x, g.y), u = uncOf(A, seat);
    eq(u.length, 4, 'seat ' + seat + ' has four (the first build dealt NONE: an else that belonged to the loop\'s inner if)');
    u.sort((p, q) => p.x - q.x);                                  // the saved board lists cards by id, not by the order they were laid out
    u.forEach((c, i) => { eq(c.x, spots[i].x, 'seat ' + seat + ' card ' + i + ' x'); eq(c.y, spots[i].y, 'seat ' + seat + ' card ' + i + ' y'); eq(c.faceDown, true); });
    eq(JSON.parse(A.net.hot.boards[seat]).cards.filter(c => c.zone === 'crypt').length, 8, 'and eight left in the crypt');
    eq(JSON.parse(A.net.hot.boards[seat]).cards.filter(c => c.zone === 'hand').length, 7);
  }
  const pub3 = A.net.boards[3].pub.cards.filter(c => c.zone === 'uncontrolled'), g3 = A.l4SeatSpot(2, 4);
  eq(JSON.stringify(pub3.map(c => [c.x, c.y]).sort((p, q) => p[0] - q[0])), JSON.stringify(A.l4CryptSpots(g3.x, g3.y).map(c => [c.x, c.y])), 'seat 3 as the others see it: four cards beside its globe');
  assert(pub3.every(c => c.faceDown === true), 'face down');
  A = start('classic', { tableSetup: false });
  eq(A.tableSetupOn(), false); eq(uncOf(A, 1).length, 0, 'option off: the hand-made setup, as before'); eq(uncOf(A, 2).length, 0);
  A = start('classic');                                           // the tutorials and every other caller pass no options
  eq(A.net.tableSetup, false, 'no options = off (the tutorials teach the hand-made setup)'); eq(uncOf(A, 1).length, 0);
  A = start('structured', { tableSetup: true });
  eq(A.net.tableSetup, false, 'the option is Classic-only'); eq(uncOf(A, 1).length, 4, 'a Structured table still deals four into the uncontrolled zone'); eq(uncOf(A, 3).length, 4);
  A.leaveHotseat(); eq(A.net.tableSetup, false, 'and nothing rides out of the table');
});
test('v2.6.146: the globes START at the seat spots with the option (and on the old ring without it); a globe the player moved keeps its place; a new deal lays the cards beside where the globe is NOW', () => {
  const A = loadClient(CLIENT);
  if (!A.renderL4Globes || !A.l4Globes) throw new Error('renderL4Globes / l4Globes not exposed (harness needs updating)');
  A.localTable = true; A.net.you = 'Johan'; A.net.roster = ROSTER146(5); A.net.boardMode = 'classic';
  A.net.tableSetup = false; A.renderL4Globes();
  eq(JSON.stringify([...A.l4Globes.values()].map(g => [g.x, g.y])), '[[470,58],[622,169],[564,347],[376,347],[318,169]]', 'without the option: the ring in the middle, exactly as before');
  A.l4Globes.clear(); A.net.tableSetup = true; A.renderL4Globes();
  eq(JSON.stringify([...A.l4Globes.values()].map(g => [g.x, g.y])), '[[26,25],[385,25],[933,25],[933,341],[26,341]]', 'with it: each seat at its spot');
  A.l4Globes.get(1).x = 500; A.l4Globes.get(1).y = 250; A.renderL4Globes();
  eq(JSON.stringify([A.l4Globes.get(1).x, A.l4Globes.get(1).y]), '[500,250]', 'a moved globe is not pulled back by a re-render');
  eq(JSON.stringify(A.l4SetupSpots(1)), JSON.stringify(A.l4CryptSpots(500, 250)), 'and the next deal\'s cards follow it');
  eq(JSON.stringify(A.l4SetupSpots(4)), JSON.stringify(A.l4CryptSpots(933, 341)), 'an untouched seat keeps its spot');
  A.net.roster[2].vacant = true; A.l4Globes.clear(); A.renderL4Globes();
  eq(JSON.stringify([A.l4Globes.get(4).x, A.l4Globes.get(4).y]), '[933,341]', 'an ousted seat moves nobody: a spot depends on the seat number and the table size only');
  eq(A.l4Globes.has(3), false, 'the vacant seat has no globe');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("if(!l4hintDone && !_setup){") > 0, 'no "drag your pool globe to your seat" hint when the globe already is there');
  assert(html.indexOf(`'<div class="l4gseat">\\u{1FA91}\\u00a0'+ordinal(glob.seat)+'</div>'`) > 0 && html.indexOf("sc.textContent='\\u{1FA91}\\u00a0'+ordinal(glob.seat);") > 0, 'v2.6.150: the chair and the ordinal sit in their own line UNDER the globe, written by the first build and the repaint alike; the name line holds the name alone');
  eq(/<div class="l4glabel">[^\n]*l4gseat/.test(html), false, 'and no longer inside the name line');
});
test('v2.6.146: the option on the wire -- joined and started set it, took keeps the room\'s board style when its message carries none (loadMatch on a server before srv-2.6.44), and a host whose server dropped the field is told', () => {
  const A = loadClient(CLIENT);
  const ring = () => { const r = (typeof A.errRing === 'function') ? A.errRing() : A.errRing; return (r || []).map(e => e.m).join('\n'); };
  A.MP_HANDLERS.joined({ room: 'R', token: 't', you: 'Anna', seat: 1, players: ROSTER146(2), boardMode: 'classic', tableSetup: true, lobby: true });
  eq(A.net.tableSetup, true, 'joined sets it'); eq(A.net.boardMode, 'classic');
  A.MP_HANDLERS.took({ seat: 1, lib: 0, crypt: 0, loaded: 'sv' });
  eq(A.net.boardMode, 'classic', 'a took without boardMode keeps the room\'s (it flipped the host of a Classic room to Structured)'); eq(A.net.tableSetup, true, 'and the option');
  A.MP_HANDLERS.took({ seat: 1, lib: 0, crypt: 0, boardMode: 'structured' });
  eq(A.net.boardMode, 'structured', 'a took that names one is obeyed');
  A.MP_HANDLERS.started({ players: ROSTER146(2), turn: 1, boardMode: 'classic', tableSetup: true });
  eq(A.net.tableSetup, true, 'started sets it');
  A.MP_HANDLERS.started({ players: ROSTER146(2), turn: 1, boardMode: 'classic' });
  eq(A.net.tableSetup, false, 'and clears it when the room has none');
  const B = loadClient(CLIENT), ringB = () => { const r = (typeof B.errRing === 'function') ? B.errRing() : B.errRing; return (r || []).map(e => e.m).join('\n'); };
  B.net._createSetup = true;
  B.MP_HANDLERS.joined({ room: 'R', token: 't', you: 'Anna', seat: 1, players: ROSTER146(1), boardMode: 'classic', lobby: true });   // an older server: the field is gone
  eq(B.net.tableSetup, false); eq(B.net._createSetup, false, 'asked once');
  assert(/does not know the suggested table setup yet/.test(ringB()), 'the host is told, instead of a silent table without it: ' + ringB().slice(-200));
  eq(B.net._setupMissed, true, 'and it is remembered for the deal');
  B.net.ws = { readyState: 1, send(){} }; B.net.status = 'in';
  B.MP_HANDLERS.dealt({ deckName: 'D', hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], unc: [], lib: 53, crypt: 12 });
  eq((ringB().match(/does not know the suggested table setup yet/g) || []).length, 2, 'said again after the deal line -- the deal clears the log, and the lobby covered the first one');
  eq(B.net._setupMissed, false, 'once');
  const C = loadClient(CLIENT), ringC = () => { const r = (typeof C.errRing === 'function') ? C.errRing() : C.errRing; return (r || []).map(e => e.m).join('\n'); };
  C.net.ws = { readyState: 1, send(){} }; C.net.status = 'in'; C.net.you = 'Anna'; C.net.roster = ROSTER146(3); C.net.roster[2].bot = true; C.net.boardMode = 'classic'; C.net.tableSetup = true;
  C.MP_HANDLERS.dealt({ deckName: 'D', hand: ['a', 'b', 'c', 'd', 'e', 'f', 'g'], unc: [], lib: 53, crypt: 12 });
  eq(/skipped at a table with bots/.test(ringC()), false, 'v2.6.193: a table with a bot has its setup, so there is nothing to excuse');
  assert(!/does not know the suggested table setup/.test(ring()), 'a server that took it says nothing');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("net._createSetup = ($('#mpBoard').value==='classic') && !!($('#mpSetup') && $('#mpSetup').checked);") > 0, 'create reads the box, for a Classic room only');
  assert(html.indexOf("tableSetup:net._createSetup||undefined,") > 0, 'and sends the field only when it is set -- an old server sees the create it always saw');
  assert(/<label class="mpcheck mpCreateOnly mpGs" id="mpSetupRow"><input type="checkbox" id="mpSetup" checked> Suggested table setup<\/label>/.test(html), 'Game settings carries the box, ticked, in Lite too (no mpFull)');
  assert(/<input type="checkbox" id="offSetup" checked> Suggested table setup<\/label>/.test(html), 'and Play offline');
  assert(html.indexOf("startHotseat(players, boardMode, { tableSetup: !!($('#offSetup') && $('#offSetup').checked), tableLayout:") > 0, 'which hands it to the table (v2.6.153: beside the Table layout)');
  assert(html.indexOf("tableSetup: B._tableSetup || undefined,") > 0, 'the hotseat bridge tells its bots what the server would');
  assert(html.indexOf("#mpSetupRow{grid-column:auto}") > 0, 'the row takes ONE cell of the dialog\'s two-column grid, its description the other (a bare .mpcheck spans both, and the description then pushed every later row out of step)');
  assert(/    helpers\.disabled=false;\n  \}\n  tableSetupSync\(\);/.test(html), 'the bot lock ends by asking what the box should look like (v2.6.193: a bot seat no longer greys it, the board style alone does)');
  assert(html.indexOf("['mpBoard','offBoard'].forEach(id=>{ const e=$('#'+id); if(e) e.addEventListener('change', tableSetupSync); });") > 0, 'both board-style selects grey their box');
});
test('v2.6.146: the pin button is the panel\'s own corner and the pinned edge is calm', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("#l2dockPin{ display:none; position:absolute; right:12px; bottom:calc(1.5% + (var(--ch) + 34px) * var(--dock-s) + 14px - 17px); z-index:4610;") > 0, 'top right corner, inside the 14px strip above the dock\'s boxes');
  eq((html.match(/height:calc\(1\.5% \+ \(var\(--ch\) \+ 34px\) \* var\(--dock-s\) \+ 14px\)/g) || []).length, 2, 'the same height formula the panel\'s two background rules use -- if they change, the button must follow');
  assert(/#board\.l2dockopen #z-pool\{[^}]*z-index:4600;/.test(html), 'the dock\'s boxes sit at 4600; the button at 4610 is above them and stays clickable');
  assert(html.indexOf("#l2dockbg.pinned{ box-shadow:0 -2px 8px rgba(232,201,106,.12), inset 0 1px 0 rgba(232,201,106,.42); }") > 0, 'a thin line and a faint light (it was a 16px glow at .45 and a 2px line at .6)');
  assert(html.indexOf("_pb.title=dockPinned?'Pinned':'Not pinned';") > 0, 'v2.6.147: the button says nothing itself -- the words (Pinned / Not pinned) are its tooltip');
  const A = loadClient(CLIENT); A.setDockPin(true); eq(A.dockPinned, true); A.setDockPin(false); eq(A.dockPinned, false);
});
test('v2.6.148: a spectator sends no board and no log line -- the refused push was logged, and the log line scheduled the next push', () => {
  const A = loadClient(CLIENT), sent = [];
  A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) }; A.net.status = 'in'; A.net.you = 'Titta'; A.net.roster = ROSTER146(2);
  A.net.spect = true;
  A.pushNow(); A.mpRelay('<b>x</b>'); A.MP_HANDLERS.err({ msg: 'Spectators can only chat.' });
  eq(sent.length, 0, 'nothing leaves a watching client: ' + JSON.stringify(sent));
  A.net.spect = false;
  A.pushNow(); A.mpRelay('<b>x</b>');
  eq(sent.map(m => m.t).join(), 'board,log', 'a player still pushes and relays');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("pushTimer=setTimeout(()=>{ if(inRoom() && !net.spect && net.ws") > 0, 'the debounced push checks again when it FIRES -- one scheduled before the client knew it was watching still went out');
  assert(/function schedulePush\(\)\{[\s\S]{0,400}\n  if\(net\.spect\) return;/.test(html), 'and schedulePush stops before arming the timer');
});
test('v2.6.148: arriving at a running game -- a watcher is "watching" only once the game runs, lands on the felt of a free board and on the turn-holder\'s seat of a Structured table; a player lands at home; the welcome layer stays off a watched table', () => {
  const A = loadClient(CLIENT);
  A.net.status = 'in'; A.net.you = 'Titta'; A.net.roster = ROSTER146(3); A.net.spect = true;
  A.net.lobby = true; eq(A.mpWatching(), false, 'not in the lobby');
  A.net.lobby = false; eq(A.mpWatching(), true);
  A.net.boardMode = 'classic'; eq(A.mpLandView(), 'l4', 'the shared felt');
  A.net.boardMode = 'structured'; A.net.turnSeat = 2; eq(A.mpLandView(), 2, 'the seat whose turn it is');
  A.net.turnSeat = null; eq(A.mpLandView(), 1, 'no turn known: the first seat');
  A.net.roster[0].out = true; eq(A.mpLandView(), 2, 'an ousted seat is passed over');
  A.net.roster[0].out = false; A.net.roster[0].vacant = true; A.net.turnSeat = 1; eq(A.mpLandView(), 2, 'and a vacant one');
  A.net.spect = false; A.net.you = 'Johan'; eq(A.mpLandView(), 'l2', 'a player: the home view'); eq(A.mpWatching(), false);
  A.net.status = 'off'; A.net.spect = true; eq(A.mpWatching(), false, 'not without a room');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("$('#empty').style.display = (state.cards.size || _watching) ? 'none' : 'grid';") > 0, 'the welcome layer');
  assert(html.indexOf("if(was!=='re') mpLandAtTable();") > 0, 'joined goes to the table -- but an automatic reconnect keeps the view the player had');
  assert(/if\(!net\.spect\) schedulePush\(\);\n    mpLandAtTable\(\);/.test(html), 'started takes a spectator along too');
  assert(html.indexOf("function goHome(){ camGo(mpWatching() ? mpLandView() : baseView());") > 0, 'Esc / Home lead a watcher to the same place (v2.6.180: through camGo, which pans only a seat move)');
  assert(html.indexOf("if(typeof v==='number' && net.view!=='l2') switchView(baseView());") > 0, 'a seat visit is entered through the home frame (from the start view it drew bare felt)');
  assert(html.indexOf("if(shownModal()==='mpModal') closeOverlay();") > 0, 'and the Join dialog closes');
});
test('v2.6.148: restoring from the table snapshot on a free-board table keeps every published position; a Structured table restores as before', () => {
  const A = loadClient(CLIENT);
  const pub = { bw: 1004, bh: 616, pool: 27, cards: [
    { id: 'a', name: 'V1', kind: 'crypt', zone: 'ready', x: 602, y: 150, faceDown: true },
    { id: 'b', name: 'V2', kind: 'crypt', zone: 'uncontrolled', x: 486, y: 29, faceDown: true },
    { id: 'c', name: 'V3', kind: 'crypt', zone: 'torpor', x: 700, y: 400 },
    { id: 'd', name: 'L1', kind: 'lib', zone: 'ash' } ] };
  A.net.status = 'in'; A.net.you = 'Johan'; A.net.roster = ROSTER146(2); A.net.boardMode = 'classic';
  A.restoreFromPub(pub);
  const by = n => [...A.state.cards.values()].find(c => c.name === n);
  eq(JSON.stringify([by('V1').x, by('V1').y]), '[602,150]', 'ready: as published (it was rescaled by the live board)');
  eq(JSON.stringify([by('V2').x, by('V2').y, by('V2').faceDown]), '[486,29,true]', 'uncontrolled keeps its place and its back (it fell to the centre row)');
  eq(JSON.stringify([by('V3').x, by('V3').y]), '[700,400]', 'torpor too');
  eq(A.state.pool, 27);
  const B = loadClient(CLIENT);
  B.net.status = 'in'; B.net.you = 'Johan'; B.net.roster = ROSTER146(2); B.net.boardMode = 'structured';
  B.restoreFromPub(pub);
  const u = [...B.state.cards.values()].find(c => c.name === 'V2');
  eq(JSON.stringify([u.x, u.y]), '[0,0]', 'Structured: zone-laid cards carry no position, as before');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("if(pc.zone==='ready' && !_fb){") > 0, 'the old scaling stays for the Structured layout only');
});
test('v2.6.148: a reload keeps the own pool globe -- joined reads its place from the server\'s copy of the board, and a new match forgets it', () => {
  const A = loadClient(CLIENT);
  A.net.ws = { readyState: 1, send(){} };
  const J = extra => Object.assign({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(5), boardMode: 'classic', tableSetup: true, lobby: false, srv: '2.6.44' }, extra);
  A.MP_HANDLERS.joined(J({ myPub: { cards: [], tokens: [{ type: 'edge', x: 1, y: 2 }, { type: 'pool', x: 520, y: 126 }] } }));
  eq(JSON.stringify(A.net._myGlobeAt), '{"x":520,"y":126}');
  A.l4Globes.clear(); A.renderL4Globes();
  eq(JSON.stringify([A.l4Globes.get(1).x, A.l4Globes.get(1).y]), '[520,126]', 'my globe: where the server last saw it');
  eq(JSON.stringify([A.l4Globes.get(2).x, A.l4Globes.get(2).y]), '[385,25]', 'the others: their seat spots until their boards arrive');
  A.MP_HANDLERS.joined(J({ myPub: { cards: [] } })); eq(A.net._myGlobeAt, null, 'no token, nothing remembered');
  A.MP_HANDLERS.joined(J({ spect: true, myPub: { cards: [], tokens: [{ type: 'pool', x: 5, y: 5 }] } })); eq(A.net._myGlobeAt, null, 'a spectator has no globe');
  A.net._myGlobeAt = { x: 1, y: 1 }; A.MP_HANDLERS.started({ players: ROSTER146(5), turn: 1, boardMode: 'classic', tableSetup: true });
  eq(A.net._myGlobeAt, null, 'a new match starts from the seats');
});
test('v2.6.148: the lobby message never carried the board style, so a rule about it had to read the ROOM\'s; v2.6.193: there is no such rule left -- Add bot is offered in a Classic room as in a Structured one', () => {
  const A = loadClient(CLIENT);
  A.net.lobby = true; A.net.isHost = true; A.conv.uiMode = 'full';
  A.net.lobbyData = { players: [{ name: 'a' }], seats: 1 };         // exactly what the server sends: seats, players, watchers
  A.net.boardMode = 'classic';
  eq(A.netBotWhy(), '', 'a Classic room offers the button');
  A.net.boardMode = 'structured';
  eq(A.netBotWhy(), '', 'a Structured room offers the button');
  const srv = require('fs').readFileSync(require('path').join(__dirname, 'elysium-server.js'), 'utf8');
  const ls = srv.slice(srv.indexOf('function lobbyState(room){'), srv.indexOf('function bcastLobby'));
  eq(/boardMode/.test(ls), false, 'the server\'s lobby message has no boardMode');
});
test('v2.6.147: the pin is the needle alone -- it lies while the panel is loose and stands when the panel is pinned, the tooltip says which, and the setter never rewrites the button', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const m = /<button type="button" id="l2dockPin" aria-pressed="false" aria-label="([^"]+)" title="Not pinned"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="[^"]+"\/><\/svg><\/button>/.exec(html);
  assert(m, 'an icon button: one SVG path and no text, the name in aria-label, the state in aria-pressed, "Not pinned" as the first tooltip');
  eq(m[1], 'Keep the panel open', 'the name says what the button does and never changes -- a toggle button\'s state is aria-pressed');
  eq(/id="l2dockPin"[^\n]*&#128204;/.test(html), false, 'the pushpin emoji is gone: its own tilt differs from font to font, and a turn has to start from a known angle');
  assert(html.indexOf('#l2dockPin svg{ width:12px; height:12px; fill:currentColor; transform:rotate(90deg);') > 0, 'lying on its side while the panel is loose');
  assert(html.indexOf('#l2dockPin.on svg{ transform:none; }') > 0, 'standing, point down, when the panel is pinned');
  assert(html.indexOf('@media (prefers-reduced-motion:reduce){ #l2dockPin svg{ transition:none } }') > 0, 'no turning animation for reduced motion');
  assert(/#l2dockPin\{[^}]*width:22px; height:16px; padding:0;/.test(html), 'a small chip -- no room kept for words');
  const A = loadClient(CLIENT);
  const cls = new Set(), attrs = {};
  const btn = { innerHTML: '<svg/>', textContent: '', title: 'Not pinned', classList: { toggle(c, on){ if(on) cls.add(c); else cls.delete(c); return !!on; } }, setAttribute(k, v){ attrs[k] = v; } };
  A.__doc._ids.l2dockPin = btn;
  try {
    A.setDockPin(true);
    eq(btn.title, 'Pinned'); eq(attrs['aria-pressed'], 'true'); eq(cls.has('on'), true, 'the class that stands the needle up');
    A.setDockPin(false);
    eq(btn.title, 'Not pinned'); eq(attrs['aria-pressed'], 'false'); eq(cls.has('on'), false, 'and lays it down again');
    eq(btn.innerHTML, '<svg/>', 'the icon is static markup -- the setter writes nothing into the button');
    eq(btn.textContent, '');
    A.setDockPin(true);
    A.__stubEl.classList._t.add('l2dockopen');
    try { A.setL2Dock(false); } finally { A.__stubEl.classList._t.delete('l2dockopen'); }
    eq(A.dockPinned, false); eq(btn.title, 'Not pinned', 'a close that executes releases the pin, and the tooltip follows through the same setter');
  } finally { delete A.__doc._ids.l2dockPin; }
});
/* ---------- v2.6.149: THE FACE DECIDES (Johan's 'kör' on K1-K6, and three faults found on the way) ---------- */
function l4mode149(A, on){ const T = A.__stubEl.classList._t; if (on) T.add('l4mode'); else T.delete('l4mode'); }
test('v2.6.149 (K1): on the free board a crypt card between ready and uncontrolled is where its FACE says -- a face-down card dragged stays uncontrolled, a vampire flipped up where it lies is in play; torpor, library cards, riders and the Structured board are left alone', () => {
  const A = loadClient(CLIENT);
  if (!A.freeFaceZone || !A.freeFaceSync || !A.freeFaceSyncAll || !A.unlockedMinions || !A.tap || !A.readyToCanon) throw new Error('freeFaceZone / freeFaceSync / freeFaceSyncAll / unlockedMinions / tap / readyToCanon not exposed (harness needs updating)');
  A.clearTable({});
  const L = A.l2pub; L.on = true; L.s = 1.2; L.ox = 40; L.oy = 30; L.bx = 0; L.by = 0;
  try {
    l4mode149(A, false);
    const s1 = A.makeCard('V1', 'crypt'); A.move(s1, 'ready', { x: 100, y: 100, faceDown: true });
    eq(s1.zone, 'ready', 'Structured: nothing changes -- a face-down card moved into ready is in ready, as before');
    l4mode149(A, true);
    eq(A.freeFaceZone({ kind: 'crypt', faceDown: true }, 'ready'), 'uncontrolled');
    eq(A.freeFaceZone({ kind: 'crypt', faceDown: false }, 'uncontrolled'), 'ready');
    eq(A.freeFaceZone({ kind: 'crypt', faceDown: false }, 'torpor'), 'torpor'); eq(A.freeFaceZone({ kind: 'crypt', faceDown: true }, 'torpor'), 'torpor', 'torpor is left alone: only To torpor / Leave torpor move a card in or out (K3)');
    eq(A.freeFaceZone({ kind: 'lib', faceDown: true }, 'ready'), 'ready', 'a library card played face down is still in ready');
    eq(A.freeFaceZone({ kind: 'crypt', faceDown: true, host: 'c9' }, 'ready'), 'ready', 'a card riding on another keeps the zone attach() gave it');
    // a drag of a face-down card -- what dropCard asks for: 'ready' at a DISPLAY point
    const v = A.makeCard('V2', 'crypt'); A.move(v, 'uncontrolled', { faceDown: true, x: 300, y: 200 });
    A.move(v, 'ready', { x: 520, y: 260, faceDown: true, disp: true });
    eq(v.zone, 'uncontrolled', 'free board: dragged face down, still uncontrolled (v2.6.148: ready -- MINION 1, the vampire count +1, blood on it no transfer)');
    assert(A.state.zones.uncontrolled.includes(v.id) && !A.state.zones.ready.includes(v.id), 'and the zone lists agree');
    const cc = A.readyToCanon(520, 260); approx(v.x, cc.x, 1e-9); approx(v.y, cc.y, 1e-9);
    // flipped up where it lies
    const x0 = v.x, y0 = v.y; v.faceDown = false;
    eq(A.freeFaceSync(v), true); eq(v.zone, 'ready', 'flipped up where it lies: in play (v2.6.148: still uncontrolled -- no clan, no Actions menu, +1 blood charged as a transfer)'); eq(v.x, x0); eq(v.y, y0);
    eq(A.unlockedMinions(), 1, 'counted as a minion -- and the face-down card left in ready while Structured is not (the belt)');
    v.faceDown = true; A.freeFaceSync(v); eq(v.zone, 'uncontrolled', 'flipped back down: uncontrolled again'); eq(A.unlockedMinions(), 0);
    // the double-click
    const w = A.makeCard('V3', 'crypt'); A.move(w, 'uncontrolled', { faceDown: true, x: 50, y: 60 });
    A.tap(w, {}); A.tap(w, {});
    eq(w.faceDown, false); eq(w.zone, 'ready', 'a double-click: face up AND in play');
    const u = A.makeCard('V4', 'crypt'); A.move(u, 'uncontrolled', { faceDown: false }); eq(u.zone, 'ready', 'a face-up card asked into uncontrolled is in play');
    l4mode149(A, false); const old = A.makeCard('V5', 'crypt'); A.move(old, 'ready', { faceDown: true }); l4mode149(A, true);
    eq(old.zone, 'ready'); A.freeFaceSyncAll(); eq(old.zone, 'uncontrolled', 'a board an older client saved is put right on entering the free board');
    const host = A.makeCard('V6', 'crypt'); A.move(host, 'ready', { x: 10, y: 10, faceDown: false });
    const rider = A.makeCard('V7', 'crypt'); A.move(rider, 'ready', { x: 12, y: 12, faceDown: false }); A.attach(rider, host); rider.faceDown = true; A.freeFaceSync(rider);
    eq(rider.zone, 'ready', 'a rider keeps the zone attach() gave it, face down or not');
    A.move(host, 'torpor', { keepChildren: false }); eq(rider.host, host.id, 'torpor keeps its riders');
    A.attach(host, A.makeCard('V8', 'crypt'));                    // the host is stacked elsewhere: its own riders are released
    eq(rider.host, null); eq(rider.zone, 'uncontrolled', 'a released face-down rider is an uncontrolled card (it stayed ready with no host -- the review\'s finding)');
  } finally { l4mode149(A, false); L.on = false; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  eq((html.match(/ensureImg\(c\); freeFaceSync\(c\);/g) || []).length, 5, 'every flip asks: the double-click, the card menu, the controller\'s ctrl flip, Flip face up selected, Flip selected');
  assert(html.indexOf("{ const fz=freeFaceZone(c, zone);") > 0, 'move() asks');
  assert(html.indexOf("freed.forEach(k=>freeFaceSync(k));") > 0 && html.indexOf("detachFromHost(c); c.x=c.tx+30; c.y=c.ty+10; freeFaceSync(c); layout();") > 0, 'released and detached riders ask');
});
test('v2.6.149 (K3, K2): torpor survives a drag on the free board, a dragged uncontrolled or torpored crypt card never attaches to what it lands on, and Leave torpor leaves the vampire where it lies', () => {
  const A = loadClient(CLIENT);
  if (!A.freeDragKeepsZone) throw new Error('freeDragKeepsZone not exposed (harness needs updating)');
  const L = A.l2pub; L.on = true; L.s = 1.5; L.ox = 20; L.oy = 10; L.bx = 0; L.by = 0;
  A.clearTable({});
  try {
    l4mode149(A, true);
    eq(A.freeDragKeepsZone({ kind: 'crypt', faceDown: false }, 'torpor'), true);
    eq(A.freeDragKeepsZone({ kind: 'crypt', faceDown: true }, 'uncontrolled'), true);
    eq(A.freeDragKeepsZone({ kind: 'crypt', faceDown: false }, 'ready'), false, 'a ready vampire may still be stacked on another card');
    eq(A.freeDragKeepsZone({ kind: 'lib', faceDown: false }, 'hand'), false, 'a card from the hand is still played onto a vampire');
    const t = A.makeCard('T1', 'crypt'); A.move(t, 'ready', { x: 100, y: 100, faceDown: false });
    const at0 = { x: t.x, y: t.y }; A.move(t, 'torpor'); eq(t.zone, 'torpor'); eq(t.x, at0.x, 'To torpor: where it lies on the free board'); eq(t.y, at0.y);
    A.move(t, 'torpor', { x: 400, y: 300, faceDown: false, disp: true });   // what dropCard now asks for a torpored card on the free board
    eq(t.zone, 'torpor', 'dragged: still in torpor (v2.6.148: ready, "→ the ready region.")');
    const cc = A.readyToCanon(400, 300); approx(t.x, cc.x, 1e-9); approx(t.y, cc.y, 1e-9);
    const at = { x: t.x, y: t.y }; A.move(t, 'ready'); eq(t.zone, 'ready'); eq(t.x, at.x, 'Leave torpor (the menu\'s move on the free board): where it lies'); eq(t.y, at.y);
    l4mode149(A, false);
    eq(A.freeDragKeepsZone({ kind: 'crypt', faceDown: false }, 'torpor'), false, 'Structured: a drag out of the torpor box is leaving torpor, as before');
  } finally { l4mode149(A, false); L.on = false; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("const target=keepZone ? null : attachTargetAt(cx,cy,c);") > 0, 'the single drop asks before it attaches');
  assert(html.indexOf("const dz = (l4on() && from==='torpor') ? 'torpor' : 'ready';") > 0 && html.indexOf("move(c,dz,{x:X,y:Y,faceDown:fd,keepChildren:c.attached.length>0,disp:true});") > 0, 'the single drop keeps torpor on the free board');
  assert(html.indexOf("const dz = (l4on() && m.c.zone==='torpor') ? 'torpor' : 'ready';") > 0 && html.indexOf("move(m.c,dz,{x:X,y:Y,faceDown:fd,keepHost:true,disp:true});") > 0, 'and so does the group drop');
  assert(html.indexOf("fn:()=>{ if(l4on()) move(c,'ready'); else { const r=zoneRect('ready'); move(c,'ready',{x:r.x+24,y:r.y+24}); } log(cardRefCap(c)+' left torpor.'); }") > 0, 'K2: the menu item -- zoneRect(\'ready\') is the whole felt there, so the vampire landed in its top-left corner');
  assert(html.indexOf("#board.l4mode .card.torp::after{content:'TORPOR';") > 0, 'K3: the mark');
  assert(html.indexOf("c.el.classList.toggle('torp', _l4 && c.zone==='torpor');") > 0, 'own cards carry it (one pass in layout)');
  assert(html.indexOf("((ctx && c.zone==='torpor' && l4on())?' torp':'')") > 0, 'and every other seat\'s cards (addRCard)');
});
test('v2.6.149 (K4 + found on the way): the felt\'s Round/Turn label follows the counter, and the counter survives a reconnect -- kept on an automatic reconnect, taken from the boards after a reload until the next turn', () => {
  const A = loadClient(CLIENT);
  if (!A.tnAdopt || !A.turnLabel) throw new Error('tnAdopt / turnLabel not exposed (harness needs updating)');
  A.net.ws = { readyState: 1, send(){} };
  const J = extra => Object.assign({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(2), boardMode: 'classic', lobby: false, srv: '2.6.44', myPub: { cards: [] } }, extra);
  const PB = (tn, rn) => ({ cards: [], counts: { hand: 7, library: 40, crypt: 8 }, pool: 30, tn, rn });   // a pub as clients send it
  A.MP_HANDLERS.joined(J({}));
  eq(A.net.turnNo, 0); eq(A.net.tnSync, true, 'a running game: the count comes from the boards');
  A.MP_HANDLERS.board({ seat: 2, who: 'Anna', pub: PB(5, 3) });
  eq(A.net.turnNo, 5); eq(A.net.roundNo, 3, 'a reload: the table\'s count, from another seat\'s board'); eq(A.turnLabel(), 'Round 3 · Turn 5');
  A.MP_HANDLERS.board({ seat: 2, who: 'Anna', pub: PB(4, 2) }); eq(A.net.turnNo, 5, 'never down');
  A.MP_HANDLERS.turn({ seat: 2, who: 'Anna' });
  eq(A.net.turnNo, 6); eq(A.net.tnSync, false, 'the next turn closes the window -- the count is the client\'s own again');
  A.MP_HANDLERS.board({ seat: 2, who: 'Anna', pub: PB(40, 20) }); eq(A.net.turnNo, 6, 'outside the window a board does not move it');
  A.net.status = 're'; A.MP_HANDLERS.joined(J({}));
  eq(A.net.turnNo, 6, 'an automatic reconnect keeps the count (v2.6.148 zeroed it: "▶ Round 1 · Turn 1" and the opening transfer ramp again)'); eq(A.net.roundNo, 3);
  A.MP_HANDLERS.board({ seat: 2, who: 'Anna', pub: PB(8, 4) }); eq(A.net.turnNo, 8, '...and catches up with turns it missed while away');
  A.net.status = 'off'; A.MP_HANDLERS.joined(J({ myPub: { cards: [], tn: 11, rn: 6 } })); eq(A.net.turnNo, 11, 'a reload with nobody else answering: my own board, as the server kept it');
  A.MP_HANDLERS.joined(J({ lobby: true })); eq(A.net.tnSync, false, 'the lobby: nothing to take');
  A.net.turnNo = 9; A.net.roundNo = 5; A.net.status = 're'; A.net.room = 'old';
  A.MP_HANDLERS.joined(J({ room: 'new' })); eq(A.net.turnNo, 0, 'still retrying a lost server and joining ANOTHER room by hand: the old count does not ride in (the review\'s finding)');
  A.net.turnNo = 3; A.net.roundNo = 2;
  A.MP_HANDLERS.took({ seat: 2, token: 't2', pub: { cards: [], tn: 12, rn: 6 }, loaded: 'sv' });
  eq(A.net.turnNo, 12); eq(A.net.roundNo, 6, 'a loaded match: its own count, from the board handed back');
  A.net.turnNo = 20; A.net.roundNo = 9; A.MP_HANDLERS.took({ seat: 2, token: 't2', pub: { cards: [], tn: 12, rn: 6 }, loaded: 'sv' }); eq(A.net.turnNo, 12, 'whatever this client counted before');
  A.net.turnNo = 2; A.net.roundNo = 1; A.MP_HANDLERS.took({ seat: 3, token: 't3', pub: { cards: [], tn: 15, rn: 8 } }); eq(A.net.turnNo, 15, 'a seat taken over: the seat\'s count'); eq(A.net.tnSync, true, 'and the window is open until the next turn');
  eq(A.tnAdopt({ tn: 40 }), false, 'a turn without its round is not taken (it would reset the round)'); eq(A.net.turnNo, 15);
  A.net.status = 'in'; A.net.turnNo = 7; A.net.roundNo = 4;
  const pub = A.buildPub(); eq(pub.tn, 7); eq(pub.rn, 4, 'every pub carries the count online');
  A.net.status = 'off'; eq(A.buildPub().tn, undefined, 'and not offline');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const atc = html.slice(html.indexOf('function advanceTurnCounter('), html.indexOf('function tnAdopt('));
  assert(atc.indexOf('updateL3Timer();') > 0, 'advanceTurnCounter writes the felt label (it was written only when the felt was rebuilt -- "Round 1 · Turn 1" all game)');
  assert(html.indexOf("if(late && !warned){ warned=true; toast('⏳ Five minutes left on the match clock'); }\n    updateL3Timer();") > 0, 'and the felt\'s centre clock ticks with the match clock');
  assert(html.indexOf("clearInterval(net.clockT); net.clockT=null;\n      updateL3Timer();") > 0 && html.indexOf("if(!net.matchEnd){ el.hidden=true; updateL3Timer(); return; }") > 0, '...to the end, and clears with it');
});
test('v2.6.149 (K5) / v2.6.193: no counter opens, holds or closes the Played tray -- a block, a vote and a combat stand on the Stage, and the tray is the player\'s own', () => {
  const A = loadClient(CLIENT);
  if (!A.pinPlayed || !A.closePlayed || !A.togglePlayed) throw new Error('pinPlayed / closePlayed / togglePlayed not exposed (harness needs updating)');
  const cls = new Set(); A.__doc._ids.playedOverlay = { classList: { add(c){ cls.add(c); }, remove(c){ cls.delete(c); }, contains(c){ return cls.has(c); }, toggle(c, on){ if (on) cls.add(c); else cls.delete(c); return !!on; } } };
  try {
    A.net.helperPolicy = { allowLocal: false, settings: { resBlock: true, resVote: true, resCombat: true } };   // the table's helpers on, as the host set them
    A.MP_HANDLERS.tally({ mode: 'vote', a: 1, b: 0 }); eq(A.playedPinned, false, 'someone opens a Vote: nothing opens on my screen'); eq(cls.has('show'), false);
    A.MP_HANDLERS.tally({ mode: null, a: 0, b: 0, res: 1 });
    A.pinPlayed(); A.MP_HANDLERS.tally({ mode: 'vote', a: 0, b: 0 }); A.MP_HANDLERS.tally({ mode: null, a: 0, b: 0 }); eq(A.playedPinned, true, 'a tray I pinned stays');
    A.closePlayed(); A.avr.mode = 'combat'; A.avrRender(); eq(A.playedPinned, false, 'a combat opens no tray either'); A.avr.mode = null; A.avrRender();
  } finally { delete A.__doc._ids.playedOverlay; A.net.helperPolicy = null; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/let playedPinned=false, playedShowT=null, playedHideT=null;[^\n]*\nlet avr=avrFresh\(null\)/.test(html), 'the tray\'s state is declared beside avr: avrRender runs during start-up (declared where playedPinned was, the page died in the TDZ -- twice)');
  assert(!/playedAutoPin|pinPlayedAuto|id="avrDuel"|avrDuelRender/.test(html), 'the old panel is gone, not hidden: the duel view, its rail and the tray that opened by itself');
  eq(API.L4_SEAT.topY, undefined, 'v2.6.150: the top row is back at the top edge');
  assert(html.indexOf("const gy=top ? T.y+L4_SEAT.m+(tableLarge()?L4_SEAT.largeTop:0) : (tableLarge()?L4_SEAT.largeBottom:L4_SEAT.lowBottom)-G.ch-G.dy;") > 0, "the seat formula (v2.6.153: the room's Table layout moves both rows)");
});
test('v2.6.149 (K6): a roster change no longer empties the felt of the other seats\' cards, and a seat that dropped off says so on its globe', () => {
  const A = loadClient(CLIENT);
  A.net.ws = { readyState: 1, send(){} };
  const P = on => [{ seat: 1, name: 'Johan', online: true }, { seat: 2, name: 'Anna', online: on }];
  A.MP_HANDLERS.joined({ room: 'r', token: 't', you: 'Johan', seat: 1, players: P(false), boardMode: 'classic', lobby: false, srv: '2.6.44', myPub: { cards: [] } });
  A.l4Globes.clear(); A.renderL4Globes();
  eq(A.l4Globes.get(2).off, true, 'Anna is offline: her globe says so'); eq(A.l4Globes.get(1).off, false, 'never my own');
  A.net.roster = P(true); A.renderL4Globes(); eq(A.l4Globes.get(2).off, false, 'back online');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const rg = html.slice(html.indexOf('function renderL4Globes(){'), html.indexOf('function bindL4GlobeDrag('));
  assert(rg.indexOf('clearL4Globes();') > 0 && rg.lastIndexOf('if(l4on()) updateL4Opponents();') > rg.indexOf('clearL4Globes();'), 'clearL4Globes takes #l4oppWrap with it -- the other seats are drawn again at the end (v2.6.148: gone until the next board, or your own card move)');
  assert(html.indexOf('.l4globe.l4goff::after{ content:\'offline\';') > 0, 'the mark');
  const cl = html.slice(html.indexOf('function clearL4Globes(){'), html.indexOf('function renderL4OppCards(){'));
  eq(/l4oppWrap'\); if\(ow\) ow\.remove\(\)/.test(cl), false, 'and clearL4Globes no longer tears the layer down (every renderL4 -- a resize too -- rebuilt it from scratch)');
});
test('v2.6.149 (found on the way): another seat\'s attached cards ride on their host in every view -- torpor included -- and a card listed in a host\'s attached list without a host of its own (the released bot\'s equipment) is never drawn on its own', () => {
  if (!API.pubRiders) throw new Error('pubRiders not exposed (harness needs updating)');
  const R = API.pubRiders([
    { id: 'v1', kind: 'crypt', zone: 'ready', attached: ['e1', 'k1'] },
    { id: 'e1', kind: 'lib', zone: 'ready' },                            // the bot's equipment: in the list, no host
    { id: 'k1', kind: 'lib', zone: 'ready', host: 'v1' },
    { id: 'v2', kind: 'crypt', zone: 'torpor', attached: ['k2'] },
    { id: 'k2', kind: 'lib', zone: 'ready', host: 'v2' },
    { id: 'a1', kind: 'lib', zone: 'ready' }, { id: 'x1', kind: 'lib', zone: 'ash', attached: ['z9'] } ]);
  eq([...R].sort().join(), 'e1,k1,k2', 'riders: by host, or by a host\'s list; an ash card has no riders');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const l4 = html.slice(html.indexOf('function renderL4OppCards(){'), html.indexOf('function createL4Globe('));
  assert(l4.indexOf("cards.filter(c=>(c.zone==='torpor'||c.zone==='uncontrolled')&&!riders.has(c.id)).forEach(drawStack);") > 0, 'the free board: torpor and uncontrolled hosts carry their cards (v2.6.148: a torpored vampire\'s equipment vanished from every other screen)');
  assert(l4.indexOf("cards.filter(c=>c.zone==='ready'&&!riders.has(c.id)).forEach(drawStack);") > 0, 'and no rider is drawn on its own (the bot\'s equipment went to its corner)');
  const bm = html.slice(html.indexOf('function buildMat('), html.indexOf('function l3geom('));
  assert(bm.indexOf("const riders=pubRiders(cards);") > 0 && bm.indexOf("hx+CX*s*(k+1), hy-CY*s*(k+1)") > 0, 'the Structured mats: the same');
  const rf = html.slice(html.indexOf('function renderFull(host, seat){'), html.indexOf('function buildMat('));
  assert(rf.indexOf("const riders=pubRiders(cards);") > 0 && rf.indexOf("hx+CX*(k+1), hy-CY*(k+1)") > 0, 'and the single-board inspector');
  eq((html.match(/if\(kc && COUNTER_ZONES\.includes\(kc\.zone\)\) addRCard\(/g) || []).length, 5, 'every kids loop skips an id left in `attached` for a card in the ash heap or burned');
  const A = loadClient(CLIENT); A.net.status = 'in'; A.net.you = 'Johan'; A.net.roster = ROSTER146(2); A.net.boardMode = 'structured';
  A.restoreFromPub({ pool: 30, cards: [ { id: 'v', name: 'V1', kind: 'crypt', zone: 'torpor', attached: ['k'] }, { id: 'k', name: 'Card 1', kind: 'lib', zone: 'ready', host: 'v' } ] });
  const v = [...A.state.cards.values()].find(c => c.name === 'V1'), k = [...A.state.cards.values()].find(c => c.name === 'Card 1');
  eq(k.host, v.id, 'a snapshot restore puts a torpored vampire\'s equipment back ON it (it came back loose)');
});
test('v2.6.149: a snapshot restore and a card played onto my board get their face WITH the move, so the free board\'s face rule sees it; a parked crypt card is "on the table" there', () => {
  const A = loadClient(CLIENT);
  if (!A.parkWhere) throw new Error('parkWhere not exposed (harness needs updating)');
  A.net.status = 'in'; A.net.you = 'Johan'; A.net.roster = ROSTER146(2); A.net.boardMode = 'classic';
  l4mode149(A, true);
  try {
    A.restoreFromPub({ pool: 30, cards: [
      { id: 'a', name: 'V1', kind: 'crypt', zone: 'ready', x: 100, y: 100 },
      { id: 'b', name: 'V2', kind: 'crypt', zone: 'ready', x: 200, y: 100, faceDown: true },
      { id: 'c', name: 'V3', kind: 'crypt', zone: 'uncontrolled', x: 300, y: 100 },
      { id: 'd', name: 'V4', kind: 'crypt', zone: 'uncontrolled', x: 400, y: 100, faceDown: true } ] });
    const z = n => { const c = [...A.state.cards.values()].find(k => k.name === n); return c.zone + '/' + (c.faceDown ? 'down' : 'up') + '@' + c.x + ',' + c.y; };
    eq(z('V1'), 'ready/up@100,100', 'a face-up vampire stays in play (made face down, it would have been filed uncontrolled)');
    eq(z('V2'), 'uncontrolled/down@200,100', 'an older client\'s dragged face-down card is put right');
    eq(z('V3'), 'ready/up@300,100', 'and so is a vampire it flipped where it lay');
    eq(z('V4'), 'uncontrolled/down@400,100');
    eq(A.parkWhere('crypt'), 'on the table'); eq(A.parkWhere('lib'), 'in the ready region');
  } finally { l4mode149(A, false); }
  eq(A.parkWhere('crypt'), 'in the ready region', 'Structured: unchanged');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("move(c,'ready',{ faceDown:!!m.faceDown });") > 0 && html.indexOf("    c.faceDown=!!m.faceDown;\n    const hostC=") < 0, 'given: the face goes in with the move');
  eq((html.match(/face down '\+parkWhere\(/g) || []).length, 5, 'the crypt park lines ask: two prompts, the offline menu, the offline drag, the online reveal');
});
/* ---------- v2.6.151: THE EDGE ON THE GLOBE, ORDINALS EVERYWHERE ---------- */
test('v2.6.151: a seat that holds the Edge shows it on its pool globe unless it has an Edge token on the felt; the seat chips in the Table panel, a seat visit and the own pool name say 1st, 2nd ... like the globes; the help pages mention the suggested table setup', () => {
  const A = loadClient(CLIENT);
  if (!A.l4GlobeEdges) throw new Error('l4GlobeEdges not exposed (harness needs updating)');
  A.net.ws = { readyState: 1, send(){} };
  A.MP_HANDLERS.joined({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(3), boardMode: 'classic', lobby: false, srv: '2.6.45', myPub: { cards: [] } });
  const on = new Map();
  A.l4Globes.clear(); A.renderL4Globes();
  A.l4Globes.forEach(g => { g.el = { classList: { toggle(c, v){ if (c === 'l4gedgeon') on.set(g.seat, !!v); return !!v; }, add(){}, remove(){}, contains(){ return false; } }, querySelector(){ return null; }, querySelectorAll(){ return []; }, style: {} }; });   // the stub element swallows writes; a tiny real one records the class
  A.net.boards[2] = { who: 'Anna', pub: { cards: [], edge: true } };
  A.net.boards[3] = { who: 'Erik', pub: { cards: [], edge: true, tokens: [{ type: 'edge', x: 1, y: 1 }] } };
  A.state.edge = false; A.l4GlobeEdges();
  eq(on.get(2), true, 'Anna holds the Edge and has no token on the felt: her globe says EDGE (a bot publishes exactly this)');
  eq(on.get(3), false, 'Erik has an Edge token out: the token says it, not the globe');
  eq(on.get(1), false, 'I do not hold it');
  A.state.edge = true; A.conv.edgeToken = false; A.l4GlobeEdges(); eq(on.get(1), true, 'I hold it with the token setting off: my globe says so');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("l4GlobeEdges();                                                   // v2.6.151\n  renderL4OppCards();") > 0, 'every board update refreshes the marks');
  assert(html.indexOf("if(typeof l4Globes!=='undefined' && l4Globes.size) l4GlobeEdges();   // v2.6.151: my own globe's Edge mark") > 0, 'and so does taking or releasing the Edge');
  assert(html.indexOf(`+_clanImg+l4EdgeMarkHTML()+`) > 0 && html.indexOf(`<div class="l4gedge" title="Holds the Edge">`) > 0, 'the mark is in the globe (v2.6.181: the Edge icon, not the word EDGE)');
  assert(html.indexOf(">🪑'+ordinal(o.seat)+'</span>'") > 0, 'the Table panel chip');
  assert(html.indexOf("font-size:16.5px\">'+ordinal(seat)+'</span>'") > 0, 'the seat visit header');
  assert(html.indexOf("ps.textContent=sx ? '🪑'+ordinal(sx) : '';") > 0, 'the own pool name');
  const help = require('fs').readFileSync(require('path').join(__dirname, 'help-local-server.html'), 'utf8'), start = require('fs').readFileSync(require('path').join(__dirname, 'START-HERE.html'), 'utf8');
  assert(help.indexOf('Suggested table setup') > 0 && start.indexOf('Suggested table setup') > 0, 'Help -> Local server and START-HERE mention the option');
});
/* ---------- v2.6.158: what the play-test found (one human, two bots, a full game; client/playtest/) ---------- */
testA('v2.6.158 (the play-test) the default combatant: a blocker from an earlier turn, a failed block, or a combat between two OTHER seats never pulls my minion in; my own block that held still does', async () => {
  const mk = turnSeat => { const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
    A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = turnSeat;
    A.clearTable({}); const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
    let shown = null; A.showMenu = items => { shown = items; };
    const block = () => { A.cardMenu(v, 0, 0); shown.find(x => x && x.label === 'Actions').sub.find(x => x.label === 'Block').fn(); };
    return { A, T, v, block, done: () => { A.localTable = false; T.HB.reset([]); } }; };
  let k = mk(2); k.block(); k.T.from(2, { t: 'tally', mode: null });
  k.A.net.turnSeat = 3; k.A.tallyStaleClose('turn', false);
  k.T.from(3, { t: 'tally', mode: 'combat', duelCid: 'x3', duelName: 'Ryan' });
  eq(k.A.avr.mode, 'combat'); eq(k.A.avr.duel[1], undefined, 'a blocker from an earlier turn stays out (it joined three bot fights in the play-test)'); k.done();
  k = mk(2); k.block();
  k.T.from(3, { t: 'tally', mode: 'combat', duelCid: 'x3', duelName: 'Ryan' });
  eq(k.A.avr.duel[1], undefined, 'B3 already faces the acting seat B2: a combat between two others is not mine'); k.done();
  k = mk(2); k.block(); k.T.from(2, { t: 'tally', mode: 'block', a: 3, b: 1 }); k.T.from(2, { t: 'tally', mode: null });
  k.T.from(2, { t: 'tally', mode: 'combat', duelCid: 'x2', duelName: 'Lauren' });
  eq(k.A.avr.duel[1], undefined, 'my block failed (stealth 3 vs intercept 1): no combat of mine'); k.done();
  k = mk(2); k.block(); k.T.from(2, { t: 'tally', mode: 'block', a: 1, b: 1 });
  k.T.from(2, { t: 'tally', mode: 'combat', duelCid: 'x2', duelName: 'Lauren' });
  eq(k.A.avr.duel[1] && k.A.avr.duel[1].cid, k.v.id, 'my block held: Lisa joins by default, straight from the Block counter'); k.done();
  k = mk(2); k.block(); k.T.from(2, { t: 'tally', mode: 'block', a: 1, b: 2 }); k.T.from(2, { t: 'tally', mode: null });
  k.T.from(2, { t: 'tally', mode: 'combat', duelCid: 'x2', duelName: 'Lauren' });
  eq(k.A.avr.duel[1] && k.A.avr.duel[1].cid, k.v.id, '...and when the counter was cleared before the combat opened (a human resolving it)'); 
  k.T.from(2, { t: 'tally', mode: null, res: 1 });
  k.T.from(2, { t: 'tally', mode: 'combat', duelCid: 'x2', duelName: 'Lauren' });
  eq(k.A.avr.duel[1], undefined, 'that combat ended: the next one in the same turn starts without me'); k.done();
});
test('v2.6.158 (the play-test) an image whose fallback cannot load either gets ONE fallback, not a loop: imgFallbackOnce, and the card-event clone through it', () => {
  const A = loadClient(CLIENT);
  const fake = () => { const img = { sets: [], h: [], pending: 0, classList: { add(){}, remove(){}, toggle(){} }, addEventListener(t, f){ if (t === 'error') this.h.push(f); } };
    let src = ''; Object.defineProperty(img, 'src', { get(){ return src; }, set(v){ src = v; img.sets.push(v); img.pending++; } }); return img; };
  const pump = img => { let n = 0; while (img.pending && n < 200){ img.pending--; n++; img.h.forEach(f => f()); } return n; };   // every load fails: one error event per src set
  const i1 = fake(); i1.src = 'face.jpg'; A.imgFallbackOnce(i1, 'back.jpg'); pump(i1);
  eq(i1.sets.join(' '), 'face.jpg back.jpg', 'the face fails, the back is tried once, and its failure ends it');
  const made = [], doc = A.__doc, orig = doc.createElement;
  doc.createElement = t => { if (t === 'img'){ const f = fake(); made.push(f); return f; } return orig(t); };
  try { const c = A.makeCard('Govern the Unaligned', 'lib'); c.faceDown = true; A.cardFx(c, 'play', { remote: true, who: 'Anna', seat: 2 }); }
  finally { doc.createElement = orig; }
  assert(made.length >= 1, 'the clone made its image');
  const n = made.map(m => { pump(m); return m.sets.length; });
  assert(n.every(x => x <= 2), 'at most the start and one fallback per image, got ' + n.join(',') + ' (v2.6.157: 201, the cap of this pump)');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  eq((html.match(/addEventListener\('error',\(\)=>\{ *[a-z0-9]+\.src=/g) || []).length, 0, 'no handler in the client sets a src on every error any more');
});
testA('v2.6.158 (the play-test) a master played ON a vampire uses up the master action: Play on X passes the master gate, and so does a drop onto the vampire', async () => {
  const A = loadClient(CLIENT); A.conv.tournament = false; A.net.helperPolicy = null;
  A.clearTable({}); const v = A.makeCard('Ashley', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
  const doll = A.makeCard('Blood Doll', 'lib'); A.move(doll, 'hand');
  A.state.phase = 1; A.state.phaseUsed.master = 0;
  A.selectOnly(v); eq(A.activeAnchor() && A.activeAnchor().id, v.id, 'Ashley is the anchor');
  await A.playOnActive(doll, false);
  eq(doll.host, v.id, 'played on Ashley');
  eq(A.state.phaseUsed.master, 1, 'Play on Ashley used up the master action (v2.6.157: 0, and the phase bar went on offering one)');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/if\(target\)\{\s*if\(from==='hand'\)\{ if\(!\(await playCard\(c, \{ on:target, x:X, y:Y \}\)\)\) layout\(\); return; \}/.test(html), 'the drop onto a vampire takes the same one way (v2.6.194), and so the same gate');
});
testA('v2.6.158 (the play-test) the level chooser follows the vampire playing the card: an anchored obf-only vampire is offered inferior first though another ready vampire has OBF; with no anchor the old rule (any ready vampire) holds', async () => {
  const A = loadClient(CLIENT); A.conv.tournament = false; A.net.helperPolicy = null;
  A.processCardData([
    { id: 1, name: 'Ashley', _name: 'Ashley', printed_name: 'Ashley', types: ['Vampire'], card_text: 'Camarilla.', capacity: 3, disciplines: ['dom', 'obf'], clans: ['Malkavian'] },
    { id: 2, name: 'Dr. Stephen Norton', _name: 'Dr. Stephen Norton', printed_name: 'Dr. Stephen Norton', types: ['Vampire'], card_text: 'Camarilla.', capacity: 4, disciplines: ['aus', 'OBF'], clans: ['Malkavian'] },
    { id: 3, name: 'Lost in Crowds', _name: 'Lost in Crowds', printed_name: 'Lost in Crowds', types: ['Action Modifier'], card_text: '[obf] +1 stealth.\n[OBF] As above, but for +2 stealth.', disciplines: ['obf'] }
  ], 'fixture');
  A.clearTable({});
  const ash = A.makeCard('Ashley', 'crypt'); A.move(ash, 'ready', { x: 100, y: 60, faceDown: false });
  const nor = A.makeCard('Dr. Stephen Norton', 'crypt'); A.move(nor, 'ready', { x: 200, y: 60, faceDown: false });
  const lic = A.makeCard('Lost in Crowds', 'lib'); A.move(lic, 'hand');
  /* v2.6.194: the chooser is the play sheet. A vampire that can use one level is not asked; one that can use both is, the superior first */
  const at = v => A.PLAY.levels(A.PLAY.face('Lost in Crowds'), 'modifier', A.PLAY.minion(v), A.PLAY.now()).map(m => m.at.join('')).join('|');
  eq(at(ash), 'obf', 'Ashley can only play it inferior (the play-test logged [OBF] for her)'); eq(at(nor), 'obf|OBF', 'Norton both');
  let asked = []; A.PLAY.sheet = o => { asked.push(o); const p = o.rows[0].opts.find(x => x.pri); return Promise.resolve(p ? p.v : null); };
  A.state.phase = 2; A.selectOnly(ash); await A.playFromHand(lic, false); eq(asked.length, 0, 'one level: no question'); eq(lic._modeTxt, '[obf]');
  A.move(lic, 'hand'); A.selectOnly(nor); await A.playFromHand(lic, false); eq(asked.length, 1); eq(asked[0].rows.length, 1, 'only the one who is selected'); eq(asked[0].rows[0].opts.map(x => x.label).join('|'), 'Superior [OBF]|Inferior [obf]', 'Norton plays it: superior first'); eq(lic._modeTxt, '[OBF]');
  A.move(lic, 'hand'); A.state.selected.clear(); A.state.anchor = null; await A.playFromHand(lic, false); eq(asked.length, 2); eq(asked[1].rows.map(r => r.name).join('|'), 'Ashley|Dr. Stephen Norton', 'nobody selected: who plays it?');
});
test('v2.6.158 a v5 crypt card keeps its disciplines with their case (the level chooser reads them; the v5 parser had only the joined string)', () => {
  const A = loadClient(CLIENT); A.processCardData([V5_LIB, V5_CRYPT, V3_CARD], 'test-fixture');   // a fresh client: later tests reload the shared API's database
  const g = A.cardInfo.get(A.norm('Gratiano'));
  assert(g && Array.isArray(g.disciplines), 'v5 crypt meta has a disciplines array');
  eq(g.disciplines.join(' '), 'obf pot DOM OBT', 'case kept: UPPER = superior');
  eq(A.cardInfo.get(A.norm('Test Elder')).disciplines.join(' '), 'obf oblivion DOM', 'v3 unchanged');
});
/* ---------- v2.6.159: the bot project's 15-16 Oct handoffs (bot v0.6.199-201) -- the bridge relays, the Debug bot's hand, the Reduce row ---------- */
function captureLog(A){   // what log() wrote -- private lines included (they reach neither curLines nor the error ring): a #log list and plain <li> objects
  const doc = A.__doc, lines = [], origCE = doc.createElement;
  doc._ids['log'] = { children: [], prepend(li){ lines.push(String(li.innerHTML)); this.children.unshift(li); }, get lastChild(){ const c = this.children; return { remove(){ c.pop(); } }; } };
  doc.createElement = t => (t === 'li' ? { innerHTML: '', cloneNode(){ return this; } } : origCE(t));
  const strip = s => String(s).replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');   // v2.6.163: decode like textContent -- escapeHtml escapes quotes now, and a real bot's random hand holding Wake with Evening's Freshness failed the Revelations check about one run in three
  return { lines, text: () => lines.map(strip), restore(){ delete doc._ids['log']; doc.createElement = origCE; } };
}
test('v2.6.159 the Edge at a hotseat: a bot\'s edgeTake reaches the human (a stored human\'s board and every mat too) and the other bots in the server\'s shape; the human\'s take reaches every bot, a hand-off to a bot is its edgePass (bot v0.6.200, play-test point 20: two Edge holders)', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['Anna'], ['B4', true]]);
  A.net.hot.boards[3] = JSON.stringify({ pool: 30, cards: [], zones: {}, edge: true, edgeTok: { x: 5, y: 6 } });   // a stored human who held it
  A.net.boards[3] = { who: 'Anna', pub: { edge: true, tokens: [{ type: 'edge', x: 5, y: 6 }], cards: [], pool: 30, counts: { hand: 7, library: 40, crypt: 8 } } };
  A.state.edge = true;                                                                                           // ...and the active human too
  T.from(2, { t: 'edgeTake' });
  eq(A.state.edge, false, 'the active human\'s Edge clears (v2.6.158: the bridge had no case -- dropped, two holders)');
  const st = JSON.parse(A.net.hot.boards[3]); eq(st.edge, false, 'a stored human\'s saved board too'); eq(st.edgeTok, null);
  eq(A.net.boards[3].pub.edge, false, 'and their public mat'); eq(A.net.boards[3].pub.tokens.length, 0);
  const ET = k => T.got[k].filter(m => m.t === 'edgeTake' || m.t === 'edgePass');   // (the human's own 'B2 took the Edge.' line rides the log relay to every bot, as online)
  eq(JSON.stringify(ET(4)), JSON.stringify([{ t: 'edgeTake', bySeat: 2, clearOnly: false }]), 'the other bot hears it in the server\'s shape');
  eq(ET(2).length, 0, 'never back to the taker');
  T.clear(); A.state.edge = true; A.edgeTakeover();
  eq(JSON.stringify(ET(2)), JSON.stringify([{ t: 'edgeTake', bySeat: 1, clearOnly: false }]), 'the human\'s take reaches every bot (v2.6.158: online only -- a bot that held it re-lit it at its next push)');
  eq(ET(4).length, 1);
  T.clear(); A.state.edge = true; A.edgeHandoffHotseat(4, { x: 10, y: 20 });
  eq(JSON.stringify(ET(4)), JSON.stringify([{ t: 'edgePass', toSeat: 4, fromName: 'You', pos: { x: 10, y: 20 } }]), 'a hand-off to a bot is the server\'s edgePass, to that seat only');
  eq(ET(2).length, 0); eq(A.state.edge, false);
  T.clear(); A.state.edge = true; A.edgeHandoffHotseat(3, { x: 1, y: 1 }); eq(ET(2).length + ET(4).length, 0, 'a hand-off to a human seat sends no bot anything');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.159 Revelations at a hotseat, the bot\'s side: its revealHand reaches the human recipient as a private list (a stored human\'s names them), every other seat the card-free public line; its logTo (the discard command) reaches the seat it names (bot R3 -- the bridge dropped both)', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['Anna'], ['B4', true]]);
  const L = captureLog(A);
  try {
    const cards = [{ name: 'Govern the Unaligned', kind: 'lib', junk: 1 }, { name: '' }];
    const pub = '<b>B2</b> reveals their hand to <b>You</b> (Revelations).';
    T.from(2, { t: 'revealHand', to: 1, cards, pub });
    assert(L.text().includes('B2 revealed to you: Govern the Unaligned.'), 'the active human reads the list, privately: ' + JSON.stringify(L.text()));
    eq(JSON.stringify(T.got[4]), JSON.stringify([{ t: 'log', who: 'B2', html: pub }]), 'the other bot gets the public line only');
    eq(T.got[2].length, 0, 'never back to the sender');
    T.clear(); L.lines.length = 0;
    T.from(2, { t: 'revealHand', to: 4, cards, pub: 'P' });
    eq(T.got[4][0].t, 'revealHand'); eq(T.got[4][0].seat, 2); eq(T.got[4][0].from, 'B2');
    eq(JSON.stringify(T.got[4][0].cards), JSON.stringify([{ name: 'Govern the Unaligned', kind: 'lib' }]), 'a bot recipient gets the list, whitelisted like the server\'s');
    assert(L.text().includes('[B2] P'), 'the human, a third party this time, reads the public line: ' + JSON.stringify(L.text()));
    T.clear(); L.lines.length = 0;
    T.from(2, { t: 'revealHand', to: 3, cards, pub: 'P' });
    assert(L.text().includes('B2 revealed to Anna: Govern the Unaligned.'), 'a stored human\'s list names its recipient (one screen, one log): ' + JSON.stringify(L.text()));
    eq(JSON.stringify(T.got[4]), JSON.stringify([{ t: 'log', who: 'B2', html: 'P' }]));
    T.clear(); L.lines.length = 0;
    T.from(2, { t: 'revealHand', to: 'all', cards });
    assert(L.text().includes('B2 revealed to you: Govern the Unaligned.'), 'to all: the human'); eq(T.got[4][0].t, 'revealHand', '...and every other bot');
    T.clear(); L.lines.length = 0;
    T.from(2, { t: 'logTo', toSeat: 1, html: 'Revelations: discard <b>Deflection</b>.' });
    assert(L.text().includes('[B2] Revelations: discard Deflection.'), 'the bot\'s discard command reaches the human it names: ' + JSON.stringify(L.text()));
    T.from(2, { t: 'logTo', toSeat: 3, html: 'Revelations: discard <b>Deflection</b>.' });
    assert(L.text().includes('[B2 → Anna] Revelations: discard Deflection.'), 'a stored human\'s line names them: ' + JSON.stringify(L.text()));
    T.from(2, { t: 'logTo', toSeat: 4, html: 'x' }); eq(JSON.stringify(T.got[4]), JSON.stringify([{ t: 'logTo', from: 'B2', html: 'x' }]), 'a bot recipient');
    T.clear(); L.lines.length = 0;
    T.from(2, { t: 'logTo', toSeat: 2, html: 'x' }); T.from(2, { t: 'logTo', toSeat: 9, html: 'x' }); T.from(2, { t: 'revealHand', to: 2, cards }); T.from(2, { t: 'revealHand', to: 1, cards: [] });
    eq(T.got[2].length + T.got[4].length + L.lines.length, 0, 'to itself, out of range, an empty list: nothing anywhere');
  } finally { L.restore(); A.localTable = false; T.HB.reset([]); }
});
test('v2.6.159 Revelations at a hotseat, the human\'s side: Reveal hand to a bot, an open hand toward the bots and a target picked from a bot\'s hand reach the bot seats as the server routes them (a bot\'s Revelations [aus] on you waited 30 s for the reveal and gave up)', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['Anna'], ['B4', true]]);
  A.clearTable({}); const g = A.makeCard('Govern the Unaligned', 'lib'); A.move(g, 'hand'); const d = A.makeCard('Deflection', 'lib'); A.move(d, 'hand');
  A.revealHandTo([g, d], 2);
  const rv = T.got[2][0];
  assert(rv && rv.t === 'revealHand' && rv.seat === 1 && rv.from === 'You' && rv.who === 'You', 'the recipient bot gets the server\'s private list (v2.6.158: a local line and an animation, nothing for the bot): ' + JSON.stringify(rv));
  eq(rv.cards.map(c => c.name).join(), 'Govern the Unaligned,Deflection');
  eq(T.got[4][0].t, 'log'); assert(/revealed their hand to/.test(T.got[4][0].html) && !/Govern/.test(T.got[4][0].html), 'the other bot the card-free public line');
  T.clear(); A.revealHandTo([g], 'all'); eq(T.got[2][0].t, 'revealHand'); eq(T.got[4][0].t, 'revealHand', 'to all: every bot');
  T.clear(); A.state.openHand = []; A.openHandGrant('all');
  const og = T.got[2].find(m => m.t === 'openHandGrant'); assert(og && og.seat === 1 && og.cards.length === 2 && og.who === 'You', 'an open hand toward all reaches the bots (v2.6.158: online only)');
  T.clear(); A.hotPushBoardNow(); eq(T.got[4].filter(m => m.t === 'openHandGrant').length, 0, 'an unchanged hand does not ride every board push (v2.6.165, as online: the per-render re-send flooded the server)');
  A.move(A.makeCard('Bum\'s Rush', 'lib'), 'hand'); T.clear(); A.hotPushBoardNow();
  const og2 = T.got[4].find(m => m.t === 'openHandGrant'); assert(og2 && og2.cards.length === 3, 'a changed hand follows the next board push, as schedulePush does online');
  T.clear(); A.openHandRevoke('all'); eq(T.got[2].filter(m => m.t === 'openHandRevoke').length, 1, 'the revoke too');
  T.clear(); A.openHandGrant(4); eq(T.got[4].filter(m => m.t === 'openHandGrant').length, 1); eq(T.got[2].filter(m => m.t === 'openHandGrant').length, 0, 'a grant to one bot reaches that bot only');
  A.openHandRevoke(4); eq(T.got[4].filter(m => m.t === 'openHandRevoke').length, 1);
  T.clear(); A.setNameTarget({ name: 'Deflection', seat: 2, who: 'B2', visibility: 'private' });
  const lt = T.got[2].find(m => m.t === 'logTo');
  assert(lt && lt.from === 'You' && /targets <b>Deflection<\/b> \(revealed to you/.test(lt.html), 'the pick reaches the bot that revealed (v2.6.158: online only): ' + JSON.stringify(T.got[2]));
  eq(T.got[4].filter(m => m.t === 'logTo').length, 0, '...that bot only'); assert(T.got[4].some(m => m.t === 'log' && /targets a revealed card/.test(m.html)), 'everyone gets the public line, as before');
  T.clear(); A.setNameTarget({ name: 'X', seat: 3, who: 'Anna', visibility: 'hand' });
  eq(T.got[2].filter(m => m.t === 'logTo').length + T.got[4].filter(m => m.t === 'logTo').length, 0, 'a human hand owner at this screen gets nothing on the wire');
  A.setNameTarget(null);
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.159 Debug bot offline: Inspect their hand reads a BOT seat\'s grant, not its empty stored board; a human seat still reads its stored board; the hands opened to me belong to the room or table (the bot project\'s 15 Oct audit, items 1 and 4)', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true], ['Anna']]);
  A.net.hot.boards[2] = JSON.stringify({ pool: 30, cards: [], zones: { hand: [] }, openHand: [] });   // the placeholder startHotseat files for a bot seat
  T.from(2, { t: 'openHand', to: 'all', cards: [{ name: 'Govern the Unaligned', kind: 'lib' }, { name: 'Deflection', kind: 'lib' }] });
  eq(JSON.stringify(A.openHandCardsFor(2)), JSON.stringify([{ name: 'Govern the Unaligned', kind: 'lib' }, { name: 'Deflection', kind: 'lib' }]), 'the bot\'s grant (v2.6.158: null -- it read the placeholder board)');
  eq(A.oppPoolMenuItems(2)[0].label, '👁 Inspect their hand (2)', 'so the pool menu offers it');
  A.net.hot.boards[3] = JSON.stringify({ pool: 30, openHand: ['all'], cards: [{ id: 'h1', name: 'Bonding', kind: 'lib' }], zones: { hand: ['h1'] } });
  eq(JSON.stringify(A.openHandCardsFor(3)), JSON.stringify([{ name: 'Bonding', kind: 'lib' }]), 'a human seat at a hotseat still reads its stored board');
  T.from(2, { t: 'openHand', to: 'all', revoke: true }); eq(A.openHandCardsFor(2), null, 'a revoke ends it');
  A.net.openHandFrom[2] = [{ name: 'X', kind: 'lib' }]; A.leaveHotseat(); eq(JSON.stringify(A.net.openHandFrom), '{}', 'leaving the table clears them (v2.6.158: only a page load did)');
  A.net.openHandFrom[2] = [{ name: 'X', kind: 'lib' }]; A.startHotseat([{ name: 'You' }, { name: 'B' }], 'structured'); eq(JSON.stringify(A.net.openHandFrom), '{}', 'a new table starts without them'); A.leaveHotseat();
  A.net.ws = { readyState: 1, send(){} };
  const J = extra => Object.assign({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(2), boardMode: 'structured', lobby: false, srv: '2.6.46', myPub: { cards: [] } }, extra);
  A.net.openHandFrom[2] = [{ name: 'X', kind: 'lib' }]; A.MP_HANDLERS.joined(J({})); eq(JSON.stringify(A.net.openHandFrom), '{}', 'a fresh join starts empty');
  A.net.openHandFrom[2] = [{ name: 'X', kind: 'lib' }]; A.net.status = 're'; A.MP_HANDLERS.joined(J({})); eq((A.net.openHandFrom[2] || []).length, 1, 'an automatic reconnect into the SAME room keeps what it was shown (the server keeps no grants)');
  A.net.status = 're'; A.MP_HANDLERS.joined(J({ room: 'other' })); eq(JSON.stringify(A.net.openHandFrom), '{}', 'another room: empty');
  A.net.openHandFrom[2] = [{ name: 'X', kind: 'lib' }]; A.mpLeave(); eq(JSON.stringify(A.net.openHandFrom), '{}', 'leaving the room clears them');
});
test('v2.6.159 Debug bot: online the ROOM\'s policy decides alone -- a Play offline dropdown left on Tournament no longer greys Debug in an ordinary room; offline the first bot toggle paints the row AFTER the lock forces Helpers on (the bot project\'s 15 Oct audit, items 2 and 3)', () => {
  const A = loadClient(CLIENT); A.conv.tournament = false;
  const off = { value: 'tournament', disabled: false }; A.__doc._ids['offHelpers'] = off;   // Play offline was opened once with its Classic default
  try {
    A.net.status = 'in'; A.net.helperPolicy = { settings: {}, allowLocal: false, tournament: false };
    eq(A.botDebugAllowed(), true, 'an ordinary room may run a debug bot (v2.6.158: false -- the hidden offline dropdown said Tournament)');
    A.net.helperPolicy = { tournament: true }; eq(A.botDebugAllowed(), false, 'a Tournament room refuses it');
    A.net.helperPolicy = null; A.conv.tournament = true; eq(A.botDebugAllowed(), false, 'a room with no policy at all (a pre-2.6 server): the stored preference, failing closed');
    A.conv.tournament = false; eq(A.botDebugAllowed(), true);
    A.net.status = 'off'; eq(A.botDebugAllowed(), false, 'offline the dropdown is the table\'s mode, as before'); off.value = 'all'; eq(A.botDebugAllowed(), true);
    const board = { value: 'classic', disabled: false }, row = { style: { display: '', opacity: '' }, title: '' }, chk = { checked: false, disabled: false }, note = { style: { display: '' } };
    Object.assign(A.__doc._ids, { offBoard: board, offBotDebugRow: row, offBotDebug: chk, offAlphaNote: note });
    off.value = 'tournament';
    A.offlineCfg = [{ name: 'You', deckIdx: -1 }, { name: 'Bot', deckIdx: -1, botP: 'expert' }];
    A.renderOfflineSeats();
    eq(off.value, 'all', 'the lock forced Helpers on'); eq(chk.disabled, false, 'and the Debug box is usable (v2.6.158: greyed by the value the lock was about to replace)'); eq(row.title, '', 'with no false Tournament tooltip');
    off.value = 'tournament'; chk.disabled = true; A.syncOffBotLock(); eq(chk.disabled, false, 'the lock repaints the row itself -- openOffline calls it last, after syncOffTournament set the dropdown in code');
    A.offlineCfg = [{ name: 'You', deckIdx: -1 }, { name: 'Ann', deckIdx: -1 }]; A.renderOfflineSeats();   // no bots: the lock lets go
    off.value = 'local'; chk.disabled = false; board.value = 'classic'; A.syncOffTournament();
    eq(off.value, 'tournament'); eq(chk.disabled, true, 'a switch to Classic (Tournament by default) repaints the row after the value is set in code -- the #offBoard listener that painted it runs first, on the old value');
  } finally { for (const k of ['offHelpers', 'offBoard', 'offBotDebugRow', 'offBotDebug', 'offAlphaNote']) delete A.__doc._ids[k]; A.net.status = 'off'; A.net.helperPolicy = null; }
});
test('v2.6.159 the bridge stays liftable: the bot project lifts `const hotBridge = {...}` and `function hotFanOut` VERBATIM (bot/elysium-bot-hotseat.js, the same cut markers) into a context with no client functions -- every client name the lift refers to is typeof-guarded or part of that context, and every relay runs there, a COMBAT tally included (tallyIn called tallyCombatMerge / AVR_CMB_KEYS bare since v2.6.129: in the lift a bot\'s combat tally threw and the dial swallowed it)', () => {
  const vm = require('vm'), html = require('fs').readFileSync(CLIENT, 'utf8');
  const span = (from, to) => { const i = html.indexOf(from); assert(i >= 0, 'client marker missing: ' + from); const j = html.indexOf(to, i); assert(j >= 0, 'end marker missing after: ' + from); return [i, j + to.length]; };
  const [b0, b1] = span('const hotBridge = {', 'hotBridge.reset([]);'), [f0, f1] = span('function hotFanOut(msg, fromSeat){', '\n}');
  const src = html.slice(b0, b1) + '\n' + html.slice(f0, f1);
  // (1) static: the client's top-level names (outside the lift) that the lift mentions -- each one guarded by typeof, or one the lift's context provides
  const rest = html.slice(0, f0) + html.slice(f1, b0) + html.slice(b1), top = new Set();
  for (const m of rest.matchAll(/^(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/gm)) top.add(m[1]);
  for (const m of rest.matchAll(/^(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=/gm)) top.add(m[1]);
  const code = src.replace(/\/\/[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/'(?:\\.|[^'\\\n])*'/g, "''").replace(/`(?:\\.|[^`\\])*`/g, '``');
  const CTX = ['VERSION', 'net', 'log', 'localTable', 'MP_HANDLERS'], used = new Set();
  for (const m of code.matchAll(/(^|[^.\w$])([A-Za-z_$][\w$]*)\b/g)) if (top.has(m[2])) used.add(m[2]);
  const bare = [...used].filter(n => CTX.indexOf(n) < 0 && !new RegExp('typeof\\s+' + n + '\\b').test(code));
  eq(bare.join(', '), '', 'client names the lift calls bare (v2.6.158: tallyCombatMerge, AVR_CMB_KEYS)');
  assert(used.has('hotEdgeTaken') && used.has('MP_HANDLERS'), 'the scan sees the guarded calls too (it is not vacuous)');
  // (2) run it: the lift's own context, three bots, every case from seat 1
  const ctx = vm.createContext({ console: { log(){}, warn(){} }, setTimeout, clearTimeout, JSON, Math, Object, Array, String, Date, parseInt, VERSION: 'lift', localTable: true,
    net: { boards: {}, roster: [] }, MP_HANDLERS: { board(){}, log(){}, say(){}, chat(){}, fx(){} }, log(){} });
  vm.runInContext(src + '\nthis.hotBridge = hotBridge; this.hotFanOut = hotFanOut;', ctx);
  const HB = ctx.hotBridge, got = { 1: [], 2: [], 3: [] };
  HB.reset([{ name: 'B1', bot: true }, { name: 'B2', bot: true }, { name: 'B3', bot: true }]);
  [1, 2, 3].forEach(s => HB.dialFor(s, 'B' + s)('hot', { open(){}, msg(j){ got[s].push(JSON.parse(j)); }, close(){} }));
  const card = { name: 'Govern the Unaligned', kind: 'lib' }, errs = [];
  [{ t: 'join' }, { t: 'deck', name: 'd', library: [{ name: 'Govern the Unaligned', qty: 2 }], crypt: [{ name: 'Lisa', qty: 1 }] }, { t: 'seat', seat: 1 },
   { t: 'draw' }, { t: 'drawCrypt' }, { t: 'board', pub: { pool: 30, cards: [] } }, { t: 'log', html: 'x' }, { t: 'say', i: 1 }, { t: 'chat', msg: 'x' }, { t: 'fx', kind: 'rise' },
   { t: 'tally', mode: 'block', a: 1 }, { t: 'tally', mode: 'combat', a: 2, rng: 'long', duelCid: 'c1', duelName: 'Lisa' }, { t: 'tally', mode: null },
   { t: 'openHand', to: 'all', cards: [card] }, { t: 'openHand', to: 'all', revoke: true }, { t: 'edgeTake' },
   { t: 'revealHand', to: 2, cards: [card], pub: 'B1 reveals a card to B2.' }, { t: 'revealHand', to: 'all', cards: [card] }, { t: 'logTo', toSeat: 3, html: 'Revelations: discard <b>X</b>.' },
   { t: 'give', seat: 2, gid: 'g1', card: { name: 'Anarch Troublemaker' } }, { t: 'bounty' }, { t: 'pass' }
  ].forEach(m => { try { HB._fromBot(1, HB.seats[1], m); } catch (e) { errs.push(m.t + (m.mode ? '/' + m.mode : '') + ': ' + e.message); } });
  eq(errs.join(' | '), '', 'every case runs in the lift (v2.6.158: "tally/combat: tallyCombatMerge is not defined")');
  if (typeof HB.flush === 'function') HB.flush();   // v2.6.177: the lifted literal queues its deliveries too -- they arrive after the send (its flush runs them now)
  const of = (s, t) => got[s].filter(x => x.t === t);
  const ct = of(2, 'tally').find(x => x.mode === 'combat');
  assert(ct && ct.a === 2 && ct.duel && ct.duel[1] && ct.duel[1].cid === 'c1', 'the combat tally reaches the other bots, its duel included (the lift relays the base fields, as a pre-2.6.39 server did)');
  assert(of(3, 'tally').some(x => x.mode === 'combat'), 'to every other bot');
  eq(JSON.stringify(of(2, 'edgeTake')[0]), JSON.stringify({ t: 'edgeTake', bySeat: 1, clearOnly: false }), 'edgeTake in the server\'s shape');
  assert(of(2, 'revealHand').length === 2 && of(3, 'revealHand').length === 1 && of(3, 'log').some(x => /reveals a card to B2/.test(x.html)), 'revealHand: the recipient gets the cards, a third party the public line, "all" reaches both');
  assert(of(3, 'logTo').length === 1 && of(2, 'logTo').length === 0, 'logTo reaches the seat it names only');
  assert(of(2, 'openHandGrant').length === 1 && of(3, 'openHandRevoke').length === 1, 'the open hand and its revoke');
  assert(of(2, 'given').length === 1 && of(1, 'gave').length === 1, 'give -> given + gave');
  assert(of(3, 'bounty').length === 1 && of(2, 'roster').length >= 1, 'bounty pays the live predator (seat 3) and the roster goes out');
  // the real client keeps the combat fields (the guard degrades only where the client is absent)
  const A = loadClient(CLIENT); A.hotBridge.reset([{ name: 'B1', bot: true }, { name: 'B2', bot: true }]);
  const out = A.hotBridge.tallyIn('B1', 1, { mode: 'combat', a: 2, rng: 'long' });
  eq(out.rng, 'long', 'in the client the combat tally still carries its combat fields (tallyCombatMerge)');
  A.hotBridge.reset([]);
});
testA('v2.6.159 the Bleed menu\'s Reduce row (bot v0.6.201\'s ask): Actions > Bleed > Reduce bleed -1 / -2 / -X writes "NAME reduces the bleed by N." from the reacting minion -- no lock, no batch close, no target suffix -- and the line reaches the bots', async () => {
  const { A, T, v, lines, answer } = cmbTable(2);
  let shown = null; A.showMenu = items => { shown = items; };
  const row = lbl => { A.cardMenu(v, 0, 0); return shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub.find(x => x && x.label === lbl); };
  assert(row('Reduce bleed −1') && row('Reduce bleed −2') && row('Reduce bleed −X…'), 'three rows under Bleed (v2.6.158: none)');
  A.net.rtarget = { cid: 'pool', seat: 2, who: 'B2' };                                 // an aim on the felt must NOT ride the line
  T.clear(); row('Reduce bleed −1').fn();
  eq(lines()[lines().length - 1], 'Lisa reduces the bleed by 1.', 'the line, exactly -- no target suffix (the bot\'s L12.reduceBy ends at the period)');
  eq(v.locked, false, 'a reaction: no lock');
  assert(T.got[2].some(m => m.t === 'log' && /Lisa<\/b> reduces the bleed by 1\.$/.test(m.html) && m.who === 'You'), 'the bot bleeding you hears it, from your seat');
  row('Reduce bleed −2').fn(); eq(lines()[lines().length - 1], 'Lisa reduces the bleed by 2.');
  answer('3'); await row('Reduce bleed −X…').fn(); eq(lines()[lines().length - 1], 'Lisa reduces the bleed by 3.');
  answer(null); const n0 = lines().length; await row('Reduce bleed −X…').fn(); eq(lines().length, n0, 'a cancelled prompt writes nothing');
  answer('0'); await row('Reduce bleed −X…').fn(); eq(lines().length, n0, 'nor does 0');
  eq(A.BLEED_LINE.reduce('Lisa', 2), 'Lisa reduces the bleed by 2.', 'one builder (the canary runs it against the bot)');
  A.net.rtarget = null; A.localTable = false; T.HB.reset([]);
});
testB('v2.6.159 LIVE: the REAL bot hears the Reduce row (its bleed at you drops by N through the bridge) and shares the Edge with you -- its edgeTake clears yours, your take clears its, your hand-off lights its own (play-test points 15 and 20)', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  if (!(BOT.L12 && BOT.L12.reduceBy)){ const e = new Error('SKIP -- the bot beside the suite predates v0.6.201 (no L12.reduceBy)'); e.skip = true; throw e; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HB.reset([{ name: 'You' }, { name: 'Edgebot', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Edgebot', bot: true }];
  A.net.you = 'You'; A.localTable = true; A.net.boards = {};
  A.net.hot = { boards: { 1: JSON.stringify({ pool: 30, cards: [], zones: {} }), 2: JSON.stringify({ pool: 30, cards: [], zones: { hand: [] }, openHand: [] }) }, undo: {} };
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Edgebot', paceMs: 0, askSecs: 1, transport: HB.dialFor(2, 'Edgebot'), log: () => {} });
  const until = async (fn, ms) => { const t = Date.now(); while (!fn() && Date.now() - t < (ms || 3000)) await sleep(30); return fn(); };
  try {
    await b.connect(); await until(() => HB.seats[2] && HB.seats[2].deck, 4000);
    assert(HB.startFor(2) === true, 'the deal fired'); await sleep(150);
    A.clearTable({}); const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false });
    b._actingVamp = { name: 'Botvamp', n: 2, target: 1, kind: 'bleed' };
    let shown = null; A.showMenu = items => { shown = items; };
    A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub.find(x => x && x.label === 'Reduce bleed −1').fn();
    await until(() => b._actingVamp.n !== 2);
    eq(b._actingVamp.n, 1, 'the real bot\'s bleed at me dropped from 2 to 1');
    b._actingVamp = null;
    A.state.edge = true; b._takeEdge();
    await until(() => !A.state.edge);
    eq(A.state.edge, false, 'the bot\'s edgeTake cleared mine (v2.6.158: dropped -- two holders)'); eq(b.edge, true);
    A.state.edge = true; A.edgeTakeover(); await until(() => !b.edge);
    eq(b.edge, false, 'my take cleared the bot\'s (v2.6.158: its next push re-lit it)');
    A.edgeHandoffHotseat(2, { x: 10, y: 20 }); await until(() => b.edge);
    eq(b.edge, true, 'my hand-off lit the bot\'s own Edge');
  } finally { b.close(); A.localTable = false; HB.reset([]); A.net.roster = []; A.net.hot = null; }
});
testB('v2.6.159 LIVE: a REAL Debug bot at a hotseat -- its grant reaches the human, the pool menu offers "Inspect their hand" with its actual cards (the tester\'s report: v2.6.158 read the empty placeholder board); and Revelations both ways -- the bot\'s reveal reaches you, yours reaches its waiter, your open hand its intel', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HB.reset([{ name: 'You' }, { name: 'Debugbot', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Debugbot', bot: true }];
  A.net.you = 'You'; A.localTable = true; A.net.boards = {}; A.net.openHandFrom = {};
  A.net.hot = { boards: { 1: JSON.stringify({ pool: 30, cards: [], zones: {} }), 2: JSON.stringify({ pool: 30, cards: [], zones: { hand: [] }, openHand: [] }) }, undo: {} };
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Debugbot', paceMs: 0, askSecs: 1, debug: true, transport: HB.dialFor(2, 'Debugbot'), log: () => {} });
  const until = async (fn, ms) => { const t = Date.now(); while (!fn() && Date.now() - t < (ms || 3000)) await sleep(30); return fn(); };
  const L = captureLog(A);
  try {
    await b.connect(); await until(() => HB.seats[2] && HB.seats[2].deck, 4000);
    assert(HB.startFor(2) === true, 'the deal fired');
    await until(() => A.canSeeOpenHand(2), 4000);
    eq(A.oppPoolMenuItems(2)[0].label, '👁 Inspect their hand (' + b.hand.length + ')', 'the menu item, with the bot\'s hand size');
    eq(A.openHandCardsFor(2).map(c => c.name).join('|'), b.hand.join('|'), 'the bot\'s actual hand');
    // the bot as the TARGET of Revelations [aus]: its reveal reaches me privately
    b._armPending('You', 0, 'Lisa', null, 'peek'); if (b.pending){ b.pending.peekSup = false; b.pending.actorName = 'You'; }
    L.lines.length = 0; b._applyPending('test');
    await until(() => L.text().some(l => /^Debugbot revealed to you: /.test(l)));
    const rl = L.text().find(l => /^Debugbot revealed to you: /.test(l));
    assert(rl && b.hand.every(n => rl.indexOf(n) >= 0), 'the bot\'s Revelations reveal reaches me, every card in it (v2.6.158: dropped): ' + rl);
    // the bot as the ACTOR: it waits for my reveal -- the bridge hands it over
    A.clearTable({}); const g = A.makeCard('Govern the Unaligned', 'lib'); A.move(g, 'hand');
    const w = b._awaitReveal(1, 3000); A.revealHandTo([g], 2); const got = await w;
    eq(got && got.cards.map(c => c.name).join(), 'Govern the Unaligned', 'its reveal waiter gets my cards (v2.6.158: 30 s, then "no reveal received")');
    A.state.openHand = []; A.openHandGrant('all'); await until(() => b._handIntel(1) && b._handIntel(1).mode === 'open');
    eq(b._handIntel(1) && b._handIntel(1).mode, 'open', 'my open hand reaches its intel (a bot\'s Revelations [AUS] reads the grant)');
    A.openHandRevoke('all'); await until(() => !b._handIntel(1)); eq(b._handIntel(1), null, 'and the revoke ends it');
    b.send({ t: 'logTo', toSeat: 1, html: 'Revelations: discard <b>Govern the Unaligned</b>.' });
    await until(() => L.text().includes('[Debugbot] Revelations: discard Govern the Unaligned.'));
    assert(L.text().includes('[Debugbot] Revelations: discard Govern the Unaligned.'), 'its discard command reaches me');
  } finally { L.restore(); b.close(); A.localTable = false; HB.reset([]); A.net.roster = []; A.net.hot = null; A.net.openHandFrom = {}; }
});
test('v2.6.160 the eye (Johan, the bot project\'s item 5): its state -- quiet until there is something to see, on with an ash heap or burned pile, gold (lit) while their hand is open to you -- and its rows are the pool menu\'s look rows, now pure UI (noUndo)', () => {
  const A = loadClient(CLIENT);
  A.localTable = false; A.net.openHandFrom = {};
  A.net.boards = { 2: { who: 'Astrid', pub: { pool: 30, cards: [], counts: { hand: 7, library: 40, crypt: 8 } } } };
  let st = A.mateyeState(2);
  eq(st.cls, 'quiet', 'nothing to see yet: greyed'); eq(st.hand, null); eq(st.ash, 0); eq(st.burned, 0);
  eq(st.title, 'Ash heap 0 · burned 0 — click to look');
  A.net.boards[2].pub.cards = [{ id: 'b1', zone: 'burned', name: 'Bum' }];
  eq(A.mateyeState(2).cls, 'on', 'a burned card is something to see');
  A.net.boards[2].pub.cards.push({ id: 'a1', zone: 'ash', name: 'Deflection' }, { id: 'a2', zone: 'ash', name: 'Govern the Unaligned' });
  st = A.mateyeState(2); eq(st.cls, 'on'); eq(st.ash, 2); eq(st.burned, 1);
  A.net.openHandFrom[2] = [{ name: 'Computer Hacking', kind: 'lib' }, { name: 'Leverage', kind: 'lib' }, { name: 'Dodge', kind: 'lib' }];
  st = A.mateyeState(2);
  eq(st.cls, 'lit', 'their hand is open to me'); eq(st.hand, 3);
  eq(st.title, 'Their hand is open to you (3) · Ash heap 2 · burned 1 — click to look');
  const rows = A.oppLookItems(2);
  eq(rows.map(r => r.label).join(' | '), '👁 Inspect their hand (3) | 📌 Pin their hand (stays on screen) | 🜂 View their ash heap (2) | 🔥 View their burned cards (1)');   // v2.6.166: the pin row after Inspect
  assert(rows.every(r => r.noUndo === true && typeof r.fn === 'function'), 'look rows make no undo point (pure UI, T3b)');
  const pool = A.oppPoolMenuItems(2).filter(x => x && x !== '-');
  eq(pool.slice(0, rows.length).map(r => r.label).join(' | '), rows.map(r => r.label).join(' | '), 'the pool\'s right-click starts with the SAME rows (one builder)');
  eq(pool[rows.length].label, '⌖ Target their pool', 'then the pool target, as before');
  const el = { className: '', title: '' };
  A.mateyePaint(el, 2); eq(el.className, 'mateye lit'); assert(/^Their hand is open to you \(3\)/.test(el.title));
  delete A.net.openHandFrom[2]; A.net.boards[2].pub.cards = [];
  A.mateyePaint(el, 2); eq(el.className, 'mateye quiet', 'back to greyed');
  const svg = A.mateyeSvg();
  assert(/^<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="[^"]+"\/><\/svg>$/.test(svg), 'one path, currentColor (the v2.6.147 icon rule)');
});
test('v2.6.160 the eye: a grant or a revoke repaints every eye of that seat (the seat visit was the only repaint); and the eye sits on the mat as board chrome, at the pool zone\'s corner where your own Edge sits', () => {
  const A = loadClient(CLIENT), D = A.__doc, saved = D.querySelectorAll;
  A.localTable = false; A.net.openHandFrom = {}; A.net.view = 'ov';
  A.net.boards = { 2: { who: 'Astrid', pub: { pool: 30, cards: [{ id: 'a1', zone: 'ash', name: 'Deflection' }], counts: { hand: 7, library: 40, crypt: 8 } } } };
  const eyes = [{ className: 'mateye on', title: '' }, { className: 'mateye on', title: '' }], asked = [];
  D.querySelectorAll = sel => { asked.push(sel); return sel === '.mateye[data-seat="2"]' ? eyes : []; };
  try {
    A.MP_HANDLERS.openHandGrant({ t: 'openHandGrant', seat: 2, from: 'Astrid', cards: [{ name: 'Dodge', kind: 'lib' }] });
    assert(eyes.every(e => e.className === 'mateye lit'), 'both eyes of seat 2 lit (the helicopter mat and a column, say) (got ' + eyes.map(e => e.className) + ')');
    A.MP_HANDLERS.openHandRevoke({ t: 'openHandRevoke', seat: 2, from: 'Astrid' });
    assert(eyes.every(e => e.className === 'mateye on'), 'and back to on (an ash heap is still there)');
    assert(asked.includes('.mateye[data-seat="2"]'), 'it looked the eyes up by seat');
  } finally { D.querySelectorAll = saved; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const bm = html.slice(html.indexOf('function buildMat('), html.indexOf('function l3geom('));
  const i = bm.indexOf('if(!me && seat!=null){                                    // v2.6.160');
  assert(i > 0, 'the eye block in buildMat, for another seat only');
  const blk = bm.slice(i, bm.indexOf('(pub.tokens||[]).forEach', i));
  assert(blk.indexOf('mateyePaint(ey, seat)') >= 0 && blk.indexOf('mateyeSvg()') >= 0, 'painted from mateyeState, drawn from the one SVG');
  assert(blk.indexOf("X(cz.pl.x+cz.pl.w)-s*0.00807*bw-esz") >= 0 && blk.indexOf('Y(cz.pl.y)+s*0.023*bh') >= 0, 'in the pool zone\'s top right -- the own Edge marker\'s 0.94 x 0.668 of the stage');
  assert(blk.indexOf("showMenu(oppLookItems(seat)") >= 0, 'it opens the look rows');
  assert(blk.indexOf("addEventListener('click', look)") >= 0 && blk.indexOf("addEventListener('contextmenu', look)") >= 0 && /const look=e=>\{ e\.preventDefault\(\); e\.stopPropagation\(\);/.test(blk), 'a click and a right-click (or a long-press), and neither reaches the mat (no seat jump) or the quick-phrase fallback');
  assert(blk.indexOf("createElement('div')") >= 0, 'a div like #edge: no tab stop (Tab is the keymap\'s)');
  assert(A.isBoardChrome({ closest: sel => (sel.split(',').indexOf('.mateye') >= 0 ? {} : null) }), 'board chrome: a press on the eye never starts the L3 pan, the wheel never zooms');
  assert(/\.mateye\.quiet\{ opacity:\.4; \}/.test(html) && /\.mateye\.lit\{ border-color:var\(--brass\);/.test(html), 'greyed when quiet, brass when lit');
});
test('v2.6.161 a seat visit from the helicopter view stands on L2, as a visit from L2 does -- switchView enters L2 under it (v2.6.160: exitL3 alone left the board on the retired L1 stage, where fitBoard scales the 1004 x 616 board, and the visit had no hand dock; found running the eye online)', () => {
  const A = loadClient(CLIENT), D = A.__doc, synced = [];
  const tab = id => ({ classList: { toggle(c){ synced.push(id + ':' + c); }, add(){}, remove(){}, contains(){ return false; } }, title: '', style: {} });
  D._ids.l2preyTab = tab('prey'); D._ids.l2predTab = tab('pred');                    // renderL2 syncs these two tabs (l2syncTabs): the trace that L2 was entered
  A.net.roster = [{ seat: 1, name: 'Me' }, { seat: 2, name: 'Astrid' }, { seat: 3, name: 'Bo' }];
  const pub = { pool: 30, cards: [], counts: { hand: 7, library: 40, crypt: 8 } };
  A.net.boards = { 2: { who: 'Astrid', pub }, 3: { who: 'Bo', pub } };
  A.net.view = 'ov'; A.switchView(2);
  eq(A.net.view, 2, 'the visit');
  assert(synced.length > 0, 'from the helicopter view the visit stands on L2: renderL2 ran under it (v2.6.160: it did not)');
  synced.length = 0; A.switchView(3);
  eq(synced.length, 0, 'a visit to another visit stays where it stands');
  synced.length = 0; A.net.view = 'l2'; A.switchView(2);
  eq(synced.length, 0, 'a visit from L2 keeps L2 as it was (no second render)');
  synced.length = 0; A.switchView('l2');
  assert(synced.length > 0, 'Home from a visit: L2, as before');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const sv = html.slice(html.indexOf('function switchView(target, instant){'), html.indexOf('function jumpSeat(n){'));
  const iView = sv.indexOf('net.view=target;'), iFix = sv.indexOf("if(prev==='ov' && typeof target==='number') enterL2();"), iMenus = sv.indexOf('renderReady(); renderHand();');
  assert(iView > 0 && iFix > iView && iMenus > iFix, 'entered once net.view is the visit and before renderReady/renderHand, so they see the board a visit from L2 sees');
  const fb = html.slice(html.indexOf('function fitBoard(){'), html.indexOf('function enterL0(){'));
  assert(fb.indexOf("if(board.classList.contains('l2cols')){ board.style.transform='';") > 0 && fb.indexOf("board.style.transform='scale('+(s||1)+')';") > 0, 'why: L2 columns fill the area by CSS; without l2cols (what exitL3 leaves) fitBoard scales the 1004 x 616 stage');
});
testA('v2.6.161 the side panel settles on its OWN transitionend: a 250 ms backstop that fires first no longer swallows it (when frames stalled after a view switch, the backstop measured the panel before it moved and nothing measured it again -- a seat visit from the helicopter view stayed 1172 px wide in a 1098 px area); the newest call owns the transition; a child\'s transition does not count', async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const A = loadClient(CLIENT), D = A.__doc, W = A.__win, q0 = D.querySelector, tes = [];
  const aside = { addEventListener(t, f){ if (t === 'transitionend') tes.push(f); }, removeEventListener(t, f){ const i = tes.indexOf(f); if (i >= 0) tes.splice(i, 1); } };
  await sleep(320);                                                                      // the boot's own setAside (enterL0) settles first
  let n = 0; W.dispatchEvent = e => { if (e && e.type === 'resize') n++; return true; };   // requestAnimationFrame never calls back in the harness: only the settle's resizes are counted
  D.querySelector = sel => sel === 'aside' ? aside : q0(sel);
  const end = (target = aside, propertyName = 'width') => { const f = tes[tes.length - 1]; if (f) f({ propertyName, target }); };
  try {
    A.setAside(false, false);
    eq(tes.length, 1, 'one listener waits for the panel');
    await sleep(320);
    eq(n, 1, 'a stalled transition: the backstop sends one resize');
    eq(tes.length, 1, 'and the listener still waits');
    end();
    eq(n, 2, 'the panel\'s own end, AFTER the backstop, sends the final resize (v2.6.160: swallowed -- the geometry measured before the panel moved stayed)');
    eq(tes.length, 0, 'and the listener leaves');
    n = 0; A.setAside(true, false); end();
    eq(n, 1, 'the usual order: the end sends the resize');
    await sleep(320); eq(n, 1, 'and the backstop then stays quiet');
    n = 0; A.setAside(false, false); A.setAside(false, false);
    eq(tes.length, 1, 'two calls in a row: only the newest listens');
    end({}); eq(n, 0, 'a child\'s width transition bubbling up does not count');
    end(aside, 'opacity'); eq(n, 0, 'nor does another property');
    await sleep(320); eq(n, 1, 'one backstop, not two (the older call\'s was cleared)');
    end(); eq(n, 2, 'and the real end still comes through');
  } finally { D.querySelector = q0; }
});
test('v2.6.162 bot v0.6.204\'s new rung: resolve-verdict (a bot blocked YOUR action and waits for your stealth or your word) reads "Declare verdict" -- v2.6.161 drew "Step"; the Turn-based play button steps it and its title names a block verdict; a wait whose question is still queued shows the dash with its button live', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge;
  eq(A.BOT_STEP_LABEL['resolve-verdict'], 'Declare verdict', 'the label the bot project suggested');
  ['release-hold', 'resolve-ask', 'resolve-pq', 'resolve-phase', 'resolve-vote'].forEach(k => assert(A.BOT_STEP_LABEL[k] && A.BOT_STEP_LABEL[k] !== 'Declare verdict', 'every older rung keeps its own label: ' + k));
  const { hub, box, done } = fakeHubBox(A);   // v2.6.187: the rows are in the bot box, the play button on the hub
  A.localTable = true; HB.reset([{ name: 'Lisa' }, { name: 'B2', bot: true }]); HB.seats[2] = { cb: { msg(){} }, name: 'B2' }; HB.botcfgIn('', A.BOTCFG0); HB.botcfgIn('Lisa', { tempo: 'turn' });
  let stepped = 0;
  const fake = { status: () => ({ name: 'B2', state: 'asking', waitingFor: 'block verdict (Lisa)', until: null, step: 'resolve-verdict', canStep: true }),
    step: () => { stepped++; return { did: 'resolve-verdict', why: 'declared the block verdict from the counter the way the clock would have' }; }, _handlers: { botcfg(){} } };
  A.hotBots[2] = fake;
  try {
    A.botPanelOpen = true; A.botPanelRender();
    assert(/\u25b6 Declare verdict<\/button>/.test(box.innerHTML), 'the row says Declare verdict (v2.6.161: Step)');
    assert(/block verdict \(Lisa\)/.test(box.innerHTML), 'what it waits for, in the bot\'s own words');
    assert(/class="botPanelCd" data-i="0"[^>]*>\u2014<\/span>/.test(box.innerHTML), 'no clock yet: the dash (bot v0.6.204: the clock starts when the question is sent; until then until is null)');
    assert(!/class="botPanelStep" data-i="0" disabled/.test(box.innerHTML), 'and the button is live meanwhile -- an answer before the question is on the wire still counts');
    eq(hub.q['#botGiveWord'].hidden, false, 'Turn-based: the play button is on the hub');
    assert(/id="botGiveWord" title="[^"]*a block verdict[^"]*; never a hold"/.test(A.botGiveWordBtn()), 'and its title names the block verdict');   // v2.6.189: the title goes on to a call for bleed modifiers
    eq(A.botGiveWord(), 1, 'the play button steps it (a filter since v2.6.140, so no allow-list to grow)'); eq(stepped, 1);
  } finally { A.botPanelOpen = false; delete A.hotBots[2]; A.localTable = false; HB.reset([]); done(); }
});
testB('v2.6.162 LIVE: a REAL bot (v0.6.204+) blocks your bleed and waits for your word -- the panel reads "block verdict (You)" and Declare verdict, no clock in Turn-based, the play button gives it the word, the verdict line comes from the BLOCKER\'s seat (its `who` is the bot, the name the bubble shows) and the combat counter follows; an older bot skips loudly', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  if (typeof BOT.Bot.prototype._vwArm !== 'function'){ const e = new Error('SKIP -- bot v' + BOT.BOT_VERSION + ' beside the suite has no verdict wait; this needs v0.6.204+'); e.skip = true; throw e; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms) => { const t = Date.now(); let v = fn(); while (!v && Date.now() - t < (ms || 3000)){ await sleep(30); v = fn(); } return v; };
  HB.reset([{ name: 'You' }, { name: 'Wallbot', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Wallbot', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}' }, undo: {} }; A.localTable = true; A.conv.tournament = false;
  HB.botcfgIn('', A.BOTCFG0); HB.botcfgIn('You', { tempo: 'turn' });
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Wallbot', paceMs: 0, askSecs: 20, transport: HB.dialFor(2, 'Wallbot'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  const dec0 = b.decide.bind(b);
  b.decide = (k, ctx) => { const d = dec0(k, ctx); return k === 'block-as-target' ? Object.assign({}, d, { block: true, bounce: false, why: 'the test: block' }) : d; };   // the flow under test is the WAIT, not the bot's choice (the hidden-randomness class)
  const logs = [], chats = []; const log0 = A.MP_HANDLERS.log, chat0 = A.MP_HANDLERS.chat;
  A.MP_HANDLERS.log = m => { logs.push({ who: m.who, txt: String(m.html || '').replace(/<[^>]*>/g, '') }); return log0(m); };
  A.MP_HANDLERS.chat = m => { chats.push({ who: m.who, msg: String(m.msg || '') }); return chat0(m); };
  let fk = null;
  try {
    await b.connect(); await until(() => HB.seats[2] && HB.seats[2].deck, 6000);
    assert(HB.startFor(2), 'dealt'); await sleep(300);
    const u = b.unc.shift(); b.board.push({ id: u.id, name: u.name, kind: 'crypt', zone: 'ready', x: 0, y: 0, locked: false, faceDown: false, blood: u.cap || 5, cap: u.cap || 5 }); b.hand.length = 0; b.push();   // a blocker and no intercept card: a bare block, stealth 0 vs intercept 0 holds
    A.hotBots[2] = b;
    A.clearTable({}); const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
    HB.turn(1); await sleep(150);
    let shown = null; A.showMenu = items => { shown = items; };
    A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub.find(x => x && x.label === 'Bleed 2').fn();
    const st = await until(() => { const s = A.botPanelRead(b); return s.step === 'resolve-verdict' ? s : null; }, 10000);
    assert(st, 'the bot blocked and waits on the actor (v0.6.203: "attempts to block." and then silence): ' + JSON.stringify(A.botPanelRead(b)));
    eq(st.waitingFor, 'block verdict (You)'); eq(st.state, 'asking'); assert(st.canStep, 'steppable');
    eq(st.until, null, 'Turn-based: no clock -- the panel shows the dash');
    assert(logs.some(l => l.who === 'Wallbot' && /attempts to block\.$/.test(l.txt)), 'the bare attempt reached the client');
    const qm = await until(() => { for (const c of chats){ const mm = c.who === 'Wallbot' && /blocks \(stealth 0 vs intercept (-?\d+)\) \u2014 You, add stealth, or say Pass to resolve it \(no clock \u2014 I wait for you\)$/.exec(c.msg); if (mm) return mm; } return null; }, 3000);
    assert(qm, 'the question names the counter, whose move it is and the tempo (Turn-based: no clock): ' + JSON.stringify(chats.map(c => c.msg)));
    const B = +qm[1], ok = B >= 0;   // a crypt card may carry its own intercept (Dowager-class); the deal is random, so the test reads the number the bot wrote
    eq(A.avr.mode, 'block', 'the shared counter is open in block mode');
    fk = fakeHubBox(A); A.botPanelOpen = true; A.botPanelRender();   // v2.6.187: the rows are in the bot box the hub's gear opens
    assert(/\u25b6 Declare verdict<\/button>/.test(fk.box.innerHTML), 'the real bot\'s rung reads Declare verdict (v2.6.161: Step)');
    assert(A.botGiveWordWanted(), 'Turn-based: the play button is offered');
    const n0 = logs.length;
    eq(A.botGiveWord(), 1, 'the play button gives the bot the word');
    const vline = await until(() => logs.slice(n0).find(l => /^Block: Stealth \d+ vs Intercept -?\d+ \u2014 block (succeeds|fails)\.$/.test(l.txt)), 5000);
    assert(vline, 'the verdict line reached the client: ' + JSON.stringify(logs.slice(n0)));
    eq(vline.txt, 'Block: Stealth 0 vs Intercept ' + B + ' \u2014 block ' + (ok ? 'succeeds' : 'fails') + '.', 'declared from the counter the question named');
    eq(vline.who, 'Wallbot', 'from the BLOCKER\'s seat -- the bubble (maybeVerdictPulse) names the bot that declared it, as a human\'s Resolve names that human');
    assert(logs.slice(n0).some(l => l.who === 'Wallbot' && /block verdict declared from the table controls\.$/.test(l.txt)), 'the press is said out loud');
    if (ok) eq(await until(() => A.avr.mode === 'combat' ? 'combat' : null, 5000), 'combat', 'the counter becomes the combat counter (block -> combat, as after a bot actor\'s own verdict)');
  } finally { A.botPanelOpen = false; delete A.hotBots[2]; b.close(); A.localTable = false; HB.reset([]); A.MP_HANDLERS.log = log0; A.MP_HANDLERS.chat = chat0; A.net.roster = []; A.net.hot = null; if (fk) fk.done(); }
});
testB('v2.6.162 LIVE: a REAL bot\'s verdict clock (v0.6.204+) starts when its question reaches you -- the question arrives with no clock running, then the panel counts the seeded Standard 3 s from that moment (not less), and on the clock the blocker declares the verdict itself', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  if (typeof BOT.Bot.prototype._vwArm !== 'function'){ const e = new Error('SKIP -- bot v' + BOT.BOT_VERSION + ' beside the suite has no verdict wait; this needs v0.6.204+'); e.skip = true; throw e; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms) => { const t = Date.now(); let v = fn(); while (!v && Date.now() - t < (ms || 3000)){ await sleep(20); v = fn(); } return v; };
  HB.reset([{ name: 'You' }, { name: 'Gatebot', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Gatebot', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}' }, undo: {} }; A.localTable = true; A.conv.tournament = false;
  HB.botcfgIn('', A.BOTCFG0);   // Standard 3 s, set on purpose (the seed until v2.6.178; since then a table starts Turn-based)
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Gatebot', paceMs: 0, askSecs: 20, transport: HB.dialFor(2, 'Gatebot'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  const dec0 = b.decide.bind(b);
  b.decide = (k, ctx) => { const d = dec0(k, ctx); return k === 'block-as-target' ? Object.assign({}, d, { block: true, bounce: false, why: 'the test: block' }) : d; };
  const logs = [], qs = []; const log0 = A.MP_HANDLERS.log, chat0 = A.MP_HANDLERS.chat;
  A.MP_HANDLERS.log = m => { logs.push({ t: Date.now(), who: m.who, txt: String(m.html || '').replace(/<[^>]*>/g, '') }); return log0(m); };
  A.MP_HANDLERS.chat = m => { if (m.who === 'Gatebot' && /add stealth, or say Pass/.test(String(m.msg || ''))) qs.push({ t: Date.now(), until: A.botPanelRead(b).until, msg: String(m.msg) }); return chat0(m); };
  try {
    await b.connect(); await until(() => HB.seats[2] && HB.seats[2].deck, 6000);
    assert(HB.startFor(2), 'dealt'); await sleep(300);
    const u = b.unc.shift(); b.board.push({ id: u.id, name: u.name, kind: 'crypt', zone: 'ready', x: 0, y: 0, locked: false, faceDown: false, blood: u.cap || 5, cap: u.cap || 5 }); b.hand.length = 0; b.push();
    A.hotBots[2] = b;
    A.clearTable({}); const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
    HB.turn(1); await sleep(150);
    let shown = null; A.showMenu = items => { shown = items; };
    A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub.find(x => x && x.label === 'Bleed 2').fn();
    const q = await until(() => qs[0], 10000);
    assert(q, 'the verdict question reached the client');
    assert(/\(3s \u2192 the block (succeeds|fails)\)$/.test(q.msg), 'it announces the seeded 3 s and what happens then: ' + q.msg);
    eq(q.until, null, 'when the question arrives no clock runs yet (bot v0.6.203 and older armed a wait when its line was QUEUED)');
    const st = await until(() => { const s = A.botPanelRead(b); return s.until != null ? s : null; }, 1000);
    assert(st, 'right after the question, the clock runs');
    eq(st.step, 'resolve-verdict');
    const left = st.until - q.t; assert(left >= 2700 && left <= 3300, 'the full 3 s count from the question (' + left + ' ms)');
    const vl = await until(() => logs.find(l => /^Block: Stealth \d+ vs Intercept -?\d+ \u2014 block (succeeds|fails)\.$/.test(l.txt)), 6000);
    assert(vl, 'on the clock the blocker declares the verdict');
    eq(vl.who, 'Gatebot'); assert(/^Block: Stealth 0 vs Intercept -?\d+ \u2014 block (succeeds|fails)\.$/.test(vl.txt), vl.txt);
    assert(vl.t - q.t >= 2800, 'not before its 3 s were up (' + (vl.t - q.t) + ' ms after the question)');
  } finally { delete A.hotBots[2]; b.close(); A.localTable = false; HB.reset([]); A.MP_HANDLERS.log = log0; A.MP_HANDLERS.chat = chat0; A.net.roster = []; A.net.hot = null; }
});
/* === v2.6.163 (the 16 Oct code review, finding 1; group A, on the owner's go): another player's name, clan and cards are escaped in attributes too === */
test('v2.6.163 escapeHtml escapes " and \' as well as & < > (and still takes null)', () => {
  eq(API.escapeHtml('a"b\'c<d>&e'), 'a&quot;b&#39;c&lt;d&gt;&amp;e');
  eq(API.escapeHtml(null), ''); eq(API.esc(undefined), '');
  eq(API.escapeHtml('Felix "Fix" Hessian'), 'Felix &quot;Fix&quot; Hessian', 'a card name with quotes (the Imbued carry them)');
});
test('v2.6.163 XSS: another player\'s name, clan and card fields reach no attribute raw, in any view (v2.6.162: a quote ended alt="..." -- the review ran script in a second tab through a board\'s clan, no click needed)', () => {
  const R = loadClient(CLIENT);
  const P1 = 'Q" data-pwn="1', P2 = "Q' data-pwn='1";   // no < or >: the server strips those, quotes it relayed (srv-2.6.46)
  R.net.status = 'in'; R.net.room = 'R'; R.net.you = 'Me'; R.net.started = true; R.net.turnSeat = 2;
  R.net.roster = [ { seat: 1, name: 'Me', vp: 0, online: true, host: true }, { seat: 2, name: P1, vp: 1, online: true }, { seat: 3, name: P2, vp: 0, online: false } ];
  R.net.watchers = 1; R.net.watcherList = [ { name: P1 } ];
  const card = (id, extra) => Object.assign({ id, name: P1, kind: 'crypt', zone: 'ready', x: 100, y: 60, blood: 2, owner: P1, controller: P2, counters: [P1] }, extra || {});
  const pub = clan => ({ pool: 30, clan, edge: false, counts: { hand: 7, library: 40, crypt: 8 }, bw: 1004, bh: 616,
    cards: [ card('c1'), card('c2', { kind: 'lib', host: 'c1', name: P2 }), card('c3', { zone: 'torpor' }) ] });
  R.net.boards = { 2: { who: P1, pub: pub(P1) }, 3: { who: P2, pub: pub(P2) } };
  const errs = [], run = (nm, fn) => { try { fn(); } catch (e) { errs.push(nm + ': ' + e.message); } };
  R.__htmlRec.start();
  for (const v of ['ov', 'l2', 'l4', 2, 3]){
    R.net.view = v;
    run('view ' + v, () => { if (v === 'ov') R.renderL3(); else if (v === 'l2') R.renderL2(); else if (v === 'l4') { R.renderL4(); R.updateL4Opponents(); R.renderL4Globes(); } else R.renderRemote(v); });
  }
  run('renderStats', () => R.renderStats()); run('renderLobby', () => R.renderLobby()); run('updateRoomBar', () => R.updateRoomBar());
  run('updateTurnText', () => R.updateTurnText()); run('sayBubble', () => R.sayBubble(P1, P1, 2, P1));
  run('previewRemote', () => R.previewRemote(card('c9'), { who: P1 }));
  const html = R.__htmlRec.stop();
  eq(errs.length, 0, 'every renderer ran under the harness: ' + errs.join(' | '));
  const bad = html.filter(h => /data-pwn=["']1/.test(h));
  const at = h => { const i = h.search(/data-pwn=["']1/); return h.slice(Math.max(0, i - 70), i + 14); };
  eq(bad.length, 0, 'a raw quote from another player reached the HTML: ' + bad.slice(0, 2).map(at).join(' || '));
  const all = html.join('\n');   // coverage: the sites the review named were drawn here -- escaped
  assert(/alt="Q&quot; data-pwn=&quot;1"/.test(all), 'a clan symbol\'s alt (the pool globe, the mat label), escaped');
  assert(/alt="Q&#39; data-pwn=&#39;1"/.test(all), 'the single-quote payload, escaped');
  assert(/title="Q&quot; data-pwn=&quot;1"/.test(all), 'a name in a title attribute (the stats row), escaped');
  assert(html.length >= 30, 'the renderers wrote HTML (' + html.length + ' writes)');
});
test('v2.6.163 the suite\'s log capture reads a line as the player does: an escaped apostrophe or quote decodes (a LIVE test failed whenever a real bot\'s hand held Wake with Evening\'s Freshness)', () => {
  const R = loadClient(CLIENT), L = captureLog(R);
  try { R.log('<b>' + R.esc("Wake with Evening's Freshness") + '</b> and <b>' + R.esc('Felix "Fix" Hessian') + '</b> & co', true); }
  finally { L.restore(); }
  assert(/Evening&#39;s/.test(L.lines[0]), 'the log line carries the entity (v2.6.163): ' + L.lines[0]);
  eq(L.text()[0], "Wake with Evening's Freshness and Felix \"Fix\" Hessian & co");
});
test('v2.6.163 a toast or a menu label is text: none is built with esc/escapeHtml (an escaped name read O&#39;Neil once quotes were escaped; the review found the log link\'s "⋖ Target:" row)', () => {
  const src = require('fs').readFileSync(CLIENT, 'utf8');
  const hits = src.match(/toast\([^;\n]*?(?:esc|escapeHtml)\(/g) || [];
  eq(hits.length, 0, 'toast() calls that escape: ' + hits.slice(0, 3).join(' | '));
  const labels = src.match(/\blabel\s*[:=]\s*[^,;\n]*?(?<![A-Za-z0-9_$.])(?:esc|escapeHtml)\(/g) || [];
  eq(labels.length, 0, 'menu labels built with escaping (renderItems sets textContent): ' + labels.slice(0, 3).join(' | '));
  const R = loadClient(CLIENT), el = { textContent: '', classList: { add(){}, remove(){} } };
  R.__doc._ids.toast = el;
  R.toast("O'Neil & Sons took a card back");
  eq(el.textContent, "O'Neil & Sons took a card back", 'toast() is textContent');
});

/* === v2.6.164 (group B of the 16 Oct code review; Johan 17 Oct: values below 0 too) === */
function sentLog(A){ const sent = []; A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) }; return sent; }
testA('v2.6.164 pass() only on your own turn, online: another seat\'s turn sends nothing and moves nothing (v2.6.163 logged "Turn passed." to the table and moved its own turn while the server refused); a held key passes once until the server\'s turn arrives', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m)); A.uiDialog = () => Promise.resolve(true);
  A.net.status = 'in'; A.net.deckUp = true; A.net.you = 'You'; A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Bo' }];
  const sent = sentLog(A); A.state.phase = -1; const t0 = A.state.turn;
  A.net.turnSeat = 2;
  await A.pass();
  eq(sent.filter(m => m.t === 'pass' || m.t === 'log').length, 0, 'nothing on the wire: ' + JSON.stringify(sent.map(m => m.t)));
  eq(A.state.turn, t0, 'the turn did not move here');
  assert(toasts.some(t => /not your turn/.test(t) && /Bo/.test(t)), 'the toast says whose turn it is: ' + toasts.join(' | '));
  A.net.turnSeat = 1; toasts.length = 0;
  await A.pass();
  eq(sent.filter(m => m.t === 'pass').length, 1, 'my turn: one pass');
  await A.pass(); await A.pass();
  eq(sent.filter(m => m.t === 'pass').length, 1, 'a held key: still one pass while it is on its way');
  A.MP_HANDLERS.turn({ t: 'turn', seat: 1, who: 'You' });
  await A.pass();
  eq(sent.filter(m => m.t === 'pass').length, 2, 'after the server\'s turn the next pass goes out');
  assert(A.net._passPending > 0, 'set up: a pass in flight');
  A.mpLeave();
  eq(A.net._passPending, 0, 'leaving the room drops the pass in flight (the next room starts clean)');
  A.net.ws = null; A.net.status = 'off';
});
testA('v2.6.164 pass() at a hotseat during a bot\'s turn does nothing (v2.6.163 passed for the bot and the sweep never ended)', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m)); A.uiDialog = () => Promise.resolve(true);
  const T = parityTable(A, [['You'], ['B2', true]]);
  A.state.phase = -1; const t0 = A.state.turn;
  A.net.turnSeat = 2;
  const p = A.pass();   // not awaited: v2.6.163 would hang in its sweep
  await new Promise(r => setTimeout(r, 30));
  eq(A.state.turn, t0, 'the turn did not move');
  assert(toasts.some(t => /B2 is playing/.test(t)), 'the toast names the bot: ' + toasts.join(' | '));
  await Promise.race([p, new Promise(r => setTimeout(r, 50))]);
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});
testA('v2.6.164 the hotseat bridge clears the table tally at every turn change and tells the bots, as the server does (v2.6.163 kept a bot\'s stealth 2 into the next turn: its next block read "Stealth 2 vs Intercept 1")', async () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = 2;
  T.from(2, { t: 'tally', mode: 'block', a: 2 });                   // B2 acts: stealth 2 on the table
  eq(T.HB.tally && T.HB.tally.a, 2, 'set up: a stealth 2 on the table'); eq(A.avr.mode, 'block', 'and on my screen');
  A.resolvePlayedActions();                                         // my screen closes its counter by itself (I am not the turn seat: nothing goes on the wire)
  eq(A.avr.mode, null, 'my counter is closed'); eq(T.HB.tally && T.HB.tally.a, 2, 'the table\'s is not');
  T.clear();
  const sw = A.hotRunBotTurns(2, 1);                                // the turn moves on to B3 (the seats after 2, up to 1)
  await new Promise(r => setTimeout(r, 30));
  eq(T.HB.tally, null, 'the bridge\'s tally is closed at the turn change (v2.6.163: tallyStaleClose saw no counter on my screen and sent nothing)');
  assert(T.got[3].some(m => m.t === 'tally' && m.mode === null), 'and the bot whose turn it is is told (the server\'s turnTallyClear shape)');
  T.from(3, { t: 'tally', mode: 'block', b: 1 });
  eq(T.HB.tally.a, 0, 'a fresh block starts at stealth 0'); eq(T.HB.tally.b, 1);
  T.from(3, { t: 'tally', mode: 'free', a: 1, b: 1 });             // a free counter is table state too
  eq(A.avr.mode, 'free', 'set up: a free counter on my screen');
  T.from(3, { t: 'pass' }); await sw;
  T.clear();
  const sw2 = A.hotRunBotTurns(1, 3);                               // the next turn change (B2's turn)
  await new Promise(r => setTimeout(r, 30));
  eq(T.HB.tally, null, 'a free counter is closed at the turn change as well (v2.6.163: tallyStaleClose skips free mode)'); eq(A.avr.mode, null, 'on my screen too');
  assert(T.got[2].some(m => m.t === 'tally' && m.mode === null), 'B2 is told');
  T.from(2, { t: 'pass' }); await sw2;
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});
test('v2.6.164 a hotseat hand-off restores the seat, it does not change its phase: the counter the reacting player opened survives the hand-back, the action stays played, the master bonus stays (v2.6.163: closed, resolved, 0)', () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const T = parityTable(A, [['Ann'], ['Bob'], ['B3', true]]);
  A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = 1; A.net.you = 'Ann';
  A.clearTable({ keepLog: true }); A.setPhase(1); A.snapshotPlayed();
  A.state.masterBonus = 1;
  const act = A.makeCard('Some Action', 'lib'); A.move(act, 'ready', { x: 100, y: 60, faceDown: false }); act.actSt = 'played';
  A.setActivePlayer(2, { quiet: true });
  assert(A.collectPlayed().some(x => x.c.name === 'Some Action'), 'Bob, reacting, sees Ann\'s action in the Played tray (v2.6.163 re-baselined it away)');
  A.avr = A.avrFresh('block'); A.avrAdjust('b', 2); T.HB.tallyIn('Bob', 2, { mode: 'block', a: 0, b: 2 }); T.clear();
  A.setActivePlayer(1, { quiet: true });
  eq(A.state.masterBonus, 1, 'Ann\'s master bonus is hers again');
  eq((A.state.cards.get(act.id) || {}).actSt, 'played', 'her action is still played');
  eq(A.avr.mode, 'block', 'Bob\'s block counter is still open'); eq(T.HB.tally && T.HB.tally.b, 2, 'on the bridge too');
  assert(!T.got[3].some(m => m.t === 'tally' && m.mode === null), 'no bot was told the counter closed');
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});
testA('v2.6.164 an oust reaches the server whatever the award setting: award:false when it is off (v2.6.163 sent nothing -- the seat stayed in the turn order); an older server, which would pay anyway, keeps v2.6.163\'s behaviour and the player is told', async () => {
  const A = loadClient(CLIENT); A.toast = () => {}; A.uiDialog = () => Promise.resolve(true);
  const sent = sentLog(A);
  A.net.status = 'in'; A.net.deckUp = true; A.net.roster = [{ seat: 1, name: 'Me' }, { seat: 2, name: 'Pred' }]; A.net.you = 'Me';
  A.clearTable({ keepLog: true }); A.move(A.makeCard('V', 'crypt'), 'ready', { x: 50, y: 50, faceDown: false });
  A.conv.poolToPredator = false;
  await A.ousted({});
  const b1 = sent.filter(m => m.t === 'bounty');
  eq(b1.length, 1, 'the oust is sent'); eq(b1[0].award, false, 'with award:false');
  sent.length = 0; A.conv.poolToPredator = true;
  A.move(A.makeCard('V2', 'crypt'), 'ready', { x: 60, y: 60, faceDown: false });
  await A.ousted({});
  const b2 = sent.filter(m => m.t === 'bounty');
  eq(b2.length, 1); assert(!('award' in b2[0]), 'the setting on: the plain bounty, as before');
  const L = captureLog(A);
  try {
    A.conv.poolToPredator = false; A.net.srvV = '2.6.47'; sent.length = 0;
    A.move(A.makeCard('V3', 'crypt'), 'ready', { x: 70, y: 70, faceDown: false }); await A.ousted({});
    eq(sent.filter(m => m.t === 'bounty').length, 0, 'an older server reads no `award` and would pay the full bounty: nothing is sent, as v2.6.163 (the review: a table that settles by hand was paid twice)');
    assert(L.text().some(t => /^The oust was not sent: this server \(v2\.6\.47\) pays the bounty with every oust, and your automatic award is off\. Leaving it to the table needs server v2\.6\.48 or newer; until then the host can pass your turns\.$/.test(t)), 'and the player is told why (' + JSON.stringify(L.text().slice(0, 3)) + ')');
    L.lines.length = 0; A.net.srvV = '2.6.48'; sent.length = 0;
    A.move(A.makeCard('V4', 'crypt'), 'ready', { x: 80, y: 80, faceDown: false }); await A.ousted({});
    eq(sent.filter(m => m.t === 'bounty' && m.award === false).length, 1, 'srv-2.6.48 reads the field: award:false goes out');
    assert(!L.text().some(t => /was not sent/.test(t)), 'and no note');
  } finally { L.restore(); }
  A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.164 the Block counter goes below 0 (the rulebook; Johan 17 Oct): the counter, an incoming tally, the bridge, the verdict line and its bubble -- votes and damage still stop at 0', () => {
  const A = loadClient(CLIENT);
  eq(A.tallyClamp('block', -3), -3); eq(A.tallyClamp('block', -120), -99); eq(A.tallyClamp('vote', -1), 0); eq(A.tallyClamp('combat', -1), 0); eq(A.tallyClamp('free', -1), 0);
  A.avr = A.avrFresh('block'); A.avrAdjust('b', -1);
  eq(A.avr.b, -1, 'the counter\'s minus goes below 0');
  A.avr = A.avrFresh('vote'); A.avrAdjust('a', -1);
  eq(A.avr.a, 0, 'a vote does not');
  A.MP_HANDLERS.tally({ t: 'tally', mode: 'block', a: 0, b: -1 });
  eq(A.avr.b, -1, 'an incoming block keeps its negative intercept');
  eq(A.AVR_DEFS.block.line(0, -1), 'Block: Stealth 0 vs Intercept -1 — block fails.', 'and the verdict follows the rule');
  assert(A.maybeVerdictPulse('Block: Stealth 0 vs Intercept -1 — block fails.', 'Bot', 2), 'the bubble reads a negative number (VERDICT_RE)');
  const T = parityTable(A, [['You'], ['B2', true]]);
  T.from(2, { t: 'tally', mode: 'block', b: -1 });
  eq(T.HB.tally.b, -1, 'the bridge keeps it'); assert(T.got[2].some(m => m.t === 'tally' && m.b === -1), 'and relays it to the bots');
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null; A.avr = A.avrFresh(null);
});
test('v2.6.164 the hotseat bridge relays boards as the server would: no deck name, no face-down card\'s name, no card outside the public zones -- a human\'s to the bots, a bot\'s to the human and the others (v2.6.163 relayed both raw)', () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]);
  A.clearTable({ keepLog: true }); A.state.deckName = 'My Secret Deck';
  const h = A.makeCard('Secret Vampire', 'crypt'); A.move(h, 'uncontrolled', { x: 30, y: 20, faceDown: true });
  const o = A.makeCard('Open Vampire', 'crypt'); A.move(o, 'ready', { x: 90, y: 20, faceDown: false });
  A.hotPushBoardNow();
  const pb = (T.got[2].filter(m => m.t === 'board').pop() || {}).pub || {};
  eq(pb.deckName, '', 'no deck name');
  const ch = (pb.cards || []).find(c => c.id === h.id), co = (pb.cards || []).find(c => c.id === o.id);
  assert(ch && ch.name === undefined, 'the face-down card carries no name'); eq(co && co.name, 'Open Vampire', 'a face-up card keeps its name');
  T.clear();
  T.from(2, { t: 'board', pub: { deckName: 'Bot Deck', pool: 30, cards: [{ id: 'b1', name: 'Hidden', kind: 'crypt', zone: 'uncontrolled', faceDown: true }, { id: 'b2', name: 'Shown', kind: 'crypt', zone: 'ready' }, { id: 'b3', name: 'InHand', kind: 'lib', zone: 'hand' }] } });
  const seen = (A.net.boards[2] || {}).pub || {};
  eq(seen.deckName, '', 'the human sees no bot deck name');
  eq((seen.cards || []).map(c => c.id + ':' + (c.name || '-')).join(','), 'b1:-,b2:Shown', 'no face-down name, no hand card');
  const relay = (T.got[3].filter(m => m.t === 'board').pop() || {}).pub || {};
  eq((relay.cards || []).map(c => c.id + ':' + (c.name || '-')).join(','), 'b1:-,b2:Shown', 'the other bot sees the same');
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});
testA('v2.6.164 my counter click survives a write that lands inside its 120 ms debounce (v2.6.163 replaced it and then sent the other side\'s numbers); leaving a hotseat table closes the counter', async () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const T = parityTable(A, [['You'], ['B2', true]]);
  A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = 1;
  T.from(2, { t: 'tally', mode: 'block', a: 0, b: 0 });
  A.avrAdjust('a', 1);
  T.from(2, { t: 'tally', mode: 'block', b: 1 });
  eq(A.avr.a, 1, 'my +1 stealth is still on my screen'); eq(A.avr.b, 1, 'beside the bot\'s +1 intercept');
  await new Promise(r => setTimeout(r, 250));
  eq(T.HB.tally.a, 1, 'and the debounce sent it'); eq(T.HB.tally.b, 1);
  eq(A._avrDirty, null, 'nothing left pending');
  A.avr = A.avrFresh('vote'); A.avr.a = 3;
  A.leaveHotseat();
  eq(A.avr.mode, null, 'no table, no counter (v2.6.163 kept a vote 3/1)');
  T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});

testA('v2.6.164 (the review) a pass that waited on the bots\' sweep does not outlive its table: leave mid-sweep and every later pass still works (the first build said "The bell is already ringing." until a reload)', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m)); A.uiDialog = () => Promise.resolve(true);
  const T = parityTable(A, [['You'], ['B2', true]]);
  A.offlineCfg = [{ name: 'You' }, { name: 'B2', botP: true }];
  A.state.phase = -1; A.net.turnSeat = 1;
  A.pass();                                                          // my turn: the sweep hands B2 the turn and waits for its pass
  await new Promise(r => setTimeout(r, 50));
  assert(T.got[2].some(m => m.t === 'turn'), 'set up: the bot holds the turn');
  eq(A.passBlockedWhy(), 'The bell is already ringing.', 'while the sweep runs, a second pass waits');
  A.leaveHotseat();                                                  // the human gives up on the slow bot
  eq(A._passBusy, 0, 'the table took its pass with it');
  eq(A.passBlockedWhy(), null, 'a solo table may pass');
  const t0 = A.state.turn; await A.pass();
  eq(A.state.turn, t0 + 1, 'and does');
});
test('v2.6.164 (the review) my seat is a seat I hold: an open seat keeps its leaver\'s name, so a name match must skip it (srv-2.6.48 vacates on a leave; the first build found the empty seat and refused my own pass)', () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  A.net.status = 'in'; A.net.you = 'P2';
  A.net.roster = [{ seat: 1, name: 'P1' }, { seat: 2, name: 'P2', vacant: true }, { seat: 3, name: 'P3' }, { seat: 4, name: 'P2' }];
  eq(A.mySeat(), 4, 'the seat P2 holds, not the open seat with the old name');
  eq(A.rosterMe().seat, 4);
  A.net.turnSeat = 4; eq(A.passBlockedWhy(), null, 'so my own turn is mine');
  A.net.roster = [{ seat: 1, name: 'P1' }, { seat: 2, name: 'P2', vacant: true }];
  eq(A.mySeat(), 0, 'a spectator whose old seat is open holds no seat');
  A.net.status = 'off'; A.net.roster = [];
});
testA('v2.6.164 (the review) the unsent-click memory lives only while a send is pending: a spectator\'s click, a resolve inside the debounce, a mode change and a turn change all end it (the first build froze later counters and wrote them back over the table)', async () => {
  const A = loadClient(CLIENT); A.toast = () => {}; A.uiDialog = () => Promise.resolve(true);
  A.net.status = 'in'; A.net.deckUp = true; A.net.roster = [{ seat: 1, name: 'Ann' }, { seat: 2, name: 'Bob' }];
  let sent = sentLog(A);
  // a referee / spectator: the click is never sent, so it is never "unsent"
  A.net.spect = true; A.net.you = 'Ref';
  A.MP_HANDLERS.tally({ t: 'tally', who: 'Ann', mode: 'block', a: 0, b: 0 });
  A.avrAdjust('a', 1);
  eq(A._avrDirty, null, 'no memory for a click that is never sent');
  A.MP_HANDLERS.tally({ t: 'tally', who: 'Ann', mode: 'block', a: 3, b: 0 });
  eq(A.avr.a, 3, 'the table\'s 3 shows (the first build kept the stray 1)');
  // a seated player clicks and resolves at once
  A.net.spect = false; A.net.you = 'Bob'; A.net.turnSeat = 1;
  A.MP_HANDLERS.tally({ t: 'tally', who: 'Ann', mode: null, a: 0, b: 0 });
  A.MP_HANDLERS.tally({ t: 'tally', who: 'Ann', mode: 'block', a: 0, b: 0 });
  A.avrAdjust('b', 1);
  assert(A._avrDirty && A._avrDirty.b === 1, 'set up: a click waiting for its send');
  A.avrResolve();
  eq(A._avrDirty, null, 'the resolve drops the pending send and what it carried');
  for (const m of [{ a: 0, b: 0 }, { a: 1, b: 0 }, { a: 1, b: 1 }, { a: 1, b: 2 }]) A.MP_HANDLERS.tally(Object.assign({ t: 'tally', who: 'Cy', mode: 'block' }, m));
  eq(A.avr.b, 2, 'a later block shows the table\'s 2 (the first build kept 1)');
  sent.length = 0; A.avrAdjust('a', 1);
  await new Promise(r => setTimeout(r, 250));
  const push = sent.filter(m => m.t === 'tally').pop();
  assert(push && push.a === 2 && push.b === 2, 'my next push carries the table\'s intercept, not my old 1: ' + JSON.stringify(push));
  // a mode change in the message ends the memory
  A.avrAdjust('a', 1); A.MP_HANDLERS.tally({ t: 'tally', who: 'Cy', mode: 'vote', a: 4, b: 0 });
  eq(A._avrDirty, null, 'a mode change ends it'); eq(A.avr.a, 4);
  // a click older than the debounce is no longer "unsent"
  A.MP_HANDLERS.tally({ t: 'tally', who: 'Cy', mode: 'block', a: 0, b: 0 });
  A.avrAdjust('a', 1); A._avrDirty.at -= 1000;
  A.MP_HANDLERS.tally({ t: 'tally', who: 'Cy', mode: 'block', a: 0, b: 1 });
  eq(A.avr.a, 0, 'a stale memory does not override the table');
  A.avrSendCancel(); A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
  // at a hotseat the turn change cancels a pending send, so the old counter cannot ride into the next turn
  const B = loadClient(CLIENT); B.toast = () => {};
  const T = parityTable(B, [['You'], ['B2', true]]);
  B.conv.tournament = false; B.net.helperPolicy = null; B.net.turnSeat = 1;
  T.from(2, { t: 'tally', mode: 'block', a: 2 });
  B.avrAdjust('b', 1);
  B.hotTurnTallyClear();
  await new Promise(r => setTimeout(r, 250));
  eq(T.HB.tally, null, 'the turn change closed the table tally, and no late debounced push reopened it');
  B.localTable = false; T.HB.reset([]); B.net.roster = []; B.net.hot = null;
});
test('v2.6.164 (the review) the first human\'s turn after the opening sweep starts clean, as every later turn does: the bridge\'s tally closes and the bots are told', () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const T = parityTable(A, [['B1', true], ['You']]);
  A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = 1;
  T.from(1, { t: 'tally', mode: 'block', a: 2 });                    // the sweep's last bot left a stealth on the table
  T.clear();
  A.hotFirstHumanTurn(2);
  eq(A.net.turnSeat, 2); eq(T.HB.tally, null, 'closed');
  assert(T.got[1].some(m => m.t === 'tally' && m.mode === null), 'and the bot is told');
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});
testA('v2.6.164 (the review) at a hotseat an un-oust takes back the VP its oust paid, as srv-2.6.48 does, and an oust pays once', async () => {
  const A = loadClient(CLIENT); A.toast = () => {}; A.uiDialog = () => Promise.resolve(true);
  const T = parityTable(A, [['Ann'], ['Bob'], ['B3', true]]);
  A.conv.poolToPredator = true; A.net.turnSeat = 1; A.net.you = 'Bob';
  A.clearTable({ keepLog: true }); A.move(A.makeCard('V', 'crypt'), 'ready', { x: 50, y: 50, faceDown: false });
  await A.ousted({});
  const ann = A.net.roster.find(q => q.name === 'Ann'), bob = A.net.roster.find(q => q.name === 'Bob');
  eq(ann.vp, 1, 'Bob falls: Ann, his predator, gets the VP'); eq(bob.vpSeat, 1, 'remembered');
  A.move(A.makeCard('V2', 'crypt'), 'ready', { x: 60, y: 60, faceDown: false });
  await A.ousted({});
  eq(ann.vp, 1, 'a second oust of an ousted seat pays nothing');
  A.unoustHot();
  eq(bob.out, false); eq(ann.vp, 0, 'the un-oust takes the VP back'); eq(bob.vpSeat, 0);
  A.hostOustHot(3); const b3 = A.net.roster.find(q => q.seat === 3);
  eq(bob.vp, 1, 'B3 falls: Bob, its live predator, is paid');
  A.hostUnoustHot(3); eq(bob.vp, 0, 'the host\'s un-oust takes it back'); eq(b3.vpSeat, 0);
  A.localTable = false; T.HB.reset([]); A.net.roster = []; A.net.hot = null;
});

/* ---------- v2.6.165: group C of the 16 Oct code review (robustness) ---------- */
function serverTable(names){   // the real server + N real clients over fake sockets: frames decoded, each side's input delivered on setImmediate
  const { loadServer } = require('./elysium-test-harness.js');
  const S = loadServer(require('path').join(__dirname, 'elysium-server.js'));
  const sent = {};
  const decode = (buf, cb) => { const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf); let i = 0;
    while (i < b.length){ const op = b[i] & 0x0f, l7 = b[i + 1] & 0x7f; let off = i + 2, len = l7;
      if (l7 === 126){ len = b.readUInt16BE(i + 2); off = i + 4; } else if (l7 === 127){ len = Number(b.readBigUInt64BE(i + 2)); off = i + 10; }
      if (op === 1) cb(b.slice(off, off + len).toString('utf8')); i = off + len; } };
  const wire = (A, name, ip) => {   // a fresh socket for client A: what the server writes reaches A, what A sends reaches the server on it
    const conn = { ip, sock: null };
    conn.sock = { destroyed: false, writable: true, dead: false, write(buf){ if (!this.dead) decode(buf, txt => setImmediate(() => { try { A.mpOnMsg(txt); } catch (e) {} })); return true; }, end(){}, destroy(){ this.destroyed = true; }, on(){}, once(){} };
    A.net.ws = { readyState: 1, send(j){ const m = JSON.parse(j); (sent[name] = sent[name] || []).push(m.t); setImmediate(() => S.handle(conn, j)); }, close(){} };
    return conn;
  };
  const C = names.map((name, i) => {
    const A = loadClient(CLIENT); A.toast = () => {}; A.uiDialog = () => Promise.resolve(true);
    const conn = wire(A, name, '10.7.0.' + (i + 1));
    A.net.addr = 'x'; A.net.you = name;
    return { A, conn, name };
  });
  S.handle(C[0].conn, JSON.stringify({ t: 'create', room: 'QT', name: names[0], pass: '' }));
  C.slice(1).forEach((c, i) => setTimeout(() => S.handle(c.conn, JSON.stringify({ t: 'join', room: 'QT', name: c.name, pass: '' })), 30 * (i + 1)));
  return { S, C, sent, wire };
}
testA('v2.6.165 (C-12/13) a quiet table sends nothing: in the Structured view a received board no longer sends ours back, and an open hand is not re-sent to its grantees on every render (v2.6.164: about one board a second per client, and the hand to every grantee with each)', async () => {
  const { C, sent } = serverTable(['Anna', 'Bob', 'Cleo']);
  await new Promise(r => setTimeout(r, 300));
  C.forEach(c => { c.A.net.view = 'l2'; for (let k = 0; k < 3; k++){ const v = c.A.makeCard('Vamp ' + k, 'crypt'); c.A.move(v, 'ready', { x: 100 + 90 * k, y: 60, faceDown: false }); v.blood = 3; } });
  C[0].A.state.openHand = [2, 3];
  for (let t = 0; t < 50 && !C.every(c => (sent[c.name] || []).includes('board')); t++) await new Promise(r => setTimeout(r, 100));   // the setup's own pushes go out
  assert(C.every(c => (sent[c.name] || []).includes('board')), 'set up: every seat sent its board: ' + JSON.stringify(sent));
  await new Promise(r => setTimeout(r, 1200));                     // ...and land everywhere
  assert((sent.Anna || []).filter(t => t === 'openHand').length >= 2, 'set up: the hand reached both grantees');
  for (const k in sent) sent[k].length = 0;
  await new Promise(r => setTimeout(r, 2600));                     // nobody touches anything
  C.forEach(c => eq((sent[c.name] || []).filter(t => t === 'board').length, 0, c.name + ' sends no board while the table is quiet'));
  eq((sent.Anna || []).filter(t => t === 'openHand').length, 0, 'and Anna no open hand');
  const h = C[0].A.makeCard('New Card', 'lib'); C[0].A.move(h, 'hand', {});
  await new Promise(r => setTimeout(r, 900));
  eq((sent.Anna || []).filter(t => t === 'openHand').length, 2, 'a real change of the hand reaches each grantee once');
  C.forEach(c => { c.A.net.ws = null; c.A.net.status = 'off'; });
});
test('v2.6.165 (C-13) a roster re-sends the standing hands: to a seat that came back, and all of them when no seat changed (a token rejoin that only swaps the socket, a reload, a new spectator) -- never to an absent seat, and a flapping connection costs one message per return', () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const sent = sentLog(A);
  A.net.status = 'in'; A.net.you = 'Ann';
  const R = (bob, cy) => [{ seat: 1, name: 'Ann', online: true }, { seat: 2, name: 'Bob', online: bob }, { seat: 3, name: 'Cy', online: cy }];
  A.MP_HANDLERS.joined({ t: 'joined', room: 'QR', token: 't', you: 'Ann', seat: 1, players: R(true, true), srv: '2.6.49' });
  A.state.openHand = [2];
  sent.length = 0;
  A.refreshOpenHands(); A.refreshOpenHands();
  const oh = () => sent.filter(m => m.t === 'openHand');
  eq(oh().length, 1, 'sent once, not once per call');
  A.MP_HANDLERS.roster({ t: 'roster', players: R(false, true) }); eq(oh().length, 1, 'Bob drops: nothing goes to an absent seat');
  A.MP_HANDLERS.roster({ t: 'roster', players: R(true, true) }); eq(oh().length, 2, 'Bob is back: the hand goes to him again'); eq(oh()[1].to, 2);
  A.MP_HANDLERS.roster({ t: 'roster', players: R(true, true) }); eq(oh().length, 3, 'a roster in which no seat changed re-sends it (a token rejoin swaps the socket and the roster comes out the same; a reload)');
  A.MP_HANDLERS.roster({ t: 'roster', players: R(true, false) }); eq(oh().length, 3, 'a roster where only a seat without a grant changed sends nothing');
  assert(oh().every(m => m.to === 2), 'only ever to the grantee: ' + JSON.stringify(oh().map(m => m.to)));
  A.state.openHand = [2, 3]; A.MP_HANDLERS.roster({ t: 'roster', players: R(true, true) }); sent.length = 0;
  for (let k = 0; k < 3; k++){ A.MP_HANDLERS.roster({ t: 'roster', players: R(false, true) }); A.MP_HANDLERS.roster({ t: 'roster', players: R(true, true) }); }
  eq(JSON.stringify(oh().map(m => m.to)), '[2,2,2]', 'Bob\'s connection flaps three times: three messages, all to him (re-sending every grant on every roster cost two per flap per grant)');
  A.state.openHand = ['all']; sent.length = 0;
  A.MP_HANDLERS.roster({ t: 'roster', players: R(true, true), watchers: 2, watcherList: [{ name: 'Wes' }] });
  eq(JSON.stringify(oh().map(m => m.to)), '["all"]', 'an open hand to all goes out once more when a spectator arrives (no seat changed)');
  A.state.openHand = []; sent.length = 0;
  A.MP_HANDLERS.roster({ t: 'roster', players: R(true, true) }); eq(oh().length, 0, 'no grant, nothing');
  A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
});
testA('v2.6.165 (C-13) over the real server: a spectator who arrives after an open hand to all sees it, and a grantee whose socket a token rejoin swapped sees the hand as it is now (the first v2.6.165 build: neither)', async () => {
  const { S, C, wire } = serverTable(['Anna', 'Bob']);
  const wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(300);
  const [an, bob] = C;
  for (const n of ['Govern the Unaligned', 'Deflection']) an.A.move(an.A.makeCard(n, 'lib'), 'hand', {});
  an.A.openHandGrant('all');
  await wait(200);
  eq(((bob.A.net.openHandFrom || {})[1] || []).length, 2, 'set up: Bob sees two cards');
  const cleo = loadClient(CLIENT); cleo.toast = () => {}; cleo.uiDialog = () => Promise.resolve(true);
  const cc = wire(cleo, 'Cleo', '10.7.0.9'); cleo.net.addr = 'x'; cleo.net.you = 'Cleo';
  S.handle(cc, JSON.stringify({ t: 'join', room: 'QT', name: 'Cleo', pass: '', spect: true }));
  await wait(300);
  eq(((cleo.net.openHandFrom || {})[1] || []).length, 2, 'the spectator who came later sees Anna\'s open hand');
  bob.conn.sock.dead = true;                                       // Bob's socket dies without a close the server sees
  an.A.move(an.A.makeCard('Bum\'s Rush', 'lib'), 'hand', {});
  await wait(900);                                                 // the changed hand went out -- and reached nobody on Bob's side
  eq(((bob.A.net.openHandFrom || {})[1] || []).length, 2, 'set up: Bob missed the change');
  const nc = wire(bob.A, 'Bob', '10.7.0.2');
  S.handle(nc, JSON.stringify({ t: 'join', room: 'QT', token: bob.A.net.token, pass: '' }));
  await wait(400);
  eq(((bob.A.net.openHandFrom || {})[1] || []).length, 3, 'after the token rejoin Bob sees the hand as it is now');
  [an, bob].forEach(c => { c.A.net.ws = null; c.A.net.status = 'off'; }); cleo.net.ws = null; cleo.net.status = 'off';
});
testA('v2.6.165 (C-14/15) a reconnect gets back in and loses nothing silently: the rejoin carries the server password, a chat line waits and goes out after it, a pass / draw / oust is refused out loud, the board goes out again, the retries back off', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m)); A.uiDialog = () => Promise.resolve(true);
  A.__doc._ids.mpSrvPass = { value: 'door' };
  eq(A.mpSrvPassNow(), 'door'); eq(A.net.srvPass, 'door', 'kept in memory for the reconnect');
  let sent = sentLog(A); A.net.room = 'QR'; A.net.token = 'tok1';
  A.mpRejoin();
  const j = sent.pop(); eq(j.t, 'join'); eq(j.token, 'tok1'); eq(j.srvPass, 'door', 'the rejoin carries it (v2.6.164 sent none: a --server-pass server refused the rejoin and the client gave the session up)');
  A.net.chat = true; A.net.you = 'Ann'; A.net.roster = [{ seat: 1, name: 'Ann', online: true }, { seat: 2, name: 'Bob', online: true }];
  // the board sent just before the drop dies in flight with the socket
  A.net.status = 'in'; A.net.ws = { readyState: 1, send(){} };
  assert(A.mpSendBoard(), 'set up: a board goes out just before the drop'); assert(!A.mpSendBoard(), 'set up: an unchanged board is not sent twice');
  // the connection drops
  A.net.status = 're'; A.net.ws = { readyState: 3, send(){ throw new Error('closed'); } };
  A.chatSendLine('still here?');
  eq((A.net.outbox || []).length, 1, 'the chat line waits (v2.6.164 dropped it without a word)');
  eq(A.passBlockedWhy(), 'Reconnecting — pass once the connection is back.', 'a pass is refused, not played locally');
  const t0 = A.state.turn; await A.pass(); eq(A.state.turn, t0, 'the turn did not move here');
  toasts.length = 0; await A.drawCard();
  assert(toasts.some(t => /^Reconnecting — draw once the connection is back\.$/.test(t)), 'a draw is refused out loud: ' + toasts.join(' | '));
  toasts.length = 0; await A.ousted({});
  assert(toasts.some(t => /oust once the connection is back/.test(t)), 'so is an oust');
  // back in
  sent = sentLog(A);
  const L = captureLog(A);
  try {
    A.MP_HANDLERS.joined({ t: 'joined', room: 'QR', token: 'tok1', you: 'Ann', seat: 1, players: A.net.roster, srv: '2.6.49' });
    const chat = sent.find(m => m.t === 'chat'); assert(chat && chat.msg === 'still here?', 'the waiting line goes out after the rejoin: ' + JSON.stringify(sent.map(m => m.t)));
    eq((A.net.outbox || []).length, 0);
    assert(L.text().some(t => t === '1 chat line sent after the reconnect.'), 'and the player is told');
    await new Promise(r => setTimeout(r, 750));
    assert(sent.some(m => m.t === 'board'), 'the board goes out again after the rejoin although it did not change (the last send died with the socket, so the server may hold an older one)');
  } finally { L.restore(); }
  for (const [n, lo, hi] of [[1, 2000, 3000], [6, 2000, 3000], [12, 2000, 3000], [13, 4000, 6000], [14, 8000, 12000], [15, 12000, 18000], [40, 12000, 18000]])   // every 2.5 s through the server's 30 s reconnect window, then backing off
    for (let k = 0; k < 20; k++){ const d = A.mpRetryDelay(n); assert(d >= lo && d <= hi, 'retry ' + n + ' waits ' + lo + '-' + hi + ' ms, got ' + d); }
  A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
});
test('v2.6.165 (C-16) saved decks: 60 of them, a dropped one is named, a full storage is said (v2.6.164 kept 24 and dropped the oldest without a word, and swallowed a storage error)', () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  eq(A.DECKS_MAX, 60);
  for (let i = 0; i < 60; i++) A.storeDeck('Deck ' + i, 'Crypt\n1x V\nLibrary\n1x C\n');
  eq(A.loadDecks().length, 60); eq(toasts.length, 0, 'no warning while there is room');
  A.storeDeck('Deck 60', 'Crypt\n1x V\nLibrary\n1x C\n');
  eq(A.loadDecks().length, 60);
  assert(toasts.some(t => /oldest, “Deck 0”, was removed/.test(t)), 'the dropped deck is named: ' + toasts.join(' | '));
  assert(!A.loadDecks().some(d => d.name === 'Deck 0'), 'and it is the oldest that went');
  toasts.length = 0; A.storeDeck('Deck 62', 'Crypt\n1x V\nLibrary\n1x C\n', null, 'Saved "Deck 62" to your decks.');
  eq(JSON.stringify(toasts), JSON.stringify(['Saved "Deck 62" to your decks. The deck list holds 60 decks, so the oldest, “Deck 1”, was removed.']), 'a caller\'s success line carries the drop (the Deck Lab\'s own toast covered it)');
  const realSet = A.__ls.setItem; A.__ls.setItem = (k, v) => { if (k === 'elysium.decks') throw new Error('QuotaExceededError'); return realSet(k, v); };
  toasts.length = 0;
  eq(A.storeDeck('Deck 61', 'x', null, 'Saved "Deck 61" to your decks.'), false, 'a refused write is reported');
  assert(toasts.some(t => /storage is full/.test(t)), 'and said: ' + toasts.join(' | '));
  assert(!toasts.some(t => /^Saved/.test(t)), 'and no success line covers it');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/const _ok=storeDeck\(finalName, deckToText\(\{\.\.\.parsed, name:finalName\}\), deckEra\(\), 'Saved "'\+finalName\+'" to your decks — pick it in the lobby\.'\);[^\n]*\n  if\(!_ok\) return;/.test(html), 'the Deck Lab passes its line to storeDeck and stops on a refused write (its own toast covered the warnings)');
  A.__ls.setItem = realSet;
});
test('v2.6.165 (C-16) a full storage does not lose the game save silently: stale saves of other rooms go first, then the turn history shrinks, and the player is told once (v2.6.164 swallowed the error)', () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  const ls = A.__ls, now = Date.now(), realSet = ls.setItem;
  ls.setItem('elysium.game::OldRoom::Ann', JSON.stringify({ t: now - 20 * 86400000, cards: [] }));
  ls.setItem('elysium.game::Recent::Ann', JSON.stringify({ t: now - 86400000, cards: [] }));
  ls.setItem('elysium.decks', '[]');
  A.clearTable({}); A.move(A.makeCard('V', 'crypt'), 'ready', { x: 10, y: 10, faceDown: false });
  A.state.turnLogs = Array.from({ length: 120 }, (_, i) => ({ turn: i + 1, lines: ['line '.repeat(40)] }));
  const LIMIT = A.serializeGame(40).length + 50;                   // the "quota": room for 40 turns of history, not 120
  ls.setItem = (k, v) => { if (String(v).length > LIMIT) throw new Error('QuotaExceededError'); return realSet(k, v); };
  A.saveEnabled = true; A.saveDirty = true; A.flushSave();
  const saved = JSON.parse(ls.getItem('elysium.game') || 'null');
  assert(saved && saved.turnLogs.length === 40, 'saved with the last 40 turns: ' + (saved && saved.turnLogs.length));
  eq(saved.turnLogs[0].turn, 81, 'the newest ones');
  eq(ls.getItem('elysium.game::OldRoom::Ann'), null, 'a stale save of another room went first');
  assert(ls.getItem('elysium.game::Recent::Ann'), 'a recent one stays');
  eq(toasts.filter(t => /storage is full/.test(t)).length, 1, 'told once');
  A.saveDirty = true; A.flushSave();
  eq(toasts.filter(t => /storage is full/.test(t)).length, 1, 'and not again');
  ls.setItem = () => { throw new Error('QuotaExceededError'); };
  const B = loadClient(CLIENT); const bt = []; B.toast = m => bt.push(String(m)); B.__ls.setItem = () => { throw new Error('QuotaExceededError'); };
  B.clearTable({}); B.move(B.makeCard('V', 'crypt'), 'ready', { x: 10, y: 10, faceDown: false });
  B.saveEnabled = true; B.saveDirty = true; B.flushSave();
  assert(bt.some(t => /could not be saved in the browser/.test(t)), 'nothing fits at all: said so: ' + bt.join(' | '));
  ls.setItem = realSet;
});
test('v2.6.165 (review) the save rescue: only a full storage runs it, the offline game\'s save is never "another room\'s", and a total failure is said even after the milder note', () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  const ls = A.__ls, realSet = ls.setItem, now = Date.now();
  ls.setItem('elysium.game', JSON.stringify({ t: now - 30 * 86400000, cards: [] }));
  ls.setItem('elysium.game::Old::Ann', JSON.stringify({ t: now - 30 * 86400000, cards: [] }));
  A.net.room = 'Live'; A.net.you = 'Ann';
  A.clearTable({}); A.move(A.makeCard('V', 'crypt'), 'ready', { x: 10, y: 10, faceDown: false });
  ls.setItem = (k, v) => { if (k === 'elysium.game::Live::Ann') throw new TypeError('a bug elsewhere'); return realSet(k, v); };
  A.saveEnabled = true; A.saveDirty = true; A.flushSave();
  assert(ls.getItem('elysium.game::Old::Ann'), 'another error deletes nothing (the first build ran the rescue on any error)');
  eq(toasts.filter(t => /storage is full/.test(t)).length, 0, 'and claims no full storage');
  A.state.turnLogs = Array.from({ length: 60 }, (_, i) => ({ turn: i + 1, lines: ['x '.repeat(50)] }));
  const LIMIT = A.serializeGame(40).length + 50;
  ls.setItem = (k, v) => { if (String(v).length > LIMIT) throw new Error('QuotaExceededError'); return realSet(k, v); };
  A.saveDirty = true; A.flushSave();
  eq(ls.getItem('elysium.game::Old::Ann'), null, 'another room\'s stale save goes');
  assert(ls.getItem('elysium.game'), 'the offline game\'s save stays, however old');
  eq(toasts.filter(t => /with only its last 40 turns/.test(t)).length, 1, 'the milder note');
  ls.setItem = () => { throw new Error('QuotaExceededError'); };
  A.saveDirty = true; A.flushSave();
  eq(toasts.filter(t => /could not be saved in the browser/.test(t)).length, 1, 'a total failure after the milder note is still said (one flag silenced it)');
  eq(A.isQuotaErr({ name: 'QuotaExceededError' }), true); eq(A.isQuotaErr({ name: 'NS_ERROR_DOM_QUOTA_REACHED', code: 1014 }), true); eq(A.isQuotaErr({ name: 'Error', message: "Failed to execute 'setItem' on 'Storage': Setting the value of 'x' exceeded the quota." }), true); eq(A.isQuotaErr(new TypeError('x')), false); eq(A.isQuotaErr(new TypeError('not a quota problem')), false);
  ls.setItem = realSet; A.net.room = null; A.net.you = null;
});
testA('v2.6.165 (review) a local game started while an online table is reconnecting leaves that table: its retry stops, its queued chat is not posted later, and the local pass and chat work (the first build refused them for as long as the retries ran)', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  A.net.status = 're'; A.net.room = 'R'; A.net.token = 'tok'; A.net.you = 'Ann'; A.net.addr = 'x';
  let fired = false; A.net.retry = setTimeout(() => { fired = true; }, 40);
  A.net.ws = { readyState: 3, send(){}, close(){} };
  A.net.outbox = [{ t: 'chat', msg: 'hi' }];
  A.net.helperPolicy = { tournament: true, allowLocal: false }; A.net.rtarget = { seat: 2, cid: 'c3', name: 'X' }; A.net.matchEnd = Date.now() + 600000; A.hotHoldBy.add('Bob');
  const L = captureLog(A);
  try {
    A.startHotseat([{ name: 'Ann' }, { name: 'Bob' }], 'structured');
    eq(A.net.helperPolicy, null, 'the online room\'s helper lock does not rule the local table'); eq(A.net.rtarget, null, 'nor its target'); eq(A.net.matchEnd, null, 'nor its match clock'); eq(A.hotHoldBy.size, 0, 'nor a hold by one of its players');
    eq(A.net.status, 'off', 'the lost table is left'); eq(A.net.token, null);
    eq((A.net.outbox || []).length, 0, 'its queued chat is dropped, not posted into it later');
    assert(L.text().some(t => /^The online table you lost was left for this game — 1 chat line written meanwhile was not sent\./.test(t)), 'and the player is told: ' + JSON.stringify(L.text().slice(-3)));
  } finally { L.restore(); }
  await new Promise(r => setTimeout(r, 80));
  eq(fired, false, 'the pending retry was cancelled');
  A.net.status = 're';                                             // even with the flag still set by a late socket close
  eq(A.mpReconnecting(), false, 'a local table is never "reconnecting"');
  eq(A.passBlockedWhy(), null, 'the local pass is not refused');
  toasts.length = 0; A.chatSendLine('hold on'); eq((A.net.outbox || []).length, 0, 'local chat goes to the table, not into an outbox');
  eq(toasts.filter(t => /^Reconnecting/.test(t)).length, 0);
  A.net.status = 'off'; A.leaveHotseat();
});
test('v2.6.165 (review) reconnect odds and ends: mpRetryNow never sends a second join, a refused rejoin says what happened to the queued chat, and the remembered server password stays with its server', () => {
  const prevWS = global.WebSocket; const made = [];
  global.WebSocket = function (url) { made.push(url); this.readyState = 0; this.send = () => {}; this.close = () => { this.readyState = 3; }; };
  try {
    const A = loadClient(CLIENT); A.toast = () => {};
    A.net.status = 're'; A.net.room = 'R'; A.net.token = 'tok'; A.net.addr = 'host:8123'; A.net.sec = false; A.net.you = 'Ann';
    const sent = []; A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)), close(){} };
    A.mpRejoin(); A.mpRetryNow();
    eq(sent.filter(m => m.t === 'join').length, 1, 'an open socket waiting for its joined gets no second join (the server announced the reconnect twice)');
    A.net.ws = { readyState: 0, send(){}, close(){} }; A.mpRetryNow(); eq(made.length, 0, 'no new socket while one connects');
    A.net.ws = { readyState: 3, send(){}, close(){} }; A.net.retryN = 5; A.mpRetryNow(); A.mpRetryNow();
    eq(made.length, 1, 'after a failed attempt: exactly one new socket'); eq(A.net.retryN, 0, 'and the back-off starts over');
    const L = captureLog(A);
    try {
      A.net.status = 're'; A.net.outbox = [{ t: 'chat', msg: 'a' }, { t: 'chat', msg: 'b' }];
      A.MP_HANDLERS.err({ t: 'err', msg: 'This server requires a password.' });
      assert(L.text().some(t => t === '2 chat lines written while reconnecting could not be sent.'), 'a refused rejoin says so: ' + JSON.stringify(L.text().slice(-3)));
      eq((A.net.outbox || []).length, 0);
    } finally { L.restore(); }
    const B = loadClient(CLIENT); B.toast = () => {};
    B.__doc._ids.mpSrvPass = { value: 'door' }; B.net.addr = 'a.example:8123';
    eq(B.mpSrvPassNow(), 'door');
    B.__doc._ids.mpSrvPass.value = '';                                // Lite empties the hidden field
    eq(B.mpSrvPassNow(), undefined, 'the hello carries what the field says'); eq(B.net.srvPass, 'door', 'the reconnect keeps it for the same server');
    let s2 = sentLog(B); B.net.room = 'R'; B.net.token = 't'; B.mpRejoin(); eq(s2.pop().srvPass, 'door');
    B.net.addr = 'b.example:8123'; s2 = sentLog(B); B.mpRejoin(); eq(s2.pop().srvPass, undefined, 'never to another server');
    B.mpSrvPassNow(); eq(B.net.srvPass, '', 'an empty field on another server forgets it');
    B.net.ws = null; A.net.ws = null;
  } finally { global.WebSocket = prevWS; }
});
testA('v2.6.165 (review) while reconnecting, every move that needs the server is refused out loud instead of running its offline path: a card back to the deck (it was lost), a shuffle, the pile tools, a roll, the Edge, a give, an undone draw, a reveal, a revoke, a recall', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m)); A.uiDialog = () => Promise.resolve(true);
  A.net.status = 're'; A.net.room = 'R'; A.net.you = 'Ann'; A.net.deckUp = true; A.net.libN = 40; A.net.cryptN = 8;
  A.net.ws = { readyState: 3, send(){ throw new Error('closed'); }, close(){} };
  A.net.roster = [{ seat: 1, name: 'Ann', online: true }, { seat: 2, name: 'Bob', online: true }];
  const c = A.makeCard('Some Card', 'lib'); A.move(c, 'hand', {});
  eq(A.move(c, 'library', {}), false, 'a card back to the library is refused'); eq(c.zone, 'hand', 'and stays in the hand (v2.6.164 put it in a pile the table never sees)');
  A.returnToPile(c, 'top'); eq(c.zone, 'hand', 'so does Return to the deck');
  A.state.selected.add(c.id); A.groupShuffleIn(); eq(c.zone, 'hand', 'and a group shuffle-in'); A.state.selected.clear();
  const pool0 = A.state.pool, edge0 = A.state.edge;
  const L = captureLog(A);
  try {
    A.shuffleZone('library'); A.burnTopLibrary(); A.discardTopLibrary(); A.flipCoin(); A.rollDie(6); A.browse('library'); A.influencePaid(); A.toggleEdge();
    eq(L.text().length, 0, 'no line about a shuffle or a roll only this screen saw: ' + JSON.stringify(L.text()));
  } finally { L.restore(); }
  eq(A.state.pool, pool0, 'no pool spent'); eq(A.state.edge, edge0, 'the Edge did not move');
  A.giveTo(2, null, null, 0, 0, c); eq(A.net.giving || null, null, 'no give left pending'); eq(c.zone, 'hand');
  const L2 = captureLog(A);
  try {
    A.state.drawHistory.push(c.id); A.undoDraw(); eq(A.state.drawHistory.length, 1, 'Undo draw keeps its history'); eq(c.zone, 'hand');
    A.undoStack.push(A.UNDO_DRAW); A.undo(); eq(A.undoStack[A.undoStack.length - 1], A.UNDO_DRAW, 'the Undo button\'s draw step stays on the stack for later'); eq(c.zone, 'hand');
    A.revealHandTo([c], 2); A.state.openHand = [2]; A.openHandRevoke(2); eq(JSON.stringify(A.state.openHand), '[2]', 'a revoke is refused, not lost (the grantee kept seeing the hand)');
    A.recallOnline(2, 'c9', 'hand'); eq(Object.keys(A.net.recalling || {}).length, 0, 'no recall left pending');
    eq(L2.text().length, 0, 'none of them wrote a line about something that never happened: ' + JSON.stringify(L2.text()));
  } finally { L2.restore(); }
  A.state.openHand = []; A.undoStack.length = 0;
  eq(toasts.filter(t => /^Reconnecting — .+ once the connection is back\.$/.test(t)).length, 17, 'each one says why: ' + toasts.join(' | '));
  A.net.status = 'in'; toasts.length = 0; const sent = sentLog(A);
  A.flipCoin(); eq(sent.filter(m => m.t === 'tool').length, 1, 'connected, the same button works'); eq(toasts.length, 0);
  A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
});
testA('v2.6.165 (review) a busy table cannot postpone our push forever: re-armed by every received board, the debounce still sends within 1.5 s', async () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  const sent = sentLog(A); A.net.status = 'in'; A.net.you = 'Ann'; A.net.roster = [{ seat: 1, name: 'Ann', online: true }];
  A.move(A.makeCard('V', 'crypt'), 'ready', { x: 10, y: 10, faceDown: false });
  const t0 = Date.now(); let tSent = 0;
  for (let i = 0; i < 30 && !tSent; i++){ await new Promise(r => setTimeout(r, 100)); A.schedulePush(); if (sent.some(m => m.t === 'board')) tSent = Date.now() - t0; }
  assert(tSent && tSent <= 1900, 'the board went out within the max wait although the debounce was re-armed every 100 ms: ' + (tSent || 'never in 3 s'));
  A.net.ws = null; A.net.status = 'off'; A.net.roster = [];
});
/* v2.6.193: v2.6.165's test of the duel panel's refresh timer went with the panel; the Stage has no timer of its own (the test below pins that) */

/* ---------- v2.6.193: the rules engine and the Stage ----------
   The engine's own tests are test-rules.js; these prove the client on top of it: the state follows the table's words, this seat's
   bookkeeping happens once and only on this seat's board, the questions go to the right player, and nothing is painted unescaped.
   The cards are invented; their texts are written the way the card file writes them. */
const STAGE_CARDS = (() => {
  let id = 990000; const nv = n => [{ type: 'Lexicographical', name: n }];
  const vamp = (name, cap, disciplines, text, title) => ({ id: ++id, printed_name: name, suffix: '', kind: 'Crypt', name_variants: nv(name), prints: [], types: ['Vampire'], text: text || 'Camarilla.', clan: 'Ventrue', path: '', capacity: cap, disciplines, title: title || '' });
  const lib = (name, types, text, o) => ({ id: ++id, printed_name: name, suffix: '', kind: 'Library', name_variants: nv(name), prints: [], types: types.split('/'), text, cost: (o && o.cost) || null, clan_requirement: [], path_requirement: [], discipline_requirement: o && o.disc ? { type: 'Mono', disciplines: [o.disc] } : null });
  return [
    vamp('Nana Stage', 5, ['aus', 'OBF', 'DOM', 'pot']), vamp('Nora Stage', 3, ['obf']), vamp('Prince Stage', 7, ['DOM', 'PRE'], 'Camarilla prince of Testville.', 'Prince'), vamp('Watcher Stage', 4, ['aus'], 'Camarilla: Watcher Stage gets +1 intercept.'), vamp('Stuck Stage', 4, ['pot'], 'Camarilla: Stuck Stage does not unlock as normal.'),
    lib('Stage Veil', 'Action Modifier', '[obf] +1 stealth.\n[OBF] +2 stealth.', { disc: 'obf' }), lib('Stage Ear', 'Reaction', '[aus] +1 intercept.', { disc: 'aus' }), lib('Stage Push', 'Action Modifier', 'Only usable during a bleed action.\n[dom] +1 bleed (limited).\n[DOM] +2 bleed (limited).', { disc: 'dom' }),
    lib('Stage Blade', 'Equipment', 'Weapon, melee.\nStrike: strength +1 damage.', { cost: { type: 'Pool', value: 1 } }), lib('Stage Ghoul', 'Retainer', 'Ghoul with 2 life.\nThe employer gets +1 bleed.', { cost: { type: 'Blood', value: 1 } }), lib('Stage Golem', 'Ally', 'Golem with 3 life. 2 strength, 0 bleed.', { cost: { type: 'Pool', value: 2 } }),
    lib('Stage Flash', 'Combat', '[aus] Maneuver or press.', { disc: 'aus' }), lib('Stage Grip', 'Combat', 'Only usable at close range before strikes are chosen.\n[aus] Grapple, with 1 optional press.', { disc: 'aus' }),
    lib('Stage Rush', 'Action', 'Do not replace until after this action.\n[pot] \u24b9 Enter combat with a minion.', { disc: 'pot' }), lib('Deep Song', 'Action', '[ani] \u24b9 Bleed with +1 bleed.\n[ANI] Frenzy. \u24b9 Enter combat with and lock a vampire. The target vampire is considered the acting minion during that combat.', { disc: 'ani' }),
    lib('Stage Motion', 'Political Action', 'Choose two or more Methuselahs. If this referendum passes, each chosen Methuselah burns 2 pool.'), lib('Stage Decree', 'Political Action', 'Choose two or more Methuselahs. If this referendum passes, each chosen Methuselah burns 2 pool.', { cost: { type: 'Blood', value: 1 } }), lib('Stage Work', 'Master', 'Gain 1 pool.', { cost: { type: 'Pool', value: 1 } }), lib('Stage Haste', 'Combat', '[pot] 1 additional strike (limited).', { disc: 'pot' }), lib('Stage Slow', 'Action Modifier', 'Do not replace until the end of the current turn.\n[obf] +1 stealth.', { disc: 'obf' })
  ];
})();
function stageTable(o){                                             // a local table: me (seat 1) and fake bot seats that record what they are sent -- or other humans at the same screen
  o = o || {}; const A = loadClient(CLIENT), T = parityTable(A, o.seats || [['You'], ['B2', true], ['B3', true]]);
  A.processCardData(STAGE_CARDS, 'stage'); A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = o.turn || 1; A.net.turnNo = 5; A.clearTable({}); A.state.pool = 20; A.state.phase = 2; A.STG.reset(); A.toast = () => {}; A.uiDialog = () => Promise.resolve(true);
  const put = (name, kind, zone, blood) => { const c = A.makeCard(name, kind || 'crypt'); A.move(c, zone || 'ready', { x: 100, y: 60, faceDown: false }); if (blood != null) c.blood = blood; return c; };
  const lines = () => A.errRing.map(e => e.m), since = f => { const n = lines().length; f(); return lines().slice(n); };
  const bot = (seat, html) => T.from(seat, { t: 'log', html }), says = (seat, p) => T.from(seat, { t: 'say', i: A.SAY.indexOf(p) }), tick = ms => new Promise(r => setTimeout(r, ms || 5));
  const ask = () => { const m = A.STG.model(); return m ? m.html : ''; }, btns = () => [...ask().matchAll(/<button type="button" class="stgB([^"]*)" data-do="([^"]+)"(?: data-arg="([^"]*)")?[^>]*>([^<]*)/g)].map(m => ({ pri: / pri/.test(m[1]), do: m[2], arg: m[3], label: m[4] }));
  const end = () => { A.localTable = false; T.HB.reset([]); };
  return { A, T, S: A.STG, put, lines, since, bot, says, tick, ask, btns, end, press: l => { const b = btns().find(x => x.label.indexOf(l) === 0); if (!b) throw new Error('no button "' + l + '" in: ' + btns().map(x => x.label).join(' | ') + ' -- ' + ask().replace(/<[^>]+>/g, ' ').slice(0, 200)); return A.STG.do(b.do, b.arg, { clientX: 0, clientY: 0 }); } };
}
test('v2.6.193 the client carries the engine it was tested with: the RULES block is elysium-rules.js, byte for byte (re-embed: node embed-rules.js)', () => {
  const fs = require('fs'), p = require('path'); if (!API.RULES) throw new Error('RULES not exposed (harness needs updating)');
  const r = require('child_process').spawnSync(process.execPath, [p.join(__dirname, 'embed-rules.js'), '--check', CLIENT], { encoding: 'utf8' }); eq(r.status, 0, (r.stdout || '') + (r.stderr || ''));
  eq(API.RULES.VERSION, require('./elysium-rules.js').VERSION); assert(fs.existsSync(p.join(__dirname, 'test-rules.js')), 'the engine\'s own tests ship beside it');
});
testA('v2.6.193 a bleed against you: the state follows the bot\'s own lines, the question is yours, and the pool is taken once -- on your board, by your client, undoable; the outcome says so', async () => {
  const t = stageTable({ turn: 2 }), { A, S } = t; t.put('Nana Stage', 'crypt', 'ready', 4);
  t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 2.'); let a = S.act(); eq(a.kind, 'bleed'); eq(a.by, 2); eq(a.tg[0], 3, 'nobody named: its prey');
  t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 2. Target: <b>You</b>\'s pool.'); a = S.act(); eq(a.tg[0], 1, 'aimed at me'); eq(a.step, 'block');
  assert(/Do you block\?/.test(t.ask()), t.ask()); eq(t.btns().map(b => b.label).join('|'), 'Block with Nana Stage|No block|Let it through'); eq(t.btns().find(b => b.pri).label, 'Let it through', 'one likely answer, and it is the red one: there is nothing in the hand that could answer the bleed later (v2.6.194)');
  const got = t.T.got[2].length; await t.press('No block'); assert(t.T.got[2].slice(got).some(m => m.t === 'say' && A.SAY[m.i] === 'No block'), 'the button says the table\'s own phrase'); eq(S.act().step, 'open'); assert(/resolves the action/.test(t.ask()), 'now the bot\'s word');
  eq(A.state.pool, 20); t.says(2, 'It resolves'); eq(A.state.pool, 18, 'two pool'); eq(S.act(), null); assert(/You lose <b>2<\/b> pool/.test(t.ask()) && /data-do="undo"/.test(t.ask()), t.ask());
  t.bot(2, 'The bleed goes through: <b>You</b>, \u22122 pool (adjust yours).'); t.says(2, 'It resolves'); eq(A.state.pool, 18, 'and only once'); A.undo(); eq(A.state.pool, 20, 'Undo puts it back'); t.end();
});
testA('v2.6.193 nothing is taken twice, and nothing at all where the player does it: a pool moved by hand stands, tournament mode and the helper switched off leave the board alone while the Stage\'s questions follow their own switch', async () => {
  const run = async f => { const t = stageTable({ turn: 2 }); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 3. Target: <b>You</b>\'s pool.'); if (f) f(t.A, t); t.A.saySend(t.A.SAY.indexOf('No block')); t.says(2, 'It resolves'); const p = t.A.state.pool; t.end(); return p; };
  eq(await run(), 17); eq(await run(A => { A.state.pool = 17; }), 17, 'taken by hand first'); eq(await run(A => { A.conv.tournament = true; }), 20, 'tournament mode'); eq(await run(A => { A.net.helperPolicy = { allowLocal: false, settings: { on: true, guide: true, auto: false, resBlock: true, resVote: true, resCombat: true } }; }), 20, 'the bookkeeping helper off');
  const t = stageTable({ turn: 2 }); t.A.net.helperPolicy = { allowLocal: false, settings: { on: true, guide: true, auto: false, resBlock: true, resVote: true, resCombat: true } }; t.bot(2, '<b>Bot Vamp</b> bleeds for 3. Target: <b>You</b>\'s pool.'); assert(/Do you react|Do you block|Nobody of yours can block/.test(t.ask()), 'the guide still asks'); t.A.net.helperPolicy = null; t.A.conv.tournament = true; eq(t.S.model(), null, 'and a clean table shows nothing'); t.end();
});
testA('v2.6.193 my own turn: the hunt fills up to the capacity, a bleed that lands takes the Edge, and a minion that has bled is offered no second bleed as its first choice', async () => {
  const t = stageTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4), m = t.put('Nora Stage', 'crypt', 'ready', 3);
  A.selectOnly(n); eq(t.btns().map(b => b.label).join('|'), 'Bleed B2 for 1|Hunt|Other|Influence \u25b8'); await t.press('Hunt'); eq(S.act().kind, 'hunt'); eq(n.locked, true); t.says(2, 'No block'); eq(S.act().step, 'open'); await t.press('Gain 1 blood'); eq(n.blood, 5, 'one blood'); eq(S.act(), null);
  A.selectOnly(m); await t.press('Hunt'); t.says(2, 'No block'); await t.press('Gain 1 blood'); eq(m.blood, 3, 'a full vampire drains off what is over its capacity'); assert(/No room for more blood/.test(t.ask()), t.ask());
  m.locked = false; A.selectOnly(m); await t.press('Bleed B2 for 1'); t.says(2, 'No block'); await t.press('Bleed for 1'); eq(A.state.edge, false, 'the bled Methuselah still has a word'); t.says(2, 'Pass'); eq(A.state.edge, true, 'the Edge'); eq(A.state.pool, 20);
  m.locked = false; A.selectOnly(m); const b = t.btns().find(x => /^Bleed/.test(x.label)); eq(b.label, 'Bleed again'); eq(b.pri, false, '[rulebook:who-can-bleed] said, not refused'); t.end();
});
testA('v2.6.193 a block: the blocker stays unlocked through the attempt and locks when the block succeeds; stealth and intercept start from what the minions always have, and the verdict is the frozen line the bots read', async () => {
  const t = stageTable({ turn: 2 }), { A, S } = t, w = t.put('Watcher Stage', 'crypt', 'ready', 3); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> hunts. Target: <b>You</b>\'s pool.'); if (S.act().order[S.act().at] !== 1) { t.says(3, 'No block'); }
  await t.press('Block with Watcher Stage'); eq(S.act().step, 'attempt'); eq(w.locked, false, '[rulebook:who-may-attempt-to-block] an attempt locks nobody'); await t.tick(80); eq(A.avr.mode, 'block'); eq(A.avr.b, 1, 'its own +1 intercept');
  t.T.from(2, { t: 'tally', mode: 'block', a: 3 }); await t.tick(5); assert(/needs <b>2<\/b> more intercept/.test(t.ask()), t.ask()); let L = t.since(() => { t.press('The block fails'); }); assert(L.some(x => x === 'Block: Stealth 3 vs Intercept 1 \u2014 block fails.'), L.join(' / ')); eq(w.locked, false); eq(S.act().step, 'block', 'the same Methuselah may try with another minion');
  assert(!/Block with Watcher/.test(t.ask()), 'but not with the same one: ' + t.ask().slice(-300)); t.end();
  const u = stageTable({ turn: 2 }), v = u.put('Watcher Stage', 'crypt', 'ready', 3); u.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); await u.press('Block with Watcher Stage'); await u.tick(80); u.bot(2, 'Block: Stealth 0 vs Intercept 1 \u2014 block succeeds.'); eq(v.locked, true, '[rulebook:3-minion-phase] now it locks'); eq(u.S.act().step, 'fight'); u.end();
});
testA('v2.6.193 a card from the hand is played by its rules: it adds its stealth to the counter, it is replaced at once -- unless it says when -- and a second copy is not offered to the same minion in the same action', async () => {
  const t = stageTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4); ['Stage Veil', 'Stage Veil', 'Stage Slow'].forEach(x => A.move(A.makeCard(x, 'lib'), 'hand', {})); for (let i = 0; i < 6; i++) A.move(A.makeCard('Stage Work', 'lib'), 'library', {}); A.state.maxHand = 3;
  A.selectOnly(n); await t.press('Bleed B2 for 1'); t.bot(2, '<b class="clog" data-cid="b7">Bot Two</b> attempts to block.'); t.T.from(2, { t: 'tally', mode: 'block', b: 1 }); await t.tick(80); assert(/blocks you unless you add <b>2<\/b> stealth/.test(t.ask()) || /blocks you unless you add <b>1<\/b> stealth/.test(t.ask()), t.ask());
  const hb = t.btns().filter(b => b.do === 'play').map(b => b.label); assert(hb.indexOf('Stage Veil +2') === 0 && hb.length === 2, 'the best level of each card, once: ' + hb.join('|')); await t.press('Stage Veil +2'); eq(A.avr.a, 2, 'the superior level: +2'); await t.tick(320); eq(A.state.zones.hand.length, 3, '[rulebook:drawing-cards] replaced at once');
  t.T.from(2, { t: 'tally', mode: 'block', b: 4 }); await t.tick(5); assert(!t.btns().some(b => /^Stage Veil/.test(b.label)), '[rulebook:reaction-cards] one copy an action for the same minion: ' + t.btns().map(b => b.label).join('|')); await t.press('Stage Slow +1'); await t.tick(320); eq(A.state.zones.hand.length, 2, 'this one waits for the end of the turn'); t.end();
});
testA('v2.6.193 costs and cards in play: equipment is paid for and attached when the action succeeds, burned without a cost when it is blocked; a retainer comes with its life; an ally stands on its own and cannot act yet', async () => {
  const go = async (card, ok) => { const t = stageTable({ seats: [['You'], ['B2', true]] }), n = t.put('Nana Stage', 'crypt', 'ready', 4), k = t.A.makeCard(card, 'lib'); t.A.move(k, 'hand', {}); t.A.selectOnly(n); await t.A.playFromHand(k, false); await t.tick(5); eq(t.S.act().card, card, card + ' announced an action'); if (ok) { t.says(2, 'No block'); await t.press(t.btns().find(b => b.pri).label); } else { t.bot(2, '<b class="clog" data-cid="b7">Bot Two</b> attempts to block.'); await t.tick(80); t.bot(2, 'Block: Stealth 1 vs Intercept 2 \u2014 block succeeds.'); t.A.avrClear(); t.bot(2, 'Combat: 0 vs 0 damage dealt.'); await t.tick(1000); } return { t, n, k, A: t.A }; };
  let r = await go('Stage Blade', true); eq(r.A.state.pool, 19); eq(r.k.host, r.n.id, 'on the acting minion'); r.t.end(); r = await go('Stage Blade', false); eq(r.A.state.pool, 20, '[rulebook:3-resolve-the-action] a blocked action costs nothing'); r.t.end();
  r = await go('Stage Ghoul', true); eq(r.n.blood, 3, 'one blood'); eq(r.k.host, r.n.id); eq(r.k.blood, 2, 'two life'); eq(r.S || r.t.S.perm(r.n, 1).bleed, 1, 'and its +1 bleed counts'); r.t.end();
  r = await go('Stage Golem', true); eq(r.A.state.pool, 18); eq(r.k.host || null, null); eq(r.k.blood, 3); eq(r.A.RULES.mayAct({ zone: 'ready', locked: false, fresh: true }), false, '[rulebook:effect-in-recruit-ally]'); r.A.selectOnly(r.k); assert(!r.t.btns().some(b => /^Bleed|^Hunt/.test(b.label)), 'not offered an action this turn'); r.t.end();
});
testA('v2.6.193 my referendum: the terms are set on the Stage, go out in the line the bots read, my votes and the card\'s own are counted, a tie fails, and a passed one changes my pool too', async () => {
  const run = async (against, card) => { card = card || 'Stage Motion'; const t = stageTable(), { A, S } = t, p = t.put('Prince Stage', 'crypt', 'ready', 6), k = A.makeCard(card, 'lib'); A.move(k, 'hand', {}); A.selectOnly(p); await A.playFromHand(k, false); await t.tick(5); eq(S.act().kind, 'political'); t.says(2, 'No block'); t.says(3, 'No block'); await t.press('To the vote'); assert(/Set the terms/.test(t.ask()), t.ask());
    ['1,-2', '2,-2'].forEach(x => S.do('term', x)); const L = t.since(() => { t.press('Open the vote'); }); assert(L.indexOf('Referendum terms \u2014 ' + card + ': You \u22122, B2 \u22122.') >= 0, L.join(' / ')); eq(A.avr.mode, 'vote'); eq(A.avr.a, 3, 'a prince is 2 votes, the card 1');
    t.bot(2, 'B2 casts ' + against + ' votes against.'); t.T.from(2, { t: 'tally', mode: 'vote', b: against }); t.T.from(3, { t: 'chat', msg: 'No votes from me.' }); await t.tick(5); await t.press('Count the votes'); await t.tick(5); const pool = A.state.pool, txt = t.ask().replace(/<[^>]+>/g, ''), out = t.lines().slice(-6), blood = p.blood; t.end(); return { pool, txt, out, blood }; };
  let r = await run(2); eq(r.pool, 18, 'the terms on my own board'); assert(/passes, 3 to 2/.test(r.txt), r.txt); assert(r.out.some(x => x === 'Referendum passes \u2014 Stage Motion: You \u22122, B2 \u22122.'), r.out.join(' / '));
  r = await run(3); eq(r.pool, 20, '[rulebook:3-resolve-the-referendum] a tie fails'); assert(/fails, 3 to 3/.test(r.txt), r.txt); eq(r.blood, 6);
  r = await run(2, 'Stage Decree'); eq(r.blood, 5, '[rulebook:3-resolve-the-action] the action succeeded, so its cost is paid -- once, not again with the result'); eq(r.pool, 18); r = await run(3, 'Stage Decree'); eq(r.blood, 5, 'and it is paid although the referendum fails'); eq(r.pool, 20);
});
testA('v2.6.193 a combat pays its wounds: blood for damage when the step is left, torpor when it runs out, burned by aggravated damage beyond that -- off the table with every card on it, never into the ash heap (this client keeps burned vampires apart) -- and an ally loses life', async () => {
  const fight = async (o) => { const t = stageTable({ turn: 2 }), { A } = t, v = t.put(o.ally ? 'Stage Golem' : 'Nana Stage', o.ally ? 'lib' : 'crypt', 'ready', o.blood); if (o.gear) { const g = t.put('Stage Blade', 'lib', 'ready'); A.attach(g, v); }
    t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); await t.press('Block with'); await t.tick(80); t.bot(2, 'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.'); t.T.from(2, Object.assign({ t: 'tally', mode: 'combat', duelCid: 'b9', duelName: 'Bot Vamp', ph: 3 }, o.in)); await t.tick(5); t.T.from(2, { t: 'tally', mode: 'combat', ph: 4 }); await t.tick(5); t.T.from(2, { t: 'tally', mode: 'combat', ph: 5 }); await t.tick(20); return { t, A, v }; };
  let r = await fight({ blood: 4, in: { a: 2 } }); eq(r.v.blood, 2, 'mended with blood'); eq(r.v.zone, 'ready'); r.t.end(); r = await fight({ blood: 1, in: { a: 2 } }); eq(r.v.blood, 0); eq(r.v.zone, 'torpor', '[rulebook:torpor]'); r.t.end();
  r = await fight({ blood: 1, gear: true, in: { a: 2, ga: 1 } }); eq(r.v.zone, 'burned', 'wounded, and then aggravated damage nothing is left to prevent with'); eq(r.A.state.zones.ash.map(i => r.A.state.cards.get(i).name).join(), 'Stage Blade', '[rulebook:burn] what is on it is burned too'); r.A.undo(); eq([...r.A.state.cards.values()].find(c => c.name === 'Nana Stage').zone, 'ready', 'one Undo'); r.t.end();
  r = await fight({ ally: true, blood: 3, in: { a: 2 } }); eq(r.v.blood, 1, 'life'); eq(r.v.zone, 'ready'); r.t.end(); r = await fight({ ally: true, blood: 2, in: { a: 2 } }); eq(r.v.zone, 'ash', 'an ally with no life left is burned'); r.t.end();
});
testA('v2.6.193 additional strikes: each pair is paid for when it is done, only a side with a strike left is asked for one, a card that gives them is offered after the first pair, and the bot\'s question for one is mine to answer -- whatever label the counters still carry', async () => {
  const t = stageTable({ turn: 2 }), { A, S } = t, v = t.put('Nana Stage', 'crypt', 'ready', 5); A.move(A.makeCard('Stage Haste', 'lib'), 'hand', {}); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); await t.press('Block with'); await t.tick(80); t.bot(2, 'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.');
  const W = m => t.T.from(2, Object.assign({ t: 'tally', mode: 'combat', rd: 1, rng: 'close', pr: null, duelCid: 'b9', duelName: 'Bot Vamp' }, m)); W({ ph: 3, sp: 1 }); await t.tick(5); t.bot(2, 'Bot Vamp strikes with hands for 2.'); W({ ph: 3, sp: 1, a: 2, sa: 'Hand' }); await t.press('Hand strike 1'); W({ ph: 4, sp: 1, a: 2, sa: 'Hand' }); await t.tick(5);
  assert(t.btns().some(b => /^Stage Haste \+1 strike/.test(b.label)), 'after the first pair: ' + t.btns().map(b => b.label).join('|')); await t.press('Stage Haste +1 strike'); eq(A.avr.xb, 1); await t.press('Take it'); eq(v.blood, 3, 'the first pair is paid'); W({ ph: 3, sp: 2, a: 2, b: 1, sa: 'Hand', sb: 'Hand 1', xb: 1 }); await t.tick(5);
  assert(/Additional strike\./.test(t.ask()), 'the bot left my old label on the counters, and still it is my strike: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(0, 260)); await t.press('Hand strike 1'); eq(A.avr.b, 2, 'the counters hold the round'); W({ ph: 4, sp: 2, a: 3, b: 2, sa: 'Hand', sb: 'Hand 1', xb: 1 }); await t.tick(5); assert(/takes <b>1<\/b>: \u22121 blood/.test(t.ask()), 'only what this pair did: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(0, 260)); await t.press('Take it'); eq(v.blood, 2);
  eq(t.lines().filter(l => / takes /.test(l)).join(' | '), 'Nana Stage takes 2 (loses 2 blood, now 3). | Nana Stage takes 1 (loses 1 blood, now 2).'); t.end();
});
testA('v2.6.193 a press stands: a bot that writes all of its counters over it (its write was on its way) does not end the combat for me alone; and a combat one side closed too early is the same combat when the other fights on', async () => {
  const t = stageTable({ turn: 2 }), { A, S } = t, v = t.put('Nana Stage', 'crypt', 'ready', 5); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); await t.press('Block with'); await t.tick(80); t.bot(2, 'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.');
  const W = m => t.T.from(2, Object.assign({ t: 'tally', mode: 'combat', rd: 1, rng: 'close', pr: null, sp: 1, duelCid: 'b9', duelName: 'Bot Vamp' }, m)); W({ ph: 5 }); await t.tick(5); await t.press('Press to continue'); eq(A.avr.pr, 'continue'); W({ ph: 5 }); eq(A.avr.pr, null, 'wiped'); S.render(); eq(A.avr.pr, 'continue', 'and put back: the table heard the press'); const n = S.act().n;
  A.avr = A.avrFresh(null); A.STG.feed(2, { k: 'tally', mode: null, from: 'combat', res: true }); A.STG.feed(2, { k: 'tally', mode: 'combat', from: null }); eq(S.act().n, n); eq(S.act().step, 'fight'); eq(S.act().fight.b.name, 'Nana Stage'); t.end();
});
testA('v2.6.193 a bot thinks ahead of its words: its next question is never answered with this action\'s button, its counter opened before its line starts nothing, and an attempt that holds is ended with my Pass -- the bot weighs its own stealth first -- not with a verdict of mine', async () => {
  const t = stageTable({ turn: 2 }), { A, S, T } = t, v = t.put('Nana Stage', 'crypt', 'ready', 4); let ask = 'block? (You)', step = 'resolve-ask'; A.hotBots[2] = { o: {}, status: () => ({ name: 'B2', state: step ? 'asking' : 'thinking', step, waitingFor: step ? ask : 'thinking' }) };
  T.from(2, { t: 'tally', mode: 'block', a: 1 }); eq(S.act(), null, 'the counter ran ahead of the line'); T.from(2, { t: 'tally', mode: null }); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); assert(/Do you block\?/.test(t.ask()));
  A.saySend(A.SAY.indexOf('No block')); step = null; await t.tick(60); step = 'resolve-ask'; assert(/resolves the action/.test(t.ask()) && !/Take/.test(t.ask()), 'the window closed with my answer; what the bot asks now is not on the table yet: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(-120));
  t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> adds +1 bleed (= 2).'); T.from(2, { t: 'chat', msg: 'Bot Vamp adds +1 bleed \u2014 now 2 on You. Any reaction? \u2014 reduce, bounce or say "no reaction"' }); assert(/Do you react\?/.test(t.ask()) && /Take 2/.test(t.ask()), 'now it is'); await t.press('Take 2'); step = null; t.says(2, 'It resolves'); eq(A.state.pool, 18);
  t.bot(2, '<b class="clog" data-cid="b8">Bot Two</b> bleeds for 1. Target: <b>You</b>\'s pool.'); step = 'resolve-ask'; ask = 'block verdict (You)'; await t.press('Block with'); await t.tick(80); S.render(); const n = t.lines().length; T.clear(); await t.tick(760); S.render(); assert(T.got[2].some(m => m.t === 'say' && A.SAY[m.i] === 'Pass'), 'Pass'); assert(!t.lines().slice(n).some(l => /^Block:/.test(l)), 'and no verdict of mine'); T.from(2, { t: 'tally', mode: 'block', a: 2, b: 0 }); assert(/needs <b>2<\/b> more intercept/.test(t.ask()), 'its stealth came after all'); delete A.hotBots[2]; t.end();
});
testA('v2.6.193 torpor and diablerie: leaving costs 2 blood; the diablerist drinks up to its capacity, the victim is burned, the blood hunt is put to the table, and a passed one burns the diablerist', async () => {
  let t = stageTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, z = t.put('Nana Stage', 'crypt', 'torpor', 3); eq(t.btns()[0].label, 'Nana Stage leaves torpor'); await t.press('Nana Stage leaves torpor'); eq(S.act().kind, 'leave'); t.says(2, 'No block'); await t.press('Leave torpor'); eq(z.zone, 'ready'); eq(z.blood, 1); eq(z.locked, true, 'the action locked it'); t.end();
  t = stageTable({ seats: [['You'], ['B2', true]] }); ({ A, S } = t); const n = t.put('Nana Stage', 'crypt', 'ready', 4), v = t.put('Prince Stage', 'crypt', 'torpor', 3); A.selectOnly(n); A.setTarget(v.id, true); A.minionAct(n, 'commits diablerie!', 'commits diablerie', true, true); eq(S.act().kind, 'diab', 'my own vampire: undirected'); t.says(2, 'No block'); await t.press('Diablerise');
  eq(n.blood, 5, 'capacity 5: the rest drains off'); eq(v.zone, 'burned'); assert(/Vote on the blood hunt/.test(t.ask()) && /older vampire/.test(t.ask()), t.ask()); await t.press('Vote on the blood hunt'); eq(S.act().loose, true); eq(A.avr.mode, 'vote'); A.avrAdjust('a', 2); t.T.from(2, { t: 'chat', msg: 'No votes from me.' }); A.saySend(A.SAY.indexOf('Pass')); await t.tick(5); await t.press('Count the votes'); await t.tick(5); eq(n.zone, 'burned', '[rulebook:the-blood-hunt]'); t.end();
});
testA('v2.6.193 the turn: the unlock phase leaves locked what a card keeps locked, once a turn; a vampire with no blood hunts first and leaving the minion phase without it is a question; the Stage counts what is left', async () => {
  const t = stageTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, a = t.put('Nana Stage', 'crypt', 'ready', 0), b = t.put('Stuck Stage', 'crypt', 'ready', 2), c = t.put('Nora Stage', 'crypt', 'ready', 2); [a, b, c].forEach(x => { x.locked = true; });
  eq(S.unlock(), 2); eq([a, b, c].map(x => !!x.locked).join(), 'false,true,false'); A.state.phase = 0; assert(/Stuck Stage<\/b> stays locked/.test(t.ask()), t.ask()); a.locked = true; eq(S.unlock(), 0, 'once a turn'); a.locked = false;
  A.state.phase = 2; assert(/must hunt first/.test(t.ask()), t.ask()); eq(t.btns()[0].label, 'Hunt with Nana Stage'); A.selectOnly(c); eq(t.btns().map(x => x.label).join('|'), 'Hunt with Nana Stage', '[rulebook:who-can-hunt] nobody else acts first');
  const asked = []; A.uiDialog = o => { asked.push(o.message); return Promise.resolve(false); }; eq(await S.leaveOK(2, 3), false); eq(asked.length, 1); assert(/Nana Stage has no blood and must hunt/.test(asked[0]), asked[0]); a.blood = 1; eq(await S.leaveOK(2, 3), true); eq(asked.length, 1, 'nothing to ask when nobody must'); t.end();
});
testA('v2.6.193 a hotseat has one screen and several boards: what an action did to the other player waits, and is done when they sit down -- once', async () => {
  const t = stageTable({ seats: [['You'], ['Bea']], turn: 1 }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4); A.net.hot.boards = A.net.hot.boards || {}; A.selectOnly(n); await t.press('Bleed Bea for 1'); assert(/Answer as Bea/.test(t.ask()), t.ask());
  A.STG.feed(2, { k: 'say', p: 'No block' }); A.STG.feed(1, { k: 'say', p: 'It resolves' }); A.STG.feed(2, { k: 'say', p: 'No reaction' }); eq(A.state.edge, true, 'mine at once'); eq(A.state.pool, 20, 'and none of hers on my board'); eq((A.STG.stg.later[2] || []).length > 0, true, 'hers is waiting'); t.end();
});
test('v2.6.193 a name is a name: every string the Stage paints is escaped -- the seats, the minions, the cards, the terms and the notes', () => {
  const X = '<img src=x onerror=1>', bad = [], look = (t, w) => { const h = t.ask(); if (h.indexOf('<img src=x') >= 0) bad.push(w + ': ' + h.slice(Math.max(0, h.indexOf('<img src=x') - 80), h.indexOf('<img src=x') + 60)); return h; }, E = s => s.replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const t = stageTable({ seats: [['You'], [X, true], ['B3', true]], turn: 2 }), { A } = t, v = t.put('Nana Stage', 'crypt', 'ready', 4); v.name = 'Mine ' + X; assert(look(t, 'idle') !== undefined);
  A.STG.feed(2, { k: 'act', kind: 'bleed', name: 'Vamp ' + X, n: 2, to: 'You' }); assert(look(t, 'block').length > 0); A.STG.feed(1, { k: 'attempt', name: v.name, cid: v.id }); look(t, 'attempt'); A.STG.feed(2, { k: 'verdict', ok: true, s: 0, i: 0 }); look(t, 'fight'); A.STG.feed(2, { k: 'play', name: 'Vamp ' + X, card: 'Card ' + X }); look(t, 'cards'); A.STG.feed(2, { k: 'fightOver' }); look(t, 'over');
  A.STG.feed(2, { k: 'terms', card: 'Law ' + X, txt: 'burn ' + X }); A.STG.feed(2, { k: 'act', kind: 'political', name: 'Vamp ' + X }); look(t, 'political'); A.STG.feed(2, { k: 'tally', mode: 'vote' }); look(t, 'vote'); A.STG.feed(2, { k: 'vote', name: X, n: 2, side: 'for' }); look(t, 'votes'); A.STG.feed(2, { k: 'result', card: 'Law ' + X, ok: true, txt: 'burn ' + X }); look(t, 'result');
  eq(bad.length, 0, bad.join('\n')); eq(E('<') , '&lt;'); t.end();
});
test('v2.6.193 the free board seats a bot at its own place: the cards of every camp lie inside the felt, in three rows beside its globe, no two camps on each other, for two to six seats with a full table; the published board is laid once, and a seat visit keeps its own mat', () => {
  const box = (p, c, s) => ({ x: p.x, y: p.y, w: s * (c.locked ? API.CH : API.CW), h: s * (c.locked ? API.CW : API.CH) });
  for (let n = 2; n <= 6; n++) for (const large of [false, true]) {
    const A = loadClient(CLIENT); if (!A.l4Camp) throw new Error('l4Camp not exposed (harness needs updating)'); A.net.boardMode = 'classic'; A.net.tableSetup = true; A.net.tableLayout = large ? 'large' : ''; if (A.tableLayoutSync) A.tableLayoutSync(); A.net.you = 'You'; A.localTable = true;
    A.net.roster = Array.from({ length: n }, (_, i) => ({ seat: i + 1, name: i ? 'B' + (i + 1) : 'You', bot: !!i, vp: 0 })); A.net.boards = {};
    for (let s = 2; s <= n; s++) { const mk = (zone, k, q) => Array.from({ length: q }, (_, i) => ({ id: s + zone + k + i, name: 'C' + i, kind: k, zone, blood: 1, locked: i % 2 === 1, x: 0, y: 0, attached: [] })); A.net.boards[s] = { pub: { pool: 20, cards: [].concat(mk('uncontrolled', 'crypt', 4), mk('ready', 'crypt', 4), mk('ready', 'lib', 3), mk('torpor', 'crypt', 1)) } }; }
    A.l4Camp(); const S = A.L4_CARD_S, camps = [];
    for (let s = 2; s <= n; s++) { const C = A.net.boards[s].pub.cards, B = C.map(c => box(A.l4XY(c), c, S)); const x0 = Math.min(...B.map(b => b.x)), y0 = Math.min(...B.map(b => b.y)), x1 = Math.max(...B.map(b => b.x + b.w)), y1 = Math.max(...B.map(b => b.y + b.h)); assert(x0 >= -1 && y0 >= -1 && x1 <= 1005 && y1 <= 617, n + ' seats, seat ' + s + (large ? ' large' : '') + ': inside the felt ' + [x0, y0, x1, y1].map(Math.round)); camps.push([x0, y0, x1, y1, s]); }
    for (let i = 0; i < camps.length; i++) for (let j = i + 1; j < camps.length; j++) { const a = camps[i], b = camps[j]; assert(!(a[0] < b[2] - 1 && b[0] < a[2] - 1 && a[1] < b[3] - 1 && b[1] < a[3] - 1), n + ' seats' + (large ? ' large' : '') + ': camps ' + a[4] + ' and ' + b[4] + ' apart ' + a.map(Math.round) + ' / ' + b.map(Math.round)); }
    const c0 = A.net.boards[2].pub.cards[0], p0 = JSON.stringify(A.l4XY(c0)); A.l4Camp(); eq(JSON.stringify(A.l4XY(c0)), p0, 'laid once'); assert(c0.x >= 0 && c0.y >= 0 && JSON.stringify({ x: c0.x, y: c0.y }) !== p0, 'its own mat has its own places');
  }
});
testA('v2.6.193 a rush of mine goes out in the line the bots read -- the card, its level, whom it is at; the Stage asks whom, or takes the aim; the combat is with that minion, and its own card says when the target acts first', async () => {
  const t = stageTable({ seats: [['You'], ['B2', true], ['B3', true]] }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4); const Z = { hand: 0, library: 0, crypt: 0, ash: 0, burned: 0 }; A.net.boards = { 2: { pub: { counts: Z, cards: [{ id: 'x1', name: 'Bot Vamp', kind: 'crypt', zone: 'ready', blood: 3 }, { id: 'x2', name: 'Bot Down', kind: 'crypt', zone: 'torpor', blood: 1 }] } }, 3: { pub: { counts: Z, cards: [{ id: 'y1', name: 'Bot Two', kind: 'crypt', zone: 'ready', blood: 3 }] } } };
  const k = A.makeCard('Stage Rush', 'lib'); A.move(k, 'hand', {}); A.selectOnly(n); let Q = null; A.PLAY.sheet = o => { Q = o; eq(k.zone, 'hand', 'asked before the card leaves the hand (v2.6.194)'); return Promise.resolve(o.rows[0].opts[0].v); }; const n1 = t.lines().length; await A.playFromHand(k, false); const M = t.lines().slice(n1);
  assert(Q && /Whom does <b>Stage Rush<\/b> aim at\?/.test(Q.q), Q && Q.q); eq(Q.rows.map(r => r.name).join('|'), 'Bot Vamp|Bot Two', 'the ready minions, the prey\'s first: nobody fights one in torpor');
  const line = M.find(x => /enters combat/.test(x)); eq(line, "Nana Stage enters combat with B2's Bot Vamp (Stage Rush [pot])."); eq(S.act().kind, 'rush'); eq(S.act().tg.join(), '2'); eq(n.locked, true); t.says(2, 'Pass'); await t.press('Fight'); await t.tick(200); eq(S.act().step, 'fight'); eq(A.avr.mode, 'combat'); eq(S.side(S.act(), 1).b.name, 'Bot Vamp'); eq(S.side(S.act(), 1).lead, 'a'); t.end();
  const u = stageTable({ turn: 2 }), a = u.put('Watcher Stage', 'crypt', 'ready', 3), b = u.put('Nora Stage', 'crypt', 'ready', 3); u.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> plays <b>Deep Song</b> [ANI] \u2014 rushes <b>You</b>\'s <b>Nora Stage</b>.'); u.A.selectOnly(a); await u.press('Block with Watcher'); await u.tick(60); eq(u.S.act().step, 'attempt'); u.bot(2, 'Block: Stealth 2 vs Intercept 1 \u2014 block fails.'); await u.press('No'); u.says(2, 'It resolves'); u.T.from(2, { t: 'tally', mode: 'combat', duelCid: 'b9', duelName: 'Bot Vamp', duel: { 2: { cid: 'b9', name: 'Bot Vamp', who: 'B2' } } }); await u.tick(20);
  const X = u.S.side(u.S.act(), 1); eq(X.b.name, 'Nora Stage', 'the rush was at her -- not at the one who failed to block it'); eq(X.lead, 'b', 'and she is the acting minion of this combat'); eq(b.locked, true, 'enter combat with AND lock'); eq(a.locked, false); assert(!/strikes first|maneuvers first/.test(u.ask()), 'so nobody goes before her: ' + u.ask().replace(/<[^>]+>/g, ' ').slice(-160)); u.end();
});
testA('v2.6.193 a combat card is offered at its own step and does there what it says: the same card maneuvers before the strikes and presses after them, one that is only usable at close range is gone at long range, and an optional press is no press card', async () => {
  const t = stageTable({ seats: [['You'], ['Bea']], turn: 2 }), { A, S } = t, w = t.put('Watcher Stage', 'crypt', 'ready', 4), hand = () => t.btns().filter(b => b.do === 'play').map(b => b.label).join('|'); A.state.maxHand = 0; ['Stage Flash', 'Stage Grip', 'Stage Flash'].forEach(x => A.move(A.makeCard(x, 'lib'), 'hand', {}));
  S.feed(2, { k: 'act', kind: 'bleed', name: 'Bea Vamp', n: 1, to: 'You' }); A.selectOnly(w); await t.press('Block with'); await t.tick(60); S.feed(2, { k: 'verdict', ok: true, s: 0, i: 1 }); await t.tick(400); if (A.avr.mode !== 'combat') { await t.press('Begin the combat'); await t.tick(20); } S.feed(2, { k: 'say', p: 'Pass' }); eq(A.avr.rng, 'close');
  eq(hand(), 'Stage Flash|Stage Grip', 'before the strikes: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(-200)); await t.press('Stage Flash'); eq(A.avr.rng, 'long', 'it maneuvers'); assert(/Bea<\/b> may maneuver/.test(t.ask()), 'and Bea has the word: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(-160)); eq(hand(), '');
  S.feed(2, { k: 'say', p: 'Pass' }); eq(hand(), '', '[rulebook:2-determine-range-in-combat] not two maneuvers in a row, and the other one is only usable at close range'); assert(/data-do="fMan"[^>]* disabled/.test(t.ask()) && /Not two maneuvers in a row/.test(t.ask()), t.ask().slice(-700));
  S.feed(2, { k: 'cmb', what: 'maneuver', name: 'Bea Vamp', r: 'close' }); A.avr.rng = 'close'; eq(hand(), 'Stage Flash|Stage Grip', 'hers takes mine back, and I may answer again'); A.avrPhaseTo(5); S.stg.fmax = null; S.feed(2, { k: 'say', p: 'Pass' }); eq(hand(), 'Stage Flash', 'in the press step'); await t.press('Stage Flash'); eq(A.avr.pr, 'continue', 'and there it presses'); t.end();
});
/* ---------- v2.6.194: ONE WAY OUT OF THE HAND -- who plays a card, for how much, on whom, and what replaces it ---------- */
const PLAY_CARDS = STAGE_CARDS.concat((() => {
  let id = 9000; const nv = n => [{ name: n }], lib = (name, types, text, o) => Object.assign({ id: ++id, printed_name: name, suffix: '', kind: 'Library', name_variants: nv(name), prints: [], types: types.split('/'), text, cost: null, clan_requirement: [], path_requirement: [], discipline_requirement: null }, o || {});
  const pool = v => ({ cost: { type: 'Pool', value: v } }), blood = v => ({ cost: { type: 'Blood', value: v } }), disc = d => ({ discipline_requirement: { type: 'Mono', disciplines: [d] } });
  return [
    lib('Play House', 'Master', 'Unique location.\nYou can lock this card to give a minion you control +2 intercept.', pool(2)), lib('Play Doll', 'Master', 'Put this card on a vampire you control. During their master phase, this vampire\'s controller can move 1 blood from this vampire to their pool.'),
    lib('Play Fame', 'Master', 'Put this card on a ready vampire. Minions can enter combat with this vampire as a +1 stealth \u24b9 action.', pool(1)), lib('Play Gift', 'Master', 'Choose a vampire you control. The chosen vampire gains 2 blood.'), lib('Play Court', 'Master', 'Unique location. Requires a ready baron.\nLock to gain 1 pool.'),
    lib('Play Slowly', 'Master', 'Unique location. Do not replace as long as this card is in play.'), lib('Play Later', 'Action', 'Do not replace until your next discard phase.\n+1 stealth action. Gain 1 pool.'), lib('Play Curse', 'Action', '\u24b9 Put this card on a vampire controlled by another Methuselah. Vampires can burn this card as a \u24b9 action.', blood(1)), lib('Play Boon', 'Action', '+1 stealth action. Put this card on this acting vampire. This vampire gets +1 bleed.', blood(1)),
    lib('Play Drive', 'Action Modifier', 'Only usable after action resolution.\n[dom] Only usable if the action was successful. Unlock this vampire.\n[DOM] Only usable if the action was blocked. Unlock this vampire.', Object.assign(blood(1), disc('dom'))), lib('Play Tithe', 'Action Modifier', '[dom] +X stealth.', Object.assign(blood('X'), disc('dom'))), lib('Play Knife', 'Equipment', 'Melee weapon. Do not replace until after this action.\nStrength+1 damage.', pool(1)),
    lib('Play Zombie', 'Ally', 'Zombie with 3 life. 0 strength, 0 bleed.\nThis ally gets +1 strength for each life it has. This ally can enter combat with a minion as a \u24b9 action.', blood(3)), lib('Play Hungry', 'Ally', 'Zombie with 3 life. 1 strength, 0 bleed.\nThis ally can enter combat with a minion as a +1 stealth \u24b9 action that costs 1 life.', blood(1)), lib('Play Crown', 'Political Action', 'Requires a Camarilla vampire. Choose a ready Camarilla vampire. Successful referendum means this card is put on the chosen vampire to represent the title of primogen.'),
    lib('Play Swerve', 'Reaction', 'Only usable if a minion is bleeding you, after blocks are declined.\n[dom] Lock this reacting vampire. Change the target of the bleed to another Methuselah other than the acting minion\'s controller.\n[DOM] As above, but do not lock this vampire.', Object.assign(blood(1), disc('dom'))),
    lib('Play Haze', 'Event', 'During an action, cards minions play requiring 1 or more Disciplines are not replaced until the end of that action or until a Methuselah\'s hand is empty.'), lib('Play Harbour', 'Event', 'When a Methuselah uses a discard phase action to discard a card, they don\'t draw to replace that card until their next unlock phase.'), lib('Play Monk', 'Master', 'Unique.\nPut this card in play with 2 counters. You get +1 hand size for each counter on this card. Each time you would replace a card other than this card, instead burn 1 counter from this card.'),
    lib('Play Anew', 'Master', 'Discard your hand and draw a new one. Do not replace this card until after you discard your hand.'), lib('Play Vigil', 'Event', 'Do not replace until a titled vampire goes to torpor.'),
    lib('Play Bite', 'Action', '\u24b9 Bleed with +1 bleed.', blood(1)), lib('Play Dance', 'Master', 'Choose two ready Ventrue you control, put this card in play, and lock one of the two. The locked Ventrue does not unlock as normal.', pool(1)),
    lib('Play Cheap', 'Master', 'Unique location.\nLocations cost you 1 less blood or pool.', pool(1))
  ];
})());
function playTable(o){                                             // the Stage's table, with a sheet that answers what the test says and keeps what it was asked
  const t = stageTable(o), { A } = t; A.processCardData(PLAY_CARDS, 'play'); A.STG.reset(); A.toast = () => {}; const asked = []; let ans = null;
  A.PLAY.sheet = q => { asked.push(q); const f = ans; return Promise.resolve(typeof f === 'function' ? f(q) : null); }; for (let i = 0; i < 12; i++) A.move(A.makeCard('Stage Work', 'lib'), 'library', {}); A.state.maxHand = 3;
  const hand = (...n) => { A.state.zones.hand.slice().forEach(i => A.move(A.state.cards.get(i), 'library', {})); return n.map(x => { const c = A.makeCard(x, 'lib'); A.move(c, 'hand', {}); return c; }); }, pick = l => q => { const R = (q.rows || []).concat(q.rest || []); for (const r of R) for (const x of r.opts) if (r.name + ' ' + x.label === l || r.name === l) return x.v; if (q.skip && q.skip.label === l) return q.skip.v; throw new Error('no answer "' + l + '" to: ' + q.q + ' | ' + R.map(r => r.name + ' ' + r.opts.map(x => x.label).join('/') + (r.why ? ' (' + r.why + ')' : '')).join(' | ')); };
  return Object.assign(t, { asked, hand, answer: f => { ans = typeof f === 'string' ? pick(f) : f; }, last: () => asked[asked.length - 1], n: () => A.state.zones.hand.length, wait: ms => t.tick(ms || 330) });
}
testA('v2.6.194 every card that leaves the hand is replaced, whichever way it leaves: played on the table, dropped on a card, given to another board, discarded by hand, by the shortcut or at random, burned -- several that leave together are replaced afterwards; a card that goes back to the library is a correction [rulebook:drawing-cards] [advanced:6.8.3]', async () => {
  const t = playTable({ seats: [['You'], ['Bea']] }), { A } = t, v = t.put('Nana Stage', 'crypt', 'ready', 4); A.state.phase = 1; const go = async (what, f, want) => { const H = t.hand('Play House', 'Play Doll', 'Stage Work'); A.state.phaseUsed.master = 0; await f(H); eq(t.n() <= 2, true, what + ': it left the hand'); await t.wait(); eq(t.n(), want == null ? 3 : want, what); };
  await go('played on the table', H => A.playFromHand(H[0], false)); await go('dropped on a vampire of mine', async H => { A.selectOnly(v); await A.playOnActive(H[1], false); eq(H[1].host, v.id); }); await go('discarded', H => A.move(H[0], 'ash')); await go('burned (removed from the game)', H => A.move(H[0], 'burned')); await go('two at once', H => { A.move(H[0], 'ash'); A.move(H[1], 'ash'); });
  await go('the discard phase', H => { A.state.phase = 4; A.move(H[0], 'ash'); }); A.state.phase = 1; await go('back to the library', H => A.move(H[0], 'library'), 2);
  { const H = t.hand('Play House', 'Play Doll', 'Stage Work'); A.net.helperPolicy = { allowLocal: false, settings: { on: true, auto: true, replace: false } }; A.move(H[0], 'ash'); await t.wait(); eq(t.n(), 2, 'its own switch: off, nothing is drawn'); A.net.helperPolicy = null; A.conv.tournament = true; A.move(A.state.cards.get(A.state.zones.hand[0]), 'ash'); await t.wait(); eq(t.n(), 1, 'tournament mode: nothing'); A.conv.tournament = false; }
  { const H = t.hand('Play House', 'Play Doll', 'Stage Work'); A.move(H[0], 'ash'); A.state.zones.library.length = 0; await t.wait(); eq(t.n(), 2, 'an empty library: the game goes on'); } t.end();
});
testA('v2.6.194 one play is one step back: the card, its price and the action it announced. Taken back before its replacement is drawn, nothing is drawn; after it, Undo returns the drawn card first -- and a waiting replacement is undone with its card', async () => {
  const t = playTable({ seats: [['You'], ['Bea']] }), { A } = t; A.state.phase = 1; let H = t.hand('Play House', 'Play Doll', 'Stage Work'); await A.playFromHand(H[0], false); eq(A.state.pool, 18); A.undo(); eq(H[0].zone, 'hand'); eq(A.state.pool, 20, 'one press: the card and the 2 pool (v2.6.193: the pool first, the card at the second)'); await t.wait(); eq(t.n(), 3, 'nothing was drawn for it');
  eq(A.state.phaseUsed.master, 0, 'and the master action'); await A.playFromHand(H[0], false); await t.wait(); eq(t.n(), 3); A.undo(); eq(t.n(), 2, 'the drawn card first'); await t.wait(); eq(t.n(), 2, 'and it is not drawn again behind my back'); A.undo(); eq(H[0].zone, 'hand'); eq(t.n(), 3);
  H = t.hand('Play Slowly', 'Play Doll', 'Stage Work'); A.state.phaseUsed.master = 0; await A.playFromHand(H[0], false); eq(A.state.owed.map(e => e.name + ':' + e.when).join(), 'Play Slowly:inPlay'); await t.wait(); eq(t.n(), 2, '"as long as this card is in play": the hand is one smaller'); A.move(H[1], 'ash'); await t.wait(); eq(t.n(), 2, 'and stays one smaller when another card is replaced');
  A.undo(); A.undo(); A.PLAY.check(); eq(A.state.zones.hand.indexOf(H[0].id) >= 0, true, 'back in the hand'); eq(A.state.owed.length, 0, 'and nothing is owed');
  { const n = t.put('Nana Stage', 'crypt', 'ready', 4), K = t.hand('Play Boon', 'Stage Work', 'Play Doll'); A.state.phase = 2; A.selectOnly(n); await A.playFromHand(K[0], false); eq(t.S.act().card, 'Play Boon'); eq(n.locked, true); A.undo(); eq([K[0].zone, n.locked, t.S.act()].join(), 'hand,false,', 'the action is called off with its card'); eq(t.lines().filter(x => /ends unsuccessfully/.test(x)).pop(), 'Nana Stage\u2019s action ends unsuccessfully.', 'in the words the bots read'); }
  { const u = playTable({ seats: [['You'], ['B2', true]] }), B = u.A, n = u.put('Nana Stage', 'crypt', 'ready', 4), K = u.hand('Play Boon', 'Stage Work', 'Stage Work'); B.selectOnly(n); await B.playFromHand(K[0], false); await u.wait(); u.says(2, 'No block'); await u.press('Resolve'); eq([n.blood, K[0].host === n.id].join(), '3,true', 'paid, and put on her'); B.undo(); eq([n.blood, K[0].host || null, n.locked].join(), '4,,true', 'what the action did is one step too'); u.end(); }
  { const u = playTable({ seats: [['You'], ['B2', true]] }), B = u.A, n = u.put('Nana Stage', 'crypt', 'ready', 4), K = u.hand('Play Bite', 'Stage Work', 'Stage Work'); B.selectOnly(n); await B.playFromHand(K[0], false); await u.wait(); u.says(2, 'No block'); await u.press('Bleed for 2'); u.says(2, 'Pass'); eq([n.blood, B.state.edge].join(), '3,true', 'its price, and the Edge'); B.undo(); eq([n.blood, B.state.edge].join(), '4,false', 'both with one press (v2.6.193: one for each)'); u.end(); } const save = (() => { A.state.owed = [{ cid: 'x', name: 'Play Slowly', when: 'inPlay', raw: 'as long as this card is in play', turn: 1, phase: 1 }]; const j = A.serializeGame(); A.state.owed = []; A.restoreGame(j); return A.state.owed.length; })(); eq(save, 1, 'it is part of the board that is saved'); t.end();
});
testA('v2.6.194 a delayed replacement comes at its moment: when the card leaves play, in the next discard phase, when the action has ended -- and a discarded card has no clause [advanced:1.9.2]', async () => {
  const t = playTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, v = t.put('Nana Stage', 'crypt', 'ready', 4); A.state.phase = 1; let H = t.hand('Play Slowly', 'Play Doll', 'Stage Work'); await A.playFromHand(H[0], false); await t.wait(); eq(t.n(), 2); A.move(H[0], 'ash'); S.render(); await t.wait(); eq(t.n(), 3, 'it left play: drawn at once');
  A.state.phase = 2; A.selectOnly(v); H = t.hand('Play Later', 'Play Doll', 'Stage Work'); await A.playFromHand(H[0], false); await t.wait(); eq(t.n(), 2); t.says(2, 'No block'); await t.press('Resolve'); S.render(); await t.wait(); eq(t.n(), 2, 'the action is over, and it is still not the discard phase'); A.state.phase = 4; A.PLAY.check(); await t.wait(); eq(t.n(), 3, 'my discard phase');
  H = t.hand('Play Later', 'Play Doll', 'Stage Work'); A.move(H[0], 'ash'); await t.wait(); eq(t.n(), 3, 'discarded, not played: replaced at once'); A.state.phase = 2; v.locked = false; v.blood = 4; A.selectOnly(v); H = t.hand('Play Knife', 'Play Doll', 'Stage Work'); await A.playFromHand(H[0], false); await t.wait(); eq(A.state.owed[0] && A.state.owed[0].when, 'action'); eq(A.state.owed[0].act, S.act().n, 'it waits for this action'); t.says(2, 'No block'); await t.press('Equip'); await t.wait(); eq(t.n(), 2, '[the rulings on Baseball Bat] cards may still be played after the resolution'); S.stg.over.at -= 60000; A.PLAY.check(); await t.wait(); eq(t.n(), 3); t.end();
});
testA('v2.6.194 what another card in play says about the replacement is kept too: by whomever it is played, with the card\'s own clause -- and the hand\'s menu pauses it for what no client can know', async () => {
  const Z = { hand: 5, library: 9, crypt: 0, ash: 0, burned: 0 }, t = playTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, v = t.put('Nana Stage', 'crypt', 'ready', 5); A.net.boards = { 2: { pub: { counts: Z, cards: [{ id: 'e1', name: 'Play Haze', kind: 'lib', zone: 'ready' }] } } }; A.selectOnly(v);
  let H = t.hand('Play Boon', 'Stage Push', 'Stage Work'); await A.playFromHand(H[0], false); await t.wait(); eq(t.n(), 3, 'a card that needs no Discipline is replaced'); t.answer(q => q.rows[0].opts[0].v); await A.playFromHand(H[1], false); await t.wait(); eq(t.n(), 2); eq(A.state.owed.map(e => e.name + ': ' + e.raw).join(), 'Stage Push: until the end of that action or until a Methuselah\'s hand is empty (Play Haze)'); A.net.boards[2].pub.cards = []; A.PLAY.check(); await t.wait(); eq(t.n(), 3, 'the event has left play: drawn at once'); t.end();
  const u = playTable({ seats: [['You'], ['Bea']] }), B = u.A; B.state.phase = 4; u.put('Play Harbour', 'lib', 'ready'); H = u.hand('Play House', 'Play Doll', 'Stage Work'); B.move(H[0], 'ash'); await u.wait(); eq(u.n(), 2, 'discarded in the discard phase: later'); B.state.phase = 2; B.move(H[1], 'ash'); await u.wait(); eq(u.n(), 2, 'any other discard: at once'); B.net.turnNo += 2; B.state.phase = 0; B.PLAY.check(); await u.wait(); eq(u.n(), 3, 'my next unlock phase');
  B.PLAY.hold(true); B.move(B.state.cards.get(B.state.zones.hand[0]), 'ash'); await u.wait(); eq(u.n(), 2, 'paused'); B.PLAY.hold(false); await u.wait(); eq(u.n(), 3); u.end();
  const w = playTable({ seats: [['You'], ['Bea']] }), C = w.A; C.state.phase = 1; H = w.hand('Play Monk', 'Play House', 'Stage Work'); await C.playFromHand(H[0], false); eq(H[0].green, 2, 'it comes with its counters'); eq(C.state.maxHand, 5, 'and each is a card of hand size'); await w.wait(1500); eq(w.n(), 5); C.move(C.state.cards.get(C.state.zones.hand[0]), 'ash'); await w.wait(); eq([w.n(), H[0].green, C.state.maxHand].join(), '4,1,4', 'a counter is burned, nothing is drawn'); C.undo(); eq([H[0].green, C.state.maxHand].join(), '2,5', 'undoable'); w.end();
  const x = playTable({ seats: [['You'], ['B2', true]] }), D = x.A; D.state.phase = 1; H = x.hand('Play Anew', 'Stage Work', 'Play Doll'); await D.playFromHand(H[0], false); await x.wait(); eq(x.n(), 2, 'not before the hand is gone'); D.move(H[1], 'ash'); D.move(H[2], 'ash'); await x.wait(); eq(x.n(), 3, 'a new hand, and its own replacement');
  D.net.boards = { 2: { pub: { counts: Z, cards: [{ id: 'p1', name: 'Prince Stage', kind: 'crypt', zone: 'ready', blood: 1 }, { id: 'p2', name: 'Bot Vamp', kind: 'crypt', zone: 'ready', blood: 1 }] } } }; D.state.phase = 4; H = x.hand('Play Vigil', 'Stage Work', 'Play Doll'); await D.playFromHand(H[0], false); await x.wait(); eq(x.n(), 2); D.net.boards[2].pub.cards[1].zone = 'torpor'; D.PLAY.check(); await x.wait(); eq(x.n(), 2, 'he has no title'); D.net.boards[2].pub.cards[0].zone = 'torpor'; D.PLAY.check(); await x.wait(); eq(x.n(), 3, 'the prince goes to torpor, on whoever\'s table'); x.end();
});
testA('v2.6.194 at a hotseat a replacement belongs to its own hand: the next player who sits down before it is drawn draws nothing, and it is drawn when its player is back; a question whose card has left the screen plays nothing', async () => {
  const t = playTable({ seats: [['You'], ['Bea']] }), { A } = t; const blank = JSON.stringify({ pool: 30, maxHand: 7, cards: [], zones: { ready: [], hand: [], library: [], crypt: [], ash: [], burned: [], torpor: [], uncontrolled: [] } }); A.net.hot.boards[2] = blank;
  for (const c of ['Stage Work', 'Stage Work']) A.move(A.makeCard(c, 'lib'), 'library', {}); const H = t.hand('Play House', 'Play Doll', 'Stage Work'); A.state.phase = 1; A.move(H[0], 'ash'); A.setActivePlayer(2, { quiet: true }); eq(A.state.maxHand, 7); for (let i = 0; i < 5; i++) A.move(A.makeCard('Stage Work', 'lib'), 'library', {}); await t.wait(); eq(A.state.zones.hand.length, 0, 'Bea draws nothing for it');
  A.setActivePlayer(1, { quiet: true }); await t.wait(700); eq(t.n(), 3, 'and it is there when its player sits down again');
  t.put('Nana Stage', 'crypt', 'ready', 2); t.put('Nora Stage', 'crypt', 'ready', 1); const d = A.makeCard('Play Doll', 'lib'); A.move(d, 'hand', {}); A.state.phase = 1; A.state.phaseUsed.master = 0; let go = null; A.PLAY.sheet = q => new Promise(r => { go = () => r(q.rows[0].opts[0].v); }); const p = A.playFromHand(d, false); await t.tick(20); A.setActivePlayer(2, { quiet: true }); const L = t.lines().length; go(); eq(await p, false, 'the answer comes too late'); eq(t.lines().slice(L).filter(x => /Play Doll/.test(x)).length, 0); eq(A.state.zones.ready.length, 0); t.end();
});
testA('v2.6.194 a minion card is played by a minion that may play it: the only one there is, without a question; the selected one; or the one you choose, at a level it has -- those who cannot are named with the reason [rulebook:requirements-for-playing-cards]', async () => {
  const t = playTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4), w = t.put('Watcher Stage', 'crypt', 'ready', 3); let H = t.hand('Stage Rush', 'Stage Push', 'Stage Work'); A.net.boards = { 2: { pub: { counts: { hand: 0, library: 0, crypt: 0, ash: 0, burned: 0 }, cards: [{ id: 'x1', name: 'Bot Vamp', kind: 'crypt', zone: 'ready', blood: 3 }] } } };
  A.selectOnly(w); await A.playFromHand(H[0], false); eq(t.asked.length, 0, 'only Nana has Potence, and there is one minion to attack: nothing to ask'); eq(S.act().name, 'Nana Stage', 'played by her, though Watcher was selected'); eq(S.act().kind, 'rush'); t.end();
  const u = playTable({ seats: [['You'], ['B2', true]] }), B = u.A, p = u.put('Prince Stage', 'crypt', 'ready', 5), q = u.put('Nana Stage', 'crypt', 'ready', 0), r = u.put('Watcher Stage', 'crypt', 'ready', 3); H = u.hand('Play Boon', 'Stage Work', 'Stage Work'); r.locked = true; u.answer(null); eq(await B.playFromHand(H[0], false), true, 'one may, one has no blood, one is locked: no question'); eq(u.S.act().name, 'Prince Stage'); u.end();
  const x = playTable({ seats: [['You'], ['B2', true]] }), C = x.A, a = x.put('Prince Stage', 'crypt', 'ready', 5), b = x.put('Nana Stage', 'crypt', 'ready', 4), c = x.put('Watcher Stage', 'crypt', 'ready', 3); c.locked = true; H = x.hand('Play Boon', 'Stage Work', 'Stage Work'); x.answer(() => null); eq(await C.playFromHand(H[0], false), false); eq(H[0].zone, 'hand', 'Cancel: nothing has left the hand'); eq(x.S.act(), null);
  eq(x.last().rows.map(k => k.name).join('|'), 'Prince Stage|Nana Stage'); eq(x.last().rest.map(k => k.name + ': ' + k.why).join('|'), 'Watcher Stage: is locked'); assert(/Who plays <b>Play Boon<\/b>\?/.test(x.last().q), x.last().q); x.answer('Nana Stage'); await C.playFromHand(H[0], false); eq(x.S.act().name, 'Nana Stage'); eq(x.lines().filter(l => /plays Play Boon/.test(l)).pop(), 'Nana Stage plays Play Boon.'); x.end();
});
testA('v2.6.194 a master is never shown as played by the minion that happens to be selected: the line, the clone and the give name nobody [rulebook:master-cards]', async () => {
  const t = playTable({ seats: [['You'], ['Bea']] }), { A } = t, v = t.put('Nana Stage', 'crypt', 'ready', 4); A.state.phase = 1; A.selectOnly(v); let H = t.hand('Play House', 'Stage Work', 'Stage Work'); let L = t.lines().length; await A.playFromHand(H[0], false); eq(t.lines().slice(L).filter(x => /Play House/.test(x))[0], 'Play House was played.', '(v2.6.193: "Nana Stage plays Play House.")'); eq(H[0].actSt, undefined, 'and it is no part of an action');
  A.net.helperPolicy = { allowLocal: false, settings: { modeChoice: false, on: true } }; A.state.phaseUsed.master = 0; H = t.hand('Stage Work', 'Play Boon', 'Play House'); L = t.lines().length; await A.playFromHand(H[0], false); eq(t.lines().slice(L).filter(x => /Stage Work/.test(x))[0], 'Stage Work was played.', 'with the helper off too'); await A.playFromHand(H[1], false); eq(t.lines().filter(x => /Play Boon/.test(x)).pop(), 'Nana Stage plays Play Boon.', 'and a minion card is still the selected minion\'s'); t.end();
});
testA('v2.6.194 a location stays in play, although its text only says "Unique location." (v2.6.193 swept it into the ash heap); a card used once goes there; a master is put on the vampire it is played on, asked for when there are several', async () => {
  const t = playTable({ seats: [['You'], ['Bea']] }), { A } = t, v = t.put('Nana Stage', 'crypt', 'ready', 2), w = t.put('Nora Stage', 'crypt', 'ready', 1); A.state.phase = 1; let H = t.hand('Play House', 'Play Doll', 'Play Gift'); await A.playFromHand(H[0], false); eq(A.state.pool, 18, 'paid at once'); await t.tick(3600); eq(H[0].zone, 'ready', 'still on the table'); eq(H[0].host || null, null);
  A.state.phaseUsed.master = 0; t.answer('Nora Stage'); await A.playFromHand(H[1], false); eq(t.last().rows.map(r => r.name).join('|'), 'Nana Stage|Nora Stage'); eq(H[1].host, w.id); eq(t.lines().filter(x => /Play Doll/.test(x)).pop(), 'Play Doll played on Nora Stage.'); A.state.phaseUsed.master = 0; t.answer('Nana Stage'); await A.playFromHand(H[2], false); eq(H[2].host || null, null, 'used once: it is played, not put on her'); eq(t.lines().filter(x => /Play Gift/.test(x)).pop(), 'Play Gift was played. Target: Nana Stage.'); await t.tick(3600); eq(H[2].zone, 'ash');
  A.state.phaseUsed.master = 0; t.answer(() => null); H = t.hand('Play Court', 'Stage Work', 'Stage Work'); eq(await A.playFromHand(H[0], false), false); assert(/You control no ready baron\./.test(t.last().q), t.last().q); t.answer('Play it anyway'); eq(await A.playFromHand(H[0], false), true, 'the table decides'); t.end();
});
testA('v2.6.194 a master that names two of mine asks who is who: one is locked and stays locked while the card is in play, the other carries the note the bots put on their own', async () => {
  const t = playTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4), o = t.put('Nora Stage', 'crypt', 'ready', 2), w = t.put('Watcher Stage', 'crypt', 'ready', 2); A.state.phase = 1; const H = t.hand('Play Dance', 'Stage Work', 'Stage Work'), who = ['Nora Stage', 'Watcher Stage']; t.answer(q => q.rows.find(r => r.name === who[t.asked.length - 1]).opts[0].v); await A.playFromHand(H[0], false);
  eq(t.asked.map(q => q.rows.length).join(), '3,2', 'who is locked, and who of the others acts unblocked'); eq([n.locked, o.locked, w.locked].join(), 'false,true,false'); eq([o.counters.join(), w.counters.join()].join('|'), 'Dance: does not unlock|Dance: non-bleed actions unblockable'); eq(t.lines().filter(x => /Play Dance was played/.test(x)).length, 1); eq(A.state.pool, 19); n.locked = true;
  S.unlock(); eq([n.locked, o.locked].join(), 'false,true', 'she does not unlock as normal'); A.move(H[0], 'ash'); A.net.turnNo++; S.unlock(); eq(o.locked, false, 'the card is gone'); t.end();
});
testA('v2.6.194 the questions come in the order they can stop the play: no master action left is asked first, before whom it is on; a card played in the unlock phase goes to its own phase and is counted there', async () => {
  const t = playTable({ seats: [['You'], ['Bea']] }), { A } = t; t.put('Nana Stage', 'crypt', 'ready', 2); t.put('Nora Stage', 'crypt', 'ready', 1); let said = []; A.uiDialog = q => { said.push(String((q && q.msg) || q)); return Promise.resolve(false); }; A.state.phase = 1; A.state.phaseUsed.master = 1; let H = t.hand('Play Doll', 'Play House', 'Stage Work'); eq(await A.playFromHand(H[0], false), false); eq(t.asked.length, 0, 'nobody was asked for'); eq(H[0].zone, 'hand'); eq(A.state.phaseUsed.master, 1);
  A.state.phase = 0; A.state.phaseUsed.master = 0; eq(await A.playFromHand(H[1], false), true); eq([A.state.phase, A.state.phaseUsed.master].join(), '1,1', 'the master phase, and one action used'); t.end();
});
testA('v2.6.194 the price is always paid, by the right one, at the right moment: a location of mine makes the next cheaper, X is asked for, a card after the action costs its blood and unlocks, an action that is blocked costs nothing [advanced:1.7.1]', async () => {
  const t = playTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, v = t.put('Nana Stage', 'crypt', 'ready', 5); A.state.phase = 1; let H = t.hand('Play Cheap', 'Play House', 'Stage Work'); await A.playFromHand(H[0], false); eq(A.state.pool, 19); A.state.phaseUsed.master = 0; await A.playFromHand(H[1], false); eq(A.state.pool, 18, '2 pool, less 1');
  A.state.phase = 2; A.selectOnly(v); H = t.hand('Play Boon', 'Play Drive', 'Play Tithe'); await A.playFromHand(H[0], false); eq(v.blood, 5, 'an action is not paid for yet'); t.answer(q => { assert(q.num && q.num.max === 5, 'no more than she has: ' + JSON.stringify(q.num)); return { x: 2 }; }); await A.playFromHand(H[2], false); eq(v.blood, 3, 'X = 2, paid as it is played'); t.says(2, 'No block'); await t.press('Resolve'); eq(v.blood, 2, 'the action succeeded: now its blood'); eq(H[0].host, v.id, 'and it is put on her'); eq(v.locked, true);
  t.answer(() => { throw new Error('nothing to ask: [dom] is for a success'); }); await A.playFromHand(H[1], false); eq(v.blood, 1, 'a card after the resolution is paid for too (v2.6.193 forgot it)'); eq(v.locked, false, 'Unlock this vampire'); eq(t.lines().filter(x => /plays Play Drive/.test(x)).pop(), 'Nana Stage plays Play Drive [dom].'); t.end();
  const u = playTable({ seats: [['You'], ['B2', true]] }), B = u.A, w = u.put('Nana Stage', 'crypt', 'ready', 5), K = u.hand('Play Boon', 'Stage Work', 'Stage Work'); B.selectOnly(w); await B.playFromHand(K[0], false); u.bot(2, '<b class="clog" data-cid="b7">Bot Two</b> attempts to block.'); await u.tick(80); u.bot(2, 'Block: Stealth 1 vs Intercept 2 \u2014 block succeeds.'); B.avrClear(); u.bot(2, 'Combat: 0 vs 0 damage dealt.'); await u.tick(1100); eq(w.blood, 5, 'blocked: nothing is paid'); eq(K[0].zone, 'ash', 'and the card is burned'); u.end();
});
testA('v2.6.194 a directed action names whom it is at before the card leaves the hand, and the card goes there when it succeeds; what a referendum chooses is chosen when it has passed', async () => {
  const Z = { hand: 0, library: 0, crypt: 0, ash: 0, burned: 0 }, t = playTable({ seats: [['You'], ['B2', true], ['B3', true]] }), { A, S } = t, v = t.put('Nana Stage', 'crypt', 'ready', 5); A.net.hot.boards[3] = '{}'; A.net.boards = { 2: { pub: { counts: Z, cards: [{ id: 'x1', name: 'Bot Vamp', kind: 'crypt', zone: 'ready', blood: 3 }] } }, 3: { pub: { counts: Z, cards: [{ id: 'y1', name: 'Bot Two', kind: 'crypt', zone: 'ready', blood: 3 }] } } };
  let H = t.hand('Play Curse', 'Stage Work', 'Stage Work'); A.selectOnly(v); t.answer('Bot Two'); await A.playFromHand(H[0], false); eq(t.last().rows.map(r => r.name).join('|'), 'Bot Vamp|Bot Two'); let a = S.act(); eq([a.kind, a.tg.join(), a.order.join()].join('/'), 'card/3/3', 'directed at B3, who alone may block'); eq(t.lines().filter(x => /plays Play Curse/.test(x)).pop(), 'Nana Stage plays Play Curse. Target: B3\'s Bot Two.');
  const got = t.T.got[3].length; t.says(3, 'Pass'); if (S.act() && S.act().step !== 'over') await t.press('Resolve'); await t.tick(60); eq(v.blood, 4, 'paid'); const g = t.T.got[3].slice(got).find(m => m.t === 'given'); assert(g && g.name === 'Play Curse' && g.attachTo === 'y1', 'and put on Bot Two: ' + JSON.stringify(g)); t.end();
  const u = playTable({ seats: [['You'], ['B2', true]] }), B = u.A, p = u.put('Prince Stage', 'crypt', 'ready', 5), n = u.put('Nana Stage', 'crypt', 'ready', 5); H = u.hand('Play Crown', 'Stage Work', 'Stage Work'); B.selectOnly(p); u.answer(() => { throw new Error('nothing is chosen when the action is announced'); }); await B.playFromHand(H[0], false); eq(u.S.act().kind, 'political'); u.says(2, 'No block'); await u.press('To the vote'); await u.press('Open the vote'); u.T.from(2, { t: 'chat', msg: 'No votes from me.' }); await u.tick(5); u.answer('Nana Stage'); await u.press('Count the votes'); await u.tick(60); eq(H[0].host, n.id, 'the referendum passed: put on the one it chose'); u.end();
});
testA('v2.6.194 a reaction played at \'Do you block?\' keeps the order of the rules: a bounce says No block first, locks its vampire when it says so, and asks whom it goes to; +1 intercept is there when that minion blocks', async () => {
  const t = playTable({ turn: 3, seats: [['You'], ['B2', true], ['B3', true]] }), { A, S } = t, n = t.put('Nana Stage', 'crypt', 'ready', 4), w = t.put('Watcher Stage', 'crypt', 'ready', 3); let H = t.hand('Play Swerve', 'Stage Ear', 'Stage Work'); t.bot(3, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 2. Target: <b>You</b>\'s pool.'); eq(S.act().step, 'block'); assert(/Do you block\?/.test(t.ask())); eq(t.btns().find(b => b.pri).label, 'No block', 'a bounce in the hand: the bleed is heard once more');
  t.answer(q => { assert(/plays <b>Play Swerve<\/b>/.test(q.q), q.q); return q.rows[0].opts.find(o => /dom\]/.test(o.label) || /Inferior/.test(o.label)).v; }); const got = t.T.got[3].length; await A.playFromHand(H[0], false); const M = t.T.got[3].slice(got), i = M.findIndex(m => m.t === 'say' && A.SAY[m.i] === 'No block'), j = M.findIndex(m => m.t === 'log' && /plays .*Play Swerve/.test(m.html || '')); assert(i >= 0 && j > i, 'No block, then the card: ' + JSON.stringify(M.map(m => m.t)));
  eq([n.locked, n.blood].join(), 'true,3', '[dom] locks him, and costs him 1'); assert(/Bounce it to whom\?/.test(t.ask()), t.ask().replace(/<[^>]+>/g, ' ')); await t.press('B2'); eq(S.act().tg[0], 2, 'the bleed goes on'); eq(t.lines().filter(x => /bounces the bleed/.test(x)).pop(), 'You bounces the bleed to B2.'); t.end();
  const u = playTable({ turn: 3, seats: [['You'], ['B2', true], ['B3', true]] }), B = u.A, x = u.put('Nana Stage', 'crypt', 'ready', 4); u.put('Watcher Stage', 'crypt', 'ready', 3); B.selectOnly(x); H = u.hand('Stage Ear', 'Stage Work', 'Stage Work'); u.bot(3, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 2. Target: <b>You</b>\'s pool.'); await B.playFromHand(H[0], false); eq(u.S.act().step, 'block', 'nothing is announced for me'); await u.press('Block with Nana'); await u.tick(120); eq([B.avr.mode, B.avr.a | 0, B.avr.b | 0].join(), 'block,0,1', 'her card is on the counter'); u.end();
});
testA('v2.6.194 a rush without a card: a zombie enters combat by its own ability, in the line the bots read, with its strength and its price; a card on somebody lets others at them; anything else is the table\'s word', async () => {
  const Z = { hand: 0, library: 0, crypt: 0, ash: 0, burned: 0 }, t = playTable({ seats: [['You'], ['B2', true]] }), { A, S } = t, z = t.put('Play Zombie', 'lib', 'ready', 3), h = t.put('Play Hungry', 'lib', 'ready', 3), n = t.put('Nora Stage', 'crypt', 'ready', 3); A.net.boards = { 2: { pub: { counts: Z, cards: [{ id: 'x1', name: 'Bot Vamp', kind: 'crypt', zone: 'ready', blood: 3 }, { id: 'x2', name: 'Bot Down', kind: 'crypt', zone: 'torpor', blood: 1 }] } } };
  A.selectOnly(z); let b = t.btns(); eq(b.find(x => x.label === 'Rush').pri, true, 'all it can do: ' + b.map(x => x.label).join('|')); A.selectOnly(n); eq(t.btns().some(x => x.label === 'Rush'), false, 'no card lets her'); A.selectOnly(z); const L = t.lines().length; await t.press('Rush'); eq(t.asked.length, 0, 'one ready minion to attack: no question'); eq(t.lines().slice(L).pop(), 'Play Zombie enters combat with B2\'s Bot Vamp (Play Zombie).'); eq([S.act().kind, S.act().st, S.act().tg.join()].join('/'), 'rush/0/2'); eq(z.locked, true);
  t.says(2, 'Pass'); await t.press('Fight'); await t.tick(150); eq(S.act().step, 'fight'); assert(/Hand strike 3/.test(t.ask()) || t.btns().some(x => /To the strikes/.test(x.label)), t.ask().replace(/<[^>]+>/g, ' ').slice(-200)); eq(A.state.zones.ready.indexOf(z.id) >= 0, true, 'the zombie is not its own action card: it is not burned, and its 3 blood are not paid again'); eq(n.blood, 3); t.end();
  const u = playTable({ seats: [['You'], ['B2', true]] }), B = u.A, k = u.put('Play Hungry', 'lib', 'ready', 3), m = u.put('Nora Stage', 'crypt', 'ready', 3); B.net.boards = { 2: { pub: { counts: Z, cards: [{ id: 'x1', name: 'Bot Vamp', kind: 'crypt', zone: 'ready', blood: 3 }, { id: 'x3', name: 'Play Fame', kind: 'lib', zone: 'ready', host: 'x1' }, { id: 'x4', name: 'Bot Two', kind: 'crypt', zone: 'ready', blood: 3 }] } } };
  eq(u.S.rushes(m).map(r => r.src + '+' + r.st + ':' + r.foes.map(f => f.c.name).join()).join('|'), 'Play Fame+1:Bot Vamp', 'the card on him lets anybody'); eq(u.S.rushes(k).map(r => r.src + '+' + r.st + ':' + r.foes.map(f => f.c.name).join()).join('|'), 'Play Hungry+1:Bot Vamp,Bot Two|Play Fame+1:Bot Vamp'); u.answer('Bot Two'); B.selectOnly(k); await u.press('Rush'); eq(u.S.act().st, 1, 'at the stealth its text prints'); u.says(2, 'Pass'); await u.press('Fight'); await u.tick(150); eq(k.blood, 2, 'one life: the action succeeded'); eq(u.lines().filter(x => /^Play Hungry burns/.test(x)).join('|'), 'Play Hungry burns 1 life (Play Hungry) (now 2).', 'an ally has life, not blood'); u.end();
});
test('v2.6.194 the played cards are one press away: a tab on the Stage\'s lower edge, with how many there are and an arrow', () => {
  const t = stageTable(), { A, S } = t; t.put('Nana Stage', 'crypt', 'ready', 4); const html = require('fs').readFileSync(CLIENT, 'utf8'); assert(/m\.html\+=stgDeckHtml\(\);/.test(html), 'it hangs under every shape of the Stage'); assert(/class="stgDeck'\+[^]{0,400}data-do="story"/.test(html), 'and does what the menu\'s Played cards does'); assert(/body\.stgon #playedOverlay\{top:calc\(var\(--stg-bottom/.test(html), 'the tray opens right under the Stage'); t.end();
});
testA('v2.6.193 a number of mine is not lost to a bot\'s write that was on its way: stealth, intercept and votes are written again when the old one comes back, once or twice, and a real change by the other side stands', async () => {
  const t = stageTable({ turn: 2 }), { A, S, T } = t, w = t.put('Watcher Stage', 'crypt', 'ready', 3); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); await t.press('Block with'); await t.tick(80); eq(A.avr.b, 1); T.from(2, { t: 'tally', mode: 'block', a: 3, b: 1 }); S.do('adj', 'b,1'); S.do('adj', 'b,1'); eq(A.avr.b, 3);
  await t.tick(150); T.clear(); T.from(2, { t: 'tally', mode: 'block', a: 4, b: 2 }); S.render(); eq([A.avr.a, A.avr.b].join(), '4,3', 'its stealth, my intercept'); await t.tick(150); assert(T.got[2].some(m => m.t === 'tally' && m.b === 3), 'and the table has it'); T.from(2, { t: 'tally', mode: 'block', a: 4, b: 1 }); S.render(); eq(A.avr.b, 1, 'a different number is somebody\'s own change'); t.end();
  const u = stageTable({ turn: 2 }); u.put('Prince Stage', 'crypt', 'ready', 5); u.bot(2, 'Referendum terms \u2014 A Vote: B3 \u22121.'); u.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> calls a political action.'); u.S.do('noBlock'); u.says(3, 'No block'); u.says(2, 'It resolves'); u.T.from(2, { t: 'tally', mode: 'vote', a: 1, b: 0 }); await u.tick(5); await u.press('2 for'); eq(u.A.avr.a, 3); await u.tick(150);
  u.bot(3, 'B3 casts 1 vote for.'); u.T.from(3, { t: 'tally', mode: 'vote', a: 2, b: 0 }); u.S.render(); eq(u.A.avr.a, 4, 'one from the caller, two of mine, one from B3'); u.end();
});
testA('v2.6.193 my answer is about the step the bot asks for: Take it closes the damage step even while its counters still say strike, and two bots with nothing more to say can be told to go on', async () => {
  const t = stageTable({ turn: 2 }), { A, S, T } = t; t.put('Watcher Stage', 'crypt', 'ready', 3); let st = { name: 'B2', state: 'asking', step: 'resolve-phase', waitingFor: 'combat step damage (You)', canStep: true }; A.hotBots[2] = { o: {}, status: () => st, step: () => { st = Object.assign({}, st, { step: null, waitingFor: 'thinking' }); t.stepped = (t.stepped || 0) + 1; return { did: 'x' }; } };
  t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> hunts.'); if (S.act().order[S.act().at] !== 1) t.says(3, 'No block'); await t.press('Block with'); await t.tick(60); t.bot(2, 'Block: Stealth 1 vs Intercept 1 \u2014 block succeeds.'); T.from(2, { t: 'tally', mode: 'combat', ph: 3, duel: { 1: { cid: S.act().blocker.cid, name: 'Watcher Stage', who: 'You' }, 2: { cid: 'b9', name: 'Bot Vamp', who: 'B2' } } }); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> strikes (hands) for 1.'); T.from(2, { t: 'tally', mode: 'combat', ph: 3, a: 1, sa: 'Hand' }); await t.tick(5);
  await t.press('Take it'); eq(A.avr.ph, 5, 'past the damage, not into it'); delete A.hotBots[2]; t.end();
  const u = stageTable({ turn: 2 }); let q = { name: 'B2', state: 'asking', step: 'resolve-ask', waitingFor: 'block verdict (B3)', canStep: true }, n = 0; u.A.hotBots[2] = { o: {}, status: () => q, step: () => { n++; return { did: 'resolve-ask' }; } }; u.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1.'); u.says(3, 'Block!'); u.T.from(3, { t: 'tally', mode: 'block', a: 0, b: 0 }); u.S.render(); assert(/B3 names the blocker/.test(u.ask().replace(/<[^>]+>/g, '')), 'a shout first: ' + u.ask().replace(/<[^>]+>/g, ' ').slice(-120)); assert(!u.S.stg.ib, 'no moment runs yet: a block settled before its blocker is named leaves the two bots out of step');
  u.bot(3, '<b class="clog" data-cid="c9">Bot Two</b> attempts to block.'); u.S.render(); assert(!/Go on/.test(u.ask()), 'they get a moment first'); assert(u.S.stg.ib, 'the moment is counted'); u.S.stg.ib.at -= 4100; assert(/Go on/.test(u.ask()), u.ask()); u.bot(3, 'B3 combs the library.'); assert(!/Go on/.test(u.ask()), 'any word of theirs starts it again'); u.S.stg.ib.at -= 4100; await u.press('Go on'); eq(n, 1, 'the bot panel\'s own step'); u.T.from(2, { t: 'tally', mode: 'block', a: 1, b: 0 }); assert(!/Go on/.test(u.ask()), 'something was said: a new moment'); delete u.A.hotBots[2]; u.end();
});
testA('v2.6.193 an additional strike comes after the first pair, whenever it is asked for; and a bot that does not know my combatant and asks nothing step by step does not leave me waiting', async () => {
  const go = async first => { const t = stageTable({ turn: 2 }), { A, S, T } = t, w = t.put('Watcher Stage', 'crypt', 'ready', 4); A.hotBots[2] = { o: {}, status: () => ({ name: 'B2', state: 'idle', waitingFor: 'nothing pending', step: null }) }; t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 1. Target: <b>You</b>\'s pool.'); await t.press('Block with'); await t.tick(60); t.bot(2, 'Block: Stealth 0 vs Intercept 1 \u2014 block succeeds.');
    T.from(2, { t: 'tally', mode: 'combat', ph: 0, duel: { 1: { cid: w.id, name: w.name, who: 'You' }, 2: { cid: 'b9', name: 'Bot Vamp', who: 'B2' } } }); await t.tick(5); assert(/is thinking/.test(t.ask()), 'nothing said yet: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(-120)); if (first) first(t, w); return { t, w }; };
  const { t, w } = await go(); const { A, S, T } = t; t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> strikes (hands) for 1.'); T.from(2, { t: 'tally', mode: 'combat', ph: 0, a: 1, sa: 'Hand' }); await t.tick(5); assert(/Choose your strike/.test(t.ask()), 'its strike is on the table, so mine is due');
  let L = t.since(() => S.do('fExtra')); eq(L.length, 0, '[rulebook:advanced-rules-additional-strikes] not announced before the first strike: ' + L.join('/')); eq(A.avr.xb | 0, 0); await t.press('Hand strike 1'); await t.tick(200); eq(A.avr.xb, 1, 'and now it is'); assert(t.lines().some(x => /gets an additional strike/.test(x)));
  A.avr.xb = 0; S.stg.struck[2].at -= 2000; assert(/takes <b>1<\/b>/.test(t.ask()), 'both strikes are known: ' + t.ask().replace(/<[^>]+>/g, ' ').slice(-160)); await t.press('Take it'); eq(A.avr.ph, 5, 'one press'); eq(w.blood, 3); await t.press('No press'); await t.press('End the combat'); eq(A.avr.mode, null); eq(S.act(), null); delete A.hotBots[2]; t.end();
});
testA('v2.6.193 a spectator sees the whole scene of everybody\'s action and combat, with nothing to press, and not the bubbles of a bot\'s step questions; the table under it is read by a tutorial bubble too', async () => {
  const t = stageTable({ turn: 2 }), { A, S, T } = t; A.net.status = 'in'; A.net.spect = true; A.net.helperPolicy = { settings: {}, allowLocal: true, tournament: false }; A.net.you = 'Wanda';
  t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 2. Target: <b>B3</b>\'s pool.'); await t.tick(5); let h = t.ask(); assert(/stgScene/.test(h) && /bleeds/.test(h) && /B3/.test(h), 'the action, as the two at the table see it: ' + h.replace(/<[^>]+>/g, ' ').slice(0, 200)); assert(!/<button/.test(h), 'nothing to press: ' + h.slice(0, 300)); assert(/B3 decides whether to block/.test(h.replace(/<[^>]+>/g, '')), 'whose word it is');
  t.bot(3, '<b class="clog" data-cid="c4">Other Vamp</b> blocks.'); if(process.env.DBGT) console.log(JSON.stringify([S.act(), t.lines().slice(-2)])); T.from(2, { t: 'tally', mode: 'combat', ph: 0, duel: { 2: { cid: 'b9', name: 'Bot Vamp', who: 'B2' }, 3: { cid: 'c4', name: 'Other Vamp', who: 'B3' } } }); t.bot(2, 'Block: Stealth 0 vs Intercept 0 \u2014 block succeeds.'); await t.tick(5); h = t.ask();
  if(process.env.DBGT) console.log(JSON.stringify([S.act().fight, A.avr.mode, A.avr.duel, A.avr.a, A.avr.b, S.act().att, S.T().live])); eq(S.act().step, 'fight'); assert(/Round 1/.test(h) && /Bot Vamp/.test(h) && /Other Vamp/.test(h), h.replace(/<[^>]+>/g, ' ').slice(0, 200)); assert([...h.matchAll(/<button[^>]*>/g)].every(b => / disabled/.test(b[0])), 'the range is shown, and is not theirs to change'); eq(t.since(() => { S.do('fRange', 'long'); S.do('take'); }).length, 0, 'and a press that got through does nothing');
  eq(S.hushed('What is your strike? (I wait for you)'), true, 'the Stage shows the step; the log keeps the line'); eq(S.hushed('Well played!'), false); A.net.helperPolicy = { settings: {}, allowLocal: false, tournament: true }; eq(S.hushed('What is your strike? (I wait for you)'), false, 'a tournament table shows no Stage, so the bubble stays'); eq(t.ask(), '');
  A.net.status = 'off'; A.net.spect = false; A.net.helperPolicy = null; A.net.you = null; t.end();
});
testA('v2.6.193 presses between two people: the acting minion first, then always the one the last press was played against; nobody presses twice in a row, and the combat goes on when the answer is no', async () => {
  const t = stageTable({ seats: [['You'], ['Bea']], turn: 2 }), { A, S } = t, w = t.put('Watcher Stage', 'crypt', 'ready', 4); A.state.maxHand = 0; S.feed(2, { k: 'act', kind: 'bleed', name: 'Bea Vamp', n: 1, to: 'You' }); A.selectOnly(w); await t.press('Block with'); await t.tick(60); S.feed(2, { k: 'verdict', ok: true, s: 0, i: 1 }); await t.tick(400); if (A.avr.mode !== 'combat') { await t.press('Begin the combat'); await t.tick(20); } A.avrPhaseTo(5);
  const says = () => t.ask().replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); assert(/Bea presses first/.test(says()), 'she is the acting minion: ' + says().slice(-120)); S.feed(2, { k: 'say', p: 'Pass' }); assert(/The combat ends here/.test(says())); await t.press('Press to continue'); eq(A.avr.pr, 'continue'); assert(/Bea may press/.test(says()), 'mine is on the table, so she answers: ' + says().slice(-120)); assert(!t.btns().some(b => b.do === 'fPress'), 'not a second one of mine');
  S.feed(2, { k: 'cmb', what: 'press', name: 'Bea Vamp', d: 'end' }); A.avr.pr = 'end'; assert(/The combat ends here/.test(says()), 'she cancelled it: ' + says().slice(-120)); await t.press('Press to continue'); eq(A.avr.pr, 'continue'); eq(A.avr.ph, 5); S.feed(2, { k: 'say', p: 'Pass' }); await t.tick(320); eq(A.avr.ph, 6, 'she lets it stand: on, with nothing more to press for me'); assert(t.btns().some(b => /^Round 2/.test(b.label)), says().slice(-120)); t.end();
});
testA('v2.6.193 between people the actor\'s word is not the end: the bled Methuselah may still reduce or bounce, the only one it can go to is named on the button, and a bounce card on the table is aimed with one press', async () => {
  const t = stageTable({ seats: [['You'], ['Bea'], ['Cid']], turn: 2 }), { A, S } = t, w = t.put('Watcher Stage', 'crypt', 'ready', 4); const bea = (A, html) => A.MP_HANDLERS.log({ t: 'log', who: 'Bea', seat: 2, html }), word = (A, p) => A.MP_HANDLERS.say({ t: 'say', who: 'Bea', seat: 2, i: A.SAY.indexOf(p) }), B = '<b class="clog" data-cid="b9">Bea Vamp</b> bleeds for 2. Target: <b>You</b>\'s pool.', bleeds = () => bea(A, B);
  bleeds(); await t.press('No block'); word(A, 'It resolves'); eq(S.act().step, 'react'); eq(t.btns().map(b => b.label).join('|'), 'Bounce to Cid|Reduce|Take 2', t.ask().replace(/<[^>]+>/g, ' ').slice(-200)); eq(A.bleedOnLocal() && A.bleedOnLocal().n, 2, 'the ring and the menus know it as the engine does'); eq(A.state.pool, 20);
  let L = t.since(() => t.press('Bounce to Cid')); assert(L.some(x => /bounces the bleed to Cid\./.test(x)) && L.some(x => /Bea Vamp bleeds for 2\. Target: Cid's pool\./.test(x)), L.join(' / ')); eq(S.act().tg[0], 3); eq(S.act().step, 'block', 'and Cid may block it'); eq(A.state.pool, 20); eq(A.bleedOnLocal().target, 'Cid', 'a hotseat: his to answer now, at this same screen');
  S.reset(); bleeds(); await t.press('No block'); word(A, 'It resolves'); S.stg.bounce = { n: S.act().n, card: 'A Bounce' }; assert(/Bounce it to whom\?/.test(t.ask())); eq(t.btns().map(b => b.label).join('|'), 'Cid|Nobody'); await t.press('Nobody'); assert(/Do you react\?/.test(t.ask()), 'the card was cancelled'); await t.press('Take 2'); eq(A.state.pool, 18); eq(S.act(), null); t.end();
  const u = stageTable({ seats: [['You'], ['Bea'], ['Cid'], ['Dan']], turn: 2 }); bea(u.A, B); await u.press('No block'); word(u.A, 'It resolves'); eq(u.btns().map(b => b.label).join('|'), 'Bounce|Reduce|Take 2', 'two to choose from: a menu'); u.S.stg.bounce = { n: u.S.act().n, card: 'A Bounce' }; eq(u.btns().map(b => b.label).join('|'), 'Cid|Dan|Nobody'); u.end();
});
testA('v2.6.193 a voter with nothing left to add is not asked again: one Pass goes out after the votes, and only one', async () => {
  const t = stageTable({ turn: 2 }), { A, S, T } = t; t.put('Prince Stage', 'crypt', 'ready', 5); t.bot(2, 'Referendum terms \u2014 A Vote: You \u22121.'); t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> calls a political action.'); if (S.act().order[S.act().at] === 1 || t.btns().some(b => b.do === 'noBlock')) await t.press('No block'); t.says(3, 'No block'); t.says(2, 'It resolves'); T.from(2, { t: 'tally', mode: 'vote', a: 1, b: 0 }); await t.tick(5);
  const passes = () => T.got[2].filter(m => m.t === 'say' && A.SAY[m.i] === 'Pass').length, n = passes(); await t.press('2 against'); eq(A.avr.b, 2); assert(!/Anything more/.test(t.ask()) && !t.btns().some(b => b.do === 'abstain'), t.ask().replace(/<[^>]+>/g, ' ').slice(-160)); await t.tick(500); eq(passes() - n, 1); eq(S.act().ref.heard[1], true); t.end();
  const u = stageTable({ turn: 2 }); u.A.state.edge = true; u.put('Prince Stage', 'crypt', 'ready', 5); u.bot(2, 'Referendum terms \u2014 A Vote: You \u22121.'); u.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> calls a political action.'); if (u.btns().some(b => b.do === 'noBlock')) await u.press('No block'); u.says(3, 'No block'); u.says(2, 'It resolves'); u.T.from(2, { t: 'tally', mode: 'vote', a: 1, b: 0 }); await u.tick(5); await u.press('2 against'); assert(/Anything more\?/.test(u.ask()), 'the Edge is worth a vote: asked'); u.T.clear(); await u.press('Done'); await u.tick(500); eq(u.T.got[2].filter(m => m.t === 'say').length, 1); u.end();
});
testA('v2.6.193 the end of a game: whoever an action leaves without pool is told at once and asked to sit down, leaving pays the predator, the last one remaining gets one victory point more and the winner is named -- even if ousted; an un-oust takes both back', async () => {
  const t = stageTable({ seats: [['Ann'], ['Bob'], ['Cid']] }), { A, S } = t; A.net.hot = { boards: {} }; const R = A.net.roster, out = () => S.model() ? S.model().html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : ''; const Z = { hand: 0, library: 0, crypt: 0, ash: 0, burned: 0 }; A.net.boards = { 2: { pub: { counts: Z, cards: [], pool: 2 } }, 3: { pub: { counts: Z, cards: [], pool: 9 } } };
  t.put('Nana Stage', 'crypt', 'ready', 4); eq(S.spent(2), false); S.stg.later = { 2: [{ was: null, a: { n: 1, kind: 'bleed', step: 'over', out: 'success', amt: 1, tg: [2] }, f: {} }] }; eq(S.spent(2), false, 'one left'); S.stg.later[2][0].a.amt = 2; eq(S.spent(2), true); assert(/Ousted Bob has no pool left\. Answer as Bob/.test(out()), out());
  S.stg.later = {}; A.state.pool = 0; assert(/Ousted You have no pool left\. Leave the game/.test(out()), out()); A.state.pool = 20; R[1].out = true; A.awardBountyHot(2, {}); eq(R.map(p => p.vp || 0).join(), '1,0,0', 'two are left'); R[2].out = true; const L = t.since(() => A.awardBountyHot(3, {})); eq(R.map(p => p.vp || 0).join(), '3,0,0', '[rulebook:5-ending-the-game]'); assert(L.some(x => /^Ann is the last Methuselah remaining: 1 more VP/.test(x)), L.join(' / '));
  assert(/Game over You win with 3 victory points\./.test(out()), out()); R[1].vp = 4; assert(/You are the last one remaining\. Bob wins with 4 victory points\./.test(out()), out()); R[1].vp = 3; assert(/no winner/.test(out()), 'a tie: ' + out()); R[1].vp = 0;
  R[2].out = false; eq(A.vpBackHot(R[2]).replace(/<[^>]+>/g, ''), ' The 1 VP goes back from Ann. Ann is no longer the last one remaining: 1 VP less.'); eq(R[0].vp, 1); eq(A.vpBackHot(R[2]), '', 'once'); eq(A.hotNextHuman(2), 3, 'Bob is out: after him comes Cid'); eq(A.hotNextHuman(3), 1); t.end();
  eq(A.STG.conj('resolves the action'), 'resolve the action'); eq(A.STG.conj('presses first'), 'press first'); eq(A.STG.conj('has the word'), 'have the word'); eq(A.STG.conj('may still vote'), 'may still vote');
});
test('v2.6.193 \'you\' is the player in the chair: a seat that is called You (a filled hotseat) goes by its number while somebody else sits there, on the Stage only -- the lines keep the name', () => {
  const t = stageTable({ seats: [['Bea'], ['You'], ['Cid']] }), { A, S } = t; t.put('Nana Stage', 'crypt', 'ready', 4); const L = t.since(() => { A.minionBleed ? A.minionBleed([...A.state.cards.values()].find(c => c.name === 'Nana Stage'), 1) : A.log('<b>Nana Stage</b> bleeds for 1.'); }); assert(L.length > 0); const h = t.ask().replace(/<[^>]+>/g, '');
  assert(/bleeds Seat 2 \(You\) for 1/.test(h) && /Seat 2 \(You\) decides whether to block/.test(h), h); assert(t.btns().some(b => b.label === 'Answer as Seat 2 (You)'), t.btns().map(b => b.label).join('|')); assert(!L.some(x => /Seat 2 \(You\)/.test(x)), L.join(' / ')); t.end();
});
testA('v2.6.193 the action that takes your last pool says both what happened and that you are out, with the way back beside it', async () => {
  const t = stageTable({ turn: 2 }), { A } = t; t.put('Nana Stage', 'crypt', 'ready', 4); A.state.pool = 2; t.bot(2, '<b class="clog" data-cid="b9">Bot Vamp</b> bleeds for 2. Target: <b>You</b>\'s pool.'); await t.press('No block'); t.says(2, 'It resolves'); eq(A.state.pool, 0); const h = t.ask(); assert(/You lose <b>2<\/b> pool/.test(h) && /You have no pool left/.test(h), h.replace(/<[^>]+>/g, ' ')); eq(t.btns().map(b => b.label).join('|'), 'Undo|Leave the game'); A.undo(); eq(A.state.pool, 2); assert(!/no pool left/.test(t.ask()), 'taken back'); t.end();
});
test('v2.6.193 [rulebook:exception-in-ending-the-game] two Methuselahs fall at the same moment: the prey leaves first, its predator gets the victory point but no pool, and nobody waits when everybody is out of pool', () => {
  const Z = { hand: 0, library: 0, crypt: 0, ash: 0, burned: 0 }, pub = p => ({ pub: { counts: Z, cards: [], pool: p } }), go = (bob, pools) => { const t = stageTable({ seats: [['Ann'], ['Bob', bob], ['Cid']] }), A = t.A; A.net.hot = { boards: {} }; A.net.boards = { 2: pub(pools[1]), 3: pub(pools[2]) }; t.put('Nana Stage', 'crypt', 'ready', 4); A.state.pool = pools[0]; t.out = () => t.S.model() ? t.S.model().html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() : ''; return t; };
  let t = go(true, [0, 0, 9]); assert(/You have no pool left\. Bob , your prey, leaves first\. Leave now/.test(t.out()), t.out()); eq(t.btns().some(b => b.pri), false, 'nothing red: one key too many would throw the point away'); let L = t.since(() => t.A.awardBountyHot(2, {})); eq(t.A.net.roster[0].vp, 1, 'the point for Bob'); eq(t.A.state.pool, 0, 'and no pool'); assert(L.some(x => /Ann \(predator\) claims \+1 VP, and no pool: out at the same moment/.test(x)), L.join(' / '));
  t.A.net.roster[1].out = true; assert(/You have no pool left\. Leave the game/.test(t.out()), 'and now Ann: ' + t.out()); t.end();
  t = go(true, [0, 4, 9]); t.A.MP_HANDLERS.board({ t: 'board', seat: 2, who: 'Bob', pub: pub(0).pub }); assert(/Bob , your prey, leaves first/.test(t.out()), t.out()); t.end();
  t = go(false, [0, 0, 9]); assert(/Bob has no pool left\. Answer as Bob/.test(t.out()), 'at one screen Bob sits down first: ' + t.out()); t.end(); t = go(false, [0, 9, 0]); assert(/You have no pool left\. Leave the game/.test(t.out()), 'Cid is her predator: she goes before him: ' + t.out()); t.end(); t = go(true, [0, 0, 0]); assert(/Leave the game/.test(t.out()), 'all of them: ' + t.out()); t.end();
  t = go(true, [5, 0, 9]); t.A.awardBountyHot(2, {}); eq(t.A.state.pool, 11, 'a predator with pool left gets the 6'); t.A.state.pool = 0; L = t.since(() => t.A.MP_HANDLERS.bounty({ t: 'bounty', from: 'Bob' })); eq(t.A.state.pool, 0, 'online too, from a server that sends it all the same'); assert(L.some(x => /at the same moment as you: no pool/.test(x)), L.join(' / ')); t.A.state.pool = 3; t.A.MP_HANDLERS.bounty({ t: 'bounty', from: 'Bob' }); eq(t.A.state.pool, 9); t.end();
});
test('v2.6.193 the Stage has no timer of its own, is painted by its own kick, and one key presses its red button -- never a question that has just come up, never twice for a held key', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8'), i = html.indexOf('/* ===== THE STAGE (v2.6.193): one place'), j = html.indexOf('/* ===== /THE STAGE ===== */'); assert(i > 0 && j > i); const src = html.slice(i, j); eq(/setInterval\(/.test(src), false, 'a poll would keep every table awake'); assert(/Promise\.resolve\(\)\.then\(\(\)=>\{ stg\.q=false;/.test(src));
  const A = loadClient(CLIENT), k = A.ACTIONS.find(x => x.id === 'stageMain'); assert(k, 'in the list, so it can be rebound'); eq(k.def, ' '); eq(k.nav, true, 'the button does its own undo point'); eq(k.when({ repeat: true }), false, 'a held key'); eq(A.keyChipLabel(' '), 'Space'); A.STG.stg.htmlAt = Date.now(); eq(k.when({}), false, 'a question that has just come up');
});

/* ---------- v2.6.166: the hand you watch ---------- */
test('v2.6.166 ohDiff is a multiset diff by name: what came, what went, duplicates counted', () => {
  const A = loadClient(CLIENT);
  const D = (a, b) => JSON.stringify(A.ohDiff(a, b));
  eq(D(null, ['a', 'b']), '{"added":[],"gone":[]}', 'a first paint marks nothing');
  eq(D(['a', 'b'], ['a', 'b', 'c']), '{"added":[2],"gone":[]}', 'a draw: the new card by index');
  eq(D(['a', 'b', 'c'], ['a', 'c']), '{"added":[],"gone":["b"]}', 'a play: the card that left');
  eq(D(['a', 'a', 'b'], ['a', 'b', 'd']), '{"added":[2],"gone":["a"]}', 'two copies: one played, one drawn');
  eq(D(['a', 'b'], ['b', 'a']), '{"added":[],"gone":[]}', 'a reorder is nothing');
  eq(D(['a'], []), '{"added":[],"gone":["a"]}', 'the last card played');
});
test('v2.6.166 an inspected open hand is live: a re-sent grant redraws it with the draw and the play marked while it is open, not after it closed or another modal took the stage; a revoke closes it and says so (v2.6.165: a snapshot -- close and open again)', () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  const T = parityTable(A, [['You'], ['B2', true], ['Anna']]);
  A.net.hot.boards[2] = JSON.stringify({ pool: 30, cards: [], zones: { hand: [] }, openHand: [] });
  const grant = names => T.from(2, { t: 'openHand', to: 'all', cards: names.map(n => ({ name: n, kind: 'lib' })) });
  grant(['Govern the Unaligned', 'Deflection', 'Bum\'s Rush']);
  eq(JSON.stringify(A.viewOppHand(2)), '{"added":[],"gone":[],"order":["Govern the Unaligned","Deflection","Bum\'s Rush"]}', 'opened: a first paint');
  assert(A.ohInspectLive(2), 'live while open');
  let r = A.ohRefresh(2); eq(r.inspect && r.inspect.added.length, 0, 'the same hand again: nothing marked');
  grant(['Govern the Unaligned', 'Bum\'s Rush', 'Conditioning']);   // the bot played Deflection and drew Conditioning
  eq(JSON.stringify(A._ohInspect.names), '["Govern the Unaligned","Bum\'s Rush","Conditioning"]', 'the grant redrew the inspector (the handler called ohRefresh)');
  r = A.ohRefresh(2); eq(JSON.stringify(r.inspect.added) + JSON.stringify(r.inspect.gone), '[][]', 'and the redraw was marked once, not again'); eq(r.pin, null);
  A.closeOverlay();
  eq(A.ohInspectLive(2), false, 'closed: no longer live');
  grant(['Conditioning']); eq(JSON.stringify(A._ohInspect.names), '["Govern the Unaligned","Bum\'s Rush","Conditioning"]', 'a grant after the close paints nothing');
  { const d = A.viewOppHand(2); eq(d.added.length + d.gone.length, 0, 'reopened: a first paint again, not a diff against the old snapshot'); }
  A.openOverlay('settingsModal'); eq(A.ohInspectLive(2), false, 'another modal on the stage: not live');
  A.viewOppHand(2); grant(['Conditioning', 'Dodge']);
  A.openOverlay('dialogModal'); eq(A.ohInspectLive(2), false, 'a dialog over it: not live');
  grant(['Dodge']);                                                  // the hand changed under the dialog
  A.openOverlay('browseModal');                                      // the dialog's finish brings the browse modal back
  assert(A.ohInspectLive(2), 'the stage back on the inspector: live again'); eq(JSON.stringify(A._ohInspect.names), '["Dodge"]', 'and repainted with what changed meanwhile (the review: it came back visible but dead)');
  eq(JSON.stringify(A.viewOppHand(2)), '{"added":[],"gone":[],"order":["Dodge"]}', 'opening it again is not a re-entry');
  toasts.length = 0; const L = captureLog(A);
  try {
    T.from(2, { t: 'openHand', to: 'all', revoke: true });
    eq(A.ohInspectLive(2), false, 'a revoke closes the inspector');
    assert(toasts.some(t => /closed their hand/.test(t)), 'and says so: ' + toasts.join(' | '));
    assert(L.text().some(t => /no longer plays with an open hand toward you/.test(t)), 'in the log too');
  } finally { L.restore(); }
  A.leaveHotseat();
});
test('v2.6.166 the pinned hand: a strip of one seat\'s open hand that follows every grant, is offered by the eye, and goes with the table', () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  const T = parityTable(A, [['You'], ['B2', true], ['Anna']]);
  A.net.hot.boards[2] = JSON.stringify({ pool: 30, cards: [], zones: { hand: [] }, openHand: [] });
  const grant = (seat, names) => T.from(seat, { t: 'openHand', to: 'all', cards: names.map(n => ({ name: n, kind: 'lib' })) });
  eq(A.ohPin(2), false, 'nothing to pin before a grant');
  grant(2, ['Govern the Unaligned', 'Deflection']);
  const items = A.oppLookItems(2).map(i => i.label);
  assert(items[0] === '👁 Inspect their hand (2)' && items[1] === '📌 Pin their hand (stays on screen)', 'the eye offers the pin: ' + JSON.stringify(items));
  { const d = A.ohPin(2); eq(d.added.length + d.gone.length, 0, 'pinned: a first paint'); } assert(A.ohPinned(2));
  eq(A.oppLookItems(2)[1].label, '📌 Unpin their hand', 'the row flips');
  grant(2, ['Deflection', 'Conditioning']);
  eq(JSON.stringify(A._ohPin.names), '["Deflection","Conditioning"]', 'a grant redraws the strip');
  const r = A.ohRefresh(2); eq(r.pin.added.length + r.pin.gone.length, 0, 'marked once');
  const prev = A._ohPin.names.slice(); A._ohPin.names = ['Deflection', 'Govern the Unaligned'];   // pretend the last paint showed Govern
  grant(2, ['Deflection', 'Conditioning']);
  eq(JSON.stringify(A._ohPin.names), '["Deflection","Conditioning"]');
  A._ohPin.names = ['Deflection']; { const d = A.ohPin(2); eq(JSON.stringify([d.added, d.gone, d.order]), '[[1],[],["Deflection","Conditioning"]]', 'the diff marks the card that came, painted last'); }
  A._ohPin.names = ['Conditioning', 'Deflection', 'Bum\'s Rush']; { const d = A.ohPin(2); eq(JSON.stringify([d.added, d.gone, d.order]), '[[],["Bum\'s Rush"],["Conditioning","Deflection"]]', 'the card that went, and the old order kept so nothing jumps'); }
  // a hotseat HUMAN's open hand is read from the stored board: the hand-off repaints the strip (the review: it never did)
  A.net.hot.boards[3] = JSON.stringify({ pool: 30, openHand: ['all'], cards: [{ id: 'h1', name: 'Bonding', kind: 'lib' }, { id: 'h2', name: 'Govern the Unaligned', kind: 'lib' }], zones: { hand: ['h1', 'h2'] } });
  A.ohPin(3); eq(JSON.stringify(A._ohPin.names), '["Bonding","Govern the Unaligned"]');
  A.net.hot.boards[3] = JSON.stringify({ pool: 30, openHand: ['all'], cards: [{ id: 'h2', name: 'Govern the Unaligned', kind: 'lib' }], zones: { hand: ['h2'] } });
  { const r3 = A.ohRefresh(3); eq(JSON.stringify(r3.pin.gone), '["Bonding"]', 'the stored board changed: the strip follows'); }
  A.ohPin(2);
  assert(/net\.hot\.boards\[cur\]=serializeGame\(\);\n\s*try\{ ohRefresh\(cur\); \}/.test(require('fs').readFileSync(CLIENT, 'utf8')), 'and the hand-off, which is when that board is stored, calls it');
  A.ohUnpin(); eq(A.ohPinned(), false); eq(A.oppLookItems(2)[1].label, '📌 Pin their hand (stays on screen)');
  A.ohPin(2); T.from(2, { t: 'openHand', to: 'all', revoke: true }); eq(A.ohPinned(), false, 'a revoke unpins'); assert(toasts.some(t => /closed their hand/.test(t)));
  grant(2, ['X']); A.ohPin(2); A.leaveHotseat(); eq(A.ohPinned(), false, 'leaving the table unpins');
  A.net.status = 'in'; A.net.you = 'Ann'; A.net.ws = { readyState: 1, send(){} }; A.net.roster = [{ seat: 1, name: 'Ann', online: true }, { seat: 2, name: 'Bob', online: true }];
  A.MP_HANDLERS.openHandGrant({ t: 'openHandGrant', seat: 2, who: 'Bob', cards: [{ name: 'Y', kind: 'lib' }] });
  A.ohPin(2); assert(A.ohPinned(2), 'online too');
  A.MP_HANDLERS.joined({ t: 'joined', room: 'Other', token: 't', you: 'Ann', seat: 1, players: A.net.roster, srv: '2.6.49' });
  eq(A.ohPinned(), false, 'a fresh join into another room unpins');
  A.net.ws = null; A.net.status = 'off';
});

/* ---------- v2.6.168: THE NEW SETS ARRIVE -- the client reads KRCG's v5 dump (static.krcg.org/data/v5/vtes.json) ----------
   Records trimmed from KRCG's real v5 dump and expansions.json (1 Nov 2026): the names, suffixes, variants, costs and prints are
   KRCG's; a text starting 'T:' is a placeholder. The v3 file the client read until v2.6.167 has none of the 63 cards of Secrets
   of New York and Noites Brasileiras (31 Oct 2026). */
const V5_JULIA = { id: 201801, printed_name: 'Julia Sowinski', suffix: 'G6', unicity_suffix: '', kind: 'Crypt',
  name_variants: [{ type: 'Lexicographical', name: 'Julia Sowinski' }, { type: 'Lexicographical', name: 'Julia Sowinski (G6)' }],
  types: ['Vampire'], text: 'Camarilla primogen: If Julia successfully bleeds, you get +1 transfer this turn.', clan: 'Lasombra', path: '', capacity: 5,
  disciplines: ['obl', 'pot', 'DOM'], advanced: false, cost: null,
  prints: [{ set: { id: 300033, code: 'V5' }, occurrences: [{ type: 'Precon', bundle: 'SoNY', copies: 2, date: null }] }] };
const V5_EXP = [{ id: 300033, code: 'V5', name: 'Fifth Edition', release_date: '2020-11-30', bundles: {
  PTo: { code: 'PTo', name: 'Toreador', size: 89, release_date: null }, SoNY: { code: 'SoNY', name: 'Secrets of New York', size: 54, release_date: '2026-10-31' } } }];
const v5c = (id, pn, suffix, unic, variants, extra) => Object.assign({ id, printed_name: pn, suffix, unicity_suffix: unic, kind: 'Crypt',
  name_variants: variants.map(n => ({ type: 'Lexicographical', name: n })), types: ['Vampire'], text: 'T:' + pn + ' ' + suffix, clan: 'Brujah', path: '',
  capacity: 7, disciplines: [], advanced: /ADV/.test(suffix), prints: [] }, extra || {});
const v5l = (id, pn, variants, types, cost) => ({ id, printed_name: pn, suffix: '', unicity_suffix: '', kind: 'Library',
  name_variants: variants.map(n => ({ type: 'Lexicographical', name: n })), types, text: 'T:' + pn, cost: cost || null, prints: [] });

test('v2.6.168: Julia Sowinski (Secrets of New York, 31 Oct 2026) is a known card -- name, picture, text, and her starter-pack entry under its real names', () => {
  const A = loadClient(CLIENT);
  eq(A.processCardData([V5_JULIA], 'test-fixture', JSON.stringify(V5_EXP)), true, 'the load reports that it held cards');
  const N = A.norm;
  for (const nm of ['Julia Sowinski', 'Julia Sowinski (G6)']) assert(A.cardInfo.get(N(nm)), nm + ' is known');
  const j = A.cardInfo.get(N('Julia Sowinski'));
  eq(j.clansArr[0], 'Lasombra'); eq(j.cap, 5); eq(j.disc, 'obl pot DOM'); assert(/\+1 transfer/.test(j.text), 'her text');
  assert(A.cardImageNames.has('juliasowinskig6'), 'the picture is the file KRCG serves (static.krcg.org/card/juliasowinskig6.jpg)');
  const e = A.precons.get('Fifth Edition :: Secrets of New York');
  assert(e, 'the bundle is named from expansions.json, not "V5 :: SoNY" (got: ' + [...A.precons.keys()].join(', ') + ')');
  eq(e.crypt.get('Julia Sowinski'), 2, 'listed under the name a deck list writes (her unicity suffix is empty: no "(G6)")');
  eq(e.code, 'V5'); eq(e.date, '2026-10-31', 'the bundle\'s own release date'); eq(e.newBlood, false, 'a 54-card expansion, not a New Blood pack');
  assert(A.catalog.v5.some(c => c.name === 'Julia Sowinski'), 'the Deck Lab catalog lists her under V5');
  eq(A.cardDBSrc, 'test-fixture v5', 'the support dump names the shape it loaded (B-63)');
  eq(A.krcgExpRaw, JSON.stringify(V5_EXP), 'the expansions text is kept to be cached beside the card data');
});

test('v2.6.168: a v5 card\'s cost is read from the real shape {type: "Pool" | "Blood", value} -- every library cost read blank', () => {
  const ix = API.buildCardIndex([v5l(100001, '.44 Magnum', ['.44 Magnum'], ['Equipment'], { type: 'Pool', value: 2 }),
    v5l(100142, 'Awe', ['Awe'], ['Action Modifier'], { type: 'Blood', value: 'X' }), v5l(100116, 'Augur', ['Augur'], ['Power'], { type: 'Conviction', value: 1 }),
    v5l(100149, 'Behind You!', ['Behind You!'], ['Combat'], null)]);
  const g = n => ix.info.get(API.norm(n));
  eq(g('.44 Magnum').pool, '2'); eq(g('.44 Magnum').blood, '');
  eq(g('Awe').blood, 'X', 'an X cost stays X'); eq(g('Awe').pool, '');
  eq(g('Augur').pool + g('Augur').blood, '', 'conviction is neither pool nor blood (the v3 parser never read conviction_cost either)');
  eq(g('Behind You!').pool + g('Behind You!').blood, '', 'no cost');
  eq(API.buildCardIndex([v5l(9, 'Old Guess', ['Old Guess'], ['Master'], { type: 'pool', amount: 1 })]).info.get('oldguess').pool, '1', 'the shape v2.5.87 guessed still reads');
});

test('v2.6.168: a name two cards share goes to the card printed with it, in either file order -- "Amelia" is Amelia, "Distraction" is the action', () => {
  const list = [
    v5c(200071, 'Amelia', 'G2', '', ['Amelia', 'Amelia (G2)'], { capacity: 7 }),
    v5c(200072, 'Amelia, The Blood Red Tears', 'G3', '', ['Amelia, The Blood Red Tears', 'Amelia', 'Amelia, The Blood Red Tears (G3)', 'Amelia (G3)'], { capacity: 5 }),
    v5l(100560, 'Distraction', ['Distraction'], ['Action']),
    v5l(101225, 'Misdirection', ['Misdirection', 'Dirección incorrecta', 'Distraction'], ['Master']),
    v5l(100149, 'Behind You!', ['Behind You!', '!'], ['Combat']), v5l(101383, 'Rant!', ['Rant!', '!'], ['Action Modifier'])];
  const N = API.norm;
  for (const l of [list, list.slice().reverse()]) {
    const ix = API.buildCardIndex(l);
    eq(ix.info.get(N('Amelia')).cap, 7, 'the bare name is the G2 Amelia, printed with it (every variant was strong and the G3 won it)');
    eq(ix.info.get(N('Amelia (G3)')).cap, 5, 'the other card keeps its own spellings'); eq(ix.info.get(N('Amelia, The Blood Red Tears')).cap, 5);
    eq(ix.map.get(N('Distraction')).join(), 'Action', 'Distraction is the action, not the master that lists it as an old name');
    eq(ix.map.get(N('Dirección incorrecta')).join(), 'Master', 'an alias nobody else claims still resolves');
    eq(ix.map.has(''), false, 'a variant that normalizes to nothing ("!") is nobody\'s name');
  }
});

test('v2.6.168: spellings the v3 list had and the v5 list leaves out still resolve -- "Theo Bell (ADV)", "Tegyrius", "Lucinde" (a saved deck stays legal)', () => {
  const list = [
    v5c(201362, 'Theo Bell', 'G2', 'G2', ['Theo Bell', 'Theo Bell (G2)'], { capacity: 7 }),
    v5c(201363, 'Theo Bell', 'G2 ADV', 'G2 ADV', ['Theo Bell (G2 ADV)'], { capacity: 7, text: 'T:ADV' }),
    v5c(201613, 'Theo Bell', 'G6', 'G6', ['Theo Bell (G6)'], { capacity: 8 }),
    v5c(201352, 'Tegyrius, Vizier', 'G2', 'G2', ['Tegyrius, Vizier', 'Tegyrius, Vizier (G2)', 'Tegyrius (G2)'], { capacity: 9 }),
    v5c(201654, 'Tegyrius, Vizier', 'G6', 'G6', ['Tegyrius, Vizier (G6)', 'Tegyrius (G6)'], { capacity: 10 }),
    v5c(200873, 'Lucinde, Alastor', 'G3', 'G3', ['Lucinde, Alastor', 'Lucinde, Alastor (G3)', 'Lucinde (G3)'], { text: 'T:G3' }),
    v5c(201700, 'Lucinde, Alastor', 'G7', 'G7', ['Lucinde, Alastor (G7)', 'Lucinde (G7)'], { text: 'T:G7' })];
  const N = API.norm;
  for (const l of [list, list.slice().reverse()]) {
    const ix = API.buildCardIndex(l);
    eq(ix.info.get(N('Theo Bell (ADV)')).text, 'T:ADV', 'the export spelling of the advanced vampire');
    eq(ix.info.get(N('Theo Bell')).text, 'T:Theo Bell G2', 'the bare name stays the G2 (v2.6.169: by text -- the G2 and its advanced card share capacity 7, so a capacity check could not tell them apart)');
    eq(ix.info.get(N('Theo Bell (G6)')).cap, 8);
    eq(ix.info.get(N('Tegyrius')).cap, 9, 'the short name goes to the card KRCG gives the bare name (G2), never the G6');
    eq(ix.info.get(N('Lucinde')).text, 'T:G3'); eq(ix.info.get(N('Lucinde (G7)')).text, 'T:G7');
  }
  const deck = API.parseDeck('Crypt (5 cards)\n1x Theo Bell (ADV)\n1x Theo Bell\n1x Tegyrius\n1x Lucinde\n1x Theo Bell (G6)\nLibrary (1 cards)\n1x Not A Card\n');
  eq(API.deckUnknownNames(deck, API.buildCardIndex(list).map).join('|'), 'Not A Card', 'a list written with the v3-era spellings passes the Legal-cards gate; a misspelling is still caught');
});

test('v2.6.168: a v5 starter keeps its name and its V5 group -- the codes resolve through expansions.json, else the built-in names, else stay codes', () => {
  if (!API.krcgSetLabel || !API.preconEra || !API.krcgSetIndex) throw new Error('krcgSetLabel / preconEra / krcgSetIndex not exposed (harness needs updating)');
  const A = loadClient(CLIENT);
  const lib = Object.assign(v5l(100236, 'Bonding', ['Bonding'], ['Action Modifier']), { prints: [
    { set: { code: 'V5' }, occurrences: [{ type: 'Precon', bundle: 'PTo', copies: 4, date: null }] },
    { set: { code: 'NB3' }, occurrences: [{ type: 'Precon', bundle: 'PL', copies: 1, date: null }] },
    { set: { code: 'ZZ' }, occurrences: [{ type: 'Precon', bundle: 'Q1', copies: 1, date: null }] }] });
  A.processCardData([lib], 'test-fixture');   // no expansions.json read: the built-in names
  const e = A.precons.get('Fifth Edition :: Toreador');
  assert(e, 'V5 + PTo is "Fifth Edition :: Toreador" (it was "V5 :: PTo"); keys: ' + [...A.precons.keys()].join(', '));
  eq(A.preconEra(e), 'v5', 'and a V5 starter (every v5 starter read as Legacy)');
  const nb = A.precons.get('New Blood III :: Lasombra'); assert(nb && nb.newBlood, 'New Blood III :: Lasombra is a New Blood bundle, matched to the Lasombra starter by name');
  assert(A.precons.get('ZZ :: Q1'), 'a code nobody has named stays a code');
  eq(A.preconEra({ set: 'Fifth Edition', code: null }), 'v5', 'a v3 entry keeps its name rule'); eq(A.preconEra({ set: 'Camarilla Edition', code: 'CE' }), 'legacy');
  A.processCardData([lib], 'test-fixture', [{ code: 'ZZ', name: 'Zed Set', release_date: '2027-01-01', bundles: { Q1: { code: 'Q1', name: 'Queue', release_date: null } } }]);
  assert(A.precons.get('Zed Set :: Queue'), 'a set expansions.json names'); eq(A.precons.get('Zed Set :: Queue').date, '2027-01-01', 'dated by the set when the bundle has no date');
  assert(A.precons.get('Fifth Edition :: Toreador'), 'a set the fetched file does not list keeps its built-in name');
  const L = A.krcgSetLabel;
  eq(JSON.stringify(L('constructor', '__proto__', null)), '{"set":"constructor","precon":"__proto__","date":""}', 'an object key is a code, never a function');
  eq(L('V5', 'SoNY', null).precon, 'Secrets of New York', 'the built-in names know the 31 Oct bundles'); eq(L('V5', 'NBr', null).precon, 'Noites Brasileiras');
  eq(A.krcgSetIndex('nope'), null); eq(A.krcgSetIndex([{ code: 'X' }]), null, 'a set without bundles is not the file');
});

test('v2.6.168: a cached copy written before v2.6.168 (no shape stamp: KRCG\'s v3 file) is refreshed once; a stamped copy keeps the weekly rule', () => {
  const now = Date.now(), fresh = now - 1000;
  eq(API.vtesStale(fresh, now), false, 'two arguments: the v2.6.76 rule unchanged');
  eq(API.vtesStale(fresh, now, { json: '[]', ts: fresh }), true, 'a fresh copy with no fmt is stale');
  eq(API.vtesStale(fresh, now, { json: '[]', ts: fresh, fmt: 'v5' }), false);
  eq(API.vtesStale(fresh, now, { json: '[]', ts: fresh, fmt: 'v3' }), false, 'a v3 copy from the box or a file, stamped, waits its week');
  eq(API.vtesStale(fresh, now, { json: '[]', ts: fresh, fmt: 'v3', fallback: true }), true, 'v2.6.169: the v3 file read because the dump failed does not -- the next start tries the dump again');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const body = html.slice(html.indexOf('function loadCardDB(){'), html.indexOf('function _loadCardDBFetch(){'));
  assert(/vtesStale\(c\.ts, Date\.now\(\), c\)/.test(body), 'loadCardDB hands the record in');
  assert(/put\(\{json:raw, exp:krcgExpRaw\|\|null, fmt:fmt\|\|null/.test(html), 'and every cache write stamps the shape and keeps the set names');
});

test('v2.6.168: Settings > From file takes vtes.json and expansions.json at once and tells them apart', () => {
  if (!API.vtesFileKind || !API.vtesFmt) throw new Error('vtesFileKind / vtesFmt not exposed (harness needs updating)');
  const K = API.vtesFileKind;
  eq(K(V5_EXP), 'exp'); eq(K([V5_JULIA]), 'cards'); eq(K([{ name: 'X', types: ['Master'] }]), 'cards', 'a v3 list');
  eq(K({ cards: [V5_JULIA] }), 'cards'); eq(K({}), null); eq(K([]), null); eq(K(null), null); eq(K('[]'), null);
  eq(K([{ code: 'V5' }]), null, 'a set list without bundles is neither');
  eq(API.vtesFmt([V5_JULIA]), 'v5'); eq(API.vtesFmt([{ name: 'X', types: ['Master'] }]), 'v3');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/<input type="file" id="jsonFile" accept="\.json,application\/json" multiple/.test(html), 'the picker takes two files');
});

testA('v2.6.168: the boot reads KRCG\'s v5 dump first and the v3 file only when the dump fails; expansions.json rides along and never fails the load', async () => {
  const V5URL = 'https://static.krcg.org/data/v5/vtes.json', V3URL = 'https://static.krcg.org/data/vtes.json', EXPURL = 'https://static.krcg.org/data/v5/expansions.json';
  const until = async (f, ms) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > (ms || 3000)) return false; await new Promise(r => setTimeout(r, 10)); } return true; };
  const boot = served => {
    const asked = [];
    const A = loadClient(CLIENT, { fetch: url => { asked.push(String(url)); const b = served[url];
      return Promise.resolve(b === undefined ? { ok: false, status: 404, text: () => Promise.resolve('Not found') } : { ok: true, status: 200, text: () => Promise.resolve(b) }); } });
    return { A, krcg: () => asked.filter(u => /krcg\.org\/data\//.test(u)) };
  };
  const V3_LIST = JSON.stringify([{ id: 999001, name: 'Test Elder', _name: 'Test Elder', types: ['Vampire'], card_text: 'Sabbat elder.', capacity: 9, clans: ['Lasombra'] }]);
  { // the dump and its names (v2.6.169: the served file names the bundle differently from the built-in table, so the test can tell who named it)
    const { A, krcg } = boot({ [V5URL]: JSON.stringify([V5_JULIA]), [EXPURL]: JSON.stringify(V5_EXP_MARKED) });
    assert(await until(() => A.cardInfo), 'the boot loaded the card data (asked: ' + krcg().join(', ') + ')');
    assert(A.cardInfo.get('juliasowinski'), 'Julia is in the database');
    eq(A.cardDBSrc, 'KRCG v5'); assert(krcg().includes(V5URL) && krcg().includes(EXPURL), 'the dump and expansions.json were asked for');
    eq(krcg().includes(V3URL), false, 'the old file is not asked for when the dump arrives');
    assert(await until(() => A.precons && A.precons.get('Fifth Edition :: Secrets of New York (served)')), 'named from the served file (keys: ' + (A.precons ? [...A.precons.keys()].join(', ') : 'none') + ')');
  }
  { // the dump fails: the old file
    const { A, krcg } = boot({ [V3URL]: V3_LIST });
    assert(await until(() => A.cardInfo), 'the boot fell back to the v3 file (asked: ' + krcg().join(', ') + ')');
    eq(A.cardDBSrc, 'KRCG v3'); assert(A.cardInfo.get('testelder'));
    assert(krcg().indexOf(V5URL) >= 0 && krcg().indexOf(V5URL) < krcg().indexOf(V3URL), 'the dump first, then the old file');
  }
  { // expansions.json missing: the load still succeeds, with the built-in names
    const { A } = boot({ [V5URL]: JSON.stringify([V5_JULIA]) });
    assert(await until(() => A.cardInfo), 'a missing expansions.json does not fail the load');
    assert(A.precons.get('Fifth Edition :: Secrets of New York'), 'the built-in names fill in');
  }
});

/* ---------- v2.6.169: the independent review of v2.6.168 -- two loader defects, reproduced first ----------
   (1) one failed download of the v5 dump replaced a good v5 copy with KRCG's frozen v3 file, stamped fresh for a week;
   (2) the box's own images/vtes.json waited on static.krcg.org's expansions.json before the table could use it.
   fakeIDB: an IndexedDB the loader can use (open, transaction, objectStore get/put/delete/clear/openCursor), async like the
   real one; the Map it wraps survives a reload, so two loadClient calls are two starts of the same browser. */
const fakeIDB = (store, puts) => {   // v2.6.170: `puts` (an array) records every key written
  const later = f => setTimeout(f, 0), copy = v => JSON.parse(JSON.stringify(v));
  const db = { objectStoreNames: { contains: () => true }, createObjectStore() {},
    transaction() {
      const tx = { oncomplete: null, onerror: null, error: null, objectStore() { return {
        put(v, k) { store.set(k, copy(v)); if (puts) puts.push(k); later(() => tx.oncomplete && tx.oncomplete()); },
        get(k) { const r = { result: undefined, onsuccess: null, onerror: null }; later(() => { r.result = store.has(k) ? copy(store.get(k)) : undefined; if (r.onsuccess) r.onsuccess(); }); return r; },
        delete(k) { store.delete(k); later(() => tx.oncomplete && tx.oncomplete()); },
        clear() { store.clear(); later(() => tx.oncomplete && tx.oncomplete()); },
        openCursor() { const r = { result: null, onsuccess: null, onerror: null }, keys = [...store.keys()]; let i = 0;
          const step = () => later(() => { r.result = i < keys.length ? { key: keys[i], value: copy(store.get(keys[i])), continue() { i++; step(); } } : null; if (r.onsuccess) r.onsuccess(); });
          step(); return r; } }; } };
      return tx; } };
  return { open() { const r = { result: db, onsuccess: null, onerror: null, onupgradeneeded: null }; later(() => r.onsuccess && r.onsuccess()); return r; } };
};
const V5_EXP_MARKED = JSON.parse(JSON.stringify(V5_EXP)); V5_EXP_MARKED[0].bundles.SoNY.name = 'Secrets of New York (served)';   // a name the built-in table does not have
const KRCG_URL = { v5: 'https://static.krcg.org/data/v5/vtes.json', v3: 'https://static.krcg.org/data/vtes.json', exp: 'https://static.krcg.org/data/v5/expansions.json' };
const untilT = async (f, ms) => { const t0 = Date.now(); while (!f()) { if (Date.now() - t0 > (ms || 3000)) return false; await new Promise(r => setTimeout(r, 10)); } return true; };
const settle = ms => new Promise(r => setTimeout(r, ms || 60));
const served = (files, asked) => url => { url = String(url); asked.push(url); const b = files[url];
  if (b && typeof b.then === 'function') return b;   // a hanging or held answer
  return Promise.resolve(b === undefined ? { ok: false, status: url === KRCG_URL.v5 ? 503 : 404, text: () => Promise.resolve('no') } : { ok: true, status: 200, text: () => Promise.resolve(b) }); };
const V3_ELDER = JSON.stringify([{ id: 999001, name: 'Test Elder', _name: 'Test Elder', types: ['Vampire'], card_text: 'Sabbat elder.', capacity: 9, clans: ['Lasombra'] }]);

testA('v2.6.174: KRCG\'s default file is the v5 dump since 8 Nov -- what arrives by the second address is judged by its shape: v5 is a normal copy (fresh, not "the older v3 file", not downloaded again), v3 is still the stopgap', async () => {
  { // no copy, the dump's own path down, KRCG's default path answering with the v5 dump (what static.krcg.org does today)
    const store = new Map(), asked = [];
    const A = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v3]: JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: JSON.stringify(V5_EXP) }, asked) });
    assert(await untilT(() => store.has('_vtesJson')), 'cached (asked: ' + asked.join(', ') + ')');
    assert(asked.includes(KRCG_URL.v5) && asked.includes(KRCG_URL.v3), 'the dump first, then the default address');
    const rec = store.get('_vtesJson');
    eq(rec.fmt, 'v5'); eq(rec.fallback, false, 'the current dump by another path is no stopgap (v2.6.173: true)');
    assert(A.cardInfo && A.cardInfo.get('juliasowinski'), 'and it has the new sets');
    eq(A.vtesStale(rec.ts, Date.now(), rec), false, 'fresh: the next start does not download 8.9 MB again');
    assert(!/older v3 file/.test(A.vtesCacheNote(rec, true)), 'Settings does not call it the older file: ' + A.vtesCacheNote(rec, true));
    eq(A.KRCG_DATA_DEFAULT_URL, KRCG_URL.v3, 'the second address is KRCG\'s default file');
  }
  { // the same path answering with a v3-shaped file (KRCG before 8 Nov, or a mirror that still has it): the stopgap, as in v2.6.169
    const store = new Map(), asked = [];
    loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v3]: V3_ELDER }, asked) });
    assert(await untilT(() => store.has('_vtesJson')), 'cached (asked: ' + asked.join(', ') + ')');
    const rec = store.get('_vtesJson');
    eq(rec.fmt, 'v3'); eq(rec.fallback, true, 'a v3-shaped file is still marked: the newest sets are missing, and the next start tries the dump');
  }
});
testA('v2.6.169: a failed v5 download keeps the copy this browser has -- the v3 file only when there is none, and then the next start tries the dump again', async () => {
  const WEEK = 7 * 24 * 3600e3, old = Date.now() - WEEK - 24 * 3600e3;
  { // a v5 copy eight days old, the weekly refresh meets a 503 on the dump while the v3 file answers
    const store = new Map([['_vtesJson', { json: JSON.stringify([V5_JULIA]), exp: JSON.stringify(V5_EXP), fmt: 'v5', size: 1, ts: old }]]), asked = [];
    const A = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v3]: V3_ELDER, [KRCG_URL.exp]: JSON.stringify(V5_EXP) }, asked) });
    assert(await untilT(() => asked.includes(KRCG_URL.v5) && !A.cardDBLoading), 'the stale copy was refreshed (asked: ' + asked.join(', ') + ')');
    await settle();
    assert(A.cardInfo && A.cardInfo.get('juliasowinski'), 'Julia is still in the database (src: ' + A.cardDBSrc + ')');
    eq(A.cardInfo.get('testelder'), undefined, 'the v3 file did not replace it');
    eq(asked.includes(KRCG_URL.v3), false, 'nor was it downloaded: the copy we have is newer than KRCG\'s frozen v3 file');
    const rec = store.get('_vtesJson');
    eq(rec.fmt, 'v5', 'the cached copy is still the v5 one'); eq(rec.ts, old, 'untouched, so it is still stale: the next start tries the dump again');
    eq(A.cardDBGen, 1, 'v2.6.170: the copy in use is kept as it is, not read a second time'); eq(A.cardDBSrc, 'cached/offline v5', 'and the support dump still says the refresh failed');
  }
  { // no copy at all: the v3 file is the stopgap, cached as one
    const store = new Map(), asked = [];
    const A = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v3]: V3_ELDER }, asked) });
    assert(await untilT(() => store.has('_vtesJson')), 'the stopgap is cached (asked: ' + asked.join(', ') + ')');
    eq(A.cardDBSrc, 'KRCG v3'); assert(A.cardInfo.get('testelder'));
    const rec = store.get('_vtesJson');
    eq(rec.fmt, 'v3'); eq(rec.fallback, true, 'marked: KRCG\'s v3 file, read because the dump failed');
    eq(A.vtesStale(rec.ts, Date.now(), rec), true, 'so it is stale at once');
    // the next start, the dump still down: the copy is used, the 7 MB v3 file is not fetched again
    const asked2 = [];
    const B = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v3]: V3_ELDER }, asked2) });
    assert(await untilT(() => asked2.includes(KRCG_URL.v5) && !B.cardDBLoading), 'the next start tried the dump (asked: ' + asked2.join(', ') + ')');
    await settle();
    assert(B.cardInfo && B.cardInfo.get('testelder'), 'and kept the copy it has'); eq(asked2.includes(KRCG_URL.v3), false, 'without downloading the v3 file again');
    // the start after, the dump is back
    const asked3 = [];
    const C = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v5]: JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: JSON.stringify(V5_EXP), [KRCG_URL.v3]: V3_ELDER }, asked3) });
    assert(await untilT(() => store.get('_vtesJson').fmt === 'v5'), 'the dump replaced the stopgap (asked: ' + asked3.join(', ') + ')');
    assert(C.cardInfo.get('juliasowinski')); eq(store.get('_vtesJson').fallback, false, 'a dump read normally is no stopgap');
  }
  { // a corrupt copy is no copy: the v3 file still loads
    const store = new Map([['_vtesJson', { json: '{not json', fmt: 'v5', size: 1, ts: old }]]), asked = [];
    const A = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v3]: V3_ELDER }, asked) });
    assert(await untilT(() => A.cardInfo && A.cardInfo.get('testelder')), 'a broken cache falls through to the v3 file (asked: ' + asked.join(', ') + ')');
  }
});

testA('v2.6.169: the box\'s own vtes.json is used the moment it arrives -- KRCG\'s names follow when they come, and the copy is cached once', async () => {
  let release; const held = new Promise(r => { release = () => r({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(V5_EXP_MARKED)) }); });
  const store = new Map(), asked = [], puts = [];
  const A = loadClient(CLIENT, { indexedDB: fakeIDB(store, puts), storage: { 'elysium.convenience': JSON.stringify({ cardDB: true, dbDefault: true, localImg: true }) },
    fetch: served({ 'images/vtes.json': JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: held }, asked) });
  assert(await untilT(() => A.cardInfo && A.cardInfo.get('juliasowinski'), 1500), 'the table has the database while static.krcg.org has not answered (asked: ' + asked.join(', ') + ')');
  eq(A.cardDBLoading, false, 'and the load is over'); eq(A.cardDBSrc, 'local folder v5');
  assert(A.precons.get('Fifth Edition :: Secrets of New York'), 'the starters carry the names at hand (the built-in ones)');
  eq(asked.filter(u => /krcg\.org\/data\//.test(u)).join(), KRCG_URL.exp, 'KRCG is asked only for the names');
  release();
  assert(await untilT(() => A.precons.get('Fifth Edition :: Secrets of New York (served)')), 'KRCG\'s names re-label the starters when they arrive (keys: ' + [...A.precons.keys()].join(', ') + ')');
  assert(await untilT(() => store.has('_vtesJson')), 'the copy is cached');
  eq(store.get('_vtesJson').exp, JSON.stringify(V5_EXP_MARKED), 'with the names it is used with'); eq(store.get('_vtesJson').fmt, 'v5');
  await settle(); eq(puts.filter(k => k === '_vtesJson').length, 1, 'v2.6.170: written once (the names did not cost a second 9 MB write)');
  // a newer load while the names are on the way: the late names leave it alone
  let release2; const held2 = new Promise(r => { release2 = () => r({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(V5_EXP)) }); });
  const store2 = new Map(), asked2 = [];
  const B = loadClient(CLIENT, { indexedDB: fakeIDB(store2), storage: { 'elysium.convenience': JSON.stringify({ cardDB: true, dbDefault: true, localImg: true }) },
    fetch: served({ 'images/vtes.json': JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: held2 }, asked2) });
  assert(await untilT(() => B.cardInfo && B.cardInfo.get('juliasowinski'), 1500), 'loaded');
  const gen = B.cardDBGen;
  eq(B.processCardData([{ id: 999002, name: 'Picked By Hand', _name: 'Picked By Hand', types: ['Master'], card_text: 'x' }], 'file'), true, 'a file picked by hand (Settings > From file) takes over');
  assert(B.cardDBGen > gen, 'every load counts');
  const keys = [...B.precons.keys()].join();
  release2(); await settle(120);
  eq([...B.precons.keys()].join(), keys, 'the box load\'s late names did not rebuild the starters of the newer load');
  eq(store2.has('_vtesJson'), false, 'nor did it cache the box\'s file over it');
});

testA('v2.6.169: KRCG\'s expansions.json is asked for at most a few seconds -- a request that never answers is given up', async () => {
  const A = loadClient(CLIENT, { fetch: () => new Promise(() => {}) });
  const t0 = Date.now(), p = A.krcgExpFetch(40);
  eq(p.done, false, 'not settled yet');
  eq(await Promise.race([p, settle(1500).then(() => 'still waiting')]), null, 'a hanging request gives up and gives no names'); assert(Date.now() - t0 < 1000, 'within the bound');
  eq(p.done, true, 'and says so (the loader reads it to know whether the names are in)');
  const B = loadClient(CLIENT, { fetch: () => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(V5_EXP)) }) });
  const q = B.krcgExpFetch(); eq(await q, JSON.stringify(V5_EXP)); eq(q.done, true); eq(q.val, JSON.stringify(V5_EXP));
  const C = loadClient(CLIENT, { fetch: () => Promise.resolve({ ok: true, status: 200, text: () => Promise.resolve('[{"code":"X"}]') }) });
  eq(await C.krcgExpFetch(), null, 'a file that is not expansions.json gives no names');
});

test('v2.6.169: Flight is spelled as the v3 file spelled it (FLIGHT) -- the v5 dump writes the trigram fli, which the preview and the catalog search did not know', () => {
  const crow = { id: 100102, printed_name: 'As the Crow', suffix: '', unicity_suffix: '', kind: 'Library', name_variants: [{ type: 'Lexicographical', name: 'As the Crow' }],
    types: ['Action Modifier'], text: 'Only usable after resolution of a successful action.\n[FLIGHT] Unlock this minion.', discipline_requirement: { type: 'Mono', disciplines: ['fli'] }, prints: [] };
  const m = API.parseV5Card(crow).meta;
  eq(m.disc, 'FLIGHT', 'the v3 file\'s spelling, which the search tags read'); eq(JSON.stringify(m.disciplines), '["FLIGHT"]');
  const pot = API.parseV5Card(Object.assign({}, crow, { discipline_requirement: { type: 'Mono', disciplines: ['pot'] } })).meta;
  eq(pot.disc, 'pot', 'every other discipline keeps its trigram (the v3 file wrote them the same way)');
});

test('v2.6.169: a deck\'s era is decided by its cards, not by how a list spells them -- "Admonitions, The" is The Admonitions, a Legacy card', () => {
  const A = loadClient(CLIENT);
  const adm = { id: 100023, printed_name: 'The Admonitions', suffix: '', unicity_suffix: '', kind: 'Library', types: ['Master'], text: 'Unique master.',
    name_variants: [{ type: 'Lexicographical', name: 'The Admonitions' }, { type: 'Lexicographical', name: 'Admonitions, The' }, { type: 'Vernacular', name: 'Admonitions' }],
    prints: [{ set: { code: 'BH' }, occurrences: [{ type: 'Rarity' }] }, { set: { code: 'Third' }, occurrences: [{ type: 'Rarity' }] }] };
  const bond = Object.assign(v5l(100236, 'Bonding', ['Bonding'], ['Action Modifier']), { prints: [{ set: { code: 'V5' }, occurrences: [{ type: 'Precon', bundle: 'PTo', copies: 4, date: '2020-11-30' }] }] });
  A.processCardData([adm, bond], 'test-fixture');
  assert(A.catalog.legacy.some(c => c.name === 'The Admonitions') && A.catalog.v5.some(c => c.name === 'Bonding'), 'the catalog holds one of each');
  eq(A.eraFromCardNames(['Bonding', 'The Admonitions']), 'legacy');
  eq(A.eraFromCardNames(['Bonding', 'Admonitions, The']), 'legacy', 'the spelling older lists write (and KRCG\'s v3 file used) is the same Legacy card');
  eq(A.eraFromCardNames(['Bonding', 'Admonitions']), 'legacy', 'so is the short name');
  eq(A.eraFromCardNames(['Bonding']), 'v5'); eq(A.eraFromCardNames(['Bonding', 'Not A Card']), 'v5', 'an unknown name decides nothing');
});

/* ---------- v2.6.170: the second review (of v2.6.169's fixes) ---------- */
testA('v2.6.170: the KRCG path does not wait for expansions.json either -- the dump is used when it arrives, the names re-label when they come, one write', async () => {
  let release; const held = new Promise(r => { release = () => r({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(V5_EXP_MARKED)) }); });
  const store = new Map(), asked = [], puts = [];
  const A = loadClient(CLIENT, { indexedDB: fakeIDB(store, puts), fetch: served({ [KRCG_URL.v5]: JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: held }, asked) });
  assert(await untilT(() => A.cardInfo && A.cardInfo.get('juliasowinski'), 1500), 'the dump is in use while the names are on the way (asked: ' + asked.join(', ') + ')');
  eq(A.cardDBSrc, 'KRCG v5'); eq(A.cardDBLoading, false); assert(A.precons.get('Fifth Edition :: Secrets of New York'), 'with the built-in names');
  await settle(); eq(store.has('_vtesJson'), false, 'saved only when the names have settled');
  release();
  assert(await untilT(() => A.precons.get('Fifth Edition :: Secrets of New York (served)')), 'KRCG\'s names re-label the starters');
  assert(await untilT(() => store.has('_vtesJson'))); await settle();
  eq(puts.filter(k => k === '_vtesJson').length, 1, 'one write'); eq(store.get('_vtesJson').exp, JSON.stringify(V5_EXP_MARKED));
  eq(A.cardDBRecTs, store.get('_vtesJson').ts, 'and the copy in use is known to be that record');
});

testA('v2.6.170: From file with expansions.json alone names the copy in use and keeps its age -- and waits while the copy in use is not saved yet', async () => {
  if (!API.vtesNamesFromFile) throw new Error('vtesNamesFromFile not exposed (harness needs updating)');
  const old = Date.now() - 8 * 24 * 3600e3;
  { // a stale v5 copy, kept after a failed refresh: the names change, the age does not
    const store = new Map([['_vtesJson', { json: JSON.stringify([V5_JULIA]), exp: null, fmt: 'v5', size: 1, ts: old }]]), asked = [];
    const A = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({}, asked) });
    assert(await untilT(() => asked.includes(KRCG_URL.v5) && !A.cardDBLoading), 'the refresh was tried (asked: ' + asked.join(', ') + ')');
    await settle();
    const toasts = []; A.toast = m => toasts.push(String(m));
    eq(await A.vtesNamesFromFile(JSON.stringify(V5_EXP_MARKED), 'expansions.json'), true, 'the names are applied');
    assert(A.precons.get('Fifth Edition :: Secrets of New York (served)'), 'to the starters'); assert(toasts.some(t => /Starter names loaded from expansions\.json/.test(t)), 'and it says so');
    await settle();
    const rec = store.get('_vtesJson');
    eq(rec.ts, old, 'the copy keeps its age -- still stale, so the next start tries the dump (v2.6.169 stamped it fresh: a week)');
    eq(rec.exp, JSON.stringify(V5_EXP_MARKED)); eq(rec.fmt, 'v5'); eq(rec.fallback, false);
    eq(A.vtesStale(rec.ts, Date.now(), rec), true);
  }
  { // a fresh download in use, its names on the way, an older copy saved: the file must not swap the older copy in
    let release; const held = new Promise(r => { release = () => r({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(V5_EXP)) }); });
    const store = new Map([['_vtesJson', { json: V3_ELDER, fmt: 'v3', size: 1, ts: old }]]), asked = [];
    const B = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v5]: JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: held }, asked) });
    assert(await untilT(() => B.cardInfo && B.cardInfo.get('juliasowinski'), 1500), 'the fresh dump is in use (asked: ' + asked.join(', ') + ')');
    const toasts = []; B.toast = m => toasts.push(String(m));
    eq(await B.vtesNamesFromFile(JSON.stringify(V5_EXP_MARKED), 'expansions.json'), false, 'the file waits');
    assert(toasts.some(t => /not saved yet/.test(t)), 'and says why (' + toasts.join(' | ') + ')');
    assert(B.cardInfo.get('juliasowinski') && !B.cardInfo.get('testelder'), 'the fresh dump stays in use (v2.6.169 swapped the older saved copy in)');
    release();
    assert(await untilT(() => store.get('_vtesJson').fmt === 'v5'), 'and is saved when its names come');
    eq(await B.vtesNamesFromFile(JSON.stringify(V5_EXP_MARKED), 'expansions.json'), true, 'then the file is taken');
  }
  { // a first download in use, nothing saved yet: the file waits too (it has no copy to name but the unsaved one)
    const held = new Promise(() => {}), store = new Map(), asked = [];
    const C = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served({ [KRCG_URL.v5]: JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: held }, asked) });
    assert(await untilT(() => C.cardInfo && C.cardInfo.get('juliasowinski'), 1500), 'in use');
    const toasts = []; C.toast = m => toasts.push(String(m));
    eq(await C.vtesNamesFromFile(JSON.stringify(V5_EXP), 'expansions.json'), false); assert(toasts.some(t => /not saved yet/.test(t)), 'the same reason');
  }
});

testA('v2.6.170: Refresh keeps the copy in use when the dump fails -- even a first download that is not saved yet', async () => {
  if (!API.vtesRefresh) throw new Error('vtesRefresh not exposed (harness needs updating)');
  let release; const held = new Promise(r => { release = () => r({ ok: true, status: 200, text: () => Promise.resolve(JSON.stringify(V5_EXP)) }); });
  const files = { [KRCG_URL.v5]: JSON.stringify([V5_JULIA]), [KRCG_URL.exp]: held }, store = new Map(), asked = [];
  const A = loadClient(CLIENT, { indexedDB: fakeIDB(store), fetch: served(files, asked) });
  assert(await untilT(() => A.cardInfo && A.cardInfo.get('juliasowinski'), 1500), 'a first download in use, its names on the way');
  delete files[KRCG_URL.v5]; files[KRCG_URL.v3] = V3_ELDER; files[KRCG_URL.exp] = JSON.stringify(V5_EXP);   // KRCG's dump goes down, the v3 file answers
  asked.length = 0; const gen = A.cardDBGen;
  A.vtesRefresh();
  assert(A.cardInfo && A.cardInfo.get('juliasowinski'), 'the copy in use is not cleared while the refresh runs');
  assert(await untilT(() => asked.includes(KRCG_URL.v5) && !A.cardDBLoading), 'the refresh tried the dump (asked: ' + asked.join(', ') + ')');
  await settle();
  assert(A.cardInfo.get('juliasowinski') && !A.cardInfo.get('testelder'), 'and kept the copy in use (v2.6.169: KRCG\'s v3 file)');
  eq(asked.includes(KRCG_URL.v3), false, 'the v3 file was not asked for'); eq(A.cardDBGen, gen, 'nothing was loaded over it');
  release();
  assert(await untilT(() => store.has('_vtesJson') && store.get('_vtesJson').fmt === 'v5'), 'the first download is saved when its names come');
});

test('v2.6.170: Settings\' cache line says what a stopgap copy needs -- with automatic refresh off, only Refresh helps', () => {
  const N = API.vtesCacheNote; if (!N) throw new Error('vtesCacheNote not exposed (harness needs updating)');
  const ts = Date.UTC(2026, 10, 2, 12);
  eq(N(null, true), 'Not cached.'); eq(N({ json: '[]' }, true), 'Not cached.', 'a record without a date');
  assert(/^Cached .+\.$/.test(N({ ts, fmt: 'v5' }, true)) && !/v3/.test(N({ ts, fmt: 'v5' }, true)), 'a copy: its date only');
  assert(/older v3 file/.test(N({ ts, fmt: 'v3', fallback: true }, true)) && /next start tries the current file again/.test(N({ ts, fmt: 'v3', fallback: true }, true)), 'a stopgap, refresh on');
  const off = N({ ts, fmt: 'v3', fallback: true }, false);
  assert(/press Refresh/.test(off) && !/next start/.test(off), 'with automatic refresh off the next start fetches nothing, so the line does not promise it (' + off + ')');
});

/* ---------- v2.6.173 THE WATCHED DOOR: the client half of the bot project's security handoff (11 Nov 2026) ---------- */
const _c173 = require('crypto'), _fs173 = require('fs'), _vm173 = require('vm');
const HTML173 = _fs173.readFileSync(CLIENT, 'utf8');
test('v2.6.173: the hand escrow\'s own SHA-256, HMAC and PBKDF2 give the published answers (FIPS 180-4, RFC 4231, RFC 7914) -- client/CLAUDE.md named a test-crypto.js that never reached the repo', () => {
  const E = API.ESC; if (!E) throw new Error('ESC not exposed (harness needs updating)');
  eq(E.sha256hex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', 'SHA-256 of nothing');
  eq(E.sha256hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad', 'FIPS 180-4: abc');
  eq(E.sha256hex('abcdbcdecdefdefgefghfghighijhijkijkljklmklmnlmnomnopnopq'), '248d6a61d20638b8e5c026930c3e6039a33ce45964ff2167f6ecedd419db06c1', 'FIPS 180-4: two blocks');
  eq(E.sha256hex('a'.repeat(1000000)), 'cdc76e5c9914fb9281a1c7e284d73e67f1809a48a497200e046d39ccc7112cd0', 'FIPS 180-4: a million a');
  eq(E.hmachex('\x0b'.repeat(20), 'Hi There'), 'b0344c61d8db38535ca8afceaf0bf12b881dc200c9833da726e9376c2e32cff7', 'RFC 4231 case 1');
  eq(E.hmachex('Jefe', 'what do ya want for nothing?'), '5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843', 'RFC 4231 case 2');
  eq(E.pbkdf2hex('passwd', 'salt', 1, 64), '55ac046e56e3089fec1691c22544b605f94185216dde0465e68b9d57c20dacbc49ca9cccf179b645991664b39d77ef317c71b845b1e30bd509112041d3a19783', 'RFC 7914 §11, c=1');
  eq(E.pbkdf2hex('Password', 'NaCl', 80000, 64), '4ddcd8f60b98be21830cee5ef22701f9641a4418d04c0414aeff08876b34ab56a1d425a1225833549adb841b51c9b3176a272bdebba1d078478f62b397f33c8d', 'RFC 7914 §11, c=80000');
  // and against Node's own primitives where the RFC inputs cannot be strings: a key longer than a block, text past ASCII, a message across blocks
  for (const [k, m] of [['k'.repeat(131), 'Test Using Larger Than Block-Size Key - Hash Key First'], ['nyckel \u00e5\u00e4\u00f6 \u2014 \ud83e\udd87', 'Bl\u00e5tt blod '.repeat(40)], ['', '']]) {
    eq(E.hmachex(k, m), _c173.createHmac('sha256', Buffer.from(k, 'utf8')).update(Buffer.from(m, 'utf8')).digest('hex'), 'HMAC beside Node for a ' + k.length + '-char key');
    eq(E.sha256hex(m), _c173.createHash('sha256').update(m, 'utf8').digest('hex'), 'SHA-256 beside Node');
  }
  eq(E.pbkdf2hex('a fun phrase', 'room-salt', E.ITER, 64), _c173.pbkdf2Sync('a fun phrase', 'room-salt', E.ITER, 64, 'sha256').toString('hex'), 'PBKDF2 at the escrow\'s own ' + E.ITER + ' iterations, beside Node');
});
test('v2.6.173: the escrow\'s sealed blob is the construction it says it is -- Node\'s own primitives open the client\'s blob and seal one the client opens; a flipped byte, another password or another room salt open nothing', () => {
  const E = API.ESC; if (!E) throw new Error('ESC not exposed (harness needs updating)');
  const pw = 'a fun phrase', salt = 'RoomSalt-173';
  const keys = E.deriveKeys(pw, new TextEncoder().encode(salt));
  const dk = _c173.pbkdf2Sync(Buffer.from(pw, 'utf8'), Buffer.from(salt, 'utf8'), E.ITER, 64, 'sha256'), enc = dk.subarray(0, 32), mac = dk.subarray(32, 64);
  const ctr = (nonce, data) => { const out = Buffer.alloc(data.length);
    for (let off = 0, c = 0; off < data.length; off += 32, c++){ const cb = Buffer.alloc(4); cb.writeUInt32BE(c); const ks = _c173.createHash('sha256').update(Buffer.concat([enc, nonce, cb])).digest();
      for (let j = 0; j < 32 && off + j < data.length; j++) out[off + j] = data[off + j] ^ ks[j]; } return out; };
  const tagOf = (nonce, ct) => _c173.createHmac('sha256', mac).update(Buffer.concat([Buffer.from([1]), nonce, ct])).digest();
  const open = blob => { const raw = Buffer.from(blob.slice(3), 'base64'), nonce = raw.subarray(0, 16), tag = raw.subarray(raw.length - 32), ct = raw.subarray(16, raw.length - 32);
    return tagOf(nonce, ct).equals(tag) ? ctr(nonce, ct).toString('utf8') : null; };
  const hand = JSON.stringify(['Govern the Unaligned', 'Deflection', 'Bl\u00e5 \u00f6ga', 'x'.repeat(100)]);
  const blob = E.encrypt(keys, hand);
  assert(/^E1:/.test(blob), 'the E1 shape'); eq(open(blob), hand, 'Node opens the client\'s blob: PBKDF2 -> SHA-256 counter stream -> HMAC over version, nonce and text');
  const nonce = _c173.randomBytes(16), ct = ctr(nonce, Buffer.from(hand, 'utf8'));
  const nodeBlob = 'E1:' + Buffer.concat([nonce, ct, tagOf(nonce, ct)]).toString('base64');
  eq(E.decrypt(keys, nodeBlob), hand, 'and the client opens Node\'s');
  const raw = Buffer.from(blob.slice(3), 'base64'); raw[20] ^= 1;
  eq(E.decrypt(keys, 'E1:' + raw.toString('base64')), null, 'a flipped byte opens nothing');
  eq(E.decrypt(E.deriveKeys('another phrase', new TextEncoder().encode(salt)), blob), null, 'another password opens nothing');
  eq(E.decrypt(E.deriveKeys(pw, new TextEncoder().encode('OtherRoom')), blob), null, 'another room\'s salt opens nothing');
  assert(E.encrypt(keys, hand) !== blob, 'a fresh nonce each time');
});
test('v2.6.173: netPlainKind -- an encrypted socket or this machine says nothing; a private network, a tailnet or a bare host name is lan; anything else in clear text is open', () => {
  const K = API.netPlainKind; if (!K) throw new Error('netPlainKind not exposed (harness needs updating)');
  for (const a of ['localhost:8123', '127.0.0.1:8123', '[::1]:8123', 'foo.localhost', '0.0.0.0:8123', '']) eq(K(a, false), '', a + ' is this machine');
  for (const a of ['192.168.1.42:8123', '10.0.0.5:8123', '172.16.0.9:8123', '172.31.255.1', '100.101.1.2:8123', '100.64.0.1', '169.254.3.4',
                   'fd12::1', '[fd00::5]:8123', 'fe80::1', 'pi.local:8123', 'box.lan', 'host.home.arpa', 'machine.tail1234.ts.net', 'gaming-pc:8123'])
    eq(K(a, false), 'lan', a + ' is a network the players share');
  for (const a of ['1.2.3.4:8123', 'elysium.cards', 'play.example.com:8123', '172.32.0.1', '100.128.0.1', '192.169.0.1', '[2001:db8::7]:8123', 'ws://203.0.113.9:8123/x'])
    eq(K(a, false), 'open', a + ' is clear text across the internet');
  for (const a of ['1.2.3.4:8123', '192.168.1.42:8123', 'elysium.cards']) eq(K(a, true), '', a + ' over TLS says nothing');
  assert(/Not encrypted/.test(API.NET_PLAIN_TEXT.open) && /tunnel/.test(API.NET_PLAIN_TEXT.open) && /tailnet/.test(API.NET_PLAIN_TEXT.lan), 'the two lines');
});
test('v2.6.173: the Create/Join dialog says it before the password is typed, from the address as typed; the room bar marks only clear text across the internet', () => {
  const A = loadClient(CLIENT); if (!A.mpPlainNote) throw new Error('mpPlainNote not exposed (harness needs updating)');
  const line = { hidden: true, textContent: '', _warn: false, classList: { toggle(c, on){ if (c === 'warn') line._warn = !!on; }, add(){}, remove(){}, contains(){ return false; } } };
  const addr = { value: '' };
  A.__doc._ids.mpPlain = line; A.__doc._ids.mpAddr = addr;
  addr.value = '203.0.113.9'; eq(A.mpPlainNote(), 'open'); eq(line.hidden, false); assert(/across the internet/.test(line.textContent) && line._warn, 'the warning, marked');
  addr.value = '192.168.1.42'; eq(A.mpPlainNote(), 'lan'); assert(/tailnet/.test(line.textContent) && !line._warn, 'the quiet line');
  addr.value = 'https://abc.trycloudflare.com'; eq(A.mpPlainNote(), ''); eq(line.hidden, true, 'a pasted https link is wss: nothing to say');
  addr.value = 'localhost'; eq(A.mpPlainNote(), '', 'this machine');
  addr.value = ''; eq(A.mpPlainNote(), '', 'no address yet');
  A.net.addr = '203.0.113.9:8123'; A.net.sec = false; assert(/plainNet/.test(A.netPlainChip()) && /not encrypted/.test(A.netPlainChip()), 'the room bar marks a public address in clear text');
  A.net.addr = '192.168.1.42:8123'; eq(A.netPlainChip(), '', 'not a LAN table: the dialog said it once');
  A.net.addr = 'elysium.cards'; A.net.sec = true; eq(A.netPlainChip(), '', 'nor a TLS one');
  assert(/<div class="note" id="mpPlain" hidden><\/div>/.test(HTML173) && /mpPlainNote\(\);\s+\/\/ v2\.6\.173[^\n]*\n\s+openOverlay\('mpModal'\)/.test(HTML173), 'the line exists and is filled before the dialog opens');
});
test('v2.6.173: no inline event handler is left in the page -- the eight clan-symbol onerrors are gone and one capture listener hides any clan symbol that fails, nothing else', () => {
  const F = API.clanImgError; if (!F) throw new Error('clanImgError not exposed (harness needs updating)');
  eq((HTML173.match(/'[^'\n]*\son[a-z]+=\\?["']/g) || []).length, 0, 'no on*= attribute in an HTML string');
  const markup = HTML173.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '').replace(/<!--[\s\S]*?-->/g, '');
  eq((markup.match(/<[a-z][^>]*\son[a-z]+\s*=/gi) || []).length, 0, 'no on*= attribute in the markup');
  const img = cls => ({ tagName: 'IMG', style: {}, classList: { contains: c => c === cls } });
  for (const c of ['clansym', 'clansym-pool', 'sayclan']){ const t = img(c); eq(F({ target: t }), true, c); eq(t.style.display, 'none', c + ' hides'); }
  const card = img('cimg'); eq(F({ target: card }), false); eq(card.style.display, undefined, 'a card image is left to its own fallback');
  eq(F({ target: { tagName: 'DIV', classList: { contains: () => true }, style: {} } }), false, 'only images'); eq(F(null), false); eq(F({}), false);
  assert(/document\.addEventListener\('error', clanImgError, true\);/.test(HTML173), 'in the capture phase: a load error does not bubble');
});
test('v2.6.173: a CSP report goes out through the error telemetry as kind csp, once per directive and blocked thing, at most 10 a page, with nothing of the player\'s -- and not at all when error reports are off', () => {
  const posts = [];
  const A = loadClient(CLIENT, { fetch: (url, o) => { posts.push([String(url), o && o.body]); return Promise.resolve({ ok: true, status: 204, text: () => Promise.resolve('') }); } });
  if (!A.cspReport) throw new Error('cspReport not exposed (harness needs updating)');
  const ev = (d, u, smp) => ({ effectiveDirective: d, blockedURI: u, disposition: 'report', sample: smp, sourceFile: 'https://elysium.cards/', lineNumber: 7, columnNumber: 3 });
  const msg = A.cspReport(ev('script-src-elem', 'inline', 'alert(document.cookie)'));
  assert(/^CSP would block script-src-elem: inline \u201calert\(document\.cookie\)\u201d$/.test(msg), msg);
  A.cspReport(ev('script-src-elem', 'inline', 'again'));
  eq(posts.length, 1, 'the same directive and blocked thing goes out once');
  eq(posts[0][0], '/client-error');
  const body = JSON.parse(posts[0][1]);
  eq(body.kind, 'csp'); assert(/^\d+\.\d+\.\d+$/.test(body.ver), 'the client version: ' + body.ver); eq(body.line, 7); eq(body.col, 3);
  eq(body.ring, undefined, 'no ring'); eq(body.dump, undefined, 'no dump');
  for (let i = 0; i < 15; i++) A.cspReport(ev('img-src', 'https://img' + i + '.example/x.png'));
  eq(posts.length, 10, 'at most 10 a page');
  assert(/^CSP blocked /.test(A.cspReport(Object.assign(ev('connect-src', 'wss://x'), { disposition: 'enforce' }))), 'an enforcing policy says blocked');
  const B = loadClient(CLIENT, { fetch: () => { posts.push('B'); return Promise.resolve({ ok: true }); } });
  B.conv.errPing = false; const n = posts.length;
  B.cspReport(ev('script-src-elem', 'inline')); eq(posts.length, n, 'error reports switched off: nothing leaves');
});
test('v2.6.173: the head\'s guard script listens for reports from the start, keeps 50 and hands them over once the main script is up -- in plain ES5', () => {
  const m = /<script id="legacyGuard">([\s\S]*?)<\/script>/.exec(HTML173); assert(m, 'the guard script');
  assert(!/=>|\blet\b|\bconst\b|`/.test(m[1]), 'ES5: it must parse where the main script cannot');
  let listener = null; const doc = { addEventListener: (t, f) => { if (t === 'securitypolicyviolation') listener = f; }, getElementById: () => null, createElement: () => ({ setAttribute(){} }), body: { appendChild(){} } };
  const win = {}; const ctx = { window: win, document: doc, setTimeout: () => 0 }; win.document = doc;
  _vm173.runInNewContext(m[1], ctx);
  assert(typeof listener === 'function' && Array.isArray(win.__cspSeen), 'listening, with a buffer');
  for (let i = 0; i < 60; i++) listener({ n: i });
  eq(win.__cspSeen.length, 50, 'keeps at most 50 before the main script is up');
  const got = []; win.__cspOn = e => got.push(e);
  listener({ n: 'late' }); eq(got.length, 1, 'then hands each new one over'); eq(win.__cspSeen.length, 50, 'and keeps no more');
});
test('v2.6.173: the help tab\'s nav script lives in #helpNavJs (text/plain: it never runs on the page) before the main script, and the tab carries exactly that text -- so the server\'s hash of it covers the tab', () => {
  const m = /<script type="text\/plain" id="helpNavJs">([\s\S]*?)<\/script>/.exec(HTML173); assert(m, 'the #helpNavJs element');
  assert(HTML173.indexOf(m[0]) < HTML173.indexOf('<script>\n'), 'before the one attribute-less script tag (B1 and the harness key on it)');
  eq((HTML173.match(/<script>\n/g) || []).length, 1, 'still exactly one attribute-less script tag');
  assert(/querySelectorAll\('\.nav a'\)/.test(m[1]) && /hashchange/.test(m[1]) && !/<\/script/i.test(m[1]), 'the nav and the hash reveal, nothing that could end it');
  const A = loadClient(CLIENT); if (!A.helpStandalone) throw new Error('helpStandalone not exposed');
  A.__doc._ids.helpNavJs = { textContent: m[1] };
  const page = A.helpStandalone('bots');
  assert(page.indexOf('<scr' + 'ipt>' + m[1] + '</scr' + 'ipt>') > 0, 'the tab\'s one script is that text, byte for byte');
  const h = t => _c173.createHash('sha256').update(t, 'utf8').digest('base64');
  const tabScripts = []; page.replace(/<script>([\s\S]*?)<\/script>/g, (a, t) => { tabScripts.push(h(t)); return a; });
  eq(JSON.stringify(tabScripts), JSON.stringify([h(m[1])]), 'one script in the tab, with the hash of #helpNavJs');
});

/* ---------- v2.6.175: every aim is per-action; a bleed names a Methuselah (bot v0.6.225's ask) ---------- */
function aimTable(){   // the human's turn at a hotseat with one FAKE bot seat; two Toreador and the Grand Ball in hand
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true]]);
  A.conv.tournament = false; A.net.helperPolicy = null; A.net.turnSeat = 1; A.clearTable({});
  const cat = A.makeCard('Catalina Vega', 'crypt'); A.move(cat, 'ready', { x: 100, y: 60, faceDown: false }); cat.blood = 3;
  const fla = A.makeCard('Flávio Gonçalves', 'crypt'); A.move(fla, 'ready', { x: 300, y: 60, faceDown: false }); fla.blood = 3;
  const lines = () => A.errRing.map(e => e.m), last = () => lines()[lines().length - 1];
  A.uiDialog = () => Promise.resolve(null);                          // any prompt answers Cancel (the hand-size confirm: Cancel plays)
  let shown = null; A.showMenu = items => { shown = items; };
  const row = (c, ...path) => { A.cardMenu(c, 0, 0); let r = { sub: shown }; for (const l of path) r = r && r.sub && r.sub.find(x => x && x.label === l); if (!r) throw new Error('no row ' + path.join(' > ')); return r; };
  const relayed = () => { const g = T.got[2].filter(m => m.t === 'log'); return g.length ? g[g.length - 1].html : null; };
  return { A, T, cat, fla, lines, last, row, relayed };
}
testA('v2.6.175 every aim is per-action (bot v0.6.225\'s ask): the Grand Ball\'s pair rides its play line and is gone once the master phase ends -- the next hunt, bleed and card action carry no stale target (v2.6.174: "Catalina Vega hunts. Target: Flávio Gonçalves.")', async () => {
  const { A, cat, fla, last, row } = aimTable();
  const ball = A.makeCard('Toreador Grand Ball', 'lib'); A.move(ball, 'hand');
  A.state.phase = 1; A.state.phaseUsed.master = 0; A.selectOnly(cat); A.setTarget(fla.id, true);
  eq(A.state.targetUsed, false, 'a fresh aim is unused');
  await A.playFromHand(ball, false);
  eq(last(), 'Catalina Vega plays Toreador Grand Ball. Target: Flávio Gonçalves.', 'the play line carries the pair -- what the bots read (v0.6.225)');
  eq(A.state.targetUsed, true, 'the line used the aim'); eq(A.state.target, fla.id, 'which stays on while its action lasts');
  A.setPhase(2);
  eq(A.state.target, null, 'master -> minion closes the batch: the used aim is gone'); eq(A.state.targetUsed, false);
  row(cat, 'Actions', 'Hunt').fn(); eq(last(), 'Catalina Vega hunts.', 'the frozen hunt line, as §12 has it');
  row(fla, 'Actions', 'Bleed', 'Bleed 1').fn(); eq(last(), 'Flávio Gonçalves bleeds for 1.', 'no target on the bleed');
  row(fla, 'Actions', 'Card action').fn(); eq(last(), 'Flávio Gonçalves takes a card action.', 'nor on the next directed action');
});
testA('v2.6.175 the used-flag keeps v2.6.23\'s guarantees for every aim: a fresh aim survives the batch-close ahead of its own line and another player\'s resolve; a used remote-card aim clears at the next action; a used pool aim as before', async () => {
  const { A, cat, fla, last, row } = aimTable(); A.setPhase(2);
  A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  A.resolvePlayedActions(); eq(A.net.rtarget && A.net.rtarget.cid, 'c9', 'someone else\'s resolve leaves an aim no line has carried');
  row(cat, 'Actions', 'Card action').fn(); eq(last(), 'Catalina Vega takes a card action. Target: B2\'s Sully.', 'the fresh aim survived the batch-close ahead of its own line');
  row(fla, 'Actions', 'Hunt').fn(); eq(last(), 'Flávio Gonçalves hunts.', 'the next action starts without it'); eq(A.net.rtarget, null, 'the used remote aim is gone (v2.6.174: it stuck)');
  A.setTarget(fla.id, true); row(cat, 'Actions', 'Block').fn(); eq(last(), 'Catalina Vega blocks. Target: Flávio Gonçalves.', 'a block carries the aim (no batch-close: a reaction)');
  eq(A.state.target, fla.id, 'and the aim lasts until the action it reacted to resolves'); A.resolvePlayedActions(); eq(A.state.target, null, 'then it goes');
  A.setPoolTarget(2); row(cat, 'Actions', 'Bleed', 'Bleed 2').fn(); eq(last(), 'Catalina Vega bleeds for 2. Target: B2\'s pool.', 'a pool aim rides the bleed (the bounce shape)');
  row(fla, 'Actions', 'Hunt').fn(); eq(last(), 'Flávio Gonçalves hunts.'); eq(A.net.rtarget, null, 'and clears at the next action, as since v2.6.23');
});
testA('v2.6.175 a bleed names a Methuselah: with a card aimed at -- your own or another seat\'s -- the bleed and +X bleed lines carry no target and the aim stays unused; with a pool aim they carry it', async () => {
  const { A, cat, fla, last, row } = aimTable(); A.setPhase(2);
  A.setTarget(fla.id, true); row(cat, 'Actions', 'Bleed', 'Bleed 1').fn();
  eq(last(), 'Catalina Vega bleeds for 1.', 'an own card aimed at is not a bleed target (v2.6.174: "Target: Flávio Gonçalves.")');
  eq(A.state.targetUsed, false, 'the bleed did not use it'); eq(A.state.target, fla.id, 'so it survives to a line that does');
  A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  row(cat, 'Actions', 'Bleed', 'Bleed 1').fn(); eq(last(), 'Catalina Vega bleeds for 1.', 'nor another seat\'s vampire');
  A.uiDialog = () => Promise.resolve('2'); await row(cat, 'Actions', 'Bleed', '+X bleed…').fn();
  eq(last(), 'Catalina Vega adds +2 bleed (= 3).', 'nor the +X line');
  eq(A.bleedTargetSuffix(), '', 'the helper says the same'); eq(A.state.targetUsed, false);
  A.setPoolTarget(2); eq(A.bleedTargetSuffix(), ' Target: <b>B2</b>\'s <b>pool</b>.', 'a pool aim is the one a bleed carries'); eq(A.state.targetUsed, true, 'and using it marks it');
});
testA('v2.6.175 the used-flag is per seat and undoable: it rides serializeGame / restoreGame with its aim (a hotseat hand-off cannot hand it to the next seat) and an undone line un-uses the aim it carried', async () => {
  const { A, cat, fla, row } = aimTable(); A.setPhase(2);
  A.setTarget(fla.id, true); A.targetSuffix(); eq(A.state.targetUsed, true);
  const used = A.serializeGame(); assert(JSON.parse(used).targetUsed === true, 'saved with the aim');
  const HO = { keepLog: true, silent: true, handoff: true };          // what setActivePlayer passes at a hotseat hand-off
  A.restoreGame(used, HO); eq(A.state.target, fla.id); eq(A.state.targetUsed, true, 'a hand-off restores the aim with its flag');
  A.setTarget(null, true); A.setTarget(fla.id, true); const fresh = A.serializeGame(); eq(JSON.parse(fresh).targetUsed, undefined, 'an unused aim adds nothing to the save');
  A.restoreGame(used, HO); A.restoreGame(fresh, HO); eq(A.state.targetUsed, false, 'the next seat\'s blob does not inherit the flag'); eq(A.state.target, fla.id, 'and keeps its own aim');
  A.restoreGame(used, { silent: true }); eq(A.state.target, null, 'a resume from a save re-baselines the played cards (the open action is over), so a USED aim goes with it');
  A.restoreGame(fresh, { silent: true }); eq(A.state.target, fla.id, '...and an unused one stays');
  const pre = A.snapshot(); A.targetSuffix(); eq(A.state.targetUsed, true); A.restoreSnap(pre); eq(A.state.targetUsed, false, 'undo puts back the unused aim');
  const noAim = JSON.parse(used); noAim.target = null; A.restoreGame(JSON.stringify(noAim), HO); eq(A.state.targetUsed, false, 'a flag without an aim is dropped');
});
testB('v2.6.175 LIVE: the client\'s bleed with a card aimed at reaches the REAL prey bot -- it arms its block window and books the bleed (the v2.6.174 line, with the card in its suffix, is what bot v0.6.225-234 read as aimed at nobody; no longer pinned since v2.6.176, the reading is the bot project\'s to widen)', async () => {
  const BOT = require('./elysium-bot.js');
  const { A, cat, fla, row, relayed } = aimTable(); A.setPhase(2);
  const mk = () => { const sent = []; const u = new BOT.Bot({ server: 'ws://127.0.0.1:1', room: 'x', pass: 'x', name: 'B2', persona: 'expert', deckName: 'malkavian', paceMs: 0, askSecs: 1, log: () => {} });
    u.seat = 2; u.started = true; u.send = m => sent.push(m); u.push = () => {}; u.players = [{ seat: 1, name: 'You' }, { seat: 2, name: 'B2', bot: true }]; return u; };
  A.setTarget(fla.id, true); row(cat, 'Actions', 'Bleed', 'Bleed 1').fn();
  const html = relayed(); assert(html && /bleeds for 1\.$/.test(html.replace(/<[^>]*>/g, '')), 'the bridge relayed the bleed line: ' + html);
  let u = mk(); u._onLog('You', html); assert(u.pending && u.pending.amount === 1 && u.pending.who === 'You', 'the prey bot takes the bleed (pending ' + JSON.stringify(u.pending && { a: u.pending.amount, w: u.pending.who }) + ')');
  // v2.6.176: the control that stood here (the same bleed with the card in its suffix is NOT taken) is gone -- bot v0.6.230 asked to read such a bleed as the prey's (a cached v2.6.174 page still writes it), and a test of ours that pins what the bot does not read stops them
  A.setPoolTarget(2); row(cat, 'Actions', 'Bleed', 'Bleed 1').fn();
  u = mk(); u._onLog('You', relayed()); assert(u.pending && u.pending.amount === 1, 'a pool aim at the bot still reaches it');
});

testB('v2.6.175 LIVE: the client\'s own Grand Ball play line, relayed over the bridge, gives a REAL bot the human\'s pair -- the board the client pushes shows which one locked, and the bot names the other as the free Toreador (bot v0.6.225\'s reader, end to end)', async () => {
  const BOT = require('./elysium-bot.js');
  const { A, cat, fla, last, relayed } = aimTable();
  const ball = A.makeCard('Toreador Grand Ball', 'lib'); A.move(ball, 'hand');
  const u = new BOT.Bot({ server: 'ws://127.0.0.1:1', room: 'x', pass: 'x', name: 'B2', persona: 'expert', deckName: 'malkavian', paceMs: 0, askSecs: 1, log: () => {} });
  u.seat = 2; u.started = true; u.send = () => {}; u.push = () => {}; u.chat = () => {}; const evs = []; u.onEvent = (t, d) => evs.push([t, d]);
  u.players = [{ seat: 1, name: 'You' }, { seat: 2, name: 'B2', bot: true }];
  const board = () => { u.table = { 1: { pub: JSON.parse(JSON.stringify(A.buildPub())) } }; };
  A.state.phase = 1; A.state.phaseUsed.master = 0; A.selectOnly(cat); A.setTarget(fla.id, true);
  board(); await A.playFromHand(ball, false); u._onLog('You', relayed());
  A.setLocked(cat, true); board();                                   // the Ball's cost: the human locks Catalina by hand
  A.uiDialog = () => Promise.resolve(true); await A.activatePhase(2);   // the phase bar's own path: it writes the Phase line
  const ph = relayed(); assert(/^Phase: Minion\.$/.test(ph.replace(/<[^>]*>/g, '')), 'the Phase line went to the bot: ' + ph);
  u._onLog('You', ph); u._hMemoBoard(1);
  const mm = evs.filter(x => x[0] === 'bot:memo').map(x => x[1])[0];
  assert(mm && mm.lock === 'Catalina Vega' && mm.free === 'Flávio Gonçalves' && mm.via === 'pair', 'the bot read the pair from the client\'s line: ' + JSON.stringify(mm));
  eq(A.state.target, null, 'and the client\'s aim is gone with the master phase');
});

/* ---------- v2.6.175: the game is over when every OTHER seat is ousted (bot v0.6.221's ask) ---------- */
const GAME_OVER_175 = 'The game is over — you are the last Methuselah standing.';
test('v2.6.175 (bot v0.6.221\'s ask) the game is over when every OTHER seat is ousted: the winner\'s pass is refused with a reason, online and at a hotseat; a vacant seat, one opponent left or a table of one plays on', () => {
  const A = loadClient(CLIENT); A.toast = () => {};
  A.net.status = 'in'; A.net.you = 'P1'; A.net.turnSeat = 1;
  A.net.roster = [{ seat: 1, name: 'P1' }, { seat: 2, name: 'P2', out: true }, { seat: 3, name: 'P3', out: true }];
  eq(A.passBlockedWhy(), GAME_OVER_175, 'online: the winner holds the turn (srv-2.6.50 handed it straight back)');
  A.net.turnSeat = 3; eq(A.passBlockedWhy(), GAME_OVER_175, 'also with the marker on the last seat ousted (the server leaves it there)');
  A.net.turnSeat = 1; A.net.roster[2] = { seat: 3, name: 'P3', vacant: true };
  eq(A.passBlockedWhy(), null, 'a vacant seat is still in the game');
  A.net.roster = [{ seat: 1, name: 'P1' }, { seat: 2, name: 'P2' }, { seat: 3, name: 'P3', out: true }]; eq(A.passBlockedWhy(), null, 'one opponent left');
  A.net.roster = [{ seat: 1, name: 'P1' }]; eq(A.passBlockedWhy(), null, 'a table of one is a solo game');
  A.net.status = 'off';
  const T = parityTable(A, [['You'], ['B2', true], ['B3', true]]); A.net.turnSeat = 1;
  A.net.roster[1].out = true; A.net.roster[2].out = true; eq(A.passBlockedWhy(), GAME_OVER_175, 'at a hotseat: both bots ousted');
  A.net.roster[2].out = false; eq(A.passBlockedWhy(), null, 'one bot left');
  A.localTable = false; T.HB.reset([]);
});
testA('v2.6.175 the refused pass changes nothing at a hotseat: no new turn, the phase stays, no line, no bot handed a turn (v2.6.174: the sweep found no live bot and gave the winner turn N+1)', async () => {
  const A = loadClient(CLIENT); let toasted = null; A.toast = m => { toasted = m; };
  const T = parityTable(A, [['You'], ['B2', true]]); A.offlineCfg = [{ name: 'You' }, { name: 'B2', botP: true }];
  A.state.phase = 4; A.net.turnSeat = 1; A.net.roster[1].out = true;
  const t0 = A.state.turn, n0 = A.errRing.length;
  await A.pass();
  eq(toasted, GAME_OVER_175); eq(A.state.turn, t0, 'no new turn'); eq(A.state.phase, 4, 'the phase stays'); eq(A.errRing.length, n0, 'no line');
  eq(T.got[2].filter(m => m.t === 'turn').length, 0, 'the ousted bot is not handed a turn');
  A.net.roster[1].out = false; toasted = null;                       // the host unousts the bot: the game is on again
  eq(A.passBlockedWhy(), null, 'after an unoust the pass goes through');
  A.localTable = false; T.HB.reset([]);
});

/* ---------- v2.6.176: the human's card clone on the hotseat bridge (bot v0.6.232's question), and a cross-board aim's own kind ---------- */
function fxTable(){   // aimTable plus the bot seat's public board: Sully (a vampire, c9), The Rack (a location, c8) and a face-down crypt card (c7)
  const t = aimTable();
  t.A.net.boards[2] = { who: 'B2', ts: Date.now(), pub: { pool: 30, counts: { library: 60, crypt: 8, hand: 7, ash: 0, burned: 0, uncontrolled: 1 }, cards: [
    { id: 'c9', name: 'Sully', kind: 'crypt', zone: 'ready', x: 10, y: 10 }, { id: 'c8', name: 'The Rack', kind: 'lib', zone: 'ready', x: 90, y: 10 }, { id: 'c7', kind: 'crypt', zone: 'uncontrolled', faceDown: true, x: 10, y: 90 }] } };
  t.fx = () => t.T.got[2].filter(m => m.t === 'fx');
  t.kinds = () => t.T.got[2].map(m => m.t).join(',');
  return t;
}
const FX176 = (kind, card, more) => JSON.stringify(Object.assign({ t: 'fx', who: 'You', seat: 1, kind, card, target: null, actor: null, onto: null }, more || {}, { verb: (more && more.verb) || '' }));
testA('v2.6.176 a human\'s card clone reaches the bot seats at a hotseat in the server\'s relay shape and in the online order (the clone, the board it announces, the play line): a play from the menu with another seat\'s vampire aimed at, a face-down play without its name, a play on the acting vampire, a lock clone with its verb; a remote clone and a hand reveal are not passed on, a hotseat with no bot seat sends nothing (v2.6.175: the bridge passed a bot\'s clone on and never a human\'s -- no bot saw a card a human played)', async () => {
  const { A, T, cat, fx, kinds } = fxTable();
  const fame = A.makeCard('Fame', 'lib'); A.move(fame, 'hand');
  A.state.phase = 1; A.state.phaseUsed.master = 0; A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  T.clear(); await A.playFromHand(fame, false);
  eq(kinds(), 'fx,board,log', 'the clone, then the board, then the play line -- what a bot receives online (v2.6.175: the line alone, the board on its debounce)');
  eq(JSON.stringify(fx()[0]), FX176('play', { name: 'Fame', kind: 'lib', faceDown: false }, { target: { name: 'Sully', kind: 'crypt', faceDown: false } }), 'the server\'s s2c shape, field for field, the aimed vampire as the target');
  const bd = T.got[2].find(m => m.t === 'board'); assert(bd && bd.seat === 1 && bd.pub.cards.some(c => c.name === 'Fame'), 'the board that follows shows the card played');
  eq(T.got[2].find(m => m.t === 'log').html.replace(/<[^>]*>/g, ''), 'Fame was played. Target: B2\'s Sully.', 'and the play line comes last');
  A.setPhase(2); const hid = A.makeCard('Hidden Strength', 'lib'); A.move(hid, 'hand'); T.clear(); await A.playFromHand(hid, true);
  eq(JSON.stringify(fx()[0]), FX176('play', { name: '', kind: 'lib', faceDown: true }), 'a face-down play carries no name');
  assert(!/Hidden Strength/.test(JSON.stringify(T.got[2])), '...not in the clone, the board or the line');
  A.selectOnly(cat); const doll = A.makeCard('Blood Doll', 'lib'); A.move(doll, 'hand'); T.clear(); await A.playOnActive(doll, false);
  eq(JSON.stringify(fx()[0]), FX176('play', { name: 'Blood Doll', kind: 'lib', faceDown: false }, { target: { name: 'Catalina Vega', kind: 'crypt', faceDown: false } }), 'a card played on the acting vampire names it as the target');
  T.clear(); A.cardFx(cat, 'lock', { verb: 'bleeds for 1' });
  eq(JSON.stringify(fx()[0]), FX176('lock', { name: 'Catalina Vega', kind: 'crypt', faceDown: false }, { verb: 'bleeds for 1' }), 'a lock clone with its verb, as the server relays it');
  T.clear(); A.cardFx(fame, 'play', { remote: true, who: 'B2', seat: 2 }); A.cardFx(fame, 'handreveal', {});
  eq(T.got[2].length, 0, 'a remote clone is not passed on again, and a hand reveal never rides fx');
  let calls = 0; const real = T.HB.fxIn; T.HB.fxIn = function(){ calls++; return real.apply(this, arguments); };
  const v1 = A.makeCard('Villein', 'lib'); A.move(v1, 'hand'); await A.playFromHand(v1, false); eq(calls, 1, 'one play, one relay');
  delete T.HB.seats[2]; const v2 = A.makeCard('Villein', 'lib'); A.move(v2, 'hand'); await A.playFromHand(v2, false);
  eq(calls, 1, 'a hotseat with no bot seat is what it was: the bridge is not asked');
  const html = require('fs').readFileSync(CLIENT, 'utf8'), dc = html.slice(html.indexOf('async function dropCard(c,d){'), html.indexOf('function groupDrop(c,d){'));
  assert(/if\(from==='hand'\)\{ if\(!\(await playCard\(c, \{ x:X, y:Y \}\)\)\) layout\(\); return; \}/.test(dc), 'client source: a card DRAGGED from the hand to the table takes the same path (playCard, v2.6.194)');
  assert(/if\(from==='hand'\)\{ if\(!\(await playCard\(c, \{ on:target, x:X, y:Y \}\)\)\) layout\(\); return; \}/.test(dc) && /cardFx\(c, 'play', \{ target:host \}\);/.test(html), 'client source: and one dragged onto a card sends its clone with that card as the target');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.176 twin (fx): the hotseat bridge\'s fxIn relays what the server\'s GAME_HANDLERS.fx relays, byte for byte -- the five kinds, a face-down card without its name, the conceal flip with it, target / actor / onto only on a play, names and the verb cleaned and cut; and both drop what the other drops', () => {
  const { loadServer } = require('./elysium-test-harness.js');
  const S = loadServer(require('path').join(__dirname, 'elysium-server.js')); const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['B2', true]]);
  const frames = [];
  const decode = (buf, cb) => { const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf); let i = 0;
    while (i < b.length){ const op = b[i] & 0x0f, l7 = b[i + 1] & 0x7f; let off = i + 2, len = l7;
      if (l7 === 126){ len = b.readUInt16BE(i + 2); off = i + 4; } else if (l7 === 127){ len = Number(b.readBigUInt64BE(i + 2)); off = i + 10; }
      if (op === 1) cb(b.slice(off, off + len).toString('utf8')); i = off + len; } };
  const mkSock = rec => ({ destroyed: false, writable: true, write(buf){ if (rec) decode(buf, t => frames.push(t)); return true; }, end(){}, destroy(){}, on(){}, once(){} });
  const P = [{ name: 'You', sock: mkSock(false) }, { name: 'B2', sock: mkSock(true) }]; const room = { started: true, players: P, watchers: [] };
  const long = 'x'.repeat(80), C = (name, kind, faceDown) => ({ name, kind, faceDown });
  const cases = [
    { kind: 'play', card: C('Fame', 'lib', false), target: C('Sully', 'crypt', false), actor: C('Catalina Vega', 'crypt', false), onto: { seat: 2, who: 'B2', extra: 1 }, verb: '[pre]', toName: '' },
    { kind: 'play', card: C('Hidden Strength', 'lib', true), target: C('A Secret', 'crypt', true), actor: null, onto: null, verb: '' },
    { kind: 'play', card: C('Felix "Fix" Hessian', 'crypt', false), onto: { seat: 9, who: 'nobody' }, toName: '<i>"Quoted"</i> ' + long },
    { kind: 'play', card: C('A<b>=B\u0007' + long, 'junk', 0), target: 'not a card', actor: 7, onto: { seat: '3', who: ' <Ann> "the" Bold and quite long name ' }, verb: '<b>x=1</b> ' + long, reveal: 'yes' },
    { kind: 'flip', card: C('Anson', 'crypt', true), reveal: false },
    { kind: 'flip', card: C('Anson', 'crypt', false), reveal: true, target: C('Sully', 'crypt', false) },
    { kind: 'rise', card: C('Anson', 'crypt', false), reveal: true, toName: 'B2' },
    { kind: 'lock', card: C('Catalina Vega', 'crypt', false), verb: 'bleeds for 2', onto: { seat: 2, who: 'B2' }, actor: C('X', 'lib', false) },
    { kind: 'unlock', card: C('Catalina Vega', 'crypt', false) },
    { kind: 'handreveal', card: C('Fame', 'lib', false) }, { kind: 'play', card: null }, { kind: 'play', card: 'Fame' }, { kind: 'play' }, {}
  ];
  let relayed = 0;
  cases.forEach((m, n) => {
    frames.length = 0; T.clear();
    S.GAME_HANDLERS.fx({ sock: P[0].sock }, room, P[0], Object.assign({ t: 'fx' }, m));
    const out = T.HB.fxIn('You', 1, Object.assign({ t: 'fx' }, m));
    const srv = frames.filter(f => JSON.parse(f).t === 'fx')[0] || null, hot = T.got[2].length ? JSON.stringify(T.got[2][0]) : null;
    eq(hot, srv, 'case #' + n + ' ' + JSON.stringify(m)); eq(T.got[2].length, srv ? 1 : 0, 'one relay or none (#' + n + ')'); eq(out === null, srv === null, 'the return value says the same (#' + n + ')');
    if (srv) relayed++;
  });
  eq(relayed, 9, 'nine relays and five drops -- a twin that never meets a drop proves nothing');
  const w = JSON.parse(JSON.stringify(T.HB.fxIn('You', 1, cases[3])));
  eq(w.card.name.length, 64, 'a card name is cut at 64'); assert(!/[<>=\u0007]/.test(w.card.name), 'and cleaned'); eq(w.card.kind, 'lib'); eq(w.verb.length, 40); eq(w.onto.who, 'Ann the Bold and quite l', 'a name loses its quotes and is cut at 24'); eq('reveal' in w, false, 'a reveal that is not a boolean is absent');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.176 a cross-board aim carries the aimed card\'s own kind into the clone: another seat\'s vampire is a crypt card (v2.6.175 said \'lib\' for every remote card, in the play clone and in a card played onto the target), a location stays a library card, a face-down vampire keeps its back and no name, a pool aim and a card that is gone stay \'lib\'', () => {
  const { A } = fxTable();
  const rt = (cid, name, faceDown) => ({ seat: 2, cid, who: 'B2', name, faceDown: !!faceDown });
  const k = A.makeCard('Fame', 'lib'); A.setRTarget(rt('c9', 'Sully'), true);
  eq(JSON.stringify(A.curTargetCard(k)), JSON.stringify({ name: 'Sully', kind: 'crypt', faceDown: false }), 'the play clone\'s target for another seat\'s vampire aimed at (v2.6.175: kind \'lib\')');
  eq(JSON.stringify(A.rtTargetInfo(rt('c9', 'Sully'))), JSON.stringify({ name: 'Sully', kind: 'crypt', faceDown: false }), 'a vampire');
  eq(JSON.stringify(A.rtTargetInfo(rt('c8', 'The Rack'))), JSON.stringify({ name: 'The Rack', kind: 'lib', faceDown: false }), 'a location');
  eq(JSON.stringify(A.rtTargetInfo(rt('c7', null, true))), JSON.stringify({ name: '', kind: 'crypt', faceDown: true }), 'a face-down crypt card: its own back, no name');
  eq(A.rtTargetInfo(rt('pool', 'pool')).kind, 'lib', 'a pool aim is no card'); eq(A.rtTargetInfo(rt('c99', 'Gone')).kind, 'lib', 'a card no longer on that board');
  eq(A.rtTargetInfo({ seat: 5, cid: 'c1', who: 'Nobody', name: 'X', faceDown: false }).kind, 'lib', 'a seat with no board');
  A.setRTarget(null, true); const mine = A.makeCard('Anson', 'crypt'); A.move(mine, 'ready', { x: 500, y: 60, faceDown: false }); A.setTarget(mine.id, true);
  eq(A.curTargetCard(k), mine, 'a local aim is the card itself, as before');
  const B = loadClient(CLIENT), sent = []; B.toast = () => {};
  B.net.status = 'in'; B.net.you = 'P1'; B.net.roster = [{ seat: 1, name: 'P1' }, { seat: 2, name: 'B2' }]; B.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) };
  B.net.boards = { 2: A.net.boards[2] }; B.clearTable({}); B.net.rtarget = rt('c9', 'Sully');
  const f2 = B.makeCard('Fame', 'lib'); B.move(f2, 'hand'); B.cardFx(f2, 'play', { target: B.curTargetCard(f2) });
  eq(JSON.stringify(sent.filter(m => m.t === 'fx')[0]), JSON.stringify({ t: 'fx', kind: 'play', card: { name: 'Fame', kind: 'lib', faceDown: false }, target: { name: 'Sully', kind: 'crypt', faceDown: false }, actor: null, onto: null, verb: '', toName: '' }), 'online the client\'s own fx is what it was, with the vampire\'s kind (v2.6.175: target.kind \'lib\')');
  eq(sent.map(m => m.t).join(','), 'fx,board', 'and the board follows it, as since v2.5.73');
  sent.length = 0; assert(B.qrGiveToTarget(f2) === true, 'a card played onto the cross-board target');
  const g = sent.filter(m => m.t === 'fx')[0]; assert(g && g.target && g.target.kind === 'crypt' && g.onto && g.onto.seat === 2, 'names the vampire as a crypt card too: ' + JSON.stringify(g));
});
testB('v2.6.176 LIVE: a human\'s master, played from the client\'s own menu path at a hotseat with another seat\'s vampire aimed at, reaches the REAL bot through the bridge and its own dispatcher -- the bot records the card played and answers with Sudden Reversal (its frozen srCancel line and the chat to the owner); v2.6.175 relayed no clone, and online its clone named the vampire as a library card', async () => {
  const BOT = require('./elysium-bot.js');
  if (typeof BOT.Bot.prototype._srOnHumanFx !== 'function'){ const e = new Error('SKIP -- bot v' + BOT.BOT_VERSION + ' beside the suite does not read a human\'s play clone for Sudden Reversal; this needs v0.6.232+'); e.skip = true; throw e; }
  const { A, T, fx } = fxTable();
  const sent = [], u = new BOT.Bot({ server: 'ws://127.0.0.1:1', room: 'x', pass: 'x', name: 'B2', persona: 'expert', deckName: 'malkavian', paceMs: 0, askSecs: 1, log: () => {} });
  u.seat = 2; u.started = true; u.send = m => sent.push(m); u.push = () => {}; u.chat = t => sent.push({ t: 'chat', text: t });
  u.players = [{ seat: 1, name: 'You' }, { seat: 2, name: 'B2', bot: true }];
  u.board = [{ id: 'c9', name: 'Sully', kind: 'crypt', zone: 'ready', blood: 4, cap: 4, locked: false, faceDown: false, counters: [] }];
  u.hand = ['Sudden Reversal']; u.turnSeat = 1; u.pool = 20;
  T.HB.seats[2].cb.msg = j => { const m = JSON.parse(j); T.raw[2].push(m); u._dispatch(m); };   // the bridge's deliveries go through the real bot's own dispatcher (v2.6.177: into the raw record -- reading T.got inside a delivery would run the next hop inside this one)
  const fame = A.makeCard('Fame', 'lib'); A.move(fame, 'hand');
  A.state.phase = 1; A.state.phaseUsed.master = 0; A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  T.clear(); await A.playFromHand(fame, false);
  assert(fx().length === 1 && fx()[0].card.name === 'Fame', 'the bridge relayed the human\'s clone: ' + JSON.stringify(T.got[2].map(m => m.t)));
  const seen = u.ev && u.ev.last && u.ev.last('card-played'); assert(seen && seen.seat === 1 && seen.card === 'Fame' && seen.src === 'fx', 'the bot\'s second feed of cards shown has it: ' + JSON.stringify(seen && { seat: seen.seat, card: seen.card, src: seen.src }));
  await new Promise(r => setTimeout(r, 80));
  const lines = sent.filter(m => m && m.t === 'log').map(m => String(m.html).replace(/<[^>]*>/g, ''));
  assert(lines.indexOf('B2 plays Sudden Reversal — cancels You\'s Fame (its cost is not paid).') >= 0, 'the bot answers the master aimed at its vampire: ' + JSON.stringify(lines));
  assert(BOT.L12.srCancel && lines.some(l => BOT.L12.srCancel.test(l)), 'in the frozen shape (L12.srCancel)');
  assert(sent.some(m => m && m.t === 'chat' && /^You: your Fame is cancelled by my Sudden Reversal/.test(m.text)), 'and tells the owner in chat');
  eq(u.hand.length, 0, 'the card left its hand');
  A.localTable = false; T.HB.reset([]);
});

/* ---------- v2.6.177: the drag path's play line, and the bridge's queue (delivery after the send returns, as the server delivers) ---------- */
const LIC_FIXTURE = [
  { id: 11, name: 'Catalina Vega', _name: 'Catalina Vega', printed_name: 'Catalina Vega', types: ['Vampire'], card_text: 'Camarilla.', capacity: 5, disciplines: ['obf', 'pre'], clans: ['Toreador'] },
  { id: 12, name: 'Lost in Crowds', _name: 'Lost in Crowds', printed_name: 'Lost in Crowds', types: ['Action Modifier'], card_text: '[obf] +1 stealth.\n[OBF] As above, but for +2 stealth.', disciplines: ['obf'] }
];
testA('v2.6.177 a card DRAGGED from the hand to the table writes the menu\'s play line: the level the chooser asked, the acting vampire and the aim (used, so it clears when that action resolves) -- and the clone carries the level; Cancel in the chooser keeps the card in hand with nothing logged or sent (v2.6.176: the drag wrote its own line with no level and no target, so an aim set before a drag rode the NEXT line, and the bots never read a dragged Grand Ball\'s pair)', async () => {
  const { A, T, cat, fx, kinds } = fxTable(); A.processCardData(LIC_FIXTURE, 'fixture');
  const lines = captureLog(A); A.toast = () => {};
  const asked = []; let answer = 1; A.PLAY.sheet = o => { asked.push(o); return Promise.resolve(answer && o.rows[0].opts.find(x => x.pri).v); }; A.uiDialog = o => Promise.resolve(null);
  A.setPhase(2); A.selectOnly(cat); A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  const lic = A.makeCard('Lost in Crowds', 'lib'); A.move(lic, 'hand');
  T.clear(); await A.dropCard(lic, { x: 500, y: 300, ox: 0, oy: 0 });
  eq(lic.zone, 'ready', 'the drag played it');
  eq(asked.length, 0, 'Catalina has obf and nothing more: one level, no question (v2.6.194)');
  eq(lines.text().filter(l => /Lost in Crowds/.test(l)).pop(), 'Catalina Vega plays Lost in Crowds [obf]. Target: B2\'s Sully.', 'the menu\'s line: the acting vampire, the level, the aim (v2.6.176: "Catalina Vega plays Lost in Crowds.")');
  eq(A.state.targetUsed, true, 'the aim is used by this line');
  eq(kinds(), 'fx,board,log', 'a bot seat gets the clone, the board and the line, as from the menu');
  eq(fx()[0].verb, '[obf]', 'the clone carries the level too'); eq(fx()[0].target && fx()[0].target.name, 'Sully');
  A.setPhase(3); eq(A.net.rtarget, null, 'the used aim is gone when that action resolves (v2.6.175\'s rule, now for a dragged card too)');
  const lic2 = A.makeCard('Lost in Crowds', 'lib'); A.move(lic2, 'hand'); A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  const n0 = lines.lines.length; answer = null; T.clear(); A.state.selected.clear(); A.state.anchor = null; cat.locked = false; const cat2 = A.makeCard('Catalina Vega', 'crypt'); A.move(cat2, 'ready', { x: 300, y: 60, faceDown: false }); T.clear(); await A.dropCard(lic2, { x: 500, y: 300, ox: 0, oy: 0 }); eq(asked.length, 1, 'two who could: who plays it?');
  eq(lic2.zone, 'hand', 'Cancel in the chooser: the card stays in hand'); eq(lines.text().slice(n0).filter(l => /Lost in Crowds|play/.test(l)).join(' | '), '', 'no play line'); eq(T.got[2].filter(m => m.t === 'fx' || (m.t === 'log' && /Lost in Crowds|play/.test(m.html))).map(m => m.t).join(','), '', 'no clone and no play line sent (a board push on its debounce, or an unrelated line, may pass)');
  assert(A.net.rtarget && A.state.targetUsed === false, 'and the aim is still set and unused');
  lines.restore(); A.localTable = false; T.HB.reset([]);
});
testA('v2.6.177 a level is chosen for ONE play: a card played at [OBF], back in hand and played again with the chooser off carries no level -- not on its line and not in its clone (v2.6.176 kept the old tag on the card, and the menu\'s Play wrote it again)', async () => {
  const { A, T, cat, fx } = fxTable(); A.processCardData(LIC_FIXTURE, 'fixture');
  const lines = captureLog(A); A.toast = () => {}; A.uiDialog = o => Promise.resolve(null);   // any prompt (the hand-size reminder) Cancel, which plays
  A.setPhase(2); A.selectOnly(cat);
  const lic = A.makeCard('Lost in Crowds', 'lib'); A.move(lic, 'hand');
  await A.playFromHand(lic, false); eq(lines.text().filter(l => /Lost in Crowds/.test(l)).pop(), 'Catalina Vega plays Lost in Crowds [obf].', 'played at her level');
  A.move(lic, 'hand'); A.net.helperPolicy = { allowLocal: false, settings: { modeChoice: false } };
  T.clear(); await A.playFromHand(lic, false);
  eq(lines.text().filter(l => /Lost in Crowds/.test(l)).pop(), 'Catalina Vega plays Lost in Crowds.', 'the chooser off: no level on the line (v2.6.176: "[OBF]" again)');
  eq(fx()[0].verb, '', 'and none in the clone');
  A.move(lic, 'hand'); T.clear(); await A.dropCard(lic, { x: 500, y: 300, ox: 0, oy: 0 });
  eq(lines.text().filter(l => /Lost in Crowds/.test(l)).pop(), 'Catalina Vega plays Lost in Crowds.', 'nor on a drag');
  lines.restore(); A.localTable = false; T.HB.reset([]);
});
test('v2.6.177 the bridge delivers after the sender\'s code has returned, as the server does (the bot project\'s v0.6.227 question): a message is queued at the send, serialized there, and a drain delivers the queue in order; what a delivered message makes a bot answer goes out in the NEXT hop; a seat closed or dialled again before the drain gets nothing; one seat\'s throw stops nobody else\'s delivery; reset empties the queue (v2.6.176 ran the bot\'s handler inside the sender\'s call)', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge; A.localTable = true;
  HB.reset([{ name: 'You' }, { name: 'B2', bot: true }, { name: 'B3', bot: true }]);
  const raw = { 2: [], 3: [] }, seen = [];
  HB.seats[2] = { name: 'B2', cb: { msg: j => { const m = JSON.parse(j); raw[2].push(m); seen.push('2:' + m.t + (m.n || '')); if (m.t === 'ping') HB._fromBot(2, HB.seats[2], { t: 'chat', msg: 'pong ' + m.n }); } } };   // an instant answer, as a bot gives one
  HB.seats[3] = { name: 'B3', cb: { msg: j => { const m = JSON.parse(j); raw[3].push(m); seen.push('3:' + m.t); } } };
  const out = { t: 'ping', n: 1 };
  HB.toBot(2, out); HB.toBot(3, { t: 'log', html: 'a' }); out.n = 9;
  eq(raw[2].length + raw[3].length, 0, 'nothing reaches a seat inside the sender\'s call (v2.6.176: both, inside it)');
  eq(HB.drain(), 2, 'one drain delivers the queue'); eq(seen.join(' '), '2:ping1 3:log', 'in the order sent');
  eq(raw[2][0].n, 1, 'serialized at the send: a later change to the object is not what the seat receives');
  eq(raw[3].length, 1, 'the answer B2 gave at once is not delivered inside the hop that carried the question');
  eq(HB.drain(), 1, 'it goes in the next hop'); eq(raw[3][1] && raw[3][1].msg, 'pong 1', 'to the other bot');
  eq(HB.drain(), 0, 'and then nothing is left');
  HB.toBot(3, { t: 'log', html: 'b' }); const r3 = HB.seats[3]; delete HB.seats[3];
  eq(HB.drain(), 0, 'a seat closed before the drain gets nothing (a socket that is gone)');
  HB.toBot(2, { t: 'log', html: 'c' }); HB.seats[2] = { name: 'B2', cb: { msg: j => raw[2].push(JSON.parse(j)) } };
  eq(HB.drain(), 0, 'nor does a seat dialled again since the send -- a new connection never gets the old one\'s frames');
  const cw = console.warn; let warned = ''; console.warn = (...a) => { warned += a.join(' '); };
  try {
    HB.seats[3] = { name: 'B3', cb: { msg: () => { throw new Error('boom'); } } };
    HB.toBot(3, { t: 'log', html: 'd' }); HB.toBot(2, { t: 'log', html: 'e' });
    eq(HB.drain(), 1, 'one seat\'s throw does not stop the others\' delivery'); eq(raw[2][raw[2].length - 1].html, 'e'); assert(/hotBridge: boom/.test(warned), 'and it is said, as dialFor\'s send says it');
  } finally { console.warn = cw; }
  HB.seats[3] = r3; HB.toBot(2, { t: 'log', html: 'f' }); HB.reset([]); eq(HB.drain(), 0, 'reset empties the queue');
  A.localTable = false;
});
testA('v2.6.177 the drain is a MICROTASK: the queue arrives once the sender\'s synchronous code is done and before any timer -- measured against a macrotask with the bots\' pace-0 table (PROTOCOL §12.2); a loop of instant answers yields to the page within 64 hops, so it can never freeze it', async () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge; A.localTable = true;
  HB.reset([{ name: 'You' }, { name: 'B2', bot: true }, { name: 'B3', bot: true }]);
  const order = [];
  HB.seats[2] = { name: 'B2', cb: { msg: j => order.push('deliver ' + JSON.parse(j).n) } };
  setTimeout(() => order.push('timer'), 0);
  HB.toBot(2, { t: 'x', n: 1 }); order.push('the sender goes on'); HB.toBot(2, { t: 'x', n: 2 });
  await Promise.resolve();
  eq(order.join(', '), 'the sender goes on, deliver 1, deliver 2', 'after the sender\'s code, in order, ahead of a 0 ms timer set before the send (v2.6.176: deliver 1 came first, inside the send)');
  await new Promise(r => setTimeout(r, 5)); eq(order[order.length - 1], 'timer');
  let hops = 0, timerAt = null;
  const answer = (seat, other) => ({ name: 'B' + seat, cb: { msg: () => { hops++; if (hops < 400) HB._fromBot(seat, HB.seats[seat], { t: 'chat', msg: 'again' }); } } });
  HB.seats[2] = answer(2); HB.seats[3] = answer(3);
  setTimeout(() => { timerAt = hops; }, 0);
  HB._fromBot(2, HB.seats[2], { t: 'chat', msg: 'start' });
  await new Promise(r => setTimeout(r, 30));
  assert(timerAt !== null && timerAt <= 70, 'a timer set before the loop ran within 64 hops of it: at hop ' + timerAt);
  eq(hops, 400, 'and the loop itself ran to its end, in order');
  let singles = 0; HB.seats[2] = { name: 'B2', cb: { msg: () => { singles++; } } };
  for (let i = 0; i < 100; i++){ HB.toBot(2, { t: 'x', n: i }); await Promise.resolve(); }
  eq(singles, 100, 'a hundred separate sends, each delivered right after its sender: the guard counts hops IN A ROW and starts again when a chain ends');
  A.localTable = false; HB.reset([]);
});
testA('v2.6.177 a bot\'s instant answer to a human\'s card lands BELOW the human\'s own play line, and the bot has the clone, the board and the line before it answers -- as online (v2.6.176: the answer came inside cardFx, above the play line, before the line was written; Meditative Grove\'s cancel is such an answer)', async () => {
  const { A, T } = fxTable(); const lines = captureLog(A); A.toast = () => {};
  const heard = [];
  T.HB.seats[2].cb.msg = j => { const m = JSON.parse(j); T.raw[2].push(m); heard.push(m.t);
    if (m.t === 'fx' && m.kind === 'play') T.from(2, { t: 'log', html: '<b>B2</b> locks <b>Meditative Grove</b> — <b>' + m.card.name + '</b> is cancelled (its cost is still paid).' }); };   // bot v0.6.232's _groveOnHumanFx answers at once, inside its handler
  const fame = A.makeCard('Fame', 'lib'); A.move(fame, 'hand');
  A.state.phase = 1; A.state.phaseUsed.master = 0; A.setRTarget({ seat: 2, cid: 'c9', who: 'B2', name: 'Sully', faceDown: false }, true);
  await A.playFromHand(fame, false); await Promise.resolve();
  const t = lines.text(), iPlay = t.indexOf('Fame was played. Target: B2\'s Sully.'), iAns = t.findIndex(l => /locks Meditative Grove/.test(l));
  assert(iPlay >= 0 && iAns >= 0, 'both lines are in the log: ' + JSON.stringify(t.slice(-4)));
  assert(iPlay < iAns, 'the human\'s play line comes first, the bot\'s answer after it (v2.6.176: the answer was written above the line it answers): ' + JSON.stringify(t.slice(-4)));
  eq(heard.join(','), 'fx,board,log', 'the bot had all three before its answer was written');
  lines.restore(); A.localTable = false; T.HB.reset([]);
});

/* ---------- v2.6.178: a table with bots starts Turn-based (Johan, 19 Nov 2026) ---------- */
test('v2.6.178 a table with bots STARTS Turn-based (Johan; v2.6.139 seeded Standard, 3 s): the seed is Turn-based with 3 s kept for a switch -- at a hotseat a bot hears it right after `joined`, the settings read Turn-based, and a switch to Standard gets 3 s; online the host seeds it once, and a room that already has a tempo keeps it; nothing stored still means Standard, 3 s (what a bot that hears no tempo keeps)', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge;
  eq(JSON.stringify(A.BOTCFG_SEED), JSON.stringify({ tempo: 'turn', waitSecs: 3 }), 'the seed');
  eq(JSON.stringify(A.BOTCFG0), JSON.stringify({ tempo: 'standard', waitSecs: 3 }), 'nothing stored: as before -- the merge base the server and the bridge share');
  A.localTable = true; HB.reset([{ name: 'You' }, { name: 'B2', bot: true }]);
  HB.botcfgIn('', A.BOTCFG_SEED);                                  // what hotSpawnBots stores right after its reset (pinned by the v2.6.139 test)
  const raw = { 2: [] }, got = viaHB(HB, raw);
  HB.dialFor(2, 'B2')('x', { open(){}, msg: j => raw[2].push(JSON.parse(j)), close(){} }).send({ t: 'join', room: 'hotseat', name: 'B2', bot: true });
  eq(got[2].map(m => m.t).join(','), 'joined,botcfg', 'a bot that joins: joined, then the stored tempo');
  eq(got[2][1].tempo, 'turn', 'Turn-based'); eq(got[2][1].waitSecs, 3);
  eq(A.botCfgText(A.botCfgNow()), 'Turn-based', 'Bot settings read Turn-based');
  HB.botcfgIn('You', { tempo: 'standard' }); eq(A.botCfgText(A.botCfgNow()), 'Standard, 3 s', 'a switch to Standard gets 3 s');
  A.localTable = false; HB.reset([]);
  const sent = []; A.net.ws = { readyState: 1, send: j => sent.push(JSON.parse(j)) }; A.net.status = 'in'; A.net.room = 'R'; A.net.you = 'Bob'; A.net.spect = false; A.net.srvV = '2.6.51';
  A.net.roster = [{ seat: 1, name: 'Bob', host: true }, { seat: 2, name: 'B2', bot: true }]; A.net.isHost = true; A.net.botcfg = null;
  eq(A.botCfgSeed(), true, 'online: the host seeds'); eq(JSON.stringify(sent.filter(m => m.t === 'botcfg').pop()), JSON.stringify({ t: 'botcfg', tempo: 'turn', waitSecs: 3 }));
  eq(A.botCfgText(A.botCfgNow()), 'Turn-based', 'and reads it at once');
  sent.length = 0; A.net.botcfg = { tempo: 'standard', waitSecs: 5 };
  eq(A.botCfgSeed(), false, 'a room that already has a tempo keeps it (a restored room included)'); eq(sent.length, 0);
  A.net.ws = null; A.net.status = 'off'; A.net.roster = []; A.net.room = null; A.net.botcfg = null;
});
testB('v2.6.178 LIVE: a REAL bot at a table seeded the way hotSpawnBots seeds it waits on the human with NO clock from its first question -- nobody chose Turn-based -- does not go on by itself, and goes on when the play button gives it the word (v2.6.177: the seed was Standard, 3 s, and the wait had a clock)', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  HB.reset([{ name: 'You' }, { name: 'Two', bot: true }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Two', bot: true, vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}' }, undo: {} }; A.localTable = true; A.conv.tournament = false;
  HB.botcfgIn('', A.BOTCFG_SEED || A.BOTCFG0);                     // the seed, BEFORE any bot joins (hotSpawnBots' order); v2.6.177 had Standard here
  let passes = 0; HB.onPass = s => { if (s === 2) passes++; };
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Two', paceMs: 0, askSecs: 20, transport: HB.dialFor(2, 'Two'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  const waitOnHuman = async (ms) => { const t = Date.now(); let st = null; while (Date.now() - t < ms){ st = A.botPanelRead(b); if (st.canStep && st.step && st.step !== 'release-hold') return st; await sleep(50); } return st; };
  try {
    await b.connect(); const t0 = Date.now(); while ((!HB.seats[2] || !HB.seats[2].deck) && Date.now() - t0 < 6000) await sleep(40);
    if (!(b._handlers && typeof b._handlers.botcfg === 'function')){ const e = new Error('SKIP -- bot v' + BOT.BOT_VERSION + ' beside the suite does not read botcfg; the tempo checks need v0.6.194+'); e.skip = true; throw e; }
    assert(HB.startFor(2), 'dealt'); await sleep(300);
    const u = b.unc.shift(); b.board.push({ id: u.id, name: u.name, kind: 'crypt', zone: 'ready', x: 0, y: 0, locked: false, faceDown: false, blood: u.cap || 5, cap: u.cap || 5 }); b.push();
    const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;   // the human could block -- so the bot asks
    A.hotBots[2] = b; await sleep(700);
    b.hand.length = 0; HB.turn(2);                                   // a plain bleed: the flow under test is the WAIT
    const st = await waitOnHuman(10000);
    assert(st && st.canStep, 'the bot waits on the human: ' + JSON.stringify(st));
    let clock = null; const ts = Date.now();                       // a wait is steppable before its question is on the wire, with no clock yet in ANY tempo: watch it for 2.5 s
    while (Date.now() - ts < 2500){ const s2 = A.botPanelRead(b); if (s2.until != null){ clock = Math.round(s2.until - Date.now()); break; } await sleep(50); }
    eq(clock, null, 'no clock on the wait in 2.5 s -- the table started Turn-based (v2.6.177: Standard\'s 3 s, ms left shown)');
    eq(passes, 0, 'it does not go on by itself'); eq(A.botPanelRead(b).step, st.step, 'the same wait, 2.5 s later');
    assert(A.botGiveWordWanted(), 'the play button is offered'); eq(A.botGiveWord(), 1, 'it gives the bot the word');
    const t = Date.now(); while (passes < 1 && Date.now() - t < 20000) await sleep(100);
    eq(passes, 1, 'and the turn completes');
  } finally { delete A.hotBots[2]; b.close(); A.localTable = false; HB.reset([]); }
});

/* ---------- v2.6.179: the bot badge during a seat visit ---------- */
test('v2.6.179 in a seat visit the bot badge and its play button stand ABOVE the visited seat, under the visit\'s Home button and right-aligned with it (Johan; v2.6.178: the badge, z 60, lay under #rview, z 3500 -- drawn, but a click landed on the mat, and at a hotseat the sweep visits every bot\'s seat on its turn) -- v2.6.187: the hub, its ring and its box stand above the visit layer everywhere, and the hub steps out of the Home button\'s and the hold badge\'s way', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8'); const A = loadClient(CLIENT);
  const rule = sel => { const i = html.indexOf(sel + '{'); return i < 0 ? '' : html.slice(i, html.indexOf('}', i)); };
  const num = (r, p) => { const m = new RegExp('(?:^|[;{\\s])' + p + '\\s*:\\s*(-?\\d+)').exec(r); return m ? +m[1] : null; };
  const zv = num(rule('#rview'), 'z-index'), zh = num(rule('#holdBadge'), 'z-index');
  for (const id of ['hotBotBtn', 'botBox', 'botRing']) assert(num(rule('#' + id), 'z-index') > zv, '#' + id + ' above the visit layer: ' + num(rule('#' + id), 'z-index') + ' > ' + zv);
  assert(num(rule('#hotBotBtn'), 'z-index') < zh && num(rule('#botRing'), 'z-index') > zh, 'the hold badge above the hub (it is placed clear of it), the open ring above both');
  eq(html.indexOf('body.invisit #hotBotBtn{'), -1, 'no visit-only rule: the hub has its own place everywhere');
  const back = { left: 1180, right: 1264, top: 50, bottom: 82, width: 84, height: 32 };   // the visit's Home button, as measured in a browser (v2.6.179: its bottom at 82 px)
  const c = A.botHubAvoid({ x: 1200, y: 90 }, [back]);
  eq(c.x, 1200, 'the hub keeps its column'); eq(c.y, 82 + 6 + 28, 'and steps below the Home button');
  eq(A.botHubAvoid({ x: 1170, y: 140 }, [back]).y, 140, 'a hub clear of it stays where its player put it');
  eq(A.botHubAvoid({ x: 1200, y: 90 }, [{ left: 1180, right: 1264, top: 50, bottom: 82, width: 0, height: 0 }, null]).y, 90, 'a hidden element (no width) is no obstacle');
  const pr = html.slice(html.indexOf('function botPanelRender(){'), html.indexOf('function botBoxMount(){'));
  assert(/if\(!_bhDown && !_bring\.open\) botHubPlace\(\);/.test(pr), 'the 4 Hz loop places the hub every tick -- not while it is held or its ring is open -- so it steps aside when a visit or the hold badge comes and back once it has gone (a visit\'s Home fades out: a place taken when the visit ended still saw it, found in Chromium)');
  assert(/\['#rvBack','#holdBadge'\]/.test(html.slice(html.indexOf('function botHubPlace('), html.indexOf('function botHubSave('))), 'botHubPlace reads both obstacles');
});

/* ---------- v2.6.180: the hand counter, the camera pans, the helicopter view holds (Johan, 23 Nov 2026) ---------- */
test('v2.6.180 the hand counter follows max hand size at once -- the wheel, the menu\'s +1 / -1 and Reset all repaint it (Johan: scrolling the counter seemed to do nothing, then it read 8/4 -- the wheel called renderHand(), a no-op stub since v2.5.11, the menu called nothing, and only the next layout() showed the max that had moved)', () => {
  const A = loadClient(CLIENT), D = A.__doc;
  const cnt = { textContent: '' }, zh = { title: '' };
  D._ids['cnt-hand'] = cnt; D._ids['z-hand'] = zh;
  A.clearTable({}); A.state.maxHand = 7;
  for (let i = 0; i < 7; i++) A.move(A.makeCard('Card ' + i, 'lib'), 'hand', {});
  eq(cnt.textContent, '7/7', 'layout() paints it (both versions)');
  cnt.textContent = ''; zh.title = '';
  A.adjustMaxHand(-1);
  eq(cnt.textContent, '7/6', 'a step down shows at once (v2.6.179: nothing until the next layout)');
  assert(zh.title.indexOf('7/6') > 0 && /scroll to adjust max hand size/.test(zh.title), 'the hover text follows too: ' + zh.title);
  A.adjustMaxHand(-1); A.adjustMaxHand(-1); A.adjustMaxHand(-1);
  eq(cnt.textContent, '7/3', 'three more steps down: what Johan scrolled into without seeing it');
  A.adjustMaxHand(1); eq(cnt.textContent, '7/4');
  A.state.maxHand = 1; cnt.textContent = ''; A.adjustMaxHand(-1);
  eq(cnt.textContent, '7/1', 'at the floor nothing changes, and the counter is still painted');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const wh = html.slice(html.indexOf("$('#z-hand').addEventListener('wheel'"), html.indexOf("$('#z-library').addEventListener('contextmenu'"));
  assert(wh.indexOf('adjustMaxHand(') > 0 && !/\brenderHand\(\);/.test(wh), 'the wheel leaves the counter to adjustMaxHand (the no-op renderHand() call is gone)');
  assert(/Max hand size reset to <b>7<\/b>\.'\); saveDirty=true; \} renderHandCount\(\); \}/.test(html), 'Reset to 7 repaints it, changed or not');
  const lay = html.slice(html.indexOf('function layout(){'), html.indexOf('function renderPileGhost(z){'));
  assert(lay.indexOf('renderHandCount();') > 0 && lay.indexOf("$('#cnt-hand').textContent") < 0, 'layout() uses the same painter: one place writes the counter');
});
test('v2.6.180 the camera\'s two pure deciders: camBlocked -- a seat move pans only with View Transitions and when nothing would be covered or frozen by the moving table (each rung alone); camDir -- the shorter way round the table, a tie goes on, +1 = the next seat (the right arrow\'s way) comes in from the right', () => {
  const A = loadClient(CLIENT);
  assert(typeof A.camBlocked === 'function' && typeof A.camDir === 'function', 'the deciders exist');
  const ok = { api: true, inside: false, hidden: false, reduce: false, modal: false, menu: false, drag: false, tut: false, classic: false };
  eq(A.camBlocked(ok), '', 'all clear: it pans');
  assert(A.camBlocked(Object.assign({}, ok, { api: false })) !== '', 'no View Transitions in the browser: the switch happens at once');
  for (const k of ['inside', 'hidden', 'reduce', 'modal', 'menu', 'drag', 'tut', 'classic'])
    assert(A.camBlocked(Object.assign({}, ok, { [k]: true })) !== '', k + ' alone blocks the pan');
  eq(A.camWhy(), A.camBlocked(Object.assign({}, ok, { api: false })), 'the live reading under the harness: no API, nothing else');
  const s3 = [1, 2, 3], s4 = [1, 2, 3, 4];
  eq(A.camDir(1, 2, s3), 1, 'to your prey: on'); eq(A.camDir(2, 3, s3), 1); eq(A.camDir(3, 1, s3), 1, 'home after the last bot is the next seat: on');
  eq(A.camDir(1, 3, s3), -1, 'to your predator: back'); eq(A.camDir(2, 1, s3), -1, 'from your prey home: back');
  eq(A.camDir(1, 3, s4), 1, 'opposite: a tie goes on'); eq(A.camDir(1, 4, s4), -1); eq(A.camDir(4, 1, s4), 1);
  eq(A.camDir(1, 9, s3), 1, 'a seat out of play: on'); eq(A.camDir(2, 2, s3), 1, 'no move: on');
});
testA('v2.6.180 the bot sweep leaves the helicopter view alone (Johan: in L3 nothing happens when the turn passes, so the zoom stays) -- from L3 no seat is visited and the sweep ends in L3; from L2 the camera visits each bot and comes home; a switch to L3 during a bot\'s turn holds for the rest of the sweep; a table torn down during the last beat gets no camera move (v2.6.179: L3 visited every bot and ended in L2)', async () => {
  const A = loadClient(CLIENT), HB = A.hotBridge;
  const run = async (startView, onTurn) => {
    HB.reset([{ name: 'You' }, { name: 'Two', bot: true }, { name: 'Three', bot: true }]);
    HB.seats[2] = { name: 'Two', deck: {}, lib: [], crypt: [] }; HB.seats[3] = { name: 'Three', deck: {}, lib: [], crypt: [] };
    A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Two', bot: true }, { seat: 3, name: 'Three', bot: true }];
    const pub = { pool: 30, cards: [], counts: { hand: 7, library: 40, crypt: 8 } };
    A.net.boards = { 2: { who: 'Two', pub }, 3: { who: 'Three', pub } };
    A.net.you = 'You'; A.net.turnSeat = 1; A.localTable = true; A.net.view = startView;
    const seen = [];
    HB.turn = seat => { seen.push(seat + ':' + A.net.view); if (onTurn) onTurn(seat); setTimeout(() => { if (HB.onPass) HB.onPass(seat); }, 0); };
    const order = await A.hotRunBotTurns(1, 1);
    return { order: JSON.stringify(order), seen: seen.join(' '), end: String(A.net.view), turn: A.net.turnSeat };
  };
  try {
    const ov = await run('ov');
    eq(ov.order, '[2,3]', 'both bots play');
    eq(ov.seen, '2:ov 3:ov', 'each bot\'s turn begins with the player still in the helicopter view');
    eq(ov.end, 'ov', 'and the sweep ends there (v2.6.179: l2)');
    eq(ov.turn, 1, 'the human\'s seat is back before pass() writes the next one');
    const l2 = await run('l2');
    eq(l2.seen, '2:2 3:3', 'from L2 the camera is on each bot when its turn begins');
    eq(l2.end, 'l2', 'and comes home');
    const mid = await run('l2', seat => { if (seat === 2) A.switchView('ov'); });
    eq(mid.seen, '2:2 3:ov', 'the player zoomed out during the first bot\'s turn: the second bot leaves them there');
    eq(mid.end, 'ov', 'and the sweep ends in L3');
    const gone = await (async () => {                                  // the table is left during the beat after the last bot
      const p = run('l2', seat => { if (seat === 3) setTimeout(() => { HB.seats = {}; A.localTable = false; }, 60); });
      return p;
    })();
    eq(gone.end, '3', 'no camera move after the table went away (the sweep used to switch home onto whatever view came next)');
  } finally { A.localTable = false; A.net.roster = []; HB.reset([]); }
});
testA('v2.6.180 your own seat moves pan (the owner asked for the pan on every view switch of your own too, with the arrows or Tab) -- the arrows, Tab, a seat and Home run the switch INSIDE a View Transition: the next seat comes in from the right, a step back from the left (html.camback); a level change and a move with a dialog open switch at once; without the API nothing pans (v2.6.179: no transition at all)', async () => {
  const A = loadClient(CLIENT), D = A.__doc;
  const cls = new Set(), vts = [];
  const de = { classList: { add: (...c) => c.forEach(x => cls.add(x)), remove: (...c) => c.forEach(x => cls.delete(x)), toggle: (c, on) => { if (on) cls.add(c); else cls.delete(c); return !!on; }, contains: c => cls.has(c) }, style: { setProperty(){} } };
  const fakeVT = cb => { const rec = { classes: [...cls].sort().join(' '), before: String(A.net.view) }; vts.push(rec); let done;
    const finished = new Promise(r => { done = r; });
    setTimeout(() => { cb(); rec.after = String(A.net.view); done(); }, 0);
    return { finished, ready: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition(){} }; };
  const tick = () => new Promise(r => setTimeout(r, 15));
  A.net.roster = [{ seat: 1, name: 'Me' }, { seat: 2, name: 'Astrid' }, { seat: 3, name: 'Bo' }];
  const pub = { pool: 30, cards: [], counts: { hand: 7, library: 40, crypt: 8 } };
  A.net.boards = { 2: { who: 'Astrid', pub }, 3: { who: 'Bo', pub } };
  A.net.you = 'Me'; A.localTable = true; A.net.turnSeat = 3; A.net.view = 'l2';
  try {
    A.stepSeat(1); await tick(); eq(A.net.view, 2, 'without View Transitions the arrow still moves the view, at once');
    eq(vts.length, 0, 'and nothing pans');
    A.net.view = 'l2';
    D.documentElement = de; D.startViewTransition = fakeVT;
    A.stepSeat(1); await tick();
    eq(vts.length, 1, 'the right arrow: one pan'); eq(vts[0].before, 'l2', 'the switch waits for the browser\'s picture of the old board'); eq(vts[0].after, '2', 'and runs inside the transition');
    eq(vts[0].classes, 'campan', 'the next seat comes in from the right');
    A.stepSeat(1); await tick(); eq(vts.length, 2); eq(vts[1].after, '3'); eq(vts[1].classes, 'campan', 'seat to seat: on');
    A.stepSeat(1); await tick(); eq(vts.length, 3); eq(vts[2].after, 'l2', 'on past the last seat: home'); eq(vts[2].classes, 'campan', 'home is the next seat after 3');
    A.stepSeat(-1); await tick(); eq(vts[3].after, '3'); eq(vts[3].classes, 'camback campan', 'the left arrow: from the left');
    A.goHome(); await tick(); eq(vts[4].after, 'l2'); eq(vts[4].classes, 'campan', 'Home from your predator: the shorter way is on');
    A.toggleActiveHome(); await tick(); eq(vts.length, 6, 'Tab pans'); eq(vts[5].after, '3', 'to the active seat'); eq(vts[5].classes, 'camback campan', 'your predator is one step back');
    A.toggleActiveHome(); await tick(); eq(vts[6].after, 'l2', 'and Tab again goes home'); eq(vts[6].classes, 'campan');
    eq(cls.has('campan'), false, 'the class is gone once the transition is over');
    const n0 = vts.length;
    A.switchView('ov'); await tick(); eq(vts.length, n0, 'a level change (L2 -> the helicopter view) does not pan');
    A.jumpSeat(2); await tick(); eq(vts.length, n0, 'nor does a visit from the helicopter view (a level AND a seat change)'); eq(A.net.view, 2);
    A.goHome(); await tick(); eq(vts.length, n0 + 1, 'from that visit Home is a seat move again');
    D._ids.overlay = { classList: { contains: c => c === 'show' } }; const qsa = D.querySelectorAll; D.querySelectorAll = sel => sel === '.modal' ? [{ id: 'dialogModal', style: { display: 'flex' } }] : qsa(sel);
    A.jumpSeat(2); await tick(); eq(vts.length, n0 + 1, 'a dialog is open: no pan (the moving table would be drawn over it)'); eq(A.net.view, 2, 'the switch itself happens');
    D.querySelectorAll = qsa; delete D._ids.overlay;
  } finally { delete D.startViewTransition; A.localTable = false; A.net.roster = []; A.net.boards = {}; }
});
testA('v2.6.180 a pass in a two-human hotseat keeps the helicopter view (the next player\'s turn starts in L3), and from L2 the hand-off runs inside a pan to the next player\'s table (v2.6.179: the hand-off always went Home, at once)', async () => {
  const deck = 'Crypt:\n12x Tupdog\nLibrary:\n60x Computer Hacking\n';
  const A = loadClient(CLIENT), D = A.__doc;
  A.startHotseat([{ name: 'Ann', deckText: deck }, { name: 'Bo', deckText: deck }], 'structured');
  eq(A.net.you, 'Ann'); eq(A.net.view, 'l2');
  A.switchView('ov');
  await A.passNow();
  eq(A.net.you, 'Bo', 'the device went to Bo'); eq(A.net.view, 'ov', 'and the view stayed in the helicopter (v2.6.179: l2)');
  const B = loadClient(CLIENT), E = B.__doc, vts = [];
  E.documentElement = { classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } }, style: { setProperty(){} } };
  E.startViewTransition = cb => { const rec = { youBefore: B.net.you }; vts.push(rec); let done; const finished = new Promise(r => { done = r; });
    setTimeout(() => { cb(); rec.youAfter = B.net.you; done(); }, 0); return { finished, ready: Promise.resolve(), updateCallbackDone: Promise.resolve(), skipTransition(){} }; };
  B.startHotseat([{ name: 'Ann', deckText: deck }, { name: 'Bo', deckText: deck }], 'structured');
  await B.passNow();
  eq(vts.length, 1, 'one pan for the hand-off'); eq(vts[0].youBefore, 'Ann', 'pictured on Ann\'s table'); eq(vts[0].youAfter, 'Bo', 'and Bo\'s table comes in');
  eq(B.net.view, 'l2');
  A.leaveHotseat(); B.leaveHotseat();
});
test('v2.6.180 the pan\'s CSS: only while html.campan is on, #tableArea is the named, clipped group that slides one table width (next: out left, in from the right; html.camback: the other way); the page root swaps without a fade; the chrome over the table (the bot badge, the Played and Ready tabs, the prey/predator tabs, the pinned hand, the log peek) is named so it is drawn above the moving table', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const css = html.slice(0, html.indexOf('<script'));
  assert(/html\.campan #tableArea\{ view-transition-name:elytable; \}/.test(css), '#tableArea is named only during a pan');
  assert(!/(^|[\s{;])view-transition-name:/m.test(css.replace(/html\.campan #[A-Za-z0-9]+\{ view-transition-name:[a-z]+; \}/g, '')), 'no element carries a view-transition-name outside html.campan');
  for (const id of ['hotBotBtn', 'botRing', 'botBox', 'playedTab', 'readyTab', 'readyPeek', 'l2preyTab', 'l2predTab', 'ohStrip', 'logPeek'])   // v2.6.187: + the bot ring and the bot box
    assert(new RegExp('html\\.campan #' + id + '\\{ view-transition-name:ely[a-z]+; \\}').test(css), id + ' is drawn above the moving table');
  const names = (css.match(/view-transition-name:([a-z]+)/g) || []).map(x => x.split(':')[1]);
  eq(new Set(names).size, names.length, 'every name is unique (a duplicate makes the browser skip the transition)');
  assert(/html\.campan::view-transition-old\(root\), html\.campan::view-transition-new\(root\)\{ animation:none; \}/.test(css), 'the root swaps at once: the side panel and the header stand still');
  assert(/html\.campan::view-transition-group\(elytable\)\{ overflow:clip;/.test(css), 'the slide is clipped to the table area');
  assert(/html\.campan::view-transition-old\(elytable\)\{ animation-name:camOutL; \}/.test(css) && /html\.campan::view-transition-new\(elytable\)\{ animation-name:camInR; \}/.test(css), 'on: out left, in from the right');
  assert(/html\.campan\.camback::view-transition-old\(elytable\)\{ animation-name:camOutR; \}/.test(css) && /html\.campan\.camback::view-transition-new\(elytable\)\{ animation-name:camInL; \}/.test(css), 'back: the mirror');
  assert(/@keyframes camOutL\{ to\{ transform:translateX\(-100%\); \} \}/.test(css) && /@keyframes camInR\{ from\{ transform:translateX\(100%\); \} \}/.test(css), 'one full table width');
  const js = html.slice(html.indexOf('function camPan('), html.indexOf('function camGo('));
  assert(/\[vt\.ready, vt\.updateCallbackDone\]\.forEach\(pr=>\{ if\(pr && pr\.catch\) pr\.catch\(\(\)=>\{\}\); \}\);/.test(js), 'a skipped pan rejects ready and updateCallbackDone: caught, so the crash telemetry never sees them');
  assert(/Promise\.race\(\[vt\.finished\.then\(\(\)=>true, \(\)=>true\), new Promise\(r=>setTimeout\(\(\)=>r\(true\), dur\*2\+400\)\)\]\)/.test(js), 'the sweep awaits the pan, behind a timer');
  const sw = html.slice(html.indexOf('async function hotRunBotTurns('), html.indexOf('const HOT_PASS_IDLE_MS='));
  assert(sw.indexOf("if(!hotBridge.seats[seat]) await new Promise(()=>{});") > 0, 'a table torn down during a pan parks the sweep, as hotAwaitPass does');
  const pn = html.slice(html.indexOf('async function passNow(){'), html.indexOf('function archiveTurn(){'));
  assert(pn.indexOf('if(!localTable) return;') > pn.indexOf('await hotRunBotTurns(net.turnSeat, nxt)'), 'no turn, cue or save for a table left during the sweep');
});

/* ---------- v2.6.181: the centre of the Classic felt is a player's, the Edge rides the pool globe, the middle button pans (Johan, 23 Nov 2026) ---------- */
test('v2.6.181 the Classic board (L4) keeps the felt\'s centre free (Johan: the Edge button and the round counter sat on a player\'s cards) -- no centre timer: Round + clock stand in the Table panel\'s top row ("Bra i panelen"), painted with no felt timer; the felt\'s #edge is hidden; back in L2 the row goes', () => {
  const A = loadClient(CLIENT), D = A.__doc, T = A.__stubEl.classList._t;
  A.net.ws = { readyState: 1, send(){} };
  A.MP_HANDLERS.joined({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(3), boardMode: 'classic', lobby: false, srv: '2.6.45', myPub: { cards: [] } });
  const row = { hidden: true, innerHTML: '' }, eg = { hidden: false, style: {}, classList: { add(){}, remove(){}, toggle(){ return false; }, contains(){ return false; } }, querySelector(){ return {}; }, innerHTML: '' };
  D._ids.statsL3Info = row; D._ids.edge = eg; D._ids.l3timer = null; D._ids.matchClock = { offsetParent: {}, textContent: '⏳ 1:23:45' };
  try {
    T.add('l3mode'); T.add('l4mode');
    A.renderL4();
    eq(A.l3centerOnFelt, false, 'nothing lives on the felt\'s centre in L4 (v2.6.180: true, always)');
    eq(eg.hidden, true, 'the felt\'s Edge button is gone -- it is in the bottom panel\'s pool zone now (v2.6.182)');
    eq(row.hidden, false, 'the Table panel\'s top row shows instead');
    assert(row.innerHTML.indexOf('Round 1 · Turn 1') > 0 && row.innerHTML.indexOf('⏳ 1:23:45') > 0, 'with the round and the clock: ' + row.innerHTML);
    A.net.roundNo = 2; A.net.turnNo = 5; A.updateL3Timer();
    assert(row.innerHTML.indexOf('Round 2 · Turn 5') > 0, 'the turn counter repaints it with no felt timer on the board (it returned early without one)');
    T.delete('l4mode'); T.delete('l3mode'); A.updateL3PanelInfo();
    eq(row.hidden, true, 'back in L2 the row goes');
  } finally { T.delete('l4mode'); T.delete('l3mode'); for (const k of ['statsL3Info', 'edge', 'l3timer', 'matchClock']) delete D._ids[k]; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const r4 = html.slice(html.indexOf('function renderL4(){'), html.indexOf('function exitL3(){'));
  assert(r4.indexOf("l3centerOnFelt=false;") > 0 && r4.indexOf("tm.id='l3timer'") < 0, 'renderL4 builds no felt timer');
  assert(html.indexOf("const show=l3on() && (l4on() || !l3centerOnFelt);") > 0, 'L4 always shows the panel row');
  assert(html.indexOf("l3centerOnFelt=(N===5);") > 0, 'the helicopter view is as it was: the 5-seat pentagon keeps the centrepiece, other counts use the panel');
});
test('v2.6.182 the Edge button on the Classic board sits in the bottom panel\'s pool zone (the owner: in the bottom panel, as in L2 -- v2.6.181 had put it on the globe on the board): mirrored like #edgeChrome, a click takes or releases it; the board globes carry the Edge icon as a mark for every seat alike, yours included (v2.6.151\'s rule: holding it, no Edge token of your own out); the Classic tutorial points at the button, or at the panel\'s bar while the panel is shut', () => {
  const A = loadClient(CLIENT), D = A.__doc;
  A.net.ws = { readyState: 1, send(){} };
  A.MP_HANDLERS.joined({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(3), boardMode: 'classic', lobby: false, srv: '2.6.45', myPub: { cards: [] } });
  A.conv.edgeToken = true;
  const lit = new Set(), de = { innerHTML: '', classList: { toggle: (c, v) => { if (v) lit.add(c); else lit.delete(c); return !!v; }, add(){}, remove(){}, contains: c => lit.has(c) }, querySelector(){ return null; }, getClientRects: () => [1] };
  const eg = { hidden: false, innerHTML: '', classList: { toggle(){ return false; }, add(){}, remove(){}, contains(){ return false; } }, querySelector(){ return {}; } }, bar = {};
  D._ids.dockEdge = de; D._ids.edge = eg; D._ids.l2dock = bar;
  const on = new Map();
  A.l4Globes.clear(); A.renderL4Globes();
  A.l4Globes.forEach(g => { g.el = { classList: { toggle(c, v){ if (c === 'l4gedgeon') on.set(g.seat, !!v); return !!v; }, add(){}, remove(){}, contains(){ return false; } }, querySelector(){ return null; }, querySelectorAll(){ return []; }, style: {} }; });
  try {
    A.state.edge = true; A.updateEdge();
    eq(lit.has('lit'), true, 'the panel\'s Edge button lights while you hold the Edge');
    assert(/class="vtesmark/.test(de.innerHTML), 'and draws the VTES symbol, as #edge does');
    A.state.edge = false; A.updateEdge(); eq(lit.has('lit'), false, 'dim while you do not');
    A.state.edge = true; A.ensureEdgeToken(); A.l4GlobeEdges();
    assert(A.tokens.get('edge'), 'your Edge token lies on the felt');
    eq(on.get(1), false, 'so your globe carries no mark -- nobody\'s does with a token out (v2.6.181: lit, it was the button)');
    A.removeEdgeToken(); A.l4GlobeEdges();
    eq(on.get(1), true, 'no token out: your globe says it, as anyone\'s does');
    A.state.edge = false; A.l4GlobeEdges(); eq(on.get(1), false, 'not holding it: no mark');
    const counts = { hand: 7, library: 40, crypt: 8 };
    A.net.boards[2] = { who: 'Anna', pub: { cards: [], counts, edge: true } };
    A.net.boards[3] = { who: 'Erik', pub: { cards: [], counts, edge: true, tokens: [{ type: 'edge', x: 1, y: 1 }] } };
    A.l4GlobeEdges();
    eq(on.get(2), true, 'Anna holds it with no token out (a bot publishes exactly this): her globe lights');
    eq(on.get(3), false, 'Erik has a token out: the token says it');
    const mark = A.l4EdgeMarkHTML();
    assert(/class="vtesmark/.test(mark) && mark.indexOf('title="Holds the Edge"') > 0 && mark.indexOf('data-tip') < 0 && mark.indexOf('EDGE') < 0, 'the mark: the VTES symbol, the same on every globe -- no button, not the word');
    const step = A.TUT_SECTIONS['classic-play'].steps.find(s => s.id === 'cp-edge');
    eq(step.target(), eg, 'outside L4 the tutorial points at #edge, as before');
    l4mode149(A, true);
    try {
      eq(step.target(), de, 'L4 with the panel open: at the panel\'s Edge button (v2.6.181: the globe\'s)');
      de.getClientRects = () => [];
      eq(step.target(), bar, 'L4 with the panel shut: at its bar, which opens it');
    } finally { l4mode149(A, false); }
  } finally { for (const k of ['dockEdge', 'edge', 'l2dock']) delete D._ids[k]; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const zp = html.slice(html.indexOf('<div class="zone" id="z-pool">'), html.indexOf('<div class="zone" id="z-pool">') + 600);
  assert(zp.indexOf('<div id="dockEdge" data-tip="The Edge — grants +1 pool at Unlock"></div>') > zp.indexOf('id="dpplus"'), 'the button is in the bottom panel\'s pool zone, beside the dock\'s pool globe');
  assert(html.indexOf('#dockEdge{ display:none; position:absolute; top:calc(8px * var(--dock-s)); right:calc(8px * var(--dock-s));') > 0 && html.indexOf('#board.l4mode #dockEdge{ display:grid; }') > 0, 'at the zone\'s top right, on the Classic board only (L2 and the helicopter keep #edge / #edgeChrome)');
  assert(html.indexOf("$('#dockEdge')?.addEventListener('click',toggleEdge);") > 0, 'a click takes or releases the Edge');
  assert(html.indexOf("const BOARD_CHROME = '.card,.l4globe,.l4pbtn,#edge,#dockEdge,") === 0 || html.indexOf("const BOARD_CHROME = '.card,.l4globe,.l4pbtn,#edge,#dockEdge,") > 0, 'it is chrome, not felt (no wheel zoom, no felt pan from it)');
  assert(html.indexOf("'.card,.avc,.qrc,.pile,#poolWrap,#edge,#dockEdge,#phases,") > 0, 'and a press on it starts no marquee');
  assert(html.indexOf('.l4globe-mine .l4gedge') < 0 && html.indexOf('l4EdgeClick') < 0 && html.indexOf("bindPoolModClick(el, '.l4pbtn');") > 0, 'the board globe carries no button any more');
});
test('v2.6.182 the pool globe on the board keeps the circle\'s width whatever the name (seen in v2.6.181: a long name widened it, and its circle, centred under the name, slid onto the first crypt card of the suggested setup) -- the name centres over the circle and overflows evenly, taking no clicks', () => {
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('.l4globe{ position:absolute; width:64px; text-align:center;') > 0, 'the globe is the circle\'s width');
  assert(/\.l4globe \.l4glabel\{[^}]*pointer-events:none/.test(html), 'the name takes no clicks from the cards under it (v2.6.183: it wraps in a window above the circle instead of overflowing sideways)');
  assert(html.indexOf('.l4globe .l4gseat{ display:flex; justify-content:center;') > 0, 'the seat chip centres under the circle');
  const A = loadClient(CLIENT);
  eq(A.l4SeatGeo().gw, 64 * A.L4_TOKEN_S, 'the seat spots count the same 64 px circle');
});
test('v2.6.181 the free Edge token\'s first spot in L4 is above your pool globe (the owner: above the globe where there is room), below it when the globe sits at the top edge, inside the table at the sides; the button takes it there; outside L4, and with a position that came with the Edge, as before', () => {
  const A = loadClient(CLIENT);
  A.net.ws = { readyState: 1, send(){} };
  A.MP_HANDLERS.joined({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(3), boardMode: 'classic', lobby: false, srv: '2.6.45', myPub: { cards: [] } });
  A.conv.edgeToken = true;
  A.l4Globes.clear(); A.renderL4Globes();
  const g = A.l4Globes.get(1), T = A.pubBox();
  const at = (x, y) => { g.x = x; g.y = y; A.state.edge = false; A.removeEdgeToken(); A.state.edge = true; A.ensureEdgeToken(); const t = A.tokens.get('edge'); return t.x + ',' + t.y; };
  l4mode149(A, true);
  try {
    eq(at(400, 300), '387,228', 'mid-table: centred over the globe\'s circle (64 px at token scale), its foot just above the name');
    eq(at(26, 25), '16,97', 'the top row of the suggested setup: no room above, so just below the seat chip -- and not off the table\'s left edge');
    assert(97 > T.y && Math.abs(16 - T.x) < 1, 'at the table box\'s left edge, not past it');
    eq(at(933, 341), '918,269', 'the right edge of the lower row: above, and kept inside the table');
    g.x = 400; g.y = 300; A.state.edge = false; A.removeEdgeToken();
    A.toggleEdge();
    eq(A.state.edge, true); { const t = A.tokens.get('edge'); eq(t.x + ',' + t.y, '387,228', 'taking the Edge with the button puts the token there'); }
    A.state.edge = false; A.removeEdgeToken();
    A.MP_HANDLERS.edgePass({ toSeat: 1, fromName: 'Anna', pos: { x: 111, y: 222 } });
    { const t = A.tokens.get('edge'); eq(t.x + ',' + t.y, '111,222', 'a position that came with the Edge (a drop on your mat) still wins'); }
  } finally { l4mode149(A, false); }
  eq(at(400, 300) === '387,228', false, 'outside L4: the lower right of the Ready region, as before');
  A.l4Globes.clear(); l4mode149(A, true);
  try { eq(A.l4EdgeSpot(), null, 'no globe on the board: no spot, the ready default stands'); } finally { l4mode149(A, false); }
});
test('v2.6.181 the middle button pans the table from anywhere (the owner: a middle-button press and hold pans whatever the mouse is over) -- over a card or a globe, in the helicopter view and the Classic board; the press, its moves and its release are the pan\'s; it ends when the middle button lets go, even with another still down; L2, a finger, the other buttons, the panels beside the table and the empty-table card are left alone', () => {
  const A = loadClient(CLIENT), T = A.__stubEl.classList._t, dims = A.__stubEl._dims;
  dims.clientWidth = 1004; dims.clientHeight = 616; dims.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1004, bottom: 616, width: 1004, height: 616, x: 0, y: 0 });
  const inBoard = { closest: sel => (sel === '#board' ? {} : null) }, inEmpty = { closest: () => ({}) }, beside = { closest: () => null };
  const ev = o => { const e = Object.assign({ type: 'pointerdown', button: 1, buttons: 4, pointerType: 'mouse', pointerId: 1, clientX: 0, clientY: 0, target: inBoard }, o); e.prevented = false; e.stopped = false; e.preventDefault = () => { e.prevented = true; }; e.stopPropagation = () => { e.stopped = true; }; return e; };
  try {
    T.add('l3mode'); T.add('l4mode'); A.l3pan = { x: 0, y: 0 };
    const d = ev({ clientX: 100, clientY: 100 }); A.midPanStart(d);
    assert(d.prevented && d.stopped, 'the press is the pan\'s: no browser default (autoscroll), and nothing under it -- a card, a globe -- sees it');
    assert(A._mpan, 'the pan is on');
    const m1 = ev({ type: 'pointermove', clientX: 160, clientY: 130 }); A.midPanMove(m1);
    assert(m1.stopped, 'its moves are its own');
    const u = ev({ type: 'pointerup', buttons: 0, clientX: 160, clientY: 130 }); A.midPanEnd(u);
    eq(A._mpan, null, 'the release ends it'); assert(u.stopped, 'and is its own too');
    eq(JSON.stringify(A.l3pan), '{"x":60,"y":30}', 'the view followed the mouse');
    A.midPanStart(ev({}));
    A.midPanMove(ev({ type: 'pointermove', buttons: 5, clientX: -40, clientY: 10 }));
    eq(A._mpan.lx, -40, 'the left button joins: still the pan');
    A.midPanMove(ev({ type: 'pointermove', buttons: 1, clientX: -90, clientY: 50 }));
    eq(A._mpan, null, 'the middle button lets go while the left stays down -- a move, not a pointerup -- and the pan ends');
    eq(JSON.stringify(A.l3pan), '{"x":20,"y":40}', 'where the middle button last held it');
    A.midPanStart(ev({}));
    A.midPanMove(ev({ type: 'pointermove', pointerId: 7, clientX: 500, clientY: 500 })); eq(A._mpan.lx, 0, 'another pointer is not the pan\'s');
    A.midPanEnd(ev({ type: 'pointercancel', buttons: 0 })); eq(A._mpan, null, 'a cancel ends it');
    for (const [why, o] of [['the left button', { button: 0, buttons: 1 }], ['the right button', { button: 2, buttons: 2 }], ['a finger', { pointerType: 'touch' }], ['a press beside the table (the panels keep their middle button)', { target: beside }], ['the empty-table card', { target: inEmpty }]]) {
      const e = ev(o); A.midPanStart(e); assert(!e.prevented && !e.stopped && !A._mpan, why + ': not the pan\'s');
    }
    eq(A.midTableBtn(ev({ type: 'mousedown' })), true, 'its mousedown and auxclick defaults are refused over the table');
    T.delete('l4mode');
    { const e = ev({}); A.midPanStart(e); assert(e.prevented && A._mpan, 'the helicopter view pans too'); A.midPanEnd(ev({ type: 'pointerup', buttons: 0 })); }
    T.delete('l3mode');
    { const e = ev({}); A.midPanStart(e); assert(!e.prevented && !e.stopped && !A._mpan, 'L2 and a seat visit: the press is left alone'); }
    eq(A.midTableBtn(ev({ type: 'mousedown' })), false, '...and so is its mousedown');
    T.add('l3mode'); A._mclick = null;   // v2.6.191: the helicopter press above, released where it went down, and this one would be a double-click (the reset) -- this test is about the pan
    A.midPanStart(ev({})); const before = JSON.stringify(A.l3pan);
    A.midPanMove(ev({ type: 'pointermove', clientX: 50, clientY: 0 })); eq(A._mpan.lx, 50, 'a move in the helicopter view (its frame not drawn yet)');
    T.delete('l3mode');
    A.midPanMove(ev({ type: 'pointermove', clientX: 300, clientY: 300 }));
    eq(A._mpan, null, 'the view left the helicopter mid-drag: the pan is over'); eq(JSON.stringify(A.l3pan), before, 'and nothing is written into a view that is gone');
  } finally { T.delete('l3mode'); T.delete('l4mode'); for (const k of Object.keys(dims)) delete dims[k]; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("document.addEventListener('pointerdown', midPanStart, true);") > 0, 'document capture: it runs before anything under the pointer');
  assert(html.indexOf("document.addEventListener('mousedown', e=>{ if(midTableBtn(e)) e.preventDefault(); }, true);") > 0 && html.indexOf("document.addEventListener('auxclick', e=>{ if(midTableBtn(e)) e.preventDefault(); }, true);") > 0, 'mousedown and auxclick defaults refused');
  const ms = html.slice(html.indexOf('function midPanStart(e){'), html.indexOf('function midPanApply(){'));
  assert(ms.indexOf('if(_mpan || drag||tdrag||pileDrag||giveDrag||mq) return;') > ms.indexOf('e.preventDefault(); e.stopPropagation();'), 'a gesture already running keeps the pointer (the press is still refused its default)');
  assert(ms.indexOf('hideMenu(); hideCtStepper(); if(_hoverPin){ _hoverPin=false; hideHoverCard(); }') > 0, 'what any press closes, this press closes (their closers listen later)');
  assert(html.indexOf('if(now-_l4PanPrev>380){ _l4PanPrev=now; return; }') > 0, 'the felt drag stays: double-click and hold on the open felt');
  assert(html.indexOf('#board.l3panning, #board.l3panning *{ cursor:grabbing !important; }') > 0, 'the hand stays closed over cards and globes');
  assert(html.indexOf('<kbd>Middle button</kbd> hold + drag = pan the table from anywhere (Helicopter · Classic)') > 0, 'the ? controls list it');
  assert(html.indexOf('or hold down the <b>mouse wheel</b> and drag, from anywhere on the table.') > 0 && html.indexOf('(hold down the <b>mouse wheel</b> and drag to pan from anywhere)') > 0, 'and both tutorials that teach panning');
});

test('v2.6.181 the first click on the TABLE tab at a new table opens the panel (found verifying "Bra i panelen": the start screen closes the dock without telling statsOpen, so the first click "closed" a closed panel and nothing happened; the second opened it)', () => {
  const A = loadClient(CLIENT), D = A.__doc;
  const cls = new Set(), arrow = { textContent: '' };
  D._ids.statsDock = { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle: (c, on) => { if (on) cls.add(c); else cls.delete(c); return !!on; }, contains: c => cls.has(c) } };
  D._ids.statsArrow = arrow;
  try {
    eq(A.statsOpen, true, 'the saved state says open (the default)');
    cls.delete('open');                                              // what the start screen does: closes the dock, statsOpen untouched
    A.toggleStats();
    eq(cls.has('open'), true, 'one click opens it (v2.6.180: it stayed shut)'); eq(arrow.textContent, '▾');
    A.toggleStats(); eq(cls.has('open'), false, 'the next closes it');
    A.toggleStats(); eq(cls.has('open'), true, 'and the next opens it again');
    eq(A.__ls.getItem('elysium.stats'), '1', 'the choice is saved as before');
  } finally { delete D._ids.statsDock; delete D._ids.statsArrow; }
});

test('v2.6.183 a long name on the board globe wraps inside a 92 px window and grows upward from the globe (the owner: a wrapping window that grows upward from the pool globe) -- two lines at most, then an ellipsis; the slot stays one line high, so the circle and the seat spots do not move; the full name is the globe\'s tooltip; the Edge token above a globe clears a second line', () => {
  const A = loadClient(CLIENT);
  const fresh = { firstChild: null, innerHTML: '', title: '', querySelector(){ return null; } };
  A.updateL4GlobeHTML({ seat: 2, el: fresh, mine: false }, 'Johan Svensson-Lindqvist', 30);
  assert(/^<div class="l4glabel"><span class="l4gname"><span class="l4gnw">(<span class="l4gdot"[^>]*><\/span>)?J<\/span>ohan Svensson-Lindqvist<\/span><\/div><div class="l4gpool"/.test(fresh.innerHTML), 'the name sits in its window inside the slot, above the circle; the colour dot and the first letter share a no-wrap span (one long word left the dot alone on the first line): ' + fresh.innerHTML.slice(0, 140));
  eq(fresh.title, 'Johan Svensson-Lindqvist\nRight-click: ash heap · host tools', 'the tooltip starts with the full name');
  const lbl = { innerHTML: '' }, el2 = { firstChild: {}, title: '', querySelector: sel => (sel === '.l4glabel' ? lbl : null), querySelectorAll: () => [] };
  A.updateL4GlobeHTML({ seat: 2, el: el2, mine: false }, 'Kristoffer Andersson', 30);
  assert(/^<span class="l4gname"><span class="l4gnw">(<span class="l4gdot"[^>]*><\/span>)?K<\/span>ristoffer Andersson<\/span>$/.test(lbl.innerHTML), 'a later update keeps the window: ' + lbl.innerHTML);
  eq(A.l4NameHTML(null, '', '\u{1F987}Vlad &amp; Co'), '<span class="l4gname"><span class="l4gnw">\u{1F987}</span>Vlad &amp;amp; Co</span>', 'the first character is a whole grapheme (an emoji is not split), and the name is escaped');
  eq(A.l4NameHTML(null, '', ''), '<span class="l4gname"><span class="l4gnw">?</span></span>', 'no name: a question mark');
  eq(el2.title.split('\n')[0], 'Kristoffer Andersson', 'and the tooltip follows the name');
  eq(A.l4GlobeTitle({ mine: true }, 'You'), 'You', 'your own globe: just the name');
  eq(A.l4GlobeTitle({ mine: false, off: true }, 'Bram'), 'Bram\nOffline — waiting for them to reconnect. Right-click: ash heap · host tools', 'an offline seat still says so');
  eq(A.l4GlobeTitle({ mine: false }, ''), '?\nRight-click: ash heap · host tools', 'no name: a question mark, as on the felt');
  A.net.ws = { readyState: 1, send(){} };
  A.MP_HANDLERS.joined({ room: 'r', token: 't', you: 'Johan', seat: 1, players: ROSTER146(3), boardMode: 'classic', lobby: false, srv: '2.6.45', myPub: { cards: [] } });
  A.l4Globes.clear(); A.renderL4Globes();
  A.l4Globes.forEach(gg => { gg.el = { classList: { toggle(){ return false; }, add(){}, remove(){}, contains(){ return false; } }, title: 'stale', removeAttribute(a){ if (a === 'title') this.title = ''; } }; });
  A.refreshPoolTargetMarks();
  eq(A.l4Globes.get(2).el.title, 'Anna\nRight-click: ash heap · host tools', 'a pool-target refresh rebuilds the tooltip (v2.6.22 removed it there, and an opponent\'s right-click hint with it)');
  eq(A.l4Globes.get(1).el.title, 'Johan', 'yours: your name');
  const g = A.l4Globes.get(1); g.x = 400; g.y = 300;
  let nameH = 28;
  g.el = { querySelector: sel => (sel === '.l4gname' ? { offsetHeight: nameH } : null), offsetWidth: 64, offsetHeight: 100 };
  l4mode149(A, true);
  try {
    eq(JSON.stringify(A.l4EdgeSpot()), '{"x":387,"y":218}', 'a two-line name: the token rises by the second line (15 px at token scale) and stays centred');
    nameH = 14; eq(JSON.stringify(A.l4EdgeSpot()), '{"x":387,"y":227}', 'one line: where it was (the line is a pixel above the 13 px slot)');
  } finally { l4mode149(A, false); }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('.l4globe .l4glabel{ position:relative; height:13px; margin-bottom:3px;') > 0, 'the slot is one line high: 13 + 3 is the 16 px l4SeatGeo counts above the circle, whatever the font');
  eq(A.l4SeatGeo().lbl, 16 * A.L4_TOKEN_S, 'which it still counts');
  assert(html.indexOf('.l4globe .l4gname{ position:absolute; left:50%; bottom:0; transform:translateX(-50%); width:max-content; max-width:92px; line-height:14px; text-align:center; white-space:normal; overflow-wrap:anywhere; display:-webkit-box; -webkit-box-orient:vertical; -webkit-line-clamp:2; overflow:hidden; }') > 0, 'the window: 92 px wide, anchored at the slot\'s bottom (it grows upward), two lines then an ellipsis, a break anywhere for one long word');
  assert(html.indexOf('.l4globe .l4gnw{ white-space:nowrap; }') > 0, 'the dot and the first letter do not part');
  const lblRule = html.slice(html.indexOf('.l4globe .l4glabel{'), html.indexOf('}', html.indexOf('.l4globe .l4glabel{')));
  assert(lblRule.indexOf('filter:drop-shadow(0 2px 4px #000)') > 0 && lblRule.indexOf('text-shadow') < 0, 'the shadow is a filter on the slot, so the clamped window does not cut it');
});

/* === v2.6.184 THE SAVES HOLD (srv-2.6.52; a player's questions, passed on by the owner, 24 Nov 2026) === */
function savesDom184(A){
  const el = () => ({ hidden:false, innerHTML:'', value:'', placeholder:'', textContent:'', classList:{ add(){}, remove(){}, toggle(){}, contains:()=>false } });
  const ids = { saveNew: el(), savesHint: el(), savesList: el(), saveName: el() };
  Object.assign(A.__doc._ids, ids);
  return ids;
}
testA('v2.6.184 saving under a name the group already uses asks "Overwrite?" (the server\'s err code saveExists) and sends it again with overwrite:true; No sends nothing, and the err is not toasted -- v2.6.183 had no question, srv-2.6.51 replaced the save silently', async () => {
  const A = loadClient(CLIENT); const toasts = []; A.toast = m => toasts.push(String(m));
  if (typeof A.saveExistsAsk !== 'function') throw new Error('saveExistsAsk missing (v2.6.183 has no question)');
  A.net.status = 'in'; A.net.room = 'Fredag'; A.net.you = 'Johan';
  const sent = sentLog(A);
  let asked = null; A.uiDialog = o => { asked = o; return Promise.resolve(true); };
  A.MP_HANDLERS.err({ t:'err', code:'saveExists', name:'Friday game', savedAt: Date.UTC(2026, 10, 17, 19, 5), msg:'A saved match named "Friday game" already exists.' });
  await new Promise(r => setTimeout(r, 0));
  assert(asked && /Friday game/.test(asked.message) && /Overwrite/.test(asked.message), 'asked: ' + JSON.stringify(asked));
  eq(JSON.stringify(sent.filter(m => m.t === 'saveMatch')), '[{"t":"saveMatch","name":"Friday game","overwrite":true}]', 'Yes sends it again, said out loud');
  eq(toasts.length, 0, 'the question replaces the toast: ' + toasts.join(' | '));
  sent.length = 0; A.uiDialog = () => Promise.resolve(false);
  A.MP_HANDLERS.err({ t:'err', code:'saveExists', name:'Friday game', savedAt: 1, msg:'x' });
  await new Promise(r => setTimeout(r, 0));
  eq(sent.filter(m => m.t === 'saveMatch').length, 0, 'No sends nothing');
  A.MP_HANDLERS.err({ t:'err', msg:'That save name is taken by another table. Pick a different name.' });
  assert(toasts.some(t => /another table/.test(t)), 'any other err is still a toast');
});
testA('v2.6.184 an empty save name becomes the room\'s name and the LOCAL date and time (two saves the same day shared a name: the room and the date); a typed name is sent as typed; a long room name is cut, never the time', async () => {
  const A = loadClient(CLIENT);
  if (typeof A.saveMatchName !== 'function') throw new Error('saveMatchName missing (v2.6.183)');
  A.net.status = 'in'; A.net.room = 'Fredag';
  eq(A.saveMatchName(new Date(2026, 10, 24, 7, 5)), 'Fredag 2026-11-24 07:05');
  A.net.room = 'R'.repeat(32);
  const long = A.saveMatchName(new Date(2026, 0, 2, 3, 4));
  assert(long.length <= 40 && / 2026-01-02 03:04$/.test(long), 'cut to 40, the time kept: ' + long);
  A.net.room = 'Fredag'; const ids = savesDom184(A); const sent = sentLog(A);
  ids.saveName.value = '   '; A.saveMatchNow();
  const sv = () => sent.filter(m => m.t === 'saveMatch');
  assert(sv().length === 1 && /^Fredag \d{4}-\d\d-\d\d \d\d:\d\d$/.test(sv()[0].name) && !('overwrite' in sv()[0]), 'empty: the default, no overwrite: ' + JSON.stringify(sv()));
  ids.saveName.value = ' Friday game '; A.saveMatchNow();
  eq(sv()[1].name, 'Friday game', 'typed: as typed (trimmed)');
});
testA('v2.6.184 the Saved matches dialog: a room without a password says so instead of offering the save field (the server\'s needPass), the texts follow srv-2.6.52 -- hands come back, the name and the password find a save, 90 days -- and leaving the room forgets both', async () => {
  const A = loadClient(CLIENT);
  if (typeof A.renderSaves !== 'function') throw new Error('renderSaves not exposed');
  const ids = savesDom184(A);
  A.net.status = 'in'; A.net.room = 'Open'; A.net.lobby = false;
  A.MP_HANDLERS.saveList({ t:'saveList', saves: [], needPass: true });
  eq(A.net.savesNeedPass, true, 'the room cannot save');
  A.renderSaves();
  eq(ids.saveNew.hidden, true, 'no save field');
  assert(/no password/.test(ids.savesHint.innerHTML) && /name and password/.test(ids.savesHint.innerHTML), 'the hint says why: ' + ids.savesHint.innerHTML);
  A.MP_HANDLERS.saveList({ t:'saveList', saves: [] });
  eq(A.net.savesNeedPass, false, 'a room with a password (no needPass)'); A.renderSaves();
  eq(ids.saveNew.hidden, false, 'the save field is back');
  assert(/90 days after its last save or load/.test(ids.savesHint.innerHTML) && /hand comes back/.test(ids.savesHint.innerHTML), 'the running-game hint: ' + ids.savesHint.innerHTML);
  assert(/^Name this match \(empty: Open \d{4}-\d\d-\d\d \d\d:\d\d\)$/.test(ids.saveName.placeholder), 'the field shows the default name: ' + ids.saveName.placeholder);
  A.net.lobby = true; A.renderSaves();
  assert(/hand comes back/.test(ids.savesHint.innerHTML) && /name and password/.test(ids.savesHint.innerHTML) && !/aren.t restored/.test(ids.savesHint.innerHTML), 'the lobby hint: ' + ids.savesHint.innerHTML);
  assert(/room name and password/.test(ids.savesList.innerHTML), 'the empty list names both: ' + ids.savesList.innerHTML);
  A.MP_HANDLERS.err({ t:'err', code:'saveNeedsPass', msg:'Saving needs a room password.' });
  eq(A.net.savesNeedPass, true, 'the save refusal sets it too');
  A.net.saves = [{ name:'x' }];
  A.mpLeave();
  eq(A.net.savesNeedPass, false, 'leaving forgets it'); eq(A.net.saves.length, 0, 'and the list');
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('Hand cards aren’t restored') < 0 && html.indexOf('won’t expire after 24 hours') < 0, 'the two old dialog sentences are gone');
  assert(html.indexOf('The server stores the hand only as a blob it cannot read') < 0, 'and Help > Local server no longer says the server cannot read the hand (About was corrected in v2.6.173)');
});

/* === v2.6.185 THE SEARCH IS TOLD (srv-2.6.53; item G, on the owner's go) === */
testA('v2.6.185 on a server from srv-2.6.53 the client writes no line of its own for a search, a fetch from it or a park from the top -- the server tells the table, which would otherwise read it twice -- and an older server still gets the client\'s lines', async () => {
  const A = loadClient(CLIENT);
  if (typeof A.srvLogsPiles !== 'function') throw new Error('srvLogsPiles missing (v2.6.184)');
  A.toast = () => {};
  A.net.status = 'in'; A.net.room = 'R'; A.net.you = 'Ann'; A.net.deckUp = true; A.net.libN = 10; A.net.cryptN = 4; A.net.spect = false;
  const sent = sentLog(A);
  const lines = re => sent.filter(m => m.t === 'log' && re.test(m.html || '')).length;
  const run = srv => {
    A.net.srvV = srv; sent.length = 0;
    A.browse('library');
    A.MP_HANDLERS.drew({ t:'drew', zone:'hand', kind:'lib', name:'Fetched Card', took:true, pile:'library', lib:9, crypt:4 });
    A.MP_HANDLERS.revealed({ t:'revealed', names:['Top A', 'Top B'], kind:'lib', lib:7, crypt:4 });
    return { browse: sent.filter(m => m.t === 'browse').length, searched: lines(/is being browsed/), fetched: lines(/fetched from the library/), parked: lines(/Parked the top/) };
  };
  const nw = run('2.6.53');
  eq(nw.browse, 1, 'the search goes out');
  eq(nw.searched + nw.fetched + nw.parked, 0, 'srv-2.6.53: none of the three lines is ours: ' + JSON.stringify(nw));
  eq(A.state.zones.hand.length >= 1 && A.state.zones.ready.length >= 2, true, 'the fetch and the park still land on the board');
  const ol = run('2.6.52');
  eq(JSON.stringify(ol), '{"browse":1,"searched":1,"fetched":1,"parked":1}', 'srv-2.6.52: the client still writes all three: ' + JSON.stringify(ol));
  eq(A.srvLogsPiles(), false); A.net.srvV = ''; eq(A.srvLogsPiles(), false, 'an unknown server version: our lines'); A.net.srvV = '2.7.0'; eq(A.srvLogsPiles(), true);
  A.net.srvV = '2.6.53';
  A.__doc._ids['browseNote'] = { textContent:'' }; A.__doc._ids['browseTitle'] = { textContent:'' };
  A.__doc._ids['browseGrid'] = { innerHTML:'', appendChild(){}, querySelectorAll: () => [] };
  try { A.netBrowseOpen('library', ['Alpha', 'Beta']); } catch (e) {}
  assert(/Listed by name, not in pile order/.test(A.__doc._ids['browseNote'].textContent), 'the search says the list is by name: ' + A.__doc._ids['browseNote'].textContent);
});

/* === v2.6.186: THE TOUR CATCHES UP -- the tutorial against the client it teaches ===
   An audit drove all twelve chapters in headless Chromium with real gestures. Every target existed (the v2.6.52
   test held), yet the words had drifted: the Overview key moved in v2.6.118, the lock stopped being a choice in
   v2.6.116, the table setup came in v2.6.146, the Edge button and the duel view were redrawn. These pin what the
   texts may no longer say, the seat names, and the engine fixes (the counter, the cue, the setup box). */
const TUT186 = (A) => { const out = []; for (const k of A.TUT_ORDER) for (const s of A.TUT_SECTIONS[k].steps) { let t = '', h = ''; try { t = typeof s.text === 'function' ? s.text() : s.text; } catch (e) { t = 'TEXT-ERROR ' + e.message; } try { h = typeof s.gateHint === 'function' ? s.gateHint() : (s.gateHint || ''); } catch (e) { h = 'HINT-ERROR ' + e.message; } out.push({ k, id: s.id, t: String(t), h: String(h) }); } return out; };
test('v2.6.186: the Overview steps name V (the shortcut table\'s cycleView) -- not the § that cycles the phase since v2.6.118 (pressing it there moved the phase) nor the ` that does nothing -- and follow a rebinding', () => {
  const A = loadClient(CLIENT), by = id => A.ACTIONS.find(a => a.id === id);
  eq(by('cycleView').def, 'V'); eq(by('phaseNext').def, '§', 'the phase cycle owns §');
  const sec = A.TUT_SECTIONS['structured-intro'].steps, ov = sec.find(s => s.id === 'si-overview'), note = sec.find(s => s.id === 'si-overview-note');
  const all = () => [ov.text(), ov.gateHint(), note.text(), note.gateHint()].join(' | ');
  assert(/<b>V<\/b> on your keyboard/.test(ov.text()) && /^Press V or ↑/.test(ov.gateHint()) && /<b>V<\/b> again \(or <b>↓<\/b>\)/.test(note.text()) && /^Press V or ↓/.test(note.gateHint()), 'V by default: ' + all());
  assert(!/§|`/.test(all()), 'no § and no backtick: ' + all());
  const kb = A.keyBinds, had = Object.prototype.hasOwnProperty.call(kb, 'cycleView'), was = kb.cycleView;
  try {
    kb.cycleView = 'O'; assert(/<b>O<\/b> on your keyboard/.test(ov.text()) && /^Press O or/.test(ov.gateHint()), 'a rebinding is named: ' + all());
    kb.cycleView = ''; assert(!/<b><\/b>/.test(all()) && /↑/.test(ov.text()) && /^Press ↑/.test(ov.gateHint()) && /<b>↓<\/b> to return home/.test(note.text()), 'unbound: the arrows alone: ' + all());
  } finally { if (had) kb.cycleView = was; else delete kb.cycleView; }
  for (const x of TUT186(A)) assert(!/§/.test(x.t + x.h), x.id + ' still names §');
});
test('v2.6.186: the step counter counts the branch a player walks -- Playing cards counted both of its branches (Step 5 / 20, then 9 / 20, with 17 shown)', () => {
  const A = loadClient(CLIENT), t = A.tut, steps = A.TUT_SECTIONS['classic-play'].steps;
  const prev = { steps: t.steps, idx: t.idx, w: t._playWithVamp };
  try {
    t.steps = steps;
    const walk = br => { t._playWithVamp = br; const out = []; steps.forEach((s, i) => { let sk = false; try { sk = !!(s.skip && s.skip()); } catch (e) {} if (sk) return; t.idx = i; out.push(A.tutVisibleInfo()); }); return out; };
    for (const br of [true, false, undefined]) {
      const v = walk(br);
      eq(v.length, 17, 'branch ' + br + ': seventeen steps shown');
      eq(v.map(x => x.pos).join(','), Array.from({ length: 17 }, (_, i) => i + 1).join(','), 'branch ' + br + ': 1, 2, 3 ... with no gap');
      assert(v.every(x => x.total === 17), 'branch ' + br + ': 17 throughout: ' + v.map(x => x.total).join(','));
    }
    eq(steps.filter(s => s.skip).length, 6, 'two branches of three (cp-a-*, cp-b-*)');
  } finally { t.steps = prev.steps; t.idx = prev.idx; t._playWithVamp = prev.w; }
});
test('v2.6.186: Start a game switches Suggested table setup off for the tutorial\'s own table -- with the box on (its default), Crypt & influence asked for four crypt cards that were already out -- and tutEnd puts the box back as the player left it', () => {
  const A = loadClient(CLIENT), lob = A.TUT_SECTIONS.lobby.steps, ids = lob.map(s => s.id), t = A.tut;
  eq(ids.indexOf('lob-setup'), ids.indexOf('lob-board') + 1, 'right after Board style, in the dialog\'s own order');
  const st = lob.find(s => s.id === 'lob-setup'), box = { checked: true }, row = { id: 'offSetupRow' };
  A.__doc._ids.offSetup = box; A.__doc._ids.offSetupRow = row;
  try {
    eq(st.target(), row, 'it spotlights the row');
    st.onEnter(); eq(box.checked, false, 'the step switches it off');
    st.onEnter(); eq(t._offSetupWas, true, 'and remembers the first answer');
    A.tutEnd(); eq(box.checked, true, 'tutEnd puts it back'); eq(t._offSetupWas, undefined, 'and forgets');
    box.checked = false; st.onEnter(); A.tutEnd(); eq(box.checked, false, 'a box the player had off stays off');
    box.checked = true; A.tutEnd(); eq(box.checked, true, 'a teardown without the step touches nothing');
    assert(/Suggested table setup/.test(st.text) && /switched it off/.test(st.text), st.text);
  } finally { delete A.__doc._ids.offSetup; delete A.__doc._ids.offSetupRow; }
  assert(/<input type="checkbox" id="offSetup" checked>/.test(require('fs').readFileSync(CLIENT, 'utf8')), 'the dialog still defaults to on -- the tutorial is what turns it off');
  assert(/drag four cards out of your Crypt/.test(A.TUT_SECTIONS['classic-crypt'].steps.find(s => s.id === 'cc-draw').text), 'Crypt & influence teaches the hand-made setup -- its table has one to make now');
  const cx = A.TUT_SECTIONS['classic-interact'].steps.find(s => s.id === 'cx-crypt').text;
  assert(/double-click your Crypt pile/.test(cx) && !/<b>click your Crypt pile<\/b>/.test(cx), 'a single click on the Crypt draws nothing: ' + cx);
  eq(A.conv.drawClick, 'double', 'piles draw on a double-click by default');
});
test('v2.6.186: the Structured chapters run with All helpers on -- the phase helpers and the resolvers no longer hang on the player\'s own switches, and no text speaks of a Tournament box the select never shows', () => {
  const A = loadClient(CLIENT), sel = { value: 'local' };
  A.__doc._ids.offHelpers = sel;
  try {
    const si = A.TUT_SECTIONS['structured-intro'].steps.find(s => s.id === 'si-tournament');
    si.onEnter(); eq(sel.value, 'all', 'Structured: All helpers on');
    assert(/All helpers on/.test(si.text) && !/Tournament mode<\/b> is <b>off/.test(si.text), si.text);
    sel.value = 'local';
    const sh = A.TUT_SECTIONS['structured-helpers'].steps.find(s => s.id === 'sh-lobby');
    try { sh.onEnter(); } catch (e) {}
    eq(sel.value, 'all', 'Structured II: the same');
    assert(/Helpers: All helpers on/.test(sh.text), sh.text);
  } finally { delete A.__doc._ids.offHelpers; }
  const open = A.TUT_SECTIONS['structured-intro'].steps.find(s => s.id === 'si-lobby-open').text;
  assert(/Helpers: All helpers on/.test(open) && !/unchecked/.test(open), open);
  assert(/This table runs with <b>All helpers on<\/b>/.test(A.TUT_SECTIONS['structured-helpers'].steps.find(s => s.id === 'sh-helpers').text), 'sh-helpers says where the resolvers live at the player\'s own tables');
});
test('v2.6.186: no tutorial step says what the client stopped doing -- the ankh icon, List rooms, a Tournament lock choice, a lock that hides helpers, Player 1, the PRIORITY bar, Resolver Resolve, Fill table filling empty seats, a single click on the Crypt, ⚔ Join for a combatant already in, the ⋖ glyph, a password that can stay blank', () => {
  const A = loadClient(CLIENT);
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Astrid' }]; A.net.you = 'Astrid';
  const retired = [[/ankh/i, 'the Edge button carries the VTES symbol'], [/List rooms/, 'the room list shows itself (v2.6.80)'], [/Tournament lock<\/b> choices/, 'no lock choice since v2.6.116'], [/tournament-locked room\) and/, 'the lock is no helper switch (v2.6.116)'], [/Player [12]\b/, 'the table names its seats'], [/PRIORITY/, 'the PRIORITY bar is off'], [/Resolver Resolve/, 'the row reads After a resolver’s Resolve'], [/fill the empty seats/, 'Fill table re-seats all five'], [/<b>click your Crypt pile<\/b>/, 'a click draws nothing by default'], [/Press <b>&#9876; Join<\/b>/, 'the selected vampire is already in'], [/&#8918;|⋖/, 'the menu says ⌖'], [/for a casual game it can stay blank/, 'a save needs the password (v2.6.184)'], [/Tournament mode<\/b> unchecked/, 'Helpers is a select']];
  const rows = TUT186(A);
  for (const x of rows) for (const [re, why] of retired) assert(!re.test(x.t + ' ' + x.h), x.k + ':' + x.id + ' -- ' + why + ': ' + (x.t + ' ' + x.h).slice(0, 160));
  eq(rows.filter(x => /TEXT-ERROR|HINT-ERROR/.test(x.t + x.h)).map(x => x.id).join(','), '', 'every text and hint renders');
  const S = (k, id) => A.TUT_SECTIONS[k].steps.find(s => s.id === id);
  assert(/Open the dock/.test(S('classic-play', 'cp-edge').text) && /pool zone/.test(S('classic-play', 'cp-edge').text), 'the Edge step sends the player to the dock, where the button is');
  eq(S('structured-helpers', 'sh-duel'), undefined, 'v2.6.193: the duel view is gone, and its step with it'); assert(/Answer as/.test(S('structured-helpers', 'sh-blocks').text) && /Gain 1 blood/.test(S('structured-helpers', 'sh-resolve').text), 'the chapter follows one action on the Stage, by the words on its buttons');
  assert(/&#8982; Target their pool/.test(S('structured-helpers', 'sh-pooltarget').text), 'the menu\'s glyph');
  assert(/Set as target/.test(S('classic-interact', 'cx-target').text), 'a rival card\'s menu says Set as target');
});
test('v2.6.186: Interacting with opponents names the seats as the Table panel shows them -- "Player 1" named nothing on screen, and the outro called the seat you play your own while the row named You was the other one', () => {
  const A = loadClient(CLIENT), t = A.tut, ev = 'Ann <img src=x onerror=1>';
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: ev }];
  const S = id => A.TUT_SECTIONS['classic-interact'].steps.find(s => s.id === id), prev = t._handoffSeat;
  try {
    t._handoffSeat = 1; A.net.you = ev; S('cx-intro').onEnter();
    eq(t._handoffSeat, null, 'the chapter forgets an earlier hand-off');
    eq(A.mySeat(), 2, 'after the pass you play the 2nd seat'); eq(A.tutActorSeat(), 2); eq(A.tutReactorSeat(), 1, 'the seat that passed');
    const intro = S('cx-intro').text();
    assert(intro.indexOf('the 2nd seat (<b>Ann &lt;img src=x onerror=1&gt;</b>)') > 0 && intro.indexOf('the 1st seat (<b>You</b>)') > 0, 'both seats, escaped: ' + intro);
    assert(/the 1st seat \(<b>You<\/b>\)/.test(S('cx-handoff').text()) && /the 1st seat’s row \(You\)/.test(S('cx-handoff').gateHint()), S('cx-handoff').gateHint());
    S('cx-handoff').onEnter(); eq(t._handoffSeat, 2);
    A.net.you = 'You'; eq(A.mySeat(), 1, 'the hand-off: you react as the 1st seat');
    eq(A.tutReactorSeat(), 1); eq(A.tutActorSeat(), 2, 'the turn is still the 2nd seat’s');
    assert(/now playing as the 1st seat/.test(S('cx-signal').text()) && /^Still as the 1st seat/.test(S('cx-p1-play').text()), S('cx-p1-play').text());
    assert(/from both the 1st seat \(<b>You<\/b>\) and the 2nd seat/.test(S('cx-played').text()), S('cx-played').text());
    assert(/control went back to the 2nd seat \(<b>Ann &lt;img/.test(S('cx-outro').text()), 'the outro names where control went');
    eq(A.tutSeatLabel(null), 'the other seat');
    A.net.roster = [{ seat: 1, name: 'A' }, { seat: 2, name: 'B' }, { seat: 3, name: 'C' }]; t._handoffSeat = 1; eq(A.tutReactorSeat(), 3, 'three seats: the predecessor wraps');
  } finally { t._handoffSeat = prev; }
});
test('v2.6.186: the tutorial\'s own table starts without YOUR TURN! over its felt -- the cue sat on Structured I\'s zone tour and all of Structured II -- and only a step waiting for that start clears it', () => {
  const A = loadClient(CLIENT), t = A.tut, removed = [];
  A.__doc._ids.turnFx = { classList: { remove: c => removed.push(c), add(){}, toggle(){ return false; }, contains(){ return false; } } };
  const keep = { active: t.active, secId: t.secId, steps: t.steps, idx: t.idx, evName: t.evName };
  try {
    t.active = false; A.tutNotify('hotseat-started'); eq(removed.length, 0, 'no tutorial: the cue is the game\'s');
    t.active = true; t.secId = 'online-selfhost'; t.steps = [{ id: 'w', target: () => null, place: 'center', text: 'w', advance: { on: 'event', name: 'minion-action' } }, { id: 'n', target: () => null, place: 'center', text: 'n', advance: { on: 'manual' } }]; t.idx = 0; t.evName = 'minion-action';
    A.tutNotify('hotseat-started'); eq(removed.length, 0, 'a step waiting for something else: untouched');
    t.steps[0].advance = { on: 'event', name: 'hotseat-started' }; t.evName = 'hotseat-started';
    try { A.tutNotify('hotseat-started'); } catch (e) {}
    assert(removed.indexOf('show') >= 0, 'the start the step waits for clears the cue');
  } finally { try { A.tutEnd(); } catch (e) {} Object.assign(t, keep); delete A.__doc._ids.turnFx; }
});
test('v2.6.186: the bubble and End tutorial keep clear of what a step is about -- below the fanned attachment stack, right of the tray\'s counter, a pinned dock closed before the two buttons it covers, End tutorial below ⌂ Home in a seat visit', () => {
  const A = loadClient(CLIENT);
  const P = A.TUT_SECTIONS['classic-play'].steps, X = A.TUT_SECTIONS['classic-interact'].steps, I = A.TUT_SECTIONS['classic-intro'].steps;
  for (const id of ['cp-stack', 'cp-unstack']) { const s = P.find(q => q.id === id); eq(s.place, 'bottom', id); eq(s.avoidRect, A.tutStackRect, id + ' keeps clear of the stack'); }
  eq(X.find(q => q.id === 'cx-counter').place, 'right', 'the tray\'s cards line up from the left');
  for (const id of ['ci-help', 'ci-zoom']) eq(I.find(q => q.id === id).onEnter, A.tutDockAside, id + ' closes a pinned dock first');
  assert(/or the <b>pin<\/b> in its top-right corner/.test(I.find(q => q.id === 'ci-dock').text), 'the dock step names the visible pin too');
  const v = A.makeCard('Stacked One', 'crypt'); A.move(v, 'ready', { x: 120, y: 60, faceDown: false });
  v.el = { getBoundingClientRect: () => ({ left: 100, top: 200, right: 162, bottom: 287, width: 62, height: 87 }) };
  v.attached = [];
  const r0 = A.tutStackRect(); v.attached = ['x', 'y'];
  const r2 = A.tutStackRect();
  assert(r0 && r2, 'a rect for the face-up vampire');
  eq(r0.left, 100); eq(r0.bottom, 287, 'it starts at the vampire');
  assert(r0.top < 200 && r0.right > 162, 'grown up and right for the next card: ' + JSON.stringify(r0));
  assert(r2.top < r0.top && r2.right > r0.right, 'and for every card the stack holds: ' + JSON.stringify(r2));
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('body.invisit #tutEnd{ top:98px; }') > 0 && /#rvBack\{position:absolute; right:16px;/.test(html), 'in a visit End tutorial stands below ⌂ Home, which shares its top right');
});
test('v2.6.186: the hotseat points at the Table panel, where seats are switched (the PRIORITY bar is off, the Alt-view parked) -- and a dealt seat\'s deck line no longer sends the player to New deal', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf('Take whoever is acting from the <b>Table</b> panel (click their row)') > 0 && html.indexOf('Take priority from the <b>PRIORITY</b> bar') < 0, 'the offline dialog');
  assert(html.indexOf("Take a player&rsquo;s seat from the <b>Table</b> panel (click their row); their board and hand follow.") > 0 && html.indexOf('Use the <b>PRIORITY</b> bar') < 0, 'the hotseat\'s first log line');
  assert(html.indexOf("buildDeck(parseDeck(p.deckText), {dealt:true}); dealOpeningSync(seat);") > 0, 'startHotseat deals at once and says so');
  const deck = 'Crypt:\n12xAmavi\nLibrary:\n60xAshur Tablets';
  A.__htmlRec.start(); A.buildDeck(A.parseDeck(deck), { dealt: true }); let rec = A.__htmlRec.stop().filter(h => /Imported deck/.test(h)).join(' ');
  assert(/Imported deck/.test(rec) && !/New deal/.test(rec), 'dealt: ' + rec);
  A.__htmlRec.start(); A.buildDeck(A.parseDeck(deck)); rec = A.__htmlRec.stop().filter(h => /Imported deck/.test(h)).join(' ');
  assert(/Pick <b>New deal<\/b>/.test(rec), 'a deck loaded on its own still points at New deal: ' + rec);
});

/* ---------- v2.6.187: THE BOT RING (the owner, 24 Nov 2026: an efficient, modern bot control panel) ---------- */
function ringTable(A, extra){   // a hotseat: You, Viktor (a bot), Hanna (a bot) [, more]; a bleed can be aimed and the ring read
  const T = parityTable(A, [['You'], ['Viktor', true], ['Hanna', true]].concat(extra || []));
  A.net.turnSeat = 1; A.bleedIn = null; A.clearTable({});
  return T;
}
const RING_BLEED = "<b>Anneke</b> bleeds for 3. Target: <b>You</b>'s pool.";
const BOT_L12_REDUCE_BY = /^([^—]+?) reduces the bleed by (\d+)(?: \((?!now \d)([^()]+)\))?\.$/;   // the bot's L12.reduceBy, as PROTOCOL section 12 documents it (the canary checks the bot's own)
test('v2.6.187 THE BOT RING: ring 1 is Hold on / Yes / No / Block and reaction / Bleed / Pass / It resolves (Johan: Pass and It resolves two segments, the gavel It resolves); every quick phrase is ONE segment, said by its own SAY index; the blood drop holds Bleed, +Bleed, Reduce (each 1 / 2 / 3 / X) and Bounce; every icon is drawn, Tabler\'s MIT notice beside the paths', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8');
  eq(A.BRING_ROOT.join(','), 'hold,yes,no,act,bld,pass,res');
  const want = { hold: 'Hold on…', yes: 'Yes', no: 'No', pass: 'Pass', res: 'It resolves', blk: 'Block!', ablk: 'Any blocks?', nblk: 'No block', nrx: 'No reaction', arx: 'Any reaction?' };
  for (const [id, ph] of Object.entries(want)) eq(A.SAY[A.BRING[id].say], ph, id + ' says ' + ph);
  const said = Object.values(A.BRING).filter(n => n.say != null).map(n => n.say);
  eq(new Set(said).size, said.length, 'no phrase twice'); eq(said.length, A.SAY.length, 'and every quick phrase is in the ring (an index appended to SAY must get a segment)');
  eq(A.BRING.act.kids.join(','), 'blk,ablk,nblk,nrx,arx', 'Block and reaction: Block! (and who blocks), Any blocks?, No block, No reaction, Any reaction?');
  eq(A.BRING.bld.kids.join(','), 'bl,add,red,bnc', 'Johan: Bleed, +Bleed, Reduce and Bounce under the blood drop');
  for (const k of ['bl', 'add', 'red']) eq(A.botRingKids(k).join(','), ['1', '2', '3', 'X'].map(v => k + ':' + v).join(','), k + ': 1 / 2 / 3 / X');
  eq(A.BRING.res.ic.join(), 'gavel'); eq(A.BRING.bnc.label, 'Bounce', 'the owner chose "bounces", never "redirects" (Redirection is a card)');
  eq(A.BLEED_LINE.bounce('B', 'C'), 'B bounces the bleed to C.'); assert(!/redirect/i.test(html.slice(html.indexOf('const BRING={'), html.indexOf('const BRING_ROOT='))), 'no "redirect" in the ring');
  Object.values(A.BRING).forEach(n => (n.ic || []).forEach(ic => assert(A.BOT_ICON[ic] && A.BOT_ICON[ic].length, 'icon ' + ic)));
  ['robotFace', 'gear', 'play'].forEach(ic => assert(A.BOT_ICON[ic] && A.BOT_ICON[ic].length, 'the hub draws ' + ic));
  Object.values(A.BOT_ICON).forEach(ps => ps.forEach(d => assert(/^[MmLlHhVvCcSsQqTtAaZz0-9.,\s-]+$/.test(d), 'path data only: ' + d.slice(0, 40))));
  assert(html.indexOf('Copyright (c) 2020-2026 Paweł Kuna') > 0 && html.indexOf('Permission is hereby granted, free of charge') > 0, 'Tabler Icons are MIT: the notice travels with the paths');
});
test('v2.6.187 the ring\'s geometry: ring 1 is seven even segments; a fan is centred on its parent unless the window is in the way, then it slides along its ring the least it can -- for every place the hub may stand, in six window sizes (a phone included), every segment of every fan is inside the window; the two branches face the table', () => {
  const A = loadClient(CLIENT); const T = ringTable(A, [['Anna'], ['Bo', true]]);
  for (let i = 0; i < 6; i++){ const v = A.makeCard('Vamp ' + i, 'crypt'); A.move(v, 'ready', { x: 10 * i, y: 0, faceDown: false }); }   // six blockers: the widest fan
  A.net.turnSeat = 2; A.bleedInTrack('Viktor', RING_BLEED);
  eq(A.botRingKids('blk').length, 6, 'six blockers'); eq(A.botRingKids('bnc').join(), 't:Hanna,t:Anna,t:Bo', 'three to bounce to (not Viktor, whose minion acts, not me)');
  const L = A.botRingLayout(0, 1), r1 = L.filter(s => s.ring === 1);
  eq(r1.length, 7); r1.forEach((s, k) => approx(s.a, k * 360 / 7, 1e-9));
  for (const p of ['act', 'bld', 'blk', 'bl', 'add', 'red', 'bnc']){
    const par = L.find(s => s.id === p), kids = L.filter(s => s.grp === p);
    assert(kids.length > 0, p + ' has a fan'); approx(kids.reduce((t, s) => t + s.a, 0) / kids.length, par.a, 1e-9);
    eq(kids[0].ring, par.ring + 1, p + '\'s fan is one ring out');
  }
  const inside = (f, W, H) => { let o = -1e9; f.segs.forEach(s => { const r = A.BRING_R[s.ring][1]; for (let k = 0; k <= 12; k++){ const t = (s.a - s.w / 2 + s.w * k / 12) * Math.PI / 180, x = f.cx + r * Math.sin(t), y = f.cy - r * Math.cos(t); o = Math.max(o, -x, x - W, -y, y - H); } }); return o; };
  for (const [W, H] of [[1280, 800], [1024, 640], [1920, 1080], [800, 600], [600, 400], [390, 844]]){
    let worst = -1e9, at = null, slide = -1e9;
    for (let x = 0; x <= W; x += 40) for (let y = 0; y <= H; y += 40){
      const c = A.botHubClamp(x, y, W, H), f = A.botRingFit(c.x, c.y, W, H); f.cx = c.x; f.cy = c.y;
      const o = inside(f, W, H); if (o > worst){ worst = o; at = c; }
      if (W >= 1024) f.segs.forEach(s => { if (s.ring > 1){ const par = f.segs.find(q => q.id === s.grp), span = f.segs.filter(q => q.grp === s.grp).length * s.w; slide = Math.max(slide, Math.abs(s.sl) - (span / 2 + par.w / 2)); } });
    }
    assert(worst <= 0, W + 'x' + H + ': every segment inside the window -- ' + worst.toFixed(1) + ' px out at ' + JSON.stringify(at));
    assert(slide < 0, W + 'x' + H + ': and a slid fan still touches its parent (' + slide.toFixed(1) + ')');
  }
  const f = A.botRingFit(1170, 140, 1280, 800), act = f.segs.find(s => s.id === 'act'), bld = f.segs.find(s => s.id === 'bld');
  const toTable = (Math.atan2(640 - 1170, -(400 - 140)) * 180 / Math.PI + 360) % 360, mid = ((act.a + bld.a) / 2 + 360) % 360;
  assert(Math.abs(((mid - toTable + 540) % 360) - 180) <= 7.5, 'at the home corner the two branches straddle the way to the table: ' + mid.toFixed(1) + ' vs ' + toTable.toFixed(1));
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.187 the hub\'s place is each player\'s own: dragged anywhere, it keeps 90 px from every edge (Johan: the ring opens where it stands); saved as the distance from the nearest corner, so a resized window keeps it there; a broken save falls back to the home corner; Reset forgets it', () => {
  const A = loadClient(CLIENT);
  eq(A.BRING_EDGE, 90);
  [[0, 0], [5000, 5000], [-50, 400], [640, -10], [1280, 800]].forEach(([x, y]) => { const c = A.botHubClamp(x, y, 1280, 800); assert(c.x >= 90 && c.x <= 1190 && c.y >= 90 && c.y <= 710, 'clamped: ' + JSON.stringify(c)); });
  const tiny = A.botHubClamp(500, 500, 150, 150); eq(tiny.x, 90); eq(tiny.y, 90, 'a window narrower than two margins: the margin wins');
  eq(A.botHubSaved(), null, 'nobody moved it');
  const p = A.botHubSave({ x: 1080, y: 650 });   // the harness window is 1280 x 800
  eq(JSON.stringify(p), '{"h":"r","x":200,"v":"b","y":150}', 'bottom right, 200 and 150 px in');
  eq(JSON.stringify(A.botHubSaved()), JSON.stringify(p), 'read back');
  const w = A.botHubWanted(1920, 1080); eq(w.x, 1720); eq(w.y, 930, 'a bigger window: the same distance from the same corner');
  eq(JSON.stringify(A.botHubSave({ x: 300, y: 200 })), '{"h":"l","x":300,"v":"t","y":200}', 'top left');
  A.__ls.setItem('elysiumBotHub', '{"h":"x","x":1,"v":"t","y":2}'); eq(A.botHubSaved(), null, 'a corner it does not know');
  A.__ls.setItem('elysiumBotHub', 'not json'); eq(A.botHubSaved(), null); eq(A.botHubWanted(1280, 800).x, 1280 - A.BRING_HOME.x, 'a broken save: the home corner');
  A.botHubSave({ x: 300, y: 200 }); A.botHubReset(); eq(A.botHubSaved(), null, 'Reset (the box\'s link) forgets it');
});
test('v2.6.187 the ring lights what the table waits on, read from the bots\' own status() -- the rows the box shows: a block window opens Block and reaction on its own, a pool question lights Yes / No, a combat step No / Pass, a poll or a block verdict Pass / It resolves, a hold the hand; only for a human THIS screen answers for (online: you; offline: every human seat); a bleed aimed at me lights the drop, Reduce, Bounce and No reaction; my own announced bleed lights +Bleed and It resolves', () => {
  const A = loadClient(CLIENT);
  A.net.status = 'in'; A.net.room = 'R'; A.net.you = 'You'; A.localTable = false; A.net.spect = false; A.bleedIn = null;
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'B2', bot: true }, { seat: 3, name: 'Anna' }];
  const ctx = (step, wf) => A.botRingContext([{ key: 'B2', bot: {}, st: { name: 'B2', step, waitingFor: wf, canStep: true } }]);
  let c = ctx('resolve-ask', 'block decision (You)');
  ['act', 'blk', 'nblk', 'nrx'].forEach(k => assert(c.hl.has(k), 'a block window lights ' + k)); eq(c.path.join(), 'act', 'and opens its branch'); eq(c.wait, true, 'the hub glows');
  c = ctx('resolve-pq', 'pool question (You)'); assert(c.hl.has('yes') && c.hl.has('no') && !c.hl.has('act'), 'a pool question: Yes / No');
  c = ctx('resolve-phase', 'combat step maneuvers (You)'); assert(c.hl.has('no') && c.hl.has('pass'), 'a combat step: No / Pass');
  c = ctx('resolve-vote', 'votes (Anna, You)'); assert(c.hl.has('pass') && c.hl.has('res'), 'a poll: Pass / It resolves -- me among several');
  c = ctx('resolve-verdict', 'block verdict (You)'); assert(c.hl.has('pass') && c.hl.has('res') && !c.hl.has('act'), 'a block verdict: Pass / It resolves');
  c = ctx('resolve-ask', 'reactions (You thinking)'); eq(c.wait, true, 'a "thinking" suffix is still me');
  c = ctx('resolve-ask', 'block decision (Anna)'); eq(c.hl.size, 0, 'Anna answers on her own screen'); eq(c.wait, false);
  c = ctx('release-hold', 'held by Anna'); assert(c.hl.has('hold') && c.wait === false, 'a hold lights the hand for anyone');
  c = ctx(null, 'its turn'); eq(c.hl.size, 0, 'a bot on its own turn waits on nobody');
  A.localTable = true; A.net.status = 'off';
  c = ctx('resolve-ask', 'block decision (Anna)'); eq(c.wait, true, 'offline every human seat is at this screen: the hub glows'); eq(c.elsewhere, 'Anna', 'but the answer is Anna\'s seat\'s'); eq(c.hl.size, 0, 'so nothing is lit for the seat being played');
  A.net.turnSeat = 2; A.bleedInTrack('B2', RING_BLEED);
  c = A.botRingContext([]); ['bld', 'red', 'act', 'nrx', 'bnc'].forEach(k => assert(c.hl.has(k), 'a bleed aimed at me lights ' + k)); eq(c.wait, true);
  A.bleedIn = null; A.net.turnSeat = 1;
  const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); A.selectOnly(v);
  A.minionBleed(v, 2); c = A.botRingContext([]); ['bld', 'add', 'res'].forEach(k => assert(c.hl.has(k), 'my own bleed lights ' + k));
  eq(A.botRingAddMinion(), v, '+Bleed adds to the minion that bled');
  A.resolvePlayedActions(); eq(A.botRingAddMinion(), null, 'until the action resolves');
  A.localTable = false; A.net.roster = []; A.net.room = null; A.clearTable({});
});
test('v2.6.187 a grey segment says why, and pressing it does nothing but say so: Bleed wants a selected minion; +Bleed your own bleed in flight; Reduce and Bounce a bleed aimed at you (Bounce: someone to send it to); a spectator answers nothing', () => {
  const A = loadClient(CLIENT); const T = ringTable(A);
  let toasted = []; A.toast = m => toasted.push(String(m));
  eq(A.botRingWhy('bl'), 'Select the minion that bleeds first.'); eq(A.botRingWhy('bl:2'), 'Select the minion that bleeds first.', 'the numbers too');
  const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); A.selectOnly(v);
  eq(A.botRingWhy('bl'), ''); eq(A.botRingBleeder(), v);
  eq(A.botRingWhy('add'), 'Only while your own bleed is announced.');
  eq(A.botRingWhy('red'), 'Only while a bleed is aimed at you.'); eq(A.botRingWhy('bnc'), 'Only while a bleed is aimed at you.'); eq(A.botRingWhy('t:Hanna'), 'Only while a bleed is aimed at you.');
  T.clear(); A.botRingDo('red:2'); eq(T.got[2].length + T.got[3].length, 0, 'a grey Reduce sends nothing'); eq(toasted.pop(), 'Only while a bleed is aimed at you.', 'it says why');
  A.net.turnSeat = 2; A.bleedInTrack('Viktor', RING_BLEED);
  eq(A.botRingWhy('red'), ''); eq(A.botRingWhy('bnc'), ''); eq(A.botRingBounceTargets().join(), 'Hanna', 'never back to Viktor, whose minion acts');
  A.net.roster = A.net.roster.map(p => p.name === 'Hanna' ? Object.assign({}, p, { out: true }) : p);
  eq(A.botRingWhy('bnc'), 'There is no one else to bounce it to.', 'Hanna is out: nobody left');
  A.net.spect = true; eq(A.botRingWhy('yes'), 'Spectators cannot answer the bots.'); A.net.spect = false;
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.187 the bleed in flight, read from the frozen lines any seat writes (PROTOCOL section 12): the announce (a Target: suffix, else the actor\'s prey), +X, the TARGET\'s own reductions (by N, or now N), Spying Mission\'s null, a bounce (the same minion re-announced at a new target stays its actor\'s), and its ends -- the bleed goes through, a block that succeeds, It resolves (mine or theirs), the next turn', () => {
  const A = loadClient(CLIENT); const T = ringTable(A);
  A.net.turnSeat = 2;
  A.bleedInTrack('Viktor', RING_BLEED);
  eq(JSON.stringify(A.bleedIn), '{"actor":"Viktor","vamp":"Anneke","n":3,"target":"You","turn":2}');
  eq(A.bleedOnLocal(), A.bleedIn, 'aimed at a human this screen answers for');
  A.bleedInTrack('Viktor', '<b>Anneke</b> adds +2 bleed (= 5).'); eq(A.bleedIn.n, 5, '+X: the total the line names');
  A.bleedInTrack('Hanna', '<b>Hanna</b> reduces the bleed by 2.'); eq(A.bleedIn.n, 5, 'only the target reduces the bleed aimed at it');
  A.bleedInTrack('You', '<b>You</b> reduces the bleed by 2.'); eq(A.bleedIn.n, 3);
  A.bleedInTrack('You', '<b>Lisa</b> plays <b>Telepathic Misdirection</b> — reduces the bleed by 1 (now 2).'); eq(A.bleedIn.n, 2, 'the bot-style line names the total');
  A.bleedInTrack('You', '<b>You</b> bounces the bleed to <b>Hanna</b>.'); eq(A.bleedIn.target, 'You', 'the line for the humans moves nothing');
  A.bleedInTrack('You', "<b>Anneke</b> bleeds for 2. Target: <b>Hanna</b>'s pool.");
  eq(A.bleedIn.actor, 'Viktor', 'the re-announce comes from me, but the bleed is still Viktor\'s'); eq(A.bleedIn.target, 'Hanna'); eq(A.bleedOnLocal(), null, 'a bot\'s to answer now');
  A.bleedInTrack('Hanna', '<b>Lenny</b> bleeds for 1.'); eq(A.bleedIn.actor, 'Hanna', 'another minion: a new bleed'); eq(A.bleedIn.target, 'You', 'no suffix: Hanna\'s prey, the next live seat');
  A.bleedInTrack('Hanna', 'The bleed goes through: You, -1 pool (adjust yours).'); eq(A.bleedIn, null, 'it went through');
  A.bleedInTrack('Viktor', RING_BLEED); A.bleedInTrack('Hanna', 'Block: Stealth 0 vs Intercept 1 — block fails.'); assert(A.bleedIn, 'a failed block leaves it');
  A.bleedInTrack('You', 'Block: Stealth 0 vs Intercept 1 — block succeeds.'); eq(A.bleedIn, null, 'a block that succeeds ends it');
  A.bleedInTrack('Viktor', RING_BLEED); A.bleedInTrack('Viktor', '<b>Viktor</b> plays Spying Mission [OBF] — the bleed is unsuccessful and burns no pool.'); eq(A.bleedIn.n, 0, 'Spying Mission: 0');
  A.saySend(A.SAY.indexOf('It resolves')); eq(A.bleedIn, null, 'my It resolves ends it');
  A.bleedInTrack('Viktor', RING_BLEED); A.MP_HANDLERS.say({ t: 'say', who: 'Viktor', seat: 2, i: A.SAY.indexOf('It resolves') }); eq(A.bleedIn, null, 'theirs too');
  A.MP_HANDLERS.log({ t: 'log', who: 'Viktor', html: RING_BLEED }); eq(A.bleedIn && A.bleedIn.target, 'You', 'the log relay feeds it (online and the bridge)');
  A.net.turnSeat = 3; eq(A.bleedOnLocal(), null, 'a bleed never outlives its turn'); eq(A.bleedIn, null);
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.187 every leaf takes the path its quick phrase or its menu row takes, and the bots read the same wire: a phrase by its SAY index to every bot seat; a blocker writes "NAME blocks." and THEN says Block!; Bleed 2 with the selected minion, +1 on top; Reduce with no minion selected names the bled Methuselah; Bounce writes the line for the humans, the re-announce the bots retarget on, then Pass; Hold on, then Release (the badge\'s own click)', () => {
  const A = loadClient(CLIENT); const T = ringTable(A); const L = captureLog(A); A.toast = () => {};
  const says = k => T.got[k].filter(m => m.t === 'say').map(m => A.SAY[m.i]);
  const lines = k => T.got[k].filter(m => m.t === 'log').map(m => String(m.html).replace(/<[^>]*>/g, ''));
  for (const id of ['yes', 'no', 'pass', 'res', 'ablk', 'nblk', 'nrx', 'arx']){ T.clear(); A.botRingDo(id); eq(says(2).join(), A.SAY[A.BRING[id].say], id); eq(says(3).join(), A.SAY[A.BRING[id].say], id + ', to every bot'); }
  T.clear(); A.botRingDo('hold'); eq(says(2).join(), 'Hold on…'); assert(A.hotHoldBy.has('You'), 'the hold badge holds'); eq(A.botRingNode('hold').label, 'Release', 'the hand becomes Release');
  T.clear(); A.botRingDo('hold'); eq(A.hotHoldBy.size, 0, 'Release: the hold badge\'s own click'); eq(says(2).join(), 'It resolves', 'It resolves under the holder\'s name, as the badge sends it');
  const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false });
  eq(A.botRingKids('blk').join(), 'm:' + v.id, 'my ready minion is a blocker');
  T.clear(); A.botRingDo('m:' + v.id);
  eq(lines(2).join('|'), 'Lisa blocks.'); eq(says(2).join(), 'Block!');
  const order = T.got[2].map(m => m.t === 'say' ? 'say' : m.t === 'log' ? 'log' : null).filter(Boolean); eq(order.join(), 'log,say', 'the line before the phrase: the bot reads who blocks, then hears Block!');
  A.clearTable({}); const w = A.makeCard('Lisa', 'crypt'); A.move(w, 'ready', { x: 100, y: 60, faceDown: false }); A.selectOnly(w);
  T.clear(); A.botRingDo('bl:2'); eq(lines(2).join('|'), 'Lisa bleeds for 2.', 'the Bleed menu\'s line');
  T.clear(); A.botRingDo('add:1'); eq(lines(2).join('|'), 'Lisa adds +1 bleed (= 3).', 'the +X menu\'s line');
  A.resolvePlayedActions(); A.clearSel();
  A.net.turnSeat = 2; A.bleedInTrack('Viktor', RING_BLEED);
  T.clear(); A.botRingDo('red:2'); eq(lines(2).join('|'), 'You reduces the bleed by 2.', 'no minion selected: the line names the bled Methuselah'); eq(A.bleedIn.n, 1, 'and my own line moved my tracker');
  assert(lines(2)[0].match(BOT_L12_REDUCE_BY), 'the bots\' L12.reduceBy shape');
  T.clear(); A.botRingDo('t:Hanna');
  eq(lines(2).join('|'), "You bounces the bleed to Hanna.|Anneke bleeds for 1. Target: Hanna's pool.", 'the line for the humans, then the re-announce (the bots\' own bounce shape)');
  eq(says(2).join(), 'Pass', 'then Pass, as a bot\'s own bounce says it'); eq(JSON.stringify(lines(3)), JSON.stringify(lines(2)), 'every bot hears the same');
  eq(A.bleedIn.target, 'Hanna'); eq(A.bleedIn.actor, 'Viktor');
  L.restore(); A.localTable = false; T.HB.reset([]);
});
testA('v2.6.187 the X segments ask as the menus ask (one prompt each: Bleed X, Add bleed, Reduce bleed) and Cancel sends nothing; the card menu\'s Bleed 2 and the ring\'s Bleed 2 write the same line', async () => {
  const A = loadClient(CLIENT); const T = ringTable(A); const L = captureLog(A); A.toast = () => {};
  const lines = k => T.got[k].filter(m => m.t === 'log').map(m => String(m.html).replace(/<[^>]*>/g, ''));
  const asked = []; let answer = '5'; A.uiDialog = o => { asked.push(o.title); return Promise.resolve(answer); };
  const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); A.selectOnly(v);
  T.clear(); eq(await A.botRingDo('bl:X'), true); eq(lines(2).join(), 'Lisa bleeds for 5.'); eq(asked.pop(), 'Bleed X');
  answer = '2'; T.clear(); eq(await A.botRingDo('add:X'), true); eq(lines(2).join(), 'Lisa adds +2 bleed (= 7).'); eq(asked.pop(), 'Add bleed');
  answer = null; T.clear(); eq(await A.botRingDo('add:X'), false, 'Cancel'); eq(T.got[2].length, 0, 'sends nothing'); eq(A._avrLastBleed, 7, 'and adds nothing');
  A.resolvePlayedActions(); A.clearSel();
  A.net.turnSeat = 2; A.bleedInTrack('Viktor', RING_BLEED);
  answer = '3'; T.clear(); eq(await A.botRingDo('red:X'), true); eq(lines(2).join(), 'You reduces the bleed by 3.'); eq(asked.pop(), 'Reduce bleed'); eq(A.bleedIn.n, 0);
  A.bleedIn = null; A.net.turnSeat = 1; A.selectOnly(v);
  let shown = null; A.showMenu = items => { shown = items; };
  A.cardMenu(v, 0, 0); T.clear(); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub.find(x => x && x.label === 'Bleed 2').fn();
  const viaMenu = lines(2).join(); A.resolvePlayedActions(); v.locked = false;
  T.clear(); A.botRingDo('bl:2'); eq(lines(2).join(), viaMenu, 'one path: ' + viaMenu);
  L.restore(); A.localTable = false; T.HB.reset([]);
});
test('v2.6.187 the hub, the ring and the box are chrome: never dragged with the table, drawn above a pan, and spoken to by name (aria) -- the segment\'s label is escaped once; the old blue panel\'s gear and its separate open flag are gone', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(/#holdBadge,#hotBotBtn,#botRing,#botBox,#ohStrip'/.test(html), 'BOARD_CHROME names them: a press there is not a table press');
  const build = html.slice(html.indexOf('function botRingBuild(){'), html.indexOf('function botRingSeg('));
  assert(/role="menuitem" aria-label="'\+aria\+'"/.test(build) && /const aria=esc\(n\.label/.test(build), 'the label is escaped once, into the attribute');
  assert(/aria-disabled="true"/.test(build), 'a grey segment says so to a screen reader');
  assert(html.indexOf("el.setAttribute('aria-haspopup','menu')") > 0 && html.indexOf("aria-label','Bots: quick answers and settings'") > 0, 'the hub names itself');
  eq(html.indexOf('botCfgGear'), -1, 'the gear left the panel: it is the hub\'s face now');
  assert(html.indexOf("localStorage.getItem('elysiumBotBoxOpen')==='1'") > 0 && html.indexOf("'elysiumBotPanelOpen'") < 0, 'the box keeps its open state under a key of its own: a player who kept the old panel open does not meet an open box');
  assert(!/let _botCfgOpen|_botCfgOpen=|\(_botCfgOpen|_botCfgOpen\)/.test(html) && /\n  h\+=botCfgHtml\(rows\);/.test(html.slice(html.indexOf('function botPanelRender(){'), html.indexOf('function botBoxMount(){'))), 'and the settings have no open flag of their own -- they are always in the box');
  const css = html.slice(0, html.indexOf('<script'));
  assert(/#botRing \.brG\.on\.live \.brS\{ pointer-events:auto;/.test(css) && !/#botRing \.brG\.on \.brS\{ pointer-events:auto/.test(css), 'a ring takes the pointer once it has GROWN: at scale .72 a growing ring 3 lies over ring 2, and a tap on Reduce reduced by 3 (found in Chromium, touch and a fast mouse)');
  const show = html.slice(html.indexOf('function botRingShow(){'), html.indexOf('function botRingDyn('));
  assert(/g\._liveT=setTimeout\(\(\)=>\{ if\(g\.classList\.contains\('on'\)\) g\.classList\.add\('live'\); \}, 170\)/.test(show), 'live 170 ms after it opens (the growth is .15 s)');
  assert(/addEventListener\('pointerenter', e=>\{ if\(e\.pointerType!=='touch'\) botRingHover\(id\); \}\)/.test(build), 'a touch has no hover: its tap opens a parent');
  eq(typeof A.botRingKey, 'function');
  const keys = html.slice(html.indexOf('function botRingKey(e){'), html.indexOf('function botRingKeyList('));
  assert(/'Enter',' ','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Escape','Backspace'\]\.indexOf\(k\)>=0\) e\.stopPropagation\(\)/.test(keys), 'the hub\'s keys are the hub\'s: the global keymap took Enter to the chat line (found in Chromium)');
});
test('v2.6.187 the ring follows the table while it is open: the lights at 4 Hz, and a fan whose members change -- a bleed arrives, so there is someone to bounce to -- is drawn again at once (it was built only when the ring opened); an unchanged table draws nothing again (a rebuild under the pointer loses the click, v2.6.108)', () => {
  const A = loadClient(CLIENT); const T = ringTable(A);
  const ring = fakeEl(), svg = fakeEl(); ring.q.svg = svg; ring.q['#botRingLbl'] = fakeEl(); A.__doc._ids.botRing = ring;
  try {
    const f = A.botRingFit(1170, 140, 1280, 800);
    Object.assign(A.bring, { open: true, path: [], at: { x: 1170, y: 140 }, rot: f.rot, sgn: f.sgn, segs: f.segs, ctx: A.botRingContext([]), dyn: A.botRingDyn() });
    eq(A.bring.segs.filter(s => s.grp === 'bnc').length, 0, 'no bleed: nobody to bounce to');
    svg.innerHTML = 'as built'; A.botRingSync([]); eq(svg.innerHTML, 'as built', 'nothing changed: nothing drawn again');
    A.net.turnSeat = 2; A.bleedInTrack('Viktor', RING_BLEED);
    A.botRingSync([]);
    eq(A.bring.segs.filter(s => s.grp === 'bnc').map(s => s.id).join(), 't:Hanna', 'the bleed arrived: the Bounce fan holds Hanna');
    assert(/data-id="t:Hanna"/.test(svg.innerHTML) && /data-id="red:2"/.test(svg.innerHTML), 'and the ring was drawn again');
    assert(A.bring.ctx.hl.has('bnc') && A.bring.ctx.hl.has('red'), 'lit');
    svg.innerHTML = 'as built'; A.botRingSync([]); eq(svg.innerHTML, 'as built', 'the next tick: nothing drawn again');
  } finally { A.botRingClose(); delete A.__doc._ids.botRing; A.localTable = false; T.HB.reset([]); }
});
test('v2.6.187 a hotseat with several humans: the ring answers from the seat the bot asked -- a bot reads a decline only from the seat it asked and a Reduce only from the seat it bleeds, so for another human the hub glows, lights nothing, says whose seat to take, and Reduce and Bounce are grey with the reason (a press sends nothing); from that seat they work, and the line goes out in that name', () => {
  const A = loadClient(CLIENT); const T = parityTable(A, [['You'], ['Viktor', true], ['Anna']]); A.toast = () => {};
  A.bleedIn = null; A.clearTable({});
  const row = (step, wf) => [{ key: 'Viktor', bot: {}, st: { name: 'Viktor', step, waitingFor: wf, canStep: true } }];
  eq(A.botRingAnswersAs(), 'You', 'the seat being played');
  let c = A.botRingContext(row('resolve-ask', 'block? (Anna)'));
  eq(c.wait, true, 'the device must act: the hub glows'); eq(c.elsewhere, 'Anna'); eq(c.hl.size, 0, 'nothing lit for You');
  c = A.botRingContext(row('resolve-ask', 'block? (You)')); eq(c.elsewhere, null); assert(c.hl.has('nblk'), 'my own question lights as before');
  A.net.turnSeat = 2; A.bleedInTrack('Viktor', "<b>Anneke</b> bleeds for 3. Target: <b>Anna</b>'s pool.");
  eq(A.bleedOnLocal() && A.bleedOnLocal().target, 'Anna', 'a bleed at Anna is at this device');
  c = A.botRingContext([]); eq(c.wait, true); eq(c.elsewhere, 'Anna'); assert(!c.hl.has('red') && !c.hl.has('bnc'), 'Reduce and Bounce are not lit for You');
  const why = 'The bleed is aimed at Anna. Take Anna\u2019s seat in the Table panel to answer.';
  for (const id of ['red', 'red:2', 'bnc', 't:You']) eq(A.botRingWhy(id), why, id + ' says whose seat answers');
  let toasted = []; A.toast = m => toasted.push(String(m));
  T.clear(); A.botRingDo('red:2'); eq(T.got[2].length, 0, 'a grey Reduce sends nothing (the bot would ignore it from this seat)'); eq(toasted.pop(), why);
  const { hub, done } = fakeHubBox(A);
  A.botHubPaint(hub, A.botHubState([])); eq(hub.title, 'Anna is asked. Take Anna\u2019s seat in the Table panel to answer.', 'the hub\'s tooltip says it'); eq(A.botHubState([]).elsewhere, 'Anna');
  done();
  A.net.you = 'Anna';                                                                   // what setActivePlayer does to the screen's name (the Table panel's row)
  eq(A.botRingWhy('red'), '', 'from Anna\'s seat Reduce works'); eq(A.botRingWhy('bnc'), '', 'and Bounce');
  c = A.botRingContext([]); eq(c.elsewhere, null); assert(c.hl.has('red'), 'lit');
  T.clear(); A.botRingDo('red:2');
  const m = T.got[2].find(x => x.t === 'log'); assert(m, 'the line went out'); eq(m.who, 'Anna', 'in Anna\'s name: the bot reads it (L12.reduceBy from the seat it bleeds)'); eq(String(m.html).replace(/<[^>]*>/g, ''), 'Anna reduces the bleed by 2.');
  A.localTable = false; T.HB.reset([]);
});
test('v2.6.187 the tab in the background: while the table waits on this screen (a bot asks a human here, or a bleed is aimed at one) the title starts with a dot, once; it goes when the wait ends, when the tab comes back, and with the hub', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8'); const HB = A.hotBridge;
  const base = 'Elysium: a digital VTES table'; A.__doc.title = base;
  A.botTitleMark(true); eq(A.__doc.title, A.BOT_TITLE_MARK + base); A.botTitleMark(true); eq(A.__doc.title, A.BOT_TITLE_MARK + base, 'never two dots');
  A.botTitleMark(false); eq(A.__doc.title, base); A.botTitleMark(false); eq(A.__doc.title, base, 'nothing to take away');
  const { done } = fakeHubBox(A);
  A.localTable = true; HB.reset([{ name: 'Lisa' }, { name: 'B2', bot: true }]); HB.seats[2] = { cb: { msg(){} }, name: 'B2' }; HB.botcfgIn('', A.BOTCFG0);
  A.net.roster = [{ seat: 1, name: 'Lisa' }, { seat: 2, name: 'B2', bot: true }]; A.net.you = 'Lisa';
  let wf = 'block? (Lisa)';
  A.hotBots[2] = { status: () => ({ name: 'B2', state: 'asking', waitingFor: wf, until: null, step: 'resolve-ask', canStep: true }), step: () => ({}), _handlers: { botcfg(){} } };
  try {
    A.__doc.hidden = false; A.botPanelRender(); eq(A.__doc.title, base, 'in front: no dot (the hub glows)');
    A.__doc.hidden = true; A.botPanelRender(); eq(A.__doc.title, A.BOT_TITLE_MARK + base, 'in the background: the dot');
    wf = 'block? (Ann)'; A.botPanelRender(); eq(A.__doc.title, base, 'the wait moved on: the dot goes');
    wf = 'block? (Lisa)'; A.botPanelRender(); eq(A.__doc.title, A.BOT_TITLE_MARK + base);
    delete A.hotBots[2]; HB.reset([]); A.net.roster = []; A.hotBotBtnShow(false); eq(A.__doc.title, base, 'the hub goes: so does the dot');
  } finally { delete A.hotBots[2]; A.localTable = false; HB.reset([]); A.__doc.hidden = false; delete A.__doc.title; done(); }
  assert(/document\.addEventListener\('visibilitychange', \(\)=>\{ if\(!document\.hidden\) botTitleMark\(false\); \}\);/.test(html), 'back in the tab: the dot goes at once (a background tab runs the loop slower)');
});
testB('v2.6.187 LIVE: the ring\'s Bounce, read by REAL bots through the bridge -- the acting bot follows its bleed to the new target (its own minion re-announced with a Target: suffix, bot steg 2) and the new target arms the bleed from the acting bot\'s Methuselah (the owner from the published boards, bot v1.4.3), at the amount the client tracked', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const T = ringTable(A); A.toast = () => {};
  const mk = (seat, name) => { const u = new BOT.Bot({ server: 'ws://127.0.0.1:1', room: 'x', pass: 'x', name, persona: 'expert', deckName: 'malkavian', paceMs: 0, askSecs: 30, log: () => {} });
    u.seat = seat; u.started = true; u.send = () => {}; u.push = () => {}; u.chat = () => {};
    u.players = [{ seat: 1, name: 'You' }, { seat: 2, name: 'Viktor', bot: true }, { seat: 3, name: 'Hanna', bot: true }];
    T.HB.seats[seat].cb.msg = j => { const m = JSON.parse(j); T.raw[seat].push(m); u._dispatch(m); };
    return u; };
  const vb = mk(2, 'Viktor'), hb = mk(3, 'Hanna');
  try {
    vb._actingVamp = { v: { name: 'Anneke' }, name: 'Anneke', n: 3, target: 1, kind: 'bleed' };
    hb.table = { 2: { pub: { cards: [{ id: 'c1', name: 'Anneke', kind: 'crypt', zone: 'ready', faceDown: false }] } } };
    A.net.turnSeat = 2; T.from(2, { t: 'log', html: RING_BLEED }); T.HB.flush();
    eq(A.bleedOnLocal() && A.bleedOnLocal().actor, 'Viktor', 'the client read Viktor\'s bleed off the bridge');
    eq(hb.pending, null, 'Hanna is not the target yet');
    A.botRingDo('t:Hanna'); T.HB.flush();
    eq(vb._actingVamp.target, 3, 'Viktor\'s bleed now aims at Hanna\'s seat'); eq(vb._actingVamp.bounced, true, 'and it knows it was bounced');
    assert(hb.pending, 'Hanna armed the bleed aimed at her');
    eq(hb.pending.actingVampName, 'Anneke'); eq(hb.pending.who, 'Viktor', 'from Viktor, who controls Anneke -- not from me, who sent the line'); eq(hb.pending.amount, 3);
  } finally { for (const u of [vb, hb]){ try { u.out = true; if (u.pending) u._clearPending && u._clearPending('test end'); } catch (_e){} } A.localTable = false; T.HB.reset([]); }
});

/* ---------- v2.6.188: THE RING AT THE POINTER (Johan, 24 Nov: a long right-click opens the bot ring; rebindable in Settings) ---------- */
function holdEv(over){   // a mouse event at the table that records what the engine does with it
  return Object.assign({ button: 2, buttons: 2, pointerType: 'mouse', pointerId: 7, clientX: 600, clientY: 400, isTrusted: true, prevented: 0, stopped: 0,
    preventDefault(){ this.prevented++; }, stopImmediatePropagation(){ this.stopped++; } }, over || {});
}
function holdTarget(also){   // an element inside #tableArea; also: one more selector it sits in (a text field, a menu...)
  return { isConnected: true, sent: [], dispatchEvent(e){ this.sent.push({ type: e.type, x: e.clientX, y: e.clientY }); return true; },
    closest(q){ if (q === '#tableArea') return {}; if (also && q.split(',').map(x => x.trim()).includes(also)) return {}; return null; } };
}
const onSeg = id => ({ closest: q => q === '#botRing .brS' ? { getAttribute: () => id } : null });   // a release over a segment of the ring
function holdTable(A){   // a hotseat with bots this tab runs, and a ring element the engine can draw into
  const T = ringTable(A); A.toast = () => {};
  A.hotBots[2] = { status: () => ({ name: 'Viktor', state: 'idle' }), step: () => ({}), _handlers: {} };
  const ring = fakeEl(), svg = fakeEl(); ring.q.svg = svg; ring.q['#botRingLbl'] = fakeEl(); A.__doc._ids.botRing = ring;
  return { T, svg, done(){ try { A.botRingClose(); A.rholdReset(); } catch (_e){} delete A.hotBots[2]; delete A.__doc._ids.botRing; A.localTable = false; T.HB.reset([]); } };
}
test('v2.6.188 THE RING AT THE POINTER, macOS and Linux (the contextmenu comes at the PRESS): a short right-click is held back and handed to its menu at the release, at the press point; a 450 ms hold opens the ring where the pointer is, 90 px from the edges, its centre the gear, and the menu never comes', () => {
  const A = loadClient(CLIENT); const H = holdTable(A);
  try {
    eq(A.RHOLD_MS, 450, 'the touch engine\'s long-press'); eq(A.botBtnWanted(), true, 'a table with bots');
    let tg = holdTarget(); A.rholdDown(holdEv({ target: tg }));
    let cm = holdEv({ target: tg }); A.rholdCM(cm); eq(cm.prevented, 1, 'the press\'s contextmenu is held back'); eq(cm.stopped, 1, 'before any menu handler sees it');
    A.rholdUp(holdEv({ target: tg, buttons: 0 }));
    eq(JSON.stringify(tg.sent), JSON.stringify([{ type: 'contextmenu', x: 600, y: 400 }]), 'the release hands it to its menu, at the press point'); eq(A.bring.open, false, 'no ring');
    const ours = holdEv({ isTrusted: false, target: tg }); A.rholdCM(ours); eq(ours.prevented, 0, 'that dispatch passes (and the touch engine\'s)');
    tg = holdTarget(); A.rholdDown(holdEv({ target: tg, clientX: 30, clientY: 20 }));
    cm = holdEv({ target: tg, clientX: 30, clientY: 20 }); A.rholdCM(cm);
    A.rholdFire();
    eq(A.bring.open, true, 'the hold opens the ring'); eq(A.bring.free, true, 'at the pointer, not at the hub');
    eq(JSON.stringify(A.bring.at), JSON.stringify({ x: 90, y: 90 }), '90 px from the edges, as the hub');
    assert(/class="brC"/.test(H.svg.innerHTML) && /aria-label="Bot settings"/.test(H.svg.innerHTML), 'its centre is the gear');
    A.rholdUp(holdEv({ target: tg, buttons: 0, clientX: 30, clientY: 20 }));
    eq(tg.sent.length, 0, 'its menu never comes'); eq(A.rhold.swallowUntil, 0, 'nothing left to swallow: its contextmenu came at the press');
    const next = holdEv({ target: tg }); A.rholdCM(next); eq(next.prevented, 0, 'the next right-click is its own');
    eq(A.bring.open, true, 'released off a segment: the ring stays for a click');
  } finally { H.done(); }
});
test('v2.6.188 the same on Windows (the contextmenu comes at the RELEASE): a short right-click passes untouched; after a hold the release\'s contextmenu is swallowed, once; a hold released on a segment picks it (a pie menu\'s flick), on a branch opens it', () => {
  const A = loadClient(CLIENT); const H = holdTable(A), T = H.T;
  try {
    const tg = holdTarget();
    A.rholdDown(holdEv({ target: tg })); A.rholdUp(holdEv({ target: tg, buttons: 0 }));
    let cm = holdEv({ target: tg }); A.rholdCM(cm); eq(cm.prevented, 0, 'a short right-click: its own contextmenu, untouched'); eq(tg.sent.length, 0, 'nothing dispatched');
    A.rholdDown(holdEv({ target: tg })); A.rholdFire(); eq(A.bring.open, true);
    A.rholdUp(holdEv({ target: tg, buttons: 0 })); assert(A.rhold.swallowUntil > Date.now(), 'its contextmenu is still to come');
    cm = holdEv({ target: tg }); A.rholdCM(cm); eq(cm.prevented + cm.stopped, 2, 'swallowed');
    const cm2 = holdEv({ target: tg }); A.rholdCM(cm2); eq(cm2.prevented, 0, 'once');
    A.botRingClose();
    T.clear(); A.rholdDown(holdEv({ target: tg })); A.rholdFire();
    A.rholdUp(holdEv({ buttons: 0, target: onSeg('yes') }));
    eq(A.bring.open, false, 'the pick closes the ring'); eq(T.got[2].filter(m => m.t === 'say').map(m => A.SAY[m.i]).join(), 'Yes', 'and says Yes to every bot');
    A.rholdDown(holdEv({ target: tg })); A.rholdFire();
    A.rholdUp(holdEv({ buttons: 0, target: onSeg('act') }));
    eq(A.bring.open, true, 'released on a branch: it opens'); eq(A.bring.path.join(), 'act');
  } finally { H.done(); }
});
test('v2.6.188 the hold is the table\'s, at a table with bots, for a mouse, and Settings switches it off: nothing without bots, when off, with the left button, a touch or a pen, in a text field, a menu, a dialog or outside the table (the side panel, the chat); a press that moves is no hold (its release opens the menu); a button let go outside the window ends it', () => {
  const A = loadClient(CLIENT); const T = ringTable(A);
  try {
    const tg = holdTarget();
    eq(A.rholdArmable(holdEv({ target: tg })), false, 'no bots this tab runs');
    A.hotBots[2] = { status: () => ({ name: 'Viktor', state: 'idle' }), step: () => ({}), _handlers: {} };
    eq(A.rholdArmable(holdEv({ target: tg })), true, 'a table with bots');
    eq(A.rholdArmable(holdEv({ target: tg, button: 0 })), false, 'the left button');
    for (const pt of ['touch', 'pen']) eq(A.rholdArmable(holdEv({ target: tg, pointerType: pt })), false, pt + ': the touch long-press stays the menu');
    for (const sel of ['input', 'textarea', '[contenteditable]', '#menu', '#submenu', '#ctStepper']) eq(A.rholdArmable(holdEv({ target: holdTarget(sel) })), false, sel);
    eq(A.rholdArmable(holdEv({ target: { closest: () => null } })), false, 'outside the table');
    A.conv.botRingHold = 'off'; eq(A.rholdArmable(holdEv({ target: tg })), false, 'Settings: Off'); A.conv.botRingHold = 'right';
    A.rholdDown(holdEv({ target: tg })); const cm = holdEv({ target: tg }); A.rholdCM(cm);
    A.rholdMove(holdEv({ clientX: 620, clientY: 400 })); eq(A.rhold.t, 0, 'moved 20 px: no hold');
    A.rholdFire(); eq(A.bring.open, false, 'even when its timer fires');
    A.rholdUp(holdEv({ target: tg, buttons: 0 })); eq(tg.sent.length, 1, 'its release opens the menu');
    const tg2 = holdTarget(); A.rholdDown(holdEv({ target: tg2 })); A.rholdCM(holdEv({ target: tg2 }));
    A.rholdMove(holdEv({ buttons: 0 })); eq(A.rhold.down, null, 'a move with the button up ends it'); eq(tg2.sent.length, 1, 'and hands on the menu it held back');
    const off = holdEv({ target: tg }); A.conv.botRingHold = 'off'; A.rholdDown(holdEv({ target: tg })); A.rholdCM(off); eq(off.prevented, 0, 'Off: the contextmenu is never touched'); A.conv.botRingHold = 'right';
  } finally { A.rholdReset(); delete A.hotBots[2]; A.localTable = false; T.HB.reset([]); }
});
test('v2.6.188 Settings: Bot ring at the pointer -- Hold the right mouse button (the default) or Off; stored, read back and imported; part of the profile (Reset restores it)', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8');
  eq(A.CONV_DEFAULTS.botRingHold, 'right'); assert(A.SETTINGS_CONV_KEYS.includes('botRingHold'), 'in the profile');
  assert(/<select id="convBotRingHold"><option value="right">Hold the right mouse button<\/option><option value="off">Off<\/option><\/select>/.test(html), 'the row');
  assert(html.indexOf("$('#convBotRingHold')?.addEventListener('change',e=>{ conv.botRingHold=(e.target.value==='off')?'off':'right'; saveConv(); });") > 0, 'a change is saved');
  assert(html.indexOf("if(s.botRingHold==='right'||s.botRingHold==='off') conv.botRingHold=s.botRingHold;") > 0 && html.indexOf("if(c.botRingHold==='right'||c.botRingHold==='off') conv.botRingHold=c.botRingHold;") > 0, 'read back at start, and from an imported settings file');
  assert(html.indexOf("{ const _rh=$('#convBotRingHold'); if(_rh) _rh.value=conv.botRingHold; }") > 0, 'the dialog shows the stored choice');
  A.conv.botRingHold = 'off'; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['conv.botRingHold']), 'Off is a deviation Reset undoes'); A.conv.botRingHold = 'right';
});
test('v2.6.188 the key: "Bot ring at the pointer" is in the key list, unbound -- a trackpad player binds one; it opens the ring where the mouse last was, and the key again shuts it; it is left to the browser at a table without bots', () => {
  const A = loadClient(CLIENT); const H = holdTable(A);
  try {
    const a = A.ACTIONS.find(x => x.id === 'botRing'); assert(a, 'in the list');
    eq(a.def, ''); eq(a.grp, 'adv'); eq(a.nav, true, 'not an undo point'); eq(A.keyBinds.botRing, '', 'unbound');
    eq(a.when(), true);
    A.keyBinds.botRing = 'Q'; A.rebuildKeymap();
    A.botPtrNote({ pointerType: 'touch', clientX: 10, clientY: 10 }); A.botPtrNote({ pointerType: 'mouse', clientX: 500, clientY: 300 });
    const ev = key => ({ key, target: { matches: () => false }, preventDefault(){} });
    eq(A.keyDispatch(ev('q')), true); eq(A.bring.open, true); eq(A.bring.free, true); eq(JSON.stringify(A.bring.at), '{"x":500,"y":300}', 'where the mouse was (a touch is no pointer to aim at)');
    eq(A.keyDispatch(ev('q')), true); eq(A.bring.open, false, 'the key again shuts it');
    delete A.hotBots[2]; eq(a.when(), false, 'no bots: the key is not taken');
  } finally { H.done(); }
});
test('v2.6.188 a ring at the pointer leaves the hub a robot; its centre gear opens the bot box beside it (the hub\'s gear beside the hub); a click on the hub while it stands brings the ring home', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8'); const H = holdTable(A);
  const { box, done } = fakeHubBox(A);
  try {
    A.botPanelOpen = false;
    eq(A.botRingOpenAt(700, 500), true); eq(A.botHubState([]).open, false, 'the hub stays a robot (its ring is not open)');
    A.botRingGear(); eq(A.bring.open, false, 'the gear closes the ring'); eq(JSON.stringify(A.botBoxAt), '{"x":700,"y":500}', 'and opens the box there');
    eq(box.style.left, (700 - 40 - 300) + 'px', 'beside the ring\'s centre, toward the table'); eq(box.style.top, (500 - 28) + 'px');
    A.botPanelToggle(); eq(A.botBoxAt, null, 'shut: the place is forgotten');
    A.botPanelToggle(); eq(A.botBoxAt, null, 'the hub\'s gear: beside the hub');
    A.botPanelToggle();
    assert(/if\(!_bring\.open \|\| _bring\.free\)\{ botRingOpen\(d\.t==='mouse' \? 'hover' : 'tap'\); return; \}/.test(html), 'the hub\'s click brings a ring at the pointer home');
    assert(/t\.closest\('#botRing \.brS, #botRing \.brC'\) \|\| \(!_bring\.free && t\.closest\('#hotBotBtn'\)\)/.test(html), 'and the hub keeps no ring at the pointer open by being hovered');
    assert(/\['Hold the right button \(tables with bots\)'/.test(html), 'the Controls list says it');
  } finally { done(); H.done(); }
});
test('v2.6.188 the bot box can hide the hub (the owner: a switch in the bot gear hides the icon, and the long press is the way in) -- hidden it takes no pointer and no Tab and the ring opens at the pointer; it comes out by itself while the table waits on this screen (a bot asks you, a bleed at you, Turn-based\'s play button) and while its own ring is open; never on a touch screen, nor with the hold off and no key bound; saved with the settings', () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8'); const H = holdTable(A);
  const { hub, done } = fakeHubBox(A);
  try {
    if (typeof A.botHubHideWhy !== 'function') throw new Error('botHubHideWhy missing (v2.6.188 before the hide)');
    eq(A.CONV_DEFAULTS.botHubHide, false, 'shown by default'); assert(A.SETTINGS_CONV_KEYS.includes('botHubHide'), 'in the profile');
    eq(A.botHubState([]).away, false, 'not hidden unless asked');
    A.conv.botHubHide = true;
    eq(A.botHubHideWhy(), '', 'a mouse and the hold on: it may hide');
    let hs = A.botHubState([]); eq(hs.away, true, 'hidden while nothing waits');
    A.botHubPaint(hub, hs); assert(hub.classList.contains('away'), 'painted away'); eq(hub.tabIndex, -1, 'and out of the Tab order');
    hs = A.botHubState([{ key: 'B2', bot: {}, st: { name: 'Viktor', step: 'resolve-pq', waitingFor: 'pool question (You)', canStep: true } }]);
    eq(hs.wait, true); eq(hs.away, false, 'a bot asks you: the hub is out, glowing');
    A.botHubPaint(hub, hs); assert(!hub.classList.contains('away'), 'painted back'); eq(hub.tabIndex, 0, 'and in the Tab order');
    A.net.turnSeat = 2; A.bleedInTrack('Viktor', RING_BLEED); eq(A.botHubState([]).away, false, 'a bleed aimed at you: out'); A.bleedIn = null; A.net.turnSeat = 1;
    const own = [{ key: 'B2', bot: {}, st: { name: 'Viktor', step: 'resolve-ask', waitingFor: 'its turn', canStep: true } }];
    eq(A.botHubState(own).away, true, 'a steppable bot waiting on nobody here, at Standard: still hidden');
    H.T.HB.botcfgIn('You', { tempo: 'turn' }); hs = A.botHubState(own);
    eq(hs.give, true); eq(hs.away, false, 'Turn-based: the play button lives on the hub, so the hub is out');
    H.T.HB.botcfgIn('You', { tempo: 'standard' });
    Object.assign(A.bring, { open: true, free: false }); eq(A.botHubState([]).away, false, 'its own ring open: out (a ring opened at the hub while it waited)');
    A.bring.free = true; eq(A.botHubState([]).away, true, 'a ring at the pointer: the hub stays hidden'); A.bring.open = false; A.bring.free = false;
    A.conv.botRingHold = 'off'; assert(/Bot ring at the pointer/.test(A.botHubHideWhy()), 'the hold off and no key: no way in -- ' + A.botHubHideWhy());
    eq(A.botHubState([]).away, false, 'so the hub stays');
    assert(/id="botHubHide" checked disabled/.test(A.botHubHideHtml()), 'the box shows the choice, greyed, with the reason');
    A.keyBinds.botRing = 'Q'; eq(A.botHubHideWhy(), '', 'a key bound: a way in again'); eq(A.botHubState([]).away, true);
    A.keyBinds.botRing = ''; A.conv.botRingHold = 'right';
    A.conv.touchUI = 'on'; assert(/touch screen/.test(A.botHubHideWhy()), 'a touch screen: a long press is its right-click'); eq(A.botHubState([]).away, false); A.conv.touchUI = 'auto';
    assert(/<input type="checkbox" id="botHubHide" checked style/.test(A.botHubHideHtml()), 'the box\'s row, ticked');
    A.conv.botHubHide = false; assert(/<input type="checkbox" id="botHubHide" style/.test(A.botHubHideHtml()), 'and unticked');
    A.conv.botHubHide = true; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['conv.botHubHide']), 'a deviation Reset undoes'); A.conv.botHubHide = false;
    assert(html.indexOf("const hh=box.querySelector('#botHubHide'); if(hh) hh.onchange=()=>{ conv.botHubHide=!!hh.checked; saveConv(); botPanelRender(); };") > 0, 'the box saves a change and repaints');
    assert(html.indexOf("+'|'+(conv.botHubHide?1:0)+botHubHideWhy();") > 0, 'and rebuilds when the choice or its reason changes (a box is rebuilt only on a new signature)');
    assert(html.indexOf("if(typeof s.botHubHide==='boolean') conv.botHubHide=s.botHubHide;") > 0 && html.indexOf("if(typeof c.botHubHide==='boolean') conv.botHubHide=c.botHubHide;") > 0, 'read back at start, and from an imported settings file');
    assert(html.indexOf('#hotBotBtn.away{ opacity:0; pointer-events:none }') > 0, 'hidden: no pointer (a click reaches the table), still focusable (the key\'s ring is walked from it)');
  } finally { done(); H.done(); }
});

testA('v2.6.188 the tutorial plays on the full panel (Johan: with the discreet panel chosen the tutorial used it, and its steps point at the dock) -- a chapter holds it, across the "Continue?" prompt between chapters too, with the mode button hidden; the choice itself is never written, and it is back when the tutorial ends, at End tutorial, and at a No between chapters', async () => {
  const A = loadClient(CLIENT), html = require('fs').readFileSync(CLIENT, 'utf8');
  const CLS = A.__stubEl.classList._t, mode = fakeEl(); A.__doc._ids.l2dockMode = mode;   // no guard: an older client runs this and fails on what it does (v2.6.187: rimOn() stays on in a chapter)
  const hadW = 'innerWidth' in globalThis, W0 = globalThis.innerWidth, H0 = globalThis.innerHeight;
  globalThis.innerWidth = 1500; globalThis.innerHeight = 900;   // the tutorial's bubble reads the bare window size
  let answer = null; A.uiDialog = () => new Promise(r => { answer = r; }); A.toast = () => {};
  const tick = () => new Promise(r => setTimeout(r, 0));
  try {
    CLS.add('l4mode'); A.conv.handRim = 'rim'; A.rimModeUI();
    eq(A.rimOn(), true, 'outside the tutorial: the discreet panel, as chosen'); assert(mode.style.display !== 'none', 'with its button');
    A.TUT_SECTIONS.__a = { name: 'A', steps: [{ id: 'a1', place: 'center', text: 'a' }] };
    A.TUT_SECTIONS.__b = { name: 'B', steps: [{ id: 'b1', place: 'center', text: 'b' }] };
    A.TUT_ORDER.push('__a', '__b');
    A.tutStart('__a');
    eq(A.tut.active, true); eq(A.rimOn(), false, 'a chapter: the full panel'); eq(mode.style.display, 'none', 'no mode button while it holds');
    eq(A.conv.handRim, 'rim', 'the choice is not written');
    A.tutFinishSection();
    eq(A.tut.active, false); eq(A.tutPanelBridge, true); eq(A.rimOn(), false, 'held across "Continue to the next section?" -- nothing switches behind the prompt');
    answer(true); await tick();
    eq(A.tut.secId, '__b', 'Yes: the next chapter'); eq(A.tutPanelBridge, false); eq(A.rimOn(), false, 'which holds it itself');
    A.tutFinishSection();
    eq(A.tutPanelBridge, false, 'the last chapter: no prompt to hold across'); eq(A.rimOn(), true, 'the tutorial is over: the discreet panel again'); eq(mode.style.display, '', 'and its button');
    A.tutStart('__a'); A.tutFinishSection(); answer(false); await tick();
    eq(A.tut.active, false); eq(A.rimOn(), true, 'No at the prompt: the player\'s own panel'); eq(A.tutPanelBridge, false);
    A.tutStart('__a'); eq(A.rimOn(), false); A.tutEnd(); eq(A.rimOn(), true, 'End tutorial: back at once');
    A.conv.handRim = 'dock'; A.tutStart('__a'); eq(A.rimOn(), false); A.tutEnd(); eq(A.rimOn(), false, 'a player on the full panel sees no change');
    eq(A.conv.handRim, 'dock');
    assert(/function rimOn\(\)\{ return l4on\(\) && conv\.handRim==='rim' && !tutPanelFull\(\); \}/.test(html) && !/function rimOn\(\)\{[^}]*\btut\./.test(html), 'rimOn reads the two flags, never `tut` (layout() runs before the tutorial object exists)');
    assert(html.indexOf('let tutPanelRun=false, tutPanelBridge=false;') > 0 && html.indexOf('let tutPanelRun=false, tutPanelBridge=false;') < html.indexOf('function rimOn(){'), 'declared early');
    assert(html.indexOf("rimSync();\n      if(was) setL2Dock(false);") > 0, 'from the pockets the dock is left closed, as a chapter expects it (the switch itself is a browser check)');
  } finally {
    CLS.delete('l4mode'); delete A.__doc._ids.l2dockMode;
    if (hadW){ globalThis.innerWidth = W0; globalThis.innerHeight = H0; } else { delete globalThis.innerWidth; delete globalThis.innerHeight; }
  }
});

test('v2.6.189 bot v0.6.237\'s new rung: resolve-late (a human bleeds a bot; after No block the bot asks for the bleed modifiers and waits for the actor\'s word on the total) reads "Close modifiers" -- v2.6.188 drew "Step"; the ring lights It resolves and No for the asked human on this screen; the Turn-based play button steps it and its title names it', () => {
  const A = loadClient(CLIENT); const HB = A.hotBridge;
  eq(A.BOT_STEP_LABEL['resolve-late'], 'Close modifiers', 'the label the bot project suggested (bot v0.6.237 section 5)');
  ['release-hold', 'resolve-ask', 'resolve-pq', 'resolve-phase', 'resolve-vote', 'resolve-verdict'].forEach(k => assert(A.BOT_STEP_LABEL[k] && A.BOT_STEP_LABEL[k] !== 'Close modifiers', 'every older rung keeps its own label: ' + k));
  const { hub, box, done } = fakeHubBox(A);
  A.localTable = true; HB.reset([{ name: 'Lisa' }, { name: 'B2', bot: true }]); HB.seats[2] = { cb: { msg(){} }, name: 'B2' }; HB.botcfgIn('', A.BOTCFG0); HB.botcfgIn('Lisa', { tempo: 'turn' });
  let stepped = 0;
  const fake = { status: () => ({ name: 'B2', state: 'asking', waitingFor: 'bleed modifiers (Lisa)', until: null, step: 'resolve-late', canStep: true }),   // the released bot's own shape: status() -> mk('asking', 'bleed modifiers (' + p.who + ')', deadline, 'resolve-late')
    step: () => { stepped++; return { did: 'resolve-late', why: 'closed the wait for bleed modifiers the way the clock would have' }; }, _handlers: { botcfg(){} } };
  A.hotBots[2] = fake;
  try {
    A.botPanelOpen = true; A.botPanelRender();
    assert(/▶ Close modifiers<\/button>/.test(box.innerHTML), 'the row says Close modifiers (v2.6.188: Step)');
    assert(/bleed modifiers \(Lisa\)/.test(box.innerHTML), 'what it waits for, in the bot\'s own words');
    eq(hub.q['#botGiveWord'].hidden, false, 'Turn-based: the play button is on the hub');
    assert(/id="botGiveWord" title="[^"]*a call for bleed modifiers; never a hold"/.test(A.botGiveWordBtn()), 'its title names the call for bleed modifiers');
    eq(A.botGiveWord(), 1, 'the play button gives the bot the word'); eq(stepped, 1);
  } finally { A.botPanelOpen = false; delete A.hotBots[2]; A.localTable = false; HB.reset([]); done(); }
  A.net.status = 'in'; A.net.room = 'R'; A.net.you = 'You'; A.localTable = false; A.net.spect = false; A.bleedIn = null;
  A.net.roster = [{ seat: 1, name: 'You' }, { seat: 2, name: 'B2', bot: true }, { seat: 3, name: 'Anna' }];
  const ctx = (step, wf) => A.botRingContext([{ key: 'B2', bot: {}, st: { name: 'B2', step, waitingFor: wf, canStep: true } }]);
  let c = ctx('resolve-late', 'bleed modifiers (You)');
  assert(c.hl.has('res') && c.hl.has('no'), 'It resolves and No light -- the word the bot asked for (v2.6.188: nothing lit)'); eq(c.wait, true, 'the hub glows');
  assert(!c.hl.has('act') && !c.hl.has('blk') && !c.hl.has('yes'), 'and nothing a block window or a pool question would light');
  c = ctx('resolve-late', 'bleed modifiers (Anna)'); eq(c.hl.size, 0, 'Anna answers on her own screen'); eq(c.wait, false);
  A.net.roster = []; A.net.room = null; A.net.status = 'off';
});
testB('v2.6.189 LIVE: a REAL bot (v0.6.237+) bled by a human with a bounce card in hand and no block asks for the bleed modifiers -- its row reads "bleed modifiers (You)" and Close modifiers, the ring lights It resolves and No, and the play button gives the word: the bot says the modifiers closed from the table controls and leaves the rung', async () => {
  const BOT = require('./elysium-bot.js'); const A = loadClient(CLIENT); const HB = A.hotBridge;
  if (typeof BOT.Bot.prototype._lateWordWait !== 'function'){ const e = new Error('SKIP -- bot v' + BOT.BOT_VERSION + ' beside the suite has no late wait; this needs v0.6.237+'); e.skip = true; throw e; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const until = async (fn, ms) => { const t = Date.now(); let v = fn(); while (!v && Date.now() - t < (ms || 3000)){ await sleep(30); v = fn(); } return v; };
  HB.reset([{ name: 'You' }, { name: 'Ringbot', bot: true }, { name: 'Anna' }]);
  A.net.roster = [{ seat: 1, name: 'You', vp: 0 }, { seat: 2, name: 'Ringbot', bot: true, vp: 0 }, { seat: 3, name: 'Anna', vp: 0 }];
  A.net.you = 'You'; A.net.boards = {}; A.net.hot = { boards: { 1: JSON.stringify({ pool: 30 }), 2: '{}', 3: JSON.stringify({ pool: 30 }) }, undo: {} }; A.localTable = true; A.conv.tournament = false;
  HB.botcfgIn('', A.BOTCFG0); HB.botcfgIn('You', { tempo: 'turn' });
  const b = new BOT.Bot({ room: 'hot', pass: '', name: 'Ringbot', paceMs: 0, askSecs: 20, transport: HB.dialFor(2, 'Ringbot'), deck: BOT.ARCHETYPES.ventrue, deckName: 'ventrue', persona: 'expert', log: () => {} });
  const dec0 = b.decide.bind(b);
  b.decide = (k, ctx) => { const d = dec0(k, ctx); return k === 'block-as-target' ? Object.assign({}, d, { block: false, bounce: false, why: 'the test: no block, no bounce at once' }) : d; };   // the flow under test is the WAIT for the actor's word, not the bot's choice
  const logs = [], chats = []; const log0 = A.MP_HANDLERS.log, chat0 = A.MP_HANDLERS.chat;
  A.MP_HANDLERS.log = m => { logs.push({ who: m.who, txt: String(m.html || '').replace(/<[^>]*>/g, '') }); return log0(m); };
  A.MP_HANDLERS.chat = m => { chats.push({ who: m.who, msg: String(m.msg || '') }); return chat0(m); };
  let fk = null;
  try {
    await b.connect(); await until(() => HB.seats[2] && HB.seats[2].deck, 6000);
    assert(HB.startFor(2), 'dealt'); await sleep(300);
    const dom = b.unc.find(u => { const h = b.fxLookup(u.name), e = h && (h.e || h); return !!(e && e.disc && (e.disc.all || []).includes('dom')); }) || b.unc[0];   // Deflection wants Dominate (every Ventrue starter vampire but Brock Sterling). v2.6.193: the entry is under .e, so this never matched, and one run in ten took Brock Sterling, whose bot can only pass
    b.unc = b.unc.filter(u => u !== dom);
    b.board.push({ id: dom.id, name: dom.name, kind: 'crypt', zone: 'ready', x: 0, y: 0, locked: false, faceDown: false, blood: dom.cap || 5, cap: dom.cap || 5 });
    b.hand.length = 0; b.hand.push('Deflection'); b.push();   // a bounce card and no reduction: no block, no bounce at once -- the bot asks for the total
    A.hotBots[2] = b;
    A.clearTable({}); const v = A.makeCard('Lisa', 'crypt'); A.move(v, 'ready', { x: 100, y: 60, faceDown: false }); v.blood = 3;
    HB.turn(1); await sleep(150);
    let shown = null; A.showMenu = items => { shown = items; };
    A.cardMenu(v, 0, 0); shown.find(x => x.label === 'Actions').sub.find(x => x.label === 'Bleed').sub.find(x => x && x.label === 'Bleed 2').fn();
    const st = await until(() => { const s = A.botPanelRead(b); return s.step === 'resolve-late' ? s : null; }, 10000);
    assert(st, 'the bot asked for the total and waits on the actor: ' + JSON.stringify(A.botPanelRead(b)) + ' chats ' + JSON.stringify(chats.map(c => c.msg)));
    eq(st.waitingFor, 'bleed modifiers (You)'); eq(st.state, 'asking'); assert(st.canStep, 'steppable');
    assert(chats.some(c => c.who === 'Ringbot' && /Any bleed modifiers\?/.test(c.msg)), 'its question asked for the modifiers: ' + JSON.stringify(chats.map(c => c.msg)));
    fk = fakeHubBox(A); A.botPanelOpen = true; A.botPanelRender();
    assert(/▶ Close modifiers<\/button>/.test(fk.box.innerHTML), 'the real bot\'s rung reads Close modifiers (v2.6.188: Step)');
    const c = A.botRingContext();
    assert(c.hl.has('res') && c.hl.has('no') && c.wait, 'the ring lights It resolves and No, and the hub glows: ' + JSON.stringify([...c.hl]));
    assert(A.botGiveWordWanted(), 'Turn-based: the play button is offered');
    const n0 = logs.length;
    eq(A.botGiveWord(), 1, 'the play button gives the bot the word');
    const said = await until(() => logs.slice(n0).find(l => l.who === 'Ringbot' && /bleed modifiers closed from the table controls\.$/.test(l.txt)), 5000);
    assert(said, 'the bot says the modifiers were closed from the table controls: ' + JSON.stringify(logs.slice(n0)));
    const after = await until(() => { const s = A.botPanelRead(b); return s.step !== 'resolve-late' ? s : null; }, 5000);
    assert(after, 'and it leaves the rung');
  } finally { A.botPanelOpen = false; delete A.hotBots[2]; b.close(); A.localTable = false; HB.reset([]); A.MP_HANDLERS.log = log0; A.MP_HANDLERS.chat = chat0; A.net.roster = []; A.net.hot = null; if (fk) fk.done(); }
});

/* ---------- v2.6.191: BLOOD ON THE WHEEL -- the move's key + scroll, its shortcuts, the middle button's double-click (27 Nov 2026) ---------- */
function xfTable(A){   // a fresh table: pool 10, a ready vampire with 2 blood, an uncontrolled one, a hand card; toasts recorded
  A.clearTable({});
  const s = A.state; s.pool = 10; s.phase = -1; s.turn = 5;
  const v = A.makeCard('Wheel Vampire', 'crypt'); A.move(v, 'ready', { x: 120, y: 60, faceDown: false }); v.blood = 2;
  const u = A.makeCard('Hidden One', 'crypt'); A.move(u, 'uncontrolled', { x: 30, y: 20, faceDown: true }); u.blood = 0;
  const h = A.makeCard('Hand Card', 'lib'); A.move(h, 'hand', {});
  const toasts = []; A.toast = m => toasts.push(String(m));
  return { v, u, h, toasts };
}
function wev(o){ return Object.assign({ type: 'wheel', deltaY: 0, deltaX: 0, deltaMode: 0, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, clientX: 0, clientY: 0, preventDefault(){}, stopPropagation(){} }, o); }
function tick(A, c, o){ c.wlast = 0; A.cardWheel(c, wev(o)); }   // one wheel notch, past the 160 ms resistance

test('v2.6.191 the move\'s key + scroll on a card moves blood between the card and your pool, so one side gains what the other loses -- up from the pool, down back; Shift\'s horizontal wheel (deltaY 0, the step in deltaX) reads the same; the key held, the token under the pointer does not matter; plain scroll is untouched; an empty pool or a card with no blood stops it with a toast; one undo point per burst', () => {
  const A = loadClient(CLIENT); const { v, h, toasts } = xfTable(A);
  if (typeof A.cardWheel !== 'function' || typeof A.poolBloodMove !== 'function') throw new Error('cardWheel / poolBloodMove missing (before v2.6.191)');
  eq(A.conv.xferWheel, 'shift', 'Shift by default');
  const u0 = A.undoStack.length;
  tick(A, v, { shiftKey: true, deltaY: -100 });
  eq(v.blood, 3, 'Shift + scroll up: +1 blood on the card'); eq(A.state.pool, 9, '...and -1 pool');
  tick(A, v, { shiftKey: true, deltaY: 0, deltaX: -100 });
  eq(v.blood, 4, 'Chrome and macOS send Shift + wheel as horizontal (deltaY 0): up is still up'); eq(A.state.pool, 8);
  tick(A, v, { shiftKey: true, deltaY: 0, deltaX: 100 });
  eq(v.blood, 3, 'and down is down (v2.6.190 read deltaY alone: every Shift notch counted down)'); eq(A.state.pool, 9);
  eq(A.undoStack.length, u0 + 1, 'three notches, one undo point');
  A.cardWheel(v, wev({ shiftKey: true, deltaY: -100 })); eq(v.blood, 3, 'the 160 ms resistance holds for the move too');
  tick(A, v, { deltaY: -100 }); eq(v.blood, 4, 'plain scroll: the token under the pointer, as before'); eq(A.state.pool, 9, '...and the pool stays');
  tick(A, v, { shiftKey: true, deltaY: 0, deltaX: 0 }); eq(v.blood, 4, 'a notch with no step moves nothing'); eq(A.state.pool, 9);
  A.state.pool = 0; tick(A, v, { shiftKey: true, deltaY: -100 });
  eq(v.blood, 4, 'an empty pool: nothing moves'); eq(A.state.pool, 0); assert(toasts.some(t => /^Your pool is empty\.$/.test(t)), 'and a toast says so: ' + JSON.stringify(toasts));
  A.state.pool = 3; v.blood = 0; tick(A, v, { shiftKey: true, deltaY: 100 });
  eq(v.blood, 0, 'no blood on the card: nothing moves'); eq(A.state.pool, 3); assert(toasts.some(t => /has no blood to move\.$/.test(t)), 'a toast names the card: ' + JSON.stringify(toasts));
  eq(A.poolBloodMove(h, 1), false, 'a card in the hand takes no blood'); eq(A.state.pool, 3);
  eq(A.poolBloodMove(v, 0), false, 'no step, no move');
  eq(A.wheelStep(wev({ deltaY: -3 })), 1); eq(A.wheelStep(wev({ deltaY: 7 })), -1); eq(A.wheelStep(wev({ deltaX: 5 })), -1); eq(A.wheelStep(wev({})), 0);
});

test('v2.6.191 Settings > Table picks the move\'s key -- Shift, Ctrl (Cmd on a Mac), Alt or Off; the other keys are plain scroll then; while the key is held the felt and the pool globes leave the wheel alone, except with Ctrl (a touchpad\'s pinch keeps zooming the felt)', () => {
  const A = loadClient(CLIENT); const { v } = xfTable(A);
  const H = o => A.xferWheelHeld(wev(o)), S = o => A.xferWheelSwallow(wev(o));
  A.conv.xferWheel = 'shift'; eq(H({ shiftKey: true }), true); eq(H({ ctrlKey: true }), false); eq(H({ altKey: true }), false); eq(S({ shiftKey: true }), true, 'Shift: the felt and the globes do nothing');
  A.conv.xferWheel = 'ctrl'; eq(H({ ctrlKey: true }), true); eq(H({ metaKey: true }), true, 'Cmd too'); eq(H({ shiftKey: true }), false); eq(S({ ctrlKey: true }), false, 'Ctrl: the pinch still zooms');
  tick(A, v, { shiftKey: true, deltaY: -100 }); eq(v.blood, 3, 'with Ctrl chosen, Shift + scroll is plain scroll'); eq(A.state.pool, 10);
  tick(A, v, { ctrlKey: true, deltaY: -100 }); eq(v.blood, 4); eq(A.state.pool, 9, 'Ctrl + scroll moves');
  A.conv.xferWheel = 'alt'; eq(H({ altKey: true }), true); eq(S({ altKey: true }), true); eq(H({ shiftKey: true }), false);
  A.conv.xferWheel = 'off'; eq(H({ shiftKey: true }), false); eq(H({ ctrlKey: true }), false); eq(H({ altKey: true }), false); eq(S({ shiftKey: true }), false, 'Off: the wheel is what it was');
  tick(A, v, { shiftKey: true, deltaY: -100 }); eq(v.blood, 5); eq(A.state.pool, 9, 'Off: Shift + scroll is plain scroll');
  A.conv.xferWheel = 'shift';
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  const felt = html.slice(html.indexOf("board.addEventListener('wheel'"), html.indexOf('let _l4PanPrev=0;'));
  assert(felt.indexOf('if(xferWheelSwallow(e)) return;') > felt.indexOf('e.preventDefault();') && felt.indexOf('if(xferWheelSwallow(e)) return;') < felt.indexOf('l3zoomTo('), 'the felt: refused its default, then no zoom while the key is held');
  assert(html.indexOf("$('#dockPool')?.addEventListener('wheel',e=>{ e.preventDefault(); e.stopPropagation(); if(xferWheelSwallow(e)) return;") > 0, 'the dock\'s pool globe');
  assert(html.indexOf("e.preventDefault(); e.stopPropagation();   // v2.6.103: see #dockPool above\n  if(xferWheelSwallow(e)) return;") > 0, 'the pool globe');
  assert(html.indexOf("el.addEventListener('wheel',e=>{ e.preventDefault(); e.stopPropagation(); if(xferWheelSwallow(e)) return; const now=Date.now(); if(now-state.wlast<160) return; state.wlast=now; bumpPool(") > 0, 'the Classic board\'s own globe');
  eq(A.CONV_DEFAULTS.xferWheel, 'shift'); assert(A.SETTINGS_CONV_KEYS.includes('xferWheel'), 'in the profile: (custom) sees it, Reset restores it');
  assert(/<select id="convXferWheel"><option value="shift">Shift \+ scroll<\/option><option value="ctrl">Ctrl \+ scroll<\/option><option value="alt">Alt \+ scroll<\/option><option value="off">Off<\/option><\/select>/.test(html), 'the row');
  const m = html.slice(html.indexOf('<div class="modal" id="settingsModal">'), html.indexOf('<div class="modal" id="logModal">'));
  const tab = m.slice(m.indexOf('>Table</div>'), m.indexOf('>Play helpers</div>'));
  assert(tab.indexOf('id="convXferWheel"') > tab.indexOf('id="convBotRingHold"') && tab.indexOf('id="convXferWheel"') < tab.indexOf('set-advbtn'), 'in Table, beside the bot ring, before the Advanced fold');
  assert(html.indexOf("$('#convXferWheel')?.addEventListener('change',e=>{ const v=e.target.value; conv.xferWheel=(v==='ctrl'||v==='alt'||v==='off')?v:'shift'; saveConv(); buildMouseRows(); });") > 0, 'a change is saved, and the fixed-controls row follows it');
  assert(html.indexOf("if(s.xferWheel==='shift'||s.xferWheel==='ctrl'||s.xferWheel==='alt'||s.xferWheel==='off') conv.xferWheel=s.xferWheel;") > 0 && html.indexOf("if(c.xferWheel==='shift'||c.xferWheel==='ctrl'||c.xferWheel==='alt'||c.xferWheel==='off') conv.xferWheel=c.xferWheel;") > 0, 'read back at start, and from an imported settings file');
  assert(html.indexOf("{ const _xw=$('#convXferWheel'); if(_xw) _xw.value=conv.xferWheel; }") > 0, 'the dialog shows the stored choice');
  A.conv.xferWheel = 'alt'; eq(JSON.stringify(A.settingsDiff(A.settingsProfile(), A.settingsDefaults('full'))), JSON.stringify(['conv.xferWheel']), 'another key is a deviation Reset undoes');
  const row = A.MOUSE_FIXED.find(r => typeof r[0] === 'function'); assert(row, 'Fixed controls lists the move');
  eq(row[0](), 'Alt + scroll on a card', 'its chip follows the setting'); A.conv.xferWheel = 'off'; eq(row[0](), 'Off (Settings ▸ Table)'); A.conv.xferWheel = 'shift'; eq(row[0](), 'Shift + scroll on a card');
  A.buildMouseRows();   // a computed chip paints without a throw
  assert(html.indexOf('<kbd>Shift+scroll</kbd> on a card = move blood between it and your pool (Settings ▸ Table picks the key)') > 0, 'the ? controls name it');
});

test('v2.6.191 in the Influence phase with the helpers on, the move on an uncontrolled vampire IS the helper\'s transfer -- the pool moves once, the transfer is counted, exactly as plain scroll there; an empty pool refuses it before the helper', () => {
  const A = loadClient(CLIENT); const { u, toasts } = xfTable(A);
  A.net.helperPolicy = null; A.conv.tournament = false; A.helper.on = true; A.helper.warn = true;
  A.state.phase = 3; A.state.phaseActs.influence = 4; A.state.phaseUsed.influence = 0;
  eq(A.phaseMax(3), 4, 'four transfers this turn');
  tick(A, u, { shiftKey: true, deltaY: -100 });
  eq(u.blood, 1, '+1 blood'); eq(A.state.pool, 9, '-1 pool, once (not twice)'); eq(A.state.phaseUsed.influence, 1, 'one transfer counted');
  tick(A, u, { deltaY: -100 });
  eq(u.blood, 2); eq(A.state.pool, 8); eq(A.state.phaseUsed.influence, 2, 'plain scroll there does the same');
  A.state.pool = 0; tick(A, u, { shiftKey: true, deltaY: -100 });
  eq(u.blood, 2, 'an empty pool: the move refuses'); eq(A.state.phaseUsed.influence, 2, 'nothing counted'); assert(toasts.some(t => /^Your pool is empty\.$/.test(t)));
  A.state.pool = 5; A.helper.on = false;
  tick(A, u, { shiftKey: true, deltaY: -100 });
  eq(u.blood, 3, 'helpers off: still a move'); eq(A.state.pool, 4, 'the pool moves with it (plain scroll would not)'); eq(A.state.phaseUsed.influence, 2, 'and no transfer is counted');
});

test('v2.6.191 two shortcuts move blood too, unbound (+ and - can go there instead of the plain adjust) -- the selected card first, as + and - read it, else the card under the pointer, else a toast; binding + to one takes it from Pool +1', () => {
  const A = loadClient(CLIENT); const { v, u, h, toasts } = xfTable(A);
  const by = {}; for (const a of A.ACTIONS) by[a.id] = a;
  if (!by.xferIn || !by.xferOut) throw new Error('xferIn / xferOut missing (before v2.6.191)');
  for (const id of ['xferIn', 'xferOut']) { eq(by[id].grp, 'adv', id + ' sits in Shortcuts, advanced'); eq(by[id].def, '', id + ' starts unbound'); eq(A.keyBinds[id], '', id + ' unbound on a fresh install'); }
  assert(/^Move 1 pool → blood/.test(by.xferIn.label) && /^Move 1 blood → pool/.test(by.xferOut.label), 'the labels say the direction');
  eq(A.ACTIONS.filter(a => a.grp === 'basic').length, 9, 'the basic rows stay as they are (v2.6.88: eight; v2.6.193: nine with the Stage\'s red button)');
  eq(A.keyBindsReconcile({ poolPlus: '+', poolMinus: '-' }).length, 0, 'a stored set of keys keeps every binding: the newcomers have no default to clash');
  const chip = { classList: { add(){}, remove(){} }, textContent: '' }, ke = k => ({ key: k, preventDefault(){}, stopImmediatePropagation(){} });
  A.startListen(chip, by.xferIn); A.captureKey(ke('+'));
  eq(A.keyBinds.xferIn, '+', 'bound by hand'); eq(A.keyBinds.poolPlus, '', 'Pool +1 gave + up (one key, one action)');
  A.startListen(chip, by.xferOut); A.captureKey(ke('-')); eq(A.keyBinds.xferOut, '-'); eq(A.keyBinds.poolMinus, '');
  const kd = k => A.keyDispatch({ key: k, target: { matches: () => false }, preventDefault(){} });
  A.selectOnly(v); A._lastBoardHover = u;
  eq(kd('+'), true, 'the key runs'); eq(v.blood, 3, 'the selected card wins over the one under the pointer'); eq(A.state.pool, 9);
  eq(kd('-'), true); eq(v.blood, 2); eq(A.state.pool, 10, 'and back');
  A.state.selected.clear(); kd('+'); eq(u.blood, 1, 'nothing selected: the card under the pointer'); eq(A.state.pool, 9);
  A._lastBoardHover = h; const n0 = toasts.length; kd('+'); eq(A.state.pool, 9, 'a hand card under the pointer is no target');
  A._lastBoardHover = null; kd('-'); eq(A.state.pool, 9);
  assert(toasts.slice(n0).length === 2 && toasts.slice(n0).every(t => /^Select a card in play, or point at one, to move blood between it and your pool\.$/.test(t)), 'each says what it needs: ' + JSON.stringify(toasts.slice(n0)));
});

testA('v2.6.191 one log line per scroll, when the scrolling is done -- XFER_LOG_MS after the last notch, a slow scroll included; the board goes to the table at once', async () => {
  const A = loadClient(CLIENT); const { v } = xfTable(A); const L = captureLog(A);
  const moved = () => L.text().filter(t => / blood (from|to) your pool \(pool → \d+\)\.$/.test(t));
  try {
    eq(A.XFER_LOG_MS, 1000, 'one second');
    A.saveDirty = false; tick(A, v, { shiftKey: true, deltaY: -100 }); eq(A.saveDirty, true, 'the board is marked for the table at the first notch, not with the line');
    await new Promise(r => setTimeout(r, 700)); tick(A, v, { shiftKey: true, deltaY: -100 });   // a slow scroll: 0.7 s between two notches
    await new Promise(r => setTimeout(r, 700)); eq(moved().length, 0, 'still scrolling (0.7 s after the last notch): no line yet');
    await new Promise(r => setTimeout(r, 500));
    eq(JSON.stringify(moved()), JSON.stringify(['Wheel Vampire: moved 2 blood from your pool (pool → 8).']), 'one line for the whole scroll');
    tick(A, v, { shiftKey: true, deltaY: 100 }); tick(A, v, { shiftKey: true, deltaY: 100 }); tick(A, v, { shiftKey: true, deltaY: 100 });
    await new Promise(r => setTimeout(r, 1150));
    eq(moved().length, 2); eq(moved()[1], 'Wheel Vampire: moved 3 blood to your pool (pool → 11).', 'back to the pool: its own line');
    tick(A, v, { shiftKey: true, deltaY: -100 }); tick(A, v, { shiftKey: true, deltaY: 100 });
    await new Promise(r => setTimeout(r, 1150)); eq(moved().length, 2, 'up and down again in one scroll: nothing moved, no line');
  } finally { L.restore(); }
});

test('v2.6.191 the middle button\'s double-click resets the view as the reset button does -- two presses within MID_DBL_MS, neither moving, the second within MID_DBL_PX of the first; the second pans nothing and holds its release; a press that panned, a slow pair, a far pair or a third press are not doubles; the helicopter view and the Classic board only', () => {
  const A = loadClient(CLIENT), T = A.__stubEl.classList._t, dims = A.__stubEl._dims;
  if (typeof A.l3ResetView !== 'function') throw new Error('l3ResetView missing (before v2.6.191)');
  dims.clientWidth = 1004; dims.clientHeight = 616; dims.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1004, bottom: 616, width: 1004, height: 616, x: 0, y: 0 });
  const inBoard = { closest: sel => (sel === '#board' ? {} : null) };
  const ev = o => { const e = Object.assign({ type: 'pointerdown', button: 1, buttons: 4, pointerType: 'mouse', pointerId: 1, clientX: 100, clientY: 100, timeStamp: 1000, target: inBoard }, o); e.prevented = false; e.stopped = false; e.preventDefault = () => { e.prevented = true; }; e.stopPropagation = () => { e.stopped = true; }; return e; };
  const away = () => { A.l3zoom = 1.7; A.l3pan = { x: 40, y: -25 }; }, home = () => A.l3zoom === 1 && JSON.stringify(A.l3pan) === '{"x":0,"y":0}';
  const click = (t, x, y) => { A.midPanStart(ev({ timeStamp: t, clientX: x, clientY: y })); A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: t + 90, clientX: x + 1, clientY: y })); };
  try {
    T.add('l3mode'); T.add('l4mode'); A._mclick = null;
    eq(A.MID_DBL_MS, 500); eq(A.MID_DBL_PX, 6);
    away(); click(1000, 100, 100);
    assert(!home(), 'one click changes nothing'); assert(A._mclick && A._mclick.t === 1000, 'it is remembered as a first click');
    const d2 = ev({ timeStamp: 1300, clientX: 103, clientY: 98 }); A.midPanStart(d2);
    assert(home(), 'the second press: zoom 1, the table centred -- the reset button\'s view');
    assert(d2.prevented && d2.stopped, 'the press is the table\'s (no autoscroll, nothing under it sees it)');
    assert(A._mpan && A._mpan.dbl, 'it holds the pointer to its release');
    const mv = ev({ type: 'pointermove', clientX: 220, clientY: 180 }); A.midPanMove(mv); assert(mv.stopped, 'its moves are its own'); assert(home(), '...and pan nothing');
    A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 1380, clientX: 220, clientY: 180 })); eq(A._mpan, null, 'its release ends it'); assert(home(), 'the view stays where the reset put it, the release too'); eq(A._mclick, null, 'and starts no new click');
    away(); A.midPanStart(ev({ timeStamp: 1450 })); assert(!home() && A._mpan && !A._mpan.dbl, 'a third press right after is a plain press: no second reset'); A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 1500 }));
    A._mclick = null; away(); click(3000, 100, 100); A.midPanStart(ev({ timeStamp: 3000 + 501 })); assert(!home(), 'slower than MID_DBL_MS: a pan, not a reset'); A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 3600 }));
    A._mclick = null; away(); click(5000, 100, 100); A.midPanStart(ev({ timeStamp: 5200, clientX: 108 })); assert(!home(), 'further than MID_DBL_PX from the first: a pan'); A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 5260, clientX: 108 }));
    A._mclick = null; away(); A.midPanStart(ev({ timeStamp: 7000 })); A.midPanMove(ev({ type: 'pointermove', clientX: 160, clientY: 100 })); A.midPanMove(ev({ type: 'pointermove', clientX: 101, clientY: 100 }));
    A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 7100, clientX: 101, clientY: 100 })); eq(A._mclick, null, 'a press that panned (and came back) is no click');
    away(); click(9000, 100, 100); A.midPanStart(ev({ timeStamp: 9000 - 5 })); assert(!home(), 'a press stamped before the click (another clock) is no double'); A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 9100 }));
    T.delete('l4mode'); A._mclick = null; away(); click(11000, 100, 100); A.midPanStart(ev({ timeStamp: 11200 })); assert(home(), 'the helicopter view too'); A.midPanEnd(ev({ type: 'pointerup', buttons: 0, timeStamp: 11260 }));
    T.delete('l3mode'); A._mclick = null; away(); A.midPanStart(ev({ timeStamp: 13000 })); A.midPanStart(ev({ timeStamp: 13200 })); assert(!home() && !A._mpan, 'L2 and a seat visit: the middle button is left alone');
    T.add('l3mode'); away(); A.l3ResetView(); assert(home(), 'l3ResetView is the reset');
  } finally { T.delete('l3mode'); T.delete('l4mode'); for (const k of Object.keys(dims)) delete dims[k]; A._mclick = null; }
  const html = require('fs').readFileSync(CLIENT, 'utf8');
  assert(html.indexOf("$('#l3zoomReset')?.addEventListener('click', ()=>l3ResetView());") > 0 && html.indexOf("$('#l3resetBtn')?.addEventListener('click', ()=>l3ResetView());") > 0, 'both reset buttons call the same function the double-click calls');
  assert(html.indexOf('<kbd>Middle button</kbd> hold + drag = pan the table from anywhere (Helicopter · Classic) · <kbd>double-click</kbd> = reset the view') > 0, 'the ? controls name it');
  const rows = API.MOUSE_FIXED.map(r => (typeof r[0] === 'function' ? r[0]() : r[0]));
  assert(rows.indexOf('Middle button: double-click') > -1 && rows.indexOf('Middle button: hold + drag') > -1, 'Fixed controls lists both middle-button gestures');
  assert(rows.indexOf('Scroll on the felt (in a room)') === -1, 'and no longer says the felt\'s wheel cycles view levels');
});

/* ---------- v2.6.192: THE TOUR LEARNS THE WHEEL -- the tutorial teaches v2.6.191's controls (27 Nov 2026) ---------- */
test('v2.6.192 the tutorial teaches the wheel -- Classic\'s zoom step and the Overview note name the middle button\'s double-click; Crypt and influence\'s pool step names the move key + scroll by the key Settings holds, and says nothing when the move is off; the v2.6.181 panning sentences and the step\'s gate stay; the move passes that gate', () => {
  const A = loadClient(CLIENT);
  if (typeof A.tutXferKey !== 'function') throw new Error('tutXferKey missing (before v2.6.192)');
  const T = id => { for (const k of Object.keys(A.TUT_SECTIONS)) { const st = (A.TUT_SECTIONS[k].steps || []).find(s => s.id === id); if (st) return st; } return null; };
  const txt = s => (typeof s.text === 'function' ? s.text() : s.text);
  const zoom = T('ci-zoom'), note = T('si-overview-note'), pool = T('cc-pool');
  assert(zoom && note && pool, 'the three steps are there');
  assert(txt(zoom).indexOf('or hold down the <b>mouse wheel</b> and drag, from anywhere on the table.') > -1, 'Classic: the pan, as v2.6.181 taught it');
  assert(txt(zoom).indexOf('snaps the view back to the start &mdash; and so does a <b>double-click of the mouse wheel</b>.') > -1, 'Classic: the double-click beside the reset button');
  assert(txt(note).indexOf('(hold down the <b>mouse wheel</b> and drag to pan from anywhere). A <b>double-click of the mouse wheel</b> puts the whole table back in view.') > -1, 'the Overview note: the pan, then the double-click');
  A.conv.xferWheel = 'shift'; eq(A.tutXferKey(), 'Shift');
  assert(txt(pool).indexOf('<b>Shift+scroll</b> on a vampire moves blood from your pool onto it, and scrolling down moves it back &mdash; at any point in the game (Settings ▸ Table picks the key).') > -1, 'the pool step names the move: ' + txt(pool));
  A.conv.xferWheel = 'ctrl'; assert(txt(pool).indexOf('<b>Ctrl+scroll</b>') > -1 && txt(pool).indexOf('Shift+scroll') === -1, 'it names the key the player chose');
  A.conv.xferWheel = 'off'; eq(A.tutXferKey(), '');
  eq(txt(pool), 'That blood is paid from your <b>pool</b> &mdash; lower the pool glob the same way (scroll, Ctrl/Shift+click, or the +/− buttons).', 'the move off: the step as it was');
  A.conv.xferWheel = 'shift';
  assert(String(pool.gate).indexOf('state.pool<tut._poolBase') > -1, 'the gate is unchanged: a lower pool');
  A.clearTable({}); A.state.pool = 20; A.toast = () => {};
  const v = A.makeCard('Tour Vampire', 'crypt'); A.move(v, 'uncontrolled', { x: 30, y: 20, faceDown: true });
  A.tut._poolBase = A.state.pool; eq(pool.gate(), false, 'not yet');
  v.wlast = 0; A.cardWheel(v, { deltaY: -100, deltaX: 0, shiftKey: true, preventDefault(){}, stopPropagation(){} });
  eq(v.blood, 1); eq(A.state.pool, 19); eq(pool.gate(), true, 'the gesture it teaches passes the step (a Tournament tutorial game: the helpers are off, so the move itself pays)');
});

/* ---------- async sections run after the sync battery, then the summary ---------- */
(async () => {
  for (const [name, fn] of asyncTests){
    try { await fn(); pass++; console.log('  \u2713 ' + name); }
    catch (e){ if (e && e.skip){ skipped++; console.log('  \u25cb ' + name + '\n       ' + e.message); continue; }
               fail++; failed.push(name); console.log('  \u2717 ' + name + '\n       ' + (e.message || e)); }
  }
  console.log('\n' + pass + ' passed, ' + fail + ' failed' + (skipped ? ', ' + skipped + ' skipped (need elysium-bot.js)' : '') + (fail ? '  - ' + failed.join(', ') : ''));
  process.exit(fail ? 1 : 0);
})();


