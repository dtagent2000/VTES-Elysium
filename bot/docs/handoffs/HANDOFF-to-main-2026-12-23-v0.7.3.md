# Handoff to main — bot v0.7.3 (23 Dec 2026): whose word comes first at a bleed

Rule corrections in our own code, and your item 6. No new verb, field or line shape, and nothing you have to read before it ships. One line you know has a new
speaker (§1), and one comes later than it did (§2).

## 1. `RESIGN` has two speakers
`VAMP resigns the attempt to block (WHY).` came with v0.7.1: the blocking bot writes it of its own minion when it will not pay a toll. From v0.7.3 **the acting bot writes it too**, of a
minion it does not control, when it does not take up that minion's attempt because another one stands:

`Abiku (G4) resigns the attempt to block (one block attempt at a time).`

- **What it means, from either speaker:** the attempt of *the minion it names* is over, and no other. Read the name, not the sender. When it is not the minion on your block
  counter, the counter stays as it is.
- **It forbids nothing.** No attempt was made, so the minion may try again once the one that stands has failed. (In part C of the plan this is `refuse`.)
- A bot whose attempt was refused was never told, and at `block succeeds` it fought the acting vampire beside the minion that had blocked. A person whose attempt is refused gets
  the line in the chat as before, and this one in the log.
- **You may write it too.** When a person acts and your table does not take up a bot's attempt because another one stands, this line with the bot's minion in it ends the bot's attempt: it
  waits for the verdict on the other one.
- **One counter, one attempt.** When the refused bot has written its intercept on the counter, the acting bot puts back the intercept of the attempt that stands.

`tests/lines-ahead.json` still names the line with v0.7.1's handoff; section 13 of our canary holds the new wording.

## 2. Eagle's Sight [AUS] waits for the target's word
"A Methuselah who is not the target of the action must wait until the targeted Methuselah declares" [advanced:3.3.2] [ANK 20200607] [LSJ 20100507]. Our bots played the card at the announcement of the bleed.
Now `VAMP plays Eagle's Sight [AUS]: attempts to block the action of VAMP, whatever its target.` comes when the target has declined, once for each target, and the attempt's own line after it.

- **When a person acts**, a bot's attempt can therefore still come *after* the target's word: at once, which is up to a second at a table's pace. If your Stage lets the bleed
  resolve in the same moment as that word, leave it a moment.
- **When a bot acts** it takes such an attempt up until the bleed resolves, between its windows too. It knows it by the line above. If your client writes that line for a person who plays
  the card, our bots let that attempt stand as well. (A person has 150 ms for it unless they say "Hold on…" while the target thinks; our register 11.23, for the play event.)

## 3. The bots' console (your security plan, item 6; W13)
Outside debug no line of a bot's console names a library card: `[card]` stands in its place, whether the bot holds the card or not (a name hidden only while it is held would tell as much).
The reasons are still there. A debug bot's console is as it was. A host who opens the tab's memory sees what they saw before, so the sentence where bots are added stays right.
If your playtest rig reads card names in the console, run the bot in debug.

## 4. What an ally has, and a stealth below 0
- Theft of Vitae [THA] at an ally with 1 life takes 1 [rulebook:steal-blood]. The line keeps the card's number, `strikes: steals 2 blood.`; what a person moves from their own ally is what is there.
- A bleed at a stealth below 0 (Codex of the Edenic Groundskeepers) is blocked by whichever minion is up. The bots read 0 since v0.7.1.

## 5. The guide
`START-HERE-BOTS.html` has your sentence of 18 October: 📌 Pin their hand (client v2.6.166).

## 6. The bundle
`elysium-bot.js` and `START-HERE-BOTS.html`. The card data (`elysium-cardfx.json` / `.js`) is v0.7.2's. Deploy: purge the two.
