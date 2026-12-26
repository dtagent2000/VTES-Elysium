# Elysium - Learnings & Working Notes

> **This doc reflects Elysium v2.6.129 (client v2.7.13 / server v2.7.6 / bot v0.7.6 tested beside the suite, last updated 26 December 2026).** Always work from the newest copy: if an older project snapshot disagrees with the chat's latest delivered output, the higher version number wins.

> **Compaction note (2026-09-09):** the June–July per-version learning sections (v1.5 … v2.5.x) are reduced to a title-only index at the end of this document; their full text, and the 25 July bot-harness recipe, live verbatim in `elysium-learnings-archive-2026-09-09.md` (NOT in the project — ask Johan for it when a title needs its story). Everything from the launch week onward, and the timeless sections (Technical learnings, pitfalls, how Johan works, the cheat sheet, the z-index map), is complete.

**26 Dec 2026 (AT MY BOARD — v2.7.13):**
- **Two branches that each teach the page the same thing merge without a conflict.** Damage before range and the torpor of a strike were mended on one branch by a step of the fight and a button, and on the other by a reader of the event. Git was content, and both would have acted. After such a merge list the *functions* that the other side added, and ask of each: does mine do this as well?
- **A long line in conflict is merged token by token** (each token on a line of its own, `git merge-file`): of fifteen conflicts in lines of a thousand characters four were left, each two additions side by side.
- **A pause can tell what is in a hand.** To wait longer because I hold a card that could cancel is kind to me and an announcement to the table.
- **The step that is not mine.** To tidy an Undo step away because nothing has changed, know that it is the one just made: inside a group no new one is made, and the top one is somebody's from before.
- **A case that quotes a word otherwise than the wire does tests nothing.** The Undo of an end was green for a day because the case wrote it in curly quotes, and the reader of the lines passed over it.
- **Ask whom a line is for, and not only which line it is.** The rules file uses a line's conditions to choose between lines, and hands the only one back whether they hold or not. An ally went to torpor.
- **A case that counts the hand or the last lines races its refill** (0.26 s): sixteen of them, one red in every other run of CI. The helper of those cases holds the refill now, and a case that wants it says so (`repl`).

**25 Dec 2026 (THE TABLE WAITS — v2.7.12):**
- **A bot in my tab is not the bot that a guest meets.** In the tab the page reads the bot's own state; from another tab it has its words and its counters. Every case, every rig and every match had the bots in the tab, and a guest's fight had stood still at the first strike for many releases. A change to how the page follows a bot is tried both ways.
- **The suite's live bots were not the bots that people play.** They were loaded without the rules file, so they read no card file and said an older step. Compare what a live seat *says it reads* with what a browser's says.
- **Every hold needs a way out that can be seen.** Three tables stood still in the reviews, each with something kept back and no button for it. Whoever writes a hold writes its button in the same breath, and asks when that button is hidden: a covered hand, a line that has not come, a question from another tab.
- **An Undo that is half is worse than none.** Pool back and the oust left standing: list what the word set off on *other* pages, and refuse when one of them will not give it back.
- **Take each condition out once, and then read the ones that stay green.** 308 conditions of the new functions, each alone with the cases beside it, and 204 were seen by none of them. That is no list of things to delete: eleven of them stood beside a fault. The question that found it was always the same, *what would happen at a table if this were not here*, and then doing it.
- **A tool that says "green" may have asked too few.** The slipping tool runs the cases that a pattern names, and a narrow pattern makes everything green. Before a guard is called needless, run it with the cases of the whole subject.
- **Two people at one screen are a table of their own.** A held table, a queued combat, a clock: each belonged to a seat and was looked after by the page of whoever sat there. Then somebody else sat down. Whatever is kept for a seat needs its line in `stgSatDown`.
- **Whoever holds the bots has to let go in words that answer nothing.** *Pass* is the release, and it is *No block* to what a bot has asked in the meantime.
- **A case that writes the state it wants to test tests nothing.** The bots' step stood in the roster of every case, because the cases put it there. At one screen no roster has it, and the page had taken those bots for deaf since v2.7.9. Let them join through the bridge.
- **An `undefined` that reads as "old".** `(p.play|0)>=7` is false for a bot that reads nothing and for a page that does not know. Where the two mean different things, ask a function.
- **Look the rule up before the guard is written, not after.** A condition of this release kept Claws of the Dead out of an additional strike. No rule says so, and the test beside it agreed with the condition, for the same hand had written both.
- **The old form beside the new.** The released bots read the page's rules file. A field that changes its meaning goes out under a new name, with the old one beside it for as long as a released bot minds it, and their own provers say whether that is so.
- **Counters that hold a whole round need to know where this pair began.** Adding to what stands there is right once.
- **The suite's helpers can be defined twice, and the last one wins.** Fourteen cases went red in one run: a new helper had the name of an old one. `node --check` says nothing.

**25 Dec 2026 (AN ACTION GOES ON — v2.7.11):**
- **"Done" does not say when.** The measure had called Anesthetic Touch and Coma done since v2.7.9. They were: as the card was played. The combat was over before the other strike, the vampire in torpor before anybody could dodge. What a strike does to somebody waits for the strike. A measure that asks *whether* wants one question more: *at which moment*.
- **Read the difference to its last line, after each step.** Eight runs of the whole pool, some hundreds of lines that the page did not say any more. Nearly all of them were done now. The others had gone without a word: an offer to steal a minion, words that went with the sentence beside them. No case was red.
- **An effect changes the table that the next one is judged on.** *Put 1 corruption counter on .. If the number of your corruption counters equals ..*: both were judged on the table as it was before the card, so the counter that made it enough did not count. The line carries what it has done so far.
- **A card that is cancelled has been played.** Everything that hears of a play has to hear of its cancel too: the terms, the bans, the aim, on every page, and the page that is told the turn again. Each was a place of its own, and two of them were found late. What a play leaves on the table goes through one door.
- **"Nothing is done while the turn is told again" was one word too many.** It holds for boards, for what a line makes my cards do. What the *table* holds has to be built anew from the same lines. And a page that was away when its card was cancelled has it still to do: whether the card lies on the table says which of the two it is.
- **Count the names.** What only a page knows goes through the server's `cleanNote`, and that takes forty names in one object. The forty-first was cut without a word, and what was lost was the last of the list and not the new one. The loopback has an example of every book, and found it in a minute.
- **A condition in words is worth one look at the table.** *Directed at the same Methuselah*, *used 3 or more Disciplines*, *had this weapon when they blocked*: each was a question to the player, and each is there to be read, if somebody writes it down as it happens.
- **Weight first, then the kind, then the card.** The list was sorted by the tournament decks that play each card. Every heavy one turned out to be one of a kind, and the kind brought thirty light ones along. Where a kind had one card, its words were left to stand.
- **A pile of the rules is not a pile of the page.** The rules know one ash heap. Here the library cards lie in one pile and the burned vampires in another, together with everything that is out of the game. As long as nothing took a vampire out of the ash heap nobody saw it. Then two cards did, and neither offered one. Where the code has two things for one word of the rules, one function says what the word means, and everybody asks it.
- **Take each guard out once.** Thirty-one lines of the reviews' mends, each taken out alone with the cases beside it. Twelve stayed green. For seven of them a case was missing, four were not needed, and one was wrong: it kept an action from standing blocked again when somebody had tried in vain to block it in between.
- **What undoes something has to know what it undid.** A card that cancels one that cancels: the page looked for the first card by seat and name, and found an older one of that name. Every play has a number of its own now, also a bot's, whose line brings none, and a cancel keeps the number of what did it. With that five in a row are no harder than two.
- **A sample of cuts is luck.** The loopback breaks each scene at a few messages, picked by how many there are. One message more on the wire, and it broke two scenes elsewhere, and both ended wrong: the strike that had been said and not counted, and a lock that only a page knew (W82). Neither was new. When the number of messages changes, play the scene cut at every one of them (`ELY_CUTS=all`), and ask what the new message is for: this one was a book that nobody needed.
- **A long suite reads the page while you write it.** Fourteen cases red at once, *Could not find a script block*: the file was being saved. Long runs go on a frozen copy.

**24 Dec 2026 (WHAT THE TABLE FORBIDS — v2.7.10):**
- **One card, one reader.** The page asked the readers of the texts what a card forbids and costs, at some forty places. Each of them now asks the card file, or the text where the file has not read the whole card, and never both: a price that one of them has seen twice is paid twice, and nobody sees why.
- **Lay the page with the file beside the page without it, over the whole library.** 992 cards that lie in play, in five situations. Every difference was judged by the text and the rulings, and of the hundred most were the file's to win. But five were mine: a Hunt button for somebody who cannot hunt as normal, a price for whoever unlocks where only one minion's unlocking was dear, a vampire that a bot's Puppet Master held and that my page let go, a weapon that *cannot be used* told as one that cannot be equipped, and a strike that cost blood although it did not reach.
- **A level that nobody has said is not the first one.** A bot does not say at which level it played a card. The page took the first one printed, and at [dom] Puppet Master is a bleed that holds nobody. The card itself knows better: only [DOM] puts it on a vampire.
- **A ruling's number in a test is no ruling.** A case of mine carried the number of the post that says *she can have and equip weapons, but not use them*, and expected the opposite. It was written from what I remembered, and the code agreed with it. Open the post.
- **"Cannot" names a deed or an outcome** [advanced:1.1.3]. Whoever cannot gain blood still hunts, and the blood goes to the bank; whoever cannot use additional strikes may not even play the card for its dodge. A ban that is shown at the wrong one of the two is a wrong ban.
- **Every price has its moment.** An action's at its resolution, a strike's as it is declared, an attempt's as it is made, a rescue's in one sum with what the rules ask. What is asked too early cannot be answered, so it is said on the sheet as something it *may hang on*, and asked again when the target is known, before anything is paid.
- **What is told today is not minded tomorrow.** *If this minion is an ally, they do not unlock as normal during their next unlock phase*, the Stage said as an ally played On the Qui Vive, and a turn later the page unlocked it. What the page does by itself has to find the word where it does it: on the card, for every screen and every save.
- **Time it on a full table.** Each question makes sure that the table is still the one it knows, and the Stage, which is painted four times a second beside bots, asked a hundred of them: with 125 cards on five boards it took twice as long as before. Under `useHold` it looks once, and is as quick as it was.
- **A measure that reuses a page measures the page before.** The first comparison of the combats had 443 differences: the table of the last card's fight was still there. A new page now and then, and none of them were left.
- **What a card says of somebody's minion is done by the page that has the minion.** Nobody can write on another's board. A card of mine that keeps their minion locked says so in a line, and their page puts the word on it. So a new thing that a card does to others needs both: the line, and somebody who hears it.
- **Every line can be heard twice.** Since v2.7.8 a page that comes back is told the turn again. A price or a word that is set off by a line, or that is guarded by a key that dies with the page, needs one of two things: not to happen while the turn is told, or its key among those that are marked as done then (`stgRetellMark`). A strike chosen anew after a reload was paid twice until it had one, and a page that was loaded again in the polls offered the votes it had cast a second time, at their price.
- **A look that was the last one is not, once somebody else asks after it.** What speaks against a target was judged when it was known, and then the hand's package began to ask for a second one later. No text collided, and every test was green: a card for two of them cost what it cost at the first alone. When two branches meet, follow one card through both from the first press to the last, and see what is asked behind your own question.

**24 Dec 2026 (WHAT A PLAYED CARD DOES — v2.7.9):**
- **Measure before mending, and mend the measure too.** 3,870 effects of 2,390 cards, played one by one through the page's own door: 727 of them happened in silence, and nobody had known which. Near the end more than half of what was left on the list was the measure's own scene (a blocker who should have been somebody else, a condition it could not judge). A single card's trace settles it, never the figure.
- **What hangs on the future is not false.** Conditions were judged as the card was played, and those about a block, a burned vampire or a range that nobody had set yet came out as *no*: the effect was dropped without a word. Only a condition about now may silence anything.
- **The player was asked what the table knew.** *How much?* and *Is this so?* stood on the sheet for numbers that the card file counts and the board has. Every question on a sheet is worth one look: who could answer it instead?
- **An action card has three moments, and each effect belongs to one.** The optional press of the combat it leads to was given when that combat was over, because everything waited for the success.
- **A comment at the end of an inserted piece eats the rest of a long line.** Seven times in two days: the page loads, the syntax is right, and a whole feature is gone without an error. Knowing it did not help; a patch helper that refuses such a comment did.
- **"Another" has to be said of somebody.** *For each other ready Ventrue* counted the one who bled as well: the engine knew *not this card*, and had never been asked *not the one who plays it*.
- **Ask when the rules ask.** Whom a referendum is about was asked as the card was announced, because every other card asks there. By the rules it is chosen with the terms, when nobody has blocked: the player was asked twice, and the announcement told the table whom it would be.
- **Hold what two pages ask, and what they announce, against each other.** No test had a question too many or an action at the wrong Methuselah. Two runs over the pool, one on the page before and one on this, and a list of the differences found a dozen of them in an evening, three of them mine: a bleed that also does a vampire of one's own good had become an action at oneself, and all seats were asked to block it.
- **A half-done sentence is worse than none.** *This vampire gains X+1 blood* was told whole after the 1 was done, and whoever followed it had one too many. Of a sentence only what is left may be said, and where it cannot be cut, what is done stands behind it. The measure that called such a line *told* had to learn to read it as a player does: 177 lines of the pool had a fault of that family, and no test was red.
- **A line for the table says what is, or asks.** *You take control of the ally* stood in the log while nothing had moved, for the executor had left it to a hand. Whoever writes the line has to know whether the thing was done; there is one place that knows it now, and the rest of the line says *to do by hand*.
- **A number from the order of things is no name.** Requests were numbered by their place in the list of what a card does. *Each unlocked vampire* is another list when the first of them is locked, so after a crash the second one got the first one's number, and the server left it out. A name is made of what the thing is: which effect, at whom, at which moment of which action.
- **The moment is not the event.** What a card has promised for a block was done at the player's own press, before any event said so; the page's next life heard of the press as an event and did it once more.
- **What ends has to be taken away.** A gift *until your next unlock phase* was judged by whose turn it is, and so it came back in every turn that was somebody else's.
- **Two sides that both know the card do it twice.** As soon as the page did what a card says, a bot paid the same pool a second time: once for the number it had been told, once for the line. The cure was no smarter line but one rule, written down for both halves before either was built: each effect has one way, and the list of what a bot does itself is closed.
- **An answer is heard by everybody who has asked.** Two bots asked what one action cost them, and one *Yes* answered both. The page says the least of their numbers, and asks each for the rest.
- **Compare with what will be, not with what is.** A seat that had been told half of a sum and asked for the other half in the same moment looked, two seconds later, as if it had not paid, and was charged again. The pool it was held against was read before the first half had arrived. The test had waited 40 ms.
- **A script that presses buttons can press away what it came to read.** A run over a hundred cards in the real page reported a dozen as passed over in silence. The words had stood there with a *Done* beside them, and the script had pressed it. Whoever reports that something is missing reads first and presses afterwards.
- **Told is what the player sees.** The measure counted what the page had in mind; now it counts what stands on the Stage.
- **A filter that skips a word it does not know lets everybody through.** *Each of the other Methuselahs* took in all of them, for the word that leaves somebody out was read for minions and not for Methuselahs. Nine cards had it, two of them in play since v2.7.5.
- **A commit behind a semicolon is a commit without a test.** The run was red and the push went out all the same. The commit hangs on the result, or it is not made.
- **A value that stands for *nobody yet* is a value.** The card door says `{ all: true }` for a target that nobody has named. The question behind it looked for an empty place to put its answer into, found this one taken, and the answer was lost: the action was announced at nobody, and the bot that should have blocked never knew that it was meant. The test had two Methuselahs in it, and they go by another way.
- **What is handed to a bot comes back in its memory.** The bots got the card file, and the next saved table carried it along, some hundred and ninety thousand characters for each bot, until the file had a place by name there. Whoever gives something large to something that is saved looks at the save.
- **A gate that takes two seconds is run with every step.** The one for HTML stood red through six commits, because only the tests were run between them.
- **A measure that shares the fault agrees with it.** *This vampire does not gain any blood from the hunt* gave one blood more, and the measure expected one more as well: both had read a missing number as 1.
- **A running number is right only at the same table.** A page that dies and goes through an event again says its requests under the same numbers, and the server takes each once (v2.7.8). At a bot's board the first step was done by then and was left out, every number behind it moved up by one, and the pay line counted as a new one. A step of a card is numbered by its place in the card.
- **What is done at two boards goes out in one breath.** The table heard at once what a card had done, and the page's own board followed six tenths of a second later. Whoever died in between did it again.
- **A question about the room was asked at home.** A page says as it joins whether it does a card's bookkeeping, and looked at its own settings for that. A new browser begins with Tournament mode on, which rules no table online: so only the one who had made the table said yes, and only until the page was loaded again. No test had seen it, for each looked at a page that had made its table. It took a game that was broken and held against a whole one.
- **Nothing is said before the page knows its own last words.** A page that was back saw a bot's question and answered it. The answer that it had given before it died was still on its way, and to a bot that asks how much, a second *Yes* is a 1.
- **On a dead line everybody is silent.** Two seconds after a line that asks a bot for pool, the page looked whether the bot had paid, and if not set its pool for it. When the line had just died no bot ever had. Before a silence counts for anything the server is asked for a word.
- **An answered question goes with the answer.** A bot in somebody else's tab has no state here, only its words. The number went out as chat, which clears nothing, so three seconds later the question stood on the Stage again.

**24 Dec 2026, later still (NOTHING FALLS BETWEEN — v2.7.8 / srv-2.7.6):**
- **Measure the breakage before the repair, with the real parts.** A break at every third message of four scenes ended 368 of 570 games wrong on main. Eight rows of a table had each been a report of its own, and each had been mended by itself before; one rule closed them all.
- **An instrument with holes finds faults that are not there.** The first cuts lost one message and let the next ones on the same line through. TCP has no holes: a lost message takes everything after it with it. Three "faults" were the instrument's own.
- **State and event are two things.** A board may come twice, and the newest is enough. A card that was given, a pool that was paid, a word that was said must come once. Decide for every message which it is, write it down where a gate reads it, and the new message cannot forget the question.
- **Write first, then speak.** A server that answers and is killed before it has saved has told the table something that it does not know any more.
- **An empty hand and a hand that was not found look alike.** A second tab that had found no hand left an empty record, and the first one believed it.
- **Two copies of one page can have heard and asked for the same.** Only a card had been locked between them. Without a number for the copies themselves the older one won, by its clock.
- **What is told again must not be booked again.** The Stage of a page that comes back is fed the turn's lines by the same door as always, and every step that pays something asks whether it is being told (`_telling`).
- **Three mends of one kind are one rule.** Two reviewers found, one at a time, what a page that dies takes with it: a paid toll, the terms, a promise. Each was cured with a field of its own, and the next one was missing. A script that held the page's whole memory before against after, field by field, showed the rest in ten minutes, and the list of names has a test that fails when a new one has no example.
- **Break it twice.** Every test broke a game once. What a break leaves half done shows only when the next one comes on the way back: with a second break at each message of it, 11 of 60 games ended otherwise than the whole one, in four ways that nobody had seen.
- **An answer that takes effect piece by piece can be broken piece by piece.** Between the seat and the last word of what was missed lay as many states as there are messages, and each wanted a rule. Taken in one breath they are two: told, and not told.
- **Before a limit is lifted, let what it limits run to its end.** Five tries hid that every refused try made two. With 9,999 allowed, two bots opened 549 lines in five minutes.
- **A number in a release's text is one that was measured on the release's own bytes.** Some of the gates that the pull request listed had been run before the last mends.
- **A second `function x` further down wins without a word**, in a file of 25,000 lines. Count every new name after every patch.
- **A mutant that survives** was five times a missing assertion and twice a guard behind another guard. Random cut points miss a half-second: what must happen in it needs a test of its own.

**23 Dec 2026, evening (THE ROLE GOES ON — v2.7.7 / srv-2.7.5):**
- **A right that only one player has needs an answer to *and when that one is gone?*** The host could pass for everybody but the host. Ask it of every verb that is gated by a role, when the verb is made.
- **Lend a role, do not move it.** A connection that is gone comes back, as a rule, and with it the player who opened the room and has the password to give out. Who it was lent from is one field; working out afterwards who ought to have it is not possible.
- **The button one presses when nothing happens is the place to say why.** Everybody at a table that stands still tries Pass. It was dead, by the style sheet, and P said whose turn it was, which they knew.
- **A question can stand while the world moves on.** *Pass for Ann?* was answered after Ann had come back. What the answer rests on is looked at again when it comes, and better: the question leaves the screen when it is none any more (`still`).
- **A test that puts its own function in the place of a toast proves that something was said, not that it was seen.** The lobby is a window over everything else. The word that made somebody the host stood behind it, and so did the log and every refusal of the server; and the red bar of the release before, made for *the line is down*, was not there at all. Look at the screen in every place where a message can come: `elementFromPoint` in the middle of it, in a lobby, with a window open, and with the settings that make a layer of the board (its brightness, its scale).
- **What must always be seen does not belong in a part that can be hidden, dimmed or scaled.** A high `z-index` counts only inside the layer that it lies in. `filter`, `transform` and `will-change` make a layer, and `position:fixed` then counts from it and not from the window.
- **`transition: all` animates sizes too.** The strip was measured in the moment the button grew, while its neighbours were still giving way, and it read that all was in sight. Name what is to be animated: the colours.
- **A name in a button is as long as a name can be.** Measure the row at every width with the page's own fonts and the longest name. It fitted at 1366 and at 390 pixels, and between 1141 and 1255 the Menu button was gone.
- **Lines do not only go, they flicker, and they fall silent.** Every rule that counts time without a line needs an answer to a line that is back for two seconds. And the server hears that a line is closed; that a computer has gone to sleep it notices more than a minute later, so what is to be counted is when it was last heard. A random walk with an independent model of the rule finds what the examples do not, but only the ways to go that the model knows: the first one had closed lines alone.
- **Two branches can give one name two meanings, and git says nothing.** `hostLent` was a token in the one and a yes or no in the other. Both were written into one snapshot, line by line without a conflict, and the later line would have won. After a merge look for every name that both sides have made, and ask whether the two do one thing: they did (who has the role next), so there is one function now.
- **A word that waits to be read outlives what it says.** *You are the host now* stood as a dialog over an open window, four deep, when the host had long been back, and took the keys from somebody who was writing. A passing word passes.

**23 Dec 2026, after it (THE PAGE ASKS THE RULES — v2.7.6):**
- **An answer belongs to its question.** *It goes on* was kept as "this attempt has been answered", and silenced whatever was told after it. Keep what was asked (the row's own words, the amount), not that something was.
- **A reset that names its keys forgets the next one.** The actions are numbered from 1 at every table, and nearly forty things the Stage remembered outlived the table they belonged to: a price paid there was paid here. The reset clears everything but the paint, and its test writes every key the source has.
- **What the Stage keeps is a fact, set after the step has begun.** Who had paid for a title hung on a step of Undo, and was gone after a reload. The step's memo holds the facts as they stood before it; `pushUndo` takes that memo, and a second one on the same table takes it again.
- **A condition added for one scene costs another.** "No block is known, so this card has ended nothing" was right for the reviewer's card and wrong for one that is played at a rush. Run the old scenes on both pages and read the difference before the mend counts as done.

**23 Dec 2026, last (WHAT LIES IN PLAY — v2.7.5 / srv-2.7.4):**
- **The pool finds what throws, the table finds what nobody would press.** Every card in every moment, 578,000 offers, threw at nothing. Then one evening at a real table showed a hound that gave its intercept to another vampire's block, a contract whose
  combat was with nobody, and a card that a bot had burned for my action and the Stage called *no longer in play*. Each part had been right by itself. Do both, and the table last.
- **A fake bot has the order of its author.** The real one moves its card first, sends its board, and writes its line a moment later. What the page makes of the time in between is only seen beside a real one.
- **All of a kind from one reader.** When the file knew one number of a card and the text's reader another, their sum counted a title twice. A kind of number (stealth, votes …) comes from the file for the whole card, or not at all.
- **Not sure is an answer, and it is a question.** The file left open what The Embrace becomes, so nothing happened and nothing was said. Where a reader is not sure, the one who plays the card is asked; silence is the only wrong answer.
- **A word nobody knows has to be louder than one that is known.** The card file gets new words by the hour. A reader that passes over what it does not know does half a card and says nothing; so what it knows stands in tables, and any other word turns the line into a question with the card's own sentence. Seventeen kinds of unknown word, one test, and each of the six checks was bent once to see it fail.
- **What a card does by itself is the part a player forgets.** A use is looked for. *After this vampire goes to torpor, their controller burns 3 pool* is looked for by nobody, and the card that said it may be in the ash heap by then: the page keeps the table as it was before the change and asks that one.
- **Before a line asks somebody to pay, look who pays already.** The bots burn the pool of a person's Fame by themselves. A second sentence from the page would have been a second payment.
- **Nothing may fall between two moments.** What a card's action does was worked out as it was announced, and what belonged to a later moment was put in a list that nobody read. When the card file began to say *when the votes are counted*, 47 cards that a referendum burns were neither burned nor spoken of, and every test was green: they asked what came out, not whether all of it had been used. Whoever makes a list of what is left has to show who empties it.
- **Play the dull card too.** Anarch Revolt was on nobody's list of the interesting ones. One evening with it found the referendum that did nothing, and under that an old fault: the second of two referendums in a row had the terms of the first, and its vote could not be opened.
- **Right in the rules, wrong at the table.** *During your minion phase, Nu can burn 1 blood to unlock* was right in the rules file, with its test, in the middle of a referendum too. The page told that file that the word was somebody else's while the votes were cast, and Nu slept on. A rule needs its case on both sides of the seam: on the pure file, and on the page that builds the table for it.
- **What is said for one action must not wait for the next.** *Vampires cannot block this action* was kept for the action that would follow, because bots may say it before they announce, and it was also counted for the one under way: the next action had it too.
- **A `//` in the middle of a long line ends the line.** Three times a comment was put before code that stood on the same line. What was left was still a program, and the check of the syntax said yes. Comments go last, and a new case has to be seen failing first.
- **A test with an `if` around its question passes without asking.** One did for an hour: the button it looked for was not there, and so nothing was compared. Let a test say what it saw, and fail when it saw nothing.

**23 Dec 2026, later still (THE TABLE IN THE HAND — v2.7.4):**
- **A second view must not be a second game.** The phone's view reads the state into plain data, draws it, and calls the functions the big table calls; its sheets are the menus' own rows. So a new menu entry is on the phone by itself, and nothing drifts. What the big table has as a *drag* has no menu row, and each of those had to be
  found and given one: list the gestures, not the functions.
- **A thing under a finger is not painted anew.** The press was lost whenever the view repainted between down and up. Everything that repaints asks `phTouched()` first, and a finger whose element has gone is let go by the window.
- **Two quick presses on one button are one intention.** The red button's meaning changes under the finger: the second press ended the turn with transfers left, and Undo does not bring a turn back. The same goes for a scroll that begins on a − or a +.
- **A phone is handed from person to person.** Every place that shows a hand was asked about the next reader, and three had been missed: the names of reaction cards in the Stage's own text, a large card left open, the first hand at the deal. Ask it of the text too, not only of the cards.
- **Three layers and no more:** the view, the sheets, and what is told for a moment. A dialog that a sheet leads to had lain under the sheet.
- **Reading a size makes the browser lay out the whole page**, the big table behind included. The sizes are kept until the window says that they have changed.
- **Emulation is not a phone.** Everything here was tried with Chrome's touch events. How 84 px of card feel under a thumb, what the keyboard and an iPhone's own bars do, is not known until somebody holds one.
- **Two clocks are not one.** An event's own time stands still while a phone sleeps, the clock on the wall does not; held against each other they made every press as much too old, and every new button deaf for as long. Reckon back from now, by the clock the time came from.
- **A press on a label is two clicks**, one on the words and the browser's own on the box. A guard against the second press took the second one away, and with it every tick box and choice.

**23 Dec 2026, later still (THE FIRST GAME — v2.7.3 / srv-2.7.3):**
- **Count the presses.** From the start card to the first card in hand was thirteen presses, and each of them had a good reason. One press with what most people want, and *Change* beside it, took none of the choices away.
- **What one game leaves behind is found by listing it, not by looking at the next one.** "Back to the lobby" had to clear a seat, a room, a page and a watcher's page, and a field that nobody thought of comes back in the next game: a clock that ran out in the lobby stayed "called", a laptop that slept through the lobby laid its old
  table into the new game and drew the same cards twice. `GAME_OF_SEAT` is the list, and a test holds it against a seat that has never played. The salt says which game it is.
- **A server believes in a dead line for a minute.** Cards that go out in that minute reach nobody, and the seat sat there without a hand, at a table where a new deal is refused. Whatever is sent once must be told again to whoever comes back, or be asked for.
- **The same sentence is read by several readers.** "You takes the Edge" is what the bots parse, what a save holds and what the other pages get, so the line stays as it is, and the page that belongs to that player reads it in the second person (`youRead`). A line that means something to a program is changed where it is shown, not where
  it is written.
- **A new thing between two packages has no owner.** The account's button was styled for the Stage by one package and put into the Stage's row by the other, and stood there as a grey button of the browser's own, for everybody, every turn. Each package's notes said that there was nothing to do. Look at the joined page, not at the notes.
- **A list with numbers in front is a ranking**, whatever the numbers were meant to be.
- `Object.assign(x, { get y() {…} })` reads the getter once and copies the value: a stub built that way answered "no dialog" for ever. And `/ 10 min$/` is also true of *1 h 10 min*: anchor both ends of what a player reads.
- **A proposed name has to be a name.** The first seat of *Play offline* was called *You*, and at a shared screen the log told whoever sat there of "your pool" when it was the other one's. The second person is for one reader who is known to be that one; everybody else is named.

**23 Dec 2026, later still (THE TABLE CAN BE READ — v2.7.2):**
- **What rises under the pointer must keep its place.** The hand closed up to a fan as it rose from the table's edge: of fourteen presses 0.3 s after pointing not one took the card that was pointed at, and eight took another. No test saw it, because every test pressed after the movement. Point, wait 0.1, 0.3 and 0.9 s, press, and
  compare the card that is taken with the one that was meant.
- **A default that changes is a change for everybody who never chose.** Who had settings from before is brought over once, told once, and has the way back beside the word. That word itself lay under another one ("Your turn!") for everybody it was meant for: look at a new note at the moment in which it appears, not alone.
- **A light is the answer of the door it stands at.** What can be played now is not a second rule: the light asks the functions that the card's play asks. `playAny` is not "somebody fits", it asks whether the right kind of thing is in play. The card pool found that in five minutes, and no test had.
- **A CSS variable on the board that changes with the zoom restyles every card on it** (6,700 elements a frame, 31 ms became 57). What scales with the camera is written on the few elements that need it, and the variable follows when the camera rests.
- **An arrow is judged by where it begins and ends.** Counting the cards it crosses let it leave the felt, begin on the neighbour and end beside the card that is meant. Draw five hundred at random tables and ask four questions of each.
- **A picture that belongs to one person must not be in the state.** One's own vampires are face up for oneself alone: `mineSeen` is asked where a card is drawn, and nothing of it is saved, sent or logged. Then nothing has to be taken out of what the others get.
- **The view goes away with the line.** Half of the page asked "am I in a room?" to know whether there is a table to look at. When the line broke, the next thing that was laid out took everybody else off the table, on every version until now. Ask for what you mean: `tableView()` is not `inRoom()`.

**23 Dec 2026 (THE PLAY EVENT — v2.7.0 / srv-2.7.0):**
- **Say it where it is known.** The page knew who played what at whom, wrote a sentence, and everybody else guessed it back out of the sentence. The facts go out from the code that has them; the sentence is for people.
- **A fact has its moment.** What an action *is* (its kind, its stealth, whom it is at) is known once the engine has read the line that announces it, and what it *costs* before it is paid. A value that is passed too early is a guess, so the line takes a function and asks it when the time has come.
- **Two copies of a rule are two rules.** Four of the differences between the server and the hotseat's bridge had never been a decision. One function called by both cannot differ, and three answers side by side on the same messages showed where they did.
- **An example that is tested is the documentation.** The examples in the protocol come from a real page, and the canary holds each to the relay and to its own line. It found on its first run that our reader threw away every vote that names its minion: the line names the Methuselah.
- **In 21,000 lines a name is taken.** A second `function stgOff` took the place of the first without a word, and a test of something else turned red. The suite counts the names now.
- **Record everything once.** A run of the whole suite with a recorder on what goes out showed every kind of line with and without its event in one table: quicker than thinking of the cases, and it found those nobody had thought of.
- **The last one I remember is not the last one that came.** A card that cancels another named the last play *with an event*; the last play had none, and an older card of a third player was cancelled in every reader's record. What a memory cannot hold has to stand in it as a gap (`id: null`). Found by the independent review.
- **A guard that answers can be asked.** To take a name away when it is that of somebody's hidden card sounds right, and a phrase comes back to its sender: whoever sent guesses would have read in the echo which was right. The relay compares a bare name with the sender's own cards and with nobody else's.
- **A switch that reaches nobody reports nothing.** The careless player's `--fast 500` was set on the bots a moment before there were any: the games ran at a person's pace, while the rig's own limit for *stands still* had followed the switch, so an ordinary influence phase was a stop, and it was first taken for a fault of the client. The rig now prints the pace it finds in the bots.
- **What goes on by itself must come off by itself.** The mark of a contested title is put on when the contest begins; when that was a slip which its player takes back, the mark has to go too, or somebody else's vampire loses its title for a round.

**23 Dec 2026, later still (THE SHARED TABLE COMES BACK — v2.6.201):**
- **A new field in a save is a new field in every file that is opened as a save.** `restoreGame` has seven callers, and one of them opens a file that anybody can have written. The Stage's own books hold ready-made lines, so the first version let a crafted file put markup into the page. Ask who else calls the reader before it
  reads more.
- **What runs in closures cannot be saved, and must not be saved around.** A bot's turn is a chain of functions that wait for each other. Freezing the bot in the middle of it gives a table that looks whole and stands still. Keep the last whole moment instead, and say in the log what is played again.
- **Freeze what you do not know by its shape, not by its name.** Plain data goes as it is, what a new object brings along is written as a *place* in it, timers stay out: so a bot of a later version freezes too. The proof is not the round trip but two copies of one table that go on with the same chance, compared to the last field.
  Four fields that were "not there" before and 0 after passed every round trip and were caught by that comparison.
- **A check that can be skipped will be.** The strictest step of the proof was skipped without a word when the table was not at rest just then, and the check of the instrument took any exception for "found". Assert that the comparison took place.
- **A mutant that survives is a missing test until the opposite is shown.** One line was removed as redundant because no test missed it. It was the line that keeps bots from playing twice when a person between them is ousted. Say in which game a line matters before you delete it.
- **The safe meaning belongs to the bare call.** `leaveHotseat()` is called from many places just to make room, so it puts the table aside; only `{ gone:true }`, behind a question, ends it. The other way round, the next caller loses somebody's evening.
- **Who opens a table has to set going again what was under way.** An `unpack` that feeds nothing also forgets the used card that was on its way to the ash heap.
- **Tests that are quick play another game.** The LIVE worlds switched the bots' pace and the chat floor off, and with it the very field that broke: twelve tests were green while *Resume* threw a bot away at nearly every real table with two of them. One world at the settings a player has, long enough for turn twelve, before a freeze is believed.
- **What one has no word for is left out and named, not thrown.** One unknown class in one field cost the bot its place at the table. And whatever is made anew begins its numbers above what lies there: two cards of one number are one picture.
- **Say that something is kept after it has been kept.** The table was "put aside" by its name, and with a full storage nothing had been written. Whoever promises asks the writer first, and there is one writer to ask.
- **A name is not a key.** Two players called the same shared one board, and nobody had tried it.

**23 Dec 2026, later still (EVERY DOOR TRIED — v2.6.200 / srv-2.6.60):**
- **A fuzz is worth what its judge knows and what its opening contains.** It had never loaded a match in which a hand was sealed, because its opening saved the match before anybody had sealed one: a server that hands somebody else's hand to whoever loads would have passed 200,000 messages. Plant faults you did not think of
  yourself, and ask of each class of fault: does the situation it needs ever arise?
- **A judge that asks the program for the rules is blind to the rule that falls out.** Who may pass a turn, chat or see a save stands in the fuzz in its own words now, not read from the server.
- **Compare what comes back with what was there, and also what each page is told.** Disk against disk, a field that the snapshot never held was missing on both sides, and nobody noticed that a restart forgot the host's view of the table.
- **Writing down what we believe finds what is not so.** The map for a reader from outside was to be a description. Two of its sentences could not be written: nobody behind the tunnel was counted, and one IPv6 line had as many addresses as it liked.
- **"Try again" is an answer that a program does not understand.** An `err` in the middle of a rejoin tears an older page's seat down, and a bot does not ask twice. What cannot be done now is kept and answered in its turn; the page is only told how long.
- **A number is data too.** Every word from outside was escaped, and thirty-three numbers were not, because they were numbers. `x|0` where it is put in; a gate that follows the string finds the next one.
- **An excuse by line number is wrong after the next merge.** The gate's exceptions go by function and expression, and one that no longer matches anything is an error as well.
- **Clean twice and compare.** `.trim().slice(0, 24)` can leave a blank at the end, and the second cleaning makes another name of it: the room stood in the list and could not be joined.
- **`test()` does not wait.** An async function given to it passes on anything, on the old client too. It refuses one now. Run every new test against the version before.
- **A document that is patched by hand has left its generator.** The Host Guide's generator said v1.8, the file was at 1.9, and half of it was no longer true. Its words are data now, and a test compares the two.
- **What a stranger's program reads of the page is written for strangers.** `og:url` led every link to a room to the front page. A shared link says what Elysium is, and nothing of the room.
- **Two packages that each teach a dialog the same thing merge without a conflict and act twice.** One Enter joined the table two times, and the second time read "That name is taken". After a merge, look for two handlers on one element.
- **What happens at once in a test has a gap at a table.** A bot says *Block!* and opens its counter a second later, and a stealth card that was played in that second was counted by nobody. Play the gap: at 0, at 500 and at 1000 ms.
- **What everybody has to see is kept inside what everybody's window shows**, not inside mine: the Edge's token went out to the rim of a wide window and was gone in a narrower one. And a table is tried in more than one shape: 1366 × 768 happens to be the table's own.
- **The tests that touch a change are chosen by the one who made it.** The mend for a lost stealth let the stealth of a closed action into the next block. An old test under another name knew that fault by heart, and only the whole suite ran it. And the mend of the mend lost the point again in two ways that a second reader found. Look at a mend with the suspicion one had
  for the fault.
- **A recipe is tried by following it.** "Unpack the archive into the folder" was right, but for the folder that the archive has inside: 270 MB, and no picture on the evening without internet for which it was written.

**23 Dec 2026, the last look (AN EVENING PLAYED THROUGH — v2.6.199 / srv-2.6.59):**
- **A suite tries what its author thought of; an evening tries the rest.** 746 tests were green, and nobody had been ousted at an online table and stayed to watch. Play a match to its end, with somebody leaving, somebody out and a line that drops, before a stack is called finished.
- **Play with the bots in the *other* player's window.** Every test at the Stage had them in its own. The question was read, and hushed as a bubble because the Stage has it, and the Stage had no button for it: two parts that each trusted the other, and a table that stood still for four minutes. When one part hides something because another shows it, ask the other whether it does.
- **A state that everything depends on is shown where the eye is.** *Reconnecting* stood in a panel that is closed and in a dialog that is closed. And what cannot reach the table is refused, not done here alone: the page that goes on by itself is the one the others wait for.
- **The order of a deploy is part of the release, and it is tried like code.** The note said *restart, then ask them to reload*; the runbook copied the page last. In between, a reload met the old page and its faults. The two files that belong together are now moved by one command.
- **Between two copies and no clock, ask which one has seen more.** Cards are nearly always played, raised and burned in one direction; that is a clock too, and it needs no field from an older server.
- **An empty list agrees with everything.** *Every card of the server's copy lies in this entry too* is true of no cards at all, and with nothing on the table last week's match was tonight's. The rule was mine, three hours old, with a test that pinned it. Ask each *every* what it says of none, and let somebody else read what was mended last.
- **An HTTP server's socket is half open by default.** `end` is not `close`: whoever hangs up without a close frame was at the table for a minute more, until a ping had failed. A proxy can hang up like that; a browser that is closed does not, so nobody had seen it.
- **What is computed from two messages is computed when the second one comes.** The loader's header was written with the match's turn and the lobby's seats, and the list of players that followed did not write it again.
- **Look at a panel as every role that sees it.** The host's row of buttons left the names no width at all, and it had stood so since October at least: whoever looked at the panel in a picture was no host.
- **A menu entry that is refused each time, or does something other than it says, is worse than none.** Of the six under *Host…* at a running online match, five did.
- **An alarm of the interface that asks each time is not read; one that asks before the last way back closes is.** Undo of a whole combat, and closing the window that the bots live in, ask. Undo of a card does not.
- **The pointer's way is part of the target.** From *Tokens ▸* to *Green +1* the straight line crosses *Send card ▸*; its list took the place at once and the press fell on another entry: fifteen of fifteen tries with a scripted mouse, at every speed, eleven of them on *To burned*. Nobody had reported it: it reads as one's own slip.

**23 Dec 2026, after the releases (THE WATCHDOG SAYS HOW FAR):**
- **A green light answers the question it was built for, and is read as the answer to another.** The watchdog asked *are these bytes ours?* and everybody read *is the site up to date?* It said OK while the site stood 25 days behind. Let the first line say what was found, with its age, and not only whether it is well.
- **A check that sometimes does not run cannot be required.** With a path filter on the workflow, a pull request that touches none of the paths waits for ever for a check that never comes. Let the job always run, and let it decide by itself what there is to do.
- **What we have written ourselves is no evidence.** *The automated deploy* stood in twelve notes, each copied from the one before; nobody had seen it. The repository could be searched for it in a minute, and the site's own bytes say when it last followed a merge.
- **An alarm is tried with the worst answer, which is none.** Each request waited as long as the site liked, and at the job's own limit GitHub cancels the job together with the step that sends the line. The one case the alarm was for would have been silent. Give every wait a limit of its own, well inside the outer one.
- **List what is somebody else's, not what is yours.** The gates ran for the paths on a list, so a new directory that both halves write was on nobody's. Turned round, what nobody has thought of is checked.

**23 Dec 2026, last (WHAT THE PAGE SAYS IS SO — v2.6.198 / srv-2.6.58):**
- **A promise in the interface is part of the program, and nothing tests it.** *Anonymous* was true when it was written; the ten last lines of the log came to the report later, and with them every name at the table. A sentence about data now has a test that builds
  the record and reads it, and the record's author has the sentence in view (the manifest and About name each other).
- **Take the names out before anything is cut.** A line of 200 characters ended in half a name, and half a name is no name to the one who replaces them.
- **A name is a word.** Somebody called Al is in *Alastor*, and *Ann* is in *Ann Marie*: whole words, the longest first, and all in one pass, or the second round reads what the first one wrote.
- **A limit of size is no limit of age.** The error log was cut at a size it reaches only on a busy host; on a quiet one a report stayed for ever. And what is to be done once a day is done at the start as well: a server that is restarted every day never gets a day old.
- **One text said on every copy of the page is true for one of them.** What is so of the official server stands on a page that came from it, and on no other.
- **What must work when everything else has failed may read nothing that comes later.** The list of names asked a `let` that stood seven thousand lines further down. A report that was due while the page was still being built stopped there, inside its own `try`, and the week without policy reports that is to decide whether the
  policy may block would have been quiet for that reason. A test now lets the page start with a report already waiting.
- **"Encrypted" is a word about one file, not about the room it lies in.** The hand is sealed, and beside it lie the deck as it was loaded, what is left of it and the board: what is missing is the hand. Before a sentence says who cannot read something, take everything that person has and try to work it out.

**23 Dec 2026, later (THE SEAT COMES BACK — v2.6.197 / srv-2.6.57):**
- **An open question is time in which everything else goes on.** While *Restore your board?* stood on the screen, the timers sent the empty board and the empty hand, and the server kept them. Take what is there first; ask, if at all, about what
  can still be changed. The same dialog could be answered by a press that was meant for another one.
- **Two readers of one thing drift apart.** The server's copy of a board had a reader of its own, and it had missed nine fields over a year, one release at a time. It is now put into the shape of a save and read by the reader of saves,
  and a test sends a board with an unusual value in every field out and back.
- **Two messages that are one picture go in one step.** The hand and the board belong together: a page that closed between them left a card on both sides or on neither. In one step the worst copy is an old one, never an impossible one.
- **Never compare two clocks.** Which copy is newer is asked as *how long ago*: the server says its age in milliseconds by its clock, the page its own by its own. And ask first whether the copies are of the same match, then whether they
  fit the piles, and only then how old they are.
- **A name that is worked out when something is written belongs to whoever is there then.** The autosave took its name from the room at each write, so a lobby and a hotseat deleted the solo game. A record gets its name when the thing is made.
- **Who is next, asked at the moment of telling, is wrong when two things happen at once.** Two ousts of one event are told one after the other; the first one is out when the second is told. Keep since when, and what has begun since.
- **What comes back by itself must say everything it said the first time.** The page's own rejoin left out its version, so the server took it for an old page at the next loaded match and sent it away. The same rejoin brought a watcher back three seconds after the host
  had removed them: a page needs to hear *you were sent away* apart from *the line is gone*.
- **A guard belongs to every writer of the thing, not to the one that was found.** The autosave rested while the seat was open in another tab; the save at closing did not, and the tab that closed last won. Both now ask one function.
- **A time window alone is no event.** Two ousts within five seconds were one event, until the host cleared two empty chairs, or two players gave up at the end of an evening. A window needs a second condition that says what the two have in common (here: both out of pool).
- **A mark that says *this is the last word* outlives the moment it was true.** The save that a closing page wrote was marked as its last, so that it won over a server's copy that arrived a blink later. Ten seconds after the reload the mark still stood, and took back a card that had been played since. What the
  mark was for can be asked of the two copies themselves: do they tell the same?
- **An order beats a clock.** Which of two copies is newer was asked of the time since: when the line went, when the board came. But a page notices a dead line late, and saves an old table with the time of the saving. The server now numbers the lines of a seat, and a copy that came by an earlier line than the
  server's is out of date. Where one side can count, let it count.
- **Ask who else has it before you throw a copy away.** Two copies of a seat, the newer one counts -- and in a room without a password the newer one has no hand. The rule was right for the board and lost the hand.
- **A mend is new code.** The second look at the mended draft found as much as the first look at the draft, and all of it in what the first one had led to. Give the mends to the same readers, with their own scripts, before anything is counted as done.
- **"There is none" and "I do not know" are two answers.** A page that comes back is told when the shared counters are closed. After a restart the server had none to tell of and said *closed*, and that ended the combat on every screen. Whoever has just started, or could not open something, does not know: it says so, or nothing.
- **Is it the same one? Ask for a mark, not for a time.** Board and hand are one copy, and one number said how old both were. A page that cannot open the hand sends boards; the number moved on, and the browser that did have the hand was told that its copy was old. The first mend gave the hand a number too, and a test for
  something else showed the next hole: within one line the browser's copy can be the older one. Now the copy says *which* sealed hand it was made beside, and the server either still holds that one or it does not.
- **Before you delete, ask whose word it was that made it worthless.** *The table is gone* and *your seat is somebody else's* both came as "you cannot rejoin", and the page threw its copy away in both cases. In the second one it can be the only copy there is.
- **A test table that copies a rule of the server copies its fault.** The loopback table closed a line the way the server did, seat only, and so nobody saw that a watcher was never taken off the list. The table now calls the server's own function.

**23 Dec 2026 (THE HAND STAYS HIDDEN — v2.6.196 / srv-2.6.56):**
- **An id that two lists count up from one is two ids.** The board was numbered anew when it came back, the hand kept its numbers, and both began at c1. Whoever recreates things from a copy
  uses the copy's ids, and moves the counter past all of them before the first one is made.
- **A Map that is written with a taken key loses a card without a word.** `makeCard` overwrote; the zones still listed the id, so everything looked whole and named the wrong card. The place where
  a thing gets its id is the place to refuse a taken one.
- **Publishing asks two things: is it listed here, and does it say that it lies here.** One of them alone published the hand. The second question costs nothing and stops the next fault of this kind, too.
- **695 green tests and a hand in the open.** Each side was tested with messages written by hand for it, and in those the ids never met. A sequence between client and server is tested with both of them running
  (`test-loopback.js`); a virtual clock makes thirty seconds of it cost nothing.
- **The judge must not get its facts from the accused.** A check that no hand card is on the published board passes when the faulty page has already put it there. The loopback table keeps its own list of
  the names it has laid face up, and every other name that reaches another page is a leak.
- **What the faulty version wrote is still there after the mending.** The new page read its own copies right and a copy that v2.6.195 had made after the fault wrong: the hand's names were on that board already. A fix
  of what is written needs a test that reads what the old version wrote (deal, restore and save on the old client; load on the new one).
- **A question that a player answers by acting must see that they acted.** "Burn the one that is wrong" came back at every reload, because the server never got the hand's new id. Follow a message to the state it asks for.
- **A toast that another toast follows in the same step is never read.** The test collected all of them and passed; in the browser only the last one stood. Assert on the one that stays.
- **A stub that stands in front of a global hides it from the tests that swap it.** The harness first passed the clock and the socket to every client, and a test that replaces `global.WebSocket` no longer
  reached it. Shadow only what the test hands over.

**22 Dec 2026, night (ONE LIST — documents only):**
- **A pull request's answer may stand in its comments.** Three reviews were read as files, and START-HERE said that three of their findings and two of the reports were not tried. Both
  cross-checks, a browser run among them, stood in the comments since the 17th. `gh api …/issues/N/comments` belongs to reading a request.
- **An open point that lives in five sections is decided five times.** Fifteen of the points carried along had been settled for weeks, some since October, and the next session read them as
  open. One list, a line deleted when it is done, and each line held against the code on the day the list is made.

**22 Dec 2026, last (READ THE CARD — v2.6.195 / srv-2.6.56, engine 1.2.0):**
- **A rule on a card belongs to a level.** The biggest class of faults: a sentence printed on one level was held against the whole card
  (25 cards for "Only usable by …" alone, Second Tradition: Domain among them), or its number was read at another one. Every question
  about a card takes the mode now, and the mode knows which lines it builds on (`said(text, mode)`).
- **One question, one function.** Who may play a card was answered in four places (the sheet, the Stage's buttons, the block step, the wake), and
  each had its own holes. `playCands` answers it once, with reasons; a button is the case with no reasons.
- **A number under an "if" is two facts.** Read as one it is always there (Bloodwork's stealth) or never (Aire of Elation's extra bleed). The engine keeps
  the number and its condition, in the card's words; the table answers what it can see, and only what it cannot is asked.
- **Whoever mends a point does not tick it off.** Eight packages reported their part of the list as done, every suite was green, and a starter-deck
  card had not been touched by any of them. Four readers who had mended nothing took the 273 points against the finished client: 191 held, 68 in part, 14 not.
- **Test the situation beside the usual one.** The forty faults they found on top have one shape. The card does right where one tries it, and wrong next to it:
  nobody on the table fits; one lies there already; two levels are worth the same; somebody other than the blocker plays the intercept; both sides claim
  the title; the other side of the table plays the card. Each of these is a line in a test, once it has a name.
- **A new question is a possible false alarm.** The second set of packages put many new reasons and questions in front of a play, and a cross-check that
  played ordinary turns on both versions and compared every question found nineteen that should not be there. Count what a guard asks when nothing
  is wrong before it ships.
- **Before "the bots do not know this", grep the bundle for the line.** For half a day the Stage told players that an acting bot knows no reaction that ends
  the action, and what to press instead. v0.7.0 writes a line for it and obeys the same line from anybody. We had never sent it.
- **Two who can answer are two answers.** The best single answer hid the other one: of two vampires the one who takes 3 off a bleed of 5 stood on the button,
  and the one who takes all of it, but locks for it, was not to be seen.
- **Read the clock before you subtract.** A watcher took "damage has been taken" and "blood left" at two moments, counted the damage twice and called a
  vampire with 3 blood torpid. Take the snapshot first, then the difference.
- **Right by the rulebook, wrong at this table.** A contested title is nobody's. But a bot neither pays nor yields and goes on voting, so the rule applied by one
  side alone took the title from the only one who follows it.
- **Two packages can learn the same card.** Elen Kamjian's +1 was read by one function in each of two, and she bled for 3 until a test caught it. After a merge,
  look for what both sides have taught, not only for what conflicts.
- **A patch that writes two files writes them both at the end.** One that stops at an anchor between them leaves a client whose halves do not fit.
- **Assert on what is painted.** A hint for the combat was put in the state and shown by a view that is not on screen during a combat. The test on the state was
  green; the one on the rendered HTML was not.
- **Keep apart what is true of the minion and what is true of the table.** "There is no action" is one sentence at the top of the sheet; as a
  reason against each of five vampires it reads as five faults of theirs (`late.all`).
- **An id belongs to a board.** Card ids start over at every seat of a hotseat (`c1`, `c2` …). Whatever is kept across a change of chairs (a card to
  sweep, intercept given in advance, a counter's timer) needs its seat beside the id: a delayed sweep burned the NEXT player's card.
- **Undo is a message, not only a snapshot.** Restoring my own board leaves the table with a bleed that is 2 too high and an action nobody
  is taking. A step notes what it has told the others (`undoNote`) and Undo tells it back, in lines every reader knows already.
- **What the client does by itself is no change made by hand.** The outcome compares the board with how it stood when the action began. A price
  paid on the way looked like a player's own correction, and a hunt then gave no blood. Whatever the table pays moves the yardstick along (`stgPaid`).
- **A computed number beats a stored one.** The hand size was added to and taken from as cards came and went; a stolen card, an Undo or a
  reload left it wrong for the rest of the game. `handMax()` reads the table each time.
- **Play the pool.** Reading 4,000 texts in classes finds what a pattern gets wrong; playing every card at every level finds what the client then
  does with the right reading (a cost paid twice, a card on the wrong minion). Forty seconds, and the list of differences is short enough to read.
- **Several hands in one 2.3 MB file:** give each package its own functions, start all of them from the same base, merge three ways one at a time with
  the tests between, and let the merge leave the embedded engine out (merge the module, then embed). Forty-odd conflicts, nearly all where two
  packages had added something at the same spot. A package that brings a script for its own conflicts saves the lead an hour.
- **An async test can wait for ever.** One that awaits a question nobody answers stopped the suite in silence. Every test has a time limit now, and
  the run says which one it was.
- **A button that needs no card says that the thing is free.** "+1 stealth" beside the cards that give stealth was pressed as if it were an answer.
  What is done by hand stands apart, in one quiet menu.
- **The line comment in the middle of a one-line function: a third time.** It parses, the tests nearby pass, and the level is gone from every play
  line. After a patch by script, run the round's own tests before the next patch.

**22 Dec 2026, later (ONE WAY OUT OF THE HAND — v2.6.194 / srv-2.6.56):**
- **Keep a rule where the state changes, not in each gesture.** Five gestures played a card, each with its own idea of the level, the
  price and the replacement, and they did not agree. The replacement now sits in `move`, `attach` and `destroyLocal`, where a card
  leaves the hand, and a sixth gesture gets it for nothing.
- **Weigh the two ways of being wrong.** "Stays in play" was judged by the words that put a card in play, and 176 cards that only call
  themselves a location were swept away. A card too many on the table is a drag away; one in the ash heap is lost to the game. In
  doubt it stays.
- **Read the whole pool, not examples.** Printing the engine's reading of all 4,000 cards by class, and looking at each class, found
  240 modes called directed because of a later "as a Ⓓ action", five wrong stealths and 23 wrong sects. Every fixture was green.
- **The price of a card is asked while it is still in the hand,** or it counts itself: a location that makes locations cheaper paid
  one less for itself. `playSpares(F, who, self)`.
- **The undo point goes after the last answer and before the first change.** The master action was counted before the snapshot, so
  Undo gave back the card and not the action. And a test of "one step" needs two changes that would have been two steps: the first
  version of it passed without the code.
- **A question takes time.** After every `await` the card may be gone: another player sat down, Undo, a redeal. Ask (`here()`) before
  acting on the answer.
- **`innerWidth` is the page's width, not the screen's.** On a phone whose page overflows it was 1,103 on a screen of 390, and the
  sheet stood outside. Use `visualViewport` for anything that has to be seen.
- **A line comment inside a one-line function eats the rest of it.** It happened twice this round (a patch that ended in `// …`). A
  comment put in the middle of a line is `/* … */`.
- **"No block" to a bot ends its bleed** unless its option `askHumansTotal` is on; a bounce that is played "after blocks are declined"
  had no moment. When a bot closes a window you need, look for its own knob before you work around it.
- **Let the careless player hold cards.** `stage-run.js cards` plays anything by any gesture and checks four sentences after every step
  (the hand is full, no card twice or nowhere, a minion card has a minion and a master none, each price once at its moment). It found
  the open action whose card stayed behind at the turn's end; in some twenty games after that it found nothing more.

**22 Dec 2026 (THE STAGE — v2.6.193 / srv-2.6.55):**
- **Read the table's words; do not add a message.** Every screen reads the same frozen lines, phrases and counters and arrives at the
  same state, so a bot, an older client and a spectator needed no change. The price is a grammar that must know every shape: a new §12
  line that starts, answers or ends an action also goes into `elysium-rules.js` (`G`) with a test.
- **A bot's words, its `status()` and its counters arrive in three orders.** It asks before its own strike is on the counters, writes
  all of its counters at once (a write on its way wipes your press), and never wipes the last pair's strike label. So: never walk a
  step back for a bot, wait for the number that belongs to a named strike, key a strike by round and pair, and put a wiped press back.
- **A bot's own state runs ahead of its words.** `status()` can already wait on its NEXT question while the line that asks it is still
  paced. A button that answered "the bot's open question" answered an action nobody had seen, and the block was lost. Answer the
  question whose words are on the table; note right after your own word whether the window stayed open.
- **Say Pass, not the verdict.** The verdict line ends the attempt for a bot at once. A Pass lets it play the stealth it was about to
  play, and it declares the verdict itself.
- **The combatant is the one the action names.** The client's default (whoever blocked last) put a failed blocker into the combat
  instead of the rush's target. The state of the action knows; ask it first.
- **`forced:true` is somebody else's oust.** The Stage's "Leave the game" called `ousted({ forced:true })`, the path for a server that has
  already paid, and the predator got nothing. A flag's name says what it does, not who may use it: read the callers.
- **A turn that comes back must ask whether its owner is still there.** The next human was chosen before the bots played, and one of
  them ousted that human. The turn went to an empty seat.
- **"It resolves" means "it is over" to a bot.** Said by a human when a political action succeeds, it makes the bots forget the
  referendum. The Stage moves to the terms in silence and says the phrase after the count.
- **Between people the same phrase is only the actor's word.** The other side may still react. The old tracker of a bleed forgot the
  bleed at the phrase, so a bounce after it was refused, and no game against bots could show it. Test people against people too: three
  browsers and the real server (a script presses one named button at a time) found that, a press that answered itself, and the next one.
- **A spectator's welcome is built in another place than a player's.** `joinReply` carried the helper policy and the live tally, the
  spectator's `joined` did not, so a spectator's client used its own Tournament mode setting (on in a fresh browser) and showed no action
  at all, for as long as the policy has existed. A field added to one welcome belongs in the other.
- **A shout is not yet a blocker.** A bot says "Block!" first and names its minion a moment later, or takes the shout back with a Pass.
  The Stage offered "Go on" between the two, and the bots fought the whole combat a step apart, 20 s a step. Wait for the name, and
  count a quiet moment from the last word of either side, not from the first.
- **The counters can be ahead of the line that explains them.** A combat that opened before "block succeeds" was read had its second
  combatant wiped by the line. A step that arrives late may add what is missing; it never empties what is known.
- **A bot reads some announcements as news.** A card action, a diablerie, another's rescue: it answers none of them. "Any blocks?" does it.
- **The one place a helper may write is its own seat's board.** Everything else is a request (`ctrl` to a bot) or a line. At a hotseat
  the other human's board is not on the screen: queue the job and do it when they sit down.
- **Bookkeeping needs a "before".** Note the board when the action begins and compare: a pool the player already lowered must not be
  lowered again, and a second "It resolves" must do nothing.
- **`move(c,'ash')` refuses a vampire and says so in the log.** Burn a crypt card to `burned`. Two rules of the Stage (a vampire
  destroyed in combat, a diablerie) failed quietly on it until a test looked at the zone instead of the sentence.
- **`move()` takes display coordinates for the ready region and canonical ones elsewhere.** On the free board use `pubXform` first, or
  the vampire lands a third of the table away.
- **A random player finds what a script does not.** `auto.js`-style play (press a likely button, now and then an unlikely one) against
  three bots found a nameless combat, a wiped press and a deadlock on an additional strike that every scripted scenario had passed.
- **A test that measures with its own numbers proves its own numbers.** The camp test first used a card of 100 × 140; the client's is
  84 × 118, and the "overlap" was the test's.
- **A live test that fails now and then has a cause; find it before pressing re-run.** The v2.6.189 test of the late wait was red on this
  round's first CI run. It failed on the previous client as well, one run in ten: it looked a vampire's Disciplines up one level too
  high, never found Dominate, and took the first card dealt. With Brock Sterling that bot can only pass. Ninety runs since, none red.
- **An old test that fails is a question.** "My +1 stealth is still on my screen" caught a default stealth given to an action nobody
  had announced.

**27 Nov 2026, later still (THE TOUR LEARNS THE WHEEL — v2.6.192):**
- **A tutorial text that names a setting reads the setting.** The move's key is a choice, so the pool step names it through
  `tutXferKey()` and says nothing when the move is off, as the shortcuts' texts read `keyBinds` through `tutKey`.
- **Add to a pinned sentence, do not reword it.** The v2.6.181 test pins the two panning sentences; the double-click went after them.
- **One step can be checked in a browser without its chapter.** Set `tut` by hand (`active`, `secId`, `steps`, `idx` one before the
  step), add `on` to `#tutLayer`, start `tutTick` and call `tutGo(1)`: step 0's `onEnter` never runs. A Structured step on a Classic
  table moves on by itself, so read its bubble in the same evaluate that shows it.

**27 Nov 2026, later (BLOOD ON THE WHEEL — v2.6.191):**
- **Shift turns a mouse wheel horizontal in Chrome and on macOS.** The event arrives with `deltaY` 0 and the step in `deltaX`, so
  a handler that reads `deltaY < 0` counts every Shift notch down (the card's wheel did) and the felt's zoom zoomed out on every one.
  Read the step as `deltaY || deltaX` (`wheelStep`). Headless Chrome's synthetic Shift + wheel stays vertical, so a browser test
  sends the horizontal shape itself.
- **Decide what the rest of the table does with the modifier held.** A gesture aimed at a card meets the felt the moment the pointer
  slips off it. Here the felt and the pool globes ignore the wheel while the key is held, except Ctrl, which a touchpad's pinch sends.
- **The board's publish rode on the coalesced log line.** `log()` → `scheduleSave()` → `schedulePush()`: a counter changed by the
  wheel left this client only when its line was written. A line that waits longer than the push has to save on each tick itself.
- **A static test that reads a listener's body breaks when the body moves.** v2.6.103 scans every wheel listener for
  `stopPropagation()`. Keep the refusals inline and hand the rest to a named function the suite can drive (`cardWheel`).
- **A new gesture can turn an old test's sequence into itself.** The v2.6.181 pan test's two quick presses at one spot are now a
  double-click. A test about something else clears the gesture's memory (`A._mclick = null`) and says why.
- **A press that changes the view must still own its release.** The double-click's second press starts a pan object that pans nothing,
  so its moves and its release stay the table's, as a pan's do, and nothing under the pointer sees them.
- **Mutate the new code to test the new tests.** Twelve one-line mutations, each caught; the twelfth needed both guards on the second
  press removed, and the test a check after the release, because `requestAnimationFrame` never runs under the harness.
- **Let a card settle before a browser test points at it.** The first headless run measured the card mid-transition and scrolled the
  felt. Wait out the transition after `layout()` and after a view reset, then measure.

**27 Nov 2026 (THE PUBLIC REPOSITORY — v2.6.190):**
- **A nested CLAUDE.md is loaded whole when a session starts work in its folder.** `client/CLAUDE.md` had grown to 463 KB
  of release entries, and the first 76 lines alone (150 KB) arrived in the context before any work began. Keep the
  bootstrap's entries short: the release record belongs in the CHANGELOG, the narrative in the journal.
- **Freeze a cumulative log rather than rewrite it.** Some 80 % of the quotes sat in the history of four files. Moving that
  history verbatim to the private repository was mechanical and lossless; the judgment went into the 70 spans that stayed
  public. Measure where the hits sit before choosing between the two.
- **A Swedish-quote detector misses English renderings of the owner's words.** Earlier sessions often translated a request
  into English inside quote marks. Look for a quoted span shortly after the owner's name, the role or a private name, then
  run a second, broader pass with cue words (asked, said, report). The second pass found five quotes the first one missed, and the scan's review list of the whole tree four more.
- **Find private names by subtraction, then read each in context.** Capitalised words that are not card names (KRCG's dump)
  and never appear in lower case elsewhere in the corpus left a list short enough to read. In context, a name could be the
  client's own demo seat (`DEMO_NAMES`), an invented test name or a licence credit, and all of those stay.
- **A touched line is new text.** `--diff` reads every added line whole, so rewriting one quote in a one-line release entry
  turns the whole entry into new text, and every mention of the owner on it must name the owner by role.
- **Take the words file's text from the commit the round started from.** Two edit batches touched the same line, so the
  file on disk no longer held the original. The log keeps file and line; the text comes from `git show <base>:path`.
- **Prove a comments-only release by tokens, not by reading the diff.** acorn's tokenizer over every script, with the
  comments removed from styles and markup, gives one difference per file (the VERSION string) or a list of real changes.
  The previous client against the new suite with identical per-test lines is the second half of the proof.
- **Guard a rewrite keyed by line number with an automatic invariant.** The translated title index kept its `code` spans
  and its heading level line for line, so a misnumbered line would have stopped the script instead of landing in the file.

**26 Nov 2026, evening (THE HANDOFFS ANSWERED — v2.6.189):**
- **A new bot rung has three readers on our side.** A rung the bot's `status()` names shows up in the bot box's row (its
  label), in the ring's lights and in the play button's title. A rung with no label renders as 'Step' and lights nothing in
  the ring, and the table still works, so a missing label stays silent. Grep the released bot for `step === '` and its
  `status()` rungs when you consume a release, and give each new one its label and its lights.
- **A check that needs a file the run may not have is a loud skip, not a failure.** Five canary checks went red without
  `elysium-cardfx.json` beside the canary, which read as a regression in a run that was simply not given the library.
  Now they print SKIPPED. The other project's CI fails on that word, so their gate stays red when the file is missing,
  and nobody reads a skip as a pass.
- **Probe the released bot before writing its checks.** The same probe run with and without the card library showed
  which live checks depend on it: two of the eleven new ones. That decided what goes through `okFx`.
- **Read the other side's 'we will add X' against who owns X.** The bot project wrote that they would add the canary cases
  for their lines, but the canary is our file and their copy is read-only. We added the cases and said so in the reply,
  as with v0.6.217's lines.
- **The repository is public (26 Nov).** New text, including docs, commit messages and PR bodies, carries no chat quotes
  and no names of private persons, and the owner is named by role. A decision is written in our own words. The owner's
  name may stay in the existing files; other people's names and private conversations come out in a round of their own.

**24 Nov 2026, evening, later (THE RING AT THE POINTER — v2.6.188):**
- **The right button's `contextmenu` has no fixed moment.** macOS and Linux send it at the press, Windows at the release.
  A gesture that must tell a short right-click from a long one therefore holds back what the press already started and
  hands it on at the release. The touch long-press engine had solved the same problem: dispatch a genuine
  `contextmenu` at the press point, so every menu handler runs unchanged. Write both orders as tests with fake events,
  because a browser on one OS only ever shows one of them.
- **A gesture added to a shared input gets a narrow gate.** Only where it is wanted (tables with bots, the table area,
  a mouse), never where the old behaviour is the point (text fields keep the native menu, touch keeps its long-press),
  and a setting to switch it off. The only cost left is the menu opening at the release on macOS and Linux, and Off
  removes it.
- **A control a player may hide needs a way in and a way back.** The hub hides only while the ring at the pointer can be
  opened (the hold on, or a key bound, and never on touch), and it comes back by itself whenever the table waits on the
  player: a question, a bleed, Turn-based's play button. Hidden is `opacity:0; pointer-events:none` and out of the Tab
  order, but still focusable, so the keyboard path that focuses it keeps working.
- **A tutorial that teaches the default layout holds it without touching the player's choice.** The override is read
  where the choice is read (`rimOn()`), from flags that live while a chapter runs and across the prompt between two
  chapters, so the board does not switch behind the prompt and back. Declare such flags early: a function that
  `layout()` calls can run before a `const` further down the file exists, and reading it there is a TDZ error that kills
  the page.

**24 Nov 2026, evening (THE BOT RING — v2.6.187):**
- **What grows into place takes clicks where it is drawn on the way.** The ring's groups unfold from scale .72, and at
  that scale ring 3 (146–178 px) lies over ring 2 (92–140). With the pointer switched on together with the class, a tap
  on Reduce reduced the bleed by 3, and a fast mouse click had the same trap. A layer that animates in takes the pointer
  once it has arrived (`.live`, 170 ms after `.on`). The suite could not see it; a browser with real taps did.
- **A touch has no hover.** `pointerenter` fires for a touch just before `pointerdown`, so hover logic runs on every tap
  and opens the next ring under the finger. Hover belongs to the mouse and the pen; a touch opens a parent with its tap.
- **Fit the part that is open, not the whole.** One rotation for every fan at once left Block's fan 12 px off screen at
  the hub's home corner and 46 px in a corner. Each fan now slides along its own ring the least it can, and a sweep of
  every place the hub can stand, in six window sizes, pins that nothing leaves the window.
- **What fades out is still there when it starts to fade.** The hub placed itself when the visit ended, while ⌂ Home was
  still fading, and stayed below Home's old place. A cheap placement every tick (unless held or open) beats a change
  detector that fires one tick early.
- **A light is a promise.** At a hotseat with several humans the ring lit Reduce for a bleed at Anna while You played,
  and the bot reads a Reduce only from the seat it bleeds: the press went out and vanished. Lighting an answer the
  reader will ignore is worse than no light. Read the reader's rule (here `_onSay`'s `m.who === curTarget` and
  `L12.reduceBy`'s sender), then light, grey or say whose seat answers.
- **A line for people and a line for machines can travel together.** The bounce writes a sentence no bot reads, then the
  re-announce in the shape the bots already parse (their own bounce's). The canary pins both halves: the first matches no
  `L12` pattern, the second parses, and live bots follow it.

**24 Nov 2026, afternoon (THE TOUR CATCHES UP — v2.6.186):**
- **A tutorial is a second copy of the interface's words, and nothing tells it when the first copy changes.** Months of
  releases after it was written it still taught § for the Overview (the phase key since v2.6.118: pressing it changed the
  phase), an ankh icon, a ⚔ Join button, a 'List rooms' button and a blank password that can no longer save. The audit
  that finds this drives every chapter in a real browser with real gestures; a lint of the retired words keeps them out.
- **A key named in prose is read from the binding.** `tutKey('cycleView','V')` follows the player's own keymap; a literal
  in a text is a second source of truth that goes stale the day the default moves.
- **A browser script's stall is the script's until a probe says otherwise.** Two of three were ours: a diagonal path into a
  submenu crosses the parent menu's other rows and re-opens their submenus (enter sideways, then down), and a press under a
  centre-stage clone lands on the clone (`elementFromPoint` at the press point names it). Ask the page what is under the
  pointer before reading a stuck gate as a client bug.
- **What a guided tour changes for its own table it puts back.** `lob-setup` unchecks Suggested table setup and `tutEnd`
  restores it; a tour that leaves a player's lobby different from how they left it is a bug report waiting to happen.
- **A step counter counts what the player sees.** The branch `tutGo` skips was counted, so the counter jumped 5/20 to 9/20.

**24 Nov 2026, morning (THE SEARCH IS TOLD — v2.6.185 / srv-2.6.53):**
- **What only the client says, a modified client can leave unsaid.** A search, a fetch and a park were announced by
  the client alone; the server that performs them now tells the table, and the client stays quiet only on a server
  that does (`srvLogsPiles`), so no mix of versions loses a line -- the worst mix says it twice.
- **A list that is not an order must not carry one.** The search list was the pile, top-first; sorted by name it shows
  what is in the pile and nothing about where.

**24 Nov 2026 (THE SAVES HOLD — v2.6.184 / srv-2.6.52):**
- **A persistence promise is tested by killing the process, not by stopping it.** 'The table survives a restart' was
  true for SIGTERM and false for kill -9 (a card drawn twice; a young room lost) -- the clean stop flushes, so every test
  that stopped the server cleanly passed. The live section in `test-error-endpoint.js` kills with SIGKILL.
- **A group key is what the users think the group is.** Saves grouped by password alone joined strangers who chose the
  same phrase, and the empty password made every open room one group. Check what a key collides on, not only what it
  separates.
- **A claim about where hidden data lives is checked against the disk too.** 'Library and crypt exist only in server
  memory' was false since the first server: the snapshot and the saves carry them.
- **An exemption list gets a classification test.** `SNAP_SKIP` is pinned against every in-game verb, so a new verb must
  be named as persisted or skipped; skipping by mistake loses data, listing by mistake costs one coalesced write.

**23 Nov 2026, late night (THE LICENCE — no client release):**
- **A repository's own file is a root-only file, and a root-only file gets a check of its own.** The twin rule skips
  `ROOT_ONLY`, so a `LICENSE` that vanished or changed holder would pass it silently; `check-versions.js` now has a row that
  is red when the licence is missing or is not the one Johan chose. Whatever a list exempts from a gate needs its own
  assertion, or the exemption is a hole.

**23 Nov 2026, night (THE NAME STACKS UP — v2.6.183):**
- **A word joiner does not glue an inline-block.** Chrome keeps a line break after an atomic inline (the colour dot) even
  with U+2060 after it, so one long word left the dot alone on the first line. What holds: a `white-space:nowrap` span
  around the inline-block and the name's first grapheme. A line-breaking question is settled fastest on a `setContent`
  page with every variant side by side, measured (a Range over the first character against the dot).
- **`-webkit-line-clamp` needs `overflow:hidden`, and that cuts `text-shadow`.** Put the shadow on an unclipped ancestor
  as `filter:drop-shadow(...)`: the filter draws from what is visible, after the clip.
- **'Restore the pristine state' by removing an attribute assumes there was none.** `refreshPoolTargetMarks` removed the
  globe's title after a clear, believing the globe had no tooltip; an opponent's globe did (the right-click hint), and
  lost it at the first refresh, unnoticed since v2.6.22. Rebuild the owner's value instead of deleting it.
- **A prototype picture made a design question a one-word answer.** Injected CSS in the real client, a before/after
  crop, the defaults named in the proposal (92 px, two lines, the tooltip) -- the reply was 'kör'.

**23 Nov 2026, late evening (THE EDGE IN THE PANEL — v2.6.182):**
- **A word that names two things on screen gets a picture in the proposal.** On the Classic board 'the pool globe' is the
  globe on the felt AND the pool zone in the bottom panel. Johan meant the zone (L2's Edge sits in its pool zone), v2.6.181
  built the globe, and a whole release went to the wrong one. When a request's noun has two candidates, the proposal names
  the one it means -- with a screenshot or the element's place ('the panel's pool zone, top right') -- before building.
- **An empty flex item shrinks to nothing.** The player's colour dot is an empty inline-block; inside a flex container it
  has a min-content width of 0, so once the name overflowed the 64 px globe the dot was squeezed away. Anything with a
  fixed size and no content in a flex row gets `flex:none`. Only the browser showed it -- the CSS pins were all green.

**23 Nov 2026, evening (THE CENTRE IS A PLAYER'S — v2.6.181):**
- **A centrepiece belongs to a fixed layout.** The felt's clock and Edge button were placed for the 5-seat pentagon's empty
  middle (v2.5.47 calibrated it); on the free Classic board the centre is wherever a seat lands, and at three seats it was
  Bram's. On a board where players place things, nothing of the table's own sits on the felt: it goes to a panel, or to the
  player's own object (the Edge on the pool globe).
- **An early return also skips the side duty.** `updateL3Timer` returned when there was no felt timer, and its last line
  painted the Table panel's row: taking the timer away would have frozen the row. When a function returns early, read what
  runs after the return, not only what the guard protects.
- **A flag beside a DOM state drifts the first time someone touches only one of them.** The start screen removed
  `#statsDock.open` and left `statsOpen` true, so the first TABLE click at every new table 'closed' a closed panel. A
  toggle reads what is on screen (`!classList.contains('open')`), and the flag follows it.
- **A chorded button release is a move.** Pointer Events send one pointerdown for the first button and one pointerup for
  the last; a button pressed or released in between arrives as a pointermove with new `buttons`. A gesture bound to one
  button reads `buttons` on every move (`!(buttons & 4)` ends the middle-button pan), or it outlives its button.
- **Document capture stops the closers too.** A pan that must win over every element under the pointer listens on
  document in the capture phase and stops propagation -- which also stops the bubble-phase 'any press closes this'
  listeners (the menu, the pinned preview, the counter stepper). Run them yourself, or the menu stays open over a moving
  table.
- **A harness that reads 0 for every size clamps every pan to 0.** `clampL3Pan` bounds the pan by the board's size, so in
  the stub no pan arithmetic was visible. The stub's shared element has an opt-in size seed (`__stubEl._dims`); a test
  seeds it, runs, and clears it in `finally`.

**23 Nov 2026 (THE CAMERA PANS — v2.6.180):**
- **A no-op stub keeps its callers' expectations alive.** `renderHand()` was parked as a stub so 'live refresh paths still
  call it'; the hand wheel called it to redraw the counter, and since v2.5.11 nothing redrew. The value changed, the log
  said so, the display did not, and the next `layout()` made it look like a jump (8/4). When a function becomes a stub,
  read what each caller expected it to draw, and give that one owner (`renderHandCount`).
- **The add-class / reflow / remove-class trick only animates from `display:none`.** On an element already shown, the
  transition starts at the reflow and is reversed in the same style pass, so nothing moves: the visit-to-visit slide in
  `switchView` never ran. Sample the computed style per frame before believing a transition exists.
- **View Transitions, the shape that works here:** name the moving element only while it moves (a class on `html`), give
  the root's old and new pictures `animation:none` so the rest of the page swaps at once, and clip the group
  (`overflow:clip`). Everything that floats over the named area (fixed tabs, the bot badge) must be named too, or it is
  drawn under the moving picture. A skipped transition rejects `ready` and `updateCallbackDone`: catch both, or the
  crash telemetry sees them. While it runs, pointer events go to the page root (a click is lost).
- **A transition that is AWAITED opens a teardown window.** The sweep now waits for the camera; a table left during that
  half second must not be written into. After every await on a table, check that the table still exists (here: the
  bridge seat), and park the way the existing awaits park, instead of resolving into a dead table.
- **Headless screenshots during a View Transition lie.** `page.screenshot` forced a frame that showed an empty table
  area, and another with the picture unclipped over the side panel. The CDP screencast (the compositor's own frames)
  showed neither. Judge motion from the screencast.
- **Make the choice that a test can see.** The pan's rules live in two pure functions (`camBlocked`, `camDir`), so the
  suite walks every rung and every direction without a browser; the browser run then only has to show that the pure
  answers reach the screen.

**19 Nov 2026, evening, later (THE BADGE STANDS UP — v2.6.179):**
- **A fixed overlay competes with every absolute layer in the root stacking context.** `#hotBotBtn` (fixed, z 60) lost to
  `#rview` (absolute, z 3500) because no ancestor of the visit makes a context. `elementFromPoint` at the button's centre
  shows who wins in one line; a screenshot alone showed only that the badge was gone.
- **Raise and place together.** The badge's own spot overlapped the visit's ⌂ Home, so a z-index alone would have broken
  a second button. Measure both rectangles before choosing where an overlay goes.

**19 Nov 2026, evening (TURN-BASED FROM THE START — v2.6.178):**
- **A default and a seed are two constants.** `BOTCFG0` was both what nothing stored means and what a new table gets. Changing
  the seed alone left the server, the bridge's merge and the 400-write twin as they were; changing `BOTCFG0` would have moved
  all three (mutant M4 shows the twin catching it).
- **A LIVE test can pass vacuously on the old client.** A wait is steppable before its question is on the wire, with no clock
  in any tempo, so 'no clock' read at that moment proves nothing. Watch the wait for longer than the question takes to
  go out (here 2.5 s; v2.6.177 showed 2954 ms left).
- **Make the default you are changing the common path, then walk it.** As an option, Turn-based was tried at a seat the
  human was already looking at. As the start, it meets every bot turn, where the camera visits the bot's seat and the
  ▶ lies under the visited mat. The click-through in the browser found that, not the suite.

**19 Nov 2026, later (THE ANSWER AFTER THE LINE — v2.6.177: the queued bridge, the drag's play line):**
- **The arm that looks most like the server can be the worse one.** A socket delivers in a later task, so a macrotask
  drain looked closest. On the bot project's own sim table it failed two of their six gates (a vampire attempting to
  block twice, ten ledger faults): the bots' 0 ms timers ran between the hops. The microtask drain passed all six and
  answered every window. When both halves can choose, measure on the other half's own tools before choosing.
- **A delivery inside the send is invisible at the human's pace and fatal at pace 0.** At paceMs 3100 the three arms
  played 95 of 96 matches the same. At pace 0 the synchronous bridge let 384 windows run out their clock. Measure a
  timing change at the fastest pace the other half uses, not only at ours.
- **A queue changes what 'right after' means in every test that reads a fake seat.** One getter on `parityTable`'s
  record (it flushes before it returns) fixed twenty of thirty-one failures at once; the rest had records of their own.
  A handler that writes the record must not read it through that getter, or it runs the next hop inside its own.
- **One builder for one line, on every path that writes it.** The drag path had its own copy of the play line, without
  the level and the aim. A second copy of a frozen line drifts the moment the first one changes (v2.6.106's
  `targetSuffix` and v2.6.158's level chooser never reached it).
- **A per-play choice stored on a card outlives the play.** `c._modeTxt` was never cleared, so a card back in hand wrote
  its old level again. Clear such a field where the choice is made, not where it is used.

**19 Nov 2026 (THE CARD THE BOTS SEE — v2.6.176, bot v0.6.230–234 consumed):**
- **'Is it sent on every path?' has a second half: 'does it arrive on every transport?'** Their question was about the
  client's play paths, and reading them all gave 'yes'. The gap was one layer down: the hotseat bridge passed a bot's
  clone on and never a human's. For any message the other half reads, list the transports too (the server's relay, the
  bridge) and probe each. The probe was twenty lines: a fake bot seat, one `log` as the control, one `cardFx`.
- **A control in OUR tests on what THEIR bot does not read is a lock on their side.** The canary's 'a card in the suffix
  is not taken' (and its twin in our LIVE test) made their widened reading fail our file. Pin a negative only for
  something we emit or rely on. For their readings pin positives, and report the rest in a line that counts nothing.
- **Probe with the shape the server would send, then vary one field.** Feeding the released bot the relay as the server
  shapes it showed the second fault at once: `target.kind:'crypt'` gave Sudden Reversal, `'lib'` gave `sr-decline`. The
  client had written `'lib'` for every cross-board target since the clone existed; nothing of ours read the field.
- **A cosmetic field is contract from the day the other half reads it.** The server's own comment calls `fx` cosmetic
  ('no state trusts it'). Since bot v0.6.186 and v0.6.232 it is how the bots see a human's cards. §8 says so now; a field
  of that message gets the care of a frozen line.
- **One message, two transports.** `cardFx` built the message inside the `mpSend(...)` call, so the hotseat had nothing to
  send. Build the object once, then choose the transport: the two cannot drift.
- **A twin compares bytes and must meet the drops.** `fxIn` against the real `GAME_HANDLERS.fx`: the same fourteen messages
  through both, the JSON text compared, nine relays and five drops with the count asserted.
- **A filtered scratch copy of the suite makes mutants cheap.** The suite has no filter and takes about 3.5 minutes. A
  scratch copy beside it, with `test` / `testA` / `testB` wrapped by a name filter, ran the new tests in seconds, so twelve
  mutants cost two minutes. Delete the copy before the commit. A mutant that survives is a finding about the code: here
  the `cid!=='pool'` guard is clarity, not behaviour.
- **Rig a real bot through its own functions.** In the browser the bot got a vampire in play with
  `_riseFromUnc(unc[0], 0)` (its own rise: the board push and the clone included) and a card by name into `hand`. The
  human's dialogs were answered by replacing `uiDialog`: Cancel for the hand reminder, OK for 'Ready to pass the turn?'.
  The first run's pass was cancelled by my own stub, and the smoke read 'the bot never took its turn'.

**15 Nov 2026 (THE AIM LETS GO — v2.6.175 / srv-2.6.51, bot v0.6.219–229 consumed):**
- **Probe the reader before you shape the line.** The ask was 'drop a stale target after a card play'. Feeding the
  released bot the client's own lines showed the real cost: a bleed with ANY card in its suffix was not taken as a bleed
  (the prey test wants no target or a pool target) -- so a fresh aim at the prey's vampire was as broken as the stale one.
  The fix became two rules (one aim per action; a bleed names a Methuselah), each pinned by a LIVE test with the reader.
- **A test that pins the other half's list turns red on a change their design allows.** v2.6.122's registry test pinned
  the extras to `[brandnew]`; their first new deck turned it red. Read the list from their release; pin only what is ours
  (the order, the label, the hidden key). The same round: a 'no X in the client' test met X in their embedded prose --
  strip the `helpDoc` templates in any such scan.
- **A used-flag lives with what it flags.** v2.6.23 kept the pool aim's flag in a module `let`; a per-seat aim needs it in
  `state` and in all four copies (`serializeGame`/`restoreGame`, `snapshot`/`restoreSnap`). And every restore path decides
  whether the open action survives: `restoreGame` without `handoff` runs `setPhase` WITH the batch-close, so a resume
  drops a used aim -- the test found it, and it is right (the played cards are re-baselined the same way).
- **A guard for an old bot belongs in the canary's helper, not in a later fix.** Section 8 called `_hMemoBoard` bare and
  crashed beside v0.6.218 -- the same lesson as section 7's `_cotHit`. Test optional methods with `typeof` where they are
  called.
- **The headless menu trap, again:** cards placed high on the felt sit under the Played tab, which opens when the pointer
  crosses the top centre; place test cards low and park the pointer between steps.

**11 Nov 2026, later (THE DEFAULT MOVED — v2.6.174, KRCG's v5 default and bot v0.6.217's lines):**
- **A data file's address is not its format.** v2.6.168 reached KRCG's v3 file by a second address and, from then on,
  treated "came by the second address" as "is the v3 file". When KRCG made v5 its default (8 Nov), that address served
  the v5 dump and the client called it 'the older v3 file' and stale. The client already measures the shape of what it
  reads (`vtesFmt`); let the shape decide what a file is, and let the address only say where to look. (The bot project
  has the same lesson as L-75: a data file's name is a contract with its reader.)
- **A grammar the other half keeps private can still be pinned -- through its reader.** The bot's Change of Target and
  abstain regexes are module constants, not in the exported `L12`. The canary feeds the documented lines to a live bot
  and reads what its parser does with them: the event its classifier records and the state it changes. That pins more
  than the regex would (the regex can match and the handler still ignore the line).
- **Probe the live counterpart before writing an assertion about it.** A ten-minute probe (each new line into a live
  bot, print the effect) showed that a rush opens a block window only when an unlocked minion OTHER than the target is
  there; the check I would have written from the handoff alone (the target blocks for itself) was wrong.
- **A destructive run must end in red lines, not a crash.** Against bot v0.6.216 the new section threw on a method
  v0.6.217 added (`_cotHit`), and the count of failing checks was lost with it. Guard every call into the counterpart
  (`typeof x === 'function' && …`, `L12[k] || /$^/`), so the older side reports what it lacks.
- **A human's card-play line names the selected card, not the acting one.** The client writes `VAMP plays CARD.` from
  the anchor (`activeAnchor()`: the card last clicked in play, while it stays selected) and `CARD was played.` without
  one; a right-click menu selects nothing, so declaring an action from it leaves the anchor where it was. Whatever a bot
  reads from a human's card-play line (the aim, the actor, now Change of Target) rests on that selection.

**11 Nov 2026 (THE WATCHED DOOR — v2.6.173 / srv-2.6.50, the bot project's security handoff):**
- **Name the threat each defence answers before choosing one.** A Content-Security-Policy sent by the server cannot
  protect against that server: whoever takes the box writes the header too. Against 'a taken-over server serves
  malicious JavaScript' the defences are not getting taken (the box), noticing (a check from OUTSIDE the box -- the
  served-bytes watchdog) and a way around (the client file from GitHub, which never runs code the server sends). The
  policy answers a different risk: script smuggled in through what other players write.
- **Hashes, not a nonce, when the served bytes must stay comparable.** A nonce changes the page on every request; the
  watchdog compares the served bytes with git. Let the server hash the file it is about to send, every script element,
  as a browser reads it (CR LF and CR become LF before the hash; comments are not scripts) -- then the header can never
  go stale when a new client is copied in without a restart.
- **Report-only is not seen everywhere an enforced policy is.** Measured in Chrome: an ENFORCED policy (header or
  `<meta>`) reaches the `blob:` tab the page opens (and the `about:blank` fallback) -- an unhashed script there does
  not run; the report-only one fires no report there. So a report-only week says nothing about documents the page
  opens: make their scripts hashable before enforcing (`#helpNavJs`: a `type="text/plain"` script element the page
  never runs, whose text the tab gets). Preview enforcement locally by swapping the header's name in a scratch copy of
  the server -- that run is what proved the help tab needed it.
- **A hash that groups by equality must be deterministic per server.** Saves are found by EQUAL password hashes across
  rooms (D4), so a per-room salt -- the textbook answer -- would have broken the save list. One salt per server, and
  carried INSIDE every hash (`s1$salt$key`): adopted from the data files at the first hash, no key file beside them to
  lose. And a hash of a hash migrates by WRAPPING: the old SHA-256 is what scrypt is fed, so every stored hash moves at
  boot instead of 'at the next correct join', and no fast hash is left on disk.
- **Remember only successes, keyed by the stored hash.** A cache keyed by the password alone answers faster for a
  password someone else uses -- a timing oracle across rooms. Keyed by the stored hash and filled only on success, a
  fast answer says only what the reply says anyway.
- **A file the other half releases does not belong in our checked list.** `SHA256SUMS` lists our 13 release files and
  not the bot bundle: their merges change those files and our gates never run on them, so listing them would turn our
  CI red the day after each bot release (the 21-seconds class again). The watchdog checks their files against git
  directly instead.
- **A watchdog has to be proven to fail, and to say 'could not check' apart from 'mismatch'.** `test-served-check.js`
  flips one bit of the served page (exit 1), serves CR LF (exit 0, said), and points at nothing (exit 2). A Cloudflare
  challenge to GitHub's runner must read as 'could not check', never as tampering.
- **The sandbox's agent proxy answers a mapped host's socket with a 403.** `--host-resolver-rules=MAP play.example.com
  127.0.0.1` loads the page directly, but Chrome sends the WebSocket through the proxy; add `--no-proxy-server` to test a
  non-local host name against a local server.
- **Inserting text after a line that ends in a `//` comment puts your comma inside the comment.** The harness's expose
  list broke that way (`... // the review's three,` + newline + the next key): append at the line's END only when the
  line has no comment, or put the comma before the comment.
- **A test that a memory is bounded must start from a known size.** The cache-bound test filled `PASS_OK` to its cap on
  top of entries an earlier step had left; the cap evicts one per insert, so it stayed one over. Clear first.

**6 Nov 2026 (TWENTY-ONE SECONDS — v2.6.172):**
- **A green PR check is a snapshot of the base it ran on.** #48's check ran at 10:26 UTC on a root with bot v0.6.216;
  #47 (bot v0.6.217) was merged 21 s before #48, nine hours later. Our workflow skips the bot's files, so nothing ran
  between the two merges, and main's first client push after them went red and stayed red until 6 Nov. When the other
  half merges while a PR of ours is open, update ours from `main` and merge on the new run: re-running the old run checks
  out its old merge commit.
- **When a re-issued page drifts, diff it before you embed it.** `--check` said 66,025 vs 66,025 chars: the same length,
  so most likely a version swap. Splitting both bodies a tag per line and diffing them showed the three spots (the chip,
  the footer's version, its counts) in a second, and the footer's 156 curated beside the body's stale 144: a note for
  their guide, which we embed verbatim and never edit.
- **Read the whole handoff, not its summary.** Its §3 asked for the re-embed, its §2 for §12 and the canary. A patch
  scoped to the ask ships; the rest goes on the open list and into the reply, with the line shapes copied into the
  context doc so the next round does not have to start from the handoff alone.

**3 Nov 2026 (THE LINES WE OWED — v2.6.171):**
- **Count a fallback copy before you call it ready.** Our 1 Nov reply said the data repo's `vtes-v5.json` was "now the file
  with the new cards" -- the file TYPE was, the copy was the 14 Oct dump (4,149 cards) and had no `expansions.json` beside it.
  Before telling the other project a mirror serves them, count it (cards, the newest card) and run their own gate on it
  (`krcg-v5.js` + `test-cardfx.js` in a scratch copy of `bot/`: 305/5 on the old copy, 310/0 on the new).
- **A handoff's "note" can be a parser.** The location's intercept lock was asked as a §12 note; the bots read it
  (`NET_LOCK_IC`, added by their egress review after the handoff was drafted). Before documenting a bot line, grep
  `elysium-bot.js` for a regex that matches it: a reader makes it contract, no reader makes it table talk.
- **A line whose regex is not in `L12` can only be pinned through its effect.** ARCHON_BURN and NET_LOCK_IC are module
  constants; the canary feeds the line to a live bot's `_onLog` and asserts the state the handoff names, with a control
  where the check is an absence (an ordinary play line fills the action memory; Archon Investigation's must not).
- **Answer a panel question by rendering the panel.** In headless Chromium: inject `net.roster`, `net.boards[seat].pub`,
  `net.you`, `net.turnSeat`, `helper.resCombat`, set `avr` to the tally their code writes, call `avrRender()` and read
  `#avrDuel` / `#avrPh`. Two minutes, and the answer names what each field drives (the stale pair-1 label, the missing
  '+1 strike') instead of 'we found nothing'.

**2 Nov 2026 (THE COPY YOU HAVE, the second pass — v2.6.170):**
- **A fix that rests on an invariant needs every writer checked against it.** v2.6.169's fix relied on "a kept copy stays
  stale", but the From-file names path rewrote the record with a fresh `ts`. I had even edited that line (to carry
  `fallback`) without seeing it. When a fix depends on a field, grep every write of that field.
- **Re-reading the saved copy is only safe when it IS the copy in use.** With late names and async saves, a fresh
  download can be in use while the saved record is older. Track which record holds the copy in use (`cardDBRecTs`), and
  refuse, or keep what you have, when they differ.
- **Ask the reviewer again after the fix.** The first pass found the two faults, and the second found the path back to
  the first one, in about a quarter of the time, because the reviewer already had the context.

**2 Nov 2026 (THE COPY YOU HAVE — v2.6.169):**
- **A fallback must never replace something better.** v2.6.168's chain was "the new file, else the old file", written as
  if there were nothing in between. There was: the copy already in the browser, newer than the old file. Order the
  sources by what they hold, and let a failure keep what you have instead of trading down.
- **A test can pin a bug instead of catching it.** "A stamped copy keeps the weekly rule" asserted exactly the behaviour
  that made the downgrade last a week. When a test asserts a rule, ask which record the rule will meet in practice (here:
  the v3 file read only because the dump failed).
- **Nothing that is merely nice to have may hold the table.** The starter names are cosmetic, and the built-in table
  already has them, but the local tier waited for them without a time limit. Use the data the moment it arrives, let the
  extra arrive later, bound every optional request, and guard the late answer with a load counter, so it never rebuilds
  or caches over a newer load.
- **A fixture that cannot tell the cases apart proves nothing.** The G2 and the advanced Theo Bell share capacity 7, so a
  capacity check could not see the wrong owner. A boot test whose served names match the built-in ones could not see who
  named the bundle. Assert on a field that differs.
- **Compare cards, not spellings.** The era badge looked names up in a set of printed names. Any second spelling (older
  tools, KRCG's v3 file) fell out, while the card index already knew both. When an index maps every spelling to one
  record, compare those records.
- **For loader tests, fake the storage, not the loader.** The harness never had an IndexedDB, so no suite test could
  see a cached copy. With `loadClient(path, { indexedDB })` and one Map shared by two clients, "the next start" is a
  second loadClient.

**1 Nov 2026, evening (THE NEW SETS ARRIVE — v2.6.168):**
- **A third-party file can freeze without saying so.** KRCG regenerated the v3 file the same minute as the v5 dump, with
  today's date, and simply left the new sets out. A fresh `Last-Modified` proves nothing about the content; look for a card
  you know is new.
- **Before switching a data source, run the real parser over both sources and compare card by card, by a stable id.** A
  URL swap with the obvious fixes would have shipped starters named by code. The comparison found three bugs the v5 branch
  had never met real data for, and one the OLD source had (v3 starters naming the G2 card for a G6 reprint).
- **A name list that mixes kinds needs ranks, not last-wins.** KRCG's v5 `name_variants` hold the card's own spellings,
  other cards' short names, old names and translations. Flat last-wins let a short name ("Amelia") and an old name
  ("Distraction") steal another card's printed name. Rank by kind: own spelling > alias > weak.
- **Keep what users already typed working.** Checking that every key of the old index resolves in the new one, to the
  same card id, is cheap and caught five spellings deck lists write that the new list drops.
- **A red gate on `main` that you did not cause still fails your PR.** Fix the mechanical part in the same round (the guide
  re-embed) and list the rest of that release's asks as open.
- **`loadClient` keeps Node alive** (the client's timers). A probe built on the harness must end with `process.exit`.

**19 Oct 2026, morning (THE LETTERS OF THEIR OWN — v2.6.167):**
- **NFD folds accents, not letters.** `normalize('NFD')` splits é into e + a combining mark, but ł, ø, œ, æ, ß, đ, ð,
  þ and ı are letters of their own and come through unchanged; a later `[^a-z0-9]` strip then deletes them silently.
  A key built that way agrees with itself (both sides lose the letter) and disagrees with anyone who transliterates
  (KRCG's file names, a deck typed in plain letters). Transliterate first, then fold.
- **A normalizer copied into another half drifts with it.** The bot's `FX_NORM` is documented as client-identical;
  changing the client's makes that comment false until their release. Say so in the REPLY the same day.

**18 Oct 2026, morning (THE HAND YOU WATCH — v2.6.166):**
- **A view of live data that paints once is a snapshot, and the player cannot tell.** The grant already arrived on
  every change; only the inspector never repainted. Give every such view an "is it on screen" flag the open/close paths
  maintain, and repaint from the one handler that receives the data.
- **Diff by multiset, not by set.** Two copies of a card in a hand are two cards; a set diff would miss one copy played.
- **A dialog that takes the stage ends the live view, and that is right** -- but a probe that passes the turn must stub
  the pass dialogs (`phaseLeaveOK`, `uiConfirm`) or the bot never plays.
- **Playwright awaits what `evaluate` returns.** `pass()` returns a promise that resolves after the bot sweep; return
  something else or the probe hangs.
- **A new control over the table is board chrome until it says so.** `BOARD_CHROME`, the marquee exclusion list and a
  `stopPropagation` on its drag: without them a drag on the strip drew a marquee and the wheel zoomed the table.
- **A modal that is restored after a dialog must be re-armed by the restore, not by the first open.** `uiDialog` reopens
  the browse modal through `openOverlay`; the inspector's live flag has to come back there, with a repaint.
- `pgrep -f … | xargs kill` matches the shell that runs it, exactly like `pkill -f` (exit 144 again). Find a process
  by its port or keep the PID from spawn.

**17 Oct 2026, afternoon (THE QUIET TABLE — v2.6.165 / srv-2.6.49):**
- **A render that publishes is a feedback loop waiting for a second reader.** `layout()` ends in `scheduleSave()` →
  `schedulePush()`, harmless while only your own changes rendered; once a received board re-rendered the Structured
  view, every board came back as another board. Find such loops with a counting probe (N clients on the real server,
  idle, messages per verb per client), not by reading: nobody touching anything is the test.
- **Dedupe at the send site, on the wire bytes, and forget the memory where the peer's copy may be stale** (`joined`,
  a reconnect included: the last send can die with the socket; `took`; leaving). Record a send only when it really
  went out.
- **"Only on change" still needs "again on every arrival", and a departure is not an arrival.** The receiver's copy
  of an open hand dies in ways the sender cannot see: a token rejoin that only swaps the socket (the roster comes out
  identical), a reload, a new spectator. My first build re-sent only when a seat came back online and missed all
  three; the second re-sent every grant on every roster, and a flapping peer cost two messages per grant per flap. The
  rule that holds: a seat that came back gets its grant, a roster in which no seat changed re-sends them all, a seat
  that left gets nothing.
- **A state that outlives its mode leaks into the next one.** `net.status==='re'` lasts as long as the server is gone,
  and every reconnect refusal keyed on it alone, so a local game started meanwhile could not pass, draw or chat. Gate
  on the mode too (`mpReconnecting()` = `re && !localTable`), and end the old state when the new mode starts
  (`mpAbandonReconnect()`).
- **Trading CPU for memory is not a fix until both are measured.** Queuing TCP chunks instead of concatenating them
  removed the quadratic CPU and kept every tiny chunk alive as its own object (~85 MB for 256 KB dripped byte by byte).
  One growable buffer with a read offset is linear in both. The test now bounds the retained heap (`--expose-gc` set at
  run time: `v8.setFlagsFromString('--expose-gc')`, `vm.runInNewContext('gc')`), not just a call count.
- **A fix to one header does not make a proxy setup safe while another header is believed first.** Taking the
  rightmost `X-Forwarded-For` entry meant nothing behind nginx or Caddy while `CF-Connecting-IP`, which any client can
  write there, still won. Which proxy is in front is the host's knowledge: make it a mode (`--trust-proxy xff`).
- **Match an error by its name, not by a word in its message.** My quota heuristic tested `/quota/i` on the message,
  and my own test's "not a quota problem" matched it.
- **A guard that makes a function return "nothing happened" needs its callers read.** `move()` now returns false
  while reconnecting; Undo draw popped its history and logged "returned the last drawn card" anyway, and a drop on the
  pile logged "put on top". Refuse at the entry point, before any history is touched, and keep a server step on the
  undo stack.
- **A function that toasts its own warning loses it to the caller's next toast.** `toast()` rewrites one element, so
  the Deck Lab's "Saved" covered "the storage is full". Let the function take the caller's line.
- **Describe an old bug from a run, not from the code you think ran.** I wrote that v2.6.164 retried and was refused
  every time; the browser probe showed it was refused once and gave the session up. Run the "before" too.
- **A mutant that survives can mean dead code.** The extra `schedulePush()` in `joined` changed nothing; removing it and
  pinning what carries the behaviour (the `_lastPubSent` reset) beat a test that tries to see the redundant line.
- **Old tests can pin the bug.** Three tests encoded the flood or the code shape around it. Prefer changing the code
  over the pin when the pin's intent holds (the roster pin, the spectator pin); rewrite the ones that describe the old
  mechanism, and say which.
- **CI must run every gate even when the first fails** (`if: ${{ !cancelled() }}`), or check-versions hides the rest;
  and give the workflow read-only permissions.
- Node scripts that load the client or the server need `process.exit(0)`: their intervals keep the process alive (a
  `node -e` hung this round too).

**17 Oct 2026, late morning (THE TABLE KEEPS ITS SEATS — v2.6.164 / srv-2.6.48):**
- **A restore is not a transition.** The hotseat hand-off restored a seat through `setPhase()`, whose job is a phase
  CHANGE: it re-baselined the Played tray, resolved the acting player's action, closed the counter and reset the
  Trifle bonus. Give the transition function a restore mode, and follow the whole restore path: `clearTable()` ran its
  own `setPhase(-1)` before `restoreGame()`'s, and that first one did the damage the test caught.
- **A new test that is green on the previous version tests nothing.** The turn-change test passed on v2.6.163,
  because it skipped the probe's precondition (this screen's own counter closed first, so `tallyStaleClose` sent
  nothing). Run every new test against the previous release and read which ones pass there.
- **Index = identity means never splice.** Seat = `room.players` index + 1 for every verb, the turn, the tally's duel
  map, `vpSeat` and every client's boards. Removing an element renumbers all of them at once. Mark the element
  (`vacant`) and let the readers skip it.
- **A helper with two callers can mean two things.** `humansLeft` decides "the last human left" in `dropPlayer` and
  the bot grace in the reaper. Excluding open seats was right for the first and silently changed the second; the
  reaper now asks its own question.
- **An optional field has two mixed-version cases, not one.** An old client against the new server is the easy one:
  absent = the old meaning. A new client against an old server gets the old behaviour whatever it sends, so the
  client must choose on purpose what to do there. Here the first build sent anyway; the review showed that a table
  settling by hand was then paid twice, so against an older server the client keeps the old behaviour and says why.
- **A comment inserted mid-line eats the code after it.** Round A put `// srv-2.6.47: cleanName -- …` in front of
  `seatPick`, `muted`, `vacant` and `anon` in `roomUnsnap`; the line still parsed, the suite stayed green, and a
  restart lost all four. A round trip must be tested field by field, and a diff can be scanned for tokens that moved
  from code into a comment (the scan found only this one, in both rounds).
- **A promise that never resolves by design poisons every flag set around it.** `hotAwaitPass` stays pending when
  the table is torn down, so the `finally` that cleared `_passBusy` never ran. Reset such a flag where the thing it
  waits on dies, and make it a token so a late `finally` cannot clear a newer one.
- **A memory of 'not yet sent' must die with the send.** `_avrDirty` was cleared only when the debounce fired; every
  path that cancelled the timer (or never armed it, for a spectator) left it behind to freeze later counters.
- **An independent reviewer earns its keep.** It found five defects after 316 green tests, two of them serious, one of
  them from the previous round.
- `pkill -f` matched my own shell again (exit 144). Keep the PID; `kill <pid>`.

**17 Oct 2026, night (THE REVIEW'S THREE LOCKS — v2.6.163 / srv-2.6.47):**
- **An HTML escaper that feeds attributes must escape both quotes.** `escapeHtml` escaped `& < >` for years and was
  used inside `alt="…"`, `title="…"` and `data-name="…"` with other players' names, clans and card names. A quote
  ended the attribute; the rest became markup. The fix belongs at the sink (the escaper); the server's cleaning only
  protects tabs that still run the old client.
  - The other half of the same rule: a TEXT sink (`toast`, dialogs, `.title=`) must get the raw string, or an
    apostrophe reads `&#39;`. Escaping is for HTML strings only.
  - Removing `=` from card fields neutralises attribute injection on an old client (no value can follow a
    quote) while keeping the quotes real card names carry (the Imbued, Felix "Fix" Hessian).
- **Test what a renderer writes, not what it means.** The harness stubs discard every DOM write, so a renderer could
  emit anything. The recorder (`api.__htmlRec`) only looks at the HTML strings; feeding payload-laden peers through
  every view and grepping for the raw payload found all 30 unescaped writes at once, and proves 0 after the fix.
  Add coverage asserts (the escaped payload must appear where you expect it), or a renderer that silently stops early
  passes the test.
- **A harness expose can shadow an accessor.** The expose object already had `set toast(v){ toast=v; }`; adding
  `toast: (...)` later in the same literal replaced the pair, and two unrelated tests that capture toasts went red.
  Grep the expose list for the name (`set NAME`, `get NAME`, `NAME:`) before adding one.
- **A parser that re-sums its buffer on every frame is a denial of service.** `frags.reduce(...)` per frame plus no
  frame cap: empty continuation frames cost nothing to send and O(n) each to receive. Count as you go, cap the count,
  and stop reading after a violation (a `dead` flag): `wsClose` only destroys the socket 400 ms later, and the data
  handler would otherwise keep parsing what the peer sends in between.
- **Every lockout must be READ before the compare.** `hello{admin}` called `strike()` and never `strikes()`. Grep for
  `passMatch(` and check that each one sits behind a read of its own bucket.
- **Do not tighten a protocol rule you cannot observe.** RFC 6455 says to fail unmasked client frames, but a proxy
  that re-frames without masking would lock every player out at deploy. Log it first (once per connection), decide
  from the logs.
- **Tighten a cleaning rule and the data at rest still follows the old one.** srv-2.6.47 cleaned names on the way in,
  and every lookup cleans what it is given; a room restored from disk was keyed by its OLD name, so after the restart
  the deploy needs it answered 'No such room.' Apply the new rule where stored data comes back in (`roomUnsnap`,
  `restore()`'s key, `saveUnsnap`). The independent review caught it, not my own probes.
- **Trace an escaped value through its variables to the sink.** My scan of text sinks matched direct calls; the log
  link's menu label was built in a variable two lines up and handed to `showMenu`, whose `renderItems` writes text.
  A real-browser right-click showed `&amp;#39;`.
- **A test helper that reads HTML as text must decode entities like the reader does.** `captureLog` stripped tags
  only; once the escaper escaped `'`, a LIVE test with a real bot failed about one run in three -- whenever the bot's
  random hand held Wake with Evening's Freshness. A flake that follows a content change is a real finding: force the
  random input (here: put the card in the hand) and the test fails every time.
- **B1's splitter reads `/tmp/original.html`.** A stale copy from an earlier session split an older client; the
  `cmp` caught it (the rebuilt file carried the old guide). Always `cp elysium-vtes-bord.html /tmp/original.html` first.
- **`pkill -f PATTERN` matches the shell that runs it** when the pattern is in the same command line. Keep the PID
  (`node … & PID=$!`) and kill that.

**16 Oct 2026, evening (THE VERDICT WAIT — v2.6.162):**
- **A probe that drives a real bot must wait for the bot's own deal.** The bot's `dealt` handler resets `board`, `unc`
  and the pending action. In one run of fifteen the bot said Pass instead of blocking. The likely cause is that the
  blocker my probe pushed 1.5 s after `started` was wiped by a later `dealt`. That is not proven: the run kept no
  console.
  - Wait until `unc` and `hand` are filled.
  - Then check the precondition with the bot's own function (`_pickBlocker`) before acting.
- **A check that waits for a bot's line must know the bot's pacing.** After a chat line the bot sends nothing for
  1.6 × `paceMs`, which is 4.96 s at the client's 3.1 s.
  - My first probe gave the verdict line 4 s after the click and called it failed. The bot had decided in 0.13 s.
  - Measure the decision (the status) and the line separately.
- **A 4 Hz panel's DOM lags its source.** The first sample after a status change still showed the previous row ("0s",
  "▶ Step") for up to 250 ms. Read the status at once, and judge the DOM from the first sample that agrees with it.
- **A B1 round trip has to read what the split wrote.**
  - `split_client.py` writes to `/home/claude/elysium-src`, but `elysium-build.js` reads `client/elysium-src`.
  - In the monorepo checkout the default build stopped with ENOENT, and `cmp` then compared the untouched monolith with
    its own copy: a false "byte-identical".
  - Copy the fragments over, build to a scratch file (SKILLS' recipe), and read the build's own line before the `cmp`.
- **The Write tool turns `\uXXXX` into the character, as heredocs do** (CLAUDE.md, anchor rules).
  - A Python patch script written with Write had its `'\u2014'` already turned into '—'. That is harmless in a Python
    string, but wrong for a JS string that must keep the escape.
  - The test patch used a placeholder (`@u2014` → `chr(92) + 'u' + hex`).
- **A sampler that credits an event to "the open item" must check that the item is still the one shown.** The rig's
  clock detector gave a wait the next row's countdown when that wait had ended before its own clock started. The
  review caught it, and rig v1.1.1 checks the row.
- **Name the anchor of every delay you measure.** "Booked 4.96 s later" was 4.96 s after the bot's question, because the
  probe typed 0.06 s after it. A `+1` typed at 3 s waits about 2 s. The bot's chat beat counts from its last chat line.
- **An independent review finds what the author repeats.** Its report found nothing must-fix, but three should-fix
  items: the manifest's claim about the guide, the rig's clock attribution, and the delay anchor. The delay anchor had
  been written the same way in four documents.

**16 Oct 2026, late afternoon (THE VISIT FROM ABOVE — v2.6.161):**
- **A backstop must not swallow the real signal.** `setAside`'s 250 ms timer was there for a `transitionend` that never
  comes. In practice it settled the race: when it fired first, a late `transitionend` was dropped, and whatever had been
  measured mid-transition stayed.
  - Frames can stall while timers run. In headless Chromium there was one frame in 225 ms, and the document timeline
    stood at 15 ms while `setInterval` ticked every 25 ms. A CSS transition then starts late, and a timer that measures
    sees the old geometry.
  - The fix: the backstop is provisional and the element's own end is final.
- **A view with no frame of its own falls back to the oldest one.** `exitL3` and `exitL4` leave the board without
  `l2cols`, and in `fitBoard` that means the retired L1 stage. A visit from L2 stands on L2. A visit from L3 had stood on L1
  for months, without the hand dock.
  - When a view can be entered from several places, measure it from each: Home → visit, helicopter → visit, visit →
    visit, and out again by Home, Esc and V, at several window sizes. The recipe is in SKILLS.md.
- **Check what the probe itself assumes.**
  - `offsetParent` is null for `position:fixed` elements such as the L2 peek tabs. Use `getClientRects().length` to ask
    whether an element is shown.
  - A check at a fixed delay can land in the middle of an animation. The Classic visit is sized in code and follows the
    panel when its transition ends, so judge it once it has settled (1 s and 2.5 s), not mid-flight.
- **What headless shows is not always what a player sees.** Headless Chromium produced the overflow every time (37 px
  past each side at 1366×768). On a machine whose frames keep up, the old visit was more likely letterboxed and without
  the dock. Both are wrong, and the fix removes both, but the description to Johan had to say which one we had measured.

**16 Oct 2026, afternoon (THE EYE — v2.6.160):**
- **A check that cannot fail needs a control beside it.** "A wheel over the eye does not zoom" means something only
  because the same wheel over the mat does zoom. My drag test had no such partner at first, and it turned out it never
  could have one: in the helicopter view only bare felt pans (`e.target!==board`). That check is now recorded as one that
  cannot bite.
- **A colour already means something in a given corner.** On your own board a red-lit circle in the pool's corner is the
  Edge. A red-lit eye in the same corner of an opponent's mat would read as "they hold the Edge", so the eye lights in brass.
- **A scale floor moves things.** The 10 px minimum is anchored at the eye's right edge, so it grows inward. Measured at
  12 px on a five-seat mat, it sits 2.8 px clear of the globe.

**16 Oct 2026 (THE BRIDGE ANSWERS BOTH WAYS — v2.6.159):**
- **A contract that was verified once decays; pin it with the consumer's own cut.** v2.6.122 wrote "the bridge is
  self-contained on purpose — the bot project lifts it verbatim" and checked it once. Seven releases later (v2.6.129)
  `tallyIn` called `tallyCombatMerge` bare, and in their lift a bot's combat tally threw silently (the dial's `catch`).
  Nobody noticed for a month, because the real client has the function.
  - The test that holds it now uses THEIR cut markers and THEIR context keys.
  - It checks statically: the client's top-level names that the cut mentions must be `typeof`-guarded or in the context.
  - It also runs every `_fromBot` case there.
  - A mutant with an invented bare call proves the runtime half is not redundant.
- **Read the producer's shape before you watch for it.** My browser script waited for `_actingVamp.kind === 'bleed'`
  because my own LIVE test had built that object by hand. The real bot never sets `kind` on a bleed, and the name is in
  `v.name`. Result: nine minutes, a dozen bleeds in the log, zero seen.
  - A fixture you wrote proves your assumption, not the producer. When a watcher sees nothing, print what IS there
    before blaming the game.
- **At a hotseat the camera is on the bot.** `hotRunBotTurns` visits the acting bot's seat. During its turn, a
  right-click on "your" vampire lands on `#rview` and opens the quick-phrase menu.
  - Any reaction on your own minion at a bot's turn (the Reduce row, a Block from the minion menu) is one ⌂ Home away.
  - A browser test that skips that step tests a different game than the player plays.
- **A flag flips before its message leaves.** The bot sets `this.edge = true` and queues `edgeTake` on its paced send
  queue. A check made the instant the flag flips sees the human's Edge still lit. Wait for the message, not the flag.
- **The same script on the previous release is the cheapest proof.** 11 of 11 on v2.6.159 and 9 of 11 red on v2.6.158
  says more than either number alone.
  - The two that stayed green are the setup checks: the bot is seated, and I hold the Edge.
  - One red shows a consequence worth knowing. On v2.6.158 the human still "held" the Edge the bot had taken, so the
    click meant to take it back RELEASED it instead.

**14 Oct 2026, afternoon (WHAT THE PLAY-TEST FOUND — v2.6.158):**
- **Play the game, not only the rules.** One full game against two bots found four client faults that 283 green tests had never touched (a stale default, an error-handler loop, an uncounted master, a chooser reading the wrong vampire) and 24 bot items. Every one sat on a path a test exercised in isolation but no test followed across turns, players and an unreachable network. The rig (`client/playtest/`) makes the game repeatable.
- **An error handler that assigns a fallback must assign it once.** `img.addEventListener('error', ()=>{ img.src=back; })` ends only if the back loads. Offline it fails, the handler fires again, and the element re-requests it about 2,000 times a second for as long as it lives -- invisible with a network, a CPU burn without one. Fall back once (`imgFallbackOnce`).
- **A default remembered for later needs an expiry.** `_cmbLastBlock` was set when my minion blocked and never cleared, so a combat three turns later between two other players pulled it in. Anything remembered 'for the next X' dies with the turn, the action or the combat it belongs to -- and a check of the parties beats a guess from memory.
- **Two doors to one action share one gate.** Playing a master on the felt counted it; playing it ON a vampire (the menu, the drop) did not. The third time a sibling path missed a rule (v2.6.144 single vs group drag, v2.6.145 group commands): when a rule guards one door, list the other doors.
- **Measure what the human sees.** A bot's `status()` opens a wait seconds before its question reaches the chat, so a clock that looks fair on the panel can leave a human one second. The rig times both (`askChat` lag vs the wait's length) because the difference was the finding.

**14 Oct 2026 (THE TABLE LAYOUT AND THE DISCREET PANEL — v2.6.157 / srv-2.6.46):**
- **On a shared felt, size is shared state.** Positions are canonical and travel in the pub; how big a card is drawn was each client's own constant. v2.6.152 let a personal setting change it, and a mixed table drew the same cards at two sizes (overlaps on one screen, gaps on another) and put one player's seat under another's dock. Anything that changes footprint (card size, seat rows, the table box) belongs to the ROOM; only chrome (dock vs pockets) is personal.
- **Measure the binding dimension before promising a zoom.** The free board is width-bound on every window measured (16:9: +4–6 % possible, 16:10: 0 %): freeing height (the dock) cannot grow the table by zooming, only by laying the table out into the freed space — which is a table-wide change.
- **Set geometry when the option arrives, not when the view opens.** A hotseat deals its setup cards before the view enters L4, and `l4SeatGeo` reads the card size: `tableLayoutSync` runs in startHotseat/joined/started/took, and enterL4 only re-applies it.
- **Lay cards into a box's TARGET rect while it animates.** `zoneRect` reads offsetTop mid-transition; the pockets' cards used `rimRect` (where the pocket is going) or landed half-way.
- **Centre on the table, not on the room left over.** The hand pocket was centred between the piles; one more pocket on the right (the pool) pushed the fan left of the gap between the lower seats.

**13 Oct 2026, night (THE EDGE ON THE GLOBE — v2.6.151):**
- **A one-line function at a fragment seam has a shape the splitter depends on (13 Oct).** `removeEdgeToken` is the last line of the token-engine fragment, and the splitter asserts that fragment ends with a bare `}`. A trailing `// comment` on that line broke the B1 round trip. The seams are listed in `split_client.py` (`*_START` / `*_END`); a function named there keeps its closing brace alone on its line.

**13 Oct 2026, evening (THE FACE DECIDES — v2.6.149 / srv-2.6.45):**
- **Open the recipe before designing, not after (13 Oct).** The turn count was planned client-only: every pub carries `tn`/`rn`, a reloaded client takes it from the boards. The harness passed — it fed hand-made pubs straight into the handler. The real server's `sanitizePub` is a whitelist and dropped both, so the reload run still said 'Round 1 · Turn 1'. SKILLS.md has a recipe for exactly this ('Add a field to the public board': 'skip this and the feature … silently dies online'); it was not opened. The real-server run caught it; the recipe would have caught it before any code.
- **A `let` read during start-up must be declared before start-up reads it — and the trap springs again on every new read (13 Oct, twice).** `avrRender()` runs while the client boots. A new flag it read was declared beside `playedPinned`, some 8 500 lines later: the harness died loading the client with 'Cannot access before initialization', and so would every browser. The flag moved beside `avr` — and the review fix then made `avrRender` read `playedPinned` itself, with the same death. Declare a function's whole state group where its earliest caller can see it (beside `avr`, `conv`), not only the variable that bit last time, and treat 'the harness loads the client' as the first gate after any new read at top level.
- **A rule inside a shared function sees what callers set BEFORE they call it (13 Oct).** The face rule went into `move()`. Two callers set the face after the move (`restoreFromPub`, `given`): a fresh card is face down, so a face-up vampire would have been filed as uncontrolled. When a function starts reading a field, find every caller that writes that field after calling it, and pass the value in.
- **One bug, three renderers (13 Oct).** A torpored vampire's equipment vanished on the free board — and in the Structured mats, and in the single-board inspector: three copies of the same stacking loop, all skipping attachments outside ready. When one renderer of a shape is wrong, open its siblings before fixing; one helper (`pubRiders`) now answers 'who rides on whom' for all three.
- **An old test can be a design decision (13 Oct).** A belt in the offline start path (bots force Structured) broke a v2.6.93 test that says, in its name, that no special case is needed there — the UI lock is the mechanism. The test was right; the belt went.

**13 Oct 2026 (THE FREE BOARD, READ FOR THE BOTS — a review, no code):**
- **Measuring one overlay is not measuring the surface (13 Oct).** v2.6.146's seat spots were checked against the hand panel, loose and pinned; the Played tray at the top was never opened. It covers the top row, and a resolver pins it. Before fixing positions on a surface, list everything that can open over it — and what opens it without the user asking — and open each one.
- **A feature that removes a step removes what the step did (13 Oct).** On the free board every crypt card used to be dragged to its place, and the drag made it `ready`. The table setup put the cards at the seat, the drag went away, and a vampire flipped where it lies stays `uncontrolled`. When a feature takes a gesture out of the routine, read what that gesture did to state.
- **Read the other project's code for what it assumes about ours (13 Oct).** The bot's comment on `_scanOpp` — 'every ready/torpor card is face-up' — is true on a Structured table and false on the free board. The line was a finding about the client: `zone` there records gestures.
- **One published field, two meanings (13 Oct).** `x, y` are a seat's own mat on Structured and one shared felt on Classic; `zone` is a box on Structured and a history on Classic. A consumer written against one style is wrong on the other without any error. Ask of each field: is this still true on the other board?
- **Measure with a guard, then show it without (13 Oct).** A scan that gives up after 200 steps and writes down where and with how many cards turned a hang into a table of seven events. The same table without the guard showed what a player gets. One process per table, killed from outside; a dot a second on stderr dates the last breath.
- **A stopped process is silent AND burning a core (13 Oct).** Silence alone is a wait. The live run called a bot stopped only when it had written nothing for 6 s while its process used more than 0.7 of a core; a starved process fails the second test.
- **Watch past the system's own timeouts before writing 'nothing happens' (13 Oct).** The first live run watched the table for 68 s after the bot stopped and concluded that nothing would ever tell it. The server reaps a socket that has been silent for 75 s; at 90 s the seat read 'disconnected' and the host's Pass and Oust tools worked. List the timers that can still fire — reaper, reconnect, watchdog — and watch longer than the longest.
- **Hand the finished claim list to a reader who did not do the work (13 Oct).** An independent pass over the handoff — the code, the evidence files, nothing else — checked about 190 statements: one conclusion contradicted by the server's code (above), one wrong sum, a case the author had not seen (a hosted master holding a camp slot), and ten sentences that said 'run' where it was 'read' or rounded a number the wrong way. The author's eye reads what it meant.
- **A quiet table shows what a busy one hides (13 Oct).** On the free board a roster change removes every other seat's cards from the felt; the next board message from anyone (or your own next card move) redraws them, and every live client sends a board 0.6 s later, so nobody saw it. It showed on a table that had gone dead still after a bot stopped — and it is how a two-player table loses the opponent's cards for as long as the opponent is away. When a redraw depends on traffic, test with no traffic.
- **A loop in a lobby bot is a frozen host (13 Oct).** The bot runs in the host's tab, so `page.evaluate` never answers and no screenshot can be taken. Race every probe against a timer, and read the renderer's CPU time from outside.
- **Four samples that agree are a question (13 Oct).** The weenie deck stopped at exactly the row's slot count four times. Measured turn by turn on both board styles, the opening was the same and two runs of one style differed more than the styles did. Nothing about tempo went into the handoff.
- **The pointer and the last animation are part of the test (13 Oct).** A pointer left on a face-up card keeps its tooltip under the next press; the reveal clone lies over the middle of the felt for about three seconds after a flip. Park on bare felt, wait the clone out, and treat 'nothing happened' as the harness first (12 Oct's lesson, a second time).

**v2.6.148 (13 Oct 2026, A SEAT FOR THE WATCHER):**
- **Guard a debounced send where it fires, not only where it is armed (13 Oct).** `schedulePush` returned early for a spectator and one board still went out: the timer had been armed inside `joined`, before the handler set `net.spect`. The condition belongs in the callback too.
- **Count frames, not symptoms (13 Oct).** 'No more notices' was checked by counting what the watcher's socket SENT (Playwright's `framesent`). The count said 1 when the log looked clean enough — and that one frame was the bug above.
- **A view entered from the wrong place can draw nothing (13 Oct).** A seat visit from the start view showed bare felt; the same visit from the home view showed the board. Land through the home frame, and look at the screenshot — `net.view` and the overlay's class were both 'right'.
- **A fix written, reverted and written again is three decisions, not waste (13 Oct).** The Add bot rule: fixed on the way, reverted because Classic is the default, restored when Johan chose Structured-only. The code is the same line; the difference is who decided.
- **Fixing an arrival path means running every arrival (13 Oct).** Spectator from the lobby, spectator mid-game, reload + Resume + Join, reload + Join + restore, automatic reconnect while visiting a seat — on both board styles. The reconnect case is the one a plain 'switch to the table on joined' would have broken.

**v2.6.147 (13 Oct 2026, THE PIN STANDS):**
- **An icon that must turn is drawn, not borrowed (13 Oct).** The pushpin emoji is tilted by its font, and each font tilts it differently. A rotation that means something (lying = loose, standing = pinned) has to start from a known angle: one SVG path drawn point down, turned by CSS.
- **Choose a small icon's angle on the pixel grid (13 Oct).** At 12 px on an ordinary-density screen a 45° needle is a smudge; 0° and 90° are crisp. Render the candidates at device scale 1 and enlarge them pixel for pixel (`image-rendering:pixelated`) before choosing — a 2× screenshot flatters every option.
- **When the words leave a button, three attributes take over (13 Oct).** `aria-label` names what the button does and never changes, `aria-pressed` carries the state, `title` says the state in words for the pointer. The setter then writes attributes only; rewriting `innerHTML` on every toggle would throw the icon away and restart its transition.
- **A proposal is better for an hour of reading the code it is about (13 Oct).** 'The welcome layer covers a spectator's table' was the finding. Reading the paths for the proposal showed the layer is the smallest part: a spectator's client pushes a board, the server refuses, the refusal is logged, and the log line starts the next push — 53 notices in 35 seconds of watching. Count what a watcher's client SENDS before describing what it shows.
- **An error reply that makes the client act again is a loop (13 Oct).** `err` → `log` → `scheduleSave` → `schedulePush` → `board` → `err`. Each step is reasonable alone. A client path that reacts to a refusal must not be able to produce the refused message.
- **'Fix it first?' has a different answer per item (13 Oct).** Of five findings one was a product decision that decides what the other project is asked for; four were independent client fixes. Sorting them by what they block answered the question better than a yes or a no.

**v2.6.146 / srv-2.6.44 (13 Oct 2026, THE TABLE IS SET):**
- **An `else` after a one-line `for … if …` belongs to the inner `if` (13 Oct).** `if(!freeBoard()) for(…) if(crypt.length) move(…); else if(tableSetupOn()) …` parsed, ran, and dealt no setup cards offline. Brace the outer branch whenever an `else` follows a loop written on one line. A unit test pins it.
- **A log line written before `dealt` is gone before anyone reads it (13 Oct).** `dealt` calls `clearTable()`, which empties the log. The old-server note logged at `joined` and the bot note logged at `started` were both wiped. Anything the player should read about the deal is written after the deal line: keep the fact in a flag, write the line there.
- **A checkbox row spans both columns of the dialog's grid (13 Oct).** `.mpcheck` is `grid-column:1/-1`; a description placed after it fell into the left column and pushed every later row out of step. A box that has its own description takes one cell (`#mpSetupRow{grid-column:auto}`). Screenshot the dialog in Full and in Lite after adding a row.
- **A room option has more senders than the recipe says (13 Oct).** `joined` is built in two places (players, spectators) and `took` in two (promote, loadMatch). loadMatch's `took` had never carried `boardMode`, and the client defaulted an absent one to Structured. Counting matches in the source is not a check — the spectator's `joined` matches too; assert each sender's own message.
- **A new optional field is safest when the old peer needs nothing from it (13 Oct).** The server stores `tableSetup` and deals as before; the client draws its four cards with the verb it always had. Both mixed pairs were run — an old client at a new table, a new client on an old server — and nobody loses a card.
- **Ask what a guard reads, then check that the other side sends it (13 Oct).** `netBotWhy` tests `net.lobbyData.boardMode`. The server's lobby message has never had that key, and the v2.6.99 test wrote the key into its fixture by hand. The rule on the button never applied online. A test that puts the field under test into the fixture proves the branch, not the wire.
- **A default nobody chose is still something people rely on (13 Oct).** That Add bot hole is a bug by the rule's own text — and Classic is the default board style, so it is also how hosts seat bots online today. The fix was written, then reverted before delivery and left with Johan. Removing something people can do is a decision, even when the code's intent is plain.
- **Run the real server with real browser clients before calling an online feature done (13 Oct).** The unit suites drive handlers with made messages. Five headless browsers against a spawned `elysium-server.js` showed what no handler test could: what an opponent's client renders (cards without names), that seats follow the claimed seats and not the join order, and what a reload looks like.
- **Measure the previous release before calling something a regression — or a finding (13 Oct).** Four odd things turned up around a reload and a spectator. Each was re-run on v2.6.145 + srv-2.6.43 first, and each was already there. Without that run they would have been reported as faults of the new option.
- **Follow the dialog to its end before measuring (13 Oct).** After a mid-game join the Join dialog stays open and the client stays on the start view; the first probe read an empty globe map and cards at (0,0) and nearly became a bug report. Do what a person does next (close the dialog, press Esc), then look.
- **The lower seats belong above the hand panel, not at the table's edge (13 Oct).** The open panel covers the bottom quarter of the felt (from canonical y 410–425 down on laptop windows), so seats at the edge sit under a pinned hand. Johan tried a compromise position and then chose everything above the panel; the worry that the rows would crowd on a laptop did not come true.
- **Mirror another project's layout only to measure it, never to depend on it (13 Oct).** The bot's camp formula was read from `bot/elysium-bot.js` to count overlaps with the seat spots (14 of 70). The client then got a guard on the roster's `bot` flag — not a copy of the formula. What the bot should do instead went into a handoff.

**12 Oct 2026 (no code, NOTHING OF THEIRS IN THE REPO):**
- **Hosting a third-party file and fetching it at run time are different acts, even for a public file (12 Oct).** The client has always fetched KRCG's `vtes.json` from KRCG; a copy committed to the repo is us redistributing it. Gitignore such inputs and write the fetch line where the gate that needs them is documented.
- **An onboarding page's file list drifts behind the help page embedded in the client (12 Oct).** `START-HERE.html` listed three bot files; the in-client help listed seven. Both describe the same download — grep both whenever the bundle changes.

**12 Oct 2026 (no code, THE REPO IS THE TRUTH — the monorepo sync):**
- **A "root equals the halves" gate must know which half owns each file (12 Oct).** The first root gate compared every root file against `bot/` first and `client/` second, so a stale root server passed because it matched `bot/`'s read-only copy of srv-2.6.38. The gate now names the eight bundle files as `bot/`'s and everything else as `client/`'s; a file nobody owns is a warning. A gate that accepts "matches something" is not a gate.
- **Suites that read neighbours from `__dirname` want the files copied, not the code changed (12 Oct).** The bot bundle lives at the root and in `bot/`; our suites, canary, soak and `embed-help.js --check` read it from beside themselves. Copying it into `client/` (gitignored) keeps the suites' lookup rule and the consume model intact; teaching every tool a second path would have been a change in eight places for one convenience.
- **`project_read` returns small text files inline and a .docx as extracted text (12 Oct).** Transcribe the text files verbatim and take binaries from a real copy (the repo root, Johan's own upload). `cmp` against a file that is MISSING locally prints "differ" too — a missing twin is not a changed one; test existence first.
- **A handoff can name a file that lands in a LATER PR (12 Oct).** `bot/docs/START-HERE-BOTS-CHAT.md` was in their handoff before it was on `main` (PR #2 brought it twenty minutes later). Before calling a named path missing, fetch `main` again; before writing a path into our docs, check it is there on the branch we rebase onto.

**v2.6.145 (12 Oct 2026, THE GROUP KNOWS THE ZONES):**
- **A list of exclusions written inline is only as complete as the day it was written (12 Oct).** `groupDrop` refused library cards in torpor and in uncontrolled, two lines; the hand was never added. A named predicate (`zoneRefuses`) that every path calls has one place to be wrong.
- **Rerun the audit that found the bug as the proof of the fix (12 Oct).** The 60-cell matrix went 8 → 0 differences. A unit test pins the rule; the matrix shows no third path was missed.
- **Players read an empty shared table as 'no seats' (12 Oct).** On the free board every globe starts in a ring in the middle and every seat's drawn crypt cards land on the same centre spot; the first thing five players did was drag everything apart. A free table still needs a starting arrangement.

**v2.6.144 (12 Oct 2026, ONE RULE FOR ONE AND FOR MANY):**
- **A group path that re-states a single-card rule will drift from it (12 Oct).** `groupDrop` had its own line for the face of a card landing in ready; the free-board exception was added to `dropCard` only. Two more of the same kind sit in the group paths (crypt cards into the hand, library cards into torpor). When a rule gets an exception, grep for every other place that states the rule; better, give the rule a name and call it.
- **'It works for me' and 'it broke for them' can both be true (12 Oct).** Johan click-drags crypt cards out (they land in `ready`); the player double-clicked the pile (they land in `uncontrolled`). Same cards on the same felt, different zone underneath. On the free board the zone is invisible, so behaviour that depends on it looks random.
- **Audit by matrix, not by reading alone (12 Oct).** Reading the two handlers side by side found the hand case; the browser matrix (every source × every target × single and group) confirmed it, cleared 52 other cells, and cost four minutes. Compare a card's outcome alone with its outcome in a group of two of the same kind.
- **Where the test pointer rests is part of the test (12 Oct).** Resting at the top centre opened the Played tab over the cards; two card kinds 'could not be dragged'. Park the pointer on empty felt, and treat 'nothing happened' as a tooling question before a product one.

**v2.6.143 (12 Oct 2026, THE TABLE LISTENS):**
- **A name several cards share needs an owner rule, not an insertion order (12 Oct).** `map.set(norm(name), …)` in a loop is last-wins. KRCG gives every card a `_name` that its siblings share (base and advanced, old printing and reprint) and says who the bare name means in `name_variants`. Read the source's own disambiguation field before inventing one, and test the index in both file orders.
- **'Unknown name' plus a gate that is on by default is a refusal, not a warning (12 Oct).** The unknown-name check was built for misspellings; with `Legal cards only` on from the first start, every gap in the name index is a deck that cannot be loaded. When the index changes, run real exports through it — `Name (ADV)` is in every deck builder's output and was in none of our fixtures.
- **A parser written for the new data shape must not leave the live shape behind (12 Oct).** `parseV5Card` read `name_variants`; `parseV3Card`, the one the live file still uses, did not. A dual-format reader needs each field decision made twice, and a fixture per shape for it.
- **A feature announced only by a tooltip is not a feature a first-time table finds (12 Oct).** The dock pin existed (click the empty background, a glowing edge, a title). Four players looked for a pin button and reported there was none. State that matters gets a control that shows it.
- **A default nobody chose (12 Oct).** The lobby die was a D6 because the button sent no `sides` and the server's fallback is 6. The server took 2–100 from the first day. Check what a button sends before deciding the feature is missing.
- **Player feedback names the symptom at the table; reproduce it before choosing the fix (12 Oct).** 'The import refused advanced cards' reproduced in one browser run with the real file, and the same run exposed the wrong-text bug nobody had reported. 'The shuffle looks wrong' did not reproduce: three million deals matched the hypergeometric odds. Both answers are worth giving.
- **One small sample is not a finding (12 Oct).** The first shuffle run (120 000 deals) showed the rare hand 27% less often than the exact odds, a 3σ miss; 900 000 and 3 000 000 deals put it back on the line. Rerun larger before believing a deviation in either direction.
- **The sandbox can drive the real client now (12 Oct).** Chromium and Playwright are installed; `file://` loads the client, `startHotseat([{name, deckText}], mode)` seats a table without the card database, and real mouse moves, clicks and screenshots work. 'Cannot verify rendered behaviour' is no longer true for layout, hover and click paths — it still is for touch, sound, animation feel and anything needing KRCG's images.

**v2.6.142 (12 Oct 2026, THE BADGE KNOWS THE HOLD):**
- **A mirror of another project's rule drifts silently; test it against the source (12 Oct).** The hold badge copied the bot's hold rule as of v0.6.107. The bot changed the rule at v0.6.108 (a release frees the whole table) and again at v0.6.198 (a chat line holds; a bot's own Hold on holds nothing), and every client test stayed green, because each tested the badge against the badge. Found only by reading the bot project's guide against our client. The new LIVE test drives the real bot and the badge through the same inputs and compares `_holdBy` with `hotHoldBy`, so the next change of the rule turns a test red instead of a table silent.
- **The same words can be a request or an announcement (12 Oct).** 'Hold on…' from a human asks the table to wait; from a bot it is the thinking announce before an answer and holds nothing. A filter that reads the phrase without the speaker gets one of the two wrong. Check who speaks before what is said; the roster's `bot` flag is the source the bot itself uses.
- **Extract a listener's body so the test drives the real path (12 Oct).** The chat line's send logic lived inside a `keydown` listener, and the harness keeps no listeners; a test would have had to re-implement the path, which proves nothing. `chatSendLine(v)` is now the body, the listener calls it, and the LIVE test calls the same function Enter does.
- **A test's failure message can carry a stale reason (12 Oct).** Two older tests explained their assert with the rule as it was ('only they can resume'). The asserts still held; the explanations had become wrong. When a rule changes, grep the test messages for its old wording as well as the asserts.

**12 Oct 2026 (no code, THE HOLD WAITS EVERYWHERE):**
- **Describe a filter by its rule, not by examples (12 Oct).** The v2.6.139 tooltip said the ▶ steps every bot "that waits on a window or question — never a hold". The code was a filter (`canStep && step && step !== 'release-hold'`), but the wording named two kinds of wait. The bot project asked for a filter the code already was (v0.6.195 handoff, 9 Oct), repeated it on 11 Oct, and on 12 Oct its status note still said the ▶ stepped only the block and pool questions. State the rule ("every wait but a hold"); a list of examples reads as the whole list.
- **A peer's status note can be older than our reply (12 Oct).** The note asked for work main had delivered on 11 Oct; the answer was one forward away. Before redoing what a peer asks for, check which of our replies they have seen.
- **Check a proposal's reassurances in the code, not in its comments (12 Oct).** Proposing "a hold freezes every clock", I told Johan an abandoned table still could not hang unnoticed because the bot reminds every 90 s — the comment beside `status()` says so. In v0.6.197 the hold line and its reminder start only when a bot reaches `_holdGate`; a bot frozen inside a step never gets there. The safety net covered the bot's own acts and none of the waits the proposal would freeze. Read the trigger of a safety net, not its description.

**v2.6.141 (11 Oct 2026, THE GUIDE CATCHES UP):**
- **Read the other project's released code before asking it a question (11 Oct).** Of the three questions v2.6.140's reply asked the bot project, the released v0.6.197 answered two: the symmetric steal case was handled since v0.6.172 (`_stealGain` undone on the human's dodge or combat ends), and the Hold-on gap is real (`_phaseWait` never reads `_holdBy`). A question the code can answer is homework for the other side; a finding with line numbers is a contribution.
- **A 'changed today' release zip is partial by design (11 Oct).** The bot project ships only what changed since its previous zip, so the unchanged `.js` twins were not in it. The twin test's 'N of 3 twin pairs checked' line is what keeps a partial bundle from reading as a complete check — print what a conditional test actually covered.
- **A note's head can carry its own parentheses (11 Oct).** The VERSION-move regex `\(([^)]*)\):` stopped at the '(purge)' inside v2.6.140's head; split at the first '): ' instead. The atomic assert caught it before anything was written.

**v2.6.140 (11 Oct 2026, THE BOTS KEEP TIME):**
- **A second reader of a rule needs the rule, not a re-derivation (11 Oct).** The 'Stolen: N blood — move it' read-out carried its own copy of the dodge rule (`!cmbDodged(...)`) and nothing of combat ends, while the damage path knew both — so a vampire whose side ended the combat in the first pair was still told to move blood that never left. Found only because the bot project fixed the same rule on its side and asked. The cure is the v2.6.136 one again: one pure function (`cmbStolen`) next to `cmbDodged` / `cmbEnvOf`, and the panel reads it.
- **Pin a filter with a value nobody has named (11 Oct).** 'Step every rung except a hold' and 'step these two rungs' agree on every rung that exists today; only an unknown rung tells a filter from an allow-list. The test feeds `resolve-later` and checks it is stepped — an allow-list mutant fails it, which the obvious test would not have caught.
- **A classic `<script>` vehicle is testable end to end (11 Oct).** The harness's document is a plain object: replace `__doc.createElement` and `__doc.head.appendChild`, run the file with `vm.runInThisContext` (the client's `typeof GLOBAL` resolves through the Function scope to Node's global), fire `onload` / `onerror` on a timer, and delete the globals in `finally`. That covered the file:// branch, which until now only had its file NAMES pinned in source.
- **A comparison of large values reports the first difference, never both values (11 Oct).** `eq()` on two re-serialized 50 kB JSONs dumps 64 kB into the log on a mismatch. Compare, then report the lengths and the first differing offset with context.
- **A gated LIVE test SKIPS, it does not return (11 Oct).** A test that needs a capability the file beside it lacks (a bot without a `botcfg` handler) throws `e.skip = true`; a bare `return` counts as a pass and hides that nothing was tested.
- **When the other project's files do not arrive, ship what is verified and name the rest (11 Oct).** Three handoffs reached main, the zip did not. Holding the client would have held Johan's test; delivering it with the bot-beside run and the guide embed named as open costs at most a small follow-up version (version = bytes) — and the reply says the same.

**v2.6.139 / srv-2.6.43 (9 Oct 2026, THE BOT TEMPO + THE KNOWLEDGE LAYER):**
- **A persistence mapping written inline rots field by field (9 Oct, srv-2.6.43).** `snapshot()` and `restore()` each spelled out the room's fields in place. Every later room field had to be added twice, by memory, and four never were: `boardMode` (a restored Classic table told rejoining clients it was Structured), `refHash`, `matchMins` and srv-2.6.22's `everPop` — and the squatter sweep reads `!everPop`, so the first 10-minute tick after a restart deleted every restored table nobody had rejoined yet. Found only because `botcfg` needed the same path. The cure is structural: ONE pure pair (`roomSnap` / `roomUnsnap`) and a JSON round-trip test that lists the fields; a new room field now fails a test until it is carried. Same shape as the stale-guard lesson: a mapping without a test is a promise nobody checks.
- **A test against a shuffled deck is a coin flip until the hand is controlled (9 Oct).** The v2.6.133 LIVE test passed at v0.6.171 and failed at v0.6.193 — not a regression: the Ventrue deck carries Majesty ×6 (about 54 % of opening hands), and the newer bot uses it, ending the combat before the round the test reads. The bot project calls this the hidden-randomness class; main had the same class in its own LIVE test. Pin what is not under test (here the bot's hand), and re-run a LIVE test several times before believing either colour.
- **When a contract change you asked for lands, the tests that read the end state must read the history (9 Oct).** Main asked the bot (24 Sep) to close its combat tally when the combat is over; bot v0.6.172 does. The LIVE test then asserted `avr.rd === 2` AFTER the close — reading a state the requested change now wipes. Assert on the observed sequence (`seen`), and assert the new contract itself (`avr.mode === null`).
- **Ask the other project's capability by the WIRE NAME, never by a version (9 Oct).** The panel must say whether a bot reads `botcfg`. The release that adds it does not exist yet, so a version floor would be a guess; the bot dispatches by `_handlers[m.t]`, so `typeof bot._handlers.botcfg === 'function'` is exactly "this bot can hear the verb". If the shape is not there at all, say nothing rather than something false.
- **Stored config never carries a one-shot action (9 Oct).** "Give the bot the word" could have ridden `botcfg` as a flag — and every late joiner would have replayed a stale "go". One-shot actions are `step()` in-process (or their own verb); stored table state is only state.
- **The tool layer turns backslash-u + four hex digits in TOOL INPUT into the character — even inside a quoted `cat << 'EOF'` (9 Oct).** The old CLAUDE.md note blamed Python heredocs; a plain `cat` proves it is earlier than any interpreter. A patch that must WRITE escape text (the client's JS strings use them; anchors must match them) writes a placeholder (`@u2014`) and converts it in the script (`chr(92) + 'u' + hex`). Two typed backslashes reach the shell as two.

**v2.6.138 / srv-2.6.42 (24 Sep 2026, RESCUE HAS TWO DIRECTIONS):**
- **A flag needs an end as well as a start (24 Sep, v2.6.138).** `_actUndir` was set when an action was chosen and cleared only when the NEXT action was chosen through the same menu. Actions also begin by playing a card, which never passes that menu, so the flag leaked into them. Tie a per-action flag to the action's END (`resolvePlayedActions`), not to the next time someone happens to start one the same way.
- **The owner of the event owns its cleanup (24 Sep, srv-2.6.42).** v2.6.137 made "the new turn's client" close the resolver at a turn change. Online, the new turn can belong to a bot, and then no human client sent anything. The server moves the turn, so the server clears the state tied to it, on every one of the six paths that move it (one helper, `turnTallyClear`, called before each `turn` broadcast).

**v2.6.137 (24 Sep 2026, NOTHING OUTLIVES ITS ACTION):**
- **A local clear is not a clear (24 Sep, v2.6.137).** Since v2.6.28 every client "killed" the Block counter locally when an action resolved, because every client ran the same trigger. But the server and the hotseat table hold the shared state too, and a bot reads THAT. A state that lives in several mirrors is cleared when the authoritative copy is cleared. Pick ONE writer for the clear (the actor, the new turn's player) and put it on the wire.
- **Know who performs a step before you automate it (24 Sep, v2.6.137).** I seeded the undirected +1 when the ACTOR opened the Block counter, but the BLOCKER opens it (it is their "Block!"), so that path never runs. The test passed anyway: the harness boots in the `free` resolver, so `avrOpen('block')` was a no-op and `a` read 0 or 1 for unrelated reasons. When a test of a new branch passes on the first run, check that the branch actually ran.
- **Lifecycle bugs hide at the boundaries: end of action, end of turn, end of combat (24 Sep, v2.6.137).** Each resolver mode had a way to open and a way to resolve, but no rule for "the world moved on without resolving me". Give every piece of shared state an owner-driven close AND a boundary sweep (the turn change) as the net.

**v2.6.136 (23 Sep 2026, CROWS NEED A STRIKE RESOLUTION):**
- **A rule applied at event time depends on event order; a rule applied at count time does not (23 Sep, v2.6.136).** The dodge zeroed the opponent's damage when the opponent picked AFTER the dodger through this client. The acting side picks first, so a human who acts and dodges is followed by the bot's write, and that write sailed past the dodge. Rules that relate two parties' choices belong where the result is COUNTED (`cmbDodged` inside `cmbSideDamage`), not in the click handler of whichever party happened to be second.
- **A new card's "when" matters as much as its "what" (23 Sep, v2.6.136).** v2.6.135 modelled Carrion Crows as "damage each round, cannot be dodged", but the card says "during strike resolution". That timing is what a combat-ends strike skips (forum rulings). When a card's text names a moment, model the moment.

**v2.6.135 / srv-2.6.41 (23 Sep 2026, AGGRAVATED, WOUNDED AND EVERY ROUND):**
- **One rule, one implementation — a third copy is where drift hides (23 Sep, v2.6.135).** The new-round rule existed in the server, in the client's twin (tested against each other) and in the client's own "Round 2 ▸" button, which carried a private copy. When every-round damage (Carrion Crows) arrived, the two twins kept it and the button's copy zeroed it, then SENT the zero, so the server faithfully stored the wrong value. The twin test could not see it, because the button was never part of the twin. `cmbNewRound` now calls `tallyCombatMerge`. When a rule has a shared implementation, every caller uses it; a "just this once" inline reset is a fork.
- **Unknown is not zero (23 Sep, v2.6.135).** `cmbBlood` returned 0 for a vampire this screen could not see; with the new wounded rule, 0 blood + any damage = "wounded", and a phantom torpor ended the combat. A lookup that can fail must return a distinct "unknown" (null), and every rule that reads it must decide what unknown means. Here it means never wounded and never burned.
- **A snapshot must not be retaken inside its window (23 Sep, v2.6.135).** The blood snapshot existed so the player could burn blood during Damage without skewing the count, but stepping BACK into Damage re-took it from the burned blood. Snapshot once per round, keyed by the round.
- **Check the rule text before you model it (23 Sep, v2.6.135).** "Aggravated damage cannot be mended" alone would have produced a wrong model. The rulebook's full text (the first unprevented point wounds without blood, further points on a wounded vampire cost 1 blood or burn it, normal damage is handled first, prevention may go on aggravated first) and one forum ruling (Crows + Ivory Bow on 1 blood) became seven test cases before the code shipped.

**v2.6.134 (23 Sep 2026, EFFECTS, NOT CARD NAMES):**
- **Log what the reader cannot already see (23 Sep, v2.6.134).** The combat menu asked for the card name and wrote it twice (the strike line, the combat-ends line) beside the card's own "plays" line: three near-identical lines for one Majesty. The table already SAW the card; what it and the bot lacked was the EFFECT. Before adding a log line, ask what it tells a reader that the log does not already say.
- **"It isn't there" can mean "it isn't reachable from here" (23 Sep, v2.6.134).** Johan could not find a strike choice in the Strike step. It existed, on YOUR combatant panel, and that panel only exists once you have joined. After a bot opened the combat he saw "Join as blocking" and nothing else. Check the path a user actually arrives by, not the state the feature was designed for.
- **A counterpart that misbehaves must not make you misbehave (23 Sep, v2.6.134).** The bot struck after the human's combat ends and stepped ph 4 → 5; the client then wrote a taken line for damage that never happened. The client's rule ("the round's damage is handled once") was right, but it only marked "handled" when damage had come in. Make the terminal states (`ce`) close the gate themselves, whatever the other side writes afterwards.

**v2.6.133 / srv-2.6.40 (23 Sep 2026, A NEW ROUND ZEROES THE DAMAGE):**
- **When you change a field's meaning, update every rule that resets it (23 Sep, v2.6.133).** v2.6.129 turned `a`/`b` from "damage this combat" into "damage this round" and wrote a new-round rule for the twelve new fields. `a`/`b` themselves stayed outside it, and only the human client's own Round 2 button zeroed them. The first writer that wrapped a round any other way (the bot writing `rd:2`) carried round 1's damage into round 2. A semantic change is a search task: find every writer AND every reset of the field, not just the code you are adding.
- **A random test must prove it meets the case (23 Sep, v2.6.133).** The first whole-tally twin passed against a mutant. Its generator took `seed % n` from an LCG, and a power-of-two-modulus LCG's low bits cycle with a tiny period (`rnd(4)` repeated every 4 calls), so 400 "random" writes hit the case once. Use the high bits (`seed >>> 16`), and ASSERT a minimum count of the interesting case inside the test. A twin that never meets the divergence proves agreement about nothing.
- **Script the counterpart before trusting "confirmed" (23 Sep, v2.6.133).** The bot asked for three confirmations. Answering from the code would have said "yes" to all three; scripting its exact writes found the a/b carry-over in one run. A LIVE test with the real bot then showed the full loop in its real timing: `2:0:1:1` under the old client, `2:0:0:0` now.

**v2.6.132 (23 Sep 2026, THE WINDOW THE MENU FORGOT):**
- **A second entry point inherits the first one's hidden assumptions (23 Sep, v2.6.132).** `avrOpen` never pinned the Played window because its only caller, the Combat button, sits INSIDE that window: the user is already looking at it. The right-click menu is a second way to start a combat, from outside the window, and it silently produced a combat with no visible panel. Every test passed, because none asked "can the user SEE it?". When you add an entry point to an existing flow, list what the old entry point gave for free (focus, visibility, a selection) and check that the new path supplies it.
- **Tutorials are UI too (23 Sep, v2.6.132).** The combat tutorial step still described the v2.6.18 stepper after the panel had been redesigned; its targets still resolved, so nothing failed. Grep the tutorial text for the feature's old vocabulary whenever a feature's UI changes, and pin the new wording with a test.

**v2.6.131 (23 Sep 2026, THE LINE WITHOUT THE HELPER):**
- **Name which channel is the contract and which is the accelerator — and test the no-accelerator path (23 Sep, v2.6.131).** The v2.6.129 handover told the bot "fields are the truth, lines are the announcement". That is true only while every writer has the combat helper on, and Johan's stated goal is bots on a Classic table without helpers. Reviewed with that goal in mind, one line the bot depends on (the taken line) existed ONLY through the helper. When a feature has an optional structured channel beside a universal one, write down which is the contract, then walk the path where the optional channel is absent. A test with the helper off is what found the gap real.
- **A harness's async background lines can land in a count (23 Sep, v2.6.131).** "Cancel writes nothing" counted every ring line, and the harness's card-DB load warning arrived in between. Count only the lines the assertion is about.

**v2.6.130 (23 Sep 2026, THE ROUND THAT SKIPPED MY LINE):**
- **A transition detector must survive the sender's coalescing (23 Sep, v2.6.130).** `cmbWatch` recognised "the table passed Damage" as a step 4 → 5 in the SAME round. But the sender coalesces steps (a 120 ms debounce), and its round wrap is sent at once and clears that debounce. A fast clicker's `ph 5` never left their screen, so every other screen saw `ph 4` then `rd 2` and waited for a crossing that could not come. When one side batches or debounces, detect STATE ("the damage round is behind us"), not the one intermediate message you expected to see. Reproduce the coalesced sequence in a test.
- **Review your own fresh code before it deploys, and say what you find (23 Sep, v2.6.130).** The owner's standing question about what I am unsure of found two faults in v2.6.129 that every gate had passed. Gates test what you thought of; the review is where you look for what you did not. Also check the other side: the bot never writes combat damage, which turns the best-looking new feature into "Incoming 0" at the table it was built for.

**v2.6.129 / srv-2.6.39 (23 Sep 2026, THE COMBAT STEPS CARRY STATE):**
- **Check the rulebook before redesigning around a list of steps (23 Sep, v2.6.129).** Johan listed seven combat steps from memory (Additional strikes as a step, no Damage resolution) and I built a first proposal on it — merging Damage into Strike. VEKN's 4. Detailed Turn Sequence showed the code's `AVR_PHASES` had been exactly right since v2.6.17: additional strikes are extra choose/resolve pairs INSIDE Strike, and damage is resolved once, after every pair. Keeping the rulebook's seven also kept `ph` meaning the same on the wire, which saved the bot a change. When a design is shaped by a rule sequence, read the rule at its source first; the existing code may already encode it.
- **A green `cmp` after a FAILED build proves nothing (23 Sep, v2.6.129).** `split_client.py` writes to `/home/claude/elysium-src`, `elysium-build.js` reads `./elysium-src`; the build died on a missing `shell.html`, wrote nothing, and `cmp /tmp/original.html elysium-vtes-bord.html` compared the file with itself — "byte-identical". Build to a SEPARATE target (`node elysium-build.js /tmp/rebuilt.html`, with `elysium-src` linked to the splitter's OUTDIR) and read the build's own output line before trusting the comparison.
- **When a lint cannot see an indirect read, teach the lint the indirection — from source (23 Sep, v2.6.129).** The protocol lint collects `m.field` from each handler; the combat fields are read by `tallyCombat(m, prev)` over a key list, so the documented fields came out "not read by code". Rewriting the handler to spell out `m.rng` etc. would have been code shaped by a test. Instead the lint follows exactly that call and parses the helper's key list from the source file, so dropping the call or changing the list still turns the doc red (verified both ways).
- **A rule that lives in two files needs a twin test, not two unit tests (23 Sep, v2.6.129).** The server's `tallyCombat` and the client's `tallyCombatMerge` (MP handler + hotseat bridge) must agree field for field. One test extracts the server function from its source and feeds both the same 400 seeded random writes, chaining their outputs as the next `prev`; a one-character mutant (a clamp of 8 instead of 9) failed it at once. Hand-written cases on each side would have passed that mutant.
- **Automatic log lines in a multi-client table: let each client speak only for what it owns (23 Sep, v2.6.129).** The taken line is written by every client for its OWN seat's combatant, keyed serial:round:seat — no coordination, no leader, no duplicates, and the same rule holds with bots in the seats (they speak for theirs). The ownership model (seat-based since v2.6.20) already answered "who writes this?".
- **Snapshot at the step boundary when the player may act inside the step (23 Sep, v2.6.129).** During Damage resolution the player burns blood by hand; computing the taken line from live blood afterwards would report the wrong loss. The blood is captured on ENTERING the step, and the line is computed from that.
- **A bot-dependent test written without the bot beside it can be wrong in the dark (23 Sep, v2.6.129).** v2.6.126's LIVE test waited for the bot's "is burned" note on `chat`; bot v0.6.114 had moved notes to the `log` tier two weeks earlier. It shipped as "NOT RUN" and was red the first time it ran. Run every `testB` once with the released bot before the test's assumptions become part of the record.

**v2.6.114 (15 Sep 2026, THE TIERS NEVER CROSS):**
- **Do not write the user's assumption into the record as a fact (15 Sep, v2.6.114).** The owner remembered quick phrases as having a setting of their own; I repeated it in a VERSION note. They have none at all. He was recalling `conv.anim`'s three-way over CARD animations — the right pattern at the wrong layer, which is exactly the kind of near-miss that sounds verified. A claim about the code goes in the living docs only after it has been read in the code, no matter who said it first or how plausible it is.
- **Answer a "can X also do Y?" question with a test, not a reading (15 Sep, v2.6.114).** The question was reasonable and the answer was no; a reply alone would have left the next person to re-derive it, and left nothing to fail if someone later gives `showSay` a variant. A question worth asking about the code is usually worth an assertion.
- **A shared visual means a shared gate — name the sources before designing the control (15 Sep, v2.6.114).** The loud tier has two producers, quick phrases and resolver verdicts, pulsing through one bubble. Any future "hide quick phrases" setting has to decide whether verdicts follow, and that decision is invisible if you only look at the renderer. Count a component's CALLERS before adding a switch to it.

**v2.6.113 (15 Sep 2026, WHOSE BUBBLE):**
- **A policy decision inside a dispatcher cannot become a setting (15 Sep, v2.6.113).** "Don't bubble my own chat" lived as `if(m.who !== net.you)` in the `chat` handler from v2.6.50 — correct behaviour, wrong place. Making it configurable was not a matter of adding a control; it was a matter of moving the decision out of the message router into a pure function. When a feature request sounds like it needs plumbing, check first whether some hard-coded test is standing where the choice belongs.
- **Layer permissions so the local one can only subtract (15 Sep, v2.6.113).** Two gates guard the chat bubble: the table's (`hx('chatFx')`, host-lockable, tournament-absolute) and the player's (`conv.chatBubbles`). Asking the table's FIRST is what guarantees a personal preference can never reveal something the host locked away. The general rule: a narrower authority may always hide more, never show more, and the order of the guards is what enforces it — not a comment.
- **An unrecognised stored value should fail toward the safe default, not the permissive one (15 Sep, v2.6.113).** `chatBubbles` from a future or foreign build falls back to `others`, not to `all`. Settings are read from storage written by builds you cannot see; the fallback branch is a real code path with real consequences, and it should pick the conservative answer.

**v2.6.112 (15 Sep 2026, ABSENT IS NOT OFF):**
- **Absent, off, and unknown are three states — collapsing them silently kills features (15 Sep, v2.6.112).** `hx()` did `!!(settings[key])`, which makes "the table turned this off" and "the table has never heard of this key" identical. Because the server rebuilds a locked policy from its OWN key list, every helper newer than the running server lands in the second state and died in the first. `key in settings` is the whole fix. Any time one side rebuilds a map from its own schema, the reader must distinguish a missing key from a false one.
- **Fixing a bug can expose a second one the first was hiding (15 Sep, v2.6.112).** `chatFx` worked in testing precisely because v2.6.111's broadcast kept nulling the policy, sending `hx()` down its local branch. Repairing that made the locked policy stick — and the dead key became reachable. When a fix is followed immediately by a new symptom in the same area, check whether the old bug was masking, not whether the fix regressed.
- **A version-skew feature needs a skew test, not a same-version test (15 Sep, v2.6.112).** Every gate ran client and server from the same delivery, where `chatFx` is in both key lists, so nothing could see it. The new test builds the policy a PREVIOUS server would stamp — the current `HELPER_DEFS` minus the new key — and asserts the client still works against it. Any feature that spans both sides deserves one test that pretends the other side is older.
- **The comment trap, three for three (15 Sep, v2.6.112).** stopPropagation, netBotHelperUnlock, and now `bottom:64px`: every source census this session that matched prose was fooled by the comment explaining the very change it was checking. The rule is now unavoidable — slice to the code construct (a string literal, a call with its parens) or strip `//` runs first. The better a change is documented, the more certain its own explanation will satisfy its own check.

**v2.6.111 (15 Sep 2026, TWO NAMES FOR ONE THING):**
- **Our gates cannot see a field-name mismatch between the two sides of the wire (15 Sep, v2.6.111).** The protocol lint diffs the DOC against the CLIENT's handlers; the dispatch suite drives the SERVER; the canary drives a bot. Nothing compares what the server SENDS with what a client READS, so `{t:'helperPolicy', policy}` met a handler reading `m.helperPolicy` and survived every gate for months. A prototype general diff found it — along with 28 false positives, because relayed messages (`say`, `fx`, `decide`, `tally`) never have their fields named in server source. A real gate needs relay-awareness; until then, any s2c message whose payload the server CONSTRUCTS deserves a test that asserts the send site verbatim and drives that exact shape through the handler.
- **One message, two names, is a bug with a long fuse (15 Sep, v2.6.111).** The same object rode `joined` as `helperPolicy` and the broadcast as `policy`. The initial value therefore worked, and only the CONFIRMATION broke — so the feature looked correct until something re-pushed it, which in practice meant "until a bot was added". A payload that arrives by two routes must use one field name, and when it does not, the reader tolerates both: `m.policy || m.helperPolicy` fixes every deployed server from the client alone, where changing the server would have needed a restart everywhere.
- **A fallback that reads the same broken field hides the failure twice (15 Sep, v2.6.111).** `joined`'s legacy fallback re-sends the policy when `net.helperPolicy` is null — which, after the nulling broadcast, is exactly when it looks needed. The re-push then triggered another broadcast, which nulled it again. Self-healing code built on a broken read is a loop, not a repair.
- **When the code says it works and the user says it does not, instrument — do not re-read (15 Sep, v2.6.111).** The whole chain read correctly; a simulated round-trip through the deployed server's own logic returned the right answer. Three `console.log` lines from Johan's browser settled it in one message. Tracing is for understanding a known fault; for an unknown one, ask for the state.

**Reading another project's code (15 Sep 2026, from the feedback round's close):**
- **Do not grep for the line you predict, then call its presence a verdict (15 Sep).** Asked whether bot v0.6.112 had addressed the Vessel-cost report, I grepped `this.pool -= d.pick.cost`, found it unchanged, and reported the item as untouched. The fix was ten lines below it: an additive status line making the payment auditable. Confirming a hypothesis at its predicted location and stopping is the same error as testing only the path you already believe. Read the surrounding block, or diff the region — an unchanged line proves nothing about its neighbours.
- **Code / data is not an exhaustive split; observability is the third branch (15 Sep).** For "the bot doesn't seem to pay Vessel's cost" I reasoned: the deduction exists in code, therefore the cardfx entry must lack `cost.pool`. Both were fine. The real answer was that NOBODY COULD SEE the payment — the play line named the card and nothing else, and a trifle's bonus action often buys a second master whose income hands the pool straight back inside the same phase, for a visible net of zero. In any system where an agent mutates its own state privately and publishes only the result, "the mechanism is right and the report is missing" is the MOST likely shape of a symptom like this, not the last one to consider.
- **The user who owns the domain outranks your inference about it (15 Sep).** Johan checked the cardfx data himself and said plainly it was fine. That correction was worth more than my chain of reasoning about it, and it arrived only because the analysis had been stated explicitly enough to be contradicted. State the reasoning, not just the conclusion — it is what makes a domain owner able to correct you.

**v2.6.109 (15 Sep 2026, THE PANEL, REVIEWED):**
- **A suite full of correct functions says nothing about whether anyone calls them (15 Sep, v2.6.109).** 164/0 and the panel never mounted online: every test exercised `botPanelRead`, `botPanelSeats`, `botDebugAllowed` — the pure parts — and not one asked "who calls `hotBotBtnShow(true)`?" The mount lived on one of two spawn paths. For anything with a mount/unmount pair, a source test must pin BOTH call sites on BOTH paths; testing the function is the easy half and the half that was already right.
- **A pre-test review is a different instrument from a suite, and worth the hour (15 Sep, v2.6.109).** Three gaps in one delivered version, none reachable by the tests that existed, all reachable by reading the code with the question "what would a browser show me first?" The review is not a weaker browser check; it finds the class of bug a browser finds by accident, deliberately.
- **A DOM you rebuild on a timer is a DOM you cannot click (15 Sep, v2.6.109).** `innerHTML=` at 4 Hz replaced the buttons under the pointer. The fix shape is general: separate what CHANGES SHAPE (rebuild) from what changes VALUE (write in place), and keep the fast-moving value out of the shape signature or the guard is useless. Here the deadline *value* is excluded and only its *existence* is signed.
- **When the harness cannot render, say exactly what it did prove (15 Sep, v2.6.109).** The Proxy DOM let the panel mount and tick 60 times through hostile `status()` shapes without a throw — a real guarantee for a 4 Hz loop — and could not show one pixel. Both halves went in the journal; "tested" without the boundary is how the next session assumes the layout was checked.

**v2.6.108 (15 Sep 2026, THE BOT PANEL):**
- **Treat the other project's return value as hostile input, however good their code is (15 Sep, v2.6.108).** `botPanelRead()` wraps `status()` in a try, then checks every field, because the panel repaints four times a second and one throw would freeze it mid-game. Their implementation is excellent and that is beside the point: the failure mode is a version skew, not a bug — an older bot with no `status()` at all has to render as a readable row, not as a broken UI. Degrade per field; never trust a shape across a project boundary.
- **A guarantee inherited from someone else's invariant needs its own test (15 Sep, v2.6.108).** Debug mode must never run in a tournament, and it already could not: bots force helpers to `all` in both modes. The chain was sound — and this very session found a lock that had not locked for three versions. So the rule is stated where it is enforced and pinned by a test. "It is already impossible" is a claim about today's code, not a property of tomorrow's.
- **When the two error directions are asymmetric, do not branch — fail closed (15 Sep, v2.6.108).** The first `botDebugAllowed()` read `conv.tournament && !off`, a clever condition meant to decide which authority governed; a stubbed dropdown made `!off` false and the conventions check silently vanished. Refusing debug wrongly costs a debug aid; allowing it wrongly opens a player's hand to the table. Under that asymmetry the correct shape is a flat "refuse if anyone says tournament", with no mode branching for a subtlety nobody asked for.
- **A feature that replaces another must absorb it, not sit beside it (15 Sep, v2.6.108).** `step()` resolves a wait; it does not play a turn, so the offline ▶ sweep could not simply be deleted when the panel arrived. Two controls competing for one corner is worse than either alone, so the sweep became a row INSIDE the panel. Ask what the old affordance actually did before assuming the new one covers it.
- **Three of our rendering behaviours are now load-bearing for the bot project's debug mode (15 Sep, v2.6.108 — from their handover, verified by them against v2.6.107).** (a) A remote seat's crypt renders FACE UP when `faceDown` is absent from the pub — `addRCard` passes the pub card through verbatim — so their debug crypt works by omission; if remote rendering ever starts forcing uncontrolled cards face down, that half dies silently. (b) `sanRemote()` passes `<i>`, which their weighting lines use. (c) Our vote UI can now see `NAME casts N votes against.` from a BOT, not only from a human. None of these was designed as an interface and all three are now depended on across the boundary — record them before refactoring near any of them.
- **The shared constant proved itself on its first new member (15 Sep, v2.6.108).** Adding the panel to `BOARD_CHROME` was one line and it fixed both the wheel and the pan. Before v2.6.103 the same work would have been two edits in two handlers, and history says one of them gets forgotten. That is the return on centralising a rule: not the day you write it, the day somebody adds the next element.

**v2.6.107 / srv-2.6.37 (14 Sep 2026, THREE VOICES):**
- **The tiers a user asks for may already exist — as channels, just not as appearances (14 Sep, v2.6.107).** Johan described three levels of message and asked for a way to classify them. `log`, `chat` and `say{i}` had been exactly those three channels since long before the request; the only thing missing was that two of them rendered identically. Before building a classification mechanism, check whether the sender is already choosing and the renderer is simply not honouring the choice — the cheap fix is a stylesheet, the expensive one is a new taxonomy nobody needed.
- **Parameterise the one path; never mount a second (14 Sep, v2.6.107).** A separate `chatBubble()` mount would have duplicated the eviction queue, the slot layout, the duration rule and the relayout call — four places to drift, for one different font. A `variant` argument plus a CSS class overrides three declarations and shares everything else, and the shared 3-bubble budget keeps working by construction rather than by remembering to keep two counters in step.
- **Typography does not scale alone (14 Sep, v2.6.107).** Shrinking `.saytxt` from 58px to 24px would have left a 190px medallion and a 175px clan icon around a line a fraction of their size. Anything sized in fixed px relative to text has to move WITH the text; grep the whole component's rule block before changing one declaration in it.
- **A new key in a hand-mirrored list is a two-project change (14 Sep, srv-2.6.37).** `HELPER_DEFS` (client) and `HELPER_KEYS` (server) are two hand-written copies of one contract, and `cleanHelperPolicy` builds its settings map from the SERVER copy alone — so a client-only key vanishes from every host-locked policy with no error at either end. The same sibling-drift shape as the wheel handlers, one layer up. Both lists are now diffed in both directions by a test; that is the only thing that makes a hand-mirrored pair safe.
- **Put the feature gate where the decoration is, not where the content is (14 Sep, v2.6.107).** `chatFx` is checked inside `chatBubble`, never in the `chat` handler, so switching the animation off costs the animation and nothing else. A gate one level too high turns "I find this distracting" into "I stopped receiving messages".

**v2.6.106 (14 Sep 2026, THE CONTRACT ROUND):**
- **An index on the wire is append-only, forever (14 Sep, v2.6.106).** `say{i}` carries a position, not a phrase, and the bot keeps its own copy of the array. Inserting a phrase in the middle would renumber every entry for every peer on an older build — no error, no mismatch to detect, just a room where `Block!` arrives as `No reaction`. Append, never reorder, and write the rule down beside the table rather than trusting the next reader to infer it.
- **Freeze what you SAY before asking anyone to parse it (14 Sep, v2.6.106).** The bot's grammar table had carried the human client's action wording as "unverified (main-project ask)" since THE SPLIT — a cross-project dependency sitting in a code comment on the wrong side of the boundary. The fix was not a bot change; it was writing down what we already emit. When two projects meet, the side that PRODUCES a string owns documenting it, and a comment in the consumer's source is a bug report waiting to be found by accident.
- **A doc can be unit-tested against the code it describes (14 Sep, v2.6.106).** §12.1's phrase table is parsed out of the markdown and compared row for row with the live `SAY` array. Same trick as the v2 protocol lint, applied to a plain table: any spec that is a LIST of facts about the code can be diffed against the code, and one that cannot be diffed will rot.
- **Whether a thing is "an action" is a contract decision, not a UI one (14 Sep, v2.6.106).** Routing `Political action` through `act()` gave it locking, the batch close and the target suffix — which is what puts it on the bot's block-step path without the bot understanding politics at all. Casting votes deliberately did NOT go through `act()`: no lock, because a titled minion keeps its votes while locked. The menu looks like two neighbouring rows; underneath they are on opposite sides of the contract.

**v2.6.105 / srv-2.6.36 (14 Sep 2026, CLOSE TABLE):**
- **A flag that exists is not a fact the system knows (14 Sep, srv-2.6.36).** `p.bot` had been set on every bot join since 13 July, and the server still could not answer "is anyone human in here?" — the flag only ever travelled outward in the roster, never into a decision. Before designing around "the server knows X", check whether anything actually READS X; a field that is only ever published is data, not knowledge.
- **Choose the unit of a rule deliberately: seats or sockets (14 Sep, srv-2.6.36).** "No humans left" has two honest readings — none CONNECTED (a dropped Wi-Fi ends the game) and none in the ROSTER (a real leave is required). They differ only in the failure case, which is exactly where users live. Roster-counting plus a short grace for the offline case gives both: a reconnect always works, and an abandoned table still expires in ten minutes instead of an hour.
- **Ending something needs its own verb, not a loop of the verb that removes one (14 Sep, srv-2.6.36).** Closing a room by kicking everyone would have worked and been wrong: N broadcasts, N roster re-renders, the host left alone, and the actual deletion happening as a side effect of the emptiness rule. One verb, one log line, one intention — and it can then be raised by the SERVER itself for the bot-only cases, which a client-side loop could never have covered.
- **Say why before you shut the door (14 Sep, v2.6.105).** `closed{msg}` is broadcast before the sockets close and before the room is deleted, because after either of those the client has only a dead socket to explain itself with — and a dead socket means "reconnect" to every auto-reconnect loop ever written. The client half is the same lesson from the other side: set the session state to disconnected BEFORE the close event arrives, or the teardown races the rejoin.
- **Do not ask a question whose answers are the same (14 Sep, v2.6.105).** Once the server closes a room when the last human leaves, a host alone with bots gets an identical outcome from Leave and from Close. `mpCanCloseRoom()` therefore excludes bots from "company", and the three-way dialog only appears where the two paths genuinely diverge. A prompt whose branches converge is noise that teaches users to click through prompts.
- **A broadcast cannot reach the people a broadcast is for (14 Sep, srv-2.6.36).** `bcast` skips players whose socket is null — which is precisely the set that most needs a message explaining why their room vanished. Any "tell everyone X" that matters across a reconnect needs somewhere to LAND, not just a send: state the room outcome where a later join can read it, or accept (as here, deliberately) that the offline set gets the generic answer. The general form: broadcast reaches the connected, never the absent, and the absent are usually the ones who will ask.
- **Teardown noise is not teardown failure — but say which it is, in writing (14 Sep, srv-2.6.36).** Closing every socket in `closeRoomNow` sets off a cascade of `dropPlayer` → `sys('… disconnected.')` broadcasts into sockets that are already closing. Nothing depends on them and no client sees them, so the only cost is a noisy log. Worth recording as examined-and-accepted rather than left for a future reader to rediscover as a suspected bug: an unexplained oddity in a log costs more the second time somebody finds it.
- **Write-after-loop earned its keep again (14 Sep, v2.6.105).** The Host-menu patch anchor used `Host\\u2026` inside a heredoc, which is the literal escape rather than the character the file holds; the assert fired and nothing was written, so the file was never left half-patched. The standing rule stands: read the exact bytes with `repr()`/`ascii()` first, and never write on assert failure.

**v2.6.104 (14 Sep 2026, THE POLICY GOES BACK BEFORE THE DOOR):**
- **Making a no-op real promotes every dormant asymmetry around it into a bug (14 Sep, v2.6.104).** `netBotsTeardown` never restored the helper policy, and for three versions that was invisible because the 'lock' it left behind was `allowLocal:true` — the default. The moment v2.6.103 made the lock mean something, the same missing restore stranded a whole table. When fixing a setting that was previously ignored, walk every path that CLEARS or abandons it, not just the paths that set it.
- **A teardown function runs after the connection is gone — it cannot talk (14 Sep, v2.6.104).** The restore looks like it belongs in `netBotsTeardown`, and putting it there would have failed silently: `mpLeave` sends `leave` first, the server runs `dropPlayer(conn,true)`, and every GAME_HANDLER then answers 'Join a room first'. Anything that must reach the server on the way out belongs BEFORE the goodbye verb, and a test should pin the ORDER on the wire rather than the mere presence of the message.
- **A source census must read code, not prose (14 Sep, v2.6.104).** Twice in one session an assertion was fooled by a comment: the wheel census counted the word 'stopPropagation' inside a comment explaining stopPropagation, and the teardown census matched `netBotHelperUnlock` inside a comment explaining why `netBotHelperUnlock` is absent. Strip `//` runs from the slice, or match a call shape with its parens — the more carefully a change is commented, the more likely its own explanation trips the check.

**v2.6.103 (14 Sep 2026, ONE RULE FOR THE FELT):**
- **Two handlers on one element that both ask "is this bare surface?" must read ONE list (14 Sep, v2.6.103).** `#board` has a wheel handler and a pointerdown handler. The pan one carried an exclusion list; the wheel one carried none, so whether a wheel reached the zoom was decided entirely by whether the child under the pointer happened to `stopPropagation` — an implicit contract with nine separate enforcement points and no way to read it. Two of the nine did not hold. The fix is not the two missing calls; it is `BOARD_CHROME` + `isBoardChrome()`, read by both handlers, with the missing calls added as belt-and-braces afterwards. Tell for the class: a rule that exists only as the sum of what every child happens to do.
- **A symptom-shaped fix can be correct and still be the wrong layer (14 Sep, v2.6.103).** Adding `stopPropagation` to `#pool` and `#dockPool` would have closed the reported bug completely and left the next piece of board chrome to rediscover it. The question that found the real layer was not "why does this element leak?" but "who decides what counts as bare felt, and is there more than one answer?"
- **When excluding elements from a gesture, exclude CONTROLS, never SURFACES (14 Sep, v2.6.103).** The tempting reading of "only open board zooms" is to block everything that is not `#board` itself. In L3 the screen is mostly mats and zones — they ARE the table — so that reading leaves almost nowhere to zoom from. The list holds chrome and cards; `#z-ready`, `#z-uncontrolled`, `#z-torpor`, the mats and `#l3stage` are deliberately absent, and the suite pins both halves so a later addition cannot quietly swallow a surface.
- **A policy field that is silently ignored looks exactly like a policy that works (14 Sep, v2.6.103).** `netBotHelperLock` set every helper true and shipped `allowLocal:true` — and `allowLocal:true` makes `hx()` read each player's own Settings, so the whole `settings` map it had just filled was dead data. Nothing errored, the push succeeded, the room accepted it, and the lock locked nothing for three versions. When one field of a policy object gates whether the others are read at all, building the object by hand is how you get a well-formed no-op; call the constructor the other callers use (`helperPolicyFor`) so there is one place the shape can be wrong.
- **Gate at creation only what creation fixes (14 Sep, v2.6.103).** Johan offered a create-time helpers requirement, mirroring the Structured gate. `boardMode` needs that gate because no verb changes it after create; `setHelperPolicy` is a lobby verb, so the same gate there would refuse rooms that could be corrected in place. The shape of the constraint has to follow the server's actual mutability — the third time this exact distinction has decided a design (v2.6.99 named it first).
- **A test that pins a partner's bug is dated by that partner's version (14 Sep, v2.6.103).** The hotseat-hold end-to-end test asserted `false` on "was the hold announced", documenting a v0.6.107 gap. Bot v0.6.108 closed it, so the suite failed on a FIX. Reproducing against the pristine client with the same bot separated "I broke it" from "they fixed it" in one run. A known-gap assertion should carry the partner version in its message (this one did, which is why it was readable at a glance) — and it has to be revisited on every consumed release, not only when it goes red.

**v2.6.102 (13 Sep 2026, THE TABLE WAS NEVER FULL):**
- **A field named like a capacity is not a capacity (13 Sep, v2.6.102).** `seats` in the lobby snapshot is `room.players.length` — the seat-picker's range, not the table's ceiling. The name reads like a limit, the suite agreed with itself because the test invented `seats` values that happened to be plausible, and the bug only appeared in the one configuration nobody simulates: a host sitting alone. Before comparing against a server field, read where the SERVER sets it, and prefer to enforce a limit the same way the server enforces it (here: the same expression, against a mirrored constant).
- **Unit tests that supply their own fixtures can agree with a wrong model (13 Sep, v2.6.102).** The v2.6.99 gate test passed while the gate was broken, because it fed `seats: 3` with one player — a combination the server never produces. Fixtures should be shaped like real server output; when a test constructs the input, it can only check the code against the author's understanding, never against reality. The browser pass caught in one click what the suite could not.

**v2.6.101 (13 Sep 2026, THE HOLD BADGE FOLLOWS THE TABLE):**
- **Enabling an old feature in a new context re-opens every gap that context never had (13 Sep, v2.6.101).** v2.6.99 let bots into online rooms; every protection written for bots had been scoped to `localTable`, so the hold badge silently did not apply there. Nothing broke, nothing warned — the safeguard just was not present. When a feature gains a second habitat, walk the list of everything built FOR it and check each one's gate, rather than checking that the new path works.
- **Gate a safeguard on the condition it protects against, not on where it was first built (13 Sep, v2.6.101).** `localTable` was never the real condition — "this table has bots" was. Written that way from the start (`hotHoldTableHasBots`), v2.6.99 would have inherited the badge for free. The same applies to `hotBotSeat`, which is correctly written as bot-AND-connected-AND-local rather than just local.
- **Offer no control that cannot act (13 Sep, v2.6.101).** Online a hold is keyed to its speaker, so this client genuinely cannot clear someone else's. The badge shows the holder and hides Resume, rather than presenting a button that would silently fail. Showing the state without the affordance still solves the real problem — the freeze is explained.

**v2.6.100 (13 Sep 2026, THE POLICY SNAPSHOT READS THE ROOM):**
- **Snapshot the source of truth, not a view of it (13 Sep, v2.6.100).** The helper-policy lock remembered "what was there before" by reading the Settings checkboxes — a VIEW that is only populated when the dialog is opened. The room's live policy lives in `net.helperPolicy`, server-sent. A snapshot taken from a view restores whatever the view happened to show, which for an unopened dialog is the HTML default. Rule: when remembering state to restore it later, read it from where the system itself keeps it, never from a widget that mirrors it on demand.

**v2.6.99 (13 Sep 2026, ONLINE BOTS FROM THE LOBBY):**
- **When the platform already does the work, the feature is only a dial (13 Sep, v2.6.99).** Two days of hotseat work went into emulating the server's bus; online that bus already exists, so seating a bot needed a WebSocket, a join and a seat verb — no fan-out, no referee relay, no hold plumbing. Before building a local mechanism, check whether the networked path already provides it and whether the "missing" piece is just an entry point.
- **Gate on what CANNOT change, and say why on the control (13 Sep, v2.6.99).** `boardMode` is fixed at room creation and no verb alters it, so bots are offered only in Structured rooms — with the reason on the disabled button. `setHelperPolicy` IS a lobby verb, so the helper lock is applied dynamically instead. Two constraints that look alike ("the table's shape") behave differently, and the UI has to follow the server's actual mutability, not the mental model.
- **Remember-before-override must be idempotent, again (13 Sep, v2.6.99).** `netBotHelperLock` returns early if a policy is already remembered — the same guard as `hotTournBefore` (v2.6.92) and `_preBotVal` (v2.6.93). Third occurrence of the shape in a week: snapshot once, restore once, and never let the second call overwrite the memory with the override.
- **A test you could not finish is worth retrying when the plumbing changes (13 Sep, v2.6.99).** The 12 Sep attempt to prove online board delivery failed on the lobby handshake and had to ship as "read, not run". Building this feature required driving that same handshake correctly, which incidentally produced the proof. Leaving the caveat visible in the handoff doc is what made it obvious to go back and close it.

**v2.6.98 (12 Sep 2026, THE BOTS CAN SEE THE TABLE):**
- **A partially restored channel produces a confident-looking wrong measurement (12 Sep, v2.6.98).** v2.6.95 restored log/say/chat/fx and scoped board out as "a bigger payload, flag it as follow-up". The result played convincingly: bots bled, blocked, announced, passed — and were blind to every other seat, so their targeting and threat reads ran on nothing. Had the session gone to testing there, the test would have measured card play and been read as decision quality. When restoring a broken channel in stages, write down what each stage still cannot do, and say so before anyone tests on it.
- **Scope a deferral by what it disables, not by its payload size (12 Sep, v2.6.98).** Board was deferred for being heavy. The right question was what reads it: three separate behaviours, one of them a feature the user had specifically asked for in July. Cost of sending is the wrong axis; cost of NOT sending is the right one.
- **A new producer needs the joiner's catch-up too (12 Sep, v2.6.98).** The server does two things with boards: broadcast each push AND hand a joiner every existing pub. Mirroring only the broadcast leaves every bot blind until the human's first action, which at a hotseat can be a whole turn. When copying a server behaviour, copy the seeding as well as the streaming.

**v2.6.97 (12 Sep 2026, THE REFEREE VERBS REACH THE BOT):**
- **A rule can hold for one layer of a feature and silently lapse in another (12 Sep, v2.6.97).** "Any player may control a bot seat's elements" was true for every CARD verb and false for every SEAT-level one, and nothing in the code marked the boundary — the card menu checks the roster `bot` flag, the pool path never asks. When auditing whether a stated rule still holds, enumerate the layers the rule should cover rather than checking the first place it appears.
- **Writing to a projection of state that its OWNER republishes is a no-op with a delay (12 Sep, v2.6.97).** `hostSetPoolHot` wrote the stored pub; the bot owns `this.pool` and pushes it on every action, so the edit looked applied and then evaporated seconds later. That delay is what makes the class nasty: the immediate feedback is correct, so nothing looks broken until the owner next speaks. Whenever a local edit targets state some other process authors, the edit has to travel to the author — the same shape as the missing log fan-out one version earlier, and the second time today that the receiver already existed and only the sender was missing.
- **When a value change has a side effect at the boundary, route the boundary case through the path that owns it (12 Sep, v2.6.97).** `forceSetPool(0)` makes the bot oust itself (its own clamp-and-oust), which would have skipped the predator's bounty and the roster flag. Sending `forceOust` through the full oust path instead keeps one owner for the bookkeeping. The general form: if setting a value to N triggers a state transition elsewhere, do not send the value — invoke the transition.

**v2.6.95-96 (12 Sep 2026, THE HOTSEAT BUS + THE VISIBLE HOLD):**
- **Offline parity is about the TOPOLOGY, not just the handlers (12 Sep, v2.6.95).** hotBridge routed every message shape correctly and still produced a broken game, because online the SERVER is a broadcast bus and the bridge was a star: client<->bot only, never bot<->bot, and never human-log->bot. Everything looked wired; nothing was connected. When mirroring a networked feature locally, check what the SERVER does for the players, not only what each endpoint sends and receives. The tell: a feature that works online and silently does nothing offline, with no error anywhere.
- **A silent channel is worse than a missing one (12 Sep, v2.6.95).** The bots open by advertising `"bleed N"` / `"@Name bleed N"`, and offline `#chatRow` was hidden, so the very first thing a new player reads is an instruction they cannot follow. Worse, the send handler cleared the input and dropped the text when not `inRoom()` — a false confirmation. Any instruction text a component emits is a CONTRACT the host has to honour in every mode that component runs in.
- **Restoring a contract exposes whatever was hiding behind its absence (12 Sep, v2.6.95).** With the bus live, a 2-bot game deadlocked in round 3: the bot filters `players[].bot` in `_holdHook` ("bots never operate the hold") but NOT in the ask-window pause, so one bot parked another's undirected window forever. The fix belongs in the bot; the bus filters a bot's "Hold on…" until it lands there. Expect a batch of latent partner bugs the first time a dormant path starts carrying traffic — and soak for several rounds, because this one only appeared on round 3.
- **Measure the harness before believing the failure (12 Sep, v2.6.95).** A soak stalled at round 5 on BOTH the new and the pre-change client — same signature, `_ask` null, `_acting` false. It was the harness: the real `hotRunBotTurns` waits 900 ms after each pass, and without it the `turn` message arrives while the bot is still `_acting`, where the bot's own guard drops it with nothing to retrigger. Reproducing against the PREVIOUS build is the cheapest way to tell "I broke it" from "it was always so" — and the dropped-turn race is real, just masked by that beat.
- **An unbounded wait needs a visible state (12 Sep, v2.6.96).** `_pace()` is `while(_holdBy.size) await sleep(150)` and `hotRunBotTurns` awaits the pass with no ceiling, so a forgotten "Hold on…" stopped the table dead with NOTHING on screen — and v0.6.106's anti-flood gate means no bot even announces it unless one is on turn. Also: the bot keys holds by NAME, so at a hotseat, where the device moves between humans, Bob literally could not release Alice's hold. Any state that can block progress indefinitely needs (a) a visible indicator and (b) a release the CURRENT operator can reach, whoever created it.
- **A visual written for one content source will break on the next one (12 Sep, v2.6.96).** The say bubble's fixed 3 s (and its `white-space:nowrap`, fixed one version earlier) were both correct for `"Block!"` and wrong the moment bot chat sent 110-character instructions through the same component — two in the same millisecond. Same root as the nowrap spill: when a component gains a new producer, re-check every constant that was tuned for the old one.

**v2.6.94 (12 Sep 2026, THE SAY BUBBLE CLAMP):**
- **`white-space:nowrap` on a container with no max-width is a spill guarantee once content arrives that isn't a single word (12 Sep, v2.6.94).** The say-bubble was designed for short quick-phrases ('Block!', 'Pass') that are inherently single-line; when chat bubbles landed (v2.6.50) and then bot chat (v2.6.60+), the same CSS tried to hold a 120-char sentence on one line in 58px Cinzel. The JS guard (120-char clamp in `chatBubble`) was not enough — 120 chars at that font size on a 1366px viewport still overflows. The fix is CSS-only: drop `nowrap`, add `max-width:min(92vw,92%)` + `overflow-wrap:break-word`, and `clamp()` the font-size so it scales with the viewport. Rule: when a container that was `nowrap` starts receiving content from a new source, revisit the overflow assumption.

**v2.6.93 (12 Sep 2026, THE BOT LOCK):**
- **A select's `.disabled` does the gating — no need to remove the listener or guard the start path (12 Sep, v2.6.93).** When bots are present, `syncOffBotLock` sets `.disabled=true` on the Board and Helpers selects; their change listeners still exist but cannot fire. `startOfflineFromCfg` reads the select values as always, so the forced 'structured' / 'all' IS what the table starts with — no extra branch needed. The converse: when unlocking, restoring the `.value` before setting `.disabled=false` avoids a flicker where the re-enabled select shows the forced value for one frame.
- **A snapshot must be idempotent: don't overwrite the pre-override value with the override (12 Sep, v2.6.93).** `if(!board._preBotVal) board._preBotVal = board.value` — the guard ensures a second `syncOffBotLock` call (from a second bot being added) does not replace the player's original 'classic' with the already-forced 'structured'. Same pattern as `hotTournBefore` from v2.6.92 (if null → set, else keep).

**v2.6.92 (12 Sep 2026, THE TOURNAMENT OVERRIDE IS A SESSION):**
- **'Session-only, no saveConv' is not a session unless something writes the value BACK (12 Sep, v2.6.92).** `conv` is saved whole: a session override of one key stays in memory after the table closes, and the next `saveConv()` from anywhere (a Settings toggle, a mode switch, the welcome bubble) persists it as the player's preference. `helperAllOn` was done right in v2.6.51 (a separate flag, reset on leave); `conv.tournament` was written straight into the persisted object and never restored. Rule: a table-scoped override of a persisted key is a PAIR -- snapshot+set on entry (`hotTournSession`), restore on leave (`hotTournRestore`) -- and a deliberate edit of that key during the table updates the snapshot, or the restore undoes the player's choice.
- **A derived label is a leak detector (12 Sep, v2.6.92).** The v2.6.91 '(custom)' tag compares live state against defaults; the first thing it would have flagged in real use was not a preference but a leaked session value. When a new invariant check lands, ask what it will report in the ordinary flows before the users do -- the header made a three-week-old bug visible in one read of the code.
- **Sibling drift again: the resume path (12 Sep, v2.6.92).** The fresh Classic tutorial set tournament mode; the two `tutGameResume` paths did not (they relied on the leaked value from the fresh run). Fixing the fresh path alone would have broken the resumed one silently. The suite now counts the bare writes (5) so a sixth cannot slip in unnoticed.

**v2.6.91 (11 Sep 2026, THE SETTINGS HEADER + THE 1v1 FIND):**
- **A handler that writes state but never re-derives the UI is a stale-state bug waiting for the other click order (11 Sep, v2.6.91).** The offline deck dropdown set `offlineCfg[i].deckIdx` and stopped; only a full `renderOfflineSeats()` re-synced Start. Deck-then-bot worked (the toggle re-renders), bot-then-deck did not. The tell for this class: a feature that works in one click order and not another. Rule: every edit of a config row goes through ONE function that writes AND re-syncs (`offlineSeatSet`), and the sync function returns what it painted so the suite can read it without a DOM. Sibling of the innerHTML-listener class: state and its derived view drift apart at exactly one path.
- **A live reset is the UNION of the change handlers (11 Sep, v2.6.91).** Every Settings control has its own change handler with its own apply call (animMode, applyPco, applyTouchUI, applyHelper, rebuildKeymap, the edge token, loadCardDB…). A reset that only assigns and saves leaves the table painted with the old values until a reload — which is exactly what `importSettings` has done all along (it assigns, saves, and re-opens the dialog; half the apply chain never runs). `settingsApplyProfile` is the one place the chain lives now; the import path should call it next.
- **'Defaults for the mode' = the literal + the preset, and nothing else (11 Sep, v2.6.91).** The only per-mode defaults are `UI_PRESET`'s trio; everything else in Settings has one literal default (captured as `CONV_DEFAULTS` BEFORE localStorage is merged into `conv` — the literal is mutated in place at load, so a frozen copy at declaration is the only honest source). And 'reset to the mode's defaults' must not touch the mode's identity keys (uiMode, uiProf, modeHintDone, tutDone, dbDefault): the factory reset under Files & storage does, and needs a reload for it.
- **Compare EFFECTIVE values, not stored shapes (11 Sep, v2.6.91).** `conv.sfxIndiv` is sparse (only channels that differ from 100 are stored; the literal pre-fills three) — `{}` and `{unlock:150,lock:150,logEvent:125}` are the same sound profile. A '(custom)' tag that compared the maps would have flagged a fresh install. Read each channel through the same `?? def` the mixer reads, then compare; numbers with a hair of tolerance (animSpeed steps through `toFixed`).
- **A modal can watch its own controls from one delegated listener (11 Sep, v2.6.91).** input/change/click on `#settingsModal` fire AFTER each control's own handler (target phase before bubble), so the header re-reads finished state without touching ~50 handlers. The one edit that happens OUTSIDE the modal's event tree — a key rebinding via document keydown — is caught in `saveKeys()` instead. Rule: when a derived label depends on many controls, hook the container plus the out-of-tree paths, not every handler.

**v2.6.90 (11 Sep 2026, THE BUBBLE, CLAMPED):**
- **'It runs off the screen' has two meanings — ask which container before choosing the fix (11 Sep, v2.6.90).** v2.6.89 turned the bubble into a banner to keep it inside the card; Johan meant the browser window. The right shape was a fixed-position bubble clamped to the viewport, which needed one non-obvious move: out of the card, because `backdrop-filter` makes an ancestor the containing block for fixed descendants (the same trap as `transform`/`filter`).
- **A whitespace-prefixed closing tag is not unique (11 Sep, v2.6.90).** Searching for `'        </div>\n'` (8 spaces) matched inside the 10-space line first, so the moved block lost its own closer and landed outside `#empty`; the write-after-assert discipline caught it before any file was written. When slicing markup by indentation, search with the preceding newline (`'\n        </div>\n'`) and assert what the NEXT line is after the cut.

**v2.6.89 (11 Sep 2026, DIALOGS FIT THE WINDOW):**
- **A flex child will not shrink unless you say so (11 Sep, v2.6.89).** `.modal` has been a `max-height:84vh` flex column for a long time and every dialog still bled off a laptop screen, because `.mbody` kept its default `min-height:auto` — the cap applied to the container while the body grew to its content and pushed the footer out. `min-height:0` on the scrolling child is the whole fix; it was invisible on tall desktop screens for a year. Rule: every `overflow:auto` child of a capped flex column needs `min-height:0` (or `min-width:0` in a row), and 'test on a laptop' belongs on the browser-check list for any new dialog.
- **An absolutely positioned bubble anchored to a corner escapes the viewport as soon as content grows (11 Sep, v2.6.89).** The ? explainer got two paragraphs longer (Johan's wording) and immediately ran below the fold on a short screen. In-flow beats absolute for anything with variable text; keep absolute for fixed-size decorations (the pill) only.

**v2.6.86 (11 Sep 2026, SETTINGS OVERHAUL):**
- **Restructure markup around ids, never around listeners (11 Sep, v2.6.86).** Nine sections, ~56 rows and ~90 ids moved into a new order with folds, and not one line of wiring changed — because every control keeps its id and the JS only ever addressed ids. The suite pins that (each id exactly once). The corollary for any future move: if a restructure needs a listener change, the markup was addressing something by position, and that is the bug to fix first.
- **A description that carries version history is a changelog, not a description (11 Sep, v2.6.86).** 'on by default since v2.6.74', 'previously tied to Tournament mode' — true, and useless to a player. The rule now enforced by a test: one line ≤ 100 characters that says the effect; history goes to the changelog, explanation goes to the row's tooltip.

**v2.6.83 / srv-2.6.35 (11 Sep 2026, PER-ROOM REFEREE):**
- **When the user's misreading of a feature is a better design than the feature, build the misreading (11 Sep, v2.6.83).** Johan assumed 'Referee password' in Create game set the room's referee — it was the server's operator key. His model is the one tournaments actually run on (the organiser knows the tables; one password can cover several), needs no operator, and scopes powers to a table. The operator key survives only as an ops tool for `--create-policy admin`, renamed 'Server referee key' and buried in the Local server fold.
- **'Spectators may only chat' was a dispatch wall, not a permission check — and a role that is 'a spectator with host powers' has to be routed, not just gated (11 Sep, v2.6.83).** Adding `conn.ref` to the 15 host gates would have done nothing: watcher connections never reached `GAME_HANDLERS`. The fix is a whitelist (`REF_VERBS`) in the watcher branch plus a pseudo-p, and the suite proves it from both sides (the referee mutes; the plain spectator still hears 'only chat'; the referee's `draw` is refused). Rule: for a new role, trace the message from socket to handler and list every wall on the way.
- **A never-deployed wire field can simply be removed (11 Sep, v2.6.83).** srv-2.6.34's server-level `roomList.ref` lived one day in the outputs folder; replacing it with the per-room `rooms[].ref` before any deploy avoids carrying two meanings of one key. Check the deploy state before deciding whether a change is additive-only.

**v2.6.82 (11 Sep 2026, THE LIST REQUEST'S KEY):**
- **Automating a request means auditing every field it silently carries (11 Sep, v2.6.82).** The room-list hello had always sent whatever sat in the admin field; harmless while a human clicked List rooms, but v2.6.80 fires it on every Join open and moved the create-side field into a fold where a stale value is invisible. One wrong key there = one IP strike per open, and the throttle would have locked out an innocent player. A credential rides a request only when the UI that asked for it is the one that is showing. (Second instance of the v2.6.76 lesson 'an auto version inherits the manual path's latent bugs at a higher rate' — this one caught in self-review, not in the wild.)

**v2.6.80 / srv-2.6.34 (11 Sep 2026, CREATE / JOIN IN FULL + REFEREE):**
- **When a 'simple mode' turns out well, promote its structure to the full mode instead of keeping two dialogs (11 Sep, v2.6.80).** Lite's Create/Join halves were built as a Lite-only skin; a week later Johan wanted the same clarity in Full. Because the halves were classes on ONE dialog, promoting them meant dropping the `body.lite` prefix from two CSS rules and adding a second fold — the Lite skin became the design. Rule of thumb: build a simplified surface as a *subset* of the full one (classes hide, never a copy), so the day it wins it can simply become the default.
- **A folded field is a hidden field to the tutorial (11 Sep, v2.6.80).** The v2.6.52 audit test ('every $(#id) step target exists in the DOM') stays green when a target is behind a closed fold, because the element exists — the spotlight would just point at nothing. Every step that targets a folded field now opens the fold in `onEnter` via `mpFold`, and a suite test pins that the two online chapters call `mpFold`/`mpSetFlavor` and target only ids that live in the half they opened. The audit must follow the new structure whenever one is introduced.
- **Name roles by what the player experiences, keep the wire as it was (11 Sep, v2.6.80).** 'Admin password' meant nothing to a tournament judge; 'Join as referee' (watch with host powers) does. The client and the CLI (`--referee-pass`) say referee, the protocol's `admin` key is untouched — old servers and old clients keep working, and the protocol doc records the aliasing once.

**v2.6.79 (11 Sep 2026, THE LOBBY IS A LOBBY):**
- **'Idle' is a derived state — derive it in the ONE place layout already runs, and mirror it in JS, not in the DOM (11 Sep, v2.6.79).** Hiding in-game chrome at the start screen wanted a definition (empty table, no hotseat, no room) and a moment. Both already existed: `layout()` runs on every state change and `syncWelcome()` at every return to L0, so `syncIdleUI()` there covers boot, leave, resume and solo-load without a single new call site. The applied state lives in `_idleUI` because the harness's classList is write-only — reading `classList.contains` back would have made the rule untestable and, under the stubs, fire a resize on every layout.

**v2.6.78 / srv-2.6.33 (10 Sep 2026, FULL TABLES TAGGED):**
- **A simplified mode must never hide the shared world — tag, sort, never filter (10 Sep, v2.6.78).** The obvious Lite answer ("only list Lite-shaped rooms") would have shown Lite players an empty server while Full players were at the tables, and split the one player base Lite exists to grow. Tagging the deviation and sorting the fitting tables first keeps every table one click away and still spares the newcomer the surprise. The information had to come from the server (the list carried no board/helpers) — a two-key additive wire change, cheaper than any client-side guess.
- **'Deviates from the mode' is about EFFECT on the player, not about the create-time option (10 Sep, v2.6.78).** A 'local' helper policy looks unlike Lite's 'tournament' choice, but under it the Lite player's own tournament setting applies — nothing changes on their screen. Only 'all' forces helpers on everyone. Tagging by effect keeps the tags rare and therefore meaningful.

**v2.6.77 (10 Sep 2026, THE ? EXPLAINER):**
- **A one-time hint needs a permanent way back (10 Sep, v2.6.77).** The first-visit bubble explained Lite once and vanished with 'Got it'; anyone who clicked past it — or arrived in Full — had no way to read it again. Johan's `?` beside the pill turns the same bubble into an on-demand explainer, and the first-visit text shrinks to a welcome (his wording) with a link into the fuller one. Rule: onboarding copy is two things, a greeting you see once and a reference you can always reopen; do not make one bubble do both.

**v2.6.76 (9 Sep 2026, CACHE-FIRST CATALOG):**
- **Flipping a feature on by default multiplies its cost by the user base — re-read the fetch policy the day you flip it (9 Sep, v2.6.76).** The catalog's 'Auto-sync every start' was written for opt-in users; the moment v2.6.74 made the database default-on, every client everywhere would have pulled 3 MB from a volunteer-run KRCG on every boot. The owner's framing is the durable one: some volunteer always carries the load — cache-first with a weekly freshness window keeps new sets flowing at one fetch per client per week. Rule: a default flip is also a review of every network call behind it.
- **An 'auto' version of a manual action inherits the manual action's latent bugs at a higher rate (9 Sep, v2.6.76).** Auto-listing rooms on Join replays exactly what List rooms does — including replacing a half-open rejoin socket during a reconnect, which nobody hit by hand because nobody clicks that button in the two-second window. Automate, then re-audit the states the manual path could reach.

**v2.6.75 (9 Sep 2026, TUTORIAL = FULL):**
- **A "presentation-only" mode override is a half-measure that produces a third state nobody designed (9 Sep, v2.6.75).** v2.6.74's lift showed Lite players the Full buttons for the tutorial but left Lite's trio (no animations, no colours) in force, so the tutorial described a clone "pulsing centre-screen" that never appeared. Johan's read was the right one: the tutorial IS the original client, so opening it performs a real `uiSetMode('full')` and the player simply stays in Full (one line in `openTutorial`, minus three lift sites and a flag). When a feature belongs to one mode, switch modes; do not invent an in-between where the state says one thing and the screen another. The v2.6.74 lesson below about auditing what points at hidden buttons still stands — the answer is just "switch", not "lift".

**v2.6.74 (9 Sep 2026, LITE MODE):**
- **A "lighter variant" is a mode, never a sister file (9 Sep, v2.6.74).** The pull to fork a Lite HTML was real ("just strip the file down"), and it would have recreated the exact parallel-lineage pain the merge had ended a week earlier: every fix twice, tooling keyed on ONE client (split/build/B1, harness, check-versions, one-file deploy), drift within days. A body class (`body.lite`) plus CSS that hides ENTRY POINTS, with JS gates (`uiLite()`) as belt-and-braces behind them, gave the whole Lite surface in ~200 lines — and Full is untouched by construction because every Lite rule is scoped to the class. Rule: differentiate presentation by state, not by file.
- **A UI mode that hides buttons must audit what else points at those buttons — and the cheap answer can be to LIFT the mode, not to fork the pointers (9 Sep, v2.6.74).** The tutorial spotlights Deck Lab, Play offline, the Play-online dialog's Server address — exactly what Lite hides; trimming chapters per mode would have doubled the tutorial. Instead the tutorial runs LIFTED (`_uiLift`: `uiMode()` reports 'full', `conv.uiMode` untouched) from BOTH launch sites (tutLaunch and tutStart — the resume/chained paths bypass tutLaunch) and drops the lift in the ONE teardown (tutEnd). A test asserts the lift at all three points and that the hidden ids are still tutorial targets, so the lift cannot quietly become decorative.
- **Defaults that change the DEFAULT visitor's first screen need a 'fresh install' detector that existing users cannot trip (9 Sep, v2.6.74).** `saveConv` writes the whole object, so every existing player has a stored `elysium.convenience`; the first-run rule keys on `getItem(KEY)===null` (never saved), so "first visit → Lite" cannot move a single existing player, while a one-time migration (`dbDefault`) keys on the ABSENCE of its own flag so it fires exactly once for old objects and never again after the next save. Two different questions ("never been here" vs "predates this flag"), two different detectors — a boolean on the stored object answers the second, its existence answers the first.
- **Turning a network-backed feature ON by default changes what every harness boot does (9 Sep, v2.6.74).** With `cardDB:true` the client's boot reached `fetch('https://static.krcg.org/data/vtes.json')` under Node 22's real fetch — invisible here (egress off → rejection → the existing fallback), but on a networked machine every `loadClient` would have downloaded 3 MB mid-suite and raced the mini-DB tests. The harness now SHADOWS `fetch` with a rejecting stub (injected as a Function parameter, so the global is never touched). Corollary: when a default flips, grep the boot path for I/O the harness silently inherited from the runtime.
- **Per-mode settings are a small map, not a second settings object (9 Sep, v2.6.74).** "Animations and colours off by default in Lite" could have meant a one-shot preset (clobbers the player's later tweaks) or a parallel conv (twice the surface). The middle: remember the three affected keys per mode (`conv.uiProf[from]` on leave, restore `[to]` or its preset on enter). Ten lines, and neither mode can ever overwrite what the player set in the other.
- **A default that the server enforces is a policy change, name it as one (9 Sep, v2.6.74).** Tournament lock checked by default reads as a checkbox tweak, but the server enforces 12+/60–90 and refuses New deal in every locked room — so every DEFAULT room now carries those rules. Johan chose it knowingly because the question was put as a consequence, not as a checkbox.

**v2.6.72 (9 Sep 2026):**
- **Living docs need a cutoff policy, not just a size cap (9 Sep).** Project knowledge hit ~98%: context and learnings had grown to 442 + 515 kB, two-thirds of it June–July history that newer state had superseded. The cut that loses nothing: keep everything from the launch week (24 July) and every timeless reference section verbatim; reduce older per-version sections to a TITLE-ONLY index (the bold rule sentences carry the value); move the full text to dated archive files kept beside the project. 957 → 325 kB. Recipes (a 56 kB "bot-harness recipe") do not belong in learnings at all — SKILLS-arena is their home.
- **open('w') truncates BEFORE the write can fail — never write a living document in place (9 Sep, v2.6.72).** A Python string carrying a surrogate pair (`\ud83e\udd16` instead of `\U0001F916`) raised UnicodeEncodeError inside the write; by then `open('w')` had already emptied the session journal, and the 2 kB remnant reached outputs before anyone looked. Rebuilt exactly from the two intact source journals. Rule: write to a temp file and `os.replace()` it over the target, and grep the entry count after every doc round (a journal with one header is a red flag, not a fresh file).
- **"Every X, ascending" is a special case that only looks like the rule (9 Sep, v2.6.72).** The bot sweep ran every bot seat in seat order after each human pass — correct for the one configuration ever tested (a lone human at seat 1) and wrong for every other (a bot at seat 1 played out of place; two humans replayed every bot per pass). The general rule was always "the seats strictly between this human and the next, around the circle"; the special case was the accident of the test table. When a feature ships tested on one seating, write the range form anyway — it costs a helper.
- **A UI gate needs its tutorial audit (9 Sep, v2.6.72).** Disabling Start until decks are chosen could strand any tutorial step that spotlights Start; the audit (all three chapters pass through Fill the table first) took one grep and belongs in the same commit as the gate.

**Merge round (9 Sep 2026):**
- **Measure the merge before doing it.** A dry run of the incoming patch chain against the other lineage's files (count each anchor: 1 = auto, else hand) turned "how bad is the merge?" into a number — 34 of 45 automatic, the rest exactly the designed VERSION/tail/header anchors — before a single byte was written. Rebase the smaller-context delta onto the larger-context base, never the reverse.
- **A green harness proof narrows the field; it does not close it.** The hotseat Hold on path was proven bot-side in the harness, which is precisely what told us the remaining candidates were things DOM stubs cannot see (a paint throw eating the relay) or tuning (askSecs 2). Order sensitive side effects "wire before picture" so a presentation miss can never swallow a protocol act.
- **Three brains is the disease, not the bots.** Every "sibling" bug in the bot track (unc vs uncontrolled, boardMode, MAX_PILE) was the same bug: a second implementation of game rules mirroring the first by hand. The cure is structural (one shared core), and the plan for it is its own document so it can start a fresh chat cold.
**B-63 round (11 Aug 2026):**
- **`|0` is not a safe integer coercion for timestamps.** The dump design spec said "coerce t|0" — but `|0` is int32 arithmetic: a ms epoch (~1.7e12) wraps NEGATIVE, and a multi-day `uptimeMs` (>~24.8 days) wraps too. Wrote `dInt()` (`Math.floor(+v)` + `Number.isFinite` guard) instead and unit-tested the exact case (`uptimeMs:3600000000` survives whole). Rule: `|0` only for values PROVEN small (seat indexes, counts); anything time-shaped gets dInt.
- **A degrade ladder needs its FLAGS whitelisted too.** The spec's §5 server whitelist listed the dump fields but not `dumpTrunc`/`dumpErr` — the client's honesty markers would have died at intake, making a truncated report indistinguishable from a dump-less one. When a protocol grows self-describing flags, grep the whitelist for them explicitly.
- **Snapshot drift applies to the HARNESS, not just the main files.** The project-snapshot `elysium-test-harness.js` predated the v2.6.57 suite (deckUnknownNames/deckUnknownText exposes missing), so pristine-suite-vs-pristine-client CRASHED — the destructive-verification run caught it before any B-63 code was suspected. The suite's own fail-loud guard (`throw` at line 717 when an expose is absent) is what made the drift visible instead of silent; keep writing those guards. Corollary: destructive verification doubles as a snapshot-consistency check — run it even when "nothing changed" in the area.
- **Suite-order coupling in assertions:** an earlier client test feeds `processCardData` a mini-DB, so `db.loaded` is TRUE by the time the buildDump test runs. Assert CONSISTENCY (`loaded === cards>0`), not absolute state, unless the test resets the world itself.
- **Client-side privacy filters must be stated honestly server-side.** The opponent-face-down-stub rule (T4) is enforced at capture because hotseat's buildPub shares names between local seats — the server CANNOT verify it. The manifest and protocol now both carry the honest sentence: the server never invents the field, a modified client could lie, the threat model already covers open-data clients.
- **Same-origin injected scripts land in YOUR error log — filter at the notice, not at the intake (8 Sep, v2.6.64).** Cloudflare's `/cdn-cgi/` scripts (beacon, challenge platform, Rocket Loader) are same-origin, so their exceptions arrive with full messages through window.onerror and look like ours — minified names (`t.entries.at`) are the tell, and `.src` on the row is the proof. Keep logging them (cheap, and `.src` makes them obvious with jq) but never alarm the player over them; the crash notice skips `Script error.` and `/cdn-cgi/` sources. Corollary: a foreign crash can still expose OUR gap — the missing `.at` would have taken us down on the first card draw; census every modern API the client uses whenever telemetry shows an old browser.
- **A browser that cannot PARSE the main script runs none of it — including the crash hooks — so the "expected crash" notice must live in a separate ES5 script (8 Sep, v2.6.64).** Syntax (optional chaining, class fields) cannot be polyfilled; the only signal is absence: the main script raises `window.__elysiumBooted` as its LAST statement and an ES5 guard in head shows a plain notice if it has not appeared after 6 s. Two hard-won details: the guard tag must carry an attribute (`id="legacyGuard"`) because split_client.py, elysium-build.js and the harness all key on the ONE attribute-less script tag — and the harness regex will happily match that tag spelled out inside a code COMMENT, so never write it literally in the guard.
- **A test double that discards writes hides a whole class of behaviour (8 Sep, v2.6.64).** The harness window Proxy's `set(){return true}` swallowed every assignment, so `window.__elysiumBooted=true` read back as a stub and the boot-flag test failed for a reason that did not exist in browsers. Doubles should model the real object's persistence unless a test needs otherwise; all six existing `window.x=` writes in the client were fine with the faithful trap.
- **Synthetic events dispatched FOR other listeners are heard by your OWN listeners too — flag them (19 Aug, v2.6.63).** cancelSingles() dispatched real pointercancel events so the felt-pan mirror and pile-drag cleanups would tear down (the v2.5.39 learning) — and the pinch tracker's own document-capture end() swallowed them, emptying pts at the exact moment of activation. Ten live iPad crashes, latent since v2.5.41, invisible to Pixel testing because only L3-on-touch exercises the path. Rule: a synthetic event intended for specific listeners carries a marker (`ev._synth=1`) and every listener in the SAME module that must not react checks it. Corollary: the alternating a[0].x/a[1].x 1:1 ratio in the digest was itself the diagnostic — crash-pair symmetry is a state-machine cycle signature, read it as such.
- **Kill a null-crash class at the SINK when the callers are many and the occurrences few (19 Aug, v2.6.63).** One live Firefox row ("can't access property replace, s is null") against a dozen escapeHtml callers: hardening the sink (String(s==null?'':s)) removes the whole class in one line, where caller-guessing would be grep-and-patch. The sink fix does not FIND the null's origin — if the raw row's stack points somewhere interesting, the upstream question stays open.
- **When the field set is CLIENT-defined and growing, whitelist the SHAPE, not the names (11 Aug, srv-2.6.30).** dump.env.settings mirrors conv, and conv gains keys every few versions — a name list on the server would silently drop every new setting until someone remembered to sync it (the serialize/restore drift class, on the wire). The contract became types and sizes instead: key pattern, scalar-only values, per-value caps, entry cap. Same nothing-unvetted-reaches-disk guarantee, zero sync burden. Name lists remain right where the server OWNS the schema (summary, board entries); shape lists where the client does.
- **HTML entities in authored strings are a latent mojibake bomb — the consumer decides, and consumers change (11 Aug, v2.6.61).** The tutorial chapter picker renders `desc` through `esc()` (correct for authored data), so `desc:'host&rsquo;s lobby controls'` double-escaped and the player read the raw entity — while the SAME entity in step text (innerHTML) rendered fine. Rule: authored JS strings must hold REAL characters; entities belong only in raw static HTML. Corollary for audits: the first manual grep found two of three carriers — the field-shaped sweep regex (`(?:name|desc):\s*'[^']*&[a-z]+;`) found the third; when a bug class is defined by a DATA SHAPE, audit with a shape-matching expression, not with the example string that surfaced it.
- **A delivery that lands one message before a bigger idea gets orphaned.** Digest v1.1 shipped 8 Aug with scp instructions as the direct answer to Johan's own morning question — and his NEXT message in the same chat was the thought that became B-63; the deploy step vanished in its shadow. The design spec's §0.3 open question ("did Johan scp v1.1?") is what surfaced it three days later, and the transcript search recovered the code verbatim. Rules distilled: track deploy-state PER ARTIFACT (delivered ≠ deployed), keep uncertainty questions alive across sessions until answered, and when a lost delivery resurfaces, recover it from the transcript rather than rebuilding from a one-line description — v1.1's ring render would have silently broken on v2.6.60's {t,m} entries, a detail only the verbatim code + the new wire shape together could reveal.


**A split fragment's tail is part of the build contract (8 Aug, v2.6.59):** split_client.py fingerprints each fragment's edges — hotseat.js must end with ");" — so inserting the bridge at the block's end tripped the assert, and the failed split had already cleared the fragment dir, cascading into a stale-fragment byte-diff at the VERSION line that pointed AWAY from the real cause. Two lessons in one: (a) when inserting at a fragment boundary, end with the fingerprinted shape — and make the appeasement honest (a real load-time `hotBridge.reset([]);`, not a decoy); (b) a trailing comment AFTER the `);` becomes the fragment's actual tail — rstrip strips whitespace, not comments — so the fingerprint comment must sit ABOVE the line it explains. The B1 gate caught all of it before delivery, which is exactly its job.

**Mirror a protocol from the SERVER's emissions, never from one observed message — and when one field bug appears, audit the whole class (8 Aug, v2.6.69):** the drew zone bug ('unc' — the DEALT field name — where the bot's handler matches the ZONE value 'uncontrolled') came from mirroring half-read shapes; Johan's sweep ask turned it into a full field audit: every bridge-synthesized message's fields versus the bot's handler reads (regex over each handler body) versus the server's actual emission sites. The audit acquitted drew/dealt/lobby/turn/deckok and startPool, and convicted exactly one sibling — joined.boardMode, a field the bot reads (classic flips its whole deal expectation) that the bridge never sent while startFor always dealt the Structured 4. The durable rule: a bridge that plays a server's role earns each message shape by READING the server's send site, and a found field bug is a class instruction, not an incident.

**Two classic scripts on one page share ONE global lexical scope — armor library files in an IIFE (8 Aug, bot v0.6.97):** Johan's client-page spawn failure survived every gate because no gate shared a page: the diag page was clean, the vm sandbox barren, and the suite require()s the bot into module scope. On the real client page, the bot's top-level `const net` met the client's own `const net` (line 2151; `SAY` collides too) and the whole second script died with a SyntaxError BEFORE its first line — while the script element still fired `load` (load = fetched, not error-free) and file:// muted the error past a filename-filtered capture. Three durable rules: (1) any file that will ever ride a <script> tag into a shared page wraps its ENTIRE body in an IIFE — two inserted lines, body byte-untouched, the only exported name chosen deliberately; (2) the regression guard must RECREATE the collision (a sandbox pre-declaring the page's real names), not merely load in isolation; (3) when a user's failure defies the prime hypothesis, ask for THEIR file — Johan's upload was byte-identical to the delivery, which killed the stale-file theory in one cmp and forced the real class into view.

**Search the phrase before building the behavior — a feature can already half-exist (8 Aug, v0.6.95):** "Hold on…" turned out to live on both sides with its own button and SFX, and the ask-window pause (pausedBy) had worked for months — only the general hold was missing. Finding the existing half changed the design from invention to MIRRORING: the new hold uses the same engage/release grammar the table already speaks, the same self-releasing shape that keeps bot thinking-announces deadlock-free, and one insight fell straight out of the discovery (bots SAY the pause phrase, so the trigger must be human-only via the roster flag). Corollary, now three times proven (75b, 76a, 76d/e): **negative assertions in destructively-verified sections must depend on the mechanism's existence** (typeof-check the new hook), or pristine code turns them trivially green and the "exactly the new set fails" claim quietly rots.

**Enumerate a wire contract at the CHOKE POINT, never at the call sites (8 Aug, HB2a):** the bot's board verb is born inside _drain — a queued `{__board:true}` sentinel becomes `{t:'board', pub: buildPub()}` at flush — so no literal `t:'board'` exists anywhere a call-site grep can see, and my published "18 sent verbs" was wrong (it is 19). The inbound side failed the same way twice over: indent-pattern regexes produced both false positives (library/crypt — fields of the deck-upload object) and misses (fx, forceOust). The ground truths are structural: outbound = every path into the single ws.send (the drain flush + the connect raw send); inbound = `Object.keys(b._handlers)` at runtime, one node -e away. A contract that a bridge will be BUILT against deserves the runtime enumeration, not the regex approximation — and when a published claim turns out wrong, the correction lives in a NEW journal entry while the old one stands as history.

**A diagnostic page should ship with its own headless smoke, run in the very sandbox that gates the code (8 Aug, HB1):** the spike page's battery lives DOM-free between explicit /*MARKERS*/ with the DOM glue separated behind a typeof-document guard, so diag-hb1-smoke.js can extract the SAME eleven tests and run them in the 75d no-Node sandbox before any browser opens the page. The division of labor becomes clean and honest: the smoke pre-verifies everything environment-independent, so a real browser can only disagree about genuinely browser-specific facts (script-tag loading, fetch/CORS, real timer clamping) — which is precisely the residue the spike exists to measure. Corollary from the same round: skips must count as FAILURES in the smoke (it supplies the database from disk, so nothing may skip there) while the same skip is an honest environment note in the browser (file:// cannot fetch) — one battery, two correct verdict policies.

**A vm sandbox with zero Node globals is a cheap, honest browser gate (8 Aug, bot v0.6.94):** the HB0 pattern — builtins become edge-only constants behind an IS_NODE ternary, typeof guards on require.main/module.exports, and then the SUITE loads the raw source in `vm.createContext({console, timers})` and constructs the real class through the injected seams (transport dial, cardfxData). Against the pristine file the gate names the exact blocker ("require is not defined"); against any FUTURE edit it will catch a Node-ism the moment it leaks into the core. Sibling of the format-battery principle: prove an environment claim by RUNNING in the environment, not by grepping for it. Corollary worth keeping: the seams that make a file browser-loadable (inject the transport, inject the data, guard the edges) are the same seams that make it deeply testable — the browser gate cost eleven asserts precisely because the injection points already carried the whole handshake.

**A contract guard inside the test file turns snapshot drift into a one-line diagnosis (8 Aug):** the project's harness copy had silently missed the v2.6.57 delivery, and the client suite's own hard guard — `throw new Error('deckUnknownNames/deckUnknownText not exposed (harness needs updating)')` — named the stale FILE and the missing NAMES before a single assertion ran. When a delivered round spans suite+harness+client, let the suite assert the harness contract explicitly: the check-versions family gates version STRINGS, but only a named in-suite guard gates the exposure SURFACE. Restoration, not invention: the test defined the contract, so the two-line repair carried zero guesswork.

**A setting that silently accretes a second job ends up lying in its own hint (7 Aug, v2.6.58):** "Tournament mode — turn all helpers off" was the toggle's whole self-description, yet since v2.6.55 it also hard-gated deck imports — invisible in the hint, discoverable only by hitting the refusal. Johan's rename request was really a split request: name settings for what they DO (Legal deck only / Legal cards only), and when splitting a live toggle, MIGRATE the effective state — seed the new switches from the old value so nobody's behavior changes at the upgrade (loadConv's fx/pcoHome migrations were the house pattern to copy). Suite corollary: the harness's live conv is mutated by earlier tests, so DEFAULTS are asserted off a fresh loadClient, never off end-of-suite state.

**A count gate can be satisfied by the very corruption it guards (7 Aug, v2.6.57):** the "9 times out of 10…" description line became a 9x ghost card and landed the deck at 12/72 — INSIDE the 60–90 band — so the legality gate passed BECAUSE of the ghost, not despite it. Gates that read aggregates (counts, sizes, sums) need a companion that reads identities whenever the input pipeline can inject entries. And an informative surface (the receipt's "1 unknown name", the Deck Lab ⚠) is not a guard: if the flow proceeds regardless, the corruption ships.

**A structural format rule beats a content heuristic, and the battery is the proof (7 Aug, v2.6.57):** "both section headers present ⇒ pre-header qty-lines are prose" is a rule about the FORMAT, verifiable against a format battery in minutes; "names longer than X are prose" is a guess about CONTENT, unverifiable without vtes.json on disk, and exactly the protective-cap anti-pattern that already bit at the 30-qty cap. When hardening a parser, prefer invariants of the format family over statistics of the payload — and run the battery BEFORE building, so the design is measured rather than argued. And the fixture is not the finish line: run the REAL trigger file through the shipped build — the real file's 28 preamble skips buried the ghost line under the receipt's 12-line sample cap, a UX gap no compact fixture could show (preamble lines now list first). Bonus fact worth keeping: because decks are stored as TEXT and re-parsed by every consumer, a parser fix retro-heals every saved deck for free.

**An affordance reachable only THROUGH a bug is a hard dependency on that bug (7 Aug, v2.6.56):** the roomBar's 📋 invite sits under the modal backdrop (z 20000) — the only way to reach the invite link while the lobby was up was to accidentally dismiss the lobby, i.e. exactly the bug being removed. Making the lobby dismiss-proof WITHOUT first moving an invite button into the lobby would have severed the whole invitation flow. The rule: before removing a "misbehaviour", inventory what users actually REACH via it — walk the affordances that are only accessible in the state the bug creates, and move them in first.

**Sibling drift is cured structurally by ONE pure decision function, not by grep (7 Aug, v2.6.56):** Esc got the lobby-aware rungs in v2.5.73; the backdrop click — the same semantic gesture — never did, and the drift lived for 13 versions across two protocol families. The grep lesson ("look for the sibling that already got the fix") DETECTS drift; the extraction (`dismissRoute`, every input an argument) makes it IMPOSSIBLE and suite-testable besides. When two call sites must reach the same decision: extract the decision, let the sites merely execute the verdict.

**A field-picking whitelist must be walked once per payload KIND that feeds it (7 Aug, srv-2.6.27, caught by the FIRST real report):** errRecord picked `ver` from the top level only; crash pings carry it there, but report payloads carry it inside `summary` — so the digest's version histogram answered '?' the moment Johan's first real report arrived. The fix is a one-line fallback mirroring `ua`'s handling. When an intake accepts several record kinds, check every picked field against the shape each kind ACTUALLY sends — the first live user will find the kind you skipped. Bonus fact worth keeping: the telemetry loop's first real use found a bug in the loop itself — which is the system working.

*The seven entries below are the 5–7 Aug 2026 round (v2.6.55 / srv-2.6.25–26 — B-53 import guards, B-54 telemetry, maintenance mode).*

**`log()`'s second argument is `localOnly`, NOT `privateLine`** — the signature is `log(msg, localOnly, privateLine, opts)`. The chat handler calls `log(m, true)`, which means chat DOES reach `curLines` and the autosave archive; only the third argument keeps a line out. The telemetry design's §5 claimed chat was excluded "by construction" — wrong, caught during implementation, fixed with the explicit `{noRing:true}` opt. Lesson: **verify a function's parameter ORDER at the call site before reasoning about any flag's effect** — a plausible- looking `true` in position 2 tells you nothing until you've read the signature.

**Diagnostic tools MUST isolate persistence and ports.** The first `diag-deck-lifecycle.js` run let a stale room snapshot from an earlier spawn poison the next scenario because the `--data-dir` was shared. Every spawning test/diag now uses `fs.mkdtempSync` + a random port (`test-error-endpoint.js` is the template).

**try/catch is dynamic, not lexical.** A callback registered INSIDE a guarded block runs unguarded when it later fires — the Resume click handler sat lexically inside the boot try but crashed naked on a corrupt autosave. Audit callbacks separately from their registration site.

**The caught-but-reported pattern:** contain the exception locally (honest toast, no wedge) AND call `onClientError` manually so the telemetry still gets the stack. Containment and observability are not a trade-off.

**A protective cap can fight the rules it protects.** The 30-per-line qty cap predated the legality gate; together they refused a legal deck with numbers the player never typed. When adding a gate, re-audit every earlier softening mechanism in the same pipeline — caps, truncations, coercions — because the gate now REPORTS what they silently changed.

**A new gate invalidates fixtures that exploited its absence.** The tournLock legality gate broke the mid-match-swap test — its 1/1 setup deck had always been illegal, just never checked. Fix the fixture, never soften the gate; and read the failure as confirmation the gate bites.

**The format-battery technique:** extract the REAL parser verbatim (brace-matched grab), run it against faithful samples of every wild format × environment variant (DB present/absent), and read the counts table. One run killed two theories (DB-dependence, era filter), acquitted four formats, convicted the qty-after format of loud (not silent) failure, and discovered two new silent-corruption classes. Empirical tables beat speculation at ~40 lines of harness.

**A placeholder is documentation, and it is read in exactly ONE context (28 July, v2.6.53→54):**
changing `#mpAddr`'s placeholder to `elysium.cards` looked like the safest of four text edits. But a
placeholder only shows when the field is EMPTY, which on the public instance never happens — it is
prefilled from `location.host`. The only readers are file:// and locally-served clients, and for
them `cleanAddr()` turns a bare host into `ws://host:8123`, a port no TLS front exposes. **Before
writing an example value, work out who actually sees it — and run that exact string through the
code that consumes it.** The corrected placeholder carries the scheme.

**A flag that is persisted but never read is a bug with a delay fuse (28 July):** `mpStore` had been
saving `sec` alongside the address since the tunnel work, and `openMP` never read it back — while
`cleanAddr` strips the `https://` prefix before storing. So a downloaded client that played on a
tunnel yesterday was prefilled with a bare host today and could not reconnect to the server it had
just been on. **When a stored field has no reader, that is not dead weight but a promise nobody
keeps:** grep every persisted key for its read site, and if there is none, either wire it up or
stop writing it.

**A tutorial is documentation, and documentation drifts silently (28 July):** nothing in the gate
chain had ever read the tutorial, so a step could point at a deleted id (`#btnPlay`) and a chapter
could describe a deployment model the project had left months earlier, both without a single test
going red. The cure is cheap and general: a static sweep asserting every `$('#id')` step target
exists in the DOM (83 ids, 12 chapters, one regex), plus behavioural assertions on any FIXTURE the
tutorial builds. **If a feature ships user-facing prose, ask what test reads that prose.**

**A demo fixture that feeds the real renderer can still lie about ROLE (28 July):** `tutDemoLobby()`
was honest about layout — it fed `renderLobby` and therefore could never drift from the real lobby
— but it seated the viewer as HOST, so the Join chapter showed guests a lobby with moderation
buttons and a Start game button while the text told them the host would start. **Feeding the real
renderer proves the pixels, not the perspective.** The fix is a role parameter, and the second
fixture is worth a test of its own so it cannot quietly disappear.

**Ship a public instance, audit the copy that describes the old one (28 July):** `elysium.cards`
had been live for days and was named nowhere in the client's user-facing text — not in the
tutorial, not in the connect dialog, not in START-HERE or the Host Guide, only in `og:url`. Nothing
broke, which is exactly why nobody noticed. **A deployment change is a documentation change with a
long tail: grep the user-facing strings for the OLD model (here `start-elysium`, `8123`,
`trycloudflare`) and count the hits — that number is the size of the drift.**

**Prefer one behaviour over a conditional one when the split can be a chapter (28 July):** the first
plan branched the Host chapter on `location.protocol==='https:'` to hide the self-host steps. Giving
self-hosting its own picker-selectable chapter removed the branch entirely and left a single step
explaining both worlds in two sentences. **A structural split the user can see beats a runtime
condition the user cannot** — and it halves what the gate has to cover.

**"Session-only" is a claim about the WHOLE object, not the field you touched (28 July):** the hotseat
set `helper[k]=true` in memory and the comment said the stored blob was untouched. It was — until the
next `afterHelperToggle()`, because `saveHelper()` serialises the ENTIRE `helper` object. Same shape
for `conv.tournament`, whose `saveConv()` is called from 42 sites. **Before writing "session-only",
find the save function and check what it writes: if it serialises the whole object, any in-memory
mutation is persisted by the next unrelated save.** The fix shape is a separate flag the reader
consults, never a write into the persisted structure — and it renders better too, since a UI painted
from the reader shows the truth for free.

**Retract a caution as loudly as you raised it (28 July):** a shared-harness change was flagged as a
risk to the bot track on the strength of the file's NAME and its own doc comment ("the single
canonical helper... test files require() this"). Four greps showed the bot suite never requires it at
all. Re-running the 629-assert suite was still right — verify, don't assume — but the warning itself
was manufactured from a label. **A caution is a claim and carries the same burden of proof as a fix.**

**Give a spawning test suite its own command (28 July):** `test-bot-logic.js` spawns a real server and
connects real WebSocket bots. Run at the end of a chained gate command it aborted at 13/1 (the
non-deterministic abort BOT_VERSION documents); run alone, three times, it was 629/0 every time.

**Dead code hides a WRONG default, not a missing one (28 July, the Helpers policy):** the client
carried a fallback that pushed `tournament:true` for new rooms with a confident comment saying so.
It could never fire — the server stamps `helperPolicy` onto every `joined`, so the guard
`if(!net.helperPolicy)` always failed — and the real live default was the opposite
(`allowLocal:true`, every helper on). Nobody noticed for the whole hosting track. **When a default
looks wrong in the field, check whether the code that sets it can actually RUN before believing the
comment next to it.** Read the receiving end: a server that always supplies a field turns every
client-side "if absent, seed it" branch into decoration.

**Look for the sibling that already got the fix (28 July, the Classic park fix):** `revealed()`
clamped online pile-drops to `zoneRect('ready')`, which in L4 is the top 44.5 % band. Both OFFLINE
park paths already carried the correct `l4on() ? whole-board : zoneRect('ready')` branch — the
online path simply never received it when the free board landed. Same shape as the recurring L4
dispatch-chain drift: **when one code path handles a view mode correctly, grep for its siblings
before assuming the mode is handled everywhere.** The offline/online split is as good a drift line
as the L0-L4 view split.

**Two thresholds, not one, when nudging things apart (28 July, the pile-park bounce):** "don't let
cards land on top of each other" and "where should the bounced card go" are separate numbers. One
number forces a bad trade: strict enough to prevent stacking means it also breaks the deliberate
tight packing of face-down rows. Splitting them — an overlap THRESHOLD of 0.55 (edge-to-edge sits
at 1.0 and is never touched) and a landing STEP of 1.02 (lands beside, not at 45 % overlap) — gives
both. **Ask what the user is doing on purpose before writing a rule that prevents it:** here the
deliberate act was attaching (a drag onto a card is `attach()`), which is why the bounce is scoped
to pile-park paths only.

**In Classic the felt is genuinely SHARED (28 July):** `renderL4OppCards` draws every other seat's
ready/uncontrolled/torpor cards into the same canonical space via `pubXform`. Any geometry that
reasons about "what is already on the table" must read `net.boards[seat].pub.cards` too, not just
`state.zones` — otherwise it is only half-aware of the board it is standing on.

**A red test is a hypothesis about the CODE that must be checked against the TEST first (28 July):**
two of three failures in this round were the fixture, not the change. (a) The DOM stub's
`classList.contains()` returns false unconditionally, so `l4on()` was OFF and the felt scale was 2
rather than the assumed 1 — measured by printing the boxes instead of re-reading the function.
(b) `move()` canonicalises `opts.x/y` for `ready` but stores them RAW for uncontrolled/torpor
(already canonical there), so a display-space assertion against canonical input missed a card that
was present all along. **Print the actual value before editing the implementation.**

**Renaming a DOM id is a sibling-audit job (28 July):** `#offTournament` became `#offHelpers` and
the element type changed from checkbox to select. Four TUTORIAL sites referenced the old id, two of
them calling `.checked=false` — which on a `<select>` fails silently rather than loudly. A
post-edit `grep` for the retired id is now part of the recipe.

**Compaction erases outputs (24 July, the arena-v1.1.5 loss):** delivered files do NOT
survive a context compaction — after one, the working dir is re-seeded from
/mnt/project alone, and any newer version that lived only in a delivered batch is GONE
until Johan re-syncs it. The session-start ritual's "use the newest version" check must
therefore compare the PROJECT snapshot against the versions the JOURNAL claims were
delivered — a mismatch means re-sync first, build second. (Found live: the journal said
arena v1.1.5; both workdir and outputs held only v1.0.0.)

**The bot-harness recipe (25 July, the live-diag chain)** — a 56 kB procedure, moved verbatim to `elysium-learnings-archive-2026-09-09.md` (it is a recipe; SKILLS-arena.md is its natural home).

**New working principle (14 July 2026): after a tool/environment outage, VERIFY what actually landed on disk before continuing — don't assume the last successful-looking edits were saved.** A genuine environment outage interrupted the Ashur Tablets table-wide watch mid-implementation. When tools recovered, the working directory and its files were still present, which could easily have been read as "nothing was lost" — but a `grep` for the specific new method names (`_checkAshurTableWide`, `_ashurResolve`) came back empty, and the CARD_HANDLERS entry was still the OLD, pre-refactor version. The code (and its 7 new tests) had to be rebuilt from the already-worked-out design, not assumed intact. Lesson: "the directory survived" and "my edits survived" are different claims — after any interruption, `grep`/`view` the SPECIFIC things you believe you just wrote and confirm they're actually there before trusting the gate gate's pass count or moving forward, rather than inferring file state from file timestamps or directory listings alone.

**New testing principle (14 July 2026): a live-integration test with TWO real bot instances at one table can be confounded by completely ORDINARY game mechanics between them, not just the specific feature under test.** A new 2-bot test for Ashur Tablets' collateral-loss path asserted that the bystander bot's pool stayed unchanged. It failed — not from an Ashur Tablets bug, but because the triggering bot's prey, in this seating, happened to BE the bystander bot: the triggering bot's completely ordinary minion-phase bleed took 1 pool from the bystander, entirely unrelated to Ashur Tablets. A debug script confirmed the exact mechanism (a normal successful-bleed pool loss) before the assertion was corrected to check for the ABSENCE of the specific trigger-only signals (a named log line, a `pileBulk` call) instead of the raw, confounded pool number. Lesson: the same "prefer the most direct, least-perturbable signal" principle already logged for `cryptN`-vs-`unc` applies with extra force once a test has TWO autonomous agents sharing a table — every OTHER thing either bot might ordinarily do (bleed, hunt, vote) is a potential confound on any shared resource (pool, blood) that isn't the specific mechanism being tested.

**New bug class (bot v1.4.3, caught by reasoning, not by testing): a "check the precondition" design for detecting another party's event can be defeated by that party's own handler resolving the precondition before anyone else looks.** The first design for cross-seat Ashur Tablets detection was "does any seat currently show ≥3 copies in `ready`". This is wrong: the triggering seat's OWN handler burns its 3 copies in the same tick it crosses the threshold, so the ≥3-in-ready state exists for a single internal step and is gone by the time it's a DIFFERENT seat's turn to observe it — a classic race between "the condition that causes an event" and "the event's own cleanup", where the cleanup reliably wins before any other observer's turn. Caught by re-deriving the turn sequence on paper before writing the live test, not by running anything. The fix was to track a PERSISTENT, one-way consequence of the event (a rising 'burned' count) instead of the TRANSIENT precondition — the same shape of fix as the `cryptN`-vs-`unc` lesson, but found at design time instead of via a failing test. Lesson: when one agent needs to detect that ANOTHER agent's event already happened, ask whether the signal being checked is the event's CAUSE (transient, likely already resolved) or its EFFECT (often more durable) — prefer the latter.

**New testing principle (14 July 2026): a test's own EXPECTED value can be wrong from a misremembered card fact just as easily as the code under test can be — verify the number, don't just trust recall, even for something as simple as a play cost.** A live-integration test for Ashur Tablets' new threshold handler asserted `pool === poolBefore - 2 + 3`, assuming the card costs 2 pool to play (unconsciously carried over from The Parthenon, curated the same session). It failed. A debug script instrumented to log `pool`/`edge` at every phase boundary showed the real trace: pool never dropped at all before the +3 threshold gain landed — because Ashur Tablets is entirely FREE to play (confirmed against the compiled cardfx entry: no `cost` field whatsoever). The handler code was correct throughout; only the test's own arithmetic was wrong. Lesson: when a live-integration assertion encodes a specific numeric expectation derived from a card's cost/amount/etc., re-check that number against the actual compiled data (or the source card_text) at the moment of writing the assertion — the same discipline already applied to card MECHANICS (read the rules text, don't assume) applies equally to the SPECIFIC NUMBERS a test bakes in, and misremembering one card's cost for a similar-seeming other card is an easy, otherwise-silent way to fail a test for the wrong reason.

**New testing principle (14 July 2026): when asserting on bot state after a REAL turn (not an isolated function call), prefer a stable/monotonic signal over a transient intermediate one, because unrelated pre-existing bot logic can consume the transient state later in the SAME turn.** A live-integration test for Effective Management's new `drawCrypt`-based handler asserted on `bot.unc` (the uncontrolled-vampire array) reaching length 1. It failed — not because the handler was broken (a debug run with full logging showed `cryptN` correctly decrementing 8→7, proving the real wire round-trip completed), but because the SAME turn's own, completely unrelated Influence-phase logic (this test's deck had 4 cheap uncontrolled vampires already and plenty of pool) swept an uncontrolled vampire into `ready` before the test's poll loop observed `unc`, draining the very state being asserted on. The fix was to assert on `cryptN` instead — a counter that only ever moves in one place (the `drew` message handler) and, once changed, stays changed, unlike an array that a dozen OTHER pieces of turn logic are entitled to mutate afterward. Lesson: in a system with multiple independent behaviors sharing one mutable board/array, a live test should identify the MOST DIRECT, hardest-to-accidentally-perturb signal for the thing it's actually trying to prove (here: "did the round-trip happen" — a counter delta — not "what does the array look like right now" — a snapshot any number of later steps could have already changed).

**New working principle (14 July 2026): "infrastructure no shipped card uses yet" is exactly the code most likely to have documentation drift, because nothing has ever exercised the gap between the prose and the implementation.** `actGrant` was documented in `elysium-cardfx-design.md` as per-mode from the day it was written, but `_recomputePhaseActs()` — the only code that ever read it — had ALWAYS read it entry-level (`h.e.actGrant`, never `h.e.modes[i].actGrant`), confirmed by the existing (passing) test fixture that constructs it that way. Nobody had ever noticed, because until this session no curated entry used the field at all — a doc claim with zero real consumers can be wrong indefinitely without any test ever failing. Curating The Parthenon at the documented-but-wrong nesting level would have compiled cleanly, passed JSON validation, and simply done NOTHING at runtime (the reader would never find it) — a silent failure, not a loud one. Lesson: before writing curated data for a field whose doc comment includes phrasing like "no shipped card uses this yet" or "pure infrastructure", grep the actual READER's code (not just its doc comment) for the exact property path it dereferences, and check any existing test fixture for that reader — trust the tested code over the aspirational prose, and fix the prose to match once confirmed, not the reverse.

**New bug class (cardfx v1.4.0): a boolean gate written for ONE flag silently drops every record whose only signal is a DIFFERENT, newer flag.** `libModes()`'s grouping step read `if(!Object.keys(d.fx).length) return` — correct the day only `fx` existed, but when `lock` was added as a sibling per-segment flag (same shape as the existing `dir`), a lock-only segment with zero recognized `fx` keys (The Parthenon: "lock this card to get +1 master phase action" — no fx pattern exists for phase-action grants) still hit the OLD gate and vanished before ever reaching output — the very fact the new tag existed to capture. The bug was invisible by inspection (the regex itself worked fine in isolation) and only surfaced by running the real compiler against the real card and looking at the actual output, not by reading the diff. Lesson: when adding a new per-mode/per-entry flag alongside an existing one, grep every place that asks "is there anything here worth keeping" (a length check, an `if(!x.length)`, a truthy guard) and confirm it was widened to OR-in the new flag — the old gate doesn't error, it just quietly returns nothing.

**New bug class (cardfx v1.4.0): a keyword regex without a leading word-boundary matches its own negating prefix as a substring.** `/lock this \w+/i` doesn't just match "lock this X" — it matches the tail end of "**un**lock this X" and "**b**lock this X" too, since regex has no concept of "the whole word starts here" without an explicit `\b`. A first real run produced 270 hits against an expected ~145 (verified independently via a from-scratch Python pass over the same file); the 125-card gap was entirely cards using "Unlock this minion" or "cannot block this action" — the OPPOSITE or an unrelated concept, not a near-miss. `\block this \w+` (leading boundary) recovered the expected count exactly, with zero cards lost. Lesson: any "verb this/that NOUN" keyword scan needs a leading `\b` as a matter of course, not just when a collision happens to be noticed — English has enough same-root prefixed verbs (lock/unlock/block, but also e.g. "un-tap"/"re-tap" patterns in other card games) that this class of bug is the rule, not the exception, whenever the base verb is short.

**New pattern (cardfx v1.4.0): inheriting a flag across an "As above" reference needs a real three-state (true/false/undefined), not a boolean — a segment's own explicit NEGATION must actively block inheritance, not just fail to assert.** Deflection's `[DOM]` mode reads "As above, but do not lock this vampire" — its own text negates exactly the property `[dom]`'s mode set. Treating "no positive match" and "an explicit negation" as the same `undefined` state would let the inheritance step (`if(lock === undefined) lock = src.lock`) silently pull the SUPERIOR mode's lock back from the inferior one, reproducing precisely the fact the negation exists to override (confirmed by testing: this is exactly what happened before the fix). Setting the negated case to `false` (not `undefined`) makes the inheritance guard's existing `=== undefined` check correctly refuse to override it. Devil-Channel: Throat is the mirror-image proof this generalizes correctly: inferior has NO lock, superior's own "As above, but lock that blocking minion" ADDS one — same three-state mechanism, opposite direction, both come out right. Lesson: any time a card-text sweep supports "As above" style inheritance for a NEW boolean/flag (not just numeric fx), check whether the source vocabulary includes a negating phrasing ("do not", "without", "unlike above") before assuming two states (present/absent) are enough — a real negation needs its own explicit state that inheritance treats differently from silence.

**New reference fact (cardfx v1.4.0, from Johan's own opening framing, confirmed against real data): some card properties are signaled by TYPE, not by PROSE, and a text-only sweep will systematically miss an entire category rather than a scattered few cards.** Equipment/Ally/Retainer/Event stay in play by RULE — the rulebook says so once, not on every individual card — so scanning `card_text` for "put this card in play" caught only 18/164 Equipment, 0/119 Allies, 0/54 Retainers, and 1/40 Events; the other ~350 cards simply never restate a fact their TYPE already guarantees. This was invisible in spot-checks of individual cards (each one looks "correctly" untagged in isolation, since nothing in ITS text was missed) and only surfaced from a type-by-type breakdown of the aggregate results — a reminder that a sweep's own summary statistics, sliced a different way (by type, by count, by expected-vs-actual), can surface a systematic gap that no amount of checking individual hits would reveal. Lesson: before trusting a prose-pattern sweep's coverage, ask whether the property being tagged might ALSO be a consequence of some other structured field (card type, in this case) that makes the prose redundant on most affected cards — and verify the CANDIDATE exception list (Power/Conviction were considered here and correctly rejected after reading actual samples, not assumed by category-adjacency to Equipment).

**New bug class (bot v0.5.2): a test that relies on `DEFAULT_DECK` implicitly (no explicit `deck:` option) is coupled to whatever the shipped default happens to be RIGHT NOW, and silently breaks the day that changes.** Sections 1-9 of `test-bot-logic.js` (the foundational connection/turn/bleed/combat/discard flow) never passed their own `deck:`, so they rode `DEFAULT_DECK` — including a discard-phase assertion that specifically needed a crypt with no Obfuscate access, true of the OLD sample deck but not of the new real playbook that replaced it (whose library has no Obfuscate-gated cards at all, so the assertion only passed when a Dominate-holder happened to not be ready — genuinely flaky, not imagined). Every OTHER test in the suite already passes its own explicit `deck:` for exactly this reason; this was the one foundational exception, presumably because it predates the convention. Fix: pin it to an explicit deck identical to what `DEFAULT_DECK` used to be. Lesson: ANY test whose assertions depend on specific card/discipline/capacity facts should pass its own explicit deck, full stop — never assume "whatever ships as default" is a stable test fixture, especially on a project where the default deck is expected to keep changing (the "four archetypes" backlog item guarantees more churn here).

**New working principle (14 July 2026): a domain expert's correction outranks a cited web search, even a careful one.** Search found "if you have the Edge, you may gain 1 pool" (accurate) and missed that this is a PASSIVE bonus that doesn't consume the Edge (Johan caught this mid-review). The citation wasn't wrong, it was just incomplete on the one detail that mattered most for a design decision already in flight (whether it conflicts with Leverage's Edge-burn cost). Lesson: treat a search-verified rule as a strong prior, not a closed question, especially when a person with direct domain knowledge is right there to check it against — and when corrected, verify the ACTUAL CODE before assuming a fix is needed (this time the code was already right; only the prose describing it was imprecise, and conflating the two would have caused a real regression by "fixing" working code).

**New reference fact (14 July 2026): a card's TYPE governs WHEN you may PLAY it; it does NOT govern when an already-in-play permanent's RECURRING ability fires — these are different questions, and two cards can share an identical type yet answer the second one differently.** Blood Doll and Vessel are both `t:["master"]` (type correctly says "play in the Master phase" for both) — but Blood Doll's own recurring transfer fires in the controller's Master phase while Vessel's fires a full phase later in Unlock. This is why `phase` had to become its own per-mode cardfx field (14 July) rather than being inferred from `t` — worth remembering before assuming any "type already tells you everything" shortcut for a new card mechanic.

**New architectural pattern (bot v0.5.1): a generalized phase-action economy (`phaseActs`/`phaseBonus`/`phaseUsed` → `_phaseAvail`), deliberately verified against and mirroring the CLIENT's own `state.phaseActs`/`phaseUsed`/`masterBonus` system (read `adjustPhaseAct`/`phaseActKey`/`resetPhaseAct` directly before building anything) rather than invented independently.** Permanent baseline (`phaseActs`, rebuilt each own turn from in-play cards via a new curated `actGrant{persist:'inplay'}`) and temporary this-turn bonus (`phaseBonus`, from `actGrant{persist:'turn'}` OR the Trifle keyword's own fixed +1/turn cap) are SEPARATE pools that both feed the same availability formula — this is what let Trifle (a universal rule) and a future bespoke card (Parthenon) contribute independently without one capping the other. Kept inline in the bot rather than extracted to a file the client could also import (Johan's call, 14 July): the arithmetic is small enough that duplication isn't a real maintenance cost yet — revisit only once the client grows its own cardfx-driven auto-Helpers.

**New reference fact (13 July 2026, prompted by Johan's question): L2/L3/L4 are NOT a responsive-breakpoint ladder — they're board-style + zoom-level view modes, and attached-card (`host`/`attached`) rendering is ALREADY mirrored across all of them.** `net.view` is `null`/a seat number (visiting)/`'ov'` (L3, Helicopter overview — reachable only FROM L2)/`'l2'` (Structured's Normal home view)/`'l4'` (Classic's Free Board home view — `freeBoard()` returns `net.boardMode==='classic'`). The phase bar (`#phases`) is a SHARED element gated by the general `hx('on')` helper toggle (`#phases.helperoff .phase:not(.pass){display:none}`), not board style — a Classic table with tournament off shows the same five phase buttons a Structured table does; only the DEFAULT differs (`syncOffTournament()`: Classic defaults tournament ON, Structured OFF), and a bot gating on observed `caps.tally` naturally follows the table's ACTUAL state either way, never the default. Card attachment specifically: `buildMat()` (shared by L2's neighbour columns, L3's mats, and the visit view) and `renderL4OppCards()` (L4's own parallel implementation, its own comment explicitly says "exactly like L4" when documenting buildMat, confirming the two were deliberately kept in sync) BOTH read `cards.filter(c=>c.zone==='ready'&&!c.host)` then `c.attached||[]` to offset child cards near their parent — identical shape, verified by reading both, not assumed from one. The established "L4 dispatch chain drift" bug class (`net.view` dispatch chains missing an `'l4'` branch) is real and worth checking for any NEW WIRE VERB, but does not apply to adding new FIELDS to an already-fully-wired existing verb (here: `host`/`attached` on the existing `board`/pub `cards` array) — worth distinguishing "new verb, needs new dispatch wiring" from "new field on an existing verb, rides the existing wiring" before assuming a gap exists.

**New bug class (bot v0.5.0): an early-exit (`continue`/`return`) added to ONE branch of a loop can skip shared cleanup code the OTHER branches still rely on.** The minion loop's bleed branch ends by draining `_drawOwed` (cards owed a replacement); adding a NEW branch (Hunt) that `continue`s past that point left a master-phase draw silently un-flushed whenever the acting vampire hunted instead of bleeding that turn — not wrong forever, just deferred indefinitely if no LATER vampire's bleed branch happened to reach the drain first. Caught by a live integration test, not by inspection, which is itself the lesson: a bug that only manifests as "state carries over silently, doesn't crash" won't show up in an offline unit that checks one function in isolation — it needs something that actually walks the whole turn. Fix pattern: extract the shared cleanup into its own method (`_flushDraws()`) and call it from EVERY branch that can leave the debt behind, not just the one that happened to be there first. Same family as "L4 dispatch chain drift" and "Vy-läges-syskondrift" — a new branch added to existing multi-path code needs the same audit: what does every OTHER branch already do before/after this point that the new one might be silently skipping?

**New working principle (bot v0.5.0): when asked to make the bot mimic a human-facing "helper" or convenience feature, check whether the feature ALSO encodes a real mechanical benefit, not just presentation.** Asked to make the bot use the phase-bar buttons the way a human does, the buttons themselves turned out to be cosmetic (just a `log()` line) — but the SAME investigation into what the Unlock button's helper actually does turned up that it also offers +1 pool for holding the Edge, which the bot had never once claimed despite tracking Edge possession correctly since M2. The client-side `hx('...')`-gated helpers are a mix of pure UX narration and actual optional rules mechanics a human has to remember to use — don't assume "it's just a helper" means "it's just cosmetic" without checking the helper's own code for a state mutation (a `bumpPool`, a zone move) alongside the `log()`/`uiConfirm()` call.

**New technical fact (bot v0.5.0): `cardfx-compile.js`'s curated overlay (`cardfx-curated.json` → `elysium-cardfx.json`) is a whole-entry `Object.assign` passthrough with NO field whitelist.** Adding a brand-new key to a curated entry (here: a `phase` field on a mode) needs zero compiler changes to survive a real recompile — verified by reading `compile()`'s `overlay()` function directly rather than assuming, then confirmed for real once `vtes.json` became available same-day (a hand-mirrored hand-edit of the compiled JSON, made while `vtes.json` was still missing, matched a genuine recompile byte-for-byte in content — different whitespace only). Separately: this environment can lack `vtes.json` (the real card database `cardfx-compile.js`/`test-cardfx.js` need) — a curated-only change then has to be hand-mirrored into the shipped `elysium-cardfx.json` and `test-cardfx.js` cannot be run; flag this honestly rather than skip the gate silently, and re-run the real compiler + gate the moment the database is available.

**New bug class (bot v0.4.5): a zone's current POPULATION COUNT is not the same as its next FREE SLOT.** Any pure idx→{x,y} placement formula (the bot's `slot(zone,idx)`) has no memory of who's already there. Deriving `idx` from "how many cards currently occupy this zone" is only correct while the zone stays contiguous 0..N-1 — true only until a card LEAVES that zone out of turn (a combat torpor, a manual ctrl zone toggle) and frees a MIDDLE slot while everyone else keeps their original index; the next arrival then recomputes the same (now smaller) count into an index some OTHER card still occupies. This is not a "count harder" problem — it needs an actual occupancy check: `_openSlot(zone, exclude)` scans `slot(zone,0)`, `slot(zone,1)`, … and returns the first one no OTHER card in that zone already holds. The same defect recurred FOUR times in one file once found (the influence raise, combat's torpor placement — hardcoded to slot 0, so every KO'd vampire stacked on the first one — the ctrl torpor/untorpor toggle, which didn't reposition at all, and `_addUnc`'s own uncontrolled placement) — same audit instinct as "L4 dispatch chain drift" and "Vy-läges-syskondrift": once one instance of a bug class turns up, grep every OTHER place the same shape (`.filter(...).length` used as a fresh index, or a hardcoded slot index) could recur, in the same file, before considering the fix done.

**New pattern (bot v0.4.5): pace as a GATE, not a blind sleep.** A "pacing" delay implemented as `sleep(paceMs)` inserted at specific call sites only proves what those specific sites do — every OTHER phase transition or reaction step the same sweep didn't touch stays unpaced, and nothing single-call-site-shaped catches that. `_pace()` instead tracks `this._lastActAt` and waits only the REMAINING time since the last resolved action: cheap to call liberally before every visible bot command (a played card, a bleed, a block, an influence raise) without reasoning about whether enough real time already passed elsewhere (a slow human `_askBlock` reply, a network round trip) — it degrades to a no-op automatically when it has. Any function this needed to reach into (here: `_commitBlock`, `_resolveCombatRound`) had to become `async`; call sites already inside another `async` function (`_playTurn`) got a direct `await`, call sites in synchronous dispatch code (`_onLog`, a `setTimeout` callback) got the fire-and-forget `.catch(e => this.o.log(...))` shape `_playTurn().catch(...)` already established — never a bare unguarded call on a function that can now reject.

**Reinforced learning (v2.6.36):** the id-selector-beats-`[hidden]` footgun struck again, this time on `#avrLive` — the fourth known instance after `#avrDuel`/`#edge`/`#helpOverlay`. Whenever a new element gets its own `#id{display:...}` rule AND is toggled via the `.hidden` property/attribute from JS, add the matching `#id[hidden]{display:none}` rule in the SAME edit — the JS-side `el.hidden=true` will silently do nothing otherwise, and the failure mode (a stuck, non-interactive-looking panel) is easy to misdiagnose as a logic bug rather than a CSS specificity one. Also reconfirmed the TDZ discipline (`elysium-learnings.md`'s existing rule): a `const` used inside a function that is itself CALLED at module-load time (here, `avrRender()` via `applyHelper()`) must be declared BEFORE that call site, not just before the function's own definition — moving `AVR_DEFS`/`AVR_HKEYS`/`AVR_PHASES` next to the early `avr` declaration (v2.6.20's precedent) was required once `avrRender()` started actually dereferencing them on the load-time call (previously masked because `avr.mode` was always falsy at that point, so the ternary never touched `AVR_DEFS`).
>
> **Protocol for these two docs:** at the start of work on a game project, read the latest project-context and learnings docs *first* - before digging into the code or the rest of the files. After each implementation, update them where needed - a version bump, a new learning or pitfall, a changed convention.

Things worth remembering when working on Elysium: technical facts to respect, traps to avoid, and how Johan likes to collaborate. Pair with **elysium-project-context.md** (the orientation/reference). The collaboration notes apply across Johan's projects, not only Elysium.


## Soak-tool learnings: A SOAK THAT CAN FAIL (21 Sep 2026)
- **A detector built on the mechanism it checks fails SILENT — give it a second, independent clock.** The soak noticed a parked seat through `hotAwaitPass`. Break `hotAwaitPass` and the soak does not report a fault, it hangs with it. The watchdog stamps its own last-heard time and must not read `rec.lastAt`. General form: when a test harness reuses the production timeout, ask what happens to the harness when that timeout is the bug.
- **Ship the negative control WITH the tool, and put it in the gate.** 'N tables, 0 stuck' is only evidence if the tool has been seen to say 'stuck'. `--control` plus a mutant client took twenty minutes and converted every future clean run from hope into a measurement.
- **Three verdicts, not two.** fired / only the watchdog fired (client fault) / nothing fired (tool fault). The first draft printed 'this tool cannot detect a parked table' for the mutant — while it was detecting one. A wrong diagnosis in a failure message sends the next session to the wrong file.
- **`cmd | tail; echo $?` reports tail.** Two of my 'exit=0' lines were the pipe's. Redirect to a file, then read `$?`.
- **Promote a one-off the moment it decides something.** The `/tmp` script had already justified removing a guard. A script that carries a decision and then evaporates leaves the decision unrepeatable; it would have been the right instrument in round 3.
- **Let the tool print its own blind spots.** 'nobody was ousted — the oust path was NOT exercised' is in the summary line, so the number cannot be quoted without its limit.

## v2.6.128 learning: THE CLOSE THAT CLOSED SOMETHING ELSE (22 Sep 2026)
- **`$()` binds to the FIRST match -- grep for an id before you mint it, and let the suite forbid duplicates (22 Sep, v2.6.128).** The Help modal's Close was `#helpClose`; a `#helpClose` already existed, the shortcut overlay's ✕ inside `#tableArea`, 800 lines earlier. Nothing threw: the listener landed on a hidden button on the felt and the modal's Close was inert -- Johan's first click found it. I had checked my page-anchor ids for collisions (`about`, `setup`, …) and not the four ids of the modal itself, the ones actually queried by `$()`. Two fixes: the family name `helpDoc*` for everything the Help feature owns, and a suite test that every `id=` in the static markup is unique (destructive: red on v2.6.127). A duplicate id is a silent mis-wiring, never an error -- only a census catches it.

## v2.6.127 learnings: HELP INSIDE THE CLIENT (22 Sep 2026)
- **A document embedded in an app inherits the app's stylesheet — enumerate the leaks before styling (22 Sep, v2.6.127).** The client's `main{display:flex}`, `header{…}`, `.modal h3{uppercase Cinzel}` and `.modal .note` all reached the embedded page; each would have shown up as "the help page looks slightly wrong" in the browser with no test to name it. Grepping the client's bare element selectors and class names against the page's markup BEFORE writing the scoped block turned them into four explicit re-statements and one assertion (every rule in `#helpCss` scoped). Do the leak census first; a scoped stylesheet only protects the host, not the guest.
- **Never spell the bare `<script>`/`</script>` tag inside the client's own script — not even in a string (22 Sep, v2.6.127).** The HTML parser ends the script at the first `</script` regardless of JS context, the harness regex and `split_client.py` key on the one bare opening tag, and both failures are silent until B1 or the suite. `'<scr'+'ipt>'` costs nothing; the test pins that the builder's source contains neither literal. The v2.6.64 legacyGuard comment already carried the same rule for prose — it holds for code too.
- **Another project's prose is not our code: exclude it from code pins, do not edit it (22 Sep, v2.6.127).** The v2.6.122 "no grinder/shark outside comments" pin tripped on "a grinder keeps its design home quota" in START-HERE-BOTS.html — the bot project's archetype vocabulary, embedded verbatim. The wrong fixes were obvious and both bad: edit their text (ownership rule), or drop the pin (it guards real persona keys). The right one: the pin excludes the `<template id="helpDoc…">` blocks, because what it guards was never in there.
- **A copy of someone else's release needs a re-embed COMMAND and a drift TEST, or it will go stale by hand (22 Sep, v2.6.127).** The Host Guide generator in the project is v1.8 while the journal says v1.9 — a hand-synced copy drifting is the norm, not the exception. `embed-help.js` makes the embed one command and `--check` (also a suite test) makes drift a red line. The server page gets the same treatment against its own authoring source; the test REQUIRES that file beside the suite precisely so the source cannot quietly vanish from the project.
- **When a page's anchors live inside a modal, route them through the modal, never through `location.hash` (22 Sep, v2.6.127).** The client's URL is state (`?server=`, `?room=`, `?mode=`); a `href="#controls"` click would have added a hash, and `#hb-controls` would have stayed in the address bar after Close. Delegated click → `scrollIntoView` inside the scroll container (+ `scroll-padding-top` for the sticky nav, + opening the `<details>` ancestors, as the standalone script does) keeps the page's URL exactly as it was.

## v2.6.126 learnings: BOT-CARD CONTROLS AT A HOTSEAT (22 Sep 2026)
- **A guard that `return`s without a toast is a menu row that lies.** `hotCtrl`'s two early returns were each correct for what they protected (a human's own card, a readable blob) and together made every bot-card row a dead click for months — menu opens, nothing happens, no log line, nothing to grep in a crash dump. When a verb can legitimately be refused, make the refusal visible, or route the seat class it does not fit (bots) BEFORE the guards. And test the click's EFFECT, not that the row exists.
- **The v2.6.97 rule was stated too narrowly.** SKILLS said 'card-level verbs are different — the client is the author there'. That was only ever true for HUMAN seats; a bot owns its cards exactly as it owns its pool. Same predator (a bot republishes its own state), same medicine (send the verb, trust the push). When a rule carves out an exception, ask who owns the state in the exception — ownership, not verb level, decides the route.
- **A receiver without a sender is a feature that does not exist.** The bot has accepted `ctrl 'burn'` since v0.6.129; no client row ever sent it, online or offline. Their guide called the card menu 'online only' and Burn was not in it at all. Cross-project debts need a grep on BOTH sides: `t:'ctrl'` here found only `ctrlOnline`, and that was the whole finding.
- **`hotReRender` re-persists the ACTIVE human's own blob** (`net.hot.boards[mySeat()] = serializeGame()`). In a test, a human-seat fixture written straight into seat 1's blob is wiped by the very repaint the code under test triggers. Put the human-seat case on ANOTHER human's board (a 4th seat in `parityTable`) — which is also where it lives at the table.
- **The pub shape rules the fixture, offline too.** `renderStats` reads `pub.counts.library`; a hand-made pub without `counts` throws inside the optimistic repaint. Copy the pub shape from `buildPub`, not from memory.

## v2.6.125 learnings: THE LAST DIFFERENCE (21 Sep 2026)
- **Removing a workaround moves the load onto whatever the real fix reads — find that and pin it.** The bridge filter protected bots from each other's Hold on…; the bot's own fix reads `players[].bot`. The moment the filter goes, `rosterMsg()`'s `bot` field (added two releases ago as mere shape-parity) becomes the thing standing between the table and the old deadlock. Ask of every removed guard: what does its replacement depend on, and who owns that?
- **An implied floor is not a floor.** 'Needs bot ≥ v0.6.147' was true only for the menu keys that happened to fail readably. Once behaviour depends on the peer's version, compare the version — on every load, because a stale global survives a failed attempt.
- **A fixture with the wrong wire shape keeps a broken receiver green for months** (their `attachTo:'Ayelech'`). Both projects have now been bitten by the same thing from opposite sides. When a test feeds a handler, take the message from the SENDER's code (or a recorded one), never from what the receiver expects.
- **Verify the other project's fix through YOUR path.** Their unit test asserts the new match; ours drove a real bot's published card id back through `given` and watched the hook arm on 151 and not on 150. Where a dependency is missing (no cardfx database), stub the narrowest thing (`fxLookup`) and say so, rather than skip the check.
- **Two soaks with different blind spots beat one bigger soak.** Theirs: database on, games to last-standing, their imitation of our sweep. Ours: the real sweep, no database, nobody ousted. State each one's limit next to its number.
- **When another project imitates a piece of yours, that piece has a consumer — write it down.** Their tool copies the sweep's who-is-out rule. It is now a contract line in CLAUDE.md, not a private detail of `hotRunBotTurns`.

## v2.6.124 learnings: THE PRELOAD WAITS FOR INTENT (21 Sep 2026)
- **Review with a different QUESTION each pass, not the same one harder.** Pass one asked 'is the order right?', pass two 'is the server right?'. This one asked 'what does it cost to run, and what does a non-user of the feature pay?' and found a 700 kB download on every lobby in a change both earlier passes had read and approved. A review question is an instrument; rotate them: correctness, order, cost, the uninvolved user, the missing file.
- **Never start I/O from a render function.** Renders run as often as state changes; `renderLobby` runs per lobby push. Anything that fetches belongs on an event that expresses INTENT (a click, a focus, a toggle) or behind a once-flag — preferably both.
- **A retry-friendly loader plus a frequent caller is a request storm.** `hotLoadBotRes` forgetting a failed load is right for Start ('fix the host, press again'). Called from a hot path, the same kindness becomes a 404 per tick and a growing pile of dead `<script>` tags. When reusing a loader from a new call site, read its FAILURE policy, not only its success path.
- **A convenience must not tax people who do not use the feature.** The preload served a future deck that does not exist yet and billed every host for it today. 'The load always lands on somebody' (v2.6.76) is a standing design constraint here, not a one-off remark — check any new fetch against it.
- **Refresh the manifest when you touch its neighbours.** §E2 was updated two deliveries ago while §A still said v2.6.102 / srv-2.6.35 three lines above. A doc updated in one row advertises itself as current in all of them.

## srv-2.6.38 learnings: AN OUST PAYS THE LIVING AND MOVES THE TURN (21 Sep 2026)
- **A ring walk that skips the dead in one direction must skip them in the other.** `nextLiveSeat` has existed since the vacate work; its mirror was an inline `(i - 1 + n) % n` in two handlers. Whenever a helper encodes a table rule ('live seats only'), grep for the hand-written arithmetic that predates it.
- **The doc can promise what the code never did, and the lint will not notice.** The `bounty` row said 'advances the turn if needed' for months. test-protocol-doc diffs verb and field NAMES. A behavioural sentence in §8 is only as true as the dispatch test that exercises it — when editing a row, check there is one.
- **Fixing the server changes what a well-behaved client's old workaround looks like.** Bots pass by themselves after an own-turn oust (their fix for OUR gap). Once the server moves the turn, that courtesy becomes a refused verb. Found only by running real bots against the real server; decide whether the now-redundant message is an error or merely late (late → silent).
- **Skip `out`, not `vacant` — name the states a predicate covers.** `nextLiveSeat` skips both because a vacant seat cannot TAKE a turn; a predator does not need to act to be owed a VP. Reusing the 'live' word for both questions would have moved bounties off vacant seats, a behaviour change nobody asked for.
- **A server that persists beside itself poisons the next probe.** `DATA_DIR = __dirname`: `elysium-rooms.json` appeared in the workdir and the second run failed with 'That room name is taken' and seat 0. Clean both json files between live runs; check the delivery list never includes them.

## v2.6.123 learnings: THE ORDER WAS LUCK (21 Sep 2026)
- **A comment about message ORDER is a claim about the other side's scheduler — run it.** I wrote 'the roster goes out BEFORE the pool-0 board' having reasoned that the bot's publish is queued. It is queued AND drained in the same call while tokens last. `onEvent` on a real bot printed the true order in one run. Any 'X arrives before Y' across an in-process transport needs a live probe, because in-process 'async' is often synchronous.
- **A right answer produced by the other project's safety net is a bug with a green test.** The LIVE test asserted +6 exactly once and passed — through the bot's de-duplication, not our ordering. Assert the MECHANISM (the event order, `oust-inferred` absent), not only the outcome, whenever two independent paths can both produce it. (The 76-lesson from the bot project, arriving here.)
- **Fake-seat tests prove what we SEND; only a real peer proves what happens when it answers inside our call.** The host-oust test with recording stubs saw `bounty, roster` and was correct about that. The re-entrancy — a peer that publishes during `toBot()` — does not exist with a stub.
- **Before destroying a local object on the strength of a message, check the receiver's early returns.** `given` is fire-and-forget; the bot drops it when out / not started. Online the same hole exists in principle (the server checks only the socket). Read the receiver's guard clauses and mirror them at the sender when the send is irreversible.
- **A copied clamp carries its old verb's limit.** `slice(0,16)` came from the duel cid two cases above. When mirroring a whitelist, open the server's cleaner for EACH field (`cleanId` 32 + strip, `cleanCard`, the duel's 16) instead of pattern-matching the neighbour.

## v2.6.122 learnings: THE PARITY ROUND (21 Sep 2026)
- **An adapter that plays the server's role must OWN the server's state.** The bridge relayed messages and kept nothing, so everything the server does from memory — merge a partial tally, know who is out, find the live predator, tell everyone — had no home and was simply absent. The fix was not four relays; it was giving the bridge `tally/_out/_vp`. When mirroring a handler, list what it READS from the room before what it sends.
- **Write the mirrored code so the other project can lift it.** Their harness executes our `hotBridge` literal verbatim with no client behind it. A relay that reaches for `net.roster` works here and silently does nothing there — and their acceptance run is the one that certifies it. Self-contained core + `typeof`-guarded client hooks; verify by lifting it yourself in a bare `new Function`.
- **A timeout on a wait for an agent must ask, not act, when silence can be legitimate.** The obvious fix for an unbounded `await onPass` is a timer that moves on. A bot is silent for minutes while a human resolves a combat against it by hand, and a Hold has no timer by design; auto-advancing would hand the turn on mid-combat. Clock the agent's last MESSAGE (not the wall), stand still during a hold, and put a human decision at the end — which is what the online twin (`hostPass`) always was.
- **Pay a resource where it LIVES — the three-layer rule has a fourth layer now.** `awardBountyHot` wrote +6 into `net.hot.boards[pred]` for every predator: a placeholder for a bot (nobody reads it), STALE for the active human (overwritten at the next hand-off), correct only for a stored human. Bot seat → the verb; active seat → live `state`; stored seat → blob + pub. Any new cross-seat mutator needs all three branches.
- **Two senders of one fact: fix the ORDER on the path you control, lean on the receiver's de-duplication on the one you do not.** Bot v0.6.147 infers an oust from a published pool of 0 and collects. Human/host ousts: we push the roster synchronously, ahead of the debounced board, so the inference finds `out` already set. Bot self-oust: its board leaves before its `bounty`, so the inference wins and the bot's `_bountyFrom` set swallows our verb. Both orders were read in the bot's source AND asserted live (+6 exactly once) — reading alone would not have caught a double.
- **A destructive run against a FREEZE bug hangs — give it a timeout and count the hang as the proof.** The sweep test against v2.6.121 never returns; the first destructive run ate the 300 s tool limit and lost all output. `timeout 120 node … > file`, then run the remaining async tests from a copy of the suite with the hanging test cut out.
- **Select by key, not by index, the moment a list can grow from outside.** `botDeckIdx` was fine while the five decks were a literal; a menu extended by whatever the loaded bot registers makes an index mean different decks before and after the script loads.

## v2.6.121 learning: never let a style win by source order alone

A rule that overrides another at equal specificity is a dependency on line
numbers, and no reader of the CSS sees it. If an override must win, give it a
reason to: an id anchor, a data attribute, a longer chain — something the
cascade decides, not the file layout. A test that pins "A comes after B" is a
test of the fragility, not a fix for it.

## v2.6.120 learning: a corrected doc is not a corrected product — grep the HTML for the old claim

v2.6.114 corrected the record: quick phrases had no setting. The tooltip that
made the claim kept shipping for six releases, because the correction went to
the docs and nobody searched the source for the sentence. Rule: when a claim is
withdrawn, grep every user-facing string for it (tooltips, tutorial steps,
placeholders) in the same round. Second, smaller: when a visual gains a setting,
put the recipe on ONE class on ONE element and let a test assert what the
recipe does NOT touch (size clamps, sibling elements) — the negative space is
where "make the text crisper" quietly becomes "the medallion changed too".

## v2.6.119 learning: a global key binding must ask WHERE the focus is, not only WHETHER the target exists

Enter's gate checked that the chat line was on screen and nothing else. A focused
button also answers Enter, and a global handler that prevents first takes that
answer away from every keyboard user in the game. Rule for any key that has a
native meaning (Enter, Space, Tab, arrows): the `when()` gate reads
`document.activeElement` and yields to a control that owns the key. Corollary
for the suite: when a test counts side effects (`prevented`), re-derive the
count after every added case — the harness caught my miscount, which is the
whole point of running the new test on the new file before the destructive run.

## v2.6.118 learning: a "fixed" key is a hidden default, and a state left un-rotated makes a correct reader wrong

Three things from the feedback round. **(a) Check the keyboard before promising a
default key.** § was already the fixed view-cycle key, and its listed twin ` is a
dead key on Swedish keyboards — so for the players who asked, § was not "free",
it was the only way into the view cycle. A fixed key is a default nobody can
change; the honest move was to make BOTH bindings rebindable and let Johan pick
the defaults, not to silently steal one. **(b) A gate belongs before
preventDefault.** Moving Tab and Enter into the keymap would have eaten them
everywhere (solo, no chat line) if the dispatch had prevented first and asked
later; `when()` is checked before any side effect, so an inapplicable key is
invisible to the handler. **(c) Tab was correct and useless: `toggleActiveHome`
read `net.turnSeat` faithfully, and `pass()` never rotated it into the bot seat
during the sweep.** When a reader of shared state is "wrong", check whether the
WRITER ever produced the value the reader is waiting for — v2.6.67 made bot
turns count for the turn counter but not for the seat, and the two drifted apart
for a month with no test between them. The new sweep test reads `turnSeat`
INSIDE the stubbed bridge turn, where the truth is.

## v2.6.117 learning: a handler that changes state BEFORE delegating changes what the delegate can see

`closed` set `net.status='off'` before calling `mpLeave` -- correct for the socket
(no `leave` to a deleted room, no rejoin loop) and fatal for the felt, because
`mpLeave` asked `inRoom()` to decide whether the cards were an online game's.
The two facts sat in different functions, and the v2.6.105 test pinned the socket
ordering but never looked at the board afterwards. Rule: when a caller mutates
state to steer a delegate, audit every question the delegate asks of that state;
and decide "whose cards are these?" from a fact about the cards (`deckUp`), never
from a fact about the connection.


## v2.6.115 learning: closing a socket is a DISCONNECT, never a departure -- and it races any verb you sent on another socket

`netBotRemove` sent `kick` on the host's socket and closed the bot's in the same
breath. The server reads a bare close as `dropPlayer(conn,false)`: the seat stays
in the roster with `p.off` stamped, because that is the reconnect window a human
is entitled to -- and `kick` then REFUSES that very seat ("still reconnecting").
Two sockets, two orderings, and the losing one leaves a half-removed player.
The rule: a client that owns a peer's socket makes that peer LEAVE (`leave` =
`dropPlayer(conn,true)`, spliced out at once) and closes only after the roster
push confirms it. Never close first and verb afterwards.

## v2.6.115 learning: hiding something as a SIDE EFFECT of another rule breaks the day that rule becomes a choice

Your own chat line has two sources -- the sender-side paint and the server echo.
v2.6.50's `if(m.who !== net.you)` in the handler was written to hide your own
line, and silently also carried "an echo you already painted must not paint
again". v2.6.113 promoted that test to a three-way MODE, which kept the first
intention and dropped the second: "Show all" un-hid the echo and the bubble
doubled. When a hard-coded test is turned into a setting, enumerate every
invariant it was silently holding -- and give each one its own expression (here:
a `src` argument that is not a mode at all).


## Technical learnings (design facts to honour)

- **The serialization format is dual-purpose** - it is both the local autosave and (public-filtered) the multiplayer wire format, and it was designed that way on purpose. Keep new state forward-compatible; don't break the shape casually.
- **Hotseat and online are deliberately the same game, two transports.** Board model, serialization, public-board format, turn structure, victory points and oust rules are shared code. Diverge only where a transport forces it or a local-only shortcut is clearly better. Write a new table feature once against the shared model and it lights up in both.
- **Cards are positioned with a composite `transform`** (translate + rotate + scale on a shared parent). So you **cannot** animate `transform` directly without breaking placement - the entrance/flip animations use the separate CSS **`rotate`** property, which composes on top. **No `perspective`** is applied (the orthographic squash is the safe choice across the shared transform); true 3D would need a per-card inner wrapper that owns the perspective.
- **Victory points are clamped 0-10 in 0.5 steps**, the same way on client and server. The oust bounty is **+6 pool and +1 VP** to the predator.
- **Seating is turn order; predator = the previous live seat, prey = the next.** The bounty goes to the nearest non-ousted seat *backward* from the ousted player.
- **Oust bounty differs by transport, same outcome:** online is server-authoritative (+6 pool routed to the predator's client, +1 VP set server-side); hotseat resolves locally (it credits the predator's *stored* board's pool, and +1 VP in the roster). In hotseat the +6 lands on a stored board, so it is only seen once you switch to that player - worth saying out loud.
- **`VERSION` is informational on load** (no hard gate), so version bumps are save-safe. The join handshake warns on a **`verMM` (major.minor)** mismatch, not an exact string, so a client-only **patch** bump (2.5.0 → 2.5.1) against an unchanged server is silent — but keep client and server on the same **major.minor**, or the warning fires the moment a friend connects. (Pre-v2.5.0 the check was exact-string, so the drifted 2.4.x/2.3 pair would have warned on every connect.) **As of v2.5.30 the policy is major.minor lockstep** — client and server share the same major.minor, but the **patch may differ for client-only changes**. Both sides now compare `verMM` (the server’s `vWarn` was relaxed from exact-match in v2.5.30), so a client-only patch bump is silent and needs **no server restart**; a real major/minor gap still warns.
- **The server hosts the page AND the WebSocket on one origin, so the client builds its socket URL to match the page.** Over `http://` (direct LAN/localhost) a portless host gets the default `:8123`; over `https://` (a Cloudflare quick tunnel or any reverse proxy) it must **not** — the TLS front answers on 443 and Cloudflare never exposes 8123 publicly, so `wss://host:8123` goes nowhere. `cleanAddr()` strips a stray `:8123` over https. `mpConnect()` picks `wss://`/`ws://` by `location.protocol` (an https page can't open a `ws://` socket — mixed content). This pair is the whole tunnel fix.
- **Behind a tunnel every player looks like `127.0.0.1`, so per-IP logic must repoint or exempt loopback.** The connection cap and room-create cap exempt loopback (a tunnel legitimately multiplexes many connections through one loopback address). The password-fail throttle can't simply exempt it (that would leave brute-force unthrottled over the tunnel), so it keys by context: `failKey = loopback ? 'room:'+room.name : conn.ip` — per-room throttling over a tunnel keeps the protection while isolating rooms from each other. Any *new* per-IP limit added later must make the same loopback decision.
- **A 30s server WS ping keeps a quiet online game alive through a Cloudflare tunnel** (its idle timeout is ~100s); the 75s dead-connection reaper is deliberately >2 ping intervals so one missed ping is forgiven. Browsers answer pings at the protocol level — no client code. Auto-reconnect uses immediate 2.5s retries (intentional: reconnect the instant the host's laptop wakes), with a `net.ws!==ws` guard so a superseded socket's close can't tear down a live session.

- **When a VTES rule or game function is unclear, look it up - don't guess.** The official rulebook is at **vekn.net/rulebook** (the link Elysium ships in-app); card data and rules text come from KRCG (static.krcg.org).

- **L3 (helicopter) has TWO coordinate worlds, and most L3 bugs are a mismatch between them.** (a) **Opponent furniture** — every `.mat`, `#l3table`, `#l3timer` lives *inside* `#l3stage`, which carries `transform: translate(pan) scale(Z)` with `transform-origin:0 0`. They scale + pan as one rigid unit automatically; you set their *unscaled* slot coordinates and the stage does the rest. (b) **Your own live board** — `#z-ready`, `#poolWrap`, `#edge`, your cards live *outside* the stage on `#board`, and are placed manually by `setCenterFrameA`, which folds the same transform in by hand: `Px + Z*coord` for position **and** `scale(Z)` for size. The rule: an element either rides the stage (put it in `#l3stage`, touch nothing) or is hand-folded (then it needs BOTH the `Px+Z*coord` position fold AND a `scale(Z)` size fold — see the inverse-zoom pitfall).
- **`l2pub` already contains the L3 zoom.** `l2pub.s = baseS * Z` and `l2pub.ox = Px + Z*baseOx`. So anything placed through `pubXform`/`pubInv`/`l2pub.s` (ready cards, the pool globe, the Edge *token*) is automatically correct under pan+zoom — you do **not** multiply by `Z` again. Re-multiplying is the classic double-transform bug. Only hand-positioned elements that bypass `pubXform` (like the Edge *button*, positioned with raw `Px+Z*…`) must apply `Z` themselves.
- **`pubInv(pubXform(x)) === x` exactly** (verified): `pubXform` is `ox + s*(x-bx)`, `pubInv` is `bx + (x-ox)/s`. This is why the drag→drop→re-place round-trip for cards and tokens never snaps: drag draws at board-space `x`, drop stores `pubInv(x)` as canonical, re-place draws `pubXform(canonical)` = the same `x`. Trust this identity instead of adding correction fudge.
- **Geometric hit-testing beats `elementsFromPoint` across stacking contexts.** `opponentSurfaceAt(cx,cy)` / `readyZoneAt(cx,cy)` walk `.mat[data-seat]` (and `.matzone-r` for ready) comparing `getBoundingClientRect()` against the cursor. This is robust where `elementsFromPoint` fails — e.g. the Edge token lives on `#board` but the mats live in `#l3stage` (a different stacking context with `pointer-events:none` on the container), so `elementsFromPoint` returned the token or nothing. Card-give already used the geometric path; reuse it for any cross-board drop.
- **Mat-relative fractions are the coordinate-system-agnostic way to place something on another player's board.** When dropping onto an opponent's mat, never `pubInv` the drop point in *your* slot's space — that gives a wildly off canonical value (your slot and their mat are different screen regions). Instead take the drop point as a fraction `(clientX-matRect.left)/matRect.width` of the target mat, then map that fraction into the shared canonical box (`box.x + rx*box.w`). This is exactly how `giveTo` places cards (`rx/ry` 0–1) and how the Edge handoff lands the token inside the receiver's Ready.
- **Hotseat stores three layers per seat; a cross-seat change must touch all three.** (1) `net.hot.boards[seat]` is a **JSON string** (`serializeGame()`) for non-active seats — `JSON.parse` → mutate → `JSON.stringify`, never treat it as a live object. (2) `net.boards[seat].pub` is the rendered public mat view (what `buildMat` reads in the overview). (3) The **active** seat has neither — it is the live `state`, so skip its stored slot (it's stale while live) and mutate `state` directly. The Edge handoff/takeover writes edge-flag + token position into all applicable layers; missing one means the change shows in some views but not others.
- **A token only renders on its controller's mat if it's in `pub.tokens`.** Tokens (the Edge, and any future token) are live DOM on `#board` for the active player only. To make them visible on *every* board in the overview — and when you pass the turn in hotseat — `buildPub()` exports `tokens:[{type,x,y}]` and `buildMat()` draws them from `pub.tokens` with the same `X()/Y()/s` mapping as cards (read-only, `pointer-events:none`). Anything that should appear on opponents' boards has to flow through `pub`, not just the live token Map.
- **L2 Prey/Predator tabs: keep a single interaction model.** The tabs (`#l2preyTab`/`#l2predTab`, `position:fixed`, z:630) sit above the folded-out columns (`.l2pane2`, z:60) — the existing `toggleL2Fold` handler works in both directions. Hiding the tab when the column opens forces users to switch mental model from "click tab → open" to "click header strip → close". Showing the tab in both states keeps one consistent UX. The `l2tabon` class provides the open-state visual cue; the header strip (`l2hd`) remains as a parallel close path.
- **Token/globe drag in L4 must apply the same scale as placement.** `placeToken` and `placeL4Globe` multiply by `L4_TOKEN_S` (0.7), but the pointermove handlers originally used only `l2pub.s`. The missing multiplier caused a 1/0.7 ≈ 43% size jump at drag start — the token appeared to "lift" toward the cursor. Fix: `(l2pub.on?l2pub.s:1)*(l4on()?L4_TOKEN_S:1)` in both drag handlers, mirroring the card drag pattern (`L4_CARD_S`). General rule: any element scaled at placement must use the exact same scale expression during drag.
- **Hit-testing in L4 must use the visual scale, not the L2 base scale.** `attachTargetAt` computes card hit-boxes from `sc`; in L4, `sc` must include `L4_CARD_S` (0.5), otherwise the hit-box is 2× the visual card width and height. The same `(l2pub.on?l2pub.s:1)*(l4on()?L4_CARD_S:1)` pattern applies. Symptom: cards attach to targets that look far away, and "snap back" when the dropped card jumps to the false host's position.
- **L4 dock close AND scale should be deferred during hand-card drag.** In L3 the dock closes + card scales instantly at drag start (line of sight to the board matters). In L4 the board IS the dock area — closing and shrinking instantly removes context. Defer with `drag.l4DockDefer=true`: no `regrabAtScale` at start, card stays at s=1, dock stays open. Transition on cursor exit (`yd < H*0.66`): close dock, `regrabAtScale(c, drag, boardScale)`. Re-enter (`yd >= H-36`): `setL2Dock(true,true)`, `regrabAtScale(c, drag, 1)`. The transition checks must run BEFORE the x,y computation so that `regrabAtScale` offsets feed the same frame's coordinates — otherwise the card jumps one frame.
- **Stacked children should be invisible to placement logic.** Cards with `c.host` (attached to another card) should be filtered out of `attachTargetAt` and `nudgeFree`. Without the filter, children's hit-boxes cause false attachment triggers (the cursor overlaps a child, `topHost(t)` returns the host, and the dropped card attaches to the wrong minion), and `nudgeFree` pushes newly played cards away from the stack's visual footprint even though the children are "riding" their host. Children remain hoverable, previewable, and selectable — only their collision/overlap footprint is suppressed.
- **L3/L4 board AR is canonical (collapsed-panel proportions).** `l3canonAR` is computed once at enter-time based on the board width as if the aside panel were collapsed (+244px compensation if open). `l3geom()` letterboxes this AR into the current board dimensions: panel collapsed → fills edge-to-edge, panel open → dead space top/bottom. `_asideResize` flag distinguishes aside toggles (keep AR) from true window resizes (recompute AR). This keeps the `#l3table` marking proportionally fixed.
- **L3/L4 should use `l2cols` (fill `#tableArea`) to unify dead space.** The fixed 1004×616 canvas + CSS scale creates a letterboxed dead space with `#tableArea` background, separate from the board's felt-texture zoom dead space. Adding `l2cols` makes the board fill the container via CSS `inset:0; width:auto; height:auto; transform:none` — all dead space is inside the board. `l3geom()` returns the actual board dimensions; all L3/L4 layout is fraction-based and resolution-independent, so it adapts. `fitBoard` must return early for `l2cols` regardless of L3 mode (the old guard `l2cols && !l3mode` skipped L3). The resize handler must include `net.view==='l4'` → `renderL4()` — L4 was previously unhandled, leaving `l2pub` stale after a container resize.

- **Seats are array positions, not a stored field.** On the server a player object has **no `.seat`** - seats are computed only inside `roster()` as index+1. Address a seat by `room.players[seat-1]`, never `players.find(x => x.seat === n)` (that silently finds nothing). And the server **derives** the actor's seat from `room.players.indexOf(p)+1` rather than trusting a client-sent `bySeat`/`toSeat` - a client can lie about which seat it is.
- **You can drive the client's real functions in Node.** `elysium-test-harness.js` loads the whole `<script>` under a Proxy DOM stub (every property access returns a chainable stub; numeric-ish props return `0`) and exposes the functions. The monolith runs to completion because almost all DOM work lives inside function *bodies*, not at top level - so `serialize`/`restore`/`buildPub`/`pubXform`/`baseView`/`dbg` are all callable and assertable. `let l2pub` is a mutable object, so a test mutates its fields and the real `pubXform`/`pubInv` read them - no need to extract anything. This is what makes the refactor safe: the suite guards the *live* code, not a copy.
- **The client has a diagnostic channel now.** `dbg(tag, e)` feeds a capped ring buffer (the silent network/escrow catches + uncaught errors); **`elysiumDbg()`** dumps it from the browser console; `conv.debug:true` mirrors each new entry to `console.warn` live. When an online desync is reported, ask for `elysiumDbg()` output - the buffer records even with the flag off.

## Technical pitfalls (avoid these)

- **A project-knowledge `.docx` may be a TEXT EXTRACTION, not the real binary (2 July 2026).** `Elysium_-_Host_Guide__1_.docx` in `/mnt/project/` is plain UTF-8 markdown-ish text (~10 KB) -- `unzip` on it fails ("did not find end of central directory signature") because it simply isn't a zip/docx container. This is how Claude Projects appears to index an uploaded Word doc for search: the extracted text lands in the snapshot under the original filename. Lesson: if `unzip` fails on a `.docx` from project knowledge, don't fight it -- `cat`/`view` it as plain text (it reads as clean, faithful content) and treat that as your CONTENT SOURCE, then rebuild a fresh `.docx` with `docx`-js (see the next pitfall) rather than assuming the file is corrupt or that editing is impossible.
- **When the real generator (`build-docs-en.js`) isn't in snapshot, rebuild the `.docx` directly with `docx`-js instead of blocking.** CLAUDE.md's standing rule is to ask Johan rather than assume the generator is gone -- but when Johan has explicitly asked for the delivered file itself (not a generator edit), the right move is: extract the existing doc's full text (previous pitfall), diff every unchanged paragraph string against the original programmatically before shipping (`s in original_text` for every literal you did NOT intend to change -- catches transcription slips immediately, verified clean here: 0 unintended diffs across 54 paragraph/bullet strings + 23 table rows), assemble a fresh `Document` with matching heading levels (for a working `TableOfContents` field), a bullet `numbering` config, `ShadingType.CLEAR` table headers (never `SOLID`), and a `Footer` with a real `PageNumber.CURRENT` field. Verify by rendering to PDF + PNG per the docx skill and actually looking at every page -- caught nothing here, but it's the only way to know. State plainly in the delivery that exact original *visual* styling (fonts/colors from Johan's real template) couldn't be reverse-engineered from text alone, and that pasting the same new section content into the real generator, when Johan has it, re-establishes the authoritative pipeline.

- **"Wired but never live-tested" rots silently.** The `edgePass`/`edgeTake` online verbs shipped with four latent bugs (wrong seat lookup, dropped `pos` field, trusted the client's seat, missing `!room.started` guard) purely because hotseat is the primary transport and nobody exercised the online handoff. Treat any online-only path that isn't run regularly as suspect until proven - it's a prime candidate for the logic suite plus a live two-client check.

- **A stale guard inverts into a mask (v2.5.35).** The project snapshot's server (2.5.0) and BOTH test suites (expecting the pre-cross-board 39/45 handler counts) had lagged a month behind the delivered files. The stale server + the stale server-suite AGREED with each other → a false-green 5/0 in the sandbox; the current client against the stale client-suite produced a standing "15/16" that got explained away as a pre-existing quirk. Lessons: (1) when a guard-count assertion fails, first ask WHICH side is stale — the artifact or the guard; (2) sync delivered server/test files into the project with the same discipline as the client (the client habit held; the rest drifted); (3) a re-synced suite must be verified in BOTH directions — green against the current artifact AND red against the stale one, or it guards nothing.

- **A hand-written interface doc rots; a machine-guarded one cannot (v2.5.37, Batch 4).** ELYSIUM-PROTOCOL.md's verb/message indexes were GENERATED from the live handler tables at birth and are kept honest by `test-protocol-doc.js` (doc↔code set-diff, both directions, verified red on a broken copy before shipping). The generalisable pattern: when documenting any enumerable code surface (handlers, verbs, settings), (1) generate the index from the code, (2) embed machine-readable markers, (3) ship a lint that diffs them, (4) prove the lint fails on a mutilated copy. Prose can then evolve freely - only the indexes are load-bearing.

- **Once-attached listeners on a PERSISTED element must read live refs, not their creation closure (v2.5.36, from the A3b reconcile).** When a rebuild-style renderer becomes a reconcile (elements reused across renders), every listener attached once at creation still closes over the FIRST render's data object -- a later flip/rename makes "Set as target" (and the whole context menu) act on stale `faceDown`/`name`/`owner`. Fix: stamp `el._rc=c; el._ctx=ctx` on EVERY render and make the handlers read those. This class of bug is invisible in a teardown-rebuild world (elements never outlive their data) and appears the moment persistence is introduced -- audit every once-attached listener when converting a renderer.

- **A shared low-level primitive must own its global guard — callers can't be trusted to (v2.5.35).** `tickTone()` was the one Web-Audio primitive without the master-volume guard, and precisely its call sites (reaction ticks, the RESOLVE gong, the 💬 say-pop) are the BROADCAST ones — so every client heard them at volume 0. When adding any new shared sfx/fx primitive, put the master guard + slider scaling INSIDE it (the `sfxSweep` pattern), never rely on each caller remembering.

- **L4/Classic render-path drift, sub-class 2 (v2.5.35, from A1/A2).** Beyond the documented "missing `'l4'` dispatch branch" class, the branch can exist but call a THINNER parallel implementation: `renderL4OppCards`/`updateL4Opponents` had silently skipped opponent-visible fields that `buildMat` handles (non-pool tokens; the clan-icon refresh after the first pub). **Checklist: when adding/changing any opponent-visible state in `buildPub`/`buildMat`, also handle it in `renderL4OppCards`/`updateL4Opponents`; durable fix = consolidate L4 onto `buildMat`'s logic (pairs with the A3b reconcile).**

- **Python `\b` in a string is a backspace, not a regex word boundary.** In a Python heredoc string `\b` is read as ASCII 0x08 (backspace), not as a backslash and a b, so the JS file got a pattern that never matches. Fix: raw strings or a doubled backslash. This bug hit the sect derivation: all five regex tests returned null and the flag stayed false, which hid the whole Follow Path menu.
- **The `\u` / `\U` backslash trap** - inside a `'PYEOF'` heredoc, a single backslash produces the character; a double backslash produces literal `\u...` text in the file. This caused a literal-escape bug twice (the trophy emoji). After any edit that adds special characters, grep the output to confirm the real character landed.
- **Line-number drift** - every edit shifts subsequent line numbers. Re-grep before the next edit; never trust a remembered line number.
- **Fragile find-anchors** - don't put smart quotes, em-dashes or arrows in find-strings; pick plain-ASCII substrings that are unique, and keep the fancy characters in the replacement only.
- **Don't run the WebSocket test suites blind** - the sandbox network is usually off, so a failed connection is not a code failure. The syntax check + the load harness are the dependable gates.
- **Don't append `:8123` to a tunnel address.** A Cloudflare quick tunnel only exposes 443; the local 8123 is never reachable from the public side, so the address must stay portless over https (→ `wss://host` on 443). This was the entire reason remote friends couldn't join — the client was force-appending `:8123` in `cleanAddr`.
- **A shared identity key over a tunnel becomes a shared lockout.** Because all tunnel players are `127.0.0.1`, any per-IP counter (connection cap, create cap, password-fail throttle) silently becomes a *global* counter across every tunnel player. The connection/create caps exempt loopback; the fail throttle repoints to per-room. When adding any new rate limit, ask "what does this key to behind a tunnel?" before shipping.
- **Don't claim runtime/visual behaviour works** - the sandbox can't render or run the game, so animations, layout, turn flow, hotseat switching and every online path are unverified. State that plainly and let Johan test live.
- **Don't forget to copy the freshly built file** - `cp` to outputs and `present_files`, and verify the *new* version went across (a stale-docx copy slipped through once; the timestamps/sizes caught it).
- **Don't relitigate dismissed ideas** - when an idea is set aside, the reasoning is recorded (a habit carried over from Abyssal Survivors). Check before re-proposing.
- **Inverse-zoom is the tell that an element has position-fold but not size-fold.** If something in L3 *shrinks as you zoom in* and drifts relative to everything else, it has `left/top = Px+Z*coord` (position scales) but a fixed pixel size (no scale). Fix: add `transform: scale(Z)` with `transform-origin:0 0` so size scales too. This bit the Edge **button** — position rode the zoom but it stayed 32px, so it looked like it was counter-zooming. (The Edge *token* never had this because it goes through `pubXform`+`cardTransform(…,s)` which scales both.)
- **`transition: all` + per-frame JS `left/top` = glide-and-snap-back.** Any element you reposition every animation frame during an L3 pan must NOT have a CSS transition on position. `#edge` had `transition:all .25s`, so each pan frame animated toward the new spot with a 250ms lag — it floated behind the cursor and snapped back on release. Fix: restrict the transition to visual props only (`background, border-color, box-shadow`), never `left/top/transform`. Same root as the `.l3panning .card{transition:none}` rule.
- **A read of a token's position must happen BEFORE `removeEdgeToken()`.** In the handoff, reading `tokens.get('edge')` *after* removing it returns null and the drop position is lost. Capture coordinates first. And note `tok.x/tok.y` is **stale during a drag** — it's only refreshed by `placeToken` on the *next* frame — so derive the live drop position from the drag's own `d.x/d.y` (board-space), not from `tok.x`.
- **A CSS rule with no inline-style counterpart wins silently.** `#board.l3mode #poolWrap .plabel{ display:none }` (left over from before the pool zone existed) hid the "Pool" label no matter what JS set, because the JS only touched `font-size/left/top`, never `display`. When an element "won't show" and the JS looks right, grep the stylesheet for a leftover rule on that selector before debugging the JS.
- **Calling a non-existent function is a silent bug until exercised.** `convertCardKind()` called `updateClan()` (which didn't exist) — passed syntax check and load harness because the call was never reached. The fix was `updateMyClan()`. Lesson: the load harness catches top-level crashes but not errors inside unreached function bodies. When renaming or moving functions, grep for all call sites.
- **One DOM element can't be in two places.** `#poolWrap` was being driven both as your slot's pool zone AND as the dock-panel pool, so the two writers fought (right size for one, wrong for the other). The fix was a dedicated second element (`#dockPool`) for the dock, with `updatePool()` syncing both. If you're toggling the same node between two contexts on every layout, you probably need two nodes.

## How Johan likes to work (soft values)

- **Deliver fully realized proposals, not step-by-step approval.** Johan reacts to complete implementations or designs - build the whole thing, then let him respond. Don't pause to ask permission at each increment.
- **Use the creative latitude.** Independent creative judgment is welcome and expected; bring ideas, don't just execute literally.
- **Be honest, not flattering.** Critique, push back, and surface trade-offs constructively. Verification over guessing - if something is uncertain or unverified, say so.
- **End with honest caveats.** Because the environment can't render or run Elysium, close each change by flagging exactly what is left for Johan to eyeball or test live.
- **Swedish in chat, English in artifacts** (UI + docs).
- **External ideas get a curatorial eye.** Johan brings ideas from other AI tools and design articles and integrates them selectively - engage critically, don't just adopt.
- **Sweat the details.** Variable scope, visual timing, serialization design and edge cases all get careful attention here; match that bar.
- **Tone is positive and collaborative.** Keep it warm and direct.

## Prompt-complement cheat sheet

A compact block to paste into a prompt when starting a fresh session, so the assistant spins up correctly:

> Project: **Elysium** - a single-file vanilla-JS browser VTES table (client `elysium-vtes-bord.html`) + a zero-dependency Node server (`elysium-server.js`); hotseat + online; v1.99.x (2.0 reserved for a future refactor — keep using 1.99.x). Reply in **Swedish**; the UI and docs are in **English**.
>
> Constraints: the sandbox **can't render HTML or run the server**, so all visual / turn / hotseat / online behaviour is **unverified - I test it live**; bash networking is usually off (don't run the WS suites blind). Verify with the JS syntax check, `harness_faithful.js`, and `node test-client-logic.js` (8 client-logic assertions).
>
> Style: give me **fully realized proposals to react to** (not incremental approval), use creative latitude, be **honest** (verify, don't guess), and **end with the caveats** of what I still need to test.
>
> Edits: atomic Python `assert count`-first batches; unique ASCII anchors; single-backslash `\u` / `\U`; always `cp` to outputs + `present_files`.
>
> Protocol: **read the latest project-context + learnings first** (newest version wins), and **update both after each implementation**.
>
> Full picture in `elysium-project-context.md` and `elysium-learnings.md`.


## Z-index / stacking layer map (reference — current after the tutorial-engine v2 pass)

Quick rule: when something is "buried", find its band below, then check the **stacking-context traps** at the bottom — a child can never escape a raised/transformed ancestor's context no matter how high its own z-index.

### Top band — tutorial overlay + the few things that must sit above it (100000+)
- `100060` `#cardFxTop` — top-level clone/flip animation host, used ONLY while the tutorial is active (so card clones render above the dim). Normal host `#cardFx` (5900) is trapped inside `#board`'s transform context, hence this sibling.
- `100055` `#hoverCard` — Ctrl+hover card preview (raised so it reads over the tutorial).
- `100050` `#helpOverlay` — the `?` controls overlay (lives in `#tableArea`, which is NOT a stacking context, so the raise reaches root).
- `100044` `#submenu2` · `100040` `#submenu` · `100036` `#menu` (base) — right-click menus, raised above the tutorial so the menu + its `menuHi` glow read over a card's ring while navigating (Actions → Bleed). **Was 8000/8010/8020 before this pass.**
- `100003` `#tutEnd` — "End tutorial" button.
- `100002` `#tutBubble` — instruction bubble (draggable; its `::after` arrow is aimed by `tutArrow`).
- `100000` `#tutLayer` — spotlight layer; `#tutFenceT/B/L/R`, `#tutRing`, `#tutHole` live inside it.

### High band — toasts, tooltips, drag ghosts, full-screen FX, modals (3500–9999)
- `99999` cross-board drag ghost (set inline in JS during a drag).
- `9999` `#cardTip` (tooltip) · `9900` `#libDragGhost`/`#cryptDragGhost` (pile drag ghosts) · `9800` `.flycard` (fly-to-pile) · `9000` `.rhghost` + reaction HUD preview.
- `8600` `#logInspect` · `8500` `#logPeek`.
- `6050` `#turnFx` · `6000` `#decideFx` · `5900` `#cardFx` (trapped in `#board`) · `5800` `#sayFx`.
- `5950` `#botRing` · `5940` `#botBox` · `5900` `#holdBadge` · `4900` `#hotBotBtn` (the bot hub, v2.6.187: above the open dock 4800 and a visit's `#rview` 3500 everywhere; it steps out of the hold badge's and ⌂ Home's way instead of sitting under them).
- `5000` `.card.dragging` (+ JS group-drag) — a card mid-drag jumps here.
- `800` `#overlay` — the modal backdrop AND every modal inside it (alerts/`#dialogModal`, Settings, Deck Lab). Modals are ~800, BELOW the tutorial — that is why `tutTick` only hides the tutorial for `#dialogModal` (transient alerts), not content modals.

### Card / dock / felt band (34–4800)
- Cards stack DYNAMICALLY: `c.z = ++state.topZ` on raise (same for tokens `tok.z`, pool globes `glob.z`).
- `4800` `.card.handhover` (`!important`), `#l2dock` (dock handle).
- `4700` `#edge`/`#pseat`/`#poolWrap`/`#poolHelp` (L2 chrome; `#poolWrap`→4700 when the dock is open so right-clicks hit the glob, not the dockbg).
- `4620/4619` `#readyTab`/`#readyPeek` · `4616/4615` `#handTab`/`#handPeek`.
- `4600` `#dockLog`, open-dock zones `#z-crypt/#z-library/#z-ash/#z-hand`, `#z-pool`.
- `4500` `#marquee`/`#poolWrap`(L3) · `4400` `#l2dockbg` · `4300` dock-open chrome · `4000` `#rvHand` · `3500` `#rview`.

### Base UI band (0–900)
- `900` `.matlab` · `760/759` `#playedTab`/`#playedOverlay` · `650` `#statsDock` (Table tab) · `630` `.l2peektab` · `600` `#toast` · `150` `.zcount`.
- `80` `#l1zoomWrap` (zoom/help toolbar — a stacking context, traps `#l1zoomCtl`), `#l3zoomCtl`, `#l4hint`, `#empty` (welcome screen).
- `72` `.l4globe` · `70` `#z-hand`(L3 open) · `1–6` within-card/component stacking (tokens, badges, tags, numerals).

### Stacking-context traps ("why my z-index didn't work")
- **`#board { will-change:transform }`** → stacking context → traps `#cardFx` (5900) and everything on the board. To float above the tutorial you need a TOP-LEVEL sibling (`#cardFxTop`).
- **`#l1zoomWrap` (absolute + z-index:80)** → stacking context → traps `#l1zoomCtl`; raising it alone can't lift it above the tutorial, so the bubble dodges it instead.
- **`#tableArea` (relative, NO z-index)** → NOT a stacking context → its children (`#helpOverlay`, `#l1zoomWrap`, `#board`) compete at root, so `#helpOverlay` could be raised to 100050 directly.
- **Top-level (after `</main>`):** `#menu`, `#cardFxTop`, `#hoverCard`, `#tutLayer` — all compete at root, so z-raises work directly.
- **CSS variables don't reliably reach `position:fixed` through stacking contexts** — set on `:root` via `document.documentElement.style.setProperty()`.


## Lesson index — June–July 2026 per-version sections (198 sections, 604 lessons; titles only, full text in the archive file)

## v1.5 learnings (the table-views interactivity pass)
- **`mpSend` is WebSocket-only - a no-op in hotseat.**
- **One give, two transports.**
- **Fan-rotated panel cards break drag-offset math.**
- **A z-coverage bug surfaces as the quick-phrase menu.**
- **The home-view abstraction.**
- **Syncing a new host-locked setting = mirror an existing one.**

## v1.7 learnings (Played-tab polish, tab-centering)
- **`avRenderCard` returns the wrapper — use it for event listeners.**
- **Ownership check in a Played overlay: `state.cards.get(c.id)`.**
- **Per-card "clear" = `avBaseline.add(id)`, not `snapshotPlayed()`.**
- **CSS variables for `position:fixed` elements must be set on `:root` via JS, not inherited from `body`.**
- **Disambiguate bulk vs. per-item actions in the UI.**
- **`showMenu(items, x, y)` in a contextmenu handler: always `e.preventDefault()` first.**

## v1.6 learnings (Played cards, the left-panel pass)
- **Scoped card CSS is a layout trap outside its scope.**
- **`showHoverFor` (the Ctrl-hover lupp) is name-based, not id-based.**
- **Find the *universal* mutation point before hooking a counter.**
- **ID-only keys survive hotseat take-control; composite keys don't.**
- **A custom pointer-drag needs `preventDefault()` or the browser steals it.**
- **The felt marquee must exclude every overlay that owns pointer drags.**
- **Sanitising relayed HTML while keeping one safe tag = placeholder-protect.**
- **The complete "refresh the current view" idiom has three arms:**
- **CSS-hide over DOM-remove when a handler must survive.**
- **A manual discard must re-check zone at move time.**

## v1.8–v1.10 learnings (auto-deal, discipline fix, anim speed, draw-click)
- **`dealOpening` uses setTimeout — not usable in a synchronous build loop.**
- **KRCG sends discipline names in two formats — trigram for old, full name for new.**
- **CSS `animation-duration` can be overridden per-element with inline style — no JS animation API needed.**
- **JS-timed side-effects inside an animation must be scaled together with the duration.**
- **Browser fires click→click→dblclick. The two clicks must be suppressed manually in dblclick-mode.**
- **Crypt draw is `influence()`, not `drawCard()`.**
- **`c.owner` and `c.controller` are runtime card fields, not deck data.**

## v1.11 learnings (click-cancel, actor FX, shuffle riffle)
- **`#cardFx` is `pointer-events:none` on the host, not on its children.**
- **`{ once: true }` is the clean pattern for single-fire cleanup listeners.**
- **`activeAnchor()` returns the anchor card object (or null), not just a boolean.**
- **`playOnActive` had actor and target roles swapped in the play-FX call.**
- **`row.insertBefore(newEl, referenceEl)` is the right tool for prepending into an existing flex row.**
- **Pile element IDs for future reference:**
- **CSS custom properties per nth-child are the right tool for staggered parametric animations.**
- **Guard against stacking animations on the same element.**
- **`animationend` fires per-element, not once for the whole subtree.**
- **Online shuffle: fire FX locally, don't wait for a server echo.**

## v1.12 learnings (SFX library wired to events)
- **`setLocked` is the one hook for lock/unlock SFX — not the call sites.**
- **`log()` SFX needs a cooldown, not a per-category gate.**
- **`bell()` was called by `pass()` but defined as a standalone primitive — safe to replace.**
- **Shared primitives go next to the SFX library, not duplicated in each function.**
- **The `heartbeat()` replacement keeps the same function signature.**
- **`showSay` "Hold on…" is SAY index 4.**
- **`sfxPlayCard()` goes in `tagPlayed`, not in `playFromHand` or drag handlers.**

## v1.13 learnings (SFX volume settings)
- **`sfxGain(ch, base)` = the single multiplier point for master × per-channel.**
- **Build the advanced grid dynamically in `openSettings`, not at page load.**
- **Per-channel sliders in a 2-column CSS grid via `sfx-adv-row:nth-child(even)` for the right-column indent.**
- **Gain multiplication applies to every individual value in the synthesis, not a master GainNode.**

## v1.18 learnings (local tournament mode)
- **Tournament mode is online-only at heart — `conv.tournament` is a local layer on top.**
- **`!inRoom()` is the right guard for "the local policy applies".**
- **Grey out the local settings while an online policy applies — never show contradictory controls.**

## v1.17 learnings (hand zone contextmenu — a deeper fix)
- **Every card element is a child of `#board`, not of `#z-hand`.**
- **`e.stopPropagation()` in capture does not stop other capture listeners on the same node.**
- **The card's `contextmenu` bubble listener calls `stopPropagation` — but that does not stop the document's capture.**
- **`_menuPinnedHover` as a global mutex for "a menu is open on a hand card".**
- **The dock (L2/L3) is closed by `pointermove` on the board and rview.**
- **`pointerout` on the board removes `handhover` when the mouse leaves the card's area.**
- **`hideMenu()` is the one closing point for every menu.**

## v1.16 learnings (hand zone contextmenu)
- **`_lastHandHover` = implicit "selected card".**
- **`_requireSelected(fn)` as a guard wrapper is cleaner than inline null checks.**
- **A three-level submenu depth works in `showMenu`.**
- **`pushUndo()` is called by the caller, not by `move()`/`burnCard()`.**
- **The ellipsis convention matters; keep it.**
- **`net.isHost` is set late.**
- **Solo = `openImport()`, not `openOffline()`.**
- **`pointermove` hides `#hoverCard` on `!ctrlKey` — do not share it with logPeek.**
- **`s=2.619` in `logInspectRender` gives ~220×309px.**
- **Shift+scroll = horizontal scroll in the browser.**
- **`pointer-events:none` is not inherited "backwards" through a CSS class on the parent.**
- **`openSayMenu` is the right-click menu for the whole felt.**

## v1.19 learnings (the conv TDZ crash)
- **`let`/`const` in the temporal dead zone crash even behind a `typeof` guard.**
- **`applyHelper()` is called at top level, early (the phase bar's build).**
- **The right fix: move the declaration, do not guard the call sites.**
- **`animMode=conv.anim; applyPco();` must NOT come along.**
- **The fault gave no buttons at all — yet Target and asideTab seemed to work.**
- **`localStorage.clear()` does not help against a JavaScript crash.**

## v1.19–v1.20 learnings (reveal, menus, log hover)
- **The context menu system was only 2 levels deep — one shared `#submenu` panel.**
- **Don't fix menu hover bugs with timers or pointer-events juggling.**
- **`.card.handhover` is `z-index:4800 !important` and `#poolWrap` in the L2 dock is 4700.**
- **`findInspect` keyed on `data-cid` (card ID) only — name-only log links didn't preview.**
- **All three log-hover paths must match the same selector.**
- **`log()` now takes a third `privateLine` arg.**
- **`cardFx` kind='handreveal' must NOT broadcast via `t:'fx'`.**
- **Hotseat has ONE shared table log — there is no per-seat log.**
- **Hotseat is the online testbed, but reveal is a known divergence point.**
- **A blocking `prompt()` loses the cursor position.**

## v1.21 learnings (pool glob z-index vs the collapsed dock)
- **A scoped z-index lift can leave the *other* state broken.**
- **The collapsed dock handle `#l2dock` (z-4410) is a click sink, and it's NOT in the board bail-list.**
- **`openSayMenu` wins by elimination, not by intent.**
- **There is exactly one pool glob.**
- **Pick the z-index that fixes the bug without changing unrelated stacking.**

## v1.22 learnings (own pool glob during a Visit)
- **A Visit keeps L2 mode, so L2-scoped `#poolWrap` rules apply there too.**
- **`body.invisit` is the precise hook for "visiting an opponent."**
- **Dock state is the right axis for "focus on them vs. act on myself."**

## v1.23 learnings (matching the opponent pool globe to your own)
- **Your live pool globe is 96px, fixed.**
- **Deriving a size from the zone rect with eyeballed ratios drifts from the real reference.**
- **`buildPub` always sends `bw:1004, bh:616`**
- **The visit mat scale ≈ your home frame scale only when both fill the same area.**

## v1.24 learnings (opponent pool menu + the pool authority model)
- **`.matpool` is a pure behavioural hook (no CSS).**
- **`zbox` now returns its element.**
- **The opponent-pool menu must read counts from `net.boards[seat].pub`, not own state.**
- **THE POOL AUTHORITY MODEL (important for any future host/pool work): pool is 100% client-authored.**
- **Host authority is gated by `p.token === room.hostToken` server-side**

## v1.25 learnings (host control over another seat)
- **Host actions on another seat split by authority: `out`/VP server-side, pool client-side.**
- **Reuse `ousted()` for host-forced oust via an `opts.forced` flag**
- **`awardBountyHot(oustSeat)` now takes an optional seat**
- **New host verbs must repeat the `p.token === room.hostToken` check**
- **Refresh the visited/L3 mat after a hotseat host edit**

## v1.26 learnings (Table-panel rows reuse the pool menu)
- **Extract a menu's item list before adding a second entry point.**
- **"What you may see" maps cleanly onto me vs opponent vs host.**
- **Own piles use the interactive `browse('ash'|'burned')`, opponents use the read-only `viewOppAsh/Burned`.**
- **`statRow` rows are the right hook; spectator rows are built separately.**

## v1.27 learnings (Table panel grid layout)
- **`display:grid` on the row itself (not `display:contents`) keeps hover backgrounds and border-radius working.**
- **Name truncation requires a min-width:0 flex/grid child.**
- **The col-1 pattern (turn indicator + dot OR seat number) is compact.**
- **Edge state was handled by swapping the pool cell class (`.spool` → `.sedge`), not adding a separate column.**

## v1.28 learnings (Table panel bug fixes)
- **When a grid cell should show X OR Y but not both, branch on the condition.**
- **Patch chains must build on the previous output, not the project source.**

## v1.29 learnings (play with open hand — standing grant)
- **A "standing reveal" is a subscription, not an event.**
- **`'all'` as a sentinel beside seat numbers keeps the grant list one-dimensional.**
- **Grants belong in the save blob but NOT in the undo snapshot.**
- **Hotseat reads the grant straight from the stored blob; online needs routing.**
- **Reusing the shared menu builder means new entry points come free.**
- **The open-hand grant is a scoped hole in the escrow secrecy — name it as such.**

## v1.37 learnings (fly-to-pile into the collapsed dock)
- **The collapsed dock hides ALL pile representations — the handle is the only visible target.**
- **The uniform-scale geometry already produces a pleasing "shrink into the bar" effect for a short, wide target.**
- **Factor the visibility test once when a second consumer appears.**

## v1.36 learnings (fly-to-pile animation)
- **Capture the source rect BEFORE `move()` — the card's DOM element is hidden/repositioned by `layout()` the instant it changes zone.**
- **A "fly from A to B" effect is a different mechanism from `cardFx`.**
- **`offsetParent!==null` is the cheap visibility test for "which representation is on screen".**
- **Double-`requestAnimationFrame` is the reliable "start frame paints, then transition" idiom.**
- **`opts.noFly` keeps drag-returns clean while sharing the function.**
- **`transitionend` + `setTimeout` safety net is the standard cleanup pair for CSS transitions.**

## v1.35 learnings (library pile drag)
- **`preventDefault()` on `pointerdown` suppresses downstream `click`/`dblclick` — compensate explicitly.**
- **`pendingRevealDrop` pattern: set before the network send, consume on first read.**
- **Ghost-card positioning: `transform:translate(-50%,-60%)` offsets the image up and to the left of the pointer.**
- **The 5 px threshold separates drag from click at the pointerdown level — not the click level.**
- **`setPointerCapture` ensures the ghost tracks the pointer even when leaving the element.**

## v1.34 learnings (discard/burn top X from library)
- **Keep the single-card shortcuts intact; add N-variants as separate functions.**
- **Server loops, client sends once — for N online operations of the same kind.**
- **`parseInt(undefined, 10) → NaN`; the `||1` fallback makes it wire-compatible.**
- **`pushUndo()` before a top-card operation makes sense.**

## v1.33 learnings (library browse: dblclick + always-reshuffle)
- **Branch the event listener type inside the card-builder loop, not outside.**
- **The reveal-prompt after a "secret" fetch should open centred, not at the cursor.**
- **"Keep secret" as the first item, reveal targets below a separator.**
- **Unconditional library reshuffle is the right VTES rule.**
- **Crypt's reshuffle rule was later made unconditional too (v1.41).**

## v1.38–v1.43 learnings (crypt feature parity + drag guards + attachment zones)
- **`netBrowseOpen` is a parallel browse path that must be kept in sync with `browse()`.**
- **`dropCard` (single drag) and `groupDrop` (multi-drag) are separate code paths — a fix in one doesn't propagate.**
- **`COUNTER_ZONES.includes(zone)` is the correct gate for "attachment should survive this zone transition".**
- **Children stay in `state.zones.ready`; they are rendered by whichever zone layout owns their host.**
- **Dock auto-close via `pointermove` doesn't fire during `setPointerCapture`.**

## v1.45 learnings (ash browse submenu consolidation)
- **Consistent dblclick for all destructive browse actions.**
- **`mode==='view'` arm with no listener is cleaner than a disabled cursor trick.**
- **Keyboard shortcuts bypass submenus — that's correct.**
- **Every ash entry point must be updated when changing the browse interaction model.**

## v1.44 learnings (ash heap browse dblclick)
- **Always use `cardRef`/`cardRefCap` for card names in the game log — never hand-roll `<b>` tags.**
- **Ash heap browse doesn't need a reveal-prompt.**
- **The `else`-branch split pattern (burn / ash / burned) mirrors the library/crypt split.**

## v1.50 learnings (cardFx actor mode)
- **`opts.actor` reverses the visual order in `cardFx`; it is not a new `kind` value.**
- **`row.insertBefore` in reverse order, to prepend two elements.**
- **A caption in actor mode shows the vampire's name + the card's name, not the player's name + "plays".**
- **`qrPhasePlayed.add(c.id)` is called on a drag to ready with an actor.**
- **An actor-mode caption needs neither `actor.name` nor `c.name` to be empty.**

## v1.30 learnings (Ctrl+hover in browse modal)
- **`cardRef`/`cardRefCap` for face-down cards**
- **Click/hover on "a face-down card" in the log**
- **Ctrl+hover on the board**
- **`groupFlipUp` logs with `cardRefCap(c)` after `faceDown=false` is set**
- **`findInspect`-guard:**

## v1.62–v1.67 learnings (stack drag, sorting, torpor bounce, KRCG types)

## v1.56–v1.61 learnings (session 14)

## v1.55 learnings (hand panel sort)
- **Sort the display array, never mutate the zone array.**
- **`cardTypes.get(norm(c.name))` returns an array — pick the lowest-rank type.**
- **Graceful fallback when DB is absent.**
- **Crypt cards in hand get priority -1**

## v1.51–v1.54 learnings (the cardFx caption system + interaction)
- **`tagPlayed(c, actor)` is the one right place to pass the actor from every play path.**
- **`playFromHand` and `dropCard` must both pass `a || undefined` to `tagPlayed`.**
- **A double click must be consistent with the other play paths.**
- **`#cardFx` has `pointer-events:none` for a good reason**
- **The caption block should have one branch per situation, not a generic `verb` system.**
- **`toName` in the handreveal broadcast.**
- **Face-down fallbacks in captions should depend on the context.**

## v1.68 learnings (#poolHelp, a shared overlay)

## v1.68 learnings (#poolHelp positioning)

## v1.69 learnings (sfxSilent guards)

## v1.68–v1.71 learnings (pool-zon, Visit, ljud, Table-tabb)

## v1.72 learnings (clan symbol system)

## v1.74 learnings (KRCG clan-data, verifierat mot OpenAPI)

## v1.77 learnings (public logging + the paths fact)

## v1.78 learnings (the badge template + offset + the paths fact confirmed)

## v1.79 learnings (vectorising the symbol)

## v1.80–v1.82 learnings (the Edge token: what does NOT work + the token family)

## v1.83 learnings (Give control submenu)

## v1.85 learnings (settings export/import)

## v1.86 learnings (Search for first)

## v1.87 learnings (log-target + namnbaserat target)

## v1.88 learnings (logTo-verb)

## Phase 0 learnings (refactor groundwork: edge fixes, sweep #2, logic suite, ring buffer)

## v1.99.27 learnings (pre-2.0 dead-code sweep)

## v1.90–v1.99.26 learnings (L3 Overview build-out + the Edge token saga)

## Fas 1 learnings (handler-maps, modaler, B1-konkatenatorn)
- **Handler-map a dispatch, but don't flatten a *stepped* one.**
- **The B1 concatenator: one scope, dumb concat, `cmp` is the law.**
- **The modal system restores what was underneath.**
- **Async ripple: don't make a hot, broadly return-consumed function `async`.**
- **Lift UI confirms OUT of pure data functions.**
- **`keepLog` must gate `turnLogs` in BOTH `clearTable` AND `restoreGame`.**

## Phase 2 learnings (leaf/feature extraction, the helpers registry, core seams)
- **The registry pattern (HELPER_DEFS) — drive data + wiring from one array, leave the gating alone.**
- **Client↔server enumeration drift is exactly what the registry should catch — and it was already there.**
- **The code is written in USE order, not module order.**
- **Relocation (moving functions to group them) is safer than it sounds — the risk sits at top level, not in the functions.**
- **Byte identity and relocation exclude each other.**
- **The builder's "(N bytes)" output counts CHARACTERS, not bytes.**
- **Splitter discipline for several fragments:**
- **A fresh dead-code scan: a function that appears only once is dead.**
- **Removing dead code is behaviour-neutral → no version bump, but a real file change.**
- **The state-contract tests are the relocation's safety net — pin what a move could break in silence.**

## Relocation learnings (grouping the monolith by concern)
- **The brace-counting parser must handle default-parameter braces.**
- **`async function` declarations are hoisted exactly like `function` declarations.**
- **The input concern is hollow under the discipline rule.**
- **`drag`/`giveDrag`/`tdrag` are `let` statements, not functions.**
- **Splitter anchors that point at functions being relocated break — plan the switch BEFORE the move.**
- **Three independent evaluations > one.**
- **Escrow → net.js is TDZ-safe even though `let escrowTimer` stays behind.**

## Board Mode learnings (L4 Classic / Structured)
- **Board Mode is a game mode, not a view.**
- **"Classic" = the Lackey player's perspective.**
- **`freeBoard()` is the gate function — not `l4on()`.**
- **L4 + Tournament Mode = a pure Lackey experience.**
- **The server validates boardMode strictly.**
- **`cycleView()` and `stepLevel()` are no-ops in Classic**
- **L4 builds ON L3, not beside it.**
- **`l3myslot` = the whole felt in L4.**
- **The pool globes are NOT tokens.**
- **In L4 only the library is dealt — the crypt stays in its pile.**
- **`layoutZone('torpor'/'uncontrolled')` in L4 = free placement.**
- **`pcoHome` is skipped in L4 — `conv.pco` is enough.**
- **`poolGradient(hex)` makes a consistent spherical gradient.**
- **L4 piggybacks on `l3mode` → every `l3on()` guard that triggers `renderL3()` must have `!l4on()`.**
- **L4 element scaling needs `L4_CARD_S`/`L4_TOKEN_S` consistently everywhere in the drag pipeline.**
- **The zoom clamp first caught our L4 zoom.**
- **A ghost element (position:fixed) must be scaled by `fitScale × l2pub.s × L4_CARD_S`**
- **`dropZone()` must be bypassed in L4**
- **Forcing the dock shut was unnecessary**
- **A `c.converted` flag is needed for the revert menu.**
- **KRCG's Path field (PR #830, OPEN):**
- **Path vs Clan priority for the pool globe's icon:**
- **Sabbat detection in VTES: derived at load, not at every menu opening.**
- **One menu for the globe's icon, not two.**
- **`updateMyClan()` now handles BOTH clan and path detection.**
- **`displaySymbol()` is what the pool globe shows; `activeClan()` is still the plain clan detection.**
- **The pathBlood helper is gated to phase 3 (Influence).**

## v2.2 learnings (Path of Enlightenment, L4 polish)
- **Pile drag target functions are separate from `dropZone()`.**
- **`detectClan()` must skip face-down cards — same as all other detection functions.**
- **Pool globe hint: show-once pattern.**
- **"Special…" submenu consolidates non-generic actions.**
- **`chosenClan` can hold a path name.**
- **Click-outside-to-close needs an exclusion list.**

## Reflektiv analys — kodmognad efter refaktorn

## v2.3 learnings (Files, caching, UX polish)
- **`conv.imgCache` as a boolean guard in `imgUrl()` is the right pattern.**
- **IndexedDB keys for non-image metadata should use `_` prefix.**
- **SVG icons use `svg:clan/slug` / `svg:path/slug` keys in the same IndexedDB store.**
- **`.set-row[hidden]{display:none}` is required.**
- **`loadCardDB` should separate data processing from data fetching.**
- **Image sync is lightweight: Set iteration + Map.has.**
- **The `warmImgCache` cursor approach is memory-efficient.**
- **Download progress: hidden attribute needs CSS support.**
- **`--tab-mid` offset is constant regardless of `#phases` width.**
- **Merging a boolean setting into a dropdown works cleanly with migration.**
- **The `_lastBoardHover` tracker belongs in the existing `pointerover`/`pointerout` handlers.**
- **`cacheVtesJson` should store `size: raw.length * 2`**
- **`imgClearAll` → `localStorage.removeItem` order matters in "nuke all".**
- **HTML elements rendered before `<script>` must start hidden if the script decides their visibility.**
- **DOM cleanup functions must remove ALL child elements they create.**
- **One-shot hint flags must reset in `clearTable()`, not in the view-enter function.**
- **Dock hover guards must account for ALL drag states, not just the card drag.**
- **`restoreGame` must suppress the `.42s` card-transform transition.**
- **L0 must be exited BEFORE any `layout()` that involves cards.**
- **Batch downloads should collect failed names and retry once after a pause.**
- **Download name sets must match the image server's filename scheme.**
- **All game-teardown paths must enter L0.**
- **Online `dealt` handler must call `layout()`.**
- **Every drag mechanism needs a `pointercancel`/`lostpointercapture` safety net.**
- **L3 5-player layout: Bw expansion beyond the 3-band limit is safe because prey/pred sit on the flanks.**
- **The rigid band model is suboptimal for odd player counts (5p, 7p) but correct for even counts.**
- **Decoupling `clockCy` from prey/pred position prevents the Edge button and timer from drifting.**
- **L3 layout tuning is best done iteratively with the user.**
- **Dock z-index must be above `#poolWrap` (4700) when restyled as a solid panel.**
- **Dock-open state must hide pool/edge/help in L2 with `opacity:0`, not just z-index.**
- **L2/L3 dock consistency reduces cognitive load.**
- **Pile drag (ghost) and card drag (element) have separate dock-close paths.**
- **Pile drag ghost scale must be set AFTER `setL2Dock(false)`.**
- **Pile drag drop coordinates must use SCALED card dimensions in L3.**
- **`cryptDragTarget` must check L4 BEFORE uncontrolled.**
- **OPEN ISSUE — dock-to-board card centering under cursor.**

## v2.5.0 learnings (Online / Tunnel connectivity + security hardening)
- **The tunnel "page loads but join fails" signature points at the WebSocket URL, not the static serving.**
- **`cleanAddr` should decide the port by the page's own scheme.**
- **Default the address field to the live page host over https, not a stored value.**
- **Make `copyInvite` scheme-aware.**
- **Version-mismatch checks should compare major.minor, not the exact string.**
- **The password-fail throttle is the one per-IP limit you can't naively loopback-exempt.**
- **The split tool's source-order assert is a real guard — and it was already failing on the pristine monolith.**
- **Re-anchoring a fragment splitter is safe because it's self-verifying.**
- **Comment the non-obvious *why* at the decision point, and leave the self-evident alone.**
- **Expose internals from the test harness only as needed, and the regression test writes itself.**
- **Harness hygiene: the DOM stub must provide every `location` field the client reads.**
- **No exponential reconnect backoff.**
- **No caching of `CLIENT_FILE` at startup.**
- **The reviewer's deep network-stack pass found no bugs**

## Dock-to-board drag precision (post-v2.5.0)
- **CSS `translate` transitions freeze mid-animation when `transition:none` activates.**
- **`regrabAtScale` is mathematically correct but UX-wrong for large scale transitions.**
- **Ghost card `translate(-X%,-Y%)` percentages are relative to the element's CSS box, not the visual (scaled) size.**
- **`pointerup` must `await dropCard` BEFORE removing `.dragging`.**
- **`pointerover` for hand hover must guard against dragging cards.**
- **The perceived "card sinks on release" can have FOUR simultaneous causes**
- **RESOLVED: dock-to-board drag centering.**

## v2.5.1 — Panel & peek polish
- **Every `enterXxx` function should call `setAside` to declare the view's panel default.**
- **A comment stating intent is not a gate — add the guard too.**

## Tutorial spotlight & guided-flow learnings (v2.5.2)
- **Fence-rects beat z-index for a spotlight overlay.**
- **`<select>` and buttons work "through" the hole**
- **A greyed Continue needs a *polled* gate, not a one-time disable.**
- **Detecting "do it *again*" needs a delta, not a state check.**
- **The step counter must count shown steps, not array indices.**
- **Step-aside must target the dialog, not any overlay.**
- **Precons load lazily.**
- **Resolve async prerequisites *before* the layer comes up.**
- **Dynamically-rendered rows have no IDs.**
- **`scrollIntoView({behavior:'smooth'})` composes with the rAF reposition loop.**
- **Version-string drift is a real hazard.**
- **Sections that act on a control should begin on the welcome screen, not jump into the view.**
- **Put "advance into the next view" side effects on the NEXT step's `onEnter`, never the highlight step's `onExit`.**
- **Separate user-cancel from section-complete.**

## Classic gameplay tutorial + tutorial-game persistence (v2.5.2, slice 3a/3b)
- **An L4 / free-board tutorial step can't use the hard spotlight — it needs a coach-mark.**
- **To highlight *several* moving elements, frame a computed rect, not one `target`.**
- **In L4, `#handTab` is hidden and the dock handle is `#l2dock`.**
- **`#statsTab` is visually offset from its layout box (`translateY(-80px)`).**
- **The L4 free board routes a dragged vs double-clicked crypt card to *different* zones.**
- **Gate on the *result of the action you're teaching*, not a proxy.**
- **`closeOverlay()` leaves `#dialogModal.style.display` stale at `'flex'`.**
- **A gameplay tutorial must self-cancel when its table disappears.**
- **Clear a just-fired turn cue before showing a tutorial prompt.**
- **Auto-seating a tutorial game: `startHotseat` already restores per-seat from `boardJson`.**
- **Persist a tutorial game on its OWN key, independent of the autosave mode.**
- **Tag "which game is the tutorial game" at `tutStart`, untag at `startHotseat`.**
- **Document the fidelity trade-off where it bites.**

## Tutorial-engine v2 learnings (slice 3c + onboarding/Crypt rework, v2.5.2)
- **`skip:()=>bool` is the clean branch primitive.**
- **A greyed Continue needs a persistent state to poll, not an event.**
- **All gated steps must be `freeInteract`**
- **Draggable tip boxes: pin by step index.**
- **The bubble arrow must follow the box, not the step's `place`.**
- **Collision-avoidance + `avoidRect`.**
- **Highlighting menu items: match `.mi` textContent.**
- **Context menus and the hover preview had to be raised ABOVE the tutorial.**
- **Discard hotkey: zone-agnostic hover beats selection by default.**
- **The action clone caption is vampire-centric, not player-centric.**
- **A step's `text` can be a function (general engine addition).**

## L4 shared-felt model + slice 3d (Interacting with opponents) + linear gating (v2.5.3)
- **L4 (the Classic table) is effectively a SHARED felt, not just your own board.**
- **Hotseat `setActivePlayer` SWAPS the live state; the previous player persists as a pub.**
- **L4 outline fix — `isPlayZone` must include `uncontrolled` on L4.**
- **L4 drag must not auto-flip uncontrolled cards — that was L2 logic leaking.**
- **Attach/stack tutorial: relative gates survive pre-existing attachments.**
- **`qrPhasePlayed` is the clean "played a card from hand this phase" signal.**
- **Played-tab tutorial touch-points.**
- **Linear section unlocking.**
- **A terminal section step that hands off control must REQUIRE the handoff action, not offer a Continue escape.**
- **Dynamic step copy with an "already done on entry" variant must choose from the LATCHED entry state, not the live state.**
- **A tip bubble pointed at a control that unfolds a panel should be placed PERPENDICULAR to the unfold direction — the dodge list alone isn't enough.**
- **In hotseat, `state.turn` is PER-PLAYER and swaps with `setActivePlayer` — don't use it to detect that a turn was passed.**
- **Dock-pile highlight for a draw/discard step: glow the pile via `onEnter`/`onExit`, on top of the target ring.**
- **The dragged-bubble pin is keyed by `tut.idx` alone, so it leaks across sections that share an index.**
- **Two pile element sets exist — highlight the `#z-*` board zones, not the `#dock*` peek piles, in the L4 Classic view.**
- **Opening the main Menu inside a tutorial step: call `#btnMenu`'s click handler and highlight items with `menuHi`.**
- **Per-seat live state that isn't in `serializeGame` is wiped on every hotseat hand-off (and lost on undo if not in `snapshot`).**
- **Tripped over the documented `/tmp/original.html`-precedes-split rule myself this session — a live example of why it's a hard rule, not a suggestion.**
- **Reaction/signal/seat-swap UI state in the tutorial is best detected by small breadcrumb flags set inline at the real call sites, not by new tutorial-engine plumbing.**
- **`qrPhasePlayed` is a single un-seat-scoped module-level `Set`, not per-player.**
- **`clearTable()` resetting a "show-once" flag is correct for a genuinely new game, but `restoreGame()` also calls `clearTable()` unconditionally — so every hotseat seat-swap silently re-triggers any flag reset there too.**
- **`refreshRTargetView()` (and any other view-keyed refresh dispatcher) must enumerate every render mode, including L4 — it's easy to write the `if/else` chain against the modes that existed when the function was first written and forget the newer one.**
- **Off-board UI chrome (the peek-dock) has its own, separate sizing logic from the canonical-board scale (`l2pub.s`) — don't assume one scale factor governs everything on screen.**
- **Correction to the above: I patched the wrong (retired) dock at first.**
- **`l3HandHover()` (L3's separate "hover the hand panel to peek" overlay, independent of the full dock) is also PARKED/dead.**
- **A per-card scale baked into a fixed-size UI region requires updating THREE layers in lockstep, not just the resting-state CSS: the box size, the resting-state per-card render scale, AND any drag/gesture math that assumes a specific old scale.**
- **Regression from the dock-scaling fix: scaling factor was computed against the wrong dimension.**
- **All of L2/L3/L4 set `l2cols` on `#board`**
- **The dock backing (`#l2dockbg`) height is best tied to the zone geometry, not a fixed percentage, once the zones scale.**
- **Reducing the dock backing height does NOT require touching the hover-to-close hysteresis, but it does loosen it slightly — a tradeoff worth surfacing rather than silently "fixing".**
- **The `l4`-missing-from-a-view-dispatch pattern recurred in FOUR places, not one — it's worth auditing every such chain whenever a new render mode is added.**
- **`refreshRTargetMarks()` queried only `#rvCards`, but the remote-card HOST differs per view**
- **`net.rtarget` (cross-board target) had to be added to `serializeGame`/`restoreGame` to be per-seat in hotseat — `state.target` was already there, but the two targets live in different places and only one was being persisted.**
- **`targetersOf()`'s `if(!inRoom())` guard was unnecessarily online-only — the hotseat infra already has everything it needs.**
- **Archiving the "dead" legacy hand dock (#handTab/#handPeek/#dockBody) was NOT a clean lift — dead and live code were physically interleaved, and the safe move was a no-op stub + leaving guarded refs, not a wholesale delete.**
- **`avRank` sort in `renderPlayed()` was inherited from the retired Reaction Window and caused Played-tab instability.**
- **`+/−` keyboard shortcuts can be made context-aware by checking `state.selected` before deciding what to bump.**
- **When a sort order is "wrong for one use-case but right for another", make it a `conv.*` toggle instead of hard-coding a winner.**
- **`box-shadow` is the right choice for a secondary visual indicator on an element that already uses `outline` for another purpose.**
- **Adding an optional boolean parameter to a shared lambda is cleaner than duplicating it or branching outside.**
- **A shared global counter (`_avSeq`) stamped onto cards at play time (not stored in `state.zones` order) is the right way to get cross-seat chronological ordering.**
- **Dynamic help overlay sections: use a hidden div + show/hide in the open handler, not static HTML.**
- **A per-client incrementing counter is NOT globally orderable online — use a `Date.now()` timestamp when you need cross-client chronological order with no coordination.**
- **When a new sortable field is added to cards, audit ALL the paths that reconstruct a card, not just serialize/restore + buildPub.**

## Cross-board card lifecycle learnings (v2.5.20–2.5.26)
- **Snapshot-based undo cannot reverse a cross-board move.**
- **`destroyLocal(c, opts)` gained a `keepUndo` flag**
- **`makeCard(name, kind, fid)` takes an optional id.**
- **A recall's destination is owner-side, so Burn is a free variant of recall.**
- **In-place edits on a card you control but don't hold use one generic `ctrl` message.**
- **`buildPub` already exports `owner`, `controller`, and `blood` per card.**
- **Opponent-card interactivity is gated by `if(ctx)` in `addRCard`.**
- **There are two give drag-systems; both funnel through `giveTo`.**
- **Double-click plays, drag gives.**

## v2.5.27 learnings (dock peek-log fix + robust tutorial gates)
- **`--dock-s` is height-derived, but width is what constrains the dock.**
- **A zone whose *width* scales but whose *gap* to its neighbour is fixed will eventually overlap.**
- **`max-width:calc(Npx * var(--dock-s))` + a retained `right:Npx` tames an edge-anchored panel proportionally**
- **Robust tutorial gate = poll a monotonic signal that only the target action moves.**

## v2.5.28 learnings (tutorial: menu auto-open pitfall + leaving without saving)
- **Don't open a menu inside a tutorial step and expect the next click to land on a highlighted item.**
- **Leaving the tutorial game without saving it:**
- **A capturing keydown handler that opens a modal needs a re-entry guard.**

## v2.5.29 learnings (Shift-to-peek vs Shift+click)
- **A bare-modifier keydown that shows an interactive overlay clashes with click-gestures using that same modifier.**

## v2.5.30 learnings (undo hover, auto-captured undo labels, major.minor lockstep)
- **An inline `style.translate` silently overrides a CSS `translate`-property lift.**
- **Auto-capturing an undo label from the action’s own log line avoids labelling every caller.**
- **Relaxing the server `vWarn` to `verMM` ends the restart-on-every-client-patch tax.**

## v2.5.31 learnings (Clan/Path auto-detect: printed KRCG path never fed the detectors)
- **A menu-gating check and a detection function can silently drift apart when a new data source appears.**

## v2.5.33 learnings (dock Hand/Log proportional split)
- **A "scale some siblings, fix others, let one fill the remainder" layout guarantees the filler absorbs 100% of any growth.**
- **Clamp proportional siblings together, against a REAL measured bound, not a proxy.**
- **New JS-computed dock sizes go on `:root` as custom properties, mirroring `--dock-s` itself**
- **Setting an explicit `width` on an absolutely-positioned element that also has `left`+`right` set is safe and simply overrides `right`**

## v2.5.34 learnings (End Tutorial wiped per-chapter snapshots)
- **When a new mechanism is built on top of an existing cleanup routine, the cleanup must be updated to respect the new data.**
- **Simulate the ACTUAL exit path, not an approximation.**

## v2.5.39 learnings (touch batch T0+T1)
- **Synthetic-event bridging reaches frozen inline handlers - the old "touch requires handler-body extraction first" claim is superseded.**
- **`touch-action` evaluation stops at the nearest scroll container - an ancestor's `none` does NOT block a descendant scroller.**
- **A synthetic `pointercancel` event does NOT fire `lostpointercapture`**
- **`-webkit-touch-callout:none` on `body` also kills the iOS *paste* callout inside text fields**
- **CSS `transform:scale()` enlarges the hit box, not just the pixels**
- **Window/document-level gesture listeners must be pointerId-scoped or a second finger warps them.**

## v2.5.40 learnings (touch batch T2 - steppers)
- **A hold-to-repeat driving an `async` action needs a modal guard in the tick.**
- **Replace, don't wrap, when converting click-driven buttons to pointer-driven repeat.**
- **Route element-specific taps through the existing gesture pipeline instead of intercepting in capture phase.**
- **Every new hold/repeat control must join the long-press engine's skip-list.**
- **A menu-embedded control needs an item type that skips the leaf bindings.**

## v2.5.41 learnings (touch batch T3 - pinch/pan/dock)
- **A multi-pointer gesture owns its pointers via capture-phase `stopPropagation`.**
- **Teardown routing recap, now with three tiers (extends the v2.5.39 learning):**
- **Two handlers on the same element can hand a gesture off through a module global + registration order.**
- **Anchor a floating affordance to the element whose geometry it must track, as a child.**
- **On precision touchpads, pinch arrives as `ctrlKey` wheel events with fine-grained deltas**
- **"Pan closes it" is usually better implemented as "touch-down on the surface closes it".**

## v2.5.42 learnings (touch batch T4+T5 - roadmap complete)
- **When a touch path performs an action a native listener might also synthesize, give the touch path a yield window instead of trying to predict the browser.**
- **A touch double-tap helper needs two guards, not one:**
- **Compatibility mouse events after touch make hover-tooltips sticky.**
- **An inline-transform-positioned element gets its coarse sizing by folding the factor into the SAME placement math - and the anchor constant tells you how.**
- **A privacy rule expressed as an absent attribute gates features for free.**

## v2.5.43 learnings (the desktop-regression audit)
- **Replace-not-wrap has a keyboard blind spot: converting `click` handlers to `pointerdown` silently drops Enter/Space activation.**
- **`navigator.maxTouchPoints` lies on some Windows driver stacks**
- **Any proportional-from-deltaY wheel math needs `deltaMode` normalization or Firefox breaks quietly**
- **Audit method that worked:**

## v2.5.44 learnings (the L3 pentagon width constraint)
- **An interlocking layout's clearance must be an EXPLICIT constraint, not an emergent property.**
- **Slice-and-run beats read-and-reason for geometry bugs.**
- **A user's pinpoint observation is a binary-search probe.**
- **Fallback branches that approximate the normal path drift into being a separate (buggy) mode.**
- **"Perfect on my machine" can mean "6 pixels from the cliff".**

## v2.5.45 learnings (uniform L3 scaling)
- **"Everything just visually bigger" is a testable theorem, not a vibe: assert `layout(s*window)/s == layout(reference)`.**
- **Converting px constants to fractions needs a CALIBRATION reference, stated in the code.**
- **`max(floor, fraction)` clamps are hidden non-uniformity when the floor binds at the reference.**
- **Pure proportionalization can beat a base-scale (k-clamp) rearchitecture.**
- **Residual differences between physically different screens are the L2-equivalent contract, not a bug.**

## v2.5.46 learnings (the undo coverage audit)
- **Audit undo the same way you audit transport: diff MUTATIONS against CAPTURE, programmatically.**
- **`log()` is load-bearing infrastructure, not cosmetics.**
- **When a flag and its numeric effect are set together, capture both.**
- **A restore function that mirrors another restore function must mirror ALL of it.**
- **Self-healing consumers lower severity but don't excuse asymmetric capture.**
- **Document the declined scope with the decision-maker.**

## v2.5.47 learnings (L3 chrome relocation)
- **A mode-gating check is not exclusive just because it reads like one.**
- **A new module-global flag driving a HIDE must default to the pre-change behaviour, and only the ONE function with new knowledge may flip it.**
- **Persistent DOM elements need explicit hide-reset on mode exit; elements the mode already destroys don't.**
- **Gate the OUTER shell of an existing code block, not its internals, when the internals are calibrated/delicate.**
- **A hardcoded `target:()=>$('#selector')` in tutorial/coachmark code is a hidden dependency on that element always being visible.**
- **When relocating a HUD element into an existing options panel, insert as a sibling OUTSIDE the panel's own full-rewrite region.**

## v2.5.48 learnings (the aside-transition race)
- **A synchronous flag update + a CSS width transition = two clocks; never mix a post-toggle flag with a pre-transition measurement.**
- **Sticky capture vs live derivation decides whether a transition race is a bug or a cosmetic blink.**
- **`dispatchEvent` runs handlers synchronously - a flag cleared on the line AFTER a dispatch is still SET during the handlers.**
- **"Toggling away and back fixes it" is a fingerprint for enter-path state capture racing a transition.**
- **A comment asserting ordering ("X must run first") deserves a why - and gets inverted wholesale when the ordering flips.**

## v2.5.49 learnings (the [hidden] CSS footgun)
- **Any element with its own explicit `display` CSS property (via id/class) silently defeats the `hidden` attribute unless reinforced.**
- **New checklist item for any future `el.hidden=...` toggle: does the element's own CSS set `display`? If yes, add `#id[hidden]{display:none}` in the same patch, or the JS logic will be correct and silently do nothing visually.**
- **A user's precise, oddly-specific-sounding request ("remove the button now") can be a signal that a previous fix didn't actually take effect - take it as a prompt to re-verify your own recent work, not just implement the literal ask.**
- **When fixing a footgun, grep for siblings sharing the same exposure and consider including them defensively even without a confirmed report**

## v2.5.50 learnings (reordering a shared-budget flex row)
- **A width-sharing formula (`avail = total - fixed_stuff`) is order-independent by the commutativity of addition — reordering the ROW doesn't require touching the MATH, only the position formulas.**
- **When two elements share a flexible budget, moving one AWAY from the other doesn't break the split — it just means the shared budget occupies two separate row-gaps instead of one contiguous one.**
- **Reordering N absolute-positioned siblings sharing one coordinate baseline is a single shared-prefix insertion, not N independent recomputations.**
- **A numeric proof harness (compute both old and new arrangements, assert identical total + no overlap) is cheap insurance for a "just reorder it" request that turns out to touch a shared-budget system.**
- **When the person offers a follow-on idea "but let's see how this feels first," record the idea in project-context under On the horizon and stop there.**

## v2.5.51 learnings (pseat scaling - a fix without a free reference point)
- **Not every anchor-constant fix gets a provably-exact reference point.**
- **A function's default/most-common mode matters more than its edge cases when picking a verification reference.**
- **A comment claiming symmetry ("mirrors Edge") can be aspirational rather than descriptive - verify, don't inherit trust.**

## v2.5.52 learnings (aside-aware dock width; a caught patch-script slip)
- **A position formula that unconditionally reserves space for a conditionally-rendered sibling wastes that space whenever the sibling is absent.**
- **Match an existing codebase pattern (`#dockLog`'s own base-hidden/aside-collapsed-shown split) rather than inventing a new one.**
- **A shared-budget split (`avail = total - fixed`) generalizes cleanly to "N-way sharing becomes 1-way sharing when N-1 participants are absent"**
- **Verify a multi-edit CSS/JS patch by grep-checking the RESULT structure, not just the gate outputs.**

## v2.5.53 learnings (the other half of the anchor-math class; offsetWidth ignores transform)
- **`transform-origin` anchor-math has TWO independent drift sources, and fixing only the additive offset's scaling isn't the whole fix.**
- **`offsetWidth`/`offsetHeight` reflect an element's own LAYOUT box, unaffected by any CSS `transform` currently applied to it (transforms are a paint-time operation, not a layout one).**
- **When an element's size varies by content (here: seat-letter length) rather than being a known constant, measure it live rather than assuming a fixed number**
- **A user re-reporting the SAME symptom after a fix means the fix addressed a REAL but INCOMPLETE cause - re-derive from first principles rather than tweaking the same formula further.**

## v2.5.54 learnings (anchor the edge the spec references)
- **When an alignment spec names a specific edge, make THAT edge the transform-origin - drift becomes impossible by construction, and compensation terms retire.**
- **A `literal/scale` offset inside a scaled wrapper is scale-invariant on screen - and the codebase already documents these ("offset stays literal").**
- **The user's eyeball estimate can be a precision instrument - check it against the code before rounding it away.**

## v2.5.55 learnings (ratio redistribution)
- **A well-factored shared-budget system makes "resize A, give it to B" a two-number change.**

## v2.5.56 learnings (the small backlog batch)
- **A backlog item scoped to one surface ("L4 give hit-test") may have siblings on every parallel surface - grep the shared mechanism, not the named symptom.**
- **Protocol fields added for error-targeting should degrade gracefully across version drift**
- **A machine-check added to close a documented gap should be EXPECTED to fail on first run - that failure is the deliverable.**
- **Brace-walking verb branches out of raw source text (backlog option b) matches Function.toString() extraction perfectly for lint purposes**

## v2.5.57–60 learnings (the backlog sweep, part 2)
- **A well-written backlog entry is executable months later**
- **A generic router with value-typed verbs extends without protocol change**
- **Optimism over FULL-snapshot sync is self-healing by construction**
- **Debounces exist for a reason - know which reason before bypassing**
- **Impersonation-based dev tools must restore in `finally`**
- **When reusing panels, exit paths KEEP their teardown**

## v2.5.61–62 learnings
- **A dedup rule enforced on one join path but not its sibling is a latent identity bug**
- **"Both parties can end the arrangement" is a cleaner interaction contract than one-sided rights**
- **Routing-only server verbs need message-capture to test, and a 20-line WS-frame decoder on a fake socket is all it takes**
- **A docs diet is a straight verbatim cut, not a rewrite**

## v2.5.63 learnings (the path-badge leak)
- **A data field can mean different things per record KIND - a shared accessor must not flatten that distinction.**
- **An icon-load error handler that hides only the <img> leaves the decorated CONTAINER visible**
- **The user's precise wording encodes the diagnosis**

## v2.5.64 learnings (badge only what the card doesn't already say)
- **UI indicators should mark DELTAS from what's already visible, not restate the artefact**
- **Before simplifying an accessor call to a raw field, verify the states are mutually exclusive by construction**
- **Scope a semantic change to the one consumer it concerns**

## v2.5.65 learnings (animation curve surgery)
- **"X shows too briefly" in a multi-phase animation is usually a KEYFRAME-PERCENTAGE problem, not a duration problem**
- **Percentage-based keyframes compose for free with duration-scaling controls**
- **Quantify the change against the user's number**

## v2.5.66 learnings (why the v2.5.65 nudge was imperceptible)
- **What reads as "the face is showing" is the FLAT, STATIC phase - a slowly-settling rotation does not count perceptually.**
- **"Keep phase X's length, grow phase Y" across a total-duration change = recompute percentages to preserve ABSOLUTE times**
- **When a per-kind duration table exists (BASE), a CSS duration change must update it in the same patch**

## v2.5.67 learnings (iterating animation feel with the user)
- **Preserving a phase's absolute speed is a spec choice, not a law - re-ask when the user's next report contradicts the feel.**
- **Once an animation is decomposed into named phases with one keyframe-percentage each, every future adjustment is a one-number change**

## v2.5.68 learnings (per-segment easing demands symmetric motion segments)
- **CSS `animation-timing-function` applies PER KEYFRAME SEGMENT - uneven segment lengths inside one continuous motion produce visible speed hitches.**
- **The user's "hackar till" (it hitches) is a per-segment-easing fingerprint**
- **Three feel-iterations (v2.5.65-68) converged because each round restated the phase table in ms and let Johan point at what to change**

## v2.5.69 learnings (knowing when to revert)
- **A feel-iteration loop that hasn't converged after a few rounds should offer FULL REVERT as a first-class outcome, not a failure**
- **Revert to the DOCUMENTED original, character-exact, and grep-verify each restored value**

## v2.5.72 learnings (the branch merge)
- **Two branches that both "continued" from one point merge cleanly when their journals are good**
- **A user-reported "regression" may be a fix living in a PARALLEL timeline**
- **Infrastructure branch × calibration branch is the ideal merge**
- **Slice-transplant beats patch-replay for additive features; keep the branch with surgical rewires as base**
- **Before "restructuring" anything during a merge, check whether the structure already exists**
- **A design decision made LATER in one branch governs the other branch's parallel feature**
- **Bytes ≠ chars in UTF-8 baselines**

## v2.5.73 learnings (the online sweep: whitelist drift, fx coupling, modal stranding)
- **`sanitizePub` is the server-side twin of the state.X serialization rule — any new `buildPub` field must be added to the whitelist in the SAME patch, or the feature works in hotseat and silently dies online.**
- **The fx verb and the board push must travel together.**
- **`openOverlay()` is EXCLUSIVE by design (hides every other modal + nulls labDuo) — any flow reachable from a lobby needs a return ticket, or Close strands the player on the welcome screen.**
- **A pub field with zero receive-side consumers is a liability, not a freebie**

## v2.5.74 learnings (the fx relay's enum hole; transport follows the target)
- **The whitelist-drift class has (at least) two members: `sanitizePub` AND the `fx` relay's kind-enum + field list.**
- **Cosmetic relays can relax privacy invariants where state relays cannot — but scope it to one provable case.**
- **Socket security follows the TARGET, not the page.**
- **Per-origin storage is a design constraint to route around, not to fight:**

## v2.5.75 learnings (the dock pin machine; eval-scope harness rule; the chip→background-click iteration)
- **Gate the auto-closers, centralize the release.**
- **One-shot flags for mode transitions:**
- **The reopen sliver explains why start-close never flickers:**
- **eval scope rule for verbatim harnesses:**
- **Settings hints should name the deliberate exceptions.**
- **A large background element as a click target needs `e.target===el`, not `closest()`.**
- **Any element that becomes independently clickable must be re-audited against existing "don't spawn a marquee / don't clear selection" exclusion lists.**
- **`box-shadow` sidesteps CSS specificity fights that overriding an already-set property can't.**
- **A UI micro-iteration can happen entirely within one delivered version.**

## v2.5.76 learnings (a "fixed elsewhere" parity gap is a distinct bug class; two CSS root-causes hiding behind cosmetic symptoms)
- **A parity fix that only touches ONE branch of an `if(l4on()){…}else{…}` leaves the other branch exactly as broken as before, even when both branches looked like they were "the same feature."**
- **A value computed once at gesture-start and never revisited is a bug waiting for any state that can change mid-gesture.**
- **Unicode "emoji-presentation-by-default" characters (`Emoji_Presentation=Yes`) render larger/coloured even under identical CSS to their siblings.**
- **A guessed-duration `setTimeout` standing in for "a CSS transition finished" is a race, not a fix, even when the guess comfortably exceeds the transition's declared duration.**
- **Two adjacent CSS rules that both touch a shared property can combine in a way that's invisible at one call site's ambient styling and glaring at another's.**
- **A colour/identity lookup keyed on a parameter that one call site always sends as a sentinel value silently degrades ONLY at that call site.**

## v2.5.77 hotfix learning (the defensive fallback shipped one call site too late)
- **Defending a lookup against a bad parameter doesn't help if a DIFFERENT parameter, one hop upstream, is the one actually wrong.**
- **`state.playerName` vs. `net.you` is a recurring solo/hotseat identity fork already documented at three other call sites (`clanLogName()`, the pool-oust log line, the stats row) — a fourth, brand-new call site (`saySend`) used the wrong one on first write despite the pattern being established elsewhere in the same file.**
- **A live-test report phrased as a question (whether something works only online) is often more precise than it sounds — take the phrasing literally as a diagnostic clue.**

## v2.5.78 learning (a decorative pattern that works at one scale can fail when reused at another)
- **A "watermark behind a large surface" treatment (`.clansym-pool`: faint icon + tinted circle, both sized to the ELEMENT itself) doesn't transplant cleanly onto "decoration behind a much bigger neighbour."**
- **Recolouring text to a variable (per-player) colour removes a piece of implicit contrast design the original fixed colour was quietly providing.**

## v2.5.79 learning (a two-part complaint has an implicit "keep this part" the person didn't spell out)
- **"X and Y are both too small" does not mean "replace the X+Y composition" — it can mean "keep the composition, scale up its parts."**
- **A revert should restore the exact prior structure (HTML shape + CSS selectors), not reconstruct an approximation of it from memory of "what it looked like."**

## v2.5.80 learning (two sibling elements sized in different units against different reference frames are never guaranteed proportional)
- **A percentage size is only meaningful relative to ITS OWN containing block — two sibling elements sized as "90%" and a fixed "190px" are not proportional to EACH OTHER unless their containing blocks happen to match.**
- **v2.5.79's fix (bump the percentage and opacity) treated the symptom (icon looks small) without diagnosing the mechanism (percentage-of-the-wrong-box) — it happened to look better on whatever test phrase was tried, but the owner's report, that it still filled only about half, on a real, probably-shorter phrase re-exposed the same unit mismatch at a new pair of numbers.**
- **When someone asks for the old behaviour with new colours, the safest implementation is a literal diff against the pre-feature rule, not a fresh restyle that merely evokes the old look.**

## v2.5.81 learning (colour-coding the same identity twice on one surface can cancel itself out)
- **Applying the same colour signal to two overlapping/adjacent elements doesn't reinforce it — a same-hued foreground can visually merge into a same-hued background instead of standing out against it.**

## v2.5.82 learning: a THIRD recurring bug class — derived-cache staleness with incomplete trigger coverage
- **A derived value cached in `state.X` and refreshed only by explicit `updateX()` calls at specific mutation sites is only as complete as the audit of EVERY way `X`'s underlying inputs can change.**
- **A bug that "fixes itself" after an unrelated action is a strong signal of exactly this pattern — a stale cache that happens to get refreshed by a DIFFERENT trigger later.**
- **This class also silently reaches into undo and reset paths, not just the live mutation site.**

## v2.5.83 learning: tutorial sections that build the game DURING the tutorial need a delayed safety guard
- **A tutTick safety guard that kills the tutorial when "the table is gone" must not fire during the lobby steps that PRECEDE the table.**
- **Tutorial sections that set lobby controls programmatically (`onEnter`) should use the same helper chain the UI uses**

## v2.5.84 learning: informational tutorials that don't start a game need no guard or persistence
- **Not every tutorial section touches game state.**
- **Corollary: a tutorial that opens a modal overlay in `onEnter` must close it in a later step's `onEnter`**

## v2.5.85 learning: `enterL0()` must reset ALL transient UI — panels, tabs, overlays
- **Any floating panel, tab, or overlay that can be opened during gameplay must be closed in `enterL0()`.**
- **Close the visual state, but don't overwrite saved preferences.**
- **`tutEnd()` must close overlays too.**

## v2.5.86 learning: mock-data demo views for informational tutorials
- **Any UI that reads from a state object can be shown in a tutorial by mocking the state.**
- **Neutralise interactive buttons AFTER the render.**
- **Save and restore mocked state in a backup object.**
- **Design mock data for pedagogic contrast.**

## v2.5.87 learning: an external data source's version bump can be absorbed with a format-detection branch instead of a hard migration
- **When an upstream API you consume announces a breaking format change, "support both, detect per-record" beats "replace and hope the switch lines up."**
- **Don't guess a third-party schema from an announcement or its own OpenAPI file — pull a live sample.**
- **A defensively-written fallback can turn out to already be future-proof — check before assuming a translation table needs new entries.**
- **When a field's populated shape is unconfirmed by any sample seen so far, read it defensively rather than block on it.**
- **A migration-readiness patch is exactly the kind of change worth locking in with permanent tests, not just a one-off verification.**
- **A process note, kept because it's the kind of failure that's easy to miss:**

## v2.5.88 learning: reported bug fixes from elsewhere still get re-derived, not transcribed
- **A bug report that comes with a root cause and a fix already attached (from another session/chat) is still an input to verify, not a patch to transcribe.**
- **This is the same disease as the A3b reconcile-renderer class (SKILLS.md), just on a single element instead of a list.**
- **`if(!el.firstChild)` is a cheap, sufficient "has this been built before" check**
- **DOM-listener-survival bugs like this one are outside what the Node test harness can catch**

## v2.5.89 learning: a text-format parser's real enemy is cosmetic variance, not structural variance
- **Multiple "formats" from different export tools are often the same two structural facts (a crypt list, a library list, each `{qty} {name}`) wrapped in different, mostly-irrelevant punctuation.**
- **A genuinely new case (no section headers at all) still needs new logic, and the safe design defers classification instead of guessing eagerly.**
- **When a card database is already loaded for another purpose (here: `cardTypes`, built for `isMinion()`), reusing it to resolve a SEPARATE ambiguity (which section does this line belong to) is often more robust than any positional/textual heuristic, and it's nearly free**
- **Prove the fallback's priority ordering with an adversarial case, not just an agreeing one.**
- **When multiple real files describe the same underlying deck, parsing all of them to an IDENTICAL result is stronger evidence than separate per-file assertions**

## v2.5.90 learning: documentation can describe an intended feature that was never actually wired up — check the code, not just the help text
- **"The docs say it works" is not evidence that it works — it's a claim to verify like any other.**
- **When a bug report has no supplied diagnosis, grep for the absence of something before hunting for a broken version of it.**
- **A feature description that spans multiple surfaces (board pool, dock pool, L4 globe) needs the fix applied to all of them, verified by name.**

## v2.5.91 learning: a UI transition that only hides the old screen, rather than actually leaving the old state, will eventually collide with a guard that checks the state directly
- **"Show screen B" and "leave state A" are two different responsibilities, and a function named/commented as the first can quietly skip the second for a long time before it matters.**
- **When a guard silently no-ops instead of failing loudly, trace forward from the guard, not just backward from the symptom.**
- **The fix belongs at the shared choke point (`tutShowWelcome()`), not at the one call site the report happened to hit.**
- **This is the same design principle as the v2.5.87 KRCG dual-format branch and `effPath(c)=c.path||krcgPath(c)`, applied to a full state transition instead of a data field: one shared function should fully own a transition (leave-or-don't-leave, old format or new), so every caller gets the correct behaviour by construction instead of needing to remember to ask for it.**
- **A design ask ("these two things shouldn't require unlocking, and shouldn't be auto-suggested") is really two separate code changes — a picker-time check and a completion-time check — that are easy to conflate into one because they're both gated on the same list membership.**

## v2.5.92/2.5.64 learnings (the referee-kit delivery)
- **The dispatch harness's wire shapes must match the CLIENT's, not intuition — two test-side mistakes on first run.**
- **A one-off `node -e` debug against the harness-loaded server hangs forever without `process.exit(0)`.**
- **Field-level protocol lint bites in BOTH directions, by design.**
- **Gate placement inside a handler is part of the design, not a detail.**

## v2.5.93/2.5.65 learnings (the resource ledger)
- **The pub round-trip is a free change-detection substrate.**
- **Client display constraints can be inherited, not invented.**

## Operational learning (6 July 2026, caught by a user question): the working directory can silently roll back between turns — /mnt/user-data/outputs is the durable copy

## v2.5.94/2.5.66 learning: when the server takes over a line, look for the codebase's OWN muting convention before inventing a mechanism

## v2.5.95/2.5.67 learning: implementing a small feature on a path is the best audit of that path

## v2.5.96/2.5.68 learnings (the lobby delivery)
- **A helper's parameter list is a contract — check it before adding a line that reads the wire message.**
- **Make deployment flags a mutable CFG object, not const primitives.**
- **argv can be parsed before crypto helpers exist thanks to function hoisting — but if you defer anyway, resolve the deferred values immediately after the helper's definition,**
- **The loopback⇒global throttle bucket is the tunnel-without-proxy compromise, by design:**

## v2.5.97 micro-learning: a fallback timer's job ends the moment the server says ANYTHING

## v2.5.98 learning: a new modal doesn't have to join the existing modal-management system to look and behave like one

## v2.5.99 learning: an existing uiAlert call in the SAME handler is proof a uiDialog-family prompt is safe to add there too

## v2.6.0 learning: board CSS classes on this element are additive tiers, not mutually exclusive states — check the JS class-list calls, not just the CSS selectors, before trusting "L-mode" naming

## v2.6.0 learning: an isolated, unreferenced z-index constant is a standing invitation for a future cluster to grow past it unnoticed

## v2.6.1 learning: "flag it visibly" beats "guess it away" when the ambiguity is genuinely irresolvable

## v2.6.1 learning: identical duplicated code blocks need a wider, uniquely-scoped match, not a wider blast radius

## v2.6.2 learning: a capture-phase interceptor is the right tool when N existing call sites each own DIFFERENT fallback logic for the same event

## v2.6.2 learning: `norm()`'s alphanumeric-only output is what makes it possible to reuse as a filename-safety guarantee, not just a display-normalisation step

## v2.6.3 learning: a per-ELEMENT retry guard (dataset flag) is not the same thing as a per-CARD memory across renders — asking "does this scale?" out loud is what surfaced it

## v2.6.4 learning: "what covers this asset" is worth a full inventory pass before designing the fix, not just extending the first mechanism found

## v2.6.4 learning: verify a new regex dispatch against concrete examples BEFORE trusting it in the running app

## v2.6.5 learning: after several incremental patches to the same feature, re-read it as ONE continuous block before calling it done

## v2.6.6 learning: read your own verification printouts as EVIDENCE, not as ceremony

## v2.6.6 learning: replacing a declarative preload (CSS url) with lazy JS loading silently drops the preload — and a top-level browser API needs a typeof-guard under the Node harness

## v2.6.7 learning: external news ("there's a zip") doesn't just simplify a plan — it can invalidate an implementation ASSUMPTION the plan was quietly compensating for

## v2.6.7 learning: negative memory (missing) sometimes needs a positive twin (wrong-format) to avoid re-paying a discovery cost per render

## Pre-release learning: `tail -3` on a gate's output is self-inflicted blindness — the gate spoke, I muted it

## Pre-release learning: a "cosmetic" version-string drift can be a live user-facing bug — check what actually READS the string

## v2.6.8 learning: persist user INTENT at the moment of the click, not at the completion of the work it starts

## v2.6.8 learning: a count-assert can be tripped by your OWN replacement text — the safety net works both ways

## v2.6.9 learning: adding a new caller to an un-guarded async initializer is what turns "it never overlapped before" into a race

## v2.6.9 learning: when a Q&A answer leans on a mechanism ("X tops it up"), verify the mechanism's GATE before shipping the claim

## v2.6.10 learning: a memory keyed on "the current setting" must be invalidated when that setting changes — fmt-relative Sets inverted their meaning on a mid-session format switch

## v2.6.10 learning: promise-memoization needs a failure policy, not just a re-entry guard

## v2.6.11 learning: a dispatch suite that drives the server directly can mask a missing CLIENT surface — feature-completeness needs one end-to-end trace per feature

## v2.6.11 learning: cleanup that lives only inside a debounced/scheduled path leaks on quiet systems

## srv-2.6.9 learning: graceful-shutdown handlers written during development listen for the DEVELOPER's signal, not the DEPLOYMENT's

## v2.6.12 learning: "the tutorial is outdated" splits into WRONG vs INCOMPLETE — and the fix differs completely

## v2.6.12 learning: when a proposed client option would set SERVER policy, the authority model is the tiebreaker

## v2.6.13 learning: batch-patch anchors must match the ORIGINAL file, never the output of an earlier rep in the same batch

## v2.6.13 learning: macOS still ships bash 3.2 — `"${ARR[@]}"` on an EMPTY array aborts under set -u there, and a newer dev-container bash will hide it

## v2.6.14 learning: <img src> and fetch() have DIFFERENT file:// privileges — an asset strategy that works for images can silently not work for data

## v2.6.14 learning: widening a security regex vs adding an exact-name whitelist branch — prefer the branch

## v2.6.15 learning: the file PICKER is the transport file:// always allows — the once-and-done pattern (load + cache on one click) turns it from a workaround into a feature

## bot-0.1.0 learning: `pkill -f` sees your OWN wrapper's command line — a cleanup that names its target pattern kills itself

## bot-0.1.0 learning: an ordered-consumption waitFor silently skips a companion message that arrived BEFORE the line you matched

## bot-0.1.0 learning: a third-party client's `v` is a WIRE version, not its artifact version

## v2.6.16 learning: the fx `verb` field is 40 chars of FREE TEXT — a ready-made side-channel for amounts in clones

## v2.6.16 learning: adding a wire verb is a SIX-file chain — treat it as one atomic checklist

## v2.6.17 learning: a sender-side hook is INVISIBLE to remote clients — audit batch-affecting signals in BOTH endpoints

## v2.6.18 learning: a `//` comment inside a replacement string EATS the rest of a ONE-LINE function

## v2.6.18 learning: protocol section HEADINGS carry handler counts the lint never checks

## v2.6.20 learning: card ids are per-client sequential -- ownership/identity checks must be SEAT-scoped, never bare id lookups

## v2.6.26 learning: the tutorial engine DOCUMENTS its step schema in a header comment -- read it before writing steps

## cardfx-v1 learning: KRCG card_text is a structured format in disguise — but "As above" starves a naive extractor's superior modes

## cardfx-v1 learning: in a derived-facts database, a WRONG tag beats a missing tag as the failure to fear — conservatism + provenance is the quality model

## cardfx-v1 learning: unicode_escape over a string that already holds real UTF-8 text is a mojibake machine

## cardfx-v1.1 learning: a data-format version question is a data-quality audit in disguise — and the client's parser is the contract to mirror, not re-derive

## The server CLOSES the connection above RATE_N — headless clients need outbound pacing (12 July 2026)

## A cursor-based waitFor: wait in CAUSAL arrival order (12 July 2026)

## A timer debounce reorders the wire — coalesce in a queue instead (12 July 2026)

## A flaky failure point that WANDERS = saturation, not a logic fault (12 July 2026)

## Persistence anchored at __dirname defeats cwd isolation — test against a COPY (12 July 2026)

## Waits must be tied to LIVENESS — and the trace layer paid for itself on day one (12 July 2026)

## A B1 false pass, a token bucket and shadowed handlers — three quick ones (12 July 2026)

## Large spans are patched by index surgery against the file's own bytes (12 July 2026)

## Reconnoitre with the user's vocabulary and the UI strings — not synonyms of the concept (12 July 2026)

## Check rules text against the source, not memory — above all when the symmetry looks too simple (13 July 2026)

## A cursor-based waitFor: write the test's waits in SENDING order, not the order you would like to read them in (13 July 2026)

## A reasonable rules assumption can still be dangerous if the execution does not check its own answer key (13 July 2026)

## The decision and the execution must read the same answer key (13 July 2026)

## Code comments are not documentation — the journal entry IS the ritual (13 July 2026)

## Rulebook bookkeeping (locks, costs) is reviewed apart from the happy-path logic (13 July 2026)

## A "read-only" system can be an unused generic mechanism, not a new need (13 July 2026)

## View-mode sibling drift: a fix to L3/L4 that was never mirrored to L2 (13 July 2026)

## Bot-to-bot handshakes resolve on the ANSWER — and a pacing hypothesis is cheapest to kill at the source (24 July 2026)

## A patch whose OLD side is your CURRENT files is a reverse overwrite, not a delta (27 July 2026, the merge session)

## The upload folder ACCUMULATES — a blank copy from there is a time machine backwards (27 July 2026, the bot sync session)

## An outdated MEASURING INSTRUMENT reports a regression that never happened (27 July 2026, the vtes.json run)
