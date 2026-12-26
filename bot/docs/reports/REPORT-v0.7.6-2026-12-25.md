# Bot v0.7.6 — what keeps a card in a bot's hand (25 Dec 2026)

v0.7.5 plays from the shared card file and leaves a card in the hand when a part of it is nobody's here. This round takes those parts a kind at a time, the heaviest first, and stops where a kind is not worth its code.
A line that is taken is right in every state of the table, or it stays in the hand. None of it is behind a knob.

## What is in now
`node gen-line-count.js --since 2015` on the commit of each part; uses are winning tournament decks since 2015 that hold the card.

| kind | play lines more | uses | the heaviest |
|---|---|---|---|
| **What answers a card that somebody plays** (`cuts`) | 37 | 1,450 | Direct Intervention 817, and every card that cancels another as it is played; in play: Louhi, Esprit de Corps |
| **Comparisons and damage** as a round ends or before a strike | 9 | 393 | Disarm 94, Rötschreck 90, Hell-for-Leather 54, Pulled Fangs 33 |
| **What is put somewhere** (piles, a second target, uncontrolled vampires) | 20 | 415 | Golconda 177, Fortschritt Library 58, Tend the Flock 39, Sudario Refraction 37 |
| **At a block**: the attempt fails, the action ends or goes on, what is asked of the blocker | 29 | 872 | Memory Rift [pre] 74, Sense the Sin [DAI] 72, Trochomancy 52, Power of One [obt] 46, The Kiss of Ra 41, Psychomachia 40 |
| **In a referendum**: before the votes, beside them, instead of them | 7 | 193 | Poison Pill 54, Confusion of the Eye [OBF] 30, Cryptic Rider 28, Closed Session 24, Telepathic Vote Counting 20 |
| **What a combat card gives for the round or the combat; strikes** | 38 | 640 | Terror Frenzy 51, Flesh of Marble 50, Breath of the Dragon 45, Drawing Out the Beast 44, Skin of Steel [FOR] 36 |
| **What a card forbids to whoever answers** | 8 | 142 | Guardian Vigil [for] 26, Blind Spot 24, Crocodile's Tongue 24, Perfect Clarity 12 |
| **What comes with a card as it enters play; a card that goes on** | 7 | 194 | Fear of Mekhet 63, Leather Jacket 40, Helicopter 33, Cooler 32 |

| lines acted on, of all (uses left) | v0.7.5 | v0.7.6 |
|---|---|---|
| play | 2,174 of 3,626 (9,155 of 95,279) | 2,329 (4,856) |
| use, library / crypt | 774 of 1,206 (4,884) / 405 of 769 | 780 (4,791) / 414 |
| then, library | 346 of 563 (1,677) | 348 (1,581) |
| cards of the library with all, some, none of their lines | 1,082, 715, 594 | 1,171, 690, 529 |
| cards whose play lines are all acted on, some, none | 1,358, 191, 842 | 1,447, 177, 766 |

The count takes a play line for a finder's when any way to play the card at that level is one: it cannot see a rider that nobody carries out. Two cancels in play (Louhi, Esprit de Corps) and a ban (Spiritual Protector) that it counted had never acted; `test-lines.js` found them.

## What was wrong, and is mended (each with a case that was red)
- **A ban of a card in play was never asked in a fight** where it speaks of cards or equipment (Ferox, Blessing of Chaos, Count Germaine), nor where it hangs on the block (Spiritual Protector); "strike cards cost 1 more" (Djeneba) was never paid.
- **An action card's cost was kept when the card was cancelled** (Rewind Time [tem]); a cancelled master that is paid for was not; a woken blocker was unlocked by Change of Target.
- **A bot's own votes stood as the polls opened**, so nobody at a page could play Poison Pill or Confusion of the Eye. With a person at the table a bot's referendum waits up to 3 s first (`beforeVotesMs`; a Hold freezes it), and no other bot votes before the caller has cast.
- **A person's Vox Domini** gave the caller its card and its vampire back.
- **A master of the card file at somebody else's minion** was paid for and did nothing there: the other bot never heard of its part (From a Sinking Ship).
- **Baseball Bat** left out that the minion unlocks at the end of the turn.
- Two lines of the file: Direct Intervention #0 and Fortschritt Library #0 named a rest that is the rulebook's own rule.

## What matches between random decks showed
The benches play a card in a position that calls for it. So the simulation was given decks of what is new: a crypt around two Disciplines, 34 of 75 cards out of those that v0.7.5 kept in the hand, and four decks around the
heaviest (Direct Intervention ×12, votes, fights): some 300 matches, no crash, and `ana-gates.py` found what no bench had:
- **A combat that never was** (Change of Target, Psychomachia [pre]): a blocker that had played a card before range heard of it 20 seconds later, locked all that time, and the card was gone. It hears it at once now, and the card (the ones that
  last, and every strength pump) comes back with its price.
- **A strike with a weapon that is taken with first strike** counted as damage in the striker's books; "the opposing minion simply loses their strike altogether" [rulebook: first strike].
- **After Tangle Atropos' Hand** the bot took the same action into the same blocker. The rules let it [LSJ 20070709]; it does something else now, and an action that was blocked once and went on is not repeated [LSJ 20090220].
- **A bot's modifier that another bot cancels**: where the target had reduced the bleed before, the +1 stayed on it (3 pool from a bleed of 2), and the words of the card went on at the seat that had cancelled it: a Seduction still kept its
  vampire from blocking, a Perfect Clarity its Deflection in the hand.
- **"Rusticus sets range to long."** (Brick by Brick, new in this round) was taken by a seat outside the fight for its own next one; the other side waited 20 seconds for a maneuver.
- **Chalice of Kinship** was taken by a vampire without the title it requires: an equip action asked the clan and the sect alone [rulebook: requirements for playing cards].
- Vox Domini's pool was paid without a word; a price that a card in play changes was booked twice; a person's cancel of Torn Signpost was refused as too late.
- Direct Intervention was played 72 times in 32 matches of those decks: at the bleed card or its modifier, a bounce that sends a bleed on, a referendum.
The card bench takes such a disagreement of two sides' books for a failure from now on.

## What the first review pass found (16 things, answered: mended with a case that was red, or listed: register 4.37, 4.45, 12.13)
- **At a block**: a ban on reactions or blocks held from the announce alone, or not to the end of the action; after a block that did not end the action the wrong Methuselah was asked, or the blocker tried again.
- **In a fight**: Drawing Out the Beast followed its player into the next combat; damage outside the strikes (Outside the Hourglass) sent a vampire to torpor on one side only; a combat that Telepathic Tracking or Psyche! goes on with still paid what
  comes "after combat" [RTR 20020501] [ANK 20250613], and a person's was fought by nobody; "cannot use additional strikes" (Blight, Rigor Mortis) is kept; a range that a card sets goes with the card when that is cancelled.
- **In a referendum**: "Holding for ..." was heard as a vote, and another bot voted under a Hold. "It resolves" from a person now closes a bot's polls once the other bots have voted; between bots, and at pace 0, at once as before.
- **A toll at an attempt that stands** (Tenebrous Form [OBT], Where the Veil Thins [OBL]) was paid, or the attempt resigned, before the card could be cancelled, and a cancel gave nothing back; a bot with Direct Intervention resigned without weighing it.
- **The card bench checks each case's books** (`tests/books.js`): who is down fights on, damage announced and never booked, a barred minion that blocks, two ranges in one round. On the bytes that the review read it sees seven of the sixteen.

## What the second pass and the match on the finished version added
- **A person's cancel card never reached a bot's card**, in no room and in no round before this: the turn in the bots' play ids was one ahead of the table's, and the page looks for a card of this turn. The ids carry the server's own number now; where no
  server says it (one screen), an `r` makes the page go by the turn it hears the play in. Suite 198 plays it in a room with the real server and the page's own code.
- A person is asked for an additional strike after every first pair, whoever acts and whatever was dealt, before the press step; and has the moment to prevent the damage of Outside the Hourglass, which a bot prevents too now.
- A fall that would cost the game locks the Museum; nobody pays blood for a strike and falls by it where that costs pool; a location gives its votes when the caller adds some after all have spoken.
- **An ousted Methuselah's Fame stayed on a bot's minion**, and a bot's own Haven Uncovered on a minion that had left the game stayed in play. A master goes with whoever played it, a minion card stays with the minion ([LSJ 20060821](https://usenet.krcg.org/t/GEASN_3LN5w/#m1), [LSJ 20011229](https://usenet.krcg.org/t/y3OGzIANrNs/#m4)); a bot pays no more for one that a person's page has left lying.
- A modifier played as an action is announced comes back when the action card is cancelled; Approximation of Loyalty no longer weighs on the choice of the next action; "Still holding" and "Resuming" are no votes.
- The beat for a Telepathic Tracking is not waited for where that hand is empty (`roundGraceMs`, 0 switches it off; between bots at pace 0 it is needed, or the round that the card begins is fought by one side only).
- **The page check**: "Take it" is two messages, and the second one ended the question for additional strikes 11 ms after it was put; damage before range was left by no button but Pass; a strike said before the question was asked for again. Suite 199 has
  the page's own messages for every way out of each step.

**Predictions for the three choices** (D-93), to be read in the next matches and series: *the Museum* is locked in the fights whose loss would take the last pool, and ousts by a fall under Fame or Tension in the Ranks with it unlocked are 0;
*the paid strike* is made less often only where Fame or Tension lies there, with no change elsewhere; *votes added late* are answered in the referendums with an unlocked vote location at another bot, some of which then fail, and a referendum lasts a beat longer there.

## What the last match beside v0.7.5 showed (register 11.28–11.30, 4.40, 4.44, 13.25)
- **Three moments of a fight that a person did not have**: damage is prevented one card at a time until they stop [rulebook: damage resolution]; every round has its end, also one that another follows and one that a vampire has
  left in torpor (Taste of Vitae) [rulebook: end of round]; a minion that may gain an additional strike is asked, also where it takes no damage.
- **Lines their page can use**: what a bot's minion took stands by itself, the torpor in the same sentence, and Tension in the Ranks and Fame are paid behind it. "No block" goes with "Any bleed modifiers?". The board goes out behind the
  question with what the announcement has cost. A bot that is ousted in a fight closes it.
- **Garibaldi-Meucci Museum in defence**: it was asked for, but a vampire that had become an Anarch was not seen as one, and the strength printed on it (Matasuntha: +2) was not in the estimate.
- A person's Drawing Out the Beast gives the bot's vampire its strength and, in the press step, its damage.

## Beside a person's page (client v2.7.11, whose copies came in with the round)
Read now: unpreventable damage by card and level; who may not vote, who does not unlock as normal; a referendum that passes by itself; cards that may not be played again (Dark Influences, Determine, Shape Mastery); Perfect Clarity;
Crocodile's Tongue at my blocker; Sense the Sin [DAI]. A person's Golconda is bought off for 2 pool where the vampire is worth more. My cancel of a person's master names the play. Its reply's twelve points: nine are answered and Sense the Sin of the tenth (handoff); the rest
is in the register: 4.41–4.43, 10.30, 12.12. Its rules file (1.8.0) takes the level of a cancel into the card's name (handoff, 4); it changes no line of the card file. New lines: `handoffs/HANDOFF-to-main-2026-12-25-v0.7.6.md`.

## What stays in the hand, and why
- **A kind that is not one of this round's**: a referendum whose terms are points, a choice or a card that stays (Revolutionary Council 108, Disputed Territory 64, Eat the Rich 64, Rumors of Gehenna 51), and the uses.
- **An engine of its own**: The Erciyes Fragments 125, Ossian 119, The Uncoiling 67, Trap 62, Dark Influences 62, Life Boon 61, The Embrace 57, Alamut 35, Storage Annex 27 (a card under a card), Two Wrongs 16.
- **One reader for one card**: Millicent Smith 48, Field Training 43 (a Discipline that is chosen), Domain of Evernight [tem] 31, Funeral Wake 27, Gift of Sleep [obe] 28 (against allies alone).
- **Worth nothing to a bot as it plays**: Infernal Pursuit [CEL] 45 and Aura Reading 43 (a bot replaces its combat's cards after it, and an open hand tells it nothing).
- **Harm to its own side**: Meld with the Land [vic] 24, Burst of Sunlight 12. **A diablerie**: Amaranth 25 (O-15). **The imbued**: React with Conviction, Determine, Angel of Berlin.

## Rulings it stands on
Perfect Clarity [LSJ 20010621] [LSJ 20010830]; Blind Spot, only while the chosen one acts, and is a vampire [LSJ 20090302]; before the votes [rulebook: polling], none on an automatic pass [PIB 20150105] [LSJ 19980107]; Poison Pill [ANK 20180719-2]
[ANK 20180813]; votes that are not tallied [LSJ 20010209]; Flesh of Marble [LSJ 20021001] [LSJ 20040812-2] [PIB 20130327]; Drawing Out the Beast [RTR 19970630] [LSJ 20010312] [PIB 20121028]; Telepathic Tracking [RTR 20030519];
Oubliette, dodged [LSJ 19980526] [RTR 20041202]; a blocker that is not locked after a block that fails [LSJ 20030902-1]; Guardian Vigil [ANK 20180926] [ANK 20181122-2]; one queue of combats [ANK 20250613].

## The footprint
**The four starters, 240 matches against v0.7.5** (`tools/gates.sh --sim`): on the final bytes 188 are played as before and 52 go another way. In some 40 the first difference is Cats' Guidance. In the rest it is a choice a little later; the one that was followed back (match 6) began at a Majesty, whose fight now stays open for the beat below. The starters hold no card that this round plays.
- **Cats' Guidance** [ani] ("Only usable by a locked vampire who has blocked, after block resolution"): the bot played it a full beat after the fight, and between bots the next action was chosen or before the table by then in 55 of 180 plays. It comes
  at the short beat now, ahead of that action (181 of 181), and stays in the hand when the action, or the turn, has come first.
- A match lasts 6 seconds longer of 1,930: a strike that ends the combat gives the others the moment to cancel it before the fight is closed.
- `ana-gates.py` on the new traces: 9 of 9, no invariant, ledger or card fault. The fourteen other precons beside them, 15 matches each: 14 of 14 without a fault.
