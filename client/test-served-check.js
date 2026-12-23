#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium - test-served-check (client v2.6.173, THE WATCHED DOOR; the four
   answers since 23 Dec 2026, #125 T1)
   The watchdog has to be able to fail, or its green means nothing (the soak's
   lesson, 21 Sep). Runs the REAL server from the repository root -- the
   committed release, client page and bot files beside it -- and points
   served-check.js at it:
     1) the release as committed           -> exit 0, every file CURRENT
     2) the same page with one byte changed -> exit 1, the page UNKNOWN
     3) the page with CR LF line endings    -> exit 0, CURRENT (a Windows copy)
     4) nothing listening                   -> exit 2, could not check
   Then a small repository made here, with five weeks of releases behind it
   and a merged branch, and a server that hands out whatever set a case asks
   for: CURRENT, BEHIND, MIXED and UNKNOWN, before and after the grace, a
   rollback, and a version that only a branch ever had.
   Uses --ref HEAD, so it holds in CI's shallow checkout as well as in a full
   clone. Needs git and Node >= 18. The root must equal HEAD (no uncommitted
   release copy) for case 1 -- in CI it always does.

   Run:  node test-served-check.js
   ============================================================ */
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path'), os = require('os'), http = require('http');

const ROOT = path.resolve(__dirname, '..');
const CHECK = path.join(__dirname, 'served-check.js');
let pass = 0, fail = 0; const failed = [];
function ok(c, name){ if (c){ pass++; console.log('  ✓ ' + name); } else { fail++; failed.push(name); console.log('  ✗ ' + name); } }
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function boot(clientPath){
  const port = 20000 + Math.floor(Math.random() * 20000);
  const data = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-served-'));
  const a = [path.join(ROOT, 'elysium-server.js'), String(port)].concat(clientPath ? [clientPath] : []).concat(['--data-dir', data]);
  const c = spawn(process.execPath, a, { stdio: ['ignore', 'pipe', 'pipe'] });
  let up = false; c.stdout.on('data', d => { if (/Data:/.test(String(d))) up = true; }); c.stderr.on('data', () => {});
  const t = Date.now(); while (!up && Date.now() - t < 8000) await sleep(100);
  return { c, port, data, up };
}
function check(port){
  const r = spawnSync(process.execPath, [CHECK, '--base', 'http://127.0.0.1:' + port, '--repo', ROOT, '--ref', 'HEAD'], { encoding: 'utf8', timeout: 60000 });
  return { code: r.status, out: (r.stdout || '') + (r.stderr || '') };
}
function stop(s){ try { s.c.kill('SIGKILL'); } catch (e) {} try { fs.rmSync(s.data, { recursive: true, force: true }); } catch (e) {} }

(async () => {
  console.log('\nElysium - served-check (the watchdog) against the real server\n');
  const page = fs.readFileSync(path.join(ROOT, 'elysium-vtes-bord.html'));
  let dirty = '';
  try { dirty = spawnSync('git', ['-C', ROOT, 'status', '--porcelain', '--', 'elysium-vtes-bord.html', 'elysium-server.js', 'elysium-bot.js', 'elysium-cardfx.json', 'elysium-twd-profile.json', 'elysium-twd-archetypes.json'], { encoding: 'utf8' }).stdout.trim(); } catch (e) {}
  if (dirty) console.log('  (the root holds an uncommitted release copy -- case 1 reads it against HEAD and is expected to fail until it is committed)\n');

  /* 1) the committed release */
  let s = await boot(null);
  ok(s.up, 'the root\'s server boots');
  let r = check(s.port);
  ok(r.code === 0 && /^CURRENT: /.test(r.out) && /\/\s+CURRENT\s/.test(r.out), 'the release as committed: exit 0, the page CURRENT (' + r.code + ')');
  ok(/\/elysium-bot\.js\s+CURRENT\s/.test(r.out) && /\/elysium-cardfx\.json\s+CURRENT\s/.test(r.out), 'the bot files beside it: CURRENT');
  stop(s);
  if (r.code !== 0) console.log(r.out.replace(/^/gm, '      '));

  /* 2) one byte changed */
  const site = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-served-site-'));
  const evil = Buffer.from(page); const at = evil.indexOf(Buffer.from('<title>')) + 7; evil[at] = evil[at] ^ 0x20;   // 'E' -> 'e': one bit
  fs.writeFileSync(path.join(site, 'evil.html'), evil);
  s = await boot(path.join(site, 'evil.html'));
  r = check(s.port);
  ok(r.code === 1 && /^UNKNOWN: /.test(r.out) && /\/\s+UNKNOWN\s/.test(r.out), 'one bit changed in the page: exit 1, the page UNKNOWN (' + r.code + ')');
  ok(/\/elysium-bot\.js\s+CURRENT\s/.test(r.out), 'and the untouched bot file still CURRENT');
  stop(s);

  /* 3) CR LF line endings */
  fs.writeFileSync(path.join(site, 'crlf.html'), Buffer.from(page.toString('latin1').replace(/\n/g, '\r\n'), 'latin1'));
  s = await boot(path.join(site, 'crlf.html'));
  r = check(s.port);
  ok(r.code === 0 && /\/\s+CURRENT\s[^\n]*CR LF/.test(r.out), 'the page with CR LF line endings: exit 0, CURRENT and says why (' + r.code + ')');
  stop(s);

  /* 4) nothing listening */
  r = check(1);
  ok(r.code === 2 && /^COULD NOT CHECK/.test(r.out), 'nothing listening: exit 2, could not check (' + r.code + ')');

  /* 5) a repository of our own, so that the past is known: main's releases 35, 25, 24 and 2 days ago, the last one through a branch */
  {
    const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-served-repo-')), F = { page: 'elysium-vtes-bord.html', bot: 'elysium-bot.js', fx: 'elysium-cardfx.json', prof: 'elysium-twd-profile.json', arch: 'elysium-twd-archetypes.json', srv: 'elysium-server.js' };
    const g = (day, ...a) => { const at = new Date(Date.now() - day * 86400000).toISOString(), x = spawnSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...a], { encoding: 'utf8', env: Object.assign({}, process.env, { GIT_AUTHOR_DATE: at, GIT_COMMITTER_DATE: at }) }); if (x.status !== 0) throw new Error('git ' + a.join(' ') + ': ' + x.stderr); return x.stdout; };
    const put = o => Object.keys(o).forEach(k => fs.writeFileSync(path.join(repo, F[k]), k === 'srv' ? "const VERSION = '" + o[k] + "';\n" : k + ' ' + o[k] + '\n')), commit = (day, o, msg) => { put(o); g(day, 'add', '-A'); g(day, 'commit', '-q', '-m', msg); };
    g(35, 'init', '-q', '-b', 'main'); commit(35, { page: 1, bot: 1, fx: 1, prof: 1, arch: 1, srv: '1.0.1' }, 'first'); commit(25, { page: 2, srv: '1.0.2' }, 'client'); commit(24, { bot: 2, fx: 2 }, 'bot'); g(3, 'checkout', '-q', '-b', 'work'); commit(3, { page: '3 draft' }, 'a draft'); commit(2.5, { page: 3 }, 'the release'); g(3, 'checkout', '-q', 'main'); g(2, 'merge', '-q', '--no-ff', '-m', 'Merge', 'work');
    let set = {}; const web = http.createServer((q, a) => { if (q.url === '/healthz' && set.srv) { a.writeHead(200); return a.end(JSON.stringify({ ok: true, v: set.srv })); } if (q.url === '/moved') { a.writeHead(200); return a.end('bot 2\n'); } const k = Object.keys(F).find(x => q.url === (x === 'page' ? '/' : '/' + F[x])); if (!k || set[k] === undefined) { a.writeHead(404); return a.end(); } if (typeof set[k] === 'function') return set[k](a); a.writeHead(200); a.end(k + ' ' + set[k] + '\n'); }); await new Promise(z => web.listen(0, '127.0.0.1', z));
    const see = (o, ...more) => { set = o; return new Promise(z => { const c = spawn(process.execPath, [CHECK, '--base', 'http://127.0.0.1:' + web.address().port + '/', '--repo', repo, '--ref', 'main', ...more], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; c.stdout.on('data', d => { out += d; }); c.stderr.on('data', d => { out += d; }); c.on('exit', code => z({ code, out, head: out.split('\n')[0] })); }); };
    const say = (x, code, re, name) => ok(x.code === code && re.test(x.head), name + (x.code === code && re.test(x.head) ? '' : ' -- exit ' + x.code + ', ' + x.out));
    say(await see({ page: 3, bot: 2, fx: 2, prof: 1, arch: 1 }), 0, /^CURRENT: /, 'what main holds now: CURRENT');
    say(await see({ page: 2, bot: 2, fx: 2, prof: 1, arch: 1 }), 0, /^BEHIND for 2 days \(since [\d-]+; 1 change to the release has come .* -- red after 4 days$/, 'the release before it, two days on: BEHIND, green for the grace');
    say(await see({ page: 2, bot: 2, fx: 2, prof: 1, arch: 1 }, '--grace', '1'), 3, /^BEHIND for 2 days [^\n]*earlier release$/, 'and red past the grace');
    say(await see({ page: 1, bot: 1, fx: 1, prof: 1, arch: 1 }), 3, /^BEHIND for 25 days \(since [\d-]+; 3 changes to the release have come/, 'the first release, three releases later: BEHIND since the oldest thing it lacks');
    const m = await see({ page: 3, bot: 1, fx: 1, prof: 1, arch: 1 }); say(m, 3, /^MIXED for 24 days /, 'the newest page with the oldest bot: MIXED, though each file is a version of its own'); ok(/\/\s+CURRENT\s/.test(m.out) && /elysium-bot\.js\s+BEHIND\s[^\n]*replaced on /.test(m.out) && /profile\.json\s+CURRENT\s/.test(m.out), 'and each file says where it stands');
    say(await see({ page: 3, bot: 2, fx: 1, prof: 1, arch: 1 }, '--grace=30'), 0, /^MIXED for 24 days [^\n]* -- red after 30 days$/, 'half a bot release: MIXED');
    const d = await see({ page: '3 draft', bot: 2, fx: 2, prof: 1, arch: 1 }); say(d, 0, /^MIXED for 3 days /, 'a page that only a branch ever had: known, and MIXED'); ok(/which main itself never held/.test(d.out), 'and it says so');
    const u = await see({ page: 'evil', bot: 1, fx: 1, prof: 1, arch: 1 }); say(u, 1, /^UNKNOWN: [^\n]* serves 1 file\(s\) that match no version/, 'a page nobody has committed: UNKNOWN, whatever else is behind'); ok(/\/\s+UNKNOWN\s/.test(u.out), 'the file is named');
    say(await see({ page: 3, bot: 2, prof: 1, arch: 1 }), 3, /^MIXED for 35 days /, 'a bot file that main holds and the site lacks: MIXED, since main has had it'); say(await see({ bot: 2, fx: 2, prof: 1, arch: 1 }), 2, /^COULD NOT CHECK /, 'the page is not there: could not check');
    /* an answer that is not the file: never CURRENT */
    const now0 = { page: 3, bot: 2, fx: 2, prof: 1, arch: 1 }, but = o => see(Object.assign({}, now0, o)), end = (code, h) => a => { a.writeHead(code, h || {}); a.end(); };
    say(await but({ bot: end(302, { Location: '/moved' }) }), 1, /^UNKNOWN: /, 'a bot file that is redirected: UNKNOWN, whatever stands there today'); ok(/UNKNOWN\s+HTTP 302 -- a redirect to 127\.0\.0\.1:\d+: a browser would take this file from there/.test((await but({ bot: end(302, { Location: '/moved' }) })).out), 'and the line says where to');
    say(await but({ bot: end(503) }), 2, /^COULD NOT CHECK /, 'a bot file that answers 503: could not check');
    say(await but({ bot: a => { a.writeHead(200, { 'Content-Length': 9999 }); a.write('bot 2'); setTimeout(() => a.destroy(), 30); } }), 2, /^COULD NOT CHECK /, 'a bot file that is cut off: could not check');
    say(await but({ page: end(503), bot: 'evil' }), 1, /^UNKNOWN: /, 'the page cannot be read and a bot file is nobody\'s: UNKNOWN goes first');
    say(await but({ arch: 'evil' }), 1, /^UNKNOWN: /, 'the last file of the list is looked at too');
    say(await but({ srv: '1.0.2 @everyone' }), 0, /^CURRENT: [^@]*$/, 'what the server says of itself never reaches the first line unless it is a version');
    process.env.SERVED_CHECK_WAIT_MS = '700'; say(await but({ bot: a => { a.writeHead(200); const t = setInterval(() => a.write('x'), 50); a.on('close', () => clearInterval(t)); } }), 2, /^COULD NOT CHECK /, 'a bot file that never ends: could not check, in time to say so'); delete process.env.SERVED_CHECK_WAIT_MS;
    { const x = spawnSync(process.execPath, [CHECK, '--base', 'http://127.0.0.1:1', '--repo', repo, '--ref', 'nowhere'], { encoding: 'utf8' }); ok(x.status === 2 && /^COULD NOT CHECK /.test(x.stdout), 'a ref that git does not know: exit 2, never green'); }
    commit(1, { page: 2 }, 'back to the release before'); say(await see({ page: 2, bot: 2, fx: 2, prof: 1, arch: 1 }), 0, /^CURRENT: /, 'main goes back to an older page: that one is CURRENT'); say(await see({ page: 3, bot: 2, fx: 2, prof: 1, arch: 1 }), 0, /^BEHIND for 1 day /, 'and the page it left is BEHIND');
    /* the server does not hand its own file out: it says its version, and one that was not restarted shows by it */
    commit(0.5, { page: 4, srv: '1.0.3' }, 'client and server'); const now = { page: 4, bot: 2, fx: 2, prof: 1, arch: 1 };
    const q1 = await see(Object.assign({ srv: '1.0.3' }, now)); say(q1, 0, /^CURRENT: /, 'page and server are what main holds'); ok(/\/healthz\s+CURRENT\s+the server says v1\.0\.3/.test(q1.out), 'and the server\'s line says so'); ok(/\/healthz\s+NOT TOLD\s/.test((await see(now)).out), 'a server that says nothing is noted, not failed');
    const q2 = await see(Object.assign({ srv: '1.0.2' }, now), '--grace', '0'); say(q2, 3, /^MIXED for less than a day /, 'the new page is there and the server has not been restarted: MIXED'); ok(/\/healthz\s+BEHIND\s+the server says v1\.0\.2, replaced on [\d-]+ \(now v1\.0\.3\)/.test(q2.out), 'and the server\'s line says what it lacks');
    say(await see({ page: 2, bot: 2, fx: 2, prof: 1, arch: 1, srv: '1.0.2' }), 0, /^BEHIND for less than a day /, 'page and server of the release before: BEHIND'); say(await see(Object.assign({ srv: '9.9.9' }, now)), 1, /^UNKNOWN: the server at [^\n]* says it is v9\.9\.9, which main never held$/, 'a server of a version main never held: UNKNOWN');
    /* a version that main itself held, and that a branch overwrote when it was merged; a file that main has dropped; a server that only a branch had */
    g(0.45, 'checkout', '-q', '-b', 'late', 'main~1'); commit(0.44, { page: 6, srv: '1.0.5' }, 'its first'); commit(0.43, { page: 5, srv: '1.0.6' }, 'its last'); g(0.4, 'merge', '-q', '-s', 'ours', '-m', 'main taken in', 'main'); g(0.3, 'checkout', '-q', 'main'); g(0.3, 'merge', '-q', '--no-ff', '-m', 'Merge late', 'late');
    say(await see({ page: 4, bot: 2, fx: 2, prof: 1, arch: 1, srv: '1.0.3' }), 0, /^BEHIND for less than a day /, 'a page that main held and a merged branch overwrote: BEHIND, not UNKNOWN');
    say(await see({ page: 5, bot: 2, fx: 2, prof: 1, arch: 1, srv: '1.0.5' }), 0, /^MIXED for less than a day /, 'a server that only the merged branch had: known, as a page is');
    fs.rmSync(path.join(repo, F.arch)); g(0.2, 'add', '-A'); g(0.2, 'commit', '-q', '-m', 'a file less');
    say(await see({ page: 5, bot: 2, fx: 2, prof: 1, arch: 1, srv: '1.0.6' }), 0, /^BEHIND for less than a day /, 'main has dropped a file that the site still serves: BEHIND'); say(await see({ page: 5, bot: 2, fx: 2, prof: 1, srv: '1.0.6' }), 0, /^CURRENT: /, 'and without it: CURRENT');
    /* srv-2.6.60: a server of one's own writes its own address into the page's og:image; that one address is read as the released one, and nothing else is */
    const tag = at => 'content="' + at + '/share.jpg"', served = at => a => { a.writeHead(200); a.end('page ' + tag(at) + '\n'); }, here = '127.0.0.1:' + web.address().port, last = { bot: 2, fx: 2, prof: 1, srv: '1.0.7' };
    commit(0.1, { page: tag('https://elysium.cards'), srv: '1.0.7' }, 'a page with the picture'); const O = o => see(Object.assign({}, last, o));
    say(await O({ page: tag('https://elysium.cards') }), 0, /^CURRENT: /, 'the page as it was released: CURRENT'); say(await O({ page: served('http://' + here) }), 0, /^CURRENT: /, 'with the server\'s own address in the picture\'s tag: CURRENT'); say(await O({ page: served('https://' + here) }), 0, /^CURRENT: /, 'behind a proxy that says https: CURRENT');
    say(await O({ page: served('https://evil.example') }), 1, /^UNKNOWN: /, 'somebody else\'s address there: UNKNOWN'); say(await O({ page: a => { a.writeHead(200); a.end('page ' + tag('http://' + here) + ' and more\n'); } }), 1, /^UNKNOWN: /, 'its own address and one word more: UNKNOWN');
    web.close(); try { fs.rmSync(repo, { recursive: true, force: true }); } catch (e) {}
  }

  /* 6) the picture of a shared link (srv-2.6.60), asked of the server in this folder as a browser, a forum and a link reader ask */
  {
    const port = 20000 + Math.floor(Math.random() * 20000), data = fs.mkdtempSync(path.join(os.tmpdir(), 'ely-share-')), file = path.join(__dirname, 'elysium-vtes-bord.html'), P = fs.readFileSync(file), c = spawn(process.execPath, [path.join(__dirname, 'elysium-server.js'), String(port), file, '--data-dir', data], { stdio: ['ignore', 'pipe', 'pipe'] });
    let up = false; c.stdout.on('data', d => { if (/Data:/.test(String(d))) up = true; }); c.stderr.on('data', () => {}); const t0 = Date.now(); while (!up && Date.now() - t0 < 8000) await sleep(100);
    const ask = (url, headers, method) => new Promise((z, no) => { const q = http.request({ host: '127.0.0.1', port, path: url, method: method || 'GET', headers: headers || {} }, a => { const b = []; a.on('data', d => b.push(d)); a.on('end', () => z({ code: a.statusCode, h: a.headers, b: Buffer.concat(b) })); }); q.on('error', no); q.end(); });
    try {
      const j = await ask('/share.jpg'); ok(j.code === 200 && j.h['content-type'] === 'image/jpeg' && +j.h['content-length'] === j.b.length && /max-age=86400/.test(j.h['cache-control']) && j.h['x-content-type-options'] === 'nosniff', '/share.jpg: a picture, its length, a day\'s cache, nosniff'); ok(j.b[0] === 0xFF && j.b[1] === 0xD8 && j.b.length < 120000, 'a JPEG of ' + j.b.length + ' bytes');
      const hd = await ask('/share.jpg', {}, 'HEAD'), hp = await ask('/', {}, 'HEAD'); ok(hd.code === 200 && hd.b.length === 0 && +hd.h['content-length'] === j.b.length && hp.code === 200 && hp.b.length === 0 && /text\/html/.test(hp.h['content-type']), 'HEAD: the picture and the page are there (a forum asks so first, and heard 404)'); ok((await ask('/share.jpg?x=1')).code === 404 && (await ask('/share.jpg/..')).code === 404 && (await ask('/share.jpg', {}, 'POST')).code === 404, 'and nothing near it');
      ok((await ask('/', { Host: 'elysium.cards', 'X-Forwarded-Proto': 'https' })).b.equals(P), 'from elysium.cards: the released page, byte for byte'); const T = await ask('/', { Host: 'blue-cat.trycloudflare.com', 'X-Forwarded-Proto': 'https' }); ok(T.b.includes('content="https://blue-cat.trycloudflare.com/share.jpg"') && !T.b.includes('content="https://elysium.cards'), 'through a tunnel: the tunnel\'s own address'); ok(/'sha256-/.test(T.h['content-security-policy-report-only'] || '') && T.h['cache-control'] === 'no-store', 'with the page\'s own headers');
      const own = await ask('/', { Host: 'my.example' }), room = await ask('/?room=Friday%20night&name=Anna&server=x', { Host: 'my.example' }); ok(room.code === 200 && room.b.equals(own.b) && !/Friday|Anna/.test(own.b.toString('utf8', 0, 9000)), 'a link to a room: the same page as without it, and no word of the room');
    } finally { try { c.kill('SIGKILL'); } catch (e) {} try { fs.rmSync(data, { recursive: true, force: true }); } catch (e) {} }
  }
  try { fs.rmSync(site, { recursive: true, force: true }); } catch (e) {}
  console.log('\n' + pass + ' passed, ' + fail + ' failed' + (fail ? '  - ' + failed.join(', ') : ''));
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error('FATAL', e && e.stack || e); process.exit(2); });
