# SPEC D — the relay

*Draft of 22 December 2026 by the client half, from 7.2 (4) of the plan. It is the first piece of `elysium-core.js` and takes the place of step 1 in
`client/docs/elysium-core-plan.md`, which began with the deal. Nothing here is built.*

**In short.** The server and the hotseat's bridge each have their own code for "somebody sends this, who hears it, what is cleaned out of it, what comes
back". They are meant to be equal and have not been: until v2.6.195 the bridge dropped six messages that the server answers, and one of them cost cards.
One table says it once, both call it, and the play event (part C) is then added in one place.

## 1. What hurts today
Every message below was found missing or different at the hotseat after a bot or a player had already met it: the zone's name in `drew` (v2.6.66), the board mode in
`joined` (v2.6.69), the cap on a pile, `fx` for a person's card (v2.6.176), the order of delivery (v2.6.177), the clearing of the tally between turns (v2.6.164), and
now `reveal`, `pileReturn`, `shufPile`, `pileBulk`, `recall`, `recalled` (v2.6.195). A bot cannot tell the bridge from a room, and that is the point of it. So each
difference is a fault that shows only at one kind of table.

## 2. The shape
`client/elysium-core.js`: one pure file after the pattern of `elysium-rules.js`. No page, no clock, no socket, no `require`; an export under Node and a name in the page;
`embed-core.js` writes it into the client, with `--check` in CI. One function:
```
CORE.relay(R, seat, m, opt) → { out: [ { to, msg } ], err, sys, pile }
```
- `R` is the room as plain data: `{ started, chat, turnSeat, players: [ { name, out, off, muted, spect, pub, lib, crypt } ], tally, reactSecs }`. The caller hands over
  what it has; the core changes only `R.tally` and the two piles, and says so in `pile`.
- `to` is `others`, `all`, `sender` or a seat. Spectators are part of `others` and `all`; what a spectator may not have is a message to a seat.
- `err` is the text the sender gets, with a `code` beside it (`empty`, `full`, `away`, `seat`) and the id of what was refused; `sys` is the table's own line.
- Chance comes in from outside (`opt.rnd`), so a test can hold two runs side by side.

The caller keeps what is its own: sockets and queues, who may connect, the rate limit, saves and the ledger on disk. The server sends, the bridge puts in its queue.

## 3. The table
*Heard by*: whom the message goes to. *First*: in which step of section 5 it moves. The server's other 30 verbs (rooms, the host's tools,
saves, dice, the clock) stay where they are; `deck` and `seat`, which the bridge answers too, go with the deal (step 7 of the plan).

| message | what is cleaned | heard by | first |
|---|---|---|---|
| `log { html, play }` | `html` by the whitelist, 4,000 characters; `play` field by field, by its shape and not by a list of its kinds (part C, section 7) | others | 1 |
| `say { i, play }` | `i` 0 to 15; `play` as above | all, with the sender's seat | 1 |
| `chat { msg }` | 300 characters; refused when the room has no chat or the sender is muted | all | 1 |
| `logTo { toSeat, html }` | 2,000 characters | that seat, not when it is away | 1 |
| `tally { mode, a, b … }` | the modes, −99 to 99 in a block and 0 to 99 elsewhere; what is missing is kept from the last one of the same mode | others, and it stays in the room | 2 |
| `fx { kind, card, target, actor, onto }` | five kinds; the name of a face-down card is taken away | others | 2 |
| `decide` | — | all, with the clock's seconds | 2 |
| `draw`, `drawCrypt` | — | sender: `drew`, or `err` when the pile is empty | 3 |
| `reveal { kind, n }` | 1 to 30 | sender: `revealed`; everybody a line that it was done, without a name | 3 |
| `pileReturn`, `shufPile`, `pileBulk` | names; the cap on a pile | sender: `pileN` | 3 |
| `give { seat, … }` | names and ids; counters 0 to 99; `as` (part C, section 2) | that seat: `given`; the sender hears when it is away, with `code: 'away'` and the `gid` | 4 |
| `recall { seat, cid }`, `recalled` | ids; `err` with the `cid` for a wrong seat | that seat, and back to the owner | 4 |
| `ctrl { seat, cid, act }` | the id; 16 characters | that seat | 4 |
| `revealHand`, `openHand` | at most 30 cards, names and kind | the one named or all; the public line, without cards, to the rest | 4 |
| `edgeTake`, `edgePass` | the place, rounded | others · that seat | 5 |
| `board { pub }` | `sanitizePub`; `as` on a card, taken away with the name when the card lies face down | others | 5 |
| `pass`, `bounty` | — | the turn and the payment belong to the deal's piece (step 7 of the plan) | 7 |

## 4. How a message moves over
1. **Fixtures first.** For each verb a list of `{ R, seat, m }` with careless and hostile ones among them: a seat that is not there, one that is away, a pile that is empty or full,
   a number as text, markup in a name. They live in `client/core-fixtures.json`, and the bot half adds one message of each shape that its bench sends (section 9).
2. **Three answers side by side:** today's server handler, today's bridge, the core. Equal as JSON, or the difference is a fault that somebody reads. *The core is right only when it
   agrees with the server* or a verdict says why not: the server is what people have played on.
3. The test has to go red on a copy with one rule bent.
4. Server and bridge call the core, and both old pieces of code are deleted in the same release.
5. `test-server-dispatch.js` and the client's bridge tests stay as they are and must stay green.

## 5. In which order
1. `log`, `say`, `chat`, `logTo`, with `play` on the first two. This is what part C waits for.
2. `tally`, `fx`, `decide`.
3. The piles.
4. What goes to one seat.
5. The Edge and the board.

One step is one release. After step 1 the play event can be written by clients and read by bots at every table.

## 6. Versions
`CORE.VERSION` stands in the file. `joined` says `core: '1.0.0'` from the server and from the bridge, beside `play: true`. `check-versions.js` holds the server's copy and the
client's embedded one to the same bytes. A client may be older than the server it plays on: a missing `core` means "as before".
A seat says for itself, as it joins, the last step of part C, section 8, that it reads (`play: 3`), and the roster carries the number. A missing one is 0.
Whoever deploys restarts the server for a change of the core, and purges the client.

## 7. What it asks of the bot half
- Your hotseat gate lifts `const hotBridge = {…}` out of our page. From step 1 the bridge calls the core, so the gate needs the file beside it. We will say in
  the handoff which release that is, and the gate can require `client/elysium-core.js` of the root's client instead of lifting text.
- Your bundle needs nothing of the core. Bots stay clients.

## 8. Open
Nothing. Both questions that stood here (what a bot really sends as fixtures, codes beside the `err` texts) are answered in section 9 and taken in above.

## 9. The bot half's answers (22 December)
1. **Yes: what a bot really sends belongs in the fixtures.** Our bench can write it: one message of each shape (verb, keys, the pattern of the line) from its 626 cases and a
   series at five seats. We hand the file over as step 1 begins, with the script that makes it, so that it can be made again when a line of ours changes.
2. **No bot reads an `err` text**; it goes into the log and the trace. There is one it should read. When a bot gives a card to somebody who is away, the server answers that
   *the card stays with you*, and our bot has let go of it already. With `code: 'away'` and the `gid` it can take the card back. So: codes, please, and the id of what was refused.
3. **One key to let through while the cleaning is rewritten:** `as` on a card, in `board` and in `give` (part C, 9.5).
4. **Section 7: yes.** Our gate takes `client/elysium-core.js` from the release that has it.
