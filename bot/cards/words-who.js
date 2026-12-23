'use strict';
/* cards/words-who.js -- zero-vtes's words for who may, at whom and on what condition, in part A's words. One word a row, read by cards/defs.js
   (its header says what a patch may hold). Three groups:
     Requirement   on the line: `by` the one who plays or uses it, `who` the exceptions of 3.2, `if` a condition of 2.3, `there` what must be in play, `none` a check of
                   their engine that no card prints (an affordability: the price says it; "the card in play is yours")
     Filter        on the target: the same names, but they speak of what is chosen, so they land in `aim`; one that speaks of the acting minion (Actor…) stays with the player
     Terms         what a play makes somebody pick or pay beside its target
   A condition no key says is `{ text: '…' }` in plain words: nobody may take it as true (part A 2.3). */
const T = t => ({ if: { text: t } }), NONE = { none: true };
const title = v => String(v).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), titles = v => [].concat(v).map(t => title(typeof t === 'string' ? t : Object.keys(t)[0]));
const titleBy = v => { const L = titles(v); return L.includes('any') ? { titled: true } : { titles: L }; };
const sects = v => [].concat(v).map(s => typeof s === 'string' ? s : Object.keys(s)[0]), is = (who, a) => ({ if: { is: { who, a } } });
const held = v => typeof v === 'string' ? title(v) : Object.values(v)[0];   // a holding: { Named: 'Aye' }, { Label: 'Archetype' } ...

const Requirement = {
  // the one who plays or uses it
  ActorVampire: { by: { kind: 'vampire' } }, ActorImbued: { by: { kind: 'imbued' } }, ActorSectIn: v => ({ by: { sects: sects(v) } }), ActorClan: v => ({ by: { clans: [v] } }), ActorNotClan: v => ({ by: { notclans: [v] } }), ActorTitleIn: v => ({ by: titleBy(v) }), ActorUntitled: { by: { titled: false } },
  ActorCapacityAtLeast: v => ({ by: { min: v } }), ActorBlackHand: { by: { words: ['Black Hand'] } }, ActorNotBlackHand: { by: { notwords: ['Black Hand'] } }, ActorSeraph: { by: { words: ['Seraph'] } }, ActorInfernal: { by: { words: ['infernal'] } }, ActorNotSterile: { by: { notwords: ['sterile'] } }, ActorSlave: { by: { words: ['slave'] } },
  ActorReady: { by: { ready: true } }, ActorUnlocked: { who: { open: true } }, MayBeLocked: { who: { locked: 'too' } }, LockedActor: { who: { locked: 'only' } }, ActorHasBlocked: { who: { blocker: 'only' } }, ActorInTorpor: { who: { torpor: 'only' } }, ActorHoldsAtLeast: v => ({ by: { has: [{ named: held(v[0]), n: v[1] }] } }),
  HostLocked: { who: { locked: 'only' } }, HostIncapacitated: { who: { torpor: 'only' } }, HostInTorpor: { who: { torpor: 'only' } }, HostVampire: { by: { kind: 'vampire' } }, HostClan: v => ({ by: { clans: [v] } }),
  // what a card in play lets another minion do with it
  ActorIsHost: { who: { is: 'bearer' } }, OthersControlThisCard: { by: { side: 'others' } }, YouControlThisCard: { by: { side: 'mine' } }, NotHost: { by: { other: true } },
  // the action
  IsBleed: { if: { act: 'bleed' } }, IsPolitical: { if: { act: 'political' } }, IsHunt: { if: { act: 'hunt' } }, IsEquipAction: { if: { act: 'equip' } }, DirectedAtYou: { if: { atMe: true } }, ActionDirected: { if: { dir: true } }, ActionUndirected: { if: { dir: false } }, ActionSuccessful: { if: { success: true } }, BleedSuccessful: { if: { success: true } },
  StealthNeeded: { when: 'attempt' }, InterceptNeeded: { when: 'attempt' }, BlocksDeclined: { when: 'declined' }, PollingStep: { if: { act: 'political' } }, AnyPollingStep: NONE, ReferendumPassed: { if: { passed: true } },
  YourAttemptNeedsIntercept: { when: 'attempt', aim: { kind: 'minion', side: 'mine' } }, OthersAttemptNeedsIntercept: { when: 'attempt', aim: { kind: 'minion', side: 'others' } }, OwnActing: is('actor', { side: 'mine' }),
  ActingVampire: is('actor', { kind: 'vampire' }), ActingSectIn: v => is('actor', { sects: sects(v) }), ActingClan: v => is('actor', { clans: [v] }), OtherActingClan: v => is('actor', { clans: [v], other: true }),
  // the combat
  FirstRound: { if: { round: 1 } }, NotFirstRound: { if: { round: 'later' } }, RangeClose: { if: { range: 'close' } }, RangeLong: { if: { range: 'long' } }, OpponentVampire: is('foe', { kind: 'vampire' }), OpponentAlly: is('foe', { kind: 'ally' }), NotInCombat: { if: { inCombat: false } },
  // the Methuselah and the table
  HasEdge: { if: { edge: 'me' } }, GehennaInPlay: v => ({ there: { gehenna: v, of: 'others' } }), NotPlayedThisGame: { there: { once: 'game' } }, OnePerMethuselah: { there: { one: 'seat', of: 'card' } }, ActorWithout: v => ({ there: { one: { kind: 'minion' }, of: held(v) } }), CountersAtLeast: v => ({ if: { counters: { min: v } } }),
  // checks of the engine: what the price, the window or the card itself says already
  CardUnlocked: NONE, ActorActing: NONE, HostReady: NONE, HostUnlocked: NONE, HostBloodAtLeast: NONE, HostConvictionAtLeast: NONE, ActorBloodAtLeast: NONE, PoolAtLeast: NONE, LibraryAtLeast: NONE, CryptNotEmpty: NONE, DamagePending: NONE, MasterPhaseActionLeft: NONE, DiscardPhaseActionLeft: NONE, ActorMayUseEquipment: NONE, NotOwnTurn: NONE, CanAttemptBlock: NONE, NoBlockAttempt: NONE,
  AnyOf: (v, c) => T('one of several'),
};
const Filter = {
  TargetVampire: { aim: { kind: 'vampire' } }, TargetAlly: { aim: { kind: 'ally' } }, TargetImbued: { aim: { kind: 'imbued' } }, ActorReady: { aim: { ready: true } }, NotControlled: { aim: { side: 'others' } }, Controlled: { aim: { side: 'mine' } }, ControlledByPrey: { aim: { side: 'prey' } }, ControlledByPredatorOrPrey: { aim: { side: 'beside' } },
  TargetClan: v => ({ aim: { clans: [v] } }), TargetNotOfClan: v => ({ aim: { notclans: [v] } }), TargetClanNotIn: v => ({ aim: { notclans: [].concat(v) } }), TargetSect: v => ({ aim: { sects: sects(v) } }), TargetSectNot: v => ({ aim: { notsects: sects(v) } }), TargetAnarch: { aim: { sects: ['Anarch'] } }, TargetTitleIn: v => ({ aim: titleBy(v) }), TargetUntitled: { aim: { titled: false } },
  TargetCapacityAtLeast: v => ({ aim: { min: v } }), TargetCapacityAtMost: v => ({ aim: { max: v } }), Younger: { aim: { younger: true, kind: 'vampire' } }, TargetOlder: { aim: { older: true, kind: 'vampire' } }, TargetLocked: { aim: { locked: true } }, TargetUnlocked: { aim: { locked: false } }, TargetInTorpor: { aim: { torpor: true } }, BloodAtLeast: v => ({ aim: { minBlood: v } }), BloodAtMost: v => ({ aim: { maxBlood: v } }),
  OtherThanActor: { aim: { other: true } }, NotHost: { aim: { other: true } }, TargetBlackHand: { aim: { words: ['Black Hand'] } }, TargetInfernal: { aim: { words: ['infernal'] } }, TargetNotInfernal: { aim: { notwords: ['infernal'] } }, TargetRedList: { aim: { words: ['Red List'] } }, TargetUniqueMinion: { aim: { unique: true } },
  NotHuntingGroundFed: { lim: { n: 1, per: 'turn', by: 'minion', of: 'word' } }, TargetWithout: v => ({ there: { one: { kind: 'minion' }, of: held(v) } }), TargetIsHost: (v, c) => ({ aim: { bearer: true } }),
  NotSelf: { aim: { side: 'others' } }, TargetPrey: { aim: { side: 'prey' } }, NotPrey: { aim: { notside: 'prey' } }, NotActingController: NONE,
  TargetCard: v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w]; if (w === 'Type') return { aim: { kind: { Equipment: 'equipment', Retainer: 'retainer', Ally: 'ally' }[x] || 'card', ...(!/Equipment|Retainer|Ally/.test(x) ? { words: [x.toLowerCase()] } : {}) } }; if (w === 'Location') return { aim: { kind: 'location' } }; if (/Weapon/.test(w)) return { aim: { kind: 'equipment', words: w === 'MeleeWeapon' ? ['melee', 'weapon'] : ['weapon'] } }; return null; },
  ActorSectIn: v => ({ aim: { sects: sects(v) } }), ActorBlackHand: { aim: { words: ['Black Hand'] } }, ActorClan: v => ({ aim: { clans: [v] } }),
  AnyOf: (v, c) => null,
};
const Terms = {
  XBlood: { price: { x: 'blood' } }, XPool: { price: { x: 'pool' } }, XCounters: { price: { counter: 'X' } }, Discard: v => ({ price: { discard: 1 }, more: true }), CopiesControlled: { price: { xIs: 'the number of copies of this card you control' } },
};
module.exports = { Requirement, Filter, Terms };
