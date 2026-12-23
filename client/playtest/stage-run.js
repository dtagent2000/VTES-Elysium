#!/usr/bin/env node
'use strict';
/* ============================================================
   stage-run.js v1.1.2 (23 Dec 2026, client v2.7.0: the careless player goes on to the next minion when the one selected has acted; `--fast` reaches the bots, which it never did) -- three ways to find what a scripted test did not think of
   ------------------------------------------------------------
   people   Three browsers and the real server, no bot. A scenario says who presses what, one named button at a time. Every
            change of a player's Stage is printed, and the scenario's `expect` is checked at the end.
              node stage-run.js people scenarios/people-bounce.json [--board classic|structured]
   random   One browser, a hotseat with bots. A careless player presses the Stage's own buttons (mostly the red one, now and
            then a card or another answer) until the time is up. A state that stands still and every error is printed.
              node stage-run.js random [--board classic] [--bots 3] [--secs 600] [--seed 7] [--blocker] [--fast 500] [-v]
   cards    One browser. A careless player who plays whatever is in the hand, by every gesture: a double click, a drop on a
            vampire of theirs or of somebody else's, a discard, a burn, Undo, and whichever answer the question sheet offers.
            After every step it checks what must always hold: the hand is full but for the cards that are replaced later, no
            card is in two places or in none, a minion card has a minion and a master has none, and each price is paid once
            and at its moment.
              node stage-run.js cards [--board classic] [--deck ventrue|random] [--bots 2 | --people 2] [--secs 120] [--seed 7] [-v]
   All take   [--dir <folder>] [--vtes <local vtes.json>] [--offline] [--shots <folder>]
     --dir      the folder with the client, the server and the bot bundle (default: client/, with the bundle copied beside
                the suite)
     --vtes, --offline   as in playtest-rig.js. The card database is third-party data: never commit it.
     --fast N   the bots' pace in ms, to see more turns. Leave it out to judge how a game feels.
   Exit 0 = played through; 1 = stuck, an error, or an `expect` that did not hold; 2 = it could not start.
   Needs Playwright with Chromium, or PLAYWRIGHT_MODULE (and CHROME, a browser's path) pointing at installed copies.
   Dev tool only, never part of a release.

   A step of a scenario:
     "Anna: Bleed Bob"     Anna presses the button whose text begins so (a row of an open menu or of the question sheet counts too)
     "Anna: *Theo Bell"    selects that ready minion of hers
     "Anna: ^Deflection"   plays that card from her hand
     "Anna: =<js>"         runs one expression in her page
     "700"                 waits so many ms
   ============================================================ */
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');

const arg = (k, d) => { const i = process.argv.indexOf(k); return (i > 0 && i + 1 < process.argv.length) ? process.argv[i + 1] : d; };
const has = k => process.argv.includes(k), sleep = ms => new Promise(r => setTimeout(r, ms));
const CLIENT = path.resolve(__dirname, '..'), REPO = path.resolve(CLIENT, '..'), DIR = path.resolve(arg('--dir', CLIENT));
const VTES = arg('--vtes', null), OFFLINE = has('--offline'), SHOTS = arg('--shots', null), VERBOSE = has('-v');
const BOARD = arg('--board', null), T0 = Date.now(), secs = () => ((Date.now() - T0) / 1000).toFixed(1).padStart(6);
const say = (...a) => console.log(secs(), ...a);

function loadPlaywright(){
  for(const m of [process.env.PLAYWRIGHT_MODULE, 'playwright', '/opt/npm-tools/node_modules/playwright'].filter(Boolean)){ try{ return require(m); }catch(e){} }
  console.error('stage-run: Playwright not found. npm i -D playwright && npx playwright install chromium, or set PLAYWRIGHT_MODULE.'); process.exit(2);
}
async function openPage(browser, url){
  const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } }), page = await ctx.newPage(); page.errs = [];
  page.on('pageerror', e => page.errs.push(String(e && e.stack || e)));
  await ctx.route(u => !/^(127\.0\.0\.1|localhost)$/.test(new URL(u).hostname), route => {
    const p = new URL(route.request().url()).pathname, f = VTES && (/\/vtes\.json$/.test(p) ? VTES : /\/expansions\.json$/.test(p) ? path.join(path.dirname(VTES), 'expansions.json') : null);
    if(f && fs.existsSync(f)) return route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, path: f });
    return OFFLINE ? route.abort() : route.continue();
  });
  await page.goto(url);
  await page.waitForFunction(() => typeof cardTypes !== 'undefined' && cardTypes && cardTypes.size > 1000, null, { timeout: 60000 }).catch(() => { console.error('stage-run: the card database did not load (no internet? pass --vtes <file>).'); process.exit(2); });
  await page.evaluate(() => { conv.showWelcome = false; conv.sfxVol = 0; const w = document.querySelector('#welcome'); if(w) w.remove(); });
  return page;
}
function deckText(key){
  const d = JSON.parse(fs.readFileSync(path.join(REPO, 'bot', 'deck-' + key + '.json'), 'utf8')), rows = L => L.map(c => c.qty + 'x ' + c.name).join('\n');
  return 'Deck Name: ' + d.name + '\n\nCrypt\n' + rows(d.crypt) + '\n\nLibrary\n' + rows(d.library);
}
const shot = (page, name) => SHOTS ? (fs.mkdirSync(SHOTS, { recursive: true }), page.screenshot({ path: path.join(SHOTS, name + '.png') })) : null;

/* ---- what the page does for us ---- */
const stageText = page => page.evaluate(() => { const e = document.querySelector('#stage'); return !e || e.hidden ? '-' : e.innerText.replace(/\s*\n+\s*/g, ' | '); });
const logLines = (page, n) => page.evaluate(n => [...document.querySelectorAll('#log li')].slice(0, n).map(x => x.innerText).reverse(), n);
const debugErrors = page => page.evaluate(() => { const L = _dbgBuf.slice(window._seen | 0); window._seen = _dbgBuf.length; return L.map(x => x.tag + ': ' + x.msg + ' ' + (x.stack || '').split('\n').slice(0, 3).join(' < ')); });
const setBoard = (page, o) => page.evaluate(o => {                                  // named cards on this player's own board
  (o.ready || []).forEach((v, i) => { const c = makeCard(v.name, v.ally ? 'lib' : 'crypt'); c.blood = v.blood | 0; move(c, 'ready', { x: 120 + i * 130, y: 120, faceDown: false }); c.locked = !!v.locked; ensureImg(c); renderCounters(c); (v.on || []).forEach(n => { const k = makeCard(n, 'lib'); move(k, 'ready', { x: 10, y: 10, faceDown: false }); attach(k, c); ensureImg(k); }); });
  (o.torpor || []).forEach(v => { const c = makeCard(v.name, 'crypt'); c.blood = v.blood | 0; move(c, 'torpor', { faceDown: false }); ensureImg(c); renderCounters(c); });
  if(o.hand){ state.zones.hand.slice().forEach(id => move(state.cards.get(id), 'library')); o.hand.forEach(n => move(makeCard(n, 'lib'), 'hand', {})); }
  if(o.pool != null){ state.pool = o.pool; updatePool(); } layout(); schedulePush();
}, o);
const press = (page, label) => page.evaluate(l => {
  const st = document.querySelector('#stage'), hit = b => !b.disabled && b.offsetWidth > 0 && b.textContent.trim().indexOf(l) === 0, ps = document.querySelector('#playSheet');
  if(ps){ const b = [...ps.querySelectorAll('button')].find(b => !b.disabled && ((b.querySelector('.psWho b') || b).textContent.trim().indexOf(l) === 0)); if(!b) return false; b.click(); return true; }      // the question sheet is answered first
  const b = [...document.querySelectorAll('#ctxmenu button, #menu button, .ctx button, .mi')].find(hit) || (st.hidden ? null : [...st.querySelectorAll('.stgB')].find(hit)); if(!b) return false; b.click(); return true;
}, label);
const summary = page => page.evaluate(() => { const L = z => state.zones[z].map(i => state.cards.get(i)).filter(c => c && c.kind === 'crypt').map(c => c.name + ' ' + (c.blood | 0) + (c.locked ? ' L' : '')); return { pool: state.pool, vp: ((net.roster || []).find(r => r.name === net.you) || {}).vp || 0, edge: !!state.edge, ready: L('ready'), torpor: L('torpor'), hand: state.zones.hand.length, counters: avr.mode, action: !!stgAct() }; });

/* ---- people: three browsers, the real server ---- */
async function people(browser){
  const S = JSON.parse(fs.readFileSync(path.resolve(process.argv[3] || ''), 'utf8')), names = Object.keys(S.players), port = 8400 + Math.floor(Math.random() * 400), data = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-people-'));
  const srv = spawn(process.execPath, [path.join(DIR, 'elysium-server.js'), String(port), path.join(DIR, 'elysium-vtes-bord.html'), '--data-dir', data], { stdio: 'ignore' }); await sleep(900);
  const W = {}, board = BOARD || S.board || 'classic'; let bad = 0; say(S.about || '', '(' + board + ')');
  try{
    for(const n of names){ W[n] = await openPage(browser, 'http://127.0.0.1:' + port + '/'); await W[n].evaluate(() => { window.uiDialog = async () => 'ok'; }); }
    for(const [i, n] of names.entries()) await W[n].evaluate(async ([n, first, board]) => {
      openMP(first ? 'create' : 'join'); await new Promise(r => setTimeout(r, 400)); document.querySelector('#mpName').value = n; document.querySelector('#mpRoom').value = 'people'; if(first) document.querySelector('#mpBoard').value = board;
      document.querySelector(first ? '#mpCreate' : '#mpJoin').click(); for(let k = 0; k < 60 && !inRoom(); k++) await new Promise(r => setTimeout(r, 100));
    }, [n, !i, board]);
    for(const [i, n] of names.entries()) await W[n].evaluate(async ([t, seat]) => {
      buildDeck(parseDeck(t)); await new Promise(r => setTimeout(r, 700)); if(shownModal() !== 'lobbyModal'){ try{ openOverlay('lobbyModal'); renderLobby(); }catch(e){} } const b = document.querySelector('.lobseatbtn[data-seat="' + seat + '"]'); if(b) b.click();
    }, [deckText(S.players[n].deck || 'ventrue'), i + 1]);
    await sleep(500); await W[names[0]].evaluate(() => document.querySelector('#lobStart').click()); await sleep(4500);
    for(const n of names){ await W[n].evaluate(() => document.querySelectorAll('#overlay.show, #turnFx.show').forEach(e => e.classList.remove('show'))); await setBoard(W[n], S.players[n]); } await sleep(1200);
    const steps = S.steps.slice(), last = {}; let since = Date.now(), quiet = 0;
    while(quiet < 8){
      await sleep(250); for(const n of names){ const t = await stageText(W[n]); if(t !== last[n]){ last[n] = t; say(n + ': ' + t.slice(0, 340)); } }
      if(!steps.length){ quiet++; continue; }
      if(/^\d+$/.test(steps[0])){ await sleep(+steps.shift()); since = Date.now(); continue; }
      const m = /^(\w+):\s*([*^=]?)(.*)$/.exec(steps[0]), pg = m && W[m[1]]; if(!pg) throw new Error('not a step: ' + steps[0]); let ok = true;
      if(m[2] === '*') ok = await pg.evaluate(n => { const c = [...state.cards.values()].find(c => c.zone === 'ready' && c.name.indexOf(n) === 0); if(!c) return false; selectOnly(c); stgKick(); return true; }, m[3]);
      else if(m[2] === '^') ok = await pg.evaluate(n => { const c = [...state.cards.values()].find(c => c.zone === 'hand' && c.name === n); if(!c) return false; playFromHand(c, false); return true; }, m[3]);
      else if(m[2] === '=') await pg.evaluate(js => { (0, eval)(js); }, m[3]); else ok = await press(pg, m[3]);
      if(ok){ say('        ' + steps.shift()); since = Date.now(); if(m[2]) await sleep(500); } else if(Date.now() - since > 9000){ say('STUCK at "' + steps[0] + '"'); bad++; break; }
    }
    console.log('\n' + (await logLines(W[names[1]], 60)).filter(x => !/^📜|New deal|Clan affiliation/.test(x)).join('\n') + '\n');
    for(const n of names){
      const got = await summary(W[n]), want = (S.expect || {})[n] || {}, errs = W[n].errs.concat(await debugErrors(W[n])); console.log(n + ' ' + JSON.stringify(got)); errs.forEach(e => { bad++; console.log('  ERROR ' + e); });
      Object.keys(want).forEach(k => { if(JSON.stringify(want[k]) !== JSON.stringify(got[k])){ bad++; console.log('  NOT AS EXPECTED: ' + k + ' is ' + JSON.stringify(got[k]) + ', should be ' + JSON.stringify(want[k])); } }); await shot(W[n], path.basename(process.argv[3], '.json') + '-' + n);
    }
  } finally { const gone = new Promise(r => srv.on('exit', r)); srv.kill(); await gone; fs.rmSync(data, { recursive: true, force: true }); }
  console.log(bad ? '\nFAIL (' + bad + ')' : '\nPASS'); return bad;
}

/* ---- random: a hotseat with bots ---- */
async function random(browser){
  const board = BOARD || 'classic', N = +arg('--bots', 3), SECS = +arg('--secs', 600), seed = +arg('--seed', 1), fast = +arg('--fast', 0), blocker = has('--blocker'), decks = arg('--decks', 'brujah,ventrue,tremere,nosferatu,toreador').split(',');
  const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if(!f.startsWith(DIR + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  const port = await new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv.address().port))); let rnd = seed * 7919 % 2147483647, bad = 0; const R = () => (rnd = rnd * 16807 % 2147483647) / 2147483647;
  try{
    const page = await openPage(browser, 'http://127.0.0.1:' + port + '/elysium-vtes-bord.html');
    await page.evaluate(async ([board, text, decks, fast]) => {
      await hotLoadBotRes(); const P = [{ name: 'Anna', bot: false, deckText: text }].concat(decks.map((d, i) => ({ name: ['Viktor', 'Lisa', 'Bo', 'Mara'][i], bot: true, deckText: null }))); helperAllOn = true; hotTournSession(false); applyHelper();
      offlineCfg = P.map((p, i) => ({ name: p.name, deckIdx: -1, botP: p.bot ? 'expert' : null, botDeckKey: p.bot ? decks[i - 1] : null })); startHotseat(P, board, { tableSetup: true, tableLayout: 'standard' }); hotSpawnBots(P.map((p, i) => p.bot ? i + 1 : 0).filter(Boolean), P, board);
      if(fast) setInterval(() => Object.values(hotBots).forEach(b => { if(b.o.paceMs !== fast){ b.o.paceMs = fast; b.o.chatPaceMs = 60; b.o.chatFloor = 0; } }), 40);   // each bot as it sits down: none has when hotSpawnBots returns
    }, [board, deckText(arg('--deck', 'ventrue')), decks.slice(0, Math.min(4, N)), fast]); await sleep(1500);
    const end = Date.now() + SECS * 1000; let last = '', since = Date.now(), stuck = 0, clicks = 0, turns = 0, turn = 0;
    while(Date.now() < end && stuck < 6){
      await sleep(260); const s = await page.evaluate(() => { const e = document.querySelector('#stage'), a = stgAct(); return { stage: e.hidden ? '-' : e.innerText.replace(/\s*\n+\s*/g, ' | ').slice(0, 300), turn: net.turnSeat, act: a ? a.kind + ':' + a.step + ':' + a.by : '', bots: Object.values(hotBots).map(b => { const x = b.status(); return x.name + ': ' + x.waitingFor; }), left: net.roster.filter(p => !p.out && !p.vacant).length }; });
      if(s.turn !== turn){ turn = s.turn; turns++; } const key = JSON.stringify(s); if(key !== last){ last = key; since = Date.now(); }
      if(Date.now() - since > (fast ? 14000 : 32000)){ stuck++; say('STANDS STILL ' + key); console.log((await logLines(page, 14)).map(x => '          ' + x).join('\n')); await shot(page, 'still-' + board + '-' + seed + '-' + stuck); await page.evaluate(() => saySend(SAY.indexOf('It resolves'))); since = Date.now(); continue; }
      const did = await page.evaluate(([blocker, r]) => {
        const ov = document.querySelector('#overlay.show'); if(ov){ const B = [...ov.querySelectorAll('button')].filter(b => b.offsetParent), b = B.find(b => /^(OK|Yes|Go on|Continue|Unlock|Close)/i.test(b.textContent.trim())) || B[0]; if(b){ b.click(); return 'a dialog: ' + b.textContent.trim(); } }
        const ps = document.querySelector('#playSheet'); if(ps){ const b = ps.querySelector('.pri') || ps.querySelector('button'); b.click(); return 'the sheet: ' + b.textContent.trim().slice(0, 40); }
        const st = document.querySelector('#stage'); if(st.hidden) return null; const Q = [...st.querySelectorAll('.stgB')].filter(b => !b.disabled), f = re => Q.find(b => re.test(b.textContent)), a = stgAct(); let x = null;
        if(f(/^Go on$/) && r < .5) x = f(/^Go on$/); else if(st.querySelector('.stgWait')) return null;
        else if(a){
          if(blocker && r < .5){ x = f(/^Block with [A-Z]/); if(!x && f(/^Block with/)){ const L = stgBlockers(a); if(L.length){ selectOnly(L[Math.floor(r * 2 * L.length)] || L[0]); stgKick(); return 'selects a blocker'; } } }
          if(!x && r < .25) x = Q.find(b => b.classList.contains('crd')); if(!x && r > .8) x = f(/^Maneuver|^Press to/); x = x || st.querySelector('.stgB.pri') || Q[0];
        } else {
          if(net.turnSeat !== mySeat()) return null; x = f(/^Bring out/) || f(/^Vote on the blood hunt/);
          if(!x && state.phase === 2 && !(p => p && RULES.mayAct(stgRules(p)))(stgPick())){ const c = stgMine().find(c => RULES.mayAct(stgRules(c))); if(c){ selectOnly(c); stgKick(); return 'selects ' + c.name; } }
          if(!x && state.phase === 3 && phaseCount(3) > 0 && state.pool > 12){ const c = state.zones.uncontrolled.map(i => state.cards.get(i)).filter(c => c.kind === 'crypt').sort((p, q) => (stgCapHidden(p) - p.blood) - (stgCapHidden(q) - q.blood))[0]; if(c && (c.blood | 0) < stgCapHidden(c)){ const k = c.id + ':' + c.blood; if(window._xf !== k){ window._xf = k; bumpCounter(c, 1, 'blood'); return 'a transfer'; } window._xf = null; } }
          x = x || st.querySelector('.stgB.pri') || f(/^Influence|^Discard/);
        }
        if(!x) return null; const l = x.textContent.trim(); x.click(); return l;
      }, [blocker, R()]);
      if(did){ clicks++; if(VERBOSE) say('[' + did + '] ' + s.stage.slice(0, 220)); await sleep(240); }
      for(const e of page.errs.splice(0).concat(await debugErrors(page))){ bad++; say('ERROR ' + e); } if(s.left < 2){ say('the game is over'); break; }
    }
    const pace = await page.evaluate(() => Object.values(hotBots).map(b => b.o.paceMs)[0]);
    console.log(JSON.stringify(await summary(page)) + '\n' + JSON.stringify(await page.evaluate(() => net.roster.map(r => r.name + (r.out ? ' (out)' : '') + ' ' + (r.vp || 0) + ' VP')))); await shot(page, 'random-' + board + '-' + seed);
    console.log('\n' + (bad ? 'FAIL' : 'PASS') + ': ' + clicks + ' presses, ' + turns + ' turns, stood still ' + stuck + ' time' + (stuck === 1 ? '' : 's') + ', ' + bad + ' error' + (bad === 1 ? '' : 's') + ' (seed ' + seed + ', ' + board + ', the bots\' beat ' + pace + ' ms)'); if(stuck > 5) bad++;
  } finally { srv.close(); }
  return bad;
}

/* ---- cards: a careless player with a hand full of cards, and a watch on what must always hold ---- */
function randomDeck(R, V){                                                          // 6 vampires of one clan, twice each, and 90 cards of any kind that such a crypt might play
  const L = Array.isArray(V) ? V : Object.values(V), T = c => (c.types || []).join('/'), gr = c => +((/^G(\d+)/.exec(c.suffix || '') || [])[1] || 0), any = A => A[Math.floor(R() * A.length)]; let vs = [];
  for(let i = 0; i < 40 && vs.length < 12; i++){ const g = 1 + Math.floor(R() * 6); vs = L.filter(c => /Vampire/.test(T(c)) && (gr(c) === g || gr(c) === g + 1) && (c.capacity | 0) <= 8 && !/ADV/.test(c.suffix || '')); }
  const clan = any(vs).clan, own = vs.filter(c => c.clan === clan), cr = []; while(cr.length < 6) cr.push(any(own.length > 3 ? own : vs)); const disc = new Set(); cr.forEach(c => (c.disciplines || []).forEach(d => disc.add(String(d).toLowerCase())));
  const fit = L.filter(c => !/Vampire|Imbued|Conviction|Power/.test(T(c)) && (!c.discipline_requirement || (c.discipline_requirement.disciplines || []).some(d => disc.has(String(d).toLowerCase()))) && (!(c.clan_requirement || []).length || c.clan_requirement.indexOf(clan) >= 0));
  const lib = [], take = (re, n) => { const S = fit.filter(c => re.test(T(c))); for(let i = 0; i < n && S.length; i++) lib.push(any(S)); }; take(/Master/, 22); take(/Equipment|Ally|Retainer/, 14); take(/^Action$|Political/, 16); take(/Modifier/, 13); take(/Reaction/, 11); take(/Combat/, 14); take(/Event/, 2);
  const nm = c => c.printed_name + (c.suffix ? ' (' + c.suffix.replace(/ .*/, '') + ')' : ''), rows = A => { const m = {}; A.forEach(x => { m[x] = (m[x] || 0) + 1; }); return Object.keys(m).map(k => m[k] + 'x ' + k).join('\n'); };
  return 'Deck Name: Random\n\nCrypt\n' + rows(cr.concat(cr).map(nm)) + '\n\nLibrary\n' + rows(lib.map(nm));
}
async function cards(browser){
  const board = BOARD || 'structured', PEOPLE = +arg('--people', 0), N = PEOPLE ? 0 : +arg('--bots', 2), SECS = +arg('--secs', 120), seed = +arg('--seed', 1), key = arg('--deck', 'ventrue'), all = fs.readdirSync(path.join(REPO, 'bot')).filter(f => /^deck-.*\.json$/.test(f)).map(f => f.slice(5, -5));
  let rnd = (seed * 7919 + 13) % 2147483647, bad = 0; const R = () => (rnd = rnd * 16807 % 2147483647) / 2147483647, any = A => A[Math.floor(R() * A.length)];
  if(key === 'random' && !VTES){ console.error('stage-run: a random deck needs --vtes <local vtes.json>'); return 1; } const text = key === 'random' ? randomDeck(R, JSON.parse(fs.readFileSync(VTES, 'utf8'))) : deckText(key), decks = Array.from({ length: Math.min(4, N) }, () => any(all));
  const T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json' };
  const srv = http.createServer((q, r) => { const f = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if(!f.startsWith(DIR + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
  const port = await new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));
  try{
    const page = await openPage(browser, 'http://127.0.0.1:' + port + '/elysium-vtes-bord.html');
    await page.evaluate(async ([board, text, decks, people]) => {
      if(decks.length) await hotLoadBotRes(); const P = [{ name: 'Anna', bot: false, deckText: text }].concat(decks.map((d, i) => ({ name: ['Viktor', 'Lisa', 'Bo', 'Mara'][i], bot: true, deckText: null })), Array.from({ length: people }, (_, i) => ({ name: ['Bea', 'Cid', 'Dan', 'Eve'][i], bot: false, deckText: text }))); helperAllOn = true; hotTournSession(false); applyHelper();
      offlineCfg = P.map((p, i) => ({ name: p.name, deckIdx: -1, botP: p.bot ? 'expert' : null, botDeckKey: p.bot ? decks[i - 1] : null })); startHotseat(P, board, { tableSetup: true, tableLayout: 'standard' }); if(decks.length) hotSpawnBots(P.map((p, i) => p.bot ? i + 1 : 0).filter(Boolean), P, board);
      setInterval(() => Object.values(hotBots).forEach(b => { if(b.o.paceMs !== 60){ b.o.paceMs = 60; b.o.chatPaceMs = 60; b.o.chatFloor = 0; } }), 40);
      const W = window._W = { pays: [], outs: [], plays: [] }, sp = stgPay, so = stgOutcome, pg = playGo, un = undo;      // a notebook of what is played and paid; nothing is changed
      stgPay = function(F){ W.pays.push({ card: F && F.name, n: (stgS().act || {}).n }); return sp.apply(this, arguments); };
      stgOutcome = function(a, me, mine){ const r = so.apply(this, arguments); if(mine) W.outs.push({ n: a.n, card: a.card || null, kind: a.kind, out: a.out, paid: !!stg.done['a' + a.n + ':' + me + ':paid'] }); return r; };
      undo = function(){ W.plays.forEach(e => { e.told = 1; }); return un.apply(this, arguments); };
      playGo = function(c, F, D, o){ const n = W.pays.length, e = { card: c.name, p: D.p, who: D.who ? D.who.name : null, plain: !!D.plain, special: !!D.special, cost: F ? RULES.cost(F) : null, id: c.id, mine: stgMine().length, at: Date.now(), my: stgTurn() === stgMe() && state.phase === 2, once: F && D.p && !D.plain ? RULES.puts(F.text, D.md && D.md.at, D.p, F.types) === null : false }; W.plays.push(e); const r = pg.apply(this, arguments); e.paid = W.pays.length - n; return r; };
    }, [board, text, decks, Math.min(4, PEOPLE)]); await sleep(1500);
    const crypt = text.split(/\n\s*Library/i)[0].split('\n').map(l => (/^\d+x (.+)$/.exec(l) || [])[1]).filter(Boolean), end = Date.now() + SECS * 1000; let last = '', since = Date.now(), stuck = 0, clicks = 0, short = 0, undone = false;
    while(Date.now() < end && stuck < 4){
      await sleep(130);
      await page.evaluate(names => { if(state.pool < 7){ state.pool = 25; updatePool(); } if(state.zones.torpor.length || state.zones.ready.some(i => { const c = state.cards.get(i); return c && isMinion(c); })) return; for(let i = 0; i < 3; i++){ const c = makeCard(names[(i * 5 + (net.turnNo | 0)) % names.length], 'crypt'); move(c, 'ready', { x: 120 + i * 130, y: 120, faceDown: false }); c.blood = stgCap(c) || 4; ensureImg(c); renderCounters(c); } layout(); schedulePush(); }, crypt);      // nobody runs out of vampires or pool here
      const did = await page.evaluate(([a, b, c]) => {
        const vis = e => e && e.offsetParent !== null, one = (L, r) => L[Math.floor(r * L.length)], ps = document.querySelector('#playSheet');
        if(ps){ const B = [...ps.querySelectorAll('button')].filter(x => x.getAttribute('data-ps') !== 'x' || b < .06), x = c < .45 && B.find(x => x.classList.contains('pri')) || one(B, a); if(!x) return null; const l = 'sheet: ' + x.textContent.trim().slice(0, 40); x.click(); return l; }
        const ov = document.querySelector('#overlay.show'); if(ov){ const A = [...ov.querySelectorAll('button')].filter(vis), B = A.filter(x => !/cancel/i.test(x.textContent)), x = one(B.length ? B : A, a); if(!x) return null; const l = 'dialog: ' + x.textContent.trim().slice(0, 30); x.click(); return l; }
        const mn = document.querySelector('#menu'); if(vis(mn) && mn.children.length){ hideMenu(); return null; }
        const me = mySeat(), H = state.zones.hand.map(i => state.cards.get(i)).filter(Boolean), M = state.zones.ready.map(i => state.cards.get(i)).filter(k => k && !k.faceDown && isMinion(k));
        if(b < .30 && H.length){ const k = one(H, a); if(stgTurn() !== me && !stgTypes(k.name).includes('Reaction') && c < .8) return null; if(c < .5 || !M.length){ playFromHand(k, false); return 'play ' + k.name; } if(c < .72){ const m = one(M, (a * 7) % 1); playCard(k, { on: m, x: 200, y: 150 }); return 'drop ' + k.name + ' on ' + m.name; }
          if(c < .80){ const s = one((net.roster || []).filter(p => p.seat !== me && !p.out), (a * 5) % 1), q = s && one(stgCards(s.seat).filter(q => q.zone === 'ready' && isMinionPub(q)), (a * 3) % 1); if(s){ playCard(k, { seat: s.seat, cid: q ? q.id : null, rx: .5, ry: .5 }); return 'give ' + k.name + ' to ' + s.name; } }
          if(c < .84){ move(k, 'ash'); return 'discard ' + k.name; } if(c < .86){ move(k, 'burned'); return 'burn ' + k.name; } if(c < .9){ undo(); return 'undo'; } playFromHand(k, false); return 'play ' + k.name; }
        if(b < .36 && M.length){ selectOnly(one(M, a)); stgKick(); return 'select'; }
        const st = document.querySelector('#stage'), B = st.hidden ? [] : [...st.querySelectorAll('button.stgB')].filter(x => !x.disabled), x = c < .7 && B.find(x => x.classList.contains('pri')) || one(B, a); if(!x || (x.getAttribute('data-do') === 'endTurn' && b < .6)) return null; const l = x.textContent.trim(); x.click(); return '[' + l + ']';
      }, [R(), R(), R()]);
      if(did){ clicks++; if(VERBOSE) say(did); if(/^undo$|^\[Undo\]$/.test(did)) undone = true; else if(/^(play|drop|give|discard|burn)/.test(did)) undone = false; }
      const s = await page.evaluate(() => { const L = [], z = state.zones, busy = !!(_replT || _ps || document.querySelector('#overlay.show')); for(const k in z) z[k].forEach(id => { const c = state.cards.get(id); if(!c) L.push('a hole in ' + k); else if(c.zone !== k) L.push(c.name + ' is in ' + k + ' and says ' + c.zone); }); state.cards.forEach(c => { if(z[c.zone] && !c.host && z[c.zone].indexOf(c.id) < 0) L.push(c.name + ' says ' + c.zone + ' and is not there'); });
        _W.plays.forEach(e => { if(!e.once || e.told || !e.who || (e.p === 'action' && !e.my)) return; const c = state.cards.get(e.id); if(!c || c.zone !== 'ready' || c.host){ e.told = 1; return; } if(stgAct()){ e.at = Math.max(e.at, Date.now() - 3000); return; } if(Date.now() - e.at > 9000){ e.told = 1; L.push(e.card + ' was used once and lies on the table still'); } });
        const a = stgAct(); return { L, n: z.hand.length, want: handMax() - replOwed(), lib: z.library.length, busy, key: [a ? a.kind + a.step + a.by : '', document.querySelector('#stage').innerText, net.turnSeat, state.phase, z.hand.length, state.pool].join('|'), left: (net.roster || []).filter(p => !p.out && !p.vacant).length }; });
      s.L.slice(0, 3).forEach(x => { bad++; say('WRONG ' + x); }); if(!s.busy && !undone && s.lib > 0 && s.n < s.want){ if(++short === 6){ bad++; say('WRONG the hand has ' + s.n + ' of ' + s.want); } } else short = 0;
      for(const e of page.errs.splice(0).concat(await debugErrors(page))){ bad++; say('ERROR ' + e); }
      if(s.key !== last){ last = s.key; since = Date.now(); } if(Date.now() - since > 25000){ stuck++; say('STANDS STILL ' + s.key.slice(0, 300)); console.log((await logLines(page, 14)).map(x => '          ' + x).join('\n')); await page.evaluate(() => { saySend(SAY.indexOf('It resolves')); if(avr.mode) avrClear(); }); since = Date.now(); } if(s.left < 2){ say('the game is over'); break; }
    }
    const W = await page.evaluate(() => _W), no = (t, e) => { bad++; say('WRONG ' + t + ': ' + JSON.stringify(e)); };
    W.plays.forEach(e => { const k = e.cost; if(!k || e.plain) return; if(/^(master|event|conviction)$/.test(e.p) && e.who) no('played by a minion', e); if(/^(action|modifier|reaction|combat)$/.test(e.p) && !e.who && e.mine) no('played by nobody', e); if((k.pool || k.blood || k.x) && e.p !== 'action' && !e.paid) no('not paid', e); if(e.p === 'action' && !e.special && e.paid) no('paid before it succeeded', e); });
    W.outs.filter(o => o.card).forEach(o => { if(o.out === 'success' && !o.paid) no('a success that was not paid', o); if(o.out !== 'success' && o.kind !== 'political' && W.pays.some(p => p.n === o.n && p.card === o.card)) no('paid, and it did not succeed', o); });      // a political action is paid before its referendum, whatever that decides
    const cnt = {}; W.plays.forEach(e => { cnt[e.p || 'other'] = (cnt[e.p || 'other'] || 0) + 1; }); await shot(page, 'cards-' + board + '-' + seed);
    console.log('\n' + (bad ? 'FAIL' : 'PASS') + ': ' + clicks + ' steps, played ' + JSON.stringify(cnt) + ', ' + W.pays.length + ' prices, ' + W.outs.filter(o => o.card).length + ' card actions ended, stood still ' + stuck + ', wrong or in error ' + bad + ' (seed ' + seed + ', ' + board + ', ' + key + ' against ' + (decks.join(', ') || PEOPLE + ' people') + ')'); if(stuck > 3) bad++;
  } finally { srv.close(); }
  return bad;
}

(async () => {
  const mode = process.argv[2]; if(!/^(people|random|cards)$/.test(mode||'')){ console.error('usage: node stage-run.js people <scenario.json> | random | cards   (the comment at the top says the rest)'); process.exit(2); }
  const browser = await loadPlaywright().chromium.launch({ headless: true, executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] }); let bad = 1;
  try{ bad = await (mode === 'people' ? people(browser) : mode === 'cards' ? cards(browser) : random(browser)); } finally { await browser.close(); } process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
