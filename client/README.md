# client/ — the Elysium client & server project (main)

This folder is the client/server project ("Elysium", main). The bot project never writes here, and this folder
never writes to `bot/`. The root `CLAUDE.md` states the one rule; `client/CLAUDE.md` is this project's own
session bootstrap (newest-first release entries, the gates, the hard-won invariants).

**Start a session here:** `docs/START-HERE-CLIENT-CHAT.md` (versions, the first commands, where things are,
what is open) → `CLAUDE.md` → `docs/elysium-session-journal.md` (newest first) → `docs/elysium-project-context.md`
→ `docs/elysium-learnings.md` → `SKILLS.md`.

## Layout

| Where | What |
| --- | --- |
| `elysium-vtes-bord.html` | the client — ONE file; the `<script>` body also splits into twelve fragments (`split_client.py` → `elysium-build.js`, byte-identical round trip = the B1 gate) |
| `elysium-server.js` | the reference server (rooms, deals, relays, HTTP intake, the bot statics route) |
| `elysium-rules.js`, `embed-rules.js`, `test-rules.js` | the rulebook as one pure module (v2.6.193): the turn, blocks, votes, damage, what a card's text gives, the state of the current action. The client carries it as a block of its script; edit the file, run `node embed-rules.js`. Runs in Node too, so a bot or a server can load the same rules |
| `rules-audit.js` | dev tool (v2.6.193): compares what the engine reads from a card's text with the bots' compiled library, number by number; needs KRCG's card file outside the repository |
| `ELYSIUM-PROTOCOL.md` | the client↔server contract; `test-protocol-doc.js` lints it against the live handler tables |
| `elysium-test-harness.js`, `test-*.js`, `elysium-soak-hotseat.js` | the suites and the soak; `test-loopback.js` (v2.6.196) runs real pages on the real server in one process; `test-bot-canary.js` is the bot project's file, identical in both halves |
| `test-fuzz-verbs.js`, `html-gate.js` | (v2.6.200) a fuzz of every verb with a judge of its own, and the gate for what becomes HTML in the page; both in CI with a control run that must find planted faults |
| `tools/` | the public scan, the comments-only proof, the security map's tables, the picture of a shared link |
| `check-versions.js` | version lockstep across code + doc headers; in the monorepo it also asserts that every root file is a byte copy of `client/<name>` or (the eight bundle files) `bot/<name>` |
| `krcg-audit.js` | dev tool (v2.6.168): runs two KRCG card files through the client's real parser and compares them card by card by id -- names lost or moved, fields, image keys, starters; run it before the client trusts a new KRCG file (third-party data: keep it outside the repo) |
| `embed-help.js`, `help-local-server.html` | the Help-page embed tool and our Local-server authoring source (the bot project's `START-HERE-BOTS.html` is embedded verbatim) |
| `start-elysium*`, `start-cloudflare-tunnel*`, `START-HERE.html`, `Elysium_-_Host_Guide.docx`, `build-host-guide.js` | the download's launchers and guides |
| `elysium-error-digest.js`, `elysium-digest.service`, `elysium-digest.timer` | the ops digest (Discord) and its systemd units |
| `playtest/` | the play-test rig (v2.6.158): a real game against the bots in headless Chromium, recorded and measured -- `PLAYTEST.md` is the process; `stage-run.js` (v2.6.193, v2.6.194) plays people against people and a careless player; `play-pool.js` (v2.6.195) plays every card of the pool once at each level; `effects-pool.js` (v2.7.7) looks at what each of them does, effect by effect, against the card file; Playwright, a dev tool, never shipped; `playtest/runs/` is gitignored |
| `docs/` | what is open (`BOARD.md`), the living docs (journal, context, learnings, CHANGELOG, PROJECT-MANIFEST), ops (runbook, hosting plan, security manifest), the plans, `kodarkivering.md`, and `handoffs/` — our replies to the bot project |

## The bot bundle beside the suite

The suites' LIVE tests, the canary, the soak and the Help-page drift check read the released bot files from
**beside** them. The bundle lives at the repository root (the download) and in `bot/`; copy it in before running
the gates and never commit it here (`client/.gitignore` keeps it out):

```
cd client && cp ../elysium-bot.js ../elysium-cardfx.js ../elysium-cardfx.json ../elysium-twd-profile.js ../elysium-twd-profile.json ../elysium-twd-archetypes.js ../elysium-twd-archetypes.json ../START-HERE-BOTS.html .
```

## Deploy = copy to the root

The root is the download. A client release copies `elysium-vtes-bord.html`, `elysium-server.js`, the start scripts,
`START-HERE.html` and the host guide from here to `/`; `node check-versions.js` (run from `client/`) fails until the
root matches. Nothing at the root is edited in place. The bot bundle at the root is the bot project's release —
consumed, never edited here (`docs/PROJECT-MANIFEST.md` §E2 records the consumed version).
