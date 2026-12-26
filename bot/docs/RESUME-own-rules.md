# How to take our own rules up again

Written on 26 December 2026, when the work on teaching our own bots and helpers more cards was paused, not ended, while the owner weighs a table run by zero-vtes's engine
(`bot/docs/reports/REPORT-engine-trial-2026-12-26.md`, `bot/docs/reports/REPORT-bots-compared-2026-12-26.md`). Nothing has been removed: the free table and these bots are in the download and play as before.
Every path here is from the repository's root; the `node` commands run in `bot/`.

## The state to come back to
**Commit `a52065a` on `main`**: bot v0.7.6, client v2.7.13, srv-2.7.6, rules 1.10.0, the root the same as both halves. `bot-gates` was green on the same bytes (#156). `git switch -c own-rules a52065a` gives all of it back, whatever has
happened since. This page is younger than that commit: read it on `main`.

## While it is paused
- The free table and its bots stay in the download. What breaks is mended; no new cards are taught.
- `bot-gates` and `client-gates` go on running on every pull request, so a change that harms them shows at once.
- What ages: cards that KRCG adds or corrects (`bash bot/tools/setup.sh` fetches its file, then `node test-cardfx.js` and `node cards/lint.js` say what has moved), and what the client changes that the bots do not follow.

## Where it stopped
| | Left | Where |
|---|---|---|
| All of V5 for the bots | 144 of 1,423 lines on 104 cards | `node gen-line-count.js --v5 --list` |
| Every card, V5's 144 lines among them | 2,097 lines of the library and 589 of the crypt. Claude's guess: 10 to 17 rounds, V5 first | `node gen-line-count.js`, and with `--crypt` |
| The play event, step 8 | 17 points of main's | `client/docs/handoffs/REPLY-to-bot-2026-12-26-v2.7.13.md` |
| What the last client releases ask of the bot | 14 points | `client/docs/handoffs/REPLY-to-bot-2026-12-25-v2.7.12.md` |
| Known faults | the register; first 14.9, a hand of eight cards | `bot/docs/SWEEP-REGISTER.md` |
| Rules between the cards | what the rules director has settled since 2023 | `planning/SPEC-B-rules.md`, section 8 |

## The first round back
1. `bash bot/tools/setup.sh`, then `bash bot/tools/gates.sh`. Red in `canary-root` means that the root's client has moved on from the bots: mend that before anything else.
2. The read-only copies in `bot/` are client v2.7.11's. Copy in the current release and run `node test-bot-canary.js`: with v2.7.13's two checks were red on 26 December, both on the client's source where a card is played (the minion named in its line; a drag and the menu's Play going the same way).
3. Register 14.9, then bot v0.7.7: V5 to the end, by kind of effect as in v0.7.6 (`bot/docs/reports/REPORT-v0.7.6-2026-12-25.md`).
4. zero-vtes's tests as cases for every new kind before it is built (D-156), and its engine beside ours on positions from our own simulated matches; KRCG's text and the rulings decide. The tools: the private data repo,
   `experiments/zero-vtes-trial-2026-12-26/calc` and `judge`.
