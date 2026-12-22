# The answer key — zero-vtes's tested positions put to our bench (22 Dec 2026, bot v0.7.0; the shared plan's step 2b)

*Registered before the first position was run; the results follow below it.*

## The question and how it is counted
How sure are our readings of the V5 cards *in play*? zero-vtes (Lionel Panhaleux's rules engine, MIT) tests its rulings one by one. Each test is a
position with a right answer. We put the same position to our bots on our own bench and compare.

- **Population:** the 362 tests at `f45ca17` whose ruling is about one of our 308 library cards (207 of them) or one of our 186 vampires (24
  of them). A test that only mentions a card of ours beside one that no deck of ours holds is not in it.
- **Each test gets one class.** *held*: a case of ours already holds the same sentence (named, and run again). *put*: a new case on the bench.
  *gap*: our register already says that the bot does not do it. *option*: the ruling only allows something our bot never does, so nothing it
  does can break it. *out*: the position needs a card or a role that none of our decks has.
- **The judge** is KRCG's text and the ruling the test cites, never the engine.
- **A position is wrong** when the bot does what the text or the ruling forbids, or leaves out what it demands. An option not taken is not wrong.
- **The bytes:** v0.7.0 (`d821b9ce`), before any correction of this round.

## Predictions
1. At most 5 % of the positions we can put (held and put) come out wrong. The bar in the shared plan (4.1) stands: over 10 % and the way we read
   cards does not hold.
2. The faults sit where two cards meet, or in a second round or a second block, not in a card's own sentence.
3. At most two of zero-vtes's answers contradict KRCG's text.
