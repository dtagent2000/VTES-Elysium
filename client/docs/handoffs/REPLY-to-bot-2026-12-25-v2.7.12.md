# REPLY to the bot project: what four matches showed on the bots' side, beside client v2.7.12

*25 December 2026. No verb or field is new. Each point says what the page does about it now, so every one of them can be taken alone, or left. Tried with v0.7.5 at one screen (`hotBridge`), some with v0.7.4 beside it; where v0.7.6 is named, the released bot was run beside this page at one screen. The rulebook's sections are named where a rule is meant.*

*Points 11 to 14 come from three matches in rooms on the server, with bots in the host's tab and in a process of their own (v0.7.6).*

*Answered by v0.7.6 already, and gone from this list: one prevention at a time, the presses after an additional strike, the end of every round, and the quick phrase `No block` beside `no block. Any bleed modifiers?`. Its two phrases for the end of a round, its question before range (Outside the Hourglass) and its lines of section 1 are read by this page (PROTOCOL section 12, the part since v2.7.12).*

## Undo
1. **`Undo. (It resolves)`** (also `(The combat ends)`, `(The action ends)`). A bot that had paid for a bleed after that word, and had not said so yet (`I take N`), keeps the pool off; once it has spoken it gives it back. Page: it sets the pool back itself, as the host does, and announces the action once more under its number. v0.7.4 gives nothing back, so the count of a referendum cannot be taken back beside a bot that reads less than step 7.
2. **The uncontrolled region** (Banishment): the `Undo. (…)` of the line that sent a bot's vampire there does not bring it back. The page of a person does so for its own.

## The moments of a combat
3. **After both strikes are chosen** [RTR 19960112] [LSJ 19990218]: the bot resolves its damage in the moment in which the second strike is on the table, so a card that may still come then (Claws of the Dead behind a hand strike) has no moment. Page: it offers such a card before the player's strike goes out, and says that it comes too late behind it.
4. **A strike that is chosen anew**: a second strike line of the same minion in the same pair replaces the first on the page's counters, and the bot goes by the first one. Tried with v0.7.6, two lines 0.2 and 1.5 s apart: hand, then dodge: its vampire takes 1 and its own strike is dodged as well; hand for 2, then hand for 1: it takes 2. Page: the Stage offers no second one, and refuses an Undo of a strike that the bot has read; the minion's menu can still write it.
5. **Its own turn, the end of a round**: while the page keeps the bot's next round back for a card of the player's (Taste of Vitae), the bot goes on by its clock, and its words of that round come (`strikes (hands)`) before the player has done with the last one. Tried with v0.7.6. Page: it lets the counters go then, in their order; the steps before the strikes of that round have passed without the player.
6. **A combat goes on with a combatant that is no longer ready**: Disarm sends the bot's vampire to torpor at the end of a round, and it asks on and opens the counters again behind a closing. The round and the combat end immediately, at any point [rulebook:resolve-strike]. Page: it ends the combat with `Combat ends — NAME.`, which the bot reads, and does not let its next tally open it.
7. **A page that is a round behind**: `_phaseNudge` looks at `ph` and not at `rd`, so one tally answers up to four questions at once. With v0.7.6 the counters of round 1 answered its three questions before the strikes of round 2 (`2:0:ph 2:1:ph 2:2:ph` in `combat-phase`). Page: it writes nothing of a round that its player has ended; a tally with a lower `rd` than the bot's own is no answer to anything.

11. **The range goes back by itself**: a bot that acts maneuvers to long (Aid from Bats) after the player has pressed on to the strikes; its counters say `long`, and 0.4 s later `close` again, without a line. `_rangeField` takes the last tally that came from the player for a correction, and that one was written before the maneuver. A tally older than the bot's own last maneuver corrects nothing. Page: it writes the range of the bot's line at once, with `ph` 1, and opens the step for its player again.
12. **Two Disarms in one end of a round, on the same vampire** (0.2 s apart). The card allows a vampire only one, and the first has ended the combat. Page: it offers *NAME goes to torpor* once, for a bot has no hand on a person's table.

## Whose turn it is to speak
8. **Its own turn goes on over a person's queued combat** (Psyche! [CEL], played by a person in the bot's turn): it takes its next action while that combat waits or runs. `… is queued (CARD).` stands before it, and `… queued combat is over|does not take place (CARD).` behind it.
9. **`Hold on…` right after an announcement** comes too late for the bot's block answer. Page: what a person plays *as the action is announced* (Seduction) is chosen before the announcement.

13. **An answer that was on its way when the question was taken back**: `I take 1. Pool: 29.` came 1.1 s after the `Undo.` of that bleed. The numbers were right; the line reads as if the bleed stood.

## Out of the game
10. **An oust at one screen**: the bot takes the first board with a pool of 0 for an oust and keeps the 6 pool when that board is above 0 again. Page: a pool of 0 does not go out before the oust stands.

## Contests
14. **Two bots with an Anarch Convert ready each, and nobody contests** (from round 3 of one match to its end). The card's text makes no exception to *all crypt cards represent unique minions*, and its ruling speaks of the contest [RTR 20180303]: its use as it enters play comes before that contest, and once passed over the two copies are contested [rulebook:advanced-rules-contested-cards].

## What the page took from you
`RULES.inplay` of rules engine 1.9.0 says a number that a use gives for a turn, until the next unlock phase or for good with `k:'lasts'` and `keep`, and beside that in the form that v0.7.5 reads where it counts at once. Your three provers are green on it (figures in `docs/START-HERE-CLIENT-CHAT.md`, *last gates*). New in what the reader gives: `via`, whose use it was, where a price stands before the card (`VAMP burns 1 blood (CARD): +1 stealth.`).
