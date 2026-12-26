# elysium-bot-CHANGELOG.md — what each round changed, newest first (from 27 Nov 2026; RULINGS D-145)

One entry a round, a release or not, on this template and at most 1,500 bytes (`tools/round.py check`, which
`tools/doc-budget.sh` runs). The details, the predictions and the reading of the last round's live in the round's report.

    - **vX.Y.Z, or the round's name (date[, bot vX.Y.Z, no bot change]; PR #n)** — what changed and why, in a few sentences,
      with the RULINGS lines and the BOARD line it answers.
      *Gates:* (pending)
      *Egress:* (pending)
      *Report:* `reports/REPORT-<round>-<date>.md`.

The two pending lines are `tools/round.py save`'s to render, from `docs/round-record.json`; each field starts its own line.

The entries of 9 Sep – 27 Nov 2026 (bot v0.1 to v0.6.243 and the rounds without a release to C1) are frozen in
`history/elysium-bot-CHANGELOG-to-v0.6.243.md`.

- **The two bots compared (26 Dec 2026, bot v0.7.6, no bot change; PR #156)** — the gap the engine trial left: today's bot beside the small one, by 80 games a side, the same positions put to both, and two blind readings.
  Two readers of eight games graded today's 5.75 and 6.5 of 10 as company, the small one 3.75 and 4.5: an indication, not a proof. Move by move they are level where they differ. The small one's first work is written down.
  Register 14.9 (a hand of eight, active) and 13.28 (pool spent when nearly out).
  *Gates:* `tools/gates.sh` on `bots-compared` `431b359` (26 Dec; bytes `00862dc5` / `3cd53f78` / cardfx `29ef02d2`): PASS 22 · FAIL 1 · SKIPPED 0 (doc-budget FAIL). CI's suite ×3: not read. the one FAIL is doc-budget on this entry's own pending lines, which this record fills
  *Egress:* 12 findings (stale-doc 7, unproven 5) in 1 pass (Fable), 12 answered
  *Report:* `reports/REPORT-bots-compared-2026-12-26.md`.
- **The trial with zero-vtes (26 Dec 2026, bot v0.7.6, no bot change; PR #155)** — D-156, widened by the owner to its engine in the game (D-129, D-153 stand until he rules).
  Four uses tried: a table that the engine runs under our own page, a calculator beside the free table, a shadow that follows it, a judge of our rules. The first fits best and needs no change to the engine; a bot there is small.
  The judge found one latent clause of ours undone (register 10.31). `tests/lines-ahead.json` is empty: client v2.7.13 reads the seven lines, and `main` was red on it. Proposed: a third kind of table, three rounds to prove itself, v0.7.7 waiting.
  *Gates:* `tools/gates.sh` on `engine-trial` `e87092e` (26 Dec; bytes `00862dc5` / `3cd53f78` / cardfx `29ef02d2`): PASS 22 · FAIL 1 · SKIPPED 0 (doc-budget FAIL). CI's suite ×3: not read. the one FAIL is doc-budget on this entry's own pending lines, which this record fills
  *Egress:* 8 findings (stale-doc 5, unproven 2, rule-missed 1) in 1 pass (Fable), 8 answered; an independent review of the trial itself before it (Fable)
  *Report:* `reports/REPORT-engine-trial-2026-12-26.md`.
- **v0.7.6, what keeps a card in a bot's hand (25 Dec 2026, bot v0.7.6; PR #152)** — D-154 to D-156. 155 play lines more are acted on (2,329 of 3,626); those left fell from 9,155 uses in tournament decks to 4,856.
  New: cancels as a card is played; answers at a block and before the votes; what holds for a round or a combat; piles; bans.
  Beside a person: one prevention at a time, every round has its end, additional strikes; their cancel finds a bot's card in an online room.
  Mended: bans in a fight, cards of a fight that never was, Fame of an ousted Methuselah. The card bench compares two sides' books.
  *Gates:* `tools/gates.sh --sim --smokes` on `bot-v0.7.6` `ce5b9d4` (25 Dec; bytes `00862dc5` / `3cd53f78` / cardfx `29ef02d2`): PASS 26 · FAIL 1 · SKIPPED 0 (doc-budget FAIL; sim-240 240 matches: DIVERGED 52, SAME-PLAY 171, SAME-PLAY* 17 · 0.7.5 -> 0.7.6, with the version put back: 240 matches: DIVERGED 52, SAME-PLAY 171, SAME-PLAY* 17 · ana-gates PASS (9 of 9) · bytes 00862dc5 3cd53f78 29ef02d2). CI's suite 3051/0 ×3, `bot-gates` success on `79e44f3`. the FAIL: this entry's own pending lines
  *Egress:* 35 findings in 6 passes (Opus 9, 7; Fable 7, 9, 3, 0), 35 answered; a match and three checks at the page
  *Report:* `reports/REPORT-v0.7.6-2026-12-25.md`, `handoffs/HANDOFF-to-main-2026-12-25-v0.7.6.md`.
- **v0.7.5, the bots read the card file, and the play event (24 Dec 2026, bot v0.7.5; PR #148)** — D-151, D-154, D-155; the register's `{card}` and `{event}` entries, 4.4, 6.1, 11.24.
  What we play comes from the card file, a line at a time with its limits, requirements, prices and what falls due: 1,796 of the library's 2,390 cards, 949 vampires. A card is played whole or kept in hand (242 are).
  With client v2.7.0 a person's play comes as facts beside its line; what it does to a bot happens once, at their page or at ours, and what is cancelled or taken back is undone. Every play of ours carries its event.
  New gates: `test-lines.js`, `test-play-event.js`.
  *Gates:* `tools/gates.sh --sim --smokes` on `bot-v0.7.5` `6468370` + the working tree (25 Dec; bytes `3228645c` / `cfaba565` / cardfx `36299852`): PASS 26 · FAIL 1 · SKIPPED 0 (doc-budget FAIL; sim-240 240 matches: DIVERGED 157, SAME-PLAY 83 · 0.7.4 -> 0.7.5, with the version put back: 240 matches: DIVERGED 157, SAME-PLAY 83 · ana-gates PASS (9 of 9) · bytes 3228645c cfaba565 36299852). CI's suite 3023/0 ×3, `bot-gates` success on `fcb8d59`. the one FAIL is doc-budget on this entry's own pending lines, which this record fills
  *Egress:* 40 findings in 6 passes (Opus 8, 10; Fable 9, 7, 3, 3), 40 fixed
  *Report:* `reports/REPORT-v0.7.5-2026-12-24.md`, `handoffs/HANDOFF-to-main-2026-12-23-play-event.md`.
- **v0.7.4, the card file (23 Dec 2026, bot v0.7.4, no change of play; PR #146)** — D-153 to D-155; the shared plan's part A, rounds 1 to 3.
  `elysium-cards.json` / `.js`: every card of the library and the crypt line by line, how it is played and what it does in play, for the client's
  helpers and for us. Made by `cards/build.js` from `cards/settled.json`, where each of the 4,212 cards stands as somebody left it who had read it against
  the text and the rulings, twice; one card in fifty still says something small that is wrong. New gates: the same bytes again, and what is printed against
  the lines (`cards/lint.js`); a card KRCG corrects or adds later is named and turns nothing red. Nothing of ours reads the file at the table yet. Gone: the sweep's review sheet and cross-check, which it replaces.
  *Gates:* `tools/gates.sh` on `cards-readings` `df080c6` (24 Dec; bytes `7010303a` / `81555dd3` / cardfx `c86b6fa8`): PASS 21 · FAIL 1 · SKIPPED 0 · NOT RUN 1 (doc-budget FAIL; sim-240 NOT RUN the bot or cardfx changed: a behaviour change needs --sim). CI's suite 3021/0 ×3, `bot-gates` success on `36a3d8a`. the one FAIL is doc-budget on this entry's own pending lines, which this record fills; sim-240 has nothing to compare: of the bot's bytes only the version line differs from v0.7.3's
  *Egress:* 31 findings in 8 passes (Opus 10, Fable 7, 4, 3, 2, 4, 1, 0), 31 fixed
  *Report:* `reports/REPORT-card-file-2026-12-23.md`.
- **v0.7.3, whose word comes first (23 Dec 2026, bot v0.7.3; PR #138)** — R-50; the register's 1.6, 8.11, 11.20, 11.21, 12.11, a part of 11.19.
  A blocked Childe got no combat while its namesake lay in torpor; some sixty places now ask which of two is meant. A steal takes what is there.
  Eagle's Sight [AUS] waits for the target's decline and is one attempt. A silent person's time that runs out is a decline: the acting bot says
  so, and the predator has its turn. A refused attempt is told to its seat. "It resolves" ends an action from the acting seat alone. The
  console names no library card outside debug. `ana-gates.py` 1.4.0: `fought`.
  *Gates:* `tools/gates.sh --sim --smokes` on `bot-v0.7.3` `60b7931` (23 Dec; bytes `55086894` / `a19f7dd4` / cardfx `c86b6fa8`): PASS 26 · FAIL 0 · SKIPPED 0 (sim-240 240 matches: DIVERGED 2, SAME-PLAY 238 · 0.7.2 -> 0.7.3, with the version put back: 240 matches: DIVERGED 2, IDENTICAL 8, SAME-PLAY 230 · ana-gates PASS (9 of 9) · bytes 55086894 a19f7dd4 c86b6fa8). CI's suite 3021/0 ×3, `bot-gates` success on `60b7931`.
  *Egress:* 15 findings in 4 passes (Opus 11, Fable 3, 1, 0), 15 fixed
  *Report:* `reports/REPORT-v0.7.3-2026-12-23.md`.
- **v0.7.2, who heard it (22 Dec 2026, bot v0.7.2; PR #130)** — D-153, R-49, main's ten points, seven mended. Rules: nobody could block a
  recruit that needs no Discipline (nine V5 allies); a contested title counts for nobody and is paid for or yielded, a gained one takes
  the old for good; its Methuselah may block the rescue of a vampire; a term binds the kind of minion it names; an action called off
  lands nothing and its combat ends. Hearing: no late line touches another seat's counter, a Pass behind the chat is waited for, the
  predator gets a clock of its own. `ana-gates.py` 1.3.0: `heard`, the bar 0; the bench fails on it too. cardfx-compile 1.15.0: a
  title's city. `tools/canary-root.sh`: a handed-over line stands until main has read it.
  *Gates:* `tools/gates.sh --sim --smokes` on `answer-key` `00066d2` (22 Dec; bytes `3c43f277` / `57f45198` / cardfx `c86b6fa8`): PASS 25 · FAIL 1 · SKIPPED 0 (doc-budget FAIL; sim-240 240 matches: DIVERGED 10, SAME-PLAY 230 · 0.7.0 -> 0.7.2, with the version put back: 240 matches: DIVERGED 10, SAME-PLAY 230 · ana-gates PASS (8 of 8) · bytes 3c43f277 57f45198 c86b6fa8). CI's suite ×3: not read. doc-budget: two lines pending then
  *Egress:* 28 findings (half-done 17, stale-doc 5, rule-missed 2, unproven 2, test-weakened 2) in 3 passes (Opus 23, Fable 2, 3), 28 fixed; the last fixes read by no new reviewer (the owner's call)
  *Report:* `reports/REPORT-answer-key-2026-12-22.md`, its second part.
- **v0.7.1, the answer key (22 Dec 2026, bot v0.7.1; PR #130)** — D-153, R-44, R-48. Of zero-vtes's 362 tested positions about our cards
  232 could be judged on the V5 bench; v0.7.0 had 19 wrong (8.2 %), all mended as rules corrections. What a card gives an action lasts
  until it ends and comes afresh at a second block; a target that no longer qualifies: no effect, no cost; a queued combat comes before
  the unlocks; a retainer keeps its version (register 1.1, 1.2); an attempt that stands pays a toll or is resigned; two ousted together
  pay one bounty; a card put on my own minion asks my predator too; a new game keeps nothing of the last. The bench fails a wait on a
  safety net and plays each case twice with the same bots. Four new lines, an ask to main: the v0.7.1 handoff.
  *Gates:* `tools/gates.sh --sim --smokes` on `answer-key` `190d263` (22 Dec; bytes `66ec31b0` / `11955fb9` / cardfx `dc70f17e`): PASS 25 · FAIL 1 · SKIPPED 0 (doc-budget FAIL; sim-240 240 matches: DIVERGED 10, SAME-PLAY 230 · 0.7.0 -> 0.7.1, with the version put back: 240 matches: DIVERGED 10, SAME-PLAY 230 · ana-gates PASS (7 of 7) · bytes 66ec31b0 11955fb9 dc70f17e). CI's suite 2965/0 ×3, `bot-gates` success on `a1c90d1`. doc-budget: two lines pending then
  *Egress:* 30 findings (half-done 18, stale-doc 7, unproven 3, test-weakened 2) in 3 passes (Opus 18, Fable 8, 4), 30 fixed; the last fixes read by no new reviewer (the owner's call)
  *Report:* `reports/REPORT-answer-key-2026-12-22.md`.
- **v0.7.0, the V5 library (22 Dec 2026, bot v0.7.0; PR #126)** — D-150, D-152. Every card of the 18 V5 decks read clause by clause and
  played: 308 of 308 library cards (212 before), 76 of 76 vampires' own texts, through one card engine; rules corrections in the finished
  decks ride along. The 13 other V5 decks stand in the client's menu. The discard phase throws the card that has waited longest
  (`flowDiscard`); near the end somebody stays up for the bounce in hand (`lastStand`), a prey in reach gets every bleed (`killTurn`), an
  expert never hunts by choice. A block between two bots ends with both sides' last word (`contestMs`), a human's ally gets its combat
  steps (the handoff, §7). New: the V5 card bench, `ana-req.py`, `ana-hindsight.py`, `tools/coin-bench.py`, 43 line
  shapes for main's §12. Register 135 → 109.
  *Gates:* `tools/gates.sh --sim --smokes` on `v5-complete` `a441b68` + the working tree (22 Dec; bytes `d821b9ce` / `ae6e403c` / cardfx `dc70f17e`): PASS 26 · FAIL 0 · SKIPPED 0 (sim-240 240 matches: DIVERGED 240 · 0.6.245 -> 0.7.0, with the version put back: 240 matches: DIVERGED 240 · ana-gates PASS (7 of 7) · bytes d821b9ce ae6e403c dc70f17e). CI's suite 2956/0 ×3, `bot-gates` success on `a441b68`.
  *Egress:* 118 findings (half-done 72, stale-doc 28, unproven 9, test-weakened 8, rule-missed 1) in 11 passes (Opus 74, Fable 11, 5, 4, 4, 3, 9, 5, 2, 1, 0), 116 fixed, 2 settled
  *Report:* `reports/REPORT-v5-library-2026-12-22.md`.
- **v0.6.245, 11.11 (27 Nov 2026, bot v0.6.245; PR #122)** — D-149. One block attempt at a time (the rulebook): no bot attempts
  while another seat's attempt stands (only a seat that may block holds one) and the acting bot takes up one (a human who tries is
  told); an undirected action's predator weighs after its prey's decline, the pool question's window included (a record of a human's
  earlier action superseded by the next "Any blocks?" of a new action, noted when pool was at stake); a human blocker's Pass
  resolves the human's own attempt (no decline); a later attempt keeps the actor's booked stealth. Riders (D-92): a human's No
  answers a block question (4.25); the turn-end note is silent at 0 pool and names the action otherwise, a human's 0-pool record
  closing at the bot's decline (11.12). Register 11.13–11.17 new. Section 189.
  *Gates:* `tools/gates.sh --sim` on `r11-11` `58cb57d` + the working tree (28 Nov; bytes `421f5256` / `c92475b9` / cardfx `21ef103f`): PASS 20 · FAIL 0 · SKIPPED 0 (sim-240 240 matches: SAME-PLAY 240 · 0.6.244 -> 0.6.245, with the version put back: 240 matches: IDENTICAL 240 · ana-gates PASS (6 of 6) · bytes 421f5256 c92475b9 21ef103f). CI's suite 2878/0 ×3, `bot-gates` success on `cf2cf29`.
  *Egress:* 26 findings (half-done 20, unproven 3, stale-doc 3) in 6 passes (Opus 5, Fable 4, Fable 5, Fable 5, Fable 3, Fable 4), 22 fixed, 4 listed
  *Report:* `reports/REPORT-11-11-2026-11-27.md`.

- **C1b (27 Nov 2026, bot v0.6.244; PR #121)** — D-148 (the owner's card). The card chain's gaps fixed:
  a bleed card's header stealth (9.13); a stealth mode's bleed and its limited slot (10.17), said once the blocks are
  declined, a reduction before it read off the actor's total; at the same stealth a stealth card's bleed wins unless a limited
  modifier adds more, the owner's keep rules first; the "or" option (10.25); the actor's title and sect (7.5); a mode's price and the
  action's form (7.6). Compiler v1.13.0. Readers, 164 verdicts: the 13 other V5 decks' flagged cards (10.26), the extra-cost
  flags (7.9), the agreeing rows' sample (6 of 60 ours wrong: C1c). Unread rows 92 → 65.
  *Gates:* `tools/gates.sh --sim --smokes` on `c1b` `6ebc0e8` + the working tree (27 Nov; bytes `41d04006` / `f67335d4` / cardfx `21ef103f`): PASS 20 · FAIL 1 · SKIPPED 0 (sim-240 240 matches: DIVERGED 115, SAME-PLAY 125 · 0.6.243 -> 0.6.244, with the version put back: 240 matches: DIVERGED 115, SAME-PLAY 125 · ana-gates PASS (6 of 6) · bytes 41d04006 f67335d4 21ef103f; v5-smokes FAIL 13 of 14 smokes PASS · banuhaqim:FAIL (5 of 6)). CI's suite 2854/0 ×3, `bot-gates` success on `71d4cf1`. v5-smokes: banuhaqim's steal pair is on v0.6.243's bytes too, the same seed (re-run)
  *Egress:* 12 findings (stale-doc 4, half-done 3, unproven 3, rule-missed 2) in 4 passes (Opus 6, Fable 4, Fable 2, Fable clean), 12 fixed, 0 listed
  *Report:* `reports/REPORT-c1b-2026-11-27.md`.

- **The card chain (27 Nov 2026, bot v0.6.243, no bot change; PR #120)** — D-147, each the recommended option on the owner's
  card, after his yes to the proposal: the abstract table's first layer (`elysium-bot-abstract.js`: a state built directly, real
  bots on the client's bridge, the virtual clock; its own rules rulebook-cited), the reader gate (`gen-reader-gate.js`: 360 gated
  rows, 92 unread, listed by register entry) and the scenario bench (`test-card-scenarios.js`: 297 scenarios in four windows, one
  row listed), all three in `tools/gates.sh` and CI; the readers' data file (readers v1) with C1's side notes read (15 hold: 9.12,
  10.24) and the agreeing rows' sample drawn for C1b; new register entries 7.7, 7.8, 9.13, 9.14, 10.23, 10.25. D-146: Claude
  merges on the owner's yes. The ceiling 187 KB. STATUS Next 1.
  *Gates:* `tools/gates.sh` on `card-chain` `27c5f5d` (27 Nov; bytes `14d48ac8` / `bae2970e` / cardfx `c4b9545e`): PASS 18 · FAIL 0 · SKIPPED 0. CI's suite 2841/0 ×3, `bot-gates` success on `2e8abaa`.
  *Egress:* 10 findings (stale-doc 6, test-weakened 2, half-done 1, unproven 1) in 3 passes (Fable 7, Fable 3, Fable clean), 10 fixed, 0 listed
  *Report:* `reports/REPORT-card-chain-2026-11-27.md`.

- **The documentation diet (27 Nov 2026, bot v0.6.243, no bot change; PR #119)** — D-145: the owner's go-ahead on Claude's six
  steps after C1, and the recommended options on the round's card. A round's figures are written once, in the round record
  (`tools/gates.sh` writes it; `tools/round.py` saves it, renders STATUS's gates block, this entry's two lines and the PR's
  gate section, and fails on drift); this template, at most 1,500 bytes; STATUS generated but for Next; RULINGS holds the rule
  (every id kept); the budget a ceiling, one in, one out (CI fails a rise of the total with no new D-line); the standing pages
  207 → about 183 KB, nothing binding cut; the zero-vtes readings a section of the round's report; the old CHANGELOG, the
  register as it stood and nine delivered round specs frozen in `docs/history/`.
  *Gates:* `tools/gates.sh` on `docs-diet` `eb0f3c8` (27 Nov; bytes `14d48ac8` / `bae2970e` / cardfx `c4b9545e`): PASS 16 · FAIL 0 · SKIPPED 0. CI's suite 2841/0 ×3, `bot-gates` success on `cca8d0c`.
  *Egress:* 12 findings (rule-missed 4, half-done 4, stale-doc 4) in 3 passes (Fable 11, Fable 1, Fable clean), 12 fixed, 0 listed
  *Report:* `reports/REPORT-docs-diet-2026-11-27.md`.
