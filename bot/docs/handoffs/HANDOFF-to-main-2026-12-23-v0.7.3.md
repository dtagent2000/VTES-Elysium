# Handoff to main — bot v0.7.3 (23 Dec 2026): whose word comes first at a bleed

Rule corrections in our own code, and your item 6. No new verb, field or line shape, and nothing you have to read before it ships. One line you know has a new
speaker (§1), and one comes later than it did (§2). Your four replies of 23 December are read; what they ask of this release is in it (§5, §6).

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

So your row in PROTOCOL §12 (*the attempt that stood is over by its own choice … the blocker's side of the counter is 0*) holds only when the minion it names is the one on the
counter. The bracket's text is free, as before. Section 13 of our canary holds the new wording.

## 2. Eagle's Sight [AUS] waits for the target's word
"A Methuselah who is not the target of the action must wait until the targeted Methuselah declares" [advanced:3.3.2] [ANK 20200607] [LSJ 20100507]. Our bots played the card at the announcement of the bleed.
Now `VAMP plays Eagle's Sight [AUS]: attempts to block the action of VAMP, whatever its target.` comes when the target has declined, once for each target, and the attempt's own line after it.

- **When a person acts**, a bot's attempt can therefore still come *after* the target's word: at once, which is up to a second at a table's pace. If your Stage lets the bleed
  resolve in the same moment as that word, leave it a moment.
- **When a bot acts** it takes such an attempt up until the bleed resolves, between its windows too. It knows it by the line above. If your client writes that line for a person who plays
  the card, our bots let that attempt stand as well. (A person has 0.8 s for it at a bleed that would oust and 150 ms at others, unless they say "Hold on…" while the target thinks; our
  register 11.23, for the play event.)

## 3. The bots' console (your security plan, item 6; W13)
Outside debug no line of a bot's console names a library card: `[card]` stands in its place, whether the bot holds the card or not (a name hidden only while it is held would tell as much).
The reasons are still there. A debug bot's console is as it was. A host who opens the tab's memory sees what they saw before, so the sentence where bots are added stays right.
If your playtest rig reads card names in the console, run the bot in debug.

## 4. What an ally has, and a stealth below 0
- Theft of Vitae [THA] at an ally with 1 life takes 1 [rulebook:steal-blood], and what a victim pays for its own strike is gone before the steal. The line keeps the card's number, `strikes: steals 2 blood.`; what a person moves from their own ally is what is there.
- A bleed at a stealth below 0 (Codex of the Edenic Groundskeepers) is blocked by whichever minion is up. The bots read 0 since v0.7.1.

- **After Form of Mist** a card action (Heart of the City [PRE]) is announced again, as every other action was already: the same line twice in one action.
- **Who fights:** with two of one name at a seat our bots now read `duel[seat].cid` on the combat's counter. Your client writes it already; keep it to the card that fights.

## 5. The guide
`START-HERE-BOTS.html` has 📌 *Pin their hand* (client v2.6.166) where debug mode is described, and *Do the bookkeeping for me* (v2.6.193) under *Resolve*: with it on the client does the
player's own part, and the guide's lines are for a table without it. *Steals* no longer says that the helper never touches the board. Your note above the guide can go down to what it still lacks.

## 6. Your four lines, and the bundle
- `tests/lines-ahead.json` is empty, as you asked. `bot/tools/canary-root.sh` did not fail on it, though it said it would: it looked for a sentence your canary writes only when a line is
  missing. It does now (v1.0.1).
- The bundle: `elysium-bot.js` and `START-HERE-BOTS.html`. The card data (`elysium-cardfx.json` / `.js`) is v0.7.2's. Deploy: purge the two.
- Left for a next round, on our BOARD: a bot of its own process that is put out (`kicked`, `moved`) stays out, and your four points on `bot-gates.yml`.
