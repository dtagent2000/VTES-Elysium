# How to take our own rules up again

Written on 26 December 2026, when the work on teaching our own bots and helpers more cards was paused, not ended, while the owner weighs a table run by zero-vtes's engine
(`reports/REPORT-engine-trial-2026-12-26.md`, `reports/REPORT-bots-compared-2026-12-26.md`). Nothing has been removed: the free table and these bots are in the download and play as before.

## The state to come back to
**Commit `a52065a` on `main`**: bot v0.7.6, client v2.7.13, srv-2.7.6, rules 1.10.0, the root the same as both halves. All gates were green on it. `git checkout a52065a` gives all of it back, whatever has happened since.

## While it is paused
- The free table and its bots stay in the download. What breaks is mended; no new cards are taught.
- `bot-gates` and `client-gates` go on running on every pull request, so a change that harms them shows at once.
- What ages: cards that KRCG adds or corrects (the card file names them, `cards/`), and what the client changes that the bots do not follow.

## Where it stopped
| | Left | Where |
|---|---|---|
| All of V5 for the bots | 144 of 1,423 lines on 104 cards | `node gen-line-count.js --v5 --list` |
| The rest of the library | 2,686 lines on 1,729 cards; 10 to 17 rounds at December's pace (an estimate) | `node gen-line-count.js` |
| The play event, step 8 | 17 points of main's | `client/docs/handoffs/REPLY-to-bot-2026-12-26-v2.7.13.md` |
| What the last client releases ask of the bot | 14 points | `client/docs/handoffs/REPLY-to-bot-2026-12-25-v2.7.12.md` |
| Known faults | the register; first 14.9, a hand of eight cards | `SWEEP-REGISTER.md` |
| Rules between the cards | 57 points of the rules director's | `../../planning/SPEC-B-rules.md` (section 8) |

## The first round back
1. `bash bot/tools/setup.sh`, then `bash bot/tools/gates.sh`: what is red has aged. Main's own release first (`tools/canary-root.sh`).
2. The read-only copies in `bot/` are client v2.7.11's. Copy in the current release; two canary checks were red with v2.7.13's on 26 December, one of them about a drag and the menu's Play.
3. Register 14.9, then bot v0.7.7: V5 to the end, by kind of effect as in v0.7.6 (`reports/REPORT-v0.7.6-2026-12-25.md`).
4. zero-vtes as the judge of every new kind of card before it is built, and by night on positions from our own simulated matches (the private data repo, `experiments/zero-vtes-trial-2026-12-26/calc` and `judge`).
