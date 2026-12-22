'use strict';
/* The V5 card bench: the vampires' own texts (crypt wave B) -- each ability of the 18 decks' vampires that the bot reads from the card. */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf, crypt, loves, DEATH } = require('../test-v5-cards.js');
const lib = (name, blood, o) => Object.assign({ name, blood }, o || {});
const has = (e, d) => d === d.toUpperCase() ? (e.disc.sup || []).includes(d.toLowerCase()) : (e.disc.all || []).includes(d);
const plain = e => !(e.fx && Object.keys(e.fx).length), poolOf = (r, st) => r.seats[st - 1].pool, V = (name, blood, o) => Object.assign({ name, blood }, o || {});
const N = s => Object.keys(FX.crypt).filter(k => k === s || k.startsWith(s + ' (G') || k.startsWith(s + ',')).sort((a, b) => (/D-150/.test(FX.crypt[b].note || '')) - (/D-150/.test(FX.crypt[a].note || '')))[0] || (() => { throw new Error('no vampire ' + s); })();
const re = (a, n, b) => new RegExp(a + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + (b || ''));
const D = pv({ disc: 'dom', exact: true, minCap: 5, without: ['cel', 'pot', 'for', 'aus'] }), ob = pv({ disc: 'obf', exact: true, minCap: 4, without: ['dom', 'pre'] }), sn = pv({ disc: 'aus', exact: true, minCap: 4, without: ['dom', 'pot', 'cel'] });
const mustBlock = st => bots => { const b = bots[st - 1], d = b.decide.bind(b); b.decide = (q, c) => { const x = d(q, c); return q === 'block-as-target' && !x.block && c.blockAllowed !== false ? Object.assign({}, x, { block: true, bounce: false, why: 'the test: blocks' }) : x; }; };
const says = (st, q0, o) => bots => { const b = bots[st - 1], d = b.decide.bind(b); b.decide = (q, c) => q === q0 ? Object.assign({}, d(q, c), o, { why: 'the test' }) : d(q, c); };
const lockAtStart = n => bots => { const f = bots[0]._v5OwnUnlockPhase.bind(bots[0]); bots[0]._v5OwnUnlockPhase = () => { bots[0].board.find(c => c.name === n).locked = true; f(); }; };
const keen = bots => { const b = bots[0], f = b._rushScore.bind(b); b._rushScore = (a, c) => f(a, c) + 20; };
const act = (v, o, prey, rest) => Object.assign({ acting: 1, seats: [seat('Hanna', 30, (o || {}).hand || [], [v].concat((o || {}).more || []), (o || {}).board ? { board: o.board } : {}), prey || seat('Viktor', 20, [], []), IDLE] }, rest || {});
const bleeds = n => new RegExp(' bleeds for ' + n + '\\.');

/* ---- bonuses with a condition ---- */
{ const C = crypt(e => /cardinal/i.test(String(e.title)) && plain(e));
  add('Damian', '+1 bleed while I control a ready cardinal', act(V(N('Damian'), 4), { more: [V(C, 5, { locked: true })] }), [[1, bleeds(2)]]);
  add('Damian', 'no cardinal, no bonus', act(V(N('Damian'), 4)), [[1, bleeds(1)]]); }
{ const T1 = crypt(e => e.clan === 'Toreador' && plain(e)), K = N('Osvaldo Kühnemann'), b0 = 1;
  add('Osvaldo Kühnemann', '+1 bleed against a Methuselah controlling a Toreador', act(V(K, 4), {}, seat('Viktor', 20, [], [V(T1, 3, { locked: true })])), [[1, bleeds(b0 + 1)]]); }
add('Hesha Ruhadze', '+1 bleed for a unique equipment', act(V(N('Hesha Ruhadze'), 6), { board: [{ name: 'Ivory Bow', on: N('Hesha Ruhadze') }] }), [[1, bleeds(2)]]);
add('Neserian', '-1 bleed without a location', act(V(N('Neserian'), 5)), [], { not: [[1, bleeds(1)]] });
add('Neserian', 'a plain bleed with one', act(V(N('Neserian'), 5), { board: [{ name: 'The Rack' }] }), [[1, bleeds(1)]]);
add('Üresség', '+1 bleed while my prey has 10 pool or less', act(V(N('Üresség'), 4), {}, seat('Viktor', 9, [], [])), [[1, bleeds(2)]]);
add('Elen Kamjian', 'must bleed at +1 with a locked minion of mine', act(V(N('Elen Kamjian'), 4), { more: [V(D, 5)] }, null, { setup: lockAtStart(D) }), [[1, bleeds(2)]]);

/* ---- what a block of them costs ---- */
{ const J = N('Jürgen, The Libertine'), W = pv({ minCap: 5, without: ['aus', 'dom'] });
  add('Jürgen, The Libertine', 'a minion burns 1 blood to attempt to block', act(V(J, 6), {}, seat('Viktor', 1, [], [V(W, 4)])), [[1, re('^', J, ' — minions burn 1 blood or life to attempt to block this action\\.$')], [2, /burns 1 blood to attempt to block/]]);
  add('Rexton "Savage" Abernathy', 'an ally or a vampire of capacity 3 cannot block', act(V(N('Rexton "Savage" Abernathy'), 4), {}, seat('Viktor', 1, [], [V(pv({ maxCap: 3 }), 3)], { board: [lib('Heartrender', 2)] })), [[1, /vampires with capacity 3 or less cannot block this action/]], { not: [[2, /attempts to block/]] });
  add('Aelswith, The Irresistible', "the blocker's controller burns 1 pool", act(V(N('Aelswith, The Irresistible'), 5), {}, seat('Viktor', 5, [], [V(W, 5)]), { setup: mustBlock(2) }), [[1, re('^', N('Aelswith, The Irresistible'), ': Viktor burns 1 pool\\.$')]], { check: r => poolOf(r, 2) === 4 || 'pool ' + poolOf(r, 2) });
  add('Marialena', 'burns 1 blood when blocked', act(V(N('Marialena'), 5), {}, seat('Viktor', 1, [], [V(W, 5)])), [[1, /burns 1 blood \(blocked\)/]]); }

/* ---- after a bleed ---- */
add('Fotini Katsikaris', '+1 hand size after a bleed', act(V(N('Fotini Katsikaris'), 5)), [[1, /\+1 hand size until my discard phase/]]);
add('Gostoso', '1 blood after bleeding my prey', act(V(N('Gostoso'), 2)), [[1, /gains 1 blood/]], { check: r => bloodOf(r, 1, N('Gostoso')) === 3 || 'blood ' + bloodOf(r, 1, N('Gostoso')) });
add('Věnceslava, The Implacable', '1 pool after my prey burned pool', act(V(N('Věnceslava, The Implacable'), 5)), [[1, /gains 1 pool\.$/]], { check: r => poolOf(r, 1) === 31 || 'pool ' + poolOf(r, 1) });
add('Ilonka', 'a bleed against me costs its controller a card at random', { acting: 1, seats: [seat('Hanna', 30, ['Lost in Crowds', 'Lost in Crowds'], [V(D, 5)]), seat('Viktor', 20, [], [V(N('Ilonka'), 3, { locked: true })]), IDLE] }, [[2, /— Hanna discards 1 card at random\.$/]], { check: r => on(r, 1, 'Lost in Crowds').some(c => c.zone === 'ash') || 'nothing in the ash heap' });

/* ---- unlocking ---- */
add('Kalinda', 'burns the Edge to unlock after her bleed', act(V(N('Kalinda'), 5), {}, null, { setup: says(1, 'act-again', { play: true }) }), [[1, /unlocks — the Edge is burned\.$/]]);
{ const H = crypt((e, k) => e.clan === 'Hecata' && has(e, 'obl') && plain(e) && e.cap >= 4), A = N('"Mother" Anja Giovanni');
  add('"Mother" Anja Giovanni', 'burns 1 blood to unlock another Hecata after its Oblivion action', act(V(H, 4), { hand: ['Gravebound Drone'], more: [V(A, 6, { locked: true })] }, null, { setup: loves('Gravebound Drone') }), [[1, re('^', H, ' unlocks — .*Anja')]], { check: r => bloodOf(r, 1, A) === 5 || 'blood ' + bloodOf(r, 1, A) }); }
{ const A = crypt((e, k) => e.sect === 'Anarch' && plain(e) && e.cap >= 4 && !e.title), G = N('Aline Gädeke');
  add('Aline Gädeke', 'burns 1 blood to unlock after another Anarch acted', act(V(G, 5), { more: [V(A, 4)] }, null, { setup: bots => { lockAtStart(G)(bots); says(1, 'act-again', { play: true })(bots); } }), [[1, re('^', G, ' unlocks — ')]], { check: r => bloodOf(r, 1, G) <= 4 || 'blood ' + bloodOf(r, 1, G) }); }

/* ---- combat ---- */
add('Abaddon', 'one maneuver of his own each combat', act(V(N('Abaddon'), 5), { board: [{ name: 'Ivory Bow', on: N('Abaddon') }] }, seat('Viktor', 1, [], [V(sn, 4)])), [[1, /maneuvers to long \(Abaddon/]]);
add('Serhat Gunde, Combat Junkie', 'one press of his own each combat', act(V(N('Serhat Gunde, Combat Junkie'), 6), {}, seat('Viktor', 1, [], [V(sn, 1)]), { setup: bots => { bots[0]._wantPress = () => ({ press: true, why: 'the test' }); } }), [[1, /presses.*Serhat|press.*\(Serhat/]]);
add('Adrino Manauara', 'his press is mandatory', act(V(N('Adrino Manauara'), 5), {}, seat('Viktor', 1, [], [V(sn, 4)])), [[1, /presses to continue/]]);
add('Agnieszka', 'burns 1 blood to strike: combat ends', act(V(N('Agnieszka'), 4), {}, seat('Viktor', 1, [], [V(crypt(e => has(e, 'pot') && e.cap >= 6 && e.fx && e.fx.strengthMod && e.fx.strengthMod.n > 0), 5)]), { setup: says(1, 'combat-end', { end: true }) }), [[1, /strikes: combat ends\.$/]]);
add('Crossbreaker', '1 blood: aggravated hands', act(V(N('Crossbreaker'), 4), {}, seat('Viktor', 1, [], [V(sn, 4)])), [[1, /damage from his hand strikes is aggravated this round/]], { check: r => (card1(r, 2, sn) || {}).zone === 'torpor' || 'zone ' + (card1(r, 2, sn) || {}).zone });
{ const P = crypt(e => has(e, 'pot') && plain(e) && e.cap >= 6 && !has(e, 'cel'));
  add('Opikun', '1 blood prevents 2 damage to another vampire of mine', act(V(pv({ minCap: 4, without: ['for', 'cel', 'pre', 'pro', 'obf'] }), 1), { more: [V(N('Opikun'), 5, { locked: true })] }, seat('Viktor', 1, ['Undead Strength'], [V(P, 6)])), [[1, /burns 1 blood to prevent 2 damage to/]]);
  add('Huldu, The Desecrator', '1 blood prevents 1 damage to another minion of mine', act(V(ob, 1), { more: [V(N('Huldu, The Desecrator'), 5, { locked: true })] }, seat('Viktor', 1, ['Undead Strength'], [V(P, 6)])), [[1, /burns 1 blood to prevent 1 damage to/]]); }
add('Kasim Bayar', 'discards a political card for +2 strength', act(V(N('Kasim Bayar'), 6), { hand: ['Kine Resources Contested'] }, seat('Viktor', 1, [], [V(sn, 2)]), { setup: bots => { bots[0]._bestPoliticalFor = () => null; } }), [[1, /discards Kine Resources Contested: \+2 strength this combat\.$/], [1, /strikes \(hands\) for 3|strikes with hands for 3|for 3/]]);
add('Theo Bell', 'enters combat as a (D) action', act(V(N('Theo Bell'), 7), {}, seat('Viktor', 20, [], [V(sn, 3, { locked: true })]), { setup: keen }), [[1, re('enters combat with Viktor\'s ', sn)], [2, /defends \(rushed by Theo Bell/], [2, re("^", sn, " strikes")]]);

/* ---- their actions ---- */
add('Seraphina', 'adds 2 blood to a minion of mine', act(V(N('Seraphina'), 2), { more: [V(D, 1, { locked: true })] }, null, { setup: loves(N('Seraphina')) }), [[1, /uses .*Seraphina.* — undirected: adds 2 blood to/]]);
add('Lenelle, Mambo of Birmingham', 'exchanges a card of the hand for one in the ash heap', act(V(N('Lenelle, Mambo of Birmingham'), 5), { hand: ['Lost in Crowds'], board: [{ name: 'Govern the Unaligned', zone: 'ash' }] }, null, { setup: bots => { loves(N('Lenelle, Mambo of Birmingham'))(bots); bots[0]._v5Keep = n => n === 'Govern the Unaligned' ? 1 : 0; } }), [[1, /exchanges Lost in Crowds for Govern the Unaligned in the ash heap/]], { check: r => (card1(r, 1, 'Lost in Crowds') || {}).zone === 'ash' || 'not in the ash heap' });
add('Aniel', "burns a corruption counter off another minion of its own side", act(V(N('Aniel'), 5), { more: [V(sn, 3, { locked: true, counters: ['corruption (Viktor)', 'corruption (Viktor)', 'corruption (Lisa)'] })] }, null, { setup: loves(N('Aniel')) }), [[1, /uses .*Aniel.*burns 1 corruption counter from /]], { check: r => { const c = card1(r, 1, sn); return !c || String(c.counters) !== 'corruption (Viktor),corruption (Lisa)' ? 'counters ' + (c && c.counters) : ''; } });
add('Aniel', 'burns a card requiring a Discipline off another minion', act(V(N('Aniel'), 5), {}, seat('Viktor', 20, [], [V(sn, 3, { locked: true })], { board: [{ name: 'Raven Spy', on: sn }] }), { setup: loves(N('Aniel')) }), [[1, /uses .*Aniel.* — at Viktor's Raven Spy: burns it off/]], { check: r => (card1(r, 2, 'Raven Spy') || {}).zone === 'ash' || 'zone ' + (card1(r, 2, 'Raven Spy') || {}).zone });
add('Doc Martina', 'rescues a vampire for 1 blood less', act(V(N('Doc Martina'), 2), { more: [V(D, 0, { torpor: true })] }, null), [[1, /rescue/i]]);

/* ---- phases ---- */
add('Gnaeus Aemilius Augustinus', 'my prey chooses a minion: 1 damage in my unlock phase', act(V(N('Gnaeus Aemilius Augustinus'), 6), {}, seat('Viktor', 20, [], [V(sn, 4), V(D, 2)])), [[1, /— Viktor chooses a ready minion: it takes 1 unpreventable damage\.$/], [2, /takes 1 damage/]], { check: r => bloodOf(r, 2, sn) === 3 || 'blood ' + bloodOf(r, 2, sn) });
add('Roy', 'locks in my discard phase', act(V(N('Roy'), 2), {}, null, { setup: bots => { bots[0]._decideAction = () => ({ pick: null, why: 'the test: stays home' }); } }), [[1, /locks \(his own text\)/]]);
{ const M = crypt(e => e.clan === 'Ministry' && plain(e) && e.cap >= 5);
  add('Nonu Dis', '1 blood to a ready Ministry after a master', act(V(N('Nonu Dis'), 5), { hand: ['Blood Doll'], more: [V(M, 2, { locked: true })] }), [[1, /1 blood to/]]); }
add('Mora, the Death Seer', 'a card of the ash heap goes under the library', act(V(N('Mora, the Death Seer'), 5), { board: [{ name: 'Govern the Unaligned', zone: 'ash' }] }, null, { setup: bots => { bots[0].libN = 40; bots[0].caps.piles = true; bots[0]._v5Keep = n => n === 'Govern the Unaligned' ? 1 : 0.1; } }), [[1, /moves Govern the Unaligned from the ash heap to the bottom of the library\.$/]]);
{ const z = 'Gravebound Drone', H = crypt(e => has(e, 'obl') && plain(e) && e.cap >= 4);
  add('Ashur-uballit', 'a zombie enters play with 1 life more', act(V(H, 4), { hand: [z], more: [V(N('Ashur-uballit'), 6, { locked: true })] }, null, { setup: loves(z) }), [[1, /enters play with \d+ life/]]); }
