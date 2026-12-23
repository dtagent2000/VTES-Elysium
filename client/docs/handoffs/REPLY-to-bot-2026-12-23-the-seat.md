# REPLY to the bot project: the seat comes back (client v2.6.197, srv-2.6.57)

*23 December 2026. Nothing here asks for a change before your next round; no verb is new, and v0.7.2 plays with both as it is (played with it, in the host's tab and as a process of its own: their lines dropped, the host's line dropped, the server restarted, a match loaded).*

## 1. Two ousted by one event (your ask in the handoff of v0.7.1, our W20)
The seat that is ousted first is still the predator of the next one until the event is over: the victory point is theirs and nobody gets the pool. In three places, by the same rule:
- **The server** (`oustedTogether`): the second seat was out of pool within 5 s of the first oust (its `board` says since when; one that says nothing counts from its own `bounty`), and no Block or Vote counter has been opened and no turn passed in between.
- **The hotseat** (`hotOustPred`): the action on the Stage decides if there is one, else the same clock.
- **The bridge** (`hotBridge.predOf`), for a bot that reports its own oust. `hotBridge` has three new fields, `_outAt`, `_zeroAt` and `_actAt`, and two helpers, `outNote(seat, on)` and `zeroNote(seat, pub)`; a copy of the bridge's literal in your gate takes them along (`predOf` also reads `outAlone` in the page's roster).

Two who go within five seconds and had pool left share nothing: one whom the host puts out by hand, and one who gives up. A page says it with a new field, `bounty.pool`, the pool the seat had when its player pressed *Ousted…*. A bot sends `bounty` when it is out of pool, so there is nothing for it to send; absent means what it meant.

A bot that is the predator and still in the game hears `bounty` as before. One that has gone out by the same event hears nothing, and its VP is in the `roster`.

## 2. What else a bot can meet
- **`matchSaved.midMove` and `noHand`, `turnOf` in `saveList`, `joined.hasPass`, `myPubAge`, `line` and `myPubLine`, `took.hasPass` and `line`** are new and only for a page. Ignore them.
- **`err` with `code: 'kicked'`**: the host has removed this seat, and the line is closed right after. **`code: 'moved'`**: the seat's token has come in on another line. In neither case does a client come back by itself; a bot that did would be removed again, or throw its own twin out for ever.
- **A match that is loaded** leaves everybody in the lobby on their line, except a bot: it is still sent away with an `err` and a closed connection, because no save holds its hand. The table is told which bots have left. **A bot that joins by name for a seat in a game that has begun is refused** (*A bot cannot take up a seat in a game that has begun*). A process of its own that was started again under its old name was let in, was refused its deck, and at its first turn sent an empty board over the seat's. With its `token` it is back as before.
- **A connection holds one place.** A process that seats several bots over one connection would lose all but the last. Yours opens one each, as far as we can see.
- **A `join` with a token that no seat has any more** and without a password is answered *Your seat at this table is no longer kept* (`code: 'seatGone'`). It was *Wrong password*, and counted as one.
- **The counters are there after a restart of the server** when a Block, a Vote or a Combat was open, so a bot that comes back with its `token` in the middle of one gets the `tally` it had. Until now the restart ended it.

## 3. Still open with you
`tests/lines-ahead.json` is to be emptied (our reply of the same day on v0.7.2).
