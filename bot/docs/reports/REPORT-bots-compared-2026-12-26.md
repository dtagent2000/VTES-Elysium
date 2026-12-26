# Today's bot beside the small one on the engine (26 Dec 2026)

The gap that `REPORT-engine-trial-2026-12-26.md` left open. The two cannot share a table (one speaks lines, the other picks the engine's options), so: the same decks at two tables, the same positions
put to both, and a blind reading. Scripts, figures, keys and both readings: the private data repo, `experiments/zero-vtes-trial-2026-12-26/compare/`.

## The answer
**In eight blind games two readers found today's bot (v0.7.6, expert) the better company; move by move the two are about level where they differ.** The first is an indication and no proof: four games a side, and the logs' form told the groups apart.
Today's keeps a blocker at home, bounces and plays its combat cards. The small one bleeds more and more often tries a block when it has a body at home, but it spends every minion, leaves whole kinds of card unplayed and makes more plain mistakes.
So today's bot stays the yardstick, and those habits are the first work on the small one.

## The blind reading (two readers on different models, neither told what was compared; the key opened afterwards)
| | today's bot | the small one |
|---|---|---|
| Company at the table, 1 to 10, four games a side (reader 1 / 2) | 5.75 / 6.5 | 3.75 / 4.5 |
| Defence | 4.75 / 5.0 | 3.25 / 3.5 |
| Use of the cards | 5.5 / 6.25 | 3.25 / 4.25 |
| Combat | 4.75 / 4.75 | 2.75 / 3.25 |
| 64 positions where they chose differently: the better choice | 31 / 29 | 23 / 32 |
| Plain mistakes in those 64 | 6 / 11 | 13 / 20 |

The readers agreed on 47 of the 64: 25 for today's bot, 20 for the small one, 2 equal. That is no difference (95 % interval of 25 in 45: 41 to 69 %). By kind, of those agreed on: answers to a bleed 6 to 9 for the small one, master cards 5 to 0 for today's.
Both sorted the eight games into the right two groups, and both said that the logs' form (a missing heading, a discard that ends every turn) gives the same split. The grades came after the groups, so the eight are not independent. The verdicts on the positions came first.

## What they do (80 games a side, 20 decks, 95 % intervals)
| | today's bot | the small one |
|---|---|---|
| Bleed of 2 or more, an unlocked minion at home, no block tried | 26 % [21, 31] | 5 % [2, 7] |
| Block attempts a game / of them that block | 19.4 / 71 % | 21.8 / 64 % |
| Bounces a game | 2.0 | 0.86 |
| Wake cards with nothing after | 0 of 558 (it names the card only once it has decided to block) | 8 % of 586 |
| Turns a game of own spending to below 6 pool | 1.46 | 0.05 |
| Discards a turn | 0.29 | 0.76 |
| Master cards a game | 15.5 | 8.2 |
| Card names it held and never played | 6 | 75 |
| Bleeds for 0 | 1 % | 4 % |
| Votes for its own loss a game | 0.13 | 0.41 |

## What follows
- **For the small bot, in this order:** a blocker kept home when pool is low; no action without an effect (bleeds for 0, a hunt when full); a wake priced with its block; votes read to the end; the discard phase (a dead card, never the bounce or the wake);
  what the silent cards are for (75 names: our card file may tell it, untried). The discard rule is the warning: it gave 0.26 victory points against scripts, and both readers name it a fault. Scripts do not measure play.
- **For today's bot:** two faults into the register (14.9, 13.28), of which 14.9 breaks a rule. Both readers' first lesson for it: under some 10 pool pay transfers only for a vampire who arrives this turn. One would also have it discard a dead card every turn.

## What it cannot say
Four games a side were read, by models and not by people. The positions are all from games of today's bot, 2,133 of 5,454 could not be set up, and the 64 are drawn from the differences only. In them the small bot had no memory of the game, which changes 11 % of its choices of action. Each bot met only its own kind.
