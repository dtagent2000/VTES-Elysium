# SPEC B — the rulebook

*The plan gives this part to the client half, from the bot half's list of rows. Sections 1 to 5 are that list (the bot half, 22 December 2026, read beside
`elysium-rules.js` 1.1.0 on #127). The client half writes from section 6 on how a row is shaped, versioned and moved, and may change every signature
here.*

**In short.** Four rows are in the file and agree with the bots' copies on every random table we tried. Fourteen rows the bots need are not there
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
Random tables, the same for both, on bot v0.7.1 and rules 1.1.0. A scratch run, to be a test in the suite when #127 is on `main`.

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
| 5 | **What does an outcome mean?** | `outcome(act, how)` → `{ success, effect, pays, spent }` | `how`: resolved, blocked, ended, cancelled as played, fizzled for its target, short of its price. Only a resolved action pays in full; one that cannot pay pays what it can and fizzles; one cancelled as it was played was never performed | `_returnParked`, `_fizzleIfOusted` | |
| 6 | **The action goes on after its block** | `goesOn(act)` → `{ ok, why, act }` | All that was played on it still holds, "even those pertaining to a successful block" [RTR 19941109] [ANK 20190116]; a second block gets afresh what a block gives [LSJ 20010814-2]; whoever blocked may block again. Not while a combat is queued [RTR 20250612] | `_v5GoesOn`, `_v5TakeCarry` | 2 |
| 7 | **The combats of an action** | `combats(act)` → list in order | The block's combat, then one queued at most, then what comes "after resolution" [ANK 20250613]. A queued combat with a minion that is not ready does not happen [ANK 20220429], and an action that ends first takes it along [LSJ 20090826] | `_v5Queue`, `_runQueuedFights` | 1 |
| 8 | **Which strikes land?** | `lands(a, b, round)` → `{ a, b, ends, first }` | Combat ends comes before everything; a hand or a melee strike reaches only at close range; a dodge stops the other's strike unless it cannot be dodged; first strike goes before; damage that a card keeps from being inflicted was not inflicted, and what a strike's card does after the combat is lost with a strike that was dodged [LSJ 20070124] | `_v5Undodge`, `_v5TheyNull`, `_v5EndsRider`, the strike step | 4 |
| 9 | **Whose maneuver, whose press?** | `turn(chain)` → `{ who, range }`, `{ who, goesOn }` | The acting minion first, then back and forth until one lets it stand | the combat steps | |
| 10 | **The steps of a round** | `ROUND`, `inStep(round, step)` | The order, and what "the first round" and "the end of the round" are for a card | `_curRound`, `_phase…` | |
| 11 | **The amount of a bleed** | `bleedOf(act, T)` → `{ n, limited }` | The sum of what was played, each part with its condition asked again when the target changes; one limited bonus an action; a bonus that is lost gives its place back [RTR 20191031] [ANK 20211019-2] | `_v5Retarget`, `av.condBleed` | 1 |
| 12 | **The count of a referendum** | `tally(ballots, cuts)` → `{ for, against }` | Who may vote (ready, titled, not barred), the prisci's block, votes added and cut; a vampire may stand below nothing and counts as nothing [ANK 20251125] | `_refCount`, `_tyrannyCut` | |
| 13 | **The unlock phase** | `unlockPhase(T, seat)` → `{ first, then, stay }` | Who unlocks and who does not (`staysLocked` is there), then what may and what must be done, in the order its Methuselah chooses | the unlock loop, `_w5Unlock` | |
| 14 | **Who holds a minion?** | `holder(m, T)` → `{ now, back, gone }` | One taken for a time goes back as it is, in torpor too [LSJ 20010119]. It leaves the game when the one it should go back to is out, or when the one who holds it goes out [ANK 20181110] [LSJ 20081105]; what is on it burns, each card to its owner | `_v5ReturnPuppets` | 1 |

The other two positions under a row belong to rows that are there: `oust` (one), and `damage`, whose `burn` already says what Taste of Vitae asks for (one). The last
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
- `client/test-rules.js` is welcome to the same positions as plain data: we can write them out as `{ table, action, minion, answer }` for rows 1 to 7.
- The bundle carries the file through the client half's own `embed-rules.js`, with `--check` in our CI, and says `RULES.VERSION` when it joins.

## 6. The client half's part
*To be written: the shape of a row, who changes what and how fast (7.2 (3) has the outline), the versions, and what of section 3 it wants otherwise.*
