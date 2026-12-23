#!/usr/bin/env node
'use strict';
/* ============================================================
   Elysium - elysium-error-digest.js (ops companion, v1.6, 23 Dec 2026)
   Telemetry nobody reads is decoration -- this closes the loop. Reads
   DATA_DIR/elysium-errors.log (+ .1), counts the rows newer than the
   state file's watermark and posts the counts to a Discord webhook.
   Zero dependencies: node only (fs, path, http, https), no jq, no curl.

   v1.6 (client v2.6.198, #124; the owner's decision on Q7): COUNTS ONLY
   leave the server: how many records of each kind, and of which
   versions. Until v1.5 a post carried the commonest crash messages and,
   for the newest reports, the player's note, the deck's name and the
   last lines of the log. All that is still printed on the server itself
   by --dry-run --details; the log and jq have the rest (runbook, 9).
   What stands in the version field came from a stranger's browser, so
   anything that is not a version is counted as 'other'.
   And --watch (#125, T1): the served-bytes watchdog runs on GitHub, and
   a schedule that has stopped tells nobody. This half says when it last
   ran, and speaks up by itself when that is more than two days ago.
   v1.5: the page's policy reports (kind 'csp') are counted apart.
   v1.4: so are crashes thrown by foreign scripts (Cloudflare's /cdn-cgi/
   and the bare 'Script error.' of another origin or an extension); the
   client's own crash notice uses the same two tests.

   Modes
     (default)        daily digest: post whatever is new; SILENT
                      when nothing is new (signal, not noise)
     --min N          threshold alert: post only if new >= N
                      (run this on a frequent timer with its OWN
                      --state file so it never eats the digest's)
     --heartbeat      post even when 0 new ("all quiet" proof of
                      life -- wire to a weekly timer if wanted)
     --dry-run        print instead of posting; NEVER writes
                      state (safe to run anytime, also the test)
     --details        with --dry-run only: print the messages, notes
                      and log lines as well. They stay on this screen
     --mark-only      write the watermark = now and exit; use
                      once at install so the first digest does
                      not replay history

   Config
     --webhook URL    or env DISCORD_WEBHOOK (required to post)
     --data-dir P     where the log lives (default: script dir,
                      mirroring the server's own default)
     --state P        watermark file (default:
                      <data-dir>/elysium-digest-state.json)
     --watch ACCOUNT/REPOSITORY   the repository whose served-check.yml watches
                      this site (elysium.cards: dtagent2000/VTES-Elysium).
                      Left out: nobody is asked. Never asked with --min

   State is written ONLY after a successful post (or --mark-only),
   so a failed webhook naturally retries with the same rows on
   the next timer tick. Exit codes: 0 ok/silent, 1 post failed.
   ============================================================ */
const fs = require('fs'), path = require('path'), http = require('http'), https = require('https');

const args = process.argv.slice(2);
function argOf(flag, dflt){ const i = args.indexOf(flag); return (i >= 0 && args[i+1] !== undefined) ? args[i+1] : dflt; }
const has = f => args.includes(f);

const DATA_DIR = path.resolve(argOf('--data-dir', __dirname));
const LOG   = path.join(DATA_DIR, 'elysium-errors.log');
const STATE = path.resolve(argOf('--state', path.join(DATA_DIR, 'elysium-digest-state.json')));
const HOOK  = argOf('--webhook', process.env.DISCORD_WEBHOOK || '');
const MIN   = parseInt(argOf('--min', '1'), 10) || 1;
const DRY   = has('--dry-run');
const BEAT  = has('--heartbeat');
const DETAILS = DRY && has('--details');
const WATCH = has('--min') ? '' : (/^[\w.-]+\/[\w.-]+$/.exec(argOf('--watch', '')) || [''])[0];
const WATCH_API = argOf('--watch-api', 'https://api.github.com');   /* the test's own stand-in for GitHub */
const WATCH_STALE_MS = 50 * 3600000;                     /* it runs once a day; GitHub may start it hours late */
const CAP_TOTAL = 4 * 1024 * 1024;                       /* mirror of the server's ERR_TOTAL_MAX */
if (has('--watch') && !has('--min') && !WATCH) console.error('--watch wants ACCOUNT/REPOSITORY, not "' + argOf('--watch', '') + '": nobody asks after the watchdog.');
if (has('--details') && !DRY) console.error('--details needs --dry-run: what players wrote is not posted. Posting the counts.');

function readState(){ try { return JSON.parse(fs.readFileSync(STATE, 'utf8')); } catch (e) { return { lastTs: '' }; } }
function writeState(ts){ try { fs.writeFileSync(STATE, JSON.stringify({ lastTs: ts, wrote: new Date().toISOString() }) + '\n'); } catch (e) { console.error('state write failed: ' + e.message); } }

if (has('--mark-only')) { writeState(new Date().toISOString()); console.log('watermark set to now (' + STATE + ')'); process.exit(0); }

/* ---- gather ---- */
function readLines(p){ try { return fs.readFileSync(p, 'utf8').split('\n').filter(Boolean); } catch (e) { return []; } }
const raw = readLines(LOG + '.1').concat(readLines(LOG));   /* rotated first keeps chronology */
let logBytes = 0; try { logBytes = fs.statSync(LOG).size; } catch (e) {}
try { logBytes += fs.statSync(LOG + '.1').size; } catch (e) {}

const state = readState();
const recs = [];
for (const line of raw) {
  let r = null; try { r = JSON.parse(line); } catch (e) { continue; }        /* tolerate torn tails */
  if (r && r.ts && (!state.lastTs || r.ts > state.lastTs)) recs.push(r);
}

/* ---- count ---- */
function tally(map, key){ map.set(key, (map.get(key) || 0) + 1); }
function top(map, n){ return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n); }
function isForeign(r) {   /* v1.4: same two tests as the client's crashNotice() -- Cloudflare-injected source, or the detail-less cross-origin message */
  if (r.kind !== 'crash') return false;
  const src = String(r.src || ''), msg = String(r.msg || '');
  return /\/cdn-cgi\//.test(src) || msg === 'Script error.' || /^Uncaught Script error\.?$/.test(msg);
}
const KINDS = { crash: 'crash', report: 'report sent by a player', csp: 'policy report (report-only)', server: 'the server itself', foreign: 'crash in a script that is not Elysium\'s' };
const kinds = new Map(), pages = new Set();
let newest = state.lastTs || '', dumps = 0;
for (const r of recs) {
  const k = isForeign(r) ? 'foreign' : (Object.prototype.hasOwnProperty.call(KINDS, r.kind) ? r.kind : 'other');
  const v = /^(?:srv-)?2\.\d{1,2}\.\d{1,3}$/.test(String(r.ver || '')) ? String(r.ver) : 'other';
  if (!kinds.has(k)) kinds.set(k, new Map());
  tally(kinds.get(k), v);
  if (k !== 'server' && v !== 'other') pages.add(v);
  if (r.dump) dumps++;
  if (r.ts > newest) newest = r.ts;
}
const total = m => [...m.values()].reduce((a, b) => a + b, 0);

/* ---- the watchdog, as GitHub tells it ---- */
function getJson(url){
  return new Promise(answer => {
    let req; const late = setTimeout(() => { done({ why: 'no whole answer in 20 s' }); try { req.destroy(); } catch (e) {} }, 20000), done = a => { clearTimeout(late); answer(a); };   /* an answer that drips must not hold the digest */
    try {
      const u = new URL(url);
      req = (u.protocol === 'http:' ? http : https).get({ hostname: u.hostname, port: u.port || undefined, path: u.pathname + u.search, timeout: 10000,
        headers: { 'User-Agent': 'elysium-error-digest', Accept: 'application/vnd.github+json' } }, res => {
        let b = ''; res.setEncoding('utf8');
        res.on('data', d => { b += d; if (b.length > 2e6) req.destroy(new Error('the answer is too long')); });
        res.on('end', () => { if (res.statusCode !== 200) return done({ why: 'HTTP ' + res.statusCode }); try { done({ j: JSON.parse(b) }); } catch (e) { done({ why: 'the answer is not JSON' }); } });
      });
      req.on('error', e => done({ why: e.message })); req.on('timeout', () => req.destroy(new Error('no answer in 10 s')));
    } catch (e) { done({ why: e.message }); }
  });
}
function agoText(ms){ const h = Math.max(0, Math.round(ms / 3600000)); return h < 48 ? h + ' h' : Math.floor(h / 24) + ' days'; }
async function askWatch(){                               /* the last run the SCHEDULE started: one somebody pressed for says nothing about it */
  const a = await getJson(WATCH_API + '/repos/' + WATCH + '/actions/workflows/served-check.yml/runs?event=schedule&per_page=1');
  const run = a.j && Array.isArray(a.j.workflow_runs) ? a.j.workflow_runs[0] : null, at = run ? Date.parse(run.created_at) : NaN;
  if (/^HTTP (?:30\d|404|410)$/.test(a.why || '')) return { stale: true, line: '**watchdog: GitHub knows no served-check.yml in ' + WATCH + '** (' + a.why + ') — renamed, made private or removed?' };
  if (a.why || (run && !(at > 0))) return { stale: false, line: 'watchdog: GitHub did not say (' + (a.why || 'a run without a time') + ')' };
  if (!run) return { stale: true, line: '**watchdog: no daily run is on record** — start it under Actions → served check' };
  const age = Date.now() - at;
  if (age > WATCH_STALE_MS) return { stale: true, line: '**watchdog: no daily run for ' + agoText(age) + '** — GitHub stops the schedule of a quiet repository after 60 days; start it again under Actions → served check' };
  return { stale: false, line: 'watchdog: ran ' + agoText(age) + ' ago, ' + (run.conclusion === 'success' ? 'green' : (run.conclusion === 'failure' ? 'RED — read the run under Actions → served check' : (/^[a-z_]{1,20}$/.test(run.conclusion || '') ? run.conclusion : 'not finished'))) };
}

/* ---- compose (Discord content cap 2000; stay well under) ---- */
function details(){                                      /* v1.6: for the screen of whoever runs this on the server */
  const L = ['', '---- details (this screen only) ----'], tick = s => '`' + String(s).replace(/`/g, "'") + '`';
  const crashes = new Map(), csps = new Map();
  for (const r of recs) if (!isForeign(r) && r.kind !== 'report') tally(r.kind === 'csp' ? csps : crashes, String(r.msg || '(no message)').slice(0, 90));
  for (const [m, n] of top(crashes, 10)) L.push('· ' + tick(m) + ' ×' + n);
  for (const [m, n] of top(csps, 10)) L.push('· csp ' + tick(m) + ' ×' + n);
  const reports = recs.filter(r => r.kind === 'report');
  for (const r of reports.slice(-3).reverse()) {                 /* newest first, at most 3 */
    const su = r.summary || {}, meta = [];
    if (su.deckName) meta.push('deck "' + String(su.deckName).slice(0, 40) + '"');
    if (su.libN !== undefined || su.cryptN !== undefined) meta.push((su.cryptN | 0) + 'c/' + (su.libN | 0) + 'l left');
    if (su.hand !== undefined) meta.push('hand ' + (su.hand | 0));
    if (su.mode || r.mode) meta.push(su.mode || r.mode);
    L.push('· report [' + (r.ver || '?') + '] "' + String(r.note || '').slice(0, 90) + '"' + (meta.length ? ' — ' + meta.join(' · ') : '') + (r.dump ? '  [+snapshot]' : ''));
    if (Array.isArray(r.ring) && r.ring.length) L.push('    ring: ' + r.ring.slice(-4).map(x => String((x && x.m !== undefined) ? x.m : x).slice(0, 110)).join(' | '));   /* both ring shapes ({t,m} from v2.6.60+, bare strings before) */
  }
  if (reports.length > 3) L.push('· … and ' + (reports.length - 3) + ' more report(s) in the log');
  return L.join('\n');
}
(async () => {
  const watch = WATCH ? await askWatch() : null;
  if (recs.length < MIN && !BEAT && !(watch && watch.stale)) {
    if (DRY) console.log('(dry-run) ' + (recs.length ? recs.length + ' new < --min ' + MIN : 'nothing new since ' + (state.lastTs || 'ever')) + ' -- silent' + (watch ? '\n' + watch.line : ''));
    return;
  }
  const L = ['**Elysium error digest** — ' + new Date().toISOString().slice(0, 10)];
  L.push(recs.length + ' new record(s) since ' + (state.lastTs ? state.lastTs.replace('T', ' ').slice(0, 16) : 'the beginning')
    + '  ·  log ' + Math.round(logBytes / 1024) + ' kB / ' + Math.round(CAP_TOTAL / 1024) + ' kB cap');
  for (const [k, vs] of [...kinds.entries()].sort((a, b) => total(b[1]) - total(a[1])))
    L.push('· ' + (KINDS[k] || 'other') + ' ×' + total(vs) + ' — ' + top(vs, 5).map(([v, n]) => v + ' ×' + n).join(', ') + (vs.size > 5 ? ', …' : '') + (k === 'report' && dumps ? ' (' + dumps + ' with a snapshot)' : ''));
  if (pages.size > 1) L.push(pages.size + ' versions of the page: some browsers may hold an old one');
  if (recs.length) L.push('What they say: elysium-errors.log on the server (runbook, section 9), or this script with --dry-run --details');
  else L.push(BEAT ? 'all quiet — heartbeat only.' : 'no new records.');
  if (watch) L.push(watch.line);
  let msg = L.join('\n'); if (msg.length > 1900) msg = msg.slice(0, 1897) + '…';

  /* ---- deliver ---- */
  if (DRY) { console.log('---- dry-run message ----\n' + msg + (DETAILS ? '\n' + details() : '') + '\n---- (state NOT written) ----'); return; }
  if (!HOOK) { console.error('no webhook: pass --webhook or set DISCORD_WEBHOOK'); process.exitCode = 1; return; }
  const u = new URL(HOOK);
  const body = JSON.stringify({ content: msg, allowed_mentions: { parse: [] } });
  const req = (u.protocol === 'http:' ? http : https).request({ method: 'POST', hostname: u.hostname, port: u.port || undefined, path: u.pathname + u.search,
    headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }, timeout: 10000 },
    res => {
      res.resume();
      if (res.statusCode >= 200 && res.statusCode < 300) { writeState(newest || new Date().toISOString()); console.log('posted ' + recs.length + ' record(s); watermark ' + newest); }
      else { console.error('webhook answered ' + res.statusCode + ' -- state NOT advanced, will retry'); process.exitCode = 1; }
    });
  req.on('error', e => { console.error('webhook failed: ' + e.message + ' -- state NOT advanced, will retry'); process.exitCode = 1; });
  req.on('timeout', () => { req.destroy(new Error('timeout')); });
  req.end(body);
})().catch(e => { console.error('the digest failed: ' + (e && e.stack || e)); process.exitCode = 1; });
