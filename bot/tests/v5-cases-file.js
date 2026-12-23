'use strict';
/* v5-cases-file.js -- cards nobody has read by hand: what they give, forbid, owe and offer while they lie on the table, from the card file alone (elysium-cards.json through RULES.inplay; elysium-bot.js, `the cards on the table`).
   Each case is a vampire's own text or a card in play that has no entry by hand; --without plays it once more without the card file, and it has to fail there unless it says that nothing happens. */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf, crypt, esc, loves } = require('../test-v5-cards.js');
const V = (name, blood, o) => Object.assign({ name, blood }, o || {}), q = esc, full = s => { const n = Object.keys(FX.crypt).find(k => k === s || k.replace(/ \(G\d.*\)$/, '') === s || k.startsWith(s)); if(!n || FX.crypt[n].fx) throw new Error('no vampire known by the file alone: ' + s); return n; };
const P = pv({ minCap: 6 }), P2 = pv({ minCap: 5, notName: [P] }), all = (...x) => x.find(y => y !== true) || true, blood = (n, r, st, name) => bloodOf(r, st, name) === n || name + ': blood ' + bloodOf(r, st, name) + ', not ' + n, pool = (n, r, st) => r.seats[st - 1].pool === n || 'pool ' + r.seats[st - 1].pool + ', not ' + n;
const one = (mine, prey, o) => Object.assign({ acting: 1, seats: [seat('Hanna', 20, [], mine, (o || {}).me), prey || seat('Viktor', 20, [], [V(P2, 4, { locked: true })], (o || {}).prey), IDLE] }, (o || {}).spec || {});
const blocks = seat('Viktor', 2, [], [V(P2, 4)]), file = o => Object.assign({ file: true }, o || {}), F = (name, what, spec, want, o) => add(name, what, spec, want, file(o));

/* ---- numbers that hold ---- */
{ const a = full('Adonai'), s = full('Allanyan Serata'), i = full('Anatole, Prophet of Gehenna');
  F('Adonai', '+1 bleed', one([V(a, 4)]), [[1, new RegExp('^' + q(a) + ' bleeds for 2\\.$')]]);
  F('Allanyan Serata', '+1 strength', one([V(s, 6)], blocks), [[1, new RegExp('^' + q(s) + ' strikes with hands for 2\\.$')]]);
  F('Anatole, Prophet of Gehenna', '+1 intercept', one([V(a, 4)], seat('Viktor', 2, [], [V(i, 4)])), [[1, /^Block: Stealth 0 vs Intercept 1 — block succeeds\.$/]]); }
/* ---- what is forbidden ---- */
{ const s = full('Aabbt Kindred'), f = full('Fidus, The Shrunken Beast'), x = full('Ferox, The Rock Lord (G2)');
  F('Derange', 'its vampire does not unlock as normal', one([V(P, 4, { locked: true })], null, { me: { board: [{ name: 'Derange', on: P }] } }), [[1, new RegExp('^' + q(P) + ' does not unlock as normal \\(Derange\\)\\.$')]], { check: r => (card1(r, 1, P) || {}).locked === true || 'it stands up' });
  F('Aabbt Kindred', 'no directed action without a ready Nefertiti', one([V(s, 4)]), [], { not: [[1, /bleeds for/]] });
  F('Fidus, The Shrunken Beast', 'a slave takes no directed action without its master\u2019s clan [rulebook:slave]', one([V(f, 4)]), [], { not: [[1, /bleeds for/]] });
  F('Ferox, The Rock Lord', 'a younger vampire burns 1 blood to attempt to block him', one([V(x, 7)], blocks), [[2, new RegExp('^' + q(P2) + ' burns 1 blood to attempt to block \\(' + q(x) + '\\)\\.$')]]); }
/* ---- the traits of the legacy sets ---- */
{ const a = full('Annazir'), n1 = full('Anu Diptinatpa'), n2 = full('Jozz');
  F('Annazir', 'infernal: unlocks for 1 pool, not as normal [rulebook:infernal]', one([V(a, 4, { locked: true })]), [[1, new RegExp('^burns 1 pool to unlock ' + q(a) + ' \\(infernal\\)\\.$')], [1, new RegExp('^' + q(a) + ' bleeds for')]], { check: r => pool(19, r, 1) });
  F('Annazir', 'infernal: stays locked when the pool is short', { acting: 1, seats: [seat('Hanna', 4, [], [V(a, 4, { locked: true })]), seat('Viktor', 20, [], []), IDLE] }, [], { not: [[1, /to unlock/], [1, /bleeds for/]], check: r => pool(4, r, 1) });
  F('Jozz', 'scarce: 3 pool for a vampire of its clan already there [rulebook:scarce]', one([V(n1, 4)], null, { me: { unc: [{ name: n2, blood: 2, cap: 2 }] } }), [[1, new RegExp('^burns 3 pool \\(' + q(n2) + ' is scarce\\)\\.$')]], { check: r => all(pool(17, r, 1), (card1(r, 1, n2) || {}).zone === 'ready' || 'not in play') }); }
/* ---- uses: stealth, intercept, bleed ---- */
{ const d = full('Dmitri Borodin'), a = full('Alex Camille'), j = full("Jason, The World's Voice");
  F('Dmitri Borodin', '1 blood for +1 stealth, once it is needed', one([V(d, 4)], blocks), [[1, new RegExp('^' + q(d) + ' burns 1 blood \\(' + q(d) + '\\): \\+1 stealth\\.$')], [1, /^Block: Stealth 1 vs Intercept 0 — block fails\.$/]], { check: r => blood(3, r, 1, d) });
  F('Alex Camille', '1 blood for +1 intercept against it', one([V(d, 4)], seat('Viktor', 2, [], [V(a, 4)])), [[2, new RegExp('^' + q(a) + ' burns 1 blood \\(' + q(a) + '\\): \\+1 intercept\\.$')], [1, /^Block: Stealth 1 vs Intercept 1 — block succeeds\.$/]]);
  F("Jason, The World's Voice", '1 blood for +1 bleed', one([V(j, 4)]), [[1, new RegExp('^' + q(j) + ' burns 1 blood \\(' + q(j) + '\\): \\+1 bleed\\.$')], [1, /adds \+1 bleed \(= 2\)\.$/]], { check: r => all(blood(3, r, 1, j), pool(18, r, 2)) }); }
/* ---- uses in a phase, and an unlock ---- */
{ const s = pv({ sect: 'Sabbat', minCap: 6 }), l = pv({ sect: 'Laibon', minCap: 6 }), o = full("Dónal O'Connor (G6)"), v = full('Antonio Veradas');
  F('Watchtower: Greatest Fall', '1 blood for a ready Sabbat vampire', one([V(s, 3)], null, { me: { board: [{ name: 'Watchtower: Greatest Fall' }] } }), [[1, /^Hanna locks Watchtower: Greatest Fall: \+1 blood/]], { check: r => blood(4, r, 1, s) });
  F('Protracted Investment', 'a master phase action moves a counter to the pool', one([V(P, 3)], null, { me: { board: [{ name: 'Protracted Investment', blood: 4 }] } }), [[1, /^Hanna uses Protracted Investment: 1 blood to my pool\.$/]], { check: r => all(pool(21, r, 1), blood(3, r, 1, 'Protracted Investment')) });
  F('Mbare Market, Harare', '1 blood for an uncontrolled Laibon', one([V(P, 3)], null, { me: { board: [{ name: 'Mbare Market, Harare' }], unc: [{ name: l, blood: 1, cap: 6 }] } }), [[1, /^Hanna locks Mbare Market, Harare: \+1 blood \(an uncontrolled vampire\)\.$/]]);
  F("Dónal O'Connor", 'unlocks for 1 blood after the action', one([V(o, 5)]), [[1, new RegExp('^' + q(o) + ' unlocks — burns 1 blood')]], { check: r => blood(4, r, 1, o) });
  F('Antonio Veradas', 'unlocks for 1 blood in the discard phase', one([V(v, 5)]), [[1, new RegExp('^' + q(v) + ' burns 1 blood \\(' + q(v) + '\\): unlocks\\.$')]], { check: r => (card1(r, 1, v) || {}).locked === false || 'locked' }); }
/* ---- what comes of itself ---- */
{ const s = pv({ sect: 'Sabbat', minCap: 5 });
  F('Palatial Estate', '1 blood for its vampire in the master phase', one([V(P, 3)], null, { me: { board: [{ name: 'Palatial Estate', on: P }] } }), [[1, /^Palatial Estate — \+1 blood\.$/]], { check: r => blood(4, r, 1, P) });
  F('Contagion', 'on another seat\u2019s vampire: 1 pool in my unlock phase', one([V(P, 3)], null, { prey: { board: [{ name: 'Contagion', on: P2 }] } }), [[1, /^I burn 1 \(Contagion\)\. Pool: 19\.$/]], { check: r => pool(19, r, 1) });
  F('Judgment: Camarilla Segregation', '1 pool for whoever has a vampire of another sect', one([V(s, 3)], null, { prey: { board: [{ name: 'Judgment: Camarilla Segregation' }] } }), [[1, /^I burn 1 \(Judgment: Camarilla Segregation\)/]], { check: r => pool(19, r, 1) }); }
/* ---- uses in a combat ---- */
{ const g = full('Goratrix (G2)'), b = full('Baba Yaga, the Iron Hag'), w = full('Bronwen'), m = full('Maria Quitéria'), k = full('Kiradin');
  F('Goratrix', 'strike: steal 2 blood, at any range', one([V(g, 4)], blocks), [[1, new RegExp('^' + q(g) + ' strikes: steals 2 blood\\.$')]], { check: r => blood(2, r, 2, P2) });
  F('Baba Yaga, the Iron Hag', '1 blood makes her hands aggravated for the round', one([V(b, 4)], blocks), [[1, /the damage from its hand strikes is aggravated this round\.$/], [1, new RegExp('^' + q(b) + ' strikes for 2 aggravated damage\\.$')]], { check: r => (card1(r, 2, P2) || {}).zone === 'torpor' || 'not in torpor' });
  F('Bronwen', 'strikes: dodge, once each combat', one([V(w, 4)], seat('Viktor', 2, [], [V(full('Allanyan Serata'), 4)])), [[1, new RegExp('^' + q(w) + ' strikes: dodge')]], { check: r => blood(4, r, 1, w) });
  F('Maria Quitéria', 'an additional strike each combat', one([V(m, 4)], blocks), [[1, new RegExp('^' + q(m) + ' gets an additional strike\\.$')]], { check: r => blood(2, r, 2, P2) });
  F('Kiradin', 'an additional strike for 1 blood', one([V(k, 4)], blocks), [[1, new RegExp('^' + q(k) + ' burns 1 blood')], [1, new RegExp('^' + q(k) + ' gets an additional strike\\.$')]], { check: r => blood(2, r, 1, k) }); }
void T; void on; void crypt; void loves;
