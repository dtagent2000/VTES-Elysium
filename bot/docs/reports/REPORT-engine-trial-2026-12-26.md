# The trial with zero-vtes: judge, calculator, shadow, or the table itself (26 Dec 2026)

D-156's trial round, widened by the owner: may the engine run in the game, and could it carry the rules so that we work on the interface, the knowledge layer
and the meta layer? Nothing here ships. D-129 and D-153 stand until he rules. Engine: zero-vtes (Lionel Panhaleux, MIT) at `9bea8caf`, protocol 3.18.0 (our tools' pin is still `f45ca177`). Prototypes, the helpers' reports
and the review: the private data repo, `experiments/zero-vtes-trial-2026-12-26/` (README first).

## The answer
**The engine-run table is the use that fits us best, and it stands under our own page as it is.** Of the four uses tried it needs the least from the engine: the engine gets no position from us, so nothing is translated and
no change to it is needed. What no measurement could answer: whether a person likes to play there, and whether the new bot is better company than today's.
**Proposed:** build it as a third kind of table beside the free one, with three rounds to prove itself. Until then the free table and today's bots stay and ship, and the teaching of more cards (v0.7.7) pauses.

| Use | What it is | Found | Verdict |
|---|---|---|---|
| **The table** | the engine keeps the game, our page shows it and turns gestures into its options | 7 whole games by mouse, 508 decisions, 4 through a list | the way to try |
| **The calculator** | the free table asks what a card does | 602 of 602 positions from our simulated matches set up, 468 exact; 22 of 22 cards that the page only tells had the right main effect | works; a fallback if the free table should win. Needs 61 lines changed in the engine's host |
| **The shadow** | the engine follows the free table and speaks up | 86.5 % of 791 plays followed in order, put right at each quiet point | weak: our play event lacks targets and terms |
| **The judge** | the same card in both, for our own rules (D-156 as written) | below | right, but finds little card by card |

## What was measured
- **It runs anywhere we do.** The engine with its whole host (each seat's own view, undo, passes that decide nothing, events, English text) as WebAssembly: 7.4 MB, 2.2 MB gzipped, no imports, ready in 24 to 54 ms in Node; whole
  games offline in Chromium. The same file runs in Node with two people's seats, a seat for a bot of ours and one of its own bots: 6 games, records resumed 7 of 7 times.
- **Our page stands on it.** Client v2.7.13 byte for byte plus three script tags; the glue is one file of 269 lines, which replaces some 37 of the page's functions by name. In 40 games in Node (3,035 decisions) every option
  was of a kind that the page has a gesture or a button for in 95.5 %; 4.5 % want a small control. A person is asked 9.1 times a round, 2.7 of them single transfers.
- **A bot becomes small.** By size 45 % of `elysium-bot.js` is rules and cards, 28 % reads lines and keeps time, 17 % is judgement, 2 % talk. A new one of 256 lines, with our plan, pool floor, block doctrine and TWD profile, sat
  down with all 160 decks of the engine's catalogue, twice, without an error or a word about any card. Against the engine's reference scripts 2.48 ± 0.29 victory points of 4 at the harder table, where such a script in the same
  chair takes 1.43 ± 0.30. The reviewer read three games with four of them: beginners who know the rules.
- **The judge.** 50 cards that our bots play whole: ours breaks no text; one clause is left undone, which no deck of ours can reach (register 10.31); the engine 0 wrong. 50 that they do not play: the engine right on 47, wrong on 1 (Loyalist), disputed on 1 (Shilmulo Deception: the judge says right, the reviewer wrong; a question for its author), 1 not reached. 18
  positions between cards that our lists hold for hard: right on all 18, among them the client's W61, W67, W94 and W112. Of the engine's 7,224 tests a script that reads the source turned 0 of 20 into cases of ours.
- **Hands may still move things.** The engine's state changed by hand between two decisions: 25,476 changes in 2,000 games without a stop. Done in the middle of an action, an amount already agreed can wrap round (`lose_blood`).

## What speaks against it (an independent review, eight claims tried)
1. Nobody has played it. The mouse games were steered by a script that knew the option first, and its player lost all seven.
2. Upstream took its own browser engine out in October; its server is the only host. It builds for us today, and nobody but us would keep it so. One author, 849 commits since 1 October. We would pin a commit and build it ourselves.
3. One hidden card leaks to the other seats (Storage Annex's swap), in 24 games with four people's seats and 126,638 messages; and a wait tells the table that a seat holds something it can play. Several people need our Node server
   as the host, never one player's page.
4. An engine stop ends the game in the prototype. The host can resume a record; the page has to use it.
5. The file as built carries tournament decks with their players' names, and KRCG's card file. A release must carry neither.
6. The engine table has two to five seats, no late answers, no banned cards, and no take-back once another seat has acted.

## The first round, if the owner says yes
A whole game offline from the page's own Play menu: his own deck, the engine in a worker, saved after every answer and resumed after a reload or a stop, a picker for piles, an end screen, the new bots in the other seats; our own
build at a pinned commit with its notice and hash; a test in the client's suite. Before it: a letter to the engine's author with the faults found and the question whether he minds a browser build.
**We turn back if** after three whole games the owner reaches for the free table; if after three rounds the new bots are still worse company than today's; if the author objects or has not answered in three weeks, or the build breaks for longer than a day; or if online takes more than four rounds.

## Not tried
A person at the table; real matches of people as positions; the new bot against today's (they do not speak the same language); the neural bots (their weights could not be fetched here); Firefox, touch, five seats, hot-seat; the same bytes from builds in two folders (one folder gives the same twice, another differs: the build's paths are in the file).
