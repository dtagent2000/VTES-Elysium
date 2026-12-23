#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — a whole online table in one process (client v2.6.196; the way back to a seat, saves and loads v2.6.197)
   ------------------------------------------------------------
   Real pages (the client's own script under the harness, one per player or spectator) on the real server (its own handle()),
   joined by sockets that carry the server's own frames, with a delay each way. A clock of its own (makeClock) lets half a
   minute pass at once and gives the same order every time. The unit suites feed one side made-up messages; this plays the
   sequences between them: a deal, a reload, a rejoin with and without the password, a saved match loaded, a seat taken over.

   THE JUDGE is this script's own record, never what a seat published: every card of every deck has a name of its own
   ('AnnL07', 'BobC03'), a name is public from the moment a test lays that card face up, and any message that carries
   another player's hidden name to a page is a leak -- board, ledger, log, effect, whatever it is. A check against the
   published board would have passed under the fault this was written for, because the faulty page published the hand itself.

   Run:  node test-loopback.js [client.html] [server.js]        ELY_ONLY='regex' runs the tests whose name matches
   ============================================================ */
const path = require('path');
const { loadClient, loadServer, makeClock, makeStorage } = require('./elysium-test-harness');
const CLIENT = process.argv[2] || path.resolve(__dirname, 'elysium-vtes-bord.html'), SRV = process.argv[3] || path.resolve(__dirname, 'elysium-server.js');
console.log = (l => (...a) => { if (!/^\[(room|game|save|boot|abuse|ws|errors)\]/.test(String(a[0]))) l(...a); })(console.log);   // the server's own lines

process.setMaxListeners(0);                                          // every table brings a server, and each one listens for the process's end
const ONLY = process.env.ELY_ONLY ? new RegExp(process.env.ELY_ONLY) : null, tests = [];
function test(name, fn) { if (!ONLY || ONLY.test(name)) tests.push([name, fn]); }
function assert(c, msg) { if (!c) throw new Error(msg || 'assertion failed'); }
function eq(a, b, msg) { if (a !== b) throw new Error((msg || 'not equal') + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }

/* ---------- the wire ---------- */
const LAG = 5;                                                       // ms each way
function frames(buf) {                                               // the server's frames, as a browser reads them
  const out = []; let i = 0; const b = Buffer.isBuffer(buf) ? buf : Buffer.from(buf);
  while (i < b.length) { const op = b[i] & 0x0f, l7 = b[i + 1] & 0x7f; let off = i + 2, len = l7; if (l7 === 126) { len = b.readUInt16BE(i + 2); off = i + 4; } else if (l7 === 127) { len = Number(b.readBigUInt64BE(i + 2)); off = i + 10; } out.push({ op, text: b.slice(off, off + len).toString('utf8') }); i = off + len; }
  return out;
}
const KEYS = new Map();                                              // the hand's key costs half a second to make: one per password and salt, whoever asks
class Table {
  constructor() { this.clock = makeClock(); this.files = {}; this.boot(); this.pages = []; this.open = new Set(); this.leaks = []; }
  boot() { this.srv = loadServer(SRV, { clock: this.clock, files: this.files }); }
  run(ms) { return this.clock.run(ms); }
  room(name) { return this.srv.rooms.get(name || 'bord'); }
  page(name, o) { const p = new Page(this, name, o || {}); this.pages.push(p); return p; }
  show(...names) { names.forEach(n => this.open.add(n)); }            // laid face up by the test: public from now on
  judge(page, text) { const m = text.match(/\b[A-Z][a-z]+[LC]\d\d\b/g); (m || []).forEach(n => { if (!this.pages.some(p => p.owner === n.slice(0, -3)) || this.open.has(n) || page.knows.has(n) || page.owns(n)) return; this.leaks.push({ to: page.name, name: n, t: (JSON.parse(text) || {}).t }); }); }
  quiet(what) { eq(this.leaked().join('; '), '', what || 'nobody has heard a hidden name'); }
  leaked() { const s = new Map(); this.leaks.forEach(l => { const k = l.to + ' heard ' + l.name; s.set(k, (s.get(k) || new Set()).add(l.t)); }); return [...s].map(([k, v]) => k + ' (' + [...v].join(', ') + ')'); }
}
class Page {
  constructor(T, name, o) { this.T = T; this.name = name; this.owner = o.owner || name; this.knows = new Set(); this.local = o.local || makeStorage(); this.session = o.session || makeStorage(); this.ip = o.ip || '10.0.0.' + (T.pages.length + 1); this.boot(); }
  owns(n) { return n.replace(/[LC]\d\d$/, '') === this.owner; }
  boot() {                                                           // a fresh page: the script from the start, on this browser's storage
    const me = this, T = this.T, life = this.life = { dead: false }, c = T.clock, live = f => (...a) => { if (!life.dead && typeof f === 'function') f(...a); };
    const clock = { setTimeout: (f, ms, ...a) => c.setTimeout(live(f), ms, ...a), setInterval: (f, ms, ...a) => c.setInterval(live(f), ms, ...a), clearTimeout: c.clearTimeout, clearInterval: c.clearInterval, Date: c.Date };
    class Sock {                                                     // the browser's end; conn is the server's
      constructor(url) {
        this.url = url; this.readyState = 0; me.ws = this; const ws = this, sock = { destroyed: false, writable: true, writableLength: 0, on() {}, once() {}, end() { this.destroy(); },
          write(b) { if (this.destroyed) return false; frames(b).forEach(f => c.setTimeout(() => ws.hear(f), LAG)); return true; }, destroy() { if (this.destroyed) return; this.destroyed = true; c.setTimeout(() => ws.down(), LAG); } };
        this.conn = { sock, room: null, player: null, last: c.now, closed: false, ip: me.ip, rate: [] };
        c.setTimeout(() => { if (me.cut) { ws.down(); return; } T.srv.conns.add(ws.conn); ws.readyState = 1; if (!life.dead && ws.onopen) ws.onopen({}); }, LAG);
      }
      hear(f) { if (this.readyState > 1) return; if (f.op === 9) { this.conn.last = c.now; return; } if (f.op === 8) { this.down(); return; } if (f.op !== 1 || life.dead) return; T.judge(me, f.text); me.got.push(JSON.parse(f.text)); if (this.onmessage) this.onmessage({ data: f.text }); }
      send(s) { if (this.readyState === 0) throw new Error('InvalidStateError'); if (this.readyState !== 1) return; me.sent.push(Object.assign(JSON.parse(s), { at: c.now })); c.setTimeout(() => { if (this.conn.closed || me.lost) return; this.conn.last = c.now; if (T.srv.connRateOk(this.conn)) T.srv.handle(this.conn, s); }, LAG); }
      close() { if (this.readyState > 1) return; this.readyState = 2; c.setTimeout(() => this.down(), LAG); }
      down() { const k = this.conn; if (!k.closed) { k.sock.destroyed = true; T.srv.conns.delete(k); if (T.srv.connClosed) T.srv.connClosed(k); else { k.closed = true; T.srv.LOBBY_CONNS.delete(k); if (k.player && k.player.sock === k.sock) T.srv.drop(k); } } if (this.readyState !== 3) { this.readyState = 3; if (!life.dead && this.onclose) this.onclose({}); } }
    }
    this.sent = []; this.got = this.got || []; this.asked = []; this.toasts = [];
    const A = this.A = loadClient(CLIENT, { clock, WebSocket: Sock, local: this.local, session: this.session, location: { protocol: 'http:', host: 'localhost:8123', href: 'http://localhost:8123/' } });
    A.toast = t => { this.toasts.push(String(t)); };
    A.uiDialog = d => new Promise(done => { this.asked.push(Object.assign({}, d, { answer: v => { this.asked = this.asked.filter(x => x !== q); done(v); return T.clock.settle(); } })); const q = this.asked[this.asked.length - 1]; });
    const dk = A.ESC.deriveKeys; A.ESC.deriveKeys = (p, s) => { const k = String(p) + '|' + Buffer.from(s).toString('hex'); if (!KEYS.has(k)) KEYS.set(k, dk(p, s)); return KEYS.get(k); };
    this.fields = {}; this.fill({ mpName: this.name, mpRoom: 'bord', mpPass: '', mpAddr: 'localhost:8123', mpBoard: 'structured', mpHelpers: 'local', mpTime: '', mpReact: '', mpRefRoom: '', mpRefPass: '', mpAdmin: '', mpSrvPass: '', mpLayout: '', mpChat: true, mpSpecChat: true, mpSetup: false, mpRef: false, mpSpect: false });
  }
  fill(o) { for (const k of Object.keys(o)) { const e = this.A.__doc._ids[k] = this.A.__doc._ids[k] || { style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, addEventListener() {}, focus() {}, value: '', checked: false }; if (typeof o[k] === 'boolean') e.checked = o[k]; else e.value = o[k]; } return this; }
  send(o) { this.ws.send(JSON.stringify(o)); }
  /* what a person does */
  async create(o) { o = o || {}; this.fill({ mpPass: o.pass === undefined ? 'natt' : o.pass, mpRoom: o.room || 'bord', mpBoard: o.board || 'structured', mpSetup: !!o.setup }); this.A.mpCreate(); await this.T.run(400); return this; }
  async join(o) { o = o || {}; this.fill({ mpPass: o.pass === undefined ? 'natt' : o.pass, mpRoom: o.room || 'bord', mpSpect: !!o.spect }); this.A.mpJoin(); await this.T.run(o.wait === undefined ? 300 : o.wait); return this; }
  async deck() { const two = i => String(i).padStart(2, '0'), n = this.owner; this.A.buildDeck({ name: n + ' deck', crypt: Array.from({ length: 12 }, (_, i) => ({ name: n + 'C' + two(i + 1), qty: 1 })), library: Array.from({ length: 60 }, (_, i) => ({ name: n + 'L' + two(i + 1), qty: 1 })) }); await this.T.run(50); }
  close(o) { if (!(o && o.crash)) this.A.__fire('beforeunload'); this.life.dead = true; if (this.ws) this.ws.close(); return this; }   // crash: a killed tab, whose page had no chance to save
  reload(o) { this.close(o); this.boot(); return this; }                                              // F5: this tab's session storage and the browser's own stay
  otherTab(o) { this.close(o); this.session = makeStorage(); this.boot(); return this; }
  otherBrowser(o) { this.close(o); this.session = makeStorage(); this.local = makeStorage(); this.boot(); return this; }
  cutLine() { const ws = this.ws; ws.conn.closed || ws.down(); return this; }                          // the line drops under a page that lives on
  get seat() { return this.T.room().players.find(p => p.name === this.name); }                         // the server's record of it
  sealed() { const p = this.seat, b = p && p.handBlob; if (!b) return null; const keys = this.A.ESC.deriveKeys('natt', new TextEncoder().encode(this.T.room().escrowSalt)), j = this.A.ESC.decrypt(keys, b); return j === null ? 'cannot be opened' : JSON.parse(j).map(c => c.name).sort().join(); }   // what the server's copy of the hand holds
  hand() { return this.names('hand').sort().join(); }
  logged() { return (this.A.curLines || []).map(l => String(l).replace(/<[^>]*>/g, '')); }
  names(z) { return this.A.state.zones[z].map(id => (this.A.state.cards.get(id) || {}).name || '?'); }
  card(n) { return [...this.A.state.cards.values()].find(c => c.name === n); }
  async play(n) { const c = this.card(n); this.T.show(n); this.A.pushUndo(); this.A.move(c, 'ready', { faceDown: false }); await this.T.run(0); return c; }
  async raise(n) { return this.play(n); }
  async say(v) { for (const q of this.asked.slice()) await q.answer(v); }                              // the answer to every question that stands
  async draw(k) { for (let i = 0; i < (k || 1); i++) { this.A.drawCard(); await this.T.run(10); await this.say(true); await this.T.run(30); } }   // past the hand size it asks first
  whole(what) {                                                       // every card has one id, and lies in the one zone it names
    const z = this.A.state.zones, all = [].concat(...Object.values(z)), bad = Object.keys(z).flatMap(k => z[k].filter(id => (this.A.state.cards.get(id) || {}).zone !== k).map(id => k + ':' + id)); what = what ? what + ': ' : '';
    eq(new Set(all).size, all.length, what + this.name + '\u2019s zones hold an id twice'); eq(all.length, this.A.state.cards.size, what + 'zones and cards count alike'); eq(bad.join(), '', what + 'an entry names a card that is not there'); eq(this.A.pubLeftOutN || 0, 0, what + 'nothing had to be left out of the published board');
    eq((this.A.dbgBuf || []).map(e => e.tag + ': ' + e.msg).join(' | '), '', what + 'no error went into the page\u2019s ring');                  // onmessage catches what a handler throws
  }
}
/* A table of two and a watcher, dealt and quiet. */
async function dealt(o) {
  o = o || {}; const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'), eve = T.page('Eve');
  if (o.top) [ann, bob].forEach(p => { p.fill({ deckName: '' }); let v = ''; Object.defineProperties(p.A.__doc._ids.deckName, { innerHTML: { get: () => v, set: x => { v = String(x); } }, textContent: { get: () => v.replace(/<[^>]*>/g, ''), set: x => { v = String(x); } } }); });   // the line at the top of the page, for a test that reads it
  await ann.create(o); await bob.join(o); await eve.join(Object.assign({}, o, { spect: true })); await ann.deck(); await bob.deck(); ann.send({ t: 'seat', seat: 1 }); bob.send({ t: 'seat', seat: 2 }); await T.run(50); ann.send({ t: 'start' }); await T.run(4000);
  eq(bob.names('hand').length, 7, 'Bob was dealt seven'); T.quiet('the control: a fresh deal tells nobody a hidden name'); ann.whole('dealt'); bob.whole('dealt');
  return { T, ann, bob, eve };
}
const seen = (p, seat) => JSON.stringify(((p.A.net.boards[seat] || {}).pub || { cards: [] }).cards.map(c => Object.assign({}, c, { x: 0, y: 0 })).sort((a, b) => a.id < b.id ? -1 : 1));   // what a page holds of another seat's board; the harness has no felt, so where a card lies on it is the browser's test
async function midgame(g) {                                                                       // a few turns in: vampires up, cards played, one burnt, the hand filled again
  const { T, bob } = g, c = bob.A.net.boardMode === 'classic';
  if (c && !bob.names('uncontrolled').length) { bob.A.influence(); await T.run(60); bob.A.influence(); await T.run(60); }
  const unc = bob.names('uncontrolled'); await bob.raise(unc[0]); await bob.raise(unc[1]);
  const h = bob.names('hand'); for (const n of [h[1], h[4], h[5]]) await bob.play(n); bob.A.move(bob.card(h[5]), 'ash', {}); await bob.draw(3); bob.A.state.pool = 24; bob.A.schedulePush(); await T.run(3000);
  T.quiet('mid-game: nobody has heard a hidden name'); bob.whole('mid-game');
}

/* ==================== v2.6.196: THE HAND STAYS HIDDEN (#123, 01) ==================== */
for (const kind of [{ board: 'structured' }, { board: 'classic', setup: true }, { board: 'classic' }]) {
  const at = kind.board + (kind.setup ? ' with the suggested setup' : '');
  test('v2.6.196 a reload and a rejoin with the password (' + at + '): the board comes back under its own ids beside the hand, nobody else hears the name of a hand card, and the draws after it take no id that is in use', async () => {
    for (const mid of [false, true]) {
      const g = await dealt(kind), { T, ann, bob, eve } = g; if (mid) await midgame(g);
      const before = seen(eve, 2), hand = bob.names('hand').sort().join(), n = bob.A.state.cards.size;
      bob.reload(); await bob.join(); await bob.say(true); await T.run(4000);
      T.quiet('nobody heard a hidden name'); eq(bob.names('hand').sort().join(), hand, 'the hand is back'); eq(bob.A.state.cards.size, n, 'and so is every card on the table'); bob.whole('after the rejoin'); eq(seen(eve, 2), before, 'the table sees the board it saw before, under the same ids'); eq(seen(ann, 2), before, 'the host too');
      await bob.draw(5); await T.run(2000); T.quiet('and still nobody after five draws'); eq(bob.names('hand').length, hand.split(',').length + 5, 'five draws are five more cards'); bob.whole('five draws later');
    }
  });
  test('v2.6.196 a saved match loaded into a fresh lobby (' + at + '): every seat gets its board and its hand, and neither the other player nor a spectator hears a hand card\u2019s name', async () => {
    const g = await dealt(kind), { T, ann, bob, eve } = g; await midgame(g);
    ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(200); const hands = [ann, bob].map(p => p.names('hand').sort().join());
    for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); } eq(T.room(), undefined, 'the table is closed');
    await ann.create(kind); ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(500); await eve.join({ spect: true }); await bob.join(); await bob.say(true); await T.run(4000);
    T.quiet('nobody heard a hidden name'); eq(ann.names('hand').sort().join(), hands[0], 'the host\u2019s hand'); eq(bob.names('hand').sort().join(), hands[1], 'the other player\u2019s hand'); ann.whole('loaded'); bob.whole('loaded');
    await ann.draw(4); await bob.draw(4); await T.run(2000); T.quiet('nor after the next draws'); ann.whole('four draws later'); bob.whole('four draws later');
  });
  test('v2.6.196 a seat taken over by a spectator (' + at + '): the new player gets the board and the hand, and the others hear nothing', async () => {
    const g = await dealt(kind), { T, ann, bob, eve } = g; await midgame(g); const hand = bob.names('hand').sort().join();
    bob.A.mpLeave(); await T.run(200); eve.fill({ mpPass: 'natt' }); hand.split(',').concat(bob.names('uncontrolled')).forEach(n => eve.knows.add(n)); [].concat(...Array.from({ length: 60 }, (_, i) => 'BobL' + String(i + 1).padStart(2, '0')), ...Array.from({ length: 12 }, (_, i) => 'BobC' + String(i + 1).padStart(2, '0'))).forEach(n => eve.knows.add(n));
    ann.send({ t: 'promote', name: 'Eve', seat: 2 }); await T.run(4000);
    T.quiet('nobody heard a hidden name'); eq(eve.names('hand').sort().join(), hand, 'the hand came with the seat'); eve.whole('taken over');
    await eve.draw(4); await T.run(2000); T.quiet('nor after the next draws'); eve.whole('four draws later');
  });
}

/* ==================== v2.6.197: THE SEAT COMES BACK (#123, 02 to 06) ==================== */
/* While a page comes back: nobody may see its board shrink, and the server's copies stand until the page has its own. */
function guard(T, p) {
  const board = p.seat.pubOwn.cards.length, blob = !!p.seat.handBlob, bad = [], t = T.clock.setInterval(() => { const s = T.room() && p.seat; if (!s) return; if ((s.pubOwn || { cards: [] }).cards.length !== board) bad.push('the server\u2019s board held ' + (s.pubOwn || { cards: [] }).cards.length + ' cards of ' + board); if (blob && !s.handBlob) bad.push('the server\u2019s hand was gone'); }, 20);
  return { done(what) { T.clock.clearInterval(t); eq([...new Set(bad)].join('; '), '', what || 'the server\u2019s copy stood all the time'); } };
}
const rowsOf = T => (T.room().ledger || []).length;
const KINDS = [{ board: 'structured' }, { board: 'classic', setup: true }];
for (const kind of KINDS) {
  test('v2.6.197 every way back to a seat is without a question, and nothing is written for it before it is taken (' + kind.board + '): the same tab with and without the password, after a crash, another tab, another browser, autosave off', async () => {
    const ways = { 'the same tab, no password': [p => p.reload(), {}, ''], 'the same tab, the password typed': [p => p.reload(), {}, 'natt'], 'the same tab after a crash, no password': [p => p.reload({ crash: 1 }), {}, ''], 'another tab': [p => p.otherTab(), {}, 'natt'], 'another browser': [p => p.otherBrowser(), {}, 'natt'], 'autosave off, no password': [p => { p.local.setItem('elysium.autosave', 'off'); return p.reload(); }, { off: 1 }, ''] };
    for (const [way, [back, o, pass]] of Object.entries(ways)) {
      const g = await dealt(kind), { T, ann, bob, eve } = g; if (o.off) { bob.A.autoSaveMode = 'off'; } await midgame(g); bob.A.state.edge = true; bob.A.schedulePush(); await T.run(2000);
      const hand = bob.hand(), was = seen(eve, 2), rows = rowsOf(T), n = bob.A.state.cards.size, G = guard(T, bob); back(bob); await T.run(200); await bob.join({ pass, wait: 6000 }); G.done(way + ': the server\u2019s copy stood all the time');
      eq(bob.asked.length, 0, way + ': nothing is asked'); eq(bob.hand(), hand, way + ': the hand'); eq(bob.A.state.cards.size, n, way + ': every card'); eq(bob.A.state.pool, 24, way + ': the pool'); eq(bob.A.state.edge, true, way + ': the Edge'); eq(seen(eve, 2), was, way + ': the others see the board they saw'); eq(rowsOf(T), rows, way + ': the ledger tells of no change');
      eq(bob.sealed(), hand, way + ': and the hand lies sealed on the server again'); T.quiet(way + ': nobody heard a hidden name'); bob.whole(way);
      const line = bob.logged().find(l => /back at your seat/.test(l)); assert(line, way + ': the log says so'); assert(/crash|browser$|autosave off/.test(way) || way === 'another browser' ? /server.s copy/.test(line) : /as this browser saved it/.test(line), way + ': and which copy it is: ' + line);
      await bob.draw(2); await T.run(2500); eq(bob.sealed(), bob.hand(), way + ': two draws later the server\u2019s copy has followed'); T.quiet(way + ', two draws later');
    }
  });
}
test('v2.6.197 the hand reaches the server with the board, at a table where somebody else never stops talking (v2.6.196: every line started its timer again, and it never went)', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; const chat = T.clock.setInterval(() => ann.send({ t: 'log', html: 'talks' }), 300); await T.run(1000);
  for (let i = 0; i < 4; i++) { await bob.draw(1); await T.run(1700); eq(bob.sealed(), bob.hand(), 'draw ' + (i + 1) + ': the server holds the hand within the board\u2019s own bound'); eq(bob.seat.pubOwn.counts.hand, 8 + i); }
  const sent = bob.sent.filter(m => m.t === 'board' || m.t === 'handEscrow'); for (let i = 0; i < sent.length; i++) if (sent[i].t === 'handEscrow') { eq(sent[i + 1] && sent[i + 1].t, 'board', 'the board follows its hand'); eq(sent[i + 1].at, sent[i].at, 'in the same step'); }
  T.clock.clearInterval(chat);
});
test('v2.6.197 the tab\u2019s token lets a page in that has no key for the hand: one question, asked until the password is right; until then the server\u2019s copy stands, and a card drawn meanwhile stays', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob, eve } = g; await midgame(g); const hand = bob.hand(), n = bob.A.state.cards.size;
  bob.reload({ crash: 1 }); bob.session.removeItem('elysium.mphandkey'); const G = guard(T, bob); await bob.join({ pass: '', wait: 3000 });
  eq(bob.asked.length, 1, 'one question'); const q = bob.asked[0]; eq([q.kind, q.secret, q.stay].join(), 'prompt,true,true', 'a password, and only its own buttons answer it'); eq(bob.hand(), '', 'no hand yet'); eq(bob.A.state.cards.size, n - hand.split(',').length, 'the table is there');
  bob.cutLine(); await T.run(6000); eq(bob.A.net.status, 'in', 'the line came back'); eq(bob.asked.length, 1, 'a second `joined` asks nothing more'); eq(bob.seat.pubOwn.cards.length, n - hand.split(',').length);
  await bob.asked[0].answer(''); await T.run(50); assert(/^Nothing was typed\. The server keeps your hand/.test(bob.asked[0].message), bob.asked[0].message);
  await bob.asked[0].answer('fel'); await T.run(50); eq(bob.asked.length, 1, 'a wrong password is asked again'); assert(/does not open it/.test(bob.asked[0].message), 'and says why'); G.done('nothing was written over while it stood');
  bob.A.MP_HANDLERS.drew({ name: 'BobL99', kind: 'lib', zone: 'hand', lib: 40, crypt: 8 }); await bob.asked[0].answer('natt'); await T.run(3000);
  eq(bob.asked.length, 0); eq(bob.hand(), hand.split(',').concat('BobL99').sort().join(), 'the hand, and the card that came meanwhile'); eq(bob.sealed(), bob.hand(), 'the server has both'); bob.whole('opened'); T.quiet(); assert(!bob.logged().some(l => /twice/.test(l)), 'nothing is called double');
  bob.reload({ crash: 1 }); await bob.join({ pass: '', wait: 3000 }); eq(bob.asked.length, 0, 'and the tab has its key now'); eq(bob.hand(), hand.split(',').concat('BobL99').sort().join());
});
test('v2.6.197 going on without the hand is the player\u2019s own word, and it writes over nothing before there is a new card to keep', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g, hand = bob.hand(); bob.reload({ crash: 1 }); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: '', wait: 2000 });
  await bob.asked[0].answer(null); await T.run(5000); eq(bob.asked.length, 0); eq(bob.sealed(), hand, 'the server still has it'); bob.cutLine(); await T.run(6000); eq(bob.asked.length, 0, 'not asked again'); eq(bob.sealed(), hand, 'nor cleared at the next join');
  bob.reload({ crash: 1 }); await bob.join({ pass: 'natt', wait: 3000 }); eq(bob.hand(), hand, 'a reload with the password brings it back');
  bob.reload({ crash: 1 }); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: '', wait: 2000 }); await bob.asked[0].answer(null); await bob.draw(1); await T.run(2000); eq(bob.asked.length, 1, 'now there is a hand and no key to seal it with'); await bob.asked[0].answer('natt'); await T.run(2500); eq(bob.names('hand').length, 1); eq(bob.sealed(), bob.hand(), 'from the first new card on the new hand counts');
});
test('v2.6.197 a page that plays on through a lost line keeps its own hand: what it played while the server\u2019s copy was behind does not come back', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; bob.A.state.replHold = true; for (const n of bob.names('hand')) await bob.play(n); eq(bob.names('hand').length, 0); assert(bob.sealed().split(',').length === 7, 'the server\u2019s copy is still the old one'); bob.cutLine(); await T.run(6000);
  eq(bob.A.net.status, 'in'); eq(bob.names('hand').length, 0, 'an empty hand stays empty'); bob.whole('after the line'); eq(bob.sealed(), null, 'and the server hears of it'); eq(bob.asked.length, 0);
});
test('v2.6.197 Resume and then Join sends the table only if it is the newer copy: after a page that closed it is, after a crash the server\u2019s is, and a table of an older match in a room of that name never is', async () => {
  for (const crash of [false, true]) {
    const g = await dealt({ board: 'structured' }), { T, bob, eve } = g; await T.run(61000); await midgame(g); const hand = bob.hand(), was = seen(eve, 2); bob.reload({ crash }); bob.A.resumeSaved(); eq(bob.A.state.cards.size > 0, true, 'Resume laid the table'); eq(bob.A.state.pool, crash ? 30 : 24, crash ? 'the minute-old one' : 'the last one');
    await T.run(130000); eq(bob.A.state.pool, crash ? 30 : 24, 'two minutes on the start screen'); const G = guard(T, bob); await bob.join({ pass: 'natt', wait: 4000 }); G.done(); eq(bob.A.state.pool, 24, 'the newer copy counts'); eq(bob.hand(), hand); eq(seen(eve, 2), was); bob.whole('resumed'); T.quiet(); assert(bob.logged().some(l => crash ? /newer than the one that was saved in this browser/.test(l) : /as this browser saved it/.test(l)), 'the log says which: ' + bob.logged().slice(-2).join(' | '));
  }
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); const old = bob.local.getItem('elysium.game::bord::Bob') || (bob.A.__fire('beforeunload'), bob.local.getItem('elysium.game::bord::Bob')); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
  await ann.create({}); await bob.join(); await ann.deck(); await bob.deck(); ann.send({ t: 'seat', seat: 1 }); bob.send({ t: 'seat', seat: 2 }); await T.run(50); ann.send({ t: 'start' }); await T.run(4000); const hand = bob.hand(); bob.reload({ crash: 1 }); bob.local.setItem('elysium.game::bord::Bob', old); bob.A.resumeSaved(); eq(bob.A.state.pool, 24, 'last week\u2019s table lies there'); await bob.join({ wait: 4000 }); eq(bob.A.state.pool, 30, 'and goes'); eq(bob.hand(), hand); bob.whole('the old match');
});
test('v2.6.197 a seat with nothing on the table comes back with its pool and the Edge (a pool of 0 too), through a rejoin and through a loaded match', async () => {
  for (const pool of [0, 25]) {
    const g = await dealt({ board: 'classic' }), { T, ann, bob, eve } = g; eq(bob.seat.pubOwn.cards.length, 0, 'a Classic board without the setup starts empty'); for (const p of [ann, bob]) { p.A.state.pool = pool; p.A.state.edge = p === bob; p.A.schedulePush(); } await T.run(2500); const hands = [ann.hand(), bob.hand()];
    bob.otherBrowser(); await bob.join({ wait: 3000 }); eq(bob.A.state.pool, pool, 'joined: the pool'); eq(bob.A.state.edge, true, 'joined: the Edge'); eq(bob.hand(), hands[1]);
    ann.send({ t: 'saveMatch', name: 'tom' }); await T.run(100); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); } await ann.create({ board: 'classic' }); ann.send({ t: 'loadMatch', name: 'tom' }); await T.run(2500); eq(ann.A.state.pool, pool, 'took: the pool'); eq(ann.A.state.edge, false); eq(ann.hand(), hands[0]);
  }
});
test('v2.6.197 a room without a password keeps no hand: the same browser brings it back by itself, another one says what is gone and why, and nobody is asked for a password that does not exist', async () => {
  const g = await dealt({ board: 'structured', pass: '' }), { T, bob } = g, hand = bob.hand(); eq(bob.seat.handBlob, undefined); bob.reload(); await bob.join({ pass: '', wait: 3000 }); eq(bob.hand(), hand, 'this browser\u2019s own copy'); eq(bob.asked.length, 0);
  bob.otherBrowser(); await bob.join({ pass: '', wait: 3000 }); eq(bob.asked.length, 0); eq(bob.hand(), ''); assert(bob.logged().some(l => /keeps no hand in a room without a password, so your 7 cards could not come back\./.test(l)), bob.logged().slice(-2).join(' | '));
});
test('v2.6.197 a save is a copy: what is drawn after it, and in a room that was loaded from it, leaves it as it was (srv-2.6.56 took the cards out of the save too), and it can be loaded again and again', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); const save = () => T.srv.saves.get('fredag'), was = JSON.stringify(save().players), hand = bob.hand(); eq(save().players[1].game.lib.length, 53);
  await bob.draw(5); await T.run(2000); eq(JSON.stringify(save().players), was, 'five draws later'); ann.send({ t: 'saveMatch', name: 'senare' }); await T.run(100); eq(JSON.parse(T.files['elysium-saves.json']).find(s => s.name === 'fredag').players[1].game.lib.length, 53, 'on disk too');
  for (let i = 0; i < 2; i++) { for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); } await ann.create({}); ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(300); await eve.join({ spect: true }); await bob.join({ wait: 3000 }); eq(bob.hand(), hand, 'load ' + (i + 1) + ': the hand of that evening'); eq(bob.seat.game.lib.length, 53); await bob.draw(3); await T.run(2000); eq(JSON.stringify(save().players), was, 'and the save is untouched by what is played'); bob.whole('load ' + (i + 1)); }
});
test('v2.6.197 a save names the seat it caught in the middle of a move, to the host alone, and saves all the same; a quiet table and a bot are not named', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; const told = () => ann.logged().filter(l => /middle of a move/.test(l)); ann.send({ t: 'saveMatch', name: 'lugn' }); await T.run(200); eq(told().length, 0, 'a quiet table');
  bob.send({ t: 'draw' }); await T.run(30); ann.send({ t: 'saveMatch', name: 'mitt i' }); await T.run(200); assert(T.srv.saves.get('mitt i'), 'saved all the same'); eq(told().length, 1); assert(/Bob was in the middle of a move/.test(told()[0]), told()[0]); assert(ann.toasts.some(t => /Bob was in the middle/.test(t)), 'and a toast'); assert(![bob, eve].some(p => p.logged().some(l => /middle of a move/.test(l))), 'nobody else is told');
  await T.run(2500); ann.send({ t: 'saveMatch', name: 'efter' }); await T.run(200); eq(told().length, 1, 'a moment later the seat has caught up'); bob.close(); await T.run(50); T.room().players[1].game.lib.pop(); ann.send({ t: 'saveMatch', name: 'efter', overwrite: true }); await T.run(200); eq(told().length, 2, 'one who left before the page had caught up is named too');
});
test('v2.6.197 a match loaded into a lobby where the others wait gives each of them their seat at once: no reconnect, no password, no wrong guess counted; who has no seat in it watches, and who watched goes on watching', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); const hands = [ann.hand(), bob.hand()], was = seen(eve, 2); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
  const cleo = T.page('Cleo'); await ann.create({}); await bob.join(); await eve.join({ spect: true }); await cleo.join(); await bob.deck(); const ws = [bob.ws, eve.ws, cleo.ws]; ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(4000);
  eq([bob.ws, eve.ws, cleo.ws].map((w, i) => w === ws[i] && w.readyState).join(), '1,1,1', 'every line stood'); eq([...T.srv.ipFails.values()].reduce((n, a) => n + a.length, 0), 0, 'no wrong password'); eq(ann.hand(), hands[0]); eq(bob.hand(), hands[1], 'Bob has his hand'); eq(bob.A.net.lobby, false); eq(bob.asked.length, 0); eq(seen(eve, 2), was, 'the watcher sees his board'); eq([eve.A.net.spect, cleo.A.net.spect].join(), 'true,true', 'Cleo watches'); eq(T.room().players.map(p => p.name + !!p.sock).join(), 'Anntrue,Bobtrue'); eq(T.room().watchers.map(w => w.name).sort().join(), 'Cleo,Eve');
  bob.whole('seated'); ann.whole('the host'); T.quiet(); await bob.draw(2); await T.run(2000); eq(bob.sealed(), bob.hand(), 'and plays on'); eq(bob.A.saveKey(), 'elysium.game::bord::Bob');
});
test('v2.6.197 one who comes in with the token of a seat that is no more is told so, and it is not a wrong password', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; bob.reload(); bob.session.setItem('elysium.mptoken', 'nonsense'); for (let i = 0; i < 8; i++) await bob.join({ pass: '', wait: 100 }); eq(bob.A.net.status === 'in', false); assert(bob.got.some(m => m.t === 'err' && /no longer kept/.test(m.msg)), 'said'); await bob.join({ pass: 'natt', wait: 3000 }); eq(bob.A.net.status, 'in', 'the right password is taken at the ninth try');
  const x = T.page('Xe'); for (let i = 0; i < 6; i++) await x.join({ pass: 'gissar' + i, wait: 100 }); assert(x.got.some(m => m.t === 'err' && /Too many failed/.test(m.msg)), 'a guesser is still stopped');
});
test('v2.6.197 the solo game is nobody else\u2019s: a lobby, a table online and a hotseat leave it where it is, online nobody is sent it, and it can be resumed afterwards', async () => {
  const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'), eve = T.page('Eve'), solo = () => { const j = bob.local.getItem('elysium.game'); return j ? JSON.parse(j).cards.length : 0; }; bob.A.buildDeck({ name: 'solo', crypt: [{ name: 'Solo vampire', qty: 12 }], library: [{ name: 'Solo card', qty: 60 }] }); await T.run(61000); eq(solo(), 72, 'saved every minute');
  await ann.create({}); await bob.join(); await eve.join({ spect: true }); await T.run(125000); eq(solo(), 72, 'two minutes in a lobby'); eq([...ann.got, ...eve.got].filter(m => /Solo/.test(JSON.stringify(m))).length, 0, 'nobody hears of it'); eq(bob.seat.pubOwn, undefined, 'nor the server'); eq(bob.seat.handBlob, undefined);
  await ann.deck(); await bob.deck(); ann.send({ t: 'seat', seat: 1 }); bob.send({ t: 'seat', seat: 2 }); await T.run(50); ann.send({ t: 'start' }); await T.run(125000); eq(solo(), 72, 'a table online'); assert(bob.local.getItem('elysium.game::bord::Bob'), 'which has an entry of its own'); bob.A.mpLeave(); await T.run(125000); eq(bob.local.getItem('elysium.game::bord::Bob'), null, 'and takes it along'); eq(solo(), 72);
  bob.A.startHotseat([{ name: 'Ute', deckText: 'Crypt (12)\n12 Solo vampire\n\nLibrary (60)\n60 Solo card' }, { name: 'Per', deckText: 'Crypt (12)\n12 Solo vampire\n\nLibrary (60)\n60 Solo card' }], 'structured'); await T.run(125000); eq(solo(), 72, 'a hotseat'); eq([...Array(bob.local.length)].map((_, i) => bob.local.key(i)).filter(k => /^elysium\.game/.test(k)).join(), 'elysium.game', 'which writes nothing'); bob.A.__fire('beforeunload'); eq(solo(), 72, 'not even as the page closes'); bob.A.leaveHotseat({ gone: true }); await T.run(125000); eq(solo(), 72, 'and after it');
  bob.reload(); await T.run(185000); eq(solo(), 72, 'three minutes on the start screen'); bob.A.resumeSaved(); eq(bob.A.state.cards.size, 72, 'Resume brings it back');
});
test('v2.6.197 a page that goes away in the second after a card was played and another one burned: whichever way it comes back, every card is there once, on the table or in the hand, and nobody is asked which of two copies is right', async () => {
  for (const [way, back, pass] of [['F5', p => p.reload(), ''], ['a crash', p => p.reload({ crash: 1 }), 'natt'], ['another browser', p => p.otherBrowser(), 'natt']]) for (const ms of [0, 150, 500, 620, 950, 1600]) {
    const g = await dealt({ board: 'structured' }), { T, bob } = g, at = way + ', ' + ms + ' ms after the play'; bob.A.state.replHold = true; const n = bob.A.state.cards.size, [a, b] = bob.names('hand'), all = () => [].concat(...['hand', 'ready', 'uncontrolled', 'ash'].map(z => bob.names(z))).sort().join(), was = all();
    await bob.play(a); await T.run(ms); bob.A.move(bob.card(b), 'ash', {}); T.show(b); await T.run(ms); back(bob); await bob.join({ pass, wait: 4000 }); eq(bob.A.state.cards.size, n, at + ': as many cards'); eq(all(), was, at + ': the same ones'); assert(!bob.logged().some(l => /twice/.test(l)) && !bob.toasts.some(t => /twice/.test(t)), at + ': none is double'); bob.whole(at); eq(bob.sealed(), bob.hand(), at); T.quiet(at);
    if (way === 'F5') eq(bob.names('ready').join() + '|' + bob.names('ash').join(), a + '|' + b, at + ': this browser saved it as the page closed, so nothing is taken back');
  }
});
test('v2.6.197 a watcher comes back by themselves, with the room\u2019s password: after a dropped line, after a restart of the server, and when the server has not noticed that the old line is dead; a referee comes back as one; no wrong password is counted (v2.6.196 threw every watcher out)', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; const ref = T.page('Rut'); T.room().refHash = T.room().passHash; ref.fill({ mpRef: true, mpRefPass: 'natt' }); await ref.join({ spect: true }); eq([ref.A.net.spect, ref.A.net.isRef].join(), 'true,true', 'set up'); const board = seen(eve, 2), wrong = () => [...T.srv.ipFails.values()].reduce((n, l) => n + l.length, 0);
  const sound = what => { for (const p of [eve, ref]) { eq([p.A.net.status, p.A.net.spect, p.A.net.room].join(), 'in,true,bord', what + ': ' + p.name); eq(seen(p, 2), board, what + ': and sees the table'); } eq(ref.A.net.isRef, true, what + ': the referee still is one'); eq(T.room().watchers.map(w => w.name + !!w.ref).sort().join(), 'Evefalse,Ruttrue', what); eq(wrong(), 0, what + ': no wrong password'); };
  eve.cutLine(); ref.cutLine(); await T.run(6000); sound('a dropped line');
  await T.run(3000); T.pages.forEach(p => { p.cut = true; p.cutLine(); }); T.boot(); T.pages.forEach(p => { p.cut = false; }); await T.run(9000); eq([ann.A.net.status, bob.A.net.status].join(), 'in,in', 'the players after a restart'); sound('a restart');
  for (const p of [eve, ref]) { p.ws.readyState = 3; p.ws.onclose({}); } await T.run(20000); eq(eve.A.net.status, 're', 'their names are taken by lines nobody has buried yet'); await T.run(110000); sound('a dead line the server did not notice'); T.quiet();
});
test('v2.6.197 whoever comes back in their own turn reads "Your turn", at once and after a dropped line; another one reads whose it is; and so does the first player when the cards have just been dealt', async () => {
  const g = await dealt({ board: 'structured', top: true }), { T, ann, bob } = g; eq(ann.A.__doc._ids.deckName.textContent, 'Your turn', 'the deal does not write the deck\u2019s name over it');
  const head = async (p, back) => { back(p); p.fill({ deckName: '' }); if (p.A.net.status !== 're') await p.join({ wait: 6000 }); else await T.run(6000); return String(p.A.__doc._ids.deckName.innerHTML || '').replace(/<[^>]*>/g, ''); };
  eq(await head(ann, p => p.reload()), 'Your turn'); eq(await head(ann, p => p.cutLine()), 'Your turn'); assert(/^1 .*Ann\u2019s turn$/.test(await head(bob, p => p.reload())), 'Bob reads that it is Ann\u2019s');
});
test('v2.6.199 whoever loads a saved match reads whose turn it is there, also when they sit in another place in the lobby than at the table (the loader read "Your turn" in somebody else\u2019s, and another\u2019s name in their own, until something of the turn moved)', async () => {
  const g = await dealt({ board: 'structured', top: true }), { T, ann, bob, eve } = g, line = p => String(p.A.__doc._ids.deckName.innerHTML || '').replace(/<[^>]*>/g, ''); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(300); for (const p of [eve, ann, bob]) { p.A.mpLeave(); await T.run(100); }
  await bob.create({}); await ann.join(); await T.run(300); bob.send({ t: 'loadMatch', name: 'fredag' }); await T.run(3000); eq([bob.A.mySeat(), ann.A.mySeat(), bob.A.net.turnSeat].join(), '2,1,1', 'set up: Bob, first in the lobby, sits second at the table'); assert(/^1 .*Ann\u2019s turn$/.test(line(bob)), 'the loader: ' + line(bob)); eq(line(ann), 'Your turn');
  bob.send({ t: 'saveMatch', name: 'mer' }); await T.run(200); ann.send({ t: 'pass' }); await T.run(500); bob.send({ t: 'saveMatch', name: 'tisdag' }); await T.run(300); for (const p of [ann, bob]) { p.A.mpLeave(); await T.run(100); } await bob.create({}); await T.run(300); bob.send({ t: 'loadMatch', name: 'tisdag' }); await T.run(3000); eq(bob.A.net.turnSeat, 2, 'set up: his own turn'); eq(line(bob), 'Your turn', 'and nobody else is here yet');
});
test('v2.6.197 what lies on the felt in a lobby stays there: last week\u2019s table, opened again from this browser in a new room of the same name, reaches neither the server nor anybody else, and the new match begins with a clean ledger', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); bob.A.openHandGrant('all'); await T.run(61000); bob.reload(); for (const p of [eve, ann]) { p.A.mpLeave(); await T.run(100); } T.srv.closeRoomNow(T.room(), 'over'); await T.run(100); eq(T.room(), undefined, 'that room is gone');
  await ann.create({}); await eve.join({ spect: true }); const n = bob.sent.length; bob.A.resumeSaved(); await T.run(1000); assert(bob.A.state.cards.size > 8, 'last week\u2019s table lies there'); await bob.join({ wait: 3000 }); await T.run(3000);
  eq(bob.sent.slice(n).filter(m => /^(board|handEscrow|openHand)$/.test(m.t)).map(m => m.t).join(), '', 'nothing of it goes out'); const s = T.room().players.find(p => p.name === 'Bob'); eq([!!s.pub, !!s.handBlob].join(), 'false,false'); eq(ann.A.net.boards[2], undefined);
  await ann.deck(); await bob.deck(); ann.send({ t: 'seat', seat: 1 }); bob.send({ t: 'seat', seat: 2 }); await T.run(50); ann.send({ t: 'start' }); await T.run(4000); eq(bob.names('hand').length, 7); eq((T.room().ledger || []).filter(r => /pool|removed|face/.test(r.line) && !/put a face-down crypt card in play/.test(r.line)).map(r => r.line).join(), '', 'no line about a table that is not this one'); assert(seen(ann, 2) !== '[]', 'and the new board goes out as ever');
});
test('v2.6.197 the host loads a match while a page that has just come into the lobby is about to speak: its seat, its board and its hand stand as they were saved', async () => {
  for (const d of [590, 594, 598, 602, 606]) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); const hand = bob.hand(), was = seen(eve, 2); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
    await ann.create({}); await eve.join({ spect: true }); await bob.join({ wait: 0 }); await T.run(d); const rows = T.srv.saves.get('fredag').ledger.length; ann.send({ t: 'loadMatch', name: 'fredag' }); let bad = ''; const look = T.clock.setInterval(() => { const s = T.room() && T.room().started && T.room().players[1]; if (s && ((s.pubOwn || { cards: [] }).cards.length < 4 || !s.handBlob)) bad = 'the seat was written over at ' + d + ' ms'; }, 1);
    await T.run(5000); T.clock.clearInterval(look); eq(bad, ''); eq(bob.hand(), hand); eq(seen(eve, 2), was); eq(T.room().ledger.length, rows, 'no line in the ledger'); T.quiet();
  }
});
test('v2.6.197 the server\u2019s copy is as old as the later of its two halves: a card into the library and another one drawn within one push changes no board, and after a crash the hand is the one the server was told of last', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await T.run(20000); bob.A.schedulePush(); await T.run(3000); bob.A.saveDirty = true; await T.run(61000); const t = JSON.parse(bob.local.getItem('elysium.game::bord::Bob')).t, was = bob.hand();
  bob.A.returnToPile(bob.card(bob.names('hand')[0]), 'bottom'); await T.run(20); bob.A.drawCard(); await T.run(20); await bob.say(true); await T.run(4000); const now = bob.hand(); assert(now !== was); eq(bob.sent.filter(m => m.at > t && /^(board|handEscrow)$/.test(m.t)).map(m => m.t).join(), 'handEscrow', 'set up: only the hand went out');
  bob.reload({ crash: true }); await bob.join({ wait: 1000 }); await bob.say(true); await T.run(4000); eq(bob.hand(), now, 'the hand as it was'); const lib = T.room().players[1].game.lib; eq(bob.names('hand').filter(n => lib.includes(n)).join(), '', 'no card is in the hand and in the library'); bob.whole('after the crash');
});
test('v2.6.197 the way back opens no hand: one that was taken back stays closed after a crash, one that was open is closed after a reload and both sides know it; a dropped line changes nothing', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g, grants = p => p.got.filter(m => m.t === 'openHandGrant').length, open = () => !!(ann.A.net.openHandFrom || {})[2]; await T.run(3000); T.show(...bob.names('hand')); bob.A.openHandGrant(1); await T.run(500); eq(open(), true); await T.run(61000); bob.A.openHandRevoke(1); await T.run(3000); eq(open(), false);
  let n = grants(ann); bob.reload({ crash: true }); await bob.join({ wait: 1000 }); await bob.say(true); await T.run(4000); eq([grants(ann) - n, open(), bob.A.state.openHand.length].join(), '0,false,0', 'taken back, then a crash: nobody is shown it again');
  bob.A.openHandGrant(1); await T.run(500); eq(open(), true); n = grants(ann); bob.cutLine(); await T.run(6000); eq([bob.A.net.status, open(), bob.A.state.openHand.join()].join(), 'in,true,1', 'a dropped line: open as before');
  n = grants(ann); bob.reload(); await bob.join({ wait: 1000 }); await T.run(4000); eq([grants(ann) - n, open(), bob.A.state.openHand.length].join(), '0,false,0', 'a reload closes it, on Ann\u2019s page too'); assert(bob.logged().some(l => /It is closed now/.test(l)), bob.logged().slice(-3).join(' | '));
});
test('v2.6.197 an aim at somebody else\u2019s card is there after every way back: a dropped line, a restart of the server, F5, F5 and Resume, a crash; one that points at a card that has left play is gone', async () => {
  for (const [way, back] of [['a dropped line', async (T, p) => { p.cutLine(); await T.run(6000); }], ['a restart of the server', async (T, p) => { T.pages.forEach(q => { q.cut = true; q.cutLine(); }); T.boot(); T.pages.forEach(q => { q.cut = false; }); await T.run(9000); }], ['F5', async (T, p) => { p.reload(); await p.join({ wait: 3000 }); }],
    ['F5 and Resume', async (T, p) => { p.reload(); p.A.resumeSaved(); await T.run(500); await p.join({ wait: 3000 }); }], ['a crash', async (T, p) => { p.reload({ crash: true }); await p.join({ wait: 3000 }); }]]) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob } = g, c = await ann.play(ann.names('hand')[0]); await T.run(2000); bob.A.setRTarget({ seat: 1, cid: c.id, who: 'Ann', name: c.name }, true); bob.A.schedulePush(); await T.run(2000); await back(T, bob); await T.run(2000);
    eq(bob.A.net.status, 'in', way); eq((bob.A.net.rtarget || {}).cid, c.id, way); eq((((ann.A.net.boards[2] || {}).pub || {}).target || {}).cid, c.id, way + ': and Ann sees it');
    bob.cutLine(); ann.A.move(ann.A.state.cards.get(c.id), 'ash', {}); ann.A.schedulePush(); await T.run(8000); eq(bob.A.net.rtarget, null, way + ', and then the card left play while the line was down');
  }
});
test('v2.6.197 Resume on the start card says whose seat it has opened, at which table, and how to get back to the others; a solo game says nothing of the kind', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; bob.reload(); bob.A.resumeSaved(); await T.run(300); assert(bob.logged().some(l => /This is your seat at the table bord \(Bob\), as this browser saved it\. Nobody else sees what you do here\. Menu \u2192 Play \u2192 Join game/.test(l)), bob.logged().slice(-2).join(' | ')); assert(bob.toasts.some(t => /Your seat at \u201cbord\u201d/.test(t)), bob.toasts.join(' | '));
  const cy = T.page('Cy'); await cy.deck(); cy.A.saveDirty = true; cy.reload(); cy.A.resumeSaved(); await T.run(300); assert(cy.A.state.cards.size > 0); assert(!cy.logged().some(l => /your seat at the table/i.test(l)));
});
test('v2.6.197 a match saved while one seat was in the middle of a move is loaded another evening as it was saved: the browser\u2019s own copy from an hour later that evening does not take the seat', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); bob.send({ t: 'draw' }); await T.run(30); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); assert(ann.logged().some(l => /middle of a move/.test(l)), 'set up: the host was told'); const at = T.srv.saves.get('fredag').players[1].pubOwn, up = at.cards.filter(c => c.zone === 'ready').length;
  bob.A.state.replHold = true; for (const n of bob.names('hand').slice(0, 2)) await bob.play(n); bob.A.state.pool = 15; bob.A.schedulePush(); await T.run(3600e3); bob.close(); ann.send({ t: 'closeRoom' }); await T.run(24 * 3600e3);
  const b2 = T.page('Bob', { local: bob.local }); await ann.create({}); ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(3000); await b2.join({ wait: 4000 }); eq([b2.A.state.pool, b2.names('ready').length].join(), [at.pool, up].join(), 'pool and table as in the save'); assert(b2.logged().some(l => /from the server\u2019s copy/.test(l))); b2.whole('loaded');
});
test('v2.6.197 a join that is answered after the player has laid a table on this screen is not taken: the online cards were saved over the solo game', async () => {
  const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'), solo = () => { const j = bob.local.getItem('elysium.game'); return j ? JSON.parse(j).cards.length : 0; }; bob.A.buildDeck({ name: 'solo', crypt: [{ name: 'Solo vampire', qty: 12 }], library: [{ name: 'Solo card', qty: 60 }] }); await T.run(61000); eq(solo(), 72);
  await ann.create({}); bob.fill({ mpPass: 'natt', mpRoom: 'bord' }); bob.A.mpJoin(); bob.A.startHotseat([{ name: 'Ute', deckText: 'Crypt (12)\n12 HotA\n\nLibrary (60)\n60 HotL' }, { name: 'Per', deckText: 'Crypt (12)\n12 HotB\n\nLibrary (60)\n60 HotM' }], 'structured');
  await T.run(3000); eq([bob.A.net.status, bob.A.localTable, bob.A.net.room, bob.A.net.roster.map(p => p.name).join('+')].join(), 'off,true,Hotseat,Ute+Per'); eq(T.room().players.map(p => p.name).join(), 'Ann', 'nor has the room heard of him'); await T.run(61000); eq(solo(), 72, 'the solo game is there');
  bob.A.leaveHotseat(); await bob.join({ wait: 1000 }); eq(bob.A.net.lobby, true, 'and a join of today is taken');
});
test('v2.6.197 the host loads a match from a lobby in which the others sit in another order: the aim is at the seat it was at, under the name of whoever has it', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g, up = bob.names('uncontrolled')[0]; await bob.raise(up); await T.run(1500); const c = bob.card(up); ann.A.setRTarget({ seat: 2, cid: c.id, who: 'Bob', name: up }, true); ann.A.schedulePush(); await T.run(1500); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(200); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
  const cleo = T.page('Cleo'); await ann.create({}); await cleo.join({}); await bob.join({ spect: true }); ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(3000); eq([(ann.A.net.rtarget || {}).cid, (ann.A.net.rtarget || {}).seat, (ann.A.net.rtarget || {}).who].join(), [c.id, 2, 'Bob'].join()); eq(cleo.A.net.spect, true); eq((((bob.A.net.boards[1] || {}).pub || {}).target || {}).seat, 2, 'and Bob sees it on his vampire');
});
test('v2.6.197 a watcher on an older server, which never takes a closed line off its list, is told at once that the name is taken, and does not go on trying for minutes', async () => {
  const g = await dealt({ board: 'structured' }), { T, eve } = g; eve.A.net.srvV = '2.6.56'; eve.ws.readyState = 3; eve.ws.onclose({}); await T.run(8000); eq(eve.A.net.status, 'off'); assert(eve.logged().some(l => /Could not rejoin the room/.test(l)), eve.logged().slice(-2).join(' | '));
});
test('v2.6.197 the tray after a way back holds the cards of the action under way and none of what has lain there, the other players\u2019 no more than one\u2019s own; and a card another player plays is in it whatever number it has at their seat', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g, tray = p => p.A.collectPlayed().map(x => (x.c.name || 'face down') + (x.who ? ' of ' + x.who : '')).sort().join(); for (const n of ann.names('hand').slice(0, 3)) await ann.play(n); await bob.play(bob.names('hand')[0]); await T.run(3000);
  for (const p of [ann, bob]) { p.A.snapshotPlayed(); for (const id of p.A.state.zones.ready) p.A.state.cards.get(id).actSt = 'resolved'; p.A.schedulePush(); } await T.run(3000); eq(tray(bob), '', 'set up: the action is over'); bob.reload(); await bob.join({ wait: 1000 }); await T.run(3000); eq(tray(bob), '', 'after the way back too'); eq(tray(ann), '', 'nor on Ann\u2019s page');
  const mine = new Set([...bob.A.state.cards.keys()]), n = ann.names('hand').find(x => mine.has(ann.card(x).id)); assert(n, 'set up: a card of hers with a number that one of his has'); await ann.play(n); await T.run(1500); eq(tray(bob), n + ' of Ann', 'the card she plays now');
});
test('v2.6.197 the host who loads a match sees the seat of a player who has not come yet, as a watcher does', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); await T.run(1500); const was = seen(eve, 2); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
  await ann.create({}); await eve.join({ spect: true }); ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(2000); eq(seen(eve, 2), was, 'the watcher'); eq(seen(ann, 2), was, 'the host'); eq(ann.A.net.boards[2].who, 'Bob'); T.quiet();
});
test('v2.6.197 with a seat and a solo game saved in one browser Resume asks which: the seat of a room that is long gone does not stand before the solo game for ever; and either one can be put away', async () => {
  const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'), save = () => { bob.A.saveDirty = true; return T.run(61000); }; await bob.deck(); bob.A.state.pool = 23; await save(); await ann.create({}); await bob.join(); for (const p of [ann, bob]) await p.deck(); ann.send({ t: 'seat', seat: 1 }); bob.send({ t: 'seat', seat: 2 }); await T.run(50); ann.send({ t: 'start' }); await T.run(4000); bob.close(); ann.send({ t: 'closeRoom' }); await T.run(24 * 3600e3); bob.boot();
  bob.A.resumeSaved(); await T.run(100); eq(bob.asked.length, 1, 'it asks'); const q = bob.asked[0]; assert(/your seat at \u201cbord\u201d \(Bob\), saved /.test(q.message) && /and a game of your own, saved /.test(q.message), q.message); eq([q.kind, q.okText, q.altText].join(' / '), 'choose / The seat at \u201cbord\u201d / My own game'); await q.answer(null); eq(bob.A.state.cards.size, 0, 'neither');
  bob.A.resumeSaved(); await T.run(100); await bob.asked[0].answer('alt'); await T.run(100); eq([bob.A.state.cards.size, bob.A.state.pool].join(), '72,23', 'the solo game'); bob.A.state.pool = 26; await save(); bob.reload(); bob.A.resumeSaved(); await T.run(100); await bob.asked[0].answer('alt'); await T.run(100); eq(bob.A.state.pool, 26, 'and the next day again, as it was left');
  bob.reload(); bob.A.resumeSaved(); await T.run(100); await bob.asked[0].answer('ok'); await T.run(100); eq(bob.names('hand').length, 7, 'or the seat'); bob.A.resetTable(); await T.run(100); assert(/copy of your seat at \u201cbord\u201d goes with it/.test(bob.asked[0].message), bob.asked[0].message); await bob.say(true); await T.run(100); eq(bob.local.getItem('elysium.game::bord::Bob'), null); bob.reload(); bob.A.resumeSaved(); await T.run(100); eq(bob.asked.length, 0, 'one is left, so there is nothing to ask'); eq(bob.A.state.pool, 26);
});
test('v2.6.197 a solo game that is begun while a lost table is still being called stays when the room turns out to be gone', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; bob.cut = true; bob.cutLine(); await T.run(4000); eq(bob.A.net.status, 're'); await bob.deck(); bob.A.state.pool = 12; ann.send({ t: 'closeRoom' }); await T.run(500); bob.cut = false; await T.run(20000); eq(bob.A.net.status, 'off'); eq([bob.A.state.cards.size, bob.A.state.pool].join(), '72,12', 'it lies there still'); eq(bob.local.getItem('elysium.game::bord::Bob'), null, 'and the entry of the lost seat is gone'); bob.reload(); bob.A.resumeSaved(); await T.run(100); eq([bob.A.state.cards.size, bob.A.state.pool].join(), '72,12');
});
test('v2.6.197 while a hand waits for the room\u2019s password the table reads how many cards it holds, not that it is empty', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g, n = () => ((ann.A.net.boards[2] || {}).pub || { counts: {} }).counts.hand; await bob.draw(2); await T.run(2000); eq(n(), 9); bob.session.removeItem('elysium.mphandkey'); bob.close({ crash: true }); bob.local.removeItem('elysium.game::bord::Bob'); bob.boot(); await bob.join({ pass: '', wait: 1000 }); await T.run(3000); eq(bob.asked.length, 1, 'set up: the question stands'); bob.A.state.pool = 29; bob.A.schedulePush(); await T.run(2000);
  eq([((ann.A.net.boards[2] || {}).pub || {}).pool, n()].join(), '29,9', 'his board goes out, with the nine'); await bob.asked[0].answer('natt'); await T.run(2000); eq(n(), 9); await bob.play(bob.names('hand')[0]); await T.run(2000); eq(n(), 8);
});
test('srv-2.6.57 a lobby whose last player has been moved to the watchers is closed when nobody is there any more, and not before; its name is free again, after a restart too', async () => {
  for (const restart of [false, true]) {
    const T = new Table(), ann = T.page('Ann'), rut = T.page('Rut'); await ann.create({}); T.room().refHash = T.room().passHash; rut.fill({ mpRef: true, mpRefPass: 'natt' }); await rut.join({ spect: true }); eq(rut.A.net.isRef, true); rut.send({ t: 'demote', name: 'Ann' }); await T.run(200); eq([T.room().players.length, T.room().watchers.length].join(), '0,2', 'set up');
    ann.close(); await T.run(25 * 60e3); assert(T.room(), 'the referee is there, and may give somebody a seat'); rut.close(); if (restart) { await T.run(3000); T.boot(); assert(T.room(), 'set up: the room came back from the disk'); } await T.run(25 * 60e3); eq(T.room(), undefined, restart ? 'after a restart' : 'nobody'); const cy = T.page('Cy'); await cy.create({}); eq(cy.A.net.lobby, true, 'the name is free');
  }
});
test('v2.6.197 a deck that is imported in a lobby which is then left does not cost the seat: the next join, on the same page, takes the match that has been loaded meanwhile as it was saved', async () => {
  for (const how of ['leaves', 'closed']) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); const hand = bob.hand(), n = bob.A.state.cards.size; for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
    const key = 'elysium.game::bord::Bob', old = JSON.stringify({ v: '2.6.197', t: T.clock.now - 86400000, salt: 'another', cards: [{ id: 'c1', name: 'BobL01', kind: 'lib', zone: 'hand' }], zones: { hand: ['c1'] } }); bob.local.setItem(key, old);
    await ann.create({}); await bob.join(); await bob.deck(); await T.run(1500); assert(T.room().players[1].game, 'set up: his deck is in the lobby'); bob.A.saveDirty = true; await T.run(61000); eq(bob.local.getItem(key), old, 'the empty felt of a lobby is nobody\u2019s: what this browser has saved of a seat in a room of that name stays'); if (how === 'closed') { ann.send({ t: 'closeRoom' }); await T.run(500); await ann.create({}); } else { bob.A.mpLeave(); await T.run(300); }
    ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(1000); await bob.join({ wait: 4000 }); eq([bob.A.state.cards.size, bob.hand(), bob.A.state.pool].join(), [n, hand, 24].join(), how + ': table, hand and pool'); eq([bob.seat.pub.pool, bob.sealed()].join(), [24, hand].join(), how + ': on the server too'); bob.whole(how);
  }
});
test('v2.6.197 a deck that is loaded in the middle of a match clears nothing before the server has taken it, and the server refuses it when decks are locked', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); eq(T.room().tournLock, true, 'set up: as every room of this client'); const hand = bob.hand(), n = bob.A.state.cards.size; await bob.deck(); await T.run(3000); assert(bob.toasts.some(t => /Decks are locked/.test(t))); eq([bob.A.state.cards.size, bob.hand(), bob.sealed(), bob.seat.pub.pool].join(), [n, hand, hand, 24].join(), 'everything stands, here and on the server');
  T.room().tournLock = false; await bob.deck(); await T.run(3000); eq(bob.names('hand').length, 7, 'where they are not locked it is a new deal'); eq([bob.A.state.cards.size, bob.A.state.pool].join(), '11,30'); bob.whole('dealt again');
});
test('v2.6.197 two tabs with one seat (a tab that is duplicated has the seat\u2019s token): the last one to open holds it, the other one lets go, says so and writes nothing; taken back it has what was played in between', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); const copy = makeStorage(); for (let i = 0; i < bob.session.length; i++) copy.setItem(bob.session.key(i), bob.session.getItem(bob.session.key(i))); const b2 = T.page('Bob', { local: bob.local, session: copy }); const n = T.room().players[1].game.lib.length, back = () => ann.got.filter(m => m.t === 'sys' && /Bob reconnected/.test(m.msg)).length;
  await b2.join({ pass: '', wait: 3000 }); await T.run(20000); eq([bob.A.net.status, b2.A.net.status].join(), 're,in'); eq(back(), 1, 'one coming back, not one every other second'); eq(bob.asked.length, 1); assert(/open in another window or tab now, and only one page can hold it/.test(bob.asked[0].message)); eq([bob.asked[0].okText, bob.asked[0].cancelText].join(), 'Take it here,Go on there'); eq(b2.hand(), bob.hand());
  await b2.draw(1); b2.A.state.pool = 19; b2.A.schedulePush(); await T.run(2000); eq(T.room().players[1].game.lib.length, n - 1); const hand = b2.hand(), entry = () => JSON.parse(bob.local.getItem('elysium.game::bord::Bob')).pool; b2.A.saveDirty = true; bob.A.saveDirty = true; await T.run(61000); eq(entry(), 19, 'the browser\u2019s copy is the one of the page that plays');
  await bob.asked[0].answer(true); await T.run(4000); eq([bob.A.net.status, bob.hand(), bob.A.state.pool].join(), ['in', hand, 19].join(), 'taken back, with the card and the pool of the other tab'); bob.whole('taken back'); eq([b2.A.net.status, b2.asked.length].join(), 're,1', 'and now the other one is asked'); await b2.asked[0].answer(false); await T.run(3000); eq([b2.A.net.status, b2.A.state.cards.size].join(), 'off,0', 'it goes'); eq(entry(), 19, 'and leaves the copy alone'); b2.close(); eq(entry(), 19); eq([bob.A.net.status, back()].join(), 'in,2'); T.quiet();
});
test('v2.6.197 a tab whose seat is open in another one writes that seat\u2019s entry no more, not when it closes either; what else lies on its felt is its own, and stays', async () => {
  const twin = (T, p) => { const s = makeStorage(); for (let i = 0; i < p.session.length; i++) s.setItem(p.session.key(i), p.session.getItem(p.session.key(i))); return T.page(p.name, { local: p.local, session: s }); }, pool = (p, k) => (JSON.parse(p.local.getItem(k) || '{}')).pool;
  { const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'); await ann.create({}); await bob.deck(); bob.A.state.pool = 12; bob.A.saveDirty = true; await T.run(61000); await bob.join(); await T.run(500); const n = bob.A.state.cards.size; assert(n > 60, 'set up: a solo game lies on the felt'); const two = twin(T, bob); await two.join(); await T.run(1000); eq(bob.asked.length, 1);
    bob.A.state.pool = 11; bob.A.saveDirty = true; await T.run(61000); eq(pool(bob, 'elysium.game'), 11, 'the solo game is saved while the question stands'); await bob.say(false); await T.run(500); eq([bob.A.net.status, bob.A.state.cards.size, bob.A.state.pool].join(), ['off', n, 11].join(), 'and lies there still'); bob.A.state.pool = 10; bob.close(); eq(pool(bob, 'elysium.game'), 10); eq(two.A.net.status, 'in'); }
  for (const pass of ['natt', '']) { const g = await dealt({ board: 'structured', pass }), { T, bob } = g; await midgame(g); await T.run(61000); const two = twin(T, bob), key = 'elysium.game::bord::Bob'; await two.join({ pass, wait: 4000 }); await two.draw(1); await two.play(two.names('hand')[0]); two.A.state.pool = 9; two.A.schedulePush(); await T.run(3000);
    const hand = two.hand(), n = two.A.state.cards.size; two.close(); eq(pool(bob, key), 9); bob.close(); eq(pool(bob, key), 9, 'the tab that closes last has no say'); await T.run(60000); const b = T.page('Bob', { local: bob.local }); await b.join({ pass, wait: 4000 }); eq([b.A.state.cards.size, b.hand(), b.A.state.pool].join(), [n, hand, 9].join(), 'a new tab, room ' + (pass ? 'with' : 'without') + ' a password'); b.whole('new tab'); }
});
test('v2.6.197 a tab whose line hung while its player went on in a duplicate takes what was played there, when it finds its line again; a line that was only gone changes nothing', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); bob.cut = true; bob.cutLine(); await T.run(30000); eq(bob.A.net.status, 're', 'set up'); const s = makeStorage(); for (let i = 0; i < bob.session.length; i++) s.setItem(bob.session.key(i), bob.session.getItem(bob.session.key(i))); const two = T.page('Bob', { local: bob.local, session: s });
  await two.join({ wait: 3000 }); await two.draw(1); await two.play(two.names('hand')[0]); two.A.state.pool = 9; two.A.schedulePush(); await T.run(8000); const hand = two.hand(), n = two.A.state.cards.size, now = () => [bob.A.state.pool, bob.seat.pubOwn.pool, bob.hand(), bob.A.state.cards.size].join('|');
  bob.cut = false; await T.run(20000); eq(bob.A.net.status, 'in'); eq(now(), [9, 9, hand, n].join('|'), 'the newer table, here and on the server'); bob.whole('the tab that hung'); assert(bob.logged().some(l => /from the server\u2019s copy\. It is newer than the one that was saved in this browser/.test(l))); eq(two.asked.length, 1, 'the duplicate is asked');
  const lib = T.room().players[1].game.lib, all = new Set([...bob.A.state.cards.values()].map(c => c.name).concat(lib)); eq(Array.from({ length: 60 }, (_, i) => 'BobL' + String(i + 1).padStart(2, '0')).filter(x => !all.has(x)).join(), '', 'no card is nowhere');
  const h = await dealt({ board: 'structured' }), b = h.bob; await midgame(h); b.cut = true; b.cutLine(); await h.T.run(15000); b.A.state.pool = 17; b.A.state.replHold = true; b.A.schedulePush(); await b.play(b.names('hand')[0]); const want = [b.hand(), b.A.state.cards.size].join('|'); b.cut = false; await h.T.run(20000); eq([b.A.net.status, b.A.state.pool, b.seat.pubOwn.pool].join(), 'in,17,17', 'what was done while the line was gone stands'); eq([b.hand(), b.A.state.cards.size].join('|'), want);
});
test('v2.6.197 a seat that was given back while the room was gone, or the server away, leaves no mark: the page saves its next game again', async () => {
  for (const how of ['closed', 'away']) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); const s = makeStorage(); for (let i = 0; i < bob.session.length; i++) s.setItem(bob.session.key(i), bob.session.getItem(bob.session.key(i))); const two = T.page('Bob', { local: bob.local, session: s }); await two.join({ wait: 3000 }); eq(bob.asked.length, 1);
    if (how === 'closed') { ann.send({ t: 'closeRoom' }); await T.run(500); await bob.say(true); await T.run(3000); } else { bob.cut = true; await bob.say(true); await T.run(9000); bob.A.mpLeave(); await T.run(100); } eq([bob.A.net.status, bob.A.net.moved | 0, bob.A.net.downAt | 0].join(), 'off,0,0', how);
    await bob.deck(); bob.A.state.pool = 11; bob.A.saveDirty = true; await T.run(61000); eq((JSON.parse(bob.local.getItem('elysium.game') || '{}')).pool, 11, how + ': the next game is saved');
  }
});
test('v2.6.197 a seat that is laid anew over a solo game does not bring back the others\u2019 old cards into the tray', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); for (const n of ann.names('hand').slice(0, 3)) await ann.play(n); await T.run(3000); bob.A.snapshotPlayed(); eq(bob.A.collectPlayed().length, 0, 'set up: seen and cleared'); bob.cut = true; bob.cutLine(); await T.run(4000); await bob.deck(); await T.run(3000); bob.cut = false; await T.run(20000);
  eq(bob.A.net.status, 'in'); eq(bob.A.collectPlayed().map(x => x.who + ' ' + x.c.name).join(), '', 'the tray stays empty'); bob.whole('back');
});
test('v2.6.197 a table that was opened with Resume is as old as its save until its seat is taken, and as new as the clock from then on, or when another table is laid', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g, key = 'elysium.game::bord::Bob', at = k => T.clock.now - JSON.parse(bob.local.getItem(k)).t; await midgame(g); bob.reload(); await T.run(30000); bob.A.resumeSaved(); bob.A.saveDirty = true; await T.run(61000); assert(at(key) > 90000, 'two minutes on the start screen do not make it younger: ' + at(key));
  await bob.join({ wait: 3000 }); await bob.draw(1); bob.A.saveDirty = true; await T.run(61000); assert(at(key) < 62000, 'the seat is taken: from now on it is the table of this moment: ' + at(key)); bob.reload(); await T.run(200000); bob.A.resumeSaved(); await bob.deck(); bob.A.saveDirty = true; await T.run(61000); assert(at('elysium.game') < 62000, 'a game that is laid over it has its own age: ' + at('elysium.game')); assert(JSON.parse(bob.local.getItem(key)).cards.length < 40, 'and its own name');
});
test('v2.6.197 the browser\u2019s copy says which sealed hand it was made beside, however the page came by that hand; and when the server still has that one and it does not open here, the hand is the copy\u2019s, though another page has sent boards since', async () => {
  const key = 'elysium.game::bord::Bob', KEY = 'elysium.mphandkey';
  for (const way of ['opened at the join', 'opened by the question', 'from this browser\u2019s own copy', 'opened with Resume', 'the seat moved to another tab']) {
    const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); await T.run(3000); const hand = bob.hand(), keep = () => { bob.A.saveDirty = true; bob.A.flushSave(); }, dies = () => { bob.close({ crash: 1 }); bob.boot(); };
    if (way === 'opened at the join') { dies(); bob.local.removeItem(key); await bob.join({ wait: 60 }); eq(bob.hand(), hand, 'set up'); keep(); dies(); }
    if (way === 'opened by the question') { dies(); bob.local.removeItem(key); bob.session.removeItem(KEY); await bob.join({ pass: '', wait: 2000 }); eq(bob.asked[0].okText, 'Open my hand', 'set up'); await bob.asked[0].answer('natt'); keep(); dies(); }
    if (way === 'from this browser\u2019s own copy') { bob.reload(); bob.session.removeItem(KEY); await bob.join({ pass: '', wait: 3000 }); eq(bob.asked.map(q => q.okText).join(), 'Keep the copy', 'set up'); keep(); dies(); }
    if (way === 'opened with Resume') { bob.reload(); await bob.A.resumeSaved(); await T.run(100); keep(); dies(); }
    if (way === 'the seat moved to another tab') { keep(); bob.session.removeItem(KEY); Object.assign(bob.A.net, { escrowKey: null, _escrowKeyFor: null, pass: '' }); const two = duplicate(T, bob); await two.join({ pass: '', wait: 3000 }); eq(two.hand(), hand, 'set up'); two.A.state.pool = 7; two.A.schedulePush(); await T.run(2000); two.close({ crash: 1 }); bob.local.removeItem(key); await bob.say(true); await T.run(4000); eq([bob.hand(), bob.A.state.pool].join(), hand + ',7', way); continue; }
    eq(JSON.parse(bob.local.getItem(key)).seal, bob.seat.handBlob.slice(-44), way); bob.seat.pubLine = T.clock.now + 1000; bob.session.removeItem(KEY); await bob.join({ pass: '', wait: 3000 }); eq(bob.hand(), hand, way + ': back'); assert(!bob.asked.some(q => q.okText === 'Open my hand'), way); bob.whole(way);
  }
});
test('v2.6.197 a seat whose hand is still sealed is not saved in the browser, by the clock or at the closing: the entry that has the hand stands', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g, key = 'elysium.game::bord::Bob', inHand = () => JSON.parse(bob.local.getItem(key)).zones.hand.length; await midgame(g); bob.reload(); const e = JSON.parse(bob.local.getItem(key)), n = e.zones.hand.length; e.t -= 9000000; assert(e.seal && T.room().players[1].handBlob.endsWith(e.seal), 'the entry says which sealed hand it was made beside'); e.seal = 'A'.repeat(44); bob.local.setItem(key, JSON.stringify(e)); assert(n > 0, 'set up'); bob.session.removeItem('elysium.mphandkey');
  await bob.join({ pass: '', wait: 3000 }); eq(bob.names('hand').length, 0, 'sealed'); bob.A.saveDirty = true; await T.run(61000); eq(inHand(), n, 'by the clock'); bob.close(); eq(inHand(), n, 'at the closing');
});
test('v2.6.197 a hand that somebody has played on while this page still waits for the password is the one that is opened', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); bob.reload({ crash: 1 }); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: '', wait: 3000 }); eq(bob.asked.length, 1); const keys = bob.A.ESC.deriveKeys('natt', new TextEncoder().encode(T.room().escrowSalt)); T.show('BobL33');
  T.room().players[1].handBlob = bob.A.ESC.encrypt(keys, JSON.stringify([{ id: 'c777', name: 'BobL33', kind: 'lib' }])); bob.cutLine(); await T.run(6000); await bob.asked[0].answer('natt'); await T.run(500); eq(bob.hand(), 'BobL33', 'the newest copy');
});
test('v2.6.197 the hand\u2019s key is of one match: it goes with the seat, and one that a crash has left behind opens and seals nothing in another room', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); assert(bob.session.getItem('elysium.mphandkey'), 'set up'); const left = bob.session.getItem('elysium.mphandkey'); bob.A.mpLeave(); await T.run(100); eq(bob.session.getItem('elysium.mphandkey'), null, 'gone with the seat'); for (const p of [eve, ann]) { p.A.mpLeave(); await T.run(100); }
  bob.session.setItem('elysium.mphandkey', left); await ann.create({}); await bob.join(); await ann.deck(); await bob.deck(); ann.send({ t: 'seat', seat: 1 }); bob.send({ t: 'seat', seat: 2 }); await T.run(50); ann.send({ t: 'start' }); await T.run(4000); eq(bob.sealed(), bob.hand(), 'sealed with this match\u2019s own key');
});
test('v2.6.197 a key that was made in the lobby does not seal the hand of a match that is loaded into it: the page asks for the password instead', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; bob.A.state.replHold = true; for (const n of bob.names('hand')) await bob.play(n); await T.run(3000); eq(bob.sealed(), null, 'set up: an empty hand'); ann.send({ t: 'saveMatch', name: 'f' }); await T.run(100); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
  await ann.create({}); await bob.join(); await T.run(500); bob.reload(); await bob.join({ pass: '', wait: 1000 }); eq(bob.A.net.passOk, false, 'set up: back by the token, no word typed'); ann.send({ t: 'loadMatch', name: 'f' }); await T.run(3000); eq([bob.A.net.lobby, bob.names('hand').length, bob.asked.length].join(), 'false,0,0'); await bob.draw(1); await T.run(3000);
  eq(bob.asked.map(q => q.okText).join(), 'Keep the copy'); await bob.asked[0].answer('natt'); await T.run(3000); eq(bob.sealed(), bob.hand(), 'and what is kept opens with the room\u2019s password');
});
test('v2.6.197 a player whom the host moves to the watchers in a lobby keeps the solo game that lay on the felt, and an autosave from later on the evening of a save does not go before the save when it is loaded', async () => {
  const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'); await bob.deck(); bob.A.state.pool = 23; bob.A.saveDirty = true; await T.run(61000); await ann.create({}); await bob.join(); ann.send({ t: 'demote', name: 'Bob' }); await T.run(500); eq(bob.A.net.spect, true); eq((JSON.parse(bob.local.getItem('elysium.game') || '{}')).pool, 23);
  const g = await dealt({ board: 'structured' }), b = g.bob; await midgame(g); g.ann.send({ t: 'saveMatch', name: 'fredag' }); await g.T.run(200); b.A.state.pool = 10; b.A.schedulePush(); await g.T.run(3000); b.reload(); g.eve.A.mpLeave(); g.ann.send({ t: 'closeRoom' }); await g.T.run(600000); await g.ann.create({}); b.A.resumeSaved(); await b.join({ wait: 500 }); g.ann.send({ t: 'loadMatch', name: 'fredag' }); await g.T.run(3000); eq([b.A.net.status, b.A.state.pool].join(), 'in,24', 'the match as it was saved');
});
test('v2.6.197 a reload in the very moment of a change, over a line that takes its time: the browser\u2019s copy counts, with the log and what the turn has used; and a page that closes sends its last half second and the line of its burst', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); bob.A.log('a line of mine'); bob.A.state.phaseUsed.influence = 3; bob.A.bumpPool(-1); bob.A.bumpPool(-1); await T.run(700); bob.A.bumpPool(-1); assert(bob.logged().some(l => /a line of mine/.test(l)), 'set up'); bob.reload(); await T.run(300);
  eq([bob.seat.pubOwn.pool, ((ann.A.net.boards[2] || {}).pub || {}).pool].join(), '21,21', 'the server and the others have the last tick'); assert(ann.logged().some(l => /pool 24 . 21/.test(l)), 'and can read it: ' + ann.logged().slice(-3).join(' | '));
  bob.seat.pubAt += 900; await bob.join({ wait: 3000 }); eq(bob.A.state.pool, 21); assert(bob.logged().some(l => /as this browser saved it\./.test(l)), 'from the browser: ' + bob.logged().slice(-2).join(' | ')); assert(bob.logged().some(l => /a line of mine/.test(l)), 'the log is there'); assert(bob.logged().some(l => /^Pool: 2\d . 21\./.test(l)), 'with the burst\u2019s own line: ' + bob.logged().filter(l => /Pool/.test(l)).join(' | ')); eq(bob.A.state.phaseUsed.influence, 3, 'and what the turn has used'); bob.whole('back'); T.quiet();
});
test('v2.6.197 a player whom the host has moved to the watchers, and whose page was never given the password, does not guess at it when the line drops: they are told, and no wrong password is counted', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; bob.reload(); await bob.join({ pass: '', wait: 3000 }); await bob.say('natt'); bob.reload(); await bob.join({ pass: '', wait: 3000 }); eq(bob.A.net.pass || '', '', 'set up: here by the seat\u2019s token and the tab\u2019s key'); ann.send({ t: 'demote', name: 'Bob' }); await T.run(500); eq(bob.A.net.spect, true); bob.cutLine(); await T.run(10000);
  eq(bob.A.net.status, 'off'); assert(bob.logged().some(l => /has not been given the room\u2019s password, so it cannot come back by itself\. Join again to go on watching/.test(l)), bob.logged().slice(-2).join(' | ')); eq([...T.srv.ipFails.values()].reduce((n, x) => n + (Array.isArray(x) ? x.length : 0), 0), 0, 'no strike');
});
test('v2.6.197 a hand that still waits for its password when the seat moves to another tab is not wiped when it is taken back', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); const hand = bob.hand(); bob.close({ crash: 1 }); bob.local.removeItem('elysium.game::bord::Bob'); bob.session.removeItem('elysium.mphandkey'); bob.boot(); await bob.join({ pass: '', wait: 3000 }); assert(bob.seat.handBlob && bob.A.net.sealed, 'set up');
  const s = makeStorage(); for (let i = 0; i < bob.session.length; i++) s.setItem(bob.session.key(i), bob.session.getItem(bob.session.key(i))); const two = T.page('Bob', { local: bob.local, session: s }); await two.join({ pass: '', wait: 300 }); two.close({ crash: 1 }); await T.run(500); for (const q of bob.asked.filter(x => x.title === 'Your seat')) await q.answer(true); await T.run(4000);
  assert(bob.seat.handBlob, 'the server\u2019s copy stands'); for (const q of bob.asked.slice()) await q.answer('natt'); await T.run(2000); eq(bob.hand(), hand); bob.whole('taken back');
});
const duplicate = (T, p) => { const s = makeStorage(); for (let i = 0; i < p.session.length; i++) s.setItem(p.session.key(i), p.session.getItem(p.session.key(i))); return T.page(p.name, { local: p.local, session: s }); };   // "duplicate tab": the same browser, and the tab's own storage copied
test('v2.6.197 who goes on without a copy of the hand has none: the old one leaves the server with the first change of the hand, so the host who saves is told and nobody gets last week\u2019s hand back; after a crash this browser\u2019s counts', async () => {
  for (const way of ['save', 'crash', 'lost']) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); const old = bob.seat.handBlob; bob.reload(); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: '', wait: 3000 }); eq(bob.asked.map(q => q.okText).join(), 'Keep the copy', 'set up'); await bob.asked[0].answer(null); await T.run(1000); bob.A.schedulePush(); await T.run(2000); assert(bob.seat.handBlob, 'the hand is still the one that the server has: it stays');
    bob.A.state.replHold = true; await bob.play(bob.names('hand')[0]); await bob.draw(1); await T.run(3000); const hand = bob.hand(); eq(hand.split(',').length, 7, 'as many as before: a count tells nothing'); eq(bob.seat.handBlob, undefined, 'gone with the first change'); eq(bob.asked.length, 0, 'not asked again');
    if (way === 'lost') { bob.seat.handBlob = old; bob.cutLine(); await T.run(6000); eq(bob.A.net.status, 'in'); eq(bob.seat.handBlob, undefined, 'the word was lost with the line: it is said again'); continue; }
    if (way === 'save') { ann.toasts.length = 0; ann.send({ t: 'saveMatch', name: 'f' }); await T.run(100); assert(ann.toasts.some(t => /Bob/.test(t) && /hand/.test(t)), 'the host is told: ' + ann.toasts.join(' | ')); }
    else { await T.run(61000); bob.reload({ crash: 1 }); await bob.join({ wait: 4000 }); eq(bob.hand(), hand, 'with the password typed'); eq(bob.sealed(), hand, 'and there is a copy again'); bob.whole(way); }
  }
});
test('v2.6.197 Resume, and a card is laid out of the hand before the player has joined: when the server\u2019s board is the newer one the card is in the hand again (it lay on the table that is thrown away, and was nowhere), also after one more reload', async () => {
  for (const pass of ['', 'natt']) for (const again of [false, true]) {
    const at = (pass ? 'with' : 'without') + ' a password' + (again ? ', F5 between' : ''), g = await dealt({ board: 'structured', pass }), { T, bob } = g; await midgame(g); await T.run(61000); bob.A.state.pool = 20; bob.A.schedulePush(); await T.run(3000); const hand = bob.hand(); bob.reload({ crash: 1 });
    await bob.A.resumeSaved(); await T.run(500); const x = bob.names('hand')[0]; bob.A.move(bob.card(x), 'ready', { faceDown: false }); T.show(x); bob.A.saveDirty = true; await T.run(61000); eq(bob.names('ready').includes(x), true, 'set up'); if (again) { bob.reload(); await T.run(100); await bob.A.resumeSaved(); await T.run(500); }
    await bob.join({ pass, wait: 4000 }); eq([bob.A.net.status, bob.hand(), bob.A.state.pool].join(), ['in', hand, 20].join(), at); bob.whole(at);
  }
});
test('v2.6.197 a room without a password: a duplicate that found no hand has published none, and the first tab, taken back, still has its own', async () => {
  const g = await dealt({ board: 'structured', pass: '' }), { T, bob } = g; await midgame(g); const hand = bob.hand(), two = duplicate(T, bob); bob.local.removeItem('elysium.game::bord::Bob'); await two.join({ pass: '', wait: 3000 }); two.A.schedulePush(); await T.run(2000); eq([two.hand(), T.room().players[1].pub.counts.hand].join(), ',0', 'set up'); bob.local.removeItem('elysium.game::bord::Bob'); await bob.say(true); await T.run(4000); eq([bob.A.net.status, bob.hand()].join(), ['in', hand].join()); bob.whole('taken back');
});
test('v2.6.197 "Take it here" after the other tab has played on and closed: the first tab takes what that one saved; in a room without a password nobody else has the hand', async () => {
  for (const pass of ['natt', '']) for (const played of [true, false]) {
    const g = await dealt({ board: 'structured', pass }), { T, bob, eve } = g, at = (pass ? 'with' : 'without') + ' a password, ' + (played ? 'played on' : 'nothing done') + ': '; await midgame(g); await T.run(3000); const own = bob.hand(), two = duplicate(T, bob); await two.join({ pass, wait: 3000 });
    if (played) { await two.draw(1); await two.play(two.names('hand')[0]); two.A.state.pool = 9; two.A.schedulePush(); await T.run(4000); } const want = played ? two.hand() : own, was = seen(eve, 2); two.close(); await T.run(5000); await bob.say(true); await T.run(4000);
    eq(bob.A.net.status, 'in', at); eq(bob.hand(), want, at + 'the hand'); eq(bob.A.state.pool, played ? 9 : 24, at + 'the pool'); eq(seen(eve, 2), was, at + 'the board the others see'); bob.whole(at + 'taken back'); T.quiet(at);
  }
});
test('v2.6.197 a page that dies in a room without a password: the board is the server\u2019s, and the hand is what this browser last knew, less what has been played since; with nothing saved the log says why it is gone', async () => {
  const g = await dealt({ board: 'structured', pass: '' }), { T, bob, eve } = g; await midgame(g); await T.run(61000); bob.A.state.replHold = true; const kept = bob.names('hand'), was = bob.names('hand').length; await bob.play(kept[0]); bob.A.state.replHold = false; await bob.draw(1); await T.run(3000); const n = bob.names('hand').length, board = seen(eve, 2);
  bob.reload({ crash: 1 }); await bob.join({ pass: '', wait: 4000 }); eq(bob.hand(), kept.slice(1).sort().join(), 'without the one that lies on the table, and without the one drawn since'); assert(n > kept.length - 1); eq(seen(eve, 2), board, 'the others see the board they saw'); const line = () => bob.logged().filter(l => /back at your seat/.test(l)).slice(-1)[0];
  assert(line().includes((was - 1) + ' in your hand, from the server\u2019s copy') && /keeps no hand in a room without a password: yours is as this browser last knew it\. The table had counted \d cards in it\./.test(line()), line()); bob.whole('after the crash'); T.quiet();
  bob.local.clear(); bob.reload({ crash: 1 }); await bob.join({ pass: '', wait: 4000 }); eq(bob.hand(), ''); assert(/so your \d cards could not come back\./.test(line()), line());
});
test('v2.6.197 a page that goes out of sight is saved at once, with the hand and the log: a phone may throw it away without a word; not when the seat is another page\u2019s now, nor with autosave off', async () => {
  const g = await dealt({ board: 'structured', pass: '' }), { T, bob } = g, hide = p => { p.A.__doc.hidden = true; p.A.__fire('visibilitychange'); }, KEY = 'elysium.game::bord::Bob'; await midgame(g); eq(bob.local.getItem(KEY), null, 'set up: the minute has not passed'); const hand = bob.hand(); hide(bob); assert(bob.local.getItem(KEY), 'saved');
  await T.run(20000); bob.reload({ crash: 1 }); await bob.join({ pass: '', wait: 4000 }); eq(bob.hand(), hand); assert(/as this browser saved it/.test(bob.logged().find(l => /back at your seat/.test(l))), 'log and all'); bob.whole('back');
  const two = duplicate(T, bob); await two.join({ pass: '', wait: 3000 }); await two.draw(1); await T.run(1000); two.A.__fire('beforeunload'); const e = bob.local.getItem(KEY); bob.A.saveDirty = true; hide(bob); eq(bob.local.getItem(KEY), e, 'the page that has lost the seat writes nothing'); two.A.autoSaveMode = 'off'; bob.local.removeItem(KEY); two.A.saveDirty = true; hide(two); eq(bob.local.getItem(KEY), null, 'autosave off');
});
test('v2.6.197 back by F5, and a card played a moment later: it stays on the table when the page then dies (what was saved as the first page closed is not of that moment any more)', async () => {
  for (const wait of [300, 2500, 9000]) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); await T.run(5000); bob.reload(); await bob.join({ pass: '', wait: 300 }); await T.run(wait); bob.A.state.replHold = true; const n = bob.names('hand')[0]; await bob.play(n); await T.run(4000); assert(JSON.parse(seen(ann, 2)).some(c => c.name === n), 'set up: the table has seen it'); await T.run(20000);
    bob.reload({ crash: 1 }); await bob.join({ pass: '', wait: 4000 }); eq(bob.names('ready').includes(n) + ',' + bob.names('hand').includes(n), 'true,false', wait + ' ms after the way back'); bob.whole('after ' + wait);
  }
});
test('v2.6.197 a slip in the Join dialog of a tab that comes in by its token and has no key: the word is tried on the hand the server has, and nothing is sealed with another one', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); await T.run(61000); bob.reload(); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: 'nat', wait: 3000 }); const hand = bob.hand(); eq(hand.split(',').length, 7, 'this browser\u2019s copy');
  eq(bob.asked.length, 1); assert(/^The copy that the server has does not open with the password this page was given\./.test(bob.asked[0].message), bob.asked[0].message); eq(bob.sealed('natt'), hand, 'the server\u2019s copy stands'); await bob.say('natt'); await bob.draw(1); await T.run(2000); eq(bob.asked.length, 0); eq(bob.sealed('natt'), bob.hand(), 'and follows, with the right word');
});
test('v2.6.197 a combat under way, and a side reloads: its Stage has both combatants from the shared counters, and its player may speak at once (until then they were drawn as a watcher, and the table waited for a word that could not be said)', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; ann.send({ t: 'setHelperPolicy', policy: { allowLocal: false, settings: { on: true, guide: true, resBlock: true, resVote: true, resCombat: true } } }); await midgame(g); const mine = ann.names('uncontrolled')[0]; await ann.raise(mine); ann.send({ t: 'pass' }); await T.run(500); eq(bob.A.net.turnSeat, 2, 'set up: Bob\u2019s turn'); const c = [bob.card(bob.names('ready')[0]), ann.card(mine)];
  bob.A.avrOpen('combat'); await T.run(300); [bob, ann].forEach((p, i) => p.A.avrDuelAnnounce(c[i].id, c[i].name)); await T.run(1500); const fight = p => { const f = (p.A.STG.act() || {}).fight; return f ? [f.a.seat, f.a.name, f.b.seat, f.b.name].join() : 'none'; }, want = [2, c[0].name, 1, c[1].name].join();
  for (const p of [ann, bob]) { p.reload(); await p.join({ pass: '', wait: 3000 }); eq(p.A.avr.mode, 'combat'); eq(fight(p), want, p.name + '\u2019s Stage'); const V = p.A.STG.model(); assert(V && />To the strikes</.test(V.html), p.name + ': ' + JSON.stringify(V)); }
  ann.A.STG.do('fPass'); await T.run(500); bob.A.STG.do('fPass'); await T.run(1500); eq([ann, bob].map(p => p.A.avr.ph).join(), '3,3', 'both have passed: on to the strikes');
});
test('v2.6.197 a player goes on at another device while the first page has lost its line: back at the first one, by a reload or by itself, the seat is as the other left it (the first page had saved its old table with the time of the saving)', async () => {
  for (const knows of [true, false]) {
    const g = await dealt({ board: 'structured' }), { T, bob, ann } = g; await midgame(g); await T.run(3000); bob.cut = true; if (knows) bob.cutLine(); else { const k = bob.ws.conn; k.sock.destroyed = true; T.srv.conns.delete(k); T.srv.connClosed(k); } await T.run(20000);
    const b = T.page('Bob', { owner: 'Bob' }); await b.join({ wait: 3000 }); await b.play(b.names('hand')[0]); await b.draw(1); b.A.state.pool = 9; b.A.schedulePush(); await T.run(4000); const want = b.hand(), was = seen(ann, 2); b.close(); await T.run(1000);
    bob.reload(); bob.cut = false; await T.run(1500); await bob.join({ wait: 4000 }); if (bob.A.net.status !== 'in') await bob.join({ wait: 4000 }); const how = knows ? 'it knew' : 'it did not know'; eq(bob.A.state.pool, 9, how); eq(bob.hand(), want, how); eq(seen(ann, 2), was, how); bob.whole(how); T.quiet();
  }
});
test('v2.6.197 a room without a password, and the player looks in from another device, which has no hand: back at the first one the hand is there, by a reload and also when the page finds its line again by itself (it was refused, and threw its table and the browser\u2019s copy away, the only one there was)', async () => {
  for (const pass of ['', 'natt']) for (const f5 of [true, false]) {
    const at = (pass ? 'with' : 'without') + ' a password, ' + (f5 ? 'F5' : 'by itself'), g = await dealt({ board: 'structured', pass }), { T, bob } = g; await midgame(g); await T.run(61000); const hand = bob.hand(); bob.cut = true; bob.cutLine(); await T.run(8000);
    const b = T.page('Bob', { owner: 'Bob' }); await b.join({ pass, wait: 3000 }); eq(b.names('hand').length, pass ? 7 : 0, at); b.close(); await T.run(2000); if (f5) { bob.reload(); bob.cut = false; await T.run(500); } else { bob.cut = false; await T.run(20000); eq(bob.A.net.status, 'off', at + ': the seat was taken by name'); eq(bob.A.state.cards.size, 0); assert(bob.logged().some(l => /Your seat at this table is no longer kept/.test(l)), bob.logged().slice(-1)[0]); }
    assert(bob.local.getItem('elysium.game::bord::Bob'), at + ': the copy is there'); bob.fill({ mpRoom: '' }); bob.A.openMP('join'); eq(bob.A.__doc._ids.mpRoom.value, 'bord', at + ': and the room is filled in'); await bob.join({ pass, wait: 4000 }); eq(bob.hand(), hand, at); bob.whole(at);
  }
});
test('v2.6.197 a page that only waits for its line does not write over what a later page of the same browser has saved of the seat', async () => {
  const g = await dealt({ board: 'structured', pass: '' }), { T, bob } = g, KEY = 'elysium.game::bord::Bob'; await midgame(g); await T.run(3000); bob.cut = true; bob.cutLine(); await T.run(5000); const two = T.page('Bob', { local: bob.local }); await two.join({ pass: '', wait: 3000 }); await two.draw(2); two.A.state.pool = 9; await T.run(61000); const line = JSON.parse(bob.local.getItem(KEY)).line; eq(JSON.parse(bob.local.getItem(KEY)).pool, 9, 'set up: the later page has saved');
  bob.A.saveDirty = true; await T.run(61000); bob.A.__fire('beforeunload'); const e = JSON.parse(bob.local.getItem(KEY)); eq([e.line, e.pool].join(), [line, 9].join(), 'not by the minute, nor at the closing');
});
test('v2.6.197 the server is started again in the middle of a combat: it goes on where it was, on both pages, and the next write does not begin another one', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; ann.send({ t: 'setHelperPolicy', policy: { allowLocal: false, settings: { on: true, guide: true, resBlock: true, resVote: true, resCombat: true } } }); await midgame(g); const mine = ann.names('uncontrolled')[0]; await ann.raise(mine); ann.send({ t: 'pass' }); await T.run(500); const c = [bob.card(bob.names('ready')[0]), ann.card(mine)];
  bob.A.avrOpen('combat'); await T.run(300); [bob, ann].forEach((p, i) => p.A.avrDuelAnnounce(c[i].id, c[i].name)); await T.run(300); ann.send({ t: 'tally', mode: 'combat', ph: 3 }); await T.run(4000); for (const p of [ann, bob]) { p.cut = true; p.cutLine(); } T.boot(); ann.cut = bob.cut = false; await T.run(15000); const see = p => [p.A.avr.mode, p.A.avr.ph, Object.keys(p.A.avr.duel || {}).join('+'), (p.A.STG.act() || {}).step].join();
  eq([ann, bob].map(see).join(' '), 'combat,3,1+2,fight combat,3,1+2,fight'); bob.send({ t: 'tally', mode: 'combat', a: 1 }); await T.run(500); eq(T.room().tally.ph, 3, 'a partial write keeps the step'); eq(Object.keys(T.room().tally.duel).join('+'), '1+2', 'and both combatants');
});
test('v2.6.197 a line that hung without a word, and the seat was played in a duplicate meanwhile: when the first page notices, long after, it takes the seat as the duplicate left it', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); await T.run(3000); const w = bob.ws, down = w.down.bind(w); w.hear = () => {}; w.down = () => {}; await T.run(20000); const two = duplicate(T, bob); await two.join({ pass: '', wait: 3000 });
  for (let i = 0; i < 3; i++) { await two.play(two.names('hand')[0]); await two.draw(1); await T.run(1000); } two.A.state.pool = 9; two.A.schedulePush(); await T.run(2500); const want = two.hand(), was = seen(g.eve, 2); w.down = down; down(); await T.run(8000); eq(bob.A.net.status, 'in'); eq(bob.A.state.pool, 9); eq(bob.hand(), want); eq(seen(g.eve, 2), was, 'the table never saw the old one'); bob.whole('back');
});
test('v2.6.197 the hand alone changes a moment after a save, and the page dies: the server\u2019s copy counts, though its board tells the same as the saved one (a card lay in the hand and in the library, and one was gone)', async () => {
  for (const after of [500, 3500]) {
    const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); await T.run(20000); bob.A.saveDirty = true; bob.A.__doc.hidden = true; bob.A.__fire('visibilitychange'); bob.A.__doc.hidden = false; assert(bob.local.getItem('elysium.game::bord::Bob'), 'set up: saved'); await T.run(after);
    bob.A.returnToPile(bob.card(bob.names('hand')[0]), 'bottom'); await T.run(20); await bob.draw(1); await T.run(20000); const hand = bob.hand(); bob.reload({ crash: 1 }); await bob.join({ pass: '', wait: 5000 }); eq(bob.hand(), hand, after + ' ms after the save'); const lib = T.room().players[1].game.lib; eq(bob.names('hand').filter(n => lib.includes(n)).join(), '', 'no card is in both'); bob.whole('' + after);
  }
});
test('v2.6.197 a combat, and the line of one side blinks while the other one says its word: whoever comes back may speak; and counters that were closed meanwhile are closed on that page too', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; ann.send({ t: 'setHelperPolicy', policy: { allowLocal: false, settings: { on: true, guide: true, resBlock: true, resVote: true, resCombat: true } } }); await midgame(g); const mine = ann.names('uncontrolled')[0]; await ann.raise(mine); ann.send({ t: 'pass' }); await T.run(500); const c = [bob.card(bob.names('ready')[0]), ann.card(mine)];
  bob.A.avrOpen('combat'); await T.run(300); [bob, ann].forEach((p, i) => p.A.avrDuelAnnounce(c[i].id, c[i].name)); await T.run(1500); ann.cutLine(); await T.run(100); bob.A.STG.do('fPass'); await T.run(6000); eq(ann.A.net.status, 'in'); const V = ann.A.STG.model(); assert(V && />To the strikes</.test(V.html), JSON.stringify(V)); ann.A.STG.do('fPass'); await T.run(1500); eq([ann, bob].map(p => p.A.avr.ph).join(), '3,3', 'on to the strikes');
  ann.cutLine(); await T.run(100); bob.send({ t: 'tally', mode: null, a: 0, b: 0, ph: 0, rd: 1 }); await T.run(6000); eq([ann, bob].map(p => p.A.avr.mode).join(), ',', 'closed on both');
});
test('v2.6.197 a room without a password and a hand that is really empty: what had left it in the other tab does not come back', async () => {
  const g = await dealt({ board: 'structured', pass: '' }), { T, bob } = g; await midgame(g); await T.run(3000); const two = duplicate(T, bob); bob.A.__doc.hidden = true; bob.A.saveDirty = true; bob.A.__fire('visibilitychange'); const three = two; await three.join({ pass: '', wait: 3000 }); eq(three.names('hand').length, 7, 'set up: the duplicate has the hand'); three.A.state.replHold = true;
  const h = three.names('hand'); for (const n of h.slice(1)) await three.play(n); three.A.returnToPile(three.card(h[0]), 'bottom'); await T.run(4000); eq(three.names('hand').length, 0); three.A.__doc.hidden = true; three.A.saveDirty = true; three.A.__fire('visibilitychange'); await T.run(500); await bob.say(true); await T.run(4000); eq(bob.hand(), '', 'none'); bob.whole('taken back');
});
test('v2.6.197 a card that goes from the hand back to the library is not named to the table, whichever way it goes in; its player reads which one it was, and a card from the table is named as before', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob, eve } = g; await midgame(g); const last = (p, n) => p.logged().slice(0).filter(l => /the library\./.test(l) || /^It was/.test(l)).slice(-n).join(' | ');
  for (const [pos, how] of [['top', 'put on top of'], ['bottom', 'put at the bottom of'], ['shuffle', 'shuffled into']]) { const c = bob.card(bob.names('hand')[0]), rec = bob.A.__htmlRec; rec.start(); bob.A.returnToPile(c, pos); const html = rec.stop().join(); await T.run(1000); assert(last(eve, 1).includes('A card from the hand was ' + how + ' the library.'), last(eve, 1)); assert(html.includes('It was <b') && html.includes(c.name), 'the player\u2019s own line: ' + html.slice(0, 300)); assert(!bob.logged().some(l => l.includes('It was')), 'which is not kept'); }
  assert(/const own=from==='hand' && inRoom\(\); if\(move\(c,dest\)\)\{ log\(\(own \? 'A card from the hand' : who\)\+' was put on top of '\+zname\[dest\]\+'\.'\); if\(own\) log\('It was '\+who\+'\.', true, true\); \}/.test(require('fs').readFileSync(CLIENT, 'utf8')), 'nor when it is dragged there, and its name is told to nobody else (the harness has no felt to drag on)');
  T.quiet('nobody heard a hidden name'); const n = bob.names('ready').find(x => /L\d/.test(x)); bob.A.returnToPile(bob.card(n), 'bottom'); await T.run(1000); assert(last(eve, 1).includes(n + ' was put at the bottom of the library.'), last(eve, 1));
});
test('v2.6.197 the start card offers Resume for what is saved now: not for a seat that was given up or taken away since the page was opened, but for the solo game that lies beside it', async () => {
  const card = p => !p.A.__doc._ids.emptyResume.hidden, g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); bob.reload(); Object.assign(bob.A.__doc._ids, { emptyInner: { style: {} }, emptyResume: { hidden: false } }); await bob.join({ wait: 3000 }); ann.send({ t: 'kick', name: 'Bob' }); await T.run(1000); eq([bob.A.net.status, card(bob)].join(), 'off,false', 'removed by the host: nothing is left to resume');
  await bob.deck(); bob.A.saveDirty = true; await T.run(61000); assert(bob.local.getItem('elysium.game'), 'set up: a solo game'); await bob.join({ spect: true, wait: 1000 }); bob.A.mpLeave(); await T.run(200); eq(card(bob), true, 'the solo game can be resumed without loading the page anew'); bob.A.resumeSaved(); await T.run(50); eq(bob.asked.length, 0); assert(bob.A.state.cards.size > 60);
});
test('v2.6.197 a save tells the host whose hand it does not hold, and what to do about it', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob } = g; await midgame(g); const told = () => ann.logged().filter(l => /does not hold the hand/.test(l)); ann.send({ t: 'saveMatch', name: 'a' }); await T.run(200); eq(told().length, 0); bob.seat.handBlob = undefined; ann.send({ t: 'saveMatch', name: 'b' }); await T.run(200);
  eq(told().length, 1); assert(/The save does not hold the hand of Bob as it is now: the server has no copy of it, or an old one\. Ask them to reload the page, press Resume on the start screen and join again with the room\u2019s password, then save again\./.test(told()[0]), told()[0]); bob.reload(); bob.A.resumeSaved(); await bob.join({ wait: 4000 }); ann.send({ t: 'saveMatch', name: 'b', overwrite: true }); await T.run(200); eq(told().length, 1, 'and that mends it');
  bob.reload(); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: '', wait: 3000 }); await bob.asked[0].answer(null); await bob.draw(2); await T.run(3000); ann.send({ t: 'saveMatch', name: 'b', overwrite: true }); await T.run(200); eq(told().length, 2, 'an old copy is no copy: he goes on without one, and has drawn two');
});
test('v2.6.197 somebody who watched and reloads the page finds the tick for watching in place, for that room alone; a player does not', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob, eve } = g, open = p => { p.fill({ mpRoom: '', mpSpect: false }); p.A.openMP('join'); return [p.A.__doc._ids.mpRoom.value, !!p.A.__doc._ids.mpSpect.checked].join(); };
  eve.reload(); eq(open(eve), 'bord,true'); eve.fill({ mpPass: 'natt' }); eve.A.mpJoin(); await T.run(1000); eq([eve.A.net.status, eve.A.net.spect, T.room().players.length].join(), 'in,true,2', 'so the table is still of two'); eve.reload(); eve.fill({ mpRoom: 'annat', mpSpect: false }); eve.A.openMP('join'); eq(!!eve.A.__doc._ids.mpSpect.checked, false, 'another room'); bob.reload(); eq(open(bob), 'bord,false');
  await eve.join({ spect: true }); eve.reload(); eve.close(); await T.run(7 * 86400000); eve.boot(); eq(open(eve), 'bord,false', 'a week later, in the group\u2019s room of the same name, they may as well play');
});
test('v2.6.197 the host who loads a match plays under the match\u2019s helper policy, as the others do, and not under the lobby\u2019s', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); ann.send({ t: 'setHelperPolicy', policy: { settings: {}, allowLocal: false, tournament: true } }); await T.run(200); const was = JSON.stringify(T.room().helperPolicy); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
  await ann.create({}); await bob.join(); await T.run(1000); assert(JSON.stringify(ann.A.net.helperPolicy) !== was, 'set up: another one in the lobby'); ann.toasts.length = 0; ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(1000); eq(JSON.stringify(bob.A.net.helperPolicy), was, 'Bob'); eq(JSON.stringify(ann.A.net.helperPolicy), was, 'the host'); assert(/loaded: /.test(ann.toasts.join('|')) && !/helpers/i.test(ann.toasts.slice(ann.toasts.findIndex(t => /loaded: /.test(t)) + 1).join('|')), 'what has come back stays to be read: ' + ann.toasts.join(' | ')); assert(ann.logged().some(l => /Tournament mode . helpers off, as in the match that was loaded/.test(l)), 'the policy is in the log');
});
test('v2.6.197 whom the host removes stays away: the page of a watcher or a player does not come back by itself, at a running table or in the lobby, on an older server either; and they are told', async () => {
  for (const old of [false, true]) for (const who of ['eve', 'bob']) for (const lobby of [false, true]) {
    let g; if (lobby) { const T = new Table(), ann = T.page('Ann'), bob = T.page('Bob'), eve = T.page('Eve'); await ann.create({}); await bob.join({}); await eve.join({ spect: true }); g = { T, ann, bob, eve }; } else g = await dealt({ board: 'structured' });
    const { T, ann } = g, p = g[who], what = p.name + (lobby ? ' in the lobby' : ' at the table') + (old ? ', an older server' : ''); if (old) { const on = p.A.MP_HANDLERS.err; p.A.MP_HANDLERS.err = m => { const n = Object.assign({}, m); delete n.code; on(n); }; }
    ann.send({ t: 'kick', name: p.name }); await T.run(90000); eq(p.A.net.status, 'off', what); assert(!(T.room().watchers || []).some(w => w.name === p.name) && !T.room().players.some(q => q.name === p.name && q.sock), what + ' is not in the room'); eq(p.sent.filter(m => m.t === 'join').length, 1, what + ' never asked to come back');
    assert(p.logged().some(l => /^You were removed (from the table )?by the host\.$/.test(l)), what + ' reads why: ' + p.logged().slice(-3).join(' | ')); eq(p.A.net.room, null, what); T.quiet();
    await p.join({ spect: true, wait: 1000 }); eq(p.A.net.status, 'in', what + ' can still ask to watch by hand');
  }
});
test('v2.6.197 a word that was misspelled at "Keep the copy" stops sealing the hand when the server has checked the right one; the tab\u2019s key goes on when nothing was checked', async () => {
  const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); const hand = bob.hand();
  bob.reload(); bob.session.removeItem('elysium.mphandkey'); await bob.join({ pass: '', wait: 3000 }); eq(bob.asked.map(q => q.okText).join(), 'Keep the copy', 'set up: this page has its hand and no key'); assert(!/nothing here can check it/.test(bob.asked[0].message)); await bob.asked[0].answer('nattt'); await T.run(3000); eq(bob.asked.length, 1, 'the copy on the server does not open with it: asked again'); assert(/^The copy that the server has does not open with that word\. Look at the spelling, or type the same word once more/.test(bob.asked[0].message), bob.asked[0].message); await bob.asked[0].answer('nattt'); await T.run(3000); eq(bob.sealed(), 'cannot be opened', 'set up: sealed with the wrong word');
  bob.cutLine(); await T.run(6000); eq([bob.A.net.status, bob.sealed()].join(), 'in,cannot be opened', 'a dropped line checks nothing');
  bob.close(); const x = T.page('Bob'); await x.join({ wait: 1000 }); x.close(); await T.run(500); bob.boot(); await bob.join({ wait: 4000 }); eq([bob.A.net.status, bob.hand(), bob.asked.length].join(), ['in', hand, 0].join(), 'the seat was open in another browser meanwhile: this tab\u2019s token is no more, and it is let in by name and password'); eq(bob.sealed(), hand, 'so the server\u2019s copy opens with the room\u2019s password now'); assert(bob.logged().some(l => /and 7 in your hand, from the server\u2019s copy\. .*Your hand is as this browser last knew it: the server\u2019s copy of it is sealed with a word that this page does not have\./.test(l)), bob.logged().filter(l => /back at your seat/.test(l)).join(' | ')); await bob.draw(1); await T.run(3000); eq(bob.sealed(), bob.hand(), 'and goes on doing so'); bob.whole('by name');
  const h2 = await dealt({ board: 'structured' }), b2 = h2.bob; await midgame(h2); const hand2 = b2.hand(); b2.reload({ crash: 1 }); await b2.join({ pass: 'nattt', wait: 4000 }); eq([b2.A.net.status, b2.hand(), b2.sealed(), b2.asked.length].join(), ['in', hand2, hand2, 0].join(), 'with the seat\u2019s own token a misspelled word at the join spoils nothing: the tab\u2019s key goes before it'); h2.T.quiet();
  const h3 = await dealt({ board: 'structured' }), t3 = h3.T, a3 = h3.ann; await midgame(h3); h3.bob.A.mpLeave(); await t3.run(500); a3.send({ t: 'saveMatch', name: 'f' }); await t3.run(100); for (const p of [h3.eve, a3]) { p.A.mpLeave(); await t3.run(100); } const cee = t3.page('Cee', { owner: 'Bob' }); await a3.create({}); await cee.join(); cee.reload(); await cee.join({ pass: 'nattt', wait: 1000 });
  a3.send({ t: 'loadMatch', name: 'f' }); await t3.run(3000); eq(cee.A.net.spect, true, 'set up: no seat in the match'); a3.send({ t: 'promote', name: 'Cee', seat: 2 }); await t3.run(3000); eq(cee.asked.length, 1, 'the word typed in the lobby opens nothing'); await cee.say('natt'); await t3.run(500); await cee.draw(1); await t3.run(2500); eq(cee.sealed(), cee.hand(), 'a seat that comes with a loaded match has checked no word: the one that opened the hand seals it');
});
test('v2.6.197 a page whose line has dropped in the lobby, or that has sat through a restart of the server, is still known for what it is when the host loads the match: it has its seat at once', async () => {
  for (const how of ['line', 'restart', 'watching']) {
    const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); ann.send({ t: 'saveMatch', name: 'fredag' }); await T.run(100); const hand = bob.hand(); for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); }
    await ann.create({}); await bob.join({ spect: how === 'watching' }); await T.run(500); if (how === 'restart') { T.pages.forEach(q => { q.cut = true; q.cutLine(); }); T.boot(); T.pages.forEach(q => { q.cut = false; }); await T.run(9000); } else { bob.cutLine(); await T.run(6000); } eq([ann.A.net.status, bob.A.net.status, bob.A.net.lobby].join(), 'in,in,true', 'set up: ' + how);
    ann.send({ t: 'loadMatch', name: 'fredag' }); await T.run(4000); eq([bob.A.net.status, bob.A.net.spect, bob.hand(), bob.A.state.pool].join(), ['in', false, hand, 24].join(), how); bob.whole(how); T.quiet();
  }
});
test('v2.6.197 the way from an older page into this one: its autosave does not say of which match it is, but its cards do, and a hand that never reached the server is there; one of another table, or an older one, is not taken', async () => {
  for (const kind of ['same', 'another', 'older']) {
    const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); const old = bob.seat.handBlob, was = bob.hand(); await bob.draw(2); await bob.play(bob.names('hand')[0]); await T.run(3000); const hand = bob.hand(), n = bob.A.state.cards.size; bob.close(); const key = 'elysium.game::bord::Bob', d = JSON.parse(bob.local.getItem(key));
    delete d.salt; delete d.piles; d.v = '2.6.196'; if (kind === 'another') { d.cards.forEach(c => { c.name = 'X' + c.name; }); } if (kind === 'older') d.t -= 3600000; bob.local.setItem(key, JSON.stringify(d)); T.room().players[1].handBlob = old;   // as v2.6.196 left it: the hand waited for a table that never fell silent
    bob.boot(); await bob.join({ wait: 4000 }); if (kind === 'same') { eq(bob.hand(), hand, 'the hand of the page that closed'); eq(bob.A.state.cards.size, n); assert(!bob.logged().some(l => /twice/.test(l))); eq(bob.sealed(), hand, 'and the server has it now'); bob.whole(kind); } else eq(bob.hand(), was, kind + ': the server\u2019s copy, as it is'); T.quiet();
  }
});
test('v2.6.197 a seat that comes back over a table one has played alone meanwhile brings its own Stage and its own tray, whichever copy it comes from; the solo table is saved', async () => {
  for (const from of ['browser', 'server']) {
    const g = await dealt({ board: 'structured' }), { T, bob } = g; await midgame(g); const hand = bob.hand(); bob.reload(); const A = bob.A, key = 'elysium.game::bord::Bob'; if (from === 'server') bob.local.removeItem(key);
    A.buildDeck({ name: 'solo', crypt: [{ name: 'SoloC01', qty: 12 }], library: [{ name: 'SoloL01', qty: 60 }] }, { dealt: true }); const v = A.state.cards.get(A.state.zones.crypt[0]); A.move(v, 'ready', { faceDown: false }); A.STG.stg.st = Object.assign({}, A.STG.st, { act: { n: 4, by: 1, name: 'SoloC01', kind: 'bleed', step: 'open', tg: [2], log: [], tries: 0 } }); A.STG.stg.seen = { L: [{ card: 'SoloL01' }] }; assert(A.STG.act(), 'set up: an action on the Stage');
    await bob.join({ wait: 3000 }); eq([bob.hand(), A.state.pool].join(), [hand, 24].join(), from); eq(A.STG.act(), null, from + ': no action of the solo table'); assert(!A.STG.stg.seen || !A.STG.stg.seen.L.some(e => e.card === 'SoloL01'), from + ': nor its cards'); assert(JSON.parse(bob.local.getItem('elysium.game') || '{"cards":[]}').cards.length > 60, 'the solo table is saved under its own name'); bob.whole(from); T.quiet();
  }
});
test('srv-2.6.58 a record in the error log lives for sixty days, at the start of the server and while it runs, in the file and in its rotated half; half a line, which a killed server leaves, goes too, and the next record begins a line of its own', async () => {
  const T = new Table(), day = 86400000, at = d => JSON.stringify({ ts: new Date(T.clock.now - d * day).toISOString(), kind: 'crash', msg: 'day ' + d }), days = f => (T.files[f] || '').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l).msg.slice(4); } catch (e) { return l; } }).join();
  const LOG = 'elysium-errors.log', OLD = LOG + '.1'; if (!T.srv.errSweep) throw new Error('errSweep is not exposed');
  T.files[OLD] = [at(200), at(61), at(59.5)].join('\n') + '\n'; T.files[LOG] = [at(60.01), 'half a li', at(59), at(1), '{"ts":"2026-1'].join('\n'); T.boot();
  eq(days(OLD) + ' / ' + days(LOG), '59.5 / 59,1', 'at the start'); assert(T.files[LOG].endsWith('\n')); assert(!Object.keys(T.files).some(f => /tmp/.test(f)), 'nothing is left beside them');
  await T.run(13 * 3600000); eq(days(OLD), '59.5', 'it is not read again for a day'); await T.run(12 * 3600000); eq(OLD in T.files, false, 'the rotated half goes when the last record in it is too old'); eq(days(LOG), '59,1');
  await T.run(day); eq(days(LOG), '1', 'the next day'); eq(T.srv.errSweep(T.clock.now), 0, 'nothing more to do');
  T.files[LOG] += '{"ts":"2026-1'; T.srv.errAppend({ ts: new Date(T.clock.now).toISOString(), kind: 'crash', msg: 'day now' }); eq(T.files[LOG].split('\n').filter(Boolean).length, 2, 'set up: the record is lost in the half line'); T.files[LOG] = at(1) + '\n{"ts":"2026-1'; eq(T.srv.errSweep(T.clock.now), 0, 'a half line is no record'); T.srv.errAppend({ ts: new Date(T.clock.now).toISOString(), kind: 'crash', msg: 'day now' }); eq(days(LOG), '1,now');
  T.clock.setBack(40 * day); T.files[LOG] = [at(70), at(1)].join('\n') + '\n'; await T.run(2 * day); eq(days(LOG), '1', 'the clock of the machine has been set back: the sweep comes all the same');

});

/* ==================== v2.7.0: THE PLAY EVENT, over a real table ==================== */
const known = p => {                                                                             // the cards of both decks as the card list has them: C01 to C12 are vampires, L01 to L20 actions, L21 to L40 masters, the others modifiers
  const two = i => String(i).padStart(2, '0'), base = (name, o) => Object.assign({ printed_name: name, suffix: '', name_variants: [{ name }], prints: [], cost: null, clan_requirement: [], path_requirement: [], discipline_requirement: null }, o); let id = 5000; const L = [];
  ['Ann', 'Bob'].forEach(n => { for (let i = 1; i <= 12; i++) L.push(base(n + 'C' + two(i), { id: ++id, kind: 'Crypt', types: ['Vampire'], text: 'Camarilla.', clan: 'Ventrue', path: '', capacity: 5, disciplines: ['dom'], title: '' })); for (let i = 1; i <= 60; i++) L.push(base(n + 'L' + two(i), Object.assign({ id: ++id, kind: 'Library' }, i <= 20 ? { types: ['Action'], text: '+1 stealth action. Put this card on this acting vampire. This vampire gets +1 bleed.', cost: { type: 'Blood', value: 1 } } : i <= 40 ? { types: ['Master'], text: 'Unique location.', cost: { type: 'Pool', value: 1 } } : { types: ['Action Modifier'], text: '+1 stealth.' }))); });
  p.A.processCardData(L, 'loop'); p.A.PLAY.sheet = q => Promise.resolve((q.rows || []).concat(q.rest || [])[0].opts[0].v);
};
const plays = p => p.got.filter(m => (m.t === 'log' || m.t === 'say') && m.play).map(m => m.play);
test('v2.7.0 what a page writes beside its lines goes over a real server to the other player and to the watcher, field for field, with the seat it came from; the server says that it passes it on, and the roster which step each seat reads; nothing hidden is in it, and no id is used twice, not even after a reload', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; [ann, bob, eve].forEach(known); const j = ann.got.find(m => m.t === 'joined'), A = ann.A; eq([j.play, j.core].join(), 'true,' + A.CORE.VERSION); eq(A.net.roster.map(p => p.play).join(), [A.PLAY_READS, A.PLAY_READS].join(), 'both pages read as far as this one'); assert(A.PLAY_READS >= 6);
  const v = await ann.raise(ann.names('uncontrolled')[0]); v.blood = 4; const pick = lo => ann.names('hand').find(n => +n.slice(-2) >= lo && +n.slice(-2) < lo + 20); while (!pick(1) || !pick(21)) await ann.draw(1); const act = ann.card(pick(1)), mas = ann.card(pick(21)); T.show(act.name, mas.name); await T.run(1000); [ann, bob, eve].forEach(p => { p.got.length = 0; });
  A.state.phase = 1; await A.playFromHand(mas, false); await T.run(500); A.state.phase = 2; A.selectOnly(v); await A.playFromHand(act, false); await T.run(500); const L = plays(bob); eq(L.map(e => e.p).join(), 'master,action,act'); eq(JSON.stringify([L[0].cost, L[1].on === L[2].id, L[2].kind, L[2].st, L[2].by.name, L[1].card.name, L[0].seat, L[0].v]), JSON.stringify([{ p: 1 }, true, 'cardU', 1, v.name, act.name, 1, 1])); eq(JSON.stringify(plays(eve)), JSON.stringify(L), 'the watcher reads the same');
  eq(bob.A.EV.S().act[bob.A.STG.act().n], L[2].id, 'and Bob\u2019s Stage knows the action by its id'); bob.A.saySend(bob.A.SAY.indexOf('No block')); await T.run(300); const no = plays(ann).pop(); eq([no.p, no.kind, no.on, no.re, no.seat].join(), ['no', 'block', L[2].id, L[2].id, 2].join(), 'his No names it'); eq(A.STG.act().step, 'open');
  A.saySend(A.SAY.indexOf('It resolves')); await T.run(500); const o = plays(bob).pop(); eq(JSON.stringify([o.p, o.how, o.on, o.cost]), JSON.stringify(['over', 'resolved', L[2].id, { b: 1, p: 0 }])); eq([v.blood, bob.A.STG.act()].join(), '3,'); await T.run(3000); T.quiet('no hidden name');
  const ids = () => ann.sent.filter(m => m.play).map(m => m.play.id), n0 = ids().length; ann.reload(); await ann.join(); await ann.say(true); await T.run(3000); known(ann); ann.A.selectOnly(ann.card(v.name)); ann.A.log('A line.', false, false, { play: { id: ann.A.EV.id(), p: 'use' } }); await T.run(300); const last = plays(bob).pop(); eq(last.p, 'use'); assert(L.concat(o).every(e => e.id !== last.id), 'the count goes on after a reload: ' + last.id); assert(n0 >= 4); T.quiet();
});
test('v2.7.0 whatever a page writes, the server knows its board: the name of a card that lies face down or uncontrolled is taken out of an event, a card given face down brings none, a field without the shape is dropped and its line goes on -- and a page that plays a card face down writes none at all', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; [ann, bob, eve].forEach(known); const A = ann.A, hid = ann.card(ann.names('hand')[0]), unc = ann.card(ann.names('uncontrolled')[0]); await A.playFromHand(hid, true); await T.run(3000); eq([hid.faceDown, hid.zone].join(), 'true,ready'); eq(ann.sent.filter(m => m.t === 'log' && m.play).length, 0, 'its line has no event');
  const say = play => ann.send({ t: 'log', html: 'A line.', play }), last = () => bob.got.filter(m => m.t === 'log').pop(); say({ id: '1-1-1', p: 'use', by: { cid: unc.id, name: unc.name }, card: { cid: hid.id, name: hid.name }, tg: [{ k: 'slot', seat: 1, cid: unc.id, name: unc.name }] }); await T.run(200); eq(JSON.stringify(last().play), JSON.stringify({ v: 1, id: '1-1-1', seat: 1, p: 'use', by: { cid: unc.id }, card: { cid: hid.id }, tg: [{ k: 'slot', seat: 1, cid: unc.id }] })); T.quiet('the careless page has told nobody');
  say({ id: '1-1-4', p: 'use', by: { name: unc.name }, card: { name: hid.name }, tg: [{ k: 'card', cid: hid.id, name: hid.name }, { k: 'card', name: hid.name }] }); await T.run(200); eq(JSON.stringify(last().play), JSON.stringify({ v: 1, id: '1-1-4', seat: 1, p: 'use', tg: [{ k: 'card', cid: hid.id }] })); T.quiet('nor when it leaves out the ids, or the seat');
  for (const bad of [{ id: '<b>', p: 'use' }, { id: '1-1-2' }, 'x', { id: '1-1-3', p: 'use', card: { name: 'x'.repeat(900) } }]) { say(bad); await T.run(50); const m = last(); eq(m.html, 'A line.'); if (bad.card) eq(m.play.card.name.length, 64); else eq(m.play, undefined, JSON.stringify(bad)); }
  const give = (gid, faceDown) => ann.send({ t: 'give', seat: 2, gid, card: { name: 'Plain Card', kind: 'lib', faceDown, as: { at: ['DOM'], tg: [{ k: 'slot', seat: 1, cid: unc.id, name: unc.name }], junk: 1 } } }), got = async () => { await T.run(500); return bob.got.filter(m => m.t === 'given').pop(); }; give('gA1', true); let m = await got(); eq([m.faceDown, m.as].join(), 'true,', 'a card that is given face down does not say how it was played'); give('gA2', false); m = await got(); eq(JSON.stringify(m.as), JSON.stringify({ at: ['DOM'], tg: [{ k: 'slot', seat: 1, cid: unc.id }] }));
  await T.run(3000); const lies = (eve.A.net.boards[2].pub.cards.find(c => c.id === 'gA2') || {}); eq(JSON.stringify(lies.as), JSON.stringify(m.as), 'and it is on the board that everybody reads'); eq((eve.A.net.boards[2].pub.cards.find(c => c.id === 'gA1') || {}).as, undefined); T.quiet();
});
test('v2.7.0 no page uses the id of a play twice, not even when an older save of the match is loaded in a new lobby, by pages that have stayed open, and its turns are played once more, and then again; and the others read what is played after it', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g, all = { Ann: [], Bob: [] }; await midgame(g);
  const use = async (p, n) => { for (let i = 0; i < n; i++) { const id = p.A.EV.id(); all[p.name].push(id); p.A.log('A line.', false, false, { play: { id, p: 'use', card: { cid: 'c999', name: 'Plain Card' } } }); await T.run(60); } return all[p.name][all[p.name].length - 1]; };
  const pass = async () => { const p = [ann, bob].find(q => q.A.net.turnSeat === q.A.mySeat()); p.send({ t: 'pass' }); await T.run(400); }, turn = () => ann.A.net.turnNo, heard = (p, id) => p.A.EV.S().seen.some(x => x.id === id);
  const t0 = turn(); assert(t0 > 0, 'set up: a turn under way'); await use(ann, 3); await use(bob, 2); ann.send({ t: 'saveMatch', name: 'f' }); await T.run(300); await use(ann, 2); await use(bob, 1); await pass(); eq(turn(), t0 + 1, 'set up: the next turn'); await use(ann, 2); await use(bob, 3);
  for (const again of ['loaded once', 'loaded twice']) {
    for (const p of [eve, bob, ann]) { p.A.mpLeave(); await T.run(100); } await ann.create({}); await bob.join(); await eve.join({ spect: true }); ann.send({ t: 'loadMatch', name: 'f' }); await T.run(5000); for (const p of [ann, bob]) await p.say(true);
    eq([turn(), bob.A.net.turnNo, ann.A.net.lobby, bob.A.net.lobby, bob.A.net.spect].join(), [t0, t0, false, false, false].join(), 'set up: back in the turn of the save, ' + again);
    const a = await use(ann, 2), b = await use(bob, 2); eq([heard(bob, a), heard(eve, a), heard(ann, b)].join(), 'true,true,true', again + ': read by the others'); await pass(); eq(turn(), t0 + 1); const c = await use(ann, 2), d = await use(bob, 2); eq([heard(bob, c), heard(ann, d)].join(), 'true,true', again + ', the turn after it');
  }
  for (const k of Object.keys(all)) { const twice = all[k].filter((x, i) => all[k].indexOf(x) !== i); eq(twice.join(' '), '', k + ' has used an id twice'); } T.quiet();
});
test('v2.7.0 who takes a seat up in the middle of a turn, having watched since it began, does not use the numbers that the player before has used in it: the others read each play as a new one', async () => {
  const g = await dealt({ board: 'structured' }), { T, ann, bob, eve } = g; await midgame(g); eq([ann.A.net.turnSeat, eve.A.net.evMid].join(), '1,false', 'set up: Ann\u2019s turn, so it does not go on when Bob leaves, and Eve has seen it begin');
  const use = async (p, name) => { const id = p.A.EV.id(); p.A.log('A line.', false, false, { play: { id, p: 'use', card: { cid: 'c999', name } } }); await T.run(60); return id; }, was = []; for (let i = 0; i < 3; i++) was.push(await use(bob, 'Plain Card ' + i));
  bob.A.mpLeave(); await T.run(200); eve.fill({ mpPass: 'natt' }); for (let i = 1; i <= 60; i++) eve.knows.add('BobL' + String(i).padStart(2, '0')); for (let i = 1; i <= 12; i++) eve.knows.add('BobC' + String(i).padStart(2, '0')); ann.send({ t: 'promote', name: 'Eve', seat: 2 }); await T.run(4000); await eve.say(true); eq([eve.A.net.spect, eve.A.mySeat(), eve.A.net.turnNo, ann.A.net.turnNo].join(), 'false,2,1,1', 'set up: Eve sits in the seat, in the same turn');
  const id = await use(eve, 'Another Card'); eq(was.indexOf(id), -1, 'a number of its own: ' + id + ' after ' + was.join(' ')); eq((ann.A.EV.S().seen.filter(x => x.id === id && x.seat === 2).pop() || {}).card, 'Another Card', 'and Ann\u2019s page has it as what it is'); T.quiet();
});

/* ==================== package "sec" (v2.6.200 / srv-2.6.60): a password check that stands in line ==================== */
test('v2.6.200 the server has been started again and forty strangers guess at the room at once: the players are back by their tokens, a player with the right password hears that he stands in line and gets in without pressing twice, and a watcher whose line fell comes back too', async () => {
  const { T, ann, bob, eve } = await dealt({ board: 'structured' }); await T.run(3000); T.pages.forEach(p => { p.cut = true; p.cutLine(); }); T.boot(); T.pages.forEach(p => { p.cut = false; });
  const raw = Array.from({ length: 40 }, (_, i) => { const c = { room: null, player: null, last: T.clock.now, closed: false, ip: '10.99.0.' + i, rate: [], got: [], sock: { destroyed: false, writable: true, writableLength: 0, on() {}, once() {}, end() {}, destroy() { this.destroyed = true; }, write(b) { frames(b).forEach(f => { if (f.op === 1) c.got.push(JSON.parse(f.text)); }); return true; } } }; T.srv.conns.add(c); T.srv.handle(c, JSON.stringify({ t: 'join', room: 'bord', name: 'x' + i, pass: 'wrong' + i })); return c; });
  const carl = T.page('Carl'), said = []; carl.A.__doc._ids.mpStatus = { set textContent(v) { said.push(v); }, get textContent() { return said[said.length - 1]; } }; await carl.join({ wait: 60 }); eq(carl.A.net.status !== 'in', true, 'set up: he is not in at once'); assert(said.some(t => /^The server is busy\. You are in line \u2014 about \d+ seconds, and nothing you need to do\.$/.test(t)), 'and is told why: ' + said.join(' / '));
  await T.run(9000); const left = said.filter(t => /in line/.test(t)).map(t => (/about (\d+)/.exec(t) || [0, 1])[1] | 0); assert(left.length > 1 && left.every((n, i) => !i || n === Math.max(1, left[i - 1] - 1)), 'the time that is left counts down: ' + left.join(' ')); assert(!/in line/.test(said[said.length - 1]), 'and stops when he is in: ' + said[said.length - 1]); eq([ann.A.net.status, bob.A.net.status].join(), 'in,in', 'the players'); eq(carl.A.net.status, 'in', 'the right password got in'); eq(carl.sent.filter(m => m.t === 'join').length, 1, 'with one press'); eq([eve.A.net.status, eve.A.net.spect].join(), 'in,true', 'the watcher'); eq(raw.filter(c => c.got.some(m => m.msg === 'Wrong password.')).length, 40, 'every stranger was refused'); T.quiet('and nobody heard a hidden name'); ann.whole('after it');
});

/* ==================== v2.6.200, the package "small" ==================== */
function openFelt200(page) {                                         // the harness has no felt: this page draws the open table at a scale of its own, and its globe can be taken hold of
  const A = page.A, D = A.__stubEl._dims; D.clientWidth = 1342; D.clientHeight = 715; D.getBoundingClientRect = () => ({ left: 0, top: 0, right: 1342, bottom: 715, width: 1342, height: 715 }); A.__stubEl.classList._t.add('l4mode'); Object.assign(A.l2pub, { on: true, s: 1.266, ox: 55.7, oy: 10.6, bx: 16, by: 15.4 });
}
async function globeTo200(page, x, y) {
  const A = page.A, g = A.l4Globes.get(A.mySeat()), H = {}, el = { style: { setProperty() {} }, classList: { add() {}, remove() {}, contains: () => true, toggle() {} }, addEventListener: (k, f) => { H[k] = f; }, setPointerCapture() {}, releasePointerCapture() {}, querySelector: () => null, remove() {} };
  const at = (px, py) => { const v = A.pubXform(px, py); return { button: 0, isPrimary: true, pointerId: 1, pointerType: 'mouse', clientX: v.x + 9, clientY: v.y + 9, target: { closest: () => null }, preventDefault() {}, stopPropagation() {} }; }, v = A.pubXform(g.x, g.y);
  g.el = el; el.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px) scale(1)'; A.SMALL.globeDrag(g); H.pointerdown(at(g.x, g.y)); H.pointermove(at(x, y)); H.pointerup(at(x, y)); await page.T.run(1500);
}
test('v2.6.200 W32 online the Edge token goes with its holder\u2019s globe on every screen, and is beside it when the holder\u2019s page has been loaded again, from this browser\u2019s copy or from the server\u2019s', async () => {
  const toks = (page, seat) => { const o = {}; ((((page.A.net.boards[seat] || {}).pub || {}).tokens) || []).forEach(t => { o[t.type] = [t.x, t.y]; }); return o; }, gap = o => o.edge && o.pool ? [o.edge[0] - o.pool[0], o.edge[1] - o.pool[1]].join() : 'no pair';
  for (const from of ['browser', 'server']) {
    const { T, ann, bob, eve } = await dealt({ board: 'classic', setup: true }); [ann, bob, eve].forEach(openFelt200); ann.A.renderL4Globes(); ann.A.SMALL.toggleEdge(); await T.run(1500); const beside = gap(toks(bob, 1)); assert(/^-?\d+,-?\d+$/.test(beside), beside);
    await globeTo200(ann, 480, 330); await globeTo200(ann, 520, 340); const o = toks(bob, 1); eq(o.pool.join(), '520,340', 'the globe'); eq(gap(o), '-13,-72', 'and the token above it on Bob\u2019s screen'); eq(gap(toks(eve, 1)), '-13,-72', 'and on the watcher\u2019s');
    ann.reload(); if (from === 'server') ann.local.removeItem('elysium.game::bord::Ann'); openFelt200(ann); await ann.join({ wait: 3000 }); ann.A.renderL4Globes(); const g = ann.A.l4Globes.get(1), t = ann.A.SMALL.tokens.get('edge'); eq([g.x, g.y].map(Math.round).join(), '520,340', from + ': the globe is where it was'); eq([Math.round(t.x - g.x), Math.round(t.y - g.y)].join(), '-13,-72', from + ': the token beside it');
    ann.A.schedulePush(); await T.run(1500); eq(gap(toks(bob, 1)), '-13,-72', from + ': and still for Bob'); T.quiet(); ann.whole(from);
  }
});

test('v2.6.200 who stands in line goes on hearing how long it is, whatever else the server tells: a room list that somebody else\'s table changes, and the window opened again; pressing Join again says it anew; and a game of one\'s own that begins meanwhile ends it, and is not taken away some seconds later', async () => {
  const { T } = await dealt({ board: 'structured' }); await T.run(3000); T.pages.forEach(p => { p.cut = true; p.cutLine(); }); T.boot(); await T.run(6000);
  const flood = n => Array.from({ length: n }, (_, i) => { const c = { room: null, player: null, last: T.clock.now, closed: false, ip: '10.98.' + (i >> 6) + '.' + (i & 63), rate: [], sock: { destroyed: false, writable: true, writableLength: 0, on() {}, once() {}, end() {}, destroy() { this.destroyed = true; }, write() { return true; } } }; T.srv.conns.add(c); T.srv.handle(c, JSON.stringify({ t: 'join', room: 'bord', name: 'x' + i, pass: 'wrong' + i })); });
  const watch = (n, ip) => { const p = T.page(n), said = []; p.A.__doc._ids.mpStatus = { set textContent(v) { said.push(v); }, get textContent() { return said[said.length - 1]; } }; p.fill({ mpRooms: '' }); p.A.__doc._ids.mpRooms.append = () => {}; p.said = said; p.now = () => said[said.length - 1]; return p; }, LINE = /^The server is busy\. You are in line/;
  const carl = watch('Carl'); carl.A.SEC.mpBrowse(); await T.run(60); assert(/on this server/.test(carl.now()), 'set up: he has asked for the list: ' + carl.now()); flood(130); await carl.join({ wait: 60 }); assert(LINE.test(carl.now()), carl.now()); const heard = carl.said.length, dan = T.page('Dan'); await dan.create({ room: 'annat', pass: '' }); await T.run(700); dan.A.mpLeave(); await T.run(700); assert(T.srv.HASH_LINE.length > 40, 'set up: he still waits'); assert(carl.said.length > heard && carl.said.slice(heard).every(t => LINE.test(t)), 'a table opens and closes, the list comes, and his line stands: ' + carl.said.slice(heard).join(' / '));
  carl.A.SEC.mpBrowse(); await T.run(60); assert(LINE.test(carl.now()), 'the window is opened again: ' + carl.now()); carl.said.length = 0; await carl.join({ wait: 60 }); assert(LINE.test(carl.now()), 'and Join pressed again: ' + carl.now());
  const fia = watch('Fia'); await fia.join({ pass: 'fel', wait: 60 }); assert(LINE.test(fia.now()), fia.now()); await T.run(9000); eq(carl.A.net.status, 'in', 'he gets in: ' + carl.now()); assert(!LINE.test(carl.now())); assert(/Wrong password/.test(fia.now()), 'she has her answer, and it stays there: ' + fia.now());
  T.pages.forEach(p => { p.cut = true; p.cutLine(); }); T.boot(); await T.run(6000); flood(90); const eva = watch('Eva'); await eva.deck(); await eva.join({ wait: 60 }); assert(LINE.test(eva.now()), eva.now()); eva.A.SEC.deal(); await T.run(9000); eq([eva.A.net.status, eva.A.state.zones.hand.length, eva.A.state.cards.size].join(), 'off,7,72', 'her own game goes on'); assert(!T.room().players.some(p => p.name === 'Eva') && !LINE.test(eva.now()), 'and she sits nowhere else: ' + eva.now());
});

(async () => {
  let pass = 0; const failed = []; console.log('\nElysium - a whole table in one process\n');
  for (const [name, fn] of tests) { try { await fn(); pass++; console.log('  \u2713 ' + name); } catch (e) { failed.push(name); console.log('  \u2717 ' + name + '\n       ' + (process.env.ELY_STACK ? e && e.stack : e && e.message || e)); } }
  console.log('\n' + pass + ' passed, ' + failed.length + ' failed' + (ONLY ? ', a partial run (ELY_ONLY)' : '')); process.exit(failed.length ? 1 : 0);
})();
