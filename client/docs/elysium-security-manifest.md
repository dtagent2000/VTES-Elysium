# Elysium Security Manifest

*Living document, first published 24 July 2026 (client v2.6.41 / server v2.6.20, elysium.cards go-live day). This is the full text for anyone who wants detail; the short one is in the client (Menu → About, see §8). Update whenever the security posture changes; the change log is §10.*

---

## 1. Architecture in one paragraph

Elysium is one HTML file (the client) and one Node.js file (the server), with **zero third-party code dependencies on either side** — the entire npm supply-chain attack class, the most common compromise vector for small web services, does not exist here. The server runs on a single machine in Helsinki, Finland (EU), with **zero network ports open to the internet**: players reach it exclusively through an encrypted Cloudflare tunnel (the server dials *out* to Cloudflare; nothing can dial in), and the operator reaches it exclusively through a private Tailscale network. The service runs as an unprivileged system user inside a systemd sandbox (`ProtectSystem=strict`, `NoNewPrivileges`, memory-capped) that can write only to its own data directory. The operating system security-patches itself daily.

## 2. What data exists, where, and for how long

**No accounts exist.** No emails, no registration, no passwords tied to identity, no tracking pixels, no analytics, no ads. Elysium itself sets no cookies; play requires only choosing a display name.

| Data | Where it lives | For how long |
|---|---|---|
| Display name, room name, public game state (board, resources and what changed them, the open counters) | Server memory + a disk snapshot written moments after each change (so tables survive restarts; srv-2.6.52 — before it, every minute) | Deleted when the room empties; a room where everyone has been offline > 60 min expires automatically, one with bots seated after 10 min (they live in a player's tab) |
| Chat, and the lines of the table's log | Passed on to the table and kept in no file on the server. Each player's own browser keeps the log, with the chat in it, in its copy of the table (below) | — |
| What the server writes about itself | Its own log (the system journal on elysium.cards): rooms created, started and closed, matches saved and loaded, and by name who created one, loaded a deck (its size), took over a seat, was removed, saved, loaded or left. Never a card | Rotates out with normal system log rotation |
| Your decklist during play | Server memory, and the server's disk snapshot (so a table survives a restart) — required so the server can hold your hidden library/crypt and deal your cards (this is what makes cheating hard). The snapshot also keeps your own board with its face-down cards named, for you alone (srv-2.6.52). Corrected 24 Nov 2026: this row said 'server memory only', but the snapshot has carried the piles since the first server | Expires with the room, same rules as above |
| Your hand | **Encrypted on your device** with a key derived from the room password before it ever leaves your browser; the snapshot, saved matches and other players only ever see the sealed blob. That keeps it from the other players. It does not keep it from whoever runs the server: it deals your draws and reads the room password at every join (corrected 11 Nov 2026), and its snapshot and saves hold your deck as you loaded it, what is left in your piles and your own board, so what is in your hand can be worked out from the files alone (said here since 23 Dec 2026). In a room without a password the hand is not sent at all. The key that opens your own hand (not the password) stays in the browser tab's session storage, so that a reload needs no password (client v2.6.197) | Expires with the room; the key goes when you leave the table or close the tab |
| Named match saves | Server disk, opt-in (the host clicks Save). A save holds every seat's deck as it was loaded, its library and crypt in order and its own board, face-down cards named; the hands are in it as sealed blobs, which hides them from nobody who can read the rest. Max 3 per room name and password; a room without a password cannot save (srv-2.6.52 — before it, 3 per password, shared by every room with that password) | Auto-deleted after 90 days without a save or load |
| Your IP address | Used in memory for rate-limiting and abuse throttles; written to server logs **only when an abuse limit trips** | Rotates out with normal system log rotation |
| Deck library, settings, card-image archive | **Your browser only** (localStorage/IndexedDB on the elysium.cards origin, or your local file copy). One exception, which you approve each time: a problem report tells the names and card counts of your saved decks and your settings, not the lists | Until you clear them |
| Copies of your own table | **Your browser only**: the page saves your board, your piles as the page knows them, your hand by name, and the log with its chat and the other players' names, so that a reload loses nothing. Anyone who uses the same browser can open them (Resume) | Until you leave or reset the table; a copy of a table you never left stays until the browser needs the space |
| Diagnostics: what went wrong | The disk of the server that the page came from (`elysium-errors.log`, §9). **A crash report**, sent by itself when the program fails (Settings turns it off; a page opened as a file sends nothing): the error and where in the program, what the browser says of itself (its version and the system it runs on), the version of the page, and the last ten lines of the log, chat and private lines left out, with the names of players and rooms replaced (client v2.6.198). **A policy report**, under the same switch: what the page's security policy would have blocked; no log lines. **A problem report**, only when a player sends one and says yes to its question: the note, the table as that player saw it, their own hand, up to 200 public log lines with the names in them, the names and counts of their saved decks, settings, technical state. **The server's own errors.** Never chat, never another player's hidden cards, no IP address. The operator reads the log on the server or with the admin password. A daily summary to the operator's private Discord channel holds counts only: how many of each kind, from which versions (digest v1.6; until then it quoted messages, and notes and log lines of problem reports) | At most 60 days, less on a busy server, which cuts the log by its size (srv-2.6.58; until then by size only, so on a quiet server for ever) |

A server deletes while it runs. A private server that is switched off keeps its files as they are until it is started again, and the hour of an empty table then begins anew.

## 3. Who can see what

- **Other players in your room** see exactly what the game rules reveal: names, chat, the public board. Not your hand, not your library, not your unrevealed crypt — those live server-side (hidden zones) or encrypted (hand), and the protocol's standing invariant is that hidden information appears in no broadcast, ever.
- **Whoever takes your seat gets what belongs to it.** While you are away, your seat goes to anybody who joins with its name and the room's password, and the hand comes with it: that is how you come back from another device, and the table is told that the seat has reconnected. A saved match works the same way, and a host can give an empty seat to somebody else. So what protects an empty seat is the room password, which the whole table knows; play with people you would leave your cards with (stated here since 23 Dec 2026).
- **People outside your room** see nothing of it. The lobby's room list shows room names and player names unless the room sets the anonymous flag; passworded rooms show a lock.
- **Cloudflare** carries all traffic as the TLS-terminating edge (like a very large share of the web). In principle Cloudflare's infrastructure can observe traffic passing through it; this is the standard trade of using any CDN/DDoS shield.
- **The operator (one private person in Sweden)** can technically read what the server holds: public room state and decks-in-play in memory/snapshots, and abuse-event logs. Hands lie in snapshots and saves only as sealed blobs -- but the same files hold what a hand can be worked out from (§2), and the server deals the cards and sees the room password at every join, so a dishonest server could know a hand; the honest statement is that it is trusted like a dealer (corrected 11 Nov 2026). Room, referee and server passwords are stored only as slow, salted hashes (scrypt, since srv-2.6.50). No monitoring of game content happens; logs exist for abuse defense and debugging. This is an honesty statement about trust, not a practice.

## 4. Transport & perimeter

Browser ↔ Cloudflare: HTTPS/WSS enforced (HTTP is 301-redirected at the edge, so passwords and play never travel in cleartext). Cloudflare ↔ server: the outbound-established, credentialed tunnel. Server perimeter: on-box firewall default-denies everything inbound except the private Tailscale interface, and (platform round, §5) an infrastructure-level Hetzner firewall in front of the machine denies all inbound before packets even reach it. SSH exists only inside the operator's private Tailscale network with password authentication disabled and root login disabled. Fallback administrative access is the hosting provider's out-of-band console, behind a 2FA-protected account.

## 5. Platform controls (enabled inventory)

- **Cloudflare:** Always Use HTTPS ON · DNSSEC ON (platform round) · Rocket Loader OFF, Email Obfuscation OFF, and every HTML-rewriting feature OFF, verified by byte-comparing edge-served pages against the origin file · unmetered DDoS protection (free plan) · account on app-based 2FA with offline recovery codes · domain auto-renew ON.
- **Hetzner:** Cloud Firewall with zero inbound allow-rules applied in front of the machine (platform round) · delete/rebuild protection ON (platform round) · account on 2FA.
- **Tailscale:** two-device private tailnet · Tailscale SSH with tailnet-identity auth · **server node key expiry disabled** (platform round — prevents a silent day-180 lockout) · account (Google) on 2FA.
- **On the box:** unattended security upgrades daily · service sandboxed and memory-capped · graceful SIGTERM flush (updates mid-game cost ~2 s and tables restore automatically).
- **In the application:** per-connection message rate limits, per-IP connection caps (behind the tunnel by the address Cloudflare names, 100 of one, only since srv-2.6.60: until then this page said so and it was not so; an IPv6 line counts as one address), password-fail lockouts, global connection ceiling, spectator caps, 256 KB message size cap, a WebSocket Origin allowlist (blocks hostile third-party pages from opening sockets via visitors' browsers; the downloaded local client remains supported), a slow-reader guard (connections that stop draining are dropped), a place for whoever opens a table (when all 50 rooms are taken, a new one gets the place of the room that has been deserted longest: no line to it for two minutes, and no game in it; since srv-2.6.60. Until then this page promised that ten of the fifty were kept for players, and none were), standard security headers (nosniff, frame-embedding denied, no referrer leakage), input sanitization on every string, server-derived identity (whatever a message says, it counts as the seat its connection holds; a seat is taken with its own token or, while its player is away, with its name and the room's password), and timing-safe password comparison. **Since srv-2.6.50 / client v2.6.173 (11 Nov 2026):** passwords at rest as slow, salted hashes (scrypt); a Content-Security-Policy on the page with the hash of every script it may run -- report-only for its first week, the reports counted in the daily digest; a sandbox policy on served images; the client says so when a connection is not encrypted; and a daily check from outside the box (GitHub) that every byte elysium.cards serves is a version committed to the repository. **Since srv-2.6.60 / client v2.6.200 (23 Dec 2026):** slow password hashes are made one at a time and never hold the server up; every message a page can send is fuzzed at each change, and so is every place where a string becomes HTML looked at; what a server, a saved game or a bot says can no longer bring a script into the page by any way we know of, so that the client file from GitHub runs nothing that a server sends, as this page promises (§6).

## 6. Honest limitations & remaining risks

- **This is a hobby service, run best-effort by one person.** No SLA, no on-call team, no formal third-party security audit or penetration test has been performed. For whoever would like to: `elysium-security-map.md` says where everything stands, and lists the weaknesses we know of.
- **The global room list can be squatted by a determined adversary with many IP addresses** — the reservation system plus short expiry for empty rooms reduces the impact but doesn't eliminate it; the Cloudflare IP Access Rule is the ban hammer if it ever becomes real. **Room passwords are shared secrets between friends** — everyone at the table types the same phrase. Pick a fun phrase; never reuse a real password from anywhere else.
- **Chat and names are visible to your room** (and to the room's spectators). Say nothing you wouldn't say at a physical table with an open door.
- **Anti-cheat is social, not cryptographic, for public state**: hidden zones are protected server-side, but the server deliberately does not enforce game rules — rooms are consenting groups, and the ledger makes public resources unforgeable, not unbreakable.
- **Infrastructure trust:** Cloudflare, Hetzner, and Tailscale are load-bearing. A compromise of those platforms — or of the operator's accounts with them — is the realistic worst case, which is why all three sit behind hardware-independent 2FA and the recovery material lives offline.
- **A bot plays in the browser of the player who added it**, and that player can look at its cards there; one that runs as a process of its own shows them to whoever runs it. The lobby marks a bot for everybody, and the place where bots are added says it (client v2.6.198).
- **Backups** of the (low-value, mostly ephemeral) server data follow a local rotation on the machine; treat named saves as a convenience, not an archive. The hidden piles of a running game sit in the snapshot in plain text: encrypting them would put the key beside them in the same process, so it is not done; the backups are what to keep short-lived and root-only.
- **The page policy is report-only at first** (11 Nov 2026): for a week it reports what it would block and blocks nothing; it starts to block when the digest is quiet (client/docs/elysium-security-plan.md). A policy sent by a taken-over server protects nobody -- against that case the defences are the box's own hardening, the daily served-bytes check, and the client file from GitHub, which a doubting player can open locally and use to join any server without running code the server sends.
- **The slow password hash costs ~40 ms**, and the lockouts are per address. Since srv-2.6.60 many addresses guessing at once hold nobody up who is playing: a wrong guess at a room that is in use costs no slow hash, and the others are made one at a time with a pause after each. Whoever creates a room in the middle of such a flood, or comes back first to a room after a restart, waits in line behind the guesses (some 20 seconds behind 200 of them).

## 7. Contact & data requests

Questions, security reports, or "please delete X": contact the operator via the route in the About dialog. There is deliberately little to request: there are no accounts, and what a server holds of a table goes with the table (§2).

## 8. The short text, in the client (Menu → About)

It stands in the client only (`#aboutModal`), so that there is one of it; a copy here had gone stale. It says what §2 and §3 say, in short: change them together. Since client v2.6.198 what is said of the official server (where it stands, no open ports) shows on a page that came from elysium.cards; any other copy names the server it came from instead.

## 9. POST /client-error — the first body-reading route (and its two GET siblings; srv-2.6.25–26)

What the records hold and for how long: §2. Surface: unauthenticated HTTP POST, JSON body. Mitigations, in request order: (1) body hard cap
64 kB (B-63, srv-2.6.29; 32 kB before) — the socket is destroyed mid-stream at the cap, no response is written (nothing to
measure); (2) rate limit 10 posts / 10 min keyed on `deriveIp` (NOT the raw socket address —
behind the Cloudflare tunnel every raw peer is loopback), pruned in the existing GC sweep, and
posts beyond the cap are swallowed WITHOUT recording a strike (the window cannot be extended by
flooding); (3) strict field whitelist via the pure `errRecord()` — unknown keys never reach disk,
every string is control-char-scrubbed and length-capped, `ring` ≤200 × 200 chars (`ERR_RING_MAX`, B-63; both
element shapes accepted — `{t,m}` objects from v2.6.60+ clients with `t` dInt-coerced, bare strings from older), `summary` is a
field pick, and a report's OPTIONAL `dump:{game,env}` (B-63) goes through the pure `dumpRecord()` — the same
whitelist discipline one level down: board ≤600 field-picked entries, hand ≤120 scrubbed names, seats ≤8,
deck census ≤30, every number `dInt()`-coerced (deliberately NOT `|0`, which int32-wrecks ms epochs), unknown
keys dropped at EVERY depth; `env.settings` (srv-2.6.30) is the one SHAPE-whitelisted member — the client's
preference surface is client-defined and growing, so the contract is key pattern + scalar-only value types +
per-value and per-bag caps rather than a name list, with the same nothing-unvetted guarantee (settings are the
reporter's own UI preferences: no names, no tokens, consent-covered); (4) `204 No Content` in every visible case — accepted, rate-limited and malformed
are indistinguishable to a prober; (5) disk: JSONL append-only, 1 MB rotation to a single `.1`,
4 MB total guard of last resort — a determined flood costs at most 4 MB once and then writes
nothing; a record lives for at most 60 days (srv-2.6.58, `errSweep`: at the start and once a day, in both files);
(6) **no IP address is ever persisted** — the address exists only in the in-memory
limiter map; (7) the JSONL is never rendered as HTML by anything — it is read with jq/tail; if a
future admin UI ever displays it, escape at THAT boundary. Residual risk accepted: a botnet
rotating IPs can write 10 rows each until the 4 MB guard closes the book — bounded, boring, and
observable in the file itself. **B-63 privacy note (the widened WRITE payload):** the rule that an
opponent's face-down card arrives as a NAMELESS position stub is enforced CLIENT-side at capture
(`_dumpCard`), because in hotseat `buildPub` shares names between local seats — the server never
invents an `n` field but CANNOT verify a modified client's honesty. That is the same posture as the
whole open-data client model: the dump only ever contains what the REPORTING player could already
see plus their own hand (included by consent — the report dialog says so in plain words), so a lying
client leaks only its own information.


**GET /client-errors.txt — the first authenticated read surface.** Gated on the EXISTING
`--admin-pass` credential via the same timing-safe `passMatch` as the hello door; failed
attempts throttled per derived IP (`ipLogAuth`, same window/max as the intake); **404-uniform**
— wrong key, locked out, and no-key-configured are indistinguishable, and without
`--admin-pass` the route is OFF entirely; the lockout holds even against the CORRECT key
(brute force buys nothing). The log contains no IPs by construction; the problem reports that
players have sent do hold names (§2), so the key is for the operator alone. The key rides in the URL through Cloudflare's TLS — accepted for the admin's
own credential; rotation = change the flag + restart.

**GET /admin/maintenance — the control surface.** Same auth family and the SAME throttle map
as the log pull. Strict `on/off === '1'` (a truthy-string `?on=0` must not arm). State
persisted to DATA_DIR (a crash-restart cannot silently reopen creation) and auto-expiring (an
admin who forgets `&off=1` leaks nothing — the window closes itself). Named trade-off: GET
with side effects — impure REST, deliberately chosen for phone-browser ergonomics; the blast
radius of a leaked arm-URL is a nuisance broadcast plus paused creation until expiry, bounded
and reversible.

## 10. Change log

- **24 July 2026** — first publication, on go-live day. Platform round booked the same day: Hetzner Cloud Firewall (deny-all inbound) + delete protection, Tailscale server-key expiry disabled, Cloudflare DNSSEC.
- **24 July 2026, late** — final-sanity round (srv-2.6.21): WebSocket Origin allowlist, security headers, slow-reader guard; edge-cache rule promoted to pre-wide-launch.
- **24 July 2026, very late** — room-flood reservation guard (srv-2.6.22: RESERVED_POPULATED=10, never-seated 10-min reap, everPop flag) and the admin create-throttle bypass (srv-2.6.23).
- **26 July 2026** — §8 integrated verbatim into the client's About dialog (cli-2.6.42); the donations line verified compliant with the Dark Pack agreement (time/materials donations explicitly permitted) and framed as voluntary server-cost support.
- **5–7 August 2026** — the telemetry surface lands (srv-2.6.25–26): POST /client-error intake (32 kB cap, deriveIp-keyed limiter, field whitelist, 204-always, no IP persisted), GET /client-errors.txt admin pull (timing-safe passMatch, 404-uniform, OFF without --admin-pass), GET /admin/maintenance graceful-drain window (persisted, auto-expiring). Details in §9.
- **8 August 2026** — bot statics route (srv-2.6.28, hotseat-bot track): `GET /elysium-bot.js` + `GET /elysium-cardfx.json` by EXACT `req.url` match (nothing decoded, no pattern: near-name misses and encoded traversal shapes 404), `nosniff`, 300 s cache, purge ritual alongside the client. Protocol §6.3.
- **9 September 2026** — THE MERGE (srv-2.6.31 = srv-2.6.28 + srv-2.6.29/30): no new surface, the union of the two lineages' HTTP routes; WebSocket verbs untouched.
- **11 August 2026** — B-63 diagnostic dump (srv-2.6.29): report payloads MAY carry the client's full player-visible snapshot; body cap 32→64 kB, ring 30→200 both-shapes, the pure `dumpRecord()` whitelist at every level, `dInt()` numeric coercion. Opponent face-down cards arrive as nameless stubs — filtered CLIENT-side, honestly unverifiable server-side (same open-data posture as always). Details in §9.
- **9 October 2026** — srv-2.6.43: the bot knowledge layer's two data files (`/elysium-twd-profile.json`, `/elysium-twd-archetypes.json`) join the bot statics on the SAME exact-match route (a fixed set of four paths; nothing decoded, same headers, 300 s cache, purged on deploy). The new WebSocket verb `botcfg` (the table's bot tempo) is a bounded table setting: two validated fields (an enum and a clamped number), seated humans only, stored per room, replayed to late joiners. The room snapshot now also keeps board style, the referee password's hash (the same hash form as the room password, which the snapshot has always held), match length, the populated flag, the tempo and each seat's bot flag — no new personal data; a restored table is no longer swept as an empty shell after a restart.
- **11 November 2026** — THE WATCHED DOOR (srv-2.6.50 / client v2.6.173), the bot project's security handoff: passwords at rest as scrypt hashes (one salt per server, the old SHA-256 hashes wrapped at the first start); a report-only Content-Security-Policy on the page (hashes made from the served bytes; reports to the digest as kind `csp`); a sandbox policy on `/images/`; the not-encrypted line in the client; `client/SHA256SUMS` and the daily served-bytes watchdog (`.github/workflows/served-check.yml`); the escrow's crypto under known-answer tests. **Corrected:** §2/§3/§8 said the server cannot read your hand; it deals the cards and reads the room password, so it is trusted like a dealer. The plan for the rest: `client/docs/elysium-security-plan.md`.
- **24 November 2026** — THE SAVES HOLD (srv-2.6.52 / client v2.6.184), from a player's questions (data at rest, whether a game can be lost): the room snapshot is written moments after each change and keeps each player's own board; named saves belong to the room's name and password (two groups with the same password shared one list, and every room without a password shared another), a room without a password cannot save, and an existing save is replaced only when the host confirms. Corrected here and in Help › Local server: the library and crypt were never in server memory only — the snapshot and the saves have carried them since the first server.
- **24 November 2026, later** — THE SEARCH IS TOLD (srv-2.6.53 / client v2.6.185): a search of your own library lists it by name, never in its order, and the server — not your client — tells the table about a search, a card fetched from it and cards parked from the top, so a modified client can no longer read its own library order or fetch a card without the table knowing.
- **23 December 2026** — THE SEAT COMES BACK (client v2.6.197 / srv-2.6.57): the key to a player's own hand is kept in the tab's session storage (§2), made from the room's password, which is itself never stored. A named save is a copy, untouched by what is played afterwards. The token of a seat that no longer exists is not counted as a wrong password; a guess still is. A connection holds one place, and a watcher whose connection closes is off the list. The lines of a saved game's log are read as strictly as another player's.
- **23 December 2026, later** — THE SERVER UNDER FIRE (srv-2.6.60 / client v2.6.200; the plan's items 2, 3 and 4): a fuzz of every verb and a gate for HTML built from strings, both in CI, and what they found (`elysium-security-plan.md`); slow password hashes take turns; the page runs nothing that a server, a saved game or a bot sends, also where a number was expected. **Corrected:** §5 said that connections are counted by the player's own address behind the tunnel; they were not counted at all there. They are now. New: `elysium-security-map.md`, for a reviewer from outside.
- **23 December 2026, later** — WHAT THE PAGE SAYS IS SO (client v2.6.198 / srv-2.6.58): an automatic report has the names of players, rooms and saved matches replaced before it leaves the page; a record in the error log lives for 60 days at most; the daily digest posts counts and nothing anybody wrote (v1.6). Corrected here and in About: the snapshot keeps each seat's own board, face-down cards named; whoever runs the server can work a hand out from its files; what is so of elysium.cards alone is said only on a page from it.
- **23 December 2026, last** — AN EVENING PLAYED THROUGH (client v2.6.199 / srv-2.6.59): a deck's name, and which card a player took back face down, no longer reach the other players' logs, and a deck's name no automatic report; a policy report no longer holds the address of another server that the page plays at. §2: a table with bots goes ten minutes after the last player, not an hour.
