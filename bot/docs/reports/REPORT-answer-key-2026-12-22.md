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
| put | 124 | a new case on our bench, right |
| held | 89 | a sentence of ours says the same already |
| **wrong** | **19** | seventeen faults; three of them show in two tests each, one test shows two |
| option | 57 | allows something our bots did not do; five of them are built now |
| gap | 4 | in the sweep register: 1.1 (closed now), 10.10, 11.6, 12.6 |
| out | 69 | needs a card or a role that no deck of ours has |

**Judged: 232 (put, held, wrong). Wrong: 19 = 8.2 %** (95 % interval 5.3–12.4 %).

My own count was 15 of 224, 6.7 %. Two independent reviewers read the sentence of all 362, drew 30 and then 12 at random and ran the doubtful
ones: 14 tests stood in the wrong class, four of them faults in play that I had filed as right, as held, as an option or as not ours. The fourth
(whose Shilmulo Tarot is) I had mended and not counted; no deck of ours gets there, but the bot did what the text forbids.

## The predictions
1. **Missed.** 8.2 %, not at most 5 %. It is under the bar of 10 %, but the interval's upper end is not: the joint pass keeps measuring.
2. **Holds in the main.** Fourteen of the nineteen sit where two cards or two effects meet (Delaying Tactics, Hedonism, Parijat, Weighted Walking
   Stick, The Sleeping Mind, two ousts at once, a dodge against Catatonic Fear or Kiss of Cathari, Puppet Master and an oust), at a second
   block (Form of the Bat, One With the Land) or where a target changes before the action resolves (Fleetness, Mind Numb, Foreshadowing
   Destruction). Five are a card's own sentence or ruling: Dust Up [ani], Where the Veil Thins [OBL], Raven Spy's version, what Taste of Vitae
   counts, whose the Shilmulo Tarot is.
3. **Holds.** No answer of theirs contradicts a card's text. At one point (two tests) it contradicts the rulings database, whose line on a
   fizzled action says that its cost "is paid"; the directors' posts it rests on say it is not ([LSJ 20090224], [ANK 20210124]), and so does
   our own R-44. The database's line is for its keepers to correct.

## What was wrong, and what the bots do now
| | before | now |
|---|---|---|
| The Sleeping Mind [DOM] | a vampire unlocked after the block's combat or by Majesty all the same | nobody unlocks before the action is over |
| Where the Veil Thins [OBL] | a failed attempt locked the blocker, and one that stood paid no toll | nobody is locked; an attempt that stands pays, or is resigned and pays nothing |
| Catatonic Fear [PRE], Kiss of Cathari | a minion that dodged took the damage after the combat, or was stunned | neither |
| Puppet Master [DOM] | a lent vampire stayed for good when its Methuselah was ousted | it leaves the game when it should go back |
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
| Shilmulo Tarot | gave its cards to a bearer of any clan | to a ready Ravnos |
| Two seats ousted by one referendum | 12 pool for the Methuselah whose prey and grand-prey fell together | 6, for its own prey alone |

**Found beside the key, and fixed:** Eagle's Sight [AUS] looked for its blocker without reading the action's own terms (a minion barred from
reaction cards, a dearer card); a human's bounce left the bonus of Osvaldo Kühnemann or the Codex on the wrong target; Form of Mist kept a stealth
that counted against the first blocker alone. The review added: after Form of Mist a bounced bleed went on at the seat that had bounced it; what a
card gave an action leaked into the next action of the same vampire; a queued combat had no acting side, so each of its steps waited out the
safety net (11 s); Theo Bell's own rush was told with his crypt group in the card's place, and the rushed bot heard no rush at all; a Marked Path
or Shadow Cast was reckoned with on a hunt and burned for an equip, though both are directed at nobody; the bleed after a bounced one was taken
for a bounce as well. An action that puts a card on a minion of mine or employs an animal through a card (Biothaumaturgic Experiment) asked my
prey alone for a block, not my predator as well.
**A second game at one table** would have begun with what the first one left, though our own rule (L-95) has long said that it does not: Fame, Pentex,
the hand a bot had seen, a debt for a card fetched from the last library, the last counter's stealth. The server tells the first turn before it deals,
and in between a War of Ages of the last game asked for a pool. A new game drops all of it now, as it starts and as it deals. Nobody has met this: today
a room plays one game, and on one screen the client seats new bots each time. It is ready for the day a room plays two.
**Options built because they were cheap:** a lone locked prince is asked when Second Tradition would let it block a rush or a burn; a stealth
card already on the vampire is reached for with none in hand; Obedience answers Deep Song; an ally blocks what only "vampires cannot
block"; three effects that a blocker gave come again at its second block.

## What it changes in play
The simulator's 240 matches of the four starter decks, the same seeds on v0.7.0 and v0.7.1: 230 play the same, ten part ways, each read at its
first different row. Six: Nosferatu's ally is asked for a block under Ventrue's Daring the Dawn, which bars vampires only (it blocks in two).
Two: a lone locked prince is asked at a rush, and declines. One: a referendum ousts two seats at once and 6 pool are gained, not 12; another
seat wins. One: Foreshadowing Destruction loses its 3 as the bleed is sent on. In one more match the play is the same and the score is not: a victory
point goes to the seat whose prey fell with it.

## What the bench learnt about itself
- **Twelve of the new cases forbade a line in words no bot writes**, and could not have failed. `--grammar` refuses that since v0.7.0; it caught them
  here. Repaired, all twelve hold on v0.7.0 too, so the count stands.
- **Three stayed green with the card they were about taken away.** `test-v5-cards.js --without` is that check; what stays green without its card
  must say that nothing happens.
- **Nine more never reached the position they judged** (the review): the vampire was locked, had no blood to spare or needed no card, so "it does
  not happen" was true of any bot. Each now wants the line that shows the position arose. `--without` also takes a vampire's own text away: 73
  of 605 stay green, each to say that nothing happens.
- **Lines and results say nothing about time.** Every case of a queued combat was green while it ran on the safety nets. A case fails on a net now;
  that found Theo Bell too.
- **A class given by reading is a guess**: 12 of the 14 wrong classes were "held", "an option" or "out", none of them run.
- **Nobody had tested a second game.** Each round had added a field or two to the deal's reset by hand (L-95). `--newgame` lets the same bots play
  every position twice and wants the same lines, then holds every field against a fresh bot's. On v0.7.0 they played 16 of 571 positions
  differently the second time (the 41 others are wrong there the first time already); now none of 612.
- **One case was wrong itself** (Eagle's Sight against Seduction: the term's line lacked its owner); it counted as our fault until then.
- **A word that stands on two levels of the data needs a reader on each**: the reader gate asks it now (`undodge`, an ally's and a strike's).

## For the shared plan
- The way we read cards holds, with a margin that is thinner than hoped. The faults are in the *rules between cards*, which is what the
  shared rules module is to hold once for all: an action's effects and how long they last, the target asked again as it resolves, the
  order of queued combats, unlocks and ousts.
- A card's own sentence was wrong five times in 232. Reading alone would have found those; the fourteen others needed a position.
- **The one who mends a card is not the one who judges it.** Both numbers above are mine and the reviewers'; the joint pass plans for that.
- The cost: 362 tests sorted, 201 cases written and seventeen faults mended in a day by one chat and its reviewers; putting their positions in our
  terms was the most of it.

# The second part: what the other half met in our bots (v0.7.2)

The client half read our cards and played against v0.7.0 (its reply of 22 December, *read the card*, in client v2.6.195). Its list of ten faults and its
two asks were put to the bench, and then the bench was asked a new question: **does anybody hear what a bot says?**

## Predictions (written before the simulator's 240 matches were played on v0.7.2)
1. At most 15 of the 240 matches of the four starter decks part from v0.7.1. Each first difference is one of these: a late line on the counter of an old
   combat, the rescue of a vampire marked by Fame, a count of a pile after a shuffle, or a second seat that got its own time to answer.
2. The new gate `heard` counts 0 in them, and 0 in 240 matches at five seats with ten decks.
3. No deck plays better or worse for it. These are rules and hearing, not judgement.

# Results of the second part

## The predictions
1. **Holds, and by more than I said**: none of the 240 parts from v0.7.1. The four starter decks recruit nobody who needs no Discipline, and no title was contested there.
2. **Missed at first.** Over ten decks at five seats one question had gone unanswered and nine matches carried a flag from the strike checker. Three causes: the predator was
   never asked when the prey had blocked with Under Siege, a card in play that is printed as an action and was read as an action of the prey's; a bot whose Pass stood
   behind the table's chat was cut off by the clock; and the checker did not know a prevention that lasts the round (Rolling with the Punches), so that fault was its own. Since then
   both counts are 0 in all 240.
3. **Holds.** 3 of those 240 have another result, and no deck's victory points move by more than 0.03 a match (paired standard error 0.03).

## What was wrong, and what the bots do now
| | before | now |
|---|---|---|
| Nine allies that need no Discipline (War Ghoul and its like) | recruited without anybody being asked for a block | asked like any other action |
| The rescue of another Methuselah's vampire | the vampire rose as the rescue was announced | an action: its Methuselah may block it, and it rises when the action succeeds |
| Two vampires with one title | both voted with it | nobody has it while they contest it: each pays 1 blood in its unlock phase or yields |
| A late last line on the counter of a combat that was over | opened the counter again (29 of 257 combats on the bench), and once called off a block at somebody else's action | dropped |
| "Blocked. Combat begins." after Obedience | said, though no combat came | not said |
| A block of an action by a vampire in torpor | a combat | the blocker locks, and no combat begins |
| A term for one kind of minion ("allies get −1 intercept") | read as a term for all, or not at all | binds those minions, and lowers an attempt that already stands. From a person it stays on that person's side of the counter, where the client has it |
| An action that its own side calls off in the middle of the combat | the bot fought on | the combat is over at whatever step it stands |
| A title gained by a card (Regent, Toreador Justicar) | the printed title came back when the card was burned | is lost for good [advanced:5.8.1] |
| The predator, after a prey that had taken its time | had what was left of the prey's clock | has a clock of its own |

The other three of the ten wait, each with its reason: the handoff's section 3.

## What nobody had heard
In 36 games at five seats 48 questions of an acting bot had been answered by nobody, 46 of them those recruits, with every suite green. Every test asked what a bot *says*; none asked
whether the bot across the table takes it in. The gate `heard` asks it of every series now. In the pair of 240 the questions about a recruit went from 466 to 1,115.

## What it changes in play
143 of the 240 five-seat matches part from v0.7.1. In at least 128 the first difference is a recruit somebody is asked about; two are a rescue, the others a contested title or a counter's last line. Two
barons of Pittsburgh met in seven of the matches.

**And it showed something about judgement:** asked or not, no bot ever blocks a recruit. 0 of the 376 its intercept reached, against 137 of 327 equips. The weight of that class can hardly reach
the bar, whoever recruits (register 13.10). A rules round does not move a weight; the next round about judgement should begin there.

## What the first cut got wrong, and who saw it
A reviewer who had not seen the work ran it: 23 findings. Two were faults I had just made, and no test of mine could have shown them:
- **A rushed vampire's strike never reached the counter.** I had taught a bot to leave a counter alone that its opponent had closed, and it took the close of the *block* before the combat for
  that. In 50 matches at a table's pace 0 of 187 rushed vampires wrote their strike; now 183 do, and the four others play Pass Through Shadow. The bench plays without a pace, so the lines came in
  another order there. The new case has a person's pace.
- **A person's "allies get −1 intercept" would have counted twice** with the client that goes in first: it raises that person's stealth because the bots did not read the line, and now they did. Each half's test was green.

A second and a third reviewer read the mends and found four more things, all small: a combat that was called off still ran its press step, its last step or an additional strike to the end, and one of the
checks had become too kind. What is called off now gives its place back as if a later combat had taken it, so every step stops at the wait it wakes from. Nobody new has read that last change; it is tested at ten steps.

The checks learnt from the first review too. The strike checker flagged seven rounds in those 50 matches: six were prevention it did not know (Touch of Valeren played by another vampire, Blood Rage against a weapon), and one was a fault
older than this round, two bots that block one bleed when one of them plays Eagle's Sight (register 11.20).
