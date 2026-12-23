'use strict';
/* cards/words-fx.js -- zero-vtes's effects in part A's forty words (planning/SPEC-A-cards.md 2.5 and 2.6). One word a row, read by cards/defs.js (its
   header says what a patch may hold: `fx`, or `price` for what the player pays for the line, or `holds` / `then` / `use` for a line of its own that the word brings).
   `to` is left out when the one who plays or uses the line gets it. In a rider (`c.on === 'then'`) nobody uses the line: there `to` is always written, `c.host` is the
   minion the card is (`card`) or lies on (`bearer`), and what a player would pay elsewhere happens by itself. An effect our words say only in part carries `more: true`
   beside what they say; one they do not say at all is `{ more: true }`. How the words are used where part A leaves room:
     blood     "1 blood": an ally neither has it nor gains it. With `life: true` it is "1 blood or life", whichever the minion has. `life` where only an ally, a retainer or an imbued can be meant.
               In a price or a toll both are written (`pay: { blood: 1, life: 1 }`): "1 blood" alone is what an ally cannot pay
     move, put, control   `of` what (`card` = this card, `aim`, or filters), `from` where or whom, `to` where or who has it afterwards. `to: 'library'` alone: shuffled into it
               a card drawn from the crypt is `draw` with `from: 'crypt'`; the library's top cards moved elsewhere are `put` with `n`, `of: 'card'`, `from: 'library'`
     show      `of` what is looked at (hand, library, crypt), `from` whose, `n` how many cards; `to` who sees it, left out when it is the player
     strike    with `for`: every strike of that kind for so long ("damage from this vampire's hand strikes is aggravated this round")
     damage    what is inflicted anyway: `n` more or less, `set: 0` nothing of it, `aggr` counts as; `of` which, `from` whose
     cannot    `of` is a deed, a filter of the cards that may not be used, or the words of the card where only a part of a deed is barred ("prevent with Fortitude")
     when + for   an effect that comes again: `when: 'prevent', for: 'combat'` is once in every round of it, as in part A's Carrion Crows
     left      in a filter of `to`: words that no key says; such a filter never says no */
const { KIND } = require('./defs.js');
const defs = () => require('./defs.js');                                           // asked for as a row is read: the two files need each other
const F = (word, ...o) => ({ fx: Object.assign({ do: word }, ...o) });
const RANDOM = 'at random';                                                        // `of` a discard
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
/* blood, life, or whichever the minion has: `own` for the minion the card is or lies on, `theirs` for the one that is chosen; laid over an effect that says `blood` */
const own = c => c.card.imbued || (c.card.types || []).some(t => /^(Ally|Power|Conviction)$/.test(t)) ? { do: 'life' } : is(c, 'Phantasmagoria', 'Sculpt the Flesh', 'Haunting, The', "Scorpion's Touch") ? { life: true } : {};
const theirs = c => { const a = c.L.aim || {}, f = JSON.stringify((raw(c).target || {}).filter || []); return /^(ally|retainer)$/.test(a.kind || '') || /"Target(Ally|OtherCopy)/.test(f) ? { do: 'life' } : a.kind === 'vampire' || a.clans || a.titles || a.titled || a.sects || /"Target(Vampire|Clan)/.test(f) ? {} : { life: true }; };
const SEAT = { actor: { kind: 'seat', side: 'actor' }, aim: { kind: 'seat', side: 'chosen' }, blocker: { kind: 'seat', side: 'blocker' }, foe: { kind: 'seat', side: 'foe' }, that: { kind: 'seat', left: "that minion's controller" } };   // who controls a minion
const voters = (v, all) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], q = { kind: 'vampire', ...(all ? {} : { side: 'mine' }), n: 'all' }; return w === 'Seraph' ? { ...q, words: ['Seraph'] } : w === 'Clan' ? { ...q, clans: [x] } : w === 'TitledSect' ? { ...q, titled: true, sects: [x] } : w === 'ClanSect' ? { ...q, clans: [x[0]], sects: [x[1]] } : w === 'Title' ? (x === 'Any' ? { ...q, titled: true } : { ...q, titles: [words(typeof x === 'string' ? x : Object.keys(x)[0])] }) : { ...q, left: words(w) }; };
const BLOODY = /^(Twilight Camp|Acquired Ventrue Assets|Blood Puppy|Cooler|Secret Horde|Retain the Quick Blood|Swiss Cut|Slave Auction|Ventrue Investment|Jungle Hunting Ground|Threestar Cab Company|Protracted Investment|Short-Term Investment|Heartblood of the Clan|Illusory Resources|Powerbase: (Barranquilla|Chicago|Mexico City|Berlin|New York|Washington, D\.C\.))$/;
const unit = c => is(c, '419 Operation') ? 'pool' : BLOODY.test(c.card.name) ? 'blood' : 'counter';   // what lies on the card: counters, unless it prints "1 blood from this card"
const upTo = (w, v, c) => { const N = [...new Set((c.def.abilities || []).flatMap(m => (m.effects || []).filter(e => e && typeof e === 'object' && e[w] !== undefined).map(e => e[w])))]; return N.length > 1 ? { n: { upTo: Math.max(...N) } } : { n: v }; };   // "move up to 3 blood": an ability of theirs for each number, one line of ours
const among = (list, c, base) => [].concat(list || []).reduce((q, f) => Object.assign(q, (defs().row('who', 'Filter', f, c) || {}).aim), Object.assign({}, base));   // "each ready Sabbat vampire you control": their target filters as the filters of a `to`
const hosted = c => auto(c) || c.on === 'use' && byHost(c);
const from = c => hosted(c) ? c.host : 'self';                                     // whose blood it is, where the user gives his own
const got = c => hosted(c) ? { to: c.host } : {};                                  // who has it afterwards: a `move` on a card in play names both ends
const NEXT = o => ({ do: 'cannot', of: 'unlock', when: 'unlock', ...o });          // "does not unlock as normal during their next unlock phase"
const ACTS = ['bleed', 'hunt', 'equip', 'employ', 'recruit', 'political', 'rescue', 'diab', 'anarch', 'rush', 'theft', 'card'];   // part A 2.1; "a non-bleed action" is all the others
const range = c => { const t = raw(c).terms, v = t && typeof t === 'object' ? Object.values(t)[0] : null; return v && typeof v === 'object' && v.max !== undefined ? v : null; };   // "2 to 5 blood", "up to 3 cards": how many the play may pick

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

/* ---- wrappers ---- the effects of some patches with what the wrapper adds to each of them (a moment, a condition, how long) */
const several = (patches, add) => { const fx = [], out = {}, wrap = e => { const q = Object.assign({}, add, e), w = (add.if || []).concat(e.if || []); if (w.length) q.if = w; else delete q.if; return q; };
  for (const p of patches){ if (!p || p.more || p.price || p.st !== undefined || p.goes || p.terms) out.more = true; if (p && p.fx) fx.push(...[].concat(p.fx).map(wrap)); if (p && p.or) out.or = p.or.map(x => ({ fx: x.fx.map(wrap) })); for (const k of ['holds', 'then', 'use']) if (p && p[k]) out[k] = (out[k] || []).concat(p[k]); }
  if (fx.length) out.fx = fx; return out; };
const ONCE = /^(unlock|lock|burn|blood|life|pool|counter|move|torpor|rescue|put|draw|discard|show|fight|cancel|ends|goesOn)$/, lasting = (patches, add) => { const p = several(patches, add); if (p.fx) p.fx = p.fx.map(e => { if (!ONCE.test(e.do)) return e; const q = Object.assign({}, e); delete q.for; return q; }); return p; };   // what happens once does not last
const LAST = x => ({ EndOfTurn: 'turn', DiscardPhase: 'turn', UnlockPhase: 'unlock', Combat: 'combat', Round: 'round', Action: 'action', Never: 'game', MasterPhase: 'turn' })[typeof x === 'string' ? x : Object.keys(x)[0]] || 'turn';
const onto = (to, p) => p.fx ? Object.assign({}, p, { fx: p.fx.map(e => e.to === undefined || e.to === 'self' ? Object.assign({}, e, { to }) : e) }) : p;   // the same effects, for somebody else than the one who plays the card
/* "Maneuver or press": one line with two moments, and a choice between them */
const either = (p, c) => { const w = c.L.when, m = (c.L.fx || []).filter(e => e.do === 'maneuver'); if (c.wrapped || !Array.isArray(w) || !w.includes('range') || !w.includes('press') || !m.length) return p; const rest = c.L.fx.filter(e => e.do !== 'maneuver'); if (rest.length) c.L.fx = rest; else delete c.L.fx; return { or: (c.L.or || []).concat({ fx: m }, { fx: [].concat(p.fx) }) }; };
/* which card is cancelled: what the definition asks of the card that is being played, as a filter of cards; who plays it and at whom stays in the line's `if` */
const PLAYED = { PlayedCardIsMaster: () => ({ words: ['master'] }), PlayedCardIsMinionCard: () => ({ notwords: ['master', 'event'] }), PlayedCardType: v => ({ words: [words(v)] }), PlayedNotCardType: v => ({ notwords: [words(v)] }), PlayedRequiresDiscipline: v => ({ disc: v }), PlayedCard: (v, c) => v === 'Any' ? {} : cards(v, c),
  PlayedStrikeByOpponent: () => ({ words: ['strike'] }), PlayedCombatByOpponent: () => ({ words: ['combat'] }), PlayedStrikeOrGrappleByOpponent: () => ({ any: [{ words: ['strike'] }, { words: ['grapple'] }] }), PlayedAimFrenzyGrappleByOpponent: () => ({ any: [{ words: ['aim'] }, { words: ['frenzy'] }, { words: ['grapple'] }] }),
  PlayedLabeledByOpponent: v => v.length > 1 ? { any: v.map(x => ({ words: [words(x)] })) } : { words: [words(v[0])] }, PlayedRequiresAnyDiscipline: () => ({ left: 'that requires a Discipline' }), PlayedActionCardAtYour: () => ({ words: ['action'] }) };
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
const handPick = c => { const t = raw(c).terms, w = typeof t === 'string' ? t : t ? Object.keys(t)[0] : '', x = t && typeof t === 'object' ? t[w] : null; return w === 'EmployFromHand' ? { of: Object.assign({}, cards(x, c), { kind: 'retainer' }) } : w === 'EmployFromHandIgnoring' ? { of: Object.assign({}, cards(x, c), { kind: 'retainer' }), more: true } : w === 'RecruitOrEmployFromHand' ? { of: { any: [{ kind: 'ally' }, { kind: 'retainer' }] }, to: 'play' } : w === 'EquipFromHand' ? { of: Object.assign({}, cards(x.filter, c), { kind: 'equipment' }), to: c.L.aim ? 'aim' : undefined, more: !!x.blood_share } : null; };
const fromHand = (v, c) => { const h = handPick(c); return h ? Object.assign(F('put', { of: h.of, from: 'hand' }, h.to ? { to: h.to } : {}), h.more ? { more: true } : {}) : { more: true }; };
const LOCK_TO = ['Visions of Zapathasura', 'Blanket of Night', 'Power of All', 'Savannah Runner', 'Irregular Protocol', 'Mole, The', 'Hide the Heart', "Haqim's Law: Judgment", 'Babble'];   // "Lock this vampire to …": a price, and only an unlocked one can pay it (rulebook, "Lock X to do Y")

const Effect = {
  // ---- what the action is, its stealth, where the card goes ----
  DeclareAction: (v, c) => { const w = typeof v === 'string' ? v : Object.keys(v)[0], k = KIND[w] ? Object.assign({}, KIND[w]) : { Power: { act: 'card', st: 1 }, RedListHunt: { act: 'rush', st: 1, dir: true }, BurnImbued: { act: 'diab', st: 0, dir: true } }[w]; if (k && c.on === 'use' && /^(Political|EquipFound)$/.test(w)) k.st = 0; if (w === 'StealCard') k.fx = { do: 'control', of: 'card', to: 'me' }; return k || null; },   // an action a card in play grants has the stealth that is printed, and no other
  HuntAction: { act: 'hunt' },
  AddStealth: (v, c) => is(c, 'Bujo') ? { none: true } : c.L.act && !c.wrapped ? { st: v, stAdd: true } : F('stealth', { n: v }, c.L.act ? {} : actor(c)),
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
  PutOnOpponentAfterCombat: v => { const near = v.close_only ? { if: [{ range: 'close' }] } : {}; return { goes: { to: 'foe', ...near }, ...(v.only_one ? { there: { one: { kind: 'minion' }, of: 'card' } } : {}), fx: [].concat(v.blood ? [{ do: 'blood', n: -v.blood, when: 'combatEnd', ...near }] : [], v.lock ? [{ do: 'lock', to: 'foe', when: 'combatEnd', ...near }] : []) }; },
  PutOnRecruitedIfSuccessful: v => { const ally = { kind: 'ally', left: 'the one this action recruits' }, q = { when: 'after', if: [{ success: true }] }; return { fx: [{ do: 'put', of: 'card', to: ally, ...q }].concat(v.life ? [{ do: 'life', n: v.life, to: ally, ...q }] : [], v.lock ? [{ do: 'lock', to: ally, ...q }] : []) }; },
  MoveSourceToTarget: () => F('put', { of: 'card', to: 'aim' }),
  TargetCardToChosen: (v, c) => Object.assign(F('put', { of: 'aim', to: { ReadyMinion: { kind: 'minion', side: 'mine', ready: true }, Vampire: { kind: 'vampire', side: 'mine' }, OwnVampire: { kind: 'vampire', side: 'mine' }, Ally: { kind: 'ally', other: true }, WherePlayable: { kind: 'minion', other: true, left: 'on whom the card could be played' } }[v] }), c.L.act === 'card' && /"NotControlled"/.test(JSON.stringify(raw(c).target)) ? { act: 'theft' } : {}),
  MovesToOldestUntitled: v => ({ then: { when: 'any', if: [{ text: 'this vampire is not a ready ' + v.sect + ' ' + v.clan + ', or there is an older ready untitled one' }], fx: [{ do: 'put', of: 'card', to: { kind: 'vampire', ready: true, titled: false, sects: [v.sect], clans: [v.clan], left: 'the oldest' } }] } }),
  GiveHold: v => ({ goes: { to: v.to === 'ActingController' ? 'actorSeat' : 'seat' }, fx: [{ do: 'put', n: 1, of: { kind: 'card', words: [words(v.of)], ...({ ActingController: { side: 'actor' }, Target: { side: 'chosen' } }[v.to] || {}), where: 'ash' }, from: 'ash', to: 'card' }] }),   // from the ash heap of the one who gets the card
  PutOnTarget: (v, c) => ({ goes: { to: is(c, "Massassi's Honor") ? 'play' : (c.L.aim || {}).acting ? 'actor' : 'aim' } }),   // Massassi's Honor: the Osebo is chosen, and the card is put in play
  PutOnOpponentOnHit: v => Object.assign({ goes: { to: 'foe' } }, v.counters ? F('counter', { n: v.counters, to: 'card' }) : {}, v.only_one ? { there: { one: { kind: 'minion' }, of: 'card' } } : {}),
  TransfersToTorporedOpponent: () => ({ fx: [{ do: 'put', of: 'card', to: 'foe', when: 'strike', if: [{ text: 'that vampire is sent to torpor by it' }] }, { do: 'cannot', of: 'unlock', to: 'foe', when: 'unlock', if: [{ text: 'as long as that vampire remains in torpor' }] }] }),
  TrophyCap: v => v === 1 ? { there: { one: { kind: 'vampire' }, of: 'card' } } : { more: true },
  StillYours: () => F('control', { of: 'card', to: 'me' }),
  EmployRetainer: (v, c) => ({ goes: { to: c.L.aim ? 'aim' : 'self' }, body: { life: v.life } }),   // "Put Charnas on a minion"
  Version: v => ({ body: { life: v.life, str: v.strength, bleed: v.bleed } }),      // "[ANI] As above, but this ally has 2 life and 1 strength"
  BecomesVampire: (v, c) => { const b = v.born, D = b.disciplines.filter(d => d !== 'FLIGHT'), W = (v.slave ? ['slave'] : []).concat(b.disciplines.includes('FLIGHT') ? 'flight' : []), like = (v.sect ? [] : ['sect']).concat(v.clan === 'Sire' ? 'clan' : []), S = v.master_search, one = S && S.length ? { if: [{ is: { who: 'self', a: { titles: S[0].ActorTitleIn.map(words) } } }] } : {};   // Bamba: "if the acting Laibon is a magaji"
    return Object.assign({ body: { cap: b.capacity }, holds: turns(Object.assign({ kind: 'vampire', unique: !!b.unique }, v.sect ? { sects: [v.sect] } : {}, v.clan.Of ? { clans: [v.clan.Of] } : {}, D.length ? { disc: discs(D) } : {}, W.length ? { words: W } : {}, like.length ? { left: 'of the same ' + like.join(' and ') + ' as the acting vampire' } : {})) },
      { fx: [].concat(v.must_hunt ? { do: 'must', of: 'hunt', to: 'card', for: 'turn' } : [], v.idle ? { do: 'cannot', of: 'act', to: 'card', for: 'turn' } : [], v.blood_from_sire ? { do: 'move', of: 'blood', n: v.blood_from_sire, from: 'self', to: 'card', opt: true, ...one } : []) },
      S ? places(['library', 'hand', 'ash'], { do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), to: 'card', opt: true, ...one }) : {}); },
  BecomesRetainerOnBy: (v, c) => ({ fx: [{ do: 'put', of: 'card', to: 'player' }, { do: 'is', a: { kind: 'retainer', breeds: [words(v.subtype)] }, to: 'card' }, { do: 'life', set: v.life, to: 'card' }], holds: v.layers.flatMap(l => [].concat((inner('Layer', l, c) || {}).holds || inner('Layer', l, c) || [])).map(l => Object.assign({}, l, { if: [{ text: 'this card is a retainer' }].concat(l.if || []) })) }),
  EnterWithCounters: (v, c) => F('counter', { n: v, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : {}),
  EnterWithCountersPerX: (v, c) => { const q = { to: 'card', ...(unit(c) === 'blood' ? { of: 'blood' } : {}) }; return { fx: [{ do: 'counter', n: v.per === 1 ? 'X' : { per: 'X', n: v.per }, ...q }].concat(v.plus ? [{ do: 'counter', n: v.plus, ...q }] : []) }; },
  EnterWithCountersPerOwn: v => F('counter', { n: { per: v.clans.concat(v.allies.map(words)).join(' or ') + ' you control', n: 1 }, to: 'card' }),
  CountersFromActorCapacity: v => F('counter', { n: { per: v.half ? '2 capacity of the acting vampire, rounded down' : 'capacity of the acting vampire', n: 1 }, to: 'card' }),
  CountersClearOnNewBearer: { then: { when: 'any', if: [{ text: 'another minion gets this card' }], fx: [{ do: 'counter', set: 0, to: 'card' }] } },
  EntryRemoveFromAshOrBurn: { then: { when: 'enter', or: [{ fx: [{ do: 'put', n: 1, of: { any: [{ kind: 'ally' }, { kind: 'vampire' }], side: 'mine', where: 'ash' }, from: 'ash', to: 'game' }] }, { fx: [{ do: 'burn', to: 'card' }] }] } },
  ActingBloodToNewUpTo: v => F('move', { of: 'blood', n: { upTo: v }, from: 'self', to: 'card' }),
  ChooseTarget: (v, c) => c.L.act === 'equip' ? { goes: { to: 'self' } } : { none: true },   // the line's `aim` is the one the card remembers as chosen: the equipment lies on the one who equips
  RechoosesOnControlChange: { more: true },

  // ---- prices ----
  LockSelf: pays({ lock: true }, 'lock', { to: 'card' }),                           // on the card of a vampire or an ally the minion is this card, so it is `lock` for LockHost too
  BurnsBloodOrIsBurnedOnEntry: v => ({ or: [{ fx: [{ do: 'blood', n: -v, to: 'card' }] }, { fx: [{ do: 'burn', to: 'card' }] }] }),
  HostBurnsBloodOrIsBurned: (v, c) => ({ or: [{ fx: [{ do: 'blood', n: -v, to: c.host }] }, { fx: [{ do: 'burn', to: c.host }] }] }),
  BurnSelf: (v, c) => c.on === 'use' && (onlyPrices(c) || is(c, 'Judgment: Camarilla Segregation', 'Rise of the Fallen', 'Extremis Boon', 'Judgment: Death to the Brujah!', 'Prophecies of Gehenna', '419 Operation', 'Failsafe', 'Wider View')) ? F('burn', { to: 'card' }) : pays({ burn: true }, 'burn', { to: 'card' })(v, c),   // "burn 2 blood to burn this card": it is what comes of the line; "burn this card to …": what it costs
  LockHost: (v, c) => c.on === 'use' && byHost(c) ? { price: locks(c) } : F('lock', { to: c.host }),
  LockActor: (v, c) => c.on === 'use' || is(c, ...LOCK_TO) ? { price: locks(c) } : F('lock', host(c)),
  HostBurnBlood: (v, c) => c.on === 'use' && (byHost(c) || asks(c, 'ActorBloodAtLeast')) ? { price: Object.assign({ blood: v }, either2(c, 'HostBurnLife') ? { life: or2(c, 'HostBurnLife') } : {}, c.L.act ? { late: true } : {}) } : F('blood', { n: -v, to: c.host }, own(c)),
  HostBurnLife: pays((v, c) => ({ ...(either2(c, 'HostBurnBlood') ? { blood: or2(c, 'HostBurnBlood') } : {}), life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
  BurnOwnLife: pays(v => ({ life: v }), 'life', (v, c) => ({ n: -v, to: c.host })),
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
  BurnEdge: { price: { edge: true } },
  RemoveCounter: pays(v => ({ counter: v }), 'counter', v => ({ n: -v, to: 'card' })),
  SpendMasterPhaseAction: { price: { mpa: 1 } },
  SpendDiscardPhaseAction: (v, c) => (raw(c).windows || []).includes('DiscardPhaseAction') ? { none: true } : { price: { dpa: 1 } },   // that window says it already
  RemoveCountersX: xPaid('counter'),
  SpendTransfers: v => ({ price: { transfers: v } }),
  DiscardAtRandom: pays(v => ({ discard: v, discardOf: { left: RANDOM } }), 'discard', v => ({ n: v, of: RANDOM, to: 'me' })),
  DiscardStoredCopy: { price: { discard: 1, discardOf: { left: 'a copy of the card on this card' } } },
  RemoveOwnAshCards: pays(v => ({ ash: v }), 'put', v => ({ n: v, of: { kind: 'card' }, from: 'ash', to: 'game' })),
  OwnClanBurnsBlood: v => F('blood', { n: -1, to: { kind: 'vampire', side: 'mine', ready: true, clans: [v] } }),   // "burn 1 blood from a ready Tremere you control to …": another minion pays, so it is no price of the user's

  // ---- numbers for a while ----
  AddIntercept: v => F('intercept', { n: v }),
  AttemptingIntercept: (v, c) => F('intercept', { n: v }, asks(c, 'HostAttempting') ? {} : { to: c.L.aim ? 'aim' : 'blocker' }),
  YoungerIntercept: v => F('intercept', { n: v, to: { any: [{ kind: 'ally' }, { kind: 'vampire', younger: true }] } }),
  BurnForInterceptThisAction: () => F('intercept', { n: 1, opt: true, pay: { blood: 1 } }),
  TargetBurnsBloodForIntercept: () => F('intercept', { n: 1, to: 'aim', opt: true, pay: { blood: 1 } }),
  BleedMod: (v, c) => F('bleed', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}, actor(c)),
  BleedModX: (v, c) => F('bleed', { n: 'X' }, v.limited ? { limited: true } : {}, actor(c)),
  ReduceBleed: (v, c) => F('bleed', { n: -v }, actor(c)),
  ReduceBleedX: (v, c) => F('bleed', { n: { per: 'X', n: -1 } }, actor(c)),
  AddVotes: v => F('votes', { n: v }),
  AddVotesAgainst: v => F('votes', { n: v, of: 'against' }),
  AddVotesX: (v, c) => F('votes', { n: 'X' }, c.L.aim ? { to: 'aim' } : c.actor === 'Controller' ? { to: 'me' } : {}),
  HostVotes: (v, c) => F('votes', { n: v }, host(c)),
  ActingVotesInReferendum: v => F('votes', { n: v }),
  StealthIfOwnTarget: v => F('stealth', { n: v, if: [{ is: { who: 'aim', a: { side: 'mine' } } }] }),
  TargetInterceptThisAction: v => F('intercept', { n: v, to: 'aim', for: 'action' }),
  MethuselahVotes: v => F('votes', { n: v.n, to: 'me' }),
  GrantVotes: v => F('votes', { n: v.n, to: voters(v.voters) }),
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
  HuntBonusThisAction: (v, c) => F('blood', { n: v, if: [{ act: 'hunt' }, { success: true }] }, actor(c)),
  HuntAt: v => v ? F('blood', { n: v, if: [{ success: true }] }) : { none: true },     // "Hunt at +4 hunt"
  OpposingStrengthMinus: v => F('strength', { n: -v, to: 'foe' }),
  HandSizeBonusUntilEndOfTurn: v => F('hand', { n: v, to: 'me', for: 'turn' }),

  // ---- blood, life, pool, counters ----
  AddHostBlood: (v, c) => F('blood', { n: v }, own(c), host(c)),
  MayAddHostBlood: (v, c) => F('blood', { n: v, opt: true, to: c.host }, own(c)),
  ActorGainsBlood: (v, c) => F('blood', { n: v }, auto(c) ? { to: c.host } : {}),
  BloodToOwnVampires: (v, c) => F('blood', { n: v.n, to: among(v.filter, c, { kind: 'vampire', ...(v.every_methuselah ? {} : { side: 'mine' }), n: 'all' }) }),
  BloodToOwnUncontrolled: (v, c) => F('blood', { n: v.n, to: among(v.filter, c, { kind: 'vampire', side: 'mine', where: 'uncontrolled', n: 'all' }) }),
  TargetBloodToHost: (v, c) => F('move', { of: 'blood', n: v, from: 'aim' }, got(c), Object.keys(theirs(c)).length ? { life: true } : {}),
  BloodToTarget: (v, c) => F('blood', { n: v, to: 'aim' }, theirs(c).do ? { do: 'life' } : {}),
  BloodToTargetToStart: (v, c) => Object.assign(F('blood', { n: v === 255 ? { per: 'life it lacks to its starting life', n: 1 } : v, to: 'aim' }, theirs(c)), v === 255 ? {} : { more: true }),   // "not to exceed starting life"
  BloodToActing: (v, c) => F('blood', { n: v }, c.actor === 'Combatant' ? {} : actor(c)),
  BloodToUncontrolledTarget: v => F('blood', { n: v, to: 'aim' }),
  HuntingGroundBlood: v => F('blood', { n: v, to: 'aim' }),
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
  TargetRetainerBurnsLife: v => F('life', { n: -v, to: 'aim' }),
  BlockerBurnsBloodOrLife: v => F('blood', { n: -v, life: true, to: 'blocker' }),
  BlockerBurnsBlood: v => F('blood', { n: -v.n, to: 'blocker' }, v.younger_only ? { if: [{ is: { who: 'blocker', a: { younger: true } } }] } : {}),
  OpposingBurnsBlood: v => F('blood', { n: -v, to: 'foe' }),
  ActingBurnsBlood: (v, c) => F('blood', { n: -v, to: 'actor' }, is(c, 'Friend of Mine') ? {} : { life: true }),
  ActingBurnsBloodOrLife: v => F('blood', { n: -v, life: true, to: 'actor' }),
  TallyBloodAgainst: v => F('blood', { n: -v, to: { kind: 'vampire', left: 'each that casts votes or ballots against this referendum' }, when: 'counted' }),
  TargetLosesHuntBlood: () => F('cannot', { of: 'gain blood from this hunt', to: 'aim' }),
  BloodToTargetFull: () => F('blood', { n: { per: 'blood it lacks to its capacity', n: 1 }, to: 'aim' }),
  ActorBloodToCapacity: (v, c) => F('blood', { n: { per: 'blood it lacks to its capacity', n: 1 } }, auto(c) ? { to: c.host } : {}),
  TargetLifeIfNone: v => Object.assign(F('life', { n: v.n, to: 'aim', if: [{ text: 'they have no life' }] }), v.to_start ? { more: true } : {}),   // more: "not to exceed starting life"
  HostBloodToTarget: (v, c) => F('move', { of: 'blood', n: v, from: from(c), to: 'aim' }, Object.keys(theirs(c)).length ? { life: true } : {}),
  HostBloodToUncontrolledTarget: (v, c) => F('move', { of: 'blood', ...upTo('HostBloodToUncontrolledTarget', v, c), from: from(c), to: 'aim' }),
  DistributeToUncontrolled: (v, c) => F('move', { of: 'blood', from: from(c), to: { kind: 'vampire', side: 'mine', where: 'uncontrolled', clans: [v.clan], ...(v.n > 1 ? { left: 'shared out as you like' } : {}) } }, v.n > 1 ? { n: { upTo: v.n } } : { n: v.n, opt: true }),   // "distribute up to 5 blood"; "can move 1 blood"
  UncontrolledSourceBloodToTarget: (v, c) => F('move', { of: 'blood', n: v, from: { kind: 'vampire', where: 'uncontrolled', ...(raw(c).terms === 'PreySlot' ? { side: 'prey' } : {}) }, to: 'aim' }),
  PreyUncontrolledBloodToPool: v => F('move', { of: 'blood', n: v, from: { kind: 'vampire', side: 'prey', where: 'uncontrolled' }, to: 'prey' }),
  GainPool: v => F('pool', { n: v, to: 'me' }),
  GainEdge: () => F('control', { of: 'the Edge', to: 'me' }),
  GainEdgeAsPlayed: () => F('control', { of: 'the Edge', to: 'me' }),
  MayGainPool: v => F('pool', { n: v, to: 'me', opt: true }),
  ActingControllerBurnsPool: v => F('pool', { n: -v, to: SEAT.actor }),
  PreyBurnsPool: v => F('pool', { n: -v, to: 'prey' }),
  PreyBurnsPoolPerNamed: v => ({ fx: [{ do: 'pool', n: { per: v.name + ' you control', n: -v.per }, to: 'prey' }, { do: 'burn', to: { kind: 'card', named: v.name, side: 'mine', n: 'all' } }] }),
  BurnPool: (v, c) => F('pool', { n: -v, to: phase(c) }),
  TheirControllerBurnsPool: (v, c) => F('pool', { n: -v, to: raw(c).hook === 'HostToTorpor' ? (c.host === 'card' ? 'me' : 'bearerSeat') : SEAT.that }),
  AddCounter: (v, c) => F('counter', { n: v, to: 'card' }, unit(c) === 'blood' ? { of: 'blood' } : {}),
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
  BurnSelfAtCounters: v => ({ then: { when: 'any', if: [{ counters: { min: v } }], fx: [{ do: 'burn', to: 'card' }] } }),
  OpposingBloodOntoCard: v => ({ goes: { to: 'play' }, fx: [{ do: 'move', of: 'blood', n: v.n, from: 'foe', to: 'card' }].concat(v.back_after_combat ? [{ do: 'move', of: 'blood', n: 'all', from: 'card', to: 'foe', when: 'combatEnd' }, { do: 'burn', to: 'card', when: 'combatEnd' }] : []) }),
  EatAshAlly: v => ({ fx: [{ do: 'put', of: { kind: 'ally', where: 'ash' }, from: 'ash', to: 'game' }, { do: 'blood', n: v.blood }].concat(v.unlock ? [{ do: 'unlock' }] : []) }),
  CannotGainLife: { holds: { fx: [{ do: 'cannot', of: 'gain life', to: 'card' }] } },

  // ---- locked, unlocked, awake ----
  UnlockActor: (v, c) => F('unlock', auto(c) ? host(c) : {}),
  UnlockHost: (v, c) => F('unlock', host(c)),
  MayUnlock: (v, c) => ({ fx: { do: 'unlock', opt: true, to: c.host }, ...(v.once_each_turn ? { lim: { n: 1, per: 'turn' } } : {}) }),
  UnlockTarget: () => F('unlock', { to: 'aim' }),
  UnlockActing: (v, c) => F('unlock', actor(c)),
  UnlockActorAtDiscard: () => F('unlock', { when: 'discard' }),
  UnlockActorIfSuccessful: () => F('unlock', { when: 'after', if: [{ success: true }] }),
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
  LockActorHeld: (v, c) => Object.assign(F('lock', { n: v[1], to: Object.assign(cards(v[0], c), { on: 'self' }) }), { more: true }),
  Stun: () => ({ fx: [{ do: 'lock', to: 'aim' }, NEXT({ to: 'aim' })] }),   // the keyword: locked, and it does not unlock in its next unlock phase
  LockAttempting: () => F('lock', { to: 'blocker' }),
  LockTargetCard: () => F('lock', { to: 'aim' }),
  LockTargetsSkipUnlock: () => ({ fx: [{ do: 'lock', to: 'aim' }, NEXT({ to: 'aim' })] }),
  ActingSkipsNextUnlock: () => ({ fx: NEXT({ to: 'actor' }) }),
  ToggleLockTarget: () => ({ or: [{ fx: [{ do: 'lock', to: 'aim' }] }, { fx: [{ do: 'unlock', to: 'aim' }] }] }),
  NoLockForBlock: () => F('cannot', { of: 'lock for blocking this action', for: 'action' }),
  LockIfNoBlock: () => F('lock', { when: 'after', if: [{ text: 'they did not block this action' }] }),
  Wake: () => F('wake'),
  WakeTarget: () => F('wake', { to: 'aim' }),
  LeaveIncapacitated: () => ({ fx: [{ do: 'rescue' }, { do: 'life', set: 1 }] }),   // the rulebook's for every imbued: no card prints it
  TargetLeavesTorpor: () => F('rescue', { to: 'aim' }),
  ActorLeavesTorpor: () => F('rescue'),
  HostLeavesTorpor: (v, c) => F('rescue', host(c)),
  TargetToTorpor: () => F('torpor', { to: 'aim' }),
  GoToTorpor: (v, c) => F('torpor', { to: c.host }),
  TorporAfterCombat: v => ({ fx: [{ do: 'torpor', when: 'combatEnd' }].concat(v.quiet_rounds ? { do: 'ends', when: 'roundEnd', if: [{ text: 'three rounds of combat have passed with no cards played' }] } : []) }),

  // ---- burned, stolen, moved ----
  BurnTargetCard: () => F('burn', { to: 'aim' }),
  BurnTargetMinion: () => F('burn', { to: 'aim' }),
  BurnActingMinion: (v, c) => F('burn', actor(c)),
  BurnAtActionEnd: () => F('burn', { to: 'card', when: 'after' }),
  BurnOpposingMeleeWeaponIfItHit: () => F('burn', { to: { kind: 'equipment', words: ['melee weapon'], left: "the opposing minion's" }, if: [{ text: 'any of the damage was from that weapon' }] }),
  BurnedDamagesBearer: v => ({ then: { when: 'leave', if: [{ text: 'this equipment is burned' }], fx: [{ do: 'damage', n: v.n, env: true, unpreventable: true, to: 'bearer' }] } }),
  BurnSourceIfBlocked: () => F('burn', { to: 'card', when: 'blocked', if: [{ blocked: true }] }),
  BurnChosenCard: () => F('burn', { to: 'chosen' }),
  BurnAfterStrike: () => F('burn', { to: 'card', when: 'strike' }),
  BurnAtCombatEnd: (v, c) => beside(c, 'LastingOnActor') ? { none: true } : F('burn', { to: 'card', when: 'combatEnd' }),
  SaveFromHuntBurn: (v, c) => v.cancels ? F('cancel', { of: 'blood hunt' }) : beside(c, 'TargetToControllersUncontrolled') ? { none: true } : F('cannot', { of: 'be burned by this blood hunt', to: 'aim' }),   // Lay Low moves the vampire out of its reach instead
  SaveFromCombatBurn: () => F('cannot', { of: 'be burned in this combat', to: 'aim' }),
  BurnOthersLabeledOnTarget: v => F('burn', { to: { kind: 'card', words: [words(v)], other: true, n: 'all', left: 'on that minion' } }),
  RemoveTargetForPool: () => ({ fx: [{ do: 'put', of: 'aim', to: 'game' }, { do: 'pool', n: { per: 'capacity or cost of that minion', n: 1 }, to: SEAT.aim }] }),
  ShuffleSourceIntoLibrary: () => F('put', { of: 'card', to: 'library' }),           // shuffled into it: the top or the bottom of it is marked `more`
  RemoveHostFromGame: (v, c) => F('put', { of: c.host, to: 'game' }),
  HostToUncontrolled: (v, c) => F('put', { of: c.host, to: 'uncontrolled' }),
  TargetToControllersUncontrolled: () => F('put', { of: 'aim', to: 'uncontrolled' }),
  MoveBetweenVampires: v => ({ fx: ['blood', { kind: 'equipment' }].concat(v.retainers ? { kind: 'retainer' } : []).map(of => ({ do: 'move', of, n: { upTo: 'any' }, from: 'aim', to: { kind: 'vampire', side: 'mine', ready: true, other: true, ...(v.sect ? { sects: [v.sect] } : {}) } })) }),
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
  SearchToHand: (v, c) => F('put', { of: cards(v.filter, c), from: 'library', to: 'hand' }),
  SearchLibraryToHand: (v, c) => F('put', { of: cards(v.filter, c), from: 'library', to: 'hand' }),
  SearchDisciplineMaster: (v, c) => { const e = { do: 'put', n: 1, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), to: v.to_target ? 'aim' : c.host }; return v.library_only ? { fx: { ...e, from: 'library' } } : places(['library', 'ash'], e); },
  SearchStore: (v, c) => F('put', { n: v.from === 'HandAshOrLibrary' ? v.n : { upTo: v.n }, of: Object.assign(cards(v.filter, c), v.from === 'Library' ? {} : { left: v.from === 'LibraryAndAsh' ? 'from your library and/or ash heap' : 'from your hand, ash heap or library' }), ...(v.from === 'Library' ? { from: 'library' } : {}), to: 'card' }),   // several cards, and not all of them need lie in the same place: `left` says where
  CryptClanToUncontrolled: v => ({ fx: [{ do: 'put', of: { kind: 'vampire', ...(v.clan ? { clans: [v.clan] } : {}), ...(v.younger ? { younger: true } : {}), ...(v.with ? { disc: v.with } : {}), ...(v.max_level && v.max_level[1] === 0 ? { noDisc: v.max_level[0] } : {}), ...(v.scarce ? { left: 'scarce' } : v.max_level && v.max_level[1] ? { left: 'without superior ' + v.max_level[0] } : {}) }, from: 'crypt', to: 'uncontrolled' }].concat(v.blood ? [{ do: 'blood', n: v.blood, to: { kind: 'vampire', where: 'uncontrolled', left: 'the one that was moved' } }] : []) }),
  CryptNamedToUncontrolled: v => F('put', { of: { kind: 'vampire', named: v }, from: 'crypt', to: 'uncontrolled' }),
  CryptTopToUncontrolled: (v, c) => F('draw', { n: 1, from: 'crypt' }, auto(c) ? { to: 'me' } : {}),
  DrawThenDiscardDown: (v, c) => F('draw', { n: v }, auto(c) ? { to: 'me' } : {}),
  SearchEquip: (v, c) => F('put', { of: Object.assign(cards(v, c), { kind: 'equipment' }), from: 'library' }),
  SearchNamedToHandOrUncontrolled: (v, c) => { const lib = { do: 'put', n: 1, of: { kind: 'card', left: 'of the chosen name' }, from: 'library', to: 'hand' }; return is(c, "Sibyl's Tongue") ? { fx: lib } : { or: [{ fx: [lib] }, { fx: [{ do: 'put', n: 1, of: { kind: 'vampire', left: 'of the chosen name' }, from: 'crypt', to: 'uncontrolled' }] }] }; },
  StoreFromHandX: (v, c) => F('put', { n: { upTo: 'any' }, of: cards(v, c), from: 'hand', to: 'card' }),
  StorePickedFromHand: (v, c) => F('put', { n: 1, of: cards(((raw(c).terms || {}).Discard || {}).of || 'Any', c), from: 'hand', to: 'card' }),
  MastersFromHandOntoNew: (v, c) => F('put', { n: { upTo: v }, of: cards([{ Type: 'Master' }, { HasLabel: 'Discipline' }], c), from: 'hand', to: 'card' }),
  EquipFirstFound: v => F('put', { n: 1, of: { kind: 'equipment', ...(v.label ? { words: [words(v.label)] } : {}), left: 'the first you find' }, from: 'library' }, v.on_any_own ? { to: { kind: 'minion', side: 'mine', ready: true } } : {}),
  ExchangeHandForAsh: (v, c) => ({ fx: [{ do: 'put', n: 1, of: { kind: 'card' }, from: 'hand', to: 'ash' }, { do: 'put', n: 1, of: cards(v, c), from: 'ash', to: 'hand' }] }),
  AshCardToLibraryBottom: () => Object.assign(F('put', { n: 1, of: { kind: 'card' }, from: 'ash', to: 'library' }), { more: true }),   // to the bottom of it
  AshCardOfToHand: (v, c) => F('put', { n: 1, of: cards(v, c), from: 'ash', to: 'hand' }),
  RemoveAshPick: (v, c) => { const k = raw(c).terms.AnyAshPick; return F('put', { n: 1, of: pick(c, { ...(k === 'Mortal' ? { any: [{ kind: 'ally', breeds: ['mortal'] }, { kind: 'retainer', breeds: ['mortal'] }] } : k === 'MinionOrRetainer' ? { any: [{ kind: 'minion' }, { kind: 'retainer' }] } : { kind: 'vampire' }), where: 'ash' }), from: 'ash', to: 'game' }); },
  ActionCardToHand: () => F('put', { of: 'the action card that was played', to: 'hand' }),
  SearchEmploy: (v, c) => { const e = { do: 'put', n: 1, of: v.filter.NamedAny ? { kind: 'retainer', breeds: ['gargoyle creature'] } : Object.assign(cards(v.filter, c), { kind: 'retainer' }) }; return Object.assign({ fx: [].concat(v.hand ? [] : { ...e, from: 'library' }, v.off ? { do: 'cost', n: -v.off, of: 'that retainer' } : [], v.extra_life ? { do: 'life', n: v.extra_life, to: { kind: 'retainer', left: 'that retainer' } } : []) }, v.hand ? places(['library', 'hand'], e) : {}); },
  EquipStored: () => F('put', { n: 1, of: { kind: 'equipment' }, from: 'card' }),
  BearerStore: (v, c) => { const own = !is(c, "Massassi's Honor"); return { holds: { fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', to: own ? 'bearer' : 'chosen' }] }, ...(own ? { then: { when: 'any', if: [{ text: 'it has no cards on it' }], fx: [{ do: 'burn', to: 'card' }] } } : {}) }; },   // "This Gangrel can play these cards as if from your hand"
  BurnTargetCryptTop: v => ({ fx: [].concat(v.only_vampire_with ? [{ do: 'show', of: 'crypt', n: 1, from: 'aim' }] : [], { do: 'put', n: 1, of: 'card', from: 'crypt', to: 'ash', ...(v.only_vampire_with ? { if: [{ text: 'it is a vampire with Blood Sorcery [tha]' }] } : {}) }, v.pool_if ? [{ do: 'pool', n: v.pool_if[1], to: 'me', if: [{ text: 'that card is a ' + words(v.pool_if[0]) }] }] : []) }),
  LookAtLibraryTop: v => F('show', { of: 'library', n: v.n, from: { Active: 'whose', Any: 'each', Prey: 'prey', Own: 'me' }[v.of] }),
  LookAtBledLibraryTop: v => F('show', { of: 'library', n: v, from: 'target' }),
  PeekHand: (v, c) => F('show', { of: 'hand', from: (c.L.aim || {}).side === 'prey' ? 'prey' : 'aim' }),
  PeekBledHandIfBearer: () => F('show', { of: 'hand', from: 'target' }),
  PeekHostControllersHand: (v, c) => F('show', { of: 'hand', from: c.host === 'bearer' ? 'bearerSeat' : { kind: 'seat', left: "this vampire's controller" } }),
  PeekOpponentControllersHand: () => F('show', { of: 'hand', from: SEAT.foe }),
  ReorderTop: v => ({ fx: [{ do: 'show', of: 'library', n: v.n, from: 'me' }].concat(v.unlock ? [{ do: 'unlock' }] : []), more: true }),   // and put back in any order
  ReorderTopOfLibrary: v => Object.assign(F('show', { of: 'library', n: v.n, from: 'me' }), { more: true }),
  RevealCryptTop: v => ({ fx: [{ do: 'show', of: 'crypt', n: 1, from: 'me', to: 'each' }, { do: 'draw', n: 1, from: 'crypt', if: [{ text: 'the top card of your crypt is a ' + v.clan }] }], more: true }),
  DiscardFromTargetHand: () => ({ fx: [{ do: 'show', of: 'hand', from: 'aim' }, { do: 'discard', n: 1, of: 'a card of your choice', to: 'aim' }] }),
  DiscardHand: (v, c) => F('discard', { n: 'all', to: c.actor === 'HostControllersPredator' ? { kind: 'seat', left: "this vampire's controller" } : 'me' }),
  DiscardChosenX: (v, c) => F('discard', { n: 'X' }, v === 'Any' ? {} : { of: cards(v, c) }),
  DiscardOfElseLockHost: (v, c) => ({ or: [{ fx: [{ do: 'discard', n: 1, of: cards(v, c), to: c.host === 'bearer' ? 'bearerSeat' : 'me' }] }, { fx: [{ do: 'lock', to: c.host }] }] }),
  DiscardUpTo: v => F('discard', { n: { upTo: v === 255 ? 'any' : v } }),
  TargetSeatDiscardsAtRandom: (v, c) => F('discard', { n: v, of: RANDOM, to: c.L.aim ? 'aim' : 'target' }),
  TargetDiscardsAllOf: (v, c) => ({ fx: [{ do: 'show', of: 'hand', from: 'aim' }, { do: 'discard', n: 'all', of: cards(v.filter, c), to: 'aim' }].concat(v.blood_each ? [{ do: 'blood', n: { per: 'card discarded this way', n: v.blood_each } }] : [], v.put_on_actor ? [{ do: 'put', n: 1, of: { kind: 'equipment', left: 'one of the non-location cards discarded this way' }, from: 'ash', to: 'self', opt: true }] : []) }),
  AshMinionCardToPlay: (v, c) => { const t = raw(c).terms, k = t && t.AnyAshPick ? words(t.AnyAshPick.BurnedSinceYourLastTurnOf) : ''; return F('put', { n: 1, of: pick(c, { ...(k ? { kind: k } : { any: [{ kind: 'ally' }, { kind: 'retainer' }], side: 'mine' }), where: 'ash', left: 'burned from play since your last turn' }), from: 'ash', ...(k === 'retainer' ? {} : { to: k ? 'ready' : 'play' }) }); },   // an ally to the ready region, a retainer to the acting minion
  AshMinionCardToHand: (v, c) => F('put', { n: 1, of: pick(c, { any: [{ kind: 'ally' }, { kind: 'retainer' }], side: 'mine', where: 'ash', left: 'burned from play since your last turn' }), from: 'ash', to: 'hand' }),
  AshVampireToReady: (v, c) => { const t = (raw(c).terms || {}).OwnAshBurnedVampire || { yours_since_last_turn: true }, that = { kind: 'vampire', left: 'the one that was moved' }; return { fx: [{ do: 'put', n: 1, of: pick(c, { kind: 'vampire', side: 'mine', where: 'ash', left: t.yours_since_last_turn ? 'burned since your last turn' : 'burned from play, with superior Fortitude [FOR] and superior Necromancy [NEC]' }), from: 'ash', to: 'ready' }, { do: 'blood', set: 0, to: pick(c, that) }] }; },
  AshToLibraryTop: (v, c) => Object.assign(F('put', { n: v.up_to ? { upTo: v.n } : v.n, of: Object.assign(cards(v.filter, c), { side: 'mine', where: 'ash' }), from: 'ash', to: 'library' }), { more: true }),   // on the top or at the bottom of it
  BurnBledLibraryTop: v => F('put', { n: v, of: { kind: 'card', side: 'target' }, from: 'library', to: 'ash' }),
  LookAtRandomPreyHandCard: v => ({ fx: [{ do: 'show', of: 'hand', n: 1, from: 'prey' }].concat(v.discard_if ? [{ do: 'discard', n: 1, of: 'that card', to: 'prey', if: [{ text: 'it is a political action card' }] }] : []), more: true }),   // which one: "at random"
  PeekActingControllersHand: () => F('show', { of: 'hand', from: SEAT.actor }),
  EmployNamed: fromHand,
  EquipNamed: fromHand,

  // ---- the action ----
  EnterCombatWithTarget: (v, c) => Object.assign(F('fight', { to: 'aim' }), c.L.act === 'card' ? { act: 'rush' } : {}),
  QueueCombatWithAttempting: v => F('fight', { to: 'blocker', queued: true }, v.after_resolution ? { when: 'after' } : {}),
  QueueCombatWithOpponent: () => F('fight', { to: 'foe', queued: true }),
  QueueCombatAfterBlock: v => { const to = v.with_blocker ? 'blocker' : 'actor'; return { fx: [{ do: 'fight', to }, { do: 'cannot', of: 'strike', to, for: 'combat', if: [{ round: 1 }] }].concat(v.press ? [{ do: 'press', n: 1, opt: true, for: 'combat' }] : []) }; },
  FightsBlockerAsAlly: v => ({ goes: { to: 'play' }, body: { life: v.body.life, str: v.body.strength, bleed: v.body.bleed }, fx: [{ do: 'cancel', of: 'combat' }, { do: 'fight', from: 'card', to: 'blocker' }].concat(v.press ? [{ do: 'press', n: 1, opt: true, for: 'combat', to: 'card' }] : []), holds: turns({ kind: 'ally' }), then: { when: 'combatEnd', fx: [{ do: 'burn', to: 'card' }] } }),
  CoordinateAttack: v => ({ fx: [{ do: 'lock' }, { do: 'fight', to: 'foe' }, { do: 'cannot', of: v.bar === 'Maneuvers' ? 'maneuver' : { kind: 'card', words: ['strike'] }, to: 'foe', for: 'combat', if: [{ round: 1 }] }].concat(v.maneuver ? [{ do: 'maneuver', n: 1, opt: true, for: 'combat', if: [{ round: 1 }] }] : []) }),   // the minion opposing the other of yours
  SlaveTakesCombat: () => ({ fx: [{ do: 'unlock', to: 'actor' }, { do: 'fight', to: 'blocker' }] }),   // the rulebook's for every slave: no card prints it
  ContinueUnblocked: () => F('goesOn'),
  ContinueAfterResolution: () => F('goesOn'),
  ContinueFreeAfterCombat: v => F('goesOn', { when: 'combatEnd', if: [{ blocked: true }].concat(v.length ? [{ act: ACTS.filter(a => !v.map(words).includes(a)) }] : []) }),
  BlockFails: () => ({ fx: [{ do: 'goesOn' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  RedirectBleed: () => F('retarget', { to: 'aim' }),
  AttemptBlock: () => F('attempt'),
  TargetAttemptsBlock: v => ({ fx: [{ do: 'unlock', to: 'aim' }, { do: 'attempt', to: 'aim' }].concat(v ? [{ do: 'intercept', n: v, to: 'aim' }] : []) }),
  AttemptFails: () => ({ fx: [{ do: 'cancel', of: 'attempt' }, { do: 'cannot', of: 'block', to: 'blocker', for: 'action' }] }),
  AttemptFailsIf: (v, c) => several([fxOf('AttemptFails', c)], { if: defs().conds(v, c, 'blocker') }),
  ActingNoModifiersRequiring: v => F('cannot', { of: { kind: 'card', words: ['action modifier'], disc: discs(v) }, to: 'actor', for: 'action' }),
  CannotBlockThisAction: v => F('cannot', { of: 'block', to: { any: [{ kind: 'ally', ...(v.allies === 'NonMortal' ? { none: [{ breeds: ['mortal'] }] } : {}) }, { kind: 'vampire', ...(v.vampires.CapacityBelow ? { max: v.vampires.CapacityBelow - 1 } : { younger: true }) }] }, for: 'action' }),
  BarCanceledForActorThisTurn: (v, c) => F('cannot', { of: is(c, 'Determine') ? 'play the canceled card again' : 'the same action', to: 'actor', for: 'turn' }),
  NoDisciplineCardsThisAction: () => F('cannot', { of: { kind: 'card', left: 'that requires a Discipline' }, for: 'action' }),
  TargetCannotBlock: () => F('cannot', { of: 'block', to: 'aim', for: 'action' }),
  VampiresCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'vampire' }, for: 'action' }),
  AlliesCannotBlock: () => F('cannot', { of: 'block', to: { kind: 'ally' }, for: 'action' }),
  TargetNoReactions: () => F('cannot', { of: 'react', to: 'aim', for: 'action' }),
  VampireBlockToll: v => F('cost', { n: v, of: 'attempt', pay: { blood: v }, to: { kind: 'vampire' }, for: 'action' }),
  VeilThins: v => F('cost', { n: 1, of: 'attempt', pay: { blood: 1 }, to: { kind: 'minion', noDisc: v }, for: 'action' }),   // "(allies cannot burn blood)": a price in blood alone says it
  CancelPlayed: (v, c) => F('cancel', { of: cancelled(c) }, v && v.refund ? { free: true } : {}),   // "and its cost is not paid"
  ActionFails: () => F('cancel', { of: 'action' }),
  CancelAction: () => F('cancel', { of: 'action' }),
  Unblockable: () => F('cannot', { of: 'block', to: { kind: 'minion' }, for: 'action' }),
  RescueAction: { act: 'rescue' },
  ActingBurnsOrFails: v => F('cancel', { of: 'action', if: [{ text: 'unless the acting minion burns ' + v.n + ' blood' + (v.or_life ? ' or life' : '') }] }),
  CoinFlipActionFails: (v, c) => { const q = { if: [{ text: 'a flipped coin shows tails' }] }; return { fx: [{ do: 'cancel', of: 'action', ...q }].concat(v.toll_pool ? [{ do: 'pool', n: -v.toll_pool, to: SEAT.actor, ...q }, { do: 'lock', to: 'actor', ...q }] : []) }; },
  EndBlockedAction: (v, c) => ({ fx: [Object.assign({ do: 'unlock' }, actor(c)), { do: 'cancel', of: 'action' }].concat(is(c, 'Change of Target', 'Obedience') ? [Object.assign({ do: 'cannot', of: 'the same action', for: 'turn' }, actor(c))] : []) }),
  EndBlockedActionLocked: (v, c) => ({ fx: [{ do: 'cancel', of: 'action' }].concat(is(c, 'Obedience') ? [{ do: 'cannot', of: 'the same action', to: 'actor', for: 'turn' }] : []) }),
  ActionLayer: (v, c) => { const w = Object.keys(v)[0], x = v[w], I = (to, n) => F('intercept', { n, to });
    if (w === 'ReactionBloodCost') return F('cost', { n: x, of: { kind: 'card', words: ['reaction'] }, pay: { blood: x, life: x }, to: { kind: 'minion' }, for: 'action' });
    if (w === 'InterceptMod') return I({ kind: x.younger_than === 0 ? 'ally' : 'minion' }, x.n); if (w === 'InterceptModVampiresBelow') return I({ kind: 'vampire', max: x.capacity - 1 }, x.n); if (w === 'InterceptModWithout') return I({ kind: 'minion', none: x.without.map(d => d === 'FLIGHT' ? { words: ['flight'] } : { disc: d }) }, x.n);
    if (w === 'CorruptedInterceptMod') return I({ kind: 'minion', left: 'with any corruption counters' }, x); if (w === 'MonsterInterceptMod') return I({ kind: 'minion', left: 'monsters' }, x); return { more: true }; },

  // ---- the combat ----
  EndCombat: () => F('ends'),
  CancelBlockCombat: () => F('cancel', { of: 'combat' }),                             // the action stays blocked
  MayCancelCombatIfBlocked: v => { const q = { opt: true, when: 'blocked', if: [{ blocked: true }].concat(v.untitled_blocker ? [{ is: { who: 'blocker', a: { titled: false } } }] : []) }; return { fx: [{ do: 'cancel', of: 'combat', ...q, ...(v.blood ? { pay: { blood: v.blood } } : {}) }].concat(v.unlock ? [{ do: 'unlock', ...q, if: q.if.concat({ text: 'combat is canceled this way' }) }] : []) }; },
  NewRound: () => F('goesOn', { of: 'combat' }),
  CombatEndsAfterStrike: v => F('ends', v.unless_dodged ? { if: [{ text: 'unless this strike is dodged' }] } : {}),
  Maneuver: (v, c) => F('maneuver', { n: 1 }, mate(c)),
  OptionalManeuver: (v, c) => F('maneuver', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  OptionalCloseManeuver: (v, c) => F('maneuver', { n: 1, range: 'close', opt: true }, c.L.when === 'beforeRange' ? { for: 'round' } : {}, mate(c)),
  Press: (v, c) => either(F('press', { n: 1 }, mate(c)), c),
  OptionalPress: (v, c) => F('press', { n: 1 }, c.on === 'play' ? { opt: true } : {}, mate(c)),
  PressThisRound: (v, c) => F('press', { n: 1, opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),   // Form of the Wolf prints "this combat"; the ruling says this round [TOM 19960521] [ANK 20180110]
  ContinuePressThisRound: (v, c) => F('press', { n: 1, press: 'continue', opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),
  EndPressThisRound: (v, c) => F('press', { n: 1, press: 'end', opt: true }, /^(beforeRange|combat)$/.test(c.L.when) ? { for: 'round' } : {}),
  RoundPressByDamage: v => F('press', { n: 1, opt: true, for: 'round' }, v === 'OpposingIfHit' ? { to: 'foe', if: [{ text: "the opposing minion's strike successfully inflicts any damage on this minion this round" }] } : { to: { kind: 'minion', fight: true, left: 'the one who inflicts more damage than the other this round' } }),
  NextRoundManeuver: () => F('maneuver', { n: 1, opt: true, if: [{ text: 'another round of combat occurs' }] }),
  OpposingNoDodgeThisRound: () => F('cannot', { of: 'dodge', to: 'foe', for: 'round' }),
  NoAdditionalStrikesThisRound: v => F('cannot', { of: 'strikes', for: 'round' }, v.opposing ? { to: 'foe' } : {}),   // additional strikes
  FrenzyImmuneThisCombat: () => F('cannot', { of: 'target', from: { kind: 'card', words: ['frenzy'] }, for: 'combat' }),
  FrenzyShield: () => ({ fx: [{ do: 'cannot', of: 'target', from: { kind: 'card', words: ['frenzy'] }, for: 'combat' }, { do: 'cancel', of: 'the effects of frenzy cards already used on this vampire this combat' }] }),
  OpposingRestraint: v => ({ fx: [{ do: 'cannot', of: 'maneuver', range: 'close', to: 'foe', for: 'combat' }, { do: 'cannot', of: 'press', press: 'continue', to: 'foe', for: 'combat' }].concat(v.equipment ? [{ do: 'cannot', of: { kind: 'equipment' }, to: 'foe', for: 'combat' }] : []) }),
  AdditionalStrikes: v => F('strikes', { n: lim(v).n }, lim(v).limited ? { limited: true } : {}),
  AdditionalStrikeWithSource: () => F('strikes', { n: 1, limited: true, opt: true, of: 'this weapon', when: 'more', for: 'round' }),
  AdditionalStrikesEachRound: (v, c) => F('strikes', { n: v, limited: true, when: 'more', for: 'combat' }, mate(c)),   // so many in every round of it
  AggravatedHands: () => F('strike', { kind: 'hand', aggr: true, for: 'round' }),
  AggravatedHandsThisAction: (v, c) => F('strike', { kind: 'hand', aggr: true, for: 'action' }, actor(c)),
  AggravatedHandsThisCombat: () => F('strike', { kind: 'hand', aggr: true, for: 'combat' }),
  WeaponStrikePlus: v => F('strike', { kind: 'weapon', of: 'aim', plus: v }),         // the chosen weapon's own strike, at so much more
  LoadGun: v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], x = typeof v === 'string' ? null : v[w], q = { to: 'foe', when: 'strike', for: 'combat' }, g = { text: 'this minion strikes with this gun' };
    if (w === 'CaselessRounds') return F('strikes', { n: 1, limited: true, opt: true, of: 'this gun', when: 'more', for: 'combat', if: [g] }); if (w === 'AggravatedDamage') return { fx: [{ do: 'damage', n: x.n, aggr: true, ...q, if: [g] }, { do: 'burn', to: { kind: 'equipment', words: ['weapon', 'gun'], left: 'this gun' }, when: 'strike' }] };
    if (w === 'DamageByRange') return { fx: x.close === x.long ? [{ do: 'damage', n: x.close, ...q, if: [g] }] : [{ do: 'damage', n: x.close, ...q, if: [g, { range: 'close' }] }, { do: 'damage', n: x.long, ...q, if: [g, { range: 'long' }] }] }; return { more: true }; },
  HandStrikeDamageThisCombat: v => F('damage', { n: v, of: 'hand strikes', from: 'self', to: 'foe', for: 'combat' }),
  AdditionalStrikeOnly: (v, c) => { const p = inner('Strike', v.kind, c); return p && p.fx ? F('strikes', [].concat(p.fx)[0], { do: 'strikes', n: 1 }, v.limited ? { limited: true } : {}) : { more: true }; },   // "with 1 additional strike: dodge"
  StrikeOnceEachRound: (v, c) => several([inner('Strike', v, c)], { opt: true, when: 'strike', for: 'combat' }),   // "once each round, this vampire can strike: …"
  StrikesNoEffect: v => v.coin ? { more: true } : F('cannot', { of: "be affected by strikes and by retainers' damage", for: 'round' }),   // more: a coin flipped for each strike
  CommittedStrike: (v, c) => { const p = inner('Strike', v, c); return p ? { fx: [].concat(p.fx || [], { do: 'maneuver', n: 1, opt: true, ...(asks(c, 'ManeuverToClose') ? { range: 'close' } : {}) }), ...(p.more ? { more: true } : {}) } : { more: true }; },
  CommitStrike: { none: true },
  UndodgeableStrike: onStrike({ sure: true }),
  AggravatedStrike: onStrike({ aggr: true }),
  FirstStrike: onStrike({ first: true }),
  FirstStrikeThisRound: () => F('strike', { first: true, for: 'round' }),            // no `kind`: every strike
  UndodgeableThisRound: () => F('strike', { sure: true, for: 'round' }),
  ActorNoStrikeThisRound: () => F('cannot', { of: 'strike', for: 'round' }),
  NotAgainstFlight: { if: [{ is: { who: 'foe', a: { none: [{ words: ['flight'] }] } } }] },
  StrikePlusVsAlly: v => F('damage', { n: v, of: 'this strike', to: 'foe', if: [{ is: { who: 'foe', a: { kind: 'ally' } } }] }),
  StrikingWeaponThisRound: v => ({ fx: [].concat(v.n || v.aggravated ? [{ do: 'damage', ...(v.n ? { n: v.n } : {}), ...(v.aggravated ? { aggr: true } : {}), of: "this weapon's strikes", from: 'self', to: 'foe', for: 'round' }] : [], v.hardened ? [{ do: 'cannot', of: "prevent non-aggravated damage from this weapon's strikes, except by equipment or by other strikes", to: 'each', for: 'round' }] : [], v.burn ? [{ do: 'burn', to: { kind: 'equipment', words: ['weapon'], left: 'this weapon' }, when: 'roundEnd' }] : []) }),
  OutOfPlayUntilActionEnd: () => Object.assign(F('cannot', { of: 'use this weapon again', for: 'action' }), { more: true }),   // it is out of play for so long
  UnpreventableStrikeDamage: onStrike({ unpreventable: true }),
  BurnOpposingAllyOnHit: onStrike({ kind: 'burn', of: 'foe' }),
  AggravatedAgainstClan: v => F('damage', { aggr: true, of: 'this strike', to: 'foe', if: [{ is: { who: 'foe', a: { clans: [v] } } }] }),
  RetainerDamageWithStrike: v => F('damage', { n: v.n, ...(v.aggravated ? { aggr: true } : {}), to: { kind: 'retainer', n: 'all', left: v.own ? 'on either combatant' : 'on the opposing minion' } }),
  AimOnHit: v => { const w = typeof v === 'string' ? v : Object.keys(v)[0], hit = [{ landed: true }]; return w === 'NoAdditionalNorPress' ? { fx: [{ do: 'cannot', of: 'strikes', to: 'foe', for: 'round', if: hit }, { do: 'cannot', of: 'press', to: 'foe', for: 'round', if: hit }] } : w === 'StrengthThisAction' ? F('strength', { n: v[w], to: 'foe', for: 'action', if: hit }) : w === 'MayBurnWeapon' ? F('burn', { to: { kind: 'equipment', words: ['weapon'], on: { foe: true } }, opt: true, if: hit }) : w === 'VampireSkipsNextUnlock' ? { fx: NEXT({ to: 'foe', if: [...hit, { is: { who: 'foe', a: { kind: 'vampire' } } }] }) } : { more: true }; },   // more: setting the next range, "may use maneuvers or presses only if they require …"
  FortitudeProofStrike: () => F('cannot', { of: 'prevent with Fortitude', to: 'foe', for: 'strike' }),
  NullifyOpposingWeapons: () => F('damage', { set: 0, of: 'weapons', from: 'foe', for: 'round' }),
  Prevent: (v, c) => F('prevent', { n: v === 255 ? 'all' : v }, mate(c)),
  PreventOnTarget: v => F('prevent', { n: v === 255 ? 'all' : v, to: 'aim' }),
  PreventOnTargetXPlus: v => ({ fx: [{ do: 'prevent', n: 'X', to: 'aim' }].concat(v ? [{ do: 'prevent', n: v, to: 'aim' }] : []) }),
  AggravatedAsNormal: v => Object.assign(F('damage', { of: 'aggravated', aggr: false, to: 'self', for: 'round' }), v && v.lock ? { more: true } : {}),   // "for the remainder of the action if you lock an Aye"
  AggravatedAsNormalThisCombat: () => F('damage', { of: 'aggravated', aggr: false, to: 'self', for: 'combat' }),
  AggravatedToNormal: v => F('damage', { n: v, of: 'aggravated', aggr: false, to: 'self' }),   // so many points of it
  StrikeAggravatedAsNormal: () => F('damage', { of: 'aggravated', aggr: false, from: 'foe', to: 'self', for: 'strike' }),
  PreventNonAggravated: (v, c) => F('prevent', { n: v, aggr: false }, mate(c)),
  PreventStrike: (v, c) => F('prevent', { n: v.n, of: 'strike' }, v.aggravated ? {} : { aggr: false }, mate(c)),
  PreventStrikeAggravated: () => F('prevent', { n: 'all', of: 'strike', aggr: true }),
  PreventStrikeDamage: (v, c) => F('prevent', { n: 'all', of: 'strike' }, mate(c)),
  PreventOpposingStrikesThisRound: (v, c) => F('prevent', { n: 'all', of: 'strike', for: 'round' }, mate(c)),
  PreventThisRound: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'round' }),
  PreventEachRound: v => F('prevent', { n: v, opt: true, when: 'prevent', for: 'combat' }),
  EnvironmentalDamage: v => F('damage', { n: v.n, env: true, to: 'foe', when: 'strike', for: 'combat' }, v.close ? { if: [{ range: 'close' }] } : { ranged: true }),
  DamageAfterResolution: (v, c) => F('damage', { n: v.n, env: true, unpreventable: true, when: 'after' }, v.aggravated ? { aggr: true } : {}, actor(c)),
  DamageAfterCombatIfClose: v => F('damage', { n: v, unpreventable: true, to: 'foe', when: 'combatEnd', if: [{ range: 'close' }] }),
  DamageTarget: v => F('damage', { n: v, to: 'aim' }),
  DamageActing: (v, c) => F('damage', { n: v, to: 'actor' }, is(c, 'Final Loosening') ? { env: true } : {}),
  DamageActingNow: (v, c) => F('damage', { n: v, to: 'actor' }, is(c, 'Crocodile Temple, The') ? { env: true } : {}),
  EnvironmentalDamageThisRound: (v, c) => F('damage', { n: v, to: 'foe', when: 'strike', for: 'round' }, is(c, 'Thoughts Betrayed') ? {} : { env: true, ranged: true }),   // Thoughts Betrayed: "1 additional damage"
  DamageHost: (v, c) => F('damage', { n: v, to: c.host }, is(c, 'Charnas the Imp') ? {} : { ...(is(c, 'Putrefaction') ? {} : { env: true }), unpreventable: true }),
  ControllerChoosesMinionDamaged: v => F('damage', { n: v, unpreventable: true, to: { kind: 'minion', side: 'mine', ready: true } }),   // one of them, chosen by who controls them
  HostDamagesOwnReadyVampire: (v, c) => F('damage', { n: v, ...(is(c, 'Wendell Delburton') ? { unpreventable: true } : {}), to: { kind: 'vampire', side: 'mine', ready: true } }),
  OtherReadyMinionDamaged: (v, c) => F('damage', { n: v, to: { kind: 'minion', side: c.host === 'bearer' ? 'bearer' : 'mine', ready: true, other: true } }, is(c, 'Mind of a Killer') ? { env: true, unpreventable: true } : {}),
  PressDamageIfClose: v => F('damage', { n: v.n, env: true, unpreventable: true, to: 'foe', when: 'press', for: v.each_round ? 'combat' : 'round', if: [{ range: 'close' }].concat(v.vampire_only ? [{ is: { who: 'foe', a: { kind: 'vampire' } } }] : []) }),
  ActingVampireTakesDamage: (v, c) => F('damage', { n: v, ...(is(c, 'Path of Retribution, The', 'Path of the Feral Heart, The') ? {} : { env: true }), unpreventable: true, if: [{ is: { who: isActor(c) ? 'self' : 'actor', a: { kind: 'vampire' } } }] }, actor(c)),
  UnpreventableDamageTarget: v => F('damage', { n: v, unpreventable: true, to: 'aim' }),
  StrikeSelfDamage: v => F('damage', { n: v.n, env: true }, v.aggravated ? { aggr: true } : {}, v.close_only ? { if: [{ range: 'close' }] } : {}),
  BearerDamageOncePerCombat: v => F('damage', { n: v, env: true, lim: { n: 1, per: 'combat' } }),
  OpponentToTorporOrBurned: (v, c) => { const T = { do: 'torpor', to: 'foe' }, B = { do: 'burn', to: 'foe' }; return { fx: asks(c, 'OpponentVampire') ? [T] : asks(c, 'OpponentAlly') ? [B] : [{ ...T, if: [{ is: { who: 'foe', a: { kind: 'vampire' } } }] }, { ...B, if: [{ is: { who: 'foe', a: { kind: 'ally' } } }] }] }; },
  BurnOpponentInsteadOfTorpor: (v, c) => F('burn', { to: 'foe' }, c.L.when === 'leave' ? {} : { if: [{ text: 'they would go to torpor during the resolution of this strike' }] }),
  ImmuneNonAggravated: { holds: { fx: [{ do: 'damage', set: 0, aggr: false, to: 'card' }] } },
  DawnOperation: v => Object.assign(F('damage', { aggr: true, to: { kind: 'vampire', fight: true }, for: 'combat', if: [{ blocked: true }] }), v.cancel ? { more: true } : {}),   // "all damage inflicted on vampires during the resulting combat is aggravated"; more: the blocker may take his attempt back
  ActorTakesAggravated: v => F('damage', { n: v.damage, aggr: true, env: true, unpreventable: true }, v.avoid_for ? { if: [{ text: 'unless they burn ' + v.avoid_for + ' blood' }] } : {}),
  AimExtraDamage: v => ({ fx: [{ do: 'damage', n: v.n, to: 'foe', if: [{ landed: true }] }].concat(v.no_press ? [{ do: 'cannot', of: 'press', to: 'foe', for: 'round', if: [{ landed: true }] }] : []) }),   // of the strike's own kind
  OpposingCombatCardsCost: v => F('cost', { n: v, of: { kind: 'card', words: ['combat'] }, pay: { blood: v }, to: 'foe', for: 'combat' }),

  // ---- the referendum ----
  ActingAbstains: () => F('abstain', { to: 'actor' }),
  BarSectVotesInReferendum: v => F('cannot', { of: 'vote', to: { kind: 'vampire', sects: [v] }, for: 'action' }),
  BloodHuntVotesForDiablerist: v => F('votes', { n: v, if: [{ text: 'in the resulting blood hunt referendum' }] }),
  Abstain: v => ({ fx: [{ do: 'abstain', to: 'aim' }].concat(v.lock ? [{ do: 'lock', to: 'aim' }] : [], v.burn ? [{ do: 'blood', n: -v.burn, to: 'aim' }] : []) }),
  CancelReferendum: (v, c) => ({ fx: [{ do: 'cancel', of: 'referendum' }].concat(v.unlock_acting ? [{ do: 'unlock', to: 'actor' }] : [], is(c, 'T.J.') ? [] : [{ do: 'put', of: 'the political action card that called it', to: 'hand' }], v.forbid_repeat ? [{ do: 'cannot', of: 'the same political action', to: { kind: 'minion', side: 'actor' }, for: 'turn' }] : []) }),   // T.J. does not print that the card comes back
  FailReferendum: () => F('cancel', { of: 'referendum' }),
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
  ChangeTargetVotes: { more: true },
  CloseEachRoundIfBlocked: () => F('range', { range: 'close', for: 'combat', if: [{ blocked: true }] }),
  CastTargetVotes: { more: true },
  StealTargetTitle: (v, c) => ({ fx: [{ do: 'is', a: { titled: false }, to: it(c) }, { do: 'is', a: { titles: ['prince'], left: 'the title that was stolen' } }] }),
  RockPaperScissors: { more: true },
  BecomesWeapon: (v, c) => ({ holds: turns({ kind: 'equipment', words: is(c, 'Zip Gun') ? ['weapon', 'gun'] : is(c, 'Molotov Cocktail') ? ['weapon'] : ['melee weapon'] }) }),
  ActsWhenRecruited: { more: true },
  CancelableByDiscardingCombat: v => ({ use: { who: { is: 'minion', foe: true }, when: 'asPlayed', price: { discard: v, discardOf: { kind: 'card', words: ['combat'] } }, fx: [{ do: 'cancel', of: 'card' }] } }),
  NextRoundClose: () => F('range', { range: 'close', if: [{ text: 'another round of combat occurs' }] }),
  MandatoryAction: (v, c) => F('must', { of: beside(c, 'EnterCombatWithTarget') ? 'rush' : c.L.act }, is(c, 'Cry Wolf') ? {} : { if: [{ text: 'they do not have to hunt' }] }),   // "unless they must hunt"
  GrantDiscardAction: v => ({ fx: [{ do: 'dpa', n: 1, to: 'me' }].concat(v.unlock_anarch ? { do: 'unlock', to: { kind: 'vampire', side: 'mine', ready: true, sects: ['Anarch'] }, opt: true, if: [{ text: 'you use that discard phase action to discard a card requiring an Anarch or making a vampire Anarch' }] } : []) }),
  GainMasterPhaseAction: () => F('mpa', { n: 1, to: 'me' }),
  CanceledGetsMasterAction: () => F('mpa', { n: 1, to: { kind: 'seat', left: 'whose card was canceled' } }),
  GainTransfers: v => F('transfers', { n: v, to: 'me' }),
  SetRange: (v, c) => { const m = raw(c), of = x => JSON.stringify([x.effects, x.requires]), o = v === 'Close' ? 'Long' : 'Close'; return F('range', (c.def.modes || []).concat(c.def.abilities || []).some(x => x !== m && of(x) === of(m).replace('{"SetRange":"' + v + '"}', '{"SetRange":"' + o + '"}')) ? {} : { range: v.toLowerCase() }); },   // two of theirs that differ in the range alone: the player chooses
  BleedPoolCap: v => F('bleed', { max: v }),                                          // "if more than 1 pool is bled with this action, ignore the excess"
  TargetBecomesSect: becomes(v => ({ sects: [v] }), 'aim'),
  TargetBecomesRedList: becomes({ words: ['Red List'] }, 'aim'),
  ActorBecomesSect: becomes(v => ({ sects: [v] })),
  TargetLosesTitle: becomes({ titled: false }, 'aim'),
  PlayableFromStore: v => ({ holds: { fx: [{ do: 'play', of: { kind: 'card' }, from: 'card', to: v ? { kind: 'vampire', side: 'mine', clans: [v] } : 'me' }] } }),

  // ---- wrappers: what stands inside is read by its own table (words-holds.js). A word missing there is counted there, and the wrapper only says that it is not whole ----
  Layer: (v, c) => inner('Layer', v, c) || { more: true },
  Strike: (v, c) => inner('Strike', v, c) || { more: true },
  If: (v, c) => several(each(v.then, c), { if: defs().conds(v.requires, c, v.on === 'Acting' ? 'actor' : 'self') }),
  IfBleedSuccessful: (v, c) => { const p = several(each(v, c), { when: 'resolve', if: [{ success: true }] }), a = c.L.aim;   // who gets the blood is chosen only if the bleed succeeds: not an aim of the line (part A 3.6)
    if (a && a.where === 'uncontrolled' && p.fx){ p.fx = p.fx.map(e => e.to === 'aim' ? Object.assign({}, e, { to: a }) : e); delete c.L.aim; } return p; },
  IfBlocks: (v, c) => several([inner('BlockRider', v, c)], { if: [/ActingMinion|OtherOwnMinion|ActingCandidate/.test(c.actor) ? { blocked: true } : { blockedBy: 'self' }] }),      // 'If this action is blocked, …' of a modifier; 'If this vampire blocks, …' of a reaction
  BlockedCombatRider: (v, c) => { const p = several([inner('BlockRider', v, c)], { for: 'combat' }); if (p.fx) p.fx = p.fx.map(e => e.to ? e : Object.assign({}, e, { to: c.host })); return p; },   // a rider on the minion's own blocks: nobody uses it, so it names him
  InResultingCombat: (v, c) => several([inner('BlockRider', v, c)], { for: 'combat' }),                                                                                             // the combat this action begins
  ActorLasting: (v, c) => { const p = lasting([inner('Lasting', v[0], c)], { for: LAST(v[1]) }); return c.actor === 'ForOwnCombatant' && c.L.aim ? onto('aim', p) : p; },
  TargetLasting: (v, c) => onto('aim', lasting([inner('Lasting', v[0], c)], { for: LAST(v[1]) })),
  CallReferendum: (v, c) => { const T = [].concat(v.terms || []).map(x => inner('Term', x, c)), E = v.effect == null ? {} : inner('RefEffect', v.effect, c), out = several([E], { when: 'counted', if: [{ passed: true }] }), terms = Object.assign({}, ...T.filter(Boolean).map(x => x.terms || {})); if (Object.keys(terms).length) out.terms = terms;
    if (E && E.goes) out.goes = E.goes; if (T.some(x => !x || x.more) || (v.grants || []).length || v.non_anarch_titles_minus || v.titled_minus || v.edge_bonus || v.only_sect) out.more = true; return out; },
};
/* the words that one card alone has: words-fx-one.js, the same rows, written with the same helpers */
const TOOLS = { F, RANDOM, unit, is, words, pick, NEXT, discs, inner, raw, host, actor, from, mate, phase, SEAT, voters, several, lasting, LAST, onto, each, onStrike, cards, turns, places };
module.exports = { Effect: Object.assign({}, require('./words-fx-one.js')(TOOLS), Effect) };
