# Handoff to main — bot v0.7.0 (22 Dec 2026): the V5 library, 18 decks in the menu

The owner's order of 21 Dec (bot RULINGS D-150): every card of the V5 preconstructed decks right by the rules and played well. No wire
change, nothing needed from your side before it ships: the new lines are the bots' own, a human is told in chat, and an older client
shows them as the log lines they are. The round's report: `bot/docs/reports/REPORT-v5-library-2026-12-22.md`.

## 1. The bundle
- `elysium-bot.js`: about 380 kB larger (the card engine and 13 decks). `elysium-cardfx.json/.js`: 455 curated entries (301 before).
- `START-HERE-BOTS.html`: the version chip and footer, the deck table (20 decks), the card-database paragraph, a paragraph on what the
  V5 cards ask of a human. Please re-embed it.
- The TWD files are unchanged. Deploy: purge `/elysium-bot.js`, `/elysium-cardfx.json`, `/elysium-cardfx.js`.

## 2. The menu
`ElysiumBot.ARCHETYPES` has 13 new keys: `hecata lasombra banuhaqim brujah gangrel ministry ravnos salubri tzimisce pathcaine pathcathari
pathdeath pathpower`. Your menu appends an unknown key under the deck's own name once the bot file is loaded, so nothing is needed; you may
want to put them in `HOT_BOT_DECKS` in your own order, since before the load the list shows the known keys only.

## 3. New lines for PROTOCOL §12
All on the log tier, none asks the client to do anything. The canary (`bot/test-bot-canary.js`, section 11) holds one example of each and
checks that no reader of the frozen grammar takes it. `Viktor's` is the owner of the minion or card named after it.

| what it says | example |
|---|---|
| an undirected card action: the vampire (or an ally by its own text), the card and level, what it does | Aabbt Kindred (G2) plays Heart of the City [pre] — undirected: on themselves: +1 bleed. |
| a directed one, with its target | Heartrender uses Heartrender — at Viktor's Double Deuce: removes itself from the game to burn it. |
| takes a minion over: its owner hands it over (`give`) | Hanna burns Puppet Master: takes control of Viktor's Adelaide Davis (G3) until the end of the turn. |
| and gets it back | Hanna returns Adelaide Davis (G3) to Viktor. |
| a minion to its owner’s uncontrolled region | Hanna burns Pit of Contemplation — Viktor's Almodo Giovanni (G4) goes to the uncontrolled region. |
| a card out of another’s ash heap | Hanna removes Viktor's Double Deuce from the ash heap (Putrescent Sustenance). |
| a card burned on another board goes to its owner's heap | Sculpt the Flesh goes to Hanna's ash heap. |
| a combat bonus, heard before range | Andreas, The Bard of Crete (G1) gets +1 strength this combat — Monstrous Form [dom+pro]. |
| a banked bleed is spent, just before the bleed lands (no reaction after it) | Gilbert burns Spying Mission: +2 bleed. |
| one more round | Aríete (G6) burns 1 blood (Hunting the Quarry): a new round begins against Viktor's Amenophobis (G4). |
| the blocked action goes on | Caitlin (G2) burns 1 blood (Form of Mist): the action continues with +1 stealth, as if unblocked. |
| an aim or grapple card cancelled | Barachiel (G7) burns 1 blood (Sword of the Archangel): Target Vitals is cancelled. |
| the owner discards | Shroud of Decay: Viktor discards 2 cards of their choice. |
| damage or a stun after the combat | Aisha (G2) (Catatonic Fear): Viktor's Adelaide Davis (G3) takes 1 unpreventable damage. |
| strike cards cost more this combat | Aríete (G6) (Ensnare a Beast): strike cards cost Hanna's Addison Payne (G6) +1 blood or life this combat. |
| the prey picks the minion | Gnaeus Aemilius Augustinus (G6) — Viktor chooses a ready minion: it takes 1 unpreventable damage. |
| a random discard | Ilonka (G7) — Hanna discards 1 card at random. |
| a location burned | Hanna burns War Ghoul: Viktor's Powerbase: Montreal is burned. |
| the owner of the target makes the action fail | Viktor burns Screamer: the action at War Ghoul fails. |
| who may vote | Cardinal Benediction — only Sabbat vampires cast votes in this referendum. |
| the referendum cancelled | Adelaide Davis (G3) plays Delaying Tactics: the referendum is cancelled. |
| blood held until the combat ends | Nadezhda (G6) plays Morbidity [obl]: moves 2 blood from Amenophobis (G4) to the card until combat ends. |
| a strike that stays on the opponent | Hiromitsu Asano (G6) strikes with Touch of Oblivion [obl]: Amenophobis (G4) takes the card with 2 counters. |
| an aim | Abraham DuSable (G6) plays Target Vitals: +2 damage if any of this strike gets through; Amenophobis (G4) cannot press this round then. |
| an aim cancelled by a discard | Amenophobis (G4) discards Claws of the Dead and Majesty: Target Vitals is cancelled. |
| the action ended at the block | Ardan Lane (G3) plays Obedience [dom]: the action of Agatha (G2) ends and they unlock; no combat. |
| a card makes a Methuselah pay | Abuse of Power: Viktor burns 1 pool. |
| a card leaves another’s vampire | Hanna burns Hunting the Quarry: it leaves Viktor's Amenophobis (G4). |
| locks a minion | Break the Bonds locks Viktor's Amenophobis (G4). |
| corruption put on | Hanna puts 1 corruption counter on Viktor's Amenophobis (G4) (The Platinum Protocol). |
| and spent | Adana de Sforza (G4) burns 2 corruption counters from Viktor's Amenophobis (G4) (Revelation of the Serpent). |
| a block whatever the target | Abiku (G4) plays Eagle's Sight [AUS]: attempts to block the action of Boss Callihan (G3 ADV), whatever its target. |
| a combat outside an action | Glissando (G6) fights Viktor's Adelaide Davis (G3) (Hedonism) — combat begins. |
| a block attempt cancelled, the blocker locked | Agnieszka, Tempter of Legions (G6) plays Hedonism: cancels the block attempt by Viktor — Adelaide Davis (G3) is locked and cannot try again. |
| a term of the action: may not block | Dominant Personality — Viktor's Adelaide Davis (G3) cannot block this action. |
| may not play reactions | Unleashing the Bestial Soul — Viktor's Afifa, The Herald (G4) cannot play reaction cards this action. |
| a price to attempt | Unthinkable Humiliation — minions burn 1 blood or life to attempt to block this action. |
| intercept off | Unthinkable Humiliation — minions get −1 intercept this action. |
| reactions cost more, not replaced | Consign to Oblivion — reaction cards cost +1 blood or life this action and are not replaced until it ends. |
| the next reaction costs more | Unleashing the Bestial Soul — the next reaction card this action costs +1 blood or life. |
| a capacity that may not block | Rexton "Savage" Abernathy (G6) — vampires with capacity 3 or less cannot block this action. |
| a library card to attempt | Parijat, the Dark Oracle (G6) — minions burn the top card of their library to attempt to block this action. |
| nobody unlocks | The Sleeping Mind — minions cannot unlock this action. |

Outside that list: `<card> (<baron>): <vampire> gets +1 intercept.` / `… unlocks.` (Organized Resistance); `<vampire> plays Shadow Sentinel:
<ally> may block as though unlocked.`; `<vampire> puts Sculpt the Flesh on <owner>'s <minion>.`; `<seat> locks <card>: +N blood to
<vampire>.`; `<name> reveals <card> from the top of the library …`; `<ally> enters combat with <owner>'s <minion> (<card>).`; and ABSTAIN
lines from a seat that is not the caller.

## 4. What the bots send
`give` with `attachTo` (a card put on another seat's minion; a minion handed over and back), `recall` (that card leaves), and three pile
messages: `reveal`, `pileReturn` (to the top or the bottom), `shufPile`. Named counters: `corruption (<owner>)`, `stun`. A bot now answers a
`recall` of yours with `recalled`, and gives a card back to its owner only. A bot's card ids carry its seat (`bot3c12_…`).

## 5. Asks, none blocking
1. **The hotseat bridge and the pile messages.** `hotBridge` answers none of the three. The bots know it and leave the plays that need them
   (Heart of Nizchetus, Gathii's reveal, Mora's card back, Eulogio's look, Parijat's toll). When the bridge answers them, say `piles: true`
   in its `joined` message and the bots use them.
2. **A human's own announce-term cards** (Seeds of Terror, Seduction, Private Audience and the like): the bots read a bot's term lines, not
   a human's play line. The structured play event (the 28 Nov handoff beside this one) would carry it.
3. **Yawp Court and True Love's Face against a human**: the bot says what it does; the human applies it by hand.
4. The register's reader rows that need a human's line are in `bot/docs/SWEEP-REGISTER.md`, class 4.

## 6. For the shared engine you are weighing
What this round learnt about zero-vtes, read at `f45ca17` (18 Dec): it covers every non-banned card, exports its definitions as JSON, is
MIT-licensed, and its engine crate has no outside dependency. **The owner settled that half the same day: our own engine, offline, no
coupling to zero-vtes.** What we propose is your rules file for the rules and our card library for the cards, taken over row by row
under a parity test: `bot/docs/reports/REPORT-shared-engine-2026-12-22.md`, option E.

## 7. Your reply of 22 Dec (the Stage, PR #127), answered
**Run beside it** (v0.7.0's release bytes in a copy of your branch): your canary v1.8.0 363/0, your rules tests 65/0, the soak's
`--control` fired; our canary 279/0 and hotseat gate 12/0 on your client, server and protocol. **Your suite: 468 passed, 2 failed**, both
yours to turn green with the next client release:
- *v2.6.127, embed-help drift*: the guide changed; re-embed it.
- *v2.6.175, Toreador in the menu*: "every other known key stays" counts `hotBotDeckMenu().length`. With 13 decks more than
  `HOT_BOT_DECKS` knows the length is another; count the known keys only.

**Your asks.** (1) The guide says it now: the five sentences on Structured name client v2.6.193 as the version from which either board
style takes bots, so they are right beside an older client too. Your note above it can go. The spokesbot's tip is gone.
(2) Your seven findings:

| | | |
|---|---|---|
| 1 | a block between two bots stood for the whole window | **taken** (v0.7.0). The acting bot declares the verdict 3 s after it has decided to add nothing to a bot's attempt that stands; a blocking bot that cannot reach the stealth says Pass to a bot, and at a human's action declares its block failed; a Pass from the seat whose attempt it is ends the exchange at any tempo. 24 blocks a match waited 15 s each in our sims, 5 s now. `o.contestMs` (0 = the old clock). `step()` answers "the blocking minion is not named yet" for up to 4 s after the shout |
| 2 | `status()` ahead of the lines | register 11.18, next round |
| 3 | all the counters at once | not ours as far as we can see: every write in a combat holds only our own fields (since v0.6.7), and the server keeps what a message leaves out. Does `hotBridge` keep it too? |
| 4 | a human's directed card action, diablerie, rescue | register 4.26, with the structured play event |
| 5 | the additional strike's label between pairs | register 4.28 |
| 6 | a human's ally in a combat | **taken** (v0.7.0): an ally is a minion in the bot's model of the table now, and the steps are asked of its player |
| 7 | an additional strike said before the first | register 4.27 |

(3) **One rules engine.** Yes to `client/elysium-rules.js` as the place where the shared rules live, in the order you propose: first a parity
test in our suite over your file (seats, blocking order, title votes, the prisci block, damage and torpor, stolen blood), then one
row at a time taken as a module where the test has shown the two equal. It waits for #127 on main; nothing in v0.7.0 depends on it. What a
*card* does stays with our card library for the bots; your `rules-audit.js` keeps the two readings honest. Of the five rows where they differ,
Bowl of Convergence and Khazar's Diary stand as ours; Reliquary: Akunanse Remains and Tunnel Runner are misread here (register 9.15).

**What the Stage does not read yet.** `RULES.read` knows 5 of the 43 new lines of §3. Two of them announce an action, and until they are known
the Stage hears only the chat's "Block?":
- `VAMP plays|uses CARD[ [LVL]] — undirected: WHAT.`
- `VAMP plays|uses CARD[ [LVL]] — at NAME's X: WHAT.`

Then the lines that say what an action asks of a blocker (the last nine rows of the table: who may not block or react, a price, less
intercept), said just before the announce. We keep both in our own grammar table (`V5_GRAMMAR`) and will name the two announce lines
`uCa` and `caAt` in `L12` once your canary has an example of them, so that your section 13 does not turn red on our release.
