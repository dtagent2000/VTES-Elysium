'use strict';
/* cards/words-fx-one.js -- the effects that one card alone has in zero-vtes's definitions, in part A's forty words. The rules of words-fx.js hold here too, and its helpers
   come in as the argument. The card a row speaks for stands in the comment at its end; the rows go by what they say, as there. */
module.exports = ({ F, noR, later, heldLock, STUN, LOOK, SEEN, seen, STOP, PAID, kindOf, fromAsh, unit, is, words, pick, picked, NEXT, discs, inner, raw, host, actor, from, mate, phase, SEAT, voters, several, lasting, LAST, onto, each, onStrike, cards, turns, places }) => ({
  // ---- where the card goes ----
  PutOnActorIfBleedSuccessful: { goes: { to: 'self', if: [{ success: 'bleed' }] }, more: true },   // Fever Pitch: "you can"
  PutOnActorIfOpposingNotReadyAfterCombat: { goes: { to: 'self', if: [{ is: { who: 'foe', a: { ready: false } } }] }, more: true },   // Pillars Fall: "at the end of that combat … you can"
  PutOnOpposingKeepControl: { goes: { to: 'foe' } },   // Hunting the Quarry
  MovesToSabbatDiablerist: { then: { when: 'leave', if: [{ is: { who: 'diablerist', a: { kind: 'vampire', sects: ['Sabbat'] } } }], fx: [{ do: 'put', of: 'card', to: 'diablerist' }] } },   // Regent
  ChooseOwnOfClan: v => ({ aim2: { kind: 'vampire', side: 'mine', ready: true, clans: [v] } }),   // Priority Contract
  ChooseSecondOfClan: (v, c) => { c.L.fx = (c.L.fx || []).map(x => x.do === 'lock' ? { ...x, to: { kind: 'vampire', left: 'one of the two chosen ' + v } } : x); return { aim: { kind: 'vampire', n: 2 } }; },   // Toreador Grand Ball
  BecomesAlly: v => ({ goes: { to: 'play' }, body: { life: v.life, str: v.strength, bleed: v.bleed }, holds: turns({ kind: 'ally', unique: true, breeds: ['mortal'] }) }),   // Jake Washington
  BecomesAllyIfTargetBurned: v => ({ goes: { to: 'play' }, body: { life: v.life, str: v.strength, bleed: v.bleed }, holds: turns({ kind: 'ally', breeds: ['animal'] }) }),   // Set's Curse
  FuryEnters: { use: { who: { is: 'card' }, when: 'attempt', if: [{ atMe: true }], fx: [{ do: 'attempt' }, { do: 'is', a: { kind: 'vampire', min: 9, max: 9, words: ['infernal'] } }, { do: 'intercept', n: 2 }] }, then: { when: 'blocked', if: [{ blockedBy: 'self' }], fx: [{ do: 'damage', n: 1, aggr: true, env: true, unpreventable: true, to: 'actor' }, { do: 'burn', to: 'card' }] } },   // Unleash Hell's Fury
  GreatBeastAtEleven: (v, c) => c.on === 'play' ? { then: { when: 'any', if: [{ counters: { min: 11 } }], fx: [{ do: 'burn', to: 'bearer' }, { do: 'put', of: 'card', to: 'ready' }, { do: 'is', a: { kind: 'vampire', unique: true, sects: ['Independent'], min: 9, max: 9, words: ['infernal'], left: 'clanless, with the three chosen Disciplines at superior' }, to: 'card' }, { do: 'strength', set: 4, to: 'card' }, { do: 'bleed', set: 3, to: 'card' }, { do: 'blood', set: 9, to: 'card' }] },
    use: [{ who: { is: 'card' }, act: 'rush', st: 0, dir: true, if: [{ text: 'this card is a vampire' }], aim: { kind: 'minion' }, fx: [{ do: 'fight', to: 'aim' }] }, { who: { is: 'card' }, when: 'prevent', if: [{ text: 'this card is a vampire' }], lim: { n: 1, per: 'combat' }, fx: [{ do: 'prevent', n: 1 }] }] } : { none: true },   // Call the Great Beast
  EntryCountersXPlus: v => ({ then: { when: 'enter', fx: [{ do: 'counter', n: 'X', of: 'pathos', to: 'card' }].concat(v ? [{ do: 'counter', n: v, of: 'pathos', to: 'card' }] : []) } }),   // Reanimated Corpse: "when it enters play"
  EnterWithCountersPerOwnAnarch: () => F('counter', { n: { per: 'Anarch you control', n: 1 }, to: 'card' }),   // Hackerspace
  EntryRemoveForLife: { then: { when: 'enter', fx: [{ do: 'put', n: { upTo: 'any' }, of: { any: [{ kind: 'ally' }, { kind: 'retainer' }, { kind: 'vampire' }], left: 'from your ash heap or hand' }, to: 'game', opt: true }, { do: 'life', n: { per: 'card removed this way', n: 1 }, to: 'card' }] } },   // Corrupt Construction
  PutOnEquippedIfSuccessful: () => F('put', { of: 'card', to: { kind: 'equipment', left: 'the weapon this action equips' }, when: 'after', if: [{ success: true }] }),   // Forger's Hammer
  RaiseAshAllyWithThis: (v, c) => { const it = pick(c, { kind: 'ally', left: 'that ally' }); return { fx: [{ do: 'put', ...picked(c, { kind: 'ally', where: 'ash', left: 'burned from play' }), from: 'ash', to: 'ready', with: { life: 'start' } }, { do: 'put', of: 'card', to: it }].concat(v.extra ? [{ do: 'life', n: v.extra, to: it }] : []) }; },   // Pressing Flesh
  ActingSeatTakesCard: { goes: { to: 'actorSeat' } },   // Extortion
  ActionEquipmentToTarget: () => F('put', { of: { kind: 'equipment', left: 'the one this action equipped' }, to: 'aim' }),   // Reg Driscoll
  BaronOfActorCity: { goes: { to: 'self', if: [{ text: 'he or she had a city title' }] }, holds: { fx: [{ do: 'is', a: { titles: ['baron'] }, name: 'the same city', to: 'bearer' }] } },   // Anarch Secession
  BecomeOnOpposing: { fx: [{ do: 'put', of: 'card', to: 'foe' }, { do: 'control', of: 'card', to: 'me' }] },   // Shackles of Enkidu: "you still control this card"
  BecomesOnOpponent: () => F('put', { of: 'card', to: 'foe', if: [{ landed: true }, { is: { who: 'foe', a: { kind: 'vampire' } } }] }),   // Enhanced Coagulant: what it is there stands in lines of their own
  BindLocationOnEntry: { aim: { kind: 'location', side: 'mine', left: 'not chosen for another Grotesque' }, then: { when: 'any', if: [{ text: 'you no longer control the location that was chosen for this Grotesque' }], fx: [{ do: 'put', of: 'card', to: 'game' }] } },   // Grotesque
  DualFormCopy: { goes: { to: 'play', locked: true }, fx: [{ do: 'capacity', n: -1, for: 'game' }], holds: turns({ kind: 'vampire', unique: false, left: 'with the same clan, sect, capacity and Disciplines as the acting vampire' }), then: { when: 'leave', if: [{ text: 'this vampire or the acting vampire leaves the ready region' }], fx: [{ do: 'burn', to: { kind: 'vampire', left: 'the other one of the two' } }] } },   // Dual Form
  EntryDisciplineMasterFromHandOrBurn: (v, c) => ({ then: { when: 'enter', or: [{ fx: [{ do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), from: 'hand', to: 'card' }] }, { fx: [{ do: 'burn', to: 'card' }] }] } }),   // Bima
  EntryRemoveAshCardsOrBurn: v => ({ then: { when: 'enter', or: [{ fx: [{ do: 'put', n: v, of: { kind: 'card' }, from: 'ash', to: 'game' }] }, { fx: [{ do: 'burn', to: 'card' }] }] } }),   // Mulher de Branco
  EntryRemoveClanVampireOrBurn: v => { const it = { kind: 'vampire', clans: [v.clan], side: 'mine' }; return { then: { when: 'enter', or: [{ fx: [{ do: 'put', n: 1, of: { ...it, where: 'ash' }, from: 'ash', to: 'game' }] }, { fx: [{ do: 'put', n: 1, of: { ...it, where: 'uncontrolled' }, from: 'uncontrolled', to: 'game', pay: { pool: v.uncontrolled_pool } }] }, { fx: [{ do: 'burn', to: 'card' }] }] } }; },   // Reliquary: Shango Remains
  EntryStoreEquipmentUpTo: v => ({ then: { when: 'enter', fx: [{ do: 'put', n: { upTo: v }, of: { kind: 'equipment', left: 'from your hand and/or ash heap' }, to: 'card', down: true }] }, ...LOOK }),   // Aaron Fletcher, Silent Investor
  EntryStoreFromHand: (v, c) => ({ use: { who: { is: 'you' }, when: 'enter', fx: [{ do: 'put', n: 1, of: cards(v, c), from: 'hand', to: 'card' }] } }),   // Shadow Court Satyr
  MayMoveOffBurnedBearer: { _who: { is: 'seat', side: 'bearer' }, fx: { do: 'put', of: 'card', to: { kind: 'minion', left: 'another one' }, opt: true } },   // Charnas the Imp: "their controller can"
  MoveSelfToTarget: () => F('put', { of: 'card', to: 'aim' }),   // Tragic Love Affair
  MoveSourceToActor: () => F('put', { of: 'card', to: 'self' }),   // Houngan
  MoveToYoungerLockedUnlessUnlockPaid: () => { const not = 'this vampire has not burned 1 blood to unlock', on = { kind: 'vampire', locked: true, left: 'younger than this vampire' }; return { fx: [{ do: 'put', of: 'card', to: on, if: [{ text: not }] }, { do: 'burn', to: 'card', if: [{ text: not }, { count: { of: on, max: 0 } }] }] }; },   // Kindred Society Games
  OnActingIfBlocked: () => F('put', { of: 'card', to: 'self', when: 'blocked', if: [{ blocked: true }] }),   // Swarm: on the acting minion instead, and no cost is paid
  NamedHandCardsToCreatedVampires: (v, c) => { const it = { left: 'those cards' }, on = { to: it, for: 'game' }; return { fx: [{ do: 'put', n: 'X', of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), from: 'hand', to: 'play' }, { do: 'is', a: { kind: 'vampire', unique: false, min: 1, max: 1, sects: [v.sect], left: 'clanless, with those respective Disciplines' }, to: it }, { do: 'must', of: 'hunt', to: it, for: 'turn' }, { do: 'stealth', n: -1, ...on }, { do: 'cannot', of: 'bleed', ...on }, { do: 'cannot', of: 'political', ...on }] }; },   // Shock Troops
  OpposingVampireTorporAtUnlockIfHit: { goes: { to: 'foe', if: [{ landed: true }, { is: { who: 'foe', a: { kind: 'vampire' } } }] } },   // Cobra Fangs: it lies there as a reminder, and the line about their next unlock phase says what comes
  PutInPlayIfNarrowPass: { goes: { to: 'play', if: [{ passed: true }, { text: 'this vampire cast votes in favor, and the referendum passed by the number of votes this vampire cast or fewer' }] }, holds: { fx: [{ do: 'cannot', of: 'block', to: { kind: 'vampire', left: 'the acting vampire of that referendum' } }], if: [{ is: { who: 'player', a: { acting: true } } }] } },   // King's Favor
  PutOnActionCard: () => F('put', { of: 'card', to: { kind: 'card', words: ['action'], left: 'the one that was put in play' } }),   // Permanency
  PutOnActionTargetCard: () => F('put', { of: 'card', to: { kind: 'location', left: 'the one the action was directed at' } }),   // Salt of Thoth
  PutOnActorIfHuntSuccessful: { goes: { to: 'self', if: [{ success: 'hunt' }] } },   // Earth-Feeder
  PutOnActorIfNoBlock: { goes: { to: 'self', if: [{ text: 'they did not block this action' }] }, there: { one: { kind: 'vampire' }, of: 'card' } },   // Dogged Pursuit
  PutOnActorOnlyOne: { goes: { to: 'self' }, there: { one: { kind: 'vampire' }, of: 'card' } },   // Ritual Challenge
  PutOnAttemptingNow: () => F('put', { of: 'card', to: 'blocker' }),   // Command
  PutOnCallingIfPasses: v => ({ goes: { to: 'self', if: [{ passed: true }] }, fx: [{ do: 'counter', n: v, to: 'card', when: 'counted', if: [{ passed: true }] }], there: { one: { kind: 'vampire' }, of: 'card' } }),   // Aura of Invincibility
  PutOnNamedSlot: { goes: { to: 'aim' } },   // Brainwash
  PutOnOpponentAtRoundEndIfMore: { goes: { to: 'foe', if: [{ range: 'close' }, { text: 'at the end of the round this vampire has successfully inflicted more damage than the opposing minion' }] } },   // Chave de Braço
  PutOnSelfAsStrikeResolves: { goes: { to: 'self' } },   // Molotov Cocktail
  PutOnTargetCardStoring: (v, c) => ({ goes: { to: 'aim' }, fx: [{ do: 'put', n: 1, of: cards(v, c), from: 'hand', to: 'card' }] }),   // Magazine
  RemoveThisCardOnResolution: { goes: { to: 'gone' } },   // Summon Soul
  RememberAshNamed: { none: true },   // Victim of Habit: the line's aim is what the card remembers
  RememberTargetCard: { none: true },   // Guard Duty
  RememberTargetSeat: { none: true },   // Aggressive Tactics
  RememberTargetSeatsVotes: () => F('counter', { n: { per: 'vote that vampire has', n: 1 }, to: 'card' }),   // Leadership Vacuum
  RemembersRecruiter: { holds: ['bleed', 'stealth'].map(w => ({ fx: [{ do: w, n: 1, to: 'player' }], if: [{ act: 'bleed' }, { is: { who: 'target', a: { kind: 'seat', left: 'with that link counter' } } }] })) },   // Hexaped
  SearchOntoHost: (v, c) => places(['library', 'ash'], { do: 'put', n: 1, of: { any: v.map(x => cards(x, c)) }, to: c.host }),   // Nkishi
  SearchOntoTarget: (v, c) => places(['library', 'ash'], { do: 'put', n: 1, of: { any: v.map(x => cards(x, c)) }, to: 'aim' }),   // Umdava
  SearchPowerOnEntry: v => places(['library', 'hand'], { do: 'put', n: 1, of: { kind: 'card', words: ['power'], disc: v }, to: 'card', opt: true }),   // Inez "Nurse216" Villagrande
  ShuffleHostIntoLibrary: () => F('put', { of: 'card', to: 'library', place: 'shuffled' }),   // Mulher de Branco
  ShuffleSelfIntoLibrary: () => F('put', { of: 'card', to: 'library', place: 'shuffled' }),   // Shaman
  TrainInUncontrolled: v => { const b = v.becomes, up = b.born.disciplines; return { goes: { to: 'uncontrolled' }, fx: [{ do: 'counter', n: v.counters, of: 'training', to: 'card' }], then: [{ when: 'unlock', whose: 'mine', lim: { n: 2, per: 'unlock', of: 'card' }, fx: [{ do: 'counter', n: -1, of: 'training', to: 'card' }] },
    { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'put', of: 'card', from: 'uncontrolled', to: 'ready' }, { do: 'is', a: { kind: 'vampire', unique: b.born.unique, clans: [b.clan], sects: [b.sect], min: b.born.capacity, max: b.born.capacity, disc: up, ...(b.born.blood_cursed ? { left: 'Blood cursed' } : {}) }, to: 'card' }, { do: 'blood', n: b.blood, to: 'card' }] }] }; },   // Web of Knives Recruit
  TrophyBlood: v => { const on = 'this card is moved to a vampire'; return { then: { when: 'any', if: [{ text: on }], or: [{ fx: [{ do: 'blood', n: v, to: 'bearer' }, { do: 'is', a: { sects: ['Sabbat'] }, to: 'bearer' }, { do: 'unlock', to: 'bearer' }] }, { fx: [{ do: 'burn', to: 'card' }] }] },
    holds: [{ fx: [{ do: 'is', a: { words: ['Black Hand'] }, to: 'bearer' }] }, { fx: [{ do: 'is', a: { words: ['Seraph'] }, to: 'bearer' }], if: [{ text: 'they were already Black Hand when they received this card' }] }] }; },   // Trophy: Chosen

  // ---- prices ----
  BurnSourceOnDeclare: { price: { burn: true } },   // Hunting the Quarry: burned as the action is declared, so it is not `late`
  DiscardNamedFromHand: v => ({ price: { discard: 1, discardOf: { named: v }, late: true } }),   // Shattering Crescendo
  PayLife: v => ({ price: { life: v, late: true } }),   // Rotting Behemoth
  PayPoolPerOtherEvent: { price: { x: 'pool', xIs: 'the number of other events in play' } },   // The Uncoiling
  BurnLibraryTop: v => F('put', { n: v, of: 'card', from: 'library', to: 'ash' }),   // Liquidation
  RemoveBleedTargetAshCards: v => F('put', { n: v, of: { kind: 'card', side: 'target', where: 'ash' }, from: 'ash', to: 'game' }),   // Trochomancy: a price, but not out of one's own ash heap
  BurnEdgeForTargetPool: v => ({ price: { edge: true, late: true }, fx: { do: 'pool', n: -v, to: 'aim' } }),   // Enticement
  BurnChosenFromHandX: () => F('put', { n: 'X', of: { kind: 'card' }, from: 'hand', to: 'ash' }),   // The Death of My Conscience
  RemoveCryptTop: () => F('put', { n: 1, of: 'card', from: 'crypt', to: 'game' }),   // Paul Cordwood
  ActorBurnsBloodXPlus: v => ({ price: { x: 'blood', blood: v } }),   // Spiridonas: X+2
  BurnOwnPool: v => ({ price: { pool: v } }),   // Psalm of the Damned
  BurnSourceOnResolution: { price: { burn: true, late: true } },   // Strike with Conviction
  BurnNamedSlotForItsBlood: () => { const it = { kind: 'minion', side: 'prey', where: 'uncontrolled' }; return { price: { blood: 'X', xIs: 'the amount of blood on that card', late: true }, fx: [{ do: 'burn', to: it }, { do: 'move', of: 'blood', n: 'all', from: { ...it, left: 'that card' }, to: 'prey' }] }; },   // Gisela Harden, The Winnower
  ConvictionCost: v => ({ price: { conv: v } }),   // Cleave
  HostBurnBloodPlayedCost: { price: { blood: 'X', xIs: 'the blood or pool cost of that card' } },   // Watenda
  PayBloodPerCounter: { price: { blood: { per: 'counter', n: 1 }, late: true } },   // Despiral
  SpendOutOfTurnMaster: { price: { mpa: 1 } },   // Chas Giovanni Tello: "as an out-of-turn master"

  // ---- numbers for a while ----
  BleedIfTargetHasNoReadyUnlocked: v => F('bleed', { n: v, if: [{ count: { of: { kind: 'minion', side: 'target', ready: true, locked: false }, max: 0 } }] }),   // Codex of the Edenic Groundskeepers
  HostBleedThisTurn: (v, c) => F('bleed', { n: v, for: 'turn' }, host(c)),   // Andre LeRoux
  PoolIfSuccessful: v => F('pool', { n: v, to: 'me', when: 'after', if: [{ success: true }] }),   // I am Legion
  NoOtherEquipmentBleed: () => ({ ...F('cannot', { of: 'increase this bleed', to: { kind: 'equipment', other: true }, for: 'action' }), more: true }),   // Camera Phone
  AddInterceptX: () => F('intercept', { n: 'X' }),   // Angelica, The Canonicus
  AddVotesXLinear: v => ({ fx: [{ do: 'votes', n: v.mul === 1 ? 'X' : { per: 'X', n: v.mul } }, { do: 'votes', n: v.plus }] }),   // Awe: X+1, 2X+1
  GrantVotesAll: v => F('votes', { n: v.n, to: voters(v.voters, true) }),   // The Eldest Are Kholo
  NonCamarillaVotesMinus: v => F('votes', { n: -v, to: { kind: 'vampire', notsects: ['Camarilla'], n: 'all' } }),   // Camarilla Conclave
  OthersHandSmallerIfSame: (v, c) => { delete c.L.price; return { fx: [{ do: 'discard', n: 2 }, { do: 'hand', n: -v, to: { kind: 'seat', side: 'others', n: 'all' }, for: 'unlock', if: [{ text: 'the two cards are the same' }] }] }; },   // Babalawo Alafin
  ReduceBleedToZero: (v, c) => F('bleed', { set: 0 }, actor(c)),   // Visions of Zapathasura
  SectInterceptThisAction: v => F('intercept', { n: v[1], to: { sects: [v[0]] } }),   // Fiendish Tongue
  StealthForNextActions: (v, c) => { const p = c.L.price || {}; delete p.x; if (!Object.keys(p).length) delete c.L.price; return F('stealth', { n: 1, for: 'turn', to: { kind: 'minion', side: 'mine', left: 'performing one of the next X actions' }, opt: true, pay: { x: 'blood' } }); },   // Veil the Legions: X buys this alone, not the acting minion's stealth
  SetStrength: v => F('strength', { set: v }),   // Torn Signpost
  HandSizeUntilDiscard: v => F('hand', { n: v, to: 'me', for: 'discard' }),   // Fotini Katsikaris
  NotPathVotesMinus: v => F('votes', { n: -v[1], to: { kind: 'vampire', none: [{ path: v[0] }] } }),   // Absolute Tyranny
  TargetVotesPerCounter: () => F('votes', { n: { per: 'counter', n: 1 }, to: 'aim' }),   // Powerbase: Madrid
  AllMinionsThisAction: v => ({ fx: [{ do: 'bleed', n: v.bleed, to: { kind: 'minion', n: 'all' }, for: 'action' }, { do: 'strength', n: v.strength, to: { kind: 'minion', n: 'all' }, for: 'action' }].concat(v.no_weapons ? [{ do: 'cannot', of: { kind: 'equipment', words: ['weapon'] }, to: { kind: 'minion', n: 'all' }, for: 'action' }] : []) }),   // Peacemaker
  ActionStealthThisTurn: v => F('stealth', { n: 1, to: { kind: v.vampires_only ? 'vampire' : 'minion', side: 'mine', n: 'all' }, for: 'turn' }),   // Psychic Veil
  BleedPerPick: () => F('bleed', { n: 'X', limited: true }),   // Walk of Caine
  CircleIntercept: v => ({ fx: [{ do: 'blood', n: -1, to: { kind: 'vampire', side: 'mine', left: 'each of the X chosen Blood Brothers' } }, { do: 'intercept', n: 'X' }].concat(v.borrow ? { do: 'play', of: { kind: 'card' }, as: { left: "with all of the chosen Blood Brothers' Disciplines" }, for: 'action' } : []) }),   // Gestalt
  CoagulateFromPicks: v => ({ fx: [{ do: 'move', of: 'blood', n: 1, from: { kind: 'vampire', side: 'mine', left: 'each of the X chosen Blood Brothers' }, to: 'self' }, { do: 'strength', n: 'X', for: 'action' }, { do: 'capacity', n: 'X', for: 'action' }].concat(v.prevent ? { do: 'prevent', n: 'X', opt: true, when: 'prevent', for: 'combat', lim: { n: 1, per: 'combat' } } : []), more: true }),   // Coagulated Entity
  DoubleActingVotes: () => F('votes', { n: { per: 'vote of the acting vampire', n: 1 }, to: 'actor' }),   // Hall of Hades' Court
  MayHandSizeOncePerTurn: v => ({ fx: { do: 'hand', n: v, to: 'me', for: 'turn', opt: true }, lim: { n: 1, per: 'turn' } }),   // Sascha Vykos, The Angel of Caine
  PlayerVotes: v => F('votes', { n: v.n, to: 'me' }),   // Vox Senis
  PoolForVotesRound: v => ({ fx: (v.own === v.per ? [['each', v.per]] : [[{ kind: 'seat', side: 'others', n: 'all' }, v.per], ['me', v.own]]).map(([to, n]) => ({ do: 'votes', n: { per: 'pool they burn', n }, to, opt: true, pay: { pool: 'X' }, ...(to === 'me' ? {} : { by: to }) })) }),   // Business Pressure: each pays his own
  StealthPerPick: () => F('stealth', { n: 'X' }),   // Shell Game
  StrengthThisCombatPerX: (v, c) => F('strength', { n: is(c, 'Death of My Conscience, The') ? { per: 'card you burn this way', n: v } : v === 1 ? 'X' : { per: 'X', n: v } }),   // The Death of My Conscience
  ActingBurnsXForStealthThisTurn: (v, c) => { const to = c.L.aim ? 'aim' : 'actor'; return { fx: [{ do: 'blood', n: { per: 'X', n: -1 }, to }, { do: 'stealth', n: 'X', to, for: 'turn' }] }; },   // Forest of Shadows
  ActingLasting: (v, c) => onto('actor', lasting([inner('Lasting', v[0], c)], { for: LAST(v[1]) })),   // Ignis Fatuus
  ActingVotesThisAction: v => F('votes', { n: v, for: 'action' }),   // Those Who Endure Judge
  ActionBurnPlus: v => F('damage', { n: v, of: 'the damage inflicted or blood burned by that action', from: 'actor', for: 'action' }),   // Gualtiero Ghiberti
  AddVotesPerReadySect: v => F('votes', { n: { per: 'ready ' + v + ' you control', n: 1 } }),   // Aisha az-Zahra
  AttemptingInterceptX: (v, c) => F('intercept', { n: 'X', to: c.L.aim ? 'aim' : 'blocker' }),   // Powerbase: Berlin
  AttemptingVampireIntercept: v => F('intercept', { n: v, to: 'blocker', if: [{ is: { who: 'blocker', a: { kind: 'vampire' } } }] }),   // Smoke and Mirrors
  BleedChangeCardsCost: v => F('cost', { n: v, of: { kind: 'card', notwords: ['master', 'event'], left: 'that reduces the bleed or changes its target' }, pay: { blood: v, life: v }, to: { kind: 'minion' }, for: 'action' }),   // Suspension of Disbelief
  BleedPerEnslavingReady: () => F('bleed', { n: { per: 'ready vampire of the enslaving clan you control', n: 1 }, limited: true }),   // Unleash the Hounds
  BleedPerTargetAshTens: () => F('bleed', { n: { per: "10 cards in the target Methuselah's ash heap", n: 1 }, limited: true }),   // Inevitability of the Void
  ClanBleedThisTurn: v => F('bleed', { n: v[1], to: { kind: 'vampire', clans: [v[0]] }, for: 'turn' }),   // Annabelle Triabell
  CoinFlipBleed: v => F('bleed', { n: v, if: [{ text: 'the coin you flip is heads' }] }),   // Esau
  GainNamedDiscipline: () => ({ pick: { of: 'discipline' }, ...F('level', { n: 1, of: 'picked', if: [{ text: 'another ready vampire you control has it at superior' }] }) }),   // Nickolai, The Survivor
  GainVictimDiscipline: () => F('level', { n: 1, of: 'a Discipline the victim had', opt: true }),   // Cloak of Blood
  HandSizeIfNewRound: v => F('hand', { n: v, to: 'me', for: 'combat', if: [{ text: 'another round of combat starts' }] }),   // Relentless Pursuit
  HandSizePerActiveReadyMinions: () => F('hand', { n: { per: 'ready minion that Methuselah controls', n: 1 }, to: 'me', for: 'turn' }),   // Shahid
  HandSizeThisAction: v => F('hand', { n: v, to: 'me', for: 'action' }),   // High Orun
  HostChosenLevelUntilUnlock: () => ({ pick: { of: 'discipline' }, ...F('level', { n: 1, of: 'picked', for: 'unlock', if: [{ text: 'they do not already have it at superior' }] }) }),   // Vial of Elder Vitae
  HostGainsLevel: (v, c) => F('level', { n: 1, of: v, to: c.host }),   // Aimee Laroux
  HostSuperiorChosenUntilMaster: (v, c) => ({ pick: { of: 'discipline' }, ...F('level', { n: 1, of: 'picked', to: c.host, for: 'master', if: [{ text: 'they have it at inferior' }] }) }),   // Camarilla Vitae Slave
  HuntStealthUntilUnlock: v => F('stealth', { n: v, to: { kind: 'vampire', n: 'all' }, for: 'unlock', if: [{ act: 'hunt' }] }),   // Sunset Strip, Hollywood
  IfAttemptingBlocks: v => F('hand', { n: v.HandSize, to: 'me', for: 'combat', if: [{ text: 'that minion blocks' }] }),   // Destilaria Estrela da Paraíba
  InitialStrikeStrengthThisRound: v => F('strength', { n: v, of: 'the initial strike', for: 'round' }),   // Swoop
  InterceptReactionToll: v => F('cost', { n: v, of: { kind: 'card', words: ['reaction'], left: 'that grants intercept for this action' }, pay: { blood: v, life: v }, to: 'each', for: 'action' }),   // Din of the Damned: "reaction cards (and powers)"
  NamedPaysForStealth: v => ({ fx: [{ do: 'blood', n: -1, to: { kind: 'vampire', named: v } }, { do: 'stealth', n: 1 }] }),   // Enid Blount: her sister burns it
  MayMakeAnarchForCounter: () => F('is', { a: { sects: ['Anarch'] }, to: { kind: 'vampire', left: 'that vampire' }, opt: true, pay: { counter: 1 } }),   // Twilight Camp
  OpposingStrengthMinusThisRound: v => F('strength', { n: -v, to: 'foe', for: 'round' }),   // Song of Serenity
  OpposingWerewolfStrengthMinus: v => F('strength', { n: -v, to: 'foe', for: 'combat', if: [{ is: { who: 'foe', a: { breeds: ['werewolf'] } } }] }),   // Powder of Rigidity
  OwnMinionsBleedThisTurn: v => Object.assign(F('bleed', { n: v, to: { kind: 'minion', side: 'mine', n: 'all' }, for: 'turn' }), { more: true }),   // Dream World: "or until a bleed action is blocked"
  PointsInterceptThisAction: v => F('intercept', { n: { per: 'point you allocate to it, of X+1 in all', n: v }, to: { kind: 'minion', left: 'among whom you allocate the points' }, for: 'action' }),   // Will-o'-the-Wisp
  PoolForInterceptThisAction: () => F('intercept', { n: 1, to: 'aim', opt: true, pay: { pool: 1 }, lim: { n: 1, per: 'action' } }),   // Special Report
  ReduceActionBlood: v => F('cost', { n: -v, of: 'the card the action is performed with', pay: { blood: v }, to: 'actor' }),   // The Line
  ReduceBleedByActingStealth: () => F('bleed', { n: { per: 'stealth the acting minion has', n: -1 }, to: 'actor' }),   // Keep it Simple
  ReduceBleedForPoolX: v => ({ fx: [{ do: 'bleed', n: { per: 'X', n: -v.mul }, to: 'actor' }, { do: 'bleed', n: -v.plus, to: 'actor' }] }),   // Aversion
  ReduceBleedPerActingHandCard: v => F('bleed', { n: { per: words(v) + ' card in their hand', n: -1 }, to: 'actor' }),   // Glare of Lies
  RevealCryptTopForCopy: v => ({ fx: [{ do: 'show', of: 'crypt', n: 1, from: 'me', to: 'each' }, { do: 'stealth', n: v.stealth, if: [{ text: 'that card is a copy of this vampire' }] }, { do: 'strength', n: v.strength, for: 'action', if: [{ text: 'that card is not a copy of this vampire' }] }] }),   // Bolesław Gutowski
  StealthIfTargetBurnsBlood: v => ({ fx: [{ do: 'blood', n: -v.blood, to: 'aim' }, { do: 'stealth', n: v.stealth, early: true, if: [{ text: 'the chosen vampire burns ' + v.blood + ' blood' }] }] }),   // Stealth Ritus
  StealthOnNextAction: v => F('stealth', { n: v, for: 'turn', if: [{ text: 'during their next action this turn' }] }),   // Tangle Atropos' Hand
  StrengthGrowingThisCombat: v => ({ fx: [{ do: 'strength', n: v }, { do: 'strength', n: v, when: 'beforeRange', for: 'combat', if: [{ round: 'later' }] }] }),   // Fire in the Blood: one more each round
  StrengthThisRoundVotes: () => F('strength', { n: { per: 'vote that vampire has', n: 1 }, to: 'aim', for: 'strike' }),   // Island of Yiaros
  TargetBecomesActingClan: { holds: { fx: [{ do: 'is', a: { left: 'of the same clan as the acting vampire' }, to: 'bearer' }] } },   // Revelation of the Sire
  TargetBecomesBlackHand: () => F('is', { a: { words: ['Black Hand'] }, to: 'aim' }),   // Gerald FitzGerald
  TargetBecomesClan: v => F('is', { a: { clans: [v] }, to: 'aim' }),   // Muricia
  TargetBecomesSterile: () => F('is', { a: { words: ['sterile'] }, to: 'aim' }),   // Muricia
  TargetGainsLevel: v => F('level', { n: 1, of: v, to: 'aim' }),   // Muricia
  TargetClanAndSect: v => ({ holds: { fx: [{ do: 'is', a: { clans: [v.clan], sects: [v.sect] }, to: 'bearer' }] } }),   // Feral Spirit
  TargetClanOverride: v => ({ holds: { fx: [{ do: 'is', a: { clans: [v] }, to: 'bearer' }] } }),   // Unacceptable Appearance
  TargetNoLongerRedList: () => F('is', { a: { notwords: ['Red List'] }, to: 'aim' }),   // Priority Shift
  TransfersThisTurn: v => F('transfers', { n: v, to: 'me', for: 'turn' }),   // Julia Sowinski
  UnlockDieRoll: (v, c) => ({ fx: v.flatMap(([a, b, L]) => L.map(x => { const w = Object.keys(x)[0]; return { do: w.toLowerCase(), n: x[w], to: c.host, for: 'unlock', if: [{ text: 'you roll a ' + a + ' or ' + b + ' on a 6-sided die' }] }; })) }),   // J. Oswald "Ozzy" Hyde-White

  // ---- blood, life, pool, counters ----
  BloodPerHostage: () => F('blood', { n: { per: 'vampire with any hostage counters', n: 1 }, to: 'aim' }),   // Carver's Meat Packing and Storage
  BloodToPickedUncontrolled: v => ({ aim2: { kind: 'vampire', side: 'mine', where: 'uncontrolled', younger: true, words: ['infernal'] }, fx: { do: 'blood', n: v, to: 'aim2' } }),   // Tend the Flock
  BloodToTargetX: () => F('blood', { n: 'X', to: 'aim' }),   // Jake Washington
  BurnIfNoBlock: v => F('blood', { n: -v, when: 'resolve', if: [{ text: 'they do not block this action' }] }),   // Forced Awakening
  MoveBloodXToUncontrolledTarget: (v, c) => { const taker = c.L.aim; c.L.aim = { kind: 'vampire', side: 'mine', ready: true }; delete c.L.req; return { aim2: taker, ...F('move', { of: 'blood', n: 'X', from: 'aim', to: 'aim2' }) }; },   // Grooming the Protégé: the giver is chosen first, and the other one is younger than he is
  OwnReadyVampiresBloodToPool: () => F('move', { of: 'blood', n: 1, from: { kind: 'vampire', side: 'mine', ready: true, n: 'all' }, to: 'me' }),   // Tribute to the Master
  GainPoolIfReadyClan: v => F('pool', { n: v.n, to: 'me', if: [{ count: { of: { kind: 'vampire', side: 'mine', ready: true, clans: [v.clan] }, min: 1 } }] }),   // The Eternals of Sirius
  GiveBoonPool: () => ({ ...F('move', { of: 'pool', n: { from: 1, upTo: 'any' }, from: 'me', to: 'aim' }), then: { when: 'any', if: [{ text: 'you have gained 1 victory point from this card' }], fx: [{ do: 'burn', to: 'card' }] } }),   // Life Boon
  StealPoolFromBoonTarget: () => F('move', { of: 'pool', n: 1, from: 'chosen', to: 'me' }),   // Life Boon
  PoisonPill: () => F('pool', { n: { per: 'pool the referendum makes you lose', n: -1 }, to: SEAT.actor, when: 'counted', if: [{ passed: true }] }),   // Poison Pill
  OpposingControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.foe }),   // Hell-for-Leather
  BurnPoolOrNoTransfers: v => ({ or: [{ fx: [{ do: 'pool', n: -v, to: 'whose', by: 'whose' }] }, { fx: [{ do: 'transfers', set: 0, to: 'whose', by: 'whose', when: 'influence', if: [{ text: 'during their next influence phase' }] }] }] }),   // Leandro
  BurnPoolUnlessBurnVampire: v => ({ or: [{ fx: [{ do: 'pool', n: -v.pool, to: 'whose' }] }, { fx: [{ do: 'burn', to: { kind: 'vampire', min: v.cap, side: 'whose' } }, { do: 'burn', to: 'card' }] }] }),   // Antediluvian Awakening
  LockOrBurnPool: v => ({ or: [{ fx: [{ do: 'lock', to: 'card' }] }, { fx: [{ do: 'pool', n: -v, to: 'me' }] }] }),   // Bleeding the Vine
  PreyPaysOrBurnsLocations: v => ({ fx: [{ do: 'burn', to: { kind: 'location', side: 'prey', n: { upTo: 'any' } }, by: 'prey', opt: true }, { do: 'pool', n: { per: 'location they keep', n: -v }, to: 'prey' }] }),   // Arika
  CountersFromOwnBleed: v => F('counter', { n: { per: 'pool lost to the bleed', n: 1 }, to: 'card', if: [{ is: { who: 'actor', a: { clans: [v] } } }] }),   // Alamut
  PactCountersOnActing: v => { const at = { to: 'actor', if: [{ text: 'the number of pact counters equals or exceeds their capacity or cost' }] }; return { fx: [{ do: 'counter', n: v, of: 'pact', to: 'actor' }, { do: 'counter', set: 0, of: 'pact', ...at }, { do: 'is', a: { words: ['infernal'] }, ...at }] }; },   // Diabolic Lure
  TrapPresses: { goes: { to: 'play' }, fx: { do: 'counter', n: 3, to: 'card' }, then: later({}) },   // Trap: "each time a card is played this combat, reset the number of counters on this card to 3"
  HostageOnTorpor: v => { const it = { kind: 'vampire', left: 'with any hostage counters' }; return { fx: { do: 'counter', n: 1, of: 'hostage', to: { kind: 'vampire', max: v, torpor: true, left: 'the vampire that went to torpor' } }, holds: [{ fx: [{ do: 'cannot', of: 'rescue', to: it }] }, { fx: [{ do: 'cannot', of: 'target', from: { left: 'diablerie' }, to: it }] }], then: { when: 'leave', if: [{ text: 'this card leaves play' }], fx: [{ do: 'counter', set: 0, of: 'hostage', to: 'each' }] } }; },   // Carver's Meat Packing and Storage: what the counters do is printed there too
  BurnTargetHostages: () => F('counter', { set: 0, of: 'hostage', to: 'aim' }),   // Carver's Meat Packing and Storage
  BloodToChosen: (v, c) => F('blood', { n: v }, (c.L.who || {}).is === 'chosen' ? {} : { to: 'chosen' }),   // The Rack
  BloodToEachUncontrolledOfSect: v => F('blood', { n: v[1], to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', sects: [v[0]], n: 'all' } }),   // Magnetic Authority
  GainBloodLostByOpponent: () => F('blood', { n: { lost: 'foe' } }),   // Taste of Vitae
  GainBloodPerMargin: (v, c) => { const up = (raw(c).terms || {}).UpToMargin, all = 'vote by which the referendum passed'; return up ? { fx: [{ do: 'blood', n: { per: all + ', less the blood that goes to your pool', n: 1 } }, { do: 'move', of: 'blood', n: { upTo: up }, to: 'me' }], more: true } : F('blood', { n: { per: all, n: 1 } }); },   // Voter Captivation: "of those blood … instead of this vampire"
  DistributeMargin: v => ({ fx: [{ do: 'blood', n: { upTo: 1 }, to: { kind: 'vampire', clans: [v.clan], side: 'mine', ready: true, n: 'all' } }, { do: 'pool', n: { upTo: v.pool }, to: 'me' }, { do: 'pool', n: { upTo: v.titled_pool - v.pool }, to: 'me', if: [{ is: { who: 'self', a: { titled: true } } }] }], more: true }),   // Amici Noctis: in all, 1 for each vote by which it passed
  EatAshAllyToTarget: (v, c) => { const { where, ...to } = c.L.aim || {}; c.L.aim = { kind: 'ally', where: 'ash' }; delete c.L._more; return { fx: [{ do: 'put', from: 'ash', to: 'game', of: 'aim' }, { do: 'life', n: v, to }] }; },   // Putrescent Sustenance: the ally in the ash heap is the aim, as in the other half of the "or"
  HuntingGroundLife: v => F('life', { n: v, to: 'aim', max: 'start' }),   // Burial Site Hunting Ground
  CounterToTarget: v => ({ fx: { do: 'move', of: 'nightmare counter', n: 1, from: 'card', to: 'aim' }, then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'blood', n: { per: 'nightmare counter on them', n: -1 }, to: { kind: 'vampire', clans: [v], n: 'all' } }, { do: 'burn', to: 'card' }], _more: true } }),   // Week of Nightmares: "or is burned"
  CountersPerDamage: { then: [{ when: 'strike', if: [{ landed: true }], fx: [{ do: 'counter', n: { per: 'damage inflicted, prevented or not', n: -1 }, to: 'card' }] }, { when: 'strike', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }] }] },   // Weighted Walking Stick, as part A writes it
  CountersToHostBlood: (v, c) => F('move', { of: 'blood', n: v, from: 'card', to: c.host }),   // Retain the Quick Blood
  CountersToVanquisher: v => F('move', { of: 'counter', n: v.up_to ? { upTo: v.up_to } : 'all', from: 'card', to: v.up_to ? SEAT.foe : { kind: 'seat', left: "the opposing minion's or the diablerist's controller" } }),   // Bounty
  CountersToUncontrolledTarget: () => F('move', { of: 'counter', n: 'all', from: 'card', to: 'aim' }),   // Wasserschloss Anif, Austria
  BleedOutcomeCounters: (v, c) => ({ if: [{ success: 'bleed' }], fx: { do: 'counter', n: 1, to: 'card' }, then: { when: c.L.when, if: (c.L.if || []).concat({ success: false }), fx: [{ do: 'counter', n: -1, to: 'card' }] } }),   // Forward Momentum: "otherwise"
  CorruptMinionOfTarget: () => F('counter', { n: 1, of: 'corruption', to: { kind: 'minion', side: 'target' } }),   // The Platinum Protocol
  BurnCorruptionFromTarget: () => F('counter', { n: -1, of: 'corruption', to: 'aim' }),   // Aniel
  BurnAtInfluencePerPreyReady: { then: { when: 'influence', whose: 'mine', fx: [{ do: 'burn', to: 'card' }, { do: 'pool', n: { per: 'ready minion controlled by your prey', n: -1 }, to: 'me' }] } },   // Frontal Assault
  ControllerGainsPoolIfPrey: v => F('pool', { n: v, to: 'me' }),   // Frontal Assault: whose minion it was is a condition of the line
  OpposingBurnsPoolIfOneReadyAfterCombat: v => F('pool', { n: -v, to: SEAT.aim, when: 'combatEnd', if: [{ text: 'only one combatant is ready' }] }),   // Abuse of Power
  PoolOrAshCardsPerCounter: () => ({ times: { per: 'counter' }, or: [{ fx: [{ do: 'pool', n: -1, to: 'whose' }] }, { fx: [{ do: 'put', n: 1, of: { kind: 'library', side: 'whose', where: 'ash' }, random: true, from: 'ash', to: 'game' }] }] }),   // The Gate of Acheron
  PoolOrBloodPerCounter: () => ({ times: { per: 'counter' }, or: [{ fx: [{ do: 'pool', n: -1, to: 'whose' }] }, { fx: [{ do: 'blood', n: -1, to: { kind: 'vampire', side: 'whose' } }] }] }),   // Smiling Jack, The Anarch
  PoolOrRandomCardsPerCounter: () => ({ times: 'X', xIs: 'the number of counters on this card', or: [{ fx: [{ do: 'pool', n: -1, to: 'whose' }] }, { fx: [{ do: 'discard', n: 1, random: true, to: 'whose' }] }] }),   // Constant Revolution: "and/or"
  PoolWhenHostLeaves: v => ({ use: { who: { is: 'you' }, when: 'leave', if: [{ text: 'the attached minion is about to leave the ready region' }], price: { burn: true }, fx: [{ do: 'pool', n: v, to: 'me' }] } }),   // Priority Contract
  PreyBurnsPoolPerTorpor: () => ({ fx: { do: 'pool', n: { per: 'vampire in torpor they control', n: -1 }, to: 'prey' }, then: { when: 'any', if: [{ count: { of: { kind: 'vampire', side: 'prey', torpor: true }, max: 0 } }], fx: [{ do: 'burn', to: 'card' }] } }),   // Augury of Doom: no moment is printed for the burning
  UnlockBurnPoolUnlessReady: (v, c) => ({ if: [{ count: { of: { kind: 'vampire', side: 'whose', ready: true, sects: [v.sect] }, max: 0 } }], fx: { do: 'pool', n: -v.pool, to: phase(c) } }),   // Anarch Revolt
  BurnTargetConviction: v => F('counter', { n: -v, of: 'conviction', to: 'aim' }),   // The Rose Foundation
  OathCounterOnTarget: () => F('counter', { n: 1, of: 'oath', to: 'aim' }),   // The Oath
  GainHalfBurnedPreyVampireCapacity: () => F('blood', { n: { per: '2 capacity of the burned vampire, rounded down', n: 1 } }),   // Soul Stealing
  TargetGainsActorGain: () => F('blood', { n: { per: 'blood this vampire just gained', n: 1 }, to: 'aim' }),   // Slake the Thirst
  ActorBloodToTarget: v => F('move', { of: 'blood', n: v, from: 'self', to: 'aim' }),   // Mustafa, The Heir
  ActorBloodToTargetX: () => F('move', { of: 'blood', n: 'X', from: 'self', to: 'aim' }),   // Unburdening the Bestial Soul: X is 1 or more
  AttemptingBurnsBlood: v => F('blood', { n: -v, to: 'blocker' }),   // The Kiss of Ra
  CallerBurnsPoolIfPasses: v => F('pool', { n: -v, to: SEAT.actor, when: 'counted', if: [{ passed: true }] }),   // Treachery
  CorruptBlockerMayStealAtCapacity: () => ({ fx: [{ do: 'counter', n: 1, of: 'corruption', to: 'blocker' }, { do: 'control', of: 'blocker', to: 'me', opt: true, pay: { counter: 'all' }, if: [{ text: 'your corruption counters on them equal or exceed their capacity or cost' }] }] }),   // Venenation: combat does not occur then
  CorruptOpposing: v => ({ fx: [{ do: 'counter', n: 1, of: 'corruption', to: 'foe' }].concat(v.more_if ? [{ do: 'counter', n: 1, of: 'corruption', to: 'foe', if: [{ text: 'they inflicted 3 or more damage or 2 or more aggravated damage this round' }] }] : []) }),   // Revelation of Wrath
  DrainToCardEachRound: { goes: { to: 'play' }, fx: [{ do: 'move', of: 'blood', n: 1, life: true, from: 'foe', to: 'card', when: 'strike', for: 'combat' }, { do: 'move', of: 'blood', n: { per: '2 blood on this card, rounded up', n: 1 }, from: 'card', to: 'self', when: 'after' }, { do: 'burn', to: 'card', when: 'after' }] },   // Darkness Within
  GainPoolTargetCardCost: () => F('pool', { n: { per: 'cost of that location', n: 1 }, to: 'me' }),   // Dominique
  OpposingRegainsLostAfterCombat: () => F('blood', { n: { lost: 'foe' }, life: true, to: 'foe', when: 'after', if: [{ is: { who: 'foe', a: { ready: true } } }] }),   // Imposing Phantasm
  PicksBurnBlood: () => F('blood', { n: -1, to: { kind: 'vampire', side: 'mine', left: 'each of the X chosen Blood Brothers' } }),   // Walk of Caine
  PoolIfStrikerBurned: v => F('pool', { n: v, to: 'me', if: [{ text: 'this striking vampire is burned during the resolution of this strike' }] }),   // Eye of Unforgiving Heaven
  PreyReadyTitledBurnBlood: v => F('blood', { n: -v.n, to: { kind: 'vampire', side: 'prey', ready: true, titles: [String(v.title).toLowerCase()], n: 'all' } }),   // Sela
  ReadyOfClanBurnBlood: v => F('blood', { n: -v.n, to: { kind: 'vampire', ready: true, clans: [v.clan], n: 'all' } }),   // Damaskenos, Herald of Leandro
  ReadyOfTargetClanBurnBlood: v => F('blood', { n: -v, to: { kind: 'vampire', ready: true, n: 'all', left: 'of the same clan as the chosen vampire' } }),   // Dismemberment of Osiris
  ReadyVampiresGainBurnedBlood: () => F('blood', { n: { per: 'blood on the burned vampire', n: 1 }, to: { kind: 'vampire', side: 'mine', ready: true, n: 'all' } }),   // Ritual of the Bitter Rose
  ReadyVampiresOfTargetSeatBurnBlood: v => F('blood', { n: -v, to: { kind: 'vampire', side: 'prey', ready: true, n: 'all' } }),   // Summon the Abyss
  VandalCounterOnTargetCard: () => Object.assign(F('counter', { n: 1, of: 'vandal', to: 'aim' }), { then: { when: 'any', if: [{ text: 'a location has a number of vandal counters equal to its cost (or 1 if it has no cost)' }], fx: [{ do: 'burn', to: { kind: 'location', left: 'that location' } }] } }),   // Dominique
  UncontrolledToCryptBottom: (v, c) => { const it = pick(c, { kind: 'minion', side: 'prey', where: 'uncontrolled', left: 'the one that is moved' }, 'uncontrolled'); return { fx: [{ do: 'put', ...(it === 'aim' ? {} : { n: 1 }), of: it, from: 'uncontrolled', to: 'crypt', place: 'bottom' }].concat(v.to_actor ? [{ do: 'move', of: 'blood', n: v.to_actor, from: it, to: 'self' }] : [], { do: 'move', of: 'blood', n: 'all', from: it, to: 'prey' }) }; },   // Memory's Fading Glimpse
  ActingBloodToActorIfReferendumFails: v => F('move', { of: 'blood', n: { upTo: v.up_to }, from: 'actor', to: 'self', when: 'counted', if: [{ passed: false }, { is: { who: 'actor', a: { kind: 'vampire', sects: [v.sect] } } }] }),   // Loyalist
  ActingBloodToNew: v => F('move', { of: 'blood', n: v, from: 'self', to: 'card' }),   // Brother in Arms
  ActingGainsConviction: (v, c) => places(['hand', 'ash'], { do: 'counter', n: 1, of: 'conviction', to: c.host, opt: true, when: 'after', if: [{ success: true }] }),   // Respire
  ActiveBurnsPoolFixedX: () => F('pool', { n: { per: 'counter', n: -1 }, to: 'whose' }),   // Leadership Vacuum
  ActiveClanBurnsBloodElseLocked: v => { const to = { kind: 'vampire', clans: [v.clan], n: 'all', side: 'whose' }; return { fx: [{ do: 'blood', n: -v.n, to }, { do: 'lock', to: { ...to, maxBlood: v.n - 1 } }] }; },   // Cultivated Blood Shortage: locked instead, if they cannot burn it
  ActorGainsBloodIfAtLeast: v => F('blood', { n: v.n, if: [{ is: { who: 'self', a: { kind: 'vampire', minBlood: v.min } } }] }),   // Entrenching
  AddCounterBelow: (v, c) => F('counter', { n: 1, ...(unit(c) === 'blood' ? { of: 'blood' } : {}), to: 'card', if: [{ counters: { max: v - 1 } }] }),   // Jungle Hunting Ground
  AddCounterForEnteringClan: v => F('counter', { n: 1, to: 'card', if: [{ text: 'the one who enters play is a ' + v.join(' or ') }] }),   // Alvusia
  AddCounterIfHeldVampire: v => F('blood', { n: v, to: { kind: 'vampire', left: 'the vampire on this card' } }),   // Père Lachaise, France
  AddCountersPerX: (v, c) => F('counter', { n: { per: 'X', n: v }, ...(unit(c) === 'blood' ? { of: 'blood' } : {}), to: 'card' }),   // Powerbase: Washington, D.C.: the pool itself and as much blood
  AnarchControllerMayBloodToUncontrolled: v => ({ _who: { is: 'seat', left: 'who controls that Anarch' }, fx: { do: 'blood', n: v, opt: true, to: { kind: 'vampire', where: 'uncontrolled', left: 'in their own uncontrolled region' } } }),   // Flames of Insurrection
  AnarchMayHealHost: { _who: { is: 'minion', kind: 'vampire', sects: ['Anarch'], ready: true }, if: [{ text: 'this ally has only 1 life' }], fx: { do: 'life', n: 1, to: 'card', opt: true, pay: { blood: 1 } } },   // Grey Thorne: "any ready anarch may burn a blood"
  AnarchsBloodOrCamarillaAlliesBurn: () => { const to = { kind: 'vampire', sects: ['Anarch'], n: 'all' }; return { fx: { do: 'life', n: -1, to: { kind: 'ally', n: 'all' } }, then: { when: 'unlock', whose: 'mine', or: [{ fx: [{ do: 'blood', n: -1, to }] }, { fx: [{ do: 'is', a: { sects: ['Camarilla'] }, to }] }], _more: true } }; },   // Waiting Game; more: each anarch by itself
  BankBloodAmongUncontrolled: v => F('blood', { n: v.n, to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', clans: [v.clan], left: 'shared out as you like' } }),   // Great Symposium
  BankBloodToNew: v => F('blood', { n: v, to: 'card' }),   // Hatchling
  BearerBloodIfBledPrey: v => F('blood', { n: v, to: 'bearer', if: [{ is: { who: 'target', a: { kind: 'seat', side: 'prey' } } }] }),   // Capitalist
  BleedBurnsNoPool: () => ({ ...F('cannot', { of: 'burn pool by this bleed', to: 'me', for: 'action' }), more: true }),   // Strix: it is successful still
  BleedToRemembered: () => ({ fx: [{ do: 'cannot', of: 'burn pool by this bleed', to: 'me', for: 'action' }, { do: 'pool', n: { per: 'pool you would have burned', n: -1 }, to: 'chosen' }], more: true }),   // Major Boon
  BloodByPoolParity: v => ({ fx: [{ do: 'blood', n: v.even, to: 'card', if: [{ text: 'your pool total is even' }] }, { do: 'blood', n: -v.odd, to: 'card', if: [{ text: 'your pool total is odd' }] }] }),   // Jeremy Talbot
  BloodMovesFromActing: () => ({ fx: [{ do: 'move', of: 'blood', n: { upTo: 'any' }, life: true, from: 'self', to: { kind: 'vampire', side: 'mine', ready: true } }, { do: 'move', of: { kind: 'equipment' }, n: { upTo: 'any' }, from: 'self', to: { kind: 'vampire', side: 'mine', ready: true } }] }),   // Rave
  BloodMovesFromTarget: () => F('move', { of: 'blood', n: { upTo: 'any' }, from: 'aim', to: { kind: 'vampire', side: 'mine', ready: true, other: true } }),   // Sermon of Caine
  BloodToTargets: v => F('blood', { n: v, to: 'aim' }),   // Esbat
  BloodToUncontrolledCircle: () => F('blood', { n: 1, to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', clans: ['Blood Brother'], n: 'all', same: 'circle' } }),   // Unwholesome Bond
  BurnActingAfterZeroBleed: v => F('blood', { n: -v, life: true, to: 'actor', when: 'after', if: [{ success: true }, { bleed: { max: 0 } }] }),   // Ecstasy: "if the bleed resolved for 0 (or less)"
  BurnActorConvictions: () => F('counter', { set: 0, of: 'conviction' }),   // Leech
  BurnActorSeduction: () => F('counter', { n: -1, of: 'seduction' }),   // Makarios, The Seducer
  BurnAfterCombat: v => F('blood', { n: -v, life: true, to: 'foe', when: 'after' }),   // Oubliette
  BurnAllPox: () => F('counter', { set: 0, of: 'pox', to: { kind: 'minion', n: 'all' } }),   // Smallpox Griet
  BurnFromTargetSeatSlot: v => F('blood', { n: -v, to: { kind: 'minion', side: 'prey', where: 'uncontrolled' } }),   // Cairo Int'l Airport
  BurnHalfPreySlot: (v, c) => F('blood', { n: { per: '2 blood on it, rounded down', n: -1 }, to: pick(c, { kind: 'minion', side: 'prey', where: 'uncontrolled' }, 'uncontrolled') }),   // The World's a Canvas
  BurnOwnCorruptionFromTarget: v => F('counter', { n: -v, of: 'corruption', to: 'aim' }),   // Revelation of Desire: one of yours
  BurnPoolAtEndIfNotReady: v => F('pool', { n: -v, to: 'me', when: 'after', if: [{ is: { who: 'self', a: { ready: false } } }] }),   // Rumble
  BurnPoolPerCounter: (v, c) => F('pool', { n: { per: 'counter', n: -1 }, to: phase(c) }),   // Sabbat Threat
  BurnPoolPerGehennaOrSelf: () => ({ or: [{ fx: [{ do: 'pool', n: { per: 'Gehenna card in play, at least one', n: -1 }, to: 'me' }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),   // Watchtower: The Wolves Feed
  BurnPoolPerHuntingGround: (v, c) => F('pool', { n: { per: 'hunting ground they control', n: -1 }, to: phase(c) }),   // Arcanum Chapterhouse, Alexandria
  BurnPoolTowardBurnSelf: (v, c) => ({ fx: { do: 'pool', n: -v.n, to: phase(c) }, more: true, then: { when: 'any', if: [{ text: 'its controller has skipped 3 turns or burned a total of ' + v.total + ' pool by this effect' }], fx: [{ do: 'burn', to: 'card' }] } }),   // First Tradition: The Masquerade: a turn may be skipped instead
  BurnedCardHostLosesBloodOrLife: v => F('blood', { n: -v, life: true, to: 'bearer' }),   // Blood Clots
  BurnedChosenBurnsBlood: v => ({ then: { when: 'leave', if: [{ text: 'this equipment is burned' }], fx: [{ do: 'blood', n: -v, life: true, to: 'chosen' }] } }),   // Canopic Jar
  ByBurnsBloodOrThisBurns: v => ({ or: [{ fx: [{ do: 'blood', n: -v, to: 'player' }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),   // Unburdening the Bestial Soul
  CallerBurnsBloodIfReferendumFails: v => F('blood', { n: -v, when: 'counted', if: [{ passed: false }] }),   // The Final Nights
  CallerBurnsPoolIfFails: v => { const q = { to: SEAT.actor, when: 'counted', if: [{ passed: false }] }; return { fx: [{ do: 'pool', n: -v.base, ...q }, { do: 'pool', n: { per: 'vote of difference', n: -v.per_vote }, ...q }] }; },   // Elder Kindred Network
  ChosenBurnsBlood: v => F('blood', { n: -v, to: 'chosen' }),   // Baleful Doll
  ControllerChoosesVampireGainsBlood: v => F('blood', { n: v, to: { kind: 'vampire', side: 'mine', ready: true } }),   // Club Zombie
  CorruptTarget: () => F('counter', { n: 1, of: 'corruption', to: 'aim' }),   // Velvet Tongue
  CorruptActingMayStealAtCapacity: () => ({ fx: [{ do: 'counter', n: 1, of: 'corruption', to: 'actor' }, { do: 'control', of: 'actor', to: 'me', opt: true, pay: { counter: 'all' }, if: [{ text: 'your corruption counters on them equal or exceed their capacity or cost' }] }] }),   // Revelation of Despair
  CorruptMinionOfTargetIfSuccessful: () => F('counter', { n: 1, of: 'corruption', to: { kind: 'minion', side: 'target' }, when: 'after', if: [{ success: true }] }),   // Weigh the Heart
  CounterAtRoundEndIfHit: () => F('counter', { n: 1, to: 'card', when: 'roundEnd', if: [{ landed: true }], lim: { n: 1, per: 'round' } }),   // The Crimson Sentinel
  CountersCap: v => ({ holds: { fx: [{ do: 'counter', max: v, to: 'card' }] } }),   // Inveraray, Scotland
  CountersFromTargetCapacity: (v, c) => F('counter', { n: { per: 'capacity of the chosen vampire', n: 1 }, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : {}),   // Powerbase: Barranquilla
  CountersToChosenAsBlood: () => F('move', { of: 'blood', n: 'all', from: 'card', to: 'chosen' }),   // Vitae Block
  CountersWhenAwarded: v => ({ then: { when: 'any', if: [{ text: 'this card is placed on a vampire' }], fx: [{ do: 'counter', n: v, to: 'card' }] } }),   // Trophy: Wealth
  CountersXToActorBlood: () => F('blood', { n: 'X' }),   // The Ghouls of Plaza Morería: the counters are its price
  CountersXToUncontrolledTarget: () => F('blood', { n: 'X', to: 'aim' }),   // Heartblood of the Clan: "move any amount of blood from this card to …", and the counters are its price
  DiseaseTarget: () => { const ill = 'with a disease counter'; return { fx: [{ do: 'counter', n: 1, of: 'disease', max: 1, to: 'aim' }], holds: { fx: [{ do: 'hunt', set: 0, to: { kind: 'vampire', n: 'all', left: ill } }] },
    then: [{ when: 'beforeStrikes', if: [{ range: 'close' }, { text: 'a vampire with a disease counter is in combat with another vampire' }], fx: [{ do: 'counter', n: 1, of: 'disease', max: 1, to: { kind: 'vampire', fight: true, left: 'the other one' } }] }, { when: 'unlock', whose: 'any', if: [{ text: 'a vampire with a disease counter unlocks' }], or: [{ fx: [{ do: 'blood', n: -1, to: { kind: 'vampire', left: ill } }] }, { fx: [{ do: 'counter', n: -1, of: 'disease', to: { kind: 'vampire', left: ill + ' and no blood' } }] }] }] }; },   // Vampiric Disease: the definition has these in the engine
  EachMethuselahBurnsPool: v => F('pool', { n: -v, to: 'each' }),   // Sylvester Simms
  EatAshPick: () => ({ fx: [{ do: 'put', of: 'aim', from: 'ash', to: 'game' }, { do: 'blood', n: { per: 'capacity of that vampire, or starting life of that ally or retainer', n: 1 } }] }),   // Ghost-Eater
  EnterWithCountersPerMethuselah: (v, c) => F('counter', { n: { per: 'Methuselah in the game', n: 1 }, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : {}),   // Slave Auction
  GainEdgeOrBurnItForPool: v => ({ fx: [{ do: 'control', of: 'edge', to: 'me', if: [{ text: 'you do not have the Edge' }] }, { do: 'pool', n: v, to: 'me', opt: true, pay: { edge: true }, if: [{ edge: 'me' }] }] }),   // Off Kilter
  GainPerUnlockedCircleMember: { fx: [{ do: 'blood', n: { per: 'ready, unlocked Blood Brother of the same circle', n: 1 } }, { do: 'blood', n: 1 }] },   // Unwholesome Bond: X + 1
  GainPoolByOwnPool: v => ({ fx: [{ do: 'pool', n: v.then, to: 'me', if: [{ pool: { of: 'me', max: v.at_most } }] }, { do: 'pool', n: v.otherwise, to: 'me', if: [{ pool: { of: 'me', min: v.at_most + 1 } }] }] }),   // King's Rising
  GainPoolIfTargetScarcePaid: v => F('pool', { n: v.n, to: 'me', if: [{ text: 'you burned ' + v.min + ' or more pool for the scarce penalty for this vampire' }] }),   // The Path of Tears
  GehennaPlayerBurnsPool: v => F('pool', { n: -v, to: 'caster' }),   // Cyscek
  GiveBloodToOthers: () => F('move', { of: 'blood', n: 1, from: 'aim', to: { kind: 'vampire', side: 'others' } }),   // Blood Trade
  GiveBloodToOwnAnarch: () => F('move', { of: 'blood', n: 1, from: 'aim', to: { kind: 'vampire', sects: ['Anarch'], ready: true, left: 'another one' } }),   // The Status Perfectus: "another ready anarch", whoever controls them
  GivePoolToAgainst: v => F('move', { of: 'pool', n: v, from: 'me', to: 'chosen' }),   // Extremis Boon
  GivePoolToTargetController: v => F('move', { of: 'pool', n: v, from: 'me', to: SEAT.aim }),   // Intisar
  GraftOnTarget: () => F('counter', { n: 1, of: 'graft', to: 'aim' }),   // Dr. Morrow, The Skindoctor
  GuessChosenForPool: v => F('burn', { to: 'card', opt: true, pay: { pool: v }, if: [{ text: 'that Methuselah pays it and guesses the name of the vampire' }] }),   // Betrayer
  HostBloodToBy: (v, c) => F('move', { of: 'blood', n: v, from: c.host, to: 'player' }),   // Slaughtering the Herd
  HostBloodToCapacity: (v, c) => F('blood', { n: { per: 'blood it lacks to its capacity', n: 1 }, to: c.host }),   // Concert Tour
  HostBurnsBloodOrBurnedThenMoves: (v, c) => { const it = { kind: 'vampire', titles: ['justicar', 'inner circle'] }; return { or: [{ fx: [{ do: 'blood', n: -v, to: c.host }, { do: 'put', of: 'card', to: { ...it, left: 'another one' } }, { do: 'burn', to: 'card', if: [{ text: 'there are no others' }] }] }, { fx: [{ do: 'burn', to: c.host }] }] }; },   // Fear of Mekhet
  HostBurnsBloodOrLifeElseTorpor: (v, c) => ({ or: [{ fx: [{ do: 'blood', n: -v, life: true, to: c.host }] }, { fx: [{ do: 'torpor', to: c.host }] }] }),   // Consignment to Duat
  HostBurnsBloodOrThisBurns: (v, c) => ({ or: [{ fx: [{ do: 'blood', n: -v, to: c.host }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),   // Robert Carter
  HostBurnsConviction: (v, c) => F('counter', { n: -v, of: 'conviction', to: c.host }),   // Earl "Shaka74" Deams
  HostControllerBurnsPool: (v, c) => F('pool', { n: -v, to: c.host === 'bearer' ? 'bearerSeat' : 'me' }),   // Condemnation: Doomed
  HostHuntingGroundBlood: (v, c) => Object.assign(F('blood', { n: v, to: c.host }), { lim: { n: 1, per: 'turn', by: 'minion', of: 'word' } }),   // Trophy: Hunting Ground
  HostOutBloodToOlderUncontrolled: { then: { when: 'influence', whose: 'mine', fx: [{ do: 'move', of: 'blood', n: 'all', from: 'bearer', to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', left: 'older than this vampire' } }, { do: 'put', of: 'bearer', to: 'game' }] } },   // Social Ladder
  HunterBloodToCounters: v => ({ fx: [{ do: 'move', of: 'blood', n: v.n, from: 'actor', to: 'card' }], then: { when: 'any', if: [{ counters: { min: v.burn_at } }], fx: [{ do: 'burn', to: 'card' }] } }),   // Hunger Moon
  HuntingGroundTwoOldest: () => Object.assign(F('blood', { n: 1, to: { kind: 'vampire', side: 'mine', ready: true, n: 2, left: 'the two oldest' } }), { lim: { n: 1, per: 'turn', by: 'minion', of: 'word' } }),   // Gurchon Hall
  IfActingUnlockAndFill: () => { const me = { if: [{ is: { who: 'self', a: { acting: true } } }] }; return { fx: [{ do: 'unlock', ...me }, { do: 'blood', n: { per: 'blood it lacks to its capacity', n: 1 }, ...me }] }; },   // Edge of the World
  KaymakliNightmares: { fx: [{ do: 'move', of: 'blood', n: 'all', from: { kind: 'vampire', where: 'uncontrolled', n: 'all' }, to: 'each' }, { do: 'burn', to: { kind: 'card', on: { where: 'uncontrolled' }, n: 'all' } }, { do: 'put', of: { kind: 'vampire', where: 'uncontrolled', n: 'all' }, from: 'uncontrolled', to: 'crypt', place: 'shuffled' }, { do: 'draw', n: { per: 'card they shuffled into it', n: 1 }, from: 'crypt', to: 'each' }] },   // Kaymakli Nightmares
  LinkCounterToTargetSeat: () => F('counter', { n: 1, of: 'link', to: 'aim' }),   // Hexaped
  MarkBleedToll: () => F('move', { of: 'blood', n: 1, from: 'aim', to: 'card', when: 'announce', for: 'unlock', if: [{ is: { who: 'actor', a: { left: 'the chosen vampire' } } }, { act: 'bleed' }] }),   // Donatello Giovanni
  MayLockForTorture: () => F('counter', { n: 1, of: 'torture', to: { kind: 'vampire', left: 'the opposing vampire' }, opt: true, pay: { lock: true } }),   // The Path of Lilith
  MoveChosenBloodX: () => F('move', { of: 'blood', n: 'X', from: { kind: 'vampire', left: 'the acting vampire of that referendum' }, to: 'player' }),   // King's Favor
  MoveTargetCounterToChosen: () => F('move', { of: 'counter', n: 1, from: 'aim', to: { kind: 'card', words: ['master'], side: 'mine', left: 'that uses counters' } }),   // Goth Band
  NamedOntoHostElseDamage: (v, c) => ({ or: [{ fx: [{ do: 'put', n: 1, of: { kind: 'card', named: v.name, left: 'from your hand or ash heap' }, to: c.host }] }, { fx: [{ do: 'damage', env: true, n: v.damage, to: c.host }] }] }),   // Rico Loco
  OldestReadyOfClanControllersGainPool: v => F('pool', { n: v.pool, to: { kind: 'seat', n: 'all', left: 'who controls any of the oldest ready ' + v.clan } }),   // Haqim's Law: Leadership
  OpposingGainsBloodAfterCombat: v => F('blood', { n: v, to: 'foe', when: 'after' }),   // Mercy for the Weak
  OpposingHandStrikerBurns: v => F('blood', { n: -v.n, to: 'foe', if: [{ text: 'the damage was from a hand strike' }, { is: { who: 'foe', a: { kind: 'vampire', max: v.cap } } }] }),   // Blood Shield
  OrgyOfBlood: () => F('blood', { n: { per: 'blood or pool the ally cost to recruit', n: 1 }, to: { kind: 'vampire', side: 'mine', n: 'all' } }),   // Orgy of Blood
  OtherVampireBloodOrPool: v => ({ or: [{ fx: [{ do: 'blood', n: -v.blood, to: { kind: 'vampire', side: 'mine', ready: true, other: true } }] }, { fx: [{ do: 'pool', n: -v.pool, to: 'me' }] }] }),   // Afifa, The Herald
  OutOfPlayHostGainsBlood: v => F('blood', { n: v, to: 'bearer', opt: true }),   // Descent into Darkness
  PaidConvictionToTarget: () => F('counter', { n: 1, of: 'conviction', from: 'ash', to: 'aim' }),   // Inspire: the one that was paid for this action
  PoolIfAttemptingDoesNotBlock: () => F('pool', { n: -1, to: 'me', when: 'after', if: [{ text: 'that minion did not block the action' }] }),   // WMRH Talk Radio
  PoolToCounterPlusBank: v => ({ fx: [{ do: 'move', of: 'pool', n: v.pool, from: 'me', to: 'card' }, { do: 'counter', n: v.bank, to: 'card' }] }),   // Ravnos Cache
  PoolToUncontrolledTarget: v => F('move', { of: 'pool', n: v, from: 'me', to: 'aim' }),   // Paul "Sixofswords29" Moreton
  PoolToVampires: () => F('move', { of: 'pool', n: { upTo: 'any' }, from: 'me', to: { kind: 'vampire', side: 'mine', left: 'shared out as you like' } }),   // Gird Minions
  PreyBelowCapacityVampireAndHostGainBlood: (v, c) => { const it = { if: [{ text: "any of your prey's ready vampires are not at full capacity" }] }; return { fx: [{ do: 'blood', n: v, to: { kind: 'vampire', side: 'prey', ready: true, left: 'not at full capacity' }, ...it }, { do: 'blood', n: v, to: c.host, ...it }] }; },   // Doyle Fincher
  PreyBurnsLibraryTopHostGainsIf: (v, c) => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card', side: 'prey' }, from: 'library', to: 'ash' }, { do: 'blood', n: v.blood, to: c.host, if: [{ text: 'that card is a ' + words(v.of) + ' card' }] }] }),   // Egothha
  PreyBurnsPoolIfRicher: v => F('pool', { n: -v, to: 'prey', if: [{ text: 'your prey has more pool than you, after you have paid for this card' }] }),   // Personal Involvement
  PreyPoolToController: v => F('move', { of: 'pool', n: v, from: 'prey', to: 'me' }),   // Gambit Accepted
  PreyPoolToCounter: v => F('move', { of: 'pool', n: v, from: 'prey', to: 'card' }),   // 419 Operation
  PreySlotToOwnSlot: () => F('move', { of: 'blood', n: 1, from: { kind: 'minion', side: 'prey', where: 'uncontrolled' }, to: { kind: 'vampire', side: 'mine', where: 'uncontrolled' } }),   // Lázár Dobrescu
  PreyAshPairHunt: v => ({ fx: [{ do: 'put', of: 'aim', from: 'ash', to: 'game' }, { do: 'hunt', n: v }] }),   // Giovanni del Georgio
  RedeemAshVampire: { fx: [{ do: 'pool', n: { per: '2 capacity of that vampire, rounded down', n: 1 }, to: 'me' }, { do: 'put', of: 'aim', from: 'ash', to: 'game' }] },   // Redeem the Lost Soul
  RetainerDwindlesElseFeeds: { fx: [{ do: 'life', n: -1, to: 'card', if: [{ text: 'this retainer has more than 1 life' }] }, { do: 'move', of: 'blood', n: 1, life: true, from: 'bearer', to: 'card', if: [{ text: 'this retainer has 1 life' }] }] },   // Swarm
  RetainerToStartingLife: () => F('life', { n: { per: 'life it lacks to its starting life', n: 1 }, to: 'aim' }),   // Renewed Vigor
  SeatCounterOnLastOpponent: v => ({ fx: [{ do: 'counter', n: 1, of: 'transfusion', to: 'foe' }, { do: 'control', of: 'foe', to: 'me', pay: { counter: v.steal_at }, if: [{ text: 'they have ' + v.steal_at + ' of your transfusion counters' }] }] }),   // Transfusion
  ShatterAtCopies: (v, c) => ({ then: [{ when: 'any', if: [{ text: 'this Baali has three copies of this card' }], fx: [{ do: 'burn', to: { kind: 'card', named: c.card.name, left: 'those copies' } }, { do: 'counter', n: 1, of: 'shattered', to: { kind: 'seat', side: 'others', n: 'all', left: 'who has no shattered counters' } }] }, { when: 'unlock', whose: 'any', if: [{ text: 'that Methuselah has a shattered counter' }], fx: [{ do: 'pool', n: -v.burn, to: 'whose' }] }] }),   // Shatter the Gate
  SplitBloodGain: { fx: [{ do: 'cannot', of: 'gain that blood', to: 'actor' }, { do: 'blood', n: 1, to: 'actor' }, { do: 'blood', n: 1 }], more: true },   // Final Loosening
  StealBloodToHostX: (v, c) => F('move', { of: 'blood', n: 'X', from: 'aim', to: c.host, max: 'start' }),   // The Vozhd of Juiz de Fora: it becomes life
  StealFromTargetSeatSlot: v => F('move', { of: 'blood', n: { upTo: v }, from: { kind: 'minion', side: 'predator', where: 'uncontrolled' } }),   // San Lorenzo de El Escorial, Spain
  StealFromTorpid: v => ({ fx: [{ do: 'move', of: 'blood', n: v.steal, from: { kind: 'vampire', torpor: true, n: 'all', left: 'each one you choose, younger if there are no Gehenna events in play' } }, { do: 'put', n: { per: 'blood stolen', n: 1 }, of: { kind: 'card' }, from: 'ash', to: 'hand', opt: true, if: [{ is: { who: 'self', a: { clans: [v.clan] } } }] }] }),   // Siphon
  StealPoolFromControllerX: () => F('move', { of: 'pool', n: 'X', from: { kind: 'seat', left: 'who controls this card' }, to: 'me' }),   // Extremis Boon
  StealTargetRetainerLife: () => F('move', { of: 'life', n: 'all', from: 'aim' }),   // Virgil: it becomes blood
  TaintTarget: () => { const two = { to: 'aim', if: [{ text: 'the minion has 2 taint counters' }] }; return { fx: [{ do: 'counter', n: 1, of: 'taint', to: 'aim' }, { do: 'counter', set: 0, of: 'taint', ...two }, { do: 'is', a: { words: ['infernal'] }, ...two }] }; },   // Barbaro Lucchese
  TakeBleedForTarget: () => ({ fx: [{ do: 'cannot', of: 'burn pool by this bleed', to: 'target', for: 'action' }, { do: 'pool', n: { per: 'pool that Methuselah would have burned', n: -1 }, to: 'me' }, { do: 'burn', to: 'card', if: [{ text: "you don't burn at least 1 pool" }] }], more: true }),   // Major Boon
  TallyBloodBySide: v => { const it = { when: 'counted' }, who = t => ({ kind: 'vampire', n: 'all', left: 'each that cast votes or ballots in ' + t + ' this vampire' }); return { fx: [{ do: 'blood', n: v.gain, to: who('agreement with'), ...it }, { do: 'blood', n: -v.burn, to: who('opposition to'), ...it }] }; },   // Madrigal
  TallyBonusForOthers: v => F('pool', { n: v, to: { kind: 'seat', side: 'others', n: 'all', left: 'who cast votes or ballots in favor of the referendum and none against it' }, when: 'counted' }),   // Bribes
  TallyPenaltyAgainst: v => F('pool', { n: -v, to: { kind: 'seat', n: 'all', left: 'who cast votes or ballots against the referendum' }, when: 'counted' }),   // Scorn of Adonis
  TallyPenaltyFavorOthers: v => F('pool', { n: -v, to: { kind: 'seat', n: 'all', left: 'any other than the caller who cast votes or ballots in favor of the referendum' }, when: 'counted' }),   // Treachery
  TargetBloodToReadyOfClan: v => F('move', { of: 'blood', n: v.n, from: 'aim', to: { kind: 'vampire', ready: true, clans: [v.clan] } }),   // Glass Walker Pact
  TargetBurnsBloodUpTo: v => F('blood', { n: { upTo: -v }, to: 'aim' }),   // Lazarene Inquisitor
  TargetCardHostBurnsBlood: v => F('blood', { n: -v, to: { kind: 'vampire', left: 'who had that card' } }),   // Mehemet of the Ahl-i-Batin
  TargetCardHostGainsCostAsBlood: v => F('blood', { n: { per: 'blood or pool that equipment costs, ' + v.no_cost + ' if it has no cost', n: 1 }, to: { kind: 'vampire', left: 'who had that card' } }),   // Tara, The Hollow One
  TargetGainsAfterCombat: v => F('blood', { n: v, to: 'aim', when: 'after', if: [{ is: { who: 'aim', a: { ready: true } } }] }),   // Save Face
  TortureBurnPool: v => F('pool', { n: -v, to: { kind: 'seat', n: 'all', left: 'who controls any vampires with torture counters' } }),   // The Path of Lilith
  UncontrolledSourceBloodToPool: v => F('move', { of: 'blood', n: v, from: 'aim', to: 'me' }),   // The Trick of the Danya
  UserBurnsLifeIfBlockCombat: v => F('life', { n: -v, when: 'blocked', if: [{ blocked: true }, { text: 'combat occurs' }] }),   // Brigitte Gebauer
  YoungerBlockerTollOrFails: v => { const it = [{ blocked: true }, { is: { who: 'blocker', a: { kind: 'vampire', younger: true } } }]; return { fx: [{ do: 'blood', n: -v, to: 'blocker', when: 'blocked', if: it }, { do: 'goesOn', when: 'blocked', if: it.concat({ text: 'that vampire cannot burn it' }) }] }; },   // Those Who Endure Judge

  // ---- locked, unlocked ----
  LockMinionOfTarget: () => F('lock', { to: { kind: 'minion', side: 'target' }, opt: true }),   // Break the Bonds
  LockPreyVampires: v => ({ aim: { kind: 'vampire', side: 'prey', n: { upTo: v } }, fx: { do: 'lock', to: 'aim' } }),   // Anarch Troublemaker
  LockMinionOfPrey: () => ({ aim: { kind: 'minion', side: 'prey', ready: true }, ...F('lock', { to: 'aim' }) }),   // Spirit Marionette
  LockOldestOfClan: v => F('lock', { to: { kind: 'vampire', clans: [v], side: 'whose', left: 'one of the oldest' }, by: 'whose' }),   // Brujah Debate
  RotschreckEndsCombat: () => ({ fx: [{ do: 'ends' }, { do: 'lock', to: 'aim' }, { do: 'torpor', to: 'aim' }] }),   // Rötschreck
  Purge: { fx: [{ do: 'burn', to: 'card' }, { do: 'torpor', to: 'bearer' }, { do: 'torpor', to: { kind: 'vampire', side: 'others', ready: true, none: [{ older: true }], left: 'one from each other Methuselah' }, by: { kind: 'seat', side: 'others' } }], more: true },   // Baltimore Purge; more: with a ready Lasombra you choose them
  HostAsIfUnlockedForAuspex: () => ({ when: ['action', 'polling', 'after', 'asPlayed'], ...F('wake', { of: { kind: 'card', disc: 'aus' }, for: 'action' }) }),   // Helena
  LockFailedBlockers: () => F('lock', { to: { kind: 'minion', left: 'who attempt to block this action and fail' }, when: 'resolve' }),   // Faceless Night
  AllySkipsNextUnlock: () => ({ fx: NEXT({ if: [{ is: { who: 'self', a: { kind: 'ally' } } }] }) }),   // On the Qui Vive
  NoUnlockThisAction: () => F('cannot', { of: 'unlock', to: { kind: 'minion' }, for: 'action' }),   // The Sleeping Mind
  StunAfterCombatIfClose: () => ({ fx: STUN({ to: 'foe', if: [{ range: 'close' }], when: 'after' }) }),   // Kiss of Cathari
  UnlockForCorruption: v => F('unlock', { opt: true, when: 'resolve', if: [{ success: 'bleed' }, { text: 'they burn ' + v + ' of your corruption counters from a minion controlled by the target Methuselah' }] }),   // Revelation of the Serpent
  DiscardUnlockIfBleedSuccessful: v => F('unlock', { opt: true, pay: { blood: v.blood }, when: 'discard', if: [{ is: { who: 'self', a: { clans: [v.clan] } } }, { success: 'bleed' }] }),   // Fiendish Tongue
  UnlockActingForActorBlood: v => F('unlock', { to: 'actor', opt: true, pay: { blood: v }, when: 'after' }),   // Gifts From Hereafter
  UnlockActingIfSuccessful: () => F('unlock', { to: 'actor', when: 'after', if: [{ success: true }] }),   // Warsaw Station
  TorporIfReferendumFails: () => F('torpor', { when: 'counted', if: [{ passed: false }] }),   // Theo Bell
  StolenToReadyForBlood: v => F('rescue', { to: 'aim', opt: true, pay: { blood: v } }),   // Graverobbing
  LockHostHeldX: (v, c) => ({ price: heldLock(v, 'X', c) }),   // Jibade el-Bahrawi
  BurnedSendsBearerToTorpor: { then: { when: 'leave', if: [{ text: 'this equipment is burned' }], fx: [{ do: 'torpor', to: 'bearer' }] } },   // Vial of Zapathasura's Vitae
  PinnedAlways: { holds: { fx: [{ do: 'cannot', of: 'move', to: 'card' }] } },   // Vial of Zapathasura's Vitae
  LockFoe: () => F('lock', { to: 'foe' }),   // Gift of Sleep
  PicksLasting: (v, c) => onto('aim', lasting([inner('Lasting', v[0], c)], { for: LAST(v[1]) })),   // Shared Nightmare
  UnlockActorIfHuntSuccessful: () => F('unlock', { when: 'after', if: [{ success: 'hunt' }] }),   // Vulture's Buffet
  ActorToTorpor: () => F('torpor'),   // Ashes to Ashes
  ActorToTorporAfterCombat: () => F('torpor', { when: 'after' }),   // Mummify: he stays out of it if the combat goes on [RTR 20020501]
  LockPicks: () => F('lock', { to: { kind: 'vampire', side: 'mine', left: 'the X chosen Blood Brothers' } }),   // Shell Game
  LockVampiresAsTheyVote: v => F('lock', { to: { kind: 'vampire', ...(v.spare_own ? { side: 'others' } : {}), left: 'each that votes in this referendum' }, when: 'polling' }),   // Disarming Presence
  LockYoungerOfChosenClan: v => { const to = { kind: 'vampire', younger: true, n: 'all', clans: ['picked'] }; return { fx: [{ do: 'lock', to }].concat(v.burn ? [{ do: 'blood', n: -v.burn, to }] : []) }; },   // Condemn the Sins of the Father
  TorporAfterResolution: () => F('torpor', { when: 'after' }),   // Day Operation
  TorporAtCombatDamage: v => F('torpor', { if: [{ text: 'this striking minion takes ' + v + ' or more damage this combat' }] }),   // Kraken's Kiss
  TorporInsteadOfBurning: () => F('torpor'),   // Reform Body: instead of being burned
  UnlockAndControlTargetUntilEndOfTurn: { act: 'theft', fx: [{ do: 'unlock', to: 'card' }, { do: 'control', of: 'card', to: 'me', for: 'turn' }] },   // Gengis
  UnlockPicksIfSuccessful: v => F('unlock', { to: { kind: 'vampire', side: 'mine', n: v, left: 'of the chosen Blood Brothers' }, opt: true, when: 'after', if: [{ success: true }] }),   // Shell Game
  AttemptingToTorpor: () => F('torpor', { to: 'blocker' }),   // The Kiss of Ra
  BurnedLocksBearer: { then: { when: 'leave', if: [{ text: 'this card is burned' }], fx: [{ do: 'lock', to: 'bearer' }] } },   // Mind of a Killer
  ChooseActorAndPicksUnlock: { fx: [{ do: 'unlock' }, { do: 'unlock', to: 'aim' }] },   // Blessing of the Name
  EachOtherLocksYoungerVampire: () => F('lock', { to: { kind: 'vampire', side: 'others', ready: true, locked: false, younger: true, left: 'one of each other Methuselah, who chooses' } }),   // Sowing Dissension
  EquipActionUnlocksAtDiscard: () => F('unlock', { when: 'discard', if: [{ success: true }] }),   // Powder of Rigidity
  HostGoesToTorpor: (v, c) => F('torpor', { to: c.host }),   // Cobra Fangs
  HostMayUnlockForBlood: (v, c) => F('unlock', { to: c.host, opt: true, pay: { blood: v } }),   // Carrion Coffin
  LockActorHeldX: (v, c) => { c.lockX = heldLock(v, 'X', { ...c, L: {} }); return { none: true }; },   // Brutal Influence: what the additional bleed costs
  LockAllAllies: () => F('lock', { to: { kind: 'ally', n: 'all' } }),   // Wave of Insanity
  LockCanceledActor: () => F('lock', { to: 'actor' }),   // Evil Eye
  LockChosen: () => F('lock', { to: 'chosen' }),   // Blessing of the Name
  LockFailedBlockerIfSuccessful: () => F('lock', { to: 'blocker', when: 'after', if: [{ success: true }] }),   // Phantom Speaker
  LockHeldForUncontrolledBloodX: (v, c) => ({ price: heldLock(v, 'X', c), fx: { do: 'blood', n: 'X', to: 'aim' } }),   // Brutal Influence
  LockHeldToUncontrolledX: (v, c) => ({ price: heldLock(v, 'X', c), fx: { do: 'put', of: 'aim', to: 'uncontrolled' } }),   // Exile
  LockHeldToUnlock: (v, c) => F('unlock', { pay: heldLock(v, 1, c) }),   // Devil-Channel: Feet
  LockHostHeld: (v, c) => ({ price: heldLock(v[0], v[1], c, { bearer: true }) }),   // Aye
  LockHostSkipNextUnlock: v => { const it = { to: 'bearer', if: [{ is: { who: 'bearer', a: { sects: [v.Sect] } } }] }; return { fx: [{ do: 'lock', ...it }, NEXT(it)] }; },   // Stolen Police Cruiser
  LockOtherAnarch: () => ({ price: { lockOf: { kind: 'minion', side: 'mine', ready: true, locked: false, other: true, sects: ['Anarch'], n: 1 } } }),   // Power of All
  LockOwnCopies: (v, c) => F('lock', { to: { kind: 'ally', side: 'mine', named: c.card.name, n: 'all' } }),   // Marijava Thuggee
  LockOwnReadyOfClan: v => F('lock', { to: { kind: 'vampire', side: 'mine', ready: true, clans: [v], n: 'all' } }),   // Ensemble
  LockReadyOfClan: v => F('lock', { to: { kind: 'vampire', ready: true, clans: [v], n: 'all' } }),   // Letter from Vienna
  LockTargetAtEndIfReferendumPasses: () => F('lock', { to: 'aim', when: 'after', if: [{ passed: true }] }),   // Under the Skin
  LockTargetCardHost: () => F('lock', { to: { kind: 'vampire', left: 'who had that card' } }),   // Threading the Path of Orpheus
  LockTargets: () => F('lock', { to: 'aim' }),   // Sires Command, Childer Inherit
  LockUnlessDiscard: { times: { per: 'minion they control' }, or: [{ fx: [{ do: 'lock', to: { kind: 'minion', side: 'whose', left: 'except mortal allies, and vampires with capacity greater than the number of Gehenna events in play' } }] }, { fx: [{ do: 'discard', n: 1, to: 'whose' }] }], more: true },   // Nightmares upon Nightmares: chosen anew for each minion, and those cards are replaced in the master phase
  RecruiterUnlocksAtEndOfTurn: () => F('unlock', { when: 'turnEnd', if: [{ success: true }] }),   // Repo Man
  SaveFromTorpor: () => F('cannot', { of: 'torpor', to: 'aim' }),   // Minor Boon: this once
  SpendOffActionEquip: { none: true },   // Synner-G: the line's condition says what it is for
  StunHost: (v, c) => ({ fx: STUN({ to: c.host }) }),   // Hellene Panhard
  StunOpponentOnHit: () => { return { fx: STUN({ to: 'foe', if: [{ landed: true }] }) }; },   // Father Anthony
  StunsAfterCombat: () => { const foe = { to: 'foe', if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] }, me = { to: 'self', if: [{ range: 'close' }, { is: { who: 'self', a: { kind: 'vampire' } } }] }; return { fx: [{ do: 'lock', ...foe }, NEXT(foe), { do: 'lock', ...me }, NEXT(me)] }; },   // Flash Grenade
  TargetBurnsBloodToUnlock: () => F('unlock', { to: 'aim', opt: true, pay: { blood: 1 }, by: 'aim' }),   // Children of Osiris: the Ministry burns it
  TargetLeavesIncapacitated: { fx: [{ do: 'rescue', to: 'aim' }, { do: 'life', n: 1, to: 'aim', max: 'start' }] },   // Bond
  TargetLocksReadyUnlocked: () => F('lock', { to: { kind: 'minion', side: 'target', ready: true, locked: false, left: 'one that Methuselah chooses' } }),   // Propaganda
  TargetsLeaveTorpor: () => F('rescue', { to: 'aim' }),   // Lord of Serenity
  TorporAtWeaponDamage: v => F('torpor', { to: 'foe', when: 'strike', if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }, { text: 'this weapon has inflicted ' + v + ' or more damage on that vampire in this combat' }] }),   // Wooden Stake
  TorporInsteadOfBurn: () => F('torpor'),   // Ashes to Ashes: instead of being burned
  UnlockBlocker: () => F('unlock', { to: 'blocker' }),   // Horrific Countenance
  UnlockChosen: { none: true },   // Funeral Wake: "up to two", and the line's aim has them both
  UnlockControlledInfernal: () => F('unlock', { to: { kind: 'minion', side: 'mine', words: ['infernal'], n: 'all' } }),   // Path of Evil Revelations
  UnlockForBloodThisCombat: v => F('unlock', { opt: true, pay: { blood: v } }),   // Loving Agony: "before combat ends"
  UnlockTargetAtDiscard: () => F('unlock', { to: 'aim', when: 'discard' }),   // Panacea
  UnlockTargetCardBothSkipNext: () => ({ fx: [{ do: 'unlock', to: 'aim' }, NEXT({ to: 'aim' }), NEXT({ to: 'card' })] }),   // House of Sorrow
  UnlockTargetHostAtDiscard: () => F('unlock', { to: { kind: 'minion', left: 'who had that card' }, when: 'discard' }),   // Cleansing Ritual

  // ---- burned, moved ----
  BurnChosenInPlay: (v, c) => F('burn', { to: { kind: 'card', named: raw(c).terms.BurnNamedInPlay, where: 'play' }, opt: true }),   // Vessel
  RemoveActorToBurnTarget: () => ({ fx: [{ do: 'put', of: 'card', to: 'game' }, { do: 'burn', to: 'aim' }] }),   // Heartrender
  TargetToUncontrolled: () => F('put', { of: 'aim', to: 'uncontrolled' }),   // Pit of Contemplation
  UncontrolledTargetToReadyIfFull: () => F('put', { of: 'aim', to: 'ready', if: [{ text: 'the amount of blood equals or exceeds their capacity' }] }),   // Undue Influence
  TakeControlOfTargetUntilNextActionEnd: () => ({ act: 'theft', fx: [{ do: 'control', of: 'aim', to: 'me', for: 'nextAction' }, { do: 'must', of: 'bleed', to: 'aim', if: [{ text: 'they do not have to hunt' }] }], more: true }),   // Spirit Marionette; more: "your prey"
  RemoveSelfWithoutCounters: { then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'put', of: 'card', to: 'game' }] } },   // Reanimated Corpse
  RemovedAfterSuccessOrWithoutInfernal: { then: [{ when: 'any', if: [{ count: { of: { kind: 'vampire', side: 'mine', words: ['infernal'] }, max: 0 } }], fx: [{ do: 'put', of: 'card', to: 'game' }] }, { when: 'after', if: [{ success: true }, { text: 'this ally performed the action' }], fx: [{ do: 'put', of: 'card', to: 'game' }] }] },   // Infernal Servitor
  RemoveUncontrolledForBlood: v => ({ aim2: { kind: 'vampire', where: 'uncontrolled', side: 'mine', other: true }, fx: [{ do: 'put', of: 'aim', to: 'game' }, { do: 'blood', n: v, to: 'aim2' }] }),   // Malgorzata
  AshurTablets: { then: { when: 'enter', if: [{ count: { of: { kind: 'card', named: 'Ashur Tablets', side: 'mine' }, min: 3 } }], fx: [{ do: 'put', of: { kind: 'card', named: 'Ashur Tablets', n: 'all' }, from: 'play', to: 'game' }, { do: 'pool', n: 3, to: 'me' }, { do: 'put', n: 1, of: { kind: 'library' }, from: 'ash', to: 'hand' }, { do: 'put', n: { upTo: 12 }, of: { kind: 'library' }, from: 'ash', to: 'library', place: 'shuffled' }] } },   // Ashur Tablets: up to thirteen, one of them to the hand
  BurnPreyAllyUpToBleed: () => F('burn', { to: { kind: 'ally', side: 'prey', left: 'whose cost is not greater than the bleed amount' }, opt: true }),   // Keystone Kine
  RemoveTargetFromGame: () => F('put', { of: 'aim', to: 'game' }),   // Chair of Hades
  BurnIfDamagePrevented: () => F('burn', { to: 'card', when: 'strike', if: [{ text: 'any damage from it is prevented' }] }),   // Dagger
  BurnOpposingAllyLaterIfHit: () => F('burn', { to: 'foe', when: 'after', if: [{ landed: true }, { is: { who: 'foe', a: { kind: 'ally' } } }] }),   // Cobra Fangs
  SacrificeTarget: () => ({ fx: [{ do: 'burn', to: 'aim' }, { do: 'blood', n: { per: 'capacity of the burned vampire', n: 1 } }, { do: 'move', of: 'equipment', from: 'aim', opt: true }] }),   // Sacrificial Lamb: no diablerie
  ReturnHost: v => ({ price: { burn: true }, fx: [{ do: 'put', of: 'this vampire with the cards and counters on them', to: 'play' }].concat(v.unlocked ? [{ do: 'unlock', to: 'bearer' }] : [{ do: 'lock', to: 'bearer' }]) }),   // Descent into Darkness
  BurnActingHeld: (v, c) => F('burn', { to: { ...cards({ HasLabel: v.Label }, c), kind: 'equipment', on: { acting: true } } }),   // Car Bomb
  BurnActorRetainers: () => F('burn', { to: { kind: 'retainer', on: 'self', n: 'all' } }),   // The Wildebeest
  BurnAllBoons: () => F('burn', { to: { kind: 'card', words: ['boon'], n: 'all' } }),   // Blood Trade
  BurnAtInfluence: { then: { when: 'influence', whose: 'mine', fx: [{ do: 'burn', to: 'card' }] } },   // Choir
  BurnBodyIfExcessCreated: () => F('burn', { to: 'card', if: [{ text: 'you control more ready Brothers in Arms than ready unique Salubri antitribu: the excess' }] }),   // Brother in Arms
  BurnCopiesToRepresentUncontrolled: (v, c) => { const it = { kind: 'ally', breeds: ['mummy'], left: 'each of them' }; return { fx: [{ do: 'burn', to: { kind: 'card', named: c.card.name, n: v.copies } }, { do: 'put', n: { upTo: v.up_to }, of: { kind: 'vampire', side: 'mine', where: 'uncontrolled' }, from: 'uncontrolled', to: 'ready' }, { do: 'is', a: { kind: 'ally', unique: true, breeds: ['mummy'] }, to: it }, { do: 'life', n: { per: 'capacity', n: 1 }, to: it }, { do: 'strength', set: v.of.strength, to: it }, { do: 'bleed', set: v.of.bleed, to: it }],
    use: { who: { is: 'minion', breeds: ['mummy'], left: 'put in play by this card' }, act: 'rush', st: 0, dir: true, aim: { kind: 'minion' }, fx: [{ do: 'fight', to: 'aim' }] } }; },   // Spell of Life
  BurnCopiesYouControl: (v, c) => F('burn', { to: { kind: 'card', named: c.card.name, side: 'mine', n: 'all' } }),   // Extortion
  BurnDiablerist: () => ({ fx: [{ do: 'burn', to: { kind: 'vampire', left: 'the diablerist' } }, { do: 'burn' }] }),   // Crimson Fury
  BurnEdgeIfBlocked: () => F('control', { of: 'edge', to: 'nobody', when: 'blocked', if: [{ blocked: true }] }),   // Powerbase: Zürich
  BurnElectronicOnCombatants: () => F('burn', { to: { kind: 'equipment', words: ['electronic'], on: { fight: true }, n: 'all' } }),   // Smite
  BurnHostMinion: (v, c) => F('burn', { to: c.host }),   // Left for Dead
  BurnHostUnlessUnlockPaid: (v, c) => F('burn', { to: c.host, if: [{ text: 'he or she did not burn 1 blood to unlock' }] }),   // Obsession
  BurnHostVampire: (v, c) => F('burn', { to: c.host }),   // Mukhtar Bey
  BurnOfCrowdedClan: () => Object.assign(F('burn', { to: { kind: 'vampire', side: 'whose', left: 'one of three or more of the same clan' }, if: [{ text: 'that Methuselah controls 3 or more vampires of the same clan' }] }), { more: true }),   // Recalled to the Founder
  BurnOneHeld: (v, c) => F('burn', { to: Object.assign(cards(v, c), { left: 'on this vampire' }) }),   // Rico Loco
  BurnOthersInPlayLabeled: (v, c) => F('burn', { to: { ...cards({ HasLabel: v }, c), side: 'others', n: 'all' } }),   // Poison the Well of Life
  BurnOwnLocationsForPool: () => ({ fx: [{ do: 'burn', to: { kind: 'location', side: 'mine', left: 'X of them' }, opt: true }, { do: 'pool', n: 'X', to: 'me' }] }),   // Insurance Scam
  BurnRangedWeaponsOnTarget: v => F('burn', { to: { kind: 'equipment', words: ['ranged weapon'], n: 'all', left: 'on that vampire, except <' + v.except + '>' } }),   // Anachronism
  BurnRememberedContract: () => F('burn', { to: { kind: 'card', words: ['contract'], left: 'the one on that minion' } }),   // Provision of the Silsila
  BurnSelfIfActiveControlsReadyCapacityOrTitled: v => F('burn', { to: 'card', if: [{ count: { of: { side: 'whose', ready: true, any: [{ kind: 'vampire', min: v }, { kind: 'vampire', titled: true }] }, min: 1 } }] }),   // Leadership Vacuum
  BurnSelfIfControllerBlocks: () => F('burn', { to: 'card', if: [{ is: { who: 'blocker', a: { side: 'mine' } } }] }),   // Lesser Boon
  BurnSelfWithoutStored: { then: { when: 'any', if: [{ text: 'it has no cards on it' }], fx: [{ do: 'burn', to: 'card' }] } },   // Black Market Cache: what is drawn instead is the frame's (WouldDraw)
  BurnTargetOnSecondAction: () => F('burn', { to: 'aim', if: [{ text: 'this is the second such action at that ally' }] }),   // Quincy, The Trapper
  BurnUnlessControllerPays: v => ({ or: [{ fx: [{ do: 'burn', to: 'aim' }] }, { fx: [{ do: 'pool', n: -v, to: SEAT.aim }] }] }),   // Conquest of Humanity: its controller chooses
  BurnsLeavingUncontrolled: { then: { when: 'any', if: [{ text: 'the vampire leaves the uncontrolled region' }], fx: [{ do: 'burn', to: 'card' }] } },   // Founders of the Ebony Kingdom
  ChosenUncontrolledToReady: () => F('put', { of: 'chosen', from: 'uncontrolled', to: 'ready', if: [{ text: 'that Gangrel would not contest a vampire in play' }] }),   // Gather
  ControllerGivesCard: () => F('control', { of: 'card', to: { kind: 'seat', left: 'whom the current controller of this card chooses' } }),   // Curse of Nitocris
  TargetSeatTakesCard: { goes: { to: 'seat' } },   // Curse of Nitocris
  ContestTargetCard: { more: true },   // Political Seizure
  CryptSearchOnEntry: v => ({ fx: [{ ...SEEN, opt: true }, { do: 'put', n: 1, of: { kind: 'vampire', clans: [v] }, from: 'crypt', to: 'uncontrolled', opt: true }] }),   // Verbruch
  CryptVampireToReady: v => { const it = { kind: 'vampire', left: 'that vampire' }; return { fx: [{ do: 'burn', to: 'card' }, { do: 'put', n: 1, of: { kind: 'vampire', max: v.below - 1 }, from: 'crypt', to: 'ready', with: { blood: v.blood } }, { do: 'cannot', of: 'act', to: it, for: 'turn' }] }; },   // Virolax Facility
  DiablerieUndone: () => { const it = { kind: 'vampire', left: 'the victim' }; return { fx: [{ do: 'put', of: it, from: 'ash', to: 'ready' }, { do: 'move', of: 'blood', n: 'all', from: 'diablerist', to: it }, { do: 'put', of: 'diablerist', to: 'game' }] }; },   // Subdued by the Blood
  FledglingFromNamedMaster: (v, c) => { const it = { kind: 'vampire', left: 'the fledgling' }, no = of => ({ do: 'cannot', of, to: it }); return { ...places(['hand', 'ash'], { do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), to: 'play' }), fx: [{ do: 'is', a: { kind: 'vampire', min: 1, max: 1, unique: false, left: 'of the same clan and sect as this vampire, with 1 level of that Discipline' }, to: { left: 'that card' } }, { do: 'discard', n: 'all' }],
    holds: { fx: [no('act'), no('block'), no({ kind: 'card' })], if: [{ is: { who: 'bearer', a: { ready: false } } }] } }; },   // Legion
  FourthCycle: v => ({ fx: [{ do: 'burn', to: { any: [{ kind: 'card', gehenna: true }, { kind: 'card', words: ['conviction'] }], other: true, n: 'all' } }, { do: 'torpor', to: { kind: 'vampire', max: v, n: 'all' } }] }),   // The Fourth Cycle
  GhoulFromLibraryTop: v => { const it = { kind: 'card', left: 'that card' }; return { fx: [{ do: 'put', n: 1, of: 'card', from: 'library', to: 'play' }, { do: 'is', a: { kind: 'ally', breeds: ['ghoul'], left: 'nameless and textless' }, to: it }, ...['life', 'strength', 'bleed'].map(w => ({ do: w, set: v[w], to: it }))], then: { when: 'leave', if: [{ text: 'that ally is burned, or this event leaves play' }], fx: [{ do: 'put', of: 'that ally', to: 'game' }] } }; },   // Absimiliard's Army
  HeldVampireBecomesGargoyle: { fx: [{ do: 'put', of: 'the vampire on this card', from: 'card', to: 'game' }, { do: 'is', a: { kind: 'vampire', clans: ['Gargoyle'], disc: ['for', 'pot', 'vis'], words: ['slave', 'flight'], left: "with the same capacity as that vampire, enslaved to the acting vampire's clan and of the same sect as this Gargoyle" }, to: 'card' }] },   // Raw Recruit
  HeldVampireToReadyAtCapacity: () => { const full = { if: [{ text: "the blood on the vampire equals the vampire's capacity" }] }; return { fx: [{ do: 'put', of: 'the vampire on this card', from: 'card', to: 'ready', ...full }, { do: 'burn', to: 'card', ...full }] }; },   // Père Lachaise, France
  HoldNamedAshVampire: () => F('put', { of: 'aim', from: 'ash', to: 'card', down: true }),   // Père Lachaise, France
  HoldTargetVampire: () => F('put', { of: 'aim', from: 'torpor', to: 'card' }),   // Raw Recruit
  MayBurnInsteadOfOwnLocation: { use: { who: { is: 'you' }, when: 'any', if: [{ text: 'a card played or controlled by another Methuselah would burn a location you control' }], price: { burn: true }, fx: [{ do: 'cannot', of: 'burn', to: { kind: 'location', left: 'that location' } }] } },   // Guardian Ghoul
  PassesToSect: v => ({ fx: [{ do: 'control', of: 'card', to: { kind: 'seat', left: 'the next one counter-clockwise who controls a ready ' + v + ' vampire' } }, { do: 'burn', to: 'card', if: [{ count: { of: { kind: 'vampire', ready: true, sects: [v] }, max: 0 } }] }] }),   // The Admonitions
  PickedUncontrolledToReady: () => F('put', { n: 1, of: { kind: 'vampire', unique: true, clans: ['Blood Brother'], side: 'mine', where: 'uncontrolled', same: 'circle' }, from: 'uncontrolled', to: 'ready', if: [{ text: 'they would not contest a card in play' }] }),   // Thicker than Blood
  PinnedWhileBearerReady: { holds: { fx: [{ do: 'cannot', of: 'move', to: 'card' }], if: [{ is: { who: 'bearer', a: { ready: true } } }] } },   // Eye of Hazimel
  PreyMayTakeFreeEdge: () => F('control', { of: 'edge', to: 'prey', opt: true, if: [{ edge: 'nobody' }] }),   // Instability
  RaiseAshMinionRepresented: v => { const it = { kind: 'minion', left: 'that minion' }; return { fx: [{ do: 'put', n: 1, of: { kind: 'minion', where: 'ash' }, from: 'ash', to: 'ready' }, { do: 'is', a: { kind: 'ally', breeds: [words(v.subtype)] }, to: it }, ...['life', 'strength', 'bleed'].map(w => ({ do: w, set: v[w], to: it }))].concat(v.stealth ? { do: 'stealth', n: v.stealth, to: it, for: 'game' } : []) }; },   // Khazar's Diary (Endless Night)
  RearrangeEquipment: () => F('move', { of: { kind: 'equipment' }, n: { upTo: 'any' }, from: { kind: 'minion', ready: true, left: 'of each Methuselah in turn' }, to: { kind: 'minion', ready: true, left: 'of the same Methuselah' } }),   // Nod
  RemoveActorFromGame: () => F('put', { of: 'self', to: 'game' }),   // Abandoning the Flesh: "instead"
  RemoveBurningFromGame: v => { const it = { left: 'that minion or retainer' }, ally = { if: [{ text: 'it was an ally or a retainer' }] }; return { fx: [{ do: 'put', of: it, to: 'game' }, { do: 'blood', n: v.vampire_blood, if: [{ text: 'it was a vampire' }] }, { do: 'blood', n: { per: 'blood or pool that ally or retainer costs', n: 1 }, ...ally }, { do: 'blood', n: v.cost_plus, ...ally }] }; },   // Consume the Dead
  RemoveUncontrolledTarget: () => F('put', { of: 'aim', from: 'uncontrolled', to: 'game' }),   // Inconnu Tutelage
  StealHostToReady: () => ({ fx: [{ do: 'control', of: 'card', to: 'me' }, { do: 'put', of: 'card', to: 'ready' }] }),   // Sonja Blue
  SpareNamedAtInfluence: v => F('cannot', { of: 'burn', to: { kind: 'card', named: v, n: 'all' }, when: 'influence', for: 'turn' }),   // Hanging Fermata: during this influence phase
  SparedByCleave: { holds: { fx: [{ do: 'cannot', of: 'be burned by the use of <Cleave> with it', to: 'card' }], _more: true } },   // Living Wood Staff
  StealReplacedByBurnNow: v => ({ fx: [{ do: 'burn', to: 'aim' }, { do: 'damage', env: true, n: v, unpreventable: true, to: 'actor' }] }),   // Sound of a Breaking Oath: "instead"
  StealTargetCardOnHit: () => F('put', { of: 'aim', to: 'self', if: [{ landed: true }] }),   // Absorb the Mind
  StopControlChange: () => F('cannot', { of: 'move', to: 'aim' }),   // The Diamond Thunderbolt: this once
  TakeControlOfAllRequiring: v => ({ act: 'theft', fx: [{ do: 'control', of: { kind: 'card', disc: v, n: 'all' }, to: 'me' }] }),   // Shepherd's Innocence
  TakeControlOfSourceUnlessKept: () => F('control', { of: 'card', to: 'me', if: [{ text: 'its controller does not discard a master card to keep it' }] }),   // Brothers Grimm
  TakeControlOfTargetCard: () => ({ act: 'theft', fx: [{ do: 'control', of: 'aim', to: 'me' }] }),   // Shepherd's Innocence
  TakeControlOfTargetUntilMinionPhaseEnd: (v, c) => Object.assign(F('control', { of: c.host, to: 'me' }), { more: true }),   // Miguel Cordovera: until the end of the minion phase
  TakeControlOfTargetUntilNextTurn: () => ({ act: 'theft', fx: [{ do: 'control', of: 'aim', to: 'me', for: 'nextTurn' }] }),   // Ayelea, The Manipulator
  TakeControlOfTargetUntilUnlock: () => F('control', { of: 'aim', to: 'me', for: 'unlock' }),   // Malkavian Dementia
  TakeLastCombatOpponent: v => ({ fx: [{ do: 'control', of: 'foe', to: 'me' }, { do: 'put', of: 'foe', to: 'ready' }, { do: 'life', set: v.ally_life, to: 'foe', if: [{ is: { who: 'foe', a: { kind: 'ally' } } }, { text: 'it has no life' }] }] }),   // Lorenzo Detuono
  TargetCardToOwnersLibraryForCost: () => ({ fx: [{ do: 'put', of: 'chosen', to: 'library', place: 'shuffled' }, { do: 'pool', n: { per: 'pool that location costs', n: 1 }, to: { kind: 'seat', left: 'who controlled it' } }] }),   // Zoning Board
  TargetHostControllerTakesControl: () => F('control', { of: 'card', to: SEAT.that }),   // Smear Campaign
  TargetRetainerRepresents: v => { const [at, more] = v.strength_at_life; return { fx: [{ do: 'put', of: 'aim', to: 'ready' }, { do: 'is', a: { kind: 'ally', breeds: [words(v.of.subtype)] }, to: 'aim' }, { do: 'strength', set: v.of.strength, to: 'aim' }, { do: 'bleed', set: v.of.bleed, to: 'aim' }, { do: 'strength', n: more, to: 'aim', for: 'game', if: [{ text: 'it has ' + at + ' or more life' }] }] }; },   // Demdemeh
  TargetSeatBurnsEdge: () => F('control', { of: 'edge', to: 'nobody' }),   // Edge Vitiation
  TargetSeatTakesSourceAlly: () => F('control', { of: 'card', to: 'aim' }),   // Vivienne Géroux
  TargetSeatYieldsContestedVampire: () => ({ fx: [{ do: 'burn', to: { kind: 'vampire', side: 'chosen', left: 'their copy of the contested vampire' } }, { do: 'unlock', to: { kind: 'vampire', side: 'mine', left: 'your copy, turned face up' }, if: [{ text: 'no other Methuselah is contesting the vampire' }] }] }),   // Clio's Kiss: the copy is yielded
  TargetYieldsTitle: () => F('is', { a: { titled: false }, to: 'aim' }),   // Ephor: the contested title is yielded
  ToPredatorUntilYourUnlock: () => ({ ...F('control', { of: 'card', to: 'predator' }), more: true }),   // Parmenides: "until your next unlock phase", and it is not the one who controls him then
  TorporMassacre: (v, c) => { const all = { do: 'burn', to: { kind: 'vampire', torpor: true, n: 'all' } }; return { fx: [{ do: 'burn', to: 'card' }], or: [{ fx: [{ do: 'burn', to: { kind: 'vampire', torpor: true }, opt: true }] }, { fx: [{ do: 'lock', to: { kind: 'ally', side: 'mine', ready: true, breeds: ['werewolf'] } }, all] }, { fx: [{ ...all, pay: { discard: 1, discardOf: { named: c.card.name } } }] }] }; },   // White Nights Massacre
  UserTakesThisCard: () => F('control', { of: 'card', to: 'me' }),   // Powerbase: Zürich

  // ---- cards ----
  ExchangeForAnarchCard: () => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'ash' }, { do: 'put', n: 1, of: { kind: 'card', sects: ['Anarch'] }, from: 'ash', to: 'hand' }] }),   // Garibaldi-Meucci Museum
  StoreTopCards: (v, c) => c.on === 'play' ? { ...F('put', { n: v, of: 'card', from: 'library', to: 'card', down: true }), ...LOOK } : F('put', { n: v, of: 'card', from: 'library', to: 'card' }),   // Shilmulo Tarot: the later cards are not said to lie face down
  StoreFromOwnHand: () => ({ ...F('put', { n: 1, of: { kind: 'card' }, from: 'hand', to: 'card', down: true }), ...LOOK }),   // Storage Annex
  SwapPickedWithStored: () => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'card' }, { do: 'put', n: 1, of: 'the card on this card', from: 'card', to: 'hand' }] }),   // Storage Annex
  StoreFromPreyAsh: () => ({ aim: { kind: 'library', where: 'ash', side: 'prey' }, ...F('put', { of: 'aim', from: 'ash', to: 'card', down: true }), ...LOOK }),   // The Erciyes Fragments
  StoredRemovedWhenBurned: { then: { when: 'leave', if: [{ text: 'the card played from here is burned' }], fx: [{ do: 'put', of: 'that card', to: 'game' }] } },   // The Erciyes Fragments
  AshCardToHandNamed: (v, c) => fromAsh(c, 1, { kind: 'card' }, { to: 'hand' }),   // The Sargon Fragment
  AllyFromAshLocked: (v, c) => { const p = fromAsh(c, 1, { kind: 'ally', any: [{ clans: ['Hecata'] }, { disc: 'obl' }] }, { to: 'ready', with: { life: 'start' } }); return Object.assign(p, { fx: [p.fx, { do: 'lock', to: p.fx.of === 'aim' ? 'aim' : { kind: 'ally', left: 'the ally that was moved' } }] }); },   // Hel-Blá
  RaiseNamedAllyFromAsh: v => F('put', { n: 1, of: { kind: 'ally', named: v }, from: 'ash', to: 'ready', with: { life: 2 } }),   // Emerald Legionnaire
  RaiseAllyWhenEmpty: { then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }, { do: 'put', n: 1, of: { kind: 'ally', breeds: ['wraith', 'zombie'] }, from: 'ash', to: 'ready', with: { life: 'start' } }] } },   // Split the Veil
  SearchPutInPlayUpToX: v => places([v.vampire ? 'crypt' : 'library', 'ash'], { do: 'put', n: 1, of: v.vampire ? { kind: 'vampire', notwords: ['scarce'], left: 'with capacity X or less' } : { any: [{ kind: 'ally' }, { kind: 'retainer' }, { kind: 'equipment' }], left: 'costing X or less' }, to: v.vampire ? 'ready' : 'play', with: v.vampire ? { blood: 0 } : { life: 'start' } }),   // Summon History
  SearchMageAlly: () => places(['library', 'hand'], { do: 'put', n: 1, of: { kind: 'ally', breeds: ['mage'], left: 'he could play' }, to: 'play', with: { life: 'start' }, paid: 'cost' }),   // Antonio d'Erlette: "he could play" are the requirements, and its cost is paid
  HandToBottomX: () => F('put', { n: 'X', of: { kind: 'card' }, from: 'hand', to: 'library', place: 'bottom' }),   // Nehemiah
  ShuffleHandDrawUp: () => F('put', { n: 'all', of: { kind: 'card' }, from: 'hand', to: 'library', place: 'shuffled' }),   // Nicomedes
  ExtraDrawPerReplacementThisCombat: () => { const q = { for: 'combat', if: [{ text: 'each time you replace a card (including when you draw to replace this card)' }] }; return { fx: [{ do: 'draw', n: 1, ...q }, { do: 'discard', n: { per: 'card above your hand size', n: 1 }, to: 'me', ...q }] }; },   // Infernal Pursuit
  OpponentOpenHandThisCombat: () => F('show', { of: 'hand', from: SEAT.foe, to: 'each', for: 'combat' }),   // Aura Reading
  BarCanceledThisTurn: () => F('cannot', { of: { kind: 'card', left: 'the one that was canceled' }, to: 'each', for: 'turn' }),   // Dark Influences
  RevealTopCard: (v, c) => ({ fx: [{ do: 'show', of: 'library', n: 1, from: 'me', to: 'each' }, { do: 'blood', n: -v.burn, to: c.host, if: [{ text: 'it is a master card' }] }, { do: 'stealth', n: v.stealth, to: c.host, if: [{ text: 'it is no master card' }, { text: 'stealth is needed' }] }] }),   // Gathii [ANK 20231031]
  DrawThenBottom: () => ({ fx: [{ do: 'draw', n: 'X', keep: true }, { do: 'put', n: { per: 'card drawn', n: 1 }, of: { kind: 'card' }, from: 'hand', to: 'library', place: 'bottom' }] }),   // Heart of Nizchetus
  DrawCryptThenRemove: () => ({ fx: [{ do: 'draw', n: 1, from: 'crypt' }, { do: 'put', n: 1, of: 'a crypt card', from: 'uncontrolled', to: 'game' }] }),   // Wider View
  DrawCryptOnEntry: () => F('draw', { n: 1, from: 'crypt', to: 'me' }),   // New Blood
  BurnHostCryptTopOut: (v, c) => ({ fx: [{ do: 'burn', to: c.host }, { do: 'draw', n: 1, from: 'crypt', to: 'me' }] }),   // Tupdog
  RemoveCryptTopAnarch: v => ({ fx: [{ do: 'show', of: 'crypt', n: 1, from: 'me', to: 'each' }, { do: 'put', n: 1, of: 'card', from: 'crypt', to: 'game' }, { do: 'is', a: { sects: ['Anarch'] }, to: { kind: 'vampire', side: 'mine', titled: false }, if: [{ text: 'that card is a ' + v }] }] }),   // Gilbert Duane
  LaibonOrCryptDraw: v => { const no = a => [{ is: { who: 'self', a: { notsects: ['Laibon'], ...a } } }]; return { fx: [{ do: 'draw', n: 1, from: 'crypt', if: [{ is: { who: 'self', a: { sects: ['Laibon'] } } }] }, { do: 'is', a: { sects: ['Laibon'] }, if: no() }, { do: 'unlock', if: no({ clans: v }) }] }; },   // Mozambique Allure
  SoulGemDraw: () => { const it = { kind: 'vampire', left: 'that vampire' }, young = { if: [{ text: 'that vampire is younger' }] }; return { fx: [{ do: 'draw', n: 1, from: 'crypt', to: 'me' }, { do: 'put', of: 'card', to: it, ...young }, { do: 'put', of: 'that vampire', from: 'uncontrolled', to: 'ready', with: { blood: 'full' }, ...young }, { do: 'put', of: 'that vampire', to: 'uncontrolled', if: [{ text: 'that vampire is not younger' }] }, { do: 'burn', to: 'card', if: [{ text: 'that vampire is not younger' }] }] }; },   // Soul Gem of Etrius
  CryptForBloodIfBleedSuccessful: v => F('draw', { n: 1, from: 'crypt', opt: true, pay: { blood: v }, when: 'resolve', if: [{ success: 'bleed' }] }),   // Enthrall
  ActingControllerDiscardsAtRandom: () => ({ fx: [{ do: 'show', of: 'hand', from: SEAT.actor }, { do: 'discard', n: 1, random: true, to: SEAT.actor, opt: true }] }),   // Ilonka
  TargetMethuselahDiscards: v => F('discard', { n: v, to: 'target' }),   // Shroud of Decay
  RemovePreyAshToBurnPool: v => ({ fx: [{ do: 'put', n: v.remove, of: { kind: 'card', side: 'prey', where: 'ash' }, from: 'ash', to: 'game' }, { do: 'pool', n: -v.pool, to: 'prey' }] }),   // Shroud of Decay
  DeferReactionReplacement: () => F('cannot', { of: 'replace', via: { kind: 'card', words: ['reaction'] }, to: 'each', for: 'action' }),   // Consign to Oblivion
  AshRetainersOnActor: (v, c) => (c.L.aim || {}).where === 'ash' ? { aim: { n: { upTo: 'any' } }, fx: { do: 'put', n: 'X', of: 'aim', from: 'ash' }, more: true } : Object.assign(F('put', { n: 'X', of: { kind: 'retainer', breeds: ['animal'], side: 'mine', where: 'ash' }, from: 'ash' }), { more: true }),   // Summon Spirit Beast; more: they are burned when a minion phase ends
  AshEquipmentMovedToActor: (v, c) => { const it = { kind: 'equipment', left: 'that equipment' }; return { fx: [{ do: 'put', ...picked(c, { kind: 'equipment', side: 'others', where: 'ash', unique: raw(c).terms.AnyAshPick.OthersNonLocationEquipment.unique, notwords: ['location'] }), from: 'ash' }, { do: 'counter', n: 3, of: 'pathos', to: it }], then: [{ when: 'unlock', whose: 'mine', fx: [{ do: 'counter', n: -1, of: 'pathos', to: it }] }, { when: 'any', if: [{ text: 'the equipment has no pathos counters' }], fx: [{ do: 'put', of: 'that equipment', to: 'game' }] }] }; },   // Grasp the Ghostly
  AshPickSeatTakesCard: () => Object.assign({ goes: { to: 'seat' } }, F('control', { of: 'card', to: { kind: 'seat', left: 'from whose ash heap the vampire was removed' } })),   // Lifeless Tongues
  AshPickToReady: (v, c) => { const it = pick(c, { kind: 'minion', left: 'that minion' }); return { fx: [{ do: 'put', ...picked(c, { kind: 'minion', side: 'others', where: 'ash', left: 'burned since your last turn' }), from: 'ash', to: 'ready', with: { blood: 1, life: 1 } }].concat(v.lock ? [{ do: 'lock', to: it }] : []) }; },   // Daemonic Possession
  AshToLibraryTopAfterResolution: v => F('put', { of: v.any_played ? 'a card played during this action' : 'the action card used for this action', from: 'ash', to: 'library', place: 'top', opt: true, when: 'after' }),   // Shroudsight
  BlockerControllerDiscardsAtRandomHeld: v => Object.assign(F('discard', { n: v, random: true, to: SEAT.blocker, when: 'blocked', if: [{ blocked: true }] }), { more: true }),   // Truth of Blood: replaced only after the action
  CommandUncontrolled: v => { const it = { kind: 'vampire', left: 'each of them' }; return { fx: [{ do: 'put', n: v.more ? { per: 'X, and one more', n: 1 } : 'X', of: { kind: 'vampire', side: 'mine', younger: true, where: 'uncontrolled' }, from: 'uncontrolled', to: 'ready', with: { blood: v.blood } }, { do: 'must', of: 'bleed', to: it }], then: { when: 'any', if: [{ text: 'one of them bleeds successfully, or all that can bleed have' }], fx: [{ do: 'put', of: it, to: 'crypt', place: 'bottom' }] } }; },   // Chain of Command
  BurnTopCardByDiscipline: v => ({ fx: [{ do: 'put', n: 1, of: 'card', from: 'library', to: 'ash' }, { do: 'stealth', n: v.stealth, if: [{ text: 'the burned card requires Obfuscate [obf]' }] }, { do: 'blood', n: -v.burn, if: [{ text: 'the burned card does not require Obfuscate [obf]' }] }] }),   // Tusk, The Talebearer
  DiscardUpToIfSuccessful: v => F('discard', { n: { upTo: v }, when: 'after', if: [{ success: true }] }),   // High Aye
  DrawAfterOthers: v => ({ fx: [{ do: 'draw', n: v.n }].concat(v.may_top ? [{ do: 'put', n: { upTo: 'any' }, of: { kind: 'card', left: 'of those you discard this way' }, to: 'library', place: 'top', opt: true }] : []) }),   // Pandora's Whisper
  EachOtherMayDraw: v => F('draw', { n: v, to: { kind: 'seat', side: 'others', n: 'all' }, opt: true }),   // Pandora's Whisper
  EquipFirstWeaponFound: v => { const it = { kind: 'equipment', words: ['weapon'], left: 'that weapon' }; return { fx: [{ do: 'put', n: 1, of: { kind: 'equipment', words: ['weapon'], left: 'the first you find' }, from: 'library' }, v.shuffle_back ? { do: 'put', of: it, to: 'library', place: 'shuffled', when: 'combatEnd' } : { do: 'burn', to: it, when: 'combatEnd' }] }; },   // Horrid Reality
  EquipFromHandOnEntry: () => F('put', { n: 1, of: { kind: 'equipment', words: ['weapon'] }, from: 'hand', to: 'card', opt: true }, PAID),   // Jack Dawson
  NamedAshVampireTo: (v, c) => ({ fx: [{ do: 'put', ...picked(c, { kind: 'vampire', side: 'mine', where: 'ash' }), from: 'ash', to: v.ready_blood ? 'ready' : 'uncontrolled', ...(v.ready_blood ? { with: { blood: v.ready_blood } } : {}) }] }),   // Possession
  LookAtLibraryTopPerGehenna: () => F('show', { of: 'library', n: { per: 'Gehenna card in play', n: 1 }, from: 'me' }),   // Reverend Adams
  PeekCardControllersHand: () => F('show', { of: 'hand', from: { kind: 'seat', left: 'who controls this card' } }),   // Lifeless Tongues
  SearchEquipOntoTarget: (v, c) => F('put', { n: 1, of: Object.assign(cards(v, c), { kind: 'equipment', notwords: ['location'] }), from: 'library', to: 'aim' }),   // Bauble
  SearchLibraryToTop: (v, c) => seen(F('put', { n: 1, of: cards(v, c), from: 'library', to: 'library', place: 'top' })),   // Scarlet Lore
  ShowHandButOne: v => F('show', { of: 'hand', n: { per: 'card in that hand but one', n: 1 }, from: v.every ? 'each' : 'aim', by: v.every ? 'each' : 'aim' }),   // Celestial Harmony: "selects all but one of the cards in his or her hand and shows them to you"
  StoreActionCardOnActor: () => ({ fx: [{ do: 'put', of: 'the political action card that was played', from: 'ash', down: true }, { do: 'play', of: { kind: 'card', left: 'that card' }, from: 'self' }] }),   // Echo of Harmonies
  StoreOneFromHand: (v, c) => ({ ...F('put', { n: 1, of: cards(v, c), from: 'hand', to: 'card', down: true }), ...LOOK }),   // Persistent Echo
  StoreOneFromHandPaid: (v, c) => F('put', { n: 1, of: cards(v, c), from: 'hand', to: 'card', paid: 'cost' }),   // Inscription
  SearchEquipFree: (v, c) => ({ act: 'equip', fx: [{ do: 'put', n: 1, of: Object.assign(cards(v, c), { kind: 'equipment' }), from: 'library', ...PAID }, { do: 'cost', set: 0, of: 'that equipment' }] }),   // Lambach: "at no cost"
  TargetDiscardsNamed: v => ({ fx: [{ do: 'discard', n: 1, of: { kind: 'card', named: 'picked' }, to: 'aim' }].concat(v.then ? [{ do: 'pool', n: -v.then[1], to: 'aim', opt: true, pay: { blood: v.then[0] }, if: [{ text: 'your prey discards a copy' }] }] : []) }),   // Precision
  TargetSeatDiscardsAtRandomBurnsTop: v => ({ fx: [{ do: 'discard', n: v.n, random: true, to: 'aim' }].concat(v.burn ? [{ do: 'put', n: v.burn, of: { kind: 'card', side: 'chosen' }, from: 'library', to: 'ash' }] : []) }),   // Feline Saboteur
  ActionCardToLibraryShuffled: () => F('put', { of: 'the action card that was played', from: 'ash', to: 'library', place: 'shuffled' }),   // Epikasta Rigatos
  ActorDiscardsXAtRandom: () => F('discard', { n: 'X', random: true }),   // Eruption of Vitae
  ActorLooksAtLibraryTop: v => F('show', { of: 'library', n: v, from: 'me' }),   // Augur
  AshCardOfToLibraryTop: (v, c) => fromAsh(c, 1, cards(v, c), { to: 'library', place: 'top' }),   // Scarlet Lore
  AshCardToHandOnSuccess: (v, c) => F('put', { n: 1, of: Object.assign(cards(v, c), { kind: 'library' }), from: 'ash', to: 'hand', opt: true, when: 'after', if: [{ success: true }] }),   // Tye Cooper
  AshEquipmentToActor: (v, c) => { const it = pick(c, { kind: 'equipment', left: 'that card' }), mine = side => ({ if: [{ is: { who: 'aim', a: { side } } }] }); return { fx: [{ do: 'put', ...picked(c, { kind: 'equipment', unique: false, where: 'ash' }), from: 'ash', paid: 'cost' }, { do: 'cost', n: { per: '2 it costs, rounded up', n: -1 }, of: it, ...mine('mine') }, { do: 'cost', set: 0, of: it, ...mine('others') }] }; },   // Kiss of Lachesis
  AshRetainerOntoTarget: v => { const it = { kind: 'retainer', left: 'that retainer' }; return { fx: [{ do: 'put', n: 1, of: { kind: 'retainer', side: 'mine', where: 'ash' }, from: 'ash', to: 'aim' }, { do: 'counter', n: v, of: 'pathos', to: it }], then: [{ when: 'unlock', whose: 'mine', fx: [{ do: 'counter', n: -1, of: 'pathos', to: it }] }, { when: 'any', if: [{ text: 'the retainer has no pathos counters' }], fx: [{ do: 'put', of: 'that retainer', to: 'game' }] }] }; },   // Ambrosius, The Ferryman
  AshVampireToReadyWithActorBlood: (v, c) => ({ fx: [{ do: 'put', ...picked(c, { kind: 'vampire', unique: true, where: 'ash' }), from: 'ash', to: 'ready' }, { do: 'move', of: 'blood', n: { upTo: 'any' }, from: 'self', to: pick(c, { kind: 'vampire', left: 'that vampire' }) }] }),   // The Eternal Mask
  AshVampireToUncontrolled: (v, c) => fromAsh(c, 1, { kind: 'vampire' }, { to: 'uncontrolled' }),   // Hand of Conrad
  BledDiscardsFromLibraryTop: v => F('put', { n: 1, of: { kind: 'card', side: 'target', words: ['action'], left: 'that can be used to bleed, one of those ' + v.n }, from: 'library', to: 'ash' }),   // Scrying of Secrets
  BlockerControllerOpenHand: () => F('show', { of: 'hand', from: SEAT.blocker, to: 'each', for: 'combat' }),   // Fleurdumal
  BurnBledLibraryPerPoolLost: () => F('put', { n: { per: 'pool the bleed made them lose', n: 1 }, of: { kind: 'card', side: 'target' }, from: 'library', to: 'ash' }),   // Dirty Little Secrets
  BurnOwnLibraryTopBurnSelfIf: () => ({ fx: [{ do: 'put', n: 1, of: 'card', from: 'library', to: 'ash' }, { do: 'burn', to: 'card', if: [{ text: 'the card you burned is a master card' }] }] }),   // Glass Walker Pact
  BurnPreyLibraryTop: v => F('put', { n: v, of: { kind: 'card', side: 'prey' }, from: 'library', to: 'ash' }),   // The Slaughterhouse
  DisciplineMastersOnEntry: (v, c) => F('put', { n: { upTo: v }, of: Object.assign(cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), { left: 'from your hand, ash heap and/or library' }), to: 'card' }),   // Seterpenre
  DiscardFromAllHands: { fx: [{ do: 'show', of: 'hand', from: 'each' }, { do: 'discard', n: 1, of: 'a card of your choice from among all those hands', to: { kind: 'seat', left: 'whose card you choose' } }] },   // Vaticination
  DiscardOwnHandReplaced: { fx: [{ do: 'discard', n: 'all' }, { do: 'draw', n: { per: 'card discarded this way', n: 1 } }] },   // Deal with the Devil
  DiscardRandomReplaceFromAsh: { fx: [{ do: 'discard', n: 1, random: true }, { do: 'put', n: 1, of: { kind: 'library', left: 'another one than the card you discarded' }, from: 'ash', to: 'hand' }] },   // Lady Constancia: in place of the draw
  DiscardUpToFromTargetHand: (v, c) => ({ fx: [{ do: 'show', of: 'hand', from: 'aim' }, { do: 'discard', n: { upTo: v[0] }, of: cards(v[1], c), to: 'aim' }] }),   // Alicia Barrows
  DrawCryptBloodIfBlackHand: v => ({ fx: [{ do: 'draw', n: 1, from: 'crypt' }, { do: 'show', of: 'that card', to: 'each' }, { do: 'blood', n: v, to: { kind: 'vampire', left: 'that vampire' }, if: [{ text: 'it is a Black Hand vampire' }] }] }),   // Recruitment Exercise
  DrawIfReferendumPasses: () => F('draw', { n: 1, opt: true, when: 'after', if: [{ passed: true }] }),   // Deadly Secrets
  DrawThenHandCardAway: () => { const q = { do: 'put', n: 1, of: { kind: 'card' }, from: 'hand' }; return { fx: [{ do: 'draw', n: 1 }], or: [{ fx: [{ ...q, to: 'ash' }] }, { fx: [{ ...q, to: 'library', place: 'top' }] }] }; },   // Aisata Swanou
  DrawThenHandToTop: v => ({ fx: [{ do: 'draw', n: v, keep: true }, { do: 'put', n: v, of: { kind: 'card' }, from: 'hand', to: 'library', place: 'top' }] }),   // Hourglass of the Mind
  DrawUpToThenDiscardDown: v => F('draw', { n: { upTo: v } }),   // La Viuda Blanca
  EachCryptTopPick: { fx: [{ do: 'draw', n: 1, of: 'one of the top 3 cards', from: 'crypt', to: 'each' }, { do: 'put', of: 'the others of those cards', from: 'crypt', to: 'crypt', place: 'bottom' }] },   // Porto de Santos
  EachMethuselahDiscardsThenDrawsUp: v => ({ fx: [{ do: 'discard', n: v, to: 'each' }, { do: 'draw', n: { per: 'card below their hand size', n: 1 }, to: 'each' }] }),   // Lupine Assault
  EachOtherDiscardsAtRandom: v => F('discard', { n: v, random: true, to: { kind: 'seat', side: 'others', n: 'all' } }),   // Border Skirmish
  EmployFromOwnAsh: (v, c) => Object.assign(fromAsh(c, 1, Object.assign(cards(v, c), { kind: 'retainer' }), PAID), { act: 'employ' }),   // Patrizia Giovanni, Collector of Secrets
  EquipFromAnyAsh: (v, c) => { const p = fromAsh(c, 1, { kind: 'equipment', notwords: ['location'], side: 'any' }, PAID); return Object.assign(p, { fx: [p.fx, { do: 'cost', n: 1, of: 'that card', pay: { pool: 1 }, if: [{ text: 'it is in your own ash heap' }] }, { do: 'cost', n: -1, of: 'that card', if: [{ text: "it is in another Methuselah's ash heap" }] }] }); },   // Filchware's Pawn Shop
  ExchangeRandomHandForNamedAsh: { fx: [{ do: 'put', n: 1, of: { kind: 'card', side: 'target' }, from: 'hand', to: 'ash', random: true }, { do: 'put', n: 1, of: { kind: 'library', side: 'target' }, from: 'ash', to: 'hand' }] },   // Imogen
  FetchHeldOntoTarget: (v, c) => ({ or: v.map(x => ({ fx: [{ do: 'put', n: 1, of: Object.assign(cards(x, c), { left: 'from your hand or library' }), to: 'aim', opt: true }] })), more: true }),   // Static Virtue: one of each for every 2 capacity above 4, when the Laibon has just been influenced
  HandSeenByReadyClanControllers: v => ({ _who: { is: 'seat', left: 'who controls a ready ' + v }, fx: { do: 'show', of: 'hand', from: 'me', opt: true } }),   // Informant
  HiresOnSuccessX: () => F('put', { n: 'X', opt: true, of: { any: [{ kind: 'ally' }, { kind: 'retainer' }] }, from: 'hand', to: 'play', when: 'after', if: [{ success: true }] }, PAID),   // Zhenga: "up to X additional allies and retainers"
  HostControllerBurnsLibraryTop: v => F('put', { n: v, of: { kind: 'card', side: 'bearer' }, from: 'library', to: 'ash' }),   // Condemnation: Betrayed
  IncomingCopyBurns: { holds: { fx: [{ do: 'cannot', of: 'contest', to: 'card' }] }, then: { when: 'any', if: [{ text: 'a card would contest this location' }], fx: [{ do: 'burn', to: { kind: 'card', left: 'that card' } }] } },   // San Nicolás de los Servitas
  LoadGunFromStore: () => F('play', { of: { kind: 'card', words: ['ammo'] }, from: 'card' }),   // Magazine: "as if it were played from your hand"
  LockTargetMergeFromCrypt: () => ({ fx: [{ do: 'lock', to: 'aim' }, { do: 'put', n: 1, of: { kind: 'vampire', left: 'the advancement card of that vampire, or the base vampire if an advancement was chosen' }, from: 'crypt', to: 'aim' }] }),   // Gift of Experience
  LookAtPreyUncontrolled: () => F('show', { of: 'uncontrolled', n: 1, from: 'prey' }),   // Harrod
  LookAtTargetSeatUncontrolled: () => F('show', { of: 'uncontrolled', n: 1, from: 'aim' }),   // Nosferatu Hosting
  LookAtRandomPredatorHandMayExchange: () => { const it = { opt: true, pay: { blood: 1 } }; return { fx: [{ do: 'show', of: 'hand', n: 1, from: 'predator', random: true }, { do: 'put', of: 'that card', from: 'hand', to: 'ash', ...it }, { do: 'put', n: 1, of: { kind: 'card', side: 'predator', where: 'ash' }, from: 'ash', to: 'hand', ...it }] }; },   // Jara Drory: one price for the two
  LookAtTargetLibraryTop: v => F('show', { of: 'library', n: v, from: 'aim' }),   // Thin-Blooded Seer
  LookAtTargetLibraryTopBurnOne: v => ({ fx: [{ do: 'show', of: 'library', n: v, from: 'aim' }, { do: 'put', n: 1, of: { kind: 'card', left: 'one of those cards' }, from: 'library', to: 'ash', opt: true }] }),   // Tapestry of Blood
  LookTopRevealIfNoDisciplineMayPeek: () => { const no = { if: [{ text: 'that card does not require a Discipline' }] }; return { fx: [{ do: 'show', of: 'library', n: 1, from: 'aim' }, { do: 'show', of: 'that card', to: 'each', ...no }, { do: 'show', of: 'hand', from: 'aim', opt: true, pay: { blood: 1 }, ...no }] }; },   // Reliquary: Biague
  LookTopTakeToHand: v => ({ fx: [{ do: 'show', of: 'library', n: { upTo: v.look }, from: 'me' }, { do: 'put', n: { upTo: v.take }, of: { kind: 'card', left: 'of those cards' }, from: 'library', to: 'hand' }] }),   // Scrounging
  MayBottomLookedForBlood: v => F('put', { of: 'that card', from: 'library', to: 'library', place: 'bottom', opt: true, pay: { blood: v } }),   // Kurt Densch
  MayBurnLookedMaster: v => F('put', { n: 1, of: { kind: 'card', side: 'whose', left: 'that card' }, from: 'library', to: 'ash', opt: true, pay: { blood: v }, if: [{ text: 'it is a master card' }] }),   // Weirding Stone
  MayLockForDisciplineSearch: (v, c) => ({ use: { who: { is: 'you' }, when: c.L.when, ...(c.L.if ? { if: c.L.if } : {}), price: { lock: true }, aim: { kind: 'vampire', side: 'mine', ready: true }, fx: [{ do: 'blood', n: v.blood, to: 'aim' }], ...places(['library', 'ash', 'hand'], { do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), to: 'aim' }) } }),   // Path of Death and the Soul
  MayLockToDiscardLooked: () => F('put', { n: 1, of: { kind: 'card', side: 'target', left: 'that card' }, from: 'library', to: 'ash', opt: true, pay: { lock: true } }),   // Courier
  MaySecondCopyFromHandOrAsh: (v, c) => places(['hand', 'ash'], { do: 'put', n: 1, of: { kind: 'card', named: c.card.name }, opt: true, when: 'after', if: [{ success: true }, { text: 'this one was equipped from your hand' }] }),   // Dagger
  MergeWithAdvanced: () => places(['crypt', 'uncontrolled', 'ash'], { do: 'put', n: 1, of: { kind: 'vampire', words: ['advanced'], left: 'his or her advanced version' }, to: 'self' }),   // Epiphany
  NamedAshCardsToLibraryShuffled: (v, c) => fromAsh(c, { upTo: v }, { kind: 'card' }, { to: 'library', place: 'shuffled' }),   // Pochtli
  OpposingControllerDiscardsAtRandomHeld: v => Object.assign(F('discard', { n: v, random: true, to: SEAT.foe }), { more: true }),   // Masque of Judas: replaced only after combat
  OpposingControllerDiscardsChosen: () => F('discard', { n: 1, of: 'a card of your choice', to: SEAT.foe }),   // Lessons in the Steel
  OpposingDiscardsAtRandomEachRound: v => F('discard', { n: v, random: true, to: SEAT.foe, when: 'strike', for: 'combat' }),   // Fear of the Void Below
  PeekBledHand: () => F('show', { of: 'hand', from: 'target' }),   // Patterns in the Chaos
  PeekEachHandThisTurn: () => F('show', { of: 'hand', from: 'each', for: 'turn' }),   // Pulse of the Canaille
  PeekEdgeLoserHand: () => F('show', { of: 'hand', from: { kind: 'seat', left: 'who lost the Edge' }, opt: true }),   // Sennadurek
  PeekHandsOfReadyClan: v => F('show', { of: 'hand', from: { kind: 'seat', n: 'all', left: 'who controls a ready ' + v } }),   // The Baron
  PeekNeighborHands: () => F('show', { of: 'hand', from: { kind: 'seat', side: 'beside', n: 'all' } }),   // Augur
  PlayCombatFromAsh: () => ({ fx: [{ do: 'play', of: { kind: 'card', words: ['combat'] }, from: 'ash' }, { do: 'put', of: 'that card', to: 'game', if: [{ text: 'it would be burned' }] }] }),   // Spiritual Guidance
  PlayCombatFromOpposingAsh: () => F('play', { of: { kind: 'card', words: ['combat'], side: 'foe', where: 'ash' }, from: 'ash', as: { left: 'with the basic level of the Disciplines it requires' } }),   // Reality Mirror
  PlayFirstLibraryAim: () => F('play', { of: { kind: 'card', words: ['aim'], left: 'the first you find' }, from: 'library' }),   // Mikael Birkholm
  PlayStrikeFromHandAsRanged: v => F('play', { of: { kind: 'card', words: ['strike'], disc: v, left: 'not a ranged one' }, from: 'hand', as: { left: 'a ranged strike' } }),   // Blood of the Cobra
  PlayedCardToHandIfSuccessful: () => F('put', { n: 1, of: { kind: 'card', left: 'played by this vampire during this action' }, from: 'ash', to: 'hand', when: 'after', if: [{ success: true }] }),   // The Art of Memory
  PreyAshToLibraryTop: () => ({ _who: { is: 'seat', side: 'prey' }, fx: { do: 'put', n: 1, of: { kind: 'library', side: 'prey', where: 'ash' }, from: 'ash', to: 'library', place: 'top', opt: true } }),   // Schuyler: "your prey can"
  RandomTargetHandCardOntoActor: { fx: [{ do: 'show', of: 'hand', n: 1, from: 'aim', random: true }, { do: 'put', of: 'that card', from: 'hand', to: 'self', if: [{ text: 'it is an equipment or retainer card' }] }] },   // Darius Styx: its requirements and cost are ignored, so it is not `paid`
  RemoveBledCryptTop: () => F('put', { n: 1, of: { kind: 'card', side: 'target' }, from: 'crypt', to: 'game' }),   // Innocent Bystander
  RemoveNamedFromPreyAsh: v => ({ fx: [{ do: 'put', n: v.copies, of: { kind: 'card', side: 'prey', where: 'ash', named: 'picked' }, from: 'ash', to: 'game' }, { do: 'pool', n: -v.pool, to: 'prey', if: [{ text: 'all ' + v.copies + ' were removed' }] }] }),   // Victim of Habit
  ResolvedModifierToHand: v => F('put', { of: { kind: 'card', words: ['action modifier'], disc: v, left: 'that card' }, from: 'ash', to: 'hand' }),   // Permanency
  ReturnsHostCardToHand: { then: { when: 'leave', if: [{ text: 'the attached card would be burned' }], fx: [{ do: 'put', of: 'the attached card', to: 'hand' }] } },   // Permanency: "instead"
  RevealCryptTopVoteIfOlder: { fx: [{ do: 'show', of: 'crypt', n: 1, from: 'me', to: 'each' }, { do: 'put', of: 'that card', from: 'crypt', to: 'crypt', place: 'bottom' }, { do: 'votes', n: 1, if: [{ text: 'that card is an older vampire' }] }] },   // Tubarão
  RevealOwnHandToAll: () => F('show', { of: 'hand', from: 'me', to: 'each' }),   // Prophecies of Gehenna
  RevealPreyCryptTopBands: v => { const cost = t => ({ if: [{ text: 'its cost is ' + t }] }); return { fx: [{ do: 'show', of: 'crypt', n: 1, from: 'prey', to: 'each' }, { do: 'blood', n: -v.clan_burn, if: [{ text: 'that card is a ' + v.clan }] }, { do: 'blood', n: v.low_gain, ...cost('below ' + v.low_below) }, { do: 'unlock', ...cost('from ' + v.low_below + ' to ' + v.high_above) }, { do: 'blood', n: -v.high_burn, ...cost('above ' + v.high_above) }], more: true }; },   // The Portrait: from 7 to 10, it bleeds your prey as well
  RevealTopCancels: (v, c) => { const it = { if: [{ text: 'the revealed card also requires Blood Sorcery [tha]' }] }; return { fx: [{ do: 'show', of: 'library', n: 1, from: 'me', to: 'each' }, { do: 'cancel', of: 'card', ...it }, { do: 'blood', n: -v.burn, to: c.host, ...it }] }; },   // Andrew Stuart
  RevealTopForCopy: v => { const it = { if: [{ text: 'another copy of the same card is revealed' }] }; return { fx: [{ do: 'show', of: 'library', n: v.n, from: SEAT.foe, to: 'each' }, { do: 'cancel', of: 'card', ...it }, { do: 'damage', env: true, n: v.damage, unpreventable: true, to: 'foe', ...it }, { do: 'put', of: { kind: 'card', left: 'all revealed copies' }, from: 'library', to: 'ash', ...it }] }; },   // Botched Move
  SearchArchetypeOntoActor: (v, c) => ({ price: { pool: 'X', xIs: 'the number of copies of that card on minions you control', late: true }, fx: [{ do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Archetype' }], c), from: 'library', ...PAID }, { do: 'blood', n: 1 }] }),   // Guide and Mentor
  SearchDisciplineMasterOntoActor: (v, c) => F('put', { n: 1, of: Object.assign(cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), { left: v.join(' or ').replace(' or ', ', ') }), from: 'library' }),   // Lord Ashton
  SearchEquipForTarget: () => places(['library', 'hand'], { do: 'put', n: 1, of: { kind: 'equipment' }, to: 'aim', ...PAID }),   // Moise Kasavubu
  SearchLibraryOnEntry: (v, c) => ({ fx: [{ ...SEEN, opt: true }, { do: 'put', n: 1, of: cards(v.filter, c), from: 'library', to: 'hand', opt: true }] }),   // Porphyrion
  SearchLibraryToHandOrHavenOnActor: seen({ or: [{ fx: [{ do: 'put', n: 1, of: { kind: 'location' }, from: 'library', to: 'hand' }] }, { fx: [{ do: 'put', n: 1, of: { kind: 'location', words: ['haven'] }, from: 'library', ...PAID }] }] }),   // Goblinism
  SearchLibraryToResearch: v => F('put', { n: v, of: { kind: 'card' }, from: 'library', to: { left: 'your research area' }, down: true }),   // Research
  SearchPutInPlayPaid: (v, c) => Object.assign(F('put', { n: 1, of: { any: v.map(x => cards(x, c)) }, from: 'library', to: 'play', paid: 'cost' })),   // Bindusara, Historian of the Kindred: the cost is paid, the requirements are not asked for [advanced:1.6.3]
  SearchRecruit: () => ({ act: 'recruit', fx: [{ do: 'put', n: 1, of: { kind: 'ally' }, from: 'library', to: 'play', ...PAID }] }),   // The Summoning
  ShuffleAshIntoLibraryUpTo: (v, c) => fromAsh(c, { upTo: v }, { kind: 'card' }, { to: 'library', place: 'shuffled' }),   // Summon Soul
  ShuffleLibraryTop: { more: true },   // Anatole, Prophet of Gehenna: only those five are shuffled
  StoreFromOwnAsh: () => F('put', { n: 1, of: { kind: 'library', side: 'mine', where: 'ash' }, from: 'ash', to: 'card', down: true }),   // Maabara
  StorePickedOnHost: { fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'card', down: true }], ...LOOK, holds: { fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', to: 'card' }] } },   // Hukros: "as if from your hand"
  StoredToLibraryTop: () => F('put', { n: 1, of: { kind: 'card' }, from: 'card', to: 'library', place: 'top' }),   // Maabara
  SudarioRefraction: { fx: [{ do: 'put', of: 'aim', from: 'ash', to: 'library', place: 'top' }, { do: 'discard', n: 3, random: true }] },   // Sudario Refraction
  UsesStoredCard: { use: { who: { is: 'card' }, when: 'combat', lim: { n: 1, per: 'combat' }, fx: [{ do: 'play', of: { kind: 'card', words: ['combat'] }, from: 'card', as: { kind: 'vampire', left: 'with the basic level of the Disciplines it requires' } }] } },   // Shadow Court Satyr

  // ---- the action ----
  TargetActsInCombat: { fx: [{ do: 'lock', to: 'aim' }, { do: 'is', a: { acting: true }, to: 'aim', for: 'combat' }] },   // Deep Song: "considered the acting minion during that combat"
  AlliesCannotBlockUnless: v => F('cannot', { of: 'block', to: { kind: 'ally', none: [{ breeds: [v.toLowerCase()] }] }, for: 'action' }),   // Force of Personality
  MayJoinCombat: () => F('fight', { to: 'foe' }),   // Marie-Pierre
  CancelShield: { then: { when: 'asPlayed', if: [{ text: "a card is played that would cancel another Methuselah's minion card as it is played" }], fx: [{ do: 'cancel', of: 'card', free: true }, { do: 'burn', to: 'card' }], _more: true } },   // Dark Influences
  NoEdgeThisAction: () => ({ fx: [{ do: 'cannot', of: 'gain edge', to: 'me', for: 'action' }, { do: 'control', of: 'edge', to: 'nobody', for: 'action', if: [{ text: 'you would get the Edge' }] }] }),   // Leverage: "it is burned instead"
  BlockToll: v => F('cost', { n: v, of: 'attempt', pay: { blood: v, life: v }, to: { kind: 'minion' }, for: 'action' }),   // Unthinkable Humiliation
  BlockTollBlood: v => F('cost', { n: v, of: 'attempt', pay: { blood: v }, to: { kind: 'minion' }, for: 'action' }),   // Seeds of Terror: an ally has no blood to burn
  NextReactionCosts: v => F('cost', { n: v, of: 'the next reaction card', pay: { blood: v, life: v }, to: { kind: 'minion' }, for: 'action' }),   // Unleashing the Bestial Soul
  FailBlockForCorruption: () => { const q = { opt: true, if: [{ text: 'you burn 1 of your corruption counters from the blocking minion' }], lim: { n: 1, per: 'action' } }; return { fx: [{ do: 'cancel', of: 'attempt', ...q }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action', ...q }] }; },   // Enchanting Gaze
  EndActionIfBlocked: () => ({ fx: [{ do: 'lock', to: 'blocker', when: 'blocked', if: [{ blocked: true }] }, { ...STOP('ended'), when: 'blocked', if: [{ blocked: true }] }] }),   // Mirror Walk
  ActingNoCombatCardsRequiring: v => F('cannot', { of: { kind: 'card', words: ['combat'], disc: discs(v) }, to: 'actor', for: 'action' }),   // Valerius Maior, Hell's Fool
  AttemptFailsBarSeat: () => ({ fx: [{ do: 'cancel', of: 'attempt' }, { do: 'cannot', of: 'block', to: { kind: 'minion', side: 'blocker' }, for: 'action' }] }),   // Crocodile's Tongue
  AnimalBoostIfSuccessful: v => { const it = { left: 'the animal this action recruits or employs' }, q = { when: 'after', if: [{ success: true }] }; return { fx: [{ do: 'strength', n: v.n, to: { kind: 'ally', ...it }, for: 'play', ...q }, { do: 'damage', n: v.n, from: { kind: 'retainer', ...it }, to: 'foe', for: 'play', ...q }].concat(v.life ? [{ do: 'life', n: v.life, to: it, ...q }] : []) }; },   // Tainted Spring
  BarCanceledForActorThisAction: (v, c) => F('cannot', { of: { kind: 'card', left: 'the one that was canceled' }, to: c.actor === 'ReactingMinion' ? 'actor' : 'foe', for: 'action' }),   // Shape Mastery
  BarSameActionForOwnVampires: () => F('cannot', { of: 'again', to: { kind: 'vampire', side: 'mine' }, for: 'turn' }),   // Red Herring
  BlockedActionSucceedsForBlocker: () => ({ fx: [{ do: 'control', of: 'the retainer or ally of that action', to: 'me' }, { do: 'cancel', of: 'combat' }], more: true }),   // Set's Call: the action succeeds, its cost is paid
  FailsIntoCombatWithActor: () => ({ fx: [STOP('failed'), { do: 'fight', to: 'actor' }] }),   // Ensconced
  FollowActing: v => ({ fx: [{ do: 'lock' }, { do: 'fight', to: 'actor' }, { do: v.maneuver ? 'maneuver' : 'press', n: 1, opt: true, for: 'combat' }] }),   // Follow the Blood
  OwnMinionsCannotBleedThisTurn: () => F('cannot', { of: 'bleed', to: { kind: 'minion', side: 'mine', n: 'all' }, for: 'turn' }),   // Enticement
  PerfectClarity: v => ({ fx: [{ do: 'cannot', of: 'target', from: { kind: 'card', words: ['reaction'], disc: ['dom', 'pre'] }, for: 'action' }].concat(v.superior ? [{ do: 'cannot', of: { kind: 'card', disc: ['dom', 'pre'] }, to: 'foe', for: 'action' }] : []) }),   // Perfect Clarity
  SidelineTargetThisTurn: { fx: [{ do: 'cannot', of: 'fight', to: 'aim', for: 'turn' }, { do: 'cannot', of: 'act', to: 'aim', for: 'turn' }, { do: 'cannot', of: 'block', to: 'aim', for: 'turn' }], more: true },   // Heaven's Gate
  TakeOverAction: { fx: [{ do: 'unlock', to: 'actor' }, { do: 'lock' }], more: true },   // Mask of a Thousand Faces: this vampire is the acting minion now
  TargetNoReactionsOrPowers: () => F('cannot', { of: 'react', to: 'aim', for: 'action' }),   // Psalm of the Damned
  TitledCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'vampire', titled: true }, for: 'action' }),   // Propaganda
  ActingCannotActThisTurn: (v, c) => F('cannot', { of: 'act', for: 'turn' }, actor(c)),   // Mirror's Visage
  AttemptBlockLocked: () => F('attempt'),   // Open Dossier
  AttemptingMayCancel: () => F('cancel', { of: 'attempt', opt: true, if: [{ text: 'the minion attempting to block chooses not to' }] }),   // Burning Touch
  BarBlockersClanThisTurn: () => F('cannot', { of: 'block', to: { kind: 'vampire', left: "of the blocking vampire's clan" }, for: 'turn' }),   // Clan Loyalty: block this acting vampire
  BlockVoided: () => F('goesOn'),   // Lesser Boon
  BlockerNotLockedForBlock: () => F('cannot', { of: 'lock', when: 'blocked', for: 'action' }),   // Minor Irritation
  CancelCombatIfBlocked: () => ({ fx: [{ do: 'cancel', of: 'combat', when: 'blocked', if: [{ blocked: true }] }, { do: 'cannot', of: 'lock', when: 'blocked', to: 'blocker', for: 'action' }] }),   // Ghoul Messenger
  CancelDiablerie: v => ({ fx: [{ do: 'cancel', of: 'the diablerie' }, { do: 'blood', n: -v.diablerist_burns, to: { kind: 'vampire', left: 'the diablerist' } }] }),   // Crimson Fury
  ChooseBlindSpot: () => { const q = { to: 'aim2', for: 'turn', if: [{ is: { who: 'aim', a: { acting: true } } }] }; return { aim2: { side: 'prey', any: [{ kind: 'ally' }, { kind: 'vampire', younger: true }] }, fx: [{ do: 'cannot', of: 'block', ...q }, { do: 'cannot', of: { kind: 'card', words: ['reaction'] }, ...q }] }; },   // Blind Spot
  ClanBlocksItsBurn: v => ({ use: { who: { is: 'minion', open: true, kind: 'vampire', clans: [v] }, when: 'attempt', if: [{ at: 'card' }], fx: [{ do: 'attempt' }] } }),   // Madness Network
  CoinFlipUnblockableOrDamage: v => ({ fx: [{ do: 'cannot', of: 'block', to: { kind: 'minion' }, for: 'action', if: [{ text: 'the coin you flip is heads' }] }, { do: 'damage', n: v, env: true, unpreventable: true, to: 'self', if: [{ text: 'the coin you flip is tails' }] }] }),   // Walk through Arcadia
  EnslaveTargetToActingClan: () => F('is', { a: { words: ['slave'], left: "of this acting vampire's clan" }, to: 'aim' }),   // Reindoctrination
  EndTargetCardHold: { more: true },   // Black Hand Ritual: "do not replace until" is ended
  FailOrFightBond: () => ({ fx: [{ ...STOP('failed'), by: 'actor', opt: true, if: [{ text: 'this block fails' }] }, { do: 'fight', to: 'actor', opt: true, pay: { lockSelf: true }, when: 'after', if: [{ success: true }] }] }),   // Familial Bond
  FailsIntoCombatWithHost: () => ({ fx: [STOP('failed'), { do: 'fight', to: 'actor' }] }),   // Champion
  FailsIntoCombatWithTarget: () => ({ fx: [STOP('ended'), { do: 'lock', to: 'aim' }, { do: 'fight', from: 'aim', to: 'actor' }] }),   // Brujah Frenzy
  HandOffAction: { fx: [{ do: 'put', of: { kind: 'card', side: 'mine', where: 'ash', left: 'any other cards this Osebo played this action' }, from: 'ash', to: 'card' }, { do: 'must', of: 'again', to: 'aim', when: 'after' }], then: { when: 'after', if: [{ text: 'that action is over, or it is not possible' }], fx: [{ do: 'burn', to: 'card' }] } },   // Massassi's Honor
  HostCannotBlockThisAction: () => F('cannot', { of: 'block', to: 'bearer', for: 'action' }),   // Creeping Infection
  HostImmuneToPlayed: () => ({ ...F('cannot', { of: 'be affected by that card' }), more: true }),   // Resilient Mind
  JointAttemptBlock: () => { const won = { if: [{ text: 'the block succeeds' }] }; return { fx: [{ do: 'attempt' }, { do: 'intercept', n: { per: 'intercept of the other vampire', n: 1 } }, { do: 'lock', to: 'aim', ...won }], more: true }; },   // Coterie Tactics: "then you choose one to be the blocking vampire"
  LiftBloodCurse: { more: true },   // Tajdid
  NoActionModifiersRestOfAction: () => F('cannot', { of: { kind: 'card', words: ['action modifier'] }, to: 'each', for: 'action' }),   // Blood Siege
  NoMoreModifiers: () => F('cannot', { of: { kind: 'card', words: ['action modifier'] }, to: 'each', for: 'action' }),   // Approximation of Loyalty
  NoBloodHuntThisAction: () => F('cannot', { of: 'bloodhunt', to: 'each', for: 'action' }),   // Rebirth
  NoGearIntercept: () => ({ ...F('cannot', { of: 'gain intercept from equipment or conviction cards', to: 'each', for: 'action' }), more: true }),   // Din of the Damned
  NoEntryConviction: () => ({ ...F('cannot', { of: 'gain a conviction for entering play', to: 'card' }), more: true }),   // Liz "Ticket312" Thornton
  PicksCannotBlockOrReact: () => ({ fx: ['block', 'react'].map(of => ({ do: 'cannot', of, to: 'aim', for: 'action' })) }),   // Will-o'-the-Wisp
  RedirectBleedToActingPrey: () => ({ fx: [{ do: 'retarget', to: { kind: 'seat', left: "the prey of the acting minion's controller" } }, { do: 'cancel', of: 'the next card that would change the target of this bleed', when: 'asPlayed', for: 'action' }] }),   // Two Wrongs
  SmallMonstersCannotBlock: v => F('cannot', { of: 'block', to: { any: [{ kind: 'vampire', max: v.capacity_below - 1 }, { kind: 'ally', left: 'monsters that cost less than ' + v.ally_pool_below + ' pool' }] }, for: 'action' }),   // Project
  SmallNonInfernalCannotBlock: v => F('cannot', { of: 'block', to: { kind: 'vampire', max: v - 1, notwords: ['infernal'] }, for: 'action' }),   // Notorious Brutality
  StandInIfBlocked: () => { const it = { when: 'blocked', if: [{ blocked: true }] }; return { fx: [{ do: 'cancel', of: 'the block resolution', ...it }, { do: 'lock', to: 'blocker', ...it }, { do: 'fight', to: 'blocker', ...it }] }; },   // Iara: "instead of resolving the block"
  TargetCannotBlockClanThisTurn: v => F('cannot', { of: 'block', to: 'aim', for: 'turn', if: [{ is: { who: 'actor', a: { clans: [v] } } }] }),   // Destructive Secrets
  UndirectedAction: { dir: false },   // Shattering

  // ---- the combat ----
  RoundStrike: (v, c) => several([inner('Strike', v, c)], { opt: true, when: 'strike', for: 'round' }),   // Hunger of Marduk: "this round, this vampire can strike: …"
  ContinueAfterCombat: v => { const q = { when: 'after', if: [{ blocked: true }, { is: { who: 'self', a: { acting: true } } }] }; return { fx: [{ do: 'goesOn', opt: true, pay: { blood: v.blood }, ...q }, { do: 'stealth', n: v.stealth, early: true, ...q }] }; },   // Form of Mist: "after combat ends, if this vampire was blocked"
  CloseManeuverForBlood: v => F('maneuver', { n: 1, opt: true, pay: { blood: v }, range: 'close', lim: { n: 1, per: 'round' } }),   // Dance with the Devil
  ContinuePressForOwnCombatant: (v, c) => F('press', { n: 1, press: 'continue' }, mate(c)),   // Mob Connections
  OnlyHandStrikes: () => F('cannot', { of: 'strike', to: 'each', for: 'round', but: 'hand' }),   // Immortal Grapple
  StrikeTollIfBlocks: v => F('cost', { n: v, of: 'strike cards', pay: { blood: v, life: v }, to: 'actor', for: 'combat', if: [{ blockedBy: 'self' }] }),   // Ensnare a Beast
  PreventXPlus: v => ({ fx: [{ do: 'prevent', n: 'X' }, { do: 'prevent', n: v }] }),   // Hidden Strength: X+1
  PreventGunStrikeAllowance: (v, c) => { delete c.L.if; return { or: [{ fx: [{ do: 'prevent', n: v, of: 'gun strikes' }] }, { fx: [{ do: 'prevent', n: 1, of: 'any other source' }] }] }; },   // Kevlar Vest: one use each combat, against either source; the row below says the same line again
  PreventNonGun: (v, c) => { delete c.L.if; return { or: [{ fx: [{ do: 'prevent', n: 2, of: 'gun strikes' }] }, { fx: [{ do: 'prevent', n: v, of: 'any other source' }] }] }; },   // Kevlar Vest
  MayBurnToPreventInitialStrikes: v => F('prevent', { n: 'all', of: "the opposing minion's initial strike", opt: true, pay: { blood: v }, when: 'prevent', for: 'combat', lim: { n: 1, per: 'round' } }),   // Superior Mettle
  FleshOfMarble: v => F('prevent', { n: 'all', of: 'damage after the first in the same round', when: 'prevent', for: 'combat' }, v.aggravated ? {} : { aggr: false }),   // Flesh of Marble
  DrawOutBeast: v => ({ fx: [{ do: 'strength', n: 1, to: 'foe' }, { do: 'cannot', of: 'maneuver', range: 'long', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'end', to: 'foe', for: 'combat' }, { do: 'cannot', of: { kind: 'equipment' }, to: 'foe', for: 'combat' }].concat(v.damage ? [{ do: 'damage', env: true, n: 1, unpreventable: true, to: 'foe', when: 'press', for: 'combat' }] : []) }),   // Drawing Out the Beast
  OpposingNoCombatEndsThisRound: () => F('cannot', { of: 'end', to: 'foe', for: 'round' }),   // Sanguine Entrapment
  NoAmmo: { holds: { fx: [{ do: 'cannot', of: { kind: 'card', words: ['ammo'], left: 'with this gun' }, to: 'bearer' }] } },   // Zip Gun
  PreRangeDamage: v => F('damage', { n: v, to: 'foe' }),   // Outside the Hourglass
  DamageOpponentNow: v => F('damage', { n: v, to: 'foe' }),   // Pulled Fangs
  DamageBlocker: v => F('damage', { n: v, env: true, unpreventable: true, to: 'blocker' }),   // Psychomachia
  DamageBledAnarchs: v => F('damage', { n: v, unpreventable: true, to: { sects: ['Anarch'], side: 'target', n: 'all' } }),   // Alonso Petrodon
  DamageTargets: v => Object.assign({ aim: { n: 2, left: 'up to two, controlled by a single Methuselah' } }, F('damage', { n: v, unpreventable: true, to: 'aim' })),   // Shattering Crescendo
  PreyChoosesMinionDamaged: v => F('damage', { env: true, n: v, unpreventable: true, to: { kind: 'minion', side: 'prey', ready: true, left: 'your prey chooses' } }),   // Gnaeus Aemilius Augustinus
  WeaponDamageThisCombat: v => F('damage', { n: v.n, ...(v.aggravated ? { aggr: true } : {}), of: 'strikes with the chosen weapon', from: 'self', to: 'foe', for: 'combat' }),   // Sword of the Righteous
  ActorTakesBlockedCombat: () => ({ fx: [{ do: 'unlock', to: 'actor' }, { do: 'lock', to: 'blocker' }, { do: 'fight', to: 'blocker' }] }),   // Malleable Visage: the action stays blocked
  AdditionalHandStrikes: v => F('strikes', { n: v.n, kind: 'hand' }, v.limited ? { limited: true } : {}),   // Devil-Channel: Back
  AdditionalHandStrikesEachRoundX: () => F('strikes', { n: 'X', kind: 'hand', limited: true, when: 'more', for: 'combat', lim: { n: 1, per: 'round' } }),   // Fractura
  AdditionalStrikeWithStrength: v => ({ fx: [{ do: 'strikes', n: 1, limited: true, when: 'more', for: 'round' }, { do: 'strength', n: v.strength, for: 'strike', if: [{ text: 'for that additional strike' }] }] }),   // Shadow of the Wolf
  AgonyThisCombat: v => { const q = { to: 'foe', for: 'combat', if: [{ text: 'any damage was successfully inflicted on this vampire in that round' }] }; return { fx: [{ do: 'cannot', of: 'press', ...q }].concat(v.additional ? [{ do: 'cannot', of: 'strikes', ...q }] : []) }; },   // Sympathetic Agony
  AimAtTargetRetainer: () => ({ or: [{ fx: [{ do: 'retarget', of: 'strike', to: { kind: 'retainer', on: { foe: true } } }] }, { fx: [{ do: 'damage', n: 1, if: [{ landed: true }] }] }] }),   // Target Retainer
  BeastPresses: v => ({ goes: { to: 'play' }, fx: [{ do: 'counter', n: 3, to: 'card' }, { do: 'cannot', of: { kind: 'equipment' }, for: 'combat' }], then: later({ to: 'player', ...(v.optional ? { opt: true } : {}) }) }),   // Conquer the Beast
  BlockRiderBoth: (v, c) => onto({ kind: 'minion', fight: true, n: 'all' }, several([inner('BlockRider', v, c)], { for: 'combat' })),   // Bar Último Trago, Campina Grande
  AdditionalStrikeWithUsedWeapon: () => F('strikes', { n: 1, limited: true, of: 'a weapon he used this round' }),   // Jack Dawson
  CleaveWeapon: () => ({ fx: [{ do: 'damage', n: 1, of: 'strikes with that melee weapon', from: 'self', to: 'foe', for: 'action' }, { do: 'burn', to: { kind: 'equipment', words: ['melee', 'weapon'], left: 'that weapon' }, when: 'after' }, { do: 'cannot', of: 'be immune to non-aggravated damage from that weapon', to: 'foe', for: 'action' }], more: true }),   // Cleave
  ContinuePressForBloodThisRound: v => F('press', { n: 1, press: 'continue', opt: true, pay: { blood: v }, for: 'round' }),   // Lead Fist
  DisciplineStrikeDamageThisCombat: v => F('damage', { n: v.n, of: 'strikes that require Potence [pot]', from: 'self', to: 'foe', for: 'combat' }),   // Increased Strength
  EndPressEachRoundThisCombat: () => F('press', { n: 1, press: 'end', opt: true, when: 'press', for: 'combat', lim: { n: 1, per: 'round' } }),   // Fear of the Void Below
  EnvironmentalDamageWhileTarget: v => F('damage', { env: true, n: v, to: 'foe', when: 'strike', for: 'combat', if: [{ is: { who: 'aim', a: { ready: true } } }] }),   // Bestial Vengeance
  EquipmentProofStrike: () => F('cannot', { of: 'prevent', via: { kind: 'equipment' }, to: 'foe', for: 'strike' }),   // Personal Scourge
  FreeFight: { fx: [{ do: 'lock' }, { do: 'lock', to: { kind: 'vampire', side: 'mine', locked: false, ready: true, left: 'any number of members of this circle' }, opt: true }], more: true },   // Free Fight: one of them may take the combatant's place
  HandHitsSendDownThisRound: v => { const hit = kind => [{ text: "any damage is successfully inflicted from this vampire's hand strikes this round" }, { is: { who: 'foe', a: { kind } } }]; return { fx: [{ do: 'torpor', to: 'foe', if: hit('vampire') }, { do: 'burn', to: 'foe', if: hit('ally') }].concat(v.burn_blood ? [{ do: 'blood', n: -v.burn_blood, to: 'foe', if: hit('vampire') }] : []) }; },   // Basilisk's Touch
  HandMeleeFirstStrikeThisRound: { fx: [{ do: 'strike', kind: 'hand', first: true, for: 'round' }, { do: 'strike', kind: 'weapon', of: 'melee weapons', first: true, for: 'round' }] },   // Silence of Death
  HandStrikeDamageThisAction: v => F('damage', { n: v, of: 'hand strikes', from: 'self', to: 'foe', for: 'action' }),   // Uncontrollable Rage
  HealAggravatedForBlood: v => ({ price: { blood: v }, fx: { do: 'damage', n: -1, of: 'aggravated' } }),   // Repair the Undead Flesh: so much for each point healed
  MendOwnCombatant: v => F('damage', { n: -1, ...(v.aggravated ? { of: 'aggravated' } : { aggr: false }), to: { kind: 'vampire', side: 'mine', fight: true } }),   // Brother's Blood: healed, or destruction prevented
  IllusionaryCombat: { fx: [{ do: 'ends' }, { do: 'put', n: 1, of: 'card', from: 'crypt', to: 'ready' }], more: true },   // Illusions of the Kindred: the bottom card, and it fights the opposing minion
  InflictExtraDamage: v => F('damage', { n: v, to: 'foe' }),   // Twisting the Knife
  InitialFirstStrikeThisRound: () => F('strike', { first: true, of: 'the initial strike', for: 'round' }),   // Backstab
  NamedCardNoEffect: v => F('cannot', { of: 'target', from: { kind: 'card', named: v.name }, for: v.combat ? 'combat' : 'round' }),   // Penitent Resilience: they "have no effect on this vampire"
  NeverAggravatedStrike: onStrike({ aggr: false }),   // Psychic Assault: whatever would make it aggravated
  NoFrenzyCancelNorEndPress: { fx: [{ do: 'cannot', of: { kind: 'card', left: 'that cancels a frenzy card' }, for: 'combat' }, { do: 'cannot', of: 'press', press: 'end', for: 'combat' }] },   // Taming the Beast
  OpposingBarredLabelThisCombat: v => F('cannot', { of: { kind: 'card', words: [String(v).toLowerCase()] }, to: 'foe', for: 'combat' }),   // Immense Size
  OpposingCardsCostThisRound: v => { const q = { pay: { blood: 1 }, to: 'foe', for: 'round', if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] }; return { fx: [{ do: 'cost', n: 1, of: 'cards providing maneuvers and/or presses', ...q }].concat(v.strike_cards ? [{ do: 'cost', n: 1, of: { kind: 'card', words: ['strike'] }, ...q }] : []) }; },   // Wave of Lethargy
  OpposingCelerityMayBurnToPrevent: v => F('prevent', { n: 'all', of: 'strike', to: 'foe', opt: true, pay: { blood: v }, by: 'foe', if: [{ is: { who: 'foe', a: { disc: 'cel' } } }] }),   // Stunt Cycle
  OpposingTakesMoreThisCombat: v => F('damage', { n: v, of: 'each strike or damaging effect', to: 'foe', for: 'combat' }),   // Dam the Heart's River
  PreventEachCombatThisAction: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'action', lim: { n: 1, per: 'combat' } }),   // Divine Image
  PreventHalfStrike: () => F('prevent', { n: { per: '2 damage, rounded up', n: 1 }, of: 'strike' }),   // Rockheart
  PreventNonAggravatedEachRound: v => F('prevent', { n: v, aggr: false, opt: true, when: 'prevent', for: 'combat', lim: { n: 1, per: 'round' } }),   // Mythic Form
  PreventStrikeEachRound: v => F('prevent', { n: v, of: 'strike', opt: true, when: 'prevent', for: 'combat', lim: { n: 1, per: 'round' } }),   // Armor of Caine's Fury
  PreventableOnlyByStrike: () => F('cannot', { of: 'prevent', except: { disc: ['for', 'vis'] }, to: 'foe', for: 'strike' }),   // Death of the Drum
  ReflectsLandedStrikeDamageThisRound: v => F('damage', { n: { per: 'damage they successfully inflict on this vampire', n: 1 }, env: true, ...(v.aggravated ? { aggr: true } : {}), to: 'foe', when: 'strike', for: 'round' }),   // Blood of Acid
  ShieldFromOpposingStrike: v => F('prevent', { n: v, of: 'strike' }),   // Stunt Cycle
  StrikePlusX: () => F('damage', { n: 'X', of: 'this strike', to: 'foe' }),   // Eldritch Glimmer
  UnpreventableDamageActingNow: v => F('damage', { n: v, env: true, unpreventable: true, to: 'actor' }),   // Frozen Object
  UnpreventableIfBlackHand: () => F('damage', { unpreventable: true, of: 'this strike', to: 'foe', if: [{ is: { who: 'self', a: { words: ['Black Hand'] } } }] }),   // Psychic Assault
  WeatherDamage: v => F('damage', { n: v.escalate ? { per: 'round of this combat so far', n: 1 } : 1, env: true, unpreventable: true, to: { fight: true, n: 'all', any: [{ kind: 'minion' }, { kind: 'retainer' }] }, when: 'beforeRange', for: 'combat' }),   // Weather Control: 1 in the first round, one more in each that follows
  ActingMinionTakesDamage: (v, c) => F('damage', { n: v, env: true, unpreventable: true }, actor(c)),   // Lunatic Eruption
  ActiveChoosesVampireDamaged: v => F('damage', { n: v, env: true, unpreventable: true, to: { kind: 'vampire', ready: true, side: 'whose' }, by: 'whose' }),   // Becoming of Ennoia: he chooses the vampire himself
  AdditionalStrikesX: v => F('strikes', { n: 'X' }, v.limited ? { limited: true } : {}),   // Lightning Reflexes
  AggravatedDamageTarget: v => F('damage', { n: v, aggr: true, to: 'aim' }),   // Jar of Skin Eaters
  AggravatedMeleeThisCombat: () => F('strike', { kind: 'weapon', of: 'melee weapons', aggr: true, for: 'combat' }),   // Blood Agony
  AggravatedNextHandOrMeleeStrike: () => F('strike', { of: 'the next hand or melee weapon strike', aggr: true, for: 'combat' }),   // Blood Agony
  AggravatedPointsAsNormal: v => F('damage', { n: v, of: 'aggravated', aggr: false, to: 'self' }),   // Death Pact
  AimStrikePlus: v => F('damage', { n: v, of: 'this strike', to: 'foe' }),   // Target Head
  BurnIfAllPreventedByCardsRequiring: () => F('burn', { to: 'card', when: 'strike', if: [{ text: 'all of the damage done by this strike is prevented by a card or cards that require Fortitude [for]' }] }),   // Poker
  BurnSelfAtCombatEndIfResolved: () => F('burn', { to: 'card', when: 'combatEnd', if: [{ text: 'this strike has resolved' }] }),   // Escaped Mental Patient
  CanceledFrenzyTargetEndPress: () => F('press', { n: 1, press: 'end', opt: true, to: { kind: 'minion', left: 'the target of the frenzy card' } }),   // Tranquility
  CombatEndsAsDamageLands: () => F('ends'),   // Tortured Confession
  CombatManeuver: (v, c) => { c.L.price = { x: 'blood' }; return F('maneuver', { n: 'X', opt: true, for: 'combat' }); },   // Ruins of Villers Abbey, Belgium: "may burn X blood … to get X optional maneuvers"; theirs is one ability for each
  CombatantVampiresToTorporAfterCombat: () => F('torpor', { to: { kind: 'vampire', fight: true, n: 'all' }, when: 'after' }),   // Legacy of Power
  CombatantsDamageAfterCombat: v => F('damage', { n: v, unpreventable: true, to: { any: [{ kind: 'minion', fight: true }, { kind: 'retainer', on: { fight: true } }], n: 'all' }, when: 'after' }),   // Mariel, Lady Thunder
  CommitInitialStrike: v => F('strike', { kind: 'hand', plus: v.Hand.bonus }),   // Haymaker
  CommittedWeaponStrikePlus: v => ({ fx: [{ do: 'strike', kind: 'weapon', of: 'aim', plus: v }, { do: 'maneuver', n: 1, opt: true }] }),   // Lam Into
  CompareCryptTopsWithBlocker: v => { const older = [{ text: 'the top card of your crypt is not younger than theirs' }], look = from => ({ do: 'show', of: 'crypt', n: 1, from, to: 'each' }); return { fx: [look('me'), look(SEAT.blocker), { do: 'damage', env: true, n: v.damage, unpreventable: true, to: 'self', if: [{ text: 'the top card of your crypt is younger than theirs' }] }, { do: 'cancel', of: 'combat', if: older }], goes: { to: 'self', if: older } }; },   // Bear-Baiting
  ContinuePressEachCombat: () => F('press', { n: 1, press: 'continue', opt: true, lim: { n: 1, per: 'combat' } }),   // Righteous Blade
  DamageActingAndBlocker: v => ({ fx: ['actor', 'blocker'].map(to => ({ do: 'damage', n: v, unpreventable: true, to })) }),   // Make an Example
  DamageActingAndRetainers: v => ({ fx: ['actor', { kind: 'retainer', on: { acting: true }, n: 'all' }].map(to => ({ do: 'damage', n: v, unpreventable: true, to })) }),   // Bloodstorm of Chorazin
  DamageActingNowPerCounter: () => F('damage', { env: true, n: { per: 'counter', n: 1 }, unpreventable: true, to: 'actor' }),   // The Spawning Pool
  DamageAfterCombat: v => F('damage', { n: v, to: 'foe', when: 'after' }),   // Arianne, The Conqueror
  DamageEachCombatantBeforeRange: v => F('damage', { n: v, unpreventable: true, to: { kind: 'minion', fight: true, n: 'all' } }),   // Alejandro Aguirre
  DamageEachReadyMinionOfTargetSeat: v => F('damage', { n: v, unpreventable: true, to: { kind: 'minion', side: 'target', ready: true, n: 'all' } }),   // Edged Illusion
  DamageOpponentByStrength: () => F('damage', { n: { per: 'strength of the opposing minion', n: 1 }, env: true, to: 'foe' }),   // Shame
  DamageOpposingOwnCombatantNow: v => F('damage', { n: v, unpreventable: true, to: 'foe' }),   // Ron Zertnert, S.A.D. Agent
  DamagePicks: v => F('damage', { env: true, n: v, unpreventable: true, to: 'aim' }),   // Inquisition
  DamageSeatSectVampires: v => F('damage', { n: v.n, to: { kind: 'vampire', side: 'prey', sects: [v.sect], n: 'all' } }),   // Jaroslav Pascek
  DamageTargetCardHost: v => F('damage', { n: v, to: { kind: 'minion', left: 'who had that card' } }),   // Brick Laying
  DamageUnbledThisTurn: v => F('damage', { env: true, n: v.n, unpreventable: true, to: { side: 'mine', any: [{ kind: 'vampire', clans: [v.clan] }, { kind: 'ally', breeds: [words(v.label)] }], n: 'all', left: 'who did not successfully bleed this turn' } }),   // Song of Pan
  DiablerizeOnHit: () => F('diab', { to: 'foe' }),   // Liquefy the Mortal Coil
  DistillOnHit: v => { const hit = { to: 'foe', if: [{ landed: true }] }; return { fx: [{ do: 'blood', n: -v, ...hit }, { do: 'capacity', n: -1, ...hit }, { do: 'burn', to: 'card', when: 'strike' }], more: true }; },   // Elixir of Distillation: until that vampire's controller uses a master phase action to lock that vampire
  EnterCombatWithActing: () => F('fight', { to: 'actor' }),   // The Guardian
  EnterCombatWithRandomPreyMonster: () => ({ act: 'rush', fx: [{ do: 'fight', to: { kind: 'minion', side: 'prey', left: 'a monster' }, random: true }] }),   // Muse of Flame
  EnvironmentalDamageBeforeRange: (v, c) => F('damage', { n: v, env: true, to: c.host, when: 'beforeRange' }),   // Portia
  EnvironmentalDamageThisRoundX: () => F('damage', { n: 'X', env: true, ranged: true, to: 'foe', when: 'strike', opt: true }),   // Call the Wild Hunt
  EquipActionWeaponNow: () => ({ fx: [{ do: 'put', of: { kind: 'equipment', words: ['weapon'], left: 'the one this action was to equip' }, from: 'hand', ...PAID }, { do: 'cannot', of: { kind: 'equipment', words: ['weapon'], left: 'that weapon' }, for: 'combat', if: [{ round: 1 }] }] }),   // Gift of Bellona
  Expiate: () => { const now = { when: 'press', if: [{ text: 'two consecutive rounds of combat have been at close range, and this imbued is still ready' }] }; return { fx: [{ do: 'counter', n: -5, of: 'conviction', ...now }, { do: 'burn', to: 'self', ...now }, { do: 'burn', to: 'foe', ...now }, { do: 'counter', n: -1, of: 'conviction', when: 'combatEnd', if: [{ text: 'otherwise' }] }] }; },   // Expiate
  FightActingAtResolution: () => F('fight', { to: 'actor' }),   // Strix
  FirstStrikeNextRound: () => F('strike', { first: true, of: 'the initial strike', if: [{ text: 'another round of combat occurs' }] }),   // Forearm Block
  FramesBlocker: () => ({ fx: [{ do: 'burn', to: 'card' }, { do: 'cancel', of: 'combat' }, { do: 'fight', from: 'blocker', to: 'chosen' }] }),   // The Framing: "instead of this anarch"
  FrenzyRound: { fx: [{ do: 'cannot', of: { kind: 'equipment' }, to: 'aim', for: 'round' }, { do: 'cannot', of: 'press', press: 'end', to: 'aim', for: 'round' }, { do: 'press', n: 1, press: 'continue', to: { left: 'nobody: the round itself has it' }, for: 'round' }] },   // Frenzy
  FrenzyStrikesEachRound: v => ({ fx: [{ do: 'strikes', n: 1, to: 'aim', for: 'combat', lim: { n: 1, per: 'round' } }].concat(v.press_burn ? { do: 'blood', n: -v.press_burn, to: 'aim', when: 'press', for: 'combat' } : []) }),   // Battle Frenzy
  GrappleDamage: v => ({ fx: [{ do: 'damage', env: true, n: v, to: 'foe', if: [{ is: { who: 'self', a: { ready: true } } }] }, { do: 'cannot', of: 'press', to: 'foe', for: 'round' }] }),   // Shoulder Drop
  GuardNextHandOrMeleeStrike: (v, c) => { noR(c); return F('prevent', { n: v, of: "the opposing minion's next hand or melee weapon strike this round" }); },   // Nightstick
  HalveOpposingStrikesThisCombat: () => F('prevent', { n: { per: '2 damage, rounded up', n: 1 }, of: 'each strike of the opposing minion', for: 'combat' }),   // Rockheart
  HandStrikeBonusPerHeld: (v, c) => F('damage', { n: { per: (cards(v, c).named || 'such card') + ' on this vampire', n: 1 } }),   // Invoke Poison Glands: "hand strike at +X damage"
  IfDodgedSelfDamageAndOpposingPress: v => { const out = { if: [{ text: 'this strike is dodged' }] }; return { fx: [{ do: 'damage', n: v, env: true, to: 'self', ...out }, { do: 'press', n: 1, opt: true, to: 'foe', ...out }] }; },   // Pounce
  ImbuedStrikesPlusX: () => F('damage', { n: { per: 'conviction this weapon was equipped with', n: 1 }, if: [{ is: { who: 'bearer', a: { kind: 'imbued' } } }] }),   // Living Wood Staff
  ImmuneAggravatedThisRound: () => F('damage', { set: 0, aggr: true, to: 'self', for: 'round' }),   // Ignore the Searing Flames
  ImmuneEffectNonAggravated: () => F('damage', { set: 0, aggr: false, of: 'a strike or damaging effect' }),   // Valerie Diaz, Antigen Commander
  ImmuneStrikeNonAggravated: () => F('damage', { set: 0, aggr: false, of: 'a strike or damaging effect' }),   // Valerie Diaz, Antigen Commander
  ImmuneToHostDamage: { holds: { fx: [{ do: 'damage', set: 0, from: 'bearer', to: 'card' }] } },   // Charnas the Imp
  JoinAsSecond: () => { const it = { when: 'strike', opt: true, to: 'foe', for: 'combat' }; return { or: [{ fx: [{ do: 'strike', kind: 'hand', ...it }] }, { fx: [{ do: 'strike', kind: 'weapon', of: 'a melee weapon', ...it }] }], more: true }; },   // Winged Second: at any range, and this minion can be hit as a retainer could be
  LiquefyOnHit: v => ({ fx: [{ do: 'burn', to: 'foe', if: [{ is: { who: 'foe', a: { kind: 'ally' } } }] }, { do: 'blood', n: -v, to: 'foe', if: [{ is: { who: 'foe', a: { kind: 'vampire', younger: true } } }] }, { do: 'ends', if: [{ text: 'the opposing vampire has no blood after the resolution of this strike' }] }] }),   // Liquefy the Mortal Coil
  ManeuverForBlood: v => F('maneuver', { n: 1, opt: true, pay: { blood: v }, lim: { n: 1, per: 'round' } }),   // Quick Meld
  MayBurnForNewCombat: () => F('fight', { to: { kind: 'minion', left: 'the same two combatants' }, opt: true, pay: { burn: true }, if: [{ text: 'both combatants are still ready' }] }),   // Haven Hunting
  MayCancelCombat: () => ({ fx: [{ do: 'cancel', of: 'combat', opt: true }, { do: 'goesOn', if: [{ blockedBy: 'self' }, { text: 'combat is canceled this way' }] }] }),   // Foresee
  MayCancelOpposingManeuverEachRound: () => F('cancel', { of: 'a maneuver used by the opposing minion', opt: true, for: 'combat', lim: { n: 1, per: 'round' } }),   // Rigor Mortis
  NextRoundOnlyHandStrikes: () => F('cannot', { of: 'strike', but: 'hand', to: 'each', if: [{ text: 'another round of combat occurs: in that round' }] }),   // Grasp of the Python
  NoEquipmentThisCombat: () => F('cannot', { of: { kind: 'equipment' }, for: 'combat' }),   // Vial of Garou Blood
  OpponentChoosesStrikeFirst: () => ({ ...F('must', { of: 'choose its strike first', to: 'foe' }), more: true }),   // Rapid Thought
  OpponentEntersCombatWithTarget: () => F('fight', { from: 'foe', to: 'aim', when: 'combatEnd' }),   // Blissful Agony
  OpposingBarredDisciplines: v => F('cannot', { of: { kind: 'card', disc: discs(v) }, to: 'foe', for: 'combat' }),   // Powder of Rigidity
  OpposingBurnsOrNoStrikeThisRound: v => ({ or: [{ fx: [{ do: 'cannot', of: 'strike', to: 'foe', for: 'round' }] }, { fx: [{ do: 'blood', n: -v, to: 'foe' }] }] }),   // Skin Trap: the opposing minion chooses
  OpposingGetsNoStrike: () => F('cannot', { of: 'strike', to: 'foe', for: 'strike' }),   // Evil Eye
  OpposingImprisoned: () => { const on = { to: 'foe', for: 'combat' }; return { fx: [{ do: 'cannot', of: 'maneuver', ...on }, { do: 'cannot', of: 'press', press: 'continue', ...on }, { do: 'cost', n: 1, of: 'strikes other than strikes to end combat', pay: { blood: 1, life: 1 }, ...on }] }; },   // Imprison
  OpposingInitialFirstStrike: () => F('strike', { first: true, of: 'the initial strike', to: 'foe', for: 'round' }),   // Haymaker
  OpposingMayEndBeforeRangeTakingCard: { use: { who: { is: 'minion', foe: true }, when: 'beforeRange', if: [{ round: 1 }], fx: [{ do: 'ends' }, { do: 'put', of: 'card', to: 'self' }] } },   // Monomancy
  OpposingNoAdditionalStrikes: () => ({ fx: [{ do: 'cannot', of: 'strikes', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'continue', to: 'foe', for: 'combat' }] }),   // Blight
  OpposingNoCloseNorContinue: () => ({ fx: [{ do: 'cannot', of: 'maneuver', range: 'close', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'continue', to: 'foe', for: 'combat' }] }),   // Olid Loa
  OpposingNoInitialStrikeThisRound: () => ({ ...F('cannot', { of: 'strike during the initial strike step', to: 'foe', for: 'round' }), more: true }),   // Lapse
  OpposingNoManeuverThisRound: () => F('cannot', { of: 'maneuver', to: 'foe', for: 'round' }),   // Lapse
  OpposingNoStrikeCardsThisCombat: () => F('cannot', { of: { kind: 'card', words: ['strike'] }, to: 'foe', for: 'combat' }),   // Thoughts Betrayed
  OpposingNoStrikeRestOfRound: () => F('cannot', { of: 'strike', to: 'foe', for: 'round', if: [{ text: 'after the current strike resolution' }] }),   // Pounce
  OpposingRetainersLoseTextThisCombat: () => F('cannot', { of: 'text', to: { kind: 'retainer', on: { foe: true }, n: 'all' }, for: 'combat' }),   // Olid Loa
  OpposingStrikeTollThisCombat: v => ({ fx: { do: 'cost', n: v, of: 'strike', pay: { blood: v, life: v }, to: 'foe', for: 'combat' }, more: true }),   // Dam the Heart's River; more: "they can choose not to strike"
  OpposingWeaponStrikeHarmless: () => F('damage', { set: 0, of: 'the strike with that weapon', from: 'foe', for: 'strike' }),   // Darkling Trickery
  OpposingWeaponsHarmlessThisCombat: () => F('damage', { set: 0, of: 'weapons', from: 'foe', for: 'combat' }),   // Mayaparisatya
  OtherReadyImbuedDamaged: v => F('damage', { env: true, n: v, unpreventable: true, to: { kind: 'imbued', side: 'mine', ready: true, other: true } }),   // Béatrice "Oracle171" Tremblay
  OtherReadyVampireDamaged: v => F('damage', { env: true, n: v, unpreventable: true, to: { kind: 'vampire', side: 'mine', ready: true, other: true } }),   // Shiloh Marie, Vengeance
  PoxDamage: v => F('damage', { n: v, env: true, to: { kind: 'minion', side: 'whose', left: 'with any pox counters', n: 'all' } }),   // Smallpox Griet
  PressStepDamageEachRound: v => F('damage', { n: v, env: true, ranged: true, to: 'foe', when: 'press', for: 'combat' }),   // Crawling Chamber
  PreventAggravated: v => F('prevent', { n: v, aggr: true }),   // O Encourado
  PreventMeleeWeaponStrike: v => F('prevent', { n: v, of: 'melee weapon strike' }),   // Bundi
  PreventNonAggravatedOnTarget: v => F('prevent', { n: v, aggr: false, to: 'aim' }),   // Randall
  PreventRetainerDamageThisRound: v => F('prevent', { n: v, of: 'damage from a retainer', opt: true, for: 'round' }),   // Eyes of Blades
  QueueCombatWithLast: () => F('fight', { to: 'foe', queued: true }),   // Pocket Out of Time
  RechooseOwnStrike: () => ({ fx: [{ do: 'cancel', of: "this vampire's strike" }, { do: 'must', of: 'strike' }] }),   // Primal Instincts
  ReflectsDamageThisCombat: () => F('damage', { n: { per: 'damage inflicted on this imbued by hand strikes, melee weapon strikes or retainers, prevented or not', n: 1 }, to: { left: 'the striking minion, or the retainer that dealt it' }, when: 'strike', for: 'combat' }),   // Inflict
  ReflectsHandDamageThisRound: () => F('damage', { env: true, n: { per: 'damage the opposing minion inflicts with a hand strike, prevented or not', n: 1 }, to: 'foe', when: 'strike', for: 'round' }),   // King of the Mountain
  ResolutionDamageEachRoundIfClose: v => F('damage', { n: v, env: true, unpreventable: true, to: 'foe', when: 'strike', for: 'combat', if: [{ range: 'close' }] }),   // Blissful Agony
  ResolutionDamageThisRound: v => F('damage', { n: v, unpreventable: true, to: 'foe', when: 'strike', for: 'round' }),   // Gianna di Canneto
  RetainerUsesWeapon: { more: true },   // Ghoul Retainer: "may use a weapon", and it is no strike
  SetNextRoundRange: () => F('range', { if: [{ text: 'another round of combat occurs' }] }),   // Ananasi Vampirephile
  ShieldFromNextHandStrike: (v, c) => { noR(c); return F('prevent', { n: v, of: "the opposing minion's next hand strike this round" }); },   // Forearm Block
  StrikeAlsoDodges: () => F('strike', { kind: 'dodge' }),   // Stutter-Step: "hand strike and dodge"
  StrikeDamageAtMost: v => F('damage', { max: v, of: 'this strike', to: 'foe' }),   // Quick Jab
  StrikeDamageZero: () => F('damage', { set: 0, of: 'this strike', to: 'foe' }),   // Autonomic Mastery
  StrikeDiablerizesNextRound: () => F('cannot', { of: 'strike', for: 'round' }),   // Liquefy the Mortal Coil: what comes in the next round is a line of its own
  StrikePlusNormalX: () => F('damage', { n: 'X', aggr: false, of: 'this strike', to: 'foe' }),   // Eruption of Vitae
  StrikePlusSourceCounters: () => F('damage', { n: { per: 'counter', n: 1 }, of: 'this strike', to: 'foe' }),   // The Crimson Sentinel
  TargetCombatManeuver: () => F('maneuver', { n: 1, opt: true, to: 'aim' }),   // Soldat
  TargetEntersCombatWithActing: () => ({ fx: [{ do: 'fight', from: 'aim', to: 'actor' }, { do: 'cannot', of: 'strike', to: 'actor', for: 'combat', if: [{ round: 1 }] }] }),   // The Status Perfectus
  TargetMandatoryContinuePress: () => F('press', { n: 1, press: 'continue', to: 'aim' }),   // Save Face
  TargetRoundStrikeOnce: v => F('strike', { kind: v.toLowerCase(), opt: true, to: 'aim', for: 'round' }),   // Warning Sirens
  TargetStrikeDamagePlus: v => F('damage', { n: v, of: 'the strike, or the blood it burns', from: 'aim', for: 'strike' }),   // Gualtiero Ghiberti
  TauntCombat: v => ({ fx: [{ do: 'fight', from: { kind: 'vampire', side: 'predator', ready: true, left: 'the other chosen one' }, to: 'aim' }, { do: 'blood', n: v, to: { kind: 'vampire', left: 'the one of the two who is ready' }, when: 'combatEnd', if: [{ text: 'only one of the two is ready at the end of that combat' }] }] }),   // Taunt the Caged Beast
  UnpreventableDamageActing: v => F('damage', { env: true, n: v, unpreventable: true, to: 'actor' }),   // Car Bomb
  UnpreventableDamageTargetCardHost: v => F('damage', { env: true, n: v, unpreventable: true, to: { kind: 'minion', left: 'who had that weapon' } }),   // Illegal Search and Seizure
  UnpreventableStrike: onStrike({ unpreventable: true }),   // Enhanced Coagulant
  WatchDamagesActing: v => F('damage', { n: v, to: 'actor' }),   // Neighborhood Watch Commander

  // ---- the referendum ----
  AutoPassFirstSabbatReferendum: () => F('pass', { for: 'turn', if: [{ text: 'the first referendum a Sabbat vampire you control calls on this turn' }] }),   // Día de los Muertos
  BarNonSectVotes: v => F('cannot', { of: 'vote', to: { kind: 'vampire', notsects: [v] }, for: 'action' }),   // Private Audience
  BarNonCamarillaVotes: () => F('cannot', { of: 'vote', to: { kind: 'vampire', notsects: ['Camarilla'] }, for: 'action' }),   // Closed Session
  FailIfTitleRequired: () => ({ if: [{ text: 'not on a referendum that is automatically passing' }], ...F('cancel', { of: 'referendum', how: 'failed', if: [{ text: 'the referendum requires a titled vampire' }] }) }),   // Confusion of the Eye
  YawpCourtCombat: () => ({ price: { lock: true, lockSelf: true }, fx: [{ do: 'fight', to: 'actor' }, { do: 'damage', n: 2, env: true, when: 'combatEnd', if: [{ is: { who: 'actor', a: { ready: true } } }] }, { do: 'cancel', of: 'referendum', when: 'combatEnd', if: [{ is: { who: 'actor', a: { ready: false } } }] }] }),   // Yawp Court
  MethuselahVotesPerReadyClan: v => F('votes', { n: { per: 'ready ' + v.clan + ' you control', n: 1 }, to: 'me' }),   // Bastille Opera House
  NextReferendumPassesForAll: () => F('pass', { if: [{ text: 'this one passes: the next referendum called by any vampire' }] }),   // Charming Lobby
  AbstainPicks: () => F('abstain', { to: 'aim' }),   // Kindred Coercion
  ActorDamagedIfReferendumFails: v => F('damage', { env: true, n: v, unpreventable: true, when: 'counted', if: [{ passed: false }] }),   // Rant!
  BarCorruptedVotes: () => F('cannot', { of: 'vote', to: { kind: 'minion', left: 'with any corruption counters' }, for: 'action' }),   // Velvet Tongue
  BloodForVotesRound: v => { const to = { kind: 'vampire', min: v.min + 1, n: 'all' }; return { fx: [{ do: 'votes', n: { per: 'blood burned', n: v.votes }, to, opt: true, pay: { blood: 'X' }, by: to }, { do: 'votes', n: { per: 'blood burned', n: v.extra }, to: { kind: 'vampire', min: v.more + 1, n: 'all' } }] }; },   // Mob Rule: the second beside the first
  BloodHuntFavorOnlyClans: v => F('cannot', { of: 'vote', to: { kind: 'vampire', notclans: v }, if: [{ text: 'in favor of the blood hunt' }] }),   // Warding the Beast
  BloodHuntVotesForAnarchs: v => F('votes', { n: v, to: { kind: 'vampire', sects: ['Anarch'], n: 'all' }, if: [{ text: 'in the resulting blood hunt referendum' }] }),   // Stealing Years
  CancelChosenVotes: () => F('cancel', { of: 'the votes and ballots of the chosen vampire' }),   // Emissary
  ChosenControllerVotesPerRedList: v => F('votes', { n: { per: 'Red List minion in play', n: v }, to: SEAT.aim }),   // Trumped-Up Charges
  ChosenGainsHostVotes: () => F('votes', { n: { per: 'non-contested vote of the attached vampire', n: 1 }, to: 'player', for: 'game' }),   // Political Struggle
  ClanCoalition: v => Object.assign(F('votes', { n: 1, to: { kind: 'vampire', clans: [v], n: 'all' } }), { more: true }),   // Unexpected Coalition: none of them count if this vampire abstains or one of them votes against him
  CoercePicks: () => ({ or: [{ fx: [{ do: 'abstain', to: 'aim' }] }, { fx: [{ do: 'control', of: 'votes', from: 'aim', to: 'me' }] }] }),   // Kindred Coercion
  PicksLoseTitle: () => F('is', { a: { titled: false }, to: 'aim' }),   // Inquisition
  FavorAuction: { more: true },   // Igoli's Loyalty
  FavorIgnoredFromTitled: v => F('cancel', { of: 'votes and ballots in favor that any ' + words(v[0]) + ' has cast', when: 'counted' }),   // Overseer
  GainLiaison: () => ({ fx: [{ do: 'is', a: { titles: ['liaison'] } }, { do: 'votes', n: 4, for: 'game' }] }),   // Rise of the Nephtali: "worth 4 votes"
  NextReferendumPasses: () => F('pass', { for: 'turn', if: [{ text: 'it is the next referendum that a vampire you control calls' }] }),   // Cryptic Rider
  NextReferendumPassesIfPasses: () => F('pass', { if: [{ text: 'this referendum passed, and it is the next one that a vampire you control calls' }] }),   // Malkavian Rider Clause

  // ---- marks of their engine ----
  TakeBleedGain: { none: true },   // Forward Momentum: the order of two of its own effects
  ChoosePicks: { none: true },   // Bloodlust: whom the card remembers
  RememberBurnedController: { none: true },   // Draught of the Soul: against whom it bleeds better
  ChooseTargetByAbility: { none: true },   // Joseph Pander: the line's aim, and the next line is his
  ChooseTargetForAction: { none: true },   // Pentex(TM) Loves You!
  ChooseTargetThisTurn: { none: true },   // Lucinde, Alastor
  ControllerFollowsUser: { none: true },   // Shackles of Enkidu
  KeepsCardType: { none: true },   // Shackles of Enkidu
  DerangeTarget: { holds: { fx: [{ do: 'is', a: { left: 'of the same clan and sect as the acting vampire' }, to: 'bearer' }] } },   // Derange
  MarkHunterForHost: { none: true },   // The Ankou: the use line says which vampire
  MarkTargetCardThisTurn: { none: true },   // Zoning Board: the location is chosen, and the next line speaks of it

  // ---- what our words do not say (report-fx.md, "Wanted") ----
  CancelableForPool: v => F('cancel', { of: 'card', by: SEAT.blocker, opt: true, pay: { pool: v }, when: 'asPlayed' }),   // True Love's Face
  CancelableForPoolByTargetController: v => ({ use: { who: { is: 'seat', side: 'chosen' }, when: 'asPlayed', price: { pool: v }, fx: [{ do: 'cancel', of: 'card' }] } }),   // Golconda: Inner Peace
  BecomesGun: { none: true },   // Zip Gun: BecomesWeapon has said it
  ChooseCircleOnEntry: { pick: { of: 'circle' }, holds: { fx: [{ do: 'is', a: { circle: 'picked' }, to: 'card' }] } },   // New Blood
  DiablerizeOpponentInsteadOfTorpor: () => F('diab', { to: 'foe' }),   // Amaranth
  MayRepeatThisTurn: { more: true },   // Nocturn
  MergeWithBase: () => Object.assign(F('unlock'), { more: true }),   // Legacy
  NotTakenByDiablerie: { holds: { fx: [{ do: 'cannot', of: 'take this card', to: 'diablerist' }], _more: true } },   // Soul Gem of Etrius
  PetraResonance: () => { const tie = 'there is a tie for highest or lowest cost among the revealed cards'; return { fx: [{ do: 'show', of: 'crypt', n: 1, from: 'each', to: 'each' }, { do: 'pool', n: -1, to: 'each', if: [{ text: tie }] }, { do: 'move', of: 'pool', n: 3, from: { kind: 'seat', left: 'who revealed the lowest cost' }, to: { kind: 'seat', left: 'who revealed the highest cost' }, if: [{ text: 'there is no such tie' }] }, { do: 'put', of: 'those cards', from: 'crypt', to: 'crypt', place: 'shuffled' }] }; },   // Petra Resonance
  TakeAnyAction: { more: true },   // Enkil Cog: "take an action"
  DueThisMinionPhase: (v, c) => { const L = c.L; L.on = 'then'; L.if = [{ text: 'it is your next minion phase after this card was played' }]; L.fx = [{ do: 'burn', to: 'card' }].concat(L.fx || []); delete L.who; delete L.price; return { none: true }; },   // Puppet Master: no "can" is printed, it has to be done in that phase [LSJ 20001201]; when in the phase, its controller chooses
  GainTitle: v => F('is', { a: { titles: [words(v)] } }),   // Monty Coven
  ActingRangeEachRound: v => F('range', { range: v.toLowerCase(), for: 'action', if: [{ inCombat: true }] }),   // Neutral Guard: each round of a combat during this action
  ActorBecomesBlocker: { more: true },   // Shilmulo Deception
  AuctionAmongOthers: { more: true },   // Malkavian Time Auction
  BearerUsesStoredAsIf: v => ({ use: { who: { is: 'bearer' }, when: 'any', price: { burn: true }, fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', as: { disc: v.superior ? v.discipline.toUpperCase() : v.discipline } }] } }),   // Inscription
  CancelableForBlockerBlood: v => ({ use: { who: { is: 'minion', blocker: 'only' }, when: 'asPlayed', price: { blood: v, life: v }, fx: [{ do: 'cancel', of: 'card' }] } }),   // Crocodile's Tongue
  CastChosenVotes: () => F('control', { of: 'votes', from: 'chosen', to: 'me', force: true }),   // Distant Friend
  ChangeChosenVotes: () => F('control', { of: 'votes', from: 'chosen', to: 'me' }),   // Distant Friend
  DescendActor: { more: true },   // Descent into Darkness: the vampire goes out of play, but not out of the game
  LongRangeDefaultThisCombat: { more: true },   // Fear of the Void Below
  MayBleedAgainThisTurn: { more: true },   // Taking the Skin: Minion
  NextActionFromAsh: () => F('play', { of: { kind: 'card', left: 'the action card used for this action' }, from: 'ash', to: 'aim', if: [{ text: 'as your next action' }] }),   // Hay Ride
  TargetGetsTitle: v => F('is', { a: { titles: [words(v)] }, to: 'aim' }),   // Tobias Smith
  VampiresPlayStoredAsIf: v => ({ use: { who: { is: 'minion', kind: 'vampire', side: 'mine' }, when: 'any', price: { burn: true }, fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', as: { disc: v.superior ? v.discipline.toUpperCase() : v.discipline } }] } }),   // Persistent Echo
  ActorBecomesBlackHand: () => F('is', { a: { words: ['Black Hand'] } }),   // Mateusz Kazimirski, Biker of Blood
  ActorBecomesClan: v => F('is', { a: { clans: [v] } }),   // Barbaro Lucchese
  ActorBecomesNamedClan: () => F('is', { a: { left: 'of any other clan' } }),   // Qadir ul-Ghani
  ActorClanFromTerms: { holds: { fx: [{ do: 'is', a: { clans: ['picked'] }, to: 'bearer' }] } },   // Clan Impersonation
  ActorFreedFromSlavery: () => F('is', { a: { notwords: ['slave'], sects: ['Independent'] } }),   // Virstania, The Great Mother
  ActorTakesAnyAction: { more: true },   // Madness Network
  ActsAsMortalAlly: () => Object.assign(F('is', { a: { kind: 'ally', breeds: ['mortal'] }, for: 'action' }), { more: true }),   // The Grandest Trick: their blood is their life for so long
  AuctionControlOfTarget: { more: true },   // Hostile Takeover
  AwardBecomesVampire: v => ({ then: { when: 'any', if: [{ text: 'this card would be moved to a non-sterile vampire' }], ...places(['library', 'ash', 'hand'], { do: 'put', n: 1, of: { kind: 'card', words: ['master', 'discipline'] }, to: 'card', opt: true }), fx: [{ do: 'control', of: 'card', to: SEAT.that }, { do: 'is', a: { kind: 'vampire', unique: v.born.unique, left: 'of the same clan and sect as that vampire' }, to: 'card' }, { do: 'capacity', set: v.born.capacity, to: 'card' }, { do: 'blood', n: v.bank_blood, to: 'card' }] } }),   // Trophy: Progeny
  BearerAimStore: { holds: { fx: [{ do: 'play', of: { kind: 'card', words: ['aim'] }, from: 'card', to: 'bearer' }] }, use: { who: { is: 'you' }, when: 'any', if: [{ text: 'the bearer has used an aim card' }], fx: [{ do: 'put', n: 1, of: { kind: 'card', words: ['aim'], left: 'that card' }, from: 'ash', to: 'card' }] }, then: { when: 'any', if: [{ text: 'the bearer has played an aim card from this equipment' }], fx: [{ do: 'put', of: 'that card', to: 'game' }] } },   // Light Intensifying Goggles
  BlackHandChosenForContract: { holds: { fx: [{ do: 'is', a: { left: 'chosen for this contract' }, to: { kind: 'vampire', words: ['Black Hand'] } }] } },   // Shakar: the Hunt
  BloodHuntIfHuntSuccessful: { more: true },   // Abactor: "after successful resolution, a referendum is called to call a blood hunt on this vampire"
  BoonAuction: { more: true },   // Extremis Boon
  BuyTitleOnEntry: v => ({ or: v.map(([n, t]) => { const w = typeof t === 'string' ? t : Object.keys(t)[0]; return { fx: [{ do: 'is', a: { titles: [words(w)] }, ...(t === w ? {} : { name: t[w] }), to: 'card', opt: true, pay: { pool: n } }] }; }) }),   // Victor Pelletier
  CancelableForPoolByAny: v => ({ use: { who: { is: 'seat' }, when: 'asPlayed', price: { pool: v }, fx: [{ do: 'cancel', of: 'card', free: true }] } }),   // Personal Involvement
  ChooseBlockMark: { aim: { kind: 'minion', ready: true } },   // Christopher Houghton: the minion his intercept is against
  ChooseCardCircle: { pick: { of: 'circle' } },   // Achilles' Heel
  ChooseCardDiscipline: { pick: { of: 'discipline', among: ['abo', 'ani', 'for'] } },   // Reliquary: Akunanse Remains
  ChooseInPlayCopyOfTarget: { more: true },   // Betrayer
  ClanSectChosenForContract: v => ({ holds: { fx: [{ do: 'is', a: { left: 'chosen for this contract' }, to: { kind: 'vampire', clans: [v.clan], sects: v.sects } }] } }),   // Haqim's Law: Judgment
  GameOfMalkav: { more: true },   // Game of Malkav
  GuessSecretNumbers: { more: true },   // Malkavian Prank
  LoseVictoryPoints: v => F('vp', { n: -v, to: 'me' }),   // Gambit Accepted
});
