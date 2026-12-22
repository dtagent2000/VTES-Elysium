# STATUS — Elysium Bots (the one place for the state, D-142; its marked blocks are generated: `tools/round.py status`, D-145)

<!-- round.py:versions -->
**Bot v0.7.0** · arena v1.4.17 · sim table v1.1.0 · cardfx compiler v1.14.0, curated 455 · hotseat tool v1.5.0 · coverage tool v1.1.57 · card ledger v1.4.0 · review sheet v1.2.0 · cross-check v1.3.0 · precon generator v1.2.0 · `krcg-v5.js` v1.0.0 · `ana-gates.py` v1.2.0 · abstract table v1.1.0 · reader gate v1.1.0 · scenario bench v1.1.1 · the chat tools v1.0.0 · `tools/public-scan.py` v1.1.1 · `tools/round.py` v1.0.1 · the read-only copies in bot/ are client v2.6.179 / protocol v2.6.179 / srv-2.6.51; the root's release is client v2.6.192 / srv-2.6.54 (the canary's second run).
<!-- /round.py:versions -->

<!-- round.py:deploy -->
**Deploy state** (read at the round's end, 22 Dec): `main` `b6d887e` carries bot v0.6.245 at the root, with client v2.6.192 / srv-2.6.54. Open pull requests: #127 `client-v2.6.193-stage`, #126 `v5-complete` (draft), #125 `review/infrastructure-2.6.192`, #124 `review/client-security-2.6.192`, #123 `review/client-state-2.6.192`; the private data repo: #13 `words-v5-library-2026-12-21`.
<!-- /round.py:deploy -->

<!-- round.py:gates -->
## Last gates (`docs/round-record.json`)
`tools/gates.sh --sim --smokes` on `v5-complete` `92dea8a` + the working tree (22 Dec; bytes `c4662945` / `e8475cd0` / cardfx `dc70f17e`): PASS 26 · FAIL 0 · SKIPPED 0 — check 40 of 40 scripts parse · lint clean · canary 279/0 · canary-root 279/0 · cardfx 535/0 · precon 18 precons, no problems · ledger-self 85/0 · sheet-self 23/0 · cross-self 19/0 · zero-self 7/0 · table-self abstract table 1.1.0: 6/0 (261 ms) · reader 871 rows, 359 gated, 282 read, 60 unread (60 listed, 0 new), 0 stale, 17 no value · self-test 8/0 · bench 821 kept rows, 226 with a scenario, 292 scenarios, 292 played right, 0 rows wrong (0 listed, 0 new), 0 stale · self-test 5/0 · v5-cards V5 card bench: 411/411 (235 cards) · ana-gates-self 40/0 · ana-req-self 23/0 · ana-hindsight-self ana-hindsight self-test: ok · coin-self 5/0 · hb1 11/0 (0 skip) · hotseat 12/0 · doc-budget bootstrap 37729 / 50000 · standing pages 186961 / 187000 · public-scan-self 35/0 · round-self 24/0 · public-scan 0 hits in 0 files · sim-240 240 matches: DIVERGED 240 · 0.6.245 -> 0.7.0, with the version put back: 240 matches: DIVERGED 240 · ana-gates PASS (7 of 7) · bytes c4662945 91722345 dc70f17e · v5-smokes 14 of 14 smokes PASS. CI's suite ×3: not read.
<!-- /round.py:gates -->

## Next (the owner's order: D-144, D-145, D-147 – D-151)
1. **The owner's matches against the new decks** (D-140), the weak ones first (BOARD), and what they teach (the play notes).
2. **Main's replies**, a round of their own: "Not yet consumed" below. **Its structured play event** (D-151), when designed: one record
   per action (register 11.15 + 11.17) and the readers of a human's cards.
3. **C1c** (D-148): the cross-check compares the price and the condition beside the number; a second sample of the agreeing rows.
4. **The 172 other cards of the V5 sets**, then C2's rest (combat) and the sweep's horizon.
5. **A shared engine** for helpers and bots: `reports/REPORT-shared-engine-2026-12-22.md` weighs the options for the owner and main.
6. The owner's answers, then a PR each: O-53 (the playtests' table questions), O-15 (diablerie: what the Path of Caine lacks most); O-36
   and O-52 to close.

## Not yet consumed from main
- **Client v2.6.193** (#127, open: the Stage, bots at the open table, `client/elysium-rules.js`): its reply of 22 Dec is answered (the
  v0.7.0 handoff, §7). Ours still: register 4.26–4.28, 9.15 and 11.18, and a parity test of our rules against its file.
- **v2.6.187–v2.6.192** (#102, #104, #115–#118): v2.6.189's reply (`client/docs/handoffs/REPLY-to-bot-2026-11-26-v0.6.241.md`) answers eight
  handoffs: build or decline its items, handoffs to history, refresh the copies, point `bot/README.md` at the root `LICENSE`.
