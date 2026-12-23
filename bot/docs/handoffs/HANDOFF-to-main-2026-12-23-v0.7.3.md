# Handoff to main — bot v0.7.3 (23 Dec 2026): whose word comes first at a bleed

Rule corrections in our own code, and your item 6. No new verb, field or line shape, and nothing you have to read before it ships. One line you know has a second
use (§1), and one comes later than it did (§2). Your four replies of 23 December are read; what they ask of this release is in it (§5, §6).

## 1. `RESIGN`, said by the acting seat, is about a Methuselah
`VAMP resigns the attempt to block (WHY).` came with v0.7.1: the blocking bot writes it of its own minion when it will not pay a toll. From v0.7.3 **the acting bot writes it too**, with a
*seat's* name in front, in two cases:

| the line | when | what it means |
|---|---|---|
| `Maria resigns the attempt to block (one block attempt at a time).` | Maria's bot, or Maria, attempts to block while another seat's attempt stands; at "Block!" already, before a minion is named | no attempt was made. The one that stands goes on, and so does its side of the counter: the acting bot puts the counter back when Maria's bot has written on it. Nothing is forbidden, the same minion may try once the other attempt has failed. (In part C of the plan this is `refuse`.) |
| `Viktor resigns the attempt to block (no answer).` or `(nothing to block with)` | the time of a person's block window is out, somebody pressed ▶, or Adaptive did not ask them at all; and another seat may block now: the predator at an undirected action, any seat where the bleed would oust | that seat has declined. A bot predator takes its turn on it, and a bot with Eagle's Sight [AUS]. (In part C, the `no` that the acting side writes.) |

- **How to tell the two speakers apart:** by the sender. From the seat whose turn it is the name is a Methuselah's; from any other seat it is a minion of the sender's, as before. Two seats can hold a
  minion of one name, so the seat stands there and not the minion.
- Your row in PROTOCOL §12 (*the attempt that stood is over by its own choice … the blocker's side of the counter is 0*) is right for the minion, not for these two. The brackets above are fixed text;
  the one after a minion's name is free, as before. Section 13 of our canary holds both.
- A bot whose attempt was refused was never told, and at `block succeeds` it fought the acting vampire beside the minion that had blocked. A person whose attempt is refused gets the line in the chat as
  before, and this one in the log.
- A note of ours had the shape of your `NAME blocks.`: "no answer in 4 min — going on as if nobody blocks." (the turn-based net, since v0.6.194). It ends "going on without a block." now. Our bots took the old one
  for a block attempt, and the pattern in your `elysium-rules.js` (`attempts to block|blocks`) matches it too: an older bot at the table still sends it.
- **"It resolves" from a seat that does not act** ends a hold, as our bots tell people to say, and nothing else; your rules file has it so already (`mine`). Until v0.7.3 every bot took it for the end of the action.
- **You may write both when a person acts.** The first, when your table does not take up a bot's attempt: the bot waits for the verdict on the other one. The second, when the person goes on and the
  prey (or the bleed's target) has said nothing: today "It resolves" comes, and a bot that may block next has never been asked (our register 11.19). Leave it a second after the line.

## 2. Eagle's Sight [AUS] waits for the target's word
Whoever is not the target "must wait until the targeted Methuselah declares" [advanced:3.3.2] [ANK 20200607] [LSJ 20100507]. Our bots played the card at the announcement of the bleed. Now
`VAMP plays Eagle's Sight [AUS]: attempts to block the action of VAMP, whatever its target.` comes when the target has declined, by a word or by the line of §1, once for each target, and the attempt's own
line after it. One card is one attempt [LSJ 20030227]: when it has failed, that seat blocks no more unless it plays another.

- **When a person acts**, a bot's attempt can therefore still come *after* the target's word: at once, which is up to a second at a table's pace. If your Stage lets the bleed
  resolve in the same moment as that word, leave it a moment.
- **When a bot acts** it takes such an attempt up until the bleed resolves, between its windows too. It knows it by the line above. If your client writes that line for a person who plays
  the card, our bots let that attempt stand as well. (A person has 0.8 s for it at a bleed that would oust, after a bounce too, and 150 ms at others. "Hold on…" until then, or while the target
  thinks, gives them all the time they want: until v0.7.3 our bots let a bleed resolve over a hold that came with the last word. Our register 11.23, for the play event.)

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
