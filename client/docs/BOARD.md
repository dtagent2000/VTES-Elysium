# BOARD — what is open in the client half

*One list since 22 December 2026 (client v2.6.195; W1 is done since v2.6.196). A point is added here and nowhere else, and its line is deleted when it is done; the journal tells how.
Its number is its name and is never used again. Every line was held against the code of v2.6.195 when the list was made; what only a browser, a phone or the
box can answer says so. The bot half keeps its own: the work in `bot/docs/BOARD.md`, its questions to the owner in the O-lines of `bot/docs/RULINGS.md`.*

## 1. The order
The owner, 22 December: the three reviews (#123, #124, #125) first, in a session of their own; then this list; then UI and UX, and the bots. #127 and #130 are on `main` since
23 December. (The client's gates were red on `main` from #130 until v2.6.196, which took its guide and its four new lines in.)

**Beside it the bot half takes the cards and leads the shared plan (#128).** The two do not meet: 3.1 to 3.4 are in `client/` and in the server, and the plan is the bot half's files
and `planning/`. Our last reading of the plan is its section 7.8 (23 December). Two things of ours stand before its second wave of cards, W27 and W28, and they come after 3.1; what else we have
promised it is W40. `client/elysium-rules.js` stays ours: whoever finds a fault in it sends the case that fails.

## 2. The owner's to decide
A recommendation stands beside each, so a yes is enough. None of it is built.

**For #124.**

| | The question | Recommended |
|---|---|---|
| Q6 | What an automatic crash report says of the players | The word *anonymous* goes, and the names of players and rooms are replaced in its lines |
| Q7 | The daily digest posts the last log lines of approved reports to the operator's channel | Counts only |

**UI and UX.** Proposed on 22 December after a look at other card clients, in this order; a sketch of Q8 was shown.

| | The question | Recommended |
|---|---|---|
| Q8 | The table: the hand always in view with what can be played now lit; one's own uncontrolled vampires face up for oneself alone; name, and blood of capacity, on every vampire; whose turn it is, prey and predator; an arrow from who acts to whom | Yes, first. The hand at the table's edge and larger cards exist already, as settings |
| Q9 | A button on the start page that plays a starter deck against a bot | Yes: the shortest way there is 13 presses. It also gives Lite its bots, which changes an earlier decision |
| Q10 | A sign that it is your turn while another tab is in front, and a short account of what has happened since your last one | Yes. Against people nothing tells you, and one bleed between bots is 10 to 11 lines in the log |
| Q11 | A board of results after the game, and a button to play again | Yes. Online it takes a new room today |
| Q12 | A calmer table: a bubble stands beside the one who speaks, and the Stage does not cover the opponents' top row | Yes. The first part is begun: a bot's question is no bubble while the Stage asks it (v2.6.195) |
| Q13 | Finish: four dialogs have white fields without a style, and some labels are too small and too pale | Yes |
| Q14 | A view of its own for the phone, where cards are less than 20 px wide today | Yes, last: it is the largest of them |
| Q15 | The offline dialog proposes tournament mode, and a new player then sees no Stage. All helpers on instead? | Yes |

**Smaller, from before.**

| | The question | Recommended |
|---|---|---|
| Q16 | An automatic checkpoint at each turn's start, for the host to go back to (a player's wish, November) | After W1 to W5: it stands on the same saves |
| Q17 | Remember the tempo a player chose last, for the next table | Yes, small. A table with bots starts turn-based since v2.6.178 |
| Q18 | May anybody at an online table resume the bots, or only the one who held them? | Leave it: *It resolves* resumes them for everybody |
| Q19 | *Randomise seats* for the host in the lobby (the server takes part) | Yes, small |
| Q20 | Chat history for a player who reconnects (the server would keep the last lines) | Not before somebody asks |
| Q21 | Enforce the page policy that only reports today (security plan 1) | When a report has been seen to arrive *and* a week has been quiet; a quiet digest alone proves nothing |
| Q22 | Google's two font families: host them ourselves, about 200 kB, or leave them (security plan 10) | Together with Q21: it takes two foreign hosts out of the policy, against the wish for no files of others at the root |
| Q23 | The server's passwords from a file instead of the command line (security plan 11) | Low: it matters only on a machine that others log in to |
| Q24 | Who reads the code from outside (security plan 3)? | After the map (W29) |
| Q25 | The README's list of what the licence does not cover | To be read through once |

## 3. The work

### 3.1 Save, restore and undo (#123)
**Decided by the owner on 22 December**, each as both cross-checks recommend, so the building can begin:
- *Q1* A returning seat gets its table back without a question.
- *Q2* When the server has a hand and the page has no password in memory, the client asks for the room password. The derived key is kept in the tab's session, so that a reload needs no question.
- *Q3* An old save with the same card on the table and in the hand: both are kept, and the line about the restore names them.
- *Q4* A save taken while a seat is in the middle of a move is saved, and the host is told which seat.
- *Q5* A hotseat table is not saved over a reload for now, and the page says so.

W1, the hand shown to everybody (01), went out alone in client v2.6.196. All nine findings are confirmed, 01 to 03 also in a browser. The comments of #123 hold the evidence of two cross-checks, seven rules for the mending, each kept in one place,
and the tests. 03, 05, 07, 08 and 09 give the same wrong values on v2.6.195. Two more findings in the same code are with the owner and are not written here.

| | | |
|---|---|---|
| W2 | **The server's copy of a table is wiped** while the question about it stands open (02), and four more faults on the same path. Q1 takes the question away | Critical |
| W3 | **A named save loses cards** for as long as its room plays on (03) | High; small, server only |
| W4 | **A save gets an old hand**: the hand is sent only when the table is quiet (04) | High |
| W5 | **Loading a match throws the other players out**, and their automatic tries count as wrong passwords (second cross-check) | High; server |
| W6 | Pool and the Edge are lost for a table with no cards (05) | Medium |
| W7 | A hotseat or a lobby deletes or overwrites the saved solo game (06) | Medium |
| W8 | Undo inside a burst of the wheel (07); a phase set to 0 and a converted card at a hand-off (08, 09) | Low |
| W41 | **Older faults that the two reviews of v2.6.196 met**, all in v2.6.195 too. The ready cards of a Structured board move right and down at every restore, in a large window off the screen. *Discard this card* on another player's card in the Played tab discards one's own card of the same number, and a card name in the log can lead to one's own card. A dropped line, or a restart of the server, throws the spectators out of a room with a password. Classic: the pool globe jumps to its default place after a loaded match or a takeover, and a torpored vampire with a card on it jumps when the card is pointed at. *Burn to my ash* loses one's own vampire on another board; a card given twice before the answer lies there twice; "Your turn" is missing after a rejoin | High to low |

`uiDialog` has no queue: a second question while the first is open is answered by the same press. It is one of the four in W2, and the only cause that was found for a double
click on the library that drew nothing and then two.

### 3.2 What the page promises (#124)

| | |
|---|---|
| W9 | The setting and the toast after a crash say *anonymous*, and the record carries names (S1; Q6) |
| W10 | About and the manifest describe the storage as it was before 24 November and the official host on every host; the confirmation of a report does not name who receives it (S2, S3) |
| W11 | The error log gets a greatest age; about 60 days is proposed (S2) |
| W12 | The server refuses frames without a mask (S5, security plan 5). Waits for the owner's look in the box's journal |
| W13 | Where bots are added it says that the host can see their hands (security plan 6; their console is the bot half's) |

### 3.3 Release and operations (#125)

| | |
|---|---|
| W14 | **The watchdog says how far behind the site is**: current, behind with its age, mixed, unknown (T1). Its run of 22 December read OK with bot v0.6.243 on the site, two releases and 25 days behind `main` |
| W15 | **A link with anything after `?` answers 404**, also the ones PROTOCOL §9 describes (`/?server=&room=&name=`). One line in the server and a test |
| W16 | The client's gates are not required on `main`: the ruleset names `bot-gates` alone |
| W17 | How files reach the box is written in one place: the runbook copies by hand, our deploy notes speak of an automated deploy |
| W18 | *The owner, at the accounts and the box:* T2 to T5 and section 8 of the runbook, in one sitting. The answers stay with the owner; what the documents say wrongly is corrected afterwards |

### 3.4 Bot v0.7.2 (#130, on `main` since 23 December)
Tried beside v2.6.195 on 23 December: four careless games, the open table in a browser, a contested title, a rescue and a person's intercept term against a real bot, and the wire of their
new bench. What was found stands here; W26, W36 and W38 were seen at the table with a real bot, W39 in the bench's wire.

| | |
|---|---|
| W19 | **What is left of consuming it** (the guide and the canary's examples went with client v2.6.196). The Stage says that a combat is queued, that a strike cannot be dodged, and that an attempt was given up (today it goes on showing the attempt). The detour after a person's Obedience (`No`, `+0 bleed` with `It resolves`, `combat ends`) can go: the bots read `VAMP's action ends unsuccessfully.` A rescue from another Methuselah's torpor is ready when it resolves, not when it is announced (and see W38); a retainer brought into play may be written as `employs CARD (WHY …)` |
| W20 | **Two Methuselahs ousted by one event**: the one ousted first is still the predator of the second, so the victory point is theirs and the pool nobody's. `RULES.oust` has it right; the server and the hotseat pay one seat at a time. In the same server release as W3 and W15 |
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
| W40 | **What we have promised the card work** (plan, 7.8). Before its round 3: `sentences(text)` in the rules file, one count of a card's printed sentences for both halves; `elysium-cards.json` and `.js` in the server's list of files (`BOT_STATICS`, with W20), in `check-versions.js`, `sha256sums.js` and the lists for playing offline. In round 3: thirty cards read against their text. After it: one helper tries the first file on a scratch copy. Before the second wave's first lot: the script that counts the questions, beside `play-pool.js` |
| W28 | **Rows of the rulebook into the file** (`SPEC-B-rules.md`): `oust` first (W20), then 4 to 7, then 1 to 3. The pass needs 4 to 7. Later steps: what a card in play lets one do (8, W21), the deal and the draws (7), results against people (9) |

### 3.7 Small, and the rest of the security plan

| | |
|---|---|
| W29 | The security plan's own work: a fuzz of every verb in CI (2), a map of the trust boundaries with a gate for `innerHTML` (3), a budget for slow hashes under a flood (4) |
| W30 | The tour: a chapter replayed from the picker starts at turn 1 with the first seat, so *Interacting with opponents* does not fit; it says nothing yet of Add bot, saved matches and Help ▸; Esc asks to end the tour where a seat visit would go Home |
| W31 | A card shown in the middle of the table takes the pointer for 1 to 1.7 s, so a drag started on a card under it does nothing |
| W32 | On the open table the Edge token stays where it was when you move your globe (by the code) |
| W33 | A shared link shows no picture (`og:image`) |
| W34 | The Host Guide lists no room settings, and its generator still says v1.8 |
| W35 | At a hotseat the bots' decks are shuffled with `Math.random`, everybody else's with the page's own `shuffle` |

## 4. To try: nobody has

| | |
|---|---|
| X1 | A whole match between people online with the Stage. So far seven single situations, played by a script in three windows of Chrome |
| X2 | Firefox and Safari |
| X3 | A real phone and a touch screen |
| X4 | A real mouse and touchpad: Shift + scroll in Chrome on Windows, the right button's events on Windows, a trackpad and Ctrl-click on macOS (with Ctrl as the key, a pinch over a card moves blood) |
| X5 | An online table with bots and the bot ring. The bot half wants the log if a strike that is pressed before a bot in another tab has opened its round is lost there |
| X6 | The tutorial from its first chapter to its last |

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
