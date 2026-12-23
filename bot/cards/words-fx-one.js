'use strict';
/* cards/words-fx-one.js -- the effects that one card alone has in zero-vtes's definitions, in part A's forty words. The rules of words-fx.js hold here too, and its helpers
   come in as the argument. The card a row speaks for stands in the comment at its end; the rows go by what they say, as there. */
module.exports = ({ F, NEXT, inner, raw, asks, host, actor, from, mate, phase, SEAT, voters, range, several, each, onStrike, cards }) => ({
  // ---- where the card goes ----
  PutOnActorIfBleedSuccessful: { goes: { to: 'self', if: [{ success: true }] } },   // Fever Pitch
  PutOnActorIfOpposingNotReadyAfterCombat: { goes: { to: 'self', if: [{ text: 'at the end of that combat the opposing vampire is not ready' }] } },   // Pillars Fall
  PutOnOpposingKeepControl: { goes: { to: 'foe' } },   // Hunting the Quarry
  MovesToSabbatDiablerist: { then: { when: 'after', if: [{ text: 'a Sabbat vampire diablerizes this vampire' }], fx: [{ do: 'put', of: 'card', to: 'actor' }] } },   // Regent
  ChooseOwnOfClan: { more: true },   // Priority Contract
  ChooseSecondOfClan: { more: true },   // Toreador Grand Ball
  BecomesAlly: v => ({ goes: { to: 'play' }, body: { life: v.life, str: v.strength, bleed: v.bleed }, more: true }),   // Jake Washington: "it becomes a unique mortal ally"
  FuryEnters: { use: { who: { is: 'card' }, when: 'attempt', if: [{ atMe: true }], fx: [{ do: 'attempt' }, { do: 'intercept', n: 2 }], _more: true }, then: { when: 'blocked', if: [{ blockedBy: 'self' }], fx: [{ do: 'damage', n: 1, aggr: true, env: true, unpreventable: true, to: 'actor' }, { do: 'burn', to: 'card' }] } },   // Unleash Hell's Fury: "considered a 9-capacity infernal vampire" during that attempt
  GreatBeastAtEleven: (v, c) => c.on === 'play' ? { then: { when: 'any', if: [{ counters: { min: 11 } }], fx: [{ do: 'burn', to: 'bearer' }, { do: 'put', of: 'card', to: 'ready' }], _more: true } } : { none: true },   // Call the Great Beast: what it then is
  EntryCountersXPlus: v => ({ fx: [{ do: 'counter', n: 'X', to: 'card' }].concat(v ? [{ do: 'counter', n: v, to: 'card' }] : []) }),   // Reanimated Corpse
  EnterWithCountersPerOwnAnarch: () => F('counter', { n: { per: 'Anarch you control', n: 1 }, to: 'card' }),   // Hackerspace

  // ---- prices ----
  BurnSourceOnDeclare: { price: { burn: true } },   // Hunting the Quarry: burned as the action is declared, so it is not `late`
  DiscardNamedFromHand: v => ({ price: { discard: 1, discardOf: { named: v }, late: true } }),   // Shattering Crescendo
  PayLife: v => ({ price: { life: v, late: true } }),   // Rotting Behemoth
  PayPoolPerOtherEvent: { price: { pool: 'X', xIs: 'the number of other events in play' } },   // The Uncoiling
  BurnLibraryTop: v => F('put', { n: v, of: 'the top cards of your library', from: 'library', to: 'ash' }),   // Liquidation

  // ---- numbers for a while ----
  BleedIfTargetHasNoReadyUnlocked: v => F('bleed', { n: v, if: [{ count: { of: { kind: 'minion', side: 'target', ready: true, locked: false }, max: 0 } }] }),   // Codex of the Edenic Groundskeepers
  HostBleedThisTurn: (v, c) => F('bleed', { n: v, for: 'turn' }, host(c)),   // Andre LeRoux
  PoolIfSuccessful: v => F('pool', { n: v, to: 'me', when: 'after', if: [{ success: true }] }),   // I am Legion
  NoOtherEquipmentBleed: () => F('cannot', { of: 'increase this bleed', to: { kind: 'equipment', other: true }, for: 'action' }),   // Camera Phone
  AddInterceptX: () => F('intercept', { n: 'X' }),   // Angelica, The Canonicus
  AddVotesXLinear: v => ({ fx: [{ do: 'votes', n: v.mul === 1 ? 'X' : { per: 'X', n: v.mul } }, { do: 'votes', n: v.plus }] }),   // Awe: X+1, 2X+1
  GrantVotesAll: v => F('votes', { n: v.n, to: voters(v.voters, true) }),   // The Eldest Are Kholo
  NonCamarillaVotesMinus: v => F('votes', { n: -v, to: { kind: 'vampire', notsects: ['Camarilla'], n: 'all' } }),   // Camarilla Conclave
  OthersHandSmallerIfSame: v => F('hand', { n: -v, to: { kind: 'seat', side: 'others', n: 'all' }, for: 'unlock', if: [{ text: 'the two cards are the same' }] }),   // Babalawo Alafin
  ReduceBleedToZero: (v, c) => F('bleed', { set: 0 }, actor(c)),   // Visions of Zapathasura
  SectInterceptThisAction: v => F('intercept', { n: v[1], to: { sects: [v[0]] } }),   // Fiendish Tongue
  StealthForNextActions: () => F('stealth', { n: 1, for: 'turn', to: { kind: 'minion', side: 'mine', left: 'performing one of the next X actions' } }),   // Veil the Legions: X is the blood it burns, the line's price
  SetStrength: v => F('strength', { set: v }),   // Torn Signpost
  HandSizeUntilDiscard: v => Object.assign(F('hand', { n: v, to: 'me', for: 'turn' }), { more: true }),   // Fotini Katsikaris: until the discard phase, where the turn's own bonus lasts through it
  NotPathVotesMinus: v => F('votes', { n: -v[1], to: { kind: 'vampire', none: [{ path: v[0] }] } }),   // Absolute Tyranny
  TargetVotesPerCounter: () => F('votes', { n: { per: 'counter', n: 1 }, to: 'aim' }),   // Powerbase: Madrid

  // ---- blood, life, pool, counters ----
  BloodPerHostage: () => F('blood', { n: { per: 'vampire with any hostage counters', n: 1 }, to: 'aim' }),   // Carver's Meat Packing and Storage
  BloodToPickedUncontrolled: v => F('blood', { n: v, to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', younger: true, words: ['infernal'] } }),   // Tend the Flock
  BloodToTargetX: () => F('blood', { n: 'X', to: 'aim' }),   // Jake Washington: up to 4
  BurnIfNoBlock: v => F('blood', { n: -v, when: 'resolve', if: [{ text: 'they do not block this action' }] }),   // Forced Awakening
  MoveBloodXToUncontrolledTarget: (v, c) => F('move', { of: 'blood', n: 'X', from: from(c), to: 'aim' }),   // Grooming the Protégé: up to 3
  OwnReadyVampiresBloodToPool: () => F('move', { of: 'blood', n: 1, from: { kind: 'vampire', side: 'mine', ready: true, n: 'all' }, to: 'me' }),   // Tribute to the Master
  GainPoolIfReadyClan: v => F('pool', { n: v.n, to: 'me', if: [{ count: { of: { kind: 'vampire', side: 'mine', ready: true, clans: [v.clan] }, min: 1 } }] }),   // The Eternals of Sirius
  GiveBoonPool: () => F('move', { of: 'pool', n: 'X', from: 'me', to: 'aim' }),   // Life Boon
  StealPoolFromBoonTarget: () => F('move', { of: 'pool', n: 1, from: { kind: 'seat', left: 'the Methuselah you gave pool to' }, to: 'me' }),   // Life Boon
  PoisonPill: () => F('pool', { n: { per: 'pool the referendum makes you lose', n: -1 }, to: SEAT.actor, when: 'counted', if: [{ passed: true }] }),   // Poison Pill
  OpposingControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.foe }),   // Hell-for-Leather
  BurnPoolOrNoTransfers: v => ({ or: [{ fx: [{ do: 'pool', n: -v, to: 'whose' }] }, { fx: [{ do: 'cannot', of: 'use transfers', to: 'whose', when: 'influence' }] }] }),   // Leandro
  BurnPoolUnlessBurnVampire: v => ({ or: [{ fx: [{ do: 'pool', n: -v.pool, to: 'whose' }] }, { fx: [{ do: 'burn', to: { kind: 'vampire', min: v.cap, left: 'they control' } }, { do: 'burn', to: 'card' }] }] }),   // Antediluvian Awakening
  LockOrBurnPool: v => ({ or: [{ fx: [{ do: 'lock', to: 'card' }] }, { fx: [{ do: 'pool', n: -v, to: 'me' }] }] }),   // Bleeding the Vine
  PreyPaysOrBurnsLocations: v => ({ or: [{ fx: [{ do: 'pool', n: { per: 'location they control', n: -v }, to: 'prey' }] }, { fx: [{ do: 'burn', to: { kind: 'location', side: 'prey', n: 'all' } }] }], more: true }),   // Arika: chosen for each location
  CountersFromOwnBleed: v => F('counter', { n: { per: 'pool lost to the bleed', n: 1 }, to: 'card', if: [{ is: { who: 'actor', a: { clans: [v] } } }] }),   // Alamut
  PactCountersOnActing: v => Object.assign(F('counter', { n: v, of: 'pact', to: 'actor' }), { more: true }),   // Diabolic Lure: at their capacity or cost they become infernal
  TrapPresses: { goes: { to: 'play' }, fx: [{ do: 'counter', n: 3, to: 'card' }, { do: 'press', n: 1, press: 'continue', when: 'press', for: 'combat', pay: { counter: 1 } }, { do: 'burn', to: 'card', when: 'combatEnd' }], more: true },   // Trap: back to 3 each time a card is played
  HostageOnTorpor: v => F('counter', { n: 1, of: 'hostage', to: { kind: 'vampire', max: v, torpor: true, left: 'the vampire that went to torpor' } }),   // Carver's Meat Packing and Storage
  BurnTargetHostages: () => F('counter', { set: 0, of: 'hostage', to: 'aim' }),   // Carver's Meat Packing and Storage
  BloodToChosen: v => F('blood', { n: v, to: { kind: 'vampire', left: 'the chosen vampire' } }),   // The Rack
  BloodToEachUncontrolledOfSect: v => F('blood', { n: v[1], to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', sects: [v[0]], n: 'all' } }),   // Magnetic Authority
  GainBloodLostByOpponent: () => F('blood', { n: { lost: 'foe' } }),   // Taste of Vitae
  GainBloodPerMargin: (v, c) => ({ fx: [{ do: 'blood', n: { per: 'vote by which the referendum passed', n: 1 } }].concat(raw(c).terms ? [{ do: 'move', of: 'blood', n: raw(c).terms.UpToMargin, from: 'self', to: 'me', opt: true }] : []) }),   // Voter Captivation
  DistributeMargin: { more: true },   // Amici Noctis
  EatAshAllyToTarget: v => ({ fx: [{ do: 'put', of: { kind: 'ally', where: 'ash' }, from: 'ash', to: 'game' }, { do: 'life', n: v, to: 'aim' }] }),   // Putrescent Sustenance
  HuntingGroundLife: v => Object.assign(F('life', { n: v, to: 'aim' }), { more: true }),   // Burial Site Hunting Ground: not over its starting life
  CounterToTarget: v => ({ fx: { do: 'move', of: 'counter', n: 1, from: 'card', to: 'aim' }, then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'blood', n: { per: 'nightmare counter on them', n: -1 }, to: { kind: 'vampire', clans: [v], n: 'all' } }, { do: 'burn', to: 'card' }], _more: true } }),   // Week of Nightmares: "or is burned"
  CountersPerDamage: { then: [{ when: 'strike', if: [{ landed: true }], fx: [{ do: 'counter', n: { per: 'damage inflicted, prevented or not', n: -1 }, to: 'card' }] }, { when: 'strike', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }] }] },   // Weighted Walking Stick, as part A writes it
  CountersToUncontrolledTarget: () => F('move', { of: 'counter', n: 'all', from: 'card', to: 'aim' }),   // Wasserschloss Anif, Austria
  BleedOutcomeCounters: () => ({ fx: [{ do: 'counter', n: 1, to: 'card', if: [{ success: true }] }, { do: 'counter', n: -1, to: 'card', if: [{ success: false }] }] }),   // Forward Momentum
  CorruptMinionOfTarget: () => F('counter', { n: 1, of: 'corruption', to: { kind: 'minion', side: 'target' } }),   // The Platinum Protocol
  BurnCorruptionFromTarget: () => F('counter', { n: -1, of: 'corruption', to: 'aim' }),   // Aniel
  BurnAtInfluencePerPreyReady: { then: { when: 'influence', whose: 'mine', fx: [{ do: 'burn', to: 'card' }, { do: 'pool', n: { per: 'ready minion controlled by your prey', n: -1 }, to: 'me' }] } },   // Frontal Assault
  ControllerGainsPoolIfPrey: v => F('pool', { n: v, to: 'me', if: [{ text: 'that minion was controlled by your prey' }] }),   // Frontal Assault
  OpposingBurnsPoolIfOneReadyAfterCombat: v => F('pool', { n: -v, to: SEAT.aim, when: 'combatEnd', if: [{ text: 'only one combatant is ready' }] }),   // Abuse of Power
  PoolOrAshCardsPerCounter: () => ({ or: [{ fx: [{ do: 'pool', n: { per: 'counter', n: -1 }, to: 'prey' }] }, { fx: [{ do: 'put', n: { per: 'counter', n: 1 }, of: 'library cards at random', from: 'ash', to: 'game' }] }], more: true }),   // The Gate of Acheron: chosen anew for each counter
  PoolOrBloodPerCounter: () => ({ or: [{ fx: [{ do: 'pool', n: { per: 'counter', n: -1 }, to: 'whose' }] }, { fx: [{ do: 'blood', n: { per: 'counter', n: -1 }, to: { kind: 'vampire', left: 'they control' } }] }], more: true }),   // Smiling Jack, The Anarch: chosen anew for each counter
  PoolOrRandomCardsPerCounter: () => ({ or: [{ fx: [{ do: 'pool', n: { per: 'counter', n: -1 }, to: 'whose' }] }, { fx: [{ do: 'discard', n: { per: 'counter', n: 1 }, of: 'at random', to: 'whose' }] }], more: true }),   // Constant Revolution: "and/or"
  PoolWhenHostLeaves: v => ({ use: { who: { is: 'you' }, when: 'leave', if: [{ text: 'the attached minion is about to leave the ready region' }], price: { burn: true }, fx: [{ do: 'pool', n: v, to: 'me' }] } }),   // Priority Contract
  PreyBurnsPoolPerTorpor: () => ({ fx: [{ do: 'pool', n: { per: 'vampire in torpor they control', n: -1 }, to: 'prey' }, { do: 'burn', to: 'card', if: [{ count: { of: { kind: 'vampire', side: 'prey', torpor: true }, max: 0 } }] }] }),   // Augury of Doom
  UnlockBurnPoolUnlessReady: (v, c) => F('pool', { n: -v.pool, to: phase(c), if: [{ text: 'they control no ready ' + v.sect }] }),   // Anarch Revolt

  // ---- locked, unlocked ----
  LockMinionOfTarget: () => F('lock', { to: { kind: 'minion', side: 'target' }, opt: true }),   // Break the Bonds
  LockPreyVampires: v => F('lock', { to: { kind: 'vampire', side: 'prey', n: v }, opt: true }),   // Anarch Troublemaker: "up to two"
  LockMinionOfPrey: () => F('lock', { to: { kind: 'minion', side: 'prey', ready: true } }),   // Spirit Marionette
  LockOldestOfClan: v => F('lock', { to: { kind: 'vampire', clans: [v], left: 'one of the oldest that Methuselah controls' } }),   // Brujah Debate
  RotschreckEndsCombat: () => ({ fx: [{ do: 'ends' }, { do: 'lock', to: 'aim' }, { do: 'torpor', to: 'aim' }] }),   // Rötschreck
  Purge: { fx: [{ do: 'burn', to: 'card' }, { do: 'torpor', to: 'bearer' }, { do: 'torpor', to: { kind: 'vampire', side: 'others', ready: true, left: 'one from each other Methuselah, not older than this vampire' } }], more: true },   // Baltimore Purge: who chooses them
  HostAsIfUnlockedForAuspex: () => F('wake', { if: [{ text: 'only for attempting to block and for reaction cards that require Auspex' }] }),   // Helena
  LockFailedBlockers: () => F('lock', { to: { kind: 'minion', left: 'who attempt to block this action and fail' }, when: 'resolve' }),   // Faceless Night
  AllySkipsNextUnlock: () => F('cannot', { of: 'unlock', when: 'unlock', if: [{ is: { who: 'self', a: { kind: 'ally' } } }] }),   // On the Qui Vive
  NoUnlockThisAction: () => F('cannot', { of: 'unlock', to: { kind: 'minion' }, for: 'action' }),   // The Sleeping Mind
  StunAfterCombatIfClose: () => ({ fx: [{ do: 'lock', to: 'foe', when: 'combatEnd', if: [{ range: 'close' }] }, { do: 'cannot', of: 'unlock', to: 'foe', when: 'unlock', if: [{ range: 'close' }] }] }),   // Kiss of Cathari
  UnlockForCorruption: v => F('unlock', { opt: true, when: 'resolve', if: [{ success: true }, { text: 'they burn ' + v + ' of your corruption counters from a minion controlled by the target Methuselah' }] }),   // Revelation of the Serpent
  DiscardUnlockIfBleedSuccessful: v => F('unlock', { opt: true, pay: { blood: v.blood }, when: 'discard', if: [{ success: true }, { is: { who: 'self', a: { clans: [v.clan] } } }] }),   // Fiendish Tongue
  UnlockActingForActorBlood: v => F('unlock', { to: 'actor', opt: true, pay: { blood: v }, when: 'after' }),   // Gifts From Hereafter
  UnlockActingIfSuccessful: () => F('unlock', { to: 'actor', when: 'after', if: [{ success: true }] }),   // Warsaw Station
  TorporIfReferendumFails: () => F('torpor', { when: 'counted', if: [{ passed: false }] }),   // Theo Bell
  StolenToReadyForBlood: v => F('rescue', { to: 'aim', opt: true, pay: { blood: v } }),   // Graverobbing

  // ---- burned, moved ----
  BurnChosenInPlay: (v, c) => F('burn', { to: { kind: 'card', named: raw(c).terms.BurnNamedInPlay, where: 'play' }, opt: true }),   // Vessel
  RemoveActorToBurnTarget: () => ({ fx: [{ do: 'put', of: 'card', to: 'game' }, { do: 'burn', to: 'aim' }] }),   // Heartrender
  TargetToUncontrolled: () => F('put', { of: 'aim', to: 'uncontrolled' }),   // Pit of Contemplation
  UncontrolledTargetToReadyIfFull: () => F('put', { of: 'aim', to: 'ready', if: [{ text: 'the amount of blood equals or exceeds their capacity' }] }),   // Undue Influence
  TakeControlOfTargetUntilNextActionEnd: () => Object.assign(F('control', { of: 'aim', to: 'me', if: [{ text: 'until the end of the next action' }] }), { more: true }),   // Spirit Marionette: that minion must bleed your prey
  RemoveSelfWithoutCounters: { then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'put', of: 'card', to: 'game' }] } },   // Reanimated Corpse
  RemovedAfterSuccessOrWithoutInfernal: { then: [{ when: 'any', if: [{ count: { of: { kind: 'vampire', side: 'mine', words: ['infernal'] }, max: 0 } }], fx: [{ do: 'put', of: 'card', to: 'game' }] }, { when: 'after', if: [{ success: true }, { text: 'this ally performed the action' }], fx: [{ do: 'put', of: 'card', to: 'game' }] }] },   // Infernal Servitor
  RemoveUncontrolledForBlood: v => ({ fx: [{ do: 'put', n: 1, of: { kind: 'vampire', side: 'mine', other: true }, from: 'uncontrolled', to: 'game' }, { do: 'blood', n: v, to: 'aim' }] }),   // Malgorzata
  AshurTablets: { then: { when: 'enter', if: [{ count: { of: { kind: 'card', named: 'Ashur Tablets', side: 'mine' }, min: 3 } }], fx: [{ do: 'put', of: { kind: 'card', named: 'Ashur Tablets', n: 'all' }, from: 'play', to: 'game' }, { do: 'pool', n: 3, to: 'me' }, { do: 'put', n: 1, of: { kind: 'card' }, from: 'ash', to: 'hand' }, { do: 'put', n: 12, of: { kind: 'card' }, from: 'ash', to: 'library', opt: true }] } },   // Ashur Tablets: up to thirteen, one of them to the hand

  // ---- cards ----
  ExchangeForAnarchCard: () => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'ash' }, { do: 'put', n: 1, of: { kind: 'card', left: 'that requires an Anarch' }, from: 'ash', to: 'hand' }] }),   // Garibaldi-Meucci Museum
  StoreTopCards: v => F('put', { n: v, of: 'the top cards of your library', from: 'library', to: 'card' }),   // Shilmulo Tarot
  StoreFromOwnHand: () => F('put', { n: 1, of: { kind: 'card' }, from: 'hand', to: 'card' }),   // Storage Annex
  SwapPickedWithStored: () => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'card' }, { do: 'put', n: 1, of: 'the card on this card', from: 'card', to: 'hand' }] }),   // Storage Annex
  StoreFromPreyAsh: () => F('put', { n: 1, of: { kind: 'card', side: 'prey', where: 'ash' }, from: 'ash', to: 'card' }),   // The Erciyes Fragments
  StoredRemovedWhenBurned: { then: { when: 'leave', if: [{ text: 'the card played from here is burned' }], fx: [{ do: 'put', of: 'that card', to: 'game' }] } },   // The Erciyes Fragments
  AshCardToHandNamed: () => F('put', { n: 1, of: { kind: 'card' }, from: 'ash', to: 'hand' }),   // The Sargon Fragment
  AllyFromAshLocked: () => ({ fx: [{ do: 'put', n: 1, of: { kind: 'ally', any: [{ left: 'that requires a Hecata' }, { disc: 'obl' }] }, from: 'ash', to: 'ready' }, { do: 'lock', to: { kind: 'ally', left: 'the ally that was moved' } }] }),   // Hel-Blá
  RaiseNamedAllyFromAsh: v => F('put', { n: 1, of: { kind: 'ally', named: v }, from: 'ash', to: 'ready' }),   // Emerald Legionnaire
  RaiseAllyWhenEmpty: { then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }, { do: 'put', n: 1, of: { kind: 'ally', breeds: ['wraith', 'zombie'] }, from: 'ash', to: 'ready' }] } },   // Split the Veil
  SearchPutInPlayUpToX: v => Object.assign(F('put', v.vampire ? { n: 1, of: { kind: 'vampire', left: 'non-scarce, with capacity X or less' }, from: 'crypt', to: 'ready' } : { n: 1, of: { any: [{ kind: 'ally' }, { kind: 'retainer' }, { kind: 'equipment' }], left: 'costing X or less' }, from: 'library', to: 'play' }), { more: true }),   // Summon History: "and/or ash heap"
  SearchMageAlly: () => Object.assign(F('put', { n: 1, of: { kind: 'ally', words: ['mage'] }, from: 'library', to: 'play' }), { more: true }),   // Antonio d'Erlette: "and/or hand", one he could play, its cost paid
  HandToBottomX: () => Object.assign(F('put', { n: 'X', of: { kind: 'card' }, from: 'hand', to: 'library' }), { more: true }),   // Nehemiah: up to two, to the bottom
  ShuffleHandDrawUp: () => F('put', { n: 'all', of: { kind: 'card' }, from: 'hand', to: 'library' }),   // Nicomedes
  ExtraDrawPerReplacementThisCombat: () => F('draw', { n: 1, for: 'combat', if: [{ text: 'each time you replace a card' }] }),   // Infernal Pursuit
  OpponentOpenHandThisCombat: () => F('show', { of: 'hand', from: SEAT.foe, to: 'each', for: 'combat' }),   // Aura Reading
  BarCanceledThisTurn: () => F('cannot', { of: 'play the canceled card again', to: 'each', for: 'turn' }),   // Dark Influences
  RevealTopCard: v => ({ fx: [{ do: 'show', of: 'library', n: 1, from: 'me', to: 'each' }, { do: 'blood', n: -v.burn, if: [{ text: 'it is a master card' }] }, { do: 'stealth', n: v.stealth, if: [{ text: 'it is no master card' }] }] }),   // Gathii
  DrawThenBottom: () => ({ fx: [{ do: 'draw', n: 'X' }, { do: 'put', n: 'X', of: { kind: 'card' }, from: 'hand', to: 'library' }], more: true }),   // Heart of Nizchetus: up to 3, to the bottom
  DrawCryptThenRemove: () => ({ fx: [{ do: 'draw', n: 1, from: 'crypt' }, { do: 'put', n: 1, of: 'a crypt card', from: 'uncontrolled', to: 'game' }] }),   // Wider View
  DrawCryptOnEntry: () => F('draw', { n: 1, from: 'crypt', to: 'me' }),   // New Blood
  BurnHostCryptTopOut: (v, c) => ({ fx: [{ do: 'burn', to: c.host }, { do: 'draw', n: 1, from: 'crypt', to: 'me' }] }),   // Tupdog
  RemoveCryptTopAnarch: () => Object.assign(F('put', { n: 1, of: 'the top card of your crypt', from: 'crypt', to: 'game' }), { more: true }),   // Gilbert Duane: a Malkavian makes one of yours Anarch
  LaibonOrCryptDraw: v => ({ fx: [{ do: 'draw', n: 1, from: 'crypt', if: [{ is: { who: 'self', a: { sects: ['Laibon'] } } }] }, { do: 'unlock', if: [{ is: { who: 'self', a: { notsects: ['Laibon'], clans: v } } }] }], more: true }),   // Mozambique Allure: "becomes Laibon"
  SoulGemDraw: () => Object.assign(F('draw', { n: 1, from: 'crypt', to: 'me' }), { more: true }),   // Soul Gem of Etrius: a younger one comes into play with the Gem
  CryptForBloodIfBleedSuccessful: v => F('draw', { n: 1, from: 'crypt', opt: true, pay: { blood: v }, when: 'resolve', if: [{ success: true }] }),   // Enthrall
  ActingControllerDiscardsAtRandom: () => ({ fx: [{ do: 'show', of: 'hand', from: SEAT.actor }, { do: 'discard', n: 1, of: 'at random', to: SEAT.actor, opt: true }] }),   // Ilonka
  TargetMethuselahDiscards: v => F('discard', { n: v, to: 'target' }),   // Shroud of Decay
  RemovePreyAshToBurnPool: v => ({ fx: [{ do: 'put', n: v.remove, of: { kind: 'card', side: 'prey', where: 'ash' }, from: 'ash', to: 'game' }, { do: 'pool', n: -v.pool, to: 'prey' }] }),   // Shroud of Decay
  DeferReactionReplacement: () => F('cannot', { of: 'replace reaction cards', to: 'each', for: 'action' }),   // Consign to Oblivion

  // ---- the action ----
  TargetActsInCombat: () => Object.assign(F('lock', { to: 'aim' }), { more: true }),   // Deep Song: "considered the acting minion during that combat"
  AlliesCannotBlockUnless: v => F('cannot', { of: 'block', to: { kind: 'ally', none: [{ breeds: [v.toLowerCase()] }] }, for: 'action' }),   // Force of Personality
  MayJoinCombat: () => F('fight', { to: { kind: 'minion', side: 'others', left: 'the opposing minion of that combat' } }),   // Marie-Pierre
  CancelShield: { then: { when: 'asPlayed', if: [{ text: "a card is played that would cancel another Methuselah's minion card as it is played" }], fx: [{ do: 'cancel', of: 'card' }, { do: 'burn', to: 'card' }], _more: true } },   // Dark Influences: "its cost is not paid"
  NoEdgeThisAction: () => F('cannot', { of: 'gain the Edge', to: 'me', for: 'action' }),   // Leverage
  BlockToll: v => F('cost', { n: v, of: 'attempt', pay: { blood: v }, to: { kind: 'minion' }, for: 'action' }),   // Unthinkable Humiliation: blood or life
  BlockTollBlood: v => ({ fx: [{ do: 'cost', n: v, of: 'attempt', pay: { blood: v }, to: { kind: 'minion' }, for: 'action' }, { do: 'cannot', of: 'block', to: { kind: 'ally' }, for: 'action' }] }),   // Seeds of Terror: an ally has no blood to burn
  NextReactionCosts: v => F('cost', { n: v, of: 'the next reaction card', pay: { blood: v }, to: { kind: 'minion' }, for: 'action' }),   // Unleashing the Bestial Soul
  FailBlockForCorruption: () => { const q = { opt: true, if: [{ text: 'you burn 1 of your corruption counters from the blocking minion' }] }; return { fx: [{ do: 'cancel', of: 'attempt', ...q }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action', ...q }] }; },   // Enchanting Gaze
  EndActionIfBlocked: () => ({ fx: [{ do: 'lock', to: 'blocker', when: 'blocked', if: [{ blocked: true }] }, { do: 'cancel', of: 'action', when: 'blocked', if: [{ blocked: true }] }] }),   // Mirror Walk

  // ---- the combat ----
  RoundStrike: (v, c) => several([inner('Strike', v, c)], { opt: true, when: 'strike', for: 'round' }),   // Hunger of Marduk: "this round, this vampire can strike: …"
  ContinueAfterCombat: v => ({ fx: [{ do: 'goesOn', opt: true, when: 'combatEnd', if: [{ blocked: true }], pay: { blood: v.blood } }, { do: 'stealth', n: v.stealth, early: true, when: 'combatEnd', if: [{ blocked: true }] }] }),   // Form of Mist
  CloseManeuverForBlood: v => F('maneuver', { n: 1, opt: true, pay: { blood: v }, range: 'close' }),   // Dance with the Devil
  ContinuePressForOwnCombatant: (v, c) => F('press', { n: 1, press: 'continue' }, mate(c)),   // Mob Connections
  OnlyHandStrikes: () => F('cannot', { of: 'strike', to: 'each', for: 'round', but: 'hand' }),   // Immortal Grapple
  StrikeTollIfBlocks: v => F('cost', { n: v, of: 'strike cards', pay: { blood: v }, to: 'actor', for: 'combat', if: [{ blockedBy: 'self' }] }),   // Ensnare a Beast
  PreventXPlus: v => ({ fx: [{ do: 'prevent', n: 'X' }, { do: 'prevent', n: v }] }),   // Hidden Strength: X+1
  PreventGunStrikeAllowance: v => F('prevent', { n: v, of: 'gun strikes' }),   // Kevlar Vest
  PreventNonGun: v => F('prevent', { n: v, of: 'any other source than gun strikes' }),   // Kevlar Vest
  MayBurnToPreventInitialStrikes: v => F('prevent', { n: 'all', of: "the opposing minion's initial strike", opt: true, pay: { blood: v }, when: 'prevent', for: 'combat' }),   // Superior Mettle
  FleshOfMarble: v => F('prevent', { n: 'all', of: 'damage after the first in the same round', when: 'prevent', for: 'combat' }, v.aggravated ? {} : { aggr: false }),   // Flesh of Marble
  DrawOutBeast: v => ({ fx: [{ do: 'strength', n: 1, to: 'foe' }, { do: 'cannot', of: 'maneuver', range: 'long', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'end', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'use equipment', to: 'foe', for: 'combat' }].concat(v.damage ? [{ do: 'damage', n: 1, unpreventable: true, to: 'foe', when: 'press', for: 'combat' }] : []) }),   // Drawing Out the Beast
  OpposingNoCombatEndsThisRound: () => F('cannot', { of: 'end', to: 'foe', for: 'round' }),   // Sanguine Entrapment
  NoAmmo: { holds: { fx: [{ do: 'cannot', of: 'use ammo cards with this gun', to: 'bearer' }] } },   // Zip Gun
  PreRangeDamage: v => F('damage', { n: v, to: 'foe' }),   // Outside the Hourglass
  DamageOpponentNow: v => F('damage', { n: v, to: 'foe' }),   // Pulled Fangs
  DamageBlocker: v => F('damage', { n: v, env: true, unpreventable: true, to: 'blocker' }),   // Psychomachia
  DamageBledAnarchs: v => F('damage', { n: v, unpreventable: true, to: { sects: ['Anarch'], side: 'target', n: 'all' } }),   // Alonso Petrodon
  DamageTargets: v => Object.assign({ aim: { n: 2, left: 'up to two, controlled by a single Methuselah' } }, F('damage', { n: v, unpreventable: true, to: 'aim' })),   // Shattering Crescendo
  PreyChoosesMinionDamaged: v => F('damage', { n: v, unpreventable: true, to: { kind: 'minion', side: 'prey', ready: true, left: 'your prey chooses' } }),   // Gnaeus Aemilius Augustinus

  // ---- the referendum ----
  AutoPassFirstSabbatReferendum: () => F('pass', { for: 'turn', if: [{ text: 'the first referendum a Sabbat vampire you control calls on this turn' }] }),   // Día de los Muertos
  BarNonSectVotes: v => F('cannot', { of: 'vote', to: { kind: 'vampire', notsects: [v] }, for: 'action' }),   // Private Audience
  BarNonCamarillaVotes: () => F('cannot', { of: 'vote', to: { kind: 'vampire', notsects: ['Camarilla'] }, for: 'action' }),   // Closed Session
  FailIfTitleRequired: () => F('cancel', { of: 'referendum', if: [{ text: 'the referendum requires a titled vampire' }] }),   // Confusion of the Eye
  YawpCourtCombat: () => ({ price: { lock: true, lockSelf: true }, fx: [{ do: 'fight', to: 'actor' }, { do: 'damage', n: 2, env: true, when: 'combatEnd', if: [{ is: { who: 'actor', a: { ready: true } } }] }, { do: 'cancel', of: 'referendum', when: 'combatEnd', if: [{ is: { who: 'actor', a: { ready: false } } }] }] }),   // Yawp Court

  // ---- marks of their engine ----
  TakeBleedGain: { none: true },   // Forward Momentum: the order of two of its own effects

  // ---- what our words do not say (report-fx.md, "Wanted") ----
  CancelableForPool: { more: true },   // True Love's Face
  CancelableForPoolByTargetController: { more: true },   // Golconda: Inner Peace
  BecomesGun: { more: true },   // Zip Gun
  ChooseCircleOnEntry: { more: true },   // New Blood
  DiablerizeOpponentInsteadOfTorpor: { more: true },   // Amaranth
  MayRepeatThisTurn: { more: true },   // Nocturn
  MergeWithBase: () => Object.assign(F('unlock'), { more: true }),   // Legacy
  NotTakenByDiablerie: { more: true },   // Soul Gem of Etrius
  PetraResonance: { more: true },   // Petra Resonance
  TakeAnyAction: { more: true },   // Enkil Cog: "take an action"
  DueThisMinionPhase: { more: true },   // Puppet Master: it has to be done
});
