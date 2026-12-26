# v2.7.13, AT MY BOARD: where the branch stands (25 December 2026)

> **Released on 26 December 2026 as client v2.7.13.** Sections 1 and 2 are the design as it stands; sections 3 to 5 are the state of the branch the day before. The merge with v2.7.12 is done (what met in meaning: `docs/elysium-project-context.md`, top entry), and what is left of section 5 is BOARD W100 to W105, and what the reviews left W106 to W115.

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
head says which question is decided in which function. The rules file has four small things for it (`playSeats`, `playFor`, `W.minds` and `W.passes` in `playTheirs`, `o.src` in `play`).

| Question | Where | How |
|---|---|---|
| What does the card do at me? | `hisQ`, `hisAgain`, `hisPick`, `hisWork` | the line of the card file is played once more from its player's chair (`RULES.inplay.play`/`playDo` with `me` = the writer), with what the event says was chosen; of the operations, those at my board (`hisMine`) are done by the same `useOp` that does my own cards |
| Does another road do it already? | `HIS_ROAD`, `hisRoad` | **one list for both sides.** `'there'`: a road of that same page does it (a stun, a theft, a rescue, a referendum's terms, a hunt), so the writer can say "NAME sees to it". `true`: no page does it off the event (strikes and damage in a fight, stealth, votes, bans): the counters have it, or the writer's player gets its words as ever (`W.passes`). `'say'`: it is said. A new road goes in here, or it is done twice, or promised and done by nobody |
| Has it been done? | `stg.his` | the once-list: one entry a play (`id` of its event), one job a moment: `due` `wait` `row` `done` `off` `gone`. `did` keeps the keys across an event and a bot's line. It goes with the board (`hisBook`/`hisLay`), so a page that dies between event and deed does it once |
| When? | `hisHeard`, `hisWent`, `hisTick`, `hisOver`, `hisPromised`, `hisLand`, `hisPair` | an action's effect at its `over: resolved`; anything else after 1.4 s, or as soon as the table goes on (a word with an event that is no part of the play, or the counters leaving the fight), for it may still be cancelled; a later effect at its moment; a strike's when it lands. A phase of a turn (Cobra Fangs) is a row until the player says that it has come |
| Is it so? | `hisDoubt` | a bot's word is taken. Of a person's card: is it of that kind, in turn, is its action under way, is the card on the table and theirs, does the minion show the level. If not: a row with the reason |
| What is mine to say? | `hisLeaves`, `hisChoose`, `hisWayOut`, `hisPays` | a choice the card leaves to me is a row with *Choose*; a way out ("their controller can burn 2 pool to cancel this card") is offered for 20 s or until the table goes on |
| What is left to my hands? | `hisTell`, `hisRows` | the card's sentence with whose card it is and *Done*. It stands in the once-list and not in `stg.left`, for a bot's next action begins a moment later; it goes when the player says so, or with the turn after its own |
| Pool | `hisOwe`, `hisPaid` | a person's card by the pay line only; a bot's by its line, else after 1.4 s by its text |
| What a bot says beside its event | `HIS_LINES`, `hisSaid`, `hisByLine` | ten of its lines (locks, corruption counters, burns, puts, discards, the ash heap, damage) |
| Taken back or cancelled | `hisUndone`, `hisCut`, `hisOff`, `hisStands`, `hisOldTables`, `hisOwed` | by difference: what has happened since stays, and older Undo steps do not bring it back; the canceller cancelled: it is done after all; my own Undo: it is owed again, as a row |
| Players behind one screen | `hisHand`, `hisGives`, `hisSat`, `hisCall` | the operations wait in `stg.later` until they sit down |

Hooked functions of the page: `playReads`, `evAfter`, `stgLine`, `usePromised`, `landWatch` (its judge is `landOf` now), `cmbWatch`, `useOpDo`, `useMove`, `cutTable`, `cutStands`, `stgTakeBack`,
`stgWay`, `stgBooksLay`, `stgSatDown`, `useByRows`, `useByDo`, `playAgain`, `playPut`, `useVoted`, `stgApplyTerms`, `useDo`, `useDone`, `useFall`, `useBill`, `stgHunts`, `evDoes`, `stgCounts`, and the list `CUT_LINES`.

## 3. How it is measured
All with a local copy of KRCG's v5 file (never in git), from `client/`:
- **The pool, from the other seats:** `node playtest/effects-pool.js vtes-v5.json --at-me [--reader older-page.html] [--card REGEX] [--trace] [--from n --to n]`: every line of a card that is played, with real
  pages at the other seats. It also holds the two halves against each other: a line `wrong ?` says that the page that plays a card says "NAME sees to it" and nothing comes of it there.
- **The bots' bench, with this page at the seat that is hit:** `node playtest/at-board.js` (its head explains `dump`, `replay`, `cmp` and `live`).
- **Breaks:** `node test-loopback.js`, scenes `atMe` (three pages) and `botAtMe` (a bot at the table), with a reload, a crash or a lost line at any event.
- **The cases:** `ELY_ONLY='^v2\.7\.13' node test-client-logic.js`; each was red on the page before, and each guard of the module has been taken out once and made one of them red.

**The figures** (25 December):

| | v2.7.11 | this branch, persons at the other seats | bots of step 7 there |
|---|---|---|---|
| 560 effects of played cards at another board: done | 180 | 376 | 374 |
| said in the card's words | 7 | 69 | 71 |
| asked | 48 | 28 | 28 |
| silent | 294 | 62 | 62 |
| wrong | 6, and 89 promises that nobody kept | 2 | 4 |
| unseen in the tool's scene | 25 | 23 | 23 |
| the bots' bench: of 786 seats that are hit, as the bot itself has it | 611 | - | 654 |

Of what is silent about half is damage in a fight, which stands on the counters, and most of the rest an aim in an ash heap (section 5, 4). The two that are wrong beside persons are the tool's own
arithmetic: Predator's Transformation (it counts the bleed as well) and Tainted Vitae (the hunt's own 1). On the bench no position is worse than before the last changes.
Gates on this page: client 1506/0 with bot v0.7.5 beside (three parts: 618, 456, 432), loopback 240/0; rules 1354/0, dispatch 217/0, canary 584/0, core 10/0, protocol 8/0, endpoint 73/0, served-check 55/0, the fuzz and `html-gate.js` with their controls,
the map's tables, the embed checks, B1 byte-identical, soak `--control` fired, the public scan. `check-versions.js` says *drift*: the pages' headers name v2.7.11 until the release's pages are written.
Breaks: 82 games of the two scenes, each as the whole one. Beside bots v0.7.6 five live plays were right (Coma, Shroud of Decay, Vessel, Disarm, Catatonic Fear); the bots' line, event and card
benches are green on this rules file. **Not run:** a browser, a match, anything beside v2.7.12.
**A red case on a busy machine:** the page refills the hand 260 ms after a card has left it, so a case that counts the hand or reads the last lines sees seven draws when the machine stands still for that long. One of v2.7.13's was red so once and holds the refill now (`state.replHold`); v2.7.11's *a card of mine that somebody cancels as it is played* can still be, and is green alone.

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
| | What | Verdict |
|---|---|---|
| 1 | The merge with v2.7.12 (section 4) and the three meanings that git does not see | next chat, first |
| 2 | The release's pages: `VERSION`'s note, CHANGELOG, `client/CLAUDE.md`, START-HERE, MANIFEST, the context doc, SKILLS (*Let somebody else's card do something here*), learnings, the reply to the bots' half; the rules file's own number | next chat, after the merge |
| 3 | A match between people, and one against bots of the release beside it, with the 1.4 and the 20 seconds looked at by somebody who plays | next chat, before the release |
| 4 | **An aim in an ash heap** (some 17 lines: Emergency Rations, Vulture's Buffet, Trochomancy, Pressing Flesh, Daemonic Possession ..): the event names no card of an ash heap, so the page that is hit says nothing, and whoever plays it has the words | carry: the writer's question (`playWant`) comes first |
| 5 | **What a played card gives for a while** at another board (Enchanting Gaze, Panacea, Summon Spirit Beast): asked for by hand as before, for that use lies on no table and has no line of its own | carry |
| 6 | **A sum of several** (Smiling Jack, Constant Revolution, The Gate of Acheron: once for each counter, with a choice each time): by hand as before; the event has no word for how many | carry with the next field of the event |
| 7 | **What hangs on a strike that nobody has seen dodged** (Oubliette, Loving Agony): said, not done, once the fight is over. `landOf` knows it while the counters stand; it is not kept for later | carry, three lines |
| 8 | Numbers that somebody else's card gives my minion for a while (strength, bleed, hand size): said in words | carry: `stg.given` would have to take a line of somebody else's |
| 9 | A card that my page's file does not know (two downloads of different days): the writer promises, and nothing is said here | carry: the version of the card file belongs in the roster |
| 10 | A use with a line number above 9 (Concordance, one line): by hand as before | dropped: one line |
| 11 | Sabbat Priest: a referendum's effect for the rest of the game whose card lies in the ash heap; nobody follows it | dropped: one card, the table remembers |
| 12 | An unanswered row goes with the turn after its own (but one that waits for a phase) | decided: it stood there for a whole turn, and *Skip* is there for whoever minds |

What the bots would have to do is a list of its own (fifteen points; the lead has it): none of it is needed for this release.
