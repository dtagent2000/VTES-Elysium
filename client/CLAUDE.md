# CLAUDE.md — Elysium Development Harness

> **23 December 2026 (WHAT LIES IN PLAY — client v2.7.1 / server v2.7.1 / rules engine 1.4.0 / bot v0.7.2 beside the suite; no new verb; `born` on a card of a `pub` and of a `give`; `elysium-cards.json` and `.js` among the files a server hands out; purge the client and restart the server, the server first):** BOARD W21, W22, W23, and our half of W40. **The card file** (made by the bot half: `planning/SPEC-A-cards.md`, section 4) says line by line what a card does while it lies there. Section 16 of the rules file, `RULES.inplay`, reads it and nothing else does: which lines a card has now (`standing`), what may be used (`uses`: yes, no with the reason, or a question), what is still to be chosen (`needs`), what a use does (`doUse`: plain operations, numbers, and the sentences that stay the player's), what is due (`befalls`: in a phase, now, or as somebody comes, goes or is ousted), what holds (`carries`, `seatHas`), what a card becomes (`becomes`), what a play does beyond its numbers (`beyond`). An entry counts only where its hash is that of the text; else the lines come out of the text (`inPlay`, section 14). **A word of the format that this reader does not know is a question** (`strange`, the tables `KNOWN` to `MINDS`): the line is offered with the card's own sentence and never done, so a later file cannot make the page do half a thing. **`plays()` is for the generator of the card file alone** and not in the page: `embed-rules.js` leaves out what stands between `@@GENERATOR-BEGIN@@` and `@@GENERATOR-END@@`. **The page:** section *USING A CARD IN PLAY* (`use*`): the mark and the menu (`useItems`, `useItemsBy`), the Stage's buttons (`useBtns`, by the question that stands on it), the questions (`useGo`, one small sheet), the use as one step back, one line and one event (`useDo`), an action that a card gives (`useAct`), the reminders of a phase (`useRem`, `useDue`), what happens by itself outside a phase, under the Stage with one press (`useWatch` sees who has come, gone or been ousted, `useByNow`, `useByRows`; a use that comes with it too, `useAtLast`; what falls on a bot is the bot's own to do), what a bot's line asks of me (`useHeard`), what a play leaves to be done (`useLeft`), a card that becomes a minion (`useBear`, `c.born`). The numbers that hold come from the file card by card where it knows them all (`useKnown`), else from the texts as before. **Nothing is forbidden**: what the page would refuse can be pressed anyway, and everything can be done by hand. **Measured** (`playtest/inplay-pool.js`, a new tool: every card on the table in every moment): 285,306 offers, and nothing threw. Of the 498 cards of the 18 V5 decks 231 do something in play: 205 uses (one for each level) on 154 cards, of which 183 are had with no question, 13 ask the player and 9 never came up on the tool's table; 63 lines happen by themselves, 46 of them done with one press, 1 after a question, 10 said and left to the hands, 6 without a moment there. The whole library (the card file of 23 December, 12:12, every card read once): 2,546 of 4,212 cards; 1,932 uses on 1,514 cards, 1,566 / 207 / 159; 722 lines by themselves, 354 / 48 / 145 / 175. 28 of its 4,517 lines in play hold a word this reader does not know. **At the table** (headless Chrome, the real server, two bots): 23 cards of the V5 decks by hand, of every kind, from KRCG News Radio and Creeping Sabotage to The Embrace, Priority Contract, Smiling Jack and Fame, and a random player with six decks, on both boards, 160 to 170 seconds each: no page error. What a player would have stumbled on is mended and has its test. **Gates:** @@GATES@@. **Known gaps:** BOARD W24, W55. How to work on it: SKILLS, *Let a card in play do something*. What bit: learnings, 23 Dec.

> **23 December 2026 (THE PLAY EVENT — client v2.7.0 / server v2.7.0 / rules engine 1.2.0 / bot v0.7.2 beside the suite; no new verb; `play` on `log`, `say`, `create`, `join`, `joined` and in the roster, `as` on a card, `core` in `joined`; purge the client and restart the server, the server first):** W27 of the shared plan and what hung on it (W19, W26, W36 to W39). **One relay:** `elysium-core.js` (pure; `embed-core.js` writes it into the client *and* the server, never edit a copy) answers `log`, `say`, `chat` and `logTo` for `relayCore` and for the hotseat's bridge; `test-core.js` holds it to `core-fixtures.json`. **The event:** every play a person makes writes facts with ids beside its line (section *1b. THE PLAY EVENT* of the page, `ev*`: `evPlay`, `evAct`, `evSay`, `evStep`, `evEnd` …; wire: PROTOCOL §12.3; why: `planning/SPEC-C-play.md`, section 11 for what building it changed). It is made of what was pressed and what the engine knows, never read back out of a sentence; nothing hidden is in it; a card by hand, face down or without its helper has none, and **the line keeps its words**. The Stage reads events too, before the line (`evFits`, `evFacts`, `evAfter`), and says which step it reads (`PLAY_READS`). **On the Stage:** a term is counted by the blocker's side where that seat reads it, else weighed when the blocker has a name; an action that has nothing left to act on is closed, a person's own too; a queued combat, a strike that cannot be dodged, an attempt given up; a title contested with a bot; a rescue's blood. **Bot v0.7.2 plays on unchanged** (their hotseat gate 12/0 with this client). How to read it: `docs/handoffs/REPLY-to-bot-2026-12-23-play-event.md`.

> **23 December 2026, after the releases (THE WATCHDOG SAYS HOW FAR — tools, workflows and the runbook; no version, nothing to deploy):** #125's T1 and T6 (BOARD W14, W16, W17). **`served-check.js` v2** gives one of four answers: CURRENT, BEHIND for N days, MIXED for N days, UNKNOWN (or COULD NOT CHECK), read from `main`'s first parents, and asks `/healthz` for the server's version; behind and mixed are green for four days (`--grace`), so a red run means that something stands still. A file that is redirected is unknown, one that is missing is lacking, and every request has 45 seconds: a site that hangs is told as well. Its first version said OK to any bytes that had ever been released: on 22 December the site was 25 days behind and the run was green. **The check `client-gates`** reports on every pull request, so that it can be required: the first job looks at the paths (what is not the bot half's or shared is ours), the last one is green when the gates that were due are. An independent reviewer took the draft: the watchdog could say CURRENT with a bot file redirected or missing, a site that hangs would have silenced it, and a new path was nobody's to check. **Runbook §1b** says how files reach the box: by hand, from a clone of `main`. Nothing in the repository deploys, though our notes said so since 15 November. **Runbook §8** is the owner's list for one sitting (W18). How to work on them: SKILLS, *the served-bytes watchdog* and *the gates in CI*. **After the merge** the watchdog's first run is red as long as the site is behind: that is what it is for.

> **23 December 2026, last (WHAT THE PAGE SAYS IS SO — client v2.6.198 / server v2.6.58 / bot v0.7.2 beside the suite; no new verb or field; purge the client and restart the server; the digest v1.6 is copied to the box by hand):** #124's findings S1 to S3 (BOARD W9 to W11, W13), on the recommendations for Q6 and Q7. **A report that goes by itself names nobody:** `errNote(m)` keeps every name the page meets (seats, watchers, rooms, saved matches, also of those who have left), `errNameList()` puts the longest first and says what stands instead, `errMask(s)` replaces them in one pass where they stand as words of their own and ends an address at `?` or `#`, and `errLines(n)` cuts a line only after the names are out. A report that a *player* sends keeps the names, and its question says so and who gets it (`errHost()`: the server the page came from, whatever table it plays at). **About** says what is stored, where and for how long; what is true of the official server shows only on a page from it (`aboutOpen`). `docs/elysium-security-manifest.md` §2 and §3 are the long text: change the two together. **The error log** keeps a record for 60 days at most (`errSweep`: at the start and once a day). **The digest v1.6** posts counts and nothing anybody wrote; `--dry-run --details` prints the rest on the server itself; `--watch ACCOUNT/REPOSITORY` speaks up when the site's watchdog has not run for two days (#125). **Bots:** the lobby marks them for everybody, and where they are added it says that whoever adds one can look at its cards. **An independent reviewer** held the draft against its own sentences and found it wanting: a report that came while the page was being built was lost without a word (`localTable` was read before its line; it stands beside `net` now), three ways a name still went out (a resumed seat, the seating tool, a saved match's name on a guest's page), and the files on the server do give a hand away to whoever runs it (the deck as it was loaded, less what is left and what lies on the board): About, the manifest and the help page say so now. What bit: learnings, 23 Dec, last. **Gates:** client 746/0 (v2.6.197 against the new suite 732/14), `test-loopback.js` 87/0, dispatch 130/0, protocol 6/0, rules 181/0, canary 510/0, endpoint 64/0 (srv-2.6.57 with the digest before this one against it 44/20), served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical. Single lines broken one at a time: 74, of which 72 are caught and two change nothing. In Chrome: About and the setting, wide and on a phone's width. **Known gaps:** W12 waits for the owner's look in the server's log. A name the page has never met (from the list of rooms alone, say) would go out if an error quoted it; no such place was found. The bots' console still names their hands (theirs, on their BOARD). **Not run:** Firefox, Safari, a phone; the digest against the real channel and the real GitHub; the first sweep on the box's own log.

> **23 December 2026, later (THE SEAT COMES BACK — client v2.6.197 / server v2.6.57 / bot v0.7.2 beside the suite; no new verb, ten new fields, three new codes of `err`; purge the client and restart the server):** The rest of #123 (BOARD W2–W8, W15, W20, W41), on the owner's five decisions of 22 December. **A seat comes back at once:** `joined` calls `seatBack` in the same step, without a question, and nothing is sent for a seat that has not been taken; the newer of the browser's copy and the server's counts (`seatNewer`: the same match, no later line of the seat, piles that fit, then age, each side by its own clock). `restoreSeat` puts the server's board and opened hand in the shape of a save, so `restoreGame` reads both, and every card, on a Structured board too, lies where it lay. **The hand** goes in the same step as its board; its key (never the password) stays in the tab's session, and a page without it asks for the room's password until it is right (`handAsk`). **The autosave** belongs to the table on the felt (`tableKey`, `feltTake`, `feltGone`): a lobby, an online table and a hotseat leave the solo game alone, and a hotseat is not saved and says so. **Server:** a named save is a copy and names the seats it caught in mid-move; a loaded match keeps everybody in the room, seated by name or watching; a stale token is no wrong password; a connection holds one place; a watcher whose line closes is off the list; two Methuselahs ousted by one event (`oustedTogether`; at one screen `hotOustPred`); the page answers with a query. **Questions** wait for each other (`uiDialog`); **a burst** of the wheel ends where an Undo, a hand-off or another table begins (`logSettle`). From the reviews of v2.6.196: a card's number names it only together with its seat (`clogAt`, `clogFind`, the Played tab), a watcher rejoins, a card is given once. **From three reviewers of the draft, two rounds:** a tab whose seat is taken up by another one lets go and asks (`seatMoved`, `err.code: 'moved'`, `saveMine`: they had thrown each other out for ever); whom the host removes stays away (`kicked`); a deck loaded in the middle of a match clears nothing before the server has taken it; a lobby that nobody is in is closed; the word the server has checked seals the hand (`net.passOk`); a rejoin says `v` too, or the page is taken for an old one at the next load; who gives up with pool left goes by nobody else's event (`bounty.pool`, `outAlone`); an autosave of an older page is known by its cards (`seatSame`); a save names whose hand it lacks (`matchSaved.noHand`); a bot process of another start is refused a seat in a running game; every line of a seat has a number that only grows, and a copy from an earlier one than the server's is out of date (`joined.line`, `myPubLine`: a hung line that was noticed late, or a second device, brought the old table back), and a hand that does not open here is taken from the copy that was made beside it (`sealEnd`, `net.seal`: a page that cannot open the hand sends boards all the same, and the line of the hand's own copy looked out of date); two copies are of one moment only if the hands are the same as well (`handSame`); two copies can lie in one browser, the felt's and a younger one that another tab of it has written (`seatBack`); in a room without a password the hand is what this browser last knew of it (`seatHand`); a page is saved as it goes out of sight; a word nobody has checked is tried on the server's sealed hand first (`keyOpens`); a combat under way is known again by the shared counters (`stgFightAgain`; the rest of the Stage is W43), which the server keeps over a restart (`tally` in the snapshot); a seat that was taken up elsewhere is told apart from a table that is gone (`err.code: 'seatGone'`), and the page keeps its copy; a hand card that goes back into the library is not named (`returnToPile`, `dropCard`); a question goes with its table and one press answers one (`dlgCheck`, `_dlgNew`); the lobby has a button for *Saved matches*; Resume asks which, when a seat and a solo game are both saved. How to test it: SKILLS "Test what happens between the pages and the server", items 6 and 7; how it is built: the context doc; what bit: learnings, 23 Dec, later. **Gates:** client 733/0 (v2.6.196 against the new suite 698/35), `test-loopback.js` 86/0 (v2.6.196 with srv-2.6.56 against it 12/74), dispatch 130/0 (srv-2.6.56 against it 105/25), protocol 6/0, rules 181/0, canary 510/0, endpoint 42/0, served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical. Single lines of what was mended, broken one at a time: 100, of which 97 are caught and three change nothing, being guarded twice. Four independent reviewers: one read the code and set random games on it (online, at one screen, one seat in several tabs, and 1,300 tables' victory points against the rulebook), one played it in Chrome, one mixed old and new pages, servers and bots (eleven mixtures in seventeen scenes), and the last one took the mends alone, version after version, with random games of its own (one seat on two devices and in several tabs, a key that comes and goes): some 280 on the last versions, without a lost, doubled or stale table. **Known gaps:** W42 to W47 on the BOARD. A card that is drawn within about half a second before a page is killed (not closed) is in neither copy. A page of v2.6.196 or older keeps its old ways until it is loaded again, on the new server too; and an old host's page that clears the table within five seconds of the last oust takes the last one's point away. **Not run:** Firefox, Safari, a phone, a match between people, the browser's own *duplicate tab* (a second page was given a copy of the tab's storage instead), a proxy in front of the server, a table of six.

> **23 December 2026 (THE HAND STAYS HIDDEN — client v2.6.196 / server v2.6.56 unchanged / bot v0.7.2 beside the suite; no new verb or field; purge the client):** The first of #123's nine findings (BOARD W1), in a release of its own. After a loaded match, a rejoin or a seat takeover some of the hand's cards went out with the board to everybody at the table, spectators included. The board came back numbered from c1, the hand under its own ids, which are the same numbers; `makeCard` let the second card take the first one's place in `state.cards` while the zones kept the id, and `buildPub` published the hand card face up where the vampire had lain. **Now:** an id belongs to ONE card. `makeCard` uses a supplied id only while it is free, and a caller that supplies one reads `c.id` back; the board comes back under the ids it was published with; `keepIds` moves `state.seq` past every id about to be used; `buildPub` publishes only what a zone lists AND holds (`pubLeftOut`: counted, reported once per page, zones only); a card that the server's copy holds both on the table and in the hand is kept twice, the one on the table face down, and named to its player alone (`restoreTwice`, the owner's Q3); the hand is sealed again when a card in it got a new id, so that the same pair is not found at every reload. `restoreGame` lays each card once, in the zone it names, and on another card only if both say so. A card's element is `card-<id>`. **New gate, `test-loopback.js`:** real pages on the real server in one process, on a clock of their own (`makeClock`; `loadServer(path, { clock, files })`), judged by the script's own record of which names have been made public: three kinds of board, each through a reload with a rejoin, a loaded match and a seat takeover. Bot v0.7.2's guide is embedded, our note above it is down to what the guide lacks, and its four new lines have their examples in the canary (section 15) and in PROTOCOL §12. How to test a path between client and server: SKILLS "Test what happens between the pages and the server"; what bit: learnings, 23 Dec. **Gates:** client 704/0 (v2.6.195 against the new suite 695/9), `test-loopback.js` 9/0 (v2.6.195: 0/9), dispatch 106/0, protocol 6/0, rules 181/0, canary 510/0, endpoint 40/0, served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical. Two independent reviews of the first draft: one read the code (380 random online games and 90 at a hotseat without a hidden name reaching anybody; 50 mutations, of which the tests missed 19) and found six faults in the release, all mended here; the other played it in three real browsers on three kinds of table, where the release's promise held in every run, and found older faults (W41). After the mending: 60 mutations, 58 caught, two without an effect. **Known gaps:** W2 to W8 and W41 on the BOARD, the rest of the same path. A table with an older client in it still shows that client's hand after a restore, until everybody has the new page. A save, or a running table, that v2.6.195 has already brought back once holds hand cards on its board, and has lost the table cards whose places they took: the server shows that board to everybody until its player's page is back, which lays those cards face down (one in the ash heap stays as it is) and names them. **Not run:** Firefox, Safari, a phone, a match between people.

> **22 December 2026, last (READ THE CARD — client v2.6.195 / server v2.6.56 unchanged / bot v0.7.0 beside the suite; no new verb or field; purge the client):** The card helper gone through against the rulebook, on every card. Twelve reviewers read the frozen v2.6.194 (eight the cards, one the code, one the bots' v0.7.0; one played, one took the interface), and eight packages, each with its own functions, mended what they found. Then four others took the list against the finished client, point by point and with real cards in play (273 points: 191 held, 68 in part, 14 not; some forty new faults, nearly all in the situation beside the usual one), mended them in four more packages and cross-checked each other's (one played the 308 library cards of the 18 V5 decks, 3,798 plays on each version, looking for questions that should not be asked: 19, and 8 more in a last look at the last package, all mended). **The engine (1.2.0)** answers per LEVEL, never for the whole card: who may play it (`players`, `need`, `misses`), its price (`tolls` → `bill`: every card in play on every board, what adds before what takes off), its moment (section 10b, `moment` / `amiss`: a reason, and whether it holds for the whole table), whom it is for (`want`, `aim`, `unfit`), where it goes (`puts`, `when`), and what is left for the player (`leaves`). A number under an "if" keeps its condition in the card's words (`hangs`; a minion's own: `sways`) and is judged by the table (`playHolds`, `stgSway`), else asked. **The client:** `playCands` is the one answer to who may play what now; the sheet, the Stage's buttons (`stgCan`, `stgHandFor`) and the block step ask it or the same functions. What is not there is said before anything is paid (`mustName`, `onlyOne`, `stgNoOne`), who cannot block is no button and a reason (`stgCannot`), a title two of the living claim is nobody's (`stgClaim`), a bleed that must be taken comes first (`stgForced`), a card cancelled as it is played takes its action back (`never`), and a reaction that ends the action goes out in the bots' own line, which a v0.7.0 bot obeys (Obedience). `stgTermsOn` holds a minion to what an action asks of those who answer it, and `stgTermSay` says a person's card in the bots' words. **Undo** is a message to the table as well as a snapshot (`stgMemo`, `undoNote`, `stgUndone`). Hand size is computed (`handMax`), never stored. **Dev:** `playtest/play-pool.js` plays every library card once at each level (3,528 levels, a minute) and compares price and place with the text; `ELY_ONLY='regex'` runs matching tests only; a test that never ends fails after two minutes. How to change it: SKILLS "Change how a card is played, paid for or replaced"; what bit: learnings, 22 Dec, last. **Gates:** client 696/0 (v2.6.194 against the new suite 474/222), rules 181/0, canary 500/0, dispatch 106/0, protocol 6/0, endpoint 40/0, served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical; `rules-audit` 357 numbers, none unexplained; the pool played, 59 levels to look at, all explained; three careless games of 105 seconds against two v0.7.0 bots, one between two people (1,208 steps in all) and one on the open table against three, without an error or a stop; the seven people-against-people scenarios; in headless Chrome a zombie's rush against a bot through the whole combat, Channel 10, Villein. **Known gaps:** a card that becomes a minion when it is put in play (about twenty, Third Tradition: Progeny among them) is still no minion here; 53 of 642 targets hold words the engine does not know, and the player is asked; titles are contested between people only (a bot neither pays nor yields); the parts of some thirty cards that stay the player's are listed in `docs/START-HERE-CLIENT-CHAT.md`. **Not run:** a whole match between people online, a real phone, Firefox, Safari.

> **22 December 2026, later (ONE WAY OUT OF THE HAND — client v2.6.194 / server v2.6.56 / bot v0.6.245 beside the suite; no new verb or field; purge the client, the automated deploy restarts the server when it is empty):** What the owner found when he play-tested v2.6.193. **One door:** every gesture that plays a card goes through `playCard`, and the rules engine (1.1.0) reads from KRCG's text who may play it, at which level, for how much, on whom, where it ends up and when it is replaced; the client asks on one small sheet, only where there is a choice. A minion card names its minion; a master or an event never does. **THE HAND:** a card is replaced where it leaves the hand (`handLeft` in `move`, `attach`, `destroyLocal`), so every way out counts; a delayed one waits in `state.owed`, delays from other cards in play included, and the hand's menu draws early or pauses it. **Stays in doubt:** a location that only says "Unique location." is no longer swept to the ash heap (176 cards). **Rush without a card:** a minion's own text or a card in play (`stgRushes`), in the bots' own line. **The played cards** fold out of a tab on the Stage. **After No block** a bot asks once more (`askHumansTotal`), so a bounce has its moment. One play is one step of Undo, and so is what an action did. How to change it: SKILLS "Change how a card is played, paid for or replaced"; what bit: learnings, 22 Dec, later. **Gates:** rules 81/0, client 485/0 (v2.6.193 against it 461/24), dispatch 106/0, protocol 6/0, canary 368/0, endpoint 40/0, served-check 7/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical; `rules-audit` 363 numbers, none unexplained; seventeen mutations of the new code caught; the bot project's hotseat gate 12/0 in a scratch copy, its older copy of our canary 233/2 (two checks of our source that moved; told to them); in headless Chrome the seven people-against-people scenarios, the tutorial's Stage chapter and some twenty-five careless games (`stage-run.js cards`); beside the bots' open release v0.7.0 484/1 (its guide, embedded when it is on main) and canary 368/0. **Not run:** a real phone, Firefox, Safari, a whole match between people online.

> **22 December 2026 (THE STAGE — client v2.6.193 / server v2.6.55 / bot v0.6.245 beside the suite; no new verb or field; purge the client, the automated deploy restarts the server when it is empty):** The resolution panel is new from the ground up, the helpers follow the rulebook, and bots play on the free board. **One engine:** `elysium-rules.js` (pure, Node and browser; `embed-rules.js` writes it into the client, never edit that copy; `test-rules.js` runs the rulebook's own examples) reads the table's own lines, phrases and counters and knows where the current action stands; it enforces nothing and sends nothing. **The Stage** (`#stage`, `stg*`) shows it: the action in a sentence, whose word it is, the answers that are valid now, one of them red (Space). **Bookkeeping** (helper `auto`) does this seat's part once per action, undoable, and leaves alone what the player did by hand; `guide` leads through the turn. **Free board:** every screen lays a bot out at its seat (`l4Camp`). The rail, the duel view and the auto-pinned tray are in `docs/kodarkivering.md`. How to change it: SKILLS "Change a rule, or what the Stage says"; what bit: learnings, 22 Dec. **Gates:** client 470/0 (bot v0.6.245 beside, no skips); v2.6.192 against the new suite 420/50; the rules engine's own tests 65/0; dispatch 106/0, protocol 6/0, canary 363/0, endpoint 40/0, soak `--control` fired, both embed checks, `embed-rules --check`, B1 byte-identical; the bot project's canary 235/0 and hotseat gate 12/0 in a scratch copy; `rules-audit` 363 numbers, 0 unexplained; twenty-four mutations of the new code caught (one only after a test was added; two more hit guards that were redundant and went out). In headless Chrome: careless games on both boards (the last three, 31 turns, without a stop or an error), six people-against-people scenarios, the tutorial's new chapter with real gestures. **Not run:** a whole match between people (single situations in three browsers, yes), a real phone, Firefox, Safari.

> **27 November 2026, later still (THE TOUR LEARNS THE WHEEL — client v2.6.192 / server v2.6.54 / bot v0.6.242 beside the suite; pure client, no wire change; purge the client):** The tutorial teaches v2.6.191's controls, on the owner's go. Three texts change, no step, gate or target: `ci-zoom` and `si-overview-note` add the middle button's double-click (after the v2.6.181 panning sentences, which a test pins); `cc-pool` becomes a function that names the move key + scroll by `tutXferKey()` (the key Settings ▸ Table holds; '' when the move is off, and then the step reads as before). **Gates:** client 440/0 (bot v0.6.242 beside); v2.6.191 against the new suite 439/1 (the new test); four mutations of the texts, each caught; the v2.6.186 retired-phrase lint green; headless Chrome shows the three bubbles, and the gestures they teach work while the steps are up (12/12). **Not run:** the whole chapters end to end.

> **27 November 2026, later (BLOOD ON THE WHEEL — client v2.6.191 / server v2.6.54 / bot v0.6.242 beside the suite; pure client, no wire change; purge the client):** Three controls the owner asked for, and bot v0.6.242 consumed (Help ▸ Bots embeds its guide). (1) A key held while scrolling on a card in play moves blood between it and your pool (`cardWheel` → `poolBloodMove`): `conv.xferWheel` in Settings ▸ Table = shift (default), ctrl (Cmd too), alt or off; up moves 1 pool onto the card, down moves 1 back; an empty pool or a card with no blood stops it with a toast. In the Influence phase with the helpers on, an uncontrolled vampire goes through the helper (`bumpCounter` → `trackTransfer`), so the transfers count as with plain scroll. One undo point per burst, one log line `XFER_LOG_MS` (1 s) after the last notch (`logCo(key, fn, ms)`), `scheduleSave()` on every tick. `wheelStep` reads `deltaY || deltaX` (Shift turns the wheel horizontal in Chrome and on macOS); with the key held (not Ctrl, a touchpad's pinch) the felt and the three pool globes ignore the wheel (`xferWheelSwallow`). (2) Shortcuts `xferIn` / `xferOut` (advanced, unbound): the selected card, else the card under the pointer (`_lastBoardHover`), else a toast. (3) A double-click of the middle button (`_mclick`, `MID_DBL_MS` 500, `MID_DBL_PX` 6) calls `l3ResetView()`, the function both ⛶ buttons call, in L3 and L4; the second press holds the pointer to its release and pans nothing. **Gates:** client 439/0 (bot v0.6.242 beside, no skips); v2.6.190 against the new suite 432/7 (the embed check and the six new tests); twelve mutations of the new code, each caught; dispatch 103/0, protocol 6/0, canary 283/0, endpoint 40/0, soak `--control` fired, both embed checks, B1 byte-identical, check-versions green, public-scan `--diff` clean; headless Chrome with real wheel, key and middle-button events 17/17 (v2.6.190 fails the gestures). **Not run:** a real Windows or macOS mouse (headless Chrome's Shift + wheel stays vertical; the horizontal shape was sent by hand), Firefox, Safari.

> **27 November 2026 (THE PUBLIC REPOSITORY — client v2.6.190 / server v2.6.54 / bot v0.6.241 beside the suite; comments only, no wire change; purge the client, the automated deploy restarts the server when it is empty):** The repository is public, and it carries no chat quotes and no names of private persons (the bot project's RULINGS D-141 and their handoff of 26 Nov). The owner's scope for main's half (26 Nov): the owner's name may stay on the lines that existed; other people's names and private conversations (chat quotes, relayed messages) go, even where a decision rests on them, and the decision stays in our own words; the words that matter are kept in the private data repo. **Measured first:** the bot project's `public-scan.py` widened to our files, plus two searches of our own (a quoted span after the owner's name; capitalised words that are neither card names nor common words). The owner's name stands in about 1,700 places (allowed). About 250 lines carry Swedish quotes and about 100 English ones, roughly 80 % of them in the history of four cumulative files, and four private persons are named, all players whose questions or files reached us through the owner. **Proposed, and the owner chose:** freeze the history and rewrite the rest in place; his name stays in the client's UI examples (the name field's placeholder, the offline dialog's example list). **Frozen** (whole and verbatim, as on main at `a94072b`, in the data repo's `client-history/`): the session journal, this file's 274 release entries, the context doc's 214 and START-HERE's old sections. The four files start again here, and `docs/history/README.md` says how the old references read. This file went from 463 KB to about 50 KB, and every session loads it whole. **Rewritten in place** (every line the round touched names the owner by role; the words taken out are in the data repo's `client-cleanup-2026-11-27-words.md`, by file and line on `a94072b`): the CHANGELOG, the learnings, 24 comments in the client, two comments and the VERSION line in the server, six test titles, one assertion message and eight comments in the suites, the hosting plan, the ops runbook, the dump design (a quoted request, and a player's handle in its example ring line, now an invented name), the security manifest, SKILLS, the error digest (v1.5.1, comments only) and four replies to the bot project. The learnings' 122 lines of Swedish (an old title index and its bullets) are English now. **The release:** both outgoing version notes moved to the CHANGELOG (srv-2.6.53's without its quote); PROTOCOL's header names v2.6.190 / srv-2.6.54 and no verb, field or line. **The guard:** `tools/public-scan.py` v1.0.0, main's copy of the bot project's scan. It looks for the owner's names and the private names found (as hashes), Swedish quotes, a quoted span after the owner, the role or a private name (`quote-en`), and Swedish prose outside the journal. `--diff` fails on any of them in the lines a change adds and in the commits' messages. `--tree` counts the owner's name on old lines apart as allowed and lists the `quote-en` lines to review. A step in `client-gates.yml` runs `--diff HEAD^1..HEAD` on pull requests, and the workflow now also runs when the root README.md or CLAUDE.md changes. **Gates:** acorn's tokens of every script in the client equal v2.6.189's but the VERSION string, and the server's equal srv-2.6.53's but its VERSION string; the digest's and the dispatch suite's tokens are equal, and the client suite's differ in six titles and one assertion message; styles and markup are equal with their comments removed. Client 433/0 (bot v0.6.241 beside, no skips); v2.6.189 and srv-2.6.53 against the new suites 433/0 and 103/0, every test line the same; dispatch 103/0, protocol 6/0, canary 283/0, endpoint 40/0, soak `--control` fired, the bot project's hotseat gate in a scratch copy 12/0, both embed checks, B1 byte-identical (1,787,916 bytes), check-versions green incl. the root and SHA256SUMS, the scan's self-test 23/0 and `--diff` on the branch clean, served-check after the commit. **Not run:** a browser (no behaviour changed). **Deploy:** purge the client; the server restarts through the automated deploy when it is empty (srv-2.6.54 behaves exactly as srv-2.6.53, so it can also wait for the next restart); the digest needs no copy.

> **Where the history went (27 Nov 2026):** the 274 release entries that stood here (24 Jul to 26 Nov 2026, client v2.6.41 to v2.6.189) were written before the public repository's rule. They are frozen, whole and verbatim, in the private data repo `dtagent2000/VTES-Elysium-data`, `client-history/CLAUDE-2026-11-26.md`; `docs/history/README.md` says how the old references read. Every release since v1.4 is in `docs/elysium-CHANGELOG.md`. New entries go on top, newest first, as before; keep them short, because this file is loaded whole into every session.

## What Elysium is

A free, browser-based digital table for *Vampire: The Eternal Struggle* (VTES). Dark Pack compliant (Paradox Interactive). It is a **sandbox** — it enforces no game rules, the players do — but it logs everything, keeps hidden cards genuinely hidden, and shows every action to the whole table.

Two ways to play:
- **Hotseat** — pass-and-play on one screen, no server.
- **Online** — a bundled Node server holds hidden piles and relays the table to networked players.

Tech: a single self-contained HTML file (vanilla JS + HTML5, **zero dependencies**) for the client, and a single Node file (**zero npm packages**, hand-rolled WebSocket) for the server.

## Files

The client ships as one `.html`, but its `<script>` body is **also** maintained as an ordered set of plain-JS fragments under `elysium-src/` (the "B1" architecture — see Architecture → B1 fragment build). The monolith is the source of truth; the fragments are re-derived from it and reassemble byte-for-byte.

| File | Role |
|------|------|
| `elysium-vtes-bord.html` | The client — ~11,000 lines, the entire game + UI + network layer + embedded escrow crypto. **Source of truth** — almost all editing happens here. |
| `elysium-server.js` | The server — rooms, hidden piles, relay, sanitisation, named saves. ~63 KB. Also serves the client file to browsers. |
| `elysium-core.js` | What the server and the hotseat's bridge have in common: who hears a message, and what is cleaned out of it (v2.7.0; `log`, `say`, `chat`, `logTo`, and the play event). Pure. `embed-core.js` writes it into both files (`--check` in CI); `test-core.js` with `core-fixtures.json` is its suite, `tools/core-shapes.js` prints the shapes of real messages. |
| `shell.html` | The HTML/CSS shell with a `/*@@ELYSIUM_APP_JS@@*/` placeholder. The build drops the concatenated fragments into it. |
| `split_client.py` | Splits the monolith's `<script>` body into the ordered fragments (plain-ASCII string anchors; asserts uniqueness + source order; verifies reassembly internally). Reads `/tmp/original.html`, writes `elysium-src/`. |
| `elysium-build.js` | Reassembles `shell.html` + `manifest.txt` + fragments → `elysium-vtes-bord.html`. Byte-identical to a hand-edited single file (verify with `cmp`). |
| `net.js`, `hotseat.js`, `esc-crypto.js`, `sfx-audio.js`, `tokens-engine.js` | The cleanly-extractable fragments checked into the project (2 core seams + 3 leaves). The full **12-fragment** set (adds `decklab-editor`, `fx-anim`, and glue `app-1…app-5`) is produced into `elysium-src/` by `split_client.py` at build time. **Note:** these checked-in copies went stale at the v2.5.0 re-anchoring — the splitter regenerates fresh fragments into `elysium-src/`; the monolith is the source of truth. |
| `vtes-sfx-demo.html` | Standalone Web-Audio SFX playground (no game state) — tune the synth sounds here before wiring them into `sfx-audio`. |
| `elysium-test-harness.js` | Shared zero-dep DOM stub + `loadClient()` loader. This harness loads the **real** client functions (it's what `test-client-logic.js` requires), so running the logic suite is also the load smoke-check. |
| `test-client-logic.js` | Client logic test suite (16 assertions). |
| `test-server-dispatch.js` | Server dispatch + rate-limit tests (5 assertions). |
| `elysium-bot.js` + `test-bot-logic.js` | BOT SESSIONS START HERE → `elysium-bot-spec.md`. Trainbot **v0.5.0** — §7.6 SHIPPED (masters/hunt/pool economy: master-phase play with trifle bonus, mandatory+persona-weighted voluntary hunt, phase-EXACT recurring income via a cardfx `phase` field, full phase-bar parity via `_announcePhase`, the Edge always cashed in, a widened `_modeUsableBy` for bounce/2p, discard no longer auto-kills masters — **119/0**, 3× stable) — then M2 THE DEFENSE PASS (SHIPPED, then live-test-hardened): headless seat bot (pending machine, §12 lines, multi-channel window, cardfx ladder, L4 camp, paced+coalesced sends, personas, insight hand-read, card plays, public ash heap, Reaction-timer ring, discard phase, TOKEN-BUCKET pacer) + informed block-as-target (blockShy finally used), intercept/wake/Deflection reactions with a once-per-action ledger, combat v1 (data-driven, one round, announce-only). v0.4.1: bounce checks a legal destination exists (source-verified: "you can never bleed yourself"), interceptPotential() made ledger-aware. v0.4.2: combat tally zeroed, wake sleeper-guard, bounce idx re-anchor + unlocked-req, ousted abstain-quiet. v0.4.3: blocker LOCKS on success (rulebook), capability-aware _pickBlocker + its end-to-end gate. v0.4.4: the bot-elements exception — self-declares `bot:true`, FIRST-EVER `ctrl` handler (no owner check by design), new torpor/untorpor verbs. v0.4.5 (13 July, Johan's live-test findings): `_openSlot()` — collision-free zone placement, replacing FOUR separate count/hardcoded-index spots (influence raise, combat torpor, ctrl torpor/untorpor, `_addUnc`); `_pace()` — a real 2s-floor gate (was an inconsistently-placed blind sleep) threaded through every turn-phase transition plus the wake→intercept and strike→prevent reaction steps; influence animates — the raise now sends `fx kind:'rise'`. v0.4.6: torpid vampires unlock too. |
| `test-bot-canary.js` | The §12 CONTRACT CANARY (13 July 2026, 37/0) — cross-checks PROTOCOL prose, the client's live line-builders, and the bot's L12 regexes against each other. |
| `elysium-bot-arena.js` | The EVALUATE rung v1.0.0: headless bot-vs-bot match runner + JSONL trace layer + per-persona stats. |
| `elysium-bot-table.js` | Multi-bot launcher v1.0.0: a whole table of personas in one command (arena's seating half). |
| `START-HERE-BOTS.html` | Player-facing bot guide + the live-test checklist for the current stage. |
| `embed-help.js` / `help-local-server.html` | **v2.6.127:** the tool that embeds a START-HERE-styled page into the client's Help templates (`node embed-help.js bots START-HERE-BOTS.html`, `… server help-local-server.html`, `--check` for drift) and the authoring source of OUR converged Local-server help page. The bots page is the bot project's file, embedded verbatim. |
| `playtest/` (`playtest-rig.js`, `playtest.js`, `playtest-page.js`, `playtest-report.js`, `scenarios/`, `PLAYTEST.md`) | **v2.6.158:** the play-test rig -- a real game against the bots in headless Chromium (Playwright; dev tool, never shipped): the rig serves a folder and records every frame, the bots' console and their panel; the CLI plays through the client's own functions; the report turns a run into numbers. `PLAYTEST.md` is the process, SKILLS.md 'Play-test a change for real' the short recipe. |
| `cardfx-compile.js` / `cardfx-curated.json` / `elysium-cardfx.json` / `test-cardfx.js` / `elysium-cardfx-design.md` | The card-effect library family (12 July 2026, **updated 14 July: v1.4.2**): compiler (persistent+lock auto-tags v1.4.0), hand-tier overlay (8 entries incl. all 4 Masters + handler fields), compiled artifact (fxv 1), gate (**74/0**), design doc. Read the design doc before any cardfx work. |
| `cardfx-persistent-lock-design-decisions.md` | **New 14 July 2026:** the full design back-and-forth for the persistent/lock tags, the four Masters' curation, the handler registry, and the bounce-fix — 13 sections covering Johan's original plan, the revisions, what was built, and all future adjustments. Read §7 for "what's easy to change later" and §13 for the action-resolution-loop architecture sketch. |
| `cardfx-sweep-audit.md` / `gen-sweep-audit.js` | **New 14 July 2026:** the full sweep results (every Master row, every lock hit with matched text, all negation cases, type breakdown) and the script that generates them. Not part of the build pipeline — a one-time review artifact, regenerable. |
| `test-bot-canary.js` | The §12 CONTRACT CANARY (13 July 2026, 37/0) — cross-checks PROTOCOL.md §12's prose, the CLIENT's own line-builders (extracted from source + executed, not reimplemented), and the bot's real `L12` regex object against each other. No server, sub-second. Destructive-tested (simulated wording drift) to confirm it actually catches breakage. Run it in the gate battery alongside the bot suite. |
| `test-2a.js` / `test-2b.js` | Server integration suites (require a running server). The full 2a–2g + crypto/autosave/helper-policy suites total ~195 assertions; only 2a/2b are in this snapshot. |
| `kodarkivering.md` | Parked/retired code, archived verbatim with what/why/where notes. |
| `elysium-relocation-brief.md` | Self-contained hand-off for the final refactoring step (relocate scattered functions into `state`/`render`/`input` groups so the splitter can carve them like the leaves). Reordering only — the monolith stays source-of-truth. |
| `start-elysium.bat` | Windows launcher with a Node check. Never double-click the `.js` directly (Windows Script Host kills it). |
| `start-cloudflare-tunnel.bat` | Starts a Cloudflare Quick Tunnel (`cloudflared.exe`, no account / no port-forwarding) to host a game night worldwide. |
| `START-HERE.html` | Browser onboarding for people you share Elysium with (guest / host / troubleshooting). |
| `Elysium - Player Manual.docx`, `... Host Guide.docx`, `... Technical Documentation & Roadmap.docx` | The generated English docs. The Technical doc also carries the roadmap/backlog — there is no standalone `elysium-roadmap.md` on disk. |
| `elysium-project-context.md` | Full architecture reference. Read this for deep dives. |
| `elysium-learnings.md` | Technical learnings, pitfalls, collaboration notes. Read this before proposing changes. |
| `elysium-session-journal.md` | Design history — why things look the way they do. |

> **Not in this snapshot (local-only on Johan's machine, or pending):** `build-docs-en.js` / `build-docs.js` (the Word-doc generators — edit content there, never hand-edit the `.docx`). If you need one and it isn't present, ask Johan rather than assuming it's gone.

## Verification commands

**CI (v2.6.165):** `.github/workflows/client-gates.yml` (repo root) runs check-versions, dispatch, the protocol lint, the client suite with the root bot bundle beside it, the canary, the endpoint, soak `--control`, both embed checks and B1 on every PR and every push to main that touches `client/` or the root release files; every step runs even if an earlier one failed. A gate added here belongs there too, in the same commit. Read a red run: `gh pr checks <n> -R dtagent2000/VTES-Elysium`, `gh run view <id> --log-failed -R dtagent2000/VTES-Elysium`. The current counts are in `docs/START-HERE-CLIENT-CHAT.md`; the list below is the old core.

These are the reliable gates — run them after every change:

```bash
# 1. Client JS syntax
sed -n '/<script>/,/<\/script>/p' elysium-vtes-bord.html | sed '1d;$d' | node --check -

# 2. (Optional) Re-derive fragments and prove byte-identity — see SKILLS.md "Re-sync the fragment build"
cp elysium-vtes-bord.html /tmp/original.html && python3 split_client.py && node elysium-build.js && cmp /tmp/original.html elysium-vtes-bord.html && echo byte-identical

# 3. Client logic suite — loads the REAL client functions via elysium-test-harness.js, so it is
#    ALSO the load gate (catches runtime ReferenceErrors); guards serialize/restore/buildPub/pubXform/baseView/dbg.
#    (The old standalone harness_faithful.js isn't in every snapshot; this subsumes it.)
node test-client-logic.js
# Expect: 16 passed, 0 failed

# 4. Server JS syntax
node --check elysium-server.js

# 5. Server dispatch suite
node test-server-dispatch.js
# Expect: 5 passed

# 6. Server integration suites (require a running server on port 89XX)
# Delete elysium-rooms.json AND elysium-saves.json between runs
node elysium-server.js 89XX &
node test-2a.js 89XX
# (also test-2b, 2e, 2f, 2g -- not in the repo; the escrow crypto's vectors are in test-client-logic.js since v2.6.173)
```

**Important:** the sandbox often has networking disabled. Don't run the WebSocket suites blind or claim green runs you didn't do. The syntax check + client logic suite are the dependable gates (the logic suite loads the real client, so it is also the load check).

## Editing workflow

The client is a single ~11,000-line file (also mirrored as B1 fragments — see Architecture → B1 fragment build; the monolith stays source-of-truth). Edits must be precise.

### Atomic assert-anchored patches

Write a Python heredoc that:
1. First does `assert s.count(find)==1` for **all** edits
2. Then applies **all** the replaces
3. Then writes

If any anchor is wrong, nothing is written. Example:

```bash
python3 << 'PYEOF'
with open('elysium-vtes-bord.html') as f: s = f.read()
assert s.count('UNIQUE_ANCHOR_1') == 1
assert s.count('UNIQUE_ANCHOR_2') == 1
s = s.replace('UNIQUE_ANCHOR_1', 'REPLACEMENT_1')
s = s.replace('UNIQUE_ANCHOR_2', 'REPLACEMENT_2')
with open('elysium-vtes-bord.html','w') as f: f.write(s)
PYEOF
```

### Anchor rules

- **Line numbers drift** after every edit. Re-grep before the next edit; never trust a remembered line number.
- **Use plain ASCII anchors.** No smart quotes, em-dashes, or arrows in find-strings (matching those exactly is error-prone). Put the fancy characters only in the replacement.
- **Single-backslash `\uXXXX`** inside `<< 'PYEOF'` heredocs produces the character; double backslash produces literal `\u` text. This has bitten twice. *(9 Oct 2026: it is the TOOL layer, not Python -- even a quoted `cat << 'EOF'` gets the character. When a patch must WRITE escape text, write a placeholder such as `@u2014` and convert it inside the script with `chr(92) + 'u' + hex`.)*
- **Patches must chain** from the most recent delivered output, never from the original source — intermediate changes are silently lost otherwise.

### Delivery

Always `cp` the built file to `/mnt/user-data/outputs/` and call `present_files`. Double-check you copied the freshly built version, not a stale one. **Project-drift check (26 July 2026, proven live):** `/mnt/project` reflects uploads made AFTER a long chat's workdir was seeded — the project moves under long-running conversations (verified: the bot chain advanced 0.6.10→0.6.42 mid-chat via parallel sessions, visible in the mount; the control group: files delivered in-chat but not yet uploaded were correctly ABSENT). Therefore: at session start AND before any multi-file delivery, `cmp` the workdir against `/mnt/project` and classify three ways — changed-by-us / unchanged / **older-than-project** — and ship the PROJECT's copy for the third bucket. "Different" never means "mine is newer" without a version-direction check. **Snapshot-sync ritual (v2.5.35):** after any session that delivers SERVER or TEST-SUITE files, copy those into the project alongside the client — the client habit held for a month while the server + both suites went stale, and a stale suite next to the stale artifact it guards inverts into a mask (false-green). **Protocol discipline (v2.5.37):** any change to `GAME_HANDLERS`/`MP_HANDLERS` (or `create`/`join`) ships with an `ELYSIUM-PROTOCOL.md` update **and** a green `node test-protocol-doc.js` in the same delivery.

## Architecture

### Core principles

- **One file per side**, both dependency-free. The client is authoritative for your own board; the server is authoritative for hidden piles and (online) victory points.
- **Save format = wire format.** `serializeGame()` / `restoreGame()` capture/restore a board as JSON; `buildPub()` produces the opponent-visible view. The same representation is the autosave and the network payload. This is deliberate — preserve its forward-compatibility.
- **Hotseat = the same model, locally.** Same board model, serialization, public-board format, turn structure, VP and oust rules. Diverge only where a transport forces it.
- **Cards on a composite `transform`.** Animations use the separate CSS `rotate` property (composes on top). No `perspective` — the orthographic squash is the safe choice.
- **Tokens are beside the card system.** Non-card objects must **never** enter `state.cards` / `state.zones` — it breaks clone animations, drag behaviour, and zone snapping.

### B1 fragment build

The client ships as one `.html`, but the `<script>` body is maintained as an ordered set of plain-JS fragments. There is **no transpiler, no npm, no bundler** — the fragments share one scope and are simply concatenated, so "open the `.html` and it runs" still holds.

- **`split_client.py`** cuts the monolith's `<script>` into fragments using unique plain-ASCII string anchors. It asserts each anchor is unique, asserts source order, and verifies the pieces reassemble before writing. Input is a pristine copy at `/tmp/original.html`; output is `elysium-src/`.
- **`elysium-build.js`** does the reverse: it reads `shell.html` (which holds a `/*@@ELYSIUM_APP_JS@@*/` placeholder), concatenates the fragments named in `manifest.txt`, and drops the result in. Output reassembles **byte-for-byte** with the hand-edited monolith.
- **12 fragments:** 5 leaves (`decklab-editor`, `tokens-engine`, `esc-crypto`, `sfx-audio`, `fx-anim`) + 2 cleanly-contiguous core seams (`net`, `hotseat`) + 5 glue files (`app-1 … app-5`) holding everything still interleaved in usage-order. **v2.5.0 re-anchoring:** an earlier refactor moved `buildPub()` below the hotseat block, so `net` no longer ends at `buildPub` — it now ends at the hotseat block start (`HS_START`), the post-hotseat render/serialization chunk (incl. `buildPub`) folds into one app fragment, and `buildPub` is dropped as a cut anchor. The redundant app slice that used to sit between `net` and `hotseat` is gone (13 → 12 fragments).

**The monolith is the source of truth.** You edit `elysium-vtes-bord.html` directly (atomic patches), then re-derive the fragments by splitting. The build's job is to *prove* the fragments still reconstruct the monolith — it is not an upstream you edit. The round-trip gate is `split → build → cmp` (see SKILLS.md "Re-sync the fragment build").

Two gotchas:
- The builder's "(N bytes)" log **counts characters, not bytes** — `cmp` / `wc -c` are authoritative for byte-identity.
- A few splitter anchors contain em-dashes (`—`); they must be copied **exactly** (a typed hyphen fails the assert). This is the one place the "plain-ASCII anchors only" rule is relaxed, because the anchor matches existing source rather than introducing new text.

**Pending — the relocation pass.** `state`, `render`, and `input` functions are still interleaved in the glue fragments because the original was written in usage-order. The final refactoring step reorders the monolith so each concern groups contiguously and the splitter can carve real `state` / `render` / `input` fragments like the leaves. It's documented in `elysium-relocation-brief.md`, is reordering-only (function declarations hoist, so it's behaviour-safe), and is the one step without a byte-identical safety net — which is why the 16-assertion state contract was built first.

### Board modes

`net.boardMode` is an exclusive choice at game start:
- **Classic** (`'classic'`, default): L4 free-form open table, Lackey-style. Single view, no stepping.
- **Structured** (`'structured'`): L2 columns + L3 helicopter. Two views with Tab stepping.

Gate functions: `freeBoard()` tests boardMode (persistent), `l4on()` tests CSS class (transient rendering).

**L0 — the idle felt surface.** Not a `boardMode`, but a CSS class (`board.l0mode`) entered via `enterL0()`. The board shows a clean felt surface with all game UI hidden. Entered at: startup (before any game loads), after `resetTable()`, after leaving an online room, after leaving hotseat. Exited in `enterL2/L3/L4` and in any game-start path. **Critical:** `enterL0()` must be called only when `state.cards.size === 0` (zones are hidden via `display:none !important`, so `getBoundingClientRect()` returns zero). Exit L0 *before* any `layout()` that touches zones. `enterL0()` calls `setAside(true, false)` — the panel is collapsed non-persistently, matching `enterL3`/`enterL4` behaviour.

### L3 coordinate worlds

L3 has **two coordinate worlds** — most L3 bugs are a mismatch between them:

1. **Opponent furniture** (`.mat`, `#l3table`, `#l3timer`) lives inside `#l3stage` with `transform: translate(pan) scale(Z)`. They pan/zoom as one rigid unit.
2. **Your live board** (`#z-ready`, `#poolWrap`, `#edge`, your cards) stays on `#board`, positioned manually by `setCenterFrameA` which folds the same transform in: `Px + Z*coord` for position **and** `scale(Z)` for size.

**Critical:** `l2pub` already contains Z (`l2pub.s = baseS*Z`). Anything routed through `pubXform`/`pubInv` is automatically correct — do **not** re-multiply by Z. Re-multiplying is the classic double-transform bug.

### L3 layout (5-player pentagon)

The `l3slots` function's `threeBand` branch (5p, 7p) uses a pentagon arrangement — allies centred at top, prey/predator on the flanks, you at bottom. Key points:

- **Bw expansion:** `Bw = min(wlimMid, wlimTop, Bw3 + 50)` — Bw3 is the base 3-band vertical limit. The +50px expansion is safe because prey/pred on the flanks don't horizontally conflict with the centred top/bottom boards.
- **The rigid band model is suboptimal for odd player counts.** The 3-band formula over-constrains 5p layouts by reserving inter-band gaps between rows that don't actually overlap horizontally. Even counts (4p/6p grid) do need strict bands.
- **Zone flip:** top-row boards in all layouts (2p–7p) have `flip:true` — Ready zone faces down toward the table centre. `buildMat` vertically mirrors zone rects within the canonical box; cards stay upright. L2 Visit renders without flip.
- **`clockCy` decoupled** from prey/pred — set to `cy` (table centre). Timer and Edge button stay centred regardless of prey/pred vertical tuning.

### Hotseat state layers

Three layers per seat — a cross-seat change must touch all three:
1. `net.hot.boards[seat]` — a **JSON string** (non-active seats). `JSON.parse` → mutate → `JSON.stringify`.
2. `net.boards[seat].pub` — the rendered public mat view.
3. The **active** seat is the live `state` — skip its stored slot.

**Two general bug classes that recur here:**
- **A shared "fresh game" reset routine also runs on every load/hand-off, leaking its defaults into the load path.** `restoreGame()` calls `clearTable()` internally (wipe-before-repopulate); any one-shot flag `clearTable()` zeroes (e.g. `l4hintDone`, a show-once UI hint) gets wiped on *every* `setActivePlayer` seat-swap, not just a genuinely new game — unless the flag is also serialized in `serializeGame()`/restored in `restoreGame()` (same fix as `state.target`, the play-FX/log target field). When adding ANY new one-shot/show-once flag, ask whether `clearTable()` resets it, and if so, whether it needs to round-trip through serialize/restore too. **The same per-seat round-trip applies to *cross-board* state, not just one-shot flags:** `net.rtarget` (targeting another seat's card — the `net.*` global the Target tutorial uses) leaked the previous active player's target across hotseat hand-offs until it too was serialized/restored alongside `state.target` (v2.5.10); a stale `net.rtarget` even mis-routed the next hand-play through `qrGiveToTarget` into a self-give. `targetersOf()` similarly gained a `localTable` path so cross-target "⌖" tags render in hotseat (the data — `net.boards[seat].pub.target` — was already populated; `buildPub` writes it without an `inRoom` gate).
- **View-keyed dispatch chains (`if(net.view==='l2') … else if(net.view==='ov') …`) tend to omit `'l4'`**, since L4 (Classic) was bolted on after L2/L3 existed and renders opponent cards into its own `#l4oppWrap` host, not the `#rvCards` host the L2/L3 branches know about. This recurred in **four** functions (all fixed in v2.5.9): `refreshRTargetView()`, `roster(m)` (needs the full `renderL4()` — a roster change alters the globe *set*, so `updateL4Opponents()` alone won't add/remove globes), `applyPco()` (the player-colour setting), and `giveHot()`'s post-give re-render (reachable in L4 hotseat via `qrGiveToTarget`). A sibling trap: `refreshRTargetMarks()` scanned only `#rvCards`, but L3 cards live in `#l3stage` and L2 in `.l2pane2` panes — so the lightweight Target-ring toggle silently no-op'd in L2/L3 (invisible online, where opponent board-updates re-render and mask it; persistent offline/hotseat) — fixed to a document-wide `.card.rc[data-cid]` query. When touching any `net.view`-branching function OR a refresh that scans a specific host container, check every render mode is covered (`'l4'` especially; and `#l3stage` / `.l2pane2`, not just `#rvCards`). **Sibling sub-class (v2.5.35, from A1/A2):** the `'l4'` branch can exist but call a THINNER implementation — `renderL4OppCards`/`updateL4Opponents` is a separate, simplified parallel of `buildMat` and had silently skipped opponent-visible fields (tokens; the clan-icon refresh). **Checklist line: when you add or change any opponent-visible state in `buildPub`/`buildMat`, also handle it in `renderL4OppCards`/`updateL4Opponents` — and verify every `net.view` dispatch chain you touch has an `'l4'` branch.** Durable fix on the roadmap: consolidate the L4 opponent renderer onto `buildMat`'s logic (pairs with the A3b reconcile). **NOT** a bug: `turn(m)` branches only on `'ov'` — correct, because L4 has no per-board turn indicator (only L3 mats show a ▶), and the global `#phases` bar is handled unconditionally by `updatePhaseGlow()`.

### Online flow

Board change → `buildPub()` (debounced) → server sanitises → broadcast. Hidden ops (draw/browse/reveal/take) are owner-exclusive verbs. The hand never leaves the client except as an **encrypted escrow blob** (key derived via PBKDF2 from room password + public salt).

### Pool authority

Pool is 100% client-authored. Online `set-pool` relays to the target client (only works if connected). Oust/VP are server-authoritative.

### Online transport & tunnels (v2.5.0)

The server hosts the page **and** the WebSocket on one origin (default port 8123). The client builds its socket URL to match the page it was served from:

- **`cleanAddr()` picks the port by page scheme.** Over `http://` (direct LAN/localhost) a portless host gets `:8123` appended. Over `https://` (a Cloudflare quick tunnel or any reverse proxy) it must **not** append `:8123` and strips a stray one — the TLS front answers on 443 and Cloudflare never exposes 8123 publicly. This single rule is what makes internet/tunnel play work; appending `:8123` was the blocker.
- **`mpConnect()` matches security level:** `wss://` from an https page (mixed-content safe), `ws://` from http. Combined with `cleanAddr`, a tunnel ends at `wss://host` (443), a LAN page at `ws://host:8123`.
- **The address field defaults to the live page host over https** (tunnel URLs change every restart, so a stale stored one must not win); stored addresses are kept only on http.
- **Server keepalive:** a 30s WS ping keeps Cloudflare's ~100s idle timeout from cutting a quiet game; the 75s reaper is >2 ping intervals (one missed ping forgiven). Browsers pong at the protocol level — no client code needed.
- **Auto-reconnect:** a dropped socket flips to `'re'` and retries the **same** address every 2.5s, rejoining with the saved token. The `net.ws!==ws` guard ignores close events from a superseded socket. Immediate retry is **intentional** (reconnect the instant the host's laptop wakes) — no backoff.
- **Per-IP limits repoint/exempt loopback (every tunnel player looks like `127.0.0.1`):** the connection cap and room-create cap exempt loopback; the password-fail throttle uses `failKey = loopback ? 'room:'+room.name : conn.ip` so brute-force protection is **kept** (per-room over a tunnel) without one fat-fingering player locking out all tunnel rooms. Guarded by `test-server-dispatch.js` tests 4–5.
- **Version handshake (major.minor lockstep as of v2.5.30):** client and server share **one** version number, bumped together on every release. The client warns on `verMM(m.srv) !== verMM(VERSION)` (a **major.minor** compare); the *server's* `vWarn` now compares major.minor too (`verMM(m.v) !== verMM(VERSION)`, relaxed from exact-match in v2.5.30). Both sides comparing major.minor is the **drift guard** — it warns the instant the major or minor diverges, while tolerating client-only patch drift. (Previously, when client patches were allowed to drift ahead of an unbumped server, this same exact-match check was a tolerated cosmetic "footgun".) To relax back to silent patch-drift, make the server's `vWarn` `verMM`-based too. Done as of v2.5.30 — client-only patch bumps are now silent on both sides and need no restart.

### Tutorial (guided onboarding)

A mobile-game-style spotlight tutorial for the **offline** game lives in `app-5.js` (all `tut*`-prefixed, zero collisions; never touches `state.cards`/`state.zones`). Dim + hard-block is four `position:fixed` `.tutFence` rects around an open hole — no z-index on the target, so no stacking-context traps; a rAF loop (`tutTick`) repositions everything and polls gate/predicate steps each frame. Sections are **data**: `TUT_SECTIONS` + `TUT_ORDER = ['introduction','decklab','lobby','classic-intro','classic-crypt','classic-play','classic-interact','structured-intro','structured-helpers','online-join','online-hosting','online-selfhost']` (the last five in `TUT_ADVANCED`) (Classic gameplay = slice 3, split into four full sections — `classic-play`/`classic-interact` are **not** stubs, they carry their own step lists like `classic-crypt`); a step is `{ id, target:()=>el|null, text, place, advance:{on:'manual'|'click'|'event'|'predicate'}, onEnter?, onExit?, gate?, gateHint?, clickThrough?, clickArm?, scroll?, allowSkip?, orContinue?, freeInteract?, ringRect?, avoidRect?, skip? }` (`text` and `gateHint` may be functions: `tutTick` re-renders them; `skip` drops a branch from the step counter too, since v2.6.186). Progress persists in `conv.tutDone` (section-level). Entry: `#btnEmptyTutorial` on the welcome dialog + a ☰ → Play… item → `openTutorial()`. **Deck Lab and the lobby begin on the welcome screen** with their entry button highlighted (`tutShowWelcome()`); a following step's `onEnter` opens the view — placed there, not the highlight step's `onExit`, so **End** does not open it. **End/Esc** route back to the welcome screen via `tutCancel()`. **Classic gameplay (3a/3b)** runs on a live **L4 free-board** table, so its board steps use `freeInteract` (coach-mark: hide all fences + the hole, show only the non-blocking ring) and `ringRect` (frame several elements at once, e.g. all face-down vampires); **in L4 the dock handle is `#l2dock`** (the old `#handTab` was archived to `kodarkivering.md` in v2.5.11), and a **dragged** crypt card lands in `ready` face-down while a **double-click** sends it to `uncontrolled`. `tutQuickClassic` auto-seats a 2-player Classic Tournament game (from saved decks) when a `classic-*` section is launched with no Classic table up. **Tutorial-game persistence (two layers):** the Classic tutorial table is mirrored to a shared key `TUT_GAME_KEY='elysium.tut.game'` (flag `tutGameLive`, set in `tutStart`, cleared in `startHotseat`) on every change via `scheduleSave` — independent of the autosave mode, fully separate from `saveKey()` — this is the "latest mid-step" state `tutQuickClassic` falls back to. **On top of that**, each `classic-*` chapter also gets its own **entry snapshot** at `tutChapKey(secId)='elysium.tut.game.'+secId`, captured once in `tutStart()` the first time that chapter is reached and never overwritten (`tutGameSnapshot()`/`tutGameResume()`) — these are the "repeat this section from its start" checkpoints the tutorial picker resumes from when you relaunch an already-completed chapter. `tutCancel`/`tutEnd` (End tutorial / Esc) clears only `TUT_GAME_KEY`, deliberately **keeping** the per-chapter snapshots; only `tutResetProgress` clears both. Trade-off (documented in code): a resumed board restores card-for-card exactly, but `startHotseat` always resets the turn counter to turn 1 / VP to 0 on rebuild. To extend it, follow SKILLS.md → **"Add a tutorial step or section"**.

## Key rules to respect

These are hard-won invariants. Violating them causes subtle bugs.

### State pipeline

- Never inject non-card objects into `state.cards` / `state.zones`.
- `pubInv(pubXform(x)) === x` exactly — trust this identity, don't add correction fudge.
- Victory points are clamped 0–10 in 0.5 steps, same on client and server.
- Seating is turn order; predator = previous live seat, prey = next.

### TDZ discipline

`let`/`const` declarations do not hoist. Variables declared early in the script (e.g. `conv`, `net`) must be declared before their first call site. `function` declarations hoist, but `let`/`const` do not. A `typeof` check does **not** save you — it still throws in the TDZ.

### CSS rules

- CSS variables set via class rules do not reliably reach `position:fixed` elements through stacking contexts. Set them on `:root` via `document.documentElement.style.setProperty()`.
- CSS `display:flex` (or any explicit `display`) overrides the HTML `hidden` attribute. Add a matching `[hidden]{display:none}` rule.
- `transition: all` + per-frame JS `left/top` = glide-and-snap-back. Restrict transitions to visual props only.
- Elements whose visibility depends on JS state should start `display:none` in CSS and be revealed by the script (avoids flash during HTML parse).

### Panel (aside) defaults per view

Every `enterXxx` function declares the card-viewer panel's default state for that view. Always use `persist=false` so the user's saved preference is not overwritten by a view transition:
- `enterL0`, `enterL3`, `enterL4` → `setAside(true, false)` (collapsed — the panel would waste space in these views)
- `enterL2` → `setAside(false, false)` (open — the panel belongs in the column view)

If you add a new view entry-function, decide which bucket it belongs to and add the call. A missing call leaves the panel in whatever state the previous view left it.

### Drag & scaling
- **Touch gesture surfaces (v2.5.39):** every gesture start carries `!e.isPrimary` + the one-gesture guard (`drag||tdrag||pileDrag||mq||giveDrag`); movement thresholds are `e.pointerType==='touch'?10:5` px; `#board`/`.card` own `touch-action:none` (in-board scrollers stay native — evaluation stops at the nearest scroll container — with `pan-y` declared on `#dockLogList`/`#statsPanel`); `body` has `-webkit-touch-callout:none` **and** `input,textarea` restore it. New touch behaviour branches on `e.pointerType`; new touch *presentation* on `body.touchui` — never mix the two gates. Long-press is the ONLY context-menu path on iOS: keep new interactive elements reachable by it (don't `stopPropagation` on `pointerdown` capture, and give bespoke gestures a `pointercancel` cleanup so the engine can tear them down). **Any press-and-hold control (v2.5.40+) uses `bindHold` (never a bare click+interval), joins the engine skip-list, and — replace-not-wrap — removes the old `click` handler it supersedes.**

- Any element scaled at placement must use the **exact same scale expression** during drag: `(l2pub.on ? l2pub.s : 1) * (l4on() ? L4_CARD_S : 1)`.
- Hit-testing must also use the visual scale, not the L2 base scale.
- A read of a token's position must happen BEFORE `removeEdgeToken()` — removing first returns null.
- `tok.x/tok.y` is stale during a drag — derive the live drop position from `d.x/d.y`.
- **Pile drag (ghost) and card drag (element) have separate dock-close paths.** Pile-zone cards are `.inert` in the dock, so the card-drag path never runs for them. Pile drags need their own `setL2Dock(false)` at `started=true`, their own dock-reopen logic on hover-bottom, and their own dock-area guard in target functions.
- **Pile drag ghost scale must be set AFTER `setL2Dock(false)`** — the dock-close triggers `setCenterFrameA` → `l2pub` update. Setting scale before uses stale `l2pub.s`.
- **Pile drag drop coordinates must use SCALED card dimensions in L3.** The `onUp` handlers compute drop position as `cursorX - halfCardWidth`. Use unified `_s = l2pub.on ? l2pub.s*(l4on()?L4_CARD_S:1) : 1` for both offset and clamping.
- **`cryptDragTarget` must check L4 BEFORE uncontrolled.** In L4, `#z-uncontrolled` is invisible but retains a valid bounding rect — checking it first causes false hits on the free board.
- **CSS `translate` transitions freeze mid-animation when `transition:none` is applied.** `.handhover` sets `translate: 0 -26px; transition: translate .14s`. Removing `.handhover` starts the transition. Adding `.dragging` (`transition:none`) in the first pointermove freezes the computed translate at an intermediate value (e.g. -13px). The card is visually 13px above its transform position. Fix: `el.style.translate = 'none'` immediately after `el.classList.add('dragging')` — instant with `transition:none` active, aligning visual position with transform coords.
- **`.handhover` must not be re-added to a dragging card.** The board's `pointerover` listener adds `.handhover` to hand cards. During L4 dock-defer drag, `l2dockopen` is still true, so the listener would re-add it. Fix: `!el.classList.contains('dragging')` guard on the handhover condition.
- **`pointerup` must `await dropCard` BEFORE removing `.dragging`.** Removing `.dragging` first restores `transition: transform .42s` before `place()` runs. The box-shadow transition (`0 16px 30px → 0 2px 6px`) then creates a perceptual "card sinks ~16px" illusion. Fix: `async` pointerup + `await dropCard(c,d)` so `place()` runs with `transition:none` still active; only the shadow fades on release.
- **Dock→board scale transition: use a fixed 50% centre-pin, not `regrabAtScale`.** `regrabAtScale` preserves grab fraction (e.g. 70% of full card → 70% of scaled card = cursor near bottom). For dock exits, set `drag.ox = s*CW*0.5; drag.oy = s*CH*0.5` directly — cursor always at card centre through drag and placement, at all scales.
- **Ghost card `translate(-X%,-Y%)` percentages are relative to the element's CSS box, not the visual scaled size.** `translate(-50%,-60%) scale(_s)` gives cursor position `0.1/_s + 0.5` from ghost top. At _s=0.2 that's 100% — cursor below the card. Drop calc uses 50%. Fix: `translate(-50%,-50%)` → cursor fraction = exactly 0.5 at all scales, matching the drop calc.

### Naming

- Player-facing terminology: **Classic**, **Structured**, **Normal**, **Helicopter** — never internal labels like L0/L2/L3/L4.
- Ellipsis (`…`) in menu items signals "opens a submenu". Leaf actions (Settings, About) do **not** get ellipsis.
- `influence()` for crypt draw (handles pool cost + phase counter), `drawCard()` for library draw. Never swap them.

### Serialization

- The serialization format is dual-purpose (save + wire). Keep new state forward-compatible.
- `VERSION` is informational on load (no hard gate), so version bumps are save-safe.
- **Versioning is major.minor lockstep (as of v2.5.30):** bump **both** client (`elysium-vtes-bord.html` `const VERSION`) and server (`elysium-server.js` `const VERSION`) on the **same major.minor**. For a client-only change, bump only the client patch (e.g. 2.5.30 → 2.5.31) and ship just the client. The server's `verMM`-based `vWarn` keeps a client-only patch bump silent (no restart); bump both when the server code or major/minor changes. (v2.5.26–2.5.29 were strict lockstep with an exact-match server `vWarn`; v2.5.30 relaxed it to `verMM` so client-only patches no longer force a restart.)

### `clearTable()` path

Shared by hotseat, solo, and online modes. Fixes landing there apply universally. All game-teardown paths must enter L0 (the clean felt surface).

### KRCG integration

- Use `cardImageNames` Set (primary names only) for image sync checks, not all `cardInfo` keys — aliases cause ~1500 spurious 404s.
- KRCG discipline names come in two formats: trigrams for old (`"dom"`), full names for new (`"oblivion"`). Index both in `cardTags()`.

### Debug ring buffer

`dbg(tag, e)` — pushes an entry to `_dbgBuf` (64-entry ring, oldest dropped). Used as the catch handler throughout: `catch(err){ dbg('mpOnMsg', err); }`. Zero output unless `conv.debug` is `true`.

`elysiumDbg()` — dumps the buffer to the browser console (newest last). Call from DevTools: `elysiumDbg()`. Also exposed on `window.elysiumDbg`.

`conv.debug = true` — enables live `console.warn` output on every `dbg()` call.

In the sandbox you cannot call `elysiumDbg()`, but you can inspect the ring buffer via the test harness if needed.

### Breadcrumb comments

Self-inflicted assert traps: breadcrumb comments (e.g. `// PARKED -> kodarkivering.md`) must not contain the exact identifier strings being asserted absent.

## conv settings reference

The full `conv` table (all fields with types, defaults, and descriptions) lives in **`elysium-project-context.md` → "conv — local settings reference"**. The current fields are (check the code's `let conv={...}` at ~line 1805 for the authoritative defaults):

`cardDB`, `poolToPredator`, `autoLock`, `anim`, `animSpeed`, `drawClick`, `pco`, `pcoNeutral`, `qrView`, `l3shape`, `l3collapseOusted`, `cardTip`, `defaultView`, `sfxVol`, `sfxIndiv`, `tournament`, `edgeToken`, `poolPlayerColor`, `hoverPreview`, `imgFmt`, `imgCache`, `jsonSync`, `imgSync`, `showWelcome`, `debug`, `tutDone`.

The authoritative defaults are in `let conv={...}` at ~line 1813. The full table with types and descriptions is in **`elysium-project-context.md` → "conv — local settings reference"**.

## VTES glossary

| Term | Meaning |
|------|---------|
| Methuselah | A player |
| Pool | Life total; 0 = ousted |
| Crypt | Vampire deck | Library | Everything-else deck |
| Minion | Vampire or ally in play |
| Uncontrolled | Crypt cards drawn but not yet in play |
| Bleed | Core attack: reduce prey's pool |
| Prey / Predator | Next / previous in turn order |
| Oust | Elimination; predator gets +6 pool, +1 VP |
| The Edge | Contestable token; adds to bleeds |
| Torpor | Incapacitated vampires (not destroyed) |
| VP | Win condition |
| Phases | Unlock → Master → Minion → Influence → Discard |

For rules: **vekn.net/rulebook**. For card data: **static.krcg.org**.

## Collaboration style

- **Communication in Swedish; code, UI, and docs in English.**
- **Deliver fully realised proposals** — build the whole thing, then let the developer respond. Don't pause for incremental approval.
- **Use creative latitude.** Independent creative judgment is welcome.
- **Be honest, not flattering.** Verify, don't guess. If something is unverified (runtime, visual, online behaviour), say so explicitly.
- **End with honest caveats** — flag exactly what is left for live testing.
- **Sweat the details.** Variable scope, visual timing, serialization design, edge cases.
- **Don't relitigate dismissed ideas.** Check `kodarkivering.md` before re-proposing.

## Living documents protocol

Three companion documents are maintained alongside the code:

1. **`elysium-project-context.md`** — full architecture, file reference, function index, conventions. The deep-dive companion to this file.
2. **`elysium-learnings.md`** — version-by-version technical learnings, pitfalls, collaboration notes.
3. **`elysium-session-journal.md`** — design history: why decisions were made.

**Protocol:** Read the latest **project-context + learnings + session-journal** before starting work. Update all three (+ bump the version constant) after each implementation.

**The public repository (27 Nov 2026):** no chat quotes and no names of private persons in a file, a commit message or a
PR text; the owner is named by role and a decision is written in our own words (a line a change touches is new text).
`python3 tools/public-scan.py --diff origin/main` before a PR; CI runs it on the PR's added lines. The records before
27 Nov 2026 are frozen in the private data repo (`docs/history/README.md`). Keep the release entries above short: this
file is loaded whole into every session.

## Test suite reference

| Suite | Command | Assertions | What it guards |
|-------|---------|------------|----------------|
| Client logic (also the load gate) | `node test-client-logic.js` | 16 | Loads the REAL client via `elysium-test-harness.js` (catches runtime ReferenceErrors); serialize/restore, pubXform/pubInv inverse, buildPub hand-secrecy, restoreGame defensiveness, baseView, debug ring buffer, mpOnMsg routing, keepLog guard, state-contract depth |
| Server dispatch + rate-limit | `node test-server-dispatch.js` | 5 | `handle()` / `GAME_HANDLERS` routing; per-room vs per-IP password-fail throttling (tunnel loopback isolation) |
| Server integration | `node test-2a.js` … `test-2g.js` | ~195 | Rooms, auth, hidden piles, relay, saves (requires running server) |
| Crypto | `node test-client-logic.js` (v2.6.173) | in the client suite | SHA-256 (FIPS 180-4), HMAC (RFC 4231), PBKDF2 (RFC 7914) vectors and the AEAD against Node's primitives both ways -- `test-crypto.js` was named here but never reached the repo |

## Client error telemetry (B-54)

- Endpoint: `POST /client-error` (srv-2.6.25+). Log: `DATA_DIR/elysium-errors.log` (JSONL),
  rotation at 1 MB → `.log.1`, total guard 4 MB. No IP is ever written.
- Client gate: `conv.errPing` (default true; the Settings row that begins *When something goes wrong in the program*),
  for crashes and for the policy's reports. Neither names a player or a room (`errMask`, v2.6.198).
  Explicit reports (☰ → Report a problem) bypass the gate — the consent dialog IS the opt-in — and keep the names.
- Read the log:
  `tail -20 /path/to/data/elysium-errors.log | jq -r '[.ts,.kind,.ver,(.msg//.note)]|@tsv'`
- Version histogram (spot stale cached clients after a deploy; since srv-2.6.27 report rows inherit `ver` from `summary` — earlier report rows show `?`):
  `jq -r .ver elysium-errors.log | sort | uniq -c | sort -rn`
- Crash hotspots: `jq -r 'select(.kind=="crash") | .msg' elysium-errors.log | sort | uniq -c | sort -rn | head`
- The ring in each record is the last public game-log lines, 10 for a crash and up to 200 for a player's report
  (HTML-stripped, chat and private lines excluded at the client) — read it bottom-up as "what happened just before".
- A record lives for at most 60 days (srv-2.6.58, `errSweep`).
- The server self-reports: uncaught/unhandled process errors append `kind:'server'` rows to the
  SAME log (survival semantics unchanged — log and live on; snapshots + systemd escalate).
- Pull the log from any browser: `https://elysium.cards/client-errors.txt?key=<admin-pass>`
  (`&dl=1` downloads). URL-encode special chars in the key (`#` → `%23`).
- Maintenance window: `https://elysium.cards/admin/maintenance?key=…&on=1&hours=4&msg=…` arms
  (persisted, auto-expires; re-arm = re-broadcast reminder), `&off=1` clears, bare `?key=` =
  status JSON. Create pauses (admin connections exempt); rooms get `t:'sys'` notices.
- Daily digest: `elysium-error-digest.js` on a systemd timer posts counts to Discord; `--dry-run`
  rehearses (with `--details`: what the records say, on the server's own screen), `--mark-only` initializes the watermark, `--min N` is the storm-alarm mode.

## External resources

| Resource | URL | Usage |
|----------|-----|-------|
| KRCG card images | `https://static.krcg.org/card/{name}.{fmt}` | Card art (JPG/WEBP) |
| KRCG card database | `https://static.krcg.org/data/v5/vtes.json` (+ `data/v5/expansions.json`); since 8 Nov 2026 KRCG's default `data/vtes.json` is the same dump, and the frozen v3 file is `data/v4/vtes.json` | Full card data (v2.6.168: the v5 dump; v2.6.174: the default path is a second way to it) |
| KRCG SVG icons | `https://static.krcg.org/svg/{type}/{name}.svg` | Clan/path symbols |
| VDB deck import | `https://vdb.im` | Deck lists |
| VTES rulebook | `https://vekn.net/rulebook` | Official rules |
| Dark Pack | Paradox Interactive | Licensing agreement (non-commercial fan project) |

## Tutorial system (app-5.js, `tut*`)

A guided, mobile-game-style tutorial over the OFFLINE game. Sections in `TUT_ORDER`/`TUT_SECTIONS`; each `{name,desc,steps:[…]}`. **Step shape:** `{id,target:()=>el,text,place:'top|bottom|left|right|center',advance:{on:'manual|click|event|predicate',name?/test?/match?},gate?:()=>bool,gateHint?:string|()=>string,onEnter?,onExit?,freeInteract?,ringRect?:()=>rect,avoidRect?:()=>rect,skip?:()=>bool,menuHi?:[labels],hiNav?,clickThrough?,orContinue?}`.

- **Gating:** `gate` greys Continue (polled in `tutTick`); gate on a persistent STATE, or **latch** a flag for transient actions. `gateHint` may be a function (live text). All gated steps must be `freeInteract` so clicks reach the board.
- **freeInteract** = coach-mark (no dim/block; ring on `target`/`ringRect`). `skip` opts a step out in `tutGo` (clean branching).
- **Bubble:** draggable (`tut._bubblePin`/`_bubblePinIdx`, auto-released on step change); `tutPlaceBubble` does collision-avoidance + `avoidRect` + a dodge list; `tutArrow` aims the `::after` arrow at the target from the bubble's FINAL position via `--tutArrowX/Y`.
- **Highlights:** `menuHi:[…]`→`.tuthi` on `.mi` rows (exact text match); `hiNav`→`.tutBtnHi` pulse on `#tutEnd`/`#tutNext`. Clones during the tutorial render via top-level `#cardFxTop`.
- **Helpers:** `tutFaceUpVampObj`, `tutVampSelected`, `tutVampsOnFelt`, `tutFaceDownVampRect`, `tutDockRect`, `tutCryptOnBoard`.
- **Sections (TUT_ORDER):** `introduction`, `decklab`, `lobby` ("Start a game"), `classic-intro` ("Table overview"), `classic-crypt` ("Crypt & influence", 11 steps), `classic-play` ("Playing cards & minion actions"), `classic-interact` ("Interacting with opponents" — targeting, simulating a reaction, the Played tab; not a stub, has its own step list), `structured-intro` ("Structured table" — advanced: guided zones, phase helpers, 5-player navigation; 30 steps; launches from the welcome screen through the lobby with Fill Table).
- **Before touching any z-index** read `elysium-learnings.md` → "Z-index / stacking layer map".
