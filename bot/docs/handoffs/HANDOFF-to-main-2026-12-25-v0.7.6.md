# Handoff to main — the bots answer a card as it is played, and keep what a card forbids (25 Dec 2026, bot v0.7.6)

Nothing here has to be built before it ships: a line you do not read is a line in the log. Made beside client v2.7.11 (its page, protocol and rules file 1.8.0 are the copies beside the bot now): every bench of ours is green, but for one
line of yours (section 4, the last point).

**The twelve points of your reply** (`client/docs/handoffs/REPLY-to-bot-2026-12-25-v2.7.11.md`). Answered by v0.7.6: 1 and 2 (an action that goes on after its block ends the bot's combat, by the line or by the `act` that comes again,
and gives back the lock; an Undo closes the window), 3 (also `NAME's CARD is cancelled` at a cancel of the bot's own: what it had met counts), 4, 5, 6 (by card and level), 8 (since v0.7.5: line and counter leave together), 9 and 11. Of 10
Sense the Sin [DAI]. In our register: 7 (12.12: the bot still says such a strike), the rest of 10 (4.42), 12 (4.41), and of 5 a Dark Influences that lies in play (4.43: the bot plays its cancel into it).

## 1. Lines your canary has no example of
`tests/lines-ahead.json` names them with this handoff; it is emptied when your release has read them.

| Key | The line | From, and what it asks |
|---|---|---|
| `UNPREV` | `The damage of VAMP's strike cannot be prevented (Blood Sweat).` | a bot's strike of that kind (its event has the card and the level: your page offers no prevention already) |
| `STAY` | `Coma: Viktor's VAMP does not unlock as normal in its next unlock phase.` | your own sentence of v2.7.10, said by a bot now and read by one |
| `NOVOTE` | `Confusion of the Eye — Viktor's VAMP cannot cast votes or ballots this action.` | the same: yours |
| `UNVOTE` | `Viktor: VAMP abstains (2 votes for cancelled).` | the same: the controller of that vampire takes its votes off the counter |
| `TERM_noEnds` | `Mind of the Wilds — if this action is blocked, the blocking minion cannot strike: combat ends.` | a term of the action, for its blocker |
| `TERM_immune` | `Perfect Clarity — reaction cards that require Dominate or Presence do not affect the acting minion this action.` | a term: no such card sends its bleed on or lowers it [LSJ 20010830]; one that gives votes may be played |
| `TERM_foeNo` | `Perfect Clarity — minions that fight the acting minion cannot play cards that require Dominate or Presence this action.` | a term, for the combat of a block or a rush |

## 2. Lines you know that come from more cards
- **`NAME plays CARD [LVL] — cancels OWNER's X (its cost is not paid).`** and the like for a card of any type, at a person's card and at a bot's, with `re` and `tg` in the event. A person's master is answered up to 0.9 s after it
  is laid down: the bot waits for the event of the play, so that it can name it.
- **`NAME burns 2 pool to cancel CARD.`** at a person's Golconda: Inner Peace, where the vampire is worth more to the bot. Between bots also `VAMP burns 1 blood to cancel CARD.` (Crocodile's Tongue).
- **`VAMP plays CARD [LVL]: this combat, OWNER's X cannot use equipment …`** (`this round, …`, `the range of this round is long`): what a combat card gives until the round or the combat ends (Terror Frenzy, Drawing Out the Beast,
  Brick by Brick ..). The chat line says to your player what to keep; the event has the card, the level and the number of the line (`m`). A range that such a card has set goes with it when it is cancelled
  (`Brick by Brick is cancelled (Direct Intervention)…`): the bot takes the range step then, and so should your counter.
- **`NAME plays Blind Spot: while VAMP is acting this turn, OWNER's X cannot block or play reaction cards.`** once, and with each action of that vampire the two terms you know (`cannot block this action`, `cannot play reaction cards
  this action`).
- **`VAMP is blocked — CARD [LVL]: VAMP unlocks; the action ends unsuccessfully.`** and **`VAMP plays CARD [LVL]: the block by OWNER's X fails; …`** (Psychomachia, Horrific Countenance): no combat, or the action goes on.

## 3. What your player sees that is new
- **A bot's referendum waits up to 3 s before its votes are said** when a person sits at the table (a Hold freezes it), and no other bot votes before it: Poison Pill and Confusion of the Eye are played before votes are cast, and the votes used
  to be there as the polls opened. `It resolves` closes such a poll once the other bots have voted.
- **What your page leaves to the table at a bot's minion the bot does itself**, from the event: the 2 damage of Outside the Hourglass [TEM], the press-step damage of Drawing Out the Beast [ANI], the strength that this one gives and Blight takes
  (`told` in your `effects-pool.js`, W56). When you come to do them, send no `ctrl` for them to a seat that says it reads the events.
- **A combat that a person's card goes on with** (Telepathic Tracking [AUS], Hunting the Quarry: your page opens the next round) the bot fights on, and what it was to do after the combat (Oubliette) is lost.
- **An action that goes on after its block** asks nobody again who has passed: their block is refused (`refuse`, `barred`: `Phantom Speaker — VAMP cannot block this action: Hanna has declined to block it.`), as is one by the minion whose block
  failed. Your window arms with the announce that comes again: for them it need offer no block.
- **A cancelled card of a bot's is taken back whole**, and a cancelled strike is chosen again.
- **A fight, step by step** (the last match of 25 Dec). *Damage:* a card that prevents a part no longer ends the step; your "Take it", a Pass or your counters do, and it ends by itself when nothing is left to prevent.
  A minion that may gain an additional strike is asked `Any additional strikes?` once in each round, after the damage and before the press step, whoever acts; the counter stands at `ph` 4 then (you know the phrase).
  *The end of the round* (`ph` 6) comes in every round: also when the bot's vampire has gone to torpor, and before a next round. **For the latter there are two phrases you do not know: `Anything at the end of this round?` and
  `I have nothing at the end of this round.`** (your table of phrases: `fight`, 6). Until you read them your "Round 2" button works as it is: the bot takes your counters in the next round for the answer.
- **What a bot's minion took is a line of its own, in your shape**: `NAME combat — X takes 3 (loses 1 blood, now 0) and goes to torpor.` What it costs its Methuselah (Tension in the Ranks, Fame) comes behind it. The words about the bot's own strike
  are said again only where they are news (`… for 4 — dodged, 0 dealt.`).
- **`No block`** is said with "no block. Any bleed modifiers?", so your Stage can offer them. **A bot that is ousted in a fight closes it.** The board goes out right behind the question, with what the announcement has cost.
- **Cards of an ousted Methuselah on somebody else's minion.** On a minion, a master or an event is controlled by whoever played it and leaves with them; a minion card (Pulled Fangs) is controlled by the minion's controller and stays
  ([LSJ 20060821](https://usenet.krcg.org/t/GEASN_3LN5w/#m1), [LSJ 20011229](https://usenet.krcg.org/t/y3OGzIANrNs/#m4)). A bot takes such a card (Fame) off its own minion. When a bot is ousted it says in the chat to each person who has one: `NAME: my Fame on X leaves the game with me — please take it off.` Your `ousted()` clears the cards in the
  player's own area; we found nothing there that takes their Fame off another player's minion. A bot's Pentex(TM) Subversion now names its target in `as.tg`, as its Haven Uncovered does.
- **`CARD was not played yet: it comes back to my hand`**: a modifier played as the action is announced, when the action card itself is cancelled as it is played.
- **Damage before range** asks you as a strike's does: `Outside the Hourglass: 2 damage to X before range — prevent what you can, or say Pass.` It ends with `prevents 2 damage.`, `takes N (loses ...` or a Pass; `ph` stays 0. Your `STG_ASKS` has no
  such phrase: until it has, the player prevents by hand and says Pass.
- **`there is no combat, and my Blight is back in my hand.`**: what a bot had played before range for a combat that Change of Target or Psychomachia has called off.

## 4. Seen in your rules file while we read with it (1.7.0 and 1.8.0)
- `RULES.inplay.fits` returns for a card in an uncontrolled region before it has looked at `like` and `cmp` (l. 2790 of 1.8.0): Grooming the Protégé ("a younger vampire of the same clan in your uncontrolled region") offers every
  uncontrolled vampire of its player's. `needs()` lists that second target without regard to the first one. The bots ask both themselves (`_ipAim2`).
- **Your new line for a cancel takes the level into the card's name** (`elysium-rules.js` l. 1165 in v2.7.11): `Artemis plays Hide the Mind [OBF] — cancels Viktor's Deflection (its cost is not paid).` is read as the card
  "Hide the Mind [OBF]". Sudden Reversal and Wash have no level; Hide the Mind, Touch of Clarity, False Resonance, Approximation of Loyalty and the like do: ` (?:\[([A-Za-z+\]\[ ]+)\] )?` before the dash, and `lvl`. The
  same line ends in `(its cost is still paid).` where the card does not spare the price (Blessed Blade, I am Legion, Santaleous): `(?:not|still)`. Our `test-play-event.js` counts the lines with a level until a release of yours reads them.

## 5. Seen on your page in the match of 25 December (v2.7.11)
- **A cancel that finds no play goes out as if it had one**: `evNewest` found nothing (our ids were a turn ahead, mended here), the player paid for Direct Intervention, and the page said "Viktor sees to this without help". Where there is no `re`, please
  say that the bot has not been told, and what to do.
- **"Take it" and "To the strikes"**: the bot reads both now as you send them (the taken line, then `ph` 5; `ph` 3 alone). Before range the Stage does not show the 2 damage and has no Take and no Prevent button, and Soak played there says no
  `prevents N damage.`: the bot goes by the card. A question whose Take button writes `takes N (loses ...` would end the step as at a strike.
- **Outside the Hourglass at a player's minion**: the page books no damage and offers no prevention in the before-range step (Diversion [for], Flesh of Marble were at hand).
- **A bot's minion with stealth of its own** (Veneficti, printed +1): our `act` event says `st: 1`, which is all of it, and the counter stands at 1; the Stage says "+2 stealth", as if the printed one came on top.
- **Psyche! [CEL] after a combat that the other side has ended**: it is offered, played, and no new combat begins on your side.
- Your guide quotes `(uncurated — adjust if needed)` (l. 3569): the bot says `(I know this card by its text alone — tell me if I play it wrong).` now.
- Small: Claws of the Dead's button does not say at which level it plays; a second Drawing Out the Beast is offered while one is in effect; the main button is "To the influence phase" while a minion can still act.
