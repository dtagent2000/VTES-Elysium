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
| `{event}` | the play event (part C): a person's play comes as facts and not as a sentence | 40 |
| `{relay}` | the relay's table of messages (part D) | 1 |
| `{rule n}` | row n of the shared rulebook (part B) | 8 |
| `{bot}` | our own code: waits for nobody | 14 |
| `{choice}` | a judgement: a design to the owner, a prediction, a measure (D-87) | 19 |
| `{owner}` | the owner's word (O-15) | 1 |
| `{test}` | a test, a gate or a trace | 7 |

The word names what closes an entry for good. Where the sketch needs only our own code (4.12 between bots, 11.18), it may be built sooner.

**The card file closed 31 of the 47 card entries** (23 Dec, the library made from it and `RULES.inplay` for what lies on the table), each by a check that was red before
it: `test-cardfx.js` "the sweep register's card entries", `tests/v5-cases-register.js`. They were 1.4, 2.1–2.3, 3.1, 3.2, 3.4–3.6, 5.3, 7.4, 7.7–7.9, 8.1, 8.4, 8.5, 8.8, 9.3–9.5,
9.7, 9.11, 9.12, 9.14, 9.15, 10.4, 10.19, 10.23, 10.27 and 10.28. The 16 left say why they are: the file still asks, a card is by hand, or a place in the engine is missing.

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
Active entries: 11.24, twice in 240 matches (v0.7.3 closed 11.21 and 12.11, and 1.6, 8.11 and 11.20 with them). Missed: none that a V5 deck reaches (v0.7.0, D-150, built 8.3, 11.1 and the missed ones; the rest are latent, human or debt).
The answer key (v0.7.1, `reports/REPORT-answer-key-2026-12-22.md`) names four of its tests by an entry here: 1.1 (closed), 10.10, 11.6, 12.6.

## 1. Retainers: version and holder
A retainer with a discipline icon is employed only by a minion with that discipline, and the level used fixes its version
[RTR 19941109] (R-46). R-47 (the owner's 19:45 answer to O-49, as Claude read it, with the rules directors' posts): the icon shows what
it takes to employ the card; once in play the effect does not depend on the holder's disciplines (a temporary discipline lost
later, a stolen retainer), unless the card restricts its own effect (Razor Bat: "The Gargoyle with this retainer") [ANK 20180612];
a retainer brought in ignoring requirements comes in at its basic version [LSJ 20100302]. Built in v0.7.1 (1.1 and 1.2, closed): the
level is stored at the employ and read by every reader of an attached retainer (`_bornOk`).
- **1.5 A retainer from another seat with no marker** — the table's own marker (`sup`, played at superior) says which version it is; one that
  comes without it is read at its holder's level, so a holder with the superior discipline reads too much. [v0.7.1] · latent (Puppet Master
  and Graverobbing take a vampire to another seat with its retainer, but the holder is still the vampire that employed it) · no marker =
  basic, once the client writes the marker on a human's retainer. {event}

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
- **4.1 A human's rush card** — with the helpers on, the client writes the bots' own line for it from v2.6.194 (`VAMP enters combat with NAME's
  VAMP (CARD [LVL]).`: the card, its ban and its grant are read). Without them a human's rush is read from chat (`rush`, D-55's interim),
  naming no card. [the evening's list, D-135; main, 22 Dec] · human. {event}
- **4.2 A human's Haven Uncovered** — the frozen line does not arm `_havenHost*` for a human's card; the rush through it is read from client
  v2.6.194 (4.1's line). [B; main, 22 Dec] · human. {event}
- **4.3 A human's Priority Contract** names no chosen vampire, so no bot records it. [pilot] · human. {event}
- **4.4 Adaptive skips a maneuver a human holds without a card** — with an empty hand `_phaseSkip(1)` skips a vampire's own
  maneuver each combat (Abaddon, salubri; no crypt key) and one granted this combat (Guard Dogs [ANI], a rush card's
  `maneuverGrant`); only a card on the minion is read (since v0.6.194). [B; pilot] · human (nosferatu, ravnos hold Guard Dogs) ·
  read them, or never skip step 1. {bot}
- **4.5 The ban on the opponent's side, from a card of the hand** — Mind of the Wilds [ANI][AUS] (the action), Sanguine Entrapment (the round): the banned side does
  not read it, so both levels are closed to the bots. (What lies on the table is read: Dog Pack.) [pilot] · latent (no deck holds them). {card}
- **4.6 A human's bounce card** — a human's bounce of a bot's bleed is read since v0.6.237 (D-136): the client's bot ring
  (v2.6.187) writes the re-announce the acting bot follows and a bot at the new seat arms from (so a HUMAN's bleed bounced by a
  human to a bot arms too), and a typed `bounce <name>` (the bot writes the re-announce); the card's play line is not read, the owner:
  many cards bounce. Left: a bounce card played from the hand with no ring and no typed line moves nothing. (The onward bounce, a
  bot that is a bounce's new target sending it on, was built in v0.7.0.) [B; O-3; the playtest round] · human. {event}
- **4.7 A human's Change of Target after a right-click action** names no vampire or another: `_onCot` misses it. Main (11 Nov §1):
  such a line from the blocked seat within `_myBlockOf`'s 30 s is that vampire's. [B] · human (toreador ×2). {event}
- **4.8 A human's Sudden Reversal at a bot's master**: no line says it cancelled the master (main, 19 Nov). [B: the waves' riders
  line] · human · main's line first (a handoff). {event}
- **4.9 A human's steal or burn of a bot's card in play** has no frozen line (the client's action line names no card in play); a
  human's Tension in the Ranks, Anarch Revolt and Privileged Position payments are chat reminders; a human's Rack is not read
  (`memo.human: false`). [w5 §10] · human. {event}
- **4.10 A human's block-cancel is not read** (a bot's True Love's Face waits at a human blocker); a human's Night Terrors at a bot
  actor (the bot reads no human's stealth-zero: its counter keeps the stealth) and a bot's at a human actor; a human's One With
  the Land [PRO] (its mode is not on the play line). [w6 §8] · human. {event}
- **4.11 A human's rush at a bot's cloaked vampire** — the bot does not object. [w6 §9.1] · human. {event}
- **4.12 Another seat's vote cards** — a human's Absolute Tyranny (the bots read no human's vote cards) [w6 §9.2]; ballots (votes
  from cards) can hide a seat's voters from Scalpel Tongue or mislead it: a Primogen's 1 vote and a card's 1 read as a Prince's 2,
  and the Prince is named [w4]. · human / reachable (toreador holds Scalpel Tongue ×4). {event}
- **4.13 Yawp Court across seats** — at a human's referendum, and a human's Yawp Court at a bot's (the window opens; the human has
  no answer but chat). [w5 §12.10] · human. {event}
- **4.14 A human's Week of Nightmares and Ravnos** — a human's counter move; a human's Ravnos read from its board only; a
  human-controlled Week of Nightmares' end for the bots' Ravnos (the ravnos deck in the menu since v0.7.0). [w5 §12.10] · human. {event}
- **4.15 A human blocker's Visage pool** — the bot tells the human; nothing checks it. **A human's directed action of unknown
  kind** at my pool may be a bleed, so a bot may block it even under that human's Ball. [w4] · human. {event}
- **4.16 The acting bot accepts a human's block of a barred action** (every bar). [w4] · human. {event}
- **4.17 An opponent's Oblivion or Depravity** — the table model reads the printed disciplines (`_scanOpp`). [w4] · reachable
  (hecata and lasombra hold Oblivion, pathcaine Depravity; bot-to-bot too). {bot}
- **4.18 A bot's frenzy combat card at my Salubri between bots** — only the rush is read. The card file has the word on the card; no reader of another seat's combat
  card asks it. [w5 §12.10] · latent (in the decks only Deep Song's rush carries the frenzy tag). {card}
- **4.20 A human's Mirror Walk [THA]** — a bot blocker reads a bot actor's lines (RIDER_STEALTH, BLOCKED_LOCK; v0.6.241), not a
  human's: the client writes the level into a human's play line by default (`playLineHtml`; the table helper `modeChoice`, off in
  tournament mode or when the host locks it): `VAMP plays Mirror Walk [THA].`, or `Mirror Walk [THA] was played.` with no acting
  vampire named. RIDER_STEALTH reads only the bot's `: +N stealth.` shape and nothing is said at the block, so the bot's blocker
  begins its combat. [the exactness round; its egress review, pass 3] · human · a reader for the client's play line (the level;
  the actor from the line or the action); with the helper off, the human says it (a chat word the blocker reads, as `bounce`). {event}
- **4.21 A human's Carrion Crows** — the environmental damage of a human's Crows (1R [ani], 2R [ANI], each round during normal strike
  resolution) is not applied to the bot's minion: the bot narrates the strike alone and does not read a later change on the counter.
  Not 12.3 (the bot's own prevention against Crows). [Claude's playtest game 2, 25 Nov, 1474.3 and 2817; the 26 Nov handoff's
  check; the C1b playtest, 27 Nov, at [ANI], 4237.8–4264.0] · human · a reader of a human's Crows play line (its level) that adds
  the damage in each round's strike resolution. {event}
- **4.22 A human's The Dowager (+1 intercept during directed actions)** — at Claude's playtest table the printed +1 was not counted
  on the block counter (game 2, the panel's point 4: Claude's own Dowager, in the human's Nosferatu starter, blocking). The
  bot blocker writes its own crypt intercept (`_cryptIntercept`); which side missed it at that table is not traced. The human
  blocker's half is traced with two other permanents: after the human's blocks the counter held none of Guardian Angel's +1 (a
  bleed at the human) or Raven Spy's +1 until the human set it (3639.9 a=1 b=0; 3868.2; 4503.6): neither the client nor a bot
  seeds it. [Claude's playtests, 25 Nov; the C1b playtest, 27 Nov; D-111 (6)] · human · trace the
  bot's half at the next human table (a bot's Dowager blocking a human's directed action); the bot could seed a human blocker's
  printed and permanent intercept into an untouched counter, as it seeds a human actor's stealth. {bot}
- **4.23 A human's Pass at the strike step** — the bot counts it as no strike (0 damage), but the rulebook makes the hand strike the
  default: "Each minion chooses their strike … by default from a hand strike" and "The default strike is a hand strike"
  (https://archon.vekn.net/help/rules#choose-strike, #hand-strike). Seen with a second gap: after a human's combat card the bot
  moves to the next step, so the human's next Pass answers one step later (Claude's strike step became a Pass, 2797.6 → 2816.8).
  [Claude's playtest game 2, 25 Nov] · human · a human's Pass, or no strike line by the step's end, reads as a hand strike (the
  minion's strength at close range, nothing at long range); the step waits for the human's answer to its own question. {event}
- **4.24 A human's hand strike at long range is booked** — the bot's vampire had maneuvered to long (Swallowed by the Night) and
  takes the human's hand strike for 3 as damage (torpor); "Most strikes are effective only at close range" (rulebook, resolve
  strike), and the bot's own fist at long deals 0 (`longFist`). [the C1b playtest, 27 Nov, 5717.9 → 5728.4] · human · a human's
  hand strike (and its boosts) reads as 0 when the range is long, said in the bot's damage line. {rule 8}
- **4.26 A human's directed card action, a diablerie, a rescue of another Methuselah's vampire** is news to a bot, not a question: it
  answers once somebody says "Any blocks?" (client v2.6.193's Stage says it after 1.3 s). [main, 22 Dec] · human · with the structured
  play event (D-151). {event}
- **4.27 A human's additional strike said before the first pair** counts as the human's strike, and the bot goes on with a default hand
  strike. [main, 22 Dec] · human. {event}
- **4.28 The label of a human's additional strike** stays on the counter from one pair to the next. [main, 22 Dec] · human. {event}
- **4.29 A human's action that goes on after a block** (Form of Mist) — the bots carry their own cards over from a bot's line (`V5_MIST`); a
  human's says nothing they read, so what they played on the action does not come again at a second block (R-48). [the answer key] ·
  human · with the structured play event (D-151). {event}
- **4.30 A human's Foreshadowing Destruction [DOM], sent on** — a bot that bounces it to a Methuselah with 10 pool or more keeps its +3 in the
  amount it says; a bot actor's own is taken off since v0.7.1. [the answer key] · human · the card and its level from the play event. {event}
- **4.31 Two seats ousted by one event** — a bot takes no pool for its prey's prey since v0.7.1 (R-48); the server and the client still give
  that seat's victory point to the live predator (the v0.7.1 handoff). [the answer key] · main's half. {rule oust}
- **4.32 A human's toll** (Where the Veil Thins [OBL], Seeds of Terror, Unthinkable Humiliation) — client v2.6.195 writes the term for a
  person's card and my blocker pays or resigns on it, as on a bot's; an older client says nothing. [the answer key's review] · human · seen in
  one match with a person, then out. {event}
- **4.33 A card given to a Methuselah who is away** — the server answers "the card stays with you" (`err`, a text no bot reads), and the bot
  has taken it off its board already (`_v5Give`): a vampire another seat takes, with what is on it, is lost. [v0.7.2] · human · taken back on
  the code and the id the relay will give (the shared plan, part D). {relay}
- **4.34 A contested card** — two Methuselahs with one unique card in play: every copy lies face down, out of play, for 1 pool in each unlock
  phase, or is burned [rulebook:advanced-rules-contested-cards]. The bots do nothing about it, between themselves or with a person (whom the
  client reminds of the pool). Fifteen unique library cards stand in two or more of the bots' decks (Information Highway, Dreams of the
  Sphinx, Creepshow Casino, Under Siege ...). [v0.7.2, beside the contested titles] · reachable; human (a person with a bot's deck) · a word on
  the wire first: a card that lies face down has no name (the shared plan, part B, row 16). {rule 16}
- **4.35 A person's Hard Case** ("cancel the resulting combat") — the acting bot goes on into the combat. [main, 22 Dec] · human · `end` of the
  play event (D-151). {event}
- **4.36 Votes in three channels at once** (a menu line, the counter, or both) under-count at a table with people; Protected District's votes
  come from the counter only. [BOARD; `specs/spec-referendum-terms-2026-09-18.md`] · human · one event a vote (`vote`: the shared plan, part C
  §9.1). {event}

## 5. Maneuvers: direction and source
Which way a maneuver goes, and where a maneuver comes from (a card, equipment, a grant).
- **5.1 A maneuver one way from a before-range card** — Dark Steel, and the second half of Angel's Gift (the first, a melee weapon of the hand, is played): their lines
  have no key, so the bots do not play them. (Equipment's is read: Blade of Bellona.) [pilot; the evening's list, D-135] · latent (no deck holds them) · the
  before-range step grants it (`_brNext`). {card}
- **5.4 Counters by posture and against a human** — only chase decks counter to close; a snipe without a ranged card keeps the
  close range it was given; against a human the bot maneuvers to long and reads the human's maneuver after it decided (the phase
  walk's range step, v0.6.165). Wave 1 had said the finders only maneuver to long; wave 2's back-and-forth (R-41) built the chase
  half. [w1; w2] · reachable (banuhaqim is a snipe deck) / human. {choice}

## 6. Records by name
A card in play is known by its name where its record should follow the card (its id).
- **6.1 Haven Uncovered** — `_havenHosts` finds another placer's Haven by its name on that board, so one that left play while its
  host stays ready reads live if the placer holds another (a rush through a gone Haven, a cloak spent for it); L-60: P2 fixed the
  contract's. [B; pilot] · latent / human (it needs a second Haven of that placer's; each deck holds one) · the record follows
  the card, as the contract's does. {bot}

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
  none). [the playtest round, 24 Nov] · reachable (nosferatu, tremere, banuhaqim; presentation: the effect is right). {bot}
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

## 11. Windows: who is asked, and when
Who may answer an action or a card, and in which window; a line read after its window closed.
- **11.2 A human's directed action without a "Target:" suffix** opens the window at every seat (`_obsTarget` 0), so a bot that is
  not its target may block it. [w6 §8] · human. {event}
- **11.3 Out-of-turn windows** — an out-of-turn master's window (Archon Investigation, Sudden Reversal on Sudden Reversal); the rest
  of the 36 `oot` cards wait for their own triggers; two bots' Sudden Reversals at one human master (no arbiter). [w5 §12.10; w3] ·
  reachable (lasombra holds Sudden Reversal ×2, ravnos Archon Investigation ×1) / human (the two Reversals at a human's master). {bot}
- **11.5 A second block of the same action** [LSJ 20010814-2] — One With the Land's restriction again; Night Terrors' strike again.
  [w6 §8; pilot] · reachable (tzimisce, ravnos). {rule 6}
- **11.6 Night Terrors by another of my vampires** than the one that blocks [LSJ 20020612]. (The attempt itself reckons with the card since
  v0.7.0.) [w6 §8] · reachable (ravnos ×4). {bot}
- **11.8 Real-clock races** — a counter read after its window closed (the pool is spent, a `pay-cancel-late` row); a Yawp answer
  read after the caller's window closed (the owner has locked and fights alone); a human's aggravated card logged before my round
  starts reads as the weapon's (the nullifier's `_rndAt`). [w6 §8; w5 §12.10; pilot] · human / latent (the sim has no real clock). {event}
- **11.9 A reopened poll** closes at once when every other seat has voted or passed (the boost's poll too): between bots nothing
  changes, a human who has not passed gets the vote clock again. [w4] · human. {event}
- **11.10 Frontal Assault's +1 pool and the loss rates** read the prey's pub pushes; Tension in the Ranks can oust a bot outside
  its turn (`_oust`). [w5 §10] · reachable (brujah, banuhaqim, pathcaine). {bot}
- **11.13 The pool question's window seeds 0 stealth for an undirected action** -- a blocker bot seeds an untouched counter with the
  rulebook's default (`_commitBlock`, `baseSt`), but the window a human's play line and "Any blocks?" open (`kind: 'asked'`) seeds 0
  whatever the action: a basic undirected action carries +1 (R-14: hunt, equip, employ, recruit, political, own rescue), a card its
  printed stealth (Creeping Sabotage's "+1 stealth action"). [the 11.11 round, from the C1b playtest's 528.9: "stealth 0 vs
  intercept 0"] · human · the default from the remembered verb and card (`o.verb`, `o.card`, cardfx `actStealth`). {event}
- **11.14 A human's action card with no Ⓓ the bot reads is "unknown"** -- `_actDirected` returns null for a play line whose mode
  has no `dir`, so the pool question's window keeps a cross-table bot's block step (at the C1b playtest's Creeping Sabotage Viktor
  weighed it); the rulebook: a card without Ⓓ is undirected. Two cardfx gaps first: Inside Dirt's `dir` sits on the row, not its
  mode, and Revelations' inside `fx`. [the 11.11 round] · human · null becomes false once every Ⓓ of KRCG's text is a `dir` (a check beside the
  compiler's). {event}
- **11.15 A reaction card's line drops the pool question's answer** -- `_pqAnswer` drops an answer once the short-term memory has
  moved on (`q.obs !== this._obs`; the owner's decision A of 15 Sep: the next action overwrites it), and any play line replaces
  that memory: a human prey's intercept card, played while a bot predator waits for the actor's answer, leaves the predator with no
  window, and it says nothing; the action's own menu row after its card does the same when it lands while the question is open
  (every bot's answer dropped: no window, nothing deducted at It resolves). [the 11.11 round, a probe on v0.6.244 and v0.6.245;
  the row: its review's pass 5, the base too] · human (the row with one human; the card with two) · the answer is `q.obs`'s unless
  a newer action replaced it, the record's own minion's row being none (`_newerAction`). {event}
- **11.17 An action's menu row after its card line is a second record** -- the row the client's Actions menu writes for an undirected
  card action (`takes an undirected action`, `calls a political action`: the protocol, v2.6.137) opens a record of its own
  (`_parseUndirected`, its announce now), so after the human's card, "Any blocks?" and the pool answer it replaces the asked record
  (the stake dropped: amount 0 at T6), and a block attempt made between the card and the row is older than the new announce, so the
  prey's Pass inside it reads as a decline and the bot predator attempts over it (D-149 broken in that order; v0.6.244 let it
  attempt anyway). [the 11.11 round's review, pass 6; the stake: the base too] · human (one human: the card, "Any blocks?", then
  the menu row) · one record per action across its card line, its row and the pool question -- the earliest announce, the row's
  direction, the answer's stake -- with 11.15's remembered action in a field of its own. {event}
- **11.18 `status()` runs ahead of the lines** — it can name the next question while the line that asks it is still paced; a human's
  answer sent in that moment counts for a question nobody has seen. [main, 22 Dec] · human · an answer before the question's line is
  on the wire (`_wired`) is not taken. {event}
- **11.19 A prey who says nothing at a person's action** — an undirected action is the prey's to block first, and a bot predator speaks when the prey has
  declined (D-149). A bot that acts counts the end of a silent person's time as that word and says it since v0.7.3 (`NAME resigns the attempt to block (no
  answer).`). A person who acts says "It resolves", and a bot predator has never been asked, nor a bot with Eagle's Sight [AUS]. [v0.7.2, counting who
  answers] · human · the acting side's word for it, from a person's client too: the same line, or part C's `no`. {event}
- **11.22 A line that means one of two** — a seat can hold two ready minions of one name (Childe of the Revolution, most allies). Since v0.7.3 the
  state says which one a line means: who is locked, which one bears the card, whose id stands on the combat's counter. Not yet at the line of a person who acts:
  their client sends the board 0.6 to 1.5 s after it, and until then the lock points at the other one. Where the state does not say, the bots agree or count one:
  a rush at NAME is a rush at the first ready one that fits, on both sides; of two unlocked ones that could be blocking, the first until the combat begins; "NAME
  cannot block this action" binds both; what a bot has counted of a minion (`_minionRec`) and the forecasts know a name and not a body. [v0.7.3] · reachable
  (tzimisce, hecata, pathdeath) · the event's `by` and `on` carry the card's id. {event}
- **11.23 A person whose card lets them block another's action has little time to play it** (Eagle's Sight [AUS], Falcon's Eye [SPI]) — the acting bot goes on
  150 ms after the target's word or the end of its time, 0.8 s where the bleed would oust (at the target of a bounce too). "Hold on…" until then, and during the
  target's window, gives them as long as they want; but nobody asks them. [v0.7.3, reading 11.20] · human · the word that the acting seat waits for says who may
  still block, and by what right (part C). {event}
- **11.24 A reduction between a modifier's two lines** — "VAMP plays CARD: +1 bleed." and "VAMP adds +1 bleed (= 3)." leave 200 ms apart, and the
  target's own reaction can fall between them: Protected District took 3 off a bleed it still read as 2 ("now 0"), the second line added its 1, and the
  target paid 1 for a bleed that the acting bot resolved at 0. [the five-deck series of v0.7.3, matches 67 and 194; v0.7.2 does the same] · active (nosferatu against
  ministry) · a reaction waits for the total that the first line promises. {bot}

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
- **14.6 A reaction's 'Do not replace until after this action'** played in another seat's turn (Read the Winds, Pack Tactics, Elder
  Intervention, Ministry) is held until that turn ends (the turn handler) and drawn then, or, when the next turn is mine, at my
  master phase's flush (owed and counted until then): the bot reads no end of another seat's action. Late, never early (v0.6.239's
  first bytes released it at the next table message, inside the action). [v0.6.239's egress] · latent (no deck the sims play holds one) · release it at the acting
  seat's next action line or its "It resolves" (the short-term action memory, `_obs`). {event}
- **14.7 A Sudden Reversal's window is read as closed at the owner's next master or phase line** (or the turn change): no line
  says a cancel stood. A cancel that reaches the owner after its window is answered 'too late' at once, after any lines the owner
  sent before it read the cancel; if its next master or phase line was among them, the replacement is drawn first, and the
  take-back then discards a card down to the hand size (the card back in hand is one over it) where nothing should have been
  drawn — one card too many when the library was empty and the server refused that draw ("If your library is empty, then you do
  not draw to replenish your hand"), and its pick is the dead card or the front of the hand (not the revert's surplus-stealth and
  endgame steps); a 'too late' after the turn change is not read (the record ends with the turn: the card stays in the ash heap, the
  out-of-turn debt stands). [v0.6.239's egress] · latent (a round trip longer than the window: the sims and the hotseat bridge
  deliver an answer inside the send, the arena's window is 500 ms, a paced table's a beat) · an answer line from the owner to the
  cancel that stands (a bot grammar change: L12, the canary). {event}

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
