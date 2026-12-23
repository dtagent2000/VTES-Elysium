# BOARD — what is open in the client half

*One list since 22 December 2026 (client v2.6.195; W1 is done since v2.6.196, W2 to W8, W15, W20 and W41 since v2.6.197, W9, W10, W11 and W13 since v2.6.198, W14, W16 and W17 since 23 December, W45 and what the look at the finished work found in v2.6.199, W29 to W35 since v2.6.200, W42 since v2.6.201, Q8 to Q15 since v2.6.202 to 204). A point is added here and nowhere else, and its line is deleted when it is done; the journal tells how.
Its number is its name and is never used again. Every line was held against the code of v2.6.195 when the list was made; what only a browser, a phone or the
box can answer says so. The bot half keeps its own: the work in `bot/docs/BOARD.md`, its questions to the owner in the O-lines of `bot/docs/RULINGS.md`.*

## 1. The order
The owner, 22 December: the three reviews (#123, #124, #125) first, in a session of their own; then this list; then UI and UX, and the bots. #127 and #130 are on `main` since
23 December. (The client's gates were red on `main` from #130 until v2.6.196, which took its guide and its four new lines in.)

**Beside it the bot half takes the cards and leads the shared plan (#128).** The two do not meet: 3.1 to 3.4 are in `client/` and in the server, and the plan is the bot half's files
and `planning/`. Our last reading of the plan is its section 7.8 (23 December). Two things of ours stand before its second wave of cards, W27 and W28; 3.1, which they waited for, is done.
What else we have promised it is W40. `client/elysium-rules.js` stays ours: whoever finds a fault in it sends the case that fails.

## 2. The owner's to decide
A recommendation stands beside each, so a yes is enough. None of it is built.

**UI and UX.** Q8 to Q15 were built on 23 December as they were recommended: the table, the hand and the Stage's row in v2.6.202, the first game, the sign in the tab, the results and the finish in v2.6.203, the phone in v2.6.204. What is left of them is taste:

| | The question | Recommended |
|---|---|---|
| Q28 | A first visit gets Lite, but not Lite's own three settings (animations and outlines hidden, no sound), so the Settings say *Lite mode (custom)* before anything has been touched. Which of the two is meant? | Keep the animations and drop the three settings |
| Q29 | Shall the light in the hand (what can be played now) also mark the cards on the table that can be used now? | Not before somebody has played with it for some evenings |
| Q30 | A server that has KRCG's `vtes.json` in its own `images/`: shall its page read that one before KRCG's? A table without internet begins at once; today's box refreshes its copy by hand once a quarter, so new cards would come late there | No: KRCG first, the server's own when that fails, as now |
| Q31 | At one screen a player who gives up is ousted, and the predator gets the victory point and 6 pool, as online. The rulebook knows only the withdrawal, after the library is empty, and that pays the predator nothing | Leave it as it is |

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
| Q27 | A host whose line is gone for good (no *Leave*): when it is that seat's turn, nobody at the table can pass or oust for it. Shall the role go to the next player after a while? | Yes, after five minutes without a line. The server hands it on already when a host leaves, and says to whom since srv-2.6.59; and a host who comes back by name and password has it again |

## 3. The work

### 3.1 Save, restore and undo (#123)
Done: 01 in client v2.6.196, 02 to 09 and what the cross-checks added in v2.6.197 with srv-2.6.57, built on the owner's five decisions of 22 December (the journal has them). The one that was *for now*, a table shared on one screen, is saved since v2.6.201. What is left:

| | |
|---|---|
| W43 | **An action under way on the Stage does not come back with its seat**, now as before. The player who acts reads *Select one minion* again, and the one who was asked to block is asked nothing more: they finish it in words and by hand (the other player's ⋯, *The action ends here* or *Next step*). The cards and their marks are there. The same when only a line blinks while the other side answers: since v2.6.199 what one does oneself without a line is refused and not lost, but what the others said meanwhile is not told, and then both can wait for each other (*No blocks* or the ⋯ ends it). A combat does come back: the shared counters name both sides (v2.6.197, `stgFightAgain`). Since v2.6.201 what the Stage knows goes into the save (`stgPack`), and comes back for a game of one's own and a table on one screen; at an online table the page has to be told the lines it missed as well |
| W44 | **What the turn has used** (transfers, the master action) is only in the browser's own copy, so after a crash, in another browser and after a loaded match it is there in full again. It belongs in the published board |
| W46 | **A line that falls silent without closing** (a proxy that stops passing anything on) is not noticed by the page. More than three minutes later it still says nothing, while the table has long read that its player is gone, and what they do meanwhile reaches nobody. The page would have to hear from the server now and then |
| W47 | A card that is given while the giver's line drops, or their page is reloaded, before the server has answered lies on both boards, and nobody is told. The window is one round trip |
| W48 | **Bots do not come back into a running match.** They play in the window of the player who added them; when that is closed or loaded again they are gone, and the host passes for them by hand. Since v2.6.199 the browser asks before such a window closes, and who comes back reads which bots are gone. To seat them again takes both halves: a seat whose hand is sealed with the room's word, and a bot that can take up a board it has not seen from the start. At one screen v2.6.201 writes down a bot's whole mind and wakes it again (`icePack`, `botThaw`), which is one way to the second |
| W49 | **Somebody else's card burns to the wrong ash heap.** A card that another player has put on one's vampire, sent *To ash heap* by the vampire's player, lies in that player's ash heap (its owner's own *Burn to my ash* does it right). It takes a message to the owner, as a card given has |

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

### 3.4 Bot v0.7.2 (#130, on `main` since 23 December)
Tried beside v2.6.195 on 23 December: four careless games, the open table in a browser, a contested title, a rescue and a person's intercept term against a real bot, and the wire of their
new bench. What was found stands here; W26, W36 and W38 were seen at the table with a real bot, W39 in the bench's wire.

| | |
|---|---|
| W19 | **What is left of consuming it** (the guide and the canary's examples went with client v2.6.196). The Stage says that a combat is queued, that a strike cannot be dodged, and that an attempt was given up (today it goes on showing the attempt). The detour after a person's Obedience (`No`, `+0 bleed` with `It resolves`, `combat ends`) can go: the bots read `VAMP's action ends unsuccessfully.` A rescue from another Methuselah's torpor is ready when it resolves, not when it is announced (and see W38); a retainer brought into play may be written as `employs CARD (WHY …)` |
| W26 | **A title contested with a bot.** The bots follow the rule since v0.7.2, with our two marks on the card. We still leave them out (`stgRivals`, and the condition in the reminder), so the bot says at the table that none of the two has the title and gives its own up for a round, while the person goes on voting with theirs. Without the exception both sides pay, yield and win back (tried on a copy). Our mark goes on as the contest begins and not with the first payment, for a bot reads nothing else |
| W36 | **Who blocks is learnt too late, or not at all.** A bot says *Block!* first and names its minion half a second later. *(a)* A term a person has told *before* the attempt is counted by nobody: with Safe Passage [for] against a War Ghoul, or Perfect Paragon [PRE] against a younger vampire, it stands 0 to 0 and the block holds. `stgSeedBlock` asks `stgUnread` as the attempt opens, when there is no name yet. *(b)* One told *during* the attempt counts, and then stays on the counter: the bot's next minion sees a stealth that is not there for it, and does not try. *(c)* When the name comes with the card (`VAMP plays CARD: +N intercept.`, which PROTOCOL §12 calls its carrier) it is never learnt, and the Stage says that *a blocker* blocks you. On a copy (a) and (c) went away with two lines: weigh again when the name comes, and take the name from that line (`case 'boost'` in the rules file) |
| W37 | **A contested card with a bot as rival:** the page asks the person for 1 pool a turn, and the bot neither pays nor yields. An exception until both have the rule (#128, part B, row 16) |
| W38 | **A bot rescues a person's vampire from torpor:** the page takes it out as the action resolves, but not the blood it pays. That stands in the line (`NAME pays N`), and the bot's chat asks the player to do it |
| W39 | `CARD has no effect: WHY. Its cost is not paid.` (a bot's rush at a minion that has unlocked): the Stage stands in the fight until the turn is over. Frozen since 23 December, and with it a second line that the Stage does not know either, `The KIND has no target: NAME was ousted in its window.`: both say that nobody blocked, the action is over, and it was successful without effect (`bot/docs/handoffs/HANDOFF-to-main-2026-12-23-no-effect.md`) |

### 3.5 Cards and the Stage

- **W21 A card in play that can be used has no button.** Channel 10 in play and a block that is short of intercept: the Stage offers *By hand* and *The block fails*,
  and the player locks the card and sets the number himself. From what lies in play the client reads prices, votes, hand sizes, the phases' reminders, a rush and what a
  minion has while the card is there, but no use of its own (lock a location, burn a card). The largest gap left: the bot half counts 1,456 lines over the library that happen
  or are offered while a card lies on the table. It waits for the shared card library (#128, step 8), or it is built twice.
- **W22 What a combat card, a modifier or a reaction does beyond its numbers is not said.** Action cards and masters have it (`leaves`, under the Stage). In the 18 V5
  decks 24 cards have such a sentence that matters:
  - *What moves or hurts when it is over:* Amici Noctis, Voter Captivation, Magnetic Authority, Morbidity, Daring the Dawn.
  - *What it forbids or changes in the combat:* Immortal Grapple (strikes that are no hand strikes still stand on the Stage), Dust Up, Blood Rage, Soul Burn, Target
    Vitals, One With the Land, Form of the Bat, Weighted Walking Stick.
  - *Somebody else:* Scalpel Tongue asks whom; that vampire's lock and its votes are the player's to see to.
  - *Not again this turn, or not together:* Change of Target, Obedience, Lost in Crowds, On the Qui Vive (an ally).
  - *A use later on, while it lies there* (W21): Pass Through Shadow, Shadow Cast, Fever Pitch, Spying Mission, Shadow Cloak.
  - Pack Alpha's animal retainer from the hand.

  Found by taking one sentence at a time out of the text and seeing whether any fact of the engine's changes (43 cards), then reading what other parts of the client do with the
  rest. Voter Captivation, Daring the Dawn, Scalpel Tongue and Immortal Grapple were tried at the table. The other cards of the pool are not gone through.
- **W23 A card that becomes a minion when it is put in play** (about twenty: Third Tradition: Progeny, The Embrace, Creation Rites, Waters of Duat …) is no minion for the
  client: no block, no action, no target. The bots show theirs as `kind: 'crypt'` with the card's own name; ours could too.
- **W24 What stays the player's on some thirty cards**, one sentence of each. *Hand sizes that count something:* Beckett (ADV), Guillaume Giovanni, Kanimana Belghazi, Servius,
  Tomaine, Reliquary: Trinket, The Bitter and Sweet Story. *Other actions a minion must take:* Phillipe Rigaud, Cry Wolf, Lunatic Eruption. *A second object or a choice after
  the first:* Blind Spot, Haqim's Law: Judgment, Blessing of the Beast, Power of All, Determine, Target Vitals, Claiming the Body, Fractura. *Who may block or whom it is at:*
  Blessed Audience (asks everybody, not only predator and prey), Follow the Alpha. *Lent or changed abilities:* Phagian, Azaneal, Mata Hari's masters, Mask of a Thousand
  Faces, Empowering the Puppet King [DOM], Edge of the World, Nest of Eagles. Gratiano's second ballot.
- **W25 Smaller:** 53 of 642 targets have words the engine does not know, and the player is asked. The window after an action is open for 30 seconds, which is a guess. A discount
  one locks or burns something for is not taken off. A card that is replaced when its vampire is a liaison waits for the player's word. Eyes of the Wild's later intercept for 1 blood is *By hand*.

### 3.6 The shared plan (#128), the client's steps

| | |
|---|---|
| W27 | **The relay as one table of messages, with the play event on it** (step 1b; `SPEC-D-relay.md`, `SPEC-C-play.md`). After 3.1: it is the same code. The pass over the library needs the event for action cards |
| W40 | **What we have promised the card work** (plan, 7.8). Before its round 3: `sentences(text)` in the rules file, one count of a card's printed sentences for both halves; `elysium-cards.json` and `.js` in the server's list of files (`BOT_STATICS`), in `check-versions.js`, `sha256sums.js` and the lists for playing offline. In round 3: thirty cards read against their text. After it: one helper tries the first file on a scratch copy. Before the second wave's first lot: the script that counts the questions, beside `play-pool.js` |
| W28 | **Rows of the rulebook into the file** (`SPEC-B-rules.md`): `oust` first, then 4 to 7, then 1 to 3. The pass needs 4 to 7. Later steps: what a card in play lets one do (8, W21), the deal and the draws (7), results against people (9) |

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
| W66 | The tour shows the table with the opened panel, which nobody has as the default since v2.6.202, and it has no chapter for the phone's view (v2.6.204): it shows the big table there and says so first |
| W67 | At one screen with several people a vampire that is diablerised out of somebody else's torpor stays there (only a bot's is burned), and the next player in the chair can be asked about the blood hunt (`stgDiablerise`, `stg.hunt`) |
| W68 | Whoever is out at a table with bots has to press once a round for the bots to play on |
| W69 | Undo of one's own take of the Edge leaves it with nobody: it does not go back to whoever had it |
| W70 | New vampires on a Structured board come out in one heap at its left edge |
| W71 | Two bots added in the lobby within a second: the second one gets no seat |
| W72 | The host's three buttons beside a guest in the lobby are 24 × 24 px and 4 px apart, too close for a thumb, and two of them (*to the watchers*, *mute*) act without asking |
| W73 | Two lines that bot v0.7.3 writes when it acts and our table does not write when a person does: `NAME resigns the attempt to block (one block attempt at a time).`, when a bot's attempt is not taken up because another one stands, and `NAME resigns the attempt to block (no answer).`, when the person goes on over a prey that has said nothing: a bot that may block next is never asked (its handoff of 23 December, §1) |

## 4. To try: nobody has

| | |
|---|---|
| X1 | A whole match between people online with the Stage. So far seven single situations, played by a script in three windows of Chrome |
| X2 | Firefox and Safari |
| X3 | A real phone and a touch screen: the phone's view (v2.6.204) has been tried in Chrome's emulation only. Is 84 px of card right for a thumb; what do the keyboard over a chat field, an iPhone's own bars and the battery do? |
| X9 | A real notification, and the dot on the tab's icon, in every browser (v2.6.203): headless Chrome has no notifications |
| X8 | A shared link in Discord itself (the picture and the words, v2.6.200): the tags follow what Discord describes, and nobody has pasted one since |
| X4 | A real mouse and touchpad: Shift + scroll in Chrome on Windows, the right button's events on Windows, a trackpad and Ctrl-click on macOS (with Ctrl as the key, a pinch over a card moves blood) |
| X5 | An online table with bots and the bot ring. The bot half wants the log if a strike that is pressed before a bot in another tab has opened its round is lost there |
| X6 | The tutorial from its first chapter to its last, by a person: a script has walked every step at 1366 × 768 (v2.6.200) |
| X7 | A saved match taken up again by people, each at their own device: a reload in the middle of a turn, a second browser, a line that drops. So far scripts in Chrome and the loopback table |

## 5. Between the halves
- **Asked of the bot half:** `handoffs/REPLY-to-bot-2026-12-22-read-the-card.md`, §2, §3 and §7; seven of the ten points were mended in v0.7.2. Hard Case and a person's directed card action that
  opens no block window wait for the play event. What was asked in #128 on 23 December is answered (#132): their page check holds when a client goes out before them, and the line of W39 is frozen.
- **Theirs to us:** the handoffs of v0.7.1 and v0.7.2 (3.4) and of the two lines without effect (W39), the play event (W27), and what the cards need of us (W40).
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
