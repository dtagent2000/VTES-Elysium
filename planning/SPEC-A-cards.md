# SPEC A — the card library

*Written on 22 December 2026, section 3 by the client half, the rest by the bot half; built on the 23rd. The file is `bot/elysium-cards.json` (`.js` for a page): all 4,212 cards of the library and the crypt, 8,178 lines, every card read whole at least twice against
its text and its rulings (section 6). The format also stands as a schema (`spec-a.schema.json`), and 27 cards are written out in `spec-a.examples.json`. Each half may question any line of the other's.*

**In short.** One file, one entry per printed line. A line says who may do what, when, at what price and to whom, and then what comes of it. What
comes of it is said in **fifty words**, where our library has 264 keys today. A sentence that no word fits stands in the entry as it is
printed, so that a helper or a bot asks instead of guessing.

## 1. A card and its lines
```
{ id, name, h, t: [types], words: [labels printed on it], unique, trifle, outOfTurn, burnOption, body: { life, str, bleed, cap }, lines: [ … ], ask: [ … ] }
```
`id` is KRCG's. `h` is a check number of the text the card was read from (3.9). `words` are the labels a card prints about itself (animal, zombie, gun, melee, location, hunting ground, frenzy, grapple, aim).
`body` is an ally's or a retainer's, and `cap` in it the capacity of a card that becomes a vampire (Brother in Arms). `burnOption`: the card has that icon [rulebook:advanced-rules-burn-option]. The crypt stands in the same file with the same lines: `t: ['vampire']` or `['imbued']`; its clan, Disciplines, capacity and group come from KRCG. What its text says it *is* stands on the card *(23 December)*:
`sect`, `title: { name, of, votes }` (`of` the city, or the clan of a justicar or of a member of the Inner Circle: what is contested; `votes` where the card prints them), `words` for its traits (Black Hand, Seraph, Red List,
infernal, scarce, sterile, slave, blood cursed, flight), `serves` for the clan of a slave, `circle`, `unique: false`, and `merged: { sect, title }` for what it is instead while it is merged. **What a trait does is the rulebook's**
(an infernal minion does not unlock as normal, one that is blood cursed cannot commit diablerie), so no line says it: the rules file does.

**There are four kinds of line, and `on` says which.** This is where 98 of our levels went wrong: what a card in play lets somebody do was taken
for what playing it does. The counts are zero-vtes's, over its 2,372 library cards.

| `on` | what it is | lines | example |
|---|---|---|---|
| `play` | what happens when the card is played, a line per level | 3,665 | Govern the Unaligned |
| `use` | what somebody may do with the card while it is in play | 1,180 | KRCG News Radio: lock it for +1 intercept |
| `then` | what happens by itself at a moment | 276 | Creeping Sabotage: in your unlock phase your prey burns 1 pool |
| `holds` | what is true as long as the card is in play | 935 | Raven Spy: the employer has +1 intercept |

**The entry of a line** is the shape we agreed on (plan, 7.2 (2)), with the kind of line and the action's own facts added:
```
{ on, at, any, s, who, req, there, price, aim, aim2, pick, goes, later,   the client half's fields (section 3)
  act, st, dir, when, whose, if, early, lim, uses, times, xIs, terms, fx, or, rest }   the bot half's (section 2)
```
On a `holds` line of a retainer `at` is the level the card was *employed* at, for good, whoever has it now. That is a fact of the card in play and
not of its holder (KRCG's rulings [RTR 19941109], [ANK 20180612]), so the table has to remember the level a card came in at.

## 2. The bot half's fields
### 2.1 The action a line is: `act`, `st`, `dir`
Only on lines that are an action, played or used.
- `act` takes a key of `RULES.ACTS`: `bleed`, `hunt`, `equip`, `employ`, `recruit`, `political`, `leave` (torpor), `rescue`, `diab`, `anarch`, `rush`, `theft`, `card`. In a condition "every action but a bleed" is the list of all the others, `leave` among them. `dir` chooses
  between the twins (`card` and `cardU`, `rescue` and `rescueO`, `diab` and `diabO`).
- `st` is the stealth the action starts with, as a total: 0 for a bleed, 1 for "+1 stealth action" and for the rulebook's undirected actions.
- `dir`: is it directed? The Ⓓ on a card is a reminder; an action is directed when it targets another Methuselah or what another Methuselah controls, a hand, a library, a crypt and an uncontrolled region among them, an ash heap never
  [rulebook:who-may-attempt-to-block] [advanced:3.1.5]. So `true`: at another Methuselah, whoever plays it (a bleed, "your prey burns 1 pool", a minion of theirs); `false`: undirected; **`'aim'`**: directed when what it is aimed at is somebody else's, undirected
  when it is one's own ("Unlock a younger vampire", "Ⓓ Burn a location"), worked out by the generator from the filters (`lines.js`, `directed`). On a line of a card in play that has no `aim` it speaks of the card itself ("Minions can burn this card"): directed at whoever controls the card [LSJ 19990812], 156 lines; `'never'`: undirected, whoever controls it, as printed (Shattering [dem]). An action with several targets is
  directed at every Methuselah who controls one. **An action for which nobody is chosen is aimed at all that its effects take in** (`takesIn`): `'aim'` on such a played line speaks of them ("Lock all allies" [LSJ 20080809-1], "Each ready unlocked Ravnos gains 1 blood"), and `true` stands where it is
  always somebody else ("Each other Methuselah can draw 2 cards"). Whom something is shown to is no target, nor is anybody by an effect that the action only sets for the rest of the turn (Pulse of the Canaille [aus] [ANK 20261028 vekn-83270#m3], not his last word [ANK 20261103 vekn-83270#m10]), or by what merely follows [ANK 20260209 vekn-82798#m4]. It belongs to the line and never to the card.

### 2.2 The moment: `when`
One of 33. Every one of zero-vtes's 59 windows falls into one of them, so `when` can be read out of their definitions for the whole library.
On a `play` line without `when` the moment is the type's own: an action card in the minion phase, a master in the master phase.

| | moments |
|---|---|
| the turn | `unlock` `master` `minion` `influence` `discard`; `whose` says in whose turn: `mine` (when nothing is said), `bearer`, `chosen`, `aim`, `any`, `others`, `prey`, `predator`. On the play line of a master card `whose: 'others'` is "as an out-of-turn master", said of one half of the card (Mundane, Vox Senis); the head's `outOfTurn` says it of the whole card, and there `whose: 'any'` is "also in your own turn" |
| an action | `announce`: as it is announced, before anybody is asked · `action`: any time until it resolves · `attempt`: while a minion attempts to block · `blocked`: the block has succeeded, before the combat · `declined`: after blocks are declined · `resolve`: as it succeeds · `after`: after resolution, and after every combat of the action ("after combat ends"; what is played "at the end of combat" is `combatEnd`). Beside `combatEnd` and `after` the words `foe` and `fight` speak of the combat that has just ended |
| a referendum | `terms` `polling` `counted` |
| a combat | `beforeRange` `range` `beforeStrikes` `strike` `more` (additional strikes) `prevent` `press` `roundEnd` `combatEnd`, and `combat` for any time in it |
| the table | `asPlayed`: as somebody's card is played, which is when it can be canceled · `played`: after it has been played, and replaced ("after any Methuselah plays a Gehenna card") · `bloodhunt`: while a blood hunt is called, from the diablerie to its referendum's result · `enter` · `leave`: a minion or a card is about to leave · `oust` · `turnEnd`: at the end of the turn, after the discard phase |
| a card in play | `any`: whenever the word is theirs, or as soon as it is so ("burn this card if it has no blood") |

**A phase is any time in it when the word is theirs**, in the middle of an action or a referendum too ("During your minion phase, Nu can burn 1 blood to unlock" [LSJ 20020309]); the conditions `start` and `end` narrow it to its first and its last moment. **"When this vampire successfully bleeds"** is `resolve` and not
`after`: it comes with the resolution, and what is played "after resolution" comes after it [LSJ 20020528] [ANK 20190113]. "When this vampire successfully *performs an action*" is `after`, and so comes after its combats [ANK 20240809 vekn-81665#m5].

**What reaches `after`:** every action that was carried through, also one that was blocked, failed or had its bleed cut to 0. An action that was ended (Change of Target) or canceled never does [ANK 20261030 vekn-83273#m25]. Where an action goes on after a block
(Form of Mist), what asks for the block (`blocker: 'only'`, `blockedBy`: Cats' Guidance, Forced Vigilance) may still be used until somebody attempts to block again; what is "after resolution" (Freak Drive) has to come before it goes on [ANK 20260218 vekn-82826#m6] [ANK 20260316 vekn-79952#m17].

Stealth and intercept are played at `attempt`, by the side that is behind; that is the rulebook's (`RULES.behind`) and is not written on each card.
`early: true` is the printed exception ("even if stealth is not yet needed"). An ability that does more than give stealth, or whose outcome is not known yet, may be used at any time of the action; stealth that is not needed then is not gained, without `early` [ANK 20231031].

### 2.3 The conditions: `if`
A list; all of them have to hold. On the line it says when the line may be used at all. On an effect it is asked **when that effect counts, and again
whenever what it asks about changes**: Foreshadowing Destruction's "if the target Methuselah has 9 or fewer pool" is asked again when the
bleed is sent on. (Our bots had that wrong until this week.)

| | keys |
|---|---|
| the action | `act: 'bleed'` · `dir` · `atMe` (at me or a card I control) · `at`: `'card'`, `'bearer'`, `'aim'`, `'chosen'` or filters: what it is aimed at, a rescue of one's own vampire too; "directed at" has `dir: true` beside it [LSJ 20030214-2] · `requires`: filters, what the action asks for ("the action requires Necromancy": `{ disc: 'nec' }`) · `success`: `true` the action succeeded, `'bleed'` the bleed did, which takes an amount of 1 or more as well [rulebook:effect], `'hunt'` the hunt did · `bleed: { min, max }`: its amount · `blocked` · `blockedBy: 'self'` · `attempts`: who is attempting to block · `blocking: false` (no block is being attempted, and none has succeeded) · `gets: { card, from, by }`: what the action equips, employs, recruits, steals or puts in play ("equips with a weapon from their hand") · `basic`: it is the one the rulebook gives, taken with no card · `inAction: false`: outside an action |
| a referendum | `inReferendum` (while one is held) · `cast: false` (no vote or ballot has been cast yet) · `auto: false` (it does not pass or fail by itself) · `against` (the votes in question are cast against it) · `passed` · `terms`: what its terms choose or name ("a referendum to burn this card": `terms: 'card'`) · `forVote: { of: 'edge' \| 'political', by }`: somebody burns the Edge, or a political action card, for a vote · `hunted`: the vampire a blood hunt is called on |
| a card is played | `played: { card, by, on, canceled }`: which card (filters), who plays it (`foe`, `me`, `others`, a minion like that), what it is played on ("a frenzy card played on this vampire": `{ card: { kind: 'card', words: ['frenzy'] }, on: 'self' }`) |
| a Methuselah | `pool: { of: 'me' \| 'target' \| 'prey' …, min, max }` · `edge: 'me' \| 'others' \| 'nobody'` · `ousted: 'prey' …` |
| a minion | `is: { who: 'self' \| 'actor' \| 'blocker' \| 'foe' \| 'bearer' \| 'aim', a: filters }`, with the filters of `aim` (section 3) |
| what happens to somebody | `leaves: { who, to, would }`: goes to torpor (`to: 'torpor'`), is burned (`'ash'`), leaves the ready region or play (no `to`); `would: true`: is about to, and the line may change it · `diab: { by, of, would }`: a diablerie, in an action or in combat · `enters`: what comes into play · `changes: { who, what }`: sect, clan, title or controller · `unlocks: { who, would, normal }` · `moves: { of, from, to, min, steal, would }`: blood, life, pool, a counter or the Edge is lost by one (`from`), gained by one (`to`), or stolen · `contests: { who, with, what, would }` · `draws: { who, replace, would }` · `fights: { who, with, would }`: enters combat, or is about to. `leaves.by`: who burns it or sends it there, in combat or as an action. In `enters`, `where` says where it comes from ("you move him from your uncontrolled region to your ready region") |
| the combat | `range` · `round: 1 \| 'later'` · `inCombat` · `with: 'card' \| 'aim' \| 'hand'` or filters: what the strike in question is made with · `landed` (some of this strike's damage was inflicted) · `damage: { aggr, ranged, min, to, from }`: the damage in question · `dodged` · `initial`: the strike in question is the initial one of the round · `again` (another round follows; `false`: combat neither goes on nor begins anew, and no other is queued) |
| the card | `counters: { min, max }` · `count: { of, min, max }` |
| the turn | `phase: 'influence'`: beside a moment that names no phase · `end`, `start`: at the end of the phase, the step or the round that the moment names, or at its very beginning ("if X is unlocked at the start of your turn": `unlock`, before anything unlocks) · `old: 'turn'`: this card came into play before this round, combat, action or turn |
| what has happened | `did: { since, if, n }`: in that span it has happened that all of these held at one moment ("this vampire performed a successful equip action this turn": `{ since: 'turn', if: [{ act: 'equip' }, { success: true }, { is: { who: 'card', a: { acting: true } } }] }`). `since`: `round`, `lastRound` (in the round before), `combat`, `action`, `phase`, `turn`, `lastTurn` (between the end of your last turn and now), `lastInfluence`, `game` |
| what an effect did | `done: true` on an effect: the one written before it took place ("if they do"); `false`: it did not ("if they cannot") |
| two numbers | `cmp: { a, is, b }`: the one held against the other, `is` one of `>` `>=` `=` `<=` `<`, `a` and `b` measures (2.5): "the number of your corruption counters on them equals or exceeds their capacity or cost" |
| together | `not: [ … ]`: these do not all hold, one of them alone: it does not hold · `either: [ [ … ], [ … ] ]`: one of the lists holds |
| chance | `chance: 'heads'`, `'tails'`, `[1, 2]`: what the coin you flip or the six-sided die shows |
| anything else | `text: '…'`: the condition in the card's own words. **Nobody may take it as true**: a helper asks, a bot leaves the effect out |

### 2.4 How often: `lim`
`{ n, per: 'strike' | 'round' | 'combat' | 'action' | 'referendum' | 'turn' | 'unlock' | 'play' | 'game', by: 'minion' | 'seat' | 'card' | 'aim', of: 'card' | 'line' | 'word' }`. `play`: once while it lies there ("during your next discard phase"). `by: 'aim'`: each thing it is played on has its own ("no more than one ammo card can be used on a gun each combat").
"A vampire can gain blood from only one hunting ground each turn" is `{ n: 1, per: 'turn', by: 'minion', of: 'word' }`. The rulebook's own limits (one card
of a name per minion and action, one bleed a turn) are not written. **Without `by` a limit on playing binds the whole table** ("Only one Loup can be played each turn"), and one on a card in play that card: a second copy has its own; "a vampire can play only one …" is `by: 'minion'`; `of: 'line'` where the text says "at a given
Discipline", else `of: 'card'`.

**What the rulebook's templates say is written on the line** by the generator, the same for every card (`cards/lines.js`, `ruled`): "During X, do Y" is once per X with each card [rulebook:during-x-do-y], a phase coming once a turn; an ability at the
polling step is once per referendum, printed so or not [ANK 20220705]; what makes an action fail cannot be used while a block is being attempted or once one has succeeded [advanced:3.5.3]. So are these, since the evening of 23 December: `auto: false` on what is used in the polling step, for a referendum that passes by itself has none [advanced:3.7.5.4]; `again: false` on whatever begins another
combat, for one at a time can be queued [advanced:4.9.3], and on what a card that ends combat does afterwards, unlocking apart [advanced:4.9.2]; `for: 'round'` on a press that a card gives [advanced:4.8]; `as` on a power of an imbued with its printed sign [advanced:1.5.1]; and the line that moves an
equipment that is a location to a minion of its new controller [RTR 19960112] (`given`). A reader of the file needs none of these rules by heart: no `lim` on a use means as often as
one can pay. *Not written, because the rulebook file keeps them:* a minion takes each action of a card in play once a turn; a maneuver or a press that comes with a strike commits to that strike.

*Three keys more, since 23 December:* **`times`**, an amount: the whole line is done so many times, and what has a choice is chosen anew each time ("for each counter on this card, that Methuselah burns 1 pool or burns 1 blood from a vampire they
control": Smiling Jack, `times: { per: 'counter' }`). **`uses: n`**: the effect comes at the n-th successful use (Pulled Fangs). **`xIs`**: what X is where it is no price, `{ count: filters, plus }` or the card's words.

### 2.5 What comes of it: `fx`
A list in printed order. An effect is `{ do: word, n, to, for, when, if, pay, opt }`, and a few words have a key more (the schema has them all).
- `n`: a number, negative too; `'X'` (the price's X); `'all'`; `{ per: 'counter', n: 1, max: 3 }`; `{ lost: 'foe' }`; `{ upTo: 3 }`, `{ from: 2, upTo: 5 }`, `{ upTo: 'any' }`: as much as the player likes within
  bounds, `{ upTo: -2 }` burns up to 2. X + 1 is two effects, `'X'` and 1; 2X is `{ n: 2, per: 'X' }`. **`per` is a measure**, as are `xIs` and the two sides of `cmp`: `'counter'` (on this card), `'point'` (allocated), `'X'`, `'bleed'`, `'seats'` (Methuselahs in the game); `{ of, who }`: the `blood`,
  `life`, `capacity` (of an ally what it costs), `cost`, `pool`, `strength`, `stealth`, `intercept`, `votes`, `hand`, `vp`, `counter` (with `name`, `mine`), `damage` (that one has inflicted this round), `lost` (to damage), `lacks` (blood to its capacity, life to its starting life), `stolen` or `moved` (by the effect before) of
  somebody; `bled` (the pool the bleed took), `room` (cards a hand lacks to its size); or `{ count: filters }`: how many like that; with `times`, `plus` and `minus` (another measure), `coin` on a cost (its pool or its blood alone) and `even` on damage (prevented or not). `'margin'` is the votes by which the referendum passed. **`one`, in an amount, is the one the
  effect reaches**: "each Methuselah burns 1 pool for each minion they control" counts `{ kind: 'minion', side: 'one' }`. `each: 2` beside `per`: for each 2 of them, `up: true`: rounded up. `set: 0` instead of `n` puts it at that value (stealth or intercept that is below 0 already stays where it is [LSJ 20021211]), and `max` is a ceiling ("to a maximum of 3").
- `to`: whom or what it reaches. `self` (the minion that plays or uses it: on a line that nobody uses, `then` and `holds`, there is none, and it is `card` or `bearer`), `bearer`, `card` (this card), `actor`, `blocker`,
  `foe` (the opposing minion), `aim` (what the line's `aim` named), `target` (the Methuselah the action is directed at), `me`, `prey`, `predator`,
  `owner`, `each`, or filters. For a card in play also `bearerSeat` and `whose` (section 4), `chosen` (what was chosen when the card was played, and the table remembers: Baleful Doll) and `player` (the minion that played it:
  Bloodstone); `me`, `prey` and `predator`, and `side` in a filter, are reckoned from the Methuselah who uses the line, whoever controls the card ("a minion controlled by their prey" on a card anybody may use: `side: 'prey'`); `aim2` (3.6), `diablerist`, `caster`: the Methuselah whose card has just been played (Wash), and **`it`**: the one the line's own condition names (what enters or leaves play, the card that is played), or else what the effect before has found, moved or brought into play ("search for a retainer; that retainer has 1 additional life"). `one`, inside `did`, is the one a filter asks about ("a vampire who has committed diablerie since your last turn"). When nothing is said it is `self`, **but not on a modifier or a reaction whose text names somebody**: there `to` has to be written, and the
  build stops without it. That is where a table books a card on the wrong minion most easily (the client half's 7.5).
- `for`: how long. `strike`, `round`, `combat`, `attempt` (to block), `action`, `referendum`, `nextAction` (until the end of the next one), `turn`, `nextTurn`, `unlock`, `master`, `discard` (until the next phase of that kind of whoever it is on, or controls it; of `cannot` `unlock` through that phase: *does not unlock as normal during their next unlock phase*),
  `play` (as long as the card is in play), `game`. When
  nothing is said, stealth, intercept and bleed last the action, strength the combat, votes the referendum, and everything else happens once. What somebody becomes (`is`) and a level he gains are for good, and the generator writes `game` where the card does not go on saying it.
- `when`: only where it differs from the line's own moment. A phase named there is that of the Methuselah who controls what the effect falls on ("must yield during their unlock phase"); `turnEnd` is the end of the turn it is.
- `pay`: a price for this effect alone ("they can burn 1 blood to …"). `opt: true`: "can". `lim`: how often this effect alone.
- `by`: who decides on it and pays for it, when that is not the one who uses the line ("the opposing minion's controller can discard two combat cards to cancel this card": `by: 'foe'`, with `opt` and `pay`).
- `unless: { pay, by }`: the effect comes unless that one pays this. `level: 'superior' | 'inferior'` on `play`: at which level such cards are played. `until: true` on `put` and `show`: cards are shown until one like that is found. `initial: true`, `next: true`: of the initial strike of the round alone, of the next strike (or card) alone; on `range`, and on a ban for a round, `next` is the next round of the combat, if there is one. On `cannot` a strike `but`: the kind of strike that may still be used, or a list of them.
- `normal: true` on `cannot`: "does not unlock as normal", "cannot hunt as normal". It takes what the rulebook gives and nothing else: an effect may still unlock them [advanced:5.2.2].
- On what moves cards: `paid: true`, "requirements and cost apply as normal" (`'cost'`: only the cost is paid; `'req'`: only the requirements are asked; without it neither); `with: { blood, life }`: what it comes with, `0` blood, `'full'`, `life: 'start'`;
  `place`: `'top'`, `'bottom'` or `'shuffled'`; `down: true`: face down; `random: true`; `shown: true`: and everybody sees it ("reveal it"). On `draw` `keep: true`: without discarding down. On `show` `order: true`: and puts them back in any order. On `cancel` of an action `how`: `ended`, `failed` or `cancelled` (part B, 6.5).
  `max: 'start'`: not above its starting life; `min`: not below ("to a minimum of 1").
- `life: true` beside `blood`: "1 blood or life". Without it an ally neither loses nor gains anything, for it has no blood [LSJ 20040605]. `free: true` beside `cancel`: "and its cost is not paid". `aggr: false`: damage that is
  printed as not aggravated. `unpreventable: true`: it cannot be prevented; `env: true`: it is the environment's and no minion's.
- **An effect on the action lasts until the action ends**, also when it goes on after a block, and what a block gives comes again at a second block
  ([RTR 19941109], [LSJ 20010814-2]). The rulebook file keeps that, not the card.
- **What a line with a `strike` does to the `foe` is part of that strike, its card on him included, and a dodge stops all of it** [rulebook:dodge] [advanced:4.6.1]. `dodged: false` stands only where it is not evident: on an effect that comes later, on one's own side, or from a card that adds to a strike. What it does to the
  striker happens all the same [advanced:4.6.2]. `sure: true`: it cannot be dodged. The same of a strike that is not ranged, at long range: it does nothing to the opponent, but gives its press or its maneuver and does what it does to the striker [ANK 20260522 vekn-83009].
- `or: [ { fx }, { fx } ]` on the line: "+1 stealth or +1 bleed", "maneuver or press". The play event names which was taken. On a `then` line the one it falls on chooses, unless an effect says `by`.
- A maneuver, a press, an additional strike and a strike are the player's to take or leave: `opt` is not written on them. **On a `then` line they are not**: "gets an additional strike each round", "a press (mandatory)" without the word optional have to be used [LSJ 20051016] [advanced:1.1.1], and `opt: true` there says that
  one of them may be left. On a play line `{ do: 'must', of: 'press' }` beside the press says the same (Save Face).
- `cannot` with `of: 'target'`: `via` the cards that cannot be played on somebody or have no effect on him ("immune to frenzy cards"), `from` the minions who cannot aim an action at him. `damage` with `set: 0` is "immune to damage", `aggr: false` to that which is not aggravated, `from` to somebody's. `for: 'unlock'` on a ban on unlocking takes in that phase
  ("does not unlock as normal during their next unlock phase").

### 2.6 The words
*Forty from the twelve starters' keys; nine more since the whole library was read (23 December), each of them on three cards or more.*

237 of today's 264 keys go into one of these; 5 become fields of a line; 14 hold several effects at once and are split; 8 are code of their
own. The last column says how many keys a word takes over, and the commonest of them.

| word | says | takes over |
|---|---|---|
| **Numbers that count for a while** | | |
| `stealth` | stealth of the action | 12: `stealth`, `lockStealth`, `stealthOpt`, `stealthLater` … |
| `intercept` | intercept of the minion that attempts to block | 13: `intercept`, `lockIntercept`, `icpVs`, `interceptPaid` … |
| `bleed` | the amount of the bleed; negative: a reduction | 11: `bleed`, `reduce`, `bleedX`, `bleedAtAnnounce` … |
| `strength` | strength | 9: `strengthBonus`, `handBonusCombat`, `allyPump`, `strengthCombat` … |
| `votes` | votes cast by the one it names | 6: `votes`, `votesEach`, `titleVotes`, `votesBonus` … |
| `hand` | hand size | 4: `handSize`, `handSizePermanent`, `handSizeCombat`, `handSizePerCounter` |
| `hunt` | the amount of blood a hunt gives | new: Aaron's Feeding Razor, Abactor |
| `capacity` | capacity | 1: `capBonus` |
| `level` | one more level of a Discipline | 1: `discUp` |
| `cost` | what somebody pays more or less for something (`of`: a card, an attempt to block, a recruit, a transfer ...) | 3: `transferCost`, `recruitDiscount`, `hostCopyCost` |
| `is` | what somebody counts as while it holds (`a`: a sect, a clan, a title, a trait; `titled: false` a title lost; `name` the title's city) | new: Writ of Acceptance, Praxis Seizure, Clan Impersonation |
| `play` | may play such cards (`of`), also as something it is not (`as`), or from somewhere else (`from`); requirements and cost as always, but for what `as` grants and `paid: 'req'` (its cost is not paid). An ally who plays cards as a vampire has the inferior level, counts as Independent and can commit no diablerie with them [ANK 20180111] [LSJ 20020503] [RTR 19970630]: the generator writes all three | new: Karl Schrekt, Spectral Servitor |
| `mpa` `dpa` `transfers` | master phase actions, discard phase actions, transfers, more or fewer | new: The Parthenon, Information Highway |
| **What moves for good** | | |
| `blood` | blood on a vampire, from or to the blood bank | 20: `bloodAdd`, `bloodAddTo`, `bloodBurn`, `payBlood` … |
| `life` | life of an ally or a retainer | 1: `life` |
| `pool` | pool of a Methuselah, from or to the blood bank | 11: `poolGain`, `poolDmg`, `burnPool`, `preyBurnPerCopy` … |
| `counter` | counters on a card (`of` names them when they have a name) | 7: `bankClan`, `bleedCounter`, `zombieCounter`, `unlockCounter` … |
| `move` | from one place to another: `of` blood, pool, counters or cards, `from`, `to` | 7: `bloodToPool`, `poolToBlood`, `stealGrant`, `poolFromHost` … |
| **What becomes of a card or a minion** | | |
| `unlock` | unlocks | 6: `unlock`, `lockToUnlock`, `allyBurnUnlock`, `unlockAfterCombat` … |
| `lock` | locks | 9: `lockHost`, `lockTarget`, `lockMinion`, `failLock` … |
| `wake` | wakes: may play reaction cards and attempt to block as though unlocked, until the action is over | 2: `wake`, `wakeAlly` |
| `torpor` | goes to torpor | 2: `torpor`, `selfTorpor` |
| `burn` | is burned | 9: `burnCardAction`, `burnBy`, `burnByRef`, `burnActor` … |
| `control` | its controller changes. `of: 'edge'`: who has the Edge (`to: 'nobody'`: it is burned). `of: 'votes'`: the votes and ballots of `from` are what `to` says, and with `force: true` they have to be cast now | 5: `stealCardAction`, `stealBy`, `giveToPrey`, `hostageCap` … |
| `diab` | commits diablerie on `to` | new: Amaranth |
| `vp` | victory points | new: Life Boon, Gambit Accepted |
| `rescue` | leaves torpor | 2: `rescueTorpor`, `rescue` |
| `put` | a card or a minion goes somewhere: `of` what, `to` where. A library card that has become a minion never goes to a crypt: it is burned instead [LSJ 20041201-2] (the rules file's) | 7: `attach`, `fetchEquip`, `strikeAttach`, `employAnimal` … |
| `draw` | draws from the library or the crypt | 3: `drawCrypt`, `drawCryptClan`, `handCycle` |
| `discard` | discards | 4: `discardBonus`, `peekPreyDiscard`, `bleedDiscardCombat`, `bleedDiscardClan` |
| `show` | a hand or a library is looked at | 1: `openHandPrey` |
| **The action** | | |
| `fight` | a combat begins | 10: `rush`, `rushTo`, `quarry`, `rushGrant` … |
| `retarget` | the bleed has a new target | 4: `bounce`, `bounceVs`, `bounceFrom`, `bounceTo` |
| `cannot` | may not. `to` is the one who may not; of `target`, and of a `rescue` whose `to` is a filter, it is the one that is aimed at or rescued ("Vampires with any hostage counters cannot be moved to the ready region"). `of` is one of a closed list: act, block, react, unlock, lock, vote, bloodhunt, strike, strikes (additional), dodge, end, prevent, maneuver, press, recruit, employ, equip, hunt, bleed, political, rush, rescue, diab, transfer, replace, combat (enter combat), target, contest, yield, burn, torpor, move (be moved or stolen), again (the same action or use this turn), gain blood, gain life, gain pool, gain title, gain edge, text (a card loses its text); or filters with `how`: cards it may not `play`, `use` or `have` (one who cannot use weapons may still have them [LSJ 20100321]). `via`: only by such cards ("cannot prevent with Fortitude"); `except`: except by such | 14: `blockBar`, `annTerms`, `noPreventDisc`, `nullOppWeapons` … |
| `must` | has to, from the same list; the twin of `cannot` | new: XTC-Laced Blood |
| `cancel` | is cancelled, or ends: `of` a card, an attempt to block, a referendum, the action, a combat | 11: `cancelBlock`, `helperCancel`, `obey`, `cancelBlockPay` … |
| `goesOn` | the action continues after its block, or the combat has another round | 1: `continueBlocked` |
| `attempt` | attempts to block; `anyone: true`: whoever the action is directed at, whatever the order of the seats | 1: `blockAny` |
| `pass` | the referendum passes by itself | 1: `autoPassRef` |
| `abstain` | casts no votes | 1: `abstainVoter` |
| **The combat** | | |
| `strike` | a strike to choose (`kind`: hand, weapon, damage, steal, dodge, ends, burn, special) | 12: `aggr`, `strike`, `ranged`, `handStrike` … |
| `ends` | combat ends without a strike | 2: `combatEnds`, `endCombatAnarch` |
| `maneuver` | an optional maneuver | 4: `maneuver`, `maneuverTo`, `maneuverGrant`, `maneuverEach` |
| `range` | the range is set (`range`: close, long; none when the player chooses) | new: Charge of the Buffalo |
| `press` | an optional press | 5: `press`, `pressGrant`, `pressOpt`, `allyPressLife` … |
| `strikes` | additional strikes | 2: `addStrike`, `addStrikeLimited` |
| `prevent` | prevents damage | 9: `prevent`, `burnPrevent`, `preventX`, `burnPreventNonAggr` … |
| `damage` | damage that is no strike | 4: `selfDmg`, `selfAggr`, `envDmgPerRound`, `aim` |
| **None of them** | | |
| `own` | `name` says which piece of code both halves carry for it | none: the eight it was meant for (Toreador Grand Ball, Smiling Jack, The Coven …) came out in the other words |

**What an effect is said of (`of`) is a word of a closed list, or filters.** Of a strike or its damage (`strike`, `damage`, `prevent`, `strength`): `this` (this strike, or the damage in question), `strike` (any of that one's), `hand`, `card` (this weapon), `aim`, `bearer` (the weapon this card lies on), `aggravated`, `any`
(whatever damage), a weapon or a retainer by filters (`{ words: ['melee', 'weapon'] }`, `{ ranged: true }`), what asks for a Discipline (`{ disc: 'pot' }`), or a list of these. Of a card or a minion: the words of `to`, and `played`: the action card, or the political action card, this action was taken with. Of what is
canceled also `action`, `attempt`, `combat`, `referendum`, `block`, `bloodhunt`, `diab`, `strike`, `votes`; of a cost the acts of 2.1, `act`, and `attempt`, `vote`, `unlock`, `strike`, `press`, `maneuver`, `contest`, `discard`, `transfer`, `heal`; of `votes` `against`, `favor`, `ballots`, `edge`, and `title`: what a title is worth, which goes no lower than 0, while a vampire's own votes can [ANK 20251210 vekn-82686#m9]. `inWords` in `cards/lines.js` names what is left that is neither.

A word is added when three cards need it, or when one card of the next wave does and `own` would hide a number that a player looks for. The half that
needs it adds it to the schema with an example, in a request of its own.

### 2.7 What nobody has said yet: `rest` and `ask`
- `rest` holds the places (3.9, counted like `s`) of the line's sentences that say more than the line does. A helper shows them; a bot that has not been taught the card does not count on them. An empty
  list: something is unsaid, and nobody has read which sentence it is. *(Places and no longer the sentences themselves, since 23 December: `s` has them already.)*
- `ask` names the facts on which two witnesses differ and nobody has read yet (section 6): `"line 2: when"`. The value is **left out** of the line, so
  a reader that knows nothing of `ask` still sees no wrong value.
- **`s` and `h` (3.9): yes, both.** Every printed sentence then stands in a line's `s` or in `rest`, and the build names one that stands in neither. Two things so that both halves count alike:
  `s` holds places in the list that `sentences(text)` returns, from 0, as `m` and `o` do in the play event; and `h` is taken over the UTF-8 bytes of KRCG's `card_text` as it comes. If the
  function for `h` stands beside `sentences` in the rules file, neither is written twice.

## 3. The client half's fields
*Written by the client half on 22 December, with client v2.6.195 finished. `elysium-rules.js` 1.2.0 answers every field below for one line of a card today; the function that does
stands in 3.8. It reads the text and nothing else, so it can be your `text` witness as it is. On 23 December the words of section 10 were taken in, after we had held them against our functions with a
translator of our own.*

### 3.1 `at`, `any`, and what a line holds
- `at` is the Disciplines printed before the line, `dom` inferior and `DOM` superior; empty when it is for everybody who may play the card. Several mean all of them
  (`[dom][pro]`), and with `any: true` one is enough (`[for] or [pre]`).
- **A line is whole.** "As above, but …" is written out, and what a text says above its levels stands in each of them (Break the Bonds' bleed). Nobody who reads an
  entry has to put two lines together. That was the cause of half of our mistakes.
- A line's place in `lines` is its number, and the play event's `m`. A card's lines are never reordered.

### 3.2 `who`: the one who may play or use the line
The usual player is not written: the acting minion for a modifier, a ready unlocked one of the other side for a reaction, a combatant for a combat card. What is printed beside it:

| key | value | printed |
|---|---|---|
| `other` | `only` or `too` | "a ready vampire other than the acting minion" (Cloak the Gathering [OBF]) |
| `locked` | `only` or `too` | "Only usable by a locked vampire" · "Usable by a locked vampire" |
| `torpor` | `only` or `too` | "Only usable by a vampire in torpor" |
| `out` | `only` or `too` | "not involved in the combat". Such a card may come from torpor too, unless it says "ready" [LSJ 20020416] |
| `blocker` | `only` | "usable by the blocking minion" |
| `open` | `true` | must be unlocked where a locked one could do |
| `raw`, `side`, and filters | as in 3.5 | on a `use` line that is somebody else's: "Any minion can burn this card as a Ⓓ action" |

`too` replaces the bare `true` our function gives today; `only` and `true` were too easy to read alike.

### 3.3 `req` and `there`: what is asked for
- `req` is asked of the minion: filters (3.5), with `raw`. "Requires a ready prince or justicar" is `{ raw, titles: ['prince','justicar'], ready: true }`.
- **What an action of a card in play requires** (the clan, the sect, the capacity, the title that it asks of the one who takes it) stands in `req` as well as in `who`: such an action counts as requiring them [LSJ 20080604]. A card that requires a baron requires an Anarch [LSJ 20080603]. The generator writes both. *"Requires an Anarch", asked
  of a card or an action, never means a negative requirement* ("non-Camarilla") [ANK 20250320]. **A title that belongs to one sect asks for that sect as well** (a primogen is Camarilla [ANK 20261103 vekn-83276#m6]): the generator writes `sects` beside `titles`, in `req` and in what a card is played `as`.
- **`there` is new.** What has to be so before the card can be played at all, beyond the one who plays it. A list:

| entry | printed | cards |
|---|---|---|
| `{ one: 'seat' \| filters, of: 'card' \| 'archetype' \| 'haven' … }` | "A Methuselah can have only one …" · "A vampire can have only one …", "A Gargoyle …", "An equipment …" | 142 |
| `{ once: 'game' }` | "Only one … can be played in a game" | 15 |
| `{ n, want }` | "Requires 2 or more ready vampires who …" | 3 |
| `{ gehenna: n, of: 'others' }` | "Requires at least one Gehenna card in play" | 15, of them 13 events |

  One who has the card already may not have a second, so it cannot be played on or for them [LSJ 20070530]. *That does not hold for a place that hangs on something later* (3.6): the entry has `late: true` then, and the card that is one too many burns as it comes [ANK 20260805 vekn-83144].
- What a card *names* must exist as well [advanced:1.6.5], and that follows from `aim`. Where the card has something else to do without it, the entry says `aim.may: true`.

### 3.4 `price`
As your schema has it. Four notes.
- `late: true`: an action's price, paid when it succeeds. The play event then has it in `over`.
- **A price in the text** ("Burn 1 blood to have that attempt fail", "burn X pool to reduce …") is `pay` on the effect when the player may leave it, and part of `price` when the line does nothing without it. Then **`fixed`** says how much of it is the text's (a number, or `'X'`): what reduces a card's cost takes nothing off that part
  [ANK 20210226]. A card that is discarded or locked for it, or a counter, is always the text's: nothing reduces that [ANK 20250425 vekn-82250#m7]. What a text buys with cards that leave the game ("remove two copies … to hunt with +2 hunt") has no word here: the cards are the line's `aim`, so that it cannot be used without them, or what follows hangs on `done`.
- **What makes another card dearer or cheaper is a `holds` line** (`do: 'cost'`), 138 of them on 135 cards. The table adds first and takes off afterwards [advanced:1.7.1 to 1.7.6]. `of` says what
  it reaches: `card` with filters (a type, a Discipline, "action cards"), `attempt`, `recruit`, `transfer`. `RULES.bill` does the sum.
- *Since 23 December:* `{ blood: 1, life: 1 }` is "1 blood or life", whichever the minion has, and `{ blood: 1 }` alone no ally can pay. `ash` with `ashOf`: so many cards of one's own ash heap removed from the game. `discardOf` says
  which cards may be discarded. `conv`: so many convictions of the imbued who uses it. `mill`: so many cards burned off the top of one's own library; who has too few cannot pay ([LSJ 20070901], and Parijat's price for an attempt to block [ANK 20260317 vekn-82837#m7]). **`from`**: who pays the blood or the life when it is not the one who uses the line, `'card'` (a retainer its own life) or filters ("1 blood from a ready Tremere you control"). `lockOf`, filters with `n`: other cards that are locked for it (an Aye on this Laibon).

### 3.5 Filters, one vocabulary for `aim`, `who`, `req`, `if` and `to`
Yours, and these that we meet in the texts and your schema lacks:

| key | says |
|---|---|
| `kind` | the schema's list; `imbued` among them, and `library` or `crypt` for a library card or a crypt card of any type. No `kind` beside `any` |
| `words`, `notwords` | lists, in small letters: what is printed on it that is no kind (weapon, haven, gun; Black Hand, infernal, Seraph, slave, Red List). `['action']` takes in every action card: equipment, retainers, allies and political actions too [ANK 20200813-2] |
| `where`, `torpor` | `where: 'uncontrolled'`: a slot in an uncontrolled region; `torpor: true`; `incapacitated: true` of an imbued |
| `disc` | of a minion: what it has, all of a list; of a card: what it asks for, any one of a list ("cards requiring Dominate or Presence"); `'any'`: some Discipline or other |
| `cost` | of a card, `{ of: 'pool', max: 1 }`: "costing 1 or fewer pool" |
| `counters`, `wounded`, `oldest` | `{ of: 'corruption', min: 1, mine: true }`: "with any of your corruption counters"; with less life than it started with; the oldest of those that fit |
| `monster`, `canDiab` | neither a mortal nor an animal [rulebook:monster]; a vampire who can commit diablerie |
| `cmp`, `did` | as in 2.3, asked of that one: "with capacity less than the number of counters on this card", "who has bled you since your last turn" |
| `full`, `mustHunt` | a vampire with as much blood as its capacity (`false`: not); one that has to hunt |
| `ranged`, `superior` | of a weapon or a strike; of a card that asks for a superior Discipline |
| `bears`, `chosenFor` | with such a card on it (a contract); the one chosen for such a card |
| `does`, `notFirst` | a card with an effect of one of these words of 2.6: "that changes the target of a bleed" (`['retarget']`), "that provides maneuvers or presses"; a card that cannot be used in the first round |
| `like`, `seatOf` | `like: { same: ['clan'], as: 'chosen' }`: of the same clan as somebody else than the one who plays it; whose prey or predator `side` means, when it is not one's own ("your predator's predator": `side: 'predator', seatOf: 'predator'`) |
| `serves`, `copyOf`, `alike` | a slave of that one's clan, or of the clan named; a card with the same name as that one; what those that are chosen have in common (`['seat']`: controlled by one Methuselah, `['name']`: copies of one card) |
| `contests`, `vp`, `blockFailed` | contested, or contesting something with somebody; victory points of a Methuselah; attempted to block this action and failed |
| `edge`, `controls`, `voted` | of a Methuselah: who has the Edge; who controls one like that; of a minion or a Methuselah: who cast votes or ballots in this referendum, `'for'`, `'against'` or `'any'` |
| `side: 'beside'`, `n: 'all'` | the prey or the predator; every one of them |
| `none` | a list of filters: none of these. The twin of `any` |
| `fight`, `has` | in combat; `has: [{ named, n }]`: "with at least three Aye", `n: 0` with none |
| `titles`, `titled`, `nottitles` | `['prince','baron']`; `true` any title, `false` none |
| `older`, `younger`, `noDisc`, `notside`, `fresh` | older, younger than the one who plays it; without that Discipline; anybody's but that Methuselah's (`'actor'`: "other than the acting Methuselah"); came into play this turn and cannot act yet |
| `sects`, `clans`, `breeds`, `notsects`, `notclans` | lists; `breeds` for allies (`zombie`, `wraith`, `werewolf`); `['any']`: "that requires a clan" |
| `minBlood`, `maxBlood` | "who has any amount of blood", "with 0 or 1 blood" |
| `path` | the Path it follows |
| `same` | `clan`, `sect`, `circle` or `path`, or a list of them: the same as the one who plays it |
| `merged`, `circle` | of a vampire |
| `on` | filters of what it lies on: "an equipment on a vampire controlled by your prey"; `'self'`: on the one who plays it ("a gun on this minion", Magazine) |
| `unique`, `gehenna` | of a card |
| `n` | how many, when it is not one: `2`, `'all'`, `'X'`, `'X-1'`, `'X+1'`, `{ upTo: 2 }`, `{ upTo: 'X' }` |
| `any` | a list of filters: one or the other ("a Laibon or a vampire with Protean") |

- `raw` is always there. A helper shows it, a reader of differences sees at once what was meant.
- **`left`: the words we did not understand** (53 of the 642 targets of the library have some). A filter with `left` never says no: a helper asks, a bot does not count on it. In the
  built file `left` becomes your `ask`. "That requires a Toreador" is one of them (three cards).
- **The names of section 10 are the ones that count.** Until our helpers read the file its generator translates ours. When the first of them does, `elysium-rules.js` takes the file's names over, so that
  there is one vocabulary and nobody translates back.

### 3.6 `aim` and `goes`
- `aim` is who or what the play is *at* or *for*, and it is asked before the card leaves the hand. For a referendum it is what the terms choose, and must exist when it is called [advanced:3.7.5.2].
  **An uncontrolled vampire is an `aim` like any other** (`where: 'uncontrolled'`), from the first file on, though our helper does not ask for the slot yet. *Corrected on 23 December:* also where it gets its blood only if the bleed
  succeeds (Break the Bonds, Public Trust): it must be there and is chosen when the action is declared [ANK 20240706]. What is chosen as something succeeds (the minion that Break the Bonds [obf] locks) is the `to` of that effect.
- **An `aim` without `ready` takes a vampire in torpor as well**: "vampires in the torpor region are eligible targets by default" [rulebook:target]. `ready: true` stands where the card prints it. Only a fight asks for a ready one by itself.
- **A card in an ash heap that an action takes out is named as the action is announced** [advanced:1.14.1]: an `aim` with `where: 'ash'`. What a search finds is not.
- `aim2`: a second one that is chosen at the same moment (Blind Spot: a vampire you control, and a minion of your prey), and `to: 'aim2'` for what comes to it.
- **`for: true` when it does its target good** ("Give another ready minion +1 intercept", a title, a second Discipline). A table lists one's own first then, and others' first when it harms. It cannot be
  seen from `side`: a card that may go on any vampire says nothing of whose. *Since 23 December the generator works it out* from what the card does to the one it is aimed at (`cards/lines.js`, `helps`), the same for every card: all of it is to its
  good; two readings had it wrong alike more often than anything else. Where no effect says, the words of the text do.
- **`pick: { of, among }`**: what the player chooses that is no card and nobody: a Discipline, a clan, a circle, the name of a card, a number. `'picked'` stands for it wherever such a value stands (`{ do: 'level', of: 'picked' }`, `clans: ['picked']`); on a card
  in play the table remembers it (Agent of Power, Trophy: Clan Respect).
- What the terms of a referendum choose is its `aim` (and `aim2`: a location, and a Methuselah). `terms` holds the points and among whom they are allocated (`{ kind: 'seat', other: true, n: { from: 2, upTo: 'any' } }`: two or more other Methuselahs); `most: 3`: no more than 3 of them on one.
- **A card that can be played with more than one of its Disciplines at once** has a whole line for every combination ("A line is whole", 3.1); a line without a Discipline it has only when it can be played without one [rulebook:disciplines].
- `goes` is where the card is afterwards: `{ to: 'self' | 'actor' | 'foe' | 'aim' | 'play' | 'seat' | 'actorSeat' | 'uncontrolled' | 'gone', locked, even, if }`. No `goes`: it is used once and goes to the ash
  heap. `actorSeat`: on the side of whoever controls the acting minion. `gone`: out of the game, and with `even: true` also when the action or the referendum fails (Reinforcements). Our functions say
  `chosen` for `aim`, and `{ to: 'play', unc: true }` for `uncontrolled` (Web of Knives Recruit).
- **`goes.if` is a condition of its own**, in the words of 2.3 ("if this vampire does not block", "if the opposing vampire is not ready"). Until it is answered the card lies nowhere. A vampire that has a
  Dogged Pursuit may therefore play another, and burns one if two would lie there [ANK 20260805]. A referendum's passing is not such an `if`: the vampire is chosen, and must be able to have it, when it is called. Nor is a strike that may be dodged. `goes.opt: true`: whoever plays it may leave it ("you can put this card on ...").

### 3.7 `later`: when the card is replaced
Missing: at once [rulebook:drawing-cards]. Else `{ when, raw }`, with `when` one of `combat` `action` `turn` `unlock` `discard` `influence` `inPlay` (as long as it lies there) `diablerie` `oust` `preyOust` `hunt` `untorpor`
`titledTorpor` `liaison` `handGone`, or `told`: the player says when. A card in play that delays *other* cards' replacement is a `holds` line (`do: 'cannot', of: 'replace'`, with the same `when` in `for`).

### 3.8 The functions, for the generator
| field | function of `elysium-rules.js` | asked with |
|---|---|---|
| `lines`, `at`, `any` | `usable(text, part, types)`, `said(text, mode)` | the part: `action` `modifier` `reaction` `combat` `master` `event` |
| `who` | `players(text, part, mode)` | the mode |
| `req` | `need(text, mode)` | the mode |
| `there` | `onlyOne`, `onceAGame`, `musters` | the mode |
| `price` | `cost(card, …)`, `tolls(text)` for what a card in play does to others | |
| `aim`, `aim.may`, `for` | `aim(text, mode, part, types)`, `mustName`, `helps` | the mode |
| `goes` | `puts(text, mode, part, types)`, `perhaps` for its `if` | the mode |
| `later` | `replaceWhen(text)`, `holds(text)` | |
| a number under a condition | `hangs(text, mode)` → `[{ k, was, add, when }]` | yours to write as an `fx` with `if` |

They take a text and not a card id, so a card that is printed tomorrow is read tomorrow.

### 3.9 Two keys more, from the helpers' side (proposed on 23 December)
- **`s` on a line: the numbers of the printed sentences it speaks for** (`s: [2, 3]`), counted by one function that both use (`sentences(text)` in the rules file; we write it before your round 3). Three reasons.
  *A button has to carry the card's own words*, above all for a `use` line whose effect nobody has built yet. *Whoever reads a line against the text* (part E, 2 and 5) sees which words to read. And
  *a sentence that stands in no line and not in `rest` was forgotten*: today nothing says so. We found the 24 cards of our W22 by taking one sentence at a time away and looking whether anything changed.
- **`h` on a card: a check number of the text it was read from** (FNV-1a over KRCG's text, eight hex digits; 21 kB packed for the whole pool). A card whose text KRCG has corrected since then is one the file
  no longer knows. The page falls back on its reader for that card alone, and the build names it instead of comparing it.

## 4. The card in play
*Written out on 23 December, when both readers of the library learnt it: the client half's (`inPlay(text, types, name)` in the rules file, 1.3.0) and the table of zero-vtes's words (`bot/cards/`).*

A card in play is its lines with `on: 'use'`, `'then'` and `'holds'`, and what the table remembers of it: the level it came in at, its counters, who bears it, whom it was aimed at, whose it is. A helper that wants to say
what a player can do now asks for every `use` line whose `when`, `who`, `if` and `price` fit, on every card that player controls and on every card that lets others do something.

- **`use`** is what somebody *may* do with it, **`then`** what happens by itself at a moment, **`holds`** what is true as long as it lies there. What a card lets its minion do ("gets 1 optional press each combat", "can strike:
  1R damage") is a `use`; numbers, permissions to all and bans are `holds`; a damage that comes each round and "burn this card if …" are `then`. One sentence may hold several lines, and one line may need several sentences.
- **What belongs to the play is no line in play**: where the card goes, its price, what it asks for, "A vampire can have only one …", a body ("Ghoul with 5 life. 4 strength, 0 bleed."), a vampire's sect and title.
- **`at`** is left out when a line stands at every level the card has. When the level changes it, there is one whole line for each. A Discipline *inside* a sentence ("the bearer with Auspex [aus]") is a filter on who, and no level.

**`who`** stands on every `use` line, with `is`:

| `is` | means | printed |
|---|---|---|
| `you` | the card's controller; no minion is needed | "You can lock this card to …" · a hunting ground: *you* choose the vampire, it is the `aim` |
| `card` | the card is a minion and does it itself | "This ally can …", a vampire's own text |
| `bearer` | the minion it lies on | "The bearer can …", "This vampire can …" on a card that was put on somebody |
| `minion` | another minion, with filters | "Minions can burn this card as a Ⓓ action" · `side: 'others'`: "controlled by other Methuselahs" · `other: true`: not the bearer, not the card |
| `seat` | a Methuselah, with `side` | "Your prey can …" · `bearer`: "their controller can …" · without `side`: any |

**A use needs neither a ready nor an unlocked minion**, unless its text says so (`ready: true`, `open: true`), it is an action, a reaction or a block, or its price locks that minion: what a card in play lets somebody do can be done locked and in torpor [advanced:1.5.2] [advanced:5.3.2]. So `torpor: 'too'` and `locked: 'too'` stand on play lines only.

**`price`** has besides (3.4): `lock` (this card locks) and `lockSelf` (the minion that uses it locks), `burn` (this card is burned), `counter` (its own counters), `edge`, `discard` with `discardOf`, `mpa`, `dpa` and `transfers` (master phase
actions, discard phase actions, transfers). A card that is a minion and locks or burns itself is `lock` or `burn`: it is this card.

**`when` and `whose`:** "during your unlock phase" `unlock` · `mine` (always the card's controller, whoever uses the line; written out for "during your turn", which names no phase); "during each Methuselah's …" `any`; "during their unlock phase" on a card on a minion `bearer`. A use that is an action (`act`, `st`, `dir`) has no `when`. Where no moment is printed
and none follows from the effect it is `any`: whenever the word is theirs.

**`to`** is always written when it is not the one who uses the line, and always on a `then` line. New beside 2.5's: `bearerSeat`, who controls the minion it lies on, and `whose`, the Methuselah whose phase it is.

**`merged: true`** on a line of a merged vampire's text: only while it is merged.

## 5. What the 27 examples showed
They were chosen because they are hard, not because they are common: actions that go on, queued combats, tolls, a referendum's points, a combat card
that becomes a weapon.
- **They fit.** 61 lines, checked against the schema. One sentence found no word (Immortal Grapple [POT]: the next round is at close range). One
  card seemed to need code of its own (Toreador Grand Ball; in the end it did not).
- **The second witness found a fault of ours.** The moments were compared with zero-vtes's windows, and one line of the 27 cards differed in substance
  (Break the Bonds differs only in how it is written down). It was Daring the Dawn: we had written `announce`, because that is when our *bots* play it.
  The card prints no moment, so it is `action`. That is how a habit becomes a wrong fact, and why no side should be the source.
- **The reader's known fault showed too**: v2.6.194 gave `who` per card, so Cloak the Gathering [obf], Cats' Guidance [ANI] and Second Tradition's
  first line came out restricted to the minion that the *other* line names. Rules 1.2.0 has all three right. The examples are filled from it now, and it found
  one more fault of ours: whoever plays Hedonism has to be unlocked.

*(What the 27 taught before the library was read whole; kept for its three lessons.)*

## 6. The witnesses, and what stops a build
| witness | what it can say | where it comes from |
|---|---|---|
| `text` | level, player, requirement, price, target, where the card goes, when it is replaced, direction, stealth, the plain numbers | `elysium-rules.js` reading KRCG's text |
| `defs` | nearly everything, as far as our table of its words goes (section 7) | zero-vtes's exported definitions at a pinned version |

*(A third one, the bots' own library, was asked in the first lot. Wherever it alone said something else, the text and the definitions were right, on every card we looked at; so it is no witness any more, and is held against the file instead.)*

**What the witnesses are worth was measured on the V5 decks** (494 cards, read whole by five readers on 23 December). Of 2,730 facts that two of them had alike, about ten were wrong (0.4 %), nearly all by two rules both readers had misunderstood. Of 1,125
facts that only one of them had, 224 were (20 %). Two readings that agree can be trusted and sampled; one alone has to be read.

**So an entry is one of two things** *(changed on 23 December: the plan spoke of a verdict for each fact)*:
- **A card that has been read.** Somebody who wrote none of the readings has held every line of it against KRCG's text, the rulings and the rulebook. It stands in `bot/cards/settled.json` as he left it: `{ h, by, on, raw, head, lines, why, ask }`, its head too (what is unique, a burn option ..), with the sentence of the
  card or the id of the ruling (`why`) for each line he changed, and never a witness's name: the sheet does not tell him who said what. No witness changes it any more. When both have moved since and now agree on something else, the
  generator names the fact (`--moved`), and somebody looks again.
- **A card that nobody has read** is not in the file (since 24 December: a card that is printed next comes in when somebody has read it, and until then a page asks its own reader). What the witnesses say of it stands on the sheet for its reader: the value where they agree or only one speaks, and both where they differ. The generator's report
  counts these cards by wave.

**Since the evening of 23 December every card is of the first kind.** How far the list can be trusted was measured three times:

| what | cards | a fault of fact on |
|---|---|---|
| read whole, the two readings side by side, by somebody who wrote neither | 4,212 | — |
| read a second time by somebody else, who saw the entry and not who had said what: the hard ones first, then all others | 1,273 and 2,939 | 168 of the 2,939 (5.7 %), nearly all small; mended |
| **written by readers who never saw the entry** (80 cards drawn at random, four readers), then compared by program, 815 facts | 80 | 2 (a number, and whose), both small; mended, and what each showed looked for in the whole file |

**Then the rules director's own answers.** KRCG's rulings cite few of his posts of the last three years, so all of them since September 2023 were read whole (328) and held against the file. 34 entries were mended for it, each with
the post as its reason, and the rules that reach many cards stand in the sections above, with the post's date and number (`[ANK 20240809 vekn-81665#m5]`: thread and post at vekn.net).

So about one card in fifty still says something small that is wrong. Whoever meets one at the table corrects it for good (`cards/read.js --mend`, with the sentence or the ruling), and the two faults that came most often are rules of the mechanical check since.

**When KRCG corrects a text**, the entry stays to the letter as the file has it (`e` in the list, a number over the reading and the entry made of it, holds both; a slip in either is still seen), under the `h` of the text it was read from: a page that finds another text under the card falls back on its own reader for that card alone. The generator, its check and the lint name the card, and nothing turns red for it, up to 200 cards at once; `cards/read.js --sheet --what changed` shows it for the next reading. A card that KRCG adds is named in the same way until somebody has read it, and one of which KRCG says something else beside the text (its name, types, costs, Disciplines, clans, path, title, capacity, burn option: `k` in the list, a number over those) until the file is built again. More than 200 cards that were read and that KRCG has corrected, in the text or beside it, or taken away, all counted together, are a failure: that is no correction, and the check would look at too little.

**Where it is kept:** in one list, the bot half's. The client half overrules an entry with a sentence of the card or a ruling, sent as a case, and neither half edits the other's files. One list and not two, because two can contradict each other.

## 7. The generator
- **Reads:** `bot/cards/settled.json` for the cards that have been read, and for a card nobody has read yet, *all of it at pins*, KRCG's texts, the reader of them (`elysium-rules.js`, as the copy that the bots carry; part B, section 5) and zero-vtes's `defs.json` at a commit. The
  pins stand in `bot/cards/pins.json` and move with a lot, in that lot's request, never by themselves (but for `read`, the number of cards that have been read, which the build raises). The texts and the definitions are fetched as KRCG's files are today and are never committed. When every card has been read, the file hangs on nothing but
  the list, and the witnesses only read what is printed next.
- **Its tools** *(23 December)*: `bot/cards/text.js`, `defs.js` with its word tables, `readings.js` (the table of what they say), `build.js` (the generator; `--against` holds one witness against the cards that
  have been read, field by field: that is how a reader's patterns are measured and mended), `read.js` (the sheets for a reader, and the way of the answers into the list), `waves.json`.
- **Writes:** `elysium-cards.json` and `elysium-cards.js`, in the bots' bundle, the two numbers `k` and `e` of each card into the list, and a report beside the build: the differences, the facts with one witness, the
  sentences in `rest`, those that stand in no line at all, the cards without a line.
- **`--check`** writes them again from the pins and compares, in CI, and holds the examples of this spec to the file (`--examples` writes them). A run on the same inputs gives the same bytes; what KRCG has corrected, added or taken away since is named, and is a failure only on more than 200 cards (section 6). `read` in `pins.json` is how many cards have been read: fewer in the list is a failure.
- **`cards/lint.js`** holds what is printed against the lines, by some twenty rules that know neither the readings nor the reader: "(limited)", Ⓓ, a stealth, a number, "only one … each combat", a cost, an effect on somebody the line does not name. Its marks that somebody looked at and found right
  stand in `cards/lint-known.json` (147 on 106 cards); a new one stops CI, so a mend that breaks something of this kind is seen the same hour.
- **It lives in `bot/`**, where the pipeline is, and the bot half runs it with every lot. The client half's fields come from the client half's own
  functions, so the reading of a price is never written twice.

**How far their words carry.** Their definitions use 1,337 words, 906 of them on a single card. A table of the 100 commonest covers 86 % of the effects on
the 308 cards of the V5 decks. For the first two waves whole (433 cards) it takes 336 words, and then 55 % of the whole library is covered as well.
A word that is not in the table lands in `rest`, with the printed sentence.

## 8. The way over for the bots
1. **What is judgement leaves first.** `worth`, `archetype`, `handler` and the notes are what a bot thinks of a card, not facts about it. They move to a file of
   the bots' own.
2. **The old file is not written out of the new one** *(dropped on 23 December)*. That was to prove the new file on the 308 cards and the 186 vampires, key by key, before anything is switched. The whole library has been read since, and an old key that
   nobody reads any more would have to be made for the proof alone. Instead every reader that moves over is held against what the bots knew before, card by card on those same cards; where the two differ one is wrong and gets a verdict. The bench, the scenarios, the suite and the
   sim are the second proof.
3. **One word at a time** the bots' readers move to the new file, each with its old keys deleted and with a case that has been seen to fail.
4. When the last old key is gone, the old file goes.

The client starts at the other end: a helper that lacks something reads it from the new file from the first day.

## 9. Licence, size, version, loading
- **Licence:** the file's head and `README.md` carry zero-vtes's copyright line and the MIT text, with a link. KRCG is credited as today.
- **Size:** 1,917 kB, 296 kB packed, with every card of the library and the crypt. The bots' old file is 1,069 kB, 223 kB packed. The bar was "not larger than that, packed"; it was missed and is withdrawn: the old file goes when the last of its readers has moved.
- **Version:** `{ v: 1, made: { defs, reader, cards, read } }` in the head: the definitions' commit, the rules file's version, how many cards and how many of them read. A new optional key does not raise `v`; a changed meaning does, once a reader of the old one has been released. Both halves say
  the version they were built for, and read a file with a higher `v` as if it were not there.
- **Loading:** the `.js` twin for a page opened from disk, the `.json` on a server. A page without the file, and a card newer than the file, fall back to
  the client's reader. A bot without the file plays the rulebook's actions and says so, as today.

## 10. Open between the halves
1. **The words are agreed.** To see whether they are enough each half asked the functions of 3.8 about every level of the library that rules 1.2.0 reads, with a translator of its own, and held the answers against the
   schema: 3,510 levels here, 3,527 on the client half's side. On 356 levels the functions gave a key or a value that section 3 did not name, and the table says what the file calls it. Three levels fit nowhere ("a
   location that requires a Toreador" and its like) and go into `left`. `on: 'self'` and `goes.even`, which the second count found without a place, have one since 23 December.

| your functions say | the file says | times |
|---|---|---|
| `what` (a weapon, a haven, a gun), `words` and `notwords` (Black Hand, infernal, Seraph, slave, Red List) | `words` and `notwords`, always lists. They take the place of our `word` and `not`. What is a kind of card goes into `kind` | 156 |
| `nots: [filters]` | `none: [filters]`, the twin of `any` | 21 |
| `kind: 'mixed'` · `kind: 'off'` | no `kind` beside `any` · `where: 'uncontrolled'` | 21 · 4 |
| `zone: 'torpor'` | `torpor: true` | 20 |
| `side: 'all'` · `side: 'beside'` | `n: 'all'` · `side: 'beside'`: the prey or the predator | 12 · 8 |
| `onlyOne().on`: a vampire, a Gargoyle, an equipment, a location, an Anarch | `one` takes `'seat'` or filters | 101 |
| `players().hunt` · `players().out: true` | `if: [{ act: 'hunt' }]` on the line · `out: 'too'` | 11 · 5 |
| `imbued: true` · `nottitles: true` | `kind: 'imbued'` · `titled: false` | 4 · 4 |
| `fight: true` · `wears` ("with at least three Aye") | `fight: true` · `has: [{ named, n }]` | 3 · 3 |
| `puts().to: 'actorSeat'` | the same: on the side of whoever controls the acting minion | 3 |
| `musters().gehenna: 'all'`, `'others'` | `{ gehenna: n }`, with `of: 'others'` where the card says so | 15 |

   The generator translates from round 1 on. When the client half's first helper reads the file, `elysium-rules.js` takes these names over, and nobody translates back (3.5).
2. **The uncontrolled region.** On about twenty levels the text names a vampire there and the functions say nothing of it (Govern the Unaligned [DOM], Enchant Kindred [PRE], Fourth Tradition). It stands in the file as an
   `aim` from the start (3.6), for a bot aims there every game.
3. **`when` says when a card may be played, never when it is best kept.** That is judgement and stays with the bots; in two readings nobody has asked for more.
4. **Still open: referendums.** `terms` holds points to share out and a choice of minions or Methuselahs. That is 77 of the 88 terms a caller sets over the library's
   173 political cards; a number, a clan, a card or blood to share out is not looked at yet. Round 1 meets the first of them.
5. **`dir: 'aim'` on a played line without an `aim`** (2.1; since 23 December, six lines on five cards) speaks of all that the effects take in. `actAt` in the rules file (1.5.0) answers *undirected* for it. Nothing asks it for a played line yet; the client half's next package does, with cases for Wave of
   Insanity [DEM] and Shepherd's Innocence [ANI]: another Methuselah controls some of it, or nobody does.
