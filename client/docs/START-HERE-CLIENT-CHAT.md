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
| bot (consumed) | **v0.7.0** beside the suite (consumed at v2.6.195: `docs/handoffs/REPLY-to-bot-2026-12-22-read-the-card.md`. Before: v0.6.245, consumed at v2.6.193) | the 8-file bundle at `/` and in `bot/` -- never edited here |
| protocol | `ELYSIUM-PROTOCOL.md` header v2.6.195 / srv-2.6.56 (no verb or field; §12: bot v0.7.0's lines, the term lines for a person's card, what Undo tells the table; §12.2: the piles and `recall` on the hotseat bridge) | `client/ELYSIUM-PROTOCOL.md` |
| last gates | client **696/0** (bot v0.7.0 beside; v2.6.194 against the new suite 474/222), rules 181/0, dispatch 106/0, protocol 6/0, canary 500/0, endpoint 40/0, served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical; `play-pool.js` 3,528 levels, 59 to look at, all explained (22 Dec) | |

**Deploy v2.6.193–195 + srv-2.6.56 (THE STAGE, ONE WAY OUT OF THE HAND and READ THE CARD, 22 Dec, one PR):** purge the client; bot v0.7.0 goes live with it (purge `/elysium-bot.js`, `/elysium-cardfx.json` and `/elysium-cardfx.js`): an older client shows its new lines as plain log lines and does not hold a blocker to them; the automated deploy restarts the server when it is empty (until then a host's lock does not cover the three new helpers, the last one remaining gets no extra VP, and a spectator with a fresh browser sees no Stage). If v2.6.192 or an earlier client is not live yet, the one purge covers it.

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
2. Read the newest journal/context/learnings entries (they say what is open and why).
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
8. Update this file's version block when a release went out.

## Open right now (22 Dec 2026, after v2.6.195)

- **Built in v2.6.195 (on the owner's go):** the card helper gone through against the rulebook on every card, by twelve reviewers and eight
  packages, the list then taken against the finished client by four others, who mended what they found and cross-checked each other (journal: LÄS
  KORTET); bot v0.7.0 consumed; Undo that tells the table; the tab with the turn's cards; "By hand"; numbers that hang on a condition.
- **A card that becomes a minion when it is put in play** (about twenty: Third Tradition: Progeny, The Embrace, Creation Rites, Waters of Duat …) is no
  minion for the client: no block, no action, no target. The bots show theirs as `kind: 'crypt'` with the card's own name; ours could too.
- **What stays the player's on some cards** (no question, no count; each is one sentence of its card). *Hand sizes that count something:* Beckett
  (ADV), Guillaume Giovanni, Kanimana Belghazi, Servius, Tomaine, Reliquary: Trinket, The Bitter and Sweet Story. *Other actions a minion must take:*
  Phillipe Rigaud, Cry Wolf, Lunatic Eruption. *A second object or a choice after the first:* Blind Spot, Haqim's Law: Judgment, Blessing of the
  Beast, Power of All, Determine, Target Vitals, Claiming the Body, Fractura. *Who may block or whom it is at:* Blessed Audience (asks everybody,
  not only predator and prey), Follow the Alpha. *Lent or changed abilities:* Phagian, Azaneal, Mata Hari's masters, Mask of a Thousand Faces,
  Empowering the Puppet King [DOM], Edge of the World, Nest of Eagles. Gratiano's second ballot.
- **A card in play that can be used has no button.** Channel 10 in play and a block that is short of intercept: the Stage offers "By hand" and "The block fails", and
  the player locks the card and sets the number himself. From what lies in play the client reads prices, votes, hand sizes, the phases' reminders, a rush and
  what a minion has while the card is there, but no use of its own (lock a location, burn a card). This is the largest gap left: the bot half counts 1,456
  lines over the library that happen or are offered while a card lies on the table (`planning/SPEC-A-cards.md`, section 4, PR #128).
- **What a combat card, a modifier or a reaction does beyond its numbers is not said.** Action cards and masters have it (`leaves`, under the Stage); these three
  kinds do not. In the 18 V5 decks 24 cards have such a sentence that matters:
  - *What moves or hurts when it is over:* Amici Noctis, Voter Captivation, Magnetic Authority, Morbidity, Daring the Dawn.
  - *What it forbids or changes in the combat:* Immortal Grapple (strikes that are no hand strikes still stand on the Stage), Dust Up, Blood Rage, Soul Burn,
    Target Vitals, One With the Land, Form of the Bat, Weighted Walking Stick.
  - *Somebody else:* Scalpel Tongue asks whom; that vampire's lock and its votes are the player's to see to.
  - *Not again this turn, or not together:* Change of Target, Obedience, Lost in Crowds, On the Qui Vive (an ally).
  - *A use later on, while it lies there* (the point above): Pass Through Shadow, Shadow Cast, Fever Pitch, Spying Mission, Shadow Cloak.
  - Pack Alpha's animal retainer from the hand.

  Found by taking one sentence at a time out of the text and seeing whether any fact of the engine's changes (43 cards), and then reading what other parts of the
  client do with the rest. Voter Captivation, Daring the Dawn, Scalpel Tongue and Immortal Grapple were tried at the table. The other cards of the pool are not gone through.
- **Eyes of the Wild:** its later "+1 intercept for 1 blood" from the table is the player's own button (By hand).
- **Hard Case** cancels the combat, not the action: an acting bot does not know it, and the Stage tells the player to strike with combat ends.
- **Titles are contested between people only:** a bot neither pays 1 blood nor yields, and goes on voting with its title, so with a bot in the contest
  nobody loses theirs. Told to the bot project.
- **Three reviews of client v2.6.192 by another tool (PRs #123, #124, #125):** the owner takes them in a session of their own. We have mended nothing of them.
  - *#123, save, restore and undo.* Its six offline checks give the same wrong values on v2.6.195 as on v2.6.192: 01, 03, 05, 07, 08 and 09 stand. 02, 04 and 06
    want a browser and a server, and we have not tried them. 01 comes first: a saved Structured table that is loaded shows the first four cards of the hand face up
    in the uncontrolled region, to everybody, and the four vampires are lost (`restoreFromPub` makes new ids, `restoreHand` uses the old ones again).
  - *#124, security, and #125, infrastructure:* read, not tried.
  - Work from v2.6.195 or later: their links point to lines of v2.6.192, and the code has moved.
- **The shared plan** (PR #128, `planning/PLAN-one-engine.md`; our half is section 7, the owner's decisions section 8): this release is its step 0.
  Before the page is merged it wants a design spec (5.1). Our parts of it are drafted on that branch since 22 December: `SPEC-C-play.md` (the structured
  play event: the client now knows who plays what, at which level, for how much, at whom, in which action), `SPEC-D-relay.md` (one table of messages for
  the server and the hotseat's bridge), section 3 of `SPEC-A-cards.md` and section 6 of `SPEC-B-rules.md`. The bot half reads them next. Nothing of it
  is built before the two halves and the owner have agreed on it.
- **Bot v0.7.1 (PR #130, open):** merge it after #127, or our embed check turns red. Then consume it (`SKILLS.md`): embed the guide, three new
  lines. And one rule that is ours, in the server and at the hotseat: when one event ousts two Methuselahs, the one ousted first is still the
  predator of the second, so the VP is theirs and the pool nobody's (their handoff of 22 Dec, v0.7.1, section 1).
- **The owner's to say:** should the offline dialog preselect all helpers? It proposes tournament mode today, and a new player then sees no
  Stage.
- **Not proven:** a whole match between people online, a real phone, Firefox, Safari; the 53 targets with words the engine does not know (the player
  is asked); the window behind an action (30 s is a guess).

## Before it (22 Dec 2026, after v2.6.194)

- **Built in v2.6.194 (on the owner's go, after his play-test of v2.6.193):** one way out of the hand, the replacement of every card, who
  plays a card and who pays, a rush without a card, the played cards on a tab (journal: EN VÄG UT UR HANDEN).
- **The structured play event** (their handoff of 28 Nov): the client now knows who plays what, at which level, at whom, in which action. A
  wire change, so a design first and the owner's go.
- **Not proven:** a whole match between people online, a real phone, Firefox, Safari; the cards whose text no pattern reads.

## Before it (22 Dec 2026, after v2.6.193)

- **Built in v2.6.193 (on the owner's go):** the Stage, the rules engine, the bookkeeping, bots on the free board (journal: SCENEN).
  It answers O-53's proposals A (the action in one line), B (the answers that are valid now as buttons), C (a trail of the action's
  steps) and E (safe counts made automatic). D, a bot referee that owns RESOLVE and ×, is not built: the side whose word it is says it.
- **Not proven yet:** a whole match between people online (three scripted browsers played single situations: a block and two rounds of
  combat, a referendum, a bounce, a diablerie with its blood hunt, a rush, two ousted at once), a real phone or touch screen (sizes
  checked in Chrome only), Firefox and Safari, and the cards that bend the rules (a card's own exceptions are the players' to follow;
  the Stage never refuses anything).
- **With the bot project** (`REPLY-to-bot-2026-12-22-the-stage.md`): their guide's Structured-only sentences, a block between two bots
  that stands for the full 20 s clock, and which rules they could take from `elysium-rules.js`.

## Open before it (27 Nov 2026, after v2.6.192)

- **Built in v2.6.192 (on the owner's go):** the tutorial teaches the wheel (journal: TUTORIALEN LÄR SIG HJULET). The three steps
  were checked one by one in a browser; the chapters were not run end to end.
- **Built in v2.6.191 (on the owner's go):** the move between a card's blood and your pool on a key + scroll, its two shortcuts, the
  middle button's double-click; bot v0.6.242 consumed (`client/CLAUDE.md` top entry; journal: BLOD PÅ HJULET). Built in v2.6.190:
  the public repository (the data repo's pull request with `client-history/` and the words file goes first).
- **O-46 answered by the owner (27 Nov):** no tempo wait for a bot's master. The beat stays as it is, a silent window: a player who
  holds Sudden Reversal says Hold on. Nothing to build on either side; told to the bot project in the v0.6.242 reply.
- **Waiting on the owner (the panel's part is answered by v2.6.193, above):** O-53 -- the playtest's three table questions and the resolution panel's proposals A–E (the action in
  one line, the answers that are valid now as buttons, an action timeline, a bot referee owns RESOLVE and ×, safe counts made
  automatic), main's to build after the go-ahead.
- **On the bot side:** their Help ▸ Bots text for the hub, the ring and the hold; consuming our licence reply (`bot/README.md` →
  `LICENSE`); refreshing their read-only copies in `bot/` (client v2.6.191, the PROTOCOL header; the server is unchanged).
- **Not run this round:** a real Windows or macOS mouse (headless Chrome's Shift + wheel stays vertical, so the horizontal shape
  Chrome sends on Windows was sent by hand), Firefox, Safari, a touchpad (with Ctrl as the key, a pinch over a card moves blood).

## Carried from before (as they stood on 26 Nov; some may have been settled in chat since -- check before building)

- **Waiting for a player's answer (passed on by the owner, 24 Nov):** B -- an automatic checkpoint at each turn's start,
  kept on the server, that the host can rewind to (proposed as a live rewind for everyone); C -- the one-button transfer
  (with the helpers on and the phase bar on Influence, scrolling or Ctrl+clicking an uncontrolled vampire already moves
  pool to blood and counts the transfer; we asked which setup they played in).
  (v2.6.191: Shift + scroll on a vampire moves blood between it and the pool in any phase and without the helpers, and two
  shortcuts do the same; that may be the answer to C.)
- **The tutorial, round 2 (offered after v2.6.186):** a chapter replayed from the picker resumes through `startHotseat`
  (turn 1, the first seat acting), so Interacting with opponents' target and hand-off steps do not fit a replay, and the
  globes come back at their default spots; short mentions of what the tour does not know yet (Table layout, bot seats and
  Add bot, Invite, saved matches, the panel's mode button, the eye on other play areas, the Lite | Full button, Help ▸).
- **Noted, not built:** a centre-stage card clone takes the pointer for its click-to-dismiss (about 1–1.7 s), so a drag
  started on a card under it does nothing; in the tutorial, Esc asks to end the tour where a seat visit would go Home; the
  Edge token stays put when you move your globe after taking the Edge; a drag from the hand does not ask the hand-size
  reminder that the menu's Play asks.
- **The owner's calls (ideas, not built):** remembering the tempo a player chose last, for the next table; 'Unlock all
  cards?' also unlocks the Toreador a human's Grand Ball keeps locked (a 'stays locked at the next unlock' mark would serve
  Mind Numb's family too); online, whether anyone at the table gets the hold badge's Resume (today only the holder); the
  hand open by default, and a host 'Randomise seats' button in the lobby (needs the server); chat history for a player who
  reconnects (the server would keep the last lines and replay them); whether to tell zero-vtes's maintainer that its page
  says the repository has no licence file; the README's 'does not cover' list is the owner's to read.
- **Not reproduced:** a double-click on the library that drew no card and then two. The one mechanism found is two
  `uiDialog`s open at once (it does not queue, so one OK answers both); nothing opened two in the runs.
- **The security plan** (`docs/elysium-security-plan.md`), item by item on the owner's go: enforce the CSP once the digest's
  `CSP report-only` line has been quiet for a week of real traffic (the page then gets a `<meta>` with the same hashes for
  the `file://` client; Firefox and Safari need one look first); the box's log for unmasked frames (plan item 5:
  `sudo journalctl -u elysium --since 2026-10-17 | grep unmasked`; if it never appears, refuse them, RFC 6455 §5.1); Google
  Fonts (item 10); who reviews the code from outside (item 3). The watchdog (`.github/workflows/served-check.yml`): if it
  has not run against the real site yet, run it once by hand.
- **Never run in a browser:** Firefox, Safari, a real touch screen, macOS with a trackpad or Ctrl-click, and the Windows
  order of the right button's events (v2.6.187–188); an online table with the bot ring.
- **Small:** the Host Guide lists no room settings, and `build-host-guide.js` says v1.8 against the v1.9 docx (bump the
  generator first the next time the guide changes).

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
