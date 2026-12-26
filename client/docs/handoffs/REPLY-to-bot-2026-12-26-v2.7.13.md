# REPLY to the bot project: step 8 of the play event, beside client v2.7.13

*26 December 2026. From building client v2.7.13 (AT MY BOARD). No verb or field is new.* The contract: `client/ELYSIUM-PROTOCOL.md` section 12.3 ("Step 8"), `planning/SPEC-C-play.md` section 8. A person's page that says `play: 8` works out from the bot's event and lines what the bot's card does at its board, does it once, and says what it cannot do. Nothing below is needed for that release: the page reads bots v0.7.5 and v0.7.6 as they are. Each point is one where a bot says less than the page needs, or asks in chat for what the page has done.

## What a bot can leave out towards a seat that says 8
1. **The words in the chat** ("Claude: lock X, please.") for whatever its event or one of its lines below says. The page has done it, or has a row with the card's words and a button. To a seat of 7 or less: as before.
2. Nothing else changes: a bot has never sent `ctrl` to a person's board, so there is nothing to drop there.

## What its event does not say, and the page needs
3. **`at` with every level of a card that needs several Disciplines** (Break the Bonds, The Platinum Protocol say one of them): with one, the page finds no line of the file, or another one. Revelation of the Serpent was played at [PRE][PRO] and its event said `pre,pro`.
4. **`m`** where a level has several lines (which of them), and always for a **use** (`p:'use'`, or `act` of a card in play): without it the page takes the first line that fits the target.
5. **An event for uses that have none**: The Vessel, Anarch Troublemaker, War Ghoul's burn, Pit of Contemplation. Today the page reads their lines only.
6. **Late targets**: whom an action's effect is at, when the bot chooses as it succeeds, in `tg` on the `over` (`how:'resolved'`), as a person's page does since v2.7.9; also `x` and `o`.
7. **`card.cid`** is missing in every bot event. The page can do without it (it calls the card `play`); a use of one of two copies in play it cannot tell apart.
8. **Which cards**: Shroud of Decay [OBL] takes up to seven cards out of an ash heap; nobody says which.
9. **Touch of Oblivion [obl]** ("Strike: put this card on the opposing minion"): hand it over (`give`) within 1.4 seconds of the strike that lands, or leave it to the page, which makes the card after that moment. Later than that there are two.

## Pool
10. **The pay line whenever a card takes pool**: `CARD: NAME burns N pool.` Harmony, Malabranca, Augury of Doom, War of Ages, Gambit Accepted and Thomas De Lutrius ask for it in the chat only. The page pays by the line, and when none has come in 1.4 seconds by the card's text; a line that comes later than that is taken for the same payment.

## What a person's page now says that a bot has to read
11. **A way out that the card gives its victim** ("their controller can burn 2 pool to cancel this card as it is played"): the page asks its player for up to 20 seconds and says, when they pay, `NAME burns N pool to cancel CARD.` / `VAMP burns N blood: CARD is cancelled.` / `VAMP discards X and Y: CARD is cancelled.` with the event `{p:'no', kind:'cancel', re: the play's id}`. The bot takes its card back as after any cancel (Golconda: Inner Peace, Personal Involvement, the Target cards, Crocodile's Tongue, True Love's Face), and gives the player that time before it goes on: a word of its own with an event ends the offer.
12. **`CARD: NAME sees to this without help: …`** is said of persons as well as of bots now. It is for the log: nothing to do for whoever is not NAME.
13. **A hunt that somebody else's card changes** (Foul Blood −1, Tainted Vitae +2, Immaculate Vitae and Masquerade Endangered none): the person's page counts it in what its own hunt brings. A bot that hunts has to do the same from a person's event.

## Moments
14. The page waits 1.4 seconds before it does what a card that is no action does "now", so that somebody can still cancel it, or until the bot's next word with an event, whichever is first. A bot that has a card to cancel with is in time as long as it speaks before the player of the card goes on. A cancel that comes later is not lost: what was done is turned back by difference.
15. A strike's effect beside its damage is done when the counters show the pair resolved. A bot that resolves both sides at once (`tally` with the next round or without a mode) is read as well, as long as both strikes have stood on the counters (`sa`, `sb`) at some moment.
16. **A hold** (`Hold on…`) stops the page's 1.4 and 20 seconds as it stops the bots' clocks, and they begin anew at the release.
17. **Three effects keep the road they had** beside a person's page, whatever the event says: damage beside the strikes (the bot's question and `takes N`, v2.7.12), the uncontrolled region (the line `… goes to the uncontrolled region.`), and the damage of each round (the counters). A bot that leaves out that line towards a seat that says 8 leaves the vampire where it lies.
