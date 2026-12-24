# The card file (23 December 2026, bot v0.7.4: no change of play)

Rounds 1 to 3 of the shared plan (`planning/PLAN-one-engine.md`, part A §8, part E §10) in one: every card of the library and the crypt that has a text stands line by line in one file, `elysium-cards.json` / `.js`, in the format of
`planning/SPEC-A-cards.md`. The client's helpers read it from v2.7.5 on, the bots from the release after this one.

## What is in it
4,212 cards, 8,178 lines: 3,625 say how a card is played (one for each level, with who may, the price, the target, the moment, where the card goes, when it is replaced), 1,974 what a card in play lets somebody do, 1,846 what holds while it lies there, 733 what
happens by itself. Fifty words for what a line does. 1,917 kB, 296 kB packed. Each card carries the mark of the text it was read from: where KRCG corrects a text, a reader of the file falls back on its own for that card alone.

405 lines on 322 cards say a part of themselves in words (`rest` 204, `left` 117, `text` 133), and on 55 cards a sentence stands in no line. A reader of the file asks the player there, and never guesses.

## How it was made
1. **Two readings that know nothing of each other**: main's rules file on KRCG's text (`cards/text.js`), and zero-vtes's exported definitions at a pin (`cards/defs.js` with four tables of their words). Set side by side fact by fact.
2. **Every card read** against the text, the rulings and the rulebook by somebody who had written neither: 57 lots, each by a reader of its own. What he left is the entry (`cards/settled.json`), with his reasons: 3,780 on 2,161 cards. No reading
   changes an entry any more.
3. **A second time** by somebody else: the 1,113 hardest and a sample first, then all others.
4. **From the other side**: 80 cards drawn at random and written by four readers who never saw the entries; the comparison is a program's.
5. **By rule**: what is printed against the lines (`cards/lint.js`, a gate now), one sentence always in one encoding, about fifty groups of rulings that several cards share, and the rules director's own answers of the last three years (328 posts), most of which
   KRCG's rulings do not have yet.

## How far it can be trusted
| measured | on | wrong |
|---|---|---|
| both readings say the same | 2,730 facts of the V5 decks | about 10 (0.4 %) |
| only one of them says it | 1,125 facts | 224 (20 %) |
| cards read once, read again by somebody else | 2,939 | a fault of fact on 168 (5.7 %), nearly all small; mended |
| cards written by readers who never saw the entry | 80 cards, 815 facts | 2 small ones (0.2 %) |
| the director's answers | 328 posts | 34 cards; mended |

So about one card in fifty still says something small that is wrong. Whoever meets one mends it for good: `cards/read.js --mend`, with the sentence or the ruling as the reason.

## What the reading taught
- **Two readings that agree are nearly always right, one alone is wrong one time in five.** No tool can stand in for the second reader.
- **What readers get wrong together is a rule, not a card**: whom a card is for, what is directed when no Ⓓ is printed, what "during your next … phase" limits, that "successfully" means the resolution. Each of these is worked out by the generator now, the same for every card.
- **What asks for a thing asks for what goes with it**: the action of a card in play asks for the clan or the sect it names [LSJ 20080604], a title asks for its sect [ANK 20261103 vekn-83276#m6].
- **The rulings database is behind.** It has few of the director's answers since 2024. They are at vekn.net, and `planning/SPEC-A-cards.md` names each by its date, thread and post.

## What is left of the plan's rounds
- *Round 1* (the readings side by side) and *round 2* (the verdicts): done, for the whole library and the crypt and not for the V5 decks alone. What main's reader still says wrong is on main's board (W54: a number on seven cards); it shows only on a page without the file, for the file goes first there.
- *Round 3* (the file): done. Its other half, today's `elysium-cardfx.json` written out of the new file and compared key by key, is dropped (part A §8): each of the bots' readers that moves over is held against the old answers instead.
- *Round 4* (our readers move over): the next release. *Round 5*: its cards are in the file; its riders (the title family, the ledger's grade column, Hunting the Quarry) stand on `BOARD.md`.

## Unsure, each with a verdict
- *Checked now:* whether a mend can break something silently. The lint is a gate with a list of the 147 marks that somebody has looked at; a new one stops CI.
- *Checked now:* where both readings say something else than the entry since their patterns were mended (`build.js --moved`): 6 cards, each looked at again. The entry says the same more exactly (a condition where they have words), so none was changed.
- *Checked now:* who may block an action that takes in what others control though nobody is chosen. "Lock all allies" is directed at whoever controls one [LSJ 20080809-1]; so are "Each ready unlocked Ravnos gains 1 blood" (Patshiv) and three like it, by the same words, though no ruling names them.
- *Checked now:* what happens when KRCG corrects a text or adds a card: the entry stays as it is, the check names the card, and nobody's CI turns red (tried on a changed text, name, type, cost, clan and burn option, a new card, and cards taken away, one of the spec's examples among them); of more than 200 cards at once it does, for that is no correction; an entry or a reading that is changed by hand under a corrected text is still seen.
- *Carried:* Pulse of the Canaille [aus] stays undirected, as the director answered on 28 October [ANK 20261028 vekn-83270#m3]: it only sets something for the rest of the turn. On 3 November he was still thinking about it [ANK 20261103 vekn-83270#m10]; if he decides otherwise, one line changes.
- *Carried:* the rules file's `actAt` does not know yet what an action with nobody chosen takes in (part A §10, 5): the client's next package.
- *Carried:* an additional cost when the card it was paid for is canceled. The director says it is paid in one answer [ANK 20260216 vekn-82835#m1] and not in another [ANK 20260316 vekn-82837#m5]. No line depends on it; the rules file has to take a side.
- *Carried:* "successfully bleeds" stays at the resolution and "successfully performs an action" comes after the combats [ANK 20240809 vekn-81665#m5]; he spoke of the second only.
- *Dropped:* Vlad Tepes's "as if", the printed label of an equipment that is a location, "the clan of the one who played it": one card each, in words.
