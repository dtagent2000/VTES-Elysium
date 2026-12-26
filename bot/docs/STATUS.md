# STATUS — Elysium Bots (the one place for the state, D-142; its marked blocks are generated: `tools/round.py status`, D-145)

<!-- round.py:versions -->
**Bot v0.7.6** · arena v1.4.18 · sim table v1.1.1 · cardfx compiler v1.16.0, curated 386 · hotseat tool v1.6.0 · coverage tool v1.1.57 · card ledger v1.4.0 · precon generator v1.2.0 · `krcg-v5.js` v1.0.0 · `ana-gates.py` v1.4.2 · abstract table v1.3.0 · reader gate v1.2.1 · scenario bench v1.2.0 · the chat tools v1.0.0 · `tools/public-scan.py` v1.2.0 · `tools/round.py` v1.0.1 · the read-only copies in bot/ are client v2.7.11 / protocol v2.7.11 / srv-2.7.6; the root's release is client v2.7.11 / srv-2.7.6 (the canary's second run).
<!-- /round.py:versions -->

<!-- round.py:deploy -->
**Deploy state** (read at the round's end, 25 Dec): `main` `a02a582` carries bot v0.7.5 at the root, with client v2.7.11 / srv-2.7.6. Open pull requests: #152 `bot-v0.7.6` (draft); the private data repo: none.
<!-- /round.py:deploy -->

<!-- round.py:gates -->
## Last gates (`docs/round-record.json`)
`tools/gates.sh --sim --smokes` on `bot-v0.7.6` `ce5b9d4` (25 Dec; bytes `00862dc5` / `3cd53f78` / cardfx `29ef02d2`): PASS 26 · FAIL 1 · SKIPPED 0 — check 55 of 55 scripts parse · lint clean · canary 298/0 · canary-root 583/1 · cardfx 576/0 · cards 15/0 · precon 18 precons, no problems · ledger-self 85/0 · table-self abstract table 1.3.0: 6/0 (460 ms) · reader 871 rows, 346 gated, 262 read, 3 unread (3 listed, 0 new), 0 stale, 81 no value · self-test 9/0 · bench 821 kept rows, 194 with a scenario, 248 scenarios, 248 played right, 0 rows wrong (0 listed, 0 new), 0 stale · self-test 5/0 · v5-cards V5 card bench: 1247/1247 (623 cards) · lines 3238 lines counted word for word: 3053 seen, 181 seen when wanted, 4 never (listed), 209 done to another by her own bot, 0 wrong; 76 s · self-test 5/0 · play-event our own lines: 10457 events of 45 kinds over 1247 positions, all in order; in 24 · rules-parity rules parity: 5/5 · ana-gates-self 49/0 · ana-req-self 39/0 · ana-hindsight-self ana-hindsight self-test: ok · coin-self 5/0 · hb1 11/0 (0 skip) · hotseat 12/0 · doc-budget FAIL · public-scan-self 35/0 · round-self 24/0 · public-scan 0 hits in 0 files · sim-240 240 matches: DIVERGED 52, SAME-PLAY 171, SAME-PLAY* 17 · 0.7.5 -> 0.7.6, with the version put back: 240 matches: DIVERGED 52, SAME-PLAY 171, SAME-PLAY* 17 · ana-gates PASS (9 of 9) · bytes 00862dc5 3cd53f78 29ef02d2 · v5-smokes 14 of 14 smokes PASS. CI's suite 3051/0 ×3, `bot-gates` success on `79e44f3`. the FAIL: this entry's own pending lines
<!-- /round.py:gates -->

## Next (the owner's order: D-144, D-145, D-147 – D-155)
1. **The owner rules on the engine table** (D-129, D-153; `reports/REPORT-engine-trial-2026-12-26.md`): a third kind of table run by zero-vtes, with new small bots and three rounds to prove itself. He plays the trial page first.
2. On a yes: its first round, and v0.7.7 waits. On a no: **all of V5** (BOARD's first section), then the method is weighed.
3. **The owner's matches against the new decks** (D-140), the weak ones first (BOARD), and what they teach (the play notes).
4. **What main's releases unlock** (BOARD, "When main has shipped"); step 8 of the play event comes with client v2.7.13.
5. The owner's answers, then a PR each: O-53 (a late vote), O-15 (diablerie); O-36 and O-52 to close.

## Not yet consumed from main
- **Client v2.6.193–198** (#127, #134–#136). Left: `askHumansTotal` as our default (BOARD C5) and the rest of the parity test.
- **v2.7.8** (`back`, `said`): a bot that comes back does not ask for what it missed.
- **v2.6.189's reply** of 26 Nov answers eight handoffs: they go to history; `bot/README.md` is to name the root `LICENSE`.
