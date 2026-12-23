#!/usr/bin/env node
/* elysium-bot-hotseat.js v1.6.0 (23 Dec 2026) -- THE HOTSEAT TABLE, headless.
   Lifts `const hotBridge = {...}` and `function hotFanOut` VERBATIM out of the client source beside it (elysium-vtes-bord.html, READ-ONLY here) and drives real
   Bot instances through them the way the client's hotRunBotTurns does: one `turn` per bot seat round the ring from the CONFIG (not the roster), waiting for
   that seat's `pass`. Whatever the bridge drops is dropped here too -- this is the client's relay, not a model of it.
   CLI:   node elysium-bot-hotseat.js [--decks malkavian,tremere,nosferatu,ventrue] [--seed N] [--rounds 25] [--start-pool 30] [--ask-secs 3] [--persona expert]
                                      [--deckname 1] [--arm asis|tally|full] [--out events.jsonl] [--client ./elysium-vtes-bord.html] [--bot ./elysium-bot.js]
   arms:  asis  = the bridge exactly as shipped (the default, and the only arm the gate uses)
          tally = + the server's tally relay (field-preserving merge, fanned to ALL seats incl. the sender)  -- "what if main ships rule 1"
          nohold = the shipped bridge with its v2.6.95 'a bot's Hold on... is not relayed to bots' filter REMOVED (main's open question D, 21 Sep)
          full  = + bounty / roster-on-oust with server semantics, ousted seats skipped by the sweep          -- "what if main ships all of it"
   Module: require('./elysium-bot-hotseat.js').runTable(opts) -> Promise<result>  (test-bot-hotseat.js is the gate built on it)
   v1.2.0 (main's REPLY v2.6.159 section 6): the bridge's tallyIn calls tallyCombatMerge / AVR_CMB_KEYS (bare v2.6.129-158, typeof-guarded since v2.6.159), and this
   context had neither -- a bot's COMBAT tally threw in the lift and never reached the other bot (v2.6.159+: it relayed its base fields only). The lift now cuts
   the three self-contained definitions beside the literal (AVR_CMB0, AVR_CMB_KEYS, tallyCombatMerge -- the rule the real client and srv-2.6.39+ apply), so a
   combat tally carries rng / rl / nx / pr / sp / ce / sa / sb / xa / xb / pa / pb / ga / gb / ea / eb as at a real table. bridgeIn(L) is the one context.
   v1.3.0 (19 Oct 2026, the sim table): three OPTIONAL inputs for elysium-bot-sim.js; absent, the table plays as v1.2.0 did (the gate passes none of them):
   o.personas (one per seat, else o.persona), o.seatKnobs ({seat: {knob: v}}, merged over o.knobs), o.onEvent(e) (called with every bot event as it is
   pushed). The result also names the seats (res.names) and the persona each bot played (res.personas).
   v1.6.0 (23 Dec 2026, client v2.7.0): the bridge asks the client's core (`CORE`: who hears a line, and what is left of a play event), so the lift
   takes that block along; a client without one is lifted as before.
   v1.5.0 (25 Nov 2026, bot v0.6.240, the chat round, D-137): two more OPTIONAL inputs for tools/chat-record.js; absent, the table plays as v1.4.1 did
   (the gate and the sim pass neither): o.names (one seat name each, else 'B<seat>-<deck>') and o.onWire(row) (called with every message a bot hands
   the bridge, BEFORE the bridge relays it: { ms, round, turn, seat, who, m }, ms from the table's start, turn = the seat whose turn it is).
   v1.4.1 (13 Nov 2026, bot v0.6.220, RULINGS D-111): every bot gets rngSeed from the table's seed and its seat -- its own PRNG for
   what the rules call random (Phaibun's discard), so a trace still repeats byte for byte; the table's own seeded Math.random stays the deal's.
   v1.4.0 (29 Oct 2026, bot v0.6.212, V5 round 0): a deck key the bot does not embed (ARCHETYPES) is read from deck-<key>.json in o.deckDir (default: beside
   this file) -- a TEST input, such as the V5 precons gen-precon.js writes; the client only offers ARCHETYPES. An embedded key always wins, so every table
   of the embedded decks plays exactly as v1.3.0 did. */
const fs = require('fs'), vm = require('vm'), path = require('path');
function liftBridge(clientPath){
  const html = fs.readFileSync(clientPath, 'utf8');
  const cut = (from, to) => { const i = html.indexOf(from); if(i < 0) throw new Error('client marker missing: ' + from); const j = html.indexOf(to, i); if(j < 0) throw new Error('client marker end missing after: ' + from); return html.slice(i, j + to.length); };
  const bridgeSrc = cut('const hotBridge = {', 'hotBridge.reset([]);'), cmbNeeded = /tallyCombatMerge|AVR_CMB_KEYS/.test(bridgeSrc);
  const cmb = cmbNeeded ? [cut('const AVR_CMB0=', '});'), cut('const AVR_CMB_KEYS=', ';'), cut('function tallyCombatMerge(m, prev){', '\n}')] : [];   // v1.2.0: needed = the bridge names them; then a missing definition is an error, not a silent base-fields relay
  return { version: (html.match(/^const VERSION='([^']+)'/m) || html.match(/VERSION='([^']+)'/) || [])[1] || '?', coreSrc: html.indexOf('const CORE=(function(){') >= 0 ? cut('const CORE=(function(){', '/*@@CORE-END@@*/') : '', bridgeSrc, fanSrc: cut('function hotFanOut(msg, fromSeat){', '\n}'), cmbNeeded, cmbSrc: cmb.join('\n') };
}
function bridgeIn(L, extra){   // v1.2.0: the ONE context the lift runs in -- main's lift contract names VERSION, net, log, localTable, MP_HANDLERS; everything else the literal calls is typeof-guarded
  const ctx = vm.createContext(Object.assign({ console, setTimeout, clearTimeout, JSON, Math, Object, Array, String, Date, parseInt, VERSION: L.version, localTable: true, net: { boards: {}, roster: [] },
    MP_HANDLERS: { board(){}, log(){}, say(){}, chat(){}, fx(){} }, log(){} }, extra || {}));
  vm.runInContext((L.coreSrc ? L.coreSrc + '\n' : '') + (L.cmbSrc ? L.cmbSrc + '\n' : '') + L.bridgeSrc + '\n' + L.fanSrc + '\nthis.hotBridge = hotBridge; this.hotFanOut = hotFanOut;', ctx);
  withPiles(ctx.hotBridge, L.bridgeSrc); return ctx;
}
/* The server's pile messages (pileReturn, shufPile, reveal, pileTake), which the client's bridge does not answer yet (handoff to main, 22 Dec 2026):
   answered here field for field, and `joined` says so (piles: true), so the serverless tables play the cards that look at or move cards of
   the library as an online table does. A bridge with its own cases is left alone. */
function withPiles(HB, src){
  if(/case 'pileReturn'/.test(src)) return;
  const from = HB._fromBot, to = HB.toBot, pile = (rec, k) => k === 'crypt' ? rec.crypt : rec.lib, counts = rec => ({ lib: rec.lib.length, crypt: rec.crypt.length });
  HB.toBot = function(seat, m){ return to.call(this, seat, m && m.t === 'joined' && m.piles === undefined ? Object.assign({}, m, { piles: true }) : m); };
  HB._fromBot = function(seat, rec, m){
    const t = m && m.t; if(!rec || !rec.lib || !(t === 'pileReturn' || t === 'shufPile' || t === 'reveal' || t === 'pileTake')) return from.call(this, seat, rec, m);
    if(t === 'pileReturn'){ const name = String(m.name || '').trim(), p = pile(rec, m.kind); if(!name) return; if(m.pos === 'bottom') p.unshift(name); else { p.push(name); if(m.pos === 'shuffle') this._shuffle(p); } }
    else if(t === 'shufPile') this._shuffle(pile(rec, m.pile));
    else if(t === 'reveal'){ const p = pile(rec, m.kind), names = []; for(let i = 0; i < Math.min(30, Math.max(1, m.n | 0)) && p.length; i++) names.push(p.pop()); this.toBot(seat, Object.assign({ t: 'revealed', names, kind: m.kind === 'crypt' ? 'crypt' : 'lib' }, counts(rec))); }
    else { const p = pile(rec, m.pile), i = p.lastIndexOf(m.name); if(i < 0) return this.toBot(seat, { t: 'err', msg: 'That card is no longer there.' }); p.splice(i, 1); this.toBot(seat, Object.assign({ t: 'drew', zone: m.pile === 'crypt' ? 'uncontrolled' : 'hand', kind: m.pile === 'crypt' ? 'crypt' : 'lib', name: m.name, took: true }, counts(rec))); }
    rec.lastAt = Date.now(); if(t !== 'reveal' && t !== 'pileTake') this.toBot(seat, Object.assign({ t: 'pileN' }, counts(rec)));
  };
}

async function runTable(opts){
  const o = Object.assign({ decks: ['malkavian', 'tremere', 'nosferatu', 'ventrue'], seed: 1, rounds: 25, startPool: 30, askSecs: 3, paceMs: 0, persona: 'expert', deckname: false, arm: 'asis', out: null,
    client: path.join(__dirname, 'elysium-vtes-bord.html'), bot: path.join(__dirname, 'elysium-bot.js'), cardfx: path.join(__dirname, 'elysium-cardfx.json'), stuckMs: 90000, progress: null, deckDir: __dirname }, opts || {});
  const { Bot, ARCHETYPES, BOT_VERSION } = require(path.resolve(o.bot));
  const realRandom = Math.random; let s = (o.seed >>> 0) || 1; Math.random = () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };   // the bridge shuffles with Math.random: a seed repeats the deal
  try {
    const L = liftBridge(o.client), dropped = {}, humanLog = [];
    if(o.arm === 'nohold'){ const F = "if (!(m.i === 0 && (hotBridge._cfg || [])[seat - 1] && (hotBridge._cfg || [])[seat - 1].bot))"; if(L.bridgeSrc.indexOf(F) < 0) throw new Error('arm nohold: the bridge has no Hold-on filter to remove (already gone?)'); L.bridgeSrc = L.bridgeSrc.replace(F, 'if (true)'); }   // v1.1.0: 'what if main removes the v2.6.95 filter' -- a bot's say{i:0} then reaches every bot, as on the server
    const ctx = bridgeIn(L, { MP_HANDLERS: { board(){}, log(m){ humanLog.push(m); }, say(){}, chat(){}, fx(){} } });
    const HB = ctx.hotBridge, orig = HB._fromBot.bind(HB), room = { tally: null }, roster = [];
    let holdsRelayed = 0; const toBot0 = HB.toBot.bind(HB); HB.toBot = function(seat, m){ if(m && m.t === 'say' && m.i === 0 && ((HB._cfg || [])[(m.seat | 0) - 1] || {}).bot) holdsRelayed++; return toBot0(seat, m); };   // v1.1.0: how many times one bot's 'Hold on...' reached another bot
    const HANDLED = new Set((L.bridgeSrc.match(/case '([A-Za-z]+)'/g) || []).map(x => x.slice(6, -1)));   // v1.0.1: read from the LIFTED source -- when main adds a case, the verb leaves the dropped list by itself
    let round = 0, turnSeat = 0; const wireT0 = Date.now();   // v1.5.0: round and turnSeat are read by o.onWire (round was declared below the bots before)
    HB._fromBot = function(seat, rec, m){
      if(o.onWire) o.onWire({ ms: Date.now() - wireT0, round, turn: turnSeat, seat, who: rec && rec.name, m });   // v1.5.0: what the bot handed the bridge, before the bridge relays it
      if(m && typeof m.t === 'string' && !HANDLED.has(m.t)) dropped[m.t] = (dropped[m.t] || 0) + 1;   // counted in every arm: what a bot SAID that the shipped bridge has no case for
      if(o.arm !== 'asis' && m && m.t === 'tally'){   // the server's handler, field for field
        const mode = ['block', 'vote', 'combat', 'free'].includes(m.mode) ? m.mode : null, prev = (room.tally && room.tally.mode === mode) ? room.tally : null;
        const f = (k, lo, hi, d) => (k in m) ? Math.max(lo, Math.min(hi, m[k] | 0)) : (prev ? prev[k] : d);
        const t = { mode, a: f('a', 0, 99, 0), b: f('b', 0, 99, 0), ph: f('ph', 0, 6, 0), rd: Math.max(1, f('rd', 1, 99, 1)) };
        room.tally = mode ? t : null; const out = Object.assign({ t: 'tally', who: rec.name }, t); if(m.res) out.res = 1;
        Object.keys(HB.seats).forEach(k => HB.toBot(+k, out)); return; }
      if(o.arm === 'full' && m && m.t === 'bounty'){
        const me = roster.find(q => q.seat === seat); if(me) me.out = true;
        const n = roster.length; let pred = null; for(let k = 1; k < n; k++){ const q = roster[(seat - 1 - k + n * 8) % n]; if(!q.out){ pred = q; break; } }
        if(pred) HB.toBot(pred.seat, { t: 'bounty', from: rec.name });
        Object.keys(HB.seats).forEach(k => HB.toBot(+k, { t: 'roster', players: roster.map(q => Object.assign({ online: true, vp: 0, vacant: false }, q)) })); return; }
      return orig(seat, rec, m);
    };
    const cardfxData = JSON.parse(fs.readFileSync(o.cardfx, 'utf8'));
    const names = o.decks.map((d, i) => (o.names && o.names[i]) || ('B' + (i + 1) + '-' + d)), ev = [], bots = [];   // v1.5.0: o.names
    HB.reset(names.map(n => ({ name: n, bot: true }))); names.forEach((n, i) => roster.push({ seat: i + 1, name: n, bot: true, out: false }));
    for(let i = 0; i < o.decks.length; i++){ const seat = i + 1;
      const deck = deckFor(ARCHETYPES, o.decks[i], o.deckDir);   // a COPY, as the client embeds them -- never the registry object itself
      const b = new Bot(Object.assign({ name: names[i], room: 'hotseat', pass: '', transport: HB.dialFor(seat, names[i]), cardfxData, deck, persona: (o.personas && o.personas[i]) || o.persona, paceMs: o.paceMs, askSecs: o.askSecs, startPool: o.startPool,
        rngSeed: (Math.imul((o.seed >>> 0) || 1, 2654435761) + Math.imul(seat, 40503)) >>> 0,   // v1.4.1: the bot's own PRNG, pinned by the table's seed and the seat
        log: () => {}, onEvent: (t, d) => { if(t.indexOf('bot:') === 0){ const e = { round, who: names[i], deck: o.decks[i], type: t.slice(4), d }; ev.push(e); if(o.onEvent) o.onEvent(e); } } }, o.deckname ? { deckName: o.decks[i] } : {}, o.knobs || {}, (o.seatKnobs || {})[seat] || {}));
      bots.push(b); await b.connect(); const t0 = Date.now(); while(!(HB.seats[seat] && HB.seats[seat].deck) && Date.now() - t0 < 5000) await new Promise(r => setTimeout(r, 30));
      if(!(HB.seats[seat] && HB.seats[seat].deck)) throw new Error('deck upload never arrived for seat ' + seat); HB.startFor(seat); }
    const t0 = Date.now(); let stuck = null, turnsToOusted = 0;
    outer: for(round = 1; round <= o.rounds; round++){
      for(let seat = 1; seat <= o.decks.length; seat++){
        if(o.arm === 'full' && roster[seat - 1].out) continue;
        if(HB._out && HB._out[seat]) continue;   // v1.1.0: client >= v2.6.122 keeps the roster in the bridge and its sweep skips ousted seats -- follow it; an older bridge has no _out and the config walk stands
        if(bots[seat - 1].out) turnsToOusted++;
        turnSeat = seat;
        const okPass = await new Promise(res => { const to = setTimeout(() => res(false), o.stuckMs); HB.onPass = s2 => { if(s2 === seat){ clearTimeout(to); res(true); } }; HB.turn(seat); });
        if(o.progress) o.progress('r' + round + 's' + seat + (okPass ? '' : ' !STUCK') + ' ' + Math.round((Date.now() - t0) / 1000) + 's pools=' + bots.map(b => b.pool).join('/'));
        if(!okPass){ stuck = { round, seat, seatOut: !!bots[seat - 1].out }; break outer; }
        if(bots.filter(b => !b.out).length <= 1) break outer; } }
    const c = t => ev.filter(e => e.type === t), plays = c('play'), w = x => plays.filter(e => e.d.window === x).length;
    const res = { tool: 'elysium-bot-hotseat 1.5.0', bot: BOT_VERSION, client: L.version, names, personas: names.map((n, i) => (o.personas && o.personas[i]) || o.persona), combatMerge: !!L.cmbSrc, arm: o.arm, deckNamePassed: !!o.deckname, seed: o.seed, decks: o.decks, rounds: Math.min(round, o.rounds), secs: Math.round((Date.now() - t0) / 1000),
      finished: !stuck && bots.filter(b => !b.out).length <= 1, stuck, alive: bots.filter(b => !b.out).map(b => b.o.name), pools: bots.map(b => b.pool), turnsHandedToOustedBots: turnsToOusted, droppedVerbs: dropped, botHoldsRelayedToBots: holdsRelayed,
      manifest: c('manifest').map(e => ({ deck: e.deck, key: e.d.deck, axes: e.d.axes })),
      counts: { through: c('through').length, blocked: c('blocked').length, blockMade: c('block-made').length, stealthCards: w('stealth'), interceptCards: w('react-intercept'), stealthLooks: c('stealth-stack').length,
        interceptLooks: c('intercept-stack').length, bleedTotals: c('bleed-total').length, tallyNet: c('tally-net').length, oustInferred: c('oust-inferred').filter(e => !e.d.undone).length, bountyInferred: c('oust-inferred').filter(e => e.d.myPrey).length, oustedPass: c('ousted-pass').length, ousted: c('ousted').length } };
    if(o.out) fs.writeFileSync(o.out, ev.map(e => JSON.stringify(e)).join('\n'));
    bots.forEach(b => { try { b.close(); } catch(e){} });
    return res;
  } finally { Math.random = realRandom; }
}

/* The deck for a key: the embedded deck (a copy) when the bot has it, else deck-<key>.json from deckDir (v1.4.0). A key is a lowercase word, so a file
   name can never climb out of deckDir. */
function deckFor(ARCHETYPES, key, deckDir){
  if(Object.prototype.hasOwnProperty.call(ARCHETYPES, key)) return JSON.parse(JSON.stringify(ARCHETYPES[key]));   // own keys only: 'constructor' is not a deck
  const f = path.join(deckDir || __dirname, 'deck-' + key + '.json');
  if(/^[a-z0-9]+$/.test(String(key)) && fs.existsSync(f)){
    const d = JSON.parse(fs.readFileSync(f, 'utf8'));
    if(!d || !Array.isArray(d.crypt) || !Array.isArray(d.library)) throw new Error(f + ' is not a playbook {name, crypt, library}');
    return d;
  }
  throw new Error('unknown deck ' + key + ' (not embedded in the bot, and no deck-' + key + '.json in ' + (deckDir || __dirname) + ')');
}

module.exports = { runTable, liftBridge, bridgeIn, deckFor };
if(require.main === module){
  const A = process.argv.slice(2), opt = k => { const i = A.indexOf('--' + k); return i < 0 ? null : A[i + 1]; }, o = { progress: l => process.stderr.write(l + '\n') };
  if(opt('decks')) o.decks = opt('decks').split(','); ['seed', 'rounds'].forEach(k => { if(opt(k)) o[k] = +opt(k); });
  if(opt('start-pool')) o.startPool = +opt('start-pool'); if(opt('ask-secs')) o.askSecs = +opt('ask-secs'); if(opt('persona')) o.persona = opt('persona'); if(opt('deckname')) o.deckname = opt('deckname') === '1';
  if(opt('arm')) o.arm = opt('arm'); if(opt('out')) o.out = opt('out'); if(opt('client')) o.client = opt('client'); if(opt('bot')) o.bot = opt('bot');
  runTable(o).then(r => { console.log(JSON.stringify(r, null, 1)); process.exit(0); }).catch(e => { console.error('HOTSEAT TABLE FAILED:', e.message); process.exit(1); });
}
