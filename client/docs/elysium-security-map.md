# Elysium security map

*For a developer who has never seen this project and has two hours. Written 23 Dec 2026, after reading both programs through, for client v2.6.200 and srv-2.6.60. It says where the lines of trust go, what crosses them and what stands there, and what is weak. What data is kept and for how long: `elysium-security-manifest.md`. What is still to be done: `elysium-security-plan.md`. Every message in full: `../ELYSIUM-PROTOCOL.md`. Three tables below are read out of the code (`node tools/security-tables.js --write` puts them here again); the rest is hand work, and wrong wherever it disagrees with the code.*

## 1. The two hours

| Minutes | What | Why |
|---|---|---|
| 20 | This page | |
| 10 | At the root of the repository: `node elysium-server.js 8123`, then `http://localhost:8123` in two windows. Create a room in one, join it in the other, add a bot | To have something to attack. Never the public site: it is one small machine, and people are playing |
| 30 | `elysium-server.js`: `wsAttach`, `handle`, `GAME_HANDLERS`, `sanitizePub`, `joinReply`, `restore` | All that a stranger can reach on the server |
| 30 | In `client/`: `node html-gate.js --list`, `--control`, and the head of that file. Then the page: `mpOnMsg`, `MP_HANDLERS`, `sanRemote`, `restoreGame` | All that a stranger can reach in somebody else's page |
| 30 | One of the places in §11 | |

Something found: tell the operator by the route in the page's About box, before anybody else. There is no bounty; there is a thank you and a quick mend.

## 2. What there is

Two files, no dependency in either: the page (`elysium-vtes-bord.html`, 2.5 MB of plain JavaScript in one script) and the server (`elysium-server.js`, Node's own modules only). Nothing is installed, nothing is fetched at build time. No accounts, no cookies, no database.

```
  KRCG (card texts, card pictures)          files a player opens (a saved game, settings, a deck)
        | https, straight to the browser          |
        v                                         v
  +-------------------- a player's browser -------------------+
  |  the page; the bots, if this player added them            |
  |  local storage: settings, decks, copies of the own table  |
  +-----------------------------------------------------------+
        | one WebSocket, JSON messages; HTTP for the page itself and for error reports
        v
  [ Cloudflare: ends the TLS ]  -- a tunnel that the server dials out through; no open port
        |
        v
  +-------------------- one small machine --------------------+
  |  elysium-server.js: rooms, seats, hidden piles, passwords |
  |  two JSON files, a journal, one error log on the disk     |
  +-----------------------------------------------------------+
```

A player can also run the server at home and leave out Cloudflare, or open the page as a file and join any server with it.

**What the server knows.** It shuffles and deals: every library and crypt lies there in order, by name. It never learns the rules of the game. The hand is dealt by it and then lives in the page; the server keeps a sealed copy (§8). A player's board is what their page says it is.

## 3. Where the lines go

1. **A page to the server.** Everything a page says is a claim. Who speaks is never read from a message: the seat is the one the connection holds. A stranger's page and a real one look the same.
2. **The server to a page.** A page that came from elysium.cards has its code from that server, so there is no line: the server is trusted wholly. A page opened as a **file** has its code from GitHub and joins any server, and then what the server says is data like any other. It could still lie about the game. Until v2.6.200 it could also bring a script in, through 33 fields that were expected to hold numbers.
3. **Another player to a page.** Comes through the server, which cleans it; the page trusts that cleaning for nothing and escapes for itself. Either one alone should hold.
4. **A file to a page.** A saved game, a settings file, a deck: somebody else may have written it.
5. **KRCG to a page.** Card names, texts and pictures. Treated as foreign text; nothing of it is run.
6. **A bot to a page.** The bot's code comes from the same server as the page and runs inside the page of whoever added it, so it is trusted as the page is. What it *says* takes the way of another player's lines.
7. **The disk to the server.** The server reads back what it wrote. Names, boards, settings and times go through the same cleaning as if they came from a stranger; the cards of a pile, the ledger's lines, the open counters and what is kept for a seat are taken as they stand. Whoever can write those files runs the server.

## 4. Who can do what

| Who | How they show it | What they can do beyond the one above |
|---|---|---|
| Anyone who reaches the address | nothing (or the server's own password, if the operator set one) | See the list of rooms with the players' names (the protocol lets a page leave its player's out, `anon`; ours has no such choice today), create a room, send an error report, guess at a room's password within the limits of §7 |
| A watcher | the room's password | See what the table sees: boards, log, chat. Chat, where the room allows it |
| A player | the room's password and a name; from then on the seat's token (96 random bits, kept in that browser tab) | Act for their own seat. Draw their cards. Write lines in the log. See nobody else's hand or piles |
| The host (whoever created the room; the role moves on when they leave, and since srv-2.7.5 it is lent to another player when they have had no connection for five minutes) | their seat's token | Start, close, save and load the match; remove, mute, move players; set a pool, oust, pass a turn. Sees no hidden card. Can give an *empty* seat to somebody, and the hand goes with it |
| A referee | the room's referee password | The host's powers, from a watcher's chair; but not to load a match, which only one of its players can |
| The operator with the admin password | that password | The host's powers in a room they sit in, room creation without limits, the error log, the maintenance window |
| Whoever runs the server | the machine | Everything on it: §8 says what that is worth |
| Whoever added a bot | their own browser | That bot's cards |
| Cloudflare | the TLS ends there | Can read all traffic of the public site, passwords included |

## 5. Every way in

**Into the server**

| Way in | What stands there |
|---|---|
| The WebSocket | `wsAttach`: the frame rules of RFC 6455, at most 64 frames and 256 KB a message. Bytes that are no UTF-8 are read as the replacement character, and the line stays open. Frames that are not masked are still accepted (plan, item 5). Then `JSON.parse`; `t` must be a string and one of the table's own names |
| `hello`, `create`, `join` | Passwords by hash in constant time, with limits (§7, §8); names through `cleanName`; every option of a new room is one of a fixed set or a number within bounds |
| The verbs of a seat | §6 |
| `back`, `ping` | What a page says when its line is there again (`backFor`): which copy of its seat it has, and what it had asked for without an answer, at most 200 requests. Each of them goes the way of any other, is taken once whoever brings it, and counts against the limit. What it is told is what was kept for that seat and what has happened in the game since its copy. What was said or shown to everybody (the chat, a hand that was revealed) it is told only if whoever sits there was at the table then (`wasThere`), whatever the page says that it has heard |
| `Origin` of the upgrade | An allowlist (`--origin`), against other people's pages that open sockets with their visitors' browsers. A program sends none and is let in |
| `CF-Connecting-IP`, `X-Forwarded-For` | Believed only with `--trust-proxy`, and only from loopback. Without the flag everybody behind a tunnel has one address, and the limits by address mean little |
| `Host` | Goes into the page policy's header after a check of its form |
| `POST /client-error` | 64 KB, ten in ten minutes; every field by name, cut to length, numbers made numbers (`errRecord`, `dumpRecord`). Written to a log that nothing draws as HTML |
| `GET /images/…`, the bot's four files, the page | A picture's name is letters, digits and dashes with one of four endings; the other files are a fixed list. Nothing else of the disk can be named |
| `GET /client-errors.txt`, `/admin/maintenance` | The admin password, in the address; a wrong one is answered like a page that is not there, to the letter |
| Its own files, at the start | `roomUnsnap`, `saveUnsnap`: every name and board through the cleaning again, also what the journal has changed (`journalRead`) |

**Into a page**

| Way in | What stands there |
|---|---|
| A message of the server | Every value is escaped or made a number where it is put on the page (§6) |
| A line of the log from another player | `sanRemote`: `<b>`, `<i>` and the link that names a card, in exactly one form; everything else of a tag goes |
| A saved game | `restoreGame`: ids, zones and links are checked against each other; the log's lines through `logClean` |
| A settings file, the browser's own storage | Field by field: a known name with a value of the right kind, or it is passed over |
| A deck (typed, pasted, a file) | Lines of text to names and numbers; a name is escaped wherever it is shown |
| KRCG's card data | Kept as text, escaped where it is shown. Pictures are shown as pictures only |
| The address (`?server=&room=&name=&mode=`) | Fills in a form. It never joins by itself, and there is no place for a password |
| A bot in this page | The same handlers as a message of the server |

There is no `postMessage`, no frame and no window that another page can talk to.

## 6. The verbs, and what becomes of a peer's words

The server's rule for a text is: cut it to a length, take out what could end a tag or an attribute, and send it on as text. It is a second wall. **name**: 24 characters without `< > "`. **card text**: 64 characters without `< > =` (a few cards have quotes in their name). **id**: 32 letters, digits, `-` and `_`. **log HTML**: the three tags of `sanRemote`. **board**, **deck**, **card**: a new object built field by field from what the old one had. An answer `err` to the sender is always possible and left out; `joined` stands for the whole answer to a join, with everything that lies on the table. *Any seat* means a seat of this room, and only for itself. What goes to a seat whose line is down is kept for that seat and told when it is back, to nobody who takes the seat over but its cards, its pool and the Edge. *The sender's next page*: a page that died before its board had come here is told what it had done.

<!-- table: verbs -->
| Verb | Who | What comes in is cut down to | What goes out | Worth knowing |
|---|---|---|---|---|
| `again` | host or referee, after the start | yes or no | `joined` → each seat, `joined` → the watchers, `sys` → all, `roster` → all, `roomList` → who looks for a table | a game that is not over ends only with `end: true`; a new salt, so that no hand and no board of the old game counts in the new one |
| `board` | any seat | board, yes or no | `edgeTake` → sender, `ledgerLive` → the others, `board` → the others | the board is the page’s own word (weakness 1) |
| `botcfg` | any seat | tempo | `botcfg` → all | not a bot |
| `bounty` | any seat | number, yes or no | `gone` → the sender’s next page, `sys` → all, `bounty` → one seat, `roster` → all, `tally` → all, `turn` → all |  |
| `browse` | any seat | fixed choice | `pileList` → sender, `sys` → all |  |
| `chat` | any seat | text, at most 300 characters, as it is: the page escapes it | `chat` → all | not when muted, not when the room’s chat is off; a watcher too |
| `closeRoom` | host or referee | — | `closed` → all, `roomList` → who looks for a table |  |
| `ctrl` | any seat | number, id | `ctrl` → one seat | routed; the holder’s page obeys only the player whose card it is |
| `decide` | any seat | — | `decide` → all |  |
| `deck` | any seat, not under a tournament lock | deck, card text | `dealt` → sender, `deckok` → sender, `lobby` → all, `sys` → all, `roster` → all, `tally` → all, `turn` → all |  |
| `delSave` | host or referee | — | `saveList` → sender | a save of this room’s name and password |
| `demote` | host or referee | name | `roomList` → who looks for a table, `board` → the others, `demoted` → one seat, `tally` → all, `turn` → all, `sys` → all, `roster` → all, `lobby` → all | as `kick` |
| `draw` | any seat | — | `drew` → sender | one card a message, at any time; nobody else is told (weakness 1) |
| `drawCrypt` | any seat | — | `drew` → sender | as `draw` |
| `edgePass` | any seat, after the start | number, place | `edgePass` → one seat, `gone` → the sender’s next page, `board` → the others |  |
| `edgeTake` | any seat, after the start | yes or no | `edgeTake` → the others, `edgeTake` → sender, `board` → the others |  |
| `fx` | any seat, after the start | fixed choice, card, yes or no, card text, number, name | `fx` → the others |  |
| `give` | any seat | number, id, card text, name | `given` → one seat, `gave` → sender |  |
| `handEscrow` | any seat | a sealed text, at most 200,000 characters | — | given back to this seat alone, or to whoever takes it over |
| `hostOust` | host or referee | number | `sys` → all, `bounty` → one seat, `forceOust` → one seat, `roster` → all, `tally` → all, `turn` → all |  |
| `hostPass` | host or referee, after the start | number | `tally` → all, `turn` → all, `sys` → all |  |
| `hostSetClock` | host or referee, after the start | yes or no, number | `clock` → all, `sys` → all, `timeup` → all |  |
| `hostSetPool` | host or referee | number | `forceSetPool` → one seat, `sys` → all |  |
| `hostUnoust` | host or referee | number | `sys` → all, `board` → the others, `roster` → all, `tally` → all, `turn` → all |  |
| `kick` | host or referee | name, number | `err kicked` → one seat, `roomList` → who looks for a table, `board` → the others, `tally` → all, `turn` → all, `sys` → all, `roster` → all, `lobby` → all | not oneself; not a seat that is reconnecting |
| `leave` | any seat | — | `roomList` → who looks for a table, `sys` → the others, `roster` → the others, `lobby` → the others, `board` → the others, `tally` → the others, `turn` → the others, `closed` → the others | a watcher too |
| `ledgerGet` | any seat | — | `ledger` → sender |  |
| `listSaves` | host or referee | — | `saveList` → sender |  |
| `loadMatch` | host or referee, before the start | policy | `err` → one seat, `took` → sender, `helperPolicy` → sender, `board` → sender, `joined` → one seat, `joined` → the watchers, `sys` → all, `roster` → all, `roomList` → who looks for a table | a save of this room’s name and password, by one who played in it under the same name (which a referee never has) |
| `log` | any seat | what is played, key by key (PROTOCOL 12.3), log HTML | `log` → the others | free text under the sender’s name; a mute does not cover it (weakness 7) |
| `logTo` | any seat, after the start | number, log HTML | `logTo` → one seat | as `log`, to one seat |
| `mute` | host or referee | name, yes or no | `muted` → one seat, `sys` → all, `roster` → all, `lobby` → all |  |
| `openHand` | any seat, after the start | card text, fixed choice | `openHandRevoke` → the others, `openHandGrant` → the others, `openHandRevoke` → one seat, `openHandGrant` → one seat |  |
| `pass` | any seat, after the start | — | `tally` → all, `turn` → all | only the seat that has the turn |
| `pileBulk` | any seat | id, card text | `gone` → the sender’s next page, `pileN` → sender | as `pileReturn` |
| `pileReturn` | any seat | card text, id, fixed choice | `gone` → the sender’s next page, `pileN` → sender | any card name: the server does not know which cards are the deck’s (weakness 1) |
| `pileTake` | any seat | fixed choice, card text | `drew` → sender, `sys` → all |  |
| `pileTop` | any seat | fixed choice, number | `drew` → sender | as `draw` |
| `promote` | host or referee | name, number | `took` → one watcher, `sys` → all, `roster` → all, `tally` → all, `turn` → all, `joined` → one watcher, `lobby` → all |  |
| `recall` | any seat | number, id, fixed choice | `recall` → one seat | routed; the holder’s page gives a card back only to the player whose it is |
| `recalled` | any seat | number, id, fixed choice, card text, yes or no | `gone` → the sender’s next page, `recalled` → one seat | routed |
| `redeal` | any seat, after the start | — | `dealt` → sender, `sys` → all | under the tournament lock only when nothing was laid or sealed from this seat in this game and its cards went out on another line; the table is told (weakness 1: that nothing was laid is the page’s own word) |
| `reveal` | any seat | fixed choice, number | `revealed` → sender, `sys` → all |  |
| `revealHand` | any seat, after the start | card text, log HTML, fixed choice, number, name | `revealHand` → the others, `revealHand` → one seat, `log` → the others |  |
| `roll` | any seat | number | `roll` → all |  |
| `saveMatch` | host or referee, after the start | card text, yes or no | `matchSaved` → sender, `sys` → all | a room with a password |
| `say` | any seat | number, what is played, key by key (PROTOCOL 12.3) | `say` → all |  |
| `seat` | any seat, before the start | number | `lobby` → all |  |
| `setHelperPolicy` | host or referee | policy | `helperPolicy` → all, `sys` → all |  |
| `shufPile` | any seat | fixed choice | `pileN` → sender |  |
| `start` | host or referee, before the start | — | `roomList` → who looks for a table, `started` → all, `tally` → all, `turn` → all, `sys` → all, `dealt` → each seat, `roster` → all |  |
| `tally` | any seat, after the start | fixed choice, number, id, card text, counters | `sys` → all, `tally` → sender, `tally` → all |  |
| `tool` | any seat | fixed choice | `tool` → all, `tally` → all, `turn` → all, `sys` → all, `roster` → all |  |
| `unoust` | any seat, not under a tournament lock | — | `sys` → all, `board` → the others, `roster` → all, `tally` → all, `turn` → all |  |
| `vp` | any seat, not under a tournament lock | number | `ledgerLive` → the others, `sys` → all, `roster` → all |  |
<!-- end -->

**In the page** a string becomes HTML in the places below; everything else goes in as text (`textContent`, `title`).

<!-- table: sinks -->
| What a string becomes | Places |
|---|---|
| `innerHTML` | 190 |
| an address (`src`, `href`, `location`, `window.open`) | 60 |
| a style (`cssText`, `background`) | 15 |
| `document.write` (the help in a tab of its own) | 1 |
| `insertAdjacentHTML` | 1 |
| functions that put an argument of theirs there | 41 |
| excused, each with its reason | 19 |
<!-- end -->

The rule there: a constant, a number, or something that went through an escaper. `escapeHtml` and `esc` turn `& < > " '` into entities, fit for text and for an attribute in quotes. `sanRemote` and `logClean` let three tags through, fit for text alone. `html-gate.js` reads the page's script and follows every value back until it is one of those, in CI, and fails otherwise; what it does not see is written at its head. The rulebook is the only page of somebody else that the script opens itself; it gets no hold on ours (`noopener`), and the gate asks for the word. The tests with *XSS* and *v2.6.200* in their names go through the page itself.

**Hidden cards.** One rule: a card's name goes only to the seat that may see it. `sanitizePub` drops the names of face-down cards from every board; the hidden piles are never in a message but to their owner; a search lists a pile sorted, so that its order stays unknown. `test-fuzz-verbs.js` plays random tables where every card has a name of its own, and fails when one turns up where it may not. It plants such a leak in its control run. The same judge has a list of its own of who may do what, and knows in whose name each thing may be told: a check that falls out of the server is missed there.

## 7. Limits

<!-- table: limits -->
| What | At most | Constant |
|---|---|---|
| connections, all together | 400 | `MAX_CONN_TOTAL` |
| connections of one address (loopback excepted) | 16 | `MAX_CONN_PER_IP` |
| connections of one address that a trusted proxy names (elysium.cards) | 100 | `MAX_CONN_PROXIED` |
| of all connections, the last ones, for addresses that hold fewer than eight | 80 | `CONN_KEPT` |
| one message | 262,144 bytes | `MAX_MSG` |
| frames of one message | 64 | `MAX_FRAGS` |
| messages of one connection in ten seconds; the next one closes it | 80 | `RATE_N` |
| rooms | 50 | `MAX_ROOMS` |
| rooms created from one address in an hour | 4 | `CREATE_MAX` |
| seats of a room | 6 | `MAX_PLAYERS` |
| watchers of a room | 10 | `MAX_WATCHERS` |
| wrong room passwords in ten minutes, of one address (behind a proxy without --trust-proxy: of one room) | 5 | `FAIL_MAX` |
| cards of a pile | 250 | `MAX_PILE` |
| cards on a board | 400 | `MAX_PUB_CARDS` |
| characters of a card’s name | 64 | `MAX_NAME` |
| rows of a room’s ledger | 800 | `LEDGER_CAP` |
| lines and other public words of a room that are kept for whoever is away | 400 | `SAID_MAX` |
| words to one seat that are kept until its copy has them (what belongs to it, cards above all: eight times as many) | 150 | `KEPT_MAX` |
| requests that a page may ask again when its line is back; five cost as much as one message | 200 | `BACK_MAX` |
| saved matches | 50 | `MAX_SAVES` |
| saved matches of a room name and password | 3 | `SAVES_PER_GROUP` |
| reports, and wrong admin keys, of one address in ten minutes | 10 | `ERR_MAX` |
| one report | 65,536 bytes | `ERR_BODY_MAX` |
| the error log, both files | 4,194,304 bytes | `ERR_TOTAL_MAX` |
<!-- end -->

*One address* is the player's own only with `--trust-proxy`; an IPv6 line counts as one, whichever of its addresses it uses. A slow password hash (§8) is made one at a time with a pause after each, whoever asks; what waits stands in one line for the whole server, first come, first served. A reader that is too slow is cut off at 2 MB of waiting data. A room ends an hour after its last player's line went down, ten minutes if bots sit in it; a bot that runs as a program of its own keeps its line, and the room with it. When every place is taken, a new room gets the place of the one that has been deserted longest: no line to it for two minutes, and no game in it. The last eighty connections are kept for addresses that hold fewer than eight.

## 8. The crypto, and what it is worth

| What | How | Worth |
|---|---|---|
| The way to the server | TLS at Cloudflare. A server at home may have none, and the page says so before a password is typed | As good as Cloudflare's word. On plain HTTP, nothing |
| Passwords at rest | scrypt (N 2^14, r 8, p 1) of the SHA-256, one salt for the whole server, so that equal words have equal hashes: saves are grouped by them | Slows down whoever has stolen the file, about 40 ms a guess. A word out of a dictionary still falls, and equal hashes show which rooms share one |
| Guesses over the network | Five wrong ones in ten minutes; the right word of a room is kept in memory as a fast hash, so a wrong guess there costs nothing | Good against one attacker. Against thousands of addresses the word has to be good |
| A seat's token | 12 bytes of `crypto.randomBytes` | Good. Whoever has it has the seat, hand and all; it is in the tab's session storage, so a script in the page would have it |
| The hand's seal | PBKDF2-HMAC-SHA-256, 20,000 rounds over the room's password, then SHA-256 in counter mode with an HMAC over all of it: written here, because the browser's own crypto does not exist on plain HTTP. Tested against published vectors; **read by nobody outside** | Hides a hand from the other players and from the server's files read alone. Not from the server: it deals the cards and reads the password at every join. Not from whoever has the snapshot: what is missing from the deck is the hand |
| Shuffles and dice | `crypto.randomBytes`, without bias | Fair if the server is honest. A player cannot check it (plan, item 7) |
| The page itself | SHA-256 sums in the repository; every day a job outside the machine compares what the site hands out with what is committed | Shows a changed page within a day. It does not stop one |
| The page policy (CSP) | A hash of every script, **report-only** so far (plan, item 1) | Today it blocks nothing. An injected script would run |

## 9. What lies on the server's disk

| File | Holds | Until |
|---|---|---|
| `elysium-rooms.json` | Every room as it stands: names, hashes, tokens, decks, the hidden piles **in order and in plain text**, boards with the face-down cards named, sealed hands, the last lines, and what is kept for each seat (a card that was just drawn, a hand that was shown to it) | Written moments after each change; a room goes from it when it closes |
| `elysium-journal-<n>.jsonl` | What has changed since that file was written, one line a request, of the same kind. Written before anybody is told | The next `elysium-rooms.json`, a moment later |
| `elysium-saves.json` | The same of every saved match, without tokens | 90 days after the last save or load |
| `elysium-errors.log`, `.1` | Crash and problem reports, the server's own errors | 60 days, or 4 MB |
| `maintenance.json` | The maintenance window, while there is one | It ends |

All in one directory, the only one the service may write to; the code belongs to another user. Whoever reads the first two can play every seat of every room. A backup of it is as secret as the file.

## 10. Known weaknesses

1. **The rules are not enforced, and a page's own cards are its own word.** That is by design (the table is the referee), but know how far it goes: a changed page can draw as many cards as it likes without a word to the table, put a card into its library that its deck never had, and write any pool and any pile count on its board. What the server does write by itself is the ledger of every public change, and a line for every search.
2. **An empty seat is protected by the room's password alone.** Whoever knows it and a player's name takes the seat while the player is away, hand included; and a host can give an empty seat to a friend, who then reads the hand. The table is told both times. Two people who use one name and the same password are one person to the server: whoever comes in like that is told, since srv-2.7.3, also what was said to that player alone, and shown to everybody, while their line was down. A friend whom the host puts into the seat is not: they hear what has happened in the game, and of what was said and shown only what they were there for.
3. **Whoever runs the server can know every card.** Sealed hands do not change that.
4. **The page policy does not block yet.** Until it does, one missed escape is a script in every tab at the table. There has been one (v2.6.162), and v2.6.200's gate found 33 more fields that a dishonest *server* could have used, and three in a saved game.
5. **The gate is no proof.** It has found every slip planted in it and is blind to two shapes we know of; the server's own few lines of HTML and the bot's file are not looked at.
6. **Limits by address are cheap to go round** for whoever has many addresses. Empty rooms give way to whoever opens a table and the last connections are kept for those who hold few, but such a person can still fill the rooms or the lines for a while, and make somebody wait whose room a restart has just brought back. What stops that stands in front of the server and not in it.
7. **A mute covers the chat only.** A muted player's page still writes lines in the log and quick phrases, and a changed page can write anything there.
8. **The hand's seal is home-made,** and 20,000 rounds are few by today's measure.
9. **Two secrets travel in places they should not:** the admin password in an address (it is in Cloudflare's hands, and in the browser's history), and `--server-pass`/`--admin-pass` on the command line, where every user of the same machine can read them.
10. **A shared computer.** The page keeps copies of its table and its log in the browser, for anybody who opens it there next.
11. **One person** runs, writes and watches all this. Nobody outside has reviewed it. That is what this page is for.

## 11. What is tried already, and where to begin

| Command, in `client/` | What it shows |
|---|---|
| `node test-fuzz-verbs.js` | 160 random tables, every verb with values it does not expect; after every message: the process lives, no hidden name anywhere it may not be, what is on the disk comes back the same. `--secs 3600 --seed 7` for an hour of others, `--control` for its own test |
| `node html-gate.js`, `--control` | §6 |
| `node test-server-dispatch.js`, `test-error-endpoint.js`, `test-loopback.js` | The handlers one by one; the HTTP side on a real server; real pages on a real server through lost lines, reloads and takeovers |

Not tried, or not well, and so the best places to begin:

- **A hidden card by a side way.** Not a name in a message, which the fuzz looks for, but a length, an order, a time, an error text.
- **Two things at once.** A seat that is taken over, removed and rejoined within the same second; a match loaded while somebody comes back.
- **Memory.** 50 rooms, 400 lines, everything at its largest. What does the snapshot cost then, and how long does the server stand still while it is written?
- **A slip that the gate misses.** Write one in a copy of the page and run it.
- **A hostile server** for a page opened as a file: what can it still make that page do?
