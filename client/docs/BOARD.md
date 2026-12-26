# BOARD — what is open in the client half

*One list since 22 December 2026 (client v2.6.195; W1 is done since v2.6.196, W2 to W8, W15, W20 and W41 since v2.6.197, W9, W10, W11 and W13 since v2.6.198, W14, W16 and W17 since 23 December, W45 and what the look at the finished work found in v2.6.199, W29 to W35 since v2.6.200, W42 since v2.6.201, W19, W26, W27 and W36 to W39 since v2.7.0, Q8 to Q15 since v2.7.2 to 2.7.4, W21 to W23 since v2.7.5, most of W28 and W53 since v2.7.6, Q27 since v2.7.7, W43, W44, W46 and W47 since v2.7.8). A point is added here and nowhere else, and its line is deleted when it is done; the journal tells how.
Its number is its name and is never used again. Every line was held against the code of v2.6.195 when the list was made; what only a browser, a phone or the
box can answer says so. The bot half keeps its own: the work in `bot/docs/BOARD.md`, its questions to the owner in the O-lines of `bot/docs/RULINGS.md`.*

## 1. The order
The owner, 22 December: the three reviews (#123, #124, #125) first, in a session of their own; then this list; then UI and UX, and the bots. #127 and #130 are on `main` since
23 December. (The client's gates were red on `main` from #130 until v2.6.196, which took its guide and its four new lines in.)

**Beside it the bot half takes the cards and leads the shared plan (#128).** The two do not meet: 3.1 to 3.3 are in `client/` and in the server, and the plan is the bot half's files
and `planning/`. Our last reading of the plan is its section 7.8 (23 December). Of the two things of ours that stood before its second wave of cards W27 is done (v2.7.0), and the page asks the rows of W28 (v2.7.6; what is left stands there). The card file is read since v2.7.5; what is left of W40 is one reading.
**Two chats, two sets of lines (23 December):** the one that carries out #128 has W19 to W28, W36 to W40 and W50 to W59, and releases v2.7.x; the other has W29 to W35, W42 and on, saves, lines and UI, and goes on from v2.6.199. `client/elysium-rules.js` stays ours: whoever finds a fault in it sends the case that fails.

## 2. The owner's to decide
A recommendation stands beside each, so a yes is enough. None of it is built.

**UI and UX.** Q8 to Q15 were built on 23 December as they were recommended: the table, the hand and the Stage's row in v2.7.2, the first game, the sign in the tab, the results and the finish in v2.7.3, the phone in v2.7.4. What is left of them is taste:

| | The question | Recommended |
|---|---|---|
| Q29 | A first visit gets Lite, but not Lite's own three settings (animations and outlines hidden, no sound), so the Settings say *Lite mode (custom)* before anything has been touched. Which of the two is meant? | Keep the animations and drop the three settings |
| Q30 | Shall the light in the hand (what can be played now) also mark the cards on the table that can be used now? | Not before somebody has played with it for some evenings |
| Q31 | A server that has KRCG's `vtes.json` in its own `images/`: shall its page read that one before KRCG's? A table without internet begins at once; today's box refreshes its copy by hand once a quarter, so new cards would come late there | No: KRCG first, the server's own when that fails, as now |
| Q32 | At one screen a player who gives up is ousted, and the predator gets the victory point and 6 pool, as online. The rulebook knows only the withdrawal, after the library is empty, and that pays the predator nothing | Leave it as it is |

**Smaller, from before.**

| | The question | Recommended |
|---|---|---|
| Q16 | An automatic checkpoint at each turn's start, for the host to go back to (a player's wish, November) | It stands on the saves, which hold since v2.6.197 |
| Q17 | Remember the tempo a player chose last, for the next table | Yes, small. A table with bots starts turn-based since v2.6.178 |
| Q18 | May anybody at an online table resume the bots, or only the one who held them? | Leave it: *It resolves* resumes them for everybody |
| Q19 | *Randomise seats* for the host in the lobby (the server takes part) | Yes, small |
| Q20 | Chat history for a player who reconnects (the server would keep the last lines) | Not before somebody asks |
| Q21 | Enforce the page policy that only reports today (security plan 1) | When a report has been seen to arrive *and* a week has been quiet; a quiet digest alone proves nothing. One use would end with it: a page from one server at a table on another (*Local server*, by its address) needs `connect-src` to allow that. Such a page asks its own server for nothing but its files |
| Q22 | Google's two font families: host them ourselves, about 200 kB, or leave them (security plan 10) | Together with Q21: it takes two foreign hosts out of the policy, against the wish for no files of others at the root |
| Q23 | The server's passwords from a file instead of the command line (security plan 11) | Low: it matters only on a machine that others log in to |
| Q24 | Who reads the code from outside (security plan 3)? | The packet for it is there since v2.6.200: `elysium-security-map.md`. Somebody who has built none of it, for an evening |
| Q25 | The README's list of what the licence does not cover | To be read through once |
| Q26 | After a reload at an online table the start card offers *Resume*, which opens this browser's copy by itself, and the way back is *Join game* and *Join room*. One button there, *Back to your table*? | Yes, small: the tab knows the server, the room, the name and the seat, and since v2.6.197 the seat comes back without a question |
| Q28 | A host whose page is open and whose player has gone: in that turn nobody else can pass or oust. A lost connection is taken care of since v2.7.7, this is not. A word of all the others? | Not before somebody has met it. A computer that falls asleep loses its connection, and then the role goes on |

## 3. The work

### 3.1 Save, restore and undo (#123)
Done: 01 in client v2.6.196, 02 to 09 and what the cross-checks added in v2.6.197 with srv-2.6.57, built on the owner's five decisions of 22 December (the journal has them). The one that was *for now*, a table shared on one screen, is saved since v2.6.201. What is left:

| | |
|---|---|
| W48 | **Bots do not come back into a running match.** They play in the window of the player who added them; when that is closed or loaded again they are gone, and the host passes for them by hand. Since v2.6.199 the browser asks before such a window closes, and who comes back reads which bots are gone. To seat them again takes both halves: a seat whose hand is sealed with the room's word, and a bot that can take up a board it has not seen from the start. At one screen v2.6.201 writes down a bot's whole mind and wakes it again (`icePack`, `botThaw`), which is one way to the second |
| W49 | **Somebody else's card burns to the wrong ash heap.** A card that another player has put on one's vampire, sent *To ash heap* by the vampire's player, lies in that player's ash heap (its owner's own *Burn to my ash* does it right). It takes a message to the owner, as a card given has. There it has no owner's name either: a player who holds such a card, is ousted, is taken back by the host and ousted again shuffles it into their own library (found by the random games of v2.7.8, old) |

### 3.2 What the page promises (#124)
Done in client v2.6.198 with srv-2.6.58: W9, W10, W11 and W13, on the recommendations for Q6 (the word *anonymous* goes, and names are replaced) and Q7 (the digest posts counts). What is left:

| | |
|---|---|
| W12 | The server refuses frames without a mask (S5, security plan 5). Waits for the owner's look in the box's journal; the two commands stand in the plan |

### 3.3 Release and operations (#125)
Done on 23 December: W14 (the watchdog says how far behind the site is), W16 on our side (the check `client-gates` reports on every pull request) and W17 (how files reach the box: runbook §1b). What is left is the owner's, in one sitting:

| | |
|---|---|
| W18 | *The owner, at the accounts and the box:* the list in the runbook, §8 (T2 to T5, the webhook that tells of a red watchdog, `client-gates` as a required check beside `bot-gates`, and five things that our documents say and only the box can confirm). The answers stay with the owner; what the documents say wrongly is corrected afterwards |

### 3.5 Cards and the Stage

- **W24 What stays the player's on some twenty cards**, one sentence of each. (Hand sizes that count something, and *has to*, are read since v2.7.5.) *A second object or a choice after
  the first:* Blind Spot, Haqim's Law: Judgment, Blessing of the Beast, Power of All, Determine, Target Vitals, Claiming the Body, Fractura. *Who may block or whom it is at:*
  Blessed Audience (asks everybody, not only predator and prey), Follow the Alpha. *Lent or changed abilities:* Phagian, Azaneal, Mata Hari's masters, Mask of a Thousand
  Faces, Empowering the Puppet King [DOM], Edge of the World, Nest of Eagles. Gratiano's second ballot. The card file has most of it in `play` lines (`aim2`, `play`, `level`), which the page does not take from it yet.
- **W25 Smaller:** 53 of 642 targets have words the engine does not know, and the player is asked. The window after an action is open for 30 seconds, which is a guess. A discount
  one locks or burns something for is not taken off. A card that is replaced when its vampire is a liaison waits for the player's word. Eyes of the Wild's later intercept for 1 blood is *By hand*.
- **W55 What a card in play still leaves to the player** (v2.7.5). *The file has it in words:* a condition or a moment nobody at the table can judge is asked, and a sentence that no word of the
  file says stays under the Stage until *Done*. *Known words that it says and does not do:* what the player picks (`pick`: a Discipline, a clan), `level`, `until`, `unless`, a circle; and a second limit (a hunting ground has two, a line holds one). *Asked, since nobody at the table can see it:* what happened in a combat (`did` knows the actions that are over and the cards that were played, not the rounds), what a strike is made with, whether it was dodged, what kind of damage it is, how somebody has voted, what a card was played on.
  *Asked of the file since v2.7.10:* what is forbidden (`cannot`), what costs more or less (`cost`), as whom one may play a card (`play`), Disciplines and capacity that a card gives, what a strike becomes, what somebody has to do (`node playtest/bans-sweep.js` holds every such line to it). Left of these: a card that is played from under another card or out of an ash heap (`play` with `from`: The Erciyes Fragments, Mokolé Blood, some eleven lines), a card that cannot be burned (Living Wood Staff), and an additional price of a press, of healing and of the unlock phase, which is said and not taken. *By hand:* what is shown from a hand, a card out of another Methuselah's library or hand, whatever changes on another **person's** board (a bot's is changed by the table's word), and a use that changes what a strike does to somebody outside the combat. *By itself, and not said yet:* what comes of a card as somebody plays it (`asPlayed`), and what falls on a
  bot from a card that this bot does not know; a retainer's damage that hangs on the range is said and not counted.
  *What lies on what:* the table hangs every card on the minion itself, so where two cards on one minion both put cards face down on themselves (Blessing of the Beast, Gift of Proteus, Mokolé Blood) nobody can say on which a face-down card lies, and the page says nothing of the one that would burn without any. *Conviction* that a played card or a successful action costs is burned by hand
  (a use burns it, and asks which where there are several kinds). *Zip Gun* refuses ammo in the rules file, and an ammo card names no target on the page, so nobody is told.
  *Which cards lie in a pile:* how many there are in a library, a hand, a crypt and an ash heap is counted; which ones (the vampires in an ash heap: Yong-Sun, copies of one card: Glutton) is asked. A card on a weapon hangs on its minion, so what it adds to that weapon's damage (Blood Tempering) is not counted.
  *Across two releases:* a use is noted with its line in the card file; a match that is taken up again under another card file does not recognise what was used before (once each game, once while it lies there), and offers it again.
- **W54 The reader of the texts says a wrong number on seven cards**: Bonecraft [VIC], Disarm [POT], Preternatural Strength [POT], Heroic Might [POT], Jackal [ANI], King's Favor and Stealing Years (what a
  superior level adds *as above*, and a number with a condition). The card file goes first since v2.7.5, so it shows only on a page without the file.

### 3.6 The shared plan (#128), the client's steps

| | |
|---|---|
| W40 | **What we have promised the card work** (plan, 7.8). The files, the lists and the reading page are in v2.7.5; `playtest/inplay-pool.js` counts the questions. Left: thirty cards read against their text, in round 3 |
| W28 | **What is left of the page on the rows of the rulebook** (`SPEC-B-rules.md`, 6.4: which function asks which row). Since v2.7.6 the page asks all of them but 14 (who holds a minion on loan: the page has to keep who had it for good, and until when). Also left: first strike (row 8 has it, the counters have one pair at a time), a target that changes hands in the middle of somebody else's action (`act.now`), a contested card beside a bot (row 16; a title is contested with bots), 3 pool for a scarce vampire as it comes into play (row 17), a printed price for a group that section 12 has no line for (Hafsa's Camarilla vampires, Sergio Bueno's counters: the player is told, a bot is not, and the line needs the bots' reader first), votes that a referendum gives to one Methuselah and not to a vampire (Trumped-Up Charges), a strike that cannot be dodged for what it is made with (Elihu, with a melee weapon: the counters do not say it), a second copy of a card that puts a price on an attempt in the same action (its line is the first one's again, and nobody can tell a copy from a line said twice; one minion plays a modifier once in an action, so it takes two minions). Later steps: the deal and the draws (7), results against people (9) |
| W50 | **The rest of the relay into the core** (`SPEC-D-relay.md`, steps 2 and on): `tally`, `ctrl`, `give`, the piles, the turn. `log`, `say`, `chat` and `logTo` went over with v2.7.0. Each step holds the server, the bridge and the core side by side to the same fixtures (`test-core.js --before`) |
| W51 | **What the play event does not say yet** (`SPEC-C-play.md`, section 11): a strike (`pair`), a referendum's terms as facts, what is chosen for an effect that waits for a later moment (a block, the end of the turn), and which one of several *may* clauses of a line was declined (`x` says 1 or 0 for all of them together) |
| W52 | **An event waits for a line.** An `over` or a `fight` that no line of the player's own says goes with the next one they write, which may be a phase later. If a bot is held up by it, a page could send the field with an empty line -- which both halves would have to agree on |
| W56 | **What a played card still only says** (v2.7.9, most of it done with v2.7.11; `node playtest/effects-pool.js <vtes.json> --play 7 --list told` names every line). 3,894 effects of played cards: 2,969 are done, 722 said in the card's words, 36 asked, 125 have no moment on the tool's table. What is left are single cards, each of its own kind, by how many tournament decks since 2015 play them. *Damage outside a strike that its side may prevent:* Breath of the Dragon 45, Pulled Fangs 33, Outside the Hourglass 16, Burst of Sunlight 12; all damage of a combat as aggravated, whoever strikes: Domain of Evernight [tem] 31. *What the other side's minion gets for the combat:* dearer combat cards (Terror Frenzy 51), strength (Drawing Out the Beast 44), a press (Dive Bomb 13), less intercept for whoever has a counter (Sense the Sin [DAI] 72: this page counts it for its own, a bot does not). *A strike that steals a weapon:* Fast Hands 27. *If this action is blocked, there is no fight:* Mind of the Wilds 23, Stone Travel [MYT] 22. *Somebody else's ash heap:* Trochomancy 52, Shroud of Decay [OBL] 43, Psychophagia 14, Daemonic Possession (the page offers a ready minion where the card means a burned one). *A cost made less:* Alastor 30 (half, for an equipment out of the library), Inner Essence 13. *Vampires of others, and what they are:* Taunt the Caged Beast [ANI] 20 (two of them fight), Chameleon 20, Patsy 12 (a title goes), Spirit Marionette 15 (whom it must bleed). *What the card leaves to every Methuselah:* the vampire whose capacity each of them gains (Ancient Influence: the terms give the others the loss alone), Kindred Segregation 16, Kaymakli Nightmares 14, Amici Noctis 14; a look into all hands: Pulse of the Canaille 18. *The next card that would do something, cancelled unseen:* Two Wrongs 16. *At a bot,* since it hears no such line yet: votes that one makes its vampire abstain from (Telepathic Vote Counting [AUS] 20) and a ban on the cards it may play; what each needs is written to the bot half (`handoffs/REPLY-to-bot-2026-12-25-v2.7.11.md`). *Bans:* fifty-one cards still say one in words, most of them damage that cannot be prevented by one Discipline's cards (Soul Burn, Personal Scourge) or something with *if this action is blocked* in front (Ni Dieu ni Maître). *Asked rather than done:* a vote less for every titled vampire at the table (Eat the Rich 64), all damage after the first of a round (Flesh of Marble 50), whether the other one is on the Red List (Big Game 28) |

### 3.7 Small, and the rest of the security plan
The plan's items 2 to 4 went with v2.6.200; what is left of it is Q21 to Q24 and W12.

| | |
|---|---|
| W60 | A bot can wait for a word that the table no longer asks for: its action is over at the table and not at the bot (12 waits of more than eight seconds in 1,754 turns at one screen with a careless player). Since v2.6.201 the Stage offers a way on; each cause is still to be found, some of them in the player's own doing |
| W61 | A block's counter that is closed and opened again in the same attempt forgets the stealth that was played while it was open |
| W62 | At one screen: two people vote within 3.5 seconds, and then a bot's message arrives that was written before both. The first one's votes are lost (constructed, not seen in 276 referendums) |
| W63 | Tab walks out of an open dialog into the page behind it |
| W64 | The tour's list keeps a basic chapter locked until the one before it is done. Each chapter lays its own table since v2.6.200, so the lock is no longer needed; it is the owner's design |
| W65 | The Stage's row grows down when a question has many answers (46 px on the open table), over the uncontrolled cards of the upper seats; with two or three players that is somebody's globe |
| W66 | The tour shows the table with the opened panel, which nobody has as the default since v2.7.2, and it has no chapter for the phone's view (v2.7.4): it shows the big table there and says so first |
| W67 | At one screen with several people a vampire that is diablerised out of somebody else's torpor stays there (only a bot's is burned), and the next player in the chair can be asked about the blood hunt (`stgDiablerise`, `stg.hunt`) |
| W68 | Whoever is out at a table with bots has to press once a round for the bots to play on |
| W69 | Undo of one's own take of the Edge leaves it with nobody: it does not go back to whoever had it |
| W70 | New vampires on a Structured board come out in one heap at its left edge |
| W71 | Two bots added in the lobby within a second: the second one gets no seat |
| W72 | The host's three buttons beside a guest in the lobby are 24 × 24 px and 4 px apart, too close for a thumb, and two of them (*to the watchers*, *mute*) act without asking |
| W73 | Two lines that bot v0.7.3 writes when it acts and our table does not write when a person does: `NAME resigns the attempt to block (one block attempt at a time).`, when a bot's attempt is not taken up because another one stands, and `NAME resigns the attempt to block (no answer).`, when the person goes on over a prey that has said nothing: a bot that may block next is never asked (its handoff of 23 December, §1) |
| W74 | Before the game has begun nobody at a table can say a word or read one: the log and the line to write in lie behind the lobby's window. (Who is there, gone or muted stands in its own list, and what the page says in passing lies over it since v2.7.7.) A line to write in, and the last few words, in the lobby |
| W75 | A server that is killed while its disk is full comes back as it was at the last write; the tables are told while it lasts, and only a free disk cures it |
| W76 | A bot does not hear what was said while its line was dead, so now and then a table waits for a bot that never heard the bleed; the host passes for it. The bot has to number its messages: `client/docs/handoffs/REPLY-to-bot-2026-12-23-numbered-messages.md` |
| W77 | After a reload the red *Resume* on the start card leads to this browser's copy of the seat and not to the table; a line there says where to go |
| W78 | A line that stalls for some seconds and goes on without having been found dead brings its words late and without a mark, so a *No block* out of it can answer the next action; and two players who act in the very moment in which a turn passes can have different Stages until the next action |
| W79 | After a crash, or in another browser, a row for something that has befallen a card (*Burn 3 pool*, Fame) and that nobody had pressed yet is gone, and what the cards remember of the turns before begins anew: where one asks about it, the player is asked |
| W80 | Until the red strip comes (15 to 19 s after a line has died without a word) nothing says that a press has not got through |
| W81 | On a server that has a password of its own a host cannot seat a bot online: the page does not send that password on the bot's line, so the server refuses it, and each try counts as a wrong one against the host's address. Old |
| W82 | A page that is loaded again in the very instant in which its action is announced, and is given up for another browser within the second that the way back takes: the table has heard the action, and the server's copy of the board does not have the acting minion locked. Old (found by the loopback at v2.7.11: `f5`, then `other`, at the first message of the bleed); the board would have to go out with what the page says again |
| W83 | **The rules directors' answers between the cards.** Fifty-seven rulings that no card's text gives: who pays when two effects meet, what counts as played, what an action leaves that has been cancelled. Each wants a case that has been seen red, a mend with its case, or a verdict why a program cannot see it; twenty-seven have no case anywhere. A stage of its own, not begun |
| W84 | **A card that burns when its minion changes hands** (The Rack and some twenty-four havens: *burn this card if you lose control of this vampire*). The page asks and does not see it: no word of the table tells a change of control by itself |
| W85 | **Damage by its kind, or by what dealt it.** What hangs on the damage of one weapon or of one kind is asked, or said in the card's words (Dagger, Elie Sansaricq, Smallpox Griet, Violet Tremain, Improvised Flamethrower, the count of Masochism): the lines give the sum, and whose strike it was |
| W86 | **What one page knows and a reload loses at an online table** (v2.7.12): a combat that is queued, what was chosen for the next announcement, a bot's closing that is kept back. The note that the server keeps has no room for another name (SKILLS, *Let a played card do something*, 12); the saved table of one screen has them all |
| W87 | **A card whose aim nobody meets** is offered like any other, at the end of a round too, and is played for nothing. `playShut` does not look for candidates: a filter that it reads too narrowly would forbid what the rules allow |
| W88 | **Strix [STR]**: *the bleed burns no pool* stands in words at the Stage, and the page burns the pool all the same. Spying Mission's line (*is unsuccessful and burns no pool*) is read; this one is not |
| W89 | **The Peace of Khetamon called by Aabbt Kindred** cannot name a bot's vampire in torpor (*there is none*): `useShield` takes the choice of a referendum's terms for a directed action |
| W90 | **Eagle's Sight [AUS]** is not offered when a bot bleeds somebody else: the page asks a card for its moment only where its player may answer the action, and this one makes that so |
| W91 | **What a rival's combat card does to the strength of my minion** (Drawing Out the Beast, Blight, Disease, Song of Serenity) is not on the hands of my combatant: a bot counts it for its own, the page of a person does not. The damage of such a card is taken since v2.7.12 (`hurtNow`); a point that is added to a strike as it is resolved (Twisting the Knife) and one that hangs on what a strike has done (Necrosis, Dagon's Call) are still their player's to say |
| W92 | **A reload while the page holds the table for a card** (`Hold on…` behind a bot's action) loses the card's moment: the bots go on as the line drops (*the holder left the table*), and the page that comes back says `Hold on…` and `Pass` within 0.1 s and offers nothing. Both sides: the bots would have to wait for a holder who is on the way back, the page to remember what it held for (with W86) |
| W93 | **What a third player sees of a bot's action**: the stealth that a bot's bleed of somebody else has is on the counter and not on the Stage, which says it only to the one who is bled |
| W94 | **An action that was cancelled as it was played counts as performed** in the words under the next one: *its second bleed this turn* after Direct Intervention had cancelled the first [advanced:3.5.1] |
| W95 | **A second copy of a crypt card in play is not offered to bring out** while the first is in play or in torpor (`stgOwnCopy`). For Anarch Convert that hides a legal play: its use as it enters play comes before the contest [RTR 20180303]. A double-click brings it out |
| W96 | **Undo of *You lose N pool*** (a bot's bleed that has gone through) leaves nothing on the Stage that says it is owed still |
| W97 | **A guest waits 8 to 13 s for a bot's step** in a combat (*NAME may maneuver*, no button): with a second person at the table the host's bots walk each step at their slow pace (`paceMs` 3100, 4 to 5 s a step), also in an exchange with that guest. In the bot's own tab `stgPace` shortens it for the host alone |
| W98 | **A block that is pressed before the bot's own *Block?* line has come** stood still for 13 s and then went on by itself; the button that moves it on came late. Seen once |
| W99 | **`stg.farFight` is never cleared** (by reading): a counter of a bot in another tab at the damage or later, with no strike on it, is dropped as one of a fight that is over (`stgLateBot`). A page that joins or reloads into a fight standing just there would miss it until the next one |
| W100 | **An aim in somebody's ash heap** (some 17 lines: Emergency Rations, Vulture's Buffet, Trochomancy, Pressing Flesh, Daemonic Possession): the event of the play names no card of an ash heap, so the page that is hit says nothing and whoever plays it has the words. The writer's question (`playWant`) comes first |
| W101 | **What a played card gives for a while at another board** (Enchanting Gaze, Panacea, Summon Spirit Beast) is asked for by hand: that use lies on no table and has no line of its own |
| W102 | **A sum of several, with a choice each time** (Smiling Jack, Constant Revolution, The Gate of Acheron) is done by hand at another board: the event has no word for how many |
| W103 | **What hangs on a strike that nobody has seen dodged** (Oubliette, Loving Agony) is said once the fight is over, and not done: `landOf` knows it while the counters stand, and nobody keeps it |
| W104 | **Numbers that somebody else's card gives my minion for a while** (strength, bleed, hand size) are said in words: `stg.given` would have to take a line of somebody else's. W91 is the same for the strength in a fight |
| W105 | **Two downloads of different days:** a card that the file of my page does not know is promised by whoever plays it (*NAME sees to this*) and nothing is said here. The version of the card file belongs in the roster |
| W106 | **A `Hold on…` among people alone** stops no clock of the page: the page keeps a hold only where bots sit (`hotHoldMark`). What was done too early goes back with the cancel |
| W107 | **A way out beside a bot** (*their controller can burn 2 pool to cancel this card*) stands for 20 seconds, or until the pair of strikes is left, the action is over or another begins. The bot does not wait for it: the page could say `Hold on…`, as it does behind a bot's action (v2.7.12) |
| W108 | **A late cancel that its player takes back** (Direct Intervention behind a deed that was done): the deed stays turned back at the board it was at and nobody is asked for it, and the page of the one who played the card keeps the row *CARD cancels it: put what it did right by hand*. `hisStands` hears only of a canceller that is cancelled |
| W109 | **My page dies within half a second of a deed or of its Undo, and another browser goes on:** the Undo turns nothing back there, or a line of the log is missing (2 of 24 broken games of the reviewer's scene). A line that drops, or a reload, is right |
| W110 | **The words that are left of a card name what has been done already as well** when one sentence says both (Shroud of Decay [OBL]: *Remove 7 cards in their ash heap .. to burn 3 of their pool*, and the pool is paid): a person may pay twice. The seven cards wait for W100 |
| W111 | **Of a person's card is asked whom its line is for** (`playIll`), its kind, its turn and its level, and not the other conditions of the line (the range, a count, *at the end of a round in which ..*). The page that plays it has asked its own player |
| W112 | **A card that its victim cancels by paying, and that says its cost is not paid then** (Personal Involvement): the line says *its cost is still paid*, and it is. `CUT_LINES` knows no word for it in *NAME burns N pool to cancel CARD*: the card's own text has to be asked |
| W113 | **Undo of a counted referendum** gives the pool back to the one who called it and not to another person at the table, and the count said again takes it once more (Domain Challenge: 30, 28, 26). v2.7.12 did the same |
| W114 | **A bot in another tab: *To the strikes* pressed behind its *I have nothing before strikes*** passes over my strike: the damage step stands there, and the bot counts 1. v2.7.12 did the same |
| W115 | **What the closing line and an unanswered row say is longer than it need be**: *burns 1 blood .. is taken back .. burns 1 blood* after an Undo; a row about a card in play that the bot's own line does a second later (The Vessel); a row that stands until its player says so or their next turn is over |

## 4. To try: nobody has

| | |
|---|---|
| X1 | A whole match between people online with the Stage. So far seven single situations, played by a script in three windows of Chrome |
| X2 | Firefox and Safari |
| X3 | A real phone and a touch screen: the phone's view (v2.7.4) has been tried in Chrome's emulation only. Is 84 px of card right for a thumb; what do the keyboard over a chat field, an iPhone's own bars and the battery do? |
| X9 | A real notification, and the dot on the tab's icon, in every browser (v2.7.3): headless Chrome has no notifications |
| X8 | A shared link in Discord itself (the picture and the words, v2.6.200): the tags follow what Discord describes, and nobody has pasted one since |
| X4 | A real mouse and touchpad: Shift + scroll in Chrome on Windows, the right button's events on Windows, a trackpad and Ctrl-click on macOS (with Ctrl as the key, a pinch over a card moves blood) |
| X5 | An online table with bots and the bot ring. The bot half wants the log if a strike that is pressed before a bot in another tab has opened its round is lost there |
| X6 | The tutorial from its first chapter to its last, by a person: a script has walked every step at 1366 × 768 (v2.6.200) |
| X7 | A saved match taken up again by people, each at their own device: a reload in the middle of a turn, a second browser, a line that drops. So far scripts in Chrome and the loopback table, since v2.7.8 with the line cut at every message and the server killed in between |

## 5. Between the halves
- **Asked of the bot half:** `handoffs/REPLY-to-bot-2026-12-22-read-the-card.md`, §2, §3 and §7; seven of the ten points were mended in v0.7.2. Hard Case and a person's directed card action that
  opens no block window have the play event now (`handoffs/REPLY-to-bot-2026-12-23-play-event.md`: how to read it, and an example of every kind). What was asked in #128 on 23 December is answered (#132): their page check holds when a client goes out before them, and the line of W39 is frozen.
- **Theirs to us:** what is left of W40, and row 16 of part B (W28). Their handoffs up to v0.7.3, the two lines without effect and the play event are taken in (v2.7.0).
- **Their questions that wait for the owner** (`bot/docs/RULINGS.md`): O-51 every chat line, O-36 the wait at a contested block, O-52 a master's pool cost, O-15 diablerie by bots, O-28 the history comments,
  O-32 the abstract table's later layers. O-36 and O-52 stand there with a proposal and only want a yes.

## 6. Settled, and held against the code on 22 December
Taken off `START-HERE-CLIENT-CHAT.md` the same day.

| Point | Settled by |
|---|---|
| O-46, a wait for a bot's master | the owner, 27 November: the beat stays as it is |
| O-53, the panel's proposals A, B, C and E | the Stage, v2.6.193. D, a bot that referees, is not built: the side whose word it is says it |
| O-53, no bounce after No block when the acting bot has no modifier | v2.6.194: the client has the bots of its own tables ask about the total |
| O-53, a person is not asked when the polls open | the Stage, v2.6.193 |
| Unlock also unlocked the Toreador a Grand Ball keeps locked; Mind Numb's family | v2.6.194 and v2.6.195, read from the cards |
| On the open table a crypt card's face decides whether it is ready | v2.6.149 |
| Stealth and intercept below 0 | srv-2.6.48 |
| The hotseat gave the bots the names of face-down cards | v2.6.164 |
| A hotseat dropped six of the server's messages | v2.6.195 |
| The canary's checks for the rush line, Priority Contract and its burn; its loud skip | in `test-bot-canary.js` |
| The licence in the download, and PROTOCOL §13 | both stand |
| Chat, hold and answers to a bot's questions at a hotseat | v2.6.96 to v2.6.187 |
| The Unlock button that threw | v2.6.70 |
| A block between two bots stood for 20 seconds; the guide asked for a Structured board | bot v0.7.0 |
| One press for a transfer (a player's wish, November) | v2.6.191 (Shift + scroll, a shortcut). The player has not been asked whether it is enough |

**Out of date, not carried on:** the reminder of the hand size at a drag (cards are replaced for you since v2.6.194, and then there is nothing to ask); the tour's word on the panel's mode
button (the panel is gone); two crash clusters of August in `elysium-core-plan.md`, section 6; whether to tell zero-vtes's maintainer about its page's words on a licence.
