#!/usr/bin/env node
'use strict';
/* ============================================================================
   tools/core-shapes.js -- WHAT THE BOTS REALLY SEND, one message of each shape, into core-fixtures.json (client v2.7.0; SPEC-D, section 9.1)
   ----------------------------------------------------------------------------
   Plays every case of the bots' own card bench (bot/test-v5-cards.js: their real code on their abstract table) and keeps the shortest message
   of each shape among the verbs that stand in the core's table: the verb, its keys, the tags of the text, the signs in it that are neither
   letters nor digits, and its length by the two hundred. The bots' files are read and never written. Run it again when they release lines of a
   new kind, or when a verb moves into the core; test-core.js then holds the relay to them.

   Usage: node tools/core-shapes.js [BOT_FOLDER]     (default: ../bot; about ten seconds)
   ============================================================================ */
const fs = require('fs'), path = require('path');
const BOT = path.resolve(process.argv[2] || path.join(__dirname, '..', '..', 'bot')), FIX = path.join(__dirname, '..', 'core-fixtures.json'), VERBS = Object.keys(require('../elysium-core.js').VERBS);
const shape = m => { const s = String(m.html || m.msg || ''), tags = (s.match(/<[^>]*>/g) || []).map(t => t.replace(/"[^"]*"/g, '""')).join(''), odd = [...new Set(s.replace(/<[^>]*>/g, '').replace(/[A-Za-z0-9 .,:]/g, ''))].sort().join(''); return [m.t, Object.keys(m).join(), tags, odd, Math.floor(s.length / 200)].join('|'); };

process.chdir(BOT);                                        // the bench expects its files beside it
const B = require(path.join(BOT, 'test-v5-cards.js'));
(async () => {
  const M = new Map(); let n = 0;
  for (const c of B.CASES){
    let r = null; try { r = await B.T.runWindow(Object.assign({}, c.spec, { tailMs: 3000, log: () => {} })); } catch (e){ console.log('  a case that threw: ' + c.card + ' \u2014 ' + e.message); continue; }
    for (const w of r.wire){ if (!VERBS.includes(w.m.t)) continue; n++; const k = shape(w.m), e = M.get(k); if (!e || JSON.stringify(w.m).length < JSON.stringify(e).length) M.set(k, w.m); }
  }
  const txt = fs.readFileSync(FIX, 'utf8'), at = txt.indexOf('\n "bots": ['); if (at < 0) throw new Error('core-fixtures.json has no "bots" part');
  fs.writeFileSync(FIX, txt.slice(0, at) + '\n "bots": [\n' + [...M.values()].map(m => '  ' + JSON.stringify(m)).join(',\n') + '\n ]\n}\n');
  console.log(B.CASES.length + ' cases of the bots\' bench, ' + n + ' messages in ' + VERBS.join(', ') + ': ' + M.size + ' shapes'); process.exit(0);
})();
