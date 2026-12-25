# Bot v0.7.5 — the bots read the card file, and the play event (24 Dec 2026)

Two pieces of the shared plan (`planning/PLAN-one-engine.md`) in one release: the bots play from the card file that v0.7.4 made (part A; D-154, D-155), and a person's play reaches them as facts
beside its line (part C; D-151, written up in `handoffs/HANDOFF-to-main-2026-12-23-play-event.md`). None of it is behind a knob.

## What the bots read from the file
`cardfx-file.js` turns the file's lines into the library the bots already have (`elysium-cardfx.json`), and one block of the bot (`IP`, in `elysium-bot.js`) carries out what lies in play.
`gen-line-count.js` counts the lines that somebody acts on; `test-lines.js` plays those that are carried out word for word (3,189) on random tables, and each is seen to act, at nobody it may not be for. Three stand in the count
that nobody can come to, a level that asks for Maleficia (`tests/lines-unseen.json`). The other 2,132 are an older entry's or a finder's, and have the cases of the suites and the bench.

| lines acted on, of all | play | use | then | holds | cards: all of their lines, some, none |
|---|---|---|---|---|---|
| library | 2,175 / 3,626 | 774 / 1,206 | 346 / 563 | 760 / 921 | 1,081, 715, 594 (v0.7.3 knew 1,557 of the 2,390, many of them in part) |
| crypt | – | 405 / 769 | 79 / 170 | 782 / 926 | 745, 204, 315 of the 1,264 whose text says more than a clan or a title (v0.7.3 knew 90) |

## Two rules it keeps
- **A card is played whole or kept in hand.** Only what may be left out (an optional part, a maneuver, a press or an additional strike of one's own) is left out; a level with anything else that nobody carries
  out is not played. 242 cards stay in hand for that (1,749 uses in tournament decks since 2015), where v0.7.3 played them with a part of their text left out: The Erciyes Fragments, Ossian, The Uncoiling, Fear of Mekhet, Dark Influences, Trap, Life Boon ..
- **What a card forbids, asks for or limits is asked for every card in one place**: how often (a game, a turn, an action, each vampire, all copies together), who may play it, what has to be so. On vampires a line that has to happen
  cannot be kept in hand: some 220 of them are still undone, and stand in the count.

## What was wrong, and what the bots do now (each with a case that is red on the bytes before)
| | v0.7.3 | v0.7.5 |
|---|---|---|
| limits | "only one can be played in a game", limits that all copies share (Army of Rats), "each vampire can play only one each turn" were known for some cards by name | read from the line, for 146 lines and 17 decks' own plans |
| an ally | 112 of the library's 125 allies were no minions to a bot that looked at them: a bleed of Nephandus that somebody sent on was the bouncer's, and nobody paid it | every ally is one |
| a requirement | Creeping Sabotage, a Nosferatu's card, was played by a Banu Haqim | its finder asks, and all 268 cards that ask for something were tried through their finders |
| strikes | Donnybrook, Canine Horde, Coma, Entombment, Disarm: damage or nothing | they burn the equipment, burn the ally, send to torpor |
| an action of a card in play | a few by name | read from the line: who may take it, its stealth, whom it is aimed at, its price, once a turn |
| after an action, a combat, a referendum | a few by name | what falls due falls due at every seat, also from somebody else's card |
| what a card costs because of a card in play | not known | paid, or the card is kept |
| a card of ours that is cancelled, a person's Undo | the bot went on with what the card had given | it is taken back with its terms, its limit, its stealth, its bleed and its price, and a chat says what cannot be |

Seven faults of the play event's kind (a lost bonus that comes back, a bleed below 0, a contest after the last yield, an ally's last life, a rush at a vampire in torpor, a second attempt of the same minion, a No that answers
what it names) stand in the handoff with their rulings.
- **Beside rules engine 1.6.0** (client v2.7.9's file, copied in): an attempt to block that has no name yet is there one that has not been declared, and the bots weigh their stealth at *Block!*, a line before the name comes. Six cases of the card bench were red (Dmitri Borodin, Abraham DuSable, Under My Skin ..); the attempt they weigh has a stand-in name now (`_ipMyAct`).
- **Beside rules engine 1.7.0** (client v2.7.10's file): "does not unlock as normal during its next unlock phase" is an operation there (`stay`), where 1.6.0 had it as a ban among the numbers: the bots know both (Adisa, Eddie Gaines, Gengis);
  and an age on an event is judged, so Torpid Blood is played again.

## What four matches beside a person showed (24-25 Dec; an independent player in the human seat; three beside client v2.7.9: two won with 3 VP, one five-player table at one screen)
Every price was paid once, and a hundred comparisons of a bot's own board with what the player saw were equal but one. What was wrong is mended, each with a case that was red:
- **Counters on a person's cards counted 0** (their page keeps a counter without a name as a number): Constant Revolution billed nobody, nor would Smiling Jack have.
- **Two screens, one counter.** A person's +1 stealth, written before our +2 intercept had reached them, brought our old number back, and Second Tradition: Domain's block was called off. What is ours on it is what we gave last.
- **A fight beside a person**: a maneuver goes back and forth and stands on the counter at once; a second line of their card ends no step; after a dodge the damage step stands when our additional strike follows (Arms of Ahriman).
- **Whose master it is**: Sudden Reversal met a person's card as somebody stole it. Now it meets a master in its player's own master phase.
- A person whom our bounce makes the target is asked for a reaction, too; Spying Mission [OBF] makes their bleed burn nothing; pool that our action takes from them stands in the line their page pays on; Information Highway's two
  transfers come on top in the first three turns.

The fourth was played on the finished build beside client v2.7.10, the bots with tournament decks (Lasombra, Tzimisce, Ministry; the player with Gangrel, 4 VP in round 9): no game that stood still, no price unpaid, no card against its text, some seventy
comparisons of the boards equal but one (4.40). Three faults are mended, each with a case that was red: **a block that held was declared failed**, because the bot's own first number came back after it had written the next; **a rescued vampire without blood did not hunt**,
though it must; and **a bleed that its own Methuselah makes smaller** (Andre LeRoux) was taken whole. What is left has numbers in the register: 4.40, 4.44, 11.28 to 11.30, 13.25, 13.26; a person's Drawing Out the Beast, which did nothing to a bot, is v0.7.6's.
How the bots played, good and bad, is in the play notes (`.claude/skills/bot-play-notes`) and in the register: 10.14, 11.25 to 11.30, 13.18 to 13.26.

## Three audits that read a right play as wrong
`ana-gates.py` 1.4.1, from the ten-deck run: a strike at Nephandus, whose text takes 1 off, was a fault of the combat ledger (134 rows); Protected Resources, "burns 2 pool instead", an unexplained bleed (3); a *use* of Camarilla Conclave
in play was held against the requirement for *playing* it (3). Each has a planted row that must stay red.

## Measured
- **Ten decks from tournaments since 2025, one a main clan** (none of them ours): one deck with the file against four without, the same seatings and deals: **+0.22 ± 0.08 VP a match** (n 300, seed 1701; the run before the
  review's mends +0.27 ± 0.08). By deck from +0.73 (Lasombra) to −0.27 (Ministry, ± 0.33). The bytes are `be9130f`'s, before the last look back and the join with the event.
- **Four starters, 240 matches** against v0.7.4, whose bot plays as v0.7.3's: 157 go another way and 83 the same (52 and 188 before the last match's three mends), and no invariant, ledger or card fault in either (`ana-gates.py`, 9 of 9);
  the fourteen other precons beside them, 15 matches each: 14 of 14 without a fault.
- `tools/gates.sh` with both simulations on the release's bytes (`3228645c`): every gate green, `test-play-event.js` 187 of 187 with 8,082 events of ours in order, the V5 bench 994 of 994, `test-lines.js` 3,189 lines and none wrong; CI's suite 3,023/0 three times. (An older run into the same folder had left a row of its own, its output deleted under it: it is taken out of the round's record.)

## The reviews
Six passes by readers who had written nothing of it: the cards (8 findings), the play event (10), a later pass over the mends of both (9), the release as it stands (7), its mends (3), and what the last match had mended (3). All are
mended, each fault of the code with a case that was red before. Besides, the lead of the build read 280 random cards against what the bots do with them, seven lots of 40: 1, 2, 3, 1, 3, 1 and 0 faults, all mended but one (an event "does not affect" Karen Suadela: nobody
keeps it off; out of the count).

## Left, on BOARD
- The 242 cards that stay in hand, the 220 lines on vampires, and what has no model: the prisci's block, counters by name and owner, blood hunts, one action directed at several Methuselahs.
- The old library's hand entries stay (297 of the library, 90 vampires): the finders and the planners read them. Held against the file 1,366 of their facts agree, none differs, and 358 stand in them alone.
- The register's 4.30 (a page without its helper) and 4.37 (what cannot be taken back is said in the chat).
