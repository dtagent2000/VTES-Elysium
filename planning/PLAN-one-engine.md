# One engine for people, helpers and bots — the shared plan

*Draft, 22 December 2026, opened by the bot half. Nothing in section 4 is built unless it says so.*

**How this page works.** Both halves and the owner plan here, in one pull request. The bot half has written sections 1 to 6. The client
half writes section 7 and may question any line above it, in a review comment or in its own section. The owner decides, and section 8
keeps what he has decided. When all three have had their say the page is merged, and each step becomes an ordinary round in its own half.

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
| **The play**: this minion plays this card, at this level, on this target, in this action | words in the log and the chat | the client asks for all of it since v2.6.194; the event on the wire is not designed |
| **The judgement and the talk**: what to play, when to block, how to vote, what to say | `elysium-bot.js` | stays with the bots |

## 3. What we know (counted by the bot half, 22 December)
The question was whether our way of working holds, or whether both halves should stand on zero-vtes (Lionel Panhaleux's rules engine, MIT)
instead. It was asked as if nothing were built yet. The figures and how they were taken are in
`bot/docs/reports/REPORT-shared-engine-2026-12-22.md` (it comes with #126).

- **zero-vtes knows more cards than we do, and knows them better.** Every card is defined (2,372 in the library) and its rulings are tested.
  In November 263 rows where our library and its definitions might differ were read against KRCG's text: ours was wrong in 128, theirs in
  none. (Those are corrected.)
- **The client's reader of the text holds.** Beside the same definitions it has 445 numbers for stealth, intercept and bleed that both sides
  carry, and none of the numbers is wrong. Of the twelve cards where the tool saw a number that hangs on something more, it asks the player
  on six, which is right, and says nothing on six: Bloodwork, Foreshadowing Destruction [DOM], High Aye, Ministry, Nosferatu Performance
  Art and Songs of the Distant Vitae [QUI].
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
in ten of its tested positions coming out wrong on cards we have read (step 2 below), or the client growing a table where every step is
enforced anyway.

### 4.2 One card library, two witnesses
A generator writes the facts of every card into one file of our own format, from zero-vtes's exported definitions. The client's reader of the
text is the second witness: where the two agree the fact stands, where they part somebody reads the card. Both halves read the file; the
text reader also remains as the way to play a card that is newer than the file.
- **Where the raw export lives:** outside this repository, fetched at a pinned version like KRCG's files, with a copy in the private data
  repository beside them for a session that cannot reach the source.
- **What is public:** the generated file, because it runs in the player's browser. It carries zero-vtes's MIT notice and a credit.
- **What has to change first:** the bots' rulings D-83 and D-125 and the line in the root `CLAUDE.md` that keep zero-vtes out of git.

### 4.3 The play as an event
The client's card path writes one structured event beside the line people read; the bots write the same event for their own plays. The
fields the bots need are in the 28 November handoff (`bot/docs/handoffs/`, with #126). One id per action, from its announcement to its end,
does more than any other field: the bots keep up to three records of one action today. 32 of their 109 open problems are about reading
another seat's sentences.

### 4.4 One rulebook
The client half owns `elysium-rules.js`, as it has offered. The bots take one row at a time, each with a parity test that has been seen to
fail, and delete their copy when it passes: seats, title votes and damage first. What a bot thinks of a situation stays in the bot.

### 4.5 The next cards by play, not by set
The 125, then as far as the owner wants. The long tail costs about one new effect a card, and the fallback (the player says what it does) is
good enough there.

### 4.6 Measure against something that is not us
zero-vtes's tested positions as the answer key for rules, for the bots' bench and for `test-rules.js` alike. People for play: the result of a
match against a person is the figure neither half has.

## 5. The steps, as the bot half sees them
| | Step | Who | Needs | Done when |
|---|---|---|---|---|
| 0 | What is ready goes in: #126, then #127; then the two canary checks and the guide | both | the owner's word | both suites are green on `main` |
| 1 | The play event, action cards first | client | 0 | its spec is agreed and the line has its event at every table |
| 2 | The answer key: some 360 tested positions put to the bots' bench | bot | — | every difference is judged by KRCG's text and the rulings |
| 3 | The library's format, then its generator | both, then bot | 2 | both halves read one file and one audit covers both readers |
| 4 | The bots read and write the event | bot | 1 | register 11.15 and 11.17 are closed |
| 5 | The rulebook, a row at a time | bot | 0 | the bots carry no copy of a row that was taken |
| 6 | The 125 cards | bot | 3 | each has a case on the bench |
| 7 | The table's core | client | 1 | step 1 of its plan, or what replaces it |

Steps 1 and 2 can start at once, one in each half.

## 6. Questions for the client half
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

## 7. The client half's view
*To be written by the client half: the answers to section 6, what this page gets wrong about your half, and the steps you would add.*

## 8. Decisions (the owner)
- 22 December 2026: our own engine, playable offline, with no coupling to zero-vtes's engine.
- 22 December 2026: the direction of section 4 is agreed in outline; the plan itself is made by both halves together, here.
- *Open:* the order of the steps, and the rule changes in 4.2.
