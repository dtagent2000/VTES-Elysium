'use strict';
/* cards/words-holds.js -- what is true while a card lies in play, and what stands inside a wrapper, in part A's words. One word a row, read by cards/defs.js
   (its header says what a patch may hold). Groups:
     Layer      what a card in play changes: a line of its own, or a list of them
     Stat       what a vampire's own text says: `c.n` is the number, `c.toWhom` whom it is for (Itself, Opponent, Others, OthersControlled); it is the line itself
     Strike     a strike to choose
     BlockRider, Lasting, RefEffect, Term, CardFilter   what stands inside IfBlocks / InResultingCombat, ActorLasting, CallReferendum, and a filter of cards (`aim`)
   A row of Layer and Stat is made with one of three makers, and each says which kind of line it is (part A, 1 and 4):
     hold(fx, if ...)                     true as long as it lies there: a number, a permission, a ban
     may(who, when, lim, fx, if ...)      what that minion may do with it: an optional press each combat, a card that pays for another
     then(when, fx, if ...)               what happens by itself: a retainer's damage each round, "burn this card if ..."
   What our words mean in a line that holds, beside part A 2.5 and 2.6:
     cannot   `of` is a deed (act, bleed, hunt, equip, recruit, employ, political, rescue, diab, block, react, vote, lock, unlock, strike, dodge, end, prevent, maneuver, press, strikes, fight, gain, replace, transfer),
              or a filter of what may not be played, had or used. `range`, `press` and `ranged` narrow it. `target`: it cannot be chosen, `from`: by whom or by which cards. `bloodhunt`: none may be called on it
     cost     `n` more or less, or `set`; `pay` names what it is paid in, and without it it is blood or pool, whichever the card costs. `of`: a filter of cards, or a deed as above (`attempt`: to attempt to block)
     damage   what is inflicted anyway is `n` more or less, is put at something (`set: 0`: immune to it) or counts as something (`aggr`). `from` whose, `to` whom, `of` which ("weapons", "non-aggravated")
     strike   what its strikes of that kind are from now on: aggravated, with first strike, not to be dodged
     level    `n: 1` one more, `set: 2` superior; `flight` has one level
     blood    with `act: 'hunt'` and `success`: the hunt amount ("+1 hunt")
   What nobody can say yet is a `wanted(...)`: the line is marked, and the row shows what the word would be. */
const D = () => require('./defs.js');                                              // asked late: defs.js reads this file
const isObj = v => v && typeof v === 'object' && !Array.isArray(v), flat = v => [].concat(...[].concat(v === undefined || v === null ? [] : v)).filter(x => x !== undefined && x !== null);
const T = t => ({ text: t }), is = (who, a) => ({ is: { who, a } }), foe = a => is('foe', a), actor = a => is('actor', a), blocker = a => is('blocker', a), aim = a => is('aim', a), target = a => is('target', a);

/* ---- the makers ---- */
const user = to => to === 'aim' ? { is: 'minion', left: 'chosen for this card' } : to === 'foe' ? { is: 'minion', foe: true } : to === 'me' ? { is: 'you' } : typeof to === 'string' ? { is: to } : Object.assign({ is: 'minion' }, to);
function line(on, o, ifs){ const l = { on }; for (const k of Object.keys(o)) if (o[k] !== undefined && o[k] !== null){ if (k === 'when' && isObj(o.when)) Object.assign(l, o.when); else l[k] = o[k]; } const q = flat(ifs); if (q.length) l.if = q; return l; }
const hold = (fx, ...ifs) => line('holds', { fx: flat(fx) }, ifs), then = (when, fx, ...ifs) => line('then', { when, fx: flat(fx) }, ifs), may = (who, when, lim, fx, ...ifs) => line('use', { who: user(who), when, lim, fx: flat(fx) }, ifs);
const also = (l, o) => Object.assign({}, l, o), under = (l, ...ifs) => { const q = flat(ifs); return q.length ? also(l, { if: flat(l.if).concat(q) }) : l; }, phase = (when, whose) => ({ when, whose });
const MORE = { more: true }, NONE = { none: true }, wanted = () => MORE;            // wanted(what the word would be): said to the reader of this file, not to the reader of the cards
const COMBAT = { n: 1, per: 'combat' }, ROUND = { n: 1, per: 'round' }, TURN = { n: 1, per: 'turn' }, ACTION = { n: 1, per: 'action' }, times = (lim, n) => Object.assign({}, lim, { n: n || 1 });
const F = (word, o) => ({ fx: [Object.assign({ do: word }, o)] }), X = (...fx) => ({ fx: flat(fx) });

/* ---- the words in a line ---- */
const E = (word, o) => Object.assign({ do: word }, o), burn = (to, o) => E('burn', { to, ...o }), cannot = (of, to, o) => E('cannot', { of, to, ...o }), pool = (n, to, o) => E('pool', { n, to, ...o }), counter = (n, to, o) => E('counter', { n, to, ...o }), press = (dir, o) => E('press', { n: 1, ...(dir ? { press: dir } : {}), ...o });
const cost = (n, of, cur, to, o) => E('cost', { n, of, ...(cur ? { pay: { [cur]: Math.abs(n) } } : {}), to, ...o });
const untouched = (from, to, o) => cannot('target', to, { from, ...o });                                // it cannot be chosen by them
/* blood of a vampire, life of the others: one printed sentence, two effects */
const both = (to, make) => isObj(to) ? [make('blood', Object.assign({}, to, { kind: 'vampire' }), {}), make('life', Object.assign({ kind: 'minion' }, to, { none: [{ kind: 'vampire' }] }), {})] : [make('blood', to, { if: [is(to, { kind: 'vampire' })] }), make('life', to, { if: [is(to, { none: [{ kind: 'vampire' }] })] })];
const bleeds = (n, to, o) => both(to, (w, t, q) => E(w, { n: -n, to: t, ...o, ...q })), toll = (n, of, to) => both(to, (w, t, q) => cost(n, of, w, t, q));
const per = (what, n, max) => ({ per: what, n: n === undefined ? 1 : n, ...(max ? { max } : {}) });
const ACTS = ['bleed', 'hunt', 'equip', 'employ', 'recruit', 'political', 'rescue', 'diab', 'anarch', 'rush', 'theft', 'card'], but = (...k) => ({ act: ACTS.filter(a => !k.includes(a)) });      // any action but these
const DISC = { abo: 'Abombwe', ani: 'Animalism', aus: 'Auspex', cel: 'Celerity', chi: 'Chimerstry', dai: 'Daimoinon', dem: 'Dementation', dom: 'Dominate', for: 'Fortitude', mal: 'Maleficia', mel: 'Melpominee', myt: 'Mytherceria', nec: 'Necromancy', obe: 'Obeah', obf: 'Obfuscate', obl: 'Oblivion', obt: 'Obtenebration', pot: 'Potence', pre: 'Presence', pro: 'Protean',
  qui: 'Quietus', san: 'Sanguinus', ser: 'Serpentis', spi: 'Spiritus', str: 'Striga', tem: 'Temporis', tha: 'Blood Sorcery', thn: 'Thanatosis', val: 'Valeren', vic: 'Vicissitude', vis: 'Visceratika' };
const said = l => { const w = [].concat(l).map(d => DISC[d] ? DISC[d] + ' [' + d + ']' : d); return w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' or ' + w[w.length - 1]; };
const spaced = v => String(v).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), title = v => spaced(typeof v === 'string' ? v : Object.keys(v)[0]), lvl = (d, o, to) => E('level', { of: d, ...o, to });
const superior = d => ({ set: d === 'flight' ? 1 : 2 }), of = o => Object.assign({ kind: 'card' }, o), needs = d => of({ disc: [].concat(d) }), DISCIPLINE = of({ left: 'requiring a Discipline' }), GEAR = { kind: 'equipment' }, STAFF = { kind: 'retainer' }, WEAPON = words => ({ kind: 'equipment', words: ['weapon'].concat(words || []) });

/* ---- who: the minion a layer speaks of is the card itself (an ally, a card that became a minion) or the one it lies on ---- */
const host = c => /"LastingOnChosen"/.test(JSON.stringify((c.def || {}).modes || [])) ? 'aim' : c.host, acts = who => is(who, { acting: true }), fights = who => is(who, { fight: true }), ready = who => is(who, { ready: true });
const FOR = { Itself: 'card', Opponent: 'foe', Others: { kind: 'minion', other: true }, OthersControlled: { kind: 'minion', side: 'mine', other: true } };
const toWhom = c => c.to !== undefined ? c.to : FOR[typeof c.toWhom === 'string' ? c.toWhom : 'Itself'] || 'card', one = c => { const t = toWhom(c); return typeof t === 'string' ? t : 'each'; };
const STATS = { Bleed: 'bleed', Stealth: 'stealth', Intercept: 'intercept', Strength: 'strength', Votes: 'votes', HandSize: 'hand', Capacity: 'capacity' };
const DURING = { Bleed: { act: 'bleed' }, Hunt: { act: 'hunt' }, Political: { act: 'political' }, Diablerie: { act: 'diab' }, Rescue: { act: 'rescue' }, LeaveTorpor: { act: 'rescue' }, Employ: { act: 'employ' }, Recruit: { act: 'recruit' }, Equip: { act: 'equip' }, EquipFrom: { act: 'equip' }, EquipFound: { act: 'equip' }, BecomeAnarch: { act: 'anarch' }, Directed: { dir: true }, Undirected: { dir: false } };
/* "during hunt, recruit and employ actions": one of them is enough */
function during(list){ const q = [].concat(list || []).map(d => DURING[typeof d === 'string' ? d : '']); if (q.some(x => !x)) return undefined; const acts = [...new Set(q.filter(x => x.act).map(x => x.act))]; return q.filter(x => !x.act).concat(acts.length ? { act: acts.length === 1 ? acts[0] : acts } : []); }
/* the trait the text names the bearer by, as filters; null: any bearer; undefined: a word nobody has written */
const titled = v => v === 'Any' || v === 'Titled' ? { titled: true } : v === 'Untitled' ? { titled: false } : isObj(v) && v.In ? { titles: v.In.map(title) } : { titles: [title(v)] };
const bearerOf = w => { if (!w || w === 'Any') return null; const k = typeof w === 'string' ? w : Object.keys(w)[0], x = typeof w === 'string' ? null : w[k];
  return k === 'Clan' ? { clans: [x] } : k === 'Sect' ? { sects: [x] } : k === 'Discipline' ? { disc: x } : k === 'Untitled' ? { titled: false } : k === 'Title' ? titled(x) : k === 'ClanTitled' ? { clans: [x.clan], titles: [title(x.title)] } : k === 'Ally' ? { kind: 'ally' } : k === 'Vampire' ? { kind: 'vampire' } : undefined; };
/* the same as conditions on it. `PreyControlsReadyClan` speaks of the prey and not of the bearer */
const whoIf = (w, who) => { if (w && w.PreyControlsReadyClan) return [{ count: { of: { kind: 'vampire', side: 'prey', ready: true, clans: w.PreyControlsReadyClan }, min: 1 } }]; const a = bearerOf(w); return a === undefined ? undefined : a ? [is(who, a)] : []; };
/* a Stat's lines for somebody a layer names: `to` is a name or filters */
function given(stat, n, to, c, ...ifs){ const w = D().head(stat), r = Stat[w]; if (r === undefined || ifs.some(x => x === undefined)) return { miss: 'Stat.' + w }; const p = typeof r === 'function' ? r(D().load(stat), Object.assign(Object.create(c), { n, to, per: 'One', stat })) : r; return Array.isArray(p) ? p.map(l => under(l, ...ifs)) : p.on ? under(p, ...ifs) : p; }
const vamp = (o, own) => Object.assign({ kind: 'vampire' }, o, own ? { side: 'mine' } : {});

/* ---- which cards: a filter of cards (`aim`), and the `Played ...` requirements of a printed cost ---- */
const TYPE = { Equipment: GEAR, Retainer: STAFF, Ally: { kind: 'ally' } }, typed = t => TYPE[t] || of({ words: [spaced(t)] });
const BREED = /^(Mortal|Animal|Ghoul|Zombie|Wraith|Werewolf|Mummy|Mage|Demon|Changeling)$/, label = l => l === 'Unique' ? { unique: true } : l === 'Gehenna' ? { gehenna: true } : l === 'Location' ? { kind: 'location' } : l === 'RequiresAnarch' ? { left: 'requiring an Anarch' } : BREED.test(l) ? { breeds: [spaced(l)] } : { words: [spaced(l)] };
const HIRED = { any: [{ kind: 'ally' }, STAFF] }, aimed = a => ({ aim: a });
const CardFilter = {
  Any: aimed(of({})), Type: v => aimed(typed(v)), Labeled: v => aimed(Object.assign({}, typed(v[0]), label(v[1]))), HasLabel: v => aimed(Object.assign(BREED.test(v) ? {} : of({}), label(v))), Named: v => aimed(of({ named: v })), NamedAny: v => aimed(v.length > 1 ? { any: v.map(n => of({ named: n })) } : of({ named: v[0] })),
  AllyOrRetainer: aimed(HIRED), Location: aimed({ kind: 'location' }), MasterLocation: aimed({ kind: 'location', words: ['master'] }), MeleeWeapon: aimed(WEAPON('melee')), RangedWeapon: aimed(Object.assign(WEAPON(), { left: 'ranged' })),
  Discipline: v => aimed(needs(v)), RequiresDiscipline: aimed(DISCIPLINE), TypeRequiring: v => aimed(Object.assign({}, typed(v[0]), { disc: [v[1]] })), MinionCardRequiring: v => aimed(Object.assign(needs(v), { notwords: ['master', 'event'] })),
  Clan: v => aimed(of({ left: 'requiring a ' + v })), RequiresClan: aimed(of({ left: 'requiring a clan' })), NotClan: v => aimed(of({ left: 'not requiring a ' + v })), RequiresImbued: aimed(of({ left: 'requiring an imbued, a creed or a virtue' })),
  EquipmentWithout: v => aimed(v.length ? without(v) : GEAR), EquipmentCardWithout: v => aimed(v.length ? without(v) : GEAR), NonUniqueEquipment: aimed({ kind: 'equipment', unique: false }), ConcealableWeapon: aimed(Object.assign(WEAPON(), { unique: false, left: 'that inflicts neither aggravated nor 4 or more damage' })),
  NonUniqueNonMaster: aimed(of({ unique: false, notwords: ['master'] })), MinionCard: aimed(of({ notwords: ['master', 'event'] })), ActionCard: aimed(of({ words: ['action'] })), BleedActionCard: aimed(of({ words: ['action'], left: 'that is a bleed' })),
  PoolCostAtMost: v => aimed(of({ left: 'that costs ' + v + ' pool or less' })), CostAtMost: v => aimed(of({ left: 'that costs ' + v + ' or less' })),
};
function without(l){ const q = { kind: 'equipment' }, w = l.filter(x => x !== 'Unique').map(spaced); if (l.includes('Unique')) q.unique = false; if (w.length) q.notwords = w; return q; }
/* one or more words about the card that is played, as one filter of cards; undefined where a word says something else */
const PLAYED = { PlayedCard: v => (D().row('holds', 'CardFilter', v, { miss: [], L: {} }) || {}).aim, PlayedCardType: v => typed(v), PlayedNotCardType: v => of({ notwords: [spaced(v)] }), PlayedRequiresDiscipline: v => needs(v), PlayedAsCombat: () => of({ words: ['combat'] }), PlayedNotAsCombat: () => of({ notwords: ['combat'] }), PlayedAsReaction: () => of({ words: ['reaction'] }), PlayedInStrikeMode: () => of({ words: ['strike'] }),
  PlayedRequiresNone: v => of({ noDisc: [].concat(v).join(' ') }), PlayedPutsVampireInPlay: () => of({ words: ['action'], left: 'that puts a vampire in play' }) };
const narrow = (a, b) => { const q = Object.assign({}, a); for (const k of Object.keys(b)) q[k] = k === 'kind' && q.kind && b.kind === 'card' ? q.kind : k === 'left' && q.left ? q.left + ', ' + b.left : k !== 'any' && Array.isArray(q[k]) && Array.isArray(b[k]) ? [...new Set(q[k].concat(b[k]))] : b[k]; if (q.any && q.kind === 'card') delete q.kind; return q; };
const alts = v => { const g = v.map(cardsIn); return g.every(x => x && !x.rest.length && x.a) ? { any: g.map(x => x.a) } : undefined; };
function cardsIn(list){ let a = null; const rest = []; for (const r of [].concat(list || [])){ const w = D().head(r), v = D().load(r), q = PLAYED[w] ? PLAYED[w](v) : w === 'AnyOf' ? alts(v) : undefined; if (q) a = a ? narrow(a, q) : q; else rest.push(r); } return { a, rest }; }
/* a printed number about cards ("Cards requiring Necromancy cost ..."): which cards; the frame is told which requirements are read (`_read`) */
const cardsOf = c => { const p = (c.def.printed || [])[c.L._p] || { requires: [] }, q = cardsIn(p.requires), odd = p.requires.some(r => D().head(r) === 'AnyOf' && !q.rest.includes(r)); return { a: q.a || of({}), _read: { test: w => /^Played/.test(w) || (odd && w === 'AnyOf') } }; };
const onCards = make => (v, c) => { const k = cardsOf(c); return Object.assign(make(k.a, c), { _read: k._read }); };

/* ---- what a vampire's own text says ---- */
const num = word => (v, c) => hold(E(word, { n: c.n, to: toWhom(c) })), ban = (what, o, ...ifs) => (v, c) => hold(cannot(what, toWhom(c), o), ...ifs), READY = T('while this vampire is ready');
const paid = (what, cur) => (v, c) => hold(cost(c.n, what, cur, toWhom(c))), hunts = c => [{ act: 'hunt' }, { success: true }].concat(acts(one(c)));
const cheaper = cur => onCards((a, c) => hold(c.n >= 100 ? E('cost', { set: 0, of: a, ...(cur ? { pay: { [cur]: 0 } } : {}), to: toWhom(c) }) : cost(-c.n, a, cur, toWhom(c))));
const Stat = {
  // numbers
  Bleed: num('bleed'), Strength: num('strength'), Stealth: num('stealth'), Intercept: num('intercept'), Votes: num('votes'), Capacity: num('capacity'),
  Hunt: (v, c) => hold(E('blood', { n: c.n, to: toWhom(c) }), hunts(c)),
  Ballots: (v, c) => hold(E('votes', { n: c.n, of: 'ballots', to: toWhom(c) })),
  HandSize: (v, c) => hold(E('hand', { n: c.n, to: 'me' })),
  PreyHandSize: (v, c) => hold(E('hand', { n: c.n, to: 'prey' })),
  EachMethuselahHandSize: (v, c) => hold(E('hand', { n: isObj(c.per) && c.per.TargetReadyVampiresCapacityAbove !== undefined ? per('ready vampire with capacity above ' + c.per.TargetReadyVampiresCapacityAbove + ' they control', c.n) : c.n, to: 'each' })),
  InterceptCap: (v, c) => also(hold(E('intercept', { n: { per: 'intercept it gets', n: 1, max: c.n }, to: toWhom(c) })), MORE),
  DisciplineCardsAddNoCapacity: (v, c) => hold(E('capacity', { n: 0, of: 'Discipline cards', to: toWhom(c) })),
  // votes under a condition
  VotesAgainstBloodHunt: (v, c) => hold(E('votes', { n: c.n, to: toWhom(c) }), T('when casting votes against a blood hunt referendum')),
  VotesInBloodHunt: (v, c) => hold(E('votes', { n: c.n, to: toWhom(c) }), T('in a blood hunt referendum')),
  VotesAfterEdgeBurned: (v, c) => hold(E('votes', { n: c.n, to: toWhom(c) }), T('after a Methuselah burns the Edge for a vote in the referendum')),
  EdgeVoteBonus: (v, c) => hold(E('votes', { n: c.n, to: 'me' }), T('you burn the Edge for a vote')),
  BurnVoteBonus: (v, c) => hold(E('votes', { n: c.n, to: 'me' }), T('you burn a political action card for a vote')),
  OwnerVotesInOwnBloodHunt: (v, c) => hold(E('votes', { n: c.n, to: 'me' }), T('in a referendum to call a blood hunt on this vampire')),
  BloodHuntVotesInFavor: (v, c) => hold(E('votes', { n: c.n, of: 'in favor', to: 'card' }), T('in a blood hunt referendum called on this vampire')),
  DoublesControllersVotes: () => also(hold(E('votes', { n: per('vote they cast'), to: vamp({}, true) })), MORE),
  VotesCastWithIt: () => MORE,
  // what it pays more or less for
  BloodCostOff: cheaper('blood'), CostOff: cheaper(null), PoolCostOff: cheaper('pool'),
  BloodCostMore: onCards((a, c) => hold(cost(c.n, a, 'blood', toWhom(c)))),
  BloodCostMoreIfAny: (v, c) => hold(cost(c.n, of({ left: 'that costs blood' }), 'blood', toWhom(c))),
  ActionCost: paid('act', 'blood'), ActionPoolCost: paid('act', 'pool'),
  ActionRecruitCostOff: onCards((a, c) => hold([cost(-c.n, 'recruit', null, toWhom(c), { if: [T('the action recruits a mage')] }), cost(-c.n, 'employ', null, toWhom(c), { if: [T('the action employs a mage')] })])),
  LeaveTorporDiscount: (v, c) => hold(cost(-c.n, 'rescue', 'blood', toWhom(c)), is(one(c), { torpor: true })),
  RescueDiscount: (v, c) => hold(cost(-c.n, 'rescue', 'blood', toWhom(c)), acts(one(c)), is(one(c), { ready: true })),
  RescueCost: (v, c) => hold(cost(c.n, 'rescue', 'blood', { kind: 'vampire' }), T('this vampire is the one rescued')),
  BecomeAnarchFree: (v, c) => hold(E('cost', { set: 0, of: 'anarch', pay: { blood: 0 }, to: toWhom(c) })),
  TitleContestToll: (v, c) => hold(cost(c.n, 'contest', 'blood', toWhom(c)), T('it contests a title')),
  TitleRivalsContestToll: (v, c) => hold(cost(c.n, 'contest', 'blood', { kind: 'vampire', other: true }), T('it contests the title of this vampire')),
  CardContestToll: (v, c) => hold(cost(c.n, 'contest', 'pool', { kind: 'seat', side: 'others' }), T('they contest a card with you')),
  SeatCostOff: onCards((a, c) => hold(cost(-c.n, a, null, 'me'))),
  CostOffPlayedOn: onCards((a, c) => hold(cost(-c.n, a, null, { kind: 'minion' }), T('it is played on this vampire'))),
  // a reduction he may give
  BloodCostOffOncePerTurn: (v, c) => may(toWhom(c), 'asPlayed', TURN, cost(-c.n, of({}), 'blood', 'card')),
  SeatCostOffOncePerTurn: onCards((a, c) => may('me', 'asPlayed', TURN, cost(-c.n, a, /"Master"/.test(JSON.stringify(((c.def.printed || [])[c.L._p] || {}).requires)) ? 'pool' : null, 'me'))),
  SeatPoolOffForRandomDiscard: onCards((a, c) => also(may('me', 'asPlayed', TURN, cost(-c.n, a, 'pool', 'me')), { price: { discard: 1 } })),
  LockForLocationDiscount: (v, c) => also(may('me', 'asPlayed', null, cost(-c.n, { kind: 'location', words: ['master'] }, 'pool', 'me')), { price: { lock: true } }),
  LockPaysLocationPoolWithBlood: () => also(may('me', 'asPlayed', null, E('cost', { set: 0, of: { kind: 'location' }, pay: { pool: 0 }, to: 'me' })), { price: { lock: true, x: 'blood', blood: 'X', xIs: 'the pool cost of the location' } }),
  BloodPaysCost: onCards((a, c) => also(may('me', 'asPlayed', null, cost(-c.n, a, null, 'me')), { price: { blood: c.n } })),
  InvestmentsPayEquip: () => may('me', 'asPlayed', null, E('cost', { n: per('counter burned from an investment card you control', -1), of: GEAR, pay: { pool: 1 }, to: 'me' })),
  ContestPaidWithBlood: () => MORE,
  // what others pay
  BlockToll: (v, c) => toWhom(c) === 'foe' ? hold(/minions?\b[^.]* must burn \d+ blood or life/i.test('') ? [] : cost(c.n, 'attempt', 'blood', 'blocker'), acts('card')) : hold(cost(c.n, 'attempt', 'blood', toWhom(c))),
  VoteAgainstToll: (v, c) => hold(cost(c.n, 'vote', 'blood', { kind: 'vampire' }), { act: 'political' }, acts('card'), T('the votes or ballots are cast against the referendum')),
  StrikeCardToll: (v, c) => hold(cost(c.n, of({ words: ['strike'] }), 'blood', 'foe')),
  StrikesAgainstToll: (v, c) => also(hold(toll(c.n, 'strike', 'foe'), T('the strike is against this vampire')), MORE),
  FrenzyPlayedOnToll: (v, c) => hold(cost(c.n, of({ words: ['frenzy'] }), null, 'each'), T('it is played on this vampire')),
  DirectedCostsBlood: (v, c) => hold(cost(c.n, 'act', 'blood', { kind: 'minion', side: 'others' }), { dir: true }, T('the action is directed at this vampire')),
  DirectedAtCostsPool: (v, c) => hold(cost(c.n, 'act', 'pool', { kind: 'minion', side: 'others' }), { dir: true }, T('the action is directed at this vampire')),
  DirectedAtAnnounceBlood: (v, c) => also(hold(cost(c.n, 'act', 'blood', { kind: 'vampire', side: 'others', notclans: ['Ravnos'] }), { dir: true }, T('the action is directed at this vampire or at a card or counter on it')), { _read: /^Opponent/ }),
  TargetedCostsBlood: (v, c) => hold(toll(c.n, 'act', { kind: 'minion', side: 'others' }), T('the action targets this vampire')),
  MasterTargetingCostsYou: (v, c) => hold(cost(c.n, of({ words: ['master'] }), 'pool', 'me'), T('it targets this vampire')),
  WraithZombieBlockToll: (v, c) => hold(E('cost', { n: c.n, of: 'attempt', pay: { discard: 0 }, to: { kind: 'minion' } })),
  // what he cannot do
  CannotBlock: ban('block'), CannotAct: ban('act'), CannotDiablerize: ban('diab'), CannotRescue: ban('rescue'), CannotHunt: ban('hunt'), NoPoliticalActions: ban('political'),
  NoDirectedActions: ban('act', {}, { dir: true }),
  NoUndirectedButHunt: ban('act', {}, { dir: false }, but('hunt')),
  NoActionAfterAnother: ban('act', {}, T('any minion has already performed an action this turn')),
  NoActionCards: ban(of({ words: ['action'] })),
  CannotPlay: onCards((a, c) => hold(cannot(a, toWhom(c)))),
  NoCombatEnds: ban('end'), NoPressToEnd: ban('press', { press: 'end' }), NoPressToContinue: ban('press', { press: 'continue' }), NoManeuverToLong: ban('maneuver', { range: 'long' }),
  NoEquipment: ban(GEAR), NoRetainers: ban(STAFF), CannotUseWeapons: ban(WEAPON()),
  NoEquipmentOrRetainers: (v, c) => hold([cannot(GEAR, toWhom(c)), cannot(STAFF, toWhom(c))]),
  NoBlockOrRush: (v, c) => hold(cannot('block', toWhom(c))),
  CannotBlockUnlessAimedAt: ban('block', {}, T('the action is not directed at this vampire or at a card on it')),
  CannotGainTitle: ban('any title'),
  DoesNotUnlock: ban('unlock'),
  NoVotesAgainst: ban('vote', {}, T('the votes or ballots are cast against the referendum')),
  NoVotesAgainstBloodHunt: ban('vote', {}, T('the votes or ballots are cast against a blood hunt referendum')),
  CastsNoVotesInCallersReferendum: (v, c) => hold(cannot('vote', toWhom(c)), acts('card')),
  // what others cannot do against him
  AlliesCannotBlock: () => hold(cannot('block', { kind: 'ally' }), acts('card')),
  SmallVampiresCannotBlock: (v, c) => hold(cannot('block', { kind: 'vampire', max: c.n }), acts('card')),
  CannotBeBlockedBy: () => hold(cannot('block', 'blocker'), acts('card')),
  InterceptAgainst: (v, c) => hold(E('intercept', { n: c.n, to: 'blocker' }), acts('card')),
  NoBloodHunt: ban('bloodhunt'),
  NoBloodHuntIfDiablerized: ban('bloodhunt', {}, T('it is this vampire that is diablerized')),
  FrenzyImmune: (v, c) => hold(untouched(of({ words: ['frenzy'] }), toWhom(c))),
  UntargetableByCard: onCards((a, c) => hold(untouched(a, toWhom(c)))),
  NoContractsOn: (v, c) => hold(untouched(of({ words: ['contract'] }), toWhom(c))),
  NoOthersMasterTargeting: (v, c) => hold(untouched(of({ words: ['master'], side: 'others' }), toWhom(c))),
  GehennaImmune: (v, c) => hold(untouched(of({ words: ['event'], gehenna: true }), toWhom(c))),
  OpponentsNoWeapons: () => hold(cannot(WEAPON(), 'foe')),
  OpponentsNoManeuverToClose: () => hold(cannot('maneuver', 'foe', { range: 'close' })),
  OpposingNoDodgeFirstRound: () => hold(cannot('dodge', 'foe'), { round: 1 }),
  // the block
  BlocksAnyVampire: (v, c) => may(toWhom(c), 'attempt', null, E('attempt'), actor({ kind: 'vampire', side: 'others' })),
  BlocksAsAlly: () => MORE,
  NoLockForBlocking: ban('lock', { when: 'blocked' }, { blockedBy: 'self' }),
  BlockerDoesNotLock: () => hold(cannot('lock', 'blocker', { when: 'blocked' }), acts('card')),
  MayBurnInsteadOfBlockLock: (v, c) => also(may(toWhom(c), 'blocked', TURN, cannot('lock', 'card'), { blockedBy: 'self' }), { price: { blood: c.n } }),
  MayDiscardInsteadOfBlockLock: (v, c) => also(may(toWhom(c), 'blocked', TURN, cannot('lock', 'card'), { blockedBy: 'self' }), { price: { discard: 1, discardOf: needs('aus') }, _read: /^HandHas$/ }),
  AttemptingBurnsForIntercept: () => also(may('blocker', 'attempt', ACTION, E('intercept', { n: 1 }), acts('card')), { who: { is: 'minion', kind: 'vampire', sects: ['Sabbat'], blocker: 'only' }, price: { blood: 1 }, _read: /^Opponent/ }),
  FailedBlockerBurns: (v, c) => then('resolve', bleeds(c.n, 'blocker'), acts('card'), T('it attempted to block this vampire and failed')),
  LockFailedYoungerBlockers: () => then('after', E('lock', { to: { kind: 'vampire', younger: true } }), acts('card'), T('it attempted to block this vampire and failed')),
  LockFailedYoungerBlockersAfterResolution: () => then('after', E('lock', { to: { kind: 'vampire', younger: true } }), acts('card'), T('it attempted to block this vampire and failed')),
  FailedBlockBloodToPredatorsBishop: (v, c) => then('after', E('move', { of: 'blood', n: c.n, from: 'card', to: { kind: 'vampire', side: 'predator', titles: ['bishop'], left: 'not at full capacity' } }), T('it attempted to block a Sabbat vampire and failed')),
  AllyBlockerBurnsAtActionEnd: () => then('after', burn('blocker'), { blocked: true }, acts('card'), blocker({ kind: 'ally' }), T('combat occurred')),
  BlockerBurnsAfterBlockedCombat: (v, c) => then('after', E('blood', { n: -c.n, to: 'blocker' }), { blocked: true }, acts('card'), blocker({ kind: 'vampire' })),
  BurnsIfBlockerReady: (v, c) => then('after', E('blood', { n: -c.n, to: 'card' }), { blocked: true }, acts('card'), ready('blocker')),
  BurnsAfterUnsuccessfulAttempt: (v, c) => then('after', E('blood', { n: -c.n, to: 'card' }), T('it attempted an unsuccessful action, or attempted to block but was not successful')),
  // the combat
  CombatPress: (v, c) => may(toWhom(c), 'press', times(COMBAT, c.n), press()),
  FirstRoundPress: (v, c) => may(toWhom(c), 'press', times(COMBAT, c.n), press(), { round: 1 }),
  FirstRoundManeuver: (v, c) => may(toWhom(c), 'range', times(COMBAT, c.n), E('maneuver', { n: 1 }), { round: 1 }),
  FirstRoundManeuverOrPress: (v, c) => { const l = may(toWhom(c), ['range', 'press'], times(COMBAT, c.n), [], { round: 1 }); delete l.fx; return also(l, { or: [{ fx: [E('maneuver', { n: 1 })] }, { fx: [press()] }] }); },
  MandatoryContinuePress: (v, c) => then('press', press('continue', { to: toWhom(c) }), fights(one(c))),
  ContinuePressToll: (v, c) => then('press', E('blood', { n: -c.n, to: 'foe' }), foe({ kind: 'vampire' }), T('it uses a press to continue combat')),
  AdditionalStrikeEachRound: (v, c) => also(hold(E('strikes', { n: c.n, limited: true, to: toWhom(c) })), { lim: ROUND }),
  StrikeGrantsLikeStrike: () => also(may('card', 'more', ROUND, E('strikes', { n: 1, limited: true }), T('it strikes with a strike that requires Blood Sorcery [tha]; only usable for another such strike')), { _read: /^Played/ }),
  FirstStrike: (v, c) => hold(E('strike', { first: true, to: toWhom(c) })),
  GunFirstStrike: (v, c) => hold(E('strike', { kind: 'weapon', of: WEAPON('gun'), first: true, to: toWhom(c) })),
  AggravatedHandStrikes: (v, c) => hold(E('strike', { kind: 'hand', aggr: true, to: toWhom(c) })),
  MeleeWeaponStrikesUndodgeable: (v, c) => hold(E('strike', { kind: 'weapon', of: WEAPON('melee'), sure: true, to: toWhom(c) })),
  FirstRoundSorceryStrikes: () => MORE,
  StrikesOnlyDodgeOrCombatEnds: (v, c) => also(hold(cannot('strike', toWhom(c)), T('the strike is neither a dodge nor combat ends'))),
  MeleeDamage: (v, c) => hold(E('damage', { n: c.n, of: 'melee weapons', from: toWhom(c), to: 'foe' })),
  WeaponStrikeDamage: (v, c) => hold(E('damage', { n: c.n, of: 'weapons', from: toWhom(c), to: 'foe' })),
  GunDamageAtLong: (v, c) => hold(E('damage', { n: c.n, of: 'guns', from: toWhom(c), to: 'foe' }), { range: 'long' }),
  RangedStrikeDamage: (v, c) => hold(E('damage', { n: c.n, of: 'ranged strikes', from: toWhom(c), to: 'foe' })),
  RangedStrikeSteal: (v, c) => hold(E('damage', { n: c.n, of: 'blood or life stolen by a ranged strike', from: toWhom(c), to: 'foe' })),
  StrikeSteal: (v, c) => also(hold(E('damage', { n: c.n, of: 'blood stolen by a strike that requires ' + said('tha'), from: toWhom(c), to: 'foe' })), { _read: /^Played/ }),
  StrikeDamage: (v, c) => { const k = cardsOf(c); return also(hold(E('damage', { n: c.n, of: k.a.disc ? 'strikes that require ' + said(k.a.disc) : 'strikes', from: toWhom(c), to: 'foe' })), { _read: k._read }); },
  StrikeDamageLessAtLong: (v, c) => hold(E('damage', { n: -c.n, of: 'strikes', from: toWhom(c), to: 'foe' }), { range: 'long' }),
  AggravatedDamage: (v, c) => hold(toWhom(c) === 'foe' ? E('damage', { aggr: true, from: 'foe', to: 'card' }) : E('damage', { aggr: true, from: toWhom(c), to: 'foe' })),
  AggravatedAsNormal: (v, c) => hold(E('damage', { of: 'aggravated', aggr: false, to: toWhom(c) })),
  AggravatedAsNormalInCombat: (v, c) => hold(E('damage', { of: 'aggravated', aggr: false, to: toWhom(c) }), fights(one(c))),
  DamageImmuneFromOpponent: (v, c) => hold(E('damage', { set: 0, from: 'foe', to: toWhom(c) })),
  NoDamageFromOpponent: (v, c) => hold(E('damage', { set: 0, from: 'foe', to: toWhom(c) })),
  NoRetainerDamage: (v, c) => hold(E('damage', { set: 0, from: STAFF, to: toWhom(c) })),
  WeaponDamageImmune: (v, c) => hold(E('damage', { set: 0, of: 'weapons', to: toWhom(c) })),
  EnvironmentalClose: (v, c) => also(then('strike', E('damage', { n: c.n, env: true, to: 'foe' }), { range: 'close' }), { lim: ROUND }),
  EnvironmentalBeforeRangeAfterFirstRound: (v, c) => also(then('beforeRange', E('damage', { n: c.n, env: true, to: 'foe' }), { round: 'later' }), { lim: ROUND }),
  OpposingRetainersLoseText: () => MORE, AnimalRetainersLoseText: () => MORE,
  AfterCombatOpponentBurns: (v, c) => then('combatEnd', bleeds(c.n, 'foe')),
  CorruptOnDamageOncePerCombat: (v, c) => also(then('strike', counter(c.n, 'foe', { of: 'corruption' }), { landed: true }), { lim: COMBAT }),
  HandStrikeShrinksCapacity: (v, c) => then('combatEnd', E('capacity', { n: -1, to: 'foe', for: 'game' }), foe({ kind: 'vampire' }), T('it inflicted ' + c.n + ' or more damage with a hand strike')),
  PoxOnConsecutiveHandDamage: () => also(then('strike', counter(1, 'foe', { of: 'pox' }), T('it inflicts hand damage in consecutive rounds of a combat')), MORE),
  BurnedOverCombatDamage: (v, c) => then('any', burn('card'), T('it takes more than ' + c.n + ' damage during a single combat')),
  OpponentOpenHandInCombat: () => hold(E('show', { of: 'hand', from: { kind: 'seat', left: 'the controller of the opposing minion' }, to: 'each' }), fights('card')),
  // burned, in torpor, diablerie
  BurnsWhile: () => then('any', burn('card')),
  BurnedAfterTorpor: () => then('leave', burn('card'), T('it goes to torpor')),
  ControllerBurnsPoolWhenBurned: (v, c) => then('leave', pool(-c.n, 'me'), T('it is burned')),
  ControllerBurnsPoolIfBurnedInCombat: (v, c) => then('leave', pool(-c.n, 'me'), T('it is burned in combat')),
  ControllerGainsPoolIfBurnedInCombat: (v, c) => then('leave', pool(c.n, 'me'), T('it is burned in combat')),
  PoolToOpponentIfBurnedInCombat: (v, c) => then('leave', [burn('card'), pool(c.n, { kind: 'seat', left: 'the controller of the opposing minion' })], T('it is sent to torpor or burned in combat')),
  DamageToOpponentIfBurnedInCombat: (v, c) => then('leave', E('damage', { n: c.n, unpreventable: true, to: 'foe' }), T('it is burned in combat')),
  RemovedOnLeavingPlay: () => then('leave', E('put', { of: 'card', to: 'game' }), T('it leaves play')),
  ToUncontrolledWhenBurned: () => also(then('leave', E('put', { of: 'card', to: 'uncontrolled' }), T('it is burned')), MORE),
  ReturnsFromAshNextInfluence: () => may('me', phase('influence', 'mine'), null, E('put', { of: 'card', from: 'ash', to: 'uncontrolled' }), T('it was burned from play since your last influence phase')),
  TorporInsteadOfBurn: (v, c) => [then('leave', [counter(1, 'card', { of: 'burn' }), E('torpor', { to: 'card' })], T('it would be burned')), then('any', E('put', { of: 'card', to: 'game' }), T('it has ' + c.n + ' burn counters'))],
  TorporInsteadOfBloodHuntBurn: () => then('leave', E('torpor', { to: 'card' }), T('a blood hunt is successfully called on it')),
  BloodAfterOlderDiablerie: (v, c) => may(toWhom(c), 'after', ACTION, E('blood', { n: c.n }), { act: 'diab' }, { success: true }, acts('card'), T('the victim was older')),
  UnlockAndBloodOnDiablerie: (v, c) => then('after', [E('unlock', { to: 'card' }), E('blood', { n: c.n, to: 'card' })], { act: 'diab' }, { success: true }, acts('card')),
  PoolBurnAfterOlderDiablerie: (v, c) => then('after', pool(-c.n, { kind: 'seat', left: 'the controller of the diablerized vampire' }), { act: 'diab' }, { success: true }, acts('card'), T('the victim was older')),
  OwnReadyVampiresGainOnDiablerie: (v, c) => then('after', E('blood', { n: c.n, to: { kind: 'vampire', side: 'mine', ready: true, other: true } }), { act: 'diab' }, { success: true }, acts(one(c))),
  OwnYoungerVampiresMasterOnDiablerie: (v, c) => may('me', 'after', ACTION, E('put', { of: 'a master: Discipline card from your ash heap, hand or library for each other ready vampire you control younger than the victim', to: 'play' }), { act: 'diab' }, { success: true }, acts(one(c))),
  MustDiablerizeOlder: () => MORE,
  // it unlocks
  UnlockAfterSuccessfulBleed: () => then('after', E('unlock', { to: 'card' }), { act: 'bleed' }, { success: true }, acts('card')),
  UnlockAfterNonHuntSuccess: () => also(then('after', E('unlock', { to: 'card' }), but('hunt'), { success: true }, acts('card')), { lim: TURN }),
  UnlockAfterAniAction: () => also(then('after', E('unlock', { to: 'card' }), { success: true }, acts('card'), T('the action requires ' + said('ani'))), { lim: TURN }),
  UnlockAfterEmploy: () => then('after', E('unlock', { to: 'card', when: 'discard', if: [T('at the end of the turn')] }), { act: 'employ' }, { success: true }, acts('card')),
  MayUnlockAfterSuccessfulHunt: (v, c) => may(toWhom(c), 'after', TURN, E('unlock'), { act: 'hunt' }, { success: true }, acts('card')),
  RecruitsUnlockedOncePerTurn: () => also(hold(cannot('lock', 'card', { when: 'announce' }), { act: 'recruit' }, acts('card')), { lim: TURN }),
  HuntBloodToPool: (v, c) => may('me', 'resolve', ACTION, E('move', { of: 'blood', n: c.n, from: 'card', to: 'me' }), { act: 'hunt' }, { success: true }, acts('card')),
  HuntBloodElsewhere: (v, c) => may(toWhom(c), 'resolve', ACTION, E('move', { of: 'blood', n: c.n, from: 'card', to: { kind: 'vampire', side: 'mine', other: true } }), { act: 'hunt' }, { success: true }, acts('card')),
  DamagesSuccessfulDirectedActors: (v, c) => then('after', E('damage', { n: c.n, env: true, to: 'actor' }), { dir: true }, { success: true }, { atMe: true }),
  // the referendum
  AgainstCastersBurnBlood: (v, c) => then('counted', E('blood', { n: -c.n, to: { kind: 'vampire', left: 'who cast votes or ballots against the referendum' } }), { act: 'political' }, acts('card')),
  AgainstMethuselahsBurnPool: (v, c) => then('counted', pool(-c.n, { kind: 'seat', left: 'who cast votes or ballots against the referendum, or whose minions did' }), { act: 'political' }, acts('card')),
  DamagesAgainstVoterForBlood: (v, c) => also(may(toWhom(c), 'counted', { n: 1, per: 'referendum' }, E('damage', { n: c.n, to: 'aim' }), { act: 'political' }, acts('card')), { price: { blood: 1 }, aim: { kind: 'vampire', ready: true, left: 'who cast votes or ballots against the referendum' } }),
  BloodIfAbstained: (v, c) => may(toWhom(c), 'after', { n: 1, per: 'referendum' }, E('blood', { n: c.n }), { act: 'political' }, T('this vampire abstained')),
  BloodPerOnlyAgainstMethuselah: (v, c) => then('counted', E('blood', { n: per('Methuselah casting no votes in favor and 1 or more votes against', c.n), to: 'card' })),
  BloodWhenEdgeBurnedForVote: (v, c) => then('polling', E('blood', { n: c.n, to: 'card' }), T('a Methuselah burns the Edge for a vote')),
  CancelerBurnsPool: (v, c) => then('asPlayed', pool(-c.n, { kind: 'seat', left: 'the one that cancels it' }), T('a political action card this vampire plays or a referendum it calls is canceled')),
  ShowsReferendumReplacements: () => also(hold(E('show', { of: 'the cards drawn to replace those played or discarded', from: 'each', to: 'me' }), READY), { when: 'polling' }),
  // the Methuselah: draws, looks, phases
  ExtraDrawOnReplace: () => may('me', 'asPlayed', null, E('draw', { n: 1 }), T('you replace a card this vampire played')),
  ExtraDrawOnPlay: () => may('me', 'asPlayed', null, E('draw', { n: 1 }), T('this vampire plays the card')),
  RedrawOncePerTurn: () => also(may('me', 'any', TURN, [E('put', { of: 'the card you draw from your library', to: 'library' }), E('draw', { n: 1 })], T('you draw a card from your library'))),
  DrawAfterOthersMaster: () => may('me', 'asPlayed', null, E('draw', { n: 1 }), T('another Methuselah plays a master card')),
  ReplacesFromPrey: () => MORE,
  LooksAfterMaster: () => may('me', 'asPlayed', null, E('show', { of: 'hand', from: { kind: 'seat', left: 'who played it' }, to: 'me' }), T('a Methuselah plays a master card')),
  LooksAfterDiscardAction: () => also(may('me', phase('discard', 'beside'), null, E('show', { of: 'hand', from: { kind: 'seat', side: 'beside' }, to: 'me' }), T('they used a discard phase action'))),
  SeesOwnLibraryTop: () => may('me', 'any', null, E('show', { of: 'the top card of your library', to: 'me' })),
  SeesOwnCryptTop: () => may('me', 'any', null, E('show', { of: 'the top card of your crypt', to: 'me' })),
  DiscardsToLibrary: () => may('me', phase('discard', 'mine'), TURN, E('put', { of: 'the cards you discarded during this discard phase', to: 'library' })),
  SwapsEquipmentFromPrey: () => also(may('me', 'resolve', null, E('show', { of: 'hand', from: 'prey', to: 'me' }), { act: 'equip' }, { success: true }, acts('card')), MORE),
  MillsPlayedActionCopy: () => also(may('me', 'asPlayed', null, E('put', { of: 'another copy of the card', from: 'library', to: 'ash' }), T('this vampire plays an action card')), MORE),
  RecyclesCanceled: () => may('me', 'asPlayed', null, E('put', { of: 'that card', from: 'ash', to: 'library' }), T('a card this vampire plays is canceled')),
  HoldsReplacementsWhileActing: () => hold(cannot('replace', 'me', { for: 'action' }), acts('card')),
  HoldsReplacementsWhileUnlocked: () => hold(cannot('replace', 'me', { for: 'turn' }), is('card', { locked: false }), T('it is your turn')),
  CombatCardsHeldUntilUnlock: () => hold(cannot('replace', 'me', { for: 'unlock' }), T('it is a combat card this vampire played')),
  EdgePoolToHost: () => may('me', phase('unlock', 'mine'), null, E('move', { of: 'pool', n: per('pool gained from the Edge'), from: 'me', to: 'card' }), T('you gain pool from the Edge')),
  PoolAtTurnStart: (v, c) => then(phase('unlock', 'mine'), pool(c.n, 'me'), T('at the beginning of your turn')),
  DiscardPhaseActions: () => wanted({ do: 'extra', of: 'dpa', n: 1, to: 'me' }), Transfers: () => wanted({ do: 'extra', of: 'transfers', n: 1, to: 'me' }), TwoMasterPhaseActions: () => wanted({ do: 'extra', of: 'mpa', n: 1, to: 'me' }), MasterPhaseActionAtStart: () => wanted({ do: 'extra', of: 'mpa', n: 1, to: 'me' }),
  PoolForNextMasterAction: () => wanted({ do: 'extra', of: 'mpa', n: 1, to: 'me' }),
  MasterDisciplineTrifles: () => MORE, DefectsToRicherPrey: () => then(phase('unlock', 'mine'), E('control', { of: 'card', to: 'prey' })),
  // titles, contests, what it counts as
  PlaysAsPrince: () => wanted({ do: 'plays', as: { titles: ['prince'] } }), PlaysAsJusticar: () => wanted({ do: 'plays', as: { titles: ['justicar'] } }), PlaysAsCamarilla: () => wanted({ do: 'plays', as: { sects: ['Camarilla'] } }), PlaysAsAnySectAndClan: () => wanted({ do: 'plays', as: 'any sect or clan' }), PlaysMissingAsBasic: () => wanted({ do: 'plays', as: 'the basic level of any Discipline' }),
  PlaysFromOwnAsh: () => wanted({ do: 'plays', from: 'ash' }), PlaysPoliticalFromOthersAsh: () => wanted({ do: 'plays', from: 'ash' }), MeetsRequirementsOncePerGame: () => wanted({ do: 'plays', as: 'any clan, sect or trait' }), MeetsSectAndTitleRequirements: () => wanted({ do: 'plays', as: 'any title or sect' }), AnyCircleForSanguinus: () => wanted({ do: 'plays', as: 'any circle' }),
  MasterDisciplineSuperior: (v, c) => hold(lvl('the Discipline of each master: Discipline card on it', { set: 2 }, toWhom(c))),
  RivalsYieldTitle: () => MORE, YieldsTitleInsteadOfContest: () => MORE, NeverContested: () => MORE, YoungerEntrantsMayTurnAnarch: () => MORE, CancelsPreyHuntingGround: () => MORE, GrantsImbuedRecovery: () => MORE,
  VandalBurns: () => MORE, EntrantLife: () => MORE, ZombieStartingLife: () => MORE, BurnsHavensReceived: () => [hold(cannot(of({ words: ['haven'] }), 'card')), then('enter', burn(of({ words: ['haven'] })), T('it would be put on this vampire'))],
};
const Layer = {}, Strike = {}, BlockRider = {}, Lasting = {}, RefEffect = {}, Term = {};
module.exports = { Layer, Stat, Strike, BlockRider, Lasting, RefEffect, Term, CardFilter, bearerOf, STATS, DURING, toWhom };
