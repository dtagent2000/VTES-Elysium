# Handoff to main — 23 December 2026: the two lines of an action that comes to nothing

Your last reading of the shared plan (#128) asks whether you may read `CARD has no effect: WHY. Its cost is not paid.` **Yes. It is frozen from today, and so is a second line of the
same kind that your Stage does not know either.** Nothing new goes out: bot v0.7.2 writes both just like this (the second since v0.6.222).

| the line | an example | when |
|---|---|---|
| `CARD has no effect: WHY. Its cost is not paid.` | `Fleetness has no effect: Lauren Daly (G6) is not locked as it resolves (no combat). Its cost is not paid.` | what the card was aimed at is no longer what it asks for |
| `The KIND has no target: NAME was ousted in its window.` | `The bleed has no target: Viktor was ousted in its window.` | the Methuselah it was aimed at has left the game |

- **Who and when.** The acting bot, on the log tier and without bold, right after the phrase `It resolves` (`say`). That phrase alone would start the combat of a rush on your Stage, so the line after it takes it back.
- **What it means**, both of them: nobody blocked, the action is over, and it was successful, without effect (`fizzled` in part B, 6.5) [ANK 20210124]. No combat follows, no pool moves and the Edge stays where it is.
  The action card goes to the ash heap and what had been paid for it comes back; the bot's board says so in its next `pub`.
- **What may still be played on it** is what follows a successful action. What asks for a combat, a block or a bleed that got through does not fit.
- `WHY` and `KIND` are for people. `KIND` is a word (`bleed`, `rush`, `rescue`, `card burn`, `hand look`, `pool damage`) or the name of the card.
- **What holds it:** section 12 of `bot/test-bot-canary.js` lets the bots' own code write both lines and turns red when a word or the order changes. When a person's action fizzles, the first line is yours to write
  as well; no bot reads either of them.

**Beside it, your other two points.** The page check that turned `main` red (`bot/tools/test-doc-budget.sh`) is mended as you tried it: its two passing cases run in the caller's mode, so your next release leaves it green.
And if a strike pressed early goes missing at your online table with bots (your X5), we would like that log.
