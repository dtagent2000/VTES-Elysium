# The V5 library — every card of the 18 V5 decks, read and played (22 Dec 2026, bot v0.7.0; RULINGS D-150)

The round's details (HARNESS "One place for each fact"): what zero-vtes changed, what was built, what the card-by-card reading found,
what was measured, what is left and why. The plan is `specs/spec-v5-complete-2026-12-22.md`; the new lines a bot writes are in
`handoffs/HANDOFF-to-main-2026-12-22-v0.7.0.md`.

## In numbers
| | 28 Nov (v0.6.245) | 22 Dec (v0.7.0) |
|---|---:|---:|
| V5 library cards the bots play (of 308; `CARDS.md`) | 212 | 308 |
| read clause by clause against KRCG's text | 126 | 308 |
| with a gap left (an option not taken, a display, a human's card: below) | — | 27 |
| V5 vampires with a text of their own that are modelled (of 76) | 25 | 76 |
| V5 decks with a strategy line of their own | 5 | 18 |
| V5 decks in the registry the client's menu reads | 5 | 18 |
| open entries in the sweep's register of problems | 135 | 109 |

## What zero-vtes changed (read at `f45ca17`, 18 Dec; our pin was `f9f227f`)
Every non-banned card is defined now (2,372 library cards, 2,120 at the pin, and 1,820 vampires), the definitions are exported as
JSON, 6,299 rulings are tracked in one file, and the project has a table of its own on the web, a stronger bot and a page on Elysium. We took the export
as the second reading for our numbers (`zero-defs.js` reads it; the stealth / intercept / bleed family agrees on 945 rows, 894
before) and the rules digest as a reading list. KRCG's text and the rulings decide, and nothing of theirs is in our code or at run time (D-83, D-125, D-129).

## What was built
- **The card engine** (`elysium-bot.js`, the block after the class; ARCHITECTURE "The card engine"). Action cards share one pipeline
  (a finder per effect, one announce line, the target's window, its comply, the effect at resolution); what a modifier asks of the
  table goes out as a line of its own just before the announce, so every bot has read it before its window opens; allies are minions with
  life (they bleed, rush, block, strike and burn a card); each seat pays for what it owes itself, and a human is told in chat.
- **115 new library entries, 27 corrected; 39 new vampires' texts, 12 completed.** The rest of the 308 were right as they stood.
- **The bench** `test-v5-cards.js`: 411 cases for 235 cards on the abstract table (179 of the 308 library cards and 56 vampires), the
  bot's 43 new line shapes with an example each. The other 129 library cards are named in the suite's tests or played by
  the scenario bench (`--missing` lists them, and none is without). The canary holds one example of each line against main's grammar.
- **The strategy** of the 13 decks that had none (`DECK_STRATEGY`), read against the publisher's one-page guide where there is one
  (the four Paths have none: read from their cards).
- **The 13 decks in the registry** (`gen-precon.js --embed`; D-108's three conditions hold for all 18).
- **The hand keeps moving** (`_v5FlowIdx`): with nothing dead in hand the discard phase throws the card that has waited longest for a
  use that did not come. Every deck does it, the finished ones too (measured below).
- **32 register entries closed**, the two active ones (8.3, 11.1) and every one a V5 deck's own play missed among them; the egress
  review added one (10.27), the client side's findings of 22 Dec five (4.26–4.28, 9.15, 11.18).
- **The seventh series gate**, `ana-req.py`: every card a vampire played, action cards and political cards too, is held against what it
  asks of that vampire.

## What the reading found and corrected
Each is built and has a case on the bench or in the suite. Cards of the finished decks are marked °.
- **Actions**: an action through the same card in play or the minion's own text once a turn (rulebook 6.1.6); a card action's cost is
  not paid when it is blocked; an acting minion that leaves the ready region ends the action; Obedience, action terms that hold until
  after the combat; Rebel; Spying Mission's bank° leaves no room for a reaction [LSJ 19980105] and all copies burn at once [ANK
  20200609]; Perfectionist° on real reactions only; Warsaw Station° at the announce; Organized Resistance by a baron for another Anarch.
- **Blocks**: a blocker that failed may try again when the bleed comes back [ANK 20171017]; a bounce's new target may send the bleed on
  (register 4.6); blocking by reach; allies wake and block (On the Qui Vive°, Shadow Sentinel [OBL]); Revelations [AUS] is undirected
  and both neighbours are asked (11.1).
- **Combat**: a combat ordered by an action begins after its resolution, at most one, none if the action ended early [LSJ 20090826];
  Hunting the Quarry's new round after the presses [RTR 20030519]; Taste of Vitae° in the end-of-round step, after the presses, for the
  blood lost in every pair of the round; the every-round damage and the strike's are one block (a prevention that names no source covers
  both; Carrion Crows°); a weapon's maneuver chooses its strike°; Sculpt the Flesh; Morbidity;
  Rage of Apedemak; Target Vitals; Rolling with the Punches; Weighted Walking Stick; Hunger of Marduk on additional strikes; Taste of
  Vitae never from an ally; a retainer's life; Claws of the Dead beside a strike card that costs blood; allies' own strikes, maneuvers
  and prevention.
- **Politics**: the caller's bar on other sects' votes; Absolute Tyranny; a voter's count by its own rule when it burns a card; the pool
  a prey burned to a referendum counts for the caller's vampire; a failed referendum is still a successful action; Delaying Tactics never
  on an automatic pass; a cancelled referendum costs nothing; titles any number may hold; abstaining when the vote cannot matter.
- **Cards in play**: one hunting ground a vampire a turn°; every blood gain stops at the capacity°; Fame° bills every Methuselah;
  Information Highway° at once; a burned minion's cards go to their owners at once; cards removed from the game are not in the ash heap;
  a stunned minion locks with a counter; one vehicle a minion°; Puppet Master, Sculpt the Flesh and Banishment on another seat's vampire;
  Anarch Free Press; Powerbase: Montreal stolen; War Ghoul and The Vozhd of Sofia fed.
- **Requirements**: a Path card needs a vampire of that Path; a title, a sect, a capacity asked in every finder.
- **A master with no vampire to go on** (Blood Doll°, Vessel°) no longer ends the master phase.

## Rules settled on the way
A queued combat [LSJ 20090826]; an action's cost and a cancelled referendum; Nonu Dis once a master phase; the voter's rule kept
as the owner ruled it (against, when my prey gains more than I do); a political card's own vote belongs to the Methuselah who
controls the caller; damage inflicted at one moment is prevented and applied together (advanced rules 4.4.5); the end-of-round step
follows the presses (rulebook, 7. End of Round); a weapon's maneuver is its strike (rulebook, Determine Range).

## Measured
**A trap first.** `elysium-bot-sim.js --seatings random --matches N --seed s` plays N matches on ONE deal (only the seats move). A series
that wants N deals takes `--bench none` or `--seeds`. Every earlier reading of this round made without it was thrown away: four switches
that did nothing had shown differences of up to four standard errors.

**The method**: a coin per seat and factor inside each match (each bot has the change or not), 760–830 matches over 13 pods of four
decks, a regression on deck, table and seat. The null control (four switches that do nothing) stayed within two standard errors.

| change | VP a match | standard error | kept |
|---|---:|---:|---|
| the flow discard | +0.13 | 0.05 | yes |
| the flow discard two turns earlier | 0.00 | 0.05 | no |
| cards that waited are played for the draw | −0.03 | 0.05 | yes (0.09 a turn: cards no deck ever used are played) |
| a rush ally priced by its fists | +0.02 | 0.05 | yes (the Tzimisce's allies come into play) |
| a body kept home for a bounce at any bleed, not at 2+ (D-50) | 0.00 | 0.05 | no: the owner's rule stands |
| hecata, pathpower, pathcathari without the grinding quota | +0.20 | 0.07 | yes (two samples) |
| other axes for ten decks | −0.01 | 0.05 | no |

**The decks at these tables** (2,688 matches of the last bench, VP a match, ±0.03 to 0.12): malkavian 1.9 · gangrel 1.7 · banuhaqim 1.7 ·
ministry 1.5 · pathpower 1.3 · ventrue 1.2 · brujah 1.1 · ravnos 1.1 · lasombra 1.0 · toreador 1.0 · tremere 0.9 · tzimisce 0.8 ·
pathcaine 0.6 · nosferatu 0.6 · pathdeath 0.5 · hecata 0.5 · salubri 0.4 · pathcathari 0.4. A deck's number says what bots do to each other,
not what the list is worth: the Path of Caine takes a vampire down in every third combat and has few cards that turn that into pool; its
diablerie waits for the owner (O-15).

**The requirement audit**: 84,416 cards played by a vampire in the 840 matches of the 14 smokes at 60 deals a deck, none against its
discipline, clan, sect, Path, title or capacity.

## Predictions
1. The four starters' 240 passes every gate; their play moves (the flow discard, the corrections marked ° above) and every kind of move
   has its reason below. *Observed:* seven gates of seven, 8,894 of 8,894 combat rounds paired, all 240 matches played differently (the
   discard alone moves every hand). VP a match before and after, paired: malkavian 1.61 → 1.58, nosferatu 0.60 → 0.51, tremere 0.55 →
   0.70, ventrue 1.24 → 1.20, each within two standard errors (0.09–0.12; all four seats play the new rules, so they gain nothing on each
   other). A match is a round shorter and takes 32 minutes at the client's pace, 39 before.
2. The 14 smokes pass every gate. *Observed:* 14 of 14 in the gate run (15 matches each), and 14 of 14 at 60 deals a deck (840 matches,
   before the release's last change: two masters' look ahead and the last stand's referendum).
3. No V5 card is unseen in the ledger's sims. *Observed:* all 308 seen, in those 840 matches and 240 more with the two decks
   that hold the rarest (Codex of the Edenic Groundskeepers 3 times in 180 matches, Día de los Muertos 11).

**A card that was held and never played.** Over 120 matches the Path of Power's Día de los Muertos ("the first referendum a Sabbat vampire you
control calls on this turn passes automatically") waited in hand 186 times and was played 0. Its plan asked what the vampire would call
anyway, at the table's odds; the card is for the referendum the table would vote down. It asks twice now, with the card and without, and a
referendum's chance is 1 while the card is in play. On the same 120 deals it was then played 3 times, and in the last 180
matches 11 times: nine carried a referendum that the vote could have stopped, one prey fell to a bleed first, and one was wasted -- the only
caller was then kept at home by the last stand. So Día and Piper now ask first whether the vampire they count on will act at all, and a
referendum that would take the prey out goes before the last stand. Día waits when no political card is in hand or the votes are there without it (what the referendum gains is set against the
action it replaces: a bleed at its amount and my hit rate, anything else at 1 pool). The first Sabbat vampire that calls takes the
certainty; the key order (`keyLast`) gives the political cards to the best caller. The other masters that wait (Piper, Frontal Assault,
Week of Nightmares) wait for a reason their text gives.

## Read backwards from the ousts (D-152)
A mean VP says that a deck loses, not why. `ana-hindsight.py` asks two questions of the 840 matches of the wide smokes (bytes before this
change): what was in hand when a bot went out, and what did the others do while their prey stood within reach?

| my predator needs | own turns | end in my oust | with a bounce or a reducer in hand |
|---|---:|---:|---:|
| half a turn or less | 3,092 | 48 % | 47 % |
| up to 1 turn | 2,836 | 18 % | 18 % |
| up to 1.5 turns | 2,478 | 10 % | 9 % |
| up to 2 turns | 2,127 | 8 % | 7 % |

The answers in hand saved nobody: in 1,060 ousts by a bleed (1.26 a match) one was in hand with three or more alive. In 295 the plan had kept
nobody at home; in 480 a body that was up had blocked an earlier bleed, in 61 another action, and the next bleed met nobody; in 139 one
answer had been played already; 85 had a body at home that could not help. On the other side a prey at 1 pool fell in 62 % of the turns
with three ready vampires, 46 % at 2 pool: vampires hunted by choice 980 times while it stood at 2 or less, and 209 bleeds that would have
taken it out were blocked with stealth in hand that beat the counter, because it might be outbid.

**The last stand** (`lastStand`): with the predator within a turn and a half of taking me out, the last body that can play the answer stays up
(not with a wake in hand, not when the prey can fall this turn to the bleeds left or to its own referendum), is not spent on blocking an action that is no bleed, sends a bleed on
rather than block it when that leaves it unlocked and another can follow, and keeps the last bounce through a bleed of 1.
**The kill turn** (`killTurn`): when what my unlocked bodies can still land reaches the prey's pool, nobody hunts by choice, a bleed goes before
any other action but a referendum or a pool action, and stealth that beats the counter is spent on the bleed that takes the prey out.

Predicted first, then measured by coin over 2,688 matches (14 tables of four, eight coins a bot, standard error 0.025 VP a match):

| rule | predicted | VP a match |
|---|---|---:|
| no hunt of choice on a kill turn | +0.03 to +0.10 | +0.10 |
| the only answer is not spent on another action's block | 0.00 to +0.04 | +0.05 |
| the last bounce waits out a bleed of 1 | 0.00 ± 0.04 | +0.05 |
| a bounce that does not lock before a block | 0.00 to +0.05 | +0.03 |
| stealth on the bleed that takes the prey out | +0.02 to +0.06 | +0.02 |
| a bleed before any other action | 0.00 to +0.04 | +0.02 |
| the last body with an answer stays up | +0.03 to +0.10 | +0.02 |
| *not built:* a master that costs pool waits near the end (O-52) | 0.00 to +0.05 | −0.02 |

The 840 matches with both rules in place: a prey at 1, 2 and 3 pool falls in 69, 55 and 48 % of the turns with three ready vampires (62, 46 and
42 before), nobody hunts by choice while it stands there, and 22 lethal bleeds are stopped with such stealth in hand, not 209. The body kept
up lowers the share of the first row from 48 to 44 % where only one side of a coin has it (predicted 42): the predator often has more hits than one body has answers.
O-52's floor for masters gains nothing.

**No hunt of choice at all.** With the kill turn in place for everybody the next run asked whether a vampire with blood should ever hunt by
choice (the formula of July: at a fifth of its capacity or less, 10.8 hunts a match over five seats). It should not: +0.07 VP a match
(standard error 0.025; predicted +0.03 to +0.12). The expert plays so now (`choiceHunt` 0); the novice and the experienced keep the formula.

**The weights stand.** The same coins moved the action choice's weights and the bot's other numbers. What stood about one standard error or more
above zero (the influence floor's +0.024 the lowest) got a second sample of 2,688 matches, and the bar was set before it: two standard errors over both samples (+0.035).

| changed, by coin (standard error 0.025, 0.026 in the second) | first sample | second |
|---|---:|---:|
| the last stand from 0.75 turns, not 1.5 | +0.03 | −0.03 |
| burning a card in play × 0.6 | +0.04 | −0.03 |
| recruiting an ally × 1.4 | +0.03 | +0.01 |
| near the end, blood kept for the only answer | +0.04 | +0.01 |
| the influence floor at 8 pool, not 6 (at 4: −0.06) | +0.02 | +0.01 |
| blocks a quarter more willing (a third less: +0.01) | +0.04 | +0.02 |
| the bleed's end weight up to 2.2, not 1.5 | +0.04 | +0.01 |
| referendums, equipment, card actions × 1.4 | −0.02, −0.02, −0.01 | |
| rushes × 0.6; build first for four, not three; the last blood never drained | +0.02, −0.01, +0.02 | |
| a rush that is sure to put its target in torpor is scored, not taken outright | | −0.02 |

None met the bar, so nothing moved. The second sample is the point: every one of the seven fell.

**D-152 in a second sample** (its three knobs, one coin each, 2,016 matches, standard error 0.03; predictions first):

| knob | predicted | VP a match |
|---|---|---:|
| the kill turn (`killTurn`) | +0.03 to +0.10 | +0.08 |
| no hunt of choice (`choiceHunt` 0) | +0.07 to +0.15 | +0.09 |
| the last stand (`lastStand`) | +0.05 to +0.15 | +0.02 |
| two switches that do nothing | within 0.06 | +0.04, −0.05 |

A bot with all three against one with none: +0.21 (standard error 0.06). The first two hold. The last stand missed its prediction: the +0.14
its four rules summed to in the first sample was mostly luck. It is kept for its sense -- a Deflection in hand and three locked vampires is
the plainest way to lose -- and because it costs nothing, not for a number.

## What the smokes, CI and the review found
**The smokes and CI** (before the review):
- The salubri smoke failed the `windows` gate: at the client's pace the block phrase of Eagle's Sight [AUS] waited for the table's floor
  and came after the target's Pass. A block across the table now waits a reaction's delay, asks its questions again and is said by its
  log line alone.
- CI's suite ran out of a 6 GB heap: every bot parsed the card table for itself (3.9 MB each). One parse a file and process now.

**The egress review, pass 1** (four readers on `d50c193`): 74 findings, 67 without the doubles, all fixed. What they changed in play:
- *Across seats*: a card's id carries its seat (two seats dealt in the same tick shared ids); a blocked action ends its terms at every
  seat; a burned card goes to its owner's ash heap, said on a line of its own (`V5_HOME`, the 43rd shape); a stolen vampire acts in the
  turn it comes; a card given to another seat's minion keeps its level; capacity is the one in play.
- *Order and duty*: a mandatory hunt comes before every other action, an ally's included (rulebook, "Who can hunt"); a vampire that must
  bleed bleeds; an ally that pays its last life burns; no second action after one that was ended.
- *Combat*: a strike's rider dies with a dodge or with its round; "after combat" waits for the round Hunting the Quarry adds; strength
  gained this round adds up; a press that is barred comes before one that is owed; Bear's Skin once a combat.
- *Politics*: who may vote is asked wherever titles are counted; a "ready" count leaves the vampires in torpor out.
- *Card data*: Papillon's title, the Path icon on four masters (a requirement: advanced rules 5.7.6), the location mark on 67
  more cards and off two that only choose one.
- *Tests*: eleven bench cases that could not fail now can; four broken bots were built to show it.

**Pass 2** (two readers on `657e922`, Fable): 11 findings on the fixes, 10 fixed and one settled by the client's code (a burned vampire
stays on its player's public board, so Sword of the Archangel's unlock sees it), and two loose comments. Two of them were more than bookkeeping:
- *A blocked action's trace row named no card and no kind* (12 places). The bot's own ledger of bleeds reads those rows, so a blocked
  recruit or equipment had counted as a blocked bleed since v0.6.143, and every plan that asks "how often do my bleeds get through"
  read too low. Every blocked action but a bleed says its kind now, a card action its card too, and a check in the suite keeps it so.
- *A forbidden line the bot never writes cannot be missed*: one case forbade a wording that does not exist. The bench now asks of every
  forbidden line that some case hears one of its shape; two more cases got the positive twin they lacked.

**Pass 3** (one reader on `8134a86`, Fable): 5 findings, none in the bot: two checks that could still pass wrongly, two figures, one tool
that counted every blocked action as a blocked bleed. All fixed.

## The client side's work of the same night (PR #127), and what it changed here
Client v2.6.193 seats bots at the open table, shows the current action on a new panel (the Stage) and carries the rulebook as one file. It
came with seven findings against bot v0.6.245 (`client/docs/handoffs/REPLY-to-bot-2026-12-22-the-stage.md`); the answer is §7 of the
v0.7.0 handoff. Two are closed in this release:
- **A block between two bots stood for the whole window** (the owner's open question O-36, built as proposed there) though both had said their last word: 24 blocks a match, 15 s each in the sims, 20 at
  a table. Built after the review's third pass: the acting bot declares the verdict 3 s after it has decided to add nothing; a blocker that
  cannot reach the stealth says Pass, or declares its block failed at a human's action; a Pass from the seat whose attempt it is ends the
  exchange, a human's too. In 15 matches with the Toreador deck the waits fell
  from 380 to 142 s a match, with every combat round still paired (784 of 784). The first try was wrong in a way worth keeping: the verdict of
  a second attempt named the first attempt's blocker, and the two bots fought a step apart. A name counts for its own attempt only.
- **A human's ally in a combat was nobody to a bot**, so no step was asked and the fight stood until a fallback. The allies of this round had
  closed it already (an ally is a minion in the table model); a test holds it now.

**Passes 6 to 11** (one reader each, Fable) read Día, the last stand, the kill turn and their pages: 20 findings, all fixed or ruled, the last pass
clean. Three were in the play: a vampire without blood was told to bleed on a kill turn by the look aheads; a look ahead and the minion loop
disagreed on who stays up; Week of Nightmares did not see that its own +1 makes the turn a kill turn.

**Pass 4** (one reader on `b226916`, Fable) read the settled contest: 4 findings, all fixed. A block answered by a typed "block" lost the name of
its minion, which comes in the line after it; a blocker's Pass could wait for the table's floor until the contest was over and then be heard
as its seat's decline; two players with the same ally; the rules page and two comments. **Pass 5** (one reader on `bdfeadc`, Fable) read those fixes: 4 findings, all fixed. The mark that drops a
late Pass sat on the queue's tail and not on the word itself, and two of the new checks could not fail; the third was the suite's heap (2 GB is
enough now, and three pages still said six).

The guide says which client takes bots at which table, and the release was run beside the coming client: its canary 363/0, its suite 468 of 470
(the guide to embed again; a test that counts the menu), our canary and hotseat gate green.

## Left, with the reason (27 cards; none is a play the text forbids)
- **Options the bots do not take**: Eyes of the Wild by a vampire already attempting to block (10.12); Night Terrors by a
  vampire that does not block itself (11.6); a second Grand Ball, the other seats' Toreadors in the Justicar's estimate (10.8); a second Absolute Tyranny in one referendum
  (10.10); Claws of the Dead for an additional strike alone (12.3); Quickness [CEL] stacked (12.1); Life in the City on another seat's
  vampire (10.18); KRCG News Radio's paid half and Wall Street Night's investment action, which no V5 deck has a card for (10.7);
  Family Gathering in a mixed crypt (10.7); Week of Nightmares' hunt at another seat's Ravnos (10.9).
- **Another player's use**: Anarch Railroad and Fortune Teller Shop for another Methuselah's vampire (10.7); Powerbase: Madrid's counters
  burned by another's vampire and Black Forest Base burned by a Changeling (10.27).
- **Waits for bot diablerie** (O-15): Depravity's stealth in it, Regent moving to the diablerist (10.13).
- **Not modelled**: a weapon that strikes first against Soul Burn or Blood Rage (12.6; no V5 deck has one).
- **Rare order**: a second block of the same action (One With the Land, Night Terrors: 11.5).
- **Display**: Haven Uncovered, Priority Contract and Pentex™ Subversion lie on the player's mat, not on the vampire (6.1, 10.14);
  Carver's hostage counters are kept, not shown (10.9).
- **A human's card or a hidden count**: Mirror Walk [THA] by a human (4.20); Scalpel Tongue's pick when ballots hide who voted (4.12).

## Unsure, each with its verdict
- *Checked now*: a prevention against the every-round damage is chosen when it takes 2 or would send the vampire down — a price, not a
  rule; the test section 190 holds both sides.
- *Carried*: Banishment of a borrowed vampire goes to its last permanent controller in the text; ours sends it to its owner (no V5 deck
  borrows one for good). The register's open entries above. Bot diablerie (O-15). The other 172 cards of the V5 sets that no precon
  holds: their numbers are cross-checked, their play is not built.
- *Carried to main* (the handoff): the 43 line shapes for the protocol's §12; the hotseat bridge and three pile messages; what a human
  sees of Yawp Court, True Love's Face, Seeds of Terror, Seduction and Private Audience.
- *Dropped*: the other side of a bridged duel that ends late when its opponent is already down (not seen in the sims); `zero-defs.js`
  names a witness generator that was never written (the comment is gone; the scenario bench holds the values).
