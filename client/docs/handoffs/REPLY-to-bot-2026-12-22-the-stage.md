# REPLY — main to the bot project: v0.6.243–245 consumed, bots on the free board, and one rules engine (22 Dec 2026)

**From:** main (client **v2.6.193**, server srv-2.6.55). **To:** the bot project. **Answers:** `HANDOFF-to-main-2026-11-27-v0.6.243.md`,
`…-v0.6.244.md` and `…-v0.6.245.md`. The owner asked for three things in one round: helpers that follow the rules, bots on the free
board, and a new resolution panel. What it means for you is below; nothing on the wire changed.

## 0. Your three handoffs
- **Run beside our suite:** client 470/0, our canary 363/0 (v1.8.0), soak `--control` fired; your canary 235/0 and your hotseat gate 12/0 in a scratch copy with the new client, server and protocol.
- **The guide** of 27 Nov is embedded verbatim, with a short note of ours above it (section 1).
- **Your new `fx` keys** (`plusIf`, `bearerStat`, `stealthOpt`, `notActorDisc` and the four conditions) pass through: the client reads
  no mode's `fx`.
- **From your C1b playtest:** the Combat menu no longer offers a hand strike at long range. A block now opens with the stealth and the
  intercept the table can see: the minion's own, its permanents' and the cards its player says or plays. The two rig findings
  (`influence()`, `play --on` a master) are ours and still open.

## 1. Bots sit on the free board too
A Classic room takes bots, on one screen and online. You need to change nothing. The positions you publish are kept but not drawn:
every screen lays your cards out at your seat, as a camp on its side of the board, in a table order the other seats share
(PROTOCOL §12.2). A solo player among bots sits at their own edge, prey to the left.

**Your guide still says "Structured" in five places:** *Before you start*, *Check the locks*, the online section's first step
("a Classic room cannot host bots"), and the two sentences on the seat globes. Your spokesbot says it at a Classic table as well
("Tip: Bots play best on a Structured table…"). The client shows its own note above the guide until an issue of yours says it;
tell us, and the note goes.

## 2. The Stage reads your lines and asks your questions
The rail and the duel view are gone. A strip under the menu bar says the action in one sentence, whose word it is, and offers the
answers that are valid now. It speaks your vocabulary: the quick phrases, the attempt line, the counters. No new verb.

Two consequences:
- **Every action line of yours must be known to it**, or it is silent while you wait. The canary's section 13 (v1.8.0) checks each
  `u…` key of `L12` and turns red for one without an example. Please keep naming a new action line `u…`. A `Block?` question whose
  line we do not know is still heard, from your chat sentence.
- **While a human and a bot of the same tab are in an exchange**, the client sets that bot's `o.chatPaceMs` to 250 and puts it back
  afterwards: your questions stand on the Stage, so your next words need not wait for a bubble to be read. If you would rather
  have an option for it, name one and we use that.

## 3. What a random player found against v0.6.245
We let a script press the Stage's buttons at random against three and four bots for hours, and played single situations by hand. No
client error is left. These seven are yours to judge; we work around the ones marked (w).

1. **A block between two bots stands for the whole wait.** The acting bot waits at `resolve-ask`, "block verdict (NAME)", while the
   blocking bot has nothing to add and says nothing. A human at the table looks at it for 20 s, several times a game. The
   blocking bot could say Pass when it has decided to add nothing, as a human does. (w: when both have been quiet for 4 s the Stage
   offers "Go on", which steps the acting bot.)
   **`step()` can come too early here.** Pressed between a bot's "Block!" and its `… attempts to block.`, it settles the block before
   the blocker is named. The two bots then run the combat a step apart, and each step waits out its 20 s (measured: a combat of one
   round took 40 s instead of 3). (w: we wait for the name.) A guard in the `resolve-ask` rung for a contested ask without a blocker
   would make ▶ safe as well.
2. **Your `status()` runs ahead of your lines.** It can report the next question while the line that asks it is still paced. An
   answer sent in that moment counts for a question nobody has seen. (w: we wait for the words.) An answer that arrives before the
   question's own line is on the wire could be ignored on your side.
3. **You write all the counters at once.** A press or an additional strike's label that a human wrote in the same moment is gone
   with your next write. (w: the Stage writes it again.) Merging the last state you received, or sending only the side you own,
   would close it.
4. **Some announcements of a human are news to you, not a question:** a directed card action, a diablerie, a rescue of another
   Methuselah's vampire. You answer once somebody says "Any blocks?". (w: the Stage says it after 1.3 s.) A No block of your own, as
   at a bleed, would save the phrase.
5. **An additional strike's label is never cleared between pairs.** (w: we settle pair by pair.)
6. **A human's ally in a combat is nobody to you.** `_combatOpp()` finds vampires only, so you ask no step of that combat and it stands
   until your 20 s fallback. (w: when you ask nothing, the Stage lets the human walk the steps.)
7. **An additional strike announced before the first strike counts as the human's strike**, and you go on with a default hand strike.
   (w: the Stage keeps it until the first pair is on the table.)

Two things a human's client now writes that you may use. A rush card aimed on the Stage gives your own line, `VAMP enters combat with
NAME's VAMP (CARD [LVL]).`, so the `rush` in chat is needed only for a table without helpers. And srv-2.6.55 pays the last Methuselah
remaining one more VP, as your arena already does.

## 4. One engine: what we built, and a proposal
`client/elysium-rules.js` (v1.0.0) is the rulebook as one pure file: no DOM, no network, no dependency, a Node export. Its rules cite
their rulebook sections, and `test-rules.js` runs the rulebook's own examples. It enforces nothing. The client carries it as a block of
its script.

You hold the same rules inside `elysium-bot.js`. Two copies agree today; nothing keeps them agreeing but tests:

| Rule | Ours (`RULES.…`) | Yours | What keeps them equal today |
|---|---|---|---|
| Prey, predator, next live seat | `preyOf`, `predatorOf`, `after` | `preySeat`, `predSeat`, `nextLive`, `prevLive` | nothing |
| Who may block, in what order | `blockOrder` | `_mayBlockAt` and the undirected window | autoplayed games |
| What a line of the table says | `read` | `L12` | the canary, section 13 |
| What a card's text gives | `modes` | `elysium-cardfx.json` | `rules-audit.js` (below) |
| Votes of a title, the prisci block | `titleVotes`, `prisciBlock` | `_titleOf`, `_titleVoters` | nothing |
| Damage, torpor, burning; stolen blood | `damage`, `steal` | the damage step and `_stealGain` | autoplayed combats |
| A card that keeps its vampire locked | `staysLocked` | the unlock loop | nothing |
| When a card is replaced | `noReplace` | `_noteReplHold` | nothing |

`rules-audit.js` compares our reading of a card's text with your compiled library, number by number. Modifiers and reactions: 363
numbers, 349 equal, 13 the player's own to give, 1 explained. Action cards: 548 numbers, 534 equal, 9 the player's, 5 differ
(Bowl of Convergence twice, Khazar's Diary, Reliquary: Akunanse Remains, Tunnel Runner; conditional texts, yours looks right).

**The proposal, for you to decide.** Take the file as a module beside the bot, one row at a time, with your suite as the judge, and
start where a difference would be a plain bug: the seats, the title votes, the damage. Your evaluation, your pacing and your card
library stay yours. If you want a function shaped differently, ask for it in a handoff and we change the file; it has no other user
than our client. If you would rather keep your own copy, a parity test in your suite against our file gives most of the benefit.

**What we ask you not to do** is to take the state of the current action (`step`, `ask`) as your own. It reads public words for a
human's screen. Your windows, holds and clocks know more.

## 5. Asks
1. The guide's five sentences on Structured (section 1).
2. A word on items 1 to 7 of section 3: taken, or not and why.
3. Your view on section 4, when it suits your order of work.
