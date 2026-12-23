# HOWTO — running, debugging, analysing (20 Oct 2026; the round record 27 Nov 2026)

Everything runs from inside `bot/`. Third-party data (`vtes.json`, the TWDA) is fetched or copied from the private data repo first
(root `CLAUDE.md`): `bash tools/setup.sh` fetches KRCG's v5 dump and writes the v3-shaped `vtes.json` every tool reads with
`krcg-v5.js` (`--compare OLD.json` prints the field diff against a v3 file by card id), clones zero-vtes at its pin outside the
repository, and with `--twda` fetches KRCG's v5 TWDA as `twda.json` (`twda.py` refuses the old list). When the network policy blocks
it (a 403 on CONNECT), clone `dtagent2000/VTES-Elysium-data` beside the monorepo and copy the two dump files in. KRCG's v3 file
(static.krcg.org/data/v4/vtes.json) is only a `--compare` input now.

## Running
- **The sim table** — `node elysium-bot-sim.js --decks malkavian,tremere,nosferatu,ventrue --seeds 10 --trace /tmp/sim-x`: every
  seating (24 for four decks, 120 for five; `fixed`, or `--seatings random --matches N`: ONE deal unless `--bench none`, L-101) × N deals of the headless hotseat table
  under a virtual clock, one worker per core, ~1 s a match. The client is part of the table (`--client`, default `bot/`'s copy;
  the run's design.json names it): compare two runs on one client. `--profile client` (default: paceMs 3100, askSecs 20, deckName) or
  `arena` (0 / 3). `--resume`, `--summarize DIR`, `--real` (the same table on the real clock, 4–6 min a match). The same spec gives
  the same trace byte for byte, so `python3 ana-sim-diff.py A B` compares two runs match by match (IDENTICAL / SAME-PLAY /
  DIVERGED with the first differing decision): before / after a change, or version against version (copy `bot/` to scratch with
  the other `elysium-bot.js`). Two versions' traces differ in the result row's `bot` at least: for a clean-up release, `sed` the
  new version to the old in a copy of its traces and expect IDENTICAL. Traces are arena-shaped (`match-NNNN.jsonl`, a `result` row), ~0.5 MB each: keep them in scratch.
  SUMMARY.md lists post-game ousts and the `zeroPool` count (a bot deciding at pool ≤ 0 before its own oust = a rules fault;
  BOARD has its blind spot). When a footprint shows DIVERGED, check whether
  the two decision sequences realign once one missing row is dropped. A `--decks` key the bot does not embed plays `deck-<key>.json`
  beside the sim (a test input: the client's menu offers `ARCHETYPES` only). A deck's deal is fixed by its seat and the deal seed, so
  `--seatings all --seeds K` gives each deck K × seats deals, the same one in every seating of a seat: enough for version against
  version, too few to rank decks (L-45). A deck-strength read takes a fresh deal per match: `--bench none` (every seating once per seat,
  each match a seed of its own; `docs/reports/REPORT-toreador-sim-2026-11-06.md`).
- **The V5 precons** — `node gen-precon.js` (`vtes.json` beside it): writes the missing `deck-<key>.json` for every V5 precon and
  compares the existing ones, and the decks embedded in the bot, by KRCG id and quantity; `--check` writes nothing (exit 1 on a DIFF or
  a name the bot cannot resolve: the check after a `vtes.json` refresh), `--list` prints the keys (`banuhaqim` … `pathpower`). Each
  precon the bot does not embed carries its combat posture (`combat`: chase / snipe / wave, D-102) from the generator's `POSTURE`
  table, checked like the cards; `--posture` writes the table's posture into the existing files.
- **The card ledger** — `node gen-card-ledger.js --sim DIR [--sim DIR …]` → `docs/CARDS.md`: per card the coverage verdict, tier,
  decks, rulings, the suite sections that name it and its uses per deck in the sims; the class map groups what is left by effect.
  The whole library (D-125): every library entry by the same verdict (every vampire offered as the crypt), by tier and
  card type, and the vocabulary (keys on library entries, in the coverage tool's scan of the bot, compiler-given, hand-only; the
  register's states) -- what a sweep round reports. Static: only a starter is proven in play.
  With `vtes.json` beside it the crypt too (D-108): every vampire (its ability, a class per sentence, its curated keys and
  the crypt readers that read them: modelled only when they cover every sentence) and the crypt class map. Its self-test runs before
  every page (`--self-test` prints it); a classifier miss or a curated crypt key with no class in `FX_CLASS` fails the run, so a round
  adds its new keys' classes there.
  Fidelity (D-138): `cardfx-fidelity.json` names the cards read clause by clause against KRCG's text and each one's register
  gaps (`id@state`: a compound entry's half; not a mention, another card's reading of it, class 13: its `about`); the page prints per deck `text-checked` and `exact` and fails (as `test-cardfx.js`
  does) on a gap the register no longer lists.
  Regenerate it from the release bytes' runs: the 240 and the V5 smokes (`tools/gates.sh --sim --smokes` keeps both in its OUT).
  The smokes play 15 deals a deck: a single copy can still go undrawn ('unseen' is then the deal, not the bot).
- **The local gates and the suite** — `bash tools/gates.sh --out DIR` runs the fixed local gates (the hotseat gate and
  test-doc-budget when the diff touches them) and writes the PR's table and the round record in DIR (`--sim` the 240's footprint
  against the base's bundle, both sides frozen, `--smokes` the 14 V5 smokes; run those in the background and poll).
  The suite ×3 is CI's, the release gate: `bash tools/ci-status.sh` prints each run's count and the sha256 it ran. When CI cannot
  run, `tools/gates.sh --suite N` runs it here, each run in a frozen snapshot (`bot/` copied to scratch with the root's client one
  level up for 154f, `timeout 900`, ~300–600 s a run). 2 GB of heap is enough since v0.7.0 (run on 22 Dec); the gates give it 6.
- **The round record** (D-145) — after the round's last gates (`--out DIR`) and with the round's CHANGELOG entry written
  (`*Gates:* (pending)`, `*Egress:* (pending)`), before committing: `python3 tools/round.py save DIR --egress "<line>"` (`--note
  "<why>"` for a FAIL the round explains) writes `docs/round-record.json` and renders STATUS's blocks and the entry's two lines.
  Push; when CI is green on HEAD, `round.py save DIR --ci` adds CI's suite runs (a later save on the branch keeps the egress
  line unless a new one is given, and the same run's note). `round.py render pr DIR` prints the PR's gate section, `round.py status` re-renders
  STATUS's versions and deploy blocks (after a release or a refresh of the copies), `round.py check` is doc-budget's section 4.
  A budget that runs out: borrow in `tools/doc-budgets.txt` (one down, one up) or archive (HARNESS "Upkeep").
- **CI** (`.github/workflows/bot-gates.yml`, D-109): every PR that touches `bot/` or the bundle, every such push to `main` and a
  daily run on `main` run the gates that need no person and no previous bytes (the step list is the file) and the suite ×3;
  `bot-gates`, the required check, is green only when all are. A red daily run is the bot's to answer; look:
  `gh api 'repos/dtagent2000/vtes-elysium/actions/workflows/bot-gates.yml/runs?branch=main&per_page=1' --jq '.workflow_runs[0] | {event, conclusion}'`
  Still the round's: the sim footprint (`tools/gates.sh --sim`), the arena smoke and
  the audits, a new section's destructive check, main's client suite when the wire changes (red by design until main re-embeds a
  new guide). A red the PR did not cause: the suite's 78c flake -- re-run the failed job once (`gh run rerun <id> --failed`) and
  say so in the PR; `test-cardfx` / `gen-precon --check` red with no card change -- KRCG's data moved, a round of its own; a
  doc-budget version line on a PR -- main released, re-render STATUS (`tools/round.py status`). The correctness lint by hand, from
  `bot/`: `npx --yes eslint@10.13.0 -c tools/eslint.config.mjs --suppressions-location tools/eslint-suppressions.json .` -- every
  finding fails; the suppressions only shrink (CI fails a PR that adds one).
- **The canary against main's release** — `bash tools/canary-root.sh` (gates and CI): main's own, on the root's client. A line of ours that main
  has not read yet stands when `tests/lines-ahead.json` names its handoff; take it out when that release is consumed.
- **Main's client suite beside the release bytes** (when the wire or the timing changed): a scratch copy of `client/` (never the
  real one — THE RULE), the bot bundle copied into it (`tools/release.sh`'s BUNDLE), then `node test-client-logic.js`
  there (main's CI does the same with the root's bundle, `.github/workflows/client-gates.yml`). Its LIVE tests drive the real bot.
- **One section, any bot** — `bash tools/run-section.sh <bot.js> <section.js> [cardfx.json]`: the suite's own preamble (`ok`,
  `sleep`, `SI`, `mkClient` / `connectWithRetry`) + a fresh server on a random port + the section, in a temp dir. Cut a section from
  its `/* NNN)` line to its OWN closing brace (not to the next `console.log`). Run on the new bytes (green) and on
  `git show origin/main:bot/elysium-bot.js` (red). An old bot needs its OWN cardfx when the compiled data changed. Guard calls to
  new methods (`typeof u._x === 'function' && …`) so the old bytes fail clean instead of aborting; race a live wait the old bot
  never satisfies (`.catch(() => null)`).
- **Mutant isolation** — `python3 tools/mutants/mutate-v0_6_198.py /tmp/mut`: every mutant of a new rule must FAIL at least one
  assertion, not hang (race any await a mutant could leave pending against a short sleep).
- **The arena** — `node elysium-bot-arena.js --matches N --bots K --personas expert,… --decks hacking,sewer,… --start-pool 30
  --match-timeout 600 --trace ./serie-x [--seed N] [--fixed-seats] [--knob k=v] [--knob SEAT:k=v]`. Seating is random per match by
  default (`--seed` repeats, `--fixed-seats` = deck order). Decks: hacking (the tournament benchmark), sewer, malkavian, tremere,
  nosferatu, ventrue. `--knob` is whitelisted (`WL`; another name is ignored with a warning; not `aggression` / `blockShy`). Timer-bound (~2.5 % of a core each), so many run in parallel; 4p30 ≈ 2–4 min, 5p30 ≈ 3–4 min on the real
  clock. Launch it detached (one process per match) and poll its trace directory. Pre-flight: one match before any series on a change that
  reads live protocol state, and read the new emit rows.
- **The mirror bench** (`docs/reports/REPORT-bench-controls-sim-2026-11-03.md`) —
  `node elysium-bot-sim.js --bench SPEC --trace DIR`: SPEC `none` (the negative control), `persona=NAME`, `knob=k=v[+k=v]`; the
  variant sits in each seat of every seating once (24 × 4 = 96 for the starters; `--design design-balanced-serie-bal1.txt` = the old
  48; `--seeds K` multiplies), each match with a deal of its own, the same in every arm. `--bench-deck DECK` pins the variant to a
  deck; `--knob k=v` is every seat's baseline, the variant's knob overrides it in its seat. The CONTROL is run with the arm's design,
  `--seed` and `--knob` baseline (`--vp` refuses pairs whose seed or non-variant seats differ, and counts them); a `none` control is
  read at the arm's variant seat, so it doubles as a pinned control. Read: `python3 ana-bench.py DIR...` (each arm's edge: the
  variant seat's VP minus the table's mean) and `python3 ana-sim-diff.py --vp CONTROL ARM` (the claim: per-match differences, a
  paired SE, VP and win share; about ±0.27 VP at 96, ±0.15 at ~300). Prove the knob FIRES first (a trace row, a counter, a test —
  a manifest shows only that it is set): an arm with no DIVERGED match is inert, its +0.00 no no-loss result (`--vp` says so). A
  12-match series supports mechanism counts only.
- **The hotseat tool** — `node elysium-bot-hotseat.js --seed 11 --start-pool 12 --ask-secs 2 --out ev.jsonl` (the client html
  beside it; `--arm tally|full|nohold`); its `runTable` takes `personas`, `seatKnobs`, `onEvent` (the sim uses them).
  `test-bot-hotseat.js` is the gate; `BOT=./old-bot.js node test-bot-hotseat.js` is its destructive check. The sweep is the ONE part
  of the client the tool imitates instead of runs (it follows `hotBridge._out`): if main changes the sweep, the tool must follow.
- **The hotseat in a browser** — `node tools/hotseat-in-browser.js [--bot F] [--sweeps N]`: the client's hotseat with three bots
  in Chromium (NODE_PATH: playwright); counts stale-dropped answers.
- **The chat at the client's pace** (D-137) — `node tools/chat-record.js --out REC.jsonl [--bot F] [--seed 7]`: four bots on the
  hotseat at the client's pace, real clock, 10–15 min (detach); every bubble with its time. `python3 tools/ana-chat.py REC.jsonl
  [AFTER.jsonl] [--lines] [--gate]`: the floor, overlaps, prefixes, tails, seconds a turn, the lines before | after. The same seed
  on both bytes, and the 240 too (L-99).
- **A debug bot at a live table** — `node elysium-bot.js --server ws://HOST:8123 --room R --pass P --debug [--no-debug-weights]`;
  refused at a Tournament table; its hand goes to the whole table and the other bots look away.
- **Coverage** — `node gen-deck-coverage.js deck-<clan>.json --out docs/coverage/deck-coverage-v5-starter-<clan>-black-chantry-2020.md`
  (a master counts only through `MASTER_KEYS`; two version sites, bump both). Every `fx.` key the bot reads is in its `CLASS` map; a
  new one prints the ⚠ line — classify it in the same round. With `vtes.json` beside it a FULL card needs a mode for every discipline
  line of its text; without it that check is skipped. The ledger reads the same verdicts (`coverDeck()`).
- **cardfx** — `node cardfx-compile.js --report` (needs `vtes.json`); read the inherited / mismatch / X lists and the whole-mode
  refusals (a mode a pattern refused, with its unread sentence: D-134); run `test-cardfx.js`
  BEFORE the suite after adding an fx key. Audit curated vs auto before touching a curated field: compile once without the
  overlay and once with, diff the field per curated name. An entry with `"merge": true` (spec-card-sweep §4.4) carries its remainder
  only, over the compiled entry: a mode meets the compiled one at its `at` and `when` (`nth` from 1 picks one of several), `add`
  appends, `drop` deletes, `null` deletes a key; a mode meeting none where one sits at its `at` fails the compile (name the
  `when`, or `add`; a `when` changes by `drop` and `add`), as does each case `mergeHand` lists; the report's `merged entries`
  lines name each layer's changes. Political cards: `e.ref.pool` (terms), `e.ref.tags`, `e.ref.fx`;
  never a referendum outcome in `modes[].fx`. Adding a family: `refTerms()` / `REF_PER` / `actWhen()` in the compiler + the NEG
  list in `test-cardfx.js`. `req.titles`, `req.unmodelled` (callers fail closed).
- **The sharing register** (`cardfx-sharing.json`, D-125) — each hand-only key (an fx key on library hand entries only) has a
  row: `unique` (its one card's entries), `shared` (the library cards that print the effect by KRCG's text, two or more, every hand
  entry carrying it among them; owed while the key is hand-only or a named card lacks it: counted, not gated) or `backlog` (not asked
  yet: the keys of 19 Nov, frozen with their entries). A new hand key, or a backlog key on one more card, is answered first. `node
  cardfx-sharing.js` reports on the compiled library (compile first); `test-cardfx.js` is the gate; its header lists what it does
  not guard.
- **The card file** (`cards/`; planning/SPEC-A-cards.md, sections 6 and 7) — `elysium-cards.json` / `.js` is MADE, never edited: `node
  cards/build.js`. A card that has been read stands in `cards/settled.json` as its reader left it, with his reasons; any other is made of
  two readings (`cards/text.js`: the rules file's functions on KRCG's text; `cards/defs.js` with the tables beside it: zero-vtes's
  exported definitions at the pin in `cards/pins.json`, from the clone OUTSIDE the repository that `tools/setup.sh` makes). `--card NAME` prints one card, `--check` is the gate (the same bytes; CI), `--moved` what both
  readings now say otherwise about a card that was read, `--against text|defs` one reading against the cards that were (the measure
  of a changed pattern; the rules file's patterns are main's: a case that fails, as a handoff). To read cards: `node cards/read.js --sheet
  --out DIR [--only WAVE] [--what unread|open|moved|sample]` writes lots for a reader who wrote none of the readings (`bot-card-reader`,
  HARNESS), `--take LOT ANSWERS --by WHO --on DATE` puts the answers into the list. A wrong card is corrected the same way, with the
  card's sentence or a ruling as the reason. A new pin is a request of its own.
- **The library from the card file** — `node cardfx-compile.js` writes every entry nobody wrote by hand from the file's lines (`cardfx-file.js`:
  `--card NAME`, `--left`, `--compare`). After a newer file: build, compile, `test-cardfx.js`, `test-v5-cards.js`, the reader gate.
- **Which lines of the card file do the bots act on?** — `node gen-line-count.js [--crypt] [--since YEAR] [--why TEXT [N]] [--card NAME]`: a row for `play`,
  `use`, `then` and `holds`, and the reasons for the lines left alone, the commonest first; `--since` weighs them by the winning decks of `twda.json`.
  "Acted on" says that somebody can carry the line out, not that he will: whether it is played is its worth on the table.
- **Does a change help?** — `python3 tools/coin-bench.py run DIR --variants FILE --factors a,b,c`: every bot of every match has each change
  or not by a coin, one regression reads them all; 800 matches (15 min) give ±0.05 VP a factor. A no-op factor beside the real ones.
- **The V5 card bench** (D-150) — `node test-v5-cards.js [--card NAME] [--verbose] [--lines] [--log] [--grammar] [--newgame] [--missing] [--without] [--key]`:
  a case for each sentence no other test holds (`tests/v5-cases-*.js`: who holds what, the lines the table must hear, how the boards end)
  on the abstract table; a question no bot answers and a counter left open fail it too. `--missing` names the V5 cards with no case, `--without`
  the cases still green without their card (each must say that nothing happens), `--key` runs zero-vtes's positions alone
  (`tests/answer-key.json`), `--newgame` plays each case twice with the same bots (the same lines, no field carried over: `GAME_MARKS`, the bench's
  `SESSION`). A new card gets its case with its entry, a new line its example in the canary's section 11.
- **The precons in the bot** — a changed or new `deck-*.json`: `node gen-precon.js --embed` (writes the V5_DECKS block), then `--check`.
- **The card chain** (D-147) — `node gen-reader-gate.js --list` and `node test-card-scenarios.js [--card NAME] [--list] [--bot F]`
  (on `elysium-bot-abstract.js`: `runWindow(spec)` plays one turn on a built state); a new family adds its READERS and its windows
  (`windowFor` / `scenarioFor`). A readers' batch: `docs/reports/readers-<round>-<date>.json` (readers v1, test-cardfx checks it).
- **The TWD profile** — `python3 twd-profile.py` / `twd-archetypes.py` (need `vtes.json`, `twda.json`; the archetypes also vtes-skill:
  README). Both overwrite the shipped files: run them in a scratch copy until a release; a rebuilt profile is first reproduced
  byte for byte by the old script (O-37); a new share is APPENDED.

## Analysing a series (sim or arena)
- `ana-gates.py DIR` (the gate after a series: a PASS / FAIL line per audit below, the requirements, `fought`, `heard`, the matches and `zeroPool`; its header is the
  policy) · `ana-sim-diff.py A B` (the footprint) · `ana-hindsight.py DIR` (a series read backwards:
  L-102) · `ana-ledger.py` (bleed pairing both
  ways, `VANISHED` = 0; steal pairs equal; dealt vs taken) · `ana-block.py` (0 violations) ·
  `ana-inv.py` (invariants; ~1 flag in 3 matches is the baseline, a new kind or a jump is a line the log cannot type or a real
  bookkeeping difference; `ELY_POOL_TRACE=1` names the code line behind a pool change) · `ana-windows.py` (the actor's
  reactions-only windows: ran out and went through = 0 on the arena, information on the sim; every `stale-answer` row read) ·
  `ana-rare.py` (the rare paths a section proves) · `ana-jack.py` (Smiling Jack's plays and burns) · `ana-guide-check.py DIR [DECK]`
  (a deck's guide-check situations; `--json` to compare two arms) · `ana-wait.py` (tempo) · `ana-probe.py` · `ana-cards.py` (uses
  per card, never-played, untitled plays) · `ana-combat.py` + `ana-combat2.py` (handshake integrity 100 % on a bot-only table,
  `hsMiss`) · `ana-rush.py` · `ana-home.py A B` (paired home / blocks / damage / VP) · `ana-open.js` (the opening) ·
  `gen-match-dossier.js <trace>` (one reviewable file per match: Manifests → Endgame / VP → pool trajectories → then hunt) ·
  `gen-trace-harvest.js <dir>` (metrics + the price referee: printed vs paid cost; a MISMATCH voids the series) ·
  `gen-batch-review.js` · `gen-null-review.js`.
- **Emit vocabulary**: `manifest` (seat / deck / persona / strategy / axes / knobs, once at dealt — deck and seat come from HERE,
  never from a name) · `snapshot` (unlock | react: pool, edge, handN, ready, torpor, pubs) · `decide` (q / ctx / out: pick, why,
  scores, tag) · `play` (card / window / vamp) · `plan` · `influence-pick` (intent) · `raise` (reality) · `block-eval` /
  `block-made` / `blocked` / `through` (`final`, `bounced`, `via`) / `took-bleed` / `torpor` / `ousted` · `combat-round` /
  `combat-phase` · `referendum-called` / `referendum` / `ref-vote` · `wait` / `tempo` · `probe-order` / `probe-hold` ·
  `stealth-stack` / `stealth-ahead` / `intercept-chat` · `bleed-total` / `stale-answer` · `haven` / `bank` / `spy-cancel` ·
  `inv-flag` · `server-err` · `result` (winner, vp map, oustOrder). The FACIT (the union of hands per turn) is assembled by the
  dossier; no single bot ever sees it.
- **Reading rules**: cite trace refs for every claim; grade against the manifest, not perfection (persona-consistent deviations
  are not misplays); a recommendation carries an explicit NOT recommended section; the Goudie bar is ~2 VP/match; the FIRST unlock
  snapshot may be pre-init (read `dealt.startPool`); restraint is a finding too;
  one match is an anecdote, a series before a verdict; read recorded state (the last snapshot before the event), not inferred
  state; explain a handshake miss by printing both rows and every row of all bots ~9 s before it.

## Debugging
- **Two bots on an in-memory relay** (section 141's `duel141`): each `send` delivers to the other's `_dispatch` after `delay` ms;
  a 300 ms delay reproduces client-pace races the arena never shows; a whole two-bot combat in 30 ms – 3 s. A whole turn between
  two bots: `Promise.race([A._playTurn(), sleep(12000)])` (section 149).
- **A recorded wire, no server**: a `transport` that records each frame with its time, `await u.connect()`, seat / started /
  players by hand, a real `paceMs`; `deadline − sentAt` is the clock as the human sees it. A wait created asynchronously is sampled
  after it exists (`until(() => u._phaseWait)`).
- **Prototype instrumentation**: wrap `Bot.prototype` methods in a scratch script to tag stashes and log every consumption; the
  same script is the post-fix proof.
- **The guilt experiment**: disarm a suspect condition with `&& false`, rerun — green = guilty, everything else exonerated.
- **Feed a classifier the SENT text** (a note's `NAME (bot)`; a chat has no prefix), never the template; specific shapes first.
- **A peek is not a take**: `_awaitOppStrikePeek` leaves the line pending; `_awaitOppStrike` consumes it.
- **e2e waits**: `waitFor` walks and consumes, `waitAny` is cursorless — two messages with no causal order need `waitAny`; the
  server never echoes a sender's own log lines (prove the attacker's note in the DEFENDER's inbound).
- **Baseline first when the suite fails, and check the baseline IS one**: run the last release the suite was green on.
- **Raw tail over grep filters** when a run fails unexpectedly; save gate runs to a file when hunting flakes.
- **Timing changes**: list every writer of the fields the change reads (`grep -n "deadline = \|\.timer = "`); count arm sites vs
  restart sites.
- **Sandbox**: never `pkill -f <pattern>` (it matches your own shell; kill by PID); `cd DIR && ( … ) &` backgrounds the `cd` too;
  pipe report output with raw bytes through `iconv -c`; `grep -c` exits 1 at zero matches.
- **Patching with python**: count==1 anchors, write after every replacement passed; replace-all for multi-site emits; never
  tail-append to a line ending in a comment; copy raw characters (em-dash, curly quotes) from the file.

## One-off tools
The scripts that reproduce a committed report (not gates): `history/archive-HOWTO.md`. Series and benches run on the sim
(above); an arena series is `elysium-bot-arena.js` itself, one process per match.
