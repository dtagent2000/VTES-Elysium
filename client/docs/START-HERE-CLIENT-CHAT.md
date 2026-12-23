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
| client | **v2.6.195** (READ THE CARD: who, at which level, for how much, on whom, when and where to, read per level and tried on every card; bot v0.7.0's lines on the Stage; Undo that tells the table. Before: v2.6.194, ONE WAY OUT OF THE HAND, and v2.6.193, THE STAGE, in the same PR #127. Every release since v1.4: `docs/elysium-CHANGELOG.md`) | `client/elysium-vtes-bord.html`, copied to `/` |
| server | **srv-2.6.56** (one helper key more in the policy, `replace`. Before: srv-2.6.55, the keys `guide` and `auto`, one more VP for the last one remaining, a spectator hears the helper policy and the live tally) | `client/elysium-server.js`, copied to `/` |
| rules engine | **v1.2.0** (`elysium-rules.js`; the client carries it) | `client/elysium-rules.js` |
| bot (consumed) | **v0.7.0** beside the suite (consumed at v2.6.195: `docs/handoffs/REPLY-to-bot-2026-12-22-read-the-card.md`. Before: v0.6.245, consumed at v2.6.193). **`main` carries v0.7.2 since 23 December and we have not consumed it: W19 in `docs/BOARD.md`.** Until then three checks are red on `main` and on every branch from it: the client suite (695/1), the canary (499/1) and `embed-help.js --check bots` | the 8-file bundle at `/` and in `bot/` -- never edited here |
| protocol | `ELYSIUM-PROTOCOL.md` header v2.6.195 / srv-2.6.56 (no verb or field; §12: bot v0.7.0's lines, the term lines for a person's card, what Undo tells the table; §12.2: the piles and `recall` on the hotseat bridge) | `client/ELYSIUM-PROTOCOL.md` |
| last gates | client **696/0** (bot v0.7.0 beside; v2.6.194 against the new suite 474/222), rules 181/0, dispatch 106/0, protocol 6/0, canary 500/0, endpoint 40/0, served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical; `play-pool.js` 3,528 levels, 59 to look at, all explained (22 Dec) | |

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
node check-versions.js             # must end green: code, doc headers, AND the root == client/ + bot/ gate
node test-rules.js                 # 181/0: the rulebook as code
node test-client-logic.js          # 696/0 (with the bundle beside)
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
