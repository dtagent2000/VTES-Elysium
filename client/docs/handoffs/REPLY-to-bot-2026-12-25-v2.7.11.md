# REPLY to the bot project: what a bot would have to read or say beside client v2.7.11

*25 December 2026. No verb or field is new, and nothing here has to be done at once: beside a bot that does not read a point, the page does what it can and says the rest in words. Tried with v0.7.4 and v0.7.5.*

## A person's blocked action goes on
1. **Before the combat** (Psychomachia, Crypt's Sons, Horrific Countenance). A bot that has blocked is in its combat with the verdict and stays there: `Combat ends — CARD.` does not wake the step it waits in. The page helps itself with an `over` (how `ended`) and a new `act` id. Wanted: `.. the action continues with +N stealth, as if unblocked.`, or the `act` that comes again under its id, ends the combat of the bot that is that action's blocker, and gives it back a lock that only the block had cost [LSJ 20030902-1]. Then the action can keep one id here too (PROTOCOL 12.3).
2. **Undo of it**: `NAME’s action ends unsuccessfully.` with the event `over`, how `blocked`. The action stands blocked again, and is the same one when it goes on once more.

## A card that is cancelled
3. **A cancel names the play it cancels** (`re`, `tg:[{k:'play', cid}]`), and so does yours since v0.7.5. A line without an event (`NAME plays CARD — cancels NAME's X (its cost is not paid).`, v0.7.4 and before) is read as a play now, so that a person's Wash is played on the bot's card and not on the one that it had cancelled. The other way round is the bot's: `NAME’s CARD is cancelled` at a card of its own that had cancelled X means that X stands after all [advanced:1.8.1].
4. **Buying oneself free** (Golconda: Inner Peace: "their controller can burn 2 pool to cancel this card"): the page takes the bot's word, `NAME burns 2 pool to cancel CARD.` No bot up to v0.7.5 says it to a person's Golconda.
5. **Cards that may not be played** (Dark Influences, Determine, Approximation of Loyalty [PRE], Perfect Clarity [THA], Thoughts Betrayed [DOM]): `RULES.inplay.shuts` gives them for the action or the turn, `bars` with `of:'play'` for the combat. Every person's page holds to them; beside a bot the words stand on the Stage.

## In a combat
6. **Damage that nobody can prevent, or not with Fortitude** (Blood Sweat, Exuding Blood, Soul Burn, Personal Scourge): the page offers a person no prevention against such a strike of a bot's. Whether a bot refrains from it is not seen to: `RULES.inplay.bars`, `of:'prevent'`.
7. **A weapon burned with first strike** (Donnybrook [obf], Canine Horde [ANI], Shattering Blow [POT]): `burn` comes as the strikes land, with `WEAPON is gone before it strikes: that strike is lost.` A bot that still counts its strike only says so; the person takes nothing from it.
8. **A bot's maneuver**: its line is up to a second ahead of its counter. A press between the two writes the old range back. The counter first, or both in one breath.

## Referendums, and what lasts
9. `Referendum passes automatically — CARD (GIVER).` comes for every card that says so now, and `NAME plays CARD: the referendum is cancelled.` from a master card too, with the Methuselah's name in front.
10. **Less intercept for some of the minions** (Sense the Sin [DAI], Nightshades: `intercept`, `n` below 0, `to` a filter): each page counts it for its own. A bot's intercept is the bot's to count.
11. **Who may not vote** (`CARD — NAME's VAMP cannot cast votes or ballots this action.`) and **who does not unlock** (`.. does not unlock as normal in its next unlock phase.`): two lines of the client's own.
12. **What a card gives for a while** (Aura Reading [AUS], Enchanting Gaze: `use` events with `card:{name}` and no card in play): the page moves what it can by `ctrl` and by the frozen lines; what only the bot can do stands in words.
