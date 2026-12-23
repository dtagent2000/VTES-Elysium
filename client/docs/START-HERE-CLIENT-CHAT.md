# START HERE — a client/server session on the VTES-Elysium monorepo

*Written 12 October 2026 at the monorepo sync (PR `client-sync`); started again on 27 November 2026 (client v2.6.190), when
the repository went public. Keep the version block below current: a release bumps it in the same commit. The old release
chain, the deploy notes of v2.6.172–v2.6.189 and the "Open after …" sections are frozen in the private data repo
(`docs/history/README.md`).*

**Repository:** https://github.com/dtagent2000/VTES-Elysium — branch `main`. The repo is the truth; the Claude
project holds only `PROJECT-INSTRUCTIONS.md` and a version-free copy of this file that points here. The versions live in
this file only.

**The repository is public (27 Nov 2026).** No chat quotes and no names of private persons in a file, a commit message or a
PR text; the owner is named by role and a decision is written in our own words. Run `python3 tools/public-scan.py --diff
origin/main` before a PR; CI runs it on the PR's added lines.

## Where we stand

| What | Version | Where |
| --- | --- | --- |
| client | **v2.7.1** (WHAT LIES IN PLAY: what a card in play lets one do is offered, paid for and carried out, from the shared card file, W21 to W23 and our half of W40. Before: v2.7.0, THE PLAY EVENT: what a person plays goes out as facts beside its line, one relay for the server and the hotseat, W19 W26 W27 W36 to W39. The 2.7 series is the shared plan's (#128); saves, lines and UI go on as 2.6.199 and up. Before: v2.6.198, WHAT THE PAGE SAYS IS SO: #124. A report that goes by itself names nobody, About says what is stored and by whom, bots are marked in the lobby. Before: v2.6.197, THE SEAT COMES BACK (#135), v2.6.196, THE HAND STAYS HIDDEN (#134), v2.6.195, READ THE CARD, v2.6.194, ONE WAY OUT OF THE HAND, and v2.6.193, THE STAGE, in PR #127. Every release since v1.4: `docs/elysium-CHANGELOG.md`) | `client/elysium-vtes-bord.html`, copied to `/` |
| server | **srv-2.7.1** (hands out the shared card file, and `born` stays on a card. Before: srv-2.7.0, the relay's core answers `log`, `say`, `chat` and `logTo`; the play event goes through, `as` stays on a card. Before: srv-2.6.58, the error log keeps a record for 60 days. Before: srv-2.6.57, named saves are copies, a loaded match keeps everybody in the room, two Methuselahs ousted by one event, the page with a query in its address. Before: srv-2.6.56, one helper key more, `replace`; srv-2.6.55, the keys `guide` and `auto`, one more VP for the last one remaining, a spectator hears the helper policy and the live tally) | `client/elysium-server.js`, copied to `/` |
| rules engine | **v1.4.0** (`elysium-rules.js`; the client carries it. Section 14 reads what a card in play does out of its text, 15 is the rows of the rulebook, 16 what lies in play, from the shared card file. v2.7.0 reads eight lines more with it: an action without effect, a queued combat, a strike that cannot be dodged, an attempt given up) | `client/elysium-rules.js` |
| relay core | **v1.0.0** (`elysium-core.js`; the client and the server carry it) | `client/elysium-core.js` |
| bot (consumed) | **v0.7.2** beside the suite (its guide and its four new lines, at v2.6.196: `docs/handoffs/REPLY-to-bot-2026-12-23-v0.7.2.md`; what the Stage makes of them came with v2.7.0. Before: v0.7.0, consumed at v2.6.195) | the bundle at `/` and in `bot/`, eight files, ten with the shared card file -- never edited here |
| protocol | `ELYSIUM-PROTOCOL.md` header v2.7.1 / srv-2.7.1 (no new verb; `born` on a card (§5), the card file among the bot files (§6.3), the lines of a card in play that a person uses (§12), more in a `use` (§12.3). At v2.7.0 no new verb; `play` beside `log` and `say` with §12.3 and its examples, `play` in `create`, `join`, `joined` and the roster, `as` on a card, `joined.core` with §12.4. At v2.6.198 nothing new on the wire. At v2.6.197 no new verb; `joined.hasPass`, `myPubAge`, `line` and `myPubLine`, `took.hasPass` and `line`, `matchSaved.midMove` and `noHand`, `saveList`'s `turnOf`, `bounty.pool`, `err` with `moved`, `kicked` and `seatGone`; §5 lists the fields of a `pub` and writes out the hand's seal. At v2.6.196, §8: the ids of a `pub` and a `handBlob`; §12: bot v0.7.1's four lines. At v2.6.195, §12: bot v0.7.0's lines, the term lines for a person's card, what Undo tells the table; §12.2: the piles and `recall` on the hotseat bridge) | `client/ELYSIUM-PROTOCOL.md` |
| last gates | client 811/0 (v2.7.0 against the 31 new ones 0/31), `test-loopback.js` 91/0, core 10/0, rules 1,124/0, dispatch 134/0 (srv-2.7.0 against it 132/2), protocol 6/0, canary 570/0, endpoint 64/0, served-check 42/0, soak `--control` fired, `embed-core`, `embed-rules` and both `embed-help` checks, B1 byte-identical, the public scan; in a clone as CI has it, without the card file beside the suite; the bots' hotseat gate 12/0 and their canary 284/2 (red before, see the play event's reply) in a scratch copy; 23 cards in play tried by hand and a random player with six decks on both boards, without a page error (23 Dec). `playtest/inplay-pool.js` 285,306 offers, nothing threw (23 Dec). `play-pool.js` 3,528 levels, 59 to look at, all explained (22 Dec) | |

**Deploy v2.7.1 + srv-2.7.1 (WHAT LIES IN PLAY, 23 Dec):** as v2.7.0, and one purge covers both. The server first: an older one does not know `elysium-cards.json` (the page then reads the texts) and drops `born`, so that a card that has become a vampire is one for its own player only. When the bot half releases the card file, copy `elysium-cards.json` beside the server and purge `/elysium-cards.json`; no restart. A page that has been open since before keeps what it read at its start.

**Deploy v2.7.0 + srv-2.7.0 (THE PLAY EVENT, 23 Dec):** copy the server and restart it (runbook §2), best when `/healthz` says `"rooms":0`, then copy the client and purge it. The server first: a page of 2.6 plays on with it and hears one line about the version; the new page beside an older server plays on too, without the event. Nothing is asked of the bots: v0.7.2 reads the lines as before.

**Deploy v2.6.198 + srv-2.6.58 (WHAT THE PAGE SAYS IS SO, 23 Dec):** with v2.6.197 or after it: copy the server and restart it, copy the client. Its first start deletes the records older than 60 days from `elysium-errors.log`. **The digest is a file of its own beside the server and is copied by hand** (v1.6; runbook §9): until it is, the one on the box goes on posting messages, notes and log lines to the channel. Add `--watch dtagent2000/VTES-Elysium` to its line at the same time.

**Deploy v2.6.197 + srv-2.6.57 (THE SEAT COMES BACK, 23 Dec):** copy the server and restart it (runbook §2), best when `/healthz` says `"rooms":0`, and copy the client. (Our notes since 15 November speak of an automated deploy that restarts the server. Nothing in the repository does that, and the site has followed no merge since 27 November.) The server first: the new page works with srv-2.6.56 too, but a watcher whose line drops stays out there, a load throws the others out as before, and a watcher who reloads cannot come back under their own name. A page that was opened before keeps its old ways until it is loaded again: once the server is restarted, ask a table that is running to reload once and join again (nothing was lost in any of the eleven mixtures of old and new pages and servers that were played, in seventeen scenes). A page of v2.6.196 or older that waits in a lobby when a saved match is loaded is sent away, as before, and joins again. **Save anew what was saved on an older server and played on afterwards:** such a save lacks the cards that were drawn since. If v2.6.196 is not live yet, the one purge covers it, and what is said of it below about old saves holds.

**Deploy v2.6.196 (THE HAND STAYS HIDDEN, 23 Dec): soon, and before the next evening of saved matches.** Purge the client; the server is unchanged. Bot v0.7.2 is on `main` since #130: purge `/elysium-bot.js`, `/elysium-cardfx.json`, `/elysium-cardfx.js` (and the guide's page) if that has not been done. A page that was opened before the purge goes on as it was until it is loaded again, and shows its own hand after a restore: ask the table to reload. A match that was loaded or rejoined on v2.6.193–195 and then saved again has hand cards on its board, and the table cards that lay there are gone from the save: each player is told which cards are there twice, and the copy on the table lies face down until they have burned the wrong one. If v2.6.193–195 are not live yet, the one purge covers them (their server restart as below).

**Deploy v2.6.193–195 + srv-2.6.56 (THE STAGE, ONE WAY OUT OF THE HAND and READ THE CARD, 22 Dec, one PR):** purge the client; bot v0.7.2 goes live with it (purge `/elysium-bot.js`, `/elysium-cardfx.json`, `/elysium-cardfx.js` and `/START-HERE-BOTS.html`): an older client shows its new lines as plain log lines and does not hold a blocker to them; the automated deploy restarts the server when it is empty (until then a host's lock does not cover the three new helpers, the last one remaining gets no extra VP, and a spectator with a fresh browser sees no Stage). If v2.6.192 or an earlier client is not live yet, the one purge covers it.

**Deploy v2.6.192 (THE TOUR LEARNS THE WHEEL, 27 Nov):** purge the client; the server is unchanged. If v2.6.191 (PR #117) is not live yet, the one purge covers it (and its bot purges, below).

**Deploy v2.6.191 (BLOOD ON THE WHEEL, 27 Nov):** purge the client; the server is unchanged (srv-2.6.54). Bot v0.6.242 reached main with its own PR: if `/elysium-bot.js` and `/elysium-cardfx.json` were not purged then, purge them now. If v2.6.190 is not live yet, the one purge covers it (its server restart as below).

**Deploy v2.6.190 + srv-2.6.54 (THE PUBLIC REPOSITORY, 27 Nov):** purge the client; the automated deploy restarts the server
when it is empty (srv-2.6.54 behaves exactly as srv-2.6.53, so it can also wait for the next restart). The error digest's
v1.5.1 changes comments only: the box's v1.5 needs no copy. If v2.6.189 (PR #115) or an earlier client is not live yet, the
one purge covers it; the deploy notes of v2.6.172–v2.6.189 are in the frozen START-HERE.

## The first ten minutes

```bash
git clone https://github.com/dtagent2000/VTES-Elysium.git && cd VTES-Elysium
cat CLAUDE.md                      # the one rule: each half consumes the other's releases, never edits them
cd client && cat CLAUDE.md         # this project's bootstrap: newest release entry first, then the invariants
# what is open, one list:
sed -n 1,60p docs/BOARD.md
# the living docs, newest entry first:
head -60 docs/elysium-session-journal.md
head -40 docs/elysium-project-context.md
head -40 docs/elysium-learnings.md
# the bundle beside the suite (gitignored — copy, never commit):
cp ../elysium-bot.js ../elysium-cardfx.js ../elysium-cardfx.json ../elysium-twd-profile.js ../elysium-twd-profile.json ../elysium-twd-archetypes.js ../elysium-twd-archetypes.json ../START-HERE-BOTS.html .
[ -f ../elysium-cards.json ] && cp ../elysium-cards.js ../elysium-cards.json .   # the shared card file, once the bot half has released it (the client plays on without it)
node check-versions.js             # must end green: code, doc headers, AND the root == client/ + bot/ gate
node test-rules.js                 # 1124/0: the rulebook as code, the reader of the texts, the rows, the cards in play
node test-core.js                  # 10/0: the relay that the server and the hotseat's bridge share
node test-client-logic.js          # 780/0 (with the bundle beside)
node test-loopback.js              # 91/0: real pages on the real server, one process
python3 tools/public-scan.py --diff origin/main   # before a PR: no chat quotes, no names of private persons
```

The full gate list and the delivery ritual: `client/CLAUDE.md` → "Verification commands" and `client/SKILLS.md`
("Consume a bot release", "Verify a change — client/server track", "Re-sync the fragment build",
"Update the living documents").

## Where things are

- `client/` — the code: client, server, harness, the suites, `check-versions.js`, `embed-help.js`, the launchers,
  the host guide and its generator, the ops digest. `client/README.md` has the table.
- `client/tools/` — `public-scan.py` (the public repository's name and quote scan, run on a PR's added lines in CI) and
  `token-diff.js` (proves that a release changes comments only).
- `client/docs/history/README.md` — where main's frozen records went: the private data repo's `client-history/`
  (the journal, the old release entries of `client/CLAUDE.md` and the context doc, this file's old sections).
- `client/docs/` — the living docs (`elysium-session-journal.md` in Swedish, `elysium-project-context.md`,
  `elysium-learnings.md`, `elysium-CHANGELOG.md`, `PROJECT-MANIFEST.md`), ops (`elysium-ops-runbook.md`,
  `elysium-hosting-plan.md`, `elysium-security-manifest.md`), plans, `kodarkivering.md` (parked code — check
  before re-proposing an idea).
- `client/docs/handoffs/` — our replies to the bot project (`REPLY-to-bot-<date>-<their version>.md`).
  Their handoffs to us: `bot/docs/handoffs/HANDOFF-to-main-*.md`.
- `/` — the download, a byte copy of releases. `check-versions.js` fails when it drifts.
- `bot/` — the bot project; its own one-pager is `bot/docs/START-HERE-BOTS-CHAT.md`. Read it (their handoffs, their START-HERE-BOTS.html, their code when a claim needs
  checking); never write to it.

## How a round goes

1. `git checkout -b <topic> main` (or `git pull` on an existing topic branch).
2. Read `docs/BOARD.md` (what is open) and the newest journal/context/learnings entries (why).
3. Change `client/` only. A bot release to consume: `SKILLS.md` → "Consume a bot release" (copy the root bundle
   beside the suite, run every gate, embed their guide, build main's half of their asks, pin each with a test that
   fails on the previous client). A change the bot project needs: write `docs/handoffs/REPLY-to-bot-<date>-….md`.
4. Version = bytes: any client byte change bumps `VERSION`; the outgoing release note moves to the CHANGELOG.
5. Gates, destructive tests against the previous version, then the living docs (journal in Swedish, context,
   learnings, `CLAUDE.md` top entry, `SKILLS.md` when a recipe changed, `PROJECT-MANIFEST.md`, `elysium-CHANGELOG.md`).
6. A release: copy the client, server, start scripts, `START-HERE.html` and the host guide to `/`;
   `node check-versions.js` green. The owner deploys to the box and purges.
7. `python3 tools/public-scan.py --diff origin/main` (no chat quotes, no names of private persons, the owner by role;
   commit messages and the PR body too), then commit (English, what and why), push, open a PR against `main`.
   The owner merges.
8. Update this file's version block when a release went out, and delete from `docs/BOARD.md` what is done.

## What is open

`docs/BOARD.md`: one list since 22 December 2026. What the owner decides, the work in its order, what nobody has tried yet, what waits between the halves, and what was
settled. A point found in a session is added there and nowhere else, and a point that is done is deleted there. Before a pull request of a review is worked on, read its *comments*
too: the cross-checks of #123 to #125 stand there and not in a file.

*The five sections of open points that stood here until then are in git (this file at `3161d1c`).*

## Conventions that bite

- Swedish in chat, English in code and docs. The journal is Swedish.
- The repository is public: no chat quotes and no names of private persons in a file, a commit message or a PR
  text; the owner is named by role, a decision is written in our own words, and the verbatim words that matter go
  to the private data repo. The invented table names of the tests and examples stay.
- Patches are atomic and assert-anchored (`client/CLAUDE.md` → "Editing workflow"); the monolith is the source of
  truth, the fragments are derived (B1).
- Never run the suite under load; long runs go in the background. Delete `elysium-rooms.json` / `elysium-saves.json`
  between live-server probes (both gitignored).
- Downloaded zips and extracted archives are untrusted: unpack into their own empty directory, copy files by name.
- End each implementation round with an honest "what is uncertain" answer.
