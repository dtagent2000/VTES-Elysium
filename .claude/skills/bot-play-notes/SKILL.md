---
name: bot-play-notes
description: Claude's own notes on V:TES strategy and tactics from playing against the Elysium bots in the human seat (main's playtest rig), with what the bots do well and badly as opponents. Use when playing a match to evaluate a bot change, when judging whether a bot decision is good, and when designing the knowledge layer (layer 2) or the meta layer (layer 3). Add to it after every playtest (RULINGS D-140).
---

# Playing against the bots: notes on strategy and tactics

These are Claude's notes as a player: observations, not rules. Each note keeps what was **seen**, with its source, apart from
what Claude **reasons** from it, so it can be weighed and taken back. Card text and rulings come from KRCG (`bot/vtes.json`, the
KRCG tools), never from these notes. A note that grows into a bot decision goes the usual way: a proposal, the owner's go-ahead,
a knob with a 0-path, a measurement (bot/CLAUDE.md). A match's bugs go to `bot/docs/SWEEP-REGISTER.md` or BOARD, its questions
for the owner to RULINGS (HARNESS, the round's step 9). The reports are in `bot/docs/reports/` (`playtest-claude-game1-2026-11-25.md`
and `playtest-claude-game2-2026-11-25.md`, whose numbered points are cited as #n; `playtest-claude-c1b-2026-11-27.md`, cited by
the rig's seconds; `REPORT-v0.7.5-2026-12-24.md`, its section on the four matches of 24-25 Dec, cited as D1, D1b, D2 and D3 with the
round: two online tables of three, won in rounds 6 and 8, five at one screen, ousted in round 10, and four online with
tournament decks, won in round 9). `P1` … `P7` are seven whole games of 27–28 Dec 2026 against other bots than ours; their reports are in the private
data repository, and only what holds for the game itself is taken from them. No names of real people
and no chat quotes in this file (RULINGS D-141): the bots' names are the table's.

**Adding a note:** one entry under its heading, "Seen:" with its source `[game, date]`, then "Reasoned:" when there is more. When a
later game contradicts a note, change it and say so; never delete it silently.

## How to play a match for an evaluation
- Seen: a match shows what the 240 cannot. Examples are a stall and a stale timer in Turn-based, an answer that arrives before its
  question, and a human's cards the bots do not read (register class 4) [games 1–2, 25 Nov].
- Claude's method, as used [games 1–2]:
  - Use main's rig (`client/playtest/`) in Turn-based, with text cards (`--offline`) and Expert bots.
  - Note the time of anything odd from the rig's seconds, and read its cause in `bot/elysium-bot.js` before calling it a bug.
- Seen: the C1b match's four predictions, written before it (D-93), were all about one deck's card (Lisa's Bonding as stealth).
  Lisa was ousted before the card came at Claude, so none could be read [C1b match, 27 Nov].
  - Reasoned: a test of one deck's card needs that deck alive and acting on the human seat: its predator's seat, and the human
    keeps it from falling (or two decks that hold the card). Predict plays, not picks: the rig records no decide rows.
- Seen: the human seat keeps its own books [C1b match]. The damage line does not move the human's counter (the client's help), an
  opponent's lock (Misdirection) is applied by hand, and the counter takes none of the human's intercept or stealth, from a card
  or a permanent (Guardian Angel, Raven Spy). The bots read only what is on the counter.
  - Reasoned: set the counter after each of your own cards, and check the range before a hand strike (Claude struck at long range
    and the bot booked it: register 4.24).
- Seen: a bot's block question took "Pass" or "No block" but not "No" (register 4.25; v0.6.245 reads "No" too). A chat "Any
  blocks?" in place of the client's action menu makes every bot ask the pool question [C1b match].
- Seen: comparing each bot's own board with what the player's page shows, after every step, found what no eye had: about a hundred
  comparisons, one of them unequal (a hunt with two readings) [D1, D2]. "Play again" in the result window turns the seats: a
  second game in 25 minutes with the same decks [D1b]. Five at one screen took 68 minutes to round 10 and gave 19 fights [D2].
  - Reasoned: a table of three at the net tests bleeds and bounces, five at one screen tests fights and votes. A script that
    plays faster than the bots answer tests nothing: wait for the last word of a bleed before the next action [D1b, R5].
- Seen: tournament decks in the bots' hands show what the starters cannot: old cards that only the card file knows. 39 of their
  cards were played by three bots in nine rounds, none against its text [D3]. The rig loads them into its own copy of the bundle.
- Reasoned, not yet tried:
  - Two games with a different starter in the human seat may show more than one long game; each report lists the chairs it did
    not see.

## Strategy: the table
- **The oust's VP goes to the predator of the one ousted.**
  - Seen: Claude's Deflection put Tobias's bleed on Mara. It ousted her, and the VP and 6 pool were Claude's [game 1].
  - Seen: Viktor bounced Claude's bleeds onto his own prey Isolde twice, then ousted her [game 2]. Again at the C1b table: Hanna
    moved Claude's bleed of 2 onto her prey Viktor (4200.6), Viktor moved Hanna's 3 onto Claude (3592.7) [C1b match].
  - Seen: three bleeds of the human's went on from the prey to the prey's prey, 7 pool in all, and gave the human's prey its
    first oust and 6 pool [P6].
  - Reasoned: a big bleed bounced onto your own prey can be your oust. Where to bounce when your prey is not in reach is the meta
    layer's open lever: the bounce target toward the table threat (RULINGS O-31).
- **Pool is a clock.**
  - Seen: Nadja spent herself to pool 1 in the master phase while her predator was active. Vessel and Pentex™ Subversion took her
    from 4 to 1, and a second Vessel from 2 to 1. She was ousted two turns later [game 1, #13].
  - Reasoned: a master that pays nothing back this turn may not be worth the last pool. RULINGS O-52 holds the proposal.
  - Seen: Hanna at 5 pool, bled for 7 the turn before, paid 2 for masters and let three transfers lapse where four would have
    burned a crypt card for 2 pool (Wider View) [D1, R5]. Heads-up at 7 pool she paid 3 for two cards, one of them Pentex™
    Subversion on a vampire that was locked already, and bled with all four at 4 pool [D1b, R6]. She was out within two turns
    both times (register 13.19, 13.20).
  - Reasoned: under a predator with more ready vampires than you have pool left to lose, first ask what the next turn's bleeds
    come to, then what may be spent and who stays home.
  - Seen: a big vampire brought out at 10 pool under a strong predator left 6, and 1 two rounds later; the Villein that
    moved blood to pool came after it [P6].
  - Reasoned: take pool back before bringing the next one out. Know the thresholds: Foreshadowing Destruction [DOM] is +3
    only against 9 pool or less, so a master paid from 10 to 9 can be what kills you [P5].
- **Count the prey's unlocked minions, not its pool.**
  - Seen: all 29 pool that one game's bleeds took went past boards with nobody unlocked [P3]; in another, three turns against
    such a board gave 20 of the 35 taken [P4].
  - Reasoned: that is the turn for the pumped bleed. A vote needs no open prey: take the sure bleed now, keep the vote [P4].
- **Going with everybody is a question about your predator.**
  - Seen: at 9 pool, after the predator had shown Govern the Unaligned with Foreshadowing Destruction, all four of the
    human's bled and one wake was kept: ousted [P5].
  - Reasoned: keep one home, or hold a wake with a bounce or with intercept; a wake alone is half a defence [P5].
- **Ask whom the survivor hunts.**
  - Seen: weakening the predator until their predator ousted them worked, and gave that Methuselah 6 pool and the seat
    behind the human [P1]. A block spent to save a Methuselah across the table at 2 pool was followed by their ousting
    another, which left the human's new predator nobody else to fear [P5].
  - Reasoned: before saving or felling somebody across the table, work out the seats and the pool after it.
- **A bounced bleed past your prey softens your next one.**
  - Seen: a bleed that the prey sent on was helped to land with one more stealth card (7 pool down to 1), and that
    Methuselah was the second oust, on the next turn after the prey [P2].
  - Reasoned: a bet on ousting the bouncer first; if the bleed ousts instead, the VP and 6 pool are the prey's.
- **Politics.**
  - Seen: Tobias played Toreador Grand Ball, so his other Toreador's non-bleed actions could not be blocked, for his politics
    [game 1, #14]. He ousted Nadja with Kine Resources Contested [game 1].
  - Not measured: whether that was faster than bleeding would have been.
  - Seen: Viktor ousted Lisa with his second Kine, then called Parity Shift twice. Alexa's Bewitching Oration (+4) and her own
    ability (discard a [dom] card: +1 vote) turned 5 for and 9 against into 10 to 9 (4898.1–4903.1) [C1b match].
  - Reasoned: count a Prince's discards and a vote card in hand before casting the last votes against.
  - Seen: Parity Shift and then Kine by two Princes in one turn took 6 pool from Claude and gave Viktor 3, 5 votes to 4 each time;
    Hanna voted 2 against and kept the Edge, whose vote makes 5 to 5, and a tie fails [D1, R5] (register 13.18).
  - Seen: Ancilla Empowerment counted two ready and two torpid vampires and took Claude's last 3 pool: the oust [D2, R10].
  - Reasoned: at 4 pool or less a referendum is a lethal action that no bounce answers. Block it, or keep votes for it; the Edge
    is one.

  - Seen: two Kine Resources Contested were stopped by the predator, not the prey [P4]; a vote called without stealth in hand
    was blocked [P6]. Once the other side's vampires had no blood for Telepathic Misdirection, the votes went through [P4].
  - Reasoned: a referendum is undirected, so both neighbours may block: count their wakes and their blood, and call it with
    stealth in hand. Parity Shift needs a target with more pool than you: moving your own pool onto vampires (a Blood Doll in
    the master phase) can make your prey one [P4].
## Tactics: actions and blocks
- **Check what remains to be paid when a bleed resolves.**
  - Seen [engine table, game 5027, 2 Jan 2027, decision 482] — In the human seat I spent the acting vampire's last blood on
    Conditioning. The bonus resolved, then Govern the Unaligned fizzled. A separate rescore preferred the free Bonding.
  - Reasoned — A legal modifier can leave the action unpaid. Reserve the cost first, including after a fresh draw.
- **Count only blood that can actually burn.**
  - Seen [engine table, game 5027, 2 Jan 2027, decisions 265 and 284] — A bot spent the Edge twice on blood loss against
    the same vampire. Its second target already had no blood. The alternative could have cost its prey three pool.
  - Reasoned — Test direct blood removal at zero, one and full blood. Treat payment, combat damage and torpor separately.
- **Take the blocker away before the bleed.**
  - Seen: Nadja put Pentex™ Subversion ("this minion cannot block") on Claude's only unlocked blocker, then bled [game 1, #14].
  - Reasoned: count the prey's possible blockers before choosing the bleed.
- **A bounce comes back at a table of three.**
  - Seen: a bleed of 4 at Claude went to Viktor and back, and a bleed of 3 did the same a round later [D1b, R4, R5].
  - Reasoned: with two opponents the bounce goes back and forth: count the other one's bounces, not only your own.
- **A minion at 0 blood is one fight from torpor.**
  - Seen: Mara let a hunt at 0 blood be blocked with a stealth card in her hand, one on the vampire, and The Coven (2 blood)
    unlocked: torpor [D2, R5] (register 13.22). Lisa let two rushes through at the Prince who carried Claude's Fame: torpor, 3 pool,
    then his diablerie [D2, R5] (register 13.21).
  - Reasoned: Fame on a weak vampire makes its owner's blocks worth more than the bleed they save.
- **What ends the combat ends the rest of it too.**
  - Seen: Pass Through Shadow [OBL] twice left Carrion Crows without effect [D2, R4]. Larissa's Carrion Crows [ANI], Immortal
    Grapple, Roundhouse and Taste of Vitae took a vampire of 4 to torpor in one round and gave her 2 blood back [D2, R8].
  - Reasoned: against a grapple deck keep an end of combat, or do not block with a vampire you need.
- **A wake or an unlock is an extra use of a minion.**
  - Seen: Eyes of Argus [AUS] woke Nadja's Ayelech for an action (2266.4) [game 1, #12]. Nadja also played Telepathic
    Misdirection; its mode is not recorded [#14].
  - Seen: Tobias's Majesty [PRE] ended combat and unlocked his vampire, which acted again [game 1, #14].
  - Seen: the bots' locked minions block with wake cards: On the Qui Vive (2846.8, 4791.8, 5610.7), Eyes of Argus (4967.0,
    5696.3), Wake with Evening's Freshness (4363.0), Second Tradition: Domain's +2 (4209.1) [C1b match].
  - Reasoned: a prey whose board is all locked is not open: count the wake cards it has shown.
- **Permanent intercept and a reduction hold a short pool.**
  - Seen: Belinde with Guardian Angel (+1 during a bleed at Claude) and Raven Spy (+1) stopped the bots' bleeds of 1 and 2; no bot
    spent stealth at need 3, even on a bleed that would have ousted Claude (3868.5, 4503.8). Guard Dogs unlocked her to block
    during a bleed at Claude (3634.5). Larissa, a primogen woken by On the Qui Vive, played Protected District (−3) on
    Conditioning's 4 at pool 4 (3992.8–4080.2) [C1b match].
  - Reasoned: two permanent intercept on one blocker tax every small bleed; keep the primogen unlocked (or a wake card) while
    the pool is short.
- **Stealth stacks.**
  - Seen: Henrik stacked Bonding and Mirror Walk as stealth on a bleed [game 2].
  - Seen, separately: Viktor's Alexa blocked with Second Tradition: Domain (+2 intercept) [game 2].
- **A bleed vampires cannot block, as a finisher.**
  - Seen: Viktor ousted Isolde with Conditioning and Daring the Dawn [game 2]. The card says "vampires cannot block this action",
    so allies still can.
  - Reasoned: watch for the turn when your prey is one such bleed from falling.

- **Keep the bounce for the bleed that counts.**
  - Seen: the predator bled for 3, 1, 1 and 3, and the lethal one came last [P1]. Bounces onto a nearly fallen prey took 4
    pool and bought the turn that was needed [P7].
  - Reasoned: hold wake and bounce for the 2, not the 1, unless a second pair is in hand [P3]; against many small vampires
    take the plain 1 and keep block and bounce for the pumped ones [P2]. Onto an all-locked prey a bounce is worth double
    [P3]; with two left it has no target and is a dead card [P2].
- **Count each attacker's blood before the killing turn.**
  - Seen: Majesty paid with the last blood left a forced hunt, and the bleed of 3 in hand was never played; a Blood Doll was
    on that vampire [P1]. Freak Drive with the last blood forced a hunt at once and won no blocker [P4].
  - Reasoned: a Blood Doll in the master phase gives the blood back in time; an unlock that costs the last blood buys a hunt.
- **Bait needs a blocker that cannot unlock.**
  - Seen: one blocker stopped three bleeds in a turn, with Majesty and then Second Tradition: Domain [P5].
  - Reasoned: against a Prince or Justicar count Second Tradition, against superior Presence count Majesty.
- **A small bleed into a combat deck can cost a vampire.**
  - Seen: two vampires were lost in combat on bleeds of 1 with too little stealth, which never landed [P7].
  - Reasoned: without the stealth to pass, let that one stay home.
- **Long range makes a block harmless.**
  - Seen: a maneuver to long range and Theft of Vitae made the fight safe, and the cards it used drew new ones [P3].
- **A wake can be played for the card it draws.**
  - Seen: heads-up, On the Qui Vive and three Eyes of Argus [AUS] on bleeds that were not going to be blocked dug up Govern
    and Foreshadowing Destruction [P7].
  - Reasoned: not Wake with Evening's Freshness, which is replaced only at your next unlock phase.
- **Before a kill, hand disruption takes the wake first.**
  - Seen: Revelations the turn before the oust [P2].
  - Reasoned: a locked minion's reduction or bounce needs its wake: discard the wake, not the card that waits for it.

## The bots as opponents (what to expect, what to test)
- **An all-locked prey can redirect a large bleed.**
  - Seen [engine table, game 5027, 2 Jan 2027, decisions 343–345] — After the predator raised a bleed from three to five,
    the human seat used On the Qui Vive and Deflection. The new target went from eight pool to three and fell next turn.
  - Reasoned — Test both the chance of a legal response and which seat gains from the new target. One success says little
    about how often a locked seat has the pair.
- **Bounces.**
  - Seen, bots only (the 24 Nov counts, CHANGELOG v0.6.238 and register 4.6: the release bytes' 240 and a five-starter run):
    Malkavian, Tremere and Ventrue hold bounces; Nosferatu and Toreador hold none (the deck lists).
  - Seen: a first target with a usable bounce bounced every bleed of 2 or more (345 of 345) and took most bleeds of 1. A bot that
    is a bounce's new target does not bounce onward (register 4.6).
  - Reasoned, not tried: a human can bleed for 1 into a bot that keeps its bounce.
- **"No block" with no modifier.**
  - Seen: after a human's "No block", the bot resolved about 1.5 s later with no "Any reaction?", and Claude's bounce was lost
    (2723) [game 1, #5].
  - RULINGS O-53 holds the proposals: `askHumansTotal` in Turn-based, or "or bounce now" in the block prompt.
- **A human's cards and counters the bots miss.**
  - Seen: the bots did not apply a human's Carrion Crows' environmental damage, and a human's Pass at the strike step counted as
    no strike [game 2].
  - Seen: the shared counters did not count the printed +1 intercept of Claude's The Dowager. Which side missed it is not traced
    [game 2, the panel's point 4].
  - Register class 4: the entries for Carrion Crows (4.21), The Dowager (4.22) and the strike-step Pass (4.23) come with C1. Play
    such cards in a match to test the readers.
  - Seen: Carrion Crows [ANI] was not applied again on v0.6.244 (4264.0) [C1b match].
- **Undirected blocks at a human table** (register 11.11; one attempt at a time since v0.6.245, RULINGS D-149).
  - Seen: two bots blocked one of Claude's undirected actions and two combats ran (529.3–670.4); a bot predator took over Claude's
    standing block of a bot's referendum (4718.4–4810.0) [C1b match, v0.6.244]. The 240 shows no such pair: it needs a human seat.
  - To watch (the 11.11 report's prediction 3): no undirected action gets two attempts at once or two combats; your Pass inside
    your own attempt declares its verdict; a bot predator says nothing until its prey has declined; your "No" ends a bot's
    block question. A bot predator behind a human prey waits for the prey's word with no clock of its own, so decline aloud
    when you do not block (the actor's It resolves also ends the wait).
- **Seen on v0.7.5 and mended there or with client v2.7.9** [D1–D2]: the second question after a bounce came back, a person's
  counters and cards that are stolen, my stealth against their intercept on the counter, the damage step after a dodge with an
  additional strike, a person's turn at one screen. Register 11.25 to 11.30 and 13.18 to 13.26 hold what is left: no blood hunt
  votes, no wait after a block, The Rack before a bleed.
- **A rush deck beats the bots' defence.**
  - Seen: one vampire that rushes every turn, with Tension in the Ranks and Fame in play, took three bots in nine rounds: 17 fights,
    and most of the pool went by those two cards and not by bleeds [D3]. The bots rescued into Tension at 3 and 5 pool, and did
    not lock the Garibaldi-Meucci Museum that would have ended the fights of an Anarch by Anarch Convert (register 13.25, 13.26).
  - Reasoned: a bot reads a fight as damage to a vampire. Beside such cards it is also a bill, and what would end the fight is
    worth that much more.
- **Good bot play to keep when tuning.**
  - Seen: Ayelech paid a blood for a second intercept from the Bowl of Convergence only when a second stealth stood, and three
    wakes in one turn met three actions [D1b, R6]. Larissa's Protected District took a bleed of 3 to nothing [D2, R8].
  - Seen: Lisa at 4 pool stayed home under a bleeder; Viktor ousted Mara and bled his new prey in the same turn; with his prey at 8
    pool and all locked he bled with all five [D2, R6, R9].
  - Seen: Viktor's bounces onto his own prey, and his oust [game 2].
  - Seen: Tobias's lethal Aire of Elation, and his Perfect Paragon read against a younger blocker [game 1, #14].
  - Seen: Tobias's Change of Target, which leaves the blocker unlocked, correct per the KRCG ruling [game 1, #14].
  - Seen: a blocked Govern the Unaligned's blood came back to the actor (the cost is paid only on success), and Majesty's combat
    end dealt no damage either way (a combat-ends strike resolves first) [C1b match, 3720.0, 4676.3].

- **What a match with v0.7.6 showed** (25 Dec: won with 4 VP in nine rounds; a second table for the votes).
  - Seen: a pool bill is not in the bots' reading of a fight: at 2 pool with Fame and Tension in play the Garibaldi-Meucci Museum
    stayed unlocked, and The unnamed burned blood to strike and fell for it (mended in part; the rest is register 13.27).
  - Seen: a 1-capacity Anarch Convert bleeds into an unlocked vampire of 7 or 10; Smiling Jack at 2 pool.
  - For the player: a scene set up on purpose (a card put into the hand, the messages left real) finds in ten minutes what a match
    does not reach in fifty: three faults of a fight's steps came that way, none from the whole match.

## Open questions for the knowledge and meta layers
- **The bounce.**
  - Today a first target always bounces a total of 2 or more, and any total when its pool is at the edge (at or under the
    critical pool, or the bleed would take it all). Otherwise a total of 1 is bounced only beyond a dynamic reserve
    (`_bounceReserve`), which reads the predator's observed pumps, the bounce share left in the library, its own pool against the
    critical pool and the prey's turns to fall.
  - Open: whether the TWD profile and the cards a seat has shown should feed that reserve, and whether a total of 2 should ever
    pass to keep the last bounce.
- **Table politics:** Kine allocations, and whom to spare and why. These belong to the meta layer (threat, offers) [game 1].
- **Reading a human:** what a human holds back, and how fast they answer. The first public evidence for that is the chat
  [games 1–2].
