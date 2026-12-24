# STATUS — Elysium Bots (the one place for the state, D-142; its marked blocks are generated: `tools/round.py status`, D-145)

<!-- round.py:versions -->
**Bot v0.7.4** · arena v1.4.18 · sim table v1.1.1 · cardfx compiler v1.15.0, curated 455 · hotseat tool v1.5.0 · coverage tool v1.1.57 · card ledger v1.4.0 · precon generator v1.2.0 · `krcg-v5.js` v1.0.0 · `ana-gates.py` v1.4.0 · abstract table v1.2.0 · reader gate v1.2.0 · scenario bench v1.1.1 · the chat tools v1.0.0 · `tools/public-scan.py` v1.2.0 · `tools/round.py` v1.0.1 · the read-only copies in bot/ are client v2.6.179 / protocol v2.6.179 / srv-2.6.51; the root's release is client v2.7.7 / srv-2.7.5 (the canary's second run).
<!-- /round.py:versions -->

<!-- round.py:deploy -->
**Deploy state** (read at the round's end, 24 Dec): `main` `e01c417` carries bot v0.7.3 at the root, with client v2.7.7 / srv-2.7.5. Open pull requests: #146 `cards-readings`; the private data repo: #17 `owner-words-2026-12-23-build`.
<!-- /round.py:deploy -->

<!-- round.py:gates -->
## Last gates (`docs/round-record.json`)
`tools/gates.sh` on `cards-readings` `df080c6` (24 Dec; bytes `7010303a` / `81555dd3` / cardfx `c86b6fa8`): PASS 21 · FAIL 1 · SKIPPED 0 · NOT RUN 1 — check 50 of 50 scripts parse · lint clean · canary 287/0 · canary-root 580/0 · cardfx 535/0 · cards 13/0 · precon 18 precons, no problems · ledger-self 85/0 · table-self abstract table 1.2.0: 6/0 (200 ms) · reader 871 rows, 359 gated, 282 read, 60 unread (60 listed, 0 new), 0 stale, 17 no value · self-test 9/0 · bench 821 kept rows, 226 with a scenario, 292 scenarios, 292 played right, 0 rows wrong (0 listed, 0 new), 0 stale · self-test 5/0 · v5-cards V5 card bench: 665/665 (300 cards) · ana-gates-self 47/0 · ana-req-self 25/0 · ana-hindsight-self ana-hindsight self-test: ok · coin-self 5/0 · hb1 11/0 (0 skip) · hotseat 12/0 · doc-budget FAIL · public-scan-self 35/0 · round-self 24/0 · public-scan 0 hits in 0 files · sim-240 NOT RUN the bot or cardfx changed: a behaviour change needs --sim. CI's suite 3021/0 ×3, `bot-gates` success on `36a3d8a`. the one FAIL is doc-budget on this entry's own pending lines, which this record fills; sim-240 has nothing to compare: of the bot's bytes only the version line differs from v0.7.3's
<!-- /round.py:gates -->

## Next (the owner's order: D-144, D-145, D-147 – D-155)
1. **The cards** (D-154, D-155): the card file is made, every card read (v0.7.4). Next the bots read it (BOARD's first section), and the owner plays them (D-140).
2. **The owner's matches against the new decks** (D-140), the weak ones first (BOARD), and what they teach (the play notes).
3. **What main's releases unlock** (BOARD, "When main has shipped"); a person's cards are read when its play event is there (D-151).
4. The owner's answers, then a PR each: O-53 (a late vote), O-15 (diablerie: what the Path of Caine lacks most); O-36 and O-52 to close.

## Not yet consumed from main
- **Client v2.6.193–198** (#127, #134–#136: the Stage, bots at the open table, `client/elysium-rules.js`, a seat that comes back): its replies are
  answered in the v0.7.0–v0.7.3 handoffs, what they ask of us is on BOARD. The rest waits for its play event, but for `askHumansTotal` as our default
  (BOARD C5) and the parity test.
- **v2.6.187–v2.6.192** (#102, #104, #115–#118): v2.6.189's reply (`client/docs/handoffs/REPLY-to-bot-2026-11-26-v0.6.241.md`) answers eight
  handoffs: build or decline its items, handoffs to history, refresh the copies, point `bot/README.md` at the root `LICENSE`.
