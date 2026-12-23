'use strict';
/* cards/words-fx.js -- zero-vtes's effects in part A's forty words (planning/SPEC-A-cards.md 2.5 and 2.6). One word a row, read by cards/defs.js (its
   header says what a patch may hold: `fx`, or `price` for what the player pays for the line, or `holds` / `then` / `use` for a line of its own that the word brings).
   `to` is left out when the one who plays or uses the line gets it. In a rider (`c.on === 'then'`) nobody uses the line: there `to` is always written, `c.host` is the
   minion the card is (`card`) or lies on (`bearer`). An effect our words say only in part carries `more: true` beside what they say; one they do not say at all is `{ more: true }`. */
const { KIND } = require('./defs.js');
const kind = v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], k = KIND[w]; return k ? Object.assign({}, k) : null; };
const host = c => c.on === 'then' ? { to: c.host } : {};                        // "the host" is the user of a `use` line, and has to be named in a rider
const F = (word, o) => ({ fx: Object.assign({ do: word }, o) });
const lim = v => typeof v === 'object' ? v : { n: v };
const inner = (group, v, c) => require('./defs.js').row('holds', group, v, c);
/* the effects of some patches with what the wrapper adds to each of them (a moment, a condition, how long) */
const several = (patches, add) => { const fx = [], out = {}; for (const p of patches){ if (!p || p.more) out.more = true; if (p && p.fx) for (const e of [].concat(p.fx)) fx.push(Object.assign({}, add, e, add.if || e.if ? { if: (add.if || []).concat(e.if || []) } : {})); for (const k of ['holds', 'then', 'use']) if (p && p[k]) out[k] = (out[k] || []).concat(p[k]); } if (fx.length) out.fx = fx; return out; };

const Effect = {
  // what the action is, its stealth, where the card goes
  DeclareAction: v => kind(v), AddStealth: (v, c) => c.L.act ? { st: v, stAdd: true } : F('stealth', Object.assign({ n: v }, (c.L.who || {}).other === 'only' ? { to: 'actor' } : {})), PutInPlay: { goes: { to: 'play' } }, PutOnActor: { goes: { to: 'self' } }, PutOnTarget: { goes: { to: 'aim' } }, StillYours: { more: true }, EnterWithCounters: v => F('counter', { n: v, to: 'card' }), CommitStrike: { none: true },
  // prices
  LockSelf: { price: { lock: true } }, BurnSelf: { price: { burn: true } }, LockHost: (v, c) => c.on === 'use' ? { price: { lockSelf: true } } : F('lock', host(c)), HostBurnBlood: (v, c) => c.on === 'use' ? { price: { blood: v } } : F('blood', { n: -v, ...host(c) }), PayBlood: v => ({ price: { blood: v, late: true } }), PayPool: v => ({ price: { pool: v, late: true } }), BurnConviction: v => ({ price: { conv: v } }), BurnEdge: { price: { edge: true } },
  RemoveCounter: v => ({ price: { counter: v } }), SpendMasterPhaseAction: { price: { mpa: 1 } }, LockActor: (v, c) => c.on === 'use' ? { price: { lockSelf: true } } : F('lock', { to: 'self' }),
  // numbers for a while
  AddIntercept: v => F('intercept', { n: v }), AttemptingIntercept: v => F('intercept', { n: v, to: 'aim' }), BleedMod: v => F('bleed', Object.assign({ n: lim(v).n }, lim(v).limited ? { limited: true } : {})), ReduceBleed: v => F('bleed', { n: -v, to: 'actor' }), AddVotes: v => F('votes', { n: v }), MethuselahVotes: v => F('votes', { n: v.n, to: 'me' }), StrengthThisCombat: v => F('strength', { n: v }),
  // blood, pool, life, counters
  AddHostBlood: (v, c) => F('blood', { n: v, ...host(c) }), BloodToTarget: v => F('blood', { n: v, to: 'aim' }), HuntingGroundBlood: v => F('blood', { n: v, to: 'aim' }), BloodToUncontrolledTarget: v => ({ aim: { kind: 'vampire', side: 'mine', where: 'uncontrolled' }, fx: { do: 'blood', n: v, to: 'aim' } }), BurnActorBlood: v => F('blood', { n: -v }), GainPool: v => F('pool', { n: v, to: 'me' }), PreyBurnsPool: v => F('pool', { n: -v, to: 'prey' }), AddCounter: v => F('counter', { n: v, to: 'card' }), BurnSelfWithoutCounters: () => ({ then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }] } }), BurnSelfAtCounters: v => ({ then: { when: 'any', if: [{ counters: { min: v } }], fx: [{ do: 'burn', to: 'card' }] } }), HandSizeBonusUntilEndOfTurn: v => F('hand', { n: v, to: 'me', for: 'turn' }),
  // locked, unlocked, burned, moved
  UnlockActor: () => F('unlock'), UnlockHost: (v, c) => F('unlock', host(c)), UnlockTarget: () => F('unlock', { to: 'aim' }), LockTarget: () => F('lock', { to: 'aim' }), BurnTargetCard: () => F('burn', { to: 'aim' }), BurnTargetMinion: () => F('burn', { to: 'aim' }), BurnSource: () => F('burn', { to: 'card' }), LeaveIncapacitated: { more: true }, AttemptBlock: () => F('attempt'),
  // the action and the combat
  EnterCombatWithTarget: (v, c) => Object.assign(F('fight', { to: 'aim' }), c.L.act === 'card' ? { act: 'rush' } : {}), CancelPlayed: () => F('cancel', { of: 'card' }), ActionFails: () => F('cancel', { of: 'action' }), RedirectBleed: () => F('retarget', { to: 'aim' }), Maneuver: () => F('maneuver', { n: 1 }), Press: () => F('press', { n: 1 }), Prevent: v => F('prevent', { n: v }), AdditionalStrikes: v => F('strikes', Object.assign({ n: lim(v).n }, lim(v).limited ? { limited: true } : {})),
  EmployRetainer: v => ({ goes: { to: 'self' }, body: { life: v.life } }), RepresentsTitle: v => ({ more: true }),
  // wrappers: what stands inside is read by its own table (words-holds.js). A word missing there is counted there, and the wrapper only says that it is not whole
  Layer: (v, c) => inner('Layer', v, c) || { more: true }, Strike: (v, c) => inner('Strike', v, c) || { more: true },
  If: (v, c) => { const D = require('./defs.js'), q = D.conds(v.requires, c, v.on === 'Acting' ? 'actor' : 'self'), p = D.row('fx', 'Effect', v.then, c); if (!p || !p.fx) return { more: true }; return Object.assign({ fx: [].concat(p.fx).map(e => Object.assign({}, e, q.length || e.if ? { if: (e.if || []).concat(q) } : {})) }, p.more ? { more: true } : {}); },
  IfBleedSuccessful: (v, c) => several([].concat(v).map(e => require('./defs.js').row('fx', 'Effect', e, c)), { when: 'resolve', if: [{ success: true }] }),
  IfBlocks: (v, c) => several([inner('BlockRider', v, c)], { if: [/ActingMinion|OtherOwnMinion|ActingCandidate/.test(c.actor) ? { blocked: true } : { blockedBy: 'self' }] }),      // 'If this action is blocked, …' of a modifier; 'If this vampire blocks, …' of a reaction
  InResultingCombat: (v, c) => several([inner('BlockRider', v, c)], { for: 'combat' }),                                                                                             // the combat this action begins
  ActorLasting: (v, c) => several([inner('Lasting', v[0], c)], { for: { EndOfTurn: 'turn', DiscardPhase: 'turn', UnlockPhase: 'unlock', Combat: 'combat', Round: 'round', Action: 'action', Never: 'game', MasterPhase: 'turn' }[typeof v[1] === 'string' ? v[1] : Object.keys(v[1])[0]] || 'turn' }),
  CallReferendum: (v, c) => { const T = [].concat(v.terms || []).map(x => inner('Term', x, c)), E = v.effect == null ? {} : inner('RefEffect', v.effect, c), out = several([E], { when: 'counted', if: [{ passed: true }] }), terms = Object.assign({}, ...T.filter(Boolean).map(x => x.terms || {})); if (Object.keys(terms).length) out.terms = terms;
    if (E && E.goes) out.goes = E.goes; if (T.some(x => !x || x.more) || (v.grants || []).length || v.non_anarch_titles_minus || v.titled_minus || v.edge_bonus || v.only_sect) out.more = true; return out; },
};
/* the words that one card alone has: words-fx-one.js, the same rows */
module.exports = { Effect: Object.assign({}, require('./words-fx-one.js').Effect, Effect) };
