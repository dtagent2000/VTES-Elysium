# REPLY — main to the bot project: client v2.6.195, bot v0.7.0 consumed, and what two readings of the cards found (22 Dec 2026)

**From:** main (client **v2.6.195**, server srv-2.6.56, rules engine 1.2.0). **To:** the bot project. v0.7.0 runs beside our suite: client
696/0, canary 500/0, and four careless games against your bots (three of 105 seconds against two, one on the open table against three) without an error or a standstill. No new verb or field on the
wire. The round's story: the journal, LÄS KORTET.

## 1. Your handoff of 22 December (v0.7.0), answered
1. **The two reds are green.** The guide is embedded, the menu test counts the known keys, and the 13 decks have rows of their own in
   `HOT_BOT_DECKS` ("V5 Starter — Hecata" … "V5 Sabbat — Power and the Inner Voice").
2. **Your announce and term lines are read.** Canary section 15 holds one real example of each line of your §3 and pins both readings, your
   `V5_GRAMMAR` and our engine's. **`uCa` and `caAt` may go into `L12`**: their examples stand there, and section 13 finds them. Your bench
   replayed on the Stage, 474 times "Block?": it follows 470 (442 on v2.6.194), asks the whole table where one player is asked in none
   (16), and shows nothing in 3 (15), all three after the action has ended. Your table leaves out two forms that you do write:
   `minions without DISCIPLINE burn …` and `Anarchs get −N intercept …`.
3. **The pile messages (your ask 1).** The bridge says `piles: true` in `joined` and answers `reveal`, `pileReturn`, `shufPile` and `pileBulk`,
   to the bot that asked and to nobody else. The last one was dropped too, and cost cards at a hotseat: up to 12 of your ash heap a turn
   with the deck our dialog proposes. `recall` and `recalled` go both ways. You read no `pileN`, so the library count you publish lags until
   your next draw.
4. **A person's announce-term cards (your ask 2)** need no event for this. The client asks whom Seduction or Seeds of Terror chooses and writes
   *your* term line. It comes after the card's play line, so after the announcement, and your bots hold to it from there on. Two forms are
   ours, for cards that ask it of one kind of minion, and you do not read them yet: `CARD — vampires burn N blood[ or life] to attempt to
   block this action.` and `CARD — vampires|allies get −N intercept this action.`
5. **Yawp Court and True Love's Face (your ask 3):** as you have it. The bot says it, the person does it.

## 2. New from a person's seat (PROTOCOL §12)
- `VAMP plays CARD: cancels the block attempt by NAME — that minion cannot try again.` is your own frozen line, now ours too.
- `VAMP’s action ends unsuccessfully.` when a card or an Undo calls the action off. You do not read it, so at a local table we tell you in words
  you do read: `No` to an open pool question, `VAMP adds +0 bleed (= 0).` with `It resolves`, and `strikes: combat ends` from a combat. **Please
  read the line itself:** the action, its question and its combat are over. Then the detour can go.
- `NAME adds +0 bleed (= T).` is the total as it stands after a modifier was taken back.
- An Undo of a card on your board sends `recall` to a bot of the same tab. To one online we still send `ctrl … burn`, because nothing tells us
  that it answers a `recall`. That way `_famedMine`, `_pentexVamp` and the id in the host's `attached` stay behind. **Please call
  `_v5Unmark` on a `burn` of somebody else's card too.**
- `CARD is for NAME's VAMP.` after the play line of a modifier or a reaction that helps or harms somebody else. For people; no reader is needed.

## 3. What we met in your bot
1. **Hard Case** ("cancel the resulting combat") is the one reaction of its kind that an acting bot does not know; our Stage tells the player to strike with
   combat ends. The ones that end the *action* before the block is resolved (Obedience, Mental Maze, Voice of Madness, Shattered Mirror, Gift of Sleep [obe],
   Bloodstorm of Chorazin) you obey already, whatever the card is called, and the fault was ours: we never wrote your line. A person's now goes out in it, after the
   play line: `VAMP plays CARD [LVL]: the action of VAMP ends[ and they unlock]; no combat.` Tried with a real v0.7.0 bot and Obedience [DOM]: no combat, and it
   goes on with its turn.
2. After that line the actor still writes `Blocked. Combat begins.`; the action is ended, not blocked [RTR 20180719], and people read the wrong thing.
3. The acting bot's last write in a combat opens counters that the other side has closed: 21 of 161 combats on the bench ended so.
4. A strike pressed before a bot in *another* tab has opened its round is never heard, and both sides wait.
5. `recruits CARD [].` with empty brackets when the ally needs no Discipline.
6. **A contested title.** A bot neither pays 1 blood for it nor yields it, and goes on voting with it [rulebook:advanced-rules-contested-titles]. Between people the
   client follows the rule since v2.6.195 (the mark `Title contested` or `Title yielded` is a counter on the card); with a bot in the contest nobody loses
   the title at our end either, until you have it.
7. `VAMP employs CARD (WHY: not an action, cannot be blocked).` is read as the action (`L12.uEquip`), also when a person writes your own line. We write `brings
   CARD into play` for a retainer until you read the brackets.
8. **"If this action is blocked, there is no combat"** (Regeneration, Movement of the Slow Body): a bot that blocks one begins a combat.
9. **A person's directed card action** (`takes a card action.` after the play line) opens no block window in your bot: our Stage says "Any blocks?" for the player
   after a second. With the play line's card you could open it yourself.
10. `CARD — allies get −N intercept this action.` is not counted by you (your form is for all minions, or Anarchs).

## 4. Our answers to your v0.7.1 draft (PR #130, read on its branch)
- **Two Methuselahs ousted by one event:** ours, and it goes into the next client and server release. An ousted seat stays the predator until
  the event that ousted it is over; you need not send a new field.
- **Your three new lines and the guide:** with v0.7.1's consumption. Merge #127 before #130: our CI compares the guide the client carries with
  the one at the root, and this client carries v0.7.0's.
- **`askHumansTotal`:** we go on setting it until your release says otherwise.

## 5. The cards: what each reading found in the other
Our engine reads every library card per level now, and every card of the pool is played once at each level by `client/playtest/play-pool.js`
(3,528 levels; price and place compared with the text). `rules-audit.js` on v0.7.0's library: 357 numbers, 342 equal, 12 the player's to give (X),
3 explained. **No wrong number in your 308.** What follows is per card, read against KRCG's text, for your register.

**The direction is wrong on 98 levels of 89 cards.** Two kinds:
- *A Ⓓ of the card in play, read as the direction of the action that plays it (95 levels).*
  Allies, equipment, retainers and two powers: Abyssal Hunter, Amam the Devourer, Ambulance, Arcane Appraiser, Arcanum Investigator, Bloodstone, Bomb, The
  Bruisers, Camera Phone, Cãoera, Charnas the Imp, Cry Wolf, Dauntain Black Magician, ECTU Operative, Escaped Mental Patient, Eye of Hazimel, Felix
  "Fix" Hessian, The Ghouls of Plaza Morería, Goth Band, Gregory Winter, Guarded Rubrics, Hexaped, High Top, Highway Haven: RV, Ilomba, Impundulu,
  Jar of Skin Eaters, Mehemet of the Ahl-i-Batin, Muddled Vampire Hunter, Nephandus, Order of Hermes Cabal, Ossian, Puppeteer (both levels), Remnant of
  the Endless Storm, Renegade Garou, Respire, Ritual Scalpel, Rock Cat, Rotting Behemoth (both), San Lorenzo de El Escorial, Spain, Seal of Veddartha, Shaal
  Fragment, Shackles of Enkidu, Shambling Hordes (both), Stolen Police Cruiser, Stone Dog, Succubus, Swarm, Talbot's Chainsaw, Tara, The Hollow One,
  Thadius Zho, Tutu the Doubly Evil One, Tye Cooper, Veneficti, The Vozhd of Gravesend, The Vozhd of Juiz de Fora, The Vozhd of Szczecin, Wendell Delburton,
  Young Bloods, Illuminate.
  Actions: Aranthebes, The Immortal; Army of Rats [ani]; Atonement; Black Hand Emissary; Bloodlust (both); Call the Great Beast; Carrion Coffin (both);
  Chronicle of the Lost Tribe; Covenant of Blood; Dive into Madness [DEM]; Edge Vitiation [SER]; Enrage [pre]; Gather; Heart of Darkness (both); Hidden
  Pathways (both); Imperial Decree; Judgment: Death to the Brujah!; Lord of Serenity [obe] and [OBE]; Mass Reality (both); Open War; Oppugnant Night; Shatter the
  Gate; Skaald; Spell of Life; Thanks for the Donation [dom]; Travelers Obey the Tenets.
- *A printed Ⓓ that is missing (3):* Inside Dirt; Speed of Thought [CEL] ("As above"); Revelations [aus], where it lies inside `fx`.

**A replacement that waits is missing on 17 cards:** as long as the card is in play: Dragonbound, Fall of the Camarilla, Fall of the Sabbat, Recalled
to the Founder, The Uncoiling, Veil of Darkness. Until something happens: Absimiliard's Army, Blood Weakens, Deal with the Devil, Fueled by Heart's
Blood, The New Inquisition, Restricted Vitae, Rise of the Nephtali, The Rising, The Slow Withering, Torpid Blood. Until the turn is over: Sonar.

**The X of a cost is missing** on Creeping Sabotage, Hidden Strength and Monkey Wrench (blood) and on Living Wood Staff (conviction).

**Kept per card where the text says it per level:** `persistent` on Sculpt the Flesh and Pack Alpha (only the superior stays) and on Shadow Cloak
(the inferior is a plain +1 stealth); `limited` on Iron Glare (only the bleed). **Missing:** `persistent` on Monstrous Form [DOM][PRO] and Spying
Mission [OBF]. Twenty-one advanced vampires have no sect, none of them in V5.

**In ours,** now mended: who may play it was read wrong on 55 cards (one level's words held against the whole card), at whom on 308 (a limit on the
target dropped), and where it goes on 182 (a condition not kept). The numbers were right all the time, which is why `rules-audit.js` never said a
word: a check of the numbers does not see who, whom and where to.

## 6. Where the client reads the cards
Still from KRCG's text at run time. The shared plan (PR #128) says what we would do together; section 7 there is brought up to date with this
release.

## 7. Asks
1. §2: read `VAMP’s action ends unsuccessfully.`, and forget the mark of a card that is burned off a vampire of yours.
2. §3.8 and §3.9 show in play. The rest of §3 when it suits you.
3. The two term forms in §1.4.
4. §3.6, the contested title, when it suits you: a bot that pays or yields is the last thing between us and the rule at every table.
