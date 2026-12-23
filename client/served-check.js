#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium - served-check.js (client v2.6.173, 11 Nov 2026, THE WATCHED DOOR;
   four answers since 23 Dec 2026, #125, T1)

   The watchdog. Fetches what a server hands out -- the client page and the
   four bot files -- and compares each one, byte for byte, with the versions
   that the matching root file has had on the given ref (main); and asks the
   server which version it is (/healthz: its own word, no proof), so that a
   restart that was forgotten shows as well. Until now a green run said only
   that each file was SOME version from the repository: a site two releases
   and 25 days behind was as green as a current one.

     CURRENT   every file is what the ref holds now
     BEHIND    all of them are what the ref held at one earlier moment: a
               release that has not been deployed, or a rollback
     MIXED     each one is a version of its own, but the ref never held them
               together: a deploy or a purge that stopped half way, one half's
               release without the other's, or a bot file that is missing
     UNKNOWN   a file matches no version at all, or the server sends the
               browser to another address for it. This is what the watchdog
               is for: a server that is taken over and serves something else,
               whoever wrote it; nothing on the box has to be trusted to say so
     COULD NOT CHECK   a file could not be fetched, or not in time (45 s), or
               git could not be read

   BEHIND and MIXED say for how long: since the oldest of the changes that
   the site lacks came to the ref. That is no incident, and for --grace days
   (4) the run stays green; then it turns red, so that somebody hears of it.

   How a file is matched: the served bytes' git blob id (sha1 of
   "blob <length>\0" + bytes) against the blob ids that path has had in the
   ref's history. "The ref held" is read along the first parents: main as it
   was after each merge. A version that only a merged branch had is known,
   and counts as MIXED. Line endings: a copy that differs only in CR LF vs LF
   (a Windows checkout copied to the box) also matches, and the report says
   so -- CR LF changes nothing a browser runs. The page is served as-is (the
   server adds no nonce: its report-only policy hashes the file instead), so
   a match is exact.

   What it cannot see: a server that serves the right bytes to this check and
   other bytes to someone else. It is one observer, once a day; it raises the
   cost of a quiet takeover, it does not make one impossible.

   Usage:  node served-check.js [--base https://elysium.cards] [--repo <monorepo root>] [--ref origin/main] [--grace 4]
   Exit:   0 CURRENT, or BEHIND / MIXED within the grace (a private server without the bot files reads as MIXED)
           1 UNKNOWN -- the line of the file says which
           2 COULD NOT CHECK
           3 BEHIND or MIXED for longer than the grace
   ============================================================ */
const { execFileSync } = require('child_process');
const crypto = require('crypto'), path = require('path');

const args = process.argv.slice(2);
const argOf = (f, d) => { const i = args.indexOf(f), at = args.find(a => a.startsWith(f + '=')); return (i >= 0 && args[i + 1] !== undefined) ? args[i + 1] : at ? at.slice(f.length + 1) : d; };
const BASE = String(argOf('--base', 'https://elysium.cards')).replace(/\/+$/, '');
const REPO = path.resolve(argOf('--repo', path.join(__dirname, '..')));
const REF  = argOf('--ref', 'origin/main');
const UA = 'elysium-served-check/2 (+https://github.com/dtagent2000/VTES-Elysium)';
const ASK = () => ({ redirect: 'manual', headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(Number(process.env.SERVED_CHECK_WAIT_MS) || 45000) });   // a site that hangs, or an answer that never ends, is an answer as well: six in a row stay under the step's six minutes
const GRACE = Math.max(0, Number(argOf('--grace', '4')) || 0);

/* served path -> the root file it must be a version of; `need` = the page itself must be there */
const FILES = [
  { url: '/', file: 'elysium-vtes-bord.html', need: true },
  { url: '/elysium-bot.js', file: 'elysium-bot.js' },
  { url: '/elysium-cardfx.json', file: 'elysium-cardfx.json' },
  { url: '/elysium-cards.json', file: 'elysium-cards.json' },
  { url: '/elysium-twd-profile.json', file: 'elysium-twd-profile.json' },
  { url: '/elysium-twd-archetypes.json', file: 'elysium-twd-archetypes.json' }
];
const SERVER = { url: '/healthz', file: 'elysium-server.js' };      // not handed out: it tells its version

function blobId(buf){ return crypto.createHash('sha1').update('blob ' + buf.length + '\0').update(buf).digest('hex'); }
function git(a){ return execFileSync('git', ['-C', REPO].concat(a), { encoding: 'utf8', maxBuffer: 64 * 1048576, stdio: ['ignore', 'pipe', 'pipe'] }); }
/* the changes a git log tells of, newest first: { commit, at (ms), day, set: file -> blob (null: deleted) } */
function changes(opts, files){
  const out = []; let cur = null;
  for (const line of git(['-c', 'core.quotePath=false', 'log', '-m', '--no-abbrev', '--no-renames', '--raw', '--format=C %H %cI'].concat(opts, [REF, '--'], files)).split('\n')) {
    if (line.startsWith('C ')) { const p = line.split(' '); cur = { commit: p[1].slice(0, 10), at: Date.parse(p[2]), day: p[2].slice(0, 10), set: new Map() }; out.push(cur); continue; }
    const m = /^:\d+ \d+ [0-9a-f]{40} ([0-9a-f]{40}) \w+\t(.+)$/.exec(line);
    if (m && cur) cur.set.set(m[2], /^0+$/.test(m[1]) ? null : m[1]);
  }
  return out;
}
const serverV = (seen => blob => { if (!seen.has(blob)) { let v = ''; try { v = (/const VERSION\s*=\s*'(\d+\.\d+\.\d+)'/.exec(git(['cat-file', 'blob', blob])) || [])[1] || ''; } catch (e) {} seen.set(blob, v); } return seen.get(blob); })(new Map());
/* main as it was after each merge, newest first: { commit, at, day, has: file -> blob } */
function states(){
  const names = FILES.concat(SERVER).map(f => f.file), line = changes(['--first-parent'], names).reverse(), has = new Map(), out = [];
  for (const c of line) { c.set.forEach((b, f) => { if (b) has.set(f, b); else has.delete(f); }); out.push({ commit: c.commit, at: c.at, day: c.day, has: new Map(has) }); }
  const tip = new Map(); names.forEach(f => { try { const b = git(['rev-parse', REF + ':' + f]).trim(); if (/^[0-9a-f]{40}$/.test(b)) tip.set(f, b); } catch (e) {} });
  if (!tip.size) throw new Error('nothing of the release is on ' + REF);
  const last = out[out.length - 1]; if (!last || names.some(f => last.has.get(f) !== tip.get(f))) out.push({ commit: 'tip', at: Date.now(), day: '', has: tip });   /* a shallow clone may not tell */
  return out.reverse();
}
/* every blob the path has had anywhere in the ref's history -> the newest commit that carried it */
function known(file){ const seen = new Map(); changes([], [file]).forEach(c => { const b = c.set.get(file); if (b && !seen.has(b)) seen.set(b, c); }); return seen; }
/* A server of one's own puts its own address into the page's og:image (srv-2.6.60, sharePage): that one address is read as the released one, which on the official site it is. */
function asReleased(buf){
  const own = new URL(BASE).host;
  for (const at of ['https://', 'http://'].map(s => Buffer.from('content="' + s + own + '/share.jpg"'))) { const i = buf.subarray(0, 16384).indexOf(at); if (i >= 0) return Buffer.concat([buf.subarray(0, i), Buffer.from('content="https://elysium.cards/share.jpg"'), buf.subarray(i + at.length)]); }
  return buf;
}
function versionOf(text){
  const m = /const VERSION\s*=\s*'(\d+\.\d+\.\d+)'/.exec(text) || /BOT_VERSION\s*[:=]\s*['"]([\d.]+)['"]/.exec(text) || /"version"\s*:\s*"([\w.+-]{1,30})"/.exec(text);
  return m ? m[1] : '';
}
const days = ms => { const n = Math.floor(ms / 86400000); return n < 1 ? 'less than a day' : n + (n === 1 ? ' day' : ' days'); };

(async () => {
  let line; try { line = states(); } catch (e) { console.log('COULD NOT CHECK ' + BASE + ' (git: ' + String(e.message || e).split('\n')[0] + ')'); process.exit(2); }
  const tip = line[0], rows = [], served = new Map(); let bad = 0, cannot = 0, oldest = null, other = '';
  const left = (i, is) => i > 0 ? line.slice(0, i).reverse().find(s => !is(s)) : null;                                  // the state in which main left this version behind
  for (const f of FILES) {
    let res, buf;
    try {
      res = await fetch(BASE + f.url, ASK());
      buf = Buffer.from(await res.arrayBuffer()); if (f.need) buf = asReleased(buf);
    } catch (e) { rows.push([f.url, 'CANNOT', 'fetch: ' + String(e.cause && e.cause.code || e.message || e)]); cannot++; continue; }
    if (res.status !== 200) {
      const why = 'HTTP ' + res.status + (res.headers.get('cf-mitigated') ? ' (Cloudflare challenged this runner)' : '');
      if (res.status >= 300 && res.status < 400) { let to = ''; try { to = new URL(res.headers.get('location') || '', BASE + f.url).host.replace(/[^\w.:-]/g, ''); } catch (e) {} rows.push([f.url, 'UNKNOWN', why + ' -- a redirect' + (to ? ' to ' + to : '') + ': a browser would take this file from there']); bad++; }
      else if (f.need || res.status !== 404) { rows.push([f.url, 'CANNOT', why]); cannot++; }
      else {
        const lacks = s => !s.has.has(f.file), since = lacks(tip) ? null : left(line.findIndex(lacks), lacks) || line[line.length - 1];
        rows.push([f.url, 'NOT SERVED', why + (since ? ', and ' + REF + ' has it since ' + since.day : '')]);
        if (since) { served.set(f.file, undefined); if (!oldest || since.at < oldest.at) oldest = since; }
      }
      continue;
    }
    const ver = versionOf(buf.toString('utf8', 0, Math.min(buf.length, 400000))), v = ver ? 'v' + ver + ', ' : '';
    let seen; try { seen = known(f.file); } catch (e) { rows.push([f.url, 'CANNOT', 'git: ' + String(e.message || e).split('\n')[0]]); cannot++; continue; }
    if (tip.has.get(f.file)) seen.set(tip.has.get(f.file), seen.get(tip.has.get(f.file)) || { commit: 'tip', day: '' });
    const lf = Buffer.from(buf.toString('latin1').replace(/\r\n/g, '\n'), 'latin1'), loose = lf.length !== buf.length;
    const id = [blobId(buf)].concat(loose ? [blobId(lf)] : []).find(b => seen.has(b)), crlf = id && id !== blobId(buf) ? ' -- served with CR LF line endings (a Windows copy); nothing a browser runs differs' : '';
    if (!id) {
      rows.push([f.url, 'UNKNOWN', (ver ? 'claims v' + ver + ', ' : '') + buf.length + ' bytes, sha256 ' + crypto.createHash('sha256').update(buf).digest('hex').slice(0, 16) + '... -- no version committed to ' + REF + ' has these bytes']);
      bad++; continue;
    }
    served.set(f.file, id);
    const c = seen.get(id), from = 'commit ' + c.commit + (c.day ? ' (' + c.day + ')' : '');
    if (tip.has.get(f.file) === id) { rows.push([f.url, 'CURRENT', v + from + crlf]); continue; }
    /* since when has the ref had something else here: the change that followed the newest state with these bytes; a version that was only ever on a branch: since its own commit */
    const i = line.findIndex(s => s.has.get(f.file) === id), since = left(i, s => s.has.get(f.file) === id) || c;
    if (!oldest || since.at < oldest.at) oldest = since;
    rows.push([f.url, 'BEHIND', v + from + (i < 0 ? ', which ' + REF + ' itself never held' : ', replaced on ' + since.day) + crlf]);
  }
  /* the server's own version */
  let sv = ''; try { const r = await fetch(BASE + SERVER.url, ASK()); sv = r.status === 200 ? String((JSON.parse(await r.text()) || {}).v || '').slice(0, 20) : ''; } catch (e) {}
  if (!/^\d+\.\d+\.\d+$/.test(sv)) rows.push([SERVER.url, 'NOT TOLD', 'the server does not say its version here']);
  else {
    const is = s => s.has.has(SERVER.file) && serverV(s.has.get(SERVER.file)) === sv, i = line.findIndex(is), says = 'the server says v' + sv;
    const was = i < 0 ? [...known(SERVER.file)].find(([b]) => serverV(b) === sv) : null;
    if (was) { served.set(SERVER.file, sv); if (!oldest || was[1].at < oldest.at) oldest = was[1]; rows.push([SERVER.url, 'BEHIND', says + ', which ' + REF + ' itself never held (now v' + serverV(tip.has.get(SERVER.file)) + ')']); }
    else if (i < 0) { rows.push([SERVER.url, 'UNKNOWN', says + ' -- ' + REF + ' never held that version']); other = sv; }
    else { served.set(SERVER.file, sv); if (is(tip)) rows.push([SERVER.url, 'CURRENT', says]); else { const since = left(i, is) || line[i]; if (!oldest || since.at < oldest.at) oldest = since; rows.push([SERVER.url, 'BEHIND', says + ', replaced on ' + since.day + ' (now v' + serverV(tip.has.get(SERVER.file)) + '): the new file is not there, or the server has not been restarted']); } }
  }
  const same = line.find(s => [...served].every(([f, b]) => (f === SERVER.file ? serverV(s.has.get(f) || '') : s.has.get(f)) === b)), late = oldest ? Date.now() - oldest.at : 0, missed = oldest ? line.filter(s => s.at >= oldest.at).length : 0;
  const lag = 'for ' + days(late) + ' (since ' + (oldest || {}).day + '; ' + missed + (missed === 1 ? ' change to the release has' : ' changes to the release have') + ' come to ' + REF + ' since then)';
  const red = oldest && late > GRACE * 86400000, wait = red ? '' : ' -- red after ' + GRACE + ' days';
  const head = bad ? 'UNKNOWN: ' + BASE + ' serves ' + bad + ' file(s) that match no version committed to ' + REF
             : other ? 'UNKNOWN: the server at ' + BASE + ' says it is v' + other + ', which ' + REF + ' never held'
             : cannot ? 'COULD NOT CHECK ' + BASE + ' (' + cannot + ' file(s) could not be read)'
             : !oldest ? 'CURRENT: everything ' + BASE + ' serves is what ' + REF + ' holds'
             : same ? 'BEHIND ' + lag + ': ' + BASE + ' serves an earlier release' + wait
             : 'MIXED ' + lag + ': what ' + BASE + ' serves is from different releases' + wait;
  let clone = ''; if (bad || other) try { clone = '  (read against ' + REF + ' as this clone has it: ' + git(['log', '-1', '--format=%h of %cs', REF]).trim() + (git(['rev-parse', '--is-shallow-repository']).trim() === 'true' ? '; the clone is SHALLOW, so an earlier release reads as UNKNOWN too' : '') + ')'; } catch (e) {}
  console.log(head); if (clone) console.log(clone);
  const w = Math.max(...rows.map(r => r[0].length));
  for (const r of rows) console.log('  ' + r[0].padEnd(w) + '  ' + r[1].padEnd(10) + '  ' + r[2]);
  process.exit(bad || other ? 1 : cannot ? 2 : red ? 3 : 0);
})().catch(e => { console.log('COULD NOT CHECK: ' + (e && e.stack || e)); process.exit(2); });
