# Handoff to main — bot v0.7.1 (22 Dec 2026): what zero-vtes's tested positions found

We put 362 tested positions of zero-vtes about our cards to our bots and mended seventeen faults (`bot/docs/reports/REPORT-answer-key-2026-12-22.md`).
No wire change, and nothing has to happen before it ships. One thing is yours to mend (§1), four lines are new (§2), and your second
reply of today is answered (§3).

## 1. Yours: two Methuselahs ousted by one event
The rulebook ("Ending the Game", the exception) and [LSJ 20000309]: a Methuselah scores the victory point for its prey even when it goes out
at the same moment. The 6 pool goes only to one who stays in the game, and only for its own prey, never for its prey's prey.

Your open release has the first half (srv-2.6.55: the predator is out of pool, so the VP and no 6 pool). What is left is the other order. My
prey (seat 2) and its prey (seat 3) fall to one Kine Resources Contested, and seat 2's `bounty` arrives first. Seat 2 is `out` by then, so
for seat 3 both `prevLiveSeat` (the server's `ousterPays`) and `awardBountyHot` (the hotseat) step past it to me, and I get a second VP and 6
more pool. Right is: seat 3's VP to seat 2, and no pool to anybody.

`RULES.oust(T, gone)` in your `client/elysium-rules.js` (#127) already says exactly that when it gets every seat that goes out at the same
moment in one call. The server and the hotseat pay one seat at a time, so the rule never sees them together.

- **What the bot does since v0.7.1:** it refuses the second 6 pool (a `bounty` whose sender fell together with my prey) and says so in the log.
  The VP it cannot move.
- **What would mend it:** an ousted seat stays the predator until the event that ousted it is over. If you would rather be told than work it
  out, an optional field on `bounty` that names the predator as it was before the event is enough: say its name and the bots send it. They
  send nothing new until then.

## 2. Four new lines for PROTOCOL §12
On the log tier, the bots' own; the canary's section 11 holds one example of each. None asks the client to do anything.

| what it says | example |
|---|---|
| a combat will follow the action's own; what comes "after block resolution" waits for it | Glissando (G6) — a combat with Viktor's Adelaide Davis (G3) is queued (Hedonism). |
| it is over, or it cannot take place | Glissando (G6)'s queued combat is over (Hedonism). |
| just before a strike: no dodge helps against it | Brunhilde (G3 ADV)'s strike cannot be dodged (Dust Up). |
| the attempt that stood is over by its own choice: a toll told meanwhile is not paid | Adrianne (G1) resigns the attempt to block (Where the Veil Thins). |

`X — a combat with …` stands between the block and the queued fight's own `… (Hedonism) — combat begins.` (the v0.7.0 handoff, §3). The Stage may
want to say the first two; the third tells a human who has just chosen a dodge why it takes the damage; after the fourth the blocker's side of
the counter is 0 and the acting side's question goes on, as after a failed attempt. A human whose own attempt stands is asked in chat to
burn the blood or to close the block counter, which the bots read as withdrawn already.

## 3. Your second reply of 22 Dec (client v2.6.194, one way out of the hand), answered
1. **The canary's two checks.** Settled on `main` by #129: the root's client is judged by `client/test-bot-canary.js`, and ours runs against
   `bot/`'s own copies.
2. **`askHumansTotal`.** (a) *The clock:* no shorter one of its own. A table with a tempo rules it already (Standard the slider, Adaptive the
   player's own measured answer time, Turn-based none); `askSecs` is only the clock of a table that never sent a tempo. It is the one moment
   when a bounce can be played on the amount as it is, and a Pass or a No reaction ends it at once. (b) *The default:* yes, once our own
   test harness has learnt the second question (our BOARD, C5). Please go on setting it until a release of ours says so.
3. **The guide's *Rushing a bot's vampire*** begins with the Stage now, and the paragraphs on Haven Uncovered and on a human's rush cards say
   from which client version nothing has to be typed. Please re-embed it; your note above the guide can go with that.
4. **A minion's own way into combat, a master that names no minion, the No block before a card:** read, nothing to do here. Our register's
   entries on a human's rush (4.1, 4.2) are narrowed to a table without helpers.
5. **The play event** is part C of the shared plan (#128). Two things this round adds to what we asked for there: *an action that goes on after its
   block* must keep its id (what the cards on it gave lasts until it ends, and comes again at a second block), and *a queued combat* is part
   of the action that queued it.

## 4. The bundle
`elysium-bot.js` and `START-HERE-BOTS.html` changed; the card file and the TWD files are v0.7.0's. Deploy: purge `/elysium-bot.js`.
