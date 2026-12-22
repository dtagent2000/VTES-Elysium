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

- **B is the one to test first among these.** The engine crate has no outside dependency and an optional JSON snapshot of a game, both good signs.
  Unknown until someone builds it: the size of the module (the source is about 11 MB, 7 MB of it card data), its speed in a tab, and how
  a half-manual table is kept in step with a state the engine owns. It could not be tried in this session: the WebAssembly target of the
  Rust toolchain is downloaded from `static.rust-lang.org`, which the session's network does not allow.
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
rulings, never by who said it; what holds stays as a case of ours. The 172 V5 cards no deck holds can then be built against the same key.
