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
const isActor = c => !auto(c) && (/^(ActingMinion|ActingCandidate|MasterForMinion)$/.test(c.actor) || byHost(c) && asks(c, 'ActorActing', 'ActingIsHost'));
const actor = c => isActor(c) ? {} : { to: 'actor' };                              // the acting minion: the user of a modifier, somebody else on a reaction or on a location
const OUT = /^(ForOwnCombatant|OwnOutOfCombat|HostOutOfCombat|HostAnyCombat|UnlockedOutOfCombat|OutOfCombatVampire|OutOfCombatMinion|Controller|Methuselah)$/;
const MATE = { kind: 'minion', side: 'mine', fight: true };
const mate = c => auto(c) ? { to: c.host } : OUT.test(c.actor) ? { to: c.L.aim ? 'aim' : MATE } : {};   // the combatant a line helps: the user, or the one he helps from outside
const phase = c => ({ mine: 'me', prey: 'prey', predator: 'predator' })[c.L.whose || 'mine'] || 'whose';   // "that Methuselah": the one whose phase it is
const BLOOD = c => c.L.aim && /^(ally|retainer)$/.test(c.L.aim.kind || '') ? 'life' : 'blood';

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
    case 'Discipline': return { kind: 'card', disc: x }; case 'Clan': return { kind: 'card', clans: [x] }; case 'NotClan': return { kind: 'card', notclans: [x] }; case 'Named': return { kind: 'card', named: x }; case 'NamedAny': return x.length > 1 ? { any: x.map(n => ({ named: n })) } : { kind: 'card', named: x[0] };
    case 'EquipmentWithout': case 'EquipmentCardWithout': return Object.assign({ kind: 'equipment' }, x.length ? { notwords: x.map(words) } : {}); case 'MeleeWeapon': return { kind: 'equipment', words: ['melee', 'weapon'] }; case 'RangedWeapon': return { kind: 'equipment', words: ['weapon'], left: 'ranged' }; case 'NonUniqueEquipment': return { kind: 'equipment', unique: false };
    case 'Location': return { kind: 'location' }; case 'MasterLocation': return { kind: 'location', words: ['master'] }; case 'AllyOrRetainer': return { any: [{ kind: 'ally' }, { kind: 'retainer' }] }; case 'NonUniqueNonMaster': return { kind: 'card', unique: false, notwords: ['master'] };
    case 'TypeRequiring': return Object.assign(TYPE(x[0]), { disc: x[1] }); case 'MinionCardRequiring': return { kind: 'card', notwords: ['master', 'event'], disc: x }; case 'MinionCard': return { kind: 'card', notwords: ['master', 'event'] };
    case 'RequiresDiscipline': return { kind: 'card', left: 'that requires a Discipline' }; case 'RequiresClan': return { kind: 'card', left: 'that requires a clan' }; case 'RequiresImbued': return { kind: 'card', left: 'that requires an imbued' };
    case 'PoolCostAtMost': return { kind: 'card', left: 'costing ' + x + ' or less pool' }; case 'CostAtMost': return { kind: 'card', left: 'costing ' + x + ' or less' }; case 'ActionCard': return { kind: 'card', left: 'an action card' }; case 'BleedActionCard': return { kind: 'card', words: ['action'], left: 'that bleeds' };
    case 'ConcealableWeapon': return { kind: 'equipment', words: ['weapon'], left: 'that Concealed Weapon can hold' }; }
  return { kind: 'card', left: words(w) };
}
/* the card a play picks from the hand: the definition's `terms` */
const handPick = c => { const t = raw(c).terms, w = typeof t === 'string' ? t : t ? Object.keys(t)[0] : '', x = t && typeof t === 'object' ? t[w] : null; return w === 'EmployFromHand' ? { of: Object.assign({}, cards(x), { kind: 'retainer' }) } : w === 'EmployFromHandIgnoring' ? { of: Object.assign({}, cards(x), { kind: 'retainer' }), more: true } : w === 'RecruitOrEmployFromHand' ? { of: { any: [{ kind: 'ally' }, { kind: 'retainer' }] } } : null; };
const LOCK_TO = ['Visions of Zapathasura', 'Blanket of Night', 'Power of All', 'Savannah Runner', 'Irregular Protocol', 'Mole, The', 'Hide the Heart', "Haqim's Law: Judgment", 'Babble'];   // "Lock this vampire to …": a price, and only an unlocked one can pay it (rulebook, "Lock X to do Y")

const Effect = {
  // ---- what the action is, its stealth, where the card goes ----
  DeclareAction: (v, c) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], k = KIND[w] ? Object.assign({}, KIND[w]) : { Power: { act: 'card', st: 1 }, RedListHunt: { act: 'rush', st: 1, dir: true }, BurnImbued: { act: 'diab', st: 0, dir: true } }[w]; if (k && c.on === 'use' && /^(Political|EquipFound)$/.test(w)) k.st = 0; return k || null; },   // an action a card in play grants has the stealth that is printed, and no other
  HuntAction: { act: 'hunt' },
  AddStealth: (v, c) => c.L.act && !c.wrapped ? { st: v, stAdd: true } : F('stealth', { n: v }, c.L.act ? {} : actor(c)),
  StealthForClan: v => F('stealth', { n: v.n, if: [{ is: { who: 'self', a: { clans: [v.clan] } } }] }),
  DirectedAtSourceController: { dir: true },                                        // Houngan, the Ghouls of Plaza Morería and Heartblood of the Clan print no Ⓓ: the action is directed when it is another's minion that performs it
  PutInPlay: { goes: { to: 'play' } },
  PutOnActor: { goes: { to: 'self' } },
  PutOnActorNow: { goes: { to: 'self' } },
  PutOnActorRemembering: { goes: { to: 'self' } },                                  // it remembers whom the action was directed at: its later line says "the same Methuselah"
  PutOnTarget: { goes: { to: 'aim' } },
  PutOnOpponentOnHit: v => Object.assign({ goes: { to: 'foe' } }, v.counters ? F('counter', { n: v.counters, to: 'card' }) : {}, v.only_one ? { there: { one: { kind: 'minion' }, of: 'card' } } : {}),
  StillYours: () => F('control', { of: 'card', to: 'me' }),
  EmployRetainer: v => ({ goes: { to: 'self' }, body: { life: v.life } }),
  Version: v => ({ body: { life: v.life, str: v.strength, bleed: v.bleed } }),      // "[ANI] As above, but this ally has 2 life and 1 strength"
  BecomesVampire: v => Object.assign({ body: { cap: v.born.capacity }, more: true }, v.idle ? F('cannot', { of: 'act', to: 'card', for: 'turn' }) : {}),
  EnterWithCounters: v => F('counter', { n: v, to: 'card' }),
  ChooseTarget: { none: true },                                                     // the line's `aim` is the one the card remembers as chosen

  // ---- prices ----
  LockSelf: pays({ lock: true }, 'lock', { to: 'card' }),
  BurnSelf: pays({ burn: true }, 'burn', { to: 'card' }),
  LockHost: (v, c) => c.on === 'use' && byHost(c) ? { price: { lockSelf: true } } : F('lock', { to: c.host }),
  LockActor: (v, c) => c.on === 'use' || is(c, ...LOCK_TO) ? { price: { lockSelf: true } } : F('lock', host(c)),
  HostBurnBlood: (v, c) => c.on === 'use' && byHost(c) ? { price: Object.assign({ blood: v }, c.L.act ? { late: true } : {}) } : F('blood', { n: -v }, { to: c.host }),
  HostBurnLife: pays(v => ({ life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
  BurnOwnLife: pays(v => ({ life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
  BurnActorBlood: pays(v => ({ blood: v }), 'blood', (v, c) => ({ n: -v, to: c.host })),   // "Burn 1 blood to …": part A 3.4
  PayBlood: v => ({ price: { blood: v, late: true } }),
  PayPool: pays(v => ({ pool: v }), 'pool', v => ({ n: -v, to: 'me' })),
  BurnConviction: pays(v => ({ conv: v }), 'counter', (v, c) => ({ n: -v, of: 'conviction', to: c.host })),
  BurnEdge: { price: { edge: true } },
  RemoveCounter: pays(v => ({ counter: v }), 'counter', v => ({ n: -v, to: 'card' })),
  SpendMasterPhaseAction: { price: { mpa: 1 } },
  SpendTransfers: v => ({ price: { transfers: v } }),
  DiscardAtRandom: pays(v => ({ discard: v, discardOf: { raw: 'at random' } }), 'discard', v => ({ n: v, of: 'at random', to: 'me' })),
  RemoveOwnAshCards: v => Object.assign(F('put', { n: v, of: 'cards', from: 'ash', to: 'game' }), { more: true }),   // a price of the line with no key of its own

  // ---- numbers for a while ----
  AddIntercept: v => F('intercept', { n: v }),
  AttemptingIntercept: (v, c) => F('intercept', { n: v }, asks(c, 'HostAttempting') ? {} : { to: c.L.aim ? 'aim' : 'blocker' }),
  YoungerIntercept: v => F('intercept', { n: v, to: { any: [{ kind: 'ally' }, { kind: 'vampire', younger: true }] } }),
  BleedMod: (v, c) => F('bleed', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}, actor(c)),
  BleedModX: (v, c) => F('bleed', { n: 'X' }, v.limited ? { limited: true } : {}, actor(c)),
  ReduceBleed: (v, c) => F('bleed', { n: -v }, actor(c)),
  AddVotes: v => F('votes', { n: v }),
  AddVotesAgainst: v => F('votes', { n: v, of: 'against' }),
  MethuselahVotes: v => F('votes', { n: v.n, to: 'me' }),
  StrengthThisRound: v => F('strength', { n: v, for: 'round' }),
  StrengthThisCombat: v => F('strength', { n: v }),
  StrengthThisAction: (v, c) => F('strength', { n: v, for: 'action' }, actor(c)),
  ReduceStealthToZero: (v, c) => F('stealth', { set: 0 }, actor(c)),
  HandSizeBonusUntilEndOfTurn: v => F('hand', { n: v, to: 'me', for: 'turn' }),

  // ---- blood, life, pool, counters ----
  AddHostBlood: (v, c) => F('blood', { n: v }, host(c)),
  BloodToTarget: v => F('blood', { n: v, to: 'aim' }),
  BloodToTargetToStart: v => Object.assign(F('blood', { n: v, to: 'aim' }), { more: true }),   // "not to exceed starting life"
  BloodToActing: (v, c) => F('blood', { n: v }, c.actor === 'Combatant' ? {} : actor(c)),
  BloodToUncontrolledTarget: v => ({ aim: { kind: 'vampire', side: 'mine', where: 'uncontrolled' }, fx: { do: 'blood', n: v, to: 'aim' } }),
  HuntingGroundBlood: v => F('blood', { n: v, to: 'aim' }),
  StealBloodFromTarget: v => F('move', { of: 'blood', n: v, from: 'aim' }),
  TargetBurnLife: (v, c) => F(BLOOD(c), { n: -v, to: 'aim' }),
  GainPool: v => F('pool', { n: v, to: 'me' }),
  PreyBurnsPool: v => F('pool', { n: -v, to: 'prey' }),
  BurnPool: (v, c) => F('pool', { n: -v, to: phase(c) }),
  TheirControllerBurnsPool: (v, c) => F('pool', { n: -v, to: raw(c).hook === 'HostToTorpor' ? (c.host === 'card' ? 'me' : 'bearerSeat') : { kind: 'seat', left: "that minion's controller" } }),
  AddCounter: v => F('counter', { n: v, to: 'card' }),
  PoolToCounter: (v, c) => F('move', { of: 'pool', n: v, from: auto(c) ? phase(c) : 'me', to: 'card' }),
  CorruptMinionOfTarget: () => F('counter', { n: 1, of: 'corruption', to: { kind: 'minion', side: 'target' } }),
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
  HostBurnBloodToUnlock: (v, c) => auto(c) ? F('unlock', host(c), { opt: true, pay: { blood: 1 } }) : { price: { blood: 1 }, fx: { do: 'unlock' } },
  UnlockRecruiterOnFirst: () => F('unlock', { if: [{ text: 'this is their first successful recruit ally action this turn' }] }),
  LockTarget: () => F('lock', { to: 'aim' }),
  LockAttempting: () => F('lock', { to: 'blocker' }),
  LockIfNoBlock: () => F('lock', { when: 'after', if: [{ text: 'they did not block this action' }] }),
  LockMinionOfTarget: () => F('lock', { to: { kind: 'minion', side: 'target' }, opt: true }),
  Wake: () => F('wake'),
  LeaveIncapacitated: () => ({ fx: [{ do: 'rescue' }, { do: 'life', set: 1 }] }),   // the rulebook's for every imbued: no card prints it
  TargetLeavesTorpor: () => F('rescue', { to: 'aim' }),

  // ---- burned, stolen, moved ----
  BurnTargetCard: () => F('burn', { to: 'aim' }),
  BurnTargetMinion: () => F('burn', { to: 'aim' }),
  BurnSource: () => F('burn', { to: 'card' }),
  EntryBurnAllyOrRetainer: { then: { when: 'enter', fx: [{ do: 'burn', to: { any: [{ kind: 'ally', side: 'mine' }, { kind: 'retainer', side: 'mine' }] } }] } },
  StealTargetVampire: (v, c) => Object.assign(F('control', { of: 'aim', to: 'me' }), c.L.act === 'card' ? { act: 'theft' } : {}),
  StealTargetAlly: (v, c) => Object.assign(F('control', { of: 'aim', to: 'me' }), c.L.act === 'card' ? { act: 'theft' } : {}),
  PredatorTakesControl: () => F('control', { of: 'card', to: 'predator' }),

  // ---- cards from the library, the hand, the ash heap ----
  SearchToHand: v => F('put', { of: cards(v.filter), from: 'library', to: 'hand' }),
  SearchEquip: v => F('put', { of: Object.assign(cards(v), { kind: 'equipment' }), from: 'library' }),
  EmployNamed: (v, c) => { const h = handPick(c); return h ? Object.assign(F('put', { of: h.of, from: 'hand' }), h.more ? { more: true } : {}) : { more: true }; },

  // ---- the action ----
  EnterCombatWithTarget: (v, c) => Object.assign(F('fight', { to: 'aim' }), c.L.act === 'card' ? { act: 'rush' } : {}),
  RedirectBleed: () => F('retarget', { to: 'aim' }),
  AttemptBlock: () => F('attempt'),
  AttemptFails: () => ({ fx: [{ do: 'cancel', of: 'attempt' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  TargetCannotBlock: () => F('cannot', { of: 'block', to: 'aim', for: 'action' }),
  VampiresCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'vampire' }, for: 'action' }),
  AlliesCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'ally' }, for: 'action' }),
  CancelPlayed: v => Object.assign(F('cancel', { of: 'card' }), v && v.refund ? { more: true } : {}),   // `refund`: "and its cost is not paid"
  ActionFails: () => F('cancel', { of: 'action' }),
  EndBlockedAction: (v, c) => ({ fx: [Object.assign({ do: 'unlock' }, actor(c)), { do: 'cancel', of: 'action' }].concat(is(c, 'Change of Target', 'Obedience') ? [Object.assign({ do: 'cannot', of: 'the same action', for: 'turn' }, actor(c))] : []) }),
  EndBlockedActionLocked: (v, c) => ({ fx: [{ do: 'cancel', of: 'action' }].concat(is(c, 'Obedience') ? [{ do: 'cannot', of: 'the same action', to: 'actor', for: 'turn' }] : []) }),
  ActionLayer: (v, c) => { const w = Object.keys(v)[0], x = v[w], I = (to, n) => F('intercept', { n, to });
    if (w === 'ReactionBloodCost') return F('cost', { n: x, of: { kind: 'card', words: ['reaction'] }, pay: { blood: x }, to: { kind: 'minion' }, for: 'action' });
    if (w === 'InterceptMod') return I({ kind: x.younger_than === 0 ? 'ally' : 'minion' }, x.n); if (w === 'InterceptModVampiresBelow') return I({ kind: 'vampire', max: x.capacity - 1 }, x.n); if (w === 'InterceptModWithout') return I({ kind: 'minion', none: x.without.map(d => d === 'FLIGHT' ? { words: ['flight'] } : { disc: d }) }, x.n);
    if (w === 'CorruptedInterceptMod') return I({ kind: 'minion', left: 'with any corruption counters' }, x); if (w === 'MonsterInterceptMod') return I({ kind: 'minion', left: 'monsters' }, x); return { more: true }; },

  // ---- the combat ----
  EndCombat: () => F('ends'),
  Maneuver: (v, c) => F('maneuver', { n: 1 }, mate(c)),
  OptionalManeuver: (v, c) => F('maneuver', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  Press: (v, c) => F('press', { n: 1 }, mate(c)),
  OptionalPress: (v, c) => F('press', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  PressThisRound: (v, c) => F('press', { n: 1, opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),   // Form of the Wolf prints "this combat"; the ruling says this round [TOM 19960521] [ANK 20180110]
  AdditionalStrikes: v => F('strikes', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}),
  AggravatedHands: () => F('strike', { kind: 'hand', aggr: true, for: 'round' }),
  CommittedStrike: (v, c) => { const p = inner('Strike', v, c); return p ? { fx: [].concat(p.fx || [], { do: 'maneuver', n: 1, opt: true, ...(asks(c, 'ManeuverToClose') ? { range: 'close' } : {}) }), ...(p.more ? { more: true } : {}) } : { more: true }; },
  CommitStrike: { none: true },
  UndodgeableStrike: onStrike({ sure: true }),
  AggravatedStrike: onStrike({ aggr: true }),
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

  // ---- the referendum ----
  Abstain: v => ({ fx: [{ do: 'abstain', to: 'aim' }].concat(v.lock ? [{ do: 'lock', to: 'aim' }] : [], v.burn ? [{ do: 'blood', n: -v.burn, to: 'aim' }] : []) }),

  // ---- marks of their engine, and labels ----
  Frenzy: { none: true },                                                           // the card's `words`, not the line's; the definitions put it on the level that has it
  SameActionAs: { none: true },                                                     // two abilities of theirs that are one printed action

  // ---- what our words do not say (report-fx.md, "Wanted") ----
  RepresentsTitle: { more: true },
  BecomesWeapon: { more: true },
  ActsWhenRecruited: { more: true },
  CancelableByDiscardingCombat: { more: true },
  NextRoundClose: { more: true },

  // ---- wrappers: what stands inside is read by its own table (words-holds.js). A word missing there is counted there, and the wrapper only says that it is not whole ----
  Layer: (v, c) => inner('Layer', v, c) || { more: true },
  Strike: (v, c) => inner('Strike', v, c) || { more: true },
  If: (v, c) => several(each(v.then, c), { if: defs().conds(v.requires, c, v.on === 'Acting' ? 'actor' : 'self') }),
  IfBleedSuccessful: (v, c) => { const p = several(each(v, c), { when: 'resolve', if: [{ success: true }] }), a = c.L.aim;   // who gets the blood is chosen only if the bleed succeeds: not an aim of the line (part A 3.6)
    if (a && a.where === 'uncontrolled' && p.fx){ p.fx = p.fx.map(e => e.to === 'aim' ? Object.assign({}, e, { to: a }) : e); delete c.L.aim; } return p; },
  IfBlocks: (v, c) => several([inner('BlockRider', v, c)], { if: [/ActingMinion|OtherOwnMinion|ActingCandidate/.test(c.actor) ? { blocked: true } : { blockedBy: 'self' }] }),      // 'If this action is blocked, …' of a modifier; 'If this vampire blocks, …' of a reaction
  InResultingCombat: (v, c) => several([inner('BlockRider', v, c)], { for: 'combat' }),                                                                                             // the combat this action begins
  ActorLasting: (v, c) => several([inner('Lasting', v[0], c)], { for: { EndOfTurn: 'turn', DiscardPhase: 'turn', UnlockPhase: 'unlock', Combat: 'combat', Round: 'round', Action: 'action', Never: 'game', MasterPhase: 'turn' }[typeof v[1] === 'string' ? v[1] : Object.keys(v[1])[0]] || 'turn' }),
  CallReferendum: (v, c) => { const T = [].concat(v.terms || []).map(x => inner('Term', x, c)), E = v.effect == null ? {} : inner('RefEffect', v.effect, c), out = several([E], { when: 'counted', if: [{ passed: true }] }), terms = Object.assign({}, ...T.filter(Boolean).map(x => x.terms || {})); if (Object.keys(terms).length) out.terms = terms;
    if (E && E.goes) out.goes = E.goes; if (T.some(x => !x || x.more) || (v.grants || []).length || v.non_anarch_titles_minus || v.titled_minus || v.edge_bonus || v.only_sect) out.more = true; return out; },
};
/* the words that one card alone has: words-fx-one.js, the same rows */
module.exports = { Effect: Object.assign({}, require('./words-fx-one.js').Effect, Effect) };
