'use strict';
/* cards/words-who.js -- zero-vtes's words for who may, at whom and on what condition, in part A's words. One word a row, read by cards/defs.js
   (its header says what a patch may hold). Three groups:
     Requirement   on the line: `by` the one who plays or uses it, `who` the exceptions of 3.2, `if` a condition of 2.3, `there` what must be in play, `none` a check of
                   their engine that no card prints (an affordability: the price says it; "the card in play is yours"; the thing the text names exists)
     Filter        on the target: the same names, but they speak of what is chosen, so they land in `aim`; one that speaks of the acting minion (Actor...) stays with the player
     Terms         what a play makes somebody pick or pay beside its target
   A condition no key says is `{ text: '...' }` in the card's own words: nobody may take it as true (part A 2.3). A filter no key says is `left`: it never says no (3.5).

   How the words are read here
   - An "Actor" is the one who plays or uses the line. Inside a condition it is whom `conds` of defs.js names. A vampire's printed number that is for somebody else speaks of that
     one: `each` of them (defs.js makes it a filter in the effect's `to`), or the opposing minion.
   - The acting minion, and the one that attempts to block, are the line's `aim` when a card in play gives them something while they act ("lock to give a Gangrel you control +1 stealth"), else a
     condition on `actor` and `blocker` ("after a primogen you control performs a successful action, you can lock this location to unlock that primogen").
   - What a requirement says of an effect ("only usable to get to close range", "non-aggravated") is left in `_fx`, and defs.js lays it on the effect.
   - `played: '...'` says what the card that is being played is: a type, a label, a Discipline, a name.
   - A list in `clans`, `sects`, `titles`, `breeds`, `disc` means one of them, and one Discipline is a string; `words` means all of them. */
const D = () => require('./defs.js');                                                                 // asked for late: defs.js reads this file
const head = v => typeof v === 'string' ? v : Object.keys(v)[0], load = v => typeof v === 'string' ? undefined : v[Object.keys(v)[0]], isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const T = t => ({ if: { text: t } }), NONE = { none: true }, MORE = { more: true }, IF = (...q) => ({ if: q }), is = (who, a) => ({ if: { is: { who, a } } });
const title = v => String(v).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), titles = v => [].concat(v).map(t => title(head(t)));
const titleBy = v => { const L = titles(v); return L.includes('any') ? { titled: true } : { titles: L }; }, noTitle = v => titles(v).includes('any') ? { titled: false } : { nottitles: titles(v) };
const sects = v => [].concat(v).map(head), low = v => [].concat(v).map(title), art = w => (/^[aeiou]/i.test(w) ? 'an ' : 'a ') + w, orList = L => L.length < 2 ? L[0] || '' : L.slice(0, -1).join(', ') + ' or ' + L[L.length - 1];
const held = v => typeof v === 'string' ? title(v) : head(v) === 'Label' ? title(load(v)) : load(v);   // a holding: { Named: 'Aye' }, { Label: 'Archetype' } ...
const DISC = { abo: 'Abombwe', ani: 'Animalism', aus: 'Auspex', cel: 'Celerity', chi: 'Chimerstry', dai: 'Daimoinon', dem: 'Dementation', dom: 'Dominate', for: 'Fortitude', mal: 'Maleficia', mel: 'Melpominee', myt: 'Mytherceria', nec: 'Necromancy', obe: 'Obeah', obf: 'Obfuscate', obl: 'Oblivion', obt: 'Obtenebration',
  pot: 'Potence', pre: 'Presence', pro: 'Protean', qui: 'Quietus', san: 'Sanguinus', ser: 'Serpentis', spi: 'Spiritus', str: 'Striga', tem: 'Temporis', tha: 'Blood Sorcery', thn: 'Thanatosis', val: 'Valeren', vic: 'Vicissitude', vis: 'Visceratika' };
const dis = d => { const n = DISC[String(d).toLowerCase()]; return n ? (d === d.toUpperCase() ? 'superior ' : '') + n + ' [' + d + ']' : d === 'flight' ? 'flight [FLIGHT]' : d; };                 // as a card prints it: 'Auspex [aus]'
const ACTS = ['bleed', 'hunt', 'equip', 'employ', 'recruit', 'political', 'rescue', 'diab', 'anarch', 'rush', 'theft', 'card'], butAct = a => IF({ act: ACTS.filter(x => x !== a) });          // 'not usable during a bleed action'
const ALLY_OR_YOUNGER = { any: [{ kind: 'ally' }, { kind: 'vampire', younger: true }] }, allyOrCap = n => ({ any: [{ kind: 'ally' }, { kind: 'vampire', max: n }] });

/* ---- where a word stands ---- */
const mode = c => c.L.on === 'cond' ? null : c.on === 'play' ? (c.def.modes || [])[c.L._i] : c.on === 'use' ? (c.def.abilities || [])[c.L._a] : null;                                        // the line's own definition; none inside a condition
const own = c => (mode(c) || {}).effects || [], effects = c => own(c).map(head), takes = e => /^(RemoveCounter|CounterTo|CountersTo|CountersX|PayActionWithCounters)/.test(e), cond = c => c.L.on === 'cond', of = (v, f) => typeof f === 'function' ? f(v) : f;
/* what the action is directed at: a name (`card`, `bearer`, `chosen`) or filters */
const at = f => (v, c) => IF({ at: typeof f === 'function' ? f(v, c) : f });
/* the one a condition or a requirement on "the actor" speaks of */
const forWhom = c => c.on === 'holds' && cond(c) && typeof c.toWhom === 'string' ? c.toWhom : 'Itself';
const by = f => (v, c) => { const w = forWhom(c), F = of(v, f); return w !== 'Itself' ? is(w === 'Opponent' ? rival(c) : 'each', F) : !cond(c) && c.actor === 'ForOwnCombatant' ? { aim: F } : { by: F }; };      // 'give a Brujah you control 1 maneuver': the one who fights, whom the line is for
const ofHost = f => (v, c) => !cond(c) && c.actor === 'Controller' ? is(c.host, of(v, f)) : by(f)(v, c);      // 'lock as an action directed at this Lasombra is announced': you use it, the Lasombra is the bearer
/* a filter no key says, on the one who plays or uses it; as a condition it is a text */
const byLeft = (t, f) => (v, c) => { const w = of(v, t); return cond(c) ? T(w) : { by: Object.assign({}, f, { left: w }) }; };
/* the minion a word speaks of, by name: the one who plays or uses the line; the card's own where a Methuselah uses it or a thing happens by itself */
const me = c => c.on === 'play' || c.on === 'use' && /Minion|Candidate|Vampire|^Combatant|^Opposing/.test(c.actor) ? 'self' : c.host;
const silent = c => effects(c).some(e => /^(AddStealth|BleedMod)$/.test(e)) && !((mode(c) || {}).windows || []).includes('ActionAsAnnounced');      // stealth and bleed are the acting minion's by themselves; 'after performing a successful action', 'as she announces an action' are not
/* the opposing minion of a printed number: in combat the foe, for intercept and blocking the acting minion, for stealth and being blocked the one that blocks, in a referendum each voter, in a rescue the one who is rescued */
const ROLE = { actor: /^(Intercept|CannotBlock|NoBlockOrRush|NoLockForBlocking|DirectedAtAnnounceBlood)$/, blocker: /^(Stealth|InterceptAgainst|CannotBeBlockedBy|BlockerDoesNotLock|FailedBlockerBurns|AttemptingBurnsForIntercept)$/, each: /^(VoteAgainstToll|NoVotesAgainst|CastsNoVotesInCallersReferendum|VotesCastWithIt)$/, aim: /^RescueDiscount$/ };
function rival(c){ if (c.on !== 'holds') return 'foe'; const s = c.stat ? head(c.stat) : ''; if (s === 'BlockToll') return forWhom(c) === 'Opponent' ? 'blocker' : 'actor'; for (const k of Object.keys(ROLE)) if (ROLE[k].test(s)) return k; return 'foe'; }
const foe = f => (v, c) => is(rival(c), of(v, f));
/* older and younger are said of the opposing minion; where the number is the opposing one's, the card itself is the older, so the other is the younger */
const foeAge = (k, other) => (v, c) => is(rival(c), { kind: 'vampire', [forWhom(c) === 'Opponent' ? other : k]: true });
/* the acting minion, the one that attempts to block, and the one that blocks */
const GIVES = { AddStealth: 'stealth', ReduceStealth: 'stealth', ReduceStealthToZero: 'stealth', BleedMod: 'bleed', UnlockActing: 'unlock', UnlockActingIfSuccessful: 'unlock', BloodToActing: 'blood', HuntBonusThisAction: '', ActingBurnsXForStealthThisTurn: 'stealth' };
function gives(c){ const m = mode(c); if (!m || c.on !== 'use' || m.target || (m.windows || []).some(w => /^(ActionAfterResolution|ActionAsAnnounced|ReactionAsAnnounced)$/.test(w)) || /^(ActingMinion|ActingCandidate|ActingOrReactingMinion)$/.test(c.actor) || (m.requires || []).some(r => /^(ActingIsHost|ActorActing)$/.test(head(r)))) return null; const W = effects(c).filter(e => GIVES[e] !== undefined); return W.length ? W.map(e => GIVES[e]).filter(Boolean) : null; }
const toAim = (c, W) => ({ _fx: Object.assign({}, c.L._fx, ...W.map(w => ({ [w]: Object.assign({}, (c.L._fx || {})[w], { to: 'aim' }) }))) });
const acting = f => (v, c) => { const F = of(v, f), W = gives(c); return W ? Object.assign({ aim: Object.assign({ kind: 'minion' }, F) }, W.length ? toAim(c, W) : {}) : is('actor', F); };
const attempting = f => (v, c) => { const F = Object.assign({}, (c.L.aim || {}).kind ? { kind: c.L.aim.kind } : {}, of(v, f)); return !effects(c).some(e => /^AttemptingIntercept/.test(e)) || c.crypt && (mode(c).effects || []).some(e => e.AttemptingIntercept < 0) ? is('blocker', F) : mode(c).target ? Object.assign(is('blocker', F), { _fx: Object.assign({}, c.L._fx, { intercept: { to: 'blocker' } }) }) : { aim: Object.assign({ kind: 'minion' }, F) }; };      // 'lock a ready Caitiff you control to give another vampire +1 intercept': the aim is the Caitiff
const blocker = f => v => is('blocker', of(v, f));
/* what a requirement says of an effect of the line */
const onFx = (word, o) => (v, c) => ({ _fx: Object.assign({}, c.L._fx, { [word]: Object.assign({}, (c.L._fx || {})[word], o) }) });
/* how many of something somebody controls: 'while you control a ready prince' */
const count = (f, q) => ({ if: { count: Object.assign({ of: f }, q) } }), some = f => v => count(of(v, f), { min: 1 }), none = f => v => count(of(v, f), { max: 0 });
/* 'Requires a ready Anarch.' on a master is asked of one of my minions, as on an action card; elsewhere it is something that has to be in play */
const requires = f => (v, c) => { const F = Object.assign({ ready: true }, of(v, f)); return cond(c) || c.on === 'use' ? count(Object.assign({ side: 'mine' }, F), { min: 1 }) : c.actor === 'Methuselah' ? { by: F } : { there: { n: 1, want: F } }; };
/* the level the card in play came in at */
const levelAt = (c, n) => { const i = c.def.lines && c.def.lines.length ? c.def.lines[n] : n, m = (c.card.modes || [])[i], L = ((m && m.tags) || []).filter(t => /^[a-z]{3}$|^[A-Z]{3}$/.test(t)); return L.length ? { at: L } : { more: true }; };

/* ---- which cards ---- the rows of words-holds.js (CardFilter), so that a filter of cards has one form in the three tables; a weapon, a gun, a vehicle is equipment */
const cardF = v => { const p = D().row('holds', 'CardFilter', v, { miss: [], L: {} }), F = p && p.aim ? Object.assign({}, p.aim) : null; if (F && F.kind === 'card' && F.words && F.words.some(w => /^(weapon|melee|gun|vehicle|electronic)$/.test(w))) F.kind = 'equipment'; return F; };
const KIND_OF = { Equipment: 'equipment', Retainer: 'retainer', Ally: 'ally' }, BREED = /^(Mortal|Ghoul|Mage|Werewolf|Wraith|Zombie|Animal|Changeling|Demon|Mummy)$/;
/* the same in words, for `played` and for a condition: 'a reaction card', 'a card requiring Auspex [aus]', 'an ally or retainer' */
function cardWords(v){
  const w = head(v), x = load(v), W = { Any: 'a card', AllyOrRetainer: 'an ally or retainer', Location: 'a location', MasterLocation: 'a master location', MeleeWeapon: 'a melee weapon', MinionCard: 'a minion card', ActionCard: 'an action card', NonUniqueEquipment: 'a non-unique equipment' }; if (W[w]) return W[w];
  if (w === 'Type') return KIND_OF[x] ? art(KIND_OF[x]) : art(title(x)) + ' card'; if (w === 'HasLabel') return x === 'RequiresAnarch' ? 'a card requiring an Anarch' : x === 'Gehenna' ? 'a Gehenna card' : BREED.test(x) ? art(title(x)) + ' (ally or retainer)' : art(title(x)) + ' card';
  if (w === 'Labeled') return art(title(x[1])) + ' ' + title(x[0]); if (w === 'Discipline') return 'a card requiring ' + dis(x); if (w === 'Clan') return 'a card requiring ' + art(x); if (w === 'Named') return 'a card named ' + x; if (w === 'EquipmentCardWithout' || w === 'EquipmentWithout') return x.length ? 'a ' + x.map(l => 'non-' + title(l)).join(', ') + ' equipment' : 'an equipment'; return null;
}
const played = f => (v, c) => { const w = typeof f === 'function' ? f(v, c) : f; return w ? IF({ played: w }) : null; };
/* 'A minion can have only one Kevlar Vest.' A card that asks for one without something else besides ('a Laibon with no Orun and no Mundane') prints it of the one it is put on */
function onlyOne(v, c, kind, all){
  const w = held(v), own = w === c.card.name || head(v) === 'Label', others = all.map(r => load(r)).filter(x => x !== undefined && head(x) === 'Named' && held(x) !== c.card.name);
  if (/^Taking the Skin/.test(c.card.name)) return own ? { there: { one: { kind }, of: 'skin' } } : NONE;                             // 'A minion can have only one skin.'
  if (all.some(r => head(r) === 'ActorFollowsNoPath')) return NONE;                                                                 // 'A vampire can follow only one path.' says it
  if (own && !others.length) return { there: { one: { kind }, of: w } }; return kind === 'minion' && c.L.aim ? { aim: { has: [{ named: w, n: 0 }] } } : { by: { has: [{ named: w, n: 0 }] } };
}

/* "If Art is ready, you can ...": an ability stays usable in torpor unless the text says ready [advanced:1.5.2], so what is printed is a condition. Their engine asks for a ready or an unlocked minion on
   these cards as well, where nothing is printed of it ("The Guardian can lock ..."), and for a slave that takes its master's place, which is the rulebook's */
const READY_UNSAID = ["Saulot's Guiding Wisdom", 'Enkil Cog', 'Fiorella, Empty One', 'Neighborhood Watch Commander', 'Gianna di Canneto', 'Giulia Giovanni Abruzzina', 'Ron Zertnert, S.A.D. Agent', 'Brigitte Gebauer', 'Marie-Pierre', 'Tyler', 'Emerald Legionnaire', 'Guardian, The'];
const UNLOCKED_SAID = ['Roy', 'Aksinya Daclau', 'Cybele', 'Bartholomew', 'Barth', 'Ankou, The', 'Keller Thiel', 'Shemti'], LOCKED_SAID = ['Cry Wolf', 'Textbook Damnation, The', 'Helena', 'Annabelle Triabell'];
/* the one a card remembers uses the line: the one chosen for it, the one who played it */
const OUT_SAID = /^(Donate|Alejandro Aguirre|Mariel, Lady Thunder)$/;                                     // 'not involved in the combat', 'in any combat that does not involve him'
const playerChosen = c => (c.def.modes || []).some(m => (m.effects || []).includes('ChooseActor'));      // 'the acting vampire can enter combat with the attached vampire': the one the card remembers is the one who played it
const named = (w, t) => (v, c) => c.on === 'use' && !cond(c) ? { who: { is: w } } : cond(c) ? is(w, { acting: true }) : byLeft(t)(v, c);
const slave = c => ((mode(c) || {}).requires || []).includes('ActingOfHostsMasterClan'), hostIs = a => (v, c) => is(c.host, a);
const Requirement = {
  // the one who plays or uses it: what he is
  ActorVampire: by({ kind: 'vampire' }),
  ActorImbued: by({ kind: 'imbued' }),
  ActorSectIn: (v, c) => v.length ? by({ sects: sects(v) })(v, c) : MORE,                               // an empty list: a mode nobody plays, in which their engine keeps what a strike left behind (Elixir of Distillation)
  ActorClan: by(v => ({ clans: [v] })),
  ActorNotClan: by(v => ({ notclans: [v] })),
  ActorTitleIn: by(titleBy),
  ActorTitleNotIn: by(noTitle),
  ActorUntitled: by({ titled: false }),
  ActorClaimsTitleIn: by(titleBy),                                                                     // 'While Karen is a prince'
  ActorCapacityAtLeast: by(v => ({ min: v })),
  ActorCapacityAtMost: by(v => ({ max: v })),
  ActorBloodAtMost: by(v => ({ maxBlood: v })),
  ActorBlackHand: by({ words: ['Black Hand'] }),
  ActorNotBlackHand: by({ notwords: ['Black Hand'] }),
  ActorSeraph: by({ words: ['Seraph'] }),
  ActorInfernal: (v, c) => ({ by: { kind: /^(Rise of the Fallen|Kaymakli Fragment)$/.test(c.card.name) ? 'minion' : 'vampire', words: ['infernal'] } }),
  ActorNotSterile: by({ notwords: ['sterile'] }),
  ActorSlave: by({ words: ['slave'] }),
  ActorNotSlave: by({ notwords: ['slave'] }),
  ActorRedList: by({ words: ['Red List'] }),
  ActorNotRedList: by({ notwords: ['Red List'] }),
  ActorMonster: byLeft('that is a monster', { kind: 'minion' }),                                          // the rulebook's word, printed on no monster
  ActorCryptVampire: by({ unique: true }),                                                             // 'by a unique slave Gargoyle'
  ActorAllyOf: by(v => ({ kind: 'ally', breeds: low(v) })),
  ActorSubtype: by(v => ({ kind: 'ally', breeds: [title(v)] })),
  ActorAllyCard: by(v => Object.assign({}, cardF(v), { kind: 'ally' })),
  ActorHasDiscipline: by(v => v === 'flight' ? { words: ['flight'] } : { disc: v }),
  ActorHolds: by(v => ({ has: [{ named: held(v), n: 1 }] })),
  ActorHoldsAtLeast: by(v => ({ has: [{ named: held(v[0]), n: v[1] }] })),
  ActorHoldsUnlocked: (v, c) => ((mode(c) || {}).requires || []).some(r => head(r) === 'ActorHoldsAtLeast' && held(load(r)[0]) === held(v[0])) ? NONE : by({ has: [{ named: held(v[0]), n: v[1] }] })(v, c),      // 'lock three Aye on this Laibon': what is locked has to be there
  ActorConvictionAtLeast: by(v => ({ has: [{ named: 'conviction', n: v }] })),                         // 'an imbued with 5 conviction': they lie on him
  ActorUnmergedAdvanced: by({ kind: 'vampire', words: ['advanced'], left: 'unmerged' }),
  ActorUnmergedBase: by({ kind: 'vampire', notwords: ['advanced'], left: 'unmerged' }),
  ActorCanDiablerize: (v, c) => /^(Amaranth|Cloak of Blood)$/.test(c.card.name) ? { by: { kind: 'vampire', left: 'who can commit diablerie' } } : NONE,      // these two print it
  ActorMustHunt: byLeft('who must hunt'),
  ActorOlderThanHost: by({ kind: 'vampire', older: true }),
  ActorYoungerThanSource: by({ kind: 'vampire', younger: true }),
  ActorOlderThanChosen: byLeft('older than that anarch'),
  ActorOlderThanHostControllersReadyClan: byLeft(v => 'older than the oldest ready ' + v + ' you control'),
  ActorIsBysMaster: byLeft('to whom this Gargoyle is enslaved', { kind: 'vampire' }),
  ActorSlaveOfHostClan: byLeft('enslaved to this vampire', { words: ['slave'] }),
  ActorSeduced: byLeft('with a seduction counter'),
  ActorGraftedAlly: by({ kind: 'ally', left: 'with any graft counters' }),
  ActorCorrupted: by({ left: 'with any corruption counters' }),
  ActorCorruptedBySource: by({ left: 'with any of your corruption counters' }),
  ActorOfOtherMethuselah: by({ side: 'others' }),
  ActorOfSourcesPredator: by({ side: 'predator' }),
  ActorOfSourcesPreyOrPredator: by({ side: 'beside' }),
  ActorOfByCircle: byLeft('of this circle'),
  ActorChosenForContractOnActing: byLeft('chosen for a contract on the acting minion', { kind: 'vampire' }),
  ActorChosenForContractOnOpponent: byLeft('chosen for a contract on the opposing minion', { kind: 'vampire' }),
  ActorIsChosen: (v, c) => named(playerChosen(c) ? 'player' : 'chosen', 'the chosen one')(v, c),                                                       // 'The chosen Banu Haqim can enter combat with ...'
  ActorAmongChosen: named('chosen', 'one of the chosen minions'),
  ActorChosenForThisAction: named('chosen', 'the chosen vampire'),
  ActingIsBy: (v, c) => Object.assign({}, named('player', 'the one who played this card')(v, c), c.on === 'use' && !cond(c) && c.actor === 'ActingMinion' && !silent(c) ? is('player', { acting: true }) : {}),
  UserIsAgainst: named('chosen', 'the chosen Methuselah'),

  // the exceptions to the usual player (3.2), and in what state he is
  ActorReady: (v, c) => { if (c.on === 'play' && c.actor === 'Combatant' && c.L.when === 'roundEnd') return /^(Taste of Vitae|Disarm|Pulled Fangs)$/.test(c.card.name) ? T((c.card.name === 'Pulled Fangs' ? 'this minion' : 'this vampire') + ' is not being burned or going to torpor') : is('self', { ready: true }); if (!cond(c) && c.L.who && c.L.who.torpor === 'too') delete c.L.who.torpor; return by({ ready: true })(v, c); },      // 'only usable by a ready vampire not involved in combat'
  ActorUnlocked: { who: { open: true } },
  ActorUnlockedToLock: { who: { open: true } },
  MayBeLocked: { who: { locked: 'too' } },
  LockedActor: { who: { locked: 'only' } },
  ActorHasBlocked: (v, c) => c.on === 'play' && !cond(c) ? { who: { blocker: 'only' } } : IF({ blockedBy: 'self' }),
  ActorAttempting: (v, c) => effects(c).includes('AddIntercept') ? NONE : { who: { blocker: 'only' } },      // intercept is for the one that attempts to block, and that is the rulebook's
  ActorBlockedThisCombat: IF({ blockedBy: 'self' }),
  ActorInTorpor: { who: { torpor: 'only' } },
  ActorActing: (v, c) => cond(c) || c.on === 'use' ? silent(c) ? NONE : is(me(c), { acting: true }) : { who: { acting: true } },
  ActorActingInCombat: { who: { acting: true } },
  ActorNotActing: (v, c) => c.on === 'play' ? { who: { other: 'only' } } : NONE,                             // the acting minion is locked, and the user is not
  ActorNotBlocking: (v, c) => effects(c).includes('AttemptingIntercept') ? { aim: { kind: 'minion', other: true } } : T('this minion is not blocking'),      // 'another minion you control' · 'not usable by a blocking minion'
  ActorNotBlocker: T('the blocking minion is another than this vampire'),
  ActorInCombat: NONE,                                                                                 // the same line once more, for one whose combat goes on

  // the card's own minion, in play
  ActorIsHost: (v, c) => ({ who: { is: c.host } }),
  ActingIsHost: (v, c) => Object.assign(/^Acting/.test(c.actor) ? { who: { is: c.host } } : {}, silent(c) ? {} : is(c.host, { acting: true })),
  HostActing: is('bearer', { acting: true }),
  HostVampire: ofHost({ kind: 'vampire' }),
  HostAlly: by({ kind: 'ally' }),
  HostClan: ofHost(v => ({ clans: [v] })),
  HostSect: ofHost(v => ({ sects: sects(v) })),
  HostDiscipline: by(v => ({ disc: v })),
  HostHolds: by(v => ({ has: [{ named: held(v), n: 1 }] })),
  HostHoldsUnlocked: by(v => ({ has: [{ named: held(v[0]), n: v[1] }] })),
  HostBloodAtMost: by(v => ({ maxBlood: v })),                                                        // on an ally it is his life
  HostReady: (v, c) => slave(c) || READY_UNSAID.includes(c.card.name) ? NONE : is(c.host, { ready: true }),
  HostUnlocked: (v, c) => UNLOCKED_SAID.includes(c.card.name) ? is(c.host, { locked: false }) : NONE,                  // elsewhere it follows from 'can lock to ...'
  HostLocked: (v, c) => LOCKED_SAID.includes(c.card.name) ? is(c.host, { locked: true }) : NONE,                       // elsewhere from 'can ... to unlock'
  HostMayReactLocked: { who: { locked: 'only' } },
  HostIncapacitated: { who: { torpor: 'only' } },
  HostInTorpor: { who: { torpor: 'only' } },
  HostOutOfCombat: (v, c) => (c.L.aim || {})._inv ? { aim: { other: true } } : OUT_SAID.test(c.card.name) ? { who: { out: 'only' } } : NONE,      // 'a combat involving another minion you control'
  HostInCombat: { who: { fight: true } },
  HostNotInvolved: (v, c) => gives(c) || effects(c).includes('AttemptingIntercept') ? { aim: { kind: 'minion', other: true } } : NONE,      // 'any other Sabbat vampire'
  HostCombatOpponentNotReady: is('foe', { ready: false }),
  HostCombatOpponentTakeable: is('foe', { ready: false }),
  HostCombatOpposingVampireNotReady: is('foe', { kind: 'vampire', ready: false }),
  HostControllerHasEdge: IF({ edge: 'me' }),
  HostControllerReadyImbuedAtLeast: v => count({ kind: 'imbued', side: 'mine', ready: true }, { min: v }),
  ThisVampireReady: is('card', { ready: true }),
  SourceActing: is('card', { acting: true }),
  SourceInTorpor: is('card', { torpor: true }),
  SourceSectIn: v => is('card', { sects: sects(v) }),
  SourceTitleIn: v => is('card', titleBy(v)),
  SourceHoldsNone: v => is('card', { has: [{ named: held(v), n: 0 }] }),

  // what a card in play lets another minion, or another Methuselah, do with it (ACTOR.Methuselah of defs.js reads these two as well)
  OthersControlThisCard: (v, c) => D().ANYBODY.includes(c.card.name) ? NONE : { by: { side: 'others' } },      // nobody steals what is his: said only where the card prints it
  YouControlThisCard: (v, c) => /^(Methuselah|Controller)$/.test(c.actor) || ((mode(c) || {}).requires || []).includes('ActingIsBy') ? NONE : { by: { side: 'mine' } },
  NotHost: { by: { other: true } },

  // the acting minion
  OwnCombatantOtherCopy: (v, c) => ({ aim: { kind: 'ally', named: c.card.name, other: true } }),             // 'another copy of this ally you control in combat'
  OtherActingControlled: (v, c) => acting(c.actor === 'Host' && !(!c.crypt && ((mode(c) || {}).requires || []).some(r => /ActingClan$/.test(head(r)))) ? { side: 'mine', other: true } : { side: 'mine' })(v, c),      // 'another wraith you control' of a minion that gives it; a taxi that serves a Ravnos is none
  OwnActing: acting({ side: 'mine' }),
  ActingVampire: acting({ kind: 'vampire' }),
  ActingIsAlly: acting({ kind: 'ally' }),
  ActingImbued: acting({ kind: 'imbued' }),
  ActingMonster: acting({ kind: 'minion', left: 'that is a monster' }),
  ActingSectIn: acting(v => ({ sects: sects(v) })),
  ActingSectNot: acting(v => ({ notsects: [v] })),
  ActingClan: acting(v => ({ clans: [v] })),
  OtherActingClan: (v, c) => acting(Object.assign({ clans: [v] }, c.crypt && c.actor === 'Host' ? { other: true } : {}))(v, c),      // 'another Nosferatu' (Daria), 'another Giovanni' (Gualtiero Ghiberti)
  ActingNotClan: acting(v => ({ notclans: [v] })),
  ActingFollowsPath: acting(v => ({ kind: 'vampire', path: v })),
  ActingAllyOf: acting(v => ({ kind: 'ally', breeds: low(v) })),
  ActingNotAllyOf: acting(v => ({ none: [{ kind: 'ally', breeds: low(v) }] })),
  ActingAllyOrYounger: acting(ALLY_OR_YOUNGER),
  OwnActingAllyOrYounger: acting(Object.assign({ side: 'mine' }, ALLY_OR_YOUNGER)),
  ActingYounger: acting({ kind: 'vampire', younger: true }),
  ActingNotOlder: acting({ none: [{ kind: 'vampire', older: true }] }),
  ActingCapacityAtLeast: acting(v => ({ kind: 'vampire', min: v })),
  ActingCapacityAtMost: acting(v => ({ kind: 'vampire', max: v })),
  ActingTitleIn: acting(titleBy),
  ActingUntitled: acting({ titled: false }),
  ActingBlackHand: acting({ words: ['Black Hand'] }),
  ActingNotBlackHand: acting({ notwords: ['Black Hand'] }),
  ActingNotSeraph: acting({ notwords: ['Seraph'] }),
  OtherActingInfernal: acting({ words: ['infernal'], other: true }),
  ActingHasDiscipline: acting(v => ({ kind: 'vampire', disc: v })),
  ActingLacksDiscipline: acting(v => v === 'flight' ? { notwords: ['flight'] } : { noDisc: v }),
  ActingLacksSuperior: acting(v => ({ noDisc: v.toUpperCase() })),
  ActingHolds: acting(v => ({ has: [{ named: held(v), n: 1 }] })),
  ActingHoldsNone: acting(v => ({ has: [{ named: held(v), n: 0 }] })),
  ActingNamed: acting(v => ({ named: v })),
  ActingReady: acting({ ready: true }),
  ActingByPredator: acting({ side: 'predator' }),
  ActingByPredatorOrPrey: acting({ side: 'beside' }),
  ActingNotYourPredator: acting({ notside: 'predator' }),
  ActingOtherController: (v, c) => c.on === 'play' ? acting({ side: 'others' })(v, c) : NONE,             // an action at me is somebody else's by itself
  ActingCombatantYourVampire: is('actor', { kind: 'vampire', side: 'mine', fight: true }),
  ActingOfHostsMasterClan: T('a vampire you control of the clan to which it is enslaved is blocked'),   // the rulebook's slaves; the card prints 'Tremere slave.'
  ActingIsChosen: is('chosen', { acting: true }),
  ActingCapacityBelowCounters: T('the vampire has a capacity less than the number of counters on this card'),
  ActingGotEquipment: NONE,
  SameCircleAsActing: T('the acting Blood Brother is of the same circle as this one'),
  TargetAllyOrCapacityAtMost: by(allyOrCap),                                                           // inside `If`: the Target... words speak of whom it names
  TargetCapacityAtLeast: by(v => ({ min: v })),
  TargetDiscipline: by(v => ({ disc: v })),
  TargetCorrupted: byLeft('it has any corruption counters'),
  CallerTitleIn: v => is('actor', titleBy(v)),                                                         // who calls a referendum is the acting minion
  CallerTitledOfSect: v => is('actor', { titled: true, sects: [v] }),

  // the minion that attempts to block, and the one that blocks
  AttemptingVampire: attempting({ kind: 'vampire' }),
  AttemptingAlly: attempting({ kind: 'ally' }),
  AttemptingClan: attempting(v => ({ clans: [v] })),
  AttemptingSectIn: attempting(v => ({ sects: sects(v) })),
  AttemptingAllyOf: attempting(v => ({ kind: 'ally', breeds: low(v) })),
  AttemptingNotAllyOf: attempting(v => ({ none: [{ kind: 'ally', breeds: low(v) }] })),
  AttemptingAllyOrYounger: attempting(ALLY_OR_YOUNGER),
  AttemptingYoungerVampire: attempting({ kind: 'vampire', younger: true }),
  AttemptingCapacityAtLeast: attempting(v => v > 1 ? { min: v } : { kind: 'vampire' }),
  AttemptingVampireWithout: attempting(v => ({ kind: 'vampire', noDisc: v })),
  AttemptingBlackHand: attempting({ words: ['Black Hand'] }),
  AttemptingNotHost: attempting({ other: true }),
  AttemptingOfActorsMasterClan: attempting({ kind: 'vampire', left: 'to whom this vampire is enslaved' }),
  YourAttemptNeedsIntercept: (v, c) => Object.assign({ when: 'attempt' }, ((mode(c) || {}).requires || []).includes('HostAttempting') ? {} : attempting({ side: 'mine' })(v, c)),                      // the card's own minion attempts: 'once each action, Larry can burn 1 blood to get +1 intercept'
  OthersAttemptNeedsIntercept: { when: 'attempt', aim: { kind: 'minion', side: 'others' } },
  AnyAttemptNeedsIntercept: { when: 'attempt', aim: { kind: 'minion' } },
  BlockerYours: blocker({ side: 'mine' }),
  BlockerOwn: blocker({ side: 'mine' }),
  BlockerOwnAnarch: blocker({ side: 'mine', sects: ['Anarch'] }),
  BlockerAllyOrYounger: blocker(ALLY_OR_YOUNGER),
  BlockerAllyOrCapacityAtMost: blocker(allyOrCap),
  BlockerNotOlder: blocker({ none: [{ kind: 'vampire', older: true }] }),
  BlockerOlderNonAnarchCrypts: blocker({ kind: 'vampire', older: true, notsects: ['Anarch'] }),
  BlockerTitleIn: blocker(titleBy),
  BlockerVampireOfActingClan: blocker({ kind: 'vampire', same: 'clan' }),
  BlockerNotReady: blocker({ ready: false }),
  BlockerReadyAfterItsCombat: blocker({ ready: true }),
  BlockedByOlder: blocker({ kind: 'vampire', older: true }),
  BlockedByVampireOfSect: v => T('this vampire is about to enter combat with ' + art(v) + ' vampire'),       // the block is one way to it: the card says it once for all of them
  BlocksOlder: is('actor', { kind: 'vampire', older: true }),
  BlockingYoungerActing: IF({ is: { who: 'actor', a: { kind: 'vampire', younger: true } } }, { text: 'this vampire is about to enter combat with the acting vampire' }),
  BlockingActingOfSect: v => T('this vampire is about to enter combat with ' + art(v) + ' vampire'),
  BlockingActingAlly: T('this vampire is about to enter combat with an ally'),

  // the opposing minion
  OpponentVampire: foe({ kind: 'vampire' }),
  OpponentAlly: foe({ kind: 'ally' }),
  OpponentMonster: foe({ kind: 'minion', left: 'that is a monster' }),
  OpponentNonMortalAlly: foe({ kind: 'ally', notwords: ['mortal'] }),
  OpponentSubtype: foe(v => ({ kind: 'ally', breeds: [title(v)] })),
  OpponentNotSubtype: foe(v => ({ notwords: [title(v)] })),
  OpponentClan: foe(v => ({ clans: [v] })),
  OpponentNotClan: foe(v => ({ notclans: [v] })),
  OpponentSectIn: foe(v => ({ sects: sects(v) })),
  OpponentTitled: foe({ titled: true }),
  OpponentTitleIn: foe(titleBy),
  OpponentTitleNotIn: foe(noTitle),
  OpponentOlder: foeAge('older', 'younger'),
  OpponentYounger: foeAge('younger', 'older'),
  CombatOpponentYounger: is('foe', { kind: 'vampire', younger: true }),
  OpponentVampireNotOlder: is('foe', { kind: 'vampire', none: [{ older: true }] }),
  OpponentAllyOrYounger: foe(ALLY_OR_YOUNGER),
  OpponentCapacityAtMost: foe(v => ({ max: v })),
  OpponentCapacityAtLeast: foe(v => ({ min: v })),
  OpponentCapacityOrCostAtMost: foe(v => ({ any: [{ kind: 'ally', left: 'costing ' + v + ' or fewer blood or pool' }, { kind: 'vampire', max: v }] })),
  OpponentInfernal: foe({ words: ['infernal'] }),
  OpponentNotInfernal: foe({ notwords: ['infernal'] }),
  OpponentRedList: foe({ words: ['Red List'] }),
  OpponentNamed: foe(v => ({ named: v })),
  OpponentLacksDiscipline: foe(v => v === 'flight' ? { notwords: ['flight'] } : { noDisc: v }),
  OpponentWithoutFlight: foe({ notwords: ['flight'] }),
  OpponentWithout: (v, c) => held(v) === c.card.name ? { there: { one: { kind: 'vampire' }, of: 'card' } } : is('foe', { has: [{ named: held(v), n: 0 }] }),      // 'A vampire can have only one Disarm.'
  OpponentCorruptedBySource: foe({ left: 'with any of your corruption counters' }),
  OpponentSeduced: foe({ left: 'with a seduction counter' }),
  OpponentIsActing: is('foe', { acting: true }),
  OpponentNotReady: is('foe', { ready: false }),
  BothCombatantsReady: (v, c) => ((c.L.who || {}).out || /OutOfCombat/.test(c.actor)) ? count({ kind: 'minion', fight: true, ready: true }, { min: 2 }) : IF({ is: { who: 'self', a: { ready: true } } }, { is: { who: 'foe', a: { ready: true } } }),
  OpponentPresent: NONE,
  OpposingWeapon: NONE,                                                                                // the weapon a strike steals or burns: the text names it
  OpponentHoldsNoCard: NONE,

  // the action
  IsBleed: IF({ act: 'bleed' }),
  NotBleed: butAct('bleed'),
  IsPolitical: IF({ act: 'political' }),
  NotPolitical: butAct('political'),
  IsHunt: IF({ act: 'hunt' }),
  RulebookHunt: IF({ act: 'hunt' }),
  OtherNonHuntAction: butAct('hunt'),
  IsDiablerie: IF({ act: 'diab' }),
  IsEmploy: IF({ act: 'employ' }),
  IsRecruit: IF({ act: 'recruit' }),
  IsRecruitOrEmploy: IF({ act: ['recruit', 'employ'] }),
  RecruitingSubtype: v => IF({ act: ['recruit', 'employ'] }, { text: 'the ally or retainer is ' + art(orList(low(v))) }),
  RecruitingTzimisceGhoul: IF({ act: 'recruit' }, { text: 'a ghoul ally requiring a Tzimisce' }),
  IsEquipAction: IF({ act: 'equip' }),
  IsEquipWeaponFromHand: (v, c) => IF({ act: 'equip' }, { text: c.card.name === 'Antonio Veradas' ? 'with a weapon' : 'with a weapon card from your hand' }),
  IsWeaponEquip: IF({ act: 'equip' }, { text: 'with a weapon' }),
  IsEquipLabeledFromHand: v => IF({ act: 'equip' }, { text: 'with ' + (v === 'Vehicle' ? 'a vehicle' : art(title(v)) + ' equipment') + ' from your hand' }),
  EquipFromHand: IF({ act: 'equip' }, { text: 'with a non-unique melee weapon from your hand' }),
  ActionWeaponEquippable: IF({ act: 'equip' }, { text: 'with a weapon from your hand' }),
  PlainEquipFromHandOncePerTurn: { if: [{ act: 'equip' }, { text: 'with a non-electronic, non-vehicle, non-weapon equipment card from your hand' }], lim: { n: 1, per: 'turn', by: 'minion', of: 'card' } },
  ActionEntersCombat: IF({ act: 'rush' }),
  ActionNotEnteringCombat: butAct('rush'),
  ActionDirected: IF({ dir: true }),
  ActionUndirected: IF({ dir: false }),
  DirectedAtYou: IF({ atMe: true }),
  TargetIsSourceController: IF({ atMe: true }),                                                        // 'against you'
  ActionSuccessful: IF({ success: true }),
  ActionNotFizzled: IF({ success: true }),
  ActionUnsuccessful: IF({ success: false }),
  ActionBlocked: IF({ blocked: true }),
  ActionHuntSucceeded: IF({ act: 'hunt' }, { success: 'hunt' }),
  HuntWouldSucceed: (v, c) => c.on === 'play' ? { when: 'resolve', if: { act: 'hunt' } } : IF({ act: 'hunt' }, { success: 'hunt' }),      // 'about to successfully hunt'
  BleedSuccessful: (v, c) => ((mode(c) || {}).requires || []).includes('IsBleed') ? IF({ success: 'bleed' }) : IF({ act: 'bleed' }, { success: 'bleed' }),      // it takes an amount of 1 or more [rulebook:effect]
  CombatFromBlock: IF({ blocked: true }),
  CombatFromSuccess: IF({ success: true }),
  BleedAgainstPrey: is('target', { kind: 'seat', side: 'prey' }),
  BleedAtYouUnboonedForOne: IF({ act: 'bleed' }, { atMe: true }),
  BleedAmountAtLeast: v => v > 1 ? IF({ bleed: { min: v } }) : NONE,                   // 1: 'would successfully bleed', the window's
  BleedTargetPoolAtMost: v => IF({ pool: { of: 'target', max: v } }),
  StealthNeeded: (v, c) => [].concat(c.L.when || []).includes('announce') ? NONE : { when: 'attempt' },       // 'only usable as the action is announced ... even if stealth is not yet needed'
  InterceptNeeded: { when: 'attempt' },
  BlocksDeclined: { when: 'declined' },
  ActionUnderway: { when: 'action' },
  AfterBlocksDeclined: T('after blocks are declined'),
  // who is at the other end of it
  TargetSeatControlsClan: v => count({ clans: v, side: 'target' }, { min: 1 }),
  TargetSeatControlsReadyClan: v => count({ clans: v.clans, side: 'target', ready: true }, v.not ? { max: 0 } : { min: 1 }),
  TargetSeatControlsYoungerReadyClan: v => count({ clans: [v], younger: true, side: 'target', ready: true }, { min: 1 }),
  TargetSeatControlsReadySect: v => count({ kind: 'vampire', [v.not ? 'notsects' : 'sects']: [v.sect], side: 'target', ready: true }, { min: 1 }),      // with `not`: 'a ready non-Camarilla vampire'
  TargetSeatControlsNoReadySect: v => count({ kind: 'vampire', sects: [v], side: 'target', ready: true }, { max: 0 }),
  BleedTargetControlsReadySect: v => count({ kind: 'vampire', sects: [v], side: 'target', ready: true }, { min: 1 }),
  TargetSeatControlsReadyTitled: v => count(Object.assign({ kind: 'vampire', side: 'target', ready: true }, titleBy(v)), { min: 1 }),
  TargetSeatControlsNoReadyTitled: v => count(Object.assign({ kind: 'vampire', side: 'target', ready: true }, titleBy(v)), { max: 0 }),
  TargetSeatControlsTitledOutside: v => count({ kind: 'vampire', titled: true, notsects: sects(v), side: 'target' }, { min: 1 }),
  TargetSeatNoReadyCapacityAbove: v => count({ kind: 'vampire', min: v + 1, side: 'target', ready: true }, { max: 0 }),
  TargetSeatControlsReadyAlly: count({ kind: 'ally', side: 'target', ready: true }, { min: 1 }),
  TargetSeatControlsReadyMinion: count({ kind: 'minion', side: 'target', ready: true }, { min: 1 }),
  TargetSeatControlsLocation: count({ kind: 'location', side: 'target' }, { min: 1 }),
  BledControlsReadyTitled: count({ kind: 'vampire', titled: true, side: 'target', ready: true }, { min: 1 }),

  // a referendum
  PollingStep: IF({ act: 'political' }),
  AnyPollingStep: NONE,
  ReferendumPassed: IF({ passed: true }),
  ReferendumFailed: IF({ passed: false }),
  ActorNotVotingFor: NONE,                                                                             // 'against the referendum': the effect says it
  ActorNotForcedYet: NONE,

  // the combat
  FirstRound: IF({ round: 1 }),
  NotFirstRound: IF({ round: 'later' }),
  RangeClose: IF({ range: 'close' }),
  RangeLong: IF({ range: 'long' }),
  NotInCombat: (v, c) => c.card.name === 'Lay Low' ? NONE : IF({ inCombat: false }),
  ActorCalledReferendum: (v, c) => IF({ act: 'political' }, is(me(c), { acting: true }).if),                                         // who calls a referendum is the acting minion
  SourceCalledReferendum: is('card', { acting: true }),
  OtherCalledReferendum: is('actor', { kind: 'vampire', other: true }),
  CombatWouldEnd: { when: 'combatEnd' },
  ManeuverToClose: onFx('maneuver', { range: 'close' }),
  ManeuverToLong: onFx('maneuver', { range: 'long' }),
  NoContinuePress: onFx('press', { press: 'continue' }),
  ContinuePressStands: onFx('press', { press: 'end' }),
  StrikeDamagePending: NONE,                                                                           // 'damage from the opposing minion's strike', 'non-aggravated damage': the effect says it (`of`, `aggr`)
  StrikeNormalDamagePending: NONE,
  NonAggravatedDamagePending: NONE,
  NoAimYet: { lim: { n: 1, per: 'strike', by: 'minion', of: 'word' } },                                 // 'A minion can play only one aim each strike.'
  OwnMinionInCombat: (v, c) => effects(c).includes('ContinuePressForOwnCombatant') ? { aim: { kind: 'minion', side: 'mine' } } : count({ kind: 'minion', side: 'mine', other: true, fight: true }, { min: 1 }),      // 'to give a minion you control 1 press' · 'if another minion you control is in combat'
  OwnCombatant: blocker({ side: 'mine' }),
  LastCombatantsReady: count({ kind: 'minion', fight: true, ready: true }, { min: 2 }),

  // the Methuselah and what lies on the table
  HasEdge: (v, c) => effects(c).some(e => /^BurnEdge(ForTargetPool)?$/.test(e)) ? NONE : IF({ edge: 'me' }),              // beside 'burn the Edge to ...' it is no fact of its own
  EdgeUncontrolled: IF({ edge: 'nobody' }),
  PoolAtMost: v => IF({ pool: { of: 'me', max: v } }),
  PreyPoolAtMost: v => IF({ pool: { of: 'prey', max: v } }),
  ControlsReadySect: requires(v => ({ sects: sects(v) })),
  ControlsReadyTitled: requires(titleBy),
  ControlsReadySectCapacityAtLeast: requires(v => ({ sects: [v[0]], min: v[1] })),
  ControlsReadyBlackHand: requires({ words: ['Black Hand'] }),
  ControlsReadySeraph: requires({ words: ['Seraph'] }),
  ControlsReadyImbued: requires({ kind: 'imbued' }),
  ControlsReadyClan: (v, c) => (mode(c) || {}).terms ? NONE : { there: { n: v[1], want: { kind: 'vampire', clans: [v[0]], ready: true } } },      // 'Requires both Ministry and Tremere'; where one is chosen, the choice says it
  ControlsReadyOnPath: v => ({ there: { n: v[1], want: { kind: 'vampire', path: v[0], ready: true } } }),
  ControlsOtherUnlockedAnarch: { there: { n: 1, want: { sects: ['Anarch'], other: true, locked: false, ready: true } } },
  ReadyImbuedInPlay: count({ kind: 'imbued', ready: true }, { min: 1 }),
  ControlsReadyTitledOther: (v, c) => count(Object.assign({ kind: 'vampire', side: 'mine', ready: true }, titleBy(v), /^(Katarina|Rosa)/.test(c.card.name) ? { other: true } : {}), { min: 1 }),      // these two print 'another'
  OtherReadyTitled: v => count(Object.assign({ kind: 'vampire', ready: true, other: true }, titleBy(v)), { min: 1 }),
  ControlsNoReadyTitled: v => count(Object.assign({ kind: 'vampire', side: 'mine', ready: true }, titleBy(v)), { max: 0 }),
  ControlsNoReadyClan: v => count({ clans: [v], side: 'mine', ready: true }, { max: 0 }),
  ControlsNoReadyOlderOfClan: v => count({ clans: [v], side: 'mine', ready: true, unique: true, older: true }, { max: 0 }),
  ControlsNoReadyVampireNotOfSect: v => count({ kind: 'vampire', notsects: [v], side: 'mine', ready: true }, { max: 0 }),
  NoOlderReadyUntitled: v => count({ kind: 'vampire', clans: [v.clan], sects: [v.sect], titled: false, older: true, ready: true }, { max: 0 }),
  ControlsOfClan: v => count({ clans: [v[0]], side: 'mine' }, { min: v[1] }),
  ControlsVampireNamed: v => count({ kind: 'vampire', named: v, side: 'mine' }, { min: 1 }),
  OwnReadyNamed: v => count({ kind: 'vampire', named: v, side: 'mine', ready: true }, { min: 1 }),
  ReadyNamed: v => count({ kind: 'vampire', named: v, ready: true }, { min: 1 }),
  NoReadyNamed: v => count({ kind: 'vampire', named: v, ready: true }, { max: 0 }),
  NamedInPlay: v => count({ kind: 'card', named: v, where: 'play' }, { min: 1 }),
  NoneNamedInPlay: v => count({ kind: 'card', named: v, where: 'play' }, { max: 0 }),
  NoCopyInPlay: (v, c) => count({ kind: 'card', named: c.card.name, where: 'play' }, { max: 0 }),
  NoReadyBlackHand: count({ kind: 'vampire', words: ['Black Hand'], ready: true }, { max: 0 }),
  ControlsLocation: count({ kind: 'location', side: 'mine' }, { min: 1 }),
  ControlsNoLocation: count({ kind: 'location', side: 'mine' }, { max: 0 }),
  ControlsLockedMinion: count({ kind: 'minion', side: 'mine', locked: true }, { min: 1 }),
  OthersHuntingGroundsAtLeast: v => count({ kind: 'location', words: ['hunting ground'], notwords: ['derivative'], side: 'others' }, { min: v }),
  PreyControlsReadyTitled: v => count(Object.assign({ kind: 'vampire', side: 'prey', ready: true }, titleBy(v)), { min: 1 }),
  PreyControlsNoReadySect: v => count({ kind: 'vampire', sects: [v], side: 'prey', ready: true }, { max: 0 }),
  PreyControlsVampireNotOfSect: v => count({ kind: 'vampire', notsects: [v], side: 'prey' }, { min: 1 }),
  GehennaInPlay: (v, c) => c.on === 'play' && !cond(c) ? { there: { gehenna: v } } : count({ gehenna: true, where: 'play' }, { min: v }),
  GehennaOfOthersInPlay: (v, c) => c.on === 'play' && !cond(c) ? { there: { gehenna: v, of: 'others' } } : count({ gehenna: true, side: 'others', where: 'play' }, { min: v }),
  NoGehennaInPlay: count({ gehenna: true, where: 'play' }, { max: 0 }),
  OpponentControllerHasGehenna: (v, c) => count({ kind: 'card', gehenna: true, side: rival(c) }, { min: 1 }),

  // the card
  CountersAtLeast: (v, c) => (mode(c) || {}).terms === 'XCounters' || /^Call the Great Beast$/.test(c.card.name) || v === 1 && (c.on === 'then' || effects(c).some(takes)) || own(c).some(e => head(e) === 'RemoveCounter' && load(e) >= v) ? NONE : IF({ counters: { min: v } }),      // what is paid, moved or counted is not asked for twice
  CountersAtMost: (v, c) => /^Call the Great Beast$/.test(c.card.name) ? NONE : IF({ counters: { max: v } }),
  CountersWithBleedGainAtLeast: NONE,
  BasicVersion: (v, c) => levelAt(c, 0),                                                                // the level it was played at
  SuperiorVersion: (v, c) => levelAt(c, 1),
  CardMode: (v, c) => levelAt(c, v),

  // how often, and in whose turn
  NotPlayedThisGame: { there: { once: 'game' } },
  NotPlayedThisGameBySeat: { lim: { n: 1, per: 'game', by: 'seat' } },
  NotPlayedThisTurn: (v, c) => ({ lim: Object.assign({ n: 1, per: 'turn', by: c.card.name === 'Patronage' ? 'seat' : 'card' }, /^(Dream World|Hive Mind|Transfusion)$/.test(c.card.name) ? { of: 'line' } : {}) }),      // 'Only one Loup can be played each turn.' · '... at superior each turn' · 'You may play only one Patronage per turn.'
  OncePerTurn: { lim: { n: 1, per: 'turn' } },
  OneCopyPerTurn: { lim: { n: 1, per: 'turn', by: 'seat', of: 'card' } },
  HostNameUnusedThisAction: { lim: { n: 1, per: 'action', by: 'minion', of: 'card' } },
  OnePerMethuselah: { there: { one: 'seat', of: 'card' } },
  HoldRecipient: { there: { one: 'seat', of: 'card' } },
  ActorWithout: (v, c) => onlyOne(v, c, 'minion', ((mode(c) || {}).requires || []).filter(r => /^(ActorWithout|ActorFollowsNoPath)$/.test(head(r)))),
  ActorFollowsNoPath: { there: { one: { kind: 'vampire' }, of: 'path' } },
  OwnTurn: (v, c) => c.actor === 'Methuselah' ? NONE : /^(Controller|Host.*)$/.test(c.actor) ? { whose: 'mine' } : T('in a turn of their own'),      // any Methuselah's own turn: ACTOR.Methuselah says it
  OwnMinionPhase: (v, c) => Object.assign({ when: 'minion' }, c.on === 'use' && c.actor === 'Methuselah' ? { whose: 'any', who: { side: 'whose' } } : { whose: /Predator$/.test(c.actor) ? 'predator' : /Prey$/.test(c.actor) ? 'prey' : 'mine' }),
  OthersMinionPhase: { when: 'minion', whose: 'others' },
  InMasterPhase: { when: 'master', whose: 'any' },
  InOwnInfluencePhase: { whose: 'mine', if: { text: 'during your influence phase' } },                  // 'as New Blood enters play during your influence phase': the moment is that he enters
  ActiveIsPrey: { whose: 'prey' },
  HostControllersPreyActive: { whose: 'prey' },
  HostControllerActive: (v, c) => ({ whose: c.host === 'card' ? 'mine' : 'bearer' }),
  CardControllersTurn: { whose: 'mine' },
  CardControllerActive: { whose: 'mine' },

  // the card that is being played: what `played` says of it
  PlayedCard: played(cardWords),
  PlayedCardType: played(v => cardWords({ Type: v })),
  PlayedNotCardType: played(v => 'a non-' + title(v) + ' card'),
  PlayedAsCombat: played('a combat card'),
  PlayedNotAsCombat: played('a non-combat card'),
  PlayedAsReaction: played('a reaction card'),
  PlayedInStrikeMode: played('a strike card'),
  PlayedCardIsMaster: played('a master card'),
  PlayedCardIsMinionCard: played('a minion card'),
  PlayedNotOutOfTurn: played('a card that is not an out-of-turn master'),
  PlayedRequiresDiscipline: played(v => 'a card requiring ' + dis(v)),
  PlayedRequiresAnyDiscipline: played('a card requiring a Discipline'),
  PlayedRequiresAnyDisciplineOrVirtue: played('a card requiring a Discipline or Virtue'),
  PlayedRequiresNone: played(v => 'a card that does not require ' + orList(v.map(dis))),
  PlayedFrenzy: played('a frenzy card'),
  PlayedFrenzyOnActor: played('a frenzy card played on this vampire'),
  PlayedFrenzyOnHost: played('a frenzy card played on this vampire'),
  PlayedFrenzyOnYour: played(v => 'a frenzy card played on ' + art(v) + ' you control'),
  PlayedLabeledByOpponent: played(v => art(orList(low(v))) + ' card played by the opposing minion'),
  PlayedAimFrenzyGrappleByOpponent: played('an aim, frenzy or grapple card played by the opposing minion'),
  PlayedStrikeByOpponent: played('a strike card played by the opposing minion'),
  PlayedStrikeOrGrappleByOpponent: played('a strike or grapple card played by the opposing minion'),
  PlayedCombatByOpponent: played('a combat card played by the opposing minion'),
  PlayedByOpposingMinion: played('a card played by the opposing minion'),
  PlayedRestrictsStrikesByOpponent: played("a combat card played by the opposing minion that would restrict this Anarch's choice of strikes this round"),
  PlayedByOtherSeat: played('a card played by another Methuselah'),
  PlayedByPredatorOrPrey: played('a card played by your predator or prey'),
  PlayedByPredatorsVampire: played('a card played by a vampire controlled by your predator'),
  PlayedByYoungerVampire: played('a card played by a younger vampire'),
  PlayedByVampireCapacityAtMost: played(v => 'a card played by a vampire with capacity ' + v + ' or less'),
  PlayedByAllyOrCapacityAtMost: played(v => 'a card played by an ally or a vampire with capacity ' + v + ' or less'),
  PlayedByLacksDiscipline: played(v => 'a card played by a vampire without ' + dis(v)),
  PlayedByMinionWithout: played(v => 'a card played by a minion with no ' + held(v)),
  PlayedByMonster: played('a card played by a monster'),
  PlayedByNotOfSect: played(v => 'a card played by a non-' + v),
  PlayedByOtherMinion: played('a card played by another minion'),
  PlayedActionCardTargetsYou: played('an action card that would target you or a card you control'),
  PlayedActionCardAtYour: played(v => 'an action card that targets ' + art(title(v)) + ' card you control'),
  PlayedActionTargetsActor: played('an action card targeting this minion'),
  PlayedTargetsActor: played('a card of an action directed at this imbued'),
  PlayedTakesControlOfActor: played('a card that would change control of this imbued'),
  PlayedCardRedirectsBleed: played('a card that would change the target of the bleed'),
  PlayedRedirectsBleedToYou: played('a card that would retarget a bleed to you'),
  PlayedPutsOnUncontrolledWith: played(v => 'a card that would be put on a vampire with ' + dis(v) + ' the one who plays it does not control'),
  PlayedPutsVampireInPlay: played('a card that puts a vampire in play'),
  PlayedNotByActing: NONE,                                                                             // a reaction card is played by somebody who does not act

  // conditions no key says, with what the definition adds to them
  ActionRequiresDiscipline: v => T('the action requires ' + dis(v)),
  ActionRequiresClanOrDiscipline: v => T('the action requires ' + (v[1] ? v[0] + ' or ' + dis(v[1]) : art(v[0]))),
  ActionRequiresPath: v => T('the action requires the Path of ' + v),
  ActionRequiresAnarch: (v, c) => T('the action requires an Anarch' + (c.card.name === 'CrimethInc.' ? ' or makes this vampire Anarch' : '')),
  ActionCardRequiresDiscipline: v => T('with an action card that requires ' + dis(v)),
  ActionCardInPlayRequiring: v => T('an action card requiring ' + dis(v) + ' is put in play'),
  OwnResolvedModifierInAsh: v => T('this vampire played an action modifier card requiring ' + dis(v) + ' that was not canceled'),
  ActionCombatRoundsAtMost: v => T('no more than ' + v + ' round of combat has occurred during this action'),
  ActorBloodLostThisActionBelow: v => T('this vampire has not lost ' + v + ' or more blood during this action'),
  ActorHoldsFewer: v => T('this vampire has fewer than ' + v[1] + ' ' + held(v[0])),
  ActorNotPlayedThisAction: v => T('this vampire has not played a card named ' + v + ' during this action'),
  NotPlayedThisAction: v => T('no card named ' + v + ' has been played during this action'),
  NotPlayedByYouLastTurn: (v, c) => T('you did not play ' + art(c.card.name) + ' during your last turn'),
  ActorBurnedTitled: v => T('he burns a titled vampire' + (v.min_votes ? ' whose title was worth ' + v.min_votes + ' or more votes' : '')),
  ActorEquippedByActionThisTurn: v => T('this vampire performed a successful action to equip with an equipment requiring ' + art(load(v)) + ' this turn'),
  EquippedOffActionLabeled: v => T('this vampire successfully equipped with ' + (v === 'Vehicle' ? 'a vehicle' : art(title(v)) + ' equipment') + ' from your hand'),
  ActiveControlsNonSect: v => count({ kind: 'vampire', notsects: [v], side: 'whose' }, { min: 1 }),          // 'each Methuselah controlling a non-Camarilla vampire ... during their unlock phase'
  ActiveControlsReadyClan: v => count({ kind: 'vampire', clans: [].concat(v), side: 'whose', ready: true }, { min: 1 }),
  BledAtLeast: v => IF({ bleed: { min: v } }),
  BlockCombatRound: v => T('during the ' + ({ 1: 'first', 2: 'second', 3: 'third' })[v] + ' round of the resulting combat'),
  BothCombatantsSect: v => count({ kind: 'vampire', sects: [v], other: true, fight: true }, { min: 2 }),      // 'to end combat involving two other Sabbat vampires'
  SectCombatWithYours: v => IF(...[{ side: 'mine', min: 1 }, { min: 2 }].map(({ min, ...f }) => ({ count: { of: { kind: 'vampire', sects: [v], ...f, fight: true }, min } }))),      // 'when an anarch you control is in combat with another anarch'
  FoughtByActingOfSect: v => T('this vampire is about to enter combat with ' + art(v) + ' vampire'),
  TargetOfActingOfSect: v => T("this vampire is the target of " + art(v) + " vampire's directed action"),
  FoughtByYoungerActing: IF({ is: { who: 'actor', a: { kind: 'vampire', younger: true } } }, { text: 'this vampire is about to enter combat with the acting vampire' }),
  ControlsPrinceOf: v => T('you control the Prince of ' + v),
  DiablerizedCapacityAtLeast: v => T('this vampire diablerizes a vampire' + (v ? ' with capacity ' + v + ' or more' : '')),
  DirectedAtCard: at(v => anyOf(v.map(cardF))),
  DirectedAtYourCard: at(v => Object.assign({}, anyOf(v.map(cardF)), { side: 'mine' })),
  DirectedAtOwnClan: at(v => ({ kind: 'vampire', clans: [v], side: 'mine' })),
  DirectedAtYourClan: at(v => ({ kind: 'vampire', clans: [v], side: 'mine' })),
  DirectedAtYourReadyClan: at(v => ({ kind: 'vampire', clans: [v], side: 'mine', ready: true })),
  DirectedAtYourOtherOfSect: at(v => ({ kind: 'vampire', sects: [v], side: 'mine', other: true })),
  DirectedAtYourAlly: at({ kind: 'ally', side: 'mine' }),
  DirectedAtYourMinion: at({ kind: 'minion', side: 'mine' }),
  DirectedAtYourOtherMinion: at({ kind: 'minion', side: 'mine', other: true }),
  ActionTargetsHost: at((v, c) => c.host),
  ActionTargetsImbued: at({ kind: 'imbued' }),
  DirectedAtThisVampire: at((v, c) => c.host),
  DirectedAtActor: (v, c) => me(c) === 'self' ? T('the action is directed at this vampire') : IF({ at: me(c) }),
  DirectedAtCardItIsOn: at('bearer'),                                                                  // 'an action directed at the attached location'
  DirectedAtChosenCardYouControl: IF({ at: 'chosen' }, { is: { who: 'chosen', a: { side: 'mine' } } }),
  TermsChoseYourReadyClan: v => T('a ready ' + v + ' you control is chosen in the terms of the referendum'),
  EntrantLabeled: v => T('the ally or retainer is ' + art(title(v))),
  FewerCopiesThanReadyOfClan: (v, c) => T('you control fewer copies of ' + c.card.name + ' than ready unique ' + v),
  FewerCopiesUsedThisPhase: (v, c) => T('you have burned counters from fewer than ' + v + ' ' + c.card.name + ' cards this unlock phase'),
  HostUsedDisciplines: v => T('this vampire used ' + v + ' or more Disciplines to play cards during the action'),
  NoVampireNamedButInCrypt: v => count({ kind: 'vampire', named: v, side: 'mine' }, { max: 0 }),
  NotVampireWithInterceptAbove: v => T('this minion is not a vampire with more than ' + v + ' intercept'),
  OpponentInflictedThisRound: v => T('the opposing minion inflicted ' + v.damage + ' or more damage or any aggravated damage this round (even if prevented)'),
  OtherOwnClanFoughtLastCombat: v => count({ kind: 'vampire', clans: [v], side: 'mine', other: true, fight: true }, { min: 1 }),
  OwnCombatantClan: v => count({ kind: 'vampire', clans: [v], side: 'mine', other: true, fight: true }, { min: 1 }),
  PreyMinionsWithout: v => count({ kind: 'minion', side: 'prey', has: [{ named: held(v), n: 1 }] }, { max: 0 }),
  ReferendumGrantsTitle: v => T('the referendum is to declare ' + art(orList(titles(v)))),
  SourceFounderCountersAtLeast: v => T('she has ' + v + ' or more founder counters'),
  StrikeInflictsAtLeast: v => T('the strike inflicts ' + v + ' or more damage'),
  VictoryPointsAtLeast: v => T('you have at least ' + v + ' victory point'),
  OwnAshBurnedVampire: v => v.yours_since_last_turn ? T('a vampire you control has been burned since your last turn') : NONE,
  NoCombatQueued: (v, c) => c.card.name === 'Psyche!' ? T('no combat is queued already') : NONE,        // the rulebook's; only one card prints it
  OwnActionCardCosts: v => T(({ Line: 'as a vampire you control plays an action card', Shard: 'as you play a card', Cache: 'as a minion you control equips', Hackerspace: 'as an Anarch you control equips', SunsetStrip: 'as a mortal ally is recruited or a mortal retainer employed', BearerEquip: 'as this vampire equips', LockPool: 'as you play a card' })[head(v)] || 'as the cost of a card is paid'),
  AnyOf: either,
};
/* conditions no key says and that take nothing from the definition: the word, and what the cards that use it print */
const SAYS = {
  // the action
  ActionAllyCouldTake: 'the action does not cost blood or require a vampire, clan or Discipline',
  ActionBurnsBloodOrInflictsDamage: 'the action inflicts damage or burns blood',
  ActionCostBlood: 'the action cost blood',
  ActionDuringOrHadCombat: 'before resolution, or after a combat in this action',
  ActionHadCombat: 'the action led to combat',
  ActionPutsVampireInPlay: 'the action puts a vampire in play',
  BurnsLocationYouControl: 'the action burns a location you control',
  BoonableBleed: 'another Methuselah is being bled by a minion you do not control and the bleed amount is 1 or more',
  DirectedAtActorOrItsCard: 'the action is directed at this minion or a card on this minion',
  DirectedAtRemembered: 'the action is directed at the same Methuselah or same set of Methuselahs',
  DirectedSeatHuntedSinceYourLastTurn: 'the target Methuselah controls a vampire who has successfully hunted since your last turn',
  FightsAlly: 'this vampire is about to enter combat with an ally',
  FoughtByActingAlly: 'this vampire is about to enter combat with an ally',
  GainedVpThisAction: 'you have gained a victory point during this action',
  MaskCapable: 'this vampire is capable of performing the action, and no action modifiers or other effects have been used that this vampire could not have used',
  NoReactionPlayed: 'no reaction cards were played during the action',
  NoSuperiorVeilThisTurn: 'no Veil the Legions has been played at superior this turn',
  NoWatchDamageThisAction: 'no Neighborhood Watch Commander has inflicted damage during this action',
  NoActionUnderway: 'not during an action',
  NotFirstActionOfPhase: 'not during the first action in a minion phase',
  PreyBurnedPool: 'your prey burned 1 or more pool during the action',
  RescuedFromTorpor: 'the action rescued a vampire from torpor',
  ActorCouldPlayBlockersReactions: 'the blocking minion played no reaction cards that this vampire could not play',
  // what a minion has done, or what is about to happen to him
  ActorBeingBurned: 'this vampire is being burned',
  ActorBurnedContracted: 'he burns a vampire with a contract on them',
  ActorBurnedMinion: 'this vampire burns a minion',
  ActorBurnedPreyMinion: 'this vampire burns a minion controlled by your prey, in combat or as a directed action',
  ActorBurnedPreyVampire: 'this vampire burns a vampire controlled by your prey',
  ActorBurnedVampireByAction: 'this vampire burns another vampire by an action',
  ActorDamagedThisRound: 'damage was successfully inflicted on this vampire this round',
  ActorDiablerised: 'this vampire diablerizes a vampire',                                                  // not `act: 'diab'`: Amaranth does it in combat
  ActorEndedNoCombatEarly: 'this vampire has not ended combat before the press step during this action',
  ActorEquipActionThisTurn: 'this vampire performed a successful equip action this turn',
  ActorFoughtItsContractsMinion: 'this vampire was chosen for a contract on the opposing minion of that combat, and is ready while that minion is not',
  ActorGainedBlood: 'this Blood Brother has just gained blood',
  ActorGoingToTorpor: 'this vampire should go to torpor',
  ActorHiredByActionThisTurn: 'this vampire performed a successful recruit or employ action this turn',
  ActorInflictedInLastCombat: 'this vampire is still ready and successfully inflicted any damage on the opposing minion during that combat',
  ActorMoreBloodThanOpponent: 'this vampire has more blood than the opposing vampire',
  ActorNotGoingDown: 'this vampire is not being burned or going to torpor',
  ActorPassedReferendumThisTurn: 'this vampire performed a political action whose referendum passed this turn',
  ActorSucceededThisTurn: 'this vampire successfully performed an action this turn',
  ActorUndamagedLastRound: 'no damage was successfully inflicted on this vampire in the previous round',
  BeingDiablerized: 'this vampire is being diablerized',
  DiablerizedAboveTwiceDiablerist: 'a vampire diablerizes a vampire of more than twice his or her capacity',
  DiablerizedOlder: 'this vampire has diablerized an older vampire',
  HostAnnouncedNoAction: 'this minion did not perform an action this turn',
  HostDidNotHunt: 'this vampire did not hunt this turn',
  HostBelowStartingLife: 'it has fewer life than its starting life',
  HostUnlockedAtTurnStart: 'this minion was unlocked at the start of your turn',
  SourceBloodOdd: 'his blood total is odd',
  // a referendum
  ReferendumToBurnThisCard: 'the referendum is to burn this card',
  NoVotesCast: 'before votes and ballots are cast',
  MultiplierAllowedOnActing: 'no other multiplier has been played on the acting vampire during this action',
  TermsChoseActor: 'this vampire is chosen in the terms of the referendum',
  // the combat
  AggravatedDamagePending: 'the damage is aggravated',
  StrikeAggravatedDamagePending: "the opposing minion's strike inflicts aggravated damage on this vampire",
  GunStrikeDamagePending: 'the damage is from a gun strike',
  NonGunDamagePending: 'the damage is not from a gun strike',
  MeleeWeaponStrikeDamagePending: 'the damage is from a melee weapon strike',
  CombatBothMonsters: 'the combat is between two monsters',
  CombatMonsterVsMortal: 'the combat is between a monster and a mortal',
  CombatantFacesAggravatedStrike: 'an opposing minion attempts to inflict aggravated damage on the vampire',
  ChoosesStrikeFirst: 'this vampire would choose his or her strike first',
  HandStrikeInflicted: 'you successfully inflict damage from a hand strike',
  InflictedMoreThisRound: 'this minion successfully inflicted more damage than the opposing minion this round',
  InflictedThisRound: 'this vampire successfully inflicted damage on the opposing vampire this round',
  InitialStrike: 'it is the initial strike of the round',
  InitialStrikeIsOrMayBeThis: "the bearer's initial strike this round is or has been with this weapon",
  OpponentGoingToTorpor: 'the opposing vampire is going to torpor',
  OpponentJustLostToDamage: 'the opposing minion has just burned blood or life due to damage',
  OpponentMarkedForBlocks: 'that minion is the one chosen during your unlock phase',
  OpposingAllyBurned: 'the opposing ally is being burned',
  OpposingVampireBurned: 'the opposing vampire is being burned',
  OpposingStrikingWithRangedWeapon: 'the opposing minion strikes with a weapon that inflicts ranged damage',
  OwnCombatantDamagePending: 'the damage is taken by a member of this circle in combat',
  PreviousRoundLong: 'the range was long in the previous round',
  SameCircleAsOwnCombatant: 'another Blood Brother you control of the same circle is in combat',
  StrikingWeaponUsedBefore: 'not the first time the gun is used in this combat',
  StrikingWithGun: 'the strike is a gun strike',
  StrikingWithItsGun: 'the strike is with that gun',
  StrikingWithMeleeWeapon: "before resolution of a melee weapon's strike",
  StrikingWithSource: 'during the strike resolution of this strike',
  StrikingWithUnloadedGun: "before resolution of a gun's strike, with no ammo card used on the gun this combat",
  UsedWeaponThisRound: 'this vampire used a weapon this round',
  WeaponBurnedOpponent: "the opposing vampire is burned during this weapon's strike resolution",
  // the table, and what was before
  NoEdge: 'you do not have the Edge',
  PreyHasEdgeOrNoneHas: 'your prey controls the Edge or the Edge is uncontrolled',
  ControllersPreyHasMorePool: 'your prey has more pool than you do',
  PredatorMoreReadyMinions: 'your predator controls more ready minions than you',
  MoreThanTwoLeft: 'there are more than two Methuselahs left',
  PredatorAndPreyReadyVampires: 'more than one other Methuselah is in the game',
  ControlsOtherReadyUnlockedSameCircle: 'you control another ready unlocked Blood Brother of the same circle as this Blood Brother',
  ActiveIsAgainst: "it is the chosen Methuselah's unlock phase",
  BoonTargetActive: "it is that Methuselah's unlock phase",
  ActivePoxed: 'that Methuselah controls a minion with any pox counters',
  CardBecameRetainer: 'this card represents a retainer',
  CardUnlockedAtTurnStart: 'it was unlocked at the start of your turn',
  ChosenCardBearerNotYours: 'the minion with the chosen equipment has left your controlled region',
  CountersAtLeastHostBlood: 'the number of counters on this card equals or exceeds the amount of blood on the attached vampire',
  EnteredBeforeThisAction: 'during any action after the one in which this card was put in play',
  EnteredBeforeThisTurn: 'after the turn in which this card was put in play',
  HostControllerPutNoGehenna: 'you do not put a Gehenna card in play during your discard phase',
  ImbuedRecoveryGranted: 'an imbued in play lets any incapacitated imbued do this',
  InOwnMasterPhase: 'during your master phase',
  NoActionAnnouncedThisTurn: 'your minions attempted no actions in the current turn',
  NoCryptEmpty: "no Methuselah's crypt is empty",
  NoMasterCardPlayed: 'you did not play a master card from your hand this phase',
  NoMoreOnceReferendumFails: "no Veles' Hunt has failed or been canceled in this game",
  NoOptionalActionThisTurn: 'no non-mandatory actions have been performed this turn',
  NoOtherOwnAttemptedThisTurn: 'none of your other minions attempted any actions this turn',
  NotPlacedThisRound: 'not in the round it is put in play',
  OwnAshMinionCardBurnedSinceLastTurn: 'an ally or retainer has been burned from play since your last turn',
  OwnCopiesOutnumberOwnBlackHand: 'the number of thuggees you control is greater than the number of Black Hand vampires you control',
  StoreEmpty: 'there is no card on this card yet',
};
for (const k of Object.keys(SAYS)) Requirement[k] = T(SAYS[k]);
/* a Blood Brother of the same circle: `same: 'circle'` says it */
const BB = { kind: 'vampire', clans: ['Blood Brother'], same: 'circle' };
Object.assign(Requirement, {
  SameCircleAsActing: { by: { clans: ['Blood Brother'] }, if: { is: { who: 'actor', a: BB } } },
  SameCircleAsOwnCombatant: (v, c) => c.on !== 'play' ? NONE : { by: { clans: ['Blood Brother'] }, if: { count: { of: Object.assign({}, BB, { other: true, fight: true }, /^(Coordinate Attacks|Three's a Crowd)$/.test(c.card.name) ? { side: 'mine' } : {}), min: 1 } } },      // these two print 'another one you control'
  ControlsOtherReadyUnlockedSameCircle: { by: { clans: ['Blood Brother'] }, if: { count: { of: Object.assign({}, BB, { other: true, ready: true, locked: false, side: 'mine' }), min: 1 } } },
  ActorOfByCircle: by({ clans: ['Blood Brother'], same: 'circle' }), TargetSeatHasEdge: { if: { is: { who: 'target', a: { kind: 'seat', left: 'who has the Edge' } } } },
});
/* checks of their engine that no card prints: what the price, the window or the card itself says already; that what the text names, chooses or takes is there at all; that the one who plays it is able to */
('CardUnlocked HostBloodAtLeast HostConvictionAtLeast ActorBloodAtLeast PoolAtLeast LibraryAtLeast CryptNotEmpty DamagePending MasterPhaseActionLeft DiscardPhaseActionLeft ActorMayUseEquipment CanAttemptBlock NoBlockAttempt '
  + 'ActionCardToAsh ActionNotFailed ActorHasSuperior ActorMayBlockActing ActorMayEquipStored ActorStayedReady ActorUnprintedCircle AllyInAnyAsh AnarchCardInAshAndHand AshAtLeast AshHasAlly AshPickInAnyAsh BlackHandVampireInPlay BledCryptNotEmpty BledLibraryNotEmpty BledSeatInGame BleedTargetAshAtLeast '
  + 'BurnedAllyInAnyAsh CanAttemptBlockAnyone CanAttemptBlockLocked CardLocked ChosenCardInPlay ChosenInPlay ContestsACard ControlsCardWith ControlsLockedInfernal ControlsReadyOfSect ControlsReadyVampires CopiesInPlayAtLeast DiablerieStrikeRound DirectedHandNotEmpty EffectNormalDamagePending '
  + 'HandHas HandHasStoredCopy HandNotEmpty HostAttempting HostBloodAtLeastPlayedCost HostControllerPoolAtLeast HostInterceptWouldBeNeeded HostMayReact HostMayWake HostOutOfPlay LifeAtLeast LookedLibraryNotEmpty MinionInAnyAsh NoCombatEndsStrike NoGreatBeastControlled NoQueuedCombat NoSlaveInstead NoSlaveTookCombat '
  + 'NotActingMethuselah NotContinued NotInDamageResolution OutOfTurnMasterLeft OwnActionCardToAsh OwnAshHas OwnAshNotEmpty OwnAshVampire OwnReadyClanWithBlood OwnUncontrolledVampire PoliticalCardToAsh PreyAshAnyNotEmpty PreyAshHasPair PreyAshNotEmpty PreyHasUncontrolled PreySlotAffordable PreyUncontrolledHasBlood '
  + 'SourceHeldWhenBlocking StoreNotEmpty UncontrolledAtLeast UniqueVampireInAnyAsh').split(' ').forEach(k => { Requirement[k] = NONE; });

Object.assign(Requirement, {
  MasterCardPlayed: IF({ played: 'a master card' }),
  BleedAgainstHostController: is('target', { kind: 'seat', side: 'bearer' }),                               // 'during a bleed action against the controller of the attached minion'
  BothCombatantsOthersVampires: count({ kind: 'vampire', side: 'others', fight: true }, { min: 2 }),       // 'to end a combat involving two vampires controlled by other Methuselahs'
  OwnCombatantVampire: count({ kind: 'vampire', side: 'mine', other: true, fight: true }, { min: 1 }),
  OwnCombatantsOpponentReady: is('foe', { ready: true }),
  ControllerControlsHost: is('bearer', { side: 'mine' }),
});
Requirement.NotOwnTurn = (v, c) => c.on === 'use' || c.actor !== 'Methuselah' ? { whose: 'others' } : NONE;                             // 'not usable during your own turn' (Power of All), 'any other Methuselah\'s unlock phase' (Shahid); a master says it with 'out-of-turn'

/* ---- a disjunction ---- each alternative is read by the same rows. When all of them speak of one thing (the one who plays it, one minion, the kind of action, the card played) that is said; else
   it is one condition in the card's words, and a card that is not on the list below counts as a word without a row */
const PRINTED = {
  'Protected District': 'during a bleed action against you or during the polling step of a political action', Rebel: 'they block a titled vampire or a political action', Champion: 'the action is directed at you or an imbued controlled by any player',
  'Touch of Pain': 'a bleed against you is successful or a referendum passes', 'Familial Bond': 'the action is directed at another Laibon you control or is a bleed against you',
  'Draught of the Soul': 'this acting vampire burns another vampire', 'Genina, The Red Poet': 'the action is a diablerie or undirected' };
function readAlts(group, v, c){   // -> [{ f: filters, q: conditions, odd }]
  const was = c.L, out = v.map(list => { const q = { f: {}, q: [], odd: false }; c.L = { on: 'cond' }; for (const x of [].concat(list)){ const p = D().row('who', group, x, c), F = p && (p.by || p.aim); if (!p || p.more || p.who || p.when || p.whose || p.there || p.lim || p.price || p._fx || p.fx) q.odd = true; if (F) for (const k of Object.keys(F)) q.f[k] = Array.isArray(q.f[k]) && Array.isArray(F[k]) ? q.f[k].concat(F[k]) : F[k]; if (p && p.if) q.q.push(...[].concat(p.if)); } return q; });
  c.L = was; return out;
}
const J = v => JSON.stringify(v);
/* 'a Tremere or a Tremere antitribu' is one list; an alternative that says no more than another one is dropped */
function anyOf(list){
  const L = list.filter((a, i) => !list.some((b, j) => j !== i && Object.keys(b).every(k => J(a[k]) === J(b[k])) && (Object.keys(b).length < Object.keys(a).length || j < i)));
  if (L.length === 1) return L[0]; const k = Object.keys(L[0])[0]; return L.every(a => Object.keys(a).length === 1 && Array.isArray(a[k]) && /^(clans|sects|titles|breeds)$/.test(k)) ? { [k]: [].concat(...L.map(a => a[k])) } : { any: L };
}
function orWords(L){ const W = L.map(s => s.split(' ')); let n = 0; while (W.every(w => w.length > n + 1 && w[n] === W[0][n])) n++; return W[0].slice(0, n).concat(orList(W.map(w => w.slice(n).join(' ')))).join(' '); }      // 'a card requiring Chimerstry [chi] or Obfuscate [obf]'
function either(v, c){
  if (c.card.name === 'Agate Talisman') return { there: { one: { kind: 'vampire' }, of: 'card' } };      // 'A vampire can have only one Agate Talisman.'
  if (c.card.name === 'Resilient Mind' && v.length > 4) return IF({ played: 'an action or combat card' });
  if (PRINTED[c.card.name]) return T(PRINTED[c.card.name]);
  const A = readAlts('Requirement', v, c), only = k => A.every(a => !Object.keys(a.f).length && a.q.length === 1 && a.q[0][k] !== undefined); if (A.some(a => a.odd)) return null;
  if (A.every(a => !a.q.length)) return by(anyOf(A.map(a => a.f)))(null, c);
  if (A.every(a => !Object.keys(a.f).length && a.q.length && a.q.every(q => q.is && q.is.who === A[0].q[0].is.who))) return is(A[0].q[0].is.who, anyOf(A.map(a => Object.assign({}, ...a.q.map(q => q.is.a)))));
  if (only('at')) return IF({ at: A.some(a => (a.q[0].at || {}).kind === 'card') ? A.find(a => a.q[0].at.kind === 'card').q[0].at : anyOf(A.map(a => a.q[0].at)) });      // 'a card you control' has the minions in it
  if (only('act')) return IF({ act: [].concat(...A.map(a => a.q[0].act)) }); if (only('played')) return IF({ played: orWords(A.map(a => a.q[0].played)) }); if (only('text')) return T(orWords(A.map(a => a.q[0].text)));
  return null;
}

/* ---- what is chosen ---- `aim`. A row that names what a card lies on adds to what stands there already */
const aim = f => (v, c) => ({ aim: of(v, f) });
const left = (t, f) => v => ({ aim: Object.assign({}, f, { left: of(v, t) }) });
const lies = f => (v, c) => { const a = (c.L.aim || {}).on, F = of(v, f); if (F === 'self') return { aim: { on: F, side: 'mine' } }; let q = Object.assign({}, a && a !== 'self' ? a : {}); if (F.any && q.kind === 'vampire' && F.any.some(x => x.younger)) q.younger = true; else if (F.any){ delete q.kind; Object.assign(q, F); } else { Object.assign(q, F, q.kind && q.kind !== 'minion' ? { kind: q.kind } : {}); if (!q.any && !q.kind) q.kind = 'minion'; if (q.any) delete q.kind; }
  return { aim: Object.assign({ on: q }, F.side ? { side: F.side } : {}) }; };      // 'on a vampire' and 'on an ally or younger vampire' together: a younger vampire
const Filter = {
  // what it is
  TargetVampire: aim({ kind: 'vampire' }),
  TargetAlly: aim({ kind: 'ally' }),
  TargetImbued: aim({ kind: 'imbued' }),
  TargetMonster: left('that is a monster'),
  TargetAllyOf: aim(v => ({ kind: 'ally', breeds: low(v) })),
  TargetAllyNotOf: aim(v => ({ kind: 'ally', notwords: low(v) })),
  TargetSubtypeNotIn: aim(v => ({ notwords: low(v) })),
  TargetAllyCard: aim(v => Object.assign({}, cardF(v), { kind: 'ally' })),
  TargetClan: aim(v => ({ clans: [v] })),
  ActorClan: aim(v => ({ clans: [v] })),
  TargetNotOfClan: (v, c) => ({ aim: (((mode(c) || {}).target || {}).filter || []).includes('TargetVampire') ? { notclans: [v] } : { none: [{ kind: 'vampire', clans: [v] }] } }),      // 'any minion, not a Nosferatu': an ally may be chosen
  TargetClanNotIn: aim(v => ({ notclans: [].concat(v) })),
  TargetSect: aim(v => ({ sects: sects(v) })),
  ActorSectIn: aim(v => ({ sects: sects(v) })),
  TargetSectNot: aim(v => ({ notsects: sects(v) })),
  TargetAnarch: aim({ sects: ['Anarch'] }),
  TargetTitleIn: aim(titleBy),
  ActorTitleIn: aim(titleBy),
  TargetTitleNotIn: aim(noTitle),
  ActorTitleNotIn: aim(noTitle),
  TargetUntitled: aim({ titled: false }),
  TargetTitle: aim(v => ({ titles: [title(head(v))], left: 'of ' + load(v) })),                         // 'the Prince of New York'
  TargetTitleContested: left('with a contested title'),
  TargetFollowsPath: aim(v => ({ kind: 'vampire', path: v })),
  TargetFollowsNoPath: { there: { one: { kind: 'vampire' }, of: 'path' } },                             // 'A vampire can have only one path.'
  TargetDiscipline: aim(v => ({ disc: v })),
  TargetNotSuperior: aim(v => ({ none: [{ kind: 'vampire', disc: v.toUpperCase() }] })),              // 'Cannot be put on a vampire with superior Oblivion [OBL].'
  TargetCapacityAtLeast: aim(v => ({ min: v })),
  TargetCapacityAtMost: aim(v => ({ max: v })),
  TargetAllyOrCapacityAtMost: aim(allyOrCap),
  Younger: aim({ younger: true, kind: 'vampire' }),
  YoungerThanPlayer: aim({ younger: true, kind: 'vampire' }),
  YoungerThanHost: aim({ younger: true, kind: 'vampire' }),
  TargetOlder: aim({ older: true, kind: 'vampire' }),
  NotOlderThanPlayer: aim({ none: [{ kind: 'vampire', older: true }] }),
  AllyOrYounger: aim(ALLY_OR_YOUNGER),
  SameClanAsActor: aim({ same: 'clan' }),
  SameClanAsPlayer: aim({ same: 'clan' }),
  SameSectAsActor: aim({ same: 'sect' }),
  SameSectAsPlayer: aim({ same: 'sect' }),
  ActorAndTargetSect: left(v => 'if this vampire is ' + v, { sects: ['Laibon'] }),                      // 'If this vampire is Laibon, you may choose younger Laibon regardless of clan.'
  TargetSameCircle: aim({ clans: ['Blood Brother'], other: true, same: 'circle' }),
  TargetCirclelessBloodBrother: aim({ clans: ['Blood Brother'], same: 'circle' }),
  TargetBlackHand: aim({ words: ['Black Hand'] }),
  ActorBlackHand: aim({ words: ['Black Hand'] }),
  TargetNotBlackHand: aim({ notwords: ['Black Hand'] }),
  ActorNotBlackHand: aim({ notwords: ['Black Hand'] }),
  TargetNotSeraph: aim({ notwords: ['Seraph'] }),
  TargetInfernal: aim({ words: ['infernal'] }),
  TargetNotInfernal: aim({ notwords: ['infernal'] }),
  TargetRedList: aim({ words: ['Red List'] }),
  TargetNotRedList: aim({ notwords: ['Red List'] }),
  TargetScarce: aim({ words: ['scarce'] }),
  ActorSlave: aim({ words: ['slave'] }),
  TargetSlave: aim({ words: ['slave'] }),
  TargetSlaveOfActorClan: left("enslaved to this vampire's clan", { words: ['slave'] }),
  TargetMithraic: left('Mithras or a Mithraic Mysteries member'),
  TargetUniqueMinion: aim({ unique: true }),
  TargetUnique: aim({ unique: true }),
  TargetNotNamed: aim(v => ({ none: [{ named: v }] })),
  // whose
  Controlled: aim({ side: 'mine' }),
  TargetSelf: aim({ side: 'mine' }),
  NotControlled: (v, c) => (c.L.aim || {}).side && c.L.aim.side !== 'mine' ? NONE : { aim: { side: 'others' } },      // the prey's are others' already
  NotSelf: (v, c) => (c.L.aim || {}).side ? NONE : { aim: { side: 'others' } },
  ControlledByPrey: aim({ side: 'prey' }),
  CardControlledByPrey: aim({ side: 'prey' }),
  TargetPrey: aim({ side: 'prey' }),
  NotPrey: aim({ notside: 'prey' }),
  ControlledByPredator: aim({ side: 'predator' }),
  TargetPredator: aim({ side: 'predator' }),
  TargetNotOfPredator: aim({ notside: 'predator' }),
  ControlledByPredatorOrPrey: aim({ side: 'beside' }),
  CardControlledByPredatorOrPrey: aim({ side: 'beside' }),
  TargetPredatorOrPrey: aim({ side: 'beside' }),
  PredatorsPredator: left("your predator's predator"),
  ControlledByDirectedSeat: aim({ side: 'target' }),
  ControlledByActive: aim({ side: 'whose' }),
  TargetNotOfActingController: aim({ notside: 'actor' }),
  TargetNotOfOpposingController: left("controlled by a Methuselah other than the opposing vampire's controller"),
  TargetControllerPoolAtMost: left(v => 'controlled by a Methuselah with ' + v + ' or fewer pool'),
  TargetAtActionsEnd: left('controlled by the target of the action (or by your predator or prey if the action is undirected)'),
  CardControllerMoreLocations: left('controlled by a Methuselah who controls more locations than you do', { side: 'others' }),
  // which one
  OtherThanActor: aim({ other: true }),
  OtherThanPlayer: aim({ other: true }),
  NotHost: aim({ other: true }),
  NotFirstChosen: aim({ other: true }),
  TargetIsHost: aim({ bearer: true }),
  TargetOtherCopy: (v, c) => ({ aim: { kind: 'ally', named: c.card.name, other: true } }),
  TargetOtherCopyControlled: (v, c) => ({ aim: { kind: 'ally', named: c.card.name, other: true, side: 'mine' } }),
  TargetIsActing: aim({ acting: true }),
  TargetNotActing: aim({ none: [{ acting: true }] }),
  TargetNotAttempting: aim({ other: true }),
  TargetIsBlocker: left('the blocking minion'),
  TargetNotBlocker: left('other than the blocking minion'),
  TargetFoughtPlayer: aim({ foe: true }),
  TargetOpposingSecond: left('fighting beside the opposing minion'),
  TargetChosenByHostThisTurn: aim({ _is: 'chosen' }),                                                  // nobody chooses any more: defs.js lets the effects reach it by its name
  TargetMarkedThisTurn: aim({ _is: 'chosen' }),
  // in what state
  ActorReady: aim({ ready: true }),
  TargetLocked: aim({ locked: true }),
  TargetUnlocked: aim({ locked: false }),
  TargetInTorpor: aim({ torpor: true }),
  TargetIncapacitated: left('incapacitated', { kind: 'imbued' }),
  TargetCombatant: aim({ fight: true }),
  TargetInCombatWithDamage: (v, c) => aim(((mode(c) || {}).target || {}).kind === 'Card' ? { kind: 'retainer', fight: true } : { fight: true })(v, c),
  TargetInCombatWithNormalDamage: aim({ fight: true }),
  BloodAtLeast: (v, c) => c.card.name === 'Palace Hunting Ground' ? { aim: { minBlood: v } } : NONE,      // 'Not usable to move a blood to a Guruhi with no blood'; elsewhere the blood is what is taken
  BloodAtMost: aim(v => ({ maxBlood: v })),
  TargetBelowCapacity: left('who is not at full capacity'),
  TargetAllyHurt: (v, c) => /^(Sri Sansa|Mobile HQ)/.test(c.card.name) ? { aim: { kind: 'ally' } } : { aim: { kind: 'ally', left: c.card.name === "Rayzeel's Song" ? 'that has fewer life than his or her starting amount' : 'who has fewer life than ' + (c.card.name === 'Vagabond Mystic' ? 'its' : 'their') + ' starting life' } },      // these two print a cap: 'not to exceed their starting life'
  TargetHoldsAtLeast: aim(v => ({ has: [{ named: held(v[0]), n: v[1] }] })),
  TargetConvictionAtLeast: aim(v => ({ has: [{ named: 'conviction', n: v }] })),
  TargetCorrupted: left('with any corruption counters'),
  TargetHasYourCorruption: left('with any of your corruption counters'),
  TargetHostage: left('with any hostage counters'),
  TargetHasOathFromActor: left('with an oath counter from this vampire'),
  TargetCapacityBelowCounters: (v, c) => ({ aim: { left: c.card.name === 'Grand Temple of Set' ? 'with capacity less than X' : 'with capacity less than the number of counters on this card' } }),
  TargetCapacityBelowX: left('with capacity less than X', { kind: 'vampire' }),
  TargetCapacityAtMostTwiceHeld: left('with capacity or cost 2X or less'),
  TargetCapacityAtMostActorTimes: left('no more than twice his capacity'),
  TargetBloodAtMostCounters: left('with no more blood than the number of counters on this card'),
  TargetAboutToEnterCombat: left('who is about to enter combat'),
  TargetControlAboutToChange: left('whose control is about to change'),
  TargetGoingToTorpor: left('who is going into torpor'),
  TargetAllyWouldBurn: left('that would be burned in combat', { kind: 'ally' }),
  TargetFacesAggravatedStrike: left('on whom an opposing minion attempts to inflict aggravated damage'),
  TargetHuntedToBurn: (v, c) => c.actor === 'HuntedVampire' ? { aim: { _is: 'self' }, if: { text: 'a blood hunt referendum passes and would burn this vampire' } } : { aim: { left: 'on whom a blood hunt is called' } },
  TargetStolenByAction: left('that the action steals'),
  TargetIsActionTargetNeedingIntercept: left('targeted by a directed action'),
  TargetStrikeRequiresDiscipline: left(v => 'whose strike requires ' + dis(v)),
  TargetLacksActorSuperior: left('without the superior version of the Discipline'),
  TargetCouldTakeAction: left('who could take that action'),
  // what he has done, and since when
  TargetActedSuccessfully: left('who has performed a successful action this turn'),
  TargetDiablerieSinceYourLastTurn: left('who has committed diablerie since your last turn', { kind: 'vampire' }),
  TargetDiablerizedActorClanSinceYourLastTurn: left('who has diablerized a vampire of the same clan as this acting vampire since your last turn', { kind: 'vampire' }),
  TargetBurnedYourVampireSinceYourLastTurn: left('who has burned one of your non-Red List vampires since your last turn'),
  TargetBledSinceYourLastTurn: (v, c) => ({ aim: { left: c.card.name === 'Retribution' ? 'who successfully bled you for more than 1 pool since your last turn' : 'who has successfully bled ' + (v.against_you ? 'you ' : '') + (v.min > 1 ? 'for ' + v.min + ' or more pool ' : '') + 'since your last turn' } }),
  TargetMarkedByHost: left('who successfully hunted this turn while this vampire was ready and unlocked', { kind: 'vampire' }),
  TargetTookBloodFromActor: left('who gains blood from a Taste of Vitae or steals blood from this vampire'),
  EquippedOffActionLabeled: left('who successfully equipped with a vehicle from your hand'),
  TargetCastVotes: left('who cast any votes in the most recent referendum'),
  HasCastVotes: left('who has cast votes or ballots in this referendum', { kind: 'vampire' }),
  TargetEnteredSinceYourLastTurn: left('that has been put into play since your last turn'),
  TargetEnteredSinceYourLastMinionPhase: (v, c) => ({ aim: { left: c.card.name === 'Chameleon' ? 'who entered play since your last minion phase' : 'whom you have just moved from your uncontrolled region to your ready region' } }),
  TargetEnteredInYourLastInfluencePhase: (v, c) => ({ aim: { left: 'who ' + (c.card.name === 'Paragon' ? 'was moved into' : 'entered') + ' your ready region during your last influence phase' } }),
  TargetInfluencedSinceYourLastTurn: left("who was moved to the ready region in any Methuselah's influence phase since your last turn"),
  TargetNeverContested: left('that has not been contested'),
  TargetWouldNotContest: left('who would not contest a card in play'),
  TargetCopyControlledByOther: left('a copy of whom another Methuselah controls'),
  // a Methuselah
  TargetPoolMoreThanYours: left('who has more pool than you'),
  TargetSeatHasEdge: left('who has the Edge'),
  TargetSeatHasEdgeAsDeclared: left('who has the Edge'),
  TargetSeatOusting: left('who is being ousted'),
  TargetSeatLostTitled: left('whose ready titled vampire is burned or sent to torpor'),
  TargetSeatContestsWithYou: left(v => 'who is contesting a ' + (v.vampire_only ? 'vampire' : 'card') + ' with you'),
  TargetSeatFailedBleedSinceYourLastTurn: left('who has attempted an unsuccessful bleeding action since your last turn'),
  // a card
  TargetCard: (v, c) => { const F = cardF(v), was = (c.L.aim || {}).kind; if (!F) return null; if (F.any && was === 'card') delete c.L.aim.kind; if (F.kind === 'card' && was && was !== 'card') delete F.kind; return { aim: F }; },
  TargetCardNot: v => { const F = cardF(v); return F ? { aim: { none: [F] } } : null; },
  TargetWeapon: aim({ kind: 'equipment', words: ['weapon'] }),
  TargetWeaponSeizable: left(v => 'that costs more than ' + v.pool_above + ' pool or inflicts (with a regular strike) aggravated damage or more than ' + v.damage_above + ' damage', { kind: 'equipment', words: ['weapon'] }),
  WeaponFreeThisRound: left('not used by the employing minion or another retainer that round', { kind: 'equipment', words: ['weapon'] }),
  TargetCardPlayedByOther: left('played by another Methuselah'),
  TargetUsesCounters: left('that uses counters'),
  TargetCardCountersAtLeast: left('with a counter'),
  TargetDisciplineNotSuperiorOnActor: left('of a Discipline this vampire does not have at the superior level'),
  TargetOnActor: lies('self'),
  TargetOnOpposingCombatant: lies({ foe: true }),
  TargetOnActing: lies({ acting: true }),
  TargetOnVampire: lies({ kind: 'vampire' }),
  TargetOnAlly: lies({ kind: 'ally' }),
  TargetOnAllyOrYounger: lies(ALLY_OR_YOUNGER),
  TargetOnClan: lies(v => ({ clans: [v] })),
  TargetOnSameCircle: lies({ clans: ['Blood Brother'], other: true, same: 'circle' }),
  TargetOnMinionNotOfSect: lies(v => ({ notsects: [v] })),
  TargetOnReadyMinion: lies({ ready: true }),
  TargetOnLockedMinion: lies({ locked: true }),
  TargetOnTorpidVampire: lies({ kind: 'vampire', torpor: true }),
  TargetOnOwnMinion: lies({ side: 'mine' }),
  TargetOnPreyMinion: lies({ kind: 'minion', side: 'prey' }),
  TargetOnPredatorOrPreyMinion: lies({ kind: 'minion', side: 'beside' }),
  // how many, and only one of a kind
  NotHuntingGroundFed: { lim: { n: 1, per: 'turn', by: 'minion', of: 'word' } },
  TargetWithout: (v, c) => onlyOne(v, c, 'minion', (((mode(c) || {}).target || {}).filter || []).filter(r => head(r) === 'TargetWithout')),
  SlotWithout: v => ({ there: { one: { kind: 'minion' }, of: held({ Named: v }) } }),
  TargetCardWithout: (v, c) => ({ there: { one: { kind: (c.L.aim || {}).kind || 'card' }, of: v } }),
  AnyOf: (v, c) => { const A = readAlts('Filter', v, c), was = (c.L.aim || {}).kind; if (A.some(a => a.odd || a.q.length)) return null; const F = anyOf(A.map(a => a.f.kind || a.f.any || !was || was === 'card' ? a.f : Object.assign({ kind: was }, a.f))); if (F.any && c.L.aim) delete c.L.aim.kind; return { aim: F }; },      // no kind beside `any` (3.5): each of them says its own
};
/* checks of their engine: that the one named can do or hold it, that there is something to take */
'NotActingController ActorMayHoldTarget CanAttemptBlock CanSaveTarget NotAbstaining NotGehennaImmune TargetAshAtLeast TargetAshHasLibraryCard TargetBloodHuntable TargetConvictionUnplayed TargetCounterRoom TargetCryptNotEmpty TargetHasNoCardInPlay TargetHasUncontrolled TargetHoldsActionEquipment TargetLibraryNotEmpty TargetTakesContracts TargetUnmerged TargetWeaponStrikeUsable'
  .split(' ').forEach(k => { Filter[k] = NONE; });

/* ---- what a play makes somebody choose or pay beside its target ---- a minion or a card picked from an ash heap or an uncontrolled region is the line's `aim` when it has no other; a pick beside
   a target is `more`, unless it is said here or by the effect that takes it. An amount that is chosen within bounds ('2 to 5 blood', 'up to 3 cards') goes to defs.js in `_x` */
function filters(list, c){   // their filters one by one, as one filter of ours; { F, more }
  const was = c.L, q = { F: { kind: 'minion' }, more: false }; for (const x of [].concat(list || [])){ c.L = { on: 'cond', aim: q.F }; const p = D().row('who', 'Filter', x, c); if (!p || p.more || p.there || p.lim || p.if) q.more = true; if (p && p.aim) q.F = Object.assign({}, q.F, p.aim); }
  c.L = was; if (q.F.any) delete q.F.kind; return q;
}
const alone = f => (v, c) => (mode(c) || {}).target ? MORE : { aim: of(v, f) }, partly = p => Object.assign({}, p, MORE), beside = (f, w) => (v, c) => (mode(c) || {}).target ? w.test(effects(c).join()) ? NONE : MORE : { aim: of(v, f) };      // `beside`: where there is a target, those effects name the pick themselves
const HIRED = { any: [{ kind: 'ally' }, { kind: 'retainer' }] }, SINCE = 'that has been burned from play since your last turn', ash = (F, side) => Object.assign({}, F, { where: 'ash' }, side ? { side } : {}), away = { do: 'put', of: 'aim', from: 'ash', to: 'game' };
const circle = o => Object.assign({ clans: ['Blood Brother'], side: 'mine', ready: true }, o);
const HEAP = {   // what an ash heap is searched for
  Mortal: Object.assign({ breeds: ['mortal'] }, HIRED), Vampire: { kind: 'vampire' }, MinionOrRetainer: { any: [{ kind: 'minion' }, { kind: 'retainer' }] }, NonUniqueEquipment: { kind: 'equipment', unique: false }, BurnedSinceYourLastTurn: { any: [{ kind: 'minion' }, { kind: 'retainer' }], left: 'who was burned from play since your last turn' },
  OthersMinionBurnedSinceYourLastTurn: { kind: 'minion', left: 'that was controlled by another Methuselah and has been burned since your last turn' } };
const upTo = v => Object.assign(v.min > 1 ? { from: v.min } : {}, { upTo: v.max >= 255 ? 'any' : v.max });
/* 'You can lock this card to discard a card': where nothing else comes of it the discard is what it does, and no price */
const PAID = /^(LockSelf|SpendMasterPhaseAction|SpendDiscardPhaseAction|HostBurnBlood)$/, STORED = /^(StorePicked|SwapPicked)/;
const Terms = {
  // X, and what it is
  XBlood: (v, c) => ({ price: c.on === 'use' ? { blood: 'X' } : { x: 'blood' } }),                       // on a play line `x` names the coin of the printed X; what a card in play costs to use is written out
  XPool: (v, c) => ({ price: c.on === 'use' ? { pool: 'X' } : { x: 'pool' } }),
  XConvictions: { price: { x: 'conv' } },
  XCounters: { price: { counter: 'X' } },
  XCountersAboveTargetCapacity: { price: { counter: 'X' } },
  XBloodIn: v => ({ price: { x: 'blood', xIs: Array.from({ length: v.max - v.min + 1 }, (_, i) => v.min + i).join(', ').replace(/, (\d+)$/, ' or $1') } }),
  XPoolUpTo: v => ({ price: { pool: { upTo: v } } }),
  XBloodWithinHand: { price: { x: 'blood' } },                                                  // and as many cards discarded at random
  CopiesControlled: { price: { xIs: 'the number of copies of this card you control' } },
  NamePlayedThisCombat: { price: { xIs: 'the number of copies of this card already played this combat' } },
  TargetCapacity: { price: { xIs: "the chosen vampire's capacity" } },
  OwnReadyUnlockedOfClan: v => ({ price: { xIs: 'the number of ready unlocked ' + (v === 'Daughter of Cacophony' ? 'Daughters of Cacophony' : v) + ' you control' } }),
  ActorGain: NONE,                                                                                      // 'the same amount of blood': the effect says it
  UpToMargin: NONE,                                                                                     // the effect reads it

  // an amount within bounds: defs.js writes it where the line's effects have an X
  Count: (v, c) => /ActingControllerDiscardsAtRandom/.test(effects(c).join()) ? NONE : { _x: upTo(v) },       // that effect says 'can discard 1' itself
  BloodRange: v => ({ _x: upTo(v) }),
  UpToTargetBlood: { _x: { upTo: 'any' } },
  LifeFromTarget: { _x: { upTo: 'any' } },                                                      // 'not to exceed its starting life'
  XHandCardsUpTo: v => ({ _x: { upTo: v } }),

  // cards from the hand
  Discard: (v, c) => { const F = v.of === 'Any' ? null : cardF(v.of), E = effects(c); if (E.some(e => STORED.test(e))) return NONE; if (E.every(e => PAID.test(e))) return { fx: Object.assign({ do: 'discard', n: v.n }, F ? { of: F } : {}) }; return { price: Object.assign({ discard: v.n }, F ? { discardOf: F } : {}) }; },
  DiscardAny: v => ({ price: { x: null, xIs: 'the number of cards you discard', discardOf: cardF(v.of) } }),
  DiscardSameName: v => ({ price: { discard: v, discardOf: { left: 'copies of the same card' } } }),
  EquipFromHand: NONE, EmployFromHand: NONE, EmployFromHandIgnoring: NONE, RecruitOrEmployFromHand: NONE, // the effect says which card
  DirectedHandCard: { fx: [{ do: 'show', of: 'hand', from: 'target' }, { do: 'discard', n: 1, of: 'a card of your choice', to: 'target' }] },
  ActingHandCard: v => ({ fx: [{ do: 'show', of: 'hand', from: { kind: 'seat', side: 'actor' } }, { do: 'discard', n: 1, of: cardF(v), to: { kind: 'seat', side: 'actor' } }] }),

  // cards and minions from an ash heap
  AnyAshAlly: alone(ash({ kind: 'ally' })),
  AnyAshBurnedAlly: alone(ash({ kind: 'ally', left: 'who was burned from play' })),
  AnyAshPick: (v, c) => { const w = head(v), F = HEAP[w] || (w === 'BurnedSinceYourLastTurnOf' ? { kind: KIND_OF[load(v)], left: SINCE } : w === 'OthersNonLocationEquipment' ? Object.assign({ kind: 'equipment', notwords: ['location'], side: 'others' }, load(v).unique ? {} : { unique: false }) : null); return F ? alone(ash(F))(v, c) : null; },
  AnyAshUniqueVampireWithBlood: { aim: ash({ kind: 'vampire', unique: true }) },
  AshCard: alone(ash({ kind: 'card' }, 'mine')),
  AshCards: v => ({ aim: ash({ kind: 'card', n: v }, 'mine') }),
  OwnAshVampire: (v, c) => effects(c).every(e => PAID.test(e)) ? { aim: ash({ kind: 'vampire' }, 'mine'), fx: { do: 'put', of: 'aim', from: 'ash', to: 'crypt', place: 'top' } } : { aim: ash({ kind: 'vampire' }, 'mine') },      // Gaspare Giovanni: to the top of it
  OwnAshBurnedVampire: v => ({ aim: ash({ kind: 'vampire', disc: v.superior, left: 'with all of these, who was burned from play' }, 'mine') }),
  OwnAshMinionCardBurnedSinceLastTurn: { aim: ash(Object.assign({ left: SINCE }, HIRED), 'mine') },
  PreyAshCard: { aim: ash({ kind: 'card' }, 'prey') },
  PreyAshPair: { aim: ash({ kind: 'card', n: 2, left: 'copies of the same card' }, 'prey') },
  OthersAshReferendum: partly({ aim: ash({ kind: 'card', words: ['political action'] }, 'others') }),
  CombatPlayedAshCard: { aim: ash({ kind: 'card', left: 'this vampire played during that combat' }, 'mine'), fx: { do: 'put', of: 'aim', from: 'ash', to: 'hand' } },
  ActionCombatPlayedAshCard: { aim: ash({ kind: 'card', words: ['combat'], left: 'this vampire played during that action' }, 'mine'), fx: { do: 'put', of: 'aim', from: 'ash', to: 'library', place: 'top' } },      // Henry Taylor: to the top of it
  RemoveFromAnyAsh: v => ({ aim: ash(cardF(v.of)), fx: Object.assign({ n: 'X' }, away) }),              // 'remove X political action cards in any ash heaps from the game to get +X votes'
  RemoveFromPreyAsh: v => ({ aim: ash(cardF(v.of), 'prey'), fx: away }),
  XOwnAshCards: v => ({ aim: ash(cardF(v), 'mine') }),

  // more minions than one, and those in an uncontrolled region
  OptionalSecondTarget: v => ({ aim: { n: 2, left: 'up to two' + (v.same_controller ? ', controlled by a single Methuselah' : '') } }),
  SecondTarget: v => ({ aim: Object.assign({ n: 2 }, v.paired ? { left: 'of the same clan as each other and controlled by the same Methuselah' } : {}) }),
  OwnAllyOfSubtype: { aim: { n: 2, left: 'up to two' } },
  OwnOtherMinionsUpTo: v => ({ aim: { kind: 'minion', side: 'mine', other: true, n: { upTo: v } } }),
  MinionPicks: (v, c) => { const q = filters(v.filter, c), F = Object.assign({}, q.F, v.min !== v.max ? { n: { from: v.min, upTo: v.max < 255 ? v.max : 'any' } } : v.max > 1 ? { n: v.max } : {}); return Object.assign({ aim: F }, q.more ? MORE : {}); },
  XMinionPicks: (v, c) => { const F = filters(v.filter, c).F; return v.extra || v.fewer ? partly({ aim: Object.assign({}, F, { left: 'X' + (v.extra ? '+' + v.extra : '-' + v.fewer) + ' of them' }) }) : { aim: Object.assign({}, F, { n: 'X' }) }; },
  CommandPicks: partly({ aim: { kind: 'vampire', where: 'uncontrolled', side: 'mine', younger: true } }),
  CirclePicks: (v, c) => (mode(c) || {}).target ? MORE : { aim: Object.assign(circle({ same: 'circle', n: c.card.name === 'Free Fight' ? { upTo: 'any' } : 'X' }), v === 'OthersUnlocked' ? { other: true, locked: false } : /SelfIncluded$/.test(v) ? { left: 'this vampire among them' } : { other: true }, /^WithBlood/.test(v) ? { minBlood: 1 } : {}) },
  PreySlot: beside({ kind: 'minion', where: 'uncontrolled', side: 'prey' }, /UncontrolledSourceBloodToTarget/),
  UncontrolledSourceAny: beside({ kind: 'minion', where: 'uncontrolled' }, /UncontrolledSourceBloodToTarget/),
  OwnUncontrolled: beside({ kind: 'vampire', where: 'uncontrolled', side: 'mine' }, /BloodToPickedUncontrolled|PickedUncontrolledToReady/),
  VampireToHoldTarget: v => ({ fx: { do: 'put', of: 'aim', to: v.anyone ? { kind: 'vampire', ready: true } : { kind: 'vampire', side: 'mine', other: true } } }),      // Jayne Jonestown · Luciano Carvalho

  // cards in play
  OwnContestedCard: { aim: { kind: 'card', left: 'you are contesting with another Methuselah' } },
  AnyVampireOfClan: v => ({ aim2: { kind: 'vampire', clans: [v] } }), AnyBlackHandVampire: { aim2: { kind: 'vampire', words: ['Black Hand'] } },      // 'choose any Samedi and put this card on any minion'
  // the effect of the line says what is picked, and what comes of it
  OwnOfClan: NONE, BoonPool: NONE, HandCards: NONE, XAnimalsInHand: NONE, XUnlockedHeld: NONE, XHeldForTarget: NONE, CardDestination: NONE, HoldCardOfTarget: NONE, OtherOwnReadySuperiorDiscipline: NONE,
  BurnNamedInPlay: NONE,                                                                                // the effect says which
};
/* choices and amounts that no key says: the line stays marked, and its sentence is shown */
const pick = (of, more) => Object.assign({ pick: { of } }, more ? { more: true } : {});               // what the player chooses that is no card and nobody; `more` where the card says which ones may be chosen
Object.assign(Terms, { AnyDiscipline: pick('discipline'), Discipline: pick('discipline'), SuperiorDiscipline: pick('discipline', true), InferiorDiscipline: pick('discipline', true), ActorSuperiorDiscipline: pick('discipline', true),
  Clan: pick('clan'), ChooseYoungerClan: pick('clan'), AnyCardName: pick('name'), NameInPlayOrAsh: pick('name', true) });
'XHandCards XPointsAmongMinions XBloodToOneAboveIntercept NamedReferendum TauntPair OwnContestedVampire StrikeFromHand'.split(' ').forEach(k => { Terms[k] = MORE; });

module.exports = { Requirement, Filter, Terms, cardF, filters };
