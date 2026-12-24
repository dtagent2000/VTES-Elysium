'use strict';
/* cards/words-holds.js -- what is true while a card lies in play, and what stands inside a wrapper, in part A's words. One word a row, read by cards/defs.js
   (its header says what a patch may hold). Groups:
     Layer      what a card in play changes: a line of its own, or a list of them
     Stat       what a vampire's own text says: `c.n` is the number, `c.toWhom` whom it is for (Itself, Opponent, Others, OthersControlled); it is the line itself
     Field      what the definitions keep in a field of its own: cards played as another clan, levels while merged
     Strike     a strike to choose
     BlockRider, Lasting, RefEffect, Term, CardFilter   what stands inside IfBlocks / InResultingCombat, ActorLasting, CallReferendum, and a filter of cards (`aim`)
   A row of Layer and Stat is made with one of three makers, and each says which kind of line it is (part A, 1 and 4):
     hold(fx, if ...)                     true as long as it lies there: a number, a permission, a ban
     may(who, when, lim, fx, if ...)      what that minion may do with it: an optional press each combat, a card that pays for another
     then(when, fx, if ...)               what happens by itself: a retainer's damage each round, "burn this card if ..."
   What our words mean in a line that holds, beside part A 2.5 and 2.6:
     cannot   `normal: true` beside unlock and hunt: "as normal", what the rulebook gives and no more; no moment stands beside it. `of` is a deed (act, bleed, hunt, equip, recruit, employ, political, rescue, leaveTorpor, diab, block, react, vote, lock, unlock, strike, dodge, end, prevent, maneuver, press, strikes, fight, gain blood, gain life, gain pool, replace, transfer),
              or a filter of what may not be played, had or used. `range`, `press` and `ranged` narrow it. `target`: it cannot be chosen, `from`: by whom or by which cards. `bloodhunt`: none may be called on it
     cost     `n` more or less, or `set`; `pay` names what it is paid in, and without it it is blood or pool, whichever the card costs. `of`: a filter of cards, or a deed as above (`attempt`: to attempt to block); `to`: who pays, `each` when the card names nobody
     damage   what is inflicted anyway is `n` more or less, is put at something (`set: 0`: immune to it) or counts as something (`aggr`). `from` whose, `to` whom, `of` which ("weapons", "aggravated"); `set: 0` with `aggr: false`: immune to non-aggravated damage
     strike   what its strikes of that kind are from now on: aggravated, with first strike, not to be dodged
     level    `n: 1` one more, `set: 2` superior; `flight` has one level
     hunt     `n`: the amount of blood a hunt gives ("+1 hunt")
     blood    `life: true`: or life, when it is an ally
     is       `a`: what somebody counts as while it holds; with `for: 'game'` what he has become
     play     `of`: which cards, `as`: what he counts as for them; a capacity is `min` and `max`. Without `as`: he may play what could not be played
     must     `of`: hunt, bleed, diab, yield (a contested title) ...; the twin of `cannot`. `cannot` of `text`: a card loses its abilities
     mpa, dpa, transfers   `n` more or fewer, `set: 2`: two instead of one
     at       what the action is directed at. An action directed at somebody is a directed one: no `dir` beside it
     to       whom it is for, by the words that name them: "Younger vampires cannot block X" is a ban on {kind: 'vampire', younger: true} while X is acting
     On a filter of cards `disc`, `clans`, `sects` and `titles` say what the card requires; several are one of them.
   What no key can say is `more: true`: a layer gives an empty line that is marked (the play line it came with is read whole), a printed number marks its own. */
const D = () => require('./defs.js');                                              // asked late: defs.js reads this file
const isObj = v => v && typeof v === 'object' && !Array.isArray(v), flat = v => [].concat(...[].concat(v === undefined || v === null ? [] : v)).filter(x => x !== undefined && x !== null);
const T = t => ({ text: t }), is = (who, a) => ({ is: { who, a } }), foe = a => is('foe', a), actor = a => is('actor', a), blocker = a => is('blocker', a), aim = a => is('aim', a), target = a => is('target', { kind: 'seat', ...a });

/* ---- the makers ---- */
const user = to => to === 'foe' ? { is: 'minion', foe: true } : to === 'me' ? { is: 'you' } : typeof to === 'string' ? { is: to } : Object.assign({ is: 'minion' }, to);
function line(on, o, ifs){ const l = { on }; for (const k of Object.keys(o)) if (o[k] !== undefined && o[k] !== null){ if (k === 'when' && isObj(o.when)) Object.assign(l, o.when); else l[k] = o[k]; } const q = flat(ifs); if (q.length) l.if = q; return l; }
const hold = (fx, ...ifs) => line('holds', { fx: flat(fx) }, ifs), then = (when, fx, ...ifs) => line('then', { when, fx: flat(fx) }, ifs);
/* what somebody uses himself has no `to`, but where a thing goes or whose it becomes is always written */
const may = (who, when, lim, fx, ...ifs) => { const w = user(who), own = w.is === 'you' ? 'me' : w.is; return line('use', { who: w, when, lim, fx: flat(fx).map(e => { if (e.to !== own || /^(move|put|control|counter|burn)$/.test(e.do)) return e; const { to, ...r } = e; return r; }) }, ifs); };
const also = (l, o) => Object.assign({}, l, o), under = (l, ...ifs) => { const q = flat(ifs); return q.length ? also(l, { if: flat(l.if).concat(q) }) : l; }, phase = (when, whose) => ({ when, whose });
const MORE = { more: true }, NONE = { none: true };
const COMBAT = { n: 1, per: 'combat' }, ROUND = { n: 1, per: 'round' }, TURN = { n: 1, per: 'turn' }, ACTION = { n: 1, per: 'action' }, times = (lim, n) => Object.assign({}, lim, { n: n || 1 });
const F = (word, o) => ({ fx: [Object.assign({ do: word }, o)] }), X = (...fx) => ({ fx: flat(fx) });

/* ---- the words in a line ---- */
const E = (word, o) => Object.assign({ do: word }, o), burn = (to, o) => E('burn', { to, ...o }), cannot = (of, to, o) => E('cannot', { of, to, ...o }), pool = (n, to, o) => E('pool', { n, to, ...o }), counter = (n, to, o) => E('counter', { n, to, ...o }), press = (dir, o) => E('press', { n: 1, ...(dir ? { press: dir } : {}), ...o });
const cost = (n, of, cur, to, o) => E('cost', { n, of, ...(cur ? { pay: { [cur]: Math.abs(n) } } : {}), to, ...o });
const untouched = (from, to, o) => cannot('target', to, { from, ...o });                                // it cannot be chosen by them
const bleeds = (n, to, o) => E('blood', { n: -n, life: true, to, ...o }), toll = (n, of, to, o) => E('cost', { n, of, pay: { blood: n, life: n }, to, ...o });      // "1 blood or life": one effect, one price
const per = (what, n, max) => ({ per: what, n: n === undefined ? 1 : n, ...(max ? { max } : {}) });
const counts = (a, to, o) => E('is', { a, ...(to ? { to } : {}), ...o }), becomes = (a, to, o) => counts(a, to, { for: 'game', ...o }), must = (of, to, o) => E('must', { of, to, ...o }), textless = to => cannot('text', to), at = x => ({ at: x });
const plays = (of, as, to, o) => E('play', { of, ...(as ? { as } : {}), to, ...o });
/* "can play cards requiring basic Potence as a 3-capacity vampire": a capacity of 1 and "Independent" are nobody's words, so they are not said */
const asVampire = v => ({ kind: 'vampire', ...(v.capacity > 1 ? { min: v.capacity, max: v.capacity } : {}), ...(v.sect && v.sect !== 'Independent' ? { sects: [v.sect] } : {}) });
const vampireCards = v => ({ ...needs(v.disciplines), ...(v.strike_only ? { words: ['strike'] } : v.combat_only ? { words: ['combat'] } : {}), ...(v.non_action ? { notwords: ['action'] } : v.non_ally ? { notwords: ['ally'] } : {}) });
const ACTS = ['bleed', 'hunt', 'equip', 'employ', 'recruit', 'political', 'rescue', 'diab', 'anarch', 'rush', 'theft', 'card'], but = (...k) => ({ act: ACTS.filter(a => !k.includes(a)) });      // any action but these
const DISC = { abo: 'Abombwe', ani: 'Animalism', aus: 'Auspex', cel: 'Celerity', chi: 'Chimerstry', dai: 'Daimoinon', dem: 'Dementation', dom: 'Dominate', for: 'Fortitude', mal: 'Maleficia', mel: 'Melpominee', myt: 'Mytherceria', nec: 'Necromancy', obe: 'Obeah', obf: 'Obfuscate', obl: 'Oblivion', obt: 'Obtenebration', pot: 'Potence', pre: 'Presence', pro: 'Protean',
  qui: 'Quietus', san: 'Sanguinus', ser: 'Serpentis', spi: 'Spiritus', str: 'Striga', tem: 'Temporis', tha: 'Blood Sorcery', thn: 'Thanatosis', val: 'Valeren', vic: 'Vicissitude', vis: 'Visceratika' };
const said = l => { const w = [].concat(l).map(d => DISC[d] ? DISC[d] + ' [' + d + ']' : d); return w.length < 2 ? w.join('') : w.slice(0, -1).join(', ') + ' or ' + w[w.length - 1]; };
const spaced = v => String(v).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase(), title = v => spaced(typeof v === 'string' ? v : Object.keys(v)[0]), lvl = (d, o, to) => E('level', { of: d, ...o, to });
const superior = d => ({ set: d === 'flight' ? 1 : 2 }), of = o => Object.assign({ kind: 'card' }, o), sole = l => [].concat(l).length === 1 ? [].concat(l)[0] : l, needs = d => of({ disc: sole(d) }), DISCIPLINE = of({ left: 'that requires a Discipline' }), GEAR = { kind: 'equipment' }, STAFF = { kind: 'retainer' }, WEAPON = words => ({ kind: 'equipment', words: ['weapon'].concat(words || []) });

/* ---- who: the minion a layer speaks of is the card itself (an ally, a card that became a minion) or the one it lies on ---- */
const host = c => c.host, acts = who => is(who, { acting: true }), fights = who => is(who, { fight: true }), ready = who => is(who, { ready: true });
const SEAT = side => ({ kind: 'seat', side });                                        // `foe`, `blocker`: who controls the opposing, the blocking minion
const FOR = { Itself: 'card', Opponent: 'foe', Others: { kind: 'minion' }, OthersControlled: { kind: 'minion', side: 'mine' } };      // no `other`: "Giovanni get +1 bleed against you" is theirs for the others
const OTHER = /^(Annabelle Triabell|MacAlister Marshall)$/;                             // the two that print it: "other Toreador you control"
/* Winterlich: "changelings cost you 1 fewer pool"; Lin Jun: "vampires with Blood Sorcery" */
const toWhom = c => { if (c.to !== undefined) return c.to; const t = FOR[typeof c.toWhom === 'string' ? c.toWhom : 'Itself'] || 'card'; return !isObj(t) ? t : OTHER.test(c.card.name) ? Object.assign({ other: true }, t) : c.card.name === 'Winterlich' ? 'me' : c.card.name === 'Lin Jun' ? Object.assign({}, t, { kind: 'vampire' }) : t; }, one = c => { const t = toWhom(c); return typeof t === 'string' ? t : 'each'; };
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
function given(stat, n, to, c, ...ifs){ const w = D().head(stat), r = texts[w]; if (r === undefined || ifs.some(x => x === undefined)) return { miss: 'Stat.' + w }; const p = typeof r === 'function' ? r(D().load(stat), Object.assign(Object.create(c), { n, to, per: 'One', stat })) : r; return Array.isArray(p) ? p.map(l => under(l, ...ifs)) : p.on ? under(p, ...ifs) : p; }
const vamp = (o, own) => Object.assign({ kind: 'vampire' }, o, own ? { side: 'mine' } : {});

/* ---- which cards: a filter of cards (`aim`), and the `Played ...` requirements of a printed cost ---- */
const TYPE = { Equipment: GEAR, Retainer: STAFF, Ally: { kind: 'ally' } }, typed = t => TYPE[t] || of({ words: [spaced(t)] });
const BREED = /^(Mortal|Animal|Ghoul|Zombie|Wraith|Werewolf|Mummy|Mage|Demon|Changeling)$/, label = l => l === 'Unique' ? { unique: true } : l === 'Gehenna' ? { gehenna: true } : l === 'Location' ? { kind: 'location' } : l === 'RequiresAnarch' ? { sects: ['Anarch'] } : BREED.test(l) ? { breeds: [spaced(l)] } : { words: [spaced(l)] };
const HIRED = { any: [{ kind: 'ally' }, STAFF] }, aimed = a => ({ aim: a }), byName = n => n.replace(/^(.+), The$/, 'The $1');      // theirs has 'Jones, The'
const CardFilter = {
  Any: aimed(of({})),
  Type: v => aimed(typed(v)),
  Labeled: v => aimed(Object.assign({}, typed(v[0]), label(v[1]))),
  HasLabel: v => aimed(Object.assign(BREED.test(v) ? {} : /^(Weapon|Gun|Melee|Vehicle|Electronic)$/.test(v) ? { kind: 'equipment' } : of({}), label(v))),
  Named: v => aimed(of({ named: byName(v) })),
  NamedAny: v => aimed(v.length > 1 ? { any: v.map(n => of({ named: byName(n) })) } : of({ named: byName(v[0]) })),
  AllyOrRetainer: aimed(HIRED),
  Location: aimed({ kind: 'location' }),
  MasterLocation: aimed({ kind: 'location', words: ['master'] }),
  MeleeWeapon: aimed(WEAPON('melee')),
  RangedWeapon: aimed(Object.assign(WEAPON(), { left: 'ranged' })),
  Discipline: v => aimed(needs(v)),
  RequiresDiscipline: aimed(DISCIPLINE),
  TypeRequiring: v => aimed(Object.assign({}, typed(v[0]), { disc: v[1] })),
  MinionCardRequiring: v => aimed(Object.assign(needs(v), { notwords: ['master', 'event'] })),
  Clan: v => aimed(of({ clans: [v] })),
  RequiresClan: aimed(of({ left: 'that requires a clan' })),
  NotClan: v => aimed(of({ notclans: [v] })),
  RequiresImbued: aimed(of({ left: 'that requires an imbued, a creed or a virtue' })),
  EquipmentWithout: v => aimed(v.length ? without(v) : GEAR),
  EquipmentCardWithout: v => aimed(v.length ? without(v) : GEAR),
  NonUniqueEquipment: aimed({ kind: 'equipment', unique: false }),
  ConcealableWeapon: aimed(Object.assign(WEAPON(), { unique: false, left: 'that costs less than 3 pool and inflicts neither aggravated nor 4 or more damage with a regular strike' })),
  NonUniqueNonMaster: aimed(of({ unique: false, notwords: ['master'] })),
  MinionCard: aimed(of({ notwords: ['master', 'event'] })),
  ActionCard: aimed(of({ words: ['action'] })),
  BleedActionCard: aimed(of({ words: ['action'], left: 'that is a bleed' })),
  PoolCostAtMost: v => aimed(of({ left: 'that costs ' + v + ' pool or less' })),
  CostAtMost: v => aimed(of({ left: 'that costs ' + v + ' or less' })),
};
function without(l){ const q = { kind: 'equipment' }, w = l.filter(x => x !== 'Unique').map(spaced); if (l.includes('Unique')) q.unique = false; if (w.length) q.notwords = w; return q; }
/* one or more words about the card that is played, as one filter of cards; undefined where a word says something else */
const PLAYED = {
  PlayedCard: v => (D().row('holds', 'CardFilter', v, { miss: [], L: {} }) || {}).aim,
  PlayedCardType: v => typed(v),
  PlayedNotCardType: v => of({ notwords: [spaced(v)] }),
  PlayedRequiresDiscipline: v => needs(v),
  PlayedAsCombat: () => of({ words: ['combat'] }),
  PlayedNotAsCombat: () => of({ notwords: ['combat'] }),
  PlayedAsReaction: () => of({ words: ['reaction'] }),
  PlayedInStrikeMode: () => of({ words: ['strike'] }),
  PlayedRequiresNone: v => of({ noDisc: [].concat(v).join(' ') }),
  PlayedPutsVampireInPlay: () => of({ words: ['action'], left: 'that puts a vampire in play' }),
};
const narrow = (a, b) => { if (a.any && b.any){ const { any: x, ...p } = a, { any: y, ...r } = b; return Object.assign({}, p, r, { any: [].concat(...x.map(i => y.map(j => narrow(i, j)))) }); } const q = Object.assign({}, a); for (const k of Object.keys(b)) q[k] = k === 'kind' && q.kind && b.kind === 'card' ? q.kind : k === 'left' && q.left ? q.left + ', ' + b.left : k !== 'any' && Array.isArray(q[k]) && Array.isArray(b[k]) ? [...new Set(q[k].concat(b[k]))] : b[k]; if (q.any && q.kind === 'card') delete q.kind; return q; };
const alts = v => { const g = v.map(cardsIn); if (!g.every(x => x && !x.rest.length && x.a)) return undefined; const one = g.map(x => x.a); return one.every(a => Object.keys(a).sort().join() === 'disc,kind' && a.kind === 'card') ? needs([].concat(...one.map(a => a.disc))) : { any: one }; };      // Auspex or Dominate: one list
function cardsIn(list){ let a = null; const rest = []; for (const r of [].concat(list || [])){ const w = D().head(r), v = D().load(r), q = PLAYED[w] ? PLAYED[w](v) : w === 'AnyOf' ? alts(v) : undefined; if (q) a = a ? narrow(a, q) : q; else rest.push(r); } return { a, rest }; }
/* a printed number about cards ("Cards requiring Necromancy cost ..."): which cards; the frame is told which requirements are read (`_read`) */
const print = c => c.print || (c.def.printed || [])[c.L._p] || { requires: [] };         // the printed number a row is about; `c.print`: one that a card lends to its bearer
const cardsOf = c => { const p = print(c), q = cardsIn(p.requires), odd = p.requires.some(r => D().head(r) === 'AnyOf' && !q.rest.includes(r)); return { a: q.a || of({}), _read: { test: w => /^Played/.test(w) || (odd && w === 'AnyOf') } }; };
const onCards = make => (v, c) => { const k = cardsOf(c); return Object.assign(make(k.a, c), { _read: k._read }); };

/* each row as the frame takes it: a line of its own beside the play. What is said in part marks that line, and not the play */
const own = l => { if (!l.on) return l.more && Object.keys(l).length === 1 ? { holds: [{ _more: true }] } : l; const { on: k, more, _read, ...r } = l; return { [k]: [more ? Object.assign(r, { _more: true }) : r] }; };
const laid = p => { if (!Array.isArray(p)) return p && own(p); const out = {}; for (const l of p.map(own)) for (const k of Object.keys(l)) out[k] = Array.isArray(l[k]) ? (out[k] || []).concat(l[k]) : l[k]; return out; };

/* ---- `per`: what a printed number is counted by, one of them ---- */
const Per = {
  TitledOfTarget: 'titled vampire controlled by the target Methuselah',
  VampiresInTargetAsh: "vampire in the target Methuselah's ash heap",
  GehennaInPlay: 'Gehenna card in play',
  UniqueHuntingGroundsInPlay: 'unique hunting ground in play',
  UniqueEquipmentOn: 'unique equipment on it',
  Counters: 'counter',
  Held: v => D().load(v) + ' it has',
  LocationsControlled: 'location you control',
  OwnReadyTitled: 'ready titled vampire you control',
  OwnReadyUniqueInfernal: 'ready unique infernal vampire you control',
  OtherOwnTitled: v => 'other ' + title(v) + ' you control',
  ReadyTitledOfOthers: 'ready titled vampire controlled by other Methuselahs',
  TargetReadyVampiresCapacityAbove: v => 'ready vampire with capacity above ' + v + ' they control',
  Diableries: 'diablerie it has committed',
};

/* ---- what a vampire's own text says ---- */
const num = word => (v, c) => hold(E(word, { n: c.n, to: toWhom(c) })), ban = (what, o, ...ifs) => (v, c) => hold(cannot(what, toWhom(c), o), ...ifs);
const PAID = ['asPlayed', 'resolve'], USUAL = T("it is the rulebook's own hunt action, not a hunt that a card gives");                  // what "the usual +1 stealth" is about [PIB 20150820-2]
const asks = c => (print(c).requires || []).map(D().head), vampires = c => asks(c).some(w => /^(ActorVampire|ActorClan|ActorSectIn|OpponentOlder|OpponentYounger)$/.test(w));      // what the printed number asks for
const DEED = { IsBleed: 'bleed', IsPolitical: 'political' }, payer = c => c.toWhom === 'Others' && !asks(c).some(w => /^Actor/.test(w)) ? 'each' : toWhom(c),      // "reaction cards cost 1 additional blood": the text names nobody
  paid = cur => (v, c) => { const w = asks(c).find(x => DEED[x]); return also(hold(cost(c.n, w ? DEED[w] : 'act', cur, payer(c))), { _read: /^Is(Bleed|Political)$/ }); }, RANDOM = of({ left: 'at random' });
const cheaper = cur => onCards((a, c) => hold(c.n >= 100 ? E('cost', { set: 0, of: a, ...(cur ? { pay: { [cur]: 0 } } : {}), to: toWhom(c) }) : cost(-c.n, a, cur, toWhom(c))));
const VOTERS = c => toWhom(c) === 'foe' ? { kind: 'vampire' } : toWhom(c), LATE_STRIKES = of({ words: ['strike'], disc: 'tha', left: 'that is not usable during the first round' });
/* "can play cards requiring a justicar as if he were a justicar", or the cards the printed number names */
const playsAs = a => onCards((q, c) => hold((c.card.name === 'Victor Gerard' ? ['card', 'me'] : [toWhom(c)]).map(to => c.card.name === 'Kemintiri' ? plays(of({ ...a, notwords: ['master'] }), a.titles ? { ...a, sects: ['Camarilla'] } : a, to) : plays(Object.keys(q).length > 1 ? q : of(a), a, to))));      // "You and Victor can play cards ..."; Kemintiri: minion cards [LSJ 20050721], as a justicar also Camarilla [LSJ 20050128]
const SALVADOR = c => c.card.name === 'Salvador Garcia';                                // "cost you and Anarchs you control 1 fewer blood or pool": you pay the pool, they the blood, and nobody saves twice
const texts = {
  // numbers
  Bleed: num('bleed'),
  Strength: (v, c) => under(num('strength')(v, c), c.card.name === 'Maria Stone' ? is('card', { merged: false }) : null),      // "[MERGED] Maria doesn't suffer -1 strength from her special text"
  Stealth: (v, c) => { const l = num('stealth')(v, c), has = x => print(c).requires.some(r => x.test(D().head(r)));      // Igo and Zöe: the usual hunt. Rain, Kestrelle Hayes: "actions directed at a Methuselah who controls no ..." (an undirected action has no target, and 'none there' would be true of it)
    return has(/^RulebookHunt$/) ? also(under(l, { act: 'hunt' }, USUAL), { _read: /^RulebookHunt$/ }) : has(/^TargetSeatControlsNo/) && !has(/^IsBleed$/) ? under(l, { dir: true }) : l; },
  Intercept: num('intercept'),
  Votes: (v, c) => under(num('votes')(v, c), c.card.name === 'Genevieve' ? { act: 'political' } : null),      // "during each political action": theirs has the number alone
  Capacity: (v, c) => under(num('capacity')(v, c), /^(Tariq, The Silent|Jacob, The Glitch)$/.test(c.card.name) ? is('card', Object.assign({ where: 'play' }, c.card.adv && c.card.name === 'Tariq, The Silent' ? { merged: false } : {})) : null),      // "while he is controlled": in the uncontrolled region he costs what is printed
  Hunt: num('hunt'),
  Ballots: (v, c) => hold(E('votes', { n: c.n, of: 'ballots', to: toWhom(c) })),
  HandSize: (v, c) => hold(E('hand', { n: c.n, to: 'me' })),
  PreyHandSize: (v, c) => { const l = hold(E('hand', { n: c.n, to: 'prey' })); return c.card.name === 'Tomaine' ? also(under(l, { count: { of: { kind: 'vampire', sects: ['Sabbat'], side: 'prey', ready: true }, min: 1 } }), { _read: /^TargetSeatControlsReadySect$/ }) : l; },      // Tomaine: "your prey controls a ready Sabbat vampire"; High Priest Angra Mainyu asks nothing of the prey
  EachMethuselahHandSize: (v, c) => hold(E('hand', { n: c.n, to: 'each' })),
  InterceptCap: (v, c) => hold(E('intercept', { max: c.n, to: toWhom(c) })),
  DisciplineCardsAddNoCapacity: { on: 'holds', more: true },      // Seterpenre: that Discipline cards leave his capacity alone is in no word of ours
  // votes under a condition
  VotesAgainstBloodHunt: (v, c) => hold(E('votes', { n: c.n, to: toWhom(c) }), T('when casting votes against a blood hunt referendum')),
  VotesInBloodHunt: (v, c) => hold(E('votes', { n: c.n, to: toWhom(c) }), T('in a blood hunt referendum')),
  // what somebody does in the polling step brings them: no number that stands
  VotesAfterEdgeBurned: (v, c) => then('polling', E('votes', { n: c.n, to: toWhom(c) }), T('a Methuselah burns the Edge for a vote')),
  EdgeVoteBonus: (v, c) => then('polling', E('votes', { n: c.n, to: 'me' }), T('you burn the Edge for a vote')),
  BurnVoteBonus: (v, c) => then('polling', E('votes', { n: c.n, to: 'me' }), T('you burn a political action card for a vote')),
  OwnerVotesInOwnBloodHunt: (v, c) => hold(E('votes', { n: c.n, to: 'me' }), T('in a referendum to call a blood hunt on this vampire')),
  BloodHuntVotesInFavor: (v, c) => hold(E('votes', { n: c.n, of: 'in favor' }), T('in a blood hunt referendum called on this vampire')),
  DoublesControllersVotes: () => hold([E('votes', { n: per('vote they cast'), to: vamp({}, true), when: 'counted' }), untouched(of({ left: 'that multiplies votes' }), vamp({}, true))]),
  VotesCastWithIt: () => also(hold(E('control', { of: 'votes', from: { kind: 'minion' }, to: 'card' }), T('when results are tallied; not those who abstain, and not when this vampire abstains')), { _for: 'each', _in: 'from' }),
  // what it pays more or less for
  BloodCostOff: cheaper('blood'),
  CostOff: (v, c, w) => cheaper(SALVADOR(c) ? 'blood' : null)(v, c, w),
  PoolCostOff: (v, c, w) => SALVADOR(c) && c.toWhom !== 'Itself' ? NONE : cheaper('pool')(v, c, w),
  BloodCostMore: onCards((a, c) => hold(cost(c.n, a, 'blood', payer(c)))),
  BloodCostMoreIfAny: (v, c) => hold(cost(c.n, of({ left: 'that costs blood' }), 'blood', toWhom(c))),
  ActionCost: (v, c) => { const l = paid('blood')(v, c); return c.card.name !== 'Black Annis' ? l : [also(under(l, but('hunt', 'rush')), { _read: /^OtherNonHuntAction$/ }), under(l, { act: 'rush' }, T('other than the enter combat action of her own text'))]; },      // "Other non-hunt actions": besides the one she has just been given
  ActionPoolCost: paid('pool'),
  ActionRecruitCostOff: onCards((a, c) => hold([cost(-c.n, 'recruit', null, toWhom(c), { if: [T('the action recruits a mage')] }), cost(-c.n, 'employ', null, toWhom(c), { if: [T('the action employs a mage')] })])),
  LeaveTorporDiscount: (v, c) => hold(cost(-c.n, 'leave', 'blood', toWhom(c))),
  RescueDiscount: (v, c) => { const old = print(c).requires.some(r => D().head(r) === 'OpponentOlder'), l = hold(cost(-c.n, 'rescue', 'blood', 'each'), acts(one(c)), old ? at(vamp({ older: true })) : []); return old ? also(l, { _read: /^OpponentOlder$/ }) : l; },      // the action costs less, whoever of the two pays [PIB 20110918]
  RescueCost: (v, c) => hold(cost(c.n, 'rescue', 'blood', 'each'), T('this vampire is the one rescued')),
  BecomeAnarchFree: (v, c) => { const t = toWhom(c); return hold(E('cost', { set: 0, of: 'anarch', pay: { blood: 0 }, to: isObj(t) ? { ...t, kind: 'vampire' } : t })); },      // only a vampire becomes Anarch
  TitleContestToll: (v, c) => hold(cost(c.n, 'contest', 'blood', toWhom(c)), T('this vampire contests a title')),
  TitleRivalsContestToll: (v, c) => hold(cost(c.n, 'contest', 'blood', { kind: 'vampire', other: true }), T('that vampire contests the title of this vampire')),
  CardContestToll: (v, c) => hold(cost(c.n, 'contest', 'pool', { kind: 'seat', side: 'others' }), T('they contest a card with you')),
  SeatCostOff: onCards((a, c) => hold(cost(-c.n, a, SALVADOR(c) ? 'pool' : null, 'me'))),
  CostOffPlayedOn: onCards((a, c) => hold(cost(-c.n, a, null, 'each'), T('the card is played on this vampire, and not by this vampire'))),      // "played on or by": once, not twice
  // a reduction he may give
  // an action card is paid for as the action resolves, a master card as it is played [rulebook:requirements-for-playing-cards]
  BloodCostOffOncePerTurn: (v, c) => may(toWhom(c), PAID, TURN, cost(-c.n, of({}), 'blood', 'card')),
  SeatCostOffOncePerTurn: onCards((a, c) => { const master = /"Master"/.test(JSON.stringify(print(c).requires)); return may('card', master ? 'master' : PAID, TURN, cost(-c.n, a, master ? 'pool' : null, 'me')); }),      // Matthew: "during your master phase"
  SeatPoolOffForRandomDiscard: onCards((a, c) => also(may('me', 'asPlayed', TURN, cost(-c.n, a, 'pool', 'me')), { price: { discard: 1, discardOf: RANDOM } })),
  LockForLocationDiscount: (v, c) => also(may('me', 'asPlayed', null, cost(-c.n, { kind: 'location', words: ['master'] }, 'pool', 'me')), { price: { lock: true } }),
  LockPaysLocationPoolWithBlood: () => also(may('me', 'asPlayed', null, [E('blood', { n: per('pool the location costs', -1), to: 'card' }), E('cost', { set: 0, of: { kind: 'location' }, to: 'me' })]), { price: { lock: true } }),      // his blood, not the user's: no price
  BloodPaysCost: onCards((a, c) => may('me', PAID, null, [E('blood', { n: -c.n, to: 'card' }), cost(-c.n, a, null, 'me')])),
  InvestmentsPayEquip: () => may('me', 'asPlayed', null, E('cost', { n: per('counter burned from an investment card you control', -1), of: GEAR, pay: { pool: 1 }, to: 'me' })),
  ContestPaidWithBlood: () => may('me', 'any', null, [E('blood', { n: per('pool paid this way', -1), to: vamp({ left: 'this vampire, or the one you are contesting' }) }), E('cost', { n: per('blood burned this way', -1), of: 'contest', pay: { pool: 1 }, to: 'me' })], T('you are contesting a vampire')),
  // what others pay
  BlockToll: (v, c) => toWhom(c) !== 'foe' ? hold(cost(c.n, 'attempt', 'blood', toWhom(c))) : also(hold(vampires(c) ? cost(c.n, 'attempt', 'blood', { kind: 'vampire' }) : toll(c.n, 'attempt', { kind: 'minion' }), acts('card')), { _for: 'blocker' }),      // "Vampires must burn 1 blood", "Minions must burn 1 blood or life"
  VoteAgainstToll: (v, c) => hold(cost(c.n, 'vote', 'blood', { kind: 'vampire' }, { lim: { n: 1, per: 'referendum', by: 'minion' } }), { act: 'political' }, acts('card'), T('the votes or ballots are cast against the referendum')),      // the first time a vampire casts its votes, not when they change afterwards [ANK 20221019]
  StrikeCardToll: (v, c) => hold(vampires(c) ? cost(c.n, of({ words: ['strike'] }), 'blood', 'foe') : toll(c.n, of({ words: ['strike'] }), 'foe'), { inCombat: true }),
  StrikesAgainstToll: (v, c) => [hold(toll(c.n, 'strike', 'foe'), T('the strike is against this vampire')), may('foe', 'strike', null, cannot('strike', 'foe'))],      // "may choose not to strike"
  FrenzyPlayedOnToll: (v, c) => hold(cost(c.n, of({ words: ['frenzy'] }), null, 'each'), T('the card is played on this vampire')),
  DirectedCostsBlood: (v, c) => hold(cost(c.n, 'act', 'blood', 'each'), at('card')),
  DirectedAtCostsPool: (v, c) => hold(cost(c.n, 'act', 'pool', 'each'), at('card')),
  DirectedAtAnnounceBlood: (v, c) => also(hold(cost(c.n, 'act', 'blood', { kind: 'vampire', notclans: ['Ravnos'] }, { when: 'announce' }), at({ left: 'this vampire, or a card or counter on it' })), { _read: /^Opponent/ }),
  TargetedCostsBlood: (v, c) => hold(toll(c.n, 'act', { kind: 'minion', side: 'others' }), at('card')),
  MasterTargetingCostsYou: (v, c) => hold(cost(c.n, of({ words: ['master'] }), 'pool', 'me'), T('the card targets this vampire')),
  WraithZombieBlockToll: (v, c) => then('attempt', E('put', { n: c.n, of: of({ side: 'blocker' }), from: 'library', to: 'ash' }), ready('card'), actor({ kind: 'ally', breeds: ['wraith', 'zombie'] })),      // no price of ours is a card of a library
  // what he cannot do
  CannotBlock: ban('block'),
  CannotAct: ban('act'),
  CannotDiablerize: ban('diab'),
  CannotRescue: ban('rescue'),
  CannotHunt: ban('hunt', { normal: true }),      // Kyoko Shinsegawa: "cannot hunt as normal"
  NoPoliticalActions: ban('political'),
  NoDirectedActions: ban('act', {}, { dir: true }),
  NoUndirectedButHunt: ban('act', {}, { dir: false }, but('hunt')),
  NoActionAfterAnother: ban('act', {}, T('any minion has already performed an action this turn')),
  NoActionCards: ban(of({ words: ['action'] })),
  // one sentence is a number for each Discipline in theirs: "cannot play cards that require Necromancy or Blood Sorcery" (Ferox)
  CannotPlay: onCards((a, c) => { const same = (c.def.printed || []).filter(p => p.stat === 'CannotPlay' && p.to === print(c).to && p.requires.length === 1 && D().head(p.requires[0]) === 'PlayedRequiresDiscipline'), first = same.length > 1 && same.includes(print(c));
    return first && same[0] !== print(c) ? { none: true } : hold(cannot(first ? needs(same.map(p => D().load(p.requires[0]))) : JSON.stringify(a) === '{"kind":"card","words":["reaction"]}' ? 'react' : a, toWhom(c))); }),
  NoCombatEnds: ban('end'),
  NoPressToEnd: ban('press', { press: 'end' }),
  NoPressToContinue: ban('press', { press: 'continue' }),
  NoManeuverToLong: ban('maneuver', { range: 'long' }),
  NoEquipment: ban(GEAR),
  NoRetainers: ban(STAFF),
  CannotUseWeapons: ban(WEAPON()),
  NoEquipmentOrRetainers: (v, c) => hold([cannot(GEAR, toWhom(c)), cannot(STAFF, toWhom(c))]),
  NoBlockOrRush: (v, c) => [hold(cannot('block', toWhom(c))), hold(cannot('rush', toWhom(c)), at(vamp({ clans: [D().load(((c.def.printed || [])[c.L._p] || { requires: [{}] }).requires[0])] })))],      // "or take actions to enter combat with them"
  CannotBlockUnlessAimedAt: ban('block', {}, T('the action is not directed at this vampire or at a card on this vampire')),
  CannotGainTitle: ban('gain title'),
  DoesNotUnlock: ban('unlock', { normal: true }),
  NoVotesAgainst: (v, c) => hold(cannot('vote', VOTERS(c)), T('the votes or ballots are cast against the referendum'), toWhom(c) === 'foe' ? acts('card') : []),
  NoVotesAgainstBloodHunt: ban('vote', {}, T('the votes or ballots are cast against a blood hunt referendum')),
  CastsNoVotesInCallersReferendum: (v, c) => hold(cannot('vote', VOTERS(c)), { act: 'political' }, acts('card')),
  // what others cannot do against him
  AlliesCannotBlock: () => hold(cannot('block', { kind: 'ally' }), acts('card')),
  SmallVampiresCannotBlock: (v, c) => hold(cannot('block', { kind: 'vampire', max: c.n }), acts('card')),
  CannotBeBlockedBy: (v, c) => also(hold(cannot('block', { kind: c.card.name === 'Makarios, The Seducer' ? 'vampire' : 'minion' }), acts('card')), { _for: 'blocker' }),      // "cannot be blocked by a vampire with a seduction counter"
  InterceptAgainst: (v, c) => also(hold(E('intercept', { n: c.n, to: Object.assign({ kind: 'minion' }, c.card.name === 'Miranda Sanova' ? { other: true } : {}) }), acts('card')), { _for: 'blocker' }),      // "other Brujah"
  NoBloodHunt: ban('bloodhunt'),
  NoBloodHuntIfDiablerized: () => then('leave', cannot('bloodhunt', 'each'), T('this vampire is diablerized')),
  FrenzyImmune: (v, c) => hold(untouched(of({ words: ['frenzy'] }), toWhom(c))),
  UntargetableByCard: onCards((a, c) => hold(untouched(a, toWhom(c)))),
  NoContractsOn: (v, c) => hold(untouched(of({ words: ['contract'] }), toWhom(c))),
  NoOthersMasterTargeting: (v, c) => hold(untouched(of({ words: ['master'], side: 'others' }), toWhom(c))),
  GehennaImmune: MORE,      // Karen Suadela: "Gehenna events do not affect her". She may be chosen, and nothing happens to her [LSJ 20081120-2]: that is not `cannot be the target`, and no other word says it
  OpponentsNoWeapons: () => hold(cannot(WEAPON(), 'foe')),
  OpponentsNoManeuverToClose: () => hold(cannot('maneuver', 'foe', { range: 'close' })),
  OpposingNoDodgeFirstRound: () => hold(cannot('dodge', 'foe'), { round: 1 }),
  // the block
  BlocksAnyVampire: (v, c) => may(toWhom(c), 'attempt', null, E('attempt'), actor({ kind: 'vampire', side: 'others' })),
  BlocksAsAlly: () => hold(counts({ kind: 'ally' }, 'card', { opt: true }), T('this vampire attempts to block')),
  NoLockForBlocking: ban('lock', { when: 'blocked' }, { blockedBy: 'self' }),
  BlockerDoesNotLock: () => also(hold(cannot('lock', { kind: 'minion' }, { when: 'blocked' }), acts('card')), { _for: 'blocker' }),
  MayBurnInsteadOfBlockLock: (v, c) => also(may(toWhom(c), 'blocked', TURN, cannot('lock', 'card'), { blockedBy: 'self' }), { price: { blood: c.n } }),
  MayDiscardInsteadOfBlockLock: (v, c) => also(may(toWhom(c), 'blocked', TURN, cannot('lock', 'card'), { blockedBy: 'self' }), { price: { discard: 1, discardOf: needs('aus') }, _read: /^HandHas$/ }),
  AttemptingBurnsForIntercept: () => also(may('blocker', 'attempt', ACTION, E('intercept', { n: 1 }), acts('card')), { who: { is: 'minion', kind: 'vampire', sects: ['Sabbat'], blocker: 'only' }, price: { blood: 1 }, _read: /^Opponent/ }),
  FailedBlockerBurns: (v, c) => also(then('declined', bleeds(c.n, { kind: 'minion' }), acts('card'), T('that minion attempted to block this vampire and failed')), { _for: 'blocker' }),
  LockFailedYoungerBlockers: () => then('after', E('lock', { to: { kind: 'vampire', younger: true } }), acts('card'), T('that minion attempted to block this vampire and failed')),
  LockFailedYoungerBlockersAfterResolution: () => then('after', E('lock', { to: { kind: 'vampire', younger: true } }), acts('card'), T('that minion attempted to block this vampire and failed')),
  FailedBlockBloodToPredatorsBishop: (v, c) => then('declined', E('move', { of: 'blood', n: c.n, from: 'card', to: { kind: 'vampire', side: 'predator', titles: ['bishop'], left: 'not at full capacity' } }), T('this vampire attempted to block a Sabbat vampire and failed')),
  AllyBlockerBurnsAtActionEnd: () => then('after', burn('blocker'), acts('card'), blocker({ kind: 'ally' }), T('combat occurs')),
  BlockerBurnsAfterBlockedCombat: (v, c) => then('after', E('blood', { n: -c.n, to: 'blocker' }), { blocked: true }, acts('card'), blocker({ kind: 'vampire' })),
  BurnsIfBlockerReady: (v, c) => then('after', E('blood', { n: -c.n, to: 'card' }), { blocked: true }, acts('card'), ready('blocker')),
  BurnsAfterUnsuccessfulAttempt: (v, c) => then('after', E('blood', { n: -c.n, to: 'card' }), T('this vampire attempted an unsuccessful action, or attempted to block but was not successful')),
  // the combat
  CombatPress: (v, c) => may(toWhom(c), 'press', times(COMBAT, c.n), press()),
  FirstRoundPress: (v, c) => may(toWhom(c), 'press', times(COMBAT, c.n), press(), { round: 1 }),
  FirstRoundManeuver: (v, c) => may(toWhom(c), 'range', times(COMBAT, c.n), E('maneuver', { n: 1 }), { round: 1 }),
  FirstRoundManeuverOrPress: (v, c) => { const l = may(toWhom(c), ['range', 'press'], times(COMBAT, c.n), [], { round: 1 }); delete l.fx; return also(l, { or: [{ fx: [E('maneuver', { n: 1 })] }, { fx: [press()] }] }); },
  MandatoryContinuePress: (v, c) => also(then('press', press('continue', { to: toWhom(c) })), { lim: COMBAT }),      // no "optional": it has to be used [advanced:4.8]
  ContinuePressToll: (v, c) => then('press', E('blood', { n: -c.n, to: 'foe' }), foe({ kind: 'vampire' }), T('the opposing vampire uses a press to continue combat')),
  AdditionalStrikeEachRound: (v, c) => also(then('more', E('strikes', { n: c.n, limited: true, to: toWhom(c) })), { lim: ROUND }),      // the same [advanced:1.1.1]
  StrikeGrantsLikeStrike: () => also(may('card', 'more', ROUND, E('strikes', { n: 1, limited: true }), T('this vampire strikes with a strike that requires Blood Sorcery [tha]; only usable for another such strike')), { _read: /^Played/ }),
  FirstStrike: (v, c) => hold(E('strike', { first: true, to: toWhom(c) })),
  GunFirstStrike: (v, c) => hold(E('strike', { kind: 'weapon', of: WEAPON('gun'), first: true, to: toWhom(c) })),
  AggravatedHandStrikes: (v, c) => hold(E('strike', { kind: 'hand', aggr: true, to: toWhom(c) })),
  MeleeWeaponStrikesUndodgeable: (v, c) => hold(E('strike', { kind: 'weapon', of: WEAPON('melee'), sure: true, to: toWhom(c) })),
  FirstRoundSorceryStrikes: () => hold(plays(LATE_STRIKES, null, 'card'), { round: 1 }),
  StrikesOnlyDodgeOrCombatEnds: (v, c) => also(hold(cannot('strike', toWhom(c)), T('the strike is neither a dodge nor combat ends'))),
  MeleeDamage: (v, c) => hold(E('damage', { n: c.n, of: 'melee weapons', from: toWhom(c), to: 'foe' })),
  WeaponStrikeDamage: (v, c) => hold(E('damage', { n: c.n, of: 'weapons', from: toWhom(c), to: 'foe' })),
  GunDamageAtLong: (v, c) => hold(E('damage', { n: c.n, of: 'guns', from: toWhom(c), to: 'foe' }), { range: 'long' }),
  RangedStrikeDamage: (v, c) => hold(E('damage', { n: c.n, of: 'ranged strikes', from: toWhom(c), to: 'foe' })),
  RangedStrikeSteal: (v, c) => hold(E('damage', { n: c.n, of: 'blood or life stolen by a ranged strike', from: toWhom(c), to: 'foe' })),
  StrikeSteal: (v, c) => also(then('strike', E('move', { of: 'blood', n: c.n, from: 'foe', to: toWhom(c) }), T('this vampire steals blood with a strike that requires ' + said('tha'))), { _read: /^Played/ }),      // Ardan Lane: "steals an additional blood"
  StrikeDamage: (v, c) => { const k = cardsOf(c); return also(hold(E('damage', { n: c.n, of: k.a.disc ? 'strikes that require ' + said(k.a.disc) : 'strikes', from: toWhom(c), to: 'foe' })), { _read: k._read }); },
  StrikeDamageLessAtLong: (v, c) => hold(E('damage', { n: -c.n, of: 'strikes', from: toWhom(c), to: 'foe' }), { range: 'long' }),
  AggravatedDamage: (v, c) => toWhom(c) === 'foe' ? also(hold(E('damage', { aggr: true, from: { kind: 'minion' }, to: 'card' })), { _for: 'foe', _in: 'from' }) : also(hold(E('damage', { aggr: true, from: toWhom(c), to: { kind: 'minion' } })), { _for: 'foe' }),
  AggravatedAsNormal: (v, c) => hold(E('damage', { of: 'aggravated', aggr: false, to: toWhom(c) }), c.card.name === 'Gotsdam, The Tired Warrior' ? { inCombat: true } : null),      // he prints "in combat"
  AggravatedAsNormalInCombat: (v, c) => hold(E('damage', { of: 'aggravated', aggr: false, to: toWhom(c) }), { inCombat: true }),
  DamageImmuneFromOpponent: (v, c) => /"Demon"/.test(JSON.stringify(print(c).requires)) ? also(hold(E('damage', { set: 0, from: { breeds: ['demon'] }, to: toWhom(c) })), { _read: /Subtype/ }) : also(hold(E('damage', { set: 0, from: { kind: 'minion' }, to: toWhom(c) })), { _for: 'foe', _in: 'from' }),      // Helena: demons are retainers as well as allies
  NoDamageFromOpponent: (v, c) => also(hold(E('damage', { set: 0, from: { kind: 'minion' }, to: toWhom(c) })), { _for: 'foe', _in: 'from' }),
  NoRetainerDamage: (v, c) => hold(E('damage', { set: 0, from: STAFF, to: toWhom(c) })),
  WeaponDamageImmune: (v, c) => hold(E('damage', { set: 0, of: 'weapons', to: toWhom(c) })),
  EnvironmentalClose: (v, c) => also(then('strike', E('damage', { n: c.n, env: true, to: 'foe' }), { range: 'close' }), { lim: ROUND }),
  EnvironmentalBeforeRangeAfterFirstRound: (v, c) => also(then('beforeRange', E('damage', { n: c.n, env: true, to: 'foe' }), { round: 'later' }), { lim: ROUND }),
  OpposingRetainersLoseText: () => hold(textless({ kind: 'retainer', on: { kind: 'minion', foe: true } })),
  AnimalRetainersLoseText: () => hold(textless({ kind: 'retainer', breeds: ['animal'] }), is('card', { any: [{ acting: true }, { fight: true }] })),
  AfterCombatOpponentBurns: (v, c) => then('after', bleeds(c.n, 'foe'), fights('card')),
  CorruptOnDamageOncePerCombat: (v, c) => also(then('strike', counter(c.n, 'foe', { of: 'corruption' }), { landed: true }), { lim: COMBAT }),
  HandStrikeShrinksCapacity: (v, c) => then('combatEnd', E('capacity', { n: -1, to: 'foe', for: 'game' }), foe({ kind: 'vampire' }), T('this vampire successfully inflicted ' + c.n + ' or more damage with a hand strike')),
  PoxOnConsecutiveHandDamage: () => then('strike', counter(1, 'foe', { of: 'pox' }), T('this vampire inflicts hand damage in consecutive rounds of a combat')),
  BurnedOverCombatDamage: (v, c) => then('any', burn('card'), T('this vampire takes more than ' + c.n + ' damage during a single combat')),
  OpponentOpenHandInCombat: (v, c) => under(hold(E('show', { of: 'hand', from: SEAT('foe'), to: 'each' })), c.card.name === 'Uriel' ? { inCombat: true } : null),
  // burned, in torpor, diablerie
  BurnsWhile: () => then('any', burn('card')),
  BurnedAfterTorpor: () => then('leave', burn('card'), T('this vampire goes to torpor')),
  ControllerBurnsPoolWhenBurned: (v, c) => then('leave', pool(-c.n, 'me'), T('this vampire is burned')),
  ControllerBurnsPoolIfBurnedInCombat: (v, c) => then('leave', pool(-c.n, 'me'), { inCombat: true }, T('this vampire is burned')),
  ControllerGainsPoolIfBurnedInCombat: (v, c) => then('leave', pool(c.n, 'me'), { inCombat: true }, T('this vampire is burned')),
  PoolToOpponentIfBurnedInCombat: (v, c) => then('leave', [burn('card'), pool(c.n, SEAT('foe'))], { inCombat: true }, T('this vampire is sent to torpor or burned')),
  DamageToOpponentIfBurnedInCombat: (v, c) => then('leave', E('damage', { n: c.n, unpreventable: true, env: true, to: 'foe' }), { inCombat: true }, T('this vampire is burned')),
  RemovedOnLeavingPlay: () => then('leave', E('put', { of: 'card', to: 'game' }), T('this vampire leaves play')),
  ToUncontrolledWhenBurned: (v, c) => then('leave', [E('put', { of: 'card', to: 'uncontrolled' }), E('transfers', { n: c.n, to: 'me', when: 'influence' })], T('this vampire is burned')),      // the transfers come at the start of the next influence phase
  ReturnsFromAshNextInfluence: () => may('me', phase('influence', 'mine'), null, E('put', { of: 'card', from: 'ash', to: 'uncontrolled' }), T('this vampire was burned from play since your last influence phase')),
  TorporInsteadOfBurn: (v, c) => [then('leave', [counter(1, 'card', { of: 'burn' }), E('torpor', { to: 'card' })], T('this vampire would be burned')), then('any', E('put', { of: 'card', to: 'game' }), { counters: { min: c.n } })],
  TorporInsteadOfBloodHuntBurn: () => then('leave', E('torpor', { to: 'card' }), T('a blood hunt is successfully called on this vampire')),
  // "after he commits diablerie", "when she diablerizes a vampire": in an action or not (Amaranth) [advanced:3.7.8.3]
  BloodAfterOlderDiablerie: (v, c) => may(toWhom(c), 'after', null, E('blood', { n: c.n }), is('diablerist', { named: c.card.name }), T('the victim was older')),
  UnlockAndBloodOnDiablerie: (v, c) => then('any', [E('unlock', { to: 'card' }), E('blood', { n: c.n, to: 'card' })], is('diablerist', { named: c.card.name })),
  PoolBurnAfterOlderDiablerie: (v, c) => then('any', pool(-c.n, { kind: 'seat', left: 'the controller of the diablerized vampire' }), is('diablerist', { named: c.card.name }), T('the victim was older')),
  OwnReadyVampiresGainOnDiablerie: (v, c) => then('any', E('blood', { n: c.n, to: { kind: 'vampire', side: 'mine', ready: true, other: true, n: 'all' } }), c.host === 'card' ? is('diablerist', { named: c.card.name }) : []),      // in an action or not. Codex of the Damned: its wrapper says who
  OwnYoungerVampiresMasterOnDiablerie: () => may('me', 'any', null, E('put', { of: 'a master: Discipline card from your ash heap, hand or library', to: { kind: 'vampire', side: 'mine', ready: true, other: true, n: 'all', left: 'younger than the victim' }, opt: true })),
  MustDiablerizeOlder: () => hold(must('diab', 'card'), T('any older vampires are in torpor that this vampire may diablerize, unless this vampire must hunt')),
  // it unlocks
  UnlockAfterSuccessfulBleed: () => then('after', E('unlock', { to: 'card' }), { act: 'bleed' }, { success: 'bleed' }, acts('card')),
  UnlockAfterNonHuntSuccess: () => also(then('after', E('unlock', { to: 'card' }), but('hunt'), { success: true }, acts('card')), { lim: TURN }),
  UnlockAfterAniAction: () => also(then('after', E('unlock', { to: 'card' }), { success: true }, acts('card'), T('the action requires ' + said('ani'))), { lim: TURN }),
  UnlockAfterEmploy: () => then('after', E('unlock', { to: 'card', when: 'turnEnd' }), { act: 'employ' }, { success: true }, acts('card')),
  MayUnlockAfterSuccessfulHunt: (v, c) => may(toWhom(c), 'after', TURN, E('unlock'), { act: 'hunt' }, { success: 'hunt' }, acts('card')),
  RecruitsUnlockedOncePerTurn: () => [hold(cannot('lock', 'card', { when: 'announce' }), { act: 'recruit' }, acts('card')), hold(cannot('recruit', 'card'), T('this vampire has performed a recruit ally action this turn'))],
  HuntBloodToPool: (v, c) => may('me', 'after', null, E('move', { of: 'blood', n: c.n, from: 'card', to: 'me' }), { act: 'hunt' }, { success: 'hunt' }, acts('card')),
  HuntBloodElsewhere: (v, c) => may(toWhom(c), 'after', null, E('move', { of: 'blood', n: c.n, from: 'card', to: { kind: 'vampire', side: 'mine', other: true } }), { act: 'hunt' }, { success: 'hunt' }, acts('card')),
  DamagesSuccessfulDirectedActors: (v, c) => then('after', E('damage', { n: c.n, env: true, to: 'actor' }), { dir: true }, { success: true }, { atMe: true }),
  // the referendum
  AgainstCastersBurnBlood: (v, c) => then('counted', E('blood', { n: -c.n, to: { kind: 'vampire', n: 'all', left: 'who cast votes or ballots against the referendum' } }), { act: 'political' }, acts('card')),
  AgainstMethuselahsBurnPool: (v, c) => then('counted', pool(-c.n, { kind: 'seat', left: 'who cast votes or ballots against the referendum, or whose minions did' }), { act: 'political' }, acts('card')),
  DamagesAgainstVoterForBlood: (v, c) => also(may(toWhom(c), 'counted', { n: 1, per: 'referendum' }, E('damage', { n: c.n, to: 'aim' }), { act: 'political' }, acts('card')), { price: { blood: 1 }, aim: { kind: 'vampire', ready: true, left: 'who cast votes or ballots against the referendum' } }),
  BloodIfAbstained: (v, c) => may(toWhom(c), 'after', { n: 1, per: 'referendum' }, E('blood', { n: c.n }), { act: 'political' }, T('this vampire abstained')),
  BloodPerOnlyAgainstMethuselah: (v, c) => then('counted', E('blood', { n: per('Methuselah casting no votes in favor and 1 or more votes against', c.n), to: 'card' })),
  BloodWhenEdgeBurnedForVote: (v, c) => then('polling', E('blood', { n: c.n, to: 'card' }), T('a Methuselah burns the Edge for a vote')),
  CancelerBurnsPool: (v, c) => then('asPlayed', pool(-c.n, { kind: 'seat', left: 'the one that cancels it' }), T('a political action card this vampire plays or a referendum this vampire calls is canceled')),
  ShowsReferendumReplacements: () => also(hold(E('show', { of: 'the cards drawn to replace those played or discarded', from: 'each', to: 'me' }), ready('card')), { when: 'polling' }),
  // the Methuselah: draws, looks, phases
  ExtraDrawOnReplace: () => may('me', 'asPlayed', null, E('draw', { n: 1 }), T('you replace a card this vampire played')),
  ExtraDrawOnPlay: () => may('me', 'asPlayed', null, E('draw', { n: 1 }), T('this vampire plays the card')),
  RedrawOncePerTurn: () => also(may('me', 'any', TURN, [E('put', { of: 'the card you draw from your library', to: 'library', place: 'bottom' }), E('draw', { n: 1 })], T('you draw a card from your library'))),
  DrawAfterOthersMaster: () => may('me', 'asPlayed', null, E('draw', { n: 1 }), T('another Methuselah plays a master card')),
  ReplacesFromPrey: () => may('me', 'asPlayed', null, [E('draw', { n: 1, from: 'prey' }), E('show', { of: 'the card drawn, as long as it is in your hand', from: 'me', to: 'each' })], T('you play a card, instead of the replacement from your own library')),
  LooksAfterMaster: () => may('me', 'asPlayed', null, E('show', { of: 'hand', from: 'caster' }), T('a Methuselah plays a master card')),
  LooksAfterDiscardAction: () => may('me', phase('discard', 'beside'), null, E('show', { of: 'hand', from: 'whose' }), ready('card'), T('they used a discard phase action')),
  SeesOwnLibraryTop: () => may('me', 'any', null, E('show', { of: 'library', n: 1, from: 'me' })),
  SeesOwnCryptTop: () => may('me', 'any', null, E('show', { of: 'crypt', n: 1, from: 'me' })),
  DiscardsToLibrary: () => may('me', phase('discard', 'mine'), null, E('put', { of: 'the cards you discarded during this discard phase', to: 'library', place: 'shuffled' }), ready('card'), T('at the end of the phase')),
  SwapsEquipmentFromPrey: () => may('me', 'after', null, [E('show', { of: 'hand', from: 'prey' }), E('put', { of: Object.assign({ side: 'prey', where: 'hand' }, GEAR), to: 'card', opt: true }), E('discard', { n: 1, of: 'the original equipment card', if: [T('this vampire takes an equipment from that hand')] })], { act: 'equip' }, { success: true }, acts('card'), T('the equipment came from your hand')),
  MillsPlayedActionCopy: () => [may('me', 'asPlayed', null, E('put', { of: 'another copy of the card', from: 'library', to: 'ash' }), T('this vampire plays an action card')), then('after', E('put', { of: 'that copy', from: 'ash', to: 'hand' }), { success: true }, acts('card'), T('a copy was moved that way'))],
  RecyclesCanceled: () => may('me', 'asPlayed', null, E('put', { of: 'that card', from: 'ash', to: 'library', place: 'shuffled' }), T('the card you play is canceled')),
  HoldsReplacementsWhileActing: () => hold(cannot('replace', 'me', { for: 'action' }), acts('card')),
  HoldsReplacementsWhileUnlocked: () => hold(cannot('replace', 'me', { for: 'turn' }), is('card', { locked: false }), T('it is your turn')),
  CombatCardsHeldUntilUnlock: () => hold(cannot('replace', 'me', { for: 'unlock' }), T('the card is a combat card this vampire played')),
  EdgePoolToHost: () => may('me', phase('unlock', 'mine'), null, E('move', { of: 'pool', n: per('pool gained from the Edge'), from: 'me', to: 'card' }), T('you gain pool from the Edge')),
  PoolAtTurnStart: (v, c) => also(then(phase('unlock', 'mine'), pool(c.n, 'me'), T('this vampire is unlocked at the beginning of your turn')), { _read: /^HostUnlocked$/ }),      // one condition, asked before anything unlocks
  DiscardPhaseActions: (v, c) => then(phase('discard', 'mine'), E('dpa', { n: c.n, to: 'me' })),      // "during your discard phase", "at the start of" it: a moment, and not a number that holds
  Transfers: (v, c) => then(phase('influence', 'mine'), E('transfers', { n: c.n, to: 'me' })),
  TwoMasterPhaseActions: () => then(phase('master', 'mine'), E('mpa', { set: 2, to: 'me' })),
  MasterPhaseActionAtStart: (v, c) => then(phase('master', 'mine'), E('mpa', { n: c.n, to: 'me' })),
  PoolForNextMasterAction: (v, c) => also(may('me', 'asPlayed', null, E('mpa', { n: c.n, when: 'master' }), T('you play an out-of-turn master card')), { price: { pool: 1 } }),      // in the next master phase
  MasterDisciplineTrifles: () => hold(plays(of({ words: ['master', 'discipline'] }), { words: ['trifle'] }, 'each')),
  DefectsToRicherPrey: () => then(phase('unlock', 'mine'), E('control', { of: 'card', to: 'prey' })),
  // titles, contests, what it counts as
  PlaysAsPrince: playsAs({ titles: ['prince'] }),
  PlaysAsJusticar: playsAs({ titles: ['justicar'] }),
  PlaysAsCamarilla: playsAs({ sects: ['Camarilla'] }),
  PlaysAsAnySectAndClan: () => hold(['card', 'me'].map(to => plays(of({ left: 'that requires a sect or a clan' }), { left: 'of that sect or clan' }, to))),      // "You and Mata Hari can play"
  PlaysMissingAsBasic: () => hold(plays(DISCIPLINE, { left: 'with the basic level of that Discipline' }, 'card')),
  PlaysFromOwnAsh: onCards((a, c) => hold(plays(a, a.named === 'Blood Hunt' ? { titles: ['prince'] } : null, toWhom(c), { from: 'ash' }))),      // "from your hand or ash heap as a prince"
  PlaysPoliticalFromOthersAsh: () => [hold(plays(of({ words: ['political action'], side: 'others' }), null, 'card', { from: 'ash' })), then('any', E('put', { of: 'that card', to: 'game' }), T('a card played that way would be burned'))],
  MeetsRequirementsOncePerGame: () => ['card', 'me'].map(to => hold(plays(of({ left: 'that requires a clan, a sect or a trait that is not infernal' }), { left: 'of that clan or sect, or with that trait' }, to), T('each requirement only once each game'))),      // "to play any card": also those his controller plays [LSJ 20091015] [PIB 20130128]
  MeetsSectAndTitleRequirements: () => hold(plays(of({ left: 'that requires a title or a sect' }), { left: 'with that title, or of that sect' }, 'card')),
  AnyCircleForSanguinus: () => hold(counts({ left: 'a member of any circle' }, 'card'), T('a Blood Brother plays a card that requires ' + said('san'))),
  MasterDisciplineSuperior: (v, c) => hold(lvl('the Discipline of each master: Discipline card on it', { set: 2 }, toWhom(c))),
  RivalsYieldTitle: () => hold(must('yield', { kind: 'vampire', left: 'who contests the title of this vampire' }, { when: 'unlock' })),
  YieldsTitleInsteadOfContest: () => then('any', must('yield', 'card'), T("this vampire's title would be contested")),
  NeverContested: () => [hold(cannot('contest', 'card')), then('enter', burn('card'), T('a second one would enter play'))],
  YoungerEntrantsMayTurnAnarch: () => also(may({ kind: 'vampire', younger: true, side: 'mine', left: 'that you put in play from your uncontrolled region' }, 'enter', null, becomes({ sects: ['Anarch'] })), { price: { blood: 1 } }),
  CancelsPreyHuntingGround: () => may('card', 'any', null, E('cancel', { of: "the effects of one of your prey's hunting grounds" })),
  GrantsImbuedRecovery: () => also(may({ kind: 'imbued', left: 'incapacitated' }, phase('unlock', 'any'), null, [E('put', { of: 'self', to: 'ready' }), E('life', { n: 1 })]), { price: { conv: 2 } }),
  VandalBurns: NONE,      // the word that puts the counter there says it (Dominique)
  EntrantLife: (v, c) => also(then('enter', E('life', { n: c.n, to: { any: [{ kind: 'ally', breeds: ['wraith'] }, { kind: 'retainer', breeds: ['wraith'] }] } })), { _read: /^EntrantLabeled$/ }),      // Carmine Giovanni: "wraiths come into play with 1 additional life"
  ZombieStartingLife: (v, c) => then('enter', E('life', { n: c.n, to: { any: [{ kind: 'ally', breeds: ['zombie'], side: 'mine' }, { kind: 'retainer', breeds: ['zombie'], side: 'mine' }], left: 'that you recruit or employ' } }), T('you recruit or employ a zombie')),
  BurnsHavensReceived: () => [hold(cannot(of({ words: ['haven'] }), 'card')), then('enter', burn(of({ words: ['haven'] })), T('the haven would be put on this vampire'))],
};
/* as the frame takes it: the first line is the printed one itself, the others stand beside it */
const printed = p => Array.isArray(p) ? Object.assign({}, p[0], laid(p.slice(1))) : p, Stat = Object.fromEntries(Object.entries(texts).map(([k, r]) => [k, typeof r === 'function' ? (v, c, w) => printed(r(v, c, w)) : printed(r)]));

/* ---- Field: what the definitions keep in a field of its own, beside the printed numbers ---- a row gives whole lines */
const Field = {
  plays_as: (v, c) => (v.methuselah ? ['me', 'card'] : ['card']).map(to => hold(plays(of(c.card.name === 'Kemintiri' ? { clans: v.clans, notwords: ['master'] } : { clans: v.clans }), { clans: v.clans }, to))),      // "You and Gem can play cards requiring a Ventrue as if she were a Ventrue"
  plays_as_title: v => also(may('card', 'any', null, plays(of({ words: ['action'], titles: v.classes.map(title) }), { titles: v.classes.map(title) }, 'card')), { price: { blood: v.blood } }),
  recruits_as_if: v => hold(plays({ kind: 'ally', breeds: [spaced(v)] }, { left: 'meeting the requirements of that card' }, 'card')),
  lends_basic: v => hold(plays(needs(v.discipline), { disc: v.discipline }, { kind: 'vampire', side: 'mine' }, { pay: { blood: v.surcharge } })),      // Phagian: "with the cost increased by 1 blood"
  levels: (v, c) => hold(v.map(d => lvl(d, c.card.name === 'Maria Stone' ? superior(d) : { n: 1 }, 'card'))),      // she prints "superior Spiritus"
  superior_while: (v, c) => hold(v.disciplines.map(d => lvl(d, superior(d), 'card')), D().conds(v.requires, c, 'card', true)),
  pool_surcharge: v => v.map(n => hold(cost(1, { kind: 'card', named: n }, 'pool', 'each'), ready('card'))),
  merged_loses: v => { const w = [v.infernal && 'infernal', v.red_list && 'Red List'].filter(Boolean); return w.length ? hold(counts({ notwords: w }, 'card')) : NONE; },
};
/* ---- what a card in play changes ---- `h` is the minion it speaks of */
const NORMAL = { normal: true };                                                     // "as normal"
const MONSTER = actor({ kind: 'minion', left: 'that is a monster' });                  // the rulebook's word, printed on no monster
const INNOCENT = 'the one who plays the card has not committed diablerie since the last Gehenna event was played';
const choose = (c, of, among) => { if (c.L.on === 'play') c.L.pick = among ? { of, among } : { of }; return 'picked'; };      // the play line says what is chosen that is no card and nobody
const fleeting = c => /"Lasting(OnActor|OnChosen)"/.test(JSON.stringify((c.def.modes || [])[c.L._i] || {}));      // the card itself stays nowhere: what its layer says is an effect of the play
const on = make => (v, c) => make(host(c), v, c);                                  // a row about the minion the card is or lies on
const gone = (...ifs) => then('any', burn('card'), ...ifs), hostGone = (h, ...ifs) => then('any', burn(h), ...ifs);
const PLAYERS_SEAT = target({ left: 'who controls the minion that played this card' }), clan = (x, o) => vamp(Object.assign({ clans: [x] }, o)), theirs = { kind: 'minion', side: 'others' };
const TARGETED = [{ kind: 'ally' }, { kind: 'vampire', younger: true }];              // "allies and younger vampires"
const smaller = (n, what, ...ifs) => hold(toll(n, what, { any: TARGETED }), ...ifs);
const statTo = (v, to, c, ...ifs) => { const q = during(v.during); return q === undefined ? { miss: 'Stat during ' + JSON.stringify(v.during) } : given(v.stat, v.n, to, c, q, ...ifs); };
const requires = l => T('the action requires ' + said(l)), openHand = (...ifs) => hold(E('show', { of: 'hand', from: SEAT('foe'), to: 'each' }), ...ifs);
/* a card in play that pays for others: what may be done with it, and by whom */
const SPENT = per('counter burned', -1), pays = (who, price, e, ...ifs) => also(may(who, PAID, null, e, ...ifs), price ? { price } : {}), MINION = { kind: 'minion', side: 'mine' }, burned = (cards, to, blood) => E('cost', { n: SPENT, of: cards, ...(blood ? { pay: { blood: 1 } } : {}), ...(to ? { to } : {}) });
/* seven of them have an ability besides, for the action they pay for later: it is the same sentence, the frame leaves it out, and the moments stand here */
const LATE = { when: ['asPlayed', 'action', 'resolve'] };
const SOURCE = {
  Line: () => also(pays('me', { lock: true }, cost(-1, of({ words: ['action'] }), 'blood', vamp({}, true))), LATE),
  Shard: () => also(pays('me', { lock: true }, cost(-2, of({}), null, 'me'), { edge: 'me' }), LATE),
  LockPool: x => also(pays('me', { lock: true }, cost(-x, of({}), 'pool', 'me')), LATE),
  SunsetStrip: () => also(pays('me', { lock: true }, cost(-1, { any: [{ kind: 'ally', breeds: ['mortal'] }, { kind: 'retainer', breeds: ['mortal'] }] }, null, 'each')), LATE),
  Billionaire: () => pays('card', { lock: true }, cost(-1, { any: [GEAR, { kind: 'location' }] }, 'pool', { any: [SEAT('mine'), MINION] })),
  Cache: () => also(pays(MINION, { lock: true, counter: 'X' }, burned(GEAR)), LATE),                                    // what they pay for themselves has no `to`
  Hackerspace: () => also(pays(vamp({ sects: ['Anarch'] }, true), { counter: 'X' }, burned(GEAR)), { when: 'any' }),      // "an equipment they equip", whatever brings it
  Carnival: x => also(pays(clan(x, { side: 'mine' }), { counter: 'X' }, burned(of({ words: ['action'] }), undefined, true)), { when: 'announce' }),      // how many is part of the terms of the action [RTR 20111202]
  HostCounters: (x, h) => x.discipline ? pays(h, { counter: 'X' }, burned(needs(x.discipline), h, true)) : pays('me', { counter: 'X' }, burned(of({}), h, true)),      // Masochism: "whenever this vampire plays a card, you may"
  BearerEquip: (x, h) => also(pays(h, { counter: 'X' }, burned(GEAR, h)), LATE),
  HostBurnedForDiscipline: (x, h) => pays(h, { burn: true }, cost(-1, needs(x), 'blood', h)),
  HireRequiringClan: (x, h) => pays(h, { burn: true }, cost(-x.n, Object.assign({ clans: [x.clan] }, HIRED), null, h)),
  FocusBlood: (x, h, c) => fleeting(c) ? { fx: [cost(-1, of({ words: ['combat'] }), 'blood', 'self', { for: 'combat', opt: true, lim: COMBAT })] } : also(pays(h, { burn: true }, cost(-1, of({ words: ['combat'] }), 'blood', h)), { when: 'asPlayed' }),      // Inner Essence stays nowhere: "once this combat"
};
const rows = {
  // numbers of the minion it speaks of
  Bearer: (v, c) => { const h = host(c), w = whoIf(v.who, h); return w === undefined ? undefined : /OnDiablerie$/.test(v.stat) ? given(v.stat, v.n, h, c, is('diablerist', { bearer: true, ...(w[0] || is()).is.a })) : statTo(v, h, c, w, (v.during || []).includes('Rescue') ? acts(h) : []); },
  BearerOnNonHunt: (v, c) => given(v.stat, v.n, host(c), c, but('hunt')),
  BearerPerCounter: (v, c) => { const h = host(c), w = whoIf(v.who, h); return w && STATS[v.stat] ? hold(E(STATS[v.stat], { n: per('counter'), to: h }), w) : undefined; },
  BleedPerLifeAbove: on((h, v) => hold(E('bleed', { n: per('life above ' + v + ' it has'), to: h }))),
  StrengthPerLife: on(h => hold(E('strength', { n: per('life it has'), to: h }))),
  HostStrengthPerLastRoundDamage: on(h => hold(E('strength', { n: per('point of damage successfully inflicted on it in the previous round of this combat'), to: h, for: 'round' }))),
  HostBaseStrength: on((h, v) => hold(E('strength', { set: v, to: h }))),
  BearerStrengthVsSect: on((h, v) => hold(E('strength', { n: v.n, to: h }), foe({ kind: 'vampire', sects: [v.sect] }))),
  HostCapacity: on((h, v) => hold(E('capacity', { n: v, to: h }))),
  HostCapacityDown: on((h, v) => hold(E('capacity', { n: -v, min: 1, to: h }))),      // each of them prints that it cannot go below 1
  BearerCapacity: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('capacity', { n: v.n, to: h }), w); }),
  CapacityToOthers: on((h, v) => hold(E('capacity', { n: v[0], to: h }), is(h, { sects: [v[1]] }), T("for non-Orun cards played by Methuselahs other than this vampire's controller"))),
  CapacityCapByCounters: hold(counts(vamp({ left: 'with as much capacity as there are counters on this card, 1 at least' }), vamp({ left: 'with capacity greater than the number of counters on this card' }))),
  BearerHunt: on((h, v) => hold(E('hunt', { n: v, to: h }))),
  BearerHuntOncePerTurn: on((h, v) => also(then('resolve', E('blood', { n: v, to: h }), { act: 'hunt' }, { success: 'hunt' }, acts(h)), { lim: TURN })),
  DirectedActionStealth: on((h, v) => hold(E('stealth', { n: v.n, to: v.host_only ? h : { kind: 'minion' } }), { dir: true })),
  BearerStealthOnActionsRequiring: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('stealth', { n: v.n, to: h }), w, requires(v.disciplines)); }),
  StealthOnAnarchActions: on((h, v) => hold(E('stealth', { n: v, to: h }), is(h, { sects: ['Anarch'] }), T('the action requires an Anarch'))),
  BearerStealthBleedingPlayer: on((h, v) => hold(E('stealth', { n: v, to: h }), { act: 'bleed' }, PLAYERS_SEAT)),
  // whom it bleeds, whom it blocks
  HostBleedAgainstRemembered: on((h, v, c) => hold(E('bleed', { n: v, to: h }), target({ left: c.card.name === 'Bear-Baiting' ? 'who controlled the vampire that blocked' : 'who controlled the burned vampire' }))),      // whom: each card's own words (the other is Draught of the Soul)
  HostBleedAgainstPrey: on((h, v) => hold(E('bleed', { n: v, to: h }), target({ side: 'prey' }))),
  HostBleedAgainstController: on((h, v) => hold(E('bleed', { n: v, to: h }), { act: 'bleed' }, { atMe: true })),
  HostBleedAgainstSeatWithReadySect: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('bleed', { n: v.n, to: h }), w, { count: { of: { kind: 'vampire', side: 'target', ready: true, sects: [v.sect] }, min: 1 } }); }),
  BearerBleedAgainstByController: on((h, v) => hold(E('bleed', { n: v, to: h }), PLAYERS_SEAT)),
  HostInterceptVsVampires: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('intercept', { n: v.n, to: h }), w, actor({ kind: 'vampire' })); }),
  HostInterceptVsActingClan: on((h, v) => hold(E('intercept', { n: v.n, to: h }), actor({ clans: [v.clan] }))),
  HostInterceptVsDirected: on((h, v) => hold(E('intercept', { n: v, to: h }), { dir: true })),
  HostInterceptDirectedAtYou: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('intercept', { n: v.n, to: h }), w, h === 'bearer' ? target({ side: 'bearer' }) : { atMe: true }); }),
  HostInterceptOnBleedAtYou: on((h, v) => hold(E('intercept', { n: v, to: h }), { act: 'bleed' }, { atMe: true })),
  HostInterceptOnActionsRequiring: on((h, v) => hold(E('intercept', { n: v.n, to: h }), requires(v.disciplines))),
  HostInterceptVsChosen: on((h, v) => hold(E('intercept', { n: v, to: h }), is('chosen', { acting: true }))),
  HostInterceptVsMithraic: on((h, v) => hold(E('intercept', { n: v, to: h }), at({ any: [{ named: 'Mithras' }, { left: 'a Mithraic Mysteries card or member' }] }))),
  BearerInterceptOnModifier: on((h, v) => also(then('asPlayed', E('intercept', { n: 1, to: h, early: true }), { played: 'a vampire plays an action modifier card requiring ' + said(v) }), { lim: ACTION })),      // once each action [ANK 20230116]
  // its votes
  HostVoteWhenCalling: on((h, v, c) => { const w = v.map(bearerOf); if (w.some(x => !x)) return undefined; const a = w.every(x => x.clans) ? { clans: [].concat(...w.map(x => x.clans)) } : w.length === 1 ? w[0] : { any: w }; return hold(E('votes', { n: 1, to: h }), is(h, /^Fee Stake/.test(c.card.name) ? also(a, { sects: ['Anarch'] }) : a), { act: 'political' }, acts(h)); }),      // "while this Anarch is Toreador ..."
  HostTitleVoteMinus: on((h, v) => hold(E('votes', { n: -v, to: h }), is(h, { titled: true }))),
  HostVotePerThree: on((h, v) => hold(E('votes', { n: per('three Orun on it, counted once for all of them'), to: h }), is(h, { sects: [v] }))),      // [LSJ 20051204]
  HostVotesPerCounterWhenCalling: on(h => hold(E('votes', { n: per('counter'), to: h }), { act: 'political' }, acts(h))),
  HostVotesPerGehennaInPolitics: on(h => hold(E('votes', { n: per('Gehenna card in play'), to: h }), { act: 'political' })),
  HostVotesPerOwnBlackHand: on(h => hold(E('votes', { n: per('ready Black Hand vampire you control'), to: h }), is(h, { words: ['Black Hand'] }))),
  HostVotesWhenCallerOfClan: on((h, v) => hold(E('votes', { n: v.n, to: h }), is(h, { clans: [v.clan], titled: false }), { act: 'political' }, actor({ clans: [v.clan] }))),
  HostVotesWhenCallerYounger: on((h, v) => hold(E('votes', { n: v, to: h }), { act: 'political' }, actor({ kind: 'vampire', younger: true }))),
  HostVotesWhileControlling: on((h, v) => hold(E('votes', { n: v.n, to: h }), { count: { of: { named: v.name, side: 'mine' }, min: 1 } })),
  BearerPrints: (v, c) => { const L = flat(v.map(p => given(p.stat, p.n, host(c), Object.assign(Object.create(c), { print: p })))), own = L.filter(l => l.on); return own.length < L.length ? own.map((l, i) => i ? l : also(l, MORE)) : own; },
  // its Disciplines
  DisciplineLevel: on((h, v) => hold([lvl(v, { n: 1 }, h), E('capacity', { n: 1, to: h })])),
  // `picked`: what was chosen as the card was played, which its play line says
  ChosenDisciplineLevel: on((h, v, c) => choose(c, 'discipline') && hold([lvl('picked', { n: 1 }, h)].concat(c.card.name === 'Sanguine Instruction' ? E('capacity', { n: 1, to: h }) : []))),      // Spontaneous Power and Agent of Power give no capacity, by text and by the rules director's answer of 21 Nov 2018 (usenet.krcg.org/t/vekn-77175), whatever the word says
  // Striga, Maleficia: no Discipline that it has a level of, but cards it may play, with two of them the superior ones
  BearerDisciplineLevel: on((h, v, c) => /^(Striga|Maleficia)$/.test(c.card.name) ? [hold(plays(needs(v), null, h)), hold(plays(needs(v.toUpperCase()), null, h), { count: { of: { kind: 'card', named: c.card.name, on: { bearer: true } }, min: 2 } })] : hold(lvl(v, { n: 1 }, h))),
  BearerChosenDisciplineLevel: on((h, v, c) => choose(c, 'discipline') && hold(lvl('picked', { n: 1 }, h))),
  BearerClanDisciplineLevel: (v, c) => hold(lvl(/^Vial of Zapathasura/.test(c.card.name) ? choose(c, 'discipline', ['ani', 'obf', 'pre']) : v.discipline, { n: 1 }, host(c)), is(host(c), { clans: [v.clan] })),      // theirs has a mode for each of the three that may be chosen
  BearerClanChosenDisciplineLevel: on((h, v) => hold(lvl('picked', { n: 1 }, h), is(h, { clans: [v] }))),
  BearerSuperiorDiscipline: on((h, v) => hold(lvl(v, superior(v), h))),
  BearerChosenSuperiorDiscipline: on((h, v, c) => choose(c, 'discipline') && hold(lvl('picked', { set: 2 }, h))),
  BearerSuperiorIfHas: on((h, v) => hold(lvl(v, { set: 2 }, h), is(h, { disc: v }))),
  BearerCounterLevels: on((h, v) => { const seen = []; v.forEach((d, i) => { const s = seen.find(x => x.d === d); if (s) s.n++; else seen.push({ d, n: 1, from: i }); }); return hold(seen.map(s => lvl(s.d, { n: per(s.from ? 'counter above ' + s.from : 'counter', 1, s.n) }, h))); }),
  // it cannot
  HostCannotBlock: on(h => hold(cannot('block', h))),
  CannotBlockVampires: on(h => hold(cannot('block', h), actor({ kind: 'vampire' }))),
  HostCannotBlockUndirected: on(h => hold(cannot('block', h), { dir: false })),
  HostCannotBlockOlder: on(h => hold(cannot('block', h), actor({ kind: 'vampire', older: true }))),
  HostCannotBlockCardController: on(h => hold(cannot('block', h), actor({ side: 'mine' }))),
  HostCannotBlockBy: on(h => hold(cannot('block', h), acts('player'))),
  BearerBlocksAndReactsOnlyWhenTargeted: on(h => hold([cannot('block', h), cannot('react', h)], T('during undirected actions and actions that are not directed at this vampire'))),
  HostDoesNotUnlock: on(h => hold(cannot('unlock', h, NORMAL))),
  CardDoesNotUnlock: hold(cannot('unlock', 'card', NORMAL)),
  CastsNoVotes: on(h => hold(cannot('vote', h))),
  CastsNoVotesInBloodHuntOnBearer: on(h => hold(cannot('vote', h), T('in a referendum to call a blood hunt on this vampire'))),
  OnlyActions: on((h, v) => { const k = v.map(x => (DURING[x] || {}).act); return k.some(x => !x) ? undefined : hold(cannot('act', h), v.length ? but(...k) : []); }),
  OnlyActionsBurningThis: on(h => hold(cannot('act', h), T('the action does not burn this card'))),
  OnlyDiablerieWhileAble: on(h => [[cannot('act', h), but('diab', 'hunt')], [cannot('hunt', h), T('unless this vampire must hunt')]].map(([e, x]) => hold(e, x, T('there are any vampires in torpor that this vampire can diablerize')))),      // "if they must hunt, they can choose to diablerize instead": he hunts or he diablerizes [LSJ 20081213-2]
  HostNoDirectedActions: on(h => hold(cannot('act', h), { dir: true })),
  HostCannotDiablerize: on(h => hold(cannot('diab', h))),
  HostCannotHunt: on((h, v, c) => hold(cannot('hunt', h, c.card.name === 'Legacy of Caine' ? NORMAL : {}))),      // his text: "cannot hunt as normal"; Talbot's Chainsaw: "cannot hunt"
  BearerCannotBleed: on(h => hold(cannot('bleed', h))),
  HostCannotBleed: on(h => hold(cannot('bleed', h), { atMe: true })),
  HostCannotRecruitOrEmploy: on(h => hold([cannot('recruit', h), cannot('employ', h)])),
  HostNoLeaveTorporAction: on(h => hold(cannot('act', h), { act: 'leave' })),
  HostCannotGainBlood: on((h, v, c) => { const m = (c.def.modes || [])[c.L._i] || {}, any = m.target && m.target.kind === 'Minion' && !/TargetVampire/.test(JSON.stringify(m.target.filter)); return hold((h === 'card' || /RaiseAshAlly/.test(JSON.stringify(m)) ? ['gain life'] : any ? ['gain blood', 'gain life'] : ['gain blood']).map(w => cannot(w, h))); }),
  HostNoNonAnarchTitle: on(h => hold(cannot('gain title', h), T('the title is not an Anarch one'))),
  HostHuntsToTorpor: on((h, v) => [hold(cannot('hunt', h)), then('any', [v.lock ? E('lock', { to: h }) : null, E('torpor', { to: h })], T('this vampire must hunt'))]),
  HostMustHunt: on(h => hold(must('hunt', h, { when: 'minion' }))),
  HostHuntsFirst: on(h => also(hold(must('hunt', h, { when: 'minion' }), is(h, { clans: ['Ventrue'] })), MORE)),      // Triole's Revenge: once each minion phase and as the first action: how, no condition
  HostBarredFromNewCombat: NONE,      // Left for Dead: no new combat follows at once, as he is not ready [LSJ 20020509]; later he may fight, and a rider burns him
  // cards it cannot play, have or use
  BearerNoReactions: on(h => hold(cannot('react', h))),
  BearerPlaysNoCards: on(h => hold(cannot(of({}), h))),
  BearerNoActionCards: on(h => hold(cannot(of({ words: ['action'] }), h))),
  BearerCannotPlay: on((h, v) => hold(cannot(of({ named: v }), h))),
  BearerCannotPlayDisciplines: on(h => hold(cannot(DISCIPLINE, h))),
  BearerCannotPlaySuperior: on(h => hold(cannot(of({ left: 'that requires a superior Discipline' }), h))),
  NoEquipmentHeld: on(h => hold(cannot(GEAR, h))),
  BearerCannotUseEquipment: on(h => hold(cannot(GEAR, h))),
  NoRetainersHeld: on(h => hold(cannot(STAFF, h))),
  NoEquipmentOrRetainers: on(h => hold([cannot(GEAR, h), cannot(STAFF, h)])),
  HostNoMeleeWeapons: on(h => hold(cannot(WEAPON('melee'), h))),
  HostNoRangedWeapons: on(h => hold(cannot(Object.assign(WEAPON(), { left: 'ranged' }), h))),
  NoRangedWeaponsExcept: on((h, v) => hold(cannot(Object.assign(WEAPON(), { left: 'ranged, except the ' + v }), h))),
  HostReactionsCanceledWhileLocked: on(h => then('asPlayed', E('cancel', { of: of({ words: ['reaction'] }) }), is(h, { locked: true }), { played: 'a reaction card this vampire plays' })),
  // who cannot block it
  AlliesCannotBlockBearer: on(h => hold(cannot('block', { kind: 'ally' }), acts(h))),
  ClanCannotBlockBearer: on((h, v) => hold(cannot('block', clan(v)), acts(h))),
  BigVampiresCannotBlockBearer: on((h, v) => hold(cannot('block', vamp({ min: v })), acts(h))),
  ChosenCannotBlockBearer: on(h => hold(cannot('block', 'chosen'), acts(h))),
  ChosenClanCannotBlockBearer: on((h, v, c) => choose(c, 'clan') && hold(cannot('block', vamp({ clans: ['picked'] })), acts(h))),
  OnlySubtypeBlocksUndirectedHunts: on((h, v) => hold(cannot('block', { kind: 'minion', none: [{ breeds: [spaced(v)] }] }), acts(h), { act: 'hunt' }, { dir: false })),
  InfernalCannotBlockOrStrikeBearer: on(h => [hold(cannot('block', { kind: 'minion', words: ['infernal'] }), acts(h)), hold(cannot('strike', { kind: 'minion', words: ['infernal'] }), fights(h))]),
  // what others get for or against it
  YoungerInterceptAgainstBearer: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('intercept', { n: v.n, to: { any: TARGETED } }), acts(h), w); }),
  VampiresInterceptVsBearer: on((h, v) => { const a = bearerOf(v.who); return a === undefined ? undefined : hold(E('intercept', { n: v.n, to: vamp(a) }), acts(h)); }),
  ByInterceptVsBearer: on((h, v, c) => hold(E('intercept', { n: v, to: 'player' }), acts(h), c.card.name === 'Bloodstone' ? is('player', { kind: 'vampire' }) : [])),      // Bloodstone: "this acting vampire", and an ally can equip
  ByInterceptVsBearerBleedingYou: on((h, v) => hold(E('intercept', { n: v, to: 'player' }), acts(h), { act: 'bleed' }, { atMe: true })),
  ByBleedAgainstHostController: on((h, v) => hold(E('bleed', { n: v, to: 'player' }), target({ side: 'bearer' }))),
  VampiresBleedAgainstHostController: on((h, v) => { const a = bearerOf(v.who); return a === undefined ? undefined : hold(E('bleed', { n: v.n, to: vamp(a) }), target({ side: 'bearer' })); }),
  CircleBleedWhileHostTorpid: on(h => hold(E('bleed', { n: 1, to: clan('Blood Brother', { circle: 'picked' }) }), is(h, { torpor: true }), target({ side: 'bearer' }))),
  ClanStrengthVsBearer: on((h, v) => hold(E('strength', { n: v.n, to: 'foe' }), foe({ clans: [v.clan] }))),
  TitledNonAnarchStrengthVsBearer: on((h, v) => hold(E('strength', { n: v, to: 'foe' }), foe({ kind: 'vampire', titled: true, notsects: ['Anarch'] }))),
  BearersOpponents: on((h, v) => [hold(E('strength', { n: v.strength, to: 'foe' })), may('foe', 'press', times(COMBAT, v.continue_presses), press('continue'))]),
  SectInterceptWhileHostBleeds: on((h, v) => hold(E('intercept', { n: v.n, to: vamp({ sects: [v.sect] }) }), { act: 'bleed' }, acts(h))),
  // whom it cannot be chosen by
  ImmuneToDirectedActions: on((h, v) => hold(untouched(needs(v), h), { dir: true })),
  AllyImmuneToDirectedActions: on((h, v) => hold(untouched(needs(v), h), { dir: true }, is(h, { kind: 'ally' }))),
  DirectedOnlyBy: on((h, v) => hold(untouched({ kind: 'minion', noDisc: v.join(' ') }, h), { dir: true })),
  NotDirectedAt: on(h => hold(untouched({ kind: 'minion' }, h), { dir: true })),
  NotDirectedByAllyOrCapacityAtMost: on((h, v) => hold(untouched({ any: [{ kind: 'ally' }, { kind: 'vampire', max: v }] }, h), { dir: true })),
  UntargetableByOthersWhileReady: on(h => hold(untouched(theirs, h), ready(h))),
  Haven: on(h => [hold(untouched(theirs, h)), hold(cost(1, of({ words: ['master'] }), 'pool', 'each'), T('the card targets this minion'))]),
  BearerFrenzyImmune: on((h, v) => hold(untouched(of({ words: ['frenzy'] }), h), v.capacity_at_least ? is(h, { min: v.capacity_at_least }) : [])),
  BearerShunsRequiring: on((h, v) => [hold([untouched(needs(v.disciplines), h), untouched(of({ clans: v.clans }), h)]), hold(cannot({ any: v.disciplines.map(d => needs(d)).concat(of({ clans: v.clans })) }, h, { how: 'have' })), then('any', burn({ any: [needs(v.disciplines), of({ clans: v.clans })], on: { bearer: true } }))]),      // "cannot have or be the target of": it may play them
  ShunsDiscipline: on((h, v) => [hold(untouched(needs(v), h)), hold(cannot(needs(v), 'each'), T('this ally is acting, blocking, or in combat'))]),
  NoNonLaibonTitleCards: on(h => [hold(untouched(of({ left: 'that requires a non-Laibon title' }), h)), hold(cannot(of({ left: 'that requires a non-Laibon title' }), 'each'), acts(h))]),
  NoBloodHuntOnHost: on(h => hold(cannot('bloodhunt', h))),
  NoEffectFromActionsRequiring: MORE,      // Lobotomy: "actions requiring Dominate or Presence have no effect on the attached ally": it may be their target
  // its combats: what it may do
  HostCombatPress: on((h, v) => may(h, 'press', times(COMBAT, v), press())),
  HostCombatPressVsSect: on((h, v) => may(h, 'press', COMBAT, press(), foe({ kind: 'vampire', sects: [v] }))),
  BearerFirstRoundEndPress: on(h => may(h, 'press', COMBAT, press('end'), { round: 1 })),
  ContinuePressOnHitOnce: on(h => may(h, 'press', COMBAT, press('continue'), { range: 'close' }, T('this weapon was used to strike and the opponent did not dodge the strike'))),
  HostFirstRoundMandatoryPress: on((h, v) => then('press', press('continue', { n: v, to: h }), { round: 1 })),
  AdditionalStrikeEachRound: on(h => also(then('more', E('strikes', { n: 1, limited: true, to: h })), { lim: ROUND })),
  AdditionalStrikeOnceEachCombat: on(h => also(then('more', E('strikes', { n: 1, limited: true, to: h })), { lim: COMBAT })),      // not "optional": it has to be made [advanced:1.1.1]
  BearerAggravatedHands: on(h => hold(E('strike', { kind: 'hand', aggr: true, to: h }))),
  UndodgeableStrikes: on(h => hold(E('strike', { sure: true, to: h }), { inCombat: true })),
  CloseStrikesWithThis: on((h, v, c) => hold(must('strike', h, { via: { kind: 'equipment', named: c.card.name } }), { range: 'close' }, T('if possible'))),
  BearerMayDeclineStrike: on(h => may(h, 'strike', null, cannot('strike', h))),
  // what it cannot do there
  BearerNoManeuver: on(h => hold(cannot('maneuver', h))),
  BearerNoManeuverToLong: on(h => hold(cannot('maneuver', h, { range: 'long' }))),
  HostCannotPress: on(h => hold(cannot('press', h))),
  HostNoAdditionalStrikes: on(h => hold(cannot('strikes', h))),
  HostNoRangedStrikes: on(h => hold(cannot('strike', h, { ranged: true }))),
  // its opponent
  NoCombatEndsAgainstHost: hold(cannot('end', 'foe')),
  OpposingVampiresNoCloseManeuver: on((h, v) => hold(cannot('maneuver', 'foe', { range: 'close' }), foe({ kind: 'vampire' }), is(h, { any: [{ kind: 'imbued' }, { has: [{ named: D().load(v.or_holding), n: 1 }] }] }))),
  BarsOpposingDisciplines: on((h, v) => [hold(cannot(needs(v), 'foe'), foe({ kind: 'vampire' })), hold(cannot(Object.assign(needs(v), { words: ['action modifier'] }), 'actor', { for: 'action' }), actor({ kind: 'vampire' }), T('this vampire attempts to block'))]),
  BlockCombatOpponentNoEquipment: hold(cannot(GEAR, 'foe'), { blocked: true }),
  FoesUpToCapacityNoStrikeFirstRound: on((h, v) => hold(cannot('strike', 'foe'), { round: 1 }, foe({ kind: 'vampire', max: v }))),
  FreezesAuspexFoeFirstRound: on(h => hold([cannot('maneuver', 'foe'), cannot('strike', 'foe')], { round: 1 }, foe({ kind: 'vampire', left: 'who has played a card that requires Auspex [aus] during this action' }))),
  OpponentOpenHandInCombat: on((h, v, c) => c.card.name === 'Owl Companion' ? openHand(fights(h)) : openHand()),      // "while the employer is in combat"
  OpenHandOfChosenBlocked: () => then('blocked', E('show', { of: 'hand', from: SEAT('chosen'), to: 'each', for: 'combat' }), { blockedBy: 'self' }, is('chosen', { acting: true })),
  OpponentHandSizeInCombat: on((h, v) => hold(E('hand', { n: -v, to: SEAT('foe') }), fights(h))),
  OpponentActsInCombat: hold(counts({ acting: true }, 'foe')),
  // damage: more, less, none, of another kind
  BearerImmuneNonAggravated: on(h => hold(E('damage', { set: 0, aggr: false, to: h }))),
  RetainerImmuneNonAggravated: hold(E('damage', { set: 0, aggr: false, to: 'card' })),
  MeleeWeaponDamageImmune: on(h => hold(E('damage', { set: 0, of: 'melee weapons', to: h }))),
  BearerInflictsNoCombatDamage: on(h => hold(E('damage', { set: 0, from: h, to: 'each' }), { inCombat: true })),
  OpposingDamageLess: on((h, v) => hold(E('damage', { n: -v, from: 'foe', to: h }))),
  DamageLessFromEach: on((h, v) => hold(E('damage', { n: -v, to: h }))),
  DamageCapPerEffect: on((h, v) => hold(E('damage', { max: v, to: h }))),
  BearerDamageAggravatedOnInfernal: on(h => hold(E('damage', { aggr: true, from: h, to: { kind: 'minion', words: ['infernal'] } }), { inCombat: true })),
  BearerAggravatedVsClan: on((h, v) => hold(E('damage', { aggr: true, from: h, to: 'foe' }), foe({ clans: [v] }))),
  WeaponDamage: v => hold(E('damage', { n: v, of: 'the weapon this card is on', to: 'foe' })),
  EquipmentPreventsMore: v => hold(E('prevent', { n: v, of: 'the equipment this card is on', opt: true, to: 'bearer' }), T('the equipment prevents damage in combat')),
  ControllersWeaponStrikeDamage: v => hold(E('damage', { n: v, of: 'weapons', from: { kind: 'minion', side: 'mine' }, to: 'foe' })),
  MendingCost: v => hold(E('cost', { n: per('blood it costs', v - 1), of: 'heal', pay: { blood: 1 }, to: vamp() }), T("the damage is from this weapon's strikes")),
  HostHealsPerBlood: on((h, v) => { const w = whoIf(v.who, h); return w && { on: 'use', who: { is: h }, when: 'any', if: w, more: true }; }),      // Regenerative Blood: 2 damage healed for each blood, in no word of ours
  // damage that comes by itself
  RetainerDamage: v => also(then('strike', E('damage', { n: v, ranged: true, env: true, to: 'foe' })), { lim: ROUND }),
  RetainerDamageClose: (v, c) => { const w = whoIf(v.when.who, host(c)); return w && also(then('strike', E('damage', { n: v.n, env: true, to: 'foe' }), { range: 'close' }, w, v.when.vs_acting ? foe({ acting: true }) : [], c.card.name === 'Ghoul Retainer' ? [T('it is the initial strike of the round'), T('the Ghoul Retainer does not use a weapon instead')] : []), { lim: ROUND }); },
  RetainerDamageWhen: (v, c) => { const w = whoIf(v.who, host(c)); return w && also(then('strike', E('damage', { n: v.n, ranged: true, env: true, to: 'foe' }), w), { lim: ROUND }); },
  RetainerBurnsWeaponOrDamagesClose: v => { const l = then('strike', [], { range: 'close' }); delete l.fx; return also(l, { lim: ROUND, or: [{ fx: [burn(Object.assign(WEAPON(), { on: { kind: 'minion', foe: true } }), { by: 'me' })] }, { fx: [E('damage', { n: v, env: true, to: 'foe', by: 'me' })] }] }); },      // the retainer does the one or the other: its controller chooses, not the one it falls on
  BackfiresAtLong: on((h, v) => then('strike', [burn('card'), E('damage', { n: v, aggr: true, env: true, to: h })], { range: 'long' }, T('the opposing minion inflicts any damage on this minion, even if it is prevented'))),
  HostDamagedWhenStriking: on((h, v) => then('strike', E('damage', { n: v, env: true, unpreventable: true, to: h }), T('this minion strikes'))),
  HostDamagedOnUnlock: on((h, v) => then('any', E('damage', { n: v.n, env: true, unpreventable: true, to: h }), is(h, { titles: [title(v.title)] }), T('this vampire unlocks'))),
  HostMartyrdom: on((h, v) => then('leave', [burn(h), E('damage', { n: v, aggr: true, to: 'foe' }), E('damage', { n: v, aggr: true, to: { kind: 'retainer', left: 'in the combat' } })], { inCombat: true }, is(h, { clans: ['Gargoyle'] }), T('this vampire is burned or sent to torpor'))),
  StealersTakeDamage: on(h => then('any', E('damage', { n: per('point stolen'), env: true, to: { kind: 'vampire', left: 'who steals life from it' } }), T('a vampire steals life from this ally'))),
  DamagesSuccessfulDirectedVampires: v => then('after', E('damage', { n: v, unpreventable: true, env: true, to: 'actor' }), { dir: true }, { success: true }, { atMe: true }, actor({ kind: 'vampire' })),
  LifePerFoeBloodLost: on(h => also(then('roundEnd', E('life', { n: per('blood the opposing vampire used to heal damage or prevent destruction this round'), to: h }), foe({ kind: 'vampire' })), { lim: ROUND })),
  // blood that comes or goes by itself
  BlockersOfHostBurn: on((h, v, c) => fleeting(c) ? X(E('blood', { n: -v, to: 'blocker', when: 'attempt', for: 'game', if: [{ passed: true }, aim({ acting: true }), blocker({ kind: 'vampire' })] })) : then('attempt', E('blood', { n: -v, to: 'blocker' }), acts(h), blocker({ kind: 'vampire' }))),
  HostBurnsBloodAfterSuccessfulBleed: on((h, v) => then('after', E('blood', { n: -v, to: h }), { act: 'bleed' }, { success: true }, acts(h))),
  HostBurnsOnAttempt: on((h, v) => then(['announce', 'attempt'], bleeds(v, h), T('this minion announces an action or attempts to block'))),
  HostBurnsToAttempt: on((h, v) => then(['announce', 'attempt'], bleeds(v, h), is(h, { kind: 'minion', left: 'that is a monster' }), T('this minion attempts an action or a block'))),
  BurnerVampireGainsBlood: on((h, v) => then('leave', E('blood', { n: v, to: { kind: 'vampire', side: 'others', left: 'that burned it' } }), T('a vampire controlled by another Methuselah burns this ally in combat or as an action'))),
  LifeFromHost: on(h => [then('any', bleeds(1, h), T('this card would burn a life or would otherwise be burned: instead of that')), then('any', burn(h), T('this minion cannot burn that blood or life'))]),
  SpentBloodToCard: v => may('me', 'asPlayed', null, counter(per('blood spent'), 'card', { of: 'blood' }), T('this vampire spends blood to play a card requiring ' + said(v))),
  Anathema: on(h => then('combat', [burn(h), pool(per('point of its capacity'), SEAT('foe'))], T("this vampire's blood is reduced to 0 in combat"))),
  MovesAsCombatBegins: on(h => [then('beforeRange', [E('put', { of: 'card', to: 'foe' }), E('move', { of: 'blood', n: 1, life: true, from: h, to: 'foe' })], { round: 1 }, fights(h)), also(may({ foe: true, sects: ['Anarch'] }, 'beforeRange', null, E('put', { of: 'card', to: 'aim' }), { round: 1 }, fights(h)), { aim: { kind: 'minion' } })]),      // an Anarch may move it onto anybody instead
  MovesClotsOnHit: may('me', 'strike', null, E('move', { of: 'clot', n: 1, from: 'card', to: 'foe' }), { landed: true }, T('an Anarch you control inflicts hand or melee weapon damage')),
  // counters on this card
  CounterInsteadOfUnlock: on(h => [then(phase('unlock', 'bearer'), [counter(-1, 'card'), cannot('unlock', h, NORMAL)]), gone({ counters: { max: 0 } })]),
  CountersPerDamageTaken: on(() => [then('any', counter(per('point of damage'), 'card', { of: 'rush' }), T('damage is successfully inflicted on this vampire')), then('any', counter(per("counter above this vampire's capacity", -1), 'card', { of: 'rush' }))]),
  CounterAtRoundEndIfDamaged: on(() => then('roundEnd', counter(1, 'card', { of: 'rush' }), T('this vampire took damage in this round'))),
  AllyBurnedInCombat: v => [then('after', [counter(1, 'card'), E('damage', { n: v.damage, unpreventable: true, env: true, to: 'actor' })], T('an ally is burned in combat with an acting vampire')), gone({ counters: { min: v.burn_at } })],
  CounterPerOwnTransfer: [then(phase('influence', 'mine'), counter(1, 'card'), T('you transfer a blood counter to the chosen vampire')), may('me', phase('influence', 'mine'), null, E('put', { of: 'chosen', from: 'uncontrolled', to: 'ready' }), T("the counters on the chosen vampire and on this card equal or exceed that vampire's capacity"))],
  CollectsInfernalUnlockPool: then(phase('unlock', 'mine'), counter(per('pool burned'), 'card'), T('you burn pool to unlock infernal minions you control using the infernal trait')),
  CountersBurnedInPredatorsDiscardPhase: then(phase('discard', 'predator'), E('counter', { set: 0, to: 'card' })),
  // when this card is burned
  BurnOverCapacity: v => gone(T('this ' + v[1] + ' has more ' + v[0].map(D().load).join(' and ') + ' than his or her capacity')),
  BurnWhileHostHolds: on((h, v) => gone(is(h, { has: [{ named: D().load(v), n: 1 }] }))),
  BurnUnlessHostHolds: (v, c) => gone(T('this minion is not ready or has fewer than ' + v.held.map(h => v.n + ' ' + D().load(h)).reverse().join(' or '))),
  BurnedByRangedAggravated: on(h => gone(T('any ranged aggravated damage is inflicted on ' + (h === 'card' ? 'this ally' : 'this vampire') + ', even if prevented'))),
  InfernalBound: on(h => gone(is(h, { notwords: ['infernal'] }))),
  NonInfernalBound: on(h => gone(is(h, { words: ['infernal'] }))),
  SectBound: gone(T('this vampire changes sect')),
  HostUnlockBound: gone(T('this minion unlocks')),
  BurnAtMethuselahCounters: gone(T('the number of counters on this card equals or exceeds the number of Methuselahs in the game')),
  BurnIfOthersControlSubtype: v => gone({ count: { of: { kind: 'ally', breeds: [spaced(v)], side: 'others' }, min: 1 } }),
  BurnWhileHostControllerPoolBelow: v => gone(T("this minion's controller has less than " + v + ' pool')),
  BurnsAfterBearerDiablerizes: on(h => then('after', burn('card'), is('diablerist', { bearer: true }))),      // Trophy: Diablerie: "burn this card at the end of the action"
  BurnsAsBearerDiablerizes: gone(T('this vampire commits diablerie')),
  BurnsWhenHostFailsToBlockVampire: gone(T('this vampire attempts to block a vampire but is not successful')),
  BurnsWithChosen: gone(T('the chosen vampire is burned')),
  ChosenBound: gone(is('player', { ready: false })),
  ChosenUncontrolledBound: gone(T('the chosen vampire leaves the uncontrolled region')),
  GehennaBound: gone({ count: { of: { kind: 'card', gehenna: true }, max: 0 } }),
  SeraphBound: [gone({ count: { of: { kind: 'vampire', words: ['Seraph'], side: 'mine', ready: true }, max: 0 } }), gone(T('this vampire otherwise loses the title'))],      // Praetorian Backer: the half in brackets is in no word of theirs
  // "he or she burns one Aye", "one Orun": not each of them
  BurnOneOnBurning: on((h, v) => then('any', burn({ n: 1, kind: 'card', named: 'Aye', on: { bearer: true } }), is(h, { sects: [v] }), T('this vampire burns a minion, equipment or location in play: one Aye for each, however many are on this vampire'))),
  BurnOneOnSuccess: on((h, v) => also(then('after', burn({ n: 1, kind: 'card', named: 'Orun', on: { bearer: true } }), is(h, { sects: [v] }), acts(h), T('this vampire successfully bleeds for more than 2 or successfully performs an action directed at a non-mortal minion')), { lim: { n: 1, per: 'action', by: 'minion', of: 'card' } })),      // however many Orun the vampire has [LSJ 20090603]; after the combat, where the action was to enter one [ANK 20240809]
  // when the minion is burned
  HostBurnedIfMortal: on(h => hostGone(h, is(h, { breeds: ['mortal'] }))),
  HostBurnedAtCountersOverCapacity: on(h => hostGone(h, T("the number of poison counters on this card is greater than this vampire's capacity"), T('at the end of the current action or combat'))),
  HostBurnedOverCounters: on(h => hostGone(h, T("the number of counters on this card is greater than this vampire's capacity"))),
  HostBurnedIfHuntsAtCapacity: on(h => then('resolve', burn(h), { act: 'hunt' }, { success: true }, acts(h), T('this vampire is at full capacity'))),      // not when the hunt is blocked [TOM 19951212-3]
  BodyBurnedWithoutDisciplineCards: on(h => hostGone(h, T('this vampire has no capacity-increasing Discipline cards'))),
  HostForgottenWhenBurned: on(h => then('leave', [E('put', { of: h, to: 'game' }), E('put', { n: 'all', of: vamp({ other: true, left: 'with the same name, in any crypt, uncontrolled region or ash heap' }), to: 'game' })], T('this vampire is burned'))),
  BlockingVampireBurnedAfterCombat: on(h => then('after', burn('blocker'), { blocked: true }, acts(h), blocker({ kind: 'vampire' }))),
  RemovesPreyBurningMinions: then('leave', [E('put', { of: 'that minion', to: 'game' }), counter(1, 'card', { of: 'soul' })], T('a minion controlled by your prey would be burned')),
  StealReplacedByBurn: on((h, v) => then('resolve', [burn(h), E('damage', { n: v, unpreventable: true, env: true, to: 'actor' })], { act: 'theft' }, { success: true }, T('the action steals this minion'))),
  HostStealsOpposingAllyOnBurn: on((h, v) => then('leave', [E('control', { of: 'foe', to: 'me' }), E('lock', { to: 'foe' }), E('life', { n: v, to: 'foe', if: [T('the opposing ally has lost its last life')] })], fights(h), foe({ kind: 'ally' }), T('the ally would be burned'))),
  // it unlocks, or not
  MayBurnInsteadOfUnlock: on(h => may(h, phase('unlock', 'bearer'), null, [burn('card'), cannot('unlock', h, NORMAL)])),
  HostMayStayLocked: on(h => may('me', phase('unlock', 'mine'), null, cannot('unlock', h, NORMAL))),
  HostBloodToUnlock: on((h, v) => hold(cost(v, 'unlock', 'blood', h))),
  HostUnlockToll: on((h, v) => hold(cost(v, 'unlock', 'pool', 'each'), T('it is not the turn of this minion, for an effect to unlock it or to allow it to block as if unlocked'))),
  HostNoLockBlockingNotOlder: on(h => hold(cannot('lock', h, { when: 'blocked' }), { blockedBy: 'self' }, actor({ kind: 'vampire', older: false }))),
  HostBlocksVampiresLocked: on((h, v) => also(may(h, 'attempt', null, E('attempt'), actor({ kind: 'vampire' })), { who: Object.assign({ is: h, locked: 'only' }, bearerOf(v)) })),
  ActingAtAnarchBearerSkipsUnlock: on(h => then('announce', cannot('unlock', 'actor', { ...NORMAL, for: 'unlock' }), is(h, { sects: ['Anarch'] }), actor({ kind: 'vampire' }), at(h))),
  // what it pays
  HostDisciplineBloodOff: on((h, v) => { const w = whoIf(v.who, h); return w && hold(cost(-v.n, needs(v.discipline), 'blood', h), w); }),
  BearerCombatCostOff: on((h, v) => hold(cost(-v, of({ words: ['combat'] }), 'blood', h))),
  HostCombatCardsCost: on((h, v) => hold(toll(v, of({ words: ['combat'] }), h))),
  HostDisciplineCardsCost: on((h, v) => hold(cost(v, DISCIPLINE, 'blood', h))),
  DoublesBloodCosts: on(h => hold(E('cost', { n: per('blood it costs'), of: of({ left: 'that costs blood' }), pay: { blood: 1 }, to: h }))),
  HalvesBloodCosts: on(h => hold(E('cost', { n: per('2 blood it costs, rounded up', -1), of: of({ left: 'that costs blood', notwords: ['action modifier'] }), pay: { blood: 1 }, to: h }))),
  HostRecruitDiscount: on((h, v) => hold(cost(-v, 'recruit', null, h))),
  RescueDiscount: on((h, v) => [hold(cost(-v.n, 'rescue', 'blood', 'each'), acts(h), v.not_clan ? at(vamp({ notclans: [v.not_clan] })) : [])].concat(v.gain ? then('resolve', E('blood', { n: v.gain, to: 'aim' }), { act: 'rescue' }, { success: true }, acts(h), v.not_clan ? aim({ kind: 'vampire', notclans: [v.not_clan] }) : []) : [])),
  HostDirectedToll: on((h, v) => hold(cost(v, 'act', 'blood', h), { dir: true })),
  HostActionToll: on((h, v) => [hold(cost(v, 'act', 'blood', h), but('hunt', 'rush')), then('after', burn('card'), acts(h))]),      // Enrage: "burn this card after resolving this vampire's action"
  HostBleedToll: on((h, v) => hold(toll(v, 'bleed', h))),
  HostBleedTollBloodOnly: on((h, v) => hold(cost(v, 'bleed', 'blood', h))),
  HostBleedAnnounceTollVsController: on((h, v) => hold(cost(v, 'bleed', 'blood', h), { atMe: true })),
  HostPressCost: on((h, v) => hold(toll(v, 'press', h))),
  // what others pay for it
  SmallVampireBlockersOfHostBurn: on((h, v) => hold(cost(v.n, 'attempt', 'blood', vamp({ max: v.below - 1 })), acts(h))),
  VampireBlockersOfHostToll: on((h, v) => hold(cost(v.n, 'attempt', 'blood', vamp()), acts(h), v.black_hand ? is(h, { words: ['Black Hand'] }) : [])),
  SmallBlockersOfHostBurn: on((h, v) => { const w = whoIf(v.who, h); return w && smaller(v.n, 'attempt', acts(h), w); }),
  SmallTargetersCost: on((h, v) => { const w = whoIf(v.who, h); return w && smaller(v.n, 'act', at(h), w); }),
  DirectedAtBearerCostsPool: on((h, v) => { const w = whoIf(v.who, h); return w && hold(cost(v.n, 'act', 'pool', 'each'), at(h), w); }),
  DirectedAtBearerCostsBloodOrLife: on((h, v) => hold(toll(v, 'act', 'each'), at(h))),
  TargetedCostsBlood: on((h, v) => hold(cost(v, 'act', 'blood', theirs), at(h))),
  TargetedCostsMonsters: on((h, v) => hold(toll(v, 'act', { ...theirs, left: 'that is a monster' }), at(h))),
  BearerActingReactionSurcharge: on((h, v) => { const w = whoIf(v.who, h); return w && hold(cost(v.n, Object.assign(needs(v.disciplines), { words: ['reaction'] }), 'blood', 'each'), acts(h), w); }),
  OpposingVampireDisciplineCardsCost: on((h, v) => hold(cost(v, DISCIPLINE, 'blood', 'foe'), foe({ kind: 'vampire' }))),
  DisciplineSurchargeAround: on((h, v) => hold(cost(v[1], needs(v[0]), 'blood', { kind: 'minion', other: true }), T('while this minion is acting, attempting to block or in combat'))),
  DisciplineSurchargeActingOrFighting: on((h, v) => hold(cost(v[1], needs(v[0]), 'blood', vamp({ other: true })), is(h, { any: [{ acting: true }, { fight: true }] }))),
  DisciplineBarAround: on((h, v) => hold(cannot(needs(v), theirs), is(h, { any: [{ acting: true }, { fight: true }] }))),
  // everybody of a clan, a sect, a kind
  ClanStat: (v, c) => statTo(v, vamp(Object.assign({ clans: [v.clan] }, v.titled === 'Any' ? {} : titled(v.titled), c.card.name === 'Ventrue Directorate Assembly' ? { ready: true } : {}), v.own), c),
  SectStat: (v, c) => statTo(v, vamp({ sects: [v.sect] }), c),
  TitleStat: (v, c) => statTo(v, vamp(titled(v.titled)), c),
  SubtypeStat: (v, c) => statTo(v, { kind: 'ally', breeds: [spaced(v.label)] }, c),
  OwnMinionsStat: (v, c) => statTo(v, { kind: v.vampires ? 'vampire' : 'minion', side: 'mine' }, c),
  EveryMinionStat: (v, c) => statTo(v, 'actor', c),      // The Malkavian Seven Miseries: "any minion attempting a political action"
  ChosenStat: (v, c) => given(v.stat, v.n, 'chosen', c),
  BlackHandStealth: v => hold(E('stealth', { n: v, to: vamp({ words: ['Black Hand'] }) })),
  ClanStealthOnActionsRequiring: v => hold(E('stealth', { n: v.n, to: clan(v.clan) }), requires(v.discipline)),
  StealthDirectedAtPrey: v => hold(E('stealth', { n: v.n, to: { kind: 'minion', side: 'mine' } }), { dir: true }, target({ side: 'prey' }), v.bleeds ? [] : but('bleed')),
  NoUsualHuntStealth: hold(E('stealth', { n: -1, to: vamp() }), { act: 'hunt' }, USUAL),
  AlliesInterceptVsVampires: v => hold(E('intercept', { n: v, to: { kind: 'ally' } }), actor({ kind: 'vampire' })),
  ImbuedInterceptVsMonsters: also(hold(E('intercept', { n: 1, to: { kind: 'imbued' } }), MONSTER), MORE),      // Illuminate: that it is not cumulative is no condition, and no word says it
  ImbuedInterceptVsMonstersMod: v => hold(E('intercept', { n: v, to: { kind: 'imbued' } }), MONSTER),
  OwnSectInterceptVsTargetingOwnSect: v => hold(E('intercept', { n: v.n, to: vamp({ sects: [v.sect] }, true) }), at(vamp({ sects: [v.sect] }, true))),
  OwnBleedWhilePreyTorpor: v => hold(E('bleed', { n: v, to: vamp({}, true) }), { count: { of: { kind: 'vampire', side: 'prey', torpor: true }, min: 1 } }),
  ClanBleedPerPreyTorpor: v => hold(E('bleed', { n: per('vampire in torpor your prey controls'), to: clan(v.clan, { side: 'mine', min: v.min }) }), target({ side: 'prey' })),
  YoungBleedAgainstController: v => hold(E('bleed', { n: v.n, to: vamp({ max: v.max }) }), is('card', { locked: false }), { atMe: true }),
  ClanVotesSet: v => also(hold(E('votes', { n: v.n, to: clan(v.clan, titled(v.titled)) })), { lim: { n: 1, per: 'referendum', by: 'minion', of: 'card' } }),      // Legacy of Pander: several copies give one vote in all [LSJ 20010819]
         // "gets 1 vote (this is not a title)"
  ClanVotesUnlockedOrActing: on((h, v) => hold(E('votes', { n: v.n, to: clan(v.clan, { any: [{ locked: false }, { acting: true }] }) }), is(h, { any: [{ locked: false }, { acting: true }] }))),
  BloodHuntVotesAgainst: v => hold(E('votes', { n: v, of: 'against', to: 'card' }), T('in a blood hunt referendum')),
  OwnSectHunt: v => hold(E('hunt', { n: v[1], to: vamp({ sects: [v[0]] }, true) })),
  SectHuntPerHeld: v => hold([E('stealth', { n: per(D().load(v.held) + ' it has'), to: vamp({ sects: [v.sect] }), if: [{ act: 'hunt' }] }), E('hunt', { n: 1, to: vamp({ sects: [v.sect] }) }), E('hunt', { n: per(D().load(v.held) + ' it has'), to: vamp({ sects: [v.sect] }) })]),
  SectHuntToCapacity: v => then('resolve', E('blood', { n: per('blood it lacks to its full capacity'), to: 'actor' }), actor({ kind: 'vampire', sects: [v] }), { act: 'hunt' }, { success: 'hunt' }),
  ClanCannotHunt: v => hold(cannot('hunt', clan(v), NORMAL)),
  OnlyMustHunt: hold(cannot('hunt', vamp({ left: 'who does not have to hunt' }))),
  ClanDoesNotUnlock: v => hold(cannot('unlock', clan(v), NORMAL)),
  CapacityBelowDoesNotUnlock: v => hold(cannot('unlock', vamp({ max: v - 1 }), NORMAL)),
  ClanCombatManeuver: v => may(clan(v), 'range', COMBAT, E('maneuver', { n: 1 })),
  ClanSuperiorAtCounters: v => hold(lvl(v.discipline, { set: 2 }, clan(v.clan)), { counters: { min: v.counters } }),
  ClanDisciplineAs: v => also(hold(lvl(v.discipline, {}, clan(v.clan))), MORE),      // Treaty of Laibach: equal to their level of the other, not so many levels more [LSJ 20080205]: `set` is a number
  NoBloodHuntAboveCounters: hold(cannot('bloodhunt', vamp({ left: 'with capacity greater than the number of counters on this card who diablerize a younger vampire' }))),
  EquipUnlocksEndOfTurn: then('after', E('unlock', { to: 'actor', when: 'turnEnd' }), { act: 'equip' }, { success: true }),
  UnlockAfterMinionPhaseForClan: v => may(clan(v), phase('minion', 'any'), null, E('unlock'), T('after the end of the minion phase, if that vampire burned a ready vampire or sent a vampire to torpor in combat or as a (D) action')),
  Thirst: then(phase('minion', 'any'), E('blood', { n: -1, to: vamp({ ready: true, side: 'whose', n: 'all', left: 'with capacity less than the number of Gehenna events in play, who did not hunt during that minion phase' }) }), T('after the minion phase ends')),
  // costs for everybody, for some, for you
  ClanDisciplineBloodOff: v => hold(cost(-v.n, needs(v.discipline), 'blood', clan(v.clan, v.slave ? { words: ['slave'] } : {}))),
  ClanBlockToll: v => hold(cost(v.n, 'attempt', 'blood', clan(v.clan))),
  ClanBloodToUnlock: v => hold(cost(v.n, 'unlock', 'blood', clan(v.clan))),
  ActionKindToll: v => { const k = DURING[v.kind]; return k && k.act ? hold(cost(v.n, k.act, 'blood', 'each')) : undefined; },
  LabelPoolSurcharge: (v, c) => hold(cost(v.pool, Object.assign({ kind: v.label === 'Weapon' ? 'equipment' : 'card' }, label(v.label)), 'pool', 'each'), v.while_host_ready ? ready(host(c)) : []),
  CostMod: v => hold(cost(v.pool, of({ named: v.name }), 'pool', v.owner_only && !v.on_host_only ? 'me' : 'each'), v.on_host_only ? T('the card is played on this vampire') : []),
  NamedCardsCost: v => hold(cost(v[1], of({ named: v[0] }), 'blood', 'each')),
  RedirectCardsCost: v => hold(toll(v, of({ notwords: ['master', 'event'], left: 'that changes the target of a bleed' }), 'each')),
  StoredCardsCostBlood: v => hold(cost(v, of({ left: 'a copy of the card on this card' }), 'blood', vamp({}, true))),
  SuperiorCardsCost: v => hold(cost(v, of({ left: 'that requires a superior Discipline' }), 'blood', 'each'), T(INNOCENT)),
  ControllerMasterSurcharge: v => hold(cost(v, of({ words: ['master'] }), 'pool', 'me')),
  LocationDiscount: v => hold(cost(-v, { kind: 'location' }, null, 'me')),
  PlainEquipDiscount: v => hold(cost(-v, { kind: 'equipment', notwords: ['electronic', 'vehicle', 'weapon'] }, null, { kind: 'minion', side: 'mine' })),
  DiscardActionCostsPool: v => hold(cost(v, 'discard', 'pool', 'each'), T('a discard phase action is used to discard a card')),
  TorpidBlood: [hold(cost(1, 'act', 'blood', vamp({ torpor: true }))), hold(cost(1, 'rescue', 'blood', 'each'), at(vamp({ older: true, torpor: true })))],
  ContestCostPaidByPrey: [hold(E('cost', { set: 0, of: 'contest', pay: { pool: 0 }, to: 'me' }), T('the contested card is the chosen one')), then(phase('unlock', 'mine'), pool(per('pool it costs not to yield the chosen card', -1), 'prey'), T('you do not yield the contested card'))],
  VampireMakingTaxed: hold([E('stealth', { n: -1, to: 'actor' })].concat(toll(1, 'act', 'actor')), { count: { of: { kind: 'imbued', ready: true }, min: 1 } }, T('the action puts a vampire or ghoul in play or adds counters to an uncontrolled vampire')),
  // cards nobody may play
  NoGehennaEvents: hold(cannot(of({ words: ['event'], gehenna: true }), 'each')),
  NoBoons: hold(cannot(of({ words: ['boon'] }), 'each')),
  NoCombatEndsFirstBlockCombat: hold(cannot('end', vamp({ fight: true })), { blocked: true }, { round: 1 }, T('it is the first combat between an acting and a blocking vampire this turn')),
  // hands, draws, looks
  HandSize: (v, c) => hold(E('hand', { n: v, to: c.card.name === 'Trophy: Library' ? 'bearerSeat' : 'me' })),
  HandSizePerCounter: hold(E('hand', { n: per('counter'), to: 'me' })),
  HandSizePerCounterWhileBearerReady: on(h => hold(E('hand', { n: per('counter'), to: 'me' }), ready(h))),
  HandSizeForChosen: v => hold(E('hand', { n: v, to: 'chosen' })),
  HandSizePerVp: v => hold(E('hand', { n: per('victory point they have', v), to: 'each' })),
  HandSizeWhileBearer: on((h, v) => { const w = whoIf(v.who, h); return w && hold(E('hand', { n: v.n, to: 'me' }), ready(h), w); }),
  HandSizeInCombat: on((h, v) => hold(E('hand', { n: v, to: 'me' }), fights(h))),
  PreyOpenHand: hold(E('show', { of: 'hand', from: 'prey', to: 'each' })),
  ExtraDrawOnReplace: may('me', 'any', null, E('draw', { n: 1 }), T('you draw to replace a card this minion played as an acting minion')),
  DrawEachPressStep: (v, c) => fleeting(c) ? X(E('draw', { n: 1, to: 'me', when: 'press', for: 'combat' })) : also(then('press', E('draw', { n: 1, to: 'me' })), { lim: ROUND }),
  HostPlaysHeldUntil: on((h, v) => hold(cannot('replace', 'bearerSeat', { for: v === 'EndOfAction' ? 'action' : 'discard' }), T('the card is one this minion played'))),
  NoReplaceInMinionPhaseForChosen: also(hold(cannot('replace', 'chosen')), phase('minion', 'any')),
  HoldDisciplineReplacements: hold(cannot('replace', 'each', { for: 'action' }), T('the card is one requiring 1 or more Disciplines that a minion played during the action'), T('their hand is not empty'), T(INNOCENT)),
  DiscardActionReplacesAtUnlock: hold(cannot('replace', 'each', { for: 'unlock' }), T('a discard phase action is used to discard a card')),
  FirstDisciplineCardRevealsTop: v => then('asPlayed', [E('show', { of: 'library', n: 1, from: { kind: 'seat', left: 'who controls that vampire' }, to: 'each' }), E('cancel', { of: 'the effects of the card played', free: true, if: [T('the card shown is a master card')] }), E('blood', { n: -v.burn, to: { kind: 'vampire', left: 'that plays the card' }, if: [T('the card shown is a master card, and the card played requires ' + said(v.disc))] })], T('the card is the first one that turn a vampire plays that requires any Disciplines')),
  // pool, the Edge, phases, the turn
  BleedBurnCap: v => [hold(E('pool', { max: v, to: 'me' }), { act: 'bleed' }, { atMe: true }), then('after', burn('card'), { act: 'bleed' }, { success: 'bleed' }, actor({ kind: 'minion', side: 'mine' }))],      // "After a minion you control successfully bleeds, burn this card"
  PoolGainNeedsEdgeOrVp: hold(cannot('gain pool', 'whose'), T('during their own turn, they have neither the Edge nor a victory point')),
  TorporPoolBurn: then(phase('discard', 'any'), pool(per('vampire in torpor they control', -1), 'whose')),
  ToControlledBurnsPool: v => then('enter', pool(-v, 'whose'), T('a Methuselah moves a vampire from uncontrolled to controlled')),
  ControlToll: v => [then('enter', pool(v.gain, 'me'), T('you put this card in play or gain control of it')), then('leave', pool(-v.loss, 'me'), T('you lose control of this location, or it is burned or contested'))],
  TakesPredatorBleedEdge: then('resolve', E('control', { of: 'edge', to: 'me' }), { act: 'bleed' }, { success: 'bleed' }, { atMe: true }, actor({ side: 'predator' })),
  NoTransferCounterMoves: hold(cannot('transfer', 'me'), T('the transfer moves counters to or from an uncontrolled minion')),      // a crypt card may still be drawn
  NoTransfersOnSlot: hold(cannot('transfer', 'each'), T('the transfer moves blood to or from the minion this card is on')),
  Transfers: v => hold(E('transfers', { n: v, to: 'me' })),
  ControllerDiscardPhaseActions: v => then(phase('discard', 'mine'), E('dpa', { n: v, to: 'me' })),
  ControllerMasterPhaseActions: v => then(phase('master', 'mine'), E('mpa', { n: v, to: 'me' })),
  TwoMasterPhaseActionsForChosen: then(phase('master', 'any'), E('mpa', { set: 2, to: 'chosen' })),
  TurnSkippable: { on: 'use', who: { is: 'seat', side: 'whose' }, when: 'unlock', whose: 'any', more: true },      // whose turn it is: no word says that it is skipped
  TurnEndsOnOtherOust: also(then('oust', burn('card'), T('another Methuselah is ousted')), MORE),
  GhoulArmy: then('oust', burn('card')),
  ForcedWithdrawals: also(then(phase('unlock', 'any'), [], T('they have exhausted their library and begin the phase with less than a full hand')), MORE),      // more: who is ousted after it
  PredatorVpIfOusted: then('oust', E('vp', { n: 1, to: 'predator' }), T('you are ousted')),
  VpAtGameEndIfStanding: then('any', E('vp', { n: 1, to: 'me' }), T('the game ends, and you have not been ousted')),
  BurnsAnEventEachDiscard: then(phase('discard', 'mine'), burn({ kind: 'card', words: ['event'], other: true }, { random: true })),
  LocksEnteringFromNeighbours: then('enter', [E('lock', { to: { kind: 'minion', side: 'beside', left: 'that enters play' } }), E('blood', { n: -1, to: { kind: 'vampire', side: 'beside', younger: true, left: 'that enters play' } })], T('your predator or prey puts a minion in play in any phase except the unlock phase')),
  // cards that stand in for something
  BearerMayCancelBlockCombat: on(h => also(may(h, 'blocked', null, [E('cancel', { of: 'combat' }), E('unlock')], { blocked: true }, acts(h)), { price: { burn: true } })),
  LocksInsteadOfBlockerOfCamarilla: also(may('me', 'blocked', null, cannot('lock', 'blocker'), { blocked: true }, blocker({ kind: 'vampire', side: 'mine' }), actor({ kind: 'vampire', sects: ['Camarilla'] })), { price: { lock: true } }),
  TakesCombatOfOwnMinion: also(may('me', 'beforeRange', null, [E('cancel', { of: 'combat' }), E('fight', { to: 'actor' })], T('a minion you control would enter combat with an acting minion')), { price: { lock: true } }),
  FirstChosenDoesNotUnlock: hold(cannot('unlock', vamp({ left: 'the one of the two chosen Toreador that was locked' }), NORMAL)),
  SecondChosenUnblockable: hold(cannot('block', 'each'), actor(clan('Toreador', { left: 'the other one of the two chosen Toreador' })), but('bleed')),
  // what it may play, and as what
  PlaysAsVampire: on((h, v, c) => { const l = hold(plays(vampireCards(v), c.card.name === 'Bestow Vigor' ? also(asVampire(v), { disc: 'for' }) : asVampire(v), h));      // "as a vampire with basic Fortitude"
    return v.once_per_combat ? also(l, { lim: COMBAT }) : v.once_per_turn ? also(l, { lim: TURN }) : l; }),
  ActingPlaysAsVampire: v => hold(plays(vampireCards(v), asVampire(v), 'actor')),
  PlaysAsVampireOfCardOn: on(h => hold(plays(of({ left: 'that requires the basic level of the Discipline of the master card on it' }), { kind: 'vampire' }, h))),
  BearerPaysToPlayAsBasic: on((h, v) => also(may(h, 'any', TURN, plays(needs(v.discipline), { disc: v.discipline }, h)), { price: { blood: v.blood } })),
  BearerPlaysMissingAsBasic: on(h => [hold(plays(of({ left: 'that requires a Discipline it does not have' }), { left: 'with the basic level of that Discipline' }, h)), then('asPlayed', counter(1, 'card', { of: 'investment' }), T('this vampire plays a card that way'))]),
  BearerPlaysStoredNamesAsIf: on(h => hold(plays(of({ left: 'that is a copy of a card on this card' }), { left: 'with the superior level of the Discipline the card requires, if any' }, h))),
  BearerPlaysChosenAsSuperior: on((h, v, c) => choose(c, 'discipline') && hold(plays(of({ disc: 'picked' }), { left: 'with the superior level of that Discipline' }, h))),
  BurnToPlayAsPrince: on((h, v) => also(may(h, 'any', null, plays(of({ titles: ['prince'] }), { titles: ['prince'] }, h), is(h, { titles: [title(v.bearer)] })), { price: { burn: true } })),
  BasicPlaysSuperiorCombat: v => hold(plays(of({ words: ['combat'], disc: v }), { disc: v.toUpperCase() }, vamp({ disc: v }))),
  BlockerPlaysSuperiorCombat: on(h => hold(plays(of({ words: ['combat'] }), { left: 'with the superior level of all their Disciplines' }, h), { blockedBy: 'self' }, is(h, { clans: ['Tzimisce'], fight: true }))),
  // what it counts as
  BearerConsideredSect: on((h, v) => hold(counts({ sects: [v] }, h))),
  ClanMayJoinSect: v => may(clan(v.clan), 'enter', null, becomes({ sects: [v.sect] })),
  SectFallen: v => hold(counts({ sects: ['Independent'] }, vamp({ sects: [v] }))),
  BearerSubtypeOnly: (v, c) => host(c) === 'card' ? NONE : hold(counts({ breeds: [spaced(v)] }, host(c))),      // a card that became an ally: said with its body
  BearerSubtypeInstead: on((h, v) => hold(counts({ breeds: [spaced(v.is)] }, h))),
  HostSterile: on(h => hold(counts({ words: ['sterile'] }, h))),
  HostBlackHandWhileSabbat: on(h => hold(counts({ words: ['Black Hand'] }, h), is(h, { sects: ['Sabbat'] }))),
  HostRedList: (v, c) => host(c) === 'card' ? NONE : hold(counts({ words: ['Red List'] }, host(c))),      // an ally that is Red List prints it with its body
  HostSeraph: on(h => hold(counts({ words: ['Seraph'] }, h), is(h, { words: ['Black Hand'] }))),
  BearerInfernal: on((h, v, c) => hold(counts({ words: c.card.name === 'Infamous Insurgent' ? ['infernal', 'Bahari'] : ['infernal'] }, h))),
  MithraicMember: on(h => hold(counts({ words: ['Mithraic Mysteries member'] }, h))),
  NoConfidence: on(h => hold(counts({ titled: false }, h), is(h, { has: [{ named: 'No Confidence', n: 2 }] }))),
  MayTakeTorporedPrinceTitle: on((h, v) => also(may(h, 'leave', null, becomes({ titles: ['prince'] }, h, { name: 'the city of that prince' }), is(h, { titles: [title(v.bearer)] }), T('a prince enters torpor')), { price: { burn: true } })),
  CountsAsMasterDiscipline: hold(counts(of({ words: ['master', 'discipline'] }), 'card')),
  OthersAnimalRetainersLoseTextAround: on(h => hold(textless({ kind: 'retainer', breeds: ['animal'], on: { kind: 'minion', other: true } }), is(h, { any: [{ acting: true }, { fight: true }] }))),
  CostSource: (v, c) => { const r = SOURCE[D().head(v)]; return r && r(D().load(v), host(c), c); },
  // checks and marks of their engine
  AgainstFollowsChosen: NONE,
  ChosenHidden: NONE,
  PathCard: NONE,
};
const Layer = Object.fromEntries(Object.entries(rows).map(([k, r]) => [k, typeof r === 'function' ? (v, c, w) => laid(r(v, c, w)) : laid(r)]));
/* ---- a strike to choose ---- `of`: what it burns or steals; `plus`: over strength; a strength strike that is no hand strike says `plus`, also 0 */
const gear = c => c.L.aim ? 'aim' : 'card', S = (kind, o, ...more) => ({ fx: [E('strike', { kind, ...o })].concat(flat(more)) }), hard = v => ({ ...(v.ranged ? { ranged: true } : {}), ...(v.aggravated ? { aggr: true } : {}) }), VAMPIRE = [foe({ kind: 'vampire' })], ALLY = [foe({ kind: 'ally' })];
const Strike = {
  Damage: v => S('damage', { n: v.n, ...hard(v) }),
  Hand: v => S('hand', { ...(v.bonus ? { plus: v.bonus } : {}), ...hard(v) }),
  Melee: v => S('weapon', { ...(v.bonus ? { plus: v.bonus } : {}), ...hard(v) }),
  RangedStrength: (v, c) => (c.card.types || []).includes('Equipment') ? S('weapon', { ...(v.bonus ? { plus: v.bonus } : {}), ranged: true }) : S('damage', { plus: v.bonus, ranged: true }),
  CombatEnds: v => S('ends', {}, v && v.unlock ? E('unlock') : []),
  Dodge: S('dodge'),
  StealBlood: v => S('steal', { n: typeof v === 'number' ? v : v.n, ...(v.ranged ? { ranged: true } : {}) }),
  // it burns or steals a card on the opposing minion: the one the line is aimed at, or this one
  BurnEquipment: (v, c) => S('burn', { of: gear(c) }, v.damage ? E('damage', { n: v.damage, of: 'this strike', to: 'foe' }) : []),
  BurnWeapon: (v, c) => S('burn', { of: c.L.aim ? 'aim' : WEAPON() }),
  RangedBurnEquipment: (v, c) => S('burn', { of: gear(c), ranged: true }),
  StealEquipment: (v, c) => S('steal', { of: gear(c) }),
  // it does what the line's other words say
  CardEffect: (v, c) => S('special', v.ranged && !/^(Forearm Block|Nightstick)$/.test(c.card.name) ? { ranged: true } : {}),      // these two print no "ranged": theirs says that they work at any range
  Torpor: v => S('special', {}, E('torpor', { to: 'foe' }), v.skip_unlock ? cannot('unlock', 'foe', NORMAL) : []),
  TorporOrBurn: S('special', {}, E('torpor', { to: 'foe', if: VAMPIRE }), burn('foe', { if: ALLY })),
  BurnLife: v => S('special', { ranged: true }, E('life', { n: -v.n, to: 'foe' })),
  Corrupt: S('special', {}, counter(1, 'foe', { of: 'corruption' }), E('control', { of: 'foe', to: 'me', opt: true, if: [T('your corruption counters on the opposing minion equal or exceed their capacity or cost, and you burn them')] }), E('ends', { if: [T('you steal the opposing minion that way')] })),
  StealOpponent: S('special', {}, E('control', { of: 'foe', to: 'me' })),
  // an amount in words
  Area: v => S('damage', { n: v.n, ranged: true, aggr: true, to: { n: 'all', fight: true, any: [{ kind: 'vampire' }, { kind: 'ally', breeds: ['demon'] }, { kind: 'retainer', breeds: ['demon'] }] } }, v.self_normal ? E('damage', { of: 'this strike', aggr: false, to: 'self' }) : []),
  CapacityGap: v => S('damage', { n: per('point of its own capacity above the capacity or cost of the opposing minion, less ' + v.minus, 1, v.cap), ranged: true }),
  ChosenWeaponDamage: v => S('damage', { n: per('point of damage the chosen weapon would inflict as a strike'), ranged: true }, v.plus ? E('damage', { n: v.plus, ranged: true, of: 'this strike', to: 'foe' }) : []),
  ChosenWeaponPoolCost: S('damage', { n: per('pool the chosen weapon costs') }),
};
/* ---- the combat a block or an action leads to: the wrapper says whose block it is ---- */
const R1 = [{ round: 1 }], ME = c => c.on === 'then' ? { to: c.host } : {}, its = (word, o) => (v, c) => F(word, { ...(typeof o === 'function' ? o(v) : o), ...ME(c) }), BLOCKERS = "controlled by the blocking minion's controller, not the blocker";
const BlockRider = {
  Maneuver: its('maneuver', { n: 1, when: 'range' }),
  ManeuverFirstRound: its('maneuver', { n: 1, when: 'range', if: R1 }),
  ManeuverToLong: its('maneuver', { n: 1, range: 'long', when: 'range' }),
  Press: its('press', { n: 1, when: 'press' }),
  ContinuePress: its('press', { n: 1, press: 'continue', when: 'press' }),
  ManeuverOrPress: { or: [F('maneuver', { n: 1, when: 'range' }), F('press', { n: 1, when: 'press' })] },
  OpponentPressFirstRound: F('press', { n: 1, to: 'foe', when: 'press', if: R1 }),
  RangeFirstRound: (v, c) => { const s = JSON.stringify(c.def.modes || []); return F('range', { ...(['Close', 'Long'].every(r => s.includes('"RangeFirstRound":"' + r + '"')) ? {} : { range: spaced(v) }), if: R1 }); },      // two of theirs that differ in the range alone: the player sets it
  Strength: its('strength', v => ({ n: v })),
  StrengthBeforeRange: its('strength', v => ({ n: v, opt: true, when: 'beforeRange', if: R1 })),
  HandSize: v => F('hand', { n: v, to: 'me', for: 'combat' }),
  // its strikes
  CombatEndsStrike: (v, c) => ({ fx: [E('strike', { kind: 'ends', opt: true, when: 'strike', ...ME(c) })].concat(v.unlock_vs_ally_or_younger ? E('unlock', { when: 'combatEnd', ...ME(c), if: [T('this vampire struck: combat ends, and the acting minion is an ally or younger vampire')] }) : []) }),
  CombatEndsFirstRound: its('strike', { kind: 'ends', opt: true, when: 'strike', if: R1 }),
  StrikeOnceInCombat: (v, c) => { const p = D().row('holds', 'Strike', v, c); return p && X(p.fx.map(e => ({ ...e, opt: true, when: 'strike', ...ME(c) }))); },      // Veiled Sight prints no "once"
  InitialHandStrikeFirstRound: its('strike', v => ({ kind: 'hand', plus: v, when: 'strike', if: R1 })),
  AggravatedHands: its('strike', { kind: 'hand', aggr: true, for: 'combat' }),
  HandMeleeFirstStrikeFirstRound: (v, c) => X(E('strike', { kind: 'hand', first: true, for: 'round', if: R1, ...ME(c) }), E('strike', { kind: 'weapon', of: WEAPON('melee'), first: true, for: 'round', if: R1, ...ME(c) })),
  // damage
  PreventInCombat: its('prevent', v => ({ n: v, opt: true, when: 'prevent' })),
  PreventFirstRound: its('prevent', v => ({ n: v, opt: true, when: 'prevent', if: R1 })),
  Environmental: v => F('damage', { n: v.n, env: true, to: 'foe', when: 'strike', for: 'combat', ...(v.close ? { if: [{ range: 'close' }] } : {}) }),
  EnvironmentalFirstRound: v => F('damage', { n: v, ranged: true, env: true, when: 'strike', if: R1 }),      // whom: its only wrapper says "both combatants"
  // what is barred
  NoEquipment: its('cannot', { of: GEAR, for: 'combat' }),
  NoStrikesFirstRound: F('cannot', { of: 'strike', to: 'each', for: 'round', if: R1 }),
  OpponentNoManeuver: F('cannot', { of: 'maneuver', to: 'foe', for: 'combat' }),
  OpponentNoDodgeFirstRound: F('cannot', { of: 'dodge', to: 'foe', for: 'round', if: R1 }),
  OpponentNoCombatEndsFirstRound: F('cannot', { of: 'end', to: 'foe', for: 'round', if: R1 }),
  OpponentNoCombatEndsThisAction: F('cannot', { of: 'end', to: 'blocker', for: 'action' }),      // for the rest of the action [LSJ 20100308]
  OpponentBarredDisciplines: v => F('cannot', { of: needs(v), to: 'foe', for: 'combat' }),
  // the block itself, before the combat
  ActingToTorpor: its('torpor', { when: 'blocked' }),
  BlockerBurnsBloodOrLife: v => X(bleeds(v, 'blocker', { when: 'blocked' })),
  BloodFromBlockersSeat: v => F('move', { of: 'blood', n: v, from: { kind: 'vampire', side: 'others', left: BLOCKERS }, to: 'self', when: 'blocked' }),
  LockYoungerOfBlockersSeat: F('lock', { to: { kind: 'vampire', younger: true, side: 'others', left: BLOCKERS }, when: 'blocked' }),
  // after it
  UnlockAfterForBlood: its('unlock', v => ({ opt: true, pay: { blood: v }, when: 'after' })),
  SkipNextUnlock: its('cannot', { of: 'unlock', normal: true }),      // the next time he would
  LoneReadyGainsCapacity: F('blood', { n: per("point of the opposing vampire's capacity"), to: { kind: 'vampire', ready: true, fight: true }, when: 'combatEnd', if: [T('only one combatant is ready')] }),
  UncontrolledBloodIfWon: v => F('blood', { n: v.n, to: { kind: 'vampire', clans: [v.clan], side: 'mine', where: 'uncontrolled' }, when: 'combatEnd', if: [ready('self'), foe({ ready: false })] }),
};
/* ---- what lasts on a minion for a while: the wrapper says how long, and on whom when it is not the one who plays it ---- */
const Lasting = {
  Strength: v => F('strength', { n: v }),
  Bleed: v => F('bleed', { n: v }),
  Stealth: v => F('stealth', { n: v }),
  Superior: v => F('level', { of: v, ...superior(v) }),
  AggravatedHands: F('strike', { kind: 'hand', aggr: true }),
  UnlockAtEndOfTurn: F('unlock', { when: 'turnEnd' }),
  DisciplineBloodOff: v => F('cost', { n: -v, of: DISCIPLINE, pay: { blood: v } }),
  ImmuneNonAggravated: F('damage', { set: 0, aggr: false, to: 'self' }),
  FirstRoundSorceryStrikes: F('play', { of: LATE_STRIKES }),
  CannotBlock: F('cannot', { of: 'block' }),
  CastsNoVotes: F('cannot', { of: 'vote' }),
  MayUnlockForBloodAfterSuccess: v => F('unlock', { opt: true, pay: { blood: v.blood }, lim: TURN, when: 'after', if: [{ success: true }, aim({ sects: [v.sect], acting: true })] }),
  PlaysAsVampire: v => F('play', { of: vampireCards(v), as: asVampire(v) }),
  PlaysDisciplineAs: v => F('play', { of: needs(v.discipline), as: { disc: v.superior ? v.discipline.toUpperCase() : v.discipline } }),
};
/* ---- what a referendum does when it passes: the wrapper says when and on what condition ---- `aim`: what the terms chose; `each`: every Methuselah, or every one of them */
const all = o => Object.assign({ n: 'all' }, o), eachPool = (n, ...ifs) => pool(n, 'each', flat(ifs).length ? { if: flat(ifs) } : {}), CONTROL = x => T('they control ' + x), CHOSEN = { kind: 'seat', side: 'chosen' }, IN_PLAY = { goes: { to: 'play' } };
const KEPT = [T('its controller does not keep it by repaying its pool cost')], chosen = a => ({ if: [aim(a)] });
const RefEffect = {
  // where the card goes
  PutInPlay: IN_PLAY,
  PutOnCaller: v => ({ goes: { to: 'self' }, ...(v.unlocks_if ? { fx: [E('unlock', { ...(v.may ? { opt: true } : {}), when: 'discard', if: [is('self', { clans: [v.unlocks_if] })] })] } : v.locks_clan_unless_of ? { fx: [E('lock', { to: all(clan(v.locks_clan_unless_of)), if: [is('self', { notclans: [v.locks_clan_unless_of] })] })] } : v.instead_on ? { fx: [E('put', { of: 'card', to: vamp({ named: v.instead_on[0], sects: [v.instead_on[1]] }), if: [{ count: { of: vamp({ named: v.instead_on[0], sects: [v.instead_on[1]], where: 'play' }), min: 1 } }] })] } : {}) }),
  PutOnChosen: v => { const fx = [v.unlocks_caller ? E('unlock') : null, v.blood ? E('blood', { n: v.blood, to: 'aim' }) : null, v.loses_title ? becomes({ titled: false }, 'aim') : null].concat(v.equipment ? [E('put', { of: { kind: 'equipment', left: 'its requirements are ignored' }, from: 'library', to: 'aim' }), E('cost', { n: per('2 it costs, rounded up', -1), of: 'that equipment', to: 'me' })] : []).filter(Boolean); return { goes: { to: 'aim' }, ...(fx.length ? { fx } : {}) }; },
  PutInPlayClanMayJoinSect: (v, c) => { const l = [].concat(...(c.def.modes || []).map(m => m.effects || [])).map(e => (e.Layer || {}).ClanMayJoinSect).find(Boolean); return l ? { ...IN_PLAY, fx: [becomes({ sects: [l.sect] }, all(clan(l.clan)), { opt: true })] } : { ...IN_PLAY, ...MORE }; },      // which clan stands in the layer beside it
  PutInPlayLockBelow: v => ({ goes: { to: 'play' }, fx: [E('lock', { to: all(vamp({ max: v - 1 })) })] }),
  LastingOnChosen: {},      // the layer beside it says what lasts
  LastingAgainstEachChosenSeat: X(counter(1, 'aim', { of: 'target' })),
  CounterAgainstEachChosenSeat: v => X(counter(1, 'aim', { of: 'threat', max: v.cap })),
  // pool: shared out by the terms, or counted
  BurnAllocated: X(eachPool(per('point', -1))),
  BurnAllocatedChosenGains: v => X(eachPool(per('point', -1)), pool(v, 'aim')),
  BurnAllocatedChosenDiscardsUpTo: v => X(eachPool(per('point', -1)), E('show', { of: 'hand', from: 'aim' }), E('discard', { n: { upTo: v }, of: 'a card of your choice', to: 'aim' })),
  MoveAllocatedFromChosen: F('move', { of: 'pool', n: per('point'), from: 'aim', to: 'each' }),
  BurnPerMinion: v => { const k = isObj(v.of) ? v.of.VampireOfClan + ' they control' : { Any: 'minion they control', Locked: 'locked minion they control', VampireInTorpor: 'vampire in torpor they control' }[v.of]; return X(eachPool(per(k, -v.n)), v.base ? eachPool(-v.base) : null); },
  BurnPerPreyAshVampires: X(eachPool(per("vampire in their prey's ash heap", -1))),
  BurnChosen: v => X(pool(-v.base, 'aim'), v.young_bonus ? pool(-v.young_bonus, 'aim', { if: [CONTROL('a ready vampire with capacity ' + v.young_cap + ' or less')] }) : null),
  BurnChosenPlusIfBig: v => X(pool(-v.base, 'aim'), pool(-v.bonus, 'aim', { if: [CONTROL('a ready vampire with capacity ' + v.cap + ' or more')] })),
  BurnChosenPlusIfTitled: v => X(pool(-v.base, 'aim'), pool(-v.bonus, 'aim', { if: [CONTROL('a ready titled vampire')] })),
  BurnEachPlusChosen: v => X(eachPool(-v.each), pool(-v.more, 'aim')),
  ChosenBurnsPool: v => X(pool(-v, 'aim')),
  ChosenBurnOthersGain: v => X(pool(-v, 'aim'), eachPool(v, T('they were not chosen'))),
  GainPerMinion: v => X(eachPool(per('minion they control', v))),
  GainPerClanVampire: X(eachPool(per('vampire of the chosen clan they control'))),
  GainPerReadyClan: X(eachPool(per('clan among their ready vampires'))),
  GainPerVampireCapacityAtLeast: v => X(eachPool(per('vampire they control with capacity ' + v.cap + ' or more', v.n))),
  PoolPerReadySect: v => X(eachPool(per('ready ' + v.join(' or ') + ' vampire they control'))),
  GainThenBurnPerControlled: v => X(eachPool(v.gain), eachPool(per('equipment, location or retainer they control', -1))),
  GainChosenCapacityBurn: v => X(eachPool(per('point of capacity of the ready vampire they choose')), eachPool(-v)),
  GainBurnPredatorsChosenCapacity: v => X(eachPool(v), eachPool(per('point of capacity of the ready vampire their predator chooses', -1))),
  CallerGainsPool: v => X(pool(v, 'me')),
  CallerPoolPerReadyClanVotersBlood: v => X(pool(per('ready ' + v + ' you control'), 'me'), E('blood', { n: 1, to: all(vamp({ notclans: [v], left: 'who cast votes or ballots in favor' })) })),
  StealPoolFromEach: v => F('move', { of: 'pool', n: v.n, from: 'each', to: 'me', if: [v.from === 'MorePoolThanCaller' ? T('they have more pool than you do') : T('they do not control a vampire with capacity above ' + v.from.NoVampireCapacityAbove)] }),
  // blood
  BurnBloodPerPick: F('blood', { n: per('point', -1), to: 'aim' }),
  BloodToChosenEach: F('blood', { n: per('point'), to: 'aim' }),
  MoveDistributedFromFirst: F('move', { of: 'blood', n: per('point'), from: 'aim', to: vamp({ other: true }) }),
  ChosenGainBlood: v => ({ ...X(E('blood', { n: v.n, to: 'aim' })), ...(v.put_in_play ? IN_PLAY : {}) }),
  BurnBloodCapacityBelow: v => F('blood', { n: -v.n, to: all(vamp(v.cap ? { max: v.cap - 1 } : {})) }),
  BloodToCapacityAtLeast: v => X(E('blood', { n: v.n, to: all(vamp({ min: v.cap, ready: true })) }), E('blood', { n: v.n, to: all(vamp({ min: v.cap, where: 'uncontrolled' })) })),
  AnarchSalon: X(E('blood', { n: 1, to: all(vamp({ sects: ['Anarch'], ready: true })) }), eachPool(1, CONTROL('an Anarch'))),
  ClanBurnsBloodThenEmptyToTorpor: v => X(E('blood', { n: -v.n, to: all(clan(v.clan)) }), E('torpor', { to: all(clan(v.clan, { maxBlood: 0 })) })),
  // what is burned, locked, moved
  BurnSource: X(burn('card')),
  BurnSourceVampire: X(burn('card')),
  BurnSourceCountersInFavor: { fx: [burn('card')], holds: hold(E('votes', { n: per('counter on this card'), of: 'in favor', to: 'card' }), T('in a referendum to burn this card')) },
  BurnChosenMinion: X(burn('aim')),
  BurnChosenCard: X(burn('aim')),
  BloodHuntChosen: X(burn('aim')),
  BurnChosenCardsControllersBurn: v => X(burn('aim'), pool(-v, CHOSEN)),
  ChosenBurnsPoolCardBurned: v => X(pool(-v, 'aim', chosen({ kind: 'seat' })), burn('aim', chosen({ kind: 'location' }))),
  PoolOrBurnChosen: v => ({ or: [X(pool(per('point of its capacity below ' + v.from, -1), CHOSEN, { by: CHOSEN })), X(burn('aim', { by: CHOSEN }))] }),      // which of the two, its controller says
  BurnAlliesUnlessKept: X(burn(all({ kind: 'ally' }), { if: KEPT })),
  BurnLocationsUnlessKept: X(burn(all({ kind: 'location' }), { if: KEPT })),
  BurnWeaponsUnlessKept: X(burn(all(WEAPON()), { if: KEPT })),
  BurnVampiresBleedAtLeast: v => X(burn(all(vamp({ left: 'with a current bleed of ' + v + ' or more' })))),
  EachBurnsOwnUncontrolledVampire: X(burn(vamp({ where: 'uncontrolled', left: 'one of each Methuselah' }), { by: 'each' })),
  RemoveChosen: F('put', { of: 'aim', to: 'game' }),
  Banish: F('put', { of: 'aim', to: 'uncontrolled' }),
  LockClanVampires: F('lock', { to: all(vamp({ clans: ['picked'] })) }),
  LockChosenBurnAllocated: X(E('lock', { to: 'aim' }), eachPool(per('point', -1)), burn({ any: [{ kind: 'location' }, GEAR], left: 'allocated a point' })),
  UnlockCallerAndChosen: X(E('unlock'), E('unlock', { to: 'aim' })),
  ChosenSeatLocksAllSkipUnlock: X(E('lock', { to: all({ kind: 'minion', side: 'chosen' }) }), cannot('unlock', all({ kind: 'minion', side: 'chosen' }), NORMAL)),
  DamageChosen: v => F('damage', { n: v, unpreventable: true, env: true, to: 'aim' }),      // what a referendum does no minion inflicts [rulebook:environmental-damage]
  DamageYourCorrupted: v => F('damage', { n: v, env: true, to: all({ kind: 'minion', left: 'who has any of your corruption counters' }) }),
  ChosenDamagedByItsVotes: F('damage', { n: per('vote it cast in that referendum'), env: true, to: 'aim' }),
  // who controls what
  StealSource: F('control', { of: 'card', to: 'me' }),      // `me` on a line that others use: who controls the one that uses it
  StealSourceVampire: F('control', { of: 'card', to: 'me' }),
  ChosenTakesChosenCard: F('control', { of: 'aim', to: 'aim2' }),      // two are chosen, in the order of the text: "a location and a Methuselah", "an equipment and a vampire"
  ChosenVampireTakesChosenCard: F('control', { of: 'aim', to: 'aim2' }),
  ChosenGainsEdge: F('control', { of: 'the Edge', to: 'aim' }),
  // hands, the ash heap
  AshChosenToHand: F('put', { of: 'aim', from: 'ash', to: 'hand' }),
  ChosenShuffleFromAsh: v => F('put', { n: { upTo: v }, of: 'library cards of each chosen Methuselah', from: 'ash', to: 'library', place: 'shuffled', by: CHOSEN }),
  CallerHandSizeForGame: v => F('hand', { n: v, to: 'me', for: 'game' }),
  // a ban until the end of the turn
  Expel: X(['react', 'block', 'vote'].map(w => cannot(w, 'aim', { for: 'turn' }))),
  // titles, contests, what a minion becomes
  CallerTitle: v => X(becomes({ titles: [title(v)] }, null, typeof D().load(v) === 'string' ? { name: D().load(v) } : {})),
  ChosenLosesTitle: X(becomes({ titled: false }, 'aim')),
  CallerContestsChosenTitle: X(becomes({ titles: ['prince'] }, null, { name: 'the city of the chosen prince' })),
  SourceAllyBecomesRedList: X(becomes({ words: ['Red List'] }, 'card')),
  ChosenPrinceLosesCityToChosen: { goes: { to: 'aim' }, fx: [becomes({ titled: false }, 'aim2')], holds: hold(counts({ titles: ['archbishop'] }, 'bearer', { name: 'the city of the chosen prince' })) },
  BurnEdgeToUntitle: v => X(becomes({ titled: false }, 'aim', { pay: { edge: true } }), pool(-v, CHOSEN)),
  ChosenSeatsYield: X(must('yield', 'aim')),
  // the order of play and what an oust is worth
  NextOustPool: F('pool', { n: per('point of the chosen number, instead of the usual 6'), to: { kind: 'seat', left: 'the next Methuselah who ousts their prey' }, when: 'oust', for: 'game' }),
  ReverseTurnOrder: MORE,
};
/* ---- what the caller sets ---- `choose`: whom or what; `points` and `among` */
function picked(list, c){ const a = {}; let more = false; for (const f of list || []){ const p = D().row('who', 'Filter', f, c); if (!p || p.more || p.if || p.by || p.who) more = true; if (p && p.aim) for (const k of Object.keys(p.aim)) a[k] = Array.isArray(a[k]) && Array.isArray(p.aim[k]) ? [...new Set(a[k].concat(p.aim[k]))] : p.aim[k]; for (const t of flat(p && p.there)) if (t.one && t.of) a.has = flat(a.has).concat({ named: t.of, n: 0 }); } return { a, more }; }
const many = (min, max) => max === 1 ? {} : min === max ? { n: max } : { n: { ...(min ? { from: min } : {}), upTo: max >= 255 ? 'any' : max } };
const referendums = c => { const R = []; (function walk(x){ if (Array.isArray(x)) x.forEach(walk); else if (isObj(x)) for (const k of Object.keys(x)){ if (k === 'CallReferendum') R.push(x[k].terms || []); walk(x[k]); } })([c.def.modes, c.def.abilities]); return R; };
const POINTS = { Methuselahs: 'the number of Methuselahs in the game', HalfActorCapacity: 'half the capacity of the acting vampire, rounded up' };
const points = (p, among) => typeof p === 'string' ? { among: 'X points among ' + among + ', where X is ' + POINTS[p] } : { points: p.Fixed !== undefined ? p.Fixed : p.PoolOfChosen, among };
const cardAim = (v, c) => (D().row('holds', 'CardFilter', v, c) || {}).aim || { kind: 'card' };
/* whom or what one term chooses, as filters; `more` where the choice has a part that no filter says */
const Choice = {
  ChooseMinions: (v, c) => { const p = picked(v.filter, c); return { a: Object.assign({ kind: 'minion' }, p.a, many(v.min, v.max)), more: p.more }; },
  ChooseMinionsX: (v, c) => { const p = picked(v.filter, c); return { a: Object.assign({ kind: 'minion' }, p.a, { raw: 'X of them' }), more: p.more }; },
  ChooseSeat: v => ({ a: { kind: 'seat', ...({ Other: { side: 'others' }, MorePoolThanCaller: { side: 'others', left: 'who has more pool than you do' }, Allocated: { left: 'one of those who are allocated a point' }, ReceivedVpSinceCallersLastTurn: { left: 'who has received a victory point since your last turn' }, HasEdge: { left: 'with the Edge' } })[v] } }),
  ChooseSeats: v => ({ a: { kind: 'seat', ...many(v.min, v.max) } }),
  ChooseSeatsUnchosen: v => ({ a: { kind: 'seat', ...many(1, v.max), left: v.name === 'Deploy the Hand' ? 'who do not have a target counter' : 'not chosen for any other ' + v.name + ' in play' } }),
  ChooseSeatsHalfOrMore: () => ({ a: { kind: 'seat', raw: 'at least half of the Methuselahs in the game' } }),
  ChooseClan: () => ({ pick: { of: 'clan' } }),
  ChooseNumber: v => ({ pick: { of: 'number', among: Array.from({ length: v.max - v.min + 1 }, (_, i) => String(v.min + i)) } }),
  ChooseYielderPerContest: () => ({ a: { kind: 'seat', raw: 'for each contested card, the Methuselah who should yield' } }),
  ChooseCard: (v, c) => ({ a: cardAim(v, c) }),
  ChooseCardsTitledMore: (v, c) => ({ a: Object.assign({}, cardAim(v.filter, c), { n: v.n + v.more, raw: v.n + ', or up to ' + (v.n + v.more) + ' if the acting vampire is a ' + v.titles.map(title).join(' or ') }) }),
  ChooseAshCards: (v, c) => ({ a: Object.assign({}, cardAim(v.of, c), { where: 'ash', side: 'mine', n: v.n }) }),
  SeatOrCard: (v, c) => ({ a: { any: [{ kind: 'seat' }, cardAim(v.card, c)], raw: 'one of the two; both if the acting vampire is a ' + v.both.map(title).join(' or ') } }),
};
/* two choices of one referendum stand in one list, and the last of them writes it: the wrapper lays the terms over each other */
const chooses = w => (v, c) => { const same = x => D().head(x) === w && D().load(x) === v, L = referendums(c).filter(t => t.some(same)).map(t => t.filter(x => Choice[D().head(x)]))[0] || [{ [w]: v }], P = L.map(x => Choice[D().head(x)](D().load(x), c));
  if (P[0].pick){ c.L.pick = P[0].pick; return {}; }      // a clan, a number: no card and nobody. It stands on the line itself, like `goes`
  return L.length > 1 && !same(L[L.length - 1]) ? {} : { terms: { choose: P.length > 1 ? P.map(p => p.a) : P[0].a }, ...(P.some(p => p.more) ? MORE : {}) }; };
const Term = {
  ...Object.fromEntries(Object.keys(Choice).map(w => [w, chooses(w)])),
  Allocate: v => ({ terms: points(v.points, v.points.PoolOfChosen ? '1 or more other Methuselahs (including you)' : (v.min_seats > 1 ? 'two or more ' : 'one or more ') + (v.among === 'Any' ? '' : 'other ') + 'Methuselahs') }),
  AllocatePerChosenWithCards: v => ({ terms: { points: { n: v.per, per: 'X' }, among: 'one or more Methuselahs, locations, and equipment' } }),
  DistributeBlood: (v, c) => { const first = referendums(c).some(t => t.some(x => D().load(x) === v) && t.some(x => Choice[D().head(x)])), p = picked(v.filter.filter(f => f !== 'NotFirstChosen'), c), ts = points(v.points, 'one or more ' + (first ? 'other ' : p.a.ready ? 'ready ' : '') + 'vampires' + (v.per_max ? ', no more than ' + v.per_max + ' each' : '')); return { terms: first ? ts : Object.assign(ts, { choose: Object.assign({}, p.a, many(1, 255)) }), ...(p.more ? MORE : {}) }; },
};
/* where a referendum lays the card is said on the line itself: the wrapper takes a patch with `goes` for one that says only a part */
const placed = r => (v, c, w) => { const p = typeof r === 'function' ? r(v, c, w) : r; if (!p || !p.goes) return p; const { goes, ...q } = p; c.L.goes = goes; return q; };
module.exports = { Layer, Stat, Field, Per, Strike, BlockRider, Lasting, RefEffect: Object.fromEntries(Object.entries(RefEffect).map(([k, r]) => [k, placed(r)])), Term, CardFilter, bearerOf, STATS, DURING, toWhom };
