'use strict';
/* cards/words-fx.js -- zero-vtes's effects in part A's forty words (planning/SPEC-A-cards.md 2.5 and 2.6). One word a row, read by cards/defs.js (its
   header says what a patch may hold: `fx`, or `price` for what the player pays for the line, or `holds` / `then` / `use` for a line of its own that the word brings).
   `to` is left out when the one who plays or uses the line gets it. In a rider (`c.on === 'then'`) nobody uses the line: there `to` is always written, `c.host` is the
   minion the card is (`card`) or lies on (`bearer`), and what a player would pay elsewhere happens by itself. An effect our words say only in part carries `more: true`
   beside what they say; one they do not say at all is `{ more: true }`. How the words are used where part A leaves room:
     blood     "1 blood": an ally neither has it nor gains it. With `life: true` it is "1 blood or life", whichever the minion has. `life` where only an ally, a retainer or an imbued can be meant.
               In a price or a toll both are written (`pay: { blood: 1, life: 1 }`): "1 blood" alone is what an ally cannot pay
     move, put, control   `of` what (`card` = this card, `aim`, or filters), `from` where or whom, `to` where or who has it afterwards; `place` where in a library or a crypt, `random` where nobody chooses
               a card drawn from the crypt is `draw` with `from: 'crypt'`; the library's top cards moved elsewhere are `put` with `n`, `of: 'card'`, `from: 'library'`
     show      `of` what is looked at (hand, library, crypt), `from` whose, `n` how many cards; `to` who sees it, left out when it is the player
     strike    with `for`: every strike of that kind for so long ("damage from this vampire's hand strikes is aggravated this round")
     damage    what is inflicted anyway: `n` more or less, `set: 0` nothing of it, `aggr` counts as; `of` which, `from` whose. `env` where no minion inflicts it ("takes 1 damage"), and what a retainer or a card that is no minion does [rulebook:environmental-damage] [advanced:4.4.2]
     cannot    `of` is a deed, a filter of the cards that may not be used, or the words of the card where only a part of a deed is barred ("prevent with Fortitude")
     when + for   an effect that comes again: damage with `when: 'strike', for: 'combat'` is done in every round of it, as in part A's Carrion Crows; what somebody may do each round has `lim: { n: 1, per: 'round' }` as well
     left      in a filter of `to`: words that no key says; such a filter never says no */
const { KIND } = require('./defs.js');
const defs = () => require('./defs.js');                                           // asked for as a row is read: the two files need each other
const F = (word, ...o) => ({ fx: Object.assign({ do: word }, ...o) });
const lim = v => typeof v === 'object' ? v : { n: v };
const soon = c => c.on === 'use' && raw(c).waives_needed ? { early: true } : {};   // "even if stealth is not yet needed", on the effect it is printed of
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
/* 'to give an acting Banu Haqim +1 bleed': nobody chooses, for he is the acting minion ('to give a Banu Haqim you control +1 stealth' is a choice) */
const ACTING = ['Camarilla Conclave', 'Victoria Ash', 'Horde, The', 'Abandoning the Flesh', 'Convento da Penha, Vila Velha', 'Sheela Na Gig', 'Toby', 'Paul Forrest, False Prophet', 'Miguel Santo Domingo', 'Donate'];
const acts = c => { const a = c.L.aim; if (!a || !is(c, ...ACTING) || raw(c).target) return false; const { kind, ...q } = a; delete c.L.aim; for (const k of Object.keys(c.L._fx || {})) if (c.L._fx[k].to === 'aim') c.L._fx = Object.assign({}, c.L._fx, { [k]: Object.assign({}, c.L._fx[k], { to: 'actor' }) }); c.L.if = (c.L.if || []).concat({ is: { who: 'actor', a: Object.assign(kind && kind !== 'minion' ? { kind } : {}, q) } }); return true; };
const actor = c => acts(c) ? { to: 'actor' } : isActor(c) ? {} : auto(c) && (c.L.if || []).some(x => x.is && x.is.who === c.host && x.is.a.acting) ? { to: c.host } : { to: 'actor' };                              // the acting minion: the user of a modifier, somebody else on a reaction or on a location
const OUT = /^(ForOwnCombatant|OwnOutOfCombat|HostOutOfCombat|HostAnyCombat|UnlockedOutOfCombat|OutOfCombatVampire|OutOfCombatMinion|Controller|Methuselah)$/;
const MATE = { kind: 'minion', side: 'mine', fight: true };
const mate = c => auto(c) ? { to: c.host } : OUT.test(c.actor) ? { to: c.L.aim ? 'aim' : MATE } : {};   // the combatant a line helps: the user, or the one he helps from outside
const phase = c => ({ mine: 'me', prey: 'prey', predator: 'predator' })[c.L.whose || 'mine'] || 'whose';   // "that Methuselah": the one whose phase it is
/* blood, life, or whichever the minion has: `own` for the minion the card is or lies on, `theirs` for the one that is chosen; laid over an effect that says `blood` */
const own = c => c.card.imbued || (c.card.types || []).some(t => /^(Ally|Power|Conviction)$/.test(t)) ? { do: 'life' } : is(c, 'Phantasmagoria', 'Sculpt the Flesh', 'Haunting, The', "Scorpion's Touch") ? { life: true } : {};
const theirs = c => { const a = c.L.aim || {}, f = JSON.stringify((raw(c).target || {}).filter || []); return /^(ally|retainer)$/.test(a.kind || '') || /"Target(Ally|OtherCopy)/.test(f) ? { do: 'life' } : a.kind === 'vampire' || a.clans || a.titles || a.titled || a.sects || /"Target(Vampire|Clan)/.test(f) ? {} : { life: true }; };
const SEAT = { actor: { kind: 'seat', side: 'actor' }, aim: { kind: 'seat', side: 'chosen' }, blocker: { kind: 'seat', side: 'blocker' }, foe: { kind: 'seat', side: 'foe' }, that: { kind: 'seat', left: "that minion's controller" } };   // who controls a minion
const voters = (v, all) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], q = { kind: 'vampire', ...(all ? {} : { side: 'mine' }), n: 'all' }; return w === 'Seraph' ? { ...q, words: ['Seraph'] } : w === 'Clan' ? { ...q, clans: [x] } : w === 'TitledSect' ? { ...q, titled: true, sects: [x] } : w === 'ClanSect' ? { ...q, clans: [x[0]], sects: [x[1]] } : w === 'Title' ? (x === 'Any' ? { ...q, titled: true } : { ...q, titles: [words(typeof x === 'string' ? x : Object.keys(x)[0])] }) : { ...q, left: words(w) }; };
const BLOODY = /^(Twilight Camp|Acquired Ventrue Assets|Blood Puppy|Cooler|Secret Horde|Retain the Quick Blood|Swiss Cut|Slave Auction|Ventrue Investment|Jungle Hunting Ground|Threestar Cab Company|Protracted Investment|Short-Term Investment|Heartblood of the Clan|Illusory Resources|Powerbase: (Barranquilla|Chicago|Mexico City|Berlin|New York|Washington, D\.C\.))$/;
const unit = c => is(c, '419 Operation') ? 'pool' : BLOODY.test(c.card.name) ? 'blood' : 'counter';   // what lies on the card: counters, unless it prints "1 blood from this card"
const NAMED = { 'Week of Nightmares': 'nightmare', 'Blade Clot': 'clot', 'Ablative Skin': 'ablative', 'Call the Great Beast': 'ritual', 'Reanimated Corpse': 'pathos', 'Riddle Phantastique': 'riddle', 'Ghouls of Plaza Morería, The': 'container', Phobia: 'phobia', 'Crimson Sentinel, The': 'soul', 'Vicissitude Poisoning': 'poison' }, called = c => NAMED[c.card.name] ? { of: NAMED[c.card.name] } : {};   // counters with a name of their own
const upTo = (w, v, c) => { const N = [...new Set((c.def.abilities || []).flatMap(m => (m.effects || []).filter(e => e && typeof e === 'object' && e[w] !== undefined).map(e => e[w])))]; return N.length > 1 ? { n: { upTo: Math.max(...N) } } : { n: v }; };   // "move up to 3 blood": an ability of theirs for each number, one line of ours
const among = (list, c, base) => [].concat(list || []).reduce((q, f) => Object.assign(q, (defs().row('who', 'Filter', f, c) || {}).aim), Object.assign({}, base));   // "each ready Sabbat vampire you control": their target filters as the filters of a `to`
const hosted = c => auto(c) || c.on === 'use' && byHost(c);
const from = c => hosted(c) ? c.host : 'self';                                     // whose blood it is, where the user gives his own
const got = c => hosted(c) ? { to: c.host } : {};                                  // who has it afterwards: a `move` on a card in play names both ends
const NEXT = o => ({ do: 'cannot', of: 'unlock', normal: true, ...o });            // "does not unlock as normal during their next unlock phase": what else unlocks still does [advanced:5.2.2]
const STOP = how => ({ do: 'cancel', of: 'action', ...(how ? { how } : {}) });     // "the action ends", "the action fails", "cancel the action"
const ACTS = ['bleed', 'hunt', 'equip', 'employ', 'recruit', 'political', 'rescue', 'diab', 'anarch', 'rush', 'theft', 'card'];   // part A 2.1; "a non-bleed action" is all the others
const range = c => { const t = raw(c).terms, v = t && typeof t === 'object' ? Object.values(t)[0] : null; return v && typeof v === 'object' && v.max !== undefined ? v : null; };   // "2 to 5 blood", "up to 3 cards": how many the play may pick

const prey = c => { const a = c.L.aim || {}; if (a.kind !== 'seat' || a.side !== 'prey' || Object.keys(a).length > 2) return ''; delete c.L.aim; return 'prey'; };   // nobody chooses his prey: whom the effects reach, and no aim
const it = c => (c.L.aim || {}).bearer ? c.host : 'aim';                           // "any Laibon can steal Olga": what is chosen is this very card
const steal = (v, c) => Object.assign(F('control', { of: it(c), to: 'me' }), c.L.act === 'card' ? { act: 'theft' } : {});

/* ---- a price where somebody uses the line, an effect where it happens by itself ---- */
const pays = (price, word, o) => (v, c) => auto(c) ? F(word, typeof o === 'function' ? o(v, c) : o) : { price: Object.assign({}, typeof price === 'function' ? price(v, c) : price, c.L.act ? { late: true } : {}) };

/* "burn 2 blood or 1 life to …": two abilities of theirs that differ in nothing else are one price of ours */
const or2 = (c, w) => { const m = raw(c), bare = l => JSON.stringify((l || []).map(e => e && typeof e === 'object' && /^HostBurn(Blood|Life)$/.test(Object.keys(e)[0]) ? 'pays' : e)), t = c.on === 'use' && (c.def.abilities || []).find(a => a !== m && bare(a.effects) === bare(m.effects) && (a.effects || []).some(e => e && e[w] !== undefined)); return t ? t.effects.find(e => e && e[w] !== undefined)[w] : 0; };
const either2 = (c, w) => { const n = or2(c, w); if (n && c.L.who && c.L.who.kind){ c.L.who = Object.assign({}, c.L.who); delete c.L.who.kind; } return n; };   // and the price says who can pay which: the line asks for no vampire and no ally
const locks = c => c.host === 'card' && byHost(c) ? { lock: true } : { lockSelf: true };
const PRICE = /^(BurnSelf|LockSelf|LockHost|LockActor|HostBurnBlood|HostBurnLife|BurnOwnLife|BurnActorBlood|ActorBurnsBlood|PayBlood|PayPool|PayPoolX|PayPoolPerOtherEvent|BurnEdge|SpendMasterPhaseAction|SpendDiscardPhaseAction|SpendTransfers|RemoveCounter|BurnConviction|PayConviction|DiscardStoredCopy|DiscardAtRandom|RemoveOwnAshCards)$/;
const onlyPrices = c => (raw(c).effects || []).every(e => PRICE.test(typeof e === 'string' ? e : Object.keys(e)[0]));

const xPaid = k => (v, c) => { const p = c.L.price || {}; return p.x === k || p[k] === 'X' ? { none: true } : { price: k === 'counter' ? { counter: 'X' } : { x: k } }; };   // the row of the pick (words-who.js, Terms) has said it
const pick = (c, F, where) => (c.L.aim || {}).where === (where || 'ash') ? 'aim' : F;   // the card that is chosen in an ash heap is the line's `aim` where the line has no other
const picked = (c, F, where) => { const p = pick(c, F, where); return p === 'aim' ? { of: p } : { n: 1, of: p }; };   // an `aim` is one card unless it says so itself
/* a card that an action takes out of an ash heap is named as the action is announced [advanced:1.14.1]: the line's `aim`, unless it has another. What a search finds is not, nor what comes after the action has succeeded */
/* "a library card" of an ash heap, where theirs says any card */
const LIBRARY = ['Sargon Fragment, The', 'Sudario Refraction', 'Whispers from the Dead', "Clio's Kiss", "Pandora's Whisper", 'Summon Soul', 'Lenelle, Mambo of Birmingham', 'Mora, the Death Seer', 'Carlotta Giovanni', 'Pochtli'];
const fromAsh = (c, n, { side = 'mine', ...F }, o) => { if (F.kind === 'card' && is(c, ...LIBRARY)) F.kind = 'library'; if ((c.L.aim || {}).where === 'ash' && c.L.aim.kind === 'card' && is(c, ...LIBRARY)) c.L.aim = Object.assign({}, c.L.aim, { kind: 'library' }); const a = c.L.aim, q = { do: 'put', from: 'ash', ...o }; return a && a.where === 'ash' ? { fx: { ...q, of: 'aim' } } : c.L.act && !a && !c.wrapped && !auto(c)
  ? { aim: { ...F, ...(side === 'any' ? {} : { side }), where: 'ash', ...(n === 1 ? {} : { n }) }, fx: { ...q, of: 'aim' } } : { fx: { ...q, n, of: { ...F, ...(side === 'any' ? { where: 'ash' } : side === 'mine' ? {} : { side, where: 'ash' }) } } }; };   // `side: 'any'`: any Methuselah's ash heap
/* "equip", "employ" and "recruit" ask for the requirements and the cost of the card; only what is put in play, or on somebody, asks for neither [advanced:1.6.3] */
const PAID = { paid: true }, kindOf = (c, act) => c.L.act === 'card' ? { act } : {};   // and an action that has the minion do it is an action of that kind [advanced:3.7.3.1]

/* ---- wrappers ---- the effects of some patches with what the wrapper adds to each of them (a moment, a condition, how long) */
const several = (patches, add) => { const fx = [], out = {}, wrap = e => { const q = Object.assign({}, add, e), w = (add.if || []).concat(e.if || []); if (w.length) q.if = w; else delete q.if; return q; };
  for (const p of patches){ if (!p || p.more || p.price || p.st !== undefined || p.goes || p.terms) out.more = true; if (p && p.fx) fx.push(...[].concat(p.fx).map(wrap)); if (p && p.or) out.or = p.or.map(x => ({ fx: x.fx.map(wrap) })); for (const k of ['holds', 'then', 'use']) if (p && p[k]) out[k] = (out[k] || []).concat(p[k]); }
  if (fx.length) out.fx = fx; return out; };
const ONCE = /^(unlock|lock|burn|blood|life|pool|counter|move|torpor|rescue|put|draw|discard|show|fight|cancel|ends|goesOn)$/, lasting = (patches, add) => { const p = several(patches, add); if (p.fx) p.fx = p.fx.map(e => { if (!ONCE.test(e.do)) return e; const q = Object.assign({}, e); delete q.for; return q; }); return p; };   // what happens once does not last
const LAST = x => ({ EndOfTurn: 'turn', DiscardPhase: 'turn', UnlockPhase: 'unlock', Combat: 'combat', Round: 'round', Action: 'action', Never: 'game', MasterPhase: 'turn' })[typeof x === 'string' ? x : Object.keys(x)[0]] || 'turn';
const lengthen = p => p.fx ? Object.assign({}, p, { fx: p.fx.map(e => /^(maneuver|press)$/.test(e.do) && !e.for && !(e.if || []).some(x => x.round) ? Object.assign({}, e, { for: 'combat' }) : e) }) : p;   // "during the resulting combat": in any round of it, for it does not come from a combat card [TOM 19960521]
const LOOK = { use: { who: { is: 'you' }, when: 'any', fx: [{ do: 'show', of: 'the card on this card', from: 'card', to: 'me' }] } };   // "you can look at the card at any time"
const SEEN = { do: 'show', of: 'the card found', to: 'each' };   // "reveal it", "show it to all players": what a search has found, before it goes where it goes
const seen = (p, silent) => silent ? p : Object.assign({}, p, p.fx ? { fx: [SEEN].concat(p.fx) } : {}, p.or ? { or: p.or.map(x => ({ fx: [SEEN].concat(x.fx) })) } : {});   // `silent`: the few cards that do not print it
const GUN = { kind: 'equipment', words: ['gun'], on: 'self' };   // the gun an ammo card goes with is the player's own [LSJ 20020425]
const STUN = q => [{ do: 'lock', ...q }, { do: 'counter', of: 'stun', n: 1, ...q }];   // the keyword: locked, with a stun counter on it [RTR 20250612]
const optional = p => { const lay = L => L.map(e => /^(maneuver|press)$/.test(e.do) && !e.opt ? Object.assign({}, e, { opt: true }) : e), q = Object.assign({}, p); if (p.fx) q.fx = lay([].concat(p.fx)); if (p.or) q.or = p.or.map(x => ({ fx: lay([].concat(x.fx)) })); return q; };   // 'gets 1 optional maneuver during that combat'
const heldLock = (v, n, c, on) => ({ lockOf: Object.assign(cards(v, c), { on: on || 'self', n }), ...(c.L.act ? { late: true } : {}) });   // 'lock three Aye on this Laibon': cards of his that are locked for it
const onto = (to, p) => p.fx ? Object.assign({}, p, { fx: p.fx.map(e => e.to === undefined || e.to === 'self' ? Object.assign({}, e, { to }) : e) }) : p;   // the same effects, for somebody else than the one who plays the card
const ranged = c => { const w = c.L.when; if (c.on === 'use' && Array.isArray(w) && w.includes('range')){ const q = w.filter(x => x !== 'beforeRange'); c.L.when = q.length > 1 ? q : q[0]; } };   // a maneuver is used as the range is determined
/* "Maneuver or press": one line with two moments, and a choice between them */
const either = (p, c) => { const w = Array.isArray(c.L.when) && c.L.when.includes('press') ? c.L.when : [], one = w.includes('range') ? 'maneuver' : w.includes('prevent') ? 'prevent' : '', m = (c.L.fx || []).filter(e => e.do === one); if (c.wrapped || !m.length) return p; const by = c.L.fx.filter(e => e.do === 'press' && e.opt).map(e => Object.assign({}, e, { for: 'round', when: 'press' })), rest = c.L.fx.filter(e => e.do !== one && !(e.do === 'press' && e.opt)); if (rest.length) c.L.fx = rest; else delete c.L.fx; return { or: (c.L.or || []).concat({ fx: m.concat(by) }, { fx: [].concat(p.fx) }) }; };   // "or maneuver with 1 optional press", "or prevent 1 damage with 1 optional press": that press goes with it
/* which card is cancelled: what the definition asks of the card that is being played, as a filter of cards; who plays it and at whom stays in the line's `if` */
const PLAYED = { PlayedCardIsMaster: () => ({ words: ['master'] }), PlayedCardIsMinionCard: () => ({ notwords: ['master', 'event'] }), PlayedCardType: v => ({ words: [words(v)] }), PlayedNotCardType: v => ({ notwords: [words(v)] }), PlayedRequiresDiscipline: v => ({ disc: v }), PlayedCard: (v, c) => v === 'Any' ? {} : cards(v, c),
  PlayedStrikeByOpponent: () => ({ words: ['strike'] }), PlayedCombatByOpponent: () => ({ words: ['combat'] }), PlayedStrikeOrGrappleByOpponent: () => ({ any: [{ words: ['strike'] }, { words: ['grapple'] }] }), PlayedAimFrenzyGrappleByOpponent: () => ({ any: [{ words: ['aim'] }, { words: ['frenzy'] }, { words: ['grapple'] }] }),
  PlayedLabeledByOpponent: v => v.length > 1 ? { any: v.map(x => ({ words: [words(x)] })) } : { words: [words(v[0])] }, PlayedRequiresAnyDiscipline: () => ({ left: 'that requires a Discipline' }), PlayedActionCardAtYour: () => ({ words: ['action'] }), PlayedNotOutOfTurn: () => ({ notwords: ['out-of-turn'] }) };
function cancelled(c){ let q = { kind: 'card' }, n = 0; const one = r => { const w = typeof r === 'string' ? r : Object.keys(r)[0], x = typeof r === 'string' ? undefined : r[w]; return /^PlayedFrenzy/.test(w) ? { words: ['frenzy'] } : PLAYED[w] ? PLAYED[w](x, c) : null; };
  for (const r of raw(c).requires || []){ let p; if (r && r.AnyOf){ const L = r.AnyOf.map(g => g.length === 1 ? one(g[0]) : null); if (L.some(x => !x)) continue; p = L.every(x => typeof x.disc === 'string') ? { disc: L.map(x => x.disc) } : { any: L }; } else p = one(r); if (p && Object.keys(p).length){ n++; q = Object.assign({}, q, p, q.words && p.words ? { words: [...new Set(q.words.concat(p.words))] } : {}); } }
  return n ? q : 'card'; }
/* what somebody counts as from now on: a change that happens on a line, and what holds as long as the card lies on them */
const stays = c => (raw(c).effects || []).some(e => /^PutOn(Target|Actor)/.test(typeof e === 'string' ? e : Object.keys(e)[0]));
const becomes = (a, to) => (v, c) => { const q = { do: 'is', a: typeof a === 'function' ? a(v) : a }; return stays(c) ? { holds: { fx: [{ ...q, to: 'bearer' }] } } : { fx: to ? { ...q, to } : q }; };
const turns = a => ({ fx: [{ do: 'is', a, to: 'card' }] });                        // what this card is, once it lies in play: an ally, a vampire, a weapon
/* "search your library and/or ash heap for …": one card, wherever it is found */
const places = (list, e) => ({ or: list.map(p => ({ fx: [Object.assign({}, e, { from: p })] })) });
const inside = (c, f) => { const was = c.wrapped; c.wrapped = true; try { return f(); } finally { c.wrapped = was; } };   // a row that would change the line itself must not do so from within a wrapper
const each = (v, c) => inside(c, () => [].concat(v).map(e => fxOf(e, c)));

/* ---- what a strike does beside its damage: a key on the strike the line has already named ---- */
const onStrike = o => (v, c) => { const fx = c.L.fx || [], i = fx.map(e => e.do).lastIndexOf('strike'); if (c.wrapped || i < 0) return { more: true }; c.L.fx = fx.map((e, k) => k === i ? Object.assign({}, e, typeof o === 'function' ? o(v, c) : o) : e); return { none: true }; };

/* ---- which cards ---- their filters of cards stand in words-holds.js (CardFilter); a list of them is one filter with every key */
const discs = v => Array.isArray(v) && v.length === 1 ? v[0] : v;                    // one Discipline a string, several a list; on a filter of cards it is what the card requires
const words = s => String(s).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();
function cards(v, c){
  if (Array.isArray(v)) return v.reduce((q, x) => { const p = cards(x, c); for (const k of Object.keys(p)) q[k] = Array.isArray(q[k]) && Array.isArray(p[k]) ? q[k].concat(p[k]) : k === 'left' && q.left ? q.left + ', ' + p.left : k === 'kind' && p.kind === 'card' && q.kind ? q.kind : p[k]; return q; }, {});
  if (v && v.Labeled) return cards([{ Type: v.Labeled[0] }, { HasLabel: v.Labeled[1] }], c);   // "a master archetype card": both
  const p = inner('CardFilter', v, c); return p && p.aim ? Object.assign({}, p.aim) : { kind: 'card', left: words(typeof v === 'string' ? v : Object.keys(v)[0]) }; }
/* the card a play picks from the hand: the definition's `terms` */
const handPick = c => { const t = raw(c).terms, w = typeof t === 'string' ? t : t ? Object.keys(t)[0] : '', x = t && typeof t === 'object' ? t[w] : null; return w === 'EmployFromHand' ? { of: Object.assign({}, cards(x, c), { kind: 'retainer' }) } : w === 'EmployFromHandIgnoring' ? { of: Object.assign({}, cards(x, c), { kind: 'retainer' }), free: true, paid: 'cost' } : w === 'RecruitOrEmployFromHand' ? { of: { any: [{ kind: 'ally' }, { kind: 'retainer' }] }, to: 'play' } : w === 'EquipFromHand' ? { of: Object.assign({}, cards(x.filter, c), { kind: 'equipment' }), to: c.L.aim ? 'aim' : undefined, more: !!x.blood_share } : null; };   // "ignoring requirements (pay cost as normal)"; more: "half the cost with their blood"
/* a card a play names out of the hand has to be there as it is played [advanced:1.14.2]: the play's `aim`, unless it has another */
const fromHand = (v, c) => { const h = handPick(c), a = h && c.on === 'play' && !c.L.aim; return h ? Object.assign(a ? { aim: { ...h.of, side: 'mine', where: 'hand' } } : {}, F('put', { of: a ? 'aim' : h.of, from: 'hand' }, h.to ? { to: h.to } : {}, h.paid ? { paid: h.paid } : h.free ? {} : PAID), h.more ? { more: true } : {}, kindOf(c, h.of.kind === 'equipment' ? 'equip' : 'employ')) : { more: true }; };
const LOCK_TO = ['Visions of Zapathasura', 'Blanket of Night', 'Power of All', 'Savannah Runner', 'Irregular Protocol', 'Mole, The', 'Hide the Heart', "Haqim's Law: Judgment", 'Babble'];   // "Lock this vampire to …": a price, and only an unlocked one can pay it (rulebook, "Lock X to do Y")

/* what a referendum has of its own while votes are cast: "in this referendum, each ready Toreador gets +1 vote" */
const POLL = (v, c) => { const q = { when: 'polling' }, all = a => ({ kind: 'vampire', ...a, n: 'all' }), ready = is(c, 'Toreador Justicar', 'Brujah Justicar', 'Watchtower: Greatest Fall', 'Investiture', 'Praxis Seizure: Istanbul', 'Praxis Seizure: Venice') ? { ready: true } : {};
  return [].concat((v.grants || []).map(g => ({ do: 'votes', n: g.n, to: { ...voters(g.voters, true), ...ready }, ...q })), v.non_anarch_titles_minus ? { do: 'votes', n: -1, to: all({ titled: true, notsects: ['Anarch'] }), ...q } : [],
    v.titled_minus ? [{ do: 'votes', n: -1, to: all({ titled: true, nottitles: ['priscus'] }), ...q }, { do: 'votes', n: -1, of: 'ballots', to: all({ titles: ['priscus'] }), ...q }] : [], v.edge_bonus ? { do: 'votes', n: v.edge_bonus, of: 'burning the Edge', to: 'each', ...q } : [], v.only_sect ? { do: 'cannot', of: 'vote', to: { kind: 'vampire', notsects: [v.only_sect] }, ...q, for: 'action' } : []); };

const Effect = {
  // ---- what the action is, its stealth, where the card goes ----
  DeclareAction: (v, c) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], k = KIND[w] ? Object.assign({}, KIND[w]) : { Power: { act: 'card', st: 1 }, RedListHunt: { act: 'rush', st: 1, dir: true }, BurnImbued: { act: 'diab', st: 0, dir: true } }[w]; if (k && c.on === 'use' && /^(Political|EquipFound)$/.test(w)) k.st = 0; if (w === 'StealCard') k.fx = { do: 'control', of: 'card', to: 'me' }; return k || null; },   // an action a card in play grants has the stealth that is printed, and no other
  HuntAction: { act: 'hunt' },
  AddStealth: (v, c) => is(c, 'Bujo', "Saulot's Avenging Fist") ? { none: true } : c.L.act && !c.wrapped ? { st: v, stAdd: true } : F('stealth', { n: v }, c.L.act ? {} : actor(c), soon(c)),
  StealthForClan: v => F('stealth', { n: v.n, if: [{ is: { who: 'self', a: { clans: [v.clan] } } }] }),
  StealthForSect: v => F('stealth', { n: v.n, if: [{ is: { who: 'self', a: v.except ? { notsects: [v.sect] } : { sects: [v.sect] } } }] }),
  StealthForTitled: v => F('stealth', { n: v, if: [{ is: { who: 'self', a: { titled: true } } }] }),
  DirectedAtSourceController: { dir: true },                                        // Houngan, the Ghouls of Plaza Morería and Heartblood of the Clan print no Ⓓ: the action is directed when it is another's minion that performs it
  PutInPlay: { goes: { to: 'play' } },
  PutOnActor: { goes: { to: 'self' } },
  PutOnActorNow: { goes: { to: 'self' } },
  PutOnActorRemembering: { goes: { to: 'self' } },                                  // it remembers whom the action was directed at: its later line says "the same Methuselah"
  PutOnActorAfterCombat: { goes: { to: 'self' } },
  LockPlayedCard: { goes: { locked: true } },
  RemovedOncePlayed: { goes: { to: 'gone', even: true } },
  EntersLocked: (v, c) => ({ goes: { ...(c.L.goes ? {} : { to: 'self' }), locked: true } }),
  PutOnActorNowStacking: { goes: { to: 'self' } },
  PutOnOpponent: { goes: { to: 'foe' } },
  PutOnActingNow: { goes: { to: 'actor' } },
  PutOnTargetCard: { goes: { to: 'aim' } },
  PutOnActingIfBlocks: { goes: { to: 'actor', if: [{ blockedBy: 'self' }] } },
  EquipOntoTarget: { goes: { to: 'aim' } },
  ConvictionOnTarget: { goes: { to: 'aim' } },
  TargetCardToActor: () => F('put', { of: 'aim' }),
  PutOnOpponentAfterCombat: v => { const near = v.close_only ? { if: [{ range: 'close' }] } : {}; return { goes: { to: 'foe', ...near }, ...(v.only_one ? { there: { one: { kind: 'minion' }, of: 'card' } } : {}), fx: [].concat(v.blood ? [{ do: 'blood', n: -v.blood, when: 'after', ...near }] : [], v.lock ? [{ do: 'lock', to: 'foe', when: 'after', ...near }] : []) }; },
  PutOnRecruitedIfSuccessful: v => { const ally = { kind: 'ally', left: 'the one this action recruits' }, q = { when: 'after', if: [{ success: true }] }; return { fx: [{ do: 'put', of: 'card', to: ally, ...q }].concat(v.life ? [{ do: 'life', n: v.life, to: ally, ...q }] : [], v.lock ? [{ do: 'lock', to: ally, ...q }] : []) }; },
  MoveSourceToTarget: () => F('put', { of: 'card', to: 'aim' }),
  TargetCardToChosen: (v, c) => Object.assign(F('put', { of: 'aim', to: { ReadyMinion: { kind: 'minion', side: 'mine', ready: true }, Vampire: { kind: 'vampire', side: 'mine' }, OwnVampire: { kind: 'vampire', side: 'mine' }, Ally: { kind: 'ally', other: true }, WherePlayable: { kind: 'minion', other: true, left: 'on whom the card could be played' } }[v] }), c.L.act === 'card' && /"NotControlled"/.test(JSON.stringify(raw(c).target)) ? { act: 'theft' } : {}),
  MovesToOldestUntitled: v => ({ then: { when: 'any', if: [{ text: 'this vampire is not a ready ' + v.sect + ' ' + v.clan + ', or there is an older ready untitled one' }], fx: [{ do: 'put', of: 'card', to: { kind: 'vampire', ready: true, titled: false, sects: [v.sect], clans: [v.clan], left: 'the oldest' } }] } }),
  GiveHold: v => ({ goes: { to: v.to === 'ActingController' ? 'actorSeat' : 'seat' }, fx: [{ do: 'put', n: 1, of: { kind: 'card', words: [words(v.of)], ...({ ActingController: { side: 'actor' }, Target: { side: 'chosen' } }[v.to] || {}), where: 'ash' }, from: 'ash', to: 'card' }] }),   // from the ash heap of the one who gets the card
  PutOnTarget: (v, c) => ({ goes: { to: is(c, "Massassi's Honor") ? 'play' : (c.L.aim || {}).acting ? 'actor' : 'aim' } }),   // Massassi's Honor: the Osebo is chosen, and the card is put in play
  PutOnOpponentOnHit: (v, c) => Object.assign({ goes: { to: 'foe' } }, v.counters ? F('counter', { n: v.counters, to: 'card' }) : {}, v.only_one ? { there: { one: { kind: 'minion' }, of: 'card' } } : {}, is(c, 'Touch of Oblivion') ? { then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }] } } : {}),
  TransfersToTorporedOpponent: () => ({ fx: [{ do: 'put', of: 'card', to: 'foe', when: 'strike', if: [{ text: 'that vampire is sent to torpor by it' }] }, NEXT({ to: 'foe', if: [{ text: 'as long as that vampire remains in torpor' }] })] }),
  TrophyCap: v => v === 1 ? { there: { one: { kind: 'vampire' }, of: 'card' } } : { more: true },
  StillYours: (v, c) => is(c, "Triole's Revenge") ? { none: true } : F('control', { of: 'card', to: 'me' }),   // Triole's Revenge does not say so
  EmployRetainer: (v, c) => ({ goes: { to: c.L.aim ? 'aim' : 'self' }, body: { life: v.life } }),   // "Put Charnas on a minion"
  Version: v => ({ body: { life: v.life, str: v.strength, bleed: v.bleed } }),      // "[ANI] As above, but this ally has 2 life and 1 strength"
  BecomesVampire: (v, c) => { const b = v.born, D = b.disciplines.filter(d => d !== 'FLIGHT'), W = (v.slave ? ['slave'] : []).concat(b.disciplines.includes('FLIGHT') ? 'flight' : []), same = v.clan === 'Sire' ? { same: 'clan', ...(v.sect ? {} : { left: 'of the same sect as the acting vampire' }) } : v.sect ? {} : { same: 'sect' }, S = v.master_search, one = S && S.length ? { if: [{ is: { who: 'self', a: { titles: S[0].ActorTitleIn.map(words) } } }] } : {};   // Bamba: "if the acting Laibon is a magaji"
    return Object.assign({ body: { cap: b.capacity }, holds: turns(Object.assign({ kind: 'vampire', unique: !!b.unique }, v.sect ? { sects: [v.sect] } : {}, v.clan.Of ? { clans: [v.clan.Of] } : {}, D.length ? { disc: discs(D) } : {}, W.length ? { words: W } : {}, same)) },
      { fx: [].concat(v.must_hunt ? { do: 'must', of: 'hunt', to: 'card', for: 'turn' } : [], v.idle ? { do: 'cannot', of: 'act', to: 'card', for: 'turn' } : [], v.blood_from_sire ? { do: 'move', of: 'blood', n: v.blood_from_sire, from: 'self', to: 'card', opt: true, ...one } : []) },
      S ? places(['library', 'hand', 'ash'], { do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), to: 'card', opt: true, ...one }) : {}); },
  BecomesRetainerOnBy: (v, c) => ({ fx: [{ do: 'put', of: 'card', to: 'player' }, { do: 'is', a: { kind: 'retainer', breeds: [words(v.subtype)] }, to: 'card' }, { do: 'life', set: v.life, to: 'card' }], holds: v.layers.flatMap(l => [].concat((inner('Layer', l, c) || {}).holds || inner('Layer', l, c) || [])).map(l => Object.assign({}, l, { if: [{ text: 'this card is a retainer' }].concat(l.if || []) })) }),
  EnterWithCounters: (v, c) => F('counter', { n: v, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : NAMED[c.card.name] ? { of: NAMED[c.card.name] } : {}),
  EnterWithCountersPerX: (v, c) => { const q = { to: 'card', ...(unit(c) === 'blood' ? { of: 'blood' } : {}) }; return { fx: [{ do: 'counter', n: v.per === 1 ? 'X' : { per: 'X', n: v.per }, ...q }].concat(v.plus ? [{ do: 'counter', n: v.plus, ...q }] : []) }; },
  EnterWithCountersPerOwn: (v, c) => F('counter', { n: { per: v.clans.concat(v.allies.map(words)).join(' or ') + ' you control', n: 1 }, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : {}),
  CountersFromActorCapacity: (v, c) => F('counter', { n: { per: v.half ? '2 capacity of the acting vampire, rounded down' : 'capacity of the acting vampire', n: 1 }, to: 'card' }, called(c)),
  CountersClearOnNewBearer: { then: { when: 'any', if: [{ text: 'another minion gets this card' }], fx: [{ do: 'counter', set: 0, to: 'card' }] } },
  EntryRemoveFromAshOrBurn: { then: { when: 'enter', or: [{ fx: [{ do: 'put', n: 1, of: { any: [{ kind: 'ally' }, { kind: 'vampire' }], side: 'mine', where: 'ash' }, from: 'ash', to: 'game' }] }, { fx: [{ do: 'burn', to: 'card' }] }] } },
  ActingBloodToNewUpTo: v => F('move', { of: 'blood', n: { upTo: v }, from: 'self', to: 'card' }),
  ChooseTarget: (v, c) => c.L.act === 'equip' ? { goes: { to: 'self' } } : { none: true },   // the line's `aim` is the one the card remembers as chosen: the equipment lies on the one who equips
  RechoosesOnControlChange: (v, c) => ({ then: { when: 'any', if: [{ text: "this location's controller changes" }], aim: Object.assign({}, c.L.aim), _more: true } }),   // the new controller chooses: no word says that it is he

  // ---- prices ----
  LockSelf: (v, c) => auto(c) && is(c, 'Conniver', 'Curmudgeon') ? { price: { lock: true } } : pays({ lock: true }, 'lock', { to: 'card' })(v, c),                           // on the card of a vampire or an ally the minion is this card, so it is `lock` for LockHost too
  BurnsBloodOrIsBurnedOnEntry: v => ({ or: [{ fx: [{ do: 'blood', n: -v, to: 'card' }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),
  HostBurnsBloodOrIsBurned: (v, c) => ({ or: [{ fx: [{ do: 'blood', n: -v, to: c.host }] }, { fx: [{ do: 'burn', to: c.host }] }] }),
  BurnSelf: (v, c) => is(c, 'Deploy the Hand') ? (c.L.who = { is: 'seat' }, c.L.whose = 'any', c.L.if = [{ text: 'that Methuselah has a target counter' }], F('counter', { of: 'target', n: -1 })) : c.on === 'use' && (onlyPrices(c) || is(c, 'Judgment: Camarilla Segregation', 'Rise of the Fallen', 'Extremis Boon', 'Judgment: Death to the Brujah!', 'Prophecies of Gehenna', '419 Operation', 'Failsafe', 'Wider View')) ? F('burn', { to: 'card' }) : pays({ burn: true }, 'burn', { to: 'card' })(v, c),   // "burn 2 blood to burn this card": it is what comes of the line; "burn this card to …": what it costs
  LockHost: (v, c) => c.on === 'use' && byHost(c) ? { price: locks(c) } : F('lock', { to: c.host }),
  LockActor: (v, c) => { if (is(c, 'Goodnight, Sweet Prince')){ delete c.L.who; delete c.L.req; return { aim2: { kind: 'vampire', side: 'mine', clans: ['Ravnos'], locked: false }, fx: { do: 'lock', to: 'aim2' } }; } if (c.actor === 'MasterForMinion' && !is(c, ...LOCK_TO)){ const { sects, clans } = c.L.req || {}; delete c.L.who; return { aim: { kind: 'vampire', side: 'mine', ready: true, locked: false, ...(sects ? { sects } : {}), ...(clans ? { clans } : {}) }, fx: { do: 'lock', to: 'aim' } }; } return c.on === 'use' || is(c, ...LOCK_TO) ? { price: locks(c) } : F('lock', host(c)); },   // Piper: "lock a ready unlocked Anarch you control"
  HostBurnBlood: (v, c) => is(c, 'Richard de Worde') ? (c.L.fx = c.L.fx.map(e => e.do === 'discard' ? { ...e, opt: true, pay: { blood: v } } : e), { none: true }) : is(c, 'Sergei Voshkov, The Eye') ? (c.L.fx = c.L.fx.filter(e => e.do !== 'show'), { price: { blood: v } }) : c.on === 'use' && (byHost(c) || asks(c, 'ActorBloodAtLeast')) ? { price: Object.assign({ blood: v }, either2(c, 'HostBurnLife') ? { life: or2(c, 'HostBurnLife') } : {}, c.L.act ? { late: true } : {}) } : F('blood', { n: -v, to: c.host }, own(c)),
  HostBurnLife: pays((v, c) => ({ ...(either2(c, 'HostBurnBlood') ? { blood: or2(c, 'HostBurnBlood') } : {}), life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
  BurnOwnLife: (v, c) => c.types.includes('Retainer') ? { price: { life: v, from: 'card' } } : pays(n => ({ life: n }), 'life', (n, x) => ({ n: -n, to: x.host }))(v, c),
  BurnActorBlood: pays(v => ({ blood: v }), 'blood', (v, c) => ({ n: -v, to: c.host })),   // "Burn 1 blood to …": part A 3.4
  PayBlood: v => ({ price: { blood: v, late: true } }),
  PayPool: pays(v => ({ pool: v }), 'pool', v => ({ n: -v, to: 'me' })),
  PayPoolX: xPaid('pool'),
  PlayerBurnsPool: v => ({ price: { pool: v } }),                                    // "burn 3 pool to choose a justicar", beside what the card itself costs
  CostsLessBlood: v => ({ price: { blood: -v } }),                                  // the printed cost is added to it: "as above, but this card costs 1 fewer blood"
  BurnConviction: pays(v => ({ conv: v }), 'counter', (v, c) => ({ n: -v, of: 'conviction', to: c.host })),
  PayConviction: { price: { conv: 1, late: true } },
  ActorBurnsBlood: pays(v => ({ blood: v }), 'blood', (v, c) => ({ n: -v, to: c.host })),
  ActorBurnsBloodX: xPaid('blood'),
  BurnEdge: (v, c) => ({ price: { edge: true, ...(c.L.act ? { late: true } : {}) } }),
  RemoveCounter: (v, c) => { const p = is(c, 'Split the Veil') ? F('counter', { n: -v, to: 'card' }) : pays(n => ({ counter: n }), 'counter', n => ({ n: -n, to: 'card', ...called(c) }))(v, c); return raw(c).hook === 'WouldReplace' ? { fx: [{ do: 'cannot', of: 'replace', to: 'me' }, p.fx] } : p; },   // "instead burn 1 counter from this card": the card is not replaced
  SpendMasterPhaseAction: { price: { mpa: 1 } },
  SpendDiscardPhaseAction: (v, c) => (raw(c).windows || []).includes('DiscardPhaseAction') ? { none: true } : { price: { dpa: 1 } },   // that window says it already
  RemoveCountersX: xPaid('counter'),
  SpendTransfers: v => ({ price: { transfers: v } }),
  DiscardAtRandom: pays(v => ({ discard: v, discardOf: { kind: 'card', left: 'at random' } }), 'discard', v => ({ n: v, random: true, to: 'me' })),
  DiscardStoredCopy: { price: { discard: 1, discardOf: { left: 'a copy of the card on this card' } } },
  RemoveOwnAshCards: pays(v => ({ ash: v }), 'put', v => ({ n: v, of: { kind: 'card' }, from: 'ash', to: 'game' })),
  OwnClanBurnsBlood: v => ({ price: { blood: 1, from: { kind: 'vampire', side: 'mine', ready: true, clans: [v] } } }),   // "burn 1 blood from a ready Tremere you control to …"

  // ---- numbers for a while ----
  AddIntercept: (v, c) => F('intercept', { n: v }, soon(c)),
  AttemptingIntercept: (v, c) => is(c, 'Maris Streck') ? (delete c.L.aim, F('intercept', { n: v, to: 'blocker' })) : F('intercept', { n: v }, asks(c, 'HostAttempting') ? {} : { to: c.L.aim ? 'aim' : 'blocker' }),
  YoungerIntercept: v => F('intercept', { n: v, to: { any: [{ kind: 'ally' }, { kind: 'vampire', younger: true }] } }),
  BurnForInterceptThisAction: () => F('intercept', { n: 1, opt: true, pay: { blood: 1 } }),
  TargetBurnsBloodForIntercept: () => F('intercept', { n: 1, to: 'aim', opt: true, pay: { blood: 1 }, by: 'aim' }),   // "that vampire can burn 1 blood to get +1 intercept"
  BleedMod: (v, c) => F('bleed', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}, actor(c)),
  BleedModX: (v, c) => { const t = (raw(c).terms || {}).OwnReadyUnlockedOfClan; if (t && c.L.price){ c.L.price = Object.assign({}, c.L.price); delete c.L.price.xIs; } return F('bleed', { n: t ? { per: 'ready unlocked ' + t + ' you control', n: 1 } : 'X' }, v.limited ? { limited: true } : {}, actor(c), c.lockX ? { opt: true, pay: c.lockX, when: 'announce' } : {}); },
  ReduceBleed: (v, c) => { if (is(c, 'Protected District')){ c.L.when = 'action'; c.L.if = [{ act: 'bleed' }, { atMe: true }]; c.extra.push({ on: 'play', at: [], ...(c.L.req ? { req: c.L.req } : {}), when: 'polling', if: [{ act: 'political' }], fx: [{ do: 'votes', n: 3, of: 'against' }] }); } return F('bleed', { n: -v }, actor(c)); },   // Protected District: "reduce the bleed … or +3 votes against the referendum", two options in one mode of theirs
  ReduceBleedX: (v, c) => F('bleed', { n: { per: 'X', n: -1 } }, actor(c)),
  AddVotes: v => F('votes', { n: v }),
  AddVotesAgainst: (v, c) => is(c, 'Protected District') ? { none: true } : F('votes', { n: v, of: 'against' }),
  AddVotesX: (v, c) => F('votes', { n: 'X' }, c.L.aim && c.L.aim.where !== 'ash' ? { to: 'aim' } : c.actor === 'Controller' ? { to: 'me' } : {}),
  HostVotes: (v, c) => F('votes', { n: v }, host(c)),
  ActingVotesInReferendum: v => F('votes', { n: v }),
  StealthIfOwnTarget: v => F('stealth', { n: v, if: [{ is: { who: 'aim', a: { side: 'mine' } } }] }),
  TargetInterceptThisAction: v => F('intercept', { n: v, to: 'aim', for: 'action' }),
  MethuselahVotes: v => F('votes', { n: v.n, to: 'me' }),
  GrantVotes: (v, c) => F('votes', { n: v.n, to: { ...voters(v.voters), ...(is(c, 'Amaravati') ? { ready: true } : {}) } }),
  TargetVotes: v => F('votes', { n: v, to: 'aim' }),
  TargetGainsVotes: v => F('votes', { n: v, to: 'aim' }),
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
  NamedCardOff: v => v.pool === v.blood ? F('cost', { n: -v.pool, of: 'that card' }) : { fx: [{ do: 'cost', n: -v.pool, of: 'that card', pay: { pool: v.pool } }, { do: 'cost', n: -v.blood, of: 'that card', pay: { blood: v.blood } }] },   // "reduced by 1 pool or by up to 2 blood", whichever it costs
  DeclaredActionLayer: (v, c) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w];   // "Minions without Temporis cannot block this action"
  if (w === 'CannotBlockWithout') return F('cannot', { of: 'block', to: { kind: 'minion', noDisc: x }, for: 'action' }); if (w === 'CannotBlockUntitled') return F('cannot', { of: 'block', to: { kind: 'minion', titled: false }, for: 'action' }); if (w === 'ActingCannotGainBlood') return F('cannot', { of: 'gain blood', for: 'action' });
  if (w === 'InterceptModFor') return F('intercept', { n: x.n, to: { any: [{ kind: 'vampire', disc: discs(x.disciplines) }, { breeds: x.subtypes.map(words) }] }, for: 'action' }); return { more: true }; },
  HuntBonusThisAction: (v, c) => is(c, 'Hospital Food', 'Guruhi Are the Land, The', "Wanderer's Counsel") ? F('blood', { n: v, if: [{ success: 'hunt' }] }, actor(c)) : F('hunt', { n: v }, actor(c)),   // three print "gains an additional blood", the others "+2 hunt"
  HuntAt: v => v ? F('hunt', { n: v }) : { none: true },                            // "Hunt at +4 hunt"
  OpposingStrengthMinus: v => F('strength', { n: -v, to: 'foe' }),
  HandSizeBonusUntilEndOfTurn: v => F('hand', { n: v, to: 'me', for: 'turn' }),

  // ---- blood, life, pool, counters ----
  AddHostBlood: (v, c) => auto(c) && is(c, 'Conniver', 'Curmudgeon') ? { fx: { do: 'blood', n: v, to: c.host, opt: true }, _who: { is: 'you' } } : F('blood', { n: v }, own(c), host(c)),   // these two: "you may lock this card to move 1 blood from the blood bank to this vampire"
  MayAddHostBlood: (v, c) => F('blood', { n: v, opt: true, to: c.host }, own(c)),
  ActorGainsBlood: (v, c) => F('blood', { n: v }, auto(c) ? { to: c.host } : {}),
  BloodToOwnVampires: (v, c) => F('blood', { n: v.n, to: among(v.filter, c, { kind: 'vampire', ...(v.every_methuselah ? {} : { side: 'mine' }), n: 'all' }) }),
  BloodToOwnUncontrolled: (v, c) => F('blood', { n: v.n, to: among(v.filter, c, { kind: 'vampire', side: 'mine', where: 'uncontrolled', n: 'all' }) }),
  TargetBloodToHost: (v, c) => F('move', { of: 'blood', n: v, from: 'aim' }, got(c), Object.keys(theirs(c)).length ? { life: true } : {}),
  BloodToTarget: (v, c) => F('blood', { n: v, to: 'aim' }, theirs(c).do ? { do: 'life' } : {}),
  BloodToTargetToStart: (v, c) => F('blood', { n: v === 255 ? { per: 'life it lacks to its starting life', n: 1 } : is(c, 'Healing Touch') ? { upTo: v } : v, to: 'aim' }, theirs(c), v === 255 ? {} : { max: 'start' }),   // "not to exceed starting life"
  BloodToActing: (v, c) => F('blood', { n: v }, c.actor === 'Combatant' ? {} : actor(c)),
  BloodToUncontrolledTarget: v => F('blood', { n: v, to: 'aim' }),
  HuntingGroundBlood: (v, c) => { if (!is(c, "Poacher's Hunting Ground")) return F('blood', { n: v, to: 'aim' }); delete c.L.if; c.L.aim = Object.assign({}, c.L.aim, { n: { upTo: 'X' } }); return { fx: { do: 'blood', n: v, to: 'aim' }, xIs: { count: { kind: 'location', words: ['hunting ground'], notwords: ['derivative'], side: 'others' } } }; },   // the Poacher's: "up to X", twelve abilities of theirs
  StealBloodFromTarget: (v, c) => F('move', { of: 'blood', n: v, from: 'aim' }, got(c), theirs(c).life ? { life: true } : {}),
  StealBloodUpTo: (v, c) => F('move', { of: 'blood', n: { upTo: v }, from: 'aim' }, got(c)),
  ActorBloodToSourceCard: (v, c) => F('move', { of: 'blood', n: v, from: from(c), to: 'card' }),
  ActorBloodToSourceCardUpTo: (v, c) => Object.assign(F('move', { of: 'blood', n: { upTo: v.max }, from: from(c), to: 'card' }), v.burn_at ? { then: { when: 'any', if: [{ counters: { min: v.burn_at } }], fx: [{ do: 'burn', to: 'card' }] } } : {}),
  CircleBloodMoves: v => { const w = { kind: 'vampire', side: 'mine', left: 'the Blood Brothers of this circle' }; return { fx: ['blood'].concat(v.equipment ? { kind: 'equipment' } : []).map(of => ({ do: 'move', of, n: { upTo: 'any' }, from: w, to: w })) }; },
  StealPoolFromTarget: v => F('move', { of: 'pool', n: v, from: 'aim', to: 'me' }),
  TargetBloodToPool: v => F('move', { of: 'blood', n: v, from: 'aim', to: 'me' }),
  BloodToCard: v => F('move', { of: 'blood', n: v, from: 'aim', to: 'card' }),
  MoveBloodTargetToPoolX: () => F('move', { of: 'blood', n: 'X', from: 'aim', to: 'me' }),   // "2 to 5", "any amount": the row of the pick has the bounds
  HostBloodToPool: (v, c) => Object.assign({ who: c.host === 'bearer' ? { is: 'seat', side: 'bearer' } : { is: 'you' } }, c.host === 'bearer' ? { whose: 'bearer' } : {}, F('move', { of: 'blood', n: v, from: c.host, to: 'me' })),   // "during their master phase, this vampire's controller can …"
  PoolToHostBlood: (v, c) => Object.assign({ who: c.host === 'bearer' ? { is: 'seat', side: 'bearer' } : { is: 'you' } }, c.host === 'bearer' ? { whose: 'bearer' } : {}, F('move', { of: 'pool', n: v, from: 'me', to: c.host })),
  PoolToTargetBlood: v => F('move', { of: 'pool', n: v, from: 'me', to: 'aim' }),
  PayPoolToCardController: v => F('move', { of: 'pool', n: v, from: 'me', to: { kind: 'seat', left: 'who controls this card' } }),
  OwnReadyOfClanBloodToUncontrolledTarget: v => F('move', { of: 'blood', n: 1, from: { kind: 'vampire', side: 'mine', ready: true, clans: [v], n: 'all' }, to: 'aim' }),
  TargetBurnLife: (v, c) => F('blood', { n: -v, to: 'aim' }, theirs(c)),
  TargetBurnsBlood: v => F('blood', { n: -v, to: 'aim' }),
  TargetRetainerBurnsLife: (v, c) => is(c, 'Smash and Grab') ? F('life', { n: -v, to: 'aim' }) : F('damage', { n: v, to: 'aim' }, is(c, 'Tanginé') ? {} : { unpreventable: true }),   // printed as damage on all the others
  BlockerBurnsBloodOrLife: v => F('blood', { n: -v, life: true, to: 'blocker' }),
  BlockerBurnsBlood: v => F('blood', { n: -v.n, to: 'blocker' }, v.younger_only ? { if: [{ is: { who: 'blocker', a: { younger: true } } }] } : {}),
  OpposingBurnsBlood: v => F('blood', { n: -v, to: 'foe' }),
  ActingBurnsBlood: (v, c) => F('blood', { n: -v, to: 'actor' }, is(c, 'Friend of Mine') ? {} : { life: true }),
  ActingBurnsBloodOrLife: v => F('blood', { n: -v, life: true, to: 'actor' }),
  TallyBloodAgainst: v => F('blood', { n: -v, to: { kind: 'vampire', left: 'each that casts votes or ballots against this referendum' }, when: 'counted' }),
  TargetLosesHuntBlood: () => F('hunt', { set: 0, to: 'aim' }),   // "does not gain any blood from the hunt"
  BloodToTargetFull: () => F('blood', { n: { per: 'blood it lacks to its capacity', n: 1 }, to: 'aim' }),
  ActorBloodToCapacity: (v, c) => F('blood', { n: { per: 'blood it lacks to its capacity', n: 1 } }, auto(c) ? { to: c.host } : {}),
  TargetLifeIfNone: v => F('life', { n: v.n, to: 'aim', if: [{ text: 'they have no life' }] }, v.to_start ? { max: 'start' } : {}),
  HostBloodToTarget: (v, c) => F('move', { of: 'blood', n: v, from: from(c), to: 'aim' }, Object.keys(theirs(c)).length ? { life: true } : {}, is(c, 'Sri Sansa') ? { max: 'start' } : {}),
  HostBloodToUncontrolledTarget: (v, c) => F('move', { of: 'blood', ...upTo('HostBloodToUncontrolledTarget', v, c), from: from(c), to: 'aim' }),
  DistributeToUncontrolled: (v, c) => { const to = { kind: 'vampire', side: 'mine', where: 'uncontrolled', clans: [v.clan] }, q = { do: 'move', of: 'blood', from: from(c) }; return v.n > 1 ? { fx: { ...q, n: { upTo: v.n }, to: { ...to, n: { upTo: 'any' } }, opt: true }, _who: { is: 'you' } } : { aim: to, fx: { ...q, n: v.n, to: 'aim', opt: true } }; },   // "distribute up to 5 blood"; "can move 1 blood"
  UncontrolledSourceBloodToTarget: (v, c) => is(c, 'Undue Influence') ? (c.L.aim = { kind: 'vampire', where: 'uncontrolled', side: 'mine' }, { aim2: { kind: 'vampire', where: 'uncontrolled' }, ...F('move', { of: 'blood', n: v, from: 'aim2', to: 'aim' }) }) : F('move', { of: 'blood', n: v, from: { kind: 'vampire', where: 'uncontrolled', ...(raw(c).terms === 'PreySlot' ? { side: 'prey' } : {}) }, to: 'aim' }),
  PreyUncontrolledBloodToPool: (v, c) => ({ ...(c.L.aim ? {} : { aim: { kind: 'vampire', side: 'prey', where: 'uncontrolled' } }), ...F('move', { of: 'blood', n: v, from: c.L.aim ? { kind: 'vampire', side: 'prey', where: 'uncontrolled' } : 'aim', to: 'prey' }) }),
  GainPool: (v, c) => auto(c) && is(c, 'Black Throne, The') ? { price: { lock: true }, fx: { do: 'pool', n: v, to: 'me', opt: true } } : F('pool', { n: v, to: 'me' }),   // The Black Throne: "you can lock this card … to gain 1 pool"
  GainEdge: () => F('control', { of: 'edge', to: 'me' }),
  GainEdgeAsPlayed: () => F('control', { of: 'edge', to: 'me' }),
  MayGainPool: v => F('pool', { n: v, to: 'me', opt: true }),
  ActingControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.actor }),
  PreyBurnsPool: v => F('pool', { n: -v, to: 'prey' }),
  PreyBurnsPoolPerNamed: v => ({ fx: [{ do: 'pool', n: { per: v.name + ' you control', n: -v.per }, to: 'prey' }, { do: 'burn', to: { kind: 'card', named: v.name, side: 'mine', n: 'all' } }] }),
  BurnPool: (v, c) => F('pool', { n: -v, to: phase(c) }),
  TheirControllerBurnsPool: (v, c) => F('pool', { n: -v, to: raw(c).hook === 'HostToTorpor' ? (c.host === 'card' ? 'me' : 'bearerSeat') : SEAT.that }),
  AddCounter: (v, c) => is(c, 'Pulled Fangs', 'Prison of the Mind') ? { none: true } : is(c, 'Surge') ? F('counter', { n: v, of: 'surge', to: 'bearer' }) : F('counter', { n: v, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : called(c), auto(c) && is(c, 'Dead Pool') ? { opt: true } : {}),   // Dead Pool: "you can add 1 counter to this card"
  AddCounterToTargetCard: v => F('counter', { n: v, to: 'aim' }),
  MayAddCounter: () => F('counter', { n: 1, to: 'card', opt: true }),
  RemoveAllSourceCounters: (v, c) => auto(c) || c.L.act ? F('counter', { set: 0, to: 'card' }) : { price: { counter: 'all' } },
  ClearCounters: (v, c) => F('counter', is(c, 'Surge') ? { set: 0, of: 'surge', to: 'bearer' } : { set: 0, to: 'card' }),
  TargetCardCounterToPool: () => F('move', { of: 'counter', n: 1, from: 'aim', to: 'me' }),
  CounterToTargetBlood: (v, c) => F('move', { of: unit(c), n: 1, from: 'card', to: 'aim' }),
  CounterToPool: (v, c) => (c.L.fx || []).some(e => e.do === 'move' && e.from === 'card') ? { none: true } : F('move', { of: unit(c), n: (raw(c).effects || []).filter(e => e === 'CounterToPool').length || 1, from: 'card', to: 'me' }),   // twice on a line: "move 2 blood from this card"
  CountersToPool: (v, c) => F('move', { of: unit(c), n: 'all', from: 'card', to: 'me' }),
  CountersToTargetBloodFed: v => F('move', { of: 'blood', n: v.all ? 'all' : 1, from: 'card', to: 'aim' }),
  HostCounter: (v, c) => F('counter', { n: 1, of: words(v), to: c.host }),
  ActorCounter: v => F('counter', { n: 1, of: words(v) }),
  TargetCounter: v => F('counter', { n: 1, of: words(v), to: 'aim' }),
  HostBurnsBloodOrBurnSelf: (v, c) => ({ or: [{ fx: [v.to_card ? { do: 'move', of: 'blood', n: v.n, from: c.host, to: 'card' } : { do: 'blood', n: -v.n, to: c.host }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),
  CorruptTargetMinion: () => F('counter', { n: 1, of: 'corruption', to: 'aim' }),
  CorruptTargetMayStealAtCapacity: () => ({ fx: [{ do: 'counter', n: 1, of: 'corruption', to: 'aim' }, { do: 'control', of: 'aim', to: 'me', opt: true, pay: { counter: 'all' }, if: [{ text: 'your corruption counters on them equal or exceed their capacity or cost' }] }] }),
  GainConviction: (v, c) => places(['hand', 'ash'].concat(v.library ? 'library' : []), { do: 'counter', n: 1, of: 'conviction', to: c.host, ...(auto(c) ? { opt: true } : {}) }),
  AtCountersBurnAndGain: v => ({ then: { when: 'any', if: [{ counters: { min: v.at } }], fx: [{ do: 'burn', to: 'card' }, { do: 'pool', n: v.pool, to: 'me' }] } }),
  TargetControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.aim }),
  TargetSeatBurnsPool: v => F('pool', { n: -v, to: 'aim' }),
  BlockerControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.blocker }),
  BurnSelfUnlessPool: v => ({ or: [{ fx: [{ do: 'pool', n: -v, to: 'me' }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),
  PoolToCounter: (v, c) => F('move', { of: 'pool', n: v, from: auto(c) ? phase(c) : 'me', to: 'card' }),
  BurnSelfWithoutCounters: () => ({ then: { when: 'any', if: [{ counters: { max: 0 } }], fx: [{ do: 'burn', to: 'card' }] } }),
  BurnSelfAtCounters: (v, c) => is(c, 'Pulled Fangs', 'Prison of the Mind') ? { uses: v, ...F('burn', { to: 'card' }) } : ({ then: { when: 'any', if: [{ counters: { min: v } }], fx: [{ do: 'burn', to: 'card' }] } }),
  OpposingBloodOntoCard: v => Object.assign({ goes: { to: 'play' } }, F('move', { of: 'blood', n: { upTo: v.n }, from: 'foe', to: 'card' }), v.back_after_combat ? { then: { when: 'after', fx: [{ do: 'move', of: 'blood', n: 'all', from: 'card', to: 'foe' }, { do: 'burn', to: 'card' }] } } : {}),
  EatAshAlly: (v, c) => { const p = fromAsh(c, 1, { kind: 'ally', side: 'any' }, { to: 'game' }); return Object.assign(p, { fx: [p.fx, { do: 'blood', n: v.blood }].concat(v.unlock ? [{ do: 'unlock' }] : []) }); },
  CannotGainLife: { holds: { fx: [{ do: 'cannot', of: 'gain life', to: 'card' }] } },

  // ---- locked, unlocked, awake ----
  UnlockActor: (v, c) => F('unlock', auto(c) ? host(c) : is(c, 'Feral Hound') ? { when: 'after' } : {}),
  UnlockHost: (v, c) => F('unlock', host(c)),
  MayUnlock: (v, c) => ({ fx: { do: 'unlock', opt: true, to: c.host }, ...(v.once_each_turn ? { lim: { n: 1, per: 'turn' } } : {}) }),
  UnlockTarget: () => F('unlock', { to: 'aim' }),
  UnlockActing: (v, c) => F('unlock', actor(c)),
  UnlockActorAtDiscard: () => F('unlock', { when: 'discard' }),
  UnlockActorIfSuccessful: (v, c) => { if (is(c, 'Gift of Bellona')){ c.L.when = 'resolve'; c.L.if = (c.L.if || []).concat({ success: true }); return F('unlock'); } return F('unlock', { when: 'after', if: [{ success: true }] }); },   // Gift of Bellona: "only usable when an action to equip with a weapon is successful"
  UnlockActorIfClanCapacity: v => F('unlock', { if: [{ is: { who: 'self', a: { ...(v.clan ? { clans: [v.clan] } : {}), min: v.n } } }] }),
  UnlockOpponentWithCombatEnds: () => F('unlock', { to: 'foe' }),
  UnlockAtEndIfBlocks: (v, c) => F('unlock', { when: 'after' }, is(c, 'Peacemaker') ? {} : { if: [{ blockedBy: 'self' }] }),   // Peacemaker is played after the block
  UnlockForBloodIfSuccessful: v => F('unlock', { opt: true, pay: { blood: v }, when: 'after', if: [{ success: true }] }),
  UnlockAtEndIfReady: () => F('unlock', { when: 'after', if: [{ is: { who: 'self', a: { ready: true } } }] }),
  EquipActionUnlocksEndOfTurn: () => F('unlock', { when: 'turnEnd', if: [{ success: true }] }),
  UnlockSelf: () => F('unlock', { to: 'card' }),
  SkipNextUnlock: (v, c) => ({ fx: NEXT(host(c)) }),
  HostBurnBloodToUnlock: (v, c) => auto(c) ? F('unlock', host(c), { opt: true, pay: { blood: 1 } }) : { price: { blood: 1 }, fx: { do: 'unlock' } },
  UnlockRecruiterOnFirst: () => F('unlock', { if: [{ text: 'this is their first successful recruit ally action this turn' }] }),
  LockTarget: () => F('lock', { to: 'aim' }),
  LockBlocker: (v, c) => F('lock', c.actor === 'ReactingMinion' ? {} : { to: 'blocker' }),   // a reaction locks the vampire who blocks and plays it; a modifier, or a card in play, locks the blocking minion
  LockXPicks: (v, c) => { const x = raw(c).terms.XMinionPicks, f = JSON.stringify(x.filter); return F('lock', { n: { per: 'X beyond the first', n: 1 }, to: { any: [{ kind: 'ally' }, { kind: 'vampire', ...(/Younger/.test(f) ? { younger: true } : {}) }], ...(/PredatorOrPrey/.test(f) ? { side: 'beside' } : {}), ...(x.one_exempt ? { left: 'one of them may be the same age or older' } : x.boost ? { left: 'not older than this vampire at the capacity it takes for this' } : {}) } }); },
  LockActorHeld: (v, c) => ({ price: heldLock(v[0], v[1], c) }),
  Stun: () => ({ fx: STUN({ to: 'aim' }) }),
  LockAttempting: () => F('lock', { to: 'blocker' }),
  LockTargetCard: () => F('lock', { to: 'aim' }),
  LockTargetsSkipUnlock: () => ({ fx: [{ do: 'lock', to: 'aim' }, NEXT({ to: 'aim' })] }),
  ActingSkipsNextUnlock: (v, c) => ({ fx: is(c, 'Internal Recursion') ? { do: 'cannot', of: 'unlock', to: 'actor', when: 'unlock' } : NEXT({ to: 'actor' }) }),   // Internal Recursion prints no "as normal"
  ToggleLockTarget: () => ({ or: [{ fx: [{ do: 'lock', to: 'aim' }] }, { fx: [{ do: 'unlock', to: 'aim' }] }] }),
  NoLockForBlock: () => F('cannot', { of: 'lock', when: 'blocked', for: 'action' }),
  LockIfNoBlock: () => F('lock', { when: 'after', if: [{ text: 'they did not block this action' }] }),
  Wake: () => F('wake'),
  WakeTarget: () => F('wake', { to: 'aim' }),
  LeaveIncapacitated: () => ({ fx: [{ do: 'rescue' }, { do: 'life', set: 1 }] }),   // the rulebook's for every imbued: no card prints it
  TargetLeavesTorpor: () => F('rescue', { to: 'aim' }),
  ActorLeavesTorpor: () => F('rescue'),
  HostLeavesTorpor: (v, c) => F('rescue', host(c)),
  TargetToTorpor: () => F('torpor', { to: 'aim' }),
  GoToTorpor: (v, c) => F('torpor', { to: c.host }),
  TorporAfterCombat: v => ({ fx: [{ do: 'torpor', when: 'after' }].concat(v.quiet_rounds ? { do: 'ends', when: 'roundEnd', if: [{ text: 'three rounds of combat have passed with no cards played' }] } : []) }),

  // ---- burned, stolen, moved ----
  BurnTargetCard: () => F('burn', { to: 'aim' }),
  BurnTargetMinion: () => F('burn', { to: 'aim' }),
  BurnActingMinion: (v, c) => F('burn', actor(c)),
  BurnAtActionEnd: { _lent: true },                                                 // on nobody's text: the card lies on him in their engine alone, until the action ends (defs.js, lent())
  BurnOpposingMeleeWeaponIfItHit: () => F('burn', { to: { kind: 'equipment', words: ['melee', 'weapon'], left: "the opposing minion's" }, if: [{ text: 'any of the damage was from that weapon' }] }),
  BurnedDamagesBearer: v => ({ then: { when: 'leave', if: [{ text: 'this equipment is burned' }], fx: [{ do: 'damage', n: v.n, env: true, unpreventable: true, to: 'bearer' }] } }),
  BurnSourceIfBlocked: () => F('burn', { to: 'card', when: 'blocked', if: [{ blocked: true }] }),
  BurnChosenCard: () => F('burn', { to: 'chosen' }),
  BurnChosenMinion: () => F('burn', { to: 'chosen' }),
  BurnAfterStrike: () => F('burn', { to: 'card', when: 'strike' }),
  BurnAtCombatEnd: (v, c) => beside(c, 'LastingOnActor') ? { _lent: 'combat' } : F('burn', { to: 'card', when: 'combatEnd' }),
  SaveFromHuntBurn: (v, c) => v.cancels ? F('cancel', { of: 'blood hunt' }) : beside(c, 'TargetToControllersUncontrolled') ? { none: true } : F('cannot', { of: 'burn', to: 'aim', if: [{ text: 'by this blood hunt' }] }),   // Lay Low moves the vampire out of its reach instead
  SaveFromCombatBurn: () => F('cannot', { of: 'burn', to: 'aim', for: 'combat' }),
  BurnOthersLabeledOnTarget: v => F('burn', { to: { kind: 'card', words: [words(v)], other: true, n: 'all', left: 'on that minion' } }),
  RemoveTargetForPool: (v, c) => ({ fx: [{ do: 'put', of: 'aim', to: 'game' }, { do: 'pool', n: { per: 'capacity or cost of that minion', n: 1 }, to: (c.L.aim || {}).side === 'mine' ? 'me' : SEAT.aim }] }),
  ShuffleSourceIntoLibrary: () => F('put', { of: 'card', to: 'library', place: 'shuffled' }),
  RemoveHostFromGame: (v, c) => F('put', { of: c.host, to: 'game' }),
  HostToUncontrolled: (v, c) => F('put', { of: c.host, to: 'uncontrolled' }),
  TargetToControllersUncontrolled: () => F('put', { of: 'aim', to: 'uncontrolled' }),
  MoveBetweenVampires: (v, c) => ({ aim: { n: 2 }, fx: ['blood', { kind: 'equipment' }].concat(v.retainers ? { kind: 'retainer' } : []).map(of => ({ do: of === 'blood' ? 'move' : 'put', of, n: { upTo: 'any' }, from: 'aim', to: 'aim' })) }),   // between any two of them
  BurnSource: (v, c) => is(c, 'Akhenaten, The Sun Pharaoh', 'Masai Blood Milk', 'Zombie') ? { price: { burn: true, late: true } } : F('burn', { to: 'card' }),   // "burn himself to burn a Ministry", "burn this card to get …": what it takes; elsewhere it is what comes of the action
  EntryBurnAllyOrRetainer: { then: { when: 'enter', fx: [{ do: 'burn', to: { any: [{ kind: 'ally' }, { kind: 'retainer' }], side: 'mine' } }] } },
  StealTargetVampire: steal,
  StealTargetAlly: steal,
  StealTargetCard: steal,
  StealHost: (v, c) => F('control', { of: c.host, to: 'me' }),
  StealLocation: steal,
  PredatorTakesControl: () => F('control', { of: 'card', to: 'predator' }),
  GiveToPrey: () => F('control', { of: 'card', to: 'prey' }),
  TakeControlOfHost: (v, c) => ({ ...(c.L.act === 'card' ? { act: 'theft' } : {}), fx: [{ do: 'unlock', to: c.host }, { do: 'control', of: c.host, to: 'me', for: 'turn' }] }),
  TakeControlOfTargetUntilEndOfTurn: (v, c) => Object.assign(F('control', { of: it(c), to: 'me', for: 'turn' }), c.L.act === 'card' ? { act: 'theft' } : {}),

  // ---- cards from the library, the hand, the ash heap ----
  SearchToHand: (v, c) => seen(F('put', c.on === 'use' ? { n: 1 } : {}, { of: is(c, 'Danylo') ? { kind: 'location' } : cards(v.filter, c), from: 'library', to: 'hand' }), is(c, 'Arms Dealer', 'Dan Murdock', 'Cristos Mantigo', 'Thomas Steed, The Angry')),   // Danylo: any location, not only a master card
  SearchLibraryToHand: (v, c) => seen(F('put', c.on === 'use' ? { n: 1 } : {}, { of: cards(v.filter, c), from: 'library', to: 'hand' }), is(c, "Al's Army Apparatus", 'Inconnu Tutelage')),
  SearchDisciplineMaster: (v, c) => { const e = { do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), to: v.to_target ? 'aim' : c.host }; return v.library_only ? { fx: { ...e, from: 'library' } } : places(['library', 'ash'], e); },
  SearchStore: (v, c) => Object.assign(F('put', { n: v.from === 'HandAshOrLibrary' ? v.n : { upTo: v.n }, of: Object.assign(cards(v.filter, c), v.from === 'Library' ? {} : { left: v.from === 'LibraryAndAsh' ? 'from your library and/or ash heap' : 'from your hand, ash heap or library' }), ...(v.from === 'Library' ? { from: 'library' } : {}), to: 'card', ...(is(c, 'Mokolé Blood') ? { down: true } : {}) }), is(c, 'Mokolé Blood') ? LOOK : {}),   // several cards, and not all of them need lie in the same place: `left` says where
  CryptClanToUncontrolled: (v, c) => seen({ fx: [{ do: 'put', of: { kind: 'vampire', ...(v.clan ? { clans: [v.clan] } : {}), ...(v.younger ? { younger: true } : {}), ...(v.with ? { disc: v.with } : {}), ...(v.max_level && v.max_level[1] === 0 ? { noDisc: v.max_level[0] } : {}), ...(v.scarce ? { left: 'scarce' } : v.max_level && v.max_level[1] ? { left: 'without superior ' + v.max_level[0] } : {}) }, from: 'crypt', to: 'uncontrolled', ...(v.blood ? { with: { blood: v.blood } } : {}), ...(is(c, 'Recruitment', 'Stranger Among Us, The') ? { down: true } : {}) }] }, is(c, 'Evil Jensen')),
  CryptNamedToUncontrolled: v => seen(F('put', { of: { kind: 'vampire', named: v }, from: 'crypt', to: 'uncontrolled' })),
  CryptTopToUncontrolled: (v, c) => F('draw', { n: 1, from: 'crypt' }, auto(c) ? { to: 'me' } : {}),
  DrawThenDiscardDown: (v, c) => F('draw', { n: v }, auto(c) ? { opt: true } : {}),   // in a rider it is "you may draw"
  SearchEquip: (v, c) => Object.assign(F('put', { of: Object.assign(cards(v, c), { kind: 'equipment' }), from: 'library' }, PAID), kindOf(c, 'equip')),
  SearchNamedToHandOrUncontrolled: (v, c) => { const lib = { do: 'put', n: 1, of: { kind: 'library', named: 'picked' }, from: 'library', to: 'hand' }; return seen(is(c, "Sibyl's Tongue") ? { fx: lib } : { or: [{ fx: [lib] }, { fx: [{ do: 'put', n: 1, of: { kind: 'crypt', named: 'picked' }, from: 'crypt', to: 'uncontrolled' }] }] }); },
  StoreFromHandX: (v, c) => ({ ...F('put', { n: { upTo: 'any' }, of: cards(v, c), from: 'hand', to: 'card', down: true }), ...LOOK }),
  StorePickedFromHand: (v, c) => Object.assign(F('put', { n: 1, of: Object.assign(cards(((raw(c).terms || {}).Discard || {}).of || 'Any', c), is(c, 'Delivery Truck') ? { notwords: ['location'] } : {}), from: 'hand', to: 'card', ...(is(c, 'Delivery Truck') ? { down: true } : {}) }), is(c, 'Delivery Truck') ? LOOK : {}),
  MastersFromHandOntoNew: (v, c) => F('put', { n: { upTo: v }, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), from: 'hand', to: 'card' }),
  EquipFirstFound: v => F('put', { n: 1, of: { kind: 'equipment', ...(v.label ? { words: [words(v.label)] } : {}), left: 'the first you find' }, from: 'library' }, v.on_any_own ? { to: { kind: 'minion', side: 'mine', ready: true } } : {}, PAID),
  ExchangeHandForAsh: (v, c) => { const p = fromAsh(c, 1, cards(v, c), { to: 'hand' }); return Object.assign(p, { fx: [p.fx, { do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'ash' }] }); },
  AshCardToLibraryBottom: (v, c) => fromAsh(c, 1, { kind: 'card' }, { to: 'library', place: 'bottom' }),
  AshCardOfToHand: (v, c) => fromAsh(c, 1, cards(v, c), { to: 'hand' }),
  RemoveAshPick: (v, c) => { const k = raw(c).terms.AnyAshPick; return fromAsh(c, 1, { ...(k === 'Mortal' ? { any: [{ kind: 'ally', breeds: ['mortal'] }, { kind: 'retainer', breeds: ['mortal'] }] } : k === 'MinionOrRetainer' ? { any: [{ kind: 'minion' }, { kind: 'retainer' }] } : { kind: 'vampire' }), side: 'any' }, { to: 'game' }); },
  ActionCardToHand: () => F('put', { of: 'the action card that was played', to: 'hand' }),
  SearchEmploy: (v, c) => { const q = { do: 'put', n: 1, of: v.filter.NamedAny ? { kind: 'retainer', breeds: ['gargoyle creature'] } : Object.assign(cards(v.filter, c), { kind: 'retainer' }), ...PAID }; return Object.assign({ fx: [].concat(v.hand ? [] : { ...q, from: 'library' }, v.off ? { do: 'cost', n: -v.off, of: 'that retainer' } : [], v.extra_life ? { do: 'life', n: v.extra_life, to: { kind: 'retainer', left: 'that retainer' } } : []) }, v.hand ? places(['library', 'hand'], q) : {}, kindOf(c, 'employ')); },
  EquipStored: () => F('put', { n: 1, of: { kind: 'equipment' }, from: 'card' }, PAID),
  BearerStore: (v, c) => { const own = !is(c, "Massassi's Honor"); return { holds: { fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', to: own ? 'bearer' : 'chosen' }] }, ...(own ? { then: { when: 'any', if: [{ text: 'it has no cards on it' }], fx: [{ do: 'burn', to: 'card' }] } } : {}) }; },   // "This Gangrel can play these cards as if from your hand"
  BurnTargetCryptTop: (v, c) => ({ fx: [].concat(v.only_vampire_with ? [{ do: 'show', of: 'crypt', n: 1, from: 'aim' }] : [], { do: 'put', n: 1, of: { kind: 'card', side: prey(c) || 'chosen' }, from: 'crypt', to: 'ash', ...(v.only_vampire_with ? { if: [{ text: 'it is a vampire with Blood Sorcery [tha]' }] } : {}) }, v.pool_if ? [{ do: 'pool', n: v.pool_if[1], to: 'me', if: [{ text: 'that card is a ' + words(v.pool_if[0]) }] }] : []) }),
  LookAtLibraryTop: v => F('show', { of: 'library', n: v.n, from: { Active: 'whose', Any: 'each', Prey: 'prey', Own: 'me' }[v.of] }),
  LookAtBledLibraryTop: v => F('show', { of: 'library', n: v, from: 'target' }),
  PeekHand: (v, c) => F('show', { of: 'hand', from: prey(c) || 'aim' }),
  PeekBledHandIfBearer: () => F('show', { of: 'hand', from: 'target', opt: true }),
  PeekHostControllersHand: (v, c) => F('show', { of: 'hand', from: c.host === 'bearer' ? 'bearerSeat' : { kind: 'seat', left: "this vampire's controller" } }),
  PeekOpponentControllersHand: () => F('show', { of: 'hand', from: SEAT.foe }),
  ReorderTop: v => ({ fx: [{ do: 'show', of: 'library', n: v.n, from: 'me', order: true }].concat(v.unlock ? [{ do: 'unlock' }] : []) }),
  ReorderTopOfLibrary: v => ({ fx: [{ do: 'show', of: 'library', n: v.n, from: 'me', order: true }].concat(v.may_bottom ? [{ do: 'put', n: v.n, of: 'card', from: 'library', to: 'library', place: 'bottom', opt: true }] : []) }),
  RevealCryptTop: v => { const top = 'the top card of your crypt is ', one = { if: [{ text: top + 'a ' + v.clan }] }; return { fx: [{ do: 'show', of: 'crypt', n: 1, from: 'me', to: 'each' }, { do: 'draw', n: 1, from: 'crypt', ...one }, { do: 'blood', n: v.blood, to: { kind: 'vampire', clans: [v.clan], side: 'mine', where: 'uncontrolled', ...(v.if_younger ? { younger: true } : {}), left: 'the one drawn this way' }, ...one }, { do: 'put', of: 'that card', from: 'crypt', to: 'crypt', place: v.shuffle ? 'shuffled' : 'bottom', if: [{ text: top + 'not a ' + v.clan }] }] }; },
  DiscardFromTargetHand: (v, c) => { const to = prey(c) || 'aim'; return { fx: [{ do: 'show', of: 'hand', from: to }, { do: 'discard', n: 1, of: 'a card of your choice', to }] }; },
  DiscardHand: (v, c) => F('discard', { n: 'all', to: c.actor === 'HostControllersPredator' ? { kind: 'seat', left: "this vampire's controller" } : 'me' }),
  DiscardChosenX: (v, c) => F('discard', { n: 'X' }, v === 'Any' ? {} : { of: cards(v, c) }, is(c, 'Call the Wild Hunt') ? { opt: true } : {}),
  DiscardOfElseLockHost: (v, c) => ({ or: [{ fx: [{ do: 'discard', n: 1, of: cards(v, c), to: c.host === 'bearer' ? 'bearerSeat' : 'me' }] }, { fx: [{ do: 'lock', to: c.host }] }] }),
  DiscardUpTo: v => F('discard', { n: { upTo: v === 255 ? 'any' : v } }),
  TargetSeatDiscardsAtRandom: (v, c) => F('discard', { n: v, random: true, to: c.L.aim ? 'aim' : 'target' }),
  TargetDiscardsAllOf: (v, c) => ({ fx: [{ do: 'show', of: 'hand', from: 'aim' }, { do: 'discard', n: 'all', of: cards(v.filter, c), to: 'aim' }].concat(v.blood_each ? [{ do: 'blood', n: { per: 'card discarded this way', n: v.blood_each } }] : [], v.put_on_actor ? [{ do: 'put', n: 1, of: { kind: 'equipment', left: 'one of the non-location cards discarded this way' }, from: 'ash', to: 'self', opt: true }] : []) }),
  AshMinionCardToPlay: (v, c) => { const t = raw(c).terms, k = t && t.AnyAshPick ? words(t.AnyAshPick.BurnedSinceYourLastTurnOf) : ''; return fromAsh(c, 1, { ...(k ? { kind: k, side: 'any' } : { any: [{ kind: 'ally' }, { kind: 'retainer' }] }), left: 'burned from play since your last turn' }, k === 'retainer' ? { with: { life: 'start' } } : { to: k ? 'ready' : 'play', with: { life: 'start' } }); },   // an ally to the ready region, a retainer to the acting minion
  AshMinionCardToHand: (v, c) => fromAsh(c, 1, { any: [{ kind: 'ally' }, { kind: 'retainer' }], left: 'burned from play since your last turn' }, { to: 'hand' }),
  AshVampireToReady: (v, c) => { const t = (raw(c).terms || {}).OwnAshBurnedVampire || { yours_since_last_turn: true }, p = fromAsh(c, 1, { kind: 'vampire', left: t.yours_since_last_turn ? 'burned since your last turn' : 'burned from play, with superior Fortitude [FOR] and superior Necromancy [NEC]' }, { to: 'ready', with: { blood: 0 } }); return p; },
  AshToLibraryTop: (v, c) => Object.assign(fromAsh(c, v.up_to ? { upTo: v.n } : v.n, cards(v.filter, c), { to: 'library', place: v.bottom ? 'bottom' : 'top' }), v.cut ? { more: true } : {}),   // more: "you may then cut your library once"
  BurnBledLibraryTop: v => F('put', { n: v, of: { kind: 'card', side: 'target' }, from: 'library', to: 'ash' }),
  LookAtRandomPreyHandCard: v => ({ fx: [{ do: 'show', of: 'hand', n: 1, from: 'prey', random: true }].concat(v.discard_if ? [{ do: 'discard', n: 1, of: 'that card', to: 'prey', if: [{ text: 'it is a political action card' }] }] : []) }),
  PeekActingControllersHand: () => F('show', { of: 'hand', from: SEAT.actor }),
  EmployNamed: fromHand,
  EquipNamed: fromHand,

  // ---- the action ----
  EnterCombatWithTarget: (v, c) => { if (is(c, "Saulot's Avenging Fist")){ c.L.aim = { kind: 'vampire', notclans: ['Salubri'] }; return { act: 'rush', fx: [{ do: 'fight', to: 'aim' }, { do: 'stealth', n: 1, if: [{ is: { who: 'aim', a: { clans: ['Tremere'] } } }] }] }; } return Object.assign(F('fight', { to: 'aim' }), c.L.act === 'card' ? { act: 'rush' } : {}); },   // Saulot's Avenging Fist: two abilities of theirs, one printed action
  QueueCombatWithAttempting: v => F('fight', { to: 'blocker', queued: true }, v.after_resolution ? { when: 'after' } : {}),
  QueueCombatWithOpponent: () => F('fight', { to: 'foe', queued: true }),
  QueueCombatAfterBlock: v => { const to = v.with_blocker ? 'blocker' : 'actor'; return { fx: [{ do: 'fight', to }, { do: 'cannot', of: 'strike', to, for: 'combat', if: [{ round: 1 }] }].concat(v.press ? [{ do: 'press', n: 1, opt: true, for: 'combat' }] : []) }; },
  FightsBlockerAsAlly: v => ({ goes: { to: 'play' }, body: { life: v.body.life, str: v.body.strength, bleed: v.body.bleed }, fx: [{ do: 'cancel', of: 'combat' }, { do: 'fight', from: 'card', to: 'blocker' }].concat(v.press ? [{ do: 'press', n: 1, opt: true, for: 'combat', when: 'press', to: 'card' }] : []), holds: turns({ kind: 'ally' }), then: [{ when: 'after', fx: [{ do: 'burn', to: 'card' }] }, { when: 'any', if: [{ text: 'that combat is canceled' }], fx: [{ do: 'burn', to: 'card' }] }] }),
  CoordinateAttack: v => ({ fx: [{ do: 'lock' }, { do: 'fight', to: 'foe' }, { do: 'cannot', of: v.bar === 'Maneuvers' ? 'maneuver' : { kind: 'card', words: ['strike'] }, to: 'foe', for: 'combat', if: [{ round: 1 }] }].concat(v.maneuver ? [{ do: 'maneuver', n: 1, opt: true, for: 'combat', if: [{ round: 1 }] }] : []) }),   // the minion opposing the other of yours
  SlaveTakesCombat: () => ({ fx: [{ do: 'unlock', to: 'actor' }, { do: 'fight', to: 'blocker' }] }),   // the rulebook's for every slave: no card prints it
  ContinueUnblocked: (v, c) => ({ fx: (is(c, "Crypt's Sons") ? [{ do: 'lock', to: 'blocker' }] : []).concat({ do: 'goesOn' }) }),
  ContinueAfterResolution: () => F('goesOn'),
  ContinueFreeAfterCombat: v => F('goesOn', { when: 'after', if: [{ blocked: true }].concat(v.length ? [{ act: ACTS.filter(a => !v.map(words).includes(a)) }] : []) }),
  BlockFails: () => ({ fx: [{ do: 'goesOn' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  RedirectBleed: (v, c) => { const left = (c.L.aim || {}).left; if (left){ delete c.L.aim; return F('retarget', { to: { kind: 'seat', left } }); } return Object.assign(c.L.aim ? {} : { aim: { kind: 'seat', side: 'others', notside: 'actor' } }, F('retarget', { to: 'aim' })); },   // the new target is chosen as the card is played; nobody chooses "your predator's predator"
  AttemptBlock: (v, c) => F('attempt', asks(c, 'CanAttemptBlockAnyone') ? { anyone: true } : {}),
  TargetAttemptsBlock: v => ({ fx: [{ do: 'unlock', to: 'aim' }, { do: 'attempt', to: 'aim' }].concat(v ? [{ do: 'intercept', n: v, to: 'aim' }] : []) }),
  AttemptFails: () => ({ fx: [{ do: 'cancel', of: 'attempt' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  AttemptFailsIf: (v, c) => several([fxOf('AttemptFails', c)], { if: defs().conds(v, c, 'blocker') }),
  ActingNoModifiersRequiring: v => F('cannot', { of: { kind: 'card', words: ['action modifier'], disc: discs(v) }, to: 'actor', for: 'action' }),
  CannotBlockThisAction: v => F('cannot', { of: 'block', to: { any: [{ kind: 'ally', ...(v.allies === 'NonMortal' ? { none: [{ breeds: ['mortal'] }] } : {}) }, { kind: 'vampire', ...(v.vampires.CapacityBelow ? { max: v.vampires.CapacityBelow - 1 } : { younger: true }) }] }, for: 'action' }),
  BarCanceledForActorThisTurn: (v, c) => F('cannot', { of: is(c, 'Determine') ? { kind: 'card', left: 'the one that was canceled' } : 'again', to: 'actor', for: 'turn' }),
  NoDisciplineCardsThisAction: () => F('cannot', { of: { kind: 'card', left: 'that requires a Discipline' }, for: 'action' }),
  TargetCannotBlock: () => F('cannot', { of: 'block', to: 'aim', for: 'action' }),
  VampiresCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'vampire' }, for: 'action' }),
  AlliesCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'ally' }, for: 'action' }),
  TargetNoReactions: () => F('cannot', { of: 'react', to: 'aim', for: 'action' }),
  VampireBlockToll: v => F('cost', { n: v, of: 'attempt', pay: { blood: v }, to: { kind: 'vampire' }, for: 'action' }),
  VeilThins: v => F('cost', { n: 1, of: 'attempt', pay: { blood: 1 }, to: { kind: 'minion', noDisc: v }, for: 'action' }),   // "(allies cannot burn blood)": a price in blood alone says it
  CancelPlayed: (v, c) => F('cancel', { of: cancelled(c) }, v && v.refund && !is(c, 'Emergency Preparations', 'Esprit de Corps') && !(is(c, 'Rewind Time') && !asks(c, 'PlayedCardIsMaster')) && !(is(c, 'Evil Eye') && !asks(c, 'PlayedStrikeByOpponent')) ? { free: true } : {}),   // "and its cost is not paid"; unless a card says so the cost is paid all the same [advanced:1.8.3]: these four do not
  ActionFails: (v, c) => is(c, 'Spying Mission') ? { fx: { do: 'bleed', set: 0 }, more: true } : { fx: STOP('failed') },   // Spying Mission stops the bleed and not the action (more: "is unsuccessful"); of the Archon's victim nothing is printed but that the action is not successful
  CancelAction: (v, c) => ({ fx: STOP(is(c, 'Kiss of Ra, The') ? 'ended' : 'cancelled') }),
  Unblockable: () => F('cannot', { of: 'block', to: { kind: 'minion' }, for: 'action' }),
  RescueAction: { act: 'rescue' },
  ActingBurnsOrFails: v => ({ fx: { ...STOP('failed'), if: [{ text: 'unless the acting minion burns ' + v.n + ' blood' + (v.or_life ? ' or life' : '') }] } }),
  CoinFlipActionFails: (v, c) => { const q = { if: [{ text: 'a flipped coin shows tails' }] }; return { fx: [{ ...STOP('failed'), ...q }].concat(v.toll_pool ? [{ do: 'pool', n: -v.toll_pool, to: SEAT.actor, ...q }, { do: 'lock', to: 'actor', ...q }] : []) }; },
  EndBlockedAction: (v, c) => ({ fx: [Object.assign({ do: 'unlock' }, actor(c)), STOP('ended')].concat(is(c, 'Obedience') ? [{ do: 'cannot', of: 'lock', when: 'blocked' }] : [],   // "(Do not lock this vampire if they are blocking.)"
   is(c, 'Change of Target', 'Obedience') ? [Object.assign({ do: 'cannot', of: 'again', for: 'turn' }, actor(c))] : []) }),
  EndBlockedActionLocked: (v, c) => ({ fx: [{ ...STOP('ended'), ...(is(c, 'Bind the Night-Walker') ? { free: true } : {}) }].concat(c.actor === 'ReactingMinion' && (is(c, 'Obedience', 'Gift of Sleep') || is(c, 'Promise of 1528') && asks(c, 'MayBeLocked')) ? [{ do: 'cannot', of: 'lock', when: 'blocked' }] : [],is(c, 'Obedience') ? [{ do: 'cannot', of: 'again', to: 'actor', for: 'turn' }] : is(c, 'Mental Maze') ? [{ do: 'cost', n: -1, of: 'card', pay: { blood: 1 }, if: [{ is: { who: 'self', a: { clans: ['Ministry'] } } }] }] : []) }),
  ActionLayer: (v, c) => { const w = Object.keys(v)[0], x = v[w], I = (to, n) => F('intercept', { n, to });
    if (w === 'ReactionBloodCost') return F('cost', { n: x, of: { kind: 'card', words: ['reaction'] }, pay: { blood: x, life: x }, to: { kind: 'minion' }, for: 'action' });
    if (w === 'InterceptMod') return I({ kind: x.younger_than === 0 ? 'ally' : 'minion' }, x.n); if (w === 'InterceptModVampiresBelow') return I({ kind: 'vampire', max: x.capacity - 1 }, x.n); if (w === 'InterceptModWithout') return I({ kind: 'minion', none: x.without.map(d => d === 'FLIGHT' ? { words: ['flight'] } : { disc: d }) }, x.n);
    if (w === 'ActingPlaysAsVampire') return F('play', { of: { kind: 'card', disc: discs(x.disciplines) }, as: { kind: 'vampire' }, to: 'actor', for: 'action' }); if (w === 'CorruptedInterceptMod') return I({ kind: 'minion', left: 'with any corruption counters' }, x); if (w === 'MonsterInterceptMod') return I({ kind: 'minion', left: 'monsters' }, x); return { more: true }; },

  // ---- the combat ----
  EndCombat: () => F('ends'),
  CancelBlockCombat: () => F('cancel', { of: 'combat' }),                             // the action stays blocked
  MayCancelCombatIfBlocked: v => { const q = { opt: true, when: 'blocked', if: [{ blocked: true }].concat(v.untitled_blocker ? [{ is: { who: 'blocker', a: { titled: false } } }] : []) }; return { fx: [{ do: 'cancel', of: 'combat', ...q, ...(v.blood ? { pay: { blood: v.blood } } : {}) }].concat(v.unlock ? [{ do: 'unlock', ...q, if: q.if.concat({ text: 'combat is canceled this way' }) }] : []) }; },
  NewRound: () => F('goesOn', { of: 'combat' }),
  CombatEndsAfterStrike: v => F('ends', v.unless_dodged ? { if: [{ text: 'unless this strike is dodged' }] } : {}),
  Maneuver: (v, c) => { ranged(c); return F('maneuver', { n: 1 }, mate(c)); },
  OptionalManeuver: (v, c) => { ranged(c); return F('maneuver', { n: 1 }, c.on === 'play' ? { opt: true } : {}, c.on === 'play' && c.L.when === 'beforeRange' ? { when: 'range', for: 'round' } : {}, mate(c)); },
  OptionalCloseManeuver: (v, c) => F('maneuver', { n: 1, range: 'close', opt: true }, c.L.when === 'beforeRange' ? { when: 'range', for: 'round' } : {}, mate(c)),
  Press: (v, c) => either(F('press', { n: 1 }, mate(c)), c),
  OptionalPress: (v, c) => F('press', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  PressThisRound: (v, c) => F('press', { n: 1, opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),   // Form of the Wolf prints "this combat"; the ruling says this round [TOM 19960521] [ANK 20180110]
  ContinuePressThisRound: (v, c) => F('press', { n: 1, press: 'continue', opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),
  EndPressThisRound: (v, c) => F('press', { n: 1, press: 'end', opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),
  RoundPressByDamage: v => F('press', { n: 1, opt: true, for: 'round' }, v === 'OpposingIfHit' ? { to: 'foe', if: [{ text: "the opposing minion's strike successfully inflicts any damage on this minion this round" }] } : { to: { kind: 'minion', fight: true, left: 'the one who inflicts more damage than the other this round' } }),
  NextRoundManeuver: () => F('maneuver', { n: 1, opt: true, when: 'range', for: 'round', if: [{ text: 'another round of combat occurs' }] }),
  OpposingNoDodgeThisRound: () => F('cannot', { of: 'dodge', to: 'foe', for: 'round' }),
  NoAdditionalStrikesThisRound: v => F('cannot', { of: 'strikes', for: 'round' }, v.opposing ? { to: 'foe' } : {}),   // additional strikes
  FrenzyImmuneThisCombat: () => F('cannot', { of: 'target', from: { kind: 'card', words: ['frenzy'] }, for: 'combat' }),
  FrenzyShield: () => ({ fx: [{ do: 'cannot', of: 'target', from: { kind: 'card', words: ['frenzy'] }, for: 'combat' }, { do: 'cancel', of: 'the effects of frenzy cards already used on this vampire this combat' }] }),
  OpposingRestraint: v => ({ fx: [{ do: 'cannot', of: 'maneuver', range: 'close', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'continue', to: 'foe', for: 'combat' }].concat(v.equipment ? [{ do: 'cannot', of: { kind: 'equipment' }, to: 'foe', for: 'combat' }] : []) }),
  AdditionalStrikes: v => F('strikes', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}),
  AdditionalStrikeWithSource: (v, c) => F('strikes', { n: 1, limited: true, opt: true, of: 'this weapon', when: 'more', for: 'round' }, is(c, 'Foldable Machine Gun') ? { lim: { n: 1, per: 'round' } } : {}),
  AdditionalStrikesEachRound: (v, c) => F('strikes', { n: v, limited: true, when: 'more', for: 'combat', lim: { n: 1, per: 'round' } }, mate(c)),
  AggravatedHands: () => F('strike', { kind: 'hand', aggr: true, for: 'round' }),
  AggravatedHandsThisAction: (v, c) => F('strike', { kind: 'hand', aggr: true, for: 'action' }, actor(c)),
  AggravatedHandsThisCombat: () => F('strike', { kind: 'hand', aggr: true, for: 'combat' }),
  WeaponStrikePlus: (v, c) => { const ranged = JSON.stringify((raw(c).target || {}).filter || '').includes('RangedWeapon'); delete c.L.aim; return F('strike', { kind: 'weapon', of: ranged ? 'a ranged weapon' : 'a melee weapon' }, v ? { plus: v } : {}); },         // the weapon's own strike, at so much more
  LoadGun: v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], q = { to: 'foe', when: 'strike', for: 'combat' }, g = { text: 'this minion strikes with this gun' };
    if (w === 'CaselessRounds') return { aim: GUN, ...F('strikes', { n: 1, limited: true, opt: true, of: 'this gun', when: 'more', for: 'combat', lim: { n: 1, per: 'round' }, if: [g] }) }; if (w === 'AggravatedDamage') return { aim: GUN, fx: [{ do: 'damage', n: x.n, aggr: true, ...q, if: [g] }, { do: 'burn', to: 'aim', when: 'strike', if: [{ text: 'after strike resolution' }] }] };
    if (w === 'DamageByRange') return { aim: GUN, fx: x.close === x.long ? [{ do: 'damage', n: x.close, ...q, if: [g] }] : [{ do: 'damage', n: x.close, ...q, if: [g, { range: 'close' }] }, { do: 'damage', n: x.long, ...q, if: [g, { range: 'long' }] }] }; return { more: true }; },
  HandStrikeDamageThisCombat: v => F('damage', { n: v, of: 'hand strikes', from: 'self', to: 'foe', for: 'combat' }),
  AdditionalStrikeOnly: (v, c) => { const p = inner('Strike', v.kind, c); return p && p.fx ? F('strikes', [].concat(p.fx)[0], { do: 'strikes', n: 1 }, v.limited ? { limited: true } : {}, is(c, 'Voracious Vermin') ? { ranged: true } : {}) : { more: true }; },   // "with 1 additional strike: dodge"
  StrikeOnceEachRound: (v, c) => several([inner('Strike', v, c)], { opt: true, when: 'strike', for: 'combat', lim: { n: 1, per: 'round' } }),   // "once each round, this vampire can strike: …"
  StrikesNoEffect: v => v.coin ? { more: true } : { ...F('cannot', { of: "be affected by strikes and by retainers' damage", for: 'round' }), more: true },   // more: a coin flipped for each strike
  CommittedStrike: (v, c) => { const p = inner('Strike', v, c); return p ? { fx: [].concat(p.fx || [], { do: 'maneuver', n: 1, opt: true, ...(asks(c, 'ManeuverToClose') ? { range: 'close' } : {}) }), ...(p.more ? { more: true } : {}) } : { more: true }; },
  CommitStrike: (v, c) => is(c, 'Sniper Rifle') ? { ...F('must', { of: 'strike', for: 'round' }), more: true } : { none: true },   // the rifle: "their initial strike that round must be with this weapon"; that the maneuver of a weapon binds one to its strike is the rulebook's
  UndodgeableStrike: onStrike({ sure: true }),
  AggravatedStrike: onStrike({ aggr: true }),
  FirstStrike: onStrike({ first: true }),
  FirstStrikeThisRound: () => F('strike', { first: true, for: 'round' }),            // no `kind`: every strike
  UndodgeableThisRound: () => F('strike', { sure: true, for: 'round' }),
  ActorNoStrikeThisRound: () => F('cannot', { of: 'strike', for: 'round' }),
  NotAgainstFlight: { if: [{ is: { who: 'foe', a: { none: [{ words: ['flight'] }] } } }] },
  StrikePlusVsAlly: v => F('damage', { n: v, of: 'this strike', to: 'foe', if: [{ is: { who: 'foe', a: { kind: 'ally' } } }] }),
  StrikingWeaponThisRound: v => ({ fx: [].concat(v.n || v.aggravated ? [{ do: 'damage', ...(v.n ? { n: v.n } : {}), ...(v.aggravated ? { aggr: true } : {}), of: "this weapon's strikes", from: 'self', to: 'foe', for: 'round' }] : [], v.hardened ? [{ do: 'cannot', of: 'prevent', aggr: false, if: [{ text: "damage from this weapon's strikes" }], except: { any: [{ kind: 'equipment' }, { left: 'other strikes' }] }, to: 'each', for: 'round' }] : [], v.burn ? [{ do: 'burn', to: { kind: 'equipment', words: ['weapon'], left: 'this weapon' }, when: 'roundEnd' }] : []) }),
  OutOfPlayUntilActionEnd: () => Object.assign(F('cannot', { of: 'again', for: 'action' }), { more: true }),   // it is out of play for so long
  UnpreventableStrikeDamage: onStrike({ unpreventable: true }),
  BurnOpposingAllyOnHit: onStrike({ kind: 'burn', of: 'foe' }),
  AggravatedAgainstClan: (v, c) => { const one = e => e.do === 'damage' && e.aggr && e.of === 'this strike' && e.if && e.if.length === 1 && e.if[0].is && e.if[0].is.a.clans, had = (c.L.fx || []).find(one); if (had){ c.L.fx = c.L.fx.map(e => e === had ? Object.assign({}, e, { if: [{ is: { who: 'foe', a: { clans: one(e).concat(v) } } }] }) : e); return { none: true }; } return F('damage', { aggr: true, of: 'this strike', to: 'foe', if: [{ is: { who: 'foe', a: { clans: [v] } } }] }); },   // "on Brujah or Brujah antitribu" is one
  RetainerDamageWithStrike: v => F('damage', { n: v.n, ...(v.aggravated ? { aggr: true } : {}), ...(v.own ? { env: true } : {}), to: { kind: 'retainer', n: 'all', left: v.own ? 'on either combatant' : 'on the opposing minion' } }),   // `own`: Body of Sun, where it comes of the card and not of the strike
  AimOnHit: (v, c) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], hit = [{ landed: true }]; return w === 'NoAdditionalNorPress' ? { fx: [{ do: 'cannot', of: 'strikes', to: 'foe', for: 'round', if: hit }, { do: 'cannot', of: 'press', to: 'foe', for: 'round', if: hit }] } : w === 'StrengthThisAction' ? F('strength', { n: v[w], to: 'foe', for: 'action', if: hit }) : w === 'MayBurnWeapon' ? F('burn', { to: { kind: 'equipment', words: ['weapon'], on: { foe: true } }, opt: true, if: hit }) : w === 'VampireSkipsNextUnlock' ? { fx: NEXT({ to: 'foe', if: [...hit, { is: { who: 'foe', a: { kind: 'vampire' } } }] }) } : w === 'MaySetNextRange' ? F('range', { opt: true, for: 'round', if: [...hit, { text: 'another round of combat occurs' }] }) : is(c, 'Target Leg') ? { fx: ['maneuver', 'press'].map(of => ({ do: 'cannot', of, except: { any: [{ disc: ['obf', 'tha'] }, { words: ['flight'] }] }, to: 'foe', for: 'action', if: hit })) } : { more: true }; },
  FortitudeProofStrike: () => F('cannot', { of: 'prevent', via: { kind: 'card', disc: 'for' }, to: 'foe', for: 'strike' }),
  NullifyOpposingWeapons: () => F('damage', { set: 0, of: 'weapons', from: 'foe', for: 'round', if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] }),   // "the opposing vampire's strikes with weapons": an ally's do their damage
  Prevent: (v, c) => F('prevent', { n: v === 255 ? 'all' : v }, mate(c)),
  PreventOnTarget: v => F('prevent', { n: v === 255 ? 'all' : v, to: 'aim' }),
  PreventOnTargetXPlus: v => ({ fx: [{ do: 'prevent', n: 'X', to: 'aim' }].concat(v ? [{ do: 'prevent', n: v, to: 'aim' }] : []) }),
  AggravatedAsNormal: v => { const e = { do: 'damage', of: 'aggravated', aggr: false, to: 'self' }; return v && v.lock ? { or: [{ fx: [{ ...e, for: 'round' }] }, { fx: [{ do: 'lock', n: 1, to: { kind: 'card', named: 'Aye', on: 'self' } }, { ...e, for: 'action' }] }] } : { fx: { ...e, for: 'round' } }; },   // Jua Vema: "for the remainder of the action if you lock an Aye on him or her"
  AggravatedAsNormalThisCombat: () => F('damage', { of: 'aggravated', aggr: false, to: 'self', for: 'combat' }),
  AggravatedToNormal: v => F('damage', { n: v, of: 'aggravated', aggr: false, to: 'self' }),   // so many points of it
  StrikeAggravatedAsNormal: () => F('damage', { of: 'aggravated', aggr: false, from: 'foe', to: 'self', for: 'strike' }),
  PreventNonAggravated: (v, c) => F('prevent', { n: v, aggr: false }, mate(c)),
  PreventStrike: (v, c) => F('prevent', { n: is(c, 'Opikun') ? { upTo: v.n } : v.n, of: 'strike' }, v.aggravated ? {} : { aggr: false }, mate(c)),
  PreventStrikeAggravated: () => F('prevent', { n: 'all', of: 'strike', aggr: true }),
  PreventStrikeDamage: (v, c) => F('prevent', { n: 'all', of: 'strike' }, mate(c)),
  PreventOpposingStrikesThisRound: (v, c) => F('prevent', { n: 'all', for: 'round' }, is(c, 'Aiyana, The Wolfcatcher') ? {} : { of: 'strike' }, mate(c)),
  PreventThisRound: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'round' }),
  PreventEachRound: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'combat', lim: { n: 1, per: 'round' } }),
  EnvironmentalDamage: v => F('damage', { n: v.n, env: true, to: 'foe', when: 'strike', for: 'combat' }, v.close ? { if: [{ range: 'close' }] } : { ranged: true }),
  DamageAfterResolution: (v, c) => F('damage', { n: v.n, env: true, unpreventable: true, when: 'after' }, v.aggravated ? { aggr: true } : {}, actor(c)),
  DamageAfterCombatIfClose: (v, c) => F('damage', { n: v, unpreventable: true, to: 'foe', when: 'after' }, (c.L.if || []).some(x => x.range === 'close') ? {} : { if: [{ range: 'close' }] }),
  DamageTarget: v => F('damage', { n: v, to: 'aim' }),
  DamageActing: (v, c) => F('damage', { n: v, to: 'actor' }, is(c, 'Final Loosening') ? { env: true } : {}),
  DamageActingNow: (v, c) => F('damage', { n: v, to: 'actor' }, is(c, 'Crocodile Temple, The') ? { env: true } : {}),
  EnvironmentalDamageThisRound: (v, c) => F('damage', { n: v, env: true, to: 'foe', when: 'strike', for: 'round' }, is(c, 'Thoughts Betrayed') ? {} : { ranged: true }),   // Thoughts Betrayed: "takes 1 additional damage"
  DamageHost: (v, c) => F('damage', { n: v, env: true, to: c.host }, is(c, 'Charnas the Imp') ? {} : { unpreventable: true }),
  ControllerChoosesMinionDamaged: (v, c) => { const each = is(c, 'Deploy the Hand'); if (each){ c.L.whose = 'any'; c.L.if = [{ text: 'that Methuselah has a target counter' }]; } return F('damage', { env: true, n: v, unpreventable: true, to: { kind: 'minion', side: each ? 'whose' : 'mine', ready: true } }, each ? { by: 'whose' } : {}); },   // one of them, chosen by who controls them
  HostDamagesOwnReadyVampire: (v, c) => F('damage', { n: v, ...(is(c, 'Wendell Delburton') ? { unpreventable: true } : {}), to: { kind: 'vampire', side: 'mine', ready: true } }),
  OtherReadyMinionDamaged: (v, c) => F('damage', { n: v, env: true, to: { kind: 'minion', side: c.host === 'bearer' ? 'bearer' : 'mine', ready: true, other: true } }, is(c, 'Mind of a Killer') ? { unpreventable: true } : {}),
  PressDamageIfClose: v => F('damage', { n: v.n, env: true, unpreventable: true, to: 'foe', when: 'press', for: v.each_round ? 'combat' : 'round', if: [v.each_round ? { text: 'this strike was made at close range' } : { range: 'close' }].concat(v.vampire_only ? [{ is: { who: 'foe', a: { kind: 'vampire' } } }] : []) }),
  ActingVampireTakesDamage: (v, c) => F('damage', { n: v, env: true, unpreventable: true, if: [{ is: { who: isActor(c) ? 'self' : 'actor', a: { kind: 'vampire' } } }] }, actor(c)),
  UnpreventableDamageTarget: (v, c) => F('damage', { n: v, unpreventable: true, to: 'aim' }, is(c, 'New Inquisition, The', 'Retribution') ? { env: true } : {}),   // these two: "the chosen minion takes" it; elsewhere the minion inflicts it
  StrikeSelfDamage: v => F('damage', { n: v.n, env: true }, v.aggravated ? { aggr: true } : {}, v.close_only ? { if: [{ range: 'close' }] } : {}),
  BearerDamageOncePerCombat: v => F('damage', { n: v, env: true, lim: { n: 1, per: 'combat' } }),
  OpponentToTorporOrBurned: (v, c) => { const T = { do: 'torpor', to: 'foe' }, B = { do: 'burn', to: 'foe' }; return { fx: asks(c, 'OpponentVampire') ? [T] : asks(c, 'OpponentAlly') ? [B] : [{ ...T, if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] }, { ...B, if: [{ is: { who: 'foe', a: { kind: 'ally' } } }] }] }; },
  BurnOpponentInsteadOfTorpor: (v, c) => F('burn', { to: 'foe' }, c.L.when === 'leave' ? {} : { if: [{ text: 'they would go to torpor during the resolution of this strike' }] }),
  ImmuneNonAggravated: { holds: { fx: [{ do: 'damage', set: 0, aggr: false, to: 'card' }] } },
  DawnOperation: v => ({ fx: [{ do: 'damage', aggr: true, to: { kind: 'vampire', fight: true }, for: 'combat', if: [{ blocked: true }] }].concat(v.cancel ? [{ do: 'cancel', of: 'attempt', by: 'blocker', opt: true, if: [{ is: { who: 'blocker', a: { kind: 'vampire' } } }] }] : []) }),   // "all damage inflicted on vampires during the resulting combat is aggravated. If a vampire is currently attempting to block, they can cancel their block attempt"
  ActorTakesAggravated: v => F('damage', { n: v.damage, aggr: true, env: true, unpreventable: true }, v.avoid_for ? { if: [{ text: 'unless they burn ' + v.avoid_for + ' blood' }] } : {}),
  AimExtraDamage: v => ({ fx: [{ do: 'damage', n: v.n, to: 'foe', if: [{ landed: true }] }].concat(v.no_press ? [{ do: 'cannot', of: 'press', to: 'foe', for: 'round', if: [{ landed: true }] }] : []) }),   // of the strike's own kind
  OpposingCombatCardsCost: (v, c) => { const q = { do: 'cost', n: v, of: { kind: 'card', words: ['combat'] }, pay: { blood: v }, to: 'foe' }; return is(c, 'Morbidity') ? { holds: { fx: [q] } } : { fx: { ...q, for: 'combat', if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] } }; },   // Morbidity lies in play as long as it does so, and is played against vampires alone

  // ---- the referendum ----
  ActingAbstains: () => F('abstain', { to: 'actor' }),
  BarSectVotesInReferendum: v => F('cannot', { of: 'vote', to: { kind: 'vampire', sects: [v] }, when: 'polling', for: 'action' }),
  BloodHuntVotesForDiablerist: v => F('votes', { n: v, if: [{ text: 'in the resulting blood hunt referendum' }] }),
  Abstain: v => ({ fx: [{ do: 'abstain', to: 'aim' }].concat(v.lock ? [{ do: 'lock', to: 'aim' }] : [], v.burn ? [{ do: 'blood', n: -v.burn, to: 'aim' }] : []) }),
  CancelReferendum: (v, c) => ({ fx: [{ do: 'cancel', of: 'referendum' }].concat(v.unlock_acting ? [{ do: 'unlock', to: 'actor' }] : [], is(c, 'T.J.') ? [] : [{ do: 'put', of: 'the political action card that called it', to: 'hand' }], v.forbid_repeat ? [{ do: 'cannot', of: 'again', to: { kind: 'minion', side: 'actor' }, for: 'turn' }] : []) }),   // T.J. does not print that the card comes back
  FailReferendum: (v, c) => is(c, 'Promise of 1528') ? F('cancel', { of: 'action', how: 'ended' }) : Object.assign(is(c, 'Vox Domini') ? { if: [{ text: 'not on a referendum that is automatically passing' }] } : {}, F('cancel', { of: 'referendum', how: 'failed' })),
  MethuselahVotesX: v => F('votes', { n: v.per === 1 ? 'X' : { per: 'X', n: v.per }, to: 'me' }),

  // ---- marks of their engine, and labels ----
  Frenzy: { none: true },                                                           // the card's `words`, not the line's; the definitions put it on the level that has it
  Trophy: { none: true },                                                           // the label
  LastingOnActor: { none: true },                                                   // what a card does for the rest of the combat while it lies in the ash heap itself
  ChooseActor: { none: true },                                                      // "the acting vampire can enter combat with the attached vampire": whom the card remembers
  ClearChosen: { none: true },                                                      // "once this turn, the chosen vampire may …"
  GrantForReferendum: { none: true },                                               // what the others may do during it stands on lines of its own
  ChooseTermsMinion: { none: true },
  CardChoosesTarget: { none: true },
  ChooseUncontrolledTarget: { none: true },
  CommitStrikeOf: { none: true },                                                   // the maneuver belongs to that strike of the weapon
  SameActionAs: { none: true },                                                     // two abilities of theirs that are one printed action

  // ---- what our words do not say (report-fx.md, "Wanted") ----
  RepresentsTitle: v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], T = o => ({ fx: [Object.assign({ do: 'is', to: 'bearer' }, o)] });   // the city, the clan, or the title's own name
    return { holds: w === 'Laibon' ? T({ a: { titles: ['kholo'] }, name: x.name.replace(/ Kholo$/, '') }) : x && x.votes ? [T(w === 'Camarilla' ? { a: { titles: [x.name.toLowerCase()] } } : { a: { titled: true }, name: x.name }), { fx: [{ do: 'votes', n: x.votes, to: 'bearer' }] }] : T(Object.assign({ a: { titles: [words(w)] } }, x ? { name: x } : {})) }; },
  ChangeTargetVotes: () => F('control', { of: 'votes', from: 'aim', to: 'me' }),
  CloseEachRoundIfBlocked: () => F('range', { range: 'close', for: 'combat', if: [{ blocked: true }] }),
  CastTargetVotes: (v, c) => F('control', { of: 'votes', from: it(c), to: 'me', force: true }),
  StealTargetTitle: (v, c) => ({ fx: [{ do: 'is', a: { titled: false }, to: it(c) }, { do: 'is', a: { titles: ['prince'], left: 'the title that was stolen' } }] }),
  RockPaperScissors: { more: true },
  BecomesWeapon: (v, c) => ({ holds: turns({ kind: 'equipment', words: is(c, 'Zip Gun') ? ['weapon', 'gun'] : is(c, 'Molotov Cocktail') ? ['weapon'] : ['melee', 'weapon'] }) }),
  ActsWhenRecruited: { holds: turns({ fresh: false }) },                            // "can perform actions the turn it is recruited"
  CancelableByDiscardingCombat: v => F('cancel', { of: 'card', by: 'foe', opt: true, pay: { discard: v, discardOf: { kind: 'card', words: ['combat'] } }, when: 'asPlayed' }),
  NextRoundClose: () => F('range', { range: 'close', for: 'round', if: [{ text: 'another round of combat occurs' }] }),
  MandatoryAction: (v, c) => { const q = (c.L.if || []).concat(is(c, 'Cry Wolf') ? [] : { text: 'unless ' + (c.host === 'card' ? 'she must' : 'they must') + ' hunt' }); return { holds: { ...(q.length ? { if: q } : {}), fx: [{ do: 'must', of: beside(c, 'EnterCombatWithTarget') ? 'rush' : c.L.act, to: c.host }] } }; },   // the action is a use like any other; that it has to be taken holds beside it
  GrantDiscardAction: v => Object.assign(F('dpa', { n: 1, to: 'me' }), v.unlock_anarch ? { use: { who: { is: 'you' }, when: 'discard', aim: { kind: 'vampire', ready: true, sects: ['Anarch'] }, if: [{ text: 'you use that discard phase action to discard a card requiring an Anarch or making a vampire Anarch' }], fx: [{ do: 'unlock', to: 'aim' }] } } : {}),
  GainMasterPhaseAction: () => F('mpa', { n: 1, to: 'me' }),
  CanceledGetsMasterAction: () => F('mpa', { n: 1, to: 'caster' }),
  GainTransfers: v => F('transfers', { n: v, to: 'me' }),
  SetRange: (v, c) => { const m = raw(c), of = x => JSON.stringify([x.effects, x.requires]), o = v === 'Close' ? 'Long' : 'Close'; return Object.assign(is(c, 'Michael Harris, the Incinerator') ? { lim: { n: 1, per: 'round' } } : {}, F('range', (c.def.modes || []).concat(c.def.abilities || []).some(x => x !== m && of(x) === of(m).replace('{"SetRange":"' + v + '"}', '{"SetRange":"' + o + '"}')) ? {} : { range: v.toLowerCase() })); },   // two of theirs that differ in the range alone: the player chooses. Michael Harris prints "once each round"
  BleedPoolCap: v => F('bleed', { max: v }),                                          // "if more than 1 pool is bled with this action, ignore the excess"
  TargetBecomesSect: becomes(v => ({ sects: [v] }), 'aim'),
  TargetBecomesRedList: becomes({ words: ['Red List'] }, 'aim'),
  ActorBecomesSect: becomes(v => ({ sects: [v] })),
  TargetLosesTitle: becomes({ titled: false }, 'aim'),
  PlayableFromStore: v => ({ holds: { fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', to: v ? { kind: 'vampire', side: 'mine', clans: [v] } : 'me' }] } }),

  // ---- wrappers: what stands inside is read by its own table (words-holds.js). A word missing there is counted there, and the wrapper only says that it is not whole ----
  Layer: (v, c) => inner('Layer', v, c) || { more: true },
  Strike: (v, c) => inner('Strike', v, c) || { more: true },
  If: (v, c) => several(each(v.then, c), { if: defs().conds(v.requires, c, v.on === 'Acting' ? 'actor' : 'self').map(x => v.on === 'Acting' && /^it /.test(x.text || '') ? { text: x.text.replace(/^it/, 'the acting minion') } : x) }),
  IfBleedSuccessful: (v, c) => several(each(v, c), { when: 'resolve', if: [{ success: 'bleed' }] }),   // the vampire who is to get the blood is chosen as the action is announced [ANK 20240706]: the line's `aim`
  IfBlocks: (v, c) => optional(lengthen(several([inner('BlockRider', v, c)], { if: [/ActingMinion|OtherOwnMinion|ActingCandidate/.test(c.actor) ? { blocked: true } : { blockedBy: 'self' }] }))),      // 'If this action is blocked, …' of a modifier; 'If this vampire blocks, …' of a reaction
  BlockedCombatRider: (v, c) => { const p = optional(several([inner('BlockRider', v, c)], { for: 'combat' })); if (p.fx) p.fx = p.fx.map(e => e.to ? e : e.do === 'range' ? { do: 'range', range: e.range } : Object.assign({}, e, { to: c.host })); if (p.fx && p.fx.some(e => e.do === 'range')) p.when = 'beforeRange'; return p; },   // a rider on the minion's own blocks: nobody uses it, so it names him
  InResultingCombat: (v, c) => { const p = optional(several([inner('BlockRider', v, c)], { for: 'combat' })); if (p.fx) p.fx = p.fx.map(({ for: f, ...e }) => e.when === 'combatEnd' ? e : { for: f, ...e }); return p; },                                                                                             // the combat this action begins
  ActorLasting: (v, c) => { const p = lasting([inner('Lasting', v[0], c)], { for: LAST(v[1]) }); return c.actor === 'ForOwnCombatant' && c.L.aim ? onto('aim', p) : p; },
  TargetLasting: (v, c) => { const p = onto('aim', lasting([inner('Lasting', v[0], c)], { for: LAST(v[1]) })); if (p.fx) p.fx = p.fx.map(e => e.pay && e.opt && !e.by ? { ...e, by: 'aim' } : e); return p; },   // what the chosen one may do he pays himself
  CallReferendum: (v, c) => { const T = [].concat(v.terms || []).map(x => inner('Term', x, c)), E = v.effect == null ? {} : inner('RefEffect', v.effect, c), out = several([E], { when: 'counted', if: [{ passed: true }] }), terms = Object.assign({}, ...T.filter(Boolean).map(x => x.terms || {})), at = POLL(v, c); if (Object.keys(terms).length) out.terms = terms;
    if (E && E.goes) out.goes = E.goes; if (T.some(x => !x || x.more)) out.more = true; if (at.length) out.fx = at.concat(out.fx || []); return out; },
};
/* the words that one card alone has: words-fx-one.js, the same rows, written with the same helpers */
const noR = c => { for (const e of c.L.fx || []) if (e.do === 'strike') delete e.ranged; };   // theirs calls a strike `ranged` that is usable at any range; the card prints no "R"
/* a card put in play for the length of a combat, that keeps it going (Trap, Conquer the Beast): what it does later, each at its moment */
const later = add => [{ when: 'asPlayed', if: [{ played: 'card' }, { inCombat: true }], fx: [{ do: 'counter', set: 3, to: 'card' }] }, { when: 'press', fx: [{ do: 'counter', n: -1, to: 'card' }, { do: 'press', n: 1, press: 'continue', to: 'card', ...add }] }, { when: 'combatEnd', fx: [{ do: 'burn', to: 'card' }] }];
const TOOLS = { F, noR, later, heldLock, STUN, LOOK, SEEN, seen, STOP, PAID, kindOf, fromAsh, unit, is, words, pick, picked, NEXT, discs, inner, raw, host, actor, from, mate, phase, SEAT, voters, several, lasting, LAST, onto, each, onStrike, cards, turns, places };
module.exports = { Effect: Object.assign({}, require('./words-fx-one.js')(TOOLS), Effect) };
