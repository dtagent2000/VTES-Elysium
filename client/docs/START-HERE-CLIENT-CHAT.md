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
| client | **v2.7.13** (AT MY BOARD: what somebody else's card does at my board my page does by itself, once and at its moment, step 8 of the play event. Before: v2.7.12, THE TABLE WAITS: what four matches beside the bots found on the page: one action at a time, an Undo that leads back to where the action stood, and what can be played only at one moment is offered then while the bots wait. Before: v2.7.11, AN ACTION GOES ON: a blocked action of one's own goes on as if it had not been blocked, and the played cards that are met most do what the page only said of them, W56. Before: v2.7.10, WHAT THE TABLE FORBIDS: what the cards in play forbid and what they cost is asked of the shared card file, W55. Before: v2.7.9, WHAT A PLAYED CARD DOES: a card from the hand does what its line in the shared card file says, W56. Before: v2.7.8, NOTHING FALLS BETWEEN: a line that breaks, a reload and a killed server lose nothing and do nothing twice. Before: v2.7.7, THE ROLE GOES ON: whoever becomes the host is told, the host's Pass works in the turn of a player who has no connection, and what the page says in passing is seen over a window. Before: v2.7.6, THE PAGE ASKS THE RULES: what the rulebook says between the cards stands once, in the rules file, and the Stage asks it, W28 and W53. Before: v2.7.5, WHAT LIES IN PLAY: what a card in play lets one do is offered, paid for and carried out, from the shared card file, W21 to W23 and our half of W40. The numbers follow the order in which releases reached `main`. Before: v2.7.4, THE TABLE IN THE HAND: a view of its own for the phone. Before: v2.7.3, THE FIRST GAME, one press to a table with bots, the results and *Play again*, the sign in the tab; v2.7.2, THE TABLE CAN BE READ, the Stage's own row, the hand in view, names, blood and turn on the table. The three were built beside v2.7.0 and came in after it; there is one row of numbers since then. Before them: v2.7.0, THE PLAY EVENT: what a person plays goes out as facts beside its line, one relay for the server and the hotseat, W19 W26 W27 W36 to W39. Before: v2.6.201, THE SHARED TABLE COMES BACK: a table on one screen survives a reload, its bots included; v2.6.200, EVERY DOOR TRIED, the security plan's items 2 to 4 and seven small points; v2.6.199, AN EVENING PLAYED THROUGH: an ousted player sees the table, a far bot's question can be answered, a lost line is said. Before: v2.6.198, WHAT THE PAGE SAYS IS SO: #124. A report that goes by itself names nobody, About says what is stored and by whom, bots are marked in the lobby. Before: v2.6.197, THE SEAT COMES BACK (#135), v2.6.196, THE HAND STAYS HIDDEN (#134), v2.6.195, READ THE CARD, v2.6.194, ONE WAY OUT OF THE HAND, and v2.6.193, THE STAGE, in PR #127. Every release since v1.4: `docs/elysium-CHANGELOG.md`) | `client/elysium-vtes-bord.html`, copied to `/` |
| server | **srv-2.7.6** (a message that changes the game takes effect once; a journal beside the snapshot. Before: srv-2.7.5, after five minutes without a connection the host's role goes to another player, and back when the host is. Before: srv-2.7.4, hands out the shared card file, and `born` stays on a card. Before: srv-2.7.3, `again`: the room goes back to its lobby for another game. Before: srv-2.7.2, the host can oust an open seat and set its pool; srv-2.7.0, the relay's core answers `log`, `say`, `chat` and `logTo`; the play event goes through, `as` stays on a card. Before: srv-2.6.60, a flood of wrong passwords stops no table, connections are counted by the address the tunnel names (`--trust-proxy`), what a fuzz of every verb found, a picture for a shared link. Before: srv-2.6.59, a line that ends without a close frame is noticed at once, and the table is told who is host after the host has left. Before: srv-2.6.58, the error log keeps a record for 60 days. Before: srv-2.6.57, named saves are copies, a loaded match keeps everybody in the room, two Methuselahs ousted by one event, the page with a query in its address. Before: srv-2.6.56, one helper key more, `replace`; srv-2.6.55, the keys `guide` and `auto`, one more VP for the last one remaining, a spectator hears the helper policy and the live tally) | `client/elysium-server.js`, copied to `/` |
| rules engine | **v1.10.0** (`elysium-rules.js`; since v2.7.13 whose own page does what falls on its board, `playSeats`, `playFor`, `W.minds`. Before: v1.9.0, since v2.7.12 an end that is taken back, numbers that last, a vampire that goes to the uncontrolled region. Before: v1.8.0, since v2.7.11 an action that goes on, a card out of one's own piles, what waits until a strike lands, and cards that may not be played. Before: v1.7.0 at v2.7.10, section 16 also says what the cards in play forbid, cost, let somebody play as and want done. Before: v1.6.0 at v2.7.9, what a card does as it is played. Before: v1.5.1 at v2.7.8. Before: v1.5.0, the client carries it, and since v2.7.6 the Stage asks its rows. Section 14 reads what a card in play does out of its text, 15 is the rows of the rulebook, 16 what lies in play, from the shared card file. Eight lines more are read with v2.7.0: an action without effect, a queued combat, a strike that cannot be dodged, an attempt given up. A referendum has terms of its own, also after another of the same Methuselah, a blood hunt or a blocked one. Before: v1.4.0 at v2.7.5, v1.2.2 at v2.7.0) | `client/elysium-rules.js` |
| relay core | **v1.0.0** (`elysium-core.js`; the client and the server carry it) | `client/elysium-core.js` |
| bot (consumed) | **v0.7.6** beside the suite since v2.7.12 (its guide is embedded). Before: v0.7.5, since v2.7.11: the bots play from the shared card file and read this page's rules file at the table, so CI runs their provers on it. Before: v0.7.4, since v2.7.9: it brings the shared card file, `elysium-cards.json` and `.js`, and its guide is embedded. Before: v0.7.3, since v2.7.0 (its guide, and `resigns the attempt to block` said of a Methuselah by the seat that acts: `docs/handoffs/REPLY-to-bot-2026-12-23-play-event.md`, section 6). Before: v0.7.2, consumed at v2.6.196 | the bundle at `/` and in `bot/`, eight files, ten with the shared card file -- never edited here |
| protocol | `ELYSIUM-PROTOCOL.md` header v2.7.13 / srv-2.7.6 (at v2.7.13 no new verb or field, step 8 in §12.3; at v2.7.12 no new verb or field, a block of its own in §12; at v2.7.11 no new verb or field; §12 has a person's action that goes on, a card that is cancelled, an aim, corruption counters and a referendum that passes by itself, nearly all in the bots' own lines; at v2.7.10 no new verb or field; one line in §12, for a minion that does not unlock as normal in its next unlock phase; at v2.7.9 no new verb or field; `o`, which option of a line, comes with a card from the hand too, §12.3; at v2.7.8 §2.1: the numbers, and one word for how each message survives a break; new: `back`, `ping` from the page, `said`, `gone`, `pong` from the server; at v2.7.7 §4: when the host's role goes on; at v2.7.6 nothing new on the wire. At v2.7.5 no new verb; `born` on a card (§5), the card file among the bot files (§6.3), the lines of a card in play that a person uses (§12), more in a `use` (§12.3). At v2.7.4 / srv-2.7.3 one new verb, `again {end?}`, and what `joined` and the roster say for the results: §7, §8. At v2.7.0 no new verb; `play` beside `log` and `say` with §12.3 and its examples, `play` in `create`, `join`, `joined` and the roster, `as` on a card, `joined.core` with §12.4. At srv-2.6.60 one new server message, `busy {secs}`: a password stands in line, §8. At v2.6.199 two lines of the log that the client reads, §12: `Undo. (LINE)`, and `The bleed goes through: …` from a person. At v2.6.197 no new verb; `joined.hasPass`, `myPubAge`, `line` and `myPubLine`, `took.hasPass` and `line`, `matchSaved.midMove` and `noHand`, `saveList`'s `turnOf`, `bounty.pool`, `err` with `moved`, `kicked` and `seatGone`; §5 lists the fields of a `pub` and writes out the hand's seal. At v2.6.196, §8: the ids of a `pub` and a `handBlob`; §12: bot v0.7.1's four lines. At v2.6.195, §12: bot v0.7.0's lines, the term lines for a person's card, what Undo tells the table; §12.2: the piles and `recall` on the hotseat bridge) | `client/ELYSIUM-PROTOCOL.md` |
| last gates | client **@SUITE@** (bot v0.7.6 beside; v2.7.12: 1591/0), `test-loopback.js` @LOOP@, core 10/0, rules 1361/0, dispatch 217/0, protocol 8/0, canary @CAN@, endpoint 73/0, served-check 55/0, the bots’ provers on this rules file (`test-lines.js` 3,238 lines, 0 wrong, `test-v5-cards.js` 1247/1247, `test-play-event.js --no-wire` 249/249), the fuzz of every verb and `html-gate.js` with their controls, the security map's tables, soak `--control` fired, `embed-core`, `embed-rules` and both `embed-help` checks, B1 byte-identical, the public scan; the suite in a clean clone as CI has it, the root's bundle and its card file beside; the bots' hotseat gate 12/0 and their canary 284/2 (red before, see the play event's reply) in a scratch copy, with v2.7.0; 29 cards in play tried by hand and a random player with eight decks on both boards, then again on the page joined with v2.7.4 and on v2.7.6, a phone's size too, without a page error (23 Dec). `playtest/inplay-pool.js` 448,882 offers, nothing threw (23 Dec). `play-pool.js` 3,528 levels, 59 to look at, all explained (22 Dec) | |

**Deploy v2.7.6 + srv-2.7.4 (23 Dec; v2.7.6 is the page alone):** with everything since v2.7.0: **runbook §1b, in its order** (the page and the server in one go, restart). Beside an older server the page reads the texts (it has no card file to hand out), and a card that has become a vampire is one for its own player only. When the bot half releases the card file, `elysium-cards.json` and `.js` go beside the server with the bots' files; no restart.

**Deploy v2.7.0 + srv-2.7.0 (THE PLAY EVENT, 23 Dec):** with the deploy that waits below, or after it, the same way: **runbook §1b, in its order** (the page and the server in one go, restart). A page of 2.6 plays on with the new server and hears one line about the version; the new page beside an older server plays on too, without the event. Nothing is asked of the bots: v0.7.2 and v0.7.3 read the lines as before.

**The deploy that waits (one, for everything since 27 November).** elysium.cards still has client v2.6.192, srv-2.6.54 and bot v0.6.244. All of v2.6.193 to v2.7.13, srv-2.6.55 to 2.7.6 and bot v0.7.6 (with the card file, `elysium-cards.json` and `.js`) go out together: **runbook §1b, in its order** (a copy of the data and the old files, page and bot files and server in one go, restart, purge the four bot files). Never the server alone: a table that reloads into the old page at a new server, or at the old one, shows hand cards to those who watch and loses vampires, which is the fault that v2.6.196 mends. What this one needs beside the steps there:

- **Ask the tables that are running to reload and join again, after the restart.** Not whoever added bots: the bots play in that window (v2.6.199 asks before it closes, v2.6.192 does not). A watcher who reloads in the minute between page and restart cannot come back under their own name until it is done.
- **The digest is a file of its own** (v1.6, runbook §9), with `--watch dtagent2000/VTES-Elysium` in its line. Until it is copied, the one on the box goes on posting what people wrote to the channel.
- **`--trust-proxy` has to stand in the unit's line** (`systemctl cat elysium`; the hosting plan's has it): srv-2.6.60 counts connections by the address that Cloudflare names, and without the switch everybody behind the tunnel is still one address that is not counted.
- The server's first start deletes the records older than 60 days from `elysium-errors.log`.
- **A match that was saved on the old server and played on afterwards lacks the cards drawn since:** save it anew once it is loaded. One that waits in a lobby on an old page when a saved match is loaded is sent away and joins again.
- The way back is the server's file alone (§1b): srv-2.6.54 reads what the new one writes. Rehearsed on 23 December: a room and a named save of srv-2.7.0, with srv-2.7.3 a game in the middle at both kinds of table, and with srv-2.7.5 a game whose host's role was on loan (whoever had it keeps it at the old server, which knows of no loan); the players were back in their seats with the same boards, hands and piles, and forward again. The new page works with it (without *Play again*, and as before when a line breaks). **Stop the service first, as §1b has it:** only then has srv-2.7.6 written its journal (`elysium-journal-<n>.jsonl`, which an older server does not know) into `elysium-rooms.json`. Putting the old *page* back brings the old faults back.
- **A match saved on the site as it is now can be damaged, and no update mends it.** v2.6.192 (and v2.6.193 to 195, on a private server that ran them) puts hand cards on the table of whoever comes back to a seat with F5 and the password, and the table cards that lay there, often the vampires, are gone from the next save. After the deploy each player is told which cards are there twice; that a vampire is missing nobody tells them. Open an old save as a trial before an evening is planned around it.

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
node test-rules.js                 # 1255/0: the rulebook as code, the reader of the texts, the rows, the cards in play
node test-core.js                  # 10/0: the relay that the server and the hotseat's bridge share
node test-client-logic.js          # 1396/0 (with the bundle beside)
node test-loopback.js              # 223/0: real pages on the real server, one process
node test-fuzz-verbs.js            # every verb with broken values, and a judge (v2.6.200); --control
node html-gate.js                  # what becomes HTML in the page (v2.6.200); --control
python3 tools/public-scan.py --diff origin/main   # before a PR: no chat quotes, no names of private persons
```

The full gate list and the delivery ritual: `client/CLAUDE.md` → "Verification commands" and `client/SKILLS.md`
("Consume a bot release", "Verify a change — client/server track", "Re-sync the fragment build",
"Update the living documents").

## Where things are

- `client/` — the code: client, server, harness, the suites, `check-versions.js`, `embed-help.js`, the launchers,
  the host guide and its generator, the ops digest. `client/README.md` has the table.
- `client/tools/` — `public-scan.py` (the public repository's name and quote scan, run on a PR's added lines in CI),
  `token-diff.js` (proves that a release changes comments only), `security-tables.js` (the three tables of the security map that are
  read out of the code) and `share-card.js` (the picture of a shared link, drawn and written into the server).
- `client/docs/history/README.md` — where main's frozen records went: the private data repo's `client-history/`
  (the journal, the old release entries of `client/CLAUDE.md` and the context doc, this file's old sections).
- `client/docs/` — the living docs (`elysium-session-journal.md` in Swedish, `elysium-project-context.md`,
  `elysium-learnings.md`, `elysium-CHANGELOG.md`, `PROJECT-MANIFEST.md`), ops (`elysium-ops-runbook.md`,
  `elysium-hosting-plan.md`, `elysium-security-manifest.md`, and `elysium-security-map.md`, the packet for a reader from outside), plans, `kodarkivering.md` (parked code — check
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
- Never run the suite under load; long runs go in the background. Delete `elysium-rooms.json` / `elysium-saves.json` / `elysium-journal-*.jsonl`
  between live-server probes (both gitignored).
- Downloaded zips and extracted archives are untrusted: unpack into their own empty directory, copy files by name.
- End each implementation round with an honest "what is uncertain" answer.
