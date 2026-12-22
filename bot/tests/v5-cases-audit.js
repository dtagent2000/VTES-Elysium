'use strict';
/* The V5 card bench: the second halves the text audit of 22 Dec 2026 found missing or misread (five readers, 308 cards). */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf, everOn, loves, crypt, DEATH, CAINE, CATHARI } = require('../test-v5-cards.js');
const lib = (name, blood, o) => Object.assign({ name, blood }, o || {}), V = (name, blood, o) => Object.assign({ name, blood }, o || {});
const has = (e, d) => d === d.toUpperCase() ? (e.disc.sup || []).includes(d.toLowerCase()) : (e.disc.all || []).includes(d);
const plain = e => !(e.fx && Object.keys(e.fx).length), poolOf = (r, st) => r.seats[st - 1].pool, q = n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const D = pv({ disc: 'dom', exact: true, minCap: 5, without: ['cel', 'pot', 'for', 'aus'] }), ob = pv({ disc: 'obf', exact: true, minCap: 4, without: ['dom', 'pre'] }), sn = pv({ disc: 'aus', exact: true, minCap: 4, without: ['dom', 'pot', 'cel'] });
const says = (st, q0, o) => bots => { const b = bots[st - 1], d = b.decide.bind(b); b.decide = (k, c) => k === q0 ? Object.assign({}, d(k, c), o, { why: 'the test' }) : d(k, c); };
const mustBlock = st => bots => { const b = bots[st - 1], d = b.decide.bind(b); b.decide = (k, c) => { const x = d(k, c); return k === 'block-as-target' && !x.block && c.blockAllowed !== false ? Object.assign({}, x, { block: true, bounce: false, why: 'the test: blocks' }) : x; }; };
const noBlock = (...st) => bots => st.forEach(i => { const b = bots[i - 1], d = b.decide.bind(b); b._bareBlockers = () => []; b._bestInterceptFor = () => null; b.decide = (k, c) => { const r = d(k, c); return k === 'block-as-target' && r.block ? Object.assign({}, r, { block: false }) : r; }; });
const both = (...f) => bots => f.forEach(x => x(bots)), stakes = n => bots => { bots[0]._annStakes = () => n; };
const act = (v, o, prey, rest) => Object.assign({ acting: 1, seats: [seat('Hanna', 30, (o || {}).hand || [], [v].concat((o || {}).more || []), (o || {}).board ? { board: o.board } : {}), prey || seat('Viktor', 20, [], []), (o || {}).third || IDLE] }, rest || {});

/* ---- bounces ---- */
{ const S = crypt(e => has(e, 'DOM') && plain(e) && e.cap >= 5), s = crypt(e => has(e, 'dom') && !has(e, 'DOM') && plain(e) && e.cap <= 4), A = crypt(e => has(e, 'AUS') && plain(e) && e.cap >= 5 && !has(e, 'dom'));
  add('Deflection', '[DOM] does not lock the vampire', act(V(D, 5), { hand: ['Govern the Unaligned'] }, seat('Viktor', 20, ['Deflection'], [V(S, 4)]), { setup: noBlock(2) }), [[2, /plays Deflection/]], { check: r => (card1(r, 2, S) || {}).locked === false || 'locked' });
  add('Redirection', '[dom] not against an older vampire', act(V(D, 5), { hand: ['Govern the Unaligned'] }, seat('Viktor', 20, ['Redirection'], [V(s, 3)]), { setup: noBlock(2) }), [], { not: [[2, /plays Redirection/]] });
  add('Redirection', '[DOM] an older one too', act(V(D, 5), { hand: ['Govern the Unaligned'] }, seat('Viktor', 20, ['Redirection'], [V(S, 4)]), { setup: noBlock(2) }), [[2, /plays Redirection/]]);
  add("My Enemy's Enemy", "[AUS] sends my predator's bleed to my predator's predator", act(V(D, 5), { hand: ['Govern the Unaligned'] }, seat('Viktor', 20, ["My Enemy's Enemy"], [V(A, 4)]), { setup: noBlock(2) }), [[2, /plays My Enemy's Enemy: the bleed is redirected to Lisa\.$/]]); }

/* ---- combat ---- */
{ const P = crypt(e => has(e, 'pot') && has(e, 'pre') && has(e, 'POT') && has(e, 'PRE') && plain(e) && e.cap >= 6);
  add('Show of Force', '[POT][PRE] +2 strength in the combat when it is blocked', act(V(P, 6), { hand: ['Show of Force'] }, seat('Viktor', 3, [], [V(sn, 4)]), { setup: mustBlock(2) }), [[1, /: \+2 strength this combat \(Show of Force\)\.$/], [1, /for 3/]]);
  const PR = crypt(e => has(e, 'PRE') && plain(e) && e.cap >= 5 && !has(e, 'pot') && !has(e, 'cel'));
  add('Catatonic Fear', '[PRE] 1 unpreventable damage after the combat', act(V(PR, 5), { hand: ['Catatonic Fear'] }, seat('Viktor', 1, [], [V(sn, 4)]), { setup: says(1, 'combat-end', { end: true }) }), [[1, /\(Catatonic Fear\): Viktor's .+ takes 1 unpreventable damage\.$/]], { check: r => bloodOf(r, 2, sn) === 3 || 'blood ' + bloodOf(r, 2, sn) });
  const C = crypt(e => has(e, 'PRE') && e.path === CATHARI && e.cap >= 5 && !(e.fx && e.fx.blockToll));
  add('Kiss of Cathari', '[PRE] stuns the opposing minion', act(V(C, 5), { hand: ['Kiss of Cathari'] }, seat('Viktor', 1, [], [V(sn, 4)]), { setup: both(says(1, 'combat-end', { end: true }), mustBlock(2)) }), [[1, /\(Kiss of Cathari\): Viktor's .+ is stunned\.$/], [2, /is stunned \(Kiss of Cathari\)/]]);
  const O = crypt(e => has(e, 'OBL') && plain(e) && e.cap >= 5 && !has(e, 'pot'));
  add('Pass Through Shadow', '[OBL] goes on the vampire', act(V(O, 5), { hand: ['Pass Through Shadow'] }, seat('Viktor', 1, [], [V(sn, 4)]), { setup: says(1, 'combat-end', { end: true }) }), [[1, /^Pass Through Shadow is put on /]], { check: r => (card1(r, 1, 'Pass Through Shadow') || {}).zone === 'ready' || 'zone ' + (card1(r, 1, 'Pass Through Shadow') || {}).zone });
  add('Pass Through Shadow', 'is burned for +1 stealth', act(V(O, 5), { board: [{ name: 'Pass Through Shadow', on: O, at: 'OBL' }] }, seat('Viktor', 1, [], [V(D, 4)])), [[1, /burns Pass Through Shadow: \+1 stealth\.$/]]); }
{ const G = crypt(e => has(e, 'ANI') && has(e, 'PRO') && plain(e) && e.cap >= 5 && !has(e, 'pot'));
  add("Bear's Skin", '[ANI][PRO] +1 strength and 1 damage prevented', act(V(G, 5), { hand: ["Bear's Skin"] }, seat('Viktor', 1, [], [V(sn, 4)]), { setup: mustBlock(2) }), [[1, /plays Bear's Skin/], [1, /prevents 1 damage \(Bear's Skin\)/], [1, /for 2/]], { check: r => bloodOf(r, 1, G) === 5 || 'blood ' + bloodOf(r, 1, G) }); }
{ const Z = crypt(e => has(e, 'DOM') && has(e, 'PRO') && e.cap >= 6 && !(e.fx && e.fx.blockedCost));
  add('Obedient Flesh', '[DOM][PRO] this round: +1 strength, a maneuver, 1 damage prevented', act(V(Z, 6), { hand: ['Obedient Flesh'] }, seat('Viktor', 1, [], [V(sn, 4)]), { setup: bots => { mustBlock(2)(bots); bots[0]._wantLong = () => ({ long: false, why: 'the test' }); bots[0]._bestStealthFor = () => null; } }), [[1, /plays Obedient Flesh/], [1, /prevents 1 damage \(Obedient Flesh\)/]]); }
{ const K = crypt(e => has(e, 'OBF') && e.path === CAINE && plain(e) && e.cap >= 4 && !has(e, 'pot')) ;
  add('Dance with the Devil', '[OBF] 1 blood gives another maneuver to close', act(V(D, 5), {}, seat('Viktor', 1, ['Dance with the Devil'], [V(K, 4)]), { setup: bots => { bots[0].board.filter(c => c.kind === 'crypt').forEach(v => { const g = { id: 'gun1', name: 'Ivory Bow', kind: 'lib', zone: 'ready', locked: false, blood: 0, x: 40, y: 40, host: v.id }; bots[0].board.push(g); v.attached = ['gun1']; }); bots[0]._bestManeuverFor = (f => (v, d) => { if(d === 'close') return null; bots[0]._tmv = (bots[0]._tmv | 0) + 1; return bots[0]._tmv <= 4 ? { idx: -1, name: 'the test', n: 1, cost: null, fromEquip: true, fromGrant: true, eachId: 'x' + bots[0]._tmv } : null; })(); bots[1]._combatPosture = () => 'chase'; bots[1]._wantClose = () => ({ close: true, why: 'the test' }); } }), [[2, /maneuvers to close \(Dance with the Devil\)/], [2, /burns 1 blood for another maneuver \(Dance with the Devil\)/]]); }
{ const F = crypt(e => has(e, 'FOR') && plain(e) && e.cap >= 5);
  add('Indomitability', '[FOR] can be a press alone', act(V(F, 6), { hand: ['Indomitability'] }, seat('Viktor', 1, [], [V(sn, 1)]), { setup: bots => { bots[0]._bestPreventFor = () => null; bots[0]._wantPress = () => ({ press: true, why: 'the test' }); } }), [[1, /press.*Indomitability|Indomitability.*press/i]]); }
{ const N = crypt(e => has(e, 'ANI') && plain(e) && e.cap >= 4 && !has(e, 'pot') && !has(e, 'pro'));
  add('Voracious Vermin', "[ANI] burns the opposing minion's weapon after the dodge", act(V(D, 5), { board: [{ name: '.44 Magnum', on: D }] }, seat('Viktor', 1, ['Voracious Vermin'], [V(N, 4)]), { setup: bots => { bots[0]._bestManeuverFor = () => null; } }), [[2, /uses Voracious Vermin: Hanna's \.44 Magnum is burned\.$/]], { check: r => (card1(r, 1, '.44 Magnum') || {}).zone === 'ash' || 'zone ' + (card1(r, 1, '.44 Magnum') || {}).zone }); }

/* ---- action modifiers and bleeds ---- */
{ const P = crypt(e => has(e, 'PRO') && plain(e) && e.cap >= 5 && !has(e, 'obf'));
  add('Form of the Cobra', '[PRO] +1 stealth as the action is announced', act(V(P, 5), { hand: ['Form of the Cobra'] }, seat('Viktor', 3, [], [V(D, 4)]), { setup: stakes(5) }), [[1, /plays Form of the Cobra: \+1 stealth\.$/]], { not: [[2, /attempts to block/]] });
  add('Form of the Cobra', '[PRO] never as an answer to a block', act(V(P, 5), { hand: ['Form of the Cobra'] }, seat('Viktor', 3, [], [V(D, 4)]), { setup: both(stakes(0), mustBlock(2)) }), [[2, /attempts to block/]], { not: [[1, /Form of the Cobra: \+1 stealth/]] }); }
{ const O = crypt(e => has(e, 'OBL') && plain(e) && e.cap >= 5);
  add('Where the Veil Thins', '[OBL] a minion without Oblivion burns 1 blood to attempt', act(V(O, 5), { hand: ['Where the Veil Thins'] }, seat('Viktor', 1, ['Eyes of Argus'], [V(D, 4), V(sn, 4)])), [[1, /^Where the Veil Thins — minions without Oblivion burn 1 blood to attempt to block this action\.$/]]); }
{ const Y = crypt(e => has(e, 'OBF') && plain(e) && e.cap >= 4), W = crypt(e => !has(e, 'obf') && plain(e) && e.cap >= 4 && !has(e, 'dom'));
  add('Cloak the Gathering', '[OBF] another vampire gives the acting minion +1 stealth', act(V(W, 4), { hand: ['Cloak the Gathering'], more: [V(Y, 4, { locked: true })] }, seat('Viktor', 1, [], [V(D, 4)])), [[1, new RegExp('^' + q(Y) + ' plays Cloak the Gathering: \\+1 stealth\\.$')]]); }
{ const S = crypt(e => e.sect === 'Sabbat' && e.clan === 'Tzimisce' && plain(e) && e.cap >= 4), N2 = crypt(e => e.sect === 'Independent' && plain(e) && e.cap >= 4);
  add('Fiendish Tongue', 'Anarchs get -1 intercept, a Tzimisce unlocks for 1 blood in the discard phase', act(V(S, 4), { hand: ['Fiendish Tongue'] }), [[1, /^Fiendish Tongue — Anarchs get −1 intercept this action\.$/], [1, /unlocks \(Fiendish Tongue, 1 blood\)\.$/]], { check: r => bloodOf(r, 1, S) === 3 || 'blood ' + bloodOf(r, 1, S) });
  add('Fiendish Tongue', 'requires a Sabbat vampire', act(V(N2, 4), { hand: ['Fiendish Tongue'] }), [], { not: [[1, /bleeds for 2/]] }); }
{ const S = crypt(e => has(e, 'DOM') && e.clan === 'Salubri' && e.cap >= 5), y = crypt(e => e.cap === 3 && plain(e));
  add("Feast of the Soul's Secrets", '[DOM] 2 blood to a younger vampire', act(V(S, 5), { hand: ["Feast of the Soul's Secrets"], more: [V(y, 1, { torpor: false, locked: true })] }), [[1, /Feast of the Soul's Secrets — 2 blood to /]]); }
{ const C = crypt(e => has(e, 'PRE') && e.path === CATHARI && e.cap >= 5 && !(e.fx && e.fx.blockToll));
  add('Fever Pitch', '[PRE] stays on the vampire after a bleed', act(V(C, 5), { hand: ['Fever Pitch'] }), [[1, /^Fever Pitch is put on /]], { check: r => (card1(r, 1, 'Fever Pitch') || {}).zone === 'ready' || 'zone ' + (card1(r, 1, 'Fever Pitch') || {}).zone });
  add('Fever Pitch', 'is burned to have a block attempt fail', act(V(C, 5), { board: [{ name: 'Fever Pitch', on: C, at: 'PRE' }] }, seat('Viktor', 1, [], [V(D, 4)]), { setup: mustBlock(2) }), [[1, /plays Fever Pitch: cancels the block attempt by Viktor/]], { check: r => (card1(r, 1, 'Fever Pitch') || {}).zone === 'ash' || 'zone ' + (card1(r, 1, 'Fever Pitch') || {}).zone }); }

/* ---- blockers ---- */
{ const B = crypt(e => has(e, 'CEL') && e.path === CAINE && e.cap >= 4 && !(e.fx && e.fx.strikeCardTax)), S = crypt(e => has(e, 'pot') && has(e, 'obf') && !has(e, 'OBF') && plain(e) && e.cap >= 5);
  add('Ensnare a Beast', '[CEL] strike cards cost the acting minion 1 blood more', act(V(S, 5), { hand: ['Undead Strength', 'Lost in Crowds'] }, seat('Viktor', 1, ['Ensnare a Beast'], [V(B, 4)]), { setup: mustBlock(2) }), [[2, /plays Ensnare a Beast/], [2, /\(Ensnare a Beast\): strike cards cost Hanna's .+ \+1 blood or life this combat\.$/]]); }
{ const O = crypt(e => has(e, 'OBL') && plain(e) && e.cap >= 5 && !has(e, 'dom'));
  add('Truth in Darkness', '[OBL] 1 blood unlocks the blocker afterwards', act(V(ob, 4), { hand: ['Lost in Crowds'], more: [V(D, 5)] }, seat('Viktor', 1, ['Truth in Darkness'], [V(O, 5)])), [[2, /plays Truth in Darkness/], [2, /burns 1 blood to unlock \(Truth in Darkness\)\.$/]]); }
{ const N = crypt(e => has(e, 'ANI') && plain(e) && e.cap >= 4 && !has(e, 'pro'));
  add('Instinctive Reaction', '[ANI] gives the blocker a maneuver', act(V(ob, 4), { hand: ['Lost in Crowds'] }, seat('Viktor', 1, ['Instinctive Reaction'], [V(N, 5)], { board: [{ name: 'Ivory Bow', on: N }] })), [[2, /plays Instinctive Reaction/], [2, /maneuvers to long \(Instinctive Reaction\)/]]); }

/* ---- votes ---- */
{ const cal = crypt(e => String(e.title) === 'Prince' && plain(e) && e.cap >= 6), L = crypt(e => e.clan === 'Lasombra' && !e.title && e.cap >= 4 && !(e.fx && e.fx.voteBoostDiscard)), force = b => { const f = b[0]._refValue.bind(b[0]); b[0]._refValue = d => { const v = f(d); return v > 0 ? v * 30 : v; }; };
  const call = (hand, ready, o) => act(V(cal, 6), { hand: ['Kine Resources Contested'] }, seat('Viktor', 6, hand, ready, o), { setup: both(force, noBlock(2, 3)) });
  add('Ominous Chorus', 'a reaction: +3 votes against a referendum that hurts me', call(['Ominous Chorus'], [V(L, 4)]), [[2, /plays Ominous Chorus — \+3 votes against the referendum\.$/], [1, /Referendum fails/]]);
  add('Party Out Of Bounds', '[pre] +2 votes', call(['Party Out Of Bounds', 'Party Out Of Bounds'], [V(crypt(e => has(e, 'pre') && e.sect === 'Anarch' && plain(e) && !e.title && e.cap >= 4 && !has(e, 'pro')), 4), V(crypt(e => String(e.title) === 'Prince' && plain(e) && e.cap >= 6 && e.clan !== FX.crypt[cal].clan), 4)]), [[2, /plays Party Out Of Bounds — \+2 votes against the referendum\.$/]]);
  add('Ventrue Headquarters', "locks for +3 votes in another Methuselah's referendum", call([], [V(L, 4)], { board: [{ name: 'Ventrue Headquarters' }] }), [[2, /locks Ventrue Headquarters — \+3 votes against the referendum\.$/], [1, /Referendum fails/]]);
  add('Power Structure', 'gives each Lasombra 1 vote', call([], [V(L, 4), V(crypt((e, k) => e.clan === 'Lasombra' && !e.title && k !== L && e.cap >= 4 && !(e.fx && e.fx.voteBoostDiscard)), 4), V(crypt((e, k) => e.clan === 'Lasombra' && !e.title && k !== L && e.cap === 3), 3)], { board: [{ name: 'Power Structure' }] }), [[2, /locks Power Structure — \+[23] votes against the referendum\.$/]]);
  add('Powerbase: Madrid', 'gains a counter in my unlock phase', act(V(D, 5), { board: [{ name: 'Powerbase: Madrid' }] }), [[1, /Powerbase: Madrid has 1 counter\.$/]]); }
