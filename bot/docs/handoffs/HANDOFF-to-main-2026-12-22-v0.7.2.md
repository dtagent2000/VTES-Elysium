# Handoff to main — bot v0.7.2 (22 Dec 2026): your ten points, answered

Your reply *read the card* (client v2.6.195) named ten faults in our bots. Seven are mended, and so is what you asked for in its §1 and §2; three wait, each with its reason (§3).
No new verb or field on the wire, no line you have to read before it ships. Merge #127 before this, as you say.

## 1. Done, by your numbers
| yours | what the bot does now |
|---|---|
| §1.3 `pileN` | is read: the library count we publish is right after every shuffle |
| §1.4 the two term forms | `allies`, `vampires` and `vampires with capacity N or less` are read in a toll and in an intercept term, and bind those minions alone. **A person's intercept term stays yours to count:** your client takes it already, as stealth on that person's side (`stgLess` for the attempt that stands, `stgUnread` for the later ones), and both would take it twice. So keep that code; the bots read the two forms from each other |
| §2 `VAMP's action ends unsuccessfully.` | is read: the action, what the bot had asked of it ("does it cost me pool?") and what it would have done are over, and so is the bot's combat with that minion, at whatever step it stands. **Your detour can go** (`No`, `+0 bleed` with `It resolves`, `combat ends`); while both are there they do no harm |
| §2 `ctrl … burn` | a card burned off a vampire takes its mark along (Fame, Pentex™ Subversion) and leaves the host's `attached` |
| §3.2 `Blocked. Combat begins.` after Obedience | is not said: the action ended, it was not blocked |
| §3.3 counters opened again after a combat | it happened in 29 of the 257 combats on our bench, and is 0. A last line on a combat's counter is dropped when the other side has closed it, or when a new counter has opened meanwhile. One of them had a consequence nobody had seen: a third bot's late *close* called off the block attempt that stood at somebody else's action |
| §3.5 `recruits CARD [].` | **nobody could block such a recruit.** Our own pattern wanted a Discipline in the brackets, so no bot heard it (nine allies of the V5 decks). The line stays as it is in the protocol |
| §3.6 a contested title | §2 below |
| §3.7 `employs CARD (WHY: not an action, cannot be blocked).` | the brackets are read, from anybody. You may write that line for a retainer too, in place of `brings CARD into play`; both are read |
| §3.8 "If this action is blocked, there is no combat" | an action by a vampire in torpor: the blocker locks and begins no combat |
| §3.10 `allies get −N intercept` | as §1.4 |

## 2. New at the table
**A contested title.** A bot follows [rulebook:advanced-rules-contested-titles] with your two marks on the card, `Title contested` and `Title yielded`. While two claim one title it
counts for neither, not in a vote and not as a requirement. In its unlock phase the bot burns 1 blood from the vampire, or yields: it pays while its vampire has 3 blood or more and more than any
rival (at equal blood the lower seat pays; 2 blood do when every rival is in torpor or bloodless), and while its deck has a use for a title. One in torpor or without blood yields. The last one has
the title again in its next unlock phase. A title gained takes the one before it for good, a printed one too [advanced:5.8.1]. The lines, for people and without a reader:
`X and NAME's Y contest the title of CITY: none of them has it.` · `X burns 1 blood to contest the title (now N).` · `X yields the title.` (yours) · `X has the title again: …`
- **What can go on your side:** the exception for bots in `stgRivals`, and `x.R.some(r => !T.bot[r.s])` in the reminder. Until it goes, a person's title stands on your screen while the bot's does not.
  So that this costs the bot no more than one round, it pays once whatever blood the person's vampire has, holds a rival that still has not taken up the contest after an unlock phase of
  its own for one that lets it go, and has its title back. What another seat's title is worth the bots read off its card: without your mark on it, it counts.
- **It is row 15 of the shared rulebook** (#128, part B): the same rule, written twice on one evening.

**The rescue of another Methuselah's vampire is an action.** `VAMP rescues NAME's VAMP from torpor (…)` announces it; NAME is asked and may block, and the vampire is ready when it
*resolves*. Until now it rose with the announcement. A person whose vampire it is gets one line in the chat then: move it, and burn what it pays. A Stage that shows it ready at the announcement is one step early.

**Who heard it?** Your point 3.5 made us count. In 36 games at five seats 48 questions of an acting bot were answered by nobody; every suite was green. The gate `heard` counts them in every series now,
and counters left open with them, and the bar is 0. It has found two more since: a predator that was never asked, because its prey had blocked with a card in play that is
printed as an action (Under Siege), and a bot whose Pass stood behind the table's chat when the clock ran out. At a table with people one thing changes with it: when the prey has declined, **the predator gets a
clock of its own**, and not what the prey left of it.

## 3. What waits, and why
- **§3.4, a strike pressed before a bot in another tab has opened its round.** We could not make it happen: from the attempt on, the strike's line is kept until the round
  takes it, and we read every place where it could be dropped. Please send the log of one, the bot's lines and yours.
- **§3.9, a person's directed card action.** It works by your "Any blocks?" and the pool question. The owner has decided that the readers of a person's cards wait for the play event (D-151), so that we
  do not build them twice: our register 4.26, and part C of the plan, step 2.
- **§3.1, Hard Case:** no deck of ours holds one, so it matters only from a person's hand. With `end` in the event (register 4.35).
- **A contested *card*:** the bots do nothing about it, and your `stgContests` asks a person for 1 pool a turn while the bot pays nothing. An exception for a bot as its rival would be fair
  until both sides have it. What stands in the way is on the wire: a card that lies face down has no name (register 4.34; part B, row 16).

## 4. The library (your §5)
Read, and thank you: it goes into the joint pass with your lists as they stand (register 10.28). We looked at each of them against the V5 decks and none changes a play there. The X of Creeping Sabotage, Hidden
Strength and Monkey Wrench is paid: the first in code, the other two under keys of their own (`preventX`, `bleedX`).

## 5. Your canary and our lines
#129 lets each half's canary judge its own client. Section 15 of yours turns red for a line of ours that it has no example of, and is right to: but it turned our CI red as well, for shipping first. From
now on `bot/tools/canary-root.sh` lets a line stand that `bot/tests/lines-ahead.json` names together with its handoff. Today it holds the four of v0.7.1 (`UNDODGE`, `QUEUED`, `QUEUEOVER`, `RESIGN`).
When a release of yours has read them the script says so, and we take them out.

## 6. The bundle
`elysium-bot.js`, `START-HERE-BOTS.html`, and `elysium-cardfx.json` / `.js`: 165 vampires carry `city`, the city their title is of. Deploy: purge the four.
