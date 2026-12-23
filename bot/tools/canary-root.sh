#!/bin/bash
# tools/canary-root.sh v1.0.1 (23 Dec 2026, bot v0.7.3) -- section 12's canary on the root's release: main's own client/test-bot-canary.js beside
# the root's client, main's protocol page and bot/'s bundle (each half's canary judges its own client, PR #129). CI and tools/gates.sh run it.
#
# Main's canary holds one example of every line the bots read from each other and turns red for one it has never seen. That is right in main's
# suite: a new line is consumed when main has read it. Here it would turn the bot red for shipping first, which the contract allows when a line
# is backward compatible. So a line may be AHEAD of the root's client when tests/lines-ahead.json names it with the handoff that carries it; it is
# printed, not failed. Everything else fails as it stands, a line nobody handed over too, and so does a name in the file that main has since read
# (take it out when main's release is consumed; v1.0.1: also when main has read them ALL, where its canary says nothing of the lines).
#   usage: bash tools/canary-root.sh   (from anywhere)
set -u
B=$(cd "$(dirname "$0")/.." && pwd); R=$(cd "$B/.." && pwd); D=$(mktemp -d); trap 'rm -rf "$D"' EXIT
cp "$B/elysium-bot.js" "$B/elysium-cardfx.json" "$R/elysium-vtes-bord.html" "$R/client/ELYSIUM-PROTOCOL.md" "$R/client/test-bot-canary.js" "$D/" || { echo "canary-root: a file is missing"; exit 1; }   # the cardfx: its live-bot checks
(cd "$D" && node test-bot-canary.js) > "$D/out.txt" 2>&1; rc=$?
node - "$D/out.txt" "$B" "$rc" <<'N'
const fs = require('fs'), path = require('path'), [, , out, B, rc] = process.argv, txt = fs.readFileSync(out, 'utf8'), bad = txt.split('\n').filter(l => /^\s*\u2717/.test(l));
const A = JSON.parse(fs.readFileSync(path.join(B, 'tests', 'lines-ahead.json'), 'utf8')).lines, says = /every line of the bots' V5 grammar has its example here \(new: ([^)]*)\)/;
console.log(txt.trimEnd()); const seen = says.exec(txt), fresh = seen ? seen[1].split(', ').filter(Boolean) : [], hand = k => !!A[k] && [['handoffs'], ['history', 'handoffs']].some(d => fs.existsSync(path.join(B, 'docs', ...d, A[k])));   // the second is where a consumed handoff goes (HARNESS)
const mine = bad.filter(l => !says.test(l)), stray = fresh.filter(k => !hand(k)), old = seen || +rc === 0 ? Object.keys(A).filter(k => !fresh.includes(k)) : [];   // main's canary prints a check only when it fails: a green run has read every line
if(fresh.length) console.log('ahead of the root\'s client: ' + fresh.map(k => k + (hand(k) ? ' (' + A[k] + ')' : ' (NOT handed over)')).join(', ')); if(old.length) console.log('tests/lines-ahead.json names a line the root\'s client has read: ' + old.join(', '));
const n = /(\d+)\/(\d+)/.exec((txt.match(/^\s*\d+\/\d+.*$/mg) || ['0/0']).pop()), fail = !n || mine.length || stray.length || old.length || (+rc !== 0 && !bad.length) || (bad.length && bad.length !== +n[2]);
console.log((n ? n[1] + '/' + (fail ? n[2] : 0) : '0/1') + (fresh.length && !fail ? ', ' + fresh.length + ' lines ahead of the root\'s client' : '') + (fail ? ' \u2014 FAIL' : ' \u2014 all green')); process.exit(fail ? 1 : 0);
N
