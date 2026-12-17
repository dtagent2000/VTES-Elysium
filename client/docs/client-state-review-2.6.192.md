# Client state review · 2.6.192

**Review target** · [b6d887e9ff91](https://github.com/dtagent2000/VTES-Elysium/commit/b6d887e9ff913bffd6332a8debf8ffb18f8216e1) · client 2.6.192 · server 2.6.54 · 17 December 2026

**Preserve card identity across a restore first.** A separate spectator client received four names from a hand after an untouched Structured deal was saved and loaded. I would hold off on resuming games with private hands until the restored board passes a visibility check.

These are observations from a local review by Codex. The suggested priorities and causes are open for independent verification. This document changes no game behavior.

| ID | Priority | What the player risks | Primary area |
| --- | --- | --- | --- |
| 01 | Critical | Private hand cards replace face-down cards in the public board | Client restore |
| 02 | High | A second reload loses the server's recovery copy | Client reconnect |
| 03 | High | An older named save changes as play continues | Server snapshot |
| 04 | High | A save made during a draw loses a card | Client and server timing |
| 05 | High | A Classic seat with no cards on the table regains spent pool | Client restore |
| 06 | High if resume is intended | A hotseat autosave has no route back into the game | Client storage and UI |
| 07 | Medium | A quick Undo leaves the next blood move without an undo point | Client input and log |
| 08 | Medium | A hand-off resets zero phase allowances | Client restore |
| 09 | Medium | A hand-off removes the option to revert a converted card | Client restore |

## Test conditions and controls

I used isolated Edge 159.0.4402.55 browser contexts on Windows, Node 24.24.0, the bundled server on loopback and synthetic decks with 60 library and 12 crypt cards. The two local game files matched the Git blobs in both the root download and `client/`. The tests exercised client functions, DOM events, WebSockets and saved files. Some setup and seat changes called the client functions directly. No live service or player data was involved.

For a repeat, work from `client/` at the review target. Start a local server with a fresh, empty data directory for each scenario. The following command works in a POSIX shell.

```sh
node elysium-server.js 8123 elysium-vtes-bord.html --bind 127.0.0.1 --data-dir "$(mktemp -d)"
```

Open the local page in **Full** mode. Give each seat its own browser storage. Use a disposable password for named saves. Close the table between loads and recreate a lobby with the same room name, password and host name. Keep the same server process for 03. Unless testing in-flight changes, wait for the public board and encrypted hand to settle before saving. For 01, give the two piles distinct name prefixes so a hand card is easy to distinguish from a crypt card.

**Control to preserve.** On fresh five-seat Classic and Structured tables, every client saw four other seats. Each Structured client received 16 opposing face-down cards with zero names. After seat 1 drew a card and spent two pool, all five agreed on 8 in hand, 52 in the library and 28 pool. After five passes all five reported seat 1, turn 6, round 2.

## 01 · Restoring a hand can overwrite board cards

I saved a settled Structured opening deal, closed the table without playing another card and loaded it from a fresh lobby. I compared the spectator's received board before and after the load. I did not check every visual layout.

| Measurement | Fresh deal | Loaded deal |
| --- | --- | --- |
| Cards in uncontrolled | 4 face-down crypt | 4 face-up library |
| Hand names received by spectator | 0 | 4 |
| IDs in uncontrolled | c8 through c11 | c1 through c4, also in hand |
| Unique IDs across 11 zone entries | 11 | 7 |

[Dealing](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10696-L10707) creates the hand first. During [load](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10606-L10612), [restoreFromPub](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L17797-L17805) allocates fresh IDs for the board first. [restoreHand](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L11396-L11410) then supplies the old hand IDs. [makeCard](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14423-L14429) replaces existing map entries and leaves the sequence unchanged for supplied IDs. [buildPub](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14675-L14692) reads hand objects through the stale board references.

**Independent check.** Verify that every ID resolves to exactly one card in the expected zone before publication. Compare the recipient's board with the private hand. Also test Classic without suggested setup. There the hand initially restored with seven unique IDs, but the next draw produced eight entries with only seven IDs. Preserving existing IDs and reserving them before allocating new ones would address both cases. Advancing the counter after a collision is too late.

## 02 · The recovery dialog can overwrite the server copy

With four board cards, seven hand cards and 26 pool, I reloaded and rejoined with the room password. The restore prompt offered the board and hand. I left it unanswered for 2.2 seconds. The client published an empty board and cleared the hand. After a second reload and rejoin, the prompt was gone and the client held **0 board cards, 0 hand cards and 30 pool**. This concerns the current room. A local save may still exist.

[joined](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10555-L10573) continues while the confirmation is pending. [Board publication](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L11352-L11367) and [hand publication](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L11423-L11434) can both reach the [server](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L1422-L1442) during that interval. Check what happens if the dialog remains open, is accepted, is cancelled or is interrupted by another reload. Pending restore should prevent outgoing state writes, including already scheduled callbacks.

## 03 · Named saves share live piles

I saved **Original** at 53 library cards, drew once, then saved **Later**. Both entries on disk now held 52 library cards. I loaded Original, drew once and loaded Original again. It now held 51, with the original seven-card hand.

[buildSave](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L2417-L2436) keeps `q.game` by reference. [loadMatch](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L1511-L1519) reuses the saved object. [Drawing](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L864-L871) mutates the pile and [persistSaves](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L2380-L2385) can write the changed older save to disk. Check both boundaries separately by drawing after saving and again after loading. Both need independent copies of mutable state. Compare pile contents and ordering across a restart as an additional control.

## 04 · A save can straddle a draw

In Classic, the host had the save dialog open when seat 2 drew. The host saved as soon as the guest client received card eight. The host saved again after the guest's board and hand had synced, with no more draws. I loaded each save into a new lobby and rejoined as seat 2.

| Guest state | In hand | Library | Total |
| --- | ---: | ---: | ---: |
| Live after draw | 8 | 52 | 60 |
| Immediate save loaded | 7 | 52 | 59 |
| Settled save loaded | 8 | 52 | 60 |

The [server draw](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L864-L867) removes the card immediately. The [encrypted hand](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L11423-L11434) waits for a 900 ms quiet interval. [Save match](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L17950-L17955) can [commit](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-server.js#L1478-L1482) between these events. Test with the guest drawing so a host-only flush cannot hide the gap. A save should capture a consistent state for each seat or report that it could not do so.

## 05 · An empty Classic board loses its pool value

In Classic without suggested setup, I spent five pool before putting cards on the table. The settled save held 25 pool, seven hand cards and zero board cards. Loading restored the hand with **30 pool**. [took](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10606-L10612) clears the table, then skips [restoring pool and Edge](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L17820-L17823) when the list is empty. [joined](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L10555-L10566) has a similar condition. Check pool 0 and 25 with and without the Edge. A valid snapshot can have zero cards.

## 06 · Hotseat autosave has no visible resume path

With two human seats, the active board had 72 cards across its zones. After [flushing the autosave](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L3992-L4009) I found `elysium.game::Hotseat::One`. After reload the key remained, with zero active seats and no Resume control. The [startup lookup](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L21066-L21076) checks the last online room and the solo key. [Hotseat](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L11659-L11669) uses its own room name. [File export](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L7060-L7077) also serializes [just one board](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14567-L14596).

Please check the intended scope. If full resume is supported, verify both hands, active seat, turn, scores and layout after a hand-off and reload. The [tutorial snapshot](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L20618-L20630) captures several boards but resets turn and scores. If only a single board is meant to survive, the UI should identify that limit. The priority depends on the promise to players.

## 07 · Undo during a wheel burst leaves a stale move

I sent Shift + wheel up, clicked Undo about 210 ms later and sent another up event about 220 ms after that. After the log settled, pool was 29 and blood was 1. The log reported two blood moved and Undo was disabled. Waiting for the burst to finish before undoing restored normal behavior.

[poolBloodMove](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L4397-L4408) keeps `c._mv` until its [deferred log](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L4050-L4051) fires. [Undo](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L5725-L5737) restores the card and pool while the old burst is still active. Verify a fresh undo point and a one-blood log for the second move. Repeat across a seat change.

## 08 and 09 · A hand-off drops two values

I switched from seat 1 to 2 and back in a Structured hotseat game.

- **08.** I [set all three phase allowances](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L9477-L9485) to zero. Master, Influence and Discard came back as 1, 4 and 1. [The reader](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14650-L14652) treats zero as a missing value. Check explicit zeros alongside a legacy save without these fields.
- **09.** A converted library card retained its crypt kind but lost the flag required by [Revert to library card](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L5522-L5525). [Serialization](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14588-L14595) includes `converted`. [Restoration](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L14611-L14621) omits it. Compare [Undo](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/elysium-vtes-bord.html#L5694-L5699) and try reverting through the actual menu after switching back.

## Small offline cross-check

Run the following in a fresh Node process from `client/`, for example by saving the block as a temporary `.cjs` file there. It uses the repository's existing harness, synthetic data and no network. It isolates six state transitions. The browser cases above remain necessary for visibility, timing, UI and persistence. The last two checks seed valid field values directly to isolate the hand-off.

```js
const {loadClient, loadServer} = require('./elysium-test-harness');
const client = () => loadClient('elysium-vtes-bord.html');
const A = client();
const cards = Array.from({length: 4}, (_, i) => ({
  id: 'c' + (i + 8), name: 'Crypt ' + i, kind: 'crypt', zone: 'uncontrolled', faceDown: true
}));
const hand = Array.from({length: 7}, (_, i) => ({
  id: 'c' + (i + 1), name: 'Sample ' + i, kind: 'lib', faceDown: false
}));
const salt = 'fixture';
A.net.pass = 'local-test';
const key = A.ESC.deriveKeys(A.net.pass, new TextEncoder().encode(salt));
const handBlob = A.ESC.encrypt(key, JSON.stringify(hand));
A.MP_HANDLERS.took({seat: 1, loaded: 'fixture', boardMode: 'structured',
  lib: 53, crypt: 8, pub: {cards, pool: 30, counts: {hand: 7}}, escrowSalt: salt, handBlob});
const zones = A.state.zones;
const ids = [...zones.hand, ...zones.uncontrolled];
console.log('01 hand, uncontrolled, unique, map size', zones.hand.length,
  zones.uncontrolled.length, new Set(ids).size, A.state.cards.size);

const S = loadServer('elysium-server.js');
const game = {lib: ['A', 'B'], crypt: ['C']};
const save = S.buildSave({players: [{name: 'Seat1', game}]}, 'fixture');
game.lib.pop();
console.log('03 saved library length', save.players[0].game.lib.length);

const B = client();
B.MP_HANDLERS.took({seat: 1, loaded: 'fixture', boardMode: 'classic',
  lib: 53, crypt: 12, pub: {cards: [], pool: 25}});
console.log('05 restored pool', B.state.pool);

const C = client();
C.startHotseat([{name: 'Seat1'}, {name: 'Seat2'}], 'structured');
const v = C.makeCard('Trial', 'crypt');
C.move(v, 'ready', {faceDown: false});
C.poolBloodMove(v, 1);
C.undo();
C.poolBloodMove(v, 1);
console.log('07 pool, blood, undo depth', C.state.pool, v.blood, C.undoStack.length);
C.state.phaseActs = {master: 0, influence: 0, discard: 0};
v.converted = true;
C.setActivePlayer(2);
C.setActivePlayer(1);
console.log('08 allowances', C.state.phaseActs);
console.log('09 converted', !!C.state.cards.get(v.id).converted);
process.exit(0);
```

| Check | Observed on the review target | Expected |
| --- | --- | --- |
| 01 · Hand, uncontrolled, unique IDs, map size | 7, 4, 7, 7 | 7, 4, 11, 11 |
| 03 · Saved two-card library after one live draw | 1 | 2 |
| 05 · Restored pool | 30 | 25 |
| 07 · Pool, blood, undo depth | 29, 1, 0 | 29, 1, 1 |
| 08 · Master, Influence, Discard | 1, 4, 1 | 0, 0, 0 |
| 09 · Conversion flag | false | true |

## Existing tests and limits

Both complete local runs of `node test-client-logic.js` without the bot bundle reported **413 passed, 1 failed, 26 skipped**. The [queue timing test](https://github.com/dtagent2000/VTES-Elysium/blob/b6d887e9ff913bffd6332a8debf8ffb18f8216e1/client/test-client-logic.js#L6519-L6536) reached 259 of 400 steps at 30 ms in each run. In isolation it missed that deadline in three runs and passed three times with a diagnostic 300 ms wait. That suggests timing sensitivity. Keep the ordering and yielding checks separate from the completion deadline. This is a test observation outside the nine findings.

`node test-server-dispatch.js` passed 103/103 and `node test-protocol-doc.js` passed 6/6. Both client scripts and the server passed syntax checks. No bot implementation, hosted game, full match, physical input device, audio, card artwork, Firefox or Safari was evaluated.
