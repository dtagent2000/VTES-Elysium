# Elysium Ops Runbook — the minimal-maintenance edition

*For the owner, by Claude, 24 July 2026. This is the plain step-by-step companion to `elysium-hosting-plan.md`: everything needed to access, update, and un-stick the live server at **https://elysium.cards** — and nothing else. Update this file whenever the ops reality changes.*

---

## 0. The 30-second mental model

Your computer is a **window**; the server is a rented machine in **Helsinki** that runs Elysium day and night whether your computer is on or not. When the terminal prompt is your local one (`PS C:\Users\johan>`), commands run at home. When it's green (`elysium-admin@ubuntu-4gb-hel1-2:~$`), commands run in Helsinki. That one distinction explains 90 % of everything below.

The machine has **zero ports open to the internet**. Players reach it only through the Cloudflare tunnel (the website), and you reach it only through Tailscale (SSH). Both of those are outbound connections *from* the server — nothing on the internet can knock on its door directly. `ssh` to the public IP timing out is therefore **correct behavior**, not a problem.

## 1. Getting into the server

**Prerequisites (one-time, already done):** the Tailscale app is installed and logged in on your computer, with the same account as the server.

Open PowerShell and run:

```
ssh elysium-admin@ubuntu-4gb-hel1-2
```

Green prompt = you're in. Commands that start with `sudo` will ask for a password: that is **your elysium-admin account password** (the one you chose in `adduser`), and it's remembered for ~15 minutes per session. To leave: `exit` (or just close the window — the server doesn't care).

**If SSH doesn't work:** check that Tailscale is running on your computer (the tray icon) and that the server shows *Connected* at console.tailscale.com. **The emergency door if all else fails:** Hetzner's panel → your server → the `>_` console icon — a browser-based screen directly into the machine. You can never be fully locked out.

## 1b. How files reach the box (23 Dec 2026, #125 W17)

**By hand, from a clone of `main`, after the merge.** Nothing on the box fetches from GitHub, and nothing in the repository sends anything to it. (An automatic deploy from a branch named `live` was drawn up on 14 October 2026. Our deploy notes from 15 November to 22 December 2026 said *the automated deploy restarts the server when it is empty*, but there is no such branch and no such script here, and the site followed no merge between 27 November and 22 December. If something on the box does it after all, this section is wrong: §8, last point.)

1. Merge on GitHub. In your clone, on `main`: `git pull`.
2. `node client/served-check.js` -- it changes nothing. (No Node at hand: GitHub → Actions → *served check* → *Run workflow*.) `BEHIND` and `NOT SERVED` are files to copy; `/healthz` with `BEHIND` is the server. **`UNKNOWN`: stop and copy nothing over it, §10 comes first.**
3. Look at https://elysium.cards/healthz. `"rooms":0` is the good moment. A restart in the middle of a game is survivable, and nobody waits for it but you.
4. **Copy everything in one go.** The page and the server belong together: on the box for an hour with only one of them, a table that reloads meets the other one's faults. In PowerShell, in the root of the clone (leave out what step 2 calls `CURRENT`, here and below):

```
scp elysium-vtes-bord.html elysium-bot.js elysium-cardfx.json elysium-twd-profile.json elysium-twd-archetypes.json elysium-server.js elysium-admin@ubuntu-4gb-hel1-2:/tmp/
```

   Then in the server window. The first two lines are your way back (below); the page lands before the server starts again:

```
B=/root/elysium-before-$(date +%F-%H%M); sudo mkdir $B
sudo cp -a /opt/elysium/data /opt/elysium/*.js /opt/elysium/*.json /opt/elysium/*.html $B/ && sudo ls $B
cd /tmp && F="elysium-vtes-bord.html elysium-bot.js elysium-cardfx.json elysium-twd-profile.json elysium-twd-archetypes.json elysium-server.js"
sudo chown root:root $F && sudo mv $F /opt/elysium/ && sudo systemctl restart elysium && sleep 2 && curl -s http://127.0.0.1:8123/healthz
```

   The answer must hold the new version. No answer at all, but *cannot access*: a file in the list was not sent, nothing has been moved, and the old server goes on. Take its name out of `F` and run the last two lines again.
5. Purge in Cloudflare the bot files you copied (§3b). The page is sent with `no-store` and needs no purge, unless a cache rule is ever made for it.
6. `node client/served-check.js` again: `CURRENT`. The digest is not in its list, because the site does not hand it out: §9, when a deploy note says so.
7. **Then ask the tables that are running to reload once and join again**, if the release's note says so: a page that was open goes on with what it had. **Not whoever added bots:** the bots play in that window, and cannot come back into a running match. That player keeps the page as it is until the game is over.

**The way back.** *The server is what is wrong:* put the old one back, and nothing else. It reads what the newer one wrote unless the release's note says otherwise, and the new page works with it.

```
sudo cp /root/elysium-before-<date-time>/elysium-server.js /opt/elysium/ && sudo systemctl restart elysium
```

*The page or a bot file is what is wrong:* the same with that file, without the restart (and a purge for a bot file). *The data are what is wrong* -- only then, for this throws away everything played and saved since:

```
sudo systemctl stop elysium
sudo mv /opt/elysium/data /root/elysium-data-set-aside-$(date +%F-%H%M)
sudo cp -a /root/elysium-before-<date-time>/data /opt/elysium/data
sudo systemctl start elysium
```

(The `mv` is not a detail: copied over a directory that is there, the copy ends up inside it, and the server starts on the data as they were.) A copy holds password hashes and decks: `sudo rm -r` the old ones when a release has stood for a while.

| In `/opt/elysium/` | |
|---|---|
| `elysium-server.js`, `elysium-vtes-bord.html`, `elysium-bot.js`, `elysium-cardfx.json`, `elysium-twd-profile.json`, `elysium-twd-archetypes.json`, and `elysium-cards.json` once a bot release has it (srv-2.7.4) | a release: from the repository's root |
| `elysium-error-digest.js` | from `client/`, by hand |
| `admin.env`, and `/etc/elysium/digest.env` | set once, secret, never in git |
| `data/` | the box makes it. Never copy into it; take a copy of it before a server update |
| `images/` | optional (§6) |

Everything else in the repository is for the download, not for the box: the `.js` twins, the start scripts, `START-HERE*.html`, the Host Guide.

## 2. Updating the SERVER alone

*A release goes the way of §1b, step 4. This is for the server by itself; take the copy of step 4 first.*

Step 1 — in the root of your clone (§1b), in **PowerShell**:

```
cd C:\sökväg\till\din\elysium-mapp
findstr "const VERSION" elysium-server.js
scp elysium-server.js elysium-admin@ubuntu-4gb-hel1-2:/tmp/
```

The `findstr` line is your don't-ship-the-wrong-file check — make sure it says the version you expect (this has bitten us once already).

Step 2 — in the **server window**:

```
sudo mv /tmp/elysium-server.js /opt/elysium/
sudo chown root:root /opt/elysium/elysium-server.js
sudo systemctl restart elysium
curl -s http://127.0.0.1:8123/healthz
```

The `curl` must answer with the **new** version number — that's the receipt. The restart is graceful: rooms and saves are flushed to disk, downtime is ~2 seconds, and connected players auto-reconnect with their tables restored. Mid-game updates are survivable by design. *(srv-2.6.43, 9 Oct 2026: before this version a restored table forgot its board style and referee password, and a table nobody had rejoined within ten minutes of the restart was swept as an empty shell — fixed; a restored table now lives by the ordinary one-hour offline rule.)*

*Older than srv-2.6.50?* That release turned every stored password hash into a slow, salted one at its first start, and an older server cannot read them. Going back past it takes the data copy as well.

## 3. Updating the CLIENT alone

Same shape, no restart needed — the server reads the client file fresh on every page load:

```
scp elysium-vtes-bord.html elysium-admin@ubuntu-4gb-hel1-2:/tmp/
```

```
sudo mv /tmp/elysium-vtes-bord.html /opt/elysium/
sudo chown root:root /opt/elysium/elysium-vtes-bord.html
```

Receipt: reload https://elysium.cards (Ctrl+F5 for a hard reload) and check the version in the client. **Note:** as of today no Cloudflare cache rule covers the page, so the new client serves immediately. *If* the Appendix B cache rules are ever enabled for `/`, add one step: Cloudflare dashboard → Caching → Purge Cache.

Players get the new client at their next page load; until then an open page goes on as it was. When a release's note says that a running table should reload, ask it to, after the restart (§1b, step 7). Remember the lockstep rule: client and server should share major.minor (2.6.x ↔ 2.6.x); if they drift, the in-game version warning tells the players by itself.

## 3b. Updating the BOT files (releases of the Elysium Bots project)

The bots are four files beside the server, served to every player's browser by exact name (srv-2.6.28; the two `twd` files since srv-2.6.43). They come from the sister project's release — never edit them here:

```
scp elysium-bot.js elysium-cardfx.json elysium-twd-profile.json elysium-twd-archetypes.json elysium-admin@ubuntu-4gb-hel1-2:/tmp/
```

```
sudo mv /tmp/elysium-bot.js /tmp/elysium-cardfx.json /tmp/elysium-twd-profile.json /tmp/elysium-twd-archetypes.json /opt/elysium/
sudo chown root:root /opt/elysium/elysium-bot.js /opt/elysium/elysium-cardfx.json /opt/elysium/elysium-twd-profile.json /opt/elysium/elysium-twd-archetypes.json
curl -s -o /dev/null -w "%{http_code}\n" http://127.0.0.1:8123/elysium-twd-profile.json
```

**The shared card file** (srv-2.7.4): `elysium-cards.json` goes the same way as these four once a bot release brings it, with a purge of `/elysium-cards.json`. It is for every page and not only for the bots: the helpers read from it what a card in play does, and read the texts where it is missing.

No restart for the files themselves (each request reads them fresh); the `curl` must say `200` (a `404` means the server is older than srv-2.6.43 or the file is missing — the bots then play without deck knowledge). They are cached 300 s at the edge: **purge all four URLs** in Cloudflare (Caching → Purge Cache → Custom: `https://elysium.cards/elysium-bot.js`, `/elysium-cardfx.json`, `/elysium-twd-profile.json`, `/elysium-twd-archetypes.json`) together with the client. A stale bot file beside a new client is the v2.6.63 loader-forensics class.

**Purge only what changed (11 Oct 2026).** `cmp` each new file against the one on the box first: an identical file needs no purge. For bot v0.6.197 that means `/elysium-bot.js` and `/elysium-twd-profile.json` (rebuilt with a fifth share); `elysium-cardfx.json` and `elysium-twd-archetypes.json` are byte-identical to v0.6.193's. **The `.js` twins** (`elysium-cardfx.js`, `elysium-twd-profile.js`, `elysium-twd-archetypes.js`, bot v0.6.195+) are NOT for the box — the server never serves them; they belong in the download bundle (GitHub) beside the client, for a table opened as a local file. For bot v0.6.198 (12 Oct) only `/elysium-bot.js` changed (the three JSONs are byte-identical to v0.6.197's); take all three `.js` twins from that zip's `bundle/` — the first release that carries `elysium-cardfx.js`.

## 4. Is everything alive? (the health checks)

From **anywhere** (even your phone): open https://elysium.cards/healthz — a small JSON with room count, connection count, and server version. That one URL answers "is the whole chain up?"

From the **server window**, when you want detail:

```
systemctl status elysium --no-pager
systemctl status cloudflared --no-pager
sudo journalctl -u elysium -n 30 --no-pager
```

The journal shows the boot banner and any `[abuse]`/`[room]` lines. (Plain `journalctl` without sudo shows "No entries" — that's the permission model, not a silent server.)

## 5. When something is wrong — the panic ladder

1. **`sudo systemctl restart elysium`** — fixes most things; rooms are flushed and restored. srv-2.7.6: a server that crashed or was killed has lost nothing either (each request is written to `elysium-journal-<n>.jsonl` before anybody is told); only a machine that loses its *power* loses the last seconds, for the lines are handed to the operating system and not forced onto the disk.
2. **`sudo reboot`** — fixes more things; *everything* (firewall, Tailscale, tunnel, Elysium) starts by itself. Wait ~30 s, then check /healthz.
3. Still down? Check https://www.cloudflarestatus.com and Hetzner's status page — it might not be you. Otherwise: Hetzner console as the way in, and bring the problem to Claude with the last `journalctl` lines.

Never debug on a hunch at midnight — the service auto-restarts on crashes (`Restart=on-failure`), so if it's dead, something real is wrong and the journal knows what.

## 6. What maintains itself vs. what needs you

**Self-maintaining (no action):** Ubuntu security patches and Node (unattended-upgrades, runs daily), Elysium crash-recovery (systemd), TLS certificates (Cloudflare), the tunnel connection (cloudflared reconnects on its own).

**Needs you, ~10 minutes per quarter:**

```
sudo apt update && sudo apt -y upgrade
sudo journalctl -u elysium --since "-90 days" | grep abuse | tail -20
```

(The first also picks up cloudflared/tailscale versions; the second is a glance at whether anyone has been hammering the doors — expect it empty.) A `sudo reboot` after big upgrades doesn't hurt.

**The card database on the box (client v2.6.168, 1 Nov 2026).** When `/opt/elysium/images/vtes.json` exists, every client
reads it before KRCG (the auto tier), so the table sees new cards only when that file is replaced. Since v2.6.168 the
client reads KRCG's **v5 dump**: KRCG stopped adding cards to the old v3 file (it ends at Sabbat V5; since 8 Nov 2026 it lives at `data/v4/vtes.json`, and `data/vtes.json` is the v5 dump), and the
cards of Secrets of New York and Noites Brasileiras (31 Oct 2026) are only in `data/v5/vtes.json`. Check, refresh, purge:

```
ls -la /opt/elysium/images/vtes.json      # no file: the clients read KRCG directly -- nothing to do
cd /opt/elysium/images && sudo curl -fsS -o vtes.json.new https://static.krcg.org/data/v5/vtes.json \
  && sudo mv vtes.json.new vtes.json && sudo chown root:root vtes.json
```

Then purge the one URL in Cloudflare (Caching -> Configuration -> Purge Cache -> Custom purge -> URL
`https://elysium.cards/images/vtes.json`): the server sends it with a one-day cache. The set and starter names
(`expansions.json`) are not served from the box (the server's `/images/` route takes `vtes.json` only); clients fetch
them from KRCG (16 KB) and carry a built-in copy. A client caches the database for a week; one that cached the old
file refreshes once on its own. Do this after a client release that says so, and with the quarterly round.

**Only ever via Claude:** changes to Elysium itself. The deploy is always §2/§3 above — no npm, no build step, ever. That's the zero-dependency dividend.

## 7. Where the keys live (fill in and keep OFFLINE too)

- **elysium-admin password** (sudo): _______
- **admin-pass** (in-game moderation; in `/opt/elysium/admin.env` on the box): _______
- **SSH key**: `C:\Users\johan\.ssh\id_ed25519` (the `.pub` twin is public; the other never leaves your computer)
- **Accounts** (all with app-based 2FA + recovery codes printed): Cloudflare (domain + tunnel), Hetzner (the machine), Tailscale/Google (the SSH path)
- The trusted second admin (H5) gets: the admin-pass + this file's §1/§4/§5.
- **GitHub** (the repository is where every file the box serves comes from): 2FA with a passkey or an app, recovery codes offline. If deploys are ever automated from GitHub (§1b), GitHub becomes part of the path to the box: protect `main` and that branch first.
- **SERVED_CHECK_WEBHOOK** (GitHub → the repository → Settings → Secrets and variables → Actions): a Discord webhook URL for the watchdog's red runs (§10). Without it a red run is told by GitHub's own notice alone.

## 8. The owner's sitting (#125 W18: T2 to T5, and what these documents cannot know)

About an hour, at the accounts and the box, with nobody else's help. The documents say how it was meant to be; only you can see how it is. **The answers stay with you: nothing of them is written here or in a pull request.** What you do hand over is which lines of the documents are wrong, and they are put right.

**GitHub** (who can change what the players get)
- [ ] `SERVED_CHECK_WEBHOOK` is set (§7). Actions → *served check* → *Run workflow*, with *Send a test line* ticked: does the line arrive, and does somebody read that channel?
- [ ] Settings → Rules → the ruleset of `main`: add `client-gates` to the required checks beside `bot-gates` (it reports on every pull request that was opened or pushed to after this section came to `main`; one that was open before needs a push, or to be closed and opened again). Who may bypass the ruleset, and should they?
- [ ] GitHub's own mail about a red scheduled run goes to whoever last changed the time in the workflow. Has such a mail ever reached you?

**If your usual computer or phone is gone** (T2). For GitHub, Cloudflare (and the domain), Hetzner, Tailscale and the mailbox they all fall back on:
- [ ] What lets you in, with both gone? Count the ways that do not depend on each other. Where are the recovery codes on paper?
- [ ] Tailscale: which devices are in the tailnet, and are all of them yours? Must a new one be approved? Is key expiry off for the server (else the only SSH way ends after 180 days)?
- [ ] How would you shut out a stolen laptop, and in what order?

**What the internet can reach** (T3)
- [ ] Hetzner → Firewalls: one that denies everything inbound, and *attached to this server*. Delete protection on.
- [ ] On the box: `sudo ufw status verbose` and `sudo ss -tlnp`. The game on `127.0.0.1:8123`. `0.0.0.0:22` and `[::]:22` (ssh) may stand there too: the two firewalls are what shuts them. Nothing else on a public address.
- [ ] Cloudflare → Zero Trust → Networks → Tunnels: one tunnel, one connector, one public hostname that leads to `http://127.0.0.1:8123`. DNSSEC on. The domain renews by itself, on a card that is valid.

**Load and money** (T4)
- [ ] Hetzner: a cost alert at a sum you choose. It is a letter, not a stop.
- [ ] A watcher on `https://elysium.cards/healthz` (UptimeRobot or another): is there one, and whose phone does it wake?
- [ ] An ordinary evening as a measure for the bad one: rooms and connections in `/healthz`, `free -m`.

**Getting back** (T5)
- [ ] How much may be lost: an evening's tables, every saved match, nothing? How long may the site be away?
- [ ] Is there a copy of `/opt/elysium/data` that is not on the box? `ls -l /etc/cron.daily/elysium-backup /opt/elysium/backups` (where the hosting plan, Appendix C, puts the nightly job; `crontab -l` does not show it, and its copies lie on the box), `sudo ls -la /root`, Hetzner → Backups.
- [ ] Try it once at home. On the box: `sudo tar czf /tmp/data.tgz -C /opt/elysium data && sudo chown elysium-admin /tmp/data.tgz`; fetch it with `scp`, then `rm /tmp/data.tgz` there. At home: unpack it, `node elysium-server.js 8123 --bind 127.0.0.1 --data-dir <the copy>`, load a saved match, write down how long it took and how old the save was. The copy holds password hashes and decks: delete it afterwards, on both machines.

**Where our documents disagree with each other**
- [ ] `elysium-security-manifest.md` §5 tells the players that the platform round is done (Hetzner firewall and delete protection, Tailscale key expiry, DNSSEC). Is every part of it?
- [ ] Its §6 tells them that backups follow a local rotation on the machine. Do they?
- [ ] `ls /opt/elysium/images | wc -l`: the runbook called the folder empty, an entry of 27 July counts 4,159 files in it.
- [ ] Cache rules in Cloudflare (hosting plan, Appendix B): are there any?
- [ ] §1b: are files copied by hand, or does something on the box do it?

**Never done as a round of its own**
- [ ] A phone on mobile data, a restart of the server in the middle of a game, five wrong passwords in a row: does each do what these documents say?

## 9. Error telemetry, log pulls & the maintenance window (srv-2.6.25–26, 5–7 Aug 2026)

- **Error log location:** `<data-dir>/elysium-errors.log` (+ `.1` after rotation). On the VPS
  that is the systemd unit's `--data-dir`. A record stays at most 60 days, less when the log fills up (srv-2.6.58: older ones go when the server
  starts and once a day; the journal says `[errors] N record(s) older than 60 days deleted`). What a record holds,
  and what players are told of it: `elysium-security-manifest.md` §2.
- **Daily glance:** `tail -5 elysium-errors.log | jq -r '[.ts,.kind,.ver,(.msg//.note)]|@tsv'`
- **Whose crash is it?** `jq -r 'select(.kind=="crash") | .src' elysium-errors.log | sort | uniq -c` — a `/cdn-cgi/` source is Cloudflare's own injected script (beacon / challenge / Rocket Loader) crashing in the player's browser, not us (v2.6.64: minified names like `t.entries.at` are the tell); an empty src is an unhandled promise rejection.
- **B-63 dump reading (v2.6.60/srv-2.6.29 — the support bundle):** a report row may carry the full
  player-visible snapshot. The digest counts them (`with a snapshot`); read them here, never in Discord:
  - latest dump-carrying report: `jq -c 'select(.dump)' elysium-errors.log | tail -1`
  - the game at a glance: `jq 'select(.dump) | .dump.game | {turn,phase,activeSeat,mySeat,deckName,libN,cryptN,handN}' elysium-errors.log | tail -8`
  - board size + a card: `jq 'select(.dump) | .dump.game.board | length' elysium-errors.log | tail -1` and `... .dump.game.board[0]`
  - the last 15 log lines around the incident (both ring shapes): `jq -r 'select(.kind=="report") | .ring[-15:][] | .m? // .' elysium-errors.log | tail -15`
  - poisoned saved decks (B-53 visibility): `jq -c 'select(.dump) | .dump.env.decks[]? | select(.warn==1)' elysium-errors.log`
  - connection health: `jq 'select(.dump) | .dump.env.ws' elysium-errors.log | tail -3`
  - the reporter's settings (srv-2.6.30 — rendering bugs live here): `jq 'select(.dump) | .dump.env.settings | {defaultView,anim,touchUI,localImg,localImgAuto,imgCache,hoverPreview}' elysium-errors.log | tail -3` — or the whole bag with `.dump.env.settings`
  - `dumpTrunc:1` = the client's degrade ladder dropped the dump to fit 48 kB (the ring survived); `dumpErr:1` = buildDump threw client-side — the report still arrived. Paste the whole row into a Claude session; the shape is jq-friendly by design (max nesting 3).
- **After a deploy:** the `.ver` histogram (§D) shows who is still running a stale cached client.
- **Rotation is automatic** (1 MB → `.1`, 4 MB total stop). Manual reset if ever needed:
  `rm elysium-errors.log elysium-errors.log.1` — the server recreates on the next post.
- **Restart note:** srv-2.6.25 requires a server restart to expose the route; the client half is
  cache-refresh only. **srv-2.6.43 (9 Oct 2026):** the bot purge is FOUR URLs now (+ `/elysium-twd-profile.json`, `/elysium-twd-archetypes.json` — §3b). **v2.6.71 / srv-2.6.31 (the merge):** restart the server, then purge THREE URLs on Cloudflare — the
  client AND `/elysium-bot.js` AND `/elysium-cardfx.json` (the hosted hotseat-bot loader fetches the two statics from the
  serving host with a 300 s cache; a stale bot file beside a new client is exactly the v2.6.63 loader-forensics class).
  Before purging, verify in the browser: the only-Unlock phase-button report (v2.6.70, root open) on a plain hotseat table.
  The two bot statics and START-HERE-BOTS are RELEASES of the sister project Elysium Bots (9 Sep split) — take the
  versions its elysium-bot-CHANGELOG.md names, never edit them in this project. **B-63 (srv-2.6.29) likewise:** restart for the 64 kB cap + dumpRecord, Cloudflare
  purge for the v2.6.60 client, digest v1.3 is a script swap (no unit change; it carries the 8 Aug v1.1 detail blocks too — recovered from the delivery transcript, since v1.1 was never scp:ed).
- **Maintenance window from anywhere (wave 5):** arm from any browser:
  `https://elysium.cards/admin/maintenance?key=<admin-pass>&on=1&hours=4&msg=Update%20tonight%2021:00`
  — status: same URL with just `?key=`; clear: `&off=1`. Re-open the arm URL to re-broadcast
  the reminder. Auto-expires on its own. Typical update night: arm with hours=4 → play out →
  deploy + restart (window survives) → verify → `&off=1` (or let it expire).
- **Log pull from anywhere (wave 4b):** `https://elysium.cards/client-errors.txt?key=<admin-pass>`
  in any browser (add `&dl=1` to download). Requires `--admin-pass` on the server unit. The key
  rides in the URL through Cloudflare's TLS — acceptable for the admin's own credential;
  rotation = change the flag + restart. Paste the rows straight into a Claude session.
- **What the digest says (v1.6, 23 Dec 2026):** counts only: how many records of each kind and from which versions,
  never what anybody wrote (until v1.5 it quoted messages, notes and log lines; the owner's decision). What they say, on
  the server itself: `node elysium-error-digest.js --data-dir <same> --dry-run --details` (new since the last digest; posts
  nothing, writes nothing), or the jq lines above.
- **The watchdog's last run (v1.6):** with `--watch dtagent2000/VTES-Elysium` the digest asks GitHub when the served-bytes
  watchdog (§10) last ran by its schedule, and speaks up, also on a day without records, when that is more than two days ago:
  GitHub stops the schedule of a repository that has been quiet for 60 days, and tells the channel nothing.
- **Digest update to v1.6:** copy `client/elysium-error-digest.js` over the one next to the server, add
  ` --watch dtagent2000/VTES-Elysium` to the end of `ExecStart` in `/etc/systemd/system/elysium-digest.service`, then
  `sudo systemctl daemon-reload` and `sudo systemctl start elysium-digest.service` (or a `--dry-run` by hand). The deploy does
  not touch this file: it is copied by hand, once for each version.
- **Digest install (wave 4):** put `elysium-error-digest.js` next to the server. Secrets:
  `install -d -m 700 /etc/elysium && printf 'DISCORD_WEBHOOK=%s\n' '<url>' > /etc/elysium/digest.env && chmod 600 /etc/elysium/digest.env`.
  Units (adjust the two paths to match the main unit's ExecStart/--data-dir):

  ```ini
  # /etc/systemd/system/elysium-digest.service
  [Unit]
  Description=Elysium error digest (Discord)
  [Service]
  Type=oneshot
  EnvironmentFile=/etc/elysium/digest.env
  ExecStart=/usr/bin/node /opt/elysium/elysium-error-digest.js --data-dir /opt/elysium/data --watch dtagent2000/VTES-Elysium

  # /etc/systemd/system/elysium-digest.timer
  [Unit]
  Description=Daily Elysium error digest
  [Timer]
  OnCalendar=*-*-* 08:00:00
  Persistent=true
  [Install]
  WantedBy=timers.target
  ```

  First run: `node elysium-error-digest.js --data-dir <same> --mark-only` (never replay
  history), rehearse with `--dry-run`, then `systemctl daemon-reload && systemctl enable --now
  elysium-digest.timer`. Optional storm alarm: a second service/timer pair every 15 min with
  `--min 10 --state <data>/elysium-alert-state.json` — its own state file so it never eats the
  daily digest's watermark. Optional weekly heartbeat: a third timer with `--heartbeat`.

## 10. The served-bytes watchdog (client v2.6.173, 11 Nov 2026; four answers since 23 Dec 2026)

`.github/workflows/served-check.yml` runs once a day on GitHub's machines -- outside the box. It fetches what elysium.cards hands out (the page and the four bot files), checks each one against every version that root file has had on `main`, and asks the server for its version (`client/served-check.js`). The point is the case nothing on the box would admit to: a server that has been taken over and serves something else. Its first line is one of these:

| | | |
|---|---|---|
| `CURRENT` | The site serves what `main` holds | green |
| `BEHIND for N days` | An earlier release: something was merged and not deployed, or rolled back. N counts from the day `main` replaced it, so a rollback to an old release can be red at once | green for four days, then red |
| `MIXED for N days` | Files of different releases: a purge that did not reach, one half's release alone, a bot file that is missing, or the new page beside a server that has not been restarted | the same |
| `UNKNOWN` | Bytes that no version on `main` has, or a file that the server sends the browser elsewhere for | red at once |
| `COULD NOT CHECK` | The site did not answer GitHub's runner, or one file came broken or not in time | red |

- **Behind or mixed, red:** the lines under it name the files. Copy those (§1b). A hold on purpose stays red until it ends: to allow for it, put `--grace <days>` on the command in the workflow.
- **Unknown:** first ask again with a fresh history: *Run workflow*, or `git fetch` in your own clone (one that is old or shallow does not know the release and says the same). Still unknown: was something deployed from a branch before its merge (or edited on the box)? If not, treat it as a compromise: take the service down (`sudo systemctl stop elysium`), keep the files for a look, rebuild from GitHub.
- **Could not check:** the site was down, or Cloudflare challenged the runner. Not a sign of tampering; look at `/healthz` from your own browser.
- **Run it now:** GitHub → Actions → *served check* → *Run workflow*; or from a clone, `node client/served-check.js` (exit 0 green, 1 unknown, 2 could not check, 3 behind or mixed for too long).
- **Hear of it:** set the `SERVED_CHECK_WEBHOOK` secret (§7) and a red run posts one line to that Discord channel. *Run workflow* with *Send a test line* ticked shows that it arrives. That the watchdog itself has stopped, the daily digest says (§9).
- **Deploy what is merged.** A file copied to the box from a branch before the merge reads as `UNKNOWN` until the merge.
- **What it cannot see:** a server that serves the right bytes to this check and others to a player. It is one observer, once a day.

**The page's report-only policy (srv-2.6.50).** For a week or more after this deploy the browsers report what the page's Content-Security-Policy *would* block; the client sends each report to `/client-error` as kind `csp`, and the digest counts them on a line of their own: `· policy report (report-only) ×N`. A week without that line is the signal for the next round (enforcing), once one report has been seen to arrive. What the policy still lacks, when the line is there: `jq -r 'select(.kind=="csp") | .msg' elysium-errors.log | sort | uniq -c`.

---

*Golden rules, once more: green prompt = Helsinki · verify the version before you ship (`findstr`) · never close a working session before the new path is proven · when in doubt, /healthz first, journal second, Claude third.* 🦇
