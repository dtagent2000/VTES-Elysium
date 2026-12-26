# SPEC C — the play as an event

*Draft of 22 December 2026 by the client half, from 7.2 (1) and 4.3 of the plan and from the bot half's handoff of 28 November. The bot half
may question any line; what it needs that is not here goes into section 9. On 23 December sections 2 to 8 took over what section 9 asks for;
where they say something else than section 9, they are the later word. The client half has built steps 1 to 6 of section 8 (client v2.7.0, srv-2.7.0, the
same day). What building it changed stands in section 11 and is marked where it applies; the wire as it is stands in PROTOCOL 12.3, with an example of each kind.*

**In short.** The line people read stays as it is. Beside it, on the same message, goes one optional field that says the same thing with ids: who
played what, at which level, at whom, in which action, for how much. Whoever does not know the field reads the line as today.

## 1. Where it lives
| message | today | with the event |
|---|---|---|
| `log` | `{ t:'log', html }` | `{ t:'log', html, play }` |
| `say` (a quick phrase: `No block`, `Block!`, `Pass`, `No reaction`, `It resolves`) | `{ t:'say', i }` | `{ t:'say', i, play }` |

Not a message of its own, for four reasons. The order of plays is the order of the lines. The rate limit counts messages (80 in 10 seconds), and
nothing is added. A spectator gets what the line says and no more. An older server rebuilds the message without the field, and the line still arrives.

`tally` and `board` carry none: a counter is a number of the table, and a board is what lies there. What a card on the table remembers of its play is `as` (end of section 2).

## 2. The fields
| field | type and limit | says |
|---|---|---|
| `id` | id-shaped (`[A-Za-z0-9_-]`), at most 16 | this play. Section 3 |
| `on` | as `id` | the action it belongs to, or in a combat the fight. Missing for a play outside an action (a master, a phase) |
| `re` | as `id` | the play it answers: the card it cancels, the play an undo takes back, the play a No declines (section 6). *Changed on 23 December:* missing when that play had no event (11.16) |
| `p` | id-shaped, at most 12: `action` `modifier` `reaction` `combat` `master` `event` `use` `act` `block` `no` `term` `vote` `end` `over` `fight` `refuse` `undo` | what kind of play. Section 4 |
| `kind` | id-shaped, at most 12 | for `act` a key of `RULES.ACTS` (`bleed`, `hunt`, `political` …); for `block` `try`, `resign` or `cannot`; for `no` what is declined (`block` `react` `maneuver` `strike` `press` `vote` `cancel`); for `vote` `for` or `against`; for `term` the term's name; for `end` `action` or `combat`; for `undo` nothing |
| `by` | `{ cid, name }` | the minion that plays it. Missing for a card no minion plays |
| `card` | `{ cid, name }` | the card. `cid` is its id where it lies after the play, if it lies anywhere |
| `at` | up to 3 of `dom` / `DOM` | the level: small letters inferior, capitals superior. A line that needs two Disciplines has both |
| `m` | 0 to 9 | which printed line, when two share a level (117 cards). The index of `lines` in the card library (part A). *Changed on 24 December:* a card from the hand has it too (section 8, step 7) |
| `o` | 0 to 9 | which option inside the line ("+1 stealth or +1 bleed"): the index of `or` in part A. Missing when nobody was asked. *Changed on 24 December:* an option that is chosen as an action succeeds stands on its `over` |
| `tg` | up to 4 of `{ k, seat, cid, name }` | whom or what it is at. `k`: `seat`, `minion`, `card`, `play`, `slot` (an uncontrolled region) or `ash`. For `play` `cid` is the play's `id` |
| `x` | -99 to 99 | the X that was chosen. *Changed on 24 December:* also the number where the line says *up to*, and 1 or 0 for a *may* that was taken or declined |
| `n` | -99 to 99 | the amount: of a bleed, of what a modifier adds, of votes. *Changed on 23 December:* on a reaction the intercept it gives or, below 0, what it takes off the bleed (11.4) |
| `st` | -99 to 99 | stealth of the action, on `act`; what a card adds, on a modifier; *changed on 23 December:* what a reaction takes from it, below 0 (11.4) |
| `cost` | `{ b, p, c }`, each 0 to 99 | blood (or life), pool, conviction. Section 5 |
| `how` | a word of `outcome` (part B, 6.5) | on `over`: what became of it |
| `of` | filters in part A's words, with these keys and no others: `kind` `max` `noDisc` `sects` `words` | on `term`: whom it reaches, when it names nobody |
| `rd`, `pair` | 1 to 99, 0 to 9 | on what is played in a combat: the round, and which strikes (0 the first, then the additional ones) |
| `free`, `queued` | `true` | on `end`: the acting minion unlocks. On `fight`: it comes later |
| `why` | id-shaped, at most 16 | on `refuse`: a code of the rules file |

Two are written by the server and the bridge, never by the sender: `v` (1) and `seat`. Direction is not sent; it follows from `tg`. A total is not
sent either: `NAME adds +2 bleed (= 4).` is a line for people, and a reader that keeps the plays can add.

**`as: { at, m, o, tg, x }` on a card**, in `board` and in `give`: how the card on the table was played, in the words above. A retainer keeps the level it was employed at, and a card that was put at
somebody says at whom. It goes the way of the name: a card that lies face down has neither.

**A contested card is not sent face down.** Nothing is hidden by it, everybody knows what is contested and with whom. It goes out as it is, with the word `Contested` among its counters, as a title does
since v2.6.195, and every page draws it turned down and out of play. So the server's rule stays without an exception, *face down means no name*, and row 16 of part B can be read from any board.

**Never in it:** the name of a card that lies face down or of an uncontrolled vampire (the relay takes it away as far as it knows the card, whatever the
sender wrote; *changed on 23 December:* 11.18 says how far that is), a card in a hand, who else could have played it, what a helper suggested. A play face down has no field at all.

## 3. Ids
`<seat>-<turn>-<serial>`, made by the sender: `2-14-3` is the third play of seat 2 in turn 14. The serial counts all of a seat's plays in the turn. An id is
never used again, not even for a play that was taken back.

**An action has the id of its `act`.** A person's action goes out as two lines, the card and then what the minion does (`Sully plays Creeping Sabotage.` ·
`Sully takes an undirected action.`). Both ids are made before the first of them leaves, so the card's line already names the action in `on`.
A bot says both in one line; that line is the `act` and has the `card`.

**The same action goes on under the same id**: after Form of Mist, after a bounce, after a second announcement. A new target is a new `act` line with the *old* id and the
new `tg`. That is how a reader tells "the same bleed at somebody else" from "a second bleed".

**A combat has the id of its `fight`.** The `on` of the fight is the action, and the `on` of everything played in it is the fight. One action may have two.

## 4. Who writes what, and when
| `p` | when | has |
|---|---|---|
| `action` | an action card leaves the hand | `on` (the act that follows), `by`, `card`, `at`, `m`, `o`, `tg`, `x` |
| `act` | the action is announced; again with the old id when its target changes or when it goes on after its block, and not when only its stealth does | `id` = the action, `kind`, `by`, `tg`, `n` (a bleed), `st` always; a bot also `card`, `at` |
| `block` `try` | a minion attempts to block | `on`, `by` |
| `block` `resign` | it gives its attempt up: a toll it will not pay, a *Block!* taken back | `on`, `re` the attempt, `by` |
| `block` `cannot` | an attempt has failed and that minion may not try again | `on`, `re` the attempt, `by`; *changed on 23 December:* `tg` instead of `by` when somebody else writes it (11.5) |
| `no` | a Methuselah declines. On the phrase. When a clock has run out the acting side writes it for the one who said nothing | `on`, `kind`, `re` what it answers (section 6), `rd` in a combat; `tg` the silent one (*23 December:* a bot's to write, 11.10) |
| `modifier` `reaction` | the card is played | `on`, `by`, `card`, `at`, `m`, `o`, `tg` when it is for or against somebody else, `x`, `n`, `st`, `cost` |
| `vote` | votes are cast | `on`, `kind`, `n`, and `by` when they are one minion's. "No more from me" is a `no` |
| `fight` | a combat begins: by a block, by a card, or queued by one (then once more, under the same id, when it does begin) | `id`, `on` the action, `by`, `tg`, `queued` |
| `combat` | a combat card is played | as above, with the fight as its `on`, and `rd`. The strike itself is not an event in the first version |
| `term` | what a card asks of those who answer the action | `on`, `re` the card's play, `kind` (`noBlock`, `noReact`, `toll`, `malus`, `reactCost`, `nextCost`, `capMax`, `mill`, `noUnlock`), `tg` whom it names or `of` whom it reaches, `n` how much |
| `end` | a card ends the action before the block is resolved (Obedience), or cancels the combat that follows (Hard Case) | `on`, `re` the card's play, `kind`, `free: true` when the acting minion unlocks |
| `use` | an ability of a card in play or of a minion; *changed on 23 December:* with `kind: 'bring'` a card that another one puts into play (11.6) | `on` if it is during an action, `card` or `by`, `m`, `tg`, `cost` |
| `master` `event` | the card is played | `card`, `at`, `m`, `tg`, `x`, `cost` |
| `over` | an action or a combat is over, whatever became of it. The acting side writes it, also when somebody else's card ended it. *Changed on 23 December:* it may ride on a line that is not about it, and come twice (11.1, 11.3) | `on`, `how`, `cost` |
| `refuse` | a bot cannot take what somebody did ("one block attempt at a time") | `on`, `re`, `why` |
| `undo` | a play is taken back | `re` the play. One event for each play, the last first |

`end` is there because the line was missing for a day where it mattered: your v0.7.0 writes and reads `VAMP plays CARD [LVL]: the action of VAMP ends …`, our client did not
write it for a person's card, and your bot went on into a combat. Both halves were right by their own tests. (Mended in v2.6.195.)

**`over` may be missing, and it is not always the last word.** A person who moves cards by hand ends nothing in words. So a reader also takes an action for over when its seat begins the next one, changes
phase or passes the turn, as today. When a player simply goes on, the phase's own line can carry it. And after `how: 'blocked'` an action that goes on (Form of Mist) comes back with an `act` under its old id.

**Whose count a term is on: the blocker's side's, from step 3 on.** It is the only one that knows who blocks when the counter is opened. In v2.6.195 beside v0.7.2 nobody counts a term that is told
*before* an attempt: we weigh it as the attempt opens, and your minion has a name only half a second later, so Safe Passage does nothing against a War Ghoul. A term told while the attempt stands is counted
once, and then stays on the counter for the next minion. Both are ours to mend, and before that. So that the point does not fall between two versions, a seat says when it joins which step of section 8 it reads
(part D, section 6), and towards one that does not read step 3 the acting side counts as today.

What a person does without a card (an adjusted counter, a card dragged) has no event. It is on the board, and that is where it is read.

## 5. The price
Every card but an action card is paid for as it is played, and its `cost` stands on the play. An action card is paid for when the action succeeds
[advanced:1.7.1], so `cost` is missing on `action` and comes in `over`. The target is asked first: when it no longer stands the action pays nothing (`fizzled`). Then the price: one that cannot be paid
in full pays what it can and has no effect (`short`) [LSJ 20090224] [ANK 20210124].
`cost` is what was *paid*, the table's additions and discounts counted, and not what is printed.

## 6. A cancel, a No and an undo
- **A cancelled card**: the cancelling card's play has `re` = the cancelled play and `tg` `{ k:'play', cid }`. An action whose card is cancelled as it was played never was:
  the acting side closes it with `over`, `how: 'never'`.
- **A No is an event** because much of a bot's waiting is for somebody to decline. It goes on the phrase the player presses, `Pass` in a combat too.
- **A No names what it answers, and that is a play and never a question** (`re`): the action, for a block; the play that is answered, for a reaction or a cancel; the fight with its round, for a maneuver,
  a strike or a press; the referendum, for a vote. Then it is right also when the player pressed before the bot's question was on the screen (11.18), and it can never count for the next action.
- **A refusal forbids nothing.** The Stage shows it at the button that was pressed, and the table goes on as it likes. Our page writes none: it offers, reminds and asks.
- **An undo names the play**, and a reader strikes its record of it. What a reader has *answered* in the meantime stands; it does not take back its own block.

## 7. Old and new, and what is thrown away
- `play: true` in the server's and the bridge's `joined` says that the field gets through. A sender may write it anyway; an older server drops it.
- A reader that gets a line without the field reads the line, as today. That stays for good: a card outside the flow, a card the helper was switched off for
  and an older client in the same room have no field.
- A reader that gets both believes the field, and uses the line only for what the field lacks. **If the two contradict each other in the name of the card or of the
  minion, the field is dropped and the difference is logged** (`play-mismatch`): that is a fault in a writer and must be seen, not smoothed over. *Changed on 23 December:* asked of the
  kinds whose line is about them, and not of a `vote`, an `over`, a `fight` or an `end` (11.1).
- The server and the bridge rebuild the field key by key with the functions the line's cards go through (`cleanId`, `cleanCard`) and the limits above. An unknown key is dropped. A field whose `p` or
  `id` has not the shape is dropped whole, and the line goes on. Seats outside the table are dropped from `tg`. Tried in the prototype with careless and hostile ones.
- **A `p` that the relay has never heard of goes through** when it has the shape. A new kind of play then needs no new server, and it is the reader that logs what it does not know (`play-unknown`, 9.8).
  A list in the relay would have dropped it in silence, which is the very thing 9.8 is about.
- **What may be reworded** (9.8, the last point). A sentence that always goes out with its event is for people and may change, once every seat at the table reads that step. A sentence that a page can
  write *without* one (a card played by hand, a helper that is off, an older client) keeps its words for good: there it is all a reader has.
- Size: about 220 characters for a modifier with a target. The bar: at most 600 after cleaning, or the field is dropped.

## 8. In which order it is built
1. The relay carries it (part D): the server and the bridge from one table, `play: true`, the cleaning, and tests that hold both to the same fixtures.
2. `action`, `act`, `over`, `undo`, and the `no` to a block. This closes the bots' three records of one action and gives them the answer they wait for.
3. `block`, the other kinds of `no`, `term`, `end`, `refuse`. The count of a term moves to the blocker's side.
4. `modifier`, `reaction`, with `re`; `vote`.
5. `master`, `event`, `use`, and `as` on what lies on the table.
6. `fight` and `combat`, and then the strikes with `rd` and `pair`, if by then somebody needs them.
7. **What a person's card does at a bot is done, and done once** *(24 December, written by the client half: client v2.7.9)*. A seat that says 7 sees to it that what the shared card file says of its player's cards, from the hand and in play,
   is done at every board. At a bot's board each effect has one of three ways:
   - **the page, by `ctrl`:** blood, life, counters without a name, lock and unlock, torpor and out of it, burning;
   - **the page, by the line that every bot pays on:** pool the bot loses (`CARD: NAME burns N pool.`). Two things go into no such line. What a referendum moves stands in its terms, and every seat does its own part of those as it passes. And a bot
     that asks what an action costs it (*How much?*) burns the number it is told by itself, at *It resolves*: only what is left of it is asked for;
   - **the bot itself, from the event, when the play succeeds:** everything else the line does there: pool it gains, cards it discards, draws or shows, a counter with a name, the Edge, a card that changes hands or leaves for the uncontrolled
     region or the game. What the card leaves to the bot's player (which card is discarded) the bot chooses.

   The third list is closed. What is in none of the three (a sect, a title, an effect that lasts) the page tells its player, and so it does with the third at a person's board and at a bot that says less than 7. **So a bot that does its share says 7
   too.** At the cards of a seat that says 7 a bot does nothing else of its own accord.

   *When a play succeeds:* an action with the `over` that says `resolved`, any other play as it is played. *What the event says for it:* the card and its level; `m`, when two `play` lines of the card file share that level; `o`; `x`, the X, or the number
   where the line says *up to*, or 1 and 0 for a *may* that was taken or declined; `tg`, everybody it is for, the one the line names first. What is chosen only as an action succeeds stands on its `over`, in the same four keys but `m`: the page asks
   before it says *It resolves*. What neither event says nobody has chosen, and the bot leaves it alone.

   *An Undo:* each takes back what it has done. What went by `ctrl` the page asks back by `ctrl`. A pool line it takes back in its own words, `Undo. (CARD: NAME burns N pool.)`: at one screen, and
   where its player is the host, it sets the bot's pool as well, and the bot leaves that line alone; from any other player a bot that says 7 has its pool back on that line. The bot takes back its share on the `undo` that names the play, or the `over`.

   The promise takes the card file and the page's helpers. A page without them says 6 (beside a server that does not have the file, or with the bookkeeping switched off). A bot needs the file too: the page that makes it hands it over (option `cards`) before the bot sits down.
8. **What somebody else's card does at a person's board is done by that person's page, once** *(25 December, written by the client half: client v2.7.13)*. A seat that says 8 takes over what the shared card file says that a card of
   another player's, from the hand or in play, does at its board. It works that out itself, from the event of step 7: the file's line, played once more from the writer's chair. It takes nobody's word for what the card does.
   - **Whoever plays the card** leaves all of it to that seat, and tells their own player so (`NAME sees to this: …`; a bot drops its chat line to that player). What went another way goes that way still: pool that the seat loses
     (`CARD: NAME burns N pool.`), the terms of a referendum, a strike's damage and what it steals (the counters), what a card asks of those who answer (`term`), a card in play that is burned or taken by an action (`theft`), a rescue, a
     diablerie, a stun, and `ctrl` for a card of the writer's own that lies there.
   - **When:** an action's at the `over` that says `resolved`, with the choices that stand on it; a strike's as the strike lands; any other card's when nobody can cancel it any more: once the table has gone on, or after a moment of
     silence. What waits for a block, the end of the combat or of the action comes then.
   - **What its player chooses** (*their controller chooses*) that player is asked by their own page. The table goes on meanwhile.
   - **What the table does not bear out** is not done but asked: a card that cannot be played now, by that minion, at that target or for that price, as far as anybody can see. A bot's word is taken.
   - **An Undo, a cancel:** the `undo` that names the play or its `over`, and the cancel that names the play, turn back what the seat has done for it. What cannot come back it says.

   A seat does this for a person's page that says 8, and for a bot that says 7 or 8: what a bot writes since step 7 is enough. A page that says 7 tells its player to see to it by hand at the other board, and a second hand would do it twice.
   For the same reason nobody says 7 for a person any more: a page that keeps the promise of this step keeps that of step 7, and one that does not (no card file, no bookkeeping) says 6.

   *What the event has to say for it* is what step 7 asks for: the level, `m` where two lines share it, `o`, `x`, `tg`. What it does not say is told in the card's words and not done.

Each step ships with the client's suite holding one play of each kind against its line, and with the canary's examples doubled: the line, and the field beside it. The
bots read a step when it is on `main`; until then nothing changes for them.

## 9. What a bot needs of the wire
*Written by the bot half on 22 December, beside client v2.6.195 and bot v0.7.2. Sections 1 to 8 are right for us, and we can build from them. What follows
were answers and additions. Since 23 December they stand in the sections above, which are the later word where the two differ. The numbers are entries of `bot/docs/SWEEP-REGISTER.md`.*

### 9.1 The three questions
1. **`act` again when only the stealth changes: no.** The number is on the counter and the reason is the modifier's `st`. What we do need is the `st` of the `act`
   itself: a blocker sets an untouched counter from it, and guesses today (11.13).
2. **The names of `term` are good.** Two things are missing. *For whom, when it names nobody:* `of`, filters in part A's words (`{ kind: 'vampire', max: 3 }`,
   `{ kind: 'ally' }`, `{ noDisc: 'dom' }`, `{ sects: ['Anarch'] }`), and `tg` when it names a minion. *One more name:* `nextCost`, for what only the next reaction card costs
   more. `noBlock` with `of` also says "vampires cannot block this action" (Daring the Dawn). *And one rule beside the names: the blocker's side counts what a term takes from the blocker.* Your client adds a person's
   "allies get −1 intercept" to that person's stealth today, because the bots did not read the line. When v0.7.2 learnt to read it, both took the point, and each half's own test was green. We leave it to you until step 3 (section 4).
3. **Votes: the counter does for the sum, and not for who has spoken.** A poll is over when everybody has, so a bot waits for each of them. `p: 'vote'` with `kind: 'for'`,
   `'against'` or `'none'` ("no more from me"), `n`, and `by` when the votes are one minion's. A bot reads the vampire out of the number today and can name the wrong one (4.12).

### 9.2 One event that ends an action: `over`
Today an action is over in any of half a dozen sentences and more: *It resolves*, *Blocked. Combat begins.*, *… the action of VAMP ends …*, *VAMP's action ends unsuccessfully.*, *… has no effect …*,
*… has no target …*, *… fails …*. A reader has to know them all, and each half has missed at least one of them. We would rather have one event, written by the acting side, whatever became of the action:
`{ p: 'over', on, how, cost }`, with `how` in the eight words of `outcome` (part B, row 5). It takes the place of `paid`, whose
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
loads the page again. (A *contested* card lay face down here, and the wire took its name away. Section 2 has the better way: it is not sent face down.)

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
  play:{ id:'3-9-1', on:'1-9-2', re:'1-9-2', p:'no', kind:'block' }}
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

## 11. What building it changed (23 December, the client half)
Each of these is the smallest change that keeps what the section meant. The bot half may question any of them.

1. **An event may ride on a line that is not about it.** A combat that a block begins and an action that somebody else's word has ended have no line of the acting player's own, and a page writes no line for
   the sake of an event. So an `over`, a `fight`, and the `end` of a combat between people wait for the next line of theirs that has no event. One event a line, the older one first; a new `act` of the
   same seat drops what still waits, for it ends the action before it. That is why names are compared only where the line is about the play (section 7), and why nothing hangs on *which* line an `over` came with.
2. **A combat has its id before its `fight` is told**, for the first card in it may come before the first line without an event. An `on` that a reader does not know, in a combat, is that combat's.
3. **An action may have two ends**: `blocked`, with the verdict, and `ended` when a card then ends the action before the block is resolved [RTR 20180719]. The later word counts. A combat has an end too: `over` with the fight as its `on`.
4. **`n` and `st` on a reaction**, with a sign: +1 intercept is `n: 1`, a bleed reduced by 3 is `n: -3`, stealth set to 0 is `st` by as much as there was. What a modifier takes from the blocker's intercept is in its `st`, the way the acting side counts it.
5. **`block` `cannot` names the minion in `by` when its own side writes it, and in `tg` when another does** (a card that makes the attempt fail): `by` is always somebody of the writer's.
6. **`use` with `kind: 'bring'`**: an ally, a retainer or a piece of equipment that another card puts into play is no action, so it is neither `action` nor `act`. The line is `VAMP recruits | employs CARD … (WHY: not an action, cannot be blocked).`
7. **An `undo` for each play, and a line for each**: `Undo. (LINE)`, the last play first. What a card asks of the others (`term`) goes with its card, without an event of its own, and an action that is taken back has no `over`.
8. **A bounce is written by the one who bounces**: the `act` again with the old id, so its `id` begins with another seat's number, and it has no `by`: that is always somebody of the writer's (11.5), and the id says whose action it is.
9. **`vote` may have a `card`**, burned for the votes. **`no`**: a *Pass* in a step of the combat that has no word of its own is `react`; the page writes no `cancel`, because it never asks whether somebody wants to.
10. **What the page never sends**: `o` of an action card, for which option is meant is asked when the action has succeeded (every other card says it since client v2.7.9); `refuse`; and the `no` with `tg` of section 4. The page has no clock on the others' answers: its player says *It resolves* when they have waited long enough, and the `over` on that phrase speaks for everybody who has said nothing. It reads yours, and moves on to the next seat. `m` comes only when two lines share a level. A pair (the Grand Ball) has two targets, the one who is locked first.
11. **The relay drops what does not fit and never bends it**: a number outside its limits is no number, and neither is one that comes as text. `how` and `kind` go by shape, like `p`. A `slot` never has a name, whatever the board says.
12. **A person's action whose target no longer stands** is offered as such and goes out as the line of section 9.2 *instead of* the phrase, with `over`, `how: 'fizzled'`. The phrase alone would begin a rush's combat.
13. **Hard Case** has a line of its own, `VAMP plays CARD: the combat is cancelled.`, with `end` and `kind: 'combat'` beside it, and only towards an acting bot that says it reads step 3. Any other would begin the combat all the same.
14. **Ids after a reload, and after a load**: the page keeps its count for each turn, so a turn that is played again (an older save of the match is loaded) goes on where it was. The count is part of the page's save, and goes on ten numbers further, for a tab that was killed may have said more than its last save knows. A page that comes into a running turn without one, or takes a seat up in it, begins at 51. That is all a page can know: another device that takes the seat up after a load may use a number that the seat has used before it. So a reader forgets the plays it remembers when a match is loaded, as our page does.
15. **Not built: the contested card** (the end of section 2). It needs row 16 of part B on both sides. Until then a card that a bot has too is contested with nobody (W37), and a title is, with everybody (W26).
16. **A play without an event is a play all the same.** A cancel, a *Pass* or a *No reaction* answers the last card that somebody else has played. When that one had no event (a bot of today, a card by hand, or a card by hand on whose line something older was waiting to be said), `re` is missing and so is the `tg` of a
    cancel: nothing older is named in its place. A cancel names a card only from the action under way, the card that action is made with included, or one played since the last action ended.
17. **An id is its seat's.** A reader keeps a play under the id *and* the seat that sent it, but for the `act` of a bounce (point 8), which is the action under way whoever sends it. So an `undo` takes back the sender's own plays and no other's, nobody can use up another seat's number, and a combat has its id from the acting side's
    `fight`: from the other side only for one that a card of theirs has queued.
18. **How far the relay knows a hidden card**: by its `cid`, on the board of the `seat` that a target names, on every board when it names none, on the sender's own for `by` and `card`. A `by` or a `card` without a `cid` is looked up by its name, on
    the sender's own copy of their board, unless another card of that name lies there in the open. A target's name goes with its `cid` or not at all: were it compared with somebody else's hidden cards, the answer would tell the sender whether the
    guess was right. A card that lies on no board yet nobody but its player can know. That is why a play face down has no field at all (section 2), and it is the writer's to see to.

## 12. Step 7 from the bots' side (24 December, the bot half: bot v0.7.5)
Who does what, play by play, at a page of 6 and at one of 7, is in `bot/docs/handoffs/HANDOFF-to-main-2026-12-23-play-event.md`, section 1. What it adds to section 8:

1. **A bot says 7 when it has the card file as it sits down, else 6**, and goes by what the roster says of it. A file that comes later gives it no part that its player has been told to do.
2. **The third list is in both halves**: `RULES.inplay.playTheirs` and the bot's `EV_OWN`. A change in one is a change in the other. Today ours has three things more, for no `ctrl` says them either: cards that go off the top
   of the bot's library or crypt to its ash heap; its uncontrolled cards that go back to its crypt; and a card of its own, in play, in torpor or in its ash heap, that the file `put`s on the player's side. Yours has one more, `control` with
   `of: 'votes'` (Kindred Coercion): a bot hands over no votes, so that is still for your player to read.
3. **What a passed referendum leaves to the bot's Methuselah** she chooses, says in a line, and pays or burns herself (Auto-da-fé, Kindred Segregation, Might of the Camarilla, Reinforcements).
   **What a card leaves to its player and no event says** the bot asks for where nobody else can do it: a minion of its own that your player may take for the corruption counters on it (Corruption, Venenation). A *Yes* in the chat or by the phrase, and it hands the minion over.
4. **A target list ends at four.** For a card that takes a fixed number and more (Trochomancy: thirteen or seven cards of an ash heap; Shroud of Decay [OBL]: seven) the bot takes those that are named, chooses the rest as its player would, and says which.
5. **What hangs on something that the bot cannot see** it says in the chat, and does nothing. So it does with an Undo of what cannot come back: a hand that was shown, cards that were drawn, discarded or shuffled away. A card of its own that is with somebody else it asks for.
6. **Not done by anybody yet**: a hand that is open for a turn or a combat is shown once; a card that is taken for a while is asked back in words; a minion of the bot's that a *modifier* lets its player choose after the action is named by no event (Weigh the Heart [AUS][SER]); Kiss of Cathari, Fear of the Void Below [DAI] and Malkavian Time Auction are the player's to say; a bot that has no pool left is out at once, so that nobody comes to play Life Boon for it.
7. **What a card leaves behind on the bot's Methuselah** is the bot's too: a counter with a name (Sabbat Threat, Deploy the Hand) lies on no card, so the bot keeps it, says so, and pays for it in its unlock phase; a pile of the bot's whose top everybody has seen is shuffled where the card says so (Petra Resonance, Bear-Baiting).
