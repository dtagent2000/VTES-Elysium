# Elysium client security audit · 2.6.192

**17 December 2026 · Client 2.6.192 and server 2.6.54 · [Reviewed game commit](https://github.com/dtagent2000/VTES-Elysium/tree/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client)**

**First decision.** Replace the promise of anonymous crash reporting and describe what reaches the host. A public reaction timer put a synthetic player name into a default crash record. The off switch worked. A separate confirmation governed the support bundle containing the reporter's hand.

**Existing high priority.** Keep [technical review #123, finding 01](https://github.com/dtagent2000/VTES-Elysium/pull/123) open for independent verification. In that local Structured restore a spectator received four hand card names. For a fix, compare the state received by a second seat and a spectator with the owner's hand before and after reload, alongside a fresh deal. Require zero unintended names at both receivers and intact owner recovery. Findings 02–04 there concern recovery and save integrity. This audit counts none of them again.

## Scope and trust

This review follows data from the browser through the bundled server to other seats, recovery storage and diagnostic records. It compares normal behavior with the [security manifest](elysium-security-manifest.md) and [security plan](elysium-security-plan.md). The host supplies the page, deals the piles and checks the room password. A player must trust that host. Hand escrow protects one recovery field. Other copies have their own rules.

Evidence comes from source, a local Node harness, two completed Edge reporting runs on loopback with fresh profiles and synthetic data, and existing CI records. No live service requests, operator logs, account or infrastructure inspection, penetration testing, crypto design assessment or bot review. Priorities reflect player impact and the order of work. Independent review is pending.

## S1 · Change the crash reporting promise first

The [setting](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L2207-L2208) calls reports anonymous. [Reporting defaults on](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L3410). In both Edge runs, the server saved the synthetic caller's display name from a [reaction timer](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L17600-L17605) in the crash record. A name chosen for the table can therefore also be seen by the host in diagnostics.

| Local action | Observed per run in the temporary server log |
|---|---|
| Two identical crash notifications with reporting on | One record, ten recent public lines including the caller, no game dump |
| One synthetic policy notification with reporting on | One policy record |
| Disable reporting and issue a distinct notification of each type | Zero new records for either marker |
| Cancel a manual report at the final prompt | Zero records for its marker |
| Approve another manual report while automatic reporting stays off | One report, own hand marker, two seats and preferences present |
| Add one private and one explicitly excluded log marker | Both absent from the crash and manual log samples. A public control was present |

The [log filter](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L4033-L4041) excludes private and opted-out lines. [Crash records](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L7245-L7266) can carry message, source, stack, browser details and the last ten public lines. [Policy notifications](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L7291-L7311) share this switch and can include resource details. The [server record builder](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L1875-L1901) limits fields and lengths and has no dedicated IP field. Free text can still contain identifying information. [OWASP logging guidance](https://cheatsheetseries.owasp.org/cheatsheets/Logging_Cheat_Sheet.html#data-to-exclude).

**Client follow-up.** Suggested label for the current behavior, “Send automatic crash and browser policy reports to the page host.” Explain that crash reports can include player names in recent public events. Prefer event types and counts over public text by default. Keep the explicit support choice. Retest a named event and an empty log, then repeat with the switch off. Require no names in automatic records before making a claim about name removal.

## S2 · Correct the storage and support disclosures

[About](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L2626-L2629) describes the active deck in memory and says settings and the deck library never leave the browser. Manifest §2 already describes the disk snapshot. Its §8 copy and the UI need to reflect both recovery and the diagnostic exception in §9.

| Path | Data and control | Verification needed |
|---|---|---|
| Room recovery | [Snapshot](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L2269-L2283) and [disk write](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L2313-L2323) include game piles, an owner board with hidden names and a separate hand blob. | Check snapshot expiry and access to backups with the operator. |
| Named save | [Save builder](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L2417-L2436) keeps game, boards and hand blob. The [90-day clock](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L70) is refreshed on save or load. | Verify expiry with disposable fixtures, including a load shortly before expiry. |
| Local resume | [Autosave](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L3992-L4009) writes [card names and zones](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14567-L14596) to browser storage. A synthetic hand name was present after a hotseat save. The [rejoin helper](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10024-L10040) put a test token in session storage, omitted it from the persistent entry and cleared both entries on reset. | Explain shared-device persistence. Check that clearing a local game removes its resume copy while preserving unrelated games. |
| Manual support | [Confirmation](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L7403-L7426) covers the reporter's hand, table and settings. The [bundle](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L7326-L7391) includes saved deck metadata such as names and counts. The census omits full lists. A face-down peer card lost its name while a visible card kept it in the harness. | Check the final prompt against the saved record whenever fields change. Include the downloaded client's console-only branch. |

The server uses [size-based rotation](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L1954-L1961) for diagnostics. This supplies no maximum age on a quiet host. An operational cleanup policy, backup retention and actual permissions remain unverified. Keep sensitive data in persistent browser storage to a minimum. [OWASP browser storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html#local-storage).

**Client and operator follow-up.** Update About and the manifest together. State that recovery snapshots contain piles and the owner board, and that an approved support report may include hand names, saved deck metadata and settings. Agree on a diagnostic retention period. Check that an expired synthetic entry is removed from current and rotated logs even at low traffic.

## S3 · Identify the page host and the game host

The same [About text](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L2626-L2629) describes the official encrypted service when the file is served locally. The [connection code](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10222-L10274) supports both secure and plain sockets. On the local HTTP page, diagnostics went to the page's own server. A player can choose a different server for a game. On a downloaded file, automatic posting is disabled and a confirmed support bundle goes to the console. The [font links](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L16-L18) additionally reference an external provider. External page requests were blocked during the local tests.

**Client follow-up.** Scope the hosting claim to the official service. Show the page host in the support prompt and the actual transport in the room UI. Keep the existing plaintext warning. Check a hosted page, a private LAN page and a downloaded file against their actual destinations. The offline sample checks the warning classifier only. Record the font decision under plan item 10.

## S4 · Page policy is still in observation mode

The Edge response body matched the reviewed HTML byte for byte. All three inline script elements, hashed from browser-parsed text, matched the report-only policy. The responses also carried `nosniff`, `DENY`, `no-referrer` and `no-store`. There was no enforcing page header or policy meta element. The [server's image sandbox and page policy](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L2017-L2056) are separate controls. A report-only policy monitors violations. It cannot block them. [W3C CSP §3.2](https://www.w3.org/TR/CSP3/#cspro-header).

**Plan item 1 remains open.** Obtain seven days of real reporting evidence, including evidence that collection works. A quiet log alone is ambiguous given S1. Before switching, verify enforcement with Firefox, Safari and the planned hosted, LAN and file checks. Make the release gate catch stale file hashes. Put `frame-ancestors` in the HTTP response, as the meta delivery method excludes it. [W3C CSP §3.3](https://www.w3.org/TR/CSP3/#meta-element).

## S5 · Close the documented WebSocket compatibility exception

The [parser comments and counters](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L127-L136) and [frame handling](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L182-L191) still implement the acceptance described by plan item 5. The standard requires a server to close the connection on an unmasked client frame. [RFC 6455 §5.1](https://www.rfc-editor.org/rfc/rfc6455.html#section-5.1).

**Server follow-up.** Have the operator check aggregate compatibility evidence and confirm supported clients. Track closure behavior with a local conformance test alongside an ordinary supported connection. Source review only. No live frame tests or assumptions about deployed traffic.

## Release evidence and remaining limits

- The two reviewed files match [SHA256SUMS](../SHA256SUMS) at this commit. The [watchdog](../served-check.js) reported client 2.6.192 matches on 16 December in [run 49691674685](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49691674685) and [run 49840846996](https://github.com/dtagent2000/VTES-Elysium/actions/runs/49840846996). These are point-in-time matches to committed versions. The current deployment and the integrity of the hosting accounts remain unverified.
- Local Windows, Node 24.24.0, Edge 159.0.4402.55. From `client/`, `node test-server-dispatch.js` passed 103/103 and `node test-protocol-doc.js` passed 6/6. These totals cover those two suites only.
- The [public board filter](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L662-L721) kept a visible card, withheld a hand-zone card and removed a correctly marked face-down name for a peer. This assumes correct incoming state. Keep the restore check in #123 even when this sample passes.
- The plan's broader protocol, rendering, independent human review and capacity work (items 2–4) remains outside this sample. Host secrets, backup custody and retention need operator evidence. No security-plan milestone is closed by this report.

## Repeat the checks

**Browser.** Use a disposable loopback instance with an empty data directory and a fresh browser profile. Block external resources. Use two invented hotseat names and one invented hand card. Add eleven public markers, call a one-second reaction timer with the first name, then add a private line and a line with `noRing`. Invoke the client crash handler twice with identical fixture values and the policy handler once with an invented event. Toggle automatic reporting off in Settings. Repeat with new markers so deduplication cannot explain silence. Cancel one manual report at confirmation, then approve another. Compare just the fixture records after asynchronous writes complete. Use the S1 table as expected observations. The policy event exercises reporting only. For S4, compare SHA-256 of each inline script's parsed text against the actual response header.

**Offline.** In a local checkout of the reviewed game commit, save the following as a temporary `.cjs` file in `client/` and run it with Node. Use original LF release bytes. The sample records the current policy mode, so update that expectation when enforcement ships. It needs no network or installed packages.

```js
const assert = require('node:assert/strict')
const fs = require('node:fs'), crypto = require('node:crypto')
const {loadClient, loadServer} = require('./elysium-test-harness')
async function check() {
  const page = 'elysium-vtes-bord.html', srv = 'elysium-server.js'
  const sums = fs.readFileSync('SHA256SUMS', 'utf8').trim().split(/\r?\n/)
  for (const f of [page, srv]) {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')
    assert(sums.includes(hash + '  ' + f), f)
  }
  const A = loadClient(page), S = loadServer(srv)
  const html = fs.readFileSync(page, 'utf8')
  const h = S.pageHeaders(html, 'localhost:8123')
  assert.equal(h['X-Content-Type-Options'], 'nosniff')
  assert.equal(h['X-Frame-Options'], 'DENY')
  assert.equal(h['Referrer-Policy'], 'no-referrer')
  assert.equal(h['Cache-Control'], 'no-store')
  const ro = h['Content-Security-Policy-Report-Only']
  assert(ro && !h['Content-Security-Policy'])
  const hashes = S.cspScriptHashes(html)
  assert(hashes.length > 0 && hashes.every(v => ro.includes(v)))
  assert.equal(A.netPlainKind('table.example', false), 'open')
  assert.equal(A.netPlainKind('table.example', true), '')
  const cards = [
    {id:'c8', zone:'uncontrolled', kind:'crypt', faceDown:true, name:'Closed'},
    {id:'c9', zone:'ready', kind:'lib', name:'Visible'},
    {id:'c10', zone:'hand', kind:'lib', name:'Private'}
  ]
  const pub = {pool:25, cards, deckName:'Deck'}
  const peer = S.sanitizePub(pub, false), own = S.sanitizePub(pub, true)
  assert.equal(peer.deckName, '')
  assert.equal(peer.cards.length, 2)
  assert(!peer.cards.find(c => c.id === 'c8').name)
  assert.equal(peer.cards.find(c => c.id === 'c9').name, 'Visible')
  assert.equal(own.cards.find(c => c.id === 'c8').name, 'Closed')
  A.log('Public', true)
  A.log('Private', true, true)
  A.log('Omitted', true, false, {noRing:true})
  const lines = A.errRing.map(e => e.m)
  assert(lines.includes('Public') && !lines.includes('Private') && !lines.includes('Omitted'))
  A.net.boards = {2:{who:'Seat2', pub:{cards:cards.slice(0, 2)}}}
  A.move(A.makeCard('Own', 'lib'), 'hand', {})
  const rec = S.errRecord({kind:'report', dump:await A.buildDump()})
  assert(!Object.hasOwn(rec, 'ip'))
  assert(rec.dump.game.hand.includes('Own'))
  const board = rec.dump.game.board
  const closed = board.find(c => c.id === 'c8')
  assert(closed.fd && !closed.n)
  assert.equal(board.find(c => c.id === 'c9').n, 'Visible')
  console.log('Control sample passed, report-only hashes', hashes.length)
}
check().then(() => process.exit(0), e => {console.error(e); process.exit(1)})
```
