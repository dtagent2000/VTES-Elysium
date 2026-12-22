# SPEC E — the joint pass over the whole library

*Draft of 22 December 2026 by the bot half, for the client half to shape. It builds on 5.2 of the plan and on what the first answer key showed
(`bot/docs/reports/REPORT-answer-key-2026-12-22.md`).*

**In short.** Waves, by how much a card is played. A card is through when both halves read it from one entry, its sentences have been seen to
work on a bench, and what it can do is offered at the table. After each wave somebody who wrote none of it draws cards at random and reads
them, the tested positions are put again, and a person plays. The bars that say *go on*, *read more* or *stop* are set now, not then.

## 1. What the first answer key teaches this pass
The bots' readings of the 308 V5 cards, read clause by clause, were put to 362 tested positions of zero-vtes. 232 could be judged; **19 were
wrong, 8.2 %** (5.3 to 12.4 %). That lies in the band where the plan says *read more before deciding*, so we read what the nineteen were:
- **Fourteen were rules between cards**: how long an effect lasts, a second block, a target that changed, the order of two combats. Reading a card
  alone cannot find those. They call for positions, and for writing the rule once (part B).
- **Five were a card's own sentence or ruling**, 2.2 % of what was judged. Clause-by-clause reading holds.

**And what the other half met in our bots the same week** (22 December, bot v0.7.2). In 36 games at five seats with the V5 decks 48 questions had gone unanswered: the acting bot asked, and no bot had heard. 46 of
them were one line, a recruit that needs no Discipline, which one pattern did not know. It had been so since those allies were built (v0.7.0), with every suite green: every test asked what a
bot *says* and none asked who *hears* it. It is counted now, in every series, and the bar is 0.

So the pass keeps the way we read and changes three things: **the rule rows a wave leans on are in the shared file before the wave begins**, **every
wave is put to tested positions, not only read**, and **whoever mends a card is not the one who judges it**: the first count was 15 of 224, and two
independent reviewers who ran what had only been read found four faults more. Twelve of 226 tests sorted by reading stood in the wrong class.

## 2. Before it starts
| | what | whose |
|---|---|---|
| 1 | Parts A to D say what is to be built, and each half could build from the other's | both |
| 2 | The generator writes the bots' old file out of the new one, equal on the 308 cards and 186 vampires (A, 8) | bot |
| 3 | The rows 4 to 7 of part B are in the rules file, with `oust` taken by the server, the hotseat and the bots | client, then bot |
| 4 | The event carries action cards (part C) | client |
| 5 | The answer key's wrong positions are right: done in bot v0.7.1 | bot |

## 3. The waves
Shares are of the copies in the 997 tournament decks since January 2024. *Tested* counts zero-vtes's positions about the wave's library cards.

| wave | library | crypt | after it | tested | new effects | what it is for |
|---|---|---|---|---|---|---|
| **1** | the 308 of the V5 decks | their 186 | 69 % of the library copies, 41 % of the crypt | 362 (put once) | none | Does the method hold? Every card has been read once, so what goes wrong here is the way of working |
| **2** | the next 125 by play | the next 58 | 90 %, 70 % | about 195 | some 170 | The cards people meet and our bots do not know |
| **3** | the next 134 | by play | 95 % | to be counted | to be counted | |
| **4 …** | on down the list | | | | about one a card | Only on the owner's word. Until a card is through, the helper shows its text and the bot does not play it |

A wave is taken in lots of 20 to 30 cards that share effects, so that a word is built once and all its cards are read with it fresh in mind.

## 4. A card's way through
| | step | who | done when |
|---|---|---|---|
| 1 | **Side by side.** The generator puts what the text reader, the definitions and any hand entry say of each line in one row | tool | the lot's differences are listed |
| 2 | **Verdicts.** Each difference is read against KRCG's text and the rulings by a reader that wrote none of the readings and is not told who said what | a reader agent of either half | each verdict names a sentence or a ruling |
| 3 | **The entry.** The generator writes the line; a sentence without a word gets one, or stays in `rest` | the half whose field it is | the schema passes |
| 4 | **A case a sentence**, on the bots' bench: who holds what, what the table must hear, how the boards end. Then **the situation beside the usual one**: nobody fits, one lies there already, two are equal, the other side plays it, it is taken back | bot | red without the card (`--without`), red on the bytes before, green after |
| 5 | **The tested positions** that name the card | bot; as data for `test-rules.js` | each has its class, and a wrong one is mended before the lot closes |
| 6 | **The table offers it.** The helper asks who, at whom and when, shows what a card in play lets one do, and says what it does not know | client | its suite holds one play of the card |
| 7 | **The bots play it**: what it is worth to them, by a series, never by the entry | bot | it is played in the series, and no deck is the worse for it |

Steps 1 to 5 are one round for a lot; 6 and 7 may follow in the next. Each half closes its own steps in its own requests. **In every lot, and not only after a wave, whoever mended a card does not
tick it off**: somebody else plays it on a table first.

## 5. The independent review after a wave
Three looks, by somebody who did none of the work and is given none of our reports.
1. **A sample of what everybody agrees on.** 120 lines drawn by a seeded tool from those where all witnesses say the same, read against the text and the
   rulings. That is where a mistake we share hides: in November 6 of 60 such rows were wrong on our side. Why 120: if one line in fifty is wrong we
   go on 99 times in 100, and if one in seven is wrong we stop 93 times in 100.
2. **The answer key, drawn anew.** All tested positions about the wave's cards, sorted and judged as the first time, on the bytes *before* anything was mended for them.
   Each is run: a class given by reading does not count. New positions come with zero-vtes's next version, so its pin moves between waves and never inside one.
3. **A reader of the seams.** One fresh reviewer for both halves' code of the wave, looking only at where they meet: the entry and its two readers, the event and
   its two writers, the line a person reads and what the bot took it for.

**What is written down** after each wave is one page, `planning/WAVE-n.md`: the figures of section 6, each with its uncertainty, what was wrong and why, and
what is changed for the next wave.

## 6. The stop between two waves
| | we go on | we read more before we decide | we stop and change the method |
|---|---|---|---|
| wrong lines in the sample of 120 | 6 or fewer | 7 to 12 | 13 or more |
| wrong among the judged positions of the wave | under 5 % | 5 to 10 % | over 10 % |
| sentences left in `rest`, and cards with code of their own | falling from wave to wave | level | rising |
| faults that players report on cards that are through | under one in a hundred cards | | one in twenty |
| what a card costs us in rounds | falling | level | rising two waves running |

**The two things that would turn the whole plan round** are asked at every stop (plan, 4.1): more than one in ten of the tested positions wrong on cards that
are through, or a client where every step is enforced anyway. Then an engine that is already finished is the better ground.

**Reading more** means what section 1 did: every wrong one read for its cause, and the cause changes the way of working before the next lot. A wave does not
begin while the answer is open.

## 7. The playtests
| after | what | where | looks for |
|---|---|---|---|
| each lot | 240 matches between bots, and 15 with each V5 deck | the bots' simulator | faults: a card that hangs, a pool that does not add up |
| each lot | the soak: buttons at random against the bots | the client's rig | a question nobody can answer, a wait that never ends |
| each lot | the whole pool, every card once at each level (`client/playtest/play-pool.js`) | the client's own code | a price paid twice, a card in the wrong place |
| each lot | **the questions, counted**: ordinary turns on the last version and on the new one | the client's rig | a question where nothing was wrong. Every one that is new is read |
| each lot | **who heard it**: the gate `heard` over the bots' matches | the bots' simulator | a question no bot answered, a counter left open. The bar is 0 |
| each wave | a match by Claude in the human seat, against decks that hold the wave's cards | structured, then open | what a human is asked, and when; what a helper says about the card |
| each wave | **a match by the owner**, if he wants to | wherever he plays | whether it is a table he would sit down at again |
| from wave 2 | matches people play with bots, once they have said yes | elysium.cards | who wins: the one figure neither half has |

**The decks for wave 2.** The V5 decks do not hold its cards. Four or five tournament decks that people play much, built of cards that are through, become bot decks
beside the eighteen: they test the wave, and they are what a player would like to practise against.

## 8. Who does what
| | |
|---|---|
| the two leads (one chat a half) | plan a lot together in its request, own their fields and their code, close their steps |
| reader agents | verdicts, a card at a time, from the text and the rulings; never the ones who wrote a reading |
| reviewers | fresh for each wave, one of another model than the leads |
| the owner | the order, the stops, the matches, and whatever the text does not settle |

A question of rules that KRCG's sources do not settle goes to the owner with the sentences in question, and the fact stays in `ask` until it is answered. Where we find
that a source of others is wrong, he gets the text to pass on.

## 9. What it takes
The first answer key gives a measure: 362 positions sorted, 201 cases and seventeen faults were one long day for one chat and its reviewers. Wave 1 is mostly side-by-side
reading, two to four rounds a half. Wave 2 is new effects as well, and more like the V5 round in size. We will know better after the first lot, and say so then.
