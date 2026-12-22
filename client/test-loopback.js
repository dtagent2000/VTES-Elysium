#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium — a whole online table in one process (client v2.6.196)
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
console.log = (l => (...a) => { if (!/^\[(room|game|save|boot|abuse|ws)\]/.test(String(a[0]))) l(...a); })(console.log);   // the server's own lines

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
  judge(page, text) { const m = text.match(/\b[A-Z][a-z]+[LC]\d\d\b/g); (m || []).forEach(n => { if (this.open.has(n) || page.knows.has(n) || page.owns(n)) return; this.leaks.push({ to: page.name, name: n, t: (JSON.parse(text) || {}).t }); }); }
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
      down() { const k = this.conn; if (!k.closed) { k.closed = true; k.sock.destroyed = true; T.srv.LOBBY_CONNS.delete(k); T.srv.conns.delete(k); if (k.player && k.player.sock === k.sock) T.srv.drop(k); } if (this.readyState !== 3) { this.readyState = 3; if (!life.dead && this.onclose) this.onclose({}); } }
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
  reload() { this.life.dead = true; if (this.ws) this.ws.close(); this.boot(); return this; }       // F5: this tab's session storage and the browser's own stay
  otherTab() { this.session = makeStorage(); return this.reload(); }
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

(async () => {
  let pass = 0; const failed = []; console.log('\nElysium - a whole table in one process\n');
  for (const [name, fn] of tests) { try { await fn(); pass++; console.log('  \u2713 ' + name); } catch (e) { failed.push(name); console.log('  \u2717 ' + name + '\n       ' + (process.env.ELY_STACK ? e && e.stack : e && e.message || e)); } }
  console.log('\n' + pass + ' passed, ' + failed.length + ' failed' + (ONLY ? ', a partial run (ELY_ONLY)' : '')); process.exit(failed.length ? 1 : 0);
})();
