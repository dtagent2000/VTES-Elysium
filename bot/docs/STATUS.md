# STATUS — Elysium Bots (the one place for the state, D-142; its marked blocks are generated: `tools/round.py status`, D-145)

<!-- round.py:versions -->
**Bot v0.7.5** · arena v1.4.18 · sim table v1.1.1 · cardfx compiler v1.16.0, curated 386 · hotseat tool v1.6.0 · coverage tool v1.1.57 · card ledger v1.4.0 · precon generator v1.2.0 · `krcg-v5.js` v1.0.0 · `ana-gates.py` v1.4.1 · abstract table v1.3.0 · reader gate v1.2.1 · scenario bench v1.2.0 · the chat tools v1.0.0 · `tools/public-scan.py` v1.2.0 · `tools/round.py` v1.0.1 · the read-only copies in bot/ are client v2.7.10 / protocol v2.7.10 / srv-2.7.6; the root's release is client v2.7.10 / srv-2.7.6 (the canary's second run).
<!-- /round.py:versions -->

<!-- round.py:deploy -->
**Deploy state** (read at the round's end, 25 Dec): `main` `9133700` carries bot v0.7.4 at the root, with client v2.7.10 / srv-2.7.6. Open pull requests: #151 `onward` (draft), #148 `bot-v0.7.5` (draft); the private data repo: none.
<!-- /round.py:deploy -->

<!-- round.py:gates -->
## Last gates (`docs/round-record.json`)
`tools/gates.sh --sim --smokes` on `bot-v0.7.5` `6468370` + the working tree (25 Dec; bytes `3228645c` / `cfaba565` / cardfx `36299852`): PASS 26 · FAIL 1 · SKIPPED 0 — check 55 of 55 scripts parse · lint clean · canary 291/0 · canary-root 584/0 · cardfx 576/0 · cards 15/0 · precon 18 precons, no problems · ledger-self 85/0 · table-self abstract table 1.3.0: 6/0 (585 ms) · reader 871 rows, 346 gated, 259 read, 3 unread (3 listed, 0 new), 0 stale, 84 no value · self-test 9/0 · bench 821 kept rows, 191 with a scenario, 242 scenarios, 242 played right, 0 rows wrong (0 listed, 0 new), 0 stale · self-test 5/0 · v5-cards V5 card bench: 994/994 (535 cards) · lines 3189 lines counted word for word: 3006 seen, 180 seen when wanted, 3 never (listed), 202 done to another by her own bot, 0 wrong; 129 s · self-test 5/0 · play-event our own lines: 8082 events of 43 kinds over 994 positions, all in order · rules-parity rules parity: 5/5 · ana-gates-self 49/0 · ana-req-self 34/0 · ana-hindsight-self ana-hindsight self-test: ok · coin-self 5/0 · hb1 11/0 (0 skip) · hotseat 12/0 · doc-budget FAIL · public-scan-self 35/0 · round-self 24/0 · public-scan 0 hits in 0 files · sim-240 240 matches: DIVERGED 157, SAME-PLAY 83 · 0.7.4 -> 0.7.5, with the version put back: 240 matches: DIVERGED 157, SAME-PLAY 83 · ana-gates PASS (9 of 9) · bytes 3228645c cfaba565 36299852 · v5-smokes 14 of 14 smokes PASS. CI's suite 3023/0 ×3, `bot-gates` success on `fcb8d59`. the one FAIL is doc-budget on this entry's own pending lines, which this record fills
<!-- /round.py:gates -->

## Next (the owner's order: D-144, D-145, D-147 – D-155)
1. **The cards** (D-154, D-155): the card file is made (v0.7.4), and the bots play from it (v0.7.5). What is left stands in BOARD's first section; the owner plays them (D-140).
2. **The owner's matches against the new decks** (D-140), the weak ones first (BOARD), and what they teach (the play notes).
3. **What main's releases unlock** (BOARD, "When main has shipped"); the play event is read and written (D-151): what is left of it, in the register.
4. The owner's answers, then a PR each: O-53 (a late vote), O-15 (diablerie: what the Path of Caine lacks most); O-36 and O-52 to close.

## Not yet consumed from main
- **Client v2.6.193–198** (#127, #134–#136). Left: `askHumansTotal` as our default (BOARD C5) and the rest of the parity test.
- **v2.7.8** (`back`, `said`): a bot that comes back does not ask for what it missed. **v2.7.10**: its line "does not unlock as normal in its next unlock phase" (register 4.38).
- **v2.6.189's reply** of 26 Nov answers eight handoffs: they go to history; `bot/README.md` is to name the root `LICENSE`.
