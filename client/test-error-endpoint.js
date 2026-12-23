#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium - test-error-endpoint (srv-2.6.25, B-54; + the bot statics, srv-2.6.28 / srv-2.6.43)
   Live end-to-end smoke for POST /client-error: spawns the REAL
   server on a random port with a FRESH tmp --data-dir (the diag
   lesson: an unisolated data dir lets a stale snapshot poison
   the next run), then exercises accept / oversize / flood.
   Complements the sync unit tests in test-server-dispatch.js,
   which cover errScrub/errRecord/handleClientError under the
   harness fs stub -- THIS file proves the disk actually gets
   the JSONL row and the rate limiter holds over real HTTP.

   Run:  node test-error-endpoint.js [path/to/elysium-server.js]
   Needs Node >= 18 (global fetch).
   ============================================================ */
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os');

const SRV  = process.argv[2] || path.resolve(__dirname, 'elysium-server.js');
const PORT = 20000 + Math.floor(Math.random() * 20000);
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-errtest-'));
const LOG  = path.join(DATA, 'elysium-errors.log');
const URL_ = 'http://127.0.0.1:' + PORT + '/client-error';

let pass = 0, fail = 0; const failed = [];
function ok(c, name){ if (c){ pass++; console.log('  \u2713 ' + name); } else { fail++; failed.push(name); console.log('  \u2717 ' + name); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
function lines(){ try { return fs.readFileSync(LOG, 'utf8').trim().split('\n').filter(Boolean); } catch (e) { return []; } }

(async () => {
  const rowAt = (d, m) => JSON.stringify({ ts: new Date(Date.now() - d * 86400000).toISOString(), kind: 'crash', ver: '2.6.1', msg: m }) + '\n';   /* srv-2.6.58: what an earlier start left behind */
  fs.writeFileSync(LOG, rowAt(90, 'three months old')); fs.writeFileSync(LOG + '.1', rowAt(61, 'too old') + rowAt(59, 'young enough') + '{"ts":"20', { mode: 0o600 });   /* and half a line, of a server that was killed while it wrote */
  console.log('\nElysium - error endpoint live smoke (port ' + PORT + ', data ' + DATA + ')\n');
  const child = spawn(process.execPath, [SRV, String(PORT), '--data-dir', DATA], { stdio: ['ignore', 'pipe', 'pipe'] });
  let up = false;
  child.stdout.on('data', d => { if (/Data:|listening|port/i.test(String(d))) up = true; });
  child.stderr.on('data', () => {});
  const t0 = Date.now();
  while (!up && Date.now() - t0 < 8000) await sleep(100);
  ok(up, 'server boots on a random port with an isolated tmp --data-dir');
  ok(!fs.existsSync(LOG) && fs.readFileSync(LOG + '.1', 'utf8').split('\n').filter(Boolean).length === 1 && /young enough/.test(fs.readFileSync(LOG + '.1', 'utf8')) && !fs.readdirSync(DATA).some(f => /errors.*tmp/.test(f)),
     'srv-2.6.58: records older than sixty days are gone after the start, on the disk as well, and nothing else is but half a line');
  ok(fs.readFileSync(LOG + '.1', 'utf8').endsWith('\n') && (process.platform === 'win32' || (fs.statSync(LOG + '.1').mode & 0o777) === 0o600), 'srv-2.6.58: the next record begins a line of its own, and who may read the file is as it was');
  for (const f of [LOG, LOG + '.1']) try { fs.unlinkSync(f); } catch (e) {}   /* the rest begins with an empty log, on an older server too */

  /* 1) a valid post answers 204 and lands exactly one whitelisted JSONL row -- B-63: WITH a dump that round-trips */
  const r1 = await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'report', ver: '2.6.60', note: 'smoke', evil: 'dropme',
                           ring: [{ t: 1723100000000, m: 'line1' }, 'old-shape line'],
                           summary: { libN: 53, deckName: 'C5' },
                           dump: { game: { turn: 2, deckName: 'C5', libN: 53, cryptN: 9, handN: 7,
                                           hand: ['Vessel'], board: [{ id: 'c1', z: 'ready', s: 1, x: 10, y: 20, n: 'Alpha' },
                                                                     { id: 'r2', z: 'ready', s: 2, x: 30, y: 40, fd: 1 }] },
                                   env: { ua: 'smoke', screen: '1280x800', dpr: 1, decks: [{ name: 'C5', crypt: 12, library: 60, warn: 0 }],
                                          settings: { autoLock: true, defaultView: 'normal', animSpeed: 1.5, sfxIndiv: { unlock: 150 } } } } }) });
  ok(r1.status === 204, 'valid post answers 204');
  await sleep(250);                                    /* appendFile is fire-and-forget */
  let L = lines();
  ok(L.length === 1, 'exactly one JSONL row lands in elysium-errors.log (' + L.length + ')');
  let rec = null; try { rec = JSON.parse(L[0]); } catch (e) {}
  ok(rec && rec.kind === 'report' && rec.note === 'smoke' && rec.evil === undefined
        && rec.summary && rec.summary.libN === 53 && rec.summary.deckName === 'C5',
     'the row is whitelisted: evil dropped, summary picked, note kept');
  ok(rec && rec.dump && rec.dump.game && rec.dump.game.deckName === 'C5'
        && rec.dump.game.board.length === 2 && rec.dump.game.board[1].n === undefined
        && rec.dump.env && rec.dump.env.decks[0].name === 'C5',
     'B-63: the dump round-trips whole -- and the face-down stub stays nameless on disk');
  ok(rec && rec.dump.env.settings && rec.dump.env.settings.autoLock === true
        && rec.dump.env.settings.defaultView === 'normal' && rec.dump.env.settings.animSpeed === 1.5
        && rec.dump.env.settings.sfxIndiv === undefined,
     'srv-2.6.30: settings ride the dump (shape-gated -- the object value was dropped)');
  ok(rec && Array.isArray(rec.ring) && rec.ring[0] && rec.ring[0].m === 'line1' && rec.ring[1] === 'old-shape line',
     'B-63: both ring shapes land ({t,m} kept, bare string kept)');
  ok(rec && rec.ip === undefined, 'no IP address in the record -- the address lives only in the in-memory limiter');

  /* 2) an oversized body is destroyed without writing a row (B-63/T6: the cap moved 32 -> 64 kB, so the probe must exceed 64) */
  let threw = false;
  try { await fetch(URL_, { method: 'POST', body: 'x'.repeat(80 * 1024) }); } catch (e) { threw = true; }
  await sleep(250);
  ok(lines().length === 1, 'an oversized post writes nothing (socket destroyed' + (threw ? ', fetch rejected' : ', server gave no 2xx') + ')');

  /* 3) flood: strikes freeze at ERR_MAX -- the log caps at 10 rows total for this ip/window */
  for (let i = 0; i < 12; i++) {
    try { await fetch(URL_, { method: 'POST', headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ kind: 'crash', msg: 'flood ' + i }) }); } catch (e) {}
  }
  await sleep(400);
  L = lines();
  ok(L.length === 10, 'the window admits ERR_MAX rows total, the flood is swallowed silently (' + L.length + '/10)');

  /* 4) without --admin-pass the log route does not exist */
  const r404 = await fetch('http://127.0.0.1:' + PORT + '/client-errors.txt?key=anything');
  ok(r404.status === 404, 'GET /client-errors.txt is OFF when no --admin-pass is configured');

  /* HB2c (srv-2.6.28): the two bot-loader statics */
  const B = 'http://127.0.0.1:' + PORT;
  /* srv-2.6.57 (#125, 02): the page is the page with a query too -- a join link (PROTOCOL §9), or a link that something has added its own marks to */
  { const at = async u => { const r = await fetch('http://127.0.0.1:' + PORT + u); return { s: r.status, n: (await r.text()).length, h: r.headers.get('content-type') + r.headers.get('cache-control') + !!r.headers.get('x-content-type-options') }; }, page = await at('/');
    let same = page.s === 200 && page.n > 1e5; for (const u of ['/index.html', '/?server=x&room=R&name=N', '/?utm_source=chat', '/?', '/index.html?mode=lite']) { const r = await at(u); same = same && r.s === 200 && r.n === page.n && r.h === page.h; }
    ok(same, 'the page is served with or without a query, the same bytes and headers (srv-2.6.56 answered 404 to every address with one)');
    let none = true; for (const u of ['/index.htmlx', '/index.html/', '/x?server=x', '//?x', '/elysium-saves.json?x']) none = none && (await at(u)).s === 404; ok(none, 'and no other address becomes the page'); }

  const g1 = await fetch(B + '/elysium-bot.js');
  ok(g1.status === 200 && /^application\/javascript/.test(g1.headers.get('content-type') || '')
       && g1.headers.get('x-content-type-options') === 'nosniff'
       && /BOT_VERSION/.test(await g1.text()),
     'GET /elysium-bot.js: 200, application/javascript, nosniff, real bot source');
  const g2 = await fetch(B + '/elysium-cardfx.json');
  let fx28 = null; try { fx28 = JSON.parse(await g2.text()); } catch (e) {}
  ok(g2.status === 200 && /^application\/json/.test(g2.headers.get('content-type') || '')
       && fx28 && fx28.fxv === 1,
     'GET /elysium-cardfx.json: 200, application/json, parses with fxv===1');
  /* srv-2.6.43: the knowledge layer's two data files ride the same route. They are the bot project's release
     artifacts -- beside the server they must serve as JSON with their own shape; absent, the route answers 404
     (the bot simply reads no decks) and this test says which case it measured. */
  for (const [nm, key] of [['elysium-twd-profile.json', 'cards'], ['elysium-twd-archetypes.json', 'archetypes']]) {
    const beside = fs.existsSync(path.join(path.dirname(SRV), nm));
    const gt = await fetch(B + '/' + nm); let jt = null; const body = await gt.text(); try { jt = JSON.parse(body); } catch (e) {}
    if (beside) ok(gt.status === 200 && /^application\/json/.test(gt.headers.get('content-type') || '') && gt.headers.get('x-content-type-options') === 'nosniff' && jt && jt[key],
                   'GET /' + nm + ': 200, application/json, nosniff, parses with `' + key + '` (srv-2.6.43)');
    else ok(gt.status === 404, 'GET /' + nm + ': not beside the server -> 404, nothing else answers (srv-2.6.43; upload the bot release to test the 200)');
  }
  const g3 = await fetch(B + '/elysium-bot.js.bak');
  ok(g3.status === 404, 'a near-name miss 404s -- exact match, not a pattern');
  const g4 = await fetch(B + '/elysium-bot.js%2F..%2Fx');
  ok(g4.status === 404, 'an encoded traversal shape 404s -- req.url never matches, nothing is decoded');

  child.kill('SIGTERM'); await sleep(300);
  try { child.kill('SIGKILL'); } catch (e) {}

  /* 5) second spawn WITH --admin-pass: the pull half end to end */
  const PORT2 = 20000 + Math.floor(Math.random() * 20000);
  const DATA2 = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-errtest2-'));
  const c2 = spawn(process.execPath, [SRV, String(PORT2), '--data-dir', DATA2, '--admin-pass', 's3cr3t'], { stdio: ['ignore', 'pipe', 'pipe'] });
  let up2 = false; c2.stdout.on('data', d => { if (/Data:|listening|port/i.test(String(d))) up2 = true; }); c2.stderr.on('data', () => {});
  const t1 = Date.now(); while (!up2 && Date.now() - t1 < 8000) await sleep(100);
  ok(up2, 'admin-pass server boots');
  await fetch('http://127.0.0.1:' + PORT2 + '/client-error', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'crash', ver: '2.6.55', msg: 'needle-for-the-pull-test' }) });
  await sleep(250);
  const rBad = await fetch('http://127.0.0.1:' + PORT2 + '/client-errors.txt?key=wrong');
  ok(rBad.status === 404, 'a wrong admin key answers 404-uniform');
  const rOk = await fetch('http://127.0.0.1:' + PORT2 + '/client-errors.txt?key=s3cr3t');
  const txt = rOk.status === 200 ? await rOk.text() : '';
  ok(rOk.status === 200 && txt.includes('needle-for-the-pull-test'), 'the right key pulls the posted record back out (' + rOk.status + ')');
  const rDl = await fetch('http://127.0.0.1:' + PORT2 + '/client-errors.txt?key=s3cr3t&dl=1');
  ok(/attachment/.test(rDl.headers.get('content-disposition') || ''), 'dl=1 serves as a .txt download');

  /* 6) maintenance control end to end: arm -> status -> clear */
  const mOn = await fetch('http://127.0.0.1:' + PORT2 + '/admin/maintenance?key=s3cr3t&on=1&hours=1&msg=smoke-drain');
  const jOn = mOn.status === 200 ? await mOn.json() : {};
  ok(mOn.status === 200 && jOn.active === true && /smoke-drain/.test(jOn.msg || ''), 'arming answers 200 with active:true');
  const mOff = await fetch('http://127.0.0.1:' + PORT2 + '/admin/maintenance?key=s3cr3t&off=1');
  const jOff = mOff.status === 200 ? await mOff.json() : { active: true };
  ok(jOff.active === false, 'off clears the window');
  const mBad = await fetch('http://127.0.0.1:' + PORT2 + '/admin/maintenance?key=nope&on=1');
  ok(mBad.status === 404, 'the control is 404-uniform to a wrong key');

  c2.kill('SIGTERM'); await sleep(300);
  try { c2.kill('SIGKILL'); } catch (e) {}

  /* 7) srv-2.6.50 THE WATCHED DOOR, live: a boot WRAPS srv-2.6.49's SHA-256 hashes and writes both files at once; the restored
     room opens with its old password over a real socket and nothing else; the page carries a report-only policy holding the
     hash of every script in the very bytes sent; /images/ answers with a sandbox; and a restart ADOPTS the salt: nothing is
     wrapped twice, and a new room with the same password lands in the old save's group (D4). */
  const crypto7 = require('crypto');
  const sha7 = t => crypto7.createHash('sha256').update(t, 'utf8').digest('hex');
  const S1 = /^s1\$[0-9a-f]{32}\$[0-9a-f]{64}$/;
  const DATA3 = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-errtest3-'));
  const SITE = path.join(DATA3, 'site'); fs.mkdirSync(path.join(SITE, 'images'), { recursive: true });
  fs.copyFileSync(path.join(path.dirname(SRV), 'elysium-vtes-bord.html'), path.join(SITE, 'elysium-vtes-bord.html'));
  fs.writeFileSync(path.join(SITE, 'images', 'probe.svg'), '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  fs.mkdirSync(path.join(SITE, 'images', 'card')); for (const [f, t] of [['card/fromzip.webp', 'archive'], ['card/both.webp', 'archive'], ['both.webp', 'own']]) fs.writeFileSync(path.join(SITE, 'images', f), t);   // KRCG's archive of all cards, unpacked into images/ as it is
  fs.writeFileSync(path.join(DATA3, 'elysium-rooms.json'), JSON.stringify([{ name: 'Old50', passHash: sha7('fredag'), refHash: sha7('domare'), hostToken: 'ht',
    created: Date.now(), started: true, everPop: true, players: [{ name: 'Ann', token: 'tk-ann' }] }]));
  fs.writeFileSync(path.join(DATA3, 'elysium-saves.json'), JSON.stringify([{ name: 'friday50', passHash: sha7('fredag'), roomName: 'Old50', savedAt: Date.now(), touchedAt: Date.now(), players: [] }]));
  const boot7 = async port => {
    const c = spawn(process.execPath, [SRV, String(port), path.join(SITE, 'elysium-vtes-bord.html'), '--data-dir', DATA3], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', upx = false; c.stdout.on('data', d => { out += d; if (/Data:/.test(out)) upx = true; }); c.stderr.on('data', () => {});
    const t = Date.now(); while (!upx && Date.now() - t < 8000) await sleep(100);
    return { c, up: upx, out: () => out };
  };
  const files7 = () => { try { return { rooms: JSON.parse(fs.readFileSync(path.join(DATA3, 'elysium-rooms.json'), 'utf8')),
                                       saves: JSON.parse(fs.readFileSync(path.join(DATA3, 'elysium-saves.json'), 'utf8')) }; } catch (e) { return { rooms: [], saves: [] }; } };
  const ws7 = (port, msg) => new Promise(res => {                                   // Node 22's own WebSocket; the first joined/err answers
    let done = false; const ws = new WebSocket('ws://127.0.0.1:' + port);
    const fin = v => { if (!done){ done = true; try { ws.close(); } catch (e) {} res(v); } };
    ws.onopen = () => ws.send(JSON.stringify(msg));
    ws.onmessage = ev => { let m = null; try { m = JSON.parse(String(ev.data)); } catch (e) {} if (m && (m.t === 'joined' || m.t === 'err')) fin(m); };
    ws.onerror = () => fin(null); setTimeout(() => fin(null), 4000);
  });
  const PORT3 = 20000 + Math.floor(Math.random() * 20000);
  const b1 = await boot7(PORT3);
  ok(b1.up && /\b3 stored password hash\(es\) moved from SHA-256 to scrypt/.test(b1.out()), 'srv-2.6.50: the boot wraps the room\'s two old hashes and the save\'s one, and says so');
  await sleep(400);
  let F = files7();
  const old = F.rooms.find(r => r.name === 'Old50') || {}, fri = F.saves.find(x => x.name === 'friday50') || {};
  const raw7 = fs.readFileSync(path.join(DATA3, 'elysium-rooms.json'), 'utf8') + fs.readFileSync(path.join(DATA3, 'elysium-saves.json'), 'utf8');
  ok(S1.test(old.passHash || '') && S1.test(old.refHash || '') && S1.test(fri.passHash || '') && !/"[0-9a-f]{64}"/.test(raw7),
     'both files are written at once: s1 everywhere, no SHA-256 hash left on disk');
  ok(fri.passHash === old.passHash, 'the save and its room land on the same hash (the group rule)');
  if (typeof WebSocket === 'function'){
    const bad = await ws7(PORT3, { t: 'join', room: 'Old50', name: 'Bob', pass: 'fel' });
    ok(bad && bad.t === 'err' && /Wrong password/.test(bad.msg || ''), 'over a real socket: the restored room refuses a wrong password');
    const good = await ws7(PORT3, { t: 'join', room: 'Old50', name: 'Bob', pass: 'fredag' });
    ok(good && good.t === 'joined', 'and seats its old one');
  } else console.log('  (the socket checks need Node 22\'s WebSocket -- skipped here)');
  const pg = await fetch('http://127.0.0.1:' + PORT3 + '/');
  const body7 = await pg.text(), pol7 = pg.headers.get('content-security-policy-report-only') || '';
  const want7 = []; body7.replace(/<script\b[^>]*>([\s\S]*?)<\/script>/g, (a, t) => { const h = "'sha256-" + crypto7.createHash('sha256').update(t, 'utf8').digest('base64') + "'"; if (want7.indexOf(h) < 0) want7.push(h); return a; });
  ok(pg.status === 200 && want7.length >= 2 && want7.every(h => pol7.includes(h)) && !pg.headers.get('content-security-policy'),
     'GET /: a REPORT-ONLY policy holding the hash of every script in the bytes sent (' + want7.length + '), and no enforcing one');
  ok(pol7.includes("connect-src 'self' ws://127.0.0.1:" + PORT3 + ' wss://127.0.0.1:' + PORT3) && pg.headers.get('x-frame-options') === 'DENY',
     'its own host spelled out for the sockets; the old hardening headers stay');
  const im7 = await fetch('http://127.0.0.1:' + PORT3 + '/images/probe.svg');
  ok(im7.status === 200 && /sandbox/.test(im7.headers.get('content-security-policy') || '') && /default-src 'none'/.test(im7.headers.get('content-security-policy') || ''),
     'GET /images/probe.svg: a sandbox policy -- opened on its own, the SVG\'s script never runs');
  const pic = async n => { const r = await fetch('http://127.0.0.1:' + PORT3 + '/images/' + n); return [r.status, r.headers.get('content-type'), await r.text()].join(' '); }, got7 = await Promise.all(['fromzip.webp', 'both.webp', 'nowhere.webp', 'card/fromzip.webp', 'card%2ffromzip.webp', '..%2fcard%2ffromzip.webp'].map(pic));
  ok(got7[0] === '200 image/webp archive' && got7[1] === '200 image/webp own', 'a picture that lies in images/card/, where the archive of all cards puts it, is served like one in images/, and one in images/ goes first (' + got7.slice(0, 2).join(', ') + ')');
  ok(got7.slice(2).every(x => /^404 /.test(x)), 'and an address still names no folder');
  b1.c.kill('SIGTERM'); await sleep(500); try { b1.c.kill('SIGKILL'); } catch (e) {}
  const before = JSON.stringify(files7().saves.map(x => x.passHash));
  const PORT4 = 20000 + Math.floor(Math.random() * 20000);
  const b2 = await boot7(PORT4);
  ok(b2.up && !/moved from SHA-256/.test(b2.out()), 'a restart wraps nothing twice');
  if (typeof WebSocket === 'function'){
    const mk = await ws7(PORT4, { t: 'create', room: 'New50', name: 'Cid', pass: 'fredag', lobby: true });
    ok(mk && mk.t === 'joined', 'a new room with the same password is created after the restart');
    const again = await ws7(PORT4, { t: 'join', room: 'Old50', name: 'Dan', pass: 'fredag' });
    ok(again && again.t === 'joined', 'the restored room still opens with its password after a second start');
  }
  b2.c.kill('SIGTERM'); await sleep(500); try { b2.c.kill('SIGKILL'); } catch (e) {}
  F = files7();
  const nw = F.rooms.find(r => r.name === 'New50');
  ok(JSON.stringify(F.saves.map(x => x.passHash)) === before && (typeof WebSocket !== 'function' || (nw && nw.passHash === fri.passHash)),
     'the salt is adopted from the files: the new room\'s hash equals the old save\'s, so its save list still shows it');
  /* srv-2.6.52 THE SAVES HOLD: a hard crash keeps the draw, the room and the board. srv-2.6.51 wrote the snapshot on the
     60 s tick and on a clean stop only: kill -9 a minute in gave the card drawn since a second time, and kill -9 inside
     the first minute lost the room ('No such room.'). The whole run below takes a few seconds, so srv-2.6.51 fails it at
     the room. */
  if (typeof WebSocket === 'function'){
    const DATA52 = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-errtest52-'));
    const PORT52 = 20000 + Math.floor(Math.random() * 20000);
    const boot52 = async () => {
      const c = spawn(process.execPath, [SRV, String(PORT52), '--data-dir', DATA52], { stdio: ['ignore', 'pipe', 'pipe'] });
      let out = ''; c.stdout.on('data', d => { out += d; }); c.stderr.on('data', () => {});
      const t = Date.now(); while (!/Data:/.test(out) && Date.now() - t < 8000) await sleep(50);
      return c;
    };
    const sock52 = () => {
      const ws = new WebSocket('ws://127.0.0.1:' + PORT52), got = [];
      ws.onmessage = ev => { try { got.push(JSON.parse(String(ev.data))); } catch (e) {} };
      const open = new Promise(r => { ws.onopen = r; ws.onerror = r; });
      const wait = async (t, ms) => { const s0 = Date.now(); while (Date.now() - s0 < (ms || 4000)){ const i = got.findIndex(m => m.t === t || m.t === 'err'); if (i >= 0) return got.splice(i, 1)[0]; await sleep(20); } return null; };
      return { ws, open, send: m => ws.send(JSON.stringify(m)), wait };
    };
    const lib52 = Array.from({ length: 20 }, (_, i) => ({ name: 'Card' + String(i + 1).padStart(2, '0'), qty: 1 }));
    const crypt52 = Array.from({ length: 12 }, (_, i) => ({ name: 'Vamp' + String(i + 1).padStart(2, '0'), qty: 1 }));
    let c52 = await boot52();
    const kill9 = async () => { const gone = new Promise(r => c52.on('exit', r)); c52.kill('SIGKILL'); await gone; c52 = await boot52(); };
    const A = sock52(); await A.open;
    A.send({ t: 'create', room: 'Crash52', name: 'Ann', pass: 'pw', lobby: true });
    const j1 = await A.wait('joined');
    A.send({ t: 'deck', name: 'Probe', library: lib52, crypt: crypt52 }); await A.wait('deckok');
    A.send({ t: 'seat', seat: 1 }); await sleep(100); A.send({ t: 'start' });
    const dealt = await A.wait('dealt');
    A.send({ t: 'draw' }); const d1 = await A.wait('drew');
    await sleep(700);                                                    // the draw's 250 ms write has landed, the minute's tick is far away
    await kill9();
    const B = sock52(); await B.open;
    B.send({ t: 'join', room: 'Crash52', name: 'Ann', pass: 'pw', token: j1 && j1.token });
    const j2 = await B.wait('joined');
    ok(j2 && j2.t === 'joined', 'srv-2.6.52: after kill -9 a few seconds in, the room is back' + (j2 && j2.t === 'err' ? ' -- got "' + j2.msg + '"' : (j2 ? '' : ' -- no answer')));
    ok(!!(dealt && d1 && j2 && j2.t === 'joined' && j2.lib === d1.lib), 'kill -9 0.7 s after a draw: the library is as it was after the draw (' + (j2 && j2.lib) + ' cards, the draw left ' + (d1 && d1.lib) + ')');
    let d2 = null; if (j2 && j2.t === 'joined'){ B.send({ t: 'draw' }); d2 = await B.wait('drew'); }
    ok(!!(d1 && d2 && d2.t === 'drew' && d2.name !== d1.name), 'the next draw is the next card, not the one drawn before the crash (' + (d1 && d1.name) + ' then ' + (d2 && d2.name) + ')');
    if (j2 && j2.t === 'joined'){
      B.send({ t: 'board', pub: { pool: 29, cards: [{ id: 'c1', name: 'Card99', kind: 'lib', zone: 'ready', x: 10, y: 10 }, { id: 'c2', name: 'Vamp99', kind: 'crypt', zone: 'uncontrolled', faceDown: true, x: 40, y: 10 }] } });
      await sleep(2600);                                                 // the board's 2 s write has landed
      await kill9();
    }
    const C = sock52(); await C.open;
    C.send({ t: 'join', room: 'Crash52', name: 'Ann', pass: 'pw', token: j1 && j1.token });
    const j3 = await C.wait('joined');
    const mp = j3 && j3.myPub;
    ok(!!(mp && mp.pool === 29 && mp.cards.length === 2 && mp.cards[1].name === 'Vamp99'), 'kill -9 2.6 s after a board push: the owner is offered the board back, the face-down name kept for the owner');
    try { C.ws.close(); } catch (e) {}
    try { A.ws.close(); B.ws.close(); } catch (e) {}
    const end = new Promise(r => c52.on('exit', r)); c52.kill('SIGTERM'); await Promise.race([end, sleep(2000)]); try { c52.kill('SIGKILL'); } catch (e) {}
    try { fs.rmSync(DATA52, { recursive: true, force: true }); } catch (e) {}
  } else console.log('  (the srv-2.6.52 crash checks need Node 22\'s WebSocket -- skipped here)');
  /* srv-2.6.59: a line that ends without a close frame (a proxy can hang up like that for a browser that is gone): the table is told at once, not when a ping has failed. srv-2.6.58 took up to a minute */
  if (typeof WebSocket === 'function'){
    const D59 = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-errtest59-')), P59 = 20000 + Math.floor(Math.random() * 20000), c59 = spawn(process.execPath, [SRV, String(P59), '--data-dir', D59], { stdio: ['ignore', 'pipe', 'pipe'] });
    let out59 = ''; c59.stdout.on('data', d => { out59 += d; }); c59.stderr.on('data', () => {}); for (const t = Date.now(); !/Data:/.test(out59) && Date.now() - t < 8000;) await sleep(50);
    const raw = m => new Promise((res, rej) => { let head = ''; const s = require('net').connect(P59, '127.0.0.1', () => s.write('GET / HTTP/1.1\r\nHost: 127.0.0.1:' + P59 + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n'));
      s.on('error', rej); s.on('data', d => { if (head === null) return; head += d.toString('latin1'); if (!/\r\n\r\n/.test(head)) return; head = null; const p = Buffer.from(JSON.stringify(m)); s.write(Buffer.concat([p.length < 126 ? Buffer.from([0x81, 0x80 | p.length, 0, 0, 0, 0]) : Buffer.from([0x81, 0xFE, p.length >> 8, p.length & 255, 0, 0, 0, 0]), p])); setTimeout(() => res(s), 300); }); });
    const ann = await raw({ t: 'create', room: 'End59', name: 'Ann', pass: 'pw', lobby: true }), bob = new WebSocket('ws://127.0.0.1:' + P59), got = []; bob.onmessage = ev => { try { got.push(JSON.parse(String(ev.data))); } catch (e) {} }; await new Promise(r => { bob.onopen = r; bob.onerror = r; });
    bob.send(JSON.stringify({ t: 'join', room: 'End59', name: 'Bob', pass: 'pw' })); for (const t = Date.now(); !got.some(m => m.t === 'joined') && Date.now() - t < 4000;) await sleep(20); const at = Date.now(), gone = () => got.some(m => m.t === 'sys' && /^Ann disconnected\.$/.test(m.msg)); ok(got.some(m => m.t === 'joined') && !gone(), 'a table of two, one of them on a line of its own making');
    ann.end(); while (!gone() && Date.now() - at < 3000) await sleep(20); ok(gone(), 'the line ends without a word: the table hears of it at once (' + (gone() ? (Date.now() - at) + ' ms' : 'not within 3 s') + ')');
    try { bob.close(); ann.destroy(); } catch (e) {} const end = new Promise(r => c59.on('exit', r)); c59.kill('SIGTERM'); await Promise.race([end, sleep(2000)]); try { c59.kill('SIGKILL'); } catch (e) {} try { fs.rmSync(D59, { recursive: true, force: true }); } catch (e) {}
  } else console.log('  (the srv-2.6.59 check needs Node 22\'s WebSocket -- skipped here)');
  /* 9) v2.6.198 (#124, the owner's decision on Q7): the digest tells the channel how many and of which versions, never what anybody wrote; #125: and when the watchdog last ran */
  {
    const cp = require('child_process'), http = require('http'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-digest-')), DIG = process.env.ELY_DIGEST || path.resolve(__dirname, 'elysium-error-digest.js');
    const now = Date.now(), row = (o, i) => JSON.stringify(Object.assign({ ts: new Date(now - 3600000 + i * 1000).toISOString() }, o)), W = 'elysium-errors.log';
    fs.writeFileSync(path.join(D, W), [{ kind: 'crash', ver: '2.6.198', msg: 'SECRET message' }, { kind: 'crash', ver: '2.6.198', msg: 'SECRET other' }, { kind: 'crash', ver: '2.6.197', msg: 'Script error.' }, { kind: 'report', ver: '2.6.198', note: 'SECRET note', summary: { deckName: 'SECRET deck' }, ring: [{ t: 1, m: 'SECRET line' }], dump: { game: {} } },
      { kind: 'csp', ver: '@everyone SECRET', msg: 'SECRET policy' }, { kind: '__proto__', ver: '2.6.198' }, { kind: 'csp', ver: '070.1234.5678', msg: 'SECRET number' }, { kind: 'server', ver: 'srv-2.6.58', msg: 'SECRET server' }].map(row).join('\n') + '\n');
    const seen = [], ago = h => ({ workflow_runs: [{ created_at: new Date(Date.now() - h * 3600000).toISOString(), conclusion: 'success' }] }); let watch = ago(3), code = 200, hook = 204;
    const web = http.createServer((q, a) => { let b = ''; q.on('data', d => { b += d; }); q.on('end', () => { seen.push({ m: q.method, u: q.url, b }); if (q.method === 'POST') { a.writeHead(hook); return a.end(); } if (code === 'drip') { a.writeHead(200); const t = setInterval(() => { try { a.write(' '); } catch (e) {} }, 200); a.on('close', () => clearInterval(t)); return; } a.writeHead(code); a.end(JSON.stringify(watch)); }); });
    await new Promise(r => web.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + web.address().port, posts = () => seen.filter(s => s.m === 'POST').map(s => JSON.parse(s.b));
    const run = (...a) => new Promise(r => cp.execFile(process.execPath, [DIG, '--data-dir', D, '--webhook', base + '/hook', '--watch-api', base, ...a], { timeout: 40000 }, (e, so, se) => r({ code: e ? e.code : 0, out: String(so), err: String(se) })));
    const dry = await run('--dry-run'); ok(/crash ×2 — 2\.6\.198 ×2/.test(dry.out) && /not Elysium's ×1/.test(dry.out) && /report sent by a player ×1 — 2\.6\.198 ×1 \(1 with a snapshot\)/.test(dry.out) && /policy report[^\n]*×2 — other ×2/.test(dry.out) && !/070/.test(dry.out) && /· other ×1/.test(dry.out) && /the server itself ×1 — srv-2\.6\.58/.test(dry.out), 'the digest counts each kind and its versions');
    ok(!/SECRET|@everyone/.test(dry.out), 'and prints nothing that a player, a page or a stranger wrote'); const det = await run('--dry-run', '--details'); ok(/SECRET message/.test(det.out) && /SECRET note/.test(det.out) && /SECRET line/.test(det.out), 'on the server itself --details shows it'); eqDigest(seen.length, 0, 'a dry run asks nobody and posts nothing');
    const real = await run('--details'); const p = posts(); ok(real.code === 0 && p.length === 1 && /crash ×2/.test(p[0].content) && !/SECRET|@everyone/.test(JSON.stringify(p[0])) && JSON.stringify(p[0].allowed_mentions) === '{"parse":[]}', 'what is posted holds counts only, with --details too, and can call on nobody');
    await run(); ok(posts().length === 1, 'nothing new, nothing posted');
    await run('--watch', 'some/repo'); ok(posts().length === 1 && seen.some(s => s.u === '/repos/some/repo/actions/workflows/served-check.yml/runs?event=schedule&per_page=1'), 'a watchdog that ran today says nothing by itself');
    watch = ago(100); await run('--watch', 'some/repo'); ok(posts().length === 2 && /no daily run for 4 days/.test(posts()[1].content), 'one that has stopped does'); await run('--watch', 'some/repo', '--min', '10'); ok(posts().length === 2, 'the storm alarm does not ask');
    code = 403; const no = await run('--watch', 'some/repo', '--heartbeat'); ok(no.code === 0 && posts().length === 3 && /GitHub did not say \(HTTP 403\)/.test(posts()[2].content), 'no answer is said, and stops nothing');
    const last = () => posts().slice(-1)[0].content, n = () => posts().length; let k = n();
    for (const c of [404, 301, 410]) { code = c; await run('--watch', 'some/repo'); ok(n() === ++k && last().includes('GitHub knows no served-check.yml in some/repo** (HTTP ' + c + ')'), 'a repository or a workflow that is not there (' + c + ') is told, also on a day without records'); }
    code = 200; watch = { workflow_runs: [] }; await run('--watch', 'some/repo'); ok(n() === ++k && /no daily run is on record/.test(last()), 'so is a schedule that has never run'); watch = ago(5); watch.workflow_runs[0].conclusion = 'failure'; await run('--watch', 'some/repo', '--heartbeat'); ok(n() === ++k && /ran 5 h ago, RED/.test(last()), 'and a red one is called red');
    const typo = await run('--watch', 'https://github.com/some/repo'); ok(n() === k && /--watch wants ACCOUNT\/REPOSITORY/.test(typo.err), 'a repository in another form is said to whoever runs it'); code = 'drip'; const t1 = Date.now(), dr = await run('--watch', 'some/repo', '--heartbeat'); ok(n() === ++k && /GitHub did not say \(no whole answer in 20 s\)/.test(last()) && Date.now() - t1 < 30000, 'an answer that drips does not hold the digest (' + (Date.now() - t1) + ' ms' + dr.err.slice(0, 80) + ')'); code = 200; watch = ago(3);
    fs.appendFileSync(path.join(D, W), row({ ts: new Date(Date.now() - 2000).toISOString(), kind: 'crash', ver: '2.6.198', msg: 'late' }, 0) + '\n'); hook = 500; const bad = await run(); ok(bad.code === 1 && n() === ++k, 'a post that fails'); hook = 204; await run(); ok(n() === ++k && /1 new record/.test(last()), '... is tried again the next time');
    fs.appendFileSync(path.join(D, W), row({ ts: new Date(Date.now() - 1000).toISOString(), kind: 'crash', ver: '2.6.198', msg: 'before the mark' }, 0) + '\n'); const st = path.join(D, 'elysium-digest-state.json'); fs.writeFileSync(st, '{"lastTs":""}'); await run('--mark-only'); await run(); ok(n() === k && JSON.parse(fs.readFileSync(st, 'utf8')).lastTs > new Date(Date.now() - 60000).toISOString(), '--mark-only: what lies there is taken as read');
    web.close(); if (web.closeAllConnections) web.closeAllConnections(); try { fs.rmSync(D, { recursive: true, force: true }); } catch (e) {}
  }
  function eqDigest(a, b, name) { ok(a === b, name + (a === b ? '' : ' (' + a + ')')); }
  /* ==== package "sec" (srv-2.6.60): behind a trusted proxy the connections of one player's address are counted. Everybody comes from loopback there, which was
     exempt, so one person could open all 400 and nobody else got in ==== */
  {
    const net = require('net'), D = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-errtest4-')), port = 20000 + Math.floor(Math.random() * 20000), c = spawn(process.execPath, [SRV, String(port), '--data-dir', D, '--trust-proxy', '--admin-pass', 'the-right-word'], { stdio: ['ignore', 'pipe', 'pipe'] });
    let up = false; c.stdout.on('data', d => { if (/Data:/.test(String(d))) up = true; }); c.stderr.on('data', () => {}); for (const t = Date.now(); !up && Date.now() - t < 8000;) await sleep(100);
    const open = [], knock = from => new Promise(res => { const s = net.connect(port, '127.0.0.1', () => s.write('GET / HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\nCF-Connecting-IP: ' + from + '\r\n\r\n')); s.once('data', d => res(/^HTTP\/1\.1 101/.test(String(d)))); s.on('error', () => res(false)); s.on('close', () => res(false)); open.push(s); });
    let a = 0, b = 0; for (let i = 0; i < 104; i++) a += await knock('198.51.100.7'); ok(a === 100, 'one address behind the proxy gets a hundred connections and no more (' + a + ' of 104)');
    for (let i = 0; i < 104; i++) b += await knock('2a02:1234:5678:9abc::' + (i + 1).toString(16)); ok(b === 100, 'and so does one IPv6 line, whichever of its addresses it uses (' + b + ' of 104)');
    ok(await knock('203.0.113.5') && await knock('2a02:1234:5678:9abd::1'), 'everybody else still gets in');
    let e = 0; for (let i = 0; i < 100; i++) e += await knock('198.51.100.8'); for (let i = 0; i < 60; i++) e += await knock('198.51.100.9'); const few = []; for (let i = 0; i < 12; i++) few.push(await knock('203.0.113.' + (20 + i))); ok(e < 125 && few.every(Boolean), 'four addresses that take all they can do not fill the server between them: the last eighty places are for those who hold few (' + e + ' of 160, then ' + few.filter(Boolean).length + ' of 12 others)');
    const ask = u => new Promise(res => require('http').get({ host: '127.0.0.1', port, path: u, headers: { 'cf-connecting-ip': '203.0.113.77' } }, r => { let b = ''; r.on('data', d => { b += d; }); r.on('end', () => { const h = Object.assign({}, r.headers); delete h.date; res(JSON.stringify([r.statusCode, h, b])); }); })), no = [await ask('/nothing-here'), await ask('/client-errors.txt?key=wrong'), await ask('/admin/maintenance?key=wrong&on=1')]; ok(no[0] === no[1] && no[0] === no[2] && /^\[404,/.test(no[0]), 'a wrong admin key is answered like a page that is not there, to the letter: ' + no.join(' | '));
    open.forEach(s => s.destroy()); c.kill('SIGTERM'); await sleep(300); try { c.kill('SIGKILL'); } catch (e) {} try { fs.rmSync(D, { recursive: true, force: true }); } catch (e) {}
  }
  try { fs.rmSync(DATA3, { recursive: true, force: true }); } catch (e) {}
  try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) {}
  try { fs.rmSync(DATA2, { recursive: true, force: true }); } catch (e) {}
  console.log('\n' + pass + ' passed, ' + fail + ' failed' + (fail ? '  - ' + failed.join(', ') : ''));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e && e.stack || e); process.exit(2); });
