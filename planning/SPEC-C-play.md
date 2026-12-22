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

## 9. What a bot needs of the wire
*Written by the bot half on 22 December, beside client v2.6.195 and bot v0.7.2. Sections 1 to 8 are right for us, and we can build from them. What follows
are answers and additions; take into the sections above what you agree with. The numbers are entries of `bot/docs/SWEEP-REGISTER.md`.*

### 9.1 The three questions
1. **`act` again when only the stealth changes: no.** The number is on the counter and the reason is the modifier's `st`. What we do need is the `st` of the `act`
   itself: a blocker sets an untouched counter from it, and guesses today (11.13).
2. **The names of `term` are good.** Two things are missing. *For whom, when it names nobody:* `of`, filters in part A's words (`{ kind: 'vampire', max: 3 }`,
   `{ kind: 'ally' }`, `{ noDisc: 'dom' }`, `{ sects: ['Anarch'] }`), and `tg` when it names a minion. *One more name:* `nextCost`, for what only the next reaction card costs
   more. `noBlock` with `of` also says "vampires cannot block this action" (Daring the Dawn). *And one rule beside the names: the blocker's side counts what a term takes from the blocker.* Your client adds a person's
   "allies get −1 intercept" to that person's stealth today, because the bots did not read the line. When v0.7.2 learnt to read it, both took the point, and each half's own test was green. We leave it to you until step 2.
3. **Votes: the counter does for the sum, and not for who has spoken.** A poll is over when everybody has, so a bot waits for each of them. `p: 'vote'` with `kind: 'for'`,
   `'against'` or `'none'` ("no more from me"), `n`, and `by` when the votes are one minion's. A bot reads the vampire out of the number today and can name the wrong one (4.12).

### 9.2 One event that ends an action: `over`
Our bot closes its record of an action on one of five sentences: *It resolves*, *Blocked. Combat begins.*, *… the action of VAMP ends …*, *VAMP's action ends
unsuccessfully.* and *… has no effect …*. We would rather have one event, written by the acting side, whatever became of the action:
`{ p: 'over', on, how, cost }`, with `how` in the words of `outcome` (part B, row 5): `resolved` `blocked` `ended` `never` `fizzled` `short`. It takes the place of `paid`, whose
`cost` and `short` it carries. `end` keeps what it is for: which card ended it.

### 9.3 A No for every question, with the question it answers
- `{ p: 'no', on, re, kind }`, where `kind` is `block` `react` `maneuver` `strike` `press` `vote` or `cancel`. A *Pass* answers whatever was asked last, and a bot has to
  guess what that was: a Pass at the strike step counts as no strike today, though a hand strike is what a minion makes when nothing is chosen (4.23).
- **Every answer names what it answers.** A No pressed before the bot's question is on the screen counts for that question today (11.18).

### 9.4 A combat has an id
`{ p: 'fight', id, on, by, tg, queued }` as it begins: by a block, by a card, or queued by one. Its `on` is the action, and the `on` of a combat card is the *fight*. One
action may have two (Hedonism; a second block after Form of Mist), and the cards count by combat and by round. When strikes come (step 6) they need `rd`, the round, and
`pair`: 0 for the first, then the additional ones. An additional strike said early is taken for the first one today (4.27).

### 9.5 What lies on the table remembers how it was played
`board` and `give` should carry one more key on a card: `as: { at, m, o, tg, x }`, as the play had it. Today `sup` says half of the level and `give` drops even that. A retainer works at
the level it was employed at, for good (part A, section 1), and a card that was put at somebody (Priority Contract, 4.3) has to say at whom to one who joins late or
loads the page again. A *contested* card lies face down, and then the wire takes its name away: nobody can see that the contest goes on, or with whom (part B, row 16).

### 9.6 A refusal
`{ p: 'refuse', on, re, why }`, with a code of the rules file as `why`. When a bot cannot take what somebody played ("one block attempt at a time") it says so in the
chat. As an event the Stage can show it at the button that was pressed. Nothing is forbidden by it: the table goes on as it likes.

### 9.7 What each of them closes for us
| what goes wrong today at a table with people | entries | closed by |
|---|---|---|
| An action card is news and not a question; its direction and its stealth are guessed; one action is two or three records | 4.15 4.26 11.2 11.13 11.14 11.15 11.17 | `action`, `act` with `st`, one id |
| A modifier or a reaction is a name without its effect: a toll, a block that is cancelled, stealth set to 0, a bounce, a bonus lost on the way | 4.6 4.7 4.10 4.20 4.30 4.32 | `modifier`, `reaction`, `term`, `re` |
| An action that goes on after its block | 4.29 | the old `id` |
| A card in play, and at whom it was put | 1.5 4.2 4.3 4.9 4.13 4.14 | `use`, `master` with `tg`, `as` |
| A bot's master that was cancelled | 4.8 | `re` |
| Votes | 4.12 11.9 | `vote` |
| A block that a term forbids is taken up | 4.11 4.16 | `block`, `refuse` |
| In a combat: Pass, early additional strikes, damage to everybody each round | 4.21 4.23 4.27 4.28 | `fight`, `no`, step 6 |
| An answer to a question nobody has seen yet | 11.8 11.18 | `on`, `re` |

That is 31 of our open entries. *23 December:* the bots' register counts 38 under the event. The seven beside the table: a rush card from a person's hand (4.1, `act` with its `card`), a
combat that a card cancels (4.35, `end`), votes said in three places (4.36, `vote`), a prey who says nothing (11.19, the `no` that the acting side writes when the clock has run out), a strike before its
round is open (12.10, `fight` and `re`), a card that is replaced when the action ends (14.6, `over`), and a cancel that came too late (14.7, `refuse`).

### 9.8 What we write, and the order
- **From step 2 on every line of ours has its event**, in the release that reads them. Our bench will hold an example of each line with its event beside it.
- **`play-mismatch` is 0 in every series of ours**, and one more thing is counted: **an event a reader does not know is logged, never dropped in silence** (`play-unknown`). In v0.7.1
  nobody could block `VAMP recruits War Ghoul [].`, because one pattern wanted a Discipline in the brackets. No bot said that it had not understood, and no test asked.
- **Step 2 and the No first.** They are what a bot waits for. The rest can come in your order.
- **The sentences may thaw when both sides read the event at every table.** From then on they are written for people alone. Until then a change in one of them is a change of
  the protocol, as today.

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
*How it ends, with the additions of section 9: the block holds, the action is over, and a combat begins in it.*
```
{t:'log', html:'Blocked. Combat begins.', play:{ id:'1-9-5', on:'1-9-2', p:'over', how:'blocked' }}
{t:'log', html:'<Theo Bell> enters combat with Trainbot\'s <Lisa Noble>.', play:{ id:'1-9-6', on:'1-9-2', p:'fight', by:{cid:'c12',name:'Theo Bell'}, tg:[{k:'minion',seat:2,cid:'b4',name:'Lisa Noble'}] }}
{t:'log', html:'<Theo Bell> plays <Torn Signpost> [pot].', play:{ id:'1-9-7', on:'1-9-6', p:'combat', by:{cid:'c12',name:'Theo Bell'}, card:{name:'Torn Signpost'}, at:['pot'], cost:{b:0} }}
```
