# SPEC C — the play as an event

*Draft of 22 December 2026 by the client half, from 7.2 (1) and 4.3 of the plan and from the bot half's handoff of 28 November. The bot half
may question any line; what it needs that is not here goes into section 9. Nothing here is built. A prototype of the server's half exists: a
scratch copy of srv-2.6.56 with the field passes our dispatch suite (106 of 106).*

**In short.** The line people read stays as it is. Beside it, on the same message, goes one optional field that says the same thing with ids: who
played what, at which level, at whom, in which action, for how much. Whoever does not know the field reads the line as today.

## 1. Where it lives
| message | today | with the event |
|---|---|---|
| `log` | `{ t:'log', html }` | `{ t:'log', html, play }` |
| `say` (a quick phrase: `No block`, `Block!`, `Pass`, `No reaction`, `It resolves`) | `{ t:'say', i }` | `{ t:'say', i, play }` |

Not a message of its own, for four reasons. The order of plays is the order of the lines. The rate limit counts messages (80 in 10 seconds), and
nothing is added. A spectator gets what the line says and no more. An older server rebuilds the message without the field, and the line still arrives.

`tally` and `board` carry none: a counter is a number of the table, and a board is what lies there.

## 2. The fields
| field | type and limit | says |
|---|---|---|
| `id` | id-shaped (`[A-Za-z0-9_-]`), at most 16 | this play. Section 3 |
| `on` | as `id` | the action it belongs to. Missing for a play outside an action (a master, a phase) |
| `re` | as `id` | the play it answers: the card it cancels, the play an undo takes back, the attempt a No declines |
| `p` | one of `action` `modifier` `reaction` `combat` `master` `event` `use` `act` `block` `term` `end` `paid` `undo` | what kind of play. Section 4 |
| `kind` | id-shaped, at most 12 | for `act` a key of `RULES.ACTS` (`bleed`, `hunt`, `political` …); for `block` `try`, `no` or `cannot`; for `term` the term's name; for `end` `action` or `combat`; for `undo` nothing |
| `by` | `{ cid, name }` | the minion that plays it. Missing for a card no minion plays |
| `card` | `{ cid, name }` | the card. `cid` is its id where it lies after the play, if it lies anywhere |
| `at` | up to 3 of `dom` / `DOM` | the level: small letters inferior, capitals superior. A line that needs two Disciplines has both |
| `m` | 0 to 9 | which printed line, when two share a level (29 cards). The index of `lines` in the card library (part A) |
| `o` | 0 to 9 | which option inside the line ("+1 stealth or +1 bleed"): the index of `or` in part A. Missing when nobody was asked |
| `tg` | up to 4 of `{ k, seat, cid, name }` | whom or what it is at. `k`: `seat`, `minion`, `card`, `play`, `slot` (an uncontrolled region) or `ash`. For `play` `cid` is the play's `id` |
| `x` | -99 to 99 | the X that was chosen |
| `n` | -99 to 99 | the amount: of a bleed, of what a modifier adds, of votes |
| `st` | -99 to 99 | stealth of the action, on `act`; what a card adds, on a modifier |
| `cost` | `{ b, p, c }`, each 0 to 99 | blood (or life), pool, conviction. Section 5 |

Two are written by the server and the bridge, never by the sender: `v` (1) and `seat`. Direction is not sent; it follows from `tg`. A total is not
sent either: `NAME adds +2 bleed (= 4).` is a line for people, and a reader that keeps the plays can add.

**Never in it:** the name of a card that lies face down or of an uncontrolled vampire (the server blanks it from the board it knows, whatever the
sender wrote), a card in a hand, who else could have played it, what a helper suggested. A play face down has no field at all.

## 3. Ids
`<seat>-<turn>-<serial>`, made by the sender: `2-14-3` is the third play of seat 2 in turn 14. The serial counts all of a seat's plays in the turn. An id is
never used again, not even for a play that was taken back.

**An action has the id of its `act`.** A person's action goes out as two lines, the card and then what the minion does (`Sully plays Creeping Sabotage.` ·
`Sully takes an undirected action.`). Both ids are made before the first of them leaves, so the card's line already names the action in `on`.
A bot says both in one line; that line is the `act` and has the `card`.

**The same action goes on under the same id**: after Form of Mist, after a bounce, after a second announcement. A new target is a new `act` line with the *old* id and the
new `tg`. That is how a reader tells "the same bleed at somebody else" from "a second bleed".

## 4. Who writes what, and when
| `p` | when | has |
|---|---|---|
| `action` | an action card leaves the hand | `on` (the act that follows), `by`, `card`, `at`, `m`, `o`, `tg`, `x` |
| `act` | the action is announced; again with the old id when its target or its stealth changes | `id` = the action, `kind`, `by`, `tg`, `n` (a bleed), `st`; a bot also `card`, `at` |
| `block` `try` | a minion attempts to block | `on`, `by` |
| `block` `no` | a Methuselah declines, for this action. On the phrase | `on` |
| `block` `cannot` | an attempt has failed and that minion may not try again | `on`, `re` the attempt, `by` |
| `modifier` `reaction` | the card is played | `on`, `by`, `card`, `at`, `m`, `o`, `tg` when it is for or against somebody else, `x`, `n`, `st`, `cost` |
| `combat` | a combat card is played | as above. The strike itself is not an event in the first version |
| `term` | what a card asks of those who answer the action | `on`, `re` the card's play, `kind` (`noBlock`, `noReact`, `toll`, `malus`, `reactCost`, `capMax`, `mill`, `noUnlock`), `tg` whom, `n` how much |
| `end` | a card ends the action before the block is resolved (Obedience), or cancels the combat that follows (Hard Case) | `on`, `re` the card's play, `kind`, `free: true` when the acting minion unlocks |
| `use` | an ability of a card in play or of a minion | `on` if it is during an action, `card` or `by`, `m`, `tg`, `cost` |
| `master` `event` | the card is played | `card`, `at`, `m`, `tg`, `x`, `cost` |
| `paid` | an action has succeeded and is paid for | `on`, `cost`, and `short: true` when it could not be paid in full |
| `undo` | a play is taken back | `re` the play. One event for each play, the last first |

`end` is there because the line was missing for a day where it mattered: your v0.7.0 writes and reads `VAMP plays CARD [LVL]: the action of VAMP ends …`, our client did not
write it for a person's card, and your bot went on into a combat. Both halves were right by their own tests. (Mended in v2.6.195.)

What a person does without a card (an adjusted counter, a card dragged) has no event. It is on the board, and that is where it is read.

## 5. The price
Every card but an action card is paid for as it is played, and its `cost` stands on the play. An action card is paid for when the action succeeds
[advanced:1.7.1], so `cost` is missing on `action` and comes in `paid`. An action that nobody blocks and that cannot be paid pays what it can and has no effect: `short`.
`cost` is what was *paid*, the table's additions and discounts counted, and not what is printed.

## 6. A cancel, a No and an undo
- **A cancelled card**: the cancelling card's play has `re` = the cancelled play and `tg` `{ k:'play', cid }`. An action whose card is cancelled as it was played never was:
  its `act` is void without a further event.
- **A No is an event** because much of a bot's waiting is for somebody to decline. It goes on the phrase the player presses. `Pass` in a combat carries none in the first version.
- **An undo names the play**, and a reader strikes its record of it. What a reader has *answered* in the meantime stands; it does not take back its own block.

## 7. Old and new, and what is thrown away
- `play: true` in the server's and the bridge's `joined` says that the field gets through. A sender may write it anyway; an older server drops it.
- A reader that gets a line without the field reads the line, as today. That stays for good: a card outside the flow, a card the helper was switched off for
  and an older client in the same room have no field.
- A reader that gets both believes the field, and uses the line only for what the field lacks. **If the two contradict each other in the name of the card or of the
  minion, the field is dropped and the difference is logged** (`play-mismatch`): that is a fault in a writer and must be seen, not smoothed over.
- The server and the bridge rebuild the field key by key with the functions the line's cards go through (`cleanId`, `cleanCard`) and the limits above. Unknown keys and an unusable
  `p` or `id` are dropped with the whole field; the line goes on. Seats outside the table are dropped from `tg`. Tried in the prototype with careless and hostile ones.
- Size: about 220 characters for a modifier with a target. The bar: at most 600 after cleaning, or the field is dropped.

## 8. In which order it is built
1. The relay carries it (part D): the server and the bridge from one table, `play: true`, the cleaning, and tests that hold both to the same fixtures.
2. `action`, `act`, `paid`, `undo`. This closes the bots' three records of one action.
3. `block` with its three kinds, `term`, `end`.
4. `modifier`, `reaction`, with `re`.
5. `master`, `event`, `use`.
6. `combat`, and then the strikes, if by then somebody needs them.

Each step ships with the client's suite holding one play of each kind against its line, and with the canary's examples doubled: the line, and the field beside it. The
bots read a step when it is on `main`; until then nothing changes for them.

## 9. Open between the halves
1. Does a bot want `act` again when only the stealth changes, or is the modifier's `st` enough?
2. `term`: the names above are ours, taken from what your lines ask. Yours may be better.
3. Votes: a cast is a line today (`NAME casts N votes for.`) and a counter. Is an event needed, or does the counter do?
4. What else a bot needs of the wire (your offer in section 6 of the plan). Please write it here.

## 10. Examples
*A person bleeds with a card, somebody blocks, a modifier answers, and it is taken back. Seat 1 is Viktor, seat 2 a bot.*
```
{t:'log', html:'<Theo Bell> plays <Govern the Unaligned> [DOM]. Target: Trainbot\'s pool.',
  play:{ id:'1-9-1', on:'1-9-2', p:'action', by:{cid:'c12',name:'Theo Bell'}, card:{cid:'c31',name:'Govern the Unaligned'}, at:['DOM'], tg:[{k:'seat',seat:2}] }}
{t:'log', html:'<Theo Bell> bleeds for 3. Target: Trainbot\'s pool.',
  play:{ id:'1-9-2', p:'act', kind:'bleed', by:{cid:'c12',name:'Theo Bell'}, tg:[{k:'seat',seat:2}], n:3, st:0 }}
{t:'log', html:'<Lisa Noble> attempts to block.',
  play:{ id:'2-9-1', on:'1-9-2', p:'block', kind:'try', by:{cid:'b4',name:'Lisa Noble'} }}
{t:'log', html:'<Theo Bell> plays <Cloak the Gathering> [obf].',
  play:{ id:'1-9-3', on:'1-9-2', p:'modifier', by:{cid:'c12',name:'Theo Bell'}, card:{name:'Cloak the Gathering'}, at:['obf'], st:1, cost:{b:0} }}
{t:'log', html:'Undo. (<Theo Bell> plays <Cloak the Gathering> [obf].)',
  play:{ id:'1-9-4', on:'1-9-2', p:'undo', re:'1-9-3' }}
{t:'say', i:0,
  play:{ id:'3-9-1', on:'1-9-2', p:'block', kind:'no' }}
```
*A bot's action at a minion, with a term before it, and the bill.*
```
{t:'log', html:'<Aabbt Kindred> plays <Seduction> [dom]: ...', play:{ id:'2-10-1', on:'2-10-3', p:'modifier', by:{...}, card:{name:'Seduction'}, at:['dom'], tg:[{k:'minion',seat:1,cid:'c12',name:'Theo Bell'}] }}
{t:'log', html:'<Seduction> — Viktor\'s <Theo Bell> cannot block this action.', play:{ id:'2-10-2', on:'2-10-3', re:'2-10-1', p:'term', kind:'noBlock', tg:[{k:'minion',seat:1,cid:'c12',name:'Theo Bell'}] }}
{t:'log', html:'<Aabbt Kindred> bleeds for 1. Target: Viktor\'s pool.', play:{ id:'2-10-3', p:'act', kind:'bleed', by:{...}, tg:[{k:'seat',seat:1}], n:1, st:0 }}
```
