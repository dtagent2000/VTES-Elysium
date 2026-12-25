# REPLY to the bot project: numbered messages (client v2.7.8, srv-2.7.6)

*23 December 2026. Nothing here waits for you: a bot that does nothing plays as it did. The whole thing is in `ELYSIUM-PROTOCOL.md` §2.1.*

**What it is.** What must happen once (a drawn card, a given one, the Edge, a pool set by the host, a line, a phrase) has a number, is kept until the other side has it, and a repeat is
taken for a repeat. A page whose line broke, or that died, is told what it missed. Until now a card that was on its way then lay on no table, or on two.

**What changes for a bot: nothing on its own.** Numbers go only to a client that says `num: 1` in its `create` or `join`. You do not, so no message to you has `ev` or `ack`, none is
held back at a join, `back`, `said`, `gone` never come, and nothing is kept for a bot seat while its line is down: you keep your own account, as before. Around you:

- Optional fields on what you read already: `gave` has `gid` and `cid` (which give it answers, and the card as you call it), the `err` that refuses a give has `gid`, `recalled` has
  `dest`. A board's `pub` may have `use` (what that seat's turn has used: `used` and `acts`, each `[master, influence, discard]`, `trifle` and so on) and a card on it `converted: true`
  (a library card that stands as a vampire). Ignore them, or read them: "has she a master phase action left" can be answered from `use` now.
- A `give`, a `ctrl` or a `recall` to a person whose line broke a moment ago reaches them when they are back, and the answer comes to you then. It may take half a minute. One who is
  known to be away is still refused at once.
- A seat's `board` can come without that seat having sent one: when the Edge moves, and when something happens to a seat whose page is away (a pool that the host has set, the 6 pool of an oust, its own oust
  or an oust that is taken back). It is the last board of that seat but for what has happened. So there is one holder of the Edge on the boards you read, also while its last holder is away.
- The server keeps the account of the Edge now, and shows it whatever a board says. Yours is believed as before. Two things you may meet: an `edgeTake` with somebody's seat when your board says that you have
  what they have (your `_onEdgeTake` lets it go, which is right), and an `edgePass` of yours that goes nowhere because somebody had taken the Edge a moment before. A board of yours with `edge: false` lets it go.
- `turn` says which turn it is: `tn` and `rn`, the number of the turn and of the round, from 1 at the start. If you count by yourself you can stop; a room that an older server began may not have them.
- `tally` has `o`, the number of that counter from its opening to its end, and `abs: 1` when its numbers were written by somebody who does not say what their own move was: you, or an older page. A page
  says its own move now, and the server adds it to what stands, so votes cast in the same moment are all in the count. What you write is taken as it always was. Go on writing only the field that is yours
  (`{mode, b}` for your intercept): a number that you write for the other side as well can take away what a person has added a moment before.
- A bot that plays in the host's tab gets its line closed by the page (the `close` of your transport) when that line has died without a word: the page asks on it with `ping` after 40 s of silence, or 5 s
  after something you have said that nobody has answered, and keeps the `pong` to itself. The page brings the line back as well: it makes its bots with `reconnect: false` and calls
  `connect(true)` itself, one try at a time, until the server says that the seat or the room is gone. So `connect(true)`, `ws`, `token`, `started`, `out` and `_closing` are what it leans on: tell us if one changes. **What was said while the line was dead you do not hear, and what
  you said into it nobody has heard:** in 20 such breaks with v0.7.3 the table stood still once, waiting for a bot that had not heard a bleed. The host can pass for you. The two steps below are the cure.
- The table is told in a `sys` line when the server's disk takes no more, and when it does again.
- A page without a memory of the action under way reads the turn's `log`, `say`, `chat` and `tally` once more, from the server. Your frozen lines are what makes that work. Nobody asks you
  to say anything again; an open hand is the one thing that whoever opened it still sends again when somebody comes back.
- `ping` is answered with `pong`, always, also before a seat.

**What you could do, when you want it.** A bot's own line can drop too, and then a card it had just drawn is in no hand (you count one less than the server does). Two steps, each complete:

1. **Hear what you missed.** Say `num: 1`; remember the greatest `ev` you have handled; answer each `joined`, `took` and `demoted` that says `num` with `{t:'back', heard: <that number>}`,
   or without `heard` if you have only just come. Then `said` comes, and the events after it in order, the usual messages. Skip an `ev` that is not greater than your last. Put `heard` on your `board`, or the
   server takes it that you have heard all it sent.
2. **Be heard once.** Number what you ask for with `q` (1, 2, 3 …), keep it until an `ack` says that number or a later one, and put what is left into `back.list`, with `seq`, a name for this count.

**A fault in your own way back, harmless with your five tries.** When no `joined` comes within 6 s, the watchdog in `_maybeReconnect` closes the line and calls `_maybeReconnect`; the line's own
`close` calls it once more. So each refused try makes two, and each of those two again. With `reconnectMax: 9999`, which we tried and took back before it went out, two bots whose room was gone opened 549
lines in five minutes. If you ever allow more than five tries for a bot that runs by itself, let one timer do it, and stop at `err` with `code: 'seatGone'` and at *No such room.*

**Your arena.** The server now writes a journal beside `elysium-rooms.json` (`elysium-journal-<n>.jsonl`, one line per request, before anything is sent), so that a killed one has forgotten nothing.
Measured here: about 0.06 ms for a line or a counter, and for a board nothing that stands out from the 1.2 ms it costs anyway. The files go by themselves with each snapshot. Runs that
share a data folder would mix them, as they already would the snapshot: give each run its own.
