# The answer key — zero-vtes's tested positions put to our bench (22 Dec 2026, bot v0.7.0; the shared plan's step 2b)

*Registered before the first position was run; the results follow below it.*

## The question and how it is counted
How sure are our readings of the V5 cards *in play*? zero-vtes (Lionel Panhaleux's rules engine, MIT) tests its rulings one by one. Each test is a
position with a right answer. We put the same position to our bots on our own bench and compare.

- **Population:** the 362 tests at `f45ca17` whose ruling is about one of our 308 library cards (207 of them) or one of our 186 vampires (24
  of them). A test that only mentions a card of ours beside one that no deck of ours holds is not in it.
- **Each test gets one class.** *held*: a case of ours already holds the same sentence (named, and run again). *put*: a new case on the bench.
  *gap*: our register already says that the bot does not do it. *option*: the ruling only allows something our bot never does, so nothing it
  does can break it. *out*: the position needs a card or a role that none of our decks has.
- **The judge** is KRCG's text and the ruling the test cites, never the engine.
- **A position is wrong** when the bot does what the text or the ruling forbids, or leaves out what it demands. An option not taken is not wrong.
- **The bytes:** v0.7.0 (`d821b9ce`), before any correction of this round.

## Predictions
1. At most 5 % of the positions we can put (held and put) come out wrong. The bar in the shared plan (4.1) stands: over 10 % and the way we read
   cards does not hold.
2. The faults sit where two cards meet, or in a second round or a second block, not in a card's own sentence.
3. At most two of zero-vtes's answers contradict KRCG's text.

# Results

## The count (v0.7.0's bytes, the classes in `tests/answer-key.json`)
| class | tests | |
|---|---|---|
| put | 121 | a new case on our bench, right |
| held | 88 | a sentence of ours says the same already |
| **wrong** | **15** | thirteen faults; two of them show in two tests each |
| option | 60 | allows something our bots did not do; five of them are built now |
| gap | 4 | in the sweep register: 1.1 (closed now), 10.10, 11.6, 12.6 |
| out | 74 | needs a card or a role that no deck of ours has |

**Judged: 224 (put, held, wrong). Wrong: 15 = 6.7 %** (95 % interval 4.1–10.8 %).

## The predictions
1. **Missed.** 6.7 %, not at most 5 %. It is under the bar of 10 %, but the interval's upper end is not: the joint pass keeps measuring.
2. **Holds in the main.** Eleven of the fifteen sit where two cards or two effects meet (Delaying Tactics, Hedonism, Parijat, Weighted Walking
   Stick, The Sleeping Mind, two ousts at once), at a second block (Form of the Bat, One With the Land) or where a target changes before the
   action resolves (Fleetness, Mind Numb, Foreshadowing Destruction). Four are a card's own sentence or ruling: Dust Up [ani], Where the
   Veil Thins [OBL], Raven Spy's version, what Taste of Vitae counts.
3. **Holds.** No answer of theirs contradicts a card's text. At one point (two tests) it contradicts the rulings database, whose line on a
   fizzled action says that its cost "is paid"; the directors' posts it rests on say it is not ([LSJ 20090224], [ANK 20210124]), and so does
   our own R-44. The database's line is for its keepers to correct.

## What was wrong, and what the bots do now
| | before | now |
|---|---|---|
| The Sleeping Mind [DOM] | a vampire unlocked after the block's combat or by Majesty all the same | nobody unlocks before the action is over |
| Where the Veil Thins [OBL] | a failed attempt locked the blocker | it only pays the toll |
| Taste of Vitae | a vampire burned by aggravated damage counted as having lost nothing | the blood it had left counts |
| Weighted Walking Stick | burned counters for damage that Blood Rage or Soul Burn kept from being inflicted | burns none for it, and burns them for an additional strike too |
| Raven Spy, Murder of Crows | worked at the level of whoever had them | the version they were employed at, for good (R-47) |
| Parijat | the toll took the card just drawn for the forced attempt | the card that forces the attempt is replaced first |
| Foreshadowing Destruction [DOM] | kept its +3 when the bleed was sent on to a Methuselah with 10 pool or more | the 3 go, and the limited slot is free again |
| Delaying Tactics | said that a card in play "returns to my hand" | it stays in play, not called again this turn |
| Form of the Bat, One With the Land and what else lasts an action | a second block after Form of Mist found it spent | in force until the action ends, given afresh at each block (R-48) |
| Hedonism | Cats' Guidance unlocked before the queued combat | the queued combat comes first |
| Fleetness [CEL], Mind Numb, and every card with a target | took effect, or took its cost, on a target that no longer qualified | no effect and no cost (R-44) |
| Dust Up [ani] | was dodged | cannot be |
| Two seats ousted by one referendum | 12 pool for the Methuselah whose prey and grand-prey fell together | 6, for its own prey alone |

**Found beside the key, and fixed:** Eagle's Sight [AUS] looked for its blocker without reading the action's own terms (a minion barred from
reaction cards, a dearer card); a human's bounce left the bonus of Osvaldo Kühnemann or the Codex on the wrong target; Form of Mist kept
a stealth that counted against the first blocker alone.
**Options built because they were cheap:** a lone locked prince is asked when Second Tradition would let it block a rush or a burn; a stealth
card already on the vampire is reached for with none in hand; Obedience answers Deep Song; an ally blocks what only "vampires cannot
block"; three effects that a blocker gave come again at its second block.

## What the bench learnt about itself
- **Twelve of the new cases forbade a line in words no bot writes**, and could not have failed. `--grammar` refuses that since v0.7.0; it caught them
  here. Repaired, all twelve hold on v0.7.0 too, so the count stands.
- **Three stayed green with the card they were about taken away.** `test-v5-cards.js --without` is that check: 66 of 508 cases stay green without
  their card, and each of them says that nothing happens.
- **One case was wrong itself** (Eagle's Sight against Seduction: the term's line lacked its owner); it counted as our fault until then.
- **A word that stands on two levels of the data needs a reader on each**: the reader gate asks it now (`undodge`, an ally's and a strike's).

## For the shared plan
- The way we read cards holds, with a margin that is thinner than hoped. The faults are in the *rules between cards*, which is what the
  shared rules module is to hold once for all: an action's effects and how long they last, the target asked again as it resolves, the
  order of queued combats, unlocks and ousts.
- A card's own sentence was wrong four times in 224. Reading alone would have found those; the eleven others needed a position.
- The cost: 362 tests sorted, 179 cases written and 13 faults mended in a day by one chat; putting their positions in our terms was the most of it.
