# SPEC B — the rulebook

*The plan gives this part to the client half, from the bot half's list of rows. Sections 1 to 5 are that list (the bot half, 22 December 2026, read beside
`elysium-rules.js` 1.1.0 on #127). The client half writes from section 6 on how a row is shaped, versioned and moved, and may change every signature
here.*

**In short.** Four rows are in the file and agree with the bots' copies on every random table we tried. Sixteen rows the bots need are not there
yet. **Of the nineteen tested positions our bots had wrong this week, sixteen fall under a row of this list**: the rules between cards are where we
go wrong, not the sentences on them. That is the best reason there is to write them once.

## 1. What the bots need of the file
- **Pure functions on plain data**, as today: no clock, no page, no table read behind the caller's back.
- **It may say that it does not know.** A free table is never sure who is awake or what a card promised. `null` for "cannot tell from this", never a guess.
- **A reason with every no** (`why`), in words a helper can show and a bot can log.
- **The state of an action stays the reader's** (`begin`, `step`, `ask`): the bots keep their own, as the client half asked. The rows here are rules *about* an
  action, called with what the caller knows of it.
- **A source at every rule**, as today, with the id of the ruling where the rulebook alone does not settle it.

## 2. In the file already, and checked against the bots' copies
Random tables, the same for both, on bot v0.7.1 and rules 1.1.0, and again on v0.7.2 and 1.2.0 with the same result. It was a scratch run. Rules 1.2.0 is on
`main` since 23 December, so nothing keeps it from being a test of our suite, and that is the first thing we do for this part (section 5).

| row | the file | the bots' copy | tried | different |
|---|---|---|---|---|
| the seats | `preyOf`, `predatorOf` | `preySeat`, `predSeat` | 4,657 tables of 2 to 6 seats, some ousted | 0 |
| a title's votes | `titleVotes` | the votes in the card file | the 454 titled vampires | 0 |
| damage | `damage` | `_takePost` | 19,104 hits, plain and aggravated | 0 |
| who is paid for an oust | `oust` | `_noteSimOust` | 1,116 times two or three seats at once | 0 since v0.7.1; v0.7.0 paid for a prey's prey |

**`oust` is worth taking first, on both sides.** The file has it right, called with every seat that goes out together. The server and the hotseat pay one
seat at a time and still give a prey's prey to the wrong Methuselah (the bot half's v0.7.1 handoff).

There, and not compared yet: `blockOrder`, `impulse`, `prisciBlock`, `passes`, `steal`, `blocks`, `behind`, `mayAct`, `mustHunt`, `minionPhase`, `did`, `playedBefore`,
`replaceWhen`, `due`, `winner`.

## 3. The rows that are missing
`act` is the action as the caller knows it (`kind`, `by`, `tg`, `name`, `terms`: what cards have said about it), `m` a minion, `T` the table. *Key* counts the answer key's
positions that v0.7.0 had wrong under the row.

| | row | in and out | the rule | the bots' copy | key |
|---|---|---|---|---|---|
| 1 | **May this minion attempt to block?** | `mayAttempt(m, act, T)` → `{ ok, why, toll }` | Ready, and unlocked or awake; its Methuselah may block at all (`blockOrder`); no term of the action bars it: a kind (vampires, allies), a capacity, a name, "cannot attempt again". A toll it cannot pay is a bar: an ally has no blood to burn, an empty library no card, and a card that forces the attempt is replaced first [ANK 20260317]. A toll told while an attempt stands is paid, or the attempt resigned and nothing paid [LSJ 20031121-2] | `_cryptCannotBlock`, `_atBars`, `_blockBarred`, `_lockedRouteBodies` | 2 |
| 2 | **Who is awake?** | `awake(m, act)` → bool | A wake lasts until the action is over and is no unlock: a card that forbids unlocking does not forbid it [PIB 20150703] | `_awake`, `_v5NoUnlockNow` | 1 |
| 3 | **May this minion react?** | `mayReact(m, act, card)` → `{ ok, why, price }` | Unlocked or awake, not barred by a term, able to pay what the action adds to the price; the same card once an action, whatever the level | `_atNow`, the finders | |
| 4 | **Does the target still stand?** | `stands(want, target, act)` → bool | Asked again as the action resolves. If not, the action *fizzles*: it is successful, it has no effect, and its cost is not paid [LSJ 20090224] [ANK 20210124] | `_v5Still`, `_rushTargetLockedNow` | 2 |
| 5 | **What does an outcome mean?** | `outcome(act, how)` → `{ performed, success, blocked, effect, pays, again, after }` | `how`: `resolved` `blocked` `ended` `failed` `cancelled` `never` `fizzled` `short`. What each of them means stands in 6.5, and `failed` and `after` in section 7 (6). Only a resolved action pays in full; one that cannot pay pays what it can and fizzles; one cancelled as it was played was never performed | `_returnParked`, `_fizzleIfOusted` | |
| 6 | **The action goes on after its block** | `goesOn(act)` → `{ ok, why, act }` | All that was played on it still holds, "even those pertaining to a successful block" [RTR 19941109] [ANK 20190116]; a second block gets afresh what a block gives [LSJ 20010814-2]; whoever blocked may block again. Not while a combat is queued [RTR 20250612] | `_v5GoesOn`, `_v5TakeCarry` | 2 |
| 7 | **The combats of an action** | `combats(act)` → list in order | The block's combat, then one queued at most, then what comes "after resolution" [ANK 20250613]. A queued combat with a minion that is not ready does not happen [ANK 20220429], and an action that ends first takes it along [LSJ 20090826] | `_v5Queue`, `_runQueuedFights` | 1 |
| 8 | **Which strikes land?** | `lands(a, b, round)` → `{ a, b, ends, first }` | Combat ends comes before everything; a hand or a melee strike reaches only at close range; a dodge stops the other's strike unless it cannot be dodged; first strike goes before; damage that a card keeps from being inflicted was not inflicted, and what a strike's card does after the combat is lost with a strike that was dodged [LSJ 20070124] | `_v5Undodge`, `_v5TheyNull`, `_v5EndsRider`, the strike step | 4 |
| 9 | **Whose maneuver, whose press?** | `turn(chain)` → `{ who, range }`, `{ who, goesOn }` | The acting minion first, then back and forth until one lets it stand | the combat steps | |
| 10 | **The steps of a round** | `ROUND`, `inStep(round, step)` | The order, and what "the first round" and "the end of the round" are for a card | `_curRound`, `_phase…` | |
| 11 | **The amount of a bleed** | `bleedOf(act, T)` → `{ n, limited }` | The sum of what was played, each part with its condition asked again when the target changes; one limited bonus an action; a bonus that is lost gives its place back [RTR 20191031] [ANK 20211019-2] | `_v5Retarget`, `av.condBleed` | 1 |
| 12 | **The count of a referendum** | `tally(ballots, cuts)` → `{ for, against }` | Who may vote (ready, titled, not barred), the prisci's block, votes added and cut; a vampire may stand below nothing and counts as nothing [ANK 20251125] | `_refCount`, `_tyrannyCut` | |
| 13 | **The unlock phase** | `unlockPhase(T, seat)` → `{ first, then, stay }` | Who unlocks and who does not (`staysLocked` is there), then what may and what must be done, in the order its Methuselah chooses | the unlock loop, `_w5Unlock` | |
| 14 | **Who holds a minion?** | `holder(m, T)` → `{ now, back, gone }` | One taken for a time goes back as it is, in torpor too [LSJ 20010119]. It leaves the game when the one it should go back to is out, or when the one who holds it goes out [ANK 20181110] [LSJ 20081105]; what is on it burns, each card to its owner | `_v5ReturnPuppets` | 1 |
| 15 | **Who has a contested title?** | `contest(T)` → `[{ id, has, unlock }]` | The prince, the baron and the archbishop of one city claim one title, and so do two justicars of one clan. While two in play claim it nobody has it. In its unlock phase each pays 1 blood or yields; one in torpor or without blood must yield; the last one has the title again in its next unlock phase, not before [rulebook:advanced-rules-contested-titles]. A title gained takes the one before it for good, a printed one too [advanced:5.8.1] | `_titleRivals`, `_titleUnlock` (v0.7.2) | |
| 16 | **Who has a contested card?** | `contested(T, card)` → `[{ seat, faceDown, unlock }]` | Every copy of a unique card lies face down, out of play with what is on it. 1 pool in each unlock phase, or it is burned; the last one is turned up in its Methuselah's next unlock phase [rulebook:advanced-rules-contested-cards]. Your page reminds a person of it, the bots do nothing yet (register 4.34) | none | |

Row 15 came on the evening of the 22nd: both halves wrote the same rule on the same day, in two places. Row 16 is what neither has whole. The other two positions under a row belong to rows that are there: `oust` (one), and `damage`, whose `burn` already says what Taste of Vitae asks for (one). The last
three of the nineteen are no rules of the table: the level a retainer came in at and the bearer whose Shilmulo Tarot it is (part A), and what a bot says when a
referendum is cancelled.

## 4. In which order (proposed)
1. **`oust`, the seats, the titles, `damage`**: there and equal. They cost a parity test and a deleted copy each.
2. **4 and 5**: small, and asked by every card that has a target.
3. **1, 2 and 3**, with the blocks and reactions of the event (part C): the bots need them most at a table with people.
4. **6 and 7**, then **11 and 12**.
5. **8, 9 and 10** last, as the event takes combat last.

## 5. How a row moves over (the bots' side)
- `bot/test-rules-parity.js` holds the row's random tables, a seed and both copies. It has to go red on a copy with one rule bent before it counts.
- The row then replaces our copy in one request, and the copy is deleted in the same request. The random tables stay as a test of the file with the last
  answers our copy gave.
- The answer key's positions run on the bench after every row (188 today). They cost ten seconds.
- `client/test-rules.js` is welcome to the same positions as plain data. The first 24 stand beside this page (`rules-cases.first.json`; section 7).
- The bundle carries the file through the client half's own `embed-rules.js`, with `--check` in our CI, and says `RULES.VERSION` when it joins.

## 6. The client half's part
*Written by the client half on 22 December, with client v2.6.195 and rules 1.2.0 finished.*

### 6.1 What a row is
1. **A function in `client/elysium-rules.js`**, pure, on plain data. A minion is what our page hands over today (`playMinion`): `{ id, name, seat, zone, vampire, imbued, locked, fresh, blood, cap, title, sect, clans, path, disc, as,
   words, text }`, where `disc` is what it has now and `text` its own lines and those of the cards on it. A caller may leave a key out; a rule that needs a missing key answers `null`.
2. **A reason with every no**, as `{ code, txt }`: `code` is stable and for programs (`locked`, `barred`, `toll`), `txt` is for people and may be reworded in any release. Today they are strings; the codes come with the first row
   that moves.
3. **The source** in the comment beside the rule: the rulebook's section, or the ruling's id.
4. **Its cases in `client/rules-cases.json`**: `{ row, what, args, answer, src }`, your shape (section 7). `test-rules.js` runs the file, and so can your suite. The first 21 go in with the first row. We ran
   the ten that rules 1.2.0 answers (all as you have them) and read the other eleven against the sources (all right).
5. **A line in `RULES.ROWS`**: the row's name and the version it came in or last changed in. A bundle can ask whether the copy it carries has the row, instead of comparing versions.

### 6.2 Versions
`1.2.x` corrects an answer. `1.3.0` adds a row or a key. `2.0.0` changes what an answer means, and does not happen without a request that both halves have read. A bundle and a client may carry different ones; both say theirs when they join.

### 6.3 Who changes what, and how fast
- The client half owns the file. **The half that sees a fault sends the case that fails**, with its source, as a request against `client/rules-cases.json` and nothing else. The red case is the report.
- A wrong answer is corrected the day we read it and goes out with the next client release, or with a release of its own when a bot needs it. A new row goes with a release.
- Nobody waits: your copy stays until the parity test is green on both sides.
- Where the sources do not settle it, the answer is `null` with the code `unsettled`, and the question goes to the owner.

### 6.4 The rows, seen from here
**All of them are in the file: rules 1.5.0, section 15, with 708 cases in `client/rules-cases.json`** (23 December; `RULES.ROWS` names them, and the version in which each last changed). Rules 1.7.0 (723 cases): rows 1 and 3 take beside a minion's `text` what the card file says of it: `held`, the bans and the prices that reach it as `{ name, ask, cost, n, life, mill, react }`, and `read`, the part of its text that the file has not read (absent: all of it). A caller that gives neither gets the answers of before. **Since client v2.7.6 our page asks them** (the list under the table).
Each row's comment says what it reads and rests on. What this table adds is what a caller has to know, and where the sources say something else than one of us, or both of us, did.

| row | what it gives | what the sources settle that a copy had otherwise |
|---|---|---|
| 1 `mayAttempt(m, act, T)` | `{ ok, why, toll }`, `toll`: `{ blood \| life, mill }` or null | A failed attempt keeps nobody from trying again; only a card that says so does (`failed: [{ .., out: true }]`, or `out: 'seat'` when it says it of the whole Methuselah). Bars and tolls printed on the acting minion count (`act.who`), and those of a third minion (`T.minions`: Parijat); one that the acting side has said as a term is not counted once more, and two copies are two prices. `m.marks`: the words that lie on the minion as counters (Sergio Bueno); whose one is they do not say: null. `act.now`: the target has changed hands, and the direction is worked out anew [ANK 20251116]. `att.past`: the reasons, in the row's own words, that the table has let pass for the attempt that stands; whatever is told after that is still found. `printed(who, T)` gives what is printed as terms, for those who read lines; a group that no line can name (Hafsa, Sergio Bueno) comes in the card's words, marked `left` |
| 2 `awake(m, act)` | true, false or null | For one that has woken (`act.woke`). An unlocked minion is not awake: ask `!m.locked \|\| awake(m, act)` |
| 3 `mayReact(m, act, card)` | `{ ok, why, price }` | The minion and the action; the card is `misses`, `amiss` and `bill`. An ally may pay with its last life [ANK 20180928-1] |
| 4 `stands(want, target, by, side)` | true, false or null | Asked of each target, or of a list of them: one that stands is enough [ANK 20250423]; null when the text has a word that nobody has read |
| 5 `outcome(act, how)` | 6.5 with section 7 (6) | `act.spent`: the card that cancelled it says that it may not be tried again (Denial of Aphrodite's Favor, Dark Influences, Determine). What the rulebook lets every minion do (`act.kind` without `act.card`) may be done again, becoming Anarch among it [ANK 20241128] |
| 6 `goesOn(act, n)` | `{ ok, why, act }` | The minion that blocked may block again, on the wake it had [LSJ 19991220]; `act.blocked` is set, and `act.goes` until somebody attempts to block again: so long what comes after the block may still be played [ANK 20260316] |
| 7 `combats(act)` | `[{ via, a, b, card, ok, why }]` | One combat waits at most. One that waits when a card makes the action *fail*: `unsettled` |
| 8 `lands(a, b, round)` | `{ a, b, ends, first, env, why }` | `first`: that strike alone, then ask again with `done`. A strike that inflicts no damage lands all the same: `'no damage'`. `env`: what a card inflicts each round beside the strikes |
| 9 `turn(chain)` | `{ who, range }` or `{ who, goesOn }` | A press that the combat itself makes (Trap) may be answered by both. `chain.must`: who has a compulsory press; `must: true` says that it is made now [ANK 20240205] |
| 10 `ROUND`, `inStep(round, step)` | the seven steps in the words of part A; true, false or null | The end of the round comes also when the combat ended before its time, and before it the damage that lies open (`round.open`) [ANK 20260129] |
| 11 `bleedOf(act, T)` | `{ n, limited }` | The parts are asked for their condition every time, not only when the target changes. Two limited ones may both count [ANK 20191024]. **The sum may stand below 0 on its way**: 1 - 2 + 3 is 2 [LSJ 20080519]. `bleedSum` is that sum, for whoever adds the next part |
| 12 `tally(ballots, cuts)` | `{ for, against }` | A title is worth nothing at least; a vampire may stand below nothing and make that good first |
| 13 `unlockPhase(T, seat)` | `{ first, then, stay }` | A vampire on loan goes back before anything unlocks. What the cards in play say of the phase is `phaseLines` |
| 14 `holder(m, T)` | `{ now, back, gone }` | "Until its owner's next unlock phase" is for good when the owner is out [LSJ 20021112] |
| 15 `contest(T)` | `[{ id, has, unlock, now }]` | Two vampires of one Methuselah: when one yields, the other still pays in that unlock phase and has the title in the next [ANK 20230911]. `key`: which title it is, when the caller has read it with `titleSeat` |
| 16 `contested(T, card)` | `[{ id, seat, faceDown, unlock, burn }]` | A second copy of one's own is burned, also in a contest with others |
| 17 `trait(m, ask, T)` | `{ ok, why, .. }` | New: what a trait does (blood cursed, sterile, scarce, infernal, slave, Red List), from the minion's `words` |

**Who asks them in our page (v2.7.6).** 1 and 2: `stgAttempts`, `stgAttemptNow` (the one that stands), `stgOwnTerms`, `stgAwake`. 3: `stgTermsOn`, what the action says; whether the card itself may be played is still `playCands`. 4: `stgAimWhy`. 5: `stgShut`, and the engine's `over`. 6: the engine's `goesOn`; whether an action may go on nobody asks yet, for no button does it.
7: `stgNextFight`, the line about a combat that waits. 8: `cmbLands`. 9: `stgFightAsk`. 10: `stgFits`. 11: `stgBlNow`. 12: `stgBallot`, `stgVoteGain`. 13: `stgUnlock`. 15: `stgContest`. 16: `stgContests`. 17: `stgSlave`, the infernal minion's reminder, diablerie. **Not yet: 14.** The page moves no minion back by itself, and keeps neither who had
it for good nor until when. The page hands a minion over with `rowMinion`, the action with `rowAct`, the table with `rowT`; a null is a question or silence there, never a no.

**How to read a case.** `args` are named as in the row's signature, so one loop runs them all (`test-rules.js`, the last block). A reason stands as its `code` alone: the words may change in any release. Of an `act` that comes back only the
keys that are named are compared. A `null` says that a key is missing (`unknown`) or that the sources leave it open (`unsettled`).

**Posts that the rulings database does not have**, for whoever looks one up: [ANK 20191023](https://usenet.krcg.org/t/vekn-78044/#m0), [ANK 20230911](https://usenet.krcg.org/t/vekn-80784/#m11), [ANK 20240401](https://usenet.krcg.org/t/vekn-81330/#m2),
[LSJ 19991220](https://usenet.krcg.org/t/XNNfxoYAXlo/#m1), [LSJ 20021112](https://usenet.krcg.org/t/Y6_dPn4ONCA/#m6), [LSJ 20080519](https://usenet.krcg.org/t/15-hfG3Bk4g/#m2), [LSJ 20090122](https://usenet.krcg.org/t/DeFNQkEZtm8/#m3),
[LSJ 20090224](https://usenet.krcg.org/t/V3uIITe1wug/#m3), [LSJ 20090306](https://usenet.krcg.org/t/qmhs1IB5H00/#m2), [RTR 20250612](https://www.blackchantry.com/2025/06/12/new-sabbat-rules-terms-and-errata/).

### 6.5 Rows 4 and 5, with one word more than yours (23 December)
`performed`: yes. Beside it we need `again`, and a seventh `how`, `cancelled`: a card cancels the action while it is under way (Tangle Atropos' Hand, The Kiss of Ra). It was performed and counts against
whatever counts actions, but it never reached resolution, so the same minion may try the same action again. Obedience and Change of Target *end* an action that has reached it, and then it may not.

| `how` | performed | success | blocked | effect | pays | again |
|---|---|---|---|---|---|---|
| `resolved` | yes | yes | no | yes | all | no |
| `blocked` | yes | no | yes | no | nothing | no |
| `ended` | yes | no | no | no | nothing | no |
| `cancelled` | yes | no | no | no | nothing | yes, unless it had been blocked before and went on |
| `never` | no | no | no | no | nothing | yes, unless the cancelling card says otherwise |
| `fizzled` | yes | yes | no | no | nothing | no |
| `short` | yes | yes | no | no | what it can | no |

- *Sources:* `again` [advanced:3.5.1] [LSJ 20070709] [LSJ 20090220] [ANK 20210124]; `never` [rulebook:advanced-rules-cancellation-effects], which is official and says it outright ("the minion does not lock").
- *`fizzled` goes before `short`:* first the targets, then the price [LSJ 20090224]. Whoever calls the row asks in that order.
- *`stands` is asked for each target*, and the action fizzles when none of them stands ("or ALL the targets", [ANK 20210124]).
- *A trap for whoever checks this against the rulings database:* its line on these cards says that the cost of a fizzled action "is paid". The posts it cites say that it is not. You had found the same.

## 7. The bot half on section 6 (22 December)
1. **What a row is, the versions, who changes what: yes, as written.** `RULES.ROWS` and a `code` beside every reason are what we would have asked for.
2. **The first cases are here**: `rules-cases.first.json`, 21 of them (24 since point 6), for the rows that go first: `oust` (5), `stands` (5), `outcome` (6) and `contest` (5). Those of `oust` and `stands` that rules 1.2.0 can
   answer today were run against it, and nothing differs. Take them into `client/rules-cases.json` as they are. The next ones come with each row, written out before we take it.
3. **One wish for the shape.** Your `{ row, table, action, minion, answer, src }` fits rows 1 to 3; `oust` and `contest` have neither an action nor a minion. We wrote
   `{ row, what, args, answer, src }`, with `args` by the names of the row's signature. Then one loop runs every row, and `what` is the sentence a person reads when it fails.
4. **Row 5, one word more:** `performed`. An action whose card is cancelled as it is played was never performed, its minion does not lock, and it may try again [advanced:3.5.1]. That is a third
   answer beside successful and blocked.
5. **Row 15 is yours to write** from your `stgClaim` and `stgRivals`, which have it for people; ours stands in seven cases on our bench (`bot/tests/v5-cases-table.js`). Until then the state both halves read is the word on the card:
   `Title contested`, `Title yielded`.
6. *23 December, on 6.5.* **Row 5: yes, with `again` and `cancelled`.** We held the table against KRCG's texts and rulings, and every line of it stands. Two things are missing, and two could be read wrongly.
   - **`failed`, an eighth `how`.** Some cards make an action *fail*: Screamer in a V5 deck, Detect Authority, Hide the Heart [val], Faerie Wards [myt]. Such an action was not blocked [LSJ 20070219], it has reached
     resolution and may not be tried again [ANK 20211015], and it pays nothing. In all of that it is like `ended`.
   - **`after`: may what is played at the end of an action, or after it, still be played on this one?** Not when it was `ended` or `cancelled`: no modifier and no reaction follows [RTR 20180719]. Yes when it `failed`
     [LSJ 20041022] [ANK 20221205], and yes for the other four that were performed. A table that takes *fails* for *ends* closes a window that is open.
   - **`performed` says that the minion locked for it and that it counts** wherever actions are counted. The director says of an action that was cancelled on its way that it *was performed* [ANK 20210124]; the advanced
     rules (3.5.1) say of the same one that it is *not*. They mean what the table calls `again`.
   - **`blocked` says that a block was *resolved*.** What a successful block sets off by itself (Unleash Hell's Fury, Aching Beauty) belongs to the moment `blocked` and stands, also when Change of Target ends the action right
     after it [RTR 19991206]. Nobody should ask the outcome for that.

   The file of cases has `again` and `after` in each answer of this row, and three cases more: 24. The three are `failed`, `cancelled`, and `cancelled` after an earlier block, where `act` has to say that there was one.

## 8. Between the cards: what the rules director settled since 2023 (the bot half, 23 December)
KRCG's rulings have few of these answers yet. They were read from his posts of September 2023 to December 2026 (328, whole); each source is a date, a thread and a post at vekn.net (`ANK 20260128 vekn-82794#m1`). What he said of a
card's own words stands in the card file. About half of these the card's own line prepares (it is in the right moment, or carries the ban); what is said here is what the table has to do with it, and that is a row's. Each wants a case in `client/rules-cases.json`, and whoever writes it looks whether the page, the rows and the bots do it.

**Playing and paying (row 5; `bill`, `misses`)**
- Cost and effect are one step: with 4 pool one may play The Eternals of Sirius. Nobody is ousted between the two [ANK 20231016 vekn-80902#m1] [ANK 20231104 vekn-80945#m1].
- A card that is neither action nor strike: its terms are named, every cost must be payable; then the window for canceling and for wakes; then it is replaced; then paid and resolved. What it fetches does not replace it [ANK 20260316 vekn-82896#m1] [ANK 20260317 vekn-82837#m7].
- One modifier or reaction is finished before the next is played [ANK 20231214 vekn-81045#m5]. Only an action card waits aside until it resolves; every other card is in the ash heap, or in play, at once [ANK 20250728 vekn-82457#m1] [ANK 20250804 vekn-82457#m9].
- Cards that are not replaced yet count against the hand size. An extra card comes on top, and one discards down to the size less the waiting ones [ANK 20250727 vekn-82482#m1] [ANK 20250729 vekn-82482#m7].
- An action card's cost must be payable as it is played, and is paid as it stands at the resolution [ANK 20240114 vekn-81132#m8]. X stays what was paid for it [ANK 20240618 vekn-81541#m2]. "Pays no cost" is applied last [ANK 20250118 vekn-82038#m1].
- When an action's card cost cannot be paid in full, one pays what one can and nothing of the text's own part [ANK 20250425 vekn-82250#m7].

**The action (rows 1 to 6, 11)**
- An action with several targets resolves on those that are left. It fizzles only when none is, and then nothing is paid [ANK 20240724 vekn-81642#m3] [ANK 20250423 vekn-82250#m3].
- When the target changes hands the action goes on, and its direction is worked out anew: at one's own card it is undirected, and prey and predator may try to block [ANK 20251116 vekn-82671#m3].
- Three states: no attempt, an attempt under way, blocks declined. A new target leads back to the first, and none can be chosen during an attempt [ANK 20231205 vekn-81022#m2 #m4].
- Once a block has succeeded nothing that belongs before the resolution can be played, not even between locking and the combat [ANK 20240419 vekn-81380#m1]. An action that went on and is blocked again *is blocked again*: what a block sets off comes again [ANK 20250219 vekn-82106#m1].
- "As it would succeed" is the last moment before the resolution: no reduction, bounce or boost after it [ANK 20231123 vekn-80984#m10] [ANK 20231210 vekn-81028#m3]. The amount is a plain sum; "limited" binds the modifiers that raise it, no reduction and no reaction [ANK 20241112 vekn-81894#m1].
- The Edge comes with the resolution of the bleed, and can pay for what is played after it [ANK 20250604 vekn-82351#m1].
- The rulebook's action to become Anarch may be tried again in the same turn [ANK 20241128 vekn-81926#m2]. Two cards with one text about "the same action" are one [ANK 20241030 vekn-81854#m1].

**After the resolution (rows 5 to 7)**
- First every combat of the action, then one window for all that is "after": the resolution, a combat, the block, the referendum. The player whose word it is orders them [ANK 20260216 vekn-82826#m3] [ANK 20260303 vekn-79952#m6]. It is still part of the action [ANK 20240113 vekn-81133#m3].
- An action that goes on: what is "after resolution" comes before it goes on, never after; what is "after the block" also until somebody attempts to block again [ANK 20260218 vekn-82826#m6] [ANK 20260316 vekn-79952#m17].
- One combat at most is queued. While one waits no other can be, and the action cannot go on; what prolongs the one that runs may be played [ANK 20250613 vekn-82396#m0] [ANK 20251103 vekn-82396#m18].
- An action that was ended or canceled never reaches "after resolution"; one that was blocked, or cut to 0, does [ANK 20261030 vekn-83273#m25].

**Combat (rows 8 to 10)**
- A wounded minion stays where it is until the combat is over, and what becomes of it may change several times until then [ANK 20240614 vekn-81514#m8].
- The step before range goes on after an effect has set the range [ANK 20241230 vekn-81978#m5]. A combat that ends before range leaves nothing for "before range"; damage that lies open is still prevented and mended [ANK 20250103 vekn-81997#m1] [ANK 20260129 vekn-82796#m5].
- One pair of strikes resolves, its damage is prevented and mended, then the next pair. Stolen blood moves at once, before the damage [ANK 20250718 vekn-82464#m4] [ANK 20250719 vekn-82464#m8].
- Two strikes that end the combat resolve together, each with what else it does [ANK 20240409 vekn-81352#m4].
- The acting minion has the first word on a press. A compulsory press is made when the word comes round, and only where it changes something; nobody presses against his own press [ANK 20240205 vekn-81214#m2 #m3] [ANK 20241001 vekn-81796#m2].
- A minion that chose a strike with a weapon and loses the weapon does not strike; only a canceled strike card is chosen again [ANK 20260312 vekn-82875#m5].
- A strike that does not reach the opponent, by range, does nothing to them, but gives its press or maneuver and does what it does to the striker [ANK 20260522 vekn-83009#m0].
- What works by itself against damage (Flesh of Marble) comes last, after all other prevention; damage that cannot be prevented goes through it [ANK 20260309 vekn-82870#m3] [ANK 20260424 vekn-82872#m8].

**"Instead", and what an event sets off**
- "If X would happen, Y instead" comes before "as X is about to happen", and X never happens [ANK 20260318 vekn-82903#m1]. What an event sets off may be used right after it, whoever's word it is [ANK 20240907 vekn-81739#m5] [ANK 20260512 vekn-82988#m1].
- A hunt whose gain was replaced is a successful hunt [ANK 20240305 vekn-81274#m3]. Whoever goes to torpor after the count has voted [ANK 20250214 vekn-82089#m1].

**In play, out of play, the table (rows 12 to 16; `oust`)**
- A contested card is out of play and does nothing, also in the moment it is yielded [ANK 20251114 vekn-82668#m1] [ANK 20241004 vekn-81803#m2]. Nobody contests a card with himself: the copy that comes burns, and the other stays; titles are contested all the same [ANK 20240825 vekn-81707#m10].
- A minion that is removed as it enters play is counted nowhere, but what waits for one to enter is set off [ANK 20251123 vekn-82683#m2] [ANK 20251125 vekn-82683#m6]. Removed from the game is not burned [ANK 20260206 vekn-82813#m1].
- What was changed "until the end of the game" stays when the vampire leaves play and comes back [ANK 20250117 vekn-82035#m1]. A card on a minion is controlled by whoever controls the minion [ANK 20241114 vekn-81901#m1].
- Stealth, intercept, strength, bleed and a vampire's votes can stand below 0; what a title is worth, counters and numbers of minions cannot [ANK 20251125 vekn-82686#m1] [ANK 20251210 vekn-82686#m9].
- Withdrawing: a minion that burns, an ally's life and pool lost in the unlock phase before one says so do not stand in the way; a vampire's lost blood does [ANK 20231116 vekn-80970#m1].
- A skipped turn does not take place [ANK 20260511 vekn-82989#m5]. A loop that two players keep up ends in the last state before it starts over [ANK 20230925 vekn-80849#m2]. Copies add up where nothing says otherwise [ANK 20250818 vekn-82518#m4].

*Open:* an additional cost when the card it was paid for is canceled: paid in one answer [ANK 20260216 vekn-82835#m1], not in another [ANK 20260316 vekn-82837#m5].
