# SWEEP-REGISTER — the problems the sweep finds, by class (20 Nov 2026, on bot v0.6.236; RULINGS D-135)

The owner, 19:47 (the idea) and 19:48 (kör on Claude's shape; D-135): the sweep goes on, and what it finds is collected here and worked
off one class at a time. A round takes one class: its design to the owner and the go-ahead, the build, review until clean (D-133), a
release. **A problem that changes a finished deck's play** (seen in the 240 or the V5 smokes, as Aunt Linda's employs were) **is
fixed in a release of its own**, ahead of its class's round (Claude orders those releases, D-137); the rest waits here. Not a
standing page (outside `tools/doc-budget.sh`): BOARD keeps one line per class and points here.

**An entry** is one bullet: the card or area — what is wrong; the evidence (the card's text, a ruling by its id: links stay with
the rulings database and the archive); where it was found, in brackets; its state; a fix sketch where the fault does not make it
evident; and last, in braces, what closes it (below). **States:** **active** — the bots' own play in the 240 or a V5 smoke breaks the rules: a play the text forbids, or a
printed value or window it gets wrong (counted; D-135 sends it to a release of its own, D-137 orders them); **missed** — the bots'
play there never uses a printed option (legal, weaker; counted; it waits for its class's round, D-137);
**reachable** — a deck the sims play holds the card, but no count shows the faulty path firing (the class's round measures it
first); **latent** — no deck the sims play reaches it; **human** — a human's play, which the sims never make (live at a table
whenever a human holds the card); **debt** — a trace, row or test debt with no play change. Decks are the `deck-*.json` lists of 20
Nov: the 240 plays the four starters; each of the 14 V5 smokes one other precon with them (HOWTO). The counts are from v0.6.236's
runs of 20 Nov (the 240 and the smokes at seed 1, HOWTO's commands); a scratch audit of their 21,760 plays against each vampire's
clan, sect, title and capacity found one fault, 8.3 (the play rows name no discipline level).

**Adding and closing.** A round that finds a problem it does not fix adds an entry to its class (a new class when none fits). A
fixed entry is deleted in the round that fixes it (the CHANGELOG and the PR keep it); a ruled-out one is deleted with its reason in
the PR. An active entry is fixed in a release of its own, not in its class's round (D-135; the order, D-137); it stays listed
until then.

**What closes it** (23 Dec, when the bot half took over the cards: D-154; the shared plan is #128). The word in braces, last in every entry; to count them:
`grep -oE '\{[a-z]+( [a-z0-9]+)?\}$' docs/SWEEP-REGISTER.md | sort | uniq -c`.

| in braces | it closes with | 23 Dec |
|---|---|---|
| `{card}` | the shared card file and the pass over the library (the plan's parts A and E): the entry says it right, and a reader reads it | 47, then 16 |
| `{event}` | the play event (part C): a person's play comes as facts and not as a sentence | 40, then 11 |
| `{relay}` | the relay's table of messages (part D) | 1 |
| `{rule n}` | row n of the shared rulebook (part B) | 8 |
| `{bot}` | our own code: waits for nobody | 14, then 13, then 14 |
| `{choice}` | a judgement: a design to the owner, a prediction, a measure (D-87) | 19 |
| `{owner}` | the owner's word (O-15) | 1 |
| `{test}` | a test, a gate or a trace | 7 |

The word names what closes an entry for good.

**The card file closed 31 of the 47 card entries** (23 Dec, the library made from it and `RULES.inplay` for what lies on the table), each by a check that was red before
it: `test-cardfx.js` "the sweep register's card entries", `tests/v5-cases-register.js`. They were 1.4, 2.1–2.3, 3.1, 3.2, 3.4–3.6, 5.3, 7.4, 7.7–7.9, 8.1, 8.4, 8.5, 8.8, 9.3–9.5,
9.7, 9.11, 9.12, 9.14, 9.15, 10.4, 10.19, 10.23, 10.27 and 10.28. The 16 left say why they are: the file still asks, a card is by hand, or a place in the engine is missing.

**The play event closed 28 of its 40 entries whole and seven in part, and three of ours on the way** (23 Dec, client v2.7.0), each by a case of `tests/event-cases.js` that was red before: 1.5, 4.1–4.3,
4.6–4.8, 4.11, 4.12, 4.15, 4.16, 4.20, 4.21, 4.23, 4.26, 4.29, 4.32, 4.35, 4.36, 11.2, 11.9, 11.13–11.15, 11.17, 11.18, 14.6 and 14.7; 4.4, 6.1 and 11.24. In part 4.9, 4.10, 4.13, 4.14, 4.30, 11.8 and 11.22:
what is left of each stands in it. The other five wait for a strike in the event (4.27, 4.28, 12.10) or for a word that the page does not say (11.19, 11.23).

**Migrated on 20 Nov** (each entry names its source): the pilot's riders (`history/specs/spec-sweep-pilot-2026-11-20.md` §6: *pilot*);
BOARD's card lines under "Known, not built" (*B*); BOARD's "The V5 waves' riders", that is the waves' own sections (*w1*–*w4*: each
spec's §4; *w5*: `history/specs/spec-v5-wave5-2026-11-17.md` §10 and §12.10; *w6*: `history/specs/spec-v5-wave6-2026-11-18.md` §8, its curation
queue included, and §9.1–§9.5); the V5 sweep line's problem riders (wave 2's second review, in *w2*; the latent reds, the ambers
and the cards found on the way of `specs/spec-card-sweep-2026-11-18.md` §4.3: *sweep §4.3*; its row C's misreads and known misses,
§4: *sweep §4*); RULINGS' card gaps O-3, O-4, O-21, O-23 and O-24 (stubs stay there). The criterion: a line about how a card is
read or played (its data, a finder's gate on it, a reader of its play, its record) moved; decision, ledger and estimate lines
stayed (O-12's steal pair, closed in v0.7.3; BOARD's locked routes but their Eyes of the Wild rider, 10.12). The specs keep their text as history.
What those sources hold that is done, or is not a problem, is listed at the end.

**The classes** (1–6: Claude's list of the evening, under the owner's go-ahead, 4 and 5 broadened to another seat's play and a maneuver's
source; 7–13: the migration's sorting, Claude's; 14: v0.6.238's and v0.6.239's egress reviews; 15: the tests' own debts, 23 Dec; Claude orders the rounds, D-137).
Active entries: 14.9 (v0.7.3 closed 11.21 and 12.11, and 1.6, 8.11 and 11.20 with them; the play event 11.24). Missed: none that a V5 deck reaches (v0.7.0, D-150, built 8.3, 11.1 and the missed ones; the rest are latent, human or debt).
The answer key (v0.7.1, `reports/REPORT-answer-key-2026-12-22.md`) names four of its tests by an entry here: 1.1 (closed), 10.10, 11.6, 12.6.

## 1. Retainers: version and holder
A retainer with a discipline icon is employed only by a minion with that discipline, and the level used fixes its version
[RTR 19941109] (R-46). R-47 (the owner's 19:45 answer to O-49, as Claude read it, with the rules directors' posts): the icon shows what
it takes to employ the card; once in play the effect does not depend on the holder's disciplines (a temporary discipline lost
later, a stolen retainer), unless the card restricts its own effect (Razor Bat: "The Gargoyle with this retainer") [ANK 20180612];
a retainer brought in ignoring requirements comes in at its basic version [LSJ 20100302]. Built in v0.7.1 (1.1 and 1.2, closed): the
level is stored at the employ and read by every reader of an attached retainer (`_bornOk`); another seat's says it in `as` (1.5). No entry is open.

## 2. `aggr` misreads
The compiler reads "aggravated" where the card says the opposite, misses an aggravated strike (which the weapon nullifier, Blood
Rage-class since v0.6.236, then reads as the weapon's), or drops the condition on a weapon's. [pilot] None open: the card file says it (23 Dec).

## 3. Another minion's sentence read as the player's (the rest of L-98's class)
"Cannot X", a time, or another minion's grant read as the acting player's own key. The pilot's compiler (v1.11.0–v1.11.4) strips
most of the class; these are left. [pilot]
- **3.3 Necrosis [THN]'s rider** (its environmental damage: PR #94) falls in the press step, where no finder of ours asks a strike for anything, so the level is
  closed and the bots play [thn]. · latent · opens with a reader of that moment. {card}

## 4. Another seat's play the bots do not read (the readers' rounds, D-132)
Mostly a human's: the client's line names no card, no level or no target, or the bots have no parser for it. A need on main's side
is a handoff first. Bot-to-bot gaps are marked.
- **4.5 The ban on the opponent's side, from a card of the hand** — Mind of the Wilds [ANI][AUS] (the action), Sanguine Entrapment (the round): the banned side does
  not read it, so both levels are closed to the bots. (What lies on the table is read: Dog Pack.) [pilot] · latent (no deck holds them). {card}
- **4.9 What a bot's card asks of a person** — the payments of Tension in the Ranks and Anarch Revolt are chat reminders, and a human's Rack is not read (`memo.human: false`). (A
  person's steal, burn and Privileged Position: closed by the event.) [w5 §10] · human · the page pays what a card in play asks from client v2.7.5. {event}
- **4.10 True Love's Face at a human blocker** — the card's 'as played' window passes, and the blocker's controller has no way to say that they burn 1 pool to cancel it.
  (Night Terrors and One With the Land [PRO]: closed by the event.) [w6 §8] · human · the event has no word for a price that somebody else pays. {event}
- **4.13 A bot's Yawp Court at a person's referendum** — nothing says that a person's political action has succeeded before the polling opens. (A person's Yawp Court at a
  bot's: closed by the event.) [w5 §12.10] · human · a word of the page's between the block and the poll. {event}
- **4.14 The end of a person's Week of Nightmares** for the bots' Ravnos, and a person's Ravnos, whose counters are read from their board only. (A person's counter move: closed by
  the event.) [w5 §12.10] · human · a word of the page's when the card has run out. {event}
- **4.17 An opponent's Oblivion or Depravity** — the table model reads the printed disciplines (`_scanOpp`). [w4] · reachable
  (hecata and lasombra hold Oblivion, pathcaine Depravity; bot-to-bot too). {bot}
- **4.18 A bot's frenzy combat card at my Salubri between bots** — only the rush is read. The card file has the word on the card; no reader of another seat's combat
  card asks it. [w5 §12.10] · latent (in the decks only Deep Song's rush carries the frenzy tag). {card}
- **4.22 A human's The Dowager (+1 intercept during directed actions)** — at Claude's playtest table the printed +1 was not counted
  on the block counter (game 2, the panel's point 4: Claude's own Dowager, in the human's Nosferatu starter, blocking). The
  bot blocker writes its own crypt intercept (`_cryptIntercept`); which side missed it at that table is not traced. The human
  blocker's half is traced with two other permanents: after the human's blocks the counter held none of Guardian Angel's +1 (a
  bleed at the human) or Raven Spy's +1 until the human set it (3639.9 a=1 b=0; 3868.2; 4503.6): neither the client nor a bot
  seeds it. [Claude's playtests, 25 Nov; the C1b playtest, 27 Nov; D-111 (6)] · human · trace the
  bot's half at the next human table (a bot's Dowager blocking a human's directed action); the bot could seed a human blocker's
  printed and permanent intercept into an untouched counter, as it seeds a human actor's stealth. {bot}
- **4.24 A human's hand strike at long range is booked** — the bot's vampire had maneuvered to long (Swallowed by the Night) and
  takes the human's hand strike for 3 as damage (torpor); "Most strikes are effective only at close range" (rulebook, resolve
  strike), and the bot's own fist at long deals 0 (`longFist`). [the C1b playtest, 27 Nov, 5717.9 → 5728.4] · human · a human's
  hand strike (and its boosts) reads as 0 when the range is long, said in the bot's damage line. {rule 8}
- **4.27 A human's additional strike said before the first pair** counts as the human's strike, and the bot goes on with a default hand
  strike. [main, 22 Dec] · human · the event has no strike in its first version, and no `pair`. {event}
- **4.28 The label of a human's additional strike** stays on the counter from one pair to the next. [main, 22 Dec] · human · as 4.27. {event}
- **4.30 A person's Foreshadowing Destruction [DOM], sent on, where their page keeps no accounts** — whose bonus it is weighs it [PIB 20110817]: a bot that bounces the bleed says it as it
  stands, and the acting side's page takes the +3 off against a Methuselah with 10 pool or more. With its helper off nobody does: the bot says whose it is to take off. [the answer key; the event's
  review] · human · a word of that page's own, or the person's. {event}
- **4.31 Two seats ousted by one event** — a bot takes no pool for its prey's prey since v0.7.1 (R-48); the server and the client still give
  that seat's victory point to the live predator (the v0.7.1 handoff). [the answer key] · main's half. {rule oust}
- **4.33 A card given to a Methuselah who is away** — the server answers "the card stays with you" (`err`, a text no bot reads), and the bot
  has taken it off its board already (`_v5Give`): a vampire another seat takes, with what is on it, is lost. [v0.7.2] · human · taken back on
  the code and the id the relay will give (the shared plan, part D). {relay}
- **4.34 A contested card** — two Methuselahs with one unique card in play: every copy lies face down, out of play, for 1 pool in each unlock
  phase, or is burned [rulebook:advanced-rules-contested-cards]. The bots do nothing about it, between themselves or with a person (whom the
  client reminds of the pool). Fifteen unique library cards stand in two or more of the bots' decks (Information Highway, Dreams of the
  Sphinx, Creepshow Casino, Under Siege ...). [v0.7.2, beside the contested titles] · reachable; human (a person with a bot's deck) · a word on
  the wire first: a card that lies face down has no name (the shared plan, part B, row 16). {rule 16}
- **4.37 A card of a bot's that a person cancels once it is carried out** — the event takes back a term, stealth, a bleed and its place under the limit, an intercept card, a wake, an unlock, a reduction,
  a bounce, a vote card and the price, and an action whose card is cancelled while its block question is open; in a fight a strike, an aim, a Grapple, a range that a card sets, a pump, what lasts, damage before range and what is played as the round ends; what a toll took. Damage before range, a set range and a toll wait a beat for a cancel: a later one gives the blood back, not what the fight did meanwhile. Not a maneuver, a press or a prevention; not what ends or cancels something else (Obedience, Change of Target,
  Delaying Tactics, an abstain), nor what comes after an action or a referendum; nor the cancelled block of another *bot's* minion. The bot says so (`refuse`, `too-late`, and in the chat). An Undo puts
  back what the play had changed, not what the bot has done on the strength of it. [the event's review, 23 Dec] · human · the bot waits for a word before it goes on, as at its masters (`_asPlayed`). {bot}
- **4.38 What a person's card does at a bot's board later than it is played, or for a while** — beside a page that says step 7 (client v2.7.9) the bot does its part as the card counts (`_evPart`), and
  what a referendum leaves it to pay in its unlock phase (`_evOnMeDue`: Sabbat Threat, Deploy the Hand); a vampire of its own that does not unlock in its next unlock phase stays locked by the page's line (`_onStay`, v0.7.6); no other later moment: a random discard each round (Fear of the Void Below [DAI]); a lock and a stun counter when the combat is over (Kiss of Cathari); a minion that a modifier's player chooses after the action (Weigh the Heart [AUS][SER]: no event names it). A hand that is open for a turn or a combat is shown once; a card that is taken for a while the bot
  asks back in words; a bid (Malkavian Time Auction) is the table's to say. [24 Dec, all 483 lines with a part for the bot tried] · human · marks at the round, at the combat's end and at the turn's, as the bot's own riders have. {bot}
- **4.39 A Spying Mission that is burned for +2 bleed** — nothing can be played after that until the action has resolved [LSJ 19980105]; a bot that has not answered the
  bleed yet does not know that, and may still bounce or reduce it. [the round's review, 25 Dec] · human · what comes at the moment of success (`when: resolve`) opens no window. {event}
- **4.41 What a person's card gives for a while** (Aura Reading [AUS], Enchanting Gaze, Mistress Fanchon) — the page writes a `use` event with the card's name and no card in play; the bot finds no part of its own in it
  (`_evFind` looks for a play). What the page can move it moves (`ctrl`), the rest stands in words. [client v2.7.11, 25 Dec] · human. {event}
- **4.42 Less intercept for a minion that a person chooses** (Nightshades, Ailing Spirit) — each page counts it for its own minions; a bot counts what has a line, and Sense the Sin [DAI] from the event of its play (`_atHear`).
  [client v2.7.11, 25 Dec] · human · a loss for one named minion is no term yet. {event}
- **4.43 A person's Dark Influences that lies in play** — "The next card played that would cancel another Methuselah's minion card as it is played is canceled": a bot plays its cancel into it, and the person's page says that it is
  cancelled. What the card forbids for the turn is kept (`_shuts`). [the round, 25 Dec] · human · weighed before a cancel is played. {bot}
- **4.45 A modifier played as the action is announced is met by no bot's cancel** — told before the announce, when no action is known yet (Iron Heart [POT][PRE] at Seduction or Unleashing the Bestial Soul).
  [the first review pass, 25 Dec] · latent (no deck holds Iron Heart) · the cancel weighed once the announce is heard. {bot}

## 5. Maneuvers: direction and source
Which way a maneuver goes, and where a maneuver comes from (a card, equipment, a grant).
- **5.1 A maneuver one way from a before-range card** — Dark Steel, and the second half of Angel's Gift (the first, a melee weapon of the hand, is played): their lines
  have no key, so the bots do not play them. (Equipment's is read: Blade of Bellona.) [pilot; the evening's list, D-135] · latent (no deck holds them) · the
  before-range step grants it (`_brNext`). {card}
- **5.4 Counters by posture** — only chase decks counter to close; a snipe without a ranged card keeps the close range it was given. (Beside a
  person the maneuvers go back and forth since v0.7.5, as they do between bots: whoever acts first, each may be answered.) [w1; w2] · reachable
  (banuhaqim is a snipe deck). {choice}

## 6. Records by name
A card in play is known by its name where its record should follow the card (its id). No entry is open.

## 7. Conditional and capped values
A value the text conditions or caps, compiled as a plain number.
- **7.5 Corruption counters** — Sense the Sin [dai]'s additional +1 intercept "if the acting minion has any corruption counters" and [DAI]'s malus: the bots
  count none, so the card gives its first +1, or its +2 bleed, alone. [the exactness round's egress review, pass 3; C1b] · latent (no deck). {card}

- **7.6 Conditions nobody reads** — a condition that the card file has in its own form is judged on the table when the card is weighed (`_ipIfOk`, `RULES.inplay.judge`),
  one that asks what the action requires among them (Marijava Ghoul). Left are those in the card's words: Bear-Baiting, Ilomba, Mithraic Cultist's last, WMRH Talk Radio; a bonus
  beside a cap (Bloodwork) and one of a card in torpor (Songs of the Distant Vitae [QUI]); and a price in pool on a modifier or a reaction (Special Report, Psalm of the
  Damned [pre]). [C1's readers and the lead; C1b] · latent (no deck) · the file's words get a form, or a price a payer. {card}

## 8. Requirements, conditions and gates
A requirement or a condition the text prints and a finder does not ask (the five playability layers' second and third, HARNESS), or
a legal play the bot refuses.
- **8.10 Allies as hosts** — the generic play offers an ally wherever the card does (the rules file's `aims`), but no card of that kind has a worth the bots can weigh, and
  Biothaumaturgic Experiment is by hand: its finder offers vampires only. [pilot; w3] · reachable (banuhaqim). {card}

## 9. Key and compiler shapes
A key the compiler writes and a reader reads in another shape, or a sentence shape the compiler misreads or skips.
- **9.2 Destilaria Estrela da Paraíba** — its hand size "if that Nosferatu blocks" is in the card's words, on the line that gives the +1 intercept, so neither is read.
  [w6 §8] · latent · opens with a form for the condition. {card}

- **9.13 A level's own action beside a bleed** — the bots play it as the line of the card file stands (Rayzeel's Song, Smash and Grab, Panacea, Gremlins [myt], Brutal
  Influence [POT], The Ailing Spirit [OBE]). Left are those the file has only in part: Dream World [PRE], Spirit Marionette [OBE], The Ailing Spirit [obe]; Entrancement
  [PRE] is by hand. [the card chain's reader gate; C1b] · latent. {card}

## 10. Unbuilt modes, targets and riders
A printed mode, target or rider the bots do not play on their own cards, or do not read when they meet it.
- **10.3 Free block bars** — Beast Meld-class cards have tags, no consumer. [O-21; sweep §11.10] · latent (no deck; Seduction's and the
  other V5 cards' chosen minion is a term of the action since v0.7.0, `annTerms`). {card}
- **10.7 Wave 3's ambers** — Channel 10 after a cancelled-as-played first action; Family Gathering with a mixed crypt (no message puts a
  crypt card at the bottom); Archon Investigation against Secure Haven's extra cost. [w3; pilot] · latent (no V5 deck reaches them).
  Not taken, by choice: Anarch Railroad and Fortune Teller Shop for another Methuselah's vampire, KRCG News Radio's paid half, Wall
  Street Night's investment action (no investment card in the decks). {card}
- **10.8 Wave 4's other targets** — a second Grand Ball with another free Toreador; the other seats' ready Toreadors in Toreador
  Justicar's estimate (bots only). [w4] · reachable (toreador holds the Ball ×4). (Oblivion, Charisma and Terrifying Visage on
  another Methuselah's vampire: a help the bots do not give; the two abstentions were built in v0.7.0.) {choice}
- **10.9 Wave 5's cards** — Carver's hostage counters on another seat's vampire (tracked, not shown); the special hunt at another
  seat's Ravnos (Week of Nightmares: a directed action). [w5 §10, §12.10] · reachable (one V5 deck each). {bot}
- **10.10 Wave 6's cut** — a second Absolute Tyranny's cut in one referendum (one `rc.tyr`); a District-class card's votes on an
  untitled vampire are not seen (the cut errs low); New Carthage and Eat the Rich (the same cut by clan or title, in no deck) could
  reuse it. [w6 §9.2, §9.5] · reachable (pathpower holds Absolute Tyranny ×3, nosferatu Protected District ×4) / latent. {rule 12}
- **10.11 Two entries by hand say less than the card file** — Shadow of the Beast [PRO]'s press each combat, New Moon Sigil [SPI]'s paid stealth: the generic reading would give
  both, but it leaves a card with an entry by hand alone, and the fixtures of 182f and 182i stand on those entries. [pilot] · latent (no deck). {card}
- **10.12 The route for a vampire already attempting to block** (a woken one, [ANK 20181122-2]), Eyes of the Wild's included.
  [w6 §8; B: the locked routes' last rungs] · reachable (gangrel holds Eyes of the Wild ×6). {bot}
- **10.13 Waits for bot diablerie** (O-15) — Depravity's stealth, Regent's move to the diablerist: bots never diablerise. [w4] ·
  latent. {owner}
- **10.14 Haven Uncovered, Priority Contract and Pentex™ Subversion lie on the placer's mat**, not on the vampire they were put on
  (since M2 / N3; Fame moved onto its vampire in v0.6.237, D-136): the effect rides the frozen line, but the table shows the card in
  the wrong place, and the placer-side readers (`_havenHosts`, `_contractLive`, `_pentexWatch`) look for it on the placer's board. A
  give with `attachTo` needs those readers moved to the host's board, and Priority Contract's own burn a `recall` (the bots handle
  none). Between bots that is presentation alone; a person's page finds no bearer and offers neither the rush at +1 stealth nor the
  bearer's own way to burn the card. And the card outlives its vampire: with that one burned it lay on the placer's mat for the rest of the game. [the playtest round, 24 Nov; the match of 25 Dec] · reachable (nosferatu, tremere, banuhaqim). {bot}
- **10.18 Life in the City on another Methuselah's vampire** — "Add 1 blood to a ready vampire" names no controller (the advanced
  rules 6.1.4); the entry's `own-ready` and the handler pick only mine, and v0.6.241 holds the card while I have no ready vampire:
  no legal object in the first round, a choice where another seat has one. [the exactness round's egress review, pass 2] · latent
  (no bot gives another seat blood: no ally is modelled). {choice}
- **10.20 The blocking minion's malus** — left: Council of Seraphim and Will-o'-the-Wisp [chi] (in part, or a price of X), Suppressing Fire
  (another minion plays it), and the use of Lambreta and Iara (−1 intercept on the blocker: no window weighs it). [C1's readers] · latent. {card}
- **10.21 Maluses and lasting bonuses** — what a card in play gives or takes is read from the card file (`_ipN`). Left: Peacemaker and Taking the Skin: Minion (a moment no
  finder has), Psychic Veil, Dream World [PRE], The Portrait (in the card's words), Unholy Penance [PRE] and Sins of the Cauchemar [AUS] (a card that goes on somebody
  else's minion from a combat or a reaction: no finder puts it there); Codex's and Under Siege's are by hand. [C1's readers] · latent. {card}
- **10.22 Punish [COMBAT]** — the library has both uses now; the combat one is closed, because no finder puts a card on the opposing vampire. [C1's readers] · latent (no deck). {card}

- **10.24 Riders that need a reader** (`docs/reports/readers-card-chain-2026-11-27.json`) — Khabar: Glory is played whole, its 4 pool on an oust with it. Left are Brutal
  Influence [pot]'s Orun, Abandoning the Flesh's removal from the game, Draught of the Soul, Shell Game, Walk of Caine: the card file has them in part or in the card's
  words, or no finder has the moment, and the level is closed; Madman's Quill's lasting bleed is by hand. [C1's readers, read by bot-card-reader] · latent (no deck). {card}

- **10.29 My own defence is weighed without the action** — the five places that estimate an answer to a bleed call `_equipIntercept` with no
  action, so an intercept that hangs on it is never counted (Corpse Balloon's +1). [carried since 28 Nov] · latent (no deck). {bot}
- **10.30 Crocodile's Tongue and True Love's Face wait at a person's blocker** — the blocker may pay to cancel them as they are played, and a person's page has no word for that: held in the hand against a person. [the round, 25 Dec] · human. {event}
- **10.31 Childe of the Revolution finds only an Oblivion master** — `_v5BornMaster` takes a Discipline master whose entry has `fx.discUp`, and only one card has it; the search is a "can", so nothing illegal. `gen-line-count.js` counts the line as acted on. [the engine as judge, 26 Dec] · latent (the tzimisce deck has the card, no deck of ours such a master). {card}

## 11. Windows: who is asked, and when
Who may answer an action or a card, and in which window; a line read after its window closed.
- **11.3 Out-of-turn windows** — an out-of-turn master's window (Archon Investigation, Sudden Reversal on Sudden Reversal); the rest
  of the 36 `oot` cards wait for their own triggers; two bots' Sudden Reversals at one human master (no arbiter). [w5 §12.10; w3] ·
  reachable (lasombra holds Sudden Reversal ×2, ravnos Archon Investigation ×1) / human (the two Reversals at a human's master). {bot}
- **11.5 A second block of the same action** [LSJ 20010814-2] — One With the Land's restriction again; Night Terrors' strike again.
  [w6 §8; pilot] · reachable (tzimisce, ravnos). {rule 6}
- **11.6 Night Terrors by another of my vampires** than the one that blocks [LSJ 20020612]. (The attempt itself reckons with the card since
  v0.7.0.) [w6 §8] · reachable (ravnos ×4). {bot}
- **11.8 Real-clock races** — a counter read after its window closed (the pool is spent, a `pay-cancel-late` row); a Yawp answer read after the caller's window closed (the
  owner has locked and fights alone); a human's aggravated card logged before my round starts reads as the weapon's (the nullifier's `_rndAt`). (A No that comes late: closed by the
  event.) [w6 §8; w5 §12.10; pilot] · human / latent (the sim has no real clock) · a `refuse` for the first two; the card's `rd` for the third. {event}
- **11.10 Frontal Assault's +1 pool and the loss rates** read the prey's pub pushes; Tension in the Ranks can oust a bot outside
  its turn (`_oust`). [w5 §10] · reachable (brujah, banuhaqim, pathcaine). {bot}
- **11.19 A prey who says nothing at a person's action** — an undirected action is the prey's to block first, and a bot predator speaks when the prey has
  declined (D-149). A bot that acts counts the end of a silent person's time as that word and says it since v0.7.3 (`NAME resigns the attempt to block (no
  answer).`). A person who acts says "It resolves", and a bot predator has never been asked, nor a bot with Eagle's Sight [AUS]. [v0.7.2, counting who
  answers] · human · the acting side's word for it, from a person's client too: the same line, or part C's `no` with `tg`: we write ours, and the page writes none (it has no clock on the others). {event}
- **11.22 What a bot has counted of a minion is by its name** (`_minionRec`, the forecasts): two of one name share it. (Which of two a line means: closed by the event's `cid`.)
  [v0.7.3] · reachable (tzimisce, hecata, pathdeath). {bot}
- **11.23 A person whose card lets them block another's action has little time to play it** (Eagle's Sight [AUS], Falcon's Eye [SPI]) — the acting bot goes on
  150 ms after the target's word or the end of its time, 0.8 s where the bleed would oust (at the target of a bounce too). "Hold on…" until then, and during the
  target's window, gives them as long as they want; but nobody asks them. [v0.7.3, reading 11.20] · human · the word that the acting seat waits for says who may
  still block, and by what right (part C). {event}
- **11.25 A person who fights a bot has no time for a card once both strikes are chosen** — Claws of the Dead and its like may be played then [RTR 19960112], but the
  bot resolves 0.1 s after the person's strike. Played before the strike they do the same, so it costs the surprise and nothing else. [test match, 25 Dec]
  · human · a short wait where the person's hand can hold such a card. {bot}
- **11.26 What a person may play after a block is over** (Cats' Guidance [ani]: "a locked vampire who has blocked, after block resolution") — the bot goes on 1.5 s
  after the combat. "Hold on…" gives them the time, and nobody tells them; main's page is to say it for its player when the hand holds such a card (its v2.7.11).
  [test match, 25 Dec] · human. {event}
- **11.27 A choice that my unlock phase asks of a person is not waited for** — Gnaeus Aemilius Augustinus ("your prey chooses a ready minion they control; the chosen minion takes 1
  unpreventable damage"): the bot asks in a line and a bubble and is in its minion phase 6 s later, also at a table without a clock; the page's button for it went with the phase. The person
  did it by hand. [the second match of 25 Dec] · reachable (lasombra) · `_v5OwnUnlockPhase` waits on the tempo's clock for their line or their board, as a bill does. {bot}

## 12. Combat's steps
- **12.1 Additional strikes, v2** — one source a round per side (Quickness [CEL]'s outside-the-limit rider never stacks); no impulse
  back to the acting bot after it passed; no dodge or combat ends in an additional pair
  (a steal there since v0.7.0); no
  strike card that brings one (Backstab-class: a strike and `addStrike` in one mode); a human's declaration after the bot stepped
  past Damage; the combat panel's `xa` / `xb` and labels cleared at a new pair (main,
  3 Nov §4). [w1; w2] · reachable (banuhaqim holds Hunger of Marduk ×10; Quickness in banuhaqim, brujah) / human (a human's
  declaration after Damage). {rule 10}
- **12.3 Claws of the Dead at the first strike only** — an additional pair's hand strikes are aggravated when it was played at the
  first, but it is never played for them alone. [w1] · latent. (Its price beside a strike card's, and prevention against Carrion
  Crows' damage, were built in v0.7.0; Arms of Ahriman [OBL] is offered at the first strike only, before any limited strike.) {bot}
- **12.4 Wave 2's second review** — a weapon's strike sends a clone and a play row every time; the press step waits up to 1.5 s for
  a taken line after a clean dodge. [w2] · debt (no play changes; tremere's gun) · each fixed
  with a positive test and its footprint read. {test}
- **12.6 The weapon nullifier does not model first strike** [LSJ 20040928]. [pilot] · latent. {rule 8}
- **12.8 No dodge against a combat-ends strike that was chosen first** — the answering bot sees it and strikes no more; a dodge would keep the
  after-combat damage of Catatonic Fear [PRE] or the stun of Kiss of Cathari off [LSJ 20070124] (a dodge chosen first does, since v0.7.1). [the
  answer key's review] · reachable · the dodge offered when such a rider would hurt. {rule 8}
- **12.7 Tested or traced less** — the mirror-image race (the acting bot declares, the answering bot meets it during its press
  step's first await) is tested on the 30 ms relay only; 159p tests the human-acting question through `_xBeforeLine`, not through a
  round; the `prevent-x` row's `incoming` is the plain damage (X covers aggravated damage too); Wall of Filth is counted twice in a
  receiving bot's `cardsShown` (its fx clone and its typed line, capped at 2). [w1] · debt. {test}
- **12.9 The strike checker and a dodge that brings an additional strike** — `strike-taken` flags the second pair, though nothing is wrong at the
  table. [v0.7.1's V5 series] · debt. {test}
- **12.10 A strike pressed before a bot in another tab has opened its round** is lost, by main's report; not reproduced, and every place where
  the line could be dropped has been read. A log is asked for (the v0.7.2 handoff, §3). [main, 22 Dec] · human · the combat's id, and the
  question a strike answers (part C §9.3, §9.4). {event}
- **12.12 A weapon that is burned with first strike** (Donnybrook [obf], Canine Horde [ANI], Shattering Blow [POT] of a person's) — the page burns the weapon as the strikes land and says that its strike is lost; the bot that had
  chosen it still says the strike. The person takes nothing from it. [client v2.7.11, 25 Dec] · human. {event}
- **12.13 Cards between damage before range and its resolution** (what prevents it is played since the match of 25 Dec) — both minions may play any number of cards before the damage of Outside the Hourglass [TEM] is resolved, another of the same too [ANK 20170930]; a bot's minion
  takes the damage first, and plays before range only if it stands. [the first review pass, 25 Dec] · reachable · the before-range step asked once more before the hit. {rule 8}

## 13. Choices around a card (Claude's priors; not rules)
Decisions on Claude's priors; each needs a design to the owner before it changes (D-87).
- **13.1 Haven Uncovered's look-ahead** ignores the keep-home and hunt calls (Priority Contract's no longer does). [pilot] ·
  reachable (nosferatu ×1 in the 240). {choice}
- **13.2 `_aheadNoAct`** follows the minion loop's actor order but not `_minionKeyOrder`, so the contract can misjudge which vampire
  acts first. [pilot] · reachable (banuhaqim). {choice}
- **13.3 A second Priority Contract** is held, not cycled, while one is in play; **Blood Rage [tha] (+0)** is spent like a fist.
  [pilot] · reachable (banuhaqim). {choice}
- **13.5 The card-worth engine's priors** — the removal hazard (a burnable card's life ignores the burns); the rates (a ready minion
  lost 0.3 a round, a hunt 0.5, a passed referendum 0.4, each worth three rounds) until the smoke sets them; the Ball through the
  engine; Tension's burn at a fixed 1.5 pool, not the two masters' worth; Piper played whenever the look-ahead takes the recruit
  (no check that a seat could block). [w5 §10] · reachable. {choice}
- **13.6 Sudden Reversal never cancels a master with no reading** (gain 0). [w5 §12.10] · reachable (lasombra). {choice}
- **13.7 The bot's own defence ignores its cloak** — a cloaked vampire still counts as rushable when the bot keeps blockers home.
  [w6 §9.1] · reachable (hecata, lasombra, pathdeath). {choice}
- **13.8 The voter's preview** skips a Silverson-class tax and an Alexa-class discard. [w6 §9.5] · reachable (ventrue holds Alexa
  Draper). {choice}
- **13.9 Forced Confessional [dom]** unseen in 12 matches: a pricing question first (L-9). [w6 §8] · reachable (salubri ×4). {choice}
- **13.10 No bot blocks a recruit or a rescue** — over ten decks (240 five-seat matches, v0.7.2) 0 of the 376 recruits a bot's intercept
  reached and 1 of the 497 rescues, against 137 of 327 equips and 206 of 746 stocks: the class's weight (`T4b`: 0.40 to 1.10, times factors
  below 1) hardly ever reaches the threshold of 1. My predator's new ally bleeds me every turn after. [the pair of 22 Dec] · reachable ·
  weigh the ally's own bleed as the prey, in a round with its prediction first. {choice}
- **13.11 The key referendum may be called by another vampire** than the one the last stand keeps for it: the action choice can still give the political
  card away (`_refKills`, `_polHold`). [v0.7.1's review] · reachable · a case where the key caller has no answer settles it. {choice}
- **13.12 The cancel cards** (the owner, 18 Nov: a classic case for the meta layer; D-122) — Sudden Reversal decides on simple priors (a master's worth
  to me against my next master phase action: `history/specs/spec-v5-wave5-2026-11-17.md` §12.2); to be priced from the table: the owner's threat, what the
  cancel denies, what my next action would buy. [BOARD] · reachable (lasombra ×2) · a lasombra-pinned bench that shows no loss. {choice}
- **13.13 Yewon Ong's and Alexa Draper's use in torpor** (D-111) — no vote from torpor, but a card cycled. [BOARD] · reachable (lasombra, ventrue) · when a
  card is priced against a random draw. {choice}
- **13.14 The forecast of my predator's bleeds is about three times what comes** — what a bot lost in a round is 0.36 of what it had expected (288 matches of the
  starters, 4,342 rounds), 0.32 and 0.45 at five seats with ten decks; on 18 Sep it was 0.66, and the aim is 1.0 ± 0.2 (`gen-forecast-calibration.js`). The figure
  counts what got through, after my own blocks and bounces, so a part of it is the defence at work. The forecast decides who stays home and
  how many turns I have left; v0.7.0 found that three decks do better with nobody kept home (+0.20 VP a match). [measured 23 Dec] ·
  reachable (every deck) · first the bleeds *announced* at me beside the forecast, then a paired measure with it scaled. {choice}
- **13.15 Another body blocks than the one that was weighed** — in 1,047 of 13,373 blocks whose judgement named a body (7.8 %, 528 matches), and in 986 of them a card was
  played in between: what wakes or unlocks (Guard Dogs, Eyes of the Wild, On the Qui Vive, Second Tradition: Domain) brought another minion. The combat was priced for Underbridge
  Stray and The Dowager stood in it. [BOARD's chump gate, counted 23 Dec] · reachable (nosferatu first) · the two made one: the judgement weighs the body the route
  brings, or the commit takes the body that was judged (`_pickBlocker`, both paths). {choice}
- **13.16 A rush at a vampire with Fame on it** has a flat bonus among the targets, not a price in the pool it takes from the vampire's owner. [O-10, BOARD's Fame chain; the chain itself
  runs] · reachable (nosferatu, brujah). {choice}
- **13.17 The card after an action is weighed before the action is seen** — at a table's pace the bot's own "It resolves" stands in its queue for up to 7 s, and it weighs
  Freak Drive or a location's lock meanwhile, on the pool it had before its bleed ousted the prey ("survival" at 6 pool, with 6 more on the way). [v0.7.3's first try at 11.23,
  where every bot waited for its phrase: 24 of the 240 parted, 21 of them at Freak Drive, and a match took as long as before] · reachable (ventrue, tremere) · the bot weighs when its
  phrase has left, as it does since v0.7.3 where a person sits. {choice}
- **13.18 No bot burns the Edge for a vote** — the Edge is one vote in a referendum [rulebook: political actions], and no code of the bots' spends it. In the
  test match of 25 Dec (v0.7.5) a bot with the Edge was outvoted 5 to 4 twice in a row by its own prey, who went from 1 pool to 4 and took 1 of its last 3: with
  the Edge burned both referendums fail. A price for the Edge (the pool of the next unlock, who takes it), then one more vote where it turns the result. {bot}
- **13.19 Pool spent at the end of a losing game** — the same match: at 5 pool under a predator that had bled for 7 the turn before a bot paid 2 for a Vessel and a Wider
  View; at 7 pool, heads-up, 2 for a Pentex(TM) Subversion on a minion that lay locked, with nobody unlocked on that side ("cannot block" buys nothing this turn);
  one transfer went on a Wider View's swap and three lapsed, where four burn it for 2 pool. Same root as O-52. {bot}
- **13.20 The last pool's own defence** — at 4 pool, with three vampires of its predator's about to unlock, a bot bled with all four of its own (3, 1, 1, 1) and kept
  nobody at home; at 1 to 3 pool the keep-home price does not rise fast enough. Measure on tables where a bot stands at 5 pool or less. {bot}
- **13.21 A rush at a vampire that must not lose is weighed like any other** — the second test match of 25 Dec: a bot let two rushes in one turn through at its Prince (1 blood,
  then 0, a Fame of mine on him) at stealth 0 with an 8-capacity vampire unlocked and full: torpor, 3 pool, then diablerie by its own predator. The react window's sum has neither
  the target's blood nor what lies on it (`T5/rush as prey`, 0.45); 13.16 is the same gap on the rusher's side. {bot}
- **13.22 A block accepted with the way out in hand** — the same match: a vampire at 0 blood that had to hunt was blocked 1 to 1, and the bot stopped there ("outstacked") with a
  stealth card in its hand and Pass Through Shadow on the vampire (burn: +1 stealth), which the count of what it can still add leaves out; any fight at 0 blood is torpor, so
  stopping cost the vampire. The Coven stood unlocked beside it, 2 blood before the hunt would have saved it, too, and went to another in the discard phase. {bot}
- **13.23 Nobody votes in a blood hunt** — the same match, a person's diablerie: the prey held back 2 votes ("nothing in it for me") on the vampire of its predator that had just eaten its
  Prince, and three more bots said nothing either. BOARD, "Blood-hunt voting". {bot}
- **13.24 Two of four actions on the theft of a location** — the same match: with its prey at 8 pool and everybody there locked, a bot spent two actions and 2 blood on taking The Rack
  ("steal: 8.24") and bled not at all in that turn; in the turn before, the same two had bled for 2. What the location gives is weighed, what the actions would have done is not. {bot}
- **13.26 A rescue into Tension in the Ranks** — at 3 and at 5 pool, 2 blood for a vampire with none, and each time one of the two was in torpor again a turn later, for one more pool. [the same match] {bot}
- **13.27 Choices seen in the match of 25 Dec 2026 on v0.7.6** — a capacity 1 vampire sent twice into an unlocked vampire of 10; Pentex(TM) Subversion (2 of 7 pool) so that a bleed of 1 is not blocked; Smiling Jack played at 2 pool; a vampire of 9
  that pays 4 blood to rescue two small ones beside a predator that fights; 2R aggravated for 1 blood not taken against 3 blood, where it would have cost the prey pool. The Museum, the paid strike and Versailles of that match are mended. {bot}
- **13.28 Pool spent when nearly out** — in 80 games 122 masters and 5 influence phases left the payer below 6 pool, one 3 to 1. The masters' half is O-52's, measured on 22 Dec: no matter. Two blind readers name the other half, transfers under some 10 pool that bring nobody: not counted yet. [the bots compared, 26 Dec] · judgement. {bot}
## 14. Hand size and replacement
The rulebook, drawing cards: "Whenever you play a card from your hand, you draw another from your library to replace it (unless
card text says otherwise). ... Whenever an effect changes your hand size ... immediately discard down to or draw up to match your
hand size." [ANK 20180318]: "Cards that are not replaced count against the hand size." 14.1–14.3 were fixed in v0.6.239 (a card
played in another seat's turn, Elder Library's +1 in the turn it enters, the discard phase's replacement); its egress review
found these.
- **14.4 A draw in flight is not in the hand count** — `_handCount` adds the replacements owed, not the draws sent whose card has
  not arrived. Two paths: (a) my discard phase draws a 'discard' hold's replacement at its start (Mirror Walk), and Dreams of the
  Sphinx's +2 expiring after it (`_revertHandSizeBonus`) before that card arrives counts the excess one short, the hand ending a
  card over; (b) a replacement 14.1 draws at the end of another seat's turn (at its "Turn passed.") can still be in flight when my
  turn starts, and at pace 0 `_playTurn` reaches Dreams' +2 lock with no wait: it draws one too many (the egress review's pass 3
  probe: 3 for 2, the hand at 10 of 9; at the turn's end the +2 expires and the hand is shed down again). [v0.6.239's egress] ·
  (a) latent (tremere and pathdeath hold Mirror Walk, neither Dreams); (b) reachable in the arena only (pace 0 on a real server;
  malkavian holds Dreams and reacts out of turn) — at the client's pace the turn start waits a beat after "Turn passed." and the
  card lands first (the 240, the hotseat, a paced table) · count the draws in flight in `_handCount`: + each draw sent, − at a
  hand `drew` and at the server's "The library is empty." `err`, reset at `dealt` (the hotseat bridge answers an empty library
  with nothing: read `libN` too). {bot}
- **14.8 A bot's card is replaced when its action is over**, not at once as the rulebook has it: through an action, its block and its combat it plays with the hand that it began with (`_flushDraws` comes after the action, `_replaceLate`
  after somebody else's). Legal cards go unseen in a long fight, and what gives more cards in one is worth nothing to it: Infernal Pursuit, Aura Reading [AUS]. [the round of v0.7.6, 25 Dec] · missed · a draw after each play that
  nothing holds back (`_replHold`); the finders keep indices of the hand over a beat, and those have to be names first. {bot}
- **14.9 Eight cards in the hand turn after turn** — against the rule quoted at the top, in 16 of 80 games. hacking (9 games): `_ashurResolve` puts Ashur Tablets' card in the hand and nobody discards down. pathpower (2) and malkavian (5) hold no such card: not looked into. [the bots compared, 26 Dec] · active. {bot}

## 15. Tests, gates and traces (no play change)
- **15.1 What the scenario bench does not reach** — the 22 bleed cards the action scorer keeps (its "kept" class) and the cards played only through a
  rush have no gate. [the card chain, 27 Nov] · debt. {test}
- **15.2 Shapes no test checks** — the form of an `unread` condition, and this register against the decks: an entry that says latent while a deck
  holds its card. [C1, C1b] · debt. {test}
- **15.3 C1b's untested half** — Bonding's stealth mode, and the tie at a human's block. [C1b] · debt. {test}
- **15.4 Traces** — Pass Through Shadow's strike has no name on the counter; no row says that a title was yielded; a call-off during a *queued* combat was
  read and not run. [v0.7.2's reviews] · debt. {test}

## Not migrated: done since, or not a problem
- *w1*: the round restrictions (the first-round strikes failing closed, three cards untagged, Riposte in round 1) — read since
  v0.6.214 (`_roundReqOk`, Riposte's check in the combat-ends finder); compiler v1.9.5 tags the three cards.
- *w2*: Soul Burn's opposing weapons — read since v0.6.236 (R-41). Sanguine Entrapment and Skin Trap compiled as their own — the
  pilot's negation strip (v0.6.236) ends the misread; Sanguine Entrapment's ban on the other side is 4.5. The grants from Hunter's
  Mark, Fleetness and the experiment — built by the pilot (D-134).
- *w2*: the Brujah crypt's +1 strength under Torn Signpost — read since v0.6.219 (`_cryptStrengthMod` in the strike pick beside
  `_pumpStr`; the brujah smoke: Valeriya Zinovieva's fist 4 under [POT], Octane's and Elen Kamjian's 3; pass 3's read).
- *w3*: Sudden Reversal held — built in wave 5b (D-122); the masters "still played blind" — built in waves 4 and 5 (D-106, D-120).
- *w5 §10*: the notes on what was built otherwise than §3 (Anarch Revolt's bill in `_w5Unlock`, Frontal Assault's bill and its
  worst case, Carver's freeing of my own hostage, The Rack's choice) — records of the build, not problems; its Tension and Piper
  notes are 13.5. *w5 §12.10*: its note on which built human paths are live with the menu's decks (a human's Sudden Reversal at a
  bot's master, a human's `cancel` of a Deep Song rush, a human's Week of Nightmares) — a status, not a rider; the missing line
  after a human's Sudden Reversal is 4.8.
- *w4*: a human's Grand Ball pair — read since v0.6.225 (D-113 (3), `_humanBallFree`). A printed regent or justicar on another
  seat's table — read since v0.6.217's egress review (`_titleInPlay`, section 162w).
- *w6 §8*: Deep Ecology's "Requires an Anarch" — every finder asks it since v0.6.236 (K2). Night Terrors' strike — built by the pilot
  (D-134), and with it the ledger's `strikeCE` reading went (its curated entry carries `ceGrant`); Hunting the Quarry — C's combat
  round (D-134; BOARD's V5 sweep line keeps it). Elder Intervention's "during a bleed action directed at you" and Speak with Spirits
  [ani]'s bleed — `onlyBleed` since v0.6.235. Momentary Delay's `press` misread — the pilot's compiler left it no mode (unread now:
  C's).
- *B*: `_wakeCard()` vampire-blind — every site the line named reads the vampire since v0.6.233 and v0.6.235 (`_wakeCardFor`); the
  blind calls left open a window (`_rushWindowOpens`, `_burnWindowOpens`) or shade the undirected block decision's `lockCost`, not a
  play.
- *sweep §4.3*: the seven reds the bot could break — fixed in v0.6.235 (D-127). *sweep §4*: of the six misreads, Priority Contract
  was read again by the pilot (D-134), and Target Vitals has had no mode since the pilot's strip (unread now: C's); the other four
  are 9.6, 9.8 and 9.9.
- BOARD's V5 sweep line keeps C's own scope: the title family, the ledger's grade column (spec §11.10), Hunting the Quarry.
