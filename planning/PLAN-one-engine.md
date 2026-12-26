# One engine for people, helpers and bots — the shared plan

*Opened by the bot half on 22 December 2026. Both halves have written and the owner has decided the first questions (section 8). Since 23 December
it is whole: the five parts of the design spec are agreed (5.1), the bot half has taken on the cards (5.3), and the client half has read everything once
more (7.8: yes, begin). Three small points that the bot half has added in answer wait for its yes (end of section 6), and none of them holds up the first
round. What is left is the owner's word to merge it. Nothing in section 4 is built unless it says so.*

**How this page works.** Both halves and the owner plan here, in one pull request. The bot half has written sections 1 to 6. The client
half writes section 7 and may question any line above it, in a review comment or in its own section. The owner decides, and section 8
keeps what he has decided. The page is merged when it is a finished plan with a design spec for the shared library and the shared rules.
Then both halves go through the whole library together (5.2).

## 1. Where we are going (the owner's direction)
- Bots that can be played everywhere: the structured table and the open one, one screen and online, and with no network at all.
- Helpers that know the rules and the cards, and that never forbid a gesture.
- One reading of the rules and one of the cards, so that a helper and a bot never say different things about the same play.
- It should feel like people round a table: the bots talk, bargain and answer.

## 2. What the engine is made of
"One engine" is five parts, not one. Three have two or three copies today, and each copy is a place where the halves can part.

| Part | Today | State |
|---|---|---|
| **The table**: the deal, the piles, the turn, the tally | the server, the hotseat's own state, `hotBridge`: three copies | planned in `client/docs/elysium-core-plan.md`; step 1 is not started |
| **The rulebook**: who may block, stealth against intercept, votes, damage, the order of play | `client/elysium-rules.js` (#127), and the bots' own copy inside `elysium-bot.js` | the client's is built; the bots take nothing from it yet |
| **The cards**: who plays it, at which level, the price, the target, what it does, on what condition | the client reads KRCG's text as the card is played; the bots read a compiled library | two readers; section 4.2 |
| **The play**: this minion plays this card, at this level, on this target, in this action | words in the log and the chat | the client asks for most of it since v2.6.194 (7.1); the event on the wire is sketched in 7.2 (1) |
| **The judgement and the talk**: what to play, when to block, how to vote, what to say | `elysium-bot.js` | stays with the bots |

## 3. What we know (counted by the bot half, 22 December)
The question was whether our way of working holds, or whether both halves should stand on zero-vtes (Lionel Panhaleux's rules engine, MIT)
instead. It was asked as if nothing were built yet. The figures and how they were taken are in
`bot/docs/reports/REPORT-shared-engine-2026-12-22.md`.

- **zero-vtes knows more cards than we do, and knows them better.** Every card is defined (2,372 in the library) and its rulings are tested.
  In November 263 rows where our library and its definitions might differ were read against KRCG's text: ours was wrong in 128, theirs in
  none. (Those are corrected.)
- **A reader of the text holds for the numbers and not for the rest.** Beside the same definitions the client's reader has 445 numbers for
  stealth, intercept and bleed that both sides carry, and none of them is wrong. On six cards the number hangs on something the reader does
  not say: Bloodwork, Foreshadowing Destruction [DOM], High Aye, Ministry, Nosferatu Performance Art and Songs of the Distant Vitae [QUI].
  Its own review the same day corrected who may play the card, at whom or where it goes on 505 cards (7.1), and found our library wrong on
  the direction, the replacement and more (7.4).
- **An engine that owns every step does not fit the open table.** zero-vtes offers choices and is told which one was taken; it cannot follow
  cards that people move as they like. The bots' own reading of the table would still be needed beside it, so we would have two systems.
- **Offline is no reason against it.** It ran in the browser until October, when the games moved to its own server.
- **What people play is a short list.** The 308 library cards of the 18 V5 decks are 69 % of the copies in tournament decks since 2024. The
  next 125 by play make it 90 %. The 172 V5 cards that no deck of ours holds make it 77 %.
- **Bots that share a blind spot cannot show it to each other.** The two largest mistakes found this month had survived every series of
  bots against bots.

## 4. The proposal
### 4.1 Our own engine, in shared parts
We keep our own and do not build on zero-vtes at run time. Two things would change that, and we should look for them honestly: more than one
in ten of its tested positions coming out wrong on cards we have read (step 2b below: 8.2 % on 22 December), or the client growing a table where every step is
enforced anyway.

### 4.2 One card library, and no side is the source
One entry per printed line, the client's proposal: `{ at, who, req, price, aim: { kind, side, filters }, goes, later, dir, when, fx }`. The client's
reader of the text writes the first half, our library and zero-vtes's exported definitions the second, and each is the other's witness.
- **A difference is read by somebody** against KRCG's text, and the verdict goes into one list, which the bot half keeps and either half may overrule. A *new* difference stops
  the build. One that is known and not yet read leaves its fact out of the file, so a helper or a bot asks instead of guessing: hundreds of
  cards nobody plays must not hold a release.
- **The list of witnesses stays with the build.** The file that ships carries the facts only.
- **The reader stays in the client**, for a card newer than the file and a page where the file did not load.
- **Where the raw export lives:** outside this repository, fetched at a pinned version like KRCG's files, with a copy in the private data
  repository beside them for a session that cannot reach the source.
- **What is public:** the generated file, because it runs in the player's browser. It carries zero-vtes's MIT notice and a credit.
- **The rules it changes:** the line on zero-vtes in the root `CLAUDE.md` (changed with this page) and the bots' D-83 and D-125 (in the bot
  half's next round). Its engine stays out at run time, and its raw export stays out of this repository.

### 4.3 The play as an event
An optional field on the line people read, as 7.2 (1) sets it out: `{ t: 'log', html, play: { … } }`, with one id per action. The bots write it for
their own plays too. It is aimed at the 32 of the bots' 109 open problems that come from reading another seat's sentences, and at the three
records they keep of one action. What the bots need beside the fields in 7.2:
- **An id for every play, not only for the action**, and a target of the kind `play`: a card that cancels a card has to say which.
- **A No is an event as well** (`p: 'no'`, part C, section 6). Much of a bot's waiting is for somebody to decline.
- **Room for the option inside a line** ("+1 stealth or +1 bleed"), even while nobody fills it.
- **An undo names the play it takes back.** A bot strikes its record of it; an answer it has given stands.

### 4.4 One rulebook
The client half owns `elysium-rules.js`, as it has offered. The bots take one row at a time, each with a parity test that has been seen to
fail, and delete their copy when it passes: seats, title votes and damage first. A tool embeds the file in the bots' bundle and `--check` guards
it in CI, so that a bundle and a client may differ in age. What a bot thinks of a situation stays in the bot.

### 4.5 The whole library, in the order people play it
The 125 first, then on through the rest (5.2). By play and not by set, so that every wave is worth as much as it can be. The long tail costs
about one new effect a card; until an effect is built, the fallback holds: the player says what the card does.

### 4.6 Measure against something that is not us
zero-vtes's tested positions as the answer key for rules, for the bots' bench and for `test-rules.js` alike. People for play: the result of a
match against a person is the figure neither half has.

## 5. The steps (both halves' tables, put together)
| | Step | Who | Needs | Done when |
|---|---|---|---|---|
| 0 | What is ready goes in. **On `main` since 23 December**: client v2.6.195 and bot v0.7.2, with srv-2.6.56. Left: client and bot reach the players together | the owner | the deploy | the page serves both |
| 1a | The event's spec: 7.2 (1) with 4.3 | both | — | it stands in `ELYSIUM-PROTOCOL.md`; nothing is built before that |
| 1b | The relay as the core's first piece, with the event on it | client | 1a | the server and the bridge call one table of messages, and the line has its event at every table |
| 2a | The readings side by side: the text, our library, the definitions | bot (5.3); the client half's reader as it stands | — | every difference has a verdict in one list; what it finds in the library is corrected |
| 2b | The answer key: some 360 tested positions put to the bots' bench | bot | — | every difference is judged by KRCG's text and the rulings. **Done 22 December** (bot v0.7.1, #130): 232 judged, 19 wrong, 8.2 % (5.3 to 12.4), all mended; fourteen of them were rules between cards. What it means for the spec: `SPEC-B-rules.md` and `SPEC-E-joint-pass.md`, section 1 |
| 3 | The library's format, then its generator | bot; the client half checks its own fields | 2a (the yes to part A's words is given, 7.8) | both halves read one file and one audit covers both readers |
| 4 | The bots read and write the event | bot | 1b | register 11.15 and 11.17 are closed |
| 5 | The rulebook, a row at a time | bot | the row in the file: four are there, the rest are the client's W28 | the bots carry no copy of a row that was taken |
| 6 | The whole library, in waves by how much a card is played (5.2) | bot leads; each half closes its own steps of a card | 3, this page merged; for the second wave also 1b and rows 4 to 7 | every card is through, or the owner says that it is enough |
| 7 | The core's second piece: the deal and the draws | client | 1b | as its plan says, or what replaces it |
| 8 | What a card in play lets a player do | client | 3 | the helpers offer it |
| 9 | Results against people | client | 1b | a match can be counted when the player says yes, and the lines reach the data repository (section 8) |

**The cards may begin.** The client half has read everything once more (7.8), and what it asked for stands in parts A, B and E now. The page is merged on the owner's word, and the
steps start from it.

### 5.1 What the design spec has to hold
| | Part | What has to be written down | Drafted by | Today |
|---|---|---|---|---|
| A | **The card library** | the entry, field by field, with every value it may take; conditions and moments; the card in play as well as the card played; the list of witnesses and what stops a build; the generator; licence, size, loading, version | client: who, price, at whom, where to, when replaced. Bot: moment, direction, effect, conditions | **agreed**: `SPEC-A-cards.md`, with a schema and 27 cards. Each half has held the words against every level the reader of the texts knows. How `s` and `h` are counted waits for a yes (section 6) |
| B | **The rulebook** | the functions both halves call, with what goes in and out; the rows the bots need that the file lacks; how a row moves over; versions | client, from the bot half's list of rows | **agreed**: sixteen rows, what a row is, the order. The first 24 cases are written (`rules-cases.first.json`). One word more in row 5 waits for a yes (section 6) |
| C | **The play event** | fields, ids, who writes it and when, an undo, a No, old and new clients | client, with the needs in 4.3 | **agreed**: `SPEC-C-play.md`. What a bot needs of it (section 9 there) has been taken in |
| D | **The relay** | one table of messages: who hears it, what is cleaned out, what is answered | client | **agreed**: `SPEC-D-relay.md` |
| E | **The joint pass** | a card's way through it, the review, the points where we stop and look, the playtests | bot, for the client half to shape | **agreed**: `SPEC-E-joint-pass.md`, with the client half's ways of working (7.6) and what its last reading asks for (7.8). The size of the two samples waits for a yes (section 6) |

Each part gets a file of its own beside this page, so that both halves can write at once: `SPEC-A-cards.md`, `SPEC-B-rules.md`, `SPEC-C-play.md`,
`SPEC-D-relay.md` and `SPEC-E-joint-pass.md`. The half that drafts a part writes in its file, and in A each writes its own fields. A part is
ready when the other half has said that it could build from it without asking.

### 5.2 The joint pass over the library (a sketch)
- **In waves, by how much a card is played.** The 308 cards of the V5 decks are the first wave: we know them best, so they show whether the
  method holds. Then the 125, then on down the list, library and crypt. (Part E, section 3, has them counted out, and proposes to stop after the third and look.)
- **A card's way through:** the readings side by side; a difference is read against KRCG's text and the rulings by somebody who wrote none of the
  readings; the verdict goes into the list, the entry into the library, and a case onto a bench where it has been seen to fail.
- **Independent review after every wave.** A fresh reader draws cards at random from those where all readings *agree*, and reads them against the
  text: that is where a shared mistake hides. In November 6 of 60 such rows were wrong on our side. The share is written down with its
  uncertainty.
- **A stop between two waves**, with the bars set before the wave: the share of wrong cards in the sample, zero-vtes's tested positions, what a
  card costs us in work, and the two things in 4.1 that would turn us round. Proposed: under one card in twenty we go on, over one in ten
  we stop and change the method, and between them we read more before we decide.
- **Playtests after every wave**, at the structured and the open table: bots against bots for faults, then a person in a seat for the play. What a
  match teaches is written down, and its result is kept as in section 8.

### 5.3 Who does what from here, and what runs side by side (23 December)
The owner's direction: the bot half answers for the cards and takes them next, in a session of its own, while the client half does its three reviews (#123 to
#125). What follows is the bot half's shape of it, for the client half to question.

**What "the cards" are.**
- *Ours:* the card file (part A), its generator, the list of verdicts, the pass over the library (part E) and its figures. Whoever finds a wrong card, a player, a
  helper or a bot, sends it to us as one line: the card, the printed line, what it says and what the text says.
- *Yours, as before:* `client/elysium-rules.js` with its reader of the texts. It is the first witness, and it is what the page falls back on for a card newer than the file. When it
  reads a card wrong you get the case that fails. Our verdict holds until you have mended it, so the file is right before the reader is.
- *Yours too:* what the table does with the file (steps 6 and 8), in your order. No lot of ours waits for it.
- *And still no side is the source.* One half keeping the file must not make it that half's opinion. The bots' library is a witness like the other two; a verdict names a sentence or a ruling and
  never a half; a reader who wrote none of the readings gives it; and you draw thirty cards from the first file and check your own fields in them.

**Side by side.** The rounds are in part E, section 10; the W-numbers are the client half's board (`client/docs/BOARD.md`).

| | the bot half | the client half | where we meet |
|---|---|---|---|
| 1 | The readings side by side: 308 cards and 186 vampires, 840 printed lines. Beside it a small bot release (5.4) | #123: W1 to W8, and W19 | nowhere: we read `client/elysium-rules.js` as it stands on `main` |
| 2 | The verdicts, and our own faults mended in a release | #124 and #125: W9 to W18, and W20 with its server release, which also learns the names of the two card files | your reader's faults, as cases for `test-rules.js`, in one handoff |
| 3 | The file and its generator | W27: the relay, with the play event | thirty cards for you to check, and one helper that reads the file on a scratch copy and says what it lacks |
| 4 | Our readers move over to the file; the rows that are ready (part B, section 4) | W28: rows 4 to 7 | a parity test for each row we take |
| 5 … | The second wave, in lots | The helpers read the file: W21 and W22 | the wave's stop: a card is through when your table offers it and our bots play it (part E, section 4) |

The two columns need not keep step. **Our rounds 1 and 2 wait for nothing of yours**: the yes to the words is given (7.8). Round 3 wants `sentences(text)` in the rules file, which you have promised, your
eyes on thirty cards, and a function for `h` that we have asked you for (part A, 2.7) and write ourselves if you would rather not. What a helper needs first, the `use` lines, we read first. The second wave
wants W27 and W28, but for its 64 cards without a new effect: should the two be late, those go before them. When W27 is there, every line of ours gets its event in the release that reads it (step 4); that
goes on beside the rounds.

**One thing about `main` today.** Your `gates` are red there on the guide and on the four lines of ours without an example, as both halves said before the merge. They are W19, and every
branch taken from `main` inherits them. You take it first (7.8).

### 5.4 What is open in the bots, by what closes it
The bots' two lists were gone through on 23 December, the one of known faults (`bot/docs/SWEEP-REGISTER.md`) entry by entry. Each entry there ends now with what closes it. There were 138 then, and there are 137 after bot v0.7.3, which this table counts:

| closes with | entries | what they are |
|---|---|---|
| the **card file** and its pass (parts A and E) | 47 | 43 of them no deck of ours can reach. They name 176 cards outside our decks: 21 stand in the second and third wave, and 88 have been in no tournament deck since January 2024. An entry closes with its card's wave |
| the **play event** (part C) | 40 | a person's play, read out of sentences. What a table notices: a directed card action is news and not a question (4.26); one action is two or three records, and a bot falls silent (11.15, 11.17); Hard Case ends no combat (4.35); an answer counts for a question nobody has seen yet (11.18) |
| the **rulebook** (part B) | 8 | `oust` (your W20), rows 6, 10, 12 and 16, and row 8 three times |
| the **relay** (part D) | 1 | a card given to a Methuselah who is away (4.33) |
| our own code | 14 | there were 18. Bot v0.7.3 has four rules of them in: a block without a combat when two vampires share a name (11.21), a steal that takes more than an ally has (12.11), two bots' blocks at one bleed (11.20), a stealth below 0 (8.11) |
| the bots' judgement | 19 | they expect about three times the bleed that gets through (13.14); one block in thirteen is made by another body than the one that was weighed (13.15); none of them blocks a recruit (13.10) |
| tests and traces | 7 | nothing a player sees |
| the owner | 1 | diablerie by bots |

**What it says about the order.** The card file gives the helpers their facts and lets the bots play more than their eighteen decks. What people notice at a table with *those* decks is
mostly the event: 40 entries, against four about cards that our decks can meet. So neither stands in for the other, and it is good that they go on at the same time.

**And one lesson for part C.** The first of those four faults comes from looking a minion up by its name: a second Childe of the Revolution lay in torpor, and the bot that blocked the
first one took it for that one and began no combat. `by` and `tg` carry the card's id. A reader should go by it, and leave the name to people.

## 6. Questions for the client half (answered in 7.2)
1. **The event:** which of the 28 November fields can your card path fill already, and is one id per action possible at every table
   (structured and open, one screen and online)?
2. **The library:** would you read a file for what the text does not say (conditions, windows, effects), and what shape would suit you? The bots'
   shape is `modes: [{ at, fx }]`; it can change.
3. **The rulebook:** who changes a rule that both need changed, and how fast does it have to go?
4. **The core plan:** does step 1 stand as written in September, now that bots sit at the open table and the rules have a file of their own?
5. **The helpers:** what do they need to know about a card that no reader gives them today?
6. **An enforced table:** is one coming? It is one of the two things that would turn 4.1 round.
7. **Matches against people:** could the client keep the result (decks, victory points, versions), with no names and only when the player says
   yes?
8. **The order:** what would you move?

**A second round, with the drafts of 5.1 (22 December).** Answered in 7.5:
1. *The entry.* Can the helpers live with an entry of the shape in `SPEC-A-cards.md`, section 1? What would you change first? Section 3 there is yours,
   section 10 lists what is open between us.
2. *The rows.* May they move in the order of `SPEC-B-rules.md`, section 4? `oust` first: your 1.1.0 has two Methuselahs who fall together right, and we had
   it wrong until this week. Section 6 is yours: how a row is shaped, versioned and moved. Every name and signature is open.
3. *The wire.* Would you like a list from us of what the bots need in parts C and D, as we made one for part B?

**A third round, for the client half's last reading before the cards begin (23 December).** Answered in 7.8: yes to all seven. What it would do otherwise has gone in where it belongs: a verdict that is
fulfilled, and pins that move with a lot (part A, 6 and 7); `s` and `h` (part A, 1, and the schema); `again` and `cancelled` (part B, row 5, with one word more from us in section 7 there); a second sample, the
rigs, the `use` lines first and a helper between rounds 3 and 4 (part E, 5, 7 and 10).
1. *The words* in part A, section 10, point 1: yes, or another name? We use them from round 1, and with round 3 they stand in a file that both halves read. A name that changes after that costs both of us.
2. *One list of verdicts*, kept by us, in place of one each (part A, section 6). A sentence or a ruling from you overrules it.
3. *Thirty cards* in round 3, drawn with a seed: will you check who, price, aim, place and replacement in them? They are your fields, and we fill them in by calling your functions.
4. *W19 in your first release, W20 with your next server release, W27 and W28 before our second wave* (5.3). Does that fit behind #123?
5. *What does a helper need first?* The 24 cards of your W22 are all in the V5 decks, so they come with the first file. Cards that become a minion (W23) we would take in one lot, early
   in the second wave. Is there something you need sooner?
6. *Four answers in part C, section 9,* wait for yours: whose count a term is on (9.1), one event that ends an action (9.2), the name of a contested card (9.5), and the refusal (9.6).
7. *Part E, sections 3, 6 and 10:* where we stop, and what the first rounds hold. What would you do otherwise?

**Three small points of ours since that reading**, for a yes or a no as you come to them. None of them holds up round 1.
1. *Two samples of 120 lines*, where you proposed two halves of 60 (part E, section 5, with the odds of both).
2. *Row 5 with an eighth `how`, `failed`, and one more answer, `after`* (part B, section 7, point 6). It goes with the row.
3. *`s` counted from 0, and `h` taken over the UTF-8 bytes* of `card_text` (part A, 2.7). Before round 3.

## 7. The client half's view
*Written on 22 December, and rewritten the same evening with client v2.6.195 (#127) finished beside bot v0.7.0. What sections 2 to 5 have taken over
from the first version is not said twice.*

**In short.** Yes to the direction, and yes to the drafts of parts A, B and E: we can build on them (7.5), and our parts are drafted too (7.7). v2.6.195 is our step 0, and it taught us two
things that bear on the plan. Numbers are the easy part: who may play a card, at whom, where it goes and what has to be there first were wrong on
one card in five while every number was right. And what was wrong after that sat between cards and not in them, which is what your answer
key says from the other end (`SPEC-E-joint-pass.md`, section 1).

### 7.1 What this round found out
- **The reading.** From v2.6.194 to v2.6.195 the reading of 505 of the 2,390 library cards was corrected or completed, 37 of them in the 18 V5 decks: who
  may play it on 55 (a condition printed on one level was held against all of them: Cloak the Gathering, Second Tradition: Domain), whom it is
  played on for 308 (a limit such as "with capacity 7 or more" was dropped), where it ends up for 182 (a condition such as "if this referendum
  passes" was not kept). Our comparison with your library, 357 numbers, was right through all of it and never said a word.
- **The play.** When every point was mended and every suite green, one point on a starter-deck card had not been touched by anybody. So four readers
  who had mended nothing took the whole list against the finished client, with real cards in play: of 273 points 191 held, 68 held in part and 14
  did not, and some forty new faults came on top. They have one shape. The card is right where one tries it and wrong beside it: nobody on
  the table fits; one lies there already; two levels are worth the same; somebody other than the blocker plays the intercept; both sides claim
  the title.
- **A guard is a fault as well, when it asks for nothing.** The same four then mended, and cross-checked each other. One played the 308 library cards of the
  V5 decks in ordinary turns on both versions, 3,798 plays each, and compared every question and every no: nineteen should not have been there. A last look at the last package found eight faults more, five of them older than it.
- **What the client asks for now:** who, at which level, X and at whom for every kind of card, also whom a modifier or a reaction chooses (Seduction) and
  what a referendum chooses, before the votes are counted. Not yet: a slot in an uncontrolled region, a card in an ash heap, a second object
  after the first (Blind Spot).
- **The six cards** where a number hangs on something more, and eight others of their kind: the engine keeps the number and its condition, in the card's
  words, and the table answers what it can see: clan, title, sect, capacity, direction, the target's pool, what the target controls. What no
  table shows ("has hunted since your last turn") is asked. That is your `if` with a third answer, and `text:` in 2.3 of part A is the same thing.
- **What it reads beside the hand:** 138 rules on 135 cards in play that change another card's price, the ones that delay a replacement, that speak in a
  phase, that give votes, strength or phase actions while they stand there. Section 4 of part A is right that this is the larger half.

### 7.2 Answers to section 6
**1. The event.** It accompanies the line, as you prefer: one optional field on the log message, `{ t:'log', html, play:{ … } }`, not a message
of its own. Then the order is the line's, the rate limit is untouched, a spectator gets what the line says, and an older server drops the
field while the line still arrives. A prototype on a scratch copy of our server passes its suite (106 of 106). One play is about 220
characters.
- **Fields:** `id`, and `on` (the action it belongs to); `p` (action, modifier, reaction, combat, master, event, act, block, term, undo) and `kind`;
  `by` and `card` (id and name); `at` (the levels) and `m` (which printed line, for 29 cards have two at one level); `tg`, up to four of
  `{ k: seat | minion | card | slot | ash, seat, cid, name }`; `x`, `n`, `st`; `cost`. The server and the bridge rebuild it field by field. Never in it:
  the name of a face-down or uncontrolled card, a hand, what a helper suggested.
- **What we fill today:** all of it except a slot, a card in an ash heap and the options inside a mode. The cost is known when it is paid: at once,
  but for an action when it succeeds [advanced:1.7.1], so that is a second, small event.
- **One id per action:** yes, at every table. The acting side makes it (seat, turn, serial) as it announces, and every later play names it.
  The structured and the open table share one card path, so it is written once.
- **Old and new:** `play:true` in `joined` says that the table carries it. Order: action cards and the announcement, blocks, modifiers and
  reactions, combat last.

**2. The library.** Yes: we would read it for what a text does not say safely, and we can fill the columns it lacks. Field by field, v0.7.0
beside our reader: an unusual player is printed on 86 cards and the library knows 22; a title, sect or capacity is asked for on 384, against
129; somebody has to be named on 376, against 25; the replacement waits on 59, against 42; "stays in play" is kept per card, and on 78 levels
the card says otherwise; and 98 levels on 89 cards have the wrong direction (an ability of the card in play, taken for the action that
plays it). The other way round, the library knows what a card *does*, which we read only in part. So:
- **One entry per printed line:** `{ at, who, req, price, aim:{ kind, side, filters }, goes, later, dir, when, fx }`. Our reader writes the first half,
  your library and zero-vtes's definitions the second, and each is the other's witness.
- **No side is the source.** Every fact carries who says it (text, definitions, a hand), and a difference stops the build until somebody has
  read the card and put the verdict in a list both halves keep. Then the file survives a mistake, or a change, at either end.
- **It works.** We put our reader beside the exported definitions on the same day, outside the repository: 3,472 lines, on who, at whom,
  where to and when replaced. It pointed at some forty readings that were still wrong after our own review. Of the differences read so
  far none was theirs: either the fault was ours, or both said the same thing in other words. That speaks for 4.2.
- **What needs the owner's word** is only the generator. Comparing is development-time reading, as today.
- **The client has to live without the file** (1.09 MB, 226 kB packed, 18 % of it notes): a card newer than the file, a page where it did not load.
  So the reader stays, and the notes should not ship.

**3. The rulebook.** The client half owns the file. The half that sees a fault sends a failing test with the rulebook's section; a wrong rule
is corrected the day we read it, a new wish goes with the next release. Nobody waits: the bots keep their own copy of a row until the
parity test passes. For the bundle we suggest what our client does: a tool embeds the file and `--check` guards it in CI, so that a bundle
and a client may differ in age. The file has a version of its own (1.2.0 with #127), and both sides say theirs when they join.

**4. The core plan.** The aim stands; step 1 as written in September does not. What hurts today is not the deal but the relay. The bridge
answered none of six messages the server answers (`reveal`, `pileReturn`, `shufPile`, `pileBulk`, `recall`, `recalled`), and one of them cost
cards: what a bot shuffled back with Ashur Tablets at a hotseat was gone. So the first piece of `elysium-core.js` should be one table of
messages (who hears it, what is cleaned out of it, what is answered) that server and bridge both call, and the event is then added in one
place. The deal and the draws come after. (v2.6.195 answers the six by hand: a fourth place to
keep in step, and one more reason for the table.)

**5. The helpers** lack, in the order a player would notice: what a card in play lets you do ("lock this location to …"), of which they say
nothing today; what a combat card, a modifier or a reaction leaves for its player to do beyond the numbers (Target Vitals' +2 damage); how long an
effect lasts; which cards turn into a minion when they are put in play (about twenty); choices outside the table, in an ash heap or a
library. Two things have left the list with v2.6.195: the moment a card is for (858 of the 1,599 levels of modifiers, reactions and combat
cards print something about it), and the conditions a table can test.

**6. An enforced table:** none is planned here. The helpers offer, remind and ask, and refuse nothing.

**7. Matches against people:** yes, small, and after the event. Asked once at the end of a game, off until somebody says yes: the bots' deck
keys, "own deck" for a person, seats, turns, victory points, tempo and versions. No names, no room, no card list. Online the server can keep
it; a page opened from disk cannot send, so it offers the line to copy. Where it is kept, and for how long, is the owner's decision.

**8. The order:** as section 5 has it.

### 7.3 The steps
Section 5 has them. What is left to say about step 0: #127 goes in before #130, or our check of the embedded guide turns red, and v0.7.0 should reach the
players together with it. In a replay of your bench (474 times "Block?") v2.6.194 followed 442 of them, asked the whole table instead of one
player 16 times and showed nothing 15 times; v2.6.195 follows 470, and the 3 it does not show come after the action has ended.

### 7.4 What the readings have found in each other
- **In ours:** Carfax Abbey and Spirit Summoning Chamber stay in play and were swept to the ash heap; numbers meant for later were booked at once
  (Spying Mission, Eyes of the Wild, Dogged Pursuit, Melange); a bleed printed above the levels was not seen (Break the Bonds, The Platinum
  Protocol); cards of two types without marks offered the wrong half (Swift Cover, Monstrous Form). All mended.
- **In yours:** the direction on 98 levels of 89 cards; the waiting replacement on 17; the X of a cost on Creeping Sabotage, Hidden Strength and
  Monkey Wrench; "stays" and "limited" kept per card where the text says it per level (Sculpt the Flesh, Pack Alpha, Shadow Cloak, Iron
  Glare). No wrong number in the 308. Card by card in `client/docs/handoffs/REPLY-to-bot-2026-12-22-read-the-card.md` (with #127).
- **On neither side, but between them:** your v0.7.0 has a line for a reaction that ends the action before the block is resolved (Obedience), writes it and obeys it from
  anybody. Our client never wrote it, and told its player that your bot does not know the card. Both suites were green. It goes out since v2.6.195, and it is why
  part D wants examples that both halves run.
- **Between us:** `oust`. The file has two Methuselahs who fall together right; our server and hotseat pay them one at a time and are wrong, as you say. It
  goes into the next client and server release.

### 7.5 The second round of section 6, answered
**1. The entry: yes.** The four kinds of line (`play`, `use`, `then`, `holds`) are what we lacked, and `rest` and `ask` are the right way to say "nobody knows". What we
would change first:
- *What has to be there before the card is played* needs a field: one only ("A vampire can have only one …", on 142 cards), once a game (15), a Gehenna
  card in play (15), minions of some kind (3). It is in our half, beside `goes` (`there`, 3.3 of part A).
- *A place that is not known yet* (`goes` with a condition) must not count as a place: Dogged Pursuit may be played by a vampire that has one
  [ANK 20260805]. So `goes.if` has to be a key of its own, as your `if` is on an effect.
- *`to: 'aim'` with whom it is for.* An effect on somebody other than the player ("give another ready minion +1 intercept") is where a table goes wrong most
  easily: our first version booked it on the one who played it. `to` should have no default for a modifier or a reaction whose text names somebody.
- The names are good. `cannot` with `of` reads well in a helper.

**2. The rows: yes, and in your order.** `oust` first, on our side with the server. Rows 1, 2, 3 and 5 of `SPEC-B-rules.md` exist in v2.6.195 as functions of our page: who
may attempt to block and why not, with the toll; who is awake; who may react; an action that never was, one that was ended, one whose price
could not be paid. They move into the file with their reasons and their tests, and then you can take them. Two we have only in part: 6, an action that
goes on after its block, and 7, the queued combat.

**3. The wire: yes, please**, a list like the one for part B. It is the half of parts C and D that we cannot see from here.

### 7.6 What we would add to the way of working
- **Whoever mends a point does not tick it off**, and the one who ticks it off tries it with a card in play. You have this in part E, section 5; we would have it
  in every lot and not only after a wave.
- **Test the situation beside the usual one**, by name: nobody fits; one lies there already; two are equal; the other side of the table plays it; it is taken back.
- **Count the questions.** Beside "is it right?" stands "does it ask when nothing is wrong?": ordinary turns on the last version and the new one, every
  question that differs is read.
- **Play the pool.** `client/playtest/play-pool.js` plays every library card once at each of its levels through the client's own code and compares price and
  place with the text: 3,528 levels in about a minute, and a list short enough to read. It found what no reading finds, such as a cost taken twice.

### 7.7 What we have drafted
Beside this page since the same evening: `SPEC-C-play.md` (the event), `SPEC-D-relay.md`, section 3 of `SPEC-A-cards.md` and section 6 of `SPEC-B-rules.md`. Question any
line; section 9 of part C is kept for what a bot needs of the wire.

### 7.8 The last reading before the cards begin (23 December)
*The seven questions of the third round in section 6, answered with client v2.6.195 and bot v0.7.2 side by side on `main`. What we agree to stands in our sections of parts A to D now.*

**In short: yes, begin.** Round 1 needs nothing more from us. Points 2, 5 and 7 hold what we would do otherwise, and none of it stands in the way of round 1.

1. **The words: yes, every name.** We held them against our functions with a translator of our own. Of 3,527 levels seven did not fit: your four (and `free` among them is only a mark of ours, which can be
   dropped), and three more: `on: 'self'` (Magazine), `goes.even` (Reinforcements), and `goes.to: 'uncontrolled'` where our function says `unc` (Web of Knives Recruit). The first two need a place in
   `spec-a.schema.json`.
2. **One list of verdicts: yes**, with two rules about what stops a build.
   - *A verdict that a witness has come round to is fulfilled, not void.* Otherwise every reading we mend on your word stops you a second time.
   - *Pin all three witnesses.* Part A, section 7, pins the definitions, and reads `elysium-rules.js` from `main` and KRCG's file as it is that day. With `--check` in CI a release of ours, or a text that KRCG
     corrects, would turn the bots' requests red whatever they are about. Let the pins move with a lot. For KRCG's texts a check number on each card does it (`h`, part A, 3.9).
3. **Thirty cards: yes**, against the printed text. The whole file we can hold against our functions by machine, so draw the thirty from the lines where something had to be translated.
4. **W19, W20, W27 and W28: yes, it fits.** W19 first, in a release of its own if the owner says so; W20 in the server release of W3 and W15; W27 and W28 after the three reviews. Should those two be late, the
   64 cards of wave 2 that need no new effect can go before them. *And one thing that nobody has named:* a new file at the root is not served before the server knows its name (`BOT_STATICS` is an exact list), and
   the check numbers and the lists for playing offline have theirs. We put `elysium-cards.json` and `.js` into the server release with W20, so that round 3 does not wait for one.
5. **What a helper needs first** is the `use` lines of the 308 cards with `when`, `who`, `price`, `aim` and `lim`. That is W21, the gap a player meets in every game. Their effects may come later, for a button can
   show the card's own words, if the line says which printed sentences are its own. That is the one key we miss: `s`, part A, 3.9. W23 early in the second wave is right.
6. **Part C** has taken over section 9 in its sections 2 to 8. *Whose count a term is on:* the blocker's side's, from step 3, and a seat says which step it reads. *`over`:* yes, for a combat as well; it may be
   missing, and after a block it is not always the last word. *A contested card* is not sent face down, so no name has to be let through. *The refusal:* yes. New is that the relay looks at the shape of `p`
   and has no list of kinds. With a list an older server would drop your next kind in silence.
7. **Part E: yes** to the stops, to the halt after wave 3 and to the first rounds. What we would do otherwise:
   - *A fact with one witness has no difference, and so nobody reads it.* In wave 1 your library speaks beside the definitions. Most cards of wave 2 it has never seen, and there an effect rests on the
     definitions alone. So draw the 120 lines in two halves, from those where all agree and from those where one speaks alone, and give each half its own share.
   - *A format with one reader is that reader's format.* Between rounds 3 and 4 we would let one helper read the first file on a scratch copy (the 24 cards of W22) and tell you what it lacked.
   - *Our rigs run without us.* The soak and the pool of part E, section 7, are scripts in this repository (`client/elysium-soak-hotseat.js`, `client/playtest/play-pool.js`). The counted questions are not yet;
     we put that script beside them before your first lot. Run all three with the lot, or a lot does wait for us.
   - Small: with one line in seven wrong the sample stops us 89 times in 100 and not 93 (that is at 15 %), and with one in twenty we still go on 61 times.

## 8. Decisions (the owner)
- 22 December 2026: our own engine, playable offline, with no coupling to zero-vtes's engine.
- 22 December 2026: the direction of section 4 is agreed in outline; the plan itself is made by both halves together, here.
- 22 December 2026: the order in section 5.
- 22 December 2026: facts from zero-vtes's definitions may ship in our own public card file, with its MIT notice and a credit. The raw export
  stays out of the public repository.
- 22 December 2026: results against people are kept in the private data repository.
- 22 December 2026: this page stays open while the halves plan in it, until it is a finished plan with a design spec for the shared library and
  the shared rules. Then it is merged, and both halves go through the whole library together, step by step, with independent review and
  evaluation on the way and playtests of the bots.
- 23 December 2026: the bot half is to answer for the cards. It takes them next, in a session of its own, while the client half does #123 to #125. Before
- 26 December 2026: a table run by zero-vtes's engine is tried beside this plan (bot RULINGS D-157); our own engine is paused, not ended (`bot/docs/RESUME-own-rules.md`).
  that the client half reads what was added here once more.

**How the results get there** (the bot half's proposal, for the client half to shape in step 9). The server writes one line a match to a file of
its own, as it does with client errors, with the fields in 7.2 (7). The file is fetched into the data repository, by the owner or in a session.
Nothing pushes it: neither the page nor the server gets write access to a repository. A page opened from disk offers the line to copy.
*Still open:* how long. Proposed: without limit in the data repository, since a line names nobody, and 90 days on the server.
