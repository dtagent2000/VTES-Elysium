# A shared engine that can carry the helpers — what the options are (22 Dec 2026, for the owner)

The question on the table: one game engine for the client's helpers and the bots. This is a reading, not a decision; D-83 (nothing of
zero-vtes at run time) stands until the owner changes it.

**The owner's answer, the same day:** the bots stay playable offline on an engine of our own, with no coupling to zero-vtes; D-83 and D-129
stand. That closes A and B below, and the WebAssembly test with them. What is left is ours either way: C, or **E** (the client's rules file
and our card library), which is the proposal. D stays what it is today, a second reading at development time (D-125).

## What such an engine has to do here
1. Know what each card does, exactly, for any deck a player brings — not only the 18 V5 decks.
2. Run in the player's browser, offline too: the hotseat with bots is what Elysium has that the others have not.
3. Serve a free table as well: say what is legal and what follows, without forbidding the gesture.
4. Let our bots sit at it.

## The options
| | knows the cards | offline | free table | our bots |
|---|---|---|---|---|
| **A. zero-vtes on a server**, an "engine table" as its own page on Elysium sketches it | all of them | no | no: its table, its rules | no: they read lines; its own bots sit instead |
| **B. zero-vtes in the browser** (its Rust engine built to WebAssembly) | all of them | yes | a helper that lists the legal options beside the free table | yes, with an adapter: the engine offers options, our strategy layer picks |
| **C. Our own card engine grown into a library** (cardfx + the bot's engine block) | 308 V5 cards read clause by clause and played, about 1,700 with some effect | yes | yes, it is built for it | already |
| **D. Its exported definitions as data** (`data/defs.json`) under our own helpers | all of them, as far as our interpreter goes | yes | yes | indirectly |

- **B is no unknown**, which the first version of this page got wrong: the engine ran in the browser as WebAssembly until 14 October, when its
  maintainer took the module out because the games moved to his server (`crates/wasm` before `6ee3e874`; the package was 1.1 MB at its first
  build, and 24 of the recorded games with a person at the table were played on it). Offline play does not rule it out. What it costs is a
  shell of our own to keep, and a table where every step goes through the engine.
- **C costs the most over time**: every card outside the V5 decks is ours to model and to keep right.
- **D is the cheap half-step**: costs, stealth, intercept, bleed, votes and damage read from their definitions with a credit line, no
  engine at all. It needs D-83 changed too.
- **A gives up** the offline table and our bots.

## What the client side has built since (PR #127, 22 Dec; read after the lines above were written)
`client/elysium-rules.js`: the rulebook as one pure file (no page, no network), 472 lines, its rules citing their rulebook sections, with
tests of the rulebook's own examples. It reads the table's lines and says where the current action stands; it forbids nothing. The bots
sit at the open table with it (client v2.6.193). That is a fifth option, and it changes the order:
- **E. The client's rules file for the rules, our card library for the cards.** It covers points 2 and 3 above now, runs offline and on a free
  table, and our bots can take it row by row under a parity test. It does not cover point 1: what each card does stays with a card
  library, ours (the V5 cards) or zero-vtes's definitions (all of them, option D).
- So the split is by layer: **the turn, the action, the vote, the combat** in the client's file; **the cards** in a library beside it. B is then
  the test of whether a finished engine could replace both later, not the first step.

## What holds whatever is chosen
- **The structured play event first** (the 28 Nov handoff): who plays what, at which level, at which target, in which action. Every option
  needs it, the bots at the open table need it, and it takes away the lines a bot has to guess from today.
- **No more rules engines.** There are three now: zero-vtes, the client's file and the V:TES part of our bot. The last two should become one,
  with a parity test from the first day.
- **Ask the maintainer early** if B or D is chosen: the licence (MIT) allows both, and their own page on Elysium
  (`docs/platforms/elysium.md`) already lists what would have to be settled.

## A fresh assessment (the same day, at the owner's request: does our way of working hold, or should we switch?)
Asked as if nothing were built yet. Counted on 22 December; the tournament archive is KRCG's, 997 decks since January 2024.

| | ours | zero-vtes |
|---|---|---|
| card facts, where the two differed (C1, 263 rows read against KRCG's text) | wrong 128 times | wrong 0 times |
| library cards played by the rules | 308 | 2,372 |
| the same, as a share of the library copies in tournament decks | 69 % | 100 % |
| a table where people move cards freely and talk | yes | no: every step is a choice the engine offers |
| offline | yes | it has been, until 14 October |
| a match in the computer | about 1.8 s (thinking bots) | 0.04 s (random players) |

**Verdict: keep our own bot and rules, change where the card facts come from, and what we measure against.**
- **Why not switch:** the bots are to sit at every table, the open one too. An engine that owns every step cannot follow a table where cards
  are dragged freely, so our own reading bot would still be needed beside it: two systems, not one. That holds with nothing built yet.
- **What no longer holds:** "offline" as a reason, and our own compile of card text as the source of facts.

**Four adjustments, proposed:**
1. **Card facts from zero-vtes's exported definitions** (`data/defs.json`, MIT, with its credit), written by a generator into our own format,
   for every card we have not read ourselves. Data at build time, no engine, offline. It needs the owner's word: D-125 keeps their data out
   of the repository.
2. **The next cards by what people play, not by set.** The 125 most played library cards outside our decks take us from 69 to 90 % of the
   copies in tournament decks, 259 take us to 95 %; the 172 V5 cards left give 8 % (34 of them are among the 125). Of the 125, 37 are made
   of effects our 308 use already; the rest bring 168 new ones, where the 308 took 646. The long tail is not worth it: the other 1,900 or
   so ask for about one new effect each. Vampires: our 186 are 41 % of the crypt copies, 58 more make 70 %.
3. **Rules out of the bot, into the client's rules file** (option E), a row at a time. The bot is one file of 16,400 lines where rules, choices
   and talk are woven together. Beside it the structured play event (D-151): 32 of the register's 109 open problems are about reading
   another seat's sentences (classes 3 and 4), and the event is aimed at those, at every table.
4. **Measure against something that is not us.** Bots that share a blind spot cannot show it to each other: the round's two largest mistakes
   had survived every series before it, and this round's turning of weights gave nothing that held in a second sample. So: zero-vtes as the
   answer key for rules (below), people for play, with every match against a person kept as a result. We have no such number for our bots.

**What would change this verdict:** the answer-key round finds more than one in ten of the positions wrong on cards we have read clause by
clause; or the client ends up with a table where every step is enforced anyway. Then zero-vtes underneath is the better base. Short of that
there is a middle way, not tried at any scale: the engine as a box to ask, not as the referee — a position is built from the table as it
stands, the question is put, the position is thrown away. The answer-key round builds the very translator that would need.

## What zero-vtes is still good for: an answer key for cards in play (tried the same day, outside the repository)
The cross-check compares numbers; its engine can be asked about play. The engine crate builds natively in 1 min 38 s with no network,
and its test helpers set up a position, list the legal plays and read the table afterwards.
- **One position, both sides**: a bleed, Conditioning, Deflection to the third seat. The same table on both: pools 30, 30, 26, and both
  vampires one blood down.
- **Positions that stand ready**: its ledger of rulings names 336 tests about our library cards alone (207 of the 308) and 29 about our
  vampires (24 of them).
- **Twelve of its tests that touch our cards, drawn at random** (seed 20261222) and read against our code, not run: four are about cards
  no V5 deck holds, seven are handled here already, one is a gap the register holds (Night Terrors by a vampire that does not block, 11.6).
- Its trained bot's weights are not in its repository, so how it *chooses* its plays cannot be compared from the source.

**Proposal** (waits for the owner's word): a round that puts these positions to our bench. A difference is judged by KRCG's text and the
rulings, never by who said it; what holds stays as a case of ours. The next cards can then be built against the same key.
