'use strict';
/* v5-cases-register.js -- the entries of docs/SWEEP-REGISTER.md that the shared card file closes (`{card}`), each by a case that failed on the bots and the library before it (bot v0.7.3): the text before the dash names the entry.
   What the library alone shows (a level, a key that a card does not have) is checked in test-cardfx.js, `the sweep register's card entries`. */
const { T, FX, add, pv, IDLE, seat, on, card1, bloodOf, crypt, mute, esc, loves } = require('../test-v5-cards.js');
const V = (name, blood, o) => Object.assign({ name, blood }, o || {}), q = esc, bare = f => crypt((e, n) => mute(e) && f(e, n)), full = s => { const n = Object.keys(FX.crypt).find(k => k === s || k.replace(/ \(G\d.*\)$/, '') === s || k.startsWith(s)); if(!n) throw new Error('no such vampire: ' + s); return n; };
const P = pv({ minCap: 6 }), P2 = pv({ minCap: 5, notName: [P] }), old = bare(e => e.cap >= 8), yng = bare(e => e.cap === 4), F = (no, name, what, spec, want, o) => add(name, no + ' \u2014 ' + what, spec, want, Object.assign({ file: true }, o || {}));
const all = (...x) => x.find(y => y !== true) || true, blood = (n, r, st, name) => bloodOf(r, st, name) === n || name + ': blood ' + bloodOf(r, st, name) + ', not ' + n, pool = (n, r, st) => r.seats[st - 1].pool === n || 'pool ' + r.seats[st - 1].pool + ', not ' + n;
const blocks = (who, o) => seat('Viktor', 2, (o || {}).hand || [], [V(who, 4)], (o || {}).more), one = (mine, hand, prey, o) => Object.assign({ acting: 1, seats: [seat('Hanna', 20, hand || [], mine, (o || {}).me), prey || seat('Viktor', 20, [], [V(P2, 4, { locked: true })], (o || {}).prey), IDLE] }, (o || {}).spec || {});
const noBlock = bots => { const b = bots[1], d = b.decide.bind(b); b.decide = (k, c) => d(k, k === 'block-as-target' ? Object.assign({}, c, { blockAllowed: false }) : c); };

/* ---- 1.4: equipment that takes a Discipline to equip keeps the level it was equipped at ---- */
{ const m = pv({ disc: 'MYT', minCap: 4 }), n = pv({ minCap: 6, without: ['myt'] }), borne = o => one([V(n, 4)], [], blocks(P2), { me: { board: [Object.assign({ name: 'Tinglestripe', on: n }, o)] } });
  F('1.4', 'Tinglestripe', 'only a minion with Mytherceria equips it', one([V(n, 4)], ['Tinglestripe'], seat('Viktor', 20, [], [V(P2, 4)])), [[1, /^Hanna discards Tinglestripe\.$/]], { not: [[1, /equips Tinglestripe/]], file: false });
  F('1.4', 'Tinglestripe', '... and such a one does', one([V(m, 4)], ['Tinglestripe'], seat('Viktor', 20, [], [])), [[1, new RegExp('^' + q(m) + ' equips Tinglestripe')]], { file: false });
  F('1.4', 'Tinglestripe', '... and its bearer needs none to strike with it [LSJ 20100207]', borne({}), [[1, new RegExp('^' + q(n) + ' strikes with Tinglestripe for 2\\.$')]], { file: false });
  F('1.4', 'Tinglestripe', '[MYT] the maneuver is the 1R strike\u2019s', borne({ at: 'MYT', sup: true }), [[1, /maneuvers to long \(Tinglestripe\)\.$/], [1, new RegExp('^' + q(n) + ' strikes with Tinglestripe for 1\\.$')]], { file: false }); }
/* ---- 2.1, 2.3, 10.4: aggravated damage ---- */
{ const f = bare(e => e.cap >= 5 && e.disc.sup.includes('for')), baba = full('Baba Yaga, the Iron Hag');
  F('2.1', 'Soak', 'prevents no aggravated damage', one([V(f, 4)], ['Soak'], blocks(baba)), [[2, new RegExp('^' + q(baba) + ' strikes for 2 aggravated damage\\.$')]], { not: [[1, /plays Soak|prevents \d/]], check: r => (card1(r, 1, f) || {}).zone === 'torpor' || 'not in torpor' });
  F('10.4', 'Poker', 'a weapon of strength+1', one([V(P, 4)], [], blocks(P2), { me: { board: [{ name: 'Blade of Enoch', on: P }] } }), [[1, new RegExp('^' + q(P) + ' strikes with Blade of Enoch for 2\\.$')]], { check: r => blood(2, r, 2, P2) }); }
/* ---- 2.2: hand strikes made aggravated for the rest of the combat, one of them before range ---- */
{ const g = pv({ clan: 'Gargoyle', minCap: 4 }), pro = bare(e => e.cap >= 5 && e.disc.sup.includes('pro')), abo = pv({ disc: 'abo', minCap: 4 }), hurts = v => [[1, new RegExp('^' + q(v) + ' strikes for \\d aggravated damage\\.$')]], down = r => (card1(r, 2, P2) || {}).zone === 'torpor' || 'not in torpor';
  F('2.2', 'Raking Talons', 'before range is determined', one([V(g, 4)], ['Raking Talons'], blocks(P2)), [[1, new RegExp('^' + q(g) + ' has aggravated hand strikes this combat')]].concat(hurts(g)), { file: false, check: down });
  F('2.2', 'Devil-Channel: Hands', 'the same at [abo]', one([V(abo, 4)], ['Devil-Channel: Hands'], blocks(P2)), [[1, new RegExp('^' + q(abo) + ' has aggravated hand strikes this combat')]].concat(hurts(abo)), { file: false, check: down });
  F('2.2', 'Bone Spur', '[PRO] in the strike step', one([V(pro, 4)], ['Bone Spur'], blocks(P2)), hurts(pro), { file: false, check: down }); }
/* ---- 4.5, 5.1: what the other side's card forbids, and which way a maneuver goes ---- */
{ const maj = bare((e, n) => e.cap >= 6 && n !== P2 && e.disc.sup.includes('pre'));
  F('4.5', 'Dog Pack', 'minions in combat with the employer cannot strike: combat ends', one([V(maj, 4)], ['Majesty'], blocks(P2, { more: { board: [{ name: 'Dog Pack', on: P2 }] } })), [[1, new RegExp('^' + q(maj) + ' strikes \\(hands\\) for 1\\.$')]], { not: [[1, /strikes: combat ends/]] });
  F('5.1', 'Blade of Bellona', 'strength+1, and no maneuver to long range', one([V(P, 4)], [], blocks(P2), { me: { board: [{ name: 'Blade of Bellona', on: P }] } }), [[1, new RegExp('^' + q(P) + ' strikes with Blade of Bellona for 2\\.$')]], { not: [[1, /maneuvers to long/]] }); }
/* ---- 3.6, 7.4: an action on somebody else's minion; a bleed whose excess is ignored ---- */
{ const d = bare(e => e.cap >= 5 && e.disc.all.includes('dem')), o = bare(e => e.cap >= 5 && e.disc.sup.includes('obf'));
  F('3.6', 'Mind of a Killer', 'goes on a minion of another Methuselah', one([V(d, 4)], ['Mind of a Killer'], seat('Viktor', 20, [], [V(P, 4), V(yng, 3)]), { spec: { setup: loves('Mind of a Killer') } }), [[1, new RegExp('^' + q(d) + ' plays Mind of a Killer \\[(dem|DEM)\\] \u2014 at Viktor\'s ')]]);
  F('7.4', 'Night Moves', 'no more than 1 pool: nothing is added to it', one([V(o, 4)], ['Night Moves', 'Leverage'], seat('Viktor', 20, [], [V(P2, 4)])), [[1, /^The bleed goes through: Viktor, -1 pool/]], { file: false, not: [[1, /adds \+1 bleed/]], check: r => pool(19, r, 2) }); }
/* ---- 7.5, 8.4, 9.7: votes ---- */
{ const u = bare(e => e.cap >= 5 && !e.title && e.disc.all.includes('dom')), small = bare(e => e.cap <= 4 && !e.title && e.disc.all.includes('dom')), pr = bare(e => e.title === 'Primogen');
  const calls = bots => { const b = bots[0], d = b.decide.bind(b); b.decide = (k, c) => (k === 'action' && c.pol ? { pick: c.pol, why: 'the test: the political action' } : d(k, c)); };
  const poll = (v, hand, mine, prey) => one([V(v, 4)], ['Kine Resources Contested'].concat(hand || []), prey || seat('Viktor', 20, [], [V(pr, 4, { locked: true })]), { me: { board: mine || [] }, spec: { setup: calls } });
  F('7.5', 'Mausoleum, Venice, The', '+2 votes while Ventrue Headquarters is not in play', poll(u, [], [{ name: 'The Mausoleum, Venice' }]), [[1, /^Hanna locks The Mausoleum, Venice \u2014 \+2 votes for the referendum\.$/]]);
  F('7.5', 'Mausoleum, Venice, The', '... and +1 while it is', poll(u, [], [{ name: 'The Mausoleum, Venice' }], seat('Viktor', 20, [], [V(pr, 4, { locked: true })], { board: [{ name: 'Ventrue Headquarters', locked: true }] })), [[1, /^Hanna locks The Mausoleum, Venice \u2014 \+1 votes? for the referendum\.$/]]);
  F('8.4', "Hall of Hades' Court", '[dom] only by a vampire of capacity 5 or more', poll(small, ["Hall of Hades' Court"]), [[1, /casts 1 vote for\.$/]], { not: [[1, /plays Hall of Hades' Court/]], file: false });
  F('8.4', "Hall of Hades' Court", '... and by such a one', poll(u, ["Hall of Hades' Court"]), [[1, new RegExp('^' + q(u) + " plays Hall of Hades' Court \u2014 \\+2 votes for the referendum\\.$")]], { file: false }); }
/* ---- 7.6, 10.21, 10.23: conditions, maluses and bonuses of cards in play ---- */
{ F('7.6', 'Unmasking, The', 'an ally of mine has +1 intercept against a vampire', { acting: 1, seats: [seat('Hanna', 20, [], [V(P, 4)]), seat('Viktor', 2, [], [], { board: [{ name: 'The Unmasking' }, { name: 'War Ghoul', blood: 3 }] }), IDLE] }, [[1, /^Block: Stealth 0 vs Intercept 1 \u2014 block succeeds\.$/]]); }
{ const p = bare(e => e.cap >= 5 && e.disc.all.includes('pre') && !e.disc.sup.includes('pre')), once = bots => { const b = bots[1], d = b.decide.bind(b); let n = 0; b.decide = (k, c) => (k === 'block-as-target' && !n++ ? Object.assign(d(k, c) || {}, { block: true }) : d(k, c)); };
  F('7.6', 'Marijava Ghoul', '+1 stealth for an action that requires Presence', one([V(p, 5)], ['Enchant Kindred'], blocks(P2), { me: { board: [{ name: 'Marijava Ghoul', on: p, blood: 2 }] }, spec: { setup: once } }), [[1, /^Block: Stealth 1 vs Intercept 0 \u2014 block fails\.$/]]);
  F('7.6', 'Marijava Ghoul', '... and none for a bleed without a card', one([V(p, 5)], [], blocks(P2), { me: { board: [{ name: 'Marijava Ghoul', on: p, blood: 2 }] }, spec: { setup: once } }), [[1, /^Block: Stealth 0 vs Intercept 0 \u2014 block succeeds\.$/]]); }
{ const p = bare(e => e.cap >= 5 && e.disc.all.includes('pot') && !e.disc.sup.includes('pot'));
  F('7.6', 'Rampage', '[pot] burns a location of somebody else: directed, and its +1 stealth is for one of my own', one([V(p, 5)], ['Rampage'], seat('Viktor', 20, [], [], { board: [{ name: 'Powerbase: Montreal' }] }), { spec: { setup: loves('Rampage') } }), [[1, new RegExp('^' + q(p) + " plays Rampage \\[pot\\] \u2014 at Viktor's Powerbase: Montreal: .*burns it\\.$")]], { check: r => !on(r, 2, 'Powerbase: Montreal').some(c => c.zone === 'ready') || 'not burned' }); }
/* ---- 7.9: a price the line asks for beside the card's ---- */
{ const a = bare(e => e.cap >= 5 && e.disc.all.includes('aus')), n = bare((e, k) => e.cap === 4 && k !== a), ani = bare(e => e.cap >= 5 && e.disc.all.includes('ani'));
  F('7.9', 'Folderol', '[aus] burns 1 blood to reduce the bleed', one([V(P, 4)], ['Computer Hacking'], seat('Viktor', 4, ['Folderol'], [V(a, 4)]), { spec: { setup: noBlock } }), [[2, /plays Folderol/]], { file: false, check: r => blood(3, r, 2, a) });
  F('7.9', 'Panacea', '[aus] 1 blood unlocks a younger vampire', one([V(a, 4), V(n, 3, { locked: true })], ['Panacea'], null, { spec: { setup: loves('Panacea') } }), [[1, new RegExp('^' + q(a) + ' plays Panacea \\[aus\\]')]], { check: r => blood(3, r, 1, a) });
  F('7.9', "Rayzeel's Song", '[ani] 1 blood unlocks an ally', one([V(ani, 4)], ["Rayzeel's Song"], null, { me: { board: [{ name: 'War Ghoul', blood: 3, locked: true }] }, spec: { setup: loves("Rayzeel's Song") } }), [[1, new RegExp('^' + q(ani) + " plays Rayzeel's Song \\[ani\\]")]], { check: r => blood(3, r, 1, ani) }); }
/* ---- 8.5: conditions of a line ---- */
{ const a = bare(e => e.cap >= 5 && e.cap < 8 && e.disc.all.includes('aus')), o = bare(e => e.cap >= 5 && e.disc.all.includes('obf'));
  const cloak = f => bare(e => f(e) && e.disc.sup.includes('obf')), elder = cloak(e => e.cap >= 8), child = cloak(e => e.cap <= 4), wards = who => one([V(who, 3)], ['Cloak the Gathering'], seat('Viktor', 2, ['Faerie Wards'], [V(a, 4)]));
  F('8.5', 'Faerie Wards', '[aus] not against an older vampire', wards(elder), [[1, /block fails\.$/]], { file: false, not: [[2, /plays Faerie Wards/]] });
  F('8.5', 'Faerie Wards', '... but against a younger one', wards(child), [[2, /plays Faerie Wards/], [1, /block succeeds\.$/]]);
  F('8.5', "Hag's Wrinkles", '[obf] not on a bleed', one([V(o, 4)], ["Hag's Wrinkles"], blocks(P2)), [[1, /^Block: Stealth 0 vs Intercept 0 \u2014 block succeeds\.$/]], { file: false, not: [[1, /plays Hag's Wrinkles/]] });
  F('8.5', "Hag's Wrinkles", '... but on an equip action', one([V(o, 4)], ["Hag's Wrinkles", '.44 Magnum'], seat('Viktor', 20, [], [V(full('Anatole, Prophet of Gehenna'), 4)]), { spec: { setup: bots => { const b = bots[1], d = b.decide.bind(b); b.decide = (k, c) => (/^block/.test(k) ? Object.assign(d(k, c) || {}, { block: true }) : d(k, c)); } } }), [[1, new RegExp('^' + q(o) + " plays Hag's Wrinkles")], [1, /block fails\.$/]], { file: false }); }
/* ---- 8.8: Flight that a card gives; 10.21: a bonus for one action ---- */
{ const d = full('Dmitri Borodin');
  F('8.8', 'As the Crow', '[FLIGHT] by a vampire that Concordance [DAI] gives flight', one([V(P, 4)], ['As the Crow'], null, { me: { board: [{ name: 'Concordance', on: P, at: 'DAI', sup: true }] } }), [[1, new RegExp('^' + q(P) + ' unlocks \u2014 As the Crow \\(after a successful action\\)\\.$')]]);
  F('8.8', 'As the Crow', '... and by nobody without it', one([V(P, 4)], ['As the Crow']), [[1, new RegExp('^' + q(P) + ' bleeds for')]], { file: false, not: [[1, /unlocks \u2014 As the Crow/]] });
  F('10.21', 'Marked Territory', 'burned for +2 intercept during one action', one([V(d, 4)], [], seat('Viktor', 2, [], [V(P2, 4)], { board: [{ name: 'Marked Territory', on: P2 }] })), [[2, /burns Marked Territory: \+2 intercept\.$/], [1, /^Block: Stealth 1 vs Intercept 2 \u2014 block succeeds\.$/]]); }
/* ---- 10.23: a master in play that gives a clan bleed ---- */
{ const sam = pv({ clan: 'Samedi', minCap: 4 }), gone = o => one([V(sam, 4)], [], seat('Viktor', 20, [], [V(P2, 0, { torpor: true })]), { me: { board: o ? [{ name: 'Blessings of the Loa' }] : [] } });
  F('10.23', 'Blessings of the Loa', '+1 bleed for each vampire in torpor that the prey controls', gone(true), [[1, new RegExp('^' + q(sam) + ' bleeds for 2\\.$')]]); }
/* ---- 9.7, 10.20: a location locked for stealth; the blocking minion's intercept ---- */
{ const nec = bare(e => e.cap >= 5 && e.disc.all.includes('nec'));
  F('9.7', 'Monastery of Shadows', 'locks to give a vampire of capacity 8 or more +1 stealth', one([V(old, 4)], [], blocks(P2), { me: { board: [{ name: 'Monastery of Shadows' }] } }), [[1, new RegExp('^' + q(old) + ' locks Monastery of Shadows: \\+1 stealth\\.$')], [1, /^Block: Stealth 1 vs Intercept 0 \u2014 block fails\.$/]]);
  F('10.20', 'Call of the Hungry Dead', '[nec] the blocking minion gets -1 intercept', one([V(nec, 4)], ['Call of the Hungry Dead'], blocks(P2)), [[1, /plays Call of the Hungry Dead/], [1, /block fails\.$/]], { file: false }); }
/* ---- 10.27: what anybody's minions may do about a card with an entry by hand ---- */
F('10.27', 'Powerbase: Madrid', 'a vampire of another Methuselah burns its counters', one([V(P, 4)], [], null, { prey: { board: [{ name: 'Powerbase: Madrid', counters: Array(4).fill('counter') }] }, spec: { setup: loves('Powerbase: Madrid') } }), [[1, new RegExp('^' + q(P) + " uses Powerbase: Madrid \u2014 at Viktor's Powerbase: Madrid: burns all counters\\.$")]], { check: r => ((card1(r, 2, 'Powerbase: Madrid') || {}).counters || []).length === 0 || 'counters left' });
