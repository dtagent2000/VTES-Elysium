# v2.7.13, AT MY BOARD: where the branch stands (25 December 2026)

For whoever goes on with the branch `at-my-board` and has read nothing. The build was brought to a clean stop, not to a merge: the module, its rules, its cases and its
measures are done and green; the merge with v2.7.12, the release's pages and a few named points are left (sections 4 and 5).

## 1. What it is
Step 8 of the play event. **What somebody else's card does at my board, my page does**: once, at its moment, with an Undo that both sides understand. What it cannot do, or is not
sure of, stands under my Stage in the card's own words with whose card it is (`Bea's CARD: … (Not done: REASON.) [Do it] [Skip]`). Whoever played it reads `CARD: NAME sees to this
without help: …`. Before it the player who was hit did it by hand, after a word in the chat.

The contract is one number: `play: 8` in the roster (8, or 6 for a page without card file or bookkeeping; never 7). No new verb, no new field. `client/ELYSIUM-PROTOCOL.md` section
12.3, `planning/SPEC-C-play.md` section 8, step 8.

## 2. The design in one screen
One module in the page, *WHAT SOMEBODY ELSE'S CARD DOES AT MY BOARD (v2.7.13)*, just before `function burnCard(c)`: every function begins with `his`, `evMinds` is the other side. Its
head says which question is decided in which function. The rules file has four small things for it (`playSeats`, `playFor`, `W.minds`/`W.passes` in `playTheirs`, `o.src` in `play`).

| Question | Where | How |
|---|---|---|
| What does the card do at me? | `hisQ`, `hisAgain`, `hisPick`, `hisWork` | the line of the card file is played once more from its player's chair (`RULES.inplay.play`/`playDo` with `me` = the writer), with what the event says was chosen; of the operations, those at my board (`hisMine`) are done by the same `useOp` that does my own cards |
| Does another road do it already? | `HIS_ROAD` | the counters (strikes, damage in a fight, stealth, votes), a stun, a theft, a referendum's terms, a cancel, a hunt. **One list for both sides**: `hisPasses` keeps the writer from saying "NAME sees to it" of anything on it. A new road goes in here, or it is done twice |
| Has it been done? | `stg.his` | the once-list: one entry a play (`id` of its event), one job a moment: `due` `wait` `row` `done` `off` `gone`. `did` keeps the keys across an event and a bot's line. It goes with the board (`hisBook`/`hisLay`), so a page that dies between event and deed does it once |
| When? | `hisHeard`, `hisWent`, `hisTick`, `hisOver`, `hisPromised`, `hisLand`, `hisPair` | an action's effect at its `over: resolved`; anything else after 1.4 s, or as soon as the table goes on (a word with an event that is no part of the play, or the counters leaving the fight), for it may still be cancelled; a later effect at its moment; a strike's when it lands. A phase of a turn (Cobra Fangs) is a row until the player says that it has come |
| Is it so? | `hisDoubt` | a bot's word is taken. Of a person's card: is it of that kind, in turn, is its action under way, is the card on the table and theirs, does the minion show the level. If not: a row with the reason |
| What is mine to say? | `hisLeaves`, `hisChoose`, `hisWayOut`, `hisPays` | a choice the card leaves to me is a row with *Choose*; a way out ("their controller can burn 2 pool to cancel this card") is offered for 20 s or until the table goes on |
| Pool | `hisOwe`, `hisPaid` | a person's card by the pay line only; a bot's by its line, else after 1.4 s by its text |
| What a bot says beside its event | `HIS_LINES`, `hisSaid`, `hisByLine` | ten of its lines (locks, corruption counters, burns, puts, discards, the ash heap, damage) |
| Taken back or cancelled | `hisUndone`, `hisCut`, `hisOff`, `hisStands`, `hisOldTables`, `hisOwed` | by difference: what has happened since stays, and older Undo steps do not bring it back; the canceller cancelled: it is done after all; my own Undo: it is owed again, as a row |
| Players behind one screen | `hisHand`, `hisGives`, `hisSat`, `hisCall` | the operations wait in `stg.later` until they sit down |

Hooked functions of the page: `playReads`, `evAfter`, `stgLine`, `usePromised`, `landWatch` (its judge is `landOf` now), `cmbWatch`, `useOpDo`, `useMove`, `cutTable`, `cutStands`, `stgTakeBack`,
`stgWay`, `stgBooksLay`, `stgSatDown`, `useByRows`, `useByDo`, `stgLeftOne`, `playAgain`, `playPut`, `useVoted`, `stgApplyTerms`, `useDo`, `useDone`, `useFall`, `useBill`, `stgHunts`, `evDoes`, `stgCounts`.

## 3. How it is measured
All with a local copy of KRCG's v5 file (never in git), from `client/`:
- **The pool, from the other seats:** `node playtest/effects-pool.js vtes-v5.json --at-me [--reader older-page.html] [--card REGEX] [--trace] [--from n --to n]`: every line of a card that is played, with real
  pages at the other seats. It also holds the two halves against each other: a line `wrong ?` says that the page that plays a card says "NAME sees to it" and nothing comes of it there.
- **The bots' bench, with this page at the seat that is hit:** `node playtest/at-board.js` (its head explains `dump`, `replay`, `cmp` and `live`).
- **Breaks:** `node test-loopback.js`, scenes `atMe` (three pages) and `botAtMe` (a bot at the table), with a reload, a crash or a lost line at any event.
- **The cases:** `ELY_ONLY='^v2\.7\.13' node test-client-logic.js`; each was red on the page before, and each guard of the module has been taken out once and made one of them red.

@@FIGURES@@

## 4. The merge with v2.7.12 (branch `match`)
`git merge-tree --write-tree --name-only match at-my-board` shows it without touching a worktree. Ten places, all of them two additions to one line:
1. `elysium-rules.js`: the list of exports (keep both), and `VERSION` (1.10.0 after theirs, 1.9.0).
2. `elysium-vtes-bord.html`: the `VERSION` line and its history; the embedded rules (do not mend by hand: `node embed-rules.js`); `useByRows` (`usePickRow()+useClaimRows()+hisRows()+…`); the first line of `useOpDo` (theirs, with `minds` and `own1=minds||…`);
   `playPut` (their question for a discard before `D.given`, my `hisHand` after the lines); `stgTakeBack` and `stgSatDown` (one more `else if` from each side).
3. `test-client-logic.js`: both sides' cases stay.

What meets in meaning, and git does not see:
- **`goes to the uncontrolled region`** (Banishment): v2.7.12's page moves my vampire when it hears that line (`useAsideHeard`). Put `put … to uncontrolled` into `HIS_ROAD`, or its words stand under my Stage as well.
- **A cancel that I hold.** 1.4 s is too short for a player who has a card to cancel with. v2.7.12 has a window for what I can still answer (`stgWindowSee`, `stgWindowOf`, `stgWindowShut`): while it is open for this play, a `wait` job waits as well.
- **Cards that change hands or go to their owner's ash heap** (`HOME`, `useHomeHeard`, `useLentSee`): my `burn` and `gone` go through `useOp`, so they should follow; try one card that I have borrowed.
- Undo: v2.7.12 names what an Undo has not said (`undoSaid`); a step of mine is one line and one step (`undoMore('his', …)`).
- The one commit both have: `evDoes`/`stgCounts` at one screen (`seatReads`), taken over by v2.7.12 as it stands here.

## 5. What is left, each with its verdict
@@LEFT@@

What the bots would have to do is a list of its own (fifteen points; the lead has it): none of it is needed for this release.
