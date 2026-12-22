#!/usr/bin/env node
'use strict';
/* ============================================================
   play-pool.js v1.0.0 (22 Dec 2026, client v2.6.195) -- every card of the pool, played once at each of its levels
   ------------------------------------------------------------
   A text can be read right and the card still be paid for twice, or lie in the wrong place. This plays them all: on a made-up
   table (two minions of ours that meet what the card asks for, two other boards with a vampire, an ally, a vampire in torpor, a
   location, a weapon and a retainer) every library card goes from the hand through the client's own playCard, at every level it
   is printed at, in the situation its part belongs to (a bleed of ours, a bleed at us, a combat, a phase). Each question gets its red answer, or
   the first one there is. Then two things are compared with what the card itself says: what was paid, and where it ended up.

     node playtest/play-pool.js <vtes.json> [--part action,master] [--card "regex"] [--out file]

   <vtes.json>   KRCG's card file, a local copy. Third-party data: never commit it.
   --part        action, modifier, reaction, combat, master, event, conviction (default: all of them)
   --card        only the cards whose name matches
   --out         one line per level: what was asked, paid, written to the log, and where the card lies

   It prints the levels that differ. A difference is a question, not yet an error: a card that nobody of ours may play is played by the other
   minion, who pays; a level that says it costs less costs less; a card for the uncontrolled region waits for the player's hand.
   Dev tool only, never part of a release.
   ============================================================ */
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const A = process.argv.slice(2), opt = (n, d) => { const i = A.indexOf(n); return i < 0 ? d : A.splice(i, 2)[1]; };
const part = opt('--part', 'all'), rx = opt('--card', ''), out = opt('--out', path.join(os.tmpdir(), 'play-pool.txt')), db = A[0];
if (!db || !fs.existsSync(db)) { console.error('usage: node playtest/play-pool.js <vtes.json> [--part action,master] [--card "regex"] [--out file]'); process.exit(2); }
/* the table is the suite's own (stageTable): the suite is loaded with this one test in it */
const dir = path.resolve(__dirname, '..'), suite = fs.readFileSync(path.join(dir, 'test-client-logic.js'), 'utf8'), mark = '/* ---------- async sections run after the sync battery', at = suite.indexOf(mark);
if (at < 0) { console.error('test-client-logic.js has changed its shape: the marker before its async runner is gone'); process.exit(2); }
const tmp = path.join(dir, '.play-pool-' + process.pid + '.js'); fs.writeFileSync(tmp, suite.slice(0, at) + PAYLOAD() + suite.slice(at));
const r = spawnSync(process.execPath, [tmp], { cwd: dir, encoding: 'utf8', maxBuffer: 1 << 28, timeout: 900000, env: Object.assign({}, process.env, { ELY_ONLY: '^play-pool$', POOL_DB: path.resolve(db), POOL_PART: part, POOL_RX: rx, POOL_OUT: path.resolve(out) }) }); fs.unlinkSync(tmp);
const m = /^POOL (\{.*\})$/m.exec(r.stdout || ''); if (!m) { console.error((r.stdout || '').slice(-1500) + (r.stderr || '').slice(-1500)); process.exit(1); }
const R = JSON.parse(m[1]); R.bad.forEach(x => console.log(x.slice(0, 420))); console.log('\n' + R.levels + ' levels played, ' + R.bad.length + ' to look at. Everything: ' + out);
function PAYLOAD(){ return '\n(' + POOL.toString() + ')();\n'; }
function POOL(){
testA('play-pool', async () => {
  const fs = require('fs'), D = JSON.parse(fs.readFileSync(process.env.POOL_DB, 'utf8')), G = process.env.POOL_PART || 'all', RX = process.env.POOL_RX ? new RegExp(process.env.POOL_RX, 'i') : null, OUT = [], BAD = [];
  const ALL = 'abo ani aus cel chi dai dem dom for mel myt nec obe obf obl obt pot pre pro qui san ser spi str mal tem tha thn val vic vis'.split(' ').map(x => x.toUpperCase());
  let t = null, A = null, S = null, R = null; const Z = { hand: 5, library: 9, crypt: 0, ash: 0, burned: 0 };
  const extra = [{ id: 1, printed_name: 'Omni Stage', suffix: '', kind: 'Crypt', name_variants: [{ name: 'Omni Stage' }], prints: [], types: ['Vampire'], text: 'Camarilla.', capacity: 11, group: '5', clan: 'Ventrue', disciplines: ALL }, { id: 2, printed_name: 'Imbo Stage', suffix: '', kind: 'Crypt', name_variants: [{ name: 'Imbo Stage' }], prints: [], types: ['Imbued'], text: '', capacity: 5, group: '4', clan: 'Avenger', disciplines: ['def', 'inn', 'jus', 'mar', 'red', 'ven', 'viz'] }];
  const open = () => { if (t) t.end(); t = stageTable({ seats: [['You'], ['B2', true], ['B3', true]] }); A = t.A; S = t.S; R = A.RULES; A.processCardData(D.concat(extra), 'all'); A.toast = () => {}; let err = []; t.err = err; };
  const answers = []; const sheet = q => { answers.push(q); if (q.num) return Promise.resolve({ x: Math.min(1, q.num.max) }); const r = (q.rows || [])[0] || (q.rest || [])[0]; if (r) return Promise.resolve((r.opts.find(o => o.pri) || r.opts[0]).v); return Promise.resolve(q.skip ? q.skip.v : null); };
  const boards = () => { const v = (id, n, z, b, o) => Object.assign({ id, name: n, kind: 'crypt', zone: z, blood: b, x: 10, y: 10 }, o || {}), l = (id, n, o) => Object.assign({ id, name: n, kind: 'lib', zone: 'ready', x: 10, y: 10 }, o || {}); const mk = p => [v(p + '1', 'Anson (G2)', 'ready', 4), v(p + '2', 'Gratiano (G4)', 'ready', 5), v(p + '3', 'Dr. Jest (G1)', 'torpor', 1), l(p + '4', 'Gregory Winter', { blood: 3 }), l(p + '5', 'The Rack'), l(p + '6', '.44 Magnum', { host: p + '1' }), l(p + '7', 'Raven Spy', { host: p + '2', blood: 1 })]; return { 2: { pub: { counts: Z, pool: 20, cards: mk('p') } }, 3: { pub: { counts: Z, pool: 20, cards: mk('q') } } }; };
  const fix = (F, p, md) => {                                       // the two minions meet what the card asks for
    const n = R.need(F.text, md) || {}, i = A.cardInfo.get(A.norm('Omni Stage')); const sect = (n.sects || [])[0] || ((n.titles || [])[0] === 'baron' ? 'Anarch' : /archbishop|bishop|cardinal|priscus|regent/.test((n.titles || [])[0] || '') ? 'Sabbat' : /magaji|kholo/.test((n.titles || [])[0] || '') ? 'Laibon' : ((n.not || {}).sects || []).indexOf('Camarilla') >= 0 ? 'Sabbat' : 'Camarilla');
    i.text = sect + '.' + ((n.words || []).filter(w => w !== 'flight').map(w => ' ' + w + '.').join('')); i.sect = sect; i.clansArr = F.clans.length ? [F.clans[0]] : ['Ventrue']; i.title = (n.titles || [])[0] || (n.titled ? 'prince' : ''); i.path = F.path || undefined; i.disciplines = ALL.concat(/FLIGHT/.test((F.disciplines || []).join() + JSON.stringify(md || {})) || (n.words || []).indexOf('flight') >= 0 ? ['FLIGHT'] : []); i.cap = n.max ? Math.min(11, n.max) : 11; i.capacity = i.cap; };
  const lib = D.filter(c => c.kind === 'Library' && (!RX || RX.test(c.printed_name))); let k = 0, levels = 0;
  const parts = c => [...new Set(c.types.map(x => ({ 'Action Modifier': 'modifier', Reaction: 'reaction', Combat: 'combat', Master: 'master', Event: 'event', Conviction: 'conviction' })[x] || 'action'))];
  const realST = global.setTimeout; global.setTimeout = (f, ms, ...a) => realST(f, Math.min(ms || 0, 4), ...a);
  open();
  for (const c of lib) {
    const P = parts(c); for (const p of P) { if (G !== 'all' && G.split(',').indexOf(p) < 0) continue; const F0 = A.PLAY.face(c.printed_name); if (!F0) { BAD.push(c.printed_name + ': no face'); continue; } const U = R.usable(F0.text, p); for (const md of (U.length ? U : [null])) {
      if (++k % 60 === 0) open(); levels++; A.net.hot.on = true; A.clearTable({}); A.STG.reset(); A.net.turnNo = 5; A.net.turnSeat = p === 'reaction' ? 3 : 1; A.state.pool = 20; A.state.phaseUsed.master = 0; A.state.edge = false; A.net.boards = boards(); A.net.hot.boards = { 2: '{}', 3: '{}' }; A.avrClear(); answers.length = 0; A.PLAY.sheet = sheet;
      const F = A.PLAY.face(c.printed_name), imb = F.types.indexOf('Power') >= 0 || (F.types.indexOf('Conviction') >= 0) || /\bimbued\b/.test((R.need(F.text, md) || {}).raw || '') || (F.clans.length && /Avenger|Defender|Innocent|Judge|Martyr|Redeemer|Visionary/.test(F.clans[0])); fix(F, p, md); if (imb && F.clans.length) A.cardInfo.get(A.norm('Imbo Stage')).clansArr = [F.clans[0]];
      const w = t.put(imb ? 'Imbo Stage' : 'Omni Stage', 'crypt', 'ready', 9), other = t.put('Horatio (G2)', 'crypt', 'ready', 5); if (A.cardInfo.get(A.norm('Imbo Stage')).types !== 'Imbued') A.cardInfo.get(A.norm('Imbo Stage')).types = 'Imbued'; for (let i = 0; i < 3; i++) A.move(A.makeCard('Blood Doll', 'lib'), 'library', {});
      const card = A.makeCard(c.printed_name, 'lib'); A.move(card, 'hand', {}); const err0 = A.dbgRing ? A.dbgRing.length : 0; let st = '';
      try {
        A.state.phase = p === 'master' ? 1 : p === 'event' ? 4 : 2;
        if (p === 'modifier') { A.minionBleed(w, 1); w.locked = true; if (md && md.after) { t.says(2, 'No block'); if (md.after === 'blocked') { A.STG.reset(); A.minionBleed(w, 1); t.bot(2, '<b class="clog" data-cid="p1">Anson (G2)</b> attempts to block.'); t.bot(2, 'Block: Stealth 0 vs Intercept 1 \u2014 block succeeds.'); A.avrClear(); t.bot(2, 'Combat: 0 vs 0 damage dealt.'); } else await S.do('word', ''); } }
        if (p === 'reaction') { t.bot(3, '<b class="clog" data-cid="q1">Anson (G2)</b> bleeds for 2. Target: <b>You</b>\'s pool.'); if (/locked":"only|locked: ?.?only/.test(JSON.stringify(R.players(F.text, p, md)))) w.locked = true; }
        if (p === 'combat') { S.rushGo(w, 2, A.net.boards[2].pub.cards[0], { src: 'Rush', st: 0, cost: 0 }); t.says(2, 'Pass'); t.says(2, 'No block'); if (S.act() && S.act().step === 'open') await S.do('word', ''); await t.tick(140); A.PLAY.close && A.PLAY.close(); }
        st = S.act() ? S.act().kind + '/' + S.act().step : '-'; const b0 = w.blood, p0 = A.state.pool, L0 = t.lines().length;
        const P0 = R.players(F.text, p, md), who = p === 'modifier' && P0.other === 'only' ? other : p === 'combat' && P0.out === 'only' ? other : w; const okp = R.byMinion(p) ? { actor: who, md: md || undefined } : {};
        const bl0 = who.blood, ok = await A.PLAY.card(card, okp); const after = t.lines().slice(L0).map(x => x.replace(/\s+/g, ' ')); let shown = after.join(' // ');
        const mid = { blood: bl0 - who.blood, pool: p0 - A.state.pool }; if (p === 'action' && S.act()) { t.says(2, 'No block'); t.says(3, 'No block'); t.says(2, 'Pass'); t.says(3, 'Pass'); const a = S.act(); if (a && a.ref) { await S.do('vote', ''); t.says(2, 'It resolves'); A.minionReset && 0; S.feed(1, { k: 'say', p: 'It resolves' }); S.feed(1, { k: 'terms', card: F.name, txt: 'x' }); S.feed(1, { k: 'count', f: 3, a: 0, ok: true }); S.feed(1, { k: 'result', ok: true, card: F.name, txt: 'x' }); } else if (a && a.step !== 'over') { S.feed(1, { k: 'say', p: 'It resolves' }); if (S.act()) { t.says(a.tg[0] || 2, 'Pass'); t.says(a.tg[0] || 2, 'No reaction'); } } } await t.tick(12); await t.tick(6);
        const kx = R.cost(F, p), x = kx.x ? (answers.find(q => q.num) ? Math.min(1, answers.find(q => q.num).num.max) : 0) : null, bill = { pool: kx.x === 'pool' ? x : kx.pool, blood: Math.max(0, (kx.x === 'blood' ? x : kx.blood)) }, paid = { pool: p0 - A.state.pool, blood: bl0 - who.blood }, says = (/^(?:modifier|reaction|combat)$/.test(p) && md && R.moment(F.text, md).pays) || {}; for (const u of ['pool', 'blood']) bill[u] += (says[u] | 0) + (says.x === u ? Math.min(1, (answers.find(q => q.num) || { num: { max: 0 } }).num.max) : 0);   // 'Burn 1 blood to ...': a price in the text is paid as the card is played; an action's belongs to its effect
        const e = (A.dbgRing || []).slice(err0).map(String).join(' '); const fin = card.host ? 'on ' + (A.state.cards.get(card.host) || {}).name : t.T.got[2].concat(t.T.got[3]).some(m => m.t === 'given' && m.name === F.name) ? 'GIVEN' : card.zone; const used = (S.stg.used || []).some(q => (q.id || q) === card.id) ? ' (used)' : '', wait = (S.stg.wait || []).length ? ' (waits)' : ''; if (t.T.got[2]) t.T.got[2].length = 0; if (t.T.got[3]) t.T.got[3].length = 0;
        const line = F.name + ' [' + ((md && md.at) || []).join('][') + ((md && md.tag) || '') + '] ' + p + ' {' + st + '} ' + (ok ? '' : 'NOT PLAYED ') + 'price ' + bill.pool + 'p' + bill.blood + 'b paid ' + paid.pool + 'p' + paid.blood + 'b (as played ' + mid.pool + 'p' + mid.blood + 'b) -> ' + fin + used + wait + ' | asked ' + answers.map(q => q.num ? 'X' : (q.q || '').replace(/<[^>]+>/g, '') + '=' + ((q.rows || [])[0] ? q.rows[0].name : (q.rest || [])[0] ? '(' + q.rest[0].name + ')' : (q.skip || {}).label)).join(' ; ') + ' | ' + shown; OUT.push(line);
        const U1 = R.puts(F.text, md, p, F.types), where = card.host ? 'on' : fin === 'GIVEN' ? 'given' : wait ? 'waits' : used || card.zone === 'ash' || card.zone === 'burned' ? 'used' : card.zone, eq2 = F.types.some(q => /Equipment|Retainer/.test(q)) ? 'on' : F.types.indexOf('Ally') >= 0 ? 'ready' : !U1 ? 'used' : U1.when ? 'waits|on|given|ready' : U1.to === 'gone' ? 'used' : U1.to === 'play' ? 'ready' : U1.to === 'seat' || U1.to === 'actorSeat' ? 'given' : 'on|given'; const PL = p === 'combat' && U1 && U1.to !== 'self' && /\b[Ss]trike(?:, ranged)?:/.test(R.said(F.text, md).join(' ')) ? true : eq2.split('|').indexOf(where) >= 0;
        const own = R.byMinion(p); if (!ok) BAD.push('NOT PLAYED ' + line); else if (e && !/card database/.test(e)) BAD.push('ERROR ' + e.slice(0, 300) + ' ' + line); else if (paid.pool !== bill.pool || (own && paid.blood !== bill.blood)) BAD.push('PRICE ' + line); else if (!PL) BAD.push('PLACE wants ' + JSON.stringify(U1 && { to: U1.to, when: U1.when, want: U1.want && U1.want.raw }) + ' got ' + where + ' ' + line);
      } catch (x) { BAD.push('THREW ' + c.printed_name + ' ' + p + ' ' + (md && md.at) + ': ' + (x && x.stack || x).toString().split('\n').slice(0, 3).join(' ')); }
    } }
  }
  global.setTimeout = realST;
  fs.writeFileSync(process.env.POOL_OUT, OUT.join('\n') + '\n'); process.stdout.write('\nPOOL ' + JSON.stringify({ levels, bad: BAD }) + '\n'); t.end();
});
}
