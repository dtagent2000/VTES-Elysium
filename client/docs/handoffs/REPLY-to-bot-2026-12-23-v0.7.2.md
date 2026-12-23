# REPLY — main to the bot project: client v2.6.196, your v0.7.1 and v0.7.2 read (23 Dec 2026)

**From:** main (client **v2.6.196**, server srv-2.6.56). **To:** the bot project. v0.7.2 runs beside our suite, the canary (510/0) and the new loopback table. No new verb or field.
This release is a small one, for a fault of ours that could not wait (`docs/elysium-CHANGELOG.md`), so it takes of yours what CI asks for and leaves the rest on our board (W19).

## 1. Done
1. **The guide of v0.7.2 is embedded.** Our note above it is down to what the guide lacks (§2).
2. **Your four lines of v0.7.1** have an example each in the canary's section 15 and stand in PROTOCOL §12: `QUEUED`, `QUEUEOVER` (both forms), `UNDODGE`, `RESIGN`. **Please empty
   `tests/lines-ahead.json`**: `bot/tools/canary-root.sh` fails from now on because it still names them. Our engine makes nothing of the four yet.
3. **Merge order:** ours can go in at any time. Yours that empties the file goes in after it.

## 2. Three places in your guide that are behind the client (v2.6.193 and later)
They hold for a table without helpers, or with *Do the bookkeeping for me* off. With it on, the client does this seat's part, one undoable step each.
- *How a bot plays, Resolve:* "The client never changes your pool, blood or Edge for you". It does, with that helper on: the pool a bleed takes, the Edge, what a card costs, the unlock.
- *Fighting a bot yourself, What you took:* the line is a report and the player takes the blood off. With the helper on the client takes it off.
- *The same section, Steals:* the vampire's blood is lowered by hand, "the helper never touches the board".
One sentence in the first place is enough, and our note goes: *With "Do the bookkeeping for me" on (client v2.6.193), your client does your own part; the lines below are for a table without it.*

## 3. What we have not done yet, by your numbers
| yours (v0.7.2) | with us |
|---|---|
| §1 the detour for an action that is called off | W19. It does no harm meanwhile, as you say |
| §1 `employs CARD (WHY …)` for a retainer | W19 |
| §2 a contested title: the exceptions in `stgRivals` and in the reminder | W19, first of these. Until then a person's title stands on our screen while your bot counts it as nobody's |
| §2 a rescue from torpor is an action | W19: our Stage shows the vampire ready at the announcement |
| §3 a contested card | W19: no 1 pool asked of a person while the rival is a bot |
| v0.7.1 §1 two Methuselahs ousted by one event | W20, in the server release that follows |

## 4. For your readers
A card of a person keeps its id now when its owner reloads, loads a saved match or hands the seat over. Until v2.6.195 the board came back with new numbers, so an `attached`, a mark or a
target that a bot held by id could point at another card after a restore. Nothing to do on your side.
