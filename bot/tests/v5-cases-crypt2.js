'use strict';
/* The V5 card bench: the rest of the vampires' own texts, and the cards the first pass gave no case of its own. */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf, crypt, loves, DEATH, POWER, CAINE } = require('../test-v5-cards.js');
const lib = (name, blood, o) => Object.assign({ name, blood }, o || {}), V = (name, blood, o) => Object.assign({ name, blood }, o || {});
const has = (e, d) => d === d.toUpperCase() ? (e.disc.sup || []).includes(d.toLowerCase()) : (e.disc.all || []).includes(d), poolOf = (r, st) => r.seats[st - 1].pool;
const plain = e => !(e.fx && Object.keys(e.fx).length);
const N = s => Object.keys(FX.crypt).filter(k => k === s || k.startsWith(s + ' (G') || k.startsWith(s + ',')).sort((a, b) => (/D-150/.test(FX.crypt[b].note || '')) - (/D-150/.test(FX.crypt[a].note || '')))[0] || (() => { throw new Error('no vampire ' + s); })();
const re = (a, n, b) => new RegExp(a + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (b || ''));
const mustBlock = (st, who) => bots => { const b = bots[st - 1], d = b.decide.bind(b); b.decide = (q, c) => { const x = d(q, c); return q === 'block-as-target' && !x.block && c.blockAllowed !== false ? Object.assign({}, x, { block: true, bounce: false, why: 'the test: blocks' }) : x; }; };
const D0 = pv({ disc: 'dom', exact: true, minCap: 5, without: ['cel', 'pot', 'for', 'aus'] });
const both = (...fs) => (bots, bridge) => fs.forEach(f => f(bots, bridge));
const act = (v, o, prey, rest) => Object.assign({ acting: 1, seats: [Object.assign(seat('Hanna', 30, (o || {}).hand || [], [v].concat((o || {}).more || [])), (o || {}).seat || {}, (o || {}).board ? { board: o.board } : {}), prey || seat('Viktor', 20, [], []), IDLE] }, rest || {});
const bleeds = n => new RegExp(' bleeds for ' + n + '\\.');
const fist = pv({ disc: 'pot', minCap: 5, without: ['cel', 'aus', 'obf', 'dom', 'ani', 'for', 'pro'] }), meek = pv({ disc: 'pre', exact: true, minCap: 4, without: ['cel', 'pot', 'for'] });

{ const A = N('Algirdas, The Solar Prophet');
  add(A, 'a strike card costs an opposing younger vampire 1 blood more', act(V(A, 2), {}, seat('Viktor', 3, ['Soulgrinder'], [V(N('Loyiso, The Ruthless'), 4)]), { setup: mustBlock(2) }), [[2, /strikes with Soulgrinder for 3\.$/]], { check: r => bloodOf(r, 2, N('Loyiso, The Ruthless')) === 2 || 'blood ' + bloodOf(r, 2, N('Loyiso, The Ruthless')) }); }
{ const A = N('Anxo Vilela');
  add(A, '+1 strength while I have the Edge', act(V(A, 5), { seat: { edge: true } }, seat('Viktor', 5, [], [V(meek, 4)]), { setup: mustBlock(2) }), [[1, /strikes with hands for 2\.$/]]);
  add(A, 'none without it', act(V(A, 5), {}, seat('Viktor', 5, [], [V(meek, 4)]), { setup: mustBlock(2) }), [[1, /strikes \(hands\) for 1\.$/]]); }
{ const A = N('Faruq Abd al-Qadir');
  add(A, 'corrupted minions cannot end the combat', act(V(A, 5), {}, seat('Viktor', 5, ['Majesty'], [V(pv({ disc: 'PRE', minCap: 5, without: ['cel', 'pot', 'for'] }), 1, { counters: ['corruption (Hanna)'] })]), { setup: mustBlock(2) }), [[1, /strikes with hands for 2\.$/]], { not: [[2, /combat ends/i]] });
  add(A, 'without a counter they can', act(V(A, 5), {}, seat('Viktor', 5, ['Majesty'], [V(pv({ disc: 'PRE', minCap: 5, without: ['cel', 'pot', 'for'] }), 1)]), { setup: mustBlock(2) }), [[2, /combat ends/i]]); }
{ const A = N('Tommaso Sforza');
  add(A, 'ends the combat of my zombie before range for 1 blood', act(V(A, 5, { locked: true }), { board: [lib('Gravebound Drone', 1)] }, seat('Viktor', 3, [], [V(fist, 5)]), { setup: mustBlock(2) }), [[1, re('^', A, ' burns 1 blood before range\\.$')], [1, re('^Combat ends — ', A)]], { check: r => ((card1(r, 1, 'Gravebound Drone') || {}).zone === 'ready' && bloodOf(r, 1, A) === 4) || 'the zombie or the price' }); }
{ const A = N('Marchesa Liliana');
  add(A, 'seven cards of my ash heap for +1 bleed', act(V(A, 6), { board: ['Dodge', 'Majesty', 'Blood Doll', 'Dodge', 'Majesty', 'Blood Doll', 'Dodge', 'Dodge'].map(n => ({ name: n, zone: 'ash' })) }), [[1, /adds \+1 bleed \(= 3\)/]], { check: r => (poolOf(r, 2) === 17 && r.seats[0].board.filter(c => c.zone === 'ash').length <= 1) || 'pool ' + poolOf(r, 2) + ', ash ' + r.seats[0].board.filter(c => c.zone === 'ash').length }); }
{ const A = N("Abderrahim, Death's Hand");
  add(A, '1 blood gives my ally +1 stealth', act(V(A, 6, { locked: true }), { board: [lib('Gravebound Drone', 2)] }, seat('Viktor', 1, [], [V(pv({ disc: 'aus', minCap: 4 }), 4)])), [[1, re('^Gravebound Drone burns 1 blood of ', A, ': \\+1 stealth\\.$')]], { check: r => bloodOf(r, 1, A) === 5 || 'blood ' + bloodOf(r, 1, A) }); }

/* ---- the cards the first pass left without a case of their own ---- */
const cInf = crypt(e => e.path === CAINE && ((has(e, 'pot') && !has(e, 'POT') && !has(e, 'tha')) || (has(e, 'tha') && !has(e, 'THA') && !has(e, 'pot')))), cSup = crypt(e => e.path === CAINE && (has(e, 'POT') || has(e, 'THA')));
const Fpot = pv({ disc: 'pot', exact: true, minCap: 4, without: ['cel', 'dom'] }), Fsup = pv({ disc: 'POT', minCap: 4, without: ['cel', 'dom'] }), tough = pv({ disc: 'for', minCap: 4, without: ['cel', 'pot'] });
add('Soulgrinder', '[pot] a hand strike at +2', act(V(cInf, 5), { hand: ['Soulgrinder'] }, seat('Viktor', 5, [], [V(meek, 2)]), { setup: mustBlock(2) }), [[1, /strikes with Soulgrinder for 3\.$/]], { check: r => card1(r, 2, meek).zone === 'torpor' || 'zone ' + card1(r, 2, meek).zone });
add('Soulgrinder', '[POT] Fortitude prevents nothing of it', act(V(cSup, 5), { hand: ['Soulgrinder'] }, seat('Viktor', 5, ['Hidden Strength'], [V(tough, 2)]), { setup: mustBlock(2) }), [[1, /strikes with Soulgrinder for 3\.$/]], { not: [[2, /plays Hidden Strength/]] });
add('Soulgrinder', 'at inferior Fortitude prevents', act(V(cInf, 5), { hand: ['Soulgrinder'] }, seat('Viktor', 5, ['Hidden Strength'], [V(tough, 2)]), { setup: mustBlock(2) }), [[1, /strikes with Soulgrinder for 3\.$/], [2, /plays Hidden Strength/]]);

{ const A = N('Dominica'), S = N('Sakhar'), E = N('Eulogio Sánchez de los Reyes'), knows = o => bots => { bots[0]._remainingLibrary = () => Object.assign({}, o); }, wants = op => bots => { const b = bots[0], f = b._caScore.bind(b); b._caScore = a => f(a) + (a.op === op ? 20 : 0); };
  add(A, 'finds a master archetype', act(V(A, 3), { hand: ['Soulgrinder'], seat: { lib: ['Dodge', 'Majesty', 'Perfectionist', 'Dodge'] } }, null, { setup: both(wants('search'), knows({ Dodge: 2, Majesty: 1, Perfectionist: 1 })) }), [[1, /reveals Perfectionist from the library and moves it to the hand\.$/]], { check: r => r.seats[0].hand.includes('Perfectionist') || r.seats[0].hand.join(', ') });
  add(S, 'finds an equipment', act(V(S, 5), { hand: ['Soulgrinder'], seat: { lib: ['Dodge', 'Ivory Bow', 'Majesty', 'Dodge'] } }, null, { setup: both(wants('search'), knows({ Dodge: 2, 'Ivory Bow': 1, Majesty: 1 })) }), [[1, /reveals Ivory Bow from the library and moves it to the hand\.$/]], { check: r => r.seats[0].hand.includes('Ivory Bow') || r.seats[0].hand.join(', ') });
  add(E, 'orders the top five and unlocks', act(V(E, 6), { seat: { lib: ['Dodge', 'Majesty', 'Blood Doll', 'Dodge', 'Govern the Unaligned', 'Dodge'] } }, null, { setup: wants('reorder') }), [[1, /uses Eulogio .* reorders the top 5 cards/], [1, re('^', E, ' unlocks\\.$')], [1, bleeds(1)]], { check: r => (r.lines.filter(l => l.tier === 'log' && /uses Eulogio/.test(l.txt)).length === 1 && bloodOf(r, 1, E) === 5) || 'once a turn, 1 blood' }); }
{ const A = N('Gathii');
  add(A, 'the top card of my library gives +1 stealth', act(V(A, 4), { seat: { lib: ['Dodge', 'Dodge'] } }, seat('Viktor', 1, [], [V(pv({ minCap: 4, without: ['aus'] }), 4)])), [[1, /reveals Dodge from the top of the library: \+1 stealth\.$/]], { check: r => r.seats[1].out || poolOf(r, 2) <= 0 || 'pool ' + poolOf(r, 2) });
  add(A, 'a master there costs 1 blood', act(V(A, 4), { seat: { lib: ['Blood Doll', 'Dodge'] } }, seat('Viktor', 1, [], [V(pv({ minCap: 4, without: ['aus'] }), 4)])), [[1, /reveals Blood Doll from the top of the library and burns 1 blood\.$/]], { check: r => bloodOf(r, 1, A) === 2 || 'blood ' + bloodOf(r, 1, A) }); }
{ const A = N('Khin Aye'), H = ['Dodge', 'Dodge', 'Dodge', 'Dodge', 'Dodge', 'Dodge', 'Dodge'], L = { lib: ['Majesty', 'Majesty', 'Majesty', 'Majesty'] }, pr = seat('Lisa', 30, [], [V(meek, 3, { locked: true }), V(tough, 3, { locked: true })]);
  add(A, '+1 hand size while my predator has more ready minions', { acting: 1, seats: [Object.assign(seat('Hanna', 30, H, [V(A, 5)]), L), seat('Viktor', 20, [], []), pr] }, [], { check: r => r.seats[0].hand.length === 8 || 'hand ' + r.seats[0].hand.length });
  add(A, 'seven otherwise', { acting: 1, seats: [Object.assign(seat('Hanna', 30, H, [V(A, 5)]), L), seat('Viktor', 20, [], []), IDLE] }, [], { check: r => r.seats[0].hand.length === 7 || 'hand ' + r.seats[0].hand.length }); }

/* ---- a card in play passed on, a block's price, an unlock after an action ---- */
const animal = Object.keys(FX.lib).find(n => { const e = FX.lib[n]; return (e.t || []).includes('retainer') && ((e.body || {}).kinds || []).includes('animal'); });
{ const A = N('Luciano Carvalho'), B = pv({ disc: 'ANI', minCap: 5 });
  add(A, 'moves an animal retainer in my discard phase', act(V(A, 1), { more: [V(B, 0, { torpor: true })], board: [{ name: animal, blood: 1, on: B }] }), [], { check: r => { const c = card1(r, 1, animal), n = (c || {}).on; return n === A || 'on ' + n; } }); }
{ const A = N('Parijat, the Dark Oracle');
  add(A, "a minion burns its library's top card to try to block my zombie", act(V(A, 5, { locked: true }), { board: [lib('Gravebound Drone', 2)] }, seat('Viktor', 3, [], [V(meek, 3)], { lib: ['Dodge', 'Majesty', 'Dodge'] }), { setup: mustBlock(2) }), [[1, re('^', A, ' — minions burn the top card of their library to attempt to block this action\\.$')], [2, /^Viktor burns Dodge from the top of the library \(Parijat/]]); }
{ const A = N('Sakura, The Merciless');
  add(A, '1 blood unlocks after a Path of Death action', act(V(A, 6), { hand: ['Gravebound Drone'] }, null, { setup: loves('Gravebound Drone') }), [[1, re('^', A, ' unlocks — .* \\(1 blood\\)\\.$')]], { check: r => bloodOf(r, 1, A) === 3 || 'blood ' + bloodOf(r, 1, A) }); }
{ const A = N('Aaradhya, The Callous Tyrant');
  add(A, 'unlocks after a referendum', act(V(A, 8), { hand: ['Kine Resources Contested'] }), [[1, /^Referendum passes/], [1, re('^', A, ' unlocks — ')], [1, bleeds(2)]]); }
{ const A = N('Sreelekha');
  add(A, 'a second discard phase action', act(V(A, 5), { hand: ['Soulgrinder', 'Soulgrinder', 'Soulgrinder', 'Soulgrinder', 'Dodge', 'Dodge', 'Dodge'], seat: { lib: ['Majesty', 'Majesty', 'Majesty', 'Majesty'] } }), [], { check: r => r.lines.filter(l => l.tier === 'log' && /^Hanna discards Soulgrinder\.$/.test(l.txt)).length === 2 || 'not two discards' }); }
{ const A = N('Věnceslava, The Implacable');
  add(A, '1 pool after a referendum my prey paid for', act(V(A, 7), { hand: ['Kine Resources Contested'] }), [[1, /^Referendum passes/], [1, /Hanna gains 1 pool\.$/]], { check: r => poolOf(r, 1) === 31 || 'pool ' + poolOf(r, 1) }); }

/* ---- combat and gear ---- */
{ const R = crypt(e => e.path === CAINE && (has(e, 'ANI') || has(e, 'POT'))), H = ['Rage of Apedemak', 'Dodge', 'Dodge', 'Dodge', 'Dodge', 'Dodge', 'Dodge'];
  add('Rage of Apedemak', '+1 hand size this combat, seven again after it', act(V(R, 5), { hand: H, seat: { lib: ['Majesty', 'Majesty', 'Majesty', 'Majesty'] } }, seat('Viktor', 5, [], [V(meek, 3)]), { setup: mustBlock(2) }), [[1, /gets \+2 damage on its hand strikes this combat — Rage of Apedemak/], [1, /^Hanna discards Majesty \(hand size\)\.$/]], { check: r => r.seats[0].hand.length === 7 || 'hand ' + r.seats[0].hand.length }); }
{ const A = crypt(e => e.sect === 'Anarch' && has(e, 'pot') && !has(e, 'cel') && plain(e)), C = crypt(e => e.sect === 'Anarch' && has(e, 'cel') && !has(e, 'pot') && !has(e, 'ani') && plain(e));
  add('Dust Up', '[pot] a hand strike at +2', act(V(A, 4), { hand: ['Dust Up'] }, seat('Viktor', 5, [], [V(meek, 2)]), { setup: mustBlock(2) }), [[1, /strikes with Dust Up for 3\.$/]]);
  add('Dust Up', '[cel] a dodge and an additional strike', act(V(C, 2), { hand: ['Dust Up'] }, seat('Viktor', 5, [], [V(fist, 5)]), { setup: mustBlock(2) }), [[1, /strikes: Dust Up — no damage either way/], [1, /gets an additional strike\.$/]], { check: r => bloodOf(r, 1, C) === 2 || 'blood ' + bloodOf(r, 1, C) }); }
{ const A = pv({ disc: 'tha', exact: true, minCap: 4 }), S = pv({ disc: 'THA', minCap: 4 });
  add('Rego Motum', '[tha] prevents 2', act(V(A, 3), { hand: ['Rego Motum'] }, seat('Viktor', 5, ['Roundhouse'], [V(fist, 5)]), { setup: mustBlock(2) }), [[1, /plays Rego Motum: prevents 2 damage\.$/]], { check: r => bloodOf(r, 1, A) === 0 || 'blood ' + bloodOf(r, 1, A) });
  add('Rego Motum', '[THA] prevents 4', act(V(S, 3), { hand: ['Rego Motum'] }, seat('Viktor', 5, ['Roundhouse'], [V(fist, 5)]), { setup: mustBlock(2) }), [[1, /plays Rego Motum: prevents 4 damage\.$/]], { check: r => bloodOf(r, 1, S) === 2 || 'blood ' + bloodOf(r, 1, S) });
  add('Kevlar Vest', 'prevents 1 damage once each combat', act(V(meek, 3), { board: [{ name: 'Kevlar Vest', on: meek }] }, seat('Viktor', 5, [], [V(fist, 5)]), { setup: mustBlock(2) }), [[1, /equipment prevents 1 \(once this combat\)/]], { check: r => bloodOf(r, 1, meek) === 3 || 'blood ' + bloodOf(r, 1, meek) }); }

/* ---- the sweep register's entries this round answered (docs/SWEEP-REGISTER.md) ---- */
{ const B = pv({ disc: 'POT', minCap: 6 });
  add('Preternatural Strength', 'on a vampire another card already makes stronger (8.9)', act(V(B, 5), { hand: ['Preternatural Strength'], board: [{ name: "Saulot's Avenging Fist", on: B }] }), [[1, /Preternatural Strength/]], { check: r => (card1(r, 1, 'Preternatural Strength') || {}).zone === 'ready' || 'zone ' + (card1(r, 1, 'Preternatural Strength') || {}).zone }); }
{ const P = crypt(e => has(e, 'pro') && has(e, 'POT') && !has(e, 'cel'));
  add('Blood Doll', 'leaves with my vampire burned in my own combat (10.15)', act(V(meek, 1), { board: [{ name: 'Blood Doll', on: meek }] }, seat('Viktor', 1, ['Torn Signpost', 'Claws of the Dead'], [V(P, 6)]), { setup: both(mustBlock(2), bots => { const b = bots[0], d = b.decide.bind(b); b.decide = (q, c) => q === 'hunt-or-bleed' ? { hunt: false, why: 'the test' } : d(q, c); }) }), [], { check: r => ((card1(r, 1, meek) || {}).zone === 'burned' && (card1(r, 1, 'Blood Doll') || {}).zone === 'ash') || 'the vampire ' + (card1(r, 1, meek) || {}).zone + ', the doll ' + (card1(r, 1, 'Blood Doll') || {}).zone }); }
{ const R = crypt(e => e.path === CAINE && has(e, 'THA') && (has(e, 'ANI') || has(e, 'POT')));
  add('Soul Burn', 'strikes at its superior level when the hands deal less', act(V(R, 5), { hand: ['Soul Burn'] }, seat('Viktor', 5, [], [V(meek, 4)]), { setup: mustBlock(2) }), [[1, /strikes with Soul Burn/]]);
  add('Soul Burn', 'stays in hand when the pumped hands deal more (13.4)', act(V(R, 5), { hand: ['Rage of Apedemak', 'Soul Burn'] }, seat('Viktor', 5, [], [V(meek, 2)]), { setup: mustBlock(2) }), [[1, /strikes with hands for 3\.$/]], { not: [[1, /strikes with Soul Burn/]] }); }
{ const v = pv({ minCap: 4, without: ['pot', 'cel'] });
  add('Dodge', "played against a fist the opponent has just pumped (4.19)", act(V(v, 2), { hand: ['Dodge'] }, seat('Viktor', 5, ['Torn Signpost'], [V(pv({ disc: 'POT', minCap: 5, without: ['cel'] }), 5)]), { setup: both(mustBlock(2), b => { b[0].oppCombat = () => 0.2; }) }), [[2, /gets a strength of 3 this combat/], [1, /strikes: Dodge/]]); }
const big = crypt((e, n) => !(e.fx && Object.keys(e.fx).length) && e.cap === 8 && n !== meek);   // a second vampire it could go on
let px = null;
add('Pentex™ Subversion', 'played when none is in play', act(V(D0, 5), { hand: ['Pentex™ Subversion'] }, seat('Viktor', 20, [], [V(meek, 4), V(big, 7)])), [[1, /plays Pentex™ Subversion/]]);
add('Pentex™ Subversion', 'one card with the other spelling in play (6.2)', act(V(D0, 5), { hand: ['Pentex™ Subversion'] }, seat('Viktor', 20, [], [V(meek, 4), V(big, 7)], { board: [{ name: 'Pentex(TM) Subversion', on: meek }] }), { setup: b => { px = b[0]; } }), [], { not: [[1, /Pentex/]], check: () => px._uniqueInPlay('Pentex™ Subversion') === true || 'the other spelling is not seen as the same unique card' });
