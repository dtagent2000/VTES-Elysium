# Handoff to main — the bots read the card file (23 Dec 2026, branch `bot-file`, not released)

The bots' library is made from the shared card file now, and what a card in play gives, forbids, owes and offers is asked of your `RULES.inplay` on the
same lines. Nothing here has to be built before it ships: a line you do not read is a line in the log, as today. What the release needs is in §3.

## 1. Two lines your canary has no example of
Both are the shape you know (`CARD — <who> cannot block this action.`), said by the acting bot as its action is announced, for the action only:

| Key | The line | From |
|---|---|---|
| `TERM_titled` | `Propaganda — titled vampires cannot block this action.` | Propaganda and its kind |
| `TERM_alliesBut` | `Force of Personality — non-zombie allies cannot block this action.` | Force of Personality [PRE]; the word before `allies` is the trait that still may |

`tests/lines-ahead.json` names them with this handoff; it is emptied when your release has read them.

## 2. Lines you know that say more than they did
- **`NAME plays CARD — cancels OWNER's MASTER (its cost is not paid).`** and **`NAME's CARD comes too late for OWNER's MASTER.`** named Sudden Reversal alone. Wash is said the
  same way. When Wash cancels *your player's* master the bot adds in the chat that they have one more master phase action: the page gives it to them, or they take it.
- **`VAMP plays CARD [LVL] — at OWNER's X: WHAT.` / `… uses CARD — …`** come for every action, master and use that the file can say whole, not for the V5 cards alone. `WHAT` is
  free text made of the line (`locks it, +1 counter`, `burns 1 blood on each of their ready vampires`, `unlocks at the end of the turn`). At a person's card the bot's chat line
  says what to do, as before.
- **`CARD — chosen: NAME.`** after a card that is put in play for somebody it chose (Bloodlust, Distant Friend). For the reader; nothing hangs on it.
- **`NAME burns|uses|locks CARD: WHAT (TARGET).`** in a phase of the bot's own, or right after its action, is a card in play of its own that it used (`Hanna burns Jake Washington:
  +4 blood (Alice Chen (G6)).`). It touches its own cards only.

## 3. What a release needs from the page
- The bundle grows by the card file (`elysium-cards.js`): the page sets it as `ELYSIUM_CARDS`, or passes `o.cards`. Without it, or without a rules file that has the section on cards in
  play, the bots do without: they play their entries by hand and leave the rest of the file's cards in the hand.
- `bot/elysium-rules.js` is a copy of your rules file at `cards-in-use` d5838ca. The bots ask it `ready, uses, needs, doUse, befalls, carries, judge, fits` and give it `W.a`, `W.fight`,
  `W.used`; they do not give it `W.past` yet, so whatever hangs on what happened earlier (`did`) is no to them.

## 4. Seen in your rules file while we read with it
- `move … of: 'blood'` with `life: true` ('steal 1 blood **or life**': Tier of Souls, Impundulu, Succubus, Consignment to Duat) is left as words: `life` is no key of `move` there. We
  put `of: 'life'` in its place when the victim is an ally.
- `price.fixed` and `goes.if` / `if` with `dodged: false` are words it does not know yet, so a line with one asks. We take them out before we ask (`ipNorm` in `elysium-bot.js` says why each may go).
