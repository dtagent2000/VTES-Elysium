# STATUS — Elysium Bots (the one place for the state, D-142; its marked blocks are generated: `tools/round.py status`, D-145)

<!-- round.py:versions -->
**Bot v0.7.3** · arena v1.4.18 · sim table v1.1.1 · cardfx compiler v1.15.0, curated 455 · hotseat tool v1.5.0 · coverage tool v1.1.57 · card ledger v1.4.0 · review sheet v1.2.0 · cross-check v1.3.0 · precon generator v1.2.0 · `krcg-v5.js` v1.0.0 · `ana-gates.py` v1.4.0 · abstract table v1.2.0 · reader gate v1.2.0 · scenario bench v1.1.1 · the chat tools v1.0.0 · `tools/public-scan.py` v1.1.1 · `tools/round.py` v1.0.1 · the read-only copies in bot/ are client v2.6.179 / protocol v2.6.179 / srv-2.6.51; the root's release is client v2.6.198 / srv-2.6.58 (the canary's second run).
<!-- /round.py:versions -->

<!-- round.py:deploy -->
**Deploy state** (read at the round's end, 23 Dec): `main` `5a5333c` carries bot v0.7.2 at the root, with client v2.6.198 / srv-2.6.58. Open pull requests: #141 `cards-in-use` (draft), #140 `client-after-the-last-look`, #139 `play-event` (draft), #138 `bot-v0.7.3` (draft), #125 `review/infrastructure-2.6.192`, #124 `review/client-security-2.6.192`, #123 `review/client-state-2.6.192`; the private data repo: none.
<!-- /round.py:deploy -->

<!-- round.py:gates -->
## Last gates (`docs/round-record.json`)
`tools/gates.sh --sim --smokes` on `bot-v0.7.3` `bbe126c` + the working tree (23 Dec; bytes `55086894` / `2f2df9b7` / cardfx `c86b6fa8`): PASS 25 · FAIL 1 · SKIPPED 0 — check 40 of 40 scripts parse · lint clean · canary 287/0 · canary-root 510/0 · cardfx 535/0 · precon 18 precons, no problems · ledger-self 85/0 · sheet-self 23/0 · cross-self 19/0 · zero-self 7/0 · table-self abstract table 1.2.0: 6/0 (216 ms) · reader 871 rows, 359 gated, 282 read, 60 unread (60 listed, 0 new), 0 stale, 17 no value · self-test 9/0 · bench 821 kept rows, 226 with a scenario, 292 scenarios, 292 played right, 0 rows wrong (0 listed, 0 new), 0 stale · self-test 5/0 · v5-cards V5 card bench: 662/662 (299 cards) · ana-gates-self 47/0 · ana-req-self 25/0 · ana-hindsight-self ana-hindsight self-test: ok · coin-self 5/0 · hb1 11/0 (0 skip) · hotseat 12/0 · doc-budget FAIL · public-scan-self 35/0 · round-self 24/0 · public-scan 0 hits in 0 files · sim-240 240 matches: DIVERGED 2, SAME-PLAY 238 · 0.7.2 -> 0.7.3, with the version put back: 240 matches: DIVERGED 2, IDENTICAL 8, SAME-PLAY 230 · ana-gates PASS (9 of 9) · bytes 55086894 2f2df9b7 c86b6fa8 · v5-smokes 14 of 14 smokes PASS. CI's suite ×3: not read. doc-budget: two lines pending then; CI's suite on bbe126c: 3019/0 ×3
<!-- /round.py:gates -->

## Next (the owner's order: D-144, D-145, D-147 – D-154)
1. **The cards** (D-154): round 1 of BOARD's first section, in a session of its own, from the shared plan (#128, merged 23 December); the joint pass (D-153) grows out of it.
2. **The owner's matches against the new decks** (D-140), the weak ones first (BOARD), and what they teach (the play notes).
3. **What main's releases unlock** (BOARD, "When main has shipped"); a person's cards are read when its play event is there (D-151).
4. The owner's answers, then a PR each: O-53 (a late vote), O-15 (diablerie: what the Path of Caine lacks most); O-36 and O-52 to close.

## Not yet consumed from main
- **Client v2.6.193–198** (#127, #134–#136: the Stage, bots at the open table, `client/elysium-rules.js`, a seat that comes back): its replies are
  answered in the v0.7.0–v0.7.3 handoffs, what they ask of us is on BOARD. The rest waits for its play event, but for `askHumansTotal` as our default
  (BOARD C5) and the parity test.
- **v2.6.187–v2.6.192** (#102, #104, #115–#118): v2.6.189's reply (`client/docs/handoffs/REPLY-to-bot-2026-11-26-v0.6.241.md`) answers eight
  handoffs: build or decline its items, handoffs to history, refresh the copies, point `bot/README.md` at the root `LICENSE`.
