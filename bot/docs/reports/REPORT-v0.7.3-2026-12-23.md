# Bot v0.7.3 — whose word comes first (23 Dec 2026)

A small release of rule corrections, none behind a knob: five entries of the sweep register and a part of a sixth, the hand's names out of the console (main's security plan, item 6),
three sentences of the guide, and seven older faults that its own series and cases brought up. Each correction has a case that fails on v0.7.2's bytes (`3c43f277`) for its own reason, or,
where the release had first got it wrong itself, on its own earlier bytes.

## What was wrong, and what the bots do now
| entry | v0.7.2 | v0.7.3 | the rule |
|---|---|---|---|
| 11.21 | A Childe of the Revolution acted and was blocked while its namesake lay in torpor: its blocker went to no combat, and the acting bot fought alone | The line's minion is the one that fits the event, then a ready one; a combat keeps its opponent by the card's id | "vampires in torpor cannot enter combat" [rulebook:leave-torpor-see-torpor] speaks of the one that acts |
| 12.11 | Theft of Vitae [THA] took 2 from an ally with 1 life; and what a victim had just paid for its own strike (Claws of the Dead) was stolen too | It takes what is there when it lands: the life its seat's board shows, its printed life when none is shown, less what the victim has paid since. Two steals at once are settled together [ANK 20200123] [LSJ 20041027] | "moves blood counters or life counters from the target" [rulebook:steal-blood]; it may take less than it says [RTR 20010711] |
| 11.20 | Eagle's Sight [AUS] was played at the announcement, beside the target's own block: two minions blocked one bleed and both fought. At a table's pace it came too late instead, and the bleed went through | It is played when the target has declined, once for each target, a seat that the bleed was sent on to as well; the acting bot takes it up until the bleed resolves; one card is one attempt. An attempt that is not taken up is told in a line that its bot reads too | [advanced:3.3.2] [ANK 20200607] [LSJ 20100507]; one attempt at a time [rulebook:detailed-course-of-an-action]; a decline is final [RTR 19950413] [RTR 20020501] [ANK 20190116]; the card "attempts", once [LSJ 20030227] [advanced:3.6.5] |
| 11.19, where a bot acts | A person who was the prey and said nothing let the clock run out, and the predator's bot, which waits for the prey's word, was never asked. With Adaptive the same when the prey had nothing to block with and was not asked: a bot's hunt, recruit or referendum could then be blocked by nobody | The end of their time, or not being asked, is their decline. The acting bot says so in the log, and the predator has a time of its own; Eagle's Sight comes on the same word | [rulebook:who-may-attempt-to-block]: the prey first, then the predator |
| 8.11 | A stealth of −2 was read as 0 in the reaction window (since v0.7.1), and nobody without intercept blocked | It is read as it stands | [rulebook:stealth-and-intercept-resolution], R-38 |
| 1.6 | A vampire without Auspex equipped Bowl of Convergence, or had it fetched by Magic of the Smith | Gear whose every line asks for a Discipline that the bearer lacks is no gain | "The bearer with Auspex [aus] gets +1 intercept" is no requirement; `ana-req.py` 1.1.1 says so too |
| found on the way | A combat that Saulot's Guiding Wisdom ended before range went on at the other side, alone, through each step's clock and into its next turn | It is over on both sides, also when the line comes before the wait for it | the card ends the combat, not one side of it |
| found on the way | A queued combat (Hedonism) that began right after one that a card had ended was over at once on one side | It is fought by both | the 'Combat ends' was the one before |
| found on the way | An action that went on after Form of Mist was not announced again when it was a card action (Heart of the City [PRE]): nobody was asked | It is announced again, as every other action is | who has not declined may block it anew [ANK 20190116] |
| found on the way | A block attempt that was over while its minion was still waking (a verdict, a refusal) came back when the bot had begun its next one: two wake cards for one attempt | It stays over | one attempt at a time |
| found on the way | After Form of Mist the predator's bot waited for a new word from a prey who had declined before the block, and whom nobody asks again: a person says none | It goes on at once | [advanced:3.6.1] [ANK 20190116]: who has not declined may block it anew |
| found on the way | "It resolves", the words our bots name for ending a hold, ended the action for every bot whoever said them: an attempt that stood was forgotten, a prey's Pass inside its own attempt read as its decline. And a hold that came after a window's last word did not stop the bleed, though "It resolves" could stand in the bot's queue for up to 7 s more | They end an action from the acting seat alone; a hold counts until the resolution begins | the guide: a hold stops every bot at its next step |
| found on the way | When nobody answers for four minutes in a turn-based game the acting bot writes a note, "… going on as if nobody blocks." That has the shape of the line `NAME blocks.`, and every other bot took it for a block attempt | "… going on without a block." | no rule: a note is no line |
| the console | A bot's reasons named the cards in its hand to whoever opened the host's console | `[card]` stands for every library card, held or not, unless the bot is in debug | main's plan; a name hidden only while it is held would tell as much |

**No new line shape.** `VAMP resigns the attempt to block (WHY).` (v0.7.1: a blocking bot of its own minion) carries both words of the acting seat, with a Methuselah's name in front:
`Maria resigns the attempt to block (one block attempt at a time).` when an attempt is not taken up, at the shout or at the attempt's line, and `Viktor resigns the attempt to block (no answer).` or
`(nothing to block with)` when no word has come. The sender tells the two uses apart. A refused bot waits for the verdict on the attempt that stands, fights nobody, and may try again with the same minion when that
one has failed. The second line is written only where another seat may then block: a bot predator at an undirected action, any seat where the bleed would oust.

**The guide** names 📌 *Pin their hand* (client v2.6.166) where debug mode is described, says what *Do the bookkeeping for me* does (main's reply on v0.7.2, §2), and what the log's *(no answer)* means.

## A name can stand for two minions
A line names a minion by its name; neither the Childe of the Revolution nor most allies are unique (tzimisce, nosferatu, hecata and pathdeath hold two or more). Every place that looks a minion
up by its name was read with two of one name in mind: one ready and one in torpor, one locked and one not, one with a card on it.

**Corrected**, by what the event says:
- *The acting minion* is ready and locked, of two such the last to lock (`_actorCard`): `_verdictAsTarget` (the fault itself), `_actorOf`, `_threatClassOf`, `_visageOn`, `_yawpFor`, `_v5Obey`,
  `_v5CapNamed`; its unlocked fellows (`_othersUp`) in `_moreBleeders`, `_parseUndirected`, `_refWindow`, `_openAskedWindow`.
- *The minion that blocks me* is the one its attempt line meant, unlocked and not yet tried (`_blockerCard`, `_noteBlockAttempt`): `_condBlockerKind`, `_w5GaribaldiEndFor`, `_v5GazeStep`, `_v5Tried`,
  `_v5FailLock` (Faceless Night locks each of two).
- *The one I fight* is the one whose id stands on the combat's counter (`_duelFoe`: `duel[seat].cid`, which each side writes, a person's client too), a guess by the state until that is
  written, and the combat keeps it (`_oppAt`): `_combatOpp` and its readers, `_out5`, `_v5OppEquip`, `_v5QuarryMark`, `_v5SwordUnlock`, `_v5SculptLand`, `_v5EndsRider`, `_v5EndsApply`,
  `_v5AfterRush`.
- *The one a rush means* is the first ready one that fits the card, on both sides (`_rushedOf`): `_onLog`, `_rushWindowOpens`, `_complyRush`.
- *One of mine that a line names*: the unlocked one for a lock, the locked one for an unlock or a queued combat, the one that bears the card (`_ofName`, `_readyOf`): `_onLog` (Misdirection), `_atReactPaid`,
  `_onCancelLock`, `_onFight`, `_v5Minion`, `_onAfterEnds`, `_onCaLine`, `_v5OnControl`, `_v5ToUncontrolled`, `_v5NotePlay`, `_onV5Mark`, `V5_REF` (cannot react, block or vote).
- *One of theirs that I aim at*: `_rushTargetLockedNow`, `_rushToOk`, `_rushLikelyThrough`, `_runQueuedFights`, `_v5TakePuppets`, `_v5QuarryRush`, `_v5AllyGrants`, `_v5Barred`, `_havenHosts`, `_contractHosts`.
- *A mark kept by name* is not on the one whose namesake bears the card (`_markedOn`): Pentex(TM) Subversion in ten places (`_pentexed`), Fame in six (`_famedMineIs`, `_v5FameElse`, `_menaceUnlockEngine` …).
- *The table model*: `_scanOpp` keeps each body by its id, and by name a ready one before one in torpor; `_seatOfVamp` prefers a seat where it is ready.

**Harmless**, one line each:
- `_parseUndirected`'s first test, `_srGain`, `_srOnHumanFx`, `_onLog`'s two `some(…)`: they ask whether one of that name exists, not which.
- `_onGiven`, `_v5TargetGone`: the card's id comes first, the name is the way out.
- `_onAbstain`: only a titled vampire abstains, and those are unique. `_humanBallFree`: the Grand Ball's vampires are unique.
- `_cloakThreat`, `_havenOnName`, `_bestHavenRushFor`: a record of who bears the Haven or the contract, kept by name on both sides (register 6.1, 10.14).
- `_onChat`'s `rush`, `_onLog` at Deep Song, `_groveOnHumanFx`: the first ready one, which is what the other side takes too.
- `_onLog` at a rescue looks among those in torpor only; `_playTurn`'s wait for it to rise is a delay of 1.5 s at most (8 s for a person).
- `_villeinPlan`: its host needs more blood than a vampire of capacity 1 has. `_hMemoLog`: only a person's own memo.
- `_v5Corrupt`, the two estimates in `V5_REF`, `_potBlockers`, `_minionRec`: a price or a count for a forecast, where two of one name count as one.
- `_foeSeat`: it asks which seat fights, and only the two who fight write that counter. `_learnOpp`, `_stashAccept`: they refuse a name of my own.

Where the state does not decide between two ready ones the line itself has to say it: register 11.22, for the play event.

## The cases
- **The bench**, `tests/v5-cases-rules.js`, 39 new (665 now): two Childes and a combat; a thief beside a namesake in torpor, and one of three ready ones; Theft of Vitae at a Stray with 1 life, at a victim that pays
  for its own strike, whichever declared first, and at one that steals back; Eagle's Sight twenty times (the order of the two blocks; at a table's pace; its line late, after a person's word, before a modifier, at a
  seat that the bleed was sent on to; a person who says nothing, on a clock, in a turn-based game, not asked at all, or who asks for time first; a bleed that the target has made too small, or ended by burning the
  minion; a chat of its own that waits; a person who holds the card and asks for time, twice; an attempt not taken up); a hunt with a silent prey, asked and not asked; a stealth of −2 through the window; the Bowl and the Magic of the Smith, each with and without Auspex; Form of Mist at
  Heart of the City, with a bot and with a person who has declined; a person's "Hold on…" right after their own "No block", three times. On v0.7.2's bytes 34 fail, each on its own sentence, none by throwing. Of the other five, two are the controls *with* Auspex, and three are red on this release's own earlier bytes: the two steals
  at once (`58d193b`), the burned minion and the waiting chat (`b8b69b9`).
- **Every bench case** reads each bot's console too and fails when it names a library card of a hand: on v0.7.2's bytes 184 cases fail for that alone.
- **The suite**, section 195 (a–t), what the bench cannot see: three of one name; a lock, a rush and a Haven for the right one of two; Fame's price; the opponent that burns while its namesake stands, and the one the
  counter names; Faceless Night at two; an ally's life with and without a counter; what a victim has paid, taken off once; the steal's row; the counter while an attempt is refused, whoever wrote what stands on it; the
  refused bot's wait, also while its minion wakes, and beside a namesake at the seat that is refused; an attempt that ended in its beat; an attempt inside a reactions-only window, and the target's word while it stands, said or
  typed, with a clock and without; one card, one attempt; a typed "no wait"; a bleed that is over though nobody said so; a note that is no line; "It resolves" from a seat that does not act; the console; a queued combat after one that a card ended; a combat ended before range; an attempt whose action goes on after Form of Mist. 25/0, and 1/24 on v0.7.2's bytes (none throws; the one that holds there is red on this release's own earlier bytes). 190j is
  rewritten for the new order, 194l for the predator's turn after a silent prey; 148b reads one more prevention line (the audits' `strike-taken` took Guardian Angel's for a loss).
- **The gate `fought`** (`ana-gates.py` 1.4.0): every block of a bot ends in a combat with exactly one blocker in it, or a card has ended the action without one. The two faults this release began with
  (11.20, 11.21) hid in the handshake's rounding: a handful of rounds in thousands. On v0.7.2 it is red in 75 matches with salubri. And a steal of more than was lost is a fault now, no lead.
- **The canary**, section 13: the acting seat's two words in the resignation's shape, written by the engine's own functions.

## The independent review, pass 1 (`5a5333c..58d193b`): eleven findings, all mended
1. *Two steals at once made blood*: found by the banuhaqim smoke too (`b8b69b9`). Its case had both thieves at 2 blood or more, where nothing shows; it has one at 1 now.
2. *Eagle's Sight at a bounced bleed was lost at any real pace.* The acting bot listened at the first question and after a person's bounce, not after a bot's. It listens once for each target now, wherever that target's word falls.
3. *It waited for a word that a silent person never says.* The end of a clock, of a turn-based net, a pressed ▶ and an Adaptive skip count as the word, and the acting bot says so. The same line closes register 11.19 where a bot acts:
   with a silent person as its prey a bot's undirected action had never been open to the predator's bot.
4. *A refusal named a minion, and a namesake at another seat dropped its own standing attempt; at the shout nothing was said.* It names the seat now, as the subject of the line and not in its bracket as the review proposed: at
   the shout there is no minion to name yet, and one line serves both. A refusal that reaches a bot while its minion is still waking ends that attempt for good (its old beat came back beside the next one).
5. *The target's decline while another attempt stands* is kept in a turn-based game and when typed.
6. *One Eagle's Sight let a seat block for the rest of the action.* It is one attempt [LSJ 20030227] (R-50); it is spent when that attempt fails, and when the action goes on after it (Form of Mist).
7. *The remembered bleed only grew.* It shrinks with the target's reductions.
8. *The counter was put back to what other seats had written.* It goes back to what stood before the refused bot's message.
9., 10. *Stale pages*: STATUS's Next, section 5.4 of the shared plan, register 11.22 (a person's board comes after their line).
11. *A console tag told that Spying Mission was in hand.* It says what the bleed is instead.

And what it had set aside: `_havenHosts` and `_contractHosts` ask for the minion that a rush means; the quotation of [advanced:3.3.2] is word for word.

**Findings 2, 3 and 7 are one thing, the card's window**, so every way into it and out of it was walked through: sixteen tables of who the target is and what the pace is, twelve of what a person can say or leave unsaid,
and the bench's cases with a person in the prey's, the last or the acting seat, speaking and silent, in the three tempos. Seven more ways were open:
- *A bleed that a card has ended.* The target burned the acting minion with Archon Investigation and said its word, and the bot across the table played Eagle's Sight at a burned vampire's bleed; "block succeeds" followed, and a combat
  against nobody. This release had brought it in by waiting for that word.
- *A bleed that is over though nobody said so.* A person who acts need not say "It resolves". The next action, a combat's counter, or pool that the target has lost ends it for the holder of the card now.
- *A target that ends its own hold with "It resolves"* (above): the bleed counted as over, and the card was never played.
- *A person who holds the card and says "Hold on…" after the target's last word* (above): the bleed resolved all the same. It waits now, until they have played. (A hold at every 0.4 s of a bot's bleed, 108 tables: on v0.7.2 it was
  passed over from the target's word on, for up to 7.7 s; now only in the last 0.8 s, when the lines of the resolution are already leaving. The bot waits for its own queue where a person sits; between bots the timing is as it was,
  see register 13.17.)
- *A chat of the bot's own that waits for the floor.* A bot's lines leave in their order, so the play stood behind it and came after the bleed. It goes first now.
- *A typed "no wait".* The acting bot took it for a decline, and since this release so did the holder of the card. Both read it alike now, and as none.
- *The four-minute note* (above): with a block of the acting seat's in its books the holder of the card did not look.

The bench makes 879 different notes. Held against every reader of the table's lines, no other is taken for a block, an attempt or a verdict.

**The predator's turn has the same ways.** Fifteen scripts of what a person can do at a bot's hunt (says Pass, types it, says nothing, is not there, asks for time, tries to block and fails ...): the predator's bot got its turn in five of
them on v0.7.2, and in all fifteen now. Three more, with a hold inside the person's own attempt: it no longer jumps in before the prey has declined.

## The independent review, pass 2 (`58d193b..2f13e44`): the eleven are closed, three small ones
1. *Three mends had no case that fails without them*: the attempt that Form of Mist ends (195p has it now), a person's "Hold on…" that comes right after the word that ends a window (the bench, three cases), and the console's tag for
   Spying Mission (195k). Each case is red on the reviewer's own copy without that mend.
2. *The guide's row for "It resolves"* still said that it ends a bot's window. It releases a hold and ends a poll; it answers no question about a bot's action.
3. *A count of this report* (182 cases, 184 when counted again).

**Pass 3** (`2f13e44..fc39fe9`): those three are closed, and every count above was run again. One more, a row further down in the guide: after "Yes" at "Any reaction?" it is "No reaction" or "Pass" that ends the bot's wait, and not "It resolves".

## Predictions, written before any run in the simulator, and what came
*The 240 of the four starters (`tools/gates.sh --sim`):*
- **P1. At most 15 of the 240 part from v0.7.2**, each at a Theft of Vitae that gains one blood less from an Underbridge Stray, or at the Bowl left alone. *Holds:* 2 part (119 and 209), both at a Stray with 1 life, and
  both end with the same winner and the same points. The Bowl left the options in ten matches and the Magic of the Smith's in three; it had been nobody's choice in any of them.
- **P2. The ledger's pair STOLE > VICTIM LOST counts 0.** *Holds:* 8 before, 0 now. The lead is gone, but not at once: the smokes showed two more causes, a victim that pays for its own strike and two ready
  Strays of one name. Both are mended.
- **P3. No attempt refused, and `heard` 0.** *Holds.*

*Five V5 decks where the changes can show (tzimisce, tremere, salubri, ministry, nosferatu; every seating, two deals: 240 at five seats):*
- **P4. 60 to 100 of 240 part, most by the Codex, then the steals, the Childes, Eagle's Sight, last the Bowl.** *The number holds, the order does not:* 63 part (69 with those where only a row or a blood count
  differs). Form of Mist 33: a Methuselah who had declined before the block is not asked to weigh it again, and a card action is announced again. Eagle's Sight 18. A Childe of the Revolution 6.
  Steals 7, five of them the row only. Saulot's Guiding Wisdom 2. The Bowl 2. The Codex 1: its bearer seldom bleeds before the game is decided.
- **P5. No block with two bots in its combat, and none without one because of a namesake.** *Failed first, holds now.* The first arm had two matches with two in the combat, both an older fault (Saulot's Guiding
  Wisdom, above); on the final arm none.
- **P6. Ministry loses a little by it, no other deck moves beyond its noise.** *Holds, if that:* ministry −0.02 victory points a match (−0.06 to +0.02), and no deck moves further.

| the 240 at five seats | v0.7.2 (`3c43f277`) | v0.7.3 (`55086894`, the release) |
|---|---|---|
| blocks of a bot | 5,345 | 5,342 |
| … without a combat of exactly one blocker | 12 | 0 |
| questions that nobody answered | 5 | 0 |
| waits in a combat's steps that ran into the safety net | 24 | 0 |
| steals of more than the victim lost, or of less | 14 | 0 |
| bleeds that the two sides counted differently | 1 | 2 (register 11.24, both Protected District at Revelation of the Serpent) |

Sixty more at five seats with the decks that steal and pay for strikes (tremere, banuhaqim, gangrel, tzimisce, ministry): nine gates of nine, 1,545 blocks and as many combats. An earlier arm of them had one pool count that was off by
one: Form of Mist's second payment of an action's pool cost was not in the bot's own ledger (the pool itself was right).

Beside the final bundle the client half's own suite (v2.6.198) has 745 passed and 1 failed, the one that compares its embedded copy of our guide with the new one.

## What the runs and the review taught
- **A case has to look at both sides.** My first cases for Eagle's Sight ended at *block succeeds* and never asked whether its minion then fought. At a table's pace it did not: the bleed's total, sent before the acting bot had
  heard of the attempt, took the attempt away at the other seat. One match of 75 with salubri showed it. Hence the gate `fought`, and those cases now wait for the strike.
- **Whoever waits for a word needs an answer to every way it may not come.** The old bot played the card at the announcement and could not miss it. The new one waits for the target's word, and lost it to silence, to a question nobody
  asked, to a hold, to a line that came late. The simulator shows none of these: nobody is silent there, and no line is late. The bench does, with a person in a seat and a script of what they say.
- **A line of a public card is not a leak.** CI's first run was red three times on a check I had changed wrongly: 148d reads lines sent to the table, where the name of a card in play belongs. Its old expectation is back.

## What main asked on 23 December
Four replies came while this was built, with client v2.6.196–v2.6.198. In this release: `tests/lines-ahead.json` is empty (main has examples of our four lines), and `tools/canary-root.sh` 1.0.1 fails on a name that is behind,
which it promised and did not do when nothing at all was ahead; the guide's sentence on the bookkeeping. On BOARD: a bot of its own process that was put out dials again, and four points on
`bot-gates.yml`. The read-only copies stay at v2.6.179; the root's canary reads v2.6.198.

## Unsure, each with a verdict
- *Checked now:* whether the acting bot can still go on before an attempt that a card allows has reached it. At a pace a bot's line leaves up to 200 ms after the word it waited for. The acting bot looks for it after each of its waits,
  and listens 0.8 s, once for each target, where the bleed would oust: the one place our bots play the card. Cases: late by 400 ms at the first target and after a bounce, before a modifier, after a person's word; the review's probe, up to 700 ms.
- *Checked now:* a person who acts may write both lines too. A bot whose attempt is refused waits, also when it held the verdict (195i); the silent prey's line is read from the acting seat whoever sits there.
- *Checked now:* the resignation's line with a Methuselah's name. No client version reads the line yet, no pattern in client v2.6.198 takes it for anything else, and the handoff says how to tell the two uses apart.
- *Carried:* a bot weighs the card after its bleed before "It resolves" has left its queue, on the pool it had before the prey fell (register 13.17, a judgement and not a rule: found when every bot waited for its phrase and 24 of
  the 240 parted). A person who acts and goes on over a silent prey (register 11.19's rest, handoff §1); two unlocked minions of one name before a combat (11.22); a person whose card lets them block another's action (11.23); a reduction between a
  modifier's two lines (11.24); two points of main's replies (BOARD). The play event settles the first three.
- *Dropped:* the acting one of two is the last to lock. That is wrong only if something else locks its twin between the announcement and the question, and the counter names the right one when they fight.
- *Dropped:* prices and forecasts that count two of one name as one. A price, not a rule.
- *Dropped:* the card may be spent on a target that was going to send the bleed on with its next card. The holder cannot know; a judgement, not a rule.
- *Dropped here:* the read-only copies in `bot/` stay at v2.6.179; to refresh them is a step of its own (STATUS, "Not yet consumed from main"). The canary runs against the root's v2.6.198 as well.
