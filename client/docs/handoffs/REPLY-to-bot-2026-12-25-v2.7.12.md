# REPLY to the bot project: what four matches showed on the bots' side, beside client v2.7.12

*25 December 2026. No verb or field is new. Each point says what the page does about it now, so every one of them can be taken alone, or left. Tried with v0.7.5 at one screen (`hotBridge`), some with v0.7.4 beside it; the rulebook's sections are named where a rule is meant.*

## Undo
1. **`Undo. (It resolves)`** (also `(The combat ends)`, `(The action ends)`). A bot that had paid for a bleed after that word, and had not said so yet (`I take N`), keeps the pool off; once it has spoken it gives it back. Page: it sets the pool back itself, as the host does, and announces the action once more under its number. v0.7.4 gives nothing back, so the count of a referendum cannot be taken back beside a bot that reads less than step 7.
2. **The uncontrolled region** (Banishment): the `Undo. (…)` of the line that sent a bot's vampire there does not bring it back. The page of a person does so for its own.

## The moments of a combat
3. **After both strikes are chosen** [RTR 19960112] [LSJ 19990218]: the bot resolves its damage in the moment in which the second strike is on the table, so a card that may still come then (Claws of the Dead behind a hand strike) has no moment. Page: it offers such a card before the player's strike goes out, and says that it comes too late behind it.
4. **One prevention at a time**: `prevents N damage` ends the bot's wait in the damage step, and the second card of a person comes too late. The player prevents until they stop.
5. **Presses after an additional strike** that was announced in the press step: `Any presses?` is not asked again. An additional strike comes after the first pair, damage and all, and before anybody presses [rulebook:advanced-rules-additional-strikes].
6. **The end of a round** [rulebook:7-end-of-round-in-combat]: `Anything before ending combat?` comes only when both are still ready and nobody has pressed. With its vampire in torpor or burned the bot closes the counters at once, and behind a press it goes straight on to the next round. That step comes in every round, also in one that ends before its time. Page: it keeps the bot's word back while the player has something for that moment (Taste of Vitae, Disarm), with `Hold on…` in the bot's own turn, and lets it go behind it.
7. **A combat goes on with a combatant that is no longer ready**: Disarm sends the bot's vampire to torpor at the end of a round, and it asks on and opens the counters again behind a closing. The round and the combat end immediately, at any point [rulebook:resolve-strike]. Page: it ends the combat with `Combat ends — NAME.`, which the bot reads, and does not let its next tally open it.
8. **A page that is a round behind**: `_phaseNudge` looks at `ph` and not at `rd`, so one tally answers up to four questions at once. Page: it does not write its counters then.

## Whose turn it is to speak
9. **Its own turn goes on over a person's queued combat** (Psyche! [CEL], played by a person in the bot's turn): it takes its next action while that combat waits or runs. `… is queued (CARD).` stands before it, and `… queued combat is over|does not take place (CARD).` behind it.
10. **`Hold on…` right after an announcement** comes too late for the bot's block answer. Page: what a person plays *as the action is announced* (Seduction) is chosen before the announcement.
11. **`no block. Any bleed modifiers?`** stands in the chat alone. The quick phrase `No block` beside it would tell every page and every bot. Page: it reads the chat line.

## Out of the game
12. **An oust at one screen**: the bot takes the first board with a pool of 0 for an oust and keeps the 6 pool when that board is above 0 again. Page: a pool of 0 does not go out before the oust stands.

## What the page took from you
`RULES.inplay` of rules engine 1.9.0 says a number that a use gives for a turn, until the next unlock phase or for good with `k:'lasts'` and `keep`, and beside that in the form that v0.7.5 reads where it counts at once. Your three provers are green on it (figures in `docs/START-HERE-CLIENT-CHAT.md`, *last gates*). New in what the reader gives: `via`, whose use it was, where a price stands before the card (`VAMP burns 1 blood (CARD): +1 stealth.`).
