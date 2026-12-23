'use strict';
/* cards/words-fx.js -- zero-vtes's effects in part A's forty words (planning/SPEC-A-cards.md 2.5 and 2.6). One word a row, read by cards/defs.js (its
   header says what a patch may hold: `fx`, or `price` for what the player pays for the line, or `holds` / `then` / `use` for a line of its own that the word brings).
   `to` is left out when the one who plays or uses the line gets it. In a rider (`c.on === 'then'`) nobody uses the line: there `to` is always written, `c.host` is the
   minion the card is (`card`) or lies on (`bearer`), and what a player would pay elsewhere happens by itself. An effect our words say only in part carries `more: true`
   beside what they say; one they do not say at all is `{ more: true }`. How the words are used where part A leaves room:
     blood     on `a minion` it is blood or life; `life` where only an ally or a retainer can be meant
     move, put, control   `of` what (`card` = this card, `aim`, or filters), `from` where or whom, `to` where or who has it afterwards
     show      `of` what is looked at (hand, library, crypt), `from` whose, `n` how many cards; `to` who sees it, left out when it is the player
     strike    with `for`: every strike of that kind for so long ("damage from this vampire's hand strikes is aggravated this round")
     cannot    `of` is the list's word, or the words of the card where only a part of it is barred ("prevent with Fortitude")
     when + for   an effect that comes again: `when: 'prevent', for: 'combat'` is once in every round of it, as in part A's Carrion Crows
     left      in a filter of `to`: words that no key says; such a filter never says no */
const { KIND } = require('./defs.js');
const defs = () => require('./defs.js');                                           // asked for as a row is read: the two files need each other
const F = (word, ...o) => ({ fx: Object.assign({ do: word }, ...o) });
const lim = v => typeof v === 'object' ? v : { n: v };
const inner = (group, v, c) => defs().row('holds', group, v, c);
const fxOf = (v, c) => defs().row('fx', 'Effect', v, c);

/* ---- the line being read ---- */
const raw = c => { const L = c.L, d = c.def || {}; return (L._i !== undefined ? (d.modes || [])[L._i] : L._a !== undefined ? (d.abilities || [])[L._a] : L._r !== undefined ? (d.riders || [])[L._r] : null) || {}; };   // the definition's own line
const asks = (c, ...ws) => (raw(c).requires || []).some(r => ws.includes(typeof r === 'string' ? r : Object.keys(r)[0]));
const beside = (c, w) => (raw(c).effects || []).some(e => (typeof e === 'string' ? e : Object.keys(e)[0]) === w);
const is = (c, ...names) => names.includes(c.card.name);                           // the few places where one word stands for two printings
const auto = c => c.on === 'then';                                                 // it happens by itself: nobody pays, nobody uses it
const byHost = c => /^(Host|HostOutOfCombat|HostAnyCombat|ForOwnCombatant)$/.test(c.actor);

/* ---- whom an effect reaches ---- */
const host = c => auto(c) || c.on === 'use' && !byHost(c) ? { to: c.host } : {};    // "the host": the user of his own line; named in a rider and on a line somebody else uses
const isActor = c => !auto(c) && (c.L.act !== undefined || /^(ActingMinion|ActingCandidate|MasterForMinion)$/.test(c.actor) || byHost(c) && asks(c, 'ActorActing', 'ActingIsHost'));
const actor = c => isActor(c) ? {} : { to: 'actor' };                              // the acting minion: the user of a modifier, somebody else on a reaction or on a location
const OUT = /^(ForOwnCombatant|OwnOutOfCombat|HostOutOfCombat|HostAnyCombat|UnlockedOutOfCombat|OutOfCombatVampire|OutOfCombatMinion|Controller|Methuselah)$/;
const MATE = { kind: 'minion', side: 'mine', fight: true };
const mate = c => auto(c) ? { to: c.host } : OUT.test(c.actor) ? { to: c.L.aim ? 'aim' : MATE } : {};   // the combatant a line helps: the user, or the one he helps from outside
const phase = c => ({ mine: 'me', prey: 'prey', predator: 'predator' })[c.L.whose || 'mine'] || 'whose';   // "that Methuselah": the one whose phase it is
const BLOOD = c => c.L.aim && /^(ally|retainer)$/.test(c.L.aim.kind || '') ? 'life' : 'blood';
const SEAT = { actor: { kind: 'seat', side: 'actor' }, aim: { kind: 'seat', side: 'chosen' }, blocker: { kind: 'seat', left: "the blocking minion's controller" }, foe: { kind: 'seat', left: "the opposing minion's controller" }, that: { kind: 'seat', left: "that minion's controller" } };   // who controls a minion: the schema has a side for the acting and for the chosen one only
const voters = (v, all) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], q = { kind: 'vampire', ...(all ? {} : { side: 'mine' }), n: 'all' }; return w === 'Seraph' ? { ...q, words: ['Seraph'] } : w === 'Clan' ? { ...q, clans: [x] } : w === 'TitledSect' ? { ...q, titled: true, sects: [x] } : w === 'ClanSect' ? { ...q, clans: [x[0]], sects: [x[1]] } : w === 'Title' ? (x === 'Any' ? { ...q, titled: true } : { ...q, titles: [words(typeof x === 'string' ? x : Object.keys(x)[0])] }) : { ...q, left: words(w) }; };
const from = c => auto(c) ? c.host : 'self';                                       // whose blood it is, where the user gives his own
const NEXT = o => ({ do: 'cannot', of: 'unlock', when: 'unlock', ...o });          // "does not unlock as normal during their next unlock phase"
const ACTS = ['bleed', 'hunt', 'equip', 'employ', 'recruit', 'political', 'rescue', 'diab', 'anarch', 'rush', 'theft', 'card'];   // part A 2.1; "a non-bleed action" is all the others
const range = c => { const t = raw(c).terms, v = t && typeof t === 'object' ? Object.values(t)[0] : null; return v && typeof v === 'object' && v.max !== undefined ? v : null; };   // "2 to 5 blood", "up to 3 cards": how many the play may pick

const steal = (v, c) => Object.assign(F('control', { of: 'aim', to: 'me' }), c.L.act === 'card' ? { act: 'theft' } : {});

/* ---- a price where somebody uses the line, an effect where it happens by itself ---- */
const pays = (price, word, o) => (v, c) => auto(c) ? F(word, typeof o === 'function' ? o(v, c) : o) : { price: Object.assign({}, typeof price === 'function' ? price(v, c) : price, c.L.act ? { late: true } : {}) };

/* ---- wrappers ---- the effects of some patches with what the wrapper adds to each of them (a moment, a condition, how long) */
const several = (patches, add) => { const fx = [], out = {}, wrap = e => { const q = Object.assign({}, add, e), w = (add.if || []).concat(e.if || []); if (w.length) q.if = w; else delete q.if; return q; };
  for (const p of patches){ if (!p || p.more || p.price || p.st !== undefined || p.goes || p.terms) out.more = true; if (p && p.fx) fx.push(...[].concat(p.fx).map(wrap)); if (p && p.or) out.or = p.or.map(x => ({ fx: x.fx.map(wrap) })); for (const k of ['holds', 'then', 'use']) if (p && p[k]) out[k] = (out[k] || []).concat(p[k]); }
  if (fx.length) out.fx = fx; return out; };
const inside = (c, f) => { const was = c.wrapped; c.wrapped = true; try { return f(); } finally { c.wrapped = was; } };   // a row that would change the line itself must not do so from within a wrapper
const each = (v, c) => inside(c, () => [].concat(v).map(e => fxOf(e, c)));

/* ---- what a strike does beside its damage: a key on the strike the line has already named ---- */
const onStrike = o => (v, c) => { const fx = c.L.fx || [], i = fx.map(e => e.do).lastIndexOf('strike'); if (c.wrapped || i < 0) return { more: true }; c.L.fx = fx.map((e, k) => k === i ? Object.assign({}, e, typeof o === 'function' ? o(v, c) : o) : e); return { none: true }; };

/* ---- cards that are no minion: their filters of cards as ours ---- */
const words = s => String(s).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
const LABEL = l => { const w = words(l); return w === 'location' ? { kind: 'location' } : w === 'weapon' || w === 'gun' ? { kind: 'equipment', words: w === 'gun' ? ['weapon', 'gun'] : ['weapon'] } : { words: [w] }; };
const TYPE = t => ({ Equipment: { kind: 'equipment' }, Retainer: { kind: 'retainer' }, Ally: { kind: 'ally' } })[t] || { kind: 'card', words: [words(t)] };
function cards(v){   // a filter of library cards; what no key says stands in `left`
  if (Array.isArray(v)){ const q = {}; for (const x of v){ const p = cards(x); for (const k of Object.keys(p)) q[k] = Array.isArray(q[k]) && Array.isArray(p[k]) ? q[k].concat(p[k]) : k === 'left' && q.left ? q.left + ', ' + p.left : k === 'kind' && p.kind === 'card' && q.kind ? q.kind : p[k]; } return q; }
  const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? undefined : v[w];
  switch (w){
    case 'Any': return { kind: 'card' }; case 'Type': return TYPE(x); case 'HasLabel': return Object.assign({ kind: 'card' }, LABEL(x)); case 'Labeled': { const a = TYPE(x[0]), b = LABEL(x[1]); return Object.assign({}, a, b, { words: (a.words || []).concat(b.words || []) }); }
    case 'Discipline': return { kind: 'card', disc: x }; case 'Clan': return { kind: 'card', left: 'that requires a ' + x }; case 'NotClan': return { kind: 'card', left: 'that does not require a ' + x }; case 'Named': return { kind: 'card', named: x }; case 'NamedAny': return x.length > 1 ? { any: x.map(n => ({ named: n })) } : { kind: 'card', named: x[0] };
    case 'EquipmentWithout': case 'EquipmentCardWithout': return Object.assign({ kind: 'equipment' }, x.length ? { notwords: x.map(words) } : {}); case 'MeleeWeapon': return { kind: 'equipment', words: ['melee', 'weapon'] }; case 'RangedWeapon': return { kind: 'equipment', words: ['weapon'], left: 'ranged' }; case 'NonUniqueEquipment': return { kind: 'equipment', unique: false };
    case 'Location': return { kind: 'location' }; case 'MasterLocation': return { kind: 'location', words: ['master'] }; case 'AllyOrRetainer': return { any: [{ kind: 'ally' }, { kind: 'retainer' }] }; case 'NonUniqueNonMaster': return { kind: 'card', unique: false, notwords: ['master'] };
    case 'TypeRequiring': return Object.assign(TYPE(x[0]), { disc: x[1] }); case 'MinionCardRequiring': return { kind: 'card', notwords: ['master', 'event'], disc: x }; case 'MinionCard': return { kind: 'card', notwords: ['master', 'event'] };
    case 'RequiresDiscipline': return { kind: 'card', left: 'that requires a Discipline' }; case 'RequiresClan': return { kind: 'card', left: 'that requires a clan' }; case 'RequiresImbued': return { kind: 'card', left: 'that requires an imbued' };
    case 'PoolCostAtMost': return { kind: 'card', left: 'costing ' + x + ' or less pool' }; case 'CostAtMost': return { kind: 'card', left: 'costing ' + x + ' or less' }; case 'ActionCard': return { kind: 'card', left: 'an action card' }; case 'BleedActionCard': return { kind: 'card', words: ['action'], left: 'that bleeds' };
    case 'ConcealableWeapon': return { kind: 'equipment', words: ['weapon'], left: 'that Concealed Weapon can hold' }; }
  return { kind: 'card', left: words(w) };
}
/* the card a play picks from the hand: the definition's `terms` */
const handPick = c => { const t = raw(c).terms, w = typeof t === 'string' ? t : t ? Object.keys(t)[0] : '', x = t && typeof t === 'object' ? t[w] : null; return w === 'EmployFromHand' ? { of: Object.assign({}, cards(x), { kind: 'retainer' }) } : w === 'EmployFromHandIgnoring' ? { of: Object.assign({}, cards(x), { kind: 'retainer' }), more: true } : w === 'RecruitOrEmployFromHand' ? { of: { any: [{ kind: 'ally' }, { kind: 'retainer' }] }, to: 'play' } : w === 'EquipFromHand' ? { of: Object.assign({}, cards(x.filter), { kind: 'equipment' }), to: c.L.aim ? 'aim' : undefined, more: !!x.blood_share } : null; };
const fromHand = (v, c) => { const h = handPick(c); return h ? Object.assign(F('put', { of: h.of, from: 'hand' }, h.to ? { to: h.to } : {}), h.more ? { more: true } : {}) : { more: true }; };
const LOCK_TO = ['Visions of Zapathasura', 'Blanket of Night', 'Power of All', 'Savannah Runner', 'Irregular Protocol', 'Mole, The', 'Hide the Heart', "Haqim's Law: Judgment", 'Babble'];   // "Lock this vampire to …": a price, and only an unlocked one can pay it (rulebook, "Lock X to do Y")

const Effect = {
  // ---- what the action is, its stealth, where the card goes ----
  DeclareAction: (v, c) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], k = KIND[w] ? Object.assign({}, KIND[w]) : { Power: { act: 'card', st: 1 }, RedListHunt: { act: 'rush', st: 1, dir: true }, BurnImbued: { act: 'diab', st: 0, dir: true } }[w]; if (k && c.on === 'use' && /^(Political|EquipFound)$/.test(w)) k.st = 0; if (w === 'StealCard') k.fx = { do: 'control', of: 'card', to: 'me' }; return k || null; },   // an action a card in play grants has the stealth that is printed, and no other
  HuntAction: { act: 'hunt' },
  AddStealth: (v, c) => c.L.act && !c.wrapped ? { st: v, stAdd: true } : F('stealth', { n: v }, c.L.act ? {} : actor(c)),
  StealthForClan: v => F('stealth', { n: v.n, if: [{ is: { who: 'self', a: { clans: [v.clan] } } }] }),
  DirectedAtSourceController: { dir: true },                                        // Houngan, the Ghouls of Plaza Morería and Heartblood of the Clan print no Ⓓ: the action is directed when it is another's minion that performs it
  PutInPlay: { goes: { to: 'play' } },
  PutOnActor: { goes: { to: 'self' } },
  PutOnActorNow: { goes: { to: 'self' } },
  PutOnActorRemembering: { goes: { to: 'self' } },                                  // it remembers whom the action was directed at: its later line says "the same Methuselah"
  PutOnActorAfterCombat: { goes: { to: 'self' } },
  LockPlayedCard: { goes: { locked: true } },
  PutOnActorNowStacking: { goes: { to: 'self' } },
  PutOnOpponent: { goes: { to: 'foe' } },
  PutOnTarget: { goes: { to: 'aim' } },
  PutOnOpponentOnHit: v => Object.assign({ goes: { to: 'foe' } }, v.counters ? F('counter', { n: v.counters, to: 'card' }) : {}, v.only_one ? { there: { one: { kind: 'minion' }, of: 'card' } } : {}),
  StillYours: () => F('control', { of: 'card', to: 'me' }),
  EmployRetainer: v => ({ goes: { to: 'self' }, body: { life: v.life } }),
  Version: v => ({ body: { life: v.life, str: v.strength, bleed: v.bleed } }),      // "[ANI] As above, but this ally has 2 life and 1 strength"
  BecomesVampire: v => Object.assign({ body: { cap: v.born.capacity }, more: true }, v.idle ? F('cannot', { of: 'act', to: 'card', for: 'turn' }) : {}),
  EnterWithCounters: v => F('counter', { n: v, to: 'card' }),
  EnterWithCountersPerOwn: v => F('counter', { n: { per: v.clans.concat(v.allies.map(words)).join(' or ') + ' you control', n: 1 }, to: 'card' }),
  CountersFromActorCapacity: v => F('counter', { n: { per: v.half ? '2 capacity of the acting vampire, rounded down' : 'capacity of the acting vampire', n: 1 }, to: 'card' }),
  EntryRemoveFromAshOrBurn: { then: { when: 'enter', or: [{ fx: [{ do: 'put', n: 1, of: { any: [{ kind: 'ally' }, { kind: 'vampire' }], side: 'mine', where: 'ash' }, from: 'ash', to: 'game' }] }, { fx: [{ do: 'burn', to: 'card' }] }] } },
  ActingBloodToNewUpTo: v => F('move', { of: 'blood', n: v, from: 'self', to: 'card', opt: true }),   // "up to"
  ChooseTarget: { none: true },                                                     // the line's `aim` is the one the card remembers as chosen
  RechoosesOnControlChange: { more: true },

  // ---- prices ----
  LockSelf: pays({ lock: true }, 'lock', { to: 'card' }),
  BurnSelf: pays({ burn: true }, 'burn', { to: 'card' }),
  LockHost: (v, c) => c.on === 'use' && byHost(c) ? { price: { lockSelf: true } } : F('lock', { to: c.host }),
  LockActor: (v, c) => c.on === 'use' || is(c, ...LOCK_TO) ? { price: { lockSelf: true } } : F('lock', host(c)),
  HostBurnBlood: (v, c) => c.on === 'use' && (byHost(c) || asks(c, 'ActorBloodAtLeast')) ? { price: Object.assign({ blood: v }, c.L.act ? { late: true } : {}) } : F('blood', { n: -v }, { to: c.host }),
  HostBurnLife: pays(v => ({ life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
  BurnOwnLife: pays(v => ({ life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
  BurnActorBlood: pays(v => ({ blood: v }), 'blood', (v, c) => ({ n: -v, to: c.host })),   // "Burn 1 blood to …": part A 3.4
  PayBlood: v => ({ price: { blood: v, late: true } }),
  PayPool: pays(v => ({ pool: v }), 'pool', v => ({ n: -v, to: 'me' })),
  BurnConviction: pays(v => ({ conv: v }), 'counter', (v, c) => ({ n: -v, of: 'conviction', to: c.host })),
  BurnEdge: { price: { edge: true } },
  RemoveCounter: pays(v => ({ counter: v }), 'counter', v => ({ n: -v, to: 'card' })),
  SpendMasterPhaseAction: { price: { mpa: 1 } },
  SpendDiscardPhaseAction: (v, c) => (raw(c).windows || []).includes('DiscardPhaseAction') ? { none: true } : { price: { dpa: 1 } },   // that window says it already
  RemoveCountersX: { price: { counter: 'X' } },
  SpendTransfers: v => ({ price: { transfers: v } }),
  DiscardAtRandom: pays(v => ({ discard: v, discardOf: { raw: 'at random' } }), 'discard', v => ({ n: v, of: 'at random', to: 'me' })),
  RemoveOwnAshCards: v => Object.assign(F('put', { n: v, of: 'cards', from: 'ash', to: 'game' }), { more: true }),   // a price of the line with no key of its own
  OwnClanBurnsBlood: v => F('blood', { n: -1, to: { kind: 'vampire', side: 'mine', ready: true, clans: [v] } }),   // "burn 1 blood from a ready Tremere you control to …": another minion pays, so it is no price of the user's

  // ---- numbers for a while ----
  AddIntercept: v => F('intercept', { n: v }),
  AttemptingIntercept: (v, c) => F('intercept', { n: v }, asks(c, 'HostAttempting') ? {} : { to: c.L.aim ? 'aim' : 'blocker' }),
  YoungerIntercept: v => F('intercept', { n: v, to: { any: [{ kind: 'ally' }, { kind: 'vampire', younger: true }] } }),
  BurnForInterceptThisAction: () => F('intercept', { n: 1, opt: true, pay: { blood: 1 } }),
  BleedMod: (v, c) => F('bleed', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}, actor(c)),
  BleedModX: (v, c) => F('bleed', { n: 'X' }, v.limited ? { limited: true } : {}, actor(c)),
  ReduceBleed: (v, c) => F('bleed', { n: -v }, actor(c)),
  AddVotes: v => F('votes', { n: v }),
  AddVotesAgainst: v => F('votes', { n: v, of: 'against' }),
  AddVotesX: (v, c) => F('votes', { n: 'X' }, c.L.aim ? { to: 'aim' } : c.actor === 'Controller' ? { to: 'me' } : {}),
  MethuselahVotes: v => F('votes', { n: v.n, to: 'me' }),
  GrantVotes: v => F('votes', { n: v.n, to: voters(v.voters) }),
  StrengthThisRound: v => F('strength', { n: v, for: 'round' }),
  StrengthThisCombat: v => F('strength', { n: v }),
  StrengthThisAction: (v, c) => F('strength', { n: v, for: 'action' }, actor(c)),
  ReduceStealthToZero: (v, c) => F('stealth', { set: 0 }, actor(c)),
  ReduceStealth: (v, c) => F('stealth', { n: -v }, actor(c)),
  ActionStealthMinus: (v, c) => F('stealth', { n: -v }, actor(c)),
  HandSizeThisCombat: v => F('hand', { n: v, to: 'me', for: 'combat' }),
  HandSizeUntilUnlock: v => F('hand', { n: v, to: 'me', for: 'unlock' }),
  ReduceActionCost: (v, c) => F('cost', { n: -v, of: 'the card the action is performed with' }, actor(c)),
  PayActionWithCountersX: (v, c) => F('cost', { n: { per: 'counter burned', n: -1 }, of: { kind: 'equipment' } }, actor(c)),   // "use those counters to pay some or all of the cost of equipment they equip"
  HandSizeBonusUntilEndOfTurn: v => F('hand', { n: v, to: 'me', for: 'turn' }),

  // ---- blood, life, pool, counters ----
  AddHostBlood: (v, c) => F('blood', { n: v }, host(c)),
  BloodToTarget: v => F('blood', { n: v, to: 'aim' }),
  BloodToTargetToStart: v => Object.assign(F('blood', { n: v, to: 'aim' }), { more: true }),   // "not to exceed starting life"
  BloodToActing: (v, c) => F('blood', { n: v }, c.actor === 'Combatant' ? {} : actor(c)),
  BloodToUncontrolledTarget: v => ({ aim: { kind: 'vampire', side: 'mine', where: 'uncontrolled' }, fx: { do: 'blood', n: v, to: 'aim' } }),
  HuntingGroundBlood: v => F('blood', { n: v, to: 'aim' }),
  StealBloodFromTarget: v => F('move', { of: 'blood', n: v, from: 'aim' }),
  StealPoolFromTarget: v => F('move', { of: 'pool', n: v, from: 'aim', to: 'me' }),
  BloodToCard: v => F('move', { of: 'blood', n: v, from: 'aim', to: 'card' }),
  MoveBloodTargetToPoolX: (v, c) => Object.assign(F('move', { of: 'blood', n: 'X', from: 'aim', to: 'me' }), range(c) ? { more: true } : {}),   // Villein: "2 to 5"
  HostBloodToPool: (v, c) => Object.assign({ who: c.host === 'bearer' ? { is: 'seat', side: 'bearer' } : { is: 'you' } }, c.host === 'bearer' ? { whose: 'bearer' } : {}, F('move', { of: 'blood', n: v, from: c.host, to: 'me' })),   // "during their master phase, this vampire's controller can …"
  PoolToHostBlood: (v, c) => Object.assign({ who: c.host === 'bearer' ? { is: 'seat', side: 'bearer' } : { is: 'you' } }, c.host === 'bearer' ? { whose: 'bearer' } : {}, F('move', { of: 'pool', n: v, from: 'me', to: c.host })),
  TargetBurnLife: (v, c) => F(BLOOD(c), { n: -v, to: 'aim' }),
  TargetBurnsBlood: v => F('blood', { n: -v, to: 'aim' }),
  TargetRetainerBurnsLife: v => F('life', { n: -v, to: 'aim' }),
  BlockerBurnsBloodOrLife: v => F('blood', { n: -v, to: 'blocker' }),
  BloodToTargetFull: () => F('blood', { n: { per: 'blood it lacks to its capacity', n: 1 }, to: 'aim' }),
  HostBloodToTarget: (v, c) => F('move', { of: 'blood', n: v, from: from(c), to: 'aim' }),
  HostBloodToUncontrolledTarget: (v, c) => F('move', { of: 'blood', n: v, from: from(c), to: 'aim' }),
  DistributeToUncontrolled: (v, c) => F('move', { of: 'blood', n: v.n, from: from(c), to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', clans: [v.clan], ...(v.n > 1 ? { left: 'shared out as you like' } : {}) }, opt: true }),
  UncontrolledSourceBloodToTarget: (v, c) => F('move', { of: 'blood', n: v, from: { kind: 'vampire', where: 'uncontrolled', ...(raw(c).terms === 'PreySlot' ? { side: 'prey' } : {}) }, to: 'aim' }),
  PreyUncontrolledBloodToPool: v => F('move', { of: 'blood', n: v, from: { kind: 'vampire', side: 'prey', where: 'uncontrolled' }, to: 'prey' }),
  GainPool: v => F('pool', { n: v, to: 'me' }),
  MayGainPool: v => F('pool', { n: v, to: 'me', opt: true }),
  ActingControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.actor }),
  PreyBurnsPool: v => F('pool', { n: -v, to: 'prey' }),
  BurnPool: (v, c) => F('pool', { n: -v, to: phase(c) }),
  TheirControllerBurnsPool: (v, c) => F('pool', { n: -v, to: raw(c).hook === 'HostToTorpor' ? (c.host === 'card' ? 'me' : 'bearerSeat') : SEAT.that }),
  AddCounter: v => F('counter', { n: v, to: 'card' }),
  MayAddCounter: () => F('counter', { n: 1, to: 'card', opt: true }),
  RemoveAllSourceCounters: (v, c) => auto(c) || c.L.act ? F('counter', { set: 0, to: 'card' }) : { price: { counter: 'all' } },
  TargetCardCounterToPool: () => F('move', { of: 'counter', n: 1, from: 'aim', to: 'me' }),
  CounterToTargetBlood: () => F('move', { of: 'counter', n: 1, from: 'card', to: 'aim' }),
  AtCountersBurnAndGain: v => ({ then: { when: 'any', if: [{ counters: { min: v.at } }], fx: [{ do: 'burn', to: 'card' }, { do: 'pool', n: v.pool, to: 'me' }] } }),
  TargetControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.aim }),
  BlockerControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.blocker }),
  BurnSelfUnlessPool: v => ({ or: [{ fx: [{ do: 'pool', n: -v, to: 'me' }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),
  PoolToCounter: (v, c) => F('move', { of: 'pool', n: v, from: auto(c) ? phase(c) : 'me', to: 'card' }),
  BurnSelfWithoutCounters: () => ({ then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }] } }),
  BurnSelfAtCounters: v => ({ then: { when: 'any', if: [{ counters: { min: v } }], fx: [{ do: 'burn', to: 'card' }] } }),
  OpposingBloodOntoCard: v => ({ goes: { to: 'play' }, fx: [{ do: 'move', of: 'blood', n: v.n, from: 'foe', to: 'card' }].concat(v.back_after_combat ? [{ do: 'move', of: 'blood', n: 'all', from: 'card', to: 'foe', when: 'combatEnd' }, { do: 'burn', to: 'card', when: 'combatEnd' }] : []) }),
  EatAshAlly: v => ({ fx: [{ do: 'put', of: { kind: 'ally', where: 'ash' }, from: 'ash', to: 'game' }, { do: 'blood', n: v.blood }].concat(v.unlock ? [{ do: 'unlock' }] : []) }),
  CannotGainLife: { holds: { fx: [{ do: 'cannot', of: 'gain life', to: 'card' }] } },

  // ---- locked, unlocked, awake ----
  UnlockActor: (v, c) => F('unlock', auto(c) ? host(c) : {}),
  UnlockHost: (v, c) => F('unlock', host(c)),
  UnlockTarget: () => F('unlock', { to: 'aim' }),
  UnlockActing: (v, c) => F('unlock', actor(c)),
  UnlockActorAtDiscard: () => F('unlock', { when: 'discard' }),
  UnlockActorIfSuccessful: () => F('unlock', { when: 'after', if: [{ success: true }] }),
  UnlockForBloodIfSuccessful: v => F('unlock', { opt: true, pay: { blood: v }, when: 'after', if: [{ success: true }] }),
  UnlockAtEndIfReady: () => F('unlock', { when: 'after', if: [{ is: { who: 'self', a: { ready: true } } }] }),
  UnlockSelf: () => F('unlock', { to: 'card' }),
  SkipNextUnlock: (v, c) => ({ fx: NEXT(host(c)) }),
  HostBurnBloodToUnlock: (v, c) => auto(c) ? F('unlock', host(c), { opt: true, pay: { blood: 1 } }) : { price: { blood: 1 }, fx: { do: 'unlock' } },
  UnlockRecruiterOnFirst: () => F('unlock', { if: [{ text: 'this is their first successful recruit ally action this turn' }] }),
  LockTarget: () => F('lock', { to: 'aim' }),
  Stun: () => ({ fx: [{ do: 'lock', to: 'aim' }, NEXT({ to: 'aim' })] }),   // the keyword: locked, and it does not unlock in its next unlock phase
  LockAttempting: () => F('lock', { to: 'blocker' }),
  LockTargetCard: () => F('lock', { to: 'aim' }),
  ToggleLockTarget: () => ({ or: [{ fx: [{ do: 'lock', to: 'aim' }] }, { fx: [{ do: 'unlock', to: 'aim' }] }] }),
  NoLockForBlock: () => F('cannot', { of: 'lock for blocking this action', for: 'action' }),
  LockIfNoBlock: () => F('lock', { when: 'after', if: [{ text: 'they did not block this action' }] }),
  Wake: () => F('wake'),
  WakeTarget: () => F('wake', { to: 'aim' }),
  LeaveIncapacitated: () => ({ fx: [{ do: 'rescue' }, { do: 'life', set: 1 }] }),   // the rulebook's for every imbued: no card prints it
  TargetLeavesTorpor: () => F('rescue', { to: 'aim' }),

  // ---- burned, stolen, moved ----
  BurnTargetCard: () => F('burn', { to: 'aim' }),
  BurnTargetMinion: () => F('burn', { to: 'aim' }),
  BurnActingMinion: (v, c) => F('burn', actor(c)),
  BurnAtActionEnd: () => F('burn', { to: 'card', when: 'after' }),
  BurnOthersLabeledOnTarget: v => F('burn', { to: { kind: 'card', words: [words(v)], other: true, n: 'all', left: 'on that minion' } }),
  RemoveTargetForPool: () => ({ fx: [{ do: 'put', of: 'aim', to: 'game' }, { do: 'pool', n: { per: 'capacity or cost of that minion', n: 1 }, to: SEAT.aim }] }),
  ShuffleSourceIntoLibrary: () => F('put', { of: 'card', to: 'library' }),           // shuffled into it: the top or the bottom of it is marked `more`
  MoveBetweenVampires: v => F('move', { of: 'blood, equipment' + (v.retainers ? ' and/or retainers' : ''), from: 'aim', to: { kind: 'vampire', side: 'mine', ready: true, other: true, ...(v.sect ? { sects: [v.sect] } : {}) } }),
  BurnSource: () => F('burn', { to: 'card' }),
  EntryBurnAllyOrRetainer: { then: { when: 'enter', fx: [{ do: 'burn', to: { any: [{ kind: 'ally', side: 'mine' }, { kind: 'retainer', side: 'mine' }] } }] } },
  StealTargetVampire: steal,
  StealTargetAlly: steal,
  StealTargetCard: steal,
  StealLocation: steal,
  PredatorTakesControl: () => F('control', { of: 'card', to: 'predator' }),
  GiveToPrey: () => F('control', { of: 'card', to: 'prey' }),
  TakeControlOfHost: (v, c) => ({ fx: [{ do: 'unlock', to: c.host }, { do: 'control', of: c.host, to: 'me', for: 'turn' }] }),

  // ---- cards from the library, the hand, the ash heap ----
  SearchToHand: v => F('put', { of: cards(v.filter), from: 'library', to: 'hand' }),
  SearchLibraryToHand: v => F('put', { of: cards(v.filter), from: 'library', to: 'hand' }),
  CryptClanToUncontrolled: v => ({ fx: [{ do: 'put', of: { kind: 'vampire', ...(v.clan ? { clans: [v.clan] } : {}), ...(v.younger ? { younger: true } : {}), ...(v.with ? { disc: v.with } : {}), ...(v.max_level && v.max_level[1] === 0 ? { noDisc: v.max_level[0] } : {}), ...(v.scarce ? { left: 'scarce' } : v.max_level && v.max_level[1] ? { left: 'without superior ' + v.max_level[0] } : {}) }, from: 'crypt', to: 'uncontrolled' }].concat(v.blood ? [{ do: 'blood', n: v.blood, to: { kind: 'vampire', where: 'uncontrolled', left: 'the one that was moved' } }] : []) }),
  CryptNamedToUncontrolled: v => F('put', { of: { kind: 'vampire', named: v }, from: 'crypt', to: 'uncontrolled' }),
  CryptTopToUncontrolled: (v, c) => F('draw', { n: 1, from: 'crypt' }, auto(c) ? { to: 'me' } : {}),
  DrawThenDiscardDown: (v, c) => F('draw', { n: v }, auto(c) ? { to: 'me' } : {}),
  SearchEquip: v => F('put', { of: Object.assign(cards(v), { kind: 'equipment' }), from: 'library' }),
  ExchangeHandForAsh: v => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'ash' }, { do: 'put', n: 1, of: cards(v), from: 'ash', to: 'hand' }] }),
  AshCardToLibraryBottom: () => Object.assign(F('put', { n: 1, of: { kind: 'card' }, from: 'ash', to: 'library' }), { more: true }),   // to the bottom of it
  ReorderTop: v => ({ fx: [{ do: 'show', of: 'library', n: v.n, from: 'me' }].concat(v.unlock ? [{ do: 'unlock' }] : []), more: true }),   // and put back in any order
  RevealCryptTop: v => ({ fx: [{ do: 'show', of: 'crypt', n: 1, from: 'me', to: 'each' }, { do: 'draw', n: 1, from: 'crypt', if: [{ text: 'the top card of your crypt is a ' + v.clan }] }], more: true }),
  DiscardFromTargetHand: () => ({ fx: [{ do: 'show', of: 'hand', from: 'aim' }, { do: 'discard', n: 1, of: 'a card of your choice', to: 'aim' }] }),
  EmployNamed: fromHand,
  EquipNamed: fromHand,

  // ---- the action ----
  EnterCombatWithTarget: (v, c) => Object.assign(F('fight', { to: 'aim' }), c.L.act === 'card' ? { act: 'rush' } : {}),
  QueueCombatWithAttempting: v => F('fight', { to: 'blocker', queued: true }, v.after_resolution ? { when: 'after' } : {}),
  QueueCombatWithOpponent: () => F('fight', { to: 'foe', queued: true }),
  SlaveTakesCombat: () => ({ fx: [{ do: 'unlock', to: 'actor' }, { do: 'fight', to: 'blocker' }] }),   // the rulebook's for every slave: no card prints it
  ContinueUnblocked: () => F('goesOn'),
  ContinueAfterResolution: () => F('goesOn'),
  ContinueFreeAfterCombat: v => F('goesOn', { when: 'combatEnd', if: [{ blocked: true }].concat(v.length ? [{ act: ACTS.filter(a => !v.map(words).includes(a)) }] : []) }),
  BlockFails: () => ({ fx: [{ do: 'goesOn' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  RedirectBleed: () => F('retarget', { to: 'aim' }),
  AttemptBlock: () => F('attempt'),
  TargetAttemptsBlock: v => ({ fx: [{ do: 'unlock', to: 'aim' }, { do: 'attempt', to: 'aim' }].concat(v ? [{ do: 'intercept', n: v, to: 'aim' }] : []) }),
  AttemptFails: () => ({ fx: [{ do: 'cancel', of: 'attempt' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  TargetCannotBlock: () => F('cannot', { of: 'block', to: 'aim', for: 'action' }),
  VampiresCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'vampire' }, for: 'action' }),
  AlliesCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'ally' }, for: 'action' }),
  TargetNoReactions: () => F('cannot', { of: 'react', to: 'aim', for: 'action' }),
  VampireBlockToll: v => F('cost', { n: v, of: 'attempt', pay: { blood: v }, to: { kind: 'vampire' }, for: 'action' }),
  VeilThins: v => ({ fx: [{ do: 'cost', n: 1, of: 'attempt', pay: { blood: 1 }, to: { kind: 'minion', noDisc: v }, for: 'action' }, { do: 'cannot', of: 'block', to: { kind: 'ally', noDisc: v }, for: 'action' }] }),   // "(allies cannot burn blood)"
  CancelPlayed: v => Object.assign(F('cancel', { of: 'card' }), v && v.refund ? { more: true } : {}),   // `refund`: "and its cost is not paid"
  ActionFails: () => F('cancel', { of: 'action' }),
  ActingBurnsOrFails: v => F('cancel', { of: 'action', if: [{ text: 'unless the acting minion burns ' + v.n + ' blood' + (v.or_life ? ' or life' : '') }] }),
  CoinFlipActionFails: (v, c) => { const q = { if: [{ text: 'a flipped coin shows tails' }] }; return { fx: [{ do: 'cancel', of: 'action', ...q }].concat(v.toll_pool ? [{ do: 'pool', n: -v.toll_pool, to: SEAT.actor, ...q }, { do: 'lock', to: 'actor', ...q }] : []) }; },
  EndBlockedAction: (v, c) => ({ fx: [Object.assign({ do: 'unlock' }, actor(c)), { do: 'cancel', of: 'action' }].concat(is(c, 'Change of Target', 'Obedience') ? [Object.assign({ do: 'cannot', of: 'the same action', for: 'turn' }, actor(c))] : []) }),
  EndBlockedActionLocked: (v, c) => ({ fx: [{ do: 'cancel', of: 'action' }].concat(is(c, 'Obedience') ? [{ do: 'cannot', of: 'the same action', to: 'actor', for: 'turn' }] : []) }),
  ActionLayer: (v, c) => { const w = Object.keys(v)[0], x = v[w], I = (to, n) => F('intercept', { n, to });
    if (w === 'ReactionBloodCost') return F('cost', { n: x, of: { kind: 'card', words: ['reaction'] }, pay: { blood: x }, to: { kind: 'minion' }, for: 'action' });
    if (w === 'InterceptMod') return I({ kind: x.younger_than === 0 ? 'ally' : 'minion' }, x.n); if (w === 'InterceptModVampiresBelow') return I({ kind: 'vampire', max: x.capacity - 1 }, x.n); if (w === 'InterceptModWithout') return I({ kind: 'minion', none: x.without.map(d => d === 'FLIGHT' ? { words: ['flight'] } : { disc: d }) }, x.n);
    if (w === 'CorruptedInterceptMod') return I({ kind: 'minion', left: 'with any corruption counters' }, x); if (w === 'MonsterInterceptMod') return I({ kind: 'minion', left: 'monsters' }, x); return { more: true }; },

  // ---- the combat ----
  EndCombat: () => F('ends'),
  NewRound: () => F('goesOn', { of: 'combat' }),
  CombatEndsAfterStrike: v => F('ends', v.unless_dodged ? { if: [{ text: 'unless this strike is dodged' }] } : {}),
  Maneuver: (v, c) => F('maneuver', { n: 1 }, mate(c)),
  OptionalManeuver: (v, c) => F('maneuver', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  Press: (v, c) => F('press', { n: 1 }, mate(c)),
  OptionalPress: (v, c) => F('press', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  PressThisRound: (v, c) => F('press', { n: 1, opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),   // Form of the Wolf prints "this combat"; the ruling says this round [TOM 19960521] [ANK 20180110]
  NextRoundManeuver: () => F('maneuver', { n: 1, opt: true, if: [{ text: 'another round of combat occurs' }] }),
  OpposingNoDodgeThisRound: () => F('cannot', { of: 'dodge', to: 'foe', for: 'round' }),
  OpposingRestraint: v => ({ fx: [{ do: 'cannot', of: 'maneuver', range: 'close', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'continue', to: 'foe', for: 'combat' }].concat(v.equipment ? [{ do: 'cannot', of: 'use equipment', to: 'foe', for: 'combat' }] : []) }),
  AdditionalStrikes: v => F('strikes', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}),
  AggravatedHands: () => F('strike', { kind: 'hand', aggr: true, for: 'round' }),
  AggravatedHandsThisAction: (v, c) => F('strike', { kind: 'hand', aggr: true, for: 'action' }, actor(c)),
  AggravatedHandsThisCombat: () => F('strike', { kind: 'hand', aggr: true, for: 'combat' }),
  WeaponStrikePlus: v => F('strike', { kind: 'weapon', of: 'aim', plus: v }),         // the chosen weapon's own strike, at so much more
  LoadGun: v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], q = { to: 'foe', when: 'strike', for: 'combat' }, g = { text: 'this minion strikes with this gun' };
    if (w === 'CaselessRounds') return F('strikes', { n: 1, limited: true, opt: true, of: 'this gun', when: 'more', for: 'combat', if: [g] }); if (w === 'AggravatedDamage') return { fx: [{ do: 'damage', n: x.n, aggr: true, ...q, if: [g] }, { do: 'burn', to: { kind: 'equipment', words: ['weapon', 'gun'], left: 'this gun' }, when: 'strike' }] };
    if (w === 'DamageByRange') return { fx: x.close === x.long ? [{ do: 'damage', n: x.close, ...q, if: [g] }] : [{ do: 'damage', n: x.close, ...q, if: [g, { range: 'close' }] }, { do: 'damage', n: x.long, ...q, if: [g, { range: 'long' }] }] }; return { more: true }; },
  HandStrikeDamageThisCombat: v => F('strike', { kind: 'hand', plus: v, for: 'combat' }),
  AdditionalStrikeOnly: (v, c) => { const p = inner('Strike', v.kind, c); return p && p.fx ? F('strikes', [].concat(p.fx)[0], { do: 'strikes', n: 1 }, v.limited ? { limited: true } : {}) : { more: true }; },   // "with 1 additional strike: dodge"
  CommittedStrike: (v, c) => { const p = inner('Strike', v, c); return p ? { fx: [].concat(p.fx || [], { do: 'maneuver', n: 1, opt: true, ...(asks(c, 'ManeuverToClose') ? { range: 'close' } : {}) }), ...(p.more ? { more: true } : {}) } : { more: true }; },
  CommitStrike: { none: true },
  UndodgeableStrike: onStrike({ sure: true }),
  AggravatedStrike: onStrike({ aggr: true }),
  FirstStrike: onStrike({ first: true }),
  FortitudeProofStrike: () => F('cannot', { of: 'prevent with Fortitude', to: 'foe', for: 'strike' }),
  NullifyOpposingWeapons: () => F('cannot', { of: 'damage with weapons', to: 'foe', for: 'round' }),
  Prevent: (v, c) => F('prevent', { n: v }, mate(c)),
  PreventNonAggravated: (v, c) => F('prevent', { n: v, aggr: false }, mate(c)),
  PreventStrike: (v, c) => F('prevent', { n: v.n, of: 'strike' }, v.aggravated ? {} : { aggr: false }, mate(c)),
  PreventStrikeDamage: (v, c) => F('prevent', { n: 'all', of: 'strike' }, mate(c)),
  PreventOpposingStrikesThisRound: (v, c) => F('prevent', { n: 'all', of: 'strike', for: 'round' }, mate(c)),
  PreventThisRound: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'round' }),
  PreventEachRound: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'combat' }),
  EnvironmentalDamage: v => F('damage', { n: v.n, env: true, to: 'foe', when: 'strike', for: 'combat' }, v.close ? { if: [{ range: 'close' }] } : { ranged: true }),
  DamageAfterResolution: (v, c) => F('damage', { n: v.n, env: true, unpreventable: true, when: 'after' }, v.aggravated ? { aggr: true } : {}, actor(c)),
  DamageAfterCombatIfClose: v => F('damage', { n: v, unpreventable: true, to: 'foe', when: 'combatEnd', if: [{ range: 'close' }] }),
  UnpreventableDamageTarget: v => F('damage', { n: v, unpreventable: true, to: 'aim' }),
  StrikeSelfDamage: v => F('damage', { n: v.n, env: true }, v.aggravated ? { aggr: true } : {}, v.close_only ? { if: [{ range: 'close' }] } : {}),
  BearerDamageOncePerCombat: v => F('damage', { n: v, env: true, if: [{ text: 'only once each combat' }] }),
  OpponentToTorporOrBurned: (v, c) => { const T = { do: 'torpor', to: 'foe' }, B = { do: 'burn', to: 'foe' }; return { fx: asks(c, 'OpponentVampire') ? [T] : asks(c, 'OpponentAlly') ? [B] : [{ ...T, if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] }, { ...B, if: [{ is: { who: 'foe', a: { kind: 'ally' } } }] }] }; },
  BurnOpponentInsteadOfTorpor: (v, c) => F('burn', { to: 'foe' }, c.L.when === 'leave' ? {} : { if: [{ text: 'they would go to torpor during the resolution of this strike' }] }),
  ImmuneNonAggravated: { holds: { fx: [{ do: 'cannot', of: 'take non-aggravated damage', to: 'card' }] } },
  ActorTakesAggravated: v => F('damage', { n: v.damage, aggr: true, env: true, unpreventable: true }, v.avoid_for ? { if: [{ text: 'unless they burn ' + v.avoid_for + ' blood' }] } : {}),
  AimExtraDamage: v => ({ fx: [{ do: 'damage', n: v.n, to: 'foe', if: [{ landed: true }] }].concat(v.no_press ? [{ do: 'cannot', of: 'press', to: 'foe', for: 'round', if: [{ landed: true }] }] : []) }),   // of the strike's own kind
  OpposingCombatCardsCost: v => F('cost', { n: v, of: { kind: 'card', words: ['combat'] }, pay: { blood: v }, to: 'foe', for: 'combat' }),

  // ---- the referendum ----
  ActingAbstains: () => F('abstain', { to: 'actor' }),
  Abstain: v => ({ fx: [{ do: 'abstain', to: 'aim' }].concat(v.lock ? [{ do: 'lock', to: 'aim' }] : [], v.burn ? [{ do: 'blood', n: -v.burn, to: 'aim' }] : []) }),
  CancelReferendum: (v, c) => ({ fx: [{ do: 'cancel', of: 'referendum' }].concat(v.unlock_acting ? [{ do: 'unlock', to: 'actor' }] : [], is(c, 'T.J.') ? [] : [{ do: 'put', of: 'the political action card that called it', to: 'hand' }], v.forbid_repeat ? [{ do: 'cannot', of: 'the same political action', to: { kind: 'minion', side: 'actor' }, for: 'turn' }] : []) }),   // T.J. does not print that the card comes back

  // ---- marks of their engine, and labels ----
  Frenzy: { none: true },                                                           // the card's `words`, not the line's; the definitions put it on the level that has it
  SameActionAs: { none: true },                                                     // two abilities of theirs that are one printed action

  // ---- what our words do not say (report-fx.md, "Wanted") ----
  RepresentsTitle: { more: true },
  BecomesWeapon: { more: true },
  ActsWhenRecruited: { more: true },
  CancelableByDiscardingCombat: { more: true },
  NextRoundClose: { more: true },
  MandatoryAction: { more: true },
  GrantDiscardAction: { more: true },
  GainMasterPhaseAction: { more: true },
  CanceledGetsMasterAction: { more: true },
  GainTransfers: { more: true },
  SetRange: { more: true },
  BleedPoolCap: { more: true },
  TargetBecomesSect: { more: true },
  DawnOperation: { more: true },
  PlayableFromStore: { more: true },

  // ---- wrappers: what stands inside is read by its own table (words-holds.js). A word missing there is counted there, and the wrapper only says that it is not whole ----
  Layer: (v, c) => inner('Layer', v, c) || { more: true },
  Strike: (v, c) => inner('Strike', v, c) || { more: true },
  If: (v, c) => several(each(v.then, c), { if: defs().conds(v.requires, c, v.on === 'Acting' ? 'actor' : 'self') }),
  IfBleedSuccessful: (v, c) => { const p = several(each(v, c), { when: 'resolve', if: [{ success: true }] }), a = c.L.aim;   // who gets the blood is chosen only if the bleed succeeds: not an aim of the line (part A 3.6)
    if (a && a.where === 'uncontrolled' && p.fx){ p.fx = p.fx.map(e => e.to === 'aim' ? Object.assign({}, e, { to: a }) : e); delete c.L.aim; } return p; },
  IfBlocks: (v, c) => several([inner('BlockRider', v, c)], { if: [/ActingMinion|OtherOwnMinion|ActingCandidate/.test(c.actor) ? { blocked: true } : { blockedBy: 'self' }] }),      // 'If this action is blocked, …' of a modifier; 'If this vampire blocks, …' of a reaction
  BlockedCombatRider: (v, c) => { const p = several([inner('BlockRider', v, c)], { for: 'combat' }); if (p.fx) p.fx = p.fx.map(e => e.to ? e : Object.assign({}, e, { to: c.host })); return p; },   // a rider on the minion's own blocks: nobody uses it, so it names him
  InResultingCombat: (v, c) => several([inner('BlockRider', v, c)], { for: 'combat' }),                                                                                             // the combat this action begins
  ActorLasting: (v, c) => several([inner('Lasting', v[0], c)], { for: { EndOfTurn: 'turn', DiscardPhase: 'turn', UnlockPhase: 'unlock', Combat: 'combat', Round: 'round', Action: 'action', Never: 'game', MasterPhase: 'turn' }[typeof v[1] === 'string' ? v[1] : Object.keys(v[1])[0]] || 'turn' }),
  CallReferendum: (v, c) => { const T = [].concat(v.terms || []).map(x => inner('Term', x, c)), E = v.effect == null ? {} : inner('RefEffect', v.effect, c), out = several([E], { when: 'counted', if: [{ passed: true }] }), terms = Object.assign({}, ...T.filter(Boolean).map(x => x.terms || {})); if (Object.keys(terms).length) out.terms = terms;
    if (E && E.goes) out.goes = E.goes; if (T.some(x => !x || x.more) || (v.grants || []).length || v.non_anarch_titles_minus || v.titled_minus || v.edge_bonus || v.only_sect) out.more = true; return out; },
};
/* the words that one card alone has: words-fx-one.js, the same rows, written with the same helpers */
const TOOLS = { F, NEXT, ACTS, from, lim, inner, raw, asks, beside, is, auto, byHost, host, isActor, actor, MATE, mate, phase, BLOOD, SEAT, voters, range, pays, several, each, onStrike, words, cards };
module.exports = { Effect: Object.assign({}, require('./words-fx-one.js')(TOOLS), Effect) };
