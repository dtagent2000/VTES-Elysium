# BOARD — the open asks (24 Dec 2026, v0.7.5). A line is deleted when done; found work is added as a line (a card
problem the sweep finds: an entry in `SWEEP-REGISTER.md`, D-135).

Format: **ask**: why. *Done when* condition. Docs: the pages a round touches. The owner orders the board; a round takes one line
(or a few that belong together — the combining rule). Questions for the owner are not here: they are `RULINGS.md` O-lines.

## The cards (D-154, D-155; the shared plan, #128, part A §8 and part E §10)
- **The cards a bot keeps in its hand** (`gen-line-count.js`, `--why`): what v0.7.6 left of the play lines, by weight, is in `reports/REPORT-v0.7.6-2026-12-25.md`; and what is in play is further behind.
  Paused with all of this section (D-157), V5 first when it goes on: 144 of 1,423 lines left (`gen-line-count.js --v5 --list`; D-156). *Done when* each is carried out, or ruled to stay in the hand.
- **Nobody can save a bot**: with no pool left it is out before anybody could play Life Boon (61 decks). *Done when* it waits for it.
- **What has no model**: the prisci's shared block, counters by name and owner, blood hunts, one action directed at several Methuselahs. *Done when* each has one, or its reason.
- **The old library's hand entries** (297 cards, 90 vampires): the finders and planners read them beside the file. *Done when* the last key that the file says is gone, and the old file with it.
- **What the file says in words**: 404 lines on 321 cards, 55 cards with a sentence in no line. *Done when* each has its word, or its ruling.
- **What an engine has to do between the cards**: 57 points from the director's answers since 2023 (the shared plan, part B §8).
  *Done when* each is a row's case, on both sides.
- **C's riders** (the sweep's, `specs/spec-card-sweep-2026-11-18.md` §11.10): the title family, the ledger's grade column, Hunting the Quarry. *Done when* each is
  built, or gone with the old library.

## With the next bot release (main's replies of 23 Dec, `client/docs/handoffs/REPLY-to-bot-2026-12-23-*.md`, and one of ours)
- **A bot that is put out stays out** (*the seat*, §2): an `err` with the `code` `kicked` or `moved` is no dropped line, yet a bot of its own process
  dials again, five times. *Done when* a case holds it.
- **Four points for `bot-gates.yml`** (*the gates*): a run started by hand answers for the pull request's own, the scan reads the last commit's
  message only, a changed base starts no run, the shared folder. *Done when* each is mended or ruled out.

## When main has shipped (its `client/docs/BOARD.md`; the register's braces)
- **W39**, the two lines of an action that comes to nothing (handoff of 23 Dec): `uCa` and `caAt` named in `L12` once its canary has their examples; with
  **W19**, the rest of v0.7.0–v0.7.3 on its side, those handoffs to history.
- **W28** and the rows after it (`{rule n}`): `test-rules-parity.js` holds five; next `oust`, the seats, the titles' votes, `damage`; then a row a
  request, our copy deleted with it.
- **What is left of the play event** (`{event}`, ten entries): the strike with its `pair`, a No that the page says for a silent seat, a price that
  somebody else pays. *Done when* main's event has them and the entries their cases.
- **A bot says what it does first, then ONE log line a card** (handoff of 29 Dec, its question): once main has answered the shape. *Done when* a
  master of the bot's writes one line and its cancel window still holds.
- **Client v2.7.5**: `born` on a card (a vampire that a card made). *Done when* it has its case.

## Product line (the owner's order, 19–20 Oct 2026; spec-cleanup §7)
- **The bots' judgement, by the last series and a match** (register 13.10, 13.14, 13.15, 13.18–13.24): they expect three times the bleed that
  gets through, one block in thirteen is another body's than was weighed, no bot blocks a recruit or burns the Edge for a vote. *Done when* each has a paired measure.
- **The chat round's rulings** (D-137, O-51): the owner rules every bot line and the questions R1–R9 in the ruling doc (O-51);
  the recorder is `tools/chat-record.js` + `tools/ana-chat.py`. *Done when*
  each line has his ruling and what he asks for is built, with a recording before and after. Docs: D-64, D-137, O-51.
- **The knowledge layer's Kevlar**: the owner: armour is valuable against aggravated-damage decks, priced by what the table's decks
  deal (the TWD profile). The bots deal aggravated damage (the gangrel, tzimisce, salubri and ministry precons) and the vest
  prevents it (R-39); the starters deal none, so the bench needs those decks. *Done when* the equipment scorer reads an
  expected-damage share for the table's decks and a pinned bench shows no loss. Docs: RULINGS D-52; `specs/spec-knowledge-layer.md`.
- **The prey's wakes as blockers** (65f): the probe lab lost on five tables of 91 where a prey with one body and a wake blocked
  the prober and woke for the punch. *Done when* `probeHold`'s out-number reads unlocked bodies + expected wakes (deck read +
  hypergeometric), measured in `lab-probe.js`. Docs: RULINGS O-7; `specs/spec-knowledge-layer.md`.
- **The abstract table's later layers** (D-147; layer 1, the scenarios, is built): random games from generated states (which cards
  reach play, in which windows), then the probabilities over card classes (D-83's model), calibrated against the sim before any
  consumer. *Done when* their spec is in `specs/` and the owner has given the go-ahead. Docs: RULINGS D-83, D-147, O-32.
- **The weak V5 decks' games** (REPORT-v5-library's table): the list or the play? *Done when* the owner has seen or played a match with each and what he sees is built or ruled out.
- **Reads the bench round left** (D-118): my referendums' block rate at the table (proposal 2); a stealth bleeder read from
  its deck (proposal 7's loss); `keyLast`'s hold with two political cards; `engineW` only while no stock engine of mine is
  ready; the Ball's wait by expected payoff against punishment and risk (the owner, 17 Nov). *Done when* built and benched, or
  ruled out. Docs: RULINGS D-118, O-43.
- **C5 — guards**: the leak test (static: the bot reads no global but its export; dynamic: after a sim match no bot state holds a
  card only another seat held, a planted leak the positive control; `_twdExpect` agrees across observers), flip counts on `decide`
  rows, the knob registry (`KNOBS`: every decision knob with a 0-path, persona thresholds as overlays), and the off-by-default knobs
  (`planFloor` computed not consumed, `askHumansTotal` blocked by the human harness, `crossRushWeight` 0 until the meta layer, O-31):
  wire each or delete its dead branch. *Done when* `test-bot-sim-boundary.js` is green on 24 matches and red on the planted leak;
  the manifest emits the registry. Docs: spec T5, T7, T9; RULINGS O-2, O-29, O-31.
- **C6 — the faster suite**: ~87 % of the suite's time is its own sleeps (151 s of literal `sleep`s in the 400 no-server sections);
  pilot a second runner that plays those sections under the sim's virtual clock, live sections on the real clock; sharding is the
  fallback. *Done when* one runner gives the same assertion count, green ×3. Docs: spec §5.7, §7.
- **The helper lock's release** (main's answers of 3 Nov): the client locks all helpers on while a bot is seated until the bot
  proves a whole combat on lines alone. *Done when* asked, when ready. Docs: RULINGS D-62, D-94.
- **History comments in `elysium-bot.js`**: trap comments only where a round touches (O-28 Q6); first those saying the bridge
  delivers inside the send (L-92). *Done when* the owner has chosen; then per round.
- **Section 69b's decay check**: `o4.pick === ctxC.card ? true : o4.pick ===
  ctxC.plain` passes for either pick and reads no score, so the streak's −0.30 on the card line is untested. *Done when* 69b
  compares the card score with and without the streak.

## The sweep register (D-135): `SWEEP-REGISTER.md`, sections 1–15; *done when* it is empty
In braces, last in each entry, what closes it: `{bot}` is ours and waits for nobody, `{choice}` wants a design to the owner first (D-87).

## Known, not built (bot side)
- **The TWD profile's rebuild** (D-110, O-37, O-38): the shipped profile's 14 article-last keys (`Barrens, The` …) hold only
  the merged decks' share; a few decks count twice. A v5 rebuild drops a name the bot records for two cards
  (`Pentex(TM) Subversion`, hacking's `Parthenon, The`). *Done when* the bot reads both files by KRCG id
  (or they carry every cardfx name), every deck's library names hit a key, and the rebuild ships with a sim footprint.
  Also: the v5 nicknames are aliases (types dropped in `krcg-v5.js`).
- **The gates on the root's release** (Q4, main's yes of 3 Nov): the canary, the suite's
  server and 154f, the arena, the sim and the hotseat gate read the root's client and server and `client/`'s protocol, the copies
  go, STATUS pins the main commit. *Done when* every gate reads the root and CI is green on it.
- **Taste of Vitae**: the 2+ gate is built (v0.6.156); not built: play at 1 when the vampire sits at 0–1 blood or two copies clog,
  and "with a Taste in hand, prefer the damage card this round". *Done when* both are section-tested. Docs: RULINGS D-23.
- **Intercept banking** (B-55f-b: deck-axis, measure first). *Done when* it is measured on a sim series. Docs: the data repo's `bot-history/CLAUDE-v2-2026-10-20.md` 155–165, debt 68.
- **The turn ledger's gaps** (26d): a barred bleed becomes an illegal marker that can still win the score contest (the vampire stays
  home); of the card-in-play actions only the rushes and the card burns are booked (v0.6.217; not Warsaw, Chantry). *Done when* the
  marker cannot win and every card-in-play action is booked.
- **Home pricing's six soft spots** (42c, unfixed): `_keepBlocker` holds the last actors, not `_priceHome`'s bodies; `predHits`
  reads the announced bleed, `hitMax` the realised one; a bounce valued as pool saved only; the rate leans on `myFc`; wakes counted
  whoever could play them; 0.9 / pStop / 'a card + a blood = 1 pool' / fwd 0.5 unmeasured. *Done when* each is fixed or measured.
  Docs: the data repo's `bot-history/specs/spec-home-pricing-2026-09-19.md`.
- **The minion head reads last turn's `_turnActs`** (Change of Target's ledger): it is reset after `_strategize`, `_probeOrder` and
  `_minionKeyOrder` ask. *Done when* the reset comes first, footprint read.
- **The locked routes' last rungs** (round F, D-116 (5)): the block decision counts the unlock reactions, not the Underbridge Stray
  (the route's last rung, an ally burned); `_wakeBlockersAfter` (the keep-blocker read) counts wakes only (Eyes of the Wild by a
  vampire already attempting to block: `SWEEP-REGISTER.md` 10.12). *Done when* each reads the route, or is ruled out.
- **Bot diablerie** (the fixed-vote-majority rule). *Done when* the owner schedules it. Docs: RULINGS O-15.
- **The influence floor at `poolFloor` 0**: the influence phase leaves `poolFloor` (6 for every persona; 1 with no ready minion);
  a knob of 0, which only test fixtures set, lets it spend the last pool (D-97's inventory). *Done when* the floor is at
  least 1 and the fixtures that relied on 0 are read (L-16).

## From the 11 Oct review of VTES-Player (ideas only, no code: D-56)
- **The meta layer** (O-31; their items 3 and 4): its terms enter only where the options name different seats (the bounce and the rush target, the
  voter and the terms, block or pass, keep a blocker), from ONE valuation of a seat (`_tableThreat()` is only traced today). It is measured by its decisions,
  on decks padded with the cards a rule needs: flips, a fork audit, how votes split, wrong targets, did it run; an audit needs a known case before an
  alarming number is believed. Its card cases: register 13.12, 13.13. *Done when* its first
  consumer reads it there and its bench reports them.
- **Blood-hunt voting** (their item 8): `_refVoteDir` reads only pool terms, so a blood hunt reads "nothing in it for me" and the
  bot abstains; our bots never diablerise, so the hunt is always on someone else's diablerist — vote for it, harder when that is my
  predator or the table's leader. *Done when* a section shows the FOR vote.
- **Personas as tested overlays** (their item 9): every overridden knob exists, every persona differs from the default, the
  self-oust guard is untouched, and persona pairs disagree at fixed positions; judge personas by behaviour and feel, not VP.
  *Done when* the persona pass (RULINGS O-29) ships with those tests.

## Measurement debts
- **Two arena handshake misses** (v0.6.235's smokes; none in the sim): a match's end cut its last round (a Fame oust), and a rush
  chosen 1 ms after the rusher's combat sent its target to torpor met no opponent (a lagging view). *Done when* both are read.
- **`ana-windows.py` does not know the floor** (v0.6.240): at the client's pace a bot answers a window after its question has left
  the screen; the 240's audit calls 3,578 of 3,906 bleed totals "ran out" (v0.6.239: 4), none lost. *Done when* it adds the floor.
- **The sim writes a match's rows at its end, by reference** (`elysium-bot-sim.js` `onEvent`): a decide row's ctx objects (a
  vampire, a target) show their END state (`ana-sim-diff.py` reads outcomes). *Done when* rows are cloned at push.
- **The sim's `zeroPool` misses a self-oust by payment**: it counts decisions at pool ≤ 0; a payment of the last pool that ousts at
  once leaves none (3 of the 4 Chantry cases in v0.6.212's smoke). *Done when* the sim also flags an oust on my own turn whose last
  pool change was my own payment.
