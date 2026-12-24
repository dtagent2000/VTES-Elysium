# SPEC E — the joint pass over the whole library

*Draft of 22 December 2026 by the bot half, for the client half to shape. On 23 December, when the bot half took on the cards, sections 2, 3, 8, 9
and 10 were written anew, and section 4 says now who reads and when a lot is closed. What the client half's last reading asked for (plan, 7.8) stands in 5, 7 and 10. It builds on 5.2 of the plan and on what the first answer key showed (`bot/docs/reports/REPORT-answer-key-2026-12-22.md`).*

**In short.** Waves, by how much a card is played. A card is through when both halves read it from one entry, its sentences have been seen to
work on a bench, what it can do is offered at the table, and the bots play it (section 4). After each wave somebody who wrote none of it draws cards at random and reads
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
| | what | whose | state |
|---|---|---|---|
| 1 | Parts A to E say what is to be built, and each half could build from the other's | both | done on 23 December (plan, 7.8) |
| 2 | The answer key's wrong positions are right | bot | done in v0.7.1 |
| 3 | The generator writes the bots' old file out of the new one, equal on the 308 cards and 186 vampires (A, 8) | bot | dropped on 23 December: the whole library was read, and each reader that moves over is held against the old answers instead (A, 8) |
| 4 | `oust`, and rows 4 to 7 of part B, are in the rules file and taken by the server, the hotseat and the bots | client, then bot | before wave 2 |
| 5 | The event carries action cards (part C) | client | before wave 2 |

Wave 1 needs none of the last two: it is cards that both halves play today. Nor do the 64 cards of wave 2 that need no new effect.

## 3. The waves
Shares are of the copies in the 997 tournament decks since January 2024 (KRCG's archive of 11 November). *Lines* are printed lines in zero-vtes's definitions, played, used,
triggered and holding, library and crypt. *New effects* counts the effect words in the library's definitions that no earlier wave has, and in brackets the cards that need one. *Tested*
counts zero-vtes's positions about the wave's cards that no earlier wave has met, as its table of rulings names them.

| wave | library | crypt | after it | lines | new effects | tested | what it is for |
|---|---|---|---|---|---|---|---|
| **1** | the 308 of the V5 decks | their 186 | 69 % of the library copies, 41 % of the crypt | 742 + 98 | none | 352 (put once, with ten more) | Does the method hold? Every card has been read once, so what goes wrong here is the way of working |
| **2** | the next 125 by play | the next 58 | 90 %, 70 % | 287 + 93 | 80 (61 cards) | 201 | The cards people meet and our bots do not know |
| **3** | the next 134 | the next 142 | 95 %, 85 % | 358 + 171 | 78 (56 cards) | 207 | The same, a step further out |
| **4 …** | the other 722 that somebody has played | the other 645 | 100 % | 1,806 + 639 | 396 (344 cards) | 831 | Only on the owner's word |
| | 1,101 that no such deck has held | 791 | | 2,863 + 897 | 527 (488 cards) | 1,140 | The same |

**What the count says.** Waves 1 to 3 are 567 cards, 386 vampires and some 1,750 printed lines, and hold 95 % of what people put in their libraries. Half of wave 2 (64 cards) and more than half of
wave 3 (78) need no effect that our cards do not use already. After that the return falls: 722 cards share the last 5 %.

**So we propose to stop after wave 3 and look** (section 6), and to let the machine read the tail. A fact on which the text and the definitions agree is written, one on which they differ is
left out and asked about, and a card is read by hand on the day somebody brings it to a table. The owner decides that then, with the figures of three waves before him.

A wave is taken in lots of 20 to 30 cards that share effects, so that a word is built once and all its cards are read with it fresh in mind. Until its lot is closed the bot does not play a
card, and until the table offers it the helper shows its text.

## 4. A card's way through
| | step | who | done when |
|---|---|---|---|
| 1 | **Side by side.** The generator puts what the text reader, the definitions and any hand entry say of each line in one row | tool | the lot's differences are listed |
| 2 | **Verdicts.** Each difference is read against KRCG's text and the rulings by a reader that wrote none of the readings and is not told who said what | a reader agent of the bot half | each verdict names a sentence or a ruling |
| 3 | **The entry.** The generator writes the line; a sentence without a word gets one, or stays in `rest` | bot; a fault in the reader of the texts goes to the client half as a case | the schema passes, and every printed sentence stands in a line or in `rest` |
| 4 | **A case a sentence**, on the bots' bench: who holds what, what the table must hear, how the boards end. Then **the situation beside the usual one**: nobody fits, one lies there already, two are equal, the other side plays it, it is taken back | bot | red without the card (`--without`), red on the bytes before, green after |
| 5 | **The tested positions** that name the card | bot; as data for `test-rules.js` | each has its class, and a wrong one is mended before the lot closes |
| 6 | **The table offers it.** The helper asks who, at whom and when, shows what a card in play lets one do, and says what it does not know | client | its suite holds one play of the card |
| 7 | **The bots play it**: what it is worth to them, by a series, never by the entry | bot | it is played in the series, and no deck is the worse for it |

**A lot closes on steps 1 to 5**, and the next one may begin. **A card is through when 6 and 7 are done as well.** Each half does those in its own order and its own requests, no lot waits for them, and they are
counted at the wave's stop (section 5). **In every lot, and not only after a wave, whoever mended a card does not tick it off**: somebody else plays it first, on the bench or at a table.

## 5. The independent review after a wave
Three looks, by somebody who did none of the work and is given none of our reports.
1. **Two samples of 120 lines**, drawn by a seeded tool and read against the text and the rulings.
   *Where all witnesses say the same:* a mistake we share hides there. In November 6 of 60 such rows were wrong on our side.
   *Where one witness speaks alone:* there is no difference, so nobody else has read them. In wave 1 our library speaks beside the definitions; most cards of wave 2 it has never seen, and there an effect rests on the
   definitions and on our table of their words. The reader looks at the facts that one witness gives.
   Each sample has its own share and is held against the bars of section 6. When a wave has fewer than 120 lines of a kind, all of them are read.
   *Why 120 of each and not 60:* with one line in fifty wrong we go on 99 times in 100 (60: 97), and with one in seven wrong we stop 89 times in 100 (60: 77). With one in twenty wrong 120 lines still say *go on* 61
   times in 100. So the waves are added up as well, and the sum is read beside each of them.
2. **The answer key, drawn anew.** All tested positions about the wave's cards, sorted and judged as the first time, on the bytes *before* anything was mended for them.
   Each is run: a class given by reading does not count. New positions come with zero-vtes's next version, so its pin moves between waves and never inside one.
3. **A reader of the seams.** One fresh reviewer for both halves' code of the wave, looking only at where they meet: the entry and its two readers, the event and
   its two writers, the line a person reads and what the bot took it for.

**What is written down** after each wave is one page, `planning/WAVE-n.md`: how many of its cards are through (section 4), the figures of section 6, each with its uncertainty, what was wrong and why, and
what is changed for the next wave.

## 6. The stop between two waves
| | we go on | we read more before we decide | we stop and change the method |
|---|---|---|---|
| wrong lines in either sample of 120 | 6 or fewer | 7 to 12 | 13 or more |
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
| each lot | the soak: buttons at random against the bots (`client/elysium-soak-hotseat.js`) | the client's rig | a question nobody can answer, a wait that never ends |
| each lot | the whole pool, every card once at each level (`client/playtest/play-pool.js`) | the client's own code | a price paid twice, a card in the wrong place |
| each lot | **the questions, counted**: ordinary turns on the last version and on the new one (the client half puts this script beside the other two before the first lot) | the client's rig | a question where nothing was wrong. Every one that is new is read |
| each lot | **who heard it**: the gate `heard` over the bots' matches | the bots' simulator | a question no bot answered, a counter left open. The bar is 0 |
| each wave | a match by Claude in the human seat, against decks that hold the wave's cards | structured, then open | what a human is asked, and when; what a helper says about the card |
| each wave | **a match by the owner**, if he wants to | wherever he plays | whether it is a table he would sit down at again |
| from wave 2 | matches people play with bots, once they have said yes | elysium.cards | who wins: the one figure neither half has |

**The bot half runs the client half's three rigs itself**, with every lot. They are scripts in this repository, and a lot that had to wait for somebody else to start them would wait for the other half after all.

**The decks for wave 2.** The V5 decks do not hold its cards. Four or five tournament decks that people play much, built of cards whose lots are closed, become bot decks
beside the eighteen: they test the wave, and they are what a player would like to practise against.

## 8. Who does what
| | |
|---|---|
| the bot half | leads the pass: plans the lots, keeps the file and the list of verdicts, writes the cases, closes steps 1 to 5 and 7, writes the page after each wave |
| the client half | its reader of the texts, and the faults the pass finds in it; step 6 of every lot, in its own order; its own fields in thirty cards of the first file, and one helper that reads it; a word whenever a verdict looks wrong |
| reader agents | verdicts, a card at a time, from the text and the rulings; never the ones who wrote a reading |
| reviewers | fresh for each wave, one of another model than the leads |
| the owner | the order, the stops, the matches, and whatever the text does not settle |

A question of rules that KRCG's sources do not settle goes to the owner with the sentences in question, and the fact stays in `ask` until it is answered. Where we find
that a source of others is wrong, he gets the text to pass on.

## 9. What it takes
The first answer key gives a measure: 362 positions sorted, 201 cases and seventeen faults were one long day for one chat and its reviewers. Rounds 1 to 4 below are one chat each. Wave 2 is new
effects as well, and more like the V5 round in size. We will know better after the first lot, and say so then.

## 10. The first rounds of the cards (the bot half)
Each round is a chat, a request and a page of figures. The predictions are written down here before anything is counted.

**Round 1. The readings side by side** (step 2a).
- *What:* three askers, one a witness, and one table. `text`: the client half's functions, by the list in part A, 3.8; a draft has asked them about all 3,510 levels. `defs`: zero-vtes's definitions,
  through a table from their words to ours. `hand`: our library, through a table from its 264 keys to the forty words, which exists.
- *In which order:* first **the `use` lines** (172 on 119 of the cards, 37 on the vampires), with who, when, at what price, at whom and how often: what the client half's helpers need before anything else (its W21).
  Then what has one answer on every other line (level, player, requirement, price, target, place, replacement, direction, stealth), then the numbers with the price or the condition beside them, then the effects.
- *Done when* the differences on the 308 cards and 186 vampires stand in one list, counted by field and by witness; a fault planted in each witness is found; and the facts with one witness are counted.
- *We expect* most of them where our library never held the fact: who may play a card, whom it is for, what has to be there. Few in stealth, intercept and bleed, which have been read twice. Of the differences that
  are somebody's fault, most are ours, some are the reader's, and at most a handful the definitions'.

**Round 2. The verdicts.**
- *What:* each difference is read by somebody who wrote none of the readings and is not told who said what. Beside them the two samples of section 5, and **every one of the 209 `use` lines**:
  the reader of the texts has no function for them yet, so they stand on two witnesses at most, and they are the first thing a player will see of the file.
- *Done when* each difference has its verdict or stands in the list as open; the two shares of wrong lines stand beside the bars of section 6; your reader's faults have gone to you as cases; and ours are mended in a
  release, with a prediction and a footprint for each family.
- *We expect* six or fewer wrong lines of the 120 on which all agree: in November it was 6 of 60 on our side, before two readings more. Of the 120 where one witness speaks alone we expect more, between six and
  twelve, and most of them in our table from the definitions' words to ours and not in the definitions.

**Round 3. The file.**
- *What:* the generator, the schema and the check that writes the file again and compares. CI fetches KRCG's texts already; zero-vtes's definitions are fetched the same way, at the pin.
- *Done when* the bots' old file comes out of the new one, equal key by key on those cards *(dropped on 23 December: A, 8)*, and thirty cards have gone to the client half: drawn with a seed from the lines where something had to be translated, for
  the rest it can hold against its functions by machine.
- *We need by then*, from the client half, `sentences(text)` in the rules file, as it has promised (part A, 3.9). We have asked it to put the function for `h` beside it (part A, 2.7), and write that one
  ourselves if it would rather not.
- *We expect* some of today's keys to turn out to say two things at once. Fourteen are known (part A, 2.6).

**Between rounds 3 and 4: one helper reads the file**, on a scratch copy (the 24 cards of the client half's W22), and says what it lacked. A format with one reader is that reader's format, and until round 4 a change
in it costs little.

**Round 4. The bots read it**, one word at a time (part A, section 8), each with a case that has been seen to fail and with its old key deleted. *Done when* the old file is gone. *We expect* the same play in every match, but where
a verdict of round 2 has changed a card.

**Round 5 and on. Wave 2, in lots.**
- *The first lots* are the 64 cards that need no new effect: they show what a lot costs when nothing has to be built. Then the cards that become a minion in play (fourteen of those
  become vampires), which the client half waits for (its W23). Then the rest, by what they share.
- *Faults known today* go with their cards: thirteen in wave 2 and eight in wave 3, named in the head of `bot/docs/SWEEP-REGISTER.md`.
- *After each lot* four figures go into the wave's page (section 5): its lines, its differences, whose fault they were, and how many rounds it took.

**What a card round leaves alone.** It changes no judgement of the bots, builds no word for one card, and takes no card outside its lot. What it finds beside the road goes into a list.
