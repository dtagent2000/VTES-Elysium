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
| `{card}` | the shared card file and the pass over the library (the plan's parts A and E): the entry says it right, and a reader reads it | 47 |
| `{event}` | the play event (part C): a person's play comes as facts and not as a sentence | 38 |
| `{relay}` | the relay's table of messages (part D) | 1 |
| `{rule n}` | row n of the shared rulebook (part B) | 8 |
| `{bot}` | our own code: waits for nobody | 18 |
| `{choice}` | a judgement: a design to the owner, a prediction, a measure (D-87) | 18 |
| `{owner}` | the owner's word (O-15) | 1 |
| `{test}` | a test, a gate or a trace | 7 |

The word names what closes an entry for good. Where the sketch needs only our own code (4.12 between bots, 11.18), it may be built sooner.

**Most of the card entries are about cards nobody plays.** 43 of the 47 are latent. They name 176 library cards outside our 18 decks: 13 of those are in the
pass's second wave (Call of the Hungry Dead, Carlton Van Wyk, Chiropteran Marauder, Enkil Cog, Hag's Wrinkles, Illegalism, Monastery of Shadows, Outside
the Hourglass, Power of One, Secure Haven, Sense the Sin, Soak, The Unmasking) and 8 in its third (Asanbonsam Ghoul, Baltimore Purge, Dog Pack, Khabar:
Glory, Mind of the Wilds, Night Moves, Sanguine Entrapment, Spirit Marionette). 67 more are played now and then, and 88 have been in no tournament deck
since January 2024. An entry about a card closes with that card's wave, not before.

**Migrated on 20 Nov** (each entry names its source): the pilot's riders (`history/specs/spec-sweep-pilot-2026-11-20.md` §6: *pilot*);
BOARD's card lines under "Known, not built" (*B*); BOARD's "The V5 waves' riders", that is the waves' own sections (*w1*–*w4*: each
spec's §4; *w5*: `history/specs/spec-v5-wave5-2026-11-17.md` §10 and §12.10; *w6*: `history/specs/spec-v5-wave6-2026-11-18.md` §8, its curation
queue included, and §9.1–§9.5); the V5 sweep line's problem riders (wave 2's second review, in *w2*; the latent reds, the ambers
and the cards found on the way of `specs/spec-card-sweep-2026-11-18.md` §4.3: *sweep §4.3*; its row C's misreads and known misses,
§4: *sweep §4*); RULINGS' card gaps O-3, O-4, O-21, O-23 and O-24 (stubs stay there). The criterion: a line about how a card is
read or played (its data, a finder's gate on it, a reader of its play, its record) moved; decision, ledger and estimate lines
stayed (O-12's steal pair, now 12.11; BOARD's locked routes but their Eyes of the Wild rider, 10.12). The specs keep their text as history.
What those sources hold that is done, or is not a problem, is listed at the end.

**The classes** (1–6: Claude's list of the evening, under the owner's go-ahead, 4 and 5 broadened to another seat's play and a maneuver's
source; 7–13: the migration's sorting, Claude's; 14: v0.6.238's and v0.6.239's egress reviews; 15: the tests' own debts, 23 Dec; Claude orders the rounds, D-137).
Active entries: 11.21 and 12.11, each small; they go with the next bot release, and 8.11 and 11.20 with them (BOARD). Missed: none that a V5 deck reaches (v0.7.0, D-150, built 8.3, 11.1 and the missed ones; the rest are latent, human or debt).
The answer key (v0.7.1, `reports/REPORT-answer-key-2026-12-22.md`) names four of its tests by an entry here: 1.1 (closed), 10.10, 11.6, 12.6.

## 1. Retainers: version and holder
A retainer with a discipline icon is employed only by a minion with that discipline, and the level used fixes its version
[RTR 19941109] (R-46). R-47 (the owner's 19:45 answer to O-49, as Claude read it, with the rules directors' posts): the icon shows what
it takes to employ the card; once in play the effect does not depend on the holder's disciplines (a temporary discipline lost
later, a stolen retainer), unless the card restricts its own effect (Razor Bat: "The Gargoyle with this retainer") [ANK 20180612];
a retainer brought in ignoring requirements comes in at its basic version [LSJ 20100302]. Built in v0.7.1 (1.1 and 1.2, closed): the
level is stored at the employ and read by every reader of an attached retainer (`_bornOk`).
- **1.4 Equipment with a discipline requirement is equipped without it** (Baleful Doll, Canopic Jar, Inscription, Tinglestripe):
  R-46's twin — `_equipLadderTier` asks `_entryReqOk` (clan, sect, capacity), never `req.disc`. [pilot] · latent (no deck holds
  them) · the equip finder asks the discipline as `_retainerReqMet` does; whether an equipment's discipline mode follows its bearer
  or a version is the round's reading (KRCG's text and the rulings). {card}
- **1.5 A retainer from another seat with no marker** — the table's own marker (`sup`, played at superior) says which version it is; one that
  comes without it is read at its holder's level, so a holder with the superior discipline reads too much. [v0.7.1] · latent (Puppet Master
  and Graverobbing take a vampire to another seat with its retainer, but the holder is still the vampire that employed it) · no marker =
  basic, once the client writes the marker on a human's retainer. {event}
- **1.6 An equipment that gives its bearer nothing** — Bowl of Convergence ("The bearer with Auspex [aus] gets +1 intercept") was equipped by
  Rosalina Cortez, who has no Auspex, and fetched for her by Magic of the Smith: once each in 288 fresh deals of the starters. Legal, and
  worth nothing. The needs audit (`ana-req.py`) calls it a card played without its requirement, which it is not. [the board gone through, 23 Dec] ·
  reachable (tremere ×1) · the equip price asks the bearer for the line's discipline; the audit reads "the bearer with" as no requirement. {bot}

## 2. `aggr` misreads
The compiler reads "aggravated" where the card says the opposite, misses an aggravated strike (which the weapon nullifier, Blood
Rage-class since v0.6.236, then reads as the weapon's), or drops the condition on a weapon's. [pilot]
- **2.1 Negated or prevented aggravation read as `aggr`** — "non-aggravated", "treats aggravated damage as normal", "prevent all
  aggravated damage" (Soak, Resilience, Skin of Night …; C1b's second pass: Ignore the Searing Flames, all three lines); test-cardfx pins Bloodform [VIC]'s. · latent · the compiler's negation
  strip for `aggr`; the pin flips. {card}
- **2.2 Aggravated strikes with no strike key** — Body of Sun, Mayaparisatya [CHI], Smite, Bone Spur, Devil-Channel: Hands: the
  nullifier reads their line as the weapon's (as K1 did). · latent · a strike key carrying `aggr`. {card}
- **2.3 A weapon's conditional `aggr` counts as an aggravated weapon** — Dagger and Poker against a Kiasyd; Blade of Enoch against
  Brujah. · latent · the condition kept on the key (class 7's shape). {card}

## 3. Another minion's sentence read as the player's (the rest of L-98's class)
"Cannot X", a time, or another minion's grant read as the acting player's own key. The pilot's compiler (v1.11.0–v1.11.4) strips
most of the class; these are left. [pilot]
- **3.1 Expiate's `combatEnds`** — a time, not a combat end. · latent. {card}
- **3.2 Battle Frenzy's `addStrike`** — the chosen Osebo's. · latent. {card}
- **3.3 Necrosis [THN]'s rider** (its environmental damage: PR #94). · latent. {card}
- **3.4 Ron Zertnert's press-step lock.** · latent. {card}
- **3.5 Stutter-Step: "not usable as an additional strike"** is not read. · latent. {card}
- **3.6 Mind of a Killer is Ⓓ** — a `strengthBonus` on it would let `_bestStrengthFor` play it on my own vampire. · latent (no
  key today; a guard for when one is written). {card}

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
- **4.5 The ban on the opponent's side** — Mind of the Wilds [ANI][AUS] (the action), Dog Pack (every combat with the employer),
  Sanguine Entrapment (the round): the banned side does not read it. [pilot] · latent (no deck holds them). {card}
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
- **4.18 A bot's frenzy combat card at my Salubri between bots** — only the rush is read. [w5 §12.10] · latent (in the decks only
  Deep Song's rush carries the frenzy tag). {card}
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
- **5.1 `maneuverTo` on equipment and on before-range cards** — an equipment's is not read (`_equipCombatOption`: Blade of
  Bellona); the evening's list adds the before-range cards that carry one (Angel's Gift, Crawling Chamber, Dark Steel), whose
  reader the round locates (`_bestManeuverFor` reads the key). [pilot; the evening's list, D-135] · latent (no deck holds them) ·
  the direction read wherever a maneuver is offered. {card}
- **5.3 Crawling Chamber's [VIS] requirement** is lifted onto the whole card (its [tha] `maneuverTo` unused). [pilot] · latent. {card}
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
- **7.4 Night Moves** — the bleed is capped at 1 pool; so is Cat Burglary's ("If more than 1 pool is bled with this action, ignore the
  excess", KRCG; its [CEL] bleeds any Methuselah). [sweep §4.3: red; C1b's egress review] · latent (nothing in the sewer deck bleeds
  for more; no deck holds Cat Burglary). {card}
- **7.5 The `plusIf` row's other cards** — since C1b (v0.6.244) `_plusIf` reads the acting minion's title (Protection Racket: "with an
  additional +1 intercept if the acting minion is titled", KRCG) and its sect (Ministry's +1 against a Sabbat acting vampire); left: Sense
  the Sin [dai]'s additional +1 intercept "if the acting minion has any corruption counters" (the bots count no corruption counters) and
  The Mausoleum, Venice's additional +1 vote while Ventrue Headquarters is not in play (`cardfx-sharing.json`'s plusIf row: owed). [the
  exactness round's egress review, pass 3; C1b] · latent (no deck) · a corruption counter read on the actor; the Mausoleum's a check of
  the table. {card}

- **7.6 C1's unread conditions** — the stealth / intercept / bleed family's corrections (v0.6.243) keep a value the text conditions on
  `fx.plusIf` with an `unread` condition in words, which `_plusIf` fails closed. C1b (v0.6.244) reads the actor's title and sect, the
  action's form (High Aye, Mirror's Visage [CHI], Corpse Balloon [VIC]) and a value sold for blood (`fx.payBlood`: Stone Travel, Pocket
  Out of Time, Siren's Lure [cel], Mole's Tunneling [SPI], Ears of the Hare, Voices of the Castle [tha]; Speak with Spirits [SPI] on the
  locked route). Left unread: an ally's or a monster's (Asanbonsam Ghoul, Carlton Van Wyk, Illuminate, The Unmasking); against the chosen
  minion (Divine Sign, Canopic Jar); a bearer's on a card in play, a retainer or equipment (Abbot, No Secrets From the Magaji against
  vampires, Anarch Manifesto, Giuseppe, Marijava Ghoul, The Ancestor's Talisman, Tremere Convocation, Watchtower: The Wolves Feed, on
  actions that require a discipline, an anarch or a clan); an undirected action's on an action card (Lock); the target or its controller
  (Bloodwork, Priestess of Sekhmet, Songs of the Distant Vitae [QUI], Rampage [pot], and the employ or equip action's own +1 on another's
  minion: Charnas the Imp, Ilomba, Swarm, Bloodstone); a price in pool, in a counter or by a card in play (Special Report, Psalm of the
  Damned [pre], Pentex™ Loves You!, Samuel Haight, The Rumor Mill's lock; the agreeing rows' sample, C1b: Polaris Coach's counter,
  Changeling Skin Mask burned, WMRH Talk Radio's pool when its minion does not block, Revelation of Desire [SER]'s corruption counter);
  and one each (Achilles' Heel, Bear-Baiting, Communal Haven: Temple, Form of Mist [PRO]: 9.8, Gravebound Drone [OBL], Guinea-Bissau
  Carnival, Hexaped, Mithraic Cultist, Pallid, Phased Motion Detector, Sunset Strip, Unlicensed Taxicab, Charigger's hunt stealth;
  Baltimore Purge's `selfClan` Ravnos, which the actStealth path does not read). Unlicensed Taxicab's own `actStealth` 2: the equip
  announce books the basic +1 only. [C1's readers and the lead; C1b] · latent (Abbot's and
  Gravebound Drone's were built in v0.7.0; the rest: no deck) · a reader per condition kind where the number is summed, the price paid where the bot plays the card. {card}

- **7.7 A family value of X** — Unleash the Hounds [VIS] ("+1 bleed for each ready vampire of the enslaving clan you control",
  KRCG) and Inevitability of the Void [AUS][NEC] (+1 bleed for every 10 cards in the target's ash heap) carry `bleed: 'X'`; the finders take a number only, so the mode is never played.
  Shell Game's stealth X is the same shape (not gated: the bot plays no mode of it). [the card chain's reader gate] · latent (no
  deck) · a count the reader computes from the table where the text names it, the mode skipped where it cannot. {card}

- **7.8 Conditional pool damage read as a plain number** — Choir [MEL] ("Your prey burns 2 pool for each copy of this card you
  control (not counting this one)", KRCG) and Precision [CEL] (1 pool only if the prey discards the named card, the vampire paying 1
  blood) carry a flat `poolDmg`. [the card chain's egress review, pass 1] · latent (no deck) · a count and a condition the
  pool-damage finder reads, or the mode skipped. {card}

- **7.9 Prices outside the family** (C1b's second pass on the cross-check's extra-cost flags) — Folderol [aus] ("This vampire burns 1
  blood to reduce a bleed against you by 1", KRCG: the reduce read free), Panacea [aus] (1 blood to unlock a younger vampire), Rayzeel's
  Song [ani] (1 blood to unlock an ally), Chiropteran Marauder [VIC] (1 blood to make this round's hand strikes aggravated: read as an
  aggravated hand strike with no price; class 2's reading too). The reduce, unlock and strike finders read no `payBlood`. [C1b's readers]
  · latent (no deck) · `payBlood` on those lines, read where the bot plays them. {card}

## 8. Requirements, conditions and gates
A requirement or a condition the text prints and a finder does not ask (the five playability layers' second and third, HARNESS), or
a legal play the bot refuses.
- **8.1 `_entryReqOk` in the finders that pick no level** — since v0.7.0 `_modeUsableBy` asks the clan, sect, Path, capacity and
  title for every level a finder weighs; what is left are the picks of a card with no level (an ally's recruit, an equipment, a
  retainer ask it themselves). `ana-req.py` found none broken in 77,906 cards played over 840 matches. · latent. {card}
- **8.4 A discipline line's own capacity** (Hall of Hades' Court [dom]: `_voteBoosts` plays it past its line's capacity; The
  Missing Voice [cel]); **Enkil Cog** (`_bestBleedModifierFor` reads no requirement: its capacity 10 and "after resolution of a
  successful bleed"). [w6 §8] · latent. {card}
- **8.5 Conditions not tagged** — Faerie Wards [aus] (the directed condition with an ally-or-younger clause); Hag's Wrinkles' "Only
  usable during an equip action" (KRCG; C1b's sample: its stealth agrees, the gate is not read); the leftover +1
  intercept mode of The Mole plays at any action (Dogged Pursuit [ANI] and Speak with Spirits [SPI] were corrected in C1, v0.6.243); the condition sentences' untagged
  variants (their list: `specs/spec-card-sweep-2026-11-18.md`'s status block, "The finished decks' round"). [w6 §8; B] · latent
  (the named cards: no deck; Protected District's two halves are each read in their own window only, v0.7.0's audit). {card}
- **8.8 Flight from a card** (Concordance [DAI], Taking the Skin: Vulture) is not read (a vampire's Flight is read from its text,
  the crypt's `flight`; Pounce needs Flight). [pilot] · latent. {card}
- **8.10 Over-strict: hosts** — allies are never offered as hosts for a card on a minion. [pilot; w3] · reachable. (The hunting
  grounds' half was fixed in v0.7.0.) {card}
- **8.11 A stealth below 0 reads as 0 when the target decides** — since v0.7.1 `stealthA` is the larger of the counter and the toll's mark
  (`Math.max(…, p._tollA | 0)`), and without a toll the mark is 0: the decision's own rule for a negative stealth (R-38: every minion blocks it)
  is never reached. The section that holds the rule calls the decision by hand and stayed green. [main's replies of 17 Oct read again, 23
  Dec] · reachable (ministry ×1: Codex of the Edenic Groundskeepers, "-2 stealth during bleed actions") · the mark counts only when there is
  a toll, and a case that goes through the window. {bot}

## 9. Key and compiler shapes
A key the compiler writes and a reader reads in another shape, or a sentence shape the compiler misreads or skips.
- **9.2 Destilaria Estrela da Paraíba** — its intercept never plays (`intercept`, not `lockIntercept`); its hand size only for the
  resulting combat. [w6 §8] · latent. {card}
- **9.3 The auto tier's "before range" flag on superior-only sentences** (Alpha Glint, Bloodform, Gemini's Mirror, Eyes of
  Blades, Outside the Hourglass). [w2] · latent. {card}
- **9.4 Mode tags** — Whistling Up the Beast's [REFLEX] line shares its frenzy mode; Enrage's tag is the card's, not the mode's
  (harmless: the Grove reads a target that is mine). [w5 §12.10] · latent. {card}
- **9.5 Shapes the compiler cannot write or read** — a rush grant of 0 (`_grantOf`); an "As above" maneuver the other way; "but for
  N environmental damage" over a strike (both synthetic-only). [pilot] · latent. {card}
- **9.7 FULL by key name only** — Wrong and Crosswise and Monastery of Shadows: no play path that would play them reads their keys
  (a reaction's votes, a location's stealth with no lock), as Priority Contract's was before the pilot. [sweep §4.3: found on the
  way] · latent (no deck holds them). {card}
- **9.11 The compiler's known misses** — `bloodAdd` and `bloodAddTo` on 59 card-keys. [sweep §4: row C] · reachable (C's harvest
  item). {card}
- **9.12 A granted action's Ⓓ marks the card's mode `dir`** — the compiler reads Ⓓ per segment, so a card in play whose only Ⓓ is in
  an action it grants ("Any vampire may burn this location as a Ⓓ action": Black Forest Base, Remover, Heartrender, many masters and
  allies) carries `dir: true` on a mode that is no directed play; the political cards lost theirs with their granted stealth in C1
  (v0.6.243). Atonement and Dive into Madness [DEM] are the same reading on a card put on the acting vampire: their only Ⓓ is the
  burn action the card grants (C1's readers' side notes, read in the card chain round: `docs/reports/readers-card-chain-2026-11-27.json`).
  [C1's readers; C1b's] · latent (no
  reader of a card in play's `dir` found; no finder plays those two values) · read Ⓓ and the effect with the granted clause stripped,
  as GRANTED_STEALTH strips its stealth. {card}

- **9.13 A bleed card's stealth or bleed outside the mode it plays** — since C1b (v0.6.244) the bleed finder books the header's "+1
  stealth action." (`_cardActStealth`: Cat Burglary, The Eternal Mask, Fleetness …), takes the discipline lines of a level-free bleed
  (Break the Bonds, Illegalism, Keystone Kine, The Platinum Protocol) and the pool-damage finder books its header (Choir, Clio's Kiss,
  Edge Vitiation, Precision, Harmony). Left: a level's stealth in an action of its own beside the bleed, which the bot does not take
  (unbuilt): Brutal Influence [POT], Dream World [PRE], Entrancement [PRE], Gremlins [myt], Rayzeel's Song [VAL], Smash and Grab [ani]
  and [pot], Spirit Marionette [OBE], The Ailing Spirit [OBE], Steely Tenacity [qui]. [the card chain's reader gate; C1b] · reachable
  (Entrancement: ravnos, pathcathari, ministry) / latent (the rest) · the action of its own, read in its family's round. {card}

- **9.14 Two shapes the card chain's review saw** — Rise of the Fallen's `poolDmg: 1` reads as a pool-damage action, where the text puts
  the card in play with a trigger ("Your prey burns 1 pool after resolution of each action during which you have burned corruption
  counters", KRCG); Power of One carries `limited` on the entry, though its [pot] "+1 bleed ... does not count against the limit".
  [the card chain's egress review, pass 1] · latent (no deck) · the trigger a key of its own; `limited` on the modes that print it. {card}
- **9.15 A level the text does not ask** — Reliquary: Akunanse Remains' +1 bleed sits at [for] (one of the three Disciplines its unlock
  phase offers), Tunnel Runner's +1 stealth for 1 life at [ani]: both are for the bearer or the ally as such. [main's `rules-audit.js`,
  22 Dec] · latent (no deck). {card}

## 10. Unbuilt modes, targets and riders
A printed mode, target or rider the bots do not play on their own cards, or do not read when they meet it.
- **10.3 Free block bars** — Beast Meld-class cards have tags, no consumer. [O-21; sweep §11.10] · latent (no deck; Seduction's and the
  other V5 cards' chosen minion is a term of the action since v0.7.0, `annTerms`). {card}
- **10.4 The strength+N weapon family** beyond the Sword of the Archangel (`strBonus`). [w1] · latent (no deck; the rest of wave 1's
  ambers was built in v0.7.0). {card}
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
- **10.11 The pilot's** — Shadow of the Beast [PRO]'s press each combat; New Moon Sigil [SPI]'s paid stealth; Dead Hand's
  superior-only Fortitude rider. [pilot] · latent (no deck). {card}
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
- **10.19 Granted actions** — an action a card lets a minion take later has a key only on the V5 library's cards (`caIn`, `refIn`,
  `burnCardAction`, v0.7.0); the cross-check flags the rest of the library's 152 that carry a stealth, intercept or bleed; Khazar's
  Diary (Endless Night)'s wraith from an ash heap at 7 counters is still compiled as an [NEC] mode of the card's own (C1b's sample).
  [C1; C1b] · latent (no deck). {card}
- **10.20 The blocking minion's malus** — `icpVs` is missing on Call of the Hungry Dead [nec], Mole's Tunneling [ani], Random Patterns
  [AUS][DEM], Smoke and Mirrors [obt], Suppressing Fire, and with a condition or a count on Council of Seraphim, Will-o'-the-Wisp
  [chi], Iara and Lambreta. [C1's readers] · latent (Dominant Personality, Form of the Bat and Stygian Shroud have it since v0.7.0). {card}
- **10.21 Maluses and lasting bonuses the family does not model** — a stealth malus on a bearer or a group (Banshee Ironwail, New in
  Town, Pallid on a Laibon, Vivienne Géroux, Festivo dello Estinto, Codex of the Edenic Groundskeepers' -2 on bleeds); Peacemaker's
  bleed malus on every minion this action; Bloodstone's +2 intercept against its bearer; and the lasting or later values C1 took
  off the play they were booked on (Taking the Skin: Minion, Psychic Veil, Dream World [PRE], Defender of the Haven, Sins of the
  Cauchemar [AUS], Dogged Pursuit [ANI], Marked Territory, Guard Duty, Under Siege, Shell Break, The Portrait's follow-up bleed,
  Unholy Penance [PRE], Codex's granted bleed, Strained Vitae Supply's -1 on hunts). Blithe Acceptance's bearer stealth is the first
  `bearerStat`. [C1's readers] · latent (Codex's and Under Siege's were built in v0.7.0; the rest: no deck). {card}
- **10.22 Punish [COMBAT]** — the entry models the [ACTION] half (a +1 stealth action); "As [ACTION] above, but put this card on the
  opposing vampire as a hand strike" is a combat use the entry's mode does not split out. [C1's readers] · latent (no deck). {card}

- **10.23 Family values no reader takes on a card in play, an ally or a reaction** — Blessings of the Loa's bleed (a master),
  Cãoera's (an ally with no `ab` in cardfx: only those act), Charigger, The Axe's and Shaman's (a retainer's bleed and stealth for its bearer;
  `_equipIntercept` reads a retainer's intercept only), Melange [AUS]'s bleed (a reaction). [the card chain's reader gate] · latent
  (no deck) · the bearer readers take bleed and stealth beside intercept (Blithe Acceptance's `bearerStat` is the first). {card}
- **10.24 C1's readers' side notes, read in the card chain round** (27 Nov; the verdicts, sources and fixes:
  `docs/reports/readers-card-chain-2026-11-27.json`; Atonement and Dive into Madness are 9.12's) — Khabar: Glory lacks Unique, "Not usable if any non-mandatory actions have been performed this turn", the
  4 pool when the prey is ousted and its burn in the unlock phase; Pulse of the Canaille [AUS]'s one per vampire; Brutal Influence
  [pot]'s optional +X bleed from locking Orun; Soul Painting's level-free mode is its header, not a play; Abandoning the Flesh's
  removal from the game; Draught of the Soul's "only after burning a vampire" and its blood; Shell Game unlocks a Blood Brother at
  [san] too, two at [SAN]; The Guruhi Are the Land's hunt and equip uses; Walk of Caine's blood per pick and its circle cap; Madman's
  Quill [AUS][DEM]'s +1 bleed for Dementation vampires against the Methuselah whose minion bears it; Drink the Blood of Ahriman [obt]'s `aggr` mode is a misread (the
  text names aggravated damage only in its burn trigger). [C1's readers, read by bot-card-reader] · latent (Gifts From
  Hereafter's and Enthrall's were built in v0.7.0; the rest: no deck) · eleven need a reader the bot has none of (the data file names
  them); Soul Painting, Drink the Blood of Ahriman and Shell Game's [san] unlock are data fixes. {card}
- **10.27 What another Methuselah's minions may do with a card in play** — Powerbase: Madrid ("Vampires controlled by other
  Methuselahs can burn all the counters from this card as a Ⓓ action") and Black Forest Base ("Changeling allies can burn this
  location as a +1 stealth Ⓓ action"): no bot takes either. [v0.7.0's egress review] · reachable (pathpower ×1; no deck holds a
  Changeling). {card}

- **10.28 Main's reading of the whole library** (22 Dec, card by card in `client/docs/handoffs/REPLY-to-bot-2026-12-22-read-the-card.md` §5) —
  the direction on 98 levels of 89 cards (a Ⓓ of the card in play read as the action's own), a replacement that waits on 17, `persistent` or
  `limited` kept per card where the text says it per level on six, the X of Living Wood Staff's conviction. No play of a V5 deck turns on one
  of them (looked at in v0.7.2). · latent · the joint pass (D-153). {card}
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
- **11.20 Eagle's Sight [AUS] beside the target's own block** — two bots attempt to block one bleed in the same moment: the acting bot takes the
  first and refuses the second (`second-attempt`), but tells only a person so, and after "block succeeds" both fight the acting vampire. By the
  rules the target decides first. [the review of v0.7.2, one match in 50 with salubri; older than it] · reachable (salubri) · a refusal a bot
  reads too (part C's `refuse`), and Eagle's Sight only when the target has declined. {bot}
- **11.19 A silent person's clock ends the window for the predator too** — a bot's undirected action asks the prey first and the predator once
  the prey has declined (D-149). A person who is the prey and says nothing lets the clock run out: the action goes on, and a bot predator
  has never been asked (`_askTimeout`). [v0.7.2, counting who answers] · human · the end of the clock is the prey's decline: a word the
  predator reads, and a time of its own. {event}
- **11.21 Two vampires with one name** — a vampire in torpor enters no combat (v0.7.2), and my blocker looks the acting one up by its name:
  with a second Childe of the Revolution in torpor, the block of the ready one ended without a combat on my side, while the acting bot
  waited 80 seconds for an opponent and fought alone. Once in 240 matches at five seats; it is the only time that rule fired at all, and
  7 of the 240 had two of the name in play. [the series of v0.7.2 read again, 23 Dec] · active (tzimisce) · no combat only when none of that name is
  ready. Some thirty places look another seat's minion up by its name (`_seatCards(…).find`): read them with two of a name in mind; the event's
  `by` carries the card's id (part C). {bot}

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
- **12.11 A steal takes more than an ally has** — `_stealAvail` knows no ally's life, so Theft of Vitae [THA] at an ally with 1 life moves 2:
  "this effect moves blood counters or life counters from the target" [rulebook:steal-blood]. 11 of 528 matches had the pair (Underbridge
  Stray), and in 6 of them the thief gained a blood that was not there. (The audit's other pairs, a steal under Majesty, are thieves at their
  capacity: nothing gained, only the row.) [BOARD's steal pair, counted 23 Dec] · active (tremere) · the ally's life counters read as its blood is; the row
  says what was gained, and `ana-gates.py`'s lead line names this entry. {bot}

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
