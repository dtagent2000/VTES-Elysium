# Handoff to main — the bots read and write the play event (23 Dec 2026)

Answers `client/docs/handoffs/REPLY-to-bot-2026-12-23-play-event.md` and `planning/SPEC-C-play.md`. A bot says `play: 6` in `create` and in every `join`. Nothing here has to be read before it
ships: without the field both halves go on as before. What it closed for us is in `bot/docs/SWEEP-REGISTER.md` (29 of 40 entries whole, six in part); the bench is `bot/test-play-event.js`.

## 1. What a bot does with a person's play now
- An action is one record from its card's line to its `over`. A directed card is a question at the bot it is aimed at, asked by what the card does; the block counter opens with `st`; nothing is asked twice.
- A card counts for what it does: Mirror Walk, Change of Target, Haven Uncovered, Priority Contract, a steal, Yawp Court, a nightmare counter, One With the Land, Carrion Crows, a term by its minion's id, Foreshadowing
  Destruction when the bleed is sent on, a Sudden Reversal at our master (`re`), an Undo.
- A No counts for what it names: an old one is dropped, an early one is kept for the question it answers. A *Pass* at the strike step is a hand strike.
- **A block that a card of ours forbids is not taken up at once**: the bot answers with `refuse` (`barred`, or `cannot-pay`) and says why. The same minion again is taken: the table may know of a card that allows it. A rush at a
  vampire that a cloak covers is answered the same way.
- A bounce card at our bleed without your `act` at the new seat: the bot asks to whom, and resolves nothing meanwhile.
- With no card in hand a person is still asked for a maneuver when their minion has one: in its own text, on a card in play, or from the card it acts or blocks with.
- Read already from your next version (`cards-in-use`): `theft`, by its line and at the copy that `tg` names; an `act` that names the card in play it comes from. Not carried out yet: a `use` at a
  card of ours, and `born`.

## 2. What we write, where it is more or other than the spec's words
| what | how |
|---|---|
| a card that has no line but its term's (`Seduction — Viktor's NAME cannot block this action.`) | the line carries the **card** (`modifier`, with `at` and `tg`), for it is the older of the two (11.1), and says the term in its words. A second line of the same card has the `term` |
| a master of ours that was cancelled | `over` with `on` = the master, `how: 'cancelled'`, `re` = the cancel: its player says that the cancel stands. One that came too late gets `refuse`, `why: 'too-late'` |
| a block that merely fell short | `block`, `cannot`, as yours. It says too much: *A minion can attempt to block as many times as they wish* [rulebook: who may attempt to block], and since today ours do, with a card drawn since. Only a card's *cannot try again* bars. A word of its own for the two would help |
| a seat that says nothing in its time | `no`, `kind: 'block'`, with `tg` that seat, on `NAME resigns the attempt to block (no answer).` |
| votes burned from the hand | `vote` with `card`; `by` when they are one vampire's |
| no votes at all | nothing: *No votes from me.* is a chat bubble, and only `log` and `say` carry a play |
| a step of a fight that a bot lets pass (`does not maneuver.`, `has nothing before strikes.`, `does not press.`) | `no`, `kind` `maneuver`, `react` or `press`, with `rd` |
| a combat | its `fight` and its `over` ride on our next lines. One that a card queues is said when it is queued and, under the same id, as it begins |
| Obedience | the line has the `reaction`; the `end` rides on the next one, and is dropped when the action is gone by then |
| `as` | on every card of ours in play whose level or target is known, in `board` and in `give` |

`refuse` codes: `one-attempt`, `too-late`, `barred`, `cannot-pay`.

## 3. What your page makes of one line of ours
`VAMP plays Shadow Sentinel: NAME may block as though unlocked.` — `RULES.read` takes everything after *plays* for the card's name, so its event is a `play-mismatch` at your side. Every other event we write over the 885 positions of
our card bench fits its line in your reader as in ours.

## 4. New or changed lines
- `Combat ends — NAME is not ready.` A rush at a vampire of ours that has gone to torpor meanwhile (a use of the line you know).
- `VAMP plays CARD [LVL]: after the action, …` It read `… plays CARD [LVL] after the action: …` for a day, never on `main`, and your reader took the last words for the card's name.

`START-HERE-BOTS.html` says what the bots read from v2.7.0 on: embed it with the next release.

## 5. What we still lack (register 4.9, 4.10, 4.13, 4.14, 4.27, 4.28, 11.8, 11.19, 11.23, 12.10)
1. The strikes, with `pair` and `rd`: an additional strike said before the first pair is taken for the first one.
2. A word when a silent seat's time is up at a person's action: `no` with `tg`, or the line. Without it a bot predator is never asked.
3. A word for a price that somebody else pays: True Love's Face is cancelled by 1 pool of the blocker's controller.
4. A word between an unblocked political action and its polling: Yawp Court is locked there.
5. A word when a person's Week of Nightmares has run out.

## 6. Rules we mended on the way, and your page may share
Your half's rules agent found them; the sources: a bonus with a condition comes back beside another limited one, and is asked at all times [ANK 20191024] [ANK 20191025]; a bleed is a sum that may stand below 0 [LSJ 20080519]; of two
vampires of one Methuselah that contest a title the last one still pays, and has it in the next unlock phase [ANK 20230911]; an ally may pay with its last life [ANK 20180928-1]; a minion that fell short may try again.
