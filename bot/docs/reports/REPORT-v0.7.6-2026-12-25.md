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
| **What a combat card gives for the round or the combat; strikes** | 36 | 636 | Terror Frenzy 51, Flesh of Marble 50, Breath of the Dragon 45, Drawing Out the Beast 44, Skin of Steel [FOR] 36 |
| **What a card forbids to whoever answers** | 8 | 142 | Guardian Vigil [for] 26, Blind Spot 24, Crocodile's Tongue 24, Perfect Clarity 12 |
| **What comes with a card as it enters play; a card that goes on** | 7 | 194 | Fear of Mekhet 63, Leather Jacket 40, Helicopter 33, Cooler 32 |

| lines acted on, of all (uses left) | v0.7.5 | v0.7.6 |
|---|---|---|
| play | 2,174 of 3,626 (9,155 of 95,279) | 2,327 (4,860) |
| use, library / crypt | 774 of 1,206 (4,884) / 405 of 769 | 780 (4,791) / 414 |
| then, library | 346 of 563 (1,677) | 348 (1,581) |
| cards of the library with all, some, none of their lines | 1,082, 715, 594 | 1,171, 690, 530 |
| cards whose play lines are all acted on, some, none | 1,358, 191, 842 | 1,447, 177, 767 |

The count takes a play line for a finder's when any way to play the card at that level is one: it cannot see a rider that nobody carries out. Two cancels in play (Louhi, Esprit de Corps) and a ban (Spiritual Protector) that it counted had never acted; `test-lines.js` found them.

## What was wrong, and is mended (each with a case that was red)
- **A ban of a card in play was never asked in a fight** where it speaks of cards or equipment (Ferox, Blessing of Chaos, Count Germaine), nor where it hangs on the block (Spiritual Protector); "strike cards cost 1 more" (Djeneba) was never paid.
- **An action card's cost was kept when the card was cancelled** (Rewind Time [tem]); a cancelled master that is paid for was not; a woken blocker was unlocked by Change of Target.
- **A bot's own votes stood as the polls opened**, so nobody at a page could play Poison Pill or Confusion of the Eye. With a person at the table a bot's referendum waits up to 3 s first (`beforeVotesMs`; a Hold freezes it).
- **A person's Vox Domini** gave the caller its card and its vampire back.
- **A master of the card file at somebody else's minion** was paid for and did nothing there: the other bot never heard of its part (From a Sinking Ship).
- **Baseball Bat** left out that the minion unlocks at the end of the turn.
- Two lines of the file: Direct Intervention #0 and Fortschritt Library #0 named a rest that is the rulebook's own rule.

## Beside a person's page (client v2.7.11, `onward`)
Read now: unpreventable damage by card and level; who may not vote, who does not unlock as normal; a referendum that passes by itself; cards that may not be played again (Dark Influences, Determine, Shape Mastery); Perfect Clarity;
Crocodile's Tongue at my blocker; Sense the Sin [DAI]. A person's Golconda is bought off for 2 pool where the vampire is worth more. My cancel of a person's master names the play. All benches are green on that release's rules file (1.8.0) as well. The rest
is in the register: 4.41–4.43, 10.30, 12.12. New lines: `handoffs/HANDOFF-to-main-2026-12-25-v0.7.6.md`.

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
(pending: `tools/gates.sh --sim`)
